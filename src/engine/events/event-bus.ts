export interface EventMetadata {
  readonly id: string;
  readonly occurredAt: number;
  readonly causedBy?: string;
}

export type EngineEvent<T> = Readonly<EventMetadata & { payload: T }>;
type Listener<T> = (event: EngineEvent<T>) => void;
type ListenerMap<T extends object> = {
  [K in keyof T]?: Set<Listener<T[K]>>;
};

export class EventBus<T extends object> {
  private readonly listeners = Object.create(null) as ListenerMap<T>;
  private publishing = false;

  constructor(
    private readonly createId: () => string = () => globalThis.crypto.randomUUID(),
    private readonly clock: () => number = Date.now,
  ) {}

  subscribe<K extends keyof T>(type: K, listener: Listener<T[K]>): () => void {
    const listeners = this.listeners[type] ??= new Set();
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  publish<K extends keyof T>(type: K, payload: T[K], causedBy?: string): EngineEvent<T[K]> {
    if (this.publishing) throw new Error("Publish events outside an active event dispatch");

    const event = { id: this.createId(), occurredAt: this.clock(), causedBy, payload };
    const errors: unknown[] = [];
    this.publishing = true;
    try {
      for (const listener of [...(this.listeners[type] ?? [])]) {
        try {
          listener(event);
        } catch (error) {
          errors.push(error);
        }
      }
    } finally {
      this.publishing = false;
    }
    if (errors.length > 0) throw new AggregateError(errors, "Event dispatch failed");
    return event;
  }
}

