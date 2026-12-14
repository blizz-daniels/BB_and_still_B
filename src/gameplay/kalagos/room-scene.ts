import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Vector3,
} from "three";
import type { RigidBody } from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { Point } from "../../world/world-blueprint";
import { floorTop, fromBuilding, roomCeiling, wallThickness } from "./buildings";
import type { BuildingSite, LocalPosition } from "./buildings";
import { activeUtilities } from "./property-store";
import type { PropertyEdit, PropertyState } from "./property-store";

interface RoomPiece {
  size: LocalPosition;
  at: LocalPosition;
  color: number;
  solid?: boolean;
}

type FixtureKind = Extract<PropertyEdit, { kind: "electricity" | "tap" | "chair" }>["kind"];
export interface RoomFixture { kind: FixtureKind; at: Point }

const wood = 0x8d5738;
const cream = 0xf1d5a7;
const brass = 0xd3a154;
const teal = 0x366a65;
const iron = 0x4d625a;
const chairSlots = [[-1.55, -0.88], [-2.65, 1.42]] as const;

function furniture(size: LocalPosition, at: LocalPosition, color: number, solid = false): RoomPiece {
  return { size, at, color, solid };
}

function instancePieces(parent: Group, pieces: readonly RoomPiece[]) {
  const geometry = new BoxGeometry(1, 1, 1);
  const material = new MeshStandardMaterial({ roughness: 0.88 });
  const mesh = new InstancedMesh(geometry, material, pieces.length);
  const matrix = new Matrix4();
  const paint = new Color();
  for (const [i, part] of pieces.entries()) {
    matrix.makeScale(...part.size).setPosition(...part.at);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, paint.setHex(part.color));
  }
  mesh.computeBoundingSphere();
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function floor(width: number, depth: number, tile: boolean): RoomPiece[] {
  const pieces: RoomPiece[] = [];
  const rows = tile ? 9 : 10;
  const columns = tile ? 12 : 4;
  const w = (width - 0.20) / columns;
  const d = (depth - 0.20) / rows;
  const colors = tile ? [0xad9170, 0xd2b991, 0xc2a883] : [0xa76e48, 0xb78053, 0xb4784e, 0x9f6948];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      pieces.push(furniture([w - 0.012, 0.015, d - 0.011],
        [(column + 0.5) * w - (width - 0.20) / 2, floorTop + 0.005, (row + 0.5) * d - (depth - 0.20) / 2],
        colors[(column + row * 3) % colors.length]!));
    }
  }
  return pieces;
}

function homePieces(): RoomPiece[] {
  return [
    furniture([2.75, 0.022, 2.22], [-1.45, 0.18, 0.08], 0x934635),
    furniture([2.49, 0.024, 1.97], [-1.45, 0.188, 0.08], 0xb56549),
    ...[-0.54, 0, 0.54].map((z) => furniture([2.36, 0.012, 0.07], [-1.45, 0.208, z + 0.08], cream)),
    furniture([0.78, 0.41, 2.18], [-3.23, 0.36, -0.68], teal, true),
    furniture([0.20, 0.69, 2.17], [-3.53, 0.79, -0.68], 0x2d5752),
    furniture([0.64, 0.17, 0.46], [-3.23, 0.64, -1.48], 0xc39357),
    furniture([0.52, 0.17, 0.40], [-3.20, 0.65, -0.91], cream),
    furniture([0.80, 0.41, 0.61], [-1.95, 0.36, 0.14], wood, true),
    furniture([0.95, 0.075, 0.69], [-1.95, 0.59, 0.14], 0xbb8756),
    furniture([0.25, 0.05, 0.20], [-1.82, 0.659, 0.19], teal),
    furniture([0.29, 0.06, 0.23], [-1.94, 0.626, 0.10], cream),
    furniture([1.51, 0.34, 1.91], [2.54, 0.32, -1.51], wood, true),
    furniture([1.44, 0.18, 1.83], [2.54, 0.58, -1.51], cream),
    furniture([1.42, 0.064, 1.18], [2.54, 0.70, -1.18], 0x719087),
    furniture([0.78, 0.095, 0.35], [2.54, 0.73, -2.16], 0xe3bc83),
    furniture([0.19, 1.76, 1.21], [1.45, 1.03, -2.06], wood, true),
    ...[0.67, 0.94, 1.22, 1.52].map((y) => furniture([0.23, 0.041, 1.17], [1.44, y, -2.06], brass)),
    furniture([1.58, 1.26, 0.48], [-1.93, 0.79, -2.46], wood, true),
    furniture([1.45, 0.61, 0.036], [-1.93, 0.84, -2.21], 0x53776d),
    furniture([0.62, 0.66, 0.54], [3.20, 0.48, -0.07], 0xa46544),
    furniture([1.27, 1.18, 0.05], [-2.50, 1.51, 2.62], 0x946147),
    furniture([1.16, 1.04, 0.065], [-2.50, 1.51, 2.58], 0xa8bda7),
    furniture([0.063, 1.04, 0.072], [-2.50, 1.51, 2.53], wood),
    ...[-0.42, 0.42].map((x) => furniture([0.24, 1.16, 0.10], [-2.50 + x, 1.49, 2.49], cream)),
  ];
}

