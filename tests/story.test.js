import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STOPS, CALL, NOTES, readStory, advance, replay, payout} from '../story.js';
import {planStreets} from '../story-guide.js';

test('0.5, missing or malformed data starts safely without claiming a finale', () => {
  const fresh = {checkpoint:'marina',endings:[],muted:false};
  for (const value of [undefined, null, false, 77, {}, {checkpoint:'complete'},
                        {checkpoint:'unknown', endings:['not-a-broadcast'], muted:'yes'}]) {
    assert.deepEqual(readStory(value),fresh);
  }
  const restored = readStory({checkpoint:'unknown',endings:['tape','tape','__proto__','crowd'],muted:true});
  assert.deepEqual(restored,{checkpoint:'complete', endings:['tape','crowd'], muted:true});
  assert.equal(payout(restored),0);
});

test('each hand-off survives serialization, rejects stale events and pays just once', () => {
  let story = readStory(), cash = 0, jobs = 0;
  for (const ending of ['tape','crowd','tape']) {
    const first = story.endings.length === 0;
    for (const step of STOPS) {
      assert.equal(story.checkpoint, step.id);
      assert.equal(advance(story, {id:'invalid'}), null);
      assert.equal(replay(story), story);
      if (step.id==='northline') {
        assert.equal(advance(story,{id:step.id}),null);
        assert.equal(advance(story,{id:step.id,ending:'__proto__'}),null);
      }
      const event = {id:step.id, ending:step.id==='northline'?ending:undefined};
      const result = advance(story,event);
      assert.equal(result.cash,first ? step.reward||0 : 0);
      assert.equal(advance(result.story,event),null);
      cash += result.cash;
      jobs += Number(result.job);
      story = readStory(JSON.parse(JSON.stringify(result.story)));
    }
    assert.equal(cash,400);
    assert.equal(jobs,1);
    assert.equal(story.checkpoint,'complete');
    assert.equal(story.endings.at(-1),ending);
    assert.equal(advance(story,{id:'complete'}),null);
    story = replay(story);
  }
  assert.deepEqual(story.endings,['crowd','tape']);
  assert.deepEqual(CALL.map(i=>NOTES[i]), ['Low','High','Middle']);
});

test('guide supplies a connected route across the grid and an entrance to the walk-only pier', () => {
  const grid = [-108,-72,-36,0,36,72,108];
  const locations = [[-25,-131],[-54,-65],[18,5.5],[54,43],[-90,79]];
  const landmarks=STOPS.map(({id},i)=>({id,position:{x:locations[i][0],z:locations[i][1]}}));
  const free=(x,z)=>z>=-117 || (x>=-31.5 && x<=-18.5);
  const route=planStreets(grid,landmarks,free);
  for (const x of grid) for (const z of grid) for (const {id,position} of landmarks) {
    const {line,meters}=route({x,z},id);
    assert.deepEqual(line[0],{x,z});
    assert.deepEqual(line.at(-1),position);
    assert.ok(Number.isFinite(meters) && meters>=0);
    for (let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i];
      assert.ok(Math.hypot(b.x-a.x,b.z-a.z) <= 52);
      for (let j=0;j<=10;j++) assert.ok(free(a.x+(b.x-a.x)*j/10,a.z+(b.z-a.z)*j/10));
    }
  }
});

test('offline cache contains every local module and control stylesheet', () => {
  const cache=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  const files=new Set([...cache.matchAll(/'([.][/]([^']*))'/g)].map(m=>m[1]));
  for(const root of ['./index.html','./game.js','./story-ui.js','./story.js','./story-world.js','./story-guide.js']) {
    assert.ok(files.has(root),root);
    const source=readFileSync(new URL('../'+root,import.meta.url),'utf8');
    for (const m of source.matchAll(/(?:from |src=|href=)['"]([.][/]([^'"]*))['"]/g)) {
      assert.ok(files.has(m[1]),m[1]);
    }
  }
});
