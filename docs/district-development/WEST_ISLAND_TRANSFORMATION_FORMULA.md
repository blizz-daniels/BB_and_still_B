# From a guided drive to a living district

**Kings of Kala · District transformation formula · v1 · 1 January 2027**

Use this guide when taking an existing Kalos Capital district from its atlas or chauffeur route to playable neighbourhoods. The [master brief](../../MASTER_DEV_PROMPT.txt) governs canon. The [district development standard](DISTRICT_DEVELOPMENT_STANDARD.md) supplies the twelve system checks. This document tells the next agent what to build first, how to choose local differences and when to expand.

**The formula**

> Start with an existing street. Find out who needs to be there, what they do and when. Give them and the player a physical route, a useful action, a consequence and a way home. Change the conditions, leave, return and check what persisted. Repeat on the next connected block.

**The unit of expansion is a complete journey.** A player should be able to say “I know where I am, why people are here, how to earn or spend money here, and how to get back.” A new district earns its identity when changing its layout, trade or timetable changes a decision the player makes.

## 1. What changed on West Island

Evidence comes from the BB_and_still_B history through [855aebf](https://github.com/blizz-daniels/BB_and_still_B/commit/855aebfca023412910dbec7054eb9230e21bc8df). These are development milestones. The early ride crossed several districts and its distance was never the size of West Island.

| Milestone | What the player gained | Rule to carry forward |
|---|---|---|
| 68ababe → 85343bb → 0dbda82 | A timed chauffeur journey, passing traffic, pedestrians and a pause atlas. The early route test protected at least 840 seconds for dialogue. | Keep the authored drive, landmarks, camera cues and story timing as a regression reference. Prove manual control separately. |
| bccbaa6 → 86998a5 → 4042054 | Free roam from the Grand, routes to pins, pursuits and a connection to Kalagun. | Separate the map label, safe foot spawn, vehicle spawn, accessible doorway and return point. Preserve the guided option. |
| 47cd11e → 57f406d | Compounds, local roads, parks, sport and trees gave traffic real destinations. Drivers gained connected journeys and junction decisions. | Lay out a whole frontage, including gate, waiting area and turning space, before adding density. |
| 65091db → 65486e3 → 064e57e → 6edf6c4 | Upper rooms, balconies and lifts, a connected cast of 69, then a larger household simulation and an active waterfront. | Start with a few people whose routines can be followed. Increase population only when jobs, beds, transport and queues can accommodate it. |
| 943ba29 → afbe997 | Purpose-specific rooms, indoor floor access and selective glazing. Residents navigate obstacles and face conversational partners. | A wall, fence or shop counter must mean the same thing to rendering, movement, sight, conversation and the camera. |
| 4ed909c → 855aebf | Injury severity, measured vaults, wet grip, weighted impacts, gate parking, paid errands, care, rest, fuel, local sound and saved condition. | Model the cause, show its effect, provide recovery and preserve the result. Budget the cost of doing this at scale. |

### What is actually there

The following is a generated-data survey of 855aebf. Recount when generation changes. These figures describe West Island and **are not quotas**.

| Measure | Observed | How to reproduce |
|---|---|---|
| Streets | 24 West road records, 63 local lanes and 15 local links | Filter roads.ts networks by district west. Count localLanes and localLinks separately in parcelPlan.ts. |
| Land | 679 parcels, 90 infill lots, 148 public spaces, 14 sports centres | Inspect allParcels, infillLots, publicSpaces and sportsCentres. Collections overlap. Do not sum them. |
| Parking | 1,949 bays, including 1,818 property, 125 roadside and 6 hotel | Count allBays by source. Occupancy and driveable access need separate checks. |
| Buildings | 690 distinct venue codes inside the shore polygon, plus the separately authored Kalos Grand | Compare places.length, distinct codes and places.filter(onWest).length. Count each category after emergency overrides. |
| Vertical access | 119 single-storey and 571 multi-storey venues, 327 eligible for lifts. 1,970 storeys and 2,560 upper units | Run plan(p) for every venue. Count plans with a lift on the first level. Sum levels and their units. Exclude the Grand. |
| Daily life | 1,500 locals, 22 visitors and 502 household entries | Read census(neighbourhoodPlan()).local, visitors and homes.size. Household entries and residential buildings count different things. |
| Transport | 28 motor routes including 24 local routes, 19 stop records and 770 enabled vehicles at normal density | Compare motorRoutes, routes and stops in flow.ts. Sum enabled cars from traffic("normal", i) for every motor route. Enabled vehicles are not simultaneous high-detail renders. |

| Housing | Hospitality | Retail | Services | Leisure | Care | Food | Workplaces | Emergency |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 157 | 83 | 79 | 79 | 95 | 71 | 67 | 56 | 3 |

Use [the original atlas survey](../kalos-handoff/02-atlas.md), [interior specifications](../WEST_ISLAND_INTERIORS.md), [street interactions](../WEST_ISLAND_PLACES.md) and [current controls](../KALOS_PLAY.md) together. Where older preview notes disagree with the current runtime, reproduce the behaviour through Play Kalos and record the revision.

**Evidence boundary.** The address sweep in west-layout.test.ts checks generated ground-floor paths with doors open on a 20 cm grid and 32 cm clearance per side. This covers desk, service and circulation targets. A moving door, a crowd and a moving camera still need gameplay tests. The earlier browser check reached the Grand, saved, restored and entered a car. The showcase used offline rendering. It cannot certify device frame rates. The full two-lead day, physical hardware runs and a playable Old Town return remain open. See [known issues](../KNOWN_ISSUES.md).

## 2. Decide what stays shared

Start in [src/gameplay/kalos](../../src/gameplay/kalos). Bare free-roam filenames refer to [explore](../../src/gameplay/kalos/explore). Roads, blocks and street rendering live one level above it.

| Shared behaviour | Local decisions | Where to begin |
|---|---|---|
| Ground, road connectivity, collision and route finding | Slopes, surfaces, lane widths, informal paths, shore edges, crossing points and transport demand | roads.ts, blocks.ts, street.ts, explore/parcelPlan.ts, navigation.ts, accessRoute.ts, streetIndex.ts |
| A usable building from pavement to destination | Public, private and staff areas, materials, glazing, fixtures, floor use and appropriate roof access | places.ts, floorPlan.ts, architecture.ts, storeys.ts, interiors.ts, furnishing.ts |
| Household identity, perception and travel | Who lives locally, who visits, where people gather, shift changes, leisure and forms of transport | westCensus.ts, neighbourPlan.ts, publicLife.ts, householdTravel.ts, homeDrive.ts, socialSpace.ts |
| Driving, parking, passenger safety and consequences | Fleet composition, stop spacing, loading hours, vehicle sizes, gate approaches and bottlenecks | flow.ts, local-traffic.ts, driveway.ts, trafficTyres.ts, roadSignals.ts, ../vehicles |
| Player movement, combat, recovery and response | Obstacles, sight lines, witnesses, patrol routes, treatment points and responder access | traversal.ts, parkour.ts, recovery.ts, combat.ts, wanted.ts, responseScene.ts |
| Wallet, saved work and treatment | Goods, eligibility, affordable prices, destinations, fallback services and local work | economy.ts, venueLife.ts, errands.ts, districtRules.ts, checkpoint.ts |
| One clock, weather state, spatial sound and rendering budget | Shelter, drainage, surface response, shade, lights, ambient sources and quiet periods | climate.ts, weatherFX.ts, daylight.ts, lighting.ts, ../../engine/tyron/sound.ts |

### Keep the same physical rules everywhere

| Trigger | Expected response | Failure to catch |
|---|---|---|
| Running into a pedestrian versus a severe fall or vehicle strike | A minor hit can interrupt movement. Reserve injured idle and a slow, distance-limited stumble for serious injuries. | An ordinary bump leaves a limp or the injured walk travels at running speed. |
| A rail, ledge, balcony or open window | Measure the obstacle from the current support surface. Check approach, headroom, body clearance and the space beyond. Allow a genuine drop to proceed into falling and landing. | Only named props work, a closed pane is bypassed or an unsafe fall becomes a free landing. |
| Rain, a turn into a compound or an offset collision | Keep tyre grip, braking, mass, impact position and angular response in the driving model. Steer through a clear gate, align with a bay and stop before exiting. | A stationary car drifts, a struck vehicle follows a straight script, or a visible commuter skips from street to bay. |
| A witness, responder or crowd near a barrier | Respect sight and reachable space. Leave access for emergency vehicles and let interrupted routines resume when safe. | People face a wall, report through an obstruction or gather in the only exit. |

Use the existing stylised movement and contact systems for both leads. Check walk, jog, run, speech, idle, boarding and seated poses in the actual game. Compare keyboard and touch, camera clearance and first-person visibility on the same route. A showroom animation alone cannot prove that a held phone or bat follows the hand during a turn.

### Extract these assumptions before enabling another district

- **Ownership.** places.ts currently selects lots with x below 1710 and adds West infill. parcelPlan.ts derives WI codes from rounded original positions. Pass a district-owned lot list, boundary and stable ID registry into the shared builder. Preserve every existing West code. Check collisions after rounding and retain aliases if geometry moves. Widening the coordinate cutoff risks registering neighbouring plots under West IDs.
- **Geometry.** Use one lot transform for the door, floor height, desk, staff access, stairs, gates and world-space navigation. Reserve the walkable path first. Fit kitchens, washing, storage and service circulation to the actual activity. Reduce fittings on tight plots. Keep internal stairs for floor access and exterior stairs for intentional roof or escape routes. Decide tint by privacy and visibility. Test both sides of glass at night.
- **Residents.** Give one owner to each resident and vehicle across walking, boarding, driving, parking and low-detail travel. Reserve a usable seat, bay and door. On blockage, wait or replan. Check the actual path and line of sight before a chat. Match cadence to ground speed and keep held items attached. Test an interrupted trip and the return.
- **Economy.** districtRules.ts contains a small set of district settings. It does not register playable districts. errands.ts currently chooses an eligible destination over 85 m away by straight-line distance. Supply local desk types and confirm a reachable path before offering work. Preserve existing tickets when destinations change. Reject unaffordable or duplicate transactions without losing the ticket.
- **Travel and saves.** island.ts, West.tsx and the map currently assume specific destinations. checkpoint.ts knows kala.west.checkpoint.v1 and WI-P0. Introduce explicit destination ownership, a versioned local save and a safe return if loading fails. Keep West and Kalagun readable. Transfer actor, wallet, time, weather, inventory, job and vehicle identity once. Preserve local occupancy separately. Never restore a second instance of the same car.
- **Cost.** Batch fixed detail, index local roads, pool distant traffic and cap transient effects. Release a district’s meshes, sound sources and subscriptions when leaving. Compare repeated trips against the same baseline. Protect steering, contact and navigation when reducing detail.

## 3. Build one connected block

Complete each row from left to right. An agent should leave the smallest playable change and evidence for the next agent.

| Step | Work | Evidence needed to continue |
|---|---|---|
| Survey | Preserve the guided route. Record existing lots, terrain, junctions, unused entrances, emergency sites, atlas pins and story restrictions. Mark which data is authored, generated or proposed. | A plan with real coordinates, missing services and a named way back. |
| Define identity | Choose a livelihood, a social gathering, a local constraint and how they change by time or weather. Trace each choice through space, behaviour and player action. | Explain one decision a player would make differently here with the district label hidden. |
| Connect | Build the walking loop, driving loop, accessible stop, crossing and return first. Test slopes, pavements, thresholds, drainage, gate swing and turning radius. | Follow both directions on foot. Drive a compact and a larger local vehicle. A blocked gate must have a safe outcome. |
| Occupy | Fit one narrow premises, one home and one busy frontage. Include useful food, work, care, transport and repair access within the connected area or via a proven connection. | Follow a resident from home to an activity and back. Watch a customer and worker use different parts of the same business. |
| Interact | Give both leads a local way to earn, spend and recover. Tie one interruption to weather, an incident or a blocked route. | Save partway, reload, finish once, leave and return. Verify actor, cash, position, job, vehicle condition and clock. |
| Stress | Revisit at morning peak, noon, rain, dusk and night. Increase demand gradually. Compare indoor and outdoor audio, visibility, queue growth, wheel slip and foot placement. | Log worst stalls, memory before and after unloading, unreachable targets, duplicates and failed returns. |
| Expand | Repeat the trip on an adjacent block with a different local constraint. Move the common fix into the shared system and test West again. | Expand only across verified connections. Keep the unverified remainder labelled as guided. |

**Identity test.** Hide signs and recolour the buildings to neutral grey. Can a tester still identify the area from street shape, movement, sound and work? Then swap in West Island’s daily timetable. If that changes nothing important, revise the local routines and service demand before adding scenery.

## 4. Give each district a different reason to exist

The first column links to existing references. The other columns are **design proposals for a pilot**, subject to the actual lot and route survey. They do not add canon or claim implementation.

| District and existing anchor | Local cause and visible effect | Playable decision and test |
|---|---|---|
| [West Island](../kalos-handoff/15-west-island.md) · Grand Court and waterfront | Guests, beach visitors, residents and transport share a frontage. Hotel arrivals compete for kerb space. | Compare a walk, a passenger pickup and a minibus trip when the forecourt is busy. |
| [Old Town](../kalos-handoff/02-atlas.md) · Quayside and Landing Street | Morning deliveries use narrow workshop frontages. A cart or van can take away the easiest crossing. | Leave the van in a bay and finish a trade errand on foot. Check a second route during unloading. |
| [University Hill](../kalos-handoff/02-atlas.md) · gate, union and stadium | Class changes create short surges on a slope. The same street should empty between lectures. | Catch a shuttle or take a stepped shortcut. Verify the accessible alternative and a clear gate after the rush. |
| [Portside](../kalos-handoff/07-portside.md) · fish landing and freight quarter | Boat arrivals and shift changes generate different pedestrian and truck flows. Machinery falls away behind warehouse walls. | Move an order between public counters without crossing a working loading apron. Check truck turns and a delayed pickup. |
| [Owunara](../kalos-handoff/08-village.md) · square and potters’ yard | Shared courtyards, uneven shoulders and drain crossings determine where people meet and carry goods. | Take a short footpath or a longer surfaced road after rain. Verify a usable crossing and a quiet yard away from the square. |
| [Civic Heights](../kalos-handoff/09-civic-heights.md) · courts and ministries | Office hours, public queues and controlled entrances concentrate demand at specific gates. | Find the public desk before closing. Verify a late arrival gets a clear next step and can leave without entering a secure area. |
| [Financial District](../kalos-handoff/10-financial-district.md) · exchange and flyovers | Office arrivals overlap with dispatch traffic. A bridge can appear directly above the delivery entrance. | Deliver at street level. Test that pins, sound, pursuit and wheels stay on the correct level at the same X/Z. |
| [The Estates](../kalos-handoff/12-estates.md) · Amara Gardens and lake club | Gate checks, school traffic and visitor parking interrupt otherwise quiet residential streets. | Choose a visitor bay or a legal drop-off. A refused vehicle must turn around without trapping residents. |

[Kalagun](../kalos-handoff/14-kalagun.md) already has playable Road 8. Use its market, workshop and return trip to test reuse. Preserve its chapter data. Treat the [expressway](../kalos-handoff/13-expressway.md) as a connection with its own travel tests. A fast transfer does not prove continuous driving. Apply the same survey to future approved territories before proposing new geography.

## 5. Worked pilot for the next agent

**Proposed first block — Old Town, Quayside and Landing Street.** Begin with the junction at X 2184, Z 3930. Survey the frontage towards Workshop Way and Tailors Lane. Keep Brass Market and Upper Bank as later destinations. Do not assume an entire district is unlocked by a successful junction.

The following survey is reproducible inside a temporary Vitest case. Wrap the query in an it block and use the verbose reporter to see the table. It counted **50 generated lot centres** inside the inclusive window. These are catalogue uses before parcel adjustment or emergency overrides. Coordinates below are rounded search hints, never IDs, entrances or spawn positions.

```ts
// From tests/unit, on the audited revision
import { lots } from "../../src/gameplay/kalos/blocks";
import { capitalTypes } from "../../src/gameplay/kalos/capital-types";

const candidates = lots.filter(p =>
  p.x >= 2170 && p.x <= 2420 && p.z >= 3720 && p.z <= 4000
);
console.table(candidates.map(p => ({
  x: p.x, z: p.z, use: capitalTypes[p.id]!.use, width: p.w, depth: p.l
})));
```

| Candidate X, Z | Purpose in the trial |
|---|---|
| 2218, 3915 · Residence | Start a worker here. Verify a return through the correct entrance. |
| 2204, 3893 · Print works | Offer an order slip for a neighbouring trade. Provide a dry place to wait. |
| 2216, 3846 · Bakery | Spend earnings here. Keep production and dish return clear of customers. |
| 2222, 3957 · Repair shop | Receive the slip. Test a stationary car, payment and clearance for the next customer. |
| 2279, 3962 · Cafe and 2302, 3968 · Cloth shop | Extend the walking route if the first frontage passes. Observe shoppers and workers at different times. |

**Build sequence**

1. Resolve each candidate against final geometry and [emergency sites](../../src/world/emergency-sites.json). Trace a complete path across the junction. Identify a legal vehicle bay, a safe boarding point, a waiting area and a fallback crossing. Drop any candidate that fails and document the replacement.
2. Keep the guided arrival intact. Add an explicit block entry and return through normal controls only after the pavement, collision, camera and return path work. Use a safe landing near the street. The atlas landing near 2288, 4090 is a ride reference.
3. Follow a print worker opening up, a mechanic awaiting paperwork and a resident buying breakfast. During a delivery, reserve the loading area and reroute pedestrians. Test unloading in rain. Let the space clear after work.
4. Parameterise delivery eligibility by district. West currently has **eight co-working hubs and eleven accountants’ offices**, with no print works or post offices. Old Town has a print works in this sample. A repair shop is **not currently an eligible recipient**. The proposed trip is roughly 66 m straight-line and also fails the existing over-85 m rule. Select a locally meaningful walking route, price by accessible distance and preserve the West rule for existing tickets. Test an interrupted delivery, a full wallet, a double tap and a single payout.
5. **Resolve the care gap before opening.** No Clinic, Pharmacy or Medical centre appears in these 50 catalogue entries. Old Town General Hospital is registered near 3283, 3892 outside the sample. Prove a reachable service connection or author an appropriate local provision with a new stable ID. Do the same survey for transit. Do not silently select a provider across the lagoon by straight-line proximity.
6. Leave for West, reload on safe ground, then return. Verify the same actor, car, paid balance, job state and time. Repeat with the other lead and check that neither inherits the other's local save. Keep unfinished destinations guided.

## 6. Evidence required for expansion

**West reference day.** Start through Play Kalos at Kalos Grand. Check the map pin against a real doorway. Try a meal at Coral Buka (WI-1642-4111), work at Tide Co-working hub (WI-503-3301), treatment at Mango Clinic (WI-908-4011) and a repair shop from Services. These are independent anchors. Deliver to the assigned pin. Make room in the wallet first. Save mid-job, restore, deliver twice and confirm only the first delivery pays. Compare a full-speed running bump with a serious fall, a measured railing vault with an unsafe landing, and dry braking with a wet turn. Follow a commuter through the compound gate and a conversation beside a fence. Cover midnight, rest, a district transfer and return. Repeat with both leads. Record real elapsed time separately from accelerated time and hotel skips.

**Run from the repository root with dependencies installed.** Use the authorised motion setup for player builds. Record conditional skips and missing assets. Preserve private asset boundaries.

```bash
npm run build
node_modules/.bin/vitest run --no-isolate --maxWorkers=2 --testTimeout=90000 \
  tests/unit/district-expansion.test.ts tests/unit/kalos-runtime.test.ts \
  tests/unit/vertical.test.ts tests/unit/west-*.test.ts
```

Add the receiving district's tests and use the project checks in [AGENTS.md](../../AGENTS.md) when changing the foundation. For an initial Old Town pass, include kalos.test.ts and route tests for any touched branch. Add tests for local lot ownership, ticket mapping, disconnected destinations and the return save. A guided camera jump is not an acceptance test for a manual journey.

| Claim | Evidence an agent must leave |
|---|---|
| Surveyed | Commit, map extent, existing IDs, counts, route anchors, unresolved gaps and a statement of local identity. |
| Implemented | Changed modules and local data, migration behaviour, preserved guided route and reproducible tests. |
| Playable block | Normal menu entry and return, both leads, complete local journey, visible interruption and recovery, reload and evidence of the local difference. |
| Ready to repeat | Adjacent block proves reuse, West and Kalagun regressions pass, remaining exceptions have owners and the shared issue list is clear of blockers. |
| Device verified | Log 30 minutes each on Android and a 4 GB Windows machine using the [release route and targets](DISTRICT_DEVELOPMENT_STANDARD.md). Include frame-time spikes, memory across two transfers and touch response. Report missing hardware as unverified. |

Stop expansion for a corrupted or cross-actor save, duplicate payout, stranded player, blocked essential door, persistent duplicate resident or vehicle, or growing resources after district unload. Fix the shared cause and rerun both districts. Defer extra businesses, bespoke animations or additional scenery when the core trip works and the limits are recorded.

### Copy this into the next district handoff

```text
District and block / base commit / entry mode / return mode
Existing landmarks and IDs protected
Local livelihood / peak hour / weather change / player decision
Verified lots / missing services / legal alternative
Resident trip / player trip / vehicle trip / blocked-route fallback
Shared code changed / local data changed / save migration
Tests passed, failed and skipped / gameplay evidence / hardware evidence
Regressions checked in West Island, Kalagun and guided routes
Unresolved blockers / deferred refinements / next connected street
Decision and evidence for opening, holding or extending the block
```

**Next assignment.** Survey the Old Town pilot above in the current checkout. Bring back the exact entrance, loading, crossing, care, transport and return plan. Implement only the connected area that can pass those checks. Keep the district’s remaining guided ride available throughout.
