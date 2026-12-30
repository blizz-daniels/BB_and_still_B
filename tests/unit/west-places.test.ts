import { expect, it } from "vitest";
import {
  address,
  atCounter,
  counterZ,
  directory,
  inRoom,
  local,
  places,
  stations,
} from "../../src/gameplay/kalos/explore/places";
import { infillLots } from "../../src/gameplay/kalos/explore/parcelPlan";
import { trading } from "../../src/gameplay/kalos/explore/economy";
import { elevation } from "../../src/gameplay/kalos/roads";
it("keeps the West directory, the three stations and every food counter addressable", () => {
  expect(new Set(directory.map((p) => p.code)).size).toBe(600+infillLots.length);
  expect(stations.map((p) => p.kind).sort()).toEqual([
    "fire",
    "hospital",
    "police",
  ]);
  expect(places.filter((p) => p.category === "Food" && p.sale)).toHaveLength(
    67,
  );
  for (const p of places) {
    const entry = address(p, 0, p.l / 2 + 5.2);
    expect(inRoom(p, entry)).toBe(false);
    expect(local(p, p.door).x).toBeCloseTo(0);
    expect(
      Math.abs(p.floor - elevation(entry.x, entry.z) + 0.15) / 5.2,
    ).toBeLessThan(0.48);
    const desk = address(p, 0, counterZ(p) + 1.1);
    expect(inRoom(p, desk) && atCounter(p, desk)).toBe(true);
    expect(atCounter(p, entry)).toBe(false);
  }
});
it("charges the session wallet once per order and declines overspending", () => {
  const w = trading();
  w.order("Suya", 180);
  w.order("Jollof", 350);
  expect(w.balance).toBe(470);
  expect(w.order("Test", 500)).toContain("Not enough");
  expect(w.basket).toEqual(["Suya", "Jollof"]);
});
