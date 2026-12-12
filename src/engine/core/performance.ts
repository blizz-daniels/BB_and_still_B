export interface TimingSummary {
  readonly count: number;
  readonly averageMs: number;
  readonly worstMs: number;
}

/** A fixed-capacity history for frame or operation timings. */
export class TimingWindow {
  private readonly samples: Float64Array;
  private next = 0;
  private count = 0;

  constructor(capacity = 120) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError("Timing capacity must be a positive integer");
    }
    this.samples = new Float64Array(capacity);
  }

  add(durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
      throw new RangeError("Timing duration must be finite and non-negative");
    }
    this.samples[this.next] = durationMs;
    this.next = (this.next + 1) % this.samples.length;
    this.count = Math.min(this.count + 1, this.samples.length);
  }

  summarize(): TimingSummary | undefined {
    if (this.count === 0) return undefined;
    let sum = 0;
    let worstMs = 0;
    for (const duration of this.samples.subarray(0, this.count)) {
      sum += duration;
      worstMs = Math.max(worstMs, duration);
    }
    return { count: this.count, averageMs: sum / this.count, worstMs };
  }
}

export function recordStartupTiming(): void {
  globalThis.performance.measure("bb:app-ready", { start: 0, end: globalThis.performance.now() });
}
