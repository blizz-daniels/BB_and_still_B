# West Island character animation · 27 December 2026

## Playing the update

In Capital drives, choose West Island and Explore West Island. Move with WASD or the touch stick. A and D sidestep. Combine either with W or S for diagonals. Hold C to walk or Shift to sprint. Drag the view or use the left and right arrows to turn. S backs up and Space jumps. In a car, A and D or the arrow keys steer. Walk over to Dayo and Bisi outside the Grand and press F to greet. Use F or Enter beside the driver’s door. Stop before using Exit. On touch screens the button label follows the available action.

The first red car has a waiting passenger at the hotel. While stationary, use **Pick up** or P. The passenger needs a clear approach within six metres of the passenger side. The car remains braked during boarding. After driving, stop on level ground with enough space on that side, then use **Drop off** or P. Let the passenger finish before exiting. H sounds the horn. The [map menu](WEST_ISLAND_PLACES.md) lets you jump to a time of day and select light rain independently. These are local session choices.

### Replaying the movement checks

Run from the repository root with Playwright Chromium installed. Set `WEST_CHROMIUM` for a local executable. The standard commands run the mounted game controller, including Rapier, the existing resident simulation and vehicle handoff. The fixture supplies the commands and the inspection cameras. It never places the driver at the door.

| Command | Check |
| --- | --- |
| `node scripts/capture-west-route.mjs --movement` | Charles at the Grand, all eight directions, left and right sprint, a full camera turn, analog reversals, entry, exit, restart and backpedal |
| `node scripts/capture-west-route.mjs --movement --reggie` | Same input route with the Reggie rig substituted in the capture build only |
| `node scripts/capture-west-route.mjs --movement new-take` | Write 768 × 432 JPEG frames at 20 simulation steps per second and a joint trace to a new directory |
| `node scripts/benchmark-west-motion.mjs --travel` | Time the same forward walk, jog, sprint, deceleration and stop at 640 × 360 with Busy streets |
| `node scripts/benchmark-west-motion.mjs --verify` | Check interactions, three cars, airborne transitions and resets using the placement fixture |
| `node scripts/capture-west-route.mjs` | Walk to Dayo, greet, take both riders, drive, unload, exit and buy a parcel |

The video uses selected runs of this fixture, with labels and cuts between takes. The right label shows the scripted command or interaction. The body can still be braking after a command changes. No release build contains the camera override or the Reggie substitution.

### Movement review · 27 December 2026

The recording is a 43.9-second edit of actual WebGL frames. At the first left-to-right sprint reversal the horizontal displacement of the left ankle relative to the root between frames 130 and 131 fell from 28 cm to 10 cm. This is one sampled change of direction at 20 Hz. It is not a measure of sliding over an entire stride.

The first exit angle put the windscreen in front of Charles, so the inspection camera now changes to the open side. The driver’s joints are sampled through the existing cabin take. The seat, latch and steering targets keep their original timing. Regression tests check total hip rotation at the doorway, both lead costumes, contact phase, reversal, foot anchoring on a raised surface and the shared sound clock.

### Movement timing

These samples use Chromium 158 with software WebGL at 640 × 360, Balanced graphics, Busy streets, 18–20 residents and the owner’s motion packs. The same `--travel` harness ran a walk, jog, sprint, slowdown and stop on each build. Each run records 184 updates without rendering and eight frames with a forced readback. All times are milliseconds.

| Build in run order | Median update | 95th percentile update | Median forced readback |
| --- | ---: | ---: | ---: |
| Previous cabin build, first run | 8.7 | 18.5 | 407.5 |
| Movement before adjusting NPC leg work | 11.7 | 28.6 | 659.0 |
| Final movement build | 10.3 | 21.6 | 641.8 |
| Previous cabin build, repeat | 13.5 | 29.6 | 780.5 |

The final median fell between the two baseline runs. Host variation is too large to claim a speedup or rule out a regression. Nearby residents keep the measured cadence. Extra leg solves are limited to very close people, interactions, alarms and visible course changes within 12 metres. Test on target hardware before assigning a frame budget.

### Two riders and close greetings

