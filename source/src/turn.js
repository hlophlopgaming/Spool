const turnParts=[
  ['fist','Кулак','handL',[]],['palm','Ладонь','handL',[]],['fingers','Пальцы','palm',[0,-21]],
  ['earRight','Дальний наушник','head',[80,21,0,.75]],
  ['shell','Корпус головы','head',[]],
  ['visor','Стекло','head',[]],
  ['fringe','Чёлка','head',[]],
  ['cap','Чепец','head',[]],
  ['earLeft','Наушник с бантом','head',[-104,23]],
  ['sideL','Левый · сбоку','footL',[]],['sideR','Правый · сбоку','footR',[]],
  ['frontL','Левый · анфас','footL',[]],['frontR','Правый · анфас','footR',[]]
]
function makeTurnMaid() {
  const pr=makeMaid(),get=id=>byID(pr,id)
  pr.name='Клёпа · Ракурсы';pr.version=5
  for(const [id,name,parent,args] of turnParts){
    const mount=get(parent)
    if(parent!=='palm')mount.mountOnly=true
    pr.layers.splice(id==='palm'||id==='fingers'?pr.layers.length:pr.layers.indexOf(mount)+(parent==='head'?0:1),0,{id,name,parent,kind:'ink',base:atRest(...args),folder:mount.folder||null})
  }
  createFolder(pr,'helmet','Голова и чепец',null,pr.layers.filter(l=>l.parent==='head'&&l.id!=='face'||l.id==='head'),[249,157])
  createFolder(pr,'wave','Открытая ладонь',null,[get('fingers'),get('palm')],[145,266])
  const dial=(id,name,y,changes,half,variants)=>{
    const b=addBone(pr,id,name,null,52,y,32,0)
    b.limits=[0,60]
    const poses=[{angle:0,changes:{}}]
    if(half)poses.push({angle:30,changes:half})
    poses.push({angle:60,changes})
    setSmart(pr,b,{poses,...(variants?{variants}:{})})
  }
  dial('turnHead','Ракурс головы',221,{
    head:{x:-5,y:1,rotation:3},
    visor:{x:-20,y:-1,rotation:3.5,scale:.005},
    face:{x:-33,y:-1.5,rotation:3.4,scale:.03},
    fringe:{x:-12,y:-3,rotation:6},cap:{x:4,y:2,rotation:8},
    earLeft:{x:-19,y:-4,rotation:5,scale:-.16},
    earRight:{x:44,y:-3,rotation:-6,scale:.11},
    antenna:{x:-5,y:-4,rotation:8}
  },{
    head:{x:-1,y:4,rotation:-2},visor:{x:-8,y:3,rotation:1.5},
    face:{x:-14,y:3,rotation:1.6,scale:.03},
    fringe:{x:-5,y:1,rotation:3},cap:{x:2,y:1,rotation:3},
    earLeft:{x:-13,y:-2,rotation:4,scale:-.08},
    earRight:{x:24,y:2,rotation:-3,scale:.04},antenna:{x:-4,rotation:3}
  })
  dial('turnBody','Ракурс корпуса',291,{
    body:{x:7,rotation:1},handL:{x:-12,y:-15,rotation:9},handR:{x:-8,y:15,rotation:7},
    upperArmL:{x:-3},upperArmR:{x:6},duster:{rotation:8}
  })
  const skirt=get('skirt')
  for(const [u,v] of [[11,42],[33,9],[97,11],[98,40],[151,36],[78,64],[134,59]])addPin(pr,skirt,u,v)
  dial('turnHips','Ракурс таза',361,{
    bow:{x:17,y:4,scale:-.24,rotation:-8},
    skirt:{x:2,rotation:2,pins:{0:[-1,1],1:[-1,0],2:[-7,0],3:[-10,1],4:[1,0],5:[-6,1],6:[-5,3]}},
    footL:{x:6},footR:{x:9},thighL:{x:-3},thighR:{x:3},
    sideL:{rotation:2},sideR:{rotation:1}
  },null,[
    {angle:0,name:'Сбоку',members:['sideL','sideR']},
    {angle:22,name:'Шаг',members:['frontL','sideR']},
    {angle:43,name:'Анфас',members:['frontL','frontR']}
  ])
  const gesture=addBone(pr,'gesture','Жест кисти',null,52,431,32)
  gesture.limits=[0,60]
  setSmart(pr,gesture,{variants:[{angle:0,name:'Кулак',members:['fist']},{angle:30,name:'Ладонь',members:['palm']}]})
  // Два шага, остановка, взгляд на зрителя, поворот плеч и переступание. Выход снова в бег.
  const run=pr.clips.find(c=>c.id==='run'),clip={id:'turn',name:'Поворот',frames:84,fps:24,tracks:{},blinks:[24,60]}
  pr.clips.push(clip)
  const key=(id,f,...args)=>setKey(clip,id,f,get(id).base.map((x,i)=>args[i]??x))
  const keys=(id,...rows)=>rows.forEach(args=>key(id,...args))
  for(const id of Object.keys(run.tracks)){
    for(const k of run.tracks[id])setKey(clip,id,k.f,k.v)
    setKey(clip,id,12,sample(run.tracks[id],0,12,get(id).base))
    for(const k of run.tracks[id])if(k.f>=6)setKey(clip,id,k.f+72,k.v)
  }
  keys('body',[14,-21,-125,13],[17,-13,-144,5],[20,-10,-135,-5],[23,-11,-142,-3],[27,-12,-146,-1],
    [32,-14,-138,-3],[38,-13,-143,0],[43,-13,-148,-1],[53,-13,-142,-1],[59,-12,-144,1],[65,-14,-139,-1],[70,-16,-144,5],[74,-22,-129,12],[77,-29,-145,14])
  keys('head',[15,8,-156,-7],[18,10,-163,-1],[21,7,-159,3],[25,2,-162,-4],[29,5,-164,-6],[35,4,-160,-2],
    [42,4,-164,-3],[48,5,-163,2],[54,6,-162,3],[60,4,-162,-2],[66,6,-160,-7],[73,5,-157,-8],[77,5,-164,-10])
  keys('face',[16,0,0,0,1,1,1,6,.4],[20,0,0,0,1,1,1,-9,0],[26,0,0,0,1,1,1,-5,.2],
    [31,0,0,0,1,1,1,1,.7],[39,0,0,0,1,1,1,0,.45],[48,0,0,0,1,1,1,0,1],[55,0,0,0,1,1,1,0,.9],[59,0,0,0,1,1,1,9,.4],[71,0,0,0,1,1,1,6,.6])
  keys('footL',[14,-9,-24,0],[17,-42,-34,11],[21,-49,-24,0],[27,-49,-24,0],
    [31,-44,-34,7],[34,-43,-24,0],[63,-43,-24,0],[66,-46,-34,10],[69,-50,-24,0],[74,-55,-24,0],[77,-121,-91,47])
  keys('footR',[14,-85,-91,64],[17,12,-44,-11],[19,24,-24,0],[33,24,-24,0],
    [35,20,-33,-8],[38,16,-24,0],[65,16,-24,0],[69,20,-40,-15],[71,24,-24,0],[74,-3,-51,10],[77,52,-52,-17])
  keys('handL',[15,-56,25,-16],[18,7,4,-41],[21,-34,23,-23],[25,-73,7,1],[32,-66,17,-6],[36,-75,11,-14],
    [40,-91,-9,-16],[44,-117,-37,-32],[48,-97,-48,13],[52,-118,-40,-36],[56,-95,-42,16],[61,-83,2,-13],[68,-66,15,-9],[73,-100,-8,33],[77,14,-33,-58])
  keys('handR',[15,69,14,7],[18,38,20,1],[23,81,8,-1],[28,103,-28,4],[32,107,-36,3],[37,99,-24,-2],[44,110,-32,3],
    [51,104,-39,3],[58,100,-24,4],[64,103,-32,4],[71,114,-47,12],[76,54,11,6])
  const tilt=(id,...rows)=>rows.forEach(([f,r,d])=>key(id,f,null,null,r,null,null,d))
  tilt('antenna',[14,-67],[19,-15],[24,-52],[29,-16],[33,-42],[42,-20],[50,-37],[56,-25],[62,-47],[66,-23],[70,-30],[74,-68],[77,-42])
  tilt('duster',[15,49],[20,65],[25,48],[30,32],[36,45],[42,40],[47,32],[54,41],[61,44],[68,29],[73,21],[77,51])
  tilt('skirt',[14,-9],[19,6],[23,-1],[28,-6],[32,2],[37,-4],[44,-3],[52,-1],[60,-4],[66,1],[71,-3],[74,-12],[77,0])
  tilt('bow',[14,6,15],[19,-12,-10],[24,4,3],[29,-3,-10],[38,1,6],[47,6,1],[54,0,-3],[60,2,4],[68,5,8],[74,13,17],[77,5,13])
  const turn=(id,start,end,back,stop)=>{
    for(const [f,r] of [[0,0],[start,0],[end,60],[back,60],[stop,0]])key(id,f,null,null,r)
  }
  turn('turnHead',20,29,57,67);turn('turnBody',23,34,60,70);turn('turnHips',26,39,63,73)
  for(const [f,r] of [[0,0],[41,60],[59,0]])setKey(clip,'gesture',f,atRest(52,431,r),'hold')
  tilt('fingers',[37,0],[43,-5],[47,-10],[51,9],[55,-6],[59,0])
  setCloth(clip,'skirt',{inertia:70,delay:98,wave:23,cycles:3})
  return pr
}
