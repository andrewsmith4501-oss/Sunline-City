// Chapter 4 — "Low Water". Continues Third Bell after either ending.
// Pure state machine, writing and cutscene scripts live here; game.js owns
// markers, timers, patrols and playback. Only completed beats persist, in
// the same sunline-v1 record under `chapter4` (0.9 saves simply lack it).

export const CHAPTER4_ENDINGS = {
  rally: {
    title: 'Low water, loud harbor',
    line: 'The broadcast rolls off Sunspire and the whole night shift answers — bakers, nurses, deckhands, cleaners. By dawn the ferry company has a petition with four hundred names and one very famous bell.',
    caption: 'The rally broadcast',
  },
  museum: {
    title: 'Behind glass',
    line: 'The bell sits in the maritime museum now, polished and silent, with a little card that gets Mum’s name almost right. The money fixes the roof, the stall, and half the harbor. Some nights Inez still rings a spoon against the railing, just to hear something answer.',
    caption: 'The museum bell',
  },
};

export const RALLY_SPOTS = [
  {id:'market', name:'Palm Market', x:-54, z:-65,
   line:'Market crew heard. Oranges at midnight, banners by dawn.'},
  {id:'gardens', name:'Skyline Gardens', x:54, z:43,
   line:'Garden relay crew heard. They’re bringing the fountain coins — for luck.'},
  {id:'court', name:'Northline court', x:-90, z:79,
   line:'The court heard. Somebody already chalked a bell at center court.'},
];
export const RALLY_IDS = RALLY_SPOTS.map(spot => spot.id);

// Stage flow: locked -> available -> sol -> part -> return -> rally ->
// gathering -> finale -> (museum: complete | rally: escape -> complete).
export const CHAPTER4_STAGES = [
  'locked', 'available', 'sol', 'part', 'return',
  'rally', 'gathering', 'finale', 'escape', 'complete',
];

export function chapterUnlocked(story) {
  return Array.isArray(story?.endings) && story.endings.length >= 1;
}

export function readChapter4(data, unlocked = false) {
  const endings = Array.isArray(data?.endings)
    ? [...new Set(data.endings.filter(id => Object.hasOwn(CHAPTER4_ENDINGS, id)))] : [];
  let stage = CHAPTER4_STAGES.includes(data?.stage) ? data.stage
    : endings.length ? 'complete' : 'available';
  if (!unlocked && stage !== 'complete') stage = 'locked';
  if (unlocked && stage === 'locked') stage = endings.length ? 'complete' : 'available';
  const rally = Array.isArray(data?.rally)
    ? [...new Set(data.rally.filter(id => RALLY_IDS.includes(id)))] : [];
  return {stage, endings, rally, completedOnce: data?.completedOnce === true || endings.length > 0};
}

const fresh = state => ({...state, rally:[...state.rally], endings:[...state.endings]});

