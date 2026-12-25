# 02 · District atlas and route survey

[Handoff index](README.md) · [Code guide](03-engine.md) · [Measured anchors](data/landmarks.csv) · [Named streets](data/roads.csv)

![Three districts on the isometric overview](maps/capital.jpg)

The gold segment runs from Kalos Grand Hotel to the Upper Bank turn, **3,482.975 m**. The mint segment continues through the remaining Old Town approach and University Hill to Senate House, **4,765.614 m**. Colour changes at the turn. District names change further along the road. The overview covers the three surveyed districts, not every planned part of the capital or the full route east to Mega Park.

The maps here are high-resolution review views of the three-district atlas. The gameplay images below come from individual stops in the integrated browser ride, some reached with shortcuts or accelerated playback. They illustrate positions and visual intent. The [measured log](data/landmarks.csv) is the timing reference.

## 1 · West Island

![West Island close-up with waterfront roads and the hotel](maps/west-island.jpg)

Kalos Grand fronts the departure court. The building centre is around **X 928, Z 4088**. The car starts at **X 928.02, Z 4145.80**. Keep this separation. Spawning at the hotel label can place the player in the building. The first camera slides from the side of the car into chase view.

**Read the streets.** Shore Drive follows the edge. Resort Gate and Palm Circus feed the hotel area. Marina Drive and Garden Boulevard meet near the frontage. Harbour Promenade and Yacht Club Lane offer recognisable alternatives. The north and south causeways lead toward the broader plan. They do not certify a working drive into Kalagun.

**First playable candidate.** Begin on the existing Grand Court lane. Investigate the Marina Drive connection behind or beside the starting direction, then Garden Boulevard, Shore Drive and a safe return. Check the actual lane tangents and kerbs before promising a closed loop. A route marker and two overlapping meshes are insufficient evidence of a driveable junction.

![Hotel frontage, starting vehicle and route shortcuts](gameplay/hotel.jpg)

## 2 · Lagoon Bridge and Old Town

![Old Town close-up with the market, quay and rising streets](maps/old-town.jpg)

The bridge rises more than 11 m above the water before descending into Old Town. The campaign and campus rides share the bridge. Protect the transition between the approach, deck and abutments when adding wheel contacts. Water height is not the bridge surface. The two-district guide changes sides around the bridge marker.

**Street character.** Use Quayside, Landing Street, Dock Road, Workshop Way and Foundry Lane to read the older waterfront. Brass Market has tighter frontage and sellers near the pavement. Tailors Lane, Cloth Lane, Netmakers Lane, Dye Lane and Potters Row are natural places to vary use and daily routine. Preserve the quieter back lanes and the climb via terraces. The chauffeur slows near Brass Market. Test the market with a van as well as a compact.

![Old Town after the lagoon crossing](gameplay/old-town.jpg)

**Upper Bank is the fork.** The surveyed centre is near **X 3544, Z 3136**. The visible car follows a smoothed path with a lateral offset. The tour takes the climbing university branch. The story route proceeds through Civic Heights and the Financial District. The driver slows before the tour turn, so the runs reach the same distance at slightly different times.

![Upper Bank approach with mixed traffic](gameplay/upper-bank.jpg)

## 3 · University Hill

![University Hill close-up with winding campus approaches and stadium](maps/university-hill.jpg)

University Road still belongs to the Old Town approach in the route model. The district changes at about **5,283 m** from the hotel. The gate follows at **5,424 m**. The approach passes the arch, student housing, a class crossing and the union area. The stadium opens up the view before the road bends back toward Science Crescent and Senate House. Preserve shuttles, laundry, planting, students and the clock tower as scale cues.

| University Gate | Class change |
| --- | --- |
| ![University gate from the car](gameplay/university-gate.jpg) | ![Students gathering at the crossing](gameplay/class-change.jpg) |
| **Hill Stadium** | **Senate House** |
| ![Stadium from the elevated camera](gameplay/stadium.jpg) | ![End of the tour by the clock tower](gameplay/senate-house.jpg) |

The scheduled stop begins about 8 m before the pedestrian crossing and lasts 10.6 seconds. The crossing image shows the approach. The timing test checks that people crossing the lane do so while the car is stationary. The stadium camera lifts automatically in the default tour view. The pitch centre at **2850, 1510** and the Senate House centre at **3755, 1840** are scenery anchors. Use the drivable poses below for vehicle work.

## Tour timing at 1×

Times below round to the nearest second. The HUD floors elapsed seconds. The simulated arrival at 1,024.683 s therefore appears as 17:04 on the display.

| Car location | Trip metres | Approx. time | X, Z metres | Ground Y |
| --- | ---: | ---: | ---: | ---: |
| Hotel start | 0 | 00:00 | 928, 4146 | 0.6 |
| Western bridge approach | 837 | 02:16 | 1672, 4090 | 0.0 |
| Bridge marker | 1,192 | 02:47 | 2024, 4130 | 11.5 |
| Old Town landing | 1,460 | 03:10 | 2288, 4090 | 0.0 |
| Brass Market | 2,309 | 04:38 | 2983, 3978 | 6.6 |
| Upper Bank turn | 3,483 | 06:38 | 3541, 3137 | 35.3 |
| University Gate | 5,424 | 10:19 | 2450, 2561 | 14.2 |
| Class stop | 6,089 | 12:09 | 2757, 2071 | 51.2 |
| Stadium road | 6,912 | 14:11 | 2850, 1652 | 65.0 |
| Ridge | 7,599 | 15:32 | 3399, 1411 | 85.4 |
| Senate House arrival | 8,249 | 17:05 | 3660, 1842 | 88.0 |

The separate **prologue** reaches Upper Bank at 394.85 s, Civic approach at 428.483 s, Finance approach at 687.45 s and Mega Park at **918.65 s**. Its arrival pose is near **7920, 4002**. The Mega Park building is set back near **7920, 3944**. The measured margin above the owner's dialogue floor is **78.65 s**. Treat this as a budget for future speed changes.

## Pause-map contract

| Desktop or touch | Expected result |
| --- | --- |
| Pause → Map, direct Map, or M | Freeze the journey and open the city atlas using the last rendered vehicle pose. |
| Overview, district tabs, or 0–3 | Reframe the view. Selecting a map district changes the camera only. |
| My car | Recentre at 2.75× on the paused position if one exists. |
| Drag, pinch, wheel, + or − | Pan and zoom. The chart adapts to portrait and wide landscape. |
| R or L | Toggle route or labels. Home resets. Arrows pan. |
| Back, Escape or M in the atlas | Close the map. The paused car must stay at the same distance until Resume. |
| Street guide | Open the original searchable plans for West Island and Old Town. Check Plan, search and car focus separately. |
| Kalagun pause → Kalos Capital map | Open a reference view without a vehicle marker. The local Kalagun planner remains available independently. |

![Integrated atlas locating the paused car near the university](gameplay/car-location.jpg)

[Portrait map reference](maps/portrait.jpg) · [Full-size overview](maps/capital.jpg) · [Regeneration instructions](06-tools.md)

The capital car marker is hidden once the prologue passes the area covered by the atlas. A visit to campus from the older street guide should report University Hill and withhold the off-sheet locator. The integration corrected an earlier false Mega Park label there. When adding free movement, introduce explicit coverage tests for the new actor position.
