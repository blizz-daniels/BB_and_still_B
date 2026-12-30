import * as T from "three";

export const meals = ["Restaurant","Cafe","Buka","Grill house","Bakery"] as const;
export type Meal = typeof meals[number];
export function servesMeal(kind:string): kind is Meal {
  return meals.some(k=>k===kind);
}

// Coordinates relative to the centre of the aisle chair. The table surface
// is 84 cm above the venue origin. Each carried piece has its own grip.
export function setting(kind: Meal) {
  const group=new T.Group(), surface=.84;
  const sphere=new T.IcosahedronGeometry(.5,1);
  const cylinder=new T.CylinderGeometry(.5,.5,1,24);
  const box=new T.BoxGeometry();
  const materials=new Map<string,T.MeshStandardMaterial>();
  function part(parent:T.Group, color:string, x:number,y:number,z:number,
      w:number,h:number,d:number, shape:T.BufferGeometry=sphere) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
      color,roughness:.68,flatShading:true,side:T.DoubleSide
    }));
    const o=new T.Mesh(shape,materials.get(color));
    o.position.set(x,y,z);o.scale.set(w,h,d);
    o.castShadow=o.receiveShadow=true;
    parent.add(o);
    return o;
  }
  function object(name:string,x:number,y:number,z:number) {
    const g=new T.Group();
    g.name=name;g.position.set(x,y,z);group.add(g);return g;
  }
  const china="#fff5df", green="#195b50", gold="#eeaf50", silver="#d9e5ea";
  const plate=object("plate",-.02,surface,-.586);
  const main=object("portion",-.04,.881,-.573);
  const bite=object("bite",.116,.927,-.576);
  const spoon=object("spoon",.222,.869,-.572);
  const rice=object("spoonful",0,0,0);
  const cup=object("zobo",kind==="Cafe" ? .354:.347,surface,kind==="Cafe" ? -.485:-.548);
  const homes={cup:cup.position.clone(),bite:bite.position.clone(),spoon:spoon.position.clone()};
  const restaurant=kind==="Restaurant";
  plate.visible=main.visible=bite.visible=kind!=="Cafe";
  spoon.visible=restaurant;
  cup.visible=restaurant || kind==="Cafe";
  rice.visible=false;
  if(plate.visible) {
    part(plate,green,0,.012,0,.419,.021,.419,cylinder);
    part(plate,gold,0,.024,0,.424,.007,.424,cylinder);
    part(plate,china,0,.031,0,.418,.012,.418,cylinder);
    part(plate,green,0,.038,0,.369,.004,.369,cylinder);
    part(plate,china,0,.041,0,.353,.005,.353,cylinder);
  }
  const meat=new T.Group();
  function chicken(g:T.Group) {
    g.add(meat);
    part(g,"#f1d39e",.063,0,.015,.023,.135,.024,cylinder).rotation.z=Math.PI/2;
    for(const z of [.007,.024]) part(g,china,.128,0,z,.03,.033,.026);
    part(meat,"#813119",.026,0,0,.154,.076,.097);
    part(meat,"#c4521c",.013,.015,0,.11,.068,.089);
    for(let i=0;i<4;i++)part(meat,"#63261b",-.018+i*.02,.043,0,.008,.008,.055,box).rotation.y=-.28;
  }
  if(restaurant){
    part(main,"#da5617",-.017,.043,0,.225,.119,.218);
    for(let i=0;i<68;i++){
      const r=.099*Math.sqrt(i/68),a=i*2.4;
      part(main,["#ffad42","#ff7c27","#ffcb69","#972c08","#f58b21"][i%5]!,
        -.017+r*Math.cos(a),.048+.054*Math.sqrt(1-(r/.105)**2),r*Math.sin(a),
        .026,.012,.012).rotation.y=a;
    }
    for(let i=0;i<8;i++)part(main,i%2?"#498642":"#da3021",-.08+Math.sin(i*3)*.064,.066+.025*Math.sin(i),.067*Math.cos(i),.022,.023,.023);
    chicken(bite);
    part(spoon,silver,0,0,0,.06,.013,.044);
    part(spoon,"#8197a5",0,.005,0,.047,.006,.031);
    part(spoon,silver,.085,0,0,.15,.008,.014,box);
    part(spoon,silver,.152,0,0,.054,.011,.024);
    part(rice,"#f68726",0,.016,0,.049,.022,.037);
    for(let j=-1;j<=1;j++)part(rice,"#ffc361",j*.012,.026,0,.014,.007,.02);
  } else if(kind==="Buka"){
    part(main,"#495f17",.014,.019,0,.337,.042,.302);
    part(main,"#9f3a15",-.058,.04,-.05,.165,.038,.12);
    part(main,"#73503b",.008,.062,.027,.204,.138,.185);
    bite.position.set(.049,.986,-.541);
    part(bite,"#80523a",0,0,0,.067,.053,.059);
    part(bite,"#677825",-.012,-.008,0,.052,.037,.056);
  } else if(kind==="Grill house"){
    for(let i=0;i<3;i++){
      const row=object("skewer",-.14,.921,-.672+i*.062);
      part(row,"#deaa61",.16,0,0,.009,.348,.009,cylinder).rotation.z=1.57;
      for(let j=0;j<5;j++)part(row,j%2?"#b65324":"#7c2918",.04+j*.045,0,0,.053,.054,.061,box).rotation.y=i*.23;
    }
    for(let i=0;i<4;i++)part(main,i%2?"#e0b0c0":"#bf3423",-.081+i*.058,.03,.114,.065,.059,.021,cylinder).rotation.x=1.44;
    bite.position.set(.095,.91,-.488);
    part(bite,"#a24419",0,0,0,.068,.057,.048,box);
  } else if(kind==="Bakery"){
    for(let i=0;i<4;i++) {
      const z=-.084+i*.047;
      part(main,"#b76a23",0,.057,z,.185,.112,.046,box);
      part(main,"#e89a41",0,.114,z,.191,.063,.057);
      part(main,"#ffdfa1",0,.066,z+.023,.167,.089,.005,box);
    }
    bite.position.set(.063,.913,-.45);
    part(bite,"#ffd28d",0,0,0,.089,.055,.045,box);
    part(bite,"#ae5c1e",.031,.005,0,.021,.06,.049,box);
  }
  homes.bite.copy(bite.position);
  const liquid=new T.Group();
  if(cup.visible){
    part(cup,"#781632",0,.077,0,.098,.153,.098,cylinder);
    part(cup,gold,0,.024,0,.102,.009,.102,cylinder);
    part(cup,"#c65359",0,.084,0,.101,.065,.101,cylinder);
    part(cup,"#faf0ce",0,.15,0,.105,.01,.105,cylinder);
    cup.add(liquid);
    part(liquid,"#53102b",0,.156,0,.094,.004,.094,cylinder);
    for(let i=0;i<3;i++)part(liquid,"#efbaad",.025*Math.cos(i*2),.159,.028*Math.sin(i*2),.022,.014,.023,box).rotation.y=i;
  }
  return {group,meat,spoon,rice,cup,bite,main,liquid,homes,dispose(){
    group.removeFromParent();
    for(const m of materials.values())m.dispose();
    sphere.dispose();cylinder.dispose();box.dispose();
  }};
}
