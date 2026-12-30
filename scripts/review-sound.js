// Collect the exact simulation tick of each foreground effect for offline
// rendering when the browser is advancing slower than real time.
export function captureSound(input) {
  const events=[];
  let time=-1,step=0;
  const push=(cue,gain)=>{if(time>=0)events.push({time,cue,gain})};
  input.audio={
    island(){},passerby(){},door(){},interact(cue){push(cue,.37)},board(bus){push("car-door",bus?.47:.57)},horn(){},contacts:0,
    impact(cue){push(cue,.83)},
    footstep({strength},ground){push(ground+(step++%2),strength*(ground==="soft"?.38:.58))},
    land(strength){push("land",.35+Math.min(1,strength)*.47)},
  };
  return {events,frame(t){time=t}};
}
