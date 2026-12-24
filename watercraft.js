// High Water (0.14): motorboats, jet skis, swimming water and the
// Harbor Run buoy courses. Pure water/physics math and spawn data live
// here for node tests; createWatercraft() builds the primitive craft
// art, wake particles and buoys with deps injected from game.js (same
// pattern as motorcycles.js). Craft are parked only — taking one is
// free, like a parked car or bike. The canal bridge is arched: a jet
// ski (rider ducking) fits under it, a motorboat does not.

import {paintKit, pigment} from './paint-kit.js?v=0.16.0';
import {LAND, DOCKS, landAt} from './island.js?v=0.16.0';

export const WATER_LEVEL = -0.47;
// Soft open-sea boundary: past this the game warns and pushes you back
// toward the island instead of hiding an invisible wall.
export const WATER_BOUNDS = {x0: -440, x1: 500, z0: -310, z1: 360};

export const CRAFT = {
  boat: {
    label: 'Motorboat', accel: 7.5, reverseAccel: 3.4,
    topSpeed: 13.5, boostSpeed: 16.5, reverseSpeed: -3.5, // ~26/32 knots
    brakeRate: 1.5, lateralGrip: 2.1, turn: .82,
    radius: 1.15, halfL: 2.7, halfW: 1.05, throwSpeed: 99, // stays aboard
  },
  jetski: {
    label: 'Jet ski', accel: 11, reverseAccel: 3,
    topSpeed: 17, boostSpeed: 23, reverseSpeed: -2.5,     // ~33/45 knots
    brakeRate: 2.2, lateralGrip: 3.1, turn: 1.28,
    radius: .62, halfL: 1.3, halfW: .5, throwSpeed: 10.5, // thrown clear
  },
};
export const CRAFT_COLORS = [0xd94f3d, 0x2a9d8f, 0xe9b44c, 0x3c83a0, 0xe8e3d5];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Matches the coast.js water vertex shader swell so hulls ride the
// same waves the player sees.
export function waveHeight(x, z, t) {
  const wave = Math.sin(z * .86 + x * .18 + t * .85) +
    .43 * Math.sin(z * 1.53 - x * .41 + t * 1.36);
  return WATER_LEVEL + wave * .045;
}

