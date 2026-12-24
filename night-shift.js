// Night Shift: lost postcards, taxi fares, delivery rush, city standing
// and street life. Pure data and math live here so node tests can cover
// them; game.js owns markers, timers and toasts.

// Sixteen cards left around the island by people who meant to mail them.
// Every spot is reachable on foot (pier, boardwalk, plazas, parks, streets).
export const POSTCARDS = [
  {id:'pier', x:-25, z:-136, place:'Bayview Pier',
   line:'“Mum rang the third bell for runners. I still listen for it.” — I.'},
  {id:'rail', x:-53, z:-116.4, place:'the beach rail',
   line:'“Shift ends at dawn. The water does the talking until then.”'},
  {id:'market', x:-54, z:-57.5, place:'Palm Market',
   line:'“Sol fixed my radio for a bag of oranges. It only plays harbor stations now.”'},
  {id:'gardens', x:54, z:48.2, place:'Skyline Gardens',
   line:'“Fountain coins are just small anchors. We all stay a little longer.”'},
  {id:'court', x:-90, z:90, place:'Northline court',
   line:'“We sang the third bell so loud the ferry answered. Best night of my life.”'},
  {id:'spire', x:11.5, z:6.5, place:'Sunspire Tower',
   line:'“From the console you can hear every kitchen radio in the district.”'},
  {id:'pool', x:-24, z:-96, place:'the plaza pool',
   line:'“Night cleaners eat lunch here at 3 a.m. The city is ours then.”'},
  {id:'safehouse', x:-72, z:64, place:'Northline street',
   line:'“Left the porch light on for whoever’s walking home from the late boat.”'},
  {id:'garage', x:6.5, z:-66, place:'Sunline Garage',
   line:'“She purrs again. Tell the morning crew the taxi’s ready.”'},
  {id:'downtown', x:6.5, z:-6.5, place:'downtown corner',
   line:'“Two bells for leaving, three for running. I ran. I made it.”'},
  {id:'plaza', x:-18, z:-99, place:'Bayview Plaza',
   line:'“The courier knows every shortcut and pretends not to.”'},
  {id:'stage', x:-90, z:79.5, place:'the broadcast stage',
   line:'“Whoever you are: the night shift heard you. Thank you.”'},
  {id:'eastport', x:300, z:-121, place:'Eastport Marina',
   line:'“Fishing fleet leaves at four. The gulls clock in earlier.”'},
  {id:'lighthouse', x:374, z:-106, place:'Lighthouse Point',
   line:'“A light is just a bell you can see from farther away.”'},
  {id:'farm', x:180, z:152, place:'Larkspur Farm',
   line:'“Night shift ends, field shift begins. Same sky, different coffee.”'},
  {id:'airfield', x:-186, z:200, place:'Sunline Field',
   line:'“One runway, no tower radio. We wave planes in like ferries.”'},
];
export const POSTCARD_IDS = POSTCARDS.map(card => card.id);

// Standing: the district remembering what you have done for it.
export const RANKS = [
  {name:'Visitor', at:0},
  {name:'Local', at:60},
  {name:'Harbor Friend', at:160},
  {name:'Night Shift', at:320},
  {name:'Night Shift Legend', at:560},
];
export function rankFor(points) {
  let index = 0;
  RANKS.forEach((rank, i) => { if (points >= rank.at) index = i; });
  return {index, name:RANKS[index].name, next:RANKS[index + 1] || null,
          bonus:index * 0.05}; // fare/delivery pay bonus, up to +20%
}
// Returning players keep credit for what the old save already proves.
export function deriveStanding({endings = 0, discovered = 0, completed = 0} = {}) {
  return endings * 100 + discovered * 15 + completed * 25;
}
export function readNightShift(data, derived = 0) {
  const cards = Array.isArray(data?.postcards)
    ? [...new Set(data.postcards.filter(id => POSTCARD_IDS.includes(id)))] : [];
  const standing = Number.isFinite(data?.standing)
    ? Math.max(0, Math.floor(data.standing)) : derived;
  const streak = Number.isFinite(data?.streak)
    ? Math.max(0, Math.min(9, Math.floor(data.streak))) : 0;
  return {postcards:cards, standing, streak};
}

