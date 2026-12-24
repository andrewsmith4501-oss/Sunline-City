// The Harbor Line (0.17): Sunline City's story campaign.
//
// Replaces "Third Bell" + Chapter 4 "Low Water", whose dialogue never
// told the player who they were or why they were helping. See
// docs/story-bible.md for the premise, cast and writing rules. The
// short version: every scene says who is talking, what they want, what
// changed, and what Jules does next — in plain words.
//
// This module is pure data + state machine; game.js owns markers,
// timers, patrols and cutscene playback. Progress persists in the
// sunline-v1 record under `campaign`; old `story`/`chapter4` fields
// are read once by readCampaign() and mapped (see migration below).

export const CAMPAIGN_TITLE = 'The Harbor Line';
export const PROTAGONIST = 'Jules Vale';
export const NOTES = ['Low', 'Middle', 'High'];
export const CALL = [0, 2, 1]; // Low, High, Middle — Rosa's bell call.

export const CAST = {
  'Jules Vale':    {role:'You · courier, home after six years', color:0x166273},
  'Inez Mora':     {role:'Your aunt · ferry captain', color:0x157c7c},
  'Sol Venn':      {role:'Your best friend · radio repair', color:0xf46c4c},
  'Dana Cross':    {role:'Meridian Shores fixer', color:0x716286},
  'Victor Crane':  {role:'Meridian Shores developer', color:0x304457},
  'Rey Venn':      {role:'Sol’s cousin · radio shop', color:0xe5ae52},
  'Mina':          {role:'Palm Grocery owner', color:0x52abaf},
  'Juno':          {role:'Harborlight Diner cook', color:0xff854d},
  'Wren':          {role:'Eastport General Store owner', color:0x3c83a0},
  'Kit':           {role:'Sunline Field mechanic and pilot', color:0xc45a3c},
  'Tomas':         {role:'Retired deckhand · safehouse keeper', color:0x658672},
};
export const SPEAKERS = [...Object.keys(CAST),
  'Sol (radio)', 'Dana (radio)', 'Victor Crane (radio)', ''];

export const ENDINGS = {
  broadcast: {
    title: 'The third bell rings',
    caption: 'Broadcast ending',
    line: 'Sol broadcasts the proof, Inez rings Rosa’s bell over the court, and the whole night shift answers. On Friday the council kills Crane’s buyout and the ferry route is restored. Jules stays — courier by day, third bell by night.',
  },
  museum: {
    title: 'Behind glass, name spelled right',
    caption: 'Museum ending',
    line: 'The bell goes to the maritime museum, unmelted, with Rosa Vale’s name spelled right on the plaque. Crane’s money repairs the harbor and funds the night-shift crews. The ferry stays shut. Some nights Inez still rings a spoon on the pier railing, just in case somebody is running.',
  },
};

// Places missions use. cam is the direction (radians, atan2 style) from
// the focus point toward open space, so cutscene cameras start on the
// street/water side instead of inside a building.
export const LOCATIONS = {
  pier:      {name:'Bayview Pier', x:-25.8, z:-131.8, cam:Math.PI},
  market:    {name:'Palm Market', x:-53.1, z:-64.2, cam:0.6, dist:5.2},
  plaza:     {name:'Bayview Plaza', x:-18, z:-99, cam:2.6},
  diner:     {name:'Harborlight Diner', x:-4.6, z:-18, cam:1.2, dist:5.6},
  grocery:   {name:'Palm Grocery', x:-64.4, z:-54, cam:-1.2, dist:5.6},
  radio:     {name:'Sol’s Radio Repair', x:4.6, z:-54, cam:-1.2, dist:5.6},
  garage:    {name:'Sunline Garage', x:0, z:-72, cam:0},
  spire:     {name:'Sunspire Tower', x:18.8, z:6.8, cam:-0.8},
  gardens:   {name:'Skyline Gardens', x:54, z:43, cam:2.4},
  court:     {name:'Northline Park court', x:-90, z:79, cam:Math.PI},
  safehouse: {name:'Northline Safehouse', x:-72, z:69, cam:0},
  depot:     {name:'the east depot', x:68, z:68, cam:-2.2},
  marina:    {name:'Bayview Marina', x:-13, z:-132, cam:Math.PI},
  eastMarina:{name:'Eastport Marina', x:300, z:-121, cam:Math.PI},
  eastMain:  {name:'Eastport Main Street', x:288, z:-54, cam:0.8},
  farm:      {name:'Larkspur Farm', x:180, z:152, cam:-0.6},
  airstrip:  {name:'Sunline Field', x:-176, z:200, cam:0.8},
  lighthouse:{name:'Lighthouse Point', x:374, z:-106, cam:2.2},
};

export const CHAPTERS = [
  {n:1, title:'Homecoming',
   summary:'Jules comes home broke. Aunt Inez explains the ferry shutdown, Sol finds Jules paid work, and a stranger named Dana offers better money.',
   recap:'Jules Vale came home to Sunline City broke. Developer Victor Crane shut down the family ferry with a safety report and took Rosa’s bell. Sol gave Jules courier work; Dana Cross, who works for Crane, offered more.'},
  {n:2, title:'Working for the Wrong Side',
   summary:'Dana’s jobs take Jules to Eastport and Larkspur Farm. Then Sol proves the ferry safety report was forged — and Jules delivered it.',
   recap:'Dana’s packages were survey markers and eviction notices. Worse, Sol intercepted a Meridian radio call proving Crane forged the ferry safety report — the report Jules personally delivered to the depot.'},
  {n:3, title:'The Plan',
   summary:'Steal the bell back before Friday’s council vote, broadcast the proof from Sunspire Tower, and get the whole night shift listening.',
   recap:'The plan: steal Rosa’s bell from Crane’s depot, broadcast the forgery proof from Sunspire Tower at the festival, and let the night shift hear it before Friday’s council vote. Jules cased the depot, learned Kit’s escape route, and recruited the market, diner and safehouse crews.'},
  {n:4, title:'The Harbor Job',
   summary:'Break into the depot, take the bell, and run it across the island. Crane answers with an offer: $600 to walk away.',
   recap:'Jules took the bell from the depot, ran it to the marina under patrol pressure, and hid it with Wren at the lighthouse. Crane offered Jules $600 and a clean slate to hand it back.'},
  {n:5, title:'Last Bell',
   summary:'Festival night at Northline court. Ring the bell and broadcast the proof, or sell it and save the harbor with Crane’s money.',
   recap:'Festival night. The bell, the proof and the whole night shift are at Northline court, and Jules has to choose what the bell is for.'},
];

