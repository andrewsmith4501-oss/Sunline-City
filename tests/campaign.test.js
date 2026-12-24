import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  CHAPTERS, MISSIONS, LOCATIONS, SPEAKERS, ENDINGS,
  readCampaign, advanceCampaign, currentMission, currentStep,
  campaignComplete, unlockedChapters, recapFor, sceneFor,
  chapterMissions, firstMissionOfChapter,
} from '../campaign.js';
import {validScene} from '../cutscenes.js';
import {planStreets} from '../story-guide.js';
import {postStoryLines} from '../night-shift.js';

test('campaign shape: 5 chapters, 2-4 missions each, connected graph', () => {
  assert.equal(CHAPTERS.length, 5);
  for (const chapter of CHAPTERS) {
    const missions = chapterMissions(chapter.n);
    assert.ok(missions.length >= 2 && missions.length <= 4,
      chapter.title);
    assert.ok(chapter.summary.length > 40 && chapter.recap.length > 40);
    assert.equal(MISSIONS[firstMissionOfChapter(chapter.n)].chapter,
      chapter.n);
  }
  // Chapters run in order with no gaps.
  assert.deepEqual(MISSIONS.map(m => m.chapter),
    [...MISSIONS.map(m => m.chapter)].sort((a, b) => a - b));
  assert.equal(new Set(MISSIONS.map(m => m.id)).size, MISSIONS.length);
});

test('every mission has intro/outro cutscenes and plain objectives', () => {
  for (const mission of MISSIONS) {
    const kinds = mission.id === 'last-bell'
      ? ['intro', 'outroBroadcast', 'outroMuseum'] : ['intro', 'outro'];
    for (const kind of kinds) {
      const scene = sceneFor(mission, kind);
      assert.ok(validScene(scene), mission.id + ' ' + kind);
      assert.ok(scene.shots.length >= 3, mission.id + ' ' + kind);
      for (const shot of scene.shots) {
        assert.ok(SPEAKERS.includes(shot.speaker),
          mission.id + ' speaker ' + shot.speaker);
        assert.ok(shot.line.length >= 8 && shot.line.length <= 240,
          mission.id + ' line length: ' + shot.line);
        assert.doesNotMatch(shot.line, /TODO|placeholder|lorem/i);
      }
      // Jules speaks in almost every scene: the player has a voice.
      const speakers = scene.shots.map(s => s.speaker);
      assert.ok(speakers.includes('Jules Vale') ||
        speakers.some(s => s.includes('(radio)')),
        mission.id + ' ' + kind + ' has no Jules/radio voice');
    }
    assert.ok(mission.steps.length >= 1);
    for (const stepDef of mission.steps) {
      assert.ok(LOCATIONS[stepDef.at], mission.id + ' ' + stepDef.at);
      assert.ok(stepDef.objective.length > 15, mission.id);
      assert.ok(stepDef.hint.length > 15, mission.id);
      assert.doesNotMatch(stepDef.objective + stepDef.hint,
        /TODO|placeholder/i);
    }
    assert.ok(mission.reward > 0 && mission.standing > 0);
  }
});

test('full playthrough both endings pays once and records endings', () => {
  for (const ending of ['broadcast', 'museum']) {
    let state = readCampaign();
    let cash = 0;
    while (!campaignComplete(state)) {
      const mission = currentMission(state);
      let result = advanceCampaign(state, {type:'begin'});
      assert.equal(result.cutscene, 'intro', mission.id);
      state = result.state;
      while (currentMission(state)?.id === mission.id) {
        const stepDef = currentStep(state);
        result = stepDef.type === 'choice'
          ? advanceCampaign(state, {type:'choose', ending})
          : advanceCampaign(state, {type:'step'});
        assert.ok(result, mission.id + ' ' + stepDef.type);
        // A finished mission cannot be finished again for pay.
        if (result.cutscene?.startsWith('outro') &&
            currentMission(result.state)?.id !== mission.id) {
          const again = advanceCampaign(
            {...result.state, mission: state.mission, step: 99},
            {type:'step'});
          assert.ok(!again || again.cash === 0);
        }
        cash += result.cash;
        state = readCampaign(JSON.parse(JSON.stringify(result.state)));
        if (result.cutscene?.startsWith('outro')) break;
      }
    }
    assert.deepEqual(state.endings, [ending]);
    assert.ok(cash > 2500, 'campaign pays a real living: ' + cash);
    assert.equal(advanceCampaign(state, {type:'begin'}), null);
  }
});

