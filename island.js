// Big Island geography: pure data and math for the expanded map so node
// tests can cover it. game.js owns generation, collision use and drawing.
// The original city (x/z within ±122, beach at z≈-121) is untouched; new
// land wraps east (Eastport), south (farm belt) and southwest (airstrip).
// Rects are [x0, z0, x1, z1]. A canal inlet cuts the coast road east of the
// city; two bridge decks carry the roads over it.

export const LAND = [
  [-122, -132, 170, 122],    // original city + coast strip to the canal
  [190, -132, 390, 72],      // Eastport and its coast
  [170, -60, 190, 72],       // canal east bank south of the inlet mouth
  [170, 72, 390, 122],       // southeast fields between town and farm belt
  [-150, 122, 390, 246],     // south farm belt + southeast fields
  [-330, -20, -122, 246],    // west industrial + airstrip
  [-180, -20, -122, 122],    // west shore strip beside the city
];
export const BRIDGES = [
  [166, -114, 194, -102],    // coast highway bridge over the canal
  [166, 30, 194, 42],        // Palm Quarter road bridge
];
export const DOCKS = [
  [-32, -138, -18, -118],    // Bayview Pier (existing)
  [282, -142, 318, -118],    // Eastport Marina dock
  [388, -117, 404, -107],    // Lighthouse Point dock (0.14)
  [57, 244, 63, 255],        // South Shore dock (0.14)
  [-183, -32, -177, -18],    // West Bay dock (0.14)
];
// Axis-aligned road segments [x1, z1, x2, z2, width].
export const ROADS = [
  [-108, -108, 360, -108, 11],   // coast highway, city -> Eastport
  [108, 36, 360, 36, 10],        // Palm Quarter road east
  [-180, 36, -108, 36, 10],      // ...and west to the industrial shore
  [216, -108, 216, 36, 10],      // canal-east connector
  [252, -108, 252, 36, 10],      // Eastport grid
  [288, -108, 288, 36, 10],
  [324, -108, 324, 36, 10],
  [360, -108, 360, 180, 11],     // east shore road
  [216, -72, 360, -72, 10],
  [216, -36, 360, -36, 10],
  [216, 0, 360, 0, 10],
  [-288, 180, 360, 180, 11],     // south highway
  [-108, 144, 324, 144, 9],      // farm road
  [180, 36, 180, 180, 10],       // mid-island connector
  [324, 36, 324, 180, 10],
  [0, 108, 0, 180, 10],          // city south exits
  [-72, 108, -72, 180, 10],
  [72, 108, 72, 144, 9],
  [-180, 36, -180, 216, 10],     // west shore road to the airstrip
  [-180, 216, -140, 216, 9],     // airstrip access
  [-288, 180, -288, 216, 9],     // airfield west gate
];
export const RUNWAY = [-320, 208, -140, 224]; // 180 m, clear approaches
export const EASTPORT_BLOCKS = [];
for (const x of [270, 306, 342]) for (const z of [-90, -54, -18, 18])
  EASTPORT_BLOCKS.push([x - 13, z - 13, x + 13, z + 13]);

const inRect = (x, z, [x0, z0, x1, z1], r = 0) =>
  x >= x0 + r && x <= x1 - r && z >= z0 + r && z <= z1 - r;

