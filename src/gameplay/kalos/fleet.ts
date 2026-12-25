import bases from './platforms.json' with { type: 'json' };

// The five KoK Vehicle Creator platforms supply axle spacing and occupant markers.
// Keep both rows usable for the complete seated KoK rig, including hair and shoes.
export const classes = ['Compact', 'Sedan', 'SUV', 'Pickup', 'Van'];
const lines = [
  ['Lime','Breeze','Orbit','Palm','Dove'],
  ['Marina','Regent','Summit','Imperial','Accordia'],
  ['Plateau','Summit Ridge','Timber','Harbour','Nile'],
  ['Forge','Quarry','Ranger Bay','Ogun','Delta'],
  ['Island Link','Coastline','City Shuttle','Market Run','Lagoon Express']
];
const finishes = ['#fcc339','#105f66','#c04432','#faf0dc','#465783','#91aca8','#752831','#c88050','#356981','#343a47'];
export const fleet = bases.flatMap((base, group) => Array.from({length:20}, (_,i)=>{
  const trim=i%4, line=Math.floor(i/4);
  const length=base.length+.115*line+.057*trim+(group===3?.22:0);
  const span=base.wheelbase+(length-base.length)*.63;
  const width=Math.max(1.91,base.width)+line*.018+trim*.009;
  const hip=Math.max(.665,base.seat[1]!)+trim*.009;
  const height=Math.max(hip+1.135,base.height)+line*.028;
  const row=Math.min(.82,base.seat[2]!)+line*.035;
  const offset=Math.max(.448,Math.abs(base.seat[0]!));
  return {
    id:'WI-'+String(group*20+i+1).padStart(3,'0'), platform:base.source,group,line,trim,
    name:lines[group]![line]!+' '+['S','Touring','GT','Elite'][trim],
    length,width,height,span,radius:base.wheelSize/2+.006*trim,
    color:finishes[(i+group*3)%finishes.length]!,
    seats:[[offset,hip,row],[-offset,hip,row],[-offset,hip,row-.96-line*.025]] as [number,number,number][]
  };
}));
export type CarSpec=typeof fleet[number];
