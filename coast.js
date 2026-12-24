import * as T from './vendor/three.module.min.js?v=0.10.0';

// A deterministic 64 KiB tile feeds the cloud, ripple and star shaders.
function noiseTile() {
  const pixels=new Uint8Array(256*256);
  let seed=9182769;
  for(let i=0;i<pixels.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=seed>>>24;
  }
  const map=new T.DataTexture(pixels,256,256,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const skyVertex=`
varying vec3 ray;
void main(){
  ray=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position.z=gl_Position.w;
}`;
const shared=`
uniform sampler2D tile;
uniform vec3 zenith,haze,cloud,diskColor,diskDir;
uniform float seconds,dark,detail;
float sampleTile(vec2 p){return texture2D(tile,p/256.).r;}
vec3 skyGradient(vec3 ray){
  float altitude=pow(clamp(ray.y+.018,0.,1.),.54);
  float glow=pow(max(dot(ray,diskDir),0.),9.);
  return mix(haze,zenith,altitude)+diskColor*glow*(.38-.31*dark);
}`;
const skyFragment=shared+`
varying vec3 ray;
void main(){
  vec3 dir=normalize(ray);
  vec3 col=skyGradient(dir);
  float proximity=max(dot(dir,diskDir),0.);
  if(dir.y>.01 && detail>.5) {
    vec2 p=dir.xz/(dir.y+.12)*vec2(2.8,4.1);
    p.x+=seconds*.022;
    float density=sampleTile(p)*.56+sampleTile(p*2.8)*.31+sampleTile(p*6.7)*.13;
    float cover=smoothstep(.52,.68,density)*smoothstep(.01,.16,dir.y);
    vec3 underside=mix(cloud,cloud*.6,smoothstep(.52,.8,density))+diskColor*pow(proximity,3.)*.34*(1.-dark);
    col=mix(col,underside,cover*.7);
  }
  if(dark>.1 && dir.y>.04){
    vec2 stars=dir.xz/(dir.y+.5)*235.;
    float shine=sampleTile(floor(stars)+vec2(.5));
    float point=1.-smoothstep(.07,.25,length(fract(stars)-.5));
    col+=vec3(.72,.87,1.)*point*step(.989,shine)*dark*smoothstep(.04,.35,dir.y);
  }
  float radius=mix(.031,.023,dark);
  float sun=1.-smoothstep(radius-.0015,radius+.0015,length(dir-diskDir));
  col+=diskColor*pow(proximity,180.)*mix(.62,.11,dark);
  col=mix(col,diskColor*1.37,sun);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;

const waterVertex=`
uniform float seconds,detail;
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  float wave=sin(world.z*.86+world.x*.18+seconds*.85);
  wave+=.43*sin(world.z*1.53-world.x*.41+seconds*1.36);
  world.y+=wave*mix(.024,.066,detail*.5);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const waterFragment=shared+`
varying vec3 world;
uniform vec3 deep,shallows;
void main(){
  vec3 view=normalize(cameraPosition-world);
  float distanceToEye=distance(cameraPosition,world);
  float shore=max(0.,-world.z-126.);
  vec2 point=world.xz;
  float t=seconds*.68;
  vec2 flow=point*vec2(.47,1.6)+vec2(t,-t*.56);
  float ripple=sampleTile(flow)-.5;
  float chop=sampleTile(flow*1.63-vec2(t*.87,t))-.5;
  if(detail>1.5) ripple+=.34*(sampleTile(flow*4.2+vec2(0.,t))-.5);
  vec2 slopes=vec2(.17*chop+.03*sin(point.x+t),.14*ripple+.052*cos(point.y*.86+t+point.x*.18));
  vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
  vec3 reflected=reflect(-view,normal);
  float fresnel=.07+.78*pow(1.-max(0.,dot(view,normal)),4.);
  float glitter=max(dot(reflected,diskDir),0.);
  float shine=pow(glitter,290.)+pow(glitter,54.)*.18;
  vec3 base=mix(shallows,deep,smoothstep(.4,33.,shore+ripple*3.))*max(.5,.96+.27*ripple);
  vec3 color=mix(base,skyGradient(reflected),fresnel*.82)+diskColor*shine*mix(1.75,.55,dark)*mix(1.,.3,smoothstep(40.,180.,distanceToEye));
  float line=shore+.53*sin(point.x*.29+t)+.5*ripple+.36*sin(2.*t);
  float foam=(1.-smoothstep(.08,.62,abs(line-1.)))+(1.-smoothstep(.03,.19,abs(line-3.4)))*.3;
  color=mix(color,mix(vec3(.79,.96,.93),vec3(.06,.16,.22),dark),foam*.78*(1.-smoothstep(55.,165.,distanceToEye)));
  color=mix(color,haze,smoothstep(40.,270.,distanceToEye)*.94);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`;

// Each stop describes the horizon, zenith, clouds, sun, shallows, deep water,
// sky bounce, ground bounce, key light, direct intensity, ambient intensity and night blend.
const stops=[
  [0,0x374664,0x09132c,0x343d5b,0xc9e9ff,0x174a5a,0x0a233a,0x869ad0,0x646581,0x8bb7ff,1.02,1.19,1],
  [5,0x675e80,0x112044,0x5c5e79,0xc9e9ff,0x1d5163,0x0d344e,0x96adda,0x716c84,0x9db5f2,1.15,1.3,.93],
  [6,0xf0a083,0x516995,0xffd6b9,0xffdd91,0x4c9e9c,0x275e76,0xffd8bd,0x9b8d95,0xff9961,2.35,1.67,.3],
  [8,0xffdbb6,0x3b95bf,0xfff8e4,0xfff2aa,0x54cec1,0x1e7491,0xd7f2ff,0x83a3ac,0xffd89e,2.75,2.05,0],
  [12,0xb8e4e7,0x246baa,0xffffff,0xfffde8,0x58d6c0,0x157399,0xc5e7ff,0x80a1ac,0xfff1d2,3.05,2.16,0],
  [16,0xffd7b0,0x4588b3,0xfff1d9,0xfff5dc,0x55c7bb,0x237a93,0xd9eaff,0x82a0aa,0xffdfad,2.9,2.0,0],
  [17.7,0xffac83,0x42699b,0xffdebf,0xffe6a4,0x45b2aa,0x306783,0xffe1ca,0x7695a7,0xffbb82,2.68,1.89,.06],
  [18.45,0xef837a,0x3b487e,0xffba98,0xffd27d,0x387f89,0x304e73,0xffc39d,0x938390,0xff8b57,1.84,1.66,.47],
  [19.6,0x836a8b,0x171f4d,0x946683,0xcde3ff,0x295775,0x153655,0xb3bdec,0x7e7599,0x89acff,1.12,1.45,.93],
  [22,0x374664,0x09132c,0x343d5b,0xc9e9ff,0x174a5a,0x0a233a,0x869ad0,0x646581,0x8bb7ff,1.02,1.19,1]
].map(row=>row.map((v,i)=>i>=1&&i<=9?new T.Color(v):v));

export function worldHour(time, gameSeconds) {
  if (time==='day') return 12.3;
  if (time==='sunset') return 17.7;
  if (time==='night') return 22;
  return (17.7+gameSeconds/75)%24;
}
export function clockText(hour) {
  const minutes=Math.floor(hour*60+.00001)%1440;
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}

export function createCoast({scene,sun,hemi,rim}) {
  const values={
    seconds:{value:0},dark:{value:0},detail:{value:1},
    tile:{value:noiseTile()},diskDir:{value:new T.Vector3()},
    zenith:{value:new T.Color()},haze:{value:new T.Color()},
    cloud:{value:new T.Color()},diskColor:{value:new T.Color()},
    shallows:{value:new T.Color()},deep:{value:new T.Color()}
  };
  const sky=new T.Mesh(new T.SphereGeometry(400,28,16),new T.ShaderMaterial({
    uniforms:values,vertexShader:skyVertex,fragmentShader:skyFragment,
    side:T.BackSide,depthWrite:false,toneMapped:false
  }));
  sky.renderOrder=100;
  // Concentrate wave vertices where the waterline and boat hulls meet.
  const geometry=new T.PlaneGeometry(710,360,90,28);
  geometry.rotateX(-Math.PI/2);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const f=(180-pos.getZ(i))/360;
    pos.setZ(i,180-f*f*360);
    const x=pos.getX(i)/355;
    pos.setX(i,355*x*(.38+.62*x*x));
  }
  const water=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:values,vertexShader:waterVertex,fragmentShader:waterFragment,
    toneMapped:false,side:T.DoubleSide
  }));
  water.position.set(0,-.47,-299);
  const apron=new T.PlaneGeometry(940,770,8,5);
  apron.rotateX(-Math.PI/2);
  const farWater=new T.Mesh(apron,water.material);
  farWater.position.set(0,-.61,265.6);
  // Draw opaque streets and hulls first. Their depth rejects hidden water
  // fragments before the ripple and reflection shader has to run.
  water.renderOrder=farWater.renderOrder=80;
  scene.add(sky,water,farWater);
  const frustum=new T.Frustum(),matrix=new T.Matrix4();
  const apronBounds=new T.Box3(new T.Vector3(-470,-.8,-119.4),new T.Vector3(470,-.4,650.6));
  const bounds=new T.Box3(new T.Vector3(-355,-.66,-479),new T.Vector3(355,.1,-119));
  function position(camera){
    sky.position.copy(camera.position);
    camera.updateMatrixWorld();
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    water.visible=frustum.intersectsBox(bounds);
    farWater.visible=frustum.intersectsBox(apronBounds);
  }
  const colors=[values.haze.value,values.zenith.value,values.cloud.value,values.diskColor.value,
    values.shallows.value,values.deep.value,hemi.color,hemi.groundColor,sun.color];
  let hour=17.7;
  function update(t,time,detail) {
    values.seconds.value=t;
    values.detail.value=detail;
    hour=worldHour(time,t);
    let index=0;
    while(index<stops.length-2 && stops[index+1][0]<hour) index++;
    const a=stops[index],b=stops[index+1];
    const f=T.MathUtils.clamp((hour-a[0])/(b[0]-a[0]),0,1);
    colors.forEach((v,i)=>v.copy(a[i+1]).lerp(b[i+1],f));
    sun.intensity=T.MathUtils.lerp(a[10],b[10],f);
    hemi.intensity=T.MathUtils.lerp(a[11],b[11],f);
    const dark=values.dark.value=T.MathUtils.lerp(a[12],b[12],f);
    rim.intensity=.27+dark*.34;
    const phase=(hour-6)*Math.PI/12,day=Math.sin(phase),azimuth=Math.cos(phase);
    const moon=hour>=19 || hour<5.7;
    values.diskDir.value.set(-azimuth*.25,moon ? .36 : day+.086,moon ? -.92 : azimuth*.92).normalize();
    sun.position.set(-azimuth*56,49+Math.max(0,day)*73,azimuth*88-30);
    scene.background.copy(values.haze.value);
    scene.fog.color.copy(values.haze.value);
    scene.fog.density=.0043+dark*.0024;
    return dark;
  }
  return {position,update,get hour(){return hour;},get dark(){return values.dark.value;}};
}
