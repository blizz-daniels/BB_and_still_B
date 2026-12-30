# West Island weapon melee

## Street Bat

Choose the bat and press Strike. Give a direction at the start or during the first 24 percent of the attack. The character plants, loads the bat to the right, rotates through a diagonal cut and recovers to a two-handed guard. The right hand sits above the left on the handle. The bat follows the rotation of the captured sword wrist. Contact covers the barrel and the sweep of the tip. One swing can register one impact.

## Training Baton

The baton uses a one-handed cut. The free arm follows the captured counterbalance. The weapon moves from a raised guard through a short descending cut and back to ready. Both weapons use the same contact and rendering samples at the same source time. A successful contact briefly slows the local strike and reaction clocks.

## Source and timing

The private Phase 8 MotionReview collection has no dedicated baseball bat attack. Both selections are Mixamo sword recordings played at their original speed. Key ranges are measured at 30 Hz. The duration excludes the hold on confirmed contact.

| Device | Collection | Clip | Trim | Contact | Duration |
| --- | --- | --- | --- | --- | --- |
| Street Bat | Great Sword | K427 Great Sword Slash | 7–31 | 17.7–20 | 0.800 s |
| Training Baton | Pro Sword and Shield | K476 Sword and Shield Slash | 8–28 | 17.4–18.9 | 0.667 s |

The recorded hips, shoulders, arms and feet drive the attack. Each prop track is fitted to the original wrists during the bake. The game applies the final grip correction for the current body proportions. The combat controller owns targeting, heading, collision and hitstop. The separate [boxing controller](UNARMED.md) handles unarmed striking. Pulse Knuckles retain their short strike.

## Verification

Review an empty swing, a hit from close range and an attack redirected during wind-up. Check the handle from each side at the transition to ready. With the private tables installed, run the following checks.

```sh
npx vitest run tests/unit/west-gear.test.ts tests/unit/west-fight.test.ts tests/unit/west-stride-and-slash.test.ts
```

The current selection has one cut for each weapon. Direction changes the facing. The attack path stays consistent within a weapon. Unusual outfits, walls behind the wind-up and slopes need separate visual checks.
