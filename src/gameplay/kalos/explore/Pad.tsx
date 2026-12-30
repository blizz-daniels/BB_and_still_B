import { useRef, useState, type PointerEvent } from "react";
import type { Controls, Display } from "./island";
import type { HeldKeys } from "../../../engine/input/held-keys";
import { driveButton } from "../../vehicles/drive-buttons";
import type { Preferences } from "./preferences";

const paths: Record<string, string> = {
  Hit: "M5 19v-3L2 11V7h3V4h4V3h4v1h4v3h4v7l-4 4v3H5zM5 7v4m4-7v6m4-6v6m4-3v5h-6l3 3",
  Jump: "M4 11l8-8 8 8M12 3v16M5 21h14",
  Guard: "M12 2L3 6v5q1 7 9 11 8-4 9-11V6Z",
  Gear: "M3 6h18v4l-9 2-3 7H4l2-8H3ZM14 12v3H9",
  Aim: "M12 4a8 8 0 1 0 .01 0M12 1v6m0 10v6M1 12h6m10 0h6",
  Left: "M16 4l-8 8 8 8",
  Right: "M8 4l8 8-8 8",
  Gas: "M5 14l7-7 7 7M5 20l7-7 7 7",
  Reverse: "M5 7l7 7 7-7M5 19h14",
  Brake: "M8 5v14M16 5v14",
  View: "M2 7h5l2-3h6l2 3h5v13H2ZM12 10a3.5 3.5 0 1 0 .01 0",
  More: "M4 12h2m5 0h2m5 0h2",
  Action: "M4 12h15m-6-6 6 6-6 6M4 5v14",
  Rear: "M2 6h20l-2 10H4ZM12 16v5",
  Slide: "M3 18l6-6-3-3 8-6m-3 18 7-7-3-3 6-5",
  Run: "M3 6l6 6-6 6m9-12 6 6-6 6",
  Heavy: "M14 2L4 14h7l-1 8 10-13h-7z",
};
type Item = [string, string, number, number, number];
const foot: Item[] = [
  ["Stick", "", 14, 73, 114],
  ["Hit", "KeyJ", 91, 79, 74],
  ["Guard", "KeyL", 82, 87, 54],
  ["Jump", "Space", 91, 59, 56],
  ["Gear", "KeyV", 74, 82, 52],
  ["Heavy", "KeyK", 82, 69, 52],
  ["More", "", 74, 64, 48],
  ["Run", "ShiftLeft", 14, 45, 48],
  ["Action", "", 82, 50, 56],
];
const car: Item[] = [
  ["Left", "KeyA", 9, 80, 66],
  ["Right", "KeyD", 20, 80, 66],
  ["Gas", "KeyW", 92, 77, 76],
  ["Brake", "Space", 81, 82, 64],
  ["Slide", "ShiftLeft", 81, 62, 54],
  ["Reverse", "KeyS", 71, 82, 54],
  ["View", "", 15, 52, 48],
  ["Rear", "Backquote", 24, 52, 48],
  ["Action", "", 71, 61, 52],
];
type Place = {
  x: number;
  y: number;
  size: number;
  alpha: number;
  hidden?: boolean;
};
type Layout = Record<string, Place>;
function preset(items: Item[], name: string) {
  const map: Layout = {};
  for (const [id, , x, y, size] of items) {
    const claw = ["Three-finger", "Four-finger"].includes(name);
    map[id] = {
      x:
        name === "Left-handed"
          ? 100 - x
          : claw && ["Hit", "Gas"].includes(id)
            ? 7
            : name === "Four-finger" && ["Guard", "Brake"].includes(id)
              ? 18
              : x,
      y:
        claw &&
        (["Hit", "Gas"].includes(id) ||
          (name === "Four-finger" && ["Guard", "Brake"].includes(id)))
          ? 29
          : name === "Two-thumb"
            ? y + 2
            : y,
      size: name === "Compact" ? Math.max(48, Math.round(size * 0.84)) : size,
      alpha: 88,
    };
  }
  return map;
}
export function Pad({
  drive,
  c,
  p,
  d,
  act,
  view,
  close,
}: {
  drive: boolean;
  c: Controls;
  p: Preferences;
  d: Display;
  act: () => void;
  view: () => void;
  close?: () => void;
}) {
  const key = "kala.pad.v1." + (drive ? "drive" : "walk"),
    items = drive ? car : foot;
  const [map, set] = useState<Layout>(() => {
    const base = preset(items, "Standard");
    try {
      return { ...base, ...JSON.parse(localStorage.getItem(key) || "{}") };
    } catch {
      return base;
    }
  });
  const [selected, choose] = useState(items[0]![0]),
    [more, expand] = useState(false),
    [msg, warn] = useState("");
  const [origin, move] = useState<{ x: number; y: number }>();
  const held = useRef<number | null>(null);
  const keys = c.keys as HeldKeys;
  function change(id: string, v: Partial<Place>) {
    set((old) => ({ ...old, [id]: { ...old[id]!, ...v } }));
  }
  function joystick(e: PointerEvent<HTMLButtonElement>) {
    if (held.current !== e.pointerId) return;
    const el = e.currentTarget,
      r = el.getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / (r.width * 0.39),
      y = (r.top + r.height / 2 - e.clientY) / (r.height * 0.39);
    const len = Math.hypot(x, y),
      dead = p.dead / 100,
      a =
        Math.min(1, Math.max(0, (len - dead) / (1 - dead))) /
        Math.max(0.001, len);
    c.stick = { right: x * a, forward: y * a };
    if (p.autoRun && len > p.sprint / 100) keys.press("auto", "ShiftLeft");
    else keys.release("auto", true);
    el.style.setProperty("--x", x * a * 33 + "%");
    el.style.setProperty("--y", -y * a * 33 + "%");
  }
  function stop(e: PointerEvent<HTMLButtonElement>) {
    if (held.current !== e.pointerId) return;
    held.current = null;
    move(undefined);
    c.stick = undefined;
    keys.release("auto", true);
    c.steer = 0;
    e.currentTarget.style.removeProperty("--x");
    e.currentTarget.style.removeProperty("--y");
  }
  const active = map[selected]!;
  return (
    <div className={"koPad" + (close ? " editing" : "")}>
      {close && (
        <div className="koEdit">
          <strong>{drive ? "Driving" : "On foot"}</strong>
          <select
            aria-label="Layout preset"
            value=""
            onChange={(e) => set(preset(items, e.target.value))}
          >
            <option disabled value="">
              Presets
            </option>
            {[
              "Standard",
              "Compact",
              "Two-thumb",
              "Three-finger",
              "Four-finger",
              "Left-handed",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select value={selected} onChange={(e) => choose(e.target.value)}>
            {items.map(([id]) => (
              <option key={id}>{id}</option>
            ))}
          </select>
          {(["size", "alpha"] as const).map((k) => (
            <label key={k}>
              {k === "alpha" ? "Opacity" : "Size"}
              <input
                type="range"
                min={k === "alpha" ? 25 : 48}
                max={k === "alpha" ? 100 : selected === "Stick" ? 160 : 96}
                value={active[k]}
                onChange={(e) => change(selected, { [k]: +e.target.value })}
              />
            </label>
          ))}
          {["More", "Heavy", "Run", "Rear", "Slide"].includes(selected) && (
            <button
              onClick={() => change(selected, { hidden: !active.hidden })}
            >
              {active.hidden ? "Show" : "Hide"}
            </button>
          )}
          <button onClick={close}>Cancel</button>
          <button
            className="getIn"
            onClick={(event) => {
              const buttons = Array.from(
                event.currentTarget
                  .closest(".koPad")!
                  .querySelectorAll<HTMLElement>(".koKey"),
              ).filter((el) => !map[el.dataset.id!]?.hidden);
              const boxes = buttons.map((el) => el.getBoundingClientRect());
              for (const [i, a] of boxes.entries())
                for (const b of boxes.slice(i + 1)) {
                  if (
                    Math.hypot(
                      a.left + a.width / 2 - b.left - b.width / 2,
                      a.top + a.height / 2 - b.top - b.height / 2,
                    ) <
                    Math.max(a.width, b.width) * 0.5
                  ) {
                    warn("Move overlapping controls apart");
                    return;
                  }
                }
              try {
                localStorage.setItem(key, JSON.stringify(map));
                close();
              } catch {
                warn("Storage unavailable");
              }
            }}
          >
            Save
          </button>
          {msg}
        </div>
      )}
      {items.map(([id, code]) => {
        const { x, y, size, alpha, hidden } = map[id]!;
        if (
          !close &&
          (hidden || (drive && p.steering !== "Buttons" && id === "Right"))
        )
          return null;
        const analog = drive && id === "Left" && p.steering !== "Buttons";
        const stick = id === "Stick",
          action = id === "Action";
        const label = action
          ? d.action
          : id === "Hit" && d.ranged
            ? "Fire"
            : id === "Guard" && d.ranged
              ? "Aim"
              : id === "Heavy" && d.ranged
                ? "Charge"
                : analog
                  ? "Steer"
                  : id;
        const binding =
          label === "Aim" ? "KeyZ" : label === "Charge" ? "KeyN" : code;
        const width = analog ? 120 : size;
        const handlers = close
          ? {
              onPointerDown(e: PointerEvent<HTMLButtonElement>) {
                choose(id);
                e.currentTarget.setPointerCapture(e.pointerId);
              },
              onPointerMove(e: PointerEvent<HTMLButtonElement>) {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const r =
                  e.currentTarget.parentElement!.getBoundingClientRect();
                change(id, {
                  x: (100 * (e.clientX - r.left)) / r.width,
                  y: Math.max(
                    (100 * (78 + width / 2)) / r.height,
                    (100 * (e.clientY - r.top)) / r.height,
                  ),
                });
              },
            }
          : stick || analog
            ? {
                onPointerDown(e: PointerEvent<HTMLButtonElement>) {
                  held.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  if (!analog) joystick(e);
                },
                onPointerMove(e: PointerEvent<HTMLButtonElement>) {
                  if (!analog) return joystick(e);
                  if (held.current === e.pointerId)
                    c.steer = Math.min(
                      1,
                      Math.max(
                        -1,
                        (e.clientX -
                          e.currentTarget.getBoundingClientRect().left -
                          60) /
                          50,
                      ),
                    );
                },
                onLostPointerCapture: stop,
                onPointerCancel: stop,
              }
            : binding
              ? driveButton(keys, binding, () => {
                  if (code === "Space" && !drive) c.jump = true;
                })
              : {
                  onClick: action
                    ? act
                    : id === "View"
                      ? view
                      : () => expand(!more),
                };
        return (
          <button
            key={id}
            {...handlers}
            className={
              "koKey " + id + (close && id === selected ? " chosen" : "")
            }
            data-id={id}
            aria-label={stick ? "Movement joystick" : label}
            style={{
              left:
                stick && origin
                  ? origin.x
                  : "clamp(" +
                    width / 2 +
                    "px," +
                    x +
                    "%,100% - " +
                    width / 2 +
                    "px)",
              top:
                stick && origin
                  ? origin.y
                  : "clamp(" +
                    width / 2 +
                    "px," +
                    y +
                    "%,100% - " +
                    width / 2 +
                    "px)",
              width,
              height: analog ? 56 : width,
              opacity: hidden ? 0.25 : alpha / 100,
            }}
            onPointerDownCapture={(e) => {
              if (p.vibrate && !close) navigator.vibrate?.(10);
              if (stick && p.floating && !close) {
                const r =
                  e.currentTarget.parentElement!.getBoundingClientRect();
                move({ x: e.clientX - r.left, y: e.clientY - r.top });
              }
            }}
          >
            {stick ? (
              <i />
            ) : (
              <>
                <svg viewBox="0 0 24 24">
                  <path d={paths[label] ?? paths[id]} />
                </svg>
                {label}
              </>
            )}
          </button>
        );
      })}
      {more && !close && (
        <div className="koExtra">
          {Object.entries({
            KeyC: "Low",
            KeyQ: "Dodge",
            KeyU: "Kick",
            KeyH: "Grab",
            KeyI: "Push",
            KeyN: "Phone / charge",
            KeyX: "Stow",
          }).map(([key, label]) => (
            <button key={key} {...driveButton(keys, key)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
