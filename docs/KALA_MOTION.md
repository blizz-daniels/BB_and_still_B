# Kings of Kala motion library

**Review branch • 29 December 2026**

[Playtest route, motion changes and prioritized animation requests](ANIMATION_REVIEW.md)

Choose **Play Kalos** on the rooftop menu. At the red sedan by Kalos Grand, tap **Enter** or press **F**. Let Charles sit and close the door. Keep the car stopped to try **Pick up**, **Rear pickup** and **Exit**. Use Alt and W to walk, W to jog and Shift and W to sprint. For a saved game, use an empty slot to avoid changing an existing checkpoint.

## Source and build

The [private Character Creator snapshot](https://github.com/blizz-daniels/KoK-Character-Creator/tree/777e8dfbd5b106e8a8579cfae5fae6a6edbccb96/private-assets/animations/motion-matching-v1) holds all 330 extracted GLBs and the source index. The asset branch is `assets/kala-motion-glb-v2`. Keep it separate from the editor application. The [pin](../motion/source.json) identifies the precise commit, complete tree and expected uncompressed table. The private index records the original filename, byte count, SHA-256 and Git blob ID of every clip.

Use Node 24 with Git read access to Character Creator. Run these commands from the game checkout.

```sh
npm ci
npm run import:motion
npm run check
npm run build:player
```

The offline alternative is `npm run import:motion -- /path/to/Motion-Kit/GLB`. Keep `index.json` beside the GLB directory. The importer checks the index digest and every GLB, fits the 121 roles and verifies the compiled table. Local development and tests reuse the checked table. They can fetch the pinned source through Git if the table is missing or invalid.

## Hosted builds

The Vercel project uses a private Blob store for the 867,237-byte runtime table. The server-side prebuild reads `motion/<asset commit>/<table SHA-256>.bin`, checks the index and table digests, then supplies the same local input to Vite. The player embeds the retargeted samples and runs offline. Neither the raw GLBs nor a private repository credential goes to the client. Like any web game, the browser receives the compiled animation data.

For a future revision, import the private library, review the new role map and update the pin. Put the verified binary in the project's private store at the corresponding content-addressed path before deploying. Keep the previous revision available for rollback. The build stops on any missing or mismatched table. Keep the source files and server credentials outside this repository.

## What plays

The [role table](../motion/roles.csv) traces 121 runtime roles to 102 distinct GLBs. One source can drive several related roles. The remaining 228 GLBs are available in the private catalog for future gameplay. Different body proportions, handedness, steering, grounding and contact constraints affect the final pose.

| Library | Roles | How the game uses it |
| --- | ---: | --- |
| Body | 79 | Locomotion for Charles, Reggie and residents, changes of direction, gestures, weapon movement, fighting, climbing, carrying, jumps and impact recovery |
| Action layers | 30 | Reaching, driver exchange, calls, social gestures, steering, combat, evasions and traversal |
| Vehicle | 12 | Five sequential clips per side and separate seated driver and passenger poses |

The retargeter maps GLB rest axes to the 22-joint Creator rig and preserves source timing for cabin motion. The smaller skeleton combines extra spine and clavicle rotations. The studio adds 30 finger channels for articulated exports. Rapier owns world movement. Contact constraints keep wrists on handles, equipment and steering wheels and guide the feet across sills. Weapon grips and kicks use procedural contact correction. The game no longer animates an arrest or simulates loose limb physics. The original gameplay animation packs, loaders and optional seat mode are gone. Missing or corrupt data causes an import error.

See [vehicle timings](SEAT_MOTION.md) for both sides. Run `npm run test:e2e -- --workers=1` for the browser suite. The Play Kalos test observes the actual six driver clips at runtime and boards and releases both passengers. Camera-relative controls use the lead's aligned, one-cycle GLB loops during pose search. Physics determines when transitions complete and whether there is room for someone to exit.

## West Island playtest

Select **Play Kalos** and start on foot at Kalos Grand. The touch menu uses **Actions** for combat, **Explore** to return and the camera button at the top to change view. On desktop, drag to look or double-click the canvas to capture the mouse. Escape releases capture. In capture mode the left button attacks and the right button aims or guards.

| Controls | Test |
| --- | --- |
| B | Switch between the full character and the eye-level view. The same skeleton drives the visible arms. Driving, knockdowns and traversal use the external camera. |
| 1–0, V, X | Equip directly, cycle or stow. Try 5 for the Photon Carbine. |
| C, Z, J, N | Crouch, aim, fire and recharge. Check both hands while moving sideways. Press I for a close strike. |
| J, K, L, U, I, H, Q | With empty hands, chain light attacks, charge a heavy strike, tap to counter or hold to guard, kick, push, grapple or dodge. |
| Space | Face the hotel from the car park. Just left of the main doors, approach the wooden bench, low wall and raised platform. Jump once at each obstacle. Try walking into the obstacle and stopping before jumping. |
| Y | Surrender when an officer is close. Voluntary surrender and completed traffic stops retain their booking path. |
| J, □ or X during the pin | Tap to escape, or select the hold option. Only a failed on-foot contest reaches restraint and BUSTED. |

A normal jump uses the launch and glide. A deeper drop changes the airborne pose with measured descent. Landing speed and surface slope control the reaction. A directional knockdown holds its last pose until the recovery capsule is clear. Light blows can stagger or be blocked. Clean combinations and strong impacts can put the target down. Older save files can still reclaim an existing station bond. New arrests deduct up to ₦315 once.

The library contains a crouch, armed walking and running, directional shooting stances, stock strikes, punches, climb sequences, rolls, impacts and recoveries. The first-person camera, device-specific grips, energy recharge, kick and obstacle paths are adaptations. There is no dedicated first-person arms set, device-specific reload, standalone kick or dedicated running speed vault in the supplied catalog.
