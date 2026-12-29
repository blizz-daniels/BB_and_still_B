# Kings of Kala

An offline, third-person life simulation about Charles and Reggie in Kalos Capital, a fictional Nigerian city in Kala State. The original repository name, internal keys, Market Quarter and studio tools are preserved.

**Play Kalos** starts West Island on foot at Kalos Grand. Use the red sedan to try the full driving model, pick up Nana and Oge, or take a danfo to Marina. **Map & pause** lets you start in room 601, change weather, volume, graphics and traffic, switch to Chapter One or return to the menu. Island activity resets on exit.

On foot, use WASD or the stick to move, A and D to sidestep and the left and right arrows to turn. E handles loose objects and Q dodges. Use Y to surrender near an officer. Tap **Actions** on touch screens or J/K for light and heavy attacks. Space jumps, vaults and climbs. Select a device with 1–0 or cycle with V. Use **Map & pause** for the place directory, time, weather and case history. See [West Island places, pursuits and controls](docs/WEST_ISLAND_PLACES.md), [street physics](docs/PHYSICAL_INTERACTIONS.md) and [vehicle handling](docs/HANDLING_REVIEW.md).

In a fight, steer toward the next opponent. Tap **L** to counter, hold to guard, and use **Q** against a heavy swing. Sprint away to disengage. A pursuing officer can miss a tackle. If pinned, tap **J**, **□ / X** or the on-screen button until the meter fills. A hold option is available in **Map & pause**. See the [animation review and requested clips](docs/ANIMATION_REVIEW.md).

**Capital drives** opens the guided district routes and Mega Park prologue. Use the controls above for free roam. The [earlier route guide](docs/KALOS_PLAY.md) uses the previous sidestep bindings. The videos and ZIPs under showcase are historical builds. Vercel publishes the player build from dist-player. Use npm run dev locally to access the editors.

**Free Drive** puts Reggie or Charles behind the wheel in Kalagun without starting a mission. Choose a vehicle, then **Take the wheel**. [Watch Reggie drive](showcase/drive/Kings-of-Kala-Free-Drive.mp4) · [Driving controls and tests](docs/DRIVING.md) · [Earlier driving build](showcase/drive/Kings-of-Kala-Free-Drive-Player.zip)

**New Game** opens Chapter One in New Haven, Kalagun. The opening recap leads straight into the playable day. Choose **Continue Game** to reopen the latest valid chapter slot. Each new day started from the menu has a separate slot. Other valid slots are accessible from the pause menu. Keep the same browser profile, host and port.

[City film](showcase/city/Kings-of-Kala-City.mp4) · [Gameplay video](showcase/city/Kings-of-Kala-City-Gameplay.mp4) · [Offline player](showcase/city/Kings-of-Kala-City-Player.zip) · [All videos, downloads and screenshots](showcase/README.md)

## Kalagun update

Start a day and press **M** to open the isometric map. Select a spot and choose **Follow route** to set directions. **Q** switches characters and restores that friend’s route. Walk indoors or hold Shift to jog. The game combines recorded shoe contacts and event layers with synthesized engine, street and vehicle effects. [Audio and optional private imports](docs/KALAGUN_AUDIO.md) · [Creator characters and motion](docs/CAST_AND_MOTION.md)

## Run locally

The player uses the [pinned Character Creator GLBs](docs/KALA_MOTION.md). The first build needs Git read access or the extracted Motion-Kit folder. The Vercel build reads the matching compiled data from private storage. The compiled player runs offline.

