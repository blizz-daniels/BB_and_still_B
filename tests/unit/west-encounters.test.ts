import { expect, it } from "vitest";
import * as T from "three";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { creatorRig } from "../../src/gameplay/kalos/models/creator";
import { encounters } from "../../src/gameplay/kalos/explore/encounters";
import { localLanes, publicSpaces, infillLots } from "../../src/gameplay/kalos/explore/parcelPlan";
import { population } from "../../src/gameplay/kalos/explore/publicLife";

function faces(root: T.Group) {
  let count = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) count += o.geometry.index.count / 3;
  });
  return count;
}
it("splits Creator rear panels and glass without changing cached traffic rigs", () => {
  for (const detail of [false, true])
    for (const n of [1, 2, 3, 4, 5, 8, 13]) {
      const original = creatorRig(n, "#808080", detail);
      const player = creatorRig(n, "#808080", detail, undefined, true);
      expect(original.rear).toBeUndefined();
      expect(original.root.getObjectByName("door_rear_right")).toBeUndefined();
      const stock = faces(original.root);
      expect(player.root.getObjectByName("cabin_trim")).toBeDefined();
      expect(original.root.getObjectByName("cabin_trim")).toBeUndefined();
      expect(faces(creatorRig(n, "#808080", detail).root)).toBe(stock);
      const rear = player.doors.find((d) => d.door.name === "door_rear_right")!;
      expect(rear.angle).toBeLessThan(0);
      expect(rear.door.children).toHaveLength(
        Number(detail) + Number(!!player.cabin),
      );
      const g = rear.door.geometry;
      g.computeBoundingBox();
      expect(g.boundingBox!.min.z).toBeLessThan(-0.55);
      expect(g.boundingBox!.max.x).toBeLessThan(0.18);
      expect(player.rear!.seat.x).toBeLessThan(0);
      expect(player.rear!.offset).toBeGreaterThan(player.rear!.seat.z);
      const front = player.root.getObjectByName("door_front_right")!;
      rear.door.rotation.y = (rear.angle * Math.PI) / 180;
      expect(front.rotation.y).toBe(0);
    }
  for (const n of [9, 10, 11, 12])
    expect(
      creatorRig(n, "#808080", true, undefined, true).rear,
    ).toBeUndefined();
});
function pair(d = 0.9) {
  const scene = new T.Scene();
  const a = createLead("charles", defaultWardrobe.charles).root;
  const b = createLead("reggie", defaultWardrobe.reggie).root;
  scene.add(a, b);
  a.position.set(935, 0.57, 4115);
  b.position.copy(a.position);
  b.position.z -= d;
  b.rotation.y = Math.PI;
  const p = population()[1]!;
  p.talk = 2;
  const meeting = encounters(scene, a);
  function tick(n: number) {
    for (let i = 0; i < n; i++) {
      meeting.restore();
      meeting.update(1 / 30, true, false);
    }
  }
  return { a, b, p, scene, meeting, tick };
}
it("connects the palms and restores both actors when either side interrupts", () => {
  const { a, b, p, meeting, tick } = pair();
  const before = [a, b].map((o) =>
    o.getObjectByName("shoulderR")!.quaternion.clone(),
  );
  const palm = (o: T.Group) =>
    o.getObjectByName("handR")!.localToWorld(new T.Vector3(0, -0.078, 0));
  expect(meeting.start(p, b, "handshake")).toBe(true);
  tick(21);
  expect(palm(a).distanceTo(palm(b))).toBeLessThan(0.08);
  p.alarm = 1;
  tick(1);
  expect(meeting.state).toBe("none");
  for (const [i, o] of [a, b].entries())
    expect(o.getObjectByName("shoulderR")!.quaternion.equals(before[i]!)).toBe(
      true,
    );
  expect(meeting.start(p, b, "handshake")).toBe(false);
  p.alarm = 0;
  meeting.start(p, b, "handshake");
  tick(17);
  meeting.restore();
  meeting.update(0.05, true, true);
  expect(meeting.state).toBe("none");
  b.position.z -= 0.8;
  expect(meeting.start(p, b, "handshake")).toBe(false);
});
it("transfers a paid parcel, follows the walking hand and stows it in a vehicle", () => {
  const { a, b, p, meeting, scene, tick } = pair(1.7);
  expect(meeting.start(p, b, "purchase")).toBe(true);
  const bag = scene.getObjectByName("Market parcel")!;
  const payment=scene.getObjectByName("Market payment")!;
  tick(9);
  expect(payment.visible).toBe(true);
  expect(bag.visible).toBe(false);
  tick(24);
  expect(payment.visible).toBe(false);
  expect(bag.visible).toBe(true);
  expect(bag.position.distanceTo(b.position)).toBeLessThan(
    bag.position.distanceTo(a.position),
  );
  tick(46);
  expect(meeting.state).toBe("carry");
  const before = bag.position.clone();
  a.position.x += 0.32;
  meeting.restore();
  meeting.update(0.05, true, true);
  expect(bag.position.distanceTo(before)).toBeCloseTo(0.32);
  meeting.restore();
  meeting.update(0.05, false, false);
  expect(bag.visible).toBe(false);
  expect(meeting.state).toBe("none");
});
it("keeps both hotel riders available in all three density tiers", () => {
  const people = population();
  const additions=localLanes.length*2+publicSpaces.length+infillLots.length;
  expect([0,1,2].map(tier=>people.filter(p=>p.tier<=tier).length))
    .toEqual([543,1912+additions,2611+additions]);
  expect([0,1,2].map(tier=>people.slice(0,2611).filter(p=>p.tier<=tier).length))
    .toEqual([543,1912,2611]);
  const queue = people.filter(
    (p) => p.role === "wait" && Math.hypot(p.x - 935, p.z - 4119) < 3,
  );
  expect(queue.map((p) => p.name)).toEqual(["Nana R.", "Oge R."]);
  expect(queue.every((p) => !p.tier && p.aboard === -1)).toBe(true);
});
