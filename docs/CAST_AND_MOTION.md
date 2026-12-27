# Cast and movement in Kalagun

## Eight directions and gait timing · 27 December 2026

West Island, Kalagun, the Kalagos controller and the two-lead yard use the shared Creator mixer. Look in `kalagun/cast/direction.ts` for local travel, step length, support and swing, chest lean and terrain adjustments. The actor faces local −Z. Transform actual XZ velocity by the inverse of the current root yaw. Positive local X means right. Physics owns translation. The visual root turns by the shortest angle.

The shared clock marks left contact at phase zero and right contact at 0.5. The private Stroll, Walk, Run and Backstep sample offsets are 0.173, 0.148, 0.325 and 0.16 of a stride. Walk holds three cycles. The public reverse action reads its own copy of the walk backwards, offset by half a stride. Kalagun passes the same blended cadence to its footstep clock so changing speed keeps sound and pose together.

Each mixer retains the current weights when a fade is interrupted. The time constants depend on the action. Walking and running share the advancing phase even while their blend weights change. Input reversal brakes the previous motion before building speed on the new heading. Terrain probes, world-space support anchors and a short recovery limit reduce skating. Skin changes retain the joint hierarchy. The directional layer releases for jumps, gestures, recovery, lifts and vehicle handoff.

If replacing a take, remeasure the number of cycles and the first left touchdown before updating the offsets. Test both leads and the public build without the private files.

[The integrated player](KALOS_PLAY.md) includes the KoK controller for movement and recovery, with no local asset installation required. Earlier checkout notes below document the source of the original 16 actions.

## Kalagun walking, jogging and sprinting · 24 December 2026

Outdoors, hold C with WASD to walk at 1.5 m/s. Use WASD alone to jog at 2.7 m/s or hold Shift to sprint at 5.3 m/s. Indoor and property limits still apply. Stroll is the walk, Walk is the jog and Run is the sprint. At 2.7 m/s a full jog stride takes 0.68 seconds. The optional private pack blends Jogging with Running Lean over three strides in the Walk slot. Keep private takes outside source control.

## Creator cast · Road 8

The 2026-12-22 build starts from `blizz-daniels/BB_and_still_B` at `104333dac5a8b79fd9bcfc900df8f99316908f9e`. The geometry subset and recipe data come from the local KoK Character Creator 1.5.0 at `ee08f18d943d71b017acb2b0f3ad8d9326e89a0e`. Its source blobs are `06e7cc41ae3afba304c1ac07a0aebf922447ff9d` for kala.js and `2920a7c0be4c8d8f946ac1fbc9ec38de091d3fd1` for motion.js. The same mesh builder now serves all districts, vehicle occupants, building staff and the Asset Library.

Charles uses the Onyx top and Bone trousers over the lean Charles preset. Reggie keeps the open overshirt, cargos and headphones. The detailed characters use the 22-joint rig in [cast/model.ts](../src/gameplay/kalagun/cast/model.ts). The shoulder solver follows the extra spine and clavicle transforms. Rapier moves the characters and the mixer samples in-place motion. Neighbours retain their original IDs, jobs, greetings and schedules. At distance the game reduces animation frequency and shadows, keeping the same character geometry.

### West Island motion audit · 26 December 2026

This pass uses the existing Creator bake from the owner's private checkout at `03c64bd977ecd3f9735ceb3ba48e50aa3a06e0a2`. Its Git blob is `63c4874d30b4eb9cfbb5abd6f045bfb3f7f5a8e8` (149,342 bytes). The source folder has 17 distinct motion-only FBX files. The highest index is 35. The running turns have equal file sizes but different contents. The jog combines two sources.

| Creator Mixamo source | Runtime action | Baked seconds | Frame intervals |
| --- | --- | ---: | ---: |
| 01 Idle | Idle | 8.333 | 100 |
| 02 Breathing Idle | Breathe | 9.933 | 120 |
| 03 Unarmed Walk | Stroll | 1.367 | 41 |
| 05 Jogging and 06 Running Lean | Walk | 2.04 | 71 |
| 07 Running Forward | Run | 0.59 | 18 |
| 15 Turn Left | TurnL | 0.46 | 14 |
| 16 Turn Right | TurnR | 0.46 | 14 |
| 19 Running Right Turn | BankR | 0.61 | 19 |
| 35 Running Left Mirrored | BankL | 0.61 | 19 |
| 23 Fast Stop | Stop | 0.64 | 20 |
| 24 Brace | Brace | 0.65 | 20 |
| 25 Running Jump | Jump | 0.68 | 21 |
| 26 Landing | Land | 0.52 | 16 |
| 27 Taking Punch | Flinch | 0.56 | 17 |
| 30 Stumble Backwards | Down | 1.10 | 33 |
| 32 Getting Up From Back | Rise | 1.72 | 52 |

