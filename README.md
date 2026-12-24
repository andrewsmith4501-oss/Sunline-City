# Sunline City

**Version 0.16 · Harbor Heat**

An original mobile-first open world built with JavaScript and Three.js. Follow the last ferry broadcast, drive the street circuit or explore the waterfront. All transactions use fictional game cash.

## Play

[Open Sunline City](https://andrewsmith4501-oss.github.io/Sunline-City/) on a WebGL 2 browser. Landscape gives you a wider view. Portrait also works. To run a local copy, serve the folder over HTTP.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Open [localhost](http://localhost:8080/) in your browser. The game runs directly from the included files. On a secure connection or localhost, wait for **Offline ready** before disconnecting. The game checks that its active service worker has the matching build. Supported mobile browsers can add the game to the home screen.

## Harbor Light

Open **Graphics** from the title or pause screen. The view behind the panel previews your choices. Use **Auto** to start at Balanced, reduce resolution and detail during sustained slow frames and step back up when there is room. Choose a fixed preset for predictable image quality.

| Setting | Maximum drawing pixels | Maximum scale | Scenery range |
| --- | ---: | ---: | ---: |
| Battery | 510,000 | 1× | 100 m |
| Balanced | 1,090,000 | 1.5× | 145 m |
| High | 2,016,000 | 2× | 180 m |

The actual drawing buffer depends on screen dimensions and pixel density. The controls and text keep their own resolution. Traffic, collisions, character movement, the day clock and mission rules run independently of the quality setting.

**Live** follows the city clock from 17:42 through a day in 30 minutes of play. **Day**, **Sunset** and **Night** hold the light at a chosen hour. Reflections and boat movement continue. The lights in windows, shops and vehicles follow the sky. The lighting presets leave job timers alone. The game saves display choices under `sunline-video-v1` locally, separately from progress.

Switching away from active play clears held inputs and pauses the game. Tap **Resume** when you return. An open journal stays open. A lost WebGL context pauses the game until your browser restores the view. If the browser closes the tab, the rules under [Saves](#saves) apply.

## Third Bell

Tap **Start Exploring → Story → Start story**. Follow the coral arrows on the street and the line on the minimap. The arrow in the objective card turns with the camera. Park near a marker and finish each interaction on foot. Use **Journal** or **J** to review the route, pause, or return to free roam. The story can wait while you run another job.

1. **Salt on the tape** — Meet ferry captain Inez Mora on Bayview Pier. Take a recording to Sol Venn at Palm Market for $100.
2. **Open frequency** — Use the Sunspire Tower console. Play the three notes in the order shown to earn $125. The light sequence and numbered controls work with the bells muted. A missed note allows an immediate retry.
3. **Last crossing** — Pick up the receiver at Skyline Gardens. You have 55 seconds of game time to reach Northline Park on foot. Sprint along the street grid or drive and get out at the court. If the signal drops, retry at the Gardens or continue later. Choose a broadcast for the crowd to earn $175.

The first complete run pays **$400** in all and counts as one completed job. You can replay the whole story and collect both endings. Replays keep your wallet and job count unchanged. Return to the court after the broadcast to see the crowd. After the broadcast, Inez stays on the pier and Sol returns to his market stall — talk to them again and they remember which ending you chose.

## Big Island

The map is now a full island, roughly four times the original district. The coast highway runs east over the canal bridges to **Eastport** — a smaller grid town with Main Street shops, a marina dock, harbor fuel and Lighthouse Point. South is the **farm belt**: Larkspur Farm, crop fields, orchard rows and suburb houses along the farm road and south highway. West is the industrial shore and **Sunline Field**, a 180 m airstrip with hangar, tower and a flyable prop plane (see First Flight). A ring of highways connects everything; traffic drives the loop, pedestrians walk Eastport and the farm road, and taxi/delivery jobs can send you anywhere on the island.

The minimap now follows you (about 340 m across) and pins far objectives to its edge. Six new Explore landmarks and four new postcards wait outside the old district. Your existing save, story progress and discoveries carry over unchanged.

## Chapter 4 · Low Water

Finish **Third Bell** (either ending) to unlock Chapter 4 in the journal. The ferry company is scrapping the boat and a museum buyer wants the bell melted down. Sol has a pirate-broadcast plan.

1. **Low water** — The opening cutscene plays on Bayview Pier. Meet Sol at Palm Market.
2. **The part** — Fetch a transmitter coil from the east depot and bring it back to Sol inside the 75-second tide window, on foot or by car. Miss it and the part returns to the depot for another run.
3. **Spread the word** — Visit Palm Market, Skyline Gardens and Northline court in any order, then join the night gathering at the court.
4. **The bell's fate** — Broadcast the rally live and escape the patrol to the safehouse, or sell the bell to the museum for $600. Both endings are recorded; replay the chapter to hear the other. Rewards and City Standing come with each beat, and Inez and Sol remember your choice afterwards.

Cutscenes play with letterbox bars and subtitles while the city keeps moving behind them. **Tap, click, Space or E** advances a line; **SKIP** (or Escape) ends the scene. Camera moves soften if your device prefers reduced motion.

## Open Doors

Glowing doorways around the island now open. Walk up and tap the context button (or press **E**) to step inside; the exit door brings you back to the same spot on the street. Doors only open in free roam — finish a timed job first. Each interior has someone to talk to and something worth doing:

- **Palm Grocery** (west edge of Palm Market) — Mina sells snacks for $20.
- **Sol's Radio Repair** (downtown, by the garage) — Rey minds the bench. A $250 cab radio adds +10% to taxi and delivery pay, permanently.
- **Harborlight Diner** (downtown) — Juno's $35 plate restores full health.
- **Northline Safehouse** — once you own it, rest inside to heal and skip four hours of island time. Tomas keeps the kettle warm.
- **Eastport General Store** — Wren sells snacks, and the postcard board tracks how many you've found and where the nearest unfound one waits.
- **Sunline Field Office** — Kit the mechanic, a $150 flight-lesson voucher (buys her tutorial, not the plane), and strong opinions about the windsock.

First visits earn City Standing. The minimap switches to a room plan indoors, and your save never strands you inside — reloading always starts you back on the street.

## Two Wheels

Motorcycles are parked all over the island — the marina, Palm Market, downtown, the safehouse, Eastport, the farm, the airstrip and more (orange dots on the minimap). Walk up and tap **Ride** (or press **E**); you stay visible on the bike, leaning into turns. Bikes are quicker off the line and faster flat out than cars, brake harder, turn tighter in town, and slip through gaps and onto docks that stop a car — but reverse is slow, and hitting something hard throws you off with a health cost and leaves the bike on its side to pick up. Hold **Boost** from a rolling start for a small wheelie. Parked bikes are free to take, like parked cars; there is no traffic-bike theft.

Three stunt ramps (yellow triangles on the minimap) launch you airborne: the **Pier Ramp** on Bayview Pier, the **Eastport Dock Ramp**, and the **Farm Hill Ramp** east of Larkspur Farm. Clean long jumps earn City Standing (and $40 past 20 m); land leaned over or come down too hard and you will be thrown. Your best jump distance is saved.

The whole island is traversable: district seams, beaches, canal banks, fields and block alleys no longer hide invisible walls — only visible buildings and props stop you on land — and since High Water, deep water is swimmable (reachability tests guard both).

Delivery Rush and the Street Circuit both run on a bike — the circuit clock does not care how many wheels you bring. Taxi passengers still need a car. The garage repaint works on bikes too, and the patrol chases two wheels exactly like four.

## High Water

The water is open. **Motorboats and jet skis** are moored all around the island — Bayview and Eastport marinas, Lighthouse Point dock, the canal, the beaches, the west bay and the south shore (cyan markers on the minimap). Walk or swim up and tap **Board** / **Ride** (or press **E**); you stay visible at the helm or astride the ski. Hulls ride the same swell as the water shader, throw a wake and bow spray, and show red/green/white navigation lights at night. The speedometer reads knots.

A motorboat is steady and roomy (about 26 knots, 32 on boost); a jet ski is quicker and faster (33/45 knots) but only turns under throttle, leans hard, and throws you clear if you hit something fast. Shallows slow you before the beach stops you — ground on the sand and you reverse off or step ashore. The canal bridge now arches: a jet ski fits underneath (duck!), a motorboat does not and stays at the canal mouth. Sail too far out and the open-sea current pushes you back toward Sunline with a warning, never a silent wall.

**Swimming** works everywhere: walk off a beach, pier or canal bank and you swim (hold **Run** for a faster stroke). Every shore, beach and dock edge is a climb-out, and you can board a boat straight from the water, so you can never be stranded. Wanted on the water, the **harbor patrol boat** comes for you instead of the road patrol — break away before it boards you.

**Harbor Run** (job button, or **Y**) is the water job: round a course of glowing buoys against the clock — the Bayview Run (finishing up the canal on a jet ski), the Eastport Run, or the long Round the Island. Pay scales with distance, time to spare and your Harbor Run streak. Taxi passengers and parcels still travel by road.

## First Flight

The Sunline Field prop plane flies. Walk up on the apron and tap **Fly** (or press **E**) — no purchase required. Kit's $150 lesson voucher from the Field Office buys her voice in your ear for your first flight: a short sequence of tutorial toasts covering throttle, rotation, banking, stalls and landing. Without it she still lets you take the plane up, with a shrug and the same controls.

- **Throttle** — hold **R** / **THROTTLE+** to spool up, **F** / **THROTTLE−** to cut it. Holding **Boost** also pushes the throttle up. **Space** / the brake button cuts throttle and brakes.
- **Pitch** — flight-stick style: **pull back to climb, push forward to descend**. **S** / stick down / the **NOSE ▲** button raises the nose; **W** / stick up / **NOSE ▼** drops it. (Inverted in 0.15.1; ground movement is unchanged.)
- **Bank to turn** — **A/D** or stick left/right rolls the wings and the plane turns into the bank, wider the faster you fly.
- **Takeoff** — throttle up, roll down the 180 m runway, pull back past about 70 km/h. **Stall** — too slow and the nose drops on its own; throttle up and let speed build. The HUD shows airspeed, altitude, a stall warning and a little artificial horizon.
- **Landing** — throttle back, flare by pulling back, and touch down gentle. Smooth, hard and crash are graded by sink rate, speed and bank. Land on the runway or the new **Larkspur Strip** grass field south of the farm for the kindest grade; fields and beaches work in a pinch. Ditch in the bay and you swim ashore while Kit fishes the plane out; crash and she tows it back to the apron. The ceiling is about 220 m and the edge of Sunline airspace banks you back toward the island with a warning — no silent walls, same as the open sea.
- **Sky Tour** (job button, or **K**, in the plane) — six glowing rings over Sunline Field, Bayview Pier, Sunspire Tower, Eastport Marina, Lighthouse Point and Larkspur Farm, against the clock. Pay scales with time to spare and your streak; your best time is saved. Cloud puffs drift at flying height and gulls scatter below — fly straight through both.
- **Wanted** — there is no air police. The road patrol drives to Sunline Field and waits; land and the chase resumes. The harbor patrol still owns the water.

## Harbor Heat

A GTA-feel polish pass over the whole island. Cars now drive on a velocity-vector model: steering lock eases off with speed, the body rolls into corners, and holding **Space** / the **DRIFT** button breaks the rear loose into a proper handbrake drift with skid marks, tire smoke and skid noise. Hard crashes shake the camera, bend the car (engine smoke until the garage repairs it) and can hurt. **X** / **HORN** scatters pedestrians — they also dive away from fast traffic on their own — and blocked drivers honk back. **Q** / **RADIO** cycles Harbor Light FM, Sunset Drive, Night Shift Radio and off. The minimap rotates heading-up under a fixed arrow, the eight job buttons fold into a **JOBS** menu, wanted stars pulse with a distant siren, money changes pop beside the cash, damage flashes the screen edges, and speed widens the FOV and pulls the chase camera back in every vehicle. Interiors gained ceilings, the barn and hangar gained faces, and the streets carry more parked cars, traffic and pedestrians.

## Night Shift

The district keeps working after the broadcast. Side jobs pause while a story beat or courier run is active.

- **Lost postcards** — Sixteen glowing cards are tucked around the pier, market, gardens, court, streets, Eastport, the farm and the airstrip. Walk into one to read a line from the night shift, earn $25 and add it to your count in the HUD and journal.
- **Taxi fares** — Get in any car and tap **Taxi Fare** (or press **T**). Stop beside the yellow marker to pick up a passenger, then stop at their destination before the timer runs out. Pay scales with distance, with a tip for time to spare. Let the clock expire and the passenger walks — no other penalty.
- **Delivery Rush** — Tap **Delivery Rush** (or press **P**) on foot or in a car. Collect the parcel at the orange marker and deliver it across the district. Fast finishes pay a bonus, and consecutive deliveries build a streak multiplier. A missed timer resets the streak.
- **City Standing** — Story beats, jobs, discoveries and postcards earn standing points. Climb from Visitor to Local, Harbor Friend, Night Shift and Night Shift Legend; each rank above Visitor adds +5% to taxi and delivery pay (up to +20%). Your rank shows in the HUD and journal. Saves from earlier versions keep credit for endings, discoveries and completed jobs.
- **Street life** — Pedestrians near you occasionally share a line about the harbor, the market and the third bell.

### Saves

The same browser-local `sunline-v1` record holds your cash, job count, discoveries, snacks, home, spawn preference, paint, story checkpoint, endings, bell setting, postcards, standing, delivery streak, Chapter 4 progress, cab radio, flight voucher, visited interiors, best bike jump, Harbor Run streak/best and Sky Tour streak/best time. Existing 0.5–0.14 saves load directly; standing is derived from their endings, discoveries and job count. First-time discovery rewards stay separate from story progress. Each handoff saves automatically. After a reload, start exploring at your usual spawn and select **Resume**. A live run resumes at the Gardens pickup. Reaching the court saves the broadcast choice as your next objective. Exact positions, running timers and unfinished side jobs reset on reload. Saves belong to the browser and site where you played. Clearing site data removes them.

## Controls

| Action | Touch | Keyboard or mouse |
| --- | --- | --- |
| Walk, steer or accelerate | Left stick | WASD or arrow keys |
| Look around | Drag the scene | Drag the scene |
| Talk, use console, enter doors, buy, exit | Context button | E |
| Strike, brake or handbrake drift | Fight, Brake or Drift | F brake · Space handbrake drift |
| Horn / radio (in a vehicle) | Horn / Radio | X / Q |
| Sprint or boost | Hold Run or Boost | Hold Shift |
| Story and journal | Story or Journal | J |
| Play a tower note | Tap a labeled pad | 1, 2 or 3 |
| Brawler challenge | Brawler Challenge | B |
| Street circuit | Street Circuit in a parked car | R |
| Discovery guide | Explore City | G |
| City services | City Services | M |
| Taxi fare (in a car, not on a bike or boat) | Taxi Fare | T |
| Harbor Run (in a boat or jet ski) | Harbor Run | Y |
| Sky Tour (in the plane) | Sky Tour | K |
| Plane throttle / pitch | THROTTLE+ / THROTTLE−, NOSE ▲ / NOSE ▼ | R / F, S climbs / W descends (bank A / D) |
| Delivery Rush | Delivery Rush | P |
| Eat a snack when hurt | Snack | H |
| Pause or close menu | Pause or × | Escape |

For the courier job, meet the gold marker near the marina, deliver the package downtown and hold at the safehouse to clear the pursuit. Parked cars and bikes are free to use. Taking a stopped traffic car can raise your wanted level. Escape the patrol or reach the safehouse.

## Project structure

- `index.html`, `style.css`, `story.css` and `graphics.css` contain the touch controls, HUD and story sheets.
- `game.js` handles city generation, movement, collisions, traffic, patrols, saves, missions and the camera.
- `island.js` holds the Big Island geography (land, roads, bridges, districts, minimap projection) as pure data for tests.
- `interiors.js` holds the Open Doors registry, room building, purchase logic and save parsing.
- `motorcycles.js` holds the Two Wheels handling/jump math, bike and ramp placement, and the primitive bike art.
- `watercraft.js` holds the High Water water/physics math, craft and buoy placement, Harbor Run courses and the primitive boat/jet-ski art.
- `airplane.js` holds the First Flight flight model, landing grades, Sky Tour rings and the primitive plane/ring/cloud art.
- `polish.js` holds the Harbor Heat car drift physics, pedestrian flee, camera/FOV response and radio stations.
- `night-shift.js` holds the postcards, standing ranks, fare/delivery pay math and street dialogue. `ambience.js` synthesizes the soundscape and `atmosphere.js` adds lamp glow and gulls.
- `story.js` contains the Third Bell script, checkpoint rules and Web Audio bells. `chapter4.js` holds the Low Water state machine, writing and cutscene scripts; `cutscenes.js` is the reusable letterbox/subtitle player. `story-ui.js` draws the journal and portraits. `story-world.js` builds the story characters, console and stage. `story-guide.js` routes through the road grid.
- `coast.js`, `bayfront.js`, `frontages.js`, `city-materials.js`, `street-light.js` and `plants.js` build the streets, waterfront, sky and lighting.
- `actors.js`, `vehicles.js` and `paint-kit.js` generate the people, vehicles and painted geometry. `render-batches.js` groups and culls scenery. `graphics.js` controls picture quality and display settings.
- `sw.js` and `manifest.webmanifest` support browser installation and offline play.
- `vendor/` contains the pinned Three.js 0.170.0 build and [MIT license](vendor/THREE-LICENSE.txt). The game uses original procedural art, vector illustrations and synthesized tones. No paid assets or backend are required.

## Checks

Use Node 20 or newer to run the syntax checks and local tests. The browser checks require Python with Playwright and its Chromium browser. Set `CHROMIUM_PATH` to use an existing Chromium executable.

```sh
npm run check
npm test
python tests/story_smoke.py
python tests/relay_smoke.py
python tests/resume_smoke.py
python tests/layout_smoke.py
python tests/mission_smoke.py
python tests/circuit_smoke.py
python tests/brawler_smoke.py
python tests/exploration_smoke.py
python tests/traffic_smoke.py
python tests/economy_smoke.py
python tests/snack_smoke.py
python tests/graphics_smoke.py
python tests/touch_smoke.py
python tests/lifecycle_smoke.py
python tests/context_smoke.py
python tests/parity_smoke.py
```

The story test drives both endings with actual player controls. It checks a 0.5 save, a bad note, the full timeout and retry, pausing, reloading, the first reward and an offline touch-only replay. Older tests cover the courier and offline reload, five circuit checkpoints, combat, discoveries, traffic, the economy and healing. They open disposable browser profiles and local loopback servers. Slow software rendering can make these runs take several minutes.

Run `python tests/upgrade_smoke.py /path/to/previous/release` to verify the worker update on one disposable origin. The test checks all cache entries, reloads offline, opens a fresh offline tab and continues the saved story. The older source directory stays read-only.

### Profiling

Run the following separately to keep each sample free of other browser-test load.

```sh
python tests/scene_profile.py --label high --quality high --light sunset
python tests/city_profile.py --label prior --source /path/to/release-0.6
python tests/city_profile.py --label high --quality high --light sunset
python tests/city_profile.py --label auto --quality auto --light sunset
```

The scene check visits five viewpoints on foot and by car. Each city run records a warmed 60-second walk and drive at 640 × 360 by default. The route ends downtown and the view stays there for the remaining time. Screenshots, frame traces, draw calls and triangle counts go to `test-results/`. The browser checks use Chromium software rendering. Actual device speed, heat and battery use need physical phone testing.

Run `python tests/stamp_release.py` after changing the package version or adding runtime modules to stamp local imports, the manifest icon and precache entries. Keep the worker registration URL stable. See [the 0.7 checks](VERIFICATION-0.7.md) and [art and dependency notes](ASSETS.md).

## Earlier releases

### 0.6 · Third Bell

The [three-chapter campaign](#third-bell) introduced Inez Mora, Sol Venn, a journal, street arrows, a tuning puzzle, a timed relay and two broadcast endings. See [the original playthrough checks](VERIFICATION-0.6.md).

### 0.5 · City economy
- Track three businesses with purple waypoints. A $20 snack restores 35 health. Carry up to five. A $100 paint unlock allows free color changes. The $300 safehouse restores health and offers a choice of launch point.
- Local saves preserve previous cash, completed jobs and discoveries.

### 0.4 · Living streets
- Traffic slows and stops at alternating signals, turns around at the edge of the district and reacts to vehicle collisions.
- Hard impacts and taking a stopped civilian car can trigger free-roam pursuits. Evading a patrol outside a job has no payout.

### 0.3 · Explorer
- Walk the pier and visit Palm Market, Sunspire Tower, Skyline Gardens and Northline Park.
- The teal guide pays $75 per new landmark and remembers completed discoveries.

### 0.2 · Street circuit
- Procedural asphalt and pavement, coastal building detail and signage, palm fronds, contact shadows, stylized sedans and a brake control.
- Reach five checkpoints within 90 seconds for $400.

### 0.1 · Foundation
- A walkable and drivable coastal district, touch controls, courier job, brawler challenge, patrols, local progress and offline play.

## Limits and development

This is an early single-player prototype covering a compact district. Characters have simple animations and traffic uses local steering. Interiors are single-room dollhouse spaces, swimming has no stamina or diving, flight is one arcade prop plane with no air traffic, and there is no multiplayer, real-world map, native store package or cloud save. WebGL speed depends on the device. See [the roadmap](ROADMAP.md) for priorities and release checks.
