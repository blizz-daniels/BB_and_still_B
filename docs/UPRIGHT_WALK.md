# Upright walk · 29 December 2026

The player used a shared ankle target and stance width, then added launch compression to an already low clip. On a short stride, the feet stayed close to the hips and both knees flexed together. This happened even when the crouch control was zero.

The character builder now records the resting ankle height, hip spacing, foot spacing and vertical leg span in metres. The foot placement system uses that fit at rest and in motion. A gentle start moves one shoe out of its actual resting position while the other stays put. The walking height follows stride length and gait phase. The existing reach correction can still lower the body on a long or uneven step. Jog and sprint retain the stronger push. The walking controller releases a trailing plant into the swing when the player speeds up.

## Character Creator comparison

Compared the game with blizz-daniels/KoK-Character-Creator, main, kala.js Git blob 6dd6def5a70e2f862f44ecf2ae0b2d7548749d3e. Use a trusted local checkout and run the following from the game root.

```sh
node scripts/check-creator-fit.mjs ../KoK-Character-Creator/kala.js
```

All 174 cases passed. They include the 52 Creator presets, four alternate or articulated lead variants, 50 neighbours, 11 street identities, six other residents, the Road 8 driver and 50 venue staff variants. Many use the same base body. The largest difference across the 22 core joint positions after the facing conversion was below 0.000001 metres. Parent indices, mesh positions, bone indices and weights were checked at bind time. District headwear and optional articulated hands are game additions. The articulated variants preserve the core skeleton and append 30 joints.

| Lead | Creator base height | Ankle above sole | Resting foot separation |
| --- | ---: | ---: | ---: |
| Charles | 176 cm | 9.39 cm | 21.75 cm |
| Reggie | 184 cm | 9.82 cm | 25.55 cm |

Base height is the Creator recipe setting. Hair and accessories can change total mesh bounds. Existing meshes, Creator presets, character IDs, saves and collision shapes are unchanged. The scheduled actors use skinned meshes. No sprite replacement was required. The audit covers shared construction, not every outfit combination or pose in the world.

## West Island replay

Use the private Phase 2 tables and set WEST_CHROMIUM when necessary. The comparison baseline is 78c67fd. Review the first 330 ticks at 60 Hz from the same course, one lead at a time.

```sh
node scripts/capture-west-action.mjs stride-charles-study-walk ../natural-charles
node scripts/capture-west-action.mjs stride-reggie-study-walk ../natural-reggie
```

The film replays those joint transforms on the original models with a neutral floor and matched cameras. Charles starts at 0 seconds and Reggie at 11 seconds. Each half contains 5.5 seconds of normal speed followed by a half-speed view of the start. The test harness substitutes Reggie on Charles's route. The player menu is unchanged.

| Lead | Median loaded knee bend at 0.53 m/s | Median loaded knee bend at 1.4 m/s | Initial rear ankle travel |
| --- | ---: | ---: | ---: |
| Charles | 48.8° → 17.3° | 50.1° → 18.6° | 13.63 cm → under 0.01 cm |
| Reggie | 40.1° → 18.0° | 41.0° → 17.1° | 14.04 cm → under 0.01 cm |

Bend is the 3D angle from thigh direction to shin direction with zero at extension. Measure the active leg at phases 0.08–0.29 after each touchdown, excluding the first second. Rear ankle travel is the maximum horizontal distance from the last idle position during ticks 42–52. Both root paths were identical to the baseline for every sampled tick. These are measurements of these replays, not limits for other terrain or speeds.
