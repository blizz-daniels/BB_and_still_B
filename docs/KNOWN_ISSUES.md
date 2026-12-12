# Known issues and limits

| Area | Phase 02 status |
| --- | --- |
| New Game and Continue Game | Gameplay and playable saves require later systems. |
| Development studio | The sandbox currently covers rendering, collisions, movement, and camera tuning. The Asset Library and World Editor remain unavailable. |
| Native Windows | The first runnable target is the browser. Tauri, SQLite, and a native Exit action are pending. The current host lacks Rust/MSVC build tools. [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/) |
| Browser settings | A browser profile and origin own their own settings. Blocked storage falls back to defaults and reports write errors. |
| Gameplay hardware | The 4 GB Windows target awaits a representative gameplay build and test host. |
| Sandbox browsers | The yard requires WebGL 2 and uses a keyboard and mouse. It offers a return path and restart when context setup fails. Controller play remains pending. |
| Sandbox bundle | Rapier's compatibility layer emits an initialization deprecation warning from its WASM wrapper. The development build also warns about the size of the lazy sandbox chunk, which includes embedded WASM. Both previews build successfully. |

