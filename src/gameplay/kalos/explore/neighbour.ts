import {travelSeconds} from "./carTake";
import {emptyStreet} from "./westCensus";
import {checkedStep} from "./routeSafety";
import { board, validBoard } from "./dutyBoard";
import {
  dailyLife,
  validLife,
  remember,
  spend,
  community,
  courtRotation,
} from "./community";
import {
  steer,
  validMotion,
  neutral,
  type Motion,
  type Traffic,
} from "./routeSafety";
import type { Neighbourhood } from "./neighbourPlan";
type Resident = Neighbourhood["residents"][number];
export type Incident = {
  rain?: boolean;
  absent?: string;
  shopClosed?: boolean;
  lateSupply?: boolean;
};
type Ticket = {
  id: string;
  stage: "queued" | "eating" | "cleaning";
  until: number;
  seat: number;
};
const empty = () => ({
 street:emptyStreet(),
  claims: [] as BayChoice[],
  registry: "",
  duties: board(),
  life: dailyLife(),
  motion: {} as Record<string, Motion>,
  version: 1 as const,
  time: 0,
  day: 0,
  events: [] as { time: number; what: string; who: string }[],
  tickets: [] as Ticket[],
  served: 0,
  turned: 0,
  stock: 0,
  portions: 0,
  prep: 0,
  deliveries: 0,
  handoffs: 0,
  shelves: 0,
  purchases: 0,
  pantry: 0,
  clinic: 0,
  tray: [] as {
    id: string;
    stage: "new" | "review" | "missing" | "returned" | "ready";
    work: number;
    due: number;
    revised?: boolean;
  }[],
  approved: 0,
  returned: 0,
  room: "ready" as "ready" | "occupied" | "dirty" | "cleaning",
  clean: 0,
  stays: 0,
  panels: 0,
  labor: 0,
  materials: 6,
  inspected: false,
  nightChecks: 0,
  score: [0, 0],
  games: 0,
  round: 0,
  shooter: -1,
  match: "waiting",
  bond: 0,
  missed: 0,
  lastMeal: [] as string[],
  flags: [] as string[],
  notes: {} as Record<string, string>,
});
export type DistrictSave = ReturnType<typeof empty>;
export function validDistrict(s: DistrictSave) {
  if (
    !s ||
    (s.registry !== undefined &&
      (typeof s.registry !== "string" || s.registry.length > 2000)) ||
    (s.claims !== undefined &&
      (!Array.isArray(s.claims) ||
        s.claims.length > 2 ||
        s.claims.some(
          (c) =>
            !c ||
            typeof c.driver !== "string" ||
            typeof c.bay !== "string" ||
            !Number.isFinite(c.until) ||
            c.until <= s.time ||
            c.until > s.time + 8,
        ) ||
        new Set(s.claims.map((c) => c.bay)).size !== s.claims.length ||
        new Set(s.claims.map((c) => c.driver)).size !== s.claims.length)) ||
    (s.duties !== undefined && !validBoard(s.duties)) ||
    (s.street!==undefined&&(!s.street||!s.street.motions||!s.street.meetings||
      Object.keys(s.street.motions).length>2048||Object.keys(s.street.meetings).length>2048||
      !Object.values(s.street.motions).every(m=>validMotion(m,s.time))||
      !Object.values(s.street.meetings).every(g=>g&&typeof g.other==="string"&&Number.isFinite(g.until)&&Number.isFinite(g.cooldown)&&g.until<=g.cooldown)))||
    s.version !== 1 ||
    (s.life !== undefined && !validLife(s.life)) ||
    s.time < 0 ||
    s.time > 1e9 ||
    s.day !== Math.floor(s.time / 1440)
  )
    return false;
  for (const [k, v] of Object.entries(empty())) {
    const value = s[k as keyof DistrictSave];
    if (
      typeof v === "number" &&
      (!Number.isFinite(value) ||
        Number(value) < (k === "shooter" ? -1 : 0) ||
        (k !== "time" && !Number.isSafeInteger(value)))
    )
      return false;
    if (k === "claims" && value === undefined) continue;
    if (Array.isArray(v) && !Array.isArray(value)) return false;
  }
  return (
    (s.motion === undefined ||
      (!!s.motion &&
        typeof s.motion === "object" &&
        !Array.isArray(s.motion) &&
        Object.keys(s.motion).length <= 23 &&
        Object.entries(s.motion).every(
          ([id, v]) =>
            /^(WI-N3(0[1-9]|1[0-9]|2[023])|NPC-0241)$/.test(id) &&
            validMotion(v, s.time),
        ))) &&
    typeof s.match === "string" &&
    s.score.length === 2 &&
    s.score.every((x) => Number.isSafeInteger(x) && x >= 0) &&
    s.shooter < 3 &&
    s.panels <= 6 &&
    s.materials + s.panels === 6 &&
    typeof s.inspected === "boolean" &&
    ["ready", "occupied", "dirty", "cleaning"].includes(s.room) &&
    s.events.length <= 32 &&
    s.events.every(
      (e) =>
        e &&
        Number.isFinite(e.time) &&
        typeof e.what === "string" &&
        typeof e.who === "string",
    ) &&
    s.tray.length <= 12 &&
    new Set(s.tray.map((t) => t.id)).size === s.tray.length &&
    s.tray.every(
      (t) =>
        typeof t.id === "string" &&
        ["new", "review", "missing", "returned", "ready"].includes(t.stage) &&
        Number.isSafeInteger(t.work) &&
        Number.isSafeInteger(t.due),
    ) &&
    s.tickets.length <= 5 &&
    s.tickets.every(
      (t) =>
        ["queued", "eating", "cleaning"].includes(t.stage) &&
        typeof t.id === "string" &&
        Number.isFinite(t.until) &&
        (t.stage === "queued" ? t.seat === -1 : t.seat === 0 || t.seat === 1),
    ) &&
    new Set(s.tickets.map((t) => t.id)).size === s.tickets.length &&
    new Set(s.tickets.filter((t) => t.seat >= 0).map((t) => t.seat)).size ===
      s.tickets.filter((t) => t.seat >= 0).length &&
    s.lastMeal.length <= 24 &&
    s.flags.length <= 32 &&
    [...s.flags, ...s.lastMeal].every((k) => typeof k === "string") &&
    !!s.notes &&
    Object.keys(s.notes).length <= 24 &&
    Object.values(s.notes).every((n) => typeof n === "string")
  );
}
// Two neighbouring tenants have keys to one car. One takes it per day.
export function drives(p: Resident, day: number) {
  if (!p.motor) return false;
  if (p.role === "Courier") return day % 7 !== p.seed % 7;
  const shopper = day % 7 === 1 || (day % 7 !== 2 && day % 2 === 0);
  return p.role === "Shopkeeper" ? shopper : !shopper;
}
export function schedule(p: Resident, time: number) {
  const day = Math.floor(time / 1440);
  const minutes = drives(p, day) ? p.motor!.minutes : p.minutes;
  const shift = Math.floor((time - p.start + minutes) / 1440),
    m = time - shift * 1440;
  const off =
    shift >= 0 &&
    (p.site === "office"
      ? shift % 7 >= 5
      : p.site !== "court" && shift % 7 === p.seed % 7 && p.role !== "Cook");
  const state =
    off || m >= p.end + minutes
      ? "home"
      : m < p.start
        ? "out"
        : m < p.end
          ? "site"
          : "back";
  const progress =
    state === "out"
      ? (m - p.start + minutes) / minutes
      : state === "back"
        ? 1 - (m - p.end) / minutes
        : state === "site"
          ? 1
          : 0;
  return { state, shift, progress, off };
}
export function locate(p: Resident, time: number) {
  const journey = schedule(p, time);
  const motor = drives(p, Math.floor(time / 1440)) ? p.motor : undefined;
  const d = journey.progress * (motor?.minutes ?? p.length);
  const distances = motor?.durations ?? p.distances;
  const points = motor?.line ?? p.points;
  let lo = 1,
    hi = distances.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (distances[mid]! < d) lo = mid + 1;
    else hi = mid;
  }
  const a = points[lo - 1]!,
    b = points[lo]!,
    start = distances[lo - 1]!;
  const f = (d - start) / (distances[lo]! - start || 1);
  const transfer=motor&&(lo===motor.first||lo===motor.last+1)?{exit:(lo===motor.first)===(journey.state==="back"),time:(journey.state==="back"?1-f:f)*travelSeconds}:undefined;
  const driving = !!motor && lo > motor.first && lo <= motor.last;
  return {
    ...journey,transfer,
    driving,
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    yaw:
      Math.atan2(b.x - a.x, b.z - a.z) +
      (journey.state === "back" ? Math.PI : 0),
  };
}
export function liveLocate(
  p: Resident,
  time: number,
  motion: DistrictSave["motion"],
) {
  const m = motion[p.id] ?? neutral(),
    q = locate(p, time - m.lag);
  return {
    ...q,
    x: q.x + (q.driving ? 0 : m.dx),
    z: q.z + (q.driving ? 0 : m.dz),
    rate: m.rate,
    reason: m.reason,
  };
}
export function requestMeal(s: DistrictSave, id: string, now: number) {
  if (s.lastMeal.includes(id)) return "duplicate";
  if (s.lastMeal.length >= 24) return "closed";
  s.lastMeal.push(id);
  if (s.tickets.filter((t) => t.stage === "queued").length >= 3) {
    s.turned++;
    return "full";
  }
  s.tickets.push({ id, stage: "queued", until: now + 35, seat: -1 });
  return "queued";
}
export function district(plan: Neighbourhood, minute = 0) {
  let s = empty();
  const registry = plan.residents
    .map((p) => [p.id, p.home, p.resource, p.motor?.car ?? ""].join(":"))
    .sort()
    .join("|");
  s.registry = registry;
  const shared = plan.residents.filter((p) => p.motor?.car === "WI-SHARE-01");
  function tick(t: number, event: Incident) {
    const m = t % 1440,
      day = Math.floor(t / 1440);
    if (day !== s.day) {
      s.day = day;
      s.flags = [];
      s.lastMeal = [];
      s.score = [0, 0];
      s.round = 0;
      s.match = "waiting";
      s.shooter = -1;
    }
    const present = plan.residents.filter(
      (p) =>
        p.id !== event.absent &&
        schedule(p, t - (s.motion[p.id]?.lag ?? 0)).state === "site",
    );
    const role = (name: string) => present.find((p) => p.role === name);
    const once = (id: string) => {
      if (s.flags.includes(id)) return false;
      s.flags.push(id);
      return true;
    };
    function log(who: string, what: string) {
      remember(s.life, who, t + " · " + what);
      s.events.push({ time: t, who, what });
      if (s.events.length > 32) s.events.shift();
      if (plan.residents.some((p) => p.id === who)) s.notes[who] = what;
    }
    community(s, present, t, log);
    const cook = role("Cook"),
      server = role("Server"),
      supply = role("Supplier");
    if (supply && !event.lateSupply && once("delivery")) {
      s.stock = Math.min(12, s.stock + 4);
      s.deliveries++;
      log(supply.id, "Delivered four ingredients");
    }
    if (cook && s.stock >= 2 && s.portions <= 4) {
      s.prep += 5;
      if (s.prep >= 30) {
        s.prep = 0;
        s.stock -= 2;
        s.portions += 2;
        log(cook.id, "Prepared two meals");
      }
    }
    if (
      present.filter((p) => p.role === "Cook").length === 2 &&
      once("shift")
    ) {
      s.handoffs++;
      log("Kitchen", "Cooks handed over stock and orders");
    }
    for (const p of present.filter(
      (p) => p.site === "food" && p.start >= 720 && p.end <= 860,
    )) {
      const result = requestMeal(s, p.id, t);
      if (result !== "duplicate")
        log(
          p.id,
          result === "queued" ? "Joined lunch queue" : "Lunch queue full",
        );
    }
    for (const order of [...s.tickets]) {
      if (order.stage === "queued") {
        if (t >= order.until || !present.some((p) => p.id === order.id)) {
          s.turned++;
          s.tickets.splice(s.tickets.indexOf(order), 1);
          log(order.id, "Left without lunch");
          continue;
        }
        const seat = [0, 1].find((n) => !s.tickets.some((o) => o.seat === n));
        if (
          server &&
          seat !== undefined &&
          s.portions &&
          oncePerService() &&
          (s.life.cash.balances[order.id] ?? 6000) >= 600
        ) {
          order.seat = seat;
          order.stage = "eating";
          order.until = t + 20;
          s.portions--;
          s.served++;
          log(order.id, "Eating at table " + (seat + 1));
        }
      } else if (t >= order.until) {
        if (order.stage === "eating") {
          order.stage = "cleaning";
          order.until = t + 5;
          if (spend(s.life, order.id, "cafe"))
            log(order.id, "Paid ₦600 for lunch");
        } else if (server || cook)
          s.tickets.splice(s.tickets.indexOf(order), 1);
      }
    }
    function oncePerService() {
      return !s.tickets.some((o) => o.stage === "eating" && o.until === t + 20);
    }
    const courier = role("Courier"),
      shop = role("Shopkeeper"),
      care = role("Caregiver");
    if (shop && !event.shopClosed) {
      if (courier && once("restock")) {
        s.shelves = Math.min(12, s.shelves + 3);
        log(courier.id, "Delivered groceries");
      }
      if (
        care &&
        s.shelves &&
        once("bought") &&
        spend(s.life, care.id, "market")
      ) {
        s.shelves--;
        s.purchases++;
        s.pantry++;
        log(care.id, "Bought household groceries");
      }
    }
    if (m === 1140 && s.pantry) {
      s.pantry--;
      s.life.meals++;
      log("Home", "Cooked household dinner");
    }
    if (role("Nurse") && m % 90 === 0) s.clinic++;
    const clerk = role("Clerk"),
      supervisor = role("Supervisor");
    if (clerk && once("files")) {
      for (let i = 0; i < 3 && s.tray.length < 12; i++)
        s.tray.push({
          id: day + "-" + i,
          stage: "new",
          work: 0,
          due: t + 1440,
        });
    }
    for (const f of s.tray)
      if (f.stage === "missing" && t >= f.due) {
        f.stage = "returned";
        f.work = 0;
        log("Office", "Evidence received for " + f.id);
      }
    if (clerk) {
      const file = s.tray.find(
        (f) => f.stage !== "missing" && f.stage !== "ready",
      );
      if (file) {
        file.stage = "review";
        file.work += 5;
        if (file.work >= 45) {
          file.stage =
            file.id.endsWith("-1") && t < file.due ? "missing" : "ready";
          log(clerk.id, file.id + " · " + file.stage);
        }
      }
    }
    if (supervisor && m % 30 === 0) {
      const f = s.tray.find((f) => f.stage === "ready");
      if (f) {
        if (f.id.endsWith("-2") && !f.revised) {
          f.stage = "returned";
          f.work = 0;
          f.revised = true;
          s.returned++;
          log(supervisor.id, "Correction requested for " + f.id);
        } else {
          s.approved++;
          s.tray.splice(s.tray.indexOf(f), 1);
          log(supervisor.id, "Approved " + f.id);
        }
      }
    }
    const guest = role("Guest"),
      desk = role("Receptionist"),
      keeper = role("Housekeeper");
    if (desk && guest && s.room === "ready" && once("arrival")) {
      s.room = "occupied";
      s.stays++;
      s.life.guest = guest.id;
      log(desk.id, "Issued room 405 key");
    }
    if (!guest && s.room === "occupied") {
      s.room = "dirty";
      s.life.guest = "";
      log("Grand", "405 checkout · linen needed");
    }
    if (keeper && (s.room === "dirty" || s.room === "cleaning")) {
      s.room = "cleaning";
      s.clean += 5;
      if (s.clean === 35) {
        s.room = "ready";
        s.clean = 0;
        log(keeper.id, "Room 405 ready");
      }
    }
    const builder = role("Builder"),
      helper = role("Apprentice");
    if (builder && helper && !event.rain && s.materials > 0) {
      s.labor += 5;
      if (s.labor >= 150) {
        s.labor = 0;
        s.materials--;
        s.panels++;
        log(builder.id, "Fitted display panel " + s.panels);
      }
    }
    if (builder && s.panels === 6 && !s.inspected && m >= 900) {
      s.inspected = true;
      log(builder.id, "Gallery display inspected");
    }
    if (role("Guard") && m % 60 === 0) s.nightChecks++;
    const team = present.filter((p) => p.site === "court");
    if (m >= 700 && m < 870) {
      if (event.rain) {
        s.life.sport.pair = [];
        s.life.sport.bench = s.life.sport.receiver = -1;
        if (s.match === "playing") log("Court", "Rain stopped play");
        s.match = "rain";
        s.shooter = -1;
      } else if (team.length < 2) {
        s.life.sport.pair = [];
        s.life.sport.bench = s.life.sport.receiver = -1;
        s.match = "waiting";
        s.shooter = -1;
        if (m >= 735 && once("late")) {
          s.missed++;
          s.bond = Math.max(0, s.bond - 1);
          log("Court", "Meeting postponed");
        }
      }else if(s.flags.includes("break")&&m<835){
        s.match="finished";
        s.shooter=-1;
      }else if(s.round>=12&&m>=835&&s.round<18){
        const roster=plan.residents.filter(p=>p.site==="court");
        s.match="playing";
        s.shooter=courtRotation(s,team.map(p=>roster.indexOf(p)));
        s.life.sport.hit=(s.round+day)%3!==0;
        if(s.life.sport.hit)s.score[s.round%2]=s.score[s.round%2]!+2;
        if(++s.round===18){s.match="finished";s.shooter=-1;log("Court","Practice finished · heading home")}
      }else if(s.round===12&&m<835){
        once("break");s.match="finished";s.life.sport.energy=[100,100,100];s.life.sport.pair=[];s.life.sport.receiver=-1;s.life.sport.bench=-1;
        log("Court","Water break and conversation until 13:55")
      } else if (s.round < 12) {
        if (once("meeting")) {
          s.bond = Math.min(30, s.bond + 1);
          log(team[0]!.id, "Met for a pickup game");
        }
        s.match = "playing";
        const roster = plan.residents.filter((p) => p.site === "court");
        s.shooter = courtRotation(
          s,
          team.map((p) => roster.indexOf(p)),
        );
        const player = roster[s.shooter]!;
        const side = s.round % 2;
        s.life.sport.hit =
          (player.seed * 17 + day * 11 + s.round * 13) % 11 <
          (s.life.sport.energy[s.shooter]! < 35 ? 4 : 6);
        if (s.life.sport.hit) s.score[side] = s.score[side]! + 2;
        s.round++;
        if (s.round === 12) {
          s.games++;
          s.match = "finished";
          s.shooter = -1;
          log("Court", "Final " + s.score.join("–") + " · break before practice");
        }
      }
    } else if (s.match === "playing" || s.match === "rain") {
      s.match = "postponed";
      s.shooter = -1;
    }
  }
  function obstacles() {
    return [
      ...plan.residents.map((p) => {
        const q = liveLocate(p, s.time, s.motion);
        return {
          x: q.x,
          y: q.y,
          z: q.z,
          id: p.id,
          radius: q.driving ? 2.2 : 0.36,
        };
      }),
      ...vehiclesAt(plan, s.time, s.motion)
        .filter((v) => v.mode === "parked")
        .map((v) => ({ ...v.pose, id: v.driver ?? v.id, radius: 2.2 })),
    ];
  }
  function advance(delta: number, event: Incident = {}, traffic?: Traffic) {
    if (!Number.isFinite(delta) || delta < 0 || delta > 525600)
      throw Error("Bad neighbourhood delta");
    const target = s.time + delta;
    if (s.claims.length) s.claims = s.claims.filter((c) => c.until > target);
    if (traffic && delta > 0 && delta <= 0.35) {
      const frames = plan.residents.map((p) => ({
        p,
        q: liveLocate(p, s.time, s.motion),
      }));
      const items = [...traffic.items, ...obstacles()];
      for (const { p, q } of frames) {
        if (q.state !== "out" && q.state !== "back") continue;
        const prev = s.motion[p.id],
          base = locate(p, s.time - (prev?.lag ?? 0));
        let m = steer(
          p.id,
          base,
          q.driving ? 7 : 1.55,
          delta,
          { ...traffic, items },
          prev,
        );
        if(q.transfer)m={...neutral(),lag:prev?.lag??0};
        if (q.driving && p.motor) {
          const bay = q.state === "out" ? p.motor.end : p.motor.start;
          const distance = Math.hypot(q.x - bay.x, q.z - bay.z);
          if (distance < 14) {
            const occupied = items.some(
              (o) =>
                o.id !== p.id &&
                Math.abs(o.y - bay.y) < 1.45 &&
                Math.hypot(o.x - bay.x, o.z - bay.z) < o.radius + 1.25,
            );
            const reserved = claimBay(
              s.claims,
              p.id,
              [bay.id],
              target,
              occupied ? [bay.id] : [],
            );
            if (!reserved) {
              const cap = Math.min(m.rate, Math.max(0, (distance - 4) / 10));
              m.lag += delta * (m.rate - cap);
              m.rate = cap;
              m.reason = "Bay occupied";
            }
          }
        }
        const end=locate(p,target-m.lag);
        m=checkedStep(p.id,q,{x:end.x+m.dx,y:end.y,z:end.z+m.dz},q.driving,traffic,prev,m,delta);
        if (m.lag || m.dx || m.dz) s.motion[p.id] = m;
      }
    }
    // Spend delays at the next stationary interval. Split skips at work ticks.
    function settle(from: number, to: number) {
      if (to <= from) return;
      for (const id of Object.keys(s.motion)) {
        const p = plan.residents.find((r) => r.id === id)!;
        const m = s.motion[id]!;
        const start = to - m.lag;
        const q = schedule(p, start);
        if (q.state === "out" || q.state === "back") {
          if (!traffic || delta > 0.35)
            Object.assign(m, neutral(), { lag: m.lag });
          continue;
        }
        // Only stationary time may absorb a delay. Preserve overnight shifts.
        const end =
          q.state === "site"
            ? q.shift * 1440 + p.end
            : (q.shift + 1) * 1440 +
              p.start -
              (drives(p, q.shift + 1) ? p.motor!.minutes : p.minutes);
        const lag = Math.max(0, m.lag - Math.max(0, end - start));
        if (lag < 1e-8) delete s.motion[id];
        else s.motion[id] = { ...neutral(), lag };
      }
      // A late driver keeps the shared keys. Hold the next departure at home.
      for (const holder of shared) {
        const delay = s.motion[holder.id]?.lag ?? 0;
        if (
          !delay ||
          !drives(holder, Math.floor((to - delay) / 1440)) ||
          schedule(holder, to - delay).state === "home"
        )
          continue;
        for (const other of shared) {
          if (other === holder) continue;
          const day = Math.floor(to / 1440);
          if (!drives(other, day)) continue;
          const leave = day * 1440 + other.start - other.motor!.minutes;
          if (to >= leave && to - delay < day * 1440) {
            s.motion[other.id] = {
              ...neutral(),
              lag: to - leave + 0.000001,
              rate: 0,
              reason: "shared keys",
            };
          }
        }
      }
    }
    let cursor = s.time;
    for (let t = (Math.floor(s.time / 5) + 1) * 5; t <= target; t += 5) {
      settle(cursor, t);
      cursor = t;
      tick(t, event);
    }
    settle(cursor, target);
    s.time = target;
    if (s.claims.length)
      s.claims = s.claims.filter((c) => {
        const p = plan.residents.find((r) => r.id === c.driver);
        return !!p && liveLocate(p, target, s.motion).driving;
      });
  }
  advance(minute);
  return {
    advance,
    obstacles,
    get state() {
      return s;
    },
    save: () => structuredClone(s),
    restore(snapshot: DistrictSave | undefined, time: number) {
      if (snapshot && !validDistrict(snapshot))
        throw Error("Invalid neighbourhood state");
      if (snapshot?.registry && snapshot.registry !== registry)
        throw Error("Changed homes or stations require a registry migration");
      s = snapshot ? structuredClone(snapshot) : empty();
      s.street??=emptyStreet();s.motion ??= {};
      s.claims ??= [];
      s.duties ??= board();
      s.registry = registry;
      if (!s.life) {
        s.life = dailyLife();
        s.life.lunch.due = s.life.lunch.next =
          (s.day + Number(s.time % 1440 > 735)) * 1440 + 735;
        if (s.room === "occupied") s.life.guest = "WI-N316";
      }

      s.life.hiring??=dailyLife().hiring;
      if (!snapshot) advance(time);
    },
  };
}
export type BayChoice = { driver: string; bay: string; until: number };
export function claimBay(
  claims: BayChoice[],
  driver: string,
  options: string[],
  now: number,
  blocked: string[],
) {
  for (let i = claims.length - 1; i >= 0; i--)
    if (
      claims[i]!.until <= now ||
      claims[i]!.driver === driver ||
      blocked.includes(claims[i]!.bay)
    )
      claims.splice(i, 1);
  const bay = options.find(
    (id) => !blocked.includes(id) && !claims.some((c) => c.bay === id),
  );
  if (!bay) return;
  claims.push({ driver, bay, until: now + 8 });
  return bay;
}