// Returns {state, cash, standing, cutscene, message} or null for stale /
// out-of-order events, so double taps and old buttons can never pay twice.
// `unlocked` is whether Third Bell has an ending on record.
export function advanceChapter(state, event, unlocked = false) {
  if (!state || !event?.type) return null;
  const next = fresh(state);
  const firstRun = !state.completedOnce;
  const result = (cash = 0, standing = 0, cutscene = null, message = '') =>
    ({state:next, cash, standing, cutscene, message});

  switch (event.type) {
    case 'begin': // journal -> opening cutscene on the pier
      if (!unlocked || state.stage !== 'available') return null;
      next.stage = 'sol'; next.rally = [];
      return result(0, 0, 'opening', 'Low Water · Meet Sol at Palm Market');
    case 'plan': // talked to Sol; pirate broadcast needs a transmitter part
      if (state.stage !== 'sol') return null;
      next.stage = 'part';
      return result(0, firstRun ? 10 : 0, 'plan',
        'Low Water · Fetch the transmitter part from the east depot');
    case 'pickup':
      if (state.stage !== 'part') return null;
      next.stage = 'return';
      return result(0, 0, null,
        'Part aboard · Get it to Sol at Palm Market before the tide window closes');
    case 'timeout': // tide window missed: part goes back, try again
      if (state.stage !== 'return') return null;
      next.stage = 'part';
      return result(0, 0, null,
        'The tide window closed. The part is back at the depot — run it again.');
    case 'deliver':
      if (state.stage !== 'return') return null;
      next.stage = 'rally'; next.rally = [];
      return result(firstRun ? 150 : 0, firstRun ? 20 : 0, 'delivery',
        'Low Water · Spread the word: market, gardens, court');
    case 'rallySpot': {
      if (state.stage !== 'rally' || !RALLY_IDS.includes(event.id) ||
          state.rally.includes(event.id)) return null;
      next.rally = [...state.rally, event.id];
      const spot = RALLY_SPOTS.find(s => s.id === event.id);
      if (next.rally.length === RALLY_IDS.length) next.stage = 'gathering';
      return result(firstRun ? 25 : 0, firstRun ? 10 : 0, null,
        spot.line + (next.stage === 'gathering'
          ? ' Everyone’s heading to Northline court tonight.'
          : ' (' + next.rally.length + '/3)'));
    }
    case 'gather': // arrived at the court gathering
      if (state.stage !== 'gathering') return null;
      next.stage = 'finale';
      return result(0, 0, 'gathering', 'Low Water · The night shift is listening');
    case 'choose': {
      if (state.stage !== 'finale' || !Object.hasOwn(CHAPTER4_ENDINGS, event.ending)) return null;
      const isNew = !state.endings.includes(event.ending);
      if (event.ending === 'museum') {
        if (isNew) next.endings = [...state.endings, event.ending];
        next.stage = 'complete'; next.completedOnce = true;
        return result(isNew ? 600 : 0, isNew ? 25 : 0, 'finaleMuseum',
          CHAPTER4_ENDINGS.museum.title);
      }
      next.stage = 'escape';
      return result(0, 0, 'finaleRally',
        'The broadcast is live — and the patrol heard it too. Reach the safehouse!');
    }
    case 'escaped': {
      if (state.stage !== 'escape') return null;
      const isNew = !state.endings.includes('rally');
      if (isNew) next.endings = [...state.endings, 'rally'];
      next.stage = 'complete'; next.completedOnce = true;
      return result(isNew ? 300 : 0, firstRun ? 60 : 30, null,
        CHAPTER4_ENDINGS.rally.title);
    }
    case 'replay':
      if (!unlocked || state.stage !== 'complete') return null;
      next.stage = 'available'; next.rally = [];
      return result(0, 0, null, 'Low Water · Begin again from the journal');
    default:
      return null;
  }
}

// Objective copy per stage for the HUD card and journal.
export const CHAPTER4_OBJECTIVES = {
  locked:   {title:'Low Water', hint:'Finish Third Bell to unlock Chapter 4'},
  available:{title:'Low Water', hint:'Begin Chapter 4 from the journal'},
  sol:      {title:'Meet Sol at Palm Market', hint:'He has a plan. He always has a plan.'},
  part:     {title:'Fetch the transmitter part', hint:'East depot, by the avenue corner'},
  return:   {title:'Bring the part to Sol', hint:'Beat the tide window'},
  rally:    {title:'Spread the word', hint:'Market, gardens and court — any order'},
  gathering:{title:'Join the gathering', hint:'Northline court, tonight'},
  finale:   {title:'Choose the bell’s fate', hint:'Use the speakers by the court'},
  escape:   {title:'Reach the safehouse', hint:'Lose the patrol, then hold'},
  complete: {title:'Low Water', hint:'Chapter complete · replay from the journal'},
};

// --- Cutscene scripts ---------------------------------------------------
// Anchors park the player; shots frame Inez/Sol/crowd from the water side,
// the stall side and the court. Coordinates match story-world.js actors.
const PIER = [-25.8, 1.9, -131.8], MARKET = [-53.1, 1.8, -64.2];
const COURT = [-90, 2.2, 83], CROWD = [-90, 1.6, 80.5];

