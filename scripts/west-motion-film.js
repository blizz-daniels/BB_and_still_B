// Film the real on-foot controller at fixed simulation time. Only the review
// camera, labels, starting position and input sequence belong to the fixture.
import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { elevation } from "../src/gameplay/kalos/roads";

window.start = async (mode) => {
  await initializePhysics();
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:960px;height:540px";
  document.body.appendChild(canvas);
  let step,
    time = performance.now();
  window.requestAnimationFrame = (fn) => {
    step = fn;
    return 1;
  };
  const input = {
    keys: new Set(),
    look: 0,
    pitch: 0.12,
    paused: false,
    highGraphics: false,
    density: "normal",
  };
  const stop = play(canvas, input, () => {});
  const tick = (render = false) => {
    window.capture = render;
    step((time += 1000 / 48));
  };
  tick();
  const f = window.refs,
    root = f.root,
    V = T.Vector3;
  const output = document.createElement("canvas");
  output.width = 960;
  output.height = 540;
  const g = output.getContext("2d");
  // One continuous passage, with player camera yaw fixed at zero.
  f.setYaw(0);
  f.leave(new V(912.5, elevation(928, 4088) + 1.03, 4129));
  for (let i = 0; i < 54; i++) tick();
  const path = [
    [
      "Walk toward camera",
      124,
      (a) => (a < 8 ? "Idle" : a < 48 ? "W" : a < 112 ? "S" : "Release"),
    ],
    [
      "Turn left and right",
      108,
      (a) => (a < 36 ? "A" : a < 94 ? "D" : "Release"),
    ],
    [
      "Diagonal turns",
      106,
      (a) => (a < 34 ? "W A" : a < 64 ? "W D" : a < 97 ? "S A" : "Release"),
    ],
    [
      "Sprint and redirect",
      124,
      (a) =>
        a < 29
          ? "Shift W"
          : a < 42
            ? "Shift D"
            : a < 47
              ? "Shift A"
              : a < 84
                ? "Shift S"
                : a < 113
                  ? "S"
                  : "Release",
    ],
  ];
  const trace = [];
  let base = 0;
  window.camera = (cam) => {
    cam.far = 92;
    cam.fov = 43;
    cam.updateProjectionMatrix();
  };
  for (const [name, n, keys] of path) {
    for (let a = 0; a < n; a++) {
      const command = keys(a);
      input.keys.clear();
      for (const k of command.split(" ")) {
        if (k === "Shift") input.keys.add("ShiftLeft");
        else if (k.length === 1) input.keys.add("Key" + k);
      }
      const draw =
        mode === "motion-film" ||
        (mode === "motion-probe" && (a % 16 === 0 || a === 55));
      tick();
      tick(draw);
      const take = root.userData.cadenceTake || root.userData.motion;
      const row = [
        base + a,
        name,
        command,
        take,
        ...root.position.toArray().map((v) => +v.toFixed(4)),
        +root.rotation.y.toFixed(4),
        root.userData.turnStep,
        +root.getObjectByName("pelvis").rotation.y.toFixed(4),
      ];
      trace.push(row);
      if (a % 12 === 0) console.log(JSON.stringify(row));
      if (!draw) continue;
      g.drawImage(canvas, 0, 0, 960, 540);
      g.fillStyle = "#09191ee3";
      g.beginPath();
      g.roundRect(20, 20, 275, 69, 10);
      g.fill();
      g.fillStyle = "#f7c46a";
      g.font = "bold 13px sans-serif";
      g.fillText("KINGS OF KALA    /    WEST ISLAND", 35, 44);
      g.fillStyle = "#fff";
      g.font = "bold 21px sans-serif";
      g.fillText(name, 35, 72);
      g.font = "bold 16px sans-serif";
      const hint = command.replaceAll(" ", "  +  ");
      const wide = g.measureText(hint).width + 32;
      g.fillStyle = "#09191ee3";
      g.beginPath();
      g.roundRect(938 - wide, 480, wide, 38, 10);
      g.fill();
      g.fillStyle = "#fff";
      g.fillText(hint, 954 - wide, 505);
      g.fillStyle = "#f7c46a";
      g.fillRect(0, 536, (960 * (a + 1)) / n, 4);
      await fetch(
        "http://local/" + String(base + a).padStart(4, "0") + ".jpg",
        {
          method: "POST",
          body: await new Promise((resolve) =>
            output.toBlob(resolve, "image/jpeg", 0.96),
          ),
        },
      );
    }
    base += n;
  }
  stop();
  return trace;
};
