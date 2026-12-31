import { neighbours, type Kit } from "../../kalagun/neighbours";
import { hashCoordinates } from "../../../engine/tyron/random";
const colours = [
  0x21435c, 0x91453a, 0x347572, 0xf2ae4e, 0xede4ce, 0x763a60, 0x607748,
  0x25253d, 0xb55028, 0x3a699b, 0x834446, 0x498494, 0xe5cc91, 0xb65876,
  0x656579, 0x434237,
];
export function look(id: string, role: string) {
  const n = [...id].reduce(
    (s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0,
    17,
  );
  const r = (i: number) => hashCoordinates(1207, n, i) >>> 0;
  const source = neighbours[r(4) % neighbours.length]!;
  // Casual clothes at home. Give facing units different shirt colours even
  // when their occupants have the same job.
  const home = id.startsWith("WI-HOME-");
  const fabric = home ? n % colours.length : r(1) % colours.length;
  const kit: Kit = home
    ? /retiree/i.test(role)
      ? "elder"
      : "trade"
    : /athlete|coach|run/i.test(role)
      ? "sport"
      : /Builder|Apprentice/.test(role)
        ? "site"
        : /Clerk|Supervisor|Receptionist/.test(role)
          ? "office"
          : /Student/.test(role)
            ? "books"
            : /retiree/i.test(role)
              ? "elder"
              : source.kit;
  const style =
    kit === "site"
      ? "cap"
      : (["twists", "headwrap", "crop", "cap"] as const)[r(9) % 4]!;
  return {
    ...source,
    assetId: "west:" + id,
    number: n,
    kit,
    appearance: {
      ...source.appearance,
      kit,
      style,
      shirt: kit === "site" ? 0xee8828 : colours[fabric]!,
      trousers: colours[r(2) % 16]!,
      trim: colours[r(3) % 16]!,
      shoes: colours[r(5) % 16]!,
      height: 0.91 + (r(6) % 18) * 0.01,
      build: 0.86 + (r(7) % 30) * 0.01,
      hair:
        style === "cap" || style === "headwrap"
          ? colours[r(8) % 16]!
          : kit === "elder"
            ? 0x9e978f
            : 0x241b16,
    },
  };
}
