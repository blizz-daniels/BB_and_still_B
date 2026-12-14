# Known issues and limits

| Area | Phase 05 status |
| --- | --- |
| New Game and Continue Game | Gameplay and playable saves require later systems. |
| Development studio | The Asset Library, World Editor, test yard and Charles & Reggie trial work in the development browser preview. |
| Native Windows | The first runnable target is the browser. Tauri, SQLite, and a native Exit action are pending. The current host lacks Rust/MSVC build tools. [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/) |
| Browser settings | A browser profile and origin own their own settings. Blocked storage falls back to defaults and reports write errors. |
| Gameplay hardware | The 4 GB Windows target awaits a representative gameplay build and test host. |
| Sandbox browsers | The yard requires WebGL 2 and uses a keyboard and mouse. It offers a return path and restart when context setup fails. Controller play remains pending. |
| Sandbox bundle | Rapier's compatibility layer emits an initialization deprecation warning from its WASM wrapper. The development build also warns about the size of the lazy sandbox chunk, which includes embedded WASM. Both previews build successfully. |
| GLB pipeline | The importer covers single-scene embedded GLB without external resources or compression extensions. Imported mesh geometry, raw skeletons and clips are inspectable. Geometry and animation authoring for imported models belongs in an external tool. |
| Local asset history | Saved revisions belong to one browser profile and origin. Blueprint and GLB downloads are interchange files for the selected revision. |
| World authoring | World placement currently uses procedural Asset Library revisions. Road segments are straight, districts are rectangular, and saved editor changes occupy one local world checkpoint with JSON import and export. |
| World simulation | Routes, spawn points, utility nodes and interior anchors are planning data. Interior rooms, gameplay navigation, moving traffic and functional utilities follow later phases. |
| Protagonist trial | Outfits and accessory choices persist. The trial resets positions on a fresh visit. Facial animation, terrain-aware foot IK, scheduled inactive behavior, and full life-state save slots remain later work. |

