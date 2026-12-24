import {Trip,total,district,pose} from '../src/gameplay/kalos/trip.ts'
import assert from 'node:assert/strict'
const ride=new Trip(),track=[]
let name='',last=-1
while(ride.s<total&&ride.elapsed<1300){
 ride.advance(1/60)
 if(district(ride.s)!==name){name=district(ride.s);console.log(name,ride.elapsed.toFixed(2),ride.s.toFixed(1))}
 if(Math.floor(ride.elapsed)>last){last=Math.floor(ride.elapsed);track.push([last,ride.s,ride.speed])}
 assert(Number.isFinite(pose(ride.s).x))
}
console.log(ride,pose(ride.s))
assert.equal(ride.s,total);assert(ride.elapsed>=840)
