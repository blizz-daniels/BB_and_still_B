# Testing report

## 30 December 2026 · Sword strikes and running cycles

The Vercel preview verified tree 9aa3c5a from game checkpoint 214b29f and passed 475 tests in 80 files. It confirmed all three compiled tables in the player, including the five replacement takes. The shared entry page returned HTTP 200.

- **Weapon melee** — the mounted Charles replay sampled BatSlash at all five active frames and BatonSlash at all three active frames. Input added after four simulation ticks produced the same −135° heading during both hits. The empty-swing studio replay used the gameplay skeleton, weapon grips and combat controller. It shows the source-speed attacks and half-speed replays.
- **Running** — straight-line controlled poses on both rigs matched heel paths within 1 cm after mirroring half a cycle. The mounted 60 Hz pace check verified 138 jog intervals, 138 run intervals and 132 sprint intervals per lead at source speed. In the open street, small changes in terrain and physics can still affect the feet.
- **Boxing** — directional replay checks passed for eight jab headings on each lead. The controller retained its captured punch clips.
- **Parkour** — all six held-run routes passed on both leads. The traversal and movement timing checker now reads the companion table when present.

Reproduce with the setup in [Animation review](ANIMATION_REVIEW.md). Run scripts/capture-west-action.mjs in stride-charles-study-pace and stride-charles-aim-traversal modes and repeat for Reggie. Supply both pace directories and both traversal directories in that order to scripts/check-source-playback.mjs. Supply the two traversal directories to scripts/check-parkour.mjs. Physical Android performance and custom outfits were not tested.

## 30 December 2026 · Running, melee and vehicle entry

Game checkpoint b499f5b. A mounted Chromium replay sampled Charles at 60 Hz. With diagonal stick input added four ticks into a Street Bat swing, the heading settled at −135 degrees before contact. Both wrists stayed below the corresponding shoulder across all 156 sampled driver-entry ticks on the first Grand vehicle. The smallest clearance was 9.7 cm. Reviewed 18 rendered frames across jogging, sprinting, the bat swing and boarding.

The Vercel build verified the game tree and passed all 467 tests in 79 files. Mounted replays passed all six held-run parkour routes and eight punch directions on both Charles and Reggie. Unit checks cover opposite arm drive, heel separation, all three melee tools, jogging away after a miss, two-palm bat contact and both leads' entry poses. Physical Android hardware, custom outfits and every boarding angle remain untested.

## 30 December 2026 · Parkour exits and directed punches

On game checkpoint 8e0092d the Vercel build ran 457 passing tests across 79 suites with both motion tables. Chromium replays at 60 Hz checked each of six held-run landings on Charles and Reggie. The first free tick used Run, StreetRun or Dash, with no idle frames near the exit. Each lead also had 32 active jab samples across eight headings, including four with input added on tick four. The measured forward vector matched the stick at contact, with at least 17 cm lateral separation between the ankles. These checks use the West Island controller and do not cover every camera and device.

To repeat, run `node scripts/capture-west-action.mjs stride-charles-aim-traversal test-results/run-charles`, repeat with reggie in both places, then run `node scripts/check-parkour.mjs test-results/run-charles test-results/run-reggie`.

## 30 December 2026 · [Phase 8 · Animation integration](PHASE8.md)

Both TypeScript builds passed. In a concurrent npm run check, one existing island-life test exceeded its five-second timeout. The entire suite passed with two workers and 90-second test and hook timeouts, covering 455 tests in 79 suites. The two selected West Island start, phone and seat browser cases passed in Chromium with the lightweight renderer. The offline player smoke test passed. The WebGL review app passed lookup, pairing, seeking, mobile-width layout, save and export checks. The source sample digest matched the Phase 7 baseline. Both lead routes changed states at frames 0, 10, 54, 96, 99, 156, 159 and 163 with the same 16.529 m of forward travel. The comparison MP4 passed 4,144 decoded frame checks with synchronized audio.

The full Phase 8 integration script completed for both leads in Chromium. It checked source timing in jog, run and sprint, six forward traversal and recovery sequences per actor, 311 equipment steps per actor, the three combat contacts, police release through sprint, vehicle and passenger motion, the danfo, handset, greeting, market and dining. The maximum source-clock relative error in the tested stretches was below 0.000001. The sprint after breaking free began at frame 174 on both actors. No hidden lead frames occurred in the paired escape, combat, car or street traces. This is selected path coverage. It does not represent an exhaustive test of all state combinations.

## 30 December 2026 · [Vehicles and everyday activities](ROUTINES.md)

- Both TypeScript checks and Vite builds completed. All 452 tests across 78 suites passed with two workers and extended timeouts after concurrent capture caused timeouts on the default run.
- In Chromium's lightweight display mode each lead passed the selection, phone, stow, driver entry and exit checks. The touch passenger test timed out waiting for Pick up during software WebGL rendering alongside active captures. The same scenario passed using the lightweight display, covering front and rear pickup, driving prevention during boarding, safe drop-off, rain and reset. This leaves the full touch sequence on hardware WebGL unverified.
- A separate smoke test opened the packaged player. Idle, fight guard, stroll, walk, sprint, crouch, sneak, first-person equipment, firing, recharge and stow passed.
- The paired WebGL controller replays matched on driver seat, door close, phone, handshake, payment, bag and danfo seat timing. The largest measured steering contact errors were 14.7 mm for Charles and 17.0 mm for Reggie. The jab, cross and hook hit at simulation frames 56, 79 and 106 for both, with matching sound and hitstop events. These checks cover the recorded encounters and do not guarantee contact against a moving opponent outside striking range.

## Breakaway and hitstop · 30 December 2026

TypeScript, all 444 unit tests, production and player builds, the West Island combat browser spec and the packaged player smoke passed. The additional Web Audio test started five distinct impact voices and verified that all five finished. Two mounted escape and two combo runs verified visibility, separate recovery, direct movement, three strikes on one opponent, local hitstop and matching sound times for each lead. A 60 fps export contains 1,032 frames. The lunge was inspected against frames 25 and 26 from the previous take. In two more runs the default third-person camera kept each head in frame and each lead visible for all 214 samples. The full Playwright suite was not run. See [Breakaway and impact](IMPACT.md).

## Phase 6 · Police interactions · 29 December 2026

The two builds, 440 unit tests, West Island combat browser spec and local player smoke passed. The new pair tests cover the two leads at 30, 60 and 120 updates per second. Eight mounted West Island runs cover a missed lunge, successful escape, timed-out ground hold and standing surrender for each lead. Fall and recovery occupied 38 and 105 frames at 30 fps. [Police motion](POLICE_MOTION.md) describes the replay, contact checks and scope. The full browser suite was not run.

## Phase 5 · Weapons and equipment · 29 December 2026

TypeScript, production and offline builds, 433 unit tests, the West Island combat browser spec and the packaged player input check passed. The unit run used four workers and a 30 second timeout. The packaged smoke test covers guard, movement, crouch, first-person carbine, discharge, recharge, pistol and stow.

The equipment fixture covered 20 lead and device combinations plus 22 gait trials. Two mounted West Island traces each ran 311 ticks with shoulder and first-person aim, 100 to 96 to 100 energy, crouched strafe, sidearm and stow. See [Equipment motion](EQUIPMENT_MOTION.md) for scope. The first timing probe found that a lateral stop selected a forward crouch step for one frame. Keeping the prior direction reduced the one-tick carbine palm travel from 38.4 to 7.4 cm for Charles and from 38.7 to 6.9 cm for Reggie in the same scripted turn. This is world travel across a step, separate from the palm to socket error.

## Dining on West Island · 29 December 2026

