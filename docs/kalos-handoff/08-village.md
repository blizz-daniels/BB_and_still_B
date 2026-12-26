# 08 · Owunara, the Cradle of Kalos

## Current build · 26 December 2026

Owunara is the fifth district of Kalos Capital. Residents call it **Owu**. The short name survives in Owu Junction, Old Owu, New Owu, Owu Farmlands and local businesses. The hall, school and motor park use the full name. Use **Kalos Capital → Owunara** in the paused hotel menu for the 3D chauffeur preview. On the isometric atlas, choose **Owunara** or press **5**. A lilac line marks the drive. The Old Market Road junction points toward a future connection. There is no playable transfer to Kalagun.

- Select **Owunara Gateway** at **0:31** in Cinema. The [gateway](../../src/gameplay/kalos/owu/gateway.ts) displays “Welcome to Owunara” and “The Cradle of Kalos” on both sides. The [name, title and gateway position](../../src/gameplay/kalos/owu/identity.ts) are shared with the drive.
- [Route](../../src/gameplay/kalos/owu/route.ts) follows the end of Freight Avenue in reverse through the existing East Gate. The car crosses Owu Junction, passes along the north side of Founders’ Square, pauses for six seconds, then circles through Old Owu, farms, New Owu and School Lane to the south side of the square. The 3,064 m preview has 13 chapter buttons and runs for 501.49 seconds at normal speed.
- [Land](../../src/gameplay/kalos/owu/land.ts) reserves space for road widths and junctions before placing lots and trees. [Homes](../../src/gameplay/kalos/owu/homes.ts) and [district](../../src/gameplay/kalos/owu/district.ts) render the buildings, school, assembly hall, sculpture, traders, fields, drains and roadside fixtures. The square centres on X 4660, Z 5990. The First Trader sculpture and the village story are fictional.
- [Ground](../../src/gameplay/kalos/owu/ground.ts) draws continuous junctions, irregular shoulders, patched tarmac, paired wheel tracks, sandy lanes and footpaths. The surface type sets the speed cap and appears on the HUD. Uneven motion on unpaved sections is visual. There is no independent tyre or soil simulation.
- The Owunara and Portside previews share the player, vehicle and camera controls. Use **C** to change views, **M** to inspect the route, Space to pause and the arrow keys to seek. Full-route and overhead views work without WebGL 2. Use `node scripts/preview-portside.mjs --owu` with Node 24 for the self-contained `Portside-to-Owunara.html` preview. Omitting the flag exports the Portside ride.
- Rebuild the relief using the [Portside handoff](07-portside.md) whenever road or lot geometry changes. Run `npm run check`, the six-snapshot survey and both Vite builds. Run the Owunara, Portside and West Island Playwright tests. Check the camera at the gateway, the square pause, the potters’ yard and the final turn on a phone-sized screen.

The street scenery is for review. Manual transport, building interiors, full collisions, campaign integration, a physical 4 GB Windows test and public deployment remain outside this build.

## Original concept

## District decision · 26 December 2026

Keep the Industrial Belt in Portside, including its existing drive stop, warehouses, workshops and freight roads. Replace the separate Industrial Belt in the wider capital plan with an older village that the city has grown around. It belongs inside Kalos Capital. Kalagun remains the satellite settlement outside the city.

The owner's references are Alimosho, Ijegun and White Sands in Lagos. Draw on the mix of old housing, local architecture, community landmarks and streets at different stages of development. The district should still feel rural a short walk from its main road.

The original brief below records the direction behind the first drive. The current build above describes what can be visited now.

## A drive through the village

**The junction.** From a paved city road, turn past a busy bus stop, a row of provisions shops and a newly tiled two-storey house. Behind them, long plots still have fruit trees, washing lines and vegetable beds. The first sandy side road should be visible between the shops.

**The old square.** Let the road fork around an existing gathering place. Put a bronze figure of a market trader on a low plinth beneath a broad shade tree, facing the stalls. A painted community hall with patterned ventilation blocks and a deep veranda closes the far side. Leave enough space for traders to pack up and neighbours to set out chairs for an evening meeting. Keep the sculpture away from the sightlines at the fork.

**The family compounds.** Follow a narrow lane that bends around courtyard walls. Give the older bungalows shaded porches, timber shutters, patched zinc roofs and low gates. One compound has a freshly painted front room operating as a tailor's shop. Next door, a family has added a concrete upper floor while keeping the original courtyard. Small bridges over open drains connect gates to the road.

**The growing edge.** Let a planted strip and a footpath survive between half-built block houses and fenced plots. A mason works beside stacked blocks. A keke turns back where the grading ends. The same community hall and tree should still be visible over the low roofs on the return to the square.

## What to check in the first layout

- Trace an arrival and return on the capital road network before fixing the boundary. Use an existing approach where it fits. Preserve the Portside freight route and the approach to Mega Park.
- Use irregular plots, shared yards, short lanes and open ground to distinguish the village from Old Town's dense commercial streets. Show occupied and carefully maintained homes alongside construction.
- Test the square from a passenger's view and from above. The fork, statue, tree and hall should make it easy to find the way back without labels.
- Continue building the capital before opening exploration in stages.
