// Open Doors (0.12): enterable interiors. Pure registry, purchase logic
// and save parsing live here for node tests; createInteriors() builds the
// door facades and rooms. Rooms sit in an offset dollhouse area far east
// of the island (x≈2000, floor at y=0) so existing collision, floorAt and
// camera code keep working; game.js owns transitions and state. Only the
// room the player is inside is visible, so draw cost stays tiny.

// door: [x, z] on the street facade; out: outward normal the player
// stands on. Room-local layout is shared: 16×11 m, exit door centred on
// the south wall, counter + NPC to the north, props east and west.
const ROOM = {w:16, d:11, spawn:[0, 3.0], exit:[0, 5.5], npc:[-1, -4.4],
  obstacles:[
    [-3.4, -3.6, 1.4, -2.6],   // counter
    [-7.6, -5.5, -4.0, -4.7],  // north-west shelves
    [2.0, -5.5, 7.6, -4.7],    // north-east shelves
    [4.2, -0.5, 7.4, 2.5],     // east props
    [-7.4, -0.5, -4.6, 2.2],   // west props
  ]};

export const INTERIORS = [
  {id:'grocery', name:'Palm Grocery', short:'GROCERY', theme:'grocery',
   door:[-66.2, -54], out:[-1, 0], wall:0xf0d9a8, accent:0x52abaf,
   npc:{name:'Mina', color:0x52abaf, lines:[
     '“Oranges came in with the dawn boat. Night shift gets first pick, always. Jules Vale gets second.”',
     '“Sol’s radio plays in here all day. He says it keeps the milk honest.”',
     '“Bag’s looking light. Snack for the road? Twenty, same as the kiosk.”',
     '“Captain Inez buys peppermints for the whole ferry crew. I still stock them.”']},
   actions:[{id:'snack', at:[-1, -1.9], label:'BUY SNACK<small>$20</small>'}]},
  {id:'radio', name:'Sol’s Radio Repair', short:'RADIO SHOP', theme:'radio',
   door:[6.4, -54], out:[-1, 0], wall:0xe8b4a0, accent:0xf46c4c,
   npc:{name:'Rey', color:0xf46c4c, lines:[
     '“Sol’s out saving the harbor again, so I mind the bench. Everything here hums.”',
     '“That deck recorded Crane admitting the forgery. Sol keeps it like a trophy.”',
     '“A proper cab radio pays for itself — dispatch tips run ten percent kinder.”',
     '“If it crackles, it’s alive. If it sings, Sol fixed it.”']},
   actions:[{id:'radio', at:[-1, -1.9], label:'CAB RADIO<small>$250</small>'}]},
  {id:'diner', name:'Harborlight Diner', short:'DINER', theme:'diner',
   door:[-6.4, -18], out:[1, 0], wall:0xa8c8bc, accent:0xff854d,
   npc:{name:'Juno', color:0xff854d, lines:[
     '“Sit anywhere, Jules. Coffee’s strong enough to ring Rosa’s bell itself.”',
     '“Night crew eats at dawn, dawn crew eats at midnight. I just keep the grill hot.”',
     '“Full plate’ll fix whatever the patrol did to you. Thirty-five.”',
     '“Captain Inez takes the corner booth when she’s in. Nobody else sits there.”']},
   actions:[{id:'meal', at:[-1, -1.9], label:'EAT MEAL<small>$35 · FULL HEAL</small>'}]},
  {id:'safehouse', name:'Northline Safehouse', short:'SAFEHOUSE', theme:'home',
   door:[-63, 66.6], out:[0, 1], wall:0xf2e3c8, accent:0x716286, gated:'home',
   npc:{name:'Tomas', color:0x716286, lines:[
     '“Porch light’s on, kettle’s warm. You look like the whole island chased you.”',
     '“Rest a few hours. The city keeps your place, I promise.”',
     '“Forty years I ran for Rosa’s bell. Now I keep the door for the night shift.”',
     '“Spare key’s under the mat. It always was. Don’t tell the patrol.”']},
   actions:[{id:'rest', at:[3.4, 1.0], label:'REST<small>HEAL · +4 HOURS</small>'}]},
  {id:'eaststore', name:'Eastport General Store', short:'GENERAL STORE', theme:'store',
   door:[276.2, -63.2], out:[0, -1], wall:0xc4d4e8, accent:0x3c83a0,
   npc:{name:'Wren', color:0x3c83a0, lines:[
     '“Eastport’s slower than the city. Crane wanted it gone; we like it that way. Mostly.”',
     '“Postcards keep turning up pinned around the island. Board by the wall tracks them.”',
     '“Fishing fleet buys snacks by the crate. You, I’ll sell one at a time.”',
     '“Lighthouse keeper’s kid owes me three dollars and a story.”']},
   actions:[{id:'snack', at:[-1, -1.9], label:'BUY SNACK<small>$20</small>'},
            {id:'hints', at:[-6.8, 3.8], label:'READ BOARD<small>POSTCARDS</small>'}]},
  {id:'hangar', name:'Sunline Field Office', short:'FIELD OFFICE', theme:'hangar',
   door:[-162, 191.4], out:[0, 1], wall:0xb8c8ce, accent:0xc45a3c,
   npc:{name:'Kit', color:0xc45a3c, lines:[
     '“One runway, one plane, one mechanic. That’s the whole airline.”',
     '“She’s airworthy, mostly. The windsock has opinions about the rest. She’s on the apron, keys in.”',
     '“Lesson voucher’s a hundred fifty — buys you my voice in your ear, not the plane. She flies either way.”',
     '“Jules flies the escape route now. I taught that kid everything.”']},
   actions:[{id:'voucher', at:[-1, -1.9], label:'LESSON VOUCHER<small>$150</small>'}]},
];
export const INTERIOR_IDS = INTERIORS.map(i => i.id);
export const interiorById = id => INTERIORS.find(i => i.id === id) || null;

