# 01 · Project and decisions

[Handoff index](README.md) · [Atlas](02-atlas.md) · [Code guide](03-engine.md)

## What the owner is building

**Kings of Kala** is a stylised 3D Nigerian life simulation. The repository name stays `BB_and_still_B`. Use the series title on game screens and review materials. The owner is the creative director. The game should feel like a particular place through transport, language, buildings, daily routines, sound, social pressure and the way people react. A recognisable silhouette and a convincing street at eye level matter as much as the map.

Kalos is the capital. New Haven, also called **Kalagun**, is the satellite settlement that anchors Chapter One. **Kalagos Market Quarter** is an earlier prototype with its own route, data and regression tests. These similar names refer to different gameplay contexts. Keep their identifiers distinct.

## How the work reached this point

| Phase | What happened | What to carry forward |
| --- | --- | --- |
| Character motion | The team reviewed GLB motion, private assets, game captures and the walk–jog–sprint transitions. The owner singled out a slow, low-energy jog. | Check actual foot placement and pace in a moving scene. A clip name alone cannot confirm which motion plays. |
| Capital planning | A city plan and a proposed connection to Kalagun informed the road layout. The hotel needed to be distant from Mega Park so the characters could talk during the ride. | Maintain at least 14 minutes of normal-speed simulated travel. Do not replace distance with a long idle wait or a cutscene delay. |
| West Island | The hotel departure, coastal road, buildings, foliage, road surface, traffic, pedestrians, selectable cars, passengers and pause atlas were built up in stages. | Preserve the sense of a wealthy waterfront. Keep passengers and wheel grips at believable scale. |
| Old Town | Straight diagonals were replaced with shaped streets, changing grades and tighter historic blocks. A separate HTML drive was used to review the transition. | Follow the shoreline, street hierarchy and sightlines. Preserve reasons for sharp corners and changes in speed. |
| University Hill | A second drive ran from Old Town up to the university. The gate, class crossing, student housing, stadium and Senate House establish a different rhythm. | Use changing elevation and campus routines to communicate arrival. Keep the controlled crossing visible from the car. |
| Integrated capital | The two drive studies were joined on the game branch. The city atlas went into the ride and the Kalagun pause menu. The prologue remained a separate route. | Change the source modules in this repository. Older standalone HTMLs and video captures are evidence of an iteration, not the playable source. |
| Next direction | The owner asked what “chauffeur” means and wants continuity for another agent. | The most valuable next proof is player control on existing roads, including getting out and back in. No manual capital mode has been delivered in this checkpoint. |

## Story continuity

Charles and Reggie met at university. In the intended prologue they arrive with a startup, expectations and a lifestyle ahead of their income. The hotel, a phone call, their personal driver and the trip to an unusual investor meeting establish rising unease. The meeting in a multi-storey car park becomes an ambush after their vehicle-security invention is misrepresented. IK fires back. The friends lose money and technology. IK helps them find a ground-floor apartment in Kalagun. Preserve the uncertainty around his responsibility.

The **hotel → Mega Park** route is the travel foundation for those scenes. The live build does not establish that the call, full conversation, ambush or campaign transition have been authored. Keep dialogue triggers tied to the story route. The **hotel → Senate House** tour is a separate way to review the world. Jumping to a campus landmark must never mark a story beat complete.

Chapter One, **Enjoyment Don Finish**, starts directly in Kalagun. Charles has a grocery and transport errand. Reggie has the generator errand involving Sodiq. The player can switch friends, manage items and power, travel, save and continue. Respect the two friends' knowledge, inventories, locations and separate map pins. The prologue is meant to converge on that campaign state when complete. Use the [master narrative](../../MASTER_DEV_PROMPT.txt) and [day-one notes](../KALAGUN_DAY_ONE.md) before extending progression.

## Creative constraints and review criteria

- **Street form.** The SVG plan established intent. Improve it with believable radii, fillets, camber, kerbs, hills, drainage and appropriate right-angle turns. Check the inside as well as the outside of every bend from driver height.
- **Density.** Mix trees, grass, rocks, debris, shade, puddles, potholes, walls, signs, vendors, parked vehicles and pedestrians. Give them plausible relationships. A puddle belongs at a low point. A trader needs room to stand. Keep crossings and door swing space clear.
- **District identity.** Make each area recognisable without its label. Contrast resort frontage and marina traffic, compressed market lanes, and the rise into the campus with lecture changes and shuttles. Distinguish design goals from objects present at every location.
- **Exterior variety.** Keep the 300 exterior presets useful across the city. Generic facades can repeat with changes in footprint, shop use, setbacks, planting and shade. Preserve bespoke landmarks. Detailed interiors were deferred.
- **Human scale.** The master gives calibration examples around a 1.75 m adult, 2.1 m clear door, 3 m storey and 4.3 m compact. Use measured model bounds and seat anchors for each asset. Check pelvis, hands, feet, glass, roof, wheel, door and camera together.
- **Evidence.** When asked for footage, capture a new run through the real build. Tell the owner whether the route is scripted, sped up, manually driven or assembled from landmark jumps. Include a continuous segment through any junction being evaluated.
- **Cost and access.** Keep the public build independent of a paid asset bucket. The owner flagged storage costs. Keep credentials, personal sign-in information, raw licensed motion, private recordings and access URLs out of public Git.

## Code and asset lineage

| Source | How it relates to this branch |
| --- | --- |
| [BB_and_still_B](https://github.com/blizz-daniels/BB_and_still_B) | Writable game, tests, runtime assets and this handoff |
| [World Builder](https://github.com/blizz-daniels/kok_world_builder) | World exports and coordinate conventions. The current Kalos streets are also shaped by game code. |
| [Building Creator](https://github.com/blizz-daniels/kok-building-creator) | Architectural vocabulary and building packs. The capital's 300 generated presets live in the game. |
| [Vehicle Creator](https://github.com/blizz-daniels/Kok-Vehicle-Creator) | Platform and seat data. The 100 indexed capital trims are generated in the game. |
| KoK Character Creator | Model and animation workflow. The game includes Creator-derived rigs and motion adapters. A private source collection is separate. |
| [Tyron playable foundation](https://github.com/blizz-daniels/tyron_myths_and_mythologies) | Earlier engine source referenced by the master. Use the ported systems first and avoid unrelated projects with similar names. |

The external sources are background references. A separate checkout or service is unnecessary for the public runtime. Consult [cast and motion](../CAST_AND_MOTION.md), [asset registry](../ASSET_REGISTRY.md), [Tyron integration](../TYRON_INTEGRATION.md) and [art direction](../ART_DIRECTION.md) when the task requires them. The active branch and current owner instructions take precedence over historical phase descriptions.
