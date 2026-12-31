import type { Citizen } from "./westCensus";
import type { Neighbourhood } from "./neighbourPlan";
import { fixture } from "./weekPlan";

export type Arrangement = "solo" | "family" | "roommates";
type Link =
  | "friend"
  | "neighbour"
  | "roommate"
  | "parent"
  | "child"
  | "partner"
  | "sibling";
export type Contact = { id: string; kind: Link };
type Entry = { id: string; name: string; home: string; role: string };
const shifts = [
  ["Bank teller", 420, 985],
  ["Shop assistant", 517, 1080],
  ["Clinic aide", 357, 866],
  ["Tailor", 496, 1035],
  ["Teacher", 392, 921],
  ["Baker", 300, 790],
  ["Evening cook", 747, 1195],
  ["Designer", 465, 994],
  ["Market trader", 345, 913],
] as const;
export function households(
  plan: Neighbourhood,
  locals: Citizen[],
  create: (id: string, home: string, points: Citizen["points"]) => Citizen,
) {
  const homes = new Map<string, { kind: Arrangement; members: Entry[] }>();
  const links = new Map<string, Contact[]>();
  function connect(a: Entry, b: Entry, kind: Link, inverse: Link = kind) {
    for (const [x, y, label] of [
      [a, b, kind],
      [b, a, inverse],
    ] as const) {
      const list = links.get(x.id) ?? [];
      if (!list.some((c) => c.id === y.id))
        list.push({ id: y.id, kind: label });
      links.set(x.id, list);
    }
  }
  const leads: Entry[] = [
    ...plan.residents,
    { ...fixture, home: fixture.home + "/F1/U1", role: "Bank employee" },
  ];
  for (const p of leads) homes.set(p.home, { kind: "solo", members: [p] });
  // Allocate larger households to the deepest units first, with a stable seed tie-break.
  const order = locals
    .slice()
    .sort(
      (a, b) =>
        Number(a.rooms!.deep) - Number(b.rooms!.deep) || a.seed - b.seed,
    );
  for (const [i, p] of order.entries()) {
    const size = i < 50 ? 1 : i < 130 ? 2 : i < 256 ? 3 : 4;
    const kind: Arrangement =
      size === 1 ? "solo" : i % 3 === 0 ? "roommates" : "family";
    const members: Citizen[] = [p];
    homes.set(p.home, { kind, members });
    if (kind === "family") {
      p.age = 36 + (p.seed % 22);
      p.role = p.seed % 2 ? "Home caterer" : "Freelancer";
    }
    for (let slot = 1; slot < size; slot++) {
      const q = create(p.id + "-M" + slot, p.home, p.points);
      const child = kind === "family" && slot >= 2;
      // Avalanche the suffix. Consecutive member IDs should not share a shift.
      const seed = Math.imul(q.seed ^ (q.seed >>> 16), 0x9e3779b1) >>> 0;
      q.seed = seed;
      q.slot = slot;
      q.household = kind;
      q.age = child
        ? 8 + ((p.seed + slot * 5) % 10)
        : kind === "family"
          ? p.age - 4 + (seed % 9)
          : 19 + (seed % 23);
      if (kind === "family")
        q.name = q.name.split(" ")[0] + " " + p.name.split(" ")[1];
      if (members.some((a) => a.name === q.name))
        q.name =
          q.name.split(" ")[0] +
          " " +
          String.fromCharCode(65 + (seed % 26)) +
          ". " +
          q.name.split(" ")[1];
      const job = shifts[(seed >>> 5) % shifts.length]!;
      const remote = !child && (seed >>> 9) % 7 === 0;
      q.role = child ? "Pupil" : remote ? "Remote designer" : job[0];
      q.mode = child
        ? "school"
        : remote
          ? "remote"
          : (seed >>> 7) % 5 < 3
            ? "drive"
            : "transit";
      q.start = (child ? 405 : remote ? 975 : job[1]) + (seed % 38);
      q.stay =
        (child ? 898 : remote ? 1100 : job[2]) +
        ((seed >>> 8) % 52) -
        q.start -
        2 * q.minutes;
      q.stay = Math.max(15, q.stay);
      q.off = (seed >>> 6) % 7;
      const r = p.rooms!;
      const rot = r.angle - Math.PI / 2;
      const offset = (a: typeof r.hub, x: number, z: number) => ({
        x: a.x + Math.cos(rot) * x + Math.sin(rot) * z,
        z: a.z - Math.sin(rot) * x + Math.cos(rot) * z,
        y: a.y,
      });
      const seat = offset(r.seat, 0, r.deep ? 1.9 : 0.9);
      q.rooms = {
        ...r,
        seat,
        partner: undefined,
        days: [],
        own: slot === 1 ? seat : offset(r.hub, slot === 2 ? -0.56 : 0.56, 1.12),
        bunk: offset(r.bed, slot === 2 ? -1.97 : -1.05, -0.7),
      };
      members.push(q);
      locals.push(q);
    }
    for (const [a, x] of members.entries()) {
      x.household = kind;
      for (let b = a + 1; b < members.length; b++) {
        const y = members[b]!;
        if (kind === "roommates") connect(x, y, "roommate");
        else if (b < 2) connect(x, y, "partner");
        else if (a < 2) connect(x, y, "child", "parent");
        else connect(x, y, "sibling");
      }
    }
  }
  const entries = [...leads, ...locals];
  // Friendship ring includes the original named residents and Emeka.
  const peers = entries.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const [i, p] of peers.entries()) {
    let j = (i + 37) % peers.length;
    while (peers[j]!.home === p.home) j = (j + 1) % peers.length;
    connect(p, peers[j]!, "friend");
  }
  connect(
    leads.at(-1)!,
    leads.find((r) => r.id === fixture.friend)!,
    "friend",
  );
  connect(leads[4]!, leads[5]!, "friend");
  const atHome = new Map(entries.map((p) => [p.home, p]));
  for (const p of entries) {
    const next = atHome.get(
      p.home.slice(0, -1) + (p.home.endsWith("1") ? "2" : "1"),
    );
    if (next) connect(p, next, "neighbour");
  }
  for (const p of locals) p.contacts = links.get(p.id)!;
  return { homes, links, entries };
}

export function outing(p: Citizen, day: number) {
  if (!p.slot) return { start: p.start, stay: p.stay };
  const weekday = ((day % 7) + 7) % 7;
  const rest =
    p.mode === "school" ? weekday >= 5 : weekday === p.off || weekday === 6;
  if (rest) {
    if ((day + p.seed) % 3 === 0) return { start: 1440, stay: 0 };
    return {
      start: 595 + ((p.seed + 17 * weekday) % 220),
      stay: 35 + (p.seed % 90),
    };
  }
  return { start: p.start + ((p.seed + weekday * 7) % 14), stay: p.stay };
}
