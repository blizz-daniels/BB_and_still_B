# Phase 6 · West Island patrols

The on-foot patrol already has a pursuit, collision checks, a resistance meter and a station transfer. This pass changes the physical interaction between the lead and the officer. It retains the existing wanted rules, charges, patrol navigation and station locations. Both leads use the same action code and the shoulder, elbow and wrist joints of their own Creator rig.

## How to try it

Open Play Kalos. During a pursuit stand on clear level ground in sight of a uniformed officer on foot. Press Y inside eight metres to yield. Watch the raised hands as the patrol approaches. For a tackle, let the officer close in without surrendering. Dodge with Q before contact, or tap J during the escape prompt. Hold to escape is an accessibility option in the pause menu under Break free. Touch has its own prompt. Ten rapid presses win the first catch. Delay between presses drains progress. Repeated escapes increase resistance.

## Timing and ownership

| Event | Source or controller | Handoff |
| --- | --- | --- |
| Pursuit and lunge | Officer motor, Shove 326 | Commit between 0.24 and 0.34 seconds when the distance, heading and ground checks pass. A dodge can lead to Stagger 181. |
| Fall | Down 214 and LowReady 280 | Down runs for 1.267 seconds. The officer follows the roll and takes weight on the near shoulder and back. |
| Ground struggle | Last fall pose with a procedural push, knee bend and opposing upper-body motion | One three-second input window. A hidden prompt suspends the contest. A last-tick win takes precedence. |
| Escape | RecoverForward 162, mirrored Down 214 and mirrored RecoverForward 162 | The upper arm presses the officer away. The lead regains movement after two seconds as the officer gets up separately. See [Breakaway and impact](IMPACT.md). |
| Voluntary surrender | HandsUp 175, existing on-foot approach | Raise hands during approach. Wait for a minimum 1.16 seconds of surrender and 0.48 seconds after arrival. Keep the camera upright. |
| Restrain or Cuff | Sequential two-link reach on the current poses | Move one wrist first. Delay the second by 0.27 seconds. Close the bands separately and join only nearby wrists. Book after 1.36 seconds. |
| Booking | Existing custody fade | Keep the paired pose until the screen goes black. Remove the temporary cuff geometry before transferring to the station. |

The lead's full-body GLB takes play at source speed. Entry trims select the section of the officer's Shove and LowReady clips. The hold clock continues through changes in the player's effort. Each draw restores the prior offsets before sampling again. The hand solver targets the centre of the Creator palm. The handcuffs and resistance motion are procedural. Neither depends on a new imported takedown or a handcuff file. The replacement record and all 155 installed motion roles are unchanged.

## Camera clearance

On the old handoff the camera sphere hit the arresting officer directly behind the lead. When its boom shortened to less than the visibility threshold, the lead disappeared. Every on-foot camera sweep now excludes pursuing foot officers while wanted, including the approach and lunge. Other moving obstacles, cars and fixed geometry remain in the sweep. The exit replay records the visibility flag through the transition back to running.

## Verification

Run from the game checkout with the two private motion tables in place. Install the Playwright Chromium build for this project. Set PLAYWRIGHT_BROWSERS_PATH if using a separate browser cache.

```sh
npm test -- tests/unit/police-pair.test.ts tests/unit/west-custody.test.ts tests/unit/west-camera.test.ts
npm run test:e2e -- --workers=1 tests/browser/west-combat.spec.ts
for lead in charles reggie
do
  for path in miss escape lose yield
  do
    node scripts/capture-west-action.mjs stride-$lead-police-$path-test test-results/police-$lead-$path
  done
done
node scripts/check-police.mjs test-results/police-*/trace.json
```

The pair tests run both lead rigs at 30, 60 and 120 updates per second. They inspect linked bands, actual palm and wrist positions, source duration and cleanup. The custody tests include attempted dodges, officer removal or interruption, nearby patrols, booking and return to control. The browser combat spec checks the existing first-person and equipment controls. The separate mounted police runs check the actual island simulation and record joint positions every 1/30 second.

Use the suffix -film in place of -test to record frames. The harness calls the island play function, starts a foot patrol at a known position and feeds controls. Charles is the ordinary West Island lead. The Reggie review selects his real model and wardrobe in the in-memory build. The capture uses close cameras, hides the interface and disables dynamic shadows. At a camera cut the renderer caches the surrounding scenery. The patrol and lead are drawn live from each simulation step. The game build keeps its normal tracking camera, population and interface. There is no new lead switch or forced encounter in the player.

## Boundaries

The scripted patrol tests use level ground outside the hotel, both default outfits and a rear approach. A different angle, tight wall or bulky clothing can expose clipping. The hand mesh has a fixed finger pose. The contact tests measure joint and palm positions, not finger closure or cloth collisions. Vehicle arrests and remote booking continue to use their existing logic. There is no escort-to-car animation in this pass.
