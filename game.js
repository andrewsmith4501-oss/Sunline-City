import * as T from './vendor/three.module.min.js';
import {STOPS, CALL, RELAY_SECONDS, currentStop, readStory, advance, replay, makeBells} from './story.js';
import {renderJournal} from './story-ui.js';
import {planStreets, makeChevrons} from './story-guide.js';
import {makeStoryWorld} from './story-world.js';

const $=id=>document.getElementById(id);
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});} catch(e){$('error').hidden=false;$('error').textContent='This game requires WebGL. Try a recent Chrome or Safari browser.';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;$('canvas').appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xf3ae8e);scene.fog=new T.FogExp2(0xe7ae99,.006);
const camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.15,650);
const hemi=new T.HemisphereLight(0xffefde,0x507d85,2.15);scene.add(hemi);
const sun=new T.DirectionalLight(0xffc39b,2.8);sun.position.set(-52,40,-65);scene.add(sun);
const rim=new T.DirectionalLight(0x69b6ff,.55);rim.position.set(55,18,35);scene.add(rim);
const sky=new T.Mesh(new T.SphereGeometry(300,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x446f9a)},bottom:{value:new T.Color(0xffbb93)}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform vec3 top;uniform vec3 bottom;void main(){float f=pow(clamp(normalize(p).y*2.0,0.0,1.0),0.6);gl_FragColor=vec4(mix(bottom,top,f),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));scene.add(sky);
const disc=new T.Mesh(new T.SphereGeometry(3,16,8),new T.MeshBasicMaterial({color:0xffdc8f}));disc.position.set(-160,43,-190);scene.add(disc);
const mat=(c,rough=0.8,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const palette={asphalt:mat(0x344450),sidewalk:mat(0xc5bcac),sand:mat(0xe5c3a0),grass:mat(0x658c81),white:mat(0xffeee3),stripe:mat(0xe2bc80),glass:mat(0x326879,.27,.12),dark:mat(0x182f39),rubber:mat(0x18212b),wood:mat(0x947154),leaf:mat(0x4b9689),leaf2:mat(0x87ba86),trunk:mat(0x9d7462),water:mat(0x319aab,.34,.16),gold:mat(0xffba5c)};
const unit=new T.BoxGeometry(1,1,1);
// Original repeatable micro-detail textures, authored at runtime without network art.
function texture(kind,size=128){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');let seed=kind==='road'?49:kind==='walk'?71:95;
 const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 x.fillStyle=kind==='road'?'#9ca3a5':kind==='walk'?'#ded6c7':'#b7c2c3';x.fillRect(0,0,size,size);
 for(let i=0;i<4200;i++){let v=Math.floor(105+rand()*135);x.fillStyle='rgba('+v+','+v+','+v+','+(kind==='road'?.32:.13)+')';x.fillRect(rand()*size,rand()*size,1+rand()*2,1+rand()*2);}
 if(kind==='walk'){x.strokeStyle='#a8aaa0';x.lineWidth=2;x.strokeRect(0,0,size,size);x.beginPath();x.moveTo(0,size/2);x.lineTo(size,size/2);x.stroke();}
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;}
const roadTexture=texture('road');roadTexture.repeat.set(122,122);palette.asphalt.map=roadTexture;palette.asphalt.color.setHex(0x666d72);
const walkTexture=texture('walk');walkTexture.repeat.set(13,13);palette.sidewalk.map=walkTexture;
const plane=new T.PlaneGeometry(1,1);plane.rotateX(-Math.PI/2);
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=64;shadowCanvas.height=64;{const x=shadowCanvas.getContext('2d');const g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(18,27,35,.65)');g.addColorStop(.5,'rgba(18,27,35,.35)');g.addColorStop(1,'rgba(18,27,35,0)');x.fillStyle=g;x.fillRect(0,0,64,64);}
const shadowTex=new T.CanvasTexture(shadowCanvas),shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
function movingShadow(g,w,d){let q=new T.Mesh(plane,shadowMat);q.position.y=.032;q.position.z=.06;q.scale.set(w,1,d);g.add(q);return q;}
const round=new T.SphereGeometry(1,12,8),cap=new T.CapsuleGeometry(1,1,4,8),motorMetal=mat(0x9ba8ae,.35,.42),hair=mat(0x29323a),leather=mat(0x50362f),rimPaint=mat(0x647482,.55,.4);
function box(w,h,d,x,y,z,material,parent=scene){if(parent===scene){ib('box_'+material.uuid,unit,material,x,y,z,w,h,d);return null;}let m=new T.Mesh(unit,material);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;}
let seed=13719;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const range=(a,b)=>a+rnd()*(b-a);
const grid=[-108,-72,-36,0,36,72,108],WORLD=116,ROAD=10;
const obstacles=[],minimapBlocks=[],instances={};
function batch(name,geometry,material,matrix){if(!instances[name])instances[name]={geometry,material,matrices:[]};instances[name].matrices.push(matrix);}
const dummy=new T.Object3D();
function ib(name,geo,material,x,y,z,sx,sy,sz,ry=0,rz=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();batch(name,geo,material,dummy.matrix.clone());}
function flush(){for(const b of Object.values(instances)){const m=new T.InstancedMesh(b.geometry,b.material,b.matrices.length);b.matrices.forEach((t,i)=>m.setMatrixAt(i,t));m.instanceMatrix.needsUpdate=true;scene.add(m);}}
box(244,1,244,0,-.65,0,palette.asphalt);box(270,.3,12,0,-.15,-121,palette.sand);
box(700,.1,320,0,-.74,-287,palette.water);
const waveGeo=new T.PlaneGeometry(1,1);waveGeo.rotateX(-Math.PI/2);
const waveMat=new T.MeshBasicMaterial({color:0x92d6c9,transparent:true,opacity:.30,depthWrite:false});
for(let i=0;i<135;i++)ib('wave',waveGeo,waveMat,range(-200,200),-.66,range(-230,-128),range(3,15),1,range(.10,.34));
box(250,.4,5,0,.1,-116,palette.sidewalk);
for(let i=-116;i<=116;i+=4){if(i>=-32&&i<=-16)continue;ib('railposts',unit,palette.white,i,.9,-118,0.15,1.5,.15);ib('rail',unit,palette.white,i,1.48,-118,4,.09,.1);}
const buildingMaterials=[0xe5b7a0,0xc8bba7,0x74999d,0x9e9aaa,0xd9ccad,0xb2c9c6,0xcc8c78,0x738ba5].map(c=>mat(c));
const trimMaterials=[0xf6e7d7,0x476573,0x7a7475].map(c=>mat(c));
const winMats=[mat(0x3b6478,.30,.1),mat(0x578d98,.32,.08),mat(0xe3b876,.65)];
function building(x,z,w,d,h,idx){
 let color=buildingMaterials[idx%buildingMaterials.length],trim=trimMaterials[idx%3];
 box(w,h,d,x,h/2,z,color);box(w+.5,.35,d+.5,x,h+.1,z,trim);
 // Art-deco bands separate floors; shallow roof equipment and podium create a distinct skyline.
 if(h>=12){for(let yy=3.2;yy<h-1;yy+=5.2){box(w+.15,.12,d+.15,x,yy,z,trim);}box(w*.46,.45,d*.55,x,h+.35,z,palette.dark);}
 if(h>27){const top=h+.75;box(w*.72,1.5,d*.68,x,top,z,color);box(w*.48,2,d*.42,x,top+1.5,z,trim);box(.13,3,.13,x,top+3.5,z,palette.dark);}
 box(w+.12,.24,d+.12,x,.28,z,palette.dark);
 if(h>13)box(w*.75,.6,d*.75,x,h+.65,z,color);
 obstacles.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,height:h});minimapBlocks.push([x,z,w,d]);
 let floors=Math.min(10,Math.floor((h-1)/2.6));
 for(let f=0;f<floors;f++){let y=1.8+f*2.6;if(y>h-1)continue;let wc=Math.floor((w-1)/2.4),dc=Math.floor((d-1)/2.4);
  for(let j=0;j<wc;j++){let xx=x-w/2+(j+.6)*(w-1)/wc+.5;let mi=(idx+f+j)%9===0?2:(idx+j)%2;
   ib('win'+mi,unit,winMats[mi],xx,y,z+d/2+.015,1.5,1.15,.08);ib('win'+mi,unit,winMats[mi],xx,y,z-d/2-.015,1.5,1.15,.08);}
  for(let j=0;j<dc;j++){let zz=z-d/2+(j+.6)*(d-1)/dc+.5,mi=(idx+f+j)%11===0?2:(idx+j)%2;ib('win'+mi,unit,winMats[mi],x+w/2+.015,y,zz,.08,1.15,1.5);ib('win'+mi,unit,winMats[mi],x-w/2-.015,y,zz,.08,1.15,1.5);}
 }
 if(h<18){
 let front=z+d/2;box(w+.6,.18,1.4,x,2.72,front+.69,trim);box(w*.72,2.22,.12,x,1.16,front+.10,palette.glass);
 for(let j=-1;j<=1;j++){box(.09,2.1,.10,x+j*w*.24,1.12,front+.20,trim);}
 box(w*.52,.46,.14,x,3.1,front+.12,idx%2?palette.dark:palette.gold);
 }
 ib('groundShadow',plane,shadowMat,x,.036,z+.85,w+2,1,d+2);
}
const treeGeo=new T.CylinderGeometry(.20,.34,1,8);
const frondGeo=(()=>{let v=[],ind=[];for(let i=0;i<=10;i++){let t=i/10,w=.48*Math.sin(Math.PI*t)**.7,z=t*2.3,y=.48*Math.sin(t*Math.PI)-.42*t*t;v.push(-w,y,z,0,y+.09*Math.sin(t*Math.PI),z,w,y,z);if(i<10){let j=i*3;ind.push(j,j+3,j+4,j,j+4,j+1,j+1,j+4,j+5,j+1,j+5,j+2);}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ind);g.computeVertexNormals();return g;})();
palette.leaf.side=T.DoubleSide;palette.leaf2.side=T.DoubleSide;
function palm(x,z,h){ib('trunk',treeGeo,palette.trunk,x,h/2,z,1,h,1);for(let j=0;j<9;j++){let a=j*Math.PI*2/9;ib('frond'+(j%2),frondGeo,j%2?palette.leaf:palette.leaf2,x,h+.05,z,1.1,1,1,a);}ib('groundShadow',plane,shadowMat,x,.037,z,2.4,1,2.4);}
const lampMat=mat(0xffe4a0);lampMat.emissive.setHex(0xb56b32);lampMat.emissiveIntensity=.4;
const marketCloth=[mat(0xe89f74),mat(0x52abaf),mat(0xf4c57a),mat(0xc083a6)],
 parkStone=mat(0xd4d4c3),parkGreen=mat(0x578b72),courtPaint=mat(0x587e8b),ochre=mat(0xb88a65),sunMetal=mat(0xdfb370,.36,.55);