Use Node.js 22.12+ in the 22.x line, Node.js 24.x, or Node.js 26+ with npm. On Windows PowerShell, use `npm.cmd` to work with the standard script execution policy.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the local game menu](http://127.0.0.1:5173/). The preview uses locally bundled assets and keeps its settings in this browser profile and origin.

## Play the chapter

Click **Start the day**, then the scene. Use **WASD** to walk, **Shift** to run, **Space** to jump, mouse drag to look and **N** to face north. Press **Q** to switch, **E** for a door, gate or fixture, **T** to talk and **F** for transport. **M** opens the map, **J** the journal, **P** saves and **Esc** backs out or pauses. Use **Save & exit** before closing a tab.

1. Take Charles to Mommy Twins. Buy rice and beans or earn the cost of a larger basket first. Accept the dispatch job and pick up the sealed order. Either friend can do that job.
2. At Road 8 press **F** when the shuttle stops. Request the stop, then alight at the park. Walking works too. Take the order to Bisi under the sign and collect payment.
3. Take Reggie to Sodiq. Pay or take credit, buy petrol if desired, collect K17 and wheel it through the gate. Use the outside pad to place and connect it. Fill and start it to power the flat during an outage.
4. Bring both friends downstairs. Press **T** to compare notes. The scene responds to the day's transactions. Play continues after supper. You can start with Reggie instead.

For a local player build run `npm run build:player` followed by `npm run preview -- --mode player --port 4174`. For the offline folder, put the contents of `scripts/player/` next to the entire `dist-player/` directory, then run `node play.mjs` from that folder. Use [the player address](http://127.0.0.1:4174/).

[Cast, movement and animated GLB exports](docs/CAST_AND_MOTION.md) · [Chapter acceptance and replay instructions](docs/KALAGUN_DAY_ONE.md) · [Tyron integration](docs/TYRON_INTEGRATION.md) · [Current progress](docs/PROGRESS_TRACKER.md)

## Market Quarter and development tools

Choose **Explore Kalagos** or [open Market Quarter](http://127.0.0.1:5173/#kalagos). Click the 3D view to focus it. Walk with **WASD**, sprint with **Shift**, jump with **Space**, switch with **Q**, and drag the mouse or use the arrow keys to look. Choose a destination on the district map to follow a walking route, check the remaining distance or see when you arrive.

Use **E** or the on-screen interaction to open Ade Provisions or register as the resident of Clockmaker Flat. Walk through the door after it opens. Approach the light switch, tap, or chair to interact. Resident registration, fixture settings and the flat's chair position persist in this browser profile.

Use **T** or the conversation prompt near a resident. Tomi and Halima meet just east of the starting point. Listen to their exchange or talk to them. Residents remember each protagonist separately. Use **Wait an hour** beside the district clock to see them move between activities.

Charles's blue **Market Compact** is parked just west of the starting point. Press **F** to enter or use the vehicle panel. Drive with **W/S**, steer with **A/D**, and hold **Space** to brake. Stop before pressing **F** again to get out. Fuel, damage, ownership and parking carry across visits in this browser. Register the unclaimed Delivery Van east along Market Avenue. The marked Kala Works service bay lies west of the Clockmaker Court danfo stop.

Follow the south pavement west to the **Clockmaker Court danfo stop**. Press **F** to board while the bus is stopped. It runs east to Mama Bisi’s Buka. Press **F** to request the next stop while moving, or to alight while stopped.

Choose **Development Sandbox** in the menu or [open the yard directly](http://127.0.0.1:5173/#sandbox). Click the scene or Tab to focus it. Use **WASD** to move, **Shift** to sprint, **Space** to jump, **mouse drag** or **arrow keys** to orbit, and **wheel** or **+ / −** to zoom. Use the sidebar to drop and reset the crates, change camera settings, or switch graphics presets.

Choose **Asset Library** or [open the library directly](http://127.0.0.1:5173/#assets). Select a model to inspect or edit its parts. **Save revision** commits the draft in the current browser. Use **Export blueprint** for editable JSON or **Export GLB** for an interchange model. [Asset formats and limits](docs/ASSET_REGISTRY.md)

Choose **World Editor** or [open the authoring sample](http://127.0.0.1:5173/#world). Use the map or coordinate fields to edit terrain and build roads, districts, or placements. Select a generated placement in the layer list to override its transform or asset. **Save world** commits the draft in this browser, and **Export blueprint** downloads a portable world with its asset revisions. [World blueprint format](docs/WORLD_BLUEPRINT.md)

Choose **Charles & Reggie** or [open the character trial](http://127.0.0.1:5173/#characters). Use the yard controls above, with **Q** to pass control between the two characters. The character panel also switches control, frames the active character's face, and saves each character's outfit and accessory independently. Character positions carry across switches during the visit.

| Command | Purpose |
| --- | --- |
| `npm run check` | Type-check and run Vitest tests |
| `npm run build` | Create the development edition in `dist/` |
| `npm run preview` | Serve the development build on port 4173 |
| `npm run build:player` | Create the player preview in `dist-player/` |
| `npm run test:e2e` | Build and test both editions in Playwright |

Playwright uses bundled Chromium by default. Install it once with `npm exec -- playwright install chromium`. To use an existing Chrome installation in PowerShell, set `$env:PLAYWRIGHT_BROWSER_CHANNEL = 'chrome'` before running the suite. [Playwright browser documentation](https://playwright.dev/docs/browsers)

## Project references

- [Master development specification](MASTER_DEV_PROMPT.txt)
- [Development instructions for new sessions](AGENTS.md)
- [Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Engine architecture](docs/ENGINE_ARCHITECTURE.md)
- [Progress tracker](docs/PROGRESS_TRACKER.md)
- [Testing report](docs/TESTING_REPORT.md)

