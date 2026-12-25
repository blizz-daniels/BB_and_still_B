// Generate documentation from the production route math. Run from repository root.
// Default mode is read-only. Use --write to update the snapshots after an intentional change.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
const write=process.argv.includes('--write')
const files=new Map()
const fix=x=>Number(x.toFixed(3))
const esc=value=>typeof value==='string'?'"'+value.replaceAll('"','""')+'"':value
function csv(name,keys,rows){
  files.set(name,[keys.join(','),...rows.map(row=>row.map(esc).join(','))].join('\n')+'\n')
}
try{
  const load=key=>server.ssrLoadModule('/src/gameplay/kalos/'+key+'.ts')
  const [main,hill,ride,roads,blocks,cars,types,atlas]=await Promise.all(
    ['trip','campus','journey','roads','blocks','fleet','capital-types','atlas/model'].map(load))
  const {Journey,junction,tourLength,targets}=ride
  const t=main.marks, h=hill.marks, up=s=>junction+s
  const points=[
    ['Kalos Grand Hotel',0],['Lagoon Bridge west',t[2]],['Lagoon Bridge marker',t[3]],
    ['Old Town landing',t[4]],['Brass Market',t[7]],['Upper Bank junction',junction],
    ['University Road',up(h[7])],['Campus district line',up(h[10])],
    ['University Gate',up(hill.gate)],['Student halls',up(hill.halls)],
    ['Class change stop',up(hill.halt)],['Pedestrian crossing',up(hill.walkAt)],
    ['Hill Stadium approach centre',up(hill.stadium)],['Ridge',up(hill.summit)],['Senate House arrival',tourLength]
  ]
  const story=[...points.slice(0,6),['Civic approach',t[10]],['Finance approach',t[20]],['Mega Park arrival',main.total]]
  const markers=[],stats=[],samples=[]
  const pose=(trip,s)=>{
    const {x,z,yaw}=trip.pose(s)
    return [x,roads.elevation(x,z),z,yaw].map(fix)
  }
  for(const [name,start,list] of [['tour','hotel',points],['prologue','park',story]]){
    const trip=new Journey()
    trip.jump(start)
    let stopped=0,prev=trip.pose(0),gap=0,angle=0
    for(const [label,target] of list){
      while(trip.s<target-1e-7&&trip.elapsed<1500){
        trip.tick()
        const p=trip.pose(trip.s)
        gap=Math.max(gap,Math.hypot(p.x-prev.x,p.z-prev.z))
        angle=Math.max(angle,Math.acos(Math.cos(p.yaw-prev.yaw)))
        if(trip.speed===0&&trip.s<trip.length)stopped++
        prev=p
      }
      assert(trip.s>=target-1e-7,'Did not reach '+label)
      markers.push([name,'anchor',label,fix(target),fix(trip.elapsed),...pose(trip,target)])
    }
    assert.equal(trip.s,trip.length)
    assert.equal(trip.speed,0)
    assert(gap<.4&&angle<.11)
    if(name==='prologue')assert(trip.elapsed>=840)
    if(name==='tour')assert(stopped>=hill.pauseFor*60)
    stats.push({name,metres:fix(trip.length),seconds:fix(trip.elapsed),stationaryFramesBeforeFinish:stopped,maxPlanarStepM:fix(gap),maxHeadingStepRad:fix(angle)})
    for(let s=0;s<trip.length;s+=50)samples.push([name,s,...pose(trip,s)])
    samples.push([name,fix(trip.length),...pose(trip,trip.length)])
  }
  for(const key of Object.keys(targets)){
    const trip=new Journey()
    trip.jump(key)
    markers.push([trip.tour?'tour':'prologue','jump',key,fix(trip.s),fix(trip.elapsed),...pose(trip,trip.s)])
  }
  const coords=['x_m','ground_y_m','z_m','yaw_rad']
  csv('landmarks.csv',['route','kind','label','s_m','seconds',...coords],markers)
  csv('route-samples.csv',['route','s_m',...coords],samples)
  csv('vehicles.csv',['id','class','name','platform','length_m','width_m','height_m','wheelbase_m','radius_m','driver_x','driver_y','driver_z'],
      cars.fleet.map(c=>[c.id,cars.classes[c.group],c.name,c.platform,...[c.length,c.width,c.height,c.span,c.radius,...c.seats[0]].map(fix)]))
  csv('buildings.csv',['id','family','name','form','width_m','depth_m','floors','rise_m','bays','paint','trim'],
      types.capitalTypes.map(b=>[b.id,b.family,b.name,b.form,b.width,b.depth,b.floors,b.rise,b.bays,b.paint,b.trim]))
  const records=[...roads.networks,...roads.links]
  csv('roads.csv',['source','index','district','name','width_m','points','x0','z0','x1','z1','planar_m','campus_route'],
    records.map((r,i)=>{const link=i>=roads.networks.length
      return [link?'links':'networks',link?i-roads.networks.length:i,r.district??'',r.name??'',r.w,r.v.length,...r.v[0].map(fix),...r.v.at(-1).map(fix),fix(r.v.slice(1).reduce((sum,p,j)=>sum+roads.distance(p,r.v[j]),0)),Boolean(r.campusRoute)]}))
  const detail=atlas.atlasPack(0,true)
  const result={routes:stats,turnMetres:fix(junction),campusLegMetres:fix(hill.end),classStopSeconds:hill.pauseFor,
    roadsByDistrict:Object.fromEntries(['west','old','hill'].map(d=>[d,roads.networks.filter(r=>r.district===d).length])),
    linkCount:roads.links.length,buildingTypes:types.capitalTypes.length,buildingFamilies:[...new Set(types.capitalTypes.map(b=>b.family))],
    generatedLots:blocks.lots.length,campusLots:blocks.lots.filter(l=>l.campus).length,
    guide:{west:detail.west.all.length,old:detail.old.all.length},fleetCount:cars.fleet.length,vehicleClasses:cars.classes}
  files.set('baseline.json',JSON.stringify(result,null,2)+'\n')
  console.log(result)
  for(const [name,content] of files){
    const path=fileURLToPath(new URL('../data/'+name,import.meta.url))
    if(write)writeFileSync(path,content)
    else assert(readFileSync(path,'utf8')===content,'Survey drift in '+name+'. Inspect the source change before regenerating.')
  }
  console.log(write?'Updated the six data snapshots.':'All six data snapshots match.')
}finally{await server.close()}
