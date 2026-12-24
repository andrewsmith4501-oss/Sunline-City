import test from 'node:test';
import assert from 'node:assert/strict';
import {LAND, ROADS, BRIDGES, RUNWAY, landAt, onRoad, districtAt,
        mapProject, roadNodes, ISLAND_LANDMARKS} from '../island.js';
import {POSTCARDS} from '../night-shift.js';

test('island land covers old city and new districts, not the water', () => {
  assert.equal(landAt(0, -107), true);        // spawn
  assert.equal(landAt(-90, 90), true);        // Northline court
  assert.equal(landAt(300, -54), true);       // Eastport Main Street
  assert.equal(landAt(180, 158), true);       // Larkspur Farm
  assert.equal(landAt(-230, 216), true);      // runway
  assert.equal(landAt(180, -90), false);      // canal inlet
  assert.equal(landAt(180, -108), true);      // coast bridge deck
  assert.equal(landAt(180, 36), true);        // south bridge deck
  assert.equal(landAt(0, -160), false);       // open water north
  assert.equal(landAt(-260, -80), false);     // west bay
  assert.equal(landAt(300, -130), true);      // Eastport dock (on foot)
  assert.equal(landAt(300, -130, 0.8), false);// cars stay off the dock
  assert.equal(landAt(0, 300), false);        // south shore water
});

test('every road segment sits on land or a bridge', () => {
  for (const [x1, z1, x2, z2] of ROADS) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    for (let d = 0; d <= len; d += 8) {
      const x = x1 + (x2 - x1) * d / len, z = z1 + (z2 - z1) * d / len;
      assert.equal(landAt(x, z, 0.8), true, `road point ${x},${z}`);
    }
  }
  assert.equal(RUNWAY[2] - RUNWAY[0], 180);
  assert.equal(onRoad(300, -108), true);
  assert.equal(onRoad(300, -90), false);
  assert.ok(BRIDGES.length >= 2);
  assert.ok(LAND.length >= 5);
});

test('district names cover the island', () => {
  assert.equal(districtAt(0, -100), 'BAYVIEW MARINA');
  assert.equal(districtAt(300, -54), 'EASTPORT');
  assert.equal(districtAt(300, -110), 'EASTPORT MARINA');
  assert.equal(districtAt(180, 160), 'LARKSPUR FIELDS');
  assert.equal(districtAt(-230, 210), 'SUNLINE FIELD');
  assert.equal(districtAt(-200, 80), 'WEST SHORE');
  assert.equal(districtAt(150, -60), 'CANAL COAST');
});

test('minimap projection centres the player and clamps far targets', () => {
  assert.deepEqual(mapProject(300, -54, 300, -54), [90, 90, false]);
  const [x, y, clamped] = mapProject(-230, 216, 300, -54);
  assert.equal(clamped, true);
  assert.ok(x >= 6 && x <= 174 && y >= 6 && y <= 174);
  const [nx, ny, near] = mapProject(320, -40, 300, -54);
  assert.equal(near, false);
  assert.ok(nx > 90 && ny > 90);
});

test('new landmarks and postcards are on reachable land', () => {
  assert.equal(ISLAND_LANDMARKS.length, 6);
  assert.equal(new Set(ISLAND_LANDMARKS.map(l => l.id)).size, 6);
  for (const l of ISLAND_LANDMARKS)
    assert.equal(landAt(l.x, l.z), true, l.id);
  assert.equal(POSTCARDS.length, 16);
  for (const card of POSTCARDS)
    assert.equal(landAt(card.x, card.z), true, card.id);
  assert.ok(roadNodes().length > 60);
});
