export const defaults = {
  shoulder: false,
  gyro: 0,
  horizontal: 100,
  vertical: 100,
  vehicle: 100,
  aiming: 62,
  invert: false,
  distance: 100,
  fov: 57,
  delay: 12,
  follow: 8,
  recenter: true,
  reverse: true,
  view: 1,
  preset: "Standard",
  radar: true,
  gps: true,
  location: true,
  speed: true,
  condition: true,
  weapon: true,
  energy: true,
  alerts: true,
  wanted: true,
  reticle: true,
  hints: true,
  scale: 100,
  opacity: 100,
  mapSize: 100,
  rotate: true,
  contrast: false,
  reduced: false,
  text: 100,
  dead: 12,
  sprint: 94,
  autoRun: true,
  steering: "Buttons",
  floating: false,
  vibrate: false,
  layout: "auto",
  assist: false,
  volume: 72,
  high: false,
  bindings: {} as Record<string, string>,
};
export type Preferences = typeof defaults;
export const slot = "kala.interface.v1";
export function read() {
  const p = {
    ...defaults,
    high:
      typeof window !== "undefined" &&
      innerWidth >= 900 &&
      !matchMedia("(pointer:coarse)").matches,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(slot) ?? "{}");
    for (const k of Object.keys(p) as (keyof Preferences)[]) {
      const v = saved[k];
      if (
        typeof v === typeof p[k] &&
        v !== null &&
        (typeof v !== "number" || Number.isFinite(v))
      )
        Object.assign(p, { [k]: v });
    }
  } catch {
    /* private storage */
  }
  return p;
}