// Raw union membership, no radius. North sand runs to the waterline at
// z=-131; past the boardwalk (z<-127) only the docks carry you, and
// only on foot / on a bike (r<0.7) — cars stay off the piers.
function inUnion(x, z, r) {
  if (DOCKS.some(d => inRect(x, z, d))) return r < 0.7;
  if (z < -131) return false;
  if (BRIDGES.some(b => inRect(x, z, b))) return true;
  return LAND.some(rect => inRect(x, z, rect));
}
export function landAt(x, z, r = 0) {
  if (!inUnion(x, z, r)) return false;
  if (r <= 0) return true;
  // Radius check against the union, not each rect: shrinking every rect
  // by r left a 2r-wide invisible wall along every seam where districts
  // touch (city/south belt at z=122, city/west shore at x=-122, ...).
  // Sampling the circle's cardinal points against the union keeps the
  // island edge solid while seams stay walkable.
  return inUnion(x + r, z, r) && inUnion(x - r, z, r) &&
    inUnion(x, z + r, r) && inUnion(x, z - r, r);
}
export function onBridge(x, z) { return BRIDGES.some(b => inRect(x, z, b)); }
export function onRoad(x, z) {
  return ROADS.some(([x1, z1, x2, z2, w]) =>
    x >= Math.min(x1, x2) - w / 2 && x <= Math.max(x1, x2) + w / 2 &&
    z >= Math.min(z1, z2) - w / 2 && z <= Math.max(z1, z2) + w / 2);
}
// Intersections plus spaced highway points: patrol, guide and traffic nodes.
export function roadNodes() {
  const nodes = [], seen = new Set();
  const add = (x, z) => {
    const key = x + ',' + z;
    if (!seen.has(key)) { seen.add(key); nodes.push({x, z}); }
  };
  for (const [x1, z1, x2, z2] of ROADS) {
    const len = Math.hypot(x2 - x1, z2 - z1), steps = Math.max(1, Math.round(len / 36));
    for (let i = 0; i <= steps; i++) add(Math.round(x1 + (x2 - x1) * i / steps), Math.round(z1 + (z2 - z1) * i / steps));
  }
  return nodes;
}
export function districtAt(x, z) {
  // Open water (0.14): boating and swimming get their own districts.
  if (x > 164 && x < 196 && z < -58 && z > -134) return 'THE CANAL';
  if (z < -140) return x > 205 ? 'EASTPORT CHANNEL' : x < -130 ? 'WEST BAY' : 'SUNLINE BAY';
  if (z > 252) return 'SOUTH SEA';
  if (x > 398) return 'EAST CHANNEL';
  if (x < -338) return 'WEST BAY';
  if (x > 205 && z < 60) return z < -96 ? 'EASTPORT MARINA' : 'EASTPORT';
  if (x < -130 && z > 150) return 'SUNLINE FIELD';
  if (x < -130) return 'WEST SHORE';
  if (z > 128) return x > 120 ? 'LARKSPUR FIELDS' : 'SOUTH BELT';
  if (x > 122) return 'CANAL COAST';
  if (z < -84) return 'BAYVIEW MARINA';
  if (z > 65) return 'NORTHLINE';
  if (z > 0) return 'SUNSPIRE DISTRICT';
  return 'PALM QUARTER';
}
// Player-centred minimap projection. Returns [px, py, clamped] where
// clamped marks targets outside the view (drawn pinned to the edge).
export function mapProject(x, z, cx, cz, size = 180, span = 340) {
  const r = size / span, half = size / 2;
  let px = half + (x - cx) * r, py = half + (z - cz) * r;
  const clamped = px < 6 || px > size - 6 || py < 6 || py > size - 6;
  px = Math.max(6, Math.min(size - 6, px));
  py = Math.max(6, Math.min(size - 6, py));
  return [px, py, clamped];
}
export const ISLAND_LANDMARKS = [
  {id:'eastport-marina', name:'Eastport Marina', x:300, z:-124,
   desc:'Fishing boats, gulls and the smell of diesel and oranges.'},
  {id:'eastport-main', name:'Eastport Main Street', x:288, z:-54,
   desc:'A smaller, slower main street under the palms.'},
  {id:'lighthouse-point', name:'Lighthouse Point', x:378, z:-104,
   desc:'The east light, watching the channel since before the ferry.'},
  {id:'larkspur-farm', name:'Larkspur Farm', x:180, z:158,
   desc:'Rows of larkspur and a barn older than the highway.'},
  {id:'airstrip', name:'Sunline Field', x:-196, z:196,
   desc:'One runway, one hangar, and a windsock with opinions.'},
  {id:'overlook', name:'Harborview Overlook', x:352, z:196,
   desc:'The whole island in one look, city to airstrip.'},
];
