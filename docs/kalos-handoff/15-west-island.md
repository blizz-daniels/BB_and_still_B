# West Island free roam and the capital model pass

## West Island transport and street trade · 26 December 2026

Choose **Explore West Island**. Tap the contextual action or use **F**. Cars and lift controls take priority. The other capital districts retain their guided drives.

- **Map & pause → Places** pins an entrance. See the [West Island field guide](../WEST_ISLAND_PLACES.md) for public rooms, service counters, vehicle access and the day and night cycle.
- **Pick up** a waiting resident beside the passenger door while stopped. Tap **Drop off** at the destination. The red sedan outside the Grand starts beside Nana and Oge. Use **Rear pickup** and **Rear drop** to manage the second rider separately. Wait for each door to close before using the next one. [Motion pack, controls and validation](../WEST_ISLAND_ANIMATION.md).
- **Greet** a neighbour beside the Grand. At roughly one metre, Charles and a calm neighbour can shake hands. Step back to wave. They turn to Charles and remember a previous greeting. A recent scare changes their reply.
- **Buy** at the front of a produce stall. Stand close to the counter and wait for the seller to pass Charles his parcel. The prompt shows the price and remaining cash. Aunty B sells pineapple near the Grand. Eka sells plantain along Marina Drive.
- **Board** a stationary yellow minibus at a white square on the pause map. A single boarding costs ₦100. Tap **Stop** on the way to request the next stop. For a short test, board at Grand and request Marina. The bus waits at marked stops, and Charles needs an open landing on the pavement to exit.
- **Map & pause → Street activity** changes the population independently of graphics. Resume to let traffic change out of sight. **Reset at hotel** or **Start in 601** resets the island, including the cars, the ₦1,000 local wallet, purchases and greeting history. The story account is unaffected.

| Setting | Vehicles on four two-way circuits | People across West Island |
| --- | ---: | ---: |
| Quiet | 194 | 257 |
| Normal | 367 | 500 |
| Busy | 488 | 607 |

These are reset totals. Only nearby people and vehicles are drawn. Grand runs inland via South Quay and Yacht Club Lane. Shore follows the perimeter. Palm serves the hotels and East Terrace. Club links the eastern gardens to Seaview. The four circuits total 10.81 km measured down their centre lines. Each has a pedestrian crossing and a return service. Each colour on the pause map follows one circuit.

The simulation lives in `src/gameplay/kalos/explore`. Check `flow.ts` for the roads, stop positions, signal clearances and turn priorities. `publicLife.ts` sets footway destinations and reactions. `economy.ts` owns the local wallet and boarding state. `streetFurniture.ts` builds the stands, shelters and crossings. `streets.ts` links those systems to character animation, Creator vehicles and local Rapier bodies.

Run `npm run check` and `tests/browser/island-play.spec.ts`. Inspect a second signal cycle and a return journey when changing the network. Test an occupied landing, a low balance, a queue behind a stopped car, and a shop beside a building. The demonstration edits several gameplay sessions together with scripted controls, camera positions, captions and game sound effects.

## WebGL lighting and driving · 26 December 2026

**Explore West Island → Map & pause → Graphics** changes quality without moving Charles or his car. Select **High**, then **Resume**. WebGL defaults to Balanced on narrow screens and coarse pointers. Larger desktop views default to High. The choice lasts for the session. Light 3D remains available without WebGL 2 and has no quality selector.

High uses a depth texture for contact shading, edge filtering, glow and tone mapping in the running game. Half-float colour buffers enable the lobby reflection. The reflection uses a second camera only when close to the lobby. Balanced releases these targets and retains textured ground, warm lighting and paint highlights. The maximum render widths are 960 on Balanced, 1280 on compact High and 1520 on desktop High. The actual size also depends on the viewport and pixel ratio. The live camera already sees many objects. Keep out-of-range mainland towers out of the island batch. During development the same forecourt view submitted about 259,000 triangles in its main pass after culling, down from about 2,088,000. These are geometry counts, not frame rates.

To drive, approach the driver's side of the stopped vehicle. Tap **Enter** or press **F**. The camera swings to the door, Charles turns and lowers himself into the seat, and the brakes hold until the door closes. Use **Steal** for an unoccupied private or service car and **Hijack** to have a stopped traffic driver yield the seat. Opening the map pauses the transition. Reset clears it. Press **F** or tap **Exit** after stopping. Charles opens the door and steps onto a checked spot on the driver’s side. Drop off any passenger first.

For a repeatable review, walk from 601 via the lift, follow the lobby inlay to the forecourt, board the rust-red Market Street Sedan and take Marina Drive west to Shore Drive. The demonstration uses scripted input through the player controls with the HUD omitted. The WebGL camera supplies the image. Footsteps and car effects from the game's audio bank are mixed separately for the recording. The output frame rate is independent of live performance.

## Kalos Grand · Room 601

