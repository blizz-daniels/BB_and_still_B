# Cast and movement in Kalagun

## Creator cast · Road 8

The 2026-12-22 build starts from `blizz-daniels/BB_and_still_B` at `104333dac5a8b79fd9bcfc900df8f99316908f9e`. The geometry subset and recipe data come from the local KoK Character Creator 1.5.0 at `ee08f18d943d71b017acb2b0f3ad8d9326e89a0e`. Its source blobs are `06e7cc41ae3afba304c1ac07a0aebf922447ff9d` for kala.js and `2920a7c0be4c8d8f946ac1fbc9ec38de091d3fd1` for motion.js. The earlier cast notes below describe the retained gallery, district and mission rigs.

Charles uses the Onyx top and Bone trousers over the lean Charles preset. Reggie keeps the open overshirt, cargos and headphones. The detailed characters use the 22-joint rig in [cast/model.ts](../src/gameplay/kalagun/cast/model.ts). The shoulder solver follows the extra spine and clavicle transforms. Rapier moves the characters and the mixer samples in-place motion. Near neighbours retain their original IDs, jobs, greetings and schedules. The more distant crowd stays instanced.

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

### Earlier Tyron pass

Charles and Reggie keep their faces, wardrobe options and saves. Their clothes now use the same construction method as the street cast. The two friends, the three traders, eight pedestrians and the Road 8 driver share a set of 12 movements from Tyron. The same character builders also serve the Market Quarter and the studio.

![Charles, Reggie, Mommy Twins, Sodiq and Bisi in the development lighting rig](evidence/cast/studio.jpg)

## How to see it in play

Start a day in New Haven with seed 1073. Switch with Q. Use T at Mommy Twins' counter, collect the sealed order and take it to Bisi. Travel on the shuttle to see the seated pose survive an exit and Continue. Switch to Reggie, visit Sodiq and collect K17. Pull the trolley back through the compound gate. Return both friends to the flat for supper and advance to the second line to see who speaks and who listens.

[Shop](evidence/cast/mommy.jpg) · [Dispatch](evidence/cast/bisi.jpg) · [Workshop](evidence/cast/sodiq.jpg) · [Trolley](evidence/cast/trolley.jpg) · [Supper](evidence/cast/supper.jpg)

The [character builder](../src/gameplay/characters/tailoring.ts) adapts the lofted sections, overlapping garment panels, piping, smooth torso weights and role palettes of Tyron's `tools/build-nexus-characters.mjs`. It generates fresh geometry in the Kala rest pose. The leads have separate accessory meshes and can change outfits. Each citizen has one skinned body with vertex colours and one material. The ground contact disc is a separate scene object.

| Character | Visual cues | Rig | Triangles in exported outfit |
| --- | --- | ---: | ---: |
| Charles | Raised twists, short beard, coral diamond print, watch | 47 | 25,260 |
| Reggie | Tapered crop, rectangular frames, khaki overshirt over a green tee | 47 | 19,106 |
| Mommy Twins | Gold headwrap, earrings, coral blouse and green shop apron | 17 | 3,312 |
| Sodiq | Work cap, beard, reinforced blue bib and boots | 17 | 3,020 |
| Bisi | Long twists, gold piping and dispatch badge | 17 | 3,362 |
| Road 8 driver | Cap, yellow shirt, contrast straps | 17 | 3,090 |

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

The existing public action names Walk and Run match the jog and sprint footstep clocks at 0.78 and 0.59 seconds. The courier carries the box at normal pace and keeps their grip during sprint, jump and idle. [Two-link arm targeting](../src/gameplay/characters/grips.ts) adjusts the wrist positions after animation. The trolley follows the interpolated player heading. If Reggie has both the order and K17, the parcel rides on the trolley. Sit takes priority on board. The leads retain 30 finger joints and a separate Hand articulation preview. Exported files contain the animation and skin. Physics, object placement, grip corrections and camera framing run in the game.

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

The [first pass](evidence/cast/first-pass.jpg) showed the lifted knee coming through the apron and the mechanic's forearms meeting at the wrong angle. Shortening the concealed upper leg, reweighting the hem and isolating the bind pose for each donor fixed these cases in the [second walk review](evidence/cast/motion.jpg). The original carrying stance leaned back under a heavy load. A 0.26 radian upper-body correction suits the sealed order. The shopkeeper now faces the entrance, and conversation framing leaves space for the dialogue panel.

The studio is a controlled view of the game models. Street shots come from actual gameplay. Facial lip sync, individual finger contact and terrain-aware foot placement remain outside this pass. The Windows 4 GB performance check remains open.
