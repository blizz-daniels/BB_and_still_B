# World blueprint format

## Kalagun · Chapter One

The [lossless exported demo](kalagun.blueprint.json.gz) and compact `src/world/kalagun.json` are produced by `scripts/import-kalagun.mjs`. The active area covers x 212–334 and z 344–448 metres. World +X runs east and +Z south. Apply the negative exported rotation in radians once. Plots 0029, 0030, 0031 and road 0039 anchor home, groceries, repair and dispatch. The route is a playable subset. General editing and live streaming of the entire source city remain open.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

The World Editor imports and exports UTF-8 `.bbworld.json` files. A version 1 file has `format` set to `"bb-world"`, `version` set to `1`, a permanent `id`, a display `name`, a 32-bit unsigned `seed`, and the fields below. Files are limited to 1 MiB. [Runtime schema](../src/world/world-blueprint.ts)

| Field | Version 1 representation |
| --- | --- |
| `terrain` | `width` and `depth` in meters from 32 to 256 in 8 m increments, `relief` from 0 to 3 m, a `surface` preset, and sparse `edits` records of `{ at, height }` |
| `lighting` | `Daylight`, `Golden hour`, or `Overcast` |
| `assets` | Embedded `{ id, revision, data }` snapshots of procedural Asset Library models |
| `roads` | Named straight segments with `start`, `end`, and a `width` from 3 to 18 m |
| `districts` | Named rectangles with minimum `start`, maximum `end`, and a `use` of `Market`, `Residential`, `Mixed use`, or `Green space` |
| `placements` | Named `{ id, name, asset, at, yaw, scale }` records |
| `layouts` | Named seeded rows or grids with `asset`, `origin`, `spacing`, `rows`, `columns`, `yaw`, `scale`, and `jitter` |
| `overrides` | Generated placement IDs with optional `asset`, `transform` and `hidden` fields |
| `markers` | Named `{ id, name, at, kind }` records for an NPC spawn, navigation point, utility node, or interior anchor |
| `routes` | Named `{ id, name, start, end, kind }` records for traffic, pedestrian routes, or utilities |

Positions are `[x, z]` pairs in meters from the terrain center. Positive X points east and positive Z points south in Plan view. Elevation is obtained from the terrain using the same triangular interpolation used by the viewport. Terrain edits set the absolute height of a unique 4 m grid node within ±8 m. A placement uses the Asset Library origin at its sampled ground elevation, with `yaw` in degrees and a uniform scale. [Asset definition](ASSET_REGISTRY.md)

A blueprint can contain up to 256 manual and generated placements in total, 48 asset snapshots, 80 road segments, 24 districts, and 100 markers and 100 routes. Each layout has up to 12 rows and 12 columns within the overall placement limit.

Asset references have the form `<id>@<revision>`. Each referenced revision is embedded in the file, so an asset with the same name or a newer library revision has no effect on the reconstructed world. The editor currently places procedural models. A generated placement has an ID of the form `generated:<layout-id>:<row>:<column>`, where row and column start at zero. The seed and ID control jitter. An override can set an absolute transform, change the asset revision, or hide that placement. Resetting the record lets the layout drive it again. Shrinking a layout leaves out-of-range overrides dormant until those cells return.

The compiler reconstructs the terrain heights and generated placements from the blueprint. Export sorts object keys and preserves feature array order. The displayed fingerprint is a non-cryptographic comparison of the canonical blueprint. Save world commits one working blueprint and its revision to IndexedDB for this browser profile and origin. Import stages a draft, and Save world commits it. Schema validation rejects missing references, out-of-bounds data, and unsupported versions. [Compiler](../src/world/compile-world.ts)

Roads, district boundaries, lighting and assets are rendered in the editor. Planning markers and routes store authored data for later simulation. Interior room editing, navigation meshes, moving traffic, and utility simulation follow their gameplay phases.

The playable Market Quarter consumes the same version 1 schema from a bundled blueprint. Its terrain triangles also supply the physics mesh. The district minimap consumes roads and building placements from the compiled data. The pedestrian graph connects edges at shared authored endpoints. A visual intersection between two segments needs a shared node for routes to pass through it. [District blueprint](../src/gameplay/kalagos/market-quarter.ts)

The browser links two interior plans to existing placement IDs. Each plan defines the ground-floor shell, doorway and service connections. The same local dimensions define the visible structure and the solid collision. The room kit is loaded when the door is first opened. Phase 07 keeps the world blueprint at version 1. [Building plans](../src/gameplay/kalagos/buildings.ts)

The separate IndexedDB document `kalagos-market-quarter-properties` stores a version 1 record keyed by permanent property ID. A record includes the resident, the light switch, the tap and the flat's chair slot. Absent records use the authored defaults. Save transactions validate access and merge the requested field with the last committed property state. Room geometry and the state of the swinging door are reconstructed for each visit. [Property schema](../src/gameplay/kalagos/property-store.ts)
