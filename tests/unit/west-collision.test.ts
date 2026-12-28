import { elevation, westShore } from "../../src/gameplay/kalos/roads";
import { expect, it } from "vitest";
import { Matrix4, Vector3 } from "three";
import { physicalBox, shoreBarrier, streetBox } from "../../src/gameplay/kalos/collision";

it("keeps authored street collision stable across visual LOD and nonuniform scale", () => {
  const spec = streetBox("wood", 0.34, 7, 0.34);
  const transform = new Matrix4().makeRotationY(0.42).setPosition(44, 3.5, 87);
  const a = physicalBox(transform, spec);
  const b = physicalBox(transform.scale(new Vector3(10, 0.1, 6)), spec);
  expect(a.size.toArray()).toEqual([0.34, 7, 0.34]);
  expect(b.size).toEqual(a.size);
  expect(b.yaw).toBeCloseTo(a.yaw);
  expect(b.centre).toEqual(a.centre);
  expect(() => streetBox("metal", 0, 1, 1)).toThrow();
});

it("overlaps every quay joint and keeps the steel cap above the climb limit", () => {
  expect(westShore.at(-1)).toEqual(westShore[0]);
  for (let i = 1; i < westShore.length; i++) {
    const start = westShore[i-1]!, end = westShore[i]!;
    const {length, height, centreY, grade} = shoreBarrier(start, end);
    const dx = end[0]-start[0], dz = end[1]-start[1];
    expect(length).toBeGreaterThan(Math.hypot(dx,dz));
    expect(centreY-height/2).toBeLessThan(0);
    expect(centreY+height/2).toBeCloseTo(grade+2.7);
    for (let j = 0; j <= 40; j++) {
      const y = elevation(start[0]+dx*j/40, start[1]+dz*j/40);
      expect(centreY+height/2-y).toBeGreaterThan(2.38);
    }
  }
});
