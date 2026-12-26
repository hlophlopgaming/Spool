const rig=[
  ['root','Весь персонаж',null,[256,464]],
  ['footR','Дальняя нога','root',[16,-24]],
  ['footL','Ближняя нога','root',[-43,-24]],
  ['bow','Бант','body',[-37,-10,0,1,1,0]],
  ['duster','Метёлка','handR',[1,1,39,.86]],
  ['handR','Дальняя рука','body',[98,-26,3]],
  ['body','Корпус','root',[-12,-143]],
  ['skirt','Юбка и фартук','body',[0,-7,-2,.97]],
  ['handL','Ближняя рука','body',[-67,17,-6]],
  ['antenna','Антенна','head',[-109,-59,-28]],
  ['head','Голова','body',[5,-163,-3,.91]],
  ['face','Мимика','head',[0,0,0,1,1,1,0,0]]
]
function makeMaid() {
  const layers=rig.map(([id,name,parent,args])=>({id,name,parent,base:atRest(...args),kind:id==='root'?'group':'ink'}))
  Object.assign(layers.find(l=>l.id==='skirt'),skirtMesh())
  const clips=['idle','walk','run'].map(id=>makeClip(id,layers))
  const pr={format:'spool',version:4,name:'Клёпа',width:512,height:512,layers,clips}
  const group=(id,name,members,pivot)=>createFolder(pr,id,name,null,members.map(id=>pr.layers.find(l=>l.id===id)),pivot)
  group('legs','Ноги',['footR','footL'],[243,388])
  group('farArm','Рука с метёлкой',['handR','duster'],[314,270])
  group('rear','Дальний план',['legs','bow','farArm'],[244,319])
  group('dress','Костюм',['skirt','body'],[244,313])
  initializeBones(pr)
  return pr
}
const motions={
  idle:{name:'Ожидание',frames:60},
  walk:{name:'Ходьба',frames:20},
  run:{name:'Бег',frames:12}
}
function makeClip(id,layers) {
  const clip={id,...motions[id],fps:24,tracks:{}}
  setCloth(clip,'skirt',{
    idle:{inertia:63,delay:150,wave:20},walk:{inertia:69,delay:97,wave:29},run:{inertia:77,delay:77,wave:39}
  }[id])
  const put=(part,f,props)=>{
    const v=layers.find(l=>l.id===part).base.slice()
    for(const [i,val] of props.entries())if(val!==null)v[i]=val
    setKey(clip,part,f,v)
  }
  const keys=(part,...rows)=>rows.forEach(([f,...props])=>put(part,f,props))
  const face=(f,x,y,rot,open=1,look=0,smile=0)=>{
    put('head',f,[x,y,rot])
    put('face',f,[0,0,0,1,1,open,look,smile])
  }
  const tilt=(part,...list)=>list.forEach(([f,r,s])=>put(part,f,[null,null,r,null,null,...(s===undefined?[]:[s])]))
  if(id==='idle'){
    keys('body',[0,-13,-142,-1],[8,-12,-146,0],[17,-11,-145,1],[25,-10,-141,1],[32,-13,-138,-1],[42,-15,-143,-2],[49,-16,-144,-2],[56,-15,-141,-1])
    face(0,5,-162,-2)
    face(8,5,-165,-5,1,0,.5)
    face(12,5,-165,-4,1,1,.6)
    face(16,6,-164,-2,1,6,.4)
    face(22,8,-162,2,1,6)
    face(29,8,-160,4,1,5)
    put('head',33,[6,-159,2])
    clip.blinks=[33]
    face(36,5,-161,0,1,0)
    face(44,4,-163,-1,1,0,.45)
    face(52,5,-162,-3)
    keys('handL',[0,-65,17,-6],[10,-62,19,-1],[22,-66,16,-9],[31,-70,12,-14],[40,-65,17,-5],[50,-62,19,0],[57,-64,17,-5])
    keys('handR',[0,99,-24,1],[10,103,-29,4],[16,104,-34,4],[22,107,-38,1],[31,103,-29,3],[40,99,-23,1],[50,101,-27,3],[56,99,-23,1])
    tilt('duster',[0,42],[10,38],[17,41],[23,35],[30,43],[36,42],[47,37],[55,44])
    tilt('skirt',[0,-1],[12,-4],[23,-3],[33,1],[45,-1],[52,-3])
    tilt('bow',[0,2,-4],[10,6,1],[22,-2,6],[34,-6,4],[44,5,-5],[51,0,1])
    tilt('antenna',[0,-29],[11,-22],[19,-31],[27,-41],[33,-34],[41,-22],[50,-29],[56,-25])
  }
  if(id==='walk') {
    // Пятка, опора, перекат на носок, перенос. Второй шаг сдвинут на полцикла.
    for(let side=0;side<=1;side++) {
      const foot=side?'footR':'footL',base=side?0:-30
      for(const [i,x,y,r] of [
        [0,55,-27,-10],[1,45,-24,0],[2,35,-24,0],[5,5,-24,0],[8,-25,-24,0],[9,-35,-24,0],
        [10,-43,-29,9],[11,-47,-39,25],[12,-52,-53,36],[14,-29,-66,23],[15,-6,-68,12],
        [16,19,-64,-3],[17,40,-55,-13],[18,54,-43,-17],[19,60,-32,-13]
      ]) put(foot,mod(i+side*10,20),[base+x,y,r])
      const t=side*10
      keys('body',[t,-15,-134,4],[t+2,-14,-127,7],[t+5,-13,-139,4],[t+7,-14,-145,3],[t+9,-15,-139,4])
      face(t,6,-161,-5,1,3,.6)
      face(t+2,5,-159,-3,1,2,.3)
      face(t+4,5,-159,-2,1,2,.55)
      face(t+7,7,-164,-5,1,3,.9)
      face(t+9,7,-163,-6,1,3,.8)
      tilt('antenna',[t,-34],[t+3,-53],[t+6,-35],[t+8,-25])
      tilt('skirt',[t,0],[t+3,-7],[t+5,-3],[t+8,4])
      tilt('bow',[t,7,9],[t+3,-7,3],[t+6,8,12],[t+8,13,16])
    }
    keys('handL',[0,-108,-27,30],[2,-103,-20,28],[5,-64,23,4],[8,-4,16,-24],[10,13,5,-38],[11,14,5,-38],[13,-2,18,-27],[16,-71,19,9],[18,-97,-9,22])
    keys('handR',[0,110,-31,7],[2,105,-23,6],[5,84,10,4],[8,53,23,1],[10,44,23,0],[12,46,22,1],[15,78,11,3],[18,105,-22,7])
    tilt('duster',[0,33],[3,35],[6,47],[9,60],[12,62],[15,49],[18,36])
  }
  if(id==='run') {
    for(let side=0;side<=1;side++){
      const foot=side?'footR':'footL',base=side?-13:-45
      for(const [i,x,y,r] of [
        [0,66,-28,-12],[1,32,-24,0],[2,-3,-24,0],[3,-33,-34,19],[4,-62,-54,44],[5,-90,-86,63],
        [6,-96,-110,78],[7,-80,-113,80],[8,-47,-104,62],[9,4,-95,41],[10,53,-82,9],[11,81,-56,-16]
      ]) put(foot,mod(i+side*6,12),[base+x,y,r])
      const t=side*6
      keys('body',[t,-30,-134,15],[t+1,-31,-119,18],[t+2,-30,-123,17],[t+3,-28,-137,15],[t+4,-27,-148,13],[t+5,-28,-150,13])
      face(t,4,-161,-9,1,5,1)
      face(t+1,2,-157,-8,.91,5,.85)
      face(t+2,2,-155,-6,.96,5,.8)
      face(t+4,5,-163,-10,1,4,1)
      face(t+5,6,-165,-11,1,4,1)
      tilt('antenna',[t,-45],[t+2,-73],[t+4,-52],[t+5,-38])
      tilt('skirt',[t,1],[t+2,-11],[t+4,-4],[t+5,3])
      tilt('bow',[t,11,15],[t+2,-3,1],[t+4,9,17],[t+5,14,23])
    }
    keys('handL',[0,-117,-16,38],[1,-109,-3,26],[3,-43,14,-27],[5,16,-38,-65],[6,18,-48,-70],[7,11,-33,-65],[9,-45,11,-24],[11,-109,-6,29])
    keys('handR',[0,112,-54,14],[1,101,-44,12],[3,76,2,8],[5,23,12,2],[6,12,8,0],[7,24,10,2],[9,80,0,8],[11,111,-47,14])
    tilt('duster',[0,16],[2,28],[4,47],[6,52],[8,45],[10,25],[11,20])
  }
  return clip
}
