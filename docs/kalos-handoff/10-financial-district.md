# 10 · Financial District

## Review the seventh district

From the hotel pause menu choose **Financial District**. The chauffeur starts on the eastern end of Civic Boulevard. The 5,249.54 m drive takes 591.69 seconds at normal speed. The timeline has 16 shortcuts. Use C to change the view, M to open the route and Space to pause. Click **Back** in the game to return to the hotel.

| Shortcut | Time | What to look for |
| --- | --- | --- |
| Financial District | 1:22 | The gateway and approach along Finance Avenue |
| Skyline Underpass | 2:14 | Stay at street level while traffic crosses above |
| Kalos Stock Exchange | 2:45 | A six-second stop by the ticker, taxi loop and plaza |
| The Galleria | 4:06 | The shopping arcade before the turn into Silk Row |
| Skyline Flyover | 5:20 | Follow the ramp to the crest at 5:40 and look back down onto the avenue in Aerial view |
| Exchange Junction | 7:33 | Return from Bankers Way to the original eastbound route |
| Eastern Interchange | 8:13 | The four slip roads and the elevated East Link crossing |
| Mega Park | 9:26 | The last approach to the six-storey garage at the original story stop |

Choose **Map → Financial District** or press **7** on the isometric atlas. The rose line is the sixth chauffeur route. Press **0** to see all seven districts. The independent prologue still uses its original set, dialogue and timing. Manual exploration, working interiors, parking gameplay and travel to Kalagun remain deferred.

## Road and scene data

- [Route](../../src/gameplay/kalos/finance/route.ts) samples Civic Boulevard, Finance Avenue and Mega Park Approach from the original trip. The last point remains X 7920, Z 4000. The Eastern Ring reserves the onward connection. The review world loads separately from the other drives.
- The [kerb bake](../../scripts/civic-curbs.py) uses 38 road records including approaches, 76 junction zones and 117 minor-road bars. Closed loops paint the asphalt. Separate outlines leave openings at all four bridge mouths and three property crossings. Keep the raised roadways out of the ground union.
- [Bridges](../../src/gameplay/kalos/finance/bridges.ts) builds the two 18 m decks, beams, parapets and piers. The eastbound crossing runs from X 6090 to 6670 at Z 3310 and rises 11.6 m. East Link runs from Z 3690 to 4300 at X 7470 and rises 12.4 m. The camera, cars, relief and deck use the same height function. The first underpass and the later crest share a position in plan but have different route distances. Retain that distinction in future traffic work.
- [Land](../../src/gameplay/kalos/finance/land.ts) places 798 building plots and 2,710 background trees in this survey. [Architecture](../../src/gameplay/kalos/finance/architecture.ts), [glass](../../src/gameplay/kalos/finance/glass.ts) and [plazas](../../src/gameplay/kalos/finance/plaza.ts) supply the street detail. The ticker is fictional. Traffic follows prescribed paths. Signals, shops and the garage are scenery.

## Regenerate and check

1. With Node 24, project dependencies and Shapely 2.1.2, run `python scripts/civic-curbs.py --finance` when streets change. Check the open approaches and the two taxi exits. Without the flag this command updates Civic Heights.
2. Run `node docs/kalos-handoff/tools/atlas.mjs --rebuild` after a map change. Review the new relief and projection together before copying them into the atlas as described in [07](07-portside.md). Run without the flag to export the checked-in atlas.
3. Run `node scripts/preview-portside.mjs --finance` to export the offline drive. Supply an optional output path to keep review files outside the checkout.
4. Run `npm run check`, `node docs/kalos-handoff/tools/survey.mjs`, both Vite builds and the browser tests for the Financial District, Civic Heights, Owunara, Portside and West Island. Inspect both levels at Skyline, the four slip roads, fallback without WebGL 2 and replay. A physical Windows test on a 4 GB system is still needed.
