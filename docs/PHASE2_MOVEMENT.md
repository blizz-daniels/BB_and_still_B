# Kings of Kala movement review · 29 December 2026

This is a private playtest. Charles remains the playable West Island lead. The test fixture swaps Reggie onto the same course. Both characters share the pose controller. The player menu, save format, health, collision responses and movement speeds are unchanged.

## What to look for

The film shows the earlier trial on the left and the revised controller on the right. Both panels replay the real West Island joint poses at normal speed on the original KoK rigs against a measuring grid. The number above each panel is the dominant take. A shared take number can produce a different performance after foot placement, braking and arm motion are applied. Reggie starts at 28.03 seconds. For a change request, give the character, video time and what you want the character to do differently.

| Action | Charles | Reggie | Review focus |
| --- | --- | --- | --- |
| First step and walk | 0:01 | 0:29 | Does light stick input produce short steps? |
| Jog to sprint | 0:05.5 | 0:33.5 | Is the jog lively enough? Compare Charles’s forward lean with Reggie’s arm drive. |
| Brake | 0:11 | 0:39 | Watch weight move onto one leg as the other settles. |
| 45°, 90° and 180° | 0:13–0:17 | 0:41–0:45 | Check the planted shoe and whether the head leads the change in direction. |
| Lower, sneak and rise | 0:18–0:22 | 0:46–0:50 | Follow one shoe against the grid. |
| Impact and return to jog | 0:22–0:27 | 0:50–0:55 | Review the guarded arm and the duration of the limp. |

## Changes and boundaries

- The shared stride clock now shortens low-speed steps. After a grounded stop, West Island starts with the foot opposite the remembered support beat. Existing footstep cues use that same clock. The head and upper body anticipate a turn, the pelvis follows, and the foot can retain its world orientation briefly.
- The leg solver checks whether the next ground target is reachable. It lets the hips drop before contact, preserves heel lift, and corrects a dipping sole as the moving and standing poses blend. The unarmed crouch keeps the sampled shoe targets after the low pose has been applied. Armed grip and weapon poses keep their own contact logic.
- The 20 original trial assignments are preserved. The new injured idle, walk and run are source IDs 351, 352 and 353. They share a single injured movement family. At 30 Hz the walk uses a 49-frame loop starting at sample 27, and the run uses 19 frames starting at sample 3. The idle uses 280 frames. All three closed loops have matching end samples.
- Recovery starts on a standing impact at strength 1.6 or above, or after regaining balance from a knockdown. The 4.8-second visual window includes the initial reaction for standing hits. The final 1.35 seconds ease back to the ordinary gait. Crouching, equipment, carried props and first-person play take priority. These are tuning choices. No saved damage state was added.
- The private build has 82 body roles and 124 roles in all. Twenty-three use the Mixamo supplement. The 668 motion fingerprints in the earlier source screen remain candidates. This pass adds three exercised roles and makes no release-approval claim. The wider keyword and asset review remains open in [the first review](MIXAMO_REVIEW.md).

## What was measured

The fixture advances the mounted West Island controller at 60 Hz for 1,682 measured frames per character and version. A reposition after the sprint stop keeps the turn test away from a kerb. The moderate hit is injected into the real impact handler at strength 2.25. No test hooks ship in the game. The comparison checks all four recordings for finite transforms, matching labels and matching before/after player position and heading to within 0.00001 game units or radians. Both routes passed.

The figures below are mean horizontal displacement of a shoe marker, in centimetres per 1/60-second frame, during the early portion of expected contact. A lower value indicates less sliding. The solver and the test share the stride clock. The result only describes the marker during the sampled windows on this route.

| Cue | Charles before | Charles revised | Reggie before | Reggie revised |
| --- | ---: | ---: | ---: | ---: |
| Light stick | 0.4762 | 0.0006 | 0.4727 | 0.0006 |
| 45° | 0.5542 | 0.1527 | 0.5596 | 0.1527 |
| 90° | 0.7084 | 0.1637 | 0.7142 | 0.1637 |
| 180° | 0.0207 | 0.0057 | 0.0222 | 0.0048 |
| Sneak | 6.5528 | 0.0025 | 6.8524 | 0.0019 |
| Walk after impact | 0.0030 | 0.0137 | 0.0023 | 0.0148 |

The marker is 9.4 cm below and 6 cm forward of the foot joint. The report samples consecutive same-cue frames with measured travel above 0.25 m/s and a progressing foot phase. It uses the first 25% of a gait cycle for walking, 19% for jogging and 12.5% for running. Each foot has a half-cycle offset. Counts vary with cadence. For sneak there were 66 qualifying frame pairs before and 67 after per lead. The CSV files include all cues, peak drift and sample counts. Blank cells mean there were no qualifying frames.

The 90° cut still peaks at 1.16 cm in one sampled frame. The new limp introduces slightly more drift than an ordinary walk after the same hit, less than 0.22 cm at peak. The sprint braking still image is obscured by scenery. Use the rig replay for that cue. Inspect more slopes, stairs and crowded turns before assigning final approval.

## Reproduction

Use the unchanged v2 table plus the phase-specific supplement. Each local binary stays outside Git. The current supplement is 184,636 bytes. The binary and selection hashes are in motion/mixamo.sha256. Without this supplement the game uses the original roles and omits the three injury clips.

Run each recording in the matching working copy, with the current version of scripts/capture-west-action.mjs and scripts/phase2-review.js in both copies. Set WEST_CHROMIUM to a local Chromium executable when necessary. Change charles to reggie for the second lead.

```sh
node scripts/capture-west-action.mjs stride-charles-study ../base-charles
node scripts/capture-west-action.mjs stride-charles-study-sample ../final-charles
node scripts/phase2-report.mjs ../base-charles ../final-charles > ../charles.csv
```

The first command uses the first-pass checkout. The last two use this checkout. The private handoff includes the measurements, the exact selected hashes, an optional film renderer and both patch bases. Keep the original private archive for future rebakes.

## Verification

- The rebuilt private supplement matched the selected bytes exactly. Both hash checks and the original motion-table check passed.
- The development and offline player builds passed. The two targeted Playwright tests for West Island controls and combat passed with a single worker. The direction test included emulated touch and keyboard input. The combat test used the fallback renderer. The full browser suite and physical Windows and mobile hardware were outside this pass.
- A separate Chromium run opened the packaged player using its local launcher and selected Play Kalos through the normal menu. The reported take IDs were 331, 332, 334, 337, 331, 280, 222 and 331 for idle, walk, jog, sprint, stop, crouch, sneak and return to idle. No page errors occurred.
- A separate checkout with only the v2 binary passed 45 focused tests, including the original 79-body-role and 121-source-role inventory. The supplemental checkout has three more of each. The first broad run caught a fixed-count test that still assumed the prior inventory. Its expectations now cover both configurations.
- After that correction, TypeScript passed and all 399 tests across 71 files passed with three workers and a 30-second per-test timeout.
