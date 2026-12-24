// Night Shift: lost postcards, taxi fares, delivery rush, city standing
// and street life. Pure data and math live here so node tests can cover
// them; game.js owns markers, timers and toasts.

// Sixteen cards left around the island by people who meant to mail them.
// Every spot is reachable on foot (pier, boardwalk, plazas, parks, streets).
export const POSTCARDS = [
  {id:'pier', x:-25, z:-136, place:'Bayview Pier',
   line:'“Grandma Rosa rang a third bell for late runners: run, we’ll wait. — Aunt Inez keeps the tradition.”'},
  {id:'rail', x:-53, z:-116.4, place:'the beach rail',
   line:'“Shift ends at dawn. The water does the talking until then.”'},
  {id:'market', x:-54, z:-57.5, place:'Palm Market',
   line:'“Sol fixed my radio for a bag of oranges. Best repair shop in Sunline City.”'},
  {id:'gardens', x:54, z:48.2, place:'Skyline Gardens',
   line:'“Fountain coins are just small anchors. We all stay a little longer.”'},
  {id:'court', x:-90, z:90, place:'Northline court',
   line:'“Festival night at the court. Whole night shift, one bell, everybody listening.”'},
  {id:'spire', x:11.5, z:6.5, place:'Sunspire Tower',
   line:'“Sunspire Tower can reach every kitchen radio in the district. Sol proved it.”'},
  {id:'pool', x:-24, z:-96, place:'the plaza pool',
   line:'“Night cleaners eat lunch here at 3 a.m. The city is ours then.”'},
  {id:'safehouse', x:-72, z:64, place:'Northline street',
   line:'“Tomas leaves the porch light on for whoever walks home from the late shift.”'},
  {id:'garage', x:6.5, z:-66, place:'Sunline Garage',
   line:'“She purrs again. Tell the morning crew the taxi’s ready.”'},
  {id:'downtown', x:6.5, z:-6.5, place:'downtown corner',
   line:'“Two bells meant leaving. A third meant run, we’ll wait. I ran. I made it.”'},
  {id:'plaza', x:-18, z:-99, place:'Bayview Plaza',
   line:'“The courier knows every shortcut and pretends not to.”'},
  {id:'stage', x:-90, z:79.5, place:'the broadcast stage',
   line:'“To Jules Vale: thanks for ringing the bell for us. — the night shift”'},
  {id:'eastport', x:300, z:-121, place:'Eastport Marina',
   line:'“Fishing fleet leaves at four. The gulls clock in earlier.”'},
  {id:'lighthouse', x:374, z:-106, place:'Lighthouse Point',
   line:'“Wren hid something precious in the lamp room once. Ask her nicely.”'},
  {id:'farm', x:180, z:152, place:'Larkspur Farm',
   line:'“Night shift ends, field shift begins. Same sky, different coffee.”'},
  {id:'airfield', x:-186, z:200, place:'Sunline Field',
   line:'“Kit’s airline: one runway, one plane, one mechanic. Jules flies now too.”'},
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
  {name:'Old Tomas', pickup:'“Rosa’s third bell got me home for forty years, kid.”',
   dropoff:'“Tell Captain Inez the harbor still owes me a dance.”'},
  {name:'Priya, night nurse', pickup:'“Quiet car, warm seat. You’re a saint.”',
   dropoff:'“Home before the sun. That’s the whole trick.”'},
  {name:'Deckhand Jo', pickup:'“Missed the crew bus again. Don’t tell the captain.”',
   dropoff:'“If Captain Inez asks, I was never late.”'},
  {name:'Sol’s cousin Rey', pickup:'“Sol said the night drivers here know every shortcut.”',
   dropoff:'“He was right. He’ll be unbearable about it.”'},
  {name:'The lighthouse keeper’s kid', pickup:'“Dad keeps the lighthouse. Wren says hi, by the way.”',
   dropoff:'“Thanks. I’ll wave from the gallery tonight.”'},
];

export const STREET_LINES = [
  '“Crane wanted a resort. The town wanted its ferry. Guess who won.”',
  '“Market oranges at midnight. This city gets it.”',
  '“Jules Vale came home and the whole harbor changed.”',
  '“Night shift coffee hits different by the water.”',
  '“Sol fixed my radio. Now it only plays the good station.”',
  '“You can hear Rosa’s bell from two streets over.”',
  '“Dawn crew’s coming. Time for the rest of us to vanish.”',
  '“Captain Inez waved from the wheelhouse. Made my whole week.”',
  '“Postcards keep turning up. Somebody’s mailing the past.”',
  '“Dana Cross works for the town now. Nobody saw that coming.”',
];

// After the campaign, Inez and Sol keep talking. Lines rotate per
// visit and remember which ending the player chose.
export function postStoryLines(who, endings = []) {
  const broadcast = endings.includes('broadcast');
  const museum = endings.includes('museum');
  if (who === 'inez') return [
    broadcast
      ? '“Ferry’s running again, Jules. First crossing Monday, and you ring the third bell.”'
      : museum
      ? '“Went to see Rosa’s bell at the museum. Her name is spelled right. I polished it with my sleeve.”'
      : '“Harbor’s quieter without the ferry. Quieter, not empty.”',
    broadcast && museum
      ? '“Both endings, Jules. You’ve lived this story twice. I approve.”'
      : '“Crane’s resort is dead and Dana works for the town now. Funny old harbor.”',
    '“Night shift’s yours now. Look after them like Rosa did.”',
    '“Come by the pier sometime. No job, no package. Just coffee.”',
  ];
  return [
    broadcast
      ? '“That broadcast is legend now. Three stations offered me a show. I told them the night shift already has one.”'
      : museum
      ? '“Museum money fixed the stall roof. Every raindrop that doesn’t hit me says thanks.”'
      : '“Stall’s open, radio’s warm. The district runs on gossip and batteries.”',
    broadcast && museum
      ? '“Broadcast and museum both. You’re basically harbor royalty now.”'
      : '“Replay a chapter sometime. I want to hear how the other ending sounds.”',
    '“Postcards, fares, parcels — the night shift never really clocks out.”',
    '“You chose us over Dana’s money, Jules. I won’t forget that.”',
  ];
}