const tentGeo=new T.ConeGeometry(1,.6,4);tentGeo.rotateY(Math.PI/4);
const sphereGeo=new T.SphereGeometry(1,10,7),cylGeo=new T.CylinderGeometry(1,1,1,12);
function obstacle(x,z,w,d,height){obstacles.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,height});}
function bench(x,z,rot=0){ib('parkBench',unit,palette.wood,x,.56,z,2.7,.18,.65,rot);ib('parkBenchBack',unit,palette.wood,x+Math.sin(rot)*.3,.91,z+Math.cos(rot)*.3,2.7,.43,.14,rot);for(let side of [-1,1])ib('parkBenchLegs',unit,palette.dark,x+Math.cos(rot)*side*.94,.28,z-Math.sin(rot)*side*.94,.15,.52,.45,rot);}
function planter(x,z,w=2,d=2){box(w,.55,d,x,.275,z,parkStone);box(w*.88,.10,d*.88,x,.60,z,parkGreen);for(let i=0;i<3;i++)ib('planterPlant',sphereGeo,palette.leaf2,x+(i-1)*w*.24,.74,z,.43,.40,.39);obstacle(x,z,w,d,.65);}
const servicePurple=mat(0x716286),serviceCream=mat(0xeccd9c);
function serviceKiosk(label,x,z){box(2.20,2.30,1.72,x,1.32,z,servicePurple);box(2.36,.22,1.94,x,2.56,z,serviceCream);box(1.60,1.24,.08,x,1.44,z-.90,palette.glass);box(1.6,.10,.52,x,.82,z-1.09,serviceCream);sign(label,2.8,.62,x,2.86,z-1.01);}
const archSigns = [];
function entrySign(label,w,x,z){for(const side of [-1,1])box(.12,4.2,.12,x+side*(w/2-.15),2.2,z,palette.dark);archSigns.push(sign(label,w,.9,x,4.1,z-.07));}
function market(x,z){box(24,.16,24,x,.28,z,parkStone);box(3.1,.03,23.5,x,.39,z,ochre);box(23.5,.03,3.1,x,.39,z,ochre);
 for(let ix of [-7.2,7.2])for(let iz of [-7,7]){let xx=x+ix,zz=z+iz,k=(ix>0?1:0)+(iz>0?2:0);
  ib('marketRoof'+k,tentGeo,marketCloth[k],xx,3.02,zz,4.4,1.3,4.4);box(5.8,.20,5.8,xx,2.64,zz,marketCloth[k]);for(let sx of [-2.7,2.7])for(let sz of [-2.7,2.7])box(.11,2.5,.11,xx+sx,1.43,zz+sz,palette.dark);
  box(4.35,.83,1.2,xx,.70,zz+(iz>0?-1.6:1.6),palette.wood);for(let a=0;a<6;a++)ib('marketProduce'+(a%2),sphereGeo,a%2?marketCloth[0]:marketCloth[2],xx+(a-2.5)*.6,1.29,zz+(iz>0?-1.6:1.6),.22,.22,.22);
  obstacle(xx,zz+(iz>0?-1.6:1.6),4.35,1.2,1.4);}
 for(let sx of [-1,1]){bench(x+sx*11,z);planter(x+sx*10.2,z+10,1.8,2.0);}
 entrySign('PALM MARKET',6.5,x,z-12.2);}
function garden(x,z){box(24,.16,24,x,.28,z,parkGreen);
 box(3,.09,24,x,.43,z,parkStone);box(24,.09,3,x,.43,z,parkStone);
 ib('pondRim',cylGeo,parkStone,x,.33,z,4.6,.38,4.6);ib('pondWater',cylGeo,palette.water,x,.56,z,4.16,.07,4.16);obstacle(x,z,6,6,.65);
 ib('fountainStem',cylGeo,sunMetal,x,1.11,z,.35,1.15,.35);ib('fountainBowl',cylGeo,parkStone,x,1.68,z,1.16,.25,1.16);ib('fountainSpire',cylGeo,sunMetal,x,2.32,z,.16,1.15,.16);ib('fountainOrb',sphereGeo,sunMetal,x,3.02,z,.31,.31,.31);
 const fountainWater=new T.MeshBasicMaterial({color:0xafe3e5,transparent:true,opacity:.52});for(let i=0;i<8;i++){let a=i*Math.PI/4;ib('fountainJet',sphereGeo,fountainWater,x+1.15*Math.sin(a),1.27,z+1.15*Math.cos(a),.055,.65,.055,a);}
 for(let sx of [-1,1])for(let sz of [-1,1]){bench(x+sx*7,z+sz*7);palm(x+sx*10,z+sz*10,6.5);planter(x+sx*10,z+sz*5,1.9,2.2);}
 entrySign('SKYLINE GARDENS',7.8,x,z-12.2);}
function sportsPark(x,z){box(24,.16,24,x,.28,z,parkGreen);box(17,.07,13,x,.42,z,courtPaint);
 const edge=.14;for(let sx of [-1,1])box(edge,.025,13,x+sx*8.5,.48,z,palette.white);for(let sz of [-1,1])box(17,.025,edge,x,.48,z+sz*6.5,palette.white);box(edge,.025,13,x,.48,z,palette.white);
 const circle=new T.TorusGeometry(1.7,.055,5,32);circle.rotateX(Math.PI/2);ib('courtCircle',circle,palette.white,x,.49,z,1,1,1);
 for(let side of [-1,1]){let xx=x+side*7.9;box(.14,3,.14,xx,1.9,z,palette.dark);box(.09,.78,1.45,xx-side*.6,3.1,z,palette.white);let hoop=new T.TorusGeometry(.32,.045,6,16);hoop.rotateX(Math.PI/2);ib('basket',hoop,marketCloth[0],xx-side*.94,2.87,z,1,1,1);}
 for(let sx of [-1,1]){bench(x+sx*6,z+10.2);palm(x+sx*11,z+10.8,5.8);}
 entrySign('NORTHLINE PARK',7.4,x,z-12.2);}
function sunspire(x,z,idx){box(23,.17,23,x,.28,z,parkStone);const h=43,w=18,d=18;
 building(x,z,w,d,26,idx);box(14,10,14,x,31,z,sunMetal);box(9,6,9,x,39,z,trimMaterials[0]);box(6,2.4,6,x,43,z,trimMaterials[0]);
 box(.24,8,.24,x,48,z,palette.dark);box(.6,.6,.6,x,52,z,marketCloth[0]);
 for(let f=0;f<5;f++){let y=27+f*1.8;for(let q of [-4,0,4]){ib('towerWin',unit,winMats[q===0?2:0],x+q,y,z-7.02,2,1.1,.08);ib('towerWin',unit,winMats[q===0?2:0],x+q,y,z+7.02,2,1.1,.08);}}
 for(let side of [-1,1]){box(.35,5.2,.35,x+side*3,2.9,z-9.5,sunMetal);box(7,.28,2.2,x,5.55,z-10,trimMaterials[0]);planter(x+side*10,z-8,1.6,2);}
 sign('SUNSPIRE TOWER',7,1.2,x,5.8,z-11.2);}
for(let i=0;i<6;i++)for(let j=0;j<6;j++){
 let x=(grid[i]+grid[i+1])/2,z=(grid[j]+grid[j+1])/2;box(26,.22,26,x,.11,z,palette.sidewalk);
 if(i===1&&j===1)market(x,z);
 else if(i===4&&j===4)garden(x,z);
 else if(i===0&&j===5)sportsPark(x,z);
 else if(i===3&&j===3)sunspire(x,z,i*7+j);
 else if(i===2&&j===0){box(22,.16,22,x,.26,z,palette.grass);box(2,.12,23,x,.39,z,palette.sidewalk);box(23,.12,2,x,.39,z,palette.sidewalk);for(let q=0;q<4;q++)palm(x+(q%2?8:-8),z+(q<2?8:-8),range(5,7));box(5,.4,5,x,.4,z,palette.white);box(3,.12,3,x,.65,z,palette.water);}
 else {const downtown=j>=3&&i>=2&&i<=4;let h=downtown?range(21,43):range(7,17);let idx=i*7+j;building(x-5.9,z,11,range(16,22),h,idx);building(x+6.2,z+range(-2,2),10.5,range(15,21),h*range(.48,.85),idx+3);}
 for(let k=0;k<2;k++){let xx=x+(k?11.8:-11.8),zz=z-11.8;palm(xx,zz,range(5.1,6.6));ib('lamp',unit,palette.dark,xx,2.5,z+11.6,.16,5,.16);ib('lampTop',unit,lampMat,xx,4.95,z+11.6,.58,.18,.38);}
}
const nsLight=new T.MeshBasicMaterial({color:0x63ef9d}),ewLight=new T.MeshBasicMaterial({color:0xff5368}),signalHousing=mat(0x202c32);
for(const x of grid)for(const z of grid){for(const [dx,dz] of [[-4.65,-4.65],[4.65,4.65]]){
 box(.13,3.75,.13,x+dx,1.88,z+dz,palette.dark);
 box(.35,.72,.30,x+dx,3.54,z+dz,signalHousing);box(.22,.23,.035,x+dx,3.57,z+dz-.17,nsLight);box(.22,.23,.035,x+dx,3.57,z+dz+.17,nsLight);
 box(.035,.23,.22,x+dx-.19,3.57,z+dz,ewLight);box(.035,.23,.22,x+dx+.19,3.57,z+dz,ewLight);
 }}
