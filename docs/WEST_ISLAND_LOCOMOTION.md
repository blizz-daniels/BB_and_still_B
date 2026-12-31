# Facing the direction of travel

## 30 December 2026 · Rear-view stride

The private West Island table selects K021 Jogging, K039 Action Adventure Running and K023 Two Cycle Sprint. Both leads use the same balanced run, with their own walk and rig proportions. The bake combines opposite sides half a cycle apart. It preserves the source clock, including the 21-frame run. The contact solver uses the same heel path on each side and reduces overextension during stance. The torso stays pitched forward with less shoulder roll.

Check the jog, run and sprint straight from behind for multiple cycles. Compare the two heel lifts half a cycle apart. Next inspect the loaded knee from the side and the exit from a held-run obstacle. See [animation review](ANIMATION_REVIEW.md) for setup.

## Controls

In Play Kalos, W moves away from the camera. A and D turn the whole character toward the left and right of the screen. S turns the player toward the camera and walks forward. Shift runs in the requested direction and C selects a walk. The joystick keeps its analog range. When input ends, the player comes to rest facing the last direction of travel. Orbiting the camera alone leaves the body in place.

Diagonal commands use the same controller. Change the stick direction during a pivot to redirect it immediately. Drawing a device by itself leaves this behaviour intact. Explicit aim, fire, close combat, evasions, climbing, custody and interactions retain their task-specific facing. Driving uses separate steering and reverse controls.

## Movement and animation

- The camera converts input to a desired world vector once. The fixed step in `facing.ts` chooses the shortest angle from the current heading. It chooses a consistent side for an exact half-turn. Each simulation tick recomputes the error, so a turn has no playback time or commitment window.
- A sharp reversal brakes first. Shallower changes of direction bend the existing velocity with the character. As the heading catches up, the controller accelerates forward. The physics world still resolves collision, landing and displacement. The same steering function serves the two leads in Kalagun, the district and the yard.
- Free movement selects the character’s walk, jog or run at speed thresholds of 1.88 and 3.35 m/s. The footfall clock and mixer share those thresholds. Each new clip starts at the current stride phase and crossfades from the previous clip.
- For player locomotion, the leg solver uses forward stride distance. It cannot add the old lateral pelvis rotation on diagonals. The stance layer manages support, pivot steps and floor contact. Small head anticipation and a bounded lean during a curve preserve balance. Original action data remains available for special actions and isolated clip previews. Bone lengths, bind poses and hand attachments are unchanged.
- The HUD diagnostics report camera-relative resolved displacement in `data-direction`, relative body yaw in radians in `data-facing` and the selected clip in `data-take`.

## Local verification

Type checking and 287 unit tests passed with optional seat motion enabled, including travel alignment, immediate interruption, retained facing, support feet, ramp contact, both leads, and rig checks. The Playwright direction test passed with keyboard and emulated touch input. The standalone HTML also passed an offline walk, turn, stop and return check in Chromium.

Use `npm run check` and `npm run test:e2e -- west-direction.spec.ts --workers=1` to repeat the checks. See [Seat motion](SEAT_MOTION.md) for the optional build input.

Run `node scripts/capture-west-action.mjs motion-film test-results/turns` with Playwright Chromium available. The recording uses one continuous route through West Island, with fixed camera yaw, a tighter field of view and an overlay showing the input. The player receives ordinary controls at 48 Hz. Capture every other tick for 24 fps. Use `motion-probe` for selected frames, or `motion-check` for the trace alone. Each trace row includes the frame number, section, input, active clip, position, yaw, pivot step and pelvis yaw. The game itself opens at the Grand with its standard camera.

## Checking hand contact in the playable scene

The bat and baton use the sword arm from K464 and K475 while travelling.
The rest of the body follows the current lead's stride. During a strike the
weapon takes over both contact points for the bat and only the right palm
for the baton. The phone stays parented to the right wrist.

With the pinned private tables installed, run the mounted checks from the
repository root. The fixture sends input to the normal controller. It
leaves the game camera, rig and item transforms alone.

```sh
node scripts/check-mixamo.mjs --required
node scripts/capture-west-action.mjs stride-charles-trace-carry
node scripts/capture-west-action.mjs stride-reggie-trace-carry
node scripts/check-carry.mjs test-results/west-stride-{charles,reggie}-trace-carry
```

For gameplay screenshots use `stride-charles-carry`. For a 15 fps sequence
use `stride-charles-film-carry`. Both call the game's presentation function.
