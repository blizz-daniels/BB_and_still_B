import { expect, it } from "vitest";
import * as T from "three";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { creatorRig } from "../../src/gameplay/kalos/models/creator";
import {
  carTake,
  doorTravel,
  travelSeconds,
} from "../../src/gameplay/kalos/explore/carTake";
const V = T.Vector3;
const platforms = [1, 2, 3, 4, 5, 8, 11, 12, 13];
function fixture(n: number) {
  const rig = creatorRig(n, "#884433", true, undefined, true);
  const frame = new T.Group();
  rig.root.rotation.y = Math.PI;
  frame.add(rig.root);
  return { frame, rig, c: rig.cabin! };
}
it.each(platforms)(
  "opens the body at the actual driver door on platform %i",
  (n) => {
    const { frame, rig, c } = fixture(n);
    expect(c.axles).toHaveLength(2);
    expect(rig.rim!.parent).toBe(rig.shell);
    const hinge = rig.doors.find((d) => d.door.name === "door_front_left")!;
    const ray = new T.Raycaster(
      new V(
        c.hip.x + 0.26,
        (c.spec.sill + c.spec.handles.door_front_left![1]!) * 0.5,
        c.hip.z,
      ),
      new V(1, 0, 0),
    );
    frame.updateMatrixWorld(true);
    expect(
      ray.intersectObject(rig.root).some((h) => h.object === hinge.door),
    ).toBe(true);
    hinge.door.rotation.y = T.MathUtils.degToRad(hinge.angle);
    frame.updateMatrixWorld(true);
    expect(
      ray
        .intersectObject(rig.root)
        .filter((h) => h.distance < 0.51)
        .map((h) => h.object.name),
    ).toEqual([]);
  },
);
it("holds the door while the legs cross and seals it before driving", () => {
  for (const exit of [true, false]) {
    expect(doorTravel(0, exit).door).toBe(0);
    expect(doorTravel(travelSeconds * 0.5, exit).door).toBe(1);
    expect(doorTravel(travelSeconds, exit).door).toBe(0);
    expect(doorTravel(travelSeconds, exit).grip).toBe(exit ? 0 : 1);
  }
});
it.each(platforms)(
  "keeps full-size actors seated and restores their pose on platform %i",
  (n) => {
    const { frame, rig, c } = fixture(n);
    const root = createLead("charles", defaultWardrobe.charles).root;
    const take = carTake(root)!;
    frame.add(root);
    frame.rotation.set(0.042, 1.3, -0.035);
    frame.position.set(930, 1, 4121);
    const local = (name: string) =>
      frame.worldToLocal(root.getObjectByName(name)!.getWorldPosition(new V()));
    for (const { door, angle } of rig.doors) {
      const driver = door.name === "door_front_left";
      const seat = driver
        ? c.hip
        : door.name === "door_rear_right"
          ? c.back!
          : c.hip.clone().setX(-c.hip.x);
      const outside = new V(driver ? 1.74 : -1.74, 0, seat.z + 0.59);
      const arm = root.getObjectByName("shoulderR")!;
      const original = arm.quaternion.clone();
      for (const exit of [false, true]) {
        for (let i = 0; i <= 40; i++) {
          const time = (i * travelSeconds) / 40;
          const phase = doorTravel(time, exit, driver);
          door.rotation.y = phase.door * T.MathUtils.degToRad(angle);
          take.apply(
            frame,
            c,
            seat,
            door,
            time,
            exit,
            outside,
            0,
            1 / 30,
            driver,
            0.2,
          );
          expect(root.scale.toArray()).toEqual([1, 1, 1]);
          expect(Number.isFinite(local("head").length())).toBe(true);
          if (i === (exit ? 0 : 40)) {
            expect(local("pelvis").distanceTo(seat)).toBeLessThan(0.02);
            frame.updateMatrixWorld(true);
            const skin = root.getObjectByName("sway") as T.SkinnedMesh;
            const point = new V(),
              toCabin = frame.matrixWorld
                .clone()
                .invert()
                .multiply(skin.matrixWorld);
            let highest = -Infinity,
              lowest = Infinity;
            for (let j = 0; j < skin.geometry.attributes.position!.count; j++) {
              skin.getVertexPosition(j, point).applyMatrix4(toCabin);
              highest = Math.max(highest, point.y);
              lowest = Math.min(lowest, point.y);
            }
            expect(lowest - c.floor).toBeGreaterThanOrEqual(-0.002);
            expect(highest + 0.025).toBeLessThan(c.spec.liner + c.lift);
            for (const side of ["R", "L"]) {
              if (driver)
                expect(
                  Math.abs(local("hand" + side).distanceTo(c.wheel) - 0.174),
                ).toBeLessThan(0.025);
              expect(local("foot" + side).y).toBeGreaterThan(c.floor + 0.06);
            }
          }
          if (exit && i === 40)
            expect(root.position.distanceTo(outside)).toBeLessThan(0.001);
          take.restore();
          expect(arm.quaternion.equals(original)).toBe(true);
        }
      }
    }
  },
);
it("takes the short arc when Charles arrives facing back along the car", () => {
  const { frame, rig, c } = fixture(1);
  const root = createLead("charles", defaultWardrobe.charles).root;
  frame.add(root);
  const pelvis = root.getObjectByName("pelvis")!;
  const take = carTake(root)!;
  const door = rig.doors.find((d) => d.door.name === "door_front_left")!.door;
  const outside = new V(1.74, 0, c.hip.z + 0.59);
  let previous: T.Quaternion | undefined;
  let distance = 0;
  for (let i = 0; i <= 24; i++) {
    take.restore();
    take.apply(
      frame,
      c,
      c.hip,
      door,
      i / 60,
      false,
      outside,
      -2.98,
      1 / 60,
      true,
    );
    const orientation = pelvis.getWorldQuaternion(new T.Quaternion());
    if (previous) distance += orientation.angleTo(previous);
    previous = orientation;
  }
  expect(distance).toBeLessThan(Math.PI);
});

