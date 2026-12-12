export const physicsStep = 1 / 60;
const maxStepsPerFrame = 5;

/** Advances the simulation in 60 Hz steps and returns the render interpolation weight. */
export class FixedStep {
  private remaining = 0;

  advance(elapsedSeconds: number, step: (seconds: number) => void): number {
    this.remaining += Math.min(Math.max(0, elapsedSeconds), physicsStep * maxStepsPerFrame);
    const count = Math.min(maxStepsPerFrame, Math.floor((this.remaining + 1e-10) / physicsStep));
    for (let index = 0; index < count; index++) step(physicsStep);
    this.remaining = Math.max(0, this.remaining - count * physicsStep);
    return Math.min(1, this.remaining / physicsStep);
  }

  reset(): void {
    this.remaining = 0;
  }
}
