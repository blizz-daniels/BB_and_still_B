# West Island • neighbourhood development build

## Run and inspect

This is a local opt-in prototype on top of the Emeka and missing-sedan checkpoints. The starting main snapshot is `65091db6654384448f8a3b92ea31739d3e364aa3`. Use only one patch. From the original checkout use `git apply --check West-Island-Movement.patch` and `git apply West-Island-Movement.patch`. From the 24-person population checkpoint use `From-Population.patch` instead. To roll back on an unmodified tree, use `git apply -R` with the same patch. Keep a separate test browser profile and retain your original save. Older code ignores the new data.

Use the existing verified motion setup, install locked dependencies and start `npm run dev`. Open `/?population=district#play` for a morning at the Grand or `/?population=district&start=court#play` for a midday game. The earlier `?population=week` remains available for the single-resident and theft tests. Avoid switching flags on the same save. The unchanged production URL does not activate the pilot.

The earlier West-Island-Live-Map.html is an interactive, accelerated diagnostic. It runs the TypeScript simulation compiled to JavaScript with the selected venue and road data. A time scrub reconstructs the week from Monday. Each condition applies to the entire replay. Taking the sedan is a simulated event at 15:00 Monday. No vehicle theft is injected into the 3D game.

In the development browser console, select a resident and inspect state as follows.

```js
const c = document.querySelector('canvas[data-neighbourhood]')
c.dispatchEvent(new Event('inspect-citizens'))
c.dispatchEvent(new CustomEvent('follow-resident',{detail:'NPC-0241'}))
JSON.parse(c.dataset.neighbourhood)
JSON.parse(c.dataset.pilot)
c.dispatchEvent(new CustomEvent('follow-resident',{detail:''}))
```

The camera can track a nearby additional resident. The player's location still controls room and street streaming, so a distant follow may lack geometry. Clear follow before controlling Charles again. Avoid using the character's HUD prompts as indicators of what the followed NPC can do.

## Current evidence by phase

| Phase | Working in this checkpoint | Remaining before acceptance |
| --- | --- | --- |
| 01 Baseline | Existing authorities and motion dependencies traced in WEST_WEEK.md. Seven animation failures reproduced on the untouched base. | Device baseline and controlled before/after capture. |
| 02 Places | 690 venue records plus the Grand, 502 flats, 1,949 recorded bays, 19 half courts. Sampled route centres against unrelated footprints. | Physically test obstructions, gates, furniture, disabled access and legal bay approach. |
| 03 Census | 23 additional deterministic residents plus Emeka. Unique first-floor units. A neighbouring caregiver and shopkeeper share a vehicle. | Resident-level household decisions, guest lodging and migration across a changed registry. The cohort is regenerated from fixed data. |
| 04 Calendar | Common game minutes, overnight guard, rest days, current work and two-generation checkpoint recovery. | Real device storage pressure and long time skips with changing historical weather. |
| 05 Actors | One model per active pilot ID, distance culling and capped creation. | Legacy street and venue systems still run. Their roles can overlap the test cohort. No island-wide authority transfer. |
| 06 Navigation | GPS routes with sampled stair ramps, apartment doors, stations and reverse journeys. | Actual door operation, lift interaction, pedestrian avoidance, moving contacts and physical bed alignment. |
| 07 Reservations | Two meal slots with cleanup and bounded queue, exclusive fixed stations. Separate bay allocator tested for conflict and expiry. | Wire the allocator to moving cars and live player obstructions. Seats and stations are logical, not all aligned to furniture. |
| 08 Commute | Weekday, weekend, stolen-car and next-day paths. Emeka's parked sedan enters the physical fleet near Charles. | Autonomous physical steering, lane and signal response, seating, real transit fallback and vehicle recovery. |
| 09 Traffic | Shared hatchback and courier van have trips, drivers, bays and last stretches. The map and pilot show their positions. | These two vehicles use route projections. No physical handoff, fleet conversion, bus depot, taxi dispatch or impact response for them. |
| 10 Office and hotel | Dated cases on a clerk and supervisor queue, evidence delays and correction loops. One logical guest room with checkout and cleaning. | Emeka's own counters remain separate. Physical folders, key exchange, linen and a numbered guest room remain unverified. |
| 11 Food and retail | Ingredient delivery, cooking, timed service, payment event, cleanup, handover, shortages and household purchases. | No cash ledger or seated eating animation. The 20-customer test exercises the queue in isolation. |
| 12 Construction | A six-panel decorative gallery display uses materials and labour across days. Rain pauses progress. | No structural changes or new collision. No site safety or physical construction acceptance. |
| 13 Social | Caregiver, student, job seeker, retiree and coworkers have roles and travel. | Needs, multiple optional errands, relationships and household commitments remain limited. |
| 14 Sports | Court arrivals, timed possessions, score, rematch, weather stoppage and visual ball flights. | Simplified gestures and scripted trajectories. No contested dribbling, physical rebounds, fatigue or spectator AI. No baseball venue validated. |
| 15 Memory | Last resident notes, ID-based witnesses, deferred theft discovery and changed travel. | Individual knowledge, reporting and a wider social graph. |
| 16 Scaling | Bounded history, distance-limited rendering, one new skin per frame. Minute sampling, repeated restores, accelerated year. | No dense city stress results, frame budgets or physical phone measurements. |
| 17 Rollout | Optional pilot only. | No replacement of other civilian traffic, entire district activation, expansion or deployment. |
| 18 Evidence | Tests, desktop and touch-emulated screenshots, interactive diagnostic map and short visual review. | Long continuous gameplay follows and physical device evidence remain outstanding. |