The TypeScript checks, production build, offline player build and 428 unit tests passed. The unit run used three workers and a 30 second timeout. The West Island combat browser spec passed, as did the offline package check covering guard, gait changes and crouch. The full browser suite was not run.

Ten dining trials sampled 2,948 poses at 30 Hz across two leads and five venue types. Checked finite rotations, seat height, grip error below 2 cm, 8 mm lip marker clearance, release positions and source time. A sparse sampling test exposed a stale spoon transform after a time jump. The revised pose function reconstructs the props for each sample.

In two mounted restaurant sessions the wallet paid ₦350 once, the plate consumed one order and the player moved 0.76 m after the meal. Both leads repeated the unarmed drills and registered a jab, cross and hook on a West Island resident. The base GLB table and 38 previous supplement roles matched the punch checkpoint. See [Dining](DINING.md) for reproduction and scope.

## Punch weight and contact · 29 December 2026

Type checking, production and offline builds, the West Island combat browser test and the packaged startup and guard checks passed. An initial terrain test exceeded its five-second timeout during concurrent work. A full rerun with four workers and a 30-second timeout passed all 425 tests. RingStep tests cover 30, 60 and 120 Hz, release and repositioning.

Both leads completed 14 combat drills each. The moving combo produced three distinct events at ticks 56, 78 and 103. The retreat drill produced just the jab. In the two filmed combos the smaller of the two toe displacements never exceeded 3.5 mm in a 60 Hz tick during the chain. Both feet advanced. A separate mounted West Island test confirmed all three contacts with a reacting resident for each lead. The earlier Charles hook registered at a 61 cm wrist-to-head-centre separation. The revised distance was 23 cm. See [the contact study](UNARMED.md) for the separate fist and mesh checks.

## Unarmed combat · 29 December 2026

Type checking and all 421 unit tests passed. Both Vite builds passed. The West Island combat browser test initially expected the previous Check pose after stowing equipment. The updated test passed against the built game and verifies FightGuard 365 when installed. An offline player smoke test reached guard and returned to idle, walk, sprint and low movement. The 24 controlled trials passed, including parry clearance, distinct strikes, guard, misses and the front kick. At 60 Hz the return landed 14 ticks after the parry cue. The two wrist gaps reached 9.3 and 9.4 cm. Across 864 pace samples the maximum pose or position difference from db10f6e was below 4e-12. All twelve route captures matched their prior traversal phases and take timing.

## Restored parkour · 29 December 2026

Type checking and all 414 tests passed with npm run check. The offline player build passed the movement smoke test. Recorded three gaits and six obstacle courses per lead with default outfits on the West Island fixture. Across 864 jog, run and sprint ticks the maximum absolute difference from 7519180 in the recorded pose, offset, position and heading components was below 1e-8. All 12 active traversal sequences matched the role choices and source times from 63326d1. No root moved backward during the straight-ahead trials. No change to save data. The test course uses temporary obstacles and the Reggie substitution is limited to the harness.

## Running and complete landings · 29 December 2026

The final npm run check passed type checking and 415 tests across 72 files. The initial run spanned a rebake and saw an older role count. Both builds succeeded. West Island combat passed and the keyboard/joystick test passed on an isolated rerun after a timeout. The offline player passed checks for idle, walking, jogging, sprinting, crouching and sneaking. Both leads passed six moving and three released-input trials each. Reviewed a 68.63-second replay at normal speed. See [the course notes](FULL_MOTION.md) for coverage and limits.

## Running and source timing · 29 December 2026

TypeScript and both builds passed. The default check had one terrain test exceed five seconds under load. It passed separately and the full rerun with `npm test -- --maxWorkers=3 --testTimeout=15000` passed 412 tests across 72 files. The targeted West Island combat and movement direction Chromium tests passed. The final packaged player smoke test passed the idle, stroll, walk, dash, crouch and sneak sequence. The timing review checked both leads and all six traversals, plus three ground gaits. [Method and results](SOURCE_TIMING.md).

## Parkour and traversal · 29 December 2026

TypeScript and 407 unit tests in 71 files passed. Both builds succeeded. The targeted West Island direction and combat Chromium tests passed. The packaged player went through idle, stroll, walk, sprint, idle, crouch, sneak and idle without a page error. All 12 recorded routes completed, with no reversal along the course. Close vaults were tested from four headings. The fitted motion table rebuilt byte for byte. See [review methods and remaining contact limits](PARKOUR.md). Physical device testing and the rest of the browser suite remain open.

## Upright walking · 29 December 2026

TypeScript and all 401 unit tests passed in 71 files. Both builds succeeded. The two targeted Chromium tests for West Island directions and combat passed. The packaged offline player smoke test went through Idle, Stroll, Walk, Dash, Idle, LowReady, Sneak and Idle without page errors. The Creator audit passed all 174 cases. [Measurements and replay](UPRIGHT_WALK.md) cover the initial steps of both leads. Physical Windows and mobile devices and the remaining browser tests were outside this check.

## Animation and pursuit review · 29 December 2026

Implementation a5a1627 was checked with the existing private compiled poses. `npm run check` passed 393 tests in 71 files, including the final interrupted-hold and second-officer cases. Both the player and development builds passed. No raw source clips, fitted motion table, generated game bundle or record of a player save is included in this branch.

| Check | Observed result |
| --- | --- |
| Grand Court, review-route | The 296-frame simulation hit with a jab and cross, countered residents 2 and 1 on separate attacks, took a hit, dodged, sprinted away and cleared the low wall. The officer lunged on frame 218, tackled on 222 and held on 232. Escape began on 262. Player control returned on 275. The wanted level remained 1 while the player continued over the next obstacle. |
| Three pursuit branches | review-miss recorded a missed lunge without a tackle. review-arrest returned to movement at level 1. In review-lose the pin became a restraint at frame 68, BUSTED at 81 and blackout at 98. A second visual pass confirmed both bodies stay in the restrained pose through the booking fade. |
| Touch and focus | An instrumented 390 × 740 Chromium session mounted the actual West Island interface. Before prompt mount the contest clock stayed at zero. Four taps gave 40%. Blurring paused the clock and retained progress. Pressing J with auto-repeat yielded one more press. Five further taps reached escape and resumed pursuit. |
| Timing and controls | Unit checks exercised 15, 30, 60 and 120 Hz input, the winning deadline press, inactivity drain, repeated grabs, assisted hold and simulated gamepad button edges. This does not measure device latency. |
| Equipment | Reproduced the launcher carry issue in portrait view and compared the revised side and front angles. For each launcher the orbit test checks 24 headings, both grips and the position of the muzzle. A separate test covers a queued hip shot while turning away from the camera. |
| Coverage limits | The 15 fps review is a scripted playtest. The phone interface and controller were emulated. Physical device testing, first-time player difficulty tuning and an exhaustive review of every terrain, rig and grip combination remain open. |

**Browser results.** During development the full Chromium run with two workers reported 48 passes, 4 failures and 5 archived skips. Each failed scenario passed on a separate run against the revised build with the original assertions. Equipment selection timed out during context setup and passed when run serially. Clockmaker Flat stalled at its doorway and the seating and capital map scenarios exceeded their time limits. Those three passed at half device pixel ratio under software WebGL. The flat navigation test remains sensitive to input timing. The final combat test also passed separately. This is 52 passing scenarios across runs, with five archived cases skipped. The full suite was not repeated as a single run after the final refinements.

## GLB source replacement · 28 December 2026

The private Character Creator revision is `777e8dfbd5b106e8a8579cfae5fae6a6edbccb96`. The full Git tree matches the local source, including all 330 GLB names and file contents. GitHub returned the expected blob IDs for the driver entry and seated close on readback. The game imported the originals directly from a local GLB folder and through a local Git fixture with the identical tree and a test commit. Both produced the same 561,873-byte table. A damaged GLB stopped import without changing the installed data. The authenticated remote Git command needs a developer checkout with private read access.

