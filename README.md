# Sunline City

**Version 0.6 · Third Bell**

An original mobile-first open world built with JavaScript and Three.js. Follow the last ferry broadcast, drive the street circuit or explore the waterfront. All transactions use fictional game cash.

## Play

[Open Sunline City](https://andrewsmith4501-oss.github.io/Sunline-City/) on a WebGL 2 browser. Landscape gives you a wider view. Portrait also works. To run a local copy, serve the folder over HTTP.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Open [localhost](http://localhost:8080/) in your browser. The game runs directly from the included files. A secure connection or localhost lets the service worker store the game for offline play after the first visit. Supported mobile browsers can add the game to the home screen.

## Third Bell

Tap **Start Exploring → Story → Start story**. Follow the coral arrows on the street and the line on the minimap. The arrow in the objective card turns with the camera. Park near a marker and finish each interaction on foot. Use **Journal** or **J** to review the route, pause, or return to free roam. The story can wait while you run another job.

1. **Salt on the tape** — Meet ferry captain Inez Mora on Bayview Pier. Take a recording to Sol Venn at Palm Market for $100.
2. **Open frequency** — Use the Sunspire Tower console. Play the three notes in the order shown to earn $125. The light sequence and numbered controls work with the bells muted. A missed note allows an immediate retry.
3. **Last crossing** — Pick up the receiver at Skyline Gardens. You have 55 seconds of game time to reach Northline Park on foot. Sprint along the street grid or drive and get out at the court. If the signal drops, retry at the Gardens or continue later. Choose a broadcast for the crowd to earn $175.

The first complete run pays **$400** in all and counts as one completed job. You can replay the whole story and collect both endings. Replays keep your wallet and job count unchanged. Return to the court after the broadcast to see the crowd.

### Saves

The same browser-local `sunline-v1` record holds your cash, job count, discoveries, snacks, home, spawn preference, paint, story checkpoint, endings and bell setting. Existing 0.5 saves load directly. First-time discovery rewards stay separate from story progress. Each handoff saves automatically. After a reload, start exploring at your usual spawn and select **Resume**. A live run resumes at the Gardens pickup. Reaching the court saves the broadcast choice as your next objective. Exact positions, running timers and unfinished side jobs reset on reload. Saves belong to the browser and site where you played. Clearing site data removes them.

## Controls

| Action | Touch | Keyboard or mouse |
| --- | --- | --- |
| Walk, steer or accelerate | Left stick | WASD or arrow keys |
| Look around | Drag the scene | Drag the scene |
| Talk, use console, enter or exit | Context button | E |
| Strike or brake | Fight or Brake | F, or Space to brake |
| Sprint or boost | Hold Run or Boost | Hold Shift |
| Story and journal | Story or Journal | J |
| Play a tower note | Tap a labeled pad | 1, 2 or 3 |
| Brawler challenge | Brawler Challenge | B |
| Street circuit | Street Circuit in a parked car | R |
| Discovery guide | Explore City | G |
| City services | City Services | M |
| Eat a snack when hurt | Snack | H |
| Pause or close menu | Pause or × | Escape |

For the courier job, meet the gold marker near the marina, deliver the package downtown and hold at the safehouse to clear the pursuit. Parked cars are free to use. Taking a stopped traffic car can raise your wanted level. Escape the patrol or reach the safehouse.

## Project structure

- `index.html`, `style.css` and `story.css` contain the touch controls, HUD and story sheets.
- `game.js` handles city generation, movement, collisions, traffic, patrols, saves, missions and the camera.
- `story.js` contains the script, checkpoint rules and Web Audio bells. `story-ui.js` draws the journal and portraits. `story-world.js` builds the story characters, console and stage. `story-guide.js` routes through the road grid.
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
```

The story test drives both endings with actual player controls. It checks a 0.5 save, a bad note, the full timeout and retry, pausing, reloading, the first reward and an offline touch-only replay. Older tests cover the courier and offline reload, five circuit checkpoints, combat, discoveries, traffic, the economy and healing. They open disposable browser profiles and local loopback servers. Slow software rendering can make these runs take several minutes.

Run `python tests/upgrade_smoke.py /path/to/previous/release` to check the service worker replacement on one disposable local origin. The previous release stays read-only. Run `python tests/scene_profile.py --label baseline` to capture five control-driven scenes and a timing report under `test-results/`. The bundled test configuration uses Chromium software rendering. Hardware measurements require a physical device.

## Earlier releases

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

This is an early single-player prototype covering a compact district. Characters have simple animations and traffic uses local steering. There are no detailed interiors, multiplayer, real-world map, native store packages or cloud saves. WebGL speed depends on the device. See [the roadmap](ROADMAP.md) for priorities and release checks.
