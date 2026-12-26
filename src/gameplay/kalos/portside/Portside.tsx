import { drivePage } from './template';
import { useEffect, useRef } from 'react';
import template from './view.html?raw';
import { type Ride, portRide } from './ride';
import { mount } from './player';

// Isolate the exported preview's responsive styles from the campaign UI.
// The original ride is unmounted so only one WebGL world owns the GPU.
export default function Portside({ back }: { back: () => void }) {
  return <DriveFrame ride={portRide} back={back} />;
}
export function DriveFrame({ ride, back }: { ride: Ride; back: () => void }) {
  const view = drivePage(template, ride.village, ride.civic, ride.finance, ride.estates, ride.express);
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
      title={
        ride.express
          ? 'Kalagun Expressway chauffeur drive'
          : ride.estates
            ? 'The Estates chauffeur drive'
            : ride.finance
              ? 'Financial District chauffeur drive'
              : ride.civic
                ? 'Civic Heights chauffeur drive'
                : ride.village
                  ? 'Owunara chauffeur drive'
                  : 'Portside chauffeur drive'
      }
      allowFullScreen
      srcDoc={view}
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, background: '#0a2121' }}
      onLoad={(event) => {
        const doc = event.currentTarget.contentDocument;
        if (!doc?.getElementById('world')) return;
        release.current?.();
        release.current = mount(doc, ride, back);
      }}
    />
  );
}
