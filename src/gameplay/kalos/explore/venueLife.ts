import { foodHall,seatX } from "./floorPlan";
import { sitAt, type SeatKind } from "./pose";
import * as T from "three";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { neighbours } from "../../kalagun/neighbours";
import { performResident as perform } from "../../kalagun/cast/performance";
import { grandX, grandY, grandZ, guestY } from "./grand";
import {
  atCounter,
  counterZ,
  range,
  places,
  visit,
  type Venue,
  type Point,
} from "./places";

type Room = Venue | "lobby" | "gallery";
type Job =
  | "Reception"
  | "Host"
  | "Guest"
  | "Visitor"
  | "Diner"
  | "Clerk"
  | "Customer"
  | "Attendant";
type Spot = Point & { job: Job; yaw: number; seat?: number; kind?:SeatKind; to?: Point };
const front = (j: Job) => j === "Reception" || j === "Host";
export function occupants(room: Room, minute: number) {
  const plan: Spot[] = [];
  const add = (
    job: Job,
    x: number,
    z: number,
    yaw = Math.PI,
    seat?: number,
    to?: Point,
  ) => {
 const kind:SeatKind|undefined=!seat?undefined:room==="lobby"?"grand":seat>.56?"lounge":job==="Diner"?"dining":job==="Clerk"?"desk":typeof room!=="string"&&["Cinema","Event centre"].includes(room.kind)?"cinema":"waiting";
 plan.push({job,x,z,yaw,seat,kind,to});
 };
  const daytime = minute >= 420 && minute < 1320;
  if (room === "gallery") {
    add("Attendant", -17, 0.33, -Math.PI / 2, undefined, { x: -4, z: 0.33 });
    add("Guest", 16, -0.45, Math.PI / 2, undefined, { x: 4, z: -0.45 });
  } else if (room === "lobby") {
    for (const x of [9.35, 12.65]) add("Reception", x, 0.94);
    for (const x of [7.6, 12.65])
      add("Guest", x, 10.65, 0, undefined, { x, z: 3.59 });
    add("Guest", -7.6, 3.98, Math.PI, 0.59);
    add("Guest", -7.6, 7.62, 0, 0.59);
    if (daytime) {
      add("Guest", -12.6, 3.98, Math.PI, 0.59);
      add("Guest", 15.65, 9.8, 0, undefined, { x: 15.65, z: 4.2 });
    }
  } else {
    const desk = counterZ(room),
      x = seatX(room);
    add(room.category === "Food" ? "Host" : "Reception", -0.26, foodHall(room) ? -room.l/2+2.35 : desk - 1.02);
    const hospitality = room.category === "Hospitality";
    for (const side of [1, -1]) {
      if (!daytime && side < 0) continue;
      add(
        hospitality ? "Guest" : room.sale ? "Customer" : "Visitor",
        side * 1.34,
        room.l / 2 - 1.48,
        0,
        undefined,
        { x: side * 1.34, z: desk + 1.22 },
      );
    }
    if (room.category === "Food") {
      const rush =
        (minute >= 690 && minute < 960) || (minute >= 1080 && minute < 1260);
      for (let i = 0; i < (rush ? 3 : daytime ? 2 : 1); i++) {
        const a = (i % 2 ? -1 : 1) * (room.w >= 20 ? 3.53 : x),
          z = -0.43 + (i === 2 ? room.l * 0.265 : 0);
        for (const side of [-1, 1])
          add("Diner", a, z + side * 0.92, side > 0 ? 0 : Math.PI, 0.52);
      }
    } else if (
      (room.category === "Care" || room.category === "Emergency") &&
      room.kind !== "fire"
    ) {
      add("Visitor", -x, 0.2, 0, 0.52);
      if (room.kind === "police" || room.kind === "watch")
        add("Visitor", x, 0.2, 0, 0.52);
    } else if (
      room.category === "Workplaces" ||
      room.kind === "Travel agency"
    ) {
      for (const side of [-1, 1])
        add("Clerk", side * (x + 0.83), 2.03, 0, 0.52);
    } else if (room.kind === "Cinema" || room.kind === "Event centre") {
      for (const side of [-1, 1]) add("Visitor", side * x, 0.89, 0, 0.52);
    } else if (
      room.category === "Housing" ||
      hospitality ||
      room.kind === "Clubhouse"
    ) {
      for (const side of [-1, 1])
        add(hospitality ? "Guest" : "Visitor", side * x, room.category==="Housing"||room.code.startsWith("WI-H-")?.35:-.5, Math.PI, 0.585);
    } else if (room.kind === "Salon") {
      add("Customer", x + 1, desk + 1.22, 0, 0.52);
    }
  }
  return plan;
}