for(const g of grid){for(let k=-106;k<=106;k+=6){if(grid.some(v=>Math.abs(v-k)<6))continue;ib('dash',unit,palette.stripe,g,.025,k,.14,.026,2.5);ib('dash',unit,palette.stripe,k,.025,g,2.5,.026,.14);}for(const h of grid){for(let n=-3;n<=3;n++){ib('cross',unit,palette.white,g+n*1.1,.033,h+5.2,.6,.035,1.25);ib('cross',unit,palette.white,g+5.2,.033,h+n*1.1,1.25,.035,.6);}}}
function sign(label,w,h,x,y,z,color=0x53c5ba){const c=document.createElement('canvas');c.width=512;c.height=128;let q=c.getContext('2d');q.fillStyle='#193645';q.fillRect(0,0,512,128);q.strokeStyle='#f0bb84';q.lineWidth=8;q.strokeRect(5,5,502,118);q.fillStyle='#f5dbb5';q.font='bold 50px system-ui';q.textAlign='center';q.textBaseline='middle';q.fillText(label,256,64,470);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let m=new T.MeshBasicMaterial({map:tex});let g=new T.Mesh(new T.PlaneGeometry(w,h),m);g.position.set(x,y,z);g.rotation.y=Math.PI;scene.add(g);return g;}
entrySign('BAYVIEW PIER',6.4,-25,-119.2);
sign('BAYVIEW PLAZA',6.4,1.15,-18,3,-102.4);
sign('DOWNTOWN',6.5,1.1,-17,4.2,8);
const tealSign=mat(0x5ad5ce);tealSign.emissive.setHex(0x257f83);tealSign.emissiveIntensity=.3;
const peachSign=mat(0xfcb58b);peachSign.emissive.setHex(0x9c5f38);peachSign.emissiveIntensity=.25;
for(const [x,z] of [[-18,-72],[18,-36],[54,0],[-54,36]]){box(2.4,.15,.75,x,3.05,z-12.3,tealSign);box(.10,2.2,.16,x-1.12,1.85,z-12.3,peachSign);box(.10,2.2,.16,x+1.12,1.85,z-12.3,peachSign);}
serviceKiosk('SNACKS',-59,-64.5);serviceKiosk('GARAGE',6.55,-64.7);serviceKiosk('SAFEHOUSE',-65.5,78.3);
for(let i=0;i<5;i++){const x=-90+i*37,z=-123;const cloth=mat([0xf1b475,0x73baba,0xe9c8a3,0xc87879,0x8bbec6][i]);let g=new T.Group();g.position.set(x,.05,z);scene.add(g);box(.12,2.5,.12,0,1.25,0,palette.white,g);ovoid(g,new T.ConeGeometry(1.7,.6,10),cloth,0,2.8,0,1,1,1);box(1.5,.12,.82,-1,.24,1.5,palette.wood,g);}

for(let x=-104;x<=104;x+=16){palm(x,-113,range(5.5,8.1));ib('beachBench',unit,palette.wood,x,.55,-115,2.5,.16,.55);for(let u of [-.9,.9])ib('benchLeg',unit,palette.dark,x+u,.26,-115,.14,.5,.4);}
// Boardwalk furnishings, planters and planting beds use static instancing.
for(let k=-100;k<=100;k+=20){box(2.5,.44,1.45,k,.22,-111.8,palette.white);box(2.23,.12,1.20,k,.51,-111.8,palette.grass);for(let i=0;i<3;i++)ib('planterLeaf',round,palette.leaf2,k+(i-1)*.65,.78,-111.8,.35,.43,.39);}
box(15,.45,20,-25,.15,-129,palette.wood);for(let x=-32;x<=-18;x+=14){for(let z=-121;z>=-137;z-=4){box(.16,1,.16,x,.9,z,palette.white);box(.12,.12,3.9,x,1.35,z-1.9,palette.white);}}for(let x=-31.5;x<=-18.5;x+=1.4)box(1.23,.025,19.4,x,.39,-129,palette.wood);for(let z of [-125,-134]){box(.58,.17,2.55,-30.6,.87,z,palette.wood);box(.11,.43,2.55,-30.92,1.13,z,palette.wood);for(let dz of [-.85,.85])box(.4,.50,.13,-30.6,.59,z+dz,palette.dark);}box(3,.4,18,-9,.15,-130,palette.wood);for(let z=-120;z>=-137;z-=4){ib('dockPost',unit,palette.wood,-8,1,z,.3,2,.3);ib('dockPost',unit,palette.wood,-10,1,z,.3,2,.3);}
function boat(x,z,rot){let g=new T.Group();g.position.set(x,-.35,z);g.rotation.y=rot;scene.add(g);box(2,.6,5,0,.2,0,palette.white,g);box(1.3,.7,2,0,.75,-.3,palette.glass,g);box(.13,1.5,.13,0,1,0,palette.dark,g);}
boat(-19,-133,.12);boat(-36,-132,-.1);boat(-5,-136,.05);boat(35,-145,.3);flush();
const playerMat=mat(0x164b61),skin=mat(0xd99774),pants=mat(0x344253),shoe=mat(0x16212b);
function ovoid(g,geometry,material,x,y,z,sx,sy,sz){let m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
function human(body=playerMat,complexion=skin){let g=new T.Group();scene.add(g);movingShadow(g,1.4,1.1);
 const torso=ovoid(g,cap,body,0,1.12,0,.31,.32,.21);box(.45,.10,.34,0,.78,0,palette.dark,g);
 const head=ovoid(g,round,complexion,0,1.64,0,.205,.265,.205);ovoid(g,round,hair,0,1.79,-.035,.216,.115,.205);
 ovoid(g,round,complexion,0,1.63,.18,.045,.058,.065);for(let side of [-1,1]){ovoid(g,round,complexion,side*.205,1.65,0,.035,.075,.06);box(.038,.027,.018,side*.081,1.68,.177,hair,g);}
 let seams=box(.035,.49,.025,0,1.18,.205,palette.dark,g);box(.25,.12,.03,-.11,1.08,-.212,palette.dark,g);
 let limbs=[];for(let side of [-1,1]){let arm=new T.Group(),leg=new T.Group();arm.position.set(side*.31,1.36,0);ovoid(arm,cap,body,0,-.18,0,.093,.14,.105);ovoid(arm,round,complexion,0,-.44,0,.085,.12,.09);g.add(arm);
 leg.position.set(side*.15,.77,0);ovoid(leg,cap,pants,0,-.26,0,.125,.22,.125);ovoid(leg,round,shoe,0,-.60,.065,.13,.095,.21);g.add(leg);limbs.push([arm,leg]);}
 mergeFixed(g);g.userData={limbs,torso};return g;
}
const player=human();player.position.set(0,0,-107);
function anim(g,n,time,hit=0){for(let i=0;i<g.userData.limbs.length;i++){let [a,l]=g.userData.limbs[i],q=Math.sin(time*11+i*Math.PI)*Math.min(n/4,1)*.7;a.rotation.x=q;l.rotation.x=-q;if(hit>0&&i===1)a.rotation.x=-1.4*Math.sin(hit*Math.PI);}}
function loft(sections){const verts=[],idx=[];for(const [z,ws,bottom,top] of sections){verts.push(-ws,bottom,z,ws,bottom,z,ws*.9,top,z,-ws*.9,top,z);}for(let i=0;i<sections.length-1;i++){for(let j=0;j<4;j++){let a=i*4+j,b=i*4+(j+1)%4,c=b+4,d=a+4;idx.push(a,b,d,b,c,d);}}idx.push(0,3,1,1,3,2);let k=(sections.length-1)*4;idx.push(k,k+1,k+3,k+1,k+2,k+3);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return g;}
const sedanBody=loft([[-1.98,.75,.34,.69],[-1.58,.94,.25,.88],[.82,.94,.25,.88],[1.65,.92,.28,.73],[1.98,.74,.34,.59]]);
const cabinBody=loft([[-1.42,.82,.80,.84],[-.8,.72,.80,1.39],[.25,.72,.80,1.39],[.92,.83,.79,.84]]);
const tireGeo=new T.CylinderGeometry(.36,.36,.23,16),hubGeo=new T.CylinderGeometry(.20,.20,.245,12);
// Merge fixed mesh pieces sharing one material. Moving limbs and police flash meshes stay independent.
function mergeFixed(group,exclude=[]){const buckets=new Map();for(const m of group.children.slice()){if(!m.isMesh||exclude.includes(m)||m.material===shadowMat)continue;const mat=m.material;if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(m);}
 for(const [mat,meshes] of buckets){if(meshes.length<2)continue;let pos=[],nor=[],uv=[];for(const m of meshes){m.updateMatrix();let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);const v=geo.getAttribute('position'),n=geo.getAttribute('normal'),u=geo.getAttribute('uv');for(let i=0;i<v.count;i++){pos.push(v.getX(i),v.getY(i),v.getZ(i));nor.push(n?n.getX(i):0,n?n.getY(i):1,n?n.getZ(i):0);uv.push(u?u.getX(i):0,u?u.getY(i):0);}geo.dispose();group.remove(m);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));group.add(new T.Mesh(g,mat));}}