export function vehiclesAt(
  plan: Neighbourhood,
  time: number,
  motion: DistrictSave["motion"] = {},
) {
  const result = [];
  const used = new Set<string>();
  for (const p of plan.residents) {
    const m = p.motor;
    if (!m || !drives(p, Math.floor((time - (motion[p.id]?.lag ?? 0)) / 1440)))
      continue;
    if (used.has(m.car)) {
      const index = result.findIndex((c) => c.id === m.car);
      if (schedule(p, time - (motion[p.id]?.lag ?? 0)).state === "home")
        continue;
      result.splice(index, 1);
    }
    used.add(m.car);
    const q = liveLocate(p, time, motion);
    const work = q.progress * m.minutes > m.durations[m.last]!;
    const pose = q.driving ? q : work ? m.end : m.start;
    result.push({
      id: m.car,
      driver: p.id,
      mode: q.driving ? "drive" : "parked",
      purpose: p.role,
      bay: q.driving ? null : work ? m.end.id : m.start.id,
      pose,
      trip: p.id + "/" + q.shift + "/" + q.state,
    });
  }
  for (const p of plan.residents)
    if (p.motor && !used.has(p.motor.car)) {
      used.add(p.motor.car);
      result.push({
        id: p.motor.car,
        driver: null,
        mode: "parked",
        purpose: "Off duty",
        bay: p.motor.start.id,
        pose: p.motor.start,
        trip: null,
      });
    }
  return result;
}
