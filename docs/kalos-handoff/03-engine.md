# 03 · Engineering guide

[Handoff index](README.md) · [Proposed next milestone](04-next.md) · [Validation](05-validation.md)

## Runtime boundaries

The game uses TypeScript, Vite, React, Three.js, Zustand and Rapier. The UI router dispatches on the URL hash. The same game contains multiple independent modes. Confirm which one you opened before diagnosing a missing feature.

| Entry | Owning files | Current behaviour |
| --- | --- | --- |
| Main menu | [app.tsx](../../src/app/app.tsx), [main-menu.tsx](../../src/ui/main-menu.tsx), [main-menu.css](../../src/ui/main-menu.css) | Hash routing and lazy screens. The title for the capital changed while its legacy URL remained. Check 1280 × 720 and 360 px wide. |
| `#west-island` | [kalos/screen.tsx](../../src/gameplay/kalos/screen.tsx), [west.css](../../src/gameplay/kalos/west.css) | Capital tour, prologue ride, shortcuts, cars, cameras, pause and both capital maps. The component name still refers to West Island. |
| `#drive` | [drive-screen.tsx](../../src/gameplay/vehicles/drive-screen.tsx), [drive-runtime.ts](../../src/gameplay/vehicles/drive-runtime.ts) | Existing player-driving mode. Separate course and vehicles. A useful source of driving UI and physics patterns. |
| `#new`, `#day/<slot>` | [Kalagun screen](../../src/gameplay/kalagun/screen.tsx), [runtime](../../src/gameplay/kalagun/runtime.ts) | Chapter, walking, transport, two actors, journal, saves and local map. The pause menu also opens a read-only capital reference. |
| `#kalagos` | [district screen](../../src/gameplay/kalagos/district-screen.tsx) | Independent Market Quarter prototype. Keep its names and identifiers stable. |
| `#assets`, `#world`, `#sandbox`, `#characters`, `#proving-ground` | [studio](../../src/studio/), [router](../../src/app/app.tsx) | Development entry points. Keep them out of the player menu. |

## Follow a single capital frame

1. **Mount.** The capital screen creates a WebGL renderer, camera, lighting, fog, procedural sky, street scene, ambient actors, vehicle and riders. It handles unmount with an abort signal. A failed 3D initialisation still permits the map. React state drives visible controls. A ref holds mutable ride commands.
2. **Simulate.** The renderer accumulates elapsed time, caps a long frame at 0.5 seconds before playback scaling and runs the ride at 1/60 s per tick. The visible elapsed time is simulation time. A slow GPU, throttled tab or speed selector changes wall-clock duration. The hidden document does not normally advance.
3. **Resolve path.** [Journey](../../src/gameplay/kalos/journey.ts) owns the route choice, cumulative distance `s`, local distance, elapsed time, district, jump targets and current pose function. `jump()` resets and advances to a target on the same fixed clock. Several targets start before the named landmark. `park` resets to the hotel on the story route.
4. **Animate.** The [chassis](../../src/gameplay/kalos/motor.ts) derives pitch, roll, heave, steering and brake appearance. The vehicle is placed at a sampled pose. This gives visible suspension motion. There is no independent player steering, tyre-force integration or obstacle response in this screen.
5. **Dress and frame.** [Life](../../src/gameplay/kalos/life.ts) receives branch-local distance, time and branch flag. [Street](../../src/gameplay/kalos/street.ts) streams nearby content. Camera 0 automatically adjusts for the hotel departure, Upper Bank, gate, crossing, stadium and arrival. Eight viewpoints are cycled by Camera. The elevated stadium camera is a review shot, not the normal player chase camera.
6. **Publish.** Inspect the ride canvas attributes `data-meters`, `data-seconds`, `data-model`, `data-district`, `data-tour` and `data-location` in a local test. Opening the map freezes the ride, snapshots the current pose and opens a dialog. Closing it returns to pause. A future explorer needs a real pose source independent of these route distances.

