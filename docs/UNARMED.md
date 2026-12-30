# West Island unarmed combat · 29 December 2026

This local phase uses the same West Island fight controller for both leads. The offline player starts as Charles. Reggie uses the same controller in the two-character review. The review inputs and sparring partner stay outside the game.

## Playing the change

Select Play Kalos. Stow equipment with X. Hold L to cover, then move with WASD. Tap J three times for a jab, cross and hook. Try J from a fast run for a longer strike. Hold K and release for the body punch. U kicks, I shoves and Q evades. Tap L during a light attack warning to counter. A heavy swing needs a dodge. Use Shift and a direction to break away once free.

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

The controlled drill fixes the partner's position. Damage events run through Fight, while a practice flinch replaces full knockdown physics. The 30 fps review renders every other 60 Hz tick on a separate court. Its first two shots repeat the same Charles combination at the old and new checkpoints. The long jab has a separate input test. The drill does not certify every outfit, distance, camera or moving opponent.

The paired takedown study rotated the second rig 180 degrees and swept starting separation from 0.8 to 1.7 m in 2 cm steps. At 1.40 m the best six-key mean wrist-to-opposite-thigh gap was 6.7 cm for K056/K055 and 7.6 cm for K058/K057. The closest final wrist gaps were 39 cm and 163 cm. Neither sequence supplies a continuous restraint with a conditional release. Keep the existing grapple, pin and fall behaviour. A dedicated uppercut, guard-break clip and new clinch transitions remain open.

## Repeating the tests

With the pinned local tables installed, run these commands from the checkout.

```sh
node scripts/check-mixamo.mjs
npm run check
node scripts/capture-fight.mjs ../f4-final
node scripts/check-fight.mjs ../f4-final
npm run test:e2e -- --workers=1 tests/browser/west-combat.spec.ts
```

For a different take, update motion/mixamo.json, review its contact key in boxing.ts and rebake with the private fitted cache using scripts/mixamo-bake.mjs. Pin both printed hashes in motion/mixamo.sha256 and rerun the tests. Keep the table private. The archive contains the compiled selection and timing evidence. A new selection needs the separate fitted cache.
