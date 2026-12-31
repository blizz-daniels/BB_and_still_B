// Kings of Kala | original parametric character template. Source dimensions are centimetres.
// Browser: Kala.build(recipe) -> mesh parts and rest skeleton. Node: see generate.cjs.
const Kala=(()=>{
'use strict'
const palettes=[
 ['Palm','#08705d','#f5af31','#f8e5bd','#c87530','#f9edda','#173a38'],
 ['Kiln','#be4c2e','#fcd18b','#732f26','#213351','#f7ecd6','#273348'],
 ['Lagoon','#244581','#efa946','#f5f0d6','#273c45','#e4e3ca','#151f30'],
 ['Maize','#ecaa24','#193e38','#ffefc6','#116351','#fff0cd','#24272a'],
 ['Hibiscus','#95244a','#ff9750','#f7dcab','#402539','#ffdac0','#231d30'],
 ['Chalk','#ede4cc','#157161','#da7032','#2a6454','#fff8e2','#204b43'],
 ['Indigo','#27304d','#86c8c1','#e07748','#794434','#efe7ce','#242739'],
 ['Clay','#cf6731','#163b40','#f4daab','#514740','#e0c5a1','#283638']
]
const tones=['#542d24','#6b3829','#87442a','#9a5435','#b7673c','#c87d4e','#dd9864','#e8ad7d']
const presets={
 Lean:[.90,.91,.82,.81,.84,.86,.88,.82,.92],
 Average:[1,1,1,1,1,1,1,1,1],
 Athletic:[1.12,1.15,.91,.86,1.23,1.14,.97,1.13,1.12],
 Large:[1.07,1.16,1.56,1.62,1.24,1.16,1.27,1.26,1.11]}
const dimensions=['shoulders','chest','waist','belly','arms','forearms','hips','thighs','calves']
// The first six cuts and original accessory codes remain stable for the saved cast.
const faceNames=['High fade','Twists','High puff','Close crop','Locs','Bare',
 'Temple fade','Flat top','Coil fade','Frohawk','Freeform','Swept locs','Tied locs',
 'Round afro','Curly afro','Twin puffs','Pineapple','Wrapped bun','Bantu knots',
 'Cornrows','Box braids','Side braids','Braided pony','Crown braid','Side twists','Short coils']
const beardNames=['No beard','Short beard','Stubble','Chin patch','Goatee','Chinstrap','Boxed beard','Full beard','Pointed']
const stacheNames=['No moustache','Pencil','Chevron','Horseshoe','Handlebar']
const hairTones=[['Ebony','#201b23'],['Espresso','#362421'],['Chestnut','#673b2f'],['Copper','#ab512b'],['Honey','#cf974d'],['Platinum','#dfcead'],['Silver','#99979b'],['Wine','#692b40']]
const groomKeys=['beard','stache','hairDye','beardDye']
function grooming(p){
 const legacy=p.extra===4||p.extra===5
 return {hair:p.hair,extra:legacy?(p.extra===5?3:0):p.extra,beard:p.beard??(legacy?1:0),
  stache:p.stache??0,hairDye:p.hairDye||hairTones[0][1],beardDye:p.beardDye||p.hairDye||hairTones[0][1]}
}
function styleHead(p,key,value){
 if(p.extra>=4){
  const g=grooming(p)
  p.extra=g.extra;p.beard=g.beard
 }
 if(value===undefined)delete p[key]
 else p[key]=value
 return p
}
// Optional fields keep original version 1 recipes and exports reproducible.
const shirts=['Pocket tee','Twin stripe','Club shirt','Plain tee','Polo','Button-up','Suit jacket','Tuxedo','Open overshirt']
const bottoms=['Cargo pants','Dress pants','Jeans','Chinos','Shorts','Cargo shorts','Sport shorts','Wide leg']
const pantCuts=[
 // Length, waist allowance, thigh allowance, leg volume, opening
 [.95,1.25,1.25,1,1],[1,.95,1.10,.98,1.01],[.99,1,.92,.92,.9],
 [.90,1.35,1.3,1,1.06],[.39,1.22,1.48,1.02,1.07],[.52,1.44,1.74,1.09,1.11],
 [.30,1.12,1.55,1.08,1.09],[.99,1.55,1.92,1.17,1.19]
]
const dyes=['fabric','sleeveDye','collarDye','trim','detail','lining','trouserDye','hemDye','shoeDye','heelDye']
const cutKeys=['pantLength','waistEase','legFit','legWidth','opening']
const dressKeys=['collar','bottom',...cutKeys.slice(0,2),'legWidth','opening',...dyes]
const clothColours=[
 ['Palm','#08705d','#f5af31','#f8e5bd'],['Cayenne','#be4c2e','#ffe6b0','#74251f'],
 ['Ocean','#244581','#ecae4a','#e3eaf2'],['Honey','#ecaa24','#193e38','#ffefc6'],
 ['Wine','#862644','#f5b65c','#f4dbc5'],['Ivory','#f5eee1','#187562','#be5035'],
 ['Midnight','#202c47','#a63c4d','#fff5e2'],['Onyx','#25262e','#17171c','#d0a967'],
 ['Mist','#98b9cb','#2a405b','#fcf7ed'],['Olive','#546038','#2f361e','#f1d69b']
]
const trouserColours=[
 ['Ochre','#c87530','#8a4b22'],['Navy','#213351','#142139'],['Slate','#34474e','#212b32'],
 ['Moss','#34583d','#243e2c'],['Plum','#502c45','#2d1b2a'],['Khaki','#c7aa84','#90724d'],
 ['Denim','#3b628a','#203b5e'],['Black','#22232b','#13131a'],['Bone','#eae2d0','#b1a690'],['Rose','#b46162','#773e40']
]
function cut(q,style){
 q.bottom=style
 cutKeys.forEach((key,i)=>q[key]=pantCuts[style][i])
 return q
}
function selectTop(q,style){
 q.shirt=style
 q.collar=style>=4?1:0
 if(style>=5){q.sleeve=2;q.flare=.45}
 else if(style===4){q.sleeve=0;q.flare=.78}
 return q
}
function colours(p){
 const [,base,edge,stripe,bottom,shoe,heel]=palettes[p.palette]
 const fabric=p.fabric||base,formal=p.shirt===6||p.shirt===7,plain=p.shirt===3
 const trouserDye=p.trouserDye||bottom
 return {fabric,sleeveDye:p.sleeveDye||fabric,collarDye:p.collarDye||(formal?tint(fabric,p.shirt===7?.49:.67):p.shirt===5?tint(fabric,.86):plain&&!p.collar?tint(fabric,.69):p.trim||edge),
   trim:p.trim||(plain?tint(fabric,.75):edge),detail:p.detail||(plain?tint(fabric,.87):stripe),
   lining:p.lining||'#fff8e9',trouserDye,hemDye:p.hemDye||tint(trouserDye,.83),
   shoeDye:p.shoeDye||shoe,heelDye:p.heelDye||heel}
}
function applyPalette(q,zone,i){
 if(zone==='top'){
  const [,fabric,trim,detail]=clothColours[i]
  Object.assign(q,{fabric,trim,detail})
  for(let k of ['sleeveDye','collarDye','lining'])delete q[k]
 }else{
  const [,trouserDye,hemDye]=trouserColours[i]
  Object.assign(q,{trouserDye,hemDye})
 }
}
function matchSuit(q){
 cut(q,1);q.trouserDye=colours(q).fabric;q.hemDye=tint(q.trouserDye,.91)
 return q
}
function withCut(q){
 if(q.bottom===undefined){
  const ease=q.legFit
  cut(q,0);q.legFit=ease
 }
 return q
}

// Profile zero keeps the original geometry for saved characters.
const features={
 headShape:['Classic','Round','Square','Oval','Heart','Diamond'],
 eyeStyle:['Classic','Almond','Round','Hooded','Upturned','Downturned'],
 noseStyle:['Classic','Broad','Button','Straight','Aquiline','Upturned'],
 lipStyle:['Classic','Full','Fine','Cupid’s bow','Wide','Soft pout'],
 browStyle:['Classic','Bold','Fine arch','Rounded','Angled','Split']
}
const faceKeys=Object.keys(features)
const faceSizes={eyeSize:1,browWeight:1,noseDepth:1,lipWidth:1,lipVolume:1}
const faceFields=[...faceKeys,...Object.keys(faceSizes),'irisDye']
const irisTones=[['Umber','#3d2018'],['Espresso','#21161b'],['Amber','#9b5923'],['Hazel','#696238'],['Jade','#295e51'],['Slate','#536780']]
const featureCounts=Object.fromEntries(faceKeys.map(k=>[k,features[k].length]))
function varyFace(q,rand=Math.random){
 // Separate draws keep facial features independent of skin, hair and clothing.
 const before=faceKeys.map(k=>q[k]??0)
 for(const k of faceKeys)q[k]=Math.floor(rand()*featureCounts[k])
 if(faceKeys.every((k,i)=>q[k]===before[i]))q.eyeStyle=(q.eyeStyle+1)%featureCounts.eyeStyle
 return q
}

const extras=['None','Glasses','Hoops','Watch','Beard','Beard + watch']
// Optional fields keep v1–5 studies and the Kalagun cast reproducible.
const silhouettes=['Separates','Pencil skirt','A-line skirt','Iro wrap','Midi dress','Maxi dress','Kaftan','Wide robe','Peplum set','Slim overall']
const surfaces=['Plain','Adire dots','Wax diamonds','Woven bands','Embroidery','Repairs','Palm print']
const volumeKeys=['seat','roundness']
const studioKeys=['age','wrinkles','measure','silhouette','surface','sag','skirtLength','sweep','headwear','kit']
const linesAt=age=>Math.round(100*Math.pow(Math.max(0,(age-26)/54),1.25))
// Family, name, top, trousers, cloth, lower, accent, styling overrides.
const hats=['Hair only','Fila','Woven cap','Gele','Sun hat','Peak cap','Fire helmet','Patrol cap','Chef toque','Hard hat','Scrub cap','Rider helmet','Graduation cap','Bucket hat','Beret']
const kits=['Standard','Sport bikini','One-piece swim','Swim trunks','Turnout coat','Patrol shirt','Safety vest','Rescue jacket','Scrubs','Chef whites','Bib apron','Coveralls','Life jacket','Team jersey','Ceremony sash','Lab coat','Rain jacket']
const adultSwim=(p,k)=>k>=1&&k<=3&&(p.age??26)<18
// Keep existing look indices stable. Each entry is composed from editable clothing slots.
function occasionLooks(){
 const result=[]
 let group
 const add=(name,shirt,bottom,cloth,pants,trim,kit,hat,shoes,options={})=>{
  const dark=shoes===4?'#2a2929':shoes===3?'#583d31':'#f5ede1'
  result.push([group,name,shirt,bottom,cloth,pants,trim,{kit,headwear:hat,shoeStyle:shoes,shoeDye:dark,...options}])
 }
 const navy='#1d304a',ink='#232631',cream='#f7ebcf',white='#f4f3ed',gold='#ebb643',red='#bd3932',lime='#deec65',teal='#10736e',blue='#28558b',orange='#ed7027'
 const shades={glasses:3},long={sleeve:2},print={surface:6,sleeve:0,...shades}
 group='Beach & pool'
 add('Coral • sport bikini',3,4,'#cb415d','#cb415d',cream,1,0,3,{...shades,fit:1})
 add('Lagoon • high-waist bikini',3,4,teal,navy,'#7edaca',1,4,3,{fit:1,earrings:2})
 add('Ocean • one-piece',3,4,blue,blue,white,2,0,3,{fit:1})
 add('Boardwalk • swim trunks',3,6,cream,'#e9623f',navy,3,13,3,{...shades,pantLength:.36})
 add('Palm print • linen shorts',5,4,teal,cream,'#f6ca65',0,4,3,print)
 add('Hibiscus • board shorts',5,6,'#a53242',navy,'#ffc87b',0,0,3,{...print,pantLength:.48})
 add('Beach cover-up • wrap',3,4,cream,'#00818b',orange,0,4,3,{silhouette:3,skirtLength:66,surface:6,...shades})
 add('Sunset • resort maxi',3,4,'#eb7851',cream,cream,0,4,3,{silhouette:5,skirtLength:92,surface:6,sweep:78})
 add('Surf • rash guard',1,6,navy,'#309c9d',lime,0,0,3,{...long,fit:1,flare:.25})
 group='Celebrations'
 add('Owambe • plum lace',3,4,'#7a3358','#7a3358',gold,0,3,2,{silhouette:8,surface:2,earrings:3,necklace:4})
 add('Aso ebi • jade',3,4,teal,teal,'#95d9bb',0,3,2,{silhouette:3,surface:3,earrings:1,sleeve:1})
 add('Reception • pearl gown',3,4,white,white,'#dfbd77',14,0,2,{silhouette:5,skirtLength:99,sweep:94,earrings:3,necklace:1})
 add('Black tie • velvet tux',7,1,ink,ink,'#98415a',0,0,2,{collarDye:'#141623',badge:3})
 add('Graduation • gown & stole',3,1,navy,ink,gold,14,12,2,{silhouette:7,skirtLength:84,sleeve:2})
 add('Dinner • midnight sheath',3,4,'#342445',ink,gold,0,0,2,{silhouette:9,skirtLength:80,earrings:3,necklace:3,fit:1})
 add('Sunday • embroidered set',3,1,cream,cream,'#915633',0,1,2,{silhouette:6,surface:4,...long})
 group='Emergency & public service'
 add('Firefighter • turnout gear',3,0,'#423e37','#433f36',lime,4,6,4,{...long,fit:4})
 add('Fire rescue • sand coat',3,0,'#b28250','#a87946',lime,4,6,4,{...long,fit:4})
 add('Kala Police • patrol',5,1,'#42678b',navy,gold,5,7,4,{sleeve:0,beltStyle:1})
 add('Kala Police • duty blues',5,0,navy,navy,gold,5,14,4,{beltStyle:2})
 add('Traffic officer • crossing',5,1,orange,ink,lime,6,5,4,{sleeve:0,beltStyle:1})
 add('Paramedic • first response',3,0,'#186b59',navy,lime,7,5,4,long)
 add('Lifeguard • beach patrol',3,6,red,red,gold,12,5,3,shades)
 add('Water rescue • boat crew',3,0,navy,navy,orange,12,0,4,long)
 add('Security • gatehouse',5,1,'#8c929d',ink,navy,5,14,4,{sleeve:0,beltStyle:1,badge:2})
 group='Hospital & clinic'
 add('Doctor • rounds',3,1,white,navy,teal,15,0,2,{...long,glasses:1})
 add('Nurse • ward scrubs',3,1,'#3688ae','#3688ae',white,8,0,1,{badge:2})
 add('Theatre • surgical greens',3,1,'#388579','#388579',cream,8,10,1)
 add('Pharmacist • dispensary',3,1,white,'#4c5c52',blue,15,0,2,{...long,badge:1})
 add('Clinic • plum scrubs',3,1,'#754772','#754772','#eed5e5',8,10,1,{badge:2})
 group='Food & hospitality'
 add('Head chef • double breast',3,1,white,ink,ink,9,8,2,long)
 add('Sous chef • charcoal',3,1,'#33343b',ink,red,9,8,2,{sleeve:3})
 add('Baker • flour apron',4,3,cream,'#a38664',blue,10,8,1)
 add('Buka • counter service',3,4,'#d79134',teal,'#8a2f2f',10,0,3,{silhouette:3,surface:1})
 add('Suya • grill apron',3,2,'#d4b78c',navy,'#693922',10,5,3)
 add('Café • barista',5,3,white,ink,'#3c654d',10,0,1,{sleeve:3})
 add('Hotel • front desk',6,4,'#583747','#583747',gold,0,0,2,{silhouette:1,badge:2})
 group='Market & trades'
 add('Market • fabric trader',3,4,'#95334e','#263665',gold,0,3,3,{silhouette:3,surface:2,bag:1})
 add('Mechanic • garage',5,0,blue,blue,cream,11,5,4,{sleeve:3})
 add('Construction • site crew',3,0,'#515562',navy,orange,6,9,4)
 add('Electrician • field crew',5,0,navy,navy,lime,11,9,4,{beltStyle:2})
 add('Sanitation • road team',3,0,'#346b51','#346b51',lime,6,5,4,long)
 add('Farmer • field work',5,0,'#ac8d59','#455533',cream,0,4,4,{sleeve:3})
 add('Salon • stylist',3,2,'#e59990',ink,'#452841',10,0,1,{earrings:1})
 add('Fish seller • waterfront',4,0,cream,navy,'#1b8287',10,13,4)
 group='Transport & weather'
 add('Dispatch • rider',3,0,red,ink,orange,16,11,4,{...long,bag:2})
 add('Danfo • driver',4,2,gold,navy,ink,0,5,3,shades)
 add('Ferry • deckhand',3,5,blue,ink,orange,12,13,3)
 add('Rainy season • slicker',3,2,'#e1a727',navy,cream,16,13,4,{...long,fit:3.6})
 add('Airport • ground crew',4,0,navy,navy,lime,6,5,4,{audio:2})
 group='Sport & leisure'
 add('Five-a-side • home kit',2,6,'#08784f',white,white,13,0,1)
 add('Five-a-side • away kit',2,6,'#624397',ink,gold,13,0,1)
 add('Running club • morning',1,6,'#e4854b',navy,white,0,5,0,{leftWrist:2,audio:3})
 add('Tennis • court whites',4,4,white,white,teal,0,5,1,{silhouette:2,skirtLength:38,sweep:36})
 return result
}
const looks=[
 ['Everyday','Surulere • polo & chinos',4,3,'#edc55c','#283953','#faf0cc',{}],
 ['Everyday','Yaba • campus denim',0,2,'#2c7362','#526e96','#f7d693',{bag:2}],
 ['Everyday','Weekend • football shorts',2,6,'#15704a','#efe8d6','#ffe7a2',{shoeStyle:1}],
 ['Street','Box tee • wide denim',3,7,'#f2e5d0','#375478','#c98442',{fit:4.3,sleeve:1}],
 ['Street','Low ride • indigo',1,7,'#913543','#304568','#f3ca7f',{sag:78,fit:3.8,necklace:2}],
 ['Street','Low ride • cargo shorts',8,5,'#476050','#504736','#ddb56b',{sag:96,sleeve:3,bag:1}],
 ['Stage','Afrobeats • midnight satin',8,7,'#1c2338','#1d2133','#ffc45c',{necklace:2,glasses:3,lining:'#a13947',surface:3}],
 ['Stage','Live band • brocade',6,1,'#762b52','#25202c','#ffd995',{surface:2,shoeStyle:2}],
 ['Stage','Festival • colour block',2,0,'#e86727','#503592','#ffe575',{audio:1,necklace:3}],
 ['Alté','Thrift mix • woven stripes',1,4,'#843f96','#e17a44','#f2e66d',{silhouette:2,skirtLength:44,surface:3,glasses:1,earrings:1}],
 ['Alté','Layered • ink & lime',8,7,'#262833','#475241','#ccf260',{lining:'#c2e653',audio:2,sleeve:3,sag:33}],
 ['Native','Agbada • ivory & gold',3,1,'#f0e4c6','#e5d7b8','#9c6929',{headwear:1,silhouette:7,surface:4,skirtLength:76,sleeve:1,shoeStyle:2}],
 ['Native','Babban riga • indigo',3,1,'#203653','#243650','#b5cfec',{headwear:2,silhouette:7,surface:4,skirtLength:95,sleeve:2,shoeStyle:2,sweep:76}],
 ['Native','Senator • wine',3,1,'#69253c','#69253c','#e3ac62',{silhouette:6,skirtLength:38,sleeve:2,surface:4,shoeStyle:2}],
 ['Native','Kaftan • sage',3,1,'#548579','#548579','#e9d6ac',{silhouette:6,sleeve:2,surface:3,skirtLength:69}],
 ['Native','Iro & buba • adire',3,4,'#223f7a','#223f7a','#9fd7ec',{headwear:3,silhouette:3,surface:1,skirtLength:94,sleeve:1,flare:2.2,earrings:3}],
 ['Native','Coral beads • wrapper',3,4,'#711c30','#242533','#efb451',{silhouette:3,surface:3,skirtLength:92,necklace:4,necklaceDye:'#ed613c',sleeve:2}],
 ['Dresses','Ankara • flared midi',3,4,'#177469','#177469','#ffbd45',{silhouette:4,surface:2,sweep:86,skirtLength:73}],
 ['Dresses','Boubou • indigo resist',3,4,'#233c70','#233c70','#a7deec',{silhouette:5,surface:1,sweep:90,skirtLength:97,sleeve:1,fit:4.2}],
 ['Dresses','Occasion • peplum',3,4,'#26459a','#24347b','#e9ae46',{headwear:3,silhouette:8,surface:2,skirtLength:91,earrings:3}],
 ['Dresses','Slim overall • wine',3,4,'#942849','#942849','#daae71',{silhouette:9,fit:1,flare:.25,sweep:0,skirtLength:58,earrings:3,shoeStyle:2}],
 ['Dresses','Slim overall • emerald',3,4,'#11685a','#11685a','#ddb269',{silhouette:9,fit:1.15,flare:.25,sleeve:2,sweep:0,skirtLength:83,necklace:1,shoeStyle:2}],
 ['Office','Blazer • pencil skirt',6,4,'#28354c','#28354c','#c09048',{silhouette:1,skirtLength:57,shoeStyle:2}],
 ['Office','Blazer • print A-line',6,4,'#612340','#295654','#ffb94a',{silhouette:2,surface:2,skirtLength:71,shoeStyle:2}],
 ['Office','Shirt • pleated midi',5,4,'#e8ddc9','#475458','#d0af6f',{silhouette:2,surface:3,skirtLength:68,shoeStyle:2}],
 ['Office','Sand • trouser suit',6,1,'#c2a780','#c2a780','#673539',{shoeStyle:2}],
 ['Worn & repaired','Faded tee • mended knees',3,2,'#857f6e','#525c6a','#b8a17b',{surface:5,fit:3.8,bag:2}],
 ['Worn & repaired','Layered • patched workwear',8,0,'#635447','#515043','#928978',{surface:5,lining:'#a49a84',sleeve:3,bag:1}],
 ['Worn & repaired','Repaired • wrap & blouse',3,4,'#846254','#615662','#bf966e',{silhouette:3,surface:5,skirtLength:87,bag:2}],
 ...occasionLooks()
]
function dress(q,index){
 const [family,name,top,bottom,fabric,trouserDye,trim,detail]=looks[index]
 const p={...q}
 if(q.extra>=4)p.beard=grooming(q).beard
 for(const k of [...groups.clothes,...gearFields])delete p[k]
 Object.assign(p,{extra:0,shoe:1,shoeStyle:0,sleeve:0,palette:0,fit:2.3,flare:1,fabric,trouserDye,trim,detail:trim,shoeDye:'#efe6d3'})
 selectTop(p,top);cut(p,bottom)
 Object.assign(p,detail)
 if(p.shoeStyle===2)p.shoeDye='#392d2c'
 return valid(p)
}
const ranges={seat:[0,100],roundness:[0,100],age:[12,80],wrinkles:[0,100],sag:[0,100],sweep:[0,100],skirtLength:[32,100],eyeSize:[.82,1.16],browWeight:[.54,1.46],noseDepth:[.74,1.36],lipWidth:[.75,1.22],lipVolume:[.62,1.29],pantLength:[.23,1.02],waistEase:[.25,3.2],legWidth:[.82,1.28],opening:[.76,1.29],brow:[-.15,.29],smile:[-.065,.078],hands:[.83,1.22],neckSize:[.85,1.15],height:[120,220],head:[.85,1.18],jaw:[.72,1.16],eyes:[.84,1.13],skull:[.90,1.13],nose:[.76,1.23],
  shoulders:[.86,1.26],chest:[.80,1.38],waist:[.72,1.70],belly:[.7,1.85],hips:[.8,1.4],arms:[.76,1.42],forearms:[.76,1.38],thighs:[.75,1.42],calves:[.72,1.33],legLength:[.92,1.08],fit:[1,4.5],legFit:[.5,3.2],flare:[.25,2.3],shoe:[.88,1.16],stance:[0,22]}
// Independent slots. A missing field falls back to the version 1 accessory code.
const wristStyles=['None','Classic watch','Smartwatch','Beads','Cuff']
const accessories={
 glasses:['None','Square','Round','Shades'],
 earrings:['None','Hoops','Studs','Drops'],
 audio:['None','Around neck','Over ears','Earbuds'],
 necklace:['None','Fine chain','Cuban chain','Pendant','Beads'],
 leftWrist:wristStyles,rightWrist:wristStyles,
 ink:['None','Twin bands','Lightning','Kala crown','Diamonds'],
 badge:['None','Pen pocket','ID clip','Crown pin'],
 beltStyle:['None','Leather','Webbing'],
 bag:['None','Crossbody','Backpack']
}
const gearTones={glassesDye:'#25212b',earringsDye:'#eab655',audioDye:'#bfc4c9',necklaceDye:'#ebbf62',leftWristDye:'#422d24',rightWristDye:'#885635',inkDye:'#251c25',badgeDye:'#374658',beltStyleDye:'#55392c',bagDye:'#425c49'}
const gearKeys=Object.keys(accessories),gearFields=[...gearKeys,...Object.keys(gearTones),'inkSide']
const footwear=['Trainers','Court sneakers','Loafers','Slides','Work boots']
function gear(p){
 const code=grooming(p).extra
 const a={...gearTones,inkSide:0}
 for(const k of gearKeys)a[k]=0
 if(code===1)a.glasses=1
 if(code===2)a.earrings=1
 if(code===3)a.leftWrist=1
 for(const k of gearFields)if(p[k]!==undefined)a[k]=p[k]
 return a
}
function setGear(q,key,value){
 // Migrate only on first edit, so a vintage beard survives changing a watch.
 if(q.extra){
  const a=gear(q)
  if(q.extra>=4)q.beard=grooming(q).beard
  for(const k of gearKeys)if(a[k])q[k]=a[k]
  q.extra=0
 }
 if(key==='clear'){for(const k of gearKeys)delete q[k]}
 else q[key]=value
 return q
}
const counts={kit:kits.length,headwear:hats.length,silhouette:silhouettes.length,surface:surfaces.length,measure:2,...Object.fromEntries(Object.entries(accessories).map(([k,arr])=>[k,arr.length])),inkSide:3,shoeStyle:footwear.length,...featureCounts,beard:beardNames.length,stache:stacheNames.length,bottom:bottoms.length,collar:2,frame:2,skin:tones.length,hair:faceNames.length,palette:palettes.length,shirt:shirts.length,sleeve:4,extra:extras.length}
const groups={body:[...volumeKeys,'measure','frame','height','neckSize','hands',...dimensions,'legLength','stance'],head:['age','wrinkles',...faceFields,...groomKeys,'head','brow','smile','jaw','eyes','skull','nose','skin','hair'],accessories:['extra',...gearFields],clothes:[...studioKeys.slice(3),'shoeStyle',...dressKeys,'shirt','sleeve','fit','flare','palette','legFit','shoe']}
function fitBuild(p,k){dimensions.forEach((key,i)=>p[key]=presets[k][i]);return p}
const defaults=fitBuild({frame:0,height:178,neckSize:1,hands:1,brow:.14,smile:.045,head:1,skull:1,eyes:1,jaw:1,nose:1,skin:2,hair:0,extra:3,shirt:0,sleeve:0,fit:2.2,legFit:1.25,flare:1.1,shoe:1,legLength:1,stance:4,palette:0},'Average')
const leads={
 Reggie:{...cut({...defaults},0),height:184,shoulders:1.04,chest:1.03,waist:.96,head:1.13,skull:1.09,stance:18,
  skin:2,hair:24,hairDye:'#31211d',beard:6,stache:1,beardDye:'#32201d',headShape:0,jaw:.91,eyeStyle:3,eyeSize:1.04,
  browStyle:1,brow:.06,browWeight:.78,noseStyle:1,nose:.89,lipStyle:4,lipVolume:.79,lipWidth:.94,smile:.067,
  shirt:8,sleeve:2,fit:2.64,flare:.45,fabric:'#293953',trim:'#23304b',detail:'#42516a',collarDye:'#202f46',lining:'#f9f5e8',
  trouserDye:'#827559',hemDye:'#665b41',legWidth:1.13,opening:1.04,pantLength:1,shoeStyle:1,shoeDye:'#f5efe1',heelDye:'#43553e',
  extra:0,earrings:2,earringsDye:'#ced1d4',audio:1,audioDye:'#bfbfc2',necklace:1,necklaceDye:'#dfdcd4',leftWrist:1,leftWristDye:'#262a31'},
 Charles:{...cut(fitBuild({...defaults},'Lean'),1),height:176,shoulders:.94,chest:.94,head:1.1,skull:1.07,stance:20,
  skin:3,hair:25,hairDye:'#2b1d1c',beard:2,beardDye:'#34221e',stache:1,headShape:3,jaw:.84,eyeStyle:2,eyeSize:1.11,
  browStyle:3,brow:-.15,browWeight:1.08,noseStyle:2,nose:1.05,lipStyle:2,lipWidth:.97,smile:-.062,
  shirt:5,collar:1,sleeve:3,fit:1.84,flare:.32,fabric:'#b9d3ee',trim:'#91b1d8',detail:'#ecf2fa',collarDye:'#99b6dc',
  trouserDye:'#34394a',hemDye:'#262d3b',legWidth:.96,pantLength:.98,shoeStyle:2,shoeDye:'#875438',heelDye:'#492b21',
  extra:0,badge:1,beltStyle:1,leftWrist:1,rightWrist:3,rightWristDye:'#88512f'}
}
// Keep the Chapter One signature outfit identical to Kalagun's cast recipe.
applyPalette(leads.Charles,'top',7)
applyPalette(leads.Charles,'bottom',8)
function valid(q){
 let p={...defaults}
 for(const k of [...volumeKeys,...studioKeys,...dressKeys,...groomKeys,...faceFields,...gearFields,'shoeStyle']){
  if(k in gearTones||dyes.includes(k)||k==='irisDye'||k==='hairDye'||k==='beardDye'){
   if(typeof q?.[k]==='string'&&/^#[0-9a-f]{6}$/i.test(q[k]))p[k]=q[k].toLowerCase()
  }else if(Number.isFinite(q?.[k]))p[k]=q[k]
 }
 for(const k in p){let n=q?.[k];if(!Number.isFinite(n))continue
 if(k in ranges){let [a,b]=ranges[k];p[k]=Math.max(a,Math.min(b,n))+0}
 else p[k]=Math.max(0,Math.min(counts[k]-1,Math.round(n)))}
 for(const k of [...volumeKeys,...studioKeys])if(k in p)p[k]=Math.round(p[k])||0
 if(p.bottom!==undefined){
  cutKeys.forEach((k,i)=>{if(!Number.isFinite(q?.[k]))p[k]=pantCuts[p.bottom][i]})
 }
 if(adultSwim(p,p.kit)){
  Object.assign(p,{kit:0,shirt:1,sleeve:2,collar:0,fit:1.25,flare:.35})
  cut(p,6)
 }
 if(p.kit>=1&&p.kit<=3){
  Object.assign(p,{shirt:3,collar:0,sleeve:0,silhouette:0,surface:0,sag:0,beltStyle:0})
  if(p.kit!==3)Object.assign(cut(p,4),{legFit:.5,waistEase:.5,legWidth:.83,opening:.8,pantLength:.23})
  else if(p.bottom!==6)cut(p,6)
 }
 return p
}
function npc(seed,base=defaults,locked=[]){
 let n=2166136261
 for(let s of String(seed)) n=Math.imul(n^s.charCodeAt(0),16777619)
 const rand=()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}
 const pick=x=>x[Math.floor(rand()*x.length)], num=(a,b)=>+(a+(b-a)*rand()).toFixed(2)
 let p=fitBuild({...defaults},pick(['Lean','Average','Average','Athletic','Large']))
 for(let key of dimensions)p[key]=+(p[key]*num(.94,1.06)).toFixed(2)
 Object.assign(p,{frame:pick([0,1]),height:Math.floor(num(155,196)),brow:num(-.09,.23),smile:num(-.035,.075),neckSize:num(.92,1.06),hands:num(.92,1.10),head:num(.92,1.09),jaw:num(.78,1.12),skull:num(.95,1.07),eyes:num(.90,1.08),nose:num(.83,1.15),legLength:num(.95,1.05),skin:pick([0,1,1,2,2,3,3,4,5,6,7]),hair:pick([0,1,1,2,3,4,5]),shirt:pick([0,1,2,3]),sleeve:pick([0,0,1,2]),palette:Math.floor(rand()*palettes.length),fit:num(1.4,3.4),flare:num(.5,1.55),legFit:num(.95,1.7),shoe:num(.94,1.08)})
 p.extra=pick(p.frame?[0,1,2,2,3]:[0,1,3,4,5])
 // Preserve the established cast seeds. New seeds can also pick tailored outfits.
 if(!/^Kalagun-\d+$/.test(String(seed))){
  const style=pick([0,1,2,3,4,4,5,6,7,8])
  selectTop(p,style)
  if(style===6||style===7){
   applyPalette(p,'top',pick([4,6,7,7,8]));matchSuit(p)
  }else{
   cut(p,pick(style===5?[1,2,3]:[0,2,3,4,4,5,6,7]))
   applyPalette(p,'bottom',pick([1,2,5,6,7,8]))
  }
  p.hair=Math.floor(rand()*faceNames.length)
  rand() // Keep grooming draws aligned with earlier generator seeds.
  p.beard=p.frame?0:pick([0,0,0,1,2,3,4,5,6,7,8])
  p.stache=p.frame?0:pick(p.beard===0?[0,0,0,0,0,1]:p.beard===5?[0,0,1]:[0,1,2,2,3,4])
  p.hairDye=hairTones[pick([0,0,0,0,0,1,1,2,3,4,6,7])][1]
  if((p.beard||p.stache)&&rand()<.24)p.beardDye=hairTones[pick([0,1,2,6])][1]
  varyFace(p,rand)
  p.eyeSize=num(.91,1.08);p.lipVolume=num(.79,1.15);p.browWeight=num(.78,1.19)
  p.noseDepth=num(.87,1.12);p.lipWidth=num(.85,1.12)
  p.irisDye=irisTones[pick([0,0,0,0,0,0,1,1,1,2,2,3,4,5])][1]
  // Small outfit-aware sets keep the existing Kalagun seeds intact.
  const neat=style>=5&&style<=7
  p.extra=0
  if(rand()<.25)p.glasses=pick(neat?[1,2]:[1,2,3])
  if(rand()<.23)p.earrings=pick([1,2,2,3])
  if(rand()<.42)p.leftWrist=pick(neat?[1,1,2]:[1,2,3,4])
  if(neat){
   p.shoeStyle=2
   if(style===5){p.beltStyle=1;p.badge=pick([0,1,2]);p.sleeve=pick([2,3])}
  }else{
   if(rand()<.23)p.audio=pick([1,2,3])
   if(rand()<.36)p.necklace=pick([1,2,3,4])
   if(rand()<.15)p.bag=pick([1,2])
   if(p.sleeve!==2&&rand()<.2){p.ink=pick([1,2,3,4]);p.inkSide=pick([0,1,2])}
   p.shoeStyle=pick([0,1])
  }
 }

 const generatedBeard=grooming(p).beard
 if(locked.includes('head')&&!locked.includes('accessories')&&p.extra>=4)p.extra=grooming(p).extra
 for(const g of locked)for(const k of (groups[g]||[]))p[k]=base[k]
 if(locked.includes('head')&&base.extra>=4)p.beard=grooming(base).beard
 if(!locked.includes('head')&&locked.includes('accessories')&&p.beard===undefined)p.beard=generatedBeard
 return valid(p)
}
// Fifty reproducible characters. The anchor build is the closest 9-dimension profile.
function roster(prefix='Kalagun'){
 const rows=[],seen=new Set(),usage={},byBuild={},byFrame={}
 for(let i=1;i<=15000&&rows.length<50;i++){
  const seed=prefix+'-'+i,p=npc(seed)
  const distance=k=>dimensions.reduce((sum,d,j)=>sum+(p[d]-presets[k][j])**2,0)
  const k=Object.keys(presets).sort((a,b)=>distance(a)-distance(b))[0]
  const signature=[p.palette,p.hair,k].join('-'),prev=rows[rows.length-1]
  if(k!==Object.keys(presets)[rows.length%4]||seen.has(signature)||(usage[p.palette]||0)>=7||(byBuild[k]||0)>=13||(byFrame[p.frame]||0)>=25)continue
  if(prev&&(prev.parameters.hair===p.hair||prev.parameters.palette===p.palette||prev.build===k))continue
  seen.add(signature);usage[p.palette]=(usage[p.palette]||0)+1;byBuild[k]=(byBuild[k]||0)+1;byFrame[p.frame]=(byFrame[p.frame]||0)+1
  rows.push({...recipe(p),seed,build:k,id:String(rows.length+1).padStart(2,'0')})
 }
 if(rows.length!==50)throw Error('Could not assemble the full cast for this seed.')
 return rows
}
const customGrooming=p=>p.hair>=6||groomKeys.some(k=>k in p)||faceFields.some(k=>k in p)

function island(id,look){
 const seed='WestIsland/'+id
 const q=npc(seed)
 const hash=[...seed].reduce((n,c)=>(Math.imul(31,n)+c.charCodeAt(0))>>>0,7)
 const age=look===15?65:look===1?21:look===25?43:22+hash%24
 return dress({...q,age,height:158+hash%29,roundness:hash%36,skin:hash%tones.length},look)
}
function recipe(q){
 const p=valid(q),version=[...volumeKeys,...studioKeys].some(k=>k in p)?6:p.shirt===8||p.sleeve===3||p.hair>=24||'shoeStyle' in p||gearFields.some(k=>k in p)?5:faceFields.some(k=>k in p)?4:customGrooming(p)?3:p.shirt>=4||dressKeys.some(k=>k in p)?2:1
 return {format:'kok-character-study',version,units:'m',parameters:p}
}
function mix(a,b,t){return a+(b-a)*t}
function tint(col,f){
 return '#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(col.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('')
}
function build(q){
// Build from an effective shape while retaining the independent controls on export.
const recipeParams=valid(q),p={...recipeParams},parts=[],joints=[],ids={},I=x=>x
const volume=(p.roundness||0)/100,seat=(p.seat||0)/100
if(volume){
 // Use the same dimensions for the body, joint placement, garment fitting and gear.
 for(const [key,gain] of Object.entries({shoulders:.07,chest:.20,waist:.43,belly:.49,arms:.22,forearms:.14,hips:.23,thighs:.22,calves:.13,neckSize:.08})){
  const limit=ranges[key][1]
  p[key]+=volume*Math.min(gain,(limit-p[key])*.84)
 }
}
const projection=(seat*6.9+volume*3.1)*(.54+.46*p.thighs)
// Seat changes use the local falloff below to keep knee and ankle proportions fixed.
const color=colours(p),{fabric:cloth,trim:gold,detail:cream,trouserDye:pant,shoeDye:white}=color,sole=palettes[p.palette][6]
const worn=gear(p),overshirt=p.shirt===8,suit=p.shirt===6||p.shirt===7,buttonUp=p.shirt===5,folded=p.collar===1||p.shirt>=4
const kit=p.kit||0,swim=kit>=1&&kit<=3
const style=p.silhouette||0,fitted=style===9,skirt=style&&style!==6&&style!==7,drop=style?0:(p.sag||0)*.14
const age=p.age??26,young=Math.max(0,(22-age)/10),old=Math.max(0,(age-32)/48)
const lines=(p.wrinkles??linesAt(age))/100
const silver=c=>'#'+[1,3,5].map(i=>Math.round(mix(parseInt(c.slice(i,i+2),16),197,old**1.6*.88)).toString(16).padStart(2,'0')).join('')
const groom=grooming(p),facial=p.beardDye?groom.beardDye:silver(groom.beardDye)
const skin=tones[p.skin],hair=p.hairDye?groom.hairDye:silver(groom.hairDye),dark='#201920',metal='#e6aa40'
const F=p.frame,H=178, S=p.height/(p.measure?148+27*p.skull:H), HS=1+(p.head-1)*.45
const belt=90*p.legLength, top=148, shoulder=136
function bone(name,parent,x,y,z=0){ids[name]=joints.length;joints.push({name,parent:parent?ids[parent]:-1,pos:[x,y,z]});return name}
const hip=bone('Hips',null,0,belt,0),lower=bone('Spine',hip,0,belt+9),mid=bone('Spine1',lower,0,(belt+9+130)*.5),chest=bone('Spine2',mid,0,130),neck=bone('Neck',chest,0,142),head=bone('Head',neck,0,149)
function makePart(name,color,b,layer='body'){
 const part={name,color,layer,vs:[],weights:[],faces:[]}
 parts.push(part)
 return {point(v,w=b){let i=part.vs.length;part.vs.push(v);part.weights.push(typeof w==='string'?[ids[w],ids[w],0]:[ids[w[0]],ids[w[1]],w[2]]);return i},
 tri(a,b,c){part.faces.push([a,b,c])}}
}
// Each section = [height, half-width, half-depth, forward shift, lateral shift, bevel, joint].
function ring(row,trans=I){
 const [y,w,d,z=0,x=0,k=.36]=row
 return [[-w*(1-k),d],[w*(1-k),d],[w,d*(1-k)],[w,-d*(1-k)],[w*(1-k),-d],[-w*(1-k),-d],[-w,-d*(1-k)],[-w,d*(1-k)]].map(([u,v])=>trans([u+x,y,v+z]))
}
function loft(name,c,b,rows,trans=I,layer='body',caps=3){
 const part=makePart(name,c,b,layer)
 const rr=rows.map(row=>ring(row,trans).map(v=>part.point(v,row[6]||b)))
 for(let i=1;i<rr.length;i++){const a=rr[i-1],d=rr[i];for(let t=0;t<8;t++){const u=(t+1)%8;part.tri(a[t],a[u],d[u]);part.tri(d[u],d[t],a[t])}}
 for(let t=1;t<7;t++){let a=rr[0],d=rr[rr.length-1];if(caps&1)part.tri(a[0],a[t+1],a[t]);if(caps&2)part.tri(d[0],d[t],d[t+1])}
}
function box(name,c,b,x,y,z,w,h,d,trans=I,layer='body',bevel=.16){
 loft(name,c,b,[[y-h/2,w/2,d/2,z,x,bevel],[y+h/2,w/2,d/2,z,x,bevel]],trans,layer)
}
function bevelBox(name,c,b,x,y,z,w,h,d,trans=I,layer='body',k=.32){
 loft(name,c,b,[[-.50,.8],[-.33,1],[.32,1],[.50,.82]].map(([dy,m])=>[y+h*dy,w*m*.5,d*m*.5,z,x,k]),trans,layer)
}
const W=(20-F*2)*p.chest, T=(20-F*2.3)*p.shoulders, B=(15.5+F*1.7)*p.hips
const M=(15.2-F*1.55)*p.waist, D=10.1*p.belly, front=(p.belly-1)*5.9+.9
const fullness=Math.max(0,p.belly-1),e=p.fit
function trunk(t){return belt+(shoulder-belt)*t}
const trunkShape=[
 [belt+1,B,10*p.hips,0,0,.39,hip],
 [trunk(.18),Math.max(M,B*.88),D*.90,front*.74,0,.36,[hip,lower,.8]],
 [trunk(.40),M+3.4*fullness,D,front,0,.42,[lower,mid,.46]],
 [trunk(.63),mix(M+3.4*fullness,W,.65),mix(D,11*p.chest,.66),front*.53,0,.4,mid],
 [trunk(.81),W,(11+F*1.3)*p.chest,1+F*.65,0,.33,[mid,chest,.76]],
 [136,T,9.5*p.chest,0,0,.32,chest],
 [139,T*.78,8.7*p.chest,0,0,.34,chest],
 [141.5,7,6.4,0,0,.5,chest]
]
loft('Torso / core',skin,chest,trunkShape)
loft('Neck',tint(skin,.87),neck,[[138,7,6.7,0,0,.51,chest],[145,6.4,6.3,0,0,.47],[153,7,6.7,0,0,.47,head]],([x,y,z])=>[x*p.neckSize,y,z*p.neckSize])
const topfit=trunkShape.map(([y,w,d,z,x,k,b],i)=>[y,w+e,d+e*.8,z,x,k,b])
const hemY=suit?belt-6:belt+2,hemW=Math.max(suit?Math.max(B+3,8.82*p.thighs*1.9+4):0,p.bottom!==undefined?B+p.waistEase+1.2:0,topfit[0][1]+1.5,topfit[1][1]+1.7,topfit[2][1]*(.99-.18*fullness)),hemD=Math.max(suit?Math.max(10*p.hips+3.5,8.82*p.thighs+3.5):0,p.bottom!==undefined?10*p.hips+p.waistEase+1.2:0,topfit[0][2]+1.9,topfit[1][2]+1.4,topfit[2][2]*.94)
topfit[0]=[hemY,hemW,hemD,front*.8,0,.37,hip]
topfit[1]=[trunk(.18),Math.max(mix(hemW,M+e,.54),trunkShape[1][1]+e),Math.max(topfit[1][2]+.4,hemD*.97),front*.85,0,.38,[hip,lower,.8]]
topfit[6][0]=141;topfit[7]=[143.4,8.25*p.neckSize,7.8*p.neckSize,0,0,.49,chest]
if(fitted){
 // The first ring is shared with the skirt. Follow the core through the waist.
 topfit[0]=[belt+1,B+e,10*p.hips+e,0,0,.32,hip]
 topfit[1]=[...trunkShape[1]]
 topfit[1][1]+=e;topfit[1][2]+=e
}else if(!swim){
loft('Shirt / outer shell',cloth,chest,topfit,I,'shirt',0)
loft('Shirt / bottom piping',tint(cloth,.73),hip,[[hemY+.3,hemW+.14,hemD+.14,front*.8,0,.37],[hemY-.65,hemW-.04,hemD-.04,front*.8,0,.37],[hemY-.64,hemW-.72,hemD-.72,front*.8,0,.37],[hemY+1.2,hemW-.79,hemD-.79,front*.8,0,.37]],I,'shirt',0)
loft('Ribbed collar',suit?color.lining:color.collarDye,chest,[[142.4,10.5,9.26,0,0,.5],[144.48,8.48,8.11,0,0,.5],[144.51,6.26,6.15,0,0,.5],[142.95,6.21,6.1,0,0,.5]],([x,y,z])=>[x*p.neckSize,y,z*p.neckSize],'shirt',0)
}
function frontAt(y,arr=topfit){let i=1;while(i<arr.length-1&&y>arr[i][0])i++;let a=arr[i-1],b=arr[i];return mix(a[2]+a[3],b[2]+b[3],(y-a[0])/(b[0]-a[0]))}
// Surface strips follow the chest rings, including the moving spine weights.
function torsoPoint(y){
 let i=1
 while(i<topfit.length-1&&y>topfit[i][0])i++
 const a=topfit[i-1],b=topfit[i],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])))
 return {z:frontAt(y),joint:t<.5?a[6]:b[6]}
}
function panel(name,c,rows,lift=.38,layer='shirt'){
 const patch=makePart(name,c,chest,layer)
 let last=null
 function pair(y,l,r){
  const {z,joint}=torsoPoint(y)
  const a=patch.point([l,y,z+lift],joint),b=patch.point([r,y,z+lift],joint)
  if(last){patch.tri(last[0],last[1],b);patch.tri(b,a,last[0])}
  last=[a,b]
 }
 for(let i=0;i<rows.length;i++){
  const [y,l,r]=rows[i]
  if(i){
   const [y0,l0,r0]=rows[i-1]
   for(const [yy] of topfit)if(yy>y0&&yy<y){
    let t=(yy-y0)/(y-y0)
    pair(yy,mix(l0,l,t),mix(r0,r,t))
   }
  }
  pair(y,l,r)
 }
}
function button(x,y,c,size=1,lift=.75){
 const {joint,z}=torsoPoint(y)
 bevelBox('Button',c,joint,x,y,z+lift,1.28*size,1.28*size,.64,I,'shirt',.42)
}
if(overshirt){
 const y=trunk(.81),x=Math.min(10.8,W*.52)
 panel('Crew tee insert',color.lining,[[hemY+.4,-6,6],[y,-4.2,4.2],[139,-6.9,6.9],[143.2,-4,4]],.48)
 for(const s of [-1,1]){
  const flip=rows=>rows.map(([h,a,b])=>s<0?[h,-b,-a]:[h,a,b])
  panel('Jacket facing',tint(cloth,.62),flip([[hemY,5.75,6.73],[y,4,4.85],[139,6.6,7.5],[142,5,7.2]]),.85)
  panel('Point collar',color.collarDye,flip([[134,8,8.4],[138,5,12],[142,4,9],[144,5,7.5]]),1.29)
  panel('Utility pocket',tint(cloth,.85),flip([[y-8,x-1,x+1],[y-6.7,x-3.7,x+3.7],[y+3,x-3.7,x+3.7]]),.52)
  panel('Utility flap',color.detail,flip([[y-.9,x-.5,x+.5],[y,x-3.85,x+3.85],[y+3.2,x-3.85,x+3.85]]),.79)
  button(x*s,y+.94,tint(cloth,.48),.92,1.07)
 }
 for(let i=0;i<5;i++)button(6.06-i*.37,hemY+4+i*8.43,color.detail,.86,1.01)
}
else if(folded){
 const base=suit?trunk(.48):buttonUp?hemY+.25:trunk(.78)
 if(suit){
  panel('Dress shirt inset',color.lining,[[base,-.55,.55],[139,-8,8],[143.2,-4,4]],.42)
  panel('Jacket opening',tint(cloth,.52),[[hemY,-1.45,.48],[base,-.38,.4]],.37)
  for(let side of [-1,1]){
   const mirror=rows=>rows.map(([y,x1,x2])=>side<0?[y,-x2,-x1]:[y,x1,x2])
   panel('Notched lapel',color.collarDye,mirror([[base-.6,0,.54],[trunk(.82),4.75,11.45],[134,6.3,12.1],[135.35,6.62,9.48],[137,6.94,12.12],[142,5.25,8.5]]),.91)
   panel('Jacket pocket',tint(cloth,.66),mirror([[belt+3.7,5.9,12.8],[belt+5.5,5.9,12.8]]),.6)
  }
  panel('Pocket square',cream,[[trunk(.73),10,14.6],[trunk(.78),11.6,13.3]],1.14)
  panel('Breast pocket welt',tint(cloth,.57),[[trunk(.72),9,14.8],[trunk(.72)+1,9,14.8]],1.31)
  for(const y of [base-2,base-9])button(1.2,y,cream,1.46)
  if(p.shirt===7){
   for(const s of [-1,1]){
    const rows=[[134.5,4.38,5.42],[136.62,.28,5.87],[138.78,.38,5.87],[140.8,4.87,5.36]]
    panel('Bow tie wing',gold,s<0?rows.map(([y,x,z])=>[y,-z,-x]):rows,1.62)
   }
   bevelBox('Bow tie knot',tint(gold,.79),chest,0,137.68,frontAt(137.68)+1.78,3.3,3.25,1.61,I,'shirt')
  }else{
   panel('Tie blade',gold,[[base+1.15,-.2,.2],[base+6,-2.55,2.55],[136.15,-1.02,1.02]],.76)
   panel('Tie knot',tint(gold,.8),[[135.75,-1.15,1.15],[139.38,-2.6,2.6],[140.15,-1.95,1.95]],1.29)
  }
 }else{
  panel('Shirt placket',tint(cloth,.76),[[base,-1.6,1.6],[142.5,-1.55,1.55]],.49)
  for(let y=138.4;y>base+1;y-=buttonUp?7.6:4.6)button(0,y,cream,1.01,.89)
 }
 for(let s of [-1,1]){
  const leaf=[[133.6,5.85,6.06],[138.65,1.15,9.57],[142.1,.16,8.96],[144.1,2.22,6.13]]
  const points=leaf.map(([y,a,b])=>[y,(s===1?a:-b)*p.neckSize,(s===1?b:-a)*p.neckSize])
  panel('Folded collar',suit?tint(color.lining,.91):color.collarDye,points,1.14)
 }
}

