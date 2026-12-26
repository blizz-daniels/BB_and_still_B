import { lazy, Suspense, useEffect, useRef, useState } from 'react';

const PortSheet = lazy(() => import('../portside/PortSheet'));
export type Location = { x: number; z: number; yaw: number; height: number };

// The local Kalagun map keeps its own pins and route planner. A capital map
// opened from New Haven has no marker since the player is outside this survey.
export function CapitalMap({ here, back }: { here: Location | null; back: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const inset = useRef<HTMLIFrameElement>(null);
  const [services, show] = useState(false);
  const [directoryPage, open] = useState('');
  useEffect(() => {
    if (!services || directoryPage) return;
    let active = true;
    Promise.all([
      import('./services'),
      import('./services.html?raw'),
      import('./capital.html?raw'),
      import('./lagoon.webp?url&inline'),
      import('./stations.webp?url&inline'),
      import('./new-haven.webp?url&inline'),
    ])
      .then(([book, template, layout, relief, models, haven]) => {
        if (active)
          open(
            book.directory(template.default, layout.default, relief.default, models.default, haven.default),
          );
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [services, directoryPage]);
  const [port, setPort] = useState(false);
  const [page, setPage] = useState('');
  const [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([
      import('./capital.html?raw'),
      import('./capital.js?raw'),
      import('./projection.json'),
      import('./lagoon.webp?url&inline'),
    ])
      .then(([layout, code, data, image]) => {
        if (!active) return;
        // Load the protected asset in the game origin. The sandboxed atlas
        // cannot rely on the parent page's authentication cookies.
        const relief = image.default;
        const json = JSON.stringify({ ...data.default, here, relief }).replaceAll('<', '\\u003c');
        setPage(layout.default.replace('__PROJECTION__', () => json).replace('__DRAW__', () => code.default));
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [here]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        frame.current &&
        event.source === frame.current.contentWindow &&
        event.data?.type === 'show-services'
      )
        show(true);
      if (
        inset.current &&
        event.source === inset.current.contentWindow &&
        event.data?.type === 'service-back'
      )
        show(false);
      if (frame.current && event.source === frame.current.contentWindow && event.data?.type === 'port-sheet')
        setPort(true);
      if (
        frame.current &&
        event.source === frame.current.contentWindow &&
        event.data?.type === 'capital-back'
      )
        back();
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [back]);
  if (!page)
    return <button onClick={back}>{failed ? 'Map unavailable · Back' : 'Opening map · Back'}</button>;
  if (port)
    return (
      <Suspense fallback={<button onClick={() => setPort(false)}>Opening Portside… Back</button>}>
        <PortSheet here={here} back={() => setPort(false)} />
      </Suspense>
    );
  return (
    <>
      <iframe
        title="Kalos Capital atlas"
        sandbox="allow-scripts"
        ref={frame}
        srcDoc={page}
        style={{ display: services ? 'none' : 'block', width: '100%', height: '100%', border: 0 }}
      />
      {services &&
        (directoryPage ? (
          <iframe
            title="Emergency services"
            sandbox="allow-scripts"
            ref={inset}
            srcDoc={directoryPage}
            style={{ display: 'block', width: '100%', height: '100%', border: 0 }}
          />
        ) : (
          <button onClick={() => show(false)}>
            {failed ? 'Services unavailable · Back' : 'Opening services · Back'}
          </button>
        ))}
    </>
  );
}
