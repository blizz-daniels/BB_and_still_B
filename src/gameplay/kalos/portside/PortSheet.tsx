import { useEffect, useRef, useState } from 'react';
import { chart } from './chart';
import type { Location } from '../atlas/CapitalMap';
export default function PortSheet({ back, here }: { back: () => void; here: Location | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [city, setCity] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    const draw = () => chart(canvas, null, city ? 'city' : 'route', city ? here : null);
    const size = new ResizeObserver(draw);
    size.observe(canvas);
    draw();
    return () => size.disconnect();
  }, [city, here]);
  return (
    <section style={{ height: '100%', position: 'relative', background: '#12545d' }}>
      <canvas
        ref={ref}
        aria-label="Portside and its connections to Kalos Capital"
        style={{ width: '100%', height: '100%' }}
      />
      <nav
        style={{
          position: 'absolute',
          inset: 'auto 0 10px',
          display: 'flex',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <button style={button} onClick={back}>
          ‹ Atlas
        </button>
        <button style={button} onClick={() => setCity((v) => !v)}>
          {city ? 'Portside' : 'All districts'}
        </button>
      </nav>
    </section>
  );
}
const button = {
  background: '#10383e',
  color: '#ffe2a1',
  border: '1px solid #ffe2a1',
  borderRadius: 24,
  padding: '10px 18px',
  cursor: 'pointer',
};
