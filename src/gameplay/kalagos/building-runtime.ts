import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import type { Scene } from "three";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { protagonists } from "../characters/protagonist-definitions";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import type { ProtagonistSample } from "../characters/protagonist-party";
import { doorHeight, doorWidth, floorTop, fromBuilding, inBuildingSpace, isInside, roomCeiling, wallThickness } from "./buildings";
import type { BuildingSite, LocalPosition, PropertyId } from "./buildings";
import { activeUtilities, applyPropertyEdit, hasBuildingAccess, PropertyAccessError } from "./property-store";
import type { PropertyEdit, PropertyRecords, PropertyStore } from "./property-store";
import type { createRoomScene, RoomFixture } from "./room-scene";

type Room = ReturnType<typeof createRoomScene>;
type Locations = ProtagonistSample["actors"];

interface BuildingVisit {
  site: BuildingSite;
  room?: Room;
  chairSlot?: 0 | 1;
  open: boolean;
  loading: boolean;
  door: ReturnType<typeof createDoor>;
}

export interface BuildingContext {
  name: string;
  indoors: boolean;
  tenure: string;
  action?: string;
  canInteract: boolean;
  message?: string;
  powered?: boolean;
  runningWater?: boolean;
}

interface NearbyAction {
  visit: BuildingVisit;
  label?: string;
  distance: number;
  run?: () => void;
}

const saveMessages: Record<PropertyEdit["kind"], string> = {
  register: "Residency saved.",
  electricity: "Light setting saved.",
  tap: "Tap setting saved.",
  chair: "Chair position saved.",
};

function createDoor(site: BuildingSite, physics: PhysicsWorld, parent: Group) {
  const { plan } = site;
  const height = doorHeight - 0.05;
  const width = doorWidth - 0.065;
  const front = plan.depth / 2 - wallThickness / 2;
  const hinge = plan.doorX - width / 2;
  const frame = new MeshStandardMaterial({ color: 0x714d39, roughness: 0.84 });
  const paint = new MeshStandardMaterial({ color: plan.doorColor, roughness: 0.83 });
  const panel = new MeshStandardMaterial({ color: 0x4a725f, roughness: 0.85 });
  const metal = new MeshStandardMaterial({ color: 0xe0b462, roughness: 0.38, metalness: 0.45 });
  const building = new Group();
  building.position.set(site.at[0], site.elevation, site.at[1]);
  building.rotation.y = site.yaw;
  building.scale.setScalar(site.scale);
  parent.add(building);
  const pivot = new Group();
  pivot.position.set(hinge, floorTop + 0.02, front);
  building.add(pivot);

  function box(group: Group, size: LocalPosition, position: LocalPosition, material: MeshStandardMaterial) {
    const mesh = new Mesh(new BoxGeometry(...size), material);
    mesh.position.set(...position);
    group.add(mesh);
  }

  for (const side of [-1, 1]) {
    box(building, [0.09, doorHeight + 0.06, 0.24],
      [plan.doorX + side * (doorWidth / 2 + 0.022), floorTop + doorHeight / 2, front], frame);
    box(pivot, [width - 0.12, 0.59, 0.028], [width / 2, height - 0.45, side * 0.049], panel);
    box(pivot, [width - 0.12, 0.57, 0.028], [width / 2, 0.48, side * 0.049], panel);
    box(pivot, [0.18, 0.038, 0.099], [width - 0.20, 0.95, side * 0.084], metal);
  }
  box(building, [doorWidth + 0.15, 0.09, 0.24], [plan.doorX, floorTop + doorHeight + 0.025, front], frame);
  box(pivot, [width, height, 0.081], [width / 2, height / 2, 0], paint);

  const initial = new Vector3(...fromBuilding(site, [plan.doorX, floorTop + 0.02 + height / 2, front]));
  const position = new Vector3();
  const rotation = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const body = physics.addBox(initial, new Vector3(width, height, 0.092).multiplyScalar(site.scale),
    rotation.setFromAxisAngle(up, site.yaw));

  return {
    move(open: boolean, seconds: number) {
      const target = open ? Math.PI * 0.54 : 0;
      const difference = target - pivot.rotation.y;
      if (Math.abs(difference) < 0.001) return;
      const angle = pivot.rotation.y + Math.sign(difference) * Math.min(Math.abs(difference), seconds * 4.7);
      pivot.rotation.y = angle;
      position.set(...fromBuilding(site, [
        hinge + Math.cos(angle) * width / 2, floorTop + 0.02 + height / 2, front - Math.sin(angle) * width / 2,
      ]));
      body.setTranslation(position, true);
      body.setRotation(rotation.setFromAxisAngle(up, site.yaw + angle), true);
    },
  };
}

