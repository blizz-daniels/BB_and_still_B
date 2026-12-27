# West Island on foot and after dark

## Finding a door

Open **Map & pause**. Choose a category under **Places**, then pin the entrance. The nearest addresses appear first. The coral ring and line mark the doorway and bearing, including when Charles is driving. They show straight-line distance, so follow roads around obstacles. Walk through the twin hinged doors. Use **Order** at a food counter or **Enquire** at a service desk. Orders use the same session wallet and basket as the street sellers.

The free-roam directory is derived from the 600 surveyed lots west of the bridge, with station records taking priority over the original land use. The Grand remains a separate, already playable lobby, lift and room 601. The new floors are procedural public rooms, including residential lobbies. Upstairs flats, private suites and staff-only wings are outside this pass. The desk responses are local dialogue. All public ground floors remain open for exploration.

## Design references

- [Police lobby planning](https://blog.fentress.com/blog/best-design-practices-for-police-station-lobbies) informed the public counter, visitor seating and interview partition.
- [NHS England facilities for same-day emergency care](https://www.england.nhs.uk/wp-content/uploads/2021/05/HBN-15-02-Facilities-for-same-day-emergency-care.pdf) informed the sightlines from reception to waiting seats and screened care spaces.
- [Whole Building Design Guide fire station overview](https://www.wainfleet.ca/sites/24/files/2024-06/FSR-003-2020---Appendix-G---Fire-Station-_-WBDG---Whole-Building-Design-Guide.pdf) informed the watch desk, turnout equipment and bay frontage.
- [Lagos restaurant fit-out](https://myspacedesignng.com/services/restaurant-interior-design/) informed the dining aisles, lighting and separation of service counters from seating.

The geometry, signage and patterns are generated in the game. Neighbourhood blocks share instanced shell geometry. Doors, signs, ramps, furniture and physics stream in by proximity with a wider unloading radius. A local attendant and light pool follow the nearest active interior.

## Taking a vehicle

The red sedan beside Charles remains his starting car. Use F, Enter or the named touch action beside the driver's door. **Steal** takes an unoccupied car. **Hijack** is available at the driver's side below 0.55 m/s with room to exit. Approach a vehicle at a traffic signal. Passengers can still board normally at a bus stop. If a scheduled bus changes hands, its simulated commuter disembarks. Cars taken in free roam remain driveable at their new position until reset. Nearby witnesses react and incidents can be reported in the HUD. This is session state without a pursuit or prosecution system.

The traffic slot retires before creating a dynamic motor with the same model, paint, location and facing. It stays retired across density changes. Scheduled cars have no previous mechanical damage record. The dynamic car starts with a fresh condition. Fixed service scenery becomes two police cars, two ambulance vans and a fire response truck on Creator platforms. These vehicles have markings and lights, with standard driving controls.

[Adobe Mixamo car results](https://www.mixamo.com/#/?page=1&query=car&type=Motion%2CMotionPack) listed Entering Car, Exiting Car and Driving. Hijack and carjacking yielded no named paired take. The site preview required WebGL. The in-game sequence uses the existing private cabin captures where installed and fitted, plus a separate driver and a staged exit before entry. Other models and clean checkouts use the procedural seat and door sequence. No new raw motion is distributed. The driver gives up the seat and becomes a street resident. There is no physical struggle or moving-car stunt.
