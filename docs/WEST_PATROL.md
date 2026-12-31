# West Island | Street incidents and seating

Use **one** patch on a clean Kings of Kala checkout with the existing assets installed.

- From-Contact.patch updates the previous West Island Contact checkpoint (c64e7ac).
- West-Island-Patrol.patch includes earlier West Island work from the original 65091db6654384448f8a3b92ea31739d3e364aa3 snapshot (local baseline 4422c74).

Check with `git apply --check PATCH` and then run `git apply PATCH` using the chosen filename. Reverse with `git apply -R PATCH` on an unchanged tree. The archive excludes private assets. Run `npm run dev` and use a separate test save. Open `/?population=district&inspect=1#play` or `/?population=district&start=court&inspect=1#play`. The new dispatch runs in the development district trial. Shared furniture and venue poses also affect normal West Island scenes.

## A chance encounter

Four named drivers rotate without immediate repeats. The initial quiet period is randomly drawn between four and eight minutes, plus an exponential delay averaging another ten and a half minutes. This uses eligible unpaused play time. Dispatch pauses new calls during a wanted pursuit, custody or a wreck. Advancing the district clock does not force incidents. Only one call can be active. Call timing and progress survive a checkpoint.

Calls start beyond 165 metres on eligible stretches of the Grand loop. About 68% of attempts seek a distant stop over 230 metres away. Other attempts seek a stop within 155 metres. Road geometry, traffic and movement determine what anyone sees. Failed searches retry after a random delay. There is no mission prompt or change to player wanted level.

The stolen car and failed stop use different driving speeds and surrender timing. The shop getaway adds a short foot pursuit. The armed case adds a visual exchange between officers and suspect. Patrols close in, take the driver into custody and escort them to the patrol car. The finished scene clears out of view. These are staged responses to implied offences. No shop robbery, civilian damage or jail transport is simulated. An obstruction can delay a visible arrest. Inspect the game canvas dataset.localResponse when nearby.

## Furniture review

Profiles are defined in pose.ts. Values are seat height and anchor-to-front distance in metres. The solver uses each skeleton's hip and leg lengths. Higher seats allow the feet to hang.

| Fixture | Height | Front | Use |
|---|---:|---:|---|
| Dining | .52 | .285 | Forward lean, four reserved lunch seats |
| Desk | .52 | .285 | Work posture |
| Waiting | .52 | .285 | Upright |
| Cinema | .52 | .285 | Reclined |
| Suite | .55 | .30 | Upright |
| Lounge | .585 | .47 | Relaxed |
| Grand Hotel | .595 | .50 | Staggered feet |
| Compact sofa | .51 | .215 | Meal or film |
| Deep sofa | .53 | .425 | Meal or film |
| Bedside | .80 | .245 | Perched |
| Bench | .56 | .26 | Forward lean |
| Pavilion | .52 | .35 | Relaxed |

The suite, bench and pavilion profiles are available for future seat assignments. Existing vehicle seating remains separate. The court spectator tracks play with arms down. No new motion files are required.

## Review scope

The accompanying film uses staged engine shots on a simplified road and court, furnished apartment stills and twelve dimension-matched fixtures. Its edited sequence does not represent encounter frequency. Unit checks cover five body builds, both knees, rotated seats, diner assignments, spectator hands, timing, blocked stops and custody. These checks do not measure every deformed mesh vertex or every placed chair. A crowded live playthrough and physical Android testing remain outstanding.
