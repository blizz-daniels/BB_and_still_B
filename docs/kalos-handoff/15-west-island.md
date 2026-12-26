# West Island free roam and the capital model pass

## West Island street life · 26 December 2026

Open **Explore West Island**. Walk to the pair outside the hotel and tap **Greet** or press F. Cars and lift controls retain priority. Facing the street from the hotel, go left for the Grand / Marina shelter and the raised zebra beyond it. Go right for the signal at Garden Boulevard and Court Avenue.

Choose **Map & pause → Street activity**. Traffic changes outside the immediate area, so a queue stays intact. Choose **Reset at hotel** for the new starting population immediately. This also resets Charles and the nine player cars. **Resume** keeps the current state. The selection lasts for this session and is independent of Graphics.

| Setting | Vehicles on both lanes combined at reset | People across the pilot area |
| --- | ---: | ---: |
| Quiet | 80 | 16 |
| Normal | 144 | 28 |
| Busy | 192 | 34 |

These are whole-route counts. Only nearby people and vehicles are drawn. Check the two-way loop in `src/gameplay/kalos/explore/flow.ts` when moving road junctions. `publicLife.ts` contains the walking routes and greetings. `streets.ts` connects both populations to the Creator meshes, character performances, signal lamps and local Rapier bodies. Pause suspends them. A hotel reset reseeds them. There are no save changes.

Run `npm run check` and the West Island browser tests. For a manual check, hold a lane on foot and step away, watch a yellow minibus pull in and depart, then wait for a second crossing. Check the traffic signal from each arm of the junction. Verify that a pause never advances a queue. On the next expansion, check footways around the waterfront before adding new paths, then add alternative vehicle turns and ways around long blockages.

## WebGL lighting and driving · 26 December 2026

**Explore West Island → Map & pause → Graphics** changes quality without moving Charles or his car. Select **High**, then **Resume**. WebGL defaults to Balanced on narrow screens and coarse pointers. Larger desktop views default to High. The choice lasts for the session. Light 3D remains available without WebGL 2 and has no quality selector.

High uses a depth texture for contact shading, edge filtering, glow and tone mapping in the running game. Half-float colour buffers enable the lobby reflection. The reflection uses a second camera only when close to the lobby. Balanced releases these targets and retains textured ground, warm lighting and paint highlights. The maximum render widths are 960 on Balanced, 1280 on compact High and 1520 on desktop High. The actual size also depends on the viewport and pixel ratio. The live camera already sees many objects. Keep out-of-range mainland towers out of the island batch. During development the same forecourt view submitted about 259,000 triangles in its main pass after culling, down from about 2,088,000. These are geometry counts, not frame rates.

To drive, approach the driver's side of the stopped vehicle. Tap **Enter** or press **F**. The camera swings to the door, Charles turns and lowers himself into the seat, and the brakes hold until the door closes. The nine driveable cars share this sequence. Opening the map pauses the transition. Reset clears it. Press **F** or tap **Exit** after stopping. The existing exit places the player beside the car.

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
| Sprint or handbrake | Shift | Run or Slide |
| Jump or brake | Space | Jump or Brake |
| Pause and map | M or Escape | Map & pause |
| Reset | R | Reset at hotel |

Three vehicles start in the hotel forecourt. Six more occupy checked parking strips on Grand Court. The live map uses the island shoreline and survey. Every physical car keeps its own transform, suspension, condition and wheel rotation during the session. The pilot uses the real Rapier character, driving controller and Kalagun animation library. It leaves campaign storage untouched. Leaving the mode or reloading clears the session.

## World and assets

- The island uses the rendered terrain triangles, a hotel apron, solid lot envelopes, street props, service-vehicle colliders and a seawall. The camera follows the controlled subject and shortens its boom near fixed geometry. Other building shells are exterior landmarks. Small ornaments and landscaping are decorative.
- The exterior kit adds windows, sills, rainwater pipes, lighting, cooling units and regional treatments. It covers the main capital, village, industrial, public service, neighbourhood and New Haven building generators. Some architectural elements are shared across many lots. Existing handcrafted landmarks retain their own designs.
- The 100 guided car choices remain variations of the original platforms. The shared render cache includes eleven Creator exports with cabin geometry, paint, wheel and door data. Road traffic, service vehicles, motorcycles, kekes, buses, port tractors and parking rows use these exports. Parked scenery uses a single mesh. Emergency vehicles are reserved for scenery. Only the nine civilian cars on the island have player controls in this mode.
- [Vehicle Creator boat workshop](https://github.com/blizz-daniels/Kok-Vehicle-Creator/commit/85cd3af317b40e70e4ed63aafd346d5208d901d5) supplies the marine source. Sync the six designs in `models/marine.ts` and retain the game tide function. A standard scene inventory found 24 cruisers, 24 water taxis, 18 canoes, 18 pilot launches and one freighter in the harbour and lagoon scenes, three sailers at Alero Lake and four launches at the forest river. The Boatyard has trial controls and recipe and GLB export. In the world the boats are moored.
- Run `node scripts/pack-traffic.mjs` after changing the original GLB or recipe pairs. Run `node scripts/bake-arrival.mjs` after changing the Road 8 buildings. Rebuild the offline island with `node scripts/preview-west.mjs West-Island.html`. Include all guided drives and the atlas with `node scripts/preview-west.mjs --capital Kalos-Capital.html`. A browser with JavaScript is required. The island uses WebGL 2 or a lower-resolution software renderer.

## Validation and next work

The gameplay smoke test lives in `tests/browser/island-play.spec.ts`. Verify a touch entry, acceleration, steering off the route, braking, safe exit, re-entry, pause, reset and return to the capital. Check a phone viewport in landscape and portrait. The scene audit checks finite instance transforms. It does not certify every building or clearance by eye. Test actual phone and minimum-spec Windows performance separately.

Keep the causeways and Lagoon Bridge closed until their driving surfaces, collisions, streaming and safe exits are ready. Continue through Lagoon Bridge into Old Town after West Island review. NPC schedules, service response, marine piloting and new enterable interiors remain separate work.