// Offset dollhouse rooms: far from the island, floor top at y=0.
export const roomOrigin = def => [2000 + INTERIORS.indexOf(def) * 80, 2000];
export const standPoint = def =>
  [def.door[0] + def.out[0] * 1.7, def.door[1] + def.out[1] * 1.7];
export const localToWorld = (def, [x, z]) => {
  const [ox, oz] = roomOrigin(def);
  return [ox + x, oz + z];
};
export const spawnPoint = def => localToWorld(def, ROOM.spawn);
export const exitPoint = def => localToWorld(def, ROOM.exit);
export const npcPoint = def => localToWorld(def, ROOM.npc);

// Collision inside a room, in world coordinates.
export function interiorCanMove(def, x, z, r = 0.38) {
  const [ox, oz] = roomOrigin(def);
  const lx = x - ox, lz = z - oz;
  if (Math.abs(lx) > ROOM.w / 2 - r || Math.abs(lz) > ROOM.d / 2 - r) return false;
  if (Math.hypot(lx - ROOM.npc[0], lz - ROOM.npc[1]) < r + 0.5) return false;
  return !ROOM.obstacles.some(([x0, z0, x1, z1]) =>
    lx + r > x0 && lx - r < x1 && lz + r > z0 && lz - r < z1);
}
export {ROOM as INTERIOR_ROOM};

// Purchases and free actions. Pure: takes a state slice, returns the
// next slice plus a toast message. game.js applies and saves.
export const ITEMS = {
  snack:{price:20}, meal:{price:35}, radio:{price:250},
  voucher:{price:150}, rest:{price:0}, hints:{price:0},
};
export function applyPurchase(state, itemId) {
  const item = ITEMS[itemId];
  const s = {cash:0, snacks:0, health:100, radio:false, voucher:false, ...state};
  if (!item) return {ok:false, state:s, message:'Nothing to buy here.'};
  if (itemId === 'snack' && s.snacks >= 5)
    return {ok:false, state:s, message:'Your bag is full (5 snacks).'};
  if (itemId === 'meal' && s.health >= 100)
    return {ok:false, state:s, message:'Already full. Juno waves the plate away.'};
  if (itemId === 'radio' && s.radio)
    return {ok:false, state:s, message:'Cab radio already fitted. Dispatch loves you.'};
  if (itemId === 'voucher' && s.voucher)
    return {ok:false, state:s, message:'Voucher’s already in your pocket, pilot.'};
  if (s.cash < item.price)
    return {ok:false, state:s,
      message:'You need $' + item.price + ' in game cash. The night shift pays, remember?'};
  s.cash -= item.price;
  const messages = {
    snack:'Snack in the bag. Eat it when the patrol gets personal.',
    meal:'Full plate, full health. Harborlight magic.',
    radio:'Cab radio fitted · taxi & delivery pay +10% from here on.',
    voucher:'Flight lesson voucher bought. Kit salutes with a wrench.',
    rest:'You rest while the island turns. Health restored.',
    hints:'',
  };
  if (itemId === 'snack') s.snacks++;
  if (itemId === 'meal' || itemId === 'rest') s.health = 100;
  if (itemId === 'radio') s.radio = true;
  if (itemId === 'voucher') s.voucher = true;
  return {ok:true, state:s, message:messages[itemId]};
}

