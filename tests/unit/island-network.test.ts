import { it, expect } from "vitest";
import {
  merges,
  traffic,
  routes,
  stops,
  nextStop,
  giveWay,
} from "../../src/gameplay/kalos/explore/flow";
import {
  population,
  advancePeople,
  greet,
} from "../../src/gameplay/kalos/explore/publicLife";
import { markets, trading } from "../../src/gameplay/kalos/explore/economy";
import { lots } from "../../src/gameplay/kalos/blocks";
const dt = 1 / 60,
  focus = { x: 928, z: 4120 };
it("places every boarding point and vendor outside the island's building envelopes", () => {
  for (const m of [...markets, ...stops]) {
    let edge = Infinity;
    for (const a of lots) {
      const x = m.x - a.x,
        z = m.z - a.z;
      const d = Math.max(
        Math.abs(x * Math.cos(a.r) - z * Math.sin(a.r)) - a.w / 2,
        Math.abs(z * Math.cos(a.r) + x * Math.sin(a.r)) - a.l / 2,
      );
      edge = Math.min(edge, d);
    }
    expect(edge, m.name).toBeGreaterThan(2);
  }
});
it("provides a return trip on each line without crossing a closed causeway", () => {
  expect(routes).toHaveLength(4);
  for (const [i, r] of routes.entries()) {
    const homes = stops.filter((b) => b.route === i);
    let bay = homes[0]!;
    const seen = new Set<number>();
    for (let j = 0; j < homes.length; j++) {
      seen.add(bay.id);
      bay = nextStop(i, bay.s);
    }
    expect(seen.size).toBe(homes.length);
    expect(bay).toBe(homes[0]);
    expect(r.pose(0)).toEqual(r.pose(r.circuit));
    expect(r.road.every((p) => p.z > 3000 && p.z < 5000 && p.x < 1650)).toBe(
      true,
    );
  }
});
it("takes the fare once, queues a request on boarding, and waits for an open pavement", () => {
  const line = traffic(),
    bus = line.cars[97]!,
    wallet = trading();
  expect(wallet.board(bus)).toBe(false);
  for (let i = 0; i < 360 && !wallet.ride; i++) {
    line.update(dt, [], focus, "normal", false);
    wallet.board(bus);
  }
  expect(wallet.ride).toBe(bus);
  expect(wallet.board(bus)).toBe(false);
  expect(wallet.balance).toBe(900);
  expect(wallet.request()?.name).toBe("Marina");
  expect(wallet.alight(true)).toBe(false);
  for (let i = 0; i < 3600 && !(bus.dwell > 0 && bus.stopId === 1); i++)
    line.update(dt, [], focus, "normal", false);
  expect(wallet.alight(false)).toBe(false);
  expect(wallet.alight(true)).toBe(true);
  expect(wallet.ride).toBeUndefined();
  expect(wallet.balance).toBe(900);
}, 15000);
it("gives a committed turn room to clear both neighbouring routes", () => {
  for (const pair of merges) {
    const lines = routes.map((_, i) => traffic("busy", i));
    const a = pair[0]!,
      b = pair[1]!;
    const main = lines[a.index]!.cars[0]!,
      club = lines[b.index]!.cars[0]!;
    main.s = a.s - 23;
    club.s = b.s - 19;
    expect(giveWay(lines)[b.index]).toContain(b.s);
    club.s = b.s - 3;
    expect(giveWay(lines)[a.index]).toContain(a.s);
  }
});
it("keeps the four routes alive off camera and remembers a conversation and repeat purchases", () => {
  const all = population();
  expect(all.length).toBeGreaterThan(400);
  const person = all[1]!;
  expect(greet(person)).not.toContain("Back again");
  expect(greet(person)).toContain("Back again");
  const walker = all.find((p) => p.street === "Shore Drive")!;
  const start = walker.x + walker.z;
  for (let i = 0; i < 60; i++)
    advancePeople(all, dt, focus, undefined, [], false, "busy", !i);
  expect(walker.x + walker.z).not.toBe(start);
  const wallet = trading();
  const stand = markets[1]!;
  expect(wallet.buy(stand)).toContain("plantain");
  expect(wallet.buy(stand)).toContain("again");
  for (let i = 0; i < 20; i++) wallet.buy(stand);
  expect(wallet.basket.length).toBe(16);
  expect(wallet.balance).toBe(40);
  expect(wallet.buy(stand)).toContain("Not enough");
});

it("moves a blocked drop-off to the next open pavement without another fare", () => {
  const line = traffic(), bus = line.cars[97]!, wallet = trading();
  const advance = () => line.update(dt, [], focus, "normal", false);
  for (let i = 0; i < 360 && !wallet.ride; i++) {
    advance();
    wallet.board(bus);
  }
  expect(wallet.request()?.name).toBe("Marina");
  let missed = 0;
  for (let i = 0; i < 9000 && wallet.ride; i++) {
    advance();
    if (wallet.missedStop()) {
      expect(wallet.requested?.name).toBe("Yacht Club");
      missed++;
    }
    if (bus.dwell > 0) wallet.alight(stops[bus.stopId]?.name === "Yacht Club");
  }
  expect(missed).toBe(1);
  expect(wallet.ride).toBeUndefined();
  expect(wallet.balance).toBe(900);
});
