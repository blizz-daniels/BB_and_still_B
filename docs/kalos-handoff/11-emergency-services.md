# 11 · Emergency services

Open **Map → Emergency services** at the hotel. Select an area or a service and tap a symbol to see the building from the street. The small dot at the end of the line locates its parcel. Use **Overview** to reset or **Back** to return to the capital map. On a phone, the capital rotates to fit the screen. Kalagun uses its own local survey and appears in an inset.

| Area | Police | Fire and rescue | Hospital |
| --- | --- | --- | --- |
| West Island | Lagoon Marine Police · Grand Court | Lagoon Fire & Rescue · Lagoon Bridge approach | West Island Hospital · Grand Court |
| Old Town | Brass Market Police · Brass Market | Old Town Fire Station · Old Town Rise | Old Town General Hospital · Upper Bank approach |
| University Hill | University Police · University Road | Hill Fire & Rescue · Stadium approach | Kalos Teaching Hospital · Hostel quarter |
| Portside | Port Police · Wharf Road | Portside Fire & Rescue · Industrial Belt | Portside Trauma Hospital · Dockworkers’ Quarter |
| Owunara | Owunara Police · Owu Junction | Owunara Fire Station · New Owu | Owunara Cottage Hospital · Owunara Gateway |
| Civic Heights | Civic Divisional Police · Civic Boulevard | Civic Fire & Rescue · University Junction approach | Civic General Hospital · Diplomatic Way |
| Financial District | Financial District Police · Finance Avenue | Skyline Fire & Rescue · Skyline Drive | Bankers Way Hospital · Bankers Way |
| The Estates | Estates Police · Chancery Gardens | Crown Fire & Rescue · Bankers Way North | Palm Court Hospital · Bankers Way North |
| Kalagun · New Haven | New Haven Police · NH-054 · North side | New Haven Fire Station · NH-063 · South side | Kalagun General Hospital · NH-051 · West side |

The gold eye east of Founders’ Square marks **Owu Vigilante HQ**. Look for the corrugated roof, shaded bench, posted notices and two motorcycles. The police station remains at Owu Junction. The village lanes retain their original surfaces.

## What works

The 25 capital sites face public roads along the drives. The Estates is area 8 and the Kalagun inset is area 9. The services map uses the same plots and renders the actual models in the directory. The fire stations have vehicle bays, the police stations have communications masts and the hospitals have ambulance entrances. Larger hospitals have rooftop landing markings.

In New Haven, use **M** to select a public service in the local route planner. NH-054, NH-063 and NH-051 retain their original property IDs and accessible entrances. Each has a reception role, fittings and a parked vehicle with collision. These replace K17 Spares, Kala Print House and the NH-051 Unity Cooperative branch. Unity Cooperative at NH-029, Peace Clinic, New Haven Pharmacy and story destinations remain.

Capital exploration is still closed. Service vehicles are parked. Dispatch, incident simulation, operational treatment and patrol behaviour are future gameplay. Check vehicle turning space and sight lines again with moving response vehicles. The physical 4 GB Windows test remains open.

## Maintaining the atlas

- The shared register is `src/world/emergency-sites.json`. Keep the district and service order consistent with the map offsets and sprite sheet. Preserve the property IDs when importing new Kalagun layouts. Keep the three local entries in `docs/Kalagun.html` in sync with the register.
- After changing capital plots, run the existing atlas rebuild in the handoff tools. Refresh the relief and verify its projection before replacing the game assets.
- Run `node docs/kalos-handoff/tools/service-assets.mjs` from the project root to render the 28 building views, New Haven inset and its anchors. This requires Playwright Chromium with WebGL.
- Run `node docs/kalos-handoff/tools/services.mjs <output-directory>` with Node 24 and Playwright Chromium to export an offline HTML map and a 5760 × 3000 JPEG. The exporter exercises all markers at desktop and both phone orientations.
- Run `npm run check` and the capital and Kalagun browser checks. The emergency tests cover area counts, property matches, street proximity, building orientation and reception roles.
