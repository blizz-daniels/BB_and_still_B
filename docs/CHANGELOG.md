# Changelog

## Kalos rooftop menu · 28 December 2026

The opening menu now looks over Kalos Capital at sunset. Charles stands beside Reggie on a rooftop. Use the frame icon to hide the menu, the pause button to hold the shot or Settings to reduce motion. The five destinations are unchanged.

## Free-roam integration · 28 December 2026

West Island and Kalagun now share the free-roam map and travel controls in the player build. West Island keeps manual checkpoints, controller support and camera collision. From Mega Park, Explore Kalagun takes Charles straight to the Road 8 market.

## West Island tank and pursuit pacing · 28 December 2026

West Island patrols now escalate one shield at a time. A progress bar shows how close the response is to rising. At six shields, the larger tank tracks Charles’s moving car and fires an EMP pulse. Brake to interrupt its lock or turn to dodge. A direct hit destroys the vehicle and leaves a smoking wreck.

## West Island roadblocks · 28 December 2026

Jeep patrols and armoured SWAT crew cabs now reinforce a chase. From four shields, officers can close a lane ahead of a sighted vehicle. At six, a tracked tank can anchor the line. Watch for a striped marker and a warning above the street.

## West Island pursuit · 28 December 2026

Added 15 patrol posts, graduated response up to six teams, longer searches, vehicle contact and containment, and ambulance dispatch to pedestrian injury scenes. Updated radar markers and the response display.

## West Island population trial · 28 December 2026

Increased West Island street activity, added side-street traffic, populated public interiors and the Grand, and connected conversations to hotel check-in, food orders and street GPS. Kalagun keeps its existing population.

## Free Drive · Kalagun

Added Free Drive with two protagonists, 28 vehicles, five camera views, live traffic, separately stored wear and a vehicle testing section in Development Sandbox. Replaced the constrained handling of player-driven cars with per-wheel suspension, grip and braking forces. Added a [driving guide and measurements](DRIVING.md).

## Kalagun street edition

Added 50 residents, conversation memory, street dressing, moving vegetation and litter, dawn and evening light, window and vehicle finishes, adaptive resolution and Ultra quality. Existing saves remain on chapter format v1. [Implementation and evidence](LIVING_KALAGUN.md)

## Cast and motion

Added twelve movements from the Tyron character files, fitted clothing for both friends and role-specific street clothes. Traders turn and gesture in close-up. Charles and Reggie can hold a sealed order, sit in transit, reach for doors and respond to each other at supper. Reggie holds the trolley as he pulls it. Asset Library GLBs now carry all 12 movements and the finger demonstration. [Cast review](CAST_AND_MOTION.md)

## Kalagun · Chapter One

Adopted the owner's V2.0 master and the Kings of Kala title. Added a creator-pack converter, Tyron engine modules and six contact cues. Connected the New Haven compound, grocer, repair shop, dispatch counter, shuttle and compact through normal menu entry. Added independent chapter saves, two wallets, dispatch, outdoor electricity, the supper exchange, local player launcher and browser replay tools.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

## Phase 09

- Added drivable compact and van, vehicle entry and exit, a chase camera, and per-protagonist vehicle registration.
- Added fuel use, directional component damage, persistent parking, and the Kala Works repair, refuel and tow service.
- Made the Market Avenue danfo boardable and registered the three vehicle models in the development Asset Library.

## Kalagos launch recovery

- Restored the local Explore Kalagos launch after Vite served a stale physics dependency URL.
- Added an error screen with reload and menu controls when the browser cannot load the district module.

## Character refinement

- Rebuilt Charles and Reggie with sculpted faces, revised hair and clothing, and five articulated fingers per hand.
- Adapted CC0 hand bind measurements from Quaternius and added finger motion to both protagonists' playable locomotion.
- Registered both game models in the Asset Library with portrait framing, outfit and accessory previews, a hand articulation clip, and skinned GLB export.

## Phase 08

- Added six scheduled Market Quarter residents and distance-based simulation levels.
- Added ambient conversations, dialogue choices, an in-game clock, and persistent memories specific to Charles and Reggie.
- Added directed ambient traffic lanes and yielding at occupied marked crossings.

## Phase 07

- Opened Clockmaker Flat and Ade Provisions as explorable interiors inside Market Quarter.
- Added swinging doors with collision, resident access, an adjustable chair, light switches and running taps.
- Streamed room meshes and collision on entry and persisted property and fixture changes in IndexedDB.

## Phase 06

- Added Explore Kalagos to both previews with a playable Market Quarter, exterior collision, three streets, homes, storefronts, market stalls and a garden.
- Added a live minimap, walking routes to five landmarks, distance and arrival feedback, and character switching in the district.
- Shared terrain and road rendering between gameplay and the World Editor. Registered original terrace and street furniture assets.

## Phase 05

- Added the Charles & Reggie development trial with two original rigged models, shared locomotion clips, and live switching between separate physics bodies.
- Added camera framing for outfit inspection and per-character outfit and accessory persistence.

## Phase 04

- Added the development World Editor with terrain editing, roads, districts, placement tools, lighting and planning overlays.
- Added deterministic terrain and grid layouts with individual generated-placement overrides.
- Added versioned world blueprint import and export, embedded procedural asset revisions and browser persistence.
- Added the Market Quarter fixture, Kalagos Shophouse and Kalagos Shade Tree.

## Phase 03

- Added the development Asset Library, with an interactive WebGL inspector and three original procedural starter assets.
- Added component editing, texture patterns, collision and LOD previews, skeleton inspection, and animation playback.
- Added versioned local asset storage, revision restore and conflict checks, JSON blueprint interchange, and validated embedded GLB import and export.

## Phase 02

- Added the Kala Works Development Sandbox with Three.js, WebGL 2 and Rapier.
- Added fixed-step simulation, probe movement, jumping and collisions, resettable dynamic crates, and a third-person follow camera.
- Added four graphics presets, dashboard timing and render counters, and resource cleanup on return to the menu.
- Added version 2 settings with compatible reads of Phase 01 accessibility preferences.

## 0.1.0 · Phase 01

- Introduced the main menu and distinct development and player previews.
- Added credits and browser-persisted menu accessibility settings.
- Established typed events, versioned persistence interfaces, and timing foundations.
- Added original Kala State emblem and Kalagos menu artwork, verification scripts, and permanent design documentation.

