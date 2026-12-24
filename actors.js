import * as T from './vendor/three.module.min.js?v=0.15.1';
import {paintKit,pigment} from './paint-kit.js?v=0.15.1';

const ink=0x152534,denim=0x304457,bone=0xffe4bb,orange=0xff854d,sun=0xffbf58;
const skinTones=[0xb97150,0xd99164,0x8e533e,0xf1ba88,0x643e34];
const degrees=Math.PI/180;

// Dropped hems, ribbed cuffs, articulated knees and a maritime sunrise stitched
// across the back of the player's jacket. All details use vertex colours.
function torso(color,skin,variant,hero) {
  const b=paintKit();
  const bands=[
    [.74,.209,.133],[.82,.246,.159],[.88,.25,.167],
    [1.07,.228,.149],[1.22,.264,.177],[1.35,.277,.159],
    [1.415,.234,.119],[1.45,.104,.092]
  ];
  const cuts=bands.map(([y,x,z])=>b.ring(0,y,0,x,z,12));
  const stripe=hero?orange:[bone,ink,0x658672,0xfbca71][variant%4];
  const colors=[denim,hero?ink:color,color,color,color,hero?0x318c88:stripe,color];
  for(let i=1;i<cuts.length;i++)b.link(colors[i-1],cuts[i-1],cuts[i]);
  b.cylinder(skin,0,1.484,0,.194,.091,.083,8);
  b.cylinder(hero?orange:ink,0,1.437,0,.051,.155,.145,10);
  b.rod(ink,[0,.826,.166],[0,1.236,.181],.013,4);
  b.rod(ink,[0,1.236,.181],[0,1.411,.125],.013,4);
  b.block(stripe,-.114,1.248,.163,.104,.044,.021);
  if(hero) {
    b.rod(bone,[-.204,1.303,-.116],[0,1.263,-.177],.009);
    b.rod(bone,[.204,1.303,-.116],[0,1.263,-.177],.009);
    // A rising sun and staggered waves follow the curvature of the cloth.
    for(let i=0;i<8;i++){
      const point=a=>[.076*Math.cos(a),1.142+.074*Math.sin(a),-.179];
      b.face(sun,[0,1.14,-.18],point(i*Math.PI/8),point((i+1)*Math.PI/8));
    }
    for(let i=0;i<3;i++)b.block(i===1?bone:orange,0,1.117-i*.037,-.163+i*.004,.226-.034*i,.021,.026);
    for(const s of [-1,1])b.rod(0xc3f0d7,[s*.238,.896,0],[s*.251,1.173,-.016],.014);
  } else if(variant%2) {
    b.rod(ink,[-.187,1.383,.112],[.153,.891,.162],.029);
    b.block(ink,.089,.952,.158,.262,.181,.068);
    b.block(bone,.113,.982,.199,.137,.017,.02);
  }
  // A tapered jaw, brows, hairline and ears give faces a readable silhouette.
  const shape=[[1.501,.071,.086,.051],[1.536,.121,.143,.029],[1.642,.166,.175,.009],
               [1.739,.165,.178,0],[1.814,.121,.137,-.01],[1.84,.053,.092,-.01]];
  const head=shape.map(([y,x,z,d])=>b.ring(0,y,d,x,z,10,.156));
  for(let i=1;i<head.length;i++)b.link(i>3?0x362731:skin,head[i-1],head[i]);
  b.link(0x352934,b.ring(0,1.717,-.034,.183,.166,10),b.ring(.009,1.823,-.024,.175,.175,10));
  b.link(ink,b.ring(.009,1.821,-.024,.175,.175,10),b.ring(-.022,1.878,-.024,.111,.105,10));
  b.face(ink,...b.ring(-.022,1.878,-.024,.111,.105,10));
  // A tapered hairline wraps the nape and sides below the cap.
  for(let i=0;i<7;i++) {
    const lock=(j,y,r)=>[Math.cos(Math.PI*(1+j/7))*r,y,
      Math.sin(Math.PI*(1+j/7))*r-.009];
    const low=1.589+.024*Math.cos(i*3.6)+.014*Math.sin(i*.7);
    b.face(i%2?0x37292e:0x432d30,lock(i,1.748,.18),lock(i+1,1.748,.18),
      lock(i+1,low,.162),lock(i,low+.01,.162));
  }
  b.block(0x442c2a,0,1.563,.172,.075,.009,.014);
  b.face(skin,[-.024,1.617,.179],[.024,1.617,.179],[0,1.623,.208],[0,1.675,.173]);
  for(const s of [-1,1]){
    b.cylinder(skin,s*.163,1.619,-.019,.092,.026,.032,6);
    b.block(ink,s*.066,1.657,.172,.027,.021,.012);
    b.block(0x3b2b2a,s*.068,1.69,.167,.063,.015,.013);
    if(hero)b.cylinder(0xffce80,s*.179,1.587,-.018,.031,.019,.015,6);
  }
  if(hero||variant===3) {
    b.cylinder(hero?0x104354:color,0,1.808,-.004,.12,.199,.158,12);
    b.cylinder(hero?0x15495c:color,0,1.886,0,.057,.153,.086,12);
    b.block(hero?orange:ink,0,1.765,.167,.305,.028,.222);
    b.block(ink,0,1.793,-.191,.163,.054,.015);
    b.block(bone,0,1.795,-.207,.079,.026,.012);
    b.block(bone,0,1.815,.178,.09,.045,.027);
  } else if(variant===2){
    b.cylinder(0x422b25,0,1.608,-.176,.272,.103,.123,7);
    b.cylinder(0x422b25,0,1.838,-.143,.146,.073,.118,8);
  }
  return b.finish();
}

