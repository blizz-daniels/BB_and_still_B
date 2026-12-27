import * as T from "three";
import {
  dayMinutes,
  minutesPerSecond,
  clockLabel,
} from "../../society/schedule";
import type { physicalStreet } from "./physicalStreet";
import { cube } from "../street";
import { elevation } from "../roads";

export function advanceClock(minute: number, seconds: number) {
  return (minute + seconds * minutesPerSecond) % dayMinutes;
}
export function skyState(minutes: number) {
  const hour = (minutes % dayMinutes) / 60;
  const angle = ((hour - 6) * Math.PI) / 12,
    altitude = Math.sin(angle);
  const night = 1 - T.MathUtils.smoothstep(altitude, -0.21, 0.16);
  const dusk = 1 - T.MathUtils.smoothstep(Math.abs(altitude), 0.035, 0.41);
  const sun = new T.Vector3(Math.cos(angle), altitude, 0.39).normalize();
  const moon = sun.clone().negate();
  return {
    night,
    dusk,
    sun,
    moon,
    label: clockLabel(minutes % dayMinutes).slice(-5),
  };
}

type Fixtures = ReturnType<typeof physicalStreet>["pieces"];
type Car = {
  root: T.Group;
  width: number;
  height: number;
  length: number;
  reverse: boolean;
};
const v = new T.Vector3(),
  m = new T.Matrix4(),
  size = new T.Vector3(),
  q = new T.Quaternion();
