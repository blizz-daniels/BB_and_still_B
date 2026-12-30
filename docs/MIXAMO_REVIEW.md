# Mixamo movement review · 29 December 2026

## 30 December 2026 · [Phase 8 · Animation integration](PHASE8.md)

The private inventory now has a separate two-lead review viewer. It checks 668 fitted motions and 1,915 overlap candidates. 506 have a close exit. The table below describes the earlier 20-role trial. The current build has 54 Mixamo assignments within 155 active roles.

## Local review build

Use the local branch `animation/mixamo-full-pass` based on `07fb454`. The original checkout, pinned Character Creator snapshot, game settings, equipment events, world simulation, control speeds and save format are unchanged. No push or deployment was made.

The base table has 121 roles derived from 102 of the 330 entries in the private index. `motion/roles.csv` remains the baseline. `motion/mixamo.json` overrides 20 body roles with 20 trial assignments in the private build. The other 101 roles retain their original sources. The assignment tuples contain runtime ID, source key, start sample and period at 30 fps. Zero period denotes a one-shot. Study IDs K001–K668 refer to candidate performances, independently of the versioned runtime slots.

| Action | Before | Local trial | Evidence |
| --- | --- | --- | --- |
| Idle | 195 | 331 / K001 | Charles and Reggie |
| Charles walk | 272 | 332 / K002 | Stroll |
| Reggie walk | 298 | 333 / K003 | QuickWalk |
| Jog | 200 | 334 / K004 | Both leads use the Walk slot |
| Charles run | 237 | 335 / K005 | Run |
| Reggie run | 230 | 336 / K006 | StreetRun |
| Sprint | 252 | 337 / K007 | Both leads use Dash |
| Signed-axis lateral motion | See roles.csv | 338–341 | Mapped only. Free roam uses directional matching |
| Stop | 240 | 342 | Mapped only. The contact solver owns this stop in free roam |
| Armed and pistol movement | See roles.csv | 343–350 | All eight sampled by both leads. Aimed advance 167 and LowReady 280 intentionally retained |

The default lead is Charles. The review harness switches the actor factory to film Reggie on the same route. The normal player has no review menu. In the local build choose Play Kalos, Explore West Island. Alt + W walks, W jogs and Shift + W sprints. Release then reverse. Press 5, hold Z and strafe, then X to stow.

## Trials and evidence

All three movement sets played through the same simulation sequence on both leads. A is the active local cut. B and C use separate, instrumented in-memory bundles and the same slot numbers. Their manifests in the private checkpoint identify the actual performances.

The source travel for Jog Forward was 2.21 m/s at the calibrated rig scale. The test route settles near 2.34 m/s. Slow Jog measured 1.82 m/s and the three-cycle Jogging sample 1.69 m/s. A had the closest source speed and a clear arm drive with less torso twist than B. Check A against B and C in the neighboring transitions, especially the first step out of idle. The measured sprint source travels at 5.26 m/s against 5.30 m/s in the route. A single loop has a clean seam. Cutting Two Cycle Sprint in half left a worst-joint seam of about 0.57 radians even at the best tested offset. Keep that take intact for future multi-stride work.

The existing footfall clock still owns phase. Outgoing matched travel keeps moving through the blend. The equipment layer shares the stride clock. The unarmed movement bank distinguishes the walk, jog and run combination. The compact character rig uses its own arm and pelvis correction. The active movement pack strips horizontal root travel and keeps a bounded local sway. Rapier owns displacement.

The comparison reel is silent and runs at 20 frames per second, with three physics updates per video frame. Charles starts at 00:00 and Reggie at 00:11. Review the walk into jog at 00:03.80 and 00:14.80, sprint releases at 00:07.80 and 00:18.80, then quarter-speed excerpts from 00:22. Both leads had zero world position difference in the 440 before/after frame pairs. This establishes identical travel. Ankle movement, sole slip, event accuracy, turns on grades and repeated interruptions still warrant review. Pedestrians can briefly obscure the release.

The four controller traces reached the expected route, interception miss, escape and restraint outcomes. The route resumed pursuit after escape. Restraint ended in Busted and Blackout. These checks exercise the existing police interaction. They provide no approval for a new paired take.

The private source inventory reconciles 2,484 listing IDs across 26 pages at 96 per page, 52 pages at 48, seven genre filters and follow-up queries. The unfiltered passes alone contained repeats. All 38 pack archives and 28 individual motions yielded 928 FBX records. Confirmed four pack corrections and repeated both head-jab exports to distinguish the 40- and 45-interval takes. Of 928 different file digests, 260 share sampled joint motion with another record. The 668 distinct pose fingerprints use 31 samples of 22 sign-normalized quaternions. Fingerprint equality is a screening heuristic. Three character fits gave 143,934 frame checks for finite transforms and stable joint lengths. A second pass compared all 668 against the 79 compiled legacy body roles at 31 normalized times. No identical sequence was found. The raw private GLB archive was unavailable locally, so full legacy and near-duplicate review remains open.

