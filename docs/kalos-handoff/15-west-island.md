# West Island free roam and the capital model pass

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

- The island uses the rendered terrain triangles, a hotel apron, solid lot envelopes, street props, service-vehicle colliders and a seawall. The camera follows the controlled subject and shortens its boom near fixed geometry. Building shells are exterior landmarks. Small ornaments and landscaping are decorative.
- The exterior kit adds windows, sills, rainwater pipes, lighting, cooling units and regional treatments. It covers the main capital, village, industrial, public service, neighbourhood and New Haven building generators. Some architectural elements are shared across many lots. Existing handcrafted landmarks retain their own designs.
- The 100 guided car choices remain variations of the original platforms. The shared render cache includes eleven Creator exports with cabin geometry, paint, wheel and door data. Road traffic, service vehicles, motorcycles, kekes, buses, port tractors and parking rows use these exports. Parked scenery uses a single mesh. Emergency vehicles are reserved for scenery. Only the nine civilian cars on the island have player controls in this mode.
- [Vehicle Creator boat workshop](https://github.com/blizz-daniels/Kok-Vehicle-Creator/commit/85cd3af317b40e70e4ed63aafd346d5208d901d5) supplies the marine source. Sync the six designs in `models/marine.ts` and retain the game tide function. A standard scene inventory found 24 cruisers, 24 water taxis, 18 canoes, 18 pilot launches and one freighter in the harbour and lagoon scenes, three sailers at Alero Lake and four launches at the forest river. The Boatyard has trial controls and recipe and GLB export. In the world the boats are moored.
- Run `node scripts/pack-traffic.mjs` after changing the original GLB or recipe pairs. Run `node scripts/bake-arrival.mjs` after changing the Road 8 buildings. Rebuild the offline island with `node scripts/preview-west.mjs West-Island.html`. Include all guided drives and the atlas with `node scripts/preview-west.mjs --capital Kalos-Capital.html`. A browser with JavaScript is required. The island uses WebGL 2 or a lower-resolution software renderer.

## Validation and next work

The gameplay smoke test lives in `tests/browser/island-play.spec.ts`. Verify a touch entry, acceleration, steering off the route, braking, safe exit, re-entry, pause, reset and return to the capital. Check a phone viewport in landscape and portrait. The scene audit checks finite instance transforms. It does not certify every building or clearance by eye. Test actual phone and minimum-spec Windows performance separately.

Keep the causeways and Lagoon Bridge closed until their driving surfaces, collisions, streaming and safe exits are ready. Continue through Lagoon Bridge into Old Town after West Island review. NPC schedules, service response, marine piloting and new enterable interiors remain separate work.
