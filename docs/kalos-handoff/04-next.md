# 04 · Proposed path to a freely explorable capital

[Handoff index](README.md) · [Engineering guide](03-engine.md) · [Test procedures](05-validation.md)

The capital currently offers a directed ride with review tools. In the proposed first test, a player drives off that path, parks, gets out and returns to the same car by the hotel. The steps below are recommendations for a future implementation task. They do not grant permission to change production or alter campaign progression.

## Milestone A · One controllable street

1. **Keep the known route.** Add a clearly named experimental action beside the current ride after it has working controls. Keep the old hash and both automatic routes. Separate mode state from campaign saves. Watch for duplicate render loops and stale input listeners after switching.
2. **Find a real test area.** Begin near X 928, Z 4146. Survey the forecourt, Grand Court, Marina Drive and a second connection. Document a safe spawn rectangle, door clearance, wheel contact height and visible landmarks. Treat the lane pose as a starting reference. Switch off or manage any scripted vehicle that would occupy the spawn.
3. **Provide physical ground first.** Build a small static surface using the same elevation and road cross-sections as the render mesh. Match seams, junction fillets and raised kerbs. Add conservative colliders for the hotel, walls, poles, parked cars and boundaries. Treat vegetation and litter according to gameplay impact. Avoid one rigid body per leaf or window. Enable a developer-only collision overlay.
4. **Connect one car.** Use an existing validated physical profile or a measured adapter for one capital sedan. A WI showroom record supplies visual dimensions and seat anchors. It lacks the full drivetrain, tyre, mass and suspension configuration needed by the Rapier controller. Keep the model, collider and control frame aligned. Start with a stationary physical vehicle at a valid height. Test throttle, braking, reverse, steering both ways, handoff to idle and incline holding.
5. **Uncouple rendering from path progress.** Separate mesh assembly and wheel animation from `vehicle.place(s,...)`. Use the solved vehicle transform, wheel travel and accumulated rotation. Preserve the old placement method for the chauffeur. Use active world position for the camera, culling, district label, sound and atlas.
6. **Introduce one on-foot actor.** Start with Charles as a convenient test driver, since the working Kalagun car already recognises his keys. This is a test choice, not a new story rule. Use the actual Creator rig, capsule and movement blend. Do not keep a second chauffeur or duplicate lead in the same seat. Ensure seated players cannot push the car from inside.
7. **Implement safe transfers.** Kalagun uses F for boarding and exiting. Use an explicit input action plus a touch equivalent. Check proximity, seat availability and speed. Derive left/right door candidates in vehicle space, raycast to a walkable floor, reject excessive slopes, water, blocked capsules and live traffic. Test both sides. If no safe spot exists, remain seated with a clear message. Do not move the player to a default world origin.
8. **Make pause truthful.** Open the existing atlas from the same game session. Supply the driver's pose when driving and the pedestrian's pose on foot. Update the locator text and icon when the active subject changes. Stop the entire simulation during a modal. Resume without jumping ahead or applying a held throttle.
9. **Demonstrate the loop.** Capture one continuous unsped run from the menu. Turn off the chauffeur line, brake, exit, circle the car, open the map, close it, re-enter and return. Include visible control prompts and physical response. Test on keyboard and a touch-sized viewport.

### Acceptance scenarios for the first loop

| Scenario | Pass condition |
| --- | --- |
| Leave the line | Two materially different trajectories are possible from the same start. Releasing controls does not hand steering back to the chauffeur. |
| Edge and collision | Tyres remain on the road at kerbs and joins. The vehicle cannot travel through the hotel or launch on a coplanar triangle seam. |
| Enter and leave | A parked car stays where it was left. The actor appears once, stands on the correct side and can return through a valid door. |
| Both exits blocked | The actor stays in the seat. No clipping or teleport. |
| Obstructed movement | Walk slows against a wall. Jog and sprint respond to actual travel. Feet stay grounded and the camera avoids walls. |
| Map and pause | Marker follows the current subject. Pose, vehicle speed, traffic and sim clock freeze while paused. The map does not alter local chapter pins. |
| Session boundaries | Return to menu and reopen the ride repeatedly. No stale input, second sound loop, multiplied physics step or growing GPU allocations. A saved Kalagun chapter still loads. |

