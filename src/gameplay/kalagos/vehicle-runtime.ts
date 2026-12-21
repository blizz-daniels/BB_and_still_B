import { Group, Scene, Vector3 } from "three";
import { characterFootOffset } from "../../engine/physics/physics-world";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { CompiledWorld } from "../../world/compile-world";
import { distanceBetween } from "../../world/pedestrian-network";
import type { Point } from "../../world/world-blueprint";
import type { ProtagonistParty, ProtagonistSample } from "../characters/protagonist-party";
import { applyImpact, canDrive, conditionScore } from "../vehicles/vehicle-condition";
import type { Impact } from "../vehicles/vehicle-condition";
import { chassisHeight, createVehiclePhysics, parked, vehicleYaw } from "../vehicles/vehicle-physics";
import type { DriveInput } from "../vehicles/vehicle-physics";
import { buildVehicle } from "../vehicles/vehicle-model";
import type { createTrafficView } from "./traffic-view";
import { danfoStops, ownedVehicleIds, parkedVehicles, serviceBay, vehicleModels } from "./vehicle-definitions";
import type { OwnedVehicleId } from "./vehicle-definitions";
import { editVehicle, VehicleAccessError } from "./vehicle-store";
import type { VehicleEdit, VehicleRecords, VehicleStore } from "./vehicle-store";

export interface VehicleContext {
  mode: "nearby" | "driving" | "passenger" | "stop";
  title: string;
  detail: string;
  action?: string;
  service?: string;
  disabled?: boolean;
  speed?: number;
  fuel?: number;
  condition?: number;
  message?: string;
  id?: OwnedVehicleId;
}

