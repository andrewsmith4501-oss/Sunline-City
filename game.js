import * as T from './vendor/three.module.min.js?v=0.16.0';
import {vehicleArt} from './vehicles.js?v=0.16.0';
import {makeActors,animatePerson as anim,detailPerson} from './actors.js?v=0.16.0';
import {makeFrontages} from './frontages.js?v=0.16.0';
import {createPlants} from './plants.js?v=0.16.0';
import {createBayfront} from './bayfront.js?v=0.16.0';
import {createGraphics} from './graphics.js?v=0.16.0';
import {createCoast,worldHour,clockText} from './coast.js?v=0.16.0';
import {makeFacades,groundSurfaces} from './city-materials.js?v=0.16.0';
import {makeStreetLight,makeMovingShadows,floorAt} from './street-light.js?v=0.16.0';
import {mergePaintedParts,buildDistrict} from './render-batches.js?v=0.16.0';
import {STOPS, CALL, RELAY_SECONDS, currentStop, readStory, advance, replay, makeBells} from './story.js?v=0.16.0';
import {renderJournal} from './story-ui.js?v=0.16.0';
import {planStreets, makeChevrons} from './story-guide.js?v=0.16.0';
import {makeStoryWorld} from './story-world.js?v=0.16.0';
import {createAmbience} from './ambience.js?v=0.16.0';
import {createAtmosphere} from './atmosphere.js?v=0.16.0';
import {POSTCARDS,rankFor,deriveStanding,readNightShift,farePay,fareSeconds,deliveryPay,deliverySeconds,PASSENGERS,STREET_LINES,postStoryLines} from './night-shift.js?v=0.16.0';
import {CUTSCENES,RALLY_SPOTS,CHAPTER4_OBJECTIVES,chapterUnlocked,readChapter4,advanceChapter} from './chapter4.js?v=0.16.0';
import {createCutscenePlayer} from './cutscenes.js?v=0.16.0';
import {LAND,BRIDGES,ROADS,RUNWAY,landAt,districtAt,mapProject,roadNodes,ISLAND_LANDMARKS} from './island.js?v=0.16.0';
import {INTERIORS,interiorById,standPoint,spawnPoint,exitPoint,npcPoint,localToWorld,roomOrigin,interiorCanMove,applyPurchase,readInteriorSave,createInteriors} from './interiors.js?v=0.16.0';
import {BIKE,BIKE_SPOTS,RAMPS,bikeTurnRate,bikeLean,bikeWheelie,launchVy,jumpScore,landingQuality,crashDamage,readBikeSave,rampHit,createMotorcycles} from './motorcycles.js?v=0.16.0';
import {PLANE,PLANE_HOME,SKY_RINGS,stepPlane,pitchInputFromControls,landingGrade,crashDamage as planeCrashDamage,outOfAirspace,onGrassStrip,ringDistance,skySeconds,skyPay,readPlaneSave,createAirplane} from './airplane.js?v=0.16.0';
import {stepCar,pedThreat,fovForSpeed,camDistance,crashSeverity,RADIO_STATIONS,nextStation} from './polish.js?v=0.16.0';
import {CRAFT,CRAFT_SPOTS,HARBOR_COURSES,waveHeight,waterAt,rawSolidAt,swimStepOk,boatCanFloat,shallowFactor,inCanalBridge,outOfBounds,stepCraft,knots,hullDamage,courseBuoys,courseDistance,harborSeconds,harborPay,readBoatSave,createWatercraft,WATER_LEVEL} from './watercraft.js?v=0.16.0';

const $=id=>document.getElementById(id);
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});} catch(e){$('error').hidden=false;$('error').textContent='This game requires WebGL. Try a recent Chrome or Safari browser.';throw e;}
renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;$('canvas').appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xf3ae8e);scene.fog=new T.FogExp2(0xe7ae99,.006);
const camera=new T.PerspectiveCamera(58,innerWidth/innerHeight,.35,950);
const hemi=new T.HemisphereLight(0xffefde,0x507d85,2.15);scene.add(hemi);
const sun=new T.DirectionalLight(0xffc39b,2.8);sun.position.set(-52,40,-65);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=sun.shadow.camera.bottom=-50;sun.shadow.camera.right=sun.shadow.camera.top=50;sun.shadow.camera.near=70;sun.shadow.camera.far=240;sun.shadow.bias=-0.0006;sun.shadow.normalBias=.5;const sunOffset=new T.Vector3();let shadowTier=0,shadowReady=false;
const rim=new T.DirectionalLight(0x69b6ff,.55);rim.position.set(55,18,35);scene.add(rim);
const coast=createCoast({scene,sun,hemi,rim});
const ambience=createAmbience(),atmosphere=createAtmosphere(scene);
const facades=makeFacades(scene), streetLight=makeStreetLight();
const mat=(c,rough=0.8,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const matte=color=>new T.MeshLambertMaterial({color});
const palette={asphalt:matte(0x344450),sidewalk:matte(0xc5bcac),sand:matte(0xe5c3a0),grass:matte(0x658c81),white:mat(0xffeee3),stripe:mat(0xe2bc80),glass:mat(0x326879,.27,.12),dark:mat(0x182f39),rubber:mat(0x18212b),wood:matte(0x947154),leaf:mat(0x4b9689),leaf2:mat(0x87ba86),trunk:mat(0x9d7462),water:mat(0x319aab,.34,.16),gold:mat(0xffba5c)};
const unit=new T.BoxGeometry(1,1,1);
groundSurfaces(palette);palette.sand.userData.noReceive=true;
palette.asphalt.userData.road=true;
const {attach:movingShadow,aim:aimShadows}=makeMovingShadows();
const round=new T.SphereGeometry(1,12,8),rimPaint=mat(0x647482,.55,.4);
function box(w,h,d,x,y,z,material,parent=scene){if(parent===scene){ib('box_'+material.uuid,unit,material,x,y,z,w,h,d);return null;}let m=new T.Mesh(unit,material);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;}
let seed=13719;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const range=(a,b)=>a+rnd()*(b-a);
const grid=[-108,-72,-36,0,36,72,108],WORLD=116,ROAD=10;
const obstacles=[],minimapBlocks=[],instances={};
function batch(name,geometry,material,matrix){if(!instances[name])instances[name]={geometry,material,matrices:[]};instances[name].matrices.push(matrix);}
const dummy=new T.Object3D();
function ib(name,geo,material,x,y,z,sx,sy,sz,ry=0,rz=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();batch(name,geo,material,dummy.matrix.clone());}
const shops=makeFrontages({scene,ib,unit,palette,streetLight});
let showDistrict;
function flush(){
  streetLight.apply(palette.asphalt,palette.sidewalk,palette.grass,palette.sand,parkStone,parkGreen,courtPaint,ochre);
  streetLight.finish();
  facades.finish();
  shops.finish();
  showDistrict=buildDistrict(scene,instances);
  atmosphere.finish();
}
box(244,1,244,0,-.5,0,palette.asphalt);box(257,.3,17,6.5,-.12,-123.5,palette.sand);
box(247,.4,5,1.5,.1,-116,palette.sidewalk);
const railMat=mat(0xf6f2e7);railMat.userData.noShadow=true;for(let i=-116;i<=116;i+=4){if(i>=-32&&i<=-16)continue;ib('railposts',unit,railMat,i,.9,-118,.18,1.5,.18);ib('rail',unit,railMat,i,1.5,-118,4,.15,.17);ib('railmid',unit,railMat,i,.92,-118,4,.11,.13);}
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
 facades.add(x,z,w,d,h,idx);
 streetLight.building(x,z,w,d,h);
 shops.add(x,z,w,d,h,idx);
}
const {palm,shrub}=createPlants(ib,streetLight);
const lampMat=mat(0xffe4a0);lampMat.emissive.setHex(0xb56b32);lampMat.emissiveIntensity=.4;
const marketCloth=[mat(0xe89f74),mat(0x52abaf),mat(0xf4c57a),mat(0xc083a6)],
 parkStone=matte(0xd4d4c3),parkGreen=matte(0x578b72),courtPaint=matte(0x587e8b),ochre=matte(0xb88a65),sunMetal=mat(0xdfb370,.36,.55);
const tentGeo=new T.ConeGeometry(1,.6,4);tentGeo.rotateY(Math.PI/4);
const sphereGeo=new T.SphereGeometry(1,10,7),cylGeo=new T.CylinderGeometry(1,1,1,12);
function avenueLight(x,z) {
  ib('lamp',unit,palette.dark,x,2.5,z,.136,5,.136);
  ib('detailLampBase',cylGeo,palette.dark,x,.46,z,.21,.58,.21);
  ib('detailLampCollar',cylGeo,sunMetal,x,.82,z,.19,.106,.19);
  ib('lampRail',unit,palette.dark,x,4.99,z+.58,.106,.13,1.31);
  ib('lampHood',unit,palette.dark,x,4.89,z+1.25,.66,.15,.87);
  ib('lampTop',unit,lampMat,x,4.74,z+1.25,.52,.16,.76);
  streetLight.lamp(x,z+1.66,7.25);
  atmosphere.lamp(x,4.74,z+1.25);
}
function curbs(x,z){
  for(let s of [-1,1]){
    for(let axis of [0,1]){
      const from=(u,v)=>axis?[x+u,z+s*v]:[x+s*v,z+u];
      const curb=(id,u,v,y,w,h,d,m)=>{
        const [cx,cz]=from(u,v);
        ib(id,unit,m,cx,y,cz,axis?w:d,h,axis?d:w);
      };
      curb('curb',0,12.965,.127,25.86,.224,.158,parkStone);
      curb('detailGutter',0,13.13,.011,25.65,.015,.20,palette.dark);
      curb('detailEdge',0,13.53,.015,23.83,.017,.074,palette.white);
      for(const end of [-1,1]) {
        curb('detailNoParking',end*10.5,13.047,.164,4.8,.135,.036,marketCloth[0]);
        curb('drain',end*9.3,13.37,.018,1.1,.022,.4,palette.dark);
        for(let i=-2;i<=2;i++)curb('drainSlat',end*9.3+i*.2,13.37,.034,.05,.012,.39,rimPaint);
      }
    }
  }
}
function obstacle(x,z,w,d,height){obstacles.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,height});}
function bench(x,z,rot=0){obstacle(x,z,Math.abs(Math.cos(rot))*2.7+Math.abs(Math.sin(rot))*.9,Math.abs(Math.sin(rot))*2.7+Math.abs(Math.cos(rot))*.9,.9);ib('parkBench',unit,palette.wood,x,.56,z,2.7,.18,.65,rot);ib('parkBenchBack',unit,palette.wood,x+Math.sin(rot)*.3,.91,z+Math.cos(rot)*.3,2.7,.43,.14,rot);for(let side of [-1,1])ib('parkBenchLegs',unit,palette.dark,x+Math.cos(rot)*side*.94,.28,z-Math.sin(rot)*side*.94,.15,.52,.45,rot);}
function planter(x,z,w=2,d=2){box(w,.55,d,x,.275,z,parkStone);box(w*.88,.10,d*.88,x,.60,z,parkGreen);shrub(x,.6,z,1.24);obstacle(x,z,w,d,.65);}
const servicePurple=mat(0x716286),serviceCream=mat(0xeccd9c);
function serviceKiosk(label,x,z){obstacle(x,z,2.2,1.72,2.3);box(2.20,2.30,1.72,x,1.32,z,servicePurple);box(2.36,.22,1.94,x,2.56,z,serviceCream);box(1.60,1.24,.08,x,1.44,z-.90,palette.glass);box(1.6,.10,.52,x,.82,z-1.09,serviceCream);sign(label,2.8,.62,x,2.86,z-1.01);}
const archSigns = [];
function entrySign(label,w,x,z){for(const side of [-1,1])box(.12,4.2,.12,x+side*(w/2-.15),2.2,z,palette.dark);archSigns.push(sign(label,w,.9,x,4.1,z-.07));}
function market(x,z){box(24,.16,24,x,.28,z,parkStone);box(3.1,.03,23.5,x,.39,z,ochre);box(23.5,.03,3.1,x,.39,z,ochre);
 for(let ix of [-7.2,7.2])for(let iz of [-7,7]){let xx=x+ix,zz=z+iz,k=(ix>0?1:0)+(iz>0?2:0);
  ib('marketRoof'+k,tentGeo,marketCloth[k],xx,3.02,zz,4.4,1.3,4.4);box(5.8,.20,5.8,xx,2.64,zz,marketCloth[k]);for(let sx of [-2.7,2.7])for(let sz of [-2.7,2.7])box(.11,2.5,.11,xx+sx,1.43,zz+sz,palette.dark);
  box(4.35,.83,1.2,xx,.70,zz+(iz>0?-1.6:1.6),palette.wood);for(let a=0;a<6;a++)ib('marketProduce'+(a%2),sphereGeo,a%2?marketCloth[0]:marketCloth[2],xx+(a-2.5)*.6,1.29,zz+(iz>0?-1.6:1.6),.22,.22,.22);
  obstacle(xx,zz+(iz>0?-1.6:1.6),4.35,1.2,1.4);}
 for(let sx of [-1,1]){bench(x+sx*11,z+(sx<0?8:0));planter(x+sx*10.2,z+10,1.8,2.0);}
 entrySign('PALM MARKET',6.5,x,z-12.2);}
function garden(x,z){box(24,.16,24,x,.28,z,parkGreen);
 box(3,.09,24,x,.43,z,parkStone);box(24,.09,3,x,.43,z,parkStone);
 ib('pondRim',cylGeo,parkStone,x,.33,z,4.6,.38,4.6);ib('pondWater',cylGeo,palette.water,x,.56,z,4.16,.07,4.16);obstacle(x,z,8.4,8.4,.65);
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
 for(let f=0;f<5;f++){let y=27+f*1.8;for(let q of [-4,0,4]){ib('towerWin'+q,unit,winMats[q===0?2:0],x+q,y,z-7.02,2,1.1,.08);ib('towerWin'+q,unit,winMats[q===0?2:0],x+q,y,z+7.02,2,1.1,.08);}}
 for(let side of [-1,1]){box(.35,5.2,.35,x+side*3,2.9,z-9.5,sunMetal);box(7,.28,2.2,x,5.55,z-10,trimMaterials[0]);planter(x+side*10,z-8,1.6,2);}
 sign('SUNSPIRE TOWER',7,1.2,x,5.8,z-11.2);}
for(let i=0;i<6;i++)for(let j=0;j<6;j++){
 let x=(grid[i]+grid[i+1])/2,z=(grid[j]+grid[j+1])/2;box(26,.22,26,x,.11,z,palette.sidewalk);curbs(x,z);
 if(i===1&&j===1)market(x,z);
 else if(i===4&&j===4)garden(x,z);
 else if(i===0&&j===5)sportsPark(x,z);
 else if(i===3&&j===3)sunspire(x,z,i*7+j);
 else if(i===2&&j===0){box(22,.16,22,x,.26,z,palette.grass);box(2,.12,23,x,.39,z,palette.sidewalk);box(23,.12,2,x,.39,z,palette.sidewalk);for(let q=0;q<4;q++)palm(x+(q%2?8:-8),z+(q<2?8:-8),range(5,7));box(5,.4,5,x,.4,z,palette.white);box(3,.12,3,x,.65,z,palette.water);}
 else {const downtown=j>=3&&i>=2&&i<=4;let h=downtown?range(21,43):range(7,17);let idx=i*7+j;building(x-5.9,z,11,range(16,22),h,idx);building(x+6.2,z+range(-2,2),10.5,range(15,21),h*range(.48,.85),idx+3);}
 for(let k=0;k<2;k++){let xx=x+(k?11.8:-11.8),zz=z-11.8;palm(xx,zz,range(5.1,6.6));avenueLight(xx,z+11.6);}
}
const nsRed=new T.MeshBasicMaterial({color:0x571e28}),nsGreen=new T.MeshBasicMaterial({color:0x63ef9d}),ewRed=new T.MeshBasicMaterial({color:0xff5368}),ewGreen=new T.MeshBasicMaterial({color:0x1d4a34}),signalAmber=new T.MeshBasicMaterial({color:0x4a3a1c}),signalHousing=mat(0x202c32);
for(const x of grid)for(const z of grid){for(const [dx,dz] of [[-4.65,-4.65],[4.65,4.65]]){
 box(.13,3.75,.13,x+dx,1.88,z+dz,palette.dark);
 box(.34,1.02,.30,x+dx,3.62,z+dz,signalHousing);
 for(const [dy,ns,ew] of [[.32,nsRed,ewRed],[0,signalAmber,signalAmber],[-.32,nsGreen,ewGreen]]){
  box(.19,.19,.035,x+dx,3.62+dy,z+dz-.17,ns);box(.19,.19,.035,x+dx,3.62+dy,z+dz+.17,ns);
  box(.035,.19,.19,x+dx-.19,3.62+dy,z+dz,ew);box(.035,.19,.19,x+dx+.19,3.62+dy,z+dz,ew);}
 }}
for(const g of grid){for(let k=-106;k<=106;k+=6){if(grid.some(v=>Math.abs(v-k)<6))continue;ib('dash',unit,palette.stripe,g,.04,k,.14,.03,2.5);ib('dash',unit,palette.stripe,k,.04,g,2.5,.03,.14);}for(const h of grid){for(let n=-3;n<=3;n++){ib('cross',unit,palette.white,g+n*1.1,.045,h+5.2,.6,.035,1.25);ib('cross',unit,palette.white,g+5.2,.045,h+n*1.1,1.25,.035,.6);
   if(h>-108)ib('detailCross',unit,palette.white,g+n*1.1,.045,h-5.2,.6,.035,1.25);
   if(g>-108)ib('detailCross',unit,palette.white,g-5.2,.045,h+n*1.1,1.25,.035,.6);
   }}}
function sign(label,w,h,x,y,z,color=0x53c5ba){const c=document.createElement('canvas');c.width=512;c.height=128;let q=c.getContext('2d');q.fillStyle='#193645';q.fillRect(0,0,512,128);q.strokeStyle='#f0bb84';q.lineWidth=8;q.strokeRect(5,5,502,118);q.fillStyle='#f5dbb5';q.font='bold 50px system-ui';q.textAlign='center';q.textBaseline='middle';q.fillText(label,256,64,470);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let m=new T.MeshBasicMaterial({map:tex});let g=new T.Mesh(new T.PlaneGeometry(w,h),m);g.position.set(x,y,z);g.rotation.y=Math.PI;scene.add(g);return g;}
entrySign('BAYVIEW PIER',6.4,-25,-119.2);
sign('BAYVIEW PLAZA',6.4,1.15,-18,3,-102.4);
sign('DOWNTOWN',6.5,1.1,-17,4.2,8);
const tealSign=mat(0x5ad5ce);tealSign.emissive.setHex(0x257f83);tealSign.emissiveIntensity=.3;
const peachSign=mat(0xfcb58b);peachSign.emissive.setHex(0x9c5f38);peachSign.emissiveIntensity=.25;
for(const [x,z] of [[-18,-72],[18,-36],[54,0],[-54,36]]){box(2.4,.15,.75,x,3.05,z-12.3,tealSign);box(.10,2.2,.16,x-1.12,1.85,z-12.3,peachSign);box(.10,2.2,.16,x+1.12,1.85,z-12.3,peachSign);}
serviceKiosk('SNACKS',-59,-64.5);serviceKiosk('SNACKS',282,-64.5);serviceKiosk('GARAGE',6.55,-64.7);serviceKiosk('SAFEHOUSE',-65.5,78.3);
for(let i=0;i<5;i++){const x=-90+i*37,z=-123;const cloth=mat([0xf1b475,0x73baba,0xe9c8a3,0xc87879,0x8bbec6][i]);let g=new T.Group();g.position.set(x,.05,z);scene.add(g);box(.12,2.5,.12,0,1.25,0,palette.white,g);ovoid(g,new T.ConeGeometry(1.7,.6,10),cloth,0,2.8,0,1,1,1);box(1.5,.12,.82,-1,.24,1.5,palette.wood,g);}

for(let x=-104;x<=104;x+=16){palm(x,-113,range(5.5,8.1));ib('beachBench',unit,palette.wood,x,.55,-115,2.5,.16,.55);for(let u of [-.9,.9])ib('benchLeg',unit,palette.dark,x+u,.26,-115,.14,.5,.4);}
// Boardwalk furnishings, planters and planting beds use static instancing.
for(let k=-100;k<=100;k+=20){box(2.5,.44,1.45,k,.22,-111.8,palette.white);box(2.23,.12,1.20,k,.51,-111.8,palette.grass);for(let i=-1;i<=1;i++)shrub(k+i*.65,.53,-111.8,.83);}
box(15,.45,20,-25,.15,-129,palette.wood);for(let x=-32;x<=-18;x+=14){for(let z=-121;z>=-137;z-=4){box(.16,1,.16,x,.9,z,palette.white);box(.12,.12,3.9,x,1.35,z-1.9,palette.white);}}for(let x=-31.5;x<=-18.5;x+=1.4)box(1.23,.025,19.4,x,.39,-129,palette.wood);for(let z of [-125,-134]){box(.58,.17,2.55,-30.6,.87,z,palette.wood);box(.11,.43,2.55,-30.92,1.13,z,palette.wood);for(let dz of [-.85,.85])box(.4,.50,.13,-30.6,.59,z+dz,palette.dark);}box(3,.4,18,-9,.15,-130,palette.wood);

