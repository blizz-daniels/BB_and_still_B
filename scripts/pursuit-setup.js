// Advance the dispatch clock for a staged mid-chase start. Never change the
// actual level here. Check all intermediate levels in order.
export function observedChase(law, car, goal) {
  const transitions = [law.level];
  for (let i = 0; i < 1200 && law.level < goal; i++) {
    law.tick(
      0.1,
      car.motor.body.translation(),
      car.id,
      11,
      900,
      15,
      false,
      false,
    );
    if (law.level !== transitions.at(-1)) transitions.push(law.level);
  }
  if (
    law.level !== goal ||
    transitions.some((n, i) => i && n !== transitions[i - 1] + 1)
  )
    throw Error("Skipped level " + transitions.join());
  return transitions;
}