const lampWhite=new T.MeshBasicMaterial({color:0xfff2b5}),lampRed=new T.MeshBasicMaterial({color:0xff454a});
const carColors=[0xec977a,0x3c83a0,0xf5d2a0,0xd1e7df,0x765c83,0x8894b2].map(c=>mat(c,.55,.18));
function car(x,z,yaw,color,ai=false,police=false){let g=new T.Group();scene.add(g);g.position.set(x,.06,z);g.rotation.y=yaw;
 let col=police?palette.white:color.clone();movingShadow(g,2.7,5.1);ovoid(g,sedanBody,col,0,0,0,1,1,1);ovoid(g,cabinBody,palette.glass,0,0,0,1,1,1);box(1.37,.065,1.05,0,1.41,-.275,col,g);box(.065,.49,1.43,.80,1.03,-.18,col,g);box(.065,.49,1.43,-.80,1.03,-.18,col,g);
 box(1.9,.13,.2,0,.38,1.87,palette.dark,g);box(1.9,.13,.2,0,.38,-1.87,palette.dark,g);
 for(let s of [-1,1]){for(let p of [-1.18,1.18]){let wh=new T.Mesh(tireGeo,palette.rubber);wh.rotation.z=Math.PI/2;wh.position.set(s*.91,.36,p);g.add(wh);let hub=new T.Mesh(hubGeo,motorMetal);hub.rotation.z=Math.PI/2;hub.position.set(s*.94,.36,p);g.add(hub);}box(.40,.13,.10,s*.55,.61,1.93,lampWhite,g);box(.38,.13,.10,s*.55,.64,-1.94,lampRed,g);box(.17,.12,.26,s*1.01,1.13,.57,col,g);}
 let lights=[];if(police){const red=new T.MeshBasicMaterial({color:0xff3857}),blue=new T.MeshBasicMaterial({color:0x369bff});lights.push(box(.56,.18,.26,-.36,1.46,-.15,red,g),box(.56,.18,.26,.36,1.46,-.15,blue,g));}
 mergeFixed(g,lights);return {g,yaw,speed:0,ai,police,lights,paint:col,x,z,home:[x,z,yaw],axis:Math.abs(Math.sin(yaw))>.5?'x':'z',lane:Math.abs(Math.sin(yaw))>.5?Math.round(z/36)*36:Math.round(x/36)*36,turnLeft:0,turnFinish:0,stopReason:'',owned:!ai};
}
const cars=[car(3.2,-96,0,carColors[0])];for(let i=0;i<9;i++){let gz=grid[i%grid.length];cars.push(car(grid[(i+2)%7]+4.6,gz+10,0,carColors[(i+1)%6]));}
for(let i=0;i<8;i++){let lane=grid[i%7];let axis=i%2;let sign=i%3===0?-1:1;cars.push(car(axis?range(-106,106):lane+sign*2.7,axis?lane-sign*2.7:range(-106,106),axis?sign*Math.PI/2:sign===1?0:Math.PI,carColors[(i+2)%6],true));}
const taxi=car(-15,-110.7,Math.PI/2,mat(0xf3ba54,.48,.12),true);box(.64,.24,.38,0,1.55,-.15,new T.MeshBasicMaterial({color:0xffecc1}),taxi.g);taxi.taxi=true;cars.push(taxi);
const officers=[car(-108,72,0,carColors[0],false,true),car(108,0,Math.PI,carColors[1],false,true)];officers.forEach(o=>o.g.visible=false);
const pedestrians=[];const clothing=[0xb95363,0xb0af74,0x528b90,0x714e75,0xe1b78a].map(c=>mat(c));
for(let i=0;i<16;i++){let gg=human(clothing[i%5]),axis=i%2,street=grid[i%7],along=range(-100,100);gg.scale.setScalar(.88);gg.position.set(axis?along:street+(i%2?1:-1)*6.8,0,axis?street+6.5:along);pedestrians.push({g:gg,axis,dir:i%3===0?-1:1,speed:range(.65,1.35),hostile:false,hp:3});}
const enemies=[];for(let i=0;i<3;i++){let gg=human(mat(0xaa415a));gg.position.set(68+i*2,0,-29-i*1.8);gg.visible=false;enemies.push({g:gg,hp:3,last:0});}
const contact=human(mat(0xffc779));contact.position.set(-4,0,-100);contact.rotation.y=.5;
const safe=new T.Vector3(-72,0,72),drop=new T.Vector3(72,0,-36),meet=new T.Vector3(-4,0,-100);
let target=meet.clone();const landmarks=[
 {id:'marina',name:'Bayview Pier',position:new T.Vector3(-25,0,-131),desc:'A boardwalk over the turquoise harbor.'},
 {id:'market',name:'Palm Market',position:new T.Vector3(-54,0,-65),desc:'Bright market tents and street food.'},
 {id:'spire',name:'Sunspire Tower',position:new T.Vector3(18,0,5.5),desc:'The city’s stepped Art Deco landmark.'},
 {id:'gardens',name:'Skyline Gardens',position:new T.Vector3(54,0,43),desc:'A fountain and shaded public garden.'},
 {id:'northline',name:'Northline Park',position:new T.Vector3(-90,0,79),desc:'A neighborhood basketball court and park.'}
];let discovered=new Set(),exploreMode=false,exploreTarget=null;
const services=[
 {id:'market',name:'Palm Market',desc:'Buy a snack for your bag. Eat it later to restore 35 health.',cost:20,position:new T.Vector3(-54,0,-65)},
 {id:'garage',name:'Sunline Garage',desc:'Unlock custom paint and change your car’s color while parked here.',cost:100,position:new T.Vector3(0,0,-72)},
 {id:'home',name:'Northline Safehouse',desc:'Buy a home base. Rest here and start future sessions nearby.',cost:300,position:new T.Vector3(-72,0,72)}
];const paints=[{name:'Seafoam',color:0x65bbb0},{name:'Midnight violet',color:0x625a91},{name:'Sunset orange',color:0xed9d5c},{name:'Glacier blue',color:0x72a9d4}];
let snacks=0,homeOwned=false,homeActive=false,paintUnlocked=false,paintIndex=-1,serviceTarget=null,servicesOpen=false;
function applyPaint(c){if(c&&paintUnlocked&&paintIndex>=0&&paintIndex<paints.length)c.paint.color.setHex(paints[paintIndex].color);}
function isNearService(s){return dist(pos(),s.position)<7.2;}
function nextPaint(){return paints[(paintIndex+1)%paints.length];}
function goHome(){player.position.set(-72,0,69);player.rotation.y=0;yaw=0;}
function buyService(id){if(!servicesOpen||phase!=='meet')return;const s=services.find(k=>k.id===id);if(!s||!isNearService(s)){return;}
 if(id==='market'){if(vehicle){setServiceNote('Step out of the car to shop.');return;}if(snacks>=5){setServiceNote('Your bag is full (5 snacks).');return;}if(cash<20){setServiceNote('You need $20 in game cash.');return;}cash-=20;snacks++;save();setServiceNote('Snack purchased. Use it when injured.');}
 if(id==='garage'){if(!vehicle){setServiceNote('Bring a car to the garage.');return;}if(Math.abs(vehicle.speed)>1.3){setServiceNote('Stop the car first.');return;}if(!paintUnlocked){if(cash<100){setServiceNote('You need $100 in game cash.');return;}cash-=100;paintUnlocked=true;}paintIndex=(paintIndex+1)%paints.length;applyPaint(vehicle);applyPaint(cars[0]);save();setServiceNote('Paint applied: '+paints[paintIndex].name+'.');}
 if(id==='home'){if(vehicle){setServiceNote('Step out of the car first.');return;}if(!homeOwned){if(cash<300){setServiceNote('You need $300 in game cash.');return;}cash-=300;homeOwned=true;homeActive=true;health=100;save();setServiceNote('Safehouse purchased. Home is your next launch point.');}else {health=100;save();setServiceNote('Rested at home. Health restored.');}}
 renderServices();hud(1);}
function trackService(id){let s=services.find(k=>k.id===id);if(!s)return;exploreMode=false;exploreTarget=null;serviceTarget=s;closeServices();notify('Follow the purple marker to '+s.name+'.');}
function setServiceNote(t){$('service-note').textContent=t;}
function toggleHomeSpawn(){const s=services.find(k=>k.id==='home');if(!servicesOpen||!homeOwned||!isNearService(s)||vehicle)return;homeActive=!homeActive;save();setServiceNote(homeActive?'Next launch: safehouse':'Next launch: Bayview Marina');renderServices();}
function useSnack(){if(snacks<=0){if(servicesOpen)setServiceNote('No snacks in your bag.');else notify('No snacks in your bag.');return;}if(health>=100){if(servicesOpen)setServiceNote('Already at full health. Snack kept.');else notify('Already at full health.');return;}
 snacks--;health=Math.min(100,health+35);save();if(servicesOpen){setServiceNote('Snack used. Health restored.');renderServices();}else notify('Snack used • +health');hud(1);}
function renderServices(){if(!servicesOpen)return;let p=pos();$('service-cash').textContent='$'+cash.toLocaleString();$('service-snacks').textContent=snacks+'/5';
 $('service-list').innerHTML=services.map(s=>{let near=isNearService(s),distance=Math.round(dist(p,s.position)),caption=s.id==='market'?'Buy snack · $20':s.id==='garage'?(paintUnlocked?'Choose '+nextPaint().name+' · free':'Unlock paint · $100'):homeOwned?'Rest at home · free':'Buy safehouse · $300';
 let extra=s.id==='home'&&homeOwned?'<button data-home="toggle" '+(!near||vehicle?'disabled':'')+'>'+ (homeActive?'Spawn: safehouse':'Spawn: marina')+'</button>':'';
 return '<article class="service-card"><div><span>'+distance+' m • '+(near?'AT LOCATION':'WAYPOINT')+'</span><b>'+s.name+'</b><p>'+s.desc+'</p></div><div class="service-actions"><button data-track="'+s.id+'">TRACK</button><button class="buy" data-buy="'+s.id+'" '+(!near?'disabled':'')+'>'+caption+'</button>'+extra+'</div></article>';}).join('');
 $('service-use').disabled=snacks<=0;$('service-use').textContent='USE SNACK ('+snacks+')';}
function openServices(){if(!playing||phase!=='meet')return;servicesOpen=true;clearControls();$('services-panel').classList.remove('hidden');setServiceNote('Visit a purple map location to spend game cash.');renderServices();}
function closeServices(){if(!servicesOpen)return;servicesOpen=false;$('services-panel').classList.add('hidden');hud(1);}

function nearestLandmark(){const p=pos();const todo=landmarks.filter(l=>!discovered.has(l.id));todo.sort((a,b)=>dist(p,a.position)-dist(p,b.position));return todo[0]??null;}
function visualTarget(){if(phase==='meet'&&exploreMode&&exploreTarget)return exploreTarget.position;if(phase==='meet'&&serviceTarget)return serviceTarget.position;return target;}
function toggleExplore(){if(!playing||phase!=='meet')return;if(exploreMode){exploreMode=false;exploreTarget=null;notify('Explorer guide closed.');return;}exploreTarget=nearestLandmark();if(!exploreTarget){notify('You discovered every landmark.');return;}serviceTarget=null;exploreMode=true;notify('Discover '+exploreTarget.name+' • follow the teal marker.');}
function updateExploration(){if(!exploreMode||phase!=='meet'||!exploreTarget)return;let p=pos();if(dist(p,exploreTarget.position)<4.3){
 if(exploreTarget.id==='marina'&&p.z>-126)return;
 discovered.add(exploreTarget.id);cash+=75;save();const name=exploreTarget.name;exploreTarget=nearestLandmark();
 if(!exploreTarget){exploreMode=false;notify('CITY EXPLORER COMPLETE • '+name+' +$75');}else notify('DISCOVERED: '+name+' • +$75');}}const raceRoute=[[0,-72],[36,-72],[36,-36],[0,-36],[0,-108]].map(([x,z])=>new T.Vector3(x,0,z));let raceIndex=0,raceTime=0;
