// Пресеты хранят значения, ключи получают независимую копию.
const defaultLooks=[
  {name:'Покой',eyes:1,gaze:0,smile:0},
  {name:'Зажмуриться',eyes:0,gaze:0,smile:.5},
  {name:'Улыбка',eyes:1,gaze:5,smile:1}
]
const looksOf=pr=>pr.expressions??defaultLooks
const faceValues=p=>[p.eyes,p.gaze,p.smile]
function checkLooks(pr,list){
  assertFile(byID(pr,'face')?.kind==='ink','В проекте нет слоя мимики.')
  assertFile(Array.isArray(list)&&list.length<=64,'В библиотеке помещается до 64 выражений.')
  const names=new Set()
  for(const p of list){
    assertFile(p&&labelOK(p.name)&&p.name===p.name.trim()&&p.name.length<=48&&!names.has(p.name.toLowerCase()),'Дайте выражению уникальное название до 48 символов.')
    assertFile(inRange(p.eyes,0,1)&&inRange(p.gaze,-14,14)&&inRange(p.smile,0,1),'Проверьте параметры выражения.')
    names.add(p.name.toLowerCase())
  }
}
function storeLook(pr,prev,p){
  const list=looksOf(pr).slice()
  if(prev==null&&p)list.push(p)
  else{
    const i=list.findIndex(q=>q.name===prev)
    assertFile(i>=0,'Выражение не найдено.')
    if(p)list[i]=p
    else list.splice(i,1)
  }
  checkLooks(pr,list)
  pr.expressions=list
}
const canTimeEdit=(pr,l)=>l&&!l.hidden&&editable(pr,l)&&!ancestors(pr,l).some(a=>a.hidden)
function placeLook(pr,c,f,p){
  const l=byID(pr,'face')
  assertFile(canTimeEdit(pr,l),'Сначала покажите и разблокируйте слой мимики.')
  assertFile(validInt(f,0,c.frames-1),'Укажите кадр внутри клипа.')
  const v=sample(c.tracks.face,f,c.frames,l.base)
  v.splice(5,3,...faceValues(p))
  if(f&&!c.tracks.face?.length)setKey(c,'face',0,l.base)
  setKey(c,'face',f,v)
}
// План проверяется целиком до записи. Для предпросмотра копируем только затронутые дорожки.
function timeEdit(pr,c,items,offset,copy=false,swap=false){
  const selectedSet=new Set(items.map(({k})=>k))
  assertFile(items.length&&selectedSet.size===items.length&&Number.isInteger(offset),'Проверьте список ключей и сдвиг.')
  const changed=new Map(),result=[]
  for(const {id,k} of items){
    if(!changed.has(id)){
      const l=byID(pr,id)
      assertFile(canTimeEdit(pr,l),'Покажите и разблокируйте выбранные дорожки.')
      const keys=c.tracks[id]||[]
      changed.set(id,{l,keys:new Map(keys.map(a=>[a.f,a])),track:keys.filter(a=>copy||!selectedSet.has(a))})
    }
    const {l,keys,track}=changed.get(id),f=k.f+offset
    assertFile(k.v.length===l.base.length,'Изменилась структура слоя «'+l.name+'». Скопируйте ключи заново.')
    assertFile(copy||keys.get(k.f)===k,'Выбранный ключ уже изменился.')
    assertFile(validInt(f,0,c.frames-1),'Не помещается в клип. Выберите кадр ближе к середине.')
    const other=keys.get(f)
    if(other&&(copy||!selectedSet.has(other))){
      assertFile(swap&&!copy&&items.length===1,'Кадр '+(f+1)+' занят на дорожке «'+l.name+'». Выберите свободное место.')
      track[track.indexOf(other)]={...other,f:k.f}
    }
    const next={...k,f,v:copy?k.v.slice():k.v}
    track.push(next)
    result.push({id,k:next})
  }
  const tracks={...c.tracks}
  for(const [id,{track}] of changed)tracks[id]=track.sort((a,b)=>a.f-b.f)
  return {tracks,result}
}
// Каждый набор картинок — одна обычная дорожка переключаемой кости, общая для HTML и экспортёров.
function addFaceSet(pr,id,name,parts,parent){
  const b=addBone(pr,id,name,null,pr.width*.08,pr.height*(.14+.06*(pr.bones.filter(b=>b.faceSet).length%12)),pr.width*.05)
  b.faceSet=true
  setSmart(pr,b,{variants:[]})
  addLooks(pr,b,parts,parent)
  return b
}
function addLooks(pr,b,parts,parent){
  assertFile(b?.faceSet&&canTimeEdit(pr,b),'Нужна разблокированная дорожка мимики.')
  const list=b.smart.variants
  assertFile(Array.isArray(parts)&&parts.length&&parts.length+list.length<=64,'Выберите рисунки. На дорожке помещается до 64 выражений.')
  const used=new Set(pr.bones.flatMap(l=>l.smart?.variants?.flatMap(v=>v.members)||[]))
  const names=new Set(list.map(q=>q.name))
  for(const part of parts){
    const l=byID(pr,part)
    assertFile(l?.kind==='image'&&!used.has(l.id)&&canTimeEdit(pr,l),'Выберите разные видимые рисунки, свободные от других переключателей.')
    used.add(l.id)
    if(parent!=null){
      assertFile(!parts.includes(parent)&&!l.skin,'Используйте отдельную родительскую деталь.')
      reparent(pr,l,parent,restPose(pr))
    }
    const source=l.name.replace(/^\d+[-_. ]+/,'').trim()||l.name
    let name=source,index=2
    while(names.has(name))name=source.slice(0,64)+' '+index++
    names.add(name)
    const angle=list.length?list.at(-1).angle+5:0
    assertFile(angle<=360,'Нет свободного угла. Проверьте пороги в Vitruvian Bones.')
    list.push({name,angle,members:[l.id]})
  }
  fitLookLimits(b)
}
function fitLookLimits(b){
  const list=b.smart.variants
  b.limits=[Math.min(0,list[0].angle),Math.max(5,list.at(-1).angle)]
}
function placeVariant(pr,c,b,name,f,span){
  const part=b?.smart?.variants?.find(p=>p.name===name)
  assertFile(b?.faceSet&&part&&canTimeEdit(pr,b),'Выберите выражение на доступной дорожке мимики.')
  assertFile(validInt(f,0,c.frames-1),'Кадр вне клипа.')
  const track=c.tracks[b.id],before=sample(track,f,c.frames,b.base),empty=!track?.length
  if(span!==undefined){
    assertFile(validInt(span,1,c.frames-1)&&f+span<c.frames,'Не хватает кадров для возврата. Выберите более ранний кадр.')
    assertFile(!track?.some(k=>k.f>f&&k.f<=f+span),'В отрезке уже есть ключ. Выберите другой кадр.')
    assertFile(activeVariant(b.smart.variants,before[2])!==part,'Выберите другое выражение для короткой смены.')
    setKey(c,b.id,f+span,before,'hold')
  }
  if(f&&empty)setKey(c,b.id,0,b.base,'hold')
  const v=before.slice()
  v[2]=part.angle
  setKey(c,b.id,f,v,'hold')
}
