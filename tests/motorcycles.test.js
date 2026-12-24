import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIKE, BIKE_COLORS, BIKE_SPOTS, RAMPS, rampLip, rampHit,
  bikeTurnRate, bikeLean, bikeWheelie, launchVy, jumpScore,
  landingQuality, crashDamage, readBikeSave,
} from '../motorcycles.js';
import {landAt} from '../island.js';

test('bike handling beats the car where it should, loses where it should', () => {
  // Car reference from game.js: accel 15, top 17/24, reverse -7,
  // turn 1.65 rad/s, brake exp(-8dt), radius .8.
  assert.ok(BIKE.accel > 15);
  assert.ok(BIKE.topSpeed > 17 && BIKE.boostSpeed > 24);
  assert.ok(BIKE.reverseSpeed > -7); // slower reverse
  assert.ok(BIKE.brakeRate > 8);
  assert.ok(BIKE.radius < .8 && BIKE.halfWidth < .8);
  assert.equal(BIKE_COLORS.length, 3);
});

test('turn rate is nimble in town and calms down flat out', () => {
  assert.equal(bikeTurnRate(0), 0);
  assert.ok(bikeTurnRate(8) > 1.65);          // tighter than a car
  assert.ok(bikeTurnRate(21) > 1.65);
  assert.ok(bikeTurnRate(30) < bikeTurnRate(10));
  assert.ok(bikeTurnRate(30) >= 1.5);
  assert.equal(bikeTurnRate(-10), bikeTurnRate(10));
});

test('lean follows steer and speed, capped around 35 degrees', () => {
  assert.equal(bikeLean(1, 0), 0);
  assert.ok(bikeLean(1, 7) > 0 && bikeLean(1, 7) < bikeLean(1, 14));
  assert.ok(Math.abs(bikeLean(1, 30) - .62) < 1e-9);
  assert.ok(bikeLean(-1, 14) < 0);
  assert.ok(bikeLean(1, -14) < 0); // reversing flips the lean
  assert.ok(Math.abs(bikeLean(5, 14)) <= .62);
});

test('wheelie only on hard boost from low speed', () => {
  assert.equal(bikeWheelie(false, 1, 6), 0);
  assert.equal(bikeWheelie(true, .2, 6), 0);
  assert.equal(bikeWheelie(true, 1, 1), 0);
  assert.equal(bikeWheelie(true, 1, 20), 0);
  const mid = bikeWheelie(true, 1, 7);
  assert.ok(mid < -.25 && mid >= -.3); // nose up, small
});

test('jump scoring rewards distance and caps out', () => {
  assert.equal(jumpScore(4), 0);
  assert.equal(jumpScore(8), 0);
  assert.equal(jumpScore(18), 12);
  assert.equal(jumpScore(28), 24);
  assert.equal(jumpScore(80), 25);
  assert.ok(launchVy(6) >= 2.6 && launchVy(30) <= 7.2);
  assert.ok(launchVy(20) > launchVy(10));
});

test('landing quality and crash damage bands', () => {
  assert.equal(landingQuality(0, -6), 'clean');
  assert.equal(landingQuality(.4, -6), 'rough');
  assert.equal(landingQuality(0, -10), 'clean');
  assert.equal(landingQuality(0, -11.8), 'rough');
  assert.equal(landingQuality(.55, -6), 'crash');
  assert.equal(landingQuality(0, -13.5), 'crash');
  assert.equal(crashDamage(0), 4);
  assert.equal(crashDamage(10), 9);
  assert.equal(crashDamage(40), 18);
});

test('thirteen parked bikes, all on land a bike can reach', () => {
  assert.equal(BIKE_SPOTS.length, 13);
  const places = new Set();
  for (const [x, z, yaw, place] of BIKE_SPOTS) {
    assert.ok(landAt(x, z, BIKE.radius), place + ' on land');
    assert.ok(Number.isFinite(yaw) && place.length > 2);
    places.add(place);
  }
  assert.equal(places.size, BIKE_SPOTS.length);
});

test('three ramps with lips and landing zones on land', () => {
  assert.equal(RAMPS.length, 3);
  for (const r of RAMPS) {
    assert.ok(landAt(r.x, r.z, BIKE.radius), r.id + ' base on land');
    const [lx, lz] = rampLip(r);
    // A moderate launch lands roughly 12 m past the lip.
    const landX = lx + Math.sin(r.yaw) * 12, landZ = lz + Math.cos(r.yaw) * 12;
    assert.ok(landAt(landX, landZ, BIKE.radius), r.id + ' landing on land');
    // Approach point behind the ramp is reachable too.
    const ax = r.x - Math.sin(r.yaw) * (r.length / 2 + 3);
    const az = r.z - Math.cos(r.yaw) * (r.length / 2 + 3);
    assert.ok(landAt(ax, az, BIKE.radius), r.id + ' approach on land');
  }
});

test('ramp trigger needs speed, alignment and the lip band', () => {
  const r = RAMPS[2]; // farm, faces east
  const [lx, lz] = rampLip(r);
  assert.ok(rampHit(r, lx, lz, Math.PI / 2, 15));
  assert.ok(!rampHit(r, lx, lz, Math.PI / 2, 4));        // too slow
  assert.ok(!rampHit(r, lx, lz, -Math.PI / 2, 15));      // wrong way
  assert.ok(!rampHit(r, lx, lz + 6, Math.PI / 2, 15));   // beside it
  assert.ok(!rampHit(r, r.x - 8, r.z, Math.PI / 2, 15)); // not there yet
});

test('bike save parsing is defensive', () => {
  assert.deepEqual(readBikeSave(null), {bestJump: 0});
  assert.deepEqual(readBikeSave({bestJump: 'fast'}), {bestJump: 0});
  assert.deepEqual(readBikeSave({bestJump: -5}), {bestJump: 0});
  assert.deepEqual(readBikeSave({bestJump: 23.6}), {bestJump: 24});
  assert.deepEqual(readBikeSave({bestJump: 9999}), {bestJump: 400});
});