const ring=new T.Mesh(new T.TorusGeometry(1.6,.12,8,36),new T.MeshBasicMaterial({color:0xffca65}));ring.rotation.x=Math.PI/2;scene.add(ring);
const beacon=new T.Mesh(new T.CylinderGeometry(.15,.55,4,12,1,true),new T.MeshBasicMaterial({color:0xffc85d,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false}));scene.add(beacon);
const diamond=new T.Mesh(new T.OctahedronGeometry(.40),new T.MeshBasicMaterial({color:0xffd57c}));scene.add(diamond);
const keys=new Set();let stick={x:0,y:0,id:null},look={id:null,x:0,y:0},boost=false,brake=false,playing=false,started=false,vehicle=null,yaw=0,pitch=.25,health=100,wanted=0,phase='meet',cash=0,completed=0,hit=0,cooldown=0,escape=0,lastDamage=0,toasts=0,gameTime=0,heatClear=0,impactCooldown=0,impactCount=0,lastImpact='';
let story = readStory(), memoryOnly = false;
try{let s=JSON.parse(localStorage.getItem('sunline-v1')||'{}') || {};
story = readStory(s.story);cash=Math.max(0,Number(s.cash)||0);completed=Math.max(0,Number(s.completed)||0);if(Array.isArray(s.discovered))for(const id of s.discovered){if(landmarks.some(l=>l.id===id))discovered.add(id);}snacks=Math.max(0,Math.min(5,Math.floor(Number(s.snacks)||0)));homeOwned=s.homeOwned===true;homeActive=homeOwned&&s.homeActive===true;paintUnlocked=s.paintUnlocked===true;paintIndex=paintUnlocked&&Number.isInteger(s.paintIndex)?Math.max(-1,Math.min(paints.length-1,s.paintIndex)):-1;}catch{memoryOnly=true;}
if(homeActive){goHome();const c=cars[0];c.g.position.set(-69.2,.06,63);c.home=[-69.2,63,0];}applyPaint(cars[0]);
function save(){
  try {
    localStorage.setItem('sunline-v1',JSON.stringify({
      cash,completed,discovered:[...discovered],snacks,homeOwned,homeActive,
      paintUnlocked,paintIndex,story
    }));
    memoryOnly=false;
  } catch { memoryOnly=true; }
}
const pos=()=>vehicle?vehicle.g.position:player.position;
const clamp=T.MathUtils.clamp,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function canMove(x,z,r=.35){if(x<-WORLD+r||x>WORLD-r||z>WORLD-r)return false;
 if(z<-114+r){if(r>=.7)return false;if(z>=-118+r){return true;}return x>-32+r&&x<-18-r&&z>-138+r;}return !obstacles.some(b=>x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1);}
function openSegment(a,b,r=.9){const d=dist(a,b),n=Math.max(1,Math.ceil(d/2.0));for(let i=1;i<=n;i++){let t=i/n;if(!canMove(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r))return false;}return true;}
function roadAim(p,target){if(openSegment(p,target))return target;let nodes=[];for(const x of grid)for(const z of grid){let q={x,z};let a=dist(p,q);if(a>1.3&&a<=40&&openSegment(p,q)){let cost=a+Math.abs(target.x-x)+Math.abs(target.z-z);if(openSegment(q,target))cost-=10;nodes.push({q,cost});}}nodes.sort((a,b)=>a.cost-b.cost);return nodes[0]?.q||target;}
function move(p,dx,dz,r){if(canMove(p.x+dx,p.z,r))p.x+=dx;if(canMove(p.x,p.z+dz,r))p.z+=dz;}
function overlapCar(x,z,a,other){let b=other.yaw,dx=other.g.position.x-x,dz=other.g.position.z-z;let af=[Math.sin(a),Math.cos(a)],ar=[Math.cos(a),-Math.sin(a)],bf=[Math.sin(b),Math.cos(b)],br=[Math.cos(b),-Math.sin(b)];for(const v of [af,ar,bf,br]){let vdot=q=>Math.abs(v[0]*q[0]+v[1]*q[1]);if(Math.abs(dx*v[0]+dz*v[1])>1.77*(vdot(af)+vdot(bf))+.80*(vdot(ar)+vdot(br)))return false;}return true;}
function carBlock(c,x,z,a=c.yaw){for(const q of [...cars,...officers]){if(q===c||(q.police&&!q.g.visible))continue;if(Math.hypot(q.g.position.x-x,q.g.position.z-z)>4.4)continue;if(overlapCar(x,z,a,q)){const already=overlapCar(c.g.position.x,c.g.position.z,c.yaw,q);if(already&&Math.hypot(q.g.position.x-x,q.g.position.z-z)>dist(q.g.position,c.g.position)+.0001)continue;return q;}}return null;}
function vehicleStep(c,dx,dz,a){const p=c.g.position,xx=p.x+dx,zz=p.z+dz;
 // Keep the vehicle center inside the road geometry; oriented overlap handles other cars.
 if(!canMove(xx,zz,.8))return 'wall';
 const hit=carBlock(c,xx,zz,a);if(hit)return hit;
 p.x=xx;p.z=zz;return null;}
function closestCar(){let best=null,d=5.5;for(const c of cars){if(c.ai&&(phase!=='meet'||exploreMode||Math.abs(c.speed)>1.6))continue;let v=dist(player.position,c.g.position);if(v<d){d=v;best=c;}}return best;}

// Third Bell is opt-in. The world and relay timer stop while a sheet is open.
const storyPanel = $('story-panel');
const renderRadioWorld = makeStoryWorld({T, scene, human, box, mat, mergeFixed, ovoid, round, palette, landmarks});
const routeTo = planStreets(grid, landmarks, canMove);
const drawChevrons = makeChevrons(T, scene);
const bells = makeBells();
let storyScreen = '', relayTime = 0, noteIndex = 0, lastReward = 0, guide = null;
const live = () => relayTime > 0;
const stopId = () => live() ? 'northline' : story.checkpoint;
const storyDestination = () => landmarks.find(l => l.id === stopId());
const canTalk = () => phase === 'story' && !vehicle && !live() && dist(pos(),target) < 4.3;

function clearControls() {
  keys.clear();
  stick = {x:0,y:0,id:null};
  look.id = null;
  boost = false;
  brake = false;
  $('knob').style.transform = '';
  $('attack').classList.remove('held');
  $('sprint').classList.remove('held');
}
function openStory(screen='journal') {
  if (!playing || servicesOpen || (phase!=='meet' && phase!=='story')) return;
  clearControls();
  storyScreen = screen;
  $('game').classList.toggle('on-air',screen==='ending');
  renderJournal({
    story, screen, active: phase==='story', live:live(), remaining:relayTime,
    noteIndex, memoryOnly, landmarks, reward:lastReward
  });
}
function closeStory() {
  if (!storyPanel.open) return;
  storyScreen = '';
  $('game').classList.remove('on-air');
  storyPanel.close();
  clearControls();
  hud(1);
}
function setStoryTarget() {
  target.copy(storyDestination().position);
  guide = null;
  hud(1);
}
function followStory() {
  if (phase!=='meet' || !currentStop(story)) return;
  setPhase('story');
  contact.visible = false;
  setStoryTarget();
  closeStory();
  notify('Third Bell · Follow the coral arrows');
}
function suspendStory() {
  if (phase==='story') {
    noteIndex = relayTime = 0;
    setPhase('meet');
    notify(memoryOnly?'Story paused for this session.':'Story paused · Resume from the journal');
  }
  closeStory();
}
function resolveStop(ending) {
  const result = advance(story, {id:story.checkpoint, ending});
  if (!result || phase!=='story') return;
  story = result.story;
  cash += result.cash;
  if (result.job) completed++;
  lastReward = result.cash;
  noteIndex = relayTime = 0;
  save();
  if (story.checkpoint==='complete') {
    if (!story.muted) bells(ending==='tape'?CALL:[1,0,2,2]);
    setPhase('meet');
    hud(1);
    openStory('ending');
    return;
  }
  setStoryTarget();
  if (story.checkpoint==='northline') {
    openStory('talk');
    return;
  }
  closeStory();
  const receipt = lastReward ? '+$'+lastReward+' · ' : '';
  notify(receipt + (memoryOnly?'Session only · ':'') + currentStop(story).objective);
}
function startRelay(retry=false) {
  if (story.checkpoint!=='gardens' || phase!=='story') return;
  if (retry) {
    // A retry is explicitly offered at the last charging point. Leave the car parked.
    if (vehicle) { vehicle.speed=0; vehicle=null; player.visible=true; }
    const origin = storyDestination().position;
    player.position.set(origin.x,0,origin.z);
  }
  // Turn towards the street before the clock starts. The fountain is behind the runner.
  yaw = player.rotation.y = Math.PI;
  camPos.set(player.position.x,4.15,player.position.z+6.4);
  relayTime = RELAY_SECONDS;
  setStoryTarget();
  closeStory();
  notify('Reach Northline Park on foot · '+RELAY_SECONDS+' s');
}
function playNote(n) {
  if (storyScreen!=='talk' || story.checkpoint!=='spire' || !canTalk()) return;
  if (!story.muted) bells([n]);
  if (CALL[noteIndex]!==n) {
    noteIndex = 0;
    openStory('miss');
    return;
  }
  noteIndex++;
  if (noteIndex===CALL.length) resolveStop();
  else {
    // Keep keyboard focus and touch targets stable between notes.
    const cells = storyPanel.querySelectorAll('.radio-call li');
    cells[noteIndex-1].classList.add('lit');
    cells[noteIndex-1].removeAttribute('aria-current');
    cells[noteIndex-1].textContent = '✓ '+cells[noteIndex-1].textContent;
    cells[noteIndex].setAttribute('aria-current','step');
  }
}
function dismissStory() {
  if (storyScreen==='lost' || storyScreen==='miss') suspendStory();
  else closeStory();
}
function storyAction(action) {
  if (!storyPanel.open) return;
  if (action==='sound') {
    story.muted = !story.muted;
    save();
    const sound = $('story-sound');
    sound.textContent = story.muted?'Bells off':'Bells on';
    sound.setAttribute('aria-pressed', String(!story.muted));
    if (!story.muted) bells([1]);
  } else if (action==='close') dismissStory();
  else if (action==='journal') openStory();
  else if (action==='suspend') suspendStory();
  else if (action==='start') followStory();
  else if (action==='replay' && story.checkpoint==='complete') {
    story = replay(story);
    save();
    followStory();
  } else if (action==='retry') {
    if (storyScreen==='lost') startRelay(true);
    else if (storyScreen==='miss') openStory('talk');
  } else if (storyScreen==='talk' && canTalk()) {
    if (action==='accept') {
      if (story.checkpoint==='gardens') startRelay();
      else if (story.checkpoint==='marina' || story.checkpoint==='market') resolveStop();
    } else if (action==='tape'||action==='crowd') {
      if (story.checkpoint==='northline') resolveStop(action);
    } else if (/^note-[012]$/.test(action)) playNote(Number(action.at(-1)));
  }
}
$('story').addEventListener('click',()=>openStory());
storyPanel.addEventListener('click',e=>{
  const button = e.target.closest('button[data-action]');
  if (button) storyAction(button.dataset.action);
});
storyPanel.addEventListener('cancel',e=>{e.preventDefault();dismissStory();});

