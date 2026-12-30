# West Island street intelligence
1. Baseline at 4b8bd8e. Grand Court movement fixture took 0.905 ms/tick on this host for population movement and one road only. Traffic already handles lights, merges and passing. Preserve collision, boarding, crosswalk and density invariants. Test individual responses, recovery, continuity and rendering.
2. Seeded traits, bounded perception and temporary memories drive reactions. Close sounds can bypass the forward view check.
3. Drivers pursue route waypoints. Service stops and obstacle bypasses share corridor checks. Signals, crossings and lead vehicles still constrain escape.
4. Walkers use the safer end of their authored segment, preserving their original objective. Significant staff remember greetings across saves. Citizens retain session memories. Ambient actors keep one stimulus.
5. Crimes and impacts use the existing report pipeline. Alarm spreads one hop. A blocked motorist on the Grand straight can leave, seek the verge and return.
6. Social scans sleep on quiet streets and run at most eight times a second after an incident. Existing distant lane and resident throttling remains. At the hotel, guests choose among ten linked waypoints by time and weather and account for obstructed aisles. At Court Avenue a clear alternate exit can bypass an obstruction on the Grand circuit. The transfer preserves the original destination. Bus services keep their route.

## Reproduce
Run npm run check. In a development build, dispatch an inspect-citizens event on the game canvas to log the nearest minds. For the capture run WEST_CHROMIUM=/path/to/chrome WEST_FRAMES=/tmp/city node scripts/capture-citizens.mjs film 896. The fixture places Charles and a fixed camera, then supplies player keys. It does not set civilian actions. The recording was taken before final aisle, junction and social scan refinements. Footage is stepped offline and cannot measure FPS. Action totals include nearby actors outside the camera frame.

## Coverage and limits
The player build and typecheck passed. Of 379 unit tests 376 passed on the loaded first final run. Three exceeded the five second threshold. All 26 tests across those three files passed sequentially with a 30 second allowance. The 820 by 410 touch browser drove and stopped but timed out during exit under software rendering. The separate boarding fixture passed the foot, drive, foot sequence under touch emulation with presentation skipped. No Windows or physical Android device measurements. No verified 60/30 fps claim.

This is a West Island pilot. Traffic uses kinematic road lanes, with a specific diversion at Court Avenue. Other junctions do not have general arbitrary point-to-point routing. Evacuation is limited to stopped non-bus vehicles on the wide Grand section and uses a door spawn. Police still use the existing witness pipeline. Significant street staff store greetings, not whole life histories. Other pedestrians primarily use existing surveyed verges. The three tiers are for the street simulation, not every named actor or indoor scene. Full city schedules, general goal planning, visual decision overlays and full device QA remain open.

## West Island 2
Guest route searches avoid other guests' claimed next stops. A blocked goal now gets three retries before replanning. Lunch, work, evening and overnight changes affect resident pace and time spent at stops. The police sighting list feeds witness memory before adding external reports, so hearing an incident alone does not identify Charles. Witnesses can decline a handshake. Ambient passers-by forget after the incident, citizens remember in session and significant staff carry caution into compatible West Island saves. Social warnings use a neighbourhood list around the player.

The player build and TypeScript check passed. 381 of 382 unit tests passed together during software capture. A terrain seam test ran over five seconds. All 15 tests in that file passed separately with the original timeout.

To reproduce the vehicle recording use TOUCH=1 WEST_CHROMIUM=/path/to/chrome WEST_FRAMES=/tmp/ride node scripts/capture-citizens.mjs ride 800. This is a scripted input sequence in the running game. The harness steps time and captures 12 frames per simulated second. Run WEST_CHROMIUM=/path/to/chrome node scripts/check-west-touch.mjs after a player build to exercise the actual touch controls separately.