const inRect = (x, z, [x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
// Solid ground for hulls and swimmers: island land plus dock decks.
// Bridge decks are NOT solid from below (the arch carries the road
// over the canal); their piers are hazards instead.
export function rawSolidAt(x, z) {
  return LAND.some(r => inRect(x, z, r)) || DOCKS.some(r => inRect(x, z, r));
}
// Visible things a hull can hit: moored boats, rocks, headlands,
// bridge piers. [x, z, radius]
export const HAZARDS = [
  [-14.2, -133.3, 3.2], [-36.5, -133, 3.4], [-5.48, -132, 3.2],
  [-1.5, -143, 4], [32, -150, 3.8], [-48, -161, 4.4],   // Bayview moorings
  [287, -149, 3.4], [295.6, -155, 3.4], [304.2, -149, 3.4],
  [312.8, -155, 3.4],                                    // Eastport moorings
  [33, -204, 8],                                         // offshore lighthouse rock
  [172, -108, 2.4], [188, -108, 2.4],                    // canal bridge piers
  [392, -120, 2.6], [397, -116, 2.2],                    // Lighthouse Point rocks
  [-124.5, -105, 2.4], [-124.5, -91, 2.4], [-124.5, -77, 2.4],
  [-124.5, -63, 2.4], [-124.5, -49, 2.4], [-124.5, -35, 2.4], // west shore rocks
  [-144, -203, 34], [-76, -217, 26], [100, -211, 28], [350, -285, 32],
  [-420, -60, 36], [-470, 140, 40], [500, 40, 42],
  [-120, 360, 48], [220, 350, 55], [480, 300, 40],       // headland islands
];
export function hazardAt(x, z, r = 0) {
  return HAZARDS.some(([hx, hz, hr]) => Math.hypot(x - hx, z - hz) < hr + r);
}
// Open water a swimmer can be in. Land and dock decks are climb-out
// ground, not water; the canal under the bridge counts as water.
export function waterAt(x, z) {
  return x >= WATER_BOUNDS.x0 && x <= WATER_BOUNDS.x1 &&
    z >= WATER_BOUNDS.z0 && z <= WATER_BOUNDS.z1 && !rawSolidAt(x, z);
}
// Can a hull of this kind float centred here? Cardinal samples against
// the solid union keep seams honest (same lesson as landAt). The
// motorboat is too tall for the canal bridge arch; the jet ski fits.
export function boatCanFloat(x, z, kind) {
  const r = CRAFT[kind].radius;
  if (kind === 'boat' && x > 162 && x < 198 && z > -118 && z < -98) return false;
  if (!waterAt(x, z) || hazardAt(x, z, r * .8)) return false;
  return waterAt(x + r, z) && waterAt(x - r, z) &&
    waterAt(x, z + r) && waterAt(x, z - r) &&
    !hazardAt(x + r, z, r * .5) && !hazardAt(x - r, z, r * .5) &&
    !hazardAt(x, z + r, r * .5) && !hazardAt(x, z - r, r * .5);
}
// 1 in deep water, less in the shallows near shore: beaching slows
// you before it stops you.
export function shallowFactor(x, z) {
  for (const [d, f] of [[3, .5], [6, .78]]) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      if (rawSolidAt(x + Math.sin(a) * d, z + Math.cos(a) * d)) return f;
    }
  }
  return 1;
}
// On-foot step predicate across the shoreline. Between open water and
// walkable land (radius-checked) there is a ~1 m strip that is
// neither — without this, a swimmer could never climb out and a
// walker could never step in. While swimming (or already in the
// strip) raw shore counts as ground; game.js still applies obstacles.
export function swimStepOk(x, z, transition) {
  return landAt(x, z, .38) || waterAt(x, z) ||
    (transition && rawSolidAt(x, z));
}
export function inCanalBridge(x, z) {
  return x > 164 && x < 196 && z > -116 && z < -100;
}
export function outOfBounds(x, z) {
  return x < WATER_BOUNDS.x0 || x > WATER_BOUNDS.x1 ||
    z < WATER_BOUNDS.z0 || z > WATER_BOUNDS.z1;
}

// Pure craft physics: thrust along the heading, anisotropic drag so
// the hull drifts in turns, steering that needs way on (a jet ski
// barely turns off the throttle). state {yaw, vx, vz},
// input {throttle -1..1, steer -1..1, boost, brake, shallow}.
export function stepCraft(kind, state, input, dt) {
  const spec = CRAFT[kind];
  const fx = Math.sin(state.yaw), fz = Math.cos(state.yaw);
  const rx = -Math.cos(state.yaw), rz = Math.sin(state.yaw); // screen right
  let vf = state.vx * fx + state.vz * fz;
  let vr = state.vx * rx + state.vz * rz;
  const throttle = clamp(input.throttle, -1, 1);
  const wayOn = clamp(Math.abs(vf) / (kind === 'jetski' ? 4.5 : 3), 0, 1);
  const steerAuthority = kind === 'jetski' ? wayOn : .3 + .7 * wayOn;
  const dyaw = -clamp(input.steer, -1, 1) * spec.turn * steerAuthority *
    dt * Math.sign(vf || throttle || 1);
  const yaw = state.yaw + dyaw;
  const shallow = input.shallow ?? 1;
  const thrust = throttle * (throttle < 0 ? spec.reverseAccel : spec.accel) *
    (input.boost && throttle > 0 ? 1.4 : 1);
  const drag = spec.accel / spec.topSpeed + (1 - shallow) * .55;
  vf += (thrust - vf * drag) * dt;
  if (input.brake) vf *= Math.exp(-spec.brakeRate * dt);
  const cap = (input.boost ? spec.boostSpeed : spec.topSpeed) * shallow;
  vf = clamp(vf, spec.reverseSpeed, cap);
  vr *= Math.exp(-spec.lateralGrip * dt);
  // The hull carves: velocity partly follows the turn, partly drifts.
  const cos = Math.cos(dyaw * .55), sin = Math.sin(dyaw * .55);
  const vx0 = fx * vf + rx * vr, vz0 = fz * vf + rz * vr;
  return {yaw, vx: vx0 * cos - vz0 * sin, vz: vx0 * sin + vz0 * cos, speed: vf};
}
export function knots(speed) { return Math.round(Math.abs(speed) * 1.944); }
export function hullDamage(speed) {
  return clamp(Math.round(Math.abs(speed) * .8), 3, 14);
}

