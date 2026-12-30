# Kings of Kala animation review

## Section review · 30 December 2026

Start with a complete action in the playable scene. Review the wind-up or approach, the contact or support frame, and the transition out. Check both leads. Include the rear gameplay angle when evaluating movement.

| Section | Review focus |
| --- | --- |
| [Locomotion](WEST_ISLAND_LOCOMOTION.md) | Compare heel height, foot timing and shoulder balance at each speed. |
| [Weapon melee](WEAPON_MELEE.md) | Test each grip, swing, impact and return to ready. |
| [Boxing](UNARMED.md) | Check direction, planted pivots, guard, hit reaction and recovery. |
| [Parkour](PARKOUR.md) | Run all six routes. Check speed through touchdown with the stick held. |
| [Vehicles](SEAT_MOTION.md) | Check both hands through the sill crossing, latch and steering handover. |
| [Equipment](EQUIPMENT_MOTION.md) | Check aiming, stowing, support-hand reach and reloading. |

### Installing the five additional takes

Install the original [Phase 8 tables](PHASE8.md) and extract the private MotionReview archive outside this checkout. Use Node 24 with the project dependencies installed. Run the bake from the game root with the directory containing index.json and takes. The script prints two digests. Compare them with motion/west-actions.sha256. Keep the generated table private.

```sh
node scripts/bake-west-actions.mjs ../MotionReview
node scripts/check-mixamo.mjs
```

The complete player has 157 roles. Historical checkouts without the optional West Island table retain their previous source selection. The results below describe earlier checkpoints.

## How to play this build

Choose **Play Kalos**. Start by the Market Street Sedan outside Kalos Grand. For local development use the existing [private motion setup](KALA_MOTION.md). This branch preserves the 121-role table and saved games. The motion catalog contains 330 entries and the active table uses 102 distinct source takes. This pass changes how those takes play together.

| Try this | What to look for |
| --- | --- |
| Walk with a small stick input, jog, sprint with Shift and brake | Notice the difference in arm drive, lean, where the head looks and how quickly the weight settles. Check the shoulder line in profile. |
| Equip 8 for Mist Launcher or 9 for EMP Bazooka | Orbit the stationary player all the way around. The grips should stay in front. Hold Z to aim, press or hold J to discharge, N to recharge, B to change perspective and X to stow. Test with the car between you and a target. |
| Approach the three friends at Grand Court, near x 936 and z 4114 | Walking past leaves their conversation alone. An actual strike can draw the other two into the fight. The two people waiting for rides keep their existing identities. |
| Aim the movement stick or WASD toward a new threat and press J | Check targeting, the short step to close distance and the turning strike. Read the shoulder and the directional cue. Tap L as an ordinary swing comes in. Hold L to cover early. Evade a heavy attack with Q. Run away with Shift and movement. |
| Move toward the bench, low wall and raised platform left of the hotel doors | Approach at different speeds and press Space at each obstacle. Check the hand plant, leg clearance and the first stride on the other side. |
| Stay in sight during an active police pursuit | Dodge a committed approach, then let an officer catch up. The tackle should bring both characters down before the prompt appears. Y remains voluntary surrender. |
| During the struggle | Tap J, the west face button (□ or X), or the on-screen button. Map & pause offers a hold option. On escape, keep moving. On failure, watch the officer finish restraining the player before BUSTED appears. |

On an unarmed touch layout, open **Actions** for Strike, Guard, Dodge, Push, Kick and Grapple. On a standard controller use RB/R1 to strike, LB/L1 to guard or counter and Y/△ to dodge. The normal sprint button becomes Break Free only during the struggle.

## What changed in the motion

- **Acting.** The shared performer layers asymmetric rest, intermittent glances, chest rotation, braking and differences in arm swing over measured travel. The additions are restored before the next pose. StreetWalk 296, StreetJog 199, StreetRun 230, Dash 252 and Stop 240 keep their gait phases. Existing seated, conversational, wheel, door and foot contacts remain in place.
- **Fights.** Up to four opponents have separate wind-ups, recovery, spacing, guard and pose layers. BoxIdle 148 and directional footwork ease into a lower guard during a lull. Check 145, Straight 142, HookStrike 143, Finisher 144, Shove 326 and Dodge 127 supply the exchanges. A fresh guard input opens a short parry against an incoming ordinary strike. Dodging empty space gives no counter. Side counters can mirror the striking hand. Block and contact reuse existing sound cues.
- **Reactions.** Local hit direction selects flinches, recoil, brace or stagger. Strong impacts use animated knockdowns and timed recoveries. Down 214 ends face down and leads into RecoverForward 162. Lateral knockdowns 209 and 210 use Rise 161. The controller shortens travel near walls and checks space before standing. No ragdolls are used.
- **Traversal.** The existing obstacle scan drives the step, faster vault and mantle. A fast pass biases the hand plant to one arm and tucks the legs. Hang 067, Vault 068, Ascend 071 and ClearEdge 072 / 073 provide the source material. Authored landing and roll selection still depend on approach and clearance.
- **Weapons.** Free orbit previously aimed the hands along the camera ray even when Charles faced away. Carry uses body forward. As the player raises a weapon the sight line takes over within reachable angles. A hip shot waits for the turn. Two-hand contact, mass-dependent bracing and recoil use the existing sockets, ArmedIdle 189, LowReady 280 and Aim 173. First-person arms use the same rig.
- **Arrests.** One officer commits to an approach. An obstruction, invalid ground, missed line or dodge can defeat it. A shared timeline synchronizes both rigs through the tackle, pin and outcome. The camera eases to one side. Motor collision remains active. Other officers leave room. The final restraint carries through the booking fade. Only booking triggers the existing transfer and costs.

