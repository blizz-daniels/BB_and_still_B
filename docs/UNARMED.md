# West Island unarmed combat

## 30 December 2026 · [West Island routines](ROUTINES.md)

The J combination now targets three points near the jaw with increasing weight transfer. The K body shot and the contact feedback remain separate.

The [30 December impact revision](IMPACT.md) adds short local hitstop and contact-specific audio to the punch timings below.

This local phase uses the same West Island fight controller for both leads. The offline player starts as Charles. Reggie uses the same controller in the two-character review. The review inputs and sparring partner stay outside the game.

## Playing the change

Select Play Kalos. Stow equipment with X. Hold L to cover, then move with WASD. Tap J three times for a jab, cross and hook. Try J from a fast run for a longer strike. Hold K and release for the body punch. U kicks, I shoves and Q evades. Tap L during a light attack warning to counter. A heavy swing needs a dodge. Use Shift and a direction to break away once free.

## Footwork and contact revision

Start in a left lead with the hands following the chest and jaw. Push off the rear foot and set the lead foot as the jab extends. For the cross, turn the hip, then the ribs and shoulder. Let the rear heel rise over the ball of the foot. The hook moves weight back across the front leg. Keep the opposite hand close to the face and bring the rear foot under the hips before advancing again.

The first review exposed a discrepancy between a 42 cm sweep radius and actual reach. Charles's second and third strikes registered with 17.7 and 13.7 cm between the nearest sampled hand and head mesh vertices. The actor could also back away while the earlier impact impulse was still active.

The new guard follows the moving torso. RingStep holds world positions under the feet and schedules one arc at a time. Fast travel returns control to locomotion. A short forward drive goes through normal collision handling. It stops as the fist arrives. A recovering AI keeps its impact velocity without adding a retreat. Punch sweeps now use a 24.5 cm radius. The last reach adjustment uses the opponent's posed guard, chin or ribs after both actors have been evaluated. The two-link solver limits reach and leaves the bones at their normal lengths. Interrupted combos can miss.

The sweep remains a simulation approximation. The posed wrist correction does not decide damage. Unusual slopes, angled targets, moving cover or a different build can still produce small overlaps or gaps. The movement bank, attack lengths, energy costs, run, parkour, equipment and save data stay unchanged.

## Captured movement

Nine additional takes come from the saved, fitted Mixamo library. The compact jab, longer entry and lower shot differ in contact height and extension. The earlier guard and straight-punch assignments remain available to the base build. All 29 previous supplemental records are unchanged. The player has 139 roles, including action layers and cabin roles.

| Action | Take | Slot | Contact key | Integration |
| --- | --- | --- | --- | --- |
| Guard | K059 | 365 | Loop | Left lead. Blend the lower body out as walking resumes. |
| Jab | K060 | 366 | 11 | Compact opening punch. |
| Cross | K063 | 367 | 21 | Enter on the second punch of the captured combination. |
| Hook | K064 | 368 | 15 | Lead arm arcs across the centre. |
| Body punch | K062 | 369 | 15 | Mirror the low jab and add the charge weight shift. |
| Running strike | K061 | 370 | 15 | Use the longer jab. |
| Counter | K665 | 371 | 12 | Allow either hand. Cancel the incoming damage and keep the deflected arm visible. |
| Block | K065 | 372 | Impact | Blend 38% of the deep sway over the cover. |
| Recoil | K066 | 373 | Impact | Blend a front reaction and allow recovery or interruption. |

Keys are zero-based. The six punch windows centre the fitted wrist peak at 48% of each gameplay action. The active sweep spans 44.5–59%. Inputs can interrupt recovery. The code selects a portion of each source and advances one second per simulation second. Reach corrections, mirroring, floor alignment and blends adapt the poses. The base GLB shove keeps its own clock. The kick and evasive lean are rig adjustments over guard. Root travel still comes from the controller.

## Contact checks

The 30 fps film renders every other 60 Hz tick on a separate practice court. It opens on the revised guard. Both leads take turns attacking a partner who recoils and moves with the impact. The controlled drill limits knockback and uses practice flinches on the finisher. The second angle repeats the same combination. In the escape drill the opponent backs out after the first contact. The final shot shows a counter. The bars under the three punches track hit events. All actions run at source speed.

The separate West Island fixture puts a resident 1.02 m in front of the player. It retains the actual AI, impact impulses, collisions and fall behaviour. The previous Charles hook registered with the wrist 61 cm from the head centre. The revised wrist came within 23 cm. On all six live hits the estimated knuckle point was 9.0–10.1 cm from the head joint. In the paired practice render the closest vertex distances are 4–19 mm. Vertex distances are sample checks and do not measure the exact separation of triangle surfaces.

The paired takedown study rotated the second rig 180 degrees and swept starting separation from 0.8 to 1.7 m in 2 cm steps. At 1.40 m the best six-key mean wrist-to-opposite-thigh gap was 6.7 cm for K056/K055 and 7.6 cm for K058/K057. The closest final wrist gaps were 39 cm and 163 cm. Neither sequence supplies a continuous restraint with a conditional release. Keep the existing grapple, pin and fall behaviour. A dedicated uppercut, guard-break clip and new clinch transitions remain open.

## Repeating the tests

With the pinned local tables installed, run these commands from the checkout.

```sh
node scripts/check-mixamo.mjs
npm run check
node scripts/capture-fight.mjs ../wt-final
node scripts/capture-west-action.mjs stride-charles-boxing ../wtgame-charles
node scripts/capture-west-action.mjs stride-reggie-boxing ../wtgame-reggie
node scripts/check-fight.mjs ../wt-final ../wtgame
npm run test:e2e -- --workers=1 tests/browser/west-combat.spec.ts
```

For a different take, update motion/mixamo.json, review its contact key in boxing.ts and rebake with the private fitted cache using scripts/mixamo-bake.mjs. Pin both printed hashes in motion/mixamo.sha256 and rerun the tests. Keep the table private. The archive contains the compiled selection and timing evidence. A new selection needs the separate fitted cache.
