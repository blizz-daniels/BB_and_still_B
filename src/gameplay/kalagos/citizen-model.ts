import { BoxGeometry, Group, Matrix4, MeshStandardMaterial, SkinnedMesh, SphereGeometry } from "three";
import { createHumanoidRig } from "../characters/humanoid-rig";
import type { Joint } from "../characters/humanoid-rig";
import { animateProtagonist } from "../characters/locomotion";
import { SkinBuilder } from "../characters/skin-builder";
import type { CitizenDefinition } from "./residents";

type Size = readonly [number, number, number];

export function createCitizen(person: Pick<CitizenDefinition, "name" | "appearance">, phase: number) {
  const { appearance } = person;
  const rig = createHumanoidRig(0.95 + (appearance.height - 1) * 1.4);
  const builder = new SkinBuilder(rig);
  const surface = new MeshStandardMaterial({ vertexColors: true, roughness: 0.89 });
  const transform = new Matrix4();

  function piece(at: Size, size: Size, tone: number, bone: Joint, round = true) {
    const geometry = round ? new SphereGeometry(0.5, 8, 6) : new BoxGeometry(1, 1, 1);
    builder.append(geometry, surface, transform.makeScale(...size).setPosition(...at), bone, tone);
  }

  piece([0, 1.17, 0], [0.397, 0.55, 0.222], appearance.shirt, "chest");
  piece([0, 1.08, -0.013], [0.36, 0.10, 0.222], appearance.trim, "spine");
  piece([0, 0.9, 0], [0.319, 0.27, 0.202], appearance.trousers, "pelvis");
  piece([0, 1.45, 0.006], [0.122, 0.159, 0.104], appearance.skin, "neck");
  piece([0, 1.65, 0], [0.294, 0.34, 0.268], appearance.skin, "head");
  piece([0, 1.61, -0.122], [0.064, 0.058, 0.064], appearance.skin, "head");
  piece([0, 1.566, -0.121], [0.084, 0.015, 0.014], 0x53362b, "head");
  for (const side of [-1, 1]) {
    piece([side * 0.141, 1.639, 0.007], [0.04, 0.074, 0.061], appearance.skin, "head");
    piece([side * 0.055, 1.656, -0.121], [0.058, 0.033, 0.018], 0xe9d8b3, "head");
    piece([side * 0.054, 1.656, -0.132], [0.019, 0.024, 0.013], 0x211b18, "head");
    const letter = side < 0 ? "L" : "R";
    piece([side * 0.213, 1.25, 0], [0.140, 0.256, 0.151], appearance.shirt, `shoulder${letter}`);
    piece([side * 0.229, 1.106, -0.006], [0.096, 0.25, 0.101], appearance.skin, `elbow${letter}`);
    piece([side * 0.245, 0.944, -0.016], [0.084, 0.089, 0.072], appearance.skin, `hand${letter}`);
    piece([side * 0.101, 0.707, 0], [0.145, 0.455, 0.143], appearance.trousers, `hip${letter}`);
    piece([side * 0.101, 0.338, 0], [0.124, 0.438, 0.116], appearance.trousers, `knee${letter}`);
    piece([side * 0.101, 0.083, -0.028], [0.150, 0.118, 0.217], 0x41463f, `foot${letter}`);
    piece([side * 0.101, 0.033, -0.030], [0.155, 0.040, 0.225], 0xd3c19c, `foot${letter}`);
  }
  piece([0, 1.752, 0.021], [0.296, 0.180, 0.251], appearance.hair, "head");
  if (appearance.style === "twists") {
    for (const x of [-0.09, -0.031, 0.03, 0.089]) {
      piece([x, 1.817 + (0.1 - Math.abs(x)) * 0.22, -0.005], [0.089, 0.112, 0.11], appearance.hair, "head");
    }
  } else if (appearance.style === "headwrap") {
    piece([0.055, 1.833, 0.043], [0.158, 0.108, 0.146], appearance.hair, "head");
    piece([0, 1.737, -0.091], [0.256, 0.052, 0.113], appearance.trim, "head");
  } else if (appearance.style === "cap") {
    piece([0, 1.745, -0.114], [0.264, 0.043, 0.185], appearance.hair, "head");
  }

  const root = new Group();
  root.name = person.name;
  const { geometry } = builder.finish();
  const body = new SkinnedMesh(geometry, surface);
  body.add(rig.root);
  root.add(body);
  root.updateMatrixWorld(true);
  body.bind(rig.skeleton);
  if (geometry.boundingSphere) {
    body.boundingSphere = geometry.boundingSphere.clone();
    body.boundingSphere.radius += 0.34;
  }
  root.scale.setScalar(appearance.height);
  body.castShadow = true;
  const animation = animateProtagonist(root, phase);
  animation.reset();
  return { root, animate: (seconds: number, pace: number) => animation.update(seconds, pace * 1.25, true),
    dispose: animation.dispose };
}
