import {CanvasTexture,SRGBColorSpace} from "three";

// A locked review camera only needs to render the static scenery once.
// Draw the live game actors and lights at each frame, then restore layers.
export function reviewView(canvas) {
  let previous,backdrop;
  return {
    dispose(){backdrop?.dispose()},
    render(world,cam,renderer,shot,actors){
    const bg=world.background;
    const live=new Set();
    for(const r of actors)r.traverse(m=>live.add(m));
    world.traverseVisible(m=>{if(m.isSkinnedMesh || m.isLight)live.add(m)});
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
    const mask=cam.layers.mask;
    cam.layers.set(23);
    world.background=backdrop;
    window.afterCapture=()=>{
      world.background=bg;
      cam.layers.mask=mask;
      for(const m of live)m.layers.disable(23);
    };
    }
  };
}
