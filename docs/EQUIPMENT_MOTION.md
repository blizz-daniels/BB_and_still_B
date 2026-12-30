# Phase 5 · Weapons and equipment

## West Island follow-up

The [Street Bat and Training Baton](WEAPON_MELEE.md) have their own full-body motion and impact tests. Keep weapon strikes separate from firearm aim and reload work.

## Route and acceptance

Keep the existing movement, restored traversal, fighting and early dining work from e699945. The owner’s animation roadmap puts weapons in Phase 5. Dining is an early part of Phase 7. The next phase is police interactions. The older dining branch name is historical.

Choose Play Kalos. From a safe open area, face an empty part of the street. Press 5, hold Z, toggle B, tap J and press N. Release Z and change to 4 while moving sideways. Stow with X. Repeat the crouched strafe with 5, C, A and D. Use V to cycle. On touch, open Actions. The ten slots keep their existing IDs, range, costs and cooldowns. Pulse Knuckles also have the recharge control. No new unlock, save field or online service is required.

Pass criteria include palm contact on both rigs, a clear sight at neutral and pitched aim, one discharge per simulation event, the correct energy cost and recovery, and no free energy from cancelling service. Check both views and return to ordinary locomotion. The mounted test uses the live West Island scene. Reggie is selected in the test harness, while the normal player starts with Charles.

## Motion replacement record

| ID | Source | Use |
| --- | --- | --- |
| 376 | K207 | Spark Pistol idle |
| 377 | K210 | Sidearm forward walk |
| 378, 379 | K212, K211 | Sidearm walk and run backward |
| 380, 381 | K213, K214 | Left and right pistol strafes |
| 382, 383, 384 | K169, K170, K168 | Faster long weapon strafes and retreat |
| 385, 386 | K188, K187 | Low left and right movement |
| 387 | K193 | Aim under the long weapon grip solve |
| 388 | K361 | Upper body impulse after a discharge |
| 389 | K356 | Support hand release and return during a recharge |

The 14 additions were selected from the previous private search. The full installed Mixamo history, original filenames, game role IDs, source rates and loop boundaries are in motion/replacement-record.csv in the private archive. The catalogue has 668 candidate fingerprints. There are 54 installed Mixamo roles and 155 total active roles including the retained GLB data. These counts describe different things. Approval of 500 usable motions remains a Phase 8 goal.

The new takes advance one source second per game second. The K356 capture is 3.3 seconds long. The existing 0.83 second recharge uses the section starting at interval 20 and ending just before interval 45. K361 runs on the shot clock and can restart on a new discharge. The upper layers leave the leg timing under movement control. Blends, draw, stow, brace and cell extraction use authored offsets and contact constraints.

## Fit

The rig reads each palm mesh in the Creator bind pose, transforms its centre into wrist-local coordinates and solves for that point. The wrist is no longer treated as the grip centre. Palm placement does not resize the bones. The right hand closes before the device lifts, the left meets the foregrip or supports the sidearm and the order reverses on stow. The support hand follows the cell as it moves. Changing slot or entering an unavailable state cancels the recharge. The on-screen flash follows the visible muzzle. Projectile simulation can read the previous evaluated shoulder and still fires without a render call.

The third-person stock uses head clearance and shoulder height, with a small torso turn. The first-person grip uses the camera eye and look direction, including the eye offset when pitching. The camera still shows the live arm mesh. The carbine optic is aligned at full aim. Recoil, drawing and servicing deliberately move it away from centre.

## Checks

Install both matching private tables and run these from the project root. WEST_CHROMIUM can point to an installed Chromium.

```sh
npm run typecheck
npm test -- --maxWorkers=3 --testTimeout=30000
npm run test:e2e -- --workers=1 tests/browser/west-combat.spec.ts
node scripts/capture-equipment.mjs ../gearQA
node scripts/capture-west-action.mjs stride-charles-equipment ../gearGame-charles
node scripts/capture-west-action.mjs stride-reggie-equipment ../gearGame-reggie
node scripts/check-equipment.mjs ../gearGame
```

The isolated drills use the game animation controller with a clear practice range. They cover all ten slots on both characters, including aim, movement, charge, firing and stow for the ranged items. The three melee items are checked for carrying and grip. The mounted sequence covers the carbine, a crouched strafe, the pistol and holstering. Each mounted trace includes the shot energy, camera, palm and sight errors. The playback reel uses the game rigs and controller in a separate practice scene. Raw in-game frames are stored in the two gearGame directories.

## Review limits

The character mesh has a fixed hand shape. Palm and socket contact tests cannot prove finger curl or clearance of every vertex in every outfit. Drawing and holstering animate the currently selected device. There is no persistent inventory of every holstered model on the body. Camera occlusion, unusual body shapes, long sessions, physical touch hardware and the Windows 4 GB target still need broader coverage.
