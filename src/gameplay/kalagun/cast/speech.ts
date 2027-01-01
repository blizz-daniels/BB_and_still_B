import * as T from "three";

// The Creator packs the lips and mouth seam into the same mesh as the body.
// Keep only a few editable rows, never a second copy of the full skin.
export type MouthPart = { name: string; first: number; count: number };
export const mouths = new WeakMap<T.BufferGeometry, MouthPart[]>();

export function speech(root: T.Group, seed: number) {
  const skin = root.getObjectByName("sway") as T.SkinnedMesh;
  const parts = skin && mouths.get(skin.geometry);
  if (!parts?.length) return;
  const position = skin.geometry.getAttribute("position") as T.BufferAttribute;
  let age = seed * 11.7,
    amount = 0;
  const rows: { index: number; y: number; drop: number }[] = [];
  const width = Math.max(
    ...parts.flatMap((p) =>
      Array.from({ length: p.count }, (_, i) =>
        Math.abs(position.getX(p.first + i)),
      ),
    ),
  );
  for (const { name, first, count } of parts) {
    const mid =
      (Math.min(
        ...Array.from({ length: count }, (_, i) => position.getY(first + i)),
      ) +
        Math.max(
          ...Array.from({ length: count }, (_, i) => position.getY(first + i)),
        )) /
      2;
    for (let i = 0; i < count; i++) {
      // Relief columns run bottom/front, top/front, top/back, bottom/back.
      const index = first + i,
        y = position.getY(index);
      const lower =
        name === "Lower lip" ||
        (name === "Mouth seam" ? i % 4 === 0 || i % 4 === 3 : y < mid);
      if (!lower) continue;
      const taper =
        1 -
        Math.min(1, Math.abs(position.getX(index)) / Math.max(0.001, width)) **
          2;
      rows.push({ index, y, drop: taper * Math.min(0.011, width * 0.24) });
    }
  }
  if (!rows.length) return;
  const start = rows[0]!.index * 3,
    end = rows.at(-1)!.index * 3 + 3;
  function apply(value: number) {
    if (value === amount) return;
    amount = value;
    for (const r of rows) position.setY(r.index, r.y - r.drop * value);
    position.clearUpdateRanges();
    position.addUpdateRange(start, end - start);
    position.needsUpdate = true;
  }
  return {
    reset() {
      age = seed * 11.7;
      apply(0);
    },
    update(dt: number, talking: boolean) {
      if (!talking && !amount) return;
      age += dt;
      // Silent dialogue has no phoneme track. Vary phrase length and leave
      // spaces between syllables, relaxing back to the exact rest mesh.
      const beat = age * 22 + 1.2 * Math.sin(age * 4.8);
      const phrase = T.MathUtils.smoothstep(
        Math.sin(age * 3.8) + 0.38 * Math.cos(age * 7),
        -0.95,
        -0.12,
      );
      const target = talking
        ? phrase *
          (0.5 + 0.5 * Math.sin(beat)) *
          (0.77 + 0.23 * Math.cos(age * 9))
        : 0;
      const next = T.MathUtils.damp(amount, target, 32, dt);
      apply(next < 0.001 ? 0 : next);
    },
  };
}