// --- Big Island (0.11): Eastport, farm belt, west shore and airstrip ---
// Everything static goes through ib()/box() district batches with culling.
const coneGeo=new T.ConeGeometry(1,1,7);
const fieldMats=[matte(0xc9a86a),matte(0x7fae6d),matte(0x9a8fc0),matte(0xb7c47e)];
const houseMats=[0xf2e3c8,0xe8b4a0,0xa8c8bc,0xf0d9a8,0xc4d4e8,0xe6c8d8].map(c=>mat(c));
const roofMats=[0x9c5a4a,0x5a6e7a,0x7a5a48].map(c=>mat(c));
function house(x,z,ry=0,idx=0){
  const c=Math.cos(ry),s=Math.sin(ry),swap=Math.abs(s)>.5;
  ib('houseWall',unit,houseMats[idx%houseMats.length],x,1.7,z,8,3.4,7,ry);
  ib('houseRoof',tentGeo,roofMats[idx%roofMats.length],x,4.35,z,6.4,2.1,5.4,ry);
  ib('houseDoor',unit,palette.dark,x-s*3.53,1.05,z-c*3.53,.95,2.1,.1,ry);
  for(const side of [-2.4,2.4])ib('houseWin',unit,winMats[0],x+c*side-s*3.53,1.9,z-s*side-c*3.53,1.3,1.1,.1,ry);
  ib('houseChimney',unit,roofMats[(idx+1)%roofMats.length],x+c*2.6,5.1,z-s*2.6,.7,1.6,.7,ry);
  ib('housePorch',unit,palette.wood,x-s*4.1,.18,z-c*4.1,3.4,.36,1.6,ry);
  for(const side of [-3.15,-1.65,1.65,3.15])
    ib('houseShutter',unit,trimMaterials[idx%3],x+c*side-s*3.56,1.9,z-s*side-c*3.56,.34,1.25,.08,ry);
  obstacle(x,z,swap?7:8,swap?8:7,4.4);minimapBlocks.push([x,z,swap?7:8,swap?8:7]);
}
function pine(x,z,s=1){
  ib('pineTrunk',cylGeo,palette.trunk,x,.9*s,z,.16*s,1.8*s,.16*s);
  ib('pineCone',coneGeo,palette.leaf,x,2.9*s,z,1.5*s,3.4*s,1.5*s);
  ib('pineCone2',coneGeo,palette.leaf2,x,4.6*s,z,1.05*s,2.6*s,1.05*s);
}
function fenceRun(x1,z1,x2,z2){
  const len=Math.hypot(x2-x1,z2-z1),ang=Math.atan2(x2-x1,z2-z1);
  for(let d=0;d<=len;d+=4)ib('fencePost',unit,palette.wood,x1+(x2-x1)*d/len,.5,z1+(z2-z1)*d/len,.12,1,.12);
  for(const y of [.45,.85])ib('fenceRail',unit,palette.wood,(x1+x2)/2,y,(z1+z2)/2,.07,.09,len,ang);
}
function field(x,z,w,d,idx){
  box(w,.1,d,x,-.03,z,fieldMats[idx%fieldMats.length]);
  const rows=Math.floor(d/3.2);
  for(let i=0;i<rows;i++)ib('cropRow',unit,fieldMats[(idx+1)%fieldMats.length],x,.07,z-d/2+1.6+i*3.2,w*.96,.14,.7);
  fenceRun(x-w/2,z-d/2,x+w/2,z-d/2);fenceRun(x-w/2,z+d/2,x+w/2,z+d/2);
  fenceRun(x-w/2,z-d/2,x-w/2,z+d/2);fenceRun(x+w/2,z-d/2,x+w/2,z+d/2);
}
function buildIsland(){
  // Land base, canal water, extended beach/boardwalk/rail.
  for(const [x0,z0,x1,z1] of LAND)box(x1-x0,1,z1-z0,(x0+x1)/2,-.54,(z0+z1)/2,palette.grass);
  box(20,.5,72,180,-.72,-96,palette.water); // canal surface at sea level
  box(255,.3,17,262.5,-.12,-123.5,palette.sand);
  box(265,.4,5,257.5,.1,-116,palette.sidewalk);
  for(let i=-120;i<=384;i+=4){
    if(i>=-32&&i<=-16||i>=280&&i<=320||i>=164&&i<=196)continue;
    ib('railposts',unit,railMat,i,.9,-118,.18,1.5,.18);
    ib('rail',unit,railMat,i,1.5,-118,4,.15,.17);
    ib('railmid',unit,railMat,i,.92,-118,4,.11,.13);
  }
  for(let x=-116;x<=380;x+=16){if(x>150&&x<210)continue;palm(x,-113,range(5.5,8.1));}
  // West shoreline rocks: the bay edge reads as water, not a wall.
  for(let z=-112;z<=-24;z+=7)ib('shoreRock',sphereGeo,parkStone,-124.5,-.25,z+range(-1.5,1.5),range(1.4,2.6),range(.8,1.4),range(1.4,2.4));
  // Roads: asphalt slabs, edge lines, dashes. Canal crossings become bridges.
  for(const [x1,z1,x2,z2,w] of ROADS){
    const horiz=z1===z2,len=Math.hypot(x2-x1,z2-z1);
    const spans=(z1===-108||z1===36)&&x1<166&&x2>194?[[x1,166],[194,x2]]:[[x1,x2]];
    for(const [a,b] of spans){
      if(horiz)box(b-a+w,.1,w,(a+b)/2,-.02,z1,palette.asphalt);
      else box(w,.1,len+w,x1,-.02,(z1+z2)/2,palette.asphalt);
    }
    for(let d=4;d<len-2;d+=6){
      const x=x1+(x2-x1)*d/len,z=z1+(z2-z1)*d/len;
      if(x>164&&x<196&&(z===-108||z===36))continue;
      if(horiz)ib('dash',unit,palette.stripe,x,.075,z,2.5,.03,.14);
      else ib('dash',unit,palette.stripe,x,.075,z,.14,.03,2.5);
    }
    for(const side of [-1,1]){
      if(horiz)ib('roadEdge',unit,palette.white,(x1+x2)/2,.05,z1+side*(w/2-.35),len,.025,.14);
      else ib('roadEdge',unit,palette.white,x1+side*(w/2-.35),.05,(z1+z2)/2,.14,.025,len);
    }
    // Highway lamps, alternating sides.
    const lampEvery=len>150?36:72;
    for(let d=18;d<len;d+=lampEvery){
      const x=x1+(x2-x1)*d/len,z=z1+(z2-z1)*d/len,side=(d/lampEvery)%2?1:-1;
      if(x>160&&x<200&&(z===-108||z===36))continue;
      avenueLight(horiz?x:x+side*(w/2+1.2),horiz?z+side*(w/2+1.2):z);
    }
  }
  for(const [x0,z0,x1,z1] of BRIDGES){
    const arch=z0<-100; // canal bridge arches so a jet ski fits under (0.14)
    if(arch){
      const segs=14;
      for(let i=0;i<segs;i++){
        const x=x0+(i+.5)*(x1-x0)/segs,y=floorAt(x,(z0+z1)/2);
        const slope=Math.atan(1.18*Math.PI/28*Math.cos(Math.PI*(x-166)/28));
        ib('bridgeDeck',unit,palette.asphalt,x,y-.17,(z0+z1)/2,
          (x1-x0)/segs+.18,.35,z1-z0,0,slope);
        for(const side of [-1,1]){
          const z=(z0+z1)/2+side*((z1-z0)/2-.3);
          ib('bridgeRail',unit,railMat,x,y+.82,z,(x1-x0)/segs+.1,.12,.12,0,slope);
          ib('bridgePost',unit,railMat,x,y+.4,z,.12,.85,.12);
        }
      }
      for(const side of [-1,1])
        obstacle((x0+x1)/2,(z0+z1)/2+side*((z1-z0)/2-.3),x1-x0,.4,2.4);
    }else{
      box(x1-x0,.35,z1-z0,(x0+x1)/2,.175,(z0+z1)/2,palette.asphalt);
      for(const side of [-1,1]){
        const z=(z0+z1)/2+side*((z1-z0)/2-.3);
        ib('bridgeRail',unit,railMat,(x0+x1)/2,1.15,z,x1-x0,.12,.12);
        for(let x=x0+1;x<x1;x+=3.5)ib('bridgePost',unit,railMat,x,.75,z,.12,.85,.12);
        obstacle((x0+x1)/2,z,x1-x0,.4,1.2);
      }
    }
    for(const x of [172,188])box(1.6,1.7,z1-z0-1,x,-.15,(z0+z1)/2,parkStone);
  }
  // Small docks for the 0.14 watercraft: lighthouse, south shore, west bay.
  box(16,.4,10,396,.18,-112,matte(0xa87c50));
  box(6,.4,11,60,.18,249.5,matte(0xa87c50));
  box(6,.4,14,-180,.18,-25,matte(0xa87c50));
  for(const [x,z] of [[390,-116],[398,-116],[404,-116],[390,-108],[398,-108],[404,-108],
      [58,246],[62,246],[58,254],[62,254],[-182,-31],[-178,-31],[-182,-20],[-178,-20]])
    ib('pierPost',cylGeo,palette.wood,x,-.2,z,.18,1.4,.18);
  sign('HARBOR RUN',6,1.05,8,3.1,-114.8);
  sign('HARBOR RUN',6,1.05,284,3.1,-114.8);
  entrySign('EASTPORT',7,222,-114.5);
  sign('CANAL COAST',6.4,1.1,150,3.4,-100);
  // Eastport: smaller grid town, shops on Main Street (z=-54 row).
  let bi=40;
  for(const bx of [270,306,342])for(const bz of [-90,-54,-18,18]){
    box(26,.22,26,bx,.0,bz,palette.sidewalk);
    if(bx===306&&bz===-18){for(const sx of [-8,8])for(const sz of [-8,8])palm(bx+sx,bz+sz,6.2);bench(bx-6,bz);bench(bx+6,bz);planter(bx,bz,2.4,2.4);continue;}
    if(bz===-54){building(bx-6.2,bz,11,18,range(8,14),bi++);building(bx+6.2,bz,11,18,range(7,12),bi++);}
    else if(bz===-90){building(bx,bz,16,17,range(6,11),bi++);house(bx+8.5,bz+7,0,bi++);}
    else {house(bx-6,bz-5,0,bi++);house(bx+6.5,bz+4,Math.PI/2,bi++);palm(bx+10,bz-10,5.8);shrub(bx-10,.1,bz+9,1.3);}
    avenueLight(bx-11.8,bz+11.6);avenueLight(bx+11.8,bz-11.6);
  }
  entrySign('EASTPORT MAIN ST',8,288,-66.5);
  // Gas station + depot west of Eastport, marina on the north shore.
  box(16,.25,14,234,.06,-90,parkStone);box(13,.35,9,234,4.6,-90,palette.white);
  for(const sx of [-5.5,5.5])for(const sz of [-3.5,3.5])box(.28,4.6,.28,234+sx,2.3,-90+sz,palette.dark);
  for(const sx of [-3,3]){box(1,1.5,.7,234+sx,.85,-90,marketCloth[0]);obstacle(234+sx,-90,1,.7,1.6);}
  building(234,18,18,16,7,61);sign('HARBOR FUEL',6,1.1,234,5.4,-97.5);
  box(36,.4,24,300,.18,-130,matte(0xa87c50));
  for(let x=284;x<=316;x+=8)for(const z of [-140,-120])ib('pierPost',cylGeo,palette.wood,x,-.2,z,.18,1.4,.18);
  for(let i=0;i<4;i++){
    const x=287+i*8.6,z=-149-(i%2)*6;
    ib('boatHull',unit,i%2?palette.white:marketCloth[1],x,.1,z,3,1.2,9,.12*(i-1.5));
    ib('boatCabin',unit,palette.white,x,.95,z-.8,2.2,1,3,.12*(i-1.5));
    ib('boatMast',cylGeo,palette.dark,x,4.6,z+1,.07,8.6,.07);
  }
  for(let i=0;i<6;i++){box(1.1,1.1,1.1,286+i*5.4,.95,-122,marketCloth[i%4]);obstacle(286+i*5.4,-122,1.1,1.1,1.5);}
  entrySign('EASTPORT MARINA',8,300,-114.5);
  // Lighthouse Point, east shore.
  ib('lightBase',cylGeo,parkStone,380,2.2,-112,2.6,4.4,2.6);
  ib('lightMid',cylGeo,palette.white,380,6.4,-112,2.0,4.2,2.0);
  ib('lightBand',cylGeo,marketCloth[0],380,9.4,-112,1.7,1.8,1.7);
  ib('lightTop',cylGeo,palette.dark,380,11.2,-112,1.25,1.8,1.25);
  ib('lightLamp',sphereGeo,lampMat,380,11.3,-112,.72,.72,.72);
  obstacle(380,-112,4.4,4.4,12);
  for(let i=0;i<7;i++)ib('shoreRock',sphereGeo,parkStone,368+i*4.4,-.2,-122+(i%3)*2.4,range(1.2,2.4),range(.7,1.3),range(1.2,2.2));
  sign('LIGHTHOUSE POINT',7,1.1,372,3.2,-104);
  // South farm belt: fields, farm, suburb houses, orchard rows.
  field(150,158,52,30,0);field(232,158,56,30,1);field(306,120,44,40,2);
  field(120,214,64,36,3);field(216,214,60,36,0);field(312,214,52,36,1);
  field(-40,214,70,36,2);field(60,120,40,26,1);
  box(14,6,10,180,3,166,mat(0xa8483c));ib('barnRoof',tentGeo,roofMats[0],180,7.6,166,8.6,3,6.4);
  // Barn face: big braced doors, hay loft, windows — not a blank wall.
  box(5.4,4.4,.18,180,2.2,160.9,palette.wood);
  for(const sx of [-1.35,1.35])box(2.5,4.1,.1,180+sx,2.1,160.78,mat(0x7a4a38));
  for(const r of [.72,-.72])ib('barnBrace',unit,palette.white,180,2.1,160.7,.28,5.6,.08,0,r);
  box(5.6,.3,.14,180,4.35,160.72,palette.white);box(5.6,.3,.14,180,.25,160.72,palette.white);
  box(1.7,1.5,.14,180,5.15,160.9,palette.dark);box(1.9,.18,.16,180,5.95,160.88,palette.white);
  for(const sx of [-5.2,5.2]){box(1.3,1.3,.14,180+sx,3.6,160.9,winMats[0]);box(1.5,.16,.16,180+sx,4.32,160.88,palette.white);}
  sign('LARKSPUR FARM',6.4,1,180,6.7,160.8);
  obstacle(180,166,14,10,7);minimapBlocks.push([180,166,14,10]);
  ib('silo',cylGeo,palette.white,190,5,164,2.2,10,2.2);ib('siloCap',coneGeo,roofMats[1],190,11,164,2.5,2,2.5);
  obstacle(190,164,4.4,4.4,11);house(164,164,0,3);entrySign('LARKSPUR FARM',7.6,180,140.5);
  for(let i=0;i<5;i++){ib('hayBale',cylGeo,fieldMats[0],140+i*17,.8,206,1.5,1.6,1.5,0,Math.PI/2);obstacle(140+i*17,206,2.8,1.8,1.6);}
  let hi=0;
  for(let x=-96;x<=300;x+=27){
    if(Math.abs(x-180)<26||Math.abs(x)<12)continue;
    house(x+range(-3,3),132,0,hi++);pine(x+9,136,range(.9,1.3));
    if(x%54===0)house(x+12,196,Math.PI,hi++);
  }
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)pine(258+i*7,96+j*7,range(.8,1.1));
  sign('SOUTH BELT',6.4,1.1,36,3.4,152);
  // West shore: industrial sheds, containers, then the airstrip.
  building(-156,64,20,26,8,71);building(-156,104,20,26,7,72);building(-204,84,24,20,9,73);
  const contMats=[0xc45a3c,0x3c7a8c,0x5a8c5a,0xc4a03c].map(c=>mat(c,.6,.2));
  for(let i=0;i<14;i++){
    const x=-226+(i%5)*9,z=52+Math.floor(i/5)*8,level=i>9?1:0;
    ib('container',unit,contMats[i%4],x,1.3+level*2.6,z,7.6,2.6,2.6,i%3?0:Math.PI/2);
    if(!level)obstacle(x,z,i%3?7.6:2.6,i%3?2.6:7.6,2.6);
  }
  entrySign('WEST SHORE DEPOT',8,-180,28);
  // Runway, taxiway, apron, hangar, tower, parked plane, windsock.
  box(184,.12,16,-230,0,216,palette.asphalt);
  box(60,.1,8,-170,-.01,200,parkStone);box(34,.1,20,-158,-.01,196,parkStone);
  for(let x=-312;x<=-148;x+=12)ib('runwayDash',unit,palette.white,x,.085,216,5,.03,.5);
  for(const z of [209,223])ib('runwayEdge',unit,palette.white,-230,.08,z,180,.025,.35);
  for(const x of [-316,-144])for(let i=0;i<4;i++)ib('threshold',unit,palette.white,x,.085,211.5+i*3,3.4,.03,1.1);
  for(let x=-316;x<=-144;x+=16)for(const z of [207.6,224.4])ib('runwayLight',sphereGeo,lampMat,x,.32,z,.17,.17,.17);
  box(26,7,18,-152,3.5,182,mat(0xb8c8ce));ib('hangarRoof',cylGeo,mat(0x6e8894),-152,4.6,182,4.6,26,9.4,0,Math.PI/2);
  box(20,5.6,.3,-152,2.8,191.2,palette.dark);
  for(let i=-4;i<=4;i++)box(.16,5.6,.12,-152+i*2.2,2.8,191.42,mat(0x8aa4ae));
  box(20,.35,.14,-152,5.75,191.42,marketCloth[0]);
  for(const sx of [-11,11])box(2.2,1.6,.14,-152+sx,4.6,191.15,winMats[0]);
  sign('SUNLINE FIELD',7.4,1.2,-152,6.6,191.5);
  obstacle(-152,182,26,18,9);minimapBlocks.push([-152,182,26,18]);
  box(8,13,8,-186,6.5,188,houseMats[0]);box(8.6,.4,8.6,-186,13.1,188,roofMats[1]);
  for(let wy=3;wy<12;wy+=3)ib('towerWin',unit,winMats[0],-186,wy,183.9,3.4,1.4,.1);
  obstacle(-186,188,8,8,13);minimapBlocks.push([-186,188,8,8]);
  box(5,2.6,5,-186,14.4,188,palette.glass);box(5.6,.3,5.6,-186,15.9,188,palette.dark);
  sign('SUNLINE FIELD',7.4,1.2,-186,8,-183.8+368);
  // The flyable plane itself is built by airplane.js (0.15).
  ib('sockPole',cylGeo,palette.dark,-196,3,204,.09,6,.09);
  ib('sock',coneGeo,marketCloth[0],-194.6,5.7,204,.55,2.6,.55,0,Math.PI/2.25);
  for(let i=0;i<8;i++)ib('cone',coneGeo,marketCloth[0],-176+i*3.2,.35,190,.42,.7,.42);
  // Larkspur Strip (0.15): grass second landing spot south of the farm.
  box(160,.08,12,40,-.02,238,matte(0x86a860));
  for(let x=-32;x<=112;x+=12)ib('stripDash',unit,palette.white,x,.05,238,4,.025,.45);
  for(const x of [-36,116])for(let i=0;i<3;i++)ib('stripThreshold',unit,palette.white,x,.05,234.8+i*3.2,2.6,.025,1);
  for(let x=-36;x<=116;x+=19)for(const z of [231.6,244.4])ib('stripLight',sphereGeo,lampMat,x,.3,z,.16,.16,.16);
  ib('sockPole',cylGeo,palette.dark,124,3,232,.09,6,.09);
  ib('sock',coneGeo,marketCloth[0],125.4,5.7,232,.55,2.6,.55,0,Math.PI/2.25);
  sign('LARKSPUR STRIP',7,1.1,40,3.2,229.5);
  // Harborview Overlook hill + bench.
  ib('overlookHill',coneGeo,palette.grass,374,3.4,212,20,7.6,20);obstacle(376,214,26,26,7.6);
  bench(352,192,.6);sign('HARBORVIEW OVERLOOK',8,1.1,352,3.4,188);
  // Countryside trees, avoiding roads and the runway.
  let planted=0;
  for(let i=0;i<420&&planted<170;i++){
    const x=range(-324,384),z=range(-104,240);
    if(Math.abs(x)<132&&Math.abs(z)<132)continue;
    if(x>205&&z<60)continue;
    if(x>-330&&x<-130&&z>196)continue;
    if(x>-52&&x<132&&z>224)continue; // Larkspur Strip stays clear
    if(Math.hypot(x-180,z-160)<34)continue;
    pine(x,z,range(.85,1.5));planted++;
  }
  for(let x=-300;x<=-150;x+=18)palm(x,-8,range(5.4,7.4));
}
buildIsland();
const animateBay=createBayfront({scene,ib,lampMat});
flush();
const human=makeActors({scene,movingShadow});
function ovoid(g,geometry,material,x,y,z,sx,sy,sz){let m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
const player=human();player.position.set(0,0,-107);
const fleet=vehicleArt({movingShadow});
// Merge fixed mesh pieces sharing one material. Moving limbs and police flash meshes stay independent.
function mergeFixed(group,exclude=[]){const buckets=new Map();for(const m of group.children.slice()){if(!m.isMesh||exclude.includes(m)||m.material.userData.shadow)continue;const mat=m.material;if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(m);}
 for(const [mat,meshes] of buckets){if(meshes.length<2)continue;let pos=[],nor=[],uv=[];for(const m of meshes){m.updateMatrix();let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geo.applyMatrix4(m.matrix);const v=geo.getAttribute('position'),n=geo.getAttribute('normal'),u=geo.getAttribute('uv');for(let i=0;i<v.count;i++){pos.push(v.getX(i),v.getY(i),v.getZ(i));nor.push(n?n.getX(i):0,n?n.getY(i):1,n?n.getZ(i):0);uv.push(u?u.getX(i):0,u?u.getY(i):0);}geo.dispose();group.remove(m);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));group.add(new T.Mesh(g,mat));}
 mergePaintedParts(group,exclude);}
let carType=0;
const carColors=[0xec977a,0x3c83a0,0xf5d2a0,0xd1e7df,0x765c83,0x8894b2].map(c=>mat(c,.55,.18));
function car(x,z,yaw,color,ai=false,police=false){let g=new T.Group();scene.add(g);g.position.set(x,.06,z);g.rotation.y=yaw;
 const art=fleet.fit(g,police?palette.white.color:color.color,police?0:carType++);
 let lights=[];if(police){const red=new T.MeshBasicMaterial({color:0xff3857}),blue=new T.MeshBasicMaterial({color:0x369bff});lights.push(box(.56,.18,.26,-.36,1.46,-.15,red,g),box(.56,.18,.26,.36,1.46,-.15,blue,g));}
 return {g,yaw,speed:0,vx:0,vz:0,damage:0,steer:0,rollVis:0,pitchVis:0,drift:0,sliding:false,honkAt:0,ai,police,lights,art,paint:art.paint,x,z,home:[x,z,yaw],axis:Math.abs(Math.sin(yaw))>.5?'x':'z',lane:Math.abs(Math.sin(yaw))>.5?Math.round(z/36)*36:Math.round(x/36)*36,turnLeft:0,turnFinish:0,stopReason:'',owned:!ai};
}
const cars=[car(3.2,-96,0,carColors[0])];for(let i=0;i<9;i++){let gz=grid[i%grid.length];cars.push(car(grid[(i+2)%7]+4.6,gz+10,0,carColors[(i+1)%6]));}
for(const [x,z,yaw] of [[4.6,-60,0],[-4.6,-24,Math.PI],[40.6,12,0],[-40.6,48,Math.PI],[76.6,-84,0],[-76.6,-48,Math.PI],[112.6,24,0],[4.6,84,0],[-112.6,12,Math.PI],[40.6,-96,0]])
  cars.push(car(x,z,yaw,carColors[Math.floor(range(0,6))]));
for(let i=0;i<12;i++){let lane=grid[i%7];let axis=i%2;let sign=i%3===0?-1:1;cars.push(car(axis?range(-106,106):lane+sign*2.7,axis?lane-sign*2.7:range(-106,106),axis?sign*Math.PI/2:sign===1?0:Math.PI,carColors[(i+2)%6],true));}
for(const [x,z,yaw] of [[291.5,-84,0],[320.5,-48,Math.PI],[255.5,-12,0],[357.5,24,Math.PI],[183.5,138,0],[-176.5,150,0],[-158,204,Math.PI/2],[234,-79,Math.PI/2]])
  cars.push(car(x,z,yaw,carColors[Math.floor(range(0,6))]));
const highwayCars=[];
for(let i=0;i<7;i++){
  const c=car(0,-105.3,Math.PI/2,carColors[i%6],false);
  c.highway={t:i/7,speed:range(11,14.5)};
  highwayCars.push(c);cars.push(c);
}
const taxi=car(-15,-110.7,Math.PI/2,mat(0xf3ba54,.48,.12),true);box(.64,.24,.38,0,1.55,-.15,new T.MeshBasicMaterial({color:0xffecc1}),taxi.g);taxi.taxi=true;cars.push(taxi);
const officers=[car(-108,72,0,carColors[0],false,true),car(108,0,Math.PI,carColors[1],false,true)];officers.forEach(o=>o.g.visible=false);
// Two Wheels (0.13): parked bikes ride in the cars array with bike:true so
// traffic following, patrols, side jobs and collisions treat them as
// vehicles; handling/art/rider branch on the flag. Parked only — no theft.
const bikeArt=createMotorcycles({T,scene,movingShadow,mat});
const bikes=BIKE_SPOTS.map(([x,z,yaw,place],i)=>{
 const art=bikeArt.make(i);art.g.position.set(x,.06,z);art.g.rotation.y=yaw;
 const b={g:art.g,yaw,speed:0,ai:false,police:false,lights:[],art,paint:art.paint,
  x,z,home:[x,z,yaw],axis:'z',lane:0,turnLeft:0,turnFinish:0,stopReason:'',
  owned:true,bike:true,place,steer:0,lean:.12,pitch:0,fallen:false,air:null,
  radius:BIKE.radius,halfL:BIKE.halfLength,halfW:BIKE.halfWidth};
 cars.push(b);return b;});
for(const r of RAMPS)bikeArt.rampMesh(r,floorAt(r.x,r.z));
// High Water (0.14): boats and jet skis live outside the cars array
// (traffic AI never touches them); the vehicle pointer can still hold
// one, with boat:true branching handling, camera, HUD and jobs.
const boatArt=createWatercraft({T,scene,movingShadow,mat});
const boats=CRAFT_SPOTS.map(([kind,x,z,yaw,place],i)=>{
 const art=boatArt.make(kind,i);art.g.position.set(x,WATER_LEVEL,z);art.g.rotation.y=yaw;
 return {g:art.g,yaw,speed:0,vx:0,vz:0,ai:false,police:false,lights:[],art,
  paint:art.paint,x,z,home:[x,z,yaw],owned:true,boat:true,kind,place,
  steer:0,lean:0,pitch:0,grounded:false,radius:CRAFT[kind].radius,
  halfL:CRAFT[kind].halfL,halfW:CRAFT[kind].halfW};});
