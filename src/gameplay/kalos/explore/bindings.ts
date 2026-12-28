import type { Controls } from "./island";

// A physical key keeps its own owner even if two keys map to one action.
export const bindings = {
  left: "KeyA", right: "KeyD", dodge: "KeyQ", pickup: "KeyE",
  interact: "KeyF", jumpBrake: "Space",
} as const;
const label = (code: string) => code.replace(/^Key/, "");
export const lateralHelp = [bindings.left, bindings.right].map(label).join(" / ");
export const actionHelp = [bindings.dodge, bindings.pickup].map(label);

export function movementCode(code: string) {
  return code === "ArrowUp" ? "KeyW" : code === "ArrowDown" ? "KeyS" : code;
}

export function releaseInput(c: Controls) {
  c.keys.clear();
  c.stick = undefined;
  c.action = c.jump = c.passenger = c.rearPassenger = false;
  c.surrender = c.bond = c.horn = false;
  c.item = undefined;
}
