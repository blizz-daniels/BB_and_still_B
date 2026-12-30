import type { HeldKeys } from "../../../engine/input/held-keys";

type Pad = {
  axes: readonly number[];
  buttons: readonly { pressed: boolean }[];
};
export function controller(keys: HeldKeys) {
  const down = new Set<number>();
  return (pad: Pad | undefined, paused: boolean, struggle = false) => {
    const x = pad?.axes[0] ?? 0,
      y = pad?.axes[1] ?? 0,
      turn = pad?.axes[2] ?? 0;
    const pressed = (i: number) => !!pad?.buttons[i]?.pressed;
    const edge = (i: number) => {
      if (!pressed(i)) {
        down.delete(i);
        return false;
      }
      if (down.has(i)) return false;
      down.add(i);
      return true;
    };
    const toggle = edge(9),
      confirm = edge(0),
      back = edge(1);
    const next = edge(13),
      previous = edge(12),
      left = edge(14),
      right = edge(15);
    const hold = (key: string, active: boolean) => {
      const owner = "pad-" + key;
      if (active && !paused && !toggle) keys.press(owner, key);
      else keys.release(owner, true);
    };
    hold("KeyA", x < -0.3);
    hold("KeyD", x > 0.3);
    hold("KeyW", y < -0.3);
    hold("KeyS", y > 0.3);
    hold("ArrowLeft", turn < -0.35);
    hold("ArrowRight", turn > 0.35);
    const square = edge(2);
    hold("Space", !struggle && pressed(1));
    hold("ShiftLeft", !struggle && pressed(2));
    hold("KeyL", !struggle && pressed(4));
    hold("KeyJ", !struggle && pressed(5));
    hold("KeyQ", !struggle && pressed(3));
    return {
      square,
      toggle: toggle || (paused && back),
      confirm,
      jump: !paused && back,
      focus: Number(next) - Number(previous),
      adjust: Number(right) - Number(left),
    };
  };
}
