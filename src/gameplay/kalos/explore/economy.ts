import {
  routes,
  stops,
  nextStop,
  type Driver,
  type Place,
  type Stop,
} from "./flow.ts";

export const distance = (a: Place, b: Place) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const stands: [number, number, number, string, string, number, string][] = [
  [0, -22, 13.9, "Aunty B", "Pineapple", 80, "#c64d31"],
  [0, -141, 11.4, "Eka", "Plantain", 60, "#187169"],
  [0, 1906, 10.5, "Ife", "Coconut", 90, "#ac4b22"],
  [0, 735, 10, "Sola", "Oranges", 50, "#14725b"],
  [1, 180, 12.4, "Eno", "Bananas", 60, "#245082"],
  [1, 713, 12.4, "Zara", "Mango", 80, "#d05b20"],
  [1, 1614, 12.4, "Bayo", "Coconut", 90, "#137662"],
  [1, 3022, 12.4, "Didi", "Pineapple", 80, "#a93233"],
  [1, 4296, 12.4, "Dapo", "Oranges", 50, "#217395"],
  [2, 469, 11.2, "Bisola", "Mango", 80, "#cb4626"],
  [2, 1208, 10.2, "Uche", "Plantain", 60, "#227466"],
  [3, 271, 9.5, "Ireti", "Bananas", 60, "#902d48"],
];
export const markets = stands.map(
  ([route, s, offset, name, product, price, tint], id) => {
    const r = routes[route]!,
      p = r.pose(s, 1, -offset);
    return {
      ...p,
      route,
      s,
      offset,
      id,
      name,
      product,
      price,
      tint,
      customer: r.pose(s, 1, 1.65 - offset),
    };
  },
);
export const fare = 100;
export const policeBond = 250;
export function trading() {
  let bond = 0;
  let balance = 1000,
    ride: Driver | undefined,
    requested: Stop | undefined;
  const basket: string[] = [];
  const visited = new Set<number>();
  let origin = -1;
  function buy(m: (typeof markets)[number]) {
    if (balance < m.price) return "Not enough cash";
    const repeat = visited.has(m.id);
    visited.add(m.id);
    balance -= m.price;
    basket.push(m.product);
    return (
      m.name +
      " · " +
      (!repeat
        ? "Enjoy the " + m.product.toLowerCase() + "!"
        : "Good to see you again!") +
      "  ·  ₦" +
      balance +
      " left"
    );
  }
  function board(bus: Driver) {
    if (
      ride ||
      bus.dwell <= 0 ||
      bus.dwell > 4.1 ||
      bus.speed > 0.25 ||
      balance < fare ||
      bus.model !== 8 ||
      bus.dir !== -1
    )
      return false;
    origin = bus.stopId;
    ride = bus;
    balance -= fare;
    return true;
  }
  function request() {
    if (!ride) return;
    requested ??=
      ride.dwell > 0 && ride.stopId !== origin
        ? stops[ride.stopId]!
        : nextStop(ride.route, ride.s);
    return requested;
  }
  // Traffic marks a stop served on the first tick after its dwell. When
  // every landing was occupied, retain the fare and try the next platform.
  function missedStop() {
    if (!ride?.served || !requested || ride.stopId !== requested.id) return;
    requested = nextStop(ride.route, requested.s);
    return requested;
  }
  function alight(safe: boolean) {
    if (
      !ride ||
      !requested ||
      ride.stopId !== requested.id ||
      ride.dwell <= 0 ||
      ride.speed > 0.25 ||
      !safe
    )
      return false;
    ride = undefined;
    requested = undefined;
    return true;
  }
  return {
    snapshot() {
      return { balance, bond, basket: [...basket], visited: [...visited] };
    },
    restore(data: import("./checkpoint").IslandSave["wallet"]) {
      balance = data.balance;
      bond = data.bond;
      basket.splice(0, basket.length, ...data.basket);
      visited.clear();
      for (const id of data.visited) visited.add(id);
    },
    get bond() {
      return bond;
    },
    payArrestFine() {
      const fine=Math.min(balance,315);
      balance-=fine;
      return fine;
    },
    postBond() {
      if (bond || balance < policeBond) return false;
      bond = policeBond;
      balance -= bond;
      return true;
    },
    collectBond() {
      const amount = bond;
      bond = 0;
      balance += amount;
      return amount;
    },
    earn(amount:number){
      if(!Number.isSafeInteger(amount)||amount<=0||balance+bond+amount>1000)return false;
      balance+=amount;return true;
    },
    charge(amount:number){
      if(!Number.isSafeInteger(amount)||amount<=0||amount>balance)return false;
      balance-=amount;return true;
    },
    order(product: string, price: number) {
      if (price > balance) return "Not enough cash";
      balance -= price;
      basket.push(product);
      return product + " · ₦" + balance + " left";
    },
    buy,
    board,
    request,
    alight,
    missedStop,
    basket,
    get balance() {
      return balance;
    },
    get ride() {
      return ride;
    },
    get requested() {
      return requested;
    },
  };
}
