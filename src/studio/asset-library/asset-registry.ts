import type { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { assertAssetData, record, validId } from "../../engine/assets/asset-definition";
import type { AssetData, AssetEntry, AssetRevision } from "../../engine/assets/asset-definition";

const key = "studio-asset-registry";
interface RegistryDocument {
  version: 1;
  assets: AssetEntry[];
}

export function latest(entry: AssetEntry): AssetRevision {
  const revision = entry.revisions.at(-1);
  if (!revision) throw new Error("The asset has no revisions.");
  return revision;
}

function decode(value: unknown): RegistryDocument {
  if (value === undefined) return { version: 1, assets: [] };
  if (!record(value) || value.version !== 1 || !Array.isArray(value.assets)) {
    throw new Error("The saved asset library has an unsupported format.");
  }
  const assets: AssetEntry[] = [];
  const ids = new Set<string>();
  for (const entry of value.assets) {
    if (!record(entry) || !validId(entry.id) || ids.has(entry.id) ||
        !Array.isArray(entry.revisions) || entry.revisions.length === 0) {
      throw new Error("The saved library contains an invalid asset entry.");
    }
    ids.add(entry.id);
    const revisions: AssetRevision[] = [];
    for (const [index, revision] of entry.revisions.entries()) {
      if (!record(revision) || revision.number !== index + 1) throw new Error("An asset has invalid version history.");
      const { data, savedAt, restoredFrom, number } = revision;
      assertAssetData(data);
      if (savedAt !== undefined && (typeof savedAt !== "string" || !Number.isFinite(Date.parse(savedAt)))) {
        throw new Error("An asset revision has an invalid timestamp.");
      }
      if (restoredFrom !== undefined &&
          (typeof restoredFrom !== "number" || !Number.isInteger(restoredFrom) || restoredFrom < 1 || restoredFrom >= number)) {
        throw new Error("An asset revision has an invalid restore reference.");
      }
      revisions.push({ number, data, savedAt, restoredFrom });
    }
    assets.push({ id: entry.id, revisions });
  }
  return { version: 1, assets };
}

export class AssetRegistry {
  constructor(
    private readonly storage: Pick<IndexedDbDocumentStore, "read" | "update">,
    private readonly starters: readonly AssetEntry[],
    private readonly reservedIds: ReadonlySet<string> = new Set(),
    private readonly clock: () => Date = () => new Date(),
  ) {}

  initial(): AssetEntry[] {
    return this.merge([]);
  }

  async list(): Promise<AssetEntry[]> {
    return this.merge(decode(await this.storage.read(key)).assets);
  }

  async commit(id: string, data: AssetData, expected: number, restore?: number): Promise<AssetEntry[]> {
    if (!validId(id) || this.reservedIds.has(id)) throw new Error("This asset ID is reserved.");
    assertAssetData(data);
    const next = await this.storage.update(key, (input): RegistryDocument => {
      const { assets } = decode(input);
      const entry = assets.find((asset) => asset.id === id) ?? this.starters.find((asset) => asset.id === id);
      const revisions = entry?.revisions ?? [];
      const current = revisions.at(-1)?.number ?? 0;
      if (current !== expected) throw new Error("This asset changed in another tab. Reopen the library to use its latest revision.");
      const earlier = restore === undefined ? undefined : revisions.find((revision) => revision.number === restore);
      if (restore !== undefined && !earlier) throw new Error("That revision could not be restored.");
      const updated: AssetEntry = {
        id, revisions: [...revisions, {
          number: current + 1, data: structuredClone(earlier?.data ?? data),
          savedAt: this.clock().toISOString(), restoredFrom: earlier?.number,
        }],
      };
      return { version: 1, assets: [...assets.filter((asset) => asset.id !== id), updated] };
    });
    return this.merge(next.assets);
  }

  private merge(saved: readonly AssetEntry[]): AssetEntry[] {
    const entries = new Map(this.starters.map((asset) => [asset.id, asset]));
    for (const entry of saved) entries.set(entry.id, entry);
    return [...entries.values()];
  }
}
