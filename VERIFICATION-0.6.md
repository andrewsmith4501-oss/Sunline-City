# Sunline City 0.6 · Third Bell verification

The browser tests ran in independent Chromium 131.0.6778.0 profiles with touch enabled, using Playwright and ANGLE SwiftShader. The server bound only to loopback. All playthroughs used game controls. Tests supplied prior saves only in disposable profiles. No player data is bundled.

| Check | Observed result |
| --- | --- |
| JavaScript | Syntax checks and four unit tests passed, including the offline dependency list and route connectivity. |
| Story | All five stops, a wrong note, a correct sequence, a genuine timeout, retry and both broadcasts completed. The first ending took the wallet from $365 to $765 and the job count from three to four. |
| Replay | A fully offline touch replay collected the other ending and retained $765 and four jobs. A separate two-thumb relay reached the park on foot. |
| Resume | A saved court handoff resumed from the purchased home. The broadcast, home, paint, discoveries and reward persisted through offline reload. |
| Jobs | The courier paid $250 after the pursuit. The circuit passed the touch brake and all five checkpoints for $400. Defeating three opponents paid $100. |
| Exploration and services | Five discoveries paid $75 each. Checked garage unlock, free color changes, property purchase, spawn toggle, snack purchase, full-health protection and one snack healing from 85 to 100. |
| Traffic | Taking the stopped taxi triggered a pursuit. Clearing it paid no job cash. A parked-car impact registered. The taxi stopped for red and moved under green at 12.27 seconds of simulation time. |
| Offline upgrade | Two fresh origins upgraded a real 0.5 worker to 0.6. All 12 cached responses matched local byte lengths before disconnection. The previous wallet, job count, discoveries, property, spawn, snacks and paint survived, then the story opened offline. |
| Layout | Twelve touch viewports from 450 × 270 landscape and 320 × 568 portrait through 1024 × 768 and 768 × 1024 tablets passed control bounds, overlap and targeting checks. |

## How to repeat the checks

See the [README](README.md) for commands. The same-origin upgrade test requires the previous release source folder. The prior service worker stays online until its replacement has activated and all files have been cached. The health, mission and economy checks use game cash only.

The five-scene capture ran at 640 × 360 with device pixel ratio 1. Phone-sized software rendering does not establish performance on physical phones or Safari. The game remains a compact single-player prototype. Checkpoints persist across reloads on the same browser and origin. Active side jobs, movement, camera pose and the running relay clock do not persist.
