# West Island · Breakaway and impact

## 30 December 2026 · [West Island routines](ROUTINES.md)

Both leads are now selectable in West Island. The J combination has new shoulder drive and individually fitted jaw targets. The hitstop and breakaway rules below still apply.

30 December 2026. Local follow-up to police checkpoint 29f0d85. The escape and fight controllers are part of the normal West Island game. The player starts with Charles. The mounted replay also runs Reggie's actual Creator model through the same controllers. The earlier run, restored parkour, attack selection, equipment, dining and save schema remain in place.

## Escape

On level ground let an officer catch the wanted lead. Repeatedly tap J when prompted or use the Hold to escape accessibility setting. The win now initiates a shoulder push and a mirrored side fall. A lateral motor impulse moves the officer away from the lead. The officer uses the last part of Down at crouch height and the matching first pose of RecoverForward. The two actors continue on separate clocks.

The lead regains steering at two seconds of RecoverForward. The last 0.41 seconds of the rising pose blend into current movement. The upright hold at the end of the 3.5 second source is unused. The player takes a 0.54 second running step on release. Directional input steers it, crouch or slow walk overrides it, and holding forward and sprint carries the run onward. The officer finishes recovering roughly 1.22 seconds after steering returns. Active movement can interrupt the presentation layer. The tackle miss, failed contest, surrender and booking paths keep their existing rules.

In the previous exported police video the lead was absent in both lunge shots, including source frames 25 and 26. That export contained older footage before the handoff. The updated camera clearance rule covers the approach too. The capsule of a pursuing foot officer can no longer retract the camera inside either lead. Scenery and vehicle tests remain enabled. The review takes keep the same camera for the entire encounter, including the release.

## Punch feedback

| Contact | Hitstop | Effect |
| --- | ---: | --- |
| Blocked punch | 17 ms | Damped fabric impact |
| Jab | 33 ms | Short crack |
| Cross | 43 ms | Stronger body thump |
| Hook, counter, rush or heavy punch | 58 ms | Deeper transient with longer decay |
| Miss or evade | 0 ms | No punch impact cue |

The confirmed hit owns one sound and one impulse. The attacking motion advances at 13% speed for the listed interval and then returns to source speed. A partial last step consumes only the remaining interval. An outgoing punch delays the crowd impulse long enough to show the fist in contact. Rival footwork and the reaction clock share the contact beat. The scene clock, camera, input collection, other pedestrians and vehicle simulation keep running. A held guard takes effect on the first available tick. A sprint can disengage once the punch has blended back to guard. The control changes preserve early combo inputs.

The five short effects are generated locally at 24 kHz, including a separate ground impact for the tackle and officer fall. Web Audio caches the buffers per session and routes them through the existing effects gain and limiter. The sounds are independent of the generic foot-landing cooldown.

## Review and reproduction

Run from the game checkout with its private motion tables installed. Use the local Playwright Chromium build. The fixture positions the patrol and the opponent. No replay controls are installed in the player menu.

```sh
npm run check
npm run test:e2e -- --workers=1 tests/browser/west-combat.spec.ts
node scripts/check-impact-sound.mjs
for lead in charles reggie
do
  node scripts/capture-west-action.mjs stride-$lead-police-escape-release ../p-$lead-escape-release
  node scripts/capture-west-action.mjs stride-$lead-impact-film ../i-$lead-film
done
node scripts/check-impact.mjs ../p-*-escape-release/trace.json ../i-*-film/trace.json
```

The review uses 30 fps for pursuit and 60 fps for the boxing section at normal speed. Background geometry is cached for the locked cameras. Live actors, controls, collisions, posing and contacts come from the game. The film replays the recorded foreground sound events with the same PCM effects and footfall bank. It omits the ambient street mix, dialogue, music and standard HUD. Tests cover the open parking area, default wardrobes and a stationary opponent at close range. Tight corners, uneven ground, every outfit, physical phone audio and a low-memory Windows machine require separate checks.