## Road, world and placement contracts

| Module | Important responsibility |
| --- | --- |
| [roads.ts](../../src/gameplay/kalos/roads.ts) | `spline`, `elevation(x,z)`, boundaries, `networks`, `links` and the campus centreline. Type `XY` is a horizontal **[x,z]** pair. Heights are separate. Streets have widths, vertices, a district and sometimes a branch flag. |
| [route.json](../../src/gameplay/kalos/route.json) and [trip.ts](../../src/gameplay/kalos/trip.ts) | Story waypoints, extra shape controls, pitch-aware segment lengths, width tapers, corner/braking limits, market and crossing slowdown. Derive timings by running Trip. The planned leg fields alone do not give the final drive time. |
| [campus.ts](../../src/gameplay/kalos/campus.ts) | Branch segments, gate, crossing, stadium and the fixed distance/speed timeline. The ride ends at `marks[32]`, before the full supporting line ends. Use `end` for the passenger destination. |
| [journey.ts](../../src/gameplay/kalos/journey.ts) | Shared approach, rounded turn, two route clocks and the tour/prologue split. The UI's University Hill shortcut targets an approach, not the gate building centre. |
| [junctions.ts](../../src/gameplay/kalos/junctions.ts) and [terrain.ts](../../src/gameplay/kalos/terrain.ts) | Visible ground, side roads, main ribbons, shoulders and corner fillets. Some eastward geometry comes from [city.json](../../src/gameplay/kalos/city.json). These render meshes do not define a complete navigation graph or a physical collision scene. |
| [blocks.ts](../../src/gameplay/kalos/blocks.ts) | Lots, offsets, stalls, reserved areas and road clearance. `blocksRoad` indexes spans in 64 m bins. It answers a placement question, not whether a character can walk through a wall. `upper` describes which survey produced a lot. `campus` describes the district. |
| [capital-types.ts](../../src/gameplay/kalos/capital-types.ts) | 12 families × 5 uses × 5 facade forms. Preserve stable KC identifiers. A lot uses a numeric index into the catalogue. Actual dimensions may be overridden for a district. |
| [street.ts](../../src/gameplay/kalos/street.ts) | Batches procedural exteriors, street details, signage, vegetation and feature buildings. Keep special landmarks separate from anonymous facade placement. |

**Four calculations that matter**

- The ride uses metres with +Y up. A plan point is X/Z. The route tangent is approximately `(sin(yaw), cos(yaw))`. `sample(s)` returns a centreline. `pose(s)` smooths direction over points 3 m either side and applies a 1.8 m lane offset. Applying this offset again shifts the car.
- The Upper Bank split is `trip.marks[9]`. The tour blends centrelines across about 11 m either side, then applies the lane offset once. The upper leg receives `s - junction` and its own `frame / 60` time. Retain the global elapsed clock for the HUD. The prologue never takes this branch.
- Street detail is loaded in 128 m chunks around the selected survey distance, up to two on either side. Negative keys distinguish the branch. Both approaches are warmed within 265 m of the turn. Building groups are culled at 650 m. The stadium and Senate House have their own distance checks. A player cutting across a block can leave these route-based details behind.
- The game wraps multiple campus sections into named network records. Terrain skips `campusRoute` entries when drawing the full campus ribbon. A graph or collider builder that loops over every record and then adds the full line will duplicate surfaces. Named roads, ring links and full journey centrelines serve different purposes.

## Vehicles, crowd and motion

[platforms.json](../../src/gameplay/kalos/platforms.json) feeds [fleet.ts](../../src/gameplay/kalos/fleet.ts). Each class has five lines and four trims. Stable IDs run from WI-001 to WI-100. The selector initially uses index 21, a sedan. The capital uses a procedural vehicle model with three seat anchors and an articulated driver. The driver uses neighbour 127. Reggie and Charles occupy the remaining anchors. Pelvis-relative placement and [driver grip](../../src/gameplay/kalos/driver.ts) matter when changing the car. [Fleet tests](../../tests/unit/island-fleet.test.ts) measure wrist targets and full-body clearance. Keep those tests when introducing an active driver.

