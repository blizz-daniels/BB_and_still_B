# Kings of Kala district development standard

West Island supplies the shared behaviours. Each district supplies its own places, residents, roads, economy and atmosphere. Expand a single connected neighbourhood at a time. Keep guided areas labelled until a player can actually explore and return.

Use the [West Island transformation formula](WEST_ISLAND_TRANSFORMATION_FORMULA.md) for the historical baseline, district identity proposals, Old Town survey and implementation sequence. Apply the checks below to each connected block.

## Start with the survey

1. Read the master prompt, current tracker, known issues and relevant district notes. Run the current build through the game menu. Record the branch, test results, asset availability and hardware.
2. Inventory actual lots by use, entrances, road links, gates, service points, residents, transport stops and daytime demand. Inspect the generated address list. A building type in the creator catalogue may have zero instances locally.
3. Write a short district brief covering livelihoods, architecture, street trade, transport, infrastructure, nightlife, weather exposure and local sound. Give every new object a purpose. Decide which differences require content and which require a new shared capability.
4. Keep address, household, vehicle and actor identifiers stable. Preserve existing saves, story keys and the distinction between a guided ride and free roam.
5. Implement one block with housing, a way to earn money, food, care, transport, repairs and a return route. Include a crowded junction and a narrow property. Exercise day, rain, dusk and night before extending coverage.

## Shared systems

Paths are relative to src/gameplay/kalos/explore unless noted.

| Pass | Shared rule | What to configure or test locally |
|---|---|---|
| 1. Infrastructure | Use the lot transform, physical footprint and elevation. Batch decorative details. Use colliders for obstructions. | See districtRules.ts, interiors.ts and ../street.ts. Keep signs, wall units and drains clear of glazing, rear exits, queues, kerbs and vault routes. Exclude water, crossings and emergency aprons. |
| 2. Residents | Assign a home, schedule, transport, work or errand and fallback activity. Use one visible representation per person. | westCensus.ts, householdTravel.ts, homeDrive.ts and neighbourScene.ts. Follow a shopper, a commuter and a worker. Check crowd detours, the driver door, travel interruptions and the return home. |
| 3. Vehicles | Feed steering and braking into physics. Preserve impulse, weight, wet grip and component condition. | flow.ts, trafficTyres.ts, roadSignals.ts and ../../vehicles. Test a grade, an offset hit, a blocked lane and a tight bay. Check lights from both front-axis conventions. |
| 4. Businesses | Derive services from actual address kinds. Charge through the existing wallet. Show price and effect before a transaction. | places.ts, venueLife.ts, economy.ts and errands.ts. Try a staffed and unattended counter. Test zero balance, declined service, a second click and interrupted delivery. |
| 5. Player | Distinguish brief reactions from real injuries. Keep every low-resource state recoverable. | recovery.ts and districtRules.ts. Test a pedestrian bump, fall, treatment, meal, rest and fuel exhaustion. Retain a walking route to help. |
| 6. Incidents | Share perception and dispatch. Limit repeated impact reports. Leave a path back to routine tasks. | minds.ts, streets.ts, bystander.ts and responseScene.ts. Check witnesses behind a fence, blocked responders and moving vehicles. |
| 7. Weather | Read one clock and weather state for lighting, traction, shelter, sprays and wet shoes. | climate.ts, weatherFX.ts and daylight.ts. Verify transitions, covered spaces and the period after rain stops. |
| 8. Sound | Use the existing audio context and mixer. Follow listener yaw, distance and enclosure. | ../../../engine/tyron/sound.ts. Listen beside traffic and a service building, close the window, enter a vehicle, pause and return. Test mute. |
| 9. Continuity | Save stable IDs and values. Validate before mutating the live session. Maintain separate actor saves and recovery from the previous checkpoint. | checkpoint.ts and island.ts. Reload a paid order, ongoing job and damaged car. Return across the district boundary. Verify one payout. |
| 10. Performance | Index road samples once. Update nearby actors at high fidelity and pool distant traffic. Release resources when a zone unloads. | streetIndex.ts and roadSignals.ts. Measure frame time and memory over repeated district changes on physical devices. |
| 11. Handoff | Document what shipped, what was sampled and what remains experimental. | Include file paths, exact checks, representative addresses, unresolved failures and whether production changed. |
| 12. Replication | Exercise the shared code with a second district's actual data. | Check the receiving district's local identity and road graph. Passing a geometry test alone cannot qualify a whole neighbourhood for free roam. |

## West Island reference run

Start at Kalos Grand with either lead. Use Map & pause → Game to check resources. Order a meal and finish it at a table. Spend enough to make room for earnings. Find a co-working hub or accountants’ office in Workplaces and take an envelope. Re-pin it from Game after changing destinations. Save on safe ground, close the game and restore the same lead. Deliver to the marked desk and verify the second conversation cannot pay again.

Drive in rain. Check braking, visibility, an oblique collision, bystander reactions and a residential return. Watch from the road through parking and door movement. Repeat with the exit blocked. Walk to a Repair shop under Services and verify the personal car stays where it was parked. Receive treatment at a clinic. Rest at a neighbourhood hotel and confirm a six-hour time change including midnight. The Grand retains its separate check-in.

Travel to Kalagun and return. Verify cash, player state and the returning vehicle. Keep the West Island checkpoint for the return journey. Repeat after forced rain, with both characters and with one unavailable destination. Check that player actions leave no duplicate avatar or abandoned trip. Record any skipped step explicitly.

## Release evidence

Run the normal build and unit tests. Use the authorized private motion setup for the player build. Run the checkpoint and district travel checks through current menus. Never publish private motion tables. Capture a continuous 30-minute session on Android and on the 4 GB Windows target. Include the busiest junction, a populated interior, the coast and two district changes. Record approximate frame rates, worst stalls, memory growth and input responsiveness. Aim for 25–30 FPS on low-end Android and 30 FPS on the minimum PC. These are targets until measured.

For each district record **implemented**, **verified in isolation**, **verified through gameplay**, **device verified** and **deferred** separately. Treat a wrong payout, corrupted save, visible duplicate, impassable essential route or unbounded resource growth as a reason to fix the shared mechanism before scaling it.
