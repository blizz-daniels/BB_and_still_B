// One owner per physical key or pointer. A tap that begins and ends between
// physics updates survives for one tick, independently of render cadence.
export class HeldKeys extends Set<string> {
  private owners = new Map<number | string, string>();
  private taps = new Set<string>();
  press(id: number | string, code: string) {
    if (this.owners.get(id) === code) return;
    this.release(id, true);
    this.owners.set(id, code);
    this.add(code);
    this.taps.add(code);
  }
  release(id: number | string, cancel = false) {
    const code = this.owners.get(id);
    if (!code) return;
    this.owners.delete(id);
    if ([...this.owners.values()].includes(code)) return;
    if (cancel) this.taps.delete(code);
    if (!this.taps.has(code)) this.delete(code);
  }
  sampled() {
    if (!this.taps.size) return;
    const held = [...this.owners.values()];
    for (const key of this.taps) if (!held.includes(key)) this.delete(key);
    this.taps.clear();
  }
  override clear() {
    super.clear();
    this.owners.clear();
    this.taps.clear();
  }
}
