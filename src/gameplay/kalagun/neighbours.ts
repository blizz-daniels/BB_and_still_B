import type { CitizenAppearance } from "../kalagos/residents";
import type { AssetEntry } from "../../engine/assets/asset-definition";
import { hashCoordinates } from "../../engine/tyron/random";
export type Kit = "basket" | "office" | "books" | "tools" | "elder" | "trade" | "site" | "ride" | "artist" | "sport";
type Row = [number, string, string, Kit, number, number, number, number, string];
// Permanent number, name, occupation, wardrobe, work spot, second stop and personal line.
// Every segment stays on one side of the carriageway. Coordinates are in Kalagun metres.
const rows: Row[] = [
  [
    101,
    "Ifeoma Okorie",
    "Fruit seller",
    "basket",
    219,
    403.4,
    222.6,
    403.4,
    "Smell this pineapple first. Now tell me you want just one.",
  ],
  [
    102,
    "Tosin Ajao",
    "Apprentice tailor",
    "artist",
    224,
    407.5,
    221,
    406,
    "I can put a pocket in anything. Even that shirt.",
  ],
  [
    103,
    "Yakubu Dala",
    "Tea vendor",
    "trade",
    232,
    403,
    237,
    403,
    "Tea with ginger? I keep the good batch for the morning crowd.",
  ],
  [104, "Ronke Bamidele", "Bookkeeper", "office", 236, 406.7, 232, 409, "If you pay twice, collect two receipts."],
  [
    105,
    "Babatunde Lawal",
    "Retired conductor",
    "elder",
    222,
    402.1,
    226,
    402,
    "I used to call this whole route without taking a breath.",
  ],
  [
    106,
    "Ngozi Eke",
    "Nursing student",
    "books",
    230,
    400.9,
    233,
    400.4,
    "My practical starts in ten minutes. Has the yellow bus passed?",
  ],
  [107, "Nuhu Musa", "Station clerk", "ride", 225, 392.3, 232, 391.7, "Count your change before you leave the stop."],
  [
    108,
    "Amina Bello",
    "Food flask trader",
    "basket",
    217,
    391.7,
    222,
    392.6,
    "The stew is hot. Hold the flask from underneath.",
  ],
  [109, "Uche Nwosu", "Football coach", "sport", 237, 389.7, 248, 388, "You have pace. Come for training on Saturday."],
  [
    110,
    "Akin Olaitan",
    "Civil servant",
    "office",
    235,
    391.3,
    241,
    390.4,
    "Another meeting. Today I am taking the bus.",
  ],
  [
    111,
    "Emem Bassey",
    "Plantain roaster",
    "trade",
    253,
    401.5,
    250,
    401,
    "Groundnuts with your boli? I roast them myself.",
  ],
  [
    112,
    "Chidi Ibe",
    "Radio technician",
    "tools",
    252.5,
    401.5,
    257.0,
    401.0,
    "Bring that old radio. It might only need a solder joint.",
  ],
  [
    113,
    "Hauwa Umar",
    "Architecture student",
    "books",
    263.0,
    398.3,
    272.0,
    397.3,
    "See how the eaves shade the whole pavement?",
  ],
  [
    114,
    "Judith Oseni",
    "Braider",
    "artist",
    263.0,
    402.4,
    268.0,
    402.4,
    "Come early if you want these twists before Sunday.",
  ],
  [115, "Kola Afolabi", "Parcel rider", "ride", 250, 398.7, 256, 398.1, "Dispatch is at the motor park. Ask for Bisi."],
  [
    116,
    "Emeka Opara",
    "Auto electrician",
    "tools",
    254,
    430,
    250,
    426,
    "Check the battery terminals before you pay for a new one.",
  ],
  [117, "Seyi Alabi", "Welder", "site", 262.5, 430.0, 266.5, 427.0, "Stand clear of the sparks. I am fixing the gate."],
  [118, "Ibrahim Garba", "Tyre fitter", "tools", 264, 434, 270, 434, "That tyre needs air before you head out."],
  [
    119,
    "Rose Ebi",
    "Canteen cook",
    "basket",
    252.5,
    435.5,
    246.5,
    431.5,
    "There is one plate of jollof left for the late shift.",
  ],
  [120, "Obi Nnamani", "Tool merchant", "trade", 263, 439, 269, 439, "A good spanner will outlive the generator."],
  [
    121,
    "Folake Adeyemi",
    "Retired librarian",
    "elder",
    237,
    381,
    241,
    381,
    "I remember when this street had only three houses.",
  ],
  [
    122,
    "Efe Oghene",
    "Accountant",
    "office",
    247,
    380,
    255,
    380,
    "I walk home. It clears my head after balancing the books.",
  ],
  [123, "Paul Okon", "Carpenter", "artist", 254, 373, 261, 373, "Knock on that door. Solid wood, all my work."],
  [
    124,
    "Fatima Audu",
    "Pharmacy student",
    "books",
    231.5,
    378.2,
    231.5,
    386.5,
    "I need a quiet place to revise. Any ideas?",
  ],
  [125, "Lara Ojo", "Fitness instructor", "sport", 218, 388.5, 229, 388.5, "One more lap to the shop and back."],
  [
    126,
    "Adaobi Kalu",
    "Ticket seller",
    "office",
    318,
    355.6,
    322,
    355.7,
    "Keep your ticket. You will need it when you board.",
  ],
  [127, "Garuba Sani", "Shuttle driver", "ride", 324.0, 356.0, 329.0, 357.0, "The next bus goes straight down Road 8."],
  [128, "Precious Etim", "Orange hawker", "basket", 324.8, 363.0, 325.0, 368.0, "Sweet oranges for the journey!"],
  [
    129,
    "Timi Cole",
    "Sign painter",
    "artist",
    320,
    349.8,
    327,
    349.8,
    "I painted the park sign before the first bus arrived.",
  ],
  [
    130,
    "Ismail Bakare",
    "Porter",
    "sport",
    302,
    351,
    305,
    355,
    "I can carry both bags. Keep the fragile one with you.",
  ],
  [131, "Grace Akpan", "Cook", "trade", 273, 384.3, 268, 385, "Taste the pepper first. I am warning you."],
  [132, "Dayo Falade", "Mason", "site", 277, 382, 282, 382, "Mortar needs time. Today we are letting the wall rest."],
  [133, "Binta Ali", "Surveyor", "site", 286, 385, 291, 383, "Keep the corner pegs where you found them."],
  [134, "Obinna Umeh", "Plumber", "tools", 269.0, 377.5, 266.0, 374.5, "The water tank is full. Try the tap now."],
  [135, "Marie Okafor", "Fabric merchant", "basket", 279, 397, 273, 400, "That pattern comes in indigo too."],
  [136, "Tayo Onu", "School administrator", "office", 225, 360, 229, 360, "The school gates open just after seven."],
  [137, "Zainab Goni", "Chemistry student", "books", 231.0, 359.7, 236.0, 359.6, "I left my notes by the stall again."],
  [
    138,
    "Kunle Adeola",
    "Photographer",
    "artist",
    215,
    366,
    215,
    358,
    "Wait for the sun to go low. That is the best light.",
  ],
  [
    139,
    "Ezinne Obi",
    "Retired teacher",
    "elder",
    245,
    359.6,
    251,
    359.6,
    "I still know every pupil by their handwriting.",
  ],
  [
    140,
    "Dele Balogun",
    "Dispatch rider",
    "ride",
    258.0,
    358.0,
    264.0,
    361.0,
    "I take the back lane when the park fills up.",
  ],
  [141, "Joseph Ndu", "Block maker", "site", 272, 417, 279, 418, "These blocks need another day in the shade."],
  [142, "Aisha Hassan", "Textile student", "books", 272, 430, 279, 432, "I am collecting fabric samples for class."],
  [
    143,
    "Queen Effiong",
    "Laundry owner",
    "trade",
    254.5,
    415.0,
    257.02,
    415.36,
    "With this wind the shirts will dry before lunch.",
  ],
  [
    144,
    "Bashir Adamu",
    "Refrigeration mechanic",
    "tools",
    270.1,
    422,
    266,
    419,
    "If the freezer starts humming again, call me.",
  ],
  [145, "Florence Anene", "Retired midwife", "elder", 226, 422, 232, 425, "I know almost every family on this road."],
  [
    146,
    "Samuel Oko",
    "Security supervisor",
    "office",
    321,
    369,
    328,
    369,
    "The gate by the park stays lit after dark.",
  ],
  [147, "Kemi Ajayi", "Bead maker", "artist", 310, 379.2, 316, 379.5, "I made these beads for my sister's wedding."],
  [
    148,
    "Damilola Oni",
    "Courier",
    "ride",
    298.0,
    396.0,
    308.0,
    398.0,
    "When dispatch gets busy, use the side entrance.",
  ],
  [
    149,
    "Abubakar Idris",
    "Groundskeeper",
    "sport",
    316,
    391,
    326,
    391,
    "Watch the seedlings. I planted them this morning.",
  ],
  [
    150,
    "Ijeoma Chukwu",
    "Provision trader",
    "basket",
    298.0,
    403.0,
    304.5,
    404.3,
    "Bring the empty crate back and I will keep one for you.",
  ],
];
const dyes = [
  0xcf392e, 0x087463, 0xf59c18, 0x7e3561, 0x324e8b, 0xe75d27, 0x36799c, 0x67902f, 0x993546, 0xecd4a6, 0x229487,
  0x59498e,
];
const skin = [0x80432b, 0xa26240, 0x6b3827, 0x4e291e, 0x603322, 0x884529, 0x462619, 0x96573b];
const styles = ["crop", "twists", "cap", "headwrap"] as const;
export const neighbours = rows.map(([number, name, job, kit, x, z, tx, tz, line]) => {
  const attr = (n: number) => hashCoordinates(1073, number, n);
  const style =
    kit === "site" || kit === "ride"
      ? "cap"
      : kit === "basket"
        ? "headwrap"
        : kit === "books"
          ? "twists"
          : styles[attr(1) % 4]!;
  const appearance: CitizenAppearance = {
    shirt:
      kit === "site"
        ? 0xee8024
        : kit === "tools"
          ? [0x21435c, 0x4a7771, 0x48505a][number % 3]!
          : dyes[attr(2) % dyes.length]!,
    trousers: [0x253546, 0x382b31, 0x214640, 0x744334, 0x51335a, 0x39475a][attr(3) % 6]!,
    trim: [0xffdc90, 0xfff2cf, 0x9bd6bd, 0xfbb940, 0xffbea5][attr(4) % 5]!,
    hair:
      kit === "site"
        ? 0xffcf36
        : style === "headwrap" || style === "cap"
          ? dyes[attr(5) % dyes.length]!
          : kit === "elder"
            ? 0xaaa398
            : 0x221716,
    style,
    skin: skin[attr(6) % skin.length]!,
    height: 0.89 + (attr(7) % 21) * 0.01,
    kit,
    build: 0.86 + (attr(8) % 35) * 0.01,
    smile: ((attr(9) % 8) - 3) * 0.002,
    shoes: [0x422820, 0x161d25, 0x7d3b1f, 0xe3c494, 0x792b24][attr(10) % 5]!,
  };
  const start = kit === "ride" ? 285 : kit === "books" ? 415 : 335 + (attr(11) % 138);
  const end = kit === "books" ? 1000 : kit === "ride" ? 1400 : kit === "trade" ? 1340 : 1100 + (attr(12) % 176);
  return {
    number,
    name,
    job,
    kit,
    x,
    z,
    tx,
    tz,
    line,
    appearance,
    start,
    end,
    assetId: "CHR-KALAGUN-" + number,
    pace: kit === "elder" ? 0.65 : kit === "sport" ? 1.48 : 0.84 + (attr(13) % 38) / 100,
    offset: attr(14) % 67,
  };
});
export type Neighbour = (typeof neighbours)[number];
export const neighbourAssets: AssetEntry[] = neighbours.map((n) => ({
  id: n.assetId,
  revisions: [
    {
      number: 1,
      data: {
        name: n.name + " · " + n.job,
        category: "Character",
        source: "Kings of Kala · Kalagun street cast",
        license: "Project use · Quaternius motion CC0 1.0",
        content: { kind: "bundled-model", modelId: n.assetId },
      },
    },
  ],
}));
export function routine(n: Neighbour, minute: number) {
  const time = minute % 1440,
    active = time >= n.start && time < n.end;
  const len = Math.hypot(n.tx - n.x, n.tz - n.z);
  const leg = len / n.pace,
    pause = n.kit === "trade" || n.kit === "basket" ? 17 : 4 + (n.number % 7);
  const half = leg + pause;
  const phase = (time * 2 + n.offset) % (2 * half),
    back = phase >= half;
  const u = Math.min(1, (phase % half) / leg);
  const t = back ? 1 - u : u;
  const yaw = Math.atan2(n.x - n.tx, n.z - n.tz) + (back ? Math.PI : 0);
  return {
    active,
    x: n.x + (n.tx - n.x) * t,
    z: n.z + (n.tz - n.z) * t,
    pace: u === 1 ? 0 : n.pace,
    yaw: u === 1 ? yaw + 1.3 : yaw,
  };
}