function tickStory(dt) {
  if (!live()) return;
  relayTime = Math.max(0,relayTime-dt);
  if (!live()) {
    setStoryTarget();
    openStory('lost');
  } else if (!vehicle && dist(pos(),target)<4.3) resolveStop();
}
function storyGuide(p) {
  if (phase!=='story') {
    guide = null;
    drawChevrons(null);
    return;
  }
  if (!guide || dist(guide.line[0],p)>0.7) {
    guide = routeTo(p,stopId());
    drawChevrons(guide.line);
  }
}
function mapStoryRoute(ctx,o,r) {
  if (!guide) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const point of guide.line) ctx.lineTo(o+point.x*r,o+point.z*r);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#102735';
  ctx.stroke();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#ff8c73';
  ctx.stroke();
  ctx.restore();
}
function storyHud(p,d) {
  const loc = storyDestination();
  const step = currentStop(story);
  const at = canTalk();
  const head = live() ? 'LAST CROSSING · '+Math.ceil(relayTime)+' s' :
    'THIRD BELL · '+(STOPS.indexOf(step)+1)+'/5';
  const near = vehicle && d < (loc.id==='marina'?28:16);
  const title = live() ? 'Reach Northline Park' : loc.name;
  const prompt = live() ? 'Finish on foot' : step.objective;
  const hint = near ? 'Exit and continue on foot' : at ? step.verb+' · '+(step.id==='spire'?'Radio link':step.speaker) :
    guide.meters+' m · '+prompt;
  const next = guide.line[1];
  const bearing = Math.atan2(next.x-p.x,next.z-p.z);
  const arrow = at?'':'<i style="transform:rotate('+angle(bearing,yaw)+'rad)"></i>';
  return '<span>'+head+'</span><b>'+title+'</b><small>'+hint+'</small>'+arrow;
}

function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');toasts=3.3;}
function setPhase(next){
  // Hide incompatible jobs immediately, including between two animation frames.
  for (const id of ['challenge','circuit','explore','services']) $(id).hidden=next!=='meet';
  $('story').hidden=next!=='meet' && next!=='story';
  if(next!=='meet'){exploreMode=false;exploreTarget=null;serviceTarget=null;}phase=next;target.copy(next==='meet'?meet:next==='delivery'?drop:(next==='escape'||next==='heat')?safe:next==='brawl'?drop:meet);if(next==='escape'){wanted=2;escape=0;officers.forEach((o,i)=>{o.g.visible=true;o.speed=0;o.g.position.set(i===0?36:108,.06,-36);o.yaw=i===0?Math.PI/2:-Math.PI/2;});}
 if(next==='meet'){wanted=0;heatClear=0;escape=0;officers.forEach(o=>o.g.visible=false);enemies.forEach(e=>e.g.visible=false);contact.visible=true;}}
function launchPatrol(index){const p=pos();let spots=[];for(const x of grid)for(const z of grid){let d=Math.hypot(x-p.x,z-p.z);if(d>=26&&d<=53)spots.push({x,z,d});}spots.sort((a,b)=>a.d-b.d);const q=spots[Math.min(index*2,Math.max(0,spots.length-1))]||{x:-72,z:72};const o=officers[index];o.g.position.set(q.x,.06,q.z);o.yaw=Math.atan2(p.x-q.x,p.z-q.z);o.g.rotation.y=o.yaw;o.nav=null;o.speed=0;o.g.visible=true;}
function addHeat(reason){if(phase==='meet'){setPhase('heat');wanted=1;heatClear=0;escape=0;launchPatrol(0);notify(reason+' • lose the patrol.');}
 else if(phase==='heat'){if(wanted<3){wanted++;heatClear=0;if(wanted>=2&&!officers[1].g.visible)launchPatrol(1);notify('HEAT INCREASED • '+wanted+' stars');}}}
function complete(){cash+=250;completed++;save();setPhase('meet');notify('ROUTE COMPLETE  •  +$250');}
function interact(){if(!playing||servicesOpen||storyPanel.open)return;if(canTalk()){openStory('talk');return;}if(vehicle){const p=vehicle.g.position,a=vehicle.yaw;const options=[a+Math.PI/2,a-Math.PI/2,a+Math.PI];const d=options.find(t=>canMove(p.x+Math.sin(t)*2,p.z+Math.cos(t)*2,.4));if(d===undefined){notify('No room to exit');return;}player.position.set(p.x+Math.sin(d)*2,0,p.z+Math.cos(d)*2);player.visible=true;player.rotation.y=a;vehicle=null;notify('On foot');return;}
 if(phase==='meet'&&dist(player.position,meet)<5.5){contact.visible=false;setPhase('delivery');notify('Courier job accepted. Reach the downtown marker.');return;}
 const c=closestCar();if(c){let civilian=c.ai;vehicle=c;c.ai=false;c.owned=true;c.turnLeft=0;c.stopReason='';player.visible=false;yaw=c.yaw;if(civilian)addHeat('Traffic car taken');else notify('Drive with the left stick. RUN becomes boost.');return;}notify('Move closer to a parked car or contact.');}
function startCircuit(){if(!playing||phase!=='meet')return;if(!vehicle){notify('Enter a parked car to start the street circuit.');return;}raceIndex=0;raceTime=90;setPhase('circuit');target.copy(raceRoute[0]);contact.visible=false;notify('Street Circuit • five checkpoints, 90 seconds.');}
function strike(){if(!playing||servicesOpen||storyPanel.open||vehicle||cooldown>0)return;cooldown=.55;hit=1;let struck=false;for(const e of enemies){if(e.g.visible&&e.hp>0&&dist(e.g.position,player.position)<2.5){e.hp--;struck=true;if(e.hp===0){e.g.visible=false;notify('Opponent down');}break;}}if(!struck)notify('Empty swing');}
function resetRun(reason){if(vehicle){vehicle.g.position.set(...[vehicle.home[0],.06,vehicle.home[1]]);vehicle.speed=0;vehicle.yaw=vehicle.home[2];vehicle.g.rotation.y=vehicle.yaw;vehicle=null;}player.visible=true;if(homeActive)goHome();else {player.position.set(0,0,-107);yaw=0;}health=100;setPhase('meet');notify(reason);}
function updateMission(dt){let p=pos();if(phase==='story'){tickStory(dt);return;}if(phase==='delivery'&&dist(p,drop)<5){setPhase('escape');notify('Delivery made! Lose the patrol at the safehouse.');}
 if(phase==='escape'){let nearest=Math.min(...officers.map(c=>dist(c.g.position,p)));if(dist(p,safe)<7){escape+=dt;if(escape>2.5){complete();}}else escape=0;if(nearest<4.3){lastDamage+=dt;if(lastDamage>1){lastDamage=0;health-=8;}}}
 if(phase==='heat'){let visible=officers.filter(c=>c.g.visible),nearest=Math.min(...visible.map(c=>dist(c.g.position,p)));
  let hidden=nearest>24&&visible.every(c=>dist(c.g.position,p)>36||!openSegment(c.g.position,p,.4));
  heatClear=hidden?heatClear+dt:0;if(dist(p,safe)<7)escape+=dt;else escape=0;
  if(heatClear>=8||escape>=3){setPhase('meet');notify('WANTED LEVEL CLEARED');}
  else if(nearest<4){lastDamage+=dt;if(lastDamage>1.2){lastDamage=0;health-=6;}}
 }
 if(phase==='circuit'){raceTime-=dt;if(raceTime<=0){setPhase('meet');notify('Circuit time expired. Try again.');}else if(vehicle&&dist(p,target)<5.5){raceIndex++;if(raceIndex===raceRoute.length){cash+=400;completed++;save();setPhase('meet');notify('CIRCUIT COMPLETE • +$400');}else {target.copy(raceRoute[raceIndex]);notify('Checkpoint '+raceIndex+' / '+raceRoute.length);}}}
 if(phase==='brawl'&&enemies.every(e=>!e.g.visible)){cash+=100;completed++;save();setPhase('meet');notify('Boardwalk cleared • +$100');}
}
function startBrawl(){if(!playing||phase!=='meet')return;contact.visible=false;setPhase('brawl');enemies.forEach((e,i)=>{e.g.position.set(68+i*2,0,-29-i*1.8);e.hp=3;e.g.visible=true;});notify('Brawler challenge: reach downtown and defeat three opponents.');}
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(storyPanel.open) {
    if (k==='escape'||k==='j') {
      e.preventDefault();
      if(!e.repeat) dismissStory();
    } else if (!e.repeat && ['1','2','3'].includes(k)) {
      playNote(Number(k)-1);
    }
    return;
  }
  if(servicesOpen){if(!e.repeat && (k==='escape'||k==='m'))closeServices();return;}
  if(k==='escape'){if(!e.repeat)toggle();return;}
  if(!playing)return;
  keys.add(k);
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  if(e.repeat)return;
  if(k==='e')interact();
  if(k==='f')strike();
  if(k==='b')startBrawl();
  if(k==='r')startCircuit();
  if(k==='g')toggleExplore();
  if(k==='m')openServices();
  if(k==='h')useSnack();
  if(k==='j')openStory();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',clearControls);
