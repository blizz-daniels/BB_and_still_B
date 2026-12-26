# Kings of Kala · Kalos Capital handoff

**26 December 2026 · [West Island free roam](15-west-island.md)** — Use Explore West Island at Kalos Grand for the first playable district. Older capital closure notes below describe earlier milestones.

**26 December 2026 · [Kalagun streets and terrain](14-kalagun.md)** — The two bypasses and eastern link now close the street network. Use the shared street survey for the expressway arrival, free drive and New Haven maps.

**26 December 2026 · [Kalos to Kalagun](13-expressway.md)** — Choose **Kalagun Expressway** at the hotel to ride from Alero Lake Club through the forest to Charles and Reggie’s gate at 12 Road 8. Use **Jump to expressway** to skip the city approach.

**26 December 2026 · [The Estates](12-estates.md)** — Choose The Estates at the hotel for the 3.85 km drive from Bankers Way to Alero Lake Club. Press 8 on the atlas for the lime route. Keep the Amara gate moving with the chauffeur and the public services outside the gate.

**26 December 2026 · [Emergency services](11-emergency-services.md)** — Choose **Map → Emergency services** to inspect all 28 sites. The gold eye marks Owu Vigilante HQ. New Haven has three staffed buildings and a separate local inset. Keep capital exploration closed.

**26 December 2026 · [Financial District](10-financial-district.md)** — Choose Financial District at the hotel to travel from Civic Heights to Mega Park. Press 7 on the atlas for the rose route. Skyline Flyover carries the car over the avenue it passes under earlier. Continue building the capital before opening exploration in stages.

**26 December 2026 · [Civic Heights](09-civic-heights.md)** — Choose Civic Heights at the hotel for the sixth district, or press 6 on the atlas. Follow the light blue route from Old Town to the Grand Assembly. Continue building the capital before opening exploration in stages. The manual loop in the original notes below remains deferred.

**26 December 2026 · [Owunara](08-village.md)** — The fifth district has a chauffeur preview from Portside and a lilac route on the atlas. Choose Owunara at the hotel or press 5 on the atlas. Keep exploration closed while the capital is under construction.

**26 December 2026 · [Portside update](07-portside.md)** — Continue on `feature/kalos-capital-portside` or a descendant. The owner wants to finish the capital districts before enabling exploration in stages. Portside also has a separate chauffeur drive and street plan. The following three-district notes remain the reference for the original rides.

**25 December 2026 · West Island, Old Town and University Hill**

Start with the [tested game revision](https://github.com/blizz-daniels/BB_and_still_B/commit/a3aea456fa3aca06ba1cdaf75f21b51c2ed08c25) or a descendant on `feature/kalos-capital-university-hill`. The handoff was added after that revision. A clone of an older default branch can be missing the entire city. Run the ancestry check in [Build and validation](05-validation.md) before making changes.

**The current player experience** is a continuous, automatic 3D ride. The car leaves Kalos Grand Hotel, crosses the lagoon and turns at Upper Bank toward University Hill. The player can change cars and cameras, use landmark shortcuts, pause and inspect the map. The next requested direction is to let the player drive, park, get out and walk in the same streets. Begin with one small loop by the hotel. Keep the existing chauffeur and story routes available for comparison.

[Open the tested Vercel preview](https://kingsofkala-k9mpczxdc-blizz-daniels-projects.vercel.app/#west-island) · [Open the agent brief](START-HERE.md) · [Read the game controls](../KALOS_CAPITAL.md)

The deployment may require a Vercel login. The source and local build work independently of that URL. No temporary access link is embedded here.

![Kalos Capital with the gold route from the hotel to Upper Bank and the mint route to Senate House](maps/capital.jpg)

## Reading order

| Read | Use it for |
| --- | --- |
| [START-HERE](START-HERE.md) | A short brief ready to give another agent, plus the first actions in a fresh checkout |
| [01 · Project and decisions](01-project.md) | What the owner asked for, what changed, the story boundaries, motion and asset history |
| [02 · District atlas](02-atlas.md) | District maps, street views, coordinates, road connections, elevations and pause-map behaviour |
| [03 · Code guide](03-engine.md) | Runtime entry points, distance versus world position, rendering, physics, animation, persistence and reuse |
| [04 · Playable expansion](04-next.md) | Proposed implementation sequence, the first playable test, failure modes and acceptance checks |
| [05 · Build and validation](05-validation.md) | Git history, local commands, Vercel, tests, known limits, troubleshooting and release checks |
| [06 · Data and map tools](06-tools.md) | Reproduce the survey, export the interactive atlas, rebuild an editable relief candidate and inspect drift |
| [07 · Portside](07-portside.md) | Waterfront drive, junctions and four-district atlas |
| [08 · Owunara](08-village.md) | Village layout, road surfaces and preview controls |
| [09 · Civic Heights](09-civic-heights.md) | Boulevard geometry, public buildings, diplomatic quarter and assembly drive |
| [10 · Financial District](10-financial-district.md) | Flyover geometry, Stock Exchange, eastern interchange and Mega Park |
| [11 · Emergency services](11-emergency-services.md) | Facility register, Kalagun inset and marker checks |
| [12 · The Estates](12-estates.md) | Bankers Way, public services, Amara gate, Lake Club and eight-district atlas |
| [13 · Kalagun Expressway](13-expressway.md) | Eastern Ring, forest, toll, bridge, New Haven and the Road 8 arrival |
| [14 · Kalagun](14-kalagun.md) | Curved streets, rounded junctions, hill grades, New Haven and the town map |
| [Data](data/) | Measured route anchors and shortcuts, vehicle and building catalogues, road index and trace samples |

## Five facts to keep in view

| Item | Verified baseline |
| --- | --- |
| Capital tour | 8,248.589 m · 1,024.683 simulated seconds · approximately 17 min 05 s |
| Original prologue drive | 9,536.095 m · 918.650 simulated seconds · approximately 15 min 19 s. Keep at least 840 seconds for dialogue. |
| World assets | 300 exterior variants across 12 families, 3,372 generated lots and 100 selectable vehicles across 5 classes |
| Road survey | 24 West Island, 31 Old Town and 23 University Hill named records, plus 6 links. Route overlaps need special treatment. |
| Coverage | Three districts in the capital atlas, two in the searchable street guide. Kalagun has its own local map, progression and saves. |

The tour and the prologue share the hotel departure. Only the tour climbs to Senate House. **Mega Park prologue** returns to the hotel for the original story drive. Neither ride grants campaign access to the capital.

![Kalos Grand Hotel and the ride controls](gameplay/hotel.jpg)

## Source of truth

The [project instructions](../../AGENTS.md), [master specification](../../MASTER_DEV_PROMPT.txt), game code, verified saves and latest explicit direction from the owner govern future work. This folder records the state of one working branch. Treat the numbered expansion plan as an engineering proposal. When a later revision changes behaviour, rerun the survey and update the evidence with its source revision.

All links in this folder are relative to the repository except the explicit GitHub and Vercel links. Copying only this folder gives a readable reference. Building, regenerating or editing the game requires the repository checkout.
