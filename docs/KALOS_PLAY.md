# Play Kalos

Open the title screen and choose **Play Kalos**. The game loads Charles at the Grand in West Island. Other districts have guided drives. The older chapter and saved days remain accessible through **New Game** and **Continue Game**.

| Action | Controls |
| --- | --- |
| Move and turn | W/S or up/down arrows move forward and back. A/D sidestep on foot and steer when driving. Left/right arrows turn or steer. Drag to look around. |
| Dodge and pick up | Q dodges in combat. E picks up a nearby object. |
| Change pace | C walks. Shift runs, quickens sidesteps or jogs backwards. Hotel movement defaults to walking and Shift allows a jog. |
| Interact | F or the gold action button. Try the lift, a store counter, a neighbour or a car door. |
| Drive | W and S control throttle and reverse. A and D steer. Space brakes, Shift applies the handbrake and H sounds the horn. Stop before exiting. |
| Pick up or drop off | Stop by Nana and Oge beside the red sedan. P controls the front passenger and O the rear passenger. Wait for each door to close. |
| Pause | M or Escape. Choose a destination, adjust sound, graphics, weather and traffic or return to the menu. |

On the map, white squares mark bus stops and red dots mark stalls. Board at Grand and request Marina. A fare costs ₦100. If all four landing positions stay blocked, the driver will try the next stop at no extra charge. Buy plantain from Eka for ₦60. Starting with ₦1,000 leaves ₦840. The island resets when you restart or leave it. Campaign saves are separate.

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