if(p.shirt===0||p.shirt===2){
 const xx=Math.min(W*.39,8.8)
 const chestY=trunk(.81)
 const pocket=(name,color,y0,y1,w0,w1,offset)=>{
  const yy=[y0,...(chestY>y0&&chestY<y1?[chestY]:[]),y1]
  loft(name,color,chest,yy.map(y=>[y,mix(w0,w1,(y-y0)/(y1-y0)),.23,frontAt(y)+offset,xx,.08,[mid,chest,.76]]),I,'shirt')
 }
 pocket('Patch pocket',tint(cloth,.78),chestY-4.2,chestY+3.7,3.5,4.2,.17)
 pocket('Pocket welt',cream,chestY+2.6,chestY+3.75,4.16,4.23,.30)
 pocket('Pocket tab',gold,chestY-.2,chestY+2.6,1.05,1.05,.43)
}
if(p.shirt===1||p.shirt===2){
 let a=topfit[p.shirt===1?3:2],b=topfit[p.shirt===1?4:3]
 let r=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)+.16,mix(a[2],b[2],t)+.16,mix(a[3],b[3],t),0,mix(a[5],b[5],t),t<.5?a[6]:b[6]]
 loft('Shirt / wide stripe',cream,mid,[r(.08),r(.48)],I,'shirt',0)
 loft('Shirt / fine stripe',gold,mid,[r(.60),r(.82)],I,'shirt',0)
}
const tau=2*Math.PI,cos=Math.cos,sin=Math.sin
// Follow the torso sections, including spine weights, for swim and work layers.
function fittedRow(rows,y,pad){
 let i=1
 while(i<rows.length-1&&y>rows[i][0])i++
 const a=rows[i-1],b=rows[i],t=(y-a[0])/(b[0]-a[0])
 return [y,mix(a[1],b[1],t)+pad,mix(a[2],b[2],t)+pad,mix(a[3],b[3],t),0,mix(a[5],b[5],t),t<.5?a[6]:b[6]]
}
function wrapBand(name,dye,low,high,pad,rows=topfit){
 const ys=[low,...rows.map(r=>r[0]).filter(y=>y>low&&y<high),high]
 loft(name,dye,chest,ys.map(y=>fittedRow(rows,y,pad)),I,'shirt',0)
}
if(swim&&kit!==3){
 const base=kit===1?trunk(.59):belt+1
 wrapBand('Swim bodice',cloth,base,134,.65,trunkShape)
 wrapBand('Swim binding',gold,base,base+1.6,.82,trunkShape)
 wrapBand('Swim piping',gold,132.9,134.2,.81,trunkShape)
 for(const s of [-1,1]){
  const x=s*W*.46
  const strap=[[x,133,frontAt(133,trunkShape)+.6,1.28],[s*10,139,9.6*p.chest+.7,1.29],[s*10,142,5,1.3],[s*10,142,-5,1.3],[s*10,139,-9.6*p.chest-.7,1.3],[x,132,-11*p.chest-.4,1.3]]
  tube('Swim strap',cloth,strap,6,0,I,chest,'shirt')
 }
}
if(p.surface===6&&!swim){
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const x=side*(j%2?8:5),y=trunk(.23+j*.17)
  panel('Palm stem',gold,[[y-1,x-.27,x+.27],[y+6,x-.13,x+.13]],.69)
  for(const sign of [-1,1])for(let leaf=0;leaf<2;leaf++){
   const h=y+leaf*2.7+(sign===side?.68:0)
   panel('Palm leaf',leaf?gold:tint(gold,.81),[[h,x-.33,x+.33],[h+1.2,x+sign*1.5-1.1,x+sign*1.5+1.1],[h+3,x+sign*3.5-.17,x+sign*3.5+.17]],.72)
  }
 }
}
const reflective=kit===4||kit===6||kit===7
if(reflective||kit===12){
 const vest=kit===6||kit===12
 if(vest){
  wrapBand('Vest shell',gold,trunk(.21),trunk(.84),1.18)
  for(const s of [-1,1])panel('Vest shoulder',gold,[[trunk(.79),s*7-4,s*7+4],[138,s*8-3,s*8+3]],1.32)
 }
 for(const h of [.27,.54]){
  const y=trunk(h)
  wrapBand('Safety tape',vest?'#323743':gold,y,y+4,1.66)
  if(kit!==12)wrapBand('Reflector','#e1e4d8',y+1,y+3,1.85)
 }
 panel('Zip',dark,[[trunk(.21),-.7,.7],[trunk(.85),-.7,.7]],2.04)
 if(kit===6)for(const s of [-1,1])panel('Shoulder tape','#f5f5d9',[[trunk(.55),s*7-1.5,s*7+1.5],[137,s*8-1.5,s*8+1.5]],2.11)
 if(kit===4){
  for(const s of [-1,1]){
   const x=8*s
   panel('Turnout pocket',tint(cloth,.74),[[trunk(.07),x-4,x+4],[trunk(.24),x-4,x+4]],.7)
   panel('Turnout flap',tint(cloth,.58),[[trunk(.18),x-4,x+4],[trunk(.24),x-4,x+4]],1.1)
  }
  wrapBand('Storm collar',cloth,137,142.2,1.9)
 }
 if(kit===7){
  panel('Medical patch',cream,[[122,3,12],[131,3,12]],1.52)
  for(const [w,h] of [[3,8],[8,3]])panel('Medic symbol','#286aa4',[[126.5-h/2,7.5-w/2,7.5+w/2],[126.5+h/2,7.5-w/2,7.5+w/2]],1.76)
 }
}
if(kit===5||kit===11){
 for(const s of [-1,1]){
  const x=s*8
  panel('Uniform pocket',tint(cloth,.83),[[117,x-.2,x+.2],[119,x-4,x+4],[128,x-4,x+4]],.74)
  panel('Pocket flap',tint(cloth,.61),[[124,x-.2,x+.2],[126,x-4,x+4],[128.2,x-4,x+4]],1.02)
  button(x,126.5,gold,.8,1.32)
  box('Epaulette',tint(cloth,.56),chest,s*T*.68,139.45,1,10,2,6,I,'shirt')
 }
 panel('Name bar',gold,[[130,-12,-4],[131.7,-12,-4]],.9)
 if(kit===5)panel('Kala shield',gold,[[128,7.9,8.1],[131,5.4,10.6],[134,5.4,10.6]],1.05)
}
if(kit===9){
 panel('Chef jacket overlap',tint(cloth,.82),[[hemY+1,6,6.7],[130,6,6.7],[142,2,2.7]],.55)
 for(const side of [-1,1])for(let i=0;i<5;i++)button(side*4.7,trunk(.24+i*.14),gold,1.32,1.08)
 wrapBand('Chef waist tie',gold,hemY+3,hemY+6,.64)
}
if(kit===10){
 for(const s of [-1,1])panel('Apron strap',gold,[[126,s*7-1.25,s*7+1.25],[141,s*6-1.2,s*6+1.2]],1.68)
 panel('Apron bib',gold,[[hemY,-13,13],[trunk(.29),-11,11],[128,-8,8]],1.63)
 wrapBand('Apron ties',tint(gold,.78),trunk(.25),trunk(.25)+3,1.8)
}
if(kit===8||kit===15||kit===16){
 const lapel=kit===15
 panel('Inset',kit===16?dark:gold,[[lapel?115:130,-.3,.3],[141,-7,7]],.69)
 for(const s of [-1,1]){
  const x=s*9
  panel('Work pocket',tint(cloth,.82),[[trunk(.22),x-4,x+4],[trunk(.43),x-4,x+4]],.53)
  if(lapel)panel('Coat lapel',tint(cloth,.92),[[115,-.25,.25],[133,s*7-3,s*7+3],[141,s*6-2,s*6+2]],1.05)
 }
 if(kit!==8)panel('Centre seam',tint(cloth,.6),[[hemY+1,-.62,.62],[kit===16?136:115,-.62,.62]],.65)
 if(kit===15)bevelBox('Chestpiece','#7d8e94',chest,9,125,frontAt(125)+2.6,4.1,4.1,1.4,I,'shirt',.45)
 if(kit===15)tube('Stethoscope','#243448',[[-9,123,frontAt(123)+2,.7],[-10,136,frontAt(136)+2,.7],[-8,143,4,.7],[0,145,-9,.7],[8,143,4,.7],[10,136,frontAt(136)+2,.7],[9,126,frontAt(126)+2,.7]],6,0,I,chest,'shirt')
}
if(kit===14)for(const s of [-1,1])panel('Stole',gold,[[hemY+2,s*6-2,s*6+2],[132,s*7-2,s*7+2],[141,s*6-2,s*6+2]],1.32)
if(kit===13)for(const x of [-2.6,2.6])panel('Squad number',gold,[[117,x-1,x+1],[129,x-1,x+1]],1.31)

