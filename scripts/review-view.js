import {CanvasTexture,SRGBColorSpace} from "three";

// A locked review camera only needs to render the static scenery once.
// Draw the live game actors and lights at each frame, then restore layers.
export function reviewView(canvas,focused=false) {
  let previous,backdrop;
  return {
    dispose(){backdrop?.dispose()},
    render(world,cam,renderer,shot,actors){
    const bg=world.background;
    const live=new Set();
    for(const r of actors)r.traverse(m=>live.add(m));
    world.traverseVisible(m=>{if((!focused && m.isSkinnedMesh) || m.isLight)live.add(m)});
    for(const m of live)m.layers.enable(23);
    if(previous!==shot) {
      const hidden=[...live].filter(m=>!m.isLight&&m.layers.isEnabled(0));
      for(const m of hidden)m.layers.disable(0);
      renderer.render(world,cam);
      for(const m of hidden)m.layers.enable(0);
      const plate=document.createElement("canvas");
      plate.width=canvas.width;plate.height=canvas.height;
      plate.getContext("2d").drawImage(canvas,0,0);
      backdrop?.dispose();
      backdrop=new CanvasTexture(plate);
      backdrop.colorSpace=SRGBColorSpace;
      previous=shot;
    }
    // Keep the transform ancestry of each subject, including vehicle
    // suspension and the seat frame. The rest of this locked shot is cached.
    const branches=new Map();
    if(focused){
      const keep=new Set(live);
      for(const obj of live)for(let m=obj.parent;m;m=m.parent)keep.add(m);
      for(const node of keep)if(node.children.length && node.children.some(c=>!keep.has(c))){
        branches.set(node,node.children);node.children=node.children.filter(c=>keep.has(c));
      }
    }
    const mask=cam.layers.mask;
    cam.layers.set(23);
    world.background=backdrop;
    window.afterCapture=()=>{
      for(const [node,children] of branches)node.children=children;
      world.background=bg;
      cam.layers.mask=mask;
      for(const m of live)m.layers.disable(23);
    };
    }
  };
}
