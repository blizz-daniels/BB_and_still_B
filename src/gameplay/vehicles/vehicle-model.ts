import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial } from "three";
import type { Condition } from "./vehicle-condition";

export function buildVehicle(type: "Bus" | "Car" | "Van", paint: number) {
  const bus = type === "Bus";
  const van = type === "Van";
  const width = bus ? 1.90 : van ? 1.86 : 1.68;
  const length = bus ? 4.30 : van ? 4.33 : 3.76;
  const roof = bus ? 2.07 : van ? 1.91 : 1.43;
  const window = bus ? 1.58 : van ? 1.41 : 1.15;
  const body = new Group();
  const material = new MeshStandardMaterial({ roughness: 0.84 });
  const box = new BoxGeometry(1, 1, 1);
  const matrix = new Matrix4();
  const color = new Color();
  const paintParts: [number[], number[], number][] = [
    [[width, 0.52, length], [0, 0.54, 0], paint],
    [[width * 0.98, roof - 0.73, length * (bus || van ? 0.86 : 0.51)], [0, (roof + 0.73) / 2, bus || van ? 0.16 : 0.20], paint],
    [[width * 0.91, 0.36, 0.049], [0, window, -length * (bus || van ? 0.352 : 0.203)], 0x456465],
    [[width * 0.91, 0.32, 0.049], [0, window, length * (bus || van ? 0.476 : 0.306)], 0x416061],
    [[width + 0.03, 0.13, 0.16], [0, 0.32, -length / 2], 0x3d4941],
    [[width + 0.03, 0.13, 0.16], [0, 0.32, length / 2], 0x394139],
    [[0.46, 0.17, 0.025], [0, 0.61, length / 2 + 0.012], 0xe5d4a6],
    [[0.74, 0.14, 0.051], [0, 0.57, -length / 2], 0x293a36],
    [[0.40, 0.13, 0.027], [0, 0.30, -length / 2 - 0.081], 0xddcfa0],
  ];
  for (const side of [-1, 1]) {
    paintParts.push(
      [[0.27, 0.165, 0.068], [side * width * 0.34, 0.62, -length / 2], 0xf2dc9d],
      [[0.26, 0.14, 0.068], [side * width * 0.34, 0.62, length / 2], 0xaa5141],
    );
    for (const z of bus ? [-1.01, 0.075, 1.14] : van ? [-0.99] : [-0.31, 0.52]) {
      paintParts.push([[0.052, 0.34, bus ? 0.82 : 0.71], [side * width * 0.485, window, z], 0x49696b]);
    }
    if (bus) paintParts.push([[0.061, 0.13, length * 0.93], [side * width / 2, 1.13, 0], 0x443c31]);
    paintParts.push(
      [[0.07, 0.095, 0.29], [side * width * 0.499, window - 0.30, -0.18], 0x354440],
      [[0.16, 0.12, 0.27], [side * width * 0.55, window - 0.16, bus || van ? -1.34 : -0.84], 0x354440],
      [[0.055, 0.10, length * 0.60], [side * width * 0.499, 0.428, 0.03], 0x3c4940],
    );
  }

  const shell = new InstancedMesh(box, material, paintParts.length);
  shell.name = "Chassis, glazing, lights and trim";
  for (const [index, [size, at, tint]] of paintParts.entries()) {
    matrix.makeScale(size[0]!, size[1]!, size[2]!).setPosition(at[0]!, at[1]!, at[2]!);
    shell.setMatrixAt(index, matrix);
    shell.setColorAt(index, color.setHex(tint));
  }
  shell.computeBoundingSphere();
  shell.castShadow = true;
  const wheels = new InstancedMesh(new CylinderGeometry(0.32, 0.32, 0.19, 10).rotateZ(Math.PI / 2), material, 4);
  wheels.name = "Wheels";
  const axles = [-1, 1].flatMap((side) => [-1, 1].map((end) => ({
    x: side * width * 0.43, z: end * length * 0.31, side: side < 0 ? "left" as const : "right" as const,
  })));
  for (const [index, { x, z }] of axles.entries()) {
    wheels.setMatrixAt(index, matrix.makeTranslation(x, 0.29, z));
    wheels.setColorAt(index, color.setHex(0x292923));
  }
  wheels.computeBoundingSphere();
  body.add(shell, wheels);

  function wear(condition: Condition) {
    for (const [index, [size, at, tint]] of paintParts.entries()) {
      const panel = Math.abs(at[2]!) >= length * 0.26
        ? condition.panels[at[2]! < 0 ? "front" : "rear"]
        : condition.panels[at[0]! < 0 ? "left" : "right"];
      const glass = tint === 0x456465 || tint === 0x416061 || tint === 0x49696b;
      const light = tint === 0xf2dc9d || tint === 0xaa5141;
      const dent = tint === paint ? Math.max(panel, condition.parts.body * 0.65) : panel;
      const front = Math.abs(at[2]!) > length * 0.40;
      matrix.makeScale(size[0]! * (1 - (tint === paint ? condition.parts.doors * 0.05 : 0)),
        size[1]! * (1 - dent * 0.12), size[2]! * (1 - dent * 0.10))
        .setPosition(at[0]! * (1 - dent * 0.055), at[1]! - dent * (glass ? 0.015 : 0.06),
          at[2]! * (1 - (front ? dent * 0.085 : 0)));
      shell.setMatrixAt(index, matrix);
      color.setHex(tint);
      if (glass) color.lerp(new Color(0x9cadab), condition.parts.glass);
      else color.multiplyScalar(1 - Math.max(dent * 0.50, light ? condition.parts.lights * 0.86 : 0));
      shell.setColorAt(index, color);
    }
    shell.instanceMatrix.needsUpdate = true;
    shell.instanceColor!.needsUpdate = true;
    for (const [index, { x, z, side }] of axles.entries()) {
      const flatten = condition.parts.tyres * condition.panels[side];
      matrix.makeScale(1 + flatten * 0.12, 1 - flatten * 0.36, 1 - flatten * 0.12)
        .setPosition(x, 0.29 - flatten * 0.08, z);
      wheels.setMatrixAt(index, matrix);
    }
    wheels.instanceMatrix.needsUpdate = true;
  }
  const spinMatrix=new Matrix4();
  function roll(spin:number,states?:import("./vehicle-physics").Motor["telemetry"]["wheels"],damage?:Condition){
    for(const [i,{x,z,side}] of axles.entries()){
      const w=states?.[i],flat=damage?damage.parts.tyres*damage.panels[side]:0;
      matrix.makeRotationY(w?.steer??0).multiply(spinMatrix.makeRotationX(-(w?.spin??spin)))
        .multiply(spinMatrix.makeScale(1+flat*.12,1-flat*.24,1-flat*.24)).setPosition(x,.32+(w?.compression??0)-flat*.076,z);
      wheels.setMatrixAt(i,matrix);
    }
    wheels.instanceMatrix.needsUpdate=true;
  }
  return { body, length, wear, roll };
}