// Face guide. The horizontal guide through the eyes is 13.4 cm above the chin.
// Face-local coordinates in centimetres. Deform the jaw, temples and attached
// features together, and blend back to the original crown above the hairline.
const shape=p.headShape||0
// Widths at chin, jaw, cheek and temple, then chin drop and jaw corner cut.
const profiles=[
 [1,1,1,1,0,.36],[1.06,1.03,1.13,1.045,-1.47,.44],
 [1.29,1.09,1.04,1.04,.27,.24],[.93,.89,.93,.98,1.98,.43],
 [.64,.78,1,1.085,.84,.41],[.87,.89,1.105,.95,1.07,.34]
]
const [chinScale,jawScale,cheekScale,templeScale,chinDrop,corner]=profiles[shape]
const blendAt=(y,a,b)=>Math.max(0,Math.min(1,(y-a)/(b-a)))
function face([x,y,z]){
 const edge=blendAt(Math.abs(x),3,9)
 x*=1+edge*(young*.076-old*.054)*Math.max(0,1-Math.abs(y-157)/7)
 y-=old*.83*edge*Math.max(0,1-Math.abs(y-153)/6)
 if(shape){
  const sx=y<150.6?mix(chinScale,jawScale,blendAt(y,148,150.6)):
   y<156.5?mix(jawScale,cheekScale,blendAt(y,150.6,156.5)):
   y<165.7?mix(cheekScale,templeScale,blendAt(y,156.5,165.7)):
   mix(templeScale,1,blendAt(y,165.7,174))
  // Keep the middle of the face stable while widening the silhouette.
  x*=1+(sx-1)*blendAt(Math.abs(x),3.2,8.15)
  y-=chinDrop*(1-blendAt(y,148,158))
 }
 return [x*p.head,top+(y-top)*p.skull,z*p.head]
}
const chin=p.jaw*(1-.14*young+.045*old)*(1-.10*F),beard=groom.beard===1
loft('Face / jaw to crown',skin,head,[[148,8.7*chin,7.8,1.9,0,shape===2?.19:.29],[150.6,11.8*chin,10.1,.95,0,corner],
 [156.5,12.3-F*.5,11.1,.45,0,shape===1?.46:shape===2?.31:.39],[165.7,12.55,11.48,0,0,shape===1?.43:.36],[170.5,12.15,10.74,-.3,0,.4],
 [174,9.4,8,-.4,0,.44],[175,5.7,5,-.3,0,.4]],face)