function shopPieces(): RoomPiece[] {
  const pieces: RoomPiece[] = [
    furniture([2.60, 0.80, 0.62], [1.87, 0.55, -0.42], teal, true),
    furniture([2.65, 0.105, 0.72], [1.87, 1.00, -0.42], wood),
    furniture([2.29, 0.12, 0.026], [1.87, 0.72, -0.097], brass),
    furniture([0.38, 0.12, 0.36], [0.98, 1.12, -0.49], iron),
    furniture([0.32, 0.20, 0.09], [0.97, 1.27, -0.56], 0x27352e),
    furniture([0.15, 0.30, 0.72], [0.19, 0.35, -0.73], wood, true),
    furniture([0.61, 1.94, 3.78], [-2.96, 1.12, 0.03], 0x761f23, true),
    furniture([5.52, 1.96, 0.48], [0.06, 1.13, -2.07], teal, true),
    furniture([1.32, 0.47, 0.54], [-2.64, 0.40, 1.55], wood),
  ];
  const colors = [0xa55343, 0xe3ae5b, 0x6e965e, 0xf3deb0, 0x688d8b];
  for (const [row, y] of [0.46, 0.85, 1.22, 1.61].entries()) {
    pieces.push(furniture([5.58, 0.052, 0.77], [0.06, y, -1.96], cream));
    pieces.push(furniture([0.86, 0.052, 3.78], [-2.83, y, 0.03], wood));
    for (let box = 0; box < 14; box++) {
      const height = 0.16 + (row + box) % 3 * 0.043;
      const color = colors[(box + row * 2) % colors.length]!;
      pieces.push(furniture([0.24, height, 0.22], [-2.39 + box * 0.36, y + height / 2 + 0.035, -1.69], color));
      if (box < 9) pieces.push(furniture([0.23, height, 0.26], [-2.45, y + height / 2 + 0.035, -1.40 + box * 0.35], color));
    }
  }
  return pieces;
}

function paintedSign(root: Group, residence: boolean, back: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 144;
  const ink = canvas.getContext("2d");
  if (!ink) return;
  ink.fillStyle = residence ? "#623e38" : "#25493e";
  ink.fillRect(0, 0, canvas.width, canvas.height);
  ink.strokeStyle = "#d7ac6a";
  ink.lineWidth = 5;
  ink.strokeRect(8, 8, 368, 128);
  ink.fillStyle = "#f2dcad";
  ink.textAlign = "center";
  ink.font = "bold 38px 'Segoe UI', sans-serif";
  ink.fillText(residence ? "KALA STATE" : "ADE PROVISIONS", 192, 72, 336);
  ink.font = "bold 16px 'Segoe UI', sans-serif";
  ink.fillText(residence ? "THE STATE OF OPPORTUNITY" : "MARKET AVENUE · KALAGOS", 192, 108, 330);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const sign = new Mesh(new PlaneGeometry(residence ? 1.15 : 1.96, residence ? 0.46 : 0.44), new MeshBasicMaterial({ map }));
  sign.position.set(residence ? -1.94 : 0.25, residence ? 1.91 : 2.24, -back + 0.24);
  root.add(sign);
}

