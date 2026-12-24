import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRAFT, CRAFT_SPOTS, HARBOR_COURSES, WATER_LEVEL, waveHeight, waterAt,
  rawSolidAt, boatCanFloat, shallowFactor, inCanalBridge, outOfBounds,
  stepCraft, knots, hullDamage, swimStepOk, courseBuoys, courseDistance,
  harborSeconds, harborPay, readBoatSave,
} from '../watercraft.js';
import {landAt} from '../island.js';

test('jet ski is faster and nimbler, motorboat steadier', () => {
  assert.ok(CRAFT.jetski.topSpeed > CRAFT.boat.topSpeed);
  assert.ok(CRAFT.jetski.boostSpeed > CRAFT.boat.boostSpeed);
  assert.ok(CRAFT.jetski.accel > CRAFT.boat.accel);
  assert.ok(CRAFT.jetski.turn > CRAFT.boat.turn);
  assert.ok(CRAFT.jetski.radius < CRAFT.boat.radius);
  assert.ok(CRAFT.boat.reverseSpeed < CRAFT.jetski.reverseSpeed);
  assert.equal(knots(10), 19);
  assert.ok(hullDamage(20) > hullDamage(8));
});

test('wave height rides the shader swell around sea level', () => {
  for (let x = -200; x <= 400; x += 37)
    for (let z = -260; z <= 300; z += 41)
      for (const t of [0, 2.5, 9]) {
        const y = waveHeight(x, z, t);
        assert.ok(y > WATER_LEVEL - .08 && y < WATER_LEVEL + .08);
      }
});

test('water is where land and docks are not', () => {
  assert.equal(waterAt(0, -160), true);      // Sunline Bay
  assert.equal(waterAt(180, -90), true);     // canal inlet
  assert.equal(waterAt(180, -108), true);    // under the canal bridge
  assert.equal(waterAt(-260, -80), true);    // west bay
  assert.equal(waterAt(60, 280), true);      // south sea
  assert.equal(waterAt(430, 0), true);       // east channel
  assert.equal(waterAt(0, -107), false);     // spawn street
  assert.equal(waterAt(-25, -130), false);   // Bayview Pier deck
  assert.equal(waterAt(300, -130), false);   // Eastport dock deck
  assert.equal(waterAt(396, -112), false);   // lighthouse dock deck
  assert.equal(waterAt(60, 250), false);     // south dock deck
  assert.equal(rawSolidAt(180, 158), true);  // farm
  assert.equal(outOfBounds(0, -160), false);
  assert.equal(outOfBounds(0, -400), true);
});

test('canal bridge: jet ski fits under, motorboat does not', () => {
  assert.equal(inCanalBridge(180, -108), true);
  assert.equal(boatCanFloat(180, -108, 'jetski'), true);
  assert.equal(boatCanFloat(180, -108, 'boat'), false);
  assert.equal(boatCanFloat(180, -90, 'jetski'), true);  // canal past bridge
  assert.equal(boatCanFloat(180, -126, 'boat'), true);   // canal mouth
  assert.equal(boatCanFloat(180, -72, 'jetski'), true);  // canal head mooring
});

test('every parked craft floats and is boardable from shore or dock', () => {
  assert.equal(CRAFT_SPOTS.length, 14);
  for (const [kind, x, z, yaw, place] of CRAFT_SPOTS) {
    assert.ok(boatCanFloat(x, z, kind), kind + ' at ' + place + ' floats');
    assert.ok(Number.isFinite(yaw));
    // A boarding spot: land or dock within a step-aboard radius, so
    // nobody has to swim out to reach a parked craft (west bay dock
    // and the canal banks count).
    let shore = Infinity;
    for (let d = 1; d <= 12; d += .5) {
      let hit = false;
      for (let i = 0; i < 24 && !hit; i++) {
        const a = i * Math.PI / 12;
        hit = landAt(x + Math.sin(a) * d, z + Math.cos(a) * d, .38);
      }
      if (hit) { shore = d; break; }
    }
    assert.ok(shore <= 10, kind + ' at ' + place + ' shore ' + shore);
  }
});

test('shallows slow you before the beach stops you', () => {
  assert.equal(shallowFactor(0, -200), 1);          // deep bay
  assert.ok(shallowFactor(0, -134) < 1);            // off the sand
  assert.ok(shallowFactor(174, -90) < 1);           // near the canal bank
  assert.equal(boatCanFloat(0, -130, 'boat'), false); // on the sand
});