function arm(color,skin,hero) {
  const b=paintKit();
  const top=b.ring(0,.055,0,.085,.098,8),shoulder=b.ring(0,-.036,0,.109,.109,8);
  b.face(color,...top);
  const seam=b.ring(0,.021,0,.105,.109,8);
  b.link(hero?orange:color,top,seam);
  b.link(color,seam,shoulder);
  b.link(color,shoulder,b.ring(0,-.205,-.016,.08,.076,8));
  b.cylinder(hero?bone:ink,0,-.202,-.016,.036,.085,.085,8);
  b.link(hero?color:skin,b.ring(0,-.192,-.018,.082,.082,8),b.ring(0,-.396,.026,.072,.076,8));
  b.cylinder(hero?color:skin,0,-.416,.025,.08,.076,.073,8);
  b.cylinder(hero?orange:ink,0,-.439,.023,.066,.078,.078,8);
  b.cylinder(skin,0,-.512,.041,.129,.052,.073,7);
  return b.finish();
}

function trouser() {
  const b=paintKit();
  b.cylinder(denim,0,-.164,0,.395,.096,.126,9);
  b.block(0x253646,0,-.295,.072,.158,.076,.042);
  b.cylinder(ink,0,-.349,0,.036,.098,.102,8);
  return b.finish();
}
function trainer(accent) {
  const b=paintKit();
  b.cylinder(0x263848,0,-.141,-.008,.344,.074,.105,9);
  b.cylinder(0x506a77,0,-.306,-.011,.07,.085,.085,8);
  b.block(bone,0,-.428,.066,.205,.05,.338);
  b.block(ink,0,-.372,.067,.201,.093,.332);
  b.block(accent,0,-.362,-.097,.145,.043,.028);
  b.block(bone,0,-.33,.109,.135,.024,.085);
  for(const s of [-1,1]) b.rod(accent,[s*.101,-.355,-.058],[s*.101,-.39,.123],.017,4);
  return b.finish();
}
function silhouette(color,skin){
  const b=paintKit();
  for(const s of [-1,1]){
    b.block(denim,s*.124,.448,s*.05,.176,.82,.207);
    b.block(color,s*.28,1.129,0,.112,.482,.147);
  }
  b.block(color,0,1.14,0,.466,.619,.296);
  b.block(skin,0,1.641,0,.30,.324,.3);
  b.block(ink,0,1.8,-.015,.324,.139,.328);
  return b.finish();
}

export function makeActors({scene,movingShadow}) {
  const models=new Map();
  const thigh=trouser();
  const part=(parent,shape,x=0,y=0,z=0)=>{
    const m=new T.Mesh(shape,pigment);
    m.position.set(x,y,z);parent.add(m);return m;
  };
  function human(body,complexion,variant=0){
    const hero=!body,color=hero?0x166273:body.color.getHex();
    const skin=complexion?.color.getHex()??skinTones[variant%skinTones.length];
    const key=[color,skin,hero,variant].join('-');
    if(!models.has(key))models.set(key,{
      jacket:torso(color,skin,variant,hero),sleeve:arm(color,skin,hero),
      shoe:trainer(hero?orange:bone),far:silhouette(color,skin)
    });
    const model=models.get(key),g=new T.Group();
    scene.add(g);
    const shadow=movingShadow(g,1.62,1.34);
    const form=new T.Group();g.add(form);
    const chest=part(form,model.jacket);
    const far=part(g,model.far);far.visible=false;
    const limbs=[],knees=[];
    for(const side of [-1,1]){
      const sleeve=part(form,model.sleeve,side*.279,1.343,0);
      const leg=part(form,thigh,side*.127,.815,0);
      const foot=part(leg,model.shoe,0,-.359,0);
      limbs.push([sleeve,leg]);knees.push(foot);
    }
    g.userData={limbs,knees,chest,form,far,shadow,hero};
    return g;
  }
  return human;
}

export function animatePerson(g,n,time,hit=0) {
  const {limbs,knees,chest,form,far}=g.userData;
  if(far.visible)return;
  const intensity=Math.min(n/4.6,1),sprint=Math.max(0,n-4.6)/3.6;
  const t=time*(7.8+intensity*3.1+sprint*2.4);
  let ground=1;
  for(let i=0;i<2;i++){
    const [arm,leg]=limbs[i];
    const wave=Math.sin(t+i*Math.PI),swing=wave*intensity;
    const knee=Math.max(0,Math.cos(t+i*Math.PI))*intensity;
    arm.rotation.x=swing*.62-sprint*.27-.045;
    arm.rotation.z=(i?1:-1)*(.039+intensity*.056);
    leg.rotation.x=-swing*(.55+sprint*.25)-knee*.38;
    knees[i].rotation.x=knee*(.72+sprint*.47);
    const ankle=leg.rotation.x+knees[i].rotation.x;
    const toe=ankle>0 ? .225 : -.10;
    const sole=.815-.359*Math.cos(leg.rotation.x)-.453*Math.cos(ankle)-toe*Math.sin(ankle);
    ground=Math.min(ground,sole);
    if(hit>0&&i===1)arm.rotation.x=-1.6*Math.sin(hit*Math.PI);
  }
  form.position.y=-ground+sprint*.035;
  chest.rotation.x=(intensity*1.7+sprint*1.4)*degrees;
  chest.rotation.z=Math.sin(t)*intensity*.022;
  chest.position.y=Math.sin(time*2.7)*.004;
}

export function detailPerson(g,detail){
  const {form,far,shadow}=g.userData;
  form.visible=shadow.visible=detail;
  far.visible=!detail;
}
