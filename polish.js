// Harbor Heat (0.16): pure feel math for the GTA-style polish pass —
// car drift physics, pedestrian flee, camera/FOV response and radio
// stations. No DOM or Three.js here so node tests cover the numbers;
// game.js owns input, collision and rendering.

export const CAR = {
  topSpeed: 17.5, boostSpeed: 25, reverseSpeed: -7.5,
  accel: 15.5, reverseAccel: 9.5, brakeRate: 7.5,
  wheelbase: 2.65, grip: 8.5, driftGrip: 1.7,
};

export const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Steering lock shrinks with speed: full lock for parking, a steady
// hand at highway pace instead of the old flat twitchy yaw rate.
export function steerLimit(speed) {
  const s = Math.abs(speed);
  return 0.58 - 0.40 * clampNum(s / 24, 0, 1);
}

// Velocity-vector car step. The car keeps a world velocity (vx, vz);
// grip bleeds off the sideways component. Hold the handbrake and grip
// collapses, so the tail steps out and the car drifts — release and
// grip returns, straightening the slide. Input steer is +1 = right
// (screen), matching the stick/keys; yaw decreases turning right in
// this world's handedness, as everywhere else in game.js.
export function stepCar(state, input, dt) {
  const {throttle = 0, steer = 0, boost = false,
    handbrake = false, brake = false} = input;
  let {yaw, vx, vz} = state;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const rx = -Math.cos(yaw), rz = Math.sin(yaw); // screen-right
  let vf = vx * fx + vz * fz;
  let vr = vx * rx + vz * rz;

  const max = boost ? CAR.boostSpeed : CAR.topSpeed;
  if (throttle > 0) {
    // Engine pulls hardest off the line and eases near the top end.
    const pull = CAR.accel * (boost ? 1.22 : 1) *
      clampNum(1 - Math.max(0, vf) / (max * 1.18), 0.12, 1);
    vf += throttle * pull * dt;
  } else if (throttle < 0) {
    // Stick down brakes first, then reverses once nearly stopped.
    if (vf > 0.6) vf -= CAR.brakeRate * 1.6 * dt;
    else vf += throttle * CAR.reverseAccel * dt;
  }
  if (brake) vf *= Math.exp(-CAR.brakeRate * dt);
  if (handbrake) vf *= Math.exp(-1.15 * dt);
  // Rolling + aero drag, gentle enough to coast like a real car.
  vf -= vf * (0.22 + Math.abs(vf) * 0.006) * dt;
  if (Math.abs(throttle) < 0.05 && Math.abs(vf) < 0.35 && !handbrake)
    vf *= Math.exp(-3.2 * dt);
  vf = clampNum(vf, CAR.reverseSpeed, max);

  const steerAngle = clampNum(steer, -1, 1) * steerLimit(vf);
  if (Math.abs(vf) > 0.2) {
    const bite = handbrake ? 1.75 : 1;
    yaw -= Math.tan(steerAngle) * vf / CAR.wheelbase * bite * dt;
  }

  const hardSteer = Math.abs(steer) > 0.75 && Math.abs(vf) > 13;
  const grip = handbrake ? CAR.driftGrip : hardSteer ? 5.2 : CAR.grip;
  vr *= Math.exp(-grip * dt);
  if (handbrake && Math.abs(steer) > 0.25 && Math.abs(vf) > 4)
    vr += steer * Math.abs(vf) * 1.15 * dt; // tail steps out

  // Recompose in the OLD basis: world velocity lags the turning nose,
  // which is exactly where drift comes from. Grip then bleeds the
  // sideways part away over the following frames.
  vx = fx * vf + rx * vr;
  vz = fz * vf + rz * vr;
  const drift = Math.atan2(vr, Math.max(1, Math.abs(vf)));
  return {yaw, vx, vz, speed: vf, lateral: vr, drift,
    sliding: Math.abs(vr) > 2.4 && Math.abs(vf) > 4,
    steerAngle};
}

// Should a pedestrian dive out of the way? True when a fast vehicle
// is bearing down on them: close, ahead of the vehicle, and roughly
// in its path. Returns the flee direction (perpendicular escape plus
// away-from-vehicle) and urgency 0..1.
export function pedThreat(px, pz, vx, vz, vyaw, vspeed) {
  const dx = px - vx, dz = pz - vz;
  const dist = Math.hypot(dx, dz);
  const speed = Math.abs(vspeed);
  if (speed < 5 || dist > 16 || dist < 0.001)
    return {threat: false, urgency: 0, dirX: 0, dirZ: 0};
  const fx = Math.sin(vyaw) * Math.sign(vspeed);
  const fz = Math.cos(vyaw) * Math.sign(vspeed);
  const ahead = (dx * fx + dz * fz) / dist;
  const lateral = dx * -fz + dz * fx; // signed offset from the path
  if (ahead < 0.55 || Math.abs(lateral) > 3.4)
    return {threat: false, urgency: 0, dirX: 0, dirZ: 0};
  const side = lateral >= 0 ? 1 : -1;
  // Escape sideways (away from the path line) and slightly away.
  let dirX = -fz * side + dx / dist * 0.45;
  let dirZ = fx * side + dz / dist * 0.45;
  const n = Math.hypot(dirX, dirZ) || 1;
  dirX /= n; dirZ /= n;
  const urgency = clampNum(
    (1 - dist / 16) * 0.65 + clampNum(speed / 24, 0, 1) * 0.55, 0, 1);
  return {threat: true, urgency, dirX, dirZ};
}

// Speed feel: FOV widens and the chase camera pulls back a touch as
// pace rises, the classic arcade sense-of-speed cue.
export function fovForSpeed(speed, base = 58) {
  return base + clampNum(Math.abs(speed) / 26, 0, 1) * 8;
}
export function camDistance(base, speed) {
  return base + clampNum(Math.abs(speed) / 26, 0, 1) * 2.1;
}

// Crash severity 0..1 from impact speed, for shake/smoke/damage.
export function crashSeverity(speed) {
  return clampNum((Math.abs(speed) - 3) / 18, 0, 1);
}

// In-vehicle radio. Stations reshape the existing synthesized score:
// tempo/filter/gain in ambience.js, named here for HUD toasts.
export const RADIO_STATIONS = [
  {id: 'harbor', name: 'Harbor Light FM', tempo: 1, bright: 0.5, gain: 0.34},
  {id: 'sunset', name: 'Sunset Drive', tempo: 1.55, bright: 0.85, gain: 0.42},
  {id: 'night', name: 'Night Shift Radio', tempo: 0.72, bright: 0.28, gain: 0.3},
  {id: 'off', name: 'Radio off', tempo: 1, bright: 0.5, gain: 0},
];
export function nextStation(index) {
  return (index + 1) % RADIO_STATIONS.length;
}
