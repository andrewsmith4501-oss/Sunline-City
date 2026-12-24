import * as T from './vendor/three.module.min.js?v=0.15.0';

// Use a separate stream for cosmetic details so vehicles and collision layouts stay stable.
export function pattern(seed) {
  return () => ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
function sheet(width,height=width) {
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
}
function map(canvas,repeat=1) {
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(repeat,repeat);
  texture.anisotropy=8;
  return texture;
}
function noise(ctx,rng,amount,alpha,scale=2) {
  for (let i=0;i<amount;i++) {
    const light=rng()>.45;
    ctx.fillStyle=light?'#f2eeeb':'#1e2b3a';
    ctx.globalAlpha=alpha*(.22+.78*rng());
    ctx.fillRect(rng()*ctx.canvas.width,rng()*ctx.canvas.height,.6+rng()*scale,.6+rng()*scale);
  }
  ctx.globalAlpha=1;
}
function line(ctx,color,w,x,z,xx,zz) {
  ctx.beginPath();
  ctx.strokeStyle=color;ctx.lineWidth=w;
  ctx.moveTo(x,z);ctx.lineTo(xx,zz);ctx.stroke();
}

// Six original facade families. Reflections, trim, shade and lit rooms occupy
// two small repeating maps, leaving only two triangles per wall at all distances.
const styles=[
  ['#f1cfad','#97b5ad','#435d67','#193f53','#70a4b5'],
  ['#8faeb0','#e4ddc1','#3b6066','#15404b','#85b9c3'],
  ['#e79777','#ffdfaa','#82483e','#27404f','#66959e'],
  ['#e7e0cd','#69949c','#395267','#233654','#7692b3'],
  ['#507888','#a3cdc2','#1b4154','#173450','#558a9a'],
  ['#daa995','#7e6868','#6b5362','#2c4155','#97a4b0']
];
function facadeMaps(index) {
  const [wall,trim,dark,windowLow,windowHigh]=styles[index];
  const ctx=sheet(512),emit=sheet(512),rand=pattern(81321+index);
  ctx.fillStyle=wall;ctx.fillRect(0,0,512,512);
  noise(ctx,rand,22000,.068);
  emit.fillStyle='#000';emit.fillRect(0,0,512,512);
  const wide=index===4||index===1;
  for (let floor=0;floor<4;floor++) {
    const y=floor*128;
    ctx.fillStyle=trim;ctx.fillRect(0,y,512,6);
    ctx.fillStyle='#172f4238';ctx.fillRect(0,y+6,512,4);
    ctx.fillStyle='#fff6da99';ctx.fillRect(0,y,512,1.5);
    for(let room=0;room<4;room++) {
      const x=room*128;
      const a=x+(wide?7:20),b=y+(wide?14:24),w=wide?114:88,h=wide?91:70;
      // Recessed casement with an offset sill and a hard-edged sun shadow.
      ctx.fillStyle=trim;ctx.fillRect(a-5,b-5,w+10,h+12);
      ctx.fillStyle=dark;ctx.fillRect(a-2,b-2,w+4,h+5);
      const glass=ctx.createLinearGradient(a,b,a+w*.33,b+h);
      glass.addColorStop(0,windowHigh);glass.addColorStop(.58,windowLow);glass.addColorStop(1,dark);
      ctx.fillStyle=glass;ctx.fillRect(a+2,b+2,w-4,h-3);
      const lit=rand()<.34;
      const glow=rand()<.8?'#ffcb80':'#7fd6d2';
      if (lit) {
        const light=emit.createLinearGradient(0,b,0,b+h);
        light.addColorStop(0,glow);light.addColorStop(1,'#865738');
        emit.fillStyle=light;emit.fillRect(a+3,b+5,w-6,h-10);
      }
      const blind=rand()<.38?Math.floor(rand()*h*.67)+4:0;
      if (blind) {
        ctx.fillStyle='#cabba6c2';ctx.fillRect(a+2,b+3,w-4,blind);
        emit.fillStyle='#35251e';emit.fillRect(a+2,b+3,w-4,blind);
        for(let row=3;row<blind;row+=5)line(ctx,'#43302f50',2,a+2,b+row,a+w-3,b+row);
      }
      ctx.fillStyle='#0f253965';ctx.fillRect(a,b,w,7);ctx.fillRect(a,b,6,h);
      ctx.fillStyle='#d2ffff2b';
      ctx.beginPath();ctx.moveTo(a+9,b+h-6);ctx.lineTo(a+w*.54,b+7);
      ctx.lineTo(a+w*.76,b+7);ctx.lineTo(a+w*.31,b+h-6);ctx.fill();
      for (const c of [ctx,emit]) {
        c.fillStyle=c===ctx?dark:'#000';
        c.fillRect(a+w*.52,b,3,h);
        c.fillRect(a,b+h*.68,w,3);
        if (wide) c.fillRect(a+w*.25,b,3,h);
      }
      ctx.fillStyle='#18273555';ctx.fillRect(a-6,b+h+6,w+10,6);
      ctx.fillStyle=trim;ctx.fillRect(a-6,b+h+2,w+12,5);
      ctx.fillStyle='#fff7d6ba';ctx.fillRect(a-6,b+h+2,w+12,1.6);
      if (index===2 || index===3) {
        line(ctx,'#1d2c3c33',1.8,x+2,y+6,x+2,y+126);
        line(ctx,'#fff3d96e',1,x+4,y+6,x+4,y+126);
      }
    }
  }
  return new T.MeshLambertMaterial({
    map:map(ctx.canvas),emissive:0xffffff,emissiveMap:map(emit.canvas),
    emissiveIntensity:.08,vertexColors:true
  });
}
export function makeFacades(scene) {
  const groups=styles.map(()=>({positions:[],uv:[],colors:[],index:[]}));
  const materials=[];
  function wall(g,x,z,xx,zz,bottom,top,seed) {
    const i=g.positions.length/3;
    const u0=(seed%4)/4,v0=(seed%3)/4;
    const u1=u0+Math.max(1,Math.floor(Math.hypot(x-xx,z-zz)/2.35))*.25;
    const v1=v0+Math.max(1,Math.round((top-bottom)/2.95))*.25;
    g.positions.push(x,bottom,z,xx,bottom,zz,xx,top,zz,x,top,z);
    g.uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
    g.colors.push(.69,.69,.75,.69,.69,.75,1,1,1,1,1,1);
    g.index.push(i,i+1,i+2,i,i+2,i+3);
  }
  function add(x,z,width,depth,h,idx) {
    const style=h>=20 ? (idx%3===0?3:4) : idx%styles.length;
    const g=groups[style],a=x-width/2,b=x+width/2,c=z-depth/2,d=z+depth/2;
    const bottom=h>6?3.05:.46,top=h-.16;
    if (top-bottom<1.25) return;
    wall(g,a,d+.055,b,d+.055,bottom,top,idx);
    wall(g,b,c-.055,a,c-.055,bottom,top,idx+1);
    wall(g,b+.055,d,b+.055,c,bottom,top,idx+2);
    wall(g,a-.055,c,a-.055,d,bottom,top,idx+3);
  }
  function finish() {
    groups.forEach((g,i)=>{
      if(!g.index.length)return;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(g.positions,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));
      geo.setAttribute('color',new T.Float32BufferAttribute(g.colors,3));
      geo.setIndex(g.index);geo.computeVertexNormals();
      const mat=facadeMaps(i);
      materials.push(mat);
      scene.add(new T.Mesh(geo,mat));
    });
  }
  return {add,finish,light(dusk){for(const m of materials)m.emissiveIntensity=.025+dusk*1.16;}};
}

