# West Island | Independent pursuits

This update supersedes the scripted police sequence in WEST_PATROL.md. Use **one** patch with the existing game and its asset setup.

- From-Patrol.patch applies to the previous Patrol checkpoint 0a2d4e4.
- West-Island-Pursuit.patch applies to the original 65091db6654384448f8a3b92ea31739d3e364aa3 source snapshot (local baseline 4422c74) and includes the intervening population work.

Run `git apply --check PATCH` then `git apply PATCH` using the chosen filename. On an unchanged tree, undo with `git apply -R PATCH`. Private assets are excluded. Launch `npm run dev` and open `/?population=district&inspect=1#play` with a test save. The ordinary production launch retains the existing rollout settings. Dispatch remains infrequent. An active scene near the camera reports its subject, objective, roles and contact counts in the game canvas dataset.localResponse.

## People and intentions

| Driver | Prior incident | Objective |
|---|---|---|
| Nnamdi Obi | A former valet took a guest's car | Meet a buyer on Yacht Club Lane |
| Bayo Johnson | A courier fled a stop with stolen phones | Reach a contact at Palm Circus |
| Kayode Garba | A runner took a shop's payroll bag | Meet his brother at South Quay |
| Chike Okafor | A former guard took a hotel lockbox | Deliver it on Seaview Road |

The theft and prospective handoff are backstory. Each encounter starts with a pursuit. Driver risk, weapons, destination, randomized decisions, current positions, road width, sight lines and nearby obstructions affect what follows. The initial position is sampled from West Island streets. The GPS graph estimates remaining distance for steering choices. No turn list or fixed stopping point is assigned. Cars steer independently. One officer tries to close the gap while the other can aim ahead to intercept. They can lose the driver.

The driver may try the pavement, reverse, stall, leave a damaged car, run, surrender or use the car as cover. Officers look for firing positions and can move around vehicles. Shots consume the suspect's ammunition or increase pressure. They do not apply damage to Charles, Reggie or civilians. A surrender requires an officer to get within reach before restraint. The dispatch remains separate from the player wanted record.

## Scope and reproduction

- The ambient cars use kinematic footprints, steering and contact checks. Hard impacts crumple individual panels, scatter temporary fragments, produce smoke and reduce performance. Nearby physics vehicles can receive an impulse and condition damage. Lightweight traffic and buildings do not have full physical destruction. Static sweep accuracy depends on streamed geometry. Off-camera simulation has less collision detail.
- Complex obstructions can delay movement or arrests. An unresolved incident can retire after 170 seconds once out of view. The original Patrol save can resume from an approximate road position. New saves include actor state and the decision generator.
- The video uses the engine renderer with a simplified street and controlled obstacles. It compares two runs from the same initial state and separately tests a hard stop and a disabled vehicle. It compresses time between examples. The full district and Android hardware were not filmed.
- Run `npx vitest run tests/unit/west-pursuit.test.ts tests/unit/west-bystander.test.ts` for reproducible checks. The fixtures inject traffic or immobilize a vehicle and let the same decision code run. The production build and test summary are recorded in Verification.txt.
