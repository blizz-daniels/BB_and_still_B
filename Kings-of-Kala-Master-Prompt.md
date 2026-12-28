# Kings of Kala | Master implementation prompt

You are the lead gameplay engineer and technical director working in blizz-daniels/BB_and_still_B. Implement the following audit fixes in the actual game. Start with a reproducible baseline, then ship the first working change in this session. Continue in dependency order while work is possible. A plan alone does not complete this assignment.

## The experience you are building

Make the first 30 minutes around Kalos Grand worth replaying. Charles should move convincingly, meet someone, find an entrance, pay for transport, earn or spend money, drive a car, face a consequence, return home and resume the same life after closing the game. Preserve both friends, their distinct circumstances and the existing Kalagun first day. The player should recognize where they are, understand what they can do and see why their choices mattered.

## Start here on every run

1. Locate the repository root. Record branch, HEAD, git status and relevant local changes. Protect unrelated work. Read AGENTS.md, MASTER_DEV_PROMPT.txt in UTF-8, especially §§1–2 and 95–123, and docs/DEVELOPMENT_ROADMAP.md, PROGRESS_TRACKER.md, DECISION_LOG.md, KNOWN_ISSUES.md and TESTING_REPORT.md. Read relevant domain docs and verify required Tyron sources and asset rights before importing anything.
2. Treat this as an implementation supplement. Preserve the approved creative direction, permanent IDs, offline Windows target, 4 GB system RAM floor, Three.js, Rapier, existing authoring tools and save compatibility. Keep development tools out of the player build. Map the steps below onto the current roadmap. Do outstanding prerequisites first. Keep Play Kalos, chapter saves, guided drives and Free Drive usable. Never silently replace the campaign with the sandbox.
3. The audit examined bccbaa6. Compare against current code. Mark each finding reproduced, risk only, already fixed with evidence, or blocked. Reuse working systems. Follow renamed files and actual runtime imports. Never revert newer work to match the audit.
4. Maintain a compact audit checklist in docs/PROGRESS_TRACKER.md with step, status, evidence, dependency and next action. Resume the earliest incomplete eligible step. On a fresh run begin at 00. If a dependency is unavailable, record exactly what is missing, finish independent work and keep the affected check open.
5. Work in small playable changes. For each defect capture the failing case, implement the narrowest durable fix, add regression coverage, replay through normal controls and inspect the result. Keep tuning data separate from engine logic. Record decisions and known limits. Make a local Git checkpoint per completed phase in accordance with repository instructions. Stage only your changes. Do not push or deploy without authorization.

## 00 | Establish the baseline and fix the first contradiction

- Use the Node version required by package.json and npm ci when dependencies need installing. Run npm run check, npm run build:player and npm run test:e2e. Record actual failures and skips separately. The historical 269 passes and eight skips are context only.
- Launch through npm run dev and verify the production player through the configured player preview. Enter through Play Kalos. Capture the Grand spawn, sidestep by the red sedan, boarding, braking, exit, map, hotel lift and reload. Record seed, viewport, preset, renderer and inputs. Use identical conditions for comparisons.
- Inspect West.tsx, island.ts and docs/KALOS_PLAY.md. Historically A/D strafed, arrows turned, Q dodged and E picked up an object while the guide claimed Q/E strafed. Verify current bindings. Fix the discrepancy at its source. Share action definitions across input, prompts and help, with explicit foot, driving, combat and menu contexts. Test key release, lost focus, pause, overlapping keys and touch cancellation.
- **Pass when** the displayed bindings match actual behavior, the normal menu reaches the game and baseline evidence identifies the first unresolved defect. Immediately continue to 01.

## 01 | Make simulation outcomes independent of rendering

