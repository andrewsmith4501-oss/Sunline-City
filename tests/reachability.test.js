import test from 'node:test';
import assert from 'node:assert/strict';
import {LAND, landAt, ISLAND_LANDMARKS} from '../island.js';
import {POSTCARDS} from '../night-shift.js';
import {INTERIORS, standPoint} from '../interiors.js';
import {BIKE_SPOTS, RAMPS, rampLip} from '../motorcycles.js';
import {CRAFT_SPOTS, HARBOR_COURSES, courseBuoys, waterAt,
        boatCanFloat, WATER_BOUNDS} from '../watercraft.js';

// BFS over the pure land union (island.js). Obstacles live in game.js, so
// this guards the seam/waterline class of invisible walls: districts
// that touch must connect, beaches must reach the water, docks must
// carry feet and bikes but not cars. The full canMove audit (with
// obstacles) runs headless against ?debug=1.
const STEP = 2, X0 = -334, X1 = 394, Z0 = -146, Z1 = 250;
const W = Math.floor((X1 - X0) / STEP) + 1, H = Math.floor((Z1 - Z0) / STEP) + 1;
const cell = (x, z) => [Math.round((x - X0) / STEP), Math.round((z - Z0) / STEP)];

function bfs(r, sx, sz) {
  const seen = new Uint8Array(W * H);
  const [cx, cy] = cell(sx, sz);
  const queue = [[cx, cy]];
  seen[cy * W + cx] = 1;
  let landCells = 0, reached = 0;
  const passable = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++)
    if (landAt(X0 + i * STEP, Z0 + j * STEP, r)) { passable[j * W + i] = 1; landCells++; }
  while (queue.length) {
    const [i, j] = queue.pop();
    reached++;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const k = nj * W + ni;
      if (seen[k] || !passable[k]) continue;
      seen[k] = 1; queue.push([ni, nj]);
    }
  }
  const near = (x, z, tol = 3) => {
    const [ci, cj] = cell(x, z), span = Math.ceil(tol / STEP);
    for (let j = cj - span; j <= cj + span; j++)
      for (let i = ci - span; i <= ci + span; i++)
        if (i >= 0 && j >= 0 && i < W && j < H && seen[j * W + i]) return true;
    return false;
  };
  return {near, landCells, reached};
}

test('on foot, the whole land union is one connected island', () => {
  const {near, landCells, reached} = bfs(.38, 0, -107);
  // Every passable cell reachable: no seam walls, no enclosed land.
  assert.equal(reached, landCells,
    `reached ${reached}/${landCells} land cells`);
  const spots = [
    ...ISLAND_LANDMARKS.map(l => [l.name, l.x, l.z]),
    ...POSTCARDS.map(c => ['postcard ' + c.id, c.x, c.z]),
    ...INTERIORS.map(d => { const [x, z] = standPoint(d); return [d.name, x, z]; }),
    ...BIKE_SPOTS.map(([x, z, , place]) => ['bike ' + place, x, z]),
    ...RAMPS.map(r => { const [x, z] = rampLip(r); return [r.name, x, z]; }),
    ['Bayview Pier end', -25, -136], ['Eastport dock end', 300, -140],
    ['beach west', -118, -129], ['beach east', 386, -129],
    ['boardwalk east', 200, -116], ['canal west bank', 166, -80],
    ['canal east bank', 194, -80], ['canal head', 180, -56],
    ['coast bridge', 180, -108], ['south bridge', 180, 36],
    ['runway west end', -316, 216], ['runway east end', -144, 216],
    ['apron', -170, 200], ['farm fields', 150, 158],
    ['southeast fields', 312, 214], ['overlook', 352, 192],
    ['southwest corner', -324, 240], ['southeast corner', 384, 240],
    ['west shore', -324, 0], ['Eastport northeast', 384, -100],
  ];
  for (const [name, x, z] of spots)
    assert.ok(near(x, z), name + ' reachable on foot');
});

test('district seams are walkable, not invisible walls', () => {
  // The exact lines where LAND rects touch.
  for (const x of [-100, 0, 100, 200, 300])
    assert.ok(landAt(x, 122, .38), 'city/south seam at x=' + x);
  for (const z of [-10, 50, 110])
    assert.ok(landAt(-122, z, .38), 'city/west seam at z=' + z);
  for (const x of [220, 288, 350])
    assert.ok(landAt(x, 72, .38), 'Eastport/southeast seam at x=' + x);
  for (const z of [-40, 0, 60])
    assert.ok(landAt(190, z, .38), 'canal-bank/Eastport seam at z=' + z);
});

test('by car, roads, bridges and the ring connect end to end', () => {
  const {near} = bfs(.8, 3.2, -96);
  const spots = [
    ['coast highway west', -108, -108], ['coast highway Eastport', 360, -108],
    ['east shore road', 360, 180], ['south highway west', -288, 180],
    ['south highway east', 360, 180], ['west shore road', -180, 216],
    ['airstrip access', -140, 216], ['farm road east', 324, 144],
    ['Eastport Main Street', 288, -54], ['coast bridge', 180, -108],
    ['Palm Quarter bridge', 180, 36], ['garage', 0, -72],
    ['safehouse street', -72, 72], ['canal connector', 216, 0],
  ];
  for (const [name, x, z] of spots)
    assert.ok(near(x, z, 4), name + ' reachable by car');
});

