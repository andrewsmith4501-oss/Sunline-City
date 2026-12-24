import * as T from './vendor/three.module.min.js?v=0.15.0';
import {paintKit,pigment} from './paint-kit.js?v=0.15.0';
import {pattern} from './city-materials.js?v=0.15.0';

const cream=0xfff1d9,glass=0x205768,copper=0xdf7748,steel=0x526573,teak=0xb68155;
function makeHull(b,accent) {
  const outline=[[-.82,-2.42],[.82,-2.42],[1.12,-1.72],[1.13,1.08],[.94,1.9],[.46,2.76],
                 [0,3.01],[-.46,2.76],[-.94,1.9],[-1.13,1.08],[-1.12,-1.72]];
  const gunwale=(scale,level)=>outline.map(([x,z])=>[x*scale,level+Math.max(z,0)**2*.033,z*scale]);
  const keel=gunwale(.7,-.47),waterline=gunwale(.90,.09);
  const stripe=gunwale(.97,.45),rim=gunwale(1,.57),top=gunwale(1,.69);
  b.link(steel,keel,waterline);
  b.link(cream,waterline,stripe);
  b.link(accent,stripe,rim);
  b.link(cream,rim,top);
  const deck=gunwale(.88,.67);
  b.link(teak,top,deck);b.face(0xe6d3b4,...deck);
  for(const s of [-1,1]){
    let prev;
    for(const [x,z] of [[1.02,-2.03],[1.08,-.1],[1,.99],[.82,1.94],[.45,2.54],[0,2.87]]) {
      const y=.68+Math.max(0,z)**2*.033,here=[s*x,y+.41,z];
      b.rod(cream,[s*x,y,z],here,.025,4);
      if(prev)b.rod(cream,prev,here,.029,4);
      prev=here;
    }
  }
}

function sailboat(stripe) {
  const b=paintKit();
  makeHull(b,stripe);
  b.block(cream,0,.835,0,1.45,.42,2.8);
  for(let i of [-1,1])for(let z of [-.76,0,.76])b.block(glass,i*.725,.93,z,.025,.18,.59);
  b.block(teak,0,1.08,-.47,.59,.095,.88);
  b.cylinder(cream,0,4.57,.62,7.5,.061,.043,7);
  b.rod(steel,[0,1.42,.62],[.05,1.38,-2.14],.055);
  // Each panel bows out at the leech, catching a different tone of sky.
  const sail=(base,height,dz,direction,accent)=>{
    const row=t=>{
      const a=.62+direction*.09,n=dz*(1-t);
      const point=f=>[f*.1+Math.sin(Math.PI*f)*.42*(1-t),base+height*t+n*.065*f,a+n*f];
      return [point(0),point(.48),point(1)];
    };
    const levels=[0,.08,.135,.42,.61,.67,.765,.99];
    for(let j=1;j<levels.length;j++) {
      b.link([1,2,5,6].includes(j)?accent:cream,row(levels[j-1]),row(levels[j]),false);
    }
  };
  sail(1.48,6.46,-2.6,-1,stripe);
  sail(1.2,6.6,2.27,1,stripe);
  b.rod(steel,[0,8.12,.62],[0,1,2.89],.017,4);
  b.rod(steel,[0,8.12,.62],[0,.76,-2.31],.017,4);
  b.face(0xff773d,[0,8.1,.62],[0,8.54,.62],[.25,8.31,-.47]);
  return b.finish();
}

function launch() {
  const b=paintKit();
  makeHull(b,copper);
  b.block(cream,0,.83,-.1,1.85,.4,2.88);
  b.block(cream,0,1.16,-2.17,1.61,.43,.35);
  for(const s of [-1,1]) {
    b.face(glass,[s*.91,.95,-1.38],[s*.91,.95,1.27],[s*.73,1.75,.62],[s*.72,1.75,-1.06]);
    b.rod(cream,[s*.92,.94,.13],[s*.76,1.77,.09],.04);
    b.rod(cream,[s*.92,.96,-1.4],[s*.74,1.76,-1.06],.043);
    b.block(steel,s*.4,.37,-2.53,.5,.76,.29);
  }
  b.face(glass,[-.91,.95,1.27],[.91,.95,1.27],[.73,1.75,.62],[-.73,1.75,.62]);
  b.face(glass,[-.91,.95,-1.38],[.91,.95,-1.38],[.72,1.75,-1.06],[-.72,1.75,-1.06]);
  b.block(cream,0,1.77,-.17,1.77,.12,2.08);
  b.cylinder(cream,0,1.94,.02,.25,.25);
  b.cylinder(steel,.51,2.29,-.87,1,.026);
  return b.finish();
}

function ferry() {
  const b=paintKit();
  makeHull(b,0x276470);
  b.block(0xfdf1de,0,1.04,-.21,1.91,.78,3.54);
  b.block(0xeb774d,0,1.55,-.21,2.12,.23,3.78);
  b.block(cream,0,1.91,.59,1.43,.61,1.2);
  b.block(glass,0,1.98,1.2,1.44,.33,.04);
  b.block(cream,0,2.25,.61,1.67,.12,1.49);
  for(const s of [-1,1]){
    for(let j=0;j<9;j++)b.block(glass,s*.958,1.16,-1.78+.383*j,.023,.36,.317);
    b.block(glass,s*.72,1.99,.65,.03,.32,.71);
    b.block(steel,s*.52,1.94,-1,.41,.74,.47);
    b.block(copper,s*.52,2.2,-1,.42,.11,.48);
  }
  b.cylinder(steel,0,2.67,.21,.9,.026);
  return b.finish();
}

