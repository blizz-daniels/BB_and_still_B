# Emeka’s Week · West Island development pilot

Base source snapshot `65091db6654384448f8a3b92ea31739d3e364aa3` on main. The workspace started with the uploaded brief and no game checkout. The archive was imported into a local Git baseline. No remote changes.

## Running the pilot

Use the existing verified development motion setup. Apply the patch from the repository root with `git apply --check West-Island-Week.patch` then `git apply West-Island-Week.patch`. Start `npm run dev`, open `/?population=week#west-island` and enter West Island. The opt-in simulation starts Monday at 07:09. Inspect `JSON.parse(document.querySelector("canvas[data-pilot]").dataset.pilot)` in the development console for the precise position, clock, phase, trip progress, bay, desk and file totals. The existing inspect-citizens event logs the fixture and state. A normal URL disables the projection. Use a separate browser profile for QA so test checkpoints do not displace your personal saves.

Run `WEEK_AUDIT=west-week.json npx vitest run tests/unit/week-audit.test.ts tests/unit/week.test.ts --disableConsoleIntercept` to regenerate the audit and run the simulation tests. To remove this patch on an unchanged checkout use `git apply -R West-Island-Week.patch`. Keep the original save before rolling back, as older code cannot read new ID keys.

## Ownership and migration

| State | Existing owner | Pilot boundary |
| --- | --- | --- |
| Person | streets.ts advances publicLife residents. routines.ts applies clock bands and recalls significant staff. venueLife.ts independently casts occupants by room. | weekScene.ts mounts one named development actor, separate from the generated workforce. No existing slot is removed. Replace room casting only when staff coverage and arrival are proven. |
| Memory | wanted.ts builds reports. routines.ts previously matched names. | New street reports carry resident IDs and significant staff save under street IDs. Old saves fall back to names. Historical homonyms cannot be separated. Keep resident numbering stable until a migration exists. |
| Car | island.ts spawns parking, streams occupied bays into physics and manages the personal car. streets.ts, flow.ts and local-traffic.ts manage the moving fleet and shared lane changes. | The pilot uses a visual sedan on GPS samples while Emeka drives. A nearby parked sedan enters the normal private fleet with a physical body, theft checks and damage. Empty bay flags describe initial inventory only. There is no live reservation against the existing fleet. |
| Places | places.ts and storeys.ts generate venues and upper units. interiors.ts streams physical rooms. | weekPlan.ts reads the first-floor home and work unit, uses the switchback geometry, and resolves paths through navigatorFor. Seats, reachable beds and desk clearance still need physical checks. |
| Save | island.ts advances the clock at 1.35 game minutes per second and writes actor-specific checkpoint.ts generations. | An optional versioned record stores phase, time and counters. A legacy save starts the pilot from Monday at its recorded minute. Setting an earlier clock time advances to the next day. Loading a checkpoint restores its own time. Saving without the flag drops the pilot record. |

## Current scope

Mango Lane Residence 1, flat 101, and Omi Accountants, unit 101, use their respective B0 property bays. The leisure destination is the half court WI-G-1059-3974. The office model carries one pending file into the next shift. The weekend uses the court route and leaves the sedan at home. These are deterministic task phases. Breakfast, sleep, lunch and practice are schedule states with no corresponding service or sports simulation. The office counter tracks progress without individual documents or supervisors. The friend and past robbery are fixture metadata.

The renderer is a visual projection. Emeka lacks collision steering, physical entry animations, autonomous doors, seated alignment, real lane choice and resource arbitration. The GPS centreline can intersect live traffic. The steps and furniture approaches are geometric candidates, and a driver changes between the door and seat at boarding. No full journey has been physically verified. The district is not ready for population replacement. Before scaling, validate door and approach clearance, join the existing driver and parking authorities, and prove interruptions, handoffs and recovery. A separate interactive map shows the same state transitions without game assets.

## First pilot evidence