const facialStart=parts.length
if(beard){
 loft('Chin / beard',facial,head,[[146.4,8.5*chin,8.3,2,0,.28],[148.7,12*chin,10.9,1.75,0,.29],[151.6,Math.max(12.2*chin,12.35),11.6,.76,0,.3],[154.2,Math.max(12.3*chin,12.5),11.5,.42,0,.4]],face)
}
// Sweep small polygon rings along each lock. Transport the previous ring's axes
// down the strand so bends, coils and drooping ends stay connected in profile.
function tube(name,dye,path,sides=6,twist=0,transform=face,bone=head,layer='body'){
 const out=makePart(name,dye,bone,layer),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
 const unit=v=>{const len=Math.hypot(...v)||1;return v.map(x=>x/len)}
 let axis,prev
 for(let i=0;i<path.length;i++){
  const r=path[i],from=path[Math.max(0,i-1)],to=path[Math.min(i+1,path.length-1)]
  const t=unit([0,1,2].map(k=>to[k]-from[k]))
  if(!axis||Math.abs(axis.reduce((v,x,k)=>v+x*t[k],0))>.97)axis=Math.abs(t[2])<.8?[0,0,1]:[1,0,0]
  const v=unit(cross(t,axis));axis=unit(cross(v,t))
  const next=[]
  for(let j=0;j<sides;j++){
   const a=j*tau/sides+i*twist
   next.push(out.point(transform(axis.map((x,k)=>r[k]+r[3]*cos(a)*x+(r[4]??r[3])*sin(a)*v[k])),r[5]||bone))
  }
  if(prev)for(let j=0;j<sides;j++){
   const k=(j+1)%sides
   out.tri(prev[j],prev[k],next[k]);out.tri(next[k],next[j],prev[j])
  }
  for(let j=1;j<sides-1;j++){
   if(i===0)out.tri(next[0],next[j+1],next[j])
   if(i===path.length-1)out.tri(next[0],next[j],next[j+1])
  }
  prev=next
 }
}
function blendDye(a,b,t){
 return '#'+[1,3,5].map(k=>Math.round(mix(parseInt(a.slice(k,k+2),16),parseInt(b.slice(k,k+2),16),t)).toString(16).padStart(2,'0')).join('')
}
const beardID=groom.beard,whiskers=groom.stache
if(beardID===3||beardID===4){
 const patch=beardID===3
 loft(patch?'Chin patch':'Goatee',facial,head,patch?
  [[148.4,1.22,1.1,9.02],[150.9,2.33,1.22,10.34],[152.59,1.84,.89,10.94]]:
  [[143.65,2.76,2.42,8.63],[146.32,5.18,3.82,8.04],[149.59,5.64,2.42,10.15],[152.47,4.34,1.56,10.36]],face)
 if(!patch)for(let s of [-1,1])tube('Goatee / edge',facial,[[s*3.73,150.52,11.52,1.36],[s*4.67,153.25,11.54,.92],[s*4.9,155.47,11.72,.46]],5)
}
if(beardID===2||beardID>=5){
 // Each cheek runs from beneath the lip, over the jaw corner and up to the ear.
 const stubble=beardID===2,strap=beardID===5,heavy=beardID>=7,pointed=beardID===8
 const dye=stubble?blendDye(skin,facial,.56):facial
 const jawWidth=11.8*chin,drop=stubble?.32:strap?.87:heavy?pointed?10.7:7.1:2.5
 const depth=stubble?.24:strap?.56:heavy?2.86:1.22
 for(const s of [-1,1]){
  const cheek=makePart('Facial hair / '+beardNames[beardID],dye,head)
  const w=12.3-F*.5
  const contour=[
   [[0,strap?149.65:152.43,strap?10.75:11.57],[5.31*chin,strap?149.96:152.74,strap?10.7:11.58],
    [7.1*chin,strap?150.71:154.68,strap?11.3:11.76],[Math.max(jawWidth,w)+.18,strap?153.78:157.32,7.58],
    [12.87,160.67,5.26],[12.76,162.42,2.14]],
   [[0,149.58,10.92+depth],[6*chin,149.67,10.98+depth],[7.66*chin,150.58,11.11+depth],
    [Math.max(jawWidth,w-.66)+depth*.55,151.58,7.57+depth*.47],[w+.1+depth*.58,154.38,3.97],[w+.43,157.22,1.28]],
   [[0,148-drop,10.1+depth],[5.7*chin,148-drop*(pointed?.69:.97),10.08+depth],[7.92*chin,148.6-drop*(pointed?.42:.87),9.26+depth],
    [jawWidth+depth*.43,149.26-drop*.37,6.53],[w+depth*.47,151.38-drop*.17,2.99],[w+.09,155.12,1.05]],
   [[0,148.18-drop,5.1],[4.26*chin,148.2-drop*(pointed?.65:.98),4.76],[6.9*chin,148.65-drop*(pointed?.43:.83),3.3],
    [jawWidth*.94,149.42-drop*.37,1.68],[w*.96,151-drop*.14,-2.3],[w*.95,155.52,-1.83]],
   [[0,150,4],[4.4*chin,150,4],[6.17*chin,150.28,3.2],[jawWidth*.82,151.17,1.74],[w*.86,153,1.24],[w*.84,155.8,.02]]
  ]
  const rows=contour.map(row=>row.map(([x,y,z])=>cheek.point(face([s*x,y,z]))))
  const tri=(a,b,c)=>s<0?cheek.tri(a,b,c):cheek.tri(a,c,b)
  for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
   const a=rows[i-1],b=rows[i]
   tri(a[j-1],a[j],b[j]);tri(b[j],b[j-1],a[j-1])
  }
  // Turn the open edges into the skin.
  const outline=[...contour[0],...contour.slice(1).map(r=>r[5])]
  const border=[...rows[0],...rows.slice(1).map(r=>r[5])]
  let prev
  outline.forEach(([x,y,z],j)=>{
   const v=cheek.point(face([s*x*.82,y-.26,z*.81]))
   if(j){tri(border[j],border[j-1],prev);tri(prev,v,border[j])}
   prev=v
  })
 }
}
if(whiskers)for(let s of [-1,1]){
 const thin=whiskers===1,curled=whiskers===4
 let points=[[0,156.09,11.77,thin?.38:.56],[1.74,156.12,11.87,thin?.43:.98],[3.77,155.97,11.88,thin?.4:1.06]]
 if(whiskers===3)points.push([5.28,155.25,11.75,1.02],[5.5,152.82,11.62,.94],[5.37*chin,150.35,11.22,.61])
 else if(curled)points.push([5.85,155.28,11.98,.87],[7.43,155.66,12.02,.66],[8.18,157.1,11.96,.39],[7.59,157.93,11.96,.13])
 else points.push([5.53,155.52,11.63,thin?.31:.74],[6.59,thin?155.15:154.88,11.41,.17])
 tube('Moustache / '+stacheNames[whiskers],facial,points.map(([x,y,z,r])=>[s*x,y,z,r]),6)
}

