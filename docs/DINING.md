# Phase 7 · Dining on West Island (early pass)

## 30 December 2026 · [West Island routines](ROUTINES.md)

West Island now offers both playable leads with independent saves. The market also has a timed payment and bag exchange.

## Scope and acceptance

This phase builds on the unarmed contact work at 8823a94. A normal food order must lead to a usable chair or standing spot, charge once and consume one item. Test both leads against the same table and compare their palm and mouth positions at contact. The player must recover control after the meal. Keep all existing source times, combat controls, running and restored parkour.

## Player route

Choose Play Kalos, stow weapons with X and approach a food counter. F opens the conversation. Order, close the conversation, walk to the aisle beside the near chair of Table 1 on the left as you enter, then press F or the on-screen action. The prompts change from Table 1 to Eat or Drink when a matching item is in the basket. Finish skips the remainder once the first half second has elapsed.

| Example venue | Order | Action |
| --- | --- | --- |
| Restaurant WI-725-3153 | Jollof and chicken | Take a seat, scoop rice, return the spoon, eat chicken by hand, drink zobo, wipe, rise and step away |
| Buka WI-1642-4111 | Amala and ewedu | Dip and take a bite by hand |
| Grill house WI-977-4118 | Suya | Pick up a piece and eat |
| Bakery WI-1100-4102 | Coconut bread | Lift a piece and eat |
| Cafe WI-803-3106 | Iced zobo | Stand beside the table, lift the cup with the left hand, sip, replace the cup and wipe |

Food uses the existing basket and prices. The restaurant includes zobo in the scene without charging for another order. Starting a meal consumes one matching item. Finishing early or interrupting it does not refund it. There is no new hunger stat, save field, character picker or remote service.

## Motion and scene

The supplement adds DineSeated (K667, 374) and DineStanding (K668, 375). The baker faces the seated take toward the chair. The original 456 and 266 intervals at 30 Hz stay in the table. The controller uses selected sections at one source second per game second, including seated entry from interval 98, seated drinking from 211 and standing drinking from 62. The sitting loop and short side steps support the transfer. The scoop, hand bites, dip, wipe and chair alignment are authored in code. The fitted solve uses the lip seam and forearm length of each lead. There is no separate jaw, finger or food physics simulation.

The restaurant lasts 17.03 s. The hand meals run 8.24 s and the cafe runs 7.29 s. The camera eases to a three-quarter view. The actor moves relative to the table while its collision capsule stays in the aisle. The near chair slides as a visual prop and returns to its normal transform. Its collider stays fixed. The session owns the temporary tableware and restores the pose before disposal. A large time step or seek must leave released props at their rest positions.

## Verification

Install both matching private motion tables first. Run the following commands from the project root.

```sh
npm run typecheck
npm test -- --maxWorkers=3 --testTimeout=30000
node scripts/capture-dining.mjs ../dine4
node scripts/capture-west-action.mjs stride-charles-dining ../dineLive-charles
node scripts/capture-west-action.mjs stride-reggie-dining ../dineLive-reggie
node scripts/check-dining.mjs ../dine4 ../dineLive
```

The last two capture commands need Playwright Chromium. WEST_CHROMIUM can specify the executable. The mounted scene fixture places the player at the counter and then beside the chair. It exercises the live dialogue, wallet, chair, pose, camera and movement. Reggie is substituted only in the test bundle. The test does not walk from the hotel or exercise every venue interior. A separate fixture evaluates the ten lead and meal combinations at 30 Hz. Its contact checks measure grip and food markers, without testing every vertex for intersection.

The silent review reel is an offline render with staged lighting and a common restaurant backdrop. It shows the full Charles restaurant sequence followed by selected actions from both leads. The JPEGs in the private review folders are frames from the game camera with the HUD excluded.
