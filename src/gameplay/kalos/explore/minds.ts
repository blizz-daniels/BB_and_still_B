import type {Place} from "./flow";

export type Tier = "ambient" | "citizen" | "significant";
export type Stimulus = Place & { kind:string; strength:number; heard:boolean };
export type Action = "routine"|"watch"|"warn"|"escape"|"yield"|"evacuate"|"recover"|"call";
export function mind(id:number, tier:Tier, driving=false) {
  // Stable across density changes, independent of iteration order.
  const trait=(salt:number)=>{
    const n=Math.sin((id+1)*12.9898+salt*78.233)*43758.5453;
    return n-Math.floor(n);
  };
  return {tier,driving,courage:trait(1),patience:trait(2),empathy:trait(3),alertness:trait(4),
    action:"routine" as Action, memories:[] as Stimulus[], fear:0, delay:0, remaining:0,
    goal:0, visits:0, warned:false};
}
export type Mind=ReturnType<typeof mind>;