const patrolBoat=(()=>{const art=boatArt.make('boat',0,true);
 art.g.position.set(0,WATER_LEVEL,-190);art.g.visible=false;
 return {g:art.g,yaw:0,speed:0,vx:0,vz:0,police:true,lights:art.lights,art,
  paint:art.paint,boat:true,kind:'boat',place:'Harbor Patrol',steer:0,lean:0,
  pitch:0,grounded:false,radius:CRAFT.boat.radius,halfL:CRAFT.boat.halfL,
  halfW:CRAFT.boat.halfW,active:false,bust:0};})();
// First Flight (0.15): one flyable prop plane on the Sunline Field
// apron. Lives outside cars/boats; vehicle pointer can hold it with
// plane:true branching handling, camera, HUD and jobs.
const planeArt=createAirplane({T,scene,movingShadow,mat});
const plane=(()=>{const art=planeArt.make();
 art.g.position.set(PLANE_HOME[0],0,PLANE_HOME[1]);art.g.rotation.y=PLANE_HOME[2];
 return {g:art.g,yaw:PLANE_HOME[2],speed:0,vx:0,vz:0,ai:false,police:false,
  lights:[],art,paint:null,x:PLANE_HOME[0],z:PLANE_HOME[1],
  home:[...PLANE_HOME],owned:true,plane:true,place:'Sunline Field',
  steer:0,lean:0,pitch:0,roll:0,vy:0,throttle:0,airborne:false,stalling:false,
  radius:PLANE.radius,halfL:PLANE.halfL,halfW:PLANE.halfW};})();
const buoyMeshes=[];
for(const course of HARBOR_COURSES)
 for(const [x,z] of [...course.buoys,...(course.jetskiExtra?[course.jetskiExtra]:[])]){
  if(buoyMeshes.some(b=>Math.hypot(b.x-x,b.z-z)<2))continue;
  const buoy=boatArt.makeBuoy();buoy.g.position.set(x,WATER_LEVEL,z);
  buoyMeshes.push({x,z,...buoy});}
const pedestrians=[];const clothing=[0xb95363,0xb0af74,0x528b90,0x714e75,0xe1b78a].map(c=>mat(c));
for(let i=0;i<24;i++){let gg=human(clothing[i%5],null,(i*3+1)%5),axis=i%2,street=grid[i%7],along=range(-100,100);gg.scale.setScalar(.88);gg.position.set(axis?along:street+(i%2?1:-1)*6.8,0,axis?street+6.5:along);pedestrians.push({g:gg,axis,dir:i%3===0?-1:1,speed:range(.65,1.35),hostile:false,hp:3});}
for(let i=0;i<10;i++){let gg=human(clothing[(i+2)%5],null,(i+1)%5),axis=i%2;
  const street=axis?[-72,-36,0][i%3]:[252,288,324][i%3],along=range(axis?224: -100,axis?352:28);
  gg.scale.setScalar(.88);
  gg.position.set(axis?along:street+6.8,0,axis?street+6.5:along);
  pedestrians.push({g:gg,axis,dir:i%3===0?-1:1,speed:range(.65,1.35),hostile:false,hp:3,lo:axis?220:-104,hi:axis?356:32});}
for(let i=0;i<5;i++){let gg=human(clothing[(i+1)%5],null,i%5);
  gg.scale.setScalar(.88);gg.position.set(-60+i*72,0,150.5);
  pedestrians.push({g:gg,axis:1,dir:i%2?1:-1,speed:range(.6,1.1),hostile:false,hp:3,lo:-104,hi:316});}
const enemies=[];for(let i=0;i<3;i++){let gg=human(mat(0xaa415a),null,i);gg.position.set(68+i*2,0,-29-i*1.8);gg.visible=false;enemies.push({g:gg,hp:3,last:0});}
const contact=human(mat(0xffc779),null,3);contact.position.set(-4,floorAt(-4,-100),-100);contact.rotation.y=.5;
const interiors=createInteriors({T,scene,human,animatePerson:anim,mat,matte,palette});
const safe=new T.Vector3(-72,0,72),drop=new T.Vector3(72,0,-36),meet=new T.Vector3(-4,0,-100);
let target=meet.clone();const landmarks=[
 {id:'marina',name:'Bayview Pier',position:new T.Vector3(-25,0,-131),desc:'A boardwalk over the turquoise harbor.'},
 {id:'market',name:'Palm Market',position:new T.Vector3(-54,0,-65),desc:'Bright market tents and street food.'},
 {id:'spire',name:'Sunspire Tower',position:new T.Vector3(18,0,5.5),desc:'The city’s stepped Art Deco landmark.'},
 {id:'gardens',name:'Skyline Gardens',position:new T.Vector3(54,0,43),desc:'A fountain and shaded public garden.'},
 {id:'northline',name:'Northline Park',position:new T.Vector3(-90,0,79),desc:'A neighborhood basketball court and park.'},
 ...ISLAND_LANDMARKS.map(l=>({id:l.id,name:l.name,position:new T.Vector3(l.x,0,l.z),desc:l.desc}))
];let discovered=new Set(),exploreMode=false,exploreTarget=null;
const services=[
 {id:'market',name:'Palm Market',desc:'Buy a snack for your bag. Eat it later to restore 35 health.',cost:20,position:new T.Vector3(-54,0,-65)},
 {id:'garage',name:'Sunline Garage',desc:'Unlock custom paint and change your car or bike color while parked here.',cost:100,position:new T.Vector3(0,0,-72)},
 {id:'home',name:'Northline Safehouse',desc:'Buy a home base. Rest here and start future sessions nearby.',cost:300,position:new T.Vector3(-72,0,72)},
 {id:'eastmarket',name:'Eastport Snacks',desc:'Buy a snack for your bag. Eat it later to restore 35 health.',cost:20,position:new T.Vector3(282,0,-65)}
];const paints=[{name:'Seafoam',color:0x65bbb0},{name:'Midnight violet',color:0x625a91},{name:'Sunset orange',color:0xed9d5c},{name:'Glacier blue',color:0x72a9d4}];
let snacks=0,homeOwned=false,homeActive=false,paintUnlocked=false,paintIndex=-1,serviceTarget=null,servicesOpen=false;
function applyPaint(c){if(c&&paintUnlocked&&paintIndex>=0&&paintIndex<paints.length)c.paint.color.setHex(paints[paintIndex].color);}
function isNearService(s){return dist(pos(),s.position)<7.2;}
function nextPaint(){return paints[(paintIndex+1)%paints.length];}
function goHome(){player.position.set(-72,0,69);player.rotation.y=0;yaw=0;}
function buyService(id){if(!servicesOpen||phase!=='meet')return;const s=services.find(k=>k.id===id);if(!s||!isNearService(s)){return;}
 if(id==='market'||id==='eastmarket'){if(vehicle){setServiceNote('Step out first to shop.');return;}if(snacks>=5){setServiceNote('Your bag is full (5 snacks).');return;}if(cash<20){setServiceNote('You need $20 in game cash.');return;}cash-=20;snacks++;save();setServiceNote('Snack purchased. Use it when injured.');}
 if(id==='garage'){if(vehicle?.plane){setServiceNote('Kit paints the plane, not the garage.');return;}if(!vehicle){setServiceNote('Bring a car or bike to the garage.');return;}if(Math.abs(vehicle.speed)>1.3){setServiceNote('Stop first.');return;}if(!paintUnlocked){if(cash<100){setServiceNote('You need $100 in game cash.');return;}cash-=100;paintUnlocked=true;}paintIndex=(paintIndex+1)%paints.length;applyPaint(vehicle);applyPaint(cars[0]);const fixed=(vehicle.damage||0)>5;vehicle.damage=0;save();setServiceNote('Paint applied: '+paints[paintIndex].name+(fixed?' · bodywork repaired.':'.'));}
 if(id==='home'){if(vehicle){setServiceNote('Step out first.');return;}if(!homeOwned){if(cash<300){setServiceNote('You need $300 in game cash.');return;}cash-=300;homeOwned=true;homeActive=true;health=100;save();setServiceNote('Safehouse purchased. Home is your next launch point.');}else {health=100;save();setServiceNote('Rested at home. Health restored.');}}
 renderServices();hud(1);}
function trackService(id){let s=services.find(k=>k.id===id);if(!s)return;exploreMode=false;exploreTarget=null;serviceTarget=s;closeServices();notify('Follow the purple marker to '+s.name+'.');}
function setServiceNote(t){$('service-note').textContent=t;}
function toggleHomeSpawn(){const s=services.find(k=>k.id==='home');if(!servicesOpen||!homeOwned||!isNearService(s)||vehicle)return;homeActive=!homeActive;save();setServiceNote(homeActive?'Next launch: safehouse':'Next launch: Bayview Marina');renderServices();}
function useSnack(){if(snacks<=0){if(servicesOpen)setServiceNote('No snacks in your bag.');else notify('No snacks in your bag.');return;}if(health>=100){if(servicesOpen)setServiceNote('Already at full health. Snack kept.');else notify('Already at full health.');return;}
 snacks--;health=Math.min(100,health+35);save();if(servicesOpen){setServiceNote('Snack used. Health restored.');renderServices();}else notify('Snack used • +health');hud(1);}
function renderServices(){if(!servicesOpen)return;let p=pos();$('service-cash').textContent='$'+cash.toLocaleString();$('service-snacks').textContent=snacks+'/5';
 $('service-list').innerHTML=services.map(s=>{let near=isNearService(s),distance=Math.round(dist(p,s.position)),caption=(s.id==='market'||s.id==='eastmarket')?'Buy snack · $20':s.id==='garage'?(paintUnlocked?'Choose '+nextPaint().name+' · free':'Unlock paint · $100'):homeOwned?'Rest at home · free':'Buy safehouse · $300';
 let extra=s.id==='home'&&homeOwned?'<button data-home="toggle" '+(!near||vehicle?'disabled':'')+'>'+ (homeActive?'Spawn: safehouse':'Spawn: marina')+'</button>':'';
 return '<article class="service-card"><div><span>'+distance+' m • '+(near?'AT LOCATION':'WAYPOINT')+'</span><b>'+s.name+'</b><p>'+s.desc+'</p></div><div class="service-actions"><button data-track="'+s.id+'">TRACK</button><button class="buy" data-buy="'+s.id+'" '+(!near?'disabled':'')+'>'+caption+'</button>'+extra+'</div></article>';}).join('');
 $('service-use').disabled=snacks<=0;$('service-use').textContent='USE SNACK ('+snacks+')';}
function openServices(){if(!playing||phase!=='meet')return;if(currentInterior){notify('City Services is a street thing. The counter here can help you.');return;}servicesOpen=true;clearControls();$('services-panel').classList.remove('hidden');setServiceNote('Visit a purple map location to spend game cash.');renderServices();}
function closeServices(){if(!servicesOpen)return;servicesOpen=false;$('services-panel').classList.add('hidden');hud(1);}

function nearestLandmark(){const p=pos();const todo=landmarks.filter(l=>!discovered.has(l.id));todo.sort((a,b)=>dist(p,a.position)-dist(p,b.position));return todo[0]??null;}
function visualTarget(){if(phase==='meet'&&exploreMode&&exploreTarget)return exploreTarget.position;if(phase==='meet'&&serviceTarget)return serviceTarget.position;return target;}
function toggleExplore(){if(!playing||phase!=='meet')return;if(currentInterior){notify('Explorer guide works outdoors.');return;}if(exploreMode){exploreMode=false;exploreTarget=null;notify('Explorer guide closed.');return;}exploreTarget=nearestLandmark();if(!exploreTarget){notify('You discovered every landmark.');return;}serviceTarget=null;exploreMode=true;notify('Discover '+exploreTarget.name+' • follow the teal marker.');}
function updateExploration(){if(!exploreMode||phase!=='meet'||!exploreTarget)return;let p=pos();if(dist(p,exploreTarget.position)<4.3){
 if(exploreTarget.id==='marina'&&p.z>-126)return;
 discovered.add(exploreTarget.id);cash+=75;addStanding(15);save();const name=exploreTarget.name;exploreTarget=nearestLandmark();
 if(!exploreTarget){exploreMode=false;notify('CITY EXPLORER COMPLETE • '+name+' +$75');}else notify('DISCOVERED: '+name+' • +$75');}}const raceRoute=[[0,-72],[36,-72],[36,-36],[0,-36],[0,-108]].map(([x,z])=>new T.Vector3(x,0,z));let raceIndex=0,raceTime=0;
const ring=new T.Mesh(new T.TorusGeometry(1.6,.12,8,36),new T.MeshBasicMaterial({color:0xffca65}));ring.rotation.x=Math.PI/2;scene.add(ring);
const beacon=new T.Mesh(new T.CylinderGeometry(.15,.55,4,12,1,true),new T.MeshBasicMaterial({color:0xffc85d,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false}));scene.add(beacon);
const diamond=new T.Mesh(new T.OctahedronGeometry(.40),new T.MeshBasicMaterial({color:0xffd57c}));scene.add(diamond);
// --- Harbor Heat (0.16): skid marks, tire smoke, shake, horn, radio ---
let camShake=0,radioIndex=0,jobsOpen=false;
const skidGeo=new T.PlaneGeometry(.3,1.5);skidGeo.rotateX(-Math.PI/2);
const skidMesh=new T.InstancedMesh(skidGeo,
  new T.MeshBasicMaterial({color:0x14181d,transparent:true,opacity:.5,depthWrite:false}),320);
skidMesh.frustumCulled=false;skidMesh.renderOrder=36;skidMesh.count=0;scene.add(skidMesh);
let skidIndex=0;const skidDummy=new T.Object3D();
function laySkid(x,z,yaw){
  skidDummy.position.set(x,floorAt(x,z)+.055,z);
  skidDummy.rotation.set(0,yaw,0);skidDummy.updateMatrix();
  skidMesh.setMatrixAt(skidIndex%320,skidDummy.matrix);
  skidIndex++;skidMesh.count=Math.min(320,skidIndex);
  skidMesh.instanceMatrix.needsUpdate=true;
}
const smokeMax=260,smokePos=new Float32Array(smokeMax*3),smokeVel=new Float32Array(smokeMax*3),
  smokeLife=new Float32Array(smokeMax);
const smokeGeo=new T.BufferGeometry();
smokeGeo.setAttribute('position',new T.BufferAttribute(smokePos,3));
const smoke=new T.Points(smokeGeo,new T.PointsMaterial({color:0xd8dee2,size:.55,
  transparent:true,opacity:.42,depthWrite:false}));
smoke.frustumCulled=false;scene.add(smoke);
let smokeIndex=0;
function puff(x,y,z,spread=1,up=1.1){
  const i=smokeIndex++%smokeMax;
  smokePos.set([x,y,z],i*3);
  smokeVel.set([(Math.random()-.5)*spread,up*(0.7+Math.random()*.7),
    (Math.random()-.5)*spread],i*3);
  smokeLife[i]=0.7+Math.random()*.7;
}
function updateSmoke(dt){
  for(let i=0;i<smokeMax;i++){
    if(smokeLife[i]<=0){smokePos[i*3+1]=-50;continue;}
    smokeLife[i]-=dt;
    smokePos[i*3]+=smokeVel[i*3]*dt;
    smokePos[i*3+1]+=smokeVel[i*3+1]*dt;
    smokePos[i*3+2]+=smokeVel[i*3+2]*dt;
  }
  smokeGeo.attributes.position.needsUpdate=true;
}
function honk(){
  if(!playing||!vehicle||vehicle.plane)return;
  ambience.cue('horn');
  const p=pos();
  for(const npc of pedestrians){
    const t=pedThreat(npc.g.position.x,npc.g.position.z,p.x,p.z,vehicle.yaw,9);
    if(t.threat||dist(npc.g.position,p)<9){
      npc.flee={x:t.dirX||Math.sin(vehicle.yaw+1.4),z:t.dirZ||Math.cos(vehicle.yaw+1.4),t:1.1};
    }
  }
}
function cycleRadio(){
  if(!vehicle){notify('Radio lives in a vehicle — hop in first.');return;}
  radioIndex=nextStation(radioIndex);
  ambience.setRadio(RADIO_STATIONS[radioIndex]);
  ambience.cue('chime');
  notify('📻 '+RADIO_STATIONS[radioIndex].name);
}
const keys=new Set();let stick={x:0,y:0,id:null},look={id:null,x:0,y:0},boost=false,brake=false,playing=false,started=false,vehicle=null,yaw=0,pitch=.25,health=100,wanted=0,phase='meet',cash=0,completed=0,hit=0,cooldown=0,escape=0,lastDamage=0,toasts=0,gameTime=0,heatClear=0,impactCooldown=0,impactCount=0,lastImpact='';
let story = readStory(), memoryOnly = false;
let night = readNightShift(null,0);
let chapter = readChapter4(null,false);
let interiorSave = readInteriorSave(null);
let bikeSave = readBikeSave(null);
let boatSave = readBoatSave(null);
let planeSave = readPlaneSave(null);
let currentInterior=null, interiorFade=false;
let swimming=false, seaWarn=0, hullWarn=0;
let playerVel={x:0,z:0};
let skyWarn=0, ceilWarn=0, stallWarn=0, lessonQueue=[], lessonTimer=0;
const pitchTouch={noseUp:false,noseDown:false};
const interiorChat={};
try{let s=JSON.parse(localStorage.getItem('sunline-v1')||'{}') || {};
story = readStory(s.story);cash=Math.max(0,Number(s.cash)||0);completed=Math.max(0,Number(s.completed)||0);if(Array.isArray(s.discovered))for(const id of s.discovered){if(landmarks.some(l=>l.id===id))discovered.add(id);}snacks=Math.max(0,Math.min(5,Math.floor(Number(s.snacks)||0)));homeOwned=s.homeOwned===true;homeActive=homeOwned&&s.homeActive===true;paintUnlocked=s.paintUnlocked===true;paintIndex=paintUnlocked&&Number.isInteger(s.paintIndex)?Math.max(-1,Math.min(paints.length-1,s.paintIndex)):-1;night=readNightShift(s.night,deriveStanding({endings:story.endings.length,discovered:discovered.size,completed}));chapter=readChapter4(s.chapter4,chapterUnlocked(story));interiorSave=readInteriorSave(s.interior);bikeSave=readBikeSave(s.bike);boatSave=readBoatSave(s.boat);planeSave=readPlaneSave(s.plane);}catch{memoryOnly=true;}
if(homeActive){goHome();const c=cars[0];c.g.position.set(-69.2,.06,63);c.home=[-69.2,63,0];}applyPaint(cars[0]);
function save(){
  try {
    localStorage.setItem('sunline-v1',JSON.stringify({
      cash,completed,discovered:[...discovered],snacks,homeOwned,homeActive,
      paintUnlocked,paintIndex,story,night,chapter4:chapter,interior:interiorSave,bike:bikeSave,boat:boatSave,plane:planeSave
    }));
    memoryOnly=false;
  } catch { memoryOnly=true; }
}
const pos=()=>vehicle?vehicle.g.position:player.position;
const clamp=T.MathUtils.clamp,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function canMove(x,z,r=.35){if(x>1500)return currentInterior?interiorCanMove(currentInterior,x,z,r):false;
 if(!landAt(x,z,r))return false;
 return !obstacles.some(b=>x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1);}
function openSegment(a,b,r=.9){const d=dist(a,b),n=Math.max(1,Math.ceil(d/2.0));for(let i=1;i<=n;i++){let t=i/n;if(!canMove(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,r))return false;}return true;}
function roadAim(p,target){if(openSegment(p,target))return target;let nodes=[];for(const q of [...grid.flatMap(x=>grid.map(z=>({x,z}))),...roadNodes()]){let a=dist(p,q);if(a>1.3&&a<=40&&openSegment(p,q)){let cost=a+Math.abs(target.x-x)+Math.abs(target.z-z);if(openSegment(q,target))cost-=10;nodes.push({q,cost});}}nodes.sort((a,b)=>a.cost-b.cost);return nodes[0]?.q||target;}
function move(p,dx,dz,r){if(canMove(p.x+dx,p.z,r))p.x+=dx;if(canMove(p.x,p.z+dz,r))p.z+=dz;}
function overlapCar(x,z,a,other,self){let b=other.yaw,dx=other.g.position.x-x,dz=other.g.position.z-z;let af=[Math.sin(a),Math.cos(a)],ar=[Math.cos(a),-Math.sin(a)],bf=[Math.sin(b),Math.cos(b)],br=[Math.cos(b),-Math.sin(b)];const aL=self?.halfL??1.77,aW=self?.halfW??.80,bL=other.halfL??1.77,bW=other.halfW??.80;for(const v of [af,ar,bf,br]){let vdot=q=>Math.abs(v[0]*q[0]+v[1]*q[1]);if(Math.abs(dx*v[0]+dz*v[1])>aL*vdot(af)+aW*vdot(ar)+bL*vdot(bf)+bW*vdot(br))return false;}return true;}
function carBlock(c,x,z,a=c.yaw){for(const q of [...cars,...officers,...(plane.airborne?[]:[plane])]){if(q===c||(q.police&&!q.g.visible))continue;if(Math.hypot(q.g.position.x-x,q.g.position.z-z)>4.4)continue;if(overlapCar(x,z,a,q,c)){const already=overlapCar(c.g.position.x,c.g.position.z,c.yaw,q,c);if(already&&Math.hypot(q.g.position.x-x,q.g.position.z-z)>dist(q.g.position,c.g.position)+.0001)continue;return q;}}return null;}
function vehicleStep(c,dx,dz,a){const p=c.g.position,xx=p.x+dx,zz=p.z+dz;
 // Keep the vehicle center inside the road geometry; oriented overlap handles other cars.
 if(!canMove(xx,zz,c.radius??.8))return 'wall';
 const hit=carBlock(c,xx,zz,a);if(hit)return hit;
 p.x=xx;p.z=zz;return null;}
function closestCar(){let best=null,d=5.5;for(const c of cars){if(c.highway)continue;if(c.ai&&(phase!=='meet'||exploreMode||Math.abs(c.speed)>1.6))continue;let v=dist(player.position,c.g.position);if(v<d){d=v;best=c;}}return best;}

