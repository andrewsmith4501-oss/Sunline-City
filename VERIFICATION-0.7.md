# Harbor Light · 0.7 verification

The comparison uses [0.6 Third Bell](https://github.com/andrewsmith4501-oss/Sunline-City/tree/8b0abd52aee8a3f1418a30e9cb4674f2860f113c) and the 0.7 runtime in this release. All profiles were disposable. The checks drove the game through its normal controls on a loopback HTTP server.

## Warming up and crossing the city

Chromium 131.0.6778.0 ran WebGL 2 through ANGLE SwiftShader. Each row is one warmed 60-second sample at 640 × 360 CSS pixels with a device scale factor of 1. The automated player left Bayview Marina, reached downtown and held that view for the remaining time. Each run used a new browser context. The baseline used its original lighting and the two new modes held sunset. The test used animation-frame timestamps and sampled renderer counters from `sunlineState()`.

| Route | Version and preset | Frames | Median calls | Median triangles | Median ms | p95 ms | Max ms | Over 250 / 500 / 1,000 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| On foot | 0.6 | 371 | 105 | 154,512 | 116.7 | 483.3 | 850.0 | 81 / 15 / 0 |
| On foot | 0.7 High | 728 | 70 | 42,960 | 66.8 | 183.2 | 433.2 | 5 / 0 / 0 |
| On foot | 0.7 Auto | 1,179 | 55 | 19,052 | 33.4 | 133.3 | 483.3 | 4 / 0 / 0 |
| Driving | 0.6 | 253 | 117 | 155,442 | 183.3 | 650.1 | 1,033.3 | 105 / 31 / 2 |
| Driving | 0.7 High | 629 | 66 | 43,902 | 83.3 | 250.0 | 600.0 | 30 / 1 / 0 |
| Driving | 0.7 Auto | 1,186 | 49 | 19,644 | 33.4 | 133.4 | 383.4 | 12 / 0 / 0 |

The baseline and High used 1× resolution throughout. Auto adjusted between 0.70× and 1.00× while walking and 0.70× and 0.88× during the drive. Auto ended both routes on Battery detail. Its lower draw count comes in part from shorter detail range. Even High reduced draw calls by 33% on foot and 44% while driving at the original resolution.

Frame intervals include browser scheduling and software rendering. The slower baseline also spent a greater share of the sample getting downtown. Long frames remain visible in these results. Device frame rate, thermals and battery consumption still need physical phone measurements.

The unique runtime files including the worker grew from 813,236 to 899,243 bytes. A separate gzip level 9 estimate per file grew from 214,481 to 248,254 bytes. Hosting headers, transfer encoding and cache reuse affect real downloads.

## Individual views

The stills were taken at the same viewport and headings in each release, using player controls. Small differences in position and passing traffic are expected. Each view used 18 samples. These counts distinguish the cost of each location from the longer trip.

| View | 0.6 median calls | 0.7 High median calls | 0.6 median triangles | 0.7 High median triangles |
| --- | ---: | ---: | ---: | ---: |
| Marina | 172 | 80 | 166,302 | 59,369 |
| Parked car | 138 | 61 | 160,242 | 50,850 |
| Bayview Pier | 64 | 40 | 145,142 | 16,232 |
| Palm Market | 124 | 60 | 158,410 | 38,431 |
| Downtown | 100 | 53 | 153,692 | 37,472 |

## Controls and rendering

- Syntax and all 10 Node tests passed. The tests include automatic quality, drawing budgets, distant actors, the story state and versioned runtime imports.
- Checked HUD and journal hit areas across 12 portrait and landscape viewports, including 320 × 568 and 450 × 270. Checked title and graphics controls on five sizes. At 640 CSS pixels wide and DPR 2 the drawing buffers measured 640, 960 and 1,280 pixels across for Battery, Balanced and High.
- Drove with simultaneous steering and camera touches. Releasing either finger preserved the other input. Cancellation stopped the paired inputs without drift.
- Replayed identical input at five matching clock samples. The three fixed quality settings gave identical player and traffic results for all nine moving cars.
- Verified two trusted visibility, freeze and resume cycles. Returning to active play required a manual resume with no held controls. The open journal stayed paused.
- Separately induced WebGL context loss while offline and restored the view. The player save stayed intact. Normal graphics and timing runs had no page, console or WebGL errors.

## Progress and offline use

- Installed 0.6, then replaced it with 0.7 at the same origin. The worker switched from `sunline-city-v6` to `sunline-city-v7` with 24 successful responses, including both launcher URLs. The test compared the complete cached URL set and response sizes to the release. Checked the **Offline ready** indicator, an offline reload and a second fresh tab with an installed-app query string.
- Verified $713, six jobs, two discoveries, two snacks, an owned and active safehouse, orange paint, the Sunspire checkpoint, the tape ending and muted bells. The exact progress record was unchanged. The player spawned at (−72, 69) and continued Third Bell at Sunspire. Graphics preferences use a separate local key.
- Replayed both story endings, including the wrong note, a real 55-second timeout, retry at the Gardens, pause, reload and offline touch-only replay. The first run paid $400 and counted one job. The second kept $765 and four jobs. Tested the saved relay and journal recovery separately.
- Passed courier delivery with offline persistence, five circuit checkpoints with the touch brake, brawler combat, all five discoveries, traffic signals, a pursuit and collision, garage and property purchases, spawn toggling and snack healing from 85 to 100.

See [the test commands](README.md#checks) and [the asset list](ASSETS.md). Browser screenshots and timing traces are generated locally in `test-results/` and excluded from the game download.
