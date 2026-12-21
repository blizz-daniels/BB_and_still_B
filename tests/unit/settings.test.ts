import { expect, it, vi } from "vitest";
import { createSettingsService, decodeSettings, defaultSettings } from "../../src/app/settings";

const oldSettings = { textSize: "large", reduceMotion: true } as const;
const largeText = { ...oldSettings, graphicsPreset: "Low" } as const;

it("validates document versions and fields", () => {
  expect(decodeSettings({ version: 1, data: oldSettings })).toEqual(largeText);
  expect(decodeSettings({ version: 2, data: { ...largeText, graphicsPreset: "High" } }))
    .toEqual({ ...largeText, graphicsPreset: "High" });
  expect(decodeSettings({ version: 2, data: { ...largeText, graphicsPreset: "Ultra" } })).toEqual({ ...largeText, graphicsPreset: "Ultra" });
  expect(decodeSettings({ version: 2, data: { ...largeText, graphicsPreset: "Extreme" } })).toBeUndefined();
  expect(decodeSettings({ version: 1, data: { ...largeText, reduceMotion: "false" } })).toBeUndefined();
});

it("reads persisted preferences and leaves invalid documents intact until an explicit save", async () => {
  const write = vi.fn().mockResolvedValue(undefined);
  const valid = createSettingsService({ read: async () => ({ version: 1, data: oldSettings }), write });
  const invalid = createSettingsService({ read: async () => ({ version: 9 }), write });
  await Promise.all([valid.hydration, invalid.hydration]);
  expect(valid.store.getState()).toEqual({ settings: largeText, storage: "ready" });
  expect(invalid.store.getState()).toEqual({ settings: defaultSettings, storage: "invalid" });
  expect(write).not.toHaveBeenCalled();
});

it("keeps the previous setting on a failed commit and allows the next queued save", async () => {
  const write = vi.fn().mockRejectedValueOnce(new Error("disk")).mockResolvedValue(undefined);
  const service = createSettingsService({ read: async () => undefined, write });
  const failure = service.save(largeText);
  await expect(failure).rejects.toThrow("disk");
  expect(service.store.getState().settings).toEqual(defaultSettings);
  await service.save(largeText);
  expect(service.store.getState().settings).toEqual(largeText);
  expect(write).toHaveBeenLastCalledWith("menu-settings", { version: 2, data: largeText });
});

it("persists overlapping requests in call order", async () => {
  let release = () => {};
  const firstWrite = new Promise<void>((resolve) => { release = resolve; });
  const write = vi.fn().mockReturnValueOnce(firstWrite).mockResolvedValue(undefined);
  const service = createSettingsService({ read: async () => undefined, write });
  const first = service.save(largeText);
  const second = service.save(defaultSettings);
  await service.hydration;
  expect(write).toHaveBeenCalledTimes(1);
  release();
  await Promise.all([first, second]);
  expect(write).toHaveBeenNthCalledWith(2, "menu-settings", { version: 2, data: defaultSettings });
  expect(service.store.getState().settings).toEqual(defaultSettings);
});