// Third Bell is opt-in. The world and relay timer stop while a sheet is open.
const storyPanel = $('story-panel');
const renderRadioWorld = makeStoryWorld({T, scene, human, box, mat, mergeFixed, ovoid, round, palette, landmarks});
const routeTo = planStreets(grid, [...landmarks,{id:'depot',position:{x:68,z:68}},{id:'safehouse',position:safe}], canMove, roadNodes());
const drawChevrons = makeChevrons(T, scene);
const bells = makeBells();
const cutscene = createCutscenePlayer({root:$('cutscene'),game:$('game')});
let chapterTimer = 0, chapterHold = 0;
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
  pitchTouch.noseUp=pitchTouch.noseDown=false;
  $('knob').style.transform = '';
  $('attack').classList.remove('held');
  $('sprint').classList.remove('held');
}
function openStory(screen='journal') {
  if (!playing || servicesOpen || (phase!=='meet' && phase!=='story' && phase!=='chapter4')) return;
  clearControls();
  storyScreen = screen;
  $('game').classList.toggle('on-air',screen==='ending');
  renderJournal({
    story, screen, active: phase==='story', live:live(), remaining:relayTime,
    noteIndex, memoryOnly, landmarks, reward:lastReward,
    night:{rank:rankFor(night.standing).name,points:night.standing,cards:night.postcards.length,total:POSTCARDS.length},
    chapter, chapterActive:phase==='chapter4'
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
  if (result.cash) addStanding(15);
  if (result.job) addStanding(85);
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
    if (vehicle) leaveVehicle();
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
  else if (action==='ch4-start') startChapter();
  else if (action==='ch4-suspend') suspendChapter();
  else if (action==='ch4-rally' || action==='ch4-museum') {
    closeStory();
    commitChapter({type:'choose', ending:action==='ch4-rally'?'rally':'museum'});
  }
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
  const id = phase==='story' ? stopId() : phase==='chapter4' ? chapterGuideId() : null;
  if (!id) {
    guide = null;
    drawChevrons(null);
    return;
  }
  if (!guide || dist(guide.line[0],p)>0.7) {
    guide = routeTo(p,id);
    drawChevrons(guide.line);
  }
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


// --- Chapter 4 · Low Water: cutscenes + quests on existing mechanics ---
const depotSpot = new T.Vector3(68,0,68);
function chapterGuideId() {
  return {sol:'market',part:'depot',return:'market',gathering:'northline',
    finale:'northline',escape:'safehouse'}[chapter.stage] ||
    (chapter.stage==='rally' ? (chapterRallySpot()?.id==='court'?'northline':chapterRallySpot()?.id) : null);
}
function chapterRallySpot() {
  const p = pos();
  const left = RALLY_SPOTS.filter(s => !chapter.rally.includes(s.id));
  left.sort((a,b) => dist(p,a)-dist(p,b));
  return left[0] || null;
}
function chapterTargetPos() {
  const id = chapterGuideId();
  if (id==='depot') return depotSpot;
  if (id==='safehouse') return safe;
  const spot = chapter.stage==='rally' ? chapterRallySpot() : null;
  if (spot) return new T.Vector3(spot.x,0,spot.z);
  return landmarks.find(l => l.id===id)?.position || meet;
}
function setChapterTarget() { target.copy(chapterTargetPos()); guide = null; hud(1); }
const chapterNear = () => phase==='chapter4' && !vehicle && !cutscene.active &&
  dist(pos(),target) < 4.6;
function playChapterCutscene(id, done) {
  const scene = CUTSCENES[id];
  if (!scene) { done?.(); return; }
  if (vehicle) { vehicle.speed = 0; vehicle = null; player.visible = true; }
  clearControls();
  if (scene.anchor) {
    player.position.set(scene.anchor[0], floorAt(scene.anchor[0],scene.anchor[1]), scene.anchor[1]);
    player.rotation.y = yaw = scene.anchor[2];
    camPos.set(player.position.x, 3, player.position.z + 6);
  }
  ambience.cue('chime');
  cutscene.play(scene, () => { clearControls(); if (scene.exitYaw!==undefined) player.rotation.y = yaw = scene.exitYaw; done?.(); hud(1); });
}
function postChapter(result) {
  const stage = chapter.stage;
  if (stage==='complete') {
    lastReward = result.cash;
    setPhase('meet');
    if (!story.muted) bells([0,2,1,2]);
    hud(1);
    openStory('chapter4-ending');
    return;
  }
  if (stage==='available' || stage==='locked') {
    setPhase('meet');
    if (result.message) notify(result.message);
    hud(1);
    return;
  }
  setPhase('chapter4');
  setChapterTarget();
  if (stage==='escape') {
    wanted = 2; chapterHold = 0;
    officers.forEach((o,i) => launchPatrol(i));
  }
  if (stage==='finale') { openStory('chapter4-choice'); return; }
  if (result.message) notify((result.cash?'+$'+result.cash+' · ':'') + result.message);
  hud(1);
}
function commitChapter(event) {
  const result = advanceChapter(chapter, event, chapterUnlocked(story));
  if (!result) return null;
  chapter = result.state;
  cash += result.cash;
  if (result.standing) addStanding(result.standing);
  if (event.type==='pickup') chapterTimer = 75;
  save();
  if (result.cutscene) {
    setPhase('chapter4');
    playChapterCutscene(result.cutscene, () => postChapter(result));
  } else postChapter(result);
  return result;
}
function startChapter() {
  if (phase!=='meet' || !chapterUnlocked(story)) return;
  if (chapter.stage==='complete') commitChapter({type:'replay'});
  if (chapter.stage==='available') { closeStory(); commitChapter({type:'begin'}); return; }
  // Resume mid-chapter from the journal.
  closeStory();
  setPhase('chapter4');
  setChapterTarget();
  if (chapter.stage==='return' && chapterTimer<=0) chapterTimer = 75;
  if (chapter.stage==='escape') { wanted = 2; officers.forEach((o,i) => launchPatrol(i)); }
  notify('Low Water · ' + CHAPTER4_OBJECTIVES[chapter.stage].title);
}
function suspendChapter() {
  if (phase==='chapter4') {
    setPhase('meet');
    notify('Low Water paused · Resume from the journal');
  }
  closeStory();
}
function chapterInteract() {
  if (!chapterNear()) return false;
  const stage = chapter.stage;
  if (stage==='sol') commitChapter({type:'plan'});
  else if (stage==='part') commitChapter({type:'pickup'});
  else if (stage==='return') commitChapter({type:'deliver'});
  else if (stage==='rally') {
    const spot = chapterRallySpot();
    if (spot) commitChapter({type:'rallySpot', id:spot.id});
  }
  else if (stage==='gathering') commitChapter({type:'gather'});
  else if (stage==='finale') openStory('chapter4-choice');
  else return false;
  return true;
}
function tickChapter(dt) {
  if (cutscene.active) return;
  const p = pos();
  if (chapter.stage==='return') {
    chapterTimer -= dt;
    if (chapterTimer<=0) commitChapter({type:'timeout'});
  } else if (chapter.stage==='escape' && vehicle?.plane && vehicle.airborne) {
    chapterHold = 0; // the patrol waits below; landing resumes the chase
  } else if (chapter.stage==='escape') {
    const visible = officers.filter(o => o.g.visible);
    const nearest = Math.min(visible.length ? Math.min(...visible.map(o => dist(o.g.position,p))) : 99, patrolBoat.active ? dist(patrolBoat.g.position,p) : 99);
    if (dist(p,safe)<7) {
      chapterHold += dt;
      if (chapterHold>=2.5) { commitChapter({type:'escaped'}); return; }
    } else chapterHold = 0;
    if (nearest<4) {
      lastDamage += dt;
      if (lastDamage>1.2) { lastDamage = 0; health -= 6; }
    }
  }
}
function chapterHud(p,d) {
  const obj = CHAPTER4_OBJECTIVES[chapter.stage];
  const timer = chapter.stage==='return' ? ' · '+Math.max(0,Math.ceil(chapterTimer))+' s' : '';
  const rally = chapter.stage==='rally' ? ' · '+chapter.rally.length+'/3' : '';
  const at = chapterNear();
  const hint = at ? 'Interact · '+obj.title :
    chapter.stage==='escape' && d<7 ? 'Hold at the safehouse' :
    (guide ? guide.meters : d)+' m · '+obj.hint;
  const next = guide?.line[1];
  const bearing = next ? Math.atan2(next.x-p.x,next.z-p.z) : yaw;
  const arrow = at ? '' : '<i style="transform:rotate('+angle(bearing,yaw)+'rad)"></i>';
  return '<span>LOW WATER'+timer+rally+'</span><b>'+obj.title+'</b><small>'+hint+'</small>'+arrow;
}

function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');toasts=3.3;}
function setPhase(next){
  // Hide incompatible jobs immediately, including between two animation frames.
  for (const id of ['challenge','circuit','explore','services','taxi','rush','harbor','sky']) $(id).hidden=next!=='meet';
  $('story').hidden=next!=='meet' && next!=='story' && next!=='chapter4';
  if(next!=='meet'){exploreMode=false;exploreTarget=null;serviceTarget=null;}phase=next;target.copy(next==='meet'?meet:next==='delivery'?drop:(next==='escape'||next==='heat')?safe:next==='brawl'?drop:meet);if(next==='escape'){wanted=2;escape=0;officers.forEach((o,i)=>{o.g.visible=true;o.speed=0;o.g.position.set(i===0?36:108,.06,-36);o.yaw=i===0?Math.PI/2:-Math.PI/2;});}
 if(next==='meet'){wanted=0;heatClear=0;escape=0;officers.forEach(o=>o.g.visible=false);patrolBoat.active=false;patrolBoat.g.visible=false;enemies.forEach(e=>e.g.visible=false);contact.visible=true;}}
function launchPatrol(index){const p=pos();let spots=[];for(const {x,z} of [...grid.flatMap(x=>grid.map(z=>({x,z}))),...roadNodes()]){let d=Math.hypot(x-p.x,z-p.z);if(d>=26&&d<=53)spots.push({x,z,d});}spots.sort((a,b)=>a.d-b.d);const q=spots[Math.min(index*2,Math.max(0,spots.length-1))]||{x:-72,z:72};const o=officers[index];o.g.position.set(q.x,.06,q.z);o.yaw=Math.atan2(p.x-q.x,p.z-q.z);o.g.rotation.y=o.yaw;o.nav=null;o.speed=0;o.g.visible=true;}
function addHeat(reason){if(phase==='meet'){setPhase('heat');wanted=1;heatClear=0;escape=0;
  if(playerOnWater())notify(reason+' • harbor patrol inbound.');
  else{launchPatrol(0);notify(reason+' • lose the patrol.');}}
 else if(phase==='heat'){if(wanted<3){wanted++;heatClear=0;
  if(wanted>=2&&!playerOnWater()&&!officers[1].g.visible)launchPatrol(1);
  notify('HEAT INCREASED • '+wanted+' stars');}}}
function complete(){cash+=250;completed++;addStanding(30);save();setPhase('meet');notify('ROUTE COMPLETE  •  +$250');}
// --- Two Wheels (0.13): rider pose, bike handling, crashes, jumps ---
function poseRider(steer=0,lean=0){
 const u=player.userData;
 u.form.position.y=-.04;u.chest.rotation.x=.14;u.chest.rotation.z=lean*.55;
 u.limbs.forEach(([arm,leg],i)=>{const side=i?1:-1;
  arm.rotation.set(-1.0+steer*side*.16,0,side*.3);
  leg.rotation.set(-1.15,0,side*.2);u.knees[i].rotation.x=1.5;});
}
function resetRiderPose(){player.userData.shadow.visible=true;anim(player,0,gameTime);}
function syncRider(c){player.position.copy(c.g.position);player.rotation.y=c.yaw;poseRider(c.steer,c.lean);}
function leaveVehicle(){
 if(!vehicle)return;
 const wasRider=vehicle.bike||vehicle.boat;
 vehicle.speed=0;vehicle.vx=vehicle.vz=0;vehicle=null;player.visible=true;
 if(wasRider)resetRiderPose();
}
function throwRider(c,reason,impactSpeed=Math.abs(c.speed)){
 const dmg=crashDamage(impactSpeed);health-=dmg;
 c.speed=0;c.fallen=true;c.air=null;c.steer=0;c.pitch=0;
 const p=c.g.position,a=c.yaw;
 const options=[a+Math.PI/2,a-Math.PI/2,a+Math.PI,a];
 const d=options.find(t=>canMove(p.x+Math.sin(t)*1.7,p.z+Math.cos(t)*1.7,.4));
 const dir=d===undefined?a:d;
 player.position.set(p.x+Math.sin(dir)*1.7,0,p.z+Math.cos(dir)*1.7);
 player.position.y=floorAt(player.position.x,player.position.z);
 player.visible=true;player.rotation.y=a;resetRiderPose();vehicle=null;
 ambience.cue('crash');
 notify(reason+' • -'+dmg+' health. Pick the bike up to ride again.');
 hud(1);
}
function updateBike(c,dt,sx,sy,fast){
 const braking=brake||keys.has('f')||keys.has(' ');
 c.steer=sx;
 if(c.air){
  const air=c.air;air.t+=dt;air.vy-=BIKE.gravity*dt;
  c.g.position.x+=Math.sin(c.yaw)*c.speed*dt;
  c.g.position.z+=Math.cos(c.yaw)*c.speed*dt;
  c.g.position.y+=air.vy*dt;
  c.yaw-=sx*.5*dt;
  c.lean+=(bikeLean(sx,c.speed)*.7-c.lean)*Math.min(1,dt*3);
  c.pitch+=((air.vy>0?-.16:.22)-c.pitch)*Math.min(1,dt*2.5);
  const p=c.g.position;
  if(obstacles.some(b=>p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1&&p.y<b.height)){
   c.air=null;throwRider(c,'Flew into a wall — thrown off');return;}
  const ground=floorAt(p.x,p.z)+.009;
  if(p.y<=ground&&air.vy<0){
   p.y=ground;
   const distAir=Math.hypot(p.x-air.x,p.z-air.z);
   const quality=landingQuality(c.lean,air.vy),rampName=air.name;
   c.air=null;c.pitch=0;
   if(!landAt(p.x,p.z,BIKE.radius)){
    const [ax,az,ayaw]=air.approach;
    c.g.position.set(ax,floorAt(ax,az)+.009,az);c.yaw=ayaw;c.speed=0;
    c.lean=.12;health-=8;
    player.position.set(ax+1.7,floorAt(ax+1.7,az),az);
    player.visible=true;resetRiderPose();vehicle=null;
    ambience.cue('crash');
    notify('Into the harbor! Bike fished out by the ramp • -8 health');
    hud(1);return;
   }
   if(quality==='crash'){
    throwRider(c,'Bad landing — thrown off',Math.max(Math.abs(c.speed),Math.abs(air.vy)));
    return;
   }
   const points=quality==='clean'?jumpScore(distAir):0;
   if(distAir>bikeSave.bestJump){bikeSave.bestJump=Math.round(distAir);save();}
   if(points>0){addStanding(points);if(distAir>=20)cash+=40;save();}
   ambience.cue('jump');
   notify(rampName+' • '+Math.round(distAir)+' m airborne'+
    (points?' • +'+points+' standing'+(distAir>=20?' +$40':'')
      :quality==='rough'?' • rough landing, no points':''));
  }
  syncRider(c);return;
 }
 const max=fast?BIKE.boostSpeed:BIKE.topSpeed;
 c.speed+=(sy*(sy<0?BIKE.reverseAccel:BIKE.accel)-
  c.speed*(Math.abs(sy)<.05?BIKE.coastDrag:BIKE.drag))*dt;
 if(braking)c.speed*=Math.exp(-BIKE.brakeRate*dt);
 c.speed=clamp(c.speed,BIKE.reverseSpeed,max);
 if(Math.abs(c.speed)>.25)c.yaw-=sx*bikeTurnRate(c.speed)*dt*Math.sign(c.speed);
 const impact=vehicleStep(c,Math.sin(c.yaw)*c.speed*dt,Math.cos(c.yaw)*c.speed*dt,c.yaw);
 if(impact){
  const speed=Math.abs(c.speed);
  const throwAt=impact==='wall'?BIKE.throwSpeed:BIKE.throwVehicleSpeed;
  if(speed>=throwAt){
   if(impact!=='wall'&&(phase==='meet'||phase==='heat'))addHeat('Collision reported');
   impactCount++;lastImpact=impact==='wall'?'wall':'vehicle';impactCooldown=2;
   throwRider(c,impact==='wall'?'Hit hard — thrown off the bike'
     :'Clipped a vehicle — thrown off');
   return;
  }
  c.speed*=.1;
  if(speed>3&&impactCooldown<=0){impactCount++;
   lastImpact=impact==='wall'?'wall':'vehicle';impactCooldown=2;
   notify(impact==='wall'?'Watch the curb':'Bumper tap');}
 }
 if(c.speed>6)for(const r of RAMPS)
  if(rampHit(r,c.g.position.x,c.g.position.z,c.yaw,c.speed)){
   c.air={vy:launchVy(c.speed),t:0,x:c.g.position.x,z:c.g.position.z,
    name:r.name,approach:[r.x-Math.sin(r.yaw)*(r.length/2+3),
     r.z-Math.cos(r.yaw)*(r.length/2+3),r.yaw]};
   c.g.position.y=floorAt(r.x,r.z)+r.height;
   ambience.cue('jump');break;
  }
 c.lean+=(bikeLean(sx,c.speed)-c.lean)*Math.min(1,dt*7);
 const pitchTarget=bikeWheelie(fast,sy,c.speed)+(braking&&c.speed>4?.07:0);
 c.pitch+=(pitchTarget-c.pitch)*Math.min(1,dt*5);
 syncRider(c);
}

// --- High Water (0.14): swimming, boats, jet skis, harbor patrol ---
const playerOnWater=()=>!!vehicle?.boat||swimming;
function poseBoat(steer=0){
 const u=player.userData;
 u.form.position.y=-.12;u.chest.rotation.x=.1;u.chest.rotation.z=0;
 u.limbs.forEach(([arm,leg],i)=>{const side=i?1:-1;
  arm.rotation.set(-.82+steer*side*.12,0,side*.22);
  leg.rotation.set(-1.35,0,side*.16);u.knees[i].rotation.x=1.35;});
}
function poseSki(steer=0,duck=false){
 const u=player.userData;
 u.form.position.y=duck?-.3:-.02;
 u.chest.rotation.x=duck?.72:.22;u.chest.rotation.z=0;
 u.limbs.forEach(([arm,leg],i)=>{const side=i?1:-1;
  arm.rotation.set(-1.02+steer*side*.14,0,side*.3);
  leg.rotation.set(-1.18,0,side*.24);u.knees[i].rotation.x=1.45;});
}
function poseSwim(){
 const u=player.userData,t=gameTime*3.4;
 u.form.position.y=-.55;u.chest.rotation.x=.5;u.chest.rotation.z=0;
 u.limbs.forEach(([arm,leg],i)=>{
  arm.rotation.set(-1.5+Math.sin(t+i*Math.PI)*.85,0,(i?1:-1)*.35);
  leg.rotation.set(Math.sin(t*1.7+i*Math.PI)*.55,0,(i?1:-1)*.12);
  u.knees[i].rotation.x=.5+Math.max(0,Math.cos(t*1.7+i*Math.PI))*.6;});
}
function syncBoatRider(c){
 const p=c.g.position,off=c.kind==='boat'?[0,.3,-.15]:[0,.42,-.5];
 const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
 player.position.set(p.x+fx*off[2],p.y+off[1],p.z+fz*off[2]);
 player.rotation.y=c.yaw;
 if(c.kind==='boat')poseBoat(c.steer);
 else poseSki(c.steer,inCanalBridge(p.x,p.z));
}
function closestBoat(){
 let best=null,d=9;
 for(const c of boats){const v=dist(player.position,c.g.position);
  if(v<d){d=v;best=c;}}
 return best;
}
function boatBlock(c,x,z){
 for(const q of [...boats,patrolBoat]){
  if(q===c||(q===patrolBoat&&!q.active))continue;
  if(Math.hypot(q.g.position.x-x,q.g.position.z-z)>7.5)continue;
  if(overlapCar(x,z,c.yaw,q,c))return q;
 }
 return null;
}
// Axis-separated hull movement: slide along shores and docks instead
// of sticking. Returns 'land', the other craft, or null.
function boatStep(c,dx,dz){
 const p=c.g.position;
 const tryAt=(x,z)=>{
  if(!boatCanFloat(x,z,c.kind))return 'land';
  return boatBlock(c,x,z);
 };
 let hit=tryAt(p.x+dx,p.z+dz);
 if(!hit){p.x+=dx;p.z+=dz;return null;}
 if(!tryAt(p.x+dx,p.z)){p.x+=dx;return hit;}
 if(!tryAt(p.x,p.z+dz)){p.z+=dz;return hit;}
 return hit;
}
function throwFromSki(c,reason,impactSpeed){
 const dmg=hullDamage(impactSpeed);health-=dmg;
 c.speed=0;c.vx=0;c.vz=0;c.steer=0;
 const p=c.g.position,a=c.yaw;
 player.position.set(p.x+Math.sin(a)*2.2,WATER_LEVEL,p.z+Math.cos(a)*2.2);
 if(rawSolidAt(player.position.x,player.position.z))
  player.position.set(p.x-Math.sin(a)*2.2,WATER_LEVEL,p.z-Math.cos(a)*2.2);
 player.visible=true;player.rotation.y=a;resetRiderPose();vehicle=null;
 boatArt.splash(player.position.x,WATER_LEVEL+.1,player.position.z,22);
 ambience.cue('splash');
 notify(reason+' • -'+dmg+' health. Swim back to the jet ski.');
 hud(1);
}
function updateBoat(c,dt,sx,sy,fast){
 const braking=brake||keys.has('f')||keys.has(' ');
 c.steer=sx;
 const p=c.g.position;
 const shallow=shallowFactor(p.x,p.z);
 const next=stepCraft(c.kind,{yaw:c.yaw,vx:c.vx,vz:c.vz},
  {throttle:sy,steer:sx,boost:fast,brake:braking,shallow},dt);
 c.yaw=next.yaw;c.vx=next.vx;c.vz=next.vz;c.speed=next.speed;
 const impact=boatStep(c,c.vx*dt,c.vz*dt);
 if(impact){
  const speed=Math.abs(c.speed);
  if(c.kind==='jetski'&&speed>=CRAFT.jetski.throwSpeed){
   if(impact!=='land'&&(phase==='meet'||phase==='heat'))
    addHeat('Harbor collision reported');
   impactCount++;lastImpact='hull';impactCooldown=2;
   throwFromSki(c,impact==='land'?'Hit hard — thrown off the jet ski'
     :'Clipped a hull — thrown clear',speed);
   return;
  }
  c.vx*=-.16;c.vz*=-.16;c.speed*=-.16;
  if(speed>3&&impactCooldown<=0){
   impactCount++;lastImpact='hull';impactCooldown=2;
   if(speed>7){
    const dmg=hullDamage(speed);health-=dmg;
    ambience.cue('crash');
    notify('Hull impact • -'+dmg+' health');
    if(impact!=='land'&&(phase==='meet'||phase==='heat'))
     addHeat('Harbor collision reported');
   }else if(c.kind==='boat'&&p.x>145&&p.x<215&&p.z>-140&&p.z<-90)
    notify('Too tall for the canal bridge — motorboats stay outside. Jet skis fit under.');
   else notify(impact==='land'?'Shallows — reverse off gently':'Bumped a hull');
  }
  c.grounded=impact==='land'&&speed<2.6;
  if(c.grounded&&sy>.3&&hullWarn<=0){
   hullWarn=5;notify('Grounded on the sand — reverse (S) to push off, or step ashore.');
  }
 }else if(Math.abs(c.speed)>1)c.grounded=false;
 // Open sea: warn and push back, never a silent wall.
 if(outOfBounds(p.x,p.z)){
  const dx=30-p.x,dz=50-p.z,d=Math.hypot(dx,dz)||1;
  c.vx+=dx/d*7*dt;c.vz+=dz/d*7*dt;
  p.x=clamp(p.x,-485,545);p.z=clamp(p.z,-355,405);
  if(seaWarn<=0){seaWarn=7;
   notify('Open sea — the current pushes you back toward Sunline.');}
 }
 c.lean+=((c.kind==='jetski'?sx*clamp(Math.abs(c.speed)/16,0,1)*.34
   :sx*clamp(Math.abs(c.speed)/13,0,1)*.1)-c.lean)*Math.min(1,dt*4);
 syncBoatRider(c);
}
function launchPatrolBoat(){
 const p=pos();
 for(const r of [58,42,30]){
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
   if(boatCanFloat(x,z,'boat')){
    patrolBoat.g.position.set(x,WATER_LEVEL,z);
    patrolBoat.yaw=Math.atan2(p.x-x,p.z-z);
    patrolBoat.vx=patrolBoat.vz=patrolBoat.speed=0;
    patrolBoat.active=true;patrolBoat.g.visible=true;patrolBoat.bust=0;
    return;
   }
  }
 }
}
function updatePatrolBoat(dt){
 const wantedOnWater=wanted>0&&playerOnWater()&&
  (phase==='heat'||phase==='escape'||phase==='chapter4');
 if(wantedOnWater&&!patrolBoat.active)launchPatrolBoat();
 if(!wantedOnWater){
  if(patrolBoat.active){patrolBoat.active=false;patrolBoat.g.visible=false;}
  // Back ashore with heat on: land patrol takes over again.
  if(wanted>0&&(phase==='heat'||phase==='escape'||phase==='chapter4')&&!playerOnWater()&&
     !officers.some(o=>o.g.visible)){
   launchPatrol(0);
   if(wanted>=2)launchPatrol(1);
  }
  return;
 }
 officers.forEach(o=>o.g.visible=false);
 const c=patrolBoat,p=c.g.position,target=pos();
 const d=dist(p,target);
 const desired=Math.atan2(target.x-p.x,target.z-p.z);
 let steer=clamp(-angle(desired,c.yaw)*1.9,-1,1);
 // Steer around shores and docks instead of ramming them.
 const aheadX=p.x+Math.sin(c.yaw)*10,aheadZ=p.z+Math.cos(c.yaw)*10;
 if(!boatCanFloat(aheadX,aheadZ,'boat'))
  steer=boatCanFloat(p.x+Math.sin(c.yaw+.8)*10,p.z+Math.cos(c.yaw+.8)*10,'boat')?-.9:.9;
 const cap=vehicle?.kind==='jetski'?19.5:vehicle?.boat?15:6.5;
 const throttle=d<7&&Math.abs(vehicle?.speed||0)<3?.15:1;
 const next=stepCraft('boat',{yaw:c.yaw,vx:c.vx,vz:c.vz},
  {throttle,steer,boost:true,brake:d<6,shallow:shallowFactor(p.x,p.z)},dt);
 c.yaw=next.yaw;c.vx=next.vx;c.vz=next.vz;
 c.speed=clamp(next.speed,-3,cap);
 const scale=c.speed/(next.speed||1);
 if(Math.abs(next.speed)>cap){c.vx*=scale;c.vz*=scale;}
 boatStep(c,c.vx*dt,c.vz*dt);
 c.lean+=(steer*.1-c.lean)*Math.min(1,dt*4);
 if(d<6.5&&(!vehicle||Math.abs(vehicle.speed)<3)){
  c.bust+=dt;
  if(hullWarn<=0){hullWarn=4;
   notify('Harbor patrol alongside — break away or be boarded!');}
  if(c.bust>2.5){
   c.active=false;c.g.visible=false;
   resetRun('BOARDED BY HARBOR PATROL • Back at the marina.');
  }
 }else c.bust=Math.max(0,c.bust-dt*1.5);
}

// --- First Flight (0.15): prop plane, Sky Tour, lesson toasts ---
function posePilot(steer=0){
 const u=player.userData;
 u.form.position.y=.28;u.chest.rotation.x=.06;u.chest.rotation.z=0;
 u.limbs.forEach(([arm,leg],i)=>{const side=i?1:-1;
  arm.rotation.set(-.95+steer*side*.14,0,side*.18);
  leg.rotation.set(-1.3,0,side*.14);u.knees[i].rotation.x=1.25;});
}
function syncPilot(c){
 const p=c.g.position,fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
 player.position.set(p.x+fx*-.1,p.y+.02,p.z+fz*-.1);
 player.rotation.y=c.yaw;
 posePilot(c.steer);
}
function resetPlaneHome(){
 plane.g.position.set(PLANE_HOME[0],0,PLANE_HOME[1]);
 plane.yaw=PLANE_HOME[2];plane.speed=0;plane.vx=plane.vz=0;
 plane.pitch=0;plane.roll=0;plane.vy=0;plane.throttle=0;
 plane.airborne=false;plane.stalling=false;
 plane.g.rotation.set(0,plane.yaw,0);
}
function crashPlane(reason,speed,sink){
 const dmg=planeCrashDamage(speed,sink);
 health-=dmg;
 if(sideJob?.kind==='sky'){sideJob=null;if(planeSave.skyStreak){planeSave.skyStreak=0;save();}}
 resetPlaneHome();
 vehicle=null;player.visible=true;resetRiderPose();
 player.position.set(PLANE_HOME[0]+6,0,PLANE_HOME[1]+4);
 player.position.y=floorAt(player.position.x,player.position.z);
 player.rotation.y=yaw=PLANE_HOME[2];
 ambience.cue('crash');
 notify(reason+' • -'+dmg+' health. Kit tows the plane back to Sunline Field.');
 setPhase('meet');hud(1);
}
function ditchPlane(speed,sink){
 const dmg=Math.max(4,Math.round(planeCrashDamage(speed,sink)*.4));
 health-=dmg;
 const p=plane.g.position;
 if(sideJob?.kind==='sky'){sideJob=null;if(planeSave.skyStreak){planeSave.skyStreak=0;save();}}
 player.position.set(p.x+Math.sin(plane.yaw)*5,WATER_LEVEL,p.z+Math.cos(plane.yaw)*5);
 player.visible=true;player.rotation.y=yaw=plane.yaw;resetRiderPose();
 vehicle=null;
 boatArt.splash(player.position.x,WATER_LEVEL+.1,player.position.z,26);
 ambience.cue('splash');
 resetPlaneHome();
 notify('Ditched in the bay • -'+dmg+' health. Swim ashore — Kit will fish the plane out.');
 setPhase('meet');hud(1);
}
function queueLesson(lines){
 lessonQueue=lines.slice();lessonTimer=4.2;
}
function tickLesson(dt){
 if(!lessonQueue.length||toasts>0)return;
 lessonTimer-=dt;
 if(lessonTimer<=0){notify(lessonQueue.shift());lessonTimer=4.6;}
}
function enterPlane(){
 vehicle=plane;yaw=plane.yaw;
 player.visible=true;player.userData.shadow.visible=false;
 syncPilot(plane);ambience.cue('door');
 if(interiorSave.voucher&&!planeSave.lessonDone){
  planeSave.lessonDone=true;save();
  notify('Kit: “Voucher redeemed. Throttle up with R or hold THROTTLE+, steer with the stick.”');
  queueLesson([
   'Kit: “Roll down the runway, then pull back — S, stick down, or the NOSE ▲ button. Like a real stick.”',
   'Kit: “Bank left and right to turn. Slow means stall — nose drops, add throttle.”',
   'Kit: “Land gentle: throttle back with F, flare by pulling back (NOSE ▲), kiss the runway.”',
   'Kit: “Sky Tour rings are on the job buttons when you want paying work.”']);
 }else if(!interiorSave.voucher)
  notify('No lesson voucher — Kit shrugs: “She flies anyway. R/F throttle, pull back to climb, bank to turn.”');
 else
  notify('Sunline Field plane — R/F throttle, pull back (S / stick down) to climb, bank with A/D.');
 hud(1);
}
function updatePlane(c,dt,sx,sy,fast){
 const p=c.g.position;
 const braking=brake||keys.has(' ');
 const throttleDelta=(keys.has('r')||fast?1:0)-(keys.has('f')?1:0);
 const pitchInput=pitchInputFromControls(sy,pitchTouch.noseUp,pitchTouch.noseDown);
 c.steer=sx;
 const wasAirborne=c.airborne;
 const next=stepPlane(
  {yaw:c.yaw,pitch:c.pitch,roll:c.roll,speed:c.speed,vy:c.vy,
   throttle:c.throttle,airborne:c.airborne},
  {throttleDelta,pitchInput,rollInput:sx,brake:braking},dt);
 c.yaw=next.yaw;c.pitch=next.pitch;c.roll=next.roll;
 c.speed=next.speed;c.throttle=next.throttle;c.stalling=next.stalling;
 c.vy+=(next.vy-c.vy)*Math.min(1,dt*3.2);
 if(next.airborne&&!wasAirborne){
  c.airborne=true;c.vy=Math.max(c.vy,1.2);
  ambience.cue('jump');
  notify('Airborne — bank to turn, Sky Tour rings glow gold.');
 }
 if(c.stalling&&stallWarn<=0){stallWarn=4;
  notify('STALL — push forward (W), throttle up (R) to get speed back.');}
 const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
 if(c.airborne){
  const horiz=Math.cos(c.pitch)*c.speed;
  p.x+=fx*horiz*dt;p.z+=fz*horiz*dt;p.y+=c.vy*dt;
  // Ceiling and airspace: warn and push back, never a silent wall.
  if(p.y>PLANE.ceiling){
   p.y+=(PLANE.ceiling-p.y)*Math.min(1,dt*1.6);
   c.vy=Math.min(c.vy,0);
   if(ceilWarn<=0){ceilWarn=7;
    notify('Service ceiling — the little engine pushes you back down.');}
  }
  if(outOfAirspace(p.x,p.z)){
   const desired=Math.atan2(30-p.x,50-p.z);
   c.yaw+=angle(c.yaw,desired)*Math.min(1,dt*.55);
   p.x=clamp(p.x,-565,625);p.z=clamp(p.z,-435,485);
   if(skyWarn<=0){skyWarn=7;
    notify('Edge of Sunline airspace — banking you back toward the island.');}
  }
  // Buildings are solid from the side, too.
  const hitBuilding=obstacles.some(b=>p.x>b.x0&&p.x<b.x1&&
   p.z>b.z0&&p.z<b.z1&&p.y<b.height);
  if(hitBuilding){crashPlane('Flew into a building',c.speed,Math.max(0,-c.vy));return;}
  const overWater=waterAt(p.x,p.z);
  const groundY=overWater?WATER_LEVEL:floorAt(p.x,p.z);
  if(p.y<=groundY&&c.vy<=.5){
   const sink=Math.max(0,-c.vy);
   const prepared=!overWater&&
    ((p.x>=-320&&p.x<=-140&&p.z>=208&&p.z<=224)||onGrassStrip(p.x,p.z));
   const grade=landingGrade(sink,c.speed,c.roll,
    overWater?'water':prepared?'prepared':'rough');
   if(grade==='crash'){crashPlane('Crashed on landing',c.speed,sink);return;}
   if(grade==='ditch'){ditchPlane(c.speed,sink);return;}
   p.y=groundY;c.airborne=false;c.vy=0;
   if(grade==='hard'){
    health-=9;ambience.cue('crash');
    notify('Hard landing • -9 health. Flare later, throttle back sooner.');
   }else{
    ambience.cue('chime');
    notify(prepared?'Smooth touchdown. Kit approves.':'Down in one piece — rough field, gentle hands.');
    if(prepared)addStanding(4);
   }
   hud(1);
  }
 }else{
  // Ground roll / taxi: visible things stop you, seams never do.
  const nx=p.x+fx*c.speed*dt,nz=p.z+fz*c.speed*dt;
  if(waterAt(nx,nz)){
   if(c.speed>9){ditchPlane(c.speed,1);return;}
   c.speed=0;
   if(hullWarn<=0){hullWarn=5;notify('Water ahead — taxi back to the strip.');}
  }else if(!canMove(nx,nz,PLANE.radius)){
   if(c.speed>13){crashPlane('Ran into something solid',c.speed,0);return;}
   if(c.speed>3&&impactCooldown<=0){impactCooldown=2;notify('Watch the wingtips');}
   c.speed*=.08;
  }else{p.x=nx;p.z=nz;}
  p.y=floorAt(p.x,p.z);
  c.pitch+=(0-c.pitch)*Math.min(1,dt*4);
  c.roll+=(0-c.roll)*Math.min(1,dt*4);
 }
 syncPilot(c);
}
function startSky(){
 if(sideJobBlocked())return;
 if(!vehicle?.plane){notify('Sky Tour needs the plane — it waits on the Sunline Field apron.');return;}
 const p=pos(),distance=ringDistance(p);
 sideJob={kind:'sky',index:0,dist:distance,time:skySeconds(distance),
  started:gameTime};
 setPhase('sky');contact.visible=false;
 const r=SKY_RINGS[0];target.set(r.x,r.y,r.z);
 notify('Sky Tour · fly through '+SKY_RINGS.length+' rings, gold first: '+r.name+'.');
 hud(1);
}
function updateSky(dt){
 const j=sideJob;if(!j)return;
 j.time-=dt;
 if(j.time<=0){
  if(planeSave.skyStreak){planeSave.skyStreak=0;save();}
  endSideJob('Sky Tour timed out. Streak reset — the rings will wait.');
  return;
 }
 const r=SKY_RINGS[j.index],p=pos();
 if(Math.hypot(p.x-r.x,p.y-r.y,p.z-r.z)>=10.5)return;
 j.index++;ambience.cue('chime');
 if(j.index<SKY_RINGS.length){
  const next=SKY_RINGS[j.index];
  target.set(next.x,next.y,next.z);
  notify('Ring '+j.index+' of '+SKY_RINGS.length+' · next: '+next.name+
   ' · '+Math.ceil(j.time)+' s left');
  hud(1);return;
 }
 const bonus=rankFor(night.standing).bonus;
 const pay=skyPay(j.dist,j.time,planeSave.skyStreak,bonus);
 const elapsed=Math.round(gameTime-j.started);
 planeSave.skyStreak=Math.min(9,planeSave.skyStreak+1);
 if(pay>planeSave.bestSky)planeSave.bestSky=pay;
 const best=!planeSave.bestTime||elapsed<planeSave.bestTime;
 if(best)planeSave.bestTime=elapsed;
 cash+=pay;completed++;addStanding(18);save();
 endSideJob('SKY TOUR COMPLETE • +$'+pay+' · '+elapsed+' s'+
  (best?' · best time!':'')+' · streak ×'+planeSave.skyStreak+
  ' — land anywhere gentle.');
}


function interact(){if(!playing||servicesOpen||storyPanel.open||cutscene.active||interiorFade)return;if(currentInterior){interiorInteract();return;}if(chapterInteract())return;const doorDef=nearestDoor();if(doorDef&&!vehicle){enterInterior(doorDef);return;}if(canTalk()){openStory('talk');return;}const who=postStoryNear();if(who){const lines=postStoryLines(who,story.endings,chapter.endings.at(-1)||null);notify((who==='inez'?'Inez: ':'Sol: ')+lines[chatIndex[who]++%lines.length]);ambience.cue('chime');return;}
 if(vehicle){
  if(vehicle.air){notify('Wait for the landing!');return;}
  if(vehicle.plane){
   if(vehicle.airborne){notify('No stepping out mid-flight — land first.');return;}
   if(Math.abs(vehicle.speed)>3){notify('Slow down to step out.');return;}
   const pp=vehicle.g.position,a=vehicle.yaw;
   const opts=[a+Math.PI/2,a-Math.PI/2,a+Math.PI,a];
   const d=opts.find(t=>canMove(pp.x+Math.sin(t)*3.4,pp.z+Math.cos(t)*3.4,.4));
   if(d===undefined){notify('No room to step out');return;}
   player.position.set(pp.x+Math.sin(d)*3.4,0,pp.z+Math.cos(d)*3.4);
   player.position.y=floorAt(player.position.x,player.position.z);
   player.visible=true;player.rotation.y=a;vehicle=null;resetRiderPose();
   ambience.cue('door');notify('On foot — the plane waits where you left it.');
   return;
  }
  const p=vehicle.g.position,a=vehicle.yaw;
  if(vehicle.boat){
   if(Math.abs(vehicle.speed)>4){notify('Slow down to step off.');return;}
   const step=vehicle.kind==='boat'?3.1:2.1;
   const options=[a+Math.PI/2,a-Math.PI/2,a+Math.PI,a];
   const shore=options.find(t=>canMove(p.x+Math.sin(t)*step,p.z+Math.cos(t)*step,.4));
   const swim=options.find(t=>waterAt(p.x+Math.sin(t)*step,p.z+Math.cos(t)*step));
   const d=shore!==undefined?shore:swim;
   if(d===undefined){notify('No room to step off');return;}
   player.position.set(p.x+Math.sin(d)*step,0,p.z+Math.cos(d)*step);
   player.position.y=shore!==undefined?floorAt(player.position.x,player.position.z):WATER_LEVEL;
   player.visible=true;player.rotation.y=a;vehicle=null;resetRiderPose();
   ambience.cue(shore!==undefined?'door':'splash');
   if(shore===undefined)boatArt.splash(player.position.x,WATER_LEVEL+.1,player.position.z,12);
   notify(shore!==undefined?'Ashore':'In the water — swim to shore or a dock');
   return;
  }
  const wasBike=vehicle.bike,step=wasBike?1.5:2;
  const options=[a+Math.PI/2,a-Math.PI/2,a+Math.PI];
  const d=options.find(t=>canMove(p.x+Math.sin(t)*step,p.z+Math.cos(t)*step,.4));
  if(d===undefined){notify('No room to exit');return;}
  player.position.set(p.x+Math.sin(d)*step,0,p.z+Math.cos(d)*step);
  player.position.y=floorAt(player.position.x,player.position.z);
  player.visible=true;player.rotation.y=a;vehicle=null;
  if(wasBike)resetRiderPose();
  ambience.cue('door');notify(wasBike?'Off the bike':'On foot');return;
 }
 if(phase==='meet'&&dist(player.position,meet)<5.5){contact.visible=false;setPhase('delivery');notify('Courier job accepted. Reach the downtown marker.');return;}
 const c=closestCar(),craft=closestBoat();
 const planeNear=dist(player.position,plane.g.position)<7.5&&
  (!c||dist(player.position,plane.g.position)<=dist(player.position,c.g.position))&&
  (!craft||dist(player.position,plane.g.position)<=dist(player.position,craft.g.position));
 if(planeNear){enterPlane();return;}
 if(craft&&(!c||dist(player.position,craft.g.position)<=dist(player.position,c.g.position))){
  vehicle=craft;craft.grounded=false;yaw=craft.yaw;
  player.visible=true;player.userData.shadow.visible=false;
  syncBoatRider(craft);ambience.cue('door');
  notify(craft.kind==='boat'
   ?'Motorboat — stick to steer, RUN boosts, BRAKE slows. Harbor Run is on the job buttons.'
   :'Jet ski — throttle to turn, lean into corners, and duck under the canal bridge.');
  return;
 }
 if(c){let civilian=c.ai;vehicle=c;if(!c.bike){c.vx=Math.sin(c.yaw)*c.speed;c.vz=Math.cos(c.yaw)*c.speed;}c.ai=false;c.owned=true;c.turnLeft=0;c.stopReason='';yaw=c.yaw;ambience.cue('door');if(c.bike){player.visible=true;player.userData.shadow.visible=false;const wasFallen=c.fallen;c.fallen=false;syncRider(c);notify(wasFallen?'Bike picked up. Easy on the throttle.':'Two wheels — lean into turns, RUN boosts, ramps launch.');}else{player.visible=false;camShake=Math.max(camShake,.12);if(civilian)addHeat('Traffic car taken');else notify('Drive with the left stick. RUN boosts, BRAKE/Space drifts, X horn, Q radio.');}return;}
 notify(swimming?'Swim to a dock, beach or boat.':'Move closer to a parked car, bike, boat, plane or contact.');
}
// --- Open Doors (0.12): enterable interiors ---
function nearestDoor(){
  if(vehicle)return null;
  let best=null,bd=3.4;
  for(const def of INTERIORS){
    const [sx,sz]=standPoint(def);
    const d=Math.hypot(player.position.x-sx,player.position.z-sz);
    if(d<bd){bd=d;best=def;}
  }
  return best;
}
function fadeTransition(mid){
  interiorFade=true;clearControls();
  const fade=$('fade');
  fade.classList.add('on');
  setTimeout(()=>{
    mid();redraw=true;hud(1);
    fade.classList.remove('on');
    setTimeout(()=>{interiorFade=false;},260);
  },240);
}
function enterInterior(def){
  if(phase!=='meet'){notify('Finish the job first — doors wait for free roam.');return;}
  if(def.gated==='home'&&!homeOwned){
    notify('Locked. Buy the Northline Safehouse in City Services ($300) to unlock it.');
    ambience.cue('thud');return;
  }
  ambience.cue('door');
  fadeTransition(()=>{
    currentInterior=def;
    const [sx,sz]=spawnPoint(def);
    player.position.set(sx,0,sz);
    player.rotation.y=yaw=Math.PI;pitch=.22;
    camPos.set(sx,3.1,sz+3.8);
    if(!interiorSave.visited.includes(def.id)){
      interiorSave.visited.push(def.id);
      addStanding(5);save();
      notify(def.name+' · first visit +5 standing · talk to '+def.npc.name);
    }else notify(def.name+' · '+def.npc.name+' is in');
  });
}
function exitInterior(){
  const def=currentInterior;
  ambience.cue('door');
  fadeTransition(()=>{
    currentInterior=null;
    const [sx,sz]=standPoint(def);
    player.position.set(sx,floorAt(sx,sz),sz);
    player.rotation.y=yaw=Math.atan2(def.out[0],def.out[1]);
    camPos.set(sx-def.out[0]*6.4,4.2,sz-def.out[1]*6.4);
    notify(def.name+' · back on the street');
  });
}
function interiorActionSpot(){
  if(!currentInterior)return null;
  let best=null,bd=2.4;
  for(const action of currentInterior.actions){
    const [ax,az]=localToWorld(currentInterior,action.at);
    const d=Math.hypot(player.position.x-ax,player.position.z-az);
    if(d<bd){bd=d;best=action;}
  }
  return best;
}
function interiorInteract(){
  const def=currentInterior;
  const [ex,ez]=exitPoint(def);
  if(Math.hypot(player.position.x-ex,player.position.z-ez)<2.3){exitInterior();return;}
  const action=interiorActionSpot();
  if(action){doInteriorAction(def,action);return;}
  const [nx,nz]=npcPoint(def);
  if(Math.hypot(player.position.x-nx,player.position.z-nz)<3.6){
    const lines=def.npc.lines;
    const i=interiorChat[def.id]=(interiorChat[def.id]||0)+1;
    notify(def.npc.name+': '+lines[(i-1)%lines.length]);
    ambience.cue('chime');
    return;
  }
  notify('Talk to '+def.npc.name+', use the counter, or head for the exit door.');
}
function doInteriorAction(def,action){
  if(action.id==='hints'){
    const left=POSTCARDS.filter(c=>!night.postcards.includes(c.id));
    if(!left.length){notify('Board says: every postcard found. The island is fully mailed.');return;}
    left.sort((a,b)=>Math.hypot(a.x-def.door[0],a.z-def.door[1])-
      Math.hypot(b.x-def.door[0],b.z-def.door[1]));
    notify('✉ '+night.postcards.length+'/'+POSTCARDS.length+' found · nearest unfound: near '+left[0].place);
    ambience.cue('chime');
    return;
  }
  const result=applyPurchase({cash,snacks,health,
    radio:interiorSave.radio,voucher:interiorSave.voucher},action.id);
  if(!result.ok){notify(result.message);ambience.cue('thud');return;}
  cash=result.state.cash;snacks=result.state.snacks;health=result.state.health;
  interiorSave.radio=result.state.radio;interiorSave.voucher=result.state.voucher;
  if(action.id==='rest')gameTime+=300; // four hours of island time
  save();
  ambience.cue('chime');
  notify(result.message);
  hud(1);
}
function startCircuit(){if(!playing||phase!=='meet')return;if(vehicle?.plane){notify('The street circuit is a road race — Sky Tour is the air course.');return;}if(vehicle?.boat){notify('The street circuit is a road race — Harbor Run is the water course.');return;}if(!vehicle){notify('Enter a parked car or bike to start the street circuit.');return;}raceIndex=0;raceTime=90;setPhase('circuit');target.copy(raceRoute[0]);contact.visible=false;notify('Street Circuit • five checkpoints, 90 seconds.'+(vehicle.bike?' Two wheels, same clock.':''));}
function strike(){if(!playing||servicesOpen||storyPanel.open||vehicle||swimming||cooldown>0||cutscene.active||currentInterior)return;cooldown=.55;hit=1;let struck=false;for(const e of enemies){if(e.g.visible&&e.hp>0&&dist(e.g.position,player.position)<2.5){e.hp--;struck=true;if(e.hp===0){e.g.visible=false;notify('Opponent down');}break;}}if(!struck)notify('Empty swing');}
function resetRun(reason){currentInterior=null;swimming=false;if(vehicle){vehicle.g.position.set(vehicle.home[0],vehicle.boat?WATER_LEVEL:vehicle.plane?0:.06,vehicle.home[1]);vehicle.speed=0;vehicle.vx=vehicle.vz=0;vehicle.yaw=vehicle.home[2];vehicle.g.rotation.set(0,vehicle.yaw,vehicle.bike?.12:0);if(vehicle.bike){vehicle.fallen=false;vehicle.air=null;vehicle.lean=.12;vehicle.pitch=0;}if(vehicle.boat){vehicle.lean=0;vehicle.pitch=0;vehicle.grounded=false;}if(vehicle.plane){vehicle.pitch=0;vehicle.roll=0;vehicle.vy=0;vehicle.throttle=0;vehicle.airborne=false;}vehicle=null;resetRiderPose();}player.visible=true;if(homeActive)goHome();else {player.position.set(0,0,-107);yaw=0;}health=100;setPhase('meet');notify(reason);}
function updateMission(dt){let p=pos();tickLesson(dt);updatePostcards();streetLife(dt);if(pendingToast){pendingTimer-=dt;if(pendingTimer<=0&&toasts<=0){notify(pendingToast);pendingToast='';}}if(phase==='taxi'||phase==='rush'){updateSideJob(dt);return;}if(phase==='harbor'){updateHarbor(dt);return;}if(phase==='sky'){updateSky(dt);return;}if(phase==='story'){tickStory(dt);return;}if(phase==='chapter4'){tickChapter(dt);return;}if(phase==='delivery'&&dist(p,drop)<5){setPhase('escape');notify('Delivery made! Lose the patrol at the safehouse.');}
 if(phase==='escape'&&vehicle?.plane&&vehicle.airborne){escape=0;}
 else if(phase==='escape'){let nearest=Math.min(...officers.filter(c=>c.g.visible).map(c=>dist(c.g.position,p)),patrolBoat.active?dist(patrolBoat.g.position,p):Infinity);if(dist(p,safe)<7){escape+=dt;if(escape>2.5){complete();}}else escape=0;if(nearest<4.3){lastDamage+=dt;if(lastDamage>1){lastDamage=0;health-=8;}}}
 if(phase==='heat'&&vehicle?.plane&&vehicle.airborne){heatClear=0;escape=0;}
 else if(phase==='heat'){let visible=officers.filter(c=>c.g.visible),nearest=Math.min(...visible.map(c=>dist(c.g.position,p)),patrolBoat.active?dist(patrolBoat.g.position,p):Infinity);
  let hidden=playerOnWater()?nearest>58
   :nearest>24&&visible.every(c=>dist(c.g.position,p)>36||!openSegment(c.g.position,p,.4));
  heatClear=hidden?heatClear+dt:0;if(dist(p,safe)<7)escape+=dt;else escape=0;
  if(heatClear>=8||escape>=3){setPhase('meet');notify('WANTED LEVEL CLEARED');}
  else if(nearest<4){lastDamage+=dt;if(lastDamage>1.2){lastDamage=0;health-=6;}}
 }
 if(phase==='circuit'){raceTime-=dt;if(raceTime<=0){setPhase('meet');notify('Circuit time expired. Try again.');}else if(vehicle&&dist(p,target)<5.5){raceIndex++;if(raceIndex===raceRoute.length){cash+=400;completed++;addStanding(30);save();setPhase('meet');notify('CIRCUIT COMPLETE • +$400');}else {target.copy(raceRoute[raceIndex]);notify('Checkpoint '+raceIndex+' / '+raceRoute.length);}}}
 if(phase==='brawl'&&enemies.every(e=>!e.g.visible)){cash+=100;completed++;addStanding(20);save();setPhase('meet');notify('Boardwalk cleared • +$100');}
}
function startBrawl(){if(!playing||phase!=='meet')return;contact.visible=false;setPhase('brawl');enemies.forEach((e,i)=>{e.g.position.set(68+i*2,0,-29-i*1.8);e.hp=3;e.g.visible=true;});notify('Brawler challenge: reach downtown and defeat three opponents.');}

// --- Night Shift (0.9): postcards, taxi fares, delivery rush, standing ---
let pendingToast='',pendingTimer=0;
function addStanding(points){
  const before=rankFor(night.standing);
  night.standing+=points;
  const after=rankFor(night.standing);
  if(after.index>before.index){
    pendingToast='CITY STANDING • '+after.name+(after.bonus?' · +'+Math.round(after.bonus*100)+'% job pay':'');
    pendingTimer=3.6;
    ambience.cue('chime');
  }
  save();
}
const cardMat=new T.MeshBasicMaterial({color:0xffe9b8,toneMapped:false,side:T.DoubleSide});
const cardEdge=new T.MeshBasicMaterial({color:0xf46c4c,toneMapped:false});
const cardMarkers=POSTCARDS.map((card,i)=>{
  const g=new T.Group();
  const face=new T.Mesh(new T.BoxGeometry(.62,.42,.03),cardMat);
  const stamp=new T.Mesh(new T.BoxGeometry(.16,.16,.04),cardEdge);
  stamp.position.set(.19,.1,0);
  const glow=new T.Mesh(new T.OctahedronGeometry(.13),cardEdge);
  glow.position.y=.48;
  g.add(face,stamp,glow);
  const y=floorAt(card.x,card.z)+1.15;
  g.position.set(card.x,y,card.z);
  g.visible=!night.postcards.includes(card.id);
  scene.add(g);
  return {id:card.id,mesh:g,y,phase:i*1.37};
});
function updatePostcards(){
  if(vehicle||phase==='story'||phase==='chapter4')return;
  for(const card of POSTCARDS){
    if(night.postcards.includes(card.id))continue;
    if(dist(player.position,card)<1.7){
      night.postcards.push(card.id);
      cash+=25;addStanding(10);save();
      ambience.cue('chime');
      notify('✉ POSTCARD '+night.postcards.length+'/'+POSTCARDS.length+' · '+card.place+' +$25 — '+card.line);
      hud(1);
      return;
    }
  }
}
const fareSpots=[
  ...landmarks.map(l=>({name:l.name,position:l.position})),
  {name:'Bayview Marina',position:new T.Vector3(0,0,-104)},
  {name:'the east avenue',position:new T.Vector3(72,0,-66)},
  {name:'Northline corner',position:new T.Vector3(-66,0,36)},
  {name:'Sunspire east',position:new T.Vector3(42,0,72)},
  {name:'Palm Quarter',position:new T.Vector3(-36,0,-30)},
  {name:'the harbor road',position:new T.Vector3(102,0,36)},
  {name:'Eastport Main Street',position:new T.Vector3(288,0,-54)},
  {name:'the farm road',position:new T.Vector3(180,0,144)},
  {name:'Sunline Field',position:new T.Vector3(-180,0,196)},
  {name:'the south highway',position:new T.Vector3(60,0,180)},
];
let sideJob=null;
function sideJobBlocked(){
  if(!playing)return true;
  if(currentInterior){notify('Step outside first — jobs start on the street.');return true;}
  if(phase==='story'||phase==='chapter4'){notify('Story first — finish the chapter beat, then take side jobs.');return true;}
  if(phase!=='meet'){notify('Finish the current job first.');return true;}
  return false;
}
function pickSpots(minGap){
  const p=pos();
  const from=fareSpots.filter(s=>dist(p,s.position)>30);
  const a=from[Math.floor(Math.random()*from.length)]||fareSpots[0];
  const to=fareSpots.filter(s=>s!==a&&dist(a.position,s.position)>minGap);
  const b=to[Math.floor(Math.random()*to.length)]||fareSpots[1];
  return [a,b];
}
function startTaxi(){
  if(sideJobBlocked())return;
  if(!vehicle||vehicle.bike||vehicle.boat||vehicle.plane){notify('Passengers need a car — taxi fares do not run on '+(vehicle?.plane?'a plane. Sky Tour is the air job.':vehicle?.boat?'a boat. Harbor Run is the water job.':'a bike.'));return;}
  const [from,to]=pickSpots(55);
  sideJob={kind:'taxi',stage:'pickup',from:from.position,to:to.position,
    fromName:from.name,toName:to.name,time:fareSeconds(dist(pos(),from.position)),
    passenger:PASSENGERS[Math.floor(Math.random()*PASSENGERS.length)],hinted:false};
  setPhase('taxi');contact.visible=false;target.copy(from.position);
  notify('Taxi fare · pick up '+sideJob.passenger.name+' at '+from.name+'.');
  hud(1);
}
function startRush(){
  if(sideJobBlocked())return;
  if(vehicle?.boat){notify('Parcels travel by road — Harbor Run is the water job.');return;}
  if(vehicle?.plane){notify('Parcels travel by road — Sky Tour is the air job.');return;}
  const [from,to]=pickSpots(60);
  sideJob={kind:'rush',stage:'pickup',from:from.position,to:to.position,
    fromName:from.name,toName:to.name,time:deliverySeconds(dist(pos(),from.position)),hinted:false};
  setPhase('rush');contact.visible=false;target.copy(from.position);
  notify('Delivery Rush · parcel waiting at '+from.name+'.'+(vehicle?.bike?' Two wheels, fast parcel.':''));
  hud(1);
}
function startHarbor(){
  if(sideJobBlocked())return;
  if(vehicle?.plane){notify('Harbor Run is on the water — Sky Tour is the air job.');return;}
  if(!vehicle?.boat){notify('Harbor Run needs a boat or jet ski — they are moored at the marinas and docks.');return;}
  const p=pos();
  const course=[...HARBOR_COURSES].sort((a,b)=>
    Math.hypot(a.buoys[0][0]-p.x,a.buoys[0][1]-p.z)-
    Math.hypot(b.buoys[0][0]-p.x,b.buoys[0][1]-p.z))[0];
  const buoys=courseBuoys(course,vehicle.kind);
  const distTotal=courseDistance(buoys,p);
  sideJob={kind:'harbor',course:course.name,buoys,index:0,dist:distTotal,
    time:harborSeconds(distTotal)};
  setPhase('harbor');contact.visible=false;
  target.set(buoys[0].x,0,buoys[0].z);
  notify('Harbor Run · '+course.name+' — round '+buoys.length+
    ' buoys before the clock. Follow the gold marker.');
  hud(1);
}
function updateHarbor(dt){
  const j=sideJob;if(!j)return;
  j.time-=dt;
  if(j.time<=0){
    if(boatSave.harborStreak){boatSave.harborStreak=0;save();}
    endSideJob('Harbor Run timed out. Streak reset — the buoys will wait.');
    return;
  }
  const buoy=j.buoys[j.index];
  if(dist(pos(),buoy)>=7.5)return;
  j.index++;
  ambience.cue('chime');
  if(j.index<j.buoys.length){
    const next=j.buoys[j.index];
    target.set(next.x,0,next.z);
    notify('Buoy '+j.index+' of '+j.buoys.length+' · '+
      Math.ceil(j.time)+' s left');
    hud(1);return;
  }
  const bonus=rankFor(night.standing).bonus;
  const pay=harborPay(j.dist,j.time,boatSave.harborStreak,bonus);
  boatSave.harborStreak=Math.min(9,boatSave.harborStreak+1);
  if(pay>boatSave.bestHarbor)boatSave.bestHarbor=pay;
  cash+=pay;completed++;addStanding(14);save();
  endSideJob('HARBOR RUN COMPLETE • '+j.course+' +$'+pay+
    ' · streak ×'+boatSave.harborStreak);
}
function endSideJob(message){
  sideJob=null;setPhase('meet');notify(message);hud(1);
}
function updateSideJob(dt){
  const j=sideJob;if(!j)return;
  j.time-=dt;
  const p=pos(),goal=j.stage==='pickup'?j.from:j.to,d=dist(p,goal);
  if(j.time<=0){
    if(j.kind==='rush'&&night.streak){night.streak=0;save();}
    endSideJob(j.kind==='taxi'
      ? j.passenger.name+' gave up waiting and walked. No fare.'
      : 'Parcel went cold. Streak reset — grab another when ready.');
    return;
  }
  if(j.kind==='taxi'){
    if(d<6.5&&vehicle&&Math.abs(vehicle.speed)>2.6&&!j.hinted){
      j.hinted=true;notify('Stop beside the marker to '+(j.stage==='pickup'?'pick up':'drop off')+'.');
    }
    if(!(vehicle&&!vehicle.bike&&d<6.5&&Math.abs(vehicle.speed)<=2.6))return;
  }else if(d>=4.6)return;
  const bonus=rankFor(night.standing).bonus+(interiorSave.radio?.10:0);
  if(j.stage==='pickup'){
    j.stage='dropoff';j.hinted=false;
    j.time=j.kind==='taxi'?fareSeconds(dist(j.from,j.to)):deliverySeconds(dist(j.from,j.to));
    target.copy(j.to);
    ambience.cue('door');
    notify(j.kind==='taxi'
      ? j.passenger.name+': '+j.passenger.pickup+' → '+j.toName
      : 'Parcel aboard · deliver to '+j.toName+' — fast finish pays a bonus.');
    hud(1);return;
  }
  const trip=dist(j.from,j.to);
  if(j.kind==='taxi'){
    const pay=farePay(trip,j.time,bonus);
    cash+=pay;completed++;addStanding(12);save();
    ambience.cue('chime');
    endSideJob(j.passenger.name+': '+j.passenger.dropoff+' Fare +$'+pay);
  }else{
    const pay=deliveryPay(trip,j.time,night.streak,bonus);
    night.streak=Math.min(9,night.streak+1);
    cash+=pay;completed++;addStanding(12);save();
    ambience.cue('chime');
    endSideJob('DELIVERY RUSH COMPLETE • +$'+pay+' · streak ×'+night.streak);
  }
}
let ambientTimer=16,ambientIndex=0;
function streetLife(dt){
  if(phase!=='meet'||exploreMode||serviceTarget||toasts>0)return;
  ambientTimer-=dt;
  if(ambientTimer>0)return;
  ambientTimer=25+Math.random()*20;
  const near=pedestrians.some(npc=>dist(npc.g.position,pos())<9);
  if(near)notify(STREET_LINES[ambientIndex++%STREET_LINES.length]);
}
const chatIndex={inez:0,sol:0};
function postStoryNear(){
  if(story.checkpoint!=='complete'||vehicle||phase!=='meet')return null;
  if(dist(player.position,{x:-25.8,z:-131.8})<4.3)return 'inez';
  if(dist(player.position,{x:-53.1,z:-64.2})<4.3)return 'sol';
  if(dist(player.position,{x:54.9,z:43.9})<4.3)return 'sol';
  return null;
}

window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(cutscene.active){
    if([' ','e','enter'].includes(k)){e.preventDefault();if(!e.repeat)cutscene.advance();}
    else if(k==='escape'&&!e.repeat)cutscene.skip();
    return;
  }
  if(graphics.open)return;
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
  if(k==='f'&&!vehicle?.plane)strike();
  if(k==='b')startBrawl();
  if(k==='r')startCircuit();
  if(k==='g')toggleExplore();
  if(k==='m')openServices();
  if(k==='h')useSnack();
  if(k==='j')openStory();
  if(k==='t')startTaxi();
  if(k==='p')startRush();
  if(k==='y')startHarbor();
  if(k==='k')startSky();
  if(k==='x')honk();
  if(k==='q')cycleRadio();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',clearControls);
function suspend(){
  if(cutscene.active)cutscene.skip();
  clearControls();
  if(playing && !storyPanel.open && !servicesOpen)toggle();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend();
  else {clearControls();redraw=true;last=performance.now();}
});
window.addEventListener('pagehide',suspend);
document.addEventListener('freeze',suspend);
window.addEventListener('pageshow',()=>{redraw=true;last=performance.now();});
let joystick=$('joystick'),knob=$('knob');
function stickMove(e){let r=joystick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.34,n=Math.max(1,Math.hypot(dx,dy)/limit);stick.x=dx/n/limit;stick.y=-dy/n/limit;knob.style.transform='translate('+dx/n+'px,'+dy/n+'px)';}
joystick.addEventListener('pointerdown',e=>{if(stick.id!==null)return;stick.id=e.pointerId;joystick.setPointerCapture(e.pointerId);stickMove(e);});joystick.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)stickMove(e);});
function endStick(e){if(e.pointerId===stick.id){stick={x:0,y:0,id:null};knob.style.transform='';}}joystick.addEventListener('pointerup',endStick);joystick.addEventListener('pointercancel',endStick);joystick.addEventListener('lostpointercapture',endStick);
renderer.domElement.addEventListener('pointerdown',e=>{if(!playing||look.id!==null)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(look.id===e.pointerId){yaw-= (e.clientX-look.x)*.006;pitch=clamp(pitch+(e.clientY-look.y)*.003,-.12,.6);look.x=e.clientX;look.y=e.clientY;}});
function endLook(e){if(look.id===e.pointerId)look.id=null;}renderer.domElement.addEventListener('pointerup',endLook);renderer.domElement.addEventListener('pointercancel',endLook);renderer.domElement.addEventListener('lostpointercapture',endLook);
$('interact').addEventListener('pointerdown',interact);$('attack').addEventListener('pointerdown',e=>{if(vehicle){brake=true;$('attack').setPointerCapture(e.pointerId);$('attack').classList.add('held');}else strike();});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])$('attack').addEventListener(evt,()=>{brake=false;$('attack').classList.remove('held');});
$('sprint').addEventListener('pointerdown',e=>{boost=true;$('sprint').setPointerCapture(e.pointerId);$('sprint').classList.add('held');});for(const evt of ['pointerup','pointercancel','lostpointercapture'])$('sprint').addEventListener(evt,()=>{boost=false;$('sprint').classList.remove('held');});
$('attack').addEventListener('dblclick',()=>{if(phase==='meet')startBrawl();});$('pause').addEventListener('click',toggle);$('services').addEventListener('click',openServices);$('service-close').addEventListener('click',closeServices);$('service-use').addEventListener('click',useSnack);$('snackQuick').addEventListener('click',useSnack);$('service-list').addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.track)trackService(b.dataset.track);else if(b.dataset.buy)buyService(b.dataset.buy);else if(b.dataset.home)toggleHomeSpawn();});$('jobsToggle').addEventListener('click',()=>{jobsOpen=!jobsOpen;hud(1);});
$('hornBtn').addEventListener('pointerdown',honk);
$('radioBtn').addEventListener('click',cycleRadio);
for(const id of ['challenge','circuit','explore','services','taxi','rush','harbor','sky'])
  $(id).addEventListener('click',()=>{jobsOpen=false;});
