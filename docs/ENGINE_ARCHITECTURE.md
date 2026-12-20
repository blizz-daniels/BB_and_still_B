# Engine architecture

## Kalagun · Chapter One

The menu lazy-loads the chapter. `createDistrictRuntime` owns core render, input, party, fixed time and physics services. Chapter `play` owns the visit. Update the tile union before simulation, then clock, building and resident state, driving intent, party and physics, vehicle sync and contact sound. Interpolate for camera, daylight, draw and HUD. Pause resets catch-up. Chapter events update an integer ledger and facts, then queue a snapshot. `Checkpoints` checks the previous revision inside a read-modify-write transaction. See [module transfers](TYRON_INTEGRATION.md).

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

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

## Phase 02 · Rendering and physics

| Path | Responsibility |
| --- | --- |
| `src/engine/core/fixed-step.ts` | 60 Hz accumulator with render interpolation and a five-step catch-up limit per frame |
| `src/engine/physics/` | Rapier initialization, physics world, kinematic capsule and queries against fixed colliders |
| `src/engine/input/` | Focus-scoped keyboard, pointer and wheel input |
| `src/engine/rendering/` | Camera damping and collision queries, preset definitions, and mesh resource disposal |
| `src/studio/sandbox/` | Authored yard fixtures, runtime composition, and performance and control panels |
| `src/app/app.tsx` | Lazy development-only sandbox route |

The sandbox binds world transforms to render objects using previous and current snapshots. The renderer interpolates those transforms and updates the third-person camera. When a tab becomes hidden, the loop discards elapsed time so the simulation does not try to catch up later. The physics world and context belong to the active visit. Exiting the route stops the loop, removes listeners and observers, and releases the Rapier world, scene resources, and WebGL context.

The same dimensions and rotations define each solid surface and its collider. Static cuboids with shared materials and shadow behavior render as instances. The sandbox ships only in the development preview, and Rapier's compatibility build loads its bundled WASM locally on entry. [Three.js renderer documentation](https://threejs.org/docs/pages/WebGLRenderer) · [Rapier JavaScript setup](https://rapier.rs/docs/user_guides/javascript/getting_started_js/)

Settings documents written by Phase 02 are version 2. Phase 01 documents still load with their original accessibility values and the default graphics preset. Menu settings and the sandbox graphics preset use the same committed document. Camera tuning is scoped to each sandbox visit.

## Phase 03 · Asset Library

The development route loads the registry, inspector and builder from `src/studio/asset-library/`. The GLB exporter and loader are loaded on demand as separate chunks. The player build omits the route.

The mutable asset registry uses the shared IndexedDB document backend. An atomic read-modify-write checks the draft's base revision, appends a new revision, and returns the committed registry. The bundled starter data supplies the initial revisions. Local records use the same IDs to carry later revisions, and GLB payloads are immutable browser blobs.