The current ambient pool has 24 vehicle models, including two modified shuttles, and 30 walkers. The first 14 car slots handle moving traffic. Remaining vehicles are placed where parking fits. They recycle relative to the survey. Students at class change use a timed crossing. This is effective for a controlled ride. A free player can stop, reverse or enter the wrong lane, so a distance-relative crowd can drift or teleport. The existing tour's stop is scripted. It does not prove general traffic yielding.

[Creator models](../../src/gameplay/kalagun/cast/model.ts), [performance](../../src/gameplay/kalagun/cast/performance.ts), [stride](../../src/gameplay/kalagun/cast/stride.ts) and [footfall clock](../../src/engine/tyron/FootfallClock.ts) are the relevant motion files. Normal movement uses resolved horizontal speed. Standing, gestures and airborne states have their own logic.

| Moving gait | Speed band | Existing convention |
| --- | --- | --- |
| Walk | Below 2.0 m/s | The full walk uses Stroll. Kalagun walk intent targets 1.5 m/s. |
| Jog | 2.0 to below 3.9 m/s | The legacy Walk clip slot carries the jog. Normal movement targets 2.7 m/s. |
| Sprint | From 3.9 m/s | Run, with a normal sprint target of 5.3 m/s. Carrying a trolley constrains movement. |

A local performance pack is optional. The loader checks the rig and clip data. The public build should continue to run without an external animation bucket. Earlier Mixamo work explains the asset direction but is not proof that any particular raw GLB is present in this deployment. Check actual clip binding and contact timing. Do not rename animation slots by intuition.

## The reusable player systems

| Need | Inspect first | Integration caution |
| --- | --- | --- |
| Physics and controller | [physics-world.ts](../../src/engine/physics/physics-world.ts), [scene-input.ts](../../src/engine/input/scene-input.ts), [fixed-step.ts](../../src/engine/core/fixed-step.ts) | Initialise once per scene. Use a single owner for advancing physics. Clear held inputs on pause and focus loss. |
| Walking, camera subject, seating | [protagonist-party.ts](../../src/gameplay/characters/protagonist-party.ts), [runtime.ts](../../src/gameplay/kalagun/runtime.ts) | Party step already advances physics. Preserve capsule, animation and camera continuity when switching seats or characters. |
| Driving and road feedback | [vehicle-physics.ts](../../src/gameplay/vehicles/vehicle-physics.ts), [handling.ts](../../src/gameplay/vehicles/handling.ts), [vehicle-condition.ts](../../src/gameplay/vehicles/vehicle-condition.ts) | The Rapier car's local nose is −Z. The route model points along +Z at yaw zero. Explicitly convert yaw and local seat offsets and test all four headings. |
| Entry, exit and shuttle | [transport.ts](../../src/gameplay/kalagun/transport.ts) | Reuse safe placement logic, seat transitions and update order. This file imports Kalagun sites, people and fares. Do not instantiate its town wholesale in Kalos. |
| Traffic and pedestrians | [traffic-lanes.ts](../../src/world/traffic-lanes.ts), [pedestrian-network.ts](../../src/world/pedestrian-network.ts), [crowd.ts](../../src/gameplay/kalagun/crowd.ts) | Adapt street data to lane and walk graphs. Resolve crossings by height, permitted turns, kerb access and movement direction. |
| Chapter state | [day.ts](../../src/simulation/day.ts), [checkpoints.ts](../../src/simulation/checkpoints.ts), [persistence](../../src/engine/persistence/) | Preview travel must not modify the active Chapter One slot. Add versioning and migration tests before persisting any new world state. |

Kalagun updates the environment and people, resolves input, calls the transport pre-step, advances the party, applies the transport post-step and copies actor state. Use that order as a reference. Determine what belongs to the shared engine and what is a Kalagun-specific rule before extracting it.
