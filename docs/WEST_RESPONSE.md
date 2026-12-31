# West Island | Pursuit decisions and street impacts

Choose one patch on a clean Kings of Kala checkout with its existing assets.

- From-Pursuit.patch updates the West Island Pursuit checkpoint 00349dc.
- West-Island-Response.patch includes the previous population work from the original 65091db6654384448f8a3b92ea31739d3e364aa3 snapshot (local baseline 4422c74).

Run `git apply --check PATCH`, then `git apply PATCH` using the selected filename. Reverse it on an unchanged tree with `git apply -R PATCH`. No private assets are bundled. Run `npm run dev` and open `/?population=district&inspect=1#play` with a test save. See WEST_PURSUIT.md for the original driver profiles. Ordinary play retains the existing rollout settings.

## Changes

Dispatch varies approach direction, separation, speed and unit order. Each officer keeps a separate sighting. Losing visual contact while driving triggers a search based on the last heading and speed. Either patrol can take the lead as its partner falls behind, stalls or takes damage. Both losing sight can end a pursuit. Officers on foot choose cover and a flank based on their arrival and position. The suspect can change the handoff if it is watched or blocked, or redirect a damaged car toward a refuge. The decision and sighting records survive checkpoints. Older pursuit saves create them on the next step.

The renderer blends crouches, turns and weapon handling, with individual shot effects. Car collisions can produce lateral movement, rebound, visible damage and glazing loss. The street fixture system receives stable car identities, mass and velocity including an incoming speed preserved over a blocked physics step. Existing release thresholds determine which supported fixtures give way. Incidents remain separate from player pursuit and wanted state.

## Verification and limits

The production build completed with the existing chunk-size warning and original KOK motion set. The four focused test suites passed (19 tests). Run `npx vitest run tests/unit/{west-pursuit,west-bystander,street-physics,street-impact}.test.ts` in Bash. Coverage includes switching units, blocked sight and reacquisition, a guarded destination, walkway use, escape, restraint, save continuity and a Rapier lamp impact.

The preview uses controlled scenes on simplified streets. It includes a disabled patrol, a traffic queue, a fixed-heading lamp collision in slow motion, then a separate immobilized suspect. The lamp test feeds a chassis to the real fixture solver and measures damage and speed. It does not simulate secondary contacts between the fallen post and the rendered vehicle. Neither an entire live district playthrough nor a physical Android run was recorded. The original offences and handoffs are character background. Gunfire affects ammunition and pressure, without ballistic injury. Buildings and lightweight traffic do not have complete destruction. Visibility and impacts depend on loaded geometry.
