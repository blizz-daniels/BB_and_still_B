import { atFlat, atHome, home, seed, sites } from "../world/kalagun";
import { freshCondition } from "../gameplay/vehicles/vehicle-condition";
import type { ProtagonistId as Actor, Wardrobe } from "../gameplay/characters/protagonist-definitions";
import { defaultWardrobe } from "../gameplay/characters/protagonist-definitions";

export type { Actor };
export const names = { charles: "Charles", reggie: "Reggie" };
export const other = (id: Actor) => (id === "charles" ? "reggie" : "charles");
export const naira = (kobo: number) => "₦" + (kobo / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 });
export const prices = { rice: 65000, stew: 95000, repair: 50000, petrol: 20000, fare: 10000, delivery: 120000 };
export const clock = (m: number) =>
  [Math.floor(m / 60) % 24, Math.floor(m % 60)].map((t) => String(t).padStart(2, "0")).join(":");
export const trading = (m: number) => m % 1440 >= 420 && m % 1440 < 1200;
export type Door = "door" | "gate" | "store" | "repair";
export type Contact = "Mommy Twins" | "Sodiq" | "Bisi" | "Conductor" | "Household";
export type Action =
  | "rice"
  | "stew"
  | "repairBill"
  | "credit"
  | "petrol"
  | "collect"
  | "place"
  | "start"
  | "offer"
  | "decline"
  | "pickup"
  | "deliver"
  | "fare"
  | "lend"
  | "settle"
  | "finish"
  | "grid"
  | "lamp"
  | "chair"
  | "wait"
  | "refuel";
type Entry = {
  id: string;
  actor: Actor;
  minute: number;
  party: Contact;
  amount: number;
  balance: number;
  reason: string;
  shared: boolean;
};
type Person = {
  x: number;
  y: number;
  z: number;
  heading: number;
  cash: number;
  bank: number;
  items: string[];
  knows: string[];
};
const person = (cash: number, x: number, z: number): Person => ({
  ...atHome(x, z),
  heading: home.yaw + Math.PI,
  y: 0.89,
  cash,
  bank: 0,
  items: [],
  knows: [],
});
export function newDay(wardrobe: Wardrobe = defaultWardrobe) {
  return {
    version: 1,
    seed,
    minute: 690,
    active: "charles" as Actor,
    wardrobe: structuredClone(wardrobe),
    people: { charles: person(80000, 6.24, 5.35), reggie: person(70000, 3.86, 6.43) },
    doors: { gate: false, door: false, store: false, repair: false },
    grid: true,
    lamp: true,
    chair: false,
    food: "",
    generator: "workshop" as "workshop" | "paid" | "trolley" | "connected",
    debt: 0,
    fuel: 0,
    running: false,
    delivery: "available" as "available" | "accepted" | "carrying" | "done",
    courier: null as Actor | null,
    extra: undefined as undefined | { courier: Actor; delivery: "accepted" | "carrying" | "done" },
    entries: [] as Entry[],
    greetings: {} as Record<string, number> | undefined,
    memories: [] as { actor: Actor; source: Contact; fact: string; minute: number }[],
    bus: { distance: 0, wait: 9, returning: false, passenger: null as Actor | null, requested: false, trips: 0 },
    car: { ...sites.car, yaw: Math.PI, driver: null as Actor | null, fuel: 65, condition: freshCondition() },
    finished: false,
    recap: true,
    simple: false,
    volume: 0.72,
    fov: 64,
    sensitivity: 1,
    scale: 1,
  };
}
export type Day = ReturnType<typeof newDay>;
// Completed v1 saves predate the optional second order.
export function currentOrder(d: Day) {
  return d.finished ? d.extra ?? { delivery: "available" as const, courier: null } : d;
}
export const powered = (d: Day) => d.lamp && (d.grid || d.running);
export const ready = (d: Day) =>
  !d.finished &&
  !!d.food &&
  d.generator === "connected" &&
  d.delivery === "done" &&
  atFlat(d.people.charles) &&
  atFlat(d.people.reggie);
