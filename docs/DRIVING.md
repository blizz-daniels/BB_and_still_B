# Kings of Kala · Free Drive

**Cornering** · Hold Brake or Space as you turn in, then ease off and accelerate out of the corner. For a deliberate slide use Slide or X, release and countersteer. On touchscreens, keep one finger on a pedal and use the other to slide between steering directions. See the [grip and cornering review](HANDLING_REVIEW.md) for the current calibration, telemetry, measurements and replay instructions.

Pick **Free Drive** in the main menu. Choose Reggie or Charles, select a vehicle and load it. Click **Take the wheel** to leave the garage. Road 8 runs past the market. Turn left at East Link, follow the wide road through the Market Road sign and turn south at West Link to return to New Haven. Other roads are open. The detailed streets are concentrated around this loop.

| Input | Action |
| --- | --- |
| W / S | Accelerate or brake through zero into reverse |
| A / D | Steer |
| Space / X | Service brake / rear handbrake |
| C | Chase, front, side, front wheel, high chase |
| Drag / arrow keys | Look around in the exterior views |
| R | Recover when stopped or restart a test station |
| Esc | Garage |

**Repair & refuel** appears when stopped after damage or appreciable fuel use. Browser storage keeps separate records by vehicle ID. Free Drive uses a temporary day with seed 1073, its own garage and the existing Kalagun road network. It never opens a Chapter One checkpoint or edits Kalagos ownership. The on-foot chapter and the Kalagos district keep their own entry, exit, service, boarding and save flows.

## Physics and inputs

The simulation runs at 60 Hz. The chassis can rotate on all three axes. Each hub casts along the local suspension axis through Rapier. The solver adds road height detail to the measured contact distance. Spring preload supports the empty vehicle. Passengers and cargo move the mass centre, alter inertia and increase static sag. Compression and extension have different damping, with an anti-roll reaction between loaded wheels. Forces at the contact patches create pitch and roll. The motorcycle rider applies a balancing torque about the longitudinal axis.

Rapier's supplied ray-cast controller exposes steering, spring, damping, travel, engine force, brake and friction slip. A custom controller gives direct access to the wheel inertia, patch velocity, independent road samples and load used to combine longitudinal and lateral forces. This was an API and design comparison. No comparative frame rate is claimed. The torque curve, automatic ratios, shift interruption, differential exchange, assist settings and combined tyre budget act before the world step. The visual model reads the resulting body quaternion and each wheel's spin, compression and steer angle. The solver checks horizontal contact impulses and changes across the Rapier step for damage, excluding ordinary wheel braking forces applied before the step.

The reference brief guided qualitative checks. The dramatic weight shift requested for GTA IV was checked with measured pitch and roll. Recoverability from the Forza Horizon 5 brief was checked by steering out of a rear-brake slide. The Gran Turismo 7 brief informed the wet versus dry stops. The BeamNG.drive brief informed individual hub travel, landings and glancing impacts. No original game assets, telemetry, direct reference footage comparison or soft-body deformation were used.

## Fleet and performance

The starting code was fecc0e7. The vehicle source was Kok-Vehicle-Creator 9e93a6f, with the original chapter pair retained and 26 more GLB and JSON pairs copied. The existing Tyron-derived characters and seated animation remain in use. Run `node scripts/import-driving-fleet.mjs <export-directory>` for a compatible complete manifest. The importer checks wheel nodes and keeps the existing IDs. The first 20 starter configurations needed class and trim calibration because several distinct exports shared mechanical defaults. Custom builds retain their supplied mass, torque, drive and speed values.

The player and interacting traffic receive full wheel forces. Free Drive reduces the frequency of steering decisions farther away and hands distant traffic to a lane simulation. Re-entry restores carried momentum at the updated position. Damage stays with the original car. Parked cars sleep after settling. Kalagos keeps the scheduled street traffic on lane data with collision proxies near the player. The story shuttle remains on its timed service path. The driveable minibus uses the dynamic solver. Terrain comes in 24 m chunks, with smaller render targets and a smaller terrain ring on Potato.

