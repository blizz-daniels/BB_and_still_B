import { useEffect, useRef, useState } from "react";
import type { WorldBlueprint } from "../../world/world-blueprint";
import type { CompiledWorld } from "../../world/compile-world";
import { createWorldViewport } from "./world-viewport";
import type { ViewportPick, WorldView } from "./world-viewport";

export function WorldPreview({ world, compiled, options, onPick, help }: {
  world: WorldBlueprint;
  compiled: CompiledWorld;
  options: WorldView;
  onPick: (pick: ViewportPick) => void;
  help: string;
}) {
  const element = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<ReturnType<typeof createWorldViewport>>(null);
  const current = useRef({ world, compiled, options, onPick });
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    current.current = { world, compiled, options, onPick };
  }, [world, compiled, options, onPick]);

  useEffect(() => {
    const canvas = element.current;
    if (!canvas) return;
    let cancelled = false;
    let instance: ReturnType<typeof createWorldViewport> | undefined;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        instance = createWorldViewport(canvas, (pick) => current.current.onPick(pick), () => {
          instance?.dispose();
          viewport.current = null;
          setError("The WebGL context was lost. Restart the viewport to continue.");
        });
        viewport.current = instance;
        instance.show(current.current.world, current.current.compiled);
        instance.configure(current.current.options);
      } catch (failure) {
        instance?.dispose();
        viewport.current = null;
        setError(failure instanceof Error ? failure.message : "The world viewport could not start.");
      }
    });
    return () => {
      cancelled = true;
      instance?.dispose();
      viewport.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    viewport.current?.show(world, compiled);
  }, [world, compiled]);

  useEffect(() => {
    viewport.current?.configure(options);
  }, [options]);

  return (
    <>
      <div className="world-canvas">
        <canvas key={attempt} ref={element} tabIndex={0} aria-label="World viewport" aria-describedby="world-canvas-help" />
        <div className="world-location"><span>Kalagos</span><strong>{world.name}</strong></div>
        <button type="button" className="world-frame secondary" onClick={() => viewport.current?.home()} disabled={!!error}>
          Frame world
        </button>
        {error && <div className="world-canvas-error" role="status">
          <p>{error}</p>
          <button type="button" className="secondary" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>
            Restart viewport
          </button>
        </div>}
      </div>
      <p className="world-canvas-help" id="world-canvas-help">{help}</p>
    </>
  );
}