test('water still stops you: bay, canal inlet, open sea, piers by car', () => {
  assert.equal(landAt(-260, -80, .38), false);  // west bay
  assert.equal(landAt(180, -90, .38), false);   // canal inlet
  assert.equal(landAt(0, -134, .38), false);    // past the sand
  assert.equal(landAt(0, 250, .38), false);     // south sea
  assert.equal(landAt(394, 0, .38), false);     // east sea
  assert.equal(landAt(-25, -132, .8), false);   // car on Bayview Pier
  assert.equal(landAt(300, -132, .8), false);   // car on Eastport dock
  assert.equal(landAt(-25, -132, .38), true);   // feet/bike on the pier
  assert.ok(LAND.length >= 7);
});


// --- High Water (0.14): the water is traversable too -----------------
// BFS over swim (land + water), motorboat and jet ski passability.
// Guards Andie's standing rule on water: no invisible walls, every
// dock/marina/lighthouse shore reachable, water connected around the
// island, canal passable by jet ski (and swimmer) but not motorboat.
function waterBfs(passable, sx, sz) {
  const STEPW = 4;
  const X0 = WATER_BOUNDS.x0, X1 = WATER_BOUNDS.x1;
  const Z0 = WATER_BOUNDS.z0, Z1 = WATER_BOUNDS.z1;
  const W = Math.floor((X1 - X0) / STEPW) + 1;
  const H = Math.floor((Z1 - Z0) / STEPW) + 1;
  const grid = new Uint8Array(W * H), seen = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++)
    if (passable(X0 + i * STEPW, Z0 + j * STEPW)) grid[j * W + i] = 1;
  const ci = Math.round((sx - X0) / STEPW), cj = Math.round((sz - Z0) / STEPW);
  const queue = [[ci, cj]];
  seen[cj * W + ci] = 1;
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const k = nj * W + ni;
      if (seen[k] || !grid[k]) continue;
      seen[k] = 1; queue.push([ni, nj]);
    }
  }
  return (x, z, tol = 9) => {
    const span = Math.ceil(tol / STEPW);
    const i0 = Math.round((x - X0) / STEPW), j0 = Math.round((z - Z0) / STEPW);
    for (let j = j0 - span; j <= j0 + span; j++)
      for (let i = i0 - span; i <= i0 + span; i++)
        if (i >= 0 && j >= 0 && i < W && j < H && seen[j * W + i]) return true;
    return false;
  };
}

test('swimming connects every shore, dock and mooring', () => {
  const near = waterBfs((x, z) => landAt(x, z, .38) || waterAt(x, z), 0, -107);
  const spots = [
    ...CRAFT_SPOTS.map(([, x, z, , place]) => ['craft ' + place, x, z]),
    ['canal head', 180, -68], ['under canal bridge', 180, -108],
    ['lighthouse dock end', 402, -112], ['south dock end', 60, 253],
    ['west bay dock end', -180, -30], ['west bay', -260, -80],
    ['south sea', 60, 300], ['east channel', 440, 0],
    ['north bay', 0, -220], ['beach swim-out', 60, -150],
  ];
  for (const [name, x, z] of spots)
    assert.ok(near(x, z), name + ' reachable swimming/walking');
});

test('motorboat water connects around the whole island', () => {
  const near = waterBfs((x, z) => boatCanFloat(x, z, 'boat'), -13.5, -141);
  const spots = [
    ...CRAFT_SPOTS.filter(([k]) => k === 'boat')
      .map(([, x, z, , place]) => ['boat ' + place, x, z]),
    ...HARBOR_COURSES.flatMap(c => courseBuoys(c, 'boat')
      .map((b, i) => [c.id + ' buoy ' + i, b.x, b.z])),
    ['canal mouth', 180, -126], ['west bay', -260, -80],
    ['south sea', 60, 300], ['east channel', 440, 0],
  ];
  for (const [name, x, z] of spots)
    assert.ok(near(x, z), name + ' reachable by motorboat');
  // The arch is too low: the canal head is jet-ski/swim water only.
  assert.equal(near(180, -72, 5), false, 'motorboat kept out of the canal');
});

test('jet ski water connects everywhere, canal included', () => {
  const near = waterBfs((x, z) => boatCanFloat(x, z, 'jetski'), 2, -138);
  const spots = [
    ...CRAFT_SPOTS.map(([, x, z, , place]) => ['craft ' + place, x, z]),
    ...HARBOR_COURSES.flatMap(c => courseBuoys(c, 'jetski')
      .map((b, i) => [c.id + ' buoy ' + i, b.x, b.z])),
    ['canal head', 180, -68], ['under canal bridge', 180, -108],
  ];
  for (const [name, x, z] of spots)
    assert.ok(near(x, z), name + ' reachable by jet ski');
});
