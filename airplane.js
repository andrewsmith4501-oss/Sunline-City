// First Flight (0.15): the Sunline Field prop plane and the Sky Tour
// ring course. Pure flight math and course data live here for node
// tests; createAirplane() builds the primitive plane, rings and cloud
// puffs with deps injected from game.js (same pattern as
// motorcycles.js / watercraft.js). The plane is free to fly — Kit's
// $150 lesson voucher only buys the tutorial, never the keys.

import {paintKit, pigment} from './paint-kit.js?v=0.17.0';

export const PLANE = {
  label: 'Sunline Field plane',
  maxSpeed: 46,          // m/s at full throttle, level (~166 km/h)
  diveSpeed: 58,
  takeoffSpeed: 19,
  stallSpeed: 15,
  ceiling: 220,
  maxRoll: .95,          // ~54 degrees of bank
  maxPitchUp: .45, maxPitchDown: -.55,
  radius: 1.15, halfL: 4.6, halfW: 5.6,
};
// Apron spot at Sunline Field, nose east toward the taxiway/runway.
export const PLANE_HOME = [-168, 200, Math.PI / 2];
// Second landing spot: a grass strip south of Larkspur Farm.
export const GRASS_STRIP = [-40, 232, 120, 244];
// Soft airspace boundary: past this the game warns and banks you back
// toward the island instead of hiding an invisible wall.
export const AIR_BOUNDS = {x0: -520, x1: 580, z0: -390, z1: 440};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// 0 = no lift (falling), 1 = fully flying. Lift builds with airspeed.
export function liftFactor(speed) {
  return clamp((speed - 9) / 9, 0, 1);
}
export function isStalling(speed, airborne) {
  return airborne && speed < PLANE.stallSpeed;
}

// Flight-stick pitch convention (inverted in 0.15.1 at Andie's
// request): pushing forward drops the nose, pulling back raises it.
// `forward` is the combined stick+keys axis, up positive (W, ArrowUp
// or stick up = +1; S, ArrowDown or stick down = -1). The touch
// buttons name the nose movement directly. Returns the pitchInput
// stepPlane expects, where positive = nose up.
export function pitchInputFromControls(forward, noseUp = false,
    noseDown = false) {
  return clamp(-forward + (noseUp ? 1 : 0) - (noseDown ? 1 : 0), -1, 1);
}

// Pure arcade flight step. state {yaw, pitch, roll, speed, vy,
// throttle, airborne}; pitch positive = nose up, roll positive =
// banked right (yaw decreases, matching cars/bikes turning right).
// input {throttleDelta -1..1, pitchInput -1..1 (nose-up positive;
// see pitchInputFromControls for the control mapping),
// rollInput -1..1 (right positive), brake}.
export function stepPlane(state, input, dt) {
  let throttle = clamp(state.throttle +
    clamp(input.throttleDelta, -1, 1) * .55 * dt, 0, 1);
  if (input.brake) throttle = Math.max(0, throttle - 1.6 * dt);
  // Airspeed chases throttle, trades with pitch: climbs bleed speed,
  // dives gain it. That trade is what makes stalls and landings read.
  const target = throttle * PLANE.maxSpeed;
  let speed = state.speed + (target - state.speed) * .45 * dt -
    Math.sin(state.pitch) * 8 * dt;
  if (input.brake) speed -= (state.airborne ? 5 : 11) * dt;
  if (!state.airborne) speed -= speed * .12 * dt; // rolling resistance
  speed = clamp(speed, 0, PLANE.diveSpeed);

  const authority = clamp(speed / 20, .22, 1);
  let pitch = state.pitch;
  if (isStalling(speed, state.airborne)) {
    // Stall: the nose drops on its own until speed comes back.
    pitch += (-.38 - pitch) * Math.min(1, dt * 2.2);
  } else {
    pitch += clamp(input.pitchInput, -1, 1) * 1.05 * authority * dt;
    if (Math.abs(input.pitchInput) < .05)
      pitch *= Math.exp(-.3 * dt); // gentle arcade self-level
  }
  pitch = clamp(pitch, PLANE.maxPitchDown, PLANE.maxPitchUp);
  if (!state.airborne && speed < PLANE.takeoffSpeed)
    pitch = clamp(pitch, -.06, .12); // nosewheel stays planted

  const rollTarget = clamp(input.rollInput, -1, 1) * PLANE.maxRoll *
    (state.airborne ? 1 : clamp(speed / 14, 0, .35));
  const roll = state.roll + (rollTarget - state.roll) *
    Math.min(1, dt * 3.1);
  // Coordinated turn: bank turns the plane, faster flight turns wider.
  const turnRate = state.airborne
    ? clamp(Math.tan(roll) * 19.6 / Math.max(speed, 13), -.85, .85)
    : clamp(speed / 9, 0, 1) * .5 * clamp(input.rollInput, -1, 1);
  const yaw = state.yaw - turnRate * dt;

  const airborne = state.airborne ||
    (speed >= PLANE.takeoffSpeed && pitch > .045) ||
    speed >= PLANE.takeoffSpeed + 9;
  const sink = (1 - liftFactor(speed)) * 5.5;
  const vy = airborne ? Math.sin(pitch) * speed * .94 - sink : 0;
  return {yaw, pitch, roll, speed, vy, throttle, airborne,
    stalling: isStalling(speed, airborne)};
}