if(customGrooming(p)){
 for(let i=facialStart;i<parts.length;i++)parts[i].layer='facialHair'
}
// Closed, faceted bands for lids, irises, brows and lips. Each cross section
// carries its own width and relief so these remain 3D in profile and in GLB.
function relief(name,colour,columns,depth=.34){
 const part=makePart(name,colour,head)
 if(columns[0][0]>columns[columns.length-1][0])columns.reverse()
 let prev
 for(let i=0;i<columns.length;i++){
  const [x,lo,hi,z]=columns[i]
  const q=[[lo,z],[hi,z],[hi,z-depth],[lo,z-depth]].map(([y,d])=>part.point(face([x,y,d])))
  if(prev)for(let j=0;j<4;j++){
   const k=(j+1)%4
   part.tri(prev[j],q[j],q[k]);part.tri(prev[j],q[k],prev[k])
  }
  if(!i){part.tri(q[0],q[1],q[2]);part.tri(q[0],q[2],q[3])}
  if(i===columns.length-1){part.tri(q[0],q[2],q[1]);part.tri(q[0],q[3],q[2])}
  prev=q
 }
}
// Keep the frames rigid at the eye line and anchor the ears to the cheek.
function eyewear([x,y,z]){
 if(!shape)return face([x,y,z])
 const width=face([12.5,161,0])[0]/12.5
 return [x*width,top+(y-top)*p.skull,z*p.head]
}
const iris=p.irisDye||irisTones[0][1],eyeSize=p.eyeSize??1,browWeight=p.browWeight??1
// From the nose bridge to the temple, sample each lower and upper eyelid.
const eyeCuts=[
 null,
 [3.13,[-.34,-.96,-1.22,-1.25,-1.03,-.48,.32],[-.15,.82,1.27,1.43,1.36,1.04,.47]],
 [2.72,[-.27,-1.32,-1.81,-1.93,-1.8,-1.17,-.05],[.29,1.41,1.85,1.96,1.83,1.28,.34]],
 [3.13,[-.31,-.75,-.91,-.96,-.84,-.62,-.32],[.1,.64,.78,.83,.76,.62,.08]],
 [3.08,[-.72,-1.04,-1.21,-1.04,-.76,.03,1.08],[-.52,.41,.91,1.28,1.52,1.54,1.31]],
 [3.09,[.17,-.68,-1.09,-1.29,-1.33,-1.22,-.96],[.47,1.22,1.53,1.62,1.38,.73,-.59]]
]
function modelEye(s,tag,eye){
 const x0=s*eye,k=p.eyeStyle||0
 if(!k){
  const slant=([x,y,z])=>face([x0+(x-x0)*eyeSize,161.2+(y-161.2)*eyeSize+s*(x-x0)*.084,z])
  bevelBox('Eye '+tag,'#ffefcf',head,x0,161.2,11.47,5.56,2.94,.63,slant)
  box('Upper lid '+tag,dark,head,x0,162.53,11.77,5.65,.46,.4,slant)
  bevelBox('Iris '+tag,iris,head,s*(eye-.45),161.36,11.87,2.45,2.63,.43,slant)
  box('Pupil '+tag,'#18131a',head,s*(eye-.45),161.42,12.14,1.44,1.98,.27,slant)
  box('Catchlight '+tag,'#fff9ec',head,s*(eye-.45)-.43,161.95,12.33,.66,.68,.17,slant)
  return
 }
 const [width,bottom,upper]=eyeCuts[k]
 const X=t=>s*(eye+width*eyeSize*t),Y=v=>161.12+eyeSize*v
 const depth=t=>11.93-.23*t*t-.46*Math.max(0,Math.abs(X(t))-7.56)
 const contour=(edge,t)=>{
  const n=3*(t+1),i=Math.max(0,Math.min(5,Math.floor(n)))
  return mix(edge[i],edge[i+1],n-i)
 }
 const xs=bottom.map((_,i)=>i/3-1)
 relief('Eye '+tag,'#ffefda',xs.map((t,i)=>[X(t),Y(bottom[i]),Y(upper[i]),depth(t)]),.65)
 // Clip the iris and pupil to the eyelid outline, including narrow eyes.
 const radius=k===2?1.61:k===3?1.26:1.36
 for(const [name,c,r,d] of [['Iris',iris,radius,.115],['Pupil','#19131b',radius*.6,.201]]){
  const cols=[-.997,-.79,-.45,0,.45,.79,.997].map(f=>{
   const t=(f*r-.21)/width,a=Math.sqrt(1-f*f)*r
   const low=Math.max(contour(bottom,t),.045-a),high=Math.min(contour(upper,t),.045+a)
   return [X(t),Y(low),Y(Math.max(low+.02,high)),depth(t)+d]
  })
  relief(name+' '+tag,c,cols,.13)
 }
 const highlight=(-.21-s*.4)/width
 bevelBox('Catchlight '+tag,'#fff9ee',head,X(highlight),Y(k===3?.31:.49),depth(highlight)+.29,.51*eyeSize,.52*eyeSize,.16,face)
 relief('Upper lid '+tag,dark,xs.map((t,i)=>[X(t),Y(upper[i])-.06,Y(upper[i])+.16+(1+t)*.14,depth(t)+.25]),.48)
 relief('Lower lid '+tag,tint(skin,.58),xs.map((t,i)=>[X(t),Y(bottom[i])-.15,Y(bottom[i])+.05,depth(t)+.15]),.33)
 if(k===3)relief('Lid fold '+tag,tint(skin,.73),xs.slice(1,-1).map((t,i)=>[X(t),Y(upper[i+1]+.73),Y(upper[i+1]+.98),depth(t)-.12]))
}
const browCuts=[
 null,
 [[-3.4,-.28,1.66],[-2.79,-.12,1.87],[.3,.22,1.96],[1.94,.33,1.67],[3.65,-.16,.78]],
 [[-3.18,-.55,.36],[-1.68,.14,.73],[.51,.93,.81],[1.44,1.06,.67],[3.56,-.21,.18]],
 [[-3.48,-.36,.68],[-2.21,.29,1.12],[-.61,.7,1.29],[1,.61,1.14],[2.39,.24,.89],[3.61,-.43,.37]],
 [[-3.24,-.61,1.11],[-2.42,-.36,1.37],[1.28,1.07,1.37],[1.88,1.12,1.14],[3.71,-.33,.31]],
 [[-3.54,-.32,1.24],[-1.73,.04,1.56],[.87,.48,1.29],[1.26,.48,1.21],[1.93,.41,1.08],[2.61,.24,.88],[3.74,-.24,.26]]
]
function modelBrow(s,tag,eye){
 const k=p.browStyle||0
 if(!k){
  const brow=([x,y,z])=>face([x,164.3+(y-164.3)*browWeight+s*(x-s*eye)*(p.brow+.025*F),z-.20*Math.max(0,Math.abs(x)-7)])
  box('Brow '+tag,hair,head,s*eye,164.3,11.64,6.98,1.5-F*.42,1.28,brow)
  return
 }
 const cols=browCuts[k].map(([x,offset,width])=>{
  const level=164.48+offset+x*(p.brow-.1),h=width*browWeight*.5
  const lower=Math.max(163.02,level-h)
  return [s*(eye+x),lower,Math.max(lower+.17,Math.min(166.23,level+h)),12.04-.52*Math.max(0,eye+x-7.27)]
 })
 if(k===5&&s===1){
  relief('Brow '+tag,hair,cols.slice(0,4),.73)
  relief('Brow slit '+tag,hair,cols.slice(4),.73)
 }else relief('Brow '+tag,hair,cols,.73)
}
for(let s of [-1,1]){
 const tag=s===1?'L':'R',eye=5.22*p.eyes
 const earOffset=face([s*12.82,158.4,0])[0]-s*12.82*p.head
 const ear=([x,y,z])=>shape?[x*p.head+earOffset,top+(y-top)*p.skull,z*p.head]:face([x,y,z])
 bevelBox('Ear '+tag,tint(skin,.95),head,s*12.82,158.4,-.3,4.5,6.15,4.0,ear)
 bevelBox('Inner ear '+tag,tint(skin,.64),head,s*13.4,158.5,1.6,2.4,3.6,.75,ear)
 if(p.extra===2&&p.earrings===undefined){
  const hoop=makePart('Brass hoop '+tag,metal,head)
  for(let j=0;j<10;j++){
   const idx=(t,r,z)=>hoop.point(ear([s*13.5+r*Math.cos(t*Math.PI/5),152.5+1.42*r*Math.sin(t*Math.PI/5),z]))
   let a=idx(j,2.2,2),b=idx(j+1,2.2,2),c=idx(j+1,1.45,2),d=idx(j,1.45,2)
   hoop.tri(a,b,c);hoop.tri(a,c,d)
  }
 }
 modelEye(s,tag,eye)
 modelBrow(s,tag,eye)
 if(p.extra===1&&p.glasses===undefined){
  for(let a of [-1,1]){
   box('Glasses rail '+tag+a,sole,head,s*5.54,161+a*2.8,12.85,8.65,.66,.77,eyewear)
   box('Glasses rim '+tag+a,sole,head,s*5.54+a*4.08,161,12.85,.64,5.61,.77,eyewear)
  }
  box('Glasses hinge '+tag,sole,head,s*11.3,162.25,12.74,3.5,.68,.65,eyewear)
  box('Glasses temple '+tag,sole,head,s*12.8,162.25,6.1,.7,.69,13.7,eyewear)
 }
}
if(p.extra===1&&p.glasses===undefined)box('Glasses bridge',sole,head,0,161.4,12.9,2.3,.66,.7,eyewear)
const noseDepth=p.noseDepth??1,noseStyle=p.noseStyle||0
function projectNose(z){return noseDepth===1?z:11.41+(z-11.41)*noseDepth}
const nosePoint=([x,y,z])=>face([x,y,projectNose(z)])
if(!noseStyle){
 loft('Nose',tint(skin,1.04),head,[[157.01,1.97*p.nose,1.12,11.8],[158.13,2.38*p.nose,1.72,12.05],[161.8,.99,1.1,11.01]],nosePoint)
 for(let s of [-1,1])box('Nostril '+s,tint(skin,.48),head,s*1.44*p.nose,157.49,13.12,1.06*p.nose,.44,.42,nosePoint)
}else{
 // Rings describe the tip, bridge and root in profile. The two wings have
 // their own silhouette, so width and projection can be adjusted separately.
 const noses=[
  null,
  [[[156.83,1.58,12.59],[157.86,2.2,13.57],[158.88,1.85,13.27],[161.96,1.23,11.8]],2.15,1.31,157.79,13.07],
  [[[157.26,.83,12.45],[157.97,1.51,13.93],[159.02,1.37,13.69],[160.62,.69,11.73]],1.33,.86,157.94,12.88],
  [[[156.59,1.08,13.24],[157.46,1.42,14.98],[159.46,1.09,13.85],[162.87,.84,11.72]],1.44,.93,157.36,13.42],
  [[[156.43,.72,13.67],[157.4,1.38,15.25],[159.45,1.18,14.94],[160.89,1.06,13.98],[163.04,.82,11.78]],1.54,1.02,157.31,13.49],
  [[[157.11,1.28,12.52],[158.06,1.57,14.21],[158.94,1.48,14.61],[159.67,1.09,13.11],[162.27,.8,11.78]],1.6,.99,157.89,13.29]
 ]
 const [profile,spread,radius,level,reach]=noses[noseStyle]
 loft('Nose',tint(skin,1.065),head,profile.map(([y,w,z])=>[y,w*p.nose,(z-10.77)*.5,(z+10.77)*.5,0,.44]),nosePoint)
 for(let s of [-1,1]){
  const wingX=spread*p.nose*s
  loft('Nose / wing '+s,tint(skin,.97),head,[[level-.73,radius*.72*p.nose,.77,reach-1.13,wingX],
    [level,radius*p.nose,1.18,reach-1.15,wingX],[level+.84,radius*.74*p.nose,.92,reach-1.31,wingX]],nosePoint)
  bevelBox('Nostril '+s,tint(skin,.45),head,wingX*.91,level-.41,reach-.11,radius*p.nose*1.16,noseStyle===5?.58:.41,.3,nosePoint)
 }
}
const lipZ=beard?12.29:11.53
const lipWidth=p.lipWidth??1,lipVolume=p.lipVolume??1
const smile=([x,y,z])=>face([x*lipWidth,154.5+(y-154.5)*lipVolume+p.smile*x*x+.026*x,z])
if(!p.lipStyle){
 bevelBox('Lower lip',tint(skin,1.13),head,0,153.95,lipZ,5.02,1.08,.8,smile)
 for(let s of [-1,1])box('Mouth '+s,'#401e1a',head,s*1.94,154.5,lipZ+.43,3.99,.59,.5,smile)
}else{
 // Half profiles from the centre seam to the mouth corner.
 const [span,upper,lower,peak]=[
  null,
  [4.36,[.92,1.19,1.02,.62,.09],[1.41,1.37,1.16,.69,.12],.82],
  [4.11,[.32,.49,.42,.31,.08],[.53,.52,.46,.31,.08],.44],
  [3.84,[.47,1.27,.97,.48,.08],[1.09,1.04,.72,.42,.08],.69],
  [5.08,[.57,.72,.67,.44,.1],[.86,.83,.71,.42,.08],.56],
  [3.29,[.87,1.05,.85,.48,.09],[1.45,1.29,.91,.45,.09],.91]
 ][p.lipStyle]
 const burgundy=blendDye(skin,'#6c2130',.49)
 const rose=blendDye(tint(skin,1.19),'#cd705f',.36)
 const profile=Array.from({length:9},(_,i)=>{
  const k=Math.abs(i-4),t=(i-4)/4
  const y=154.27+p.smile*14.3*t*t+.083*t-(p.lipStyle===5?.33*t*t:0)
  return [t*span*lipWidth,y,lipZ+.28+peak*(1-.61*t*t),k]
 })
 relief('Upper lip',burgundy,profile.map(([x,y,z,k])=>[x,y-.04,y+upper[k]*lipVolume,z]),1.22)
 relief('Lower lip',rose,profile.map(([x,y,z,k])=>[x,y-lower[k]*lipVolume,y+.05,z+.052]),1.28)
 relief('Mouth seam',tint(burgundy,.51),profile.map(([x,y,z,k])=>[x,y-.126,y+.115,z+.11]),.24)
}
if(lines>0){
 const crease=(path,size=1)=>tube('Age / crease',tint(skin,1-.44*lines**.6),path.map(([x,y,z])=>[x,y,z,.17*size*Math.sqrt(lines)]),5)
 for(let s of [-1,1]){
  crease([[3.6*s,158.3,11.59],[5.2*s,157.9,11.61],[6.7*s,158.25,11.59]])
  if(lines>.18)crease([[2.7*s,156.7,11.6],[4.3*s,155,11.46],[5.3*s,152.1,11.21]],1.18)
  if(lines>.45)for(let k=0;k<2;k++)crease([[7*s,159.6,11.55],[7.65*s,159-k*.5,11.39],[8.6*s,158.8-k,10.66]],.76)
  if(lines>.65)crease([[3.7*s,151.7,11.19],[4.2*s,150.7,11.1],[4.1*s,149.7,10.58]])
 }
 for(let i=0;i<3*lines;i++){
  const y=165.3+i*1.08,z=11.53-Math.max(0,y-165.7)*.216
  crease([[-5+i,y-.22,z],[0,y,z],[5-i,y-.22,z]])
 }
}
const hairStart=parts.length
if(p.headwear>=4){
 const h=p.headwear
 const colour=({4:'#e4bd7a',6:'#ba3525',7:'#172233',8:'#fff9ed',9:'#ffbf32',11:'#282e3a',12:'#1c2536',14:'#292d40'})[h]||cloth
 const cap=(name,c,rows)=>loft(name,c,head,rows,face,'accessories')
 const trim=(y,w,d,c=gold)=>cap('Hat band',c,[[y,w,d],[y+1.3,w,d]])
 const wide=h===4||h===13,helmet=[6,9,11].includes(h)
 cap(hats[h],colour,[[166,13.5,12.4],[171,14.1,12.8],[175,12.8,11.4],[178,8,7]])
 if(wide){
  const r=h===4?22:17
  cap('Sun brim',colour,[[164.6,r,r*.94],[165.5,r+.2,r*.94],[169.2,14.5,13.3]])
  trim(169,14.5,13.35,h===4?tint(cloth,.72):gold)
 }else if(h===8){
  cap('Toque band',colour,[[166,13.8,13],[179,14,13]])
  for(let j=0;j<8;j++){
   const a=j*tau/8
   bevelBox('Toque pleat',j%2?colour:'#eee8dd',head,10*cos(a),181,9*sin(a),13,13,12,face,'accessories',.4)
  }
  trim(172,14.2,13.25,'#d7d5ce')
 }else if(h===12){
  box('Mortarboard',colour,head,0,178,0,36,2,33,face,'accessories',.025)
  tube('Tassel',gold,[[0,179.3,2,.37],[15,179.3,8,.37],[15,165,8,.49],[15,161,8,1]],6,0,face,head,'accessories')
 }else if(helmet){
  cap('Helmet shell',colour,[[165.8,15.3,14],[173,15.1,14],[178,11.8,10.5],[180,7,6]])
  if(h===11){
   cap('Visor','#374b5b',[[156,14.6,14.9],[165.9,15.4,15.3]])
   cap('Chin guard',colour,[[149.8,12,13.4,1],[155.9,15,15.4]])
   trim(163,15.65,15.52,'#7792a6')
  }else{
   cap('Helmet rim',colour,[[165.2,17,18],[166.9,17,18]])
   box('Helmet crest',tint(colour,1.15),head,0,178,0,4,6,22,face,'accessories')
   if(h===6){
    trim(168,15.4,14.3)
    bevelBox('Fire shield','#23252b',head,0,171,15,10,10,2,face,'accessories')
    box('Fire shield inset',gold,head,0,171,16.3,5,6,.5,face,'accessories')
   }
  }
 }else if(h===14){
  cap('Beret crown',colour,[[168,14,13],[173,16,14,0,-2],[177,12,11,0,-3]])
  bevelBox('Beret pin',metal,head,6,171,14,3,4,1,face,'accessories')
 }else if(h===5||h===7){
  box('Cap peak',h===7?dark:colour,head,0,166,13,25,1.6,14,face,'accessories',.38)
  if(h===7){
   cap('Service crown',colour,[[168,14.4,13.3],[175,16,14.4],[177,14,13]])
   trim(167,14.5,13.6)
   bevelBox('Service pin',gold,head,0,172,14.55,4,5,1,face,'accessories')
  }
 }else trim(167,14.1,13.1,tint(colour,.77))
}else if(p.headwear){
 // Cover hair without changing the saved hairstyle.
 const gele=p.headwear===3,tilt=p.headwear===1
 const hat=([x,y,z])=>face([x,y+(tilt?-.19:gele?.12:0)*x,z])
 const cap=gele?gold:cloth
 loft('Headwear',cap,head,[[166.3,13.1,12.1],[171,13.7,12.4],[177,gele?17:13,12,0,tilt?2:0],[gele?182:178,gele?16:11,10,0,tilt?5:0]],hat,'accessories')
 for(let i=0;i<(gele?6:3);i++){
  const y=167+i*(gele?2.64:3.4),w=gele?14+i*1.43:14,d=12.7+i*(gele?.67:0)
  loft(gele?'Gele fold':'Cap braid',gele?tint(cap,i%2?.83:1):gold,head,[[y,w,d],[y+(gele?3.8:1.12),w+.55,d+.42]],hat,'accessories',gele?3:0)
 }
 if(tilt)loft('Fila fold',cap,head,[[174,11,10,0,5],[177,12,11,0,5],[180,8,7,0,7]],hat,'accessories')
}else if(p.hair<5){
 const fade=tint(hair,1.55)
 loft('Hair / hairline',fade,head,[[166.2,12.98,11.87,-.11,0,.38],[170.5,12.4,11.35,-.4],[174.35,10.1,9.14,-.5],[175.7,6.2,5.7,-1]],face)
 bevelBox('Hair / nape',fade,head,0,163,-8.4,22,14.8,7.56,face)
 for(let s of [-1,1])box('Hair / temple '+s,fade,head,s*12.12,164.5,-.6,1.55,5.55,14,face)
 if(p.hair===0){
  loft('Hair / high fade',hair,head,[[167.9,12.9,11.9,-.38,0,.34],[175.1,13.68,12.3,-.34],[177,12.5,10.9,-.46]],face)
  for(let i=-2;i<=2;i++)bevelBox('Hair / flat top '+i,tint(hair,1+(i%2)*.09),head,i*5.59,173.2+Math.cos(i)*.78,6.7-Math.abs(i)*1.36,6.4,9.58,12.7,([x,y,z])=>face([x+i*.05*(y-170),y+x*.053,z]))
 }
 if(p.hair===1){
  for(let i=-2;i<=2;i++)for(let k=-1;k<=1;k++){
   const h=179.1-Math.abs(i)+Math.sin(7*i+2*k)*2
   loft('Hair / twist '+i+' '+k,hair,head,[[168,2.46,3.45],[174,3.59,4.87],[h+1,2.44,3.45]],([x,y,z])=>face([x+i*(5.29+.12*(y-171)),y,z+k*7.53+Math.cos(5*i)*.32*(y-169)]))
  }
 }
 if(p.hair===2){
  bevelBox('Hair / tie',metal,head,0,173,-10,15,4,13,face)
  loft('Hair / puff',hair,head,[[162.5,7,5,-17],[167,13.3,10,-17],[177.8,16.5,15.5,-17],[187,13.1,11,-17],[190.2,6,6,-17]],face)
  for(let a=0;a<7;a++)bevelBox('Hair / curl '+a,tint(hair,1+(a%3)*.09),head,11*Math.cos(.898*a),176.7+9.4*Math.sin(.898*a),-13.7,13.8,13.1,16.1,face)
 }
 if(p.hair===4){
  bevelBox('Hair / cap',hair,head,0,171.5,-1.3,27.2,11.8,24.5,face)
  for(let i=-4;i<=4;i++){
   let a=i*.34,h=141+3.76*Math.cos(i*3)
   loft('Hair / loc '+i,tint(hair,1+(i%2)*.15),head,[[h,1.85,2],[153,2.25,2.6],[167,2.85,3.15],[174,2.65,3.1]],([x,y,z])=>face([x+Math.sin(a)*(14.1+(166-y)*.18),y,z-Math.cos(a)*(13+(162-y)*.13)]))
  }
 }
}
if(p.hair>=6){
 const id=p.hair, style=faceNames[id]
 const strand=(dye,path,n=6,twist=0)=>tube('Hair / '+style,dye,path,n,twist)
 const shade=(x)=>tint(hair,x)
 const variation=i=>shade(1.13+.17*sin(4.3*i))
 const barber=[6,7,8,9,10,12,24,25].includes(id)
 const under=id===19?blendDye(hair,skin,.30):barber?blendDye(hair,skin,.35):shade(.86)
 // A squared temple line, short sideburns and a lowered nape.
 loft('Hair / fitted cap',under,head,[[166.4,12.91,11.98,-.01,0,.35],
  [169.8,12.8,11.67,-.28,0,.36],[173.63,10.85,10.09,-.55,0,.39],[175.8,7.6,7.13,-.61,0,.36],[176,4.7,4,-.56]],([x,y,z])=>{
   if(y===166.4){
    if(z< -10)y=155.74
    else if(z<0)y=160.8
    else if(z<10)y=163.52
   }
   return face([x,y,z])
  },'hair',2)
 for(const s of [-1,1]){
  loft('Hair / sideburn',under,head,[[159.42,.56,1.03,3.74,12.1*s],[164.64,.72,3.14,4.53,12.25*s],[167.01,.74,3.84,3.73,12.11*s]],face)
  if([6,7,9,12].includes(id))for(let i=0;i<(id===7?1:2);i++){
   const z=5.6-i*3
   strand(tint(skin,1.06),[[s*12.96,164.72,z,.22],[s*13.03,165.77,z-3.4,.32],[s*12.89,166.16,z-6.21,.095]],4)
  }
 }
 // Faceted coils with a closed silhouette. Staggered rings hide the seams.
 function coil(x,y,z,w,h,d,i){
  const group=makePart('Hair / coils',variation(i),head)
  const apex=group.point(face([x,y+h,z])),base=group.point(face([x,y-h,z]))
  let a=[],b=[]
  for(let j=0;j<5;j++){
   const u=j*tau/5+i*.78,v=u+.47
   a.push(group.point(face([x+w*cos(u),y-.38*h,z+d*sin(u)])))
   b.push(group.point(face([x+w*.93*cos(v),y+.48*h,z+d*.93*sin(v)])))
  }
  for(let j=0;j<5;j++){
   const k=(j+1)%5
   group.tri(base,a[j],a[k]);group.tri(a[j],b[j],b[k]);group.tri(b[k],a[k],a[j]);group.tri(b[j],apex,b[k])
  }
 }
 function puff(x,y,z,w,h,d,r,count,seed=0){
  loft('Hair / puff core',shade(.92),head,[[-1,.24],[-.74,.76],[-.28,1],[.31,.99],[.77,.76],[1,.27]].map(([dy,f])=>[y+dy*h,w*f,d*f,z,x,.42]),face)
  for(let i=0;i<count;i++){
   const n=1-2*(i+.5)/count,a=i*2.39996+seed,f=Math.sqrt(1-n*n)
   const q=r*(1+.15*cos(47*i+seed))
   coil(x+.94*w*f*cos(a),y+.94*h*n,z+.94*d*f*sin(a),q,q*1.05,q,i+seed)
  }
 }
 // Interleave two ridges along each braid. Use the same path for the root and tip.
 function braid(path,r,seed,step=2.18){
  const samples=[]
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],n=Math.max(1,Math.round(Math.hypot(...b.map((v,k)=>v-a[k]))/step))
   for(let k=0;k<n;k++)samples.push(a.map((v,l)=>mix(v,b[l],k/n)))
  }
  samples.push(path[path.length-1])
  const count=samples.length
  strand(shade(1.26+.25*sin(seed*7.7)),samples.map((v,i)=>{
   const f=i===count-1?.34:i===count-2?.82:i%2?.91:1.08
   const side=i%2?.14:-.14
   return [v[0]+r*side,v[1],v[2],r*f,r*(2.04-f)*(i===count-1?.24:1)]
  }),5,.61)
 }
 function bundle(x,y,z,rx,rz){
  loft('Hair / tie',metal,head,[[y-1.56,rx,rz,z,x],[y,rx*1.06,rz*1.06,z,x],[y+1.52,rx,rz,z,x]],face)
 }
 function sweepUp(){
  for(let j=-4;j<=4;j++){
   const a=j*.365,u=sin(a),v=cos(a),x=12.2*u
   strand(variation(j),[[x,166.76-4.66*(1-v),11.5*v,1.05],[x*1.03,170.38-3.94*(1-v),10.51*v,1.64],
    [x*.86,173.28-2.51*(1-v),8.3*v,1.84],[x*.62,175.16-1.14*(1-v),5.29*v,1.69],[x*.35,176.72,-3.6,1.36]],6)
  }
  for(let j=-3;j<=3;j++){
   const a=j*.396,u=sin(a),v=cos(a)
   strand(variation(j+1),[[11.4*u,159,-11.19*v,1.16],[12.17*u,166.46,-11.48*v,1.6],
    [10.27*u,172.67,-10.34*v,1.83],[6.65*u,175.24,-7.8*v,1.69],[3.2*u,177,-4.34,1.14]])
  }
 }
 if(id===6||id===7||id===8){
  const high=id===7
  loft('Hair / lineup',hair,head,high?
   [[166.83,13.27,12.12,-.15,0,.31],[177.89,13.86,12.19,-.93,0,.32],[180.1,12.37,11.1,-.96,0,.31]]:
   [[167.01,12.95,12.04,-.05],[171.21,12.63,11.91,-.4],[175.35,10.41,9.73,-.52],[177.11,6.61,6.4,-.65]],face)
  if(high)strand(blendDye(skin,hair,.12),[[7,166.86,12.16,.25],[7.87,171.2,12.13,.29],[8.5,179.87,10.99,.29],[8.73,180.15,4.97,.21]],5)
  if(id===8)puff(0,174.6,-.18,12.76,7.22,11.55,2.96,64)
 }
  if(id===24||id===25){
  const swept=id===24
  puff(0,172,-.7,12.05,5.7,11.05,2.36,25)
  for(let i=0;i<37;i++){
   const a=i*2.4,f=Math.sqrt((i+.5)/37),x=11.78*cos(a)*f,z=11.43*sin(a)*f
   const y=176-6.21*f*f,k=sin(i*4.1),lift=(swept?5.5:4.7)+1.4*k
   const dx=swept?6.45+x*.086:x*.39,dz=z*.38
   const path=[[x*.8,y-2,z*.8,1.94],[x,y+1.65,z,2.02],
    [x+dx*.46+k,y+lift,z+dz*.55,1.73],[x+dx,y+lift*.78,z+dz,1.45],
    [x+dx*1.15-.5*k,y+lift*.32-2.4*f,z+dz+.75,1.06]]
   if(swept)strand(variation(i),path,6,.18)
   else{
    const u=x*1.17,v=z*1.18
    coil(u,y+1,v,2.67,2.7,2.68,i)
    strand(variation(i),[[x,y-2,z,1.94],[u,y+1.95,v,2],[u+1.64*k,y+lift,v+1.86,1.56],
     [u+3*k,y+lift+.39,v+2.1,1.13],[u+3.57*k,y+lift-.8,v+1.32,.68]],6,.13)
   }
  }
  for(const x of (swept?[-7,4,7]:[-8,-3,4,8])){
   const end=x+(swept?4:1)*sin(x)
   strand(shade(1.19),[[x-2,173,8,1.88],[x,174.6,11,1.76],[end,171.5,13.1,1.52],[end+.8,(swept?168:168.5)+1.27*cos(x),13.7,1.09]])
  }
 }
 if(id===9){
  for(let i=0;i<10;i++){
   const a=i*.334,z=11.52*cos(a),y=169.81+8.76*sin(a)-Math.max(0,i-7)*3.94
   const w=6.57+2.32*sin(a)
   coil(0,y,z,w,6,5.15,i)
   for(let j=-2;j<=2;j++){
    const h=4.5+2.14*sin(2.54*i-j)
    strand(variation(i+j),[[j*2.29,y,z,2.36],[j*w*.53,y+2.59,z+1.09,2.24],[j*w*.63,y+h+1.22,z+3.5*cos(a),.42]],5)
   }
  }
 }
 if(id===10||id===11){
  const swept=id===11
  puff(0,172,-1,12.39,6.32,11.68,2.45,30)
  for(let i=0;i<34;i++){
   const a=i*2.4,f=Math.sqrt((i+.8)/34),x=12.26*cos(a)*f,z=11.84*sin(a)*f
   const y=176.14-6.93*f*f,dx=cos(a)*6.5*f,dz=sin(a)*6.23*f,k=sin(i*4.15)
   const drop=swept?5.9+f*10:1.65+f*5
   const path=[[x*.8,y-2.05,z*.8,2.07],[x,y+3.5,z,2.2],[x+dx*.57+(swept?3:0),y+6.4+k*1.36,z+dz*.58,1.82]]
   if(swept){
    const front=z>3.7,side=x<0?-1:1
    let ex=front?Math.max(-13.72,Math.min(14.29,x+6.95)):side*(14.24+2.45*cos(i))
    const ez=front?14.12+2*k:z+dz
    path.push([mix(x+dx,ex,.63),y+4.61,ez,1.73],[ex,Math.max(front?163.42+2.65*k:152.28+4.08*k,y-drop+4*k),ez+1.31,.76])
   }else{
    path.push([x+dx,y+9.42-drop+k*2,z+dz,1.45],[x+dx*1.37+1.4*k,y+11.93-drop*1.43+2.35*k,z+dz*1.38,.67])
   }
   strand(variation(i),path,6,.14)
  }
 }
 if(id===12){
  for(let i=-2;i<=2;i++){
   const x=i*3.51
   strand(variation(i),[[x,167.82,10.5,2.17],[x,171.51,10.38,2.01],[x*.89,174.48,7.44,2.1],[x*.81,176,1.27,2.09],[x*.52,176.14,-6.72,1.93]])
  }
  for(const s of [-1,1])strand(variation(2),[[s*9.46,166.67,9.55,1.92],[s*10.6,170.72,6.9,1.95],[s*8.21,173.8,.46,2.12],[s*4.66,175.66,-6.38,2.25]])
  bundle(0,176.5,-7.5,6,6.6)
  for(let i=0;i<24;i++){
   const a=i*tau/24,u=cos(a),v=sin(a),h=7.57+3.67*sin(i*2.36)
   strand(variation(i),[[3*u,174,-6.3+3*v,1.34],[4.44*u,178,-7+4.46*v,1.62],
    [8.39*u,179+h*.64,-10.4+7*v,1.79],[13*u,175.64+h*.8,-17.8+10.4*v,1.42],
    [15.3*u,165.74+h*1.3,-24.2+12.4*v,.86]],5,.12)
  }
 }
 if(id===13||id===14){
  const curly=id===14
  puff(0,curly?170:171,-5.7,curly?18.76:20.73,curly?14.05:18.94,16.14,curly?5.35:4.26,curly?62:102)
  for(let i=-6;i<=6;i++){
   const a=i*.243
   coil(16.29*sin(a),160.45+11.9*cos(a),11.1*cos(a),4.44,5.96,4.03,i+10)
  }
  if(curly)for(let i=0;i<22;i++){
   const a=(i-10.5)*.151,x=17.4*sin(a),z=13.57*cos(a)+1.56
   const end=166.45+1.83*sin(3.87*i)-Math.pow(Math.abs(sin(a)),4)*14.2
   strand(variation(i),Array.from({length:9},(_,k)=>[x+1.68*sin(1.56*k+i),mix(178.1,end,k/8),z+1.29*cos(1.56*k+i),k===8?.54:1.71]),5,.24)
  }
 }
 if(id===15){
  for(const s of [-1,1]){
   bundle(s*10.2,174,-5,4.64,5)
   puff(s*12.85,179,-6.63,8.92,8.53,9.32,3.47,42,s)
  }
 }
 if(id===16){
  sweepUp();bundle(0,176.57,-4,7,6.5)
  puff(0,182,-6.6,11.93,8.42,10.26,3.85,41)
  for(let i=0;i<19;i++){
   let a=i*tau/19,x=13.31*cos(a),z=-7.4+13.5*sin(a)
   const h=z>0?17:29+5*sin(i*3.6)
   strand(variation(i),Array.from({length:12},(_,k)=>{
    const q=Math.min(1,.45+k/4)
    return [q*x+1.86*sin(k*1.78+i),186.4-h*k/11+sin(k*.8),-4+q*(z+4)+1.84*cos(k*1.78+i),k===11?.65:1.58]
   }),5)
  }
 }
 if(id===17){
  sweepUp();bundle(0,177,-4.43,7.39,6.4)
  loft('Hair / bun',hair,head,[[176.7,7.4,6.5,-5],[181.63,10.45,9.9,-5],[187.62,8.2,7.35,-5],[189,5.7,5,-5]],face)
  for(let j=0;j<5;j++){
   const path=[]
   for(let i=0;i<=16;i++){
    const a=i*tau/16,r=8.5+1.44*sin(j*.93)
    path.push([r*sin(a),178.72+j*2.56+1.04*sin(a+j*.58),-5+r*.92*cos(a),1.98])
   }
   strand(variation(j),path,6,.39)
  }
 }
 if(id===18){
  for(let i=0;i<11;i++){
   const a=i*tau/8+.29,w=i<8?11.65:5.51,x=cos(a)*w,z=sin(a)*w,y=i<8?169.54:174.77
   const dx=x*.24,dz=z*.24
   strand(variation(i),[[x,y-2.21,z,3.82],[x+dx*.7,y+2.52,z+dz*.7,4.04],[x+dx,y+5.04,z+dz,3.36],[x+dx*1.28,y+7.27,z+dz*1.28,2.04]],8,.36)
   strand(shade(.79),[[x+dx*.7,y+2.45,z+dz*.7,4.18],[x+dx*.78,y+3.34,z+dz*.78,3.96]],8)
  }
 }
 if(id===19||id===23){
  for(let i=-3;i<=3;i++){
   const t=i/3,x=t*11.09,h=t*t
   const outer=Math.abs(i)===3
   const path=[[x,167.41-2.25*h,outer?9.51:12.04],[x,171.08-2.43*h,outer?9.75:11.79],
    [x,175.04-3.55*h,outer?7.85:8.71],[x,176.56-(outer?3.13:1.03)*h,3.71],
    [x,176.63-(outer?3.44:1.35)*h,-4.14],[x,174.25-3.22*h,outer?-8.71:-9.7],
    [x,168.94,outer?-10.1:-12.31],[x*.93,163.68,outer?-10.57:-12.38],
    [x*.87,158.1,outer?-10.79:-12.18]]
   if(id===19)path.push([x*.79,153.58+2.36*h,-11.76])
   braid(path,id===19?1.56:1.39,i,2.14)
  }
  if(id===23){
   const path=[]
   for(let i=0;i<=29;i++){
    const t=i*tau/29-Math.PI
    path.push([13.05*sin(t),165.05+5.2*cos(t),12.25*cos(t)-.2])
   }
   braid(path,3.41,2,2.84)
   puff(0,159.71,-14.22,8.32,7.39,6.82,2.23,26)
  }
 }
 if(id===20||id===21){
  const side=id===21
  for(const s of [-1,1])for(let i=0;i<10;i++){
   const a=.85+i*.237,x=s*15.69*sin(a),z=15.71*cos(a)
   const h=133.5+4.24*sin(i*1.65+s)+i*.59+(side&&s<0?15:0)
   const part=side?-7.6:.15*s,xb=s*(12.68+.64*cos(i))
   const tip=z>0?Math.max(z*1.42,15.8-i*1.38):Math.min(z*1.4,-13.21+i*.19)
   const path=[[part,175.91-(i-4.63)**2*.27,9.88-2.06*i],[mix(part,xb,.54),175.62-(i-4.63)**2*.22,11.12-2.48*i],
    [x*.84,171.81-.48*i,z*.93],[x,164.11,z],[x*1.03,154.08,z*1.1],
    [x*1.1,146.55,mix(z,tip,.6)],[x*1.19,h,tip]]
   if(side&&s<0){
    path[3]=[x,164,z-4]
    path[4]=[x*1.05,158.55,z*1.15-4]
    path[5]=[x*1.12,151.62,z*1.26-4]
    path[6]=[x*1.19,146.14+2.27*sin(i),z*1.39-4]
   }
   braid(path,side&&s>0?1.94:1.57,i+3*s,2.71)
  }
 }
 if(id===22){
  sweepUp();bundle(0,177.6,-5.52,6.85,6.5)
  for(let i=0;i<15;i++){
   const a=i*tau/15,x=13.42*cos(a),z=sin(a)*6.69
   braid([[x*.23,175,-4+z*.25],[x*.39,180,-6.32+z*.55],[x*.63,181.79,-10.55+z],
    [x*.89,178,-15+z],[x,165.7,-18.8+z],[x*1.16,151.2,-21+z],[x*1.25,131+6.67*sin(i*2.16),-22+z]],1.69,i,2.73)
  }
  for(const s of [-1,1])braid([[s*10.42,168.61,9.14],[s*12.41,164.15,11.6],[s*13.2,154.08,11.96],[s*14.07,142.66,13.12],[s*13.37,132.23,15.17]],1.17,s,2.56)
 }
}

