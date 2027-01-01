# Decision log

## 30 December 2026 · Connected local journeys

Build local circuits from connected road samples, excluding causeways, immediate reversals and the starting street on the return leg. Preserve driver identity when switching to another itinerary on a shared lane. Use a chord for lateral offset on bends to keep the inner lane moving forward.

## 30 December 2026 · West Island driving

Reserve both approaches while a driver crosses a connecting junction. Maintain the original driver and vehicle identity, then insert the vehicle in travel order on its new lane. Keep buses on service routes. Use distance to ease lateral steering so stopped cars cannot drift sideways.

## 30 December 2026 · Dedicated weapon swings and rear-view movement

Use K427 for the bat and K476 for the baton. Derive the weapon track from the captured hands and share it with the contact simulation. Keep boxing and parkour controllers independent. Preserve the original Phase 8 private table and load the five newly selected takes from an optional private companion table. The new run is shared by both leads.

## 30 December 2026 · Running, melee and vehicle entry

Use the footfall phase to coordinate arm drive with the opposite leg and keep each recovering heel on its own side. Preserve the source clips and playback speed. The Street Bat, Training Baton and Pulse Knuckles now share their local grip path with the contact sweep. Turn the whole rig by the first active tick. Let the device control the hands throughout the swing. During entry, guide the inside arm towards the wheel or lap and yield the outside arm to the door pull.

## 30 December 2026 · Parkour exits and directed punches

Keep the landing inside the tested route and share the last tick with the collision sweep. While the route owns movement, let the underlying gait follow held forward input. Aim a punch on the camera-relative input during its first 24 percent, finish the turn by 40 percent and hold through contact. Let a counter face its attacker. Replant during sharp pivots to avoid crossing the legs.

## 30 December 2026 · [Phase 8 · Animation integration](PHASE8.md)

Keep the player and private collection separate. Construct body and overlay tracks when requested and cache them across actors. Let the matching system retain its travel copies. Preserve timing, save keys and source selections. Require a contextual review before installing any suggested pair.

## 30 December 2026 · [West Island routines](ROUTINES.md)

Use each Creator rig for reach and each vehicle for grip and door coordinates. Keep the same gameplay clocks on both leads. Preserve the original Charles save and scope Reggie to his own slot. Source motion tables stay unchanged.

## Breakaway and hitstop · 30 December 2026

Return steering on the loaded foot at two seconds of RecoverForward. Keep the source rate, remove the neutral hold and crossfade the final push against the actual moving gait. Carry the officer independently through a mirrored side fall and recovery. Apply punch hitstop locally, let the player queue a follow-up and hold the outgoing impulse until contact has registered. Keep global time and the camera running.

## Phase 6 · Police interactions · 29 December 2026

Keep the matching Down and RecoverForward boundary. Use a live resistance layer during the contest to avoid repeatedly sampling the start of the recovery. Fit the officer's hands to the evaluated upper back, then to the wrists in sequence. Start HandsUp while the patrol closes and carry the same time into standing custody. See [Police motion](POLICE_MOTION.md).

## Phase 5 · Weapons and equipment · 29 December 2026

Measure the grip at the centre of the Creator palm mesh. Keep the original arm and hand bone lengths. Use the evaluated shoulder and head for the stock, the actual camera eye for first-person aim and the original game clock for energy. K356 contributes the 0.83 s service section starting at key 20. Retain the source rate and drive the power cell from the same timer. Keep the lateral crouch clip while coming to a stop. Continue the owner's phase numbering from weapons rather than counting the early dining pass as Phase 5.

## Dining on West Island · 29 December 2026

Reserve the open aisle chair instead of displacing a guest. Use the basket as the source of truth. Consume a matching purchase once on starting a meal and include zobo with the restaurant plate. Keep the contact animation local to that table and the physics controller in the aisle. Preserve all earlier motion assignments.

## Punch weight and contact · 29 December 2026

The earlier guard held both wrists at fixed body coordinates. The next punch could pass a generous collision check without visually reaching a recoiling opponent. Carry the hands with the chest, use separate foot placements and heel pivots, tighten the sweep and fit final extension to both posed characters. Keep an escape possible between punches.

## Unarmed combat · 29 December 2026

Reserve slots 365–373 for the saved boxing set. Align the six punches to measured contact keys, preserve the source clock and allow the controller to interrupt recovery. Cancel damage when a parry succeeds and finish the visible deflection separately. Keep the current grapple. The two tested double-leg pairs can enter a grab but lose wrist contact during a sustained pin.

## Restored parkour · 29 December 2026

The added landing set felt disconnected from the original parkour. Keep the running changes independent. The active selection, physics, route timings, blends, roll variants and clearance handling match 63326d1. Use that traversal checkpoint for future comparisons.

## Running and complete landings · 29 December 2026

Preserve the running takes’ torso and arm movement. Solve for support and clearance without straightening the spine on every step. Sample full traversal takes in chronological order at 1×. Use the player’s movement input before descent to choose an exit. Release the motor after compression and continue the recorded follow-through.

## Running and source timing · 29 December 2026

Use original key times at 1× in future animation changes. Choose the gait and adapt step length to travel. Transitions can trim a take or blend into the next at native speed. Keep forward heading and upright walk and run starts. See [timing, measurements and replay](SOURCE_TIMING.md).

## Parkour and traversal · 29 December 2026

Use forward source playback, keep heading aligned with the collision route and clamp close takeoffs. Select the roll by lead. Exit the box take before its turn. Preserve the upright walk calibration and the existing safety response for blocked landings. See [the course and checks](PARKOUR.md).

## Upright walk · 29 December 2026

Use each Creator build’s bind dimensions in the shared stance and stride controller. Keep lead presets, meshes and movement speeds. Apply stronger launch compression only when the intended speed calls for it. [Comparison](UPRIGHT_WALK.md).

## Phase 2 foot placement and recovery · 29 December 2026

