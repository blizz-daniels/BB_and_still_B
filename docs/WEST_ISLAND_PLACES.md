# West Island on foot and after dark

## Finding a door

Open **Map & pause**. Choose a category under **Places**, then pin the entrance. The nearest addresses appear first. The route follows the district street network and ends at the doorway. Walk through the twin hinged doors. Use **Talk** at a food counter or service desk. Select the priced order to buy. The police desk retains its statement and case controls. Orders use the same session wallet and basket as the street sellers.

The free-roam directory is derived from the 600 surveyed lots west of the bridge, with station records taking priority over the original land use. The Grand remains a separate, already playable lobby, lift and room 601. The new floors are procedural public rooms, including residential lobbies. Upstairs flats, private suites and staff-only wings are outside this pass. The desk responses are local dialogue. All public ground floors remain open for exploration.

## West Island population trial

Start at the Grand at 15:00. Walk inside and turn right for reception. Use **Talk** or **F**, then tap an answer or press **1**, **2** or **3**. Check in, ask for food directions and follow the GPS to Mango Grill house. Walk up to a seated customer to ask about the food. Walk up to the counter to place an order. Leaving conversation range closes the panel. Check-in and repeat greetings last for the session and clear on reset. The suite remains accessible without checking in.

Graphics and street activity are independent. For a device comparison, keep **Street activity** at **Normal** and repeat the same trip with **Balanced** and **High**. For the crowd stress test select **Busy** and **Reset at hotel**. Otherwise population changes take effect away from Charles as he travels. These counts describe the initial outdoor simulation across the island. People riding buses, standing in queues and waiting for lifts are included. Parked cars and indoor casts are separate.

| Street activity | Outdoor people | Traffic vehicles |
| --- | ---: | ---: |
| Quiet | 542 | 215 |
| Normal | 1,911 | 770 |
| Busy | 2,610 | 863 |

The four scheduled bus circuits keep their existing stops. Twenty-four local vehicle circuits cover additional streets. Walkers approach shopfronts and couriers carry parcels. Public rooms draw staff and customers from a local cast. The Grand also has guests and an attendant on the sixth floor. Food venues seat six diners during lunch and dinner, four during other daytime hours and two late at night. Occupancy is chosen on approach and held for the visit.

## Design references