it("uses the full entry and exit motion on a keke without reaching for a missing door", () => {
  const { rig, frame } = fixture(9);
  const seat = rig.driverSeat!;
  expect(seat.n).toBe(9);
  expect(rig.doors).toHaveLength(0);
  const root = createLead("reggie", defaultWardrobe.reggie).root;
  frame.add(root);
  const take = carTake(root),
    start = new V(1.46, 0, 0.1);
  for (const exit of [false, true]) {
    for (let i = 0; i <= 60; i++) {
      take.restore();
      const angle = take.apply(
        frame,
        seat,
        seat.hip,
        undefined,
        (travelSeconds * i) / 60,
        exit,
        start,
        0,
        1 / 60,
        true,
      );
      expect(angle).toBe(0);
      if (i === 30) expect(root.userData.motionSource).toBe(exit ? "36" : "32");
      expect(Number.isFinite(root.position.length())).toBe(true);
    }
    if (exit) expect(root.position.distanceTo(start)).toBeLessThan(0.01);
    else
      expect(
        root
          .getObjectByName("pelvis")!
          .getWorldPosition(new V())
          .distanceTo(seat.hip),
      ).toBeLessThan(0.02);
  }
});

it.each(["charles","reggie"] as const)(
  "keeps %s's hands below the shoulders from the duck through the door pull", id => {
    const {frame,rig,c} = fixture(1);
    const root = createLead(id, defaultWardrobe[id]).root;
    frame.add(root);
    const take = carTake(root);
    const {door,angle} = rig.doors.find(d=>d.door.name==="door_front_left")!;
    const outside = new V(1.74,0,c.hip.z+.59);
    const height = (n: string) => root.getObjectByName(n)!.getWorldPosition(new V()).y;
    for (let i=0; i<=travelSeconds*60; i++) {
      take.restore();
      const phase = doorTravel(i/60,false);
      door.rotation.y = phase.door * T.MathUtils.degToRad(angle);
      take.apply(frame,c,c.hip,door,i/60,false,outside,0,1/60,true,0,false,false,rig.rim);
      if (phase.clip === phase.group.enter || phase.clip === phase.group.shut)
        for (const side of ["L","R"])
          expect(height("hand"+side)).toBeLessThan(height("shoulder"+side));
    }
  },
);
