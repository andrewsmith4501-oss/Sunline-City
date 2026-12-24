import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POSTCARDS, POSTCARD_IDS, RANKS, rankFor, deriveStanding, readNightShift,
  farePay, fareSeconds, deliveryPay, deliverySeconds, postStoryLines,
} from '../night-shift.js';

test('sixteen unique postcards, all inside the walkable island', () => {
  assert.equal(POSTCARDS.length, 16);
  assert.equal(new Set(POSTCARD_IDS).size, 16);
  for (const card of POSTCARDS) {
    assert.ok(card.x >= -330 && card.x <= 390 && card.z <= 246 && card.z >= -142, card.id);
    assert.ok(card.line.length > 20 && card.place.length > 2, card.id);
  }
});

test('standing ranks climb in order and cap the pay bonus at 20%', () => {
  assert.equal(rankFor(0).name, 'Visitor');
  assert.equal(rankFor(59).name, 'Visitor');
  assert.equal(rankFor(60).name, 'Local');
  assert.equal(rankFor(160).name, 'Harbor Friend');
  assert.equal(rankFor(320).name, 'Night Shift');
  assert.equal(rankFor(560).name, 'Night Shift Legend');
  assert.equal(rankFor(99999).name, 'Night Shift Legend');
  assert.equal(rankFor(99999).next, null);
  assert.ok(Math.abs(rankFor(99999).bonus - 0.2) < 1e-9);
  for (let i = 1; i < RANKS.length; i++) assert.ok(RANKS[i].at > RANKS[i - 1].at);
});

test('old saves derive standing; malformed night data falls back safely', () => {
  assert.equal(deriveStanding({endings:1, discovered:5, completed:3}), 100 + 75 + 75);
  assert.equal(deriveStanding(), 0);
  const derived = deriveStanding({endings:2, discovered:5, completed:1});
  assert.deepEqual(readNightShift(undefined, derived),
    {postcards:[], standing:derived, streak:0});
  assert.deepEqual(readNightShift({postcards:['pier','pier','nope',7], standing:-4, streak:99}),
    {postcards:['pier'], standing:0, streak:9});
  assert.deepEqual(readNightShift({postcards:'pier', standing:'lots', streak:2.7}, 40),
    {postcards:[], standing:40, streak:2});
  const kept = readNightShift(JSON.parse(JSON.stringify(
    {postcards:['court','rail'], standing:321, streak:4})));
  assert.deepEqual(kept, {postcards:['court','rail'], standing:321, streak:4});
});

test('fare and delivery pay scale with distance, speed, streak and rank', () => {
  assert.ok(farePay(200, 20) > farePay(60, 20));
  assert.ok(farePay(120, 40) > farePay(120, 0));
  assert.ok(farePay(120, 10, 0.2) > farePay(120, 10, 0));
  assert.ok(fareSeconds(200) > fareSeconds(60));
  assert.ok(deliveryPay(200, 10) > deliveryPay(60, 10));
  assert.ok(deliveryPay(120, 30) > deliveryPay(120, 0));
  assert.ok(deliveryPay(120, 10, 4) > deliveryPay(120, 10, 0));
  assert.ok(deliverySeconds(200) > deliverySeconds(60));
  // A cross-district fare is worth roughly a courier run, not a fortune.
  assert.ok(farePay(220, 30, 0.2) < 320);
  assert.ok(deliveryPay(220, 30, 8, 0.2) < 360);
});

test('post-campaign dialogue remembers the ending', () => {
  const broadcast = postStoryLines('inez', ['broadcast']).join(' ');
  const museum = postStoryLines('inez', ['museum']).join(' ');
  assert.notEqual(broadcast, museum);
  assert.match(postStoryLines('sol', ['broadcast', 'museum']).join(' '), /royalty/);
  assert.ok(postStoryLines('sol', []).length >= 3);
});