test('shoreline strip is climbable, never a dead zone', () => {
  // Between open water and radius-checked land there is a ~1 m strip
  // that is neither; swimmers cross it, walkers on land do not need it.
  assert.equal(swimStepOk(60, -131.5, true), true);   // beach strip
  assert.equal(swimStepOk(60, 246.1, true), true);    // south shore
  assert.equal(swimStepOk(170.2, -90, true), true);   // canal bank
  assert.equal(swimStepOk(402, -112, true), true);    // lighthouse dock
  assert.equal(swimStepOk(60, -131.5, false), false); // not a land shortcut
  assert.equal(swimStepOk(0, -160, false), true);     // open water
  assert.equal(swimStepOk(0, -107, false), true);     // street
});

test('craft physics: thrust, drift, steering needs way on', () => {
  const run = (kind, input, seconds, state = {yaw: Math.PI, vx: 0, vz: 0}) => {
    let s = state;
    for (let t = 0; t < seconds; t += 1 / 60)
      s = stepCraft(kind, s, {throttle: 0, steer: 0, ...input}, 1 / 60);
    return s;
  };
  const boat = run('boat', {throttle: 1}, 14);
  assert.ok(boat.speed > 11 && boat.speed <= CRAFT.boat.topSpeed + .01);
  assert.ok(boat.vz < -11); // heading north
  const ski = run('jetski', {throttle: 1, boost: true}, 12);
  assert.ok(ski.speed > 19 && ski.speed <= CRAFT.jetski.boostSpeed + .01);
  const reverse = run('boat', {throttle: -1}, 8);
  assert.ok(reverse.speed < -2.5 && reverse.speed >= CRAFT.boat.reverseSpeed);
  // A jet ski off the throttle barely turns; under power it carves.
  const still = run('jetski', {steer: 1}, 2);
  assert.ok(Math.abs(still.yaw - Math.PI) < .05);
  const carving = run('jetski', {throttle: 1, steer: 1}, 3,
    {yaw: Math.PI, vx: 0, vz: -14});
  assert.ok(Math.abs(carving.yaw - Math.PI) > .8);
  // Lateral velocity bleeds off (drift), it does not persist.
  const drift = run('boat', {}, 3, {yaw: 0, vx: 6, vz: 0});
  assert.ok(Math.abs(drift.vx) < 1.2);
  // Shallows cap the speed.
  const shallow = run('jetski', {throttle: 1, boost: true, shallow: .5}, 12);
  assert.ok(shallow.speed <= CRAFT.jetski.boostSpeed * .5 + .01);
});

test('harbor courses float, connect, and pay for distance and speed', () => {
  assert.equal(HARBOR_COURSES.length, 3);
  for (const course of HARBOR_COURSES) {
    for (const kind of ['boat', 'jetski']) {
      const buoys = courseBuoys(course, kind);
      for (const b of buoys)
        assert.ok(boatCanFloat(b.x, b.z, kind),
          course.id + ' buoy ' + b.x + ',' + b.z + ' floats for ' + kind);
      // Straight legs between buoys stay in floatable water, so the
      // course never asks you to cross land or a dock.
      for (let i = 1; i < buoys.length; i++) {
        const a = buoys[i - 1], b = buoys[i];
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        for (let s = 0; s <= d; s += 4)
          assert.ok(boatCanFloat(a.x + (b.x - a.x) * s / d,
            a.z + (b.z - a.z) * s / d, kind),
            course.id + ' leg ' + i + ' clear for ' + kind);
      }
    }
  }
  // The canal finale is jet-ski only.
  const west = HARBOR_COURSES[0];
  assert.equal(courseBuoys(west, 'jetski').length,
    courseBuoys(west, 'boat').length + 1);
  assert.ok(harborPay(600, 30, 3, .1) > harborPay(300, 5, 0, 0));
  assert.ok(harborPay(300, 40, 0, 0) > harborPay(300, 0, 0, 0));
  assert.ok(harborSeconds(900) > harborSeconds(250));
});

test('boat save parsing is defensive', () => {
  assert.deepEqual(readBoatSave(null), {harborStreak: 0, bestHarbor: 0});
  assert.deepEqual(readBoatSave({harborStreak: 'x', bestHarbor: -3}),
    {harborStreak: 0, bestHarbor: 0});
  assert.deepEqual(readBoatSave({harborStreak: 4.7, bestHarbor: 512.4}),
    {harborStreak: 4, bestHarbor: 512});
  assert.deepEqual(readBoatSave({harborStreak: 99, bestHarbor: 99999}),
    {harborStreak: 9, bestHarbor: 9999});
});