export const CUTSCENES = {
  opening: {
    id:'opening', exitYaw:0.25, title:'CHAPTER 4 · LOW WATER', anchor:[-24.2, -129.6, Math.PI],
    shots:[
      {from:[-14,3.2,-142], to:[-19,2.4,-138], lookFrom:PIER, lookTo:PIER, duration:4,
       speaker:'', line:'Morning after the last crossing. The harbor is holding its breath.'},
      {from:[-21.5,2.1,-134.5], to:[-22.6,1.9,-133.4], lookFrom:PIER, lookTo:PIER, duration:4,
       speaker:'Inez Mora', line:'Company men came at dawn, runner. Polite shoes. The route’s sold, the boat’s for scrap — and a museum buyer wants Mum’s bell for melting.'},
      {from:[-28.5,2.0,-134.8], to:[-27.6,1.85,-133.6], lookFrom:PIER, lookTo:PIER, duration:4,
       speaker:'Inez Mora', line:'Melting. Forty years of night shifts, and they’d pour her into a plaque. Sol’s got one of his plans. Go hear it before I do something nautical.'},
    ],
  },
  plan: {
    id:'plan', exitYaw:1.25, title:'', anchor:[-54.6, -62.6, Math.PI],
    shots:[
      {from:[-49,2.6,-70], to:[-51,2.1,-67], lookFrom:MARKET, lookTo:MARKET, duration:3.6,
       speaker:'Sol Venn', line:'There you are. Inez told you? Good. Then you know we’re not letting them melt that bell in silence.'},
      {from:[-56.5,2.0,-67.5], to:[-55.6,1.85,-66.2], lookFrom:MARKET, lookTo:MARKET, duration:4,
       speaker:'Sol Venn', line:'Sunspire can reach every kitchen radio in the district. One pirate broadcast, the whole night shift listening, and the company has to explain itself in public.'},
      {from:[-51.8,1.9,-60.5], to:[-52.4,1.8,-61.6], lookFrom:MARKET, lookTo:MARKET, duration:3.6,
       speaker:'Sol Venn', line:'I need the transmitter coil from the east depot, and the tide window’s short. Drive it back like the ferry’s leaving.'},
    ],
  },
  delivery: {
    id:'delivery', exitYaw:0.4, title:'', anchor:[-54.6, -62.6, Math.PI],
    shots:[
      {from:[-49.5,2.4,-69], to:[-51.2,2.0,-66.6], lookFrom:MARKET, lookTo:MARKET, duration:3.6,
       speaker:'Sol Venn', line:'That’s her. Warm as a held hand. Tower’s ours tonight, runner.'},
      {from:[-56.8,2.0,-66.8], to:[-55.8,1.85,-65.6], lookFrom:MARKET, lookTo:MARKET, duration:4,
       speaker:'Sol Venn', line:'Now the word has to travel faster than the company’s lawyers. Market, gardens, court. Tell them: Northline, tonight, bring somebody who works while the city sleeps.'},
    ],
  },
  gathering: {
    id:'gathering', title:'NORTHLINE · TONIGHT', anchor:[-90, 77.6, 0],
    shots:[
      {from:[-101,5.5,68], to:[-97,3.6,73], lookFrom:COURT, lookTo:CROWD, duration:4.2,
       speaker:'', line:'They came off shift in ones and twos, then in whole crews.'},
      {from:[-95.5,2.2,76.5], to:[-93.8,2.0,78.2], lookFrom:CROWD, lookTo:COURT, duration:4,
       speaker:'Sol Venn', line:'Look at that. Bakers, nurses, deckhands, cleaners. The city that only exists after dark.'},
      {from:[-84.5,2.1,76.8], to:[-86.2,1.95,78.4], lookFrom:COURT, lookTo:COURT, duration:4,
       speaker:'Inez Mora', line:'Whatever we choose tonight, runner — choose it like the third bell. For the ones still running.'},
    ],
  },
  finaleRally: {
    id:'finaleRally', exitYaw:1.0, title:'', anchor:[-90, 80.2, 0],
    shots:[
      {from:[-96,2.6,74], to:[-93.5,2.2,77], lookFrom:COURT, lookTo:COURT, duration:3.8,
       speaker:'Sol Venn', line:'Tower’s hot, court’s live. Say it with me, night shift — we are still here!'},
      {from:[-90,7.5,66], to:[-90,5.2,72], lookFrom:CROWD, lookTo:COURT, duration:4.2,
       speaker:'', line:'The bell rolls off Sunspire over every rooftop in the district. Somewhere across town, a patrol radio crackles — and turns toward the court.'},
    ],
  },
  finaleMuseum: {
    id:'finaleMuseum', title:'', anchor:[-90, 80.2, 0],
    shots:[
      {from:[-96,2.6,74], to:[-93.5,2.2,77], lookFrom:COURT, lookTo:COURT, duration:3.8,
       speaker:'Inez Mora', line:'Glass case, brass plaque, her name almost right. It isn’t nothing, runner. It just isn’t ringing.'},
      {from:[-84.8,2.2,75.5], to:[-86.5,2.0,77.8], lookFrom:CROWD, lookTo:COURT, duration:4.2,
       speaker:'Sol Venn', line:'Money fixes the roof, the stall, half the harbor. And every night, somebody here will ring a spoon on the railing. For her.'},
    ],
  },
};