## Reproduction

Run `npm run typecheck` and `npx vitest run tests/unit/neighbour.test.ts tests/unit/week.test.ts tests/unit/week-audit.test.ts --disableConsoleIntercept`. Set CENSUS and WEEK_AUDIT to output file paths for fresh registry data. The neighbourhood module advances service work at five-minute boundaries. Route interpolation uses the actual clock between events. The 23-person week test observes 46,368 person samples, compares them with a single time skip and exercises serialisation every two hours. The separate Emeka test follows his seven-day and stolen-car models.

The development game is single-player. The first two household drivers alternate use of the same car by shift day. The courier has a separate van. Planned vehicle travel takes place on GPS geometry. The shop and curb bay records are initially unoccupied. No blanket claim of ongoing physical clearance is made. Cutlery, files, relationships, a room and court possessions are represented at different levels of detail. No paid employment is assigned to the job seeker.

The base motion pack verified against its pins. The private Mixamo supplements were not available for the required player build. No guards, checksums or tests were removed. The distribution contains source differences and diagnostics only.

## Street trials

West-Island-Street-Trials.html runs the same steering function on three straight test paths. Replay a run or clear the path to observe acceleration and accumulated delay. The paths are schematic. The game uses the existing West Island route network.

During normal updates, Charles, local pedestrians, moving traffic and physical vehicles near the player are sampled about eleven times per second. The projected residents and their cars also supply obstacles. Pedestrians try a lateral offset of up to 1.6 metres. Fixed-hit rays check the side path and the space ahead. When blocked, residents wait. Drivers slow along their current route. A long skip ignores transient hazards. Check motion in the neighbourhood data for lag in game minutes, rate, offset and the obstacle ID.

The main calendar continues. The worker must reach the site for attendance. A late driver can hold the shared keys into the following day. Once a resident arrives, their scheduled stationary interval absorbs the delay where possible. Legacy traffic does not reciprocate this controller. It has no new collision impulses, junction rules or long-distance rerouting.

## Previous run record

The earlier targeted run passed 55 tests in 11 files. In the deterministic first week, the added cohort produced 14 approvals, 20 served meals, seven court games, five guest stays, five grocery purchases, seven kitchen handovers and 54 overnight checks. Six gallery panels were installed and inspected. The year fast-forward after this week left 2,899 bytes of additional work state, excluding the static route registry, Emeka's data and the rest of the game save. This is a model test on the host, not an Android performance measurement.

The broader run during integration recorded 505 passes, 18 skips and seven failures. All seven failed test names also occur in the untouched baseline runs. These concern stride recovery, aiming and weapon alignment. The final targeted run included newer travel and checkpoint tests. The full suite was not repeated after those edits. The development build completed. The player build stopped before Playwright at the missing private mixamo-v1.local.bin guard.

The clearance survey found no unrelated venue footprints containing the sampled route centres. It excludes endpoints' buildings, doors, stairs, railings, street objects, other vehicles, elevation and body width. Treat all full route traversals as physically unverified.

The earlier 67-second silent review uses 58 seconds of accelerated map replay with selected times and subjects, then nine seconds of the neighbourhood renderer at the half court. The court capture used a dedicated scene with the game street, parcels, cast, time model and fixed simulation increments in software WebGL. It is not a direct screen recording of player controls. The packaged HUD screenshots are from the complete development game in Chromium with scripted follow selection. Neither run measured physical hardware.
