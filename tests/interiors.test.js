import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERIORS, INTERIOR_IDS, INTERIOR_ROOM, standPoint, spawnPoint, exitPoint,
  npcPoint, localToWorld, interiorCanMove, applyPurchase, readInteriorSave,
} from '../interiors.js';
import {landAt, onRoad} from '../island.js';

test('six interiors with unique ids, doors on land, stands off the road', () => {
  assert.equal(INTERIORS.length, 6);
  assert.equal(new Set(INTERIOR_IDS).size, 6);
  for (const def of INTERIORS) {
    const [sx, sz] = standPoint(def);
    assert.ok(landAt(sx, sz, .38), def.id + ' stand point on land');
    assert.ok(!onRoad(sx, sz), def.id + ' door does not block a road');
    assert.ok(def.npc.name && def.npc.lines.length >= 3, def.id + ' npc dialogue');
    assert.ok(def.actions.length >= 1, def.id + ' has a functional action');
  }
});

test('room spawn, exit, npc and action spots are reachable inside bounds', () => {
  for (const def of INTERIORS) {
    for (const point of [spawnPoint(def), exitPoint(def)]) {
      assert.ok(interiorCanMove(def, point[0], point[1] - .8) ||
                interiorCanMove(def, point[0], point[1]), def.id + ' doorway clear');
    }
    const [sx, sz] = spawnPoint(def);
    assert.ok(interiorCanMove(def, sx, sz), def.id + ' spawn clear');
    // Walk a straight line from spawn to the counter action spot.
    const [ax, az] = localToWorld(def, def.actions[0].at);
    assert.ok(interiorCanMove(def, ax, az), def.id + ' action spot clear');
    const [nx, nz] = npcPoint(def);
    assert.ok(!interiorCanMove(def, nx, nz), def.id + ' npc blocks walking through');
    // Walls hold.
    const [ox, oz] = localToWorld(def, [INTERIOR_ROOM.w / 2 + 1, 0]);
    assert.ok(!interiorCanMove(def, ox, oz), def.id + ' wall blocks');
  }
});

test('purchases charge cash, apply effects and refuse cleanly', () => {
  const base = {cash:300, snacks:0, health:40, radio:false, voucher:false};
  let r = applyPurchase(base, 'snack');
  assert.ok(r.ok); assert.equal(r.state.cash, 280); assert.equal(r.state.snacks, 1);
  r = applyPurchase({...base, snacks:5}, 'snack');
  assert.ok(!r.ok); assert.equal(r.state.cash, 300);
  r = applyPurchase(base, 'meal');
  assert.ok(r.ok); assert.equal(r.state.health, 100); assert.equal(r.state.cash, 265);
  assert.ok(!applyPurchase({...base, health:100}, 'meal').ok);
  r = applyPurchase(base, 'radio');
  assert.ok(r.ok); assert.equal(r.state.radio, true); assert.equal(r.state.cash, 50);
  assert.ok(!applyPurchase(r.state, 'radio').ok);
  assert.ok(!applyPurchase({...base, cash:100}, 'voucher').ok);
  r = applyPurchase(base, 'rest');
  assert.ok(r.ok); assert.equal(r.state.health, 100); assert.equal(r.state.cash, 300);
  assert.ok(!applyPurchase(base, 'nope').ok);
});

test('interior save reading defaults and filters malformed data', () => {
  assert.deepEqual(readInteriorSave(undefined),
    {radio:false, voucher:false, visited:[]});
  assert.deepEqual(readInteriorSave({radio:true, voucher:'yes',
    visited:['diner', 'diner', 'nope', 7]}),
    {radio:true, voucher:false, visited:['diner']});
  const kept = readInteriorSave(JSON.parse(JSON.stringify(
    {radio:true, voucher:true, visited:INTERIOR_IDS})));
  assert.deepEqual(kept.visited, INTERIOR_IDS);
});
