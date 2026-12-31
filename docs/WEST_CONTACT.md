# West Island • Residents and street contact

## Use this checkpoint

Choose one patch in a clean working tree with the project's existing asset setup.

- West-Island-Contact.patch covers the original main snapshot 65091db6654384448f8a3b92ea31739d3e364aa3 (local source baseline 4422c74).
- From-Daily-Life.patch updates local checkpoint c3dd987.

Run `git apply --check PATCH` and then `git apply PATCH` with the chosen filename. Reverse the same patch with `git apply -R PATCH` on an unchanged tree. No private animation binaries are included. Keep existing asset checks in place.

Run `npm run dev` and use a separate test save. Open `/?population=district&inspect=1#play` for the morning or `/?population=district&start=court&inspect=1#play` for basketball. The experimental physical sedan can be selected with `&motor=physical` before the fragment. The ordinary player launch retains the previous population rollout settings.

## Population

At the street contact checkpoint, the census assigned one primary resident to each of 502 mapped flats. Emeka and the original 23 neighbours retain their addresses. The remaining 478 have individual records and simpler routines. The calculation uses addresses, not the maximum number of people a room can sleep. It excludes hotel rooms. The legacy ambient cast remains a separate pool and is not included in that count.

The current census keeps these addresses and adds 998 household members. The 502 flats include 74 solo homes, 285 families and 143 roommate households. Each person has a weekly routine and reciprocal contacts. See tests/unit/west-households.test.ts for occupancy, travel and parking checks.

The 22 scheduled visitors arrive through the Grand stop, enter the lobby and return to the stop. Eleven have Old Town as their origin. Their travel beyond the stop is offstage. The address and origin register is included in the CSV. IDs, not display names, distinguish people.

The development canvas reports counts and nearby tasks in `dataset.neighbourhood`, and active collision shapes and blocked casts in `dataset.citizenBodies`. The original follow panel still covers the detailed cast. Nearby models stream in progressively. Sample the home routines at WI-1360-4192, first floor, flat 101. Around 06.03 Tunde prepares food, around 06.43 he eats, and around 13.51 he watches the television on the first day. Around 21.06 the two neighbours can meet in the hall. Delays can shift these times.

## What to check

- Approach a moving walker or a projected car. Nearby travel uses shape casts against loaded solid geometry. An obstructed step pauses only that traveller. Pedestrian avoidance checks side clearance. A permanently blocked route can still leave someone waiting.
- Watch the driver approach the door, open it and settle in the cabin. Seat transfers reuse the game's existing takes. The route and hand contacts require further review on other car geometries.
- Watch court play, a break around 12.35 to 13.55, and shorter practice afterwards, weather and attendance permitting. Arm and leg targets and ball arcs are procedural.
- Compare the two neighbours' tasks. Home routines use the counter, sofa, TV, bedside and corridor. The screen shows a silent animated landscape. Food preparation is a hand animation. There is no ingredient cutting simulation in these flats.
- Check blocked movement and greeting cooldown after a save and reload. Offscreen travel follows schedule data. Full rigid-body simulation for every citizen at all distances is intentionally avoided.

## Review boundaries

The short video shows isolated entry, exit and basketball tests with simplified scenery, plus stills from a furnished game interior. The interior captures sample scheduled activities separately. They do not demonstrate a complete commute. Verify sustained routes, recovery from congestion, contact during turns, stairs, seating and frame time in a full play session before release. Windows and Android hardware have not been certified. Independent criminal behaviour, police dispatch and interdistrict travel are future work.