// Step types game.js understands:
//   goto   reach the marker (vehicle: 'foot'|'car'|'bike'|'boat'|'plane'|null=any)
//   talk   reach the marker on foot and press interact
//   tune   reach the Sunspire console and play CALL on the note pads
//   brawl  defeat the security crew at the marker
//   flyto  fly through the marker in the plane (x,y,z)
//   land   touch down near the marker in the plane
//   escape reach the safehouse and hold, patrol in pursuit
//   choice open the finale choice at the marker
// seconds: optional countdown; running out restarts the step timer.
const step = (type, at, objective, hint, extra = {}) =>
  ({type, at, objective, hint, ...extra});
const scene = (at, cast, lines) => ({at, cast, lines});

export const MISSIONS = [
  // ---------------------------------------------------------- Chapter 1
  {id:'homecoming', chapter:1, title:'Last Ferry Home', giver:'Inez Mora',
   reward:100, standing:20,
   intro: scene('pier', ['Inez Mora'], [
     ['Inez Mora', 'Jules. Six years, and you still walk down this pier like the ferry owes you money.'],
     ['Jules Vale', 'Hi, Aunt Inez. The mainland depot closed. I lost the job, then the apartment. I came home because you called.'],
     ['Inez Mora', 'Then hear it plain. Victor Crane’s company, Meridian Shores, bought the ferry route last week. He wants this marina for a private resort.'],
     ['Jules Vale', 'He can’t just shut down the ferry. Half the night shift rides it home.'],
     ['Inez Mora', 'He did. A safety report said the boat was dangerous, so the council closed us. Then his men took your grandmother Rosa’s bell off the pier.'],
     ['Jules Vale', 'The bell she rang for late runners? Where is it?'],
     ['Inez Mora', 'Locked in Crane’s east depot, with a museum buyer ready to melt it down. Friday, the council votes on selling him the whole harbor.'],
     ['Jules Vale', 'I have no car, no money, and one bag. What can I actually do?'],
     ['Inez Mora', 'Start with work. Sol Venn still fixes radios at Palm Market, and he owes you about ten favors. Go see him. Then we talk about the bell.'],
   ]),
   steps:[
     step('talk', 'market', 'Go to Palm Market and talk to Sol Venn',
       'Follow the coral marker. Sol’s stall is by the orange headphones.',
       {verb:'TALK', bark:'Sol: “Jules Vale, in the flesh. Get over here.”'}),
   ],
   outro: scene('market', ['Sol Venn'], [
     ['Sol Venn', 'Look at you. Mainland chewed you up and the ferry spat you back. Inez told me everything — Crane, the report, the bell.'],
     ['Jules Vale', 'She said you might have work. I need money before I can help anybody.'],
     ['Sol Venn', 'I always have work. Parcels, radios, things people need moved by somebody they trust. You start today.'],
     ['Jules Vale', 'And the bell?'],
     ['Sol Venn', 'One problem at a time. Earn some cash, learn the island again, and keep your ears open. Crane’s people are hiring couriers all over town, and I want to know why.'],
   ])},
  {id:'first-paycheck', chapter:1, title:'First Paycheck', giver:'Sol Venn',
   reward:125, standing:20,
   intro: scene('market', ['Sol Venn'], [
     ['Sol Venn', 'First job, easy one. This parcel is a repaired radio for Juno at the Harborlight Diner. She pays on delivery.'],
     ['Jules Vale', 'I don’t have a car, Sol.'],
     ['Sol Venn', 'Parked cars and bikes around here are free to use — harbor rules. Grab one, drive the parcel to the diner, then come back to me.'],
     ['Jules Vale', 'Drive to Juno, get paid, drive back. Even I can’t mess that up.'],
     ['Sol Venn', 'That’s the spirit. And Jules — if a woman named Dana asks about you, remember what she says. She’s been asking every courier in town.'],
   ]),
   steps:[
     step('goto', 'diner', 'Drive the parcel to the Harborlight Diner',
       'Take any parked car or bike. Follow the coral marker downtown.',
       {vehicle:'road', bark:'Sol (radio): “Diner’s downtown. Juno’s expecting you.”'}),
     step('talk', 'diner', 'Give the parcel to Juno',
       'Park, walk to the diner door, and press interact.',
       {verb:'DELIVER', cast:'Juno'}),
     step('talk', 'market', 'Drive back to Sol at Palm Market',
       'Sol pays you when you report back.',
       {verb:'TALK', bark:'Juno: “Tell Sol his radio sings. And Jules — Dana Cross was in here asking when you got back.”'}),
   ],
   outro: scene('market', ['Sol Venn'], [
     ['Sol Venn', 'Juno paid, radio sings, nobody crashed. You’re officially a courier again.'],
     ['Jules Vale', 'Juno said Dana Cross was asking about me. Who is she?'],
     ['Sol Venn', 'She works for Crane, but her name never shows up on his paperwork. She hires locals to move sealed packages so Meridian stays clean.'],
     ['Jules Vale', 'And she wants me specifically?'],
     ['Sol Venn', 'She wants somebody the town trusts. That’s you, apparently. She’s waiting at Bayview Plaza. Hear her out — just remember who signs her checks.'],
   ])},
  {id:'sealed-package', chapter:1, title:'A Job Offer', giver:'Dana Cross',
   reward:175, standing:15,
   intro: scene('plaza', ['Dana Cross'], [
     ['Dana Cross', 'Jules Vale. Dana Cross. I handle logistics for Meridian Shores, and I hear you’re the courier this town actually trusts.'],
     ['Jules Vale', 'Your boss shut down my family’s ferry and took my grandmother’s bell. Why would I work for you?'],
     ['Dana Cross', 'Because you’re broke, and because I pay on time. One sealed package, east depot, before the tide window closes. No questions, good money.'],
     ['Jules Vale', 'What’s in it?'],
     ['Dana Cross', 'Paperwork. Boring, legal, sealed. Drive it to the depot gate and I’ll be there to sign for it. That’s the whole job.'],
     ['Jules Vale', '…Fine. One package. Then we’re done.'],
     ['Dana Cross', 'Of course. They always say that on the first one.'],
   ]),
   steps:[
     step('goto', 'depot', 'Drive Dana’s sealed package to the east depot',
       'The depot is at the east avenue corner. Beat the tide window.',
       {vehicle:'road', seconds:180, bark:'Dana (radio): “Depot gate, Jules. Clock’s running.”'}),
     step('talk', 'depot', 'Hand the package to Dana',
       'Park and walk to Dana at the depot gate.',
       {verb:'HAND OVER'}),
   ],
   outro: scene('depot', ['Dana Cross'], [
     ['Dana Cross', 'On time, sealed, no drama. You see? Easy money.'],
     ['Jules Vale', 'What paperwork needs a tide window and a courier who can’t ask questions?'],
     ['Dana Cross', 'The kind with deadlines. There’s more work tomorrow — a boat run to Eastport, better pay. Think it over.'],
     ['Jules Vale', 'I told you. One package.'],
     ['Dana Cross', 'And I believed you the first time you said it. See you at the marina, Jules.'],
   ])},

  // ---------------------------------------------------------- Chapter 2
  {id:'eastport-run', chapter:2, title:'The Eastport Run', giver:'Dana Cross',
   reward:200, standing:20,
   intro: scene('marina', ['Dana Cross'], [
     ['Dana Cross', 'You came. I knew the money would talk louder than the family pride.'],
     ['Jules Vale', 'I came because Inez needs a lawyer and lawyers cost money. What’s the job?'],
     ['Dana Cross', 'This crate goes by boat to Eastport Marina. My crew there signs for it. Boats are moored right here — take one.'],
     ['Jules Vale', 'What’s in the crate, Dana?'],
     ['Dana Cross', 'Survey equipment. Meridian is measuring the harbor for improvements. Eastport Marina, Jules. Try not to sink my equipment.'],
   ]),
   steps:[
     step('goto', 'eastMarina', 'Take a boat to Eastport Marina',
       'Board a motorboat or jet ski at Bayview Marina and follow the coast east.',
       {vehicle:'boat', bark:'Dana (radio): “East along the coast. Mind the canal bridge — boats don’t fit under it.”'}),
     step('talk', 'eastMain', 'Find Wren at the Eastport General Store',
       'Dock at Eastport, then walk to Main Street. Wren saw Dana’s crew unloading.',
       {verb:'TALK', cast:'Wren', bark:'Wren: “You’re Inez’s kid. Come inside before Crane’s crew sees us talking.”'}),
   ],
   outro: scene('eastMain', ['Wren'], [
     ['Wren', 'That crate you just delivered? Survey markers. Crane’s crew is marking Eastport Marina for demolition, same as your pier.'],
     ['Jules Vale', 'Dana said “harbor improvements.”'],
     ['Wren', 'Improvements for who? A private resort doesn’t need a fishing marina, Jules. It needs the fishing marina gone.'],
     ['Jules Vale', 'She’s using me because the town trusts me. Nobody stops Jules Vale carrying a crate.'],
     ['Wren', 'Now you understand the job. Question is what you do about it. Sol’s been asking questions too — talk to him before Dana calls again.'],
   ])},
  {id:'farm-notice', chapter:2, title:'The Farm Notice', giver:'Dana Cross',
   reward:225, standing:25,
   intro: scene('plaza', ['Dana Cross'], [
     ['Dana Cross', 'One more run. Equipment crate to Larkspur Farm, south of the city. My crew meets you there.'],
     ['Jules Vale', 'Wren told me what the Eastport crate really was. Survey markers. For demolition.'],
     ['Dana Cross', 'Wren talks too much. It’s legal work, Jules. The council votes Friday, and Meridian is preparing. That’s business.'],
     ['Jules Vale', 'And the farm? What does Crane want with a farm?'],
     ['Dana Cross', 'Land for the resort road. The farm family gets a fair offer. Deliver the crate, get paid, stop auditioning for sainthood.'],
   ]),
   steps:[
     step('goto', 'farm', 'Drive the crate to Larkspur Farm',
       'South highway, then the farm road. Follow the coral marker.',
       {vehicle:'road', bark:'Dana (radio): “Crew’s waiting at the barn. Don’t keep them standing in the sun.”'}),
     step('brawl', 'farm', 'Fight off Crane’s security crew',
       'They want your keys and the crate. Tap FIGHT up close. Nobody has to get hurt badly.',
       {bark:'Crew leader: “Keys, courier. Crane says the farm’s ours now.”'}),
     step('talk', 'farm', 'Talk to Tomas at the farm',
       'Tomas was delivering feed and saw the whole thing.',
       {verb:'TALK', cast:'Tomas'}),
   ],
   outro: scene('farm', ['Tomas'], [
     ['Tomas', 'Easy, Jules. They’re running. Forty years on the ferry and I never saw a courier fight like that.'],
     ['Jules Vale', 'They tried to take my keys. What was in that crate, Tomas?'],
     ['Tomas', 'Eviction notices, already signed. Crane isn’t waiting for Friday’s vote — he’s clearing the farm and the marinas now, paper first.'],
     ['Jules Vale', 'Dana knew. She sent me anyway.'],
     ['Tomas', 'Then stop being her delivery boy. Sol called me — he’s found something on that safety report. Get to his shop.'],
   ])},
  {id:'forged-report', chapter:2, title:'The Safety Report', giver:'Sol Venn',
   reward:250, standing:30,
   intro: scene('radio', ['Sol Venn', 'Rey Venn'], [
     ['Sol Venn', 'Close the door. Rey, watch the street. Jules — I need you to hear this straight.'],
     ['Jules Vale', 'Tomas said you found something about the safety report.'],
     ['Sol Venn', 'The report that closed the ferry? The inspector who signed it retired two years ago. Somebody forged his name.'],
     ['Rey Venn', 'And the sealed package you drove to the depot on your first Dana job? That was the report, going into Crane’s files.'],
     ['Jules Vale', 'I delivered the forgery that shut down my own family’s ferry.'],
     ['Sol Venn', 'You didn’t know. Dana counted on that. But now we can prove it — Meridian’s crew talks on an open radio channel. Tune the Sunspire Tower link and we’ll record them.'],
     ['Jules Vale', 'Tell me what to do. Exactly.'],
     ['Sol Venn', 'Go to Sunspire Tower, use the console, and play Rosa’s bell call: Low, High, Middle. That opens the channel. I’ll be listening.'],
   ]),
   steps:[
     step('tune', 'spire', 'Tune the Sunspire Tower link: Low, High, Middle',
       'Walk to the tower console and press interact, then tap the notes in order.',
       {verb:'TUNE', bark:'Sol (radio): “Console’s live. Low, High, Middle — your grandmother’s call.”'}),
   ],
   outro: scene('spire', ['Sol Venn'], [
     ['Dana (radio)', '—say it again, Victor. The report holds until Friday, yes?'],
     ['Victor Crane (radio)', 'The forged report holds, Dana. The council sees a dangerous ferry, we get the harbor, and the bell gets melted before anyone organizes.'],
     ['Dana (radio)', 'And Jules Vale?'],
     ['Victor Crane (radio)', 'Jules delivered it. If this ever surfaces, the courier takes the blame. That’s why we hired family.'],
     ['Sol Venn', 'Got it. Every word, recorded. Jules… he set you up from the first package.'],
     ['Jules Vale', 'Then we use his own recording. Friday’s vote, the whole town listening, and Rosa’s bell ringing over it. We steal the bell back, Sol.'],
     ['Sol Venn', 'There’s the Jules I grew up with. Come to the market — we’re making a plan.'],
   ])},

  // ---------------------------------------------------------- Chapter 3
  {id:'casing-depot', chapter:3, title:'Casing the Depot', giver:'Sol Venn',
   reward:200, standing:25,
   intro: scene('market', ['Sol Venn', 'Inez Mora'], [
     ['Sol Venn', 'Plan, plain and simple. One: steal Rosa’s bell from Crane’s depot. Two: broadcast the recording from Sunspire Tower during Friday’s festival. Three: ring the bell so the whole town hears it.'],
     ['Inez Mora', 'The council votes Friday night. If the town hears that recording first, Crane loses the harbor.'],
     ['Jules Vale', 'What do you need from me today?'],
     ['Sol Venn', 'Eyes on the depot. Ride a bike out there — bikes slip through gaps cars can’t. Check the gate, the warehouse door, and the office. Don’t get caught, just look.'],
     ['Inez Mora', 'And Jules… thank you. For choosing us over Dana’s money.'],
     ['Jules Vale', 'She made that choice easy, Aunt Inez.'],
   ]),
   steps:[
     step('goto', 'depot', 'Ride to the east depot gate',
       'Take a motorcycle — orange dots on the minimap. The depot is at the east avenue corner.',
       {vehicle:'bike', x:68, z:58, bark:'Sol (radio): “Gate first. Count the guards, note the cameras.”'}),
     step('goto', 'depot', 'Check the warehouse door',
       'The bell is stored in the warehouse. Find the door the crew uses.',
       {x:78, z:74, bark:'Sol (radio): “Warehouse door. That’s where the bell sleeps.”'}),
     step('goto', 'depot', 'Check the depot office',
       'Last stop: the office window. Then get out clean.',
       {x:58, z:76, bark:'Sol (radio): “Office. If Dana keeps files anywhere, it’s there. Now leave before anyone logs your face.”'}),
   ],
   outro: scene('depot', [], [
     ['Jules Vale', 'Gate has two guards, warehouse door is chained, office light stays on all night. Sol, you getting this?'],
     ['Sol (radio)', 'Every word. The chain is the problem — we need the crew distracted, or a way over the yard.'],
     ['Jules Vale', 'What about from the air? Kit’s plane is sitting at Sunline Field doing nothing.'],
     ['Sol (radio)', 'Kit owes Inez a favor from the old days. Go ask her. If anyone can teach you an escape route, it’s Kit.'],
   ])},
  {id:'wings', chapter:3, title:'Wings', giver:'Kit',
   reward:275, standing:25,
   intro: scene('airstrip', ['Kit'], [
     ['Kit', 'Jules Vale. Inez called ahead, so I know about the bell, the recording, and Friday. I’m in.'],
     ['Jules Vale', 'Just like that?'],
     ['Kit', 'Crane wants my airstrip for his resort road too. Enemy of my enemy. Now listen: if the patrol blocks the roads Friday, you fly the proof out.'],
     ['Jules Vale', 'I’ve never flown your plane, Kit.'],
     ['Kit', 'Then today you learn. Take her up, fly east over Eastport Marina so I can see you navigate, then land back here. Throttle with R, pull back to climb.'],
     ['Jules Vale', 'And if I crash?'],
     ['Kit', 'Then the bell stays in the depot and we all learn to swim. Up you go, pilot.'],
   ]),
   steps:[
     step('flyto', 'eastMarina', 'Fly east over Eastport Marina',
       'Take off from Sunline Field, climb, and fly through the gold marker over Eastport Marina.',
       {vehicle:'plane', y:55, radius:20, bark:'Kit (radio): “East, Jules. Coast on your left, marina ahead. You’re doing fine.”'}),
     step('land', 'airstrip', 'Land back at Sunline Field',
       'Throttle back, flare gently, and touch down on the runway.',
       {vehicle:'plane', radius:30, bark:'Kit (radio): “Bring her home. Gentle hands, like docking the ferry.”'}),
     step('talk', 'airstrip', 'Report back to Kit at the hangar',
       'Park the plane and walk to Kit.',
       {verb:'TALK'}),
   ],
   outro: scene('airstrip', ['Kit'], [
     ['Kit', 'Down in one piece. The plane’s yours Friday if the roads go bad — keys stay in her.'],
     ['Jules Vale', 'You’re trusting me with your whole airline.'],
     ['Kit', 'One runway, one plane, one mechanic. And now one pilot. Don’t make me regret it.'],
     ['Jules Vale', 'Sol’s next step is people. He says a broadcast nobody hears is just noise.'],
     ['Kit', 'He’s right. Get the market, the diner and the safehouse crews listening. I’ll keep the windsock honest.'],
   ])},
  {id:'the-crew', chapter:3, title:'The Crew', giver:'Juno',
   reward:200, standing:30,
   intro: scene('diner', ['Juno', 'Sol Venn'], [
     ['Juno', 'Sit. Eat. Then Sol explains why my diner is a war room now.'],
     ['Sol Venn', 'Friday, festival night, I broadcast Crane’s recording from Sunspire. But a broadcast only works if the night shift is listening.'],
     ['Jules Vale', 'So we spread the word first. Market crew, diner crew, safehouse crew.'],
     ['Juno', 'My regulars will listen — Crane wants this diner for his hotel lobby. Mina at the grocery and Tomas at the safehouse feel the same.'],
     ['Sol Venn', 'Jules, visit Mina and Tomas in person. People believe a face, not a flyer. Tell them: Friday, festival, radios on.'],
   ]),
   steps:[
     step('talk', 'grocery', 'Tell Mina at Palm Grocery',
       'Mina’s shop is at the west edge of Palm Market.',
       {verb:'TALK', cast:'Mina', bark:'Mina: “Jules! Sol already called. Tell me the plan properly.”'}),
     step('talk', 'safehouse', 'Tell Tomas at the Northline Safehouse',
       'Tomas keeps the porch light on for the night shift.',
       {verb:'TALK', cast:'Tomas', bark:'Tomas: “Porch light’s on, Jules. Come and tell me everything.”'}),
     step('talk', 'diner', 'Report back to Juno and Sol',
       'The crew is ready when Juno says so.',
       {verb:'TALK'}),
   ],
   outro: scene('diner', ['Juno', 'Sol Venn'], [
     ['Jules Vale', 'Mina’s in. Tomas is in. Market, diner and safehouse crews will have their radios on Friday.'],
     ['Juno', 'Then the town will hear Crane hang himself with his own words.'],
     ['Sol Venn', 'All that’s left is the bell itself. Tomorrow we take it from the depot — you, me on the radio, and every shortcut you know.'],
     ['Jules Vale', 'Tomorrow, then. Let’s steal my grandmother’s bell back.'],
   ])},

  // ---------------------------------------------------------- Chapter 4
  {id:'bell-job', chapter:4, title:'The Harbor Job', giver:'Sol Venn',
   reward:400, standing:40,
   intro: scene('depot', ['Sol Venn'], [
     ['Sol Venn', 'Tonight’s the night. The bell is in the warehouse, chained door, security crew in the yard.'],
     ['Jules Vale', 'Remind me of the plan one more time. Plain words.'],
     ['Sol Venn', 'You go in, you deal with the crew, you load the bell, and you drive it to Bayview Marina where Inez waits with a boat. I watch the patrol on the radio.'],
     ['Jules Vale', 'And if the patrol catches me with a stolen bell in the car?'],
     ['Sol Venn', 'Then drive like the ferry’s leaving and don’t stop for anything. Ready?'],
     ['Jules Vale', 'Ready. For Rosa.'],
   ]),
   steps:[
     step('brawl', 'depot', 'Fight off the depot security crew',
       'Clear the yard. Tap FIGHT up close.',
       {bark:'Crew leader: “Vale? Dana said you might come. Bad idea.”'}),
     step('talk', 'depot', 'Load Rosa’s bell',
       'The warehouse is open. Press interact to load the bell.',
       {verb:'LOAD BELL', cast:null, x:74, z:72, bark:'Sol (radio): “That’s her. Heavy as forty years of night shifts. Move, Jules.”'}),
     step('goto', 'marina', 'Drive the bell to Bayview Marina',
       'Inez is waiting with a boat. Beat the patrol response.',
       {vehicle:'road', seconds:210, bark:'Sol (radio): “Patrol’s rolling. Marina, Jules — don’t stop.”'}),
   ],
   outro: scene('marina', ['Inez Mora'], [
     ['Inez Mora', 'That’s her. Rosa’s bell. I’d know that brass anywhere.'],
     ['Jules Vale', 'Patrol’s behind me, Aunt Inez. We need to move it somewhere Crane can’t reach.'],
     ['Inez Mora', 'Wren’s hiding it at the lighthouse — Crane’s crew never goes near the light. Take the boat, Jules. I’ll slow the patrol down with paperwork and charm.'],
     ['Jules Vale', 'You’re enjoying this.'],
     ['Inez Mora', 'Forty years I rang that bell for other people. Tonight I get to fight for it. Go.'],
   ])},
  {id:'hot-cargo', chapter:4, title:'Hot Cargo', giver:'Inez Mora',
   reward:350, standing:35,
   intro: scene('marina', ['Inez Mora'], [
     ['Inez Mora', 'Bell’s loaded on the boat. Lighthouse Point, east past Eastport. Wren meets you at the dock.'],
     ['Jules Vale', 'What about the harbor patrol?'],
     ['Inez Mora', 'They’ll be looking. If they board you, we lose the bell and the proof. Keep moving and don’t stop for lights.'],
     ['Jules Vale', 'And Friday?'],
     ['Inez Mora', 'Friday we ring her at the festival and Sol plays the recording. First, get her safe. Go, Jules.'],
   ]),
   steps:[
     step('goto', 'lighthouse', 'Take the bell by boat to Lighthouse Point',
       'East along the coast, past Eastport. Keep the patrol off your stern.',
       {vehicle:'boat', x:392, z:-118, seconds:300,
        bark:'Sol (radio): “Harbor patrol’s out. Stay fast, stay east.”'}),
     step('talk', 'lighthouse', 'Hand the bell to Wren',
       'Dock at the lighthouse and press interact.',
       {verb:'HAND OVER', cast:'Wren', bark:'Wren: “There she is. Bring her up, Jules — nobody searches a lighthouse.”'}),
   ],
   outro: scene('lighthouse', ['Wren'], [
     ['Wren', 'Bell’s safe in the lamp room. Crane could search this whole island and never think to look up.'],
     ['Jules Vale', 'Friday we bring her to the festival court. Sol broadcasts, Inez rings, the town decides.'],
     ['Wren', 'And Crane? He’s not the type to just watch.'],
     ['Jules Vale', 'No. He’ll make an offer first. Men like Crane always make an offer.'],
     ['Wren', 'Then decide now what your answer costs, Jules. Before he names a price.'],
   ])},
  {id:'crane-offer', chapter:4, title:'The Offer', giver:'Victor Crane',
   reward:200, standing:25,
   intro: scene('plaza', ['Victor Crane', 'Dana Cross'], [
     ['Victor Crane', 'Jules Vale. Victor Crane. I wanted to meet the courier who stole my bell.'],
     ['Jules Vale', 'It was never your bell. It’s my grandmother’s, and you were going to melt it.'],
     ['Victor Crane', 'A symbol, Jules. Symbols don’t pay for harbor repairs. Here is my offer: six hundred dollars, the forgery story dies, and nobody presses charges.'],
     ['Dana Cross', 'It’s a good offer. Take it and Friday is just a festival.'],
     ['Jules Vale', 'And the ferry? The farm? Eastport Marina?'],
     ['Victor Crane', 'Progress. The resort brings jobs, money, a future. Or you ring a bell and keep a dying harbor. Choose like an adult.'],
     ['Jules Vale', 'I’ll give you my answer Friday. In front of the whole town.'],
   ]),
   steps:[
     step('talk', 'spire', 'Tell Sol about Crane’s offer',
       'Sol is checking the Sunspire Tower link.',
       {verb:'TALK', cast:'Sol Venn', bark:'Sol: “You look like a man who just got offered a bribe. Sit.”'}),
     step('talk', 'court', 'Tell Inez at Northline court',
       'Inez is preparing the festival court.',
       {verb:'TALK', cast:'Inez Mora'}),
   ],
   outro: scene('court', ['Inez Mora'], [
     ['Jules Vale', 'Crane offered me six hundred dollars to hand back the bell and bury the recording.'],
     ['Inez Mora', 'And part of you wants to take it. Say it plain, Jules.'],
     ['Jules Vale', 'Part of me does. Six hundred would fix my life. But the ferry stays shut, the farm gets paved, and Rosa’s bell melts.'],
     ['Inez Mora', 'Then Friday you choose with your eyes open. Whatever you pick, pick it for the town — not out of guilt, and not out of fear.'],
     ['Jules Vale', 'Friday, then. Festival night. Everybody listening.'],
   ])},

  // ---------------------------------------------------------- Chapter 5
  {id:'festival-night', chapter:5, title:'Festival Night', giver:'Wren',
   reward:250, standing:30,
   intro: scene('lighthouse', ['Wren'], [
     ['Wren', 'Festival night, Jules. The bell’s been safe in my lamp room all week. Time to take her to the court.'],
     ['Jules Vale', 'Boat to Bayview Marina, then drive her to Northline court. Sol broadcasts, Inez rings, the town decides.'],
     ['Wren', 'Crane’s crew will be watching the marina. Move fast and don’t stop for anybody.'],
     ['Jules Vale', 'If I get stopped, the whole plan dies tonight.'],
     ['Wren', 'Then don’t get stopped. Go — your grandmother’s bell has an appointment.'],
   ]),
   steps:[
     step('talk', 'lighthouse', 'Load the bell with Wren',
       'Press interact at the lighthouse dock.',
       {verb:'LOAD BELL'}),
     step('goto', 'marina', 'Take the bell by boat to Bayview Marina',
       'West along the coast, past Eastport. Keep moving.',
       {vehicle:'boat', seconds:300,
        bark:'Sol (radio): “Crowd’s gathering at the court. Bring her home, Jules.”'}),
     step('goto', 'court', 'Drive the bell to Northline court',
       'Load her into a car at the marina and drive to the festival court.',
       {vehicle:'road', seconds:210,
        bark:'Inez (radio): “We can hear the crowd from here, Jules. Almost there.”'}),
   ],
   outro: scene('court', ['Inez Mora', 'Sol Venn'], [
     ['Inez Mora', 'There she is. Rosa’s bell, at the court, on festival night.'],
     ['Sol Venn', 'Tower’s hot and every radio in the district is on. The night shift is listening, Jules.'],
     ['Jules Vale', 'Then it’s my decision now. Ring her and broadcast the proof — or sell her and take Crane’s money.'],
     ['Inez Mora', 'Choose with your eyes open, Jules. We’ll stand by you either way.'],
   ])},
  {id:'last-bell', chapter:5, title:'Last Bell', giver:'Inez Mora',
   reward:300, standing:60,
   intro: scene('court', ['Inez Mora', 'Sol Venn', 'Juno', 'Mina'], [
     ['Sol Venn', 'Tower’s hot, recording’s loaded, and every kitchen radio in the district is on. The whole night shift is listening, Jules.'],
     ['Juno', 'Bakers, nurses, cleaners, deckhands. Crane’s resort can’t buy this crowd.'],
     ['Mina', 'The bell is here, the proof is ready. All that’s missing is your decision.'],
     ['Inez Mora', 'Ring her and broadcast, and the patrol will come for the pirate signal. Sell her, and Crane’s money saves the harbor but the ferry stays shut.'],
     ['Jules Vale', 'My grandmother rang the third bell for people who were running late and needed somebody to wait for them. Whatever I choose, I choose it for them.'],
   ]),
   steps:[
     step('choice', 'court', 'Choose the bell’s fate',
       'Broadcast the proof and ring the bell — or sell it to the museum and take Crane’s money.',
       {verb:'CHOOSE'}),
     step('escape', 'safehouse', 'Escape the patrol to the safehouse',
       'The broadcast is live and the patrol heard it. Reach the safehouse and hold.',
       {bark:'Sol (radio): “It’s playing, Jules! Every radio in town! Now run — patrol’s coming!”'}),
   ],
   outroBroadcast: scene('safehouse', ['Tomas', 'Sol Venn', 'Inez Mora'], [
     ['Tomas', 'In, in — porch light’s off, door’s locked. You did it, Jules.'],
     ['Sol Venn', 'The recording played three times before they cut the tower. Dana just sent me Crane’s whole file — she’s done covering for him.'],
     ['Inez Mora', 'The council already called. Friday’s vote is cancelled, the buyout is dead, and the ferry route comes back to us.'],
     ['Jules Vale', 'And the bell?'],
     ['Inez Mora', 'Back on the pier where Rosa hung it. First crossing is Monday, and you’re ringing the third bell for the night shift.'],
     ['Jules Vale', 'Home, then. For real this time.'],
   ]),
   outroMuseum: scene('court', ['Inez Mora', 'Sol Venn'], [
     ['Inez Mora', 'Glass case, brass plaque, her name spelled right. It isn’t nothing, Jules. It just isn’t ringing.'],
     ['Jules Vale', 'The money repairs the harbor, funds the crews, and the bell never gets melted. I chose the town’s future over its past.'],
     ['Sol Venn', 'Crane got his resort road, but the farm and Eastport are safe — Dana made sure the contract says so. Small wins.'],
     ['Inez Mora', 'Then we make new traditions. Friday dinners at Juno’s. And Jules — stay. The town still needs its courier.'],
     ['Jules Vale', 'I’m staying. Somebody has to run the night shift home.'],
   ])},
];

