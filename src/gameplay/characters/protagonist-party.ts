import { createLead } from "../kalagun/cast/model";
import { perform } from "../kalagun/cast/performance";
import { stride } from "../kalagun/cast/stride";
import { MathUtils, Vector3 } from "three";
import { characterFootOffset } from "../../engine/physics/physics-world";
import type { CharacterMotion, PhysicsWorld } from "../../engine/physics/physics-world";
import { animateProtagonist } from "./locomotion";
import { createGripSolver, type Grip } from "./grips";
import { protagonistLocomotion, protagonistGestures } from "./protagonist-hands";
import type { Gait, Gesture } from "./locomotion";
import { createProtagonistModel } from "./protagonist-model";
import { protagonistIds } from "./protagonist-definitions";
import type { ProtagonistId, Wardrobe } from "./protagonist-definitions";

export interface PoseCue {
  gesture?: Gesture;
  grip?: Grip;
  phase?: number;
}
export interface ProtagonistSample {
  active: ProtagonistId;
  actors: Record<ProtagonistId, { x: number; y: number; z: number; heading: number; gait: Gait }>;
}

export function createProtagonistParty(
  physics: PhysicsWorld,
  firstSpawn: Vector3,
  wardrobe: Wardrobe,
  layout?: {
    secondSpawn: Vector3;
    heading: number;
    creator?: boolean;
  },
) {
  const secondSpawn = layout?.secondSpawn ?? firstSpawn.clone().add(new Vector3(1.35, 0, -0.42));
  let active: ProtagonistId = "charles";
  let airborneGrace = 0.12;
  const cameraSubject = new Vector3();
  const transitionStart = new Vector3();
  let transition = 1;

  function makeActor(id: ProtagonistId, spawn: Vector3) {
    const model = layout?.creator ? createLead(id, wardrobe[id]) : createProtagonistModel(id, wardrobe[id]);
    const performance = layout?.creator ? perform(model.root, id === "charles" ? 0.22 : 1.54) : undefined;
    const inertia = performance && stride(performance.react);
    const animation =
      performance ??
      animateProtagonist(model.root, id === "charles" ? 0.22 : 1.54, protagonistLocomotion, protagonistGestures);
    const hands = createGripSolver(model.rig);
    const previous = spawn.clone();
    const position = spawn.clone();
    const motor = id === "charles" ? physics.primary : physics.addCharacter(spawn);
    const standingYaw = (layout?.heading ?? 0) + (id === "charles" ? 0 : -0.25);
    let heading = standingYaw;
    let speed = 0;

    function snap() {
      inertia?.reset();
      const at = motor.body.translation();
      position.set(at.x, at.y, at.z);
      previous.copy(position);
      model.root.position.copy(position).y -= characterFootOffset;
    }
    snap();
    model.root.rotation.y = heading;
    animation.reset();

    return {
      root: model.root,
      motor,
      inertia,
      dress: model.dress,
      seat(seated: boolean, at: Vector3, yaw: number) {
        if (motor.isSeated && !seated) {
          hands.release();
          animation.reset();
        }
        motor.setSeated(seated, at);
        snap();
        speed = 0;
        heading = yaw;
        model.root.rotation.y = yaw;
      },
      afterStep(seconds: number, motion?: CharacterMotion) {
        previous.copy(position);
        const at = motor.body.translation();
        position.set(at.x, at.y, at.z);
        if (!motor.isSeated)
          inertia?.resolved(
            (position.x - previous.x) / seconds,
            (position.z - previous.z) / seconds,
            motor.isGrounded,
          );
        const movement = Math.hypot(position.x - previous.x, position.z - previous.z) / seconds;
        speed = MathUtils.damp(speed, movement, movement === 0 ? 23 : 17, seconds);
        if (motion && (motion.x || motion.z) && movement > 0.06)
          heading = inertia?.recoiling ? Math.atan2(motion.x, motion.z) : Math.atan2(-motion.x, -motion.z);
      },
      draw(alpha: number, seconds: number, reducedMotion: boolean, cue?: PoseCue) {
        model.root.position.lerpVectors(previous, position, alpha).y -= characterFootOffset;
        const current = model.root.rotation.y;
        const turn = MathUtils.euclideanModulo(heading - current + Math.PI, 2 * Math.PI) - Math.PI;
        model.root.rotation.y = reducedMotion ? heading : current + turn * (1 - Math.exp(-14 * seconds));
        const grounded = motor.isGrounded || airborneGrace > 0;
        hands.release();
        let posture = motor.isSeated ? "Sit" : cue?.gesture;
        if (posture === "Reach" && (!grounded || speed > 0.3)) posture = undefined;
        animation.update(
          seconds,
          speed,
          grounded || motor.isSeated,
          posture === "Carry" && (!grounded || speed < 0.19 || speed >= 3.9) ? undefined : posture,
          cue?.phase,
        );
        if (cue?.grip) hands.apply(cue.grip);
      },
      sample() {
        return {
          x: position.x,
          y: position.y,
          z: position.z,
          heading: model.root.rotation.y,
          gait: animation.gait,
        };
      },
      reset() {
        hands.release();
        motor.move(spawn);
        snap();
        speed = 0;
        heading = standingYaw;
        model.root.rotation.y = heading;
        animation.reset();
      },
      dispose: animation.dispose,
    };
  }

  const actors = {
    charles: makeActor("charles", firstSpawn),
    reggie: makeActor("reggie", secondSpawn),
  };
  const roots = protagonistIds.map((id) => actors[id].root);
  cameraSubject.copy(firstSpawn);

  function select(id: ProtagonistId) {
    if (active === id) return;
    transitionStart.copy(cameraSubject);
    transition = 0;
    active = id;
  }

  return {
    roots,
    select,
    toggle() {
      select(active === "charles" ? "reggie" : "charles");
    },
    configure(value: Wardrobe) {
      for (const id of protagonistIds) actors[id].dress(value[id]);
    },
    strike(id: ProtagonistId, x: number, z: number) {
      if (!actors[id].motor.isSeated) actors[id].inertia?.strike(x, z);
    },
    step(seconds: number, motion: CharacterMotion) {
      airborneGrace = Math.max(0, airborneGrace - seconds);
      const lead = actors[active],
        friend = actors[active === "charles" ? "reggie" : "charles"];
      const walk = lead.inertia?.advance(seconds, motion, lead.motor.isGrounded) ?? motion;
      const coast = friend.inertia?.advance(seconds, { x: 0, z: 0, jump: false }, friend.motor.isGrounded);
      physics.step(seconds, walk, lead.motor, coast);
      lead.afterStep(seconds, walk);
      friend.afterStep(seconds, coast);
    },
    draw(alpha: number, seconds: number, reducedMotion: boolean, cues?: Partial<Record<ProtagonistId, PoseCue>>) {
      for (const id of protagonistIds) actors[id].draw(alpha, seconds, reducedMotion, cues?.[id]);
      transition = reducedMotion ? 1 : Math.min(1, transition + seconds / 0.42);
      const eased = MathUtils.smoothstep(transition, 0, 1);
      cameraSubject.lerpVectors(transitionStart, actors[active].root.position, eased).y +=
        characterFootOffset * eased;
      return cameraSubject;
    },
    sample(): ProtagonistSample {
      return { active, actors: { charles: actors.charles.sample(), reggie: actors.reggie.sample() } };
    },
    seat(id: ProtagonistId, seated: boolean, at: Vector3, yaw: number) {
      actors[id].seat(seated, at, yaw);
    },
    motor(id: ProtagonistId) {
      return actors[id].motor;
    },
    seatActive(seated: boolean, at: Vector3, yaw: number) {
      actors[active].seat(seated, at, yaw);
    },
    get activeMotor() {
      return actors[active].motor;
    },
    get activeRoot() {
      return actors[active].root;
    },
    reset() {
      for (const id of protagonistIds) actors[id].reset();
      airborneGrace = 0.12;
      transition = 1;
      const selection = actors[active].sample();
      cameraSubject.set(selection.x, selection.y, selection.z);
    },
    dispose() {
      for (const id of protagonistIds) actors[id].dispose();
    },
  };
}

export type ProtagonistParty = ReturnType<typeof createProtagonistParty>;