## Milestone B · West Island as a district

- Stream by world-space cells around the actor or car. Reuse the route cache only where it is valid. An appropriate start is a small grid with hysteresis, a forward look-ahead based on speed and a separate safety radius for collision. Load the next tile's physical surfaces before releasing the current ones.
- Index the unique road spans. Split permitted at-grade joins, deduplicate shared points and check Y before joining two lines. Generate directional lanes and pedestrian edges. Include driveways, shoulders, dead ends and permitted parking. Check swept clearance through turns for a van and pickup.
- Add parked cars first, then moving lanes, bounded following distances, turn signals, right of way and yielding. Stop a test car in the road and walk away. Other traffic must see a persistent obstruction even while the camera moves.
- Place sidewalk paths and crossing targets. Keep short-range actors stable when the player reverses. Use pooling for distant detail. Separate pedestrian navigation from the lane centreline. Test visibility from the driver's seat.
- Verify Hotel Gardens, the resort entrance, marina, waterfront, Shore Drive and bridge approach. Gate unfinished connections with honest local boundaries and recovery points.

## Milestone C · Cross the bridge and enter Old Town

Prove both directions, including reversing off the first ramp and stopping mid-span. Validate rails, deck, kerbs, shoreline, water recovery, ground rays and camera occlusion. Assign the district by a spatial query with boundary hysteresis. Do not decide the player's district from distance travelled.

At the market, test a stopped vehicle, an oncoming van, a pedestrian stepping out from shade and a blocked door near a stall. The scripted car currently slows near the market. A free player needs visible causes for traffic slowing. Recheck the steepest driveways, interior corners and alleys. Keep breathing room on the market footpaths.

## Milestone D · Make Upper Bank a choice

From Old Town, the driver should be able to take University Road or stay on the civic approach without a mode reload. Keep unfinished districts bounded. Revisit the turn in reverse and from both approaches. Use explicit lane connections and road height, including sharp changes near the eastern edge of the hill.

Drive through the university gate, hold on the incline, yield at the class crossing, turn into a campus side road, pass the stadium, park by the Senate House and walk to the plaza. Replace the tour's fixed crossing timer only **in free play** with a real occupied crossing and a safe release condition. Keep the tour deterministic. Ensure the stadium camera does not take control away from a manual driver.

## After all three districts

- Calibrate each of the five chassis families before extending physics to every trim. Retest seat clearances, hand positions, body roll, wet braking and curb contact. Preserve all existing IDs.
- Build interaction prompts and useful destinations before filling hundreds of interiors. Prioritise story buildings and a few places that show local routines.
- Design the physical Kalagun connection as a separate integration. Resolve the coordinate frame, world boundaries, streaming and campaign locks first. A visual road leading off the map is not a verified transfer.
- Plan the hotel call, in-car dialogue, arrival and ambush as a story track. Keep the original passenger ride at or above 840 seconds at normal speed. Define what happens when the player pauses, skips a conversation or reloads.
- Benchmark slow devices. Record hardware, graphics preset, resolution, loaded chunks, visible actors, draw calls, texture memory, frame time distribution and loading stalls. Test a return journey and repeated exits. The 4 GB Windows target remains unverified.

## Avoid common false positives

A steering animation can coexist with a fully scripted path. A model visible on the map may have no collider. A road centreline connection can hide a vertical step. A ride camera can conceal an open building back. A successful map screenshot cannot prove route choice. A passing seat-fit test cannot prove suspension tuning. Test every claim with the player moving under actual input.
