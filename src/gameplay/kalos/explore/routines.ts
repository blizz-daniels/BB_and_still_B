import type { Resident } from "./publicLife";
import type { IslandSave } from "./checkpoint";

export function routine(minute: number, id: number, role: string) {
  const hour = ((minute + ((id * 7) % 40) + 1420) % 1440) / 60;
  if (hour < 6 || hour >= 22)
    return { activity: "Heading home", pace: 0.92, stay: 8 };
  if (hour < 10) return { activity: "Morning commute", pace: 1.14, stay: 1 };
  if (hour < 12 || (hour >= 14 && hour < 17))
    return {
      activity: role === "porter" ? "Delivery" : "Errands",
      pace: 1,
      stay: 3,
    };
  if (hour < 14) return { activity: "Lunch break", pace: 0.94, stay: 7 };
  if (hour < 19) return { activity: "Evening commute", pace: 1.09, stay: 2 };
  return { activity: "Evening visit", pace: 0.89, stay: 6 };
}
export function rememberWitnesses(
  people: Resident[],
  witnesses: { name: string; residentId?: number }[],
  kind: string,
) {
  if (!["assault", "hijack", "theft", "pulse", "serious"].includes(kind))
    return;
  const ids = new Set(witnesses.map((w) => w.residentId));
  const names = new Set(witnesses.filter(w => w.residentId === undefined).map(w => w.name));
  for (const p of people) {
    if (
      p.brain.tier === "ambient" ||
      !p.enabled ||
      p.aboard >= 0 ||
      (!ids.has(p.id) && !names.has(p.name))
    )
      continue;
    p.wary = Math.min(3, p.wary + 1);
  }
}
export function relationships(people: Resident[]) {
  const staff = people.filter((p) => p.brain.tier === "significant");
  return {
    contacts: Object.fromEntries(staff.map((p) => [`street:${p.id}`, p.visits])),
    caution: Object.fromEntries(
      staff.filter((p) => p.wary).map((p) => [`street:${p.id}`, p.wary]),
    ),
  };
}
export function recall(
  people: Resident[],
  data: Pick<IslandSave, "contacts" | "caution">,
) {
  for (const p of people)
    if (p.brain.tier === "significant") {
      p.visits = data.contacts?.[`street:${p.id}`] ?? data.contacts?.[p.name] ?? 0;
      p.wary = data.caution?.[`street:${p.id}`] ?? data.caution?.[p.name] ?? 0;
    }
}