// Parked craft: [kind, x, z, yaw, place]. Yaw PI faces north (out to
// sea), 0 faces south, PI/2 east, -PI/2 west — matching cars/bikes.
export const CRAFT_SPOTS = [
  ['boat', -13.5, -141, Math.PI, 'Bayview Marina'],
  ['jetski', 2, -138, Math.PI, 'Bayview Marina'],
  ['boat', 327, -137, Math.PI, 'Eastport Marina'],
  ['jetski', 276, -146, Math.PI, 'Eastport Marina'],
  ['boat', 409, -112, Math.PI / 2, 'Lighthouse Point'],
  ['jetski', 399, -122, Math.PI / 2, 'Lighthouse Point'],
  ['boat', 185, -125, Math.PI, 'Canal Mouth'],
  ['jetski', 178, -72, Math.PI, 'The Canal'],
  ['jetski', 60, -137.5, Math.PI, 'Bayview Beach'],
  ['jetski', -62, -137.5, Math.PI, 'West Beach'],
  ['jetski', 240, -137.5, Math.PI, 'Eastport Beach'],
  ['boat', -190, -30, -Math.PI / 2, 'West Bay'],
  ['boat', 66, 256, 0, 'South Shore'],
  ['jetski', 300, 255, 0, 'South Shore'],
];

// Harbor Run: timed buoy courses. The west course ends up the canal
// on a jet ski; a motorboat finishes at the canal mouth instead.
export const HARBOR_COURSES = [
  {id: 'west', name: 'Bayview Run', buoys: [
    [-72, -168], [-10, -184], [60, -186], [125, -166], [180, -134]],
   jetskiExtra: [180, -74]},
  {id: 'east', name: 'Eastport Run', buoys: [
    [238, -158], [300, -168], [364, -160], [412, -118], [416, -42]]},
  {id: 'south', name: 'Round the Island', buoys: [
    [-214, -98], [-300, -70], [-362, -30], [-364, 192], [-306, 286],
    [-58, 292], [122, 292]]},
];
export function courseBuoys(course, kind) {
  const buoys = course.buoys.map(([x, z]) => ({x, z}));
  if (kind === 'jetski' && course.jetskiExtra)
    buoys.push({x: course.jetskiExtra[0], z: course.jetskiExtra[1]});
  return buoys;
}
export function courseDistance(buoys, from) {
  let d = 0, prev = from;
  for (const b of buoys) { d += Math.hypot(b.x - prev.x, b.z - prev.z); prev = b; }
  return d;
}
export function harborSeconds(distance) {
  return Math.round(30 + distance * .17);
}
export function harborPay(distance, timeLeft, streak = 0, bonus = 0) {
  const base = 60 + distance * .45;
  const fast = Math.max(0, Math.min(70, timeLeft * 1.2));
  const streakBonus = 1 + Math.min(streak, 8) * .06;
  return Math.round((base + fast) * streakBonus * (1 + bonus));
}
export function readBoatSave(raw) {
  const streak = raw && typeof raw === 'object' ? Number(raw.harborStreak) : 0;
  const best = raw && typeof raw === 'object' ? Number(raw.bestHarbor) : 0;
  return {
    harborStreak: Number.isFinite(streak) ? clamp(Math.floor(streak), 0, 9) : 0,
    bestHarbor: Number.isFinite(best) ? clamp(Math.round(best), 0, 9999) : 0,
  };
}

// --- 3D art -------------------------------------------------------------
// Local frame matches cars/bikes: +Z forward, waterline at y=0.
const ink = 0x18212b, cream = 0xfff1d9, teak = 0xb68155, steel = 0x526573,
  glass = 0x205768, seatCol = 0x2a4a5a, white = 0xffffff;

function hullRings(outline, scale, y, bowRise = 0) {
  return outline.map(([x, z]) =>
    [x * scale, y + Math.max(0, z) ** 2 * bowRise, z * scale]);
}
const BOAT_OUTLINE = [[-.95, -2.75], [.95, -2.75], [1.12, -1.6], [1.14, .6],
  [.98, 1.8], [.55, 2.55], [0, 2.9], [-.55, 2.55], [-.98, 1.8],
  [-1.14, .6], [-1.12, -1.6]];
