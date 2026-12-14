import { record } from "../../engine/assets/asset-definition";
import type { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { protagonistIds } from "../characters/protagonist-definitions";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import { citizenCategories, residents } from "./residents";
import type { CitizenCategory, ResidentId } from "./residents";
import { dayMinutes, morning } from "../society/schedule";

const key = "kalagos-market-quarter-society";
const memoryLimit = 12;
export const topics = ["introduce", "work", "directions", "help"] as const;
export type Topic = typeof topics[number];

export interface CitizenMemory {
  actor: ProtagonistId;
  topic: Topic;
  minute: number;
}

export interface CitizenHistory {
  category: CitizenCategory;
  memories: CitizenMemory[];
}

export interface SocietyState {
  minute: number;
  people: Partial<Record<ResidentId, CitizenHistory>>;
}

export const defaultSociety: SocietyState = { minute: morning, people: {} };
const importance: Record<Topic, number> = { introduce: 2, work: 1, directions: 1, help: 4 };
const knownPeople = new Map(residents.map((person) => [person.id, person]));

function validMinute(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= morning;
}

function validMemory(value: unknown): value is CitizenMemory {
  return record(value) && protagonistIds.some((actor) => actor === value.actor)
    && topics.some((topic) => topic === value.topic) && validMinute(value.minute);
}

export function readSociety(raw: unknown): SocietyState {
  if (raw === undefined) return { minute: morning, people: {} };
  if (!record(raw) || raw.version !== 1 || !validMinute(raw.minute) || !record(raw.people)) {
    throw new Error("The saved citizen record uses an unsupported format.");
  }
  const people: SocietyState["people"] = {};
  for (const { id } of residents) {
    const history = raw.people[id];
    if (history === undefined) continue;
    if (!record(history) || !citizenCategories.some((category) => category === history.category)
      || !Array.isArray(history.memories) || history.memories.length > memoryLimit || !history.memories.every(validMemory)) {
      throw new Error("The saved citizen history is invalid.");
    }
    people[id] = { category: history.category as CitizenCategory, memories: history.memories };
  }
  return { minute: raw.minute, people };
}

export function remembered(history: CitizenHistory | undefined, actor: ProtagonistId, minute: number) {
  return history?.memories.filter((memory) => memory.actor === actor
    && (memory.topic === "help" || minute - memory.minute <= dayMinutes * (importance[memory.topic] + 1))) ?? [];
}

export function recall(state: SocietyState, id: ResidentId, actor: ProtagonistId, topic: Topic, minute: number): SocietyState {
  const previous = state.people[id];
  const definition = knownPeople.get(id)!;
  const now = Math.max(state.minute, Math.floor(minute));
  const memories = (previous?.memories ?? []).filter((memory) =>
    (memory.actor !== actor || memory.topic !== topic)
    && (memory.topic === "help" || now - memory.minute <= dayMinutes * (importance[memory.topic] + 1)));
  memories.push({ actor, topic, minute: now });
  memories.sort((a, b) => importance[b.topic] - importance[a.topic] || b.minute - a.minute);
  const existingRank = citizenCategories.indexOf(previous?.category ?? definition.category);
  const help = memories.filter((memory) => memory.topic === "help").length;
  const category = citizenCategories[Math.max(existingRank, Math.min(help, 2))]!;
  return { minute: now, people: { ...state.people, [id]: { category, memories: memories.slice(0, memoryLimit) } } };
}

export class CitizenStore {
  constructor(private readonly storage: Pick<IndexedDbDocumentStore, "read" | "update">) {}

  async load(): Promise<SocietyState> {
    return readSociety(await this.storage.read(key));
  }

  async remember(id: ResidentId, actor: ProtagonistId, topic: Topic, minute: number): Promise<SocietyState> {
    const result = await this.storage.update(key, (raw) => ({ version: 1, ...recall(readSociety(raw), id, actor, topic, minute) }));
    return result;
  }

  async saveClock(minute: number): Promise<void> {
    await this.storage.update(key, (raw) => {
      const current = readSociety(raw);
      return { version: 1, ...current, minute: Math.max(current.minute, Math.floor(minute)) };
    });
  }
}