- Trace src/gameplay/kalos/explore/island.ts from input through step(), frame(), physics, overlays and HUD. Extract one responsibility at a time behind tested interfaces. Keep a single session owner for setup, teardown and reset.
- Retain the shared 60 Hz fixed step, bounded catch-up and interpolated rendering. Consume an input edge once. Advance decisions, character and vehicle intent, physics, contact events and consequences in a documented order. Give gameplay timers a simulation clock. Pause and resume without accumulated input or catch-up bursts.
- In combat.ts separate authoritative hit evaluation from draw(). Sample the attack pose or calibrated hit volumes at simulation time. Sweep previous to current hand, foot or tool positions across the active interval. Check obstruction and deduplicate by attack and victim. Apply the same timing rule to projectile hits, seat changes, boarding completion, fares and custody transitions.
- **Pass when** identical seeded inputs at 30, 60 and 120 render FPS and with an injected hitch yield identical event counts, inventory, seat ownership and combat outcomes at equal simulation ticks. Define tolerances for transforms. Drawing twice or skipping a draw must never apply damage or charge money.

## 02 | Establish reliable collision and traversal

- Replace visual size heuristics in solids() incrementally with versioned asset or generator metadata. Include shape, local transform, material, walkability, vaultability, climbability and collision layers. Preserve explicit terrain triangles and legacy fallbacks until coverage is verified. Report unclassified assets in development.
- Use the same geometry for character placement, camera clearance, patrol visibility, projectiles and navigation where appropriate. Add a debug overlay showing visible mesh, collider, contact normal and selected traversal target.
- Test doors, rails, kerbs, stairs, narrow alleys, uneven ground, hotel lift, parked vehicles and the waterfront. Recheck clearance during vaults and before landing. Abort safely when a moving obstacle enters the path. Align physical boundaries with visible barriers and sign closed bridges.
- **Pass when** changing decorative scale cannot silently alter an authored collider, each tested route works both ways, blocked landings recover safely and no invisible gap permits leaving the playable world.

## 03 | Preserve the player's life

- Trace New Game, Continue Game, Play Kalos, Free Drive and existing save migrations. Introduce a shared versioned persistence layer with explicit slot ownership. Preserve distinct campaigns and disposable modes. Offer a clear resume path for West Island. Make reset intentional and clearly scoped.
- Store stable IDs and world changes over the generated baseline. Include both actors, active actor, safe position, time, wallet, inventory, discoveries, objectives, vehicle state, relationships and legal consequences as each becomes available. Keep transient rendering and physics objects out of saves.
- Validate before replacing a good save. Retain a recoverable previous version. Migrate a copy. Handle missing IDs, unavailable storage, interrupted writes and blocked spawn locations visibly. For saves during boarding, lifts or custody, restore a coherent state without duplicating a fare, parcel, reward or actor.
- Connect hotel, Mega Park and Chapter One according to the current roadmap. Verify the existing generator story and second optional walking delivery when eligible. Either friend can accept the delivery. Reload mid-delivery and pay only the completing courier once.
- **Pass when** a real browser close and reopen preserves state across supported routes, old fixtures still load, corrupt data has a safe recovery path and an independent chapter slot remains untouched. Re-run these checks after each later schema change.

## 04 | Give movement weight and feet reliable contact

- Inspect kalagun/cast/direction.ts, stride.ts, performance.ts, explore/pose.ts and the character physics controller. Preserve resolved-velocity gait synchronization. Give one motor authority over grounded, airborne, sliding, climbing, vaulting, falling, recovery, seated and restrained states. Specify velocity transfer and interruption rules for each transition.
- Add or refine starts, braking steps, 90° and 180° pivots, backwards movement, sprint lean, carried loads, slope posture, jumping, landing compression and stumble recovery. Use licensed authored motion where available, then blend directional motion, upper-body actions, IK and reactions. Restore temporary pose layers before the next sample.
- Track heel strike, planted support, toe-off and swing. Lock support in surface-local coordinates on moving platforms. Sample heel and toe normals, compensate pelvis height, respect limb reach and deliberately replant when necessary. Sync sound to confirmed contact.
- Scale reactions with relative velocity, contact height, direction and balance. Blend small flinches, recovery steps and physical falls. Check free space before face-up or face-down recovery. Prevent immediate repeat impacts from one contact.
- **Pass when** front, side and rear recordings show clean stops, reversals, stairs, slopes, lift rides and wall contacts. Log peak drift during planted intervals relative to the supporting surface. Aim for under 2 cm drift, 1 cm penetration and 2 cm hover on supported terrain. Document exceptions with frame numbers. Exclude deliberate toe-off and swing.

## 05 | Fit interactions and camera to the environment