export const MISSION_IDS = MISSIONS.map(m => m.id);
export const missionById = id => MISSIONS.find(m => m.id === id) || null;
export const chapterMissions = n => MISSIONS.filter(m => m.chapter === n);
export const firstMissionOfChapter = n =>
  MISSIONS.findIndex(m => m.chapter === n);

// --- State ------------------------------------------------------------
// mission: index into MISSIONS, or MISSIONS.length when complete.
// paid: mission ids whose reward was already earned (replays pay 0;
// the finale pays per newly heard ending instead).
export function freshCampaign() {
  return {mission:0, step:0, endings:[], paid:[], veteran:false,
          muted:false, choice:null};
}

const LEGACY_ENDING_MAP = {tape:'broadcast', crowd:'broadcast',
  rally:'broadcast', museum:'museum'};

export function readCampaign(data, legacy = {}) {
  if (data && typeof data === 'object' && Number.isInteger(data.mission)) {
    const endings = Array.isArray(data.endings)
      ? [...new Set(data.endings.filter(id => Object.hasOwn(ENDINGS, id)))] : [];
    const paid = Array.isArray(data.paid)
      ? [...new Set(data.paid.filter(id => MISSION_IDS.includes(id)))] : [];
    const mission = Math.max(0, Math.min(MISSIONS.length, data.mission));
    const stepCount = mission < MISSIONS.length
      ? MISSIONS[mission].steps.length : 1;
    return {
      mission,
      step: Math.max(0, Math.min(stepCount - 1,
        Number.isInteger(data.step) ? data.step : 0)),
      endings, paid,
      veteran: data.veteran === true,
      muted: data.muted === true,
      choice: Object.hasOwn(ENDINGS, data.choice) ? data.choice : null,
    };
  }
  // Migration: map old Third Bell / Low Water endings onto the new
  // ending log and unlock chapter select for returning players. The
  // new campaign itself starts at Chapter 1 — it is a new story.
  const state = freshCampaign();
  const old = [...(legacy.story?.endings || []),
               ...(legacy.chapter4?.endings || [])];
  for (const id of old) {
    const mapped = LEGACY_ENDING_MAP[id];
    if (mapped && !state.endings.includes(mapped)) state.endings.push(mapped);
  }
  state.veteran = old.length > 0;
  state.muted = legacy.story?.muted === true;
  return state;
}