The three-second clock waits for the mounted prompt. A fresh press adds 10 points on the first attempt. After a successful escape in the same pursuit each tap is worth 9 points, then 8. A pause between presses longer than 0.45 seconds costs 12 points per second thereafter. A winning press on the deadline counts. Assisted hold supplies five presses per second. Escaping leaves the pursuit active with 1.5 seconds of grab protection. These values need playtesting on physical devices.

## Animation requests in priority order

**First delivery requested — the paired police sequence.** Four sections can be exported as one synchronized take per rig with frame ranges or as four matched pairs. Keep the same scale and shared ground origin throughout. A solo officer arrest pose cannot supply the second body or the shared contacts.

| Priority and take | Current approximation and visible limitation | Start, contacts and finish | Loop and partners |
| --- | --- | --- | --- |
| 1A · Running catch and shared fall | Shove 326, a planted spring and Down 214. At an oblique catch the arms can slide as the bodies turn. | Start a stride behind a running player. Mark plant, launch, shoulder contact, stride break, forearm and knee landing. End with the player prone and the officer over the hips. | One shot, officer and player |
| 1B · Ground struggle | LowReady 280 over the opening of RecoverForward 162. Weight shifts and hand targets sell the contest, but the officer’s knees and the player’s elbows need a matched loop. | Begin and end in the same pin. Keep the grip at the upper arms. Let one shoulder lift, one elbow brace and the officer move to recover leverage. | Seamless loop, both rigs |
| 1C · Escape | RecoverForward 162 against Stagger 181. The player rises without a fully matched push against the officer. | From the pin, free a wrist, plant a palm, turn out and push off. Mark grip release and the first controllable running step. The officer lands off balance. | One shot, both rigs |
| 1D · Restraint | Down 214 and wrist targeting. The wrists come together without individual finger or cuff work. | From the pin, guide the wrists behind the back, settle the officer’s weight and hold a distinct final pose. Mark the secured frame for BUSTED. | One shot with held end, both rigs |
| 2 · Fast one-hand vault | Vault 068, ClearEdge 072 / 073 and a procedural tuck. A high approach speed can expose the borrowed climb timing. | Running plant to one palm on a waist-high edge, tucked knees, hand release and opposite-foot stride. Include the obstacle height and edge position. | One shot, solo |
| 3 · Front kick and directional counters | The current kick poses the hip and knee. Check and mirrored Straight stand in for a dedicated deflection. | Guard to chamber, sole contact, recoil and guard. For left and right counters mark the parry, return blow and reset. Give the lead foot a clear pivot. | Separate one-shots, solo. Matched attacker optional |
| 4 · Close clinch | Shove and contact reactions. The hands do not hold a sustained two-body grip. | Start facing each other in guard. Mark forearm grip, weight transfer, release and separate recoveries. | Short paired one-shot |
| Optional · Launcher treatment | Both launchers now have constrained grips. Dedicated shoulder acting would distinguish them further. | Start at ready, bring the stock up and track the front grip. Add a short mist release and a slower EMP recoil and settle. | Solo one-shots with a matching ready pose |

**Export** GLB with the same skeleton, rest pose, axes and scale as the existing library. Keep one consistent sample rate, preferably 30 or 60 fps, and identical frame counts for each pair. Preserve relative offsets in a shared coordinate system. Supply the root trajectories, the intended actor spacing and contact frame numbers. The runtime owns world displacement, so identify any baked root motion. Use the existing private asset channel. No new locomotion pack or public GLB upload is needed.

## Reproduce the review

With Chromium installed for Playwright, run the following commands. Set WEST_CHROMIUM to a compatible executable when needed.

```sh
node scripts/capture-west-action.mjs review-route
node scripts/capture-west-action.mjs review-miss
node scripts/capture-west-action.mjs review-arrest
node scripts/capture-west-action.mjs review-lose
```

Add `-film` to a mode name to record frames at 15 fps. The fixture positions participants, supplies movement, action and effort inputs, and uses a review camera and labels. The game resolves the hits, counter targets, obstacle plans, officer approach and result. The route check requires two distinct counter targets, a group of at least three, a speed vault, the paired struggle and continued pursuit. It writes a trace containing frame, label, stage, rival count, fight cue, obstacle, balance, relative x and z, wanted level, progress and target ID. The fixture is excluded from the player.

The review film labels the borrowed paired choreography. The continuous opening uses the running scene. Separate inspection shots use a cached street background and live actor poses, so bystanders and projectile effects in those shots do not show the whole simulation. The portrait capture uses the actual touch interface. No physical phone or hardware controller has been verified.
