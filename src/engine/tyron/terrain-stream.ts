// TerrainSystem.update / dispose, Tyron 14a5022. Multiple observers share one chunk owner.
export interface Focus {
  x: number;
  z: number;
  radius?: number;
}
export class TerrainStream {
  private readonly chunks = new Map<string, () => void>();
  constructor(
    readonly size: number,
    private readonly createChunk: (x: number, z: number) => () => void,
  ) {
    if (!(size > 0)) throw Error("Invalid chunk size");
  }
  update(observers: Focus[]) {
    const required = new Set<string>();
    for (const focus of observers) {
      const centerX = Math.floor(focus.x / this.size);
      const centerZ = Math.floor(focus.z / this.size);
      const radius = focus.radius ?? 1;
      for (let z = -radius; z <= radius; z++)
        for (let x = -radius; x <= radius; x++) {
          const chunkX = centerX + x,
            chunkZ = centerZ + z,
            key = chunkX + ":" + chunkZ;
          required.add(key);
          if (!this.chunks.has(key)) this.chunks.set(key, this.createChunk(chunkX, chunkZ));
        }
    }
    for (const [key, release] of this.chunks)
      if (!required.has(key)) {
        release();
        this.chunks.delete(key);
      }
  }
  get keys() {
    return [...this.chunks.keys()];
  }
  dispose() {
    this.update([]);
  }
}
