# Vehicle motion

## 30 December 2026 · [West Island routines](ROUTINES.md)

Both West Island leads are playable. Hands now track the turning rim. The route danfo uses a curb-side sliding door, a walking approach and a fitted rear seat.

In West Island, one 2.60-second handoff clock controls the hinge, hips, legs, torso, head and arms. The GLBs supply the motion. The car supplies its actual seat, floor, liner, handle, pull and wheel coordinates. The driver side reflects the source into the vehicle frame and swaps left and right bone chains.

| Phase | Driver | Front and rear passenger |
| --- | --- | --- |
| Open outside | 049 CAR_open_LHS | 050 CAR_open_RHS |
| Step across the sill | 032 CAR_getin_LHS | 033 CAR_getin_RHS |
| Pull shut from the seat | 019 CAR_closedoor_LHS | 020 CAR_closedoor_RHS |
| Ride | 061 CAR_sit | 062 CAR_sitp |
| Push out and stand | 036 CAR_getout_LHS | 037 CAR_getout_RHS |
| Close while standing | 021 CAR_close_LHS | 022 CAR_close_RHS |

Driver entry switches at source ticks 38 and 106 and settles at 156. The two sides have different source durations. Each is timed to the same reservation window. Exit adds a short hold before moving and a brief standing settle. The open keke skips the door motions. Crew transport uses the same seat sampler. A driver exchange uses 049, 053 and 039 with contact constraints and keeps one door open until the exchange finishes.

The cabin tests exercise nine door-equipped platforms and the keke. They check seat placement, clearance, reach, rotation restoration and continuity. The touch browser route tests the driver and both passenger positions. Open [the motion guide](KALA_MOTION.md) for the setup and source pin.