- The red sedan at the Grand has two waiting riders. Press **P** or tap **Pick up** for the front. After that door closes, press **O** or tap **Rear pickup** for the rear. Either seat can be filled first. At a safe stop, use **Drop off** and **Rear drop** independently. Charles must release both riders before exiting. The cargo van has no exported rear seat.
- Stand about 0.9 metres from Dayo at Grand Court, release movement and use **Greet**. A calm, available neighbour within 0.72–1.08 metres can shake hands. A greeting from beyond arm’s reach uses the wave. Moving away, a scare or a vehicle transition releases the paired pose.
- Face a produce seller at the front of the counter, stop moving and use **Buy**. Successful purchases trigger a bag transfer within reach. Charles carries the bag while walking. Starting another interaction or entering a vehicle stows the visible parcel. The purchase stays in the island basket until reset. Payment is immediate even if the gesture is interrupted.

## Full-body cabin motion

The private build uses two additional takes supplied by the project owner. They override the cropped door overlays listed below for supported cars.

| Source file | Animated span | Samples at 30 Hz | Application |
| --- | --- | --- | --- |
| Entering Car.fbx | 0 through 164/30 seconds | 165 | Reach, open, turn, lower, bring the trailing leg inside, close and settle |
| Exiting Car.fbx | 0 through 174/30 seconds | 175 | Release steering grip, push open, step down, stand, close and return to walking |

Install all three private JSON files under `src/gameplay/kalagun/cast/`. Existing users of the two earlier packs need only `cabin.local.json`. Restart Vite or rebuild the player. To regenerate the third file, put the two named FBXs in a private folder outside the checkout. Run `node scripts/bake-west-actions.mjs /path/to/private/fbx --cabin` with Node 24. The script samples the existing 22-joint rig and stores signed millimetres and quantized rotations. No mesh or texture is copied. It validates the joint order, seat origin, timing, sample length and rotation norms. The cabin pack is 82,895 bytes. Its SHA-256 is `3ca389be745b4a7edb03514d1405974ccbff114f5f8ac11e76c24f096adf541a`.

Each take plays over 4.95 seconds of simulation. Source time controls hinge rotation separately for entry and exit. The driver uses mirrored paired joints. The opposite side uses the original handedness, plus a passenger arm layer once seated. Hip travel is adjusted at the sill and pillar. Two-link solves steer the outside wrist to the handle, the inside pull and the wheel, and lift shoes over the sill. The wheel turns with steering input. The level-ground check can try nearby landing spots along the same door if the first is occupied.

Run `node scripts/pack-traffic.mjs` after changing the Creator GLBs. This rebuilds the traffic geometry, rear-door ranges and matching fittings together. The seven supported platforms are Creekside Runabout, Market Street Sedan, Marina Executive, Highland Cruiser, Laterite Crew Cab, Harbour Courier and Traffic Sprint. Each interactive car uses its original hinge and axle locations. Closed side panels are replaced with open jambs, fenders, lower sills and trim. Seat cushions, seat backs, pedals, floor, steering rim and roof clearance follow the full-size sitting pose. The van only takes a front passenger. The rest support one front and one rear passenger. Uncontrolled traffic retains the lighter cache.

### Cabin validation

- Run `npm run check`. The private run passed 193 tests. With the three packs absent, ten targeted test files passed 42 tests and skipped the seven private pose checks. The new tests open each driver door, trace through the aperture and sample both directions on all 20 supported seat positions. They check reversible joint overrides, full root scale, wheel reach, hip alignment and skinned vertex heights at both seated endpoints. The default Charles mesh must leave at least 25 mm below the liner with at most 2 mm of shoe penetration into the floor.
- Run `node scripts/capture-west-route.mjs --cabin` in a WebGL 2 environment with the private packs and Playwright Chromium. Add a new output directory to save 186 JPEG frames plus the joint trace. The test checks door angles, action changes and wrist-to-handle distance at two contact moments. The silent 800 × 450 recording is 12.4 seconds at 15 fps, High graphics with Busy streets. The script triggers Enter and Exit near the Grand and controls the camera. It does not reposition the actor or vehicle. This close-up stays parked.
- The separate route check without that flag greeted Dayo, picked up both riders, drove through Marina traffic, released both passengers, exited and bought plantain. The three-car WebGL fixture places Charles beside the test vehicles, then uses normal controls. The close-up is a separate recording from those checks.

The touch regression passed in Chromium with an 820 × 410 viewport. It held acceleration during pickup, attempted to exit with riders present, released both passengers and reset during rear boarding in rain. The timed touch run preceded the last roof and shoe clearance adjustments. The mesh tests and the recorded High close-up include those adjustments. The measured wrist-to-latch distances in that take were 1 mm at frame 25 and about 30 mm at frame 159. These two samples do not establish continuous contact throughout the swing.

