# Kings of Kala • foundation ledger

Baseline at `478544b23ae64951838037c23f41dc15fe9eec34`. [Exact donor and creator commits and pack statistics](kalagun-pack.json). Scope is §2 of the owner's [edition 2](../MASTER_DEV_PROMPT.txt). All source repositories are read-only. No remote write. The first source checkpoint is the rollback point for all Phase 09 data.

Node 24.22.3, npm 11.19.1, Linux x64, clean origins. Both lockfile installs succeeded. KoK typecheck and 46 unit tests passed. Both builds passed. A missing Playwright browser was resolved with its bundled Chromium installation. The initial run then passed 26 of 27 browser checks. The Clockmaker Court walk stopped 3 m short of arrival with the timed key release. [Original Market Quarter](evidence/5173-spawn.jpg)

Tyron at 14a5022 ran from an isolated Git archive. Build and world:check completed with 9 missing procedural fallback assets. 27 of 32 tests passed, including the scene's shop doors, stairs, NPC interaction and dusk checks. Four blueprint expectations failed (500 vs 900, empty streamed city and two older save coordinates), plus the capital hall test (Charter Square). Dev browser at 5175 showed [the plaza](evidence/5175-spawn.jpg), movement, and [P then Continue](evidence/tyron-reload.jpg). These are donor defects or assumptions, independent of Kalagun. At 1280 × 720 in software Chromium the short moving samples showed roughly 100 ms frames and 45 MB JS heap in Market Quarter, roughly 450 ms and 101 MB in Tyron. They do not represent native GPU performance.

## Decision record for Chapter One

Source for all rows is `blizz-daniels/tyron_myths_and_mythologies` at `14a5022f3a5d696a3d00d6ca0d390d1bdc6f8710`. Verified `world_ref/world.tryonmap`, engine packages, Nexus character GLBs and the playable GameScene. Paths below use `apps/game/src/` unless rooted at the repository. Target paths start at `src/`. The owner's permission covers this private project. Both lockfiles resolve Three 0.181.0 and Rapier compatibility 0.19.3. One renderer and WebGL context use the target's dependencies. No second engine installation, map archive loader, extra physics world or source-repository server runs in the chapter.

| Candidate | Decision and destination | Dependency, rationale and player check |
| --- | --- | --- |
| Root `packages/shared/src/random.ts` | Ported to `engine/tyron/random.ts` | The coordinate hash drives the sky texture. No donor service required. Revisit the same seed and time. |
| Root `packages/engine/src/`, `scenes/GameScene.ts` | Kept KoK. Shared `gameplay/district-runtime.ts` and `kalagun/runtime.ts` · play and dispose | The existing app owns the loop, input and fixed step. Per-visit abort, stop, audio, actor, tile and renderer cleanup. See fixed-step tests, close/reopen and ten switch cycles. No exhaustive listener census. |
| `scenes/TerrainSystem.ts`, `world/BlueprintWorld.ts` | Adapted required set and disposal in `engine/tyron/terrain-stream.ts` · TerrainStream.update. Kept KoK surface data | Union of player, friend, compact and shuttle priorities keeps their ground alive. `street.terrainTile` samples the same world function at seams. Test crosses a sloped seam and releases its bodies. Switch away from a moving bus and back. |
| `scenes/DayNight.ts`, `scenes/WorldEffects.ts` | Adapted DayNight in `engine/tyron/day-night.ts`. Excluded fantasy effects | Shader clouds, hemisphere, sun, moon colours, fog and nearby fixture selection use chapter minutes and power. No shared Nexus glass. See midnight and restoration tests and the lit and dark gate captures. |
| `camera/ThirdPersonCamera.ts`, `gameplay/PlayerController.ts` | Kept KoK movement, stairs and party. Adapted obstruction behaviour at `kalagun/runtime.ts` · obstruct and render | Cast a sphere against the block and vehicle cabin. Cut away interfering roofs and follow the bus higher. Retain both wardrobes and switching. Compare the dispatch frames and the stair climb. |
| `gameplay/FootfallClock.ts` | Adapted to `engine/tyron/FootfallClock.ts` | Match KoK gait polarity and cadence with a grounded speed gate. Two contacts per stride, zero for a blocked foot. Hear hard and soft ground between home and the shop. |
| `gameplay/ResidentMotion.ts`, `gameplay/NexusCharacter.ts` | Adapted ResidentMotion in `engine/tyron/ResidentMotion.ts` and `kalagun/people.ts`. Updated KoK citizen models with the Tyron clothing and motion pipeline | Sweep capsules on authored patrols. Wait if obstructed, face the speaker, resume. Promote close actors, retire distant ones. The capsule test uses real Rapier. Talk at the shop or workshop. |
| `scenes/Village.ts`, `NexusBuildings.ts`, `NexusLandmarks.ts` in scenes | Kept KoK. Chapter buildings in `kalagun/buildings.ts`, legacy `kalagos/building-runtime.ts` remains independent | Door, stair and aperture decisions depend on the creator GLBs and metadata. The Nexus layout cannot supply those transforms. Walk the gate, shop, flat and upper landing, use fixtures. Existing tenancy and chair tests still run. |
| `gameplay/MissingShipment.ts`, `ui/Minimap.ts`, `ui/CapitalMap.ts` | Adapted stage selection in `kalagun/journey.ts` · route and targets. Kept KoK map display | Respect courier, street approach, gate and available interactions. No quest or capital IDs. Test gate order, collect K17 and bring it to the outdoor pad. Full regional routing and discovery are deferred. |
| `audio/GameAudio.ts`, root `public/assets/audio/` | Adapted spatial and contact playback in `engine/tyron/sound.ts` · StreetSound. Ported six WAVs | Local Web Audio, sided contact, variation and motor attenuation. Original synthesis described below. See [waveform review](KALAGUN_DAY_ONE.md#audio). |
| Character movement | Current gameplay uses the [GLB motion set](KALA_MOTION.md) | The studio retains the finger rig and articulated export test. |
| `gameplay/WindSkiff.ts`, `gameplay/CombatMoves.ts`, GameScene saves | Excluded fantasy mount, combat and snapshot IDs. Kept KoK vehicle physics, condition and IndexedDB | See `kalagun/transport.ts`, `simulation/checkpoints.ts`. Park the hatch, re-enter after a reload, or resume a paid shuttle trip. The old Market Quarter keys continue to work. |

### Asset chain

The donor's `THIRD_PARTY_ASSETS.md` identifies `tools/build-tyron-audio.mjs` as the producer of the original synthesised steps. Copied `public/assets/audio/{grass,stone}-{1,2,3}.wav` into `public/kalagun/` byte for byte. Compare using the following command from the target.

```sh
for f in public/kalagun/*.wav; do cmp "$f" "../tyron_myths_and_mythologies/public/assets/audio/${f##*/}" || exit 1; done
```

The imported geometry comes from the owner's building and vehicle creators, independently of those six transfers. See [checksums and identities](kalagun-pack.json), [converter](../scripts/import-kalagun.mjs), [foundation tests](../tests/unit/kalagun.test.ts) and [field report](KALAGUN_DAY_ONE.md). The guide voices were generated locally through FFmpeg Flite with rms and awb. They are temporary and require casting and language review before release.
