import * as T from './vendor/three.module.min.js';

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
for(let i=-116;i<=116;i+=4){ib('railposts',unit,palette.white,i,.9,-118,0.15,1.5,.15);ib('rail',unit,palette.white,i,1.48,-118,4,.09,.1);}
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
for(let i=0;i<6;i++)for(let j=0;j<6;j++){
 let x=(grid[i]+grid[i+1])/2,z=(grid[j]+grid[j+1])/2;box(26,.22,26,x,.11,z,palette.sidewalk);
 const plaza=(i===1&&j===1)||(i===4&&j===4)||(i===2&&j===0);
 if(plaza){box(22,.16,22,x,.26,z,palette.grass);box(2,.12,23,x,.39,z,palette.sidewalk);box(23,.12,2,x,.39,z,palette.sidewalk);for(let q=0;q<4;q++)palm(x+(q%2?8:-8),z+(q<2?8:-8),range(5,7));box(5,.4,5,x,.4,z,palette.white);box(3,.12,3,x,.65,z,palette.water);}
 else {const downtown=j>=3&&i>=2&&i<=4;let h=downtown?range(21,43):range(7,17);let idx=i*7+j;building(x-5.9,z,11,range(16,22),h,idx);building(x+6.2,z+range(-2,2),10.5,range(15,21),h*range(.48,.85),idx+3);}
 for(let k=0;k<2;k++){let xx=x+(k?11.8:-11.8),zz=z-11.8;palm(xx,zz,range(5.1,6.6));ib('lamp',unit,palette.dark,xx,2.5,z+11.6,.16,5,.16);ib('lampTop',unit,lampMat,xx,4.95,z+11.6,.58,.18,.38);}
}
for(const g of grid){for(let k=-106;k<=106;k+=6){if(grid.some(v=>Math.abs(v-k)<6))continue;ib('dash',unit,palette.stripe,g,.025,k,.14,.026,2.5);ib('dash',unit,palette.stripe,k,.025,g,2.5,.026,.14);}for(const h of grid){for(let n=-3;n<=3;n++){ib('cross',unit,palette.white,g+n*1.1,.033,h+5.2,.6,.035,1.25);ib('cross',unit,palette.white,g+5.2,.033,h+n*1.1,1.25,.035,.6);}}}
function sign(label,w,h,x,y,z,color=0x53c5ba){const c=document.createElement('canvas');c.width=512;c.height=128;let q=c.getContext('2d');q.fillStyle='#193645';q.fillRect(0,0,512,128);q.strokeStyle='#f0bb84';q.lineWidth=8;q.strokeRect(5,5,502,118);q.fillStyle='#f5dbb5';q.font='bold 50px system-ui';q.textAlign='center';q.textBaseline='middle';q.fillText(label,256,64,470);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let m=new T.MeshBasicMaterial({map:tex});let g=new T.Mesh(new T.PlaneGeometry(w,h),m);g.position.set(x,y,z);g.rotation.y=Math.PI;scene.add(g);}
sign('BAYVIEW MARINA',8,1.2,-10,3.5,-111.9);
sign('SUNLINE HOTEL',6.4,1.15,-22,5,-99.8);sign('PALM MARKET',6.5,1.1,18,4.2,-63.8);
sign('DOWNTOWN',6.5,1.1,-17,4.2,8);
const tealSign=mat(0x5ad5ce);tealSign.emissive.setHex(0x257f83);tealSign.emissiveIntensity=.3;
const peachSign=mat(0xfcb58b);peachSign.emissive.setHex(0x9c5f38);peachSign.emissiveIntensity=.25;
for(const [x,z] of [[-18,-72],[18,-36],[54,0],[-54,36]]){box(2.4,.15,.75,x,3.05,z-12.3,tealSign);box(.10,2.2,.16,x-1.12,1.85,z-12.3,peachSign);box(.10,2.2,.16,x+1.12,1.85,z-12.3,peachSign);}
for(let i=0;i<5;i++){const x=-90+i*37,z=-123;const cloth=mat([0xf1b475,0x73baba,0xe9c8a3,0xc87879,0x8bbec6][i]);let g=new T.Group();g.position.set(x,.05,z);scene.add(g);box(.12,2.5,.12,0,1.25,0,palette.white,g);ovoid(g,new T.ConeGeometry(1.7,.6,10),cloth,0,2.8,0,1,1,1);box(1.5,.12,.82,-1,.24,1.5,palette.wood,g);}

