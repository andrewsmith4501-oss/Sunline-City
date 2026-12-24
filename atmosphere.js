import * as T from './vendor/three.module.min.js?v=0.11.0';

// Living air over the city: warm lamp halos that bloom at dusk and gulls
// working the beachfront. Both are single cheap draws, tier-independent.
export function createAtmosphere(scene) {
  const lampPositions = [];
  let glow = null, glowUniforms = null;

  function lamp(x, y, z) { lampPositions.push(x, y, z); }
  function finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(lampPositions, 3));
    glowUniforms = { strength: { value: 0 }, pixelRatio: { value: 1 } };
    const material = new T.ShaderMaterial({
      uniforms: glowUniforms, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        uniform float pixelRatio; varying float fade;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          float dist = max(1., -mv.z);
          fade = smoothstep(150., 55., dist);
          gl_PointSize = clamp(540. * pixelRatio / dist, 2., 92. * pixelRatio);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float strength; varying float fade;
        void main(){
          float d = length(gl_PointCoord - .5) * 2.;
          float halo = pow(max(0., 1. - d), 2.6);
          gl_FragColor = vec4(vec3(1., .72, .42) * halo * strength * fade, 1.);
        }`,
    });
    glow = new T.Points(geometry, material);
    glow.frustumCulled = false;
    glow.renderOrder = 60;
    scene.add(glow);
  }

  // Gulls: two swept wing quads flapping around slow circles over the water.
  const gullMaterial = new T.MeshBasicMaterial({
    color: 0xf6fbff, side: T.DoubleSide, transparent: true, opacity: 0.95, fog: true,
  });
  const wingGeo = new T.BufferGeometry();
  wingGeo.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, 0.16, 1.15, 0, -0.34, 0, 0, -0.3,
  ], 3));
  wingGeo.computeVertexNormals();
  const bodyGeo = new T.ConeGeometry(0.09, 0.72, 6);
  bodyGeo.rotateX(Math.PI / 2);
  const gulls = [];
  for (let i = 0; i < 14; i++) {
    const bird = new T.Group();
    const left = new T.Mesh(wingGeo, gullMaterial);
    const right = new T.Mesh(wingGeo, gullMaterial);
    right.scale.x = -1;
    bird.add(left, right, new T.Mesh(bodyGeo, gullMaterial));
    scene.add(bird);
    gulls.push({
      bird, left, right,
      cx: -95 + (i * 53) % 190, cz: -132 - (i * 29) % 46,
      radius: 13 + (i * 7) % 22, height: 15 + (i * 11) % 17,
      speed: (0.055 + (i % 5) * 0.012) * (i % 3 ? 1 : -1),
      phase: i * 1.71, flap: 5.2 + (i % 4) * 0.7,
    });
  }

  function update(t, dark, pixelRatio) {
    if (glowUniforms) {
      glowUniforms.strength.value = 0.05 + dark * 1.15;
      glowUniforms.pixelRatio.value = pixelRatio;
      glow.visible = dark > 0.02;
    }
    gullMaterial.opacity = 0.95 * (1 - dark * 0.88);
    for (const g of gulls) {
      g.bird.visible = dark < 0.96;
      if (!g.bird.visible) continue;
      const a = g.phase + t * g.speed;
      const x = g.cx + Math.cos(a) * g.radius;
      const z = g.cz + Math.sin(a) * g.radius * 0.55;
      const y = g.height + Math.sin(t * 0.5 + g.phase) * 1.6;
      const vx = -Math.sin(a) * Math.sign(g.speed);
      const vz = Math.cos(a) * 0.55 * Math.sign(g.speed);
      g.bird.position.set(x, y, z);
      g.bird.rotation.y = Math.atan2(vx, vz);
      g.bird.rotation.z = 0.32 * Math.sign(g.speed);
      const glide = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.23 + g.phase * 2));
      const flap = Math.sin(t * g.flap + g.phase) * 0.62 * glide;
      g.left.rotation.z = flap;
      g.right.rotation.z = -flap;
    }
  }
  return { lamp, finish, update };
}