In **Explore West Island**, choose **Map & pause → Start in 601**. This restart places Charles in the hotel and restores the parked vehicles. Walk through the automatic doors. Turn right along the runner, then right at the bronze lift surround. Enter the cabin, tap **Lobby** or press **F**. The lift closes, descends and faces Charles toward reception and Grand Court. Walk straight ahead through the double doors to the cars. To go back upstairs enter the lobby from the forecourt, cross the floor medallion and use **Floor 6** in the lift. The car comes to the landing automatically.

The four guest suites, gallery, passenger lift, lobby, reception and seating share the island coordinate system and physics world. The landing panels cannot open away from the car. The floor indicator follows cabin height. On the sixth floor the renderer skips the hidden city while its physics stays active. Floors between the lobby and level six, the other upper storeys and staff areas have no playable rooms or stops. The guided chauffeur sequence keeps its original exterior.

Run the physical round trip in `tests/unit/grand.test.ts`. In the browser check both starting locations and verify that the map still returns you to the parked cars. The cinematic uses a scripted walk, a separate camera and offline lighting. Use direct WebGL captures to assess gameplay graphics.

26 December 2026 · [Handoff index](README.md)

## How to play

Open **Kalos Capital → Explore West Island** at the hotel. Start as Charles beside the Market Street Sedan. The yellow button boards the nearest available civilian car. Stop before getting out. Use **Map & pause** to check cars and your position, return to the hotel or go back to the guided rides. The standalone file omits the return to the main menu.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Walk, turn, accelerate or reverse | WASD or arrows | Hold arrows |
| Look around | Drag the view | Swipe the view |
| Enter or exit | F | Enter or Exit |
| Front passenger | P | Pick up or Drop off |
| Rear passenger | O | Rear pickup or Rear drop |
| Horn | H | Horn when available |
| Walk slowly | C and forward | Keyboard only |
| Sprint or handbrake | Shift | Run or Slide |
| Jump or brake | Space | Jump or Brake |
| Pause and map | M or Escape | Map & pause |
| Reset | R | Reset at hotel |

Three vehicles start in the hotel forecourt. Six more occupy checked parking strips on Grand Court. The live map uses the island shoreline and survey. Every physical car keeps its own transform, suspension, condition and wheel rotation during the session. The pilot uses the real Rapier character, driving controller and Kalagun animation library. It leaves campaign storage untouched. Leaving the mode or reloading clears the session.

## World and assets

- The island uses the rendered terrain triangles, a hotel apron, streamed public rooms, street props, driveable service vehicles and a seawall. The camera follows the controlled subject and shortens its boom near fixed geometry. The directory covers 600 ground floors. Small ornaments and landscaping are decorative.
- The exterior kit adds windows, sills, rainwater pipes, lighting, cooling units and regional treatments. It covers the main capital, village, industrial, public service, neighbourhood and New Haven building generators. Some architectural elements are shared across many lots. Existing handcrafted landmarks retain their own designs.
- The 100 guided car choices remain variations of the original platforms. The shared render cache includes eleven Creator exports with cabin geometry, paint, wheel and door data. Road traffic, service vehicles, motorcycles, kekes, buses, port tractors and parking rows use these exports. West Island free roam provides nine initial civilian vehicles, five service vehicles and access to stopped road traffic. Guided drives retain their scripted fleets.
- [Vehicle Creator boat workshop](https://github.com/blizz-daniels/Kok-Vehicle-Creator/commit/85cd3af317b40e70e4ed63aafd346d5208d901d5) supplies the marine source. Sync the six designs in `models/marine.ts` and retain the game tide function. A standard scene inventory found 24 cruisers, 24 water taxis, 18 canoes, 18 pilot launches and one freighter in the harbour and lagoon scenes, three sailers at Alero Lake and four launches at the forest river. The Boatyard has trial controls and recipe and GLB export. In the world the boats are moored.
- Run `node scripts/pack-traffic.mjs` after changing the original GLB or recipe pairs. Run `node scripts/bake-arrival.mjs` after changing the Road 8 buildings. Rebuild the offline island with `node scripts/preview-west.mjs West-Island.html`. Include all guided drives and the atlas with `node scripts/preview-west.mjs --capital Kalos-Capital.html`. A browser with JavaScript is required. The island uses WebGL 2 or a lower-resolution software renderer.

## Validation and next work

The gameplay smoke test lives in `tests/browser/island-play.spec.ts`. Verify a touch entry, acceleration, steering off the route, braking, safe exit, re-entry, pause, reset and return to the capital. Check a phone viewport in landscape and portrait. The scene audit checks finite instance transforms. It does not certify every building or clearance by eye. Test actual phone and minimum-spec Windows performance separately.

Keep the causeways and Lagoon Bridge closed until their driving surfaces, collisions, streaming and safe exits are ready. Continue through Lagoon Bridge into Old Town after West Island review. NPC schedules, service response, marine piloting and new enterable interiors remain separate work.