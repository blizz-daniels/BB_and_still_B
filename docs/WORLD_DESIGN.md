# World design

## West Island street activity

The Grand, Shore, Palm and Club circuits spread traffic across the island. The Grand line runs through South Quay and Yacht Club Lane to leave the coastal road clear for Shore. Palm Circus and the eastern garden streets have shorter services. Drivers wait for both directions at crossings, yield at shared bends and can use available kerb space around a stationary obstruction on selected wide roads.

Pedestrian routes follow the verges and avoid cutting across junctions. Staff, jogging groups, shoppers, commuters, sellers and people carrying goods share the streets. The [West Island handoff](kalos-handoff/15-west-island.md) records the service map, controls and reset totals. The causeways and Lagoon Bridge stay closed in free roam.

## West Island light and materials

The warm interior at Kalos Grand uses lit pendants, gold fittings and a softly reflective lobby floor. The exterior uses a warm sky, road surface variation, highlights on car paint and glass, and cooler shade. Both WebGL settings use the same geometry, collision, car handling and hotel access. See the [controls and graphics options](kalos-handoff/15-west-island.md).

## Inside Kalos Grand

The hotel's public entrance faces Grand Court. A brass floor inlay runs between the double doors and the lift, with a lounge and reception on opposite sides. Upstairs a green runner connects suites 601–604 with the same shaft. Charles starts in 601 when the player chooses the hotel-room restart. See the [walkthrough](kalos-handoff/15-west-island.md).

## West Island at Kalos Grand

[The West Island pilot](kalos-handoff/15-west-island.md) starts beside the hotel forecourt. Explore the shore road, Palm Circus and Marina Drive on foot or by car. Public service vehicles stay on their aprons. The coast and bridge limits separate the playable streets from future areas. The guided rides still cross the capital.

## The hills of Kalagun

[First Avenue](kalos-handoff/14-kalagun.md) enters from the west and dips into New Haven before rising towards the eastern hills. The northern and southern bypasses meet the eastern link beyond the built-up streets. The outer roads pass through wooded land. New Haven retains the apartment on Road 8, the motor park and its service buildings.

## Crossing from Kalos to Kalagun

The [Kalagun Expressway](kalos-handoff/13-expressway.md) leaves the Eastern Ring through Kalos East Toll. Dense forest breaks at a ranger post, the river bridge and roadside food stalls before the Kalagun gateway. The drive continues into New Haven and ends facing Charles and Reggie’s gate at 12 Road 8.

## Emergency services in every district

Every district gets its own police station, fire station and hospital. All eight current capital districts and New Haven in Kalagun have these facilities. Owunara also has a separate local vigilante office. See the [site register and map controls](kalos-handoff/11-emergency-services.md). Apply the same coverage to each new district.

### Design guidance for each area

| Area | Suggested treatment |
| --- | --- |
| West Island | A waterfront police station, a compact rescue station with lagoon access and a hospital with an ambulance entrance off the hotel route. |
| Old Town | A market police station and neighbourhood hospital. Keep the fire engines on a wider street within reach of the market alleys. |
| University Hill | A teaching hospital, a police station near the campus gate and a rescue crew with clear access to the hostels and stadium. |
| Portside | A port police station, an industrial fire and rescue yard with water access and a trauma hospital away from truck queues. |
| Owunara | A modest police station, a small firehouse and a cottage hospital on the tarred approach. Place the separate vigilante office near Founders’ Square with a shaded veranda, noticeboard and motorcycle parking. Preserve the unpaved lanes. |
| Civic Heights | A divisional police station, a public hospital and a fire station accessible without entering the gated government precinct. |
| Financial District | A police station serving the banks, a high-rise rescue station with space for ladder trucks and a hospital served by a surface road clear of the ramps. |
| Kalagun, starting with New Haven | Place police, fire and hospital entrances on accessible streets without blocking Road 8 or the compound. Retain Peace Clinic and New Haven Pharmacy as local businesses. |
| The Estates | Keep police on Chancery Gardens and fire rescue and maternity care on Bankers Way North, outside the gates of Amara Gardens. |