TypeScript, 289 unit tests and both Vite builds passed on Node 24. The browser export test passed after restoring the 30 studio finger channels on the new body. The touch route seated both riders, dropped both and returned the driver to foot. The offline build identified 049 → 032 → 019 → 061 → 036 → 021 and switched to Reggie with the network disabled. The 880-step Charles route passed a second capture after the final vehicle changes. It used a fixed inspection camera and 20 Hz inputs. Game physics and the animation sampler both ran during capture.

The full build warns about large JavaScript chunks. Performance on a physical phone or a 4 GB Windows PC has not been measured. These checks use software WebGL on the test host.

## Audit 06 · Trace road routes to island pins and adapt controls

From 3629c87 npm run check passed 311 with 8 optional skips. npm run test:e2e -- --workers=2 --retries=1 passed 51, one flaky chapter write failure case, one optional skip. Added separate HUD assertion and same rendered pose wait used for other switches, then passed that case alone and typecheck. Default Grand on 820×410 SwiftShader yielded 68 m to bus stop, 121 m to nearest retail and 190 m to hospital. The 124 m straight line to the hospital is labelled direct.

## Audit 05 · Sweep the camera past traffic and recheck vehicle exits

From 4400631, npm run check passed 308 with 8 optional skips. npm run test:e2e -- --workers=2 --retries=1 passed 52 with one optional skip, including both seats, driver, lift and save reopen. WEST_CHROMIUM=/usr/bin/chromium node scripts/west-discovery.mjs takeover /tmp/take05b passed 135 samples. Top row shows Phase 01, bottom row the new camera at 75, 90, 100, 105 and 120. The yellow roof no longer hides the vehicle. Two simulated orbits checked all 720 directions in a 3 m room.

## Audit 04 · Anchor idle feet to the lift and fit planted shoes to grades

From 923aa7a, npm run check passed 303, eight optional skips. npm run test:e2e -- --workers=2 --retries=1 passed 51, one flaky chapter switch and one optional skip. HUD and pose checks reran on both ports with one worker, both passed. WEST_CHROMIUM=/usr/bin/chromium node scripts/west-discovery.mjs stride /tmp/stride04 captured 60 frames per view at 20 Hz, Grand spawn, W 0–19, S 20–37, idle by frame 40. On a staged translating lift with 35 mm weight shift, frames 31–324 peak support drift fell from 58.9 to 3.2 mm for Charles and 59.1 to 5.3 mm for Reggie. Proxy hover peaked at 6.0 and 9.7 mm respectively. Penetration under 0.01 mm.

## Audit 03 · Manual saves and second order

npm run check passed 300 with eight optional skips. npm run test:e2e -- --workers=2 --retries=1 passed 51 with one optional skip and one route planner failure. HUD changed before the pose attribute. Added HUD assertions, waited up to 20 seconds for rendered poses and reran kalagun.spec.ts -g isometric with one worker. Passed in 54.6 seconds, then typecheck passed. West checkpoint test closed and reopened Chromium on the player build, checked the pin, time and parked Z, and opened the prologue and chapter. WEST_CHROMIUM=/usr/bin/chromium node scripts/after-supper.mjs against player preview port 4174 used the default seed, staged a saved parcel at dispatch, relaunched, paid each named actor once and verified a second slot unchanged. No full walk claimed.

## Audit 02 · West Island collision
After the initial build, npm run test:e2e -- --workers=2 --retries=1 finished with 50 passed, one flaky apartment reload and one optional seat skip. After the grade and policy changes both builds and the three focused tests passed on the first attempt with npm run test:e2e -- --workers=1 tests/browser/kalagos-buildings.spec.ts tests/browser/west-lift.spec.ts tests/browser/west-passenger.spec.ts -g "tenancy|lift|passenger".

Starting at 137a24e. Default island generation, no seed override. In tests/unit/west-traversal.test.ts a new box at the landing after eight ticks used to leave the player inside the box. The same test now confirms an enabled, unobstructed capsule on the approach side. Clear step, speed vault, fence climb, slide, ledge and thin rail policy cases pass. In tests/unit/west-collision.test.ts the visual scale test and all 187 shoreline segments pass. Sampled height exceeds the 2.38 m climb limit at 41 points per segment. This is a geometric test, not a vehicle impact test.

npm run check passed 297 tests with 8 optional skips. WEST_CHROMIUM=/usr/bin/chromium node scripts/west-discovery.mjs paths /tmp/paths02 staged 600 approaches and returns with the physical controller. Maximum absolute desk distance 0.821 m, minimum outside distance 8.229 m. Chromium software WebGL at 820×410, Play Kalos → Grand, [F8 enabled](evidence/phase02/F8on.jpg) and [disabled](evidence/phase02/F8off.jpg). These captures and the route sweep precede the final shore grade adjustment.

## Audit 00 · West Island input

Baseline c62e626 passed npm run check with 271 passes and eight skips. After the binding changes npm run check passed 274 tests across 59 files with eight skips. New cases cover aliases and cancellation, control labels and blur/pause cleanup.

Chromium with SwiftShader, 820×410 emulated touch, default spawn and no seed override. Focused rebuilt previews used ports 4183/4184. Play Kalos → A → Escape showed corrected help and the volume slider moved from 35 to 36 with ArrowRight. Keyboard plus joystick movement passed. See [arrival](evidence/phase00/arrival.jpg) and [paused settings](evidence/phase00/map.jpg). The footfall check counts events only.

Civic Heights failed twice waiting for #world. The previous hidden-loader assertion could pass before the iframe existed. Require the destination canvas to attach first. The focused rerun passed all the original visibility, stop, map and return assertions.

## Public Kalagun release · 22 December 2026

The source-only checkout started with no new audio directory, recording inputs, private footsteps or motion bake. Both builds included 49 distinct non-silent mono PCM cues at 24 kHz, totalling 3,304,076 bytes. The WAVs in each output matched the generated files byte for byte. TypeScript and 116 unit tests passed. Use `npm run test:e2e -- --workers=2 --retries=1` to exercise the two builds in Chromium. Physical 4 GB hardware remains untested.

## Creator cast · Road 8

On seed 1073, `npm run check` passed 103 tests in 19 files with the private performance pack and again from a separate clean source copy without it. Tests cover all 50 skins, weights, wardrobe changes, crowd contact cleanup, braking, vehicle recoil, recovery, seating and switching.

The first `npm run test:e2e -- --workers=2` run passed 33 of 34 checks. On the legacy Market Quarter shop approach the player overshot the second eastbound waypoint. A standalone rerun of `tests/browser/kalagos-buildings.spec.ts:117` passed without changing the test. Both builds were then rebuilt and the six Free Drive and Kalagun tests passed, including a check for both KoK-22 rigs. The extracted player opened on localhost with no outside requests or page errors. New Game loaded both leads at home and Q switched to Reggie.

The film fixture starts the friends next to the Road 8 stop at 15:33. The camera follows Charles past the danfo sign, then follows Reggie and returns to the game camera. A separate run puts Charles in the compact and Reggie on the road. The car reached 8.72 m/s just before contact. The initial take showed Reggie rotating into the car. Aligning his heading with the approaching vehicle during recoil and matching the ground poses fixed the direction. Reggie moved about 1.34 m, fell and returned to idle. These are fixed-clock Linux WebGL observations. The 24 fps video does not measure interactive frame rate.

## Free Drive · Kalagun

