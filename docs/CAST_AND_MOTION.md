# Cast and movement in Kalagun

## Kalagun walking, jogging and sprinting · 24 December 2026

Outdoors, hold C with WASD to walk at 1.5 m/s. Use WASD alone to jog at 2.7 m/s or hold Shift to sprint at 5.3 m/s. Indoor and property limits still apply. Stroll is the walk, Walk is the jog and Run is the sprint. At 2.7 m/s a full jog stride takes 0.68 seconds. The optional private pack blends Jogging with Running Lean over three strides in the Walk slot. Keep private takes outside source control.

## Creator cast · Road 8

The 2026-12-22 build starts from `blizz-daniels/BB_and_still_B` at `104333dac5a8b79fd9bcfc900df8f99316908f9e`. The geometry subset and recipe data come from the local KoK Character Creator 1.5.0 at `ee08f18d943d71b017acb2b0f3ad8d9326e89a0e`. Its source blobs are `06e7cc41ae3afba304c1ac07a0aebf922447ff9d` for kala.js and `2920a7c0be4c8d8f946ac1fbc9ec38de091d3fd1` for motion.js. The same mesh builder now serves all districts, vehicle occupants, building staff and the Asset Library.

Charles uses the Onyx top and Bone trousers over the lean Charles preset. Reggie keeps the open overshirt, cargos and headphones. The detailed characters use the 22-joint rig in [cast/model.ts](../src/gameplay/kalagun/cast/model.ts). The shoulder solver follows the extra spine and clavicle transforms. Rapier moves the characters and the mixer samples in-place motion. Neighbours retain their original IDs, jobs, greetings and schedules. At distance the game reduces animation frequency and shadows, keeping the same character geometry.

### Build the private motion edition

The public game runs with the existing adapted Tyron clips and authored reaction poses. To reproduce the private playtest, extract the owner's KoK_Mixamo_35 archive outside the game repository and point the importer at its numbered FBX files and the Creator motion.js. Use a Node version supported by package.json.

```sh
npm ci
node scripts/bake-kalagun-cast.mjs ../KoK_Mixamo_35 ../KoK-Character-Creator/motion.js
npm run check
npm run build:player
```

The importer crops and retargets 16 takes. These cover two idles, walking, jogging, running, two pivots, two running turns, braking, bracing, jumping, landing, flinching, falling backwards and getting up. It writes the ignored performance.local.json in the cast directory. Restart Vite after changing that file. Keep the private bake and source files out of public commits. The resulting local player includes the performance in its code bundle.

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
