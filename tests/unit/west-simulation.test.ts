import { expect, it } from "vitest";
import { Vector3 } from "three";
import { FixedStep } from "../../src/engine/core/fixed-step";
import { Fight } from "../../src/gameplay/kalos/explore/combat";

import { trading } from "../../src/gameplay/kalos/explore/economy";
import { traffic } from "../../src/gameplay/kalos/explore/flow";
import { uniformed } from "../../src/gameplay/kalos/explore/custody";

function replay(fps: number, blocked = false, draws = 0) {
  const player = draws && uniformed(1).root;
  const enemy = draws && uniformed(2).root;
  if (enemy) enemy.position.z = -1;
  const events: string[] = [];
  const resident = { id: 1, enabled: true, aboard: -1, x: 0, z: -1, yaw: Math.PI };
  const life = {
    people: [resident], actorFor: () => enemy,
    crowd: { states: new Map(), held: new Set(), adjust() {},
      strike() { events.push("strike"); } },
  } as unknown as ConstructorParameters<typeof Fight>[0];
  const fight = new Fight(life, () => events.push("returned"), () => !blocked,
    () => events.push("report"));
  const runner = new FixedStep();
  let tick = 0;
  // A frame stall must not suppress the jab or duplicate a contact.
  for (let frame = 0; tick < 60; frame++) {
    runner.advance(frame === 2 ? 0.2 : 1 / fps, (dt) => {
      if (tick >= 60) return;
      fight.tick(dt, new Set(tick++ === 0 ? ["KeyJ"] : []),
        new Vector3(), 0, 0, { x: 0, z: 0 });
    });
    if (player) for (let i = 0; i < draws; i++) {
      fight.layer.restore();
      fight.draw(player);
    }
  }
  return events;
}

it.each([30, 60, 120])("resolves one jab without rendering at %i fps", (fps) => {
  expect(replay(fps)).toEqual(["report", "strike"]);
  expect(replay(fps, true)).toEqual([]);
});

it("drawing two poses per frame cannot duplicate an impact", () => {
  expect(replay(60, false, 2)).toEqual(["report", "strike"]);
});

it.each([30, 60, 120])("preserves one fare and one order at %i fps", (fps) => {
  const wallet = trading();
  const bus = traffic().cars.find(c => c.model === 8 && c.dir === -1)!;
  Object.assign(bus, { speed: 0, dwell: 2, stopId: 0 });
  const runner = new FixedStep();
  let tick = 0;
  for (let frame = 0; tick < 60; frame++) {
    runner.advance(frame === 2 ? 0.2 : 1 / fps, () => {
      if (tick === 5 || tick === 6) wallet.board(bus);
      if (tick++ === 34) wallet.order("Plantain", 60);
    });
  }
  expect(wallet.ride).toBe(bus);
  expect(wallet.balance).toBe(840);
  expect(wallet.basket).toEqual(["Plantain"]);
});