$('challenge').addEventListener('click',()=>{if(playing)startBrawl();});$('circuit').addEventListener('click',()=>{if(playing)startCircuit();});$('explore').addEventListener('click',toggleExplore);$('taxi').addEventListener('click',startTaxi);$('rush').addEventListener('click',startRush);$('harbor').addEventListener('click',startHarbor);$('sky').addEventListener('click',startSky);
for(const [id,key] of [['pitchNoseDown','noseDown'],['pitchNoseUp','noseUp']]){
 const el=$(id);
 el.addEventListener('pointerdown',e=>{pitchTouch[key]=true;el.setPointerCapture(e.pointerId);el.classList.add('held');});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])
  el.addEventListener(evt,()=>{pitchTouch[key]=false;el.classList.remove('held');});
}
function toggle(){if(contextLost)return;ambience.start();clearControls();if(storyPanel.open){dismissStory();return;}if(servicesOpen){closeServices();return;}$('game').classList.toggle('menu-open',playing);if(playing){playing=false;$('overlay').classList.remove('hidden');$('start').innerHTML='RESUME <span>→</span>';}else{playing=true;$('overlay').classList.add('hidden');if(!started){started=true;notify(story.checkpoint==='marina'?'Open Story or follow the gold marker.':'Continue Third Bell in your journal.');}}}
$('start').addEventListener('click',toggle);
const soundButtons=[...document.querySelectorAll('[data-sound]')];
function paintSound(){for(const b of soundButtons)b.setAttribute('aria-pressed',String((b.dataset.sound==='on')!==ambience.muted));}
for(const b of soundButtons)b.addEventListener('click',()=>{ambience.start();ambience.setMuted(b.dataset.sound==='off');paintSound();});
paintSound();
const ctx=$('minimap').getContext('2d');
function map(){
  if(currentInterior){
    const size=180,[ox,oz]=roomOrigin(currentInterior);
    ctx.clearRect(0,0,size,size);
    ctx.fillStyle='#19292f';ctx.fillRect(0,0,size,size);
    const rx=25,ry=45,rw=130,rh=90;
    ctx.fillStyle='#3d2f28';ctx.fillRect(rx,ry,rw,rh);
    ctx.strokeStyle='#f0bb84';ctx.lineWidth=3;ctx.strokeRect(rx,ry,rw,rh);
    const px=x=>rx+(x-ox+8)/16*rw, pz=z=>ry+(z-oz+5.5)/11*rh;
    ctx.fillStyle='#ffce72';ctx.fillRect(px(ox)-5,ry+rh-4,10,5);
    const [nx,nz]=npcPoint(currentInterior);
    ctx.fillStyle='#58e1db';ctx.beginPath();ctx.arc(px(nx),pz(nz),4.5,0,7);ctx.fill();
    const p=pos();
    ctx.save();ctx.translate(px(p.x),pz(p.z));ctx.rotate(-yaw+Math.PI);
    ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,4);ctx.lineTo(-4,4);
    ctx.closePath();ctx.fill();ctx.restore();
    ctx.fillStyle='#dfe9ec';ctx.font='bold 10px system-ui';
    ctx.fillText(currentInterior.short,rx,ry-8);
    return;
  }
  // Player-centred island map: 340 m across, objective pinned to the edge.
  const size=180,span=340,r=size/span,p=pos();
  const X=x=>90+(x-p.x)*r, Z=z=>90+(z-p.z)*r;
  ctx.clearRect(0,0,size,size);
  // Heading-up map (Harbor Heat): the world rotates under a fixed
  // player arrow, GTA-style. Clip to the dial first.
  ctx.save();
  ctx.beginPath();ctx.arc(90,90,89,0,7);ctx.clip();
  ctx.fillStyle='#2c6b7d';ctx.fillRect(0,0,size,size);
  ctx.translate(90,90);ctx.rotate(yaw+Math.PI);ctx.translate(-90,-90);
  ctx.fillStyle='#5d7a5e';
  for(const [x0,z0,x1,z1] of LAND)ctx.fillRect(X(x0),Z(z0),(x1-x0)*r,(z1-z0)*r);
  ctx.fillStyle='#e5c3a0';ctx.fillRect(X(-122),Z(-132),512*r,15*r);
  ctx.fillStyle='#2c6b7d';ctx.fillRect(X(170),Z(-132),20*r,72*r); // canal
  ctx.strokeStyle='#8b98a0';ctx.lineCap='round';
  for(const q of grid){ctx.lineWidth=8*r;ctx.beginPath();ctx.moveTo(X(q),Z(-122));ctx.lineTo(X(q),Z(122));ctx.stroke();
    ctx.beginPath();ctx.moveTo(X(-122),Z(q));ctx.lineTo(X(122),Z(q));ctx.stroke();}
  for(const [x1,z1,x2,z2,w] of ROADS){ctx.lineWidth=w*r;ctx.beginPath();ctx.moveTo(X(x1),Z(z1));ctx.lineTo(X(x2),Z(z2));ctx.stroke();}
  ctx.fillStyle='#454e55';ctx.fillRect(X(-320),Z(208),180*r,16*r);
  ctx.fillStyle='#b2aba0';
  for(const [x,z,w,d] of minimapBlocks)ctx.fillRect(X(x-w/2),Z(z-d/2),Math.max(1.6,w*r),Math.max(1.6,d*r));
  for(const l of landmarks){const [x,z,clamped]=mapProject(l.position.x,l.position.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.fillStyle=discovered.has(l.id)?'#94c7b0':'#47c4c5';
    ctx.beginPath();ctx.moveTo(x,z-3);ctx.lineTo(x+3,z);ctx.lineTo(x,z+3);ctx.lineTo(x-3,z);ctx.closePath();ctx.fill();}
  for(const service of services){const [x,z,clamped]=mapProject(service.position.x,service.position.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.fillStyle=service.id==='home'&&homeOwned?'#dab2f7':'#ad8be4';ctx.fillRect(x-2.7,z-2.7,5.4,5.4);}
  if(guide){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    for(const point of guide.line)ctx.lineTo(X(point.x),Z(point.z));
    ctx.lineWidth=5;ctx.strokeStyle='#102735';ctx.stroke();
    ctx.lineWidth=2.8;ctx.strokeStyle='#ff8c73';ctx.stroke();ctx.restore();}
  const v=visualTarget();
  const [vx,vz,vClamped]=mapProject(v.x,v.z,p.x,p.z,size,span);
  ctx.fillStyle=phase==='story'||phase==='chapter4'?'#ff826a':exploreMode&&phase==='meet'?'#58e1db':serviceTarget&&phase==='meet'?'#be92ef':'#ffce72';
  ctx.beginPath();ctx.arc(vx,vz,vClamped?5.5:4.5,0,7);ctx.fill();
  if(vClamped){ctx.strokeStyle='#102735';ctx.lineWidth=1.6;ctx.stroke();}
  for(const b of bikes){if(b===vehicle)continue;
    const [x,z,clamped]=mapProject(b.g.position.x,b.g.position.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.fillStyle='#ff9f43';ctx.beginPath();ctx.arc(x,z,2.6,0,7);ctx.fill();}
  for(const r of RAMPS){
    const [x,z,clamped]=mapProject(r.x,r.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.fillStyle='#f3ba54';ctx.beginPath();
    ctx.moveTo(x,z-4);ctx.lineTo(x+3.4,z+3);ctx.lineTo(x-3.4,z+3);
    ctx.closePath();ctx.fill();}
  for(const b of buoyMeshes){
    const [x,z,clamped]=mapProject(b.x,b.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.fillStyle='#e8641e';ctx.beginPath();ctx.arc(x,z,2.2,0,7);ctx.fill();}
  for(const b of boats){if(b===vehicle)continue;
    const [x,z,clamped]=mapProject(b.g.position.x,b.g.position.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.fillStyle='#37d5e8';ctx.beginPath();
    ctx.moveTo(x,z-3.6);ctx.lineTo(x+2.6,z+2.6);ctx.lineTo(x-2.6,z+2.6);
    ctx.closePath();ctx.fill();}
  if(vehicle?.plane)for(const r of SKY_RINGS){
    const [x,z,clamped]=mapProject(r.x,r.z,p.x,p.z,size,span);
    if(clamped)continue;
    ctx.strokeStyle='#ffca65';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.arc(x,z,4,0,7);ctx.stroke();}
  if(patrolBoat.active){const [x,z]=mapProject(patrolBoat.g.position.x,patrolBoat.g.position.z,p.x,p.z,size,span);
    ctx.fillStyle='#f75d69';ctx.fillRect(x-2.6,z-2.6,5.2,5.2);}
  for(const e of officers)if(e.g.visible){const [x,z]=mapProject(e.g.position.x,e.g.position.z,p.x,p.z,size,span);
    ctx.fillStyle='#f75d69';ctx.fillRect(x-2,z-2,4,4);}
  ctx.restore();
  // Player arrow always points up; N orbits to wherever north went.
  ctx.fillStyle='#fff';ctx.strokeStyle='#102735';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(90,82);ctx.lineTo(95,97);ctx.lineTo(85,97);ctx.closePath();
  ctx.fill();ctx.stroke();
  const na=yaw+Math.PI;
  ctx.fillStyle='#dfe9ec';ctx.font='bold 10px system-ui';
  ctx.fillText('N',86+Math.sin(na)*76,93-Math.cos(na)*76);
}
let hudTimer=0,lastCash=null,lastHealth=null;
function hud(dt){hudTimer-=dt;if(hudTimer>0)return;hudTimer=.10;let p=pos(),v=visualTarget(),d=Math.round(dist(p,v));let district=currentInterior?currentInterior.name.toUpperCase():districtAt(p.x,p.z);$('district').textContent=district+' • '+clockText(worldHour(graphics.time,gameTime));$('money').textContent='$'+cash.toLocaleString();
  if(lastCash!==null&&cash!==lastCash){
    const pop=document.createElement('div');pop.id='moneyPop';
    pop.textContent=(cash>lastCash?'+':'−')+'$'+Math.abs(cash-lastCash).toLocaleString();
    if(cash<lastCash)pop.className='neg';
    document.querySelector('.stats').appendChild(pop);
    setTimeout(()=>pop.remove(),1550);
  }
  lastCash=cash;
  $('wanted').innerHTML='<span class="on">'+'★'.repeat(wanted)+'</span><span class="off">'+'☆'.repeat(5-wanted)+'</span>';
  $('wanted').classList.toggle('hot',wanted>0);
  $('hp').style.width=clamp(health,0,100)+'%';
  $('hp').classList.toggle('low',health<35);
  if(lastHealth!==null&&health<lastHealth-0.5){
    const flash=$('damageFlash');
    flash.style.transition='none';flash.style.opacity=Math.min(.85,.3+(lastHealth-health)*.03);
    requestAnimationFrame(()=>{flash.style.transition='opacity .55s';flash.style.opacity='';});
    camShake=Math.max(camShake,.14);
  }
  lastHealth=health;
  $('damageFlash').classList.toggle('low',health<30&&health>0);$('mode').textContent=vehicle?.plane?'PLANE '+Math.round(Math.abs(vehicle.speed)*3.6)+' KM/H · ALT '+Math.max(0,Math.round(vehicle.g.position.y))+' M'+(vehicle.stalling?' · STALL':''):vehicle?.boat?(vehicle.kind==='boat'?'BOAT ':'JET SKI ')+knots(vehicle.speed)+' KN':vehicle?(vehicle.bike?'BIKE ':'')+Math.round(Math.abs(vehicle.speed)*3.6)+' KM/H':swimming?'SWIMMING':'ON FOOT';$('standing').textContent=rankFor(night.standing).name.toUpperCase()+' · ✉ '+night.postcards.length+'/'+POSTCARDS.length;let head=phase==='meet'?'FREE ROAM':phase==='delivery'?'COURIER RUN':phase==='escape'?'LOSE THE PATROL':phase==='heat'?'FREE ROAM PURSUIT':phase==='circuit'?'STREET CIRCUIT':'BOARDWALK BRAWL';let title=phase==='meet'?'Meet the courier at the marina':phase==='delivery'?'Deliver the package downtown':phase==='escape'?'Reach the safehouse and hold':phase==='heat'?'Escape the patrol or reach safehouse':phase==='circuit'?'Checkpoint '+(raceIndex+1)+' of '+raceRoute.length:'Defeat three opponents';let help=phase==='meet'?'Gold marker · '+d+' m':phase==='escape'?(d<7?'Stay here · '+Math.max(0,Math.ceil(2.5-escape))+'s':d+' m to safehouse'):phase==='heat'?(heatClear>0?'Evading · '+Math.max(0,Math.ceil(8-heatClear))+'s':'Safehouse · '+d+' m'):phase==='circuit'?Math.ceil(raceTime)+' s left · '+d+' m':d+' m to objective';if(phase==='meet'&&serviceTarget){head='CITY SERVICES';title=serviceTarget.name;help=d<7?'At location · open City Services':d+' m · Follow purple marker';}if(phase==='meet'&&exploreMode&&exploreTarget){head='CITY EXPLORER · '+discovered.size+'/'+landmarks.length;title=exploreTarget.name;help=d+' m · '+exploreTarget.desc;}
  if(sideJob&&(phase==='taxi'||phase==='rush')){const j=sideJob;head=(j.kind==='taxi'?'TAXI FARE · ':'DELIVERY RUSH · ')+Math.max(0,Math.ceil(j.time))+' s'+(j.kind==='rush'&&night.streak?' · STREAK ×'+night.streak:'');
   title=j.stage==='pickup'?(j.kind==='taxi'?'Pick up '+j.passenger.name:'Collect the parcel at '+j.fromName):(j.kind==='taxi'?'Drive to '+j.toName:'Deliver to '+j.toName);
   help=d+' m · '+(j.kind==='taxi'?(vehicle&&!vehicle.bike&&!vehicle.boat?'Stop beside the marker':'Get back in a car'):(j.stage==='pickup'?'Reach the marker':'Fast finish pays a bonus'));}
  if(sideJob&&phase==='harbor'){const j=sideJob;
   head='HARBOR RUN · '+Math.max(0,Math.ceil(j.time))+' s'+(boatSave.harborStreak?' · STREAK ×'+boatSave.harborStreak:'');
   title=j.course+' · buoy '+(j.index+1)+' of '+j.buoys.length;
   help=d+' m · round the gold buoy';}
  if(sideJob&&phase==='sky'){const j=sideJob;
   head='SKY TOUR · '+Math.max(0,Math.ceil(j.time))+' s'+(planeSave.skyStreak?' · STREAK ×'+planeSave.skyStreak:'');
   title='Ring '+(j.index+1)+' of '+SKY_RINGS.length+' · '+SKY_RINGS[j.index].name;
   help=Math.round(Math.hypot(p.x-target.x,p.y-target.y,p.z-target.z))+' m · fly through the gold ring';}
  storyGuide(p);
  const tracking=phase==='story'||phase==='chapter4';
  $('mission').classList.toggle('radio-route',tracking);
  $('mission').classList.toggle('urgent',live()&&relayTime<10);
  $('mission').innerHTML=currentInterior
    ? '<span>INSIDE</span><b>'+currentInterior.name+'</b><small>'+currentInterior.npc.name+' is in · exit door behind you</small>'
    : phase==='chapter4'?chapterHud(p,d):tracking?storyHud(p,d):'<span>'+head+'</span><b>'+title+'</b><small>'+help+'</small>';
  $('story').classList.toggle('tracking',tracking);
  for (const id of ['challenge','circuit','explore','services','taxi','rush','harbor','sky'])
    $(id).hidden=phase!=='meet'||!!currentInterior;
  $('jobsToggle').hidden=phase!=='meet'||!!currentInterior;
  $('sidejobs').classList.toggle('open',jobsOpen&&phase==='meet'&&!currentInterior);
  $('jobsToggle').textContent=jobsOpen?'JOBS ▾':'JOBS ▸';
  $('jobsToggle').setAttribute('aria-expanded',String(jobsOpen));
  $('vehicle-tools').hidden=!vehicle||!!vehicle.plane;
  $('story').querySelector('span').textContent=tracking?'JOURNAL':story.checkpoint==='complete'?(chapter.stage==='available'?'CH. 4':'JOURNAL'):story.checkpoint==='marina'?'STORY':'RESUME';

 const who=postStoryNear();const doorNear=currentInterior?null:nearestDoor();
 const inAction=currentInterior?interiorActionSpot():null;
 const [exX,exZ]=currentInterior?exitPoint(currentInterior):[0,0];
 const nearExit=currentInterior&&Math.hypot(player.position.x-exX,player.position.z-exZ)<2.3;
 const inLabel=currentInterior?(nearExit?'EXIT<small>STREET</small>':inAction?inAction.label:'TALK<small>'+currentInterior.npc.name.toUpperCase()+'</small>')
   :doorNear?'ENTER<small>'+doorNear.short+'</small>':null;
 $('interact').classList.toggle('radio-ready',canTalk()||chapterNear()||!!inLabel);
 const chLabel={sol:'TALK<small>SOL</small>',part:'TAKE<small>PART</small>',return:'DELIVER<small>SOL</small>',rally:'SPREAD<small>THE WORD</small>',gathering:'JOIN<small>GATHERING</small>',finale:'CHOOSE<small>THE BELL</small>'}[chapter.stage];const nearCar=closestCar(),nearBoat=vehicle?null:closestBoat();
 const planeLabel=!vehicle&&dist(player.position,plane.g.position)<7.5?'FLY<small>PLANE</small>':null;
 const boatLabel=nearBoat&&(!nearCar||dist(player.position,nearBoat.g.position)<=dist(player.position,nearCar.g.position))
  ?(nearBoat.kind==='boat'?'BOARD<small>BOAT</small>':'RIDE<small>JET SKI</small>'):null;
 $('interact').innerHTML=inLabel?inLabel:chapterNear()&&chLabel?chLabel:canTalk()?currentStop(story).verb.toUpperCase()+'<small>STORY</small>':who?'TALK<small>'+who.toUpperCase()+'</small>':vehicle?(vehicle.plane?'EXIT<small>PLANE</small>':vehicle.boat?(vehicle.kind==='boat'?'EXIT<small>BOAT</small>':'EXIT<small>JET SKI</small>'):vehicle.bike?'EXIT<small>BIKE</small>':'EXIT<small>CAR</small>'):phase==='meet'&&dist(player.position,meet)<5.5?'TALK<small>COURIER</small>':planeLabel?planeLabel:boatLabel?boatLabel:nearCar?.ai?'TAKE CAR<small>ADDS HEAT</small>':nearCar?.bike?(nearCar.fallen?'PICK UP<small>BIKE</small>':'RIDE<small>BIKE</small>'):'ENTER<small>CAR</small>';$('sprint').innerHTML=vehicle?.plane?'THROTTLE+<small>HOLD</small>':(vehicle?'BOOST':'RUN')+'<small>HOLD</small>';$('attack').innerHTML=vehicle?.plane?'THROTTLE−<small>HOLD</small>':vehicle&&!vehicle.bike&&!vehicle.boat?'DRIFT<small>HANDBRAKE</small>':vehicle?'BRAKE<small>HOLD</small>':'FIGHT<small>TAP</small>';
 $('pitch').hidden=!vehicle?.plane;
 if(vehicle?.plane){const hz=$('horizon');hz.hidden=false;
  hz.firstElementChild.style.transform='translateY('+clamp(vehicle.pitch*46,-26,26)+'px) rotate('+(-vehicle.roll*57.3)+'deg)';
 }else $('horizon').hidden=true;$('explore').textContent=(exploreMode?'CLOSE GUIDE':'EXPLORE CITY')+' · '+discovered.size+'/'+landmarks.length;$('snackQuick').hidden=!(snacks>0&&health<100);$('snackQuick').textContent='SNACK '+snacks;map();}
function update(dt){gameTime+=dt;impactCooldown=Math.max(0,impactCooldown-dt);seaWarn=Math.max(0,seaWarn-dt);hullWarn=Math.max(0,hullWarn-dt);skyWarn=Math.max(0,skyWarn-dt);ceilWarn=Math.max(0,ceilWarn-dt);stallWarn=Math.max(0,stallWarn-dt);if(toasts>0){toasts-=dt;if(toasts<=0)$('toast').classList.remove('show');}let sx=cutscene.active||interiorFade?0:clamp(stick.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),-1,1),sy=cutscene.active||interiorFade?0:clamp(stick.y+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),-1,1),fast=!cutscene.active&&!interiorFade&&(boost||keys.has('shift'));
 hit=Math.max(0,hit-dt*2.5);cooldown=Math.max(0,cooldown-dt);
 if(vehicle){let c=vehicle;
  if(c.plane)updatePlane(c,dt,sx,sy,fast);
  else if(c.boat)updateBoat(c,dt,sx,sy,fast);
  else if(c.bike)updateBike(c,dt,sx,sy,fast);
  else{
   // Harbor Heat driving: velocity-vector physics with handbrake
   // drift (Space / BRAKE button), body roll, skid marks and smoke.
   const handbrake=brake||keys.has(' ');
   const next=stepCar({yaw:c.yaw,vx:c.vx||0,vz:c.vz||0},
     {throttle:sy,steer:sx,boost:fast,handbrake,brake:keys.has('f')},dt);
   c.yaw=next.yaw;c.vx=next.vx;c.vz=next.vz;c.speed=next.speed;
   c.drift=next.drift;c.sliding=next.sliding;c.steer=sx;
   const impact=vehicleStep(c,c.vx*dt,c.vz*dt,c.yaw);
   if(impact){
     const speed=Math.hypot(c.vx,c.vz),sev=crashSeverity(speed);
     c.vx*=.14;c.vz*=.14;c.speed*=.14;c.damage=Math.min(100,(c.damage||0)+sev*55);
     if(speed>3){
       camShake=Math.max(camShake,sev*.55);
       ambience.cue('crash');
       const p=c.g.position;
       for(let i=0;i<6+sev*14;i++)puff(p.x+Math.sin(c.yaw)*1.6,.6,p.z+Math.cos(c.yaw)*1.6,2.2,1.6);
       if(speed>13)health-=Math.min(10,(speed-13)*.8);
     }
     if(speed>3&&impactCooldown<=0){impactCount++;lastImpact=impact==='wall'?'wall':'vehicle';impactCooldown=2;
       notify(sev>.55?'Heavy impact — she is smoking. Garage can fix her.':impact==='wall'?'Watch the curb':'Bumper impact');
       if(impact!=='wall'&&speed>7.2&&(phase==='meet'||phase==='heat'))addHeat('Collision reported');}
   }
   // Skid marks + tire smoke while sliding or launching hard.
   const p=c.g.position,fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),rx=-Math.cos(c.yaw),rz=Math.sin(c.yaw);
   if(c.sliding||(handbrake&&Math.abs(c.speed)>7)){
     for(const side of [-1,1]){
       const wx=p.x-fx*1.25+rx*side*.82,wz=p.z-fz*1.25+rz*side*.82;
       laySkid(wx,wz,c.yaw+next.drift);
       if(Math.random()<.75)puff(wx,.35,wz,1.1,.8);
     }
   }
   if((c.damage||0)>45&&Math.random()<.5)
     puff(p.x+fx*1.7,.95,p.z+fz*1.7,.7,1.5); // engine smoke
   // Body roll into corners, pitch under power/braking.
   const rollT=clamp(-sx*Math.abs(c.speed)*.0042-next.drift*.24,-.09,.09);
   const pitchT=clamp((sy>0?-1:1)*Math.abs(sy)*.018+(handbrake?.03:0),-.035,.05);
   c.rollVis=(c.rollVis||0)+(rollT-(c.rollVis||0))*Math.min(1,dt*6);
   c.pitchVis=(c.pitchVis||0)+(pitchT-(c.pitchVis||0))*Math.min(1,dt*6);
   c.g.rotation.set(c.pitchVis,c.yaw,c.rollVis);
  }
  if(vehicle&&look.id===null)yaw+=angle(yaw,vehicle.yaw)*Math.min(1,dt*2.3);}
 else {let n=Math.hypot(sx,sy);if(n>1){sx/=n;sy/=n;n=1;}
 // Swimming (0.14): water is walkable at swim speed, and any shore,
 // beach or dock edge is a climb-out — you can never be stranded.
 const wasSwimming=swimming;
 swimming=!currentInterior&&waterAt(player.position.x,player.position.z);
 if(swimming&&!wasSwimming&&started){
  ambience.cue('splash');
  boatArt.splash(player.position.x,WATER_LEVEL+.1,player.position.z,16);
  notify('Swimming — head for a beach, dock or boat. RUN swims faster.');
 }
 let speed=swimming?(fast?3.9:2.7):fast?8.2:4.7;
 const wantX=(Math.sin(yaw)*sy-Math.cos(yaw)*sx)*speed,wantZ=(Math.cos(yaw)*sy+Math.sin(yaw)*sx)*speed;
 // Smooth acceleration/deceleration instead of instant starts/stops.
 const accel=n>.07?9.5:13;
 playerVel.x+=(wantX-playerVel.x)*Math.min(1,dt*accel);
 playerVel.z+=(wantZ-playerVel.z)*Math.min(1,dt*accel);
 let dx=playerVel.x,dz=playerVel.z;
 // right is local camera +X: with a camera behind +Z-facing player, +X screen-right is negative world X.
 if(n>.07){
  const p=player.position;
  const inStrip=!currentInterior&&rawSolidAt(p.x,p.z)&&
   !canMove(p.x,p.z,.38)&&!waterAt(p.x,p.z);
  const ok=(x,z)=>currentInterior?canMove(x,z,.38)
   :(swimStepOk(x,z,swimming||inStrip)||(!rawSolidAt(x,z)&&outOfBounds(x,z)))&&
    !obstacles.some(b=>x+.38>b.x0&&x-.38<b.x1&&z+.38>b.z0&&z-.38<b.z1);
  if(ok(p.x+dx*dt,p.z))p.x+=dx*dt;
  if(ok(p.x,p.z+dz*dt))p.z+=dz*dt;
  player.rotation.y+=angle(player.rotation.y,Math.atan2(wantX,wantZ))*Math.min(1,dt*11);
 }
 if(swimming){
  if(outOfBounds(player.position.x,player.position.z)){
   const p=player.position,ddx=30-p.x,ddz=50-p.z,dd=Math.hypot(ddx,ddz)||1;
   p.x+=ddx/dd*2.2*dt;p.z+=ddz/dd*2.2*dt;
   if(seaWarn<=0){seaWarn=7;notify('Open sea — the current pushes you back toward Sunline.');}
  }
  poseSwim();player.userData.shadow.visible=false;
  player.position.y=waveHeight(player.position.x,player.position.z,gameTime)-.62;
 }else{
  player.userData.shadow.visible=true;
  anim(player,Math.hypot(playerVel.x,playerVel.z),gameTime,hit);
  player.position.y=floorAt(player.position.x,player.position.z);
 }}
 let nsGo=Math.floor(gameTime/12)%2===0;nsGreen.color.setHex(nsGo?0x63ef9d:0x1d4a34);nsRed.color.setHex(nsGo?0x571e28:0xff5368);ewGreen.color.setHex(nsGo?0x1d4a34:0x63ef9d);ewRed.color.setHex(nsGo?0xff5368:0x571e28);
 for(const c of cars){if(!c.ai||c===vehicle)continue;
  let p=c.g.position,along=c.axis==='x'?p.x:p.z,lateral=c.axis==='x'?p.z:p.x,sgn=c.axis==='x'?Math.sign(Math.sin(c.yaw))||1:Math.sign(Math.cos(c.yaw))||1;
  if(c.turnLeft>0){let step=Math.min(dt,c.turnLeft);c.yaw-=Math.PI/1.32*step;let x=Math.sin(c.yaw)*6.4*step,z=Math.cos(c.yaw)*6.4*step;let block=vehicleStep(c,x,z,c.yaw);if(!block){c.turnLeft-=step;}else{c.yaw+=Math.PI/1.32*step;c.speed=0;c.stopReason='traffic';}if(c.turnLeft<=0.0001){c.turnLeft=0;c.yaw=c.turnFinish;c.speed=5.5;let l=c.axis==='x'?-Math.sign(Math.sin(c.yaw))*2.7:Math.sign(Math.cos(c.yaw))*2.7;if(c.axis==='x')p.z=c.lane+l;else p.x=c.lane+l;}c.g.rotation.y=c.yaw;continue;}
  const hi=c.axis==='x'&&(c.lane===-108||c.lane===36)?353:109.65;
  const lo=c.axis==='x'&&c.lane===36?-173:-109.65;
  if(sgn>0?along>hi:along<lo){c.turnLeft=1.32;c.turnFinish=c.yaw-Math.PI;continue;}
  let want=c.taxi?7.2:6.4;let red=c.axis==='z'?!nsGo:nsGo;c.stopReason='';
  if(red){let ahead=Infinity;for(const g of grid){let d=(g-along)*sgn;if(d>=5.6&&d<ahead)ahead=d;}if(ahead<15){want=Math.min(want,Math.max(0,(ahead-6.3)*1.8));if(want<2.0)c.stopReason='signal';}}
  for(const q of cars){if(q===c)continue;let qa=c.axis==='x'?q.g.position.x:q.g.position.z,ql=c.axis==='x'?q.g.position.z:q.g.position.x,d=(qa-along)*sgn;if(Math.abs(ql-lateral)<1.6&&d>0&&d<10){let target=Math.max(0,(d-4.5)*1.55);if(target<want){want=target;if(want<2)c.stopReason='traffic';}}}
  c.speed+=(want-c.speed)*Math.min(1,dt*(want<c.speed?5:2.1));let block=vehicleStep(c,Math.sin(c.yaw)*c.speed*dt,Math.cos(c.yaw)*c.speed*dt,c.yaw);if(block){c.speed=0;c.stopReason='traffic';
   // Blocked by the player? A polite-then-not honk, GTA-style.
   if((block===vehicle||dist(c.g.position,pos())<8)&&gameTime>(c.honkAt||0)){
     c.honkAt=gameTime+3.5+Math.random()*3;
     if(dist(c.g.position,pos())<34)ambience.cue('hornFar');
   }}c.g.rotation.y=c.yaw;
 }
 {const loop=[[-72,-105.3],[357,-105.3],[357.3,177.3],[-177,177.3],[-177.3,38.7],[-74.7,38.7],[-74.7,-105.3]];
  const segs=loop.map((a,i)=>{const b=loop[(i+1)%loop.length];return{a,b,len:Math.hypot(b[0]-a[0],b[1]-a[1])};});
  const total=segs.reduce((n,s)=>n+s.len,0);
  for(const c of highwayCars){
    if(c===vehicle)continue;
    let ahead=1e9;
    for(const q of [...cars,...officers]){if(q===c)continue;
      const dx=q.g.position.x-c.g.position.x,dz=q.g.position.z-c.g.position.z;
      const fwd=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw);
      if(fwd>0&&fwd<11&&Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))<2.2)ahead=Math.min(ahead,fwd);}
    const want=ahead<10?Math.max(0,(ahead-5)*1.6):c.highway.speed;
    c.speed+=(want-c.speed)*Math.min(1,dt*2.2);
    c.highway.t=(c.highway.t+c.speed*dt/total)%1;
    let d=c.highway.t*total;
    for(const s of segs){if(d>s.len){d-=s.len;continue;}
      const f=s.len?d/s.len:0;
      c.g.position.x=s.a[0]+(s.b[0]-s.a[0])*f;
      c.g.position.z=s.a[1]+(s.b[1]-s.a[1])*f;
      c.yaw=Math.atan2(s.b[0]-s.a[0],s.b[1]-s.a[1]);
      break;}
    c.g.rotation.y=c.yaw;
  }}
 for(const p of pedestrians){let g=p.g;
  // Harbor Heat: pedestrians read traffic — dive away from a fast
  // vehicle bearing down, flee a horn, then shake it off and stroll on.
  if(vehicle&&!vehicle.plane&&!vehicle.boat){
    const t=pedThreat(g.position.x,g.position.z,vehicle.g.position.x,
      vehicle.g.position.z,vehicle.yaw,vehicle.speed);
    if(t.threat&&!p.flee)p.flee={x:t.dirX,z:t.dirZ,t:.55+t.urgency*.7,dive:t.urgency>.62};
  }
  if(p.flee){
    p.flee.t-=dt;
    const sp=p.flee.dive?6.4:4.6;
    move(g.position,p.flee.x*sp*dt,p.flee.z*sp*dt,.35);
    g.rotation.y=Math.atan2(p.flee.x,p.flee.z);
    g.userData.form.rotation.x=p.flee.dive?Math.sin(Math.min(1,Math.max(0,p.flee.t)) *Math.PI)*.85:0;
    anim(g,sp,gameTime);
    if(p.flee.t<=0){p.flee=null;g.userData.form.rotation.x=0;}
    continue;
  }
  if(p.axis)g.position.x+=p.dir*p.speed*dt;else g.position.z+=p.dir*p.speed*dt;
  let q=p.axis?'x':'z';const lo=p.lo??-111,hi=p.hi??111;
  if(g.position[q]<lo||g.position[q]>hi){p.dir*=-1;g.position[q]=clamp(g.position[q],lo,hi);}
  g.rotation.y=p.axis?p.dir*Math.PI/2:p.dir===1?0:Math.PI;anim(g,p.speed,gameTime);}
 for(const e of enemies){let g=e.g;if(!g.visible)continue;let p=pos(),d=dist(g.position,p);if(d<30&&d>1.25){let a=Math.atan2(p.x-g.position.x,p.z-g.position.z);g.rotation.y=a;move(g.position,Math.sin(a)*2.7*dt,Math.cos(a)*2.7*dt,.4);anim(g,2.7,gameTime);}if(d<1.55&&!vehicle&&gameTime-e.last>1.3){health-=5;e.last=gameTime;}}
 for(const p of officers){if(!p.g.visible)continue;
  // Wanted in the air: no air police — the patrol waits at Sunline
  // Field and the chase resumes when you land.
  const airborne=vehicle?.plane&&vehicle.airborne;
  let target=airborne?{x:-180,z:192}:pos(),d=dist(target,p.g.position);
  if(airborne&&d<7){p.speed=0;p.g.rotation.y=p.yaw;continue;}if(!p.nav||gameTime>p.navAt||dist(p.g.position,p.nav)<2.0){p.nav=roadAim(p.g.position,target);p.navAt=gameTime+.65;}let a=Math.atan2(p.nav.x-p.g.position.x,p.nav.z-p.g.position.z);
 // Choose an open direction toward player; intersections and collision boundaries keep cars on the road.
 let candidates=[a,a+.65,a-.65,a+1.2,a-1.2];let step=Math.min(d,vehicle?11:5.9)*dt;let choice=candidates.find(q=>canMove(p.g.position.x+Math.sin(q)*Math.max(step,.7),p.g.position.z+Math.cos(q)*Math.max(step,.7),.85));if(choice!==undefined){p.yaw+=angle(p.yaw,choice)*Math.min(1,dt*6);vehicleStep(p,Math.sin(p.yaw)*step,Math.cos(p.yaw)*step,p.yaw);}p.g.rotation.y=p.yaw;p.lights.forEach((l,i)=>l.visible=Math.floor(gameTime*5+i)%2===0);}
 updatePatrolBoat(dt);
 for(const c of cars)if(!c.bike&&(c===vehicle||c.ai||c.highway))fleet.roll(c,dt);
 for(const c of officers)if(c.g.visible)fleet.roll(c,dt);
 updateMission(dt);updateExploration();if(health<=0)resetRun('BUSTED • Back at the marina.');hud(dt);
}
const camPos=new T.Vector3(0,5.8,-114),focus=new T.Vector3();
let redraw=true;
const graphics=createGraphics(renderer,{clearControls,change(){redraw=true;}});
const visibleFrom=(object,point,range)=>dist(object.position,point)<range;
const nearDetail=(object,point,range)=>{const on=dist(object.position,point)<range*(object.userData.detailOn?1.18:1);object.userData.detailOn=on;return on;};
let skyTierCache={};
function visual(dt){
  const tier=graphics.tier;
  const dark=coast.update(gameTime,graphics.time,tier.water);
  // From altitude the island must read whole: thin the fog and widen
  // the scenery cull with height so districts don't pop holes below.
  const altitude=vehicle?.plane?Math.max(0,vehicle.g.position.y):0;
  if(altitude>24)scene.fog.density*=clamp(1-altitude/280,.32,1);
  if(!shadowReady){shadowReady=true;scene.traverse(m=>{if(!m.isMesh)return;const mt=m.material;
    if(!mt||mt.isShaderMaterial||mt.isMeshBasicMaterial||mt.transparent||mt.userData.shadow||mt.userData.noShadow)return;
    m.receiveShadow=!mt.userData.noReceive;m.castShadow=!mt.userData.ground;});}
  sunOffset.copy(sun.position).normalize().multiplyScalar(150);
  const realShadow=tier.shadow>0?1:0;
  if(tier.shadow!==shadowTier){shadowTier=tier.shadow;sun.castShadow=realShadow>0;
    if(realShadow){sun.shadow.mapSize.set(tier.shadow,tier.shadow);
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}}
  {const p=pos(),tx=Math.round(p.x*2)/2,tz=Math.round(p.z*2)/2;
   sun.target.position.set(tx,0,tz);sun.position.set(tx+sunOffset.x,sunOffset.y,tz+sunOffset.z);
   sun.target.updateMatrixWorld();}
  fleet.light(dark,hemi.color,scene.fog.color);
  facades.light(dark);
  shops.light(dark);
  streetLight.light(dark,realShadow);
  lampMat.emissiveIntensity=.28+dark*2.65;
  atmosphere.update(gameTime,dark,renderer.getPixelRatio());
  interiors.update(gameTime,dark,pos(),currentInterior?.id||null);
  renderer.toneMappingExposure=1.04+dark*.15;
  $('vignette').style.opacity=vehicle?String(.72+clamp(Math.abs(vehicle.speed)/26,0,1)*.28):'.85';
  const p=pos(),speedNow=vehicle?Math.abs(vehicle.speed):Math.hypot(playerVel.x,playerVel.z),d=camDistance(vehicle?(vehicle.plane?(vehicle.airborne?16.5:13):vehicle.boat?(vehicle.kind==='boat'?11.5:8.6):vehicle.bike?7.4:9.6):currentInterior?3.6:swimming?5.4:6.4,vehicle?speedNow:0),h=vehicle?(vehicle.plane?5.6:vehicle.boat?(vehicle.kind==='boat'?4.6:3.4):vehicle.bike?3.2:4.1):currentInterior?2.55:swimming?2.3:3.15,desired=new T.Vector3(p.x-Math.sin(yaw)*d,p.y+h+pitch*(currentInterior?2:4),p.z-Math.cos(yaw)*d);
 // Shorten camera when a building is between the desired point and the avatar.
 for(let f=1;f>.18;f-=.12){let x=p.x+(desired.x-p.x)*f,z=p.z+(desired.z-p.z)*f;let blocked=obstacles.some(b=>x>b.x0-.3&&x<b.x1+.3&&z>b.z0-.3&&z<b.z1+.3&&desired.y<b.height);if(!blocked){desired.x=x;desired.z=z;break;}}
 // Camera lag eases with pace: snappy on foot, flowing at speed.
 camPos.lerp(desired,Math.min(1,dt*(vehicle?5.2:8)));
 if(!currentInterior&&!vehicle?.plane)
   camPos.y=Math.max(camPos.y,floorAt(camPos.x,camPos.z)+.65);
  if(currentInterior){const [ox,oz]=roomOrigin(currentInterior);
    camPos.x=clamp(camPos.x,ox-7.4,ox+7.4);
    camPos.z=clamp(camPos.z,oz-4.9,oz+4.9);
    camPos.y=clamp(camPos.y,1.2,3.35);}
  camera.position.copy(camPos);
  if(camShake>0.003){ // crash / landing thump
    camera.position.x+=(Math.random()-.5)*camShake;
    camera.position.y+=(Math.random()-.5)*camShake*.7;
    camShake*=Math.exp(-dt*7);
  }
  focus.set(p.x+Math.sin(yaw)*2,p.y+(vehicle?1.1:1.5)+pitch*2,p.z+Math.cos(yaw)*2);camera.lookAt(focus);
  {const wantFov=vehicle?.plane?58+clamp(Math.abs(vehicle.speed)/46,0,1)*9:fovForSpeed(vehicle?vehicle.speed:speedNow>6?speedNow*.7:0);
   if(Math.abs(camera.fov-wantFov)>.12){
    camera.fov+=(wantFov-camera.fov)*Math.min(1,dt*3);
    camera.updateProjectionMatrix();}}
  if(!started) {
    camera.position.set(-5.6,5.8,-120);
    camera.lookAt(camera.aspect<1?-5:-16.5,2.3,-153);
  }
  const onAir = storyScreen==='ending';
  if (onAir) {
    // Keep the stage above the ending sheet and clear of the park entrance.
    const portrait = camera.aspect < 1;
    camera.position.set(-90,portrait?16:9.25,portrait?70:74);
    camera.lookAt(-90,portrait?-6.2:-1.95,82);
  }
  coast.position(camera);
  animateBay(gameTime,camera,tier);
  {const bucket=Math.round(altitude/25);
   if(bucket>0&&!skyTierCache[bucket])
    skyTierCache[bucket]={...tier,
     scenery:Math.min(680,tier.scenery+bucket*55),
     actors:tier.actors+bucket*14,cars:tier.cars+bucket*18};
   showDistrict(camera,bucket>0?skyTierCache[bucket]:tier);}
  for(const c of cars) {
    c.g.visible=visibleFrom(c.g,camera.position,tier.cars);
    if(!c.g.visible)continue;
    if(c.bike){
      if(!c.air)c.g.position.y=.009+floorAt(c.g.position.x,c.g.position.z);
      // Lean eases toward riding lean, kickstand lean, or fallen.
      const target=c===vehicle?c.lean:c.fallen?1.35:.12;
      if(c!==vehicle)c.lean+=(target-c.lean)*Math.min(1,dt*6);
      if(c!==vehicle)c.pitch+=(0-c.pitch)*Math.min(1,dt*6);
      c.g.rotation.set(c.pitch,c.yaw,c.lean);
      bikeArt.show(c,dt,dark,c===vehicle,
        c===vehicle&&(brake||keys.has('f')||keys.has(' ')));
      if(c===vehicle)syncRider(c);
      continue;
    }
    c.g.position.y=.009+floorAt(c.g.position.x,c.g.position.z);
    const braking=c===vehicle ? (brake||keys.has('f')||keys.has(' ')) : !!c.stopReason;
    fleet.show(c,c===vehicle||nearDetail(c.g,camera.position,tier.detail*.85),c.ai||c.highway||c===vehicle,braking);
  }
  for(const c of officers)if(c.g.visible){
    c.g.position.y=.009+floorAt(c.g.position.x,c.g.position.z);
    fleet.show(c,nearDetail(c.g,camera.position,tier.detail),true,false);
  }
  for(const c of [...boats,patrolBoat]){
    if(c===patrolBoat&&!c.active)continue;
    c.g.visible=visibleFrom(c.g,camera.position,tier.scenery+50);
    if(!c.g.visible)continue;
    const p=c.g.position,sp=Math.abs(c.speed||0);
    const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
    p.y=waveHeight(p.x,p.z,gameTime)+clamp(sp*.008,0,.15);
    const slope=Math.atan2(
      waveHeight(p.x-fx*3,p.z-fz*3,gameTime)-waveHeight(p.x+fx*3,p.z+fz*3,gameTime),6);
    const rollWave=Math.atan2(
      waveHeight(p.x-fz*2,p.z+fx*2,gameTime)-waveHeight(p.x+fz*2,p.z-fx*2,gameTime),4);
    c.pitch+=(slope-clamp(sp*.007,0,.1)-c.pitch)*Math.min(1,dt*3);
    c.g.rotation.set(c.pitch,c.yaw,(c.lean||0)+rollWave*.7);
    boatArt.show(c,dt,dark,c===vehicle);
    if(c===vehicle)syncBoatRider(c);
    if(c===patrolBoat)c.lights.forEach((l,i)=>l.visible=Math.floor(gameTime*5+i)%2===0);
  }
  {const c=plane;
   c.g.visible=visibleFrom(c.g,camera.position,tier.scenery+90)||c===vehicle;
   if(c.g.visible){
    c.g.rotation.set(-c.pitch,c.yaw,-c.roll);
    c.art.under.visible=!c.airborne; // real shadow takes over aloft
    planeArt.show(c,dt,dark,gameTime);
    if(c===vehicle)syncPilot(c);
   }}
  planeArt.updateRings(gameTime,
   sideJob?.kind==='sky'?sideJob.index:0,!!vehicle?.plane);
  planeArt.updateClouds(dt,dark);
  boatArt.updateWake(dt);updateSmoke(dt);
  for(const b of buoyMeshes){
    b.g.visible=dist(b,camera.position)<tier.scenery+30;
    if(!b.g.visible)continue;
    b.g.position.y=waveHeight(b.x,b.z,gameTime);
    b.g.rotation.set(Math.sin(gameTime*1.3+b.x)*.08,0,Math.cos(gameTime*1.1+b.z)*.08);
    const active=sideJob?.kind==='harbor'&&
      Math.hypot(sideJob.buoys[sideJob.index].x-b.x,sideJob.buoys[sideJob.index].z-b.z)<2;
    b.g.scale.setScalar(active?1.3+.18*Math.sin(gameTime*5):1);
    b.lampMat.opacity=active?.95:.3+dark*.6;
  }
  for(const npc of pedestrians){
    const g=npc.g;
    g.visible=visibleFrom(g,camera.position,tier.actors);
    if(g.visible){
      g.position.y=floorAt(g.position.x,g.position.z);
      detailPerson(g,nearDetail(g,camera.position,tier.detail*.72));
    }
  }
  detailPerson(contact,nearDetail(contact,camera.position,tier.detail));
  for(const enemy of enemies)if(enemy.g.visible){
    const q=enemy.g.position;q.y=floorAt(q.x,q.z);
  }
  for (const sign of archSigns) {
    sign.visible = !onAir && (dist(camera.position,sign.position)>6.7 ||
      (sign.position.z-p.z)*(sign.position.z-camera.position.z)>0);
  }
  const chapterStop = phase==='chapter4'
    ? (cutscene.state.id==='opening' ? 'marina'
      : ['sol','part','return'].includes(chapter.stage) ? 'market' : 'northline')
    : null;
  renderRadioWorld({p,stop:phase==='story'?stopId():chapterStop,
    ending:['gathering','finale','escape'].includes(chapter.stage)&&phase==='chapter4'
      ? 'crowd' : story.endings.at(-1),
    time:onAir?performance.now()/1000:gameTime});
  if(cutscene.active)cutscene.update(dt,camera);

  aimShadows({position:sunOffset},dark,realShadow);
  ring.visible=beacon.visible=diamond.visible=started&&!onAir&&!cutscene.active&&!currentInterior;
  const mark=visualTarget(),y=phase==='sky'?mark.y:(phase==='story'||phase==='chapter4')?.51:floorAt(mark.x,mark.z)+.08;
  const markColor=(phase==='story'||phase==='chapter4')?0xff725c:phase==='taxi'?0xffd23f:phase==='rush'?0xff9f43:phase==='harbor'?0x37d5e8:phase==='sky'?0xffca65:exploreMode&&phase==='meet'?0x52dfd6:serviceTarget&&phase==='meet'?0xbe92ef:0xffca65;
  for(const card of cardMarkers){card.mesh.rotation.y+=dt*1.6;card.mesh.position.y=card.y+.18*Math.sin(gameTime*2.2+card.phase);card.mesh.visible=!night.postcards.includes(card.id)&&dist(p,card.mesh.position)<65;}ring.material.color.setHex(markColor);beacon.material.color.setHex(markColor);diamond.material.color.setHex(markColor);ring.position.set(mark.x,y,mark.z);ring.scale.setScalar(1+.12*Math.sin(gameTime*3));beacon.position.set(mark.x,2+y,mark.z);diamond.position.set(mark.x,4.2+y+.3*Math.sin(gameTime*2),mark.z);diamond.rotation.y+=dt;renderer.render(scene,camera);}