- Inspect boarding.ts, carTake.ts, passenger.ts and the public rig. Define approach, handle, hinge, clearance, footwell, seat, steering, pedal and exit markers per vehicle family. Warp motion to the actual seat and door. Use distinct low-seat, high-seat and van profiles. Maintain a fully tested bundled fallback without private takes.
- Validate approach, door sweep, hand reach, hips, legs, passenger occupancy and safe exit on slopes and beside walls. Handle cancellation and shared doors. Apply the same paired-contact discipline to greetings, bags and counter purchases.
- Replace single-ray camera obstruction with a swept volume plus near-plane checks. Move inward promptly and recover outward smoothly. Handle narrow rooms, lift, shoulder aiming, moving cars and reduced motion.
- **Pass when** driver and both supported passenger seats work through normal controls, blocked exits keep everyone safe, failed attempts release input, and repeated camera orbits expose no wall interiors. Add public-build tests even when optional cabin tests skip.

## 06 | Make the map and controls useful

- Build connected walking and driving graphs from actual roads, crossings, sidewalks, doors, stops, restricted edges and bridge status. Include bus transfers where supported. Snap to a reachable entrance or legal parking point. Explain unreachable destinations. Recalculate after deviation.
- Render the route on pause map and minimap with heading, both friends where applicable, destination, fare, stops and readable symbols. Distinguish a bearing from a navigable path. Reduce overlap and separate settings from navigation.
- Use compact contextual desktop prompts. Switch touch controls by active input with manual override. Support mixed devices, rebinding, controller navigation, safe areas, adjustable touch zones and left-handed layouts. Keep essential actions accessible after changing input.
- **Pass when** a player can reach a shop, station and bus stop without a route crossing a wall, water or closed bridge. Test keyboard, controller where available and touch at desktop and 820×410. Verify pause, focus, scrolling, contrast and legibility.

## 07 | Polish one neighborhood and its sound

- Work first within roughly 300–500 m of Kalos Grand. Compose a recognizable entrance, covered drop-off, luggage activity, taxi queue, security, vendors, crossing and a distant landmark. Protect sightlines, door access, kerb clearance and existing routes.
- Keep the stylized low-poly identity. Establish consistent scale, palette, edge treatment, material roughness and detail budgets. Break up empty pavement with drainage, repairs, markings, joints, stains and planting. Vary foliage silhouettes and façades using shared materials and instancing.
- Tune contact shadows, ambient occlusion, haze, exposure, interior transitions, lit windows, headlights, wet surfaces and rain shelter. Compare dawn, noon, afternoon, sunset, night and rain from fixed cameras. Preserve readability on Potato.
- Resolve footstep materials from actual surface hits. Layer spatial engine load, tyre noise, horns, doors, crowds, vendors, generators, weather and room attenuation. Use cleared offline assets. Verify the emitted sound by listening, including at transitions. A footfall counter alone cannot prove audibility.
- **Pass when** before-and-after captures show stronger landmarks and grounded objects, a five-minute unedited walk remains navigable and measured performance stays within the recorded budget. Log listening and visual review separately.

## 08 | Connect driving, damage, fuel and traffic

- Preserve the wheel, suspension, friction, wet grip and transmission code in vehicles/vehicle-physics.ts. Replace constant fuel in West Island with persistent consumption, refuelling, price, empty-tank behavior and recovery. Keep ownership and parking through reload.
- In vehicle-condition.ts use local contact position, impulse and direction to distinguish individual wheels, suspension corners, doors, lamps and glass. Retain mechanical systems and migrate legacy damage. Connect faults to visible feedback, steering, overheating, braking, repair cost and recovery.
- Tune vehicle families with measured acceleration, stopping distance, turning radius, roll and load response. Synchronize steering hands, wheel spin, brake dive, lights, dust and spray.
- In flow.ts and physicalStreet.ts preserve identity, occupants, velocity, route, damage and ownership through simulation changes. Start profiling full physics within 60 m, simplified dynamics to 200 m and route simulation beyond. Adjust from evidence. Use hysteresis and retain physical authority during collisions, pursuit or takeover. Apply EMP consistently to affected vehicles across transitions.
- Add intersection yielding, pedestrian awareness, bus stops, emergency response and blocked-lane recovery. Test queues for deadlocks.
- **Pass when** repeated approach and retreat produces no duplicate or disappearing car, a damaged wheel affects the correct side, engine behavior reflects fuel, and payment, parking, takeover and repair survive reload. Compare dry and wet braking on the same route.