function distanceToDoor(site: BuildingSite, [x, , z]: LocalPosition) {
  return Math.hypot(x - site.plan.doorX, z - site.plan.depth / 2);
}

function nearBuilding(site: BuildingSite, [x, y, z]: LocalPosition) {
  return Math.abs(x) <= site.plan.width / 2 + 2.4 && Math.abs(z) <= site.plan.depth / 2 + 2.4
    && y < 4.1 && y > -1;
}

function swingClear(site: BuildingSite, actors: Locations, closing: boolean) {
  return Object.values(actors).every((actor) => {
    const [x, y, z] = inBuildingSpace(site, actor);
    const fromFront = z - site.plan.depth / 2;
    return Math.abs(x - site.plan.doorX) > doorWidth / 2 + 0.33 || y > roomCeiling + 0.45
      || fromFront < -doorWidth - 0.34 || fromFront > (closing ? 0.39 : -0.09);
  });
}

export function createBuildingRuntime(scene: Scene, physics: PhysicsWorld, sites: readonly BuildingSite[],
  initial: PropertyRecords, store?: PropertyStore) {
  const doors = new Group();
  const rooms = new Group();
  scene.add(doors, rooms);
  const visits: BuildingVisit[] = sites.map((site) => ({ site, door: createDoor(site, physics, doors), open: false, loading: false }));
  let properties = initial;
  let storage = store;
  let latest: ProtagonistSample | undefined;
  let pending: PropertyEdit["kind"] | undefined;
  let notice: { id: PropertyId; text: string } | undefined;
  let disposed = false;

  function tell(visit: BuildingVisit, text: string) {
    notice = { id: visit.site.plan.id, text };
  }

  function chairSpotOccupied(visit: BuildingVisit, slot: 0 | 1, actors: Locations) {
    if (!visit.room) return false;
    const [x, z] = visit.room.chairDestination(slot);
    return Object.values(actors).some((actor) => {
      const local = inBuildingSpace(visit.site, actor);
      return Math.abs(local[0] - x) < 0.70 && Math.abs(local[2] - z) < 0.70;
    });
  }

  function applyRoom(visit: BuildingVisit, actors: Locations) {
    if (!visit.room) return;
    const state = properties[visit.site.plan.id];
    if (visit.chairSlot !== undefined && state.chairSlot !== visit.chairSlot && chairSpotOccupied(visit, state.chairSlot, actors)) {
      visit.room.apply({ ...state, chairSlot: visit.chairSlot });
      return;
    }
    visit.room.apply(state);
    visit.chairSlot = state.chairSlot;
  }

  async function edit(visit: BuildingVisit, actor: ProtagonistId, change: PropertyEdit) {
    if (pending || disposed) return;
    const { plan } = visit.site;
    if (change.kind === "chair" && latest && chairSpotOccupied(visit, change.slot, latest.actors)) {
      tell(visit, "The chair needs a clear spot.");
      return;
    }
    pending = change.kind;
    notice = undefined;
    try {
      const revised = applyPropertyEdit(properties[plan.id], plan, actor, change);
      if (storage) {
        try {
          properties = await storage.save(plan, actor, change);
        } catch (error) {
          if (error instanceof PropertyAccessError) {
            const current = await storage.load();
            if (!disposed) properties = current;
            throw error;
          }
          storage = undefined;
        }
      }
      if (disposed) return;
      if (!storage) properties = { ...properties, [plan.id]: revised };
      if (latest) applyRoom(visit, latest.actors);
      tell(visit, storage ? saveMessages[change.kind] : "Change applied for this visit.");
    } catch (error) {
      if (!disposed) tell(visit, error instanceof PropertyAccessError ? error.message : "The property record could not be updated.");
    } finally {
      pending = undefined;
    }
  }

  async function open(visit: BuildingVisit, actor: ProtagonistId) {
    if (visit.loading || !latest) return;
    const { site } = visit;
    if (!swingClear(site, latest.actors, false)) {
      tell(visit, "The doorway is obstructed.");
      return;
    }
    if (visit.room) {
      visit.open = true;
      return;
    }
    visit.loading = true;
    try {
      const { createRoomScene } = await import("./room-scene");
      if (disposed || !latest || distanceToDoor(site, inBuildingSpace(site, latest.actors[actor])) > 2.4) return;
      const state = properties[site.plan.id];
      if (!hasBuildingAccess(site.plan, state, actor)) return;
      visit.room = createRoomScene(site, physics, state, rooms);
      visit.chairSlot = state.chairSlot;
      visit.open = swingClear(site, latest.actors, false);
      notice = undefined;
    } catch {
      if (!disposed) tell(visit, "The room could not load. Try the door again.");
    } finally {
      visit.loading = false;
    }
  }

  function close(visit: BuildingVisit) {
    if (!latest || !swingClear(visit.site, latest.actors, true)) {
      tell(visit, "Move clear before closing the door.");
      return;
    }
    visit.open = false;
    notice = undefined;
  }

  function fixtureAction(kind: RoomFixture["kind"], visit: BuildingVisit, actor: ProtagonistId) {
    const state = properties[visit.site.plan.id];
    let editFixture: PropertyEdit;
    let label: string;
    switch (kind) {
      case "electricity":
        editFixture = { kind: "electricity", on: !state.electricityOn };
        label = state.electricityOn ? "Switch light off" : "Switch light on";
        break;
      case "tap":
        editFixture = { kind: "tap", open: !state.tapOpen };
        label = state.tapOpen ? "Turn tap off" : "Turn tap on";
        break;
      case "chair":
        editFixture = { kind: "chair", slot: state.chairSlot === 0 ? 1 : 0 };
        label = state.chairSlot === 0 ? "Move chair by the window" : "Return chair to the rug";
        break;
    }
    return { label, run: () => void edit(visit, actor, editFixture) };
  }

  function context(sample: ProtagonistSample) {
    const actor = sample.active;
    const player = sample.actors[actor];
    let indoors: BuildingVisit | undefined;
    let nearest: NearbyAction | undefined;
    for (const visit of visits) {
      const { site } = visit;
      const state = properties[site.plan.id];
      const local = inBuildingSpace(site, player);
      const allowed = hasBuildingAccess(site.plan, state, actor);
      const inside = visit.room && isInside(site.plan, local);
      if (inside) indoors = visit;
      const distance = distanceToDoor(site, local);
      if (distance < 1.95 && local[1] < roomCeiling && (!nearest || distance < nearest.distance)) {
        nearest = { visit, distance };
        if (visit.loading) nearest.label = "Opening room…";
        else if (visit.open && (allowed || inside)) Object.assign(nearest, { label: "Close door", run: () => close(visit) });
        else if (allowed) Object.assign(nearest, { label: "Open door", run: () => void open(visit, actor) });
        else if (!state.resident) Object.assign(nearest, {
          label: "Register as resident", run: () => void edit(visit, actor, { kind: "register" }),
        });
      }
      if (inside && allowed && visit.room) {
        for (const fixture of visit.room.fixtures) {
          const distance = Math.hypot(local[0] - fixture.at[0], local[2] - fixture.at[1]);
          if (distance <= 1.27 && (!nearest || distance < nearest.distance)) {
            nearest = { visit, distance, ...fixtureAction(fixture.kind, visit, actor) };
          }
        }
      }
    }
    const visit = nearest?.visit ?? indoors;
    if (!visit) return { indoors };
    const { plan } = visit.site;
    const state = properties[plan.id];
    const info: BuildingContext = {
      name: plan.name,
      indoors: !!indoors,
      tenure: plan.use === "Shop" ? "Public shop" : state.resident ? `Resident · ${protagonists[state.resident].name}` : "Residence available",
      action: pending ? "Saving…" : nearest?.label,
      canInteract: !pending && !!nearest?.run,
      message: notice?.id === plan.id ? notice.text : undefined,
      ...(indoors ? activeUtilities(plan, state) : {}),
    };
    return { info, indoors, run: pending ? undefined : nearest?.run };
  }

  return {
    get freezesMovement() { return pending === "chair"; },
    get loadedCount() { return rooms.children.length; },
    sample: context,
    interact(sample: ProtagonistSample) {
      latest = sample;
      context(sample).run?.();
    },
    step(seconds: number, sample: ProtagonistSample) {
      latest = sample;
      for (const visit of visits) {
        if (visit.room && !Object.values(sample.actors).some((actor) => nearBuilding(visit.site, inBuildingSpace(visit.site, actor)))) {
          visit.open = false;
          visit.room.dispose();
          visit.room = undefined;
          visit.chairSlot = undefined;
          if (notice?.id === visit.site.plan.id) notice = undefined;
        } else if (visit.room && visit.chairSlot !== properties[visit.site.plan.id].chairSlot) {
          applyRoom(visit, sample.actors);
        }
        visit.door.move(visit.open, seconds);
      }
    },
    floorAt(actor: { x: number; y: number; z: number }) {
      const visit = visits.find(({ site }) => isInside(site.plan, inBuildingSpace(site, actor)));
      return visit ? visit.site.elevation + floorTop * visit.site.scale : undefined;
    },
    dispose() {
      disposed = true;
      for (const visit of visits) visit.room?.dispose();
    },
  };
}