The public clips listed under Motion sources remain available. The private library overrides matching actions and adds breathing. The ten procedural reactions in `cast/reactions.ts` only fill vacant actions. The game uses the same model recipes with either library.

The bake maps Hips, Spine, Spine1, Spine2, Neck and Head to pelvis, lowerSpine, spine, chest, neck and head. Each side follows in right then left order with upper leg, lower leg, foot, toe, clavicle, upper arm, forearm and hand. Frames contain three sway components and 22 local quaternions stored as signed little-endian 16-bit values scaled by 20,000. Rapier retains control of travel. The runtime skeleton has no individual eye or finger joints.

The shared library and per-actor mixers live in `kalagun/cast/performance.ts`. Inspect `stride.ts`, `FootfallClock.ts`, `ResidentMotion.ts` and `kalagun/crowd.ts` for movement, step timing and crowd updates. West Island orchestrates the player, residents, transport and entry in `kalos/explore/{island,streets,publicLife,boarding}.ts`.

Remaining gaps at intake include directional stops, reverse and sideways gaits, steps and slopes, door contact and seated driving, passenger boarding and exit, paired exchanges, phone and vendor work, and differentiated traffic reactions. Existing Sit and Reach poses approximate vehicle entry. Clip sampling alone cannot establish foot or hand contact.

### Build the private motion edition

Use Node 24 from the game root with an authorized sibling checkout. The old bake script is absent on this branch. Install the prepared file instead.

```sh
npm ci
node scripts/install-west-motion.mjs ../KoK-Character-Creator/private-assets/animations/performance.local.json
npm run check
npm run build:player
```

The installer checks the 22 joint names and order, required actions, timing, frame lengths and rotation norms. It refuses to replace a different file. Restart Vite after installation. The ignored `src/gameplay/kalagun/cast/performance.local.json` is embedded in local bundles. Keep these bundles and source assets private. For a public build, move the file outside the checkout before starting Vite and rebuild from clean output.

### Verify the motion edition

Use `EXPECT_KOK_PACK=1 npx vitest run tests/unit/west-motion.test.ts` for the private edition and set the flag to 0 in the clean checkout. Both configurations passed all 11 tests across west-motion, kalagun-creator and cast-coverage. The tests sampled Charles, Reggie and a resident, checking finite transforms, normalized rotations and a stationary gameplay root.

Use `node scripts/benchmark-west-motion.mjs` with Playwright Chromium or set WEST_CHROMIUM to its path. The scripted player stands at the hotel on Balanced with Busy streets at 640 × 360. Chromium 149 with software WebGL showed 16–18 residents in both runs. The harness advances 240 steps at 60 Hz, discards 48 warmup steps and times updates separately from frames that include a forced GPU readback.

| One run per configuration | Startup ms | Update median / p95 ms (184) | Render plus readback median / p95 ms (8) |
| --- | ---: | ---: | ---: |
| Public baseline at 84c6470 | 2266 | 10.4 / 17.2 | 553.9 / 736.3 |
| Private pack installed, before gameplay changes | 2830 | 7.0 / 13.7 | 372.2 / 480.1 |

These samples establish a starting point. Software rendering, small sample counts and host load limit comparisons. Measure again after the gameplay changes and on target hardware before drawing frame-rate conclusions.

### Reproduce the camera takes

Use a Playwright Chromium installation with WebGL 2. The review script starts a local development server, places the actors at the starting marks, sends keyboard events and captures JPEG frames and a JSON trace. Its camera overrides and clock are absent from the shipped player.

```sh
WIDTH=1280 FPS=24 node scripts/kalagun-takes.mjs test-results/road
IMPACT=1 WIDTH=1152 FPS=24 node scripts/kalagun-takes.mjs test-results/contact
```

