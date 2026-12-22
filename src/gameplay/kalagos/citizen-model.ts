import { createGripSolver } from "../characters/grips";
import { citizenRecipe, createSkin, type ResidentLook } from "../kalagun/cast/model";
import { perform } from "../kalagun/cast/performance";

// The creator builds both scheduled residents and asset-library previews. Occupation
// and vehicle seating affect the pose independently of the resident's identity.
export function createCitizen(person: ResidentLook, phase: number, seat?: "passenger") {
  const { name, appearance: a } = person;
  const driver = name === "Road 8 driver";
  const recipe = citizenRecipe(person);
  if (seat) Object.assign(recipe, { bag: 0, audio: 0 });
  const { root, rig } = createSkin(recipe, name);
  root.userData.assetId = person.assetId ?? person.id ?? "kalagun:" + name;
  if (person.number === undefined) root.scale.setScalar(a.height);
  const hands = driver ? createGripSolver(rig) : undefined;
  const animation = perform(root, phase);
  animation.reset();
  function animate(seconds: number, pace: number, speaking = false) {
    const gesture =
      driver || seat
        ? "Sit"
        : speaking
          ? "Talk"
          : pace > 0.11
            ? "Stroll"
            : name === "sodiq" || name === "dispatch" || a.kit === "tools" || a.kit === "site" || a.kit === "books"
              ? "Fold"
              : undefined;
    hands?.release();
    animation.update(seconds, pace, true, gesture);
    hands?.apply("wheel");
  }
  animate(0.2, 0);
  return { root, animate, dispose: animation.dispose };
}
