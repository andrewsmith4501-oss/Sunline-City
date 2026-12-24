// Two Wheels (0.13): motorcycles as a first-class vehicle type. Pure
// handling/jump math and spawn data live here for node tests;
// createMotorcycles() builds the primitive bike art with deps injected
// from game.js (same pattern as interiors.js). Bikes are parked only —
// there is no traffic-bike theft; taking one is always free, like a
// parked car. Crashing one hard throws the rider (see game.js).

import {paintKit, pigment} from './paint-kit.js?v=0.16.0';

// Handling vs cars (game.js): car accel 15, top 17/24 boost, reverse -7,
// turn 1.65 rad/s flat, brake exp(-8dt), collision radius .8.
// Bike: quicker off the line, faster flat out, tighter at city speed,
// stronger brakes, slow reverse, half the collision radius.
export const BIKE = {
  accel: 21,          // throttle pull (car 15)
  reverseAccel: 6,
  topSpeed: 21,       // m/s, ~76 km/h (car 17)
  boostSpeed: 30,     // m/s, ~108 km/h (car 24)
  reverseSpeed: -4,   // (car -7)
  brakeRate: 11,      // exp decay (car 8)
  drag: .5,           // throttle drag term (car .65)
  coastDrag: 2.2,     // off-throttle engine braking (car 2.8)
  radius: .38,        // collision radius (car .8) — fits alleys/docks
  halfLength: .95,    // oriented overlap vs other vehicles (car 1.77)
  halfWidth: .32,     // (car .8)
  throwSpeed: 9,      // wall impact at/above this throws the rider
  throwVehicleSpeed: 11,
  gravity: 14,        // airborne arc, a touch gamey
};
export const BIKE_COLORS = [0xd94f3d, 0x2a9d8f, 0xe9b44c]; // coral, teal, mustard

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Turn rate (rad/s) at a given speed: nimble in town, calmer flat out,
// still tighter than a car's flat 1.65 until well past car top speed.
export function bikeTurnRate(speed) {
  const v = Math.abs(speed);
  return clamp(2.6 - v * .035, 1.5, 2.6) * Math.min(1, v / 3.5);
}
// Visual lean (roll, rad) into a turn. steer is -1..1 (right positive);
// the sign matches game.js rotation.z so the top of the bike tips
// toward the inside of the turn.
export function bikeLean(steer, speed) {
  return clamp(steer, -1, 1) * clamp(Math.abs(speed) / 14, 0, 1) * .62 *
    Math.sign(speed || 1);
}
// Wheelie pitch (rad, negative = nose up) on hard boost from low speed.
export function bikeWheelie(boost, throttle, speed) {
  if (!boost || throttle < .5 || speed < 2 || speed > 12) return 0;
  const band = Math.sin(Math.PI * (speed - 2) / 10); // peaks mid-band
  return -.3 * band;
}
// Launch vertical velocity off a ramp lip.
export function launchVy(speed) {
  return clamp(Math.abs(speed) * .34, 2.6, 7.2);
}
// Standing points for a clean jump of the given distance; long jumps
// also pay a small cash bonus in game.js.
export function jumpScore(distance) {
  return clamp(Math.round((distance - 8) * 1.2), 0, 25);
}
// 'clean' | 'rough' (landed, no points) | 'crash' (thrown).
export function landingQuality(lean, vy) {
  // A straight full-speed launch lands near vy=-10 (lip height adds to
  // the fall), so clean must include that; crash is for real mistakes.
  if (Math.abs(lean) >= .5 || vy <= -13) return 'crash';
  if (Math.abs(lean) >= .34 || vy <= -11.2) return 'rough';
  return 'clean';
}
export function crashDamage(speed) {
  return clamp(Math.round(Math.abs(speed) * .9), 4, 18);
}
export function readBikeSave(raw) {
  const best = raw && typeof raw === 'object' ? Number(raw.bestJump) : 0;
  return {bestJump: Number.isFinite(best) ? clamp(Math.round(best), 0, 400) : 0};
}

