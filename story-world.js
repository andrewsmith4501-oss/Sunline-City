// Small reusable props made from Sunline's existing geometry and materials.
// Hide all distant actors and stage pieces to keep the mobile draw cost local.
export function makeStoryWorld({T, scene, human, box, mat, mergeFixed, ovoid, round, palette, landmarks}) {
  const coral = mat(0xf46c4c), teal = mat(0x157c7c);
  const cream = mat(0xffe5b6), ink = mat(0x192d40), brass = mat(0xe5ae52);
  const glow = new T.MeshBasicMaterial({color: 0xffaf68, toneMapped: false});
  const ice = new T.MeshBasicMaterial({color: 0xa6fff3, toneMapped: false});
  const group = (x,y,z) => {
    const g = new T.Group();
    g.position.set(x,y,z);
    scene.add(g);
    return g;
  };

  const captain = human(teal, mat(0xb76844));
  captain.position.set(-25.8,0.4,-131.8);
  // Sun visor, swept bun, gold studs and collar.
  ovoid(captain,round,ink,0,1.78,-0.21,0.15,0.16,0.13);
  ovoid(captain,round,cream,0,1.86,0,0.237,0.1,0.22);
  box(0.35,0.035,0.22,0,1.825,0.19,ink,captain);
  box(0.1,0.08,0.04,0,1.87,0.21,brass,captain);
  for (const side of [-1,1]) {
    ovoid(captain,round,brass,side*0.215,1.58,0.038,0.041,0.055,0.04);
    box(0.18,0.065,0.06,side*0.12,1.37,0.17,cream,captain).rotation.z = side*0.5;
  }
  mergeFixed(captain);

  const sol = human(coral, mat(0x8f533d));
  for (let i=0;i<7;i++) {
    const a = i*Math.PI/3.5;
    ovoid(sol,round,ink,Math.cos(a)*0.15,1.845,Math.sin(a)*0.14,0.12,0.127,0.11);
  }
  for (const side of [-1,1]) {
    box(0.038,0.28,0.042,side*0.231,1.8,-0.03,ink,sol);
    ovoid(sol,round,brass,side*0.243,1.665,0.012,0.065,0.115,0.103);
    ovoid(sol,round,ink,side*0.291,1.67,0.012,0.03,0.061,0.061);
  }
  box(0.34,0.16,0.045,0,1,0.208,ink,sol);
  box(0.24,0.045,0.012,0,1.02,0.234,ice,sol);
  mergeFixed(sol);

  const tower = group(18.8,0.36,6.8);
  box(0.55,1.07,0.48,0,0.53,0,ink,tower);
  box(1.32,0.75,0.62,0,1.36,0,teal,tower);
  box(1.2,0.55,0.06,0,1.37,-0.325,ink,tower);
  for (let i=-1;i<=1;i++) {
    box(0.23,0.13,0.08,i*0.37,1.45,-0.359,i===0?ice:glow,tower);
    ovoid(tower,round,cream,i*0.37,1.23,-0.38,0.074,0.074,0.059);
  }
  box(0.035,1.1,0.035,-0.5,2.21,0,brass,tower);
  ovoid(tower,round,glow,-0.5,2.8,0,0.065,0.065,0.065);
  mergeFixed(tower);

  const stage = group(-90,0.45,83);
  const lampRow = group(-90,0.45,83);
  box(8,0.21,2.7,0,0.1,0,palette.wood,stage);
  for (let side of [-1,1]) {
    const x = side*3.3;
    box(0.94,1.88,0.83,x,1.15,0,ink,stage);
    box(0.09,3.65,0.09,x,2,0.57,brass,stage);
    for (const y of [0.74,1.6]) {
      ovoid(stage,round,teal,x,y,-0.419,0.365,0.365,0.06);
      ovoid(stage,round,ink,x,y,-0.48,0.28,0.28,0.04);
      ovoid(stage,round,brass,x,y,-0.52,0.113,0.113,0.028);
    }
    for (let n=0;n<6;n++) {
      const k=side*(n+0.5);
      box(0.41,0.36,0.065,k*0.56,3.24+Math.abs(k)*0.086,0.54,n%2?coral:teal,stage).rotation.z=Math.PI/4;
      ovoid(lampRow,round,n%2?glow:ice,k*0.56,3.14+Math.abs(k)*0.086,0.47,0.11,0.11,0.11);
    }
  }
  box(2.4,1.04,0.84,0,0.73,0,teal,stage);
  box(2.63,0.13,1.03,0,1.28,0,cream,stage);
  box(1.38,0.22,0.73,0,1.45,-0.05,ink,stage);
  for (let n=0;n<11;n++) {
    box(0.1,0.25+Math.sin(n*1.82)*0.14,0.05,(n-5)*0.16,0.74,-0.437,n%3?brass:cream,stage);
  }
  // Broadcast deck, reel hubs and a desk mic angled toward the repairer.
  for (const side of [-1,1]) {
    ovoid(stage,round,brass,side*0.32,1.59,-0.07,0.19,0.043,0.19);
    ovoid(stage,round,ink,side*0.32,1.62,-0.07,0.063,0.025,0.063);
  }
  box(0.036,0.6,0.036,-0.55,1.63,0.3,brass,stage);
  box(0.046,0.43,0.046,-0.39,2.01,0.3,ink,stage).rotation.z=-1.08;
  ovoid(stage,round,ink,-0.18,2.12,0.36,0.097,0.098,0.13);
  mergeFixed(stage);
  mergeFixed(lampRow);
  // Supporting cast figures for campaign cutscenes. Colors match
  // campaign.js CAST; game.js passes {who,x,z} placements per scene.
  const castColors = {'Dana Cross':0x716286,'Victor Crane':0x304457,
    'Rey Venn':0xe5ae52,'Mina':0x52abaf,'Juno':0xff854d,'Wren':0x3c83a0,
    'Kit':0xc45a3c,'Tomas':0x658672};
  const castPool = Object.fromEntries(Object.entries(castColors)
    .map(([who,color],i) => {
      const g = human(mat(color), null, i % 5);
      g.visible = false;
      return [who, g];
    }));
  const listeners = [coral,brass,teal,cream].map((color,i) => {
    const g = human(color,null,i);
    g.position.set(-90+[-3.65,-1.72,1.76,3.65][i],0.4,81.1-i%2*0.55);
    g.rotation.y=(1.5-i)*0.34;
    return g;
  });

  for (const g of [captain,sol,tower,stage,lampRow,...listeners,
                   ...Object.values(castPool)]) g.visible=false;
  const near = (p, g, limit) => Math.hypot(p.x-g.position.x,p.z-g.position.z) < limit;
  // cast: [{who,x,z}] figures to stage (cutscene or talk target).
  // homes: post-campaign Inez on the pier, Sol at his stall.
  return function animate({p, cast = [], homes = false, showTower = false,
                           showStage = false, ending = null, time}) {
    const placed = new Map(cast.map(c => [c.who, c]));
    const figureFor = who => who === 'Inez Mora' ? captain
      : who === 'Sol Venn' ? sol : castPool[who];
    for (const [who, g] of Object.entries(castPool)) {
      const spot = placed.get(who);
      g.visible = Boolean(spot) && Math.hypot(p.x-spot.x, p.z-spot.z) < 60;
      if (g.visible) {
        g.position.set(spot.x, 0.4, spot.z);
        g.rotation.y = Math.atan2(p.x-spot.x, p.z-spot.z);
        g.userData.limbs[0][0].rotation.x = -0.38 + 0.16*Math.sin(2.2*time);
      }
    }
    const inezSpot = placed.get('Inez Mora');
    captain.visible = inezSpot
      ? Math.hypot(p.x-inezSpot.x, p.z-inezSpot.z) < 60
      : homes && near(p, captain, 45);
    if (inezSpot) captain.position.set(inezSpot.x, 0.4, inezSpot.z);
    else captain.position.set(-25.8, 0.4, -131.8);
    const solSpot = placed.get('Sol Venn');
    sol.visible = solSpot
      ? Math.hypot(p.x-solSpot.x, p.z-solSpot.z) < 60
      : homes && Math.hypot(p.x+53.1, p.z+64.2) < 45;
    if (solSpot) sol.position.set(solSpot.x, 0.4, solSpot.z);
    else sol.position.set(-53.1, 0.4, -64.2);
    sol.rotation.z = 0;
    for (const npc of [captain, sol]) if (npc.visible) {
      npc.rotation.y = Math.atan2(p.x-npc.position.x, p.z-npc.position.z);
      npc.userData.limbs[0][0].rotation.x = -0.38 + 0.16*Math.sin(2.2*time);
      npc.userData.limbs[1][0].rotation.x = 0;
    }
    tower.visible = showTower && near(p, tower, 42);
    stage.visible = showStage && near(p, stage, 48);
    lampRow.visible = stage.visible && Boolean(ending);
    if (lampRow.visible) {
      const rhythm = time*(ending==='museum'?3:5);
      glow.color.setHex(Math.sin(rhythm)>0?0xffefbd:0xff7852);
      ice.color.setHex(Math.sin(rhythm)>0?0x48c4c2:0xa6fff3);
    }
    for (const [i,person] of listeners.entries()) {
      person.visible = lampRow.visible && near(p,person,30);
      if (!person.visible) continue;
      const beat = Math.sin(time*(ending==='museum'?2.5:4.5)+i);
      person.rotation.z = 0.065*beat;
      person.userData.limbs[i%2][0].rotation.x = -2.44+0.33*beat;
      person.userData.limbs[i%2][0].rotation.z = (0.32+0.35*beat)*(i%2?1:-1);
    }
  };
}