export function groundSurfaces(palette) {
  const rand=pattern(45235);
  const road=sheet(512);
  road.fillStyle='#536169';road.fillRect(0,0,512,512);
  noise(road,rand,64000,.216,1.2);
  for(let i=0;i<6;i++){
    let x=rand()*512,y=rand()*512;
    for(let j=0;j<12;j++){
      const xx=x+rand()*12-4,yy=y+rand()*17;
      line(road,'#1c2b376a',1.9,x,y,xx,yy);
      line(road,'#baced028',.8,x-1,y,xx-1,yy);
      x=xx;y=yy;
    }
  }
  palette.asphalt.color.setHex(0xe3e6ee);
  palette.asphalt.map=map(road.canvas,24);
  const walk=sheet(384);
  walk.fillStyle='#dfd8c7';walk.fillRect(0,0,384,384);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
    const x=i*96,y=j*96;
    walk.fillStyle=rand()>.5?'#7168611b':'#fffefa36';
    walk.fillRect(x,y,96,96);
    line(walk,'#7d7a729a',1.8,x,y,x+96,y);
    line(walk,'#7d7a729a',1.8,x,y,x,y+96);
    line(walk,'#fffde9a6',1.6,x+2,y+2,x+96,y+2);
    line(walk,'#fffde9a6',1.6,x+2,y+2,x+2,y+96);
  }
  noise(walk,rand,38000,.095);
  palette.sidewalk.color.setHex(0xf7f1ee);
  palette.sidewalk.map=map(walk.canvas,5);
  const grass=sheet(256);
  grass.fillStyle='#acc48a';grass.fillRect(0,0,256,256);
  noise(grass,rand,20000,.23);
  palette.grass.color.setHex(0xb8e4d2);
  palette.grass.map=map(grass.canvas,6);
  const wood=sheet(128,512);
  wood.fillStyle='#cea57a';wood.fillRect(0,0,128,512);
  for(let i=0;i<170;i++) {
    const x=rand()*128,y=rand()*440;
    line(wood,i%3?'#604a4033':'#ffefa540',rand()*2.8,x,y,x+rand()*2,y+24+rand()*115);
  }
  noise(wood,rand,12500,.095);
  for(const y of [6,506])for(const x of [13,115]) {
    wood.fillStyle='#776650';wood.beginPath();wood.arc(x,y,3.2,0,Math.PI*2);wood.fill();
  }
  palette.wood.color.setHex(0xe8d5ba);
  palette.wood.map=map(wood.canvas);
}
