import type { Day } from "./day";

// The local voice tracks are temporary timing guides. Keep the subtitle and cue IDs together.
export const lines = {
  rice: [
    "Charles",
    "Rice and beans. Two courses, if we serve them separately.",
    "We have rice and beans. That's almost two courses.",
  ],
  stew: [
    "Charles",
    "Rice, tomatoes, eggs. Even the hotel no try like this.",
    "Rice, tomatoes and eggs. Better than our hotel.",
  ],
  charles: ["Reggie", "So you delivered lunch before you ate yours?", "You delivered lunch before you ate yours?"],
  reggie: [
    "Reggie",
    "I carried lunch across town for this. Give me the bigger plate.",
    "I delivered lunch for this. Give me the bigger plate.",
  ],
  ride: [
    "Charles",
    "I even priced the bus. Conductor said the price was final.",
    "I tried to bargain with the conductor.",
  ],
  walked: ["Charles", "Transport cost me two legs and one good slipper.", "I wore out a slipper walking."],
  owed: ["Reggie", "Keep the change for Sodiq. We still owe him five hundred.", "We still owe Sodiq five hundred."],
  paid: ["Reggie", "At least the repair is paid for. That machine is ours again.", "At least we paid for the repair."],
  share: ["Charles", "Good thing we put our money together.", "Sharing our money helped."],
  empty: ["Charles", "So we have a generator, and the wind is still our fan.", "An empty tank. Open the window."],
  running: [
    "Charles",
    "Hear that? First business in Kala. Cold water, ten naira.",
    "With power we can sell cold water.",
  ],
  full: ["Charles", "Save that petrol till dark. I want to see my dinner.", "Let's save petrol for tonight."],
} as const;
export type Cue = keyof typeof lines;
export function supper(d: Day): Cue[] {
  const car = d.entries.some((e) => e.actor === "charles" && e.party === "Conductor");
  return [
    d.food === "Rice & beans" ? "rice" : "stew",
    d.courier!,
    car ? "ride" : "walked",
    d.debt ? "owed" : "paid",
    ...(d.entries.some((e) => e.id.startsWith("gift-")) ? ["share" as const] : []),
    d.running ? "running" : d.fuel || d.people.reggie.items.includes("Petrol can") ? "full" : "empty",
  ];
}