At seed 1073, `npm run check` passed 98 unit tests across 18 files. `npm run test:e2e` passed 34 browser tests after the new menu row initially caused 22 px of overflow at 1280 × 720. Both builds passed chapter reload. The garage tests started from a fresh profile and the Kalagos service test used the damaged compact fixture. Tested a loaded shuttle with eight passengers, station reset and saved tuning. A clean extraction of the offline player drove Reggie’s coupe and motorcycle and Charles’s SUV without missing files, external requests or page errors. The [driving report](DRIVING.md) records the measured braking and route results. This was a Linux software WebGL test.

## Kalagun street edition

The release passed 73 unit tests and a 32-test browser rerun. Review includes a keyboard and pointer Day One replay, clean archive launch, synchronous WebGL sampling on five presets and four matched times. SwiftShader averaged 7.00 FPS in the normal packaged opening scene at a 720p viewport on Potato. [Implementation and evidence](LIVING_KALAGUN.md)

## Tyron character pass

The [cast checkpoint](CAST_AND_MOTION.md) uses seed 1073, local code `2d9832a` and donor `14a5022`. On Linux with Node 24 and software WebGL, `npm run check` passed type checking and 68 unit tests. `npm run test:e2e` built both editions and passed all 31 browser tests. The Reggie GLB returned to the editor with 47 bones and selectable Walk, Talk, Sit and Carry clips. A separate studio export loaded all 14 files again, counted their joints, sampled every clip and checked for finite head transforms. A clean second import reproduced the motion pack, provenance file and licence byte for byte.

| Fresh profile | Exercise | Observed outcome |
| --- | --- | --- |
| 1152 × 648, Charles first, shuttle | Board, switch, reload en route, hand off twice, pay for K17 and fuel, play every supper line and continue | Passed. Sit survived the switch and reload. The handoff paid once. [Reggie speaking](evidence/cast/supper.jpg) |
| 1024 × 576, Charles first, on foot | Decline and return, deliver on foot and buy groceries after payment, compare shop and workshop cameras, finish supper | Passed. All three vendors entered Talk. Inspected the three conversations and increased the reflected light for faces. |
| 960 × 540, Reggie first, on foot | Unpack the final ZIP and start `node play.mjs`. Climb stairs, take the repair on credit, return K17, hand off at dispatch, skip supper, continue and check ledger | Passed. [Reggie at the workshop](evidence/cast/sodiq.jpg), [the shop entrance](evidence/cast/counter.jpg), [Bisi receiving the order](evidence/cast/bisi.jpg) and [the two leads at supper](evidence/cast/reggie-first.jpg). The route samples included Reach and Carry. |

The final route peaked at 120 render calls and 137,776 reported triangles, with up to 10 actors in the chapter counter. The test machine used software rendering and concurrent review workloads. These are scene counts. A physical Windows machine with 4 GB RAM is still needed to establish frame rate and memory headroom. Voice tracks remain temporary. The 12-second silent studio reel uses 288 frames from the character code at 1600 × 900 and 24 fps.

## Kalagun · Chapter One

The browser chapter now has a repeatable keyboard and mouse route, a reverse route, a walking recovery and a ten-cycle inspection. See the field report for clean and failed runs, build versions, timings, sound and side-by-side defects. Use the committed pack and seed 1073. No general hardware certification is implied by the browser results.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

## Phase 01 · Application foundation

The objective was a launchable application with a working main menu, persistent settings, and documented interfaces for future systems. Acceptance follows [master specification §§95 and 121–122](../MASTER_DEV_PROMPT.txt).

### Functionality and files

| Area | Result |
| --- | --- |
| App and menus | `src/app/` and `src/ui/` provide Settings, Credits, keyboard navigation, and development and player editions. |
| Engine foundations | `src/engine/events/` provides typed events with causal metadata. `src/engine/persistence/` provides versioned documents, transactional browser storage, and a gameplay save contract. `src/engine/core/` provides bounded timing and startup measurement. |
| Art | `src/assets/` contains the Kala State lion and the Kalagos concept illustration. Both have permanent IDs. [Asset registry](ASSET_REGISTRY.md) |
| Tooling | The npm lockfile and TypeScript, Vite, Vitest, and Playwright configuration cover launch, builds, and verification. [Run commands](../README.md) |
| Documentation | `AGENTS.md` requires consultation of the master prompt every session. The permanent design, architecture, roadmap, asset, performance, and status documents now exist. [Development instructions](../AGENTS.md) |

### Checks and visual inspection

Verified on Windows with Node.js 24.14.0 and Chrome 159.0.8154.58.

| Check | Result |
| --- | --- |
| `npm ci` | Installed the locked dependencies. |
| `npm run check` | TypeScript passed. All 8 unit tests passed across 3 files. |
| `npm run test:e2e` with the Chrome channel | Both production builds succeeded. All 5 browser tests passed. |
| `npm run dev` | The development URL loaded and rendered the main menu in Chrome. |

The browser suite verified artwork loading, zero external requests during the menu test, keyboard entry and focus return, actual IndexedDB persistence after reload, default restoration, blocked-storage fallback, and absence of studio entries from the player build. The first browser run exposed lost focus when applying settings. Closing through the native dialog restored focus, and the full suite passed afterward.

Inspected screenshots of the menu at 1440 × 900 and 1280 × 720, the settings dialog with large text, and the player preview at 360 px wide. The title, unavailable status labels, controls, and figures were legible. The development menu fit the 720p viewport without scrolling. The narrow layout stacked the artwork below the controls.

### Menu performance

Five fresh browser contexts loaded the production development preview over loopback at 1280 × 720. The startup milestone measured **178.4–282.9 ms**, with a **209.3 ms median**. It measures navigation to the committed menu, and image decode is verified separately. The desktop used roughly 8 GB of system RAM. The key art is 264 kB, and the development JavaScript bundle is 200 kB uncompressed or 63 kB gzipped.

### Scope and decisions

The browser is the first runnable host. Browser storage currently carries menu preferences, and the gameplay save repository is an interface. New Game, Continue Game, and the studio destinations await their underlying systems. Tauri, native Exit, SQLite, and the 4 GB gameplay target remain unverified. Chrome is the verified browser for this phase. [Known issues](KNOWN_ISSUES.md)

The approved technical stack remains the basis of the roadmap. Phase 01 introduced dependencies for the systems it uses and reserved graphics, physics, and editor dependencies for their implementation phases. [Decision log](DECISION_LOG.md)

### Checkpoint and next phase

The Git tag `phase-01-foundation` identifies the verified foundation. Phase 02 calls for a controlled Three.js/WebGL 2 and Rapier test scene, a bounded game loop and resource lifecycle, camera and input, initial graphics presets, and measured frame timing. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 02 · Core rendering and physics

