# Brief for the next agent

**26 December 2026 · [West Island transport and street trade](15-west-island.md)** — Explore West Island has four traffic circuits, 19 danfo stops and 12 vendors. White squares on the pause map show bus stops. Red dots show stalls. Test the Grand to Marina leg before changing the survey.

**26 December 2026 · [West Island street life](15-west-island.md)** — Open Explore West Island. Use Map & pause → Street activity. Walk from Kalos Grand to the yellow bus shelter and continue to the stripes. Check both directions at the Court Avenue lights before extending the network.

**26 December 2026 · [West Island lighting and driving](15-west-island.md)** — Switch between Balanced and High from Map & pause. Approach the driver’s door and select Enter for the boarding sequence.

**26 December 2026 · [Kalos Grand interior](15-west-island.md)** — Explore West Island now includes the hotel lobby, lift and four sixth-floor suites. Use Map & pause → Start in 601 to begin inside.

**26 December 2026 · [West Island free roam](15-west-island.md)** — Start here for the current scope. Nine Creator cars, Charles and an independent island map are available. The remaining capital districts retain their guided rides.

**26 December 2026 · [Kalagun streets and terrain](14-kalagun.md)** — The two bypasses and eastern link now close the street network. Use the shared street survey for the expressway arrival, free drive and New Haven maps.

**26 December 2026 · [Kalos to Kalagun](13-expressway.md)** — Choose **Kalagun Expressway** at the hotel to ride from Alero Lake Club through the forest to Charles and Reggie’s gate at 12 Road 8. Use **Jump to expressway** to skip the city approach.

**26 December 2026 · [The Estates](12-estates.md)** — Choose The Estates at the hotel for the 3.85 km drive from Bankers Way to Alero Lake Club. Press 8 on the atlas for the lime route. Keep the Amara gate moving with the chauffeur and the public services outside the gate.

**26 December 2026 · [Emergency services](11-emergency-services.md)** — Choose **Map → Emergency services** to inspect all 28 sites. The gold eye marks Owu Vigilante HQ. New Haven has three staffed buildings and a separate local inset. Keep capital exploration closed.

**26 December 2026 · [Financial District](10-financial-district.md)** — Choose Financial District at the hotel to travel from Civic Heights to Mega Park. Press 7 on the atlas for the rose route. Skyline Flyover carries the car over the avenue it passes under earlier. Continue building the capital before opening exploration in stages.

**26 December 2026 · [Civic Heights](09-civic-heights.md)** — Choose Civic Heights at the hotel for the sixth district, or press 6 on the atlas. Follow the light blue route from Old Town to the Grand Assembly. Continue building the capital before opening exploration in stages. The manual loop in the original notes below remains deferred.

**26 December 2026 · [Owunara](08-village.md)** — The fifth district has a chauffeur preview from Portside and a lilac route on the atlas. Choose Owunara at the hotel or press 5 on the atlas. Keep exploration closed while the capital is under construction.

**26 December 2026 · [Portside update](07-portside.md)** — Continue on `feature/kalos-capital-portside` or a descendant. The owner wants to finish the capital districts before enabling exploration in stages. Portside also has a separate chauffeur drive and street plan. The following three-district notes remain the reference for the original rides.

> Continue Kings of Kala inside **blizz-daniels/BB_and_still_B**. Read the project instructions and the Kalos handoff before editing. Find the branch containing the integrated three-district chauffeur tour and the isometric pause atlas. Confirm the current checkout includes commit `a3aea456fa3aca06ba1cdaf75f21b51c2ed08c25` and inspect later changes. Work from that line of development. Preserve user edits, asset IDs, Kalagun saves, campaign access rules and both automatic rides.
>
> Reproduce the existing ride and map through the main menu. Then verify the existing **Explore West Island** loop at Kalos Grand Hotel. Drive from the forecourt, take a side road, brake, park, get out, walk around the same car, re-enter and return. Keep the player, car, camera, colliders, streaming and map in agreement. Use the existing Rapier and Kalagun systems where appropriate. Do not move the chauffeur along its spline with the arrow keys and call it free driving.
>
> Expand through West Island, Lagoon Bridge, Old Town, Upper Bank and University Hill in tested steps. Preserve the 14-minute minimum for the Mega Park story ride. Show actual gameplay from the build under test, identify scripted movement clearly and distinguish a Vercel preview from production. Keep the design recognisably Nigerian, give each district its own reason to visit and make the roads feel engineered.

## First session

1. Read [AGENTS](../../AGENTS.md), [master](../../MASTER_DEV_PROMPT.txt), [progress](../PROGRESS_TRACKER.md), [decisions](../DECISION_LOG.md), [known issues](../KNOWN_ISSUES.md) and [roadmap](../DEVELOPMENT_ROADMAP.md). Some records predate the integrated capital branch. Reconcile them with the code, tests and the owner's current request.
2. Confirm the ancestry and dependencies using [the checkout instructions](05-validation.md). If the menu only says **West Island**, investigate the branch or a stale deployment before rebuilding anything.
3. Run the [survey](06-tools.md) in read-only mode. Check the two measured travel times. A different result deserves investigation before overwriting the baseline.
4. Launch **Kalos Capital → Ride**. Pause, jump to **Upper Bank**, watch the turn, then **Class change**. Use **Map → My car**. Try **Mega Park prologue**. In separate sessions try **Free Drive** and **New Game** to see where the existing vehicle and on-foot controls actually live.
5. Read [the engineering guide](03-engine.md) and [next milestone](04-next.md). Capture a before image of the forecourt and choose a clear test path on the ground. Keep a rollback point.
6. Report what was tested, what the player controls, what remains scripted, what changed in Git and which deployment was checked. A phone-sized browser emulation is useful evidence but cannot certify performance on a physical phone.

## Fast symptom lookup

| Symptom | First thing to check |
| --- | --- |
| Only the older western district appears | Git ancestry, deployed SHA and the title-screen link, then which atlas was opened |
| No steering in Kalos | The shipping capital mode is a chauffeur ride. Look in the vehicle and Kalagun runtimes for player control. |
| The car marker is missing | Check origin mode, projection bounds and whether the searchable two-district guide was opened from campus. |
| Correct road geometry, player falls through it | Rendered ribbons need matching physical surfaces under the player and the wheels. |
| The wrong route starts | The legacy hash opens the capital tour. Mega Park is a separate menu choice. |
| Public build moves differently from a private review | Check the local motion bake and audio availability. Keep restricted source assets out of the public repository. |

The previous delivery only covered the integrated tour, map and preview. This handoff adds documentation and developer tools. It does not add the proposed free-roam mode.
