// Coordinates in metres. Hand-placed junctions are interpolated, never averaged away.
export type XY = [number, number];
export type Road = { name: string; w: number; v: XY[]; district: 'west'|'old'; exit: boolean };
export const distance=([x,z]:XY,[u,v]:XY)=>Math.hypot(x-u,z-v);
export function spline(nodes:XY[], spacing=6, loop=false, tension=.86) {
  const v:XY[]=[];
  const indices:number[]=[];
  const n=nodes.length;
  const point=(i:number)=>nodes[loop?(i+n)%n:Math.min(n-1,Math.max(i,0))]!;
  for(let i=0;i<(loop?n:n-1);i++){
    const a=point(i-1),b=point(i),c=point(i+1),d=point(i+2);
    const length=distance(b,c), steps=Math.ceil(length/spacing);
    const scale=(left:number,right:number)=>tension*length/(left+right);
    const u=scale(distance(a,b),length),w=scale(length,distance(c,d));
    indices.push(v.length);
    for(let j=0;j<steps;j++){
      const t=j/steps,q=1-t;
      const at=(k:0|1)=>b[k]+(c[k]-b[k])*t*t*(3-2*t)+
        (c[k]-a[k])*u*t*q*q-(d[k]-b[k])*w*t*t*q;
      v.push([at(0),at(1)]);
    }
  }
  indices.push(v.length);v.push(point(loop?0:n-1));
  return {v,indices};
}
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function elevation(x:number,z:number) {
  // Low quays, a crowned bridge deck, then a sequence of terraces inland.
  const hill=(cx:number,cz:number,rx:number,rz:number,h:number)=>
    h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
  if(x<1672)return smooth((x-230)/310)*smooth((1650-x)/300)*smooth((z-2970)/320)*smooth((4990-z)/320)*
    (hill(1180,4200,160,260,6.8)+hill(842,3400,440,290,14)+hill(710,4620,310,230,7));
  if(x<2288)return smooth((x-1672)/300)*smooth((2288-x)/300)*smooth((z-3800)/180)*smooth((4400-z)/180)*12;
  if(x>4650||z<2300||z>4900)return 0;
  const bank=smooth((x-2288)/490)*smooth((4650-x)/900)*smooth((z-2300)/660)*smooth((4900-z)/460);
  return bank*(3+7*smooth((x-3000)/360)+16*smooth((3830-z)/660)+
    hill(2830,3915,180,280,6)+hill(3540,3200,270,235,10)+hill(3270,4280,300,280,7));
}

