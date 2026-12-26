# 05 · Checkout, validation and deployment

[Handoff index](README.md) · [Map tools](06-tools.md) · [Next implementation](04-next.md)

## Identify the correct build

| Revision | Meaning |
| --- | --- |
| [3ccd150](https://github.com/blizz-daniels/BB_and_still_B/commit/3ccd1501df77a4ff47676565dbbe0da5604d5e22) | Old Town and lagoon-road base on `feature/lagoon-roads-old-town` |
| [f47e7ff](https://github.com/blizz-daniels/BB_and_still_B/commit/f47e7ff6719169ed56dde1c46c12229cb7534b3f) | First integrated three-district ride and capital atlas |
| [a3aea45](https://github.com/blizz-daniels/BB_and_still_B/commit/a3aea456fa3aca06ba1cdaf75f21b51c2ed08c25) | Tested preview, corrected guide district and 720p menu. The handoff commit follows this revision. |

The active line at handoff is [feature/kalos-capital-university-hill](https://github.com/blizz-daniels/BB_and_still_B/tree/feature/kalos-capital-university-hill). The older default branch was behind this work. Do not assume the latest timestamp on an unrelated branch is the correct game.

### Fresh clone

Run the following from an empty parent directory. Use an existing checkout if you already have one.

```sh
git clone --branch feature/kalos-capital-university-hill https://github.com/blizz-daniels/BB_and_still_B.git
cd BB_and_still_B
git status --short --branch
git log -5 --oneline
git merge-base --is-ancestor a3aea456fa3aca06ba1cdaf75f21b51c2ed08c25 HEAD
```

Exit status 0 for the ancestry check means the baseline is included. A shallow clone may lack the history necessary for this test. For an existing checkout, inspect status, remotes and local modifications before fetching the integration branch. If needed, use a separate worktree rather than overwriting user work.

```sh
git fetch origin feature/kalos-capital-university-hill
git worktree add -b feature/kalos-hotel-controls ../kalos-hotel-controls FETCH_HEAD
```

These are suggested names for a new task. Check existing branches first. Never force-push or reset a user's working copy to reproduce this baseline.

## Reproduce locally

Use the [package manifest](../../package.json) and lockfile. The package declares Node 22.12+ in the 22 line, 24.x or 26+. A current 24.x installation is a straightforward choice. Vite generates the public sound bank from the included synthesis source. No paid service, private asset bundle or editor server is required for the public source build.

```sh
node --version
npm ci
npm run check
node docs/kalos-handoff/tools/survey.mjs
npm run dev
```

Open [the local game](http://127.0.0.1:5173/) and [the direct capital entry](http://127.0.0.1:5173/#west-island). Start from the menu at least once to catch navigation problems. Stop or separate conflicting Vite sessions. Use a local HTTP server for game modules, as opening the built index directly from disk can block their loading.

### Production-style builds and browser coverage

```sh
npm run build
npm run build:player
npm run preview
```

The normal output is `dist`, while the player build is `dist-player`. The latter hides studio destinations. Stop the manual preview before the following Playwright runs. The repository configuration starts servers on ports 4173 and 4174.

```sh
npx playwright install chromium
npx vitest run tests/unit/kalos.test.ts tests/unit/island-fleet.test.ts
npm run test:e2e -- tests/browser/main-menu.spec.ts tests/browser/kalagun.spec.ts tests/browser/west-island.spec.ts --workers=1
```

The above is a targeted run. Use `npm run test:e2e` for the whole browser suite when changing the application foundation. A browser and its OS dependencies must be available. Headless software rendering can be very slow. Run the WebGL cases individually when diagnosing a timeout. Do not delete assertions to make a slow test pass.

## What was actually verified

| Check | Evidence and limits |
| --- | --- |
| TypeScript and Vitest | `npm run check` passed, 25 test files and 126 tests on the integrated game. The route checks include continuity, the pedestrian hold, branch jumps, fleet fit and minimum story duration. |
| Production builds | Normal and player builds completed. A later normal build contained the final guide and compact menu corrections. Vite reported large chunks. The map relief is deliberately lazy-loaded. |
| Browser coverage | The three targeted suites had 11 cases. Nine passed in the initial group. The 720p fit and ride flow passed on corrected reruns. The final ride sequence passed in desktop and touch-emulated Chromium. The entire repository browser suite was not rerun for this change. |
| Route playback | A fixed-step simulation reached both destinations. Separate browser checks used jumps and accelerated travel to inspect the hotel, Old Town, Upper Bank, the hill, crossing, stadium, arrival and prologue selection. Screenshots do not establish an uninterrupted real-time recording. |
| Kalagun | The extra pause-menu link opened the capital atlas without a false car location. Tested local save and resume paths, including reopening the chapter. The separate route planner kept individual pins. |
| Vercel | The project named **kingsofkala** reported READY for a3aea45. The served index, capital ride module, map wrapper, map script, menu CSS and street guide were checked against the local production build. Browser interaction was tested locally. |
| Handoff | The six data files were regenerated from the game and verified in read-only mode. Both offline atlas paths were opened in Chromium. The overview and all three focus buttons worked. The view resized to portrait, and the layer toggles responded without page errors. |

Physical Android and Windows hardware performance, a 4 GB system, arbitrary off-route collision, manual capital driving and a complete playable prologue remain outside the verified scope.

## High-value smoke checks

1. **Start.** Reach the menu at 1280 × 720, check the footer, then use a 360 px portrait viewport. Launch the capital. The car starts stationary at Kalos Grand Hotel with 8.25 km left. The vehicle selector has five groups of 20. Change a model while parked.
2. **Movement.** Start Ride, cycle Camera and change playback speed. Pause after movement. Record the distance attribute. Open Map, select a district, locate the car and close the map. The distance is unchanged. Resume and confirm it increases.
3. **Old Town.** Jump to Old Town. The jump begins playback, so press **Pause** before looking for **Street guide**. Open the guide, check the Old Town sheet and car, switch to West Island, try Plan and search for a clinic.
4. **Turn and hill.** Watch Upper Bank at 1× for abrupt yaw, missing scenery or camera clipping. Jump to University Hill. The isometric map should show the car on the campus approach. The two-sheet guide must not claim the car is at Mega Park.
5. **Crossing and finish.** Watch Class change from before the zebra crossing. Confirm the stopped interval and pedestrian clearance. Inspect the stadium reveal, Senate House approach and stationary end. Stop and restart. Check another car and another camera.
6. **Original route.** Select Mega Park prologue. Verify hotel reset, approximately 9.54 km to go and no detour toward campus. Check the measured duration with the survey.
7. **Chapter regression.** Return to Menu, start or continue Kalagun, pause and open the capital reference. Back must preserve the local character state. Open the normal chapter map, check separate route queues, save and resume. Use a disposable test profile.

## Common failures

| Observed | Correct investigation |
| --- | --- |
| 720p page scrolls | Inspect compact menu title size, navigation row padding and the development tools section together. Keep the footer in view. |
| Clicking a district makes the street guide disappear | A shortcut auto-starts the ride. Pause again. Direct Map is available while moving. |
| Atlas loads locally but fails on a protected preview | Keep Vite's lazy relief import in the parent. A sandboxed iframe cannot assume parent authentication cookies. Verify response content and the correct deployed asset names. |
| Marker shows an eastern district on the campus | Pass the tour flag and cumulative distance into the street guide. Do not send a sentinel distance through the original prologue classifier. |
| Slow headless browser clicks | Isolate the case, inspect WebGL availability, timing, the current button state and the canvas attributes. Several simultaneous software renderers can stall. Recheck on hardware before making performance claims. |
| Wrong motion or missing contacts | Inspect the local optional animation pack and sound inputs separately. Preserve a working clean build with neither. |

## Vercel and Git hygiene

[Known preview](https://kingsofkala-k9mpczxdc-blizz-daniels-projects.vercel.app/#west-island) · [GitHub branch](https://github.com/blizz-daniels/BB_and_still_B/tree/feature/kalos-capital-university-hill)

The tested deployment is a preview. Production was left unchanged. An ordinary Git push to the connected branch previously triggered a preview automatically. Documentation commits may also produce previews. Confirm the exact Git SHA, project name, branch, target and READY state before sharing another URL. Avoid duplicate deployments. Generate temporary review links privately when needed and keep them out of the public tree. Avoid publishing restricted source assets or secrets. Follow the owner's current instructions for future pushes and releases.
