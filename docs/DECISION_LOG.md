# Decision log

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

