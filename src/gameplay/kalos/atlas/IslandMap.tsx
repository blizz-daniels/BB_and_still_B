import { useEffect, useMemo, useRef } from 'react';
import { atlasData } from './model';
import layout from './layout.html?raw';
import renderer from './draw.js?raw';

export default function IslandMap({meters,back}:{meters:number;back:()=>void}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const page=useMemo(()=>{
    const json=JSON.stringify(atlasData(meters)).replace(/</g,'\\u003c');
    return layout.replace('__DATA__',()=>json).replace('__ATLAS__',()=>renderer);
  },[meters]);
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      if(frame.current && event.source===frame.current.contentWindow && event.data?.type==='west-island-close')back();
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[back]);
  return <iframe title="West Island map" sandbox="allow-scripts" srcDoc={page} ref={frame} />;
}
