import * as T from './vendor/three.module.min.js?v=0.12.0';
import {paintKit,pigment} from './paint-kit.js?v=0.12.0';
import {pattern} from './city-materials.js?v=0.12.0';

const tenants=[
  ['KELP & SALT','#1e6466','#ffffd9','#60ac9b'],
  ['HONEYCOMB','#993e31','#ffedb7','#f28143'],
  ['TIDE POOL','#374368','#a3eafe','#2c899d'],
  ['SUNSET VINYL','#6e3a4c','#ffdd9b','#e26373'],
  ['LULO  CAFE','#432f26','#fadaad','#d86643'],
  ['JETTY BOOKS','#263f4f','#f1e1be','#739fad'],
  ['WEST WIND','#233c3a','#f4f1c9','#80aa64'],
  ['ORBIT OPTICS','#2e3754','#eecfe6','#686595']
];

// A single pair of atlases holds shop glass, recessed doors, interiors and
// illuminated lettering. Each street-facing bay adds only two triangles.
function makeAtlas() {
  const sheet=()=>{
    const c=document.createElement('canvas');c.width=c.height=1024;
    return c.getContext('2d');
  };
  const ctx=sheet(),light=sheet(),rand=pattern(90272);
  light.fillStyle='#000';light.fillRect(0,0,1024,1024);
  const rect=(p,c,x,y,w,h)=>{p.fillStyle=c;p.fillRect(x,y,w,h);};
  for(let t=0;t<tenants.length;t++){
    const [name,wall,ink,accent]=tenants[t];
    const x=(t%2)*512,y=Math.floor(t/2)*256;
    for(const p of [ctx,light]){p.save();p.translate(x,y);}
    rect(ctx,wall,0,0,512,256);
    rect(ctx,'#152735',12,59,488,192);
    for(let bay=0;bay<5;bay++) {
      const a=18+bay*96,w=91,door=bay===2;
      const glass=ctx.createLinearGradient(a,68,a+15,231);
      glass.addColorStop(0,'#75999e');glass.addColorStop(.42,'#305164');glass.addColorStop(1,'#152834');
      rect(ctx,glass,a,69,w,door?171:143);
      const glow=light.createLinearGradient(a,69,a,210);
      glow.addColorStop(0,ink);glow.addColorStop(.24,'#986347');glow.addColorStop(1,'#221625');
      rect(light,glow,a,69,w,door?171:143);
      if(door) {
        rect(ctx,ink,a-2,65,95,5);
        rect(ctx,ink,a+5,154,4,38);
        rect(ctx,wall,a+25,109,43,22);rect(ctx,ink,a+28,112,37,16);
        rect(ctx,accent,a+32,117,28,6);
        rect(ctx,'#9ba6aa',a+2,222,87,15);
      } else {
        // Shelves, pendants and silhouettes vary within the same shop.
        for(let j=0;j<3;j++){
          const shelfY=151+j*25;
          rect(ctx,'#20252c',a+6,shelfY,w-13,4);
          rect(light,'#000',a+6,shelfY,w-13,4);
          for(let k=0;k<8;k++){
            const h=5+rand()*14;
            const color=[ink,accent,wall,'#bdd3c3','#912e31'][Math.floor(rand()*5)];
            rect(ctx,color,a+7+k*9,shelfY-h,5+rand()*4,h);
            rect(light,'#231211',a+7+k*9,shelfY-h,7,h);
          }
        }
        rect(ctx,'#133045',a+26,68,1.9,33);
        for(const p of [ctx,light]) {
          p.fillStyle=p===ctx?ink:'#ffdfa2';p.beginPath();p.ellipse(a+27,101,10,6,0,0,Math.PI*2);p.fill();
        }
        rect(ctx,ink,a-1,213,w+2,5);
        rect(ctx,wall,a,220,w,25);
      }
      ctx.fillStyle='#cae9ed24';ctx.beginPath();
      ctx.moveTo(a,161);ctx.lineTo(a+55,69);ctx.lineTo(a+85,69);ctx.lineTo(a,206);ctx.fill();
      rect(ctx,'#132938a2',a,69,w,13);
      for(const p of [ctx,light])rect(p,p===ctx?'#172438':'#000',a,92,w,4);
    }
    for(const p of [ctx,light]) {
      rect(p,accent,6,4,500,4);rect(p,ink,15,51,482,2);
      p.font='900 39px system-ui, sans-serif';
      p.fillStyle=ink;p.textAlign='center';p.textBaseline='middle';
      p.fillText(name,256,28,410);
      for(const base of [26,455])for(let j=0;j<3;j++)rect(p,accent,base,18+j*9,30-j*6,4);
      p.restore();
    }
  }
  function texture(p) {
    const tex=new T.CanvasTexture(p.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=3;
    return tex;
  }
  return new T.MeshLambertMaterial({map:texture(ctx),emissive:0xffeedb,
    emissiveMap:texture(light),emissiveIntensity:.05});
}

function canopy(tenant) {
  const kit=paintKit();
  const shade=tenant%3===0;
  const n=shade?10:1;
  for(let i=0;i<n;i++){
    const a=i/n-.5,b=(i+1)/n-.5;
    const tint=shade && i%2 ? 0xfff0d1:tenants[tenant][3];
    kit.face(tint,[a,0,0],[b,0,0],[b,-.255,.77],[a,-.255,.77]);
    kit.face(tint,[a,-.255,.77],[b,-.255,.77],[b,-.395,.77],[a,-.395,.77]);
  }
  for(const x of [-.5,.5])kit.face(tenants[tenant][3],[x,0,0],[x,-.38,0],[x,-.38,.77],[x,-.255,.77]);
  return kit.finish();
}

export function makeFrontages({scene,ib,unit,palette,streetLight}) {
  const random=pattern(3843);
  const fabric=tenants.map((_,i)=>canopy(i));
  const position=[],uv=[],indices=[],material=makeAtlas();
  function frontage(x,z,angle,length,idx,height) {
    const n=length>13?2:1;
    const w=(length-.48)/n,dx=Math.cos(angle),dz=-Math.sin(angle);
    for(let p=0;p<n;p++) {
      const shop=(idx+3*p)%8;
      const offset=(p-(n-1)*.5)*w;
      const cx=x+dx*offset-dz*.075,cz=z+dz*offset+dx*.075;
      const half=(w-.32)*.5,bottom=.265,top=2.96;
      const l=cx-dx*half,r=cx+dx*half,f=cz-dz*half,b=cz+dz*half;
      const i=position.length/3,u=shop%2*.5,v=1-Math.floor(shop/2)*.25;
      position.push(l,bottom,f,r,bottom,b,r,top,b,l,top,f);
      uv.push(u+.002,v-.249,u+.498,v-.249,u+.498,v-.001,u+.002,v-.001);
      indices.push(i,i+1,i+2,i,i+2,i+3);
      if(shop%4!==1 && height>=4) {
        ib('shopAwning'+shop,fabric[shop],pigment,cx,2.41,cz,2*half,.94,.93,angle);
      }
      streetLight.lamp(cx-dz*.69,cz+dx*.69,3.75);
      if(height>9 && (shop===1||shop===5||shop===7)) {
        // Offset balcony slabs, coloured rails and dividers on selected blocks.
        for(let y=5.82;y<Math.min(height-1.4,15);y+=3.06){
          const bar=(py,depth,width,h,d,offset,paint)=>ib('trimBalcony'+paint.uuid,unit,paint,
            cx-dz*depth+dx*offset,py,cz+dx*depth+dz*offset,width,h,d,angle);
          bar(y,.48,half*1.5,.138,.95,0,palette.white);
          bar(y+.85,.88,half*1.46,.063,.07,0,palette.dark);
          bar(y+.42,.88,half*1.46,.045,.07,0,palette.dark);
          for(let j=-2;j<=2;j++)bar(y+.43,.88,.06,.89,.08,half*j*.36,palette.dark);
        }
      }
    }
  }
  function add(x,z,w,d,h,i) {
    if(h<3.45)return;
    const middleX=Math.round((x-18)/36)*36+18;
    const tower=w>15;
    if(!tower){
      frontage(x,z-d/2,Math.PI,w,i,h);
      frontage(x,z+d/2,0,w,i+2,h);
    }
    if(x<middleX||tower)frontage(x-w/2,z,-Math.PI/2,d,i+1,h);
    if(x>middleX||tower)frontage(x+w/2,z,Math.PI/2,d,i+5,h);
    if(h>16 && !tower) {
      const fins=(i%3)+2;
      for(let j=0;j<fins;j++){
        const bx=x+(j/(fins-1)-.5)*(w-.58);
        ib('outerFin'+(i%2),unit,i%2?palette.white:palette.dark,bx,(h+3)/2,z-d/2-.088,.19,h-2.42,.25);
      }
    }
    if(h>9&&i%3){
      for(let j=0;j<2;j++){
        const ox=x+(random()-.5)*w*.45,oz=z+(random()-.5)*d*.59;
        ib('roofTank',unit,palette.dark,ox,h+1,oz,2.1,1.7,1.62);
        ib('roofCap',unit,palette.white,ox,h+1.87,oz,2.22,.18,1.74);
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();scene.add(new T.Mesh(g,material));
  }
  return {add,finish,light(t){material.emissiveIntensity=.052+t*1.33;}};
}
