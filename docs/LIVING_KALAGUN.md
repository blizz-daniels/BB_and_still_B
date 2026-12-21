# Kalagun street edition

Build on the existing Day One branch `kala/kalagun-day-one`. The original campaign and [first-day walkthrough](KALAGUN_DAY_ONE.md) remain available. This is the New Haven neighbourhood. The old Kalagos test district and the studio are separate destinations.

## Starting the chapter

Extract the player into its own folder and keep `dist-player` beside the launcher. On Windows use `Start.cmd`, or run `node play.mjs` with Node 24. Visit [the player](http://127.0.0.1:4174/) and use **Continue Game** to keep a local save. The browser profile, port and hostname must match the earlier session. Back up site data before clearing a browser profile. Choose **New Game → Start the day** for a fresh trip.

Move with WASD, run with Shift and turn by dragging. Press E to open the flat, the gate and the shop. Charles can buy the smaller basket, accept a job and pick up the sealed order. Stop near a street resident and use T twice. Talk to Yakubu near the queue for tea, then press F to board, request a stop and alight at the motor park. Hand Bisi the order. Use Q to switch friends, J for the journal, M for the map and P to save. With Reggie, collect the K17 and fuel at Sodiq's workshop. Wheel it home, connect it at the outdoor pad and start it with the grid disconnected. With both friends home use T for supper.

![Charles approaching the crossing](evidence/city/crossing.jpg)

## What changed

| Checkpoint | Implementation |
| --- | --- |
| `272567d` | Retained cast foundation with the project’s existing [Tyron motion transfers](CAST_AND_MOTION.md), fitted leads and saved wardrobe. The original transfer source is Tyron at `14a5022`. |
| `797252d` | 50 permanent residents, CHR-KALAGUN-101 through CHR-KALAGUN-150. See [authored routes, shifts, jobs and lines](../src/gameplay/kalagun/neighbours.ts) and [distance rules](../src/gameplay/kalagun/crowd.ts). The Asset Library can inspect and export the rigged models. |
| `024df50` | Shared world geometry in 24 m cells, terraces, roadside traders, trees and palms, laundry, drains, utility poles, refuse, repairs and unfinished yards. |
| `ae74487` | [Wind and pooled debris](../src/gameplay/kalagun/breeze.ts), morning mist, daylight haze, drifting clouds, motes and vehicle dust. |
| `0f5f464` | Baked diffuse return and occlusion, independent shadow coverage, exposure and HDR processing on compatible WebGL 2 devices. |
| `06cca90` | Transparent vehicle glass, headlights, weathered finishes and a water mask shared between the street shader and the depth reflection pass. |
| `e31ce0b` | Adaptive render scale, collision and path audits, browser capture and new automation. |
| `84e0b91` | Corrected park and market sightlines, restored the earlier sandbox shadow budgets, added fabric flags and extended the rehearsal to supper. |

Each new resident has an occupation, a two-point work route, shift times, appearance, gait, idle behaviour, clothing details and a greeting. They share a skeleton, animation set and ten wardrobe families. Clothing, faces, complexions, body proportions, facial hair and accessories vary within those families. At a distance, simple instanced figures replace the detailed meshes. People outside working hours do not stand at their posts. Everyone's position can be evaluated from the saved game clock on any preset. The optional v1 save field `greetings` remembers which protagonist met each resident. Regular story interactions have priority when sharing the T key. These residents have brief social interactions and routines. They do not each have a separate quest or a fully simulated household.

## Lighting and cost

The source renderer remains Three.js on WebGL 2. The bake casts rays against proxy heights for buildings, walls and trunks, integrates blocked sky and a warm diffuse return and saves a lossless WebP ground map. Regenerate using `python3 scripts/bake-kalagun.py` with NumPy and Pillow after moving those landmarks. Higher presets add a prefiltered sky and skyline environment and physically based highlights. Wet patches on Road 8 sample screen depth and fall back to the probe when no hit is visible. Reflective glazing, painted shells and roof ribs have distinct roughness. The probe is an approximation and cannot reflect individual moving people outside the screen. There is no live path tracing or separate WebGPU renderer. The browser returned no WebGPU adapter on this host.

The camera tracks the sun for a depth-based shaft and flare pass, with approximate screen-space occlusion, controlled bloom, road heat and a filmic transfer. These effects need floating-point render targets. When unavailable the renderer draws directly. Mist, dry haze and moving cloud shade vary continuously with the game clock. The warm lamp pool follows grid power and vehicle lights follow daylight. The outdoor sky and time progression build on Tyron DayNight. The street tables and construction shells have solid bounds. Small dressing and vegetation remain mostly decorative.

| Preset | Detailed crowd distance / nominal cap | Distant figures | Sun shadow size | Lighting |
| --- | --- | --- | --- | --- |
| Potato | 11 m / 5 | 22 m | contact and bake | reduced ground textures, static indirect |
| Low | 16 m / 8 | 30 m | 512 | probe, single near shadow |
| Medium | 22 m / 15 | 42 m | 1024 | HDR, puddles, near shadow |
| High | 29 m / 24 | 54 m | 2 × 1536 | longer shafts, cascades |
| Ultra | 37 m / 50 | 70 m | 3 × 2048 | longest shadow coverage, densest greenery |

A speaking-range actor always has a full rig. No preset drops identity records. The shipped player adjusts pixel workload between 68% and 100% of its preset scale using sustained frame times. Input, simulation and UI sizes stay independent. Sky, lights, generated maps, particle pools, render targets, detailed rigs and streamed terrain have explicit teardown paths. Cell geometry is built at district entry and culled, while ground chunks stream around the protagonists and vehicles. Compressed storage does not imply GPU texture compression.

## Visual inspection

Captured the same four positions at 07:00, 12:00, 17:30 and 19:40 with the Medium preset at 960 × 540. [Earlier views](evidence/city/matched-before) and [current views](evidence/city/matched-after) are unedited game renders. The preliminary review found a palm in a terrace, paths crossing carriageways and new stall footprints, cut-off towers and a sunlit aerial view losing its skyline. Moved the palm and paths, added collision, separated the far plane from streaming distance and tuned the haze. Moving an umbrella cleared the view of Mommy Twins. The danfo chase camera ran into a canopy at the park. Moving two trees and a palm cleared the turn in the next recording. Small leaves and distant scenery can still intersect the camera. The new graphics passes were reviewed in groups during development. Complete video tours were recorded for the showcase and gameplay cuts, not separately after every individual graphics change.

| Earlier Road 8 | Current Road 8 |
| --- | --- |
| ![Earlier noon](evidence/city/matched-before/road-720.jpg) | ![Current noon](evidence/city/matched-after/road-720.jpg) |
| ![Earlier evening](evidence/city/matched-before/road-1180.jpg) | ![Current evening](evidence/city/matched-after/road-1180.jpg) |

## Film and playback evidence

The city film has ten directed shots, 30 seconds, 960 × 540, 18 frames/s. The aerial pass opens at 00:00, the market at 00:06, the tracking shot at 00:15, the park at 00:18 and the illuminated route at 00:24. The review tool places the camera and sets the time and initial shuttle position between shots. It hides the HUD, route marker and Charles. The simulation continues throughout the takes.

The 1024 × 576 gameplay cut runs about 43 seconds at 15 frames/s with the HUD. Charles and Reggie switch at 00:01, Charles crosses Road 8 at 00:10, shops at 00:18, greets a neighbour at 00:25, boards at 00:30 and hands off the order at 00:41. Waiting and part of the ride are cut. The gameplay route only uses menu, keyboard and pointer inputs. Both recordings use a controlled capture clock and fixed render scale. Their playback rates are independent of real-time performance. The films include an original score and separately mixed sound effects using the project's footstep clips. Live game audio remains unchanged. The clips were captured during development, so some flags, awnings, resident paths and vegetation positions differ slightly from the packaged build.

### Reproduction

Run `npm ci`, then `npm run dev -- --host 127.0.0.1 --port 5186`. Use Playwright Chromium for the capture tools. Camera instrumentation is confined to Vite responses during the review process. No debug entry point ships to players.

```sh
npm run check
npm run test:e2e
TRIAL=1 FULL_DAY=1 PRESET=Potato node scripts/city-review.mjs test-results/replay --gameplay
TIMES=420,720,1050,1180 SHOTS=road,park,shop,garage node scripts/city-review.mjs test-results/matched-after
node scripts/kalagun-comparison.mjs docs/evidence/city test-results/compare.html
node scripts/city-review.mjs test-results/film --film
PRESET=Low WIDTH=1024 node scripts/city-review.mjs test-results/gameplay --gameplay
python3 scripts/kalagun-score.py test-results
bash scripts/encode-kalagun.sh test-results test-results
```

The score requires NumPy and SciPy. Encoding requires FFmpeg with libass, libx264, AAC and installed Noto Sans and Noto Serif Display. The browser script's reduced-render trial still advances the real simulation. The longer trial uses the existing Skip scene control at supper.

## Measurements and acceptance

All 73 unit tests passed with TypeScript. The first browser run passed 31 of 32. The sandbox menu return exceeded its five-second assertion under concurrent software rendering. Scoped the new shadow sizes to Kalagun, then reran the full suite with **32 passing** across player and studio. After relocating foliage, all four targeted chapter tests passed. Rebuilt the player and repeated the full input rehearsal after moving the shop umbrella. [Rehearsal marks](evidence/city/day-marks.json) include repeated greetings, travel, the ₦1,200 handoff, Charles returning, Reggie's landing and workshop trip, trolley placement, generator power during outage and the final ledger. The player and comparison were checked independently. All 16 before/after pairs decoded, and the slider responded to keyboard input.

**Frame-rate target remains open.** This host exposes four CPU cores to the workload, no physical graphics device, Chromium ANGLE SwiftShader and no WebGPU adapter. A clean extraction of the final ZIP ran through its own local launcher. The menu switched to Potato, started the chapter, switched friends, saved and resumed as Reggie with zero outside requests or load failures. The normal render loop averaged **7.00 FPS** for 100 intervals at the opening flat in a 1280 × 720 browser viewport. The renderer reduced its buffer from 832 × 468 to 566 × 318. JS heap measured 72.3–103.2 MiB. [Launcher results](evidence/city/packaged.json) can be reproduced with `node scripts/verify-city-player.mjs /path/to/extracted/Kings-of-Kala`.

A separate fixed-scale stress sample looked down Road 8 from identical coordinates. Four warm-up frames preceded each sample. A one-pixel synchronous WebGL readback per frame forces completion and adds a stall. Each run advances the simulation by 1/30 second per frame and measures actual elapsed time. Preset labels describe internal scales at a 1280 × 720 viewport. The moving shuttle can be at slightly different positions by the end. Run `PRESET=Potato WIDTH=1280 SAMPLES=36 node scripts/city-review.mjs test-results/bench --bench`, substituting the desired preset and count. Raw results are in [the evidence folder](evidence/city).

| Preset | Buffer | Frames | FPS | Median ms | p95 ms | JS heap MiB | Draws | Triangles |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Potato | 832 × 468 | 36 | 11.01 | 91.6 | 104.4 | 119.9–129.9 | 101 | 116,950 |
| Low | 1088 × 612 | 24 | 1.84 | 544.9 | 626.7 | 126.7–135.8 | 171 | 320,376 |
| Medium | 1280 × 720 | 10 | 1.09 | 926.0 | 948.1 | 114.7–167.7 | 214 | 419,810 |
| High | 1728 × 972 | 10 | 0.47 | 2120.5 | 2192.2 | 177.0–182.1 | 355 | 766,620 |
| Ultra | 1920 × 1080 | 10 | 0.32 | 3058.4 | 3187.9 | 132.6–163.5 | 488 | 1,120,826 |

These short software runs cannot establish 4 GB total system fit, hardware acceleration, long-session stability or a 30/60 FPS certification. Heap excludes native WebGL, browser process and operating system costs. The next required measurement is a sustained 720p route on a physical 4 GB Windows PC with a supported GPU, followed by the same route on a capable GPU, including system memory, frame-time percentiles and visual inspection during scale changes. The next playable improvement is to give returning neighbours a second conversation tied to the day's errands.
