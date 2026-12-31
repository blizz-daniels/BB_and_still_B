import type { Neighbourhood } from "./neighbourPlan";
import type { DistrictSave } from "./neighbour";
import type { Gesture } from "../../characters/locomotion";
import type { ActionName } from "../../kalagun/cast/motion-pack";
type Person = Neighbourhood["residents"][number];
export const dailyLife = () => ({
  version: 1 as const,
  lunch: {
    due: 735,
    status: "planned" as "planned" | "waiting" | "met" | "missed",
    trust: 3,
    met: 0,
    missed: 0,
    waiting: "",
    next: 735,
  },
  cash: { cafe: 0, market: 0, paid: 0, balances: {} as Record<string, number> },
  guest: "",
  applications: 0,
  hiring: { reviewed: 0, calls: 0, pending: false, until: 0 },
  leads: 0,
  visits: 0,
  meals: 0,
  sport: {
    energy: [100, 100, 100],
    pair: [] as number[],
    bench: -1,
    receiver: -1,
    subs: 0,
    hit: false,
  },
  journal: {} as Record<string, string[]>,
});
type Social = ReturnType<typeof dailyLife>;
const id = /^(WI-N3(0[1-9]|1[0-9]|2[023])|NPC-0241)$/;
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function validLife(v: Social) {
  if (
    !v ||
    v.version !== 1 ||
    !v.sport ||
    !v.lunch ||
    !v.cash ||
    !v.cash.balances ||
    !v.journal
  )
    return false;
  const h = v.hiring;
  if (
    h !== undefined &&
    (!h ||
      !count(h.reviewed) ||
      !count(h.calls) ||
      !count(h.until) ||
      typeof h.pending !== "boolean" ||
      h.reviewed > v.applications ||
      h.calls + Number(h.pending) !== h.reviewed)
  )
    return false;
  const { sport: a, lunch: l, cash: c } = v;
  return (
    [
      v.applications,
      v.leads,
      v.visits,
      v.meals,
      a.subs,
      l.due,
      l.next,
      l.trust,
      l.met,
      l.missed,
      c.cafe,
      c.market,
      c.paid,
    ].every(count) &&
    l.trust <= 6 &&
    ["planned", "waiting", "met", "missed"].includes(l.status) &&
    (!l.waiting || id.test(l.waiting)) &&
    (!v.guest || v.guest === "WI-N316") &&
    Array.isArray(a.energy) &&
    a.energy.length === 3 &&
    a.energy.every((n) => count(n) && n <= 100) &&
    Array.isArray(a.pair) &&
    [0, 2].includes(a.pair.length) &&
    new Set(a.pair).size === a.pair.length &&
    a.pair.every((n) => count(n) && n < 3) &&
    [a.bench, a.receiver].every((n) => [-1, 0, 1, 2].includes(n)) &&
    typeof a.hit === "boolean" &&
    Object.entries(c.balances).every(
      ([k, n]) => id.test(k) && count(n) && n <= 6000,
    ) &&
    c.cafe === c.paid * 600 &&
    Object.entries(v.journal).every(
      ([k, rows]) =>
        id.test(k) &&
        Array.isArray(rows) &&
        rows.length <= 3 &&
        rows.every((r) => typeof r === "string" && r.length < 150),
    )
  );
}
export function remember(v: Social, key: string, text: string) {
  if (!id.test(key)) return;
  const rows = (v.journal[key] ??= []);
  if (rows.at(-1) !== text) rows.push(text);
  if (rows.length > 3) rows.shift();
}
// Prototype amounts in naira. No money is taken from the player's wallet.
export function spend(v: Social, who: string, shop: "cafe" | "market") {
  const price = shop === "cafe" ? 600 : 1200,
    c = v.cash;
  const funds = c.balances[who] ?? 6000;
  if (funds < price) return false;
  c.balances[who] = funds - price;
  c[shop] += price;
  if (shop === "cafe") c.paid++;
  return true;
}
export function community(
  s: DistrictSave,
  present: Person[],
  t: number,
  log: (key: string, what: string) => void,
) {
  const v = s.life,
    l = v.lunch,
    m = t % 1440;
  const first = "WI-N305",
    second = "WI-N306";
  const here = (key: string) => present.some((p) => p.id === key);
  if (m === 0) {
    for (const k of Object.keys(v.cash.balances)) v.cash.balances[k] = 6000;
    v.sport.energy = [100, 100, 100];
    v.sport.pair = [];
    v.sport.receiver = v.sport.bench = -1;
    if (t + 735 >= l.next) {
      l.due = l.next;
      l.status = "planned";
      l.waiting = "";
    }
  }
  if (t >= l.due && ["planned", "waiting"].includes(l.status)) {
    const tolerance = 10 + 5 * l.trust;
    if (t > l.due + tolerance) {
      l.status = "missed";
      l.trust = Math.max(0, l.trust - 1);
      l.missed++;
      l.next = l.due + 1440;
      for (const k of [first, second]) log(k, "Missed lunch · try tomorrow");
      l.waiting = "";
    } else if (here(first) && here(second)) {
      l.status = "met";
      l.met++;
      l.trust = Math.min(6, l.trust + 1);
      l.next = l.due + 1440;
      l.waiting = "";
      v.leads++;
      log(first, "Chioma shared a job lead");
      log(second, "Met Uche for lunch");
    } else if (l.status === "planned" && (here(first) || here(second))) {
      l.waiting = here(first) ? first : second;
      l.status = "waiting";
      log(l.waiting, "Waiting for lunch companion");
    }
  }
  if (m === 800 && here(first) && v.leads > 0) {
    v.leads--;
    v.applications++;
    log(first, "Submitted application from Chioma’s lead");
  }
  const hiring = v.hiring,
    day = Math.floor(t / 1440) % 7;
  // A visit or family errand can push an interview into the next working day.
  if (day < 5 && day !== 2) {
    if (m === 805 && !hiring.pending && hiring.reviewed < v.applications) {
      hiring.reviewed++;
      hiring.pending = true;
      log("WI-S0", "Efe shortlisted Uche for a call");
    }
    if (m === 885 && hiring.pending) {
      hiring.calls++;
      hiring.pending = false;
      hiring.until = t + 25;
      log(first, "Interview call with Efe Okoh");
      log("WI-S0", "Discussed hours and availability with Uche");
    }
  }
  if (day === 2 && m === 760)
    log("WI-S0", "Efe took a long lunch away from the office");
  if (day < 5 && m === 600 + (Math.floor(t / 1440) % 3) * 15)
    log("WI-S1", "Tolu met Yinka to discuss a quote");
  if (m === 780 && here("WI-N309")) {
    v.visits++;
    log("WI-N309", "Checked in with family by phone");
  }
}
export function courtRotation(s: DistrictSave, available: number[]) {
  const a = s.life.sport;
  const old = a.pair;
  for (let i = 0; i < 3; i++)
    if (!old.includes(i)) a.energy[i] = Math.min(100, a.energy[i]! + 18);
  const pair = available
    .slice()
    .sort(
      (i, j) =>
        a.energy[j]! +
          (old.includes(j) ? 26 : 0) -
          (a.energy[i]! + (old.includes(i) ? 26 : 0)) || i - j,
    )
    .slice(0, 2);
  if (old.length && pair.some((i) => !old.includes(i))) a.subs++;
  a.pair = pair;
  a.bench = available.find((i) => !pair.includes(i)) ?? -1;
  const shooter = pair[s.round % 2]!;
  a.receiver = pair[1 - (s.round % 2)]!;
  for (const i of pair)
    a.energy[i] = Math.max(0, a.energy[i]! - (i === shooter ? 16 : 10));
  return shooter;
}
export function activity(
  p: Person,
  s: DistrictSave,
): { task: string; pose: Gesture; layer?: ActionName; prop?: string } {
  const v = s.life,
    m = s.time % 1440,
    order = s.tickets.find((o) => o.id === p.id);
  const task = (
    task: string,
    pose: Gesture,
    prop?: string,
    layer?: ActionName,
  ) => ({ task, pose, prop, layer });
  if (v.lunch.waiting === p.id)
    return task("Waiting for friend", "Fold", undefined, "Observe");
  if (order?.stage === "eating") return task("Eating lunch", "Sit", "bowl");
  if (order?.stage === "queued") return task("Waiting for table", "Fold");
  if (p.site === "court" && s.round === 12 && m < 835)
    return task("Water break and conversation", p.seed % 2 ? "Talk" : "Formal");
  if (p.site === "court")
    return v.sport.bench === p.seed - 321
      ? task("Watching from sideline", "Formal")
      : task("Court practice", "Formal");
  switch (p.role) {
    case "Cook":
      if (s.prep) return task("Preparing ingredients", "Reach", "bowl");
      break;
    case "Server":
      if (s.tickets.length) return task("Table service", "Carry", "tray");
      break;
    case "Courier":
    case "Supplier":
      return task("Stock handover", "Carry", "crate");
    case "Clerk":
    case "Supervisor":
      if (s.tray.length)
        return task(
          "Reviewing " +
            (s.tray.find((f) => f.stage === "review") ?? s.tray[0])!.id,
          "Reach",
          "file",
        );
      break;
    case "Housekeeper":
      if (s.room === "cleaning")
        return task("Replacing linen", "Carry", "linen");
      break;
    case "Receptionist":
      return task("Guest reception", "Talk", undefined, "Converse");
    case "Builder":
    case "Apprentice":
      if (s.materials && s.labor)
        return task(
          "Gallery installation",
          p.role === "Builder" ? "Reach" : "Carry",
          "board",
        );
      break;
    case "Guard":
      return task("Night watch", "Formal", undefined, "Observe");
    case "Job seeker":
      if (v.leads)
        return task("Following up on job lead", "Formal", undefined, "Call");
      break;
    case "Caregiver":
      if (m >= 775 && m < 790)
        return task("Family check-in", "Formal", undefined, "Call");
      break;
    case "Student":
    case "Retiree":
      return task("Conversation", "Talk", undefined, "Converse");
    case "Nurse":
      return task("Clinic rounds", "Carry", "file");
    case "Shopkeeper":
      return task("Checkout", "Reach");
  }
  return task("At station", "Formal");
}
