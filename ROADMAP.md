# Sunline City development roadmap

Sunline City is an original mobile-first open-world game. Each release keeps the coastal district playable and preserves progress. All places, characters and artwork are original to this project.

## Foundation · 0.1–0.4

- [x] Mobile touch and desktop controls, 3D coastal district, minimap and waypoints
- [x] Player movement, cars, brakes, courier, circuit and brawler challenge
- [x] Five landmarks, walkable pier and persistent discoveries
- [x] Signal-aware traffic, vehicle collisions and free-roam patrol pursuits
- [x] Local progress, offline browser use and verified GitHub Pages deployment

## City economy · 0.5

- [x] Snacks, garage paint and a purchasable safehouse
- [x] Local migration with existing wallet, discoveries, property ownership and preferences
- [ ] More consumables, shop interiors and vehicle ownership beyond paint preferences

## Third Bell · 0.6

- [x] A complete original three-chapter story linking five places and two named characters
- [x] Journal, handoff checkpoints, street directions and a break for free roam
- [x] Visual and audible tuning puzzle, timed receiver run and explicit failure recovery
- [x] Two broadcast endings, replay and first-run rewards kept separate from discovery cash

## Next priority · Mobile visual quality

1. Capture consistent in-game benchmarks on the waterfront, in traffic and downtown. Record the browser, resolution, rendering backend, frame cost and geometry. Label software and emulation results accurately.
2. Improve coastal light, sky and water, materials, building silhouettes and street details. Give vehicles, the player and pedestrians clearer forms at normal playing distances.
3. Manage mobile cost with local instancing, merged geometry, distance culling and quality controls. Protect touch responsiveness and provide a conservative fallback.
4. Check portrait and landscape layouts, all previous jobs, offline support and existing saves. Compare scenes with the baseline before publishing. Actual phone testing is still needed for hardware-specific frame rates.

## Further priorities

- **More to do.** Taxi, delivery and racing variations, working shops, a safehouse interior and optional neighborhood encounters.
- **Living streets.** More vehicle types, pedestrian interactions, pursuit escalation, action feedback and a responsive camera.
- **A city with character.** Distinct coastal, downtown and residential districts, weather, original sounds and ambient activity.
- **Mobile polish.** Comfort, battery life, adaptable graphics, offline updates and robust save migrations.

## 1.0 quality gate

Aim for a coherent original campaign and free roam with optional activities, driving, wanted response, shops, property, character and vehicle customization, original art and sound. Require tested touch controls, local persistence, offline use, public deployment, clear release notes and known limits.

## Release discipline

Work in a separate candidate. Preserve earlier assets, tests, user progress and version history. Document licensing for freely redistributable dependencies. Avoid paid dependencies. Run syntax, unit and control-driven browser checks. Verify the expected public branch before creating a commit. Use a fast-forward with the expected head and confirm the actual GitHub Pages launch before announcing a version.
