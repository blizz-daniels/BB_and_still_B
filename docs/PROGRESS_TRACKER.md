# Progress tracker

## Phase 01 · Application foundation

**Complete for the browser application foundation.** The development and player previews build and launch with verified menu navigation and local preferences. The native Windows host and gameplay systems remain pending.

Phase criteria from the [master specification §§95 and 121](../MASTER_DEV_PROMPT.txt).

- Launch the app from normal development and production-preview entry points.
- Provide working Settings and Credits and accurately identify future menu destinations. Omit the studio section from the player preview.
- Persist supported settings and handle unavailable or invalid storage.
- Establish typed events, versioned persistence interfaces, and bounded performance sampling.
- Verify normal launch and navigation in a real browser. Run automated checks, record visual findings, and commit a version-control checkpoint.

See the [Phase 01 report](TESTING_REPORT.md) for verification.

## Phase 02 · Core rendering and physics

**Complete for the development sandbox.** The browser loads the controlled Kala Works scene from the main menu.

- Three.js renders with WebGL 2 and synchronizes the movable fixtures with a fixed 60 Hz Rapier world.
- Keyboard movement, jumping, mouse and keyboard orbit, zoom, adjustable field of view, shoulder position, and fixed-geometry camera collision are integrated.
- The four presets change framebuffer size, draw distance, shadows, and decorative foliage as applicable. The saved preset survives a reload.
- The sandbox can be reset and revisited. The player build continues to open the menu without the sandbox bundle.

See the [Phase 02 report](TESTING_REPORT.md#phase-02--core-rendering-and-physics) for verification.

## Phase 03 · Asset Library

**Complete for the browser development studio.** The Asset Library opens from the main menu and loads original procedural models alongside the bundled Kala State artwork.

- Inspect actual geometry, materials, texture statistics, collision, LOD, and compatible skeletons and animations.
- Edit procedural components, save and reload assets, and restore earlier revisions under stable IDs.
- Export and import editable BB blueprints and supported embedded GLB assets. Validate definitions and assembled models before saving.
- Load the studio modules on demand in the development edition.

See the [Phase 03 report](TESTING_REPORT.md#phase-03--asset-library) and [known issues](KNOWN_ISSUES.md). Phase 04 is the World Editor. Phases 04–20 remain planned.

