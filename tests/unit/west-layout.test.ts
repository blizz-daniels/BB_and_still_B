import { it, expect, vi } from "vitest";
import { Group } from "three";
import { places, local } from "../../src/gameplay/kalos/explore/places";
import { plan, construction } from "../../src/gameplay/kalos/explore/storeys";
import { furnish } from "../../src/gameplay/kalos/explore/furnishing";
import { batch } from "../../src/gameplay/kalos/street";
import {
  coreZ,
  deskZ,
  inset,
  lobbyPath,
  foodHall,
  unitDepth,
} from "../../src/gameplay/kalos/explore/floorPlan";
import {
  kitchen,
  serviceRooms,
  landing,
} from "../../src/gameplay/kalos/explore/architecture";
import { onWest } from "../../src/gameplay/kalos/explore/parcelPlan";

// Sweep a 0.64 m wide path in venue-local coordinates against the generated
// ground fixtures. Dynamic doors are tested open. Physics runs cover movement.
it("connects West entrances to their desks, service doors and vertical circulation", () => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  });
  const errors: string[] = [];
  try {
    for (const p of places) {
      expect(onWest(p)).toBe(true);
      const f = p.l / 2,
        w = p.w / 2,
        g = new Group(),
        b = batch(g),
        boxes: number[][] = [],
        targets: number[][] = [];
      function box(
        x: number,
        y: number,
        z: number,
        a: number,
        h: number,
        d: number,
      ) {
        if (!(a > 0 && h > 0 && d > 0)) errors.push(p.code + " invalid bounds");
        if (y - h / 2 < 1.7 && y + h / 2 > 0.18) boxes.push([x, z, a, d]);
        return undefined;
      }
      const builder = construction(g, b, box, 0);
      builder.door = (x, _y, z) => {
        targets.push([x, z - 0.55]);
      };
      if (inset(p)) landing(p, b, builder, 0);
      if (foodHall(p)) kitchen(p, b, builder);
      else serviceRooms(p, b, builder);
      furnish(g, p, box);
      const floors = plan(p);
      for (const level of floors) {
        for (const q of [
          level.stairs,
          level.lift,
          level.hallway,
          ...level.units.map((u) => u.door),
        ]) {
          if (!q) continue;
          const a = local(p, q);
          if (Math.abs(a.x) >= w || Math.abs(a.z) >= f)
            errors.push(level.id + " exterior");
        }
      }
      if (inset(p) && unitDepth(p) < 4.99) errors.push(p.code + " shallow");
      const scale = 5,
        n = Math.ceil(p.w * scale) + 1,
        m = Math.ceil(p.l * scale) + 1,
        grid = new Uint8Array(n * m);
      for (const [x, z, a, d] of boxes as [number, number, number, number][]) {
        for (
          let j = Math.max(0, Math.ceil((z + f - d / 2 - 0.32) * scale));
          j <= Math.min(m - 1, (z + f + d / 2 + 0.32) * scale);
          j++
        )
          for (
            let i = Math.max(0, Math.ceil((x + w - a / 2 - 0.32) * scale));
            i <= Math.min(n - 1, (x + w + a / 2 + 0.32) * scale);
            i++
          )
            grid[j * n + i] = 1;
      }
      const at = (x: number, z: number) =>
        Math.round((z + f) * scale) * n + Math.round((x + w) * scale);
      const queue = [at(0, f - 1)];
      for (let i = 0; i < queue.length; i++) {
        const k = queue[i]!;
        for (const j of [k - 1, k + 1, k - n, k + n]) {
          if (
            grid[j] !== 0 ||
            j % n < 3 ||
            j % n > n - 4 ||
            j < 3 * n ||
            j >= (m - 3) * n
          )
            continue;
          grid[j] = 2;
          queue.push(j);
        }
      }
      targets.push([0, deskZ(p) + 1.1], [0, -f + 0.81]);
      if (inset(p)) {
        targets.push([0, coreZ(p) - 0.85]);
        for (const [x, z] of lobbyPath(p, (x, z) => [x, z] as const))
          targets.push([x, z]);
      }
      for (const [x, z] of targets as [number, number][]) {
        if (grid[at(x, z)] !== 2)
          errors.push([p.code, p.kind, x, z, grid[at(x, z)]].join(" "));
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
  expect(errors.slice(0, 24), String(errors.length)).toEqual([]);
}, 60000);
