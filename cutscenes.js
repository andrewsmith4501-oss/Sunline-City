// Cutscene engine: data-driven shots with letterbox bars and subtitles.
//
// A scene is {id, title, anchor:[x,z,rotationY], shots:[shot]} and a shot is
// {from:[x,y,z], to:[x,y,z], lookFrom:[x,y,z], lookTo:[x,y,z],
//  duration:seconds, speaker, line}. The camera eases from -> to while the
// look target eases lookFrom -> lookTo. Tap / click / Space / E advances
// (first tap completes the typewriter line), SKIP ends the scene. The world
// keeps animating behind the bars; game.js locks player input while active.

export function easeInOut(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

const lerp3 = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// Pure camera pose for a shot at `elapsed` seconds. Reduced motion settles
// near the midpoint instead of travelling the full move.
export function shotPose(shot, elapsed, reducedMotion = false) {
  const duration = Math.max(0.1, shot.duration || 3);
  let t = easeInOut(elapsed / duration);
  if (reducedMotion) t = 0.5 + (t - 0.5) * 0.25;
  return {
    position: lerp3(shot.from, shot.to, t),
    look: lerp3(shot.lookFrom, shot.lookTo, t),
  };
}

export function validScene(scene) {
  return Boolean(scene && Array.isArray(scene.shots) && scene.shots.length &&
    scene.shots.every(shot =>
      ['from', 'to', 'lookFrom', 'lookTo'].every(key =>
        Array.isArray(shot[key]) && shot[key].length === 3 &&
        shot[key].every(Number.isFinite)) &&
      typeof shot.line === 'string' && shot.line.length > 0));
}

export function createCutscenePlayer({root, game}) {
  const speakerEl = root.querySelector('#cutscene-speaker');
  const lineEl = root.querySelector('#cutscene-line');
  const titleEl = root.querySelector('#cutscene-title');
  const skipEl = root.querySelector('#cutscene-skip');
  const reduced = typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = null, index = 0, elapsed = 0, typed = 0, onDone = null;

  function showShot() {
    const shot = scene.shots[index];
    elapsed = 0;
    typed = 0;
    speakerEl.textContent = shot.speaker || '';
    speakerEl.hidden = !shot.speaker;
    lineEl.textContent = '';
    titleEl.textContent = index === 0 ? (scene.title || '') : '';
  }
  function finish(skipped) {
    const done = onDone;
    scene = null; onDone = null; index = 0; elapsed = 0;
    root.classList.remove('show');
    game.classList.remove('cutscene');
    if (done) done(skipped);
  }
  function play(nextScene, done) {
    if (!validScene(nextScene)) { if (done) done(true); return false; }
    scene = nextScene; index = 0; onDone = done || null;
    game.classList.add('cutscene');
    root.classList.add('show');
    showShot();
    return true;
  }
  function advance() {
    if (!scene) return;
    const shot = scene.shots[index];
    if (typed < shot.line.length) { // first tap completes the line
      typed = shot.line.length;
      lineEl.textContent = shot.line;
      return;
    }
    index++;
    if (index >= scene.shots.length) finish(false);
    else showShot();
  }
  function skip() { if (scene) finish(true); }

  root.addEventListener('pointerdown', event => {
    if (event.target === skipEl) return;
    event.preventDefault();
    advance();
  });
  skipEl.addEventListener('click', event => {
    event.stopPropagation();
    skip();
  });

  // Called every frame while active: typewriter + camera pose.
  function update(dt, camera) {
    if (!scene) return;
    elapsed += dt;
    const shot = scene.shots[index];
    if (typed < shot.line.length) {
      typed = Math.min(shot.line.length, typed + dt * 46);
      lineEl.textContent = shot.line.slice(0, Math.floor(typed));
    }
    const pose = shotPose(shot, elapsed, reduced);
    // A breath of handheld sway once the move settles, so held shots live.
    const sway = reduced ? 0 : Math.min(1, elapsed / (shot.duration || 3)) * 0.045;
    camera.position.set(
      pose.position[0] + Math.sin(elapsed * 0.6) * sway,
      pose.position[1] + Math.sin(elapsed * 0.83 + 1.4) * sway * 0.6,
      pose.position[2]);
    camera.lookAt(pose.look[0], pose.look[1], pose.look[2]);
  }

  return {
    play, advance, skip, update,
    get active() { return Boolean(scene); },
    get state() {
      return scene
        ? {active:true, id:scene.id, shot:index, shots:scene.shots.length}
        : {active:false, id:null, shot:0, shots:0};
    },
  };
}
