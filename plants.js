import {paintKit,pigment} from './paint-kit.js?v=0.12.0';
import {pattern} from './city-materials.js?v=0.12.0';

// Banded, gently leaning trunks and two whorls of split fronds. A six-blade
// silhouette replaces individual leaflets when the gaps are smaller than a pixel.
function trunk(full) {
  const b=paintKit(),total=full?14:3;
  function section(t,inset=0) {
    const r=.176+.114*(1-t)**3+.03*t*t-inset;
    return b.ring(.17*t*t,t,.085*t,r,r,full?8:5);
  }
  let a=section(0);
  for(let i=0;i<total;i++){
    const t=(i+1)/total;
    if(full) {
      const join=section(t-.011,.011);
      b.link(i%3?0xae8269:0xc59576,a,join);
      a=join;
    }
    const next=section(t);
    b.link(full?0x6e5141:0x98735f,a,next);
    a=next;
  }
  return b.finish();
}
function crown(full) {
  const b=paintKit(),rng=pattern(9126);
  const num=full?14:10;
  for(let i=0;i<num;i++) {
    const high=i>=8;
    const angle=i*2.39996+rng()*.21;
    const l=(high?1.88:2.48)+rng()*.65;
    const drop=(high?-.1:-1.53)+rng()*.57, rise=high?1.12:.66;
    const w=.32+rng()*.17;
    const left=(high?[0x69b377,0x77b864,0x83b85e]:[0x347862,0x328568,0x599851])[i%3];
    const right=(high?[0x4c9a66,0x5b9545,0x67a15b]:[0x206461,0x26705b,0x316a48])[i%3];
    function point(t,edge=0) {
      const wave=Math.sin(Math.PI*t);
      const span=w*edge*Math.pow(Math.max(0,wave),.65);
      const d=t*l+Math.abs(span)*.58;
      const h=rise*wave+t*drop-.43*Math.abs(span);
      return [.17+Math.cos(angle)*d-Math.sin(angle)*span,h,.085+Math.sin(angle)*d+Math.cos(angle)*span];
    }
    const segments=full?10:3;
    for(let j=0;j<segments;j++) {
      const t=j/segments,next=(j+1)/segments;
      const a=point(t),c=point(next);
      for(const side of [-1,1]){
        const b0=point(t,side),b1=point(next-(full && j>0 && j<segments-1 ? .016 : 0),side);
        const color=side===1?left:right;
        if(j===0)b.face(color,a,b1,c);
        else if(j===segments-1)b.face(color,a,b0,c);
        else b.face(color,a,b0,b1,c);
      }
    }
  }
  if (full) {
    b.cylinder(0x706038,.17,-.12,.085,.75,.21,.29,7);
    for(let a=0;a<5;a++){
      const x=.17+Math.cos(a*1.25)*.29,z=.085+Math.sin(a*1.25)*.29;
      const q=b.ring(x,-.24,z,.149,.149,5);
      for(let j=0;j<5;j++) {
        b.face(0x927238,q[j],q[(j+1)%5],[x,-.04,z]);
        b.face(0x74602b,q[j],q[(j+1)%5],[x,-.47,z]);
      }
    }
  }
  return b.finish();
}

function flowers() {
  const b=paintKit(),rng=pattern(12348);
  for(let i=0;i<34;i++){
    const a=i*2.39996,l=.24+rng()*.57,y=.25+rng()*.65;
    const plant=(r,h,dx)=>[Math.cos(a)*r+Math.sin(a)*dx,h,Math.sin(a)*r-Math.cos(a)*dx];
    const start=plant(.04,0,0),spine=plant(.48*l,.78*y,0),end=plant(l,y,0);
    for(const dir of [1,-1]) {
      const blade=plant(.61*l,.63*y,dir*.127);
      const color=dir>0 ? 0x609452 : 0x30725a;
      b.face(color,start,spine,blade);
      b.face(i%7===0?0xf08453:color,blade,spine,end);
    }
  }
  return b.finish();
}
export function createPlants(ib,streetLight) {
  const closeTrunk=trunk(true),farTrunk=trunk(false);
  const leaves=crown(true),silhouette=crown(false);
  const bloom=flowers(),rng=pattern(513);
  function palm(x,z,h) {
    const a=rng()*Math.PI*2,w=.86+rng()*.27;
    streetLight.palm(x,z,h);
    ib('closePalmTrunk',closeTrunk,pigment,x,0,z,1,h,1,a);
    ib('farPalmTrunk',farTrunk,pigment,x,0,z,1,h,1,a);
    ib('closePalmLeaf',leaves,pigment,x,h,z,w,w,w,a);
    ib('farPalmLeaf',silhouette,pigment,x,h,z,w,w,w,a);
  }
  function shrub(x,y,z,w=1) {ib('detailBloom',bloom,pigment,x,y,z,w,w,w,Math.PI*2*rng());}
  return {palm,shrub};
}
