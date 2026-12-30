import * as T from "three";
import { solve } from "./contact";
import type { Resident } from "./publicLife";
const V = T.Vector3,
  Q = T.Quaternion,
  s = T.MathUtils.smoothstep;
const point = (o: T.Object3D) => o.getWorldPosition(new V());
function arm(actor: T.Group) {
  const joint = (name: string) => actor.getObjectByName(name)!;
  const shoulder = joint("shoulderR"),
    elbow = joint("elbowR"),
    hand = joint("handR"),
    head = joint("head");
  const saved = [shoulder, elbow, hand, head].map((b) => [b, new Q()] as const);
  let active = false;
  return {
    reset() {
      if (active) for (const [b, q] of saved) b.quaternion.copy(q);
      active = false;
    },
    reach(tip: T.Vector3, direction: T.Vector3, weight: number, nod: number) {
      if (weight <= 0) return;
      for (const [b, q] of saved) q.copy(b.quaternion);
      active = true;
      const pole = new V(0.64, -1, 0.15).applyQuaternion(
        actor.getWorldQuaternion(new Q()),
      );
      const wrist = tip.clone().addScaledVector(direction, -0.078);
      solve(shoulder, elbow, hand, wrist, pole, weight);
      // The KoK palm extends along local -Y. Keep the thumb up through the clasp.
      const basis = new T.Matrix4().makeBasis(
        new V(-direction.z, 0, direction.x),
        direction.clone().negate(),
        new V(0, -1, 0),
      );
      const q = elbow
        .getWorldQuaternion(new Q())
        .invert()
        .multiply(new Q().setFromRotationMatrix(basis));
      hand.quaternion.slerp(q, weight);
      head.rotateX(nod * weight);
    },
    palm: () => hand.localToWorld(new V(0, -0.078, 0)),
  };
}
function shoppingBag() {
  const bag = new T.Group();
  bag.name = "Market parcel";
  const card = new T.MeshStandardMaterial({ color: 0xc58a4d, roughness: 0.95 });
  const trim = new T.MeshStandardMaterial({ color: 0x16665d });
  function panel(
    w: number,
    h: number,
    d: number,
    y: number,
    material = card,
    x = 0,
  ) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    bag.add(mesh);
  }
  panel(0.251, 0.243, 0.165, -0.245);
  panel(0.254, 0.046, 0.168, -0.29, trim);
  panel(0.255, 0.017, 0.17, -0.128, trim);
  for (const x of [-0.071, 0.071]) panel(0.013, 0.14, 0.016, -0.068, card, x);
  panel(0.152, 0.015, 0.016, 0);
  bag.visible = false;
  return bag;
}
type Meeting = {
  person: Resident;
  other: T.Group;
  partner: ReturnType<typeof arm>;
  age: number;
  kind: "handshake" | "purchase";
};
export function encounters(world: T.Scene, root: T.Group, paid?:()=>void) {
  const note=new T.Group();
  note.name="Market payment";
  for(const [w,h,d,x,color] of [
    [.157,.009,.079,0,0x4b966b],[.024,.011,.08,.036,0xe4d58e],
    [.036,.012,.044,-.041,0xc7e5b0]
  ] as const){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    m.position.x=x;
    note.add(m);
  }
  note.visible=false;
  world.add(note);
  const lead = arm(root),
    bag = shoppingBag();
  world.add(bag);
  let active: Meeting | undefined,
    carrying = false;
  function restore() {
    lead.reset();
    active?.partner.reset();
  }
  function clear() {
    restore();
    active = undefined;
    carrying = bag.visible = note.visible = false;
  }
  return {
    restore,
    clear,
    dispose(){
      clear();
      for(const prop of [note,bag]){
        prop.removeFromParent();
        prop.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose()}});
      }
    },
    get state() {
      return active?.kind ?? (carrying ? "carry" : "none");
    },
    start(person: Resident, other: T.Group | undefined, kind: Meeting["kind"]) {
      clear();
      if (
        !other ||
        !other.visible ||
        person.alarm ||
        person.anger ||
        person.aboard >= 0
      )
        return false;
      const a = point(root),
        b = point(other),
        d = a.distanceTo(b);
      if (Math.abs(a.y - b.y) > 0.21) return false;
      if (kind === "handshake" ? d < 0.72 || d > 1.08 : d < 1.14 || d > 2.16)
        return false;
      active = { person, other, partner: arm(other), age: 0, kind };
      return true;
    },
    update(dt: number, onFoot: boolean, moving: boolean) {
      if (!onFoot) {
        if (active || carrying) clear();
        return;
      }
      if (active) {
        const { kind, other, partner, person } = active;
        const a = point(root),
          b = point(other);
        const dir = b.clone().sub(a).setY(0).normalize();
        const t = (active.age += dt);
        const forward = new V(0, 0, -1).applyQuaternion(
          root.getWorldQuaternion(new Q()),
        );
        if (
          (moving && t > 0.14) ||
          !other.visible ||
          person.alarm ||
          person.aboard >= 0 ||
          !person.talk ||
          (t > 0.28 && forward.dot(dir) < 0.77) ||
          a.distanceTo(b) > (kind === "purchase" ? 2.2 : 1.12)
        ) {
          const held = carrying;
          clear();
          carrying = held;
        } else if (kind === "handshake") {
          const w = s(t, 0.13, 0.54) * (1 - s(t, 1.07, 1.48));
          const pump = Math.sin(Math.PI * 4 * s(t, 0.54, 1.07));
          const target = a.lerp(b, 0.5);
          target.y += 1.11 + 0.043 * pump;
          const lateral = new V(-dir.z, 0, dir.x);
          lead.reach(
            target.clone().addScaledVector(lateral, 0.019),
            dir,
            w,
            -0.09 + 0.05 * pump,
          );
          partner.reach(
            target.addScaledVector(lateral, -0.019),
            dir.negate(),
            w,
            -0.08 - 0.05 * pump,
          );
          if (t >= 1.5) clear();
        } else {
          // The customer slides the note to the vendor, who draws it
          // back before bringing the parcel forward on the same hand.
          const length = a.distanceTo(b);
          const slide=s(t,.36,.61);
          const cash=a.clone().addScaledVector(dir,T.MathUtils.lerp(.49,length-.49,slide));
          cash.y=Math.max(a.y,b.y)+.944;
          const offer=s(t,.02,.28)*(1-s(t,.36,.58));
          const accept=s(t,.28,.58)*(1-s(t,.65,.84));
          if(t<.84){
            lead.reach(cash,dir,offer,-.09);
            partner.reach(cash,dir.clone().negate(),accept,-.09);
          }
          if(t>=.58 && t-dt<.58) paid?.();
          note.visible=t>.065 && t<.82;
          note.rotation.y=Math.atan2(dir.x,dir.z);
          note.position.copy(lead.palm()).lerp(cash,s(t,.17,.33)).lerp(partner.palm(),s(t,.57,.67));
          const u=t-.78;
          if(u<0) return;
          const target = b
            .clone()
            .addScaledVector(
              dir,
              -T.MathUtils.lerp(0.51, length - 0.48, s(u, 0.34, 0.93)),
            );
          target.y = Math.max(a.y,b.y)+1.285 + 0.048 * Math.sin(Math.PI * s(u, 0.22, 1.04));
          const give = s(u, 0, 0.29) * (1 - s(u, 0.39, 0.72));
          const take = s(u, 0.66, 0.96) * (1 - s(u, 1.06, 1.59));
          if(t>=.84) partner.reach(target, dir.clone().negate(), give, -0.13);
          lead.reach(target, dir, take, -0.15);
          bag.visible = u > 0.14;
          bag.rotation.y = Math.atan2(dir.x, dir.z);
          bag.position.copy(partner.palm()).lerp(target,s(u,.24,.4));
          carrying = u >= 0.93;
          if (carrying) bag.position.lerp(lead.palm(), s(u, 0.93, 1.06));
          if (u >= 1.61) active = undefined;
        }
      }
      if (carrying && !active) {
        bag.visible = true;
        bag.position.copy(lead.palm());
        bag.rotation.y = root.rotation.y;
      }
    },
  };
}