export const westShore=spline([[320,3248],[563,3110],[888,2912],[1158,3020],[1352,3104],[1584,3648],[1658,3980],[1664,4160],[1440,4488],[1184,5024],[805,5042],[544,5000],[346,4695],[208,4168],[278,3762]],32,true).v;
export const oldBoundary:XY[]=[[2104,2730],[2500,2810],[3000,2840],[3390,3000],[3950,2900],[3978,3350],[3860,3840],[3848,4464],[3328,5072],[2512,4792],[1968,4696],[2040,4120],[2240,3480]];
export const networks:Road[]=[];
function road(name:string,w:number,nodes:XY[],loop=false,exit=false,sharp=false){
  networks.push({name,w,v:spline(nodes,7,loop,sharp?.36:.92).v,district:nodes[0]![0]<1700?'west':'old',exit});
}
// A continuous, set-back shore road. The northern and southern ring links leave the island.
road('Shore Drive',16,[[417,3350],[656,3160],[875,3050],[1170,3140],[1346,3290],[1484,3590],[1556,3850],[1585,3985],[1596,4095],[1572,4202],[1480,4300],[1305,4450],[1160,4710],[1070,4880],[849,4924],[631,4882],[506,4695],[390,4460],[319,4140],[350,3888],[375,3620]],true);
road('North Causeway',22,[[875,3050],[916,2840],[1090,2600],[1330,2320],[1544,1960]],false,true);
road('South Causeway',22,[[631,4882],[608,5130],[740,5420],[1144,6400]],false,true);
road('Palm Circus',12,[[880,3328],[920,3368],[880,3408],[840,3368]],true);
road('Resort Gate',16,[[875,3050],[853,3200],[880,3328]]);
road('Hotel Gardens',14,[[417,3350],[614,3326],[733,3368],[840,3368]]);
road('Suites Crescent',14,[[920,3368],[1060,3375],[1182,3308],[1346,3290]]);
road('Garden Boulevard',16,[[880,3408],[893,3540],[852,3670],[816,3840],[804,4004],[842,4138]]);
road('Marina Drive',13,[[350,3888],[480,3930],[585,4090],[705,4135],[842,4138],[928,4144]]);
road('Harbour Promenade',11,[[375,3620],[513,3510],[614,3326],[656,3160]]);
road('Yacht Club Lane',10,[[319,4140],[461,4184],[585,4090],[606,3880],[698,3700]]);
road('East Terrace',12,[[513,3510],[698,3700],[801,3615],[893,3540],[1131,3520],[1300,3574],[1484,3590]]);
road('Lagoon Gardens',12,[[1170,3140],[1182,3308],[1131,3520],[1087,3742],[1170,3905],[1160,4048]]);
road('Seaview Road',11,[[816,3840],[975,3800],[1087,3742],[1324,3784],[1556,3850]]);
road('Club Road',10,[[1300,3574],[1324,3784],[1366,3932],[1480,4170]]);
road('Lower Terrace',10,[[390,4460],[610,4385],[772,4440],[961,4458],[1172,4414],[1305,4450]]);
road('South Quay',12,[[506,4695],[719,4666],[947,4738],[1160,4710]]);
road('Palm Walk',10,[[461,4184],[610,4385],[719,4666],[849,4924]]);
road('Court Avenue',12,[[842,4138],[826,4262],[961,4458],[947,4738],[1070,4880]]);
road('Bayside Drive',10,[[1320,4136],[1186,4245],[1172,4414],[1105,4572],[947,4738]]);
road('Bridge Approach',14,[[1480,4170],[1480,4300]]);
road('Poolside Mews',9,[[804,4004],[960,3965],[1084,3878],[1170,3905]]);
road('Cove Lane',9,[[585,4090],[675,3995],[804,4004]]);
road('South Bank',9,[[772,4440],[818,4558],[719,4666]]);
// Old Town's quay, compound lanes and workshop yards. Harder turns are
// deliberately kept on the short service lanes, away from through traffic.
road('Quayside',10,[[2295,3140],[2358,3410],[2310,3590],[2210,3800],[2184,3930],[2288,4088],[2162,4280],[2110,4550],[2244,4672],[2450,4674],[2700,4615]]);
road('Landing Street',9,[[2184,3930],[2290,3944],[2397,3984]]);
road('University Road',15,[[2295,3140],[2390,2927],[2460,2610]],false,true);
road('Upper Bank',12,[[2295,3140],[2500,3180],[2650,3138],[2870,3015],[3090,3030],[3250,3107],[3544,3136]]);
road('Carpenters Row',10,[[2358,3410],[2600,3392],[2810,3434],[2924,3510],[3190,3464],[3372,3398],[3510,3435]]);
road('Dock Road',9,[[2310,3590],[2424,3564],[2520,3580],[2600,3392],[2650,3138]]);
road('Workshop Way',10,[[2210,3800],[2406,3735],[2580,3730],[2700,3804],[2792,3880],[2750,4085],[2770,4304],[2716,4460],[2700,4615]]);
road('Foundry Lane',9,[[2520,3856],[2580,3730],[2520,3580]],false,false,true);
road('Tailors Lane',8,[[2424,3564],[2406,3735],[2397,3984]],false,false,true);
road('Compound Street',10,[[2870,3015],[2940,3230],[2810,3434],[2756,3600],[2700,3804]]);
road('Cloth Lane',8,[[2520,3580],[2640,3540],[2756,3600],[2924,3510]],false,false,true);
road('Brass Market',10,[[3090,3030],[3070,3220],[3190,3464],[3190,3700],[3118,3850],[3120,3990]]);
road('Canopy Road',9,[[2756,3600],[2940,3698],[3190,3700],[3360,3648],[3434,3620]]);
road('Courtyard Lane',8,[[2924,3510],[2940,3698],[2984,3976]]);
road('Coopers Lane',8,[[2940,3230],[3070,3220],[3250,3107]]);
road('Kiln Street',8,[[3372,3398],[3315,3246],[3250,3107]],false,false,true);
road('Lower Quay',10,[[2162,4280],[2340,4235],[2560,4240],[2770,4304],[2970,4252],[3200,4280],[3345,4350],[3614,4276],[3866,4230],[4040,4360]],false,true);
road('Market Road',14,[[3352,3840],[3506,3860],[3730,3980],[3890,4010],[4350,4024],[4700,4100]],false,true);
road('East Wall',10,[[3880,3000],[3834,3240],[3870,3500],[3730,3660],[3730,3980],[3614,4276],[3590,4460],[3420,4750],[3204,4812],[2940,4714],[2700,4615]]);
road('Port Road',14,[[2940,4714],[2820,5020],[2600,5370]],false,true);
road('Tin Roof Row',9,[[2110,4550],[2324,4452],[2470,4480],[2716,4460],[2950,4438],[3150,4530],[3328,4534],[3590,4460]]);
road('Netmakers Lane',8,[[2244,4672],[2324,4452],[2340,4235],[2397,3984]]);
road('Dye Lane',8,[[2450,4674],[2470,4480],[2560,4240],[2550,4006],[2520,3856]]);
road('Ferry Road',9,[[2397,3984],[2550,4006],[2750,4085],[2910,4150],[3090,4140],[3260,4100],[3506,3860]]);
road('Repair Alley',8,[[2984,3976],[2910,4150],[2970,4252],[2950,4438],[2940,4714]],false,false,true);
road('Potters Row',8,[[3120,3990],[3090,4140],[3200,4280],[3150,4530],[3204,4812]]);
road('Stone Steps Road',9,[[3352,3840],[3260,4100],[3345,4350],[3328,4534],[3420,4750]]);
road('High Street',10,[[3510,3435],[3650,3370],[3834,3240]]);
road('Terrace Road',10,[[3434,3620],[3560,3570],[3730,3660],[3930,3690],[4128,3650]],false,true);
road('Masons Lane',8,[[3660,3046],[3650,3370],[3560,3570],[3506,3860]]);
road('Back Lane',8,[[3870,3500],[3650,3370]]);

// Tie the district exits back into the capital ring and the eastbound
// corridors. Their distant continuations stay outside the district atlas.
export const links=[
  [[1544,1960],[2480,928],[3904,432],[4992,320]],
  [[1144,6400],[3112,7080],[4688,7336]],
  [[2460,2610],[2510,1980],[2570,1500],[2480,928]],
  [[2600,5370],[2250,6200],[2540,6790],[3112,7080]],
  [[4128,2568],[4172,3160],[4128,3650],[4350,4024],[4340,4350],[4176,5168],[3112,7080]],
  [[4040,4360],[4340,4350],[5320,4420],[6288,4528],[8560,4256]],
  [[4700,4100],[5080,4000],[5880,3750],[6440,3808]]
].map((nodes,i)=>({w:i<2?22:14,v:spline(nodes as XY[],9).v}));
