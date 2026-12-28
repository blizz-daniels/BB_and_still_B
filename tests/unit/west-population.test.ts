import { it, expect, vi } from "vitest";
import * as T from "three";
import {
  traffic,
  motorRoutes,
  routes,
} from "../../src/gameplay/kalos/explore/flow";
import {
  population,
  advancePeople,
} from "../../src/gameplay/kalos/explore/publicLife";
import {
  places,
  address,
  counterZ,
} from "../../src/gameplay/kalos/explore/places";
import { grandX, grandY, grandZ } from "../../src/gameplay/kalos/explore/grand";
import {
  occupants,
  venueLife,
} from "../../src/gameplay/kalos/explore/venueLife";
import { trading } from "../../src/gameplay/kalos/explore/economy";
it("adds local traffic without duplicate vehicles or extra bus routes", () => {
  const fleet = motorRoutes.flatMap((_, i) => traffic("normal", i).cars);
  expect(new Set(fleet.map((c) => c.id)).size).toBe(fleet.length);
  expect(fleet.filter((c) => c.enabled)).toHaveLength(770);
  expect(
    fleet.filter((c) => c.route >= routes.length).every((c) => c.model !== 8),
  ).toBe(true);
  for (const [i, r] of motorRoutes.entries()) {
    if (i < routes.length) continue;
    const line = traffic("normal", i);
    const car = line.cars.find((c) => c.enabled)!;
    for (let j = 0; j < 50; j++) line.update(0.16, [], car, "normal", false);
    expect(car.travel, r.name).toBeGreaterThan(9);
    expect(r.pose(0)).toEqual(r.pose(r.circuit));
    expect(
      r.road.every(
        (p) =>
          p.x < 1650 &&
          p.z > 3000 &&
          p.z < 5000 &&
          Number.isFinite(p.dx + p.dz),
      ),
    ).toBe(true);
  }
});
it("keeps visitors on foot and makes them pause at storefronts", () => {
  const all = population(),
    visitors = all.filter((p) => p.storefront);
  expect(visitors.length).toBeGreaterThan(400);
  const p = visitors[0]!;
  p.x = p.b.x;
  p.z = p.b.z;
  advancePeople([p], 0.016, p, undefined, [], false, "normal", true);
  expect(p.pause).toBeGreaterThan(4);
  expect(p.pace).toBe(0);
  expect(p.back).toBe(true);
});
it("staffs every address, with usable aisles and lunch and evening seat plans", () => {
  for (const v of places) {
    const plan = occupants(v, 750);
    expect(plan[0]!.job).toMatch(/Reception|Host/);
    expect(plan.some((a) => a.to)).toBe(true);
    expect(
      plan.every(
        (a) =>
          Math.abs(a.x) < v.w / 2 &&
          Math.abs(a.z) < v.l / 2 &&
          (!a.to || Math.abs(a.to.x) > 1),
      ),
    ).toBe(true);
    if (v.category === "Food") {
      const diners = (m: number) =>
        occupants(v, m).filter((a) => a.job === "Diner" && a.seat);
      expect(diners(750)).toHaveLength(6);
      expect(diners(1200)).toHaveLength(6);
      expect(diners(1350)).toHaveLength(2);
    }
  }
});
it("checks in, remembers a guest and supplies a real food pin, then releases the lobby", () => {
  const world = new T.Scene(),
    staff = venueLife(world);
  const p = new T.Vector3(grandX + 9.35, grandY + 1, grandZ + 4.2);
  const pin = vi.fn(),
    order = vi.fn();
  staff.update(0.04, p, undefined, true, 900, true, false);
  expect(staff.count).toBe(8);
  staff.begin();
  staff.choose(0, order, pin);
  expect(staff.dialogue?.text).toContain("601");
  staff.close();
  staff.begin();
  expect(staff.dialogue?.choices[0]).toBe("Find my suite");
  staff.choose(1, order, pin);
  expect(pin.mock.calls[0]![0].category).toBe("Food");
  expect(order).not.toHaveBeenCalled();
  staff.update(0.04, p, undefined, false, 900, true, true);
  expect(staff.count).toBe(0);
  expect(staff.dialogue).toBeUndefined();
  staff.dispose();
  expect(world.children).toHaveLength(0);
});
it("anchors diners to their chairs and keeps questions free until an order is confirmed", () => {
  const world = new T.Scene(),
    staff = venueLife(world),
    v = places.find((p) => p.kind === "Restaurant")!;
  const q = address(v, 0, counterZ(v) + 1.3),
    pos = new T.Vector3(q.x, v.floor + 1, q.z);
  const wallet = trading(),
    balance = wallet.balance,
    order = () => wallet.order(...v.sale!);
  for (let i = 0; i < 6; i++)
    staff.update(0.04, pos, v, true, 900, true, false);
  const seats = occupants(v, 900);
  for (const [i, s] of seats.entries()) {
    if (s.job !== "Diner") continue;
    const hip = world.children[0]!.children[i]!.getObjectByName("hipR")!;
    expect(hip.getWorldPosition(new T.Vector3()).y - v.floor).toBeCloseTo(
      0.623,
      2,
    );
  }
  staff.begin();
  staff.choose(1, order);
  expect(wallet.balance).toBe(balance);
  staff.choose(0, order);
  staff.choose(0, order);
  expect(wallet.balance).toBe(balance - v.sale![1]);
  expect(wallet.basket).toHaveLength(1);
  staff.dispose();
});
