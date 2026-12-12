import type { VersionedDocument } from "./document-store";

export interface SaveSummary {
  readonly slotId: string;
  readonly label: string;
  readonly updatedAt: string;
}

export interface SaveRecord<T> extends VersionedDocument<T> {
  readonly summary: SaveSummary;
}

/** A host adapter owns the atomic write of the slot and its summary. */
export interface SaveRepository<T> {
  list(): Promise<readonly SaveSummary[]>;
  load(slotId: string): Promise<SaveRecord<T> | undefined>;
  save(record: SaveRecord<T>): Promise<void>;
}

