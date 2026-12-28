import { currentOrder, prices } from "./day";
import { IndexedDbDocumentStore } from "../engine/persistence/indexed-db-document-store";
import { readWardrobe } from "../gameplay/characters/wardrobe-store";
import { protagonistIds } from "../gameplay/characters/wardrobe-schema";
import { impactZones, vehicleComponents } from "../gameplay/vehicles/vehicle-condition";
import type { Day } from "./day";

type Store = Pick<IndexedDbDocumentStore, "read" | "update">;
const documentKey = "kalagun-chapter-one-v1";
const db = new IndexedDbDocumentStore("bb-and-still-b");
type Slot = { id: string; revision: number; current: Day; previous?: Day; saved: number };
type Archive = { version: 1; slots: Slot[] };

export function validDay(value: unknown): value is Day {
  try {
    const d = value as Day;
    const validAmount = (n: number) => Number.isSafeInteger(n) && n >= 0;
    const bool = (v: unknown) => typeof v === "boolean";
    const contact = (v: unknown) => v === null || protagonistIds.some((id) => id === v);
    if (
      !d ||
      d.version !== 1 ||
      !protagonistIds.includes(d.active) ||
      !validAmount(d.seed) ||
      !Number.isFinite(d.minute) ||
      d.minute < 0 ||
      !Array.isArray(d.entries) ||
      (d.greetings !== undefined && (!d.greetings || typeof d.greetings !== "object" || Array.isArray(d.greetings) ||
        Object.entries(d.greetings).some(([id,minute])=>!/^(charles|reggie)-1(0[1-9]|[1-4][0-9]|50)$/.test(id)||!validAmount(minute)))) ||
      !Array.isArray(d.memories)
    )
      return false;
    const order = currentOrder(d);
    if (d.extra !== undefined && (!d.finished || d.delivery !== "done" ||
        !protagonistIds.includes(d.extra.courier) || !["accepted","carrying","done"].includes(d.extra.delivery)))
      return false;
    const stages = ["accepted","carrying","done"].indexOf(d.extra?.delivery ?? "");
    for (const [i, key] of ["extra-ticket","extra-order","extra-payout"].entries()) {
      const row = d.entries.find(e => e.id === key);
      if (!!row !== (i <= stages) || (row && (row.actor !== d.extra?.courier ||
          row.amount !== (i === 2 ? prices.delivery : 0)))) return false;
    }
    readWardrobe({ version: 1, wardrobe: d.wardrobe });
    if (
      ![
        d.lamp,
        d.grid,
        d.running,
        d.doors.gate,
        d.doors.door,
        d.doors.store,
        d.doors.repair,
        d.bus.returning,
        d.bus.requested,
        d.chair,
        d.finished,
        d.simple,
        d.recap,
      ].every(bool)
    )
      return false;
    if (
      ![d.car.driver, d.courier, d.bus.passenger].every(contact) ||
      (d.bus.passenger && d.car.driver === d.bus.passenger)
    )
      return false;
    if (
      ![d.bus.distance, d.bus.wait, d.bus.trips, d.car.fuel, d.volume, d.scale, d.sensitivity, d.fov, d.fuel].every(
        (n) => Number.isFinite(n) && n >= 0,
      ) ||
      ![d.car.x, d.car.z, d.car.yaw].every(Number.isFinite) ||
      !validAmount(d.debt) ||
      typeof d.food !== "string" ||
      !["workshop", "paid", "trolley", "connected"].includes(d.generator) ||
      !["available", "accepted", "carrying", "done"].includes(d.delivery)
    )
      return false;
    if (
      (d.courier === null) !== (d.delivery === "available") ||
      (d.running && (!d.fuel || d.generator !== "connected")) ||
      d.bus.distance > 230 ||
      d.bus.wait > 10 ||
      !validAmount(d.bus.trips) ||
      d.scale < 0.8 ||
      d.scale > 1.3 ||
      d.fov < 48 ||
      d.fov > 85 ||
      d.volume > 1 ||
      d.memories.some(
        (m) => !protagonistIds.includes(m.actor) || typeof m.fact !== "string" || !Number.isFinite(m.minute),
      )
    )
      return false;
    if (
      !vehicleComponents.every((k) => Number.isFinite(d.car.condition.parts[k])) ||
      !impactZones.every((k) => Number.isFinite(d.car.condition.panels[k]))
    )
      return false;
    for (const id of protagonistIds) {
      const p = d.people[id];
      if (
        ![p.x, p.y, p.z, p.heading].every(Number.isFinite) ||
        p.x < 132 ||
        p.x > 406 ||
        p.z < 261 ||
        p.z > 516 ||
        p.y < 0 ||
        p.y > 22 ||
        !validAmount(p.cash) ||
        !validAmount(p.bank) ||
        ![p.items, p.knows].every((a) => Array.isArray(a) && a.every((s) => typeof s === "string"))
      )
        return false;
      if (
        p.items.filter(item => item === "Sealed order").length !== Number(order.delivery === "carrying" && order.courier === id) ||
        p.items.includes("K17") !== (id === "reggie" && d.generator === "trolley")
      )
        return false;
      const own = d.entries.filter((e) => e.actor === id);
      if (own.some((entry, i) => i > 0 && own[i - 1]!.balance + entry.amount !== entry.balance)) return false;
      if (own.length && own.at(-1)!.balance !== p.cash) return false;
    }
    const keys = new Set(d.entries.map((e) => e.id));
    return (
      keys.size === d.entries.length &&
      d.entries.every(
        (e) =>
          protagonistIds.includes(e.actor) &&
          Number.isSafeInteger(e.amount) &&
          validAmount(e.balance) &&
          typeof e.id === "string" &&
          typeof e.reason === "string" &&
          Number.isFinite(e.minute),
      ) &&
      keys.has("payout") === (d.delivery === "done") &&
      keys.has("supper") === d.finished
    );
  } catch {
    return false;
  }
}
function archive(raw: unknown): Archive {
  if (raw === undefined) return { version: 1, slots: [] };
  const a = raw as Archive;
  if (
    a?.version !== 1 ||
    !Array.isArray(a.slots) ||
    a.slots.some((s) => !s || typeof s.id !== "string" || !Number.isSafeInteger(s.revision))
  )
    throw Error("Unreadable slot index");
  return a;
}
export async function listSlots(store: Store = db) {
  return archive(await store.read(documentKey))
    .slots.flatMap((slot) => {
      const day = validDay(slot.current) ? slot.current : slot.previous;
      return validDay(day) ? [{ ...slot, current: day, recovered: day !== slot.current }] : [];
    })
    .sort((a, b) => b.saved - a.saved);
}
// The slot head and its predecessor commit in one IndexedDB transaction. Never silently fork a stale tab.
export class Checkpoints {
  private pending = Promise.resolve();
  constructor(
    readonly id: string,
    private revision = 0,
    private readonly store: Store = db,
  ) {}
  save(day: Day) {
    const current = structuredClone(day);
    const task = this.pending.then(async () => {
      if (!validDay(current)) throw Error("Unsafe checkpoint");
      await this.store.update(documentKey, (raw) => {
        const a = archive(raw),
          old = a.slots.find((s) => s.id === this.id);
        if ((old?.revision ?? 0) !== this.revision) throw Error("Slot changed in another tab");
        const previous = old && (validDay(old.current) ? old.current : old.previous);
        const next: Slot = { id: this.id, revision: this.revision + 1, current, previous, saved: Date.now() };
        return { ...a, slots: [next, ...a.slots.filter((s) => s.id !== this.id)] };
      });
      this.revision++;
    });
    this.pending = task.catch(() => {});
    return task;
  }
}