function headland() {
  const b=paintKit(),rnd=pattern(8429);
  const sides=27;
  let ring=b.ring(0,-2,0,1,.75,sides);
  for(const level of [.24,.64,.99]){
    const radius=1-level*.84;
    const row=ring.map((v,i)=>{
      const a=i*2*Math.PI/sides;
      return [Math.cos(a)*(radius+rnd()*.12)-level*.19,level*(.7+rnd()*.36),Math.sin(a)*radius*.75];
    });
    b.link(level<.5?[0x736461,0x82746a,0x5c5354]:[0x355b55,0x497264,0x536669],ring,row);
    ring=row;
  }
  b.face(0x486459,...ring);
  return b.finish();
}

export function createBayfront({scene,ib,lampMat}) {
  const sailing=sailboat(0xee7146),blue=sailboat(0x2f91a5),boat=launch();
  const boats=[];
  function moor(geometry,x,z,rot,size=1,flat=1) {
    const m=new T.Mesh(geometry,pigment);
    m.position.set(x,-.44,z);m.rotation.y=rot;m.scale.set(size,size*flat,size);
    scene.add(m);boats.push(m);return m;
  }
  moor(boat,-14.2,-133.3,.21,1.13);
  moor(sailing,-36.5,-133,1.02,1.12);
  moor(boat,-5.48,-132,-.28,1.12);
  moor(sailing,-1.5,-143,1.07,1.34);
  moor(blue,32,-150,-1.03,1.23);
  moor(blue,-48,-161,-.64,1.43);
  const packet=moor(ferry(),-34,-180,1.48,4.82,.72);
  const hill=headland();
  for(const [x,z,w,h,d] of [
    [-144,-203,89,27,61],[-76,-217,59,18,64],[-420,-60,80,20,90],
    [100,-211,68,17,57],[350,-285,80,15,55],[500,40,90,26,110],
    [-470,140,90,28,120],[-120,360,130,26,70],[220,350,150,24,70],[480,300,90,22,90]
  ]){
    const island=new T.Mesh(hill,pigment);
    island.scale.set(w,h,d);island.position.set(x,0,z);scene.add(island);
  }
  const beacon=paintKit();
  beacon.cylinder(0x918d82,0,0,0,3.1,7,5.5,10);
  beacon.cylinder(cream,0,4.7,0,6.4,2.6,2.1);
  beacon.cylinder(0xd35843,0,9,0,2.4,2.14,1.9);
  beacon.cylinder(cream,0,12,0,3.7,1.94,1.73);
  beacon.cylinder(steel,0,13.9,0,.49,2.5);
  beacon.cylinder(copper,0,16.53,0,1.68,2.05,.17);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    beacon.cylinder(steel,Math.sin(a)*1.53,14.86,Math.cos(a)*1.53,1.85,.086,.086,5);
  }
  const lighthouse=new T.Mesh(beacon.finish(),pigment);
  lighthouse.position.set(33,0,-204);scene.add(lighthouse);
  const light=new T.Mesh(new T.CylinderGeometry(1.46,1.46,1.86,10),lampMat);
  light.position.set(33,14.9,-204);scene.add(light);
  const bollard=paintKit();
  bollard.cylinder(0x876241,0,.92,0,1.84,.154,.13,8);
  bollard.cylinder(cream,0,1.77,0,.29,.15,.15,8);
  bollard.cylinder(steel,0,1.48,0,.1,.18,.18,8);
  const piling=bollard.finish();
  for(const x of [-8,-10])for(let z=-120;z>=-137;z-=4)ib('pierPost',piling,pigment,x,-.36,z,1,1,1);
  const ring=new T.TorusGeometry(.36,.08,5,20);
  const safety=new T.MeshLambertMaterial({color:0xff6b3b,emissive:0x492910});
  for(const x of [-31.86,-18.14])for(const z of [-124,-136])ib('lifeRings',ring,safety,x,1.03,z,1,1,1,Math.PI/2);
  const bulbs=new T.SphereGeometry(.099,6,4);
  for(const x of [-32,-18]){
    for(const z of [-121,-129,-137])ib('pierLantern',bulbs,lampMat,x,1.55,z,1,1,1);
  }
  return function update(t,camera,tier){
    for(let i=0;i<boats.length;i++){
      const m=boats[i];
      m.visible=camera.position.z<(m===packet?8:-48) && Math.abs(camera.position.x-m.position.x)<tier.scenery+8;
      if(!m.visible)continue;
      m.position.y=-.44+.047*Math.sin(.83*t+i*2.4);
      m.rotation.z=.028*Math.sin(t*.86+i*2.5);
      m.rotation.x=.016*Math.cos(t*1.2+i*2.3);
    }
    // Move the ferry around a gentle offshore turn instead of teleporting on screen.
    const a=t*.017-.22;
    packet.position.x=-17+Math.sin(a)*63;
    packet.position.z=-211+Math.cos(a)*37;
    packet.rotation.y=Math.atan2(63*Math.cos(a),-37*Math.sin(a));
  };
}