if(!p.headwear&&customGrooming(p)){
 for(let i=hairStart;i<parts.length;i++)parts[i].layer='hair'
}
// Hip block, trousers and articulated legs
const tailored=p.bottom!==undefined
const knee=belt*.527,ankle=9.5,U=8.82*p.thighs+(tailored?1.25:p.legFit),V=6.38*p.calves+(tailored?1.25:p.legFit)
const waistPad=tailored?p.waistEase:p.legFit
const hipX=Math.max(B*.535,U*.86),pantsW=Math.max(hipX+U*.95,B+waistPad),pantsD=Math.max(10*p.hips+waistPad,U*1.10)
if(!skirt){
if(drop){
 loft('Long tee underlay',color.lining,hip,[[belt+1-drop,pantsW,pantsD+.8],[belt+3,hemW-.5,hemD-.5,front*.8]],I,'trousers')
 loft('Dropped waistband',tint(pant,.48),hip,[[belt-3-drop,pantsW+2.4,pantsD+3.5],[belt+1-drop,pantsW+2.35,pantsD+3.4]],I,'trousers')
 box('Low buckle',gold,hip,0,belt-1-drop,pantsD+3.85,6,3.15,.91,I,'trousers')
 for(const sign of [-1,1])box('Denim keeper',pant,hip,sign*9,belt-1-drop,pantsD+3.72,1.3,4.35,.74,I,'trousers')
}
if(!swim||kit===3){
loft('Trousers / seat',pant,hip,[[belt-10-drop,pantsW*(drop?.96:.81),pantsD*.84,-.3],[belt-4-drop,pantsW,pantsD,-.55],[belt+(drop?1-drop:4),drop?pantsW:B+waistPad,drop?pantsD:10*p.hips+waistPad,-.3]],I,'trousers')
if(!drop)loft('Waistband',tailored?color.hemDye:tint(pant,.72),hip,[[belt+1,B+waistPad+.72,10*p.hips+waistPad+.79,-.31],[belt+4.32,B+waistPad+.36,10*p.hips+waistPad+.46,-.3]],I,'trousers')
}
}
// Wearable geometry is skinned to the same rest skeleton as the clothing.
// Rows on the chest share the garment's interpolated surface and bone assignments.
const accent='accessories',steel='#d8d5ce',rubber='#292933'
const cord=(name,dye,path,b=chest,transform=I,sides=6)=>tube(name,dye,path,sides,0,transform,b,accent)
const oval=(x,y,z,w,h,r,n=16)=>Array.from({length:n+1},(_,i)=>[x+w*cos(tau*i/n),y+h*sin(tau*i/n),z,r])
const disc=(name,dye,b,x,y,z,r,d,transform=I)=>cord(name,dye,[[x,y,z-d/2,r],[x,y,z+d/2,r]],b,transform,12)
const dot=(name,dye,b,x,y,z,r,transform=I)=>bevelBox(name,dye,b,x,y,z,2*r,2*r,2*r,transform,accent,.5)
const {audio,audioDye,glassesDye,earringsDye,necklace,necklaceDye,bag,bagDye,badge,badgeDye}=worn
const lens=p.glasses,earring=p.earrings
for(const side of [-1,1]){
 const x=5.62*side
 if(lens){
  if(lens===2)cord('Round frames',glassesDye,oval(x,161,13.43,4.16,3.8,.41),head,eyewear)
  else{
   const path=[[-3.6,3.04],[3.6,3.04],[4.36,2.18],[3.87,-2.01],[2.97,-2.83],[-2.97,-2.83],[-3.87,-2.01],[-4.36,2.18],[-3.6,3.04]]
   cord('Square frames',glassesDye,path.map(([i,j])=>[x+i,161+j,13.43,.46]),head,eyewear)
   if(lens===3){
    bevelBox('Tinted lenses','#253540',head,x,161,13.31,8.51,5.89,.57,eyewear,accent)
    cord('Lens reflection','#70828b',[[x-2.84,161.04,13.66,.19],[x-.85,163.12,13.66,.21]],head,eyewear)
   }
  }
  cord('Spectacle arms',glassesDye,[[9.48*side,162.35,13.4,.43],[12.65*side,162.35,12.84,.45],[13.26*side,162,3,.41],[13.32*side,160,-1,.36]],head,eyewear)
 }
 const earShift=face([side*12.82,158.4,0])[0]-side*12.82*p.head
 const ear=([x,y,z])=>[x*p.head+earShift,top+(y-top)*p.skull,z*p.head]
 if(earring){
  dot('Ear stud',earringsDye,head,side*13.47,156.25,1.91,.96,ear)
  if(earring===1)cord('Hoop',earringsDye,oval(side*13.52,153.2,1.88,1.98,2.87,.42),head,ear)
  if(earring===3){
   cord('Drop earring',earringsDye,[[side*13.47,156.25,1.91,.34],[side*13.47,151.62,1.91,.34]],head,ear)
   dot('Drop gem',earringsDye,head,side*13.47,151.52,1.91,1.28,ear)
  }
 }
 if(audio===3){
  dot('Earbud',audioDye,head,side*14.26,159.34,2.1,1.23,ear)
  bevelBox('Earbud stem',audioDye,head,side*15,157.6,2.08,1.05,4,1.36,ear,accent)
 }
}
if(lens)cord('Glasses bridge',glassesDye,[[-1.91,161.48,13.5,.38],[0,161.91,14.67,.45],[1.91,161.48,13.5,.38]],head,eyewear)
if(audio===1||audio===2){
 const onHead=audio===2,b=onHead?head:chest,trans=onHead?eyewear:I
 const x=onHead?15.38:10.06*p.neckSize+1.2,y=onHead?158.53:141.38,z=onHead?0:frontAt(139)+.5
 const band=onHead?[[x,159,0],[16.21,171,0],[13.66,177,0],[8,180.4,0],[0,181.24,0]]:
  [[x,141,z],[x+1,143.48,5.4],[x-.38,144.16,-4.7],[x*.68,145,-9.6],[0,145,-10.43]]
 const arc=[...band,...band.slice(0,-1).reverse().map(([u,v,w])=>[-u,v,w])]
 cord('Headphone band',rubber,arc.map(v=>[...v,1.22,1.74]),b,trans,8)
 cord('Headphone trim',audioDye,arc.map(([a,c,d])=>[a,c+.7,d-.28,1.04,1.23]),b,trans,8)
 for(const s of [-1,1]){
  const cup=([u,v,w])=>trans([s*(x+u*(onHead?0:.9)+w*(onHead?1:.44)),y+v,z-u*(onHead?1:.44)+w*(onHead?0:.9)])
  disc('Ear cushion',rubber,b,0,0,-1.29,5.49,3.27,cup)
  disc('Headphone cup',audioDye,b,0,0,1.21,5.23,2.49,cup)
  disc('Monitor rim',tint(audioDye,.54),b,0,0,2.62,4.48,.63,cup)
  disc('Monitor face',tint(audioDye,.9),b,0,0,3.03,3.88,.68,cup)
  for(let j=-1;j<=1;j++)box('Sound mark',rubber,b,j*1.31,0,3.49,.6,j?1.95:3.49,.3,cup,accent)
 }
}
function onShirt(x,y,r,lift=0){
 const {z,joint}=torsoPoint(y)
 return [x,y,z+lift+r,r,r,joint]
}
if(necklace){
 const r=[0,.48,1.03,.53,.61][necklace],d=necklaceDye
 const y=[0,131,127.4,123,130][necklace]-(audio===1?1.27:0),w=9*p.neckSize
 const path=Array.from({length:21},(_,i)=>{
  const t=(i-10)/10
  return onShirt(t*w,y+(142.25-y)*t*t,r,1.47)
 })
 const shoulderPath=s=>[[s*(w+.53),143.55,5.2,r],[s*(w+.4),143.61,-3.8,r],[s*w*.68,145,-8,r]]
 cord('Necklace',necklace===4?tint(d,.48):d,[...[...shoulderPath(-1)].reverse(),...path,...shoulderPath(1),[0,145,-9,r],[-w*.68,145,-8,r]],chest)
 if(necklace===2||necklace===4)for(const [i,[x,y,z,,,joint]] of path.entries()){
  if(necklace===4)dot('Neck bead',i%3?tint(d,.79):d,joint,x,y,z,1.07)
  else cord('Chain links',i%2?tint(d,.69):tint(d,1.14),oval(x,y,z+.37,.69,1.17,.28,8),joint)
 }
 if(necklace===3){
  const [x,h,z,,,b]=path[10]
  disc('Coin pendant',d,b,x,h-2.61,z+.66,2.82,.97)
  disc('Coin inset',tint(d,.63),b,x,h-2.61,z+1.25,2.14,.4)
  cord('Pendant mark',d,[[-1.12,h-2.24,z+1.62,.26],[0,h-3.44,z+1.62,.26],[1.12,h-2.24,z+1.62,.26]],b)
 }
}
if(badge){
 const x=Math.min(9,W*.43),y=trunk(.81),b=torsoPoint(y).joint,z=frontAt(y)+1.27
 if(badge===1){
  panel('Pen pocket',tint(cloth,.91),[[y-5,x-.4,x+.4],[y-3.64,x-3.77,x+3.77],[y+3.62,x-3.77,x+3.77]],1.13,accent)
  panel('Pocket hem',tint(cloth,.74),[[y+3.23,x-3.77,x+3.77],[y+3.86,x-3.77,x+3.77]],1.29,accent)
  cord('Pocket pen',badgeDye,[onShirt(x+1.84,y+1.4,.62,1.14),onShirt(x+1.84,y+7,.62,1.14)])
  cord('Pen clip',steel,[onShirt(x+1.84,y+5,.26,2.41),onShirt(x+1.84,y+1,.26,2.41)])
 }else if(badge===2){
  bevelBox('ID holder',badgeDye,b,x,y,z,7.68,9.3,1.07,I,accent)
  box('ID card','#f5efdf',b,x,y-.36,z+.6,6.38,6.62,.31,I,accent)
  box('ID clip',steel,b,x,y+4.37,z+.63,1.99,2.44,.61,I,accent)
  disc('ID icon',badgeDye,b,x,y+.72,z+.89,1.52,.31)
  box('ID line',badgeDye,b,x,y-2.23,z+.89,4.5,.74,.29,I,accent)
 }else cord('Crown pin',badgeDye,[[-2.9,1.65],[-1,.28],[0,2.27],[1,.28],[2.9,1.65],[2,-1.5],[-2,-1.5],[-2.9,1.65]].map(([i,j])=>[x+i,y+j,z+.38,.56]),b)
}
if(worn.beltStyle){
 const d=worn.beltStyleDye,web=worn.beltStyle===2,z=front*.8
 const w=Math.max(hemW+.58,pantsW+.8),r=Math.max(hemD+.64,pantsD+.98+Math.abs(z)),y=hemY+1.28
 loft('Belt',d,hip,[[y-2.12,w,r,z,0,.37],[y+2.12,w,r,z,0,.37]],I,accent,0)
 box('Belt buckle',web?rubber:steel,hip,0,y,z+r+.39,web?9.7:7.4,4.62,.97,I,accent)
 box('Buckle inset',web?steel:d,hip,0,y,z+r+1,web?1.51:5.84,3.09,.42,I,accent)
 if(!web)box('Buckle pin',steel,hip,1.32,y,z+r+1.29,3.78,.47,.47,I,accent)
 for(const s of [-1,1])box('Keeper',tint(d,.64),hip,s*7.88,y,z+r+.22,1.36,4.58,.65,I,accent)
}
if(bag){
 const y=trunk(.51),x=Math.min(9,M*.54),backZ=Math.max(...topfit.map(r=>r[2]-r[3]))+2
 if(bag===1){
  cord('Crossbody strap',tint(bagDye,.68),[onShirt(-x,141,1.52,2.64),onShirt(-x*.67,133,1.52,2.64),onShirt(0,trunk(.7),1.52,2.64),onShirt(x,y,1.52,2.64)])
  cord('Back strap',tint(bagDye,.68),[[-x,141,frontAt(141)+4],[-x,144,0],[-x,139,-backZ],[x,trunk(.4),-backZ],[M+e+3,y,0],[x,y,frontAt(y)+4]].map(([a,h,z])=>[a,h,z,1.43,1.43,torsoPoint(h).joint]))
  const z=frontAt(y)+4.36
  bevelBox('Sling pouch',bagDye,mid,x,y,z,18.6,12.93,6.84,I,accent)
  box('Sling zip',rubber,mid,x,y+2.11,z+3.52,14,.84,.51,I,accent)
  box('Zip pull',steel,mid,x+4.9,y+.92,z+3.86,1.18,2.63,.52,I,accent)
 }else{
  bevelBox('Backpack',bagDye,mid,0,y+5,-backZ-3,32,38,15,I,accent)
  bevelBox('Pack pocket',tint(bagDye,.72),mid,0,y-2.56,-backZ-11,25,16,6,I,accent)
  box('Pack zip',steel,mid,0,y+2.52,-backZ-14.12,20,.75,.5,I,accent)
  for(const s of [-1,1])cord('Pack straps',bagDye,[[s*10,140,-backZ],[s*12,144,0],onShirt(s*13,137,1.81,1.94),onShirt(s*12,y+4,1.81,1.94),[s*(M+e+4),y,0],[s*13,y-4,-backZ]].map(([x,y,z,,,b])=>[x,y,z,1.97,1.97,b||torsoPoint(y).joint]))
 }
}