- [Police lobby planning](https://blog.fentress.com/blog/best-design-practices-for-police-station-lobbies) informed the public counter, visitor seating and interview partition.
- [NHS England facilities for same-day emergency care](https://www.england.nhs.uk/wp-content/uploads/2021/05/HBN-15-02-Facilities-for-same-day-emergency-care-ambulatory-emergency-care.pdf) informed the sightlines from reception to waiting seats and screened care spaces.
- [Whole Building Design Guide fire station overview](https://www.wainfleet.ca/sites/24/files/2024-06/FSR-003-2020---Appendix-G---Fire-Station-_-WBDG---Whole-Building-Design-Guide.pdf) informed the watch desk, turnout equipment and bay frontage.
- [Lagos restaurant fit-out](https://myspacedesignng.com/services/restaurant-interior-design/) informed the dining aisles, lighting and separation of service counters from seating.

The geometry, signage and patterns are generated in the game. Neighbourhood blocks share instanced shell geometry. Doors, signs, ramps, furniture and physics stream in by proximity with a wider unloading radius. The nearby interior loads its own people and lights.

## Wanted levels

In this West Island trial the six harbour shields indicate the current response. Blue dots mark nearby standby units, red dots mark pursuing cars, the amber circle marks the last sighting and a green cross marks a responding ambulance. Open **Map & pause → Police reports** to review witnesses, identification confidence and outcomes.

Fifteen cars watch approaches to Grand Court, Marina Drive, Court Avenue, the bridge and other junctions. Patrols need a view of the incident. In daylight the longest sightline is 93 m. The radius falls to 72 m after dark and rain multiplies it by 0.77. Close vehicles can be spotted behind the cruiser. Sustained speeding above 21 m/s (about 76 km/h) through a patrol's view can start a stop. Nearby crews can also recognise a reported car during a search.

| Incident | Case severity | Source |
| --- | ---: | --- |
| Sustained speeding in view of a patrol | 1 | Traffic observation |
| Taking a private parked vehicle | 1 | Witness or patrol |
| Breaking an anchored street fixture while driving | 1 | Witness or patrol |
| Taking an emergency vehicle | 2 | Fleet alarm, with low identification confidence on its own |
| Striking a pedestrian above 3.5 m/s closing speed | 2 | Victim or observer |
| Serious pedestrian impact at 9 m/s or above | 3 | Victim or observer |
| Taking a vehicle from its driver | 3 | Displaced driver |
| Ongoing flight above 5 m/s within 80 m of a pursuing officer | 1 | Patrol sighting |

Charles's own car and re-entering a vehicle he already took produce no theft report. Repeated contacts are filtered. Pedestrian accounts depend on proximity, line of sight, facing, familiarity, daylight and rain. Police can recognize the reported vehicle even with a weak description of the driver.

Every new response starts at one shield, even with several simultaneous reports. Dispatch takes 3.5 seconds for minor incidents and 2 seconds for higher severity. The bar below the shields fills during visible flight. Officers need a matching sighting within 80 m. A stop in range for questioning or losing sight for 1.8 seconds clears progress. Each shield requests one crew of two officers, subject to availability.

| Next shield | Ordinary flight | With outstanding case severity |
| --- | ---: | ---: |
| 2 | 12 s | 9 s |
| 3 | 15 s | 11.25 s |
| 4 | 18 s | 13.5 s |
| 5 | 21 s | 15.75 s |
| 6 | 30 s | 22.5 s |

A reported carjacking has severity three. The first shield appears immediately, and the next two steps use the shorter times while officers see the suspect moving. Further reports can extend the number of shortened steps. The first search countdown depends on the current shield count.

| Shields | Cars requested | Officers | First level drop after loss of sight | Response |
| --- | ---: | ---: | ---: | --- |
| 1 | 1 | 2 | 19 s | Follow and stop |
| 2 | 2 | 4 | 24 s | Backup and wider search |
| 3 | 3 | 6 | 29 s | Lead car can ram, flanking units and jeep backup |
| 4 | 4 | 8 | 34 s | Front interception, SWAT backup and a single jeep roadblock |
| 5 | 5 | 10 | 39 s | Flankers advance, SWAT and jeep can block two lanes |
| 6 | 6 | 12 | 44 s | Shorter recovery between impacts, SWAT and tank roadblock |

Watch for **Roadblock ahead** and a striped marker on the map. Police need a fresh sighting, speed of at least 5 m/s, an open site and a suitably wide road. The approach follows the carriageway. Breaking away onto another street can leave the line behind.

A line holds for up to 23 seconds. Passing it by ten metres, disabling a vehicle with a pulse, leaving the car or entering custody can release it earlier. Officers can then join the pursuit. Dispatch waits at least 27 seconds between lines during the same pursuit. The tank adds a physical barrier to a six-shield response, outside the six crewed cars. Its 6.76 m by 3.75 m hull has a tracking turret.

**EMP warning.** The tank charges for 1.85 seconds with a clear sighting between 9 and 92 metres. Slow to 3 m/s or less to break the lock before release. Once a pulse leaves the barrel it travels straight at 38 m/s. You can turn out of its path. A miss gives you a six-second recharge window from launch. A direct hit stops the engine and transmission. Exit when the wreck comes to rest, then escape on foot or find another car. Resetting free roam restores the starting car.

Cruisers use the driving physics and vehicle damage system. A deliberate contact requires a moving target and a clear approach from behind. Actual chassis contact starts a recovery interval. A reported pedestrian injury can also send a hospital ambulance to the incident. It stops near the scene, flashes its lights and remains for about 15 seconds. A single ambulance call is active at a time.

While driving, stop in view within 16 metres of a patrol. Stay still for four seconds or tap **Yield** or press **Y** once the prompt appears. At the police station, use **Give statement** at the counter while wanted. Vehicle and desk questioning lasts five seconds and releases control in place. No fine or automatic conviction follows.

Breaking contact for 1.8 seconds starts a search. Crews converge on the last sighting and supporting units check nearby road branches. The initial drop uses the table above. Subsequent drops take eight seconds plus two per remaining shield. Another valid sighting restarts the timer. Resetting at the hotel clears active pursuit and retains open cases for review.

The last 24 records are stored locally under `kala.west.cases.v1` independently of campaign saves. Cases stay in memory when storage is blocked or invalid. Weak leads below 50% confidence move from review to unresolved after two real minutes from filing, checked every ten seconds of play. Higher-confidence cases can remain under review. The police desk can report the latest outcome.

### Response verification

Run `node scripts/capture-west-action.mjs emp-probe` to check the lock, direct hit, continued braking, exit and reset. Use `emp-stop` and `emp-dodge` to test cancelling a charge and avoiding a released shot. Use `emp-film` for a staged capture. The fixture advances the dispatch clock with sightings before the drive and checks every intermediate response level. The recording begins at six.

Run `node scripts/capture-west-action.mjs six-probe` with the same browser and animation setup. The fixture stages three patrol cars and Charles’s car at Bridge Approach and files three reports. It advances the dispatch clock through six observed levels before using normal driving, exit and running controls. It checks contact, cars closing around the player, a SWAT and tank roadblock, a jeep, several officers running, arrest, restraint, escort and reset. Use `six-film` to export 15 frames per second with a separate review camera and captions. The private animation bundle and the frames stay out of Git.

Run `node scripts/west-discovery.mjs wanted` with Playwright Chromium installed or set `WEST_CHROMIUM` to its executable. The fixture places Charles beside stopped traffic, invokes the normal takeover and waits without driving. It checks dispatch, pause, a one-car response, automatic questioning, release and hotel reset. No police state or response car is injected.

Run `node scripts/west-discovery.mjs pursuit` to stage a chase at the bridge. The fixture positions the personal car near an existing patrol and supplies incident reports to exercise the highest levels. It checks police sighting, real vehicle contact, six deployed units, response to a separate medical call and a high-speed pass without an injected police report.

## Taking a vehicle

The red sedan beside Charles remains his starting car. Use F, Enter or the named touch action beside the driver's door. **Steal** takes an unoccupied car. **Hijack** is available at the driver's side below 0.55 m/s with room to exit. Approach a vehicle at a traffic signal. Passengers can still board normally at a bus stop. If a scheduled bus changes hands, its simulated commuter disembarks. Cars taken in free roam remain driveable at their new position until reset. Nearby witnesses react and incidents can be reported in the HUD. See [wanted levels](#wanted-levels) for patrol response and case records.

The traffic slot retires before creating a dynamic motor with the same model, paint, location and facing. It stays retired across density changes. Scheduled cars have no previous mechanical damage record. The dynamic car starts with a fresh condition. Fixed service scenery becomes two police cars, two ambulance vans and a fire response truck on Creator platforms. These vehicles have markings and lights, with standard driving controls.

[Adobe Mixamo car results](https://www.mixamo.com/#/?page=1&query=car&type=Motion%2CMotionPack) listed Entering Car, Exiting Car and Driving. Hijack and carjacking yielded no named paired take. The site preview required WebGL. The project distributes no raw motion from the store.

## Paired motion

Approach the driver's side while traffic is stopped, with room beside the car. Choose **Hijack** once. Charles steps to the handle, draws the door open and reaches for the driver's arm. The driver turns, braces and takes a recovery step outside. Charles goes through the open doorway, pulls it shut and takes the wheel. The driver rejoins the local crowd. The tricycle uses its existing open-cabin transfer.

The unarmed movement is original procedural animation. The multi-angle timeline previews of [Motion Cast’s demonstration](https://www.youtube.com/watch?v=E0C5cm9kL_w) informed the staging. No Motion Cast poses, mesh, footage or animation files are embedded. Where the existing private cabin pack is installed, its entry and exit clips supply the underlying seat movement. The standard build uses a procedural pivot with staggered steps.

- The approach, contact and recovery share 3.68 seconds. The hinge stays open across the ownership change. Ordinary entry, passenger boarding and voluntary exit retain independent door timing.
- Two-link inverse kinematics places the wrist at the moving handle and then toward a point on the driver's upper arm. The second hand reaches for the forearm. Foot placement follows the vehicle heading. Bone lengths stay fixed.
- An occupied landing blocks the initial request. Loss of balance, excessive vehicle motion or a blocked approach interrupts automatic boarding. The driver can finish getting clear. Reset discards the temporary car and restores the street population.

Run `node scripts/west-discovery.mjs takeover` to capture 135 WebGL samples and a JSON trace under `test-results/west-takeover`. The fixture places Charles beside stopped traffic, sends a single action, advances the game at 15 samples per second and applies throttle at the end. The production camera supplies the view. Checks cover door continuity, changes of control, root displacement and reset. The fixture uses test-only hooks. Its wall time is not a device frame-rate measurement.

### Sedan review

Both WebGL runs transferred control after the driver's recovery step, reached 22 km/h and reset cleanly. Each sampled 135 frames with one opening and one closing. The largest wrist-to-latch gap across eight full-contact samples was under 3 cm in both runs. Across six upper-arm contact samples the maximum wrist-to-target gap was under 1 cm with the cabin clips and about 4 cm without private clips. These distances measure joint targets in one sedan, not surface contact or clearance across the fleet. The fallback run also paused mid-action and checked that the timeline stayed still.

The shared demonstration uses the installed cabin clips and scripted inputs. It cuts from the door closing to a cropped half-speed replay. A nearby bus partially occludes the chase view after boarding. These software WebGL runs do not establish performance on physical phones.

## Following the light

West Island free roam starts at 15:00. While the simulation runs, 1.35 game minutes pass each second. A full day takes about 17 minutes and 47 seconds. Open **Map & pause → Time of day** to jump to Dawn, Afternoon, Sunset, Evening or Night. Choose **Weather** separately for clear skies or light rain. Resume to see the clock advance. Rain particles stay outside the public rooms.

The sky, water, fog and directional shadows follow the sun and moon. Warm windows, streetlight pools, vehicle lamps and a moving headlight beam help define streets at night. Only three nearby posts use point lights at a time. A broken post loses its light. Evening activity uses the existing resident routines.

## Reproducing the checks

- Run `npm run check` for types and unit tests. The directory tests check 600 distinct addresses, all three stations and 67 food venues. Transfer tests cover the nine scheduled vehicle models and density changes.
- Run `npm run test:e2e -- --workers=1 --timeout=180000 island-play.spec.ts` for the West Island touch browser checks. They cover getting in and out of a car, starting in 601, using the directory and changing time and weather.
- Run `node scripts/west-discovery.mjs paths` to sweep the mounted Rapier controller from outside each entrance to the counter and back. The recorded run cleared all 600 routes. This isolates collision geometry by stepping without the moving crowd and omitting rendering. It does not check every route across town or every furnishing visually.
- Run `node scripts/west-discovery.mjs reel` for the WebGL review frames and trace. Both commands accept a second argument for the output folder and use Playwright Chromium or the executable in `WEST_CHROMIUM`. Hooks are injected only into the test build. The reel uses scripted starts, controls and camera positions. It cuts between sites and accelerates the clock on Grand Court. The 266 frames at ten samples per second measure simulated time, independent of the software renderer's throughput.

The visual pass sampled the three emergency interiors, dining, retail and cinema layouts, vehicle transfers, sunset, night driving and rain. The browser runs used software WebGL and emulated touch input. Physical Android performance remains unverified.

## Foot pursuit and booking

Leave the vehicle and break sight to escape. Patrols follow the last report and need a matching description to close in. A stopped crew tests both sides of its car for clearance. At one and two shields, one officer gets out. At three or more both can leave if the doors are clear. Use **Y** or **Yield** within eight metres to offer surrender. If Charles keeps moving the officer needs to catch him on the ground.

Both paths bring Charles through restraint, escort, rear boarding, road transport, exit and reception at Lagoon Marine Police. Booking advances the clock by 30 game minutes and leaves the report in the case history with its original evidence. At levels four through six the desk supervises a twelve-second hold. Wait for free release or use **B** to post ₦250 and collect it on the next inquiry at the police desk. This wallet lasts for the current session. A field release after a blocked route leaves the case under review.

Run `node scripts/capture-west-action.mjs probe` with Playwright Chromium or set WEST_CHROMIUM. The fixture stages a service car near the station and drives the controller. The game handles reporting, dispatch, capture and the journey. Use `film` for JPEG frames, or `bond` to force level four **after** capture and exercise early release. Film mode uses a 10 Hz capture clock, observer framing, a reduced view distance and a compact readout from the game state. Body and vehicle simulation use the regular fixed step.

## Traversal

Use Space or the jump button near a solid obstacle. The label changes for supported geometry. While hanging, move sideways to shimmy, jump again to pull up or hold back to drop. Sprint into a leap for automatic rolls on clear moderate landings. Tall or obstructed surfaces retain the ordinary jump and collision rules.

Run `node scripts/capture-west-action.mjs actions-vault-film` for a Grand Court test with temporary barriers, platforms and a responding unit. The fixture sets the unit's initial parking location and supplies a report. The normal pursuit controller handles the officer.

## Close combat

Tap J for jab, cross and hook. Hold K to build power and release for a heavy strike. L covers, Q evades, U kicks, H clinches and I pushes. Tap J during the counter window after a cover or dodge. A sprint can turn the first jab into a rush. Attacking a pedestrian can produce a witnessed assault case. The nearest opponent responds while nearby residents react. Knockdowns use the same physical balance and get-up controller as traffic impacts.

Run `node scripts/capture-west-action.mjs actions-fight-film` for a reproducible Grand Court exchange. An existing walker starts facing Charles and key presses are timed. Contact, defence and recovery use the live controllers.

## Equipment and touch controls

On foot, tap **Actions** to replace the right pad with combat controls. **Explore** restores interaction and vehicle controls. **Switch** cycles through all devices. **Stow** removes equipment. Aim and fire use separate pointers. Drag on the scene to look around and set sensitivity in the map menu. Keyboard users can cycle with V or select by number. Use Z to aim, C to lower the stance, J to fire, N to recharge and X to holster.

| Key | Equipment | Action |
| --- | --- | --- |
| 1 | Street Bat | Two-handed swing |
| 2 | Training Baton | Short, quick strike |
| 3 | Pulse Knuckles | Powered contact |
| 4 | Spark Pistol | Single pulses |
| 5 | Photon Carbine | Rapid pulses while held |
| 6 | Arc Blaster | Hold to charge a slower bolt |
| 7 | Gravity Driver | Push in the shot direction |
| 8 | Mist Launcher | Obscure sight for several seconds |
| 9 | EMP Bazooka | Charge and interrupt nearby simulated vehicle controls for 4.5 seconds |
| 0 | Echo Cannon | Radial impact wave |

The dominant palm owns the model. An additional grip guides the supporting arm. Effects share geometry and expire, with a limit of 76 active pieces. An aim ray sets the desired direction and the muzzle path is checked separately for obstruction. Discharges require witnesses to create a disturbance report. Mist affects the same sight checks used for reports and pursuit.

## Reproducing the field tests

Run `node scripts/capture-west-action.mjs actions-gear-film` for the Grand Court equipment run. A service vehicle is parked on the test line for the EMP check. Use `actions-mix-film` for a continuous run from a pedestrian encounter through a vault, service car theft, pursuit, exit and surrender. That fixture places a barrier, a parked vehicle and a resident at the start. The assault report and subsequent police actions are generated by gameplay. A case ending in booking is covered by the separate arrest test.

The tests use a fixed capture clock with scripted controls, selected observer angles and a compact state overlay. They render the West Island controller in software WebGL with reduced shadows, 576 × 324 output and ten captured frames per second. Audio is omitted. Playback files append a half-speed review. Capture rate does not measure real-time performance. The private motion packs in the development workspace are used when available. No new external motion files are required.