export function readInteriorSave(data) {
  const visited = Array.isArray(data?.visited)
    ? [...new Set(data.visited.filter(id => INTERIOR_IDS.includes(id)))] : [];
  return {radio:data?.radio === true, voucher:data?.voucher === true, visited};
}

// --- 3D construction (browser only; deps injected from game.js) ---
export function createInteriors({T, scene, human, animatePerson, mat, matte, palette}) {
  const imat = (color, rough = 0.85) => {
    const m = mat(color, rough);
    m.userData.noShadow = true; // warm flat interior light, no shadow acne
    return m;
  };
  const unit = new T.BoxGeometry(1, 1, 1);
  const cyl = new T.CylinderGeometry(1, 1, 1, 12);
  const sph = new T.SphereGeometry(1, 10, 7);
  const B = (parent, w, h, d, x, y, z, m, ry = 0) => {
    const mesh = new T.Mesh(unit, m);
    mesh.scale.set(w, h, d); mesh.position.set(x, y, z); mesh.rotation.y = ry;
    parent.add(mesh); return mesh;
  };
  const C = (parent, r, h, x, y, z, m) => {
    const mesh = new T.Mesh(cyl, m);
    mesh.scale.set(r, h, r); mesh.position.set(x, y, z);
    parent.add(mesh); return mesh;
  };
  const S = (parent, r, x, y, z, m) => {
    const mesh = new T.Mesh(sph, m);
    mesh.scale.setScalar(r); mesh.position.set(x, y, z);
    parent.add(mesh); return mesh;
  };
  const wood = imat(0x947154), darkWood = imat(0x6e4f38), cream = imat(0xf6e7d7);
  const windowMats = [];
  const glowMat = () => {
    const m = new T.MeshBasicMaterial({color:0xffd9a0, transparent:true, opacity:.92});
    return m;
  };
  function signMesh(label, w, h) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const q = c.getContext('2d');
    q.fillStyle = '#193645'; q.fillRect(0, 0, 512, 128);
    q.strokeStyle = '#f0bb84'; q.lineWidth = 8; q.strokeRect(5, 5, 502, 118);
    q.fillStyle = '#f5dbb5'; q.font = 'bold 46px system-ui';
    q.textAlign = 'center'; q.textBaseline = 'middle';
    q.fillText(label, 256, 64, 470);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return new T.Mesh(new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({map:tex, transparent:true}));
  }

  // Street facades: glowing doorway, sign and light spill on the pavement.
  const doors = INTERIORS.map(def => {
    const g = new T.Group();
    g.position.set(def.door[0], 0, def.door[1]);
    g.rotation.y = Math.atan2(def.out[0], def.out[1]);
    const wall = imat(def.wall), accent = imat(def.accent);
    B(g, 3.6, 3.3, .22, 0, 1.65, -.14, wall);
    B(g, 3.9, .3, .5, 0, 3.42, -.05, accent);
    const glow = glowMat();
    const doorPlane = B(g, 1.25, 2.35, .08, 0, 1.18, .02, glow);
    B(g, .14, 2.5, .16, -.72, 1.25, .05, darkWood);
    B(g, .14, 2.5, .16, .72, 1.25, .05, darkWood);
    B(g, 1.6, .16, .16, 0, 2.56, .05, darkWood);
    S(g, .055, .48, 1.15, .1, imat(0xffba5c, .4));
    const sign = signMesh(def.name.toUpperCase(), 3.1, .72);
    sign.position.set(0, 2.98, .06);
    g.add(sign);
    const spill = new T.Mesh(new T.PlaneGeometry(2.6, 2.2),
      new T.MeshBasicMaterial({color:0xffc98a, transparent:true, opacity:.34,
        blending:T.AdditiveBlending, depthWrite:false}));
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(0, .06, 1.15);
    g.add(spill);
    B(g, 2.0, .12, .8, 0, .06, .45, imat(0xc5bcac));
    const backSign = signMesh(def.name.toUpperCase(), 3.1, .72);
    backSign.position.set(0, 2.98, -.28);
    backSign.rotation.y = Math.PI;
    g.add(backSign);
    B(g, 2.2, 1.3, .06, 0, 1.55, -.27, glow);
    scene.add(g);
    return {def, group:g, glow, spill};
  });

  function shelfRun(g, x0, x1, z, accent) {
    const goods = [0xf1b475, 0x73baba, 0xe9c8a3, 0xc87879, 0x8bbec6, 0xf4c57a];
    B(g, x1 - x0, 2.3, .55, (x0 + x1) / 2, 1.15, z, darkWood);
    for (let level = 0; level < 3; level++) {
      const y = .55 + level * .68;
      B(g, x1 - x0 - .2, .07, .62, (x0 + x1) / 2, y, z + .05, wood);
      for (let x = x0 + .45; x < x1 - .3; x += .62)
        B(g, .4, .42, .4, x, y + .26, z + .08,
          imat(goods[Math.abs(Math.round(x * 7 + level * 3)) % goods.length]));
    }
    B(g, x1 - x0, .16, .7, (x0 + x1) / 2, 2.42, z, accent);
  }
  function tableSet(g, x, z, accent) {
    C(g, .72, .09, x, .78, z, cream);
    C(g, .09, .78, x, .39, z, darkWood);
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const cx = x + Math.sin(a) * 1.15, cz = z + Math.cos(a) * 1.15;
      B(g, .5, .08, .5, cx, .48, cz, accent, a);
      B(g, .5, .55, .08, cx + Math.sin(a) * .24, .8, cz + Math.cos(a) * .24, accent, a);
      B(g, .08, .48, .08, cx, .24, cz, darkWood);
    }
    C(g, .16, .05, x + .25, .86, z + .15, imat(0xffffff));
    C(g, .07, .12, x - .3, .9, z - .2, imat(0xc45a3c));
  }
  function buildRoom(def) {
    const [ox, oz] = roomOrigin(def);
    const g = new T.Group();
    g.position.set(ox, 0, oz);
    const wall = imat(def.wall), accent = imat(def.accent);
    const wallLow = imat(new T.Color(def.wall).multiplyScalar(.82).getHex());
    // Floor planks + rug.
    for (let i = 0; i < 11; i++)
      B(g, ROOM.w, .1, 1, 0, -.05, -5 + i, imat(i % 2 ? 0xa87c50 : 0x9a6f45));
    B(g, 5.6, .045, 3.4, 0, .03, 1.6, accent);
    B(g, 5.0, .05, 2.9, 0, .04, 1.6, imat(0xf0d9a8));
    // Walls (open-top dollhouse), wainscot, trim, glowing windows.
    const winMat = imat(0xffd9a0, .4);
    winMat.emissive = new T.Color(0xffb45e);
    winMat.emissiveIntensity = .35;
    windowMats.push(winMat);
    const wallRun = (w, x, z, ry) => {
      B(g, w, 3.6, .25, x, 1.8, z, wall, ry);
      B(g, w, 1.0, .3, x, .5, z, wallLow, ry);
      B(g, w, .18, .34, x, 3.62, z, darkWood, ry);
    };
    wallRun(ROOM.w + .5, 0, -ROOM.d / 2 - .12, 0);
    wallRun(ROOM.d + .5, -ROOM.w / 2 - .12, 0, Math.PI / 2);
    wallRun(ROOM.d + .5, ROOM.w / 2 + .12, 0, Math.PI / 2);
    // South wall in two runs around the exit door.
    B(g, 7.2, 3.6, .25, -4.4, 1.8, ROOM.d / 2 + .12, wall);
    B(g, 7.2, 3.6, .25, 4.4, 1.8, ROOM.d / 2 + .12, wall);
    B(g, 1.7, 1.15, .25, 0, 3.05, ROOM.d / 2 + .12, wall);
    const exitGlow = glowMat();
    B(g, 1.25, 2.4, .1, 0, 1.2, ROOM.d / 2 + .1, exitGlow);
    B(g, .14, 2.55, .18, -.72, 1.27, ROOM.d / 2 + .05, darkWood);
    B(g, .14, 2.55, .18, .72, 1.27, ROOM.d / 2 + .05, darkWood);
    const exitSign = signMesh('EXIT · ' + def.name.toUpperCase(), 2.6, .6);
    exitSign.position.set(0, 2.78, ROOM.d / 2 - .06);
    exitSign.rotation.y = Math.PI;
    g.add(exitSign);
    for (const [x, z, ry] of [[-5.6, -ROOM.d / 2 + .02, 0], [4.6, -ROOM.d / 2 + .02, 0],
        [-ROOM.w / 2 + .02, 2.8, Math.PI / 2], [ROOM.w / 2 - .02, -2.6, -Math.PI / 2]]) {
      B(g, 1.9, 1.5, .08, x, 2.15, z, winMat, ry);
      B(g, 2.05, .1, .12, x, 2.95, z, darkWood, ry);
      B(g, 2.05, .1, .12, x, 1.35, z, darkWood, ry);
    }
    // Ceiling (Harbor Heat): a real lid instead of open sky, with
    // recessed panels; beams and lamps hang below it. Camera clamps
    // under it, so it reads as a room from every angle.
    B(g, ROOM.w + .6, .22, ROOM.d + .6, 0, 4.12, 0,
      imat(new T.Color(def.wall).multiplyScalar(.72).getHex()));
    for (const x of [-5.3, 0, 5.3]) for (const z of [-2.8, 2.8])
      B(g, 4.4, .1, 4.6, x, 3.99, z, cream);
    B(g, ROOM.w + .6, .3, .3, 0, 3.9, -ROOM.d / 2, accent);
    // Ceiling beams + hanging lamps.
    for (const x of [-5.3, 0, 5.3]) B(g, .28, .3, ROOM.d, x, 3.85, 0, darkWood);
    for (const x of [-4, 0, 4]) {
      C(g, .025, .65, x, 3.55, -1.2, imat(0x182f39));
      S(g, .21, x, 3.12, -1.2, winMat);
    }
    // Counter + shelves (match ROOM.obstacles).
    B(g, 4.8, 1.05, 1.0, -1, .53, -3.1, darkWood);
    B(g, 5.0, .1, 1.2, -1, 1.1, -3.1, cream);
    B(g, .55, .42, .45, .75, 1.37, -3.25, imat(0x304457));
    B(g, .4, .1, .34, .75, 1.63, -3.25, accent);
    shelfRun(g, -7.6, -4.0, -5.05, accent);
    shelfRun(g, 2.0, 7.6, -5.05, accent);
    // Themed dressing.
    const produce = [0xf1b475, 0x73baba, 0xc87879, 0xf4c57a];
    if (def.theme === 'grocery' || def.theme === 'store') {
      for (let i = 0; i < 6; i++)
        S(g, .2, -2.9 + i * .62, 1.32, -3.0, imat(produce[i % 4]));
      for (let i = 0; i < 4; i++) {
        B(g, 1.1, .8, 1.1, 5.0 + (i % 2) * 1.5, .4 + Math.floor(i / 2) * .82,
          .4, imat(produce[i % 4]));
        C(g, .42, .95, -6.4, .48, -.1 + i * .0, wood);
      }
      C(g, .5, 1.0, -6.4, .5, 1.3, accent);
      S(g, .55, -6.4, 1.45, 1.3, imat(0x4b9689));
      if (def.theme === 'store') {
        const board = signMesh('POSTCARD BOARD', 2.2, .55);
        board.position.set(-7.85, 2.2, 3.8);
        board.rotation.y = Math.PI / 2;
        g.add(board);
        for (let i = 0; i < 6; i++)
          B(g, .06, .42, .62, -7.88, 1.55 - Math.floor(i / 3) * .55,
            3.15 + (i % 3) * .68, imat(0xffe9b8));
      }
    } else if (def.theme === 'radio') {
      for (let i = 0; i < 4; i++) {
        B(g, .78, .5, .42, -3.0 + i * 1.05, 1.42, -3.15, imat(produce[i % 4]));
        C(g, .13, .06, -3.18 + i * 1.05, 1.42, -2.92, imat(0x182f39));
        C(g, .13, .06, -2.82 + i * 1.05, 1.42, -2.92, imat(0xffba5c));
      }
      tableSet(g, 5.8, 1.0, accent);
      B(g, 2.2, .9, .8, -6.0, .45, .8, darkWood);
      B(g, 1.8, .5, .6, -6.0, 1.15, .8, imat(0x304457));
      const poster = signMesh('THIRD BELL FM', 2.6, .65);
      poster.position.set(4.8, 2.5, -5.32);
      g.add(poster);
    } else if (def.theme === 'diner') {
      tableSet(g, 5.8, .2, accent);
      tableSet(g, 5.8, 2.0, accent);
      tableSet(g, -6.0, .8, accent);
      for (let i = 0; i < 4; i++) C(g, .17, .05, -2.8 + i * .8, 1.18, -3.0, imat(0xffffff));
      const menu = signMesh('MENU · PLATE $35', 2.8, .7);
      menu.position.set(4.8, 2.55, -5.32);
      g.add(menu);
    } else if (def.theme === 'home') {
      // Bed east (rest action spot), sofa west, kitchen counter north.
      B(g, 2.6, .5, 3.2, 5.8, .35, 1.0, darkWood);
      B(g, 2.4, .35, 3.0, 5.8, .72, 1.0, cream);
      B(g, 2.4, .22, 1.9, 5.8, .85, 1.55, accent);
      B(g, 1.5, .22, .7, 5.8, .92, -.15, imat(0xffffff));
      B(g, 2.9, .75, 1.1, -6.0, .5, .8, accent);
      B(g, 2.9, .8, .3, -6.0, 1.05, 1.35, accent);
      B(g, .5, .5, .5, -6.7, .95, .75, imat(0xf4c57a));
      C(g, .45, .08, -2.6, 1.2, -3.1, imat(0x304457));
      S(g, .24, -1.8, 1.32, -3.1, imat(0xc45a3c));
      const art = signMesh('HOME', 1.8, .5);
      art.position.set(-7.85, 2.3, -2.6);
      art.rotation.y = Math.PI / 2;
      g.add(art);
    } else if (def.theme === 'hangar') {
      for (let i = 0; i < 3; i++)
        B(g, .9, .45, .55, -2.9 + i * 1.15, 1.38, -3.15, imat(produce[i % 4]));
      B(g, 2.4, .12, 1.1, 5.8, .8, 1.0, darkWood);
      for (const dx of [-1, 1]) B(g, .12, .8, .9, 5.8 + dx, .4, 1.0, darkWood);
      B(g, 1.6, .06, .9, 5.8, .9, 1.0, imat(0xe8f2f2));
      for (let i = 0; i < 3; i++)
        C(g, .42, .95, -6.6 + i * 1.0, .48, .9, imat(produce[(i + 1) % 4]));
      const poster = signMesh('SUNLINE FIELD', 2.8, .7);
      poster.position.set(4.8, 2.55, -5.32);
      g.add(poster);
      B(g, 1.9, .14, .5, -5.9, 2.3, -5.3, imat(0x73baba));
      B(g, .5, .7, .14, -6.7, 2.3, -5.3, imat(0xc45a3c));
    }
    // NPC behind the counter.
    const npc = human(imat(def.npc.color), null, INTERIORS.indexOf(def) % 5);
    npc.position.set(ROOM.npc[0], 0, ROOM.npc[1]);
    npc.scale.setScalar(.96);
    g.add(npc);
    g.visible = false;
    scene.add(g);
    return {def, group:g, npc, exitGlow};
  }
  const rooms = new Map(INTERIORS.map(def => [def.id, buildRoom(def)]));

  function update(t, dark, playerPos, currentId) {
    for (const door of doors) {
      const near = Math.hypot(playerPos.x - door.def.door[0],
        playerPos.z - door.def.door[1]) < 75;
      door.group.visible = near && !currentId;
      if (near) {
        door.glow.opacity = .8 + .18 * Math.sin(t * 2.4);
        door.spill.material.opacity = .16 + dark * .34;
      }
    }
    for (const m of windowMats) m.emissiveIntensity = .3 + dark * 1.7;
    for (const [id, room] of rooms) {
      room.group.visible = id === currentId;
      if (id === currentId) {
        animatePerson(room.npc, 0, t);
        room.exitGlow.opacity = .82 + .16 * Math.sin(t * 2.4);
        const dx = playerPos.x - (roomOrigin(room.def)[0] + ROOM.npc[0]);
        const dz = playerPos.z - (roomOrigin(room.def)[1] + ROOM.npc[1]);
        if (Math.hypot(dx, dz) < 6)
          room.npc.rotation.y += (Math.atan2(dx, dz) - room.npc.rotation.y) * .08;
      }
    }
  }
  return {doors, rooms, update};
}
