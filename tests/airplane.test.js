import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANE, PLANE_HOME, GRASS_STRIP, SKY_RINGS, liftFactor, isStalling,
  stepPlane, pitchInputFromControls, landingGrade, crashDamage,
  outOfAirspace, onGrassStrip,
  ringDistance, skySeconds, skyPay, readPlaneSave,
} from '../airplane.js';
import {landAt, RUNWAY} from '../island.js';

const ground = {yaw: Math.PI / 2, pitch: 0, roll: 0, speed: 0, vy: 0,
  throttle: 0, airborne: false};
const cruise = {yaw: 0, pitch: 0, roll: 0, speed: 34, vy: 0,
  throttle: .74, airborne: true};
const idle = {throttleDelta: 0, pitchInput: 0, rollInput: 0, brake: false};

test('lift builds with airspeed and stalls below the line', () => {
  assert.equal(liftFactor(0), 0);
  assert.ok(liftFactor(15) > 0 && liftFactor(15) < 1);
  assert.equal(liftFactor(30), 1);
  assert.equal(isStalling(12, true), true);
  assert.equal(isStalling(12, false), false);
  assert.equal(isStalling(24, true), false);
});

test('full throttle takeoff roll lifts off past takeoff speed', () => {
  let s = {...ground};
  for (let i = 0; i < 60 * 14 && !s.airborne; i++)
    s = stepPlane(s, {...idle, throttleDelta: 1,
      pitchInput: s.speed > 17 ? 1 : 0}, 1 / 60);
  assert.equal(s.airborne, true);
  assert.ok(s.speed >= PLANE.takeoffSpeed);
  assert.ok(s.vy > 0);
});

test('nose stays planted at taxi speed', () => {
  let s = {...ground, speed: 6, throttle: .2};
  for (let i = 0; i < 120; i++)
    s = stepPlane(s, {...idle, pitchInput: 1}, 1 / 60);
  assert.equal(s.airborne, false);
  assert.ok(s.pitch <= .12);
});

test('pitch controls are flight-stick inverted (0.15.1)', () => {
  // forward axis is up-positive: W / ArrowUp / stick up = +1.
  assert.equal(pitchInputFromControls(1), -1);  // push forward: nose down
  assert.equal(pitchInputFromControls(-1), 1);  // pull back: nose up
  assert.equal(pitchInputFromControls(0), 0);
  assert.equal(pitchInputFromControls(.5), -.5); // partial stick scales
  // Touch buttons name the nose movement directly.
  assert.equal(pitchInputFromControls(0, true, false), 1);   // NOSE ▲
  assert.equal(pitchInputFromControls(0, false, true), -1);  // NOSE ▼
  assert.equal(pitchInputFromControls(-1, true, false), 1);  // clamped
  // End to end through the physics: pushing forward drops the nose,
  // pulling back raises it.
  const pushed = stepPlane({...cruise},
    {...idle, pitchInput: pitchInputFromControls(1)}, .5);
  const pulled = stepPlane({...cruise},
    {...idle, pitchInput: pitchInputFromControls(-1)}, .5);
  assert.ok(pushed.pitch < 0 && pushed.vy < 0);
  assert.ok(pulled.pitch > 0 && pulled.vy > 0);
});

test('bank turns the plane, wider at speed, right bank turns right', () => {
  const right = stepPlane({...cruise}, {...idle, rollInput: 1}, .5);
  assert.ok(right.roll > .3);
  const hold = st => { let r = {...st};
    for (let i = 0; i < 60; i++)
      r = stepPlane(r, {...idle, rollInput: 1}, 1 / 60);
    return r; };
  const turned = hold(cruise);
  assert.ok(turned.yaw < cruise.yaw); // right turn = yaw decreases
  const slow = hold({...cruise, speed: 18});
  assert.ok(Math.abs(slow.yaw) > Math.abs(turned.yaw));
});

