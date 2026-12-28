# Play Kalos

Choose **Play Kalos** to start at the Grand on West Island or **Kalagun** to start at the Road 8 market. Both use the same free-roam game. Kalagun missions and the chapter save menu are temporarily disabled. Old story links open the market without reading or overwriting a saved day.

**Map & pause** offers **Travel to Kalagun** or **Travel to West Island**. You can also walk to the green express sign at the Grand car park or Road 8 bus stop and press F. This is a fast transfer. A stopped car can travel from the map when the player is driving alone. Both neighbourhoods share the clock, weather, inventory and cash. The orange dots on the local Kalagun map mark stalls. Approach one and press F or tap Buy. Walk up to a neighbour to greet them.

On West Island, open **Map & pause** while standing safely on foot. Choose **Save West Island** to keep your location, personal car, time, weather, purchases and selected destination on this device. Use **Restore West Island** to return. **Save & ride to Mega Park** opens the capital ride after saving. From there, **Explore Kalagun** opens Road 8 in free roam.

| Action | Controls |
| --- | --- |
| Move and turn | WASD or stick. A and D turn the whole body. S walks toward the camera. Drag or use the left and right arrows to orbit. |
| Dodge and pick up | Q dodges in combat. E picks up a nearby object. |
| Change pace | C walks. Shift runs in the chosen direction. Hotel movement defaults to walking and Shift allows a jog. |
| Interact | F or the gold action button. Try the lift, a store counter, a neighbour or a car door. |
| Drive | W and S control throttle and reverse. A and D steer. Space brakes, Shift applies the handbrake and H sounds the horn. Stop before exiting. |
| Pick up or drop off | Stop by Nana and Oge beside the red sedan. P controls the front passenger and O the rear passenger. Wait for each door to close. |
| Pause | M or Escape. Choose a destination, adjust sound, graphics, weather and traffic or return to the menu. |

## Street GPS

Tap the upper-right minimap, press M or use Escape to pause. The map opens centred on Charles or his vehicle at the original 205 m scale every time. Drag with the mouse or one finger. Use the wheel, pinch with two fingers or press + and −. The crosshair and the distance readout both return to the starting view. The four corners button fits the whole playable district.

Tap a building, marker, label or open street to set a destination. **Places** and **Pin** offer another way to choose an entrance. The list is sorted by proximity. A tilde marks a straight-line estimate before selection. Use the route button below the overview control to see the whole trip. Tap the same marker again or use **Clear** to remove it. District transfers clear the route.

Follow the purple street line on the rotating minimap. Dashed sections indicate an approach to a road or entrance. The guide updates the next turn and distance as you travel. If you take another street, it recalculates from your current position. It reports arrival within 2.6 m and keeps the selected destination until you clear or replace it. The minimap widens at speed and north is marked N.

Blue dots show places, gold dots mark cars, the green square marks the express, white squares mark bus stops and orange dots mark stalls.

Board at Grand and request Marina. A fare costs ₦100. If all four landing positions stay blocked, the driver will try the next stop at no extra charge. Buy plantain from Eka for ₦60. Starting with ₦1,000 leaves ₦840. The wallet resets when you reset at the hotel or leave free roam.

## What ships

The player loads its movement and sound data from the game bundle. The development checkout needs no login or download at runtime.

- The 22-joint controller combines 16 KoK actions from the original Character Creator bake with 19 further states retargeted from the owner's 35-file Mixamo collection. These cover reverse and lateral motion, quick running, pivots, starts and stops, left and right reactions and recovery. The controller owns travel. The skin uses relative rotations and a separate pelvis track.
- The remaining eleven [Mixamo actions](WEST_ISLAND_ANIMATION.md#source-inventory-and-installation) cover vehicle entry, exit, driving, seated conversation, standing conversation, phone calls, waves, near misses, looking around, greetings and a second reverse gait. The decoded game table contains 46 distinct states.
- The game mixes 20 alternating foot contacts across ten surfaces with five cues for doors, cloth and splashes. These use 22 source recordings from the owner's sound archive. The other 425 files are outside this release. The motor uses simulated RPM, wheel slip, gear changes and impact telemetry. Sound unlocks on the first key or tap.
- No raw source archives are included. Adobe's [Mixamo FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) covers use in games. Keep the original sound creator's terms with release records.

## Rebuilding after an asset change

Use Node 24, Python 3 with NumPy, and ffmpeg. Start with a clean checkout and run npm ci. The commands below are for developers with the private sources. Back up local overrides before changing them.

```sh
node scripts/install-west-motion.mjs /path/to/performance.local.json
node scripts/bake-west-actions.mjs /path/to/west-island-fbx
node scripts/compile-kalos.mjs /path/to/KoK_Mixamo_35
npm run check
python3 scripts/import-sound-zip.py /path/to/sounds.zip --compile-game
```

Use the [source names and time windows](WEST_ISLAND_ANIMATION.md) when preparing the eleven actions. The baker checks joint order, timing and duplicate takes. The contact importer creates an ignored local audit folder. Move public/kalagun/contacts and the two private JSON overrides outside the checkout before building the distributable player. Run `npm run check` and `npm run test:e2e` from this clean state.
