# Sunline City

**Version 0.5 — original mobile-first coastal open-world prototype.** Built with JavaScript and Three.js, no paid game assets, no backend, no Rockstar content.

## Play
Serve this folder with any static HTTPS host (e.g. GitHub Pages), or run locally:
```sh
python -m http.server 8080
```
Open http://localhost:8080. On a phone use landscape for the largest view; portrait also works. The web app is installable from supported mobile browsers after serving via HTTPS. The first visit needs a network connection; the service worker caches game assets for subsequent offline visits.

### Controls
- Touch: left joystick moves you or steers/accelerates the car; drag the scene to look; ENTER/TALK/EXIT interacts; FIGHT strikes (BRAKE while driving); hold RUN/BOOST.
- Desktop: WASD or arrows; drag to look; E interact; F strike; Shift run/boost; F/Space brake in vehicle; Escape pause.
- Follow the gold marker at the marina, accept the courier job, deliver the package downtown, and reach the safehouse. To try the optional non-graphic brawler challenge, tap BRAWLER CHALLENGE or press B while free roaming.
- Progress (cash and completed jobs) is stored locally on the device; position and active mission are not saved in this prototype.

### Project structure
- `index.html` / `style.css`: responsive game HUD and touch UI.
- `game.js`: 3D city, arcade movement, vehicles, mission state, collisions, pedestrians, police chase and combat.
- `vendor/`: pinned Three.js 0.170.0 distribution and MIT license.
- `sw.js` / `manifest.webmanifest`: lightweight web app/offline support.

### Changes in 0.5
- City Services: track three businesses with purple map waypoints. Buy snacks for $20 (up to five; restore 35 HP with H/quick snack), unlock garage paint for $100 (free paint changes thereafter), or buy the safehouse for $300 to restore health and launch there.
- All prices are fictional game cash. Home spawn can be changed at the safehouse, and ownership, snacks and paint preferences save locally. The previous cash, completed jobs, and discoveries are preserved. Open City Services with M or the touch button.

### Changes in 0.4
- Alternating traffic signals, lane traffic that slows and stops, boundary U-turns and vehicle overlap checks.
- Parked cars remain freely available. In free roam, approaching a stopped civilian car shows TAKE CAR with a wanted warning. Taking traffic cars or hard impacts outside jobs can trigger or increase patrol heat. Clear it by evading patrols or reaching the safehouse (no additional payout).
- Existing courier/street circuit/exploration rewards and local save format remain intact.

### Changes in 0.3
- Bayview Pier is now walkable, with rails and a harbor view. The vehicle boundary remains on the road.
- Five distinct landmarks: waterfront, open-air Palm Market, stepped Sunspire Tower, Skyline Gardens, and Northline Park.
- Tap EXPLORE CITY (or G) in free roam to follow a teal marker and receive $75 per new discovery; discovery IDs persist locally and existing cash/progress remain intact. Tap again to close the guide.

### Changes in 0.2
- Original procedural asphalt and pavement detail, individualized coastal buildings and signage, fan-shaped palm foliage, contact shadows, rounded riders and stylized sedans.
- Brake control for touch and keyboard, pursuit cars pick open road waypoints around buildings. Added a five-checkpoint, 90-second street circuit ($400 reward). Start while in a parked car with STREET CIRCUIT or R. Existing local cash/progress keys remain unchanged.

### Prototype limits
A compact procedural district, not a full commercial title. No multiplayer, detailed character animation, real-world map, interiors, vehicle damage, or native Android/iOS app-store package. AI uses simple local steering. Performance depends on the device's WebGL/GPU support. No external art is required.

Third-party software: Three.js is MIT-licensed; see vendor/THREE-LICENSE.txt. Original game code and art are independent of that license; no trademarked GTA identity or content is included.

## Checks

Run `npm run check` for syntax checks. The optional browser smoke test uses Python Playwright and Chromium: install Playwright and its Chromium browser, then from the project root run `python tests/mission_smoke.py`. Set `CHROMIUM_PATH` if using a custom Chromium executable. It drives the courier mission through touch and keyboard input and checks local persistence and offline reload.

Run `python tests/circuit_smoke.py` for the touch brake and driving circuit test (same Playwright requirements).

Run `python tests/exploration_smoke.py` to verify the five district discoveries, 0.2 save migration, and that rewards cannot be collected twice. The test uses the player controls on the walkable map; no position teleport is used.

Run `python tests/traffic_smoke.py` to check stopping and resuming at a signal, entering a stopped traffic car, clearing a free-roam wanted level, and vehicle collision response. It uses the same browser inputs and local Playwright requirements as the other smoke tests.

See [ROADMAP.md](ROADMAP.md) for the long-term development priorities and the release quality gate.

Run `python tests/economy_smoke.py` for fictional cash purchases, garage paint, safehouse ownership, legacy-save migration and spawn selection; `python tests/snack_smoke.py` checks healing during arcade combat and consumable persistence.