Keep physics and input timings intact. Drive slow steps, sound and locomotion with a common cadence. Preserve world targets through unarmed crouch. Apply 351–353 during temporary recovery with the existing impact system. Use the prior pack when the private supplement is absent. The harness can change the lead and inject an impact without exposing those controls in the game. See [the movement review](PHASE2_MOVEMENT.md).

## Separate private movement supplement · 29 December 2026

Keep the original v2 catalogue intact. Pin 20 new assignments independently and let existing physics and the footfall clock govern travel and timing. The private source archive and comparison takes stay out of the player. Keep police and traversal timing until paired contacts and clearance pass.

## Motion ownership and police outcomes · 29 December 2026

Use the existing gait clock with a reversible acting layer. Each fighter owns a separate pose layer and threat timer. The player's selected target can change without restarting the surrounding encounter. Free camera orbit leaves the weapon with the actor. A discharge waits for the body to face the shot.

A shared officer and player timeline owns the full-body poses after valid contact. Keep the contest separate from booking so an escape cannot collect a fine, advance time, stand patrols down or clear the wanted state. Drive struggle time from the simulation after the prompt mounts and consume distinct presses. The final restraint stays visible through the fade.

## West Island combat and traversal · 28 December 2026

Use the existing private 330-clip snapshot and key the compiled table by both asset commit and table digest. Keep the previous table available for rollback. Authored takes own the body during combat, traversal and knockdowns. Rapier continues to handle support, clearance and vehicle contact. The two views share one aim line and firing remains on simulation ticks. Catching the player now resolves as a short timed transition and a fine capped at available cash. Keep the old bond field readable for existing saves.

## GLB integration · 28 December 2026

Pin the private Character Creator asset revision and validate all 330 files before deriving the game table. Keep gameplay offline. Cache the compiled table in private Vercel Blob storage under the asset commit for hosted builds. Preserve the updated movement controller, platform grounding, camera and fixed-step collision checks. One source of skeletal animation covers both rigs and the studio exports. Use per-vehicle markers and physics for contact. See [vehicle motion](SEAT_MOTION.md).

## Kalos rooftop menu · 28 December 2026

Keep the main menu interactive while the optional rooftop renderer loads. Stage two separate instances of the lead characters, batch the capital facades and shade the skyline by depth. Use the first rendered frame while loading and on devices without WebGL 2. Pause the camera and scene when a dialog opens, the tab becomes hidden or reduced motion is enabled. Keep keyboard focus and touch navigation in HTML.

## Free-roam integration · 28 December 2026

Keep the existing production fixes for saves, controller input, camera clearance and fixed-step simulation. Use the district GPS for routes in both areas. Convert earlier West Island bus stop identifiers on restore. Limit manual checkpoints to West Island while keeping district travel in the same session. Story bookmarks lead to free roam and leave earlier chapter saves alone.

## West Island tank and pursuit pacing · 28 December 2026

Separate case severity from response. Every fresh pursuit starts at one shield. Count visible flight toward one step at a time. Apply higher severity to the pace of future steps. Reserve the longest interval for the final step and show progress in the HUD.

The six-shield roadblock needs a 14 m road to fit the wider hull and adjacent SWAT cab. A single tank tracks a moving suspect vehicle with a visible charge. The released pulse follows a fixed line and checks the physics world along each step. A solid obstruction absorbs the shot. A direct hit leaves a persistent, immobile wreck with a usable exit. Keep the personal EMP equipment and its temporary disabling effect separate.

## West Island roadblocks · 28 December 2026

Keep the six-team ceiling. Give responding crews the same doors, seats, suspension and arrest behaviour as existing service vehicles. Use the fitted Highland Cruiser and Laterite Crew Cab chassis for the jeep and SWAT variants. A tank is a separate, uncrewed obstacle with a heavy dynamic chassis.

Use the vehicle’s last observed heading to walk a single road spline. A roadblock needs a clear stretch 74–160 metres ahead. An occupied site, tight bend, side street or missing sighting can prevent deployment. Leave room for an escape along the shoulder. A passed line releases the mobile units, and distant empty reserves can be retired without moving a vehicle the player can see.

## West Island pursuit · 28 December 2026

