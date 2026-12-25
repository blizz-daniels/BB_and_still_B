import { useEffect, useRef } from 'react';
import view from './view.html?raw';
import { mount } from './player';

// Isolate the exported preview's responsive styles from the campaign UI.
// The original ride is unmounted so only one WebGL world owns the GPU.
export default function Portside({ back }: { back: () => void }) {
  const release = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      release.current?.();
      release.current = null;
    },
    [],
  );
  return (
    <iframe
      title="Portside chauffeur drive"
      allowFullScreen
      srcDoc={view}
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, background: '#0a2121' }}
      onLoad={(event) => {
        const doc = event.currentTarget.contentDocument;
        if (!doc?.getElementById('world')) return;
        release.current?.();
        release.current = mount(doc, back);
      }}
    />
  );
}
