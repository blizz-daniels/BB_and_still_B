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
