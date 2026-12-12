# Engine architecture

The master specification defines three layers. The core engine exposes reusable services. The life simulation will use those services to model people, careers, and the economy. Game content will define Kala State, its protagonists, and its authored stories. [Master specification §§67–71](../MASTER_DEV_PROMPT.txt)

| Phase 01 path | Responsibility |
| --- | --- |
| `src/app/` | React entry point and Zustand-backed menu settings |
| `src/ui/` | Main menu, modal navigation, and applied accessibility preferences |
| `src/engine/events/` | Typed synchronous events, unique IDs, timestamps, and causal references |
| `src/engine/persistence/` | Versioned documents, a save repository contract, and transactional browser storage |
| `src/engine/core/` | Bounded timing samples and a browser startup milestone |
| `src/assets/` | Assets bundled by Vite with the menu |
| `tests/` | Unit and browser tests |

Settings commit a versioned document to IndexedDB before publication of the settings event. The application consumes the event to apply the settings. Subscriptions are disposable and publication from inside a listener is rejected. Later cross-system work can publish subsequent events from an explicit scheduling boundary and reference the initiating ID.

The document and gameplay save interfaces allow storage adapters to vary by host. Phase 01 implements browser document storage for menu settings. Save slots, migrations, and the desktop SQLite adapter require later integration. Tauri is the approved Windows host.

Rendering and physics begin in Phase 02. The first graphics work will use Three.js, WebGL 2, and Rapier with simulation updates separated from rendering.

