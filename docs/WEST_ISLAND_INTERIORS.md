# West Island interiors

## District rollout • 1 January 2027

All 690 addresses in the registry are within the West Island shore polygon. The registry keeps its 1,970 storeys, 2,560 upper units, stable IDs and existing lift eligibility. Kalos Grand remains separate.

- In floorPlan.ts the building depth determines the hall and unit dimensions. Every multi-storey venue reserves the rear 3.85 m for the stair flights, landing and shaft where applicable. Compact homes use a 1.85 m hall. The address frame, roof stops and front balcony edge stay fixed. The two formerly offset cores now align with the central indoor landing.
- In architecture.ts the remaining width beside the stair or lift determines which enclosed support rooms fit. A narrow strip under 3.2 m does not receive a separate room. Shallow premises use reduced counters to protect the route around reception. Single-storey food premises separate the pass, cooking and dish return from dining. At two-storey food venues the kitchen sits beside the public stair and wash-up can share the production room.
- The venue kind selects support rooms, fixtures and upper layouts. Examples include fitting and stock rooms, medical examination areas and screened treatments, offices with records and meeting rooms, workshop benches, hotel linen storage, cinema projection and gym changing spaces. The police custody suite keeps its bespoke fixtures. Cooking equipment, cupboards and workstations remain props.
- The hotel’s east switchback retains its orientation and has a full-height enclosure on the existing landing footprint. One rear room on the dining level is now a service kitchen. The central lift, other rooms, level 6 and terrace remain accessible.
- Household and weekly routes use the same landing and desk positions as construction. The floor guide, footsteps and hotel cover checks use the revised geometry. Tint is selected by use. Moving glass and session state retain the existing controls.

Use tests/unit/west-layout.test.ts for an address-wide static check with doors open. It samples a 20 cm grid with 32 cm clearance on each side, testing an approach inside the entrance to the desk, rear threshold, new service door targets and circulation. The suite tests inspect generated fixtures and the physical walks sample specific addresses. Neither guarantees every live NPC journey, camera angle or exterior approach.

## Original expansion • 31 December 2026

This update covers Kalos Grand and the West Island venue registry. The other districts, character schedules, traffic rules and animation asset pins are outside this change. Existing NPCs can still appear. No population simulation has been added.

## Playing the update

At Kalos Grand, use the lobby lift or walk through the east landing onto the switchback staircase. Walk to the far landing and cross to the returning flight. The central lift serves G, the business mezzanine, dining, conferences, guest levels 4 and 5, suites on 6, executive rooms on 7, presidential rooms on 8 and the sky terrace on 9. Select a numbered stop by keyboard, click or touch. The existing quick action between G and 6 is still available. There are four mezzanine rooms and eight rooms per level from 2 through 8. The rear entrance is beyond the staff doors and linen counters.

The restaurant has pendant lighting, dining tables and place settings. Conference rooms have presentation panels and meeting tables. Guest units use separate sleeping, bathing and kitchenette areas. The rear rooms face the opposite facade. Level 6 retains its original four rear suites, including 601. Both terrace seating areas have shade canopies. These are explorable spaces. The new furniture does not add dining, check-in, appliance or other service interactions.

At Tide Serviced Flats (WI-1142-3948), walk around the concierge to the rear stairs. The service lift is beside the landing. Each apartment hallway leads to two numbered units. Follow the runner and enter 102. The central glazed door opens as you approach the balcony. Approach a side pane and use the displayed action to open or close it. The nearby street ambience changes as the pane moves. Pane settings persist while travelling away and returning within the session, and reset with a new game session. Fire garage doors and decorative framing remain fixed.

For other examples, visit Mango Clinic (WI-908-4011), Blue Bay Gym (WI-959-3997) and Ajara Cinema (WI-882-3855). The ground floor retains the original services. Upper rooms use layouts selected by venue and floor, including stockrooms, treatment areas, workshops, meeting and training rooms, screening rooms, exercise equipment and sculpture displays.

## Coverage and limits

The registry has 690 addresses and 1,970 storeys including ground level. Of these buildings, 571 have upper floors and 327 have a service lift. The 1,280 upper storeys contain 2,560 generated units including 502 flats. The Grand is separate. Counts describe the registry, not individual scenery meshes. Repeated architectural layouts are intentional. Small flats have open-plan living and sleeping spaces with partial partitions. Windows and doors are physical moving panels. Some small props are visual only.

Use the normal development build and run the checks in tests/unit/vertical.test.ts and tests/unit/grand.test.ts. These cover address uniqueness, centre-aisle clearance for generated furnishings, neighbouring building footprints, stair climbs, lift stops, hotel thresholds, room 601, a rotated apartment and a balcony, and independent window state after restreaming. The hotel threshold test places the player in the gallery at each doorway and walks through it. The generated furniture check inspects bounding boxes, not full playthroughs. These checks do not certify every street approach, railing contact, prop, camera angle or hardware configuration.

The two silent walkthroughs use scripted player inputs, selected frames and edits between different starting positions. They show the mounted game in desktop Chromium and Android-style touch emulation with software WebGL. Capture reduces effects and draw distance, and culls outside geometry for some inward-facing room shots. Shots span the polish pass, so later details such as the foyer artwork, balcony seats or prompts can differ. Playback timing is edited. Use a physical device for performance testing.

## Two-address review • 1 January 2027

The initial pilot covered Ajara Restaurant (WI-511-4196) and Tide Serviced Flats (WI-1142-3948). The director subsequently approved expansion to all West Island addresses. The registry now uses shared layout rules.

At Ajara, enter through the glass doors. The left staff door leads to the cooking line and cold cabinet. The pass faces the till. The rear door enters the service area between cooking and storage. The wash station and dish return are on the right. The kitchen shares a service aisle. Staff labels do not impose access control. Equipment and the pass are architectural props. The existing Table 1 interaction stays in place.

At Tide, go right around the concierge, turn left behind the desk and enter the signed opening. The lift is on the left and stairs are on the right. The ground rear exit is straight ahead. The flights, lobby and shaft now sit inside the original footprint. The 3.85 m shift shortens the flats at the hallway end and leaves the balcony edge fixed. Check floor 1, flat 102 and the rooftop door. The new slab openings are shared by visual and physical construction. Return to ground via the lift or reverse the switchbacks.

The review film uses scripted input to the real character motor, interiors and lifts in a standalone first-person capture. It uses review lighting, a reduced draw distance and no city population, player mesh, terrain or normal HUD. There is a cut to the lift and a shortened cabin ride. The plan cards illustrate the relevant rear zones. It is not a device benchmark or a continuous cross-city trip.

Run the vertical and Grand tests, then dining, neighbour, neighbours, week, week-audit, west-households, west-places, west-traversal and west-navigation. The new vertical test walks through the roof door and reverses the entire climb, then starts separately at Ajara and walks the staff route. Check a populated run, third-person camera, exterior thresholds, night lighting and touch controls on hardware before extending the pilot.
