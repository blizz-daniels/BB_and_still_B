# 07 · Portside

**26 December 2026** · The Portside branch descends from the original handoff at `af2c2ccd`. The owner wants Kalos Capital built out before gradually enabling manual exploration. Keep the manual hotel loop in the future plan. Campaign access, Kalagun saves and the original automatic rides remain separate.

## Inspect the drive

From **Kalos Capital** choose **Portside** on the pause menu. The automatic trip starts in Old Town on Repair Alley. The drive covers 4,518.01 m in 543.73 seconds at normal speed. Ten landmark shortcuts, a timeline, a speed selector, road sound and six views are available. Use Space to pause, the arrow keys to seek, C to cycle cameras and M for the full route. The overhead renderer runs independently if WebGL 2 is unavailable. Back returns to a fresh paused hotel session.

To export the same drive from a checkout with project dependencies installed, run `node scripts/preview-portside.mjs`. An optional argument sets the output filename. Open the file directly in a JavaScript-enabled browser. The bundle has no network dependencies. Keep generated HTML out of the source tree.

## What changed

- The 19 local roads, shoreline, path and speed envelope live in [route.ts](../../src/gameplay/kalos/portside/route.ts). Terrain uses those streets alongside the original capital links. The reinforced wharf covers the former shoreline gap near Z 6120. The 14 m Port Road, the South Causeway route via the southern ring and the East Gate approach remain connected. The freight spur joins the eastern approach near Z 6000.
- [land.ts](../../src/gameplay/kalos/portside/land.ts) reserves clearances for generated plots. The waterfront ride loads tiled streets, shops, homes, cargo sheds, a fishing landing, ship, quay cranes, customs barrier, recreation ground and harbour approach. The original routes retain their own scenery streaming. Off-route streets still need physical driving and collision work.
- [world.ts](../../src/gameplay/kalos/portside/world.ts) uses the existing vehicle, suspension, driver and pedestrian rig systems. Traffic follows prescribed paths. The 6-second Customs stop is part of the seekable clock. The map and the standalone export use the same route math as the game.
- [junctions.ts](../../src/gameplay/kalos/portside/junctions.ts) draws kerbs around whole blocks and fills the corners where road surfaces meet. The Portside car no longer has an extra strip of asphalt under its path. Centre lines end before crossings. Give-way markings sit on the minor approaches. Keep parked vehicles, roadside fixtures and pedestrian spawns clear of the openings.
- **Map → Portside** or **4** zooms the isometric atlas to the harbour. Press **0** for all four districts. The coral drive starts at Repair Alley, separately from the hotel and campus trip. **Portside street plan** opens the overhead chart. The earlier handoff photographs and six reference files still describe the three original districts.

## Rebuilding after a change to the street layout

1. With Node 24 and Python with Shapely 2.1.2 available, run `python scripts/portside-curbs.py` at the repository root. This regenerates [curbs.json](../../src/gameplay/kalos/portside/curbs.json) from the street widths, centre lines, connectors and sampled drive. Normal builds use the committed result.
2. With project dependencies and Playwright Chromium installed, run `node docs/kalos-handoff/tools/atlas.mjs --rebuild`. Inspect the standalone map at the printed path. Copy both `lagoon.webp` and `projection.json` from that directory to `src/gameplay/kalos/atlas/` together after review. The pins, routes and paused car all use that projection.
3. Run `node docs/kalos-handoff/tools/atlas.mjs` without the flag to export the committed interactive map. Check each district, the route and label toggles, and the car marker inside the game. The standalone map has no player marker.

## Verification

Run `npm run check`, the read-only survey with `node docs/kalos-handoff/tools/survey.mjs`, both Vite builds and the Portside and West Island Playwright tests. The Portside unit tests check the connections, clearance, bend continuity, clock, jumps, barrier and arrival. For the standalone file, inspect all camera options and repeat landmark jumps, speed changes, replay and sound in an offline browser. Also check mobile portrait and the overhead fallback.

The 4 GB Windows target, physical transport on the side streets and public deployment are outside this preview's verification.