// Touchdown grading. sink = downward speed (positive), surface is
// 'prepared' (runway/strip), 'rough' (field/beach/road) or 'water'.
export function landingGrade(sink, speed, roll, surface = 'prepared') {
  if (surface === 'water')
    return sink < 3.2 && speed < 34 && Math.abs(roll) < .4
      ? 'ditch' : 'crash';
  if (sink >= 5 || speed >= 44 || Math.abs(roll) >= .62) return 'crash';
  if (sink >= 2.6 || speed >= 35 || Math.abs(roll) >= .36) return 'hard';
  if (surface === 'rough' && speed >= 27) return 'hard';
  return 'smooth';
}
export function crashDamage(speed, sink) {
  return clamp(Math.round(10 + speed * .45 + sink * 1.6), 12, 34);
}
export function outOfAirspace(x, z) {
  return x < AIR_BOUNDS.x0 || x > AIR_BOUNDS.x1 ||
    z < AIR_BOUNDS.z0 || z > AIR_BOUNDS.z1;
}
export function onGrassStrip(x, z) {
  return x >= GRASS_STRIP[0] && x <= GRASS_STRIP[2] &&
    z >= GRASS_STRIP[1] && z <= GRASS_STRIP[3];
}

// Sky Tour: six rings over island landmarks, in flying order from
// Sunline Field. [x, y, z, name]; yaw faces the incoming leg.
export const SKY_RINGS = [
  {x: -262, y: 68, z: 96, name: 'Sunline Field climb'},
  {x: -25, y: 54, z: -172, name: 'Bayview Pier'},
  {x: 46, y: 82, z: -6, name: 'Sunspire Tower'},
  {x: 300, y: 58, z: -138, name: 'Eastport Marina'},
  {x: 404, y: 48, z: -72, name: 'Lighthouse Point'},
  {x: 180, y: 54, z: 168, name: 'Larkspur Farm'},
];
export function ringDistance(from) {
  let d = 0, prev = from;
  for (const r of SKY_RINGS) {
    d += Math.hypot(r.x - prev.x, r.y - (prev.y || 0), r.z - prev.z);
    prev = r;
  }
  return d;
}
export function skySeconds(distance) {
  return Math.round(45 + distance / 20);
}
export function skyPay(distance, timeLeft, streak = 0, bonus = 0) {
  const base = 180 + distance * .22;
  const fast = Math.max(0, Math.min(160, timeLeft * 1.6));
  const streakBonus = 1 + Math.min(streak, 8) * .06;
  return Math.round((base + fast) * streakBonus * (1 + bonus));
}
export function readPlaneSave(raw) {
  const num = (v, hi) => Number.isFinite(Number(v))
    ? clamp(Math.round(Number(v)), 0, hi) : 0;
  const ok = raw && typeof raw === 'object';
  return {
    skyStreak: ok ? num(raw.skyStreak, 9) : 0,
    bestSky: ok ? num(raw.bestSky, 9999) : 0,
    bestTime: ok ? num(raw.bestTime, 9999) : 0, // seconds, 0 = none yet
    lessonDone: ok ? raw.lessonDone === true : false,
  };
}

