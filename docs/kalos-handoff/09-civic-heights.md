# 09 · Civic Heights

## Review the sixth district

Choose **Kalos Capital → Civic Heights** in the paused hotel menu. The drive starts at Upper Bank in Old Town. It follows the existing rise and Civic Boulevard, then turns north into Diplomatic Way, west onto Palm Terrace and south on Assembly Avenue. The guard stops the car for six seconds before opening the barrier. The route ends at the Grand Assembly forecourt. Its 4,440.92 m take 493.76 seconds at normal speed.

Use the 16 chapter buttons to jump between landmarks. Try **Civic Heights** for the entrance, **University Junction** for the connection to East Gate Road, **Assembly Square** for the dome, **Guard Post** for the approach to security and **Grand Assembly** for the final approach. C cycles cameras, M opens the route and Space pauses. The overhead and full-route views work without WebGL 2.

Open **Map** and choose **Civic Heights** or press **6** to inspect the light blue route. Press **0** for the full city. Kalagun keeps its own playable map. The Financial District and Mega Park have no new district tour here. The original story ride keeps its geometry and timing.

## Street layout and architecture

- [Route](../../src/gameplay/kalos/civic/route.ts) uses the same Upper Bank, East Wall and Civic Boulevard survey as the prologue. The campus approach, boulevard and eastern approach meet at X 4128, Z 2568. The boulevard continues to X 6408, Z 3000 for the future Financial District. The preview turns before reaching that boundary.
- [Road surface](../../src/gameplay/kalos/civic/ground.ts) and [kerbs](../../src/gameplay/kalos/kerbs.ts) follow the same polygon boundaries. The 28 road records include existing approaches. Round the inside corners of the combined carriageways, end medians before the openings, and keep give-way paint on minor approaches. The current bake contains 60 junction zones and 106 approach bars.
- [Land](../../src/gameplay/kalos/civic/land.ts) reserves the assembly, courts, ministries, landscaped grounds and missions before placing background offices and private villas. [Architecture](../../src/gameplay/kalos/civic/architecture.ts) and [gardens](../../src/gameplay/kalos/civic/gardens.ts) use instanced geometry. The capital atlas uses the same street, route and plot data. The loading and camera systems are shared with the other standalone rides.
- This is a chauffeur preview. The guard arm follows the seekable timeline and traffic follows prescribed paths. Manual exploration, working interiors, collision response, city transfers and a physical 4 GB Windows benchmark remain outside this build.

## Regenerate and check

1. From the repository root with Node 24, project dependencies and Shapely 2.1.2, run `python scripts/civic-curbs.py` if street geometry changed. Check the path clearance assertion and review changes to `curbs.json`.
2. Rebuild the atlas with `node docs/kalos-handoff/tools/atlas.mjs --rebuild`. Inspect the output, then copy both generated assets as described in the [Portside handoff](07-portside.md). Export the committed map with the same command without the flag.
3. Run `node scripts/preview-portside.mjs --civic` to make the self-contained `Old-Town-to-Civic-Heights.html`. Use an optional filename to write elsewhere. Keep review exports outside the repository.
4. Run `npm run check`, `node docs/kalos-handoff/tools/survey.mjs`, both Vite builds and the Civic Heights, Owunara, Portside and West Island browser tests. Check both orientations, all six atlas buttons, offline fallback, the security stop and replay.
