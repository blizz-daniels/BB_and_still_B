# Running posture and source timing · 29 December 2026

This pass starts at 3f6276a and keeps Charles and Reggie on their existing Creator rigs. West Island starts as Charles. The review substitutes Reggie in memory. Neither the player menu nor the save format changes.

## Rule for all future motion work

Play one second of animation in one second of simulation time. Read the original timestamps. Never infer playback speed from the display refresh rate or the number of keys retained by the runtime. Foot contacts may seed a new cycle. As two clips blend, both must keep advancing at their own native rates. Change gait or step length to meet the requested movement speed. Keep the character facing along forward travel and keep the source time increasing. Never add a preparatory backstep or extra crouch to a forward walk or run.

An action can use a trimmed interval. The cut must retain the source time between keys. Frame ranges on the vault exclude the performer's turn. The strike and counter windows use excerpts around the original extension instead of cramming an entire action into the hit window. Input can interrupt a take. A driver waiting in a seat, a hand fixed to a wheel, a guard, a struggle pose and a character waiting for headroom can hold or blend contact poses. These are explicitly controlled poses. They do not set the rate of the running clips.

## Source audit

The pinned KoK Character Creator source revision is 777e8dfbd5b106e8a8579cfae5fae6a6edbccb96. Read the animation sampler inputs in the 102 GLBs referenced by the 121 base roles. Each begins at zero and its final timestamp fits the original importer’s 60-tick timebase. The timebase is a unit of measurement. Individual files use different sample intervals.

The existing v2 table stores 20 custom lengths that differ from their GLB time spans. The runtime reads motion/glb-ticks.json now. This restores the timing of all 20, including the original stop used when the supplement is absent. Two consecutive clips contribute their combined duration. Concurrent arm references do not extend the base action. The original v2 binary and its integrity pin stay intact, including its original resampling and compression. No lost keys are reconstructed.

The 29 fitted Mixamo roles come from FBX sources. Their bake now retains the source duration multiplied by the fraction of sample intervals selected. The full player has 130 active roles across body, layers and cabin after replacements. Rebuilding the private supplement produced identical bytes.

For a new role, add the source timing when importing the asset. The GLB bake checks the recorded values against the input channels. Preserve the 1× rule in source-time.ts, routeSamples, both mixers and the pose samplers. Run the timing tests after each selection change.

## Results

At speed, the captured pelvis drop, acceleration compression and extra torso lean were stacking. A single curve now sets hip height through support and flight. The contact solver can still lower a hip for uneven ground. The torso correction uses the actual angle from pelvis to head. Knees still bend when taking the load and when the rear heel recovers.

Median supporting knee bend in degrees, with zero at full extension

| Lead | Jog before → after | Run before → after | Sprint before → after |
| --- | ---: | ---: | ---: |
| Charles | 46.6 → 28.8 | 75.0 → 31.1 | 70.0 → 35.9 |
| Reggie | 45.3 → 28.8 | 67.4 → 32.2 | 68.8 → 35.1 |

Measured world-space hip, knee and ankle vectors on the same straight West Island course, at 60 simulation ticks per second. For each speed block, compare ticks 23 through 109. Use the supporting side, phase 0.035–0.22 for jog or 0.035–0.135 at run and sprint. These observations concern the default rigs and outfits.

| Crossing | Earlier route | Current route |
| --- | ---: | ---: |
| Step over | 0.75 s | 1.10 s |
| Speed vault | 0.88 s | 1.20 s |
| Fence climb | 1.18 s | 1.50 s |
| Mantle | 1.26 s | 1.50 s |
| Slide | 1.08 s | 1.53 s |
| Charles landing roll | 0.99 s | 1.17 s |
| Reggie landing roll | 0.99 s | 1.40 s |

Earlier values are rounded from the route clocks on this course. The jog and run slow down at source speed. The sprint cycle is about 0.533 seconds, slightly quicker than the old 0.59-second clock. Full-length reactions can occupy more time. Further changes to perceived pace should use a different take or a different edit, with the director’s guidance.

## Repeat the review

Use the matching private tables and a Chromium executable. Set WEST_CHROMIUM to its path if necessary. Run these commands from the game checkout.

```sh
node scripts/capture-west-action.mjs stride-charles-study-pace ../pace-charles
node scripts/capture-west-action.mjs stride-reggie-study-pace ../pace-reggie
node scripts/capture-west-action.mjs stride-charles-traversal ../course-charles
node scripts/capture-west-action.mjs stride-reggie-traversal ../course-reggie
node scripts/check-parkour.mjs ../course-charles ../course-reggie
node scripts/check-source-playback.mjs ../pace-charles ../pace-reggie ../course-charles ../course-reggie
```

All 12 obstacle routes completed with no backward root movement. Within consecutive recorded samples of each featured take the source-time increment matched the simulation step. The film replays those poses at normal speed on a separate courtyard with the same obstacle dimensions. It starts with Charles, then Reggie at 25 seconds. The movie shows three gaits and six crossings per character. It does not show every game role.

Short mesh overlaps remain. The largest measured overlap with a test box was 4.1 cm at the shoe while running on the raised platform before dropping. Collision and rendered geometry are separate. Steep grades, oblique approaches, every wardrobe, the remaining browser scenarios, physical phones and the 4 GB Windows target are outside this check.
