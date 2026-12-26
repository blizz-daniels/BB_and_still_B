# 06 · Data dictionary and map tools

[Handoff index](README.md) · [Atlas](02-atlas.md) · [Build and verification](05-validation.md)

These utilities live under the handoff folder. The game does not import them. Run them from the repository root after `npm ci`. They use the same project modules and installed dependencies. There are no external file services or required donor checkouts.

## Replay and inspect the survey

```sh
node docs/kalos-handoff/tools/survey.mjs
```

[The survey](tools/survey.mjs) loads the current TypeScript modules through Vite, simulates both trips at 60 Hz, checks destination, step size, speed at rest, the campus stop and the 14-minute story floor, then compares six files. A mismatch should be investigated. Do not regenerate to conceal a regression.

| Snapshot | Contents and safe use |
| --- | --- |
| [baseline.json](data/baseline.json) | Totals, peak sampled step changes, route splits, named road counts, generated lot and guide counts, classes and types. Counts refer to the scene data, not simultaneous draw calls. |
| [landmarks.csv](data/landmarks.csv) | One row per survey anchor or jump command. Anchor positions evaluate the exact distance. Seconds indicate the first tick reaching it. Jump rows use the actual seek result and can precede a landmark by tens of metres. |
| [route-samples.csv](data/route-samples.csv) | Both routes sampled every 50 m plus the finish. Useful for plotting and spotting broad height changes. Use the dense source splines for steering, collision and curvature. |
| [roads.csv](data/roads.csv) | Network and link index, endpoints, widths, point counts and planar length. Index is local to its source array. Links have no district name. The last flag indicates overlap with the campus ribbon. |
| [vehicles.csv](data/vehicles.csv) | All 100 capital trims, stable identifiers, source platform, dimensions, axle span, wheel radius and first seat anchor. Seat coordinates are model-local. |
| [buildings.csv](data/buildings.csv) | All 300 exterior presets with family, form, storeys, dimensions, paint and trim. Match the numeric lot index to the appropriate preset. District overrides and custom landmarks can differ. |

`s_m` is cumulative route distance. Spatial coordinates are metres in game space. `ground_y_m` is terrain sampled under the route pose and excludes vehicle suspension, body or camera offsets. Yaw is in radians. Length along a route includes slope. The road inventory's planar lengths do not. Distances and times are rounded to three decimals in the exports. The survey records 637 stationary pre-finish frames, including the arrival sample at the crossing. The configured hold is 10.6 s.

After an intentional source change, regenerate in a separate working branch and review the diff.

```sh
node docs/kalos-handoff/tools/survey.mjs --write
git diff -- docs/kalos-handoff/data
node docs/kalos-handoff/tools/survey.mjs
```

## Open an offline review atlas

```sh
node docs/kalos-handoff/tools/atlas.mjs
```

[The exporter](tools/atlas.mjs) prints the path to a new standalone HTML file in a fresh temporary folder. Open it locally in a browser. The map uses the actual checked-in relief, projection, font data, layout and draw script. It supports all three focus views, overview, pan, zoom, route and label switches. It hides the in-game Back button and omits the live marker because there is no running trip. It cannot play the drive. The script does not change the repository.

## Rebuild a candidate after changing streets

```sh
npx playwright install chromium
node docs/kalos-handoff/tools/atlas.mjs --rebuild
```

This path uses Vite to bundle [the relief renderer](tools/relief.js) and Chromium to paint the map. It writes **three files** to a fresh temporary directory. Inspect the standalone preview alongside the generated WebP and JSON. The tool never replaces the live map.

The renderer preserves the original illustrated map techniques and reads the integrated game directly. The earlier artwork was assembled from separate district studies. The rebuilt view uses the merged lot list, network and terrain. In the baseline comparison both route arrays and leg distances matched exactly. The projected Senate House label moved by approximately 0.12 logical pixels vertically. Some road label positions, lots and scenery differ. This is an editable starting point for an intentional update, not a promise of byte-identical artwork.

1. Compare the old and new views at overview and district zoom. Inspect the hotel, Lagoon Bridge, Brass Market, Upper Bank, gate, stadium and Senate House. Look for roads crossing water, labels pointing at the wrong building and footprints overlapping the road.
2. Confirm the transition at Upper Bank, road names and all pins after a terrain edit. The court, wall, decorative landmarks, vegetation and map clipping use some hand-authored rules. Update the helper if the district boundaries or road names change.
3. If the visual change is intended, review and update [lagoon.webp](../../src/gameplay/kalos/atlas/lagoon.webp) together with [projection.json](../../src/gameplay/kalos/atlas/projection.json). Keep the tested versions until the candidate is accepted. Leave generated standalone HTML outside the game assets.
4. Build, open the map from both screens, rotate to portrait and compare My car against known drive poses. Update the handoff references when the visual design changes.

## Projection and integration details

[CapitalMap.tsx](../../src/gameplay/kalos/atlas/CapitalMap.tsx) imports the [template](../../src/gameplay/kalos/atlas/capital.html), [draw code](../../src/gameplay/kalos/atlas/capital.js), projection JSON and embedded relief URL lazily. The component uses a sandboxed script-only iframe. Its close listener verifies that the message source is that iframe. Preserve the embedded font licences and keep authentication handling outside the child.

The illustrated WebP is 4800 × 3000. The logical landscape coordinate system is 1600 × 1000. For an unzoomed projection, use the same equations as the marker and renderer.

```js
const u = 890 + 0.211 * Math.sqrt(3) / 2 * (x - z)
const v = 480 + 0.1055 * (x + z - 5160) - 0.211 * groundY * 1.91
const point = portrait ? [924 - v, u] : [u, v]
```

The chart then applies view centre, zoom, aspect fitting, image offsets and pixel scaling. The arrow heading also rotates by a quarter turn in portrait. Use local ground height, not a camera height or a cabin seat origin. The vertical factor exaggerates relief for readability. Do not invert a map pixel into a guaranteed walkable world point without elevation and clearance checks.

The older [IslandMap](../../src/gameplay/kalos/atlas/IslandMap.tsx) uses [model.ts](../../src/gameplay/kalos/atlas/model.ts) and [draw.js](../../src/gameplay/kalos/atlas/draw.js). It draws detailed plans from a filtered building set, terrain grid and individual streets. The guide counts at handoff are 601 West Island records including the hotel and 1,863 Old Town records. They intentionally differ from total generated lots. A third searchable sheet would be a new task.