export function advance(d: Day, minutes: number) {
  d.minute += minutes;
  if (d.running) {
    d.fuel = Math.max(0, d.fuel - minutes);
    if (!d.fuel) {
      d.running = false;
      return "The generator has gone quiet. Buy petrol from Sodiq.";
    }
  }
}
export function destiny(d: Day, id: Actor) {
  const recent = d.entries.filter((e) => e.actor === id);
  return {
    Relationship: 30 + recent.filter((e) => e.shared).length * 8 + Number(d.finished) * 24,
    Wealth: Math.min(100, Math.round(d.people[id].cash / 2200)),
    Reputation:
      15 +
      Number(d.courier === id && d.delivery === "done") * 48 +
      Number(id === "reggie" && d.generator === "connected") * 15,
  };
}
export function transact(d: Day, action: Action): string {
  const id = d.active,
    p = d.people[id],
    friend = d.people[other(id)];
  const once = (key: string) => d.entries.some((e) => e.id === key);
  function record(key: string, party: Contact, reason: string, amount = 0, shared = false) {
    if (once(key) || p.cash + amount < 0) return false;
    p.cash += amount;
    d.entries.push({ id: key, actor: id, minute: d.minute, party, amount, balance: p.cash, reason, shared });
    d.memories.push({ source: party, actor: id, fact: key, minute: d.minute });
    p.knows.push(key);
    return true;
  }
  const short = "Cash is short. Take Mommy Twins’ delivery on foot or share cash back home.";
  if (
    ["rice", "stew", "offer", "pickup", "repairBill", "credit", "collect", "petrol", "settle"].includes(action) &&
    !trading(d.minute)
  )
    return "Closed. Open 07:00 to 20:00. Wait from the pause menu.";
  // After the one-time job, protect the minimum shopping money even if Reggie earned it.
  const optionalCost =
    action === "fare"
      ? prices.fare
      : action === "settle"
        ? d.debt
        : action === "petrol"
          ? prices.petrol
          : action === "repairBill"
            ? prices.repair
            : 0;
  if (!d.food && d.delivery === "done" && optionalCost && p.cash + friend.cash - optionalCost < prices.rice)
    return "Keep ₦650 for rice and beans. Share cash at the flat or put the repair on account.";
  switch (action) {
    case "rice":
    case "stew": {
      if (id !== "charles") return "Charles has the shopping list. Switch with Q.";
      if (d.food) return "The shopping is already paid for.";
      const bag = action === "rice" ? "Rice & beans" : "Rice, tomatoes & eggs";
      if (!record("food", "Mommy Twins", bag, -prices[action], true)) return short;
      d.food = bag;
      p.items.push(bag);
      return bag + " packed. Keep the receipt.";
    }
    case "offer": {
      const order = currentOrder(d);
      if (order.delivery !== "available") return "Ticket already claimed.";
      if (!record(d.finished ? "extra-ticket" : "ticket", "Mommy Twins", "Accepted Bisi’s order"))
        return "Ticket already claimed.";
      if (d.finished) d.extra = { courier: id, delivery: "accepted" };
      else { d.courier = id; d.delivery = "accepted"; }
      return "Pick up the sealed order here. Bisi runs motor park dispatch.";
    }
    case "decline":
      return "No wahala. Come back if you change your mind.";
    case "pickup": {
      const order = currentOrder(d);
      if (order.delivery !== "accepted" || order.courier !== id) return "The named courier must collect the order.";
      if (!record(d.finished ? "extra-order" : "order", "Mommy Twins", "Collected sealed order"))
        return "Already collected.";
      p.items.push("Sealed order");
      order.delivery = "carrying";
      return "Only Bisi at dispatch can sign for this. Follow the gold route.";
    }
    case "deliver": {
      const order = currentOrder(d);
      if (order.delivery === "done") return "Bisi already signed. Payment is in the journal.";
      if (order.courier !== id || !p.items.includes("Sealed order") || order.delivery !== "carrying")
        return "Bring the sealed order from Mommy Twins in person.";
      if (!record(d.finished ? "extra-payout" : "payout", "Bisi", "Signed delivery", prices.delivery))
        return "Already signed.";
      p.items.splice(p.items.indexOf("Sealed order"), 1);
      order.delivery = "done";
      return "Bisi • Correct! The drivers can eat now. +" + naira(prices.delivery);
    }
    case "repairBill":
    case "credit":
      if (id !== "reggie" || d.generator !== "workshop") return "The repair ticket is in Reggie’s name.";
      if (
        !record(
          "repair",
          "Sodiq",
          action === "credit" ? "Repair on credit" : "Generator repair",
          action === "credit" ? 0 : -prices.repair,
          true,
        )
      )
        return short;
      d.debt = action === "credit" ? prices.repair : 0;
      d.generator = "paid";
      return "Your unit is K17. Take it on my hand trolley. No passengers with fuel equipment.";
    case "settle":
      if (!d.debt) return "Bill cleared.";
      if (!record("settled", "Sodiq", "Paid repair debt", -d.debt, true)) return short;
      d.debt = 0;
      return "That clears the bill.";
    case "petrol":
      if (id !== "reggie" || p.items.includes("Petrol can") || d.fuel > 0) return "Reggie needs an empty can.";
      if (!record("fuel-" + d.entries.length, "Sodiq", "Petrol can", -prices.petrol, true)) return short;
      p.items.push("Petrol can");
      return "Forty minutes of fuel. Fill the tank outside at home.";
    case "collect":
      if (id !== "reggie" || d.generator !== "paid") return "Check the repair bill first.";
      record("K17", "Sodiq", "K17 on trolley");
      p.items.push("K17");
      d.generator = "trolley";
      return "Walk K17 to the outside pad inside your gate.";
    case "place":
      if (id !== "reggie" || d.generator !== "trolley" || !p.items.includes("K17"))
        return "Bring K17 from Sodiq’s workshop.";
      p.items.splice(p.items.indexOf("K17"), 1);
      record("install", "Household", "Connected K17 outdoors", 0, true);
      d.generator = "connected";
      return p.items.includes("Petrol can")
        ? "Connected. Fill the tank before starting."
        : "Connected, tank empty. Sodiq sells petrol.";
    case "refuel":
      if (d.generator !== "connected" || !p.items.includes("Petrol can") || d.running)
        return "Bring a petrol can to the stopped generator.";
      p.items.splice(p.items.indexOf("Petrol can"), 1);
      d.fuel = 40;
      return "Tank full. Start the generator here.";
    case "start":
      if (d.generator !== "connected" || !d.fuel) return "Tank empty. Reggie can buy petrol at Sodiq’s.";
      d.running = !d.running;
      return d.running ? "K17 is running. Only your flat is connected." : "Generator off.";
    case "fare":
      if (d.bus.passenger || d.bus.wait <= 0 || p.items.includes("K17"))
        return "Wait for the next service. No trolleys on board.";
      if (!record("fare-" + d.bus.trips, "Conductor", "Road 8 shuttle", -prices.fare)) return short;
      d.bus.passenger = id;
      d.bus.requested = false;
      return "Fare paid. F requests the next stop.";
    case "lend":
      if (!atFlat(p) || !atFlat(friend)) return "Both friends must be at home.";
      if (!record("gift-" + d.entries.length, "Household", "Shared cash with " + names[other(id)], -10000, true))
        return short;
      friend.cash += 10000;
      d.entries.push({
        id: "received-" + d.entries.length,
        actor: other(id),
        party: "Household",
        reason: "From " + names[id],
        amount: 10000,
        balance: friend.cash,
        minute: d.minute,
        shared: false,
      });
      return "Passed ₦100 to " + names[other(id)] + ".";
    case "finish":
      if (!ready(d)) return "Both friends must be home with the errands complete.";
      d.finished = true;
      record("supper", "Household", "Compared notes over supper", 0, true);
      for (const actor of [p, friend])
        actor.knows.push(...["food", "install", "payout", "supper"].filter((k) => !actor.knows.includes(k)));
      return "Day one complete • Optional second order at Mommy Twins, 07:00–20:00.";
    case "grid":
      d.grid = !d.grid;
      return d.grid ? "District power restored." : "Grid outage. Only backup circuits have power.";
    case "lamp":
      d.lamp = !d.lamp;
      return !d.lamp ? "Lamp off." : powered(d) ? "Lamp on." : "No power. Check the outdoor generator.";
    case "chair":
      d.chair = !d.chair;
      return "Armchair moved.";
    case "wait":
      return advance(d, 60) ?? "One hour later.";
  }
}