For the map build, give each facility a distinct building, legible sign, public entrance and map marker. Check ambulance drop-offs, fire engine turning space, pedestrian routes and junction sight lines. Check both the drive and the district map. Keep physical locations and working response systems tracked separately. No change to exploration or campaign access is implied.

## Kalagun sound and movement · 22 December 2026

Open the [interactive Kalagun atlas](Kalagun.html) for both routes from the compound, labelled addresses and project coordinates. The isometric renderer uses an orthographic projection of extruded footprints with stored floor counts, stylized roof details and sampled terrain. The 8,113 fixed box records include the 261 swinging leaves in their rest poses. See [controls and collision scope](KALAGUN_AUDIO.md).

## Kalagun street edition

The bounded opening district has market pitches, yards under construction, repair stock, planted courtyards, roadside drains, street lamps and a distant skyline. The added background storefronts are scenery. The four original playable destinations retain their roles. [Implementation and evidence](LIVING_KALAGUN.md)

## Kalagun · Chapter One

New Haven is the playable opening block of Kalagun. The flat opens south into the compound, then to Road 8. The grocer is southwest, repair southeast, dispatch northeast. Keep the grid and the flat’s backup circuit separate. The upper landing stays accessible while unfinished. The legacy Market Quarter is reached from Explore Kalagos.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

Kala State is a fictional Nigerian state. The state title is The State of Opportunity and its slogan is “as far say you dey active, way dey”. Its emblem is an angular, symmetrical white lion head on green. [Master specification §§5–7](../MASTER_DEV_PROMPT.txt)

| Working name | Development direction |
| --- | --- |
| Kalagos | Capital, commerce, markets, entertainment, and the waterfront |
| Benugwa | Trading networks, manufacturing, and cultural celebrations |
| Yenabari | Coastal hospitality, tourism, and maritime commerce |
| Yoguri | Northern inland commerce and agricultural distribution |
| Ugbida | Industry, manufacturing, and logistics |
| Gbokuyo | Agriculture, food processing, and rural commerce |
| Idadan | History, education, and administration |

Validate a small, coherent Kalagos district first. Roads, land use, pedestrian routes, building scale, and economy should reinforce the identity of each district. The menu illustration introduces Kalagos visually.

The Phase 04 Market Quarter fixture is a 120 × 96 m authoring district. Market Avenue and Coast Road connect the trade rows, mixed-use shophouses, Clockmaker Court, and Coast Garden. Seeded rows organize stalls and shade trees around roads and parcels. The sample also includes planning data for an arrival point, pedestrian corridor, traffic route, and utility connection. [World blueprint format](WORLD_BLUEPRINT.md)

The Phase 06 playable Market Quarter develops those locations into one 88 × 72 m block of Kalagos. Traders Lane serves the market stalls and connects to Coast Road. Market Avenue connects the frontage businesses and Clockmaker Court, with marked crossings leading to Coast Garden and the buka. Shophouses have painted signs and shaded frontages. The court has pitched roofs, balcony rails and rainwater details. Players start on the south pavement of Market Avenue. [Playable blueprint](../src/gameplay/kalagos/market-quarter.ts)

The district minimap shows local roads, buildings, both protagonists and five landmarks. A named destination uses the authored pedestrian edges connecting pavements, crossings and paths. It reports the remaining walking distance and arrival within 1.75 m of the destination. Player positions and route selections last for the visit. [Pedestrian network](../src/world/pedestrian-network.ts)

Clockmaker Flat sits behind the central Clockmaker Court terrace, and Ade Provisions opens off Market Avenue. The flat has a sitting area, a bed behind a partial screen, a wash counter and a movable chair. Ade Provisions has a public counter, stocked shelving and a wash station. The doors lead into the actual footprints of the buildings. The district feeder supplies their lights and the district main supplies their taps. [Building plans](../src/gameplay/kalagos/buildings.ts)

Either protagonist can register as the flat's first resident. A registered resident can open the closed door and make changes to the flat. Ade Provisions has public access and remains managed by the establishment. Residence registration is local prototype state for later ownership, rent and permission systems. [Property records](../src/gameplay/kalagos/property-store.ts)

