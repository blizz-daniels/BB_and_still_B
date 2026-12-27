# Grip and cornering review

27 December 2026 · West Island, Free Drive, the proving ground and shared dynamic vehicles

## Driving

Use A and D or the steering pad. Lift off the throttle to turn in. Hold Space or Brake while turning to shorten the arc. Release the brake as the car rotates and feed power back in. For a deliberate slide, hold Slide or X and steer, then release and countersteer. Shift also works in West Island. In Free Drive, S still brakes through zero into reverse. Keep using the existing chapter bindings outside these modes.

The simulator still applies wheel forces at contacts and steps the free Rapier chassis at 60 Hz. Gear shifts, axle drive, damage, suspension, payload, ABS, traction control and collision impulses remain active. The changes apply to dynamic vehicles. Scheduled traffic and guided capital tours keep their authored movement.

## What changed

- The original steering multiplier fell to 26.7% at 100 km/h and 20.2% at 120. Raising that multiplier alone would have worsened front saturation. In the 80 km/h baseline the front slip passed 20° under sustained lock. The replacement uses separate application, centring and countersteering rates, a low-speed lock curve, a fast-speed allowance and a limit informed by the front axle’s approach angle. The Kalagun lane follower inverts the same steering curve.
- Lateral stiffness now differs between axles. The contact force approaches a rounded peak, falls off progressively with slip and stays within the combined force budget. Longitudinal stiffness has its own setting. Actual payload changes the mass centre, support, brake balance and roll margin.
- Service brake pressure ramps up at 60 Hz. The live axle loads distribute the requested braking. As the driver turns, the controller preserves lateral force before applying brake torque. ABS limits wheel lock. The front brake percentage shown in the panel is commanded bias, which may differ from achieved force on uneven ground.
- Stability feedback compares measured yaw with a wheelbase and grip limited reference. It uses sideslip, axle slip and yaw error to cut excess drive torque and request a bounded yaw impulse. This arcade assist fades with missing axle support and backs off during handbraking and for a short time after detected impacts. It never writes chassis rotation or clears sideways velocity.
- Rear brake pressure builds with time held. Load, steering, surface grip, speed, drivetrain and current slide change its effect. Rear grip returns progressively, faster during a correction. Motorcycles retain the rider lean torque. Twelve class calibrations cover the 28 exports. All vehicles retain their original drive layouts.
- The chase camera anticipates a bend and weights travel direction during slides. West Island also damps speed-based field of view and acceleration feedback. Touch controls have independent pointer ownership and slide-across steering. A press shorter than one physics frame is sampled once. Blur, pause and pointer cancellation clear the applicable input.
- Use Development Sandbox → Vehicle testing → Adjust handling. Rates are inverse seconds. Lock angles and peak slip are radians. Grip, stiffness ratios, brake bias, trail, stability, drift and handbrake strength are factors. The readout shows actual wheel contact, slip, spring load, force use, body slip, wheel angle, yaw, target yaw, lateral acceleration, brake pressure and intervention. Recovery timing in the panel begins above 0.09 rad of slip and ends below 0.035 rad with small yaw error. Save profile writes a bounded local override per vehicle for Free Drive and the proving ground. West Island uses shipped calibration.

## Before and after

Original commit `407e7910` → revised handling. A Market Street Sedan carries one 76 kg driver. The minibus case uses ten occupants and 80 kg of cargo. The repeatable flat-road fixture starts each run with matched wheel speeds and chassis speed. All steering and braking after launch pass through the game solver. These are engineering comparisons under scripted inputs.

- At 100 km/h, yaw reversal took **317 → 133 ms** after changing direction. The heading error at the end of the two steering inputs fell from 14.2° to 2.4°.
- At 120 km/h, avoidance heading error fell from 20.1° to 1.2°. Settling took **0.78 → 0.38 seconds**.
- At 80 km/h, coasting radius was 46.5 m and braking radius was 29.7 m with the update. The straight stop to below 0.1 m/s took **26.57 → 25.76 m**. Braking while turning spends grip on steering and can extend stopping distance.
- The 60 km/h braked turn reached **69.9° → 88.8°** of heading change in 2.2 seconds. A five-tick rear brake tap reached 1.56° of sideslip while a 23-tick hold reached 15.89°. The original hold reached 39.18°.
- The loaded minibus rolled 8.25° → 8.0°. An intermediate tune reached 31.36°, which prompted the support-width limit. The full parking U-turn took 3.38 → 3.47 seconds. The 55% input roundabout test now follows a wider arc. At tight steering lock some body slip reflects normal rotation about the rear axle.
- Neither set of 22 fixtures exceeded 90° of sideslip above 2 m/s. The original 160 km/h correction did fail to settle in the three-second observation window. At 175 km/h the initial speed is an injected stress condition above the sedan's powered limit.

