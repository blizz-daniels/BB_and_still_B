import { Balance } from "../physics/balance";
import { landing } from "../physics/impact";
import { createLead } from "../kalagun/cast/model";
import { perform } from "../kalagun/cast/performance";
import { steer, forwardStep } from "../kalagun/cast/facing";
import { stride } from "../kalagun/cast/stride";
import { MathUtils, Vector3 } from "three";
import { characterFootOffset } from "../../engine/physics/physics-world";
import type { CharacterMotion, PhysicsWorld } from "../../engine/physics/physics-world";
import { createGripSolver, type Grip } from "./grips";
import type { Gait, Gesture } from "./locomotion";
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
    momentum?: boolean;
  },
) {
  const secondSpawn = layout?.secondSpawn ?? firstSpawn.clone().add(new Vector3(1.35, 0, -0.42));
  let active: ProtagonistId = "charles";
  let airborneGrace = 0.12;
  const cameraSubject = new Vector3();
  const transitionStart = new Vector3();
  let transition = 1;

  function makeActor(id: ProtagonistId, spawn: Vector3) {
    const model = createLead(id, wardrobe[id]);
    const balance = layout?.momentum ? new Balance(physics, model.root) : undefined;
    const animation = perform(model.root, id === "charles" ? 0.22 : 1.54);
    const inertia = layout?.momentum ? stride(animation.react) : undefined;
    const hands = createGripSolver(model.rig);
    const previous = spawn.clone();
    const position = spawn.clone();
    const motor = id === "charles" ? physics.primary : physics.addCharacter(spawn);
    const standingYaw = (layout?.heading ?? 0) + (id === "charles" ? 0 : -0.25);
    let heading = standingYaw;
    let speed = 0;
    const control = {x:0,z:0,gaze:0,aim:0};
    const travel = {
      x: 0,
      z: 0,
      terrain(x: number, z: number, y: number) {
        const hit = physics.firstFixedHit({ x, z, y: y + 0.32 }, { x: 0, y: -1, z: 0 }, 0.82);
        return hit === undefined ? undefined : y + 0.32 - hit;
      },
    };

    function snap() {
      inertia?.reset();
      travel.x = travel.z = control.x = control.z = control.gaze = 0;
      const at = motor.body.translation();
      position.set(at.x, at.y, at.z);
      previous.copy(position);
      model.root.position.copy(position).y -= characterFootOffset;
    }
    function strike(x: number, z: number) {
      const strength = Math.hypot(x, z);
      if (motor.isSeated) return;
      if (!balance || strength < 3.55) {
        if (!balance?.active) inertia?.strike(x, z);
        return;
      }
      hands.release();
      balance.hit({ x: x / strength, z: z / strength, strength }, new Vector3(travel.x, 0, travel.z));
      motor.suspend(true);
      inertia?.reset();
    }
    function release() {
      if (balance?.active) {
        balance.reset();
        motor.suspend(false);
        animation.reset();
      }
    }
    snap();
    model.root.rotation.y = heading;
    animation.reset();

    return {
      root: model.root,
      motor,
      inertia,
      dress: model.dress,
      strike,
      get down() {
        return !!balance?.active;
      },
      physicsPose(seconds: number) {
        if (!balance?.active) return;
        balance.step(seconds);
        motor.move(balance.feet.clone().add(new Vector3(0, characterFootOffset, 0)));
        if (!balance.active) {
          motor.suspend(false);
          animation.reset();
          inertia?.reset();
          heading = Math.atan2(
            2 * (model.root.quaternion.w * model.root.quaternion.y),
            1 - 2 * model.root.quaternion.y ** 2,
          );
          model.root.rotation.set(0, heading, 0);
          speed = 0;
          snap();
        }
      },
      seat(seated: boolean, at: Vector3, yaw: number) {
        release();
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
      drive(seconds: number, command: CharacterMotion) {
        if (motor.isSeated || balance?.active) return command;
        if (inertia) {
          const next = inertia.travel(seconds,command,motor.isGrounded,heading);
          heading = next.heading;
          control.gaze = next.lead;
          return next.motion;
        }
        const next = steer(heading, command, seconds);
        heading = next.heading;
        control.gaze = next.lead;
        return forwardStep(command,heading,next.gain);
      },
      afterStep(seconds: number, motion?: CharacterMotion) {
        previous.copy(position);
        const at = motor.body.translation();
        position.set(at.x, at.y, at.z);
        travel.x = (position.x - previous.x) / seconds;
        travel.z = (position.z - previous.z) / seconds;
        if (balance?.active) return;
        if (balance && motor.landingSpeed > 5.45) {
          const strength = landing(motor.landingSpeed);
          if (strength >= 3.55) {
            model.root.position.copy(position).y -= characterFootOffset;
            strike(-strength * Math.sin(heading), -strength * Math.cos(heading));
            return;
          }
        }
        if (!motor.isSeated) inertia?.resolved(travel.x, travel.z, motor.isGrounded);
        const movement = Math.hypot(travel.x, travel.z);
        speed = MathUtils.damp(speed, movement, movement === 0 ? 23 : 17, seconds);
        control.x = motion?.x ?? 0;
        control.z = motion?.z ?? 0;
        if (inertia?.recoiling && motion && movement>0.06) heading = Math.atan2(motion.x,motion.z);
      },
      draw(alpha: number, seconds: number, cue?: PoseCue) {
        if (balance?.active) {
          model.root.userData.motion = balance.state === "recover" ? "Rise" : "Down";
          return;
        }
        model.root.position.lerpVectors(previous, position, alpha).y -= characterFootOffset;
        model.root.rotation.y = heading;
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
          false,
          motor.isSeated ? undefined : { ...travel, control },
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
        release();
        hands.release();
        motor.move(spawn);
        snap();
        speed = 0;
        heading = standingYaw;
        model.root.rotation.y = heading;
        animation.reset();
      },
      dispose() {
        release();
        animation.dispose();
      },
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
      actors[id].strike(x, z);
    },
    get down() {
      return actors[active].down;
    },
    step(seconds: number, motion: CharacterMotion) {
      airborneGrace = Math.max(0, airborneGrace - seconds);
      const lead = actors[active],
        friend = actors[active === "charles" ? "reggie" : "charles"];
      const walk = lead.drive(seconds, motion);
      const coast = friend.inertia?.advance(seconds, { x: 0, z: 0, jump: false }, friend.motor.isGrounded);
      lead.physicsPose(seconds);
      friend.physicsPose(seconds);
      physics.step(seconds, walk, lead.motor, coast);
      lead.afterStep(seconds, walk);
      friend.afterStep(seconds, coast);
    },
    draw(alpha: number, seconds: number, reducedMotion: boolean, cues?: Partial<Record<ProtagonistId, PoseCue>>) {
      for (const id of protagonistIds) actors[id].draw(alpha, seconds, cues?.[id]);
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
