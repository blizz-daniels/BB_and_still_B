# The Estates to Kalagun

Choose **Kalagun Expressway** at the hotel. The car leaves Alero Lake Club, passes Mega Park, joins the Eastern Ring and crosses the forest to New Haven. It turns onto Road 8 and faces Charles and Reggie’s gate at **12 Road 8**. The drive covers 6.61 km in about 8 minutes 35 seconds at normal speed.

Use **Jump to expressway** during the opening shot to start on the Eastern Ring. The 20 stop buttons work in both 3D modes. Select **Forest Reserve** for the wooded stretch or **River Bridge** for the crossing. The toll barrier opens after a six-second pause. No money changes hands. The ride leaves campaign saves and exploration locks untouched.

## Road and scenery

- In `src/gameplay/kalos/express/route.ts`, preserve the end of the previous drive at (7211, 1520) and the five expressway anchors in `route.json`. The 2.34 km divided road runs from (8560, 4256) to (10880, 4160).
- Kalos East Toll, the ranger post, palm grove, river crossing, red-earth cutting and wayside stalls mark the transition from the capital into Kalagun. Check the view through the booth and the change to an aerial camera over the water whenever the planting changes.
- Translate Kalagun local coordinates by (+10880, +3846). The chauffeur takes First Avenue, turns at (194, 330), joins Road 8 near (210, 399) and stops five metres from the apartment gate. The compound and Mommy Twins’ shop use static exterior geometry from the playable neighbourhood. The rest of the arrival is street scenery. This preview does not run the neighbourhood simulation.

## Rebuild and check

The baked files are checked in. When the roads or building footprints change, run `python scripts/express-roads.py` with Shapely 2.1.2 and Node 24. It checks the approaches every half metre and rebuilds the kerbs. After changes to the apartment or shop models, run `node scripts/bake-arrival.mjs` with Playwright Chromium installed. Review the final gate shot in both renderers.

From the project root, export and test the self-contained preview with the following commands.

```sh
node scripts/preview-portside.mjs --express The-Estates-to-Kalagun.html
node scripts/check-estates-mobile.mjs The-Estates-to-Kalagun.html --express
```

Run the Estates and expressway browser tests together. Verify that exiting the ride returns to the paused hotel. The phone checks use an emulated viewport and simulated graphics failures. Physical Android and 4 GB Windows performance remain unverified.
