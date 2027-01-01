# Parkour and traversal · 29 December 2026

## Direction rule

Keep Charles and Reggie upright at walking speed. For a forward command, the approach, crossing and recovery should all travel forward. Keep playback moving through the source in order, face along the collision route and match the exit to the next stride. A pause to catch a ledge is allowed. Never reverse the clip or move a close player backward to manufacture a run-up. If a new obstruction makes the landing unsafe, the existing collision recovery can still return the player to safety.

The local motion table now selects 29 roles. The previous 23 stay in place. The bake checks the six new takes for forward travel in the fitted coordinate system. Distance comes from traversal physics. Left/right mirroring changes the supporting side without reversing time. The hand solver targets the detected edge. Leg targets and roll support use the Creator fit and the skinned model. The high-speed foot check accounts for a trailing heel just above a ledge. The original low-speed walk calibration, model dimensions, character IDs and saves stay intact.

| Action | Source in the private table | Review obstacle |
| --- | --- | --- |
| Step over | 354 RunningLeap | 0.54 m high, 0.47 m deep |
| Speed vault | 355 BoxPass into 354 | 0.98 m high, 0.32 m deep |
| Fence climb | 356 WallDrive into 354 | 1.58 m high, 0.19 m deep |
| Mantle | 356 WallDrive into 354 | 1.78 m high, 4.2 m deep |
| Slide | 357 FeetFirst | 1.16 m of headroom |
| Landing roll | 358 ForwardRoll for Charles, 359 RollToRun for Reggie | 1.78 m drop |

The vault exits the box take by frame 32 before its turn. Charles uses his right hand and Reggie his left. A fence crossing clears the far side while a mantle ends on top. Both use a two-handed catch. The roll follows an eligible running landing automatically. The slide requires a clear exit. For manual trials, approach the west service bay at the Grand Hotel head-on and tap jump within roughly one metre of the step, box or platform.

## Reproduce the review

Use the matching private v2 and Mixamo tables in src/gameplay/kalagun/cast. The v2 fallback alone does not enable the new takes. The supplement is 243613 bytes. Its SHA-256 and the selection digest are in motion/mixamo.sha256. Rebuilding with the same fitted private sources produced identical bytes. Source FBXs remain outside the repo.

Run from the game root with dependencies installed and a Playwright Chromium browser or WEST_CHROMIUM pointing to a local executable.

```sh
node scripts/capture-west-action.mjs stride-charles-traversal ../pk-charles
node scripts/capture-west-action.mjs stride-reggie-traversal ../pk-reggie
node scripts/check-parkour.mjs ../pk-charles ../pk-reggie
```

The capture drives the West Island controller at 60 Hz on a temporary course. It swaps Reggie into the same route in memory, then resets the start for each trial. The normal West Island player still starts as Charles. The film replays the captured poses at normal speed with a tracking camera, a separate training court and matching box dimensions. Charles starts at 0 seconds and Reggie at 15.7 seconds.

## Results and limits

All 12 trials completed and returned to running. The direction check covers 938 ticks per lead. On this course the root never reversed along the route, the active heading stayed aligned and action time advanced. The unit suite also exercises a vault starting 38 cm from a barrier facing four directions, blocked landings and three real hotel obstacles.

A vertex check against the test boxes measured these maximum overlaps in centimetres, including the approach and recovery. Measurements are rounded to the nearest millimetre.

| Lead | Step | Vault | Fence | Mantle | Slide | Drop and roll |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Charles | 0 | 1.1 | 1.5 | 2.8 | 0 | 3.0 |
| Reggie | 0 | 2.1 | 1.6 | 2.9 | 0 | 3.0 |

The remaining overlaps include hands near the lip and shoes on the surface. Hands can lift from a high edge during release. The camera view and measurements cover default outfits and straight approaches. Oblique approaches, moving obstacles, other outfits, real mobile hardware and the 4 GB Windows target need separate review. No level, menu, save schema or Creator preset changes are required for this pass.

## West Island exits and injury recovery · 1 January 2027

Jump toward a clear obstacle to select the crossing by measured height. Steps start at 0.35 m, vaults at 0.68 m, and climbs above 1.23 m through 2.38 m. Obstacle tags no longer choose the move. Support still needs to be walkable. Closed glass, insufficient headroom, moving hazards and blocked paths can prevent a crossing.

For drops over 1.1 m, the player must request the crossing. A downward probe checks for support within 200 m. The vault ends in air at takeoff elevation and the normal character motor handles gravity, landing speed and the resulting impact. An open window with 1.75 m clearance uses less lift under the header.

Pedestrian bumps and contact with a parked car allow brief recoil. A moving car needs at least 3 m/s approach into the player and 3.55 impact strength for lasting injury. Fall strength starts recovery at 2.75 (8.2 m/s on level ground). After a knockdown the timer starts on rising. Injured travel is capped at 0.62 m/s with a gradual release near the end of 4.8 seconds. Vehicle condition and save formats are unchanged.
