# Cast and movement in Kalagun

## 30 December 2026 · [Phase 8 · Animation integration](PHASE8.md)

The same source digest and movement roles remain active for Charles and Reggie. Motion tracks are shared on demand. The separate review viewer can audition complete fitted takes and their closest tested exits. See the Phase 8 list for details.

## 30 December 2026 · [West Island routines](ROUTINES.md)

West Island offers both leads. Choose Play Kalos for Charles or Explore as Reggie in the paused Capital drives menu. The handset, steering, passenger, market and punch poses use the live Creator skeletons.

## Breakaway and hitstop · 30 December 2026

No change to GLB binaries, role IDs or bind poses. The two actors share the beginning of the breakaway. The patrol continues independently past the lead's return to locomotion. A contacted punch advances at 13 percent speed for 33 to 58 ms. A guard has a 17 ms beat. The time outside contact stays on the original clock. See [Breakaway and impact](IMPACT.md).

## Phase 6 · Police interactions · 29 December 2026

Phase 6 uses existing sources and procedural contact constraints on both Creator rigs. The three-second struggle does not resample recovery. The complete get-up plays on success. Wrist bands track actual joints through the booking fade and are disposed on transfer or reset. See [Police motion](POLICE_MOTION.md) for source IDs and test commands.

## Phase 5 · Weapons and equipment · 29 December 2026

Roles 376 through 389 cover sidearm motion, long weapon strafes and retreat, low steps, aim, discharge and service. There are 113 active body roles, 30 layers and 12 cabin roles. The base GLB binary and all previous 40 supplement roles are unchanged. [Equipment motion](EQUIPMENT_MOTION.md) records the selection, contact solve and test route.

## Dining on West Island · 29 December 2026

The two new selections bring the active count to 141 roles. K667 supplies the seated entry and sip. K668 supplies the standing cafe drink. Each lead carries a mouth attachment calculated from the head mesh. Hand and spoon bites, the wipe, grip placement and chair clearance are authored in [Dining](DINING.md).

## Punch weight and contact · 29 December 2026

Both leads use the same nine fighting takes and source clocks as 6c52233. Added planted steps, hip and rib rotation, heel pivots, torso-relative cover, knuckle alignment and recovery. No rebake, rig or wardrobe change was needed.

## Unarmed combat · 29 December 2026

The local build now exposes 97 body, 30 action and 12 cabin roles. The base GLB table and all 29 preceding supplemental takes match db10f6e. See [West Island unarmed combat](UNARMED.md) for the nine new fitted sources, contact keys and controlled review. The existing wardrobe and skeleton are unchanged.

## Restored parkour · 29 December 2026

Use the original BoxPass, WallDrive and RunningLeap sequences and the earlier slide and roll takes at 1×. Roles 360–364 have been removed from the active supplement. Preserve the forward torso lean and knee response for both lead runs. [The timing notes](SOURCE_TIMING.md) describe the active parkour intervals.

## Running and complete landings · 29 December 2026

Mixamo roles 360–364 add a paired lift, running landing, climb-to-stand, fall and stationary landing. Keep the knee free to flex on landing and extend on toe-off. The matched lift replaces the forward use of BoxPass because that performer turns back and drops into cover. See [running and recovery](FULL_MOTION.md).

## Running and source timing · 29 December 2026

Each action advances by elapsed time, including during a crossfade. The base GLB duration index is independent of packed sample density. Blend the runner’s hip height through stance and flight, preserving natural knee flex and the Creator fit. See [timing, measurements and replay](SOURCE_TIMING.md).

## Parkour and traversal · 29 December 2026

Private takes 354–359 drive six obstacle actions. Preserve the per-lead Creator fit and the upright walking start. A forward move must face along the route through takeoff and release. Keep the animation clock advancing during the crossing. See [the course and checks](PARKOUR.md).

## Upright walk · 29 December 2026

The walking controller reads the fitted foot spacing and ankle height from the generated skeleton. See [Creator comparison and first-step measurements](UPRIGHT_WALK.md).

**Current build** · See [GLB source and setup](KALA_MOTION.md) and [vehicle timing](SEAT_MOTION.md). The earlier development notes below record previous releases.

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

### Active motion source

See the [GLB build guide](KALA_MOTION.md) and [role mapping](../motion/roles.csv). Earlier timing numbers describe archived releases.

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

The [source pin](../motion/source.json) and [role mapping](../motion/roles.csv) replace the former per-character converters.

## Visual checks

The studio is a controlled view of the game models. The street camera records actual gameplay. Use the export check to verify the joints and clips after loading each generated GLB. Facial lip sync and terrain-aware foot planting remain outside this pass.
