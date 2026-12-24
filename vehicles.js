import * as T from './vendor/three.module.min.js?v=0.12.0';
import {paintKit} from './paint-kit.js?v=0.12.0';

const tire=0x1d2630,alloy=0xc0c3bb,chrome=0xe7dfc8,black=0x101c28,trim=0x3d4651;
const clear=0xffffff,blue=0x234a63;
const night={value:0},sky={value:new T.Color()},horizon={value:new T.Color()};

// Finish IDs are carried in one vertex attribute. Paint, trim, windows,
// lamps and the four rotating wheels can share a single draw call.
function join(parts){
  const positions=[],colors=[],normals=[],sections=[],index=[];
  parts.forEach((builder,id)=>{
    const g=builder.finish(),base=positions.length/3;
    positions.push(...g.attributes.position.array);
    colors.push(...g.attributes.color.array);
    normals.push(...g.attributes.normal.array);
    for(let i=0;i<g.attributes.position.count;i++)sections.push(id);
    for(const vertex of g.index.array)index.push(base+vertex);
  });
  const geometry=new T.BufferGeometry();
  for(const [name,array,size] of [['position',positions,3],['color',colors,3],['normal',normals,3],['finishId',sections,1]]) {
    geometry.setAttribute(name,new T.Float32BufferAttribute(array,size));
  }
  geometry.setIndex(index);geometry.computeBoundingSphere();
  return geometry;
}

function wheel(b,s,x,z) {
  const rim=(offset,r,count=16)=>Array.from({length:count},(_,j)=>{
    const a=j*Math.PI*2/count;
    return [x+s*offset,.355+Math.cos(a)*r,z+Math.sin(a)*r];
  });
  const inside=rim(-.105,.318),tread=rim(-.078,.355),outside=rim(.076,.355);
  const bevel=rim(.113,.317),lip=rim(.114,.239),hub=rim(.119,.198),cap=rim(.137,.082,10);
  b.link(black,inside,tread);b.link(tire,tread,outside);b.link(0x30333c,outside,bevel);
  b.link(tire,bevel,lip);b.link(alloy,lip,hub);b.face(trim,...hub);
  b.face(chrome,...cap);b.face(black,...inside);
  for(let j=0;j<5;j++){
    const k=Math.round(j*16/5);
    b.face(alloy,hub[k],hub[(k+1)%16],cap[(j*2+2)%10],cap[j*2]);
  }
}