for(let s of [-1,1]){
 const side=s===1?'Left':'Right',tag=' / '+side
 const kneeX=hipX+1.94,footX=Math.max(kneeX+1.76,V+2.4,8.1*p.shoe)
 const up=bone(side+'UpLeg',hip,s*hipX,belt-4),lo=bone(side+'Leg',up,s*kneeX,knee,1),foot=bone(side+'Foot',lo,s*footX,ankle),toe=bone(side+'ToeBase',foot,s*footX,3.4,11*p.shoe)
 const legRows=[
  [14,V*.89,V*.94,0,s*footX,.27,lo],[knee*.67,V,V*1.07,-.89,s*mix(footX,kneeX,.56),.37,lo],
  [knee-3,V*.90,V*.99,.75,s*kneeX,.30,[up,lo,.86]],
  [knee,Math.max(V*.93,U*.68),Math.max(V,U*.76),.97,s*kneeX,.27,[up,lo,.5]],
  [knee+4,Math.max(V*.95,U*.75),Math.max(V,U*.87),.6,s*kneeX,.33,[up,lo,.08]],
  [belt-14,U,U*1.04,.17,s*mix(hipX,kneeX,.29),.27,up],
  [belt-5,U*.97,U*1.03,-.28,s*hipX,.38,[up,hip,.36]],[belt-.45,U*.84,U*.93,-.45,s*hipX,.38,[up,hip,.74]]
 ]
 if(projection){
  // Extra sections carry the curve into the hamstrings on either side of the hip pivot.
  const interpolate=(a,b,t,binding)=>[...a.slice(0,6).map((x,i)=>mix(x,b[i],t)),binding]
  const [above,thigh,seatRow]=legRows.slice(4)
  legRows.splice(5,1,interpolate(above,thigh,.4,up),interpolate(above,thigh,.73,up),thigh,
   interpolate(thigh,seatRow,.48,[up,hip,.17]))
 }
 if(skirt||kit===1||kit===2){
  const skinRows=legRows.map(([y,w,d,z,x,k,b])=>[y,Math.max(3.8,w-1.64),Math.max(4.1,d-1.62),z,x,.4,b])
  loft('Lower leg'+tag,skin,lo,[[6,4.33,4.81,0,s*footX,.4,foot],...skinRows])
 }else if(tailored){
 // Build the cloth independently of the skeleton. Interpolate a new ring at the hem.
 const high=belt-9,endY=Math.max(9,mix(high,10.8,p.pantLength)-drop*.52)
 const bare=legRows.map(([y,w,d,z,x,k,b])=>[y,Math.max(3.8,w-1.64),Math.max(4.1,d-1.62),z,x,.4,b])
 bare.unshift([6,4.33,4.81,0,s*footX,.4,foot])
 function section(rows,y){
  let i=1
  while(i<rows.length-1&&rows[i][0]<y)i++
  const a=rows[i-1],b=rows[i],t=(y-a[0])/(b[0]-a[0])
  let r=[y]
  for(let j=1;j<6;j++)r[j]=mix(a[j],b[j],t)
  r[6]=t<.5?a[6]:b[6]
  return r
 }
 const exposed=bare.filter(r=>r[0]<endY+1)
 exposed.push(section(bare,endY+1.1))
 loft('Lower leg'+tag,skin,lo,exposed)
 function garment(y){
  let [_,w,d,z,x,k,b]=section(bare,y)
  const lower=Math.max(0,Math.min(1,(belt-8-y)/13))
  const cuff=Math.max(0,1-(y-endY)/Math.min(20,(high-endY)*.63))
  const ease=.39+p.legFit
  const shape=1+lower*(p.legWidth-1+(p.opening-1)*cuff)
  const extra=p.bottom===7?Math.max(0,(knee+10-y)*.048):0
  return [y,Math.max(w+.53,(w+ease)*shape+extra),Math.max(d+.53,(d+ease)*shape+extra),z,x,.31,b]
 }
 let segments=[endY,...bare.map(r=>r[0]).filter(y=>y>endY+.05),endY+3.2]
 if(high-endY>24)segments.push(endY+14)
 const rows=segments.sort((a,b)=>a-b).filter((y,i,a)=>!i||y-a[i-1]>.04).map(garment)
 if(p.surface===5&&s===1){
  const y=Math.max(knee+4,endY+5),r=garment(y)
  bevelBox('Knee patch',tint(pant,1.43),up,r[4],y,r[2]+r[3],8,8,.8,I,'trousers')
 }
 const short=p.bottom>=4&&p.bottom<=6
 const rim=rows[0]
 loft((short?'Shorts':'Trousers')+tag,pant,up,rows,I,'trousers',2)
 function edge(y,add){
  let r=section(rows,y)
  r[1]+=add;r[2]+=add;return r
 }
 if(reflective&&!short){
  const y=Math.max(endY+6,knee-15)
  loft('Leg reflector'+tag,gold,lo,[edge(y,.38),edge(y+4,.38)],I,'trousers',0)
  loft('Leg tape'+tag,'#e5e5de',lo,[edge(y+1,.57),edge(y+3,.57)],I,'trousers',0)
 }
 const cuffH=p.bottom===1?.97:p.bottom===2?3.11:2.02
 loft('Folded hem'+tag,color.hemDye,rim[6],[edge(endY+cuffH,.19),edge(endY,.18),edge(endY+.025,-.28),edge(endY+1.1,-.36)],I,'trousers',0)
 if(p.bottom===0||p.bottom===5){
  const y=Math.max(belt-21,endY+6.85)
  const r=section(rows,y),px=r[4]+s*(r[1]-.56)
  bevelBox('Cargo pocket'+tag,tint(pant,.94),up,px,y,.52,3.6,10.42,12.35,I,'trousers')
  bevelBox('Cargo flap'+tag,color.hemDye,up,px+s*.91,y+3.21,.52,2.56,3.71,12.77,I,'trousers')
 }
 if([1,2,6].includes(p.bottom)){
  const crease=p.bottom===1,geo=makePart(crease?'Front crease':p.bottom===6?'Athletic stripe':'Denim seam',crease?tint(pant,.83):color.hemDye,up,'trousers')
  let last
  for(const [y,w,d,z,x,k,b] of rows){
   const pair=[-1,1].map(q=>geo.point(crease?[x+q*.21,y,z+d+.12]:[x+s*(w+.13),y,z+q*(p.bottom===6?1.59:.44)],b))
   if(last){geo.tri(...last,pair[1]);geo.tri(pair[1],pair[0],last[0])}
   last=pair
  }
 }

 }else{
 loft('Trousers'+tag,pant,lo,legRows,I,'trousers')
 const pocketX=s*(hipX+U*.98),pocketY=belt-20
 bevelBox('Side pocket'+tag,tint(pant,.95),up,pocketX,pocketY,.4,3.2,12,13,I,'trousers')
 bevelBox('Pocket flap'+tag,p.hemDye||tint(pant,.82),up,pocketX+s*.7,pocketY+4,.4,2.9,4.1,13.65,I,'trousers')
 loft('Turn-up'+tag,color.hemDye,lo,[[13.6,V*.90,V*.96,0,s*footX,.27],[16.84,V*.96,V*1.0,0,s*footX,.27]],I,'trousers')
 loft('Ankle'+tag,skin,lo,[[6,4.36,4.87,0,s*footX,.4,foot],[18,4.53,5.11,0,s*footX]])
 }
 const shoe=([x,y,z])=>[s*footX+(x+s*z*.08)*p.shoe,y,z*p.shoe]
 if(p.shoeStyle===3){
  loft('Slide sole'+tag,white,foot,[[0,6.75,13.8,4],[2,7,14,4]],shoe,'shoes')
  loft('Foot'+tag,skin,foot,[[2,6.24,12.8,4],[4.1,6.27,12.6,4],[6.6,5,7.4,0],[10,4.72,5.42,-.4]],shoe,'shoes')
  bevelBox('Slide strap'+tag,white,foot,0,5,8.8,13.6,5.8,7.4,shoe,'shoes')
  box('Slide stripe'+tag,gold,foot,0,8,8.8,11.6,.48,1.5,shoe,'shoes')
 }else if(p.shoeStyle===4){
  loft('Boot tread'+tag,'#141823',foot,[[0,7.22,14,4],[3.6,7.5,14.6,4]],shoe,'shoes')
  loft('Work boot'+tag,white,foot,[[3.5,7.22,14,4],[7.3,7.05,13.8,4],[10,6.3,8.8,1],[16,6.8,7,-.5],[21,7.6,8,-.5]],shoe,'shoes')
  bevelBox('Toe cap'+tag,tint(white,1.46),foot,0,6,13.8,14,6.7,9.2,shoe,'shoes')
  for(let y=10;y<=16;y+=2)box('Boot lace'+tag,'#797871',foot,0,y,9-(y-10)*.37,8,.74,1.5,shoe,'shoes')
 }else if(p.shoeStyle===2){
  loft('Loafer sole'+tag,color.heelDye,foot,[[0,6.68,13.82,4,0,.3],[2.32,7.12,14,4,0,.3]],shoe,'shoes')
  loft('Loafer upper'+tag,white,foot,[[2.31,7.05,13.82,4],[5.4,6.8,13.34,4.05],[7.5,6.13,9,1],[10.62,5.86,6.68,-1.88]],shoe,'shoes')
  bevelBox('Penny strap'+tag,tint(white,.75),foot,0,7.6,7.9,12.69,1.36,3.21,shoe,'shoes')
  box('Welt'+tag,tint(white,1.26),foot,0,8.35,8,4.5,.32,1.14,shoe,'shoes')
 }
 else{
 loft('Sole'+tag,tint(white,.82),foot,[[0,6.68,13.45,4,0,.24],[.85,7.23,13.96,4,0,.24],[3.47,7.2,14,4,0,.25]],shoe,'shoes')
 loft('Sneaker'+tag,white,foot,[[3.4,7.12,13.88,4,0,.25],[5.6,6.96,13.14,4.1,0,.25],[7.36,6.54,9.68,1.34,0,.28],[10.41,5.91,6.1,-1.52,0,.32]],shoe,'shoes')
 loft('Heel panel'+tag,color.heelDye,foot,[[3.5,7.29,6.04,-3.76],[6.4,7.01,6.28,-3.14],[10.82,6.42,5.89,-2.37]],shoe,'shoes')
 if(p.shoeStyle===1){
  bevelBox('Court toe'+tag,color.heelDye,foot,0,4.46,15.83,13,2.65,4.16,shoe,'shoes')
  for(const side of [-1,1])cord('Court stripe'+tag,color.heelDye,[[7.17*side,5.01,10,.91],[7.15*side,6.12,4,.99],[6.85*side,8.52,-1,1.11]],foot,shoe)
 }
 for(let j=0;j<2;j++)box('Lace '+j+tag,tint(white,.89),foot,0,7.15+j*1.36,11.68-j*3.26,8.9,1.32,2.55,shoe,'shoes')
 }
// A single pivot line governs both arm and sleeve. Cuffs have an inset lip and open centre.
 const A=6.67*p.arms,R=5.72*p.forearms,wr=3.94*p.forearms
 const sx=Math.max(T+.7,W+A*.37-1,M+A*.46-3,B+R*.5-4)
 const alpha=(10+p.stance+Math.max(0,hemW+R+1-sx-7))*Math.PI/180,c=Math.cos(alpha),sn=Math.sin(alpha)
 const arm=([x,y,z])=>[s*(sx-y*sn)+x*c,shoulder-2.9+y*c+x*sn*s,z]
 const clav=bone(side+'Shoulder',chest,s*7,136)
 const upper=bone(side+'Arm',clav,...arm([0,0,0])),fore=bone(side+'ForeArm',upper,...arm([0,-29,-.7]))
 const wrist=bone(side+'Hand',fore,...arm([0,-55,1.34]))
 const aRows=[
  [-56.5,wr,wr*1.09,1.4,0,.37,wrist],[-53,wr*1.03,wr*1.15,1.3,0,.37,[fore,wrist,.16]],
  [-37,R,R*1.11,-.19,0,.38,fore],[-32,R*.9,R*.96,-.52,0,.35,[upper,fore,.89]],
  [-29,(A+R)*.39,(A+R)*.42,-.7,0,.36,[upper,fore,.5]],[-26,A*.79,A*.85,-.48,0,.39,[upper,fore,.12]],
  [-17,A*.94,A*1.02,0],[-7,A,A*1.08,0],[.1,A*.99,A*1.05,0],[4.85,A*.63,A*.71,0],[5.5,A*.38,A*.4,0]
 ]
 loft('Arm'+tag,skin,upper,aRows,arm)
 const L=[fitted?12:18,25,51,35][suit?2:p.sleeve],clothAdd=fitted?.5+e*.44:1.05+e*.58
 const endR=(p.silhouette===7?8:p.silhouette===5?4:p.silhouette===8?3:0)+(suit||p.sleeve===2?wr*1.28:L===35?R:A*(L===25?.87:1))+clothAdd+p.flare
 const endZ=L===51?1.24:L===35?-.35:L===25?-.46:0,at=L>=35?fore:upper
 const band=(y,r,b=at,z=endZ)=>[y,r,r*1.08,z,0,.35,b]
 const fabric=[band(-L,endR),band(-L+3.16,endR-.09)]
 if(L===51)fabric.push(band(-37,R+clothAdd,fore,-.19),band(-29,Math.max(A,R)+clothAdd-.5,[upper,fore,.5],-.7))
 if(L===35)fabric.push(band(-29,Math.max(A,R)+clothAdd-.5,[upper,fore,.5],-.7))
 if(L>18)fabric.push(band(-17,A+clothAdd,upper,0))
 fabric.push(band(-5,A+clothAdd,upper,0),band(.2,A+clothAdd-.08,upper,0),band(5,A*.72+clothAdd,upper,0),band(6.44,A*.39+clothAdd,upper,0))
 if(!swim){
 if(reflective){
  loft('Cuff reflector'+tag,gold,at,[band(-L,endR+.42),band(-L+4,endR+.42)],arm,'shirt',0)
  loft('Cuff tape'+tag,'#f0f3e8',at,[band(-L+1,endR+.53),band(-L+3,endR+.53)],arm,'shirt',0)
 }
 loft('Sleeve'+tag,color.sleeveDye,upper,fabric,arm,'shirt',2)
 loft('Sleeve / binding'+tag,fitted?tint(color.sleeveDye,.91):suit?color.lining:gold,at,[band(-L-.3,endR+.25),band(-L+1.5,endR+.28)],arm,'shirt',0)
 if(!fitted)loft('Sleeve / seam'+tag,suit?tint(color.sleeveDye,.9):cream,at,[band(-L+1.5,endR+.28),band(-L+3.45,endR+.16)],arm,'shirt',0)
 loft('Sleeve / inner edge'+tag,tint(color.sleeveDye,.45),at,[band(-L-.3,endR+.25),band(-L-.27,endR-.53),band(-L+2,endR-1)],arm,'shirt',0)
 }
 const handScale=p.hands*(1+(p.forearms-1)*.48)
 const hand=([x,y,z])=>arm([x*handScale,(y+55)*handScale-55,z*handScale])
 loft('Palm'+tag,skin,wrist,[[-70.6,2.68,3.95,1.09,-s*1.23],[-68,3.54,4.83,1.62,-s*.71],[-63,3.99,5.41,1.83],[-59,3.82,5,1.82],[-54.8,3.49,3.78,1.4]],hand)
 loft('Thumb'+tag,tint(skin,1.03),wrist,[[-65,1.39,1.59,6.86,-s*3.14],[-63,2.28,2,6.44,-s*2.56],[-59,2.27,2.57,4.96,-s*1.98],[-57,1.76,2.24,3.31,-s*1.14]],hand)
 if(!swim&&L===35)loft('Rolled cuff'+tag,color.trim,fore,[band(-35.6,endR+.17),band(-34.8,endR+.81),band(-31.9,endR+.71),band(-31.37,endR+.13)],arm,'shirt')
 const slot=s===1?'leftWrist':'rightWrist',style=p[slot],d=worn[slot+'Dye']
 if(style){
  const y=-53.37,z=wr*1.22+1.45
  if(style===3){
   for(let i=0;i<14;i++){
    const a=tau*i/14
    dot('Wrist bead'+tag,i%3?d:tint(d,1.4),fore,(wr+.74)*cos(a),y,1.42+(wr*1.15+.68)*sin(a),1.33*p.forearms,arm)
   }
  }else{
   box('Wristband'+tag,d,fore,0,y,1.45,wr*2.52,3.68,wr*2.55,arm,accent,.39)
   if(style===1){
    disc('Watch bezel'+tag,steel,fore,.63*s,y,z+.6,3,1.64,arm)
    disc('Watch dial'+tag,'#fcf2d9',fore,.63*s,y,z+1.48,2.47,.42,arm)
    cord('Watch hands'+tag,rubber,[[.63*s-1.24,y+.68,z+1.82,.19],[.63*s,y,z+1.82,.18],[.63*s+1.03,y+1.5,z+1.82,.18]],fore,arm)
   }else if(style===2){
    bevelBox('Smartwatch'+tag,rubber,fore,0,y,z+.85,5.53,6.04,1.97,arm,accent)
    cord('Activity ring'+tag,'#59d5b4',oval(0,y,z+1.93,1.56,1.56,.29,10).slice(0,9),fore,arm)
   }else for(const k of [-1,1])box('Cuff edge'+tag,steel,fore,0,y+k*1.67,1.45,wr*2.57,.55,wr*2.61,arm,accent,.39)
  }
 }
 // Ink sits on the actual tapered forearm, beneath long sleeves.
 if(worn.ink&&L!==51&&(worn.inkSide===2||worn.inkSide===(s===1?0:1))){
  const dye=worn.inkDye
  function surface(y){
   const t=(y+53)/16
   return [mix(wr*1.03,R,t),mix(wr*1.15,R*1.11,t),mix(1.3,-.19,t)]
  }
  if(worn.ink===1){
   for(const [y,h] of [[-47,1.12],[-44,2.57]])loft('Twin band ink'+tag,dye,fore,[y,y+h].map(b=>{
    const [w,d,z]=surface(b)
    return [b,w+.09,d+.09,z,0,.375]
   }),arm,'ink',0)
  }else{
   const paths=[null,null,[[[-.05,5.1],[-2.36,-.46],[.53,.13],[-.87,-4.88],[2.44,1.41],[-.41,.79],[1.58,5.1],[-.05,5.1]]],
    [[[-2.65,2.1],[-1.15,.77],[0,3.48],[1.15,.77],[2.65,2.1],[1.84,-1.86],[-1.84,-1.86],[-2.65,2.1]],[[-1.63,-3.21],[1.63,-3.21]]],
    [-2.09,2.09].map(b=>[[0,b+2.57],[2.05,b],[0,b-2.57],[-2.05,b],[0,b+2.57]])]
   for(const path of paths[worn.ink])tube('Forearm ink'+tag,dye,path.map(([a,b])=>{
    const y=b-44,[w,d,z]=surface(y)
    return [a*p.forearms,y,z+d+.065,.34,.34]
   }),5,0,arm,fore,'ink')
  }
 }
 if((p.extra===3||p.extra===5)&&s===1&&p.leftWrist===undefined){
  box('Watch / strap',sole,fore,0,-53.43,1.43,wr*2.65,3.7,wr*2.83,arm,'accent',.4)
  bevelBox('Watch / frame',metal,fore,1.24,-53.42,1.43+wr*1.24,5.45,5.29,2.21,arm,'accent')
  box('Watch / face','#233239',fore,1.24,-53.42,2.61+wr*1.26,4.28,4.25,.71,arm,'accent')
 }
}
if(swim&&kit!==3){
 // A continuous, lined brief. Shape the leg openings on the lowest ring.
 const brief=makePart('Swim bottoms',pant,hip,'trousers')
 const rim=makePart('Swim edge',gold,hip,'trousers')
 const swimW=hipX+U-.68
 const swimD=Math.max(U*1.04-.45,10*p.hips+.9)
 const levels=[[belt-14,swimW,Math.min(swimD,U*1.04-.48)],[belt-4,swimW,swimD],[belt+1,B+.75,10*p.hips+.85]]
 if(kit===1)levels.push(fittedRow(trunkShape,trunk(.18),.75))
 let prev
 for(const [i,level] of levels.entries()){
  const [y,w,d,z=0]=level
  const points=ring([y,w,d,z,0,i<2?.27:.39])
  for(const j of [4,0])points.splice(j+1,0,...[-1,1].map(side=>[side*(j?-1:1)*w*.23,y,j?-d+z:d+z]))
  const row=[],lowerEdge=[],upperEdge=[]
  for(const [x,h,depth] of points){
   const u=Math.abs(x)/w
   const yy=i?h:h+blendAt(u,.23,1)*(depth>0?7:5.4)
   const bind=i?level[6]||hip:[hip,(x>0?'Left':'Right')+'UpLeg',.62]
   row.push(brief.point([x,yy,depth],bind))
   if(!i){
    lowerEdge.push(rim.point([x*1.008,yy,depth*1.015],bind))
    upperEdge.push(rim.point([x*1.008,yy+.84,depth*1.015],bind))
   }
  }
  const a=prev||lowerEdge,b=prev?row:upperEdge,part=prev?brief:rim
  for(let j=0;j<a.length;j++){
   const k=(j+1)%a.length
   part.tri(a[j],a[k],b[k]);part.tri(b[k],b[j],a[j])
  }
  if(!i)for(let j=1;j<row.length-1;j++)brief.tri(row[0],row[j+1],row[j])
  prev=row
 }
 if(kit===1)wrapBand('Swim waistband',gold,trunk(.13),trunk(.18),.96,trunkShape)
}
if(kit===10||kit===15){
 const apron=kit===10,dye=apron?gold:cloth
 const w=Math.max(pantsW+2,hemW+1),z=Math.max(pantsD+4,hemD+front*.8+2)
 if(apron){
  const apronPart=makePart('Apron skirt',dye,hip,'shirt')
  let last
  for(const [y,width,d] of [[belt-26,w*.83,z+1],[belt-12,w*.78,z],[hemY,13,frontAt(hemY)+1.63]]){
   const pair=[-1,1].map(s=>apronPart.point([s*width,y,d],[hip,(s>0?'Left':'Right')+'UpLeg',blendAt(belt-y,0,31)]))
   if(last){apronPart.tri(...last,pair[1]);apronPart.tri(pair[1],pair[0],last[0])}
   last=pair
  }
 }else loft('Lab coat tails',dye,hip,[[belt-27,w+2,z+1],[belt-6,w,z],[hemY+1,hemW,hemD,front*.8]],I,'shirt',0)
}
// Drape a continuous shell across both legs. Pin the waist to the pelvis,
// then transfer each side of the skirt to the corresponding thigh and shin.
if(style){
 const wrap=style===3
 const dye=[4,5,6,7,9].includes(style)?cloth:pant
 const fall=(p.skirtLength??[0,56,70,94,72,97,53,83,89,60][style])/100
 const flare=(p.sweep??(fitted?0:[2,4,5,7].includes(style)?60:9))/100
 const hem=mix(belt-3,9,fall),start=fitted?topfit[0][0]:hemY+1
 const waist=Math.max(hemW-.6,pantsW+.4),depth=Math.max(hemD-.4,pantsD+.6)
 const drape=(y,x,z)=>{
  const side=x>0?'Left':'Right',u=side+'UpLeg',l=side+'Leg'
  const b=y>belt-16?[hip,u,blendAt(belt-y,3,16)]:[u,l,blendAt(knee-y,-7,9)]
  return [[x,y,z],b]
 }
 const profile=y=>{
  const t=(start-y)/(start-hem)
  if(fitted){
   const round=blendAt(start-y,0,8),taper=blendAt(start-y,10,45)
   const reach=hipX+U-1.64+e+1.15
   const width=mix(B+e,Math.max(B+e+1.1,reach),round)
   const legRoom=hipX+3.7+V*.93-1.64+e+.7
   const w=mix(width,Math.min(width,Math.max(legRoom,width*.86)),taper)
   const d=mix(10*p.hips+e,Math.max(10*p.hips+e+.7,U+e),round)-taper*1.6
   return [y,w+t*flare*10,d+t*flare*4,0,0,.32]
  }
  const w=waist+2*Math.min(1,t*5)+t*flare*13
  const d=depth+1.5*Math.min(1,t*5)+t*flare*5
  return [y,w,d,front*.8*(1-t),0,.34]
 }
 function strip(name,c,rows){
  const a=makePart(name,c,hip,'trousers')
  let prev
  for(const [y,left,right,lift] of rows){
   const [,w,d,z]=profile(y)
   const pair=[left,right].map(t=>a.point(...drape(y,w*t,z+d+lift)))
   if(prev){a.tri(...prev,pair[1]);a.tri(pair[1],pair[0],prev[0])}
   prev=pair
  }
 }
 const shell=makePart(silhouettes[style],dye,hip,fitted?'shirt':'trousers')
 let prev
 // Extend the same indexed mesh from the hem to the neckline.
 const stations=Array.from({length:17},(_,i)=>profile(mix(hem,start,i/16)))
 if(fitted)stations.push(...topfit.slice(1))
 for(const station of stations){
  const row=ring(station).map(([x,h,z])=>station[6]?shell.point([x,h,z],station[6]):shell.point(...drape(h,x,z)))
  if(prev)for(let j=0;j<8;j++){
   const k=(j+1)%8
   shell.tri(prev[j],prev[k],row[k]);shell.tri(row[k],row[j],prev[j])
  }
  prev=row
 }
 const band=(y,h,c)=>loft('Woven border',c,hip,[y,y+h].map(v=>{
  const r=profile(v);r[1]+=.23;r[2]+=.23;return r
 }),I,'trousers',0)
 // Keep border vertices on the same bones as the shell.
 for(const [dy,h] of (fitted?[[0,.74]]:[[0,1.4],[2.3,.52]])){
  band(hem+dy,h,p.surface?gold:tint(dye,.81))
  const a=parts.at(-1)
  if(fitted)a.layer='shirt'
  a.weights=a.vs.map(([x,y,z])=>{const [b,c,t]=drape(y,x,z)[1];return [ids[b],ids[c],t]})
 }
 const run=Array.from({length:17},(_,i)=>mix(hem,start,i/16))
 if(wrap)strip('Wrapper overlap',tint(dye,.79),run.map((y,i)=>[y,-.44+i*.044,-.38+i*.044,.54]))
 if(fitted&&p.surface===3)for(let x=-9;x<=9;x+=4.5)strip('Continuous weave',gold,run.map(y=>[y,(x-.32)/profile(y)[1],(x+.32)/profile(y)[1],.51]))
 if(p.surface===6)for(let y=hem+8;y<start-7;y+=13)for(const x of [-.34,0,.34])
  for(const dir of [-1,1])strip('Palm leaf',gold,[[y,x-.01,x+.01,.4],[y+2,x+dir*.065-.053,x+dir*.065+.053,.4],[y+5,x+dir*.13-.01,x+dir*.13+.01,.4]])
 if(style===2||(!fitted&&p.surface===3))for(let i=-3;i<=3;i++)
  strip('Vertical weave',p.surface===3?gold:tint(dye,.84),run.map(y=>[y,i*.18-.013,i*.18+.013,.24]))
 if([1,2].includes(p.surface))for(let y=hem+8;y<start-4;y+=10)
  for(let i=-2;i<=2;i++){
   const x=.247*i,w=p.surface===1?.054:.108,h=p.surface===1?1.6:4
   strip('Repeat motif',gold,[[y-h,x-.015,x+.015,.31],[y,x-w,x+w,.31],[y+h,x-.015,x+.015,.31]])
   if(p.surface===2)strip('Diamond core',dye,[[y-2,x-.01,x+.01,.43],[y,x-.05,x+.05,.43],[y+2,x-.01,x+.01,.43]])
  }
 if(style===8)loft('Peplum',cloth,hip,[[belt-9,waist+6,depth+5,front*.8],[belt+3,waist+1,depth+1,front*.8],[trunk(.32),topfit[2][1]+1,topfit[2][2]+1,front,0,.37,lower]],I,'shirt',0)
}
if(p.surface===4){
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const x=s*(2+i*1.65)
   tube('Embroidered placket',gold,[[x,139],[x,117+i*2],[s*.2,113+i*2]].map(([x,y])=>onShirt(x,y,.49,.52)),6,0,I,chest,'shirt')
  }
  for(let y=121;y<137;y+=5)panel('Placket stitch',gold,[[y,s*8-.26,s*8+.26],[y+2,s*8-1.6,s*8+1.6],[y+4,s*8-.26,s*8+.26]],.86)
 }
}
if(p.surface===3&&!suit)for(let x=-9;x<=9;x+=4.5)
 panel('Woven stripe',gold,[[fitted?topfit[0][0]:hemY+1,x-.32,x+.32],[134,x-.32,x+.32]],.51)
