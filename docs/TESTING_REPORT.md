# Testing report

## Phase 01 · Application foundation

The objective was a launchable application with a working main menu, persistent settings, and documented interfaces for future systems. Acceptance follows [master specification §§95 and 121–122](../MASTER_DEV_PROMPT.txt).

### Functionality and files

| Area | Result |
| --- | --- |
| App and menus | `src/app/` and `src/ui/` provide Settings, Credits, keyboard navigation, and development and player editions. |
| Engine foundations | `src/engine/events/` provides typed events with causal metadata. `src/engine/persistence/` provides versioned documents, transactional browser storage, and a gameplay save contract. `src/engine/core/` provides bounded timing and startup measurement. |
| Art | `src/assets/` contains the Kala State lion and the Kalagos concept illustration. Both have permanent IDs. [Asset registry](ASSET_REGISTRY.md) |
| Tooling | The npm lockfile and TypeScript, Vite, Vitest, and Playwright configuration cover launch, builds, and verification. [Run commands](../README.md) |
| Documentation | `AGENTS.md` requires consultation of the master prompt every session. The permanent design, architecture, roadmap, asset, performance, and status documents now exist. [Development instructions](../AGENTS.md) |

### Checks and visual inspection

Verified on Windows with Node.js 24.14.0 and Chrome 159.0.8154.58.

| Check | Result |
| --- | --- |
| `npm ci` | Installed the locked dependencies. |
| `npm run check` | TypeScript passed. All 8 unit tests passed across 3 files. |
| `npm run test:e2e` with the Chrome channel | Both production builds succeeded. All 5 browser tests passed. |
| `npm run dev` | The development URL loaded and rendered the main menu in Chrome. |

The browser suite verified artwork loading, zero external requests during the menu test, keyboard entry and focus return, actual IndexedDB persistence after reload, default restoration, blocked-storage fallback, and absence of studio entries from the player build. The first browser run exposed lost focus when applying settings. Closing through the native dialog restored focus, and the full suite passed afterward.

Inspected screenshots of the menu at 1440 × 900 and 1280 × 720, the settings dialog with large text, and the player preview at 360 px wide. The title, unavailable status labels, controls, and figures were legible. The development menu fit the 720p viewport without scrolling. The narrow layout stacked the artwork below the controls.

### Menu performance

Five fresh browser contexts loaded the production development preview over loopback at 1280 × 720. The startup milestone measured **178.4–282.9 ms**, with a **209.3 ms median**. It measures navigation to the committed menu, and image decode is verified separately. The desktop used roughly 8 GB of system RAM. The key art is 264 kB, and the development JavaScript bundle is 200 kB uncompressed or 63 kB gzipped.

### Scope and decisions

The browser is the first runnable host. Browser storage currently carries menu preferences, and the gameplay save repository is an interface. New Game, Continue Game, and the studio destinations await their underlying systems. Tauri, native Exit, SQLite, and the 4 GB gameplay target remain unverified. Chrome is the verified browser for this phase. [Known issues](KNOWN_ISSUES.md)

The approved technical stack remains the basis of the roadmap. Phase 01 introduced dependencies for the systems it uses and reserved graphics, physics, and editor dependencies for their implementation phases. [Decision log](DECISION_LOG.md)

### Checkpoint and next phase

The Git tag `phase-01-foundation` identifies the verified foundation. Phase 02 calls for a controlled Three.js/WebGL 2 and Rapier test scene, a bounded game loop and resource lifecycle, camera and input, initial graphics presets, and measured frame timing. [Development roadmap](DEVELOPMENT_ROADMAP.md)

## Phase 02 · Core rendering and physics

The objective was a repeatable 3D yard that exercises the renderer, physics, camera and controls together through the development edition. [Master specification §§86 and 96](../MASTER_DEV_PROMPT.txt)

| Area | Result |
| --- | --- |
| Engine | Added fixed-step scheduling, bounded timing capture, input, a shoulder follow camera, graphics presets and scene resource disposal under `src/engine/`. |
| Sandbox | Added Kala Works, a controlled Kalagos yard with a movement probe, a ramp, fixed barriers, and three dynamic crates under `src/studio/sandbox/`. |
| App integration | Added a lazy development-only route, a menu entry, and a version 2 settings document retaining Phase 01 accessibility fields. |
| Verification | Added deterministic unit fixtures for the physics and simulation clock, and browser scenarios for the development route and player build. |

### Checks and visual inspection

On Windows with Node.js 24.14.0 and Chrome 159.0.8154.58, TypeScript and all **13 unit tests** passed. Both preview builds succeeded and all **8 browser tests** passed. The browser suite verified lazy loading, real WebGL 2, camera obstruction, probe movement, crate gravity and reset, resolution changes, preset persistence, yard reentry, graceful unsupported-graphics handling, and the player edition. The Phase 01 menu regression tests now wait for decoded art and match the Settings button by its exact label.

Inspected the rendered workshop, ramp, crates, probe and interface at 1280 × 720 on Low and at 1440 × 900 on High. High shows the roof and awning casting shadows onto the workshop. The yard scene and controls fit together at 720p.

In the production development preview, the probe climbed the ramp, reaching a center height of 1.50 m from a standing height of 0.85 m. The browser also recovered after an induced WebGL context loss through the Restart yard action.

### Yard performance

Measured the production development preview in headless Chrome with ANGLE using the host's Intel UHD Graphics through Direct3D 11. The host had roughly 8 GB of system RAM. The browser viewport was 1280 × 720. The following rolling samples were taken after warming up each mode, dropping the crates, and walking while orbiting the camera.

| Preset | Framebuffer | FPS | Mean frame | Slowest frame | JS heap |
| --- | --- | --- | --- | --- | --- |
| Potato | 557 × 354 | 60.0 | 16.7 ms | 17.1 ms | 15.1 MiB |
| Low | 728 × 463 | 60.0 | 16.7 ms | 16.8 ms | 15.7 MiB |
| Medium | 857 × 545 | 60.0 | 16.7 ms | 16.9 ms | 15.4 MiB |
| High | 1156 × 735 | 60.0 | 16.7 ms | 17.2 ms | 14.7 MiB |

All four presets used 17 physics bodies and 7 uploaded geometries. The renderer reported 2 textures for Potato and Low, and 3 for Medium and High. The separate spawn-view samples also held 60 FPS and showed 81–97 main-pass draw calls and 3,760–4,832 triangles across the presets. In the default Low spawn view, draw calls went from 191 to 97 after grouping static meshes. Camera direction changes the number of visible draws. The JavaScript heap readings exclude browser process totals and GPU allocation.

### Scope and decisions

Three.js 0.181.0 and Rapier 0.19.3 were added from the approved stack. The lazy sandbox JavaScript bundle is approximately 2.76 MB minified and 981 kB gzipped, including embedded WASM. Vite reports its standard size warning and Rapier reports a wrapper deprecation warning during initialization. Gameplay, production character models, native Windows packaging, long-session memory behavior and the 4 GB hardware target remain pending. [Architecture](ENGINE_ARCHITECTURE.md) · [Known issues](KNOWN_ISSUES.md)

### Checkpoint and next phase

The Git tag `phase-02-core-rendering-physics` identifies the verified foundation. Phase 03 will add the Asset Library registry, inspector, procedural builder, validation, and import and export with representative test assets. [Development roadmap](DEVELOPMENT_ROADMAP.md)