export function cityLights(
  scene: T.Scene,
  hemi: T.HemisphereLight,
  key: T.DirectionalLight,
  fog: T.FogExp2,
  pieces: Fixtures,
) {
  const posts = pieces.filter((p) => p.lens);
  const lamps = [0, 1, 2].map(() => new T.PointLight(0xffce87, 0, 18, 1.7));
  const beam = new T.SpotLight(0xfff6d2, 0, 40, 0.4, 0.52, 1.45);
  scene.add(...lamps, beam, beam.target);
  const tex = document.createElement("canvas");
  tex.width = tex.height = 96;
  const ctx = tex.getContext("2d")!,
    r = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  r.addColorStop(0, "#fff");
  r.addColorStop(0.22, "#ffffffa0");
  r.addColorStop(0.65, "#ffffff25");
  r.addColorStop(1, "#ffffff00");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(tex);
  const pools = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xffb456,
    }),
    110,
  );
  const optics = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    512,
  );
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xffbd68,
    }),
    110,
  );
  scene.add(pools, optics, halos);
  const groups = [pools, optics, halos];
  for (const g of groups) {
    g.frustumCulled = false;
    g.count = 0;
  }
  const white = new T.Color(0xfff1bf).multiplyScalar(2),
    red = new T.Color(0xfb2713);
  const active: Car[] = [];
  const horizon = new T.Color(),
    blue = new T.Color("#142548"),
    rose = new T.Color("#df8061");
  const day = new T.Color("#ffdfae"),
    orange = new T.Color("#ff8851"),
    silver = new T.Color("#9cbcff");
  const ambient = new T.Color("#d6eaff"),
    shade = new T.Color("#829ce2"),
    floor = new T.Color("#f6b480"),
    bounce = new T.Color("#856981");
  let amount = 0;
  return {
    prepare(
      state: ReturnType<typeof skyState>,
      target: T.Vector3,
      wet: boolean,
    ) {
      const { night, dusk, sun, moon } = state;
      amount = night;
      active.length = 0;
      const direction = night > 0.5 ? moon : sun;
      key.position
        .copy(direction)
        .setY(Math.max(0.19, direction.y))
        .normalize()
        .multiplyScalar(80)
        .add(target);
      key.target.position.copy(target);
      key.color.copy(day).lerp(orange, dusk).lerp(silver, night);
      key.intensity =
        ((3.27 - dusk * 1.5) * (1 - night) + night * 0.75) *
        (wet ? 0.55 : 1) *
        (1 - 0.86 * 4 * night * (1 - night));
      hemi.intensity = (1.83 - night * 0.7) * (wet ? 0.86 : 1);
      hemi.color.copy(ambient).lerp(shade, night);
      hemi.groundColor.copy(floor).lerp(bounce, night);
      fog.color
        .copy(horizon.set(wet ? "#92aaba" : "#f6ddc0"))
        .lerp(rose, dusk * 0.9)
        .lerp(blue, night);
      fog.density = wet ? 0.013 : 0.0054 + dusk * 0.0017 + night * 0.0027;
      (scene.background as T.Color).copy(fog.color);
    },
    car(
      root: T.Group,
      width: number,
      height: number,
      length: number,
      reverse = false,
    ) {
      if (amount > 0.005) active.push({ root, width, height, length, reverse });
    },
    draw(target: T.Vector3, cam: T.Camera, player?: T.Group) {
      for (const g of groups) {
        g.count = 0;
        g.visible = amount > 0.005;
      }
      for (const light of lamps) light.intensity = 0;
      beam.intensity = 0;
      if (amount <= 0.005) return;
      const lights: { d: number; p: T.Vector3 }[] = [];
      for (const post of posts) {
        if (!post.node.visible || post.broken || halos.count >= 110) continue;
        const lens = post.node.children.find(
          (o) => o instanceof T.Mesh && o.material === post.lens,
        );
        if (!lens) continue;
        const pos = lens.getWorldPosition(new T.Vector3());
        const dist = pos.distanceToSquared(target);
        lights.push({ d: dist, p: pos });
        halos.setMatrixAt(
          halos.count++,
          m.compose(pos, cam.quaternion, size.setScalar(3.65)),
        );
        const y =
          Math.abs(pos.x - 928) < 28 && Math.abs(pos.z - 4119) < 18
            ? elevation(928, 4088)
            : elevation(pos.x, pos.z);
        const normal = v
          .set(
            y - elevation(pos.x + 1, pos.z),
            1,
            y - elevation(pos.x, pos.z + 1),
          )
          .normalize();
        q.setFromUnitVectors(new T.Vector3(0, 1, 0), normal);
        pools.setMatrixAt(
          pools.count++,
          m.compose(
            new T.Vector3(pos.x, y + 0.098, pos.z),
            q,
            size.set(14, 1, 14),
          ),
        );
      }
      lights.sort((a, b) => a.d - b.d);
      for (const [i, l] of lamps.entries()) {
        const f = lights[i];
        if (!f) break;
        l.position.copy(f.p);
        l.position.y -= 0.24;
        l.intensity =
          amount * 122 * (1 - T.MathUtils.smoothstep(f.d, 150, 610));
      }
      for (const { root, width, height, length, reverse } of active) {
        if (optics.count > 508) break;
        for (const s of [-1, 1])
          for (const end of [-1, 1]) {
            v.set(
              s * width * 0.346,
              height * 0.46,
              end * (reverse ? -1 : 1) * (length * 0.5 + 0.021),
            )
              .applyQuaternion(root.quaternion)
              .add(root.position);
            optics.setColorAt(optics.count, end > 0 ? white : red);
            optics.setMatrixAt(
              optics.count++,
              m.compose(
                v,
                root.quaternion,
                size.set(width * 0.144, 0.115, 0.08),
              ),
            );
          }
        if (root === player) {
          beam.position
            .set(0, 0.79, -length * 0.5 - 0.08)
            .applyQuaternion(root.quaternion)
            .add(root.position);
          beam.target.position
            .set(0, -1.95, -21)
            .applyQuaternion(root.quaternion)
            .add(root.position);
          beam.intensity = amount * 280;
        }
      }
      for (const g of groups) g.instanceMatrix.needsUpdate = true;
      if (optics.instanceColor) optics.instanceColor.needsUpdate = true;
      optics.material.opacity = amount;
      halos.material.opacity = 0.64 * amount;
      pools.material.opacity = 0.32 * amount;
    },
  };
}