The objective was a repeatable 3D yard that exercises the renderer, physics, camera and controls together through the development edition. [Master specification §§86 and 96](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| Engine | Added fixed-step scheduling, bounded timing capture, input, a shoulder follow camera, graphics presets and scene resource disposal under `src/engine/`. |
| Sandbox | Added Kala Works, a controlled Kalagos yard with a movement probe, a ramp, fixed barriers, and three dynamic crates under `src/studio/sandbox/`. |
| App integration | Added a lazy development-only route, a menu entry, and a version 2 settings document retaining Phase 01 accessibility fields. |
| Verification | Added deterministic unit fixtures for the physics and simulation clock, and browser scenarios for the development route and player build. |

### Checks and visual inspection

On Windows with Node.js 24.14.0 and Chrome 159.0.8154.58, TypeScript and all **13 unit tests** passed. Both preview builds succeeded and all **8 browser tests** passed. The browser suite verified lazy loading, real WebGL 2, camera obstruction, probe movement, crate gravity and reset, resolution changes, preset persistence, yard reentry, graceful unsupported-graphics handling, and the player edition. The Phase 01 menu regression tests now wait for decoded art and match the Settings button by its exact label.

Inspected the rendered workshop, ramp, crates, probe and interface at 1280 × 720 on Low and at 1440 × 900 on High. High shows the roof and awning casting shadows onto the workshop. The yard scene and controls fit together at 720p.

In the production development preview, the probe climbed the ramp, reaching a center height of 1.50 m from a standing height of 0.85 m. The browser also recovered after an induced WebGL context loss through the Restart yard action.

### Yard performance

Measured the production development preview in headless Chrome with ANGLE using the host's Intel UHD Graphics through Direct3D 11. The host had roughly 8 GB of system RAM. The browser viewport was 1280 × 720. The following rolling samples were taken after warming up each mode, dropping the crates, and walking while orbiting the camera.

| Preset | Framebuffer | FPS | Mean frame | Slowest frame | JS heap |
| --- | --- | --- | --- | --- | --- |
| Potato | 557 × 354 | 60.0 | 16.7 ms | 17.1 ms | 15.1 MiB |
| Low | 728 × 463 | 60.0 | 16.7 ms | 16.8 ms | 15.7 MiB |
| Medium | 857 × 545 | 60.0 | 16.7 ms | 16.9 ms | 15.4 MiB |
| High | 1156 × 735 | 60.0 | 16.7 ms | 17.2 ms | 14.7 MiB |

All four presets used 17 physics bodies and 7 uploaded geometries. The renderer reported 2 textures for Potato and Low, and 3 for Medium and High. The separate spawn-view samples also held 60 FPS and showed 81–97 main-pass draw calls and 3,760–4,832 triangles across the presets. In the default Low spawn view, draw calls went from 191 to 97 after grouping static meshes. Camera direction changes the number of visible draws. The JavaScript heap readings exclude browser process totals and GPU allocation.

### Scope and decisions

Three.js 0.181.0 and Rapier 0.19.3 were added from the approved stack. The lazy sandbox JavaScript bundle is approximately 2.76 MB minified and 981 kB gzipped, including embedded WASM. Vite reports its standard size warning and Rapier reports a wrapper deprecation warning during initialization. Gameplay, production character models, native Windows packaging, long-session memory behavior and the 4 GB hardware target remain pending. [Architecture](ENGINE_ARCHITECTURE.md) · [Known issues](KNOWN_ISSUES.md)

### Checkpoint and next phase

The Git tag `phase-02-core-rendering-physics` identifies the verified foundation. Phase 03 will add the Asset Library registry, inspector, procedural builder, validation, and import and export with representative test assets. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 03 · Asset Library

The objective was a development tool that can inspect, modify, validate, save, reload, and exchange representative assets. [Master specification §§79–84 and 97](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| Registry | Added stable IDs, append-only revisions, transactional writes, and restore as a new revision. The browser catalog includes the Kala State lion and menu concept art. |
| Builder | Added named procedural components with shape replacement, transforms, material and texture settings, box colliders, detail rules and an optional pivoted swing. |
| Inspector | Added pan, orbit, zoom, wireframe, lighting, reduced LOD, model dimensions, geometry and texture statistics, mesh hierarchy, collision overlays, and compatible animation and skeleton inspection. |
| Interchange | Added version 1 BB blueprint files and embedded GLB import and export. The importer checks resource references and sizes before GLB decoding. Saving checks the full model before committing a revision. |
| Files | Added `src/studio/asset-library/`, an atomic IndexedDB update method, shared 3D resource disposal, studio routing, and representative automated fixtures. Updated the registry, architecture, roadmap progress and run instructions. |

### Checks and visual inspection

On Windows with Node.js 24.14.0 and Chrome 159.0.8154.58, type checking and all **22 unit tests** passed. Both preview builds succeeded and all **12 Playwright tests** passed with one worker.

Browser checks covered creating and replacing a component, saving and reloading revisions, restoring an earlier version under the same ID, real WebGL 2, reduced LOD, the barrier clip, textured GLB and blueprint round trips, a two-bone GLB with an animation clip, and rejection of an external resource. The main-menu and test-yard tests passed, and the player build continued to omit the studio chunks. Unit fixtures also checked a model that exceeded the assembled dimension limit even though its individual parts passed their limits.

Inspected the rendered stall and properties at 1440 × 900. At a 1280 × 720 viewport, the reduced model and collision overlay rendered with wireframe enabled and no horizontal scrolling. A separate run verified orbit, pan and zoom. Editing the same asset in two browser tabs rejected the stale write and preserved the committed revision on reload.

### Inspector measurements

The Kalagos stall reports 1,040 triangles and two 32 × 32 textures at full detail, and 120 triangles at reduced detail. The exported GLB was 57,452 bytes and re-imported at 1,040 triangles. The library-specific JavaScript chunk was 60.69 kB minified, plus shared Three.js. The GLB import and export chunks are loaded on demand.

On the local Intel UHD Graphics host, three fresh browser contexts reached the stall statistics in 1.12–1.39 s from navigation, including browser automation. A single GLB export took 157 ms and re-import to the inspector took 193 ms. A revision save in the two-tab check took 1.21 s from the automation click through the status update. These are observed timings for one fixture and machine.

### Scope and decisions

The browser development edition keeps its asset history in IndexedDB and loads the library, GLB importer, and GLB exporter on demand. Imported GLB geometry, clips, and skeletons can be inspected. Geometry and rig editing use an external editor and a replacement file. Colliders and reduced LOD are authored in procedural blueprints. The World Editor, native desktop persistence and the 4 GB gameplay target remain pending. [Asset formats](ASSET_REGISTRY.md) · [Known issues](KNOWN_ISSUES.md)

### Checkpoint and next phase

The Git tag `phase-03-asset-library` identifies the verified library. Phase 04 begins the World Editor with versioned blueprints, deterministic placement, terrain, roads and district metadata, and persistent editor changes. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 04 · World Editor

The objective was a development tool that can author a small Kalagos district, persist edits, and reconstruct the same terrain and placements from a portable blueprint. [Master specification §§85 and 98](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| World data | `src/world/` defines the validated version 1 blueprint, seeded terrain, placement rules, overrides, and canonical fingerprint. |
| Editor | `src/studio/world-editor/` adds map picking, coordinate tools, terrain heights, roads, districts, lighting, asset placement, planning markers and routes, and save/import/export. |
| Asset integration | The editor embeds procedural Asset Library revisions into each blueprint. Added the shophouse and shade tree for the Market Quarter fixture. |
| Verification | Added tests for deterministic reconstruction, stable override identity, surface alignment, malformed files, stale saves, browser editing, and shared Asset Library revisions. |
| Documentation | Updated the asset registry, world design, architecture, decisions, known issues, and run instructions. [World blueprint format](WORLD_BLUEPRINT.md) |

### Checks

`npm run check` passed with 27 unit tests. Both preview builds succeeded. All three World Editor browser scenarios passed. They covered terrain height edits, map-based construction, district and marker authoring, save and reload, individual overrides, import into a fresh browser profile, reuse of a newly saved Asset Library model, and rejection of an invalid blueprint.

All 15 browser cases passed across the full suite and a targeted rerun. The initial suite passed 13 cases. Two existing menu cases timed out at a screenshot or animation stability check on this host. After the menu suite adopted the same SwiftShader launch settings as the studio tests, all five menu cases passed, including the player build isolation check. A final type check also passed.

### Measurements and visual inspection

Inspected the Market Quarter overview at 1440 × 900 and the plan with district and planning overlays at 1280 × 720 in Chrome 159.0.8154.58 with SwiftShader. The 720p capture had no horizontal scrolling. An early preview exposed terrain cutting through a road surface. The renderer now clips roads to the exact terrain triangles, and the corrected captures showed continuous pavement. The unit regression also intersected a road on a raised terrain node.

The sample contains 775 terrain nodes, 42 placements, 65 mesh objects, and 33,378 scene triangles across all instances before camera culling. The canonical JSON export was 39,753 bytes. In seven warm browser runs on the local Windows host, blueprint compilation took a median 1.8 ms and CPU-side mesh preparation took a median 13.9 ms. These samples did not measure GPU upload or frame rate.

### Scope and decisions

The editor authors a single 120 × 96 m sample district and saves one browser-local world checkpoint. JSON export embeds procedural model revisions for interchange. Roads use straight segments and districts are rectangular. Spawn locations, traffic and pedestrian routes, utility links and interior anchors are editable planning data. Explorable interiors, traffic, gameplay navigation, and functional utilities are later phases. The 4 GB gameplay target remains unverified. [Known issues](KNOWN_ISSUES.md)

### Checkpoint and next phase

The Git tag `phase-04-world-editor` identifies the Phase 04 checkpoint. Phase 05 starts Charles and Reggie with initial models, a shared skeleton, movement, animation, character switching, and basic customization. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 05 · Charles and Reggie

The objective was to try both protagonists in the same 3D scene, evaluate their faces and silhouettes, and verify shared movement, character switching, and basic wardrobe changes. [Master specification §§8–12 and 99](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| Models and animation | `src/gameplay/characters/` builds two original skinned models with stable asset IDs and separate skeletons and mixers. Both use the same 17-joint hierarchy and idle, walk, run, and jump clips. |
| Movement | `src/engine/physics/` steps both capsule motors in one 60 Hz world. Movement and grounding drive animation. The inactive actor retains their position and facing during a switch and continues to obey gravity. |
| Trial | The development menu opens Kala Works through `src/studio/sandbox/`. Switch with Q or the character buttons and use the camera controls to inspect the active face and return to the follow view. |
| Wardrobe | Each protagonist has two outfits and a toggleable accessory. The changes apply immediately, and the versioned IndexedDB wardrobe commits settings for each actor atomically. |
| Documentation | Updated character and art direction, asset IDs, architecture, decisions, run instructions, the phase tracker, and known issues. [Character bible](CHARACTER_BIBLE.md) · [Asset registry](ASSET_REGISTRY.md) · [Architecture](ENGINE_ARCHITECTURE.md) |

### Checks and visual inspection

`npm run check` passed with 31 unit tests, including four new fixtures for rig and skin validity, animation and mixer independence, two motors in one physics world, and the wardrobe format. Both production previews built successfully. The final `npm run test:e2e -- --workers=1` run passed all 17 tests in Chrome with SwiftShader. The character scenarios exercised walking, sprinting, jumping, Q and button switching, independent positions, wardrobe persistence after reload, face framing, and real WebGL 2. The menu regression confirmed that all rows fit at 720p and that the player build omits the development routes.

Inspected the follow view and both face views at 1440 × 900, plus Reggie's alternate outfit at 1280 × 720 in Chrome 159.0.8154.58 on Windows with Node.js 24.14.0. The 720p trial had no horizontal overflow. The first close-ups exposed dark facial features and a poorly defined layer on Reggie's shirt. The revised captures showed the added front fill and the open overshirt above its inner layer.

### Workload and limits

Charles uses 8,690 triangles and 15 material draws with his watch visible. Reggie uses 8,540 triangles and 14 material draws with his glasses visible. The Low follow view at 1440 × 900 reported an 855 × 572 framebuffer, 121 draws, 20,814 rendered triangles, 18 physics bodies, and 8 geometries and 6 textures. The character-model chunk is 12.57 kB minified and 5.52 kB gzipped in the development build.

An early rolling sample in headless SwiftShader reported 2.5 FPS with browser automation running. This software-rendered sample describes the verification environment. Hardware frame rate, total process memory, and the 4 GB Windows target remain unverified.

### Scope, checkpoint and next phase

The browser trial uses Kala Works for the two actors and retains the separate physics-only yard. Position and facing last for the visit. The trial persists wardrobe choices. Full life-state saves, scheduled behavior for the inactive protagonist, facial animation, and terrain-aware foot placement remain planned. [Decisions](DECISION_LOG.md#phase-05) · [Known issues](KNOWN_ISSUES.md)

The Git tag `phase-05-charles-reggie` identifies the trial checkpoint. Phase 06 introduces a small playable Kalagos district with connected roads and pedestrian areas, homes and businesses, and a functional minimap with navigation foundations. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 06 · Kalagos prototype district

The objective was a walkable Market Quarter that combines street layout, residential and commercial architecture, pedestrian space and environmental details. Both protagonists had to use the district collision and a live minimap grounded in the level data. [Master specification §§7–9, 90 and 100](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| District | `src/gameplay/kalagos/` defines the playable 88 × 72 m Market Quarter, with three streets, five neighborhoods or frontages, residential terraces, market rows, shops and the public garden. |
| Navigation | `src/world/pedestrian-network.ts` routes along authored pedestrian edges. The HUD draws road layout, both actors, facing, the path to five selectable landmarks, remaining distance and arrival. |
| Engine integration | Rendering and collision consume the same terrain triangles. Runtime collision uses asset snapshot shapes. The editor and district share terrain and road meshes, and both protagonists reuse the Phase 05 motors and camera. |
| Entry point | Explore Kalagos opens the district in both editions and loads the 3D engine on demand. |
| Documentation | Updated the world design, blueprint format, asset registry, art direction, UI, architecture, decisions, known issues and run instructions. [World design](WORLD_DESIGN.md) · [Architecture](ENGINE_ARCHITECTURE.md) |

### Checks, inspection and measurements

`npm run check` passed TypeScript and all 34 unit tests. The three new fixtures verify a deterministic blueprint and all five connected destinations, shortest routes and disconnected crossings, and Rapier grounding at the height sampled from the rendered terrain. Both production previews built successfully.

All 19 browser scenarios passed across the full `npm run test:e2e -- --workers=1` run and a targeted menu rerun. The full run passed 18 cases. The new Explore Kalagos link pushed the 720p menu two pixels beyond the viewport. After adjusting the compact padding, a fresh build passed all five menu cases. The district browser cases verified offline player-build entry, the live minimap, reaching a selected landmark, Q switching, route clearing, returning to the menu, and the unavailable-graphics state.

Inspected Market Avenue at 1440 × 900, walked to Clockmaker Court at 1280 × 720, and checked an elevated view of the complete block in Chrome 159.0.8154.58 with SwiftShader on Windows and Node.js 24.14.0. Road layers overlapped visibly in an early overview, and the shoulder camera clipped through a balcony near the court. The corrected views showed continuous pavement and a clear arrival view. The 720p shot showed the arrival message and had no viewport overflow.

The blueprint compiled to 437 terrain nodes and 65 placements. Its canonical JSON was 51,968 bytes. The Low avenue view reported a 1152 × 720 framebuffer, 103 draws and 32,533 rendered triangles. The standalone overview registered 124 rigid bodies with one test motor. The player build keeps the 2.82 MB district and engine chunk lazy, at approximately 1.00 MB gzipped. The early nine-frame avenue sample averaged 693 ms per frame in headless SwiftShader with other verification work running. These measurements describe the fixture and software-rendered test environment.

### Limits and next phase

The playable prototype covers exterior traversal. Route selection and positions live for the visit. The graph follows named walkways and crossings. A dashed off-path approach connects the player to the nearest edge geometrically. Interiors, functional establishments, moving traffic and world streaming remain planned. Native process memory, hardware frame rate and the 4 GB Windows target remain unverified. [Known issues](KNOWN_ISSUES.md)

The Git tag `phase-06-kalagos-prototype-district` identifies this phase. Phase 07 introduces modular buildings, explorable interiors, furniture, ownership and utility foundations, and validation of streaming and persistent interior changes. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 07 · Buildings and interiors

The objective was to walk into two fitted buildings from the existing district, verify physical access, and preserve significant changes while loading and unloading interior resources. [Master specification §§32–33, 54, 76–78 and 101](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| Buildings | `buildings.ts` defines reusable floor, wall, ceiling and door-opening modules. Clockmaker Flat and Ade Provisions use their existing district placement transforms. |
| Interiors | `room-scene.ts` builds the home and shop, their furnishings, light fixtures, taps and collision. The module loads when a door opens. |
| Runtime | `building-runtime.ts` handles proximity, door collision, resident access, fixture interactions and room unloading. The follow camera stays within the active room when indoors. |
| Persistence | `property-store.ts` saves a version 1 property record through atomic IndexedDB updates. It retains residency, the light switch, the tap and the chair slot. |
| Documentation | Updated world design, blueprint format, art direction, assets, architecture, UI, decisions, known issues and the run instructions. [World design](WORLD_DESIGN.md) · [Architecture](ENGINE_ARCHITECTURE.md) |

### Checks, inspection and measurements

`npm run check` passed TypeScript and all 37 unit tests. The new fixtures confirmed the rotated doorway fits the existing terrace, a closed door and solid wall stop a capsule, the open threshold is traversable, and the indoor camera ray ends at the threshold. They also verified version validation, public access, resident restrictions and independent transaction updates.

Both production previews built successfully. The full `npm run test:e2e -- --workers=1` run passed all 21 browser tests. The flat walkthrough confirmed registration, physical entry, the light and chair changes, unloading on exit, and the saved settings after reload. The player-build shop walkthrough confirmed public access, deferred room-module loading, and release of the loaded room on exit. The district, settings, character and development-tool regressions also passed.

Inspected both fitted rooms in Chrome with SwiftShader at 1280 × 720. The first walkthrough exposed a close-camera obstruction at the flat's sink. The room-bounded camera and close-range character visibility adjustments cleared the view in subsequent captures. The shop showed stocked shelves, a counter and the working light. In the flat, turning the light off and turning the water on changed the fixtures and their status.

The player build's separately loaded room module was 5.48 kB minified and 2.87 kB gzipped. In 16 create-and-dispose cycles, each room returned the scene and physics body count to its baseline. Clockmaker Flat added seven furniture bodies and 1,102 interior triangles. Ade Provisions added five bodies and 2,818 interior triangles. Median warm CPU construction time over six samples per room was 13.6 ms and 4.0 ms respectively. These counts exclude the exterior shell, door and protagonists. The timing excludes rendering and GPU upload.

### Limits and next phase

Phase 07 covers two ground-floor interiors. Resident registration establishes access and lasting local property state. Financial transactions, guest permissions, other interiors and floors, a live district-wide utility schedule and business management remain planned. The 4 GB Windows performance target remains unverified. [Known issues](KNOWN_ISSUES.md)

The Git tag `phase-07-buildings-and-interiors` identifies the checkpoint. Phase 08 adds NPC identities, schedules, memory, dialogue and navigation with ambient interactions and traffic foundations. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 08 · NPC simulation

The objective was to make Market Quarter residents follow routines, interact independently and remember each protagonist, while varying the simulation cost with distance. The first traffic vehicles had to use district roads and yield at pedestrian crossings. [Master specification §§34–39, 58, 71, 74 and 102](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| Identity and routines | `residents.ts` and `gameplay/society/schedule.ts` define six named citizens and timed paths through Market Quarter. |
| Simulation | `society-runtime.ts` maintains active, nearby and data-only distant levels. Rendered citizens reuse the shared humanoid rig and free their model on distant transitions. |
| Dialogue and persistence | `resident-dialogue.ts`, `conversation-panel.tsx` and `citizen-store.ts` add ambient exchanges, dialogue choices, optional simpler phrasing and dated memories for each protagonist. |
| Traffic | `world/traffic-lanes.ts` and `traffic-view.ts` derive directed street lanes for the danfo and cars and stop them at occupied crossings. |
| Documentation | Updated the character bible, world design, UI, assets, architecture, decision log, known issues and run instructions. [Character bible](CHARACTER_BIBLE.md) · [Architecture](ENGINE_ARCHITECTURE.md) |

### Checks, inspection and measurements

`npm run check` passed TypeScript and all 41 unit tests. Four new fixtures exercised all six daily schedules, midnight wrap, distance hysteresis, atomic memory and clock writes, memory expiry and promotion, opposing lanes, and crossing yield and resume.

Both production previews built successfully. The full `npm run test:e2e -- --workers=1` run passed all 22 browser tests, including the new player-build society walkthrough and the menu, Asset Library, sandbox, protagonist, district, building and World Editor regressions.

Inspected the Market Avenue crowd and dialogue in Chrome with SwiftShader at 1440 × 900 and checked the 720p player walkthrough. The first browser check exposed a focus gap after closing dialogue, so character switching required another click. Closing the native dialog before returning focus fixed the keyboard sequence. The corrected player walkthrough overheard the morning exchange, checked the Pidgin and simplified-English options, verified that Tomi remembers Charles after reload, switched to Reggie, and observed the clock and simulation levels change.

A Low development-preview sample at 1440 × 900 reported a 1152 × 720 framebuffer, 123 draws, and 41,069 rendered triangles. The sample had three active and three distant citizens. After two one-hour advances it reported two active, two nearby and two distant. Its early 17-frame average was 605 ms in headless software rendering with verification work running. The player edition's lazy district and engine chunk was 2.85 MB minified and 1.01 MB gzipped.

The standalone scene check allocated three resident meshes totaling 7,200 triangles. Over eight near-to-distant cycles it disposed all 24 resident geometries and restored the scene to its original child count. Six warm cycle-entry samples had a median CPU time of 16.2 ms, with a 12.8–192.6 ms range. The sample excludes rendering and GPU upload. The traffic check held both Avenue vehicles at the occupied crossing and returned the yielding count to zero when it cleared.

### Limits and next phase

The initial pedestrians follow authored routes. Dynamic path detours, pedestrian collision, voiced dialogue, detailed relationships and narrative promotion remain planned. Traffic follows scripted lanes on two streets, with driving and vehicle collisions in the next phase. Hardware frame rate, native process memory and the 4 GB Windows target remain unverified. [Known issues](KNOWN_ISSUES.md)

The Git tag `phase-08-npc-simulation` identifies this phase. Phase 09 introduces driving, vehicle entry and exit, ownership, collision damage and repair foundations. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Character refinement

Acceptance criteria were to preserve Charles and Reggie's approved identities and saved wardrobe choices, use the same updated models in gameplay and the Asset Library, and adapt an openly licensed rig to support five individually articulated fingers on each hand.

`npm run check` passed TypeScript and 42 unit tests. The character tests verify independent rigs, normalized skin weights, 47 protagonist joints, the 17-joint resident rig, fingertip deformation on both hands, locomotion, party switching, and wardrobe reads and writes.

Both production builds succeeded. The first `npm run test:e2e -- --workers=1` run passed 21 of 23 cases, including the playable protagonist and Market Quarter checks. The two remaining cases passed on a focused rerun. The Asset Library case passed after correcting its outfit locator and filtering to the Character category. It selected both registered models, previewed outfits and the hand clip, exported Reggie as GLB, and verified the imported skeleton and Walk clip. The apartment walkthrough missed the repeat-visit approach waypoint on its first run and passed on the rerun with the same application build. The development smoke check exported 870,904 bytes and re-imported the file successfully.

Inspected both full models and face close-ups in the development Asset Library at 1440 × 900 in Chrome with SwiftShader. Also inspected Charles's animated skeleton overlay. The inspector measured 23,900 triangles for Charles and 18,424 for Reggie, each with one embedded 64 × 64 fabric texture and one detail level. Screenshots are in `test-results/character-refinement/`.

The hardware frame rate and 4 GB Windows target remain unverified. The Git tag `character-refinement-protagonists` identifies this checkpoint. [Known issues](KNOWN_ISSUES.md) · [Asset provenance](ASSET_REGISTRY.md#protagonist-models)

## Kalagos launch recovery

Reproduced the blank page from Explore Kalagos on the running development server. Vite was returning HTTP 504 `Outdated Optimize Dep` for the cached Rapier module, and the district's lazy import rejected before its own loading screen could mount. The old optimized file was absent from the cache on disk.

After moving and rebuilding the cache, verified entry from the main menu and after visiting the Asset Library in separate Chrome contexts with SwiftShader. Both reached Market Quarter with destination controls enabled and switched from Charles to Reggie. Inspected the rendered district at 1280 × 720. The development screenshot is `test-results/kalagos-recovery/market-quarter.png`.

`npm run check` passed TypeScript and all 42 unit tests. The targeted `npm run test:e2e` invocation for the main menu and Kalagos passed both production builds and all eight browser cases. The new regression blocked the district module, observed the reload and menu controls, restored the download, and entered the district with the reload button.

## Phase 09 · Vehicles

The phase required drivable vehicles in the normal Kalagos route, vehicle entry and exit, ownership foundations, public transport, persistent collision damage and repair. [Master specification §§38–40, 72–76 and 103](../MASTER_DEV_PROMPT.txt)

| Area | Observed coverage |
| --- | --- |
| Driving | A compact and a heavier delivery van accelerate at different rates. The Rapier fixture exercised steering, braking, reverse and a front impact against a fixed wall. |
| Ownership and service | Unit fixtures confirmed driver-specific registration, atomic updates, critical failure, repair and refuelling. A service-bay fixture restored a disabled compact, seated the driver and checked restoration of the pedestrian collider on exit. |
| Transportation | The integration fixture verified the danfo reaches its eastbound terminus and waits for a passenger to alight. The browser exercised boarding and alighting at Clockmaker Court. |
| Persistence | The player-edition browser test drove Charles's compact, exited, reloaded the route and entered at the saved parking position. The store fixture reloaded directional damage, fuel and the registered owner. |
| Assets | The development browser inspected the vehicle registry and verified the assembled compact bounds and 436 triangles. |

`npm run check` passed TypeScript and all 46 unit tests. The focused vehicle browser run passed all three cases. Inspected the rendered compact and danfo in Chrome with SwiftShader at 960 × 540. The screenshots are in `test-results/phase-09-vehicles/`.

Both production editions built successfully. The first full browser run passed 25 of 27 cases, including the three new vehicle cases. The sandbox startup passed on rerun. The apartment walkthrough passed after aligning the keyboard approach with the doorway in both directions, using the chair action as its endpoint, and allowing more time for the software-rendered pass. The final build also passed the danfo and Asset Library checks, and the compact passed its same-position reload check after the test stopped the car before taking the screenshot. The Git tag `phase-09-vehicles` identifies this checkpoint.

An isolated CPU probe ran 1,200 measured 60 Hz ticks after 120 warm-up ticks on the Market Quarter terrain. It had eight Rapier bodies, including both protagonists, two personal vehicles and three traffic proxies. The median tick cost was 0.15 ms, the 95th percentile was 1.12 ms and the maximum was 44.94 ms. The probe covered traffic stepping, vehicle control and character physics. The player district chunk was 2.89 MB minified and 1.03 MB gzipped. Hardware frame rate and the 4 GB Windows target remain unverified. [Performance budgets](PERFORMANCE_BUDGETS.md)

Registration, repair, refuel and towing are prototype interactions. The eastbound danfo has two stops. Rental, sales, paid services, additional routes and a full traffic dispatcher remain outside this checkpoint. [Known limits](KNOWN_ISSUES.md)

### Phase 00 route follow-up

The first browser run stopped after 38 passes and two iframe timing failures, with one interrupted and ten outstanding. A follow-up covering 19 cases including all remaining routes passed 17, skipped the optional seat supplement and failed on the West Island guide while its opening fallback was still visible. Requiring the actual guide map to attach resolved that case on a focused rerun. Civic, Finance and Owunara all passed after checking canvas attachment. Across runs 50 distinct original browser cases passed. This was split coverage, not a single clean run.

The additional [lift route](evidence/phase00/lift.jpg) passed in a standalone production preview on 4184. Walk W from 601, D to the lift, S into the cabin, F for Lobby, confirm Floor 6 becomes available and reload. The checked-in test uses 4174 and a shorter position polling interval. No claim of save persistence.

### Audit 01 · simulation checkpoint

Before the fix, all three unrendered jab trials lost both the report and the strike. Afterward, 30/60/120 FPS inputs with a 200 ms stall passed, including blocked hits, repeated poses and separate wallet fixtures. The duplicate-shot test checks that two draws cannot fire or recharge the queued shot. The final npm run check passed 282 tests with eight skips. The player build passed.

The eight focused Playwright cases in island-play, west-lift, west-passenger and west-direction passed on the initial timing changes. The final occupied-driver handoff adjustment came after those builds. A separate rebuilt player smoke test at 820×410 used Play Kalos, J, waited for the [jab](evidence/phase01/jab.jpg) to finish, pressed F and verified drive mode with no page errors. This used an empty parked sedan. Occupied takeover, full custody replay and the full post-change browser suite remain open.

### Audit 01 · occupied seat and custody replay

The occupied approach used to move Charles and check path obstruction in frame(). The fixed step now samples the path against the resolved chassis, latches interruption and commits the transfer once. The render pass consumes the sampled ground.

- npm run check passed 288 tests in 60 files. Eight optional cases skipped.
- WEST_CHROMIUM=/usr/bin/chromium node scripts/west-discovery.mjs timing /tmp/timing01 mounted the island, positioned Charles near a stopped driver, then triggered the gameplay interaction. At 30, 60 and 120 FPS with a 250 ms hitch, vehicle 132 changed hands once, the driver was released, there was one case and reset removed the vehicle. Each run took 425 ticks. See [trace](evidence/phase01/timing.json).
- The takeover mode checked 135 samples at 15 FPS, including continuity, one door cycle, driving and reset. The [contact sheet](evidence/phase01/handoff.jpg) samples frames 0, 25, 45, 55, 75 and 100.
- west-custody.test.ts covers blocked paths, movement, falls, surrender through reception at a staged station, and booking through release with and without bond. The fixture places the cruiser at the station and starts the officer in the vehicle. It does not exercise autonomous route finding or a full police chase.

The Phase 01 full two-worker browser pass took 17.5 minutes. 48 passed, 3 failed and the optional seat case skipped. The Estates service list, Free Drive startup and Kalagun 4174 switch passed after rebuilding and running playwright test --workers=1 --last-failed. Estates now requires iframe list attachment before counting. The other two reran unchanged. The initial run used bad6c71 builds, the new takeover fixture and rebuilt retries covered 1a8c34c.

## West Island compounds · 30 December 2026

See [survey tests and real renderer evidence](WEST_COMPOUNDS.md). Full E2E and physical-device benchmarks are outstanding.

## West Island rear-land infill · 30 December 2026

See [survey tests, GPS and real renderer evidence](WEST_INFILL.md).

## West Island basketball and tree planting

See [sports sites, canopy constraints and review procedure](WEST_INFILL.md#west-island-basketball-and-tree-planting).