The registry returned 690 venues, 1,970 storeys, 571 buildings with upper levels, 327 lift candidates, 2,560 upper units and 502 flats. The parking inventory has 1,949 bay records, including 1,103 initially marked vacant. There are 19 half courts and 28 motor routes. These counts do not establish access. The Grand is separate. The transit stop Grand, Indigo Restaurant (WI-854-4227) and Tide Provisions (WI-843-3891) are candidates only.

The first court selection took over eight game hours one way and pushed the return into Sunday. The closer court now gives an arrival around 12:01 and a return around 15:52. The weekday test reaches the desk around 10:08 and returns home around 20:07. The current game clock makes the original suggested 08:00 work start impractical with this departure and route. Review the shift and transport plan before adding staff.

TypeScript passed. All 43 targeted tests passed across ten suites, including legacy save recovery, same-name witnesses, the seven-day comparison, reloading in motion, one accelerated year, Grand and vertical interiors, parking and street population. The original npm check reached an asset fetch failure after typechecking. The 330 pinned private source files were subsequently fetched through GitHub and checked with the repository bake and verification scripts. The private Mixamo supplement and West actions tables were unavailable. No production player build or full end-to-end suite was certified. No private assets are included.

A Chromium touch session with software WebGL at 820 by 410 started the development game at the Grand and reported the pilot at home. This is a startup check only. No physical Android or PC benchmark, sustained frame rate, route-follow video, live interaction test or controlled before/after performance comparison is available. The host movement microbenchmark covers street movement and one road, and the year test covers one logical resident only. Timing results are in the attached test log.

## Second pilot · missing sedan

Use the cumulative patch on the clean base, or apply only Missing-Sedan-Update.patch on the first pilot. The two patches are alternatives. For an office test, use the development URL `/?population=week&start=office#play`. It puts Charles at the driver door of the private sedan at 17:00. Use Steal or F, drive away, then exit. Ordinary development and player URLs do not enable the pilot. The street memory fix applies to West Island even without the flag.

A parked car becomes a physics vehicle within 76 metres. The decorative mesh is hidden while the vehicle exists. Once the car is taken, disabled, or moved at least 1.35 metres from its expected position, the simulation stops moving it along scheduled routes. Its position, orientation, taken flag, wreck state and condition survive compatible pilot checkpoints. A stationary distant vehicle can unload beyond 115 metres. The phase and the time of discovery are saved independently. Default police witnesses handle observed theft. Emeka does not call the police himself.

In the interactive map, the theft is a deliberate test input at 15:00 Monday. The map moves the sedan to an initially empty property bay. Charles does not drive that route in the preview. Emeka reaches the office bay about 18:03, searches for twelve game minutes and jogs home, arriving about 23:23. He heads back on foot Tuesday and reaches his desk around 13:11. Use Next commute and Restore normal week to compare with the 10:08 arrival by car. The long delay follows the current world clock and route distances. There is no bus fallback yet.

A displaced vehicle stays unavailable until a prior checkpoint is restored or the pilot is restarted. The pilot does not yet distinguish a car returned to its bay from an occupied car there. Search is represented by a turn at the vehicle door. The fallback route is geometric and lacks pedestrian avoidance. Displaced-car bay checks cover the two assigned spaces only. This test covers one resident and does not certify autonomous traffic or continuous physical journeys.

## Second pilot test record

TypeScript and 46 targeted tests across 10 suites passed. The week comparison includes a displaced car, a search checkpoint, five returns and both practice days. Separate tests check small suspension movement, a vehicle pushed out of its bay without theft, damage persistence and recovery of the previous checkpoint after a malformed damage value.

In software WebGL Chromium with touch emulation at 820 × 410, Charles started beside the parked vehicle. Keyboard input triggered boarding and an observed one-star theft report. A second run entered drive mode and left the assigned bay. The inspector showed one physical instance and Emeka still working. The screenshots and logs are from these short tests. The later search, jog and following workday were checked in the simulation, not by physically following Emeka. The preview was also exercised at 390 and 1280 CSS pixels. These are not physical device performance results.
