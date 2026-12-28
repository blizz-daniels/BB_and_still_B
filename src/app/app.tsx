import { lazy, Suspense, useSyncExternalStore } from "react";
import type { createSettingsService } from "./settings";
import { MainMenu } from "../ui/main-menu";

const WestIsland=lazy(()=>import("../gameplay/kalos/screen"));
const Drive=lazy(()=>import("../gameplay/vehicles/drive-screen"));
const Sandbox = import.meta.env.MODE !== "player" ? lazy(() => import("../studio/sandbox/sandbox-screen")) : undefined;
const Library = import.meta.env.MODE !== "player" ? lazy(() => import("../studio/asset-library/asset-library-screen")) : undefined;
const WorldEditor = import.meta.env.MODE !== "player" ? lazy(() => import("../studio/world-editor/world-editor-screen")) : undefined;
const Chapter = lazy(() => import("../gameplay/kalagun/screen").catch(()=>({default:()=>(
  <main className="route-loading"><a href="#">Back to menu</a><p role="alert">Kalagun could not load.</p>
  <button onClick={()=>location.reload()}>Retry</button></main>)})));
const District = lazy(() => import("../gameplay/kalagos/district-screen").catch((error: unknown) => {
  console.error("Could not load Market Quarter", error);
  return { default: DistrictLoadError };
}));

const currentHash = () => window.location.hash;
function watchHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function DistrictLoadError() {
  return (
    <main className="route-loading">
      <a href="#">Back to menu</a>
      <p role="alert">Market Quarter could not download. Reload the page to try again.</p>
      <button type="button" className="primary" onClick={() => window.location.reload()}>Reload Kalagos</button>
    </main>
  );
}

export function App({ settingsService }: { settingsService: ReturnType<typeof createSettingsService> }) {
  const hash = useSyncExternalStore(watchHash, currentHash);
  if(hash==="#play" || hash==="#west-island" || hash==="#mega-park")return <Suspense fallback={<main className="route-loading">Opening Kalos Capital…</main>}><WestIsland key={hash} park={hash==="#mega-park"} freeRoam={hash==="#play"}/></Suspense>;
  if(hash==="#drive"||(Sandbox&&hash==="#proving-ground"))return <Suspense fallback={null}><Drive key={hash} settingsService={settingsService} yard={hash==="#proving-ground"}/></Suspense>;
  if (hash === "#new" || hash.startsWith("#day/")) {
    return <Suspense fallback={<main className="route-loading">Opening New Haven…</main>}>
      <Chapter key={hash} slotId={hash.slice(5)} service={settingsService} />
    </Suspense>;
  }
  if (hash === "#kalagos") {
    return (
      <Suspense fallback={<main className="route-loading"><a href="#">Back to menu</a><p role="status">Loading Market Quarter…</p></main>}>
        <District settingsService={settingsService} />
      </Suspense>
    );
  }
  if (Sandbox && (hash === "#sandbox" || hash === "#characters")) {
    return (
      <Suspense fallback={<main className="route-loading"><a href="#">Back to menu</a><p role="status">Loading sandbox…</p></main>}>
        <Sandbox key={hash} settingsService={settingsService} characters={hash === "#characters"} />
      </Suspense>
    );
  }
  if (Library && hash === "#assets") {
    return (
      <Suspense fallback={<main className="route-loading"><a href="#">Back to menu</a><p role="status">Loading Asset Library…</p></main>}>
        <Library />
      </Suspense>
    );
  }
  if (WorldEditor && hash === "#world") {
    return (
      <Suspense fallback={<main className="route-loading"><a href="#">Back to menu</a><p role="status">Loading World Editor…</p></main>}>
        <WorldEditor />
      </Suspense>
    );
  }
  return <MainMenu settingsService={settingsService} />;
}
