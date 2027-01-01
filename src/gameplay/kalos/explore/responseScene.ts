import { StandoffPose, capturedCover } from "./standoff";
import * as T from "three";
import { dispatch, sceneAt, cases, suspects } from "./bystander";
import { profiles, objective } from "./pursuit";
import { travelSeconds } from "./carTake";
import { passengerCar, rider } from "./boarding";
import { uniformed } from "./custody";
import { handsUp, Restraint } from "./restraint";
import { PoseLayer, reach } from "./pose";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { performResident as perform } from "../../kalagun/cast/performance";
import { look } from "./identity";
import { platform } from "../models/creator";
import type { Place } from "./flow";

function motorcade(who: number) {
  const root = new T.Group();
  const box = new T.BoxGeometry(),
    dark = new T.MeshStandardMaterial({ color: 0x212935 });
  const lamps = [0x328bff, 0xff3232].map(
    (color) => new T.MeshBasicMaterial({ color }),
  );
  const puff = new T.IcosahedronGeometry(1, 1);
  const vehicles = [
    ["#995538", "#467d64", "#b39864", "#762a3f"][who]!,
    "#183854",
    "#183854",
  ].map((paint, i) => {
    const car = passengerCar(2, paint);
    root.add(car.frame);
    const lights: T.Mesh[] = [];
    if (i)
      for (const sign of [-1, 1]) {
        const bulb = new T.Mesh(box, lamps[sign === 1 ? 1 : 0]);
        bulb.position.set(0.26 * sign, platform(2).height + 0.125, 0);
        bulb.scale.set(0.49, 0.105, 0.19);
        car.frame.add(bulb);
        lights.push(bulb);
      }
    const smoke = Array.from({ length: 5 }, () => {
      const m = new T.Mesh(
        puff,
        new T.MeshBasicMaterial({
          color: 0x433e3b,
          transparent: true,
          depthWrite: false,
        }),
      );
      car.frame.add(m);
      return m;
    });
    const fragments = Array.from({ length: 9 }, () => {
      const m = new T.Mesh(box, dark);
      car.frame.add(m);
      return m;
    });
    const panel = car.rig.shell.children.find((m) => m.name === "body") as
      T.Mesh | undefined;
    const base = panel?.geometry.getAttribute("position");
    if (panel) panel.geometry = panel.geometry.clone();
    return { ...car, lights, smoke, fragments, panel, base, dent: 0 };
  });
  const profile = look("WI-ROGUE-" + who, "Driver");
  const civilian = createSkin(neighbourRecipe(profile), suspects[who]!).root;
  const anim = perform(civilian, 0.19);
  anim.reset();
  const flash = new T.MeshBasicMaterial({ color: 0xffdb91 });
  const cast = [{ root: civilian, anim }, uniformed(7), uniformed(8)].map(
    (a) => {
      root.add(a.root);
      const hand = a.root.getObjectByName("handR")!;
      const prop = new T.Mesh(box, dark);
      prop.scale.set(0.055, 0.08, 0.23);
      prop.visible = false;
      const pulse = new T.Mesh(box, flash);
      root.add(prop, pulse);
      return {
        ...a,
        hand,
        pulse,
        cover: new StandoffPose(),
        duck: 0,
        heading: undefined as number | undefined,
        prop,
        driver: rider(a.root),
        layer: new PoseLayer(),
      };
    },
  );
  const cuffs = new Restraint(civilian);

  const vector = (p: { x: number; y: number; z: number }) =>
    new T.Vector3(p.x, p.y, p.z);
  return {
    root,
    who,
    draw(q: ReturnType<typeof sceneAt>, dt: number, elapsed: number) {
      cuffs.hide();

      for (const [i, a] of cast.entries()) {
        const pulse = a.pulse;
        pulse.visible = false;
        const v = vehicles[i]!,
          p = q.cars[i]!,
          pos = q.people[i]!;
        v.frame.position.copy(vector(p));
        v.frame.rotation.y = p.yaw;
        for (const w of v.rig.wheels) {
          w.wheel.rotation.x += (p.speed * dt) / w.radius;
          w.mount.rotation.y = w.end === 1 ? p.turn : 0;
        }
        const { panels, parts } = p.damage;
        if (v.panel && v.base && v.dent !== parts.body) {
          const b = v.panel.geometry.getAttribute("position");
          for (let j = 0; j < b.count; j++) {
            const x = v.base.getX(j),
              z = v.base.getZ(j);
            const crush =
              Math.max(0, Math.abs(z) - 1.33) *
              (z > 0 ? panels.front : panels.rear);
            b.setXYZ(
              j,
              x * (1 - (x > 0 ? panels.left : panels.right) * 0.16),
              v.base.getY(j) + crush * 0.32,
              z - Math.sign(z) * crush * 0.87,
            );
          }
          b.needsUpdate = true;
          v.panel.geometry.computeVertexNormals();
          v.dent = parts.body;
        }
        // Fracture the glazing only on the damaged vehicle. Never modify
        // shared Creator mesh buffers or the neighbouring car's material.
        if (v.panel)
          for (const window of v.panel.children)
            window.visible = parts.glass < 0.52;
        v.rig.body.rotation.z =
          0.034 * Math.sin(19 * p.hit) * p.hit -
          0.036 * p.turn * Math.min(1, p.speed / 14);
        v.rig.body.rotation.x =
          (panels.front - panels.rear) *
          (0.14 * p.hit * Math.sin(14 * p.hit) + 0.022);
        v.smoke.forEach((m, j) => {
          const t = (elapsed * 0.85 + j / 5) % 1;
          m.visible = parts.engine > 0.31 || parts.body > 0.58;
          m.position.set(
            0.25 * Math.sin(j + t),
            0.87 + t * 1.9,
            -1.63 + t * 0.6,
          );
          m.scale.setScalar(0.14 + t * 0.52);
          m.material.opacity = 0.42 * (1 - t);
          m.rotation.z = t + j;
        });
        v.fragments.forEach((m, j) => {
          const t = 0.65 - p.hit;
          m.visible = p.hit > 0 && parts.body > 0.085;
          m.scale.set(j === 0 ? 0.92 : 0.095, 0.055, j === 0 ? 0.13 : 0.18);
          m.position.set(
            Math.cos(j * 5) * t * 5,
            Math.max(0.05, 0.7 + t * (j % 4) - 5 * t * t),
            (panels.front >= panels.rear ? -1 : 1) * (2 + t * (j % 3)),
          );
          m.rotation.set(j + t * 7, j, t * 10);
        });
        v.lights.forEach(
          (l, j) => (l.visible = Math.floor(elapsed * 5 + i) % 2 === j),
        );
        a.layer.restore();
        a.cover.restore();
        a.driver.reset(root);
        a.prop.visible = false;
        if (pos.exit < travelSeconds) {
          a.anim.update(dt, 0, true);
          a.anim.layer(dt, pos.exit < 0 ? "Steer" : undefined);
          a.driver.sit(
            v,
            dt,
            pos.exit < 0 ? undefined : { exit: true, time: pos.exit },
          );
          continue;
        }
        const speed =
          dt > 0
            ? Math.min(
                4,
                Math.hypot(
                  a.root.position.x - pos.x,
                  a.root.position.z - pos.z,
                ) / dt,
              )
            : 0;
        a.root.position.copy(vector(pos));
        const previous = a.heading ?? pos.yaw;
        const turn = Math.atan2(
          Math.sin(pos.yaw - previous),
          Math.cos(pos.yaw - previous),
        );
        a.heading = previous + T.MathUtils.clamp(turn, -dt * 9, dt * 9);
        if (pos.aim >= 0) a.heading = pos.yaw;
        a.root.rotation.set(0, a.heading, 0);
        a.anim.update(dt, speed, true, speed > 0.1 ? "Stroll" : undefined);
        a.anim.layer(dt, undefined);
        const ready =
          ["cover", "peek", "seek cover", "flank"].includes(pos.role) &&
          q.surrender < 0;
        const captured = a.cover.sample(a.root, pos, dt, speed, ready);
        if (!captured) {
          a.duck = T.MathUtils.damp(a.duck, pos.crouch ? 1 : 0, 11, dt);
          if (a.duck > 0.005) {
            a.layer.save(a.root, ["hipL", "hipR", "kneeL", "kneeR", "chest"]);
            for (const side of ["L", "R"]) {
              a.root.getObjectByName("hip" + side)!.rotation.x = 0.96 * a.duck;
              a.root.getObjectByName("knee" + side)!.rotation.x =
                -1.72 * a.duck;
            }
            a.root.getObjectByName("chest")!.rotation.x = -0.29 * a.duck;
            a.root.position.y -= 0.31 * a.duck;
          }
        }
        if (captured) {
          const grip = a.hand.getWorldPosition(new T.Vector3());
          const barrel = a.root
            .getObjectByName("handL")!
            .getWorldPosition(new T.Vector3())
            .sub(grip)
            .normalize();
          if (pos.aim >= 0)
            barrel
              .copy(vector(q.people[pos.aim]!))
              .add(new T.Vector3(0, q.people[pos.aim]!.crouch ? 0.79 : 1.18, 0))
              .sub(grip)
              .normalize();
          a.prop.visible = true;
          a.prop.scale.set(0.06, 0.09, 0.57);
          a.prop.position.copy(grip).addScaledVector(barrel, 0.095);
          a.prop.lookAt(grip.clone().add(barrel));
        }
        if (!captured && ready && pos.aim < 0) {
          a.layer.arms(a.root);
          const forward = new T.Vector3(
            -Math.sin(a.heading),
            0,
            -Math.cos(a.heading),
          );
          const hold = a.root.position
            .clone()
            .addScaledVector(forward, 0.39)
            .add(new T.Vector3(0, 1.07, 0));
          reach(a.root, "R", hold, 1);
          reach(a.root, "L", hold.clone().addScaledVector(forward, 0.08), 0.92);
          a.prop.visible = true;
          a.prop.position
            .copy(a.hand.getWorldPosition(new T.Vector3()))
            .addScaledVector(forward, 0.06);
          a.prop.lookAt(
            hold.addScaledVector(forward, 0.7).add(new T.Vector3(0, -0.43, 0)),
          );
        }
        if (pos.aim >= 0) {
          const target = vector(q.people[pos.aim]!).add(
            new T.Vector3(0, q.people[pos.aim]!.crouch ? 0.79 : 1.18, 0),
          );
          if (!captured) {
            const direction = target
              .clone()
              .sub(a.root.position)
              .setY(0)
              .normalize();
            a.layer.arms(a.root);
            const grip = a.root.position
              .clone()
              .addScaledVector(direction, 0.64 - pos.flash * 0.75)
              .add(new T.Vector3(0, 1.32 + pos.flash * 0.63, 0));
            reach(a.root, "R", grip, 1);
            reach(
              a.root,
              "L",
              grip.clone().addScaledVector(direction, -0.12),
              1,
            );
            a.prop.visible = true;
            a.prop.position
              .copy(a.hand.getWorldPosition(new T.Vector3()))
              .addScaledVector(direction, 0.1);
            a.prop.lookAt(target);
          }
          if (pos.flash > 0) {
            pulse.visible = true;
            pulse.position.copy(a.prop.position).lerp(target, 0.5);
            pulse.lookAt(target);
            pulse.scale.set(0.022, 0.022, a.prop.position.distanceTo(target));
          }
        }
        if (i === 0) {
          if (q.stage === "surrender")
            handsUp(a.root, a.layer, Math.max(0.02, q.age - q.surrender));
          if (q.stage === "detained" || q.stage === "escort")
            cuffs.apply(a.root, a.layer, true, q.age - q.cuff);
        } else if (
          i > 0 &&
          q.stage === "detained" &&
          a.root.position.distanceTo(civilian.position) < 1.4
        ) {
          a.layer.arms(a.root);
          reach(
            a.root,
            "R",
            civilian.localToWorld(new T.Vector3(0, 1, 0.21)),
            0.92,
          );
        }
      }
    },
    dispose() {
      root.removeFromParent();
      cuffs.dispose();
      for (const v of vehicles) v.panel?.geometry.dispose();
      puff.dispose();
      for (const v of vehicles) for (const m of v.smoke) m.material.dispose();
      box.dispose();
      dark.dispose();
      flash.dispose();
      lamps.forEach((m) => m.dispose());
      for (const a of cast) {
        a.anim.dispose();
        a.root.traverse((m) => {
          if (m instanceof T.SkinnedMesh) {
            m.skeleton.dispose();
            m.geometry.dispose();
            m.material.dispose();
          }
        });
      }
    },
  };
}
export function responseScene(scene: T.Object3D, canvas: HTMLCanvasElement) {
  const sim = dispatch();
  let group: ReturnType<typeof motorcade> | undefined;
  function clear() {
    group?.dispose();
    group = undefined;
    delete canvas.dataset.localResponse;
  }
  return {
    sim,
    clear,
    footprints() {
      return sim.state.active ? sceneAt(sim.state.active).bodies : [];
    },
    render(dt: number, eye: Place) {
      const e = sim.state.active;
      if (!e) {
        if (group) clear();
        return;
      }
      const q = sceneAt(e),
        car = [...q.bodies].sort(
          (a, b) =>
            Math.hypot(a.x - eye.x, a.z - eye.z) -
            Math.hypot(b.x - eye.x, b.z - eye.z),
        )[0]!,
        distance = Math.hypot(eye.x - car.x, eye.z - car.z);
      if (distance > 155) {
        if (group) clear();
        return;
      }
      if (group && group.who !== e.who) clear();
      if (!group) {
        if (distance > 145) return;
        group = motorcade(e.who);
        scene.add(group.root);
      }
      group.draw(q, dt, e.elapsed);
      canvas.dataset.localResponse = JSON.stringify({
        subject: suspects[e.who],
        coverAnimation: capturedCover ? "Mixamo" : "procedural",
        case: cases[e.who],
        story: profiles[e.who]!.story,
        goal: objective(q, e.who).goal,
        originalGoal: profiles[e.who]!.goal,
        sightings: q.intent?.reports.map((r) => r.missed),
        roles: q.cars.map((c, i) =>
          q.people[i]!.exit < 0 ? c.role : q.people[i]!.role,
        ),
        impacts: q.impacts,
        shots: q.shots,
        stage: q.stage,
      });
    },
  };
}
