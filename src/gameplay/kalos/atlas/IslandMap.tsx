import { useEffect, useMemo, useRef } from 'react';
import { atlasPack } from './model';
import layout from './layout.html?raw';
import renderer from './draw.js?raw';

export default function IslandMap({meters,tour,back}:{meters:number;tour:boolean;back:()=>void}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const page=useMemo(()=>{
    const json=JSON.stringify(atlasPack(meters,tour)).replace(/</g,'\\u003c');
    return layout.replace('__DATA__',()=>json).replace('__ATLAS__',()=>renderer);
  },[meters,tour]);
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      if(frame.current && event.source===frame.current.contentWindow && event.data?.type==='west-island-close')back();
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[back]);
  return <iframe title="West Island map" sandbox="allow-scripts" srcDoc={page} ref={frame} />;
}