// --- 3D art -------------------------------------------------------------
// Local frame matches cars/bikes: +Z forward, wheels on y=0.
const ink = 0x18212b, cream = 0xfff1d9, coral = 0xd94f3d, teal = 0x2a9d8f,
  steel = 0x526573, glass = 0x205768, seatCol = 0x2a4a5a;

function fuselageGeometry() {
  const b = paintKit();
  // Rings tail -> nose: [z, radius, centreY]. The cabin sits high so
  // the pilot's head clears the fuselage line.
  const sections = [
    [-4.4, .16, 1.55], [-3.4, .42, 1.5], [-1.8, .68, 1.42],
    [-.2, .82, 1.36], [1.2, .8, 1.34], [2.4, .68, 1.3],
    [3.4, .55, 1.28], [4.15, .34, 1.26],
  ];
  const ring = ([z, r, cy]) => Array.from({length: 10}, (_, i) => {
    const a = i * Math.PI * 2 / 10 + Math.PI / 10;
    return [Math.cos(a) * r, cy + Math.sin(a) * r * .92, z];
  });
  const rings = sections.map(ring);
  for (let i = 0; i < rings.length - 1; i++)
    b.link(i % 2 ? cream : 0xf6e3c2, rings[i], rings[i + 1]);
  b.face(coral, ...rings[rings.length - 1]);       // nose cap
  b.face(cream, ...rings[0].slice().reverse());    // tail cap
  // Coral cheatline along the cabin.
  for (const s of [-1, 1])
    b.block(coral, s * .8, 1.18, .4, .06, .3, 3.6);
  // Canopy glass + frame, open enough to see the pilot.
  b.block(glass, 0, 2.02, .55, 1.06, .62, 1.9);
  b.block(cream, 0, 2.36, .55, 1.14, .1, 2.0);
  for (const s of [-1, 1]) {
    b.rod(steel, [s * .53, 1.78, 1.42], [s * .5, 2.34, 1.2], .035);
    b.rod(steel, [s * .53, 1.78, -.35], [s * .5, 2.34, -.2], .035);
  }
  // High wing with coral tips and struts.
  b.block(teal, 0, 2.42, .75, 11.2, .16, 1.85);
  for (const s of [-1, 1]) {
    b.block(coral, s * 5.35, 2.42, .75, .55, .18, 1.85);
    b.rod(steel, [s * .55, .95, 1.15], [s * 2.6, 2.34, .95], .04);
    b.rod(steel, [s * .55, .95, .1], [s * 2.6, 2.34, .45], .04);
  }
  // Tailplane + fin + rudder stripe.
  b.block(teal, 0, 1.72, -4.05, 3.9, .13, 1.15);
  for (const s of [-1, 1]) b.block(coral, s * 1.8, 1.72, -4.05, .4, .15, 1.15);
  b.face(teal, [-.07, 1.7, -4.65], [.07, 1.7, -4.65], [.07, 3.15, -4.35],
    [-.07, 3.15, -4.35]);
  b.face(coral, [-.09, 2.55, -4.52], [.09, 2.55, -4.52], [.09, 3.15, -4.35],
    [-.09, 3.15, -4.35]);
  // Seats + panel hint inside the canopy.
  b.block(seatCol, 0, 1.32, -.15, .95, .55, .5);
  b.block(ink, 0, 1.62, 1.28, 1.0, .5, .18);
  // Gear legs (wheels are separate spinning meshes).
  for (const s of [-1, 1]) {
    b.rod(steel, [s * .45, .85, 1.35], [s * .95, .34, 1.5], .055);
    b.rod(steel, [s * .45, .85, .55], [s * .95, .34, 1.5], .045);
    b.block(cream, s * .95, .62, 1.5, .3, .5, 1.15); // wheel spat
  }
  b.rod(steel, [0, .9, 3.3], [0, .3, 3.45], .05);
  return b.finish();
}

