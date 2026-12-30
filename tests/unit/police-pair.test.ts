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
        let result, maxError = 0, linked = 0;
        for (let i = 0; i < hz * 10 && !result; i++) {
          h.restore();
          const n = ticks.get(h.stage) ?? 0;
          ticks.set(h.stage, n + 1);
          result = h.step(1 / hz, true, { taps: 0, assist: true, held: route === "escape" });
          if (i % Math.max(1, hz / 30) && !result) continue;
          h.draw();
          const cuffs = root.getObjectByName("Patrol cuffs");
          if (cuffs?.visible && cuffs.children.every(child => child.visible)) {
            linked++;
            for (const side of ["R","L"] as const)
              maxError = Math.max(maxError, at("hand" + side).distanceTo(palmPoint(actor.root, side)));
          }
        }
        expect(result).toBe(route === "escape" ? "Escape" : "Busted");
        if (route === "yield") expect([...ticks.keys()]).toEqual(["Surrender", "Cuff"]);
        else expect(Math.abs(ticks.get("Tackle")! / hz - seconds("Down"))).toBeLessThanOrEqual(1 / hz + 1e-6);
        if (route === "escape") {
          expect(Math.abs(ticks.get("Escape")! / hz - seconds("RecoverForward"))).toBeLessThanOrEqual(1 / hz + 1e-6);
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
