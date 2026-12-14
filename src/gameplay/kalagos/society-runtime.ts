import { Group, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, Scene, Vector3 } from "three";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { CompiledWorld } from "../../world/compile-world";
import { createPedestrianNetwork, distanceBetween } from "../../world/pedestrian-network";
import type { Point } from "../../world/world-blueprint";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import { clockLabel, levelAt, minutesPerSecond, planRoutine } from "../society/schedule";
import type { CitizenPose, SimulationLevel } from "../society/schedule";
import { createCitizen } from "./citizen-model";
import { recall, remembered } from "./citizen-store";
import type { CitizenStore, SocietyState, Topic } from "./citizen-store";
import { marketQuarter } from "./market-quarter";
import { dialogueChoices, greeting, overheardExchanges, reply } from "./resident-dialogue";
import type { Conversation, SpokenLine } from "./resident-dialogue";
import { residents } from "./residents";
import type { CitizenDefinition, ResidentId } from "./residents";
import { createTrafficView } from "./traffic-view";

interface CitizenVisit {
  person: CitizenDefinition;
  plan: ReturnType<typeof planRoutine>;
  pose: CitizenPose;
  level: SimulationLevel;
  view?: ReturnType<typeof createCitizen>;
  target: Vector3;
  nextPose: number;
  animationTime: number;
}

interface Witness {
  actor: ProtagonistId;
  at: Point;
  indoors: boolean;
}

export interface SocietySample {
  minute: number;
  time: string;
  contact?: { name: string; activity: string };
  conversation?: Conversation;
  ambient?: SpokenLine;
  levels: Record<SimulationLevel, number>;
  traffic: { total: number; yielding: number };
}