export function createAirplane({T, scene, movingShadow, mat}) {
  const bodyGeo = fuselageGeometry();
  const wheelGeo = new T.CylinderGeometry(.34, .34, .24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const noseWheelGeo = new T.CylinderGeometry(.26, .26, .2, 12);
  noseWheelGeo.rotateZ(Math.PI / 2);
  const lightGeo = new T.SphereGeometry(.09, 8, 6);

  function make() {
    const g = new T.Group();
    g.rotation.order = 'YXZ';
    scene.add(g);
    g.add(new T.Mesh(bodyGeo, pigment));
    const wheels = [];
    for (const [x, y, z, geo] of [[-.95, .34, 1.5, wheelGeo],
        [.95, .34, 1.5, wheelGeo], [0, .26, 3.45, noseWheelGeo]]) {
      const w = new T.Mesh(geo, mat(ink, .85));
      w.position.set(x, y, z);
      g.add(w); wheels.push(w);
    }
    // Propeller: two blades that fade into a blur disc with throttle.
    const prop = new T.Group();
    prop.position.set(0, 1.26, 4.32);
    const bladeMat = mat(ink, .6);
    bladeMat.transparent = true;
    for (const a of [0, Math.PI / 2]) {
      const blade = new T.Mesh(new T.BoxGeometry(.17, 2.5, .06), bladeMat);
      blade.rotation.z = a;
      prop.add(blade);
    }
    const spinner = new T.Mesh(new T.ConeGeometry(.2, .55, 10),
      mat(coral, .5));
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = .16;
    prop.add(spinner);
    const discMat = new T.MeshBasicMaterial({color: 0xcfd8dc,
      transparent: true, opacity: 0, side: T.DoubleSide,
      depthWrite: false});
    const disc = new T.Mesh(new T.CircleGeometry(1.28, 24), discMat);
    disc.position.z = -.03;
    prop.add(disc);
    g.add(prop);
    // Nav lights: red port (+X), green starboard, white tail + strobe.
    const nav = {};
    const addLight = (name, color, x, y, z) => {
      const m = new T.MeshBasicMaterial({color, transparent: true,
        opacity: .3, blending: T.AdditiveBlending, depthWrite: false});
      const mesh = new T.Mesh(lightGeo, m);
      mesh.position.set(x, y, z);
      g.add(mesh);
      nav[name] = m;
    };
    addLight('port', 0xff3040, 5.62, 2.42, .75);
    addLight('starboard', 0x2aff7a, -5.62, 2.42, .75);
    addLight('tail', 0xfff3cf, 0, 1.72, -4.68);
    addLight('strobe', 0xffffff, 0, 3.2, -4.35);
    const under = movingShadow(g, 8.5, 7);
    return {g, paint: null, nav, wheels, prop, bladeMat, discMat, under,
      propAngle: 0};
  }

  // Per-frame visuals: prop spin/blur, wheel roll, nav + strobe glow.
  function show(plane, dt, dark, time) {
    const art = plane.art;
    const glow = .25 + dark * .75;
    art.nav.port.opacity = glow;
    art.nav.starboard.opacity = glow;
    art.nav.tail.opacity = glow;
    art.nav.strobe.opacity = (time % 1.1) < .07 ? 1 : .06;
    const rpm = plane.throttle * 42 + Math.abs(plane.speed) * .25;
    art.propAngle += rpm * dt;
    art.prop.rotation.z = art.propAngle;
    const blur = clamp(plane.throttle * 1.5 - .18, 0, 1);
    art.bladeMat.opacity = 1 - blur * .82;
    art.discMat.opacity = blur * .16;
    if (!plane.airborne)
      for (const w of art.wheels) w.rotation.x += plane.speed * dt / .34;
  }

  // Sky Tour rings: glowing torus + a light pillar so the next ring
  // reads from across the island. Only shown while flying.
  const ringGeo = new T.TorusGeometry(9, .38, 10, 40);
  const pillarGeo = new T.CylinderGeometry(.5, 1.4, 1, 10, 1, true);
  const rings = SKY_RINGS.map((r, i) => {
    const prev = i ? SKY_RINGS[i - 1] : {x: PLANE_HOME[0], z: PLANE_HOME[1]};
    const yaw = Math.atan2(r.x - prev.x, r.z - prev.z);
    const g = new T.Group();
    g.position.set(r.x, r.y, r.z);
    g.rotation.y = yaw;
    const ringMat = new T.MeshBasicMaterial({color: 0xffca65,
      transparent: true, opacity: .85, toneMapped: false});
    const torus = new T.Mesh(ringGeo, ringMat);
    const pillarMat = new T.MeshBasicMaterial({color: 0xffca65,
      transparent: true, opacity: .14, side: T.DoubleSide,
      depthWrite: false, blending: T.AdditiveBlending});
    const pillar = new T.Mesh(pillarGeo, pillarMat);
    pillar.scale.y = r.y;
    pillar.position.y = -r.y / 2;
    g.add(torus, pillar);
    g.visible = false;
    scene.add(g);
    return {g, torus, ringMat, pillarMat, ...r};
  });
  function updateRings(time, activeIndex, visible) {
    rings.forEach((r, i) => {
      r.g.visible = visible && i >= activeIndex;
      if (!r.g.visible) return;
      const active = i === activeIndex;
      r.ringMat.color.setHex(active ? 0xffca65 : 0x37d5e8);
      r.ringMat.opacity = active ? .95 : .38;
      r.pillarMat.color.setHex(active ? 0xffca65 : 0x37d5e8);
      r.pillarMat.opacity = active ? .16 + .07 * Math.sin(time * 4) : .05;
      const s = active ? 1 + .05 * Math.sin(time * 4) : 1;
      r.torus.scale.setScalar(s);
      r.torus.rotation.z = time * (active ? .5 : .15);
    });
  }

  // Cloud puffs at flying height: flattened billboard-ish clusters
  // you can fly straight through. Cheap, no collision, slow drift.
  const cloudMat = new T.MeshLambertMaterial({color: 0xffffff,
    transparent: true, opacity: .5, depthWrite: false});
  const puffGeo = new T.SphereGeometry(1, 10, 7);
  const clouds = [];
  let seed = 424243;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 26; i++) {
    const g = new T.Group();
    const puffs = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < puffs; j++) {
      const m = new T.Mesh(puffGeo, cloudMat);
      m.position.set((j - puffs / 2) * 7 + rnd() * 4, rnd() * 2.4,
        (rnd() - .5) * 7);
      m.scale.set(9 + rnd() * 8, 2.2 + rnd() * 1.6, 6 + rnd() * 5);
      g.add(m);
    }
    g.position.set(-420 + rnd() * 900, 104 + rnd() * 42,
      -300 + rnd() * 640);
    scene.add(g);
    clouds.push(g);
  }
  function updateClouds(dt, dark) {
    cloudMat.opacity = .5 * (1 - dark * .75);
    for (const g of clouds) {
      g.position.x += dt * 1.6;
      if (g.position.x > 620) g.position.x = -480;
    }
  }

  return {make, show, updateRings, updateClouds};
}
