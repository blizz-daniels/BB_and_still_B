import { describe, expect, it, vi } from "vitest";
import { EventBus } from "../../src/engine/events/event-bus";

type Events = { first: { amount: number }; second: string };

describe("EventBus", () => {
  it("delivers typed events and preserves causal metadata", () => {
    let sequence = 0;
    const bus = new EventBus<Events>(() => String(++sequence), () => 45);
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribe = bus.subscribe("first", first);
    bus.subscribe("second", second);
    const event = bus.publish("first", { amount: 5 });
    bus.publish("second", "settled", event.id);
    unsubscribe();
    bus.publish("first", { amount: 8 });

    expect(first).toHaveBeenCalledExactlyOnceWith({
      id: "1", occurredAt: 45, payload: { amount: 5 }, causedBy: undefined,
    });
    expect(second).toHaveBeenCalledExactlyOnceWith({
      id: "2", occurredAt: 45, payload: "settled", causedBy: "1",
    });
  });

  it("rejects reentrant dispatch and recovers after listeners fail", () => {
    const bus = new EventBus<Events>();
    const second = vi.fn();
    const otherListener = vi.fn();
    const unsubscribe = bus.subscribe("first", () => bus.publish("second", "nested"));
    bus.subscribe("first", otherListener);
    bus.subscribe("second", second);

    expect(() => bus.publish("first", { amount: 4 })).toThrow(AggregateError);
    expect(second).not.toHaveBeenCalled();
    expect(otherListener).toHaveBeenCalledOnce();
    unsubscribe();
    expect(() => bus.publish("first", { amount: 4 })).not.toThrow();
    bus.publish("second", "recovered");
    expect(second).toHaveBeenCalledOnce();
  });
});

