# Running, descent and standing recovery · 29 December 2026

> Historical review of 7519180. The running changes remain active. The director reverted the traversal and landing changes to [the earlier set](SOURCE_TIMING.md).

This checkpoint follows 63326d1. Its traversal choices supersede the clipped routes in SOURCE_TIMING.md. Continue to use the original motion timestamps for both incoming and outgoing takes, with no action speed multiplier.

## Running

Charles and Reggie keep their separate run takes and share the sprint. The previous spine correction pulled both characters upright on every stride. Forward running now keeps the capture's torso rotation, shoulder drive, lateral hip movement and more of the swinging leg. The support solver still fits the shoes to each Creator rig and the surface. The hip lowers under load and rises into flight. Keep the upright walking start separate from the running response.

The numbers below are medians in degrees on the West Island flat test. Lean measures the head-to-pelvis line relative to vertical in the forward plane. Support flexion samples the knee during the loaded portion of stance. These measurements describe the character rigs.

| Lead | Gait | Previous lean | Current lean | Current support flexion |
| --- | --- | ---: | ---: | ---: |
| Charles | Jog | 9.4 | 18.4 | 30.0 |
| Charles | Run | 15.0 | 31.0 | 30.8 |
| Charles | Sprint | 16.8 | 33.4 | 33.5 |
| Reggie | Jog | 9.3 | 18.4 | 29.4 |
| Reggie | Run | 12.9 | 17.9 | 31.3 |
| Reggie | Sprint | 16.7 | 33.3 | 33.4 |

Compare weight acceptance, toe-off and flight separately. Use the director's sketch for the silhouette. Reference material includes [sprinter film sequences](https://simplifaster.com/articles/altis-kinogram-method/), [dynamic run cycles](https://www.animationmentor.com/blog/animating-dynamic-run-cycles/) and [the passing pose](https://rustyanimator.com/run-cycle/). The video uses the game characters and their recorded poses only.

## Installed takes

The search covered the existing index of 928 fitted Mixamo takes. It included falling, landings, jumps, climb finishes, kneeling, cover and crouch transitions. The five new entries bring the supplement to 34 roles. The complete player has 93 body, 30 layer and 12 cabin roles. Twenty roles in the base set have a replacement. Keep the supplement, its selection and the two checksums together.

| ID | Role | Complete source | Seconds |
| --- | --- | --- | ---: |
| 360 | VaultLift | Standing Jump Running | 1.067 |
| 361 | RunLanding | Standing Jump Running Landing | 1.367 |
| 362 | TopOut | Crouch to Standing Idle | 1.000 |
| 363 | FreeFall | Falling Idle | 0.700 |
| 364 | StandLanding | Standing Land to Standing Idle | 1.100 |

The original box take turns back toward the obstacle and ends in cover. It remains in the table for that purpose. Forward vaults now use the matched running lift and landing with a hand brace fitted to the obstacle. The low step uses all 42 source intervals of RunningLeap. The 54-interval wall climb ends in a tuck. Its last six intervals overlap the incoming descent or rise. A deep ledge uses TopOut to stand on the surface. The earlier slide and roll selections remain intact.

At a thin fence or vault, the input at the start of descent selects the running or stationary landing. The motor takes control after compression at frame 16. The pose continues through the recovery while the motor handles collisions. Changing input can fade the action early. Walking or running off a ledge cues FreeFall and the reach for contact from the estimated time to ground. Actual impact and available space govern the roll. A normal upward jump retains its own take.

The source rotations and time spans are the basis of the motion. Rig conversion, mirrored sides, overlap, world translation, hand placement, obstacle clearance and ground contact change the displayed pose. The game never has to hold a final tuck while it moves the character down.

## Playback and checks

The review film is a 30 fps rendering of 60 Hz game traces on a separate courtyard. Charles begins at 0 seconds and Reggie at 34.2 seconds. Both perform a jog, run, sprint, low step, vault, fence-to-run, climb-to-stand, slide, drop-to-roll and fence-to-stand. The West Island player starts as Charles. The harness swaps in Reggie and creates the test geometry. Neither feature is a player menu option.

With the matching private tables and a Chromium executable available, run the following from the checkout. Set WEST_CHROMIUM when using an external executable.

```sh
for id in charles reggie; do
  node scripts/capture-west-action.mjs stride-$id-study-pace ../stride-$id
  node scripts/capture-west-action.mjs stride-$id-traversal ../finish-$id
  node scripts/capture-west-action.mjs stride-$id-stop-traversal ../stopping-$id
done
node scripts/check-parkour.mjs ../finish-charles ../finish-reggie
node scripts/check-parkour.mjs --stop ../stopping-charles ../stopping-reggie
node scripts/check-source-playback.mjs ../stride-charles ../stride-reggie ../finish-charles ../finish-reggie
```

All 18 straight-ahead trials finished without reverse travel. The six released-input trials ended in idle. The tests sample the climb exit, landing tail and fall-to-reach order. A pose can stop being dominant before its last key during the crossfade. Small surface overlaps remain. The largest measured on the moving course was 4.1 cm at a shoe on the high platform before the drop. Test slopes, diagonal entries, other outfits and physical low-end devices separately.