| Manoeuvre, km/h | Response ms | Radius m | Peak body slip ° | Peak lateral m/s² | Settling s |
| --- | ---: | ---: | ---: | ---: | ---: |
| U-turn, 15 | 33 → 33 | 4.8 → 4.8 | 17.62 → 19.76 | 7.17 → 7.17 | 0.33 → 0.23 |
| Parking, 15 | 33 → 33 | 4.8 → 4.7 | 18.18 → 20.20 | 5.38 → 6.05 | 0.27 → 0.43 |
| Intersection, 40 | 50 → 50 | 12.1 → 10.7 | 5.59 → 5.66 | 7.43 → 8.97 | 0.37 → 0.20 |
| Constant steer, 60 | 67 → 67 | 28.9 → 40.4 | 3.89 → 0.25 | 9.49 → 6.75 | 0.47 → 0.17 |
| Coast, 80 | 67 → 50 | 54.8 → 46.5 | 7.45 → 3.19 | 8.97 → 9.85 | 0.58 → 0.23 |
| Power, 80 | 67 → 50 | 88.4 → 59.6 | 5.24 → 2.35 | 9.14 → 9.65 | 0.70 → 0.22 |
| Trail, 80 | 67 → 50 | 33.7 → 29.7 | 2.15 → 2.19 | 8.61 → 9.73 | 0.53 → 0.22 |
| Hard brake plus steer, 80 | 67 → 50 | 67.0 → 34.8 | 1.81 → 2.19 | 6.92 → 8.06 | 0.45 → 0.20 |
| Lane change, 100 | 67 → 50 | — | 7.46 → 3.12 | 9.49 → 9.79 | 0.88 → 0.27 |
| Avoidance, 120 | 83 → 50 | — | 10.15 → 3.72 | 9.54 → 9.89 | 0.78 → 0.38 |
| Rapid reversal, 95 | 67 → 50 | — | 4.25 → 2.15 | 7.32 → 8.31 | 0.72 → 0.23 |
| Slalom, 70 | 133 → 117 | — | 4.99 → 1.39 | 9.61 → 8.87 | 0.60 → 0.17 |
| Handbrake hold, 60 | 50 → 50 | 15.3 → 12.4 | 39.18 → 15.89 | 8.93 → 10.07 | 2.90 → 1.08 |
| Handbrake tap, 60 | 50 → 50 | 24.2 → 23.1 | 3.50 → 1.56 | 9.20 → 9.78 | 0.55 → 0.23 |
| Wet, 80 | 67 → 50 | 134.5 → 75.1 | 2.88 → 2.24 | 5.08 → 6.07 | 0.55 → 0.22 |
| Grass to asphalt, 75 | 83 → 67 | 37.0 → 43.3 | 5.87 → 1.49 | 9.44 → 8.80 | 0.78 → 0.20 |
| Loaded minibus, 60 | 67 → 67 | 32.4 → 34.1 | 5.45 → 2.39 | 7.44 → 7.14 | 0.60 → 0.25 |
| Straight stop, 80 | — → — | — | 0.00 → 0.00 | 0.00 → 0.00 | 0.00 → 0.00 |
| Correction, 160 | 183 → 117 | 114.6 → 187.9 | 46.79 → 2.77 | 9.60 → 8.45 | — → 0.28 |
| Correction, 175 | 233 → 150 | 179.9 → 254.7 | 4.97 → 2.30 | 8.01 → 7.30 | 1.90 → 0.20 |
| Braked quarter turn, 60 | 67 → 50 | 18.7 → 16.1 | 3.83 → 4.28 | 7.99 → 9.38 | 0.40 → 0.20 |
| Unbraked quarter turn, 60 | 50 → 50 | 32.1 → 24.9 | 2.99 → 1.25 | 8.54 → 9.79 | 0.48 → 0.22 |

