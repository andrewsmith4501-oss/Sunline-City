import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUTSCENES, CHAPTER4_ENDINGS, RALLY_IDS,
  chapterUnlocked, readChapter4, advanceChapter,
} from '../chapter4.js';
import {easeInOut, shotPose, validScene} from '../cutscenes.js';
import {postStoryLines} from '../night-shift.js';

const unlockedStory = {checkpoint:'complete', endings:['tape'], muted:false};

function playToFinale() {
  let state = readChapter4(undefined, true);
  const run = event => {
    const result = advanceChapter(state, event, true);
    assert.ok(result, JSON.stringify(event));
    state = result.state;
    return result;
  };
  run({type:'begin'});
  run({type:'plan'});
  run({type:'pickup'});
  const delivered = run({type:'deliver'});
  for (const id of RALLY_IDS) run({type:'rallySpot', id});
  run({type:'gather'});
  return {state:() => state, run, delivered};
}

test('chapter 4 stays locked until Third Bell has an ending; 0.9 saves load', () => {
  assert.equal(chapterUnlocked({endings:[]}), false);
  assert.equal(chapterUnlocked(unlockedStory), true);
  // A 0.9 save has no chapter4 field at all.
  assert.deepEqual(readChapter4(undefined, false),
    {stage:'locked', endings:[], rally:[], completedOnce:false});
  assert.equal(readChapter4(undefined, true).stage, 'available');
  const locked = readChapter4(undefined, false);
  assert.equal(advanceChapter(locked, {type:'begin'}, false), null);
  // Malformed data falls back safely, valid progress survives a round-trip.
  assert.equal(readChapter4({stage:'nope', endings:['rally','x'], rally:['market','x']}, true).stage,
    'complete');
  const kept = readChapter4(JSON.parse(JSON.stringify(
    {stage:'rally', endings:[], rally:['gardens'], completedOnce:false})), true);
  assert.deepEqual(kept, {stage:'rally', endings:[], rally:['gardens'], completedOnce:false});
});

test('full rally route: cutscenes, rewards, escape ending recorded once', () => {
  const {state, run, delivered} = playToFinale();
  assert.equal(delivered.cash, 150);
  assert.equal(delivered.cutscene, 'delivery');
  assert.equal(state().stage, 'finale');
  const choice = run({type:'choose', ending:'rally'});
  assert.equal(choice.cutscene, 'finaleRally');
  assert.equal(state().stage, 'escape');
  assert.deepEqual(state().endings, []); // not recorded until the escape lands
  const escaped = run({type:'escaped'});
  assert.equal(escaped.cash, 300);
  assert.equal(state().stage, 'complete');
  assert.deepEqual(state().endings, ['rally']);
  assert.equal(advanceChapter(state(), {type:'escaped'}, true), null);
});

test('museum route pays big, records its ending, replay can earn the other', () => {
  const first = playToFinale();
  const sold = first.run({type:'choose', ending:'museum'});
  assert.equal(sold.cash, 600);
  assert.equal(sold.cutscene, 'finaleMuseum');
  assert.deepEqual(first.state().endings, ['museum']);
  // Replay: intermediate beats pay nothing, the new ending still pays.
  let state = advanceChapter(first.state(), {type:'replay'}, true).state;
  assert.equal(state.stage, 'available');
  const run = event => {
    const result = advanceChapter(state, event, true);
    assert.ok(result, JSON.stringify(event));
    state = result.state;
    return result;
  };
  run({type:'begin'}); run({type:'plan'}); run({type:'pickup'});
  assert.equal(run({type:'deliver'}).cash, 0);
  for (const id of RALLY_IDS) assert.equal(run({type:'rallySpot', id}).cash, 0);
  run({type:'gather'});
  run({type:'choose', ending:'rally'});
  assert.equal(run({type:'escaped'}).cash, 300);
  assert.deepEqual(state.endings, ['museum', 'rally']);
});

test('stale, duplicate and out-of-order events are rejected; timeout retries', () => {
  let state = readChapter4(undefined, true);
  assert.equal(advanceChapter(state, {type:'deliver'}, true), null);
  assert.equal(advanceChapter(state, {type:'choose', ending:'rally'}, true), null);
  state = advanceChapter(state, {type:'begin'}, true).state;
  assert.equal(advanceChapter(state, {type:'begin'}, true), null);
  state = advanceChapter(state, {type:'plan'}, true).state;
  state = advanceChapter(state, {type:'pickup'}, true).state;
  state = advanceChapter(state, {type:'timeout'}, true).state;
  assert.equal(state.stage, 'part');
  state = advanceChapter(state, {type:'pickup'}, true).state;
  state = advanceChapter(state, {type:'deliver'}, true).state;
  state = advanceChapter(state, {type:'rallySpot', id:'market'}, true).state;
  assert.equal(advanceChapter(state, {type:'rallySpot', id:'market'}, true), null);
  assert.equal(advanceChapter(state, {type:'rallySpot', id:'nope'}, true), null);
  assert.equal(advanceChapter(state, {type:'gather'}, true), null);
});

test('every cutscene script is valid and camera poses ease between keyframes', () => {
  for (const [id, scene] of Object.entries(CUTSCENES)) {
    assert.equal(scene.id, id);
    assert.ok(validScene(scene), id);
    assert.ok(scene.shots.length >= 2, id);
    for (const shot of scene.shots) {
      assert.deepEqual(shotPose(shot, 0).position, shot.from);
      assert.deepEqual(shotPose(shot, 999).position, shot.to);
      const mid = shotPose(shot, (shot.duration || 3) / 2).position;
      assert.ok(mid[0] > Math.min(shot.from[0], shot.to[0]) - 1e-9);
      assert.ok(mid[0] < Math.max(shot.from[0], shot.to[0]) + 1e-9);
    }
  }
  assert.equal(easeInOut(0), 0);
  assert.equal(easeInOut(1), 1);
  assert.ok(easeInOut(0.25) < 0.25); // slow start
  assert.equal(validScene({shots:[]}), false);
  assert.equal(validScene(null), false);
  assert.deepEqual(Object.keys(CHAPTER4_ENDINGS).sort(), ['museum', 'rally']);
});

test('post-chapter dialogue reflects the bell’s fate', () => {
  const rally = postStoryLines('inez', ['tape'], 'rally').join(' ');
  const museum = postStoryLines('inez', ['tape'], 'museum').join(' ');
  assert.notEqual(rally, museum);
  assert.match(rally, /petition/);
  assert.match(museum, /glass/);
  assert.match(postStoryLines('sol', ['crowd'], 'rally').join(' '), /legend/);
});
