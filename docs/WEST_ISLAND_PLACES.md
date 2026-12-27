# West Island on foot and after dark

## Finding a door

Open **Map & pause**. Choose a category under **Places**, then pin the entrance. The nearest addresses appear first. The coral ring and line mark the doorway and bearing, including when Charles is driving. They show straight-line distance, so follow roads around obstacles. Walk through the twin hinged doors. Use **Order** at a food counter or **Enquire** at a service desk. Orders use the same session wallet and basket as the street sellers.

The free-roam directory is derived from the 600 surveyed lots west of the bridge, with station records taking priority over the original land use. The Grand remains a separate, already playable lobby, lift and room 601. The new floors are procedural public rooms, including residential lobbies. Upstairs flats, private suites and staff-only wings are outside this pass. The desk responses are local dialogue. All public ground floors remain open for exploration.

## Design references

- [Police lobby planning](https://blog.fentress.com/blog/best-design-practices-for-police-station-lobbies) informed the public counter, visitor seating and interview partition.
- [NHS England facilities for same-day emergency care](https://www.england.nhs.uk/wp-content/uploads/2021/05/HBN-15-02-Facilities-for-same-day-emergency-care-ambulatory-emergency-care.pdf) informed the sightlines from reception to waiting seats and screened care spaces.
- [Whole Building Design Guide fire station overview](https://www.wainfleet.ca/sites/24/files/2024-06/FSR-003-2020---Appendix-G---Fire-Station-_-WBDG---Whole-Building-Design-Guide.pdf) informed the watch desk, turnout equipment and bay frontage.
- [Lagos restaurant fit-out](https://myspacedesignng.com/services/restaurant-interior-design/) informed the dining aisles, lighting and separation of service counters from seating.

The geometry, signage and patterns are generated in the game. Neighbourhood blocks share instanced shell geometry. Doors, signs, ramps, furniture and physics stream in by proximity with a wider unloading radius. A local attendant and light pool follow the nearest active interior.

## Taking a vehicle

The red sedan beside Charles remains his starting car. Use F, Enter or the named touch action beside the driver's door. **Steal** takes an unoccupied car. **Hijack** is available at the driver's side below 0.55 m/s with room to exit. Approach a vehicle at a traffic signal. Passengers can still board normally at a bus stop. If a scheduled bus changes hands, its simulated commuter disembarks. Cars taken in free roam remain driveable at their new position until reset. Nearby witnesses react and incidents can be reported in the HUD. This is session state without a pursuit or prosecution system.

The traffic slot retires before creating a dynamic motor with the same model, paint, location and facing. It stays retired across density changes. Scheduled cars have no previous mechanical damage record. The dynamic car starts with a fresh condition. Fixed service scenery becomes two police cars, two ambulance vans and a fire response truck on Creator platforms. These vehicles have markings and lights, with standard driving controls.

[Adobe Mixamo car results](https://www.mixamo.com/#/?page=1&query=car&type=Motion%2CMotionPack) listed Entering Car, Exiting Car and Driving. Hijack and carjacking yielded no named paired take. The site preview required WebGL. The in-game sequence uses the existing private cabin captures where installed and fitted, plus a separate driver and a staged exit before entry. Other models and clean checkouts use the procedural seat and door sequence. No new raw motion is distributed. The driver gives up the seat and becomes a street resident. There is no physical struggle or moving-car stunt.

## Following the light

West Island free roam starts at 15:00. While the simulation runs, 1.35 game minutes pass each second. A full day takes about 17 minutes and 47 seconds. Open **Map & pause → Time of day** to jump to Dawn, Afternoon, Sunset, Evening or Night. Choose **Weather** separately for clear skies or light rain. Resume to see the clock advance. Rain particles stay outside the public rooms.

The sky, water, fog and directional shadows follow the sun and moon. Warm windows, streetlight pools, vehicle lamps and a moving headlight beam help define streets at night. Only three nearby posts use point lights at a time. A broken post loses its light. Evening activity uses the existing resident routines.

## Reproducing the checks

- Run `npm run check` for types and unit tests. The directory tests check 600 distinct addresses, all three stations and 67 food venues. Transfer tests cover the nine scheduled vehicle models and density changes.
- Run `npm run test:e2e -- --workers=1 --timeout=180000 island-play.spec.ts` for the West Island touch browser checks. They cover getting in and out of a car, starting in 601, using the directory and changing time and weather.
- Run `node scripts/west-discovery.mjs paths` to sweep the mounted Rapier controller from outside each entrance to the counter and back. The recorded run cleared all 600 routes. This isolates collision geometry by stepping without the moving crowd and omitting rendering. It does not check every route across town or every furnishing visually.
- Run `node scripts/west-discovery.mjs reel` for the WebGL review frames and trace. Both commands accept a second argument for the output folder and use Playwright Chromium or the executable in `WEST_CHROMIUM`. Hooks are injected only into the test build. The reel uses scripted starts, controls and camera positions. It cuts between sites and accelerates the clock on Grand Court. The 266 frames at ten samples per second measure simulated time, independent of the software renderer's throughput.

The visual pass sampled the three emergency interiors, dining, retail and cinema layouts, vehicle transfers, sunset, night driving and rain. The browser runs used software WebGL and emulated touch input. Physical Android performance remains unverified.