Response is time until absolute yaw first exceeds 0.08 rad/s. Reversal uses the opposite sign. Radius is speed divided by absolute yaw rate one second into the manoeuvre, or at release for shorter pulls. It is a transient estimate. The table omits it for direction changes and stops. Settling runs from release until yaw stays within 0.08 rad/s and slip within 2°. A dash means inapplicable or outside the three-second window. The slalom, roundabout and lane changes use timed input patterns on a clear pad. They do not measure a race line or obstacle clearance.

## Rendered checks

The WebGL fixture exercised the same 22 manoeuvres with the game’s mounted proving ground, including a separate original U-turn run. The rig seeds entry speed and overrides the pad material in surface tests. The wet and grass cases change contact material without changing the pad artwork. No barrier impacts were detected. The separate West Island run uses the district's own materials and traffic.

Garden Boulevard’s 100 km/h right-left sequence peaked at 7.40° → 3.08° sideslip. Both runs stayed on asphalt without contact. In the first braked turn two wheels reached the pavement. Starting 3.5 m earlier at 60 km/h and braking for 39 ticks kept all four wheels on asphalt through East Terrace. An earlier Marina Drive attempt collided with an oncoming car and was excluded from the comparison.

The contact survey used 393 placements. All 1,520 wheel contacts at 380 centreline points on 24 West Island roads read asphalt. Separate probes covered the hotel parking court, an intersection, five bridge approach points, rain and five edge placements. They detected split asphalt/pavement and pavement/grass contacts. The physical material comes from the actual collider tile and the mapped court. Untagged contacts still use the road graph. Rain maps asphalt to wet and reduces grip on other materials. The island boundary remains in place. Full bridge travel and other districts are outside this survey.

The silent 25.35-second comparison uses the game camera, with scripted entry position, initial velocity, steering and pedals. There are no within-run pose corrections. Capture uses every third simulation tick, then slows footage to half or two-thirds speed as labelled. The added strip shows observed speed, sideslip and the scripted command. The final parking change applies below 9 m/s.

| Time | Shot |
| --- | --- |
| 0.00 | Original Garden Boulevard run |
| 3.60 | Same inputs with revised handling |
| 7.20 | Left into East Terrace |
| 11.85 | Brake and steer on the test pad |
| 16.35 | 120 km/h avoidance |
| 21.15 | Rear brake and recovery |

## Timing and limitations

Chromium 158 used Linux SwiftShader. Per-frame times include the synchronous JPEG readback. On Garden Boulevard, the median of 35 sampled frames after warm-up was 839 → 912 ms. The 95th percentile was 1,698 → 1,355 ms. On the proving ground, 84 matched frames gave 168 → 126 ms median and 395 → 562 ms at the 95th percentile. The cloud was shared and rendering workloads varied. These results do not establish a frame rate gain or playable performance on Android or the 4 GB Windows target. The fixed clock preserves simulation time in the video. Mobile checks used emulated Chromium touch input.

## Verification scope

The changes cover vehicle dynamics, calibration, the chase camera, input ownership, Free Drive, the proving ground and West Island terrain and controls. Five development scripts reproduce the measurements and rendered drives. The unit tests cover driving and input. The browser tests include combined pedal and steering use, sliding from left to right and cancelling touches.

Type checking and 220 tests across 47 files passed. Eight targeted browser tests passed across runs in Free Drive, West Island and Kalagos. Two timed out on the first run and passed on a separate run with a longer timeout. The manoeuvre table compares the sedan and a loaded minibus. Launch checks cover all 28 vehicles.

## Reproduction

From the repository root with dependencies and Playwright Chromium available, run the following. Set WEST_CHROMIUM if the browser is outside Playwright's installation. To compare a different commit, copy the five handling fixture and recorder scripts into that clean checkout first. Do not copy its vehicle code.

```sh
npm run check
node scripts/handling-review.mjs > handling-results.json
node scripts/handling-webgl.mjs test-results/handling
node scripts/handling-webgl.mjs test-results/film drift,avoid,trail
node scripts/west-handling.mjs survey
node scripts/west-handling.mjs lane
node scripts/west-handling.mjs turn
node scripts/west-handling.mjs wet
npm run test:e2e -- --workers=1 free-drive.spec.ts island-play.spec.ts kalagos-vehicles.spec.ts
```

The survey assertions expect the revised materials. The West Island gameplay recordings and the sandbox camera hooks exist only in development scripts.
