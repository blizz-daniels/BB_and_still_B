# BB and Still B

**Broke, Batchelors, and Stillboys** is an offline third-person life simulation following Charles and Reggie as they build lives in Kala State, a fictional Nigerian state.

The browser preview opens the main menu with Explore Kalagos, Settings and Credits. The development edition also offers the Asset Library, the World Editor, the Development Sandbox, and the Charles & Reggie trial. The main story and playable save slots remain pending.

## Run locally

Use Node.js 22.12+ in the 22.x line, Node.js 24.x, or Node.js 26+ with npm. On Windows PowerShell, use `npm.cmd` to work with the standard script execution policy.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the local game menu](http://127.0.0.1:5173/). The preview uses locally bundled assets and keeps its settings in this browser profile and origin.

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