export function openVehicles(scene: Scene, physics: PhysicsWorld, compiled: CompiledWorld, party: ProtagonistParty,
  traffic: ReturnType<typeof createTrafficView>, initial: VehicleRecords, store?: VehicleStore) {
  const root = new Group();
  scene.add(root);
  let storage = store;
  let seconds = 0;
  let notice = "";
  let noticeUntil = 0;
  let driving: OwnedVehicleId | undefined;
  let ride: { boardedAt: number; request: boolean } | undefined;
  let pendingCar: OwnedVehicleId | undefined;
  let disposed = false;
  const cameraAt = new Vector3();
  const cards = ownedVehicleIds.map((id) => {
    const model = vehicleModels[parkedVehicles[id].model];
    const { at, yaw } = initial[id].pose;
    const original = new Vector3(at[0], compiled.heightAt(at) + chassisHeight + 0.032, at[1]);
    const motor = createVehiclePhysics(physics.world, model, original, yaw);
    const view = buildVehicle(model.kind, model.color);
    view.body.name = model.assetId;
    view.wear(initial[id].condition);
    view.body.position.copy(original).y -= chassisHeight;
    view.body.rotation.y = yaw;
    root.add(view.body);
    return {
      id, model, motor, view, state: initial[id], at: original.clone(), previous: original,
      yaw, fuelUsed: 0, impacts: [] as Impact[], dirty: false, nextSave: 0, queue: Promise.resolve(),
    };
  });
  type Car = typeof cards[number];
  const carById = new Map(cards.map((car) => [car.id, car]));
  const selected = () => driving ? carById.get(driving) : undefined;
  const atPoint = (car: Car): Point => [car.at.x, car.at.z];
  const atService = (car: Car) => distanceBetween(atPoint(car), serviceBay.at) < serviceBay.radius;

  function feedback(message: string) {
    notice = message;
    noticeUntil = seconds + 5;
  }

  function flush(car: Car) {
    if (!car.dirty || pendingCar === car.id) return;
    car.dirty = false;
    const edit: VehicleEdit = {
      kind: "trip", pose: { at: atPoint(car), yaw: car.yaw }, fuelUsed: car.fuelUsed, impacts: car.impacts,
    };
    car.fuelUsed = 0;
    car.impacts = [];
    car.nextSave = seconds + 1.6;
    if (!storage) return;
    car.queue = car.queue.then(async () => {
      await storage?.edit(car.id, edit);
    }).catch(() => {
      storage = undefined;
      feedback("Vehicle changes apply for this visit. Local storage is unavailable.");
    });
  }

  async function updateRecord(car: Car, edit: VehicleEdit, message: string) {
    if (pendingCar) return;
    const baseline = car.state;
    flush(car);
    pendingCar = car.id;
    try {
      await car.queue;
      let state = editVehicle(baseline, edit);
      const writer = storage;
      try {
        if (writer) state = await writer.edit(car.id, edit);
      } catch (error) {
        if (error instanceof VehicleAccessError && writer) {
          const saved = (await writer.load())[car.id];
          car.state = { ...saved, condition: car.impacts.reduce(applyImpact, saved.condition),
            fuel: Math.max(0, saved.fuel - car.fuelUsed) };
          throw error;
        }
        storage = undefined;
      }
      if (disposed) return;
      car.state = { ...state, condition: car.impacts.reduce(applyImpact, state.condition),
        fuel: Math.max(0, state.fuel - car.fuelUsed) };
      car.view.wear(car.state.condition);
      feedback(storage ? message : `${message} Changes apply for this visit.`);
    } catch (error) {
      if (!disposed) feedback(error instanceof Error ? error.message : "Vehicle service is unavailable.");
    } finally {
      pendingCar = undefined;
      flush(car);
    }
  }

  function seat(at: Point, yaw: number, passenger: boolean) {
    const side = passenger ? 0.36 : -0.35;
    party.seatActive(true, new Vector3(at[0] + Math.cos(yaw) * side, compiled.heightAt(at) + 0.93,
      at[1] - Math.sin(yaw) * side), yaw);
  }

  function exit(at: Point, yaw: number, width: number, length: number) {
    const side = width * 0.5 + 0.62;
    for (const [x, z] of [[side, 0.24], [-side, 0.24], [0, length * 0.5 + 0.76]]) {
      const point: Point = [at[0] + Math.cos(yaw) * x! + Math.sin(yaw) * z!,
        at[1] - Math.sin(yaw) * x! + Math.cos(yaw) * z!];
      if (Math.abs(point[0]) > 43.4 || Math.abs(point[1]) > 35.4) continue;
      const position = new Vector3(point[0], compiled.heightAt(point) + characterFootOffset + 0.10, point[1]);
      if (!physics.canPlaceCharacter(position, party.activeMotor)) continue;
      party.seatActive(false, position, yaw);
      return true;
    }
    feedback("No clear space beside the vehicle.");
    return false;
  }

  function nearest(at: Point) {
    let best: Car | undefined;
    let distance = 3.15;
    for (const car of cards) {
      const current = distanceBetween(at, atPoint(car));
      if (current >= distance) continue;
      distance = current;
      best = car;
    }
    return best;
  }

  function showCar(car: Car, actor: ProtagonistSample["active"]): VehicleContext {
    const condition = conditionScore(car.state.condition);
    const fuel = Math.ceil(car.state.fuel * 100);
    const owned = car.state.owner === actor;
    const working = canDrive(car.state.condition, car.state.fuel);
    const stopped = car.motor.speed() < 0.55;
    const detail = car.state.owner === null ? "Unregistered vehicle" : `${car.state.owner === "charles" ? "Charles" : "Reggie"}’s vehicle`;
    const aboard = car.id === driving;
    const service = !pendingCar && owned && stopped
      ? atService(car) && (condition < 100 || fuel < 100) ? "Repair and refuel"
        : !aboard && !working ? "Tow to service bay" : undefined
      : undefined;
    return {
      id: car.id, mode: aboard ? "driving" : "nearby", title: car.model.name, detail, fuel, condition, service,
      speed: aboard ? Math.round(car.motor.speed() * 3.6) : undefined,
      action: aboard ? "Exit vehicle" : owned ? "Enter vehicle" : car.state.owner === null ? "Register vehicle" : undefined,
      disabled: !!pendingCar || !stopped || (!aboard && owned && !working),
      message: seconds < noticeUntil ? notice : !working ? "Vehicle needs service." : undefined,
    };
  }

  function context(sample: ProtagonistSample): VehicleContext | undefined {
    const car = selected();
    if (car) return showCar(car, sample.active);
    const bus = traffic.shuttle();
    if (ride) return {
      mode: "passenger", title: vehicleModels.danfo.name, detail: bus.stop?.name ?? `Next · ${bus.next}`,
      action: bus.stop ? "Alight" : ride.request ? undefined : "Request next stop",
      message: seconds < noticeUntil ? notice : ride.request ? "Stop requested." : undefined,
    };
    const actor = sample.actors[sample.active];
    const at: Point = [actor.x, actor.z];
    const stop = danfoStops.find((candidate) => distanceBetween(at, candidate.curb) < 2.7);
    if (stop && bus.stop?.name === stop.name && !bus.terminal) return {
      mode: "stop", title: stop.name, detail: "Danfo ready to board", action: "Board danfo",
      message: seconds < noticeUntil ? notice : undefined,
    };
    const nearby = nearest(at);
    if (nearby) return showCar(nearby, sample.active);
    return stop ? { mode: "stop", title: stop.name, detail: bus.terminal ? "Danfo terminus" : "Danfo stop" } : undefined;
  }

  function alight() {
    const bus = traffic.shuttle();
    if (!bus.stop || !exit(bus.at, bus.yaw, vehicleModels.danfo.width, vehicleModels.danfo.length)) return;
    ride = undefined;
    traffic.seatPassenger(false);
  }

  function action() {
    const sample = party.sample();
    const current = context(sample);
    if (!current?.action || current.disabled) return;
    if (current.mode === "passenger") {
      if (current.action === "Alight") alight();
      else if (ride) ride.request = true;
      return;
    }
    if (current.mode === "stop") {
      const bus = traffic.shuttle();
      if (!bus.stop || bus.terminal) return;
      ride = { boardedAt: bus.stop.distance, request: false };
      traffic.seatPassenger(true);
      seat(bus.at, bus.yaw, true);
      return;
    }
    const car = carById.get(current.id!);
    if (!car) return;
    if (driving) {
      if (exit(atPoint(car), car.yaw, car.model.width, car.model.length)) {
        driving = undefined;
        flush(car);
      }
    } else if (car.state.owner === sample.active) {
      driving = car.id;
      seat(atPoint(car), car.yaw, false);
    } else if (car.state.owner === null) {
      void updateRecord(car, { kind: "claim", actor: sample.active }, "Vehicle registered.");
    }
  }

  return {
    get riding() { return Boolean(driving || ride); },
    get heading() { return selected()?.yaw ?? traffic.shuttle().yaw; },
    get speed() { return selected()?.motor.speed() ?? 0; },
    get notice() { return seconds < noticeUntil ? notice : undefined; },
    context,
    action,
    service() {
      const sample = party.sample();
      const current = context(sample);
      const car = current?.id && carById.get(current.id);
      if (!car || !current.service) return;
      if (current.service === "Tow to service bay") {
        const at = serviceBay.at;
        const target = new Vector3(at[0], compiled.heightAt(at) + chassisHeight + 0.12, at[1]);
        const yaw = -Math.PI / 2;
        if (!car.motor.parkAt(target, yaw)) {
          feedback("The service bay is occupied.");
          return;
        }
        car.at.copy(target);
        car.previous.copy(target);
        car.yaw = yaw;
        car.dirty = true;
        flush(car);
        feedback("Vehicle towed to Kala Works.");
      } else {
        void updateRecord(car, { kind: "service", actor: sample.active }, "Vehicle repaired and refuelled.");
      }
    },
    prepare(dt: number, input: DriveInput) {
      seconds += dt;
      for (const car of cards) {
        car.motor.prepare(dt, car.id === driving && pendingCar !== car.id ? input : parked, car.state.condition, car.state.fuel);
      }
    },
    afterStep(dt: number, input: DriveInput) {
      for (const car of cards) {
        car.previous.copy(car.at);
        const position = car.motor.body.translation();
        car.at.set(position.x, position.y, position.z);
        const movement = Math.hypot(car.at.x - car.previous.x, car.at.z - car.previous.z);
        car.yaw = vehicleYaw(car.motor.body);
        const impact = car.motor.impact();
        if (impact) {
          car.state = { ...car.state, condition: applyImpact(car.state.condition, impact) };
          car.impacts.push(impact);
          car.view.wear(car.state.condition);
          car.dirty = true;
          if (car.id === driving) feedback(`${impact.zone[0]!.toUpperCase()}${impact.zone.slice(1)} impact`);
        }
        if (car.id === driving) {
          seat(atPoint(car), car.yaw, false);
          const moving = movement > 0.003;
          const use = (moving && input.forward !== 0 && pendingCar !== car.id ? 0.0024 : 0)
            + car.state.condition.parts.fuelSystem * 0.004;
          if (use && car.state.fuel > 0) {
            const burn = Math.min(car.state.fuel, use * dt);
            car.state.fuel -= burn;
            car.fuelUsed += burn;
          }
          car.dirty ||= moving || use > 0;
        } else if (movement > 0.01) car.dirty = true;
        if (seconds >= car.nextSave && (impact || car.motor.speed() < 0.35 || car.fuelUsed > 0.002)) flush(car);
      }
      if (ride) {
        const bus = traffic.shuttle();
        seat(bus.at, bus.yaw, true);
        if (bus.stop && bus.stop.distance !== ride.boardedAt && (ride.request || bus.terminal)) alight();
      }
    },
    draw(alpha: number) {
      for (const car of cards) {
        car.view.body.position.lerpVectors(car.previous, car.at, alpha).y -= chassisHeight;
        car.view.body.quaternion.copy(car.motor.body.rotation());
        car.view.roll(0,car.motor.telemetry.wheels,car.state.condition);
      }
      const car = selected();
      if (car) {
        cameraAt.copy(car.view.body.position);
        cameraAt.y += 0.76;
        return cameraAt;
      }
      if (ride) {
        const bus = traffic.shuttle();
        return cameraAt.set(bus.at[0], compiled.heightAt(bus.at) + 1.15, bus.at[1]);
      }
      return undefined;
    },
    pins() { return cards.map((car) => ({ at: atPoint(car), heading: car.yaw })); },
    checkpoint() { for (const car of cards) flush(car); },
    dispose() {
      disposed = true;
      for (const car of cards) {
        flush(car);
        car.motor.dispose();
      }
      root.removeFromParent();
      disposeMeshScene(root);
    },
  };
}