Six Market Quarter residents follow daily plans across the existing pedestrian graph. The morning starts with Tomi and Halima waiting on Market Avenue, Ade checking deliveries, and other residents already active in the market and garden. Exchanges between citizens at compatible stops appear as subtitles when the player is nearby. The district clock can advance an hour through the HUD. [Resident definitions](../src/gameplay/kalagos/residents.ts)

A danfo and two cars follow directed lanes on Market Avenue and Traders Lane. They yield at occupied crosswalks, then resume their route. Their circulation restarts outside the playable street ends. [Traffic lanes](../src/world/traffic-lanes.ts)

The south side of Market Avenue has Charles's blue Market Compact near the arrival point and an unregistered Delivery Van east of Coast Road. Kala Works maintains the marked service bay west of the Clockmaker Court stop. The yellow danfo boards at Clockmaker Court and carries passengers east to Mama Bisi’s Buka. [Vehicle locations and stops](../src/gameplay/kalagos/vehicle-definitions.ts)


## Kalos Capital · West Island chauffeur preview · 25 December 2026

Select **West Island** in the main menu or load `#west-island`. Press Ride to leave Kalos Grand Hotel. Camera cycles through the chase, forward, reverse tracking, high, low tracking, cabin, pavement and roadside views. The ride can be paused or restarted without touching a campaign save.

The first 747 m cover Grand Court on West Island. Frontages use the KC-001 through KC-300 catalog from KoK Building Creator. Retail, offices, corporate, hospitality, housing, food, care, education, civic, industry, leisure and services each have 25 presets. Each use has five façade variants. The game selects a district-specific subset with deterministic seeds. Regenerate or update both copies of `capital-types.ts` together when changing the catalog. Keep all existing asset IDs stable.

The World Builder route in `src/gameplay/kalos/route.json` provides 27 waypoints in metres. Its design timestamps are planning references. The preview follows the road geometry using local speed limits, braking for bends and the final stop. The clock below is measured from movement simulation, rounded to the nearest second.

| Location | Trip clock | Distance from start |
| --- | ---: | ---: |
| Kalos Grand Hotel | 00:00 | 0 m |
| Lagoon Bridge | 02:03 | 747 m |
| Old Town | 03:01 | 1,369 m |
| Civic Heights | 07:52 | 4,799 m |
| Financial District | 10:59 | 6,886 m |
| Mega Park approach | 13:57 | 8,808 m |
| Mega Park stop | 15:00 | 9,268 m |

The final 59.57 seconds provide room for a pause or for arrival action after a fourteen-minute conversation. Dialogue is still to be authored.

### West Island traffic and fleet

Use the Vehicle menu to switch cars during the ride or while paused. WI-001 through WI-100 are local to this preview. Five KoK Vehicle Creator metadata records feed five classes. Each class has five model lines, each with four trims. The parametric shells use axle spacing, ride height, two seat rows, wheel radius, trim details and a distinct finish. Each class has 20 selectable variants. Full-sized seated characters use pelvis anchors. The driver's arms reach the wheel with a two-link solve.

Grand Court has five raised pedestrian crossings at 64, 208, 348, 508 and 652 metres. A 60 Hz update uses the road height beneath each axle, longitudinal acceleration and curvature to calculate wheel motion, chassis height, pitch, lean and steering. The chauffeur brakes to about 13 km/h at crossings. The route now takes 899.57 simulation seconds including braking.

West Island uses two directions of moving traffic, parked cars, roadside traders' stalls, walking residents and pairs in conversation. The traffic pool uses separated lanes with prescribed spacing. The local pedestrian pool stops at the lagoon. No mission or saved state changes on switching vehicles.

## West Island pause map · 25 December 2026

Open West Island from the main menu. Map is available before departure and in the ride controls. During travel, Pause opens Resume, Map, Camera, Restart and Menu. M opens the atlas directly. Back or Escape returns to the paused ride. Resume continues with the same vehicle and clock.

The atlas shows 172 buildings. The street layout, pickup and bridge use the game coordinates. The marker shows the car carrying both passengers up to the bridge. Beyond the island, the map remains available for reference and shows the current district in the legend in place of the marker. The highlighted 747 m leg covers only Grand Court. Spots opens the searchable list on smaller screens. Choose My car to recenter on the paused position or Fit for the entire island.