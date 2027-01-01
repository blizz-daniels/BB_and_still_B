# West Island · compounds, parking and landscape

30 December 2026. Source baseline: upstream main ce05ed2eff0a5f9e55c381dae931df3f8daa5c76 (tree b6f33d3826e5fe110f46ee0d8afde6f619e9447c, identical to local parent 6198494cae1dc4e8fde45e9c827380194075a3a1). Scope is West Island only.

## Implemented

- Deterministic survey of all 600 existing West Island lots, preserving map codes and building seeds. 589 accepted compound plots, 274 with fences, 272 buildings set back up to six metres; 11 constrained lots retain existing access rather than invading a street, another site or the shore. Public shops remain accessible; emergency facilities keep their original positions and open vehicle forecourts.
- Marked off-street parking, usable roadside bays, paved approaches, trees, shrubs, seating and pocket greens. The survey before the final roadside approach adjustment measured 1,728 property bays, 125 roadside bays, six Grand guest bays and 807 designated occupied slots. The green survey measured 308 clusters, 1,165 trees and 44 pocket greens. The actual nearby car count is limited by overlap and streaming.
- Kalos Grand retains its existing building, pickup, interior and lift. A perimeter fence, gated entry, separate pedestrian route, guest parking, guard booth, barrier and landscaped edges define the grounds. Entry barrier uses daytime opening and night proximity logic. Other fenced compounds have open access gaps by default.
- Parcels use deterministic footprints, slope/shore checks, road clearance, instanced geometry, local fence colliders, and spatial indexing. New parked cars stream as standard physical vehicles near the player, with low-detail representations farther away; moved and taken vehicles retain position during the session. Paved grass-origin surfaces use asphalt handling and existing weather response.
- Place coordinates, map, navigation and visitor walking paths use the same parcel data. Roadside bays respect existing transit and roadside activities. Existing world and service IDs remain stable.

## Verification and scope limits
- Earlier full check: 387/387 tests passed before the last landscape/access refinements. After landscape: four targeted suites, 13/13 tests passed; player production build succeeded. Included repeatable tests for lot IDs, emergency access, footprint separation, parking, greenery and gate-first GPS routes.
- A subsequent parallel full run reported two timeout failures while software rendering and other validation ran concurrently; final recheck with fewer workers and longer per-test timeout is separate. Do not treat the earlier green run as certification of every final edit.
- Real game-renderer review with normal driving input: guest sedan crossed the Grand gate from z=4120 to z=4157.54; a new nearby parked car moved 0.834m under a physics impulse. No page errors in the recording trace; 44 stepped frames, 4 captures per second. Aerial points are staged review cameras rather than continuous gameplay navigation. Touch-emulated browser started through the normal menu and entered a vehicle. This is not a physical phone performance benchmark.
- Full autonomous AI vehicle parking/retrieval, a physical-Android performance pass and full E2E suite remain unverified/not implemented. Open property gates intentionally leave access unobstructed. The local source checkpoint is not a production deployment.

Review capture: scripts/parcel-review.mjs with scripts/parcel-review-fixture.mjs; launch with WEST_CHROMIUM set to an installed Chromium binary. The recording adds no music or external game assets.

## 1 January 2027 — Household parking

Assigned bays use the gate opening and bay orientation to plan arrivals and departures. Nearby household drivers can pull forward and reverse to straighten. Up to six live manoeuvres start within 85 m of their bays. More distant trips retain pooled traffic. Named commutes use gate waypoints and slower corner timing.
