# Impact, balance and street interactions

**Current build** · See [GLB source and setup](KALA_MOTION.md) and [vehicle timing](SEAT_MOTION.md). The earlier development notes below record previous releases.

West Island is the playable reference scene. In the hotel car park, walk and then sprint into a pedestrian. Try the cardboard box on the side of Aunty B’s stand. The chair, bin, crates and stall supports are separate objects. Resetting the session restores the original street.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Take an item in front of the character | E | Pick up |
| Lower an item to the ground | E | Place |
| Release immediately after lifting | G | Drop |
| Throw forward | T | Throw |

Use **Map & pause → Physics** to choose a budget of one or three nearby articulated residents. Automatic uses one on compact or coarse-pointer devices and three otherwise. The lead always has a separate budget.

## Collision audit

The project already uses Rapier 3D 0.19.3 and Three.js. A kinematic capsule followed each West Island pedestrian. The character controller could stop at that capsule while the pedestrian continued along a scripted route. A similar problem affected Kalagun’s scheduled crowd and the fixed bodies of stationary residents. The old market collider was a single fixed counter, and the scenery pass inflated narrow posts to 22 cm. Decorative parked cars used world-aligned boxes. The drivable chassis stopped at bumper height, so loose parts could cut through the upper body of the car.

The update keeps one 60 Hz Rapier world. Character motion, contact resolution and animation have distinct owners.

1. The upright controller handles walkable surfaces and records vertical speed before a landing clears it. Normal closing speed drives reactions. Low-speed touches leave the character standing. Impacts above 3.55 m/s after weighting can start a physical fall. At 6 m/s the protective drive is suppressed. These are gameplay thresholds.
2. The articulated body is assembled from the current joint transforms. Fifteen weighted regions use pelvis and torso bodies, a head, and three links per limb. Knees and elbows have hinge limits. Other joints use bounded relative rotations and damped angular correction. The three spine bones share torso rotation. Head motion is split across neck and head. A passive fall keeps the safety limits.
3. The character motor is suspended during articulation. Its collision layer excludes physical limbs, including when the disabled probe is relocated. The pose writer changes local rotations and the visual root. The original skin, clothing, bind matrices and segment lengths stay in the Creator hierarchy.
4. A quiet interval, supporting surface and capsule clearance gate the rise. The system tries nearby offsets and checks for walls. A new hit can interrupt recovery. The current pose blends through a back, prone, side or kneeling sequence. Palm targets use the existing two-link solver. The controller resumes at the recovered location.
5. In West Island, nearby residents share contact impulses and retain a decaying displacement. Navigation and passenger selection wait for control to return. A swept oriented vehicle test considers relative velocity and yaw rate. A contact latch suppresses repeated work. The upper car collision shape has zero additional mass.
6. The street streams rigid bodies into a 39 m region and removes distant bodies beyond 52 m. Fixtures keep their last visible transforms. Rapier sleeps quiet dynamic props. Each fixture profile supplies material, mass, friction, restitution, damping, release threshold and lift eligibility. Compound mass is distributed by collider volume. Release replaces the fixed state on the same body. The roof releases when a support fails. A broken stall stops offering sales. A detached lamp’s lens goes dark.
7. Grip targets use object width and the current character pose. During carry, the object follows the grip without a solver feedback loop. Release checks for obstruction and restores a dynamic body. A fall forces release.

## Files and assets

| Area | Paths |
| --- | --- |
| Motor and shared contacts | src/engine/physics/physics-world.ts, src/gameplay/physics/impact.ts |
| Physical pose and recovery | src/gameplay/physics/articulation.ts, src/gameplay/physics/balance.ts, src/gameplay/characters/protagonist-party.ts |
| Kalagun | src/engine/tyron/ResidentMotion.ts, src/gameplay/kalagun/{crowd,people,runtime,transport}.ts |
| West Island | src/gameplay/kalos/street.ts, src/gameplay/kalos/explore/{island,crowdPhysics,physicalStreet,publicLife,streets,streetFurniture}.ts, src/gameplay/kalos/explore/West.tsx |
| Checks | tests/unit/{articulation,street-impact,street-physics}.test.ts, scripts/{capture-west-physics,west-physics}.mjs |

The existing Creator rig and optional private motion packs were reused. The inventory includes Flinch, Brace, Land, Stumble Backwards and Getting Up From Back. Upright reactions use the existing performer and available fallbacks. An articulated fall and its rise are procedural so they can start from the actual contact pose. Down and Rise remain compatible motion labels. No new FBX, private motion pack, external physics engine or recording is distributed in the source tree. Mixamo’s prone-recovery previews returned no playable frames in the sign-in browser.

## Repeatable checks

Run these from the repository root with dependencies installed. The capture harness accepts an installed Playwright Chromium or a WEST_CHROMIUM path. It uses an in-memory Vite transform and keeps inspection hooks out of the player build.

