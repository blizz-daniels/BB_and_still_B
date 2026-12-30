# Kings of Kala · Animation integration

30 December 2026 · West Island · Based on the local Phase 7 checkpoint fc19a3e.

## What changes when playing

The game keeps the same 155 assignments, the original source clocks, the restored parkour clips and the two separate West Island saves. Charles starts from Play Kalos. For Reggie, pause the Capital drives tour and choose Explore as Reggie. [West Island routines](ROUTINES.md) covers the current controls. The reserve viewer runs separately from the offline player.

The loader still inflates and validates the two private tables. It now constructs Three.js body tracks and upper-body samples at first use. Repeated calls reuse the same clip. A stride search can still insert its own named copy and keep the source intact. Seats retain their original decoder. The source packs and 12 seat roles were deliberately left unchanged.

| Workload | Phase 7 | Phase 8 |
| --- | ---: | ---: |
| Body clips constructed on import | 113 | 0 |
| Upper-body overlays constructed on import | 30 | 0 |
| Body track buffers after the walking fixture | 2,890,640 B | 125,488 B |
| Body track buffers with the entire set requested | 2,890,640 B | 2,890,640 B |

The 95.7% reduction applies to the unique typed-array buffers behind body tracks in a narrow fixture. It does not describe total process memory, download size, VRAM or FPS. The walking fixture runs three rigs with a scalar speed. Full street gameplay with traffic, direction matching and equipment requests additional tracks. No cache eviction is used. The first request can still cost time. Import timings were taken under variable load and do not establish a speedup.

## Motion inventory

The private snapshot contains 2,484 Mixamo listing IDs, 38 downloaded packs and 28 singles. 928 original members produced 668 distinct sampled pose fingerprints. The private viewer reads one quantized motion at a time, plus the chosen successor. The runtime player contains none of the reserve viewer files. Of the 54 Mixamo performances already assigned to game roles, 39 are in the matched set. The matched set contains 467 other unassigned performances. Keep the runtime and review counts separate.

The archive search rechecked all 2,887 phrases against the listing titles, descriptions and types using whole tokens. All terms in a phrase have to occur in a record, in any order. The comparison preserves previous exact phrase results, the direct site counts, and the new local search in separate columns. It makes no assumptions about unqueried site results. 2,453 phrases returned local matches. Of 37 live terms recorded across passes, this pass added seven result counts. 2,850 individual searches remain unrun on Mixamo. The live session had expired and WebGL preview was unavailable there. The listing search still worked. No new account downloads were made.

| Live phrase | Reported results | Review observation |
| --- | ---: | --- |
| animation pack | 0 | Existing collection records remain available |
| boarding | 0 | Keep the existing door and seat fit |
| bus | 98 | The first listing was a meeting gesture |
| handcuffed | 0 | Keep the paired custody controller |
| sitting eating | 0 | Keep the prop-driven meal controller |
| meal | 1,967 | The first listing was Magic Heal |
| hold rail | 1 | Golf Putt Failure did not fit the action |

## How to interpret the 506 matched motions

The automated review first verifies timing, the existing three-rig record and one representative per pose fingerprint. It excludes short or effectively still takes, abrupt rotation or travel and excessive endpoint movement. It ranks potential next takes by weighted joint angle, hip-height difference and travel velocity. It gives closer families priority. Up to three candidates per take are tested on both actual lead models. No pair is made by reversing playback or increasing the source speed.

The private review uses the same sampling code as the offline validation. Rotations are normalized and interpolated at the original timestamps. Root XYZ motion is retained. At an overlap the horizontal origins are aligned and the body poses blend for up to 320 ms. The check visits 95,956 source frames across the two rigs, then another 83,966 rig samples for 1,915 directed blends. It checks finite matrices, bind lengths, rotation norms and the per-step motion of the pelvis, head, hands and feet.

A close match requires the same movement family, a passing target with an available exit, weighted RMS joint difference at most 0.35 radians, height difference below 15 cm and velocity difference below 3.5 m/s. Across the overlap the head must move less than 11 cm per sample and none of the six tracked points may move 19 cm or more per sample. These are screening thresholds for this review. 1,307 edges from 506 sources passed. 162 remain for review. The rated motions include sport, dance, combat, creature and fantasy sets. A technically smooth blend still needs an appropriate context, foot contact, prop fit and creative review before installation. The existing K001 idle, for example, is intentionally subtle. It stays assigned even though the reserve screen flagged low motion.

## Reproduce

Use the private project checkout with its two local motion tables. Install dependencies with the lockfile, use Node 22.12 or 24 and install Chromium for Playwright. The private review tools also need Python 3 with NumPy. The original fitted archive is required to rebuild the reserve from source. The standalone viewer works from its own included motion data.

```sh
node scripts/measure-motion.mjs current.json
node scripts/check-mixamo.mjs
npm run check
npm run test:e2e -- --workers=1 tests/browser/west-routines.spec.ts
bash scripts/check-integration.sh ../new-review
for id in charles reggie
do
  node scripts/capture-west-action.mjs stride-$id-daily-route-film ../eight-$id-film
done
node scripts/check-route.mjs ..
python3 scripts/reserve/index.py ../private ../studio ../report
node scripts/reserve/check.mjs ../studio ../report
node scripts/reserve/rank.mjs ../studio ../report
node scripts/reserve/build.mjs ../studio
node scripts/reserve/smoke.mjs ../studio ../view.png
node ../studio/serve.mjs
```

For the comparison workload, copy the same measurement script to the prior checkout and run it there with identical local tables. The digest checks every decoded body track, normalized upper-body poses on three rigs and the door timing channels. It matched both versions. The first integration probe exposed a missing cache insertion operation. The fix and two full travel-reset regression cases are included.

## Review reel

The opening shot is a new West Island capture with the same timed inputs on each lead. There is no teleport during the 16.529 m walk, jog, sprint and stop. The review switches fixed cameras to keep the actors visible. It then shows the earlier restored obstacle-course render, equipment tests, police release and Phase 7 sequences. The course uses the captured game skeletons rendered in the review environment. Prior shots are retained comparisons. This is a montage of separate single-player sessions. It is not a continuous campaign playthrough. The audio mixes ambience and selected recorded game cues. In particular, the two simultaneous punches use one sound per impact.

Windows testing at the 4 GB memory floor and approval of individual replacements remain open. This is a local review build. No remote release is implied.
