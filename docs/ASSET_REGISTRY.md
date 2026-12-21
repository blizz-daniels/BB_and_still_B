# Asset registry

## Free Drive · Kalagun

The [fleet catalog](../src/gameplay/vehicles/fleet.json) maps stable IDs, names, passenger capacities, vehicle classes and asset paths. The original Kalagun hatchback and Ring Road Shuttle stay in place. The remaining 26 exports are in `public/kalagun/fleet` as matched GLB and metadata files. Source is Kok-Vehicle-Creator at 9e93a6f. The existing Tyron-derived protagonists and animation set are reused. No external service is required to load the vehicles.

## Kalagun street edition

CHR-KALAGUN-101 through CHR-KALAGUN-150 are permanent resident IDs. Each has a bundled model, rig, role and revision in the Asset Library. Never reuse retired numbers. Street dressing lives in streetscape.ts. The generated irradiance.webp is derived from local world data. The two film scores are original, with the same locally licensed Tyron footfall samples. [Implementation and evidence](LIVING_KALAGUN.md)

## Kalagun · Chapter One

[Immutable v1 source ledger](kalagun-pack.json) and [donor chain](TYRON_INTEGRATION.md). Retain original creator IDs `kalagun-demo`, `corner-grocer`, `fleet-08-minibus`, `fleet-01-hatchback` and companion metadata under `public/kalagun/`. Owner-created metre GLBs use runtime material batching. Building pivots are adapted in `src/world/kalagun.ts`. Vehicle pivots, markers, opening and wheel bindings remain in their JSON files. The compound has a Chapter One cutaway variant. The procedural garage, K17, pad and park are chapter geometry. Six donor contacts retain their original filenames. Regenerate provisional speech with Node 24 and FFmpeg Flite via `node scripts/guide-voices.mjs`. The generic studio inspector has no automatic chapter catalogue yet.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

Permanent IDs for the bundled menu images are recorded in [assets.json](assets.json). The Asset Library shows these images with their source information.

| ID | Asset | Purpose and provenance |
| --- | --- | --- |
| `ui.kala-state-lion` | [Kala State lion](../src/assets/kala-state-lion.svg) | Original angular white lion on green. Vector master for reuse. |
| `ui.kalagos-menu` | [Kalagos key art](../src/assets/kalagos-menu.webp) | Original Phase 01 menu concept illustration generated for this project with the built-in OpenAI ImageGen tool. 1536 × 1024 WebP. |

## Phase 03 procedural registry

The authored starter registry lives in [starter-assets.ts](../src/assets/starter-assets.ts).

| Permanent ID | Asset | Representative features |
| --- | --- | --- |
| `BLD-KALAGOS-STALL-001` | Kalagos Market Stall | Modular counter, awning, patterned surfaces, reduced LOD and box colliders |
| `PROP-KALA-CRATE-001` | Kala Works Crate | Wood material, removable trim, box collider |
| `PROP-KALA-BARRIER-001` | Kala Works Swing Barrier | Cylindrical hinge and a pivoted swing animation |
| `BLD-KALAGOS-SHOPHOUSE-001` | Kalagos Shophouse | Phase 04 two-storefront frontage with a corrugated canopy and rooftop tank |
| `VEG-KALAGOS-SHADE-001` | Kalagos Shade Tree | Phase 04 modular canopy for garden and market layouts |

The browser registry stores user-saved assets and append-only revision histories in IndexedDB. Local revisions of a bundled starter retain the starter ID. Restoring an older revision appends a new revision with a restore reference. A stale draft cannot overwrite a save from another tab.

## File formats

BB blueprints use `.bbasset.json` for procedural interchange. Their top-level fields are `format` with value `bb-asset`, `version` with value `1`, the permanent `id`, and `data`. The data records the asset name, category, source, license, and a `content` object with `kind: "procedural"` and `components`. Each component has a unique ID, shape, XYZ dimensions and position in meters, XYZ rotation in degrees, a PBR base material and texture pattern, collision and LOD flags, and an optional pivoted swing. [Runtime blueprint validator](../src/studio/asset-library/asset-definition.ts)

Importing a blueprint with an existing ID stages a draft revision for that asset. New GLB imports receive their own IDs. Replace a GLB inside an existing entry to preserve its ID and history. GLB can carry names, meshes, materials, embedded textures, and compatible animation and skeleton data. Editable procedural components and the editable LOD rules travel in the BB blueprint.

The offline GLB importer accepts a single glTF 2.0 scene with embedded binary data and PNG or JPEG textures. Limits include 16 MiB per file, 120,000 triangles, 120 m maximum model dimension, 2,048 pixels per texture side, and an estimated 64 MiB combined decoded texture budget. Dense accessors are required. Compressed geometry and texture extensions and external resources are outside the current import path.

## Protagonist models

| Permanent ID | Asset | Source and use |
| --- | --- | --- |
| `CHR-CHARLES-001` | Charles | Original sculpted face, twists, patterned shirt and watch |
| `CHR-REGGIE-001` | Reggie | Original sculpted face, close crop, layered overshirt and glasses |

