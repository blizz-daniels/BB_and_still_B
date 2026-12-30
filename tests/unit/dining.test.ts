import {expect, it} from "vitest";
import {Group,Vector3} from "three";
import {createLead} from "../../src/gameplay/kalagun/cast/model";
import {defaultWardrobe} from "../../src/gameplay/characters/wardrobe-schema";
import {mixamoActive} from "../../src/gameplay/kalagun/cast/kalos-rig";
import {places,address} from "../../src/gameplay/kalos/explore/places";
import {occupants} from "../../src/gameplay/kalos/explore/venueLife";
import {trading} from "../../src/gameplay/kalos/explore/economy";
import {meals,servesMeal} from "../../src/gameplay/kalos/explore/meal-setting";
import {Dining,tableOne,takeSeat,atTable} from "../../src/gameplay/kalos/explore/dining";

it("reserves the aisle seat and consumes only a matching order, once",()=>{
  for(const v of places.filter(v=>servesMeal(v.kind))){
    const seat=tableOne(v);
    const at=address(v,seat.x+.91,seat.z+.075);
    const p=new Vector3(at.x,v.floor+.018,at.z);
    for(const minute of [765,1155]){
      expect(occupants(v,minute).every(s=>Math.hypot(s.x-seat.x,s.z-seat.z)>.6)).toBe(true);
    }
    const wallet=trading(),before=wallet.balance;
    wallet.basket.push("unrelated purchase");
    expect(takeSeat(v,p,v.r,wallet.basket)).toBeUndefined();
    expect(atTable(v,address(v,seat.x,seat.z-1.84))).toBe(false);
    wallet.order(...v.sale!);
    const session=takeSeat(v,p,v.r,wallet.basket);
    expect(session?.kind).toBe(v.kind);
    expect(wallet.basket).toEqual(["unrelated purchase"]);
    expect(takeSeat(v,p,v.r,wallet.basket)).toBeUndefined();
    expect(before-wallet.balance).toBe(v.sale![1]);
    session?.dispose();
  }
});

for(const id of ["charles","reggie"] as const)it(id+" reaches the lips and returns each prop at source speed",()=>{
  const root=createLead(id,defaultWardrobe[id]).root;
  for(const kind of meals){
    const entry=new Vector3(.91,.018,.075);
    const m=new Dining(kind,new Group(),entry,0);
    const {bite,drink,duration}=m.times;
    const pose=(t:number,contact="")=>{
      m.restore();
      m.time=t;
      m.pose(root);
      expect(m.contact).toBe(contact);
      expect(m.gripError).toBeLessThan(.02);
      if(contact)expect(m.lipError).toBeCloseTo(.008,3);
      return root.userData.takeSeconds;
    };
    if(kind!=="Cafe"){
      pose(3);
      const y=(s:string)=>root.getObjectByName("hip"+s)!.getWorldPosition(new Vector3()).y;
      expect((y("R")+y("L"))/2).toBeCloseTo(.623,3);
      if(kind==="Restaurant")pose(4.55,"Spoon");
      pose(bite+1.35,"Bite");
    }
    if(Number.isFinite(drink)){
      const a=pose(drink+1.86,"Rim");
      const b=pose(drink+2.06,"Rim");
      if(mixamoActive)expect(b-a).toBeCloseTo(.2,4);
    }
    pose(duration);
    expect(m.done).toBe(true);
    if(kind==="Restaurant")expect(m.tray.spoon.position.distanceTo(m.tray.homes.spoon)).toBeLessThan(.001);
    if(Number.isFinite(drink))expect(m.tray.cup.position.distanceTo(m.tray.homes.cup)).toBeLessThan(.001);
    expect(root.position.distanceTo(entry)).toBeLessThan(.001);
    m.dispose();
  }
});
