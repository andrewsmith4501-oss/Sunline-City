import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {makeGovernor,readVideo,renderScale,TIERS} from '../graphics.js';
import {clockText,worldHour} from '../coast.js';
import {floorAt} from '../street-light.js';
import {makeActors,animatePerson,detailPerson} from '../actors.js';

test('unsupported video settings recover independently and cannot supply game state',()=>{
  for(const bad of [undefined,null,1,[],{mode:'foo',time:'constructor',cash:800}])
    assert.deepEqual(readVideo(bad),{mode:'auto',time:'live'});
  assert.deepEqual(readVideo({mode:'battery',time:'nope'}),{mode:'battery',time:'live'});
  assert.deepEqual(readVideo({mode:'high',time:'night'}),{mode:'high',time:'night'});
});

test('mobile pixel budgets respect native resolution and orientation',()=>{
  for(const [w,h,dpr] of [[320,568,2],[844,390,3],[640,360,1],[2880,1440,2],[1920,1080,1.5],[3840,2160,2],[7680,4320,1]]){
    let last=0;
    for(const t of Object.values(TIERS)){
      const s=renderScale(w,h,dpr,t);
      assert.equal(s,renderScale(h,w,dpr,t));
      assert.ok(s>=last && s<=t.maxRatio && s<=dpr);
      assert.ok(Math.floor(w*s)*Math.floor(h*s)<=t.pixels);
      last=s;
    }
  }
});

test('auto handles hitches, dense areas and recovery without switching every frame',()=>{
  const governor=makeGovernor();
  const run=(n,interval)=>Array.from({length:n},()=>governor.sample(interval)).filter(Boolean).length;
  assert.equal(governor.tier,'balanced');
  assert.equal(run(50,.033),0);
  assert.equal(run(1,9),0);
  assert.equal(governor.sample(NaN),false);
  assert.equal(governor.sample(-1),false);
  assert.equal(run(300,.085),3);
  assert.equal(governor.level,3);
  assert.equal(governor.multiplier,.70);
  assert.equal(governor.tier,'battery');
  assert.equal(run(210,1/60),0);
  assert.ok(run(3600,1/60)>=3);
  assert.equal(governor.multiplier,1);
  assert.equal(governor.tier,'high');
  governor.reset();
  assert.equal(governor.level,0);
  assert.equal(governor.tier,'balanced');
});

test('the sky completes one live day in 30 minutes, with no drift in fixed views',()=>{
  assert.equal(clockText(worldHour('live',0)),'17:42');
  assert.equal(clockText(worldHour('live',1800)),'17:42');
  assert.equal(clockText(worldHour('live',472.5)),'00:00');
  for(const time of ['day','sunset','night'])assert.equal(worldHour(time,0),worldHour(time,811));
});

test('characters meet the top of each walkable surface',()=>{
  for(const [x,z,h] of [[0,-107,0],[-25,-130,.407],[0,-116,.3],[-54,-65,.4],[54,43,.475],
      [18,7,.365],[-90,79,.455],[-72,72,0],[-23,-92,.34]]){
    assert.equal(floorAt(x,z),h);
  }
});

test('simpler distant people preserve game position and valid joint transforms',()=>{
  const scene=new T.Scene();
  function movingShadow(g){
    const item=new T.Group();g.add(item);return item;
  }
  const actor=makeActors({scene,movingShadow});
  const person=actor();
  person.position.set(-72,.22,29);
  for(let n=0;n<8.3;n+=.4)animatePerson(person,n,n*2);
  detailPerson(person,false);
  assert.equal(person.userData.far.visible,true);
  assert.equal(person.userData.form.visible,false);
  detailPerson(person,true);
  assert.deepEqual(person.position.toArray(),[-72,.22,29]);
  assert.equal(person.userData.far.visible,false);
  scene.updateMatrixWorld(true);
  person.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite)));
});