The library's Character entries use the gameplay model factory and load it on demand. The inspector can frame the face or full body, swap outfit and accessory previews, and play all 12 body movements and Hand articulation. GLB export includes the default wardrobe, embedded fabric texture, skeleton and all 13 clips. [Tyron motion inventory](CAST_AND_MOTION.md#motion-sources) · [File hashes](tyron-motion.json) [Asset entries](../src/assets/protagonist-assets.ts) · [Model generator](../src/gameplay/characters/protagonist-model.ts)

Quaternius Universal Base Characters served as a reference for clean stylized proportions and joint placement. The hand rig uses finger root offsets and segment lengths extracted from both sides of Quaternius Universal Animation Library Standard, averaged for symmetry and mapped to the game's wrists and rest pose. The project contains the derived bind measurements under CC0 1.0. The Kala geometry and materials use Tyron’s character construction method. The body movements are retargeted from the CC0 clips embedded in the owner’s Tyron repository. Kala adds finger animation and hand placement for props. [Base Characters](https://quaternius.com/packs/universalbasecharacters.html) · [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

The reference file is `UAL1_Standard.glb`. To reproduce the version 1 bindings, download that file and run `node scripts/extract-character-hand-rig.mjs path/to/UAL1_Standard.glb`. The script checks the published SHA-256 before extracting the data. [Release mirror](https://github.com/WaviestSun/atelier-packs/releases/tag/characters-1) · [Extracted data and hash](../src/gameplay/characters/ual-hand-bindings.json)

## Phase 06 Market Quarter

| Permanent IDs | Original procedural assets |
| --- | --- |
| `BLD-KALAGOS-TERRACE-001`, `BLD-KALAGOS-TERRACE-002`, `BLD-KALAGOS-TERRACE-003` | Clockmaker Court ochre, mint and rose terraces |
| `PROP-KALAGOS-LAMP-001` | Market Avenue streetlight |
| `PROP-KALAGOS-BENCH-001` | Coast Garden bench |
| `PROP-KALAGOS-PLANTER-001` | Coast Garden planter |

The new meshes are code-authored for BB and Still B. They are included in the development Asset Library and embedded at revision 1 in the playable blueprint. Shop sign textures are rendered from original text and colors bundled with the district. [Asset definitions](../src/assets/kalagos-assets.ts)

## Phase 07 property kits

The original room kits use the permanent property IDs `clockmaker-flat` and `ade-provisions`. They occupy the existing `court-central` and `ade-provisions` placement IDs. Their structural and furnishing components are code-authored for BB and Still B. Existing Asset Library revisions continue to represent the exterior models. [Building plans](../src/gameplay/kalagos/buildings.ts) · [Room kit](../src/gameplay/kalagos/room-scene.ts)

## Phase 08 residents and traffic

The six authored resident IDs are `tomi-adebayo`, `halima-ibrahim`, `ade-balogun`, `sade-okafor`, `kelechi-nwosu`, and `fati-danladi`. Their procedural models and outfits are original BB and Still B work. The traffic props are a code-authored danfo and compact car variant. [Resident IDs](../src/gameplay/kalagos/residents.ts) · [Traffic props](../src/gameplay/kalagos/traffic-view.ts)

## Phase 09 vehicle models

| Permanent ID | Asset |
| --- | --- |
| `VEH-KALAGOS-COMPACT-001` | Market Compact |
| `VEH-KALAGOS-VAN-001` | Delivery Van |
| `VEH-KALAGOS-DANFO-001` | Market Avenue Danfo |

The vehicles are original procedural BB and Still B models. The development Asset Library previews their factory condition using the runtime model builder. The wheel batch and chassis batch are named, and the inspector measures the actual instanced bounds and triangle totals. [Vehicle assets](../src/assets/vehicle-assets.ts) · [Vehicle models](../src/gameplay/vehicles/vehicle-model.ts)

## Kalagos key art generation prompt

> Use case: stylized-concept. Asset type: wide landscape main-menu key art for an original Nigerian life simulation, designed to be used in the right two thirds of a game menu. In late-afternoon Kalagos, a fictional Nigerian coastal metropolis, two Black Nigerian friends in their mid-twenties are leaning against a waist-high sage concrete balcony, overlooking a lively neighborhood street with a yellow danfo minibus, shade awnings, painted two- and three-story concrete buildings, satellite dishes, overhead wires, palms, and hazy modern towers in the far distance. Charles is confident and expressive, with warm dark-brown skin, short sharp twists, a coral and cream patterned short-sleeved shirt, and one casually open hand as if telling a story. Reggie has deep brown skin, short close-cropped hair, slim rectangular glasses, a forest-green tee beneath an open pale tan overshirt, and a calm amused expression. Warm friendship, familiar everyday city life, hints of ambition. Render as polished expressive stylized 3D animation concept art with sculpted rounded forms, strong silhouettes, painterly materials, lively art direction, cinematic golden sunlight, cream peach sky and teal greenery. Distinct faces, natural hands, no caricature. Composition: the pair are large and clearly separated, occupying the middle and right, both visible waist-up, ground-level street readable below and behind them. Leave the left quarter of the composition less busy, with darker foliage and soft city shapes for a menu seam. Compose as a wide horizontal image around 3:2, with breathing room above their heads. No interface, no watermarks, no readable text or brand logos, no weapons.