export const currentMission = state =>
  state.mission < MISSIONS.length ? MISSIONS[state.mission] : null;
export const currentStep = state => {
  const mission = currentMission(state);
  return mission ? mission.steps[Math.min(state.step, mission.steps.length - 1)]
                 : null;
};
export const campaignComplete = state => state.mission >= MISSIONS.length;

// Chapters the journal may jump to: everything up to the current
// chapter, plus all of them for veterans and finished campaigns.
export function unlockedChapters(state) {
  if (state.veteran || campaignComplete(state)) return CHAPTERS.map(c => c.n);
  const current = currentMission(state)?.chapter || 1;
  return CHAPTERS.map(c => c.n).filter(n => n <= current);
}

export function recapFor(state) {
  const chapter = campaignComplete(state) ? 5
    : currentMission(state).chapter;
  return CHAPTERS.filter(c => c.n < chapter).map(c => c.recap);
}

// Pure transitions. Events: {type:'begin'} start/restart the current
// mission (intro cutscene), {type:'step'} current step done,
// {type:'choose', ending} finale choice, {type:'chapter', chapter}
// jump to a chapter start. Returns {state, cash, standing, cutscene,
// message} or null for stale/out-of-order events, so double taps and
// old buttons can never pay twice.
export function advanceCampaign(state, event) {
  if (!state || !event?.type) return null;
  const next = {...state, endings:[...state.endings], paid:[...state.paid]};
  const result = (cash = 0, standing = 0, cutscene = null, message = '') =>
    ({state:next, cash, standing, cutscene, message});
  const mission = currentMission(state);

  switch (event.type) {
    case 'chapter': {
      const index = firstMissionOfChapter(event.chapter);
      if (index < 0 || !unlockedChapters(state).includes(event.chapter))
        return null;
      next.mission = index; next.step = 0; next.choice = null;
      return result(0, 0, 'intro',
        'Chapter ' + event.chapter + ' · ' +
        CHAPTERS[event.chapter - 1].title);
    }
    case 'begin': {
      if (!mission) return null;
      next.step = 0; next.choice = null;
      return result(0, 0, 'intro',
        'Chapter ' + mission.chapter + ' · ' + mission.title);
    }
    case 'choose': {
      const stepDef = currentStep(state);
      if (!mission || stepDef?.type !== 'choice' ||
          !Object.hasOwn(ENDINGS, event.ending)) return null;
      next.choice = event.ending;
      if (event.ending === 'museum') {
        return finishMission(next, mission, 'outroMuseum', result);
      }
      next.step = state.step + 1; // the escape step
      return result(0, 0, null,
        'Broadcast live — escape the patrol to the safehouse!');
    }
    case 'step': {
      if (!mission) return null;
      const stepDef = currentStep(state);
      if (stepDef.type === 'choice') return null; // must choose
      if (state.step < mission.steps.length - 1) {
        next.step = state.step + 1;
        return result(0, 0, null, mission.steps[next.step].objective);
      }
      const outro = mission.id === 'last-bell'
        ? 'outroBroadcast' : 'outro';
      return finishMission(next, mission, outro, result);
    }
    default:
      return null;
  }
}