document.addEventListener('visibilitychange',()=>{
  clearControls();
  if(document.hidden && playing && !storyPanel.open && !servicesOpen)toggle();
});
let joystick=$('joystick'),knob=$('knob');
function stickMove(e){let r=joystick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.34,n=Math.max(1,Math.hypot(dx,dy)/limit);stick.x=dx/n/limit;stick.y=-dy/n/limit;knob.style.transform='translate('+dx/n+'px,'+dy/n+'px)';}
joystick.addEventListener('pointerdown',e=>{if(stick.id!==null)return;stick.id=e.pointerId;joystick.setPointerCapture(e.pointerId);stickMove(e);});joystick.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)stickMove(e);});
function endStick(e){if(e.pointerId===stick.id){stick={x:0,y:0,id:null};knob.style.transform='';}}joystick.addEventListener('pointerup',endStick);joystick.addEventListener('pointercancel',endStick);
renderer.domElement.addEventListener('pointerdown',e=>{if(!playing||look.id!==null)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(look.id===e.pointerId){yaw-= (e.clientX-look.x)*.006;pitch=clamp(pitch+(e.clientY-look.y)*.003,-.12,.6);look.x=e.clientX;look.y=e.clientY;}});
function endLook(e){if(look.id===e.pointerId)look.id=null;}renderer.domElement.addEventListener('pointerup',endLook);renderer.domElement.addEventListener('pointercancel',endLook);
$('interact').addEventListener('pointerdown',interact);$('attack').addEventListener('pointerdown',e=>{if(vehicle){brake=true;$('attack').setPointerCapture(e.pointerId);$('attack').classList.add('held');}else strike();});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])$('attack').addEventListener(evt,()=>{brake=false;$('attack').classList.remove('held');});
$('sprint').addEventListener('pointerdown',e=>{boost=true;$('sprint').setPointerCapture(e.pointerId);$('sprint').classList.add('held');});for(const evt of ['pointerup','pointercancel','lostpointercapture'])$('sprint').addEventListener(evt,()=>{boost=false;$('sprint').classList.remove('held');});
$('attack').addEventListener('dblclick',()=>{if(phase==='meet')startBrawl();});$('pause').addEventListener('click',toggle);$('services').addEventListener('click',openServices);$('service-close').addEventListener('click',closeServices);$('service-use').addEventListener('click',useSnack);$('snackQuick').addEventListener('click',useSnack);$('service-list').addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.track)trackService(b.dataset.track);else if(b.dataset.buy)buyService(b.dataset.buy);else if(b.dataset.home)toggleHomeSpawn();});$('challenge').addEventListener('click',()=>{if(playing)startBrawl();});$('circuit').addEventListener('click',()=>{if(playing)startCircuit();});$('explore').addEventListener('click',toggleExplore);
function toggle(){clearControls();if(storyPanel.open){dismissStory();return;}if(servicesOpen){closeServices();return;}if(playing){playing=false;$('overlay').classList.remove('hidden');$('start').innerHTML='RESUME <span>→</span>';}else{playing=true;$('overlay').classList.add('hidden');if(!started){started=true;notify(story.checkpoint==='marina'?'Open Story or follow the gold marker.':'Continue Third Bell in your journal.');}}}
$('start').addEventListener('click',toggle);
const ctx=$('minimap').getContext('2d');function map(){const r=180/280,o=90;ctx.clearRect(0,0,180,180);ctx.fillStyle='#213640';ctx.fillRect(0,0,180,180);ctx.fillStyle='#347d8d';ctx.fillRect(0,0,180,Math.max(4,o-119*r));ctx.fillStyle='#71838a';for(const q of grid){ctx.fillRect(o+(q-4)*r,4,8*r,172);ctx.fillRect(4,o+(q-4)*r,172,8*r);}ctx.fillStyle='#b2aba0';for(const [x,z,w,d] of minimapBlocks)ctx.fillRect(o+(x-w/2)*r,o+(z-d/2)*r,w*r,d*r);for(const l of landmarks){ctx.fillStyle=discovered.has(l.id)?'#94c7b0':'#47c4c5';const x=o+l.position.x*r,z=o+l.position.z*r;ctx.beginPath();ctx.moveTo(x,z-3);ctx.lineTo(x+3,z);ctx.lineTo(x,z+3);ctx.lineTo(x-3,z);ctx.closePath();ctx.fill();}for(const service of services){const x=o+service.position.x*r,z=o+service.position.z*r;ctx.fillStyle=service.id==='home'&&homeOwned?'#dab2f7':'#ad8be4';ctx.fillRect(x-2.7,z-2.7,5.4,5.4);}mapStoryRoute(ctx,o,r);let v=visualTarget();ctx.fillStyle=phase==='story'?'#ff826a':exploreMode&&phase==='meet'?'#58e1db':serviceTarget&&phase==='meet'?'#be92ef':'#ffce72';ctx.beginPath();ctx.arc(o+v.x*r,o+v.z*r,4.5,0,7);ctx.fill();for(const e of officers)if(e.g.visible){ctx.fillStyle='#f75d69';ctx.fillRect(o+e.g.position.x*r-2,o+e.g.position.z*r-2,4,4);}let p=pos();ctx.save();ctx.translate(o+p.x*r,o+p.z*r);ctx.rotate(-yaw+Math.PI);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();}
let hudTimer=0;
const warmTint=new T.Color(0xffc39b),blueTint=new T.Color(0x91c5ec);
function atmosphere(t){let f=(Math.sin(t/100)+1)*.25;sun.color.copy(warmTint).lerp(blueTint,f);sun.intensity=2.7-f*.7;hemi.intensity=2.0+f*.3;disc.position.y=43-f*15;}
function hud(dt){hudTimer-=dt;if(hudTimer>0)return;hudTimer=.10;let p=pos(),v=visualTarget(),d=Math.round(dist(p,v));let district=p.z<-84?'BAYVIEW MARINA':p.z>65?'NORTHLINE':p.z>0?'SUNSPIRE DISTRICT':'PALM QUARTER';$('district').textContent=district+' • '+(17+Math.floor((42+gameTime/4)/60)%3)+':'+String(Math.floor(42+gameTime/4)%60).padStart(2,'0');$('money').textContent='$'+cash.toLocaleString();$('wanted').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);$('hp').style.width=clamp(health,0,100)+'%';$('mode').textContent=vehicle?Math.round(Math.abs(vehicle.speed)*3.6)+' KM/H':'ON FOOT';let head=phase==='meet'?'FREE ROAM':phase==='delivery'?'COURIER RUN':phase==='escape'?'LOSE THE PATROL':phase==='heat'?'FREE ROAM PURSUIT':phase==='circuit'?'STREET CIRCUIT':'BOARDWALK BRAWL';let title=phase==='meet'?'Meet the courier at the marina':phase==='delivery'?'Deliver the package downtown':phase==='escape'?'Reach the safehouse and hold':phase==='heat'?'Escape the patrol or reach safehouse':phase==='circuit'?'Checkpoint '+(raceIndex+1)+' of '+raceRoute.length:'Defeat three opponents';let help=phase==='meet'?'Gold marker · '+d+' m':phase==='escape'?(d<7?'Stay here · '+Math.max(0,Math.ceil(2.5-escape))+'s':d+' m to safehouse'):phase==='heat'?(heatClear>0?'Evading · '+Math.max(0,Math.ceil(8-heatClear))+'s':'Safehouse · '+d+' m'):phase==='circuit'?Math.ceil(raceTime)+' s left · '+d+' m':d+' m to objective';if(phase==='meet'&&serviceTarget){head='CITY SERVICES';title=serviceTarget.name;help=d<7?'At location · open City Services':d+' m · Follow purple marker';}if(phase==='meet'&&exploreMode&&exploreTarget){head='CITY EXPLORER · '+discovered.size+'/'+landmarks.length;title=exploreTarget.name;help=d+' m · '+exploreTarget.desc;}
  storyGuide(p);
  const tracking=phase==='story';
  $('mission').classList.toggle('radio-route',tracking);
  $('mission').classList.toggle('urgent',live()&&relayTime<10);
  $('mission').innerHTML=tracking?storyHud(p,d):'<span>'+head+'</span><b>'+title+'</b><small>'+help+'</small>';
  $('story').classList.toggle('tracking',tracking);
  $('story').querySelector('span').textContent=tracking?'JOURNAL':story.checkpoint==='complete'?'REPLAY':story.checkpoint==='marina'?'STORY':'RESUME';
  $('interact').classList.toggle('radio-ready',canTalk());

 $('interact').innerHTML=canTalk()?currentStop(story).verb.toUpperCase()+'<small>STORY</small>':vehicle?'EXIT<small>CAR</small>':phase==='meet'&&dist(player.position,meet)<5.5?'TALK<small>COURIER</small>':closestCar()?.ai?'TAKE CAR<small>ADDS HEAT</small>':'ENTER<small>CAR</small>';$('sprint').innerHTML=(vehicle?'BOOST':'RUN')+'<small>HOLD</small>';$('attack').innerHTML=vehicle?'BRAKE<small>HOLD</small>':'FIGHT<small>TAP</small>';$('explore').textContent=(exploreMode?'CLOSE GUIDE':'EXPLORE CITY')+' · '+discovered.size+'/'+landmarks.length;$('snackQuick').hidden=!(snacks>0&&health<100);$('snackQuick').textContent='SNACK '+snacks;map();}
