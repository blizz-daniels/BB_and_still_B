import { blocksRoad } from "../blocks";
import * as T from "three";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { Balance, hitReaction } from "../../physics/balance";
import {
  Contacts,
  bump,
  sweep,
  vec,
  type Chassis,
  type Strike,
  type Planar,
} from "../../physics/impact";
import type { Resident } from "./publicLife";
import { elevation } from "../roads";
import type { perform } from "../../kalagun/cast/performance";
type Actor = {
  lastX: number;
  lastZ: number;
  root: T.Group;
  anim: ReturnType<typeof perform>;
};
export type Walker = {
  p: T.Vector3;
  v: Planar;
  hit: (s: Strike) => void;
  down: boolean;
};
type Drift = { v: T.Vector3; lock: number; fall?: Balance };
const distance = (a: Planar, b: Planar) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
export function crowdPhysics(physics: PhysicsWorld, cast: Map<number, Actor>) {
  const blows = new Map<number, { strike: Strike; delay: number }>();
  const contacts = new Contacts(),
    states = new Map<number, Drift>(),
    held = new Set<number>();
  function move(p: Resident, v: T.Vector3, dt: number, impulse = false) {
    const d = v.length() * dt;
    if (d < 0.0001) return;
    const origin = new T.Vector3(p.x, elevation(p.x, p.z) + 0.74, p.z);
    const dir = v.clone().normalize();
    const hit = physics.firstFixedHit(origin, dir, d + 0.26);
    const step = hit === undefined ? d : Math.max(0, hit - 0.26);
    // Yield on the path. Physical impacts can still push someone over a kerb.
    if (!impulse && !p.walking && !blocksRoad(p.x,p.z,.32) &&
        blocksRoad(p.x+dir.x*step,p.z+dir.z*step,.32)) return;
    p.x += dir.x * step;
    p.z += dir.z * step;
  }
  return {
    held,
    adjust: move,
    strike(id: number, strike: Strike, delay = 0) {
      blows.set(id, { strike, delay });
    },
    states,
    reset() {
      for (const s of states.values()) s.fall?.reset();
      states.clear();
      blows.clear();
      held.clear();
      contacts.clear();
    },
    step(
      dt: number,
      people: Resident[],
      focus: Planar,
      cars: Chassis[],
      lead?: Walker,
      items: Planar[] = [],
    ) {
      contacts.advance(dt);
      const local = people.filter(
        (p) =>
          p.enabled &&
          p.aboard < 0 &&
          (distance(focus, p) < 24 || held.has(p.id)),
      );
      const actors = local.map((p) => {
        let state = states.get(p.id);
        if (!state) {
          state = { v: new T.Vector3(), lock: 0 };
          states.set(p.id, state);
        }
        const speed = state.lock ? 0 : p.pace;
        const v = new T.Vector3(
          -Math.sin(p.yaw) * speed,
          0,
          -Math.cos(p.yaw) * speed,
        ).add(state.v);
        const actor = cast.get(p.id);
        function hit(h: Strike) {
          const a = actor;
          if (
            h.strength >= 3.55 &&
            a
          ) {
            const balance = (state!.fall ??= new Balance(physics, a.root));
            if (!balance.active) {
              a.root.position.set(
                p.x,
                Math.abs(a.root.position.y - elevation(p.x, p.z)) < 0.5
                  ? a.root.position.y
                  : elevation(p.x, p.z),
                p.z,
              );
            }
            balance.hit(h, v);
            state!.v.setScalar(0);
            p.talk = 0;
            p.alarm = 1.4;
            held.add(p.id);
          } else if (!state!.fall?.active) {
            state!.v.addScaledVector(vec(h), Math.min(4, h.strength));
            if (h.strength > 0.45) {
              state!.lock = Math.min(0.72, h.strength * 0.18);
              a?.anim.react(hitReaction(h,p.yaw));
              p.alarm = 0.8;
            }
          }
        }
        // Contact is confirmed once. Let the fist compress into the target
        // before applying its impulse, even for a full knockdown.
        const blow = blows.get(p.id);
        if (blow && blow.delay <= 1e-7) hit(blow.strike);
        return { p, v, state, hit, m: 56 + (p.id % 29) };
      });
      for (const [id, blow] of blows) {
        if (blow.delay <= 1e-7) blows.delete(id);
        else blow.delay -= dt;
      }
      function traffic(
        id: number,
        p: Planar,
        v: Planar,
        hit: (h: Strike) => void,
        down: boolean,
      ) {
        for (const [i, car] of cars.entries()) {
          if (
            distance(car, p) > 9 ||
            (car.y !== undefined && Math.abs(car.y - elevation(p.x, p.z)) > 2.1)
          )
            continue;
          const s = sweep(car, p, v, 0.295, dt);
          if (!s) continue;
          if (
            s.closing > 0.12 &&
            contacts.touch("v" + (car.id ?? i) + ":" + id)
          ) {
            hit({ ...s, contact: "vehicle", height: 0.74 });
            const impulse = Math.min(720, s.strength * 65);
            car.recoil?.(s, impulse, p);
            if (id >= 0 && s.closing > 3.5)
              car.onIncident?.("pedestrian", id, s.closing, p);
          }
          if (
            !down &&
            s.depth > 0.015 &&
            s.closing < 3.55 &&
            id === -1 &&
            lead
          ) {
            const correct = Math.min(3, s.depth * 16);
            lead.v.x += s.x * correct;
            lead.v.z += s.z * correct;
          }
        }
      }
      if (lead && lead.p.y - elevation(lead.p.x, lead.p.z) < 2.4)
        traffic(-1, lead.p, lead.v, lead.hit, lead.down);
      for (const [i, a] of actors.entries()) {
        const { p, v, state } = a;
        traffic(p.id, p, v, a.hit, !!state.fall?.active);
        if (state.fall?.active) {
          for (const b of actors)
            if (b !== a && !b.state.fall?.active && distance(p, b.p) < 1.4) {
              move(
                b.p,
                vec(b.p).sub(vec(p)).normalize().multiplyScalar(0.74),
                dt,
              );
              b.p.notice = { x: p.x, z: p.z };
              b.p.attention = 1.2;
            }
          state.fall.step(dt);
          p.x = state.fall.feet.x;
          p.z = state.fall.feet.z;
          if (!state.fall.active) {
            const actor = cast.get(p.id)!;
            p.yaw = new T.Euler().setFromQuaternion(
              actor.root.quaternion,
              "YXZ",
            ).y;
            actor.anim.reset();
            actor.lastX = p.x;
            actor.lastZ = p.z;
            state.fall = undefined;
            held.delete(p.id);
          }
          continue;
        }
        if (
          lead &&
          !lead.down &&
          Math.abs(lead.p.y - elevation(p.x, p.z) - 0.85) < 1.22
        ) {
          const h = bump(lead.p, p, lead.v, v, 72, a.m);
          if (h) {
            const newHit = contacts.touch("p" + p.id);
            if (newHit && h.closing > 0.08) {
              const twist = Math.abs(
                h.x * Math.cos(p.yaw) - h.z * Math.sin(p.yaw),
              );
              a.hit({ ...h, strength: h.gain * (1.32 + 0.28 * twist) });
              lead.hit({
                contact: "pedestrian",
                x: -h.x,
                z: -h.z,
                strength: h.loss * (h.closing > 5 ? 1.29 : 1),
              });
              p.attention = 1.2;
              p.notice = { x: lead.p.x, z: lead.p.z };
            }
            const slow = (newHit ? h.loss : h.closing * 0.32) + h.depth * 3;
            lead.v.x -= h.x * slow;
            lead.v.z -= h.z * slow;
            move(p, vec(h).multiplyScalar(Math.min(2, h.depth * 10)), dt);
          } else if (
            distance(p, lead.p) < 1.48 &&
            Math.hypot(lead.v.x, lead.v.z) > 1
          ) {
            const side = p.id % 2 ? 1 : -1;
            move(
              p,
              new T.Vector3(-lead.v.z, 0, lead.v.x)
                .normalize()
                .multiplyScalar(side * 0.41),
              dt,
            );
          }
        }
        if (state.fall?.active) continue;
        for (const item of items) {
          if (distance(item, p) < 0.87)
            move(p, vec(p).sub(vec(item)).normalize().multiplyScalar(0.75), dt);
        }
        for (let j = i + 1; j < actors.length; j++) {
          const b = actors[j]!;
          if (distance(p, b.p) > 1.65) continue;
          const obstacle = !!b.state.fall?.active;
          const h = bump(p, b.p, v, b.v, a.m, b.m, obstacle ? 1.28 : 0.62);
          if (!h) {
            if (
              distance(p, b.p) < 1.32 &&
              (state.lock || b.state.lock || p.alarm || b.p.alarm)
            ) {
              const away = vec(p)
                .sub(vec(b.p))
                .normalize()
                .multiplyScalar(0.46);
              move(p, away, dt);
              if (!obstacle) move(b.p, away.negate(), dt);
            }
            continue;
          }
          const n = vec(h);
          if (
            !obstacle &&
            h.closing > 0.4 &&
            contacts.touch(p.id + ":" + b.p.id)
          ) {
            a.hit({ x: -h.x, z: -h.z, strength: h.loss });
            b.hit({ ...h, strength: h.gain });
          }
          move(p, n.multiplyScalar(-Math.min(1, h.depth * 8)), dt);
          if (!obstacle) move(b.p, n.negate(), dt);
        }
        move(p, state.v, dt, true);
        state.v.multiplyScalar(Math.exp(-4.6 * dt));
        state.lock = Math.max(0, state.lock - dt);
        if (state.lock > 0) held.add(p.id);
        else held.delete(p.id);
      }
    },
  };
}