function geometry(type,near) {
  const paint=paintKit(),metal=paintKit(),glass=paintKit(),front=paintKit(),rear=paintKit(),wheels=paintKit();
  const wagon=type===1,sport=type===2;
  const shoulder=wagon ? .915 : sport ? .765 : .855;
  const roof=wagon?1.53:sport?1.314:1.444;
  const body=(z,w,y,h)=>[
    [-w*.86,y,z],[w*.86,y,z],[w,y+.11,z],[w,h-.11,z],
    [w*.935,h,z],[-w*.935,h,z],[-w,h-.11,z],[-w,y+.11,z]
  ];
  const profile=[[-1.97,.825,.318,shoulder-.044],[-1.72,.933,.244,shoulder+.021],
    [-1.23,.95,.249,shoulder+.012],[-.49,.931,.245,shoulder],
    [.745,.931,.245,shoulder],[1.21,.95,.245,shoulder-.01],[1.74,.925,.26,shoulder-.079],
    [1.985,.793,.332,shoulder-.126]];
  const sections=profile.map(r=>body(...r));
  const shade=[0x666f82,0xcbc5bd,0xfbf7f6,clear,clear,clear,0xfbf7f6,0xcbc5bd];
  for(let i=1;i<sections.length;i++)paint.link(shade,sections[i-1],sections[i]);
  paint.face(clear,...sections[0]);paint.face(clear,...sections.at(-1));

  const tail=wagon?-1.825:sport?-1.666:-1.394;
  const back=wagon?-1.57:sport?-.58:-.842;
  const bow=sport ? .23 : .294;
  const sillZ=sport?1.045:.959;
  const rim=[[tail,.805,shoulder-.004],[back,.682,roof-.063],
             [bow,.674,roof-.055],[sillZ,.807,shoulder-.01]];
  const rails=s=>rim.map(([z,x,y])=>[s*x,y,z]);
  const a=rails(1),b=rails(-1);
  glass.face(blue,...a);glass.face(blue,...b);
  glass.face(blue,a[0],b[0],b[1],a[1]);glass.face(blue,a[2],b[2],b[3],a[3]);
  paint.face(clear,a[1],b[1],b[2],a[2]);
  paint.block(0xfbf4eb,0,roof-.024,(back+bow)/2,1.3,.071,bow-back-.024);

  front.block(0xfff0be,0,.573+(shoulder-.855),1.992,1.46,.081,.018);
  rear.block(0xfb3042,0,shoulder-.207,-1.979,1.54,.076,.031);
  metal.block(black,0,.355,1.948,1.691,.114,.14);
  metal.block(black,0,.355,-1.956,1.748,.125,.134);
  metal.block(black,0,.57,1.99,.76,.194,.039);
  metal.block(trim,0,.57,-1.985,.642,.203,.03);
  metal.block(0xffdb8a,0,.56,-2.008,.43,.131,.027);
  if(near) {
    // Hairline rear windscreen seal, demister, stop lamp and a chrome boot lip.
    // These share the body mesh and remain visible from the chase camera.
    const rearEdge=(f,s,margin=0)=>[s*(.805-.123*f-margin),
      shoulder-.004+(roof-.063-shoulder+.004)*f+.005,
      tail+(back-tail)*f-.012];
    for(const f of [.01,.99])metal.rod(black,rearEdge(f,-1),rearEdge(f,1),.022,5);
    for(const s of [-1,1])metal.rod(black,rearEdge(0,s,.067),rearEdge(1,s,.052),.019,5);
    for(const f of [.27,.46,.65])metal.rod(0x365060,rearEdge(f,-1,.076),rearEdge(f,1,.076),.006,4);
    rear.rod(0xf7344b,rearEdge(.085,-1,.58),rearEdge(.085,1,.58),.025,5);
    metal.rod(trim,[-.764,shoulder-.024,-1.96],[.764,shoulder-.024,-1.96],.032,5);
    metal.rod(alloy,[-.753,shoulder-.013,-1.976],[.753,shoulder-.013,-1.976],.012,5);
    for(let j=0;j<6;j++)metal.block(black,(j-2.5)*.052,.565,-2.024,.028,.066,.006);
    for(let i of [-1,1])metal.rod(alloy,[i*.35,.755,-1.991],[0,.727,-2],.011);
    metal.block(chrome,0,.567,2.012,.106,.081,.022);
    if(sport)paint.block(0xf3eee0,0,shoulder+.059,-1.80,1.55,.056,.267);
    if(wagon){
      for(const s of [-1,1])metal.block(trim,s*.555,roof+.038,(back+bow)*.5,.048,.078,bow-back+.13);
    }
  }
  for(const s of [-1,1]){
    const rail=rails(s);
    metal.rod(black,[s*.808,shoulder,tail],[s*.821,shoulder,sillZ],.041,4);
    paint.rod(clear,rail[0],rail[1],wagon ? .088 : .074);
    paint.rod(clear,rail[1],rail[2],.058);
    paint.rod(clear,rail[2],rail[3],.042);
    metal.rod(black,[s*.82,shoulder,-.29],[s*.694,roof-.047,-.26],.048,4);
    front.block(0xfff9da,s*.568,shoulder-.258,1.973,.384,.093,.077);
    rear.block(0xfc384b,s*.619,shoulder-.207,-1.98,.331,.136,.047);
    if(near){
      metal.block(alloy,s*.566,.404,-2.02,.281,.048,.035);
      metal.block(black,s*.566,.404,-2.042,.233,.024,.026);
      rear.block(0xfb5526,s*.828,shoulder-.223,-1.904,.075,.124,.114);
      metal.block(cream,s*.396,shoulder-.205,-2.007,.082,.059,.009);
      metal.rod(trim,[s*.781,shoulder+.105,.625],[s*.981,shoulder+.159,.606],.041);
      paint.block(clear,s*.997,shoulder+.155,.571,.18,.109,.178);
      glass.block(0x78acb6,s*.996,shoulder+.149,.471,.161,.081,.021);
      metal.block(trim,s*.944,.322,0,.05,.089,1.684);
      metal.block(chrome,s*.953,.389,0,.024,.033,1.62);
      for(const z of [-.949,-.135])metal.block(alloy,s*.941,shoulder-.145,z,.033,.032,.167);
      metal.rod(0x394351,[s*.94,shoulder-.05,-.274],[s*.94,.335,-.24],.008,4);
    }
    for(const z of [-1.208,1.208]) {
      if(near){
        wheel(wheels,s,s*.884,z);
        let prev;
        for(let j=0;j<=10;j++){
          const next=[s*.953,.354+Math.sin(j*Math.PI/10)*.384,z+Math.cos(j*Math.PI/10)*.4];
          if(j>0)metal.rod(tire,prev,next,.032,4);
          prev=next;
        }
      } else {
        metal.block(black,s*.861,.345,z,.216,.679,.636);
        metal.block(0x757776,s*.977,.346,z,.052,.384,.39);
      }
    }
  }
  return join([paint,metal,glass,front,rear,wheels]);
}
const cream=0xffd9bf;
function finish(c,uniforms) {
  const paint=new T.MeshPhongMaterial({color:c,vertexColors:true,side:T.DoubleSide,shininess:62,specular:0x232225});
  paint.customProgramCacheKey=()=> 'coastal-coachwork-2';
  paint.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      attribute float finishId;
      varying float part;
      varying vec3 panelPoint;
      uniform float spin;
      mat2 turnWheel(float t) {
        float c=cos(t),s=sin(t);
        return mat2(c,s,-s,c);
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      if(finishId>4.5)objectNormal.yz=turnWheel(spin)*objectNormal.yz;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      part=finishId;
      panelPoint=position;
      if(finishId>4.5){
        vec2 center=vec2(.355,sign(position.z)*1.208);
        transformed.yz=turnWheel(spin)*(transformed.yz-center)+center;
      }
    `);
    shader.fragmentShader=`
      varying float part;
      varying vec3 panelPoint;
      uniform float night,brake;
      uniform vec3 skyTint,edgeTint;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(part>.5)diffuseColor.rgb=vColor.rgb;
    `).replace('#include <opaque_fragment>',`
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float up=inverseTransformDirection(r,viewMatrix).y;
      float gloss=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      vec3 env=mix(edgeTint,skyTint,smoothstep(.04,.85,up));
      float skySide=smoothstep(-.08,.07,up);
      if(part<.5) outgoingLight+=env*(.04+.26*gloss)*skySide;
      if(part>1.5&&part<2.5) {
        float film=smoothstep(.83,1.5,panelPoint.y);
        float glint=smoothstep(.2,.32,abs(panelPoint.x-.53*film+.48))*
                    (1.-smoothstep(.32,.43,abs(panelPoint.x-.53*film+.48)));
        vec3 pane=mix(vec3(.008,.025,.037),vec3(.045,.128,.174),film);
        float reflectivity=.032+skySide*(.037+.11*film+.21*gloss+.072*glint);
        outgoingLight=mix(pane*mix(1.,.21,night)+outgoingLight*.12,env,reflectivity);
      }
      if(part>2.5&&part<3.5)outgoingLight=diffuseColor.rgb*(.71+night*3.2);
      if(part>3.5&&part<4.5)outgoingLight=diffuseColor.rgb*(.63+night*.8+brake*3.1);
      #include <opaque_fragment>
    `);
  };
  return paint;
}

function headlights(){
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  for(let i=0;i<2;i++){
    const x=35+i*58;
    ctx.save();ctx.translate(x,113);ctx.scale(1,2.4);
    const light=ctx.createRadialGradient(0,0,1,0,0,44);
    light.addColorStop(0,'#ffe5ad99');light.addColorStop(.55,'#ffecbe38');light.addColorStop(1,'#ffe19900');
    ctx.fillStyle=light;ctx.fillRect(-50,-54,100,58);ctx.restore();
  }
  const texture=new T.CanvasTexture(tile);texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,opacity:.55});
  const geo=new T.PlaneGeometry(5.2,9);
  geo.rotateX(-Math.PI/2);geo.rotateY(Math.PI);
  return {geo,material};
}

export function vehicleArt({movingShadow}) {
  const lamps=headlights();
  const models=[0,1,2].map(id=>({detailed:geometry(id,true),far:geometry(id,false)}));
  function fit(g,color,id) {
    const shape=models[id%3],uniforms={night,skyTint:sky,edgeTint:horizon,brake:{value:0},spin:{value:0}};
    const paint=finish(color,uniforms);
    const shell=new T.Mesh(shape.detailed,paint);
    const under=movingShadow(g,3.5,5.7);
    const beam=new T.Mesh(lamps.geo,lamps.material);
    beam.position.set(0,.1,5.93);
    g.add(shell,beam);
    return {paint,beam,shell,under,uniforms,shape};
  }
  function light(dark,hemiColor,edgeColor) {
    night.value=dark;
    sky.value.copy(hemiColor);
    horizon.value.copy(edgeColor);
    lamps.material.opacity=dark*.57;
  }
  function show(c,near,active,braking) {
    const {beam,shell,under,uniforms,shape}=c.art;
    beam.visible=near&&active&&night.value>.31;
    under.visible=near;
    shell.geometry=near?shape.detailed:shape.far;
    uniforms.brake.value=braking?1:0;
  }
  function roll(c,dt){
    c.art.uniforms.spin.value=(c.art.uniforms.spin.value+c.speed*dt/.355)%(Math.PI*2);
  }
  return {fit,show,light,roll};
}