### Cabin performance comparison

The previous build at `65a480a` used both earlier packs. The updated build at `307b39a` added the third. Two pairs of runs used `node scripts/benchmark-west-motion.mjs` with Chromium 158, software WebGL, Balanced at 640 × 360 and Busy streets at the Grand. The second pair reversed the order. Each run measured 184 simulation updates and eight forced WebGL readbacks after warmup. All times below are milliseconds.

| Run | Startup | Median update | 95th percentile update | Median frame with readback |
| --- | ---: | ---: | ---: | ---: |
| Previous 1 | 1675.8 | 7.4 | 15.4 | 287.4 |
| Cabin 1 | 1366.0 | 7.5 | 15.3 | 375.6 |
| Cabin 2 | 1627.4 | 7.8 | 15.0 | 296.1 |
| Previous 2 | 1351.9 | 7.1 | 11.7 | 297.9 |

The median simulation cost increased by 0.1 and 0.7 ms in the two pairs. The first pair showed slower readback with the cabin. Readback medians were within 2 ms in the other pair. This fixture measures a stationary hotel scene and includes graphics driver synchronization for readback. It cannot establish frame rates on a phone or isolate the cost of the moving limbs.

## Source inventory and installation

The [original 16-action inventory and public sources](CAST_AND_MOTION.md) remain in use. The second pack contains these eleven newly acquired, motion-only Adobe Mixamo FBX clips. All used 30 fps, binary format, no keyframe reduction and no mesh. Source names below are local filenames for the bake script. Mixamo showed a WebGL warning in the acquisition browser. Verification used decoded tracks and the game runtime. The first Driving download repeated the Exiting Car track and was discarded. The replacement lasts five seconds.

| Mixamo catalogue title | Local FBX stem | Seconds used | In play |
| --- | --- | --- | --- |
| Entering Car | Entering-Car | 2.05–5.35 | Door and torso entry |
| Exiting Car | Exiting-Car | 0.05–2.90 | Door and torso exit |
| Driving | Steer | 0–5 | Driver upper body |
| Sitting Talking | Rider | 2–10 | Passenger upper body |
| Talking, general conversation | Converse | 0–10.26 | Speakers and shoppers |
| Talking On A Cell Phone | Call | 4–12 | Waiting passenger |
| Waving | Wave | 0–0.533 | Charles and hailing residents |
| Terrified | Startled | 0.1–1.8 | Near misses |
| Nervously Look Around | Observe | 0–6.26 | Waiting at crossings and watching disturbances |
| Standing Greeting | Greet | 0.6–3.55 | Response to Charles |
| Walking Backwards, male | Backstep | 0–1.5 | Full-body reverse gait |

For an authorized development copy, unpack the private motion archive at the repository root before starting Vite. The latest archive supplies three ignored .local.json files and installation notes. Back up conflicting local copies. To rebuild the additional file from the listed FBXs use Node 24 and `node scripts/bake-west-actions.mjs /path/to/private/fbx`. The script refuses a conflicting output. Restart Vite or rebuild the local player.

The new actions.local.json has 201,014 bytes and SHA-256 bf7c004f7627a5ae2f1704b3e46278d976fb58d3e0d4f947b15970bf1eba0f31. Do not commit the private bakes, raw FBXs, or local build output. Without the files the same controls work using the public library, reversed walk, procedural gestures and contact solvers. The captured poses require the private build.

## Controller and simulation

- The baker aligns child bone directions in bind space, applies the game facing basis, converts world rotations to parent-local quaternions and stores signed 16-bit keys. The original overlay pack removes root travel. Its door actions use 24 samples per second and other overlays use 15. The cached upper-body tracks blend over the current locomotion, reach or sit action. The gameplay root stays under physics control.
- In the fallback controller the driver and passenger share a timed step, reach, hip drop, seat and door curve. The older private actions can provide separate upper-body takes. The passenger uses the opposite hinge. Seat offsets, wheel grip and handle targets derive from the Creator platform and door geometry. The two-link solver limits reach and restores pre-solve transforms before each new mixer sample. Charles probes the surface under each foot when grounded.
- Street actors retain their identity across pickup and release. A reservation removes the rider from bus queues, foot collisions and normal crowd updates. Reset releases the reservation and closes the doors. NPC bus boarding and alighting interpolate to and from the seat.
- Nearby traffic and horns attract attention and interrupt phone calls. Paired speakers alternate, workers reach across stalls and waiting residents check their surroundings. Deterministic variation uses resident ID, role, temperament and current circumstances. Conditions affect walking pace and phone routines.
- Distant actors sample less frequently. The renderer skips most off-camera skeleton updates past 22 metres, caches fixed ground heights and disposes distant skinned meshes. People in active conversations and immediate danger retain priority. Both motion packs load with the game module.

