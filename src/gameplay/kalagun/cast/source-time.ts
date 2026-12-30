import { kalaMotion } from "./kalos-rig";

// One simulation second advances one source second. A trim changes the
// entry/exit samples only. Never divide the shot by a gameplay deadline.
export function seconds(name: string) {
  const take = kalaMotion.body.clips[name] ?? kalaMotion.layers.clips[name] ??
    kalaMotion.cabin.clips[name];
  if (!take || !(take.length > 0)) throw Error("Missing source duration " + name);
  return take.length;
}
export function cycle(name: string, elapsed: number) {
  return (elapsed / seconds(name)) % 1;
}
export function once(name: string, elapsed: number, start = 0, end = 1) {
  return Math.min(end, start + Math.max(0, elapsed) / seconds(name));
}
export function interval(name: string, first: number, last: number) {
  const take = kalaMotion.body.clips[name]!;
  if (!(first >= 0 && last > first && last <= take.frames))
    throw Error("Invalid source trim for " + name);
  return (last - first) * take.length / take.frames;
}