for(let x=-104;x<=104;x+=16){palm(x,-113,range(5.5,8.1));ib('beachBench',unit,palette.wood,x,.55,-115,2.5,.16,.55);for(let u of [-.9,.9])ib('benchLeg',unit,palette.dark,x+u,.26,-115,.14,.5,.4);}
// Boardwalk furnishings, planters and planting beds use static instancing.
for(let k=-100;k<=100;k+=20){box(2.5,.44,1.45,k,.22,-111.8,palette.white);box(2.23,.12,1.20,k,.51,-111.8,palette.grass);for(let i=0;i<3;i++)ib('planterLeaf',round,palette.leaf2,k+(i-1)*.65,.78,-111.8,.35,.43,.39);}
box(15,.45,20,-25,.15,-129,palette.wood);box(3,.4,18,-9,.15,-130,palette.wood);for(let z=-120;z>=-137;z-=4){ib('dockPost',unit,palette.wood,-8,1,z,.3,2,.3);ib('dockPost',unit,palette.wood,-10,1,z,.3,2,.3);}
function boat(x,z,rot){let g=new T.Group();g.position.set(x,-.35,z);g.rotation.y=rot;scene.add(g);box(2,.6,5,0,.2,0,palette.white,g);box(1.3,.7,2,0,.75,-.3,palette.glass,g);box(.13,1.5,.13,0,1,0,palette.dark,g);}
boat(-19,-133,.12);boat(-36,-132,-.1);boat(-5,-136,.05);boat(35,-145,.3);flush();
const playerMat=mat(0x164b61),skin=mat(0xd99774),pants=mat(0x344253),shoe=mat(0x16212b);
function ovoid(g,geometry,material,x,y,z,sx,sy,sz){let m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
function human(body=playerMat){let g=new T.Group();scene.add(g);movingShadow(g,1.4,1.1);
 const torso=ovoid(g,cap,body,0,1.12,0,.31,.32,.21);box(.45,.10,.34,0,.78,0,palette.dark,g);
 const head=ovoid(g,round,skin,0,1.64,0,.205,.265,.205);ovoid(g,round,hair,0,1.79,-.035,.216,.115,.205);
 ovoid(g,round,skin,0,1.63,.18,.045,.058,.065);for(let side of [-1,1]){ovoid(g,round,skin,side*.205,1.65,0,.035,.075,.06);box(.038,.027,.018,side*.081,1.68,.177,hair,g);}
 let seams=box(.035,.49,.025,0,1.18,.205,palette.dark,g);box(.25,.12,.03,-.11,1.08,-.212,palette.dark,g);
 let limbs=[];for(let side of [-1,1]){let arm=new T.Group(),leg=new T.Group();arm.position.set(side*.31,1.36,0);ovoid(arm,cap,body,0,-.18,0,.093,.14,.105);ovoid(arm,round,skin,0,-.44,0,.085,.12,.09);g.add(arm);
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
 let col=police?palette.white:color;movingShadow(g,2.7,5.1);ovoid(g,sedanBody,col,0,0,0,1,1,1);ovoid(g,cabinBody,palette.glass,0,0,0,1,1,1);box(1.37,.065,1.05,0,1.41,-.275,col,g);box(.065,.49,1.43,.80,1.03,-.18,col,g);box(.065,.49,1.43,-.80,1.03,-.18,col,g);
 box(1.9,.13,.2,0,.38,1.87,palette.dark,g);box(1.9,.13,.2,0,.38,-1.87,palette.dark,g);
 for(let s of [-1,1]){for(let p of [-1.18,1.18]){let wh=new T.Mesh(tireGeo,palette.rubber);wh.rotation.z=Math.PI/2;wh.position.set(s*.91,.36,p);g.add(wh);let hub=new T.Mesh(hubGeo,motorMetal);hub.rotation.z=Math.PI/2;hub.position.set(s*.94,.36,p);g.add(hub);}box(.40,.13,.10,s*.55,.61,1.93,lampWhite,g);box(.38,.13,.10,s*.55,.64,-1.94,lampRed,g);box(.17,.12,.26,s*1.01,1.13,.57,col,g);}
 let lights=[];if(police){const red=new T.MeshBasicMaterial({color:0xff3857}),blue=new T.MeshBasicMaterial({color:0x369bff});lights.push(box(.56,.18,.26,-.36,1.46,-.15,red,g),box(.56,.18,.26,.36,1.46,-.15,blue,g));}
 mergeFixed(g,lights);return {g,yaw,speed:0,ai,police,lights,x,z,home:[x,z,yaw],axis:Math.abs(Math.sin(yaw))>.5?'x':'z'};
}
const cars=[car(3.2,-96,0,carColors[0])];for(let i=0;i<9;i++){let gz=grid[i%grid.length];cars.push(car(grid[(i+2)%7]+3,gz+10,0,carColors[(i+1)%6]));}
for(let i=0;i<8;i++){let lane=grid[i%7];let axis=i%2;let sign=i%3===0?-1:1;cars.push(car(axis?range(-106,106):lane+sign*2.7,axis?lane-sign*2.7:range(-106,106),axis?sign*Math.PI/2:sign===1?0:Math.PI,carColors[(i+2)%6],true));}
const officers=[car(-108,72,0,carColors[0],false,true),car(108,0,Math.PI,carColors[1],false,true)];officers.forEach(o=>o.g.visible=false);
const pedestrians=[];const clothing=[0xb95363,0xb0af74,0x528b90,0x714e75,0xe1b78a].map(c=>mat(c));
for(let i=0;i<16;i++){let gg=human(clothing[i%5]),axis=i%2,street=grid[i%7],along=range(-100,100);gg.scale.setScalar(.88);gg.position.set(axis?along:street+Math.sign(i%3-1)*6.8,0,axis?street+6.5:along);pedestrians.push({g:gg,axis,dir:i%3===0?-1:1,speed:range(.65,1.35),hostile:false,hp:3});}
const enemies=[];for(let i=0;i<3;i++){let gg=human(mat(0xaa415a));gg.position.set(68+i*2,0,-29-i*1.8);gg.visible=false;enemies.push({g:gg,hp:3,last:0});}
const contact=human(mat(0xffc779));contact.position.set(-4,0,-100);contact.rotation.y=.5;
const safe=new T.Vector3(-72,0,72),drop=new T.Vector3(72,0,-36),meet=new T.Vector3(-4,0,-100);
let target=meet.clone();const raceRoute=[[0,-72],[36,-72],[36,-36],[0,-36],[0,-108]].map(([x,z])=>new T.Vector3(x,0,z));let raceIndex=0,raceTime=0;
const ring=new T.Mesh(new T.TorusGeometry(1.6,.12,8,36),new T.MeshBasicMaterial({color:0xffca65}));ring.rotation.x=Math.PI/2;scene.add(ring);
const beacon=new T.Mesh(new T.CylinderGeometry(.15,.55,4,12,1,true),new T.MeshBasicMaterial({color:0xffc85d,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false}));scene.add(beacon);
const diamond=new T.Mesh(new T.OctahedronGeometry(.40),new T.MeshBasicMaterial({color:0xffd57c}));scene.add(diamond);
const keys=new Set();let stick={x:0,y:0,id:null},look={id:null,x:0,y:0},boost=false,brake=false,playing=false,started=false,vehicle=null,yaw=0,pitch=.25,health=100,wanted=0,phase='meet',cash=0,completed=0,hit=0,cooldown=0,escape=0,lastDamage=0,toasts=0,gameTime=0;
try{let s=JSON.parse(localStorage.getItem('sunline-v1')||'{}');cash=Math.max(0,Number(s.cash)||0);completed=Math.max(0,Number(s.completed)||0);}catch{}
function save(){try{localStorage.setItem('sunline-v1',JSON.stringify({cash,completed}));}catch{}}
const pos=()=>vehicle?vehicle.g.position:player.position;
const clamp=T.MathUtils.clamp,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function canMove(x,z,r=.35){if(x<-WORLD+r||x>WORLD-r||z<-114+r||z>WORLD-r)return false;return !obstacles.some(b=>x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1);}
function openSegment(a,b,r=.9){const d=dist(a,b),n=Math.max(1,Math.ceil(d/2.0));for(let i=1;i<=n;i++){let t=i/n;if(!canMove(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r))return false;}return true;}
function roadAim(p,target){if(openSegment(p,target))return target;let nodes=[];for(const x of grid)for(const z of grid){let q={x,z};let a=dist(p,q);if(a>1.3&&a<=40&&openSegment(p,q)){let cost=a+Math.abs(target.x-x)+Math.abs(target.z-z);if(openSegment(q,target))cost-=10;nodes.push({q,cost});}}nodes.sort((a,b)=>a.cost-b.cost);return nodes[0]?.q||target;}
function move(p,dx,dz,r){if(canMove(p.x+dx,p.z,r))p.x+=dx;if(canMove(p.x,p.z+dz,r))p.z+=dz;}
function closestCar(){let best=null,d=5.5;for(const c of cars){if(c.ai)continue;let v=dist(player.position,c.g.position);if(v<d){d=v;best=c;}}return best;}
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');toasts=3.3;}
function setPhase(next){phase=next;target.copy(next==='meet'?meet:next==='delivery'?drop:next==='escape'?safe:next==='brawl'?drop:meet);if(next==='escape'){wanted=2;escape=0;officers.forEach((o,i)=>{o.g.visible=true;o.speed=0;o.g.position.set(i===0?36:108,.06,-36);o.yaw=i===0?Math.PI/2:-Math.PI/2;});}
 if(next==='meet'){wanted=0;officers.forEach(o=>o.g.visible=false);enemies.forEach(e=>e.g.visible=false);contact.visible=true;}}
function complete(){cash+=250;completed++;save();setPhase('meet');notify('ROUTE COMPLETE  •  +$250');}
function interact(){if(!playing)return;if(vehicle){const p=vehicle.g.position,a=vehicle.yaw;const options=[a+Math.PI/2,a-Math.PI/2,a+Math.PI];const d=options.find(t=>canMove(p.x+Math.sin(t)*2,p.z+Math.cos(t)*2,.4));if(d===undefined){notify('No room to exit');return;}player.position.set(p.x+Math.sin(d)*2,0,p.z+Math.cos(d)*2);player.visible=true;player.rotation.y=a;vehicle=null;notify('On foot');return;}
 if(phase==='meet'&&dist(player.position,meet)<5.5){contact.visible=false;setPhase('delivery');notify('Courier job accepted. Reach the downtown marker.');return;}
 const c=closestCar();if(c){vehicle=c;player.visible=false;yaw=c.yaw;notify('Drive with the left stick. RUN becomes boost.');return;}notify('Move closer to a parked car or contact.');}
function startCircuit(){if(phase!=='meet')return;if(!vehicle){notify('Enter a parked car to start the street circuit.');return;}raceIndex=0;raceTime=90;setPhase('circuit');target.copy(raceRoute[0]);contact.visible=false;notify('Street Circuit • five checkpoints, 90 seconds.');}
function strike(){if(!playing||vehicle||cooldown>0)return;cooldown=.55;hit=1;let struck=false;for(const e of enemies){if(e.g.visible&&e.hp>0&&dist(e.g.position,player.position)<2.5){e.hp--;struck=true;if(e.hp===0){e.g.visible=false;notify('Opponent down');}break;}}if(!struck)notify('Empty swing');}
function resetRun(reason){if(vehicle){vehicle.g.position.set(...[vehicle.home[0],.06,vehicle.home[1]]);vehicle.speed=0;vehicle.yaw=vehicle.home[2];vehicle.g.rotation.y=vehicle.yaw;vehicle=null;}player.visible=true;player.position.set(0,0,-107);health=100;yaw=0;setPhase('meet');notify(reason);}
function updateMission(dt){let p=pos();if(phase==='delivery'&&dist(p,drop)<5){setPhase('escape');notify('Delivery made! Lose the patrol at the safehouse.');}
 if(phase==='escape'){let nearest=Math.min(...officers.map(c=>dist(c.g.position,p)));if(dist(p,safe)<7){escape+=dt;if(escape>2.5){complete();}}else escape=0;if(nearest<4.3){lastDamage+=dt;if(lastDamage>1){lastDamage=0;health-=8;}}}
 if(phase==='circuit'){raceTime-=dt;if(raceTime<=0){setPhase('meet');notify('Circuit time expired. Try again.');}else if(vehicle&&dist(p,target)<5.5){raceIndex++;if(raceIndex===raceRoute.length){cash+=400;completed++;save();setPhase('meet');notify('CIRCUIT COMPLETE • +$400');}else {target.copy(raceRoute[raceIndex]);notify('Checkpoint '+raceIndex+' / '+raceRoute.length);}}}
 if(phase==='brawl'&&enemies.every(e=>!e.g.visible)){cash+=100;completed++;save();setPhase('meet');notify('Boardwalk cleared • +$100');}
}
function startBrawl(){if(phase!=='meet')return;contact.visible=false;setPhase('brawl');enemies.forEach((e,i)=>{e.g.position.set(68+i*2,0,-29-i*1.8);e.hp=3;e.g.visible=true;});notify('Brawler challenge: reach downtown and defeat three opponents.');}
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();keys.add(k);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(!e.repeat){if(k==='e')interact();if(k==='f')strike();if(k==='b')startBrawl();if(k==='r')startCircuit();if(k==='escape')toggle();}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();stick={x:0,y:0,id:null};boost=false;brake=false;$('knob').style.transform='';});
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
$('attack').addEventListener('dblclick',()=>{if(phase==='meet')startBrawl();});$('pause').addEventListener('click',toggle);$('challenge').addEventListener('click',()=>{if(playing)startBrawl();});$('circuit').addEventListener('click',()=>{if(playing)startCircuit();});
function toggle(){if(playing){playing=false;$('overlay').classList.remove('hidden');$('start').innerHTML='RESUME <span>→</span>';}else{playing=true;$('overlay').classList.add('hidden');if(!started){started=true;notify('Explore the city, or visit the gold marker.');}}}
$('start').addEventListener('click',toggle);
const ctx=$('minimap').getContext('2d');function map(){const r=180/252,o=90;ctx.clearRect(0,0,180,180);ctx.fillStyle='#213640';ctx.fillRect(0,0,180,180);ctx.fillStyle='#347d8d';ctx.fillRect(0,0,180,Math.max(4,o-119*r));ctx.fillStyle='#71838a';for(const q of grid){ctx.fillRect(o+(q-4)*r,4,8*r,172);ctx.fillRect(4,o+(q-4)*r,172,8*r);}ctx.fillStyle='#b2aba0';for(const [x,z,w,d] of minimapBlocks)ctx.fillRect(o+(x-w/2)*r,o+(z-d/2)*r,w*r,d*r);ctx.fillStyle='#ffce72';ctx.beginPath();ctx.arc(o+target.x*r,o+target.z*r,4.5,0,7);ctx.fill();for(const e of officers)if(e.g.visible){ctx.fillStyle='#f75d69';ctx.fillRect(o+e.g.position.x*r-2,o+e.g.position.z*r-2,4,4);}let p=pos();ctx.save();ctx.translate(o+p.x*r,o+p.z*r);ctx.rotate(-yaw+Math.PI);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();}
let hudTimer=0;
const warmTint=new T.Color(0xffc39b),blueTint=new T.Color(0x91c5ec);
function atmosphere(t){let f=(Math.sin(t/100)+1)*.25;sun.color.copy(warmTint).lerp(blueTint,f);sun.intensity=2.7-f*.7;hemi.intensity=2.0+f*.3;disc.position.y=43-f*15;}
function hud(dt){hudTimer-=dt;if(hudTimer>0)return;hudTimer=.10;let p=pos(),d=Math.round(dist(p,target));let district=p.z<-84?'MARINA':p.z>65?'NORTH BEACH':p.z>0?'DOWNTOWN':'PALM DISTRICT';$('district').textContent=district+' • '+(17+Math.floor((42+gameTime/4)/60)%3)+':'+String(Math.floor(42+gameTime/4)%60).padStart(2,'0');$('money').textContent='$'+cash.toLocaleString();$('wanted').textContent='★'.repeat(wanted)+'☆'.repeat(5-wanted);$('hp').style.width=clamp(health,0,100)+'%';$('mode').textContent=vehicle?Math.round(Math.abs(vehicle.speed)*3.6)+' KM/H':'ON FOOT';let head=phase==='meet'?'FREE ROAM':phase==='delivery'?'COURIER RUN':phase==='escape'?'LOSE THE PATROL':phase==='circuit'?'STREET CIRCUIT':'BOARDWALK BRAWL';let title=phase==='meet'?'Meet the courier at the marina':phase==='delivery'?'Deliver the package downtown':phase==='escape'?'Reach the safehouse and hold':phase==='circuit'?'Checkpoint '+(raceIndex+1)+' of '+raceRoute.length:'Defeat three opponents';let help=phase==='meet'?'Gold marker · '+d+' m':phase==='escape'?(d<7?'Stay here · '+Math.max(0,Math.ceil(2.5-escape))+'s':d+' m to safehouse'):phase==='circuit'?Math.ceil(raceTime)+' s left · '+d+' m':d+' m to objective';$('mission').innerHTML='<span>'+head+'</span><b>'+title+'</b><small>'+help+'</small>';
 $('interact').innerHTML=vehicle?'EXIT<small>CAR</small>':phase==='meet'&&dist(player.position,meet)<5.5?'TALK<small>COURIER</small>':'ENTER<small>CAR</small>';$('sprint').innerHTML=(vehicle?'BOOST':'RUN')+'<small>HOLD</small>';$('attack').innerHTML=vehicle?'BRAKE<small>HOLD</small>':'FIGHT<small>TAP</small>';$('challenge').hidden=phase!=='meet';$('circuit').hidden=phase!=='meet';map();}
