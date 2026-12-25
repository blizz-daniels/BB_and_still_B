# 07 · Portside

**26 December 2026** · The Portside branch descends from the original handoff at `af2c2ccd`. The owner wants Kalos Capital built out before gradually enabling manual exploration. Keep the manual hotel loop in the future plan. Campaign access, Kalagun saves and the original automatic rides remain separate.

## Inspect the drive

From **Kalos Capital** choose **Portside** on the pause menu. The automatic trip starts in Old Town on Repair Alley. The drive covers 4,522.99 m in 544.61 seconds at normal speed. Ten landmark shortcuts, a timeline, a speed selector, road sound and six views are available. Use Space to pause, the arrow keys to seek, C to cycle cameras and M for the full route. The overhead renderer runs independently if WebGL 2 is unavailable. Back returns to a fresh paused hotel session.

To export the same drive from a checkout with project dependencies installed, run `node scripts/preview-portside.mjs`. An optional argument sets the output filename. Open the file directly in a JavaScript-enabled browser. The bundle has no network dependencies. Keep generated HTML out of the source tree.

## What changed

- The 19 local roads, shoreline, path and speed envelope live in [route.ts](../../src/gameplay/kalos/portside/route.ts). Terrain uses those streets alongside the original capital links. The reinforced wharf covers the former shoreline gap near Z 6120. The 14 m Port Road, the South Causeway route via the southern ring and the East Gate approach remain connected. The freight spur joins the eastern approach near Z 6000.
- [land.ts](../../src/gameplay/kalos/portside/land.ts) reserves clearances for generated plots. The waterfront ride loads tiled streets, shops, homes, cargo sheds, a fishing landing, ship, quay cranes, customs barrier, recreation ground and harbour approach. The original routes retain their own scenery streaming. Off-route streets still need physical driving and collision work.
- [world.ts](../../src/gameplay/kalos/portside/world.ts) uses the existing vehicle, suspension, driver and pedestrian rig systems. Traffic follows prescribed paths. The 6-second Customs stop is part of the seekable clock. The map and the standalone export use the same route math as the game.
- **Map → Portside** opens the southern chart. **All districts** shows the connections north and west. The original isometric image, the three-district photographs and the six reference data files still describe the earlier rides. Keep the distinction when updating the atlas.

## Verification

Run `npm run check`, the read-only survey with `node docs/kalos-handoff/tools/survey.mjs`, both Vite builds and the Portside and West Island Playwright tests. The Portside unit tests check the connections, clearance, bend continuity, clock, jumps, barrier and arrival. For the standalone file, inspect all camera options and repeat landmark jumps, speed changes, replay and sound in an offline browser. Also check mobile portrait and the overhead fallback.

The 4 GB Windows target, physical transport on the side streets and public deployment are outside this preview's verification.
