// Require related movement families and stricter continuity for the shortlist.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
const [out,report]=process.argv.slice(2);
const clips=JSON.parse(read(join(report,'links.json')));
const lookup=new Map(clips.map(c=>[c.id,c]));
const rows=[['ID','Title','Set','Seconds','Screening','Closest next','Other tested exits','Active roles']];
for(const c of clips){
 const preferred=c.links.filter(l=>{
   const b=lookup.get(l.id);
   return !b.reason && b.group===c.group && l.rms<=.35 && l.peak<.19 &&
     l.head<.11 && l.dy<.15 && l.dv<3.5;
 });
 c.preferred=preferred.map(l=>l.id);
 c.ready=!c.reason && !!preferred.length;
 c.links=[...preferred,...c.links.filter(l=>!c.preferred.includes(l.id))];
 rows.push([c.id,c.title,c.group,c.length.toFixed(3),c.ready?'Reserve':c.reason||'Review pairing',
   c.preferred[0]??'',c.links.filter(l=>l.id!==c.preferred[0]).map(l=>l.id).join(' '),c.roles.join(' ')]);
}
write(join(out,'index.json'),JSON.stringify(clips));
write(join(report,'shortlist.csv'),rows.map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n'));
const count=clips.filter(c=>c.ready).length;
console.log({reserve:count,review:clips.length-count,roles:clips.flatMap(c=>c.roles).length,
 pairings:clips.reduce((n,c)=>n+(c.ready?c.preferred.length:0),0)});
