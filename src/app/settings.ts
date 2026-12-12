import { createStore } from "zustand/vanilla";
import { EventBus } from "../engine/events/event-bus";
import type { DocumentStore, VersionedDocument } from "../engine/persistence/document-store";
import { defaultGraphicsPreset, isGraphicsPresetName } from "../engine/rendering/graphics-presets";
import type { GraphicsPresetName } from "../engine/rendering/graphics-presets";

export interface MenuSettings {
  readonly textSize: "standard" | "large";
  readonly reduceMotion: boolean;
  readonly graphicsPreset: GraphicsPresetName;
}

type SettingsRead = "ready" | "invalid" | "unavailable";

interface SettingsState {
  readonly settings: MenuSettings;
  readonly storage: "loading" | SettingsRead;
}

export const defaultSettings: MenuSettings = {
  textSize: "standard", reduceMotion: false, graphicsPreset: defaultGraphicsPreset,
};
const key = "menu-settings";
const version = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function decodeSettings(value: unknown): MenuSettings | undefined {
  if (!isRecord(value) || !isRecord(value.data)) return undefined;
  const { textSize, reduceMotion, graphicsPreset } = value.data;
  if ((textSize !== "standard" && textSize !== "large") || typeof reduceMotion !== "boolean") return undefined;
  if (value.version === 1) return { textSize, reduceMotion, graphicsPreset: defaultGraphicsPreset };
  if (value.version !== version || !isGraphicsPresetName(graphicsPreset)) return undefined;
  return { textSize, reduceMotion, graphicsPreset };
}

export function createSettingsService(storage: DocumentStore) {
  const store = createStore<SettingsState>(() => ({ settings: defaultSettings, storage: "loading" }));
  const events = new EventBus<{ settingsSaved: MenuSettings }>();
  events.subscribe("settingsSaved", ({ payload }) => {
    store.setState({ settings: payload, storage: "ready" });
  });

  // The first save waits for hydration. Further writes use the order they were requested.
  const hydration = (async () => {
    try {
      const document = await storage.read(key);
      if (document === undefined) {
        store.setState({ storage: "ready" });
        return;
      }
      const settings = decodeSettings(document);
      if (settings) {
        store.setState({ settings, storage: "ready" });
      } else {
        store.setState({ storage: "invalid" });
      }
    } catch {
      store.setState({ storage: "unavailable" });
    }
  })();
  let pending = hydration;

  function save(settings: MenuSettings): Promise<void> {
    const data = { ...settings };
    const document: VersionedDocument<MenuSettings> = { version, data };
    const operation = pending.then(async () => {
      await storage.write(key, document);
      events.publish("settingsSaved", data);
    });
    pending = operation.catch(() => undefined);
    return operation;
  }

  return { store, hydration, save };
}