function boatBodyGeometry() {
  const b = paintKit();
  const keel = hullRings(BOAT_OUTLINE, .58, -.44);
  const chine = hullRings(BOAT_OUTLINE, .94, -.14, .012);
  const gunwale = hullRings(BOAT_OUTLINE, 1, .42, .03);
  const rim = hullRings(BOAT_OUTLINE, .97, .54, .03);
  const inner = hullRings(BOAT_OUTLINE, .84, .46, .02);
  const floor = hullRings(BOAT_OUTLINE, .8, .02, .004);
  b.link(steel, keel, chine);
  b.link(cream, gunwale, rim);
  b.link(cream, rim, inner);
  b.link(teak, inner, floor);
  b.face(teak, ...floor);
  b.face(steel, ...keel);
  // Benches: bow, helm and stern, with seat backs.
  for (const [z, w] of [[1.75, 1.5], [-.35, 1.7], [-2.05, 1.8]]) {
    b.block(seatCol, 0, .34, z, w, .16, .55);
    b.block(seatCol, 0, .55, z - .3, w, .5, .13);
  }
  // Windshield + frame.
  b.face(glass, [-.78, .78, 1.06], [.78, .78, 1.06], [.7, 1.28, .72],
    [-.7, 1.28, .72]);
  for (const s of [-1, 1]) {
    b.rod(steel, [s * .78, .7, 1.08], [s * .7, 1.3, .7], .035);
    // Bow rail.
    b.rod(cream, [s * .92, .62, 1.2], [s * .62, .82, 2.2], .028);
    b.rod(cream, [s * .62, .82, 2.2], [0, .9, 2.72], .028);
    b.rod(cream, [s * .92, .5, 1.2], [s * .92, .62, 1.2], .028);
  }
  // Outboard motor: cowling, shaft, fin, prop.
  b.block(ink, 0, .62, -3.02, .52, .72, .42);
  b.block(steel, 0, .18, -3.06, .16, .55, .2);
  b.block(ink, 0, -.28, -3.12, .06, .4, .34);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    b.block(steel, Math.cos(a) * .14, -.3 + Math.sin(a) * .14, -3.3,
      .2, .09, .04);
  }
  // Stern light pole.
  b.rod(steel, [.8, .5, -2.55], [.8, 1.2, -2.55], .025);
  return b.finish();
}
function boatPaintGeometry() {
  const b = paintKit();
  const chine = hullRings(BOAT_OUTLINE, .94, -.14, .012);
  const gunwale = hullRings(BOAT_OUTLINE, 1, .42, .03);
  b.link(white, chine, gunwale);              // painted hull band
  b.block(white, 0, .62, .68, 1.5, .62, .55); // console
  b.block(white, 0, .34, -3.02, .54, .2, .44); // motor stripe
  return b.finish();
}
const SKI_OUTLINE = [[-.5, -1.5], [.5, -1.5], [.58, -.6], [.56, .5],
  [.42, 1.15], [0, 1.55], [-.42, 1.15], [-.56, .5], [-.58, -.6]];
function skiBodyGeometry() {
  const b = paintKit();
  const keel = hullRings(SKI_OUTLINE, .6, -.3);
  const chine = hullRings(SKI_OUTLINE, .95, -.08, .02);
  const deck = hullRings(SKI_OUTLINE, 1, .26, .045);
  const inner = hullRings(SKI_OUTLINE, .8, .3, .03);
  b.link(steel, keel, chine);
  b.link(cream, deck, inner);
  b.face(cream, ...inner);
  b.face(steel, ...keel);
  // Long saddle + rear grab rail.
  b.block(seatCol, 0, .48, -.55, .52, .22, 1.5);
  b.block(seatCol, 0, .56, -1.15, .46, .3, .5);
  b.rod(steel, [-.3, .5, -1.45], [.3, .5, -1.45], .03);
  // Footwells.
  for (const s of [-1, 1]) b.block(ink, s * .42, .3, -.35, .24, .08, 1.5);
  // Steering column + bars + grips.
  b.rod(ink, [0, .42, .62], [0, .92, .38], .07);
  b.rod(steel, [-.34, .96, .36], [.34, .96, .36], .03);
  for (const s of [-1, 1]) b.rod(ink, [s * .3, .96, .36], [s * .42, .96, .36], .04);
  // Jet nozzle.
  b.cylinder(ink, 0, .02, -1.62, .22, .14, .11, 8);
  return b.finish();
}
function skiPaintGeometry() {
  const b = paintKit();
  const chine = hullRings(SKI_OUTLINE, .95, -.08, .02);
  const deck = hullRings(SKI_OUTLINE, 1, .26, .045);
  b.link(white, chine, deck);
  b.block(white, 0, .52, .78, .62, .34, .8);   // nose cowl
  b.block(white, 0, .72, .5, .5, .2, .45);     // dash pod
  return b.finish();
}

