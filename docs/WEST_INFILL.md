# West Island · rear neighbourhood infill and public realm

30 December 2026. Local parent: 63bb6233fff9932ea47280cc0da6e179006a1d65 (West Island compounds, which retains the upstream main source tree and earlier gameplay features). This phase is West Island only.

## Design and implementation

- Surveyed vacant land behind the existing 600 original addresses without moving those addresses or blocking their existing gate approaches. Added 63 local access lanes (6.4 m vehicle surface, flush pedestrian strips and turning heads), plus 15 links between open turning heads where a surveyed corridor fits. The street topology joins the original road vertices. Other lanes remain short residential closes so the survey does not cut through properties.
- 90 new stable WI-H-* residential addresses on 90 surveyed fenced plots with marked parking, gates, low-rise distinct home facades, balconies and playable furnished ground-floor entrances/lounges. This is not a complete private multi-floor apartment system.
- 134 public destinations (WI-G-*): 16 fountain courts, 25 sculpture gardens, 19 community gardens, 24 pergola gardens, 31 play greens and 19 multipurpose courts. Each has a direct surveyed pedestrian connector. Grounds include shaded benches, planting beds, paths and lighting props; fountains have animated water droplets. Playground and sports fixtures are rendered/collidable scenery, not playable sports or swing mechanics.
- 170 broader residual green belts, with 1,302 trees using inexpensive instanced crowns, plus 209 smaller groves (761 trees) and 113 wild-grass patches. Natural meadow strips keep traversable open greens; protected road/parcel footprints and the existing coastal boundary are not filled indiscriminately.
- Database-free deterministic survey reuses original parcel property keys and parking, uses a spatial reservation grid and oriented separating-axis footprint tests. Terrain-level pavement uses the existing physics support and asphalt tire contact. All render geometry and colliders are grouped and culled by nearby tiles.
- Real destination directory, street map, minimap, GPS, HUD street labels and patrol road graph include the added links and residences/gardens; surveyed ground-level ingress routes remain available even when a closed door makes a live collision ray fail. Driving guides stop at the entry approach rather than leading through the residence.
- Appended 350 additional ambient local walkers while preserving the original 2,610 citizen IDs and both Grand passenger queues. Existing scripted traffic and transit circuits are unchanged; automatic civilian driving into the new closes is future work.

## Acceptance and evidence

- Previous compounds follow-up full rerun: 388/388 passed with a 30 s per-test allowance; the original two 5 s timeouts passed in isolation. Previous touch-smoke passed.
- This phase scoped test set verified 12/12 tests before the street links and green-belt additions; subsequent six survey tests passed including the 15 connected streets. Production player build and TypeScript passed after all code edits. Initial full current regression run: 389 passed, one stale population-count assertion (new +350 intended). Updated the assertion to verify both the original citizen cohort and new tier counts; targeted rerun of the affected suites passed 6/6. Thus all 390 tests passed across the full run and corrected-assertion rerun.
- Actual game-renderer harness stages start positions, then uses real movement/physics and game interactions. Initial review walked 31.42 m and entered WI-H-920-4662, and final review drove 18.87 m along Iroko Mews, checked the live 30 m GPS guide, walked 12.77 m with the test car parked ahead, and entered WI-H-920-4662. No page errors; balanced graphics, 593,078 triangles in the sampled final view (not a performance measurement). Aerial/detail camera positions are staged review views, not continuous gameplay. Renderer footage is sampled, not a frame-rate certification.
- Full Playwright E2E and physical Android/PC performance testing not completed. No deployment to production in this checkpoint.

Reproduce: `INFILL=1 FILM=1 WEST_CHROMIUM=/path/to/chromium node scripts/parcel-review.mjs /tmp/west-infill-review`. The fixture saves screenshots, stepped gameplay frames and a trace. No external artwork or music is used.

## West Island basketball and tree planting

The sports survey adds 14 outdoor sports centres on verified vacant plots. Each has a 28 m by 15 m basketball court, a shaded stand, exercise bars, fencing and a pedestrian connection. The 19 earlier neighbourhood courts use the smaller single-hoop layout. Search for Sports Centre or Basketball Half Court in the map. Courts and exercise stations are scenery for free roam. Basketball matches, shooting controls, fitness interactions and indoor stadiums are outside this pass.

The secondary tree layer uses a deterministic jittered grid, shoreline and road tests, minimum tree spacing and reserved footprints. A tree uses a trunk collider and two low-poly crowns batched with its local tile. Trees are intentionally excluded from the marked sports sites and paths. The project still needs physical phone profiling after this change.

Use INFILL=1 DETAIL=sports with scripts/parcel-review.mjs to capture both court layouts and the landscape.

The seeded canopy layer contains 8,232 additional tree placements. The player build and 14 targeted tests covering sports, compounds, land use, addresses and encounters passed. Navigation tests reached all 14 sports centres from the Grand.