function update(dt){gameTime+=dt;impactCooldown=Math.max(0,impactCooldown-dt);if(toasts>0){toasts-=dt;if(toasts<=0)$('toast').classList.remove('show');}let sx=clamp(stick.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),-1,1),sy=clamp(stick.y+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),-1,1),fast=boost||keys.has('shift');
 hit=Math.max(0,hit-dt*2.5);cooldown=Math.max(0,cooldown-dt);
 if(vehicle){let c=vehicle;let max=fast?24:17;let braking=brake||keys.has('f')||keys.has(' ');c.speed+= (sy*(sy<0?8:15)-c.speed*(Math.abs(sy)<.05?2.8:.65))*dt;if(braking)c.speed*=Math.exp(-8*dt);c.speed=clamp(c.speed,-7,max);if(Math.abs(c.speed)>.25)c.yaw-=sx*1.65*dt*Math.sign(c.speed)*Math.min(1,Math.abs(c.speed)/5);let x=Math.sin(c.yaw)*c.speed*dt,z=Math.cos(c.yaw)*c.speed*dt;let impact=vehicleStep(c,x,z,c.yaw);
 if(impact){let speed=Math.abs(c.speed);c.speed*=.13;if(speed>3&&impactCooldown<=0){impactCount++;lastImpact=impact==='wall'?'wall':'vehicle';impactCooldown=2;notify(impact==='wall'?'Watch the curb':'Bumper impact');if(impact!=='wall'&&speed>7.2&&(phase==='meet'||phase==='heat'))addHeat('Collision reported');}}
 c.g.rotation.y=c.yaw;if(look.id===null)yaw+=angle(yaw,c.yaw)*Math.min(1,dt*2.3);}
 else {let n=Math.hypot(sx,sy);if(n>1){sx/=n;sy/=n;n=1;}let speed=fast?8.2:4.7,dx=(Math.sin(yaw)*sy-Math.cos(yaw)*sx)*speed,dz=(Math.cos(yaw)*sy+Math.sin(yaw)*sx)*speed;
 // right is local camera +X: with a camera behind +Z-facing player, +X screen-right is negative world X.
 if(n>.07){move(player.position,dx*dt,dz*dt,.38);player.rotation.y+=angle(player.rotation.y,Math.atan2(dx,dz))*Math.min(1,dt*14);}anim(player,n*speed,gameTime,hit);player.position.y=player.position.z<-119?.39:player.position.z<-114?.22:0;}
 let nsGo=Math.floor(gameTime/12)%2===0;nsLight.color.setHex(nsGo?0x63ef9d:0xff5368);ewLight.color.setHex(nsGo?0xff5368:0x63ef9d);
 for(const c of cars){if(!c.ai||c===vehicle)continue;
  let p=c.g.position,along=c.axis==='x'?p.x:p.z,lateral=c.axis==='x'?p.z:p.x,sgn=c.axis==='x'?Math.sign(Math.sin(c.yaw))||1:Math.sign(Math.cos(c.yaw))||1;
  if(c.turnLeft>0){let step=Math.min(dt,c.turnLeft);c.yaw-=Math.PI/1.32*step;let x=Math.sin(c.yaw)*6.4*step,z=Math.cos(c.yaw)*6.4*step;let block=vehicleStep(c,x,z,c.yaw);if(!block){c.turnLeft-=step;}else{c.yaw+=Math.PI/1.32*step;c.speed=0;c.stopReason='traffic';}if(c.turnLeft<=0.0001){c.turnLeft=0;c.yaw=c.turnFinish;c.speed=5.5;let l=c.axis==='x'?-Math.sign(Math.sin(c.yaw))*2.7:Math.sign(Math.cos(c.yaw))*2.7;if(c.axis==='x')p.z=c.lane+l;else p.x=c.lane+l;}c.g.rotation.y=c.yaw;continue;}
  if(sgn*along>109.65){c.turnLeft=1.32;c.turnFinish=c.yaw-Math.PI;continue;}
  let want=c.taxi?7.2:6.4;let red=c.axis==='z'?!nsGo:nsGo;c.stopReason='';
  if(red){let ahead=Infinity;for(const g of grid){let d=(g-along)*sgn;if(d>=5.6&&d<ahead)ahead=d;}if(ahead<15){want=Math.min(want,Math.max(0,(ahead-6.3)*1.8));if(want<2.0)c.stopReason='signal';}}
  for(const q of cars){if(q===c)continue;let qa=c.axis==='x'?q.g.position.x:q.g.position.z,ql=c.axis==='x'?q.g.position.z:q.g.position.x,d=(qa-along)*sgn;if(Math.abs(ql-lateral)<1.6&&d>0&&d<10){let target=Math.max(0,(d-4.5)*1.55);if(target<want){want=target;if(want<2)c.stopReason='traffic';}}}
  c.speed+=(want-c.speed)*Math.min(1,dt*(want<c.speed?5:2.1));let block=vehicleStep(c,Math.sin(c.yaw)*c.speed*dt,Math.cos(c.yaw)*c.speed*dt,c.yaw);if(block){c.speed=0;c.stopReason='traffic';}c.g.rotation.y=c.yaw;
 }
 for(const p of pedestrians){let g=p.g;if(vehicle&&dist(g.position,vehicle.g.position)<4.3){let a=Math.atan2(g.position.x-vehicle.g.position.x,g.position.z-vehicle.g.position.z);move(g.position,Math.sin(a)*1.6*dt,Math.cos(a)*1.6*dt,.35);}if(p.axis)g.position.x+=p.dir*p.speed*dt;else g.position.z+=p.dir*p.speed*dt;let q=p.axis?'x':'z';if(Math.abs(g.position[q])>111){p.dir*=-1;g.position[q]=clamp(g.position[q],-111,111);}g.rotation.y=p.axis?p.dir*Math.PI/2:p.dir===1?0:Math.PI;anim(g,p.speed,gameTime);}
 for(const e of enemies){let g=e.g;if(!g.visible)continue;let p=pos(),d=dist(g.position,p);if(d<30&&d>1.25){let a=Math.atan2(p.x-g.position.x,p.z-g.position.z);g.rotation.y=a;move(g.position,Math.sin(a)*2.7*dt,Math.cos(a)*2.7*dt,.4);anim(g,2.7,gameTime);}if(d<1.55&&!vehicle&&gameTime-e.last>1.3){health-=5;e.last=gameTime;}}
 for(const p of officers){if(!p.g.visible)continue;let target=pos(),d=dist(target,p.g.position);if(!p.nav||gameTime>p.navAt||dist(p.g.position,p.nav)<2.0){p.nav=roadAim(p.g.position,target);p.navAt=gameTime+.65;}let a=Math.atan2(p.nav.x-p.g.position.x,p.nav.z-p.g.position.z);
 // Choose an open direction toward player; intersections and collision boundaries keep cars on the road.
 let candidates=[a,a+.65,a-.65,a+1.2,a-1.2];let step=Math.min(d,vehicle?11:5.9)*dt;let choice=candidates.find(q=>canMove(p.g.position.x+Math.sin(q)*Math.max(step,.7),p.g.position.z+Math.cos(q)*Math.max(step,.7),.85));if(choice!==undefined){p.yaw+=angle(p.yaw,choice)*Math.min(1,dt*6);vehicleStep(p,Math.sin(p.yaw)*step,Math.cos(p.yaw)*step,p.yaw);}p.g.rotation.y=p.yaw;p.lights.forEach((l,i)=>l.visible=Math.floor(gameTime*5+i)%2===0);}
 updateMission(dt);updateExploration();if(health<=0)resetRun('BUSTED • Back at the marina.');hud(dt);
}
const camPos=new T.Vector3(0,5.8,-114),focus=new T.Vector3();
function visual(dt){atmosphere(gameTime);const p=pos(),d=vehicle?9.6:6.4,h=vehicle?4.1:3.15,desired=new T.Vector3(p.x-Math.sin(yaw)*d,p.y+h+pitch*4,p.z-Math.cos(yaw)*d);
 // Shorten camera when a building is between the desired point and the avatar.
 for(let f=1;f>.18;f-=.12){let x=p.x+(desired.x-p.x)*f,z=p.z+(desired.z-p.z)*f;let blocked=obstacles.some(b=>x>b.x0-.3&&x<b.x1+.3&&z>b.z0-.3&&z<b.z1+.3&&desired.y<b.height);if(!blocked){desired.x=x;desired.z=z;break;}}
 camPos.lerp(desired,Math.min(1,dt*8));camera.position.copy(camPos);focus.set(p.x+Math.sin(yaw)*2,p.y+(vehicle?1.1:1.5)+pitch*2,p.z+Math.cos(yaw)*2);camera.lookAt(focus);sky.position.copy(camera.position);for(const c of cars)c.g.visible=dist(c.g.position,p)<93;for(const npc of pedestrians)npc.g.visible=dist(npc.g.position,p)<67;
  const onAir = storyScreen==='ending';
  if (onAir) {
    // Keep the stage above the ending sheet and clear of the park entrance.
    const portrait = camera.aspect < 1;
    camera.position.set(-90,portrait?16:9.25,portrait?70:74);
    camera.lookAt(-90,portrait?-6.2:-1.95,82);
  }
  for (const sign of archSigns) {
    sign.visible = !onAir && (dist(camera.position,sign.position)>6.7 ||
      (sign.position.z-p.z)*(sign.position.z-camera.position.z)>0);
  }
  renderRadioWorld({p,stop:phase==='story'?stopId():null,ending:story.endings.at(-1),
    time:onAir?performance.now()/1000:gameTime});

  const mark=visualTarget(),y=phase==='story'?.51:mark.z<-119?.45:.08;
  const markColor=phase==='story'?0xff725c:exploreMode&&phase==='meet'?0x52dfd6:serviceTarget&&phase==='meet'?0xbe92ef:0xffca65;ring.material.color.setHex(markColor);beacon.material.color.setHex(markColor);diamond.material.color.setHex(markColor);ring.position.set(mark.x,y,mark.z);ring.scale.setScalar(1+.12*Math.sin(gameTime*3));beacon.position.set(mark.x,2+y,mark.z);diamond.position.set(mark.x,4.2+y+.3*Math.sin(gameTime*2),mark.z);diamond.rotation.y+=dt;renderer.render(scene,camera);}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);
window.addEventListener('orientationchange',resize);
let last=performance.now();function tick(now){let dt=Math.min(.18,(now-last)/1000);last=now;if(playing&&!servicesOpen&&!storyPanel.open&&!document.hidden){let left=dt;while(left>.0001&&!storyPanel.open){let step=Math.min(.04,left);update(step);left-=step;}}visual(dt);requestAnimationFrame(tick);}hud(1);requestAnimationFrame(tick);
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
// Read-only diagnostics for smoke tests and accessibility tooling.
window.sunlineState=()=>({playing,phase,gameSeconds:gameTime,
  story:{...story,endings:[...story.endings],screen:storyScreen,relayTime,noteIndex,
    target:phase==='story'?stopId():null,memoryOnly,
    path:guide?.line.map(({x,z})=>({x,z}))||[],canInteract:canTalk()},
  cash,completed,health,wanted,discovered:[...discovered],snacks,homeOwned,homeActive,paintUnlocked,paintIndex,servicesOpen,serviceTarget:serviceTarget?.id??null,exploreMode,exploreTarget:exploreTarget?.id??null,traffic:cars.filter(c=>c.ai).map(c=>({x:c.g.position.x,z:c.g.position.z,speed:c.speed,axis:c.axis,stop:c.stopReason,taxi:!!c.taxi})),signalNS:Math.floor(gameTime/12)%2===0,heatClear,impactCount,lastImpact,vehicle:!!vehicle,speed:vehicle?vehicle.speed:0,vehicleYaw:vehicle?vehicle.yaw:null,raceIndex,raceTime,position:{x:pos().x,z:pos().z},cameraYaw:yaw,frameDrawCalls:renderer.info.render.calls,
  frameTriangles:renderer.info.render.triangles, renderRatio:renderer.getPixelRatio(),
  memory:{...renderer.info.memory}});