## Development Sandbox

Open **Development Sandbox → Vehicle testing** in the development build. The course selector resets the vehicle to the straight, slalom, wet lane, gravel and mud lane, diagonal bumps and potholes, hill and ramp, rough track, impact barrier, skidpad or bends. The long straight includes a red stop zone. The panel reports wheel travel in mm, normal load in N, grip utilisation, slip angle, friction coefficient, steering, pitch, roll, centre of mass, braking force, RPM, gear, speed and the player force calculation time. This timing excludes world integration and rendering. Select a parameter to tune it live. **Save profile** stores a validated per-model setup for later test sessions and Free Drive. To clear a custom tune, select **Defaults** and save again. The test yard discards its damage on reset.

## Repeatable measurements

The four-vehicle table below records the original Free Drive calibration. For current handling comparisons see the [22 manoeuvres](HANDLING_REVIEW.md#before-and-after).

Use `npm run check` and `npm run test:e2e`. For full traces run `npx vitest run tests/unit/driving.test.ts --disableConsoleIntercept --reporter verbose`. The tests launch from rest, brake at the first step at or above 80 km/h and measure from brake input to below 0.1 m/s. The loaded runs use three passengers and 80 kg of cargo, or ten passengers and 80 kg on the shuttle. These numbers describe the simulator.

| Vehicle | 0–80 dry, s | 0–80 loaded, s | Dry stop, m | Wet stop, m | Dry dive | Loaded dive |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Creekside Runabout | 6.57 | 7.87 | 26.65 | 42.87 | 2.10° | 3.02° |
| Highland Cruiser | 5.92 | 6.75 | 26.35 | 41.09 | 2.89° | 3.47° |
| Lagoon ZR | 4.27 | 4.73 | 24.25 | 36.95 | 1.23° | 1.66° |
| Ring Road Shuttle | 7.77 | 10.93 | 33.12 | 55.20 | 3.38° | 4.55° |

The same four vehicles also ran changes of direction at 9, 17 and 24 m/s, rear brake and countersteering, uphill and downhill starts, low and high speed contacts, diagonal ridges and two wheels on a raised edge. Tests cover all 28 launches, stationary wake-up, landings, off-centre momentum transfer, motorcycle balance, per-vehicle tuning and damage persistence. The Kalagos integration fixture cycles entry and exit eight times and tests ownership and repairs.

## Reggie recording

The [Free Drive clip](../showcase/drive/Kings-of-Kala-Free-Drive.mp4) shows Reggie taking the Nightshift Coupe around a 522.4 m route with scripted analogue controls, active traffic and the live HUD. The car reaches 70.17 km/h and stops without damage. The footage uses 913 captures at 20 frames per simulated second on Medium, with three fixed steps per capture. The final edit trims three frames obscured by a tree during a camera change, leaving 45.50 seconds. The five views are available with C. The recording rig hooks only the local development server response. It supplies inputs and changes views, with no position overrides. The video sound is synthesised offline from the trace. The playable game has a separate Web Audio mix.

To record from the repository with Node 24, Playwright Chromium, Python with NumPy and SciPy, and FFmpeg, start `npm run dev -- --port 5186` and use a second terminal. These recording commands use a POSIX shell.

```sh
INTERVAL=1 WIDTH=1024 PRESET=Medium node scripts/drive-review.mjs test-results/drive
python scripts/drive-audio.py test-results/drive/trace.json test-results/drive/drive.wav
scripts/encode-drive.sh test-results/drive drive.mp4
```

A replay after the traffic optimisation stopped 0.04 m from the filmed endpoint with the same condition score. Linux software WebGL rendered the film slower than real time. Physical 4 GB Windows performance, target frame rates, and every passenger fit remain unverified. Up to ten passengers are drawn per vehicle. The full selected load affects physics. The street population follows authored pedestrian routines. The city outskirts have fewer details than the main loop. The contact model approximates tyre deformation, weather and component damage.
