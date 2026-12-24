import * as T from './vendor/three.module.min.js?v=0.17.0';
import {onBridge,onRoad,RUNWAY,EASTPORT_BLOCKS,DOCKS} from './island.js?v=0.17.0';

export function floorAt(x,z) {
  if (onBridge(x,z)) {
    // The canal bridge arches (0.14) so a jet ski fits underneath;
    // the south bridge stays a flat deck over the canal strip.
    if (z > -115 && z < -101) {
      const f = Math.max(0, Math.min(1, (x - 166) / 28));
      return .03 + 1.18 * Math.sin(Math.PI * f);
    }
    return .35;
  }
  if (x>=RUNWAY[0]&&x<=RUNWAY[2]&&z>=RUNWAY[1]&&z<=RUNWAY[3]) return .06;
  if (z < -119 && x > -32.5 && x < -17.5) return .407;
  if (DOCKS.some(([x0,z0,x1,z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) return .38;
  if (Math.abs(x)>122 || z>122) {
    if (z < -113.5) return z > -118.5 ? .3 : 0;
    if (EASTPORT_BLOCKS.some(([x0,z0,x1,z1])=>x>x0&&x<x1&&z>z0&&z<z1)) return .11;
    return onRoad(x,z) ? .03 : 0;
  }
  if (z < -113.5 && z > -118.5) return .3;
  if (z < -115) return 0;
  const blockX=Math.abs(x-Math.round(x/36)*36);
  const blockZ=Math.abs(z-Math.round(z/36)*36);
  if (Math.abs(x)>103 || Math.abs(z)>103 || blockX<=5 || blockZ<=5) return 0;
  if (blockX<6 || blockZ<6) return .22;
  const near=(a,b)=>Math.abs(x-a)<12 && Math.abs(z-b)<12;
  if (near(-54,-54)) return .4;
  if (near(54,54)) return .475;
  if (near(-90,90)) return .455;
  if (near(18,18)) return .365;
  if (near(-18,-90)) return Math.min(Math.abs(x+18),Math.abs(z+90))<1.2 ? .45 : .34;
  return .22;
}

// Each nearby moving object uses one translucent patch. Anchor the shoe
// contact at the feet, then stretch its soft silhouette away from the sun.
export function makeMovingShadows() {
  const quad=new T.PlaneGeometry(1,1);quad.rotateX(-Math.PI/2);
  const cast=[];
  function make(automobile) {
    const tile=document.createElement('canvas');tile.width=128;tile.height=192;
    const ctx=tile.getContext('2d');
    const spot=(x,y,w,h,strength)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(w,h);
      const fill=ctx.createRadialGradient(0,0,.12,0,0,1);
      fill.addColorStop(0,'rgba(4,12,23,'+strength+')');
      fill.addColorStop(.52,'rgba(7,17,26,'+strength*.53+')');
      fill.addColorStop(1,'rgba(7,17,30,0)');
      ctx.fillStyle=fill;ctx.fillRect(-1,-1,2,2);ctx.restore();
    };
    if(automobile) {
      spot(64,96,64,96,.78);
      ctx.fillStyle='#040d1d9c';ctx.shadowColor='#051427ab';ctx.shadowBlur=11;
      if(ctx.roundRect){ctx.beginPath();ctx.roundRect(30,36,68,123,13);ctx.fill();}
      else ctx.fillRect(30,36,68,123);
      for(const x of [31,97])for(const y of [56,137])spot(x,y,15,23,.86);
    } else {
      spot(64,42,59,23,.72);
      for(const x of [55,73])spot(x,42,18,11,.82);
      ctx.lineCap='round';ctx.strokeStyle='#0a162667';ctx.fillStyle='#07183372';
      ctx.shadowColor='#04112675';ctx.shadowBlur=5;
      ctx.beginPath();ctx.lineWidth=11;
      for(const s of [-1,1]) {
        ctx.moveTo(64+s*10,43);ctx.lineTo(64+s*6,96);
        ctx.moveTo(64+s*21,98);ctx.lineTo(64+s*16,129);
      }
      ctx.stroke();
      ctx.beginPath();ctx.ellipse(64,111,17,30,0,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.ellipse(64,148,11,14,0,0,Math.PI*2);ctx.fill();
    }
    const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map,transparent:true,toneMapped:false,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1});
    m.userData.shadow=true;
    return m;
  }
  const person=make(false),car=make(true);
  function attach(g,w,d) {
    const roller=w>2;
    const q=new T.Mesh(quad,roller?car:person);
    q.position.y=.085;q.position.z=.06;q.scale.set(w,1,d);g.add(q);
    if (!roller)cast.push(q);
    return q;
  }
  function aim(sun,dark,real=0) {
    const {x,y,z}=sun.position;
    const direction=Math.atan2(-x,-z);
    const depth=1.56+Math.min(2.56,1.35*Math.hypot(x,z)/y)*(1-dark*.82);
    const origin=depth*(.5-42/192);
    person.opacity=(.87-.15*dark)*(1-real*.5);car.opacity=1-real*.45;
    for(const q of cast){
      if(!q.visible||!q.parent.visible)continue;
      const angle=direction-q.parent.rotation.y;
      q.rotation.y=angle;q.scale.z=depth;
      q.position.x=Math.sin(angle)*origin;q.position.z=Math.cos(angle)*origin;
    }
  }
  return {attach,aim};
}

// Project a static shade and light atlas onto streets, raised paving and planting.
// One lookup provides directional shade, contact darkening and warm lamp pools.
// Moving actors have their own small ground shadows.
export function makeStreetLight() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1536;
  const ctx=canvas.getContext('2d'), k=canvas.width/244;
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.scale(k,k);ctx.translate(122,122);
  const texture=new T.CanvasTexture(canvas);
  const night={value:0},realShadow={value:0};
  const lamps=[], contacts=[];
  function building(x,z,w,d,h) {
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2;
    const offset=Math.min(h,26);
    const dx=-offset*.54,dz=offset*.73;
    ctx.save();
    ctx.fillStyle='#bb0000';ctx.shadowColor='#8c0000';ctx.shadowBlur=7;
    ctx.beginPath();ctx.moveTo(l,b);ctx.lineTo(r,b);ctx.lineTo(r,f);
    ctx.lineTo(r+dx,f+dz);ctx.lineTo(l+dx,f+dz);ctx.lineTo(l+dx,b+dz);ctx.closePath();
    ctx.fill();ctx.restore();
    contacts.push({x,z,w,d});
  }
  function palm(x,z,h) {
    ctx.save();
    ctx.translate(x,z);
    ctx.strokeStyle='#980000';ctx.lineCap='round';ctx.lineWidth=.37;
    const a=-h*.55,b=h*.71;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(a,b);ctx.stroke();
    ctx.translate(a,b);ctx.fillStyle='#a80000';ctx.scale(1,1.22);
    for(let i=0;i<9;i++) {
      ctx.rotate(Math.PI*2/9);
      const length=1.9+.44*Math.sin(i*2.3+x);
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.quadraticCurveTo(length*.58,.5,length,.12);
      ctx.quadraticCurveTo(length*.48,-.39,0,0);
      ctx.fill();
    }
    ctx.restore();
  }
  function lamp(x,z,r=5.9){lamps.push({x,z,r});}
  function finish() {
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    // Green is reserved for short-range ambient occlusion at the foot of walls.
    ctx.shadowColor='#00d500';ctx.shadowBlur=13;
    for(const {x,z,w,d} of contacts){
      ctx.fillStyle='#005900';
      ctx.fillRect(x-w/2,z-d/2,w,d);
    }
    ctx.shadowBlur=0;
    ctx.shadowColor='transparent';
    for (const {x,z,r} of lamps) {
      const glow=ctx.createRadialGradient(x,z,0,x,z,r);
      glow.addColorStop(0,'#0000ff');glow.addColorStop(.27,'#0000b5');
      glow.addColorStop(1,'#000000');
      ctx.fillStyle=glow;ctx.fillRect(x-r,z-r,2*r,2*r);
    }
    ctx.restore();texture.needsUpdate=true;
  }
  function apply(...materials) {
    for (const m of new Set(materials)) {
      m.userData.ground=true;
      m.customProgramCacheKey=()=> 'sunline-ground-light-v1';
      m.onBeforeCompile=shader=>{
        shader.uniforms.sunlineStreet={value:texture};
        shader.uniforms.sunlineNight=night;shader.uniforms.sunlineReal=realShadow;
        shader.vertexShader='varying vec2 streetUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          vec4 streetP=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            streetP=instanceMatrix*streetP;
          #endif
          vec3 roadPoint=(modelMatrix*streetP).xyz;
          streetUV=vec2(roadPoint.x,-roadPoint.z)/244.+.5;
          #include <project_vertex>`);
        shader.fragmentShader=`
          varying vec2 streetUV;
          uniform sampler2D sunlineStreet;
          uniform float sunlineNight,sunlineReal;
        `+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 urban=(streetUV.x<0.||streetUV.x>1.||streetUV.y<0.||streetUV.y>1.)?vec3(0.):texture2D(sunlineStreet,streetUV).rgb;
          float density=urban.r*(1.-sunlineNight*.75)*(1.-sunlineReal*.55)+urban.g*.72;
          outgoingLight*=mix(vec3(1.),vec3(.35,.49,.68),clamp(density,0.,1.));
          outgoingLight+=diffuseColor.rgb*vec3(1.64,1.07,.40)*urban.b*sunlineNight;
          #include <opaque_fragment>`);
      };
    }
  }
  return {building,palm,lamp,finish,apply,light(t,real=0){night.value=t;realShadow.value=real;}};
}