### Procedural additions and sources

| Action | Implementation | Source |
| --- | --- | --- |
| Right-side front and rear boarding and exit | Mirror upper-body channels, reduce trunk travel and constrain the reaching arm to the active hinge | Existing Enter, Exit and Rider overlays with the public fallback |
| Paired greeting | Right wrists share a target with individual elbow poles, head nods and a short pump | Original two-link IK in encounters.ts and contact.ts |
| Produce purchase and carry | Seller presents a paper bag, the counter supports its transfer, then it follows Charles’s hand | Original geometry and procedural timing in encounters.ts |

Run `node scripts/pack-traffic.mjs` when the original fleet changes. Commit the regenerated rear.json together with any traffic.json changes. Door ranges use index offsets within the packed body before filtering the glass. A player car requests the split at construction. The packed chassis stays intact on street traffic. The same upper-body keys serve both sides, with reflection applied only to the sampled passenger pose. No external motion files were added in this pass.

## Validation and timing

Run `npm run check`. Use `node scripts/benchmark-west-motion.mjs --verify` with Playwright Chromium for the scripted WebGL check. Set WEST_CHROMIUM for a local executable. The harness places Charles beside three cars to isolate entry and exits. It advances the actual simulation with keyboard actions and renders selected frames. The observed vehicles were Market Street Sedan, Highland Cruiser and Traffic Sprint. The harness exercised backward steps, walking, jogging, sprinting, stopping, jumping, landing, interruption, driving and exit. The unit contact test samples seven vehicle platforms and checks finite, reversible joint transforms. It cannot establish perfect visual contact.

Two paired runs of `node scripts/benchmark-west-motion.mjs` used the same environment and hotel starting position with Busy streets, Balanced 640 × 360, Chromium 149 and software WebGL. The baseline restores the island and performance sources at 84c6470. There were 16–18 residents before and 17–19 after. Timings include the new passenger. The final fixed-ground cache and short ground grace interval followed these runs.

| Configuration | Startup ms | Median update ms | p95 update ms | Median render with readback ms |
| --- | ---: | ---: | ---: | ---: |
| Public baseline 1 | 1728 | 9.1 | 54.0 | 435.9 |
| Updated private 1 | 1937 | 12.0 | 19.8 | 656.8 |
| Public baseline 2 | 2161 | 14.8 | 30.5 | 942.3 |
| Updated private 2 | 2358 | 13.0 | 27.9 | 724.0 |

The final rerun with the ground cache, ground grace interval and both packs active recorded 3254 ms startup, 14.4 ms median update, 27.8 ms p95 update and 903 ms median readback. It confirms the later build runs, with no reliable evidence of a speed gain.

Each run uses 184 update-only samples and eight forced readbacks after warmup. Startup increased in both pairs. Update and rendering medians varied in both directions. These runs cannot predict device FPS. A Windows machine with 4 GB RAM and a real phone remain untested.

TypeScript and 174 unit tests passed. A clean checkout without either pack passed 30 targeted tests. The touch driving, hotel suite and front passenger cases passed in Chromium. The suite case initially timed out during context creation and passed in isolation. The passenger case used the on-screen action, held acceleration during boarding, attempted early exit, dropped off a passenger and reset during a second pickup in rain. These were targeted browser runs. The full browser suite was not run.

The 25.67-second silent demonstration uses High graphics, Busy streets, a fixed simulation clock and scripted inputs. External cameras, captions and cuts were used. Traffic and residents continued in the live simulation. The route was captured during the first seven-clip integration before the later four takes, weather, traffic-awareness and grounding adjustments. A subsequent replay checked the route and rendered sampled frames after the additional clips were installed.

### Two-rider verification

Both Vite builds and all 178 unit tests passed. Running nine targeted test files without the private packs passed 34 tests. The Chromium touch case boarded both passengers, held acceleration during handover, attempted a premature driver exit, dropped both off independently, then reset during rear boarding in rain. The scripted WebGL fixture checked three vehicles, a close greeting, an interruption, a purchase, carrying and clearing the parcel on reset. For isolated action checks the fixture positions Charles near the cars, Dayo and Eka. The full browser suite and physical phone checks remain outstanding.

