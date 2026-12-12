# BB and Still B

**Broke, Batchelors, and Stillboys** is an offline third-person life simulation following Charles and Reggie as they build lives in Kala State, a fictional Nigerian state.

The Phase 01 browser preview opens the main menu. Settings and Credits are active. Gameplay, playable saves, and studio tools are marked unavailable.

## Run locally

Use Node.js 22.12+ in the 22.x line, Node.js 24.x, or Node.js 26+ with npm. On Windows PowerShell, use `npm.cmd` to work with the standard script execution policy.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [the local game menu](http://127.0.0.1:5173/). The preview uses locally bundled assets and keeps its settings in this browser profile and origin.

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