```sh
npm run check
node scripts/benchmark-west-motion.mjs --verify
node scripts/capture-west-route.mjs
node scripts/capture-west-physics.mjs suite 640
WEST_FRAMES=frames node scripts/capture-west-physics.mjs sprint,fall,box,chair,lamp,market 640 film
REGGIE=1 WEST_FRAMES=frames-reggie node scripts/capture-west-physics.mjs wall,back,side 640 17 31 46 62
```

The demonstration uses the actual West Island play function with scripted inputs, test starting positions, timed strikes, vehicle starting velocities and inspection cameras. The 15 Hz capture clock advances the regular fixed simulation. The edit adds labels, cuts and half-speed sections. Stair, slope, wall and concrete tests use temporary test geometry in the hotel car park. Reggie is a test substitution. The film is a functional demonstration and cannot establish device frame rate.

## Boundaries

- Detailed street destruction and handheld objects are scoped to West Island. Kalagun shares the lead fall controller and has softer pedestrian contacts. Its scheduled residents do not all use the full West Island simulation.
- Only tagged fixtures break. Buildings and permanent shops remain fixed. The supports, canopy and tabletop loads separate as modules. Individual pieces of produce inside crates, arbitrary shop interiors and all scenery meshes do not fracture. The system has no universal crush or material fatigue model.
- Physical rotation limits and planted targets reduce distortion. They do not guarantee perfect skin contact on every slope. Articulated bodies share a layer that excludes mutual limb collisions. Hands and clothing may overlap in tight spaces. A blocked character may wait for clearance. There is no dedicated wall-assisted rise or crawl-out clip.
- Traffic on scheduled routes remains kinematic. High-speed multi-vehicle pileups, narrow clearances, grips against moving obstacles and performance on actual low-memory phones need further testing. The budget limits simultaneous detailed reactions. Falls allocate bodies on demand. No persistent destruction or save migration is included.

## Measurements on 27 December 2026

Both versions ran the same busy-street traversal in Chromium 158 with SwiftShader, Balanced graphics, a 640 × 360 viewport, 18–20 visible residents and the same optional animation packs. Each sample set used 184 non-render update measurements and eight separately forced readbacks. The benchmark excludes frames that render from the update distribution. Run `node scripts/benchmark-west-motion.mjs --travel` on each revision.

| Comparison | Median update | 95th percentile update | Median forced readback |
| --- | ---: | ---: | ---: |
| First host, baseline | 11.4 ms | 19.2 ms | 585.2 ms |
| First host, initial integration | 11.7 ms | 25.6 ms | 602.0 ms |
| Second host, baseline | 17.5 ms | 59.4 ms | 1,981.7 ms |
| Second host, final integration | 10.2 ms | 23.0 ms | 1,070.7 ms |

The baseline is commit 643a73b7e427227a3ab5b10d0a38136e853e3bfb. For the second run the baseline source files were restored and checked against their Git blob hashes before testing. The final build was timed first on the second host. Host load and software rendering varied substantially. The samples show neither a reliable speedup nor a mobile performance guarantee. The traversal is a street workload, not a worst-case pileup test.

The live car-park trial measured roughly 0.59 m of pedestrian displacement for a walk-in contact. The sprint knocked Dayo down, and he returned to AI control at his new location. Running into the chair moved it about 1.45 m. The tabletop moved roughly 1.8 m horizontally and tipped. The original controller had no corresponding physical transfer to these actors and props.

The first live fall exposed interference between the old controller and physical limbs. Explicit layer separation corrected it. Further passes added sole-height correction during pickup, a roof collider to support falling objects, a half-step into handshake range, and a clearer test-camera angle by the wall. The integrated route subsequently verified the greeting, two passenger pickups, the drive, both drop-offs, driver exit and purchase.

## Coverage record

- All 209 tests passed in the full unit suite. Without private animation packs, 42 focused motion and physics tests passed and eight optional-pack tests were skipped.
- Both targeted Playwright cases passed for the West Island drive and return path and for joystick and keyboard direction.
- The 23-case physics replay covered placing, pair separation, curb and small drops, walk and sprint contact, three strike directions, stairs, a high drop, interrupted recovery, wall clearance, carrying and dropping, throwing, a chair, a table, a stall, a lamp, traffic, crowd separation, concrete and slope recovery. The harness checks bone lengths and quaternion normalization on sampled poses. It does not measure every clothing vertex or test every possible joint configuration.
- Reggie completed separate back, side and wall checks. A sideways strike can end prone, in which case the front recovery is selected. In the wall trial he settled before standing. The low-overhead unit test held the actor down until the ceiling cleared.
- The vehicle strike and stall trials verify contact and structural failure within short observation windows. They do not certify that every trapped resident can escape a stopped vehicle. Slow-motion review and frame sampling supplement the assertions.
