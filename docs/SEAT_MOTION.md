# Seat motion in the player

The public rig supplies locomotion and action layers. The production player also uses the full entry and exit clips and the passenger upper-body pose. Both passenger rows share the same system. The game reads these tracks from its gameplay bundle, so boarding works offline once that bundle has loaded.

## Updating the production tracks

1. Keep the private cast directory outside this checkout. It needs the validated cabin.local.json and actions.local.json packs.
2. Run `node --experimental-strip-types scripts/compile-seats.mjs /path/to/private/cast`. It writes seats.local in that directory and refuses to overwrite an existing file.
3. Store the contents of seats.local as the sensitive production build variable `KALOS_SEATS_V1` and rebuild the player. Keep the input out of Git, build logs and public asset directories.

The player build verifies the input checksum and converts the selected channels to the rig's runtime format. Anyone running the game can inspect the compiled poses. Treat only the original authoring files and build input as private.

## Checks

With the variable set, run `npm run check` and `npm run test:e2e -- seat-motion.spec.ts --workers=1`. The touch test starts from Play Kalos, boards the sedan, picks up and drops off both passengers, and returns the driver to foot control. Without the variable, a clean checkout retains the original procedural boarding fallback. An invalid supplement fails the build.

The production-mode unit run passed 279 tests. The compiled motion matched all active channels across 165 entry samples, 175 exit samples and 121 passenger samples.