test('climbs bleed speed, dives gain it, stall drops the nose', () => {
  const climb = stepPlane({...cruise, pitch: .4}, idle, 1);
  const dive = stepPlane({...cruise, pitch: -.4}, idle, 1);
  assert.ok(climb.speed < cruise.speed);
  assert.ok(dive.speed > cruise.speed);
  assert.ok(climb.vy > 0 && dive.vy < 0);
  const stall = stepPlane({...cruise, speed: 11, pitch: .35},
    {...idle, pitchInput: 1}, .5);
  assert.equal(stall.stalling, true);
  assert.ok(stall.pitch < .35);
  assert.ok(stall.vy < 0);
});

test('throttle and brake behave, speed stays in bounds', () => {
  let s = {...cruise, throttle: 1, speed: 60};
  s = stepPlane(s, {...idle, throttleDelta: 1}, 1);
  assert.equal(s.throttle, 1);
  assert.ok(s.speed <= PLANE.diveSpeed);
  const braked = stepPlane({...ground, speed: 20, throttle: .8},
    {...idle, brake: true, throttleDelta: -1}, 1);
  assert.ok(braked.speed < 12);
  assert.ok(braked.throttle < .8);
});

test('landing grades: smooth, hard, crash, ditch', () => {
  assert.equal(landingGrade(1.2, 24, .05, 'prepared'), 'smooth');
  assert.equal(landingGrade(1.2, 30, .05, 'rough'), 'hard');
  assert.equal(landingGrade(3.4, 26, .1, 'prepared'), 'hard');
  assert.equal(landingGrade(6, 26, 0, 'prepared'), 'crash');
  assert.equal(landingGrade(1, 48, 0, 'prepared'), 'crash');
  assert.equal(landingGrade(1, 24, .8, 'prepared'), 'crash');
  assert.equal(landingGrade(1.5, 26, .1, 'water'), 'ditch');
  assert.equal(landingGrade(4.5, 26, 0, 'water'), 'crash');
  assert.ok(crashDamage(40, 6) > crashDamage(20, 2));
});

test('airspace bounds warn outside, island inside', () => {
  assert.equal(outOfAirspace(30, 50), false);
  assert.equal(outOfAirspace(-600, 0), true);
  assert.equal(outOfAirspace(0, 500), true);
  assert.equal(outOfAirspace(404, -72), false); // lighthouse ring inside
});

test('plane home and grass strip sit on reachable land', () => {
  assert.equal(landAt(PLANE_HOME[0], PLANE_HOME[1], .4), true);
  assert.ok(PLANE_HOME[0] > RUNWAY[0] && PLANE_HOME[1] < RUNWAY[1]);
  const cx = (GRASS_STRIP[0] + GRASS_STRIP[2]) / 2;
  const cz = (GRASS_STRIP[1] + GRASS_STRIP[3]) / 2;
  assert.equal(onGrassStrip(cx, cz), true);
  assert.equal(landAt(cx, cz, .4), true);
  assert.ok(GRASS_STRIP[2] - GRASS_STRIP[0] >= 140); // usable length
});

test('sky tour rings are ordered, airborne and inside airspace', () => {
  assert.equal(SKY_RINGS.length, 6);
  for (const r of SKY_RINGS) {
    assert.ok(r.y >= 40 && r.y <= PLANE.ceiling - 60, r.name);
    assert.equal(outOfAirspace(r.x, r.z), false, r.name);
  }
  const d = ringDistance({x: PLANE_HOME[0], y: 0, z: PLANE_HOME[1]});
  assert.ok(d > 1200 && d < 2200, 'course ' + Math.round(d) + ' m');
  assert.ok(skySeconds(d) > 90 && skySeconds(d) < 170);
  assert.ok(skyPay(d, 30, 2, .1) > skyPay(d, 0, 0, 0));
});

test('plane save parsing is defensive and backward compatible', () => {
  assert.deepEqual(readPlaneSave(null),
    {skyStreak: 0, bestSky: 0, bestTime: 0, lessonDone: false});
  assert.deepEqual(readPlaneSave({skyStreak: 99, bestSky: -5,
    bestTime: 'x', lessonDone: 'yes'}),
    {skyStreak: 9, bestSky: 0, bestTime: 0, lessonDone: false});
  assert.deepEqual(readPlaneSave({skyStreak: 3, bestSky: 640,
    bestTime: 88, lessonDone: true}),
    {skyStreak: 3, bestSky: 640, bestTime: 88, lessonDone: true});
});
