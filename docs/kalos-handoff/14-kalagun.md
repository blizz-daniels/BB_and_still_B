# Kalagun streets and terrain

From the western gateway, follow First Avenue into New Haven and turn south towards 12 Road 8. The northern and southern bypasses meet the eastern link. These roads complete the outer network. New Haven remains the only built-up area here. Campaign boundaries and saves are unchanged.

## Editing the town

Keep the World Builder source in `src/world/kalagun.json` and `haven-block.json`. The road builder in `scripts/kalagun-roads.py` rounds bends and joins lanes to receiving streets. It merges the asphalt before forming the kerbs, allows a wider sweep on the two Road 8 turns and interrupts centre lines at intersections. All 43 streets connect. Only the expressway entrance at (0, 314) crosses the survey edge.

Use `src/world/kalagun-surface.ts` for the shared street paint and signed distance to the asphalt. Negative values are inside the road. Use `elevation` in `src/world/kalagun.ts` for local height in metres. Keep the gate, motor park, grocer and workshop level. The terrain in the town poster has twice the vertical scale for readability. The game uses the underlying heights.

## Rebuilding

Run these commands from the repository root with Shapely 2.1.2, Node and Playwright Chromium installed. The output JPEG can be written outside the repository.

```sh
python scripts/kalagun-roads.py
node scripts/kalagun-atlas.mjs
node docs/kalos-handoff/tools/service-assets.mjs
node docs/kalos-handoff/tools/kalagun-overview.mjs Kalagun-Roads.jpg
```

The first two commands regenerate the survey and refresh the embedded roads, trees and height samples in `docs/Kalagun.html`. The remaining commands rebuild the atlas insets and the full town view. If building footprints change, update the corresponding New Haven building records in the atlas before rendering. The [expressway](13-expressway.md) now uses the shared surface and elevation on arrival. Re-export the standalone drive after changes to the route.

## Verification

Run `npm run check`, the six survey snapshots and both builds. Exercise the expressway, free drive and Kalagun browser tests. Inspect the gate in WebGL and Light 3D. The road tests check every endpoint, sample grades at intervals of 0.5 m or less, check the approach to Road 8 and test that buildings and trees stay outside the painted surface. Physical Android and 4 GB Windows performance still need verification.