### Check the cast

Use Q to switch between the leads. Visit Mommy Twins, Sodiq and Bisi, follow a pedestrian between the street and the far side of Road 8, then board the shuttle to see the driver. Check building staff and Free Drive passengers separately.

All runtime characters use the Creator’s 22-joint rig. In Studio the two lead exports add 30 finger joints for Hand articulation. NPC previews and exports have 22 joints. The gallery adapts public clips to the Creator shoulders and sway track. The motion importer keeps the original joint layout solely for conversion.

Run `node scripts/atlas-film.mjs test-results/atlas` to capture the route. The script checks every skinned actor at each simulation step and records IDs in log.json. The crowd regression test checks mesh identity across distance changes on all five graphics presets. It also rejects any instanced crowd geometry other than the projected circular shadows.

## Motion sources

The owner's Tyron repository is pinned at `14a5022f3a5d696a3d00d6ca0d390d1bdc6f8710`. See [per-file hashes, clip names and joint correspondence](tyron-motion.json) and the included [Quaternius licence](../public/Quaternius-Universal-Animation-Library-LICENSE.txt). The target started at `4a72e49` on `kala/kalagun-day-one`. The cast implementation is `2d9832a`. No donor character meshes ship in the player.

| Tyron GLB under public/assets/nexus-characters | Embedded clips | Kala actions |
| --- | --- | --- |
| martheous | idle, jog, sprint, airborne, ride, interact | Idle, Walk, Run, Jump, Sit, Reach |
| worker | walk, talk | Stroll, Talk |
| villager | walk | Carry |
| mechanic | idle | Fold |
| guard | walk, talk | Formal, Nod |

[The importer](../scripts/retarget-tyron.mjs) samples the original in-place clips at 30 Hz. It maps joints by function, turns the donor to face negative Z, compensates for the T-pose and folds extra spine and clavicle transforms into world rotations before rebuilding local rotations. Each source starts from a new neutral rig. The pelvis keeps its local sway. Stationary gestures plant the feet, running preserves the airborne interval, and the character motor supplies world travel and jump height. Samples are signed 16-bit values in a 132,917-byte offline pack. The [mixer](../src/gameplay/characters/locomotion.ts) restores unit quaternions and shares immutable tracks between independent actors.

The existing public action names Walk and Run match the jog and sprint footstep clocks at 0.78 and 0.59 seconds. The courier carries the box at normal pace and keeps their grip during sprint, jump and idle. [Two-link arm targeting](../src/gameplay/characters/grips.ts) adjusts the wrist positions after animation. The trolley follows the interpolated player heading. If Reggie has both the order and K17, the parcel rides on the trolley. Sit takes priority on board. The Studio lead exports include 30 finger joints and a separate Hand articulation preview. Exported files contain the animation and skin. Physics, object placement, grip corrections and camera framing run in the game.

## Reproduction

From the target repository with dependencies and Playwright Chromium installed, use Node 24. The checked-in data also works without access to Tyron. Run the first command only when regenerating the motion pack.

```sh
npm run import:motion -- ../tyron_myths_and_mythologies
npm run check
npm run test:e2e
npm run dev -- --host 127.0.0.1 --port 5186
```

In a second terminal, capture the studio render, exports and 288 frames of movement.

```sh
node scripts/review-cast.mjs test-results/cast --export --film
ffmpeg -framerate 24 -i test-results/cast/frame%03d.jpg -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart test-results/cast/motion.mp4
```

For gameplay, run the extracted player's `node play.mjs` on the default local port, then run these commands from source. The replay uses a fresh browser profile and ordinary menu, keyboard and pointer input.

```sh
WIDTH=1152 node scripts/play-day.mjs test-results/shuttle
WIDTH=1024 node scripts/play-day.mjs test-results/on-foot --on-foot
WIDTH=960 node scripts/play-day.mjs test-results/reggie-first --on-foot --reverse
```

[Test results and playthroughs](TESTING_REPORT.md#tyron-character-pass)

## Visual checks

The studio is a controlled view of the game models. The street camera records actual gameplay. Use the export check to verify the joints and clips after loading each generated GLB. Facial lip sync and terrain-aware foot planting remain outside this pass.