// Parked bikes around the island: [x, z, yaw, place]. Yaw 0 faces +Z
// (south), PI/2 faces +X (east), matching cars.
export const BIKE_SPOTS = [
  [8, -103, Math.PI / 2, 'Bayview Marina'],
  [-44, -68.5, Math.PI / 2, 'Palm Market'],
  [-4.5, -69, Math.PI / 2, 'Sunline Garage'],
  [12, -40, 0, 'Downtown'],
  [-59, 64, 0, 'Northline Safehouse'],
  [44, 41.5, Math.PI / 2, 'Skyline Gardens'],
  [284, -61, Math.PI / 2, 'Eastport Main Street'],
  [310, -119.5, -Math.PI / 2, 'Eastport Marina'],
  [364, -98, 0, 'Lighthouse Point'],
  [170, 147.5, Math.PI / 2, 'Larkspur Farm'],
  [340, 184, Math.PI / 2, 'Harborview Overlook'],
  [-174, 48, 0, 'West Shore Depot'],
  [-174, 207, -Math.PI / 2, 'Sunline Field'],
];

// Stunt ramps: ride up the wedge in the facing direction and launch off
// the lip. center is the wedge middle; the lip sits length/2 ahead.
export const RAMPS = [
  {id: 'pier', name: 'Pier Ramp', x: -25, z: -128, yaw: 0,
   width: 3.2, length: 5, height: 1.5},
  {id: 'eastdock', name: 'Eastport Dock Ramp', x: 300, z: -128, yaw: 0,
   width: 3.6, length: 5.5, height: 1.6},
  {id: 'farm', name: 'Farm Hill Ramp', x: 322, z: 166, yaw: Math.PI / 2,
   width: 4, length: 6, height: 1.8},
];
export const rampLip = r => [
  r.x + Math.sin(r.yaw) * r.length / 2,
  r.z + Math.cos(r.yaw) * r.length / 2,
];
// Is a bike at (x,z) heading `yaw` crossing this ramp's lip band?
export function rampHit(r, x, z, yaw, speed) {
  if (speed < 6) return false;
  const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw);
  if (Math.sin(yaw) * fx + Math.cos(yaw) * fz < .8) return false;
  const dx = x - r.x, dz = z - r.z;
  const along = dx * fx + dz * fz;
  const side = Math.abs(dx * fz - dz * fx);
  return side < r.width / 2 && along > r.length / 2 - 1.2 &&
    along < r.length / 2 + 1.6;
}

// --- 3D art -------------------------------------------------------------
// Local frame matches cars: +Z forward, ground at y=0, wheel radius .34,
// front axle z=.72, rear z=-.68. Body/fork/wheels are paintKit merges
// (one draw call each); tank+panels share a per-bike paint material so
// the garage repaint works on bikes too.
const ink = 0x18212b, tire = 0x1d2630, alloy = 0xc0c3bb, chrome = 0xe7dfc8,
  trim = 0x3d4651, seat = 0x2a2f38, engine = 0x39434e;

function wheelGeometry() {
  const b = paintKit(), seg = 14;
  const ring = (x, r) => Array.from({length: seg}, (_, j) => {
    const a = j * Math.PI * 2 / seg;
    return [x, Math.cos(a) * r, Math.sin(a) * r];
  });
  b.link(tire, ring(-.05, .34), ring(.05, .34));            // tread
  b.link(ink, ring(-.05, .34), ring(-.035, .215));          // sidewalls
  b.link(ink, ring(.035, .215), ring(.05, .34));
  b.link(alloy, ring(-.035, .215), ring(.035, .215));       // rim
  for (let j = 0; j < 6; j++) {                             // spokes
    const a = j * Math.PI / 3;
    b.rod(alloy, [0, 0, 0], [0, Math.cos(a) * .2, Math.sin(a) * .2], .02, 4);
  }
  b.link(trim, ring(-.055, .06), ring(.055, .06));          // hub
  b.face(trim, ...ring(-.055, .06));
  b.face(trim, ...ring(.055, .06));
  return b.finish();
}