function resize(){graphics.resize();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}window.addEventListener('resize',resize);
window.addEventListener('orientationchange',resize);
let last=performance.now(),previousMode='',contextLost=false;
renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  suspend();
  contextLost=true;
  $('error').textContent='Graphics paused. Waiting for your browser to restore the 3D view.';
  $('error').hidden=false;
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
  contextLost=false;
  clearControls();
  resize();
  redraw=true;
  last=performance.now();
  $('error').hidden=true;
});
function tick(now){
  if(contextLost){last=now;requestAnimationFrame(tick);return;}
  const seconds=Math.max(0,(now-last)/1000),dt=Math.min(.18,seconds);
  last=now;
  const active=playing&&!servicesOpen&&!storyPanel.open&&!graphics.open&&!document.hidden;
  const mode=active?'play':storyScreen==='ending'?'ending':started?'pause':'menu';
  if(active){
    graphics.sample(seconds);
    let left=dt;
    while(left>.0001&&!storyPanel.open){
      const step=Math.min(.04,left);update(step);left-=step;
    }
  }
  // Keep the last rendered frame under static menus, saving mobile battery.
  if(!document.hidden&&(active||redraw||mode!==previousMode||mode==='ending')){
    visual(dt);redraw=false;
  }
  previousMode=mode;
  ambience.update(dt,{playing:active,speed:vehicle?vehicle.speed:null,bike:!!vehicle?.bike,
    craft:vehicle?.boat?vehicle.kind:null,plane:!!vehicle?.plane,throttle:vehicle?.plane?vehicle.throttle:0,swimming,
    wanted,skidding:!!vehicle?.sliding,moving:Math.hypot(stick.x,stick.y)>.18||keys.has('w')||keys.has('a')||keys.has('s')||keys.has('d'),
    running:boost||keys.has('shift'),dark:coast.dark,
    beach:playerOnWater()?1:clamp((-pos().z-64)/52,0,1)});
  requestAnimationFrame(tick);
}
hud(1);requestAnimationFrame(tick);
const cacheLabel=$('cache-label');
if('serviceWorker' in navigator && location.protocol!=='file:'){
  const workers=navigator.serviceWorker;
  const runtime=import.meta.url;
  // A fast reload can arrive between the first install and clients.claim().
  // In that case ask the active worker to claim this still-uncontrolled page.
  const checkOffline=active=>{
    const current=workers.controller;
    (current||active)?.postMessage({type:'sunline-ready',runtime,claim:!current});
  };
  workers.addEventListener('message',event=>{
    if(event.source!==workers.controller||event.data?.type!=='sunline-ready'||event.data.runtime!==runtime)return;
    cacheLabel.classList.toggle('ready',event.data.ready);
    cacheLabel.textContent=event.data.ready?'Offline ready':'Online only';
  });
  workers.addEventListener('controllerchange',()=>{
    cacheLabel.classList.remove('ready');
    cacheLabel.textContent='Checking offline play';
    checkOffline();
  });
  checkOffline();
  workers.register('./sw.js',{updateViaCache:'none'}).then(()=>workers.ready).then(reg=>checkOffline(reg.active))
    .catch(()=>{if(!workers.controller)cacheLabel.textContent='Online only';});
}else cacheLabel.textContent='Online only';
// ?debug=1 enables a teleport for smoke tests and screenshot passes.
if(new URLSearchParams(location.search).has('debug')){
  window.sunlineCanMove=(x,z,r=.38)=>canMove(x,z,r);
  window.sunlineWater=(x,z,kind)=>kind?boatCanFloat(x,z,kind):waterAt(x,z);
  window.sunlineTeleport=(x,z,heading=0)=>{
    if(vehicle){ // bring the current ride along for driving smoke tests
      vehicle.g.position.set(x,vehicle.boat?WATER_LEVEL:floorAt(x,z)+.009,z);
      vehicle.yaw=heading;vehicle.speed=0;vehicle.vx=vehicle.vz=0;
      if(vehicle.bike){vehicle.air=null;vehicle.fallen=false;syncRider(vehicle);}
      if(vehicle.boat)syncBoatRider(vehicle);
      if(vehicle.plane){vehicle.g.position.y=0;vehicle.airborne=false;
        vehicle.pitch=0;vehicle.roll=0;vehicle.vy=0;vehicle.throttle=0;
        syncPilot(vehicle);}
      player.rotation.y=yaw=heading;
      camPos.set(x-Math.sin(heading)*7.4,4.2,z-Math.cos(heading)*7.4);
      redraw=true;hud(1);
      return {x,z,district:districtAt(x,z),
        vehicle:vehicle.plane?'plane':vehicle.boat?vehicle.kind:vehicle.bike?'bike':'car'};
    }
    currentInterior=x>1500?INTERIORS.find(d=>Math.abs(roomOrigin(d)[0]-x)<40)||null:null;
    player.position.set(x,waterAt(x,z)?WATER_LEVEL:floorAt(x,z),z);
    player.rotation.y=yaw=heading;
    camPos.set(x-Math.sin(heading)*6.4,4.2,z-Math.cos(heading)*6.4);
    redraw=true;hud(1);
    return {x,z,district:districtAt(x,z)};
  };
}
// Read-only diagnostics for smoke tests and accessibility tooling.
window.sunlineState=()=>({playing,phase,gameSeconds:gameTime,graphics:graphics.state(),hour:coast.hour,
  controls:{stick:stick.id!==null,look:look.id!==null,brake,boost,keys:keys.size},
  carPaint:cars[0].paint.color.getHex(),
  story:{...story,endings:[...story.endings],screen:storyScreen,relayTime,noteIndex,
    target:phase==='story'?stopId():null,memoryOnly,
    path:guide?.line.map(({x,z})=>({x,z}))||[],canInteract:canTalk()},
  cash,completed,health,wanted,interior:currentInterior?.id||null,interiorSave:{...interiorSave,visited:[...interiorSave.visited]},night:{standing:night.standing,rank:rankFor(night.standing).name,postcards:night.postcards.length,streak:night.streak},sideJob:sideJob?{kind:sideJob.kind,stage:sideJob.stage||null,time:Math.ceil(sideJob.time),index:sideJob.index??null,buoys:sideJob.buoys?.length??null,course:sideJob.course||null}:null,chapter:{stage:chapter.stage,endings:[...chapter.endings],rally:[...chapter.rally],timer:Math.ceil(chapterTimer)},cutscene:cutscene.state,discovered:[...discovered],snacks,homeOwned,homeActive,paintUnlocked,paintIndex,servicesOpen,serviceTarget:serviceTarget?.id??null,exploreMode,exploreTarget:exploreTarget?.id??null,traffic:cars.filter(c=>c.ai).map(c=>({x:c.g.position.x,z:c.g.position.z,speed:c.speed,axis:c.axis,stop:c.stopReason,taxi:!!c.taxi})),signalNS:Math.floor(gameTime/12)%2===0,heatClear,impactCount,lastImpact,vehicle:!!vehicle,vehicleKind:vehicle?(vehicle.plane?'plane':vehicle.boat?vehicle.kind:vehicle.bike?'bike':'car'):null,plane:{x:plane.g.position.x,y:plane.g.position.y,z:plane.g.position.z,airborne:plane.airborne,throttle:plane.throttle,pitch:plane.pitch,roll:plane.roll,vy:plane.vy},planeSave:{...planeSave},swimming,boatSave:{...boatSave},patrolBoat:patrolBoat.active?{x:patrolBoat.g.position.x,z:patrolBoat.g.position.z}:null,boats:boats.map(b=>({kind:b.kind,x:b.g.position.x,z:b.g.position.z,place:b.place})),speed:vehicle?vehicle.speed:0,vehicleYaw:vehicle?vehicle.yaw:null,drift:vehicle?.drift??0,sliding:!!vehicle?.sliding,carDamage:vehicle?.damage??0,radio:RADIO_STATIONS[radioIndex].id,jobsOpen,bike:vehicle?.bike?{lean:vehicle.lean,pitch:vehicle.pitch,air:!!vehicle.air,fallen:vehicle.fallen}:null,bestJump:bikeSave.bestJump,bikes:bikes.map(b=>({x:b.g.position.x,z:b.g.position.z,place:b.place,fallen:b.fallen})),raceIndex,raceTime,position:{x:pos().x,y:pos().y,z:pos().z},cameraYaw:yaw,frameDrawCalls:renderer.info.render.calls,
  frameTriangles:renderer.info.render.triangles, renderRatio:renderer.getPixelRatio(),
  memory:{...renderer.info.memory}});