The procedural generator builds the asset directly from validated data. The inspector derives dimensions, triangle counts, material assignments and texture-size estimates from model data. The inspector renders on demand while idle, updates for orbit damping and animation, and releases per-model resources when selection changes. The same generator creates full-detail geometry for GLB export. [Three.js GLB loader](https://threejs.org/docs/pages/GLTFLoader.html) · [Three.js GLB exporter](https://threejs.org/docs/pages/GLTFExporter.html)

## Phase 04 · World Editor

`src/world/` validates versioned blueprints and deterministically compiles the terrain lattice and placement transforms. `src/studio/world-editor/` applies validated edits, stores one world checkpoint in IndexedDB, and owns the viewport and its resources. The route loads only in the development edition.

The viewport uses orthographic overview and plan cameras. Road, district, and route surfaces are clipped to the same terrain triangles used by height sampling. Repeated procedural asset parts are instanced, and each instance maps to a stable placement ID for picking. A changed scene releases the previous mesh resources. The viewport renders on demand. [Three.js orthographic camera](https://threejs.org/docs/pages/OrthographicCamera.html) · [Three.js raycaster](https://threejs.org/docs/pages/Raycaster.html)

A world file embeds each procedural asset revision that it uses. The Asset Library provides available revisions at authoring time. The world compiler reads its embedded revisions during reconstruction. The imported blueprint and local save are versioned separately, and the local save uses an atomic revision check. [World blueprint format](WORLD_BLUEPRINT.md)

## Phase 05 · Charles and Reggie

`src/gameplay/characters/` defines a common 17-joint hierarchy and shared body locomotion. Protagonists extend it with 30 finger joints and skinned hands, plus a finger pose track for each gait. Each actor owns its own skeleton and mixer. Animation speed follows the displacement Rapier permits, and the grounded state selects the jump clip. The development Asset Library resolves the bundled character IDs to the same model factory. [Three.js animation system](https://threejs.org/manual/pages/animation-system.html) · [Hand bindings and source](ASSET_REGISTRY.md#protagonist-models)

The same Rapier world steps both capsule motors at 60 Hz and advances dynamic props once per tick. Only the selected motor receives movement input. Each rendered character interpolates between successive physics samples. The follow camera transitions between targets during a switch and uses the existing fixed-geometry obstruction query. The reduced-motion value removes the target transition.

The character trial uses the Phase 02 yard runtime and loads the rigged actors on demand. The physics-only yard can still load the capsule probe. Character outfits and accessory selections use a separate versioned IndexedDB document with atomic per-character updates. The two models, textures, skeletons, and mixers are disposed on leaving the trial.

## Phase 06 · Kalagos prototype district

The Explore Kalagos route loads `src/gameplay/kalagos/` asynchronously in both browser editions. Core asset definitions and procedural model helpers live in `src/engine/assets/`. Shared terrain and road geometry lives in `src/world/surface-mesh.ts`. The playable district and the studio compile their own bundled blueprints through the same compiler.

The district reuses the protagonist party, camera-relative keyboard input, and fixed-step Rapier loop. The rendered terrain geometry supplies the static triangle mesh. Asset components marked as solid supply rotated box colliders. Batched static instances reuse component geometry and materials in 24 m cells. [Rapier colliders](https://www.rapier.rs/docs/user_guides/javascript/colliders/) · [Three.js geometry optimization](https://threejs.org/manual/pages/optimize-lots-of-objects.html)

A pedestrian network uses blueprint routes at shared endpoints. It computes shortest-path predecessors from the selected landmark and updates the route from the player's current projection onto an edge. The minimap draws a cached base map and overlays the active route, the two character positions and the active character's heading. [Pedestrian network](../src/world/pedestrian-network.ts)

## Phase 07 · Buildings and interiors

Two building plans bind wall, floor and doorway modules to existing district placements. Rapier and Three.js use the same dimensions and placement transforms. An opening rotates the visible door and its attached fixed collision body. The building runtime loads the room module on the first door interaction and unloads rooms when neither protagonist is nearby. Unloading frees the room's mesh resources, removes its lights and removes its rigid bodies. [Building runtime](../src/gameplay/kalagos/building-runtime.ts) · [Rapier rigid bodies](https://www.rapier.rs/javascript3d/classes/RigidBody.html)

The interior camera limits its ray to the room bounds and also queries solid geometry. The property store uses atomic IndexedDB updates. Physical room state is rebuilt from the saved fixture settings, and render and collision transforms share the saved chair slot. Water and lamp visuals depend on the property control and its service connection. [Property store](../src/gameplay/kalagos/property-store.ts) · [Three.js point lights](https://threejs.org/docs/pages/PointLight.html)

## Phase 08 · NPC simulation

The district assigns six citizens plans built from the existing pedestrian graph. A routine samples a timed path by distance travelled, and a repeated day reconstructs the same poses at the same times. The runtime distinguishes active, nearby and distant citizens with distance hysteresis. It updates active locomotion each frame, samples nearby poses at lower cadence, and releases the model and mixer when a citizen becomes distant. Citizens use the base 17-joint humanoid rig and body locomotion with a single vertex-colored material per resident. [Schedule](../src/gameplay/society/schedule.ts) · [Society runtime](../src/gameplay/kalagos/society-runtime.ts)

The version 1 `kalagos-market-quarter-society` IndexedDB document saves a district minute, citizen categories, and bounded dated memories keyed by stable citizen and protagonist IDs. Transactions merge interaction and clock updates. Strong memories survive minor memory expiry, and category promotion preserves the same resident ID. The clock saves when waiting, after conversation choices, periodically, and when leaving the route. [Citizen store](../src/gameplay/kalagos/citizen-store.ts)

Traffic uses directed lanes derived from roads and crosswalk occupancy sampled from the current walkers. Each traffic model uses instanced body parts and wheels. [Traffic lanes](../src/world/traffic-lanes.ts) · [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html)

## Phase 09 · Vehicles

The district advances the traffic proxies, arcade drivetrain and characters in its existing 60 Hz Rapier world. Two personal vehicles use dynamic upright chassis with continuous collision detection, while the three lane followers have kinematic collision bodies. Vehicle grips, masses and acceleration profiles are shared between the physics and authored vehicle definitions. Scene instancing keeps each model at two mesh batches. [Vehicle physics](../src/gameplay/vehicles/vehicle-physics.ts) · [District runtime](../src/gameplay/kalagos/district-runtime.ts)

Entries suspend the driver's or passenger's pedestrian capsule and follow the vehicle with a wider camera. An exit tests available space against Rapier colliders before restoring the capsule. The danfo has two authored stops, steers by its lane and waits for alighting at the terminus. Crossing pedestrians still take priority. [Vehicle runtime](../src/gameplay/kalagos/vehicle-runtime.ts) · [Traffic runtime](../src/gameplay/kalagos/traffic-view.ts)

Collisions use the change in horizontal velocity and the contact manifold when available to identify the affected side and severity. Damage affects ten component channels, four panel zones, mesh appearance, fuel and the drive profile. A version 1 IndexedDB document stores vehicle ownership, condition, fuel and parking. Travel saves are bounded and serialized per vehicle, and ownership and service operations use atomic updates. [Vehicle condition](../src/gameplay/vehicles/vehicle-condition.ts) · [Vehicle store](../src/gameplay/kalagos/vehicle-store.ts)