// Fare and delivery pay. Distance is straight-line metres between spots;
// timeLeft is seconds remaining when the job completes.
export function farePay(distance, timeLeft, bonus = 0) {
  const base = 30 + distance * 0.55;
  const tip = Math.max(0, Math.min(45, timeLeft * 0.9));
  return Math.round((base + tip) * (1 + bonus));
}
export function fareSeconds(distance) {
  return Math.round(35 + distance * 0.55);
}
export function deliveryPay(distance, timeLeft, streak = 0, bonus = 0) {
  const base = 25 + distance * 0.5;
  const fast = Math.max(0, Math.min(60, timeLeft * 1.1));
  const streakBonus = 1 + Math.min(streak, 8) * 0.06;
  return Math.round((base + fast) * streakBonus * (1 + bonus));
}
export function deliverySeconds(distance) {
  return Math.round(30 + distance * 0.5);
}

export const PASSENGERS = [
  {name:'Mara the baker', pickup:'“Flour on my shoes, sorry. Dawn shift waits for no one.”',
   dropoff:'“You drive like the ferry’s leaving. I like it.”'},
  {name:'Old Tomas', pickup:'“Third bell got me home for forty years, kid.”',
   dropoff:'“Tell Inez the harbor still owes me a dance.”'},
  {name:'Priya, night nurse', pickup:'“Quiet car, warm seat. You’re a saint.”',
   dropoff:'“Home before the sun. That’s the whole trick.”'},
  {name:'Deckhand Jo', pickup:'“Missed the crew bus again. Don’t tell the captain.”',
   dropoff:'“If she asks, I swam. Faster than walking, anyway.”'},
  {name:'Sol’s cousin Rey', pickup:'“Sol said the night drivers here know every shortcut.”',
   dropoff:'“He was right. He’ll be unbearable about it.”'},
  {name:'The lighthouse keeper’s kid', pickup:'“Dad says the light’s just a bell you can see.”',
   dropoff:'“Thanks. I’ll wave from the gallery tonight.”'},
];

export const STREET_LINES = [
  '“Third bell still rings in my head on the walk home.”',
  '“Market oranges at midnight. This city gets it.”',
  '“Ferry’s gone, but the harbor hums the same tune.”',
  '“Night shift coffee hits different by the water.”',
  '“Sol fixed my radio. Now it only plays the good station.”',
  '“You can hear the court singing from two streets over.”',
  '“Dawn crew’s coming. Time for the rest of us to vanish.”',
  '“Inez waved from the wheelhouse. Made my whole week.”',
  '“Postcards keep turning up. Somebody’s mailing the past.”',
  '“Taxi drivers here know who’s running late by the footsteps.”',
];

// After the broadcast, Inez and Sol keep talking. Lines rotate per visit
// and remember which ending(s) the player chose.
export function postStoryLines(who, endings = [], chapterEnding = null) {
  const tape = endings.includes('tape'), crowd = endings.includes('crowd');
  if (who === 'inez') return [
    chapterEnding === 'rally'
      ? '“Four hundred names on that petition, runner. The company’s lawyers have started calling me captain again.”'
      : chapterEnding === 'museum'
      ? '“Went to see her behind glass. Polished her with my sleeve when the guard wasn’t looking.”'
      : '“Harbor’s quieter without the ferry. Quieter, not empty. You saw to that.”',
    tape ? '“Mum’s tape still rolls over the court some nights. The deckhands hum along.”'
         : '“The court sang her bell for her. Mum would have rung a fourth just for that.”',
    crowd && tape ? '“Both endings, runner. Greedy. I approve.”'
                  : '“There’s another bell in that story, if you ever want to hear it.”',
    '“Night shift’s yours now. Look after them like they looked after us.”',
  ];
  return [
    chapterEnding === 'rally'
      ? '“Pirate broadcast’s a legend now. Three stations offered me a show. I said the night shift already has one.”'
      : chapterEnding === 'museum'
      ? '“Museum money fixed the stall roof. Every raindrop that doesn’t hit me says thanks.”'
      : '“Stall’s open, radio’s warm. The district runs on gossip and batteries.”',
    crowd ? '“Whole court singing. I still get goosebumps rewinding it.”'
          : '“That tape. Six years of running, and her laugh still gets me home.”',
    tape && crowd ? '“Tape and crowd both. You’re basically harbor royalty now.”'
                  : '“Run it back sometime. I want to hear the other ending.”',
    '“Postcards, fares, parcels — the night shift never really clocks out.”',
  ];
}
