// Development-only, deterministic contact sheet using the actual runtime skins and clips.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const target = process.argv[2] ?? "test-results/cast";
mkdirSync(target, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") console.log(m.text().slice(0, 180));
  });
  const host = process.env.KALA_URL ?? "http://127.0.0.1:5186/";
  await page.route("**/cast-review.html", (r) =>
    r.fulfill({ contentType: "text/html", body: "<style>body{margin:0}</style>" }),
  );
  await page.goto(new URL("cast-review.html", host).href);
  await page.evaluate(async () => {
    const load = (p) => import("/src/gameplay/" + p + ".ts");
    const text = await (await fetch("/src/gameplay/kalagun/cast/model.ts")).text();
    const T = await import(text.match(/from "([^"]*three.js[^"]*)"/)[1]);
    const { createProtagonistModel } = await load("characters/protagonist-model");
    const { protagonistLocomotion, protagonistGestures, handArticulation } = await load("characters/protagonist-hands");
    const { animateProtagonist, sharedLocomotion, gestures } = await load("characters/locomotion");
    const { adapt } = await load("kalagun/cast/performance");
    const { createCitizen } = await load("kalagos/citizen-model");
    const { defs, streetIdentity, road8Driver } = await load("kalagun/people");
    const { createGripSolver } = await load("characters/grips");
    const ids = [
      "Charles",
      "Reggie",
      "Mommy Twins",
      "Sodiq",
      "Bisi",
      ...defs.slice(3).map(([name]) => name),
      road8Driver.name,
    ];
    window.cast = ids;
    window.exportActor = async (i) => {
      const io = await (await fetch("/src/studio/asset-library/model-io.ts")).text();
      const { GLTFExporter } = await import(io.match(/import\("([^"]+GLTFExporter[^"]+)"/)[1]);
      const { GLTFLoader } = await import(io.match(/import\("([^"]+GLTFLoader[^"]+)"/)[1]);
      let root, animations;
      if (i < 2) {
        root = createProtagonistModel(i ? "reggie" : "charles", { outfit: "signature", accessory: true }).root;
        animations = [...Object.values(protagonistLocomotion), ...Object.values(protagonistGestures), handArticulation].map(adapt);
      } else {
        const plan = defs[i - 2];
        const actor = createCitizen(plan ? streetIdentity(plan[0], plan[2], plan[3]) : road8Driver, 0);
        root = actor.root;
        actor.dispose();
        root.children[0].skeleton.pose();
        delete root.userData.motion;
        animations = [...Object.values(sharedLocomotion), ...Object.values(gestures)].map(adapt);
      }
      root.name = ids[i];
      root.updateMatrixWorld(true);
      const bytes = await new GLTFExporter().parseAsync(root, { binary: true, animations });
      const gltf = await new GLTFLoader().parseAsync(bytes, "");
      if (gltf.animations.length !== animations.length) throw Error("Missing clips");
      let bones = 0;
      gltf.scene.traverse((o) => {
        if (o.isBone) bones++;
      });
      if (bones !== (i < 2 ? 52 : 22)) throw Error("Missing joints");
      const mixer = new T.AnimationMixer(gltf.scene);
      for (const clip of gltf.animations) {
        mixer.clipAction(clip).play();
        mixer.update(0.31);
        if (!clip.validate()) throw Error(clip.name);
        const head = gltf.scene.getObjectByName("head").getWorldPosition(new T.Vector3());
        if (!Number.isFinite(head.length()) || head.y < 0.95 || head.y > 1.95) throw Error("Invalid pose " + head.y);
        mixer.stopAllAction();
      }
      const uri = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(new Blob([bytes]));
      });
      return { uri, bones, clips: gltf.animations.length };
    };
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(31, 16 / 9, 0.01, 32);
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(1600, 900);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);
    scene.background = new T.Color(0xe8decb);
    const sun = new T.DirectionalLight(0xffeed9, 2.42);
    sun.position.set(3.5, 6, -4.5);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    sun.shadow.normalBias = 0.007;
    const fill = new T.DirectionalLight(0xffecbc, 2.3);
    fill.position.set(-2, 4, 2);
    scene.add(new T.HemisphereLight(0xfff8ed, 0xe0c7ba, 1.68), sun, fill);
    const floor = new T.Mesh(new T.PlaneGeometry(100, 100), new T.MeshStandardMaterial({ color: 0xdac8a9 }));
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    scene.add(floor);
    const adaptSet = (clips) => Object.fromEntries(Object.entries(clips).map(([name, clip]) => [name, adapt(clip)]));
    const walk = adaptSet(protagonistLocomotion), actions = adaptSet(protagonistGestures);
    const actors = ["charles", "reggie"].map((id, i) => {
      const model = createProtagonistModel(id, { outfit: "signature", accessory: true });
      const hands = createGripSolver(model.rig);
      const animation = animateProtagonist(model.root, i * 1.27, walk, actions);
      animation.reset();
      return {
        root: model.root,
        animate: (dt, speed, mode) => {
          hands.release();
          animation.update(dt, speed, true, mode);
          if (mode === "Carry") hands.apply("parcel");
        },
      };
    });
    for (const [name, , shirt, style] of defs.slice(0, 3))
      actors.push(createCitizen(streetIdentity(name, shirt, style), 0));
    for (const a of actors) scene.add(a.root);
    const parcel = new T.Group();
    parcel.add(
      new T.Mesh(new T.BoxGeometry(0.372, 0.235, 0.26), new T.MeshStandardMaterial({ color: 0xc88a47 })),
      new T.Mesh(new T.BoxGeometry(0.055, 0.24, 0.267), new T.MeshStandardMaterial({ color: 0xeac79a })),
    );
    parcel.position.set(0, 1.135, -0.358);
    actors[0].root.add(parcel);
    let elapsed = 0;
    window.frame = (view, time) => {
      elapsed += time;
      const pair = view === "pair" || view === "dialogue",
        tight = view === "faces",
        npc = view === "counter",
        moving = view === "motion",
        order = view === "order";
      const close = pair || tight || npc || order;
      const chosen = npc ? [2, 3, 4] : order ? [0, 1] : close ? [0, 1] : [0, 1, 2, 3, 4];
      parcel.visible = order;
      actors.forEach((actor, i) => {
        const j = chosen.indexOf(i);
        actor.root.visible = j !== -1;
        if (j === -1) return;
        actor.root.position.set(
          ((chosen.length - 1) * 0.5 - j) * (tight ? 0.61 : npc ? 0.73 : order ? 1.32 : pair ? 0.88 : 0.795),
          0,
          0,
        );
        actor.root.rotation.y = moving
          ? -0.45
          : order
            ? -0.72
            : ((chosen.length - 1) * 0.5 - j) * (pair ? 0.38 : 0.105);
        if (i < 2) {
          const mode = order
            ? i
              ? undefined
              : "Carry"
            : view === "studio" && i === 1
              ? "Fold"
              : view === "dialogue"
                ? i
                  ? "Fold"
                  : "Talk"
                : undefined;
          actor.animate(time, moving ? (i ? 5.3 : 2.7) : order ? 2.7 : 0, mode);
        } else
          actor.animate(
            time,
            moving ? 1.13 : 0,
            npc ? i === 2 || (i === 4 && elapsed % 3 > 1.4) : view === "studio" && i === 2,
          );
      });
      const y = tight ? 1.52 : npc ? 1.36 : pair ? 1.31 : order ? 0.93 : 0.94;
      camera.position.set(
        0,
        tight ? 1.62 : npc ? 1.51 : pair ? 1.49 : 1.16,
        tight ? -1.42 : npc ? -2.42 : pair ? -2.51 : order ? -3.98 : moving ? -4.95 : -4.26,
      );
      camera.lookAt(0, y, 0);
      renderer.render(scene, camera);
    };
  });
  if (process.argv.includes("--export")) {
    const ids = await page.evaluate(() => window.cast);
    mkdirSync(join(target, "models"), { recursive: true });
    for (const [i, name] of ids.entries()) {
      const { uri, bones, clips } = await page.evaluate((i) => window.exportActor(i), i);
      writeFileSync(
        join(target, "models", name.replaceAll(" ", "-") + ".glb"),
        Buffer.from(uri.split(",")[1], "base64"),
      );
      console.log(name, bones, clips);
    }
  }
  for (const name of ["studio", "pair", "faces", "counter", "motion", "dialogue", "order"]) {
    await page.evaluate((view) => window.frame(view, 0.32), name);
    await page.screenshot({ path: join(target, name + ".jpg"), quality: 95 });
  }
  if (process.argv.includes("--film")) {
    let i = 0;
    for (const [view, frames] of [
      ["dialogue", 60],
      ["counter", 60],
      ["order", 48],
      ["motion", 72],
      ["studio", 48],
    ]) {
      await page.evaluate((view) => window.frame(view, 0.26), view);
      for (let n = 0; n < frames; n++) {
        const data = await page.evaluate((view) => {
          window.frame(view, 1 / 24);
          return document.querySelector("canvas").toDataURL("image/jpeg", 0.93);
        }, view);
        writeFileSync(
          join(target, "frame" + String(i++).padStart(3, "0") + ".jpg"),
          Buffer.from(data.split(",")[1], "base64"),
        );
      }
    }
  }
} finally {
  await browser.close();
}
