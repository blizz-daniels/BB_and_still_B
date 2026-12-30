import { expect, it } from "vitest";
import { Vector3 as V } from "three";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { type Officer, uniformed } from "../../src/gameplay/kalos/explore/custody";
import { PursuitHold } from "../../src/gameplay/kalos/explore/struggle";
import { palmPoint } from "../../src/gameplay/kalos/explore/weapon-grip";
import { seconds } from "../../src/gameplay/kalagun/cast/source-time";

for (const id of ["charles", "reggie"] as const) {
  for (const route of ["yield", "lose", "escape"]) {
    it(id + " / patrol " + route + " uses a shared clock and releases both rigs", () => {
      const root = createLead(id, defaultWardrobe[id]).root;
      const actor = uniformed(id === "charles" ? 0 : 1);
      const pos = new V(0, .86, .81);
      const officer = {
        pos, actor, yaw: 0,
        motor: { isGrounded: true, prepareStep() {} },
        physics: { probe: { translation: () => new V(0, .86, 0) }, primary: { isGrounded: true } },
      } as unknown as Officer;
      actor.root.position.z = .81;
      const at = (name: string) => root.getObjectByName(name)!.getWorldPosition(new V());
      const wrist = at("handR");
      for (const hz of [30, 60, 120]) {
        const h = new PursuitHold(officer, root, 0, route === "yield" ? 0 : undefined);
        const ticks = new Map<string, number>();
        let result, maxError = 0, linked = 0, landings = 0;
        let lowest = Infinity, officerAtRelease = Infinity;
        const copHead = () => actor.root.getObjectByName("head")!.getWorldPosition(new V()).y;
        for (let i = 0; i < hz * 10 && !result; i++) {
          h.restore();
          const n = ticks.get(h.stage) ?? 0;
          ticks.set(h.stage, n + 1);
          result = h.step(1 / hz, true, { taps: 0, assist: true, held: route === "escape" });
          if (h.touchedDown(1/hz)) landings++;
          if (i % Math.max(1, hz / 30) && !result) continue;
          h.draw();
          if (h.stage === "Escape") {
            lowest = Math.min(lowest, copHead());
            officerAtRelease = copHead();
          }
          const cuffs = root.getObjectByName("Patrol cuffs");
          if (cuffs?.visible && cuffs.children.every(child => child.visible)) {
            linked++;
            for (const side of ["R","L"] as const)
              maxError = Math.max(maxError, at("hand" + side).distanceTo(palmPoint(actor.root, side)));
          }
        }
        expect(landings).toBe(route==="yield" ? 0 : route==="escape" ? 2 : 1);
        expect(result).toBe(route === "escape" ? "Escape" : "Busted");
        if (route === "yield") expect([...ticks.keys()]).toEqual(["Surrender", "Cuff"]);
        else expect(Math.abs(ticks.get("Tackle")! / hz - seconds("Down"))).toBeLessThanOrEqual(1 / hz + 1e-6);
        if (route === "escape") {
          expect(ticks.get("Escape")! / hz).toBeCloseTo(2);
          expect(lowest).toBeLessThan(.25);
          expect(officerAtRelease).toBeLessThan(.85);
          expect(h.launch).toBe(true);
          let steps = 0;
          while (h.follow(1 / hz) && steps++ < 2 * hz) {
            h.restore();
            root.position.z = -4 * steps / hz;
            h.draw();
            expect(root.position.z).toBeCloseTo(-4 * steps / hz);
          }
          expect(steps / hz).toBeGreaterThan(1);
          expect(steps / hz).toBeLessThan(1.4);
          expect(copHead()).toBeGreaterThan(1.2);
          h.restore();
          root.position.z = 0;
          expect(linked).toBe(0);
        } else {
          expect(linked).toBeGreaterThan(4);
          expect(maxError).toBeLessThan(.035);
        }
        h.dispose();
        expect(root.getObjectByName("Patrol cuffs")).toBeUndefined();
        expect(at("handR").distanceTo(wrist)).toBeLessThan(.00001);
        expect(actor.root.position.z).toBe(.81);
        expect(actor.root.rotation.y).toBe(0);
      }
    });
  }
}