if([1,2].includes(p.surface)&&(!suit||!style)){
 for(let y=trunk(.28);y<135;y+=10)for(let x=-9;x<=9;x+=4.5){
  if(suit&&Math.abs(x)<7)continue
  const w=p.surface===1?1:2,h=p.surface===1?1.2:3.4
  panel('Cloth motif',gold,[[y-h,x-.25,x+.25],[y,x-w,x+w],[y+h,x-.25,x+.25]],.62)
  if(p.surface===2)panel('Wax centre',cloth,[[y-1.6,x-.1,x+.1],[y,x-1,x+1],[y+1.6,x-.1,x+.1]],.78)
 }
}
if(p.surface===5){
 const y=trunk(.32)
 panel('Mended panel',tint(cloth,1.27),[[y,-11,-4],[y+8,-10,-3]],1.1)
 for(let i=0;i<4;i++)panel('Hand stitch',gold,[[y+1+i*1.8,-10,-8],[y+1.46+i*1.8,-10,-8]],1.38)
}

// One body-space displacement for skin, waistbands, seams, skirts and trouser legs.
// The curve peaks just below the waist and eases out above the knees.
if(projection){
 const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 const peak=belt-6,root=knee+3,back=belt+18
 for(const part of parts){
  for(let i=0;i<part.vs.length;i++){
   const v=part.vs[i],[x,y,z]=v
   if(y<root||y>belt+41)continue
   const joint=joints[part.weights[i][0]].name
   if(!/^(Hips|Spine[12]?|(?:Left|Right)(?:Up)?Leg)$/.test(joint))continue
   const level=y<peak?smooth((y-root)/(peak-root)):smooth((back-y)/(back-peak))
   const rear=smooth(-z/(8.5*p.hips))
   const shoulderOfHip=smooth((Math.abs(x)/B-.62)/.67)
   const outer=1-.35*shoulderOfHip
   const upperThigh=smooth((y-root)/22)*smooth((belt+6-y)/18)
   v[0]+=seat*upperThigh*.83*Math.min(1,Math.abs(x)/B)*Math.sign(x)
   v[2]+=seat*upperThigh*.68*Math.min(1,Math.max(0,z/8))
   const lumbar=volume*2.8*smooth((y-belt+6)/21)*smooth((belt+41-y)/25)
   v[2]-=rear*(projection*level*outer+lumbar)
  }
 }
}
for(const {vs} of parts)for(const v of vs)for(let i=0;i<3;i++)v[i]*=S/100
for(const {pos} of joints)for(let i=0;i<3;i++)pos[i]*=S/100
return {parts,joints,p:recipeParams}
}
return {island,build}
})()
export default Kala
