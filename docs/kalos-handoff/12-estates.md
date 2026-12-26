# 12 · The Estates

From the paused Kalos Grand Hotel menu, choose **The Estates**. On the capital atlas, choose district **8** or press **8** for the lime route. Open **Emergency services** and choose **The Estates** under **All areas** to isolate the three local buildings. The hotel launches the drive.

## Financial District to Alero Lake Club

Allow 8 minutes 13 seconds at normal speed for 3.85 km. The 18 timeline shortcuts include these views.

| Jump | What to check |
| --- | --- |
| Bankers Way | The driver heads north through Bond Street towards Palm Court Flats. Check the approach against the Financial District ride. |
| Crown Circle | Watch the carriageway curve round the fountain and connect to Chancery Gardens. The hospital and fire station are south of the circle. |
| Market Arcade | Look for the neighbourhood shops, the football pitch and the primary school. |
| Amara Gate | The driver pauses for six seconds as the barrier lifts. Check the gate in the forward view and on the moving map. |
| Oriel Close | Compare the detached villas and walled gardens with the flats and terraces on the public streets. |
| Lake Club | The promenade, jetty and sailboats mark the end of the drive. Replay or return to the hotel. |

The 733 district plots comprise 268 blocks of flats, 107 terraces, 173 duplexes, 175 villas and 10 community or commercial sites. Each plot can contain multiple households. The preview also draws 199 neighbouring plots. Estates Police fronts Chancery Gardens. Crown Fire & Rescue and Palm Court Hospital front Bankers Way North. All three have public access outside the residents’ gate.

## Phone preview

On touch devices the ride starts in 3D with a smaller ground texture, fewer distant objects and no dynamic shadows. The phone view keeps the full route, the 18 shortcuts, the gate animation and both maps. Distant houses use simpler shapes. The desktop version retains its original detail level.

If WebGL 2 fails or the context is lost, **Light 3D** draws the same route with a software depth buffer, smaller image and simplified traffic. It omits animated pedestrians and the detailed car interior. The renderer retains playback time and camera. Choose **Use Light 3D** in the camera menu to switch manually or **Retry WebGL 3D** to return. The overhead map remains available if both renderers fail.

## Roads and continuity

- The source lives under `src/gameplay/kalos/estates/`. The 44 street alignments include shared approaches from Civic Heights and the Financial District. Maintain the Palm Terrace, Museum Drive, Chancery Row and Bankers Way joins in both adjoining scenes. Preserve the plot filters when regenerating the neighbouring areas.
- Check the roundabout at (7030, 1980), the Amara barrier at (6320, 1596) and the last stop on Lake Road. The road bake includes 58 kerb rings, 84 junction zones and 137 stop bars. Preserve openings for the three emergency yards and the club.
- The service register now assigns district 8 to The Estates. New Haven uses area 9 in the directory and retains its NH property IDs. Keep all 28 entries in sync with the sprite sheet. The local inset has its own coordinate system.
- The chauffeur preview leaves free roam closed. Emergency vehicles remain parked. The existing campaign route, dialogue timing and Kalagun access are unchanged.

## Rebuild and verify

Use Node 24 with the project dependencies, Playwright Chromium with WebGL, and Python with Shapely 2.1.2. Run from the repository root.

1. For road edits, run `python scripts/civic-curbs.py --estates`. When changing the shared approaches also run `python scripts/civic-curbs.py` and `python scripts/civic-curbs.py --finance`. Run `python scripts/check-estates.py` after the bake to check the lane and plot clearances. Inspect the junctions from both sides.
2. Run `node docs/kalos-handoff/tools/atlas.mjs --rebuild`. Copy the generated `lagoon.webp` and `projection.json` together into `src/gameplay/kalos/atlas/`.
3. Refresh station renders with `node docs/kalos-handoff/tools/service-assets.mjs` after changing models or register order. Run `node docs/kalos-handoff/tools/services.mjs <output-directory>` to exercise the markers on desktop and phone.
4. Run `node docs/kalos-handoff/tools/atlas.mjs --services` for the self-contained atlas with the directory. Run `node scripts/preview-portside.mjs --estates` for the standalone drive. Test both offline. Run `node scripts/check-estates-mobile.mjs <drive.html>` on the standalone drive. This checks startup without WebGL, context loss at Amara Gate, four camera views, rotation, map switching, retry and replay.
5. Run `npm run check`, `node docs/kalos-handoff/tools/survey.mjs`, both Vite builds and the capital browser tests. The Estates test covers the directory, district selector, gate, club, local map and return to the hotel.

The route sampled every half metre stayed at least 1.64 m from the asphalt boundary. No plot footprints intersected the road surface. These are geometry checks only. The physical 4 GB Windows performance check remains open.
