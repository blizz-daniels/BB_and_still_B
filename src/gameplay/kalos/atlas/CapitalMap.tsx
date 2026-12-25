import { useEffect, useRef, useState } from 'react';

export type Location = {x:number;z:number;yaw:number;height:number};

// The local Kalagun map keeps its own pins and route planner. A capital map
// opened from New Haven has no marker since the player is outside this survey.
export function CapitalMap({here,back}:{here:Location|null;back:()=>void}) {
  const frame=useRef<HTMLIFrameElement>(null);
  const [page,setPage]=useState('');
  const [failed,fail]=useState(false);
  useEffect(()=>{
    let active=true;
    Promise.all([import('./capital.html?raw'),import('./capital.js?raw'),
      import('./projection.json'),import('./lagoon.webp?url&inline')])
      .then(([layout,code,data,image])=>{
        if(!active)return;
        // Load the protected asset in the game origin. The sandboxed atlas
        // cannot rely on the parent page's authentication cookies.
        const relief=image.default;
        const json=JSON.stringify({...data.default,here,relief}).replaceAll('<','\\u003c');
        setPage(layout.default.replace('__PROJECTION__',()=>json).replace('__DRAW__',()=>code.default));
      }).catch(()=>{if(active)fail(true)});
    return ()=>{active=false};
  },[here]);
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{
      if(frame.current && event.source===frame.current.contentWindow && event.data?.type==='capital-back')back();
    };
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[back]);
  if(!page)return <button onClick={back}>{failed?'Map unavailable · Back':'Opening map · Back'}</button>;
  return <iframe title="Kalos Capital atlas" sandbox="allow-scripts" ref={frame} srcDoc={page}
    style={{display:'block',width:'100%',height:'100%',border:0}}/>;
}