The follow-up recording lasts 31.8 seconds (477 silent H.264 frames, 832 × 468). It uses the private packs. The store exchange uses a generic bag, partly obscured beside Charles’s leg. Riders can stand close to the other door during release.

The same Busy, Balanced 640 × 360 timing harness ran under Chromium 149 software WebGL. Both runs loaded the 16-action Creator pack and 11 additional Mixamo takes. The previous build drew 17–19 people and the new one drew 18–20. One run per build does not establish a speed improvement.

| Timing in ms | Previous private build | Two-rider build |
| --- | ---: | ---: |
| Startup | 3254.3 | 2398.7 |
| Median update, 184 samples | 14.4 | 10.1 |
| 95th percentile update | 27.8 | 24.3 |
| Median WebGL readback, 8 samples | 903.0 | 885.5 |

### Replaying the Grand to Marina route

From the repository root, use `node scripts/capture-west-route.mjs` with Playwright Chromium installed. Set `WEST_CHROMIUM` to override the executable. Pass a **new** directory name to export JPEGs and a trace, for example `node scripts/capture-west-route.mjs west-take`. Keep local exports outside source control. Without a path the script runs the same inputs without saving frames. The trace records the world position, speed, action prompts, both seat states and item count for each frame.

The first pass followed the car ahead too closely. For the second take the script limits speed after leaving Grand Court to 5.2 m/s on the approach to the queue. This change affects the recording inputs only. The release video shows the comparison. Add `--traffic-only` after the new directory name to export only the junction shot. The entire simulation still runs and produces a full trace. The slower replay passed all checks, including 414 frames moving above 0.25 m/s with both passengers seated, both releases and the purchase at Eka’s stand.

The fixture uses the running West Island free-roam controller, High graphics, Busy streets and the Grand spawn. It presses movement and action controls at a fixed 15 Hz, follows the Marina road coordinates with steering input, brakes before unloading, then walks to the counter. Passing traffic, resident motion, physics and wallet updates run in game. The steering helper, camera angles, time compression by cuts, captions and frame selection are for recording only. The cut omits most of a traffic-light wait. Playback rate describes the exported file. For performance measurements use the separate benchmark with no capture or other tests running.

### Animation coverage by gameplay context

| Context | Available now in West Island | Work still open |
| --- | --- | --- |
| On foot | Idle and breathing variants, blended eight-way walk, jog, sprint, backstep, turning, braking, jump and landing. Ground probes adjust the lead’s feet. | Dedicated confident walk, captured lateral runs, stepped terrain, kerbs, full foot locking, walking phone calls. |
| Vehicle | Charles enters at the driver’s side. The front and rear passenger-side seats accept nearby waiting residents. Steering and reversing influence hand and head poses. | Far rear door, route planning around obstructions, mirror and gear actions, motorcycle mounting, fuel and inspection interactions. |
| Social | A close paired handshake and a longer-range greeting, short conversations with alternating gestures, remembered visits, seller response and parcel transfer. | Hugs, full finger contact, friend-specific greetings, argument and apology exchanges, giving cash and general item transfers. |
| Street life | Bus waiting and hailing, simplified boarding, stand work, porter and phone poses, shopping and pedestrian crossings. | Dedicated bus steps and handrails, eating, sweeping, photography, dancing, queue spacing and broader occupational schedules. |
| Reaction | Traffic, near misses, horn attention, turn and recovery overlays. Rain and evening presets influence selected routines. | Persistent moods, coordinated panic or evacuation, obstacle-specific evasive steps, continuous daily schedules and eye animation. |

## Remaining limitations

At most two private passengers can ride at a time. Only the passenger side opens for riders. Drop-off checks ground and available space but cannot guarantee a safe kerb or obstacle-free onward route. The approach uses a short direct path. Door sweep and wheel contact are approximations. Hand, clothing, glass and foot clipping remain possible. Bus entry remains simplified. There is no general object grasp, individual eye or finger tracking, full foot locking, or navigation over arbitrary stairs.

Dedicated lateral motion capture, stair and kerb motion, refuelling, motorcycle interactions, far-side rear boarding, gear shifting, passenger-specific motion capture, hugs, cash handoffs, sweeping, photography and the wider activity list remain open. Weather and lighting presets do not provide a continuous clock or long-term NPC schedules. This work targets West Island free roam. It does not open other districts.
