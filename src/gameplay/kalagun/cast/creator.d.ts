type XYZ = [number, number, number];
type Recipe = Record<string, string | number>;
declare const Kala: {
  build(recipe: Recipe): {
    parts: { name: string; layer: string; color: string; vs: XYZ[]; faces: XYZ[]; weights: XYZ[] }[];
    joints: { name: string; parent: number; pos: XYZ }[];
  };
  leads: { Charles: Recipe; Reggie: Recipe };
  npc(seed: string): Recipe;
  tones: string[];
  cut(p: Recipe, style: number): Recipe;
  applyPalette(p: Recipe, zone: "top" | "bottom", index: number): void;
};
export default Kala;
