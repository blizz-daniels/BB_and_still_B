import { HeldKeys } from "./held-keys";
const sceneKeys = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "KeyC", "ShiftLeft", "ShiftRight", "Space","KeyX",
  "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Equal", "Minus",
]);

export class SceneInput {
  private readonly listeners = new AbortController();
  readonly keys = new HeldKeys();
  private pointer?: { id: number; x: number; y: number };
  private jump = false;
  private yaw = 0;
  private pitch = 0;
  private zoom = 0;

  constructor(canvas: HTMLCanvasElement) {
    const { signal } = this.listeners;
    canvas.addEventListener("keydown", (event) => {
      if (!sceneKeys.has(event.code)) return;
      event.preventDefault();
      if (!event.repeat) this.keys.press(event.code,event.code);
      if (event.code === "Space" && !event.repeat) this.jump = true;
    }, { signal });
    canvas.addEventListener("keyup", (event) => {
      if (!sceneKeys.has(event.code)) return;
      event.preventDefault();
      this.keys.release(event.code);
    }, { signal });
    canvas.addEventListener("blur", () => this.clear(), { signal });
    document.addEventListener("visibilitychange", () => this.clear(), { signal });
    window.addEventListener("blur", () => this.clear(), { signal });
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || this.pointer) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }, { signal });
    canvas.addEventListener("pointermove", (event) => {
      const pointer = this.pointer;
      if (pointer?.id !== event.pointerId) return;
      this.yaw += event.clientX - pointer.x;
      this.pitch += event.clientY - pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(type, (event) => {
        if (this.pointer?.id === event.pointerId) this.pointer = undefined;
      }, { signal });
    }
    canvas.addEventListener("wheel", (event) => {
      if (document.activeElement !== canvas || event.ctrlKey) return;
      event.preventDefault();
      this.zoom += Math.sign(event.deltaY) * 0.35;
    }, { signal, passive: false });
  }

  private axis(positive: string, negative: string): number {
    return Number(this.keys.has(positive)) - Number(this.keys.has(negative));
  }

  get walkHeld() {
    return this.keys.has("KeyC");
  }

  movement() {
    const intent = {
      strafe: this.axis("KeyD", "KeyA"),
      forward: this.axis("KeyW", "KeyS"),
      sprint: this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"),
      jump: this.jump,
      brake: this.keys.has("Space"),handbrake:this.keys.has("KeyX"),
    };
    this.jump = false;
    this.keys.sampled();
    return intent;
  }

  orbit(seconds: number) {
    const intent = {
      yaw: this.yaw * 0.006 + this.axis("ArrowRight", "ArrowLeft") * seconds * 1.7,
      pitch: this.pitch * 0.005 + this.axis("ArrowDown", "ArrowUp") * seconds * 1.2,
      zoom: this.zoom + this.axis("Minus", "Equal") * seconds * 3,
    };
    this.yaw = this.pitch = this.zoom = 0;
    return intent;
  }

  private clear(): void {
    this.keys.clear();
    this.jump = false;
    this.yaw = this.pitch = this.zoom = 0;
    this.pointer = undefined;
  }

  dispose(): void {
    this.listeners.abort();
    this.clear();
  }
}

export function cameraRelativeMovement(intent: ReturnType<SceneInput["movement"]>, yaw: number, walk: number, sprint: number) {
  const towardCamera = intent.forward < 0 && !intent.strafe;
  const pace = intent.sprint ? sprint : towardCamera ? Math.min(walk,1.5) : walk;
  const speed = pace / Math.max(1, Math.hypot(intent.forward, intent.strafe));
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return {
    x: (cos * intent.strafe - sin * intent.forward) * speed,
    z: (-sin * intent.strafe - cos * intent.forward) * speed,
    jump: intent.jump,
  };
}
