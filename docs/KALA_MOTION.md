# Kings of Kala motion library

**Player build • 28 December 2026**

Choose **Play Kalos** on the rooftop menu. At the red sedan by Kalos Grand, tap **Enter** or press **F**. Let Charles sit and close the door. Keep the car stopped to try **Pick up**, **Rear pickup** and **Exit**. Use C and W to walk, W to jog and Shift and W to sprint. For a saved game, use an empty slot to avoid changing an existing checkpoint.

## Source and build

The [private Character Creator snapshot](https://github.com/blizz-daniels/KoK-Character-Creator/tree/777e8dfbd5b106e8a8579cfae5fae6a6edbccb96/private-assets/animations/motion-matching-v1) holds all 330 extracted GLBs and the source index. The asset branch is `assets/kala-motion-glb-v2`. Keep it separate from the editor application. The [pin](../motion/source.json) identifies the precise commit, complete tree and expected uncompressed table. The private index records the original filename, byte count, SHA-256 and Git blob ID of every clip.

Use Node 24 with Git read access to Character Creator. Run these commands from the game checkout.

```sh
npm ci
npm run import:motion
npm run check
npm run build:player
```

The offline alternative is `npm run import:motion -- /path/to/Motion-Kit/GLB`. Keep `index.json` beside the GLB directory. The importer checks the index digest and every GLB, fits the 85 roles and verifies the compiled table. Local development and tests reuse the checked table. They can fetch the pinned source through Git if the table is missing or invalid.

## Hosted builds

The Vercel project uses a private Blob store for the 561,873-byte runtime table. The server-side prebuild reads `motion/<asset commit>/kala-glb-v2.bin`, checks the index and table digests, then supplies the same local input to Vite. The player embeds the retargeted samples and runs offline. Neither the raw GLBs nor a private repository credential goes to the client. Like any web game, the browser receives the compiled animation data.

For a future revision, import the private library, review the new role map and update the pin. Put the verified binary in the project's private store under the new asset commit before deploying. Keep the previous revision available for rollback. The build stops on any missing or mismatched table. Keep the source files and server credentials outside this repository.

## What plays

The [role table](../motion/roles.csv) traces 85 runtime roles to 79 distinct GLBs. One source can drive several related roles. The remaining 251 GLBs are available in the private catalog for future gameplay. Different body proportions, handedness, steering, grounding and contact constraints affect the final pose.

| Library | Roles | How the game uses it |
| --- | ---: | --- |
| Body | 43 | Locomotion for Charles, Reggie and residents, changes of direction, gestures, carrying, jumps and impact recovery |
| Action layers | 30 | Reaching, driver exchange, surrender, calls, social gestures, steering, combat, evasions and traversal |
| Vehicle | 12 | Five sequential clips per side and separate seated driver and passenger poses |

The retargeter maps GLB rest axes to the 22-joint Creator rig and preserves source timing for cabin motion. The smaller skeleton combines extra spine and clavicle rotations. The studio adds 30 finger channels for articulated exports. Rapier owns world movement. Contact constraints keep wrists on handles, equipment and steering wheels and guide the feet across sills. Some actions such as kicking, rolling and restraining still need procedural positioning for the specific target. The original gameplay animation packs, loaders and optional seat mode are gone. Missing or corrupt data causes an import error.

See [vehicle timings](SEAT_MOTION.md) for both sides. Run `npm run test:e2e -- --workers=1` for the browser suite. The Play Kalos test observes the actual six driver clips at runtime and boards and releases both passengers. Camera-relative controls use the lead's aligned, one-cycle GLB loops during pose search. Physics determines when transitions complete and whether there is room for someone to exit.