For the West Island trial, the request to use GTA VI grading extends the original five-shield design in §43 to six. Keep Kala’s harbour shields. The car counts, escalation thresholds and response timers are tuned for the island. [GamesRadar’s account of wanted levels](https://www.gamesradar.com/games/grand-theft-auto/gta-6-wanted-levels-heat/) and [TechRadar’s interview about pursuit behaviour](https://www.techradar.com/gaming/gta-6-dev-says-rockstar-designed-the-wanted-system-so-players-feel-the-seriousness-of-your-actions-complete-with-competent-pursuit-behaviours-at-times-we-use-unfit-cop-types-that-are-easy-to-get-away-from-who-might-give-up-when-chasing-you) informed the design.

Keep the parked cars physical. Load seated crews on approach and deploy the nearest eligible cars first. The ambulance gets its own navigation tree for the original incident so police sightings cannot change its destination.

## West Island population trial · 28 December 2026

Keep Kalagun and the rest of the capital at their existing densities. Separate the scheduled routes from local traffic to keep route and stop identifiers stable. Update distant local vehicles and pedestrians at longer intervals. Keep close collisions at the physics rate and skip new detailed models beyond the camera view and close interaction radius.

Use the existing skinned residents and seat animation. Anchor each seated pelvis to the local chair height. Load one room at a time and release its meshes on exit. The counter and seating plans share the existing floor dimensions. Conversations use local choices, the session wallet and the active GPS.

## District GPS · 28 December 2026

Both maps use the same centre lines, district boundaries and destination coordinates. Choose building doors for rooftop selections. Reject taps beyond the sea wall and market perimeter. Keep the 205 m opening view independent of previous pans and zooms. Invert the isometric projection for touch and mouse input. A six-pixel drag threshold and cancellation after pinch protect the existing selection.

Build a road graph lazily for each district. The graph samples at intervals up to three metres and links nearby paved crossings. A reverse Dijkstra tree is computed once for the active destination. Movement updates reuse the tree and prefer the current road at an ambiguous junction. The solid line follows road geometry. Dashed approaches check building footprints. Guidance uses approximate street distance and turn angles. It does not model temporary traffic, locked doors, separate lanes or indoor floors.

## Local maps and walking support · 28 December 2026

Both districts use one map renderer. The active district supplies street widths, footprints, stops and addresses. The minimap follows world heading independently of camera orbit. The paused view holds a fixed azimuth to keep the street layout stable while selecting a pin. Height is compressed for legibility. Guidance indicates a bearing and distance.

At a mesh seam the capsule can rest on its lower side even when the character controller reports no floor. Recover fixed contacts below the foot, then check for walkable support around the capsule base if necessary. Limit step-down correction to previously supported movement and check final clearance. Preserve gravity on jumps and across real drops. This is shared controller behaviour and leaves the authored rig and fall clips intact.

## Kalos and Kalagun free roam · 28 December 2026

Kalagun is part of Kalos Capital. Both arrival points run the same controller, physics world, clock, weather and wallet. Load the original Kalagun neighbourhood on demand. The express stops and map connect distant coordinate systems without implying the guided expressway is open for manual driving.

The owner suspended Kalagun missions. Omit chapter UI, triggers and checkpoint writes from free roam. Keep authored story content and existing saves intact for a future campaign. Old chapter links go to Road 8. Keep the local seat supplement outside the checkout.
## Audit 06 · Trace road routes to island pins and adapt controls

Reuse the open road graph and test proposed links against fixed geometry. Stop driving guidance at road access and show bearings when validation fails. Recompute after 5 m. Add stop pins, fare, heading inset, adjustable joystick size, layout override, interaction key selection and standard pad inputs.

## Audit 05 · Sweep the camera past traffic and recheck vehicle exits

Sweep a sphere containing the near plane. Retract immediately, damp extension and check a raised view when following traffic gets close. Validate paths through the door and recheck occupancy before releasing each rider. Vary public pose step height and crouch by seat origin.

## Audit 04 · Anchor idle feet to the lift and fit planted shoes to grades

Restore the temporary IK pose before each mixer sample. Track ankles in the lift frame and replant beyond 12 cm. Sample heel and toe height and reject stair edges. Blend pitch using resolved acceleration.

## Audit 03 · Manual saves and second order

Keep separate slot ownership. West Island uses one atomic localStorage pair at kala.west.checkpoint.v1. Cases stay independent. Chapter One keeps its version 1 IndexedDB archive with an optional extra order, validated against courier, parcel and journal. Old saves need no mutation. Reuse the ₦1,200 fee.

## Audit 02 · street collision
Use versioned box dimensions in metres from street.ts and placement yaw from the instance. Retain the original terrain triangles and fallback shape classifier in explore/island.ts during migration. Replace the hidden eight-metre shore blocker with graded masonry and visible rails. The old constant cap would have left about 0.93 m above the highest sampled ground. Recheck the destination and capsule every fixed tick in explore/traversal.ts. Keep compact clearance for slides and rolls. F8 debug geometry is development-only.

## West Island controls · audit 00

Keep A/D lateral movement and steering, left/right arrows for turning or steering, Q for dodge and E for pickup. Share their definitions between touch buttons, keyboard consumption and help. Maintain independent physical owners for ArrowUp and W. Clear pending interaction and movement on blur or pause while preserving intentional menu travel requests. Let focused menu widgets handle arrows and space.

## Play Kalos integration · 28 December 2026

Keep the title menu, chapter saves, compiled rig and street audio from main. The new movement controller supplies the footfall cadence. Use A/D for local movement, Q for evasion and E for objects. Keep raw takes and all three local motion overrides outside the published tree.

## West Island equipment and touch actions · 28 December 2026

Share the same input ownership, animation pose layers, witness reports and physical response controller. Use replaceable device profiles and build geometry only on first use. Keep the test course, scripted inputs and observer cameras in the offline capture fixture.

## West Island close combat · 28 December 2026

Test the animated hand, foot or equipment tip during contact frames. Route each confirmed blow once into the existing local crowd solver. Keep actor proportions and the live fall controller.

## Grand Court traversal · 27 December 2026

Keep ordinary movement under the existing motor. For a vetted route, borrow the capsule while following the sampled path and hand back at the landing. Share constraints and hand targets with the patrol, with a lower automatic reach limit.

## West Island custody · 27 December 2026

Use the existing Rapier patrol and report as the authority for the journey. Hand off each actor between a live capsule and a seat at the door, layer hand targets over the current rig and restore bones before sampling again. Keep booking separate from proof, with a free timed release even if the wallet is empty.

## Keep a report separate from a chase · 27 December 2026

Treat a witnessed event as an allegation with its own evidence and outcome. Use the West Island free-roam storage key so resetting a map can clear active pursuit without erasing the record or altering campaign finances. Use real vehicle bodies with bounded dispatch, steering and sight updates. The interface displays five original harbour shields. See [wanted levels](WEST_ISLAND_PLACES.md#wanted-levels) for tuning and review rules.

## One door and two actors · 27 December 2026

Let one clock own the hinge until the driver is clear. Compose a procedural reach, pull and balancing step over the seat motion. Solve the contacts against the current door and driver bones. Restore those rotations before the next animation sample. Move Charles’s capsule with the step and transfer him into vehicle space before sampling the first frame of boarding. These choices keep the door open through the exchange and avoid a one-frame jump. See [West Island vehicle access](WEST_ISLAND_PLACES.md#paired-motion).

## West Island doors, traffic and lighting · 27 December 2026

Use surveyed lots and emergency records for a single map and doorway directory. Stream local furniture and collision shapes around Charles. Retire a scheduled traffic slot once before giving its car to the driving solver. Keep vehicle ownership local to free roam. Drive the sky and lights from the society clock rate, with weather selected independently. Bound local light counts for mobile rendering. See the [West Island field guide](WEST_ISLAND_PLACES.md).

## Preserve contact forces during cornering · 27 December 2026

Keep the free Rapier chassis and 60 Hz contact solver. Limit front slip with the measured approach angle and reserve lateral tyre capacity when braking. Bound yaw feedback by available grip, support and roll margin. Reduce assistance during deliberate slides and after impacts. Let tyre forces dissipate sideslip without overwriting velocity or orientation. Sample the West Island surface at each wheel using collider materials and fall back to the road graph for untagged contacts. See the [grip and cornering review](HANDLING_REVIEW.md).

## One physics owner during falls · 27 December 2026

Keep the existing 60 Hz Rapier world. Use swept contact and mass-weighted response for people, a separate collision layer during falls, and rotation-only pose transfer into the Creator rig. Suppress ordinary navigation and mixer writes until the supported pose can stand. Allocate full articulation to the lead and a limited number of residents.

Use the same body for an anchored fixture and its released state. Preserve structural buildings and permanent shop shells. Restore fixture state on district reset. Keep the WebGL inspection entry in scripts, outside the shipped player menus. See [the implementation notes](PHYSICAL_INTERACTIONS.md).

## Local travel and contact timing · 27 December 2026

Use the collision-resolved horizontal velocity in the character’s current frame. Keep view heading separate from travel on foot. A and D now step sideways in West Island. The arrow keys retain keyboard turning and both layouts steer in the car.

The Creator library has different 0.61-second left and right turn takes. Neither supplies a continuous shuffle. Keep these as short reactions and generate lateral foot paths on top of the existing gait blend. This keeps the owner’s compatible character skins, public fallback, vehicle takes and bone lengths intact. The direction label is for inspection. The blend uses continuous components, including between the eight named directions.

Keep the calibrated full-body car tracks in vehicle space. Their internal seat and latch timing takes priority over the foot controller. Use the same two-link solver for legs and existing contact work.

## West Island cabin fit · 27 December 2026

Use the owner’s two full-length FBX takes as the source of whole-body entry and exit. Keep their hip travel in car space and let the vehicle physics retain world authority. The same timing drives the door, hand contacts and parking interlock. Mirror the source for Charles and reuse its passenger orientation for both near-side rows. Keep the original Creator characters at full size during these takes.

Build walk-through interiors for controlled vehicles at runtime using per-platform measurements from the Creator exports. This keeps the original GLBs and compact traffic meshes intact. Preserve the previous action controller for checkouts without the private pack. Keep source files and retargeted data out of public Git.

## One capital · 26 December 2026

The owner chose a single city for the story. Kalos Capital and its existing districts supply the locations. Preserve Road 8, New Haven, Chapter One save IDs and older bookmarks. Keep playable exploration and guided routes distinct in the menu. The six feature branches plus the gait correction share the same history through 65a480a.

Distribute the controller-specific animation and contact tables with gameplay. Leave the FBX files, MP3s, the Creator source pack, the archive index and identity files outside Git. A missing custom action should still play the built-in performance and hand placement.

## West Island seat and hand targets · 26 December 2026

Derive seat positions and hinge data from the original Vehicle Creator exports. Record each rear door’s index ranges while packing the compact traffic body. Only player rigs split those triangles back out. The traffic cache and parked car geometry stay compatible. Use one street actor per reservation and serialize door use. Pair nearby actors through a shared world-space palm target after both mixers sample, restoring both poses before the next frame. Keep payments authoritative in the existing West Island wallet.

## West Island passenger and motion layers · 26 December 2026

Preserve the Rapier controller, vehicle exports and existing cast. Reuse the street actor for a private lift. Use one reserved front seat, lock propulsion during the door transition and return the resident to street navigation at drop-off. Keep both optional motion files out of public Git history. [See the animation handoff](WEST_ISLAND_ANIMATION.md).

## Island expansion · 26 December 2026

Keep Shore Drive available to the coastal line by rerouting the Grand service inland. Reuse the original survey and give a vehicle already turning at the two shared bends priority to clear. Use the same distance threshold to decide when a vehicle has committed and when a conflicting signal can go green. The original mismatch could hold the Grand bus at a red light for an extra cycle.

The island has its own temporary spending balance. Use the ₦100 shuttle fare already familiar from Kalagun, and reserve story save integration for a separate change. The [handoff](kalos-handoff/15-west-island.md) documents the four routes and how to try them.

## West Island traffic pilot · 26 December 2026

Use the shared road survey to seed two directed lanes. A fixed step governs queue spacing, right of way, minibus stops and crossing clearance. Keep the populations independent of graphics quality so changing resolution never removes an obstacle. Vary density outside the active area, reuse vehicle visuals and restrict kinematic colliders to 48 metres. Drivers use the Creator exports. Only the original nine player cars have the full driving model. Guided rides keep their own timing.

Expand within the island before opening another district. The [handoff](kalos-handoff/15-west-island.md) records how to repeat the pilot.

## West Island rendering and boarding · 26 December 2026

Keep the [graphics choice](kalos-handoff/15-west-island.md) inside free roam. Limit planar reflections to the lobby and post-processing to High. Keep the animated driver in the existing car frame from approach to handover. Use the Creator door hinge, cabin seat and the current physics body. The seat transition blends only when requested, preserving existing ride timing elsewhere.

## Kalos Grand passenger lift · 26 December 2026

Keep [Kalos Grand](kalos-handoff/15-west-island.md) in the island world. Moving doors update their physics bodies with their visible leaves. The cabin carries the player between two landings while the walking controller is suspended. Resume walking at the destination with the camera facing the exit. Keep forecourt entry as the default so existing drive and reset flows still work.

## West Island pilot · 26 December 2026

Keep [island gameplay](kalos-handoff/15-west-island.md) independent of the story save and guided timeline. The manual mode reads the surveyed terrain and Creator mechanical specifications. Existing tours retain scripted travel. Both paths use the same vehicle geometry. Keep the next district gated until its physical route is tested.

## Kalagun streets · 26 December 2026

Derive a [continuous street surface](kalos-handoff/14-kalagun.md) from the editable roads. Form kerbs only at its edges and leave junctions unstriped. Share the surface across the drive, ground checks and maps. Keep story access within New Haven while the surrounding roads form complete loops.

## Kalagun Expressway · 26 December 2026

Keep the [expressway](kalos-handoff/13-expressway.md) as a continuous chauffeur ride using the five planned road anchors. Reuse the Estates phone renderer and bake the existing apartment and grocer exteriors so the standalone file can reach the actual gate offline. The toll is scenic. Campaign travel, money and district access are unchanged.

## The Estates phone preview · 26 December 2026

Keep [The Estates drive](kalos-handoff/12-estates.md) in 3D if WebGL fails. Reuse the existing models, timeline and camera transforms for the software renderer. Restrict the reduced geometry and new camera menu option to The Estates. The user reported that earlier districts worked on the same phone.

## The Estates · 26 December 2026

Connect [The Estates](kalos-handoff/12-estates.md) to Civic Heights and the Financial District using shared approach streets. Keep the school, shops and emergency facilities on the public side of Amara Gardens. Put the gate stop on the Lake Club ride. Assign area 8 to the new district and reserve 9 for the New Haven directory inset while preserving Kalagun property IDs.

## Emergency services · 26 December 2026

Use roadside plots in all seven capital districts and retain the IDs of the three repurposed New Haven buildings. Give Owunara a separate local vigilante headquarters. Keep physical facilities and dispatch gameplay separate. The [service directory](kalos-handoff/11-emergency-services.md) presents Kalagun as an inset because the two maps have separate coordinate systems.

## Financial District · 26 December 2026

Keep the original Finance Avenue and Mega Park coordinates. Use a separate chauffeur loop through the commercial streets to show Skyline Flyover from both levels. The through route at the eastern interchange crosses above the garage approach. Bake kerbs only at street level so crossing traffic can pass below the decks. Leave the Eastern Ring available for the eventual Kalagun connection and preserve the prologue.

## Civic Heights · 26 December 2026

Keep the original Civic Boulevard alignment and its connection to East Gate Road. Turn the review drive through the diplomatic quarter and estates to face the Assembly at the end. Preserve the eastern continuation for the Financial District and leave the story route unchanged. Derive the kerbs and asphalt from one road union so the medians and minor-road markings leave turning space. The new preview uses the same isolated player as Portside and Owunara.

## Owunara · 26 December 2026

Name the fifth district **Owunara, the Cradle of Kalos**. Use Owunara for official signs and map labels. Keep Owu as the local short name in Owu Junction, Old Owu, New Owu, Owu Farmlands and shop names. Keep the internal `owu` key and export flag stable. Keep the village inside the capital and the Industrial Belt within Portside. Use the existing Freight Avenue gate and retain the future Old Market Road approach. Vary surface material, wear, width and vehicle speed from the paved gateway to the farm tracks. The chauffeur preview remains separate from campaign saves and exploration.

## Kalos Capital district plan · 26 December 2026

Retain Portside's Industrial Belt. Replace the separately planned industrial district with a partly developed village inside the capital. Its identity comes from older homes, local structures, public sculpture and community life. See the [village brief](kalos-handoff/08-village.md) for the owner's references and proposed street design. This decision leaves the existing four districts and Kalagun unchanged.

## Kalagun walking, jogging and sprinting · 24 December 2026

Choose movement from resolved horizontal speed so property limits and obstacles also slow the animation. Preserve legacy clip keys and the existing indoor Shift jog. Reserve C for holding a walk on foot in Kalagun.

## Public Kalagun build · 22 December 2026

Keep the public game playable from a fresh checkout without adding recording libraries or private motion takes. Vite and Vitest generate missing sound effects from code. Existing local effects take precedence. Keep the two private import workflows documented for the project owner.

## Creator characters throughout the game · 22 December 2026

Use the same KoK Character Creator body builder everywhere a person is visible. Render the same mesh from close range to the edge of each preset’s crowd radius. Reduce distant pose updates and shadows to control cost. Only the circular ground contacts remain instanced. This preserves the resident’s face, clothing and animation state while the camera approaches.

Names, asset IDs, occupations, routes and saves stay stable. The driver keeps the steering pose. Free Drive passengers now take different seated character designs from the existing roster. The physics test uses Charles above the original collision capsule. The mesh-free source skeleton remains available to retarget motion.

## Isometric routes and shoe contacts · 22 December 2026

M now pauses Chapter One and opens the existing isometric atlas. Clicking a building targets its frontage and a ground click uses the terrain height to invert the projection. Up to six ordered waypoints belong to the active friend for this session. Reaching within 2.1 m advances the queue. The story task stays intact. The HUD distances measure straight legs, so the player chooses a way round obstacles.

The local player includes the supplied contacts and a new steel grate at the compound entrance. A checkout without that private bank uses the existing distributable steps. The three proposed Kalos buildings belong in Building Creator until a prologue integration pass.

## Kalagun sound and movement · 22 December 2026

Use explicit Shift for an indoor jog, clamp retained momentum, keep the wall sweep and disable stationary interior jumps. H sounds the car horn. The engine follows RPM and load, with wheel and impact effects coming from the solver. Preserve the master volume and save format. Use a local CC0 and synthesized effects bank for offline playback.

## New Haven interiors · 22 December 2026

Keep the occupied ground floor and exposed upper deck of the shared flat. Reggie has a longer route to collect the K17. Charles can reach the grocer on foot. The old state planning diagram stays separate from this local metre-scale district.

Use the creator's exported dimensions, split walls, furniture and colours to make cached game geometry. Compact units take just the first floor. Runtime stairs pair visible steps with walkable ramps. In this district only, movement follows the contact normal on stairs. A forward sweep reduces speed near obstacles. Each door owns a rotating rigid body and opens away from an approaching protagonist. The door waits until both players clear its arc. Props and interiors draw only near the active character. World collision remains present beyond the draw range.

## Creator cast · Road 8

Keep the seed, character IDs, wardrobe slots and Day One save schema. Generate a single vertex-coloured skinned mesh per detailed actor. Use the existing street schedules and distant instances. Give close pedestrians Rapier capsules with a separate release distance. Drive movement at 60 Hz and apply ground reactions from resolved displacement and car contacts. Keep the optional privately supplied motion bake outside version control and build a complete offline player locally. Clean source builds use adapted Tyron loops and authored reactions.

## Free Drive · Kalagun

Keep the existing Rapier world and 60 Hz clock. Apply spring, tyre and drivetrain forces at independently sampled contacts and render their motion directly. Keep scheduled services on their authored routes. The Kalagun road graph, Tyron-derived actors and the 28 Vehicle Creator exports supply Free Drive. It uses a temporary day and per-model garage data, preserving chapter saves. See [the controller decision](DRIVING.md).

## Kalagun street edition

Preserve the v1 chapter and use optional per-protagonist greeting history. Keep the original Tyron character and motion transfers. Derive shifts from the campaign clock and spend rig updates by proximity. Preserve WebGL 2 with a baked ground light field, filtered probe, selective screen reflections and an optional HDR pass. Keep the camera rig in development tooling. [Implementation and evidence](LIVING_KALAGUN.md)

## Cast and motion

The owner requested Tyron animation assets and the character design method for both leads and NPCs. Adapt the clothing and skinning techniques and retarget the in-place movements from five GLBs. Preserve Kala's facial features, jobs, palettes and playable skeletons. Keep the extra hand joints on the two leads. Use a single vertex-coloured material on each resident. Bake motion offline and share the clips in memory. Run prop contact after the mixer and keep that transient state out of saves. [Source mapping and evidence](CAST_AND_MOTION.md)

## Kalagun · Chapter One

Adopt V2.0 in place at the owner's request. Keep the prior master in Git at `478544b`. Extend the shared KoK runtime with Tyron components and local media. Leave the legacy preview and its saves isolated. A separate v1 chapter archive and revision checks avoid accidental conversion or lost updates. Use integer kobo and a single recorded completion per delivery and supper. Provisional items include prices, Bisi, dialogue, Flite guide voices, power duration, route, supporting buildings and interior dressing. Preserve the finished source property in the creator pack.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

## Phase 01

- Start with the browser host and the approved TypeScript, Vite, React, Zustand, Vitest, and Playwright stack. Introduce later dependencies when their systems can run and be tested.
- Make the first persistent document the menu preferences. IndexedDB writes commit before the preferences are applied. The shared save repository interface establishes the future host boundary.
- Ship development and player previews from one application entry point, using Vite modes. Studio menu entries appear only in the development edition. Modal menu settings and credits are the first interactive destinations.
- Keep key art in `src/assets/` for local bundling and register its provenance separately. Use the original lion emblem as an independent reusable vector.

## Phase 02

- Use Three.js 0.181.0 and Rapier 0.19.3 for the WebGL 2 test yard. Rapier's compatibility package bundles WASM without a separate runtime request or bundler plugin.
- Open a dedicated development route from the Phase 01 menu. The route loads Three.js, Rapier, and fixture assets on entry and is excluded from the player build.
- Use a kinematic capsule as the movement fixture. Yard solids and experimental crate loads give the controller, camera and renderer repeatable collision and performance checks.
- Default graphics to Low. Persist the preset with a versioned upgrade of the menu settings document. Keep diagnostic camera settings local to the visit.

## Phase 03

- Use an append-only browser registry with permanent asset IDs and atomic revision checks. A rollback creates a new revision.
- Serialize editable procedural parts as a versioned BB blueprint. Use GLB for interchange of authored 3D models and compatible skinned animation. Imported geometry is edited externally and replaced through the registry.
- Start with procedural texture patterns, full and reduced previews, and declared box colliders. The inspector reports measured geometry and estimated uncompressed texture sizes.
- Load the Asset Library separately from gameplay and the test yard. Use targeted Vite development pre-bundling for the Three.js add-ons so an initial import or export can reuse the same Three.js module. [Vite dependency optimization](https://vite.dev/config/dep-optimization-options)

## Phase 04

- Use a 4 m terrain lattice, sparse absolute height edits, and the same triangular interpolation for surface clipping and asset elevation.
- Embed procedural asset revisions in portable world blueprints. Generate repeated placements from stable layout-cell IDs and the seed, with separate per-placement overrides.
- Use a development-only editor with coordinate entry and map picking. Store one authoring draft checkpoint per browser origin and allow interchange through JSON.
- Treat markers and routes as planning data. Use the Market Quarter fixture to validate the editor before developing the playable Kalagos district.

## Phase 05

- Use original code-authored skinned prototypes to test the shared humanoid rig. Use separate skeleton and mixer instances for both protagonists.
- Use Kala Works for the movement and switching trial. The standalone physics yard retains its probe fixtures, and Market Quarter remains an authoring fixture.
- Drive the movement blend from measured horizontal motion and physics grounding. Keep both capsule bodies in one world during a switch.
- Save two outfit choices and a toggleable accessory per protagonist in the browser. Position and facing belong to the current trial session.

## Phase 06

- Add Explore Kalagos to both browser editions and load its engine and district data on entry. Keep the story and save-slot destinations marked as unavailable.
- Bundle a curated Market Quarter blueprint under its own world ID. Keep the Phase 04 fixture available for authoring and share the terrain and road mesh functions between them.
- Use the same district triangles in rendering and Rapier. Generate solid colliders from the embedded asset snapshots and keep static render instances in 24 m batches.
- Use authored pedestrian edges and shortest walking paths to five landmarks. Snap the routing origin to the nearest edge and display the off-path approach separately. Keep waypoint state local to the visit.

## Phase 07

- Fit Clockmaker Flat and Ade Provisions inside their existing Market Quarter placements. Structural modules replace the solid façade blocks at those two buildings and leave openings for doors.
- Use real thresholds inside the district physics world. Lazy-load the furniture kit when opening a door and unload its meshes, lights and furniture colliders when both protagonists move away.
- Store resident access and room changes in a separate versioned IndexedDB record. Keep location and door angle scoped to the visit.
- Connect local fixture state to authored electric and water feeds. Use a shorter, room-bounded camera inside and preserve the shoulder camera outdoors.

## Phase 08

- Place six authored residents in the existing Market Quarter. Route timed activities over the current pedestrian graph and use one-hour clock advances for repeatable schedule checks.
- Keep identity categories independent of simulation level. Allocate and release the rendered resident by distance. Retain the time-based schedule and significant interactions in data.
- Save local clock and protagonist-specific conversation history in its own versioned IndexedDB document, with bounded retention and atomic updates.
- Start traffic with scripted, directed road lanes and crosswalk yielding. Keep the vehicle gameplay phase responsible for driving, physical collisions and ownership.

## Character refinement

- Refine both playable protagonists before vehicle work while preserving the approved character identities and wardrobe keys.
- Use measured CC0 finger binds from Quaternius UAL1. Adapt the offsets to the existing arm stance and keep the 17-joint base for residents. Keep the extracted data and reproducible script in the repository.
- Inspect the runtime models directly from the Asset Library under the permanent character IDs. Keep outfit and accessory changes local to the inspector preview.

## Kalagos launch recovery

- Store Vite's development cache in a dedicated ignored workspace directory and pre-bundle the Three.js and Rapier entry points before visiting lazy routes. [Vite dependency pre-bundling](https://vite.dev/guide/dep-pre-bundling)
- Handle a rejected district module import in the route shell so the player can reload the current page or return to the menu.

## Phase 09

- Use arcade longitudinal control and lateral grip over dynamic Rapier chassis, with a single collider each, continuous collision detection, and upright rotation. Directional velocity loss at an impact drives component condition and mesh changes.
- Add one compact, a heavier delivery van, and three kinematic traffic vehicles. Put the existing danfo on a short passenger service that shares the crosswalk-yielding lane and holds the destination for alighting.
- Add a separate version 1 vehicle record with atomic ownership, parking and component updates. Park and stop the vehicle before exit and check the pedestrian capsule at the exit position.
- Make registration, servicing and towing available as prototype interactions. Prices, paid transactions and commercial transport systems rely on subsequent economy work.


## 25 December 2026 · West Island

Keep the Kalos chauffeur preview separate from Kalagun free driving. A fixed 60 Hz simulation gives the prologue a repeatable dialogue window. Measure from departure through braking to a complete stop. Place lightweight exteriors along the route in 128 m sections, retaining up to five sections at a time. Full editable KoK projects stay in the creator. Distant buildings, roads and shorelines remain in the scene.

## 25 December 2026 · West Island street life

Retain the deterministic chauffeur route to preserve the conversation window. Use the same analytical road profile for raised crossing geometry and wheel contacts. Fit the cabin to the unscaled KoK cast. Reuse the five platform records for compact, sedan, SUV, pickup and van proportions, with separate controls for wheelbase, glazing, trim and body geometry. Leave the existing Kalagun driving fleet unchanged.

## West Island atlas · 25 December 2026

Use a lazy sandboxed map frame in a modal dialog, following the Kalagun atlas pattern. The vehicle renderer stays mounted. Pass the paused route distance into the atlas model, which obtains the car position and heading from the same pose function as the ride. Accept the close message only from this frame. Keep map controls independent of character and vehicle input.

Use compositor transforms while a gesture is in progress and redraw at rest. Anchor pinch zoom at the two contacts, constrain the view to the island shoreline and restore the world coordinate at the centre when the viewport changes.

## Audit 01 · West Island simulation

Use the shared 60 Hz FixedStep with its five-step catch-up limit. Sample melee contact volumes in simulation coordinates, including device length, without reading a rendered skeleton. Compute projectile origin from a grip proxy and aim from yaw, pitch and shoulder offset. Advance boarding and passenger reservations on simulation ticks. Commit displaced drivers after chassis synchronization. The renderer can pose the actors without registering another contact.

For an interrupted takeover, let the existing driver finish leaving safely but prevent the player from acquiring the seat. Latch obstruction, loss of balance or excess speed in simulation. Keep the replay instrumentation in the development script only.

## West Island citizen pilot · 30 December 2026

See [implementation, coverage and limits](CITIZENS.md) for the local West Island branch.

## West Island storm · 30 December 2026

See [weather, handling, tests and limitations](WEST_STORM.md).

## West Island compounds · 30 December 2026

Use stable original plot codes; choose safe setbacks and parking deterministically, keep emergency exits open and leave constrained lots intact. Grand has a controlled barrier while ordinary compounds have open gates. See [WEST_COMPOUNDS](WEST_COMPOUNDS.md).

## West Island rear-land infill · 30 December 2026

Preserve the 600 original addresses; add deterministic low-rise residences, short local closes with safe links where surveyed, accessible gardens and coherent residual green belts. Existing transit stays on existing routes. See [WEST_INFILL](WEST_INFILL.md).

## West Island basketball and tree planting

See [sports sites, canopy constraints and review procedure](WEST_INFILL.md#west-island-basketball-and-tree-planting).

## 30 December 2026 · Navigation and controls

The public launch menu exposes one playable entry. Direct historical routes remain available to the developer. Use F2 to hide information while leaving H for grapple or horn and C for crouch. Preserve the independent pause affordance on touch. Store preferences and per-state pad geometry separately from character checkpoints. Keep the projection and hit testing aligned, and use the same shoulder side for both rendering and device fire.

## 31 December 2026 · West Island neighbourhood pilot

Preserve the live fleet and staffing until the pilot passes physical routes and occupancy tests. Fixed five-minute service events use the same clock as continuous route interpolation.

## West Island commute delays

Use a separate travel delay for each trip and keep the city clock running. Sample nearby street actors on the simulation clock. Reuse the delayed location for the assigned car, shift attendance and inspection. Older v1 checkpoints default to clear routes.

## Daily life

Keep a sorted registry assignment record in the optional district save. Reject incompatible new registry records before changing the player. Reuse the existing driver controls and kerb braking for the Grand trial. Start physical sedan guidance only on the development branch with the motor flag. Keep observed simulation costs separate from software WebGL frame times.

## 31 December 2026 · West Island population

Allocate one primary resident per mapped flat, keep the 24 established residents and use a separate guest register. Derive everyday schedules from stable IDs. Store sparse travel delays and greeting cooldowns on the existing district save. Existing snapshots initialize missing fields. Keep the expanded census in the district development trial.

## West Island ambient patrols

Keep calls independent of player wanted and custody state. Use a single saved incident with randomized quiet time. Share a skeleton-based seated pose solver across venues and flats. See WEST_PATROL.md.

## West Island | Independent pursuits

Use the shared street graph as a distance estimate for live steering. Keep driver intentions and officer decisions in the checkpoint. Reserve the legacy loop for migrating earlier saves. See WEST_PURSUIT.md.

## West Island | Officer sightings and contact

Choose response roles from position, visibility and condition. Keep a separate sighting per car and transfer incoming velocity into existing street contacts. See WEST_RESPONSE.md.

## Standoff motion sources

Retarget Mixamo K167 and K206 for ambient cover only. Keep the existing player role assignments and original procedural fallback. Use independent per-actor phases and simulated visibility. See WEST_STANDOFF.md.

## 31 December 2026 • West Island shore release

See [coast and working week](WEST_SHORE.md) for cast scope, persistence, release checks and outstanding limits.

### West Island household travel

Keep a stable roster independent of the visible crowd budget. Use reciprocal links across homes, separate sleeping spots within each flat and individual trip windows. Assign commuter demand to pooled cars with a preference for nearby corridors. Defer parking changes while a car is visible or in use. Preserve existing service reservations and leave a portion of bays vacant.

### Walking commutes and household stops

Keep the original home allocation and vehicle navigation. For walking, use the width and tangent of the mapped road to choose a continuous pavement route with a penalty for asphalt exposure. Check approaching traffic at the kerb. Consecutive indoor tasks sharing the same destination keep the resident there until departure.

### Beach visitors and hotel guests

Keep the 1,500 household records stable. Assign separate visitor IDs to usable shoreline sections and overnight rooms. Use the same local coordinates for guest positions, models, counter orders and destinations. Route arriving cars to the court and continue to the counter on foot. Clip West Island yacht piers at the seawall.

### Footstep timing and rain

Keep the existing stride clock for animation. Emit sound from each ankle after a lift and descent, and sample the landing shoe against the same rotated pool planes and irregular edges as the rain shader. Covered areas suppress splashes and fade any remaining wet shoe sample. Vehicle spray remains independent.

### 1 January 2027 • Preserve the district during interior review

Use two address selectors for this experiment. Share the Tide landing origin across the floor plan, lift, building and household routes. Split the slabs around the flights and lift. Retain the original front and rear thresholds and bedroom and balcony anchors. Ajara keeps the till and dining positions with its new service rooms behind them.

### 1 January 2027 • West Island rollout

Use shared plans parameterised by venue use, width, depth and existing floor count. Keep indoor stairs and lift positions consistent across construction, physics and navigation. Preserve circulation space in narrow buildings by combining service functions. Keep Kalos Grand on its bespoke plan.

### 1 January 2027 • West Island pedestrian conversations

Keep the authored routes, population order and household schedules. Check live positions and collision geometry when pairing residents and while they interact. Street pairs require a free approach. Service desks use an upper sightline so ordinary counters can stay between the participants. Keep local detours transient and separate from the destination and save data. Move the shared lane walking line to 3.73 m from the centre to clear the 4.35 m lamp line.

### 1 January 2027 • West Island NPC animation

Opt into NPC-specific playback at the scene boundary. Preserve both leads' controllers, route speeds, private motion pins and native clip durations. Use one captured conversation gesture per speaker and animate only the relevant face vertices. Ship together with the approved street navigation and interaction changes.

## 1 January 2027 · West Island player impacts and crossings

Separate pedestrian contact, chassis approach and hard landings before applying player recovery. Use the movement controller to limit the actual injured stride. Measure the hit collider directly so taller structures above a sill do not mask its height. Hand deep exits back to gravity beyond the edge.

## 1 January 2027 — Traffic control

Apply tyre impulses to nearby traffic so the physics engine can retain momentum and rotation after contact. Keep pitch and roll visual on planar traffic bodies. Reduce wet driving speed and increase following distance. Apply the wet grip penalty once. Limit live household manoeuvres to six for simulation cost.

## 1 January 2027 — Expansion foundation

The actual West Island registry includes eight co-working hubs and eleven accountants’ offices. Neither print works nor post offices occur there. Select courier origins from the actual registry and retain both types for other districts. A single ticket belongs to the active lead and pays once within the existing wallet ceiling. Repair and fuel use the same service call so a stranded player can walk to a counter. Use a provisional 42 km full tank under undamaged driving, with additional fuel use for fuel system damage. Health gates pace and treatment. It does not create an additional death or campaign reset rule.

World detail uses the existing batches. Keep road signals and smoke within two instanced meshes. Bin road samples in 50 m cells and preserve the original nearest-point tie order. Use the Kalagun workshop as a second service consumer. Old Town uses the exterior rules along its guided road and remains guided.

## 1 January 2027 · District transformation formula

Carry shared behaviour across districts through one complete local journey. Derive each district’s architecture, routines and trade from existing sites and local demand. Treat West Island counts as measurements. The [formula](district-development/WEST_ISLAND_TRANSFORMATION_FORMULA.md) separates surveyed facts from proposed play.
