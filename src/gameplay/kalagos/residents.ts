import type { ScheduledActivity, WalkAnchor } from "../society/schedule";
import type { Point } from "../../world/world-blueprint";

export const citizenCategories = ["ambient", "persistent", "significant", "major"] as const;
export type CitizenCategory = typeof citizenCategories[number];

export interface CitizenAppearance {
  kit?: import("../kalagun/neighbours").Kit;
  build?: number;
  smile?: number;
  shoes?: number;
  skin: number;
  hair: number;
  shirt: number;
  trim: number;
  trousers: number;
  height: number;
  style: "twists" | "headwrap" | "crop" | "cap";
}

export interface CitizenDefinition {
  id: string;
  name: string;
  occupation: string;
  personality: "observant" | "sociable" | "practical" | "patient" | "careful" | "direct";
  category: CitizenCategory;
  pace: number;
  appearance: CitizenAppearance;
  routine: readonly ScheduledActivity[];
  workLine: string;
  tip: string;
  helpLine: string;
}

const anchor = (at: Point, node: Point, facing = 0): WalkAnchor => ({ at, node, facing });
const entry = (minute: number, at: WalkAnchor, activity: string): ScheduledActivity => ({ minute, anchor: at, activity });
const southAvenue: Point = [-20, 5.55];
const northAvenue: Point = [-20, -5.55];
const gardenCrossing: Point = [26, -12];
const traders: Point = [-22, -28.6];

const printCorner = anchor([-23.78, 5.64], southAvenue, -1.50);
const radioCorner = anchor([-22.13, 5.63], southAvenue, 1.50);
const printShop = anchor([-30.65, -5.58], northAvenue, Math.PI);
const flatCourt = anchor([-21.4, 9.65], [-20, 10], 0);
const shopPavement = anchor([-18.55, -5.73], northAvenue, Math.PI);
const gardenGate = anchor([25.45, -12.05], gardenCrossing, 1.40);
const gardenPath = anchor([26.1, -21.6], [26, -23], Math.PI);
const gardenBench = anchor([27.25, -11.65], gardenCrossing, -1.40);
const marketRow = anchor([-22.9, -28.55], traders, Math.PI);
const marketExit = anchor([-36.45, -28.63], [-38, -28.6], -1.15);
const bukaPavement = anchor([27.8, 5.58], [26, 5.55], 0);
const tradersPavement = anchor([-33.3, -16.45], [-38, -16.4], Math.PI);

