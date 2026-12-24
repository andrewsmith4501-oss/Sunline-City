import test from 'node:test';
import assert from 'node:assert/strict';
import {CAR, stepCar, steerLimit, pedThreat, fovForSpeed,
  camDistance, crashSeverity, RADIO_STATIONS, nextStation}
  from '../polish.js';

const drive = (input, seconds, state = {yaw: 0, vx: 0, vz: 0}) => {
  let s = state;
  for (let t = 0; t < seconds; t += 1 / 60) s = stepCar(s, input, 1 / 60);
  return s;
};

test('car accelerates, tops out, brakes and reverses', () => {
  const fast = drive({throttle: 1}, 6);
  assert.ok(fast.speed > 14 && fast.speed <= CAR.topSpeed + 0.01,
    `top speed ${fast.speed}`);
  const boosted = drive({throttle: 1, boost: true}, 7);
  assert.ok(boosted.speed > fast.speed + 3, 'boost is faster');
  const stopped = drive({throttle: -1}, 3, fast);
  assert.ok(stopped.speed < 0, 'stick down brakes then reverses');
  const braked = drive({throttle: 0, brake: true}, 1.2, fast);
  assert.ok(braked.speed < fast.speed * 0.25, 'brake bites hard');
  const coast = drive({throttle: 0}, 1.2, fast);
  assert.ok(coast.speed > braked.speed + 3, 'coasting rolls on');
});

test('steering lock shrinks with speed and turns the right way', () => {
  assert.ok(steerLimit(0) > steerLimit(12));
  assert.ok(steerLimit(12) > steerLimit(24));
  const rolling = {yaw: 0, vx: 0, vz: 12};
  const right = drive({throttle: 0.4, steer: 1}, 0.8, rolling);
  assert.ok(right.yaw < -0.15, `right steer yaws right (${right.yaw})`);
  const left = drive({throttle: 0.4, steer: -1}, 0.8, rolling);
  assert.ok(left.yaw > 0.15, 'left steer yaws left');
});

test('handbrake breaks grip into a drift; grip recovers after', () => {
  const rolling = {yaw: 0, vx: 0, vz: 16};
  let drift = rolling, slid = false;
  for (let t = 0; t < 0.9; t += 1 / 60) {
    drift = stepCar(drift, {throttle: 0.6, steer: 1, handbrake: true}, 1 / 60);
    slid ||= drift.sliding;
  }
  assert.ok(slid, `sliding (lateral ${drift.lateral})`);
  assert.ok(Math.abs(drift.drift) > 0.12, 'drift angle is real');
  const gripped = drive({throttle: 0.6, steer: 1}, 0.55, rolling);
  assert.ok(Math.abs(gripped.lateral) < Math.abs(drift.lateral),
    'normal steering stays planted by comparison');
  const recovered = drive({throttle: 0.5, steer: 0}, 1.4, drift);
  assert.ok(!recovered.sliding, 'slide straightens out');
});

test('pedestrians dive from a bearing-down vehicle only', () => {
  // Car at origin heading +z (yaw 0) at speed; ped dead ahead.
  const hit = pedThreat(0.5, 9, 0, 0, 0, 15);
  assert.equal(hit.threat, true);
  assert.ok(hit.urgency > 0.4);
  assert.ok(Math.abs(hit.dirX) > 0.4, 'flees sideways out of the path');
  assert.equal(pedThreat(0.5, 9, 0, 0, 0, 3).threat, false, 'slow car');
  assert.equal(pedThreat(0.5, -9, 0, 0, 0, 15).threat, false, 'behind');
  assert.equal(pedThreat(9, 9, 0, 0, 0, 15).threat, false, 'off path');
  assert.equal(pedThreat(0, 30, 0, 0, 0, 20).threat, false, 'too far');
});

test('speed feel helpers and crash severity scale sanely', () => {
  assert.equal(fovForSpeed(0), 58);
  assert.ok(fovForSpeed(26) > fovForSpeed(13));
  assert.ok(camDistance(9.6, 26) > camDistance(9.6, 0));
  assert.equal(crashSeverity(2), 0);
  assert.ok(crashSeverity(21) > 0.9);
});

test('radio stations cycle through off and back', () => {
  let i = 0;
  const seen = [RADIO_STATIONS[i].id];
  for (let k = 0; k < RADIO_STATIONS.length; k++) {
    i = nextStation(i);
    seen.push(RADIO_STATIONS[i].id);
  }
  assert.ok(seen.includes('off'));
  assert.equal(seen.at(-1), seen[0]);
});
