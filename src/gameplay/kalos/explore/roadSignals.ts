import * as T from "three";

// One dynamic batch for close traffic, one for damaged engines.
export function roadSignals(scene: T.Scene) {
  const lights = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ toneMapped: false }),
    192,
  );
  const smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0x49484a,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
    }),
    48,
  );
  const matrix = new T.Matrix4(),
    pos = new T.Vector3(),
    scale = new T.Vector3(),
    color = new T.Color();
  for (const group of [lights, smoke]) {
    group.count = 0;
    group.frustumCulled = false;
    scene.add(group);
  }
  let time = 0;
  return {
    begin(now: number) {
      time = now;
      lights.count = smoke.count = 0;
    },
    car(
      root: T.Group,
      w: number,
      h: number,
      l: number,
      front: number,
      turn: number,
      reverse: boolean,
      failure: number,
      disabled: boolean,
    ) {
      const hazards = disabled || failure > 0.84;
      const blink = time % 0.86 < 0.43;
      for (const side of [-1, 1]) {
        if (blink && (hazards || turn * side * front > 0.12)) {
          for (const end of [-1, 1]) {
            if (lights.count >= 192) break;
            pos
              .set(side * w * 0.416, h * 0.46, end * (l * 0.5 + 0.053))
              .applyQuaternion(root.quaternion)
              .add(root.position);
            lights.setColorAt(lights.count, color.setHex(0xffad24));
            lights.setMatrixAt(
              lights.count++,
              matrix.compose(
                pos,
                root.quaternion,
                scale.set(0.135, 0.116, 0.075),
              ),
            );
          }
        }
        if (reverse && lights.count < 192) {
          pos
            .set(w * 0.24 * side, h * 0.46, -front * (l * 0.5 + 0.05))
            .applyQuaternion(root.quaternion)
            .add(root.position);
          lights.setColorAt(lights.count, color.setHex(0xf3ffff));
          lights.setMatrixAt(
            lights.count++,
            matrix.compose(pos, root.quaternion, scale.set(0.135, 0.09, 0.075)),
          );
        }
      }
      if (failure > 0.49 || disabled) {
        for (let j = 0; j < 6 && smoke.count < 48; j++) {
          const t = (time * 0.59 + j / 6) % 1;
          pos
            .set(
              0.21 + Math.sin(t * 5) * 0.16,
              h * 0.55 + t * 1.65,
              front * l * 0.37,
            )
            .applyQuaternion(root.quaternion)
            .add(root.position);
          smoke.setMatrixAt(
            smoke.count++,
            matrix.compose(
              pos,
              root.quaternion,
              scale.setScalar(0.055 + Math.sin(t * Math.PI) * 0.24),
            ),
          );
        }
      }
    },
    end() {
      for (const mesh of [lights, smoke]) {
        mesh.visible = !!mesh.count;
        if (mesh.count) mesh.instanceMatrix.needsUpdate = true;
      }
      if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    },
    dispose() {
      for (const m of [lights, smoke]) {
        scene.remove(m);
        m.dispose();
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}
