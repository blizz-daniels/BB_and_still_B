import { lazy, Suspense, useSyncExternalStore } from "react";
import type { createSettingsService } from "./settings";
import { MainMenu } from "../ui/main-menu";

const Sandbox = import.meta.env.MODE !== "player" ? lazy(() => import("../studio/sandbox/sandbox-screen")) : undefined;

const currentHash = () => window.location.hash;
function watchHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function App({ settingsService }: { settingsService: ReturnType<typeof createSettingsService> }) {
  const hash = useSyncExternalStore(watchHash, currentHash);
  if (Sandbox && hash === "#sandbox") {
    return (
      <Suspense fallback={<main className="route-loading"><a href="#">Back to menu</a><p role="status">Loading sandbox…</p></main>}>
        <Sandbox settingsService={settingsService} />
      </Suspense>
    );
  }
  return <MainMenu settingsService={settingsService} />;
}
