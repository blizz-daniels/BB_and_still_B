import type { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { defaultWardrobe, outfitChoices, protagonistIds } from "./protagonist-definitions";
import type { Appearance, ProtagonistId, Wardrobe } from "./protagonist-definitions";

const key = "protagonist-wardrobe";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validAppearance(value: unknown): value is Appearance {
  return record(value) && outfitChoices.some((name) => name === value.outfit) && typeof value.accessory === "boolean";
}

export function readWardrobe(value: unknown): Wardrobe {
  if (value === undefined) return structuredClone(defaultWardrobe);
  if (!record(value) || value.version !== 1 || !record(value.wardrobe)) {
    throw new Error("The saved wardrobe uses an unsupported format.");
  }
  const wardrobe = { ...defaultWardrobe };
  for (const id of protagonistIds) {
    const look = value.wardrobe[id];
    if (!validAppearance(look)) throw new Error("The saved wardrobe contains an invalid outfit.");
    wardrobe[id] = { outfit: look.outfit, accessory: look.accessory };
  }
  return wardrobe;
}

export class WardrobeStore {
  constructor(private readonly storage: Pick<IndexedDbDocumentStore, "read" | "update">) {}

  async load(): Promise<Wardrobe> {
    return readWardrobe(await this.storage.read(key));
  }

  async save(id: ProtagonistId, appearance: Appearance): Promise<Wardrobe> {
    if (!validAppearance(appearance) || !protagonistIds.includes(id)) throw new Error("Choose a supported outfit.");
    const result = await this.storage.update(key, (value) => ({
      version: 1, wardrobe: { ...readWardrobe(value), [id]: { ...appearance } },
    }));
    return result.wardrobe;
  }
}