export type Dialogue = {
  name: string;
  job: Job;
  text: string;
  choices: string[];
};
function exchange(room: Room, job: Job, returning: boolean) {
  const v = typeof room === "string" ? undefined : room;
  const menu = v?.sale;
  const venue = v?.name ?? "Kalos Grand";
  const options: [string, string][] = [];
  let greeting = returning
    ? "Good to see you again."
    : "Welcome to " + venue + ". How can I help?";
  if (front(job)) {
    if (!v) {
      options.push(["Check in", ""]);
    } else if (menu) {
      options.push(["Order " + menu[0] + " · ₦" + menu[1], ""]);
    } else if (v.category === "Care" || v.kind === "hospital") {
      options.push([
        "Where do I wait?",
        "Give your name here first. We’ll call you when the team is ready.",
      ]);
    } else if (v.category === "Hospitality") {
      options.push([
        "Ask about rooms",
        "We’re full this evening. Try the Kalos Grand for a suite.",
      ]);
    } else if (v.category === "Retail") {
      options.push([
        "How do I pay?",
        "Bring your items here. I can help you at the till.",
      ]);
    } else if (v.category === "Workplaces") {
      options.push([
        "I have a meeting",
        "Please wait by the desk while I check who’s available at " +
          v.name +
          ".",
      ]);
    } else if (v.category === "Services") {
      options.push([
        "Walk-ins welcome?",
        "Yes. Leave your name at this desk and we’ll call you in turn.",
      ]);
    } else if (v.category === "Housing") {
      options.push([
        "Visiting a resident",
        "Tell me who you’re here to see. I’ll call upstairs.",
      ]);
    } else {
      options.push([
        "Make an enquiry",
        visit(v).startsWith(v.name)
          ? "You’re at " + v.name + ". Quote " + v.code + " when you call back."
          : visit(v),
      ]);
    }
    options.push([
      menu ? "What’s popular?" : "Find nearby food",
      menu
        ? "The regulars come for our " +
          menu[0].toLowerCase() +
          ". You can order right here."
        : "",
    ]);
  } else {
    greeting = returning
      ? "Back so soon, Charles?"
      : job === "Diner"
        ? "Hello! We’re just having a bite."
        : job === "Attendant"
          ? "Looking for the lift?"
          : "Hello! How’s your day going?";
    options.push(
      job === "Diner"
        ? [
            "How’s the food?",
            "I’d come back for the " +
              menu?.[0].toLowerCase() +
              ". Order at the counter.",
          ]
        : job === "Clerk"
          ? [
              "Do you work here?",
              "Yes, I handle the paperwork. Reception can help with enquiries.",
            ]
          : job === "Guest"
            ? [
                "Checking in?",
                "I’ve got a booking. My friends are already in the lounge.",
              ]
            : job === "Attendant"
              ? [
                  "Where’s the lift?",
                  "In the middle of the gallery, across from the floor sign.",
                ]
              : job === "Customer"
                ? [
                    "What are you buying?",
                    menu
                      ? "I’m picking up " +
                        menu[0].toLowerCase() +
                        " for a friend."
                      : "I’ve come to pick up an order.",
                  ]
                : [
                    "Is there a queue?",
                    "I’m waiting for an appointment. You can go straight to the desk.",
                  ],
    );
    options.push(["Find nearby food", ""]);
  }
  return { greeting, options };
}
function cast(spot: Spot, id: number) {
  const profile = neighbours[id % neighbours.length]!;
  const staff =
    front(spot.job) || spot.job === "Attendant" || spot.job === "Clerk";
  const recipe = neighbourRecipe(
    staff
      ? {
          ...profile,
          kit: "office",
          appearance: {
            ...profile.appearance,
            shirt: spot.job === "Host" ? 0x8a3821 : 0x085459,
            trim: 0xffcc71,
            trousers: 0x202735,
            height: 1.055,
          },
        }
      : profile,
  );
  const root = createSkin(recipe, profile.name).root;
  const anim = perform(root, (id * 0.237) % 1);
  anim.reset();
  root.position.set(spot.x, 0.025, spot.z);
  root.rotation.y = spot.yaw;
  const seatAnchor=new T.Vector3(spot.x,0,spot.z);
  let phase = id * 1.719,
    back = !!spot.to && id % 2 === 0,
    pause = spot.to ? (back ? 5 + (id % 5) : (id % 5) * 0.48) : 0;
  // Stagger arrivals. A visitor can already be asking a question when
  // Charles reaches the door. Leave the other lane for new arrivals.
  if (spot.to && back) root.position.set(spot.to.x, 0.025, spot.to.z);
  return {
    root,
    spot,
    name: profile.name,
    get asking() {
      return !!spot.to && back && pause > 0 && spot.to.z !== spot.z;
    },
    step(
      dt: number,
      focus: Point | undefined,
      player: Point,
      speakingTurn: boolean,
      partner?: Point,
      free?: (q: Point) => boolean,
    ) {
      phase += dt;
      let face = focus ?? partner,
        speed = 0;
      const pos = root.position;
      if (spot.to && !focus) {
        pause = Math.max(0, pause - dt);
        if (!pause) {
          const goal = back ? spot : spot.to;
          const d = range(goal, pos);
          face = goal;
          if (d < 0.035) {
            back = !back;
            // Finish the visit at the counter, then linger before the next errand.
            pause = back
              ? 9 + (id % 9)
              : 45 + Math.floor((phase * 7 + id) % 71);
          } else {
            const stride = Math.min(d, dt * (1.05 + (id % 4) * 0.085));
            const x = pos.x + ((goal.x - pos.x) * stride) / d,
              z = pos.z + ((goal.z - pos.z) * stride) / d;
            if (
              (!free || free({ x, z })) &&
              (range({ x, z }, player) > 0.78 ||
                range({ x, z }, player) > range(pos, player))
            ) {
              pos.set(x, pos.y, z);
              speed = stride / Math.max(0.001, dt);
            }
          }
        }
      }
      const heading =
        face && !spot.seat
          ? Math.atan2(pos.x - face.x, pos.z - face.z)
          : spot.yaw;
      const delta = heading - root.rotation.y;
      root.rotation.y +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 9));
      const speaking = !!focus || (!!partner && speakingTurn);
      const handoff = !!partner && this.asking && pause < 1.1 && !focus;
      if (spot.seat) {
        root.userData.motion = "Sit";
        sitAt(root, spot.kind!, seatAnchor, phase, speaking);
        anim.speech(dt, speaking);
        return;
      }
      anim.update(
        dt,
        speed,
        true,
        speed
          ? "Stroll"
          : handoff
            ? "Reach"
            : speaking
              ? "Talk"
              : partner && phase % 3 < 0.9
                ? "Nod"
                : front(spot.job)
                  ? phase % 9 < 1
                    ? "Reach"
                    : "Formal"
                  : "Fold",
      );
      anim.layer(dt, speaking && !handoff ? "Converse" : undefined);
    },
    dispose() {
      anim.dispose();
      root.traverse((o) => {
        if (o instanceof T.SkinnedMesh) {
          o.skeleton.dispose();
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}

export function venueLife(
  world: T.Scene,
  reservedDining?: string,
  visible?: (a: T.Vector3, b: T.Vector3, counter: boolean) => boolean,
) {
  const group = new T.Group(),
    seen = new Set<string>();
  world.add(group);
  let active: Room | undefined,
    people: ReturnType<typeof cast>[] = [],
    near: (typeof people)[number] | undefined,
    chat: typeof near;
  let dialogue: Dialogue | undefined,
    checkedIn = false;
  let serviceOffer=false;
  const close = () => {
    serviceOffer=false;
    chat = undefined;
    dialogue = undefined;
  };
  function clear() {
    close();
    near = undefined;
    active = undefined;
    people.forEach((a) => a.dispose());
    people = [];
    group.clear();
  }
  return {
    get count() {
      return people.length;
    },
    get speaker() {
      return chat?.root.getWorldPosition(new T.Vector3());
    },
    reset() {
      clear();
      seen.clear();
      checkedIn = false;
    },
    get available() {
      return !!near;
    },
    get dialogue() {
      return dialogue;
    },
    close,
    begin(offer?:(v:Venue)=>string|undefined) {
      if (!near || !active) return;
      chat = near;
      const {
        name,
        spot: { job },
      } = chat;
      const key = (typeof active === "string" ? active : active.code) + name;
      const { greeting, options } = exchange(active, job, seen.has(key));
      if(typeof active!=="string" && front(job)){
        const service=offer?.(active);
        serviceOffer=!!service;
        if(service)options[0]=[service,""];
      }
      seen.add(key);
      if (active === "lobby" && front(job) && checkedIn)
        options[0]![0] = "Find my suite";
      dialogue = {
        name,
        job,
        text: greeting,
        choices: [...options.map((o) => o[0]), "Bye"],
      };
    },
    choose(n: number, order: (p: Venue) => string, pin?: (p: Venue) => void) {
      if (!active || !chat || !dialogue) return;
      const option = exchange(active, chat.spot.job, true).options[n];
      if (!option || n >= dialogue.choices.length - 1) {
        close();
        return;
      }
      let text = option[1];
      if (active === "lobby" && front(chat.spot.job) && n === 0) {
        text =
          (checkedIn
            ? "You’re in 601, Charles."
            : "You’re checked in, Charles. Suite 601.") +
          " Take the lift to six and follow the room signs.";
        checkedIn = true;
        dialogue = {
          ...dialogue,
          text,
          choices: ["Find my suite", ...dialogue.choices.slice(1)],
        };
        return;
      }
      if (n === 0 && typeof active !== "string" && front(chat.spot.job) &&
        (!text || serviceOffer)) {
        text = order(active);
        dialogue = { ...dialogue, text, choices: ["Thanks"] };
        return;
      }
      if (!text) {
        const at = group.position;
        const food = places
          .filter((p) => p.category === "Food" && p !== active)
          .reduce((a, b) => (range(a.door, at) < range(b.door, at) ? a : b));
        pin?.(food);
        text = "Try " + food.name + ". I’ve marked it on your map.";
      }
      dialogue = { ...dialogue, text };
    },
    update(
      dt: number,
      player: T.Vector3,
      v: Venue | undefined,
      inside: boolean,
      minute: number,
      allowed: boolean,
      market: boolean,
    ) {
      const hotel =
        !market &&
        Math.abs(player.x - grandX) < 22 &&
        player.z > grandZ - 13 &&
        player.z < grandZ + 22;
      const room: Room | undefined = market
        ? undefined
        : (v ??
          (hotel
            ? player.y > grandY + guestY - 2
              ? "gallery"
              : player.y < grandY + 5
                ? "lobby"
                : undefined
            : undefined));
      if (active !== room) {
        clear();
        active = room;
        if (room) {
          group.position.set(
            v?.x ?? grandX,
            v?.floor ?? grandY + (room === "gallery" ? guestY : 0),
            v?.z ?? grandZ,
          );
          group.rotation.y = v?.r ?? 0;
          people = occupants(room, minute)
            .filter(
              (spot) =>
                !v ||
                v.code !== reservedDining ||
                spot.job !== "Diner" ||
                spot.z > 1,
            )
            .map((spot, i) => cast(spot, (v?.seed ?? 22) + i * 9));
          group.add(...people.map((a) => a.root));
        }
      }
      if (!room) return;
      const local = group.worldToLocal(player.clone());
      const point = (q: Point) =>
        group.localToWorld(new T.Vector3(q.x, 0, q.z));
      const sees = (a: Point, b: Point, counter = false) =>
        !visible || visible(point(a), point(b), counter);
      const inReach = allowed && inside && Math.abs(local.y) < 2.5;
      const desk = v
        ? atCounter(v, player)
        : room === "lobby" &&
          local.x > 6 &&
          local.x < 16 &&
          local.z > 1.3 &&
          local.z < 4.95;
      if (
        chat &&
        (!inReach ||
          !sees(chat.root.position, local, front(chat.spot.job)) ||
          range(chat.root.position, local) > (front(chat.spot.job) ? 4.9 : 3.1))
      )
        close();
      let best = Infinity;
      near = undefined;
      for (const a of people) {
        const pos = a.root.position;
        const client = people.find(
          (b) =>
            a !== b &&
            chat !== b &&
            ((front(a.spot.job) && b.asking) ||
              (a.asking && front(b.spot.job)) ||
              (a.spot.job === "Diner" &&
                b.spot.job === "Diner" &&
                a.spot.x === b.spot.x &&
                a.spot.yaw !== b.spot.yaw &&
                Math.abs(
                  a.spot.z - b.spot.z - (a.spot.yaw === 0 ? 1.84 : -1.84),
                ) < 0.01)) &&
            range(pos, b.root.position) < 3.5 &&
            sees(pos, b.root.position, true),
        );
        a.step(
          dt,
          chat === a ? local : undefined,
          local,
          (a.spot.job === "Diner" ? a.spot.yaw === 0 : front(a.spot.job)) ===
            (Math.floor(minute / 3.51) % 2 === 0),
          client?.root.position,
          (q) =>
            !people.some(
              (b) =>
                b !== a &&
                range(q, b.root.position) < 0.75 &&
                range(q, b.root.position) < range(pos, b.root.position),
            ),
        );
        if (!sees(pos, local, front(a.spot.job))) continue;
        if (!inReach || (room === "gallery" && local.z < -1.9)) continue;
        const d = range(pos, local),
          staff = front(a.spot.job);
        if (staff ? !desk || v?.kind === "police" : desk || d > 2.12) continue;
        if (d < best) {
          best = d;
          near = a;
        }
      }
    },
    dispose() {
      clear();
      world.remove(group);
    },
  };
}