function bodyGeometry() {
  const b = paintKit();
  // Engine + frame spine + swingarm.
  b.block(engine, 0, .4, .02, .34, .34, .62);
  b.block(trim, 0, .24, .05, .3, .14, .5);
  b.rod(trim, [0, .98, .5], [0, .72, -.12], .045);
  b.rod(trim, [0, .72, -.12], [0, .8, -.52], .04);
  for (const s of [-1, 1]) {
    b.rod(trim, [s * .09, .42, -.05], [s * .06, .34, -.68], .035); // swingarm
    b.rod(chrome, [s * .13, .55, .28], [s * .15, .3, -.1], .03);   // downtubes
    b.block(ink, s * .24, .3, -.02, .16, .05, .3);                  // pegs
  }
  // Seat + tail.
  b.block(seat, 0, .82, -.3, .3, .11, .62);
  b.block(seat, 0, .88, -.58, .26, .09, .2);
  b.block(ink, 0, .72, -.68, .3, .05, .34);               // rear fender
  b.block(ink, 0, .8, -.8, .2, .12, .06);                 // tail housing
  // Exhaust: chrome pipe + muffler on the right (-X is screen right
  // when facing +Z, so the pipe sits at -X to read from chase cam).
  b.rod(chrome, [-.16, .34, .22], [-.2, .36, -.3], .045);
  b.rod(chrome, [-.2, .38, -.28], [-.21, .44, -.82], .075);
  b.block(ink, -.21, .44, -.85, .13, .13, .05);
  // Kickstand.
  b.rod(trim, [.12, .32, -.18], [.34, .02, -.26], .022, 4);
  return b.finish();
}

function tankGeometry() {
  const b = paintKit(), white = 0xffffff;
  // Tapered tank from stacked blocks + side panels + front shrouds.
  b.block(white, 0, .8, .16, .36, .2, .52);
  b.block(white, 0, .9, .14, .3, .12, .42);
  b.block(white, 0, .84, .42, .26, .16, .16);
  for (const s of [-1, 1]) {
    b.block(white, s * .17, .62, -.14, .05, .26, .44);    // side panels
    b.block(white, s * .15, .72, .38, .05, .3, .2);       // shrouds
  }
  b.block(white, 0, .86, -.62, .28, .1, .26);             // tail cowl
  return b.finish();
}

// Fork assembly, built relative to the steering pivot (0, 1.0, .55) so
// the group can yaw for steering. Front axle lands at (0, .34, .72).
function forkGeometry() {
  const b = paintKit();
  for (const s of [-1, 1]) {
    b.rod(chrome, [s * .075, .02, -.02], [s * .075, -.66, .17], .032);
    b.rod(trim, [s * .075, -.3, .08], [s * .075, -.66, .17], .045);
    b.rod(ink, [s * .2, .1, -.08], [s * .33, .1, -.08], .035);  // grips
    b.rod(chrome, [s * .3, .12, -.08], [s * .36, .26, -.12], .014, 4);
    b.block(ink, s * .37, .3, -.13, .13, .09, .03);             // mirrors
  }
  b.rod(trim, [-.31, .1, -.08], [.31, .1, -.08], .026);         // handlebar
  b.rod(trim, [0, 0, 0], [0, .09, -.07], .04);                  // riser
  b.block(ink, 0, -.04, .1, .24, .26, .14);                     // headlight bucket
  // Front fender arc over the wheel.
  for (const a of [-.5, 0, .5])
    b.block(ink, 0, -.66 + Math.cos(a) * .42, .17 + Math.sin(a) * .42,
      .2, .04, .3);
  return b.finish();
}

