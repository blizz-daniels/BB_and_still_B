import type { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { record } from "../../engine/assets/asset-definition";
import { maxWorldFileBytes, readWorldBlueprint } from "../../world/world-blueprint";
import type { WorldBlueprint } from "../../world/world-blueprint";
import { serializeWorld } from "../../world/compile-world";

const key = "studio-world-editor";

interface SavedWorld {
  version: 1;
  revision: number;
  world: WorldBlueprint;
}

function decode(stored: unknown, initial: WorldBlueprint): SavedWorld {
  if (stored === undefined) return { version: 1, revision: 0, world: structuredClone(initial) };
  if (!record(stored) || stored.version !== 1 || typeof stored.revision !== "number" ||
      !Number.isSafeInteger(stored.revision) || stored.revision < 1) {
    throw new Error("The saved world has an unsupported document format.");
  }
  const world = readWorldBlueprint(stored.world);
  encodeWorldFile(world);
  return { version: 1, revision: stored.revision, world };
}

export function encodeWorldFile(world: WorldBlueprint): string {
  const content = serializeWorld(readWorldBlueprint(world), 2);
  if (new TextEncoder().encode(content).byteLength > maxWorldFileBytes) {
    throw new Error("The world blueprint exceeds 1 MiB.");
  }
  return content;
}

export class WorldStore {
  constructor(
    private readonly storage: Pick<IndexedDbDocumentStore, "read" | "update">,
    private readonly initial: WorldBlueprint,
  ) {}

  async load(): Promise<SavedWorld> {
    return decode(await this.storage.read(key), this.initial);
  }

  async save(world: WorldBlueprint, expectedRevision: number): Promise<SavedWorld> {
    encodeWorldFile(world);
    return this.storage.update(key, (stored): SavedWorld => {
      const current = decode(stored, this.initial);
      if (current.revision !== expectedRevision) {
        throw new Error("The world was saved in another tab. Export your draft or reopen the editor before saving.");
      }
      return { version: 1, revision: current.revision + 1, world: structuredClone(world) };
    });
  }
}