test('replay pays nothing twice; other ending still pays', () => {
  let state = readCampaign();
  const play = ending => {
    let cash = 0;
    while (!campaignComplete(state)) {
      state = advanceCampaign(state, {type:'begin'}).state;
      for (;;) {
        const stepDef = currentStep(state);
        const result = stepDef.type === 'choice'
          ? advanceCampaign(state, {type:'choose', ending})
          : advanceCampaign(state, {type:'step'});
        cash += result.cash;
        state = result.state;
        if (result.cutscene?.startsWith('outro')) break;
      }
    }
    return cash;
  };
  const first = play('broadcast');
  state = advanceCampaign(state, {type:'chapter', chapter:1}).state;
  const second = play('museum');
  assert.ok(first > 0);
  assert.equal(second, 600); // only the new museum ending pays
  assert.deepEqual([...state.endings].sort(), ['broadcast', 'museum']);
});

test('migration maps old endings and unlocks chapters for veterans', () => {
  const fresh = readCampaign();
  assert.equal(fresh.mission, 0);
  assert.equal(fresh.veteran, false);
  assert.deepEqual(unlockedChapters(fresh), [1]);

  const veteran = readCampaign(undefined, {
    story:{endings:['tape'], muted:true},
    chapter4:{endings:['museum']},
  });
  assert.deepEqual([...veteran.endings].sort(), ['broadcast', 'museum']);
  assert.equal(veteran.veteran, true);
  assert.equal(veteran.muted, true);
  assert.equal(veteran.mission, 0); // new story starts at Chapter 1
  assert.deepEqual(unlockedChapters(veteran), [1, 2, 3, 4, 5]);

  const crowdOnly = readCampaign(null, {story:{endings:['crowd']}});
  assert.deepEqual(crowdOnly.endings, ['broadcast']);

  // Malformed campaign data falls back safely.
  for (const bad of [77, 'x', {mission:'soon'}, {mission:999}]) {
    const state = readCampaign(bad);
    assert.ok(state.mission >= 0 && state.mission <= MISSIONS.length);
  }
  const kept = readCampaign({mission:4, step:1, endings:['broadcast'],
    paid:['homecoming'], veteran:false, muted:false, choice:null});
  assert.equal(currentMission(kept).id, MISSIONS[4].id);
  assert.equal(kept.step, 1);
});

test('recap grows chapter by chapter in plain words', () => {
  assert.deepEqual(recapFor(readCampaign()), []);
  const mid = readCampaign({mission:firstMissionOfChapter(3), step:0,
    endings:[], paid:[], veteran:false, muted:false, choice:null});
  const recap = recapFor(mid);
  assert.equal(recap.length, 2);
  assert.match(recap.join(' '), /Crane/);
  assert.match(recap.join(' '), /forged/);
});

test('guide routes to campaign locations across the grid', () => {
  const grid = [-108,-72,-36,0,36,72,108];
  const landmarks = Object.entries(LOCATIONS)
    .map(([id, l]) => ({id, position:{x:l.x, z:l.z}}));
  const free = (x, z) => z >= -117 || (x >= -31.5 && x <= -18.5);
  const route = planStreets(grid, landmarks, free);
  for (const id of ['pier', 'market', 'spire', 'court', 'depot']) {
    const {line, meters} = route({x:0, z:-72}, id);
    assert.ok(line.length >= 1 && Number.isFinite(meters));
  }
});

test('post-campaign dialogue remembers the ending, plainly', () => {
  const broadcast = postStoryLines('inez', ['broadcast']).join(' ');
  const museum = postStoryLines('inez', ['museum']).join(' ');
  assert.notEqual(broadcast, museum);
  assert.match(broadcast, /ferry/i);
  assert.match(postStoryLines('sol', ['broadcast', 'museum']).join(' '),
    /royalty/);
});

test('story bible exists and names the premise', () => {
  const bible = readFileSync(new URL('../docs/story-bible.md',
    import.meta.url), 'utf8');
  assert.match(bible, /Jules Vale/);
  assert.match(bible, /Victor Crane/);
  assert.match(bible, /Premise/);
});