function beamTexture(T) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ctx = tile.getContext('2d');
  ctx.save(); ctx.translate(64, 116); ctx.scale(1, 2.6);
  const light = ctx.createRadialGradient(0, 0, 1, 0, 0, 46);
  light.addColorStop(0, '#ffe5ad99');
  light.addColorStop(.55, '#ffecbe38');
  light.addColorStop(1, '#ffe19900');
  ctx.fillStyle = light; ctx.fillRect(-52, -56, 104, 60); ctx.restore();
  const texture = new T.CanvasTexture(tile);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function createMotorcycles({T, scene, movingShadow, mat}) {
  const wheelGeo = wheelGeometry(), bodyGeo = bodyGeometry(),
    tankGeo = tankGeometry(), forkGeo = forkGeometry();
  const beamGeo = new T.PlaneGeometry(3.4, 8.5);
  beamGeo.rotateX(-Math.PI / 2); beamGeo.rotateY(Math.PI);
  const beamMat = new T.MeshBasicMaterial({map: beamTexture(T),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    opacity: .5});
  const tailGeo = new T.PlaneGeometry(.34, .2);

  function make(colorIndex = 0) {
    const g = new T.Group();
    g.rotation.order = 'YXZ'; // yaw, then pitch, then lean roll
    scene.add(g);
    const paint = mat(BIKE_COLORS[colorIndex % BIKE_COLORS.length], .45, .15);
    const body = new T.Mesh(bodyGeo, pigment);
    const tank = new T.Mesh(tankGeo, paint);
    const fork = new T.Group();
    fork.position.set(0, 1.0, .55);
    fork.add(new T.Mesh(forkGeo, pigment));
    const headMat = new T.MeshBasicMaterial({color: 0xfff3cf});
    const lens = new T.Mesh(new T.CircleGeometry(.095, 12), headMat);
    lens.position.set(0, -.04, .175);
    fork.add(lens);
    const frontWheel = new T.Mesh(wheelGeo, pigment);
    frontWheel.position.set(0, -.66, .17);
    fork.add(frontWheel);
    const rearWheel = new T.Mesh(wheelGeo, pigment);
    rearWheel.position.set(0, .34, -.68);
    const tailMat = new T.MeshBasicMaterial({color: 0xfb3042,
      transparent: true, opacity: .85, blending: T.AdditiveBlending,
      depthWrite: false});
    const tail = new T.Mesh(tailGeo, tailMat);
    tail.position.set(0, .8, -.845); tail.rotation.y = Math.PI;
    const beam = new T.Mesh(beamGeo, beamMat);
    beam.position.set(0, .09, 4.9); beam.visible = false;
    const under = movingShadow(g, 2.01, 2.7);
    g.add(body, tank, fork, rearWheel, tail, beam);
    return {g, fork, frontWheel, rearWheel, beam, under, paint,
      headMat, tailMat, spin: 0};
  }

  // Per-frame visuals: wheel spin, fork steer, lamp glow by darkness.
  function show(bike, dt, dark, active, braking) {
    const art = bike.art;
    art.spin = (art.spin + bike.speed * dt / .34) % (Math.PI * 2);
    art.frontWheel.rotation.x = art.spin;
    art.rearWheel.rotation.x = art.spin;
    art.fork.rotation.y = -(bike.steer || 0) * .42 *
      Math.min(1, 3.5 / Math.max(3.5, Math.abs(bike.speed)));
    art.beam.visible = active && dark > .3;
    beamMat.opacity = dark * .52;
    art.headMat.color.setHex(active && dark > .3 ? 0xffe9b0 : 0xcfd8d2);
    art.tailMat.opacity = .25 + dark * (braking ? .75 : .45);
  }

  // Wedge mesh for a stunt ramp, striped lip so it reads at speed.
  function rampMesh(r, floorY) {
    const b = paintKit();
    const w = r.width / 2, l = r.length / 2, h = r.height;
    const a = [-w, 0, -l], c = [w, 0, -l], d = [w, h, l], e = [-w, h, l];
    const a2 = [-w, -.1, -l], c2 = [w, -.1, -l], d2 = [w, -.1, l],
      e2 = [-w, -.1, l];
    b.face(0x8a6a4a, a, c, d, e);                 // riding surface
    b.face(0x6e543c, e, d, d2, e2);               // lip face
    b.face(0x75593f, a, e, e2, a2);               // sides
    b.face(0x75593f, c, c2, d2, d);
    for (let i = 0; i < 4; i++) {                 // hazard stripes on lip
      const x0 = -w + i * r.width / 4;
      b.face(i % 2 ? 0xf3ba54 : 0x24313c,
        [x0, h + .012, l - .34], [x0 + r.width / 4, h + .012, l - .34],
        [x0 + r.width / 4, h + .012, l], [x0, h + .012, l]);
    }
    const m = new T.Mesh(b.finish(), pigment);
    m.position.set(r.x, floorY, r.z);
    m.rotation.y = r.yaw;
    scene.add(m);
    return m;
  }

  return {make, show, rampMesh};
}
