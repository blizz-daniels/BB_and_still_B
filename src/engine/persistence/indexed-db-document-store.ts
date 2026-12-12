import type { DocumentStore } from "./document-store";

const storeName = "documents";

export class IndexedDbDocumentStore implements DocumentStore {
  constructor(
    private readonly databaseName: string,
    private readonly getIndexedDb: () => IDBFactory = () => globalThis.indexedDB,
  ) {}

  async read(key: string): Promise<unknown> {
    const database = await this.open();
    try {
      return await new Promise<unknown>((resolve, reject) => {
        const transaction = database.transaction(storeName, "readonly");
        const request = transaction.objectStore(storeName).get(key);
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error ?? new Error("Document read aborted"));
      });
    } finally {
      database.close();
    }
  }

  async write(key: string, value: unknown): Promise<void> {
    const database = await this.open();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(storeName, "readwrite");
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error ?? new Error("Document write aborted"));
        transaction.objectStore(storeName).put(value, key);
      });
    } finally {
      database.close();
    }
  }

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const indexedDb = this.getIndexedDb();
      if (!indexedDb) {
        reject(new Error("IndexedDB is unavailable"));
        return;
      }

      const request = indexedDb.open(this.databaseName, 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        if (!blocked) request.result.createObjectStore(storeName);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        blocked = true;
        reject(new Error("Close other game tabs to open the settings database"));
      };
      request.onsuccess = () => {
        const database = request.result;
        if (blocked) {
          database.close();
          return;
        }
        database.onversionchange = () => database.close();
        resolve(database);
      };
    });
  }
}

