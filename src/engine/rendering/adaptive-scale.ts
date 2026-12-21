// A slow recovery prevents oscillation at the preset ceiling. Only adjust pixel
// workload. Neither input sensitivity, camera aspect nor the 60 Hz simulation change.
export class AdaptiveScale {
  scale = 1;
  private frames = 0;
  private elapsed = 0;
  constructor(readonly target: 30 | 60) {}
  sample(seconds: number) {
    if (!(seconds > 0 && seconds < 2)) return false;
    this.frames++;
    this.elapsed += Math.min(seconds, 0.2);
    if (this.frames < 18 || this.elapsed < 0.85) return false;
    const fps = this.frames / this.elapsed;
    this.frames = 0;
    this.elapsed = 0;
    const before = this.scale;
    if (fps < this.target * 0.81) this.scale = Math.max(0.68, this.scale - 0.08);
    else if (fps > this.target * 0.96) this.scale = Math.min(1, this.scale + 0.04);
    return before !== this.scale;
  }
}
