export const graphicsPresetNames = ["Potato", "Low", "Medium", "High", "Ultra"] as const;
export type GraphicsPresetName = (typeof graphicsPresetNames)[number];
export const defaultGraphicsPreset: GraphicsPresetName = "Low";

export const graphicsPresets = {
  Potato: { scale: 0.65, maxHeight: 540, shadowSize: 0, viewDistance: 35, foliage: false },
  Low: { scale: 0.85, maxHeight: 720, shadowSize: 512, viewDistance: 50, foliage: true },
  Medium: { scale: 1, maxHeight: 900, shadowSize: 1024, viewDistance: 70, foliage: true },
  High: { scale: 1.35, maxHeight: 1080, shadowSize: 1536, viewDistance: 100, foliage: true },
  Ultra: { scale: 1.5, maxHeight: 1440, shadowSize: 2048, viewDistance: 116, foliage: true },
} as const satisfies Record<GraphicsPresetName, {
  scale: number;
  maxHeight: number;
  shadowSize: number;
  viewDistance: number;
  foliage: boolean;
}>;

export function isGraphicsPresetName(value: unknown): value is GraphicsPresetName {
  return graphicsPresetNames.some((name) => name === value);
}