function wakeTexture(T) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const ctx = tile.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(.55, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const texture = new T.CanvasTexture(tile);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function createWatercraft({T, scene, movingShadow, mat}) {
  const geos = {
    boat: [boatBodyGeometry(), boatPaintGeometry()],
    jetski: [skiBodyGeometry(), skiPaintGeometry()],
  };
  const lightGeo = new T.SphereGeometry(.075, 8, 6);
  const wheelGeo = new T.TorusGeometry(.21, .032, 6, 18);

  // Wake + bow spray: one additive Points pool for every craft.
  // Colour scales with remaining life, so black = invisible.
  const MAX = 700;
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const parts = Array.from({length: MAX},
    () => ({life: 0, max: 1, vx: 0, vy: 0, vz: 0, grav: 0}));
  let cursor = 0;
  const wakeGeo = new T.BufferGeometry();
  wakeGeo.setAttribute('position', new T.BufferAttribute(positions, 3));
  wakeGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
  const wake = new T.Points(wakeGeo, new T.PointsMaterial({
    size: .6, map: wakeTexture(T), vertexColors: true, transparent: true,
    depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true,
  }));
  wake.frustumCulled = false;
  scene.add(wake);
  function spawn(x, y, z, vx, vy, vz, life, grav = 0) {
    const i = cursor; cursor = (cursor + 1) % MAX;
    const p = parts[i];
    p.life = p.max = life; p.vx = vx; p.vy = vy; p.vz = vz; p.grav = grav;
    positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
  }
  function updateWake(dt) {
    for (let i = 0; i < MAX; i++) {
      const p = parts[i];
      if (p.life <= 0) { colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = 0; continue; }
      p.life -= dt;
      p.vy -= p.grav * dt;
      positions[i * 3] += p.vx * dt;
      positions[i * 3 + 1] += p.vy * dt;
      positions[i * 3 + 2] += p.vz * dt;
      const f = Math.max(0, p.life / p.max) * .5;
      colors[i * 3] = f * .85; colors[i * 3 + 1] = f * .95; colors[i * 3 + 2] = f;
    }
    wakeGeo.attributes.position.needsUpdate = true;
    wakeGeo.attributes.color.needsUpdate = true;
  }

  function make(kind, colorIndex = 0, police = false) {
    const g = new T.Group();
    g.rotation.order = 'YXZ';
    scene.add(g);
    const paint = mat(police ? 0x2a5a8c
      : CRAFT_COLORS[colorIndex % CRAFT_COLORS.length], .45, .12);
    const [bodyGeo, paintGeo] = geos[kind];
    g.add(new T.Mesh(bodyGeo, pigment), new T.Mesh(paintGeo, paint));
    if (kind === 'boat') {
      const wheel = new T.Mesh(wheelGeo, mat(ink, .6));
      wheel.position.set(0, 1.0, .34); wheel.rotation.x = -.5;
      g.add(wheel);
    }
    // Navigation lights: red port (+X), green starboard (-X), white stern.
    const nav = {};
    const addLight = (name, color, x, y, z) => {
      const m = new T.MeshBasicMaterial({color, transparent: true,
        opacity: .25, blending: T.AdditiveBlending, depthWrite: false});
      const mesh = new T.Mesh(lightGeo, m);
      mesh.position.set(x, y, z);
      g.add(mesh);
      nav[name] = m;
    };
    if (kind === 'boat') {
      addLight('port', 0xff3040, .98, .66, 2.15);
      addLight('starboard', 0x2aff7a, -.98, .66, 2.15);
      addLight('stern', 0xfff3cf, .8, 1.24, -2.55);
    } else {
      addLight('port', 0xff3040, .5, .55, 1.15);
      addLight('starboard', 0x2aff7a, -.5, .55, 1.15);
      addLight('stern', 0xfff3cf, 0, .62, -1.5);
    }
    let lights = [];
    if (police) {
      const bar = new T.Mesh(new T.BoxGeometry(1.1, .12, .3), mat(ink, .6));
      bar.position.set(0, 1.62, .55);
      g.add(bar);
      for (const [x, color] of [[-.3, 0xff3857], [.3, 0x369bff]]) {
        const m = new T.Mesh(new T.BoxGeometry(.5, .2, .28),
          new T.MeshBasicMaterial({color}));
        m.position.set(x, 1.76, .55);
        g.add(m); lights.push(m);
      }
      const post = new T.Mesh(new T.CylinderGeometry(.05, .05, .8, 6),
        mat(steel, .6));
      post.position.set(0, 1.25, .55);
      g.add(post);
    }
    const under = movingShadow(g, kind === 'boat' ? 3.4 : 2,
      kind === 'boat' ? 6.4 : 3.6);
    return {g, paint, nav, lights, under, wakeAcc: 0};
  }

  // Per-frame visuals for one craft: nav-light glow by darkness and
  // wake/spray emission scaled by speed.
  function show(craft, dt, dark, active) {
    const art = craft.art, speed = Math.abs(craft.speed || 0);
    const glow = .18 + dark * .82;
    for (const m of Object.values(art.nav)) m.opacity = glow;
    if (speed < 2.4 || dt <= 0) return;
    art.wakeAcc += dt * Math.min(46, speed * 3.2);
    const p = craft.g.position, yaw = craft.yaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rx = -Math.cos(yaw), rz = Math.sin(yaw);
    const stern = craft.kind === 'boat' ? 3.1 : 1.7;
    while (art.wakeAcc >= 1) {
      art.wakeAcc -= 1;
      const side = (Math.random() - .5) * (craft.kind === 'boat' ? 1.5 : .7);
      spawn(p.x - fx * stern + rx * side, WATER_LEVEL + .06,
        p.z - fz * stern + rz * side,
        -fx * speed * .22 + rx * side * .8, .12,
        -fz * speed * .22 + rz * side * .8,
        1.1 + Math.random() * .9);
      if (speed > 7) { // bow spray
        const s = Math.random() < .5 ? -1 : 1;
        const bow = craft.kind === 'boat' ? 2.3 : 1.25;
        const beam = craft.kind === 'boat' ? 1.0 : .5;
        spawn(p.x + fx * bow + rx * s * beam, WATER_LEVEL + .22,
          p.z + fz * bow + rz * s * beam,
          rx * s * (1.4 + speed * .14), 1.1 + speed * .09,
          rz * s * (1.4 + speed * .14), .55, 5.5);
      }
    }
  }

  const buoyGeo = (() => {
    const b = paintKit();
    b.cylinder(0xe8641e, 0, .18, 0, .95, .58, .2, 10);
    b.cylinder(cream, 0, .32, 0, .3, .5, .42, 10);
    b.cylinder(steel, 0, .72, 0, .5, .05, .05, 6);
    return b.finish();
  })();
  function makeBuoy() {
    const g = new T.Group();
    g.add(new T.Mesh(buoyGeo, pigment));
    const lampMat = new T.MeshBasicMaterial({color: 0xffd23f,
      transparent: true, opacity: .85, blending: T.AdditiveBlending,
      depthWrite: false});
    const lamp = new T.Mesh(new T.SphereGeometry(.17, 10, 8), lampMat);
    lamp.position.y = .95;
    g.add(lamp);
    scene.add(g);
    return {g, lampMat};
  }

  return {make, show, makeBuoy, updateWake, splash(x, y, z, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 1.6;
      spawn(x, y, z, Math.sin(a) * r, 1.4 + Math.random() * 1.6,
        Math.cos(a) * r, .6, 6);
    }
  }};
}
