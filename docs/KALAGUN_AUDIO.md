# Kalagun audio and traversal

## Integrated sound · 26 December 2026

Both builds now contain the [compiled surface and event mix](KALOS_PLAY.md). The simulator also creates 49 synthesized cues. The following earlier descriptions of optional contacts apply to source imports. West Island uses the same mixer as Chapter One and Free Drive, with a volume slider in Map & pause.

## Public build

Vite and Vitest run [the synthesizer](../scripts/synth-kalagun.ts) on startup. It creates 49 missing effects in `public/kalagun/audio/` from oscillators, envelopes and seeded noise. It reads no recordings and leaves local replacements in place. The two game builds include the resulting WAVs. No Python, local motion pack or audio download is needed for a fresh checkout.

The integrated game has ten surfaces. Synthetic fallback sounds use grass for rugs, stone for grates and grit for sand. Private imports allow developers to audition source recordings without replacing the bundled mix.

## Isometric routes and shoe contacts · 22 December 2026

With the owner's sounds.zip available, run `python3 scripts/import-sound-zip.py /path/to/sounds.zip` before starting Vite or rebuilding the player. Use Python 3, NumPy and ffmpeg. For an existing private build you can instead copy the entire dist-player/kalagun/contacts folder to public/kalagun/contacts.

The private build alternates two takes per surface. Tile, wood, grass, sand, metal and dirt use their matching Foot recordings. The rug uses Footstep Soft, hard paving uses Footstep and mud uses Footstep Dirt. Puddles mix the dirt takes with Water Splash. The player triggers at foot contact and nearby pedestrians use the grass or hard-ground pairs. Other sounds retain their previous sources.

The importer writes takes.json and library.csv alongside the WAV files. The index covers all 447 MP3s. The contact-only import uses 19 sources. With `--compile-game`, the importer also uses two door samples and a cloth sound, leaving 425 unused. The archive did not include a licence. This bank stays out of Git. The source register below applies to the earlier sound bank only.

Open **New Game**, choose **Start the day**, then click in the scene. Escape opens the pause menu and Volume sets the whole Chapter One mix. Use a desktop browser with WebGL 2. The [district atlas](Kalagun.html) also opens directly on a phone without a server or an internet connection.

## What to try

1. In the flat, walk between the sleeping area and the front room. The surface changes from boards to tile. Walk towards the door. The moving panel triggers its own latch and closing sounds. Continue to the gate to hear the heavier hardware.
2. Use WASD for a 1.5 m/s indoor walk. Hold Shift for a jog up to 2.65 m/s. Release Shift to return to walking. Forward obstacle sweeps reduce both limits at close range. Jump is disabled inside, including from a standstill. Normal outdoor controls resume on the street.
3. Approach the grocer, stand near the counter during trading hours, then go out to the street. Listen to the panning of walkers and the shuttle. Start the connected K17 with fuel. It runs out after 40 simulated minutes on a full can. Wait indoors to hear the generator attenuate.
4. Use Charles to take the compact, or select **Free Drive** from the main menu. W and S control throttle and reverse, Space brakes, X sets the handbrake, H sounds the horn in the compact and Free Drive. Try coasting after a shift, braking on rough ground and crossing standing water. In Chapter One use F at a boarding point or vehicle.
5. Open the atlas and search for NH-020, then enable Collisions. Change floors, rotate or select Plan to inspect the layout from above. Teal marks static obstacles, orange marks the resting positions of doors. The snapshot projects box shapes across the walking band, 0.12–1.92 m above each 3.15 m floor datum. Pitched objects use their projected extents. The map omits the terrain mesh, dynamic actors and traffic. The runtime remains authoritative.

## Implementation

The Web Audio mixers run offline from local assets. A stereo pan and distance curve position passing vehicles, footfalls, door hardware and nearby counters. A low-pass filter and gain reduction muffle outdoor sources in buildings. The master routes through a compressor. Dialogue has priority and ducks the environment. Music, voices and the radio are separate production work.

The fallback bank uses a left or right contact from the animation phase, plus one of three variants in a seven-surface bank. Two nearby moving residents can contribute extra contacts. One-shot effects are capped at ten, plus a dialogue voice. Twelve persistent loops cover Chapter One. The separate driving mode loads seven loops and seven effects. Four equal-power engine layers use 900, 1800, 3300 and 5400 RPM reference points. The telemetry changes playback rate, throttle gain and shift dips. Wheel contact, slip, suspension and impact flags drive the other vehicle cues.

## Optional local mix and source register

The offline mixer accepts 28 separately obtained source files from the [Free SFX Library](https://github.com/Robj1925/free-sfx-library). The [source notes](https://github.com/Robj1925/free-sfx-library/blob/main/LICENSE-NOTES.md) identify the selected banks as [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Exact upstream paths and SHA-256 checksums are in [CC0.sha256](../scripts/sound-source/CC0.sha256). Each source was checked against the catalogue before mixing.

| Bank | Inputs | Use |
|---|---:|---|
| Kenney Impact Sounds and RPG Audio via the [Lavender collection](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds) | 18 | Shoes, wood, concrete, grass, doors, latches, tools, cloth, metal |
| Lavender collection, 100 CC0 SFX 2 and 25 CC0 Mud SFX | 6 | Water and mud |
| [Maximilian Feix, plinkfx](https://github.com/maximilianfeix/plinkfx) | 3 | Loose gravel |
| [garsipal, Red Eclipse ambience](https://github.com/orgs/redeclipse/discussions/1347) | 1 | City background |

The mix also reuses the project's six Tyron footstep clips. The continuous motors, horn, tyre and air beds, bird and insect phrases are original procedural sounds. No Marrow audio was used. The third-party CC0 designation applies only to those source files. The rest of the game and its private motion data retain their own terms.

Place the 28 inputs listed in `scripts/sound-source/CC0.sha256` in `scripts/sound-source/` under their base filenames. Run `python3 scripts/bake-kalagun-sound.py` with NumPy, SciPy and ffmpeg to rebuild 49 mono PCM files at 24 kHz. The bake validates source checksums first. All sounds a player needs ship with the build. The original OGG sources and Python dependencies are unnecessary to play.
