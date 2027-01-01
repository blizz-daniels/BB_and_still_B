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

- The [GLB library](KALA_MOTION.md) supplies every body and action clip. Review the [vehicle sequence](SEAT_MOTION.md) for the seat transition.

- The game mixes 20 alternating foot contacts across ten surfaces with five cues for doors, cloth and splashes. These use 22 source recordings from the owner's sound archive. The other 425 files are outside this release. The motor uses simulated RPM, wheel slip, gear changes and impact telemetry. Sound unlocks on the first key or tap.
- Keep source GLBs in the private catalog. The packaged player contains the fitted game poses and starts offline.

## Rebuilding after an asset change

Use the pinned import in [Kings of Kala motion](KALA_MOTION.md). For audio work see [the sound bank](KALAGUN_AUDIO.md).

## Daily life on West Island

Map & pause → Game shows the active character's condition, cash, West Island fuel and delivery. To earn money after spending, speak to reception at a co-working hub or accountants’ office. Accept an envelope, follow the pin and hand it to the marked front desk. If you change destinations, use **Pin delivery**. You can restore an active job from the same character’s West Island checkpoint.

- **Food** — Order and finish the meal at a table. Standing up early gives no recovery.
- **Care** — A hospital, clinic, medical centre or pharmacy can treat injuries for ₦80. A healthy character pays nothing.
- **Hospitality** — Rest for six game hours for ₦120. Kalos Grand retains its own check-in.
- **Services** — Ask at a repair shop for service on the stopped personal car. The quote includes missing fuel and component damage. The car stays where it was left. The workshop in Kalagun uses the nearest personal car in that district.
- **Workplaces** — Delivery pay is capped at ₦160 and the free capacity in the existing ₦1,000 wallet including any police bond.

The settings above are initial tuning values. Save before using Reset at hotel, which starts a new session.
