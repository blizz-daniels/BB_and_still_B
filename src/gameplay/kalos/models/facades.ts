// All dimensions in metres in the lot's local frame. Keep the positive-Z
// entrances, frontages and accessible pavements clear of new props.
type Kit = {
  add: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
  ) => void;
};
type Style =
  | "capital"
  | "owu"
  | "port"
  | "estate"
  | "civic"
  | "glass"
  | "haven";
export function exterior(
  b: Kit,
  w: number,
  d: number,
  h: number,
  k: number,
  style: Style = "capital",
  cx = 0,
  cz = 0,
  front = false,
) {
  const seed = Math.abs(Math.floor(k * 13 + w * 7 + d * 19 + h));
  const local = style === "owu",
    factory = style === "port",
    formal = style === "civic" || style === "glass";
  const frame = local
    ? ["#733d28", "#507566", "#99402a"][seed % 3]!
    : factory
      ? "#394956"
      : formal
        ? "#e6cd91"
        : "#e7dcc7";
  const metal = local ? "#624a38" : "#536364",
    dark = "#233842";
  const add = (
    x: number,
    y: number,
    z: number,
    a: number,
    c: number,
    e: number,
    col: string,
  ) => b.add(cx + x, y, cz + z, a, c, e, col);
  const f = d / 2,
    r = w / 2,
    rows = Math.max(1, Math.round(h / (factory ? 5 : 3.42))),
    rise = h / rows;
  const panes = [
    "#2a4753",
    "#607a81",
    "#32404b",
    "#a9906d",
    "#364957",
    "#4a686f",
  ];
  // Deep sill and reveal, two-tone louvres and a separate shadow below the head.
  for (const wall of front ? [0, 1, 2, 3] : [0, 1, 2]) {
    const side = wall === 1 || wall === 2,
      s = wall === 1 || wall === 3 ? 1 : -1;
    const along = side ? d : w,
      edge = side ? r : f;
    const panel = (
      u: number,
      y: number,
      z: number,
      a: number,
      c: number,
      e: number,
      col: string,
    ) => {
      if (side) add(s * (edge + z), y, u, e, c, a, col);
      else add(u, y, s * (edge + z), a, c, e, col);
    };
    const n = Math.max(
      1,
      Math.min(front ? 4 : 6, Math.floor(along / (factory ? 6 : 4))),
    );
    const pitch = along / n,
      span = pitch * (local ? 0.43 : formal ? 0.72 : 0.59),
      hh = Math.min(2.1, rise * (factory ? 0.25 : 0.46));
    for (let j = 0; j < rows; j++) {
      const y = rise * (j + (factory ? 0.68 : 0.54));
      if (wall === 3 && !j) continue;
      panel(0, y - hh / 2 - 0.06, 0.14, along - 0.24, 0.13, 0.34, frame);
      for (let i = 0; i < n; i++) {
        const u = pitch * (i + 0.5 - n / 2);
        panel(
          u,
          y,
          0.115,
          span,
          hh,
          0.13,
          panes[(seed + wall + 3 * i + 5 * j) % 6]!,
        );
        panel(u, y, 0.196, 0.084, hh, 0.066, frame);
        if (j < 2 && !front) {
          panel(u, y + hh / 2, 0.2, span + 0.27, 0.11, 0.52, frame);
          panel(u, y + hh * 0.24, 0.2, span, 0.06, 0.05, frame);
          if (local || factory)
            for (const t of [-1, 1])
              panel(u + t * span * 0.42, y, 0.22, span * 0.17, hh, 0.11, frame);
        }
      }
    }
  }
  // Rainwater collection and paired exterior sconces.
  for (const s of [-1, 1]) {
    add(s * (r - 0.23), h * 0.5, -f - 0.23, 0.115, h, 0.14, metal);
    add(s * (r - 0.23), 0.21, -f - 0.35, 0.14, 0.15, 0.38, metal);
    add(s * w * 0.38, 2.35, f + 0.24, 0.23, 0.52, 0.17, dark);
    add(s * w * 0.38, 2.36, f + 0.34, 0.155, 0.32, 0.08, "#ffdf99");
  }
  if (front) {
    add(0, 1.25, f + 0.135, 2.46, 2.5, 0.27, dark);
    add(0, 1.2, f + 0.29, 0.09, 2.39, 0.1, frame);
    add(0, 2.64, f + 0.62, 3.71, 0.18, 1.45, frame);
    for (const s of [-1, 1])
      add(s * 0.16, 1.15, f + 0.39, 0.05, 0.51, 0.07, "#c49347");
  }
  if (local) {
    for (let j = 0; j < 5; j++)
      add((j - 2) * 0.43, h - 0.25, -f - 0.09, 0.29, 0.19, 0.15, "#5c3326");
    return;
  }
  if (w < 5 || d < 5) return;
  const side = seed % 2 ? 1 : -1;
  // Wall condenser, slats, and a conduit descending to the meter box.
  const x = side * w * 0.24,
    y = Math.min(h - 0.6, 2.63);
  add(x, y, -f - 0.34, 1.14, 0.64, 0.54, "#dad5c2");
  for (let i = -2; i <= 2; i++)
    add(x, y + i * 0.098, -f - 0.62, 0.86, 0.044, 0.05, metal);
  add(x - 0.64, y * 0.56, -f - 0.11, 0.07, y * 0.9, 0.12, metal);
  add(x - 0.64, 0.74, -f - 0.16, 0.34, 0.52, 0.21, metal);
  if (style === "estate" || style === "glass" || style === "haven" || formal)
    return;
  const z = -d * 0.23;
  add(x, h + 0.32, z, 2.48, 0.62, 2.18, metal);
  if (seed % 3 === 0 || factory) {
    add(x, h + 1, z, 2.22, 1, 1.93, "#a5abaa");
    for (let i = -3; i <= 3; i++)
      add(x, h + 1 + i * 0.109, z + 1, 1.99, 0.061, 0.12, dark);
  } else {
    for (const t of [-1, 1]) {
      add(x + t * 0.56, h + 0.7, z, 1.09, 0.16, 1.91, "#173755");
      for (let i = -2; i <= 2; i++)
        add(
          x + t * 0.56,
          h + 0.795,
          z + i * 0.33,
          1.09,
          0.025,
          0.026,
          "#92b4bc",
        );
    }
  }
}