export const residents = [
  {
    id: "tomi-adebayo", name: "Tomi Adebayo", occupation: "Print shop operator", personality: "observant",
    category: "ambient", pace: 1.24,
    appearance: { skin: 0x815037, hair: 0x211916, shirt: 0xd6a84f, trim: 0x315d52, trousers: 0x454c63, height: 0.98, style: "twists" },
    routine: [entry(0, flatCourt, "At home"), entry(455, printCorner, "Waiting on a delivery"),
      entry(555, printShop, "At Coast Print"), entry(754, radioCorner, "Taking a break"),
      entry(925, printShop, "At Coast Print"), entry(1120, flatCourt, "Heading home")],
    workLine: "I run Coast Print. The shop gets quiet between rushes, so I do my own poster designs then.",
    tip: "Need to cross Market Avenue? The marked crossing is near Coast Road.",
    helpLine: "I appreciate the offer. I’ll remember who asked before I even had to put a notice in the window.",
  },
  {
    id: "halima-ibrahim", name: "Halima Ibrahim", occupation: "Radio producer", personality: "sociable",
    category: "persistent", pace: 1.16,
    appearance: { skin: 0x704434, hair: 0x803859, shirt: 0xc57765, trim: 0xf1cd93, trousers: 0x3d5854, height: 0.92, style: "headwrap" },
    routine: [entry(0, flatCourt, "At home"), entry(462, radioCorner, "Writing programme notes"),
      entry(581, gardenBench, "Recording in Coast Garden"), entry(776, bukaPavement, "On a lunch break"),
      entry(905, gardenBench, "Reviewing recordings"), entry(1140, flatCourt, "At home")],
    workLine: "I make a local radio programme. Today I’m collecting short stories about how people started their first jobs.",
    tip: "Coast Garden is quieter beyond the first bench. That’s where I get my best recordings.",
    helpLine: "That’s kind of you. I’m always looking for another person who listens carefully.",
  },
  {
    id: "ade-balogun", name: "Ade Balogun", occupation: "Provisions shopkeeper", personality: "practical",
    category: "significant", pace: 1.02,
    appearance: { skin: 0x875c42, hair: 0x433831, shirt: 0x54877a, trim: 0xd2cf91, trousers: 0x574e43, height: 1.04, style: "crop" },
    routine: [entry(0, flatCourt, "At home"), entry(360, shopPavement, "Checking deliveries"),
      entry(720, tradersPavement, "Checking market stock"), entry(893, shopPavement, "Outside Ade Provisions"),
      entry(1125, flatCourt, "At home")],
    workLine: "I keep the shop stocked in small batches. It costs less to run out for an hour than to let good food spoil.",
    tip: "Ade Provisions is the green sign on Market Avenue. The entrance is between the two shutters.",
    helpLine: "Thank you. I keep track of people who offer to lend a hand before there’s a crowd at the counter.",
  },
  {
    id: "sade-okafor", name: "Sade Okafor", occupation: "Garden caretaker", personality: "patient",
    category: "persistent", pace: 1.08,
    appearance: { skin: 0x60402b, hair: 0xa16f34, shirt: 0x84a063, trim: 0xf0b15e, trousers: 0x4b4770, height: 0.94, style: "headwrap" },
    routine: [entry(0, gardenGate, "Off duty"), entry(391, gardenPath, "Tending the far beds"),
      entry(464, gardenGate, "Checking the garden entrance"), entry(625, gardenPath, "Watering seedlings"),
      entry(773, gardenBench, "Resting by the path"), entry(865, gardenPath, "Working in the garden"),
      entry(1110, gardenGate, "Off duty")],
    workLine: "The seedlings by the walkway are for the next street planting. I’m checking which ones hold up in the dry heat.",
    tip: "The short path behind the first beds goes straight to the north end of Coast Garden.",
    helpLine: "I’d be glad of that when we’re ready to carry the trays. Thanks for asking first.",
  },
  {
    id: "kelechi-nwosu", name: "Kelechi Nwosu", occupation: "Market courier", personality: "careful",
    category: "ambient", pace: 1.36,
    appearance: { skin: 0x935b3e, hair: 0x304451, shirt: 0x6788a1, trim: 0xf1c474, trousers: 0x39484a, height: 1.02, style: "cap" },
    routine: [entry(0, marketExit, "Off duty"), entry(438, marketRow, "Checking a stall delivery"),
      entry(538, tradersPavement, "On a delivery round"), entry(684, shopPavement, "Collecting a delivery receipt"),
      entry(855, marketRow, "Returning to the stalls"), entry(1060, marketExit, "Off duty")],
    workLine: "I carry orders between the stalls and the shops. I write down who received each parcel before I move on.",
    tip: "Take the pavement off Traders Lane near its west end. It leads into the stall aisle.",
    helpLine: "Thanks. An extra pair of eyes is useful when parcels come through with smudged labels.",
  },
  {
    id: "fati-danladi", name: "Fati Danladi", occupation: "Transport dispatcher", personality: "direct",
    category: "ambient", pace: 1.19,
    appearance: { skin: 0x69442f, hair: 0x314f79, shirt: 0xad644e, trim: 0xe9a64c, trousers: 0x424858, height: 0.99, style: "cap" },
    routine: [entry(0, bukaPavement, "Off duty"), entry(443, bukaPavement, "Checking arrival times"),
      entry(623, gardenBench, "Taking a break"), entry(791, bukaPavement, "Checking arrival times"),
      entry(997, gardenGate, "Walking the garden frontage"), entry(1160, bukaPavement, "Off duty")],
    workLine: "I tell passengers which bus is due and give the drivers a clear departure order. Rain makes the timings useful and wrong at the same time.",
    tip: "Keep clear of the bus doors when you cross the avenue. The painted crossing gives drivers room to stop.",
    helpLine: "I’ll keep that in mind. An offer is more useful to me when I know who made it.",
  },
] as const satisfies readonly CitizenDefinition[];

export type ResidentId = (typeof residents)[number]["id"];
