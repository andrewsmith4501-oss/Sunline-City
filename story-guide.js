// Route to the public entrance of each stop using the city's road grid.
// The guide only suggests a path. It never moves or steers the player.
const entries = {
  marina: [-25, -108], market: [-54, -72], spire: [18, 0],
  gardens: [54, 36], northline: [-90, 72], depot: [72, 72], safehouse: [-72, 72],
  pier: [-25, -108], plaza: [-18, -90], diner: [0, -18],
  grocery: [-72, -54], radio: [0, -54], garage: [0, -72],
  court: [-90, 72], eastMarina: [288, -108], eastMain: [288, -54],
  farm: [180, 144], airstrip: [-180, 180], lighthouse: [360, -108]
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const length = points => points.slice(1).reduce((n, p, i) => n + distance(points[i], p), 0);

export function planStreets(grid, landmarks, canMove, extraNodes = []) {
  const roads = grid.flatMap(x => grid.map(z => ({x,z})));
  for (const n of extraNodes) if (!roads.some(r => r.x===n.x && r.z===n.z)) roads.push({x:n.x,z:n.z});
  const entrances = Object.fromEntries(Object.entries(entries).map(([id, [x,z]]) => [id, {x,z}]));
  roads.push(...Object.values(entrances));
  const links = new Map(roads.map(a => [a, roads.filter(b =>
    a !== b && (a.x === b.x || a.z === b.z) && distance(a,b) <= 40
  )]));
  const routes = {};
  // Cache a shortest path from every junction to each entrance.
  for (const {id, position} of landmarks) {
    const remaining = new Set(roads), paths = new Map();
    const start = entrances[id] || roads.reduce((best, road) =>
      distance(road, position) < distance(best, position) ? road : best, roads[0]);
    paths.set(start, {cost: distance(start, position), points: [start, position]});
    while (remaining.size) {
      let nearest = null, cost = Infinity;
      for (const road of remaining) {
        const path = paths.get(road);
        if (path && path.cost < cost) { nearest = road; cost = path.cost; }
      }
      if (!nearest) break;
      remaining.delete(nearest);
      for (const adjacent of links.get(nearest)) {
        const next = cost + distance(nearest, adjacent);
        if (next < (paths.get(adjacent)?.cost ?? Infinity)) {
          paths.set(adjacent, {cost: next, points: [adjacent, ...paths.get(nearest).points]});
        }
      }
    }
    routes[id] = {paths, position};
  }

  function visible(a, b) {
    const steps = Math.ceil(distance(a,b) / 0.7);
    for (let i = 1; i <= steps; i++) {
      if (!canMove(a.x + (b.x-a.x)*i/steps, a.z + (b.z-a.z)*i/steps, 0.42)) return false;
    }
    return true;
  }

  return function route(player, id) {
    const {paths, position} = routes[id];
    const start = {x: player.x, z: player.z};
    const direct = distance(start, position);
    let points = [position];
    if (direct > 42 || !visible(start, position)) {
      let best = Infinity;
      for (const [node, path] of paths) {
        const d = distance(start, node);
        const cost = d + path.cost;
        if (d <= 52 && cost < best && visible(start, node)) {
          best = cost;
          points = path.points;
        }
      }
    }
    // Skip a nearly reached corner as soon as the next street is clear.
    while (points.length > 1 && distance(start,points[0]) < 4 && visible(start,points[1])) {
      points = points.slice(1);
    }
    const line = [start, ...points];
    return {line, meters: Math.round(length(line))};
  };
}

export function makeChevrons(T, scene) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -0.65,0,-0.4, 0,0,0, 0,0,0.48, -0.65,0,0.08,
     0.65,0,0.08, 0.65,0,-0.4
  ],3));
  geometry.setIndex([0,1,2, 2,3,0, 1,5,4, 4,2,1]);
  const material = new T.MeshBasicMaterial({
    color: 0xff725c, side: T.DoubleSide, transparent: true, opacity: 0.91,
    depthWrite: false, toneMapped: false
  });
  const arrows = new T.InstancedMesh(geometry, material, 10);
  arrows.frustumCulled = false;
  arrows.visible = false;
  scene.add(arrows);
  const marker = new T.Object3D();
  return function show(line) {
    arrows.visible = Boolean(line);
    if (!line) return;
    let count = 0, covered = 0;
    for (let i=1; i<line.length && count<10; i++) {
      const a = line[i-1], b = line[i], len = distance(a,b);
      const bearing = Math.atan2(b.x-a.x,b.z-a.z);
      for (let d = 3 + count * 3 - covered; d < len && count<10; d += 3) {
        if (i === line.length-1 && d > len-2) break;
        const x = a.x + Math.sin(bearing)*d, z = a.z + Math.cos(bearing)*d;
        const street = Math.abs(x-Math.round(x/36)*36) < 5 || Math.abs(z-Math.round(z/36)*36) < 5;
        marker.position.set(x, z < -114 || !street ? 0.56 : 0.12, z);
        marker.rotation.y = bearing;
        marker.updateMatrix();
        arrows.setMatrixAt(count++, marker.matrix);
      }
      covered += len;
    }
    arrows.count = count;
    arrows.instanceMatrix.needsUpdate = true;
  };
}
