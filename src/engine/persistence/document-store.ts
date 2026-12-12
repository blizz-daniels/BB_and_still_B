/** Values crossing this boundary still require application-level validation. */
export interface DocumentStore {
  read(key: string): Promise<unknown>;
  write(key: string, value: unknown): Promise<void>;
}

export interface VersionedDocument<T> {
  readonly version: number;
  readonly data: T;
}

