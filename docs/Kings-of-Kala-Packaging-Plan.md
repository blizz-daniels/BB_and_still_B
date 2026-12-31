# Kings of Kala — Windows, Steam and mobile packaging plan

**Agent handoff · 31 December 2026 · Planning only**

| Reference | Value |
| --- | --- |
| Game | Kings of Kala, a da4lions project |
| Game repository | [blizz-daniels/BB_and_still_B](https://github.com/blizz-daniels/BB_and_still_B) |
| Plan branch | `docs/kings-of-kala-packaging` |
| File | `docs/Kings-of-Kala-Packaging-Plan.md` |
| Source inspected | [65091db](https://github.com/blizz-daniels/BB_and_still_B/tree/65091db6654384448f8a3b92ea31739d3e364aa3) |

**Goal.** Let someone install Kings of Kala on a Windows PC, launch it from Steam or a desktop shortcut and play single-player offline. Keep the browser edition for development and testing. Investigate an installable Android edition early, then assess an iPhone release using the same game code.

**First task for the next agent.** Package one existing playable route in a local Windows prototype. Confirm it runs on a clean machine without Vercel, Node.js, a browser tab or developer tools. Save, quit, relaunch offline and reload. Record the build steps, hardware, measurements and failures before recommending a wider rollout.

This branch contains a plan. It does not implement native builds, change the game roadmap, approve purchases or authorise a store release. Keep it separate from main. For future implementation, start from the then-current game code on a new branch and consult this file as a reference.

## 1. Start with the existing player

Read `AGENTS.md`, `MASTER_DEV_PROMPT.txt`, `README.md`, `docs/DEVELOPMENT_ROADMAP.md`, `docs/PROGRESS_TRACKER.md`, `docs/DECISION_LOG.md`, `docs/KNOWN_ISSUES.md` and `docs/KALA_MOTION.md`. Recheck `package.json` and `vite.config.ts` for changes since this snapshot. The roadmap's “Mobile phone and packaging” milestone concerns game features. Track the real-world device ports separately.

The project already uses TypeScript, React, Three.js/WebGL, Rapier physics, Zustand and Vite. Keep this shared game core. Vite uses relative asset paths and separates the standard build in `dist/` from the player in **`dist-player/`**. The latter is the starting point for all packaged editions. Vercel can continue hosting the browser test build.

With a supported Node version, project dependencies and authorised motion assets available, run the existing commands from the game repository root.

```sh
npm run check
npm run build:player
npm run preview -- --mode player --port 4174
```

Open the preview at [127.0.0.1:4174](http://127.0.0.1:4174/). Stop the preview server before testing the independent offline player. For that test, follow the README to stage the contents of `scripts/player/` beside the complete `dist-player/` directory and run `node play.mjs` in that staging folder. This gives a baseline for comparing the Windows app. Run `npm run test:e2e` when validating the game foundation.

The player build checks its required motion data. Resolve missing inputs through the project's authorised asset workflow. Ship only approved runtime resources. Keep original private animation exports, access tokens, signing keys, editor tools and build credentials out of distributable files. Check distribution rights for every asset, including audio, fonts and third-party models.

## 2. Choose the Windows host with evidence

The master specification names **Tauri, Rust and SQLite** for the later Windows host. The packaging discussion also proposed **Electron and Electron Forge**. Preserve the existing direction unless a newer project decision supersedes it.

| Candidate | Prototype | Decision test |
| --- | --- | --- |
| Tauri first | Point the packaged frontend at `dist-player/`. Use Rust for narrowly scoped desktop services. Plan a SQLite save adapter behind the existing storage interface. | Verify Windows WebView2 availability, offline installation, WebGL features, asset loading, input and memory on target PCs. |
| Electron comparison | Package the same build with Electron Forge and its bundled Chromium runtime. Keep privileged operations separate from game code. | Compare install size, renderer and total memory, frame times, startup, graphics compatibility and Steam integration on identical hardware. |

A desktop host runs the existing game in an application window. Neither choice automatically improves rendering performance. Compare the same scene, save, graphics settings and camera path. Record any change to the selected host in the project decision log when implementation is commissioned.

### Windows build checklist

- [ ] Give the application a Kings of Kala icon, version, loading screen and a normal quit action. Use `KingsOfKala.exe` as the proposed game launch target.
- [ ] Package local assets. Check dynamic imports, workers, WebAssembly, textures, sound, motion data and streamed district files with the network disconnected.
- [ ] Support windowed and fullscreen modes, resolution and graphics presets, keyboard and mouse, controllers, focus loss, audio pause and input remapping.
- [ ] Store settings and saves in a writable per-user location outside the installation folder. Preserve character IDs, state and save versions. Back up before migration and test recovery after an interrupted write.
- [ ] Provide an installer or portable distribution for direct PC testing. Preserve the entire runtime directory for Steam. The game executable, installer and Steam upload are different deliverables.
- [ ] Test from a clean Windows account without development tools. Cover first launch, offline restart, updates over older versions, uninstall and reinstall, and save retention. Plan code signing before public distribution.

## 3. Prepare Steam distribution

1. **Onboard.** Confirm who will sign the Steamworks agreement and receive payments. Keep Kings of Kala as the game name. Confirm the correct legal details for da4lions before supplying identity, bank or tax information.
2. **Budget and schedule.** At the time of this note, Steam Direct lists US$100 per app, recoupable after US$1,000 in adjusted gross revenue under Valve's terms. Valve lists a 21-day wait after paying the fee for initial releases and at least two weeks with a public Coming Soon page. These periods can overlap. Recheck current rules, applicable taxes and review lead times before announcing a date.
3. **Prepare the store page.** Gather representative gameplay, screenshots, capsule artwork, descriptions, language support, content disclosures, tested system requirements and proposed regional pricing. Only advertise working features.
4. **Upload a test build.** Set up the App ID, Windows depot and SteamPipe upload using the Steamworks SDK. Point the launch option at the actual game executable relative to the install directory. Include the full runtime and any required prerequisites. Exclude developer files and secrets.
5. **Test through Steam.** Install from a restricted test branch on a clean account with access. Test launch, controller, overlay compatibility, offline play after setup, updates, saves and rollback. Retain a known-good build ID.
6. **Review and launch.** Complete Valve's store and build checklists and address review feedback. Confirm pricing and the release date with the owner. Promote the verified build and release only when authorised. Use Steam for updates to the Steam edition.

Achievements, Steam Cloud, controller integration, leaderboards, DLC and Workshop support are optional follow-up decisions. If adding cloud saves, test conflicting saves and offline recovery. Multiplayer would be a separate product decision. Core play should remain available without mandatory online services.

## 4. Prototype mobile editions

Start with **Capacitor** as a candidate for reusing the player build. Configure its web asset directory as `dist-player`, rebuild the player, and run `npx cap sync` after the native projects are set up. Verify the app uses packaged content, with development server URLs removed.

| Target | Toolchain and output | First proof |
| --- | --- | --- |
| Android | Capacitor and Android Studio. Produce an APK for device testing and a signed AAB for Google Play. | Install on a representative Android phone. Play offline, drive, enter a building, background the game, resume and reload a save. |
| iPhone | Capacitor and Xcode on macOS. Prepare a signed archive and use TestFlight before App Store submission. | Test a real iPhone for graphics compatibility, safe areas, memory pressure, interruptions, touch input and offline recovery. |

### Make the game usable on a phone

- Map keyboard, controller and touch events to shared actions. Provide movement, camera drag, interaction, jump, aim, fire, melee, vehicle entry and exit, steering, braking and acceleration.
- Support simultaneous touches, configurable button positions and sizes, left-handed layouts, readable text, safe areas and touch-friendly maps, inventory and pause menus.
- Save on suspension where possible. Test calls, screen lock, background termination, audio recovery, storage limits and interrupted updates.
- Measure the installed size and check current store delivery limits. Decide which assets must be present for offline play. Test split or optional downloads before relying on them.
- Verify that the mobile experience meets current platform review, privacy, content rating and signing requirements. Reassess native rendering options if the WebView cannot sustain the target workload.

## 5. Performance and acceptance tests

The repository sets a **validation target** of 4 GB total PC system RAM, 1280 × 720 and roughly 30 FPS with compatible graphics. That means about 33.3 ms per frame. The planning budget is approximately 1–1.5 GB for the game process. Record WebView or browser overhead separately and report total process-tree memory. A cloud browser cannot certify the minimum PC specification.

| Profile | Proposed goal | Main adjustments |
| --- | --- | --- |
| Minimum Windows PC | Stable 30 FPS at 720p on real 4 GB hardware | Light 3D where appropriate, bounded streaming, modest shadows and population density |
| Higher-end Windows PC | 60 FPS, with 120 FPS as a stretch goal | Longer draw distances, higher textures, dynamic shadows and reflections as measured |
| Mobile | Sustained 30 FPS, optional 60 FPS on capable phones | Compressed textures, smaller streaming regions, adaptive resolution, lower crowd density and simpler lighting |

**Repeatable test route.** Start at Kalos Grand Hotel, visit an interior, return outside, enter a vehicle and take the available route toward Mega Park. Include a dense West Island street and a Kalagun section when accessible. Use a guided route if needed and record which mode was tested. Keep the same seed, camera, time of day and save. Preserve story timing when changing streaming or traffic settings.

Record hardware, OS, graphics driver or WebView version, commit, build size, cold start, median and 95th-percentile frame times, peak memory, loading stalls, crashes and save integrity. On phones, repeat after at least 20 minutes to catch thermal slowdown. Test both a fresh save and an existing one.

## 6. Proposed automation and delivery order

The following names are **future npm scripts**. They were absent from the inspected game manifest. Keep `npm run build:player` as the common starting point.

| Proposed script | Intended result |
| --- | --- |
| `npm run build:web` | Browser player for preview and Vercel |
| `npm run build:windows` | Windows game directory and optional installer |
| `npm run build:steam` | Staged depot and upload configuration for a controlled Steam test |
| `npm run build:android` | Android test APK or release AAB, selected by build profile |
| `npm run build:ios` | Xcode project or signed archive on a configured Mac |

Keep build, signing, upload and public release as separate actions. Prioritise the Windows proof, then an Android device proof, comparative benchmarks, shared input and storage work, Steam testing and an iOS feasibility check. At each milestone, hand over the commit, repeatable commands, artifact location, hardware results, failures and next decision.

## 7. Official references to recheck

- [Tauri Windows installers and WebView2](https://v2.tauri.app/distribute/windows-installer/) · [Electron packaging](https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging) · [Electron Forge](https://www.electronforge.io/)
- [Steamworks onboarding](https://partner.steamgames.com/doc/gettingstarted/onboarding) · [Steam Direct fee](https://partner.steamgames.com/doc/gettingstarted/appfee) · [SteamPipe uploads and launch options](https://partner.steamgames.com/doc/sdk/uploading) · [Steamworks SDK](https://partner.steamgames.com/doc/sdk)
- [Capacitor setup](https://capacitorjs.com/docs/getting-started) · [Android App Bundles](https://developer.android.com/guide/app-bundle) · [TestFlight](https://developer.apple.com/testflight/) · [App Store review guidelines](https://developer.apple.com/app-store/review/guidelines/)

## Suggested prompt for the next agent

> Read docs/Kings-of-Kala-Packaging-Plan.md on the docs/kings-of-kala-packaging branch of blizz-daniels/BB_and_still_B. Reconcile it with the latest master specification and current player build. Start with a local offline Windows prototype on a new implementation branch. Report what you tested, what remains unverified and whether the hardware results support the proposed host. Keep the planning branch separate and leave public release decisions to me.