export function openSociety(scene: Scene, compiled: CompiledWorld, initial: SocietyState, store?: CitizenStore) {
  const group = new Group();
  scene.add(group);
  const marker = new Mesh(new RingGeometry(0.31, 0.38, 20), new MeshBasicMaterial({
    color: 0xe2eb9c, transparent: true, opacity: 0.65, depthWrite: false,
  }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  group.add(marker);
  const traffic = createTrafficView(scene, compiled);
  const graph = createPedestrianNetwork(marketQuarter.routes);
  const routes = new Map<string, ReturnType<typeof graph.guideTo>>();
  function walk(from: Point, to: Point) {
    const target = to.join(",");
    if (!routes.has(target)) routes.set(target, graph.guideTo(to));
    return routes.get(target)?.(from);
  }
  const people = new Map<ResidentId, CitizenVisit>(residents.map((person) => {
    const plan = planRoutine(person.routine, person.pace, walk);
    return [person.id, {
      person, plan, pose: plan.at(initial.minute), level: "distant",
      target: new Vector3(), nextPose: 0, animationTime: 0,
    }];
  }));
  let state = initial;
  let storage = store;
  let minute = initial.minute;
  let saveAt = minute + 30;
  let writingClock = false;
  let seconds = 0;
  let updateLevelsAt = 0;
  let resume = true;
  let disposed = false;
  let witness: Witness | undefined;
  let closeContact: CitizenVisit | undefined;
  let conversation: Conversation | undefined;
  let conversationActor: ProtagonistId | undefined;
  let nextExchange = 2.2;
  let exchange: { index: number; kind: typeof overheardExchanges[number]; since: number } | undefined;
  let previousExchange = -1;

  function removeView(citizen: CitizenVisit) {
    if (!citizen.view) return;
    citizen.view.root.removeFromParent();
    citizen.view.dispose();
    disposeMeshScene(citizen.view.root);
    citizen.view = undefined;
  }

  function tickLevels(observer: Point) {
    for (const citizen of people.values()) {
      const pose = citizen.plan.at(minute);
      const level = levelAt(distanceBetween(observer, pose.at), citizen.level);
      citizen.level = level;
      if (level === "distant") {
        citizen.pose = pose;
        removeView(citizen);
      } else if (!citizen.view) {
        const view = createCitizen(citizen.person, people.size * 0.12 + citizen.person.pace * 0.5);
        view.root.position.set(pose.at[0], compiled.heightAt(pose.at), pose.at[1]);
        view.root.rotation.y = pose.facing;
        group.add(view.root);
        citizen.view = view;
        citizen.nextPose = 0;
        citizen.animationTime = 0;
      }
    }
    updateLevelsAt = seconds + 0.65;
  }

  function watch(observer: Witness) {
    closeContact = undefined;
    if (observer.indoors) return;
    let nearest = 2.95;
    for (const citizen of people.values()) {
      if (citizen.level !== "active") continue;
      const distance = distanceBetween(observer.at, citizen.pose.at);
      if (distance < nearest) {
        nearest = distance;
        closeContact = citizen;
      }
    }
  }

  function exchangeLine(observer: Witness): SpokenLine | undefined {
    if (observer.indoors || conversation || !exchange) return undefined;
    const visit = people.get(exchange.kind.people[0])!;
    return distanceBetween(observer.at, visit.pose.at) < 10 ? exchange.kind.lines[exchange.index] : undefined;
  }

  function updateExchange() {
    if (exchange) {
      exchange.index = Math.floor((seconds - exchange.since) / 4.2);
      if (exchange.index >= exchange.kind.lines.length) {
        exchange = undefined;
        nextExchange = seconds + 25;
      }
    } else if (seconds >= nextExchange) {
      for (let i = 1; i <= overheardExchanges.length; i++) {
        const index = (previousExchange + i) % overheardExchanges.length;
        const kind = overheardExchanges[index]!;
        const a = people.get(kind.people[0])!.pose;
        const b = people.get(kind.people[1])!.pose;
        if (!a.pace && !b.pace && distanceBetween(a.at, b.at) < 3.0) {
          exchange = { kind, index: 0, since: seconds };
          previousExchange = index;
          break;
        }
      }
      nextExchange = seconds + 5;
    }
  }

  function saveClock() {
    if (!storage || writingClock || minute < saveAt) return;
    writingClock = true;
    const saved = minute;
    void storage.saveClock(saved).then(() => { saveAt = saved + 30; }).catch(() => {
      storage = undefined;
    }).finally(() => { writingClock = false; });
  }

  function talk(observer: Witness) {
    watch(observer);
    if (conversation || !closeContact) return;
    const { person } = closeContact;
    const id = person.id as ResidentId;
    conversationActor = observer.actor;
    conversation = {
      id, name: person.name, occupation: person.occupation, choices: dialogueChoices, saving: false,
      line: greeting(person, observer.actor, remembered(state.people[id], observer.actor, minute)),
    };
  }

  async function speak(topic: Topic) {
    if (disposed || !conversation || !conversationActor || conversation.saving || !dialogueChoices.some(({ id }) => id === topic)) return;
    const { id } = conversation;
    const actor = conversationActor;
    const person = people.get(id)!.person;
    const known = remembered(state.people[id], actor, minute).some((memory) => memory.topic === topic);
    const line = reply(person, actor, topic, known);
    const pending = { ...conversation, saving: true, saveNote: undefined };
    conversation = pending;
    try {
      if (storage) state = await storage.remember(id, actor, topic, minute);
      else state = recall(state, id, actor, topic, minute);
    } catch {
      storage = undefined;
      state = recall(state, id, actor, topic, minute);
    }
    minute = Math.max(minute, state.minute);
    if (!disposed && conversation === pending) {
      conversation = { ...pending, line, saving: false, saveNote: storage ? undefined : "Remembered for this visit." };
    }
  }

  function update(elapsed: number, observer: Witness, party: readonly Point[]) {
    const dt = Math.min(elapsed, 0.45);
    if (!conversation) {
      seconds += dt;
      minute += dt * minutesPerSecond;
    }
    if (seconds >= updateLevelsAt || observer.actor !== witness?.actor || resume) tickLevels(observer.at);
    witness = observer;
    const walkers = [...party];
    for (const citizen of people.values()) {
      if (seconds >= citizen.nextPose || resume || citizen.level === "active") {
        citizen.pose = citizen.plan.at(minute);
        citizen.nextPose = seconds + (citizen.level === "nearby" ? 0.5 : 0.7);
      }
      walkers.push(citizen.pose.at);
      const { view, pose } = citizen;
      if (!view) continue;
      const [x, z] = pose.at;
      citizen.target.set(x, compiled.heightAt(pose.at) + 0.028, z);
      if (resume) view.root.position.copy(citizen.target);
      else view.root.position.lerp(citizen.target, 1 - Math.exp(-9 * dt));
      const talking = conversation?.id === citizen.person.id;
      const facing = talking ? Math.atan2(x - observer.at[0], z - observer.at[1]) : pose.facing;
      const turn = MathUtils.euclideanModulo(facing - view.root.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
      view.root.rotation.y += turn * (1 - Math.exp(-10 * dt));
      citizen.animationTime += Math.min(dt, 0.24);
      if (citizen.level === "active" || citizen.animationTime >= 0.32) {
        view.animate(citizen.animationTime, conversation ? 0 : pose.pace);
        citizen.animationTime = 0;
      }
    }
    watch(observer);
    const contact = closeContact?.view?.root;
    marker.visible = !!contact && !conversation;
    if (contact) marker.position.set(contact.position.x, contact.position.y + 0.059, contact.position.z);
    if (!conversation) updateExchange();
    traffic.update(dt, observer.at, walkers);
    saveClock();
    resume = false;
  }

  return {
    get talking() { return !!conversation; },
    update,
    talk,
    speak,
    end() { conversation = undefined; conversationActor = undefined; },
    waitHour() {
      if (conversation) return;
      minute += 60;
      exchange = undefined;
      nextExchange = seconds + 1.8;
      resume = true;
      saveClock();
    },
    sample(): SocietySample {
      const levels = { active: 0, nearby: 0, distant: 0 };
      for (const person of people.values()) levels[person.level]++;
      return {
        levels, minute: Math.floor(minute), time: clockLabel(minute), conversation,
        contact: closeContact ? { name: closeContact.person.name, activity: closeContact.pose.activity } : undefined,
        ambient: witness ? exchangeLine(witness) : undefined, traffic: traffic.sample(),
      };
    },
    dispose() {
      if (!writingClock && Math.floor(minute) > initial.minute) {
        saveAt = minute;
        saveClock();
      }
      disposed = true;
      for (const person of people.values()) removeView(person);
      group.removeFromParent();
      disposeMeshScene(group);
      traffic.dispose();
    },
  };
}