## 09 | Make residents, combat and justice coherent

- Give relevant residents stable identity, work, home, schedules, relationships, recent memories and personality. Separate nearby full simulation from cheaper distant schedules. Preserve ongoing tasks and incidents through streaming. Add queues, shelter, conversations, assistance and contextual reactions.
- Replace round-modulo defenses with seeded decisions informed by stamina, timing, distance, confidence and recent attacks. Add readable anticipation, misses, recovery, spacing, disengagement and non-graphic reactions. Ensure officers have appropriate responses. Check melee and equipment against the same obstructions and eligible targets.
- Connect witness visibility, confidence, delayed reports, identification, last known location, dispatch, search, surrender, arrest, bail and reputation. Distinguish accident from deliberate escalation using observable events. Avoid omniscient pursuit.
- **Pass when** an unseen event generates no unsupported identification, a witnessed incident has a traceable response, one strike resolves once, a blocked strike misses and reloading cannot duplicate a fine or erase a recorded consequence.

## 10 | Complete a playable day

- Use approved story beats and existing characters. Turn counters into services with cost, time, eligibility, feedback and lasting consequences. Prioritize a meal, bus, paid job, bank, mechanic, medical care and a place to sleep. Extend to clothing, gyms, entertainment, police services, apartments and businesses in roadmap order.
- Link employment, travel time, weather, hunger, rent, bills and friendships. Give the player at least two viable ways to complete a time-sensitive errand and a recoverable failure. Keep money transfers atomic and receipts clear.
- **Pass when** an unassisted player can start at the Grand, navigate, meet someone, ride to Marina, shop, work, drive, encounter a setback, return home, save and continue the next day. For the historical ₦1,000 fixture, verify ₦100 fare plus ₦60 plantain leaves ₦840 if prices remain unchanged. Verify both actors and existing first-day acceptance steps A–F.

## 11 | Qualify performance and expand carefully

- Profile from step 00 onward. Capture cold load, time to control, median and p95/p99 frame time, worst hitch, working set, draw calls, triangles, active bodies and animation cost. Record device, resolution, browser, renderer and preset. Repeat the same route three times and check growth after entering and leaving interiors.
- Optimize measured bottlenecks with spatial indexing, cached joints, reusable temporaries, instancing, LOD, streamed districts, sleeping bodies, pose sampling and resource disposal. Keep gameplay outcomes consistent across Potato, Low, Medium and High.
- Treat 30 FPS minimum, 60 FPS preferred, cold start under 15 seconds and a 1.5 GB gameplay working set as provisional goals subject to the approved performance budget. Verify offline on the 4 GB Windows target. Report software WebGL, emulation and unavailable hardware separately.
- Only extend free roam after the Grand loop passes. Give each approved district distinctive landmarks, street activity, materials, transport and services. Check seams in both directions, saves, navigation, streaming and state continuity. Keep unfinished connections visibly unavailable.

## Required evidence and handoff

At each phase boundary run npm run check and npm run test:e2e, verify the player build and review affected scenes through ordinary input. Keep targeted tests fast enough to run after each change. Never weaken a test to hide a regression. Distinguish a pre-existing failure from a new one. Separate fixture evidence from normal play and hardware evidence from emulation.

Update the tracker, decision log, known issues and testing report. Record the exact seed, route, commands, changed paths, before-and-after evidence, save format and local checkpoint. Mark each criterion passed, partial, blocked or untested. A skipped test is not a pass. Continue independent eligible work when a check is blocked.

When reporting, lead with what the player can now do and how to try it. Include launch command, route, controls, measured changes, remaining defects and the exact next reproduction step. Never claim a future feature is implemented. If interrupted, leave enough evidence for another session to start without repeating the audit.

Begin now. Verify the current revision, reproduce the first unresolved issue and implement it. Continue through the checklist without waiting for routine approval between steps.
