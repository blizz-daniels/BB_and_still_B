# Phase 7 · West Island

30 December 2026 · Local game checkpoint following d9a3225.

## Play both leads

Play Kalos opens West Island as Charles. For Reggie, choose Capital drives and select Explore as Reggie in the paused tour. Pause first if a tour is playing. Each lead has a separate West Island save. The original Charles slot is unchanged. These controls cover free exploration. Chapter One has its own cast and controls.

## Vehicles

At the Grand, stand beside the driver's door and press F. Wait for the latch, step across the sill, pull the door closed and take the wheel. Steer with A and D. The two hand targets follow the steering rim in the car's coordinate system. The arm solve uses each lead's actual shoulder and arm lengths. Space brakes. Stop and press F to get out once both passenger seats are clear.

While stopped near a passenger, P requests a front pickup and O a rear pickup. The same keys request a drop at a free curb. The resident approaches the car, opens their own door, sits and closes it. The driver stays in place. Each seated passenger has a relaxed hand pose. [Vehicle motion](SEAT_MOTION.md) lists the original driver and passenger clips.

Use F at a marked stop when a route danfo arrives. The ₦100 fare is collected on boarding. Both leads walk to the rear opening, slide the door, step up, sit and close the door. The latch sounds when the sliding door reaches the closed position on entry and exit. The bus holds while the lead crosses the threshold. Press F aboard to request the next stop. The actor steps back down to the pavement before control returns. The door and step are fitted to the route vehicle using the existing seat motions. No new danfo-specific motion capture was added.

## On foot

- Hold N while unarmed or use Actions and Phone. The right hand lifts the handset to the actor's ear. Release to stow it after the initial movement. A held gesture ends automatically after about nine seconds. Conflicting actions cancel the pose. N keeps its equipment function when armed. This is a call gesture without a live phone service.
- Face a nearby neighbour and use F for a greeting. Move within reach before starting the handshake.
- Face the seller at the centre of a fruit stall and use F to buy. Payment precedes the bag handoff. The next interaction stows the bag and keeps the purchase. The counter centre leaves space for the exchange. Porters support their parcel with both arms.
- See [Dining](DINING.md) for ordering, sitting, eating, drinking and getting back up. The restaurant comparison shows Charles eating jollof rice and Reggie drinking zobo. Both options remain available to each lead.

## Punches

Tap J three times in close range while unarmed. The light jab reaches quickly with a short weight shift. The medium cross turns the rear shoulder and leans farther in. The heavy hook transfers more weight across the body and keeps a rounder elbow. The targeting offsets use the actual defender's head and approach it from different angles. The elbow retains some bend at maximum reach. Guarded strikes meet the guard. Hold and release K for a separate body shot. Moving away can still make a punch miss.

The earlier [contact feedback](IMPACT.md) remains in place. A confirmed jab, cross or hook gets 33, 43 or 58 ms of hitstop respectively. The contact sound and defender reaction start on the same hit. The run, parkour selection, police release and equipment motion tables are retained. The new poses are fitted in the game without retiming the source GLBs.

## Review method

The replay scripts mount the West Island controller in Chromium. The recorder sets starting positions, sends timed input and uses a fixed camera for each view. It caches the scenery and redraws the selected actors and props. Cuts between interactions omit travel and some waiting. The two views come from separate runs. This is a single-player mode. Effects are mixed from the game's sound samples and recorded event times.

The comparison uses 30 samples per second for everyday activities and 60 for combat in a 60 fps video. The rates describe capture only. The engine uses elapsed time. The paired traces record visible state, position, door travel, interaction events, hand targets and collision feedback. Run node scripts/check-daily.mjs with the path to the directory holding both sets of traces.