The review grid displays up to four seconds of each performance on Charles at 15 fps. Short motions replay, with the endpoint held briefly. The framing follows horizontal travel and excludes props, collision, partners and gameplay correction. For longer takes, inspect the complete source before choosing. There are 15 assignments observed in gameplay, five mapped only and zero final approvals against the 501-new-motion target. This is a working review build.

## Private import and rollback

Keep original exports and fitted motion data outside the checkout. From the game root use Node 24, Python 3 and the installed project dependencies. Supply the private folder containing exports.json and originals. Retain the original v2 table or acquire it using the existing authorized importer.

```sh
python3 scripts/mixamo-inventory.py ../private
node scripts/mixamo-fit.mjs ../private
node scripts/mixamo-screen.mjs ../private
node scripts/mixamo-bake.mjs ../private
npm run import:motion -- --ensure
npm run check
npm run build:player
npm run test:e2e -- --workers=1
```

The optional 124,236-byte supplement is ignored by Git. The two SHA-256 lines in `motion/mixamo.sha256` identify its compressed bytes and normalized selection JSON respectively. If a selection is intentionally revised, rebuild first, verify the selected source hashes and update both lines using the bake output. The existing baseline table is 867,237 bytes. An absent supplement logs the original catalogue fallback. A mismatched pin rejects the build. The review rebuild matched byte for byte.

Run `node scripts/capture-west-action.mjs stride-charles-film ../private/after/charles` and repeat with reggie. Use `stride-charles-gear-probe` to emit equipment snapshots and traces. For an isolated comparison pass a trial binary as the last argument to a stride probe, such as `node scripts/capture-west-action.mjs stride-reggie-probe ../private/trials/B/reggie ../private/trials/B/candidate.bin`. Use the environment variable WEST_CHROMIUM to point to an installed browser if needed. Do not put these files under public.

To restore only the prior sources, move the supplemental local binary to private storage outside the checkout and rebuild. For the exact original code, create a clean local worktree from `kok-pre-mixamo-07fb454`, supply the unchanged original binary and use the normal build commands. Preserve the trial branch and all local changes.

## Verification and next work

The pinned import check, TypeScript check and player build passed. Under concurrent software rendering six unit tests exceeded their timeouts. All 394 passed with `node_modules/.bin/vitest run --maxWorkers=2 --testTimeout=30000`. A separate Chromium 844 × 390 check of the packaged build with WebGL disabled exercised the normal menu, walk, jog, sprint, release, carbine, aimed strafe and holster, plus vehicle boarding, driving, stopping, exit and return to the capital menu. The full one-worker browser suite hit timeouts, including vehicle boarding in software WebGL. Re-run on a graphics-capable machine. Physical touch, Windows at 4 GB, frame-time and memory budgets remain unverified.

1. Resume the live query queue from the first unrun seed in keyword-index.csv. All 932 phrases plus title expansions have local word-boundary results, totaling 2,887 queries. Only 29 seeds plus one extra have direct Mixamo results. Keep zero matches separate from unrun searches.
2. Inspect both lead feet at the first step, jog and braking transitions. Compare toe and sole drift against each contact marker before scoring. Verify arm reaches and prop contact around the full orbit. Keep the source walk and jog choices editable.
3. Test K025–K029 at the bench, wall and raised platform. K666 leads into cover. The running exit needs a verified palm release and opposite-foot landing. Preserve clearance checks.
4. Check K055/K056 and K057/K058 on a shared coordinate frame. Each pair has matching lengths, 217 and 105 intervals respectively. They start with independent root origins. The second attacker's final pelvis returns to about 0.80 m while the target remains at about 0.16 m. Neither includes the needed pin loop, conditional wrist release and restraint. Retain the current synchronized interaction until the contacts are authored. Verify K059–K066 and K665 for guard, jab, block and impact timing.
5. Test K667 and K668 with the actual chair, container and lips. The seated performance uses a can. A cup of zobo, spoon pickup, jollof, chicken and eating by hand require their own contacts. Direct searches for eating, running vault and handcuff returned zero. Arrest returned a sitting pose.
6. Preserve all prior gameplay roles until the relevant linked sequence passes. Score transitions in context before adding approved reserves. No source downloads, embedded clips or preview-only motions count automatically.