function finishMission(next, mission, outro, result) {
  let cash = 0, standing = 0;
  if (mission.id === 'last-bell') {
    const ending = next.choice || 'broadcast';
    if (!next.endings.includes(ending)) {
      next.endings.push(ending);
      cash = ending === 'museum' ? 600 : mission.reward;
      standing = mission.standing;
    }
  } else if (!next.paid.includes(mission.id)) {
    next.paid.push(mission.id);
    cash = mission.reward;
    standing = mission.standing;
  }
  next.mission += 1;
  next.step = 0;
  const done = next.mission >= MISSIONS.length;
  return result(cash, standing, outro,
    done ? 'THE HARBOR LINE · COMPLETE'
         : 'Mission complete · ' + mission.title);
}

// --- Cutscene construction ---------------------------------------------
// Authored lines + cast become camera shots. The focus is the first
// cast member (or the location); shots alternate wide/close from the
// location's open side so speakers stay framed with the place behind
// them. Jules stands opposite the cast, facing them.
export function sceneFor(mission, kind) {
  const def = mission[kind];
  if (!def) return null;
  const loc = LOCATIONS[def.at];
  const cast = def.cast.map((who, i) => {
    const spread = (i - (def.cast.length - 1) / 2) * 1.7;
    const side = loc.cam + Math.PI / 2;
    return {who,
      x: loc.x + Math.sin(side) * spread,
      z: loc.z + Math.cos(side) * spread};
  });
  const focus = [loc.x, 1.55, loc.z];
  const dir = [Math.sin(loc.cam), Math.cos(loc.cam)];
  const side = [Math.sin(loc.cam + Math.PI / 2),
                Math.cos(loc.cam + Math.PI / 2)];
  const anchor = [loc.x + dir[0] * 2.3, loc.z + dir[1] * 2.3,
                  Math.atan2(-dir[0], -dir[1])];
  const chapterStart = kind === 'intro' &&
    firstMissionOfChapter(mission.chapter) === MISSIONS.indexOf(mission);
  const title = chapterStart
    ? 'CHAPTER ' + mission.chapter + ' · ' +
      CHAPTERS[mission.chapter - 1].title.toUpperCase()
    : kind === 'intro' ? mission.title.toUpperCase() : '';
  const shots = def.lines.map(([speaker, line], i) => {
    const wide = i % 2 === 0;
    const dist = wide ? (loc.dist || 7.5) : Math.min(4.6, loc.dist || 4.6);
    const off = (wide ? 1.6 : -1.3) * (i % 4 < 2 ? 1 : -1);
    const from = [loc.x + dir[0] * dist + side[0] * off,
                  wide ? 2.7 : 1.9,
                  loc.z + dir[1] * dist + side[1] * off];
    const to = [from[0] - dir[0] * 0.9, from[1] - 0.25,
                from[2] - dir[1] * 0.9];
    return {from, to, lookFrom:focus, lookTo:focus,
      duration: Math.max(2.8, Math.min(5.2, line.length / 34)),
      speaker, line};
  });
  return {id: mission.id + '-' + kind, title, anchor,
          exitYaw: anchor[2], cast, shots};
}

// Tiny bell synthesizer for the finale and tuning puzzle. Sound begins
// only on a player gesture; everything works muted.
export function makeBells() {
  let context;
  return function ring(notes) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context ||= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
      notes.forEach((note, index) => {
        const at = context.currentTime + index * 0.33;
        for (const [ratio, amplitude, decay] of
             [[1, 0.09, 1.2], [2.006, 0.026, 0.68], [3.01, 0.012, 0.34]]) {
          const osc = context.createOscillator(), gain = context.createGain();
          osc.frequency.value = [293.66, 369.99, 440][note] * ratio;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(amplitude, at + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
          osc.connect(gain).connect(context.destination);
          osc.start(at);
          osc.stop(at + decay + 0.03);
        }
      });
    } catch { /* muted devices can still play */ }
  };
}