function update(dt){gameTime+=dt;if(toasts>0){toasts-=dt;if(toasts<=0)$('toast').classList.remove('show');}let sx=clamp(stick.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),-1,1),sy=clamp(stick.y+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),-1,1),fast=boost||keys.has('shift');
 hit=Math.max(0,hit-dt*2.5);cooldown=Math.max(0,cooldown-dt);
 if(vehicle){let c=vehicle;let max=fast?24:17;let braking=brake||keys.has('f')||keys.has(' ');c.speed+= (sy*(sy<0?8:15)-c.speed*(Math.abs(sy)<.05?2.8:.65))*dt;if(braking)c.speed*=Math.exp(-8*dt);c.speed=clamp(c.speed,-7,max);if(Math.abs(c.speed)>.25)c.yaw-=sx*1.65*dt*Math.sign(c.speed)*Math.min(1,Math.abs(c.speed)/5);let x=Math.sin(c.yaw)*c.speed*dt,z=Math.cos(c.yaw)*c.speed*dt;let ox=c.g.position.x,oz=c.g.position.z;move(c.g.position,x,z,.8);if(Math.hypot(c.g.position.x-ox,c.g.position.z-oz)<Math.hypot(x,z)*.4)c.speed*=.35;c.g.rotation.y=c.yaw;if(look.id===null)yaw+=angle(yaw,c.yaw)*Math.min(1,dt*2.3);}
 else {let n=Math.hypot(sx,sy);if(n>1){sx/=n;sy/=n;n=1;}let speed=fast?8.2:4.7,dx=(Math.sin(yaw)*sy-Math.cos(yaw)*sx)*speed,dz=(Math.cos(yaw)*sy+Math.sin(yaw)*sx)*speed;
 // right is local camera +X: with a camera behind +Z-facing player, +X screen-right is negative world X.
 if(n>.07){move(player.position,dx*dt,dz*dt,.38);player.rotation.y+=angle(player.rotation.y,Math.atan2(dx,dz))*Math.min(1,dt*14);}anim(player,n*speed,gameTime,hit);}
 for(const c of cars){if(!c.ai||c===vehicle)continue;let dx=Math.sin(c.yaw)*dt*7,dz=Math.cos(c.yaw)*dt*7;c.g.position.x+=dx;c.g.position.z+=dz;if(c.axis==='x'&&Math.abs(c.g.position.x)>112)c.g.position.x*=-.98;if(c.axis==='z'&&Math.abs(c.g.position.z)>112)c.g.position.z*=-.98;}
 for(const p of pedestrians){let g=p.g;if(p.axis)g.position.x+=p.dir*p.speed*dt;else g.position.z+=p.dir*p.speed*dt;let q=p.axis?'x':'z';if(Math.abs(g.position[q])>111){p.dir*=-1;g.position[q]=clamp(g.position[q],-111,111);}g.rotation.y=p.axis?p.dir*Math.PI/2:p.dir===1?0:Math.PI;anim(g,p.speed,gameTime);}
 for(const e of enemies){let g=e.g;if(!g.visible)continue;let p=pos(),d=dist(g.position,p);if(d<30&&d>1.25){let a=Math.atan2(p.x-g.position.x,p.z-g.position.z);g.rotation.y=a;move(g.position,Math.sin(a)*2.7*dt,Math.cos(a)*2.7*dt,.4);anim(g,2.7,gameTime);}if(d<1.55&&!vehicle&&gameTime-e.last>1.3){health-=5;e.last=gameTime;}}
 for(const p of officers){if(!p.g.visible)continue;let target=pos(),d=dist(target,p.g.position);if(!p.nav||gameTime>p.navAt||dist(p.g.position,p.nav)<2.0){p.nav=roadAim(p.g.position,target);p.navAt=gameTime+.65;}let a=Math.atan2(p.nav.x-p.g.position.x,p.nav.z-p.g.position.z);
 // Choose an open direction toward player; intersections and collision boundaries keep cars on the road.
 let candidates=[a,a+.65,a-.65,a+1.2,a-1.2];let step=Math.min(d,vehicle?11:5.9)*dt;let choice=candidates.find(q=>canMove(p.g.position.x+Math.sin(q)*Math.max(step,.7),p.g.position.z+Math.cos(q)*Math.max(step,.7),.85));if(choice!==undefined){p.yaw+=angle(p.yaw,choice)*Math.min(1,dt*6);move(p.g.position,Math.sin(p.yaw)*step,Math.cos(p.yaw)*step,.85);}p.g.rotation.y=p.yaw;p.lights.forEach((l,i)=>l.visible=Math.floor(gameTime*5+i)%2===0);}
 updateMission(dt);if(health<=0)resetRun('BUSTED • Back at the marina.');hud(dt);
}
const camPos=new T.Vector3(0,5.8,-114),focus=new T.Vector3();
function visual(dt){atmosphere(gameTime);const p=pos(),d=vehicle?9.6:6.4,h=vehicle?4.1:3.15,desired=new T.Vector3(p.x-Math.sin(yaw)*d,p.y+h+pitch*4,p.z-Math.cos(yaw)*d);
 // Shorten camera when a building is between the desired point and the avatar.
 for(let f=1;f>.18;f-=.12){let x=p.x+(desired.x-p.x)*f,z=p.z+(desired.z-p.z)*f;let blocked=obstacles.some(b=>x>b.x0-.3&&x<b.x1+.3&&z>b.z0-.3&&z<b.z1+.3&&desired.y<b.height);if(!blocked){desired.x=x;desired.z=z;break;}}
 camPos.lerp(desired,Math.min(1,dt*8));camera.position.copy(camPos);focus.set(p.x+Math.sin(yaw)*2,p.y+(vehicle?1.1:1.5)+pitch*2,p.z+Math.cos(yaw)*2);camera.lookAt(focus);sky.position.copy(camera.position);for(const c of cars)c.g.visible=dist(c.g.position,p)<93;for(const npc of pedestrians)npc.g.visible=dist(npc.g.position,p)<67;
 ring.position.set(target.x,.08,target.z);ring.scale.setScalar(1+.12*Math.sin(gameTime*3));beacon.position.set(target.x,2,target.z);diamond.position.set(target.x,4.2+.3*Math.sin(gameTime*2),target.z);diamond.rotation.y+=dt;renderer.render(scene,camera);}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);
window.addEventListener('orientationchange',resize);
let last=performance.now();function tick(now){let dt=Math.min(.18,(now-last)/1000);last=now;if(playing){let left=dt;while(left>.0001){let step=Math.min(.04,left);update(step);left-=step;}}visual(dt);requestAnimationFrame(tick);}hud(1);requestAnimationFrame(tick);
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
// Read-only diagnostics for smoke tests and accessibility tooling.
window.sunlineState=()=>({playing,phase,cash,completed,health,wanted,vehicle:!!vehicle,speed:vehicle?vehicle.speed:0,vehicleYaw:vehicle?vehicle.yaw:null,raceIndex,raceTime,position:{x:pos().x,z:pos().z},cameraYaw:yaw,frameDrawCalls:renderer.info.render.calls});
