import { defaults, type Preferences } from "./preferences";
import { useState } from "react";
type Field = [keyof Preferences, string, number?, number?];
const sections: Record<string, Field[]> = {
  HUD: [
    ["radar", "Minimap"],
    ["rotate", "Rotate map"],
    ["gps", "GPS guidance"],
    ["location", "Location"],
    ["speed", "Speedometer"],
    ["condition", "Body condition"],
    ["weapon", "Equipment"],
    ["energy", "Weapon charge"],
    ["reticle", "Crosshair"],
    ["wanted", "Police activity"],
    ["alerts", "Notifications"],
    ["hints", "PC prompts"],
    ["scale", "HUD size", 80, 120],
    ["opacity", "Opacity", 35, 100],
    ["mapSize", "Radar size", 80, 120],
  ],
  Camera: [
    ["horizontal", "Horizontal", 30, 200],
    ["vertical", "Vertical", 30, 200],
    ["vehicle", "Driving", 30, 200],
    ["aiming", "Aim", 20, 130],
    ["invert", "Invert vertical"],
    ["shoulder", "Left shoulder"],
    ["gyro", "Gyro sensitivity", 0, 100],
    ["distance", "Follow distance", 60, 155],
    ["fov", "Field of view", 48, 85],
    ["follow", "Chase response", 2, 15],
    ["recenter", "Auto recenter"],
    ["delay", "Delay × 0.1 s", 0, 40],
    ["reverse", "Reverse view"],
  ],
  Controls: [
    ["dead", "Stick dead zone", 0, 38],
    ["floating", "Floating centre"],
    ["autoRun", "Auto sprint"],
    ["sprint", "Sprint threshold", 60, 125],
    ["vibrate", "Haptics"],
    ["assist", "Hold to escape"],
  ],
  Access: [
    ["text", "Text size", 90, 135],
    ["contrast", "High contrast"],
    ["reduced", "Reduce FOV motion"],
  ],
  Audio: [["volume", "Volume", 0, 100]],
  Graphics: [["high", "High detail"]],
};
const commands = {
  KeyW: "Forward",
  KeyS: "Back",
  KeyA: "Left",
  KeyD: "Right",
  KeyF: "Interact",
  KeyJ: "Strike",
  KeyL: "Guard",
  KeyV: "Gear",
  KeyB: "View",
  KeyC: "Crouch",
  Space: "Jump / brake",
  ShiftLeft: "Run / slide",
};
export function Options({
  tab,
  p,
  patch,
  edit,
}: {
  tab: string;
  p: Preferences;
  patch: (s: Partial<Preferences>) => void;
  edit: (d: boolean) => void;
}) {
  const [listen, bind] = useState("");
  const fields = sections[tab] ?? [];
  function select(
    k: "layout" | "steering" | "view" | "preset",
    label: string,
    values: string[],
    names = values,
  ) {
    return (
      <label className="koRow">
        {label}
        <select
          value={p[k]}
          onChange={(e) => {
            const v = e.target.value;
            if (k === "preset") {
              const all = v === "Standard",
                minimal = v === "Minimal",
                cinema = v === "Cinematic";
              patch({
                preset: v,
                location: all,
                radar: all || minimal,
                gps: !cinema,
                weapon: !cinema,
                energy: !cinema,
                speed: all || minimal,
                condition: all,
                wanted: !cinema,
                alerts: !cinema,
                hints: all || minimal,
                reticle: !cinema,
              });
            } else patch({ [k]: k === "view" ? Number(v) : v });
          }}
        >
          {values.map((v, i) => (
            <option key={v} value={v}>
              {names[i]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      {tab === "HUD" &&
        select("preset", "Preset", [
          "Standard",
          "Minimal",
          "Immersive",
          "Cinematic",
        ])}
      {tab === "Camera" &&
        select(
          "view",
          "Chase",
          ["0", "1", "2", "3", "4"],
          ["Close", "Standard", "Distant", "Hood", "Driver"],
        )}
      {tab === "Controls" && (
        <>
          {select(
            "layout",
            "Touch",
            ["auto", "touch", "keyboard"],
            ["Auto", "On", "Off"],
          )}
          {select("steering", "Steering", ["Buttons", "Analog"])}
          <div className="streetActions">
            <button onClick={() => edit(false)}>Edit on foot</button>
            <button onClick={() => edit(true)}>Edit driving</button>
          </div>
        </>
      )}
      {fields.map(([key, label, min, max]) => (
        <label key={key} className="koRow">
          {label}
          {min === undefined ? (
            <input
              type="checkbox"
              checked={!!p[key]}
              onChange={(e) => patch({ [key]: e.target.checked })}
            />
          ) : (
            <>
              <input
                type="range"
                min={min}
                max={max}
                value={Number(p[key])}
                onChange={(e) => patch({ [key]: +e.target.value })}
              />
              <output>{String(p[key])}</output>
            </>
          )}
        </label>
      ))}
      {tab === "Controls" && (
        <>
          <h3>Keyboard · select to rebind</h3>
          {Object.entries(commands).map(([k, name]) => (
            <button
              className="koRow"
              key={k}
              onClick={() => bind(k)}
              onKeyDown={(e) => {
                if (listen !== k) return;
                e.preventDefault();
                e.stopPropagation();
                if (e.code === "Escape") {
                  bind("");
                  return;
                }
                if (
                  !/^(Key[A-Z]|Space|ShiftLeft|Backslash|Numpad\d)$/.test(
                    e.code,
                  ) ||
                  /^Key[MEGHIKNOPQRTUXYZ]$/.test(e.code)
                )
                  return;
                const next = { ...p.bindings },
                  conflict = Object.keys(commands).find(
                    (id) => (next[id] ?? id) === e.code,
                  );
                if (conflict) next[conflict] = next[k] ?? k;
                next[k] = e.code;
                patch({ bindings: next });
                bind("");
              }}
            >
              {name}
              <b>
                {listen === k
                  ? "Press key"
                  : (p.bindings[k] ?? k).replace("Key", "")}
              </b>
            </button>
          ))}
        </>
      )}
      {!!fields.length && (
        <button
          onClick={() =>
            patch({
              ...Object.fromEntries(fields.map(([k]) => [k, defaults[k]])),
              ...(tab === "Controls"
                ? { bindings: {}, layout: "auto", steering: "Buttons" }
                : tab === "HUD"
                  ? { preset: "Standard" }
                  : tab === "Camera"
                    ? { view: 1 }
                    : {}),
            })
          }
        >
          Reset {tab.toLowerCase()}
        </button>
      )}
    </>
  );
}