export function createRoomScene(site: BuildingSite, physics: PhysicsWorld, state: PropertyState, scene: Group) {
  const { plan } = site;
  const residence = plan.use === "Residence";
  const root = new Group();
  root.name = plan.name;
  root.position.set(site.at[0], site.elevation, site.at[1]);
  root.rotation.y = site.yaw;
  root.scale.setScalar(site.scale);
  const fixtures: RoomFixture[] = [
    { kind: "electricity", at: [0.72, plan.depth / 2 - 0.50] },
    { kind: "tap", at: [residence ? 2.76 : 2.13, residence ? 1.51 : 1.24] },
  ];
  const sinkX = residence ? 3.31 : 2.76;
  const sinkZ = residence ? 1.52 : 1.14;
  const plaster = residence ? 0xddc7a1 : 0xd1cfa8;
  const baseboard = residence ? 0x936747 : 0x557468;
  const rear = -plan.depth / 2 + wallThickness + 0.02;
  const pieces = [
    ...floor(plan.width, plan.depth, !residence),
    ...(residence ? homePieces() : shopPieces()),
    furniture([plan.width - 0.38, 2.46, 0.033], [0, 1.42, rear], plaster),
    furniture([plan.width - 0.40, 0.14, 0.061], [0, 0.26, rear + 0.029], baseboard),
    ...[-1, 1].flatMap((side) => {
      const x = side * (plan.width / 2 - wallThickness - 0.02);
      return [
        furniture([0.033, 2.46, plan.depth - 0.36], [x, 1.42, 0], plaster),
        furniture([0.061, 0.14, plan.depth - 0.38], [x - side * 0.028, 0.26, 0], baseboard),
      ];
    }),
    furniture([0.16, 0.22, 0.055], [0.72, 1.40, plan.depth / 2 - 0.208], cream),
    furniture([0.09, 0.11, 0.045], [0.72, 1.41, plan.depth / 2 - 0.244], brass),
    furniture([0.63, 0.75, 0.71], [sinkX, 0.53, sinkZ], residence ? wood : teal, true),
    furniture([0.68, 0.10, 0.77], [sinkX, 0.94, sinkZ], cream),
    furniture([0.43, 0.025, 0.43], [sinkX, 1.00, sinkZ + 0.056], iron),
    furniture([0.050, 0.21, 0.05], [sinkX, 1.09, sinkZ - 0.14], iron),
    furniture([0.05, 0.055, 0.17], [sinkX, 1.18, sinkZ - 0.069], iron),
    furniture([residence ? 0.51 : 1.25, 0.10, 0.44], [0, roomCeiling - 0.15, -0.32], wood),
  ];
  instancePieces(root, pieces);
  paintedSign(root, residence, plan.depth / 2);

  const blocks: RigidBody[] = [];
  const placementRotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), site.yaw);
  for (const piece of pieces) {
    if (piece.solid) blocks.push(physics.addBox(new Vector3(...fromBuilding(site, piece.at)),
      new Vector3(...piece.size).multiplyScalar(site.scale), placementRotation));
  }
  const bulbMaterial = new MeshBasicMaterial({ color: 0xeac781 });
  const bulb = new Mesh(new BoxGeometry(residence ? 0.32 : 1.12, 0.075, 0.29), bulbMaterial);
  bulb.position.set(0, roomCeiling - 0.22, -0.32);
  const lamp = new PointLight(residence ? 0xffd3a5 : 0xeef4db, residence ? 37 : 43, 8);
  lamp.position.set(0, roomCeiling - 0.30, -0.32);
  const tap = new Mesh(new CylinderGeometry(0.025, 0.014, 0.16, 8), new MeshBasicMaterial({ color: 0x8bd6d8 }));
  tap.position.set(sinkX, 1.083, sinkZ + 0.004);
  root.add(bulb, lamp, tap);

  const chair = new Group();
  let chairCollider: RigidBody | undefined;
  if (residence) {
    const [x, z] = chairSlots[state.chairSlot];
    instancePieces(chair, [
      furniture([0.59, 0.42, 0.52], [0, 0.37, 0], 0xb38053),
      furniture([0.54, 0.12, 0.49], [0, 0.63, 0], 0xa6543d),
      furniture([0.59, 0.48, 0.16], [0, 0.83, -0.20], wood),
      furniture([0.49, 0.31, 0.052], [0, 0.86, -0.11], 0xa6543d),
    ]);
    chairCollider = physics.addBox(new Vector3(...fromBuilding(site, [x, 0.56, z])),
      new Vector3(0.63, 0.83, 0.60).multiplyScalar(site.scale), placementRotation);
    blocks.push(chairCollider);
    fixtures.push({ kind: "chair", at: [x, z] });
    root.add(chair);
  }
  scene.add(root);

  function apply(next: PropertyState) {
    const lights = activeUtilities(plan, next);
    lamp.visible = lights.powered;
    bulbMaterial.color.setHex(lights.powered ? 0xffe5aa : 0x7c7860);
    tap.visible = lights.runningWater;
    if (chairCollider) {
      const [x, z] = chairSlots[next.chairSlot];
      chair.position.set(x, 0, z);
      chairCollider.setTranslation(new Vector3(...fromBuilding(site, [x, 0.56, z])), true);
      fixtures[2] = { kind: "chair", at: [x, z] };
    }
  }

  apply(state);
  return {
    fixtures,
    apply,
    chairDestination(slot: 0 | 1): Point { return chairSlots[slot]; },
    dispose() {
      root.removeFromParent();
      for (const body of blocks) physics.world.removeRigidBody(body);
      disposeMeshScene(root);
    },
  };
}
