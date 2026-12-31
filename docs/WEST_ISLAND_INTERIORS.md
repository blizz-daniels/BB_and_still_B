# West Island interiors

31 December 2026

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
