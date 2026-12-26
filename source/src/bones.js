// Дополнительные кости и цели делят формат дорожек с рисунками, но не входят в стопку.
const controls=pr=>pr.layers.concat(pr.bones||[])
const rigItem=l=>l&&['ink','group','bone','target'].includes(l.kind)
const extraBone=l=>l?.kind==='bone'||l?.kind==='target'
const byID=(pr,id)=>pr.layers.find(l=>l.id===id)||pr.bones?.find(l=>l.id===id)
const baseClip={frames:1,fps:24,tracks:{}}
const restPose=pr=>poseAt(pr,baseClip,0,true)
const angleDelta=a=>mod(a+180,360)-180
const direction=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])/rad
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const tipOf=n=>point(n.world,n.layer.length,0)
const links=[
  ['handL','upperArmL','forearmL','Ближнее плечо','Ближнее предплечье',-41,-53,43,-1],
  ['handR','upperArmR','forearmR','Дальнее плечо','Дальнее предплечье',39,-53,43,-1],
  ['footL','thighL','shinL','Ближнее бедро','Ближняя голень',-17,5,57,1],
  ['footR','thighR','shinR','Дальнее бедро','Дальняя голень',17,5,57,1]
]
const limbSpec=Object.fromEntries(links.map(l=>[l[0],l]))
const limbLink=id=>links.find(v=>v[1]===id||v[2]===id)
function initializeBones(pr) {
  pr.bones=[]
  if(!pr.layers.some(l=>l.id==='body'&&l.kind==='ink'))return
  const pose=restPose(pr),body=pose.body.world
  for(const [end,upper,lower,top,bottom,x,y,len,bend] of links){
    const [a,m,b]=joints(body,pose[end].world,end.endsWith('R'),bend<0)
    const r=direction(a,m)
    pr.bones.push({id:upper,name:top,kind:'bone',parent:'body',base:atRest(x,y,angleDelta(r-body[2])),length:len},
      {id:lower,name:bottom,kind:'bone',parent:upper,base:atRest(len,0,angleDelta(direction(m,b)-r)),length:len,
        ik:{target:end,bend,weight:1,stretch:true}})
  }
}
function boneParents(pr,bone) {
  return controls(pr).filter(p=>{
    if(!rigItem(p)||p.kind==='target')return false
    for(let a=p;a;a=byID(pr,a.parent))if(a===bone)return false
    return true
  })
}
function addBone(pr,id,name,parent,x,y,length,angle=0) {
  assertFile(idOK(id)&&!byID(pr,id)&&!rig.some(r=>r[0]===id)&&labelOK(name),'Проверьте имя и ID кости.')
  const p=byID(pr,parent)
  assertFile(!parent||rigItem(p)&&p.kind!=='target','Выберите родительскую кость.')
  const b={id,name,kind:'bone',parent:parent||null,base:atRest(x??p?.length??0,y??0,angle),length}
  pr.bones.push(b)
  return b
}
function setBone(pr,b,o) {
  assertFile(b?.kind==='bone'&&editable(pr,b),'Выберите разблокированную кость.')
  if(Object.hasOwn(o,'parent')&&o.parent!==b.parent){
    assertFile(!limbLink(b.id)&&!b.ik,'Сначала отсоедините IK. Родитель встроенной цепи закреплён.')
    assertFile(o.parent===null||boneParents(pr,b).some(p=>p.id===o.parent),'Недопустимый родитель кости.')
    reparent(pr,b,o.parent,restPose(pr))
  }
  if(o.name!==undefined)b.name=o.name
  if(o.limits===null)delete b.limits
  else if(o.limits!==undefined)b.limits=o.limits
  if(o.length!==undefined){
    for(const child of pr.bones)if(child.parent===b.id&&Math.abs(child.base[0]-b.length)<.001&&Math.abs(child.base[1])<.001){
      for(const v of layerValues(pr,child))v[0]+=o.length-b.length
    }
    b.length=o.length
  }
  for(const [i,key] of ['x','y','rotation'].entries())if(o[key]!==undefined){
    const delta=o[key]-b.base[i]
    for(const v of layerValues(pr,b))v[i]+=delta
  }
}
function setIK(pr,b,o,pose) {
  assertFile(b?.kind==='bone'&&editable(pr,b),'Выберите нижнюю кость цепи.')
  const upper=byID(pr,b.parent)
  assertFile(upper?.kind==='bone'&&editable(pr,upper),'Нужна цепь из двух разблокированных костей.')
  if(!b.ik) {
    const id=o.target||unusedId('goal',controls(pr))
    assertFile(idOK(id)&&!byID(pr,id)&&!rig.some(r=>r[0]===id),'Задайте свободный ID для цели IK.')
    const end=tipOf(pose[b.id])
    pr.bones.push({id,name:('Цель · '+b.name).slice(0,64),kind:'target',parent:null,base:atRest(...end)})
    b.ik={target:id,bend:angleDelta(pose[b.id].world[2]-pose[upper.id].world[2])<0?-1:1,weight:1,stretch:false}
  }
  assertFile(o.target===undefined||o.target===b.ik.target,'У этой цепи уже есть цель.')
  for(const k of ['bend','weight','stretch'])if(o[k]!==undefined)b.ik[k]=o[k]
  return byID(pr,b.ik.target)
}
function removeIK(pr,b){
  assertFile(b?.ik&&!limbLink(b.id),'У встроенной цепи можно отключить IK, задав влияние 0 %.')
  const id=b.ik.target
  forgetSmartTarget(pr,id)
  delete b.ik
  pr.bones=pr.bones.filter(p=>p.id!==id)
  for(const c of pr.clips)delete c.tracks[id]
}
function removeBone(pr,b) {
  assertFile(b?.kind==='bone'&&!limbLink(b.id)&&editable(pr,b),'Эту кость удалить нельзя.')
  assertFile(!controls(pr).some(n=>n.parent===b.id||n.skin?.bones.includes(b.id)),'Сначала отсоедините дочерние кости и рисунки.')
  if(b.ik)removeIK(pr,b)
  forgetSmartTarget(pr,b.id)
  pr.bones.splice(pr.bones.indexOf(b),1)
  for(const c of pr.clips)delete c.tracks[b.id]
}
function boneHierarchy(pr) {
  const result=[]
  const list=controls(pr).filter(rigItem)
  const children=new Map()
  for(const l of list){
    const parent=limbSpec[l.id]?.[2]??l.parent
    if(!children.has(parent))children.set(parent,[])
    children.get(parent).push(l)
  }
  function visit(parent,depth){
    for(const l of children.get(parent)||[]){
      result.push({l,parent,depth})
      visit(l.id,depth+1)
    }
  }
  if(children.has(null))children.get(null).sort((a,b)=>Number(!!b.smart)-Number(!!a.smart))
  visit(null,0)
  return result
}
function validateBones(pr,ids,values){
  assertFile(Array.isArray(pr.bones)&&pr.bones.length<=160,'Слишком много костей или целей.')
  const occupied=new Set(),goals=new Set()
  for(const b of pr.bones){
    assertFile(extraBone(b)&&idOK(b.id)&&!ids.has(b.id)&&labelOK(b.name)&&!rig.some(r=>r[0]===b.id)&&b.folder==null,'Некорректная кость или повтор ID.')
    assertFile(b.parent===null||idOK(b.parent))
    values(b.base,5)
    if(b.kind==='target')assertFile(!b.ik&&b.parent===null&&!b.limits)
    else assertFile(inRange(b.length,.1,32768),'Длина кости должна быть положительной.')
    if(b.limits!==undefined)assertFile(Array.isArray(b.limits)&&b.limits.length===2&&b.limits.every(x=>inRange(x,-360,360))&&b.limits[0]<=b.limits[1],'Проверьте пределы вращения.')
    ids.set(b.id,b)
  }
  if(ids.has('body'))for(const [end,a,b] of links){
    assertFile(ids.get(a)?.parent==='body'&&ids.get(b)?.parent===a&&ids.get(b)?.ik?.target===end,'Повреждена цепь Клёпы.')
  }
  for(const b of pr.bones){
    const p=ids.get(b.parent)
    assertFile(!b.parent||rigItem(p)&&p.kind!=='target','Укажите родительскую кость.')
    if(!b.ik)continue
    const {target,bend,weight,stretch}=b.ik
    assertFile(p?.kind==='bone'&&!occupied.has(p.id)&&!occupied.has(b.id),'Каждая кость может участвовать в одной цепи IK.')
    assertFile((ids.get(target)?.kind==='target'||ids.get(target)?.kind==='ink'&&limbSpec[target]?.[2]===b.id)&&!goals.has(target)&&
      [1,-1].includes(bend)&&inRange(weight,0,1)&&typeof stretch==='boolean','Проверьте цель и параметры IK.')
    occupied.add(b.id);occupied.add(p.id);goals.add(target)
  }
  assertFile(pr.bones.every(b=>b.kind!=='target'||goals.has(b.id)),'Найдена цель без цепи IK.')
  for(const l of pr.layers)if(l.skin!==undefined)validateSkin(l,ids)
}
function angleLimit(b,angle) {
  if(!b.limits||inRange(angle,...b.limits))return angle
  const [lo,hi]=b.limits,center=(lo+hi)/2
  return clamp(center+angleDelta(angle-center),lo,hi)
}
// Решается по треугольнику цель – плечо – локоть. Длины звеньев могут различаться.
function solvePair(a,b,g) {
  const {weight:w,bend,stretch}=b.layer.ik,goal=g.world.slice()
  g.goal=goal
  const lenA=a.layer.length*a.world[3],lenB=b.layer.length*b.world[3]
  const d=Math.max(1e-6,dist(a.world,goal))
  const ratio=stretch?Math.max(1,d/(lenA+lenB)):1
  const x=lenA*ratio,y=lenB*ratio,reach=Math.max(1e-6,clamp(d,Math.abs(x-y),x+y))
  const theta=direction(a.world,goal),cos=clamp((x*x+reach*reach-y*y)/(2*x*reach),-1,1)
  const alpha=theta-bend*Math.acos(cos)/rad
  const beta=bend*Math.acos(clamp((reach*reach-x*x-y*y)/(2*x*y),-1,1))/rad
  const q=a.world[2]-angleLimit(a.layer,a.v[2])
  const mix=(n,t)=>angleLimit(n.layer,n.v[2]+w*angleDelta(t-n.v[2]))
  a.world[2]=q+mix(a,alpha-q)
  a.world[3]*=1+(ratio-1)*w
  const rot=mix(b,beta)
  const u=b.v[0]+w*(a.layer.length-b.v[0]),v=b.v[1]*(1-w)
  b.raw=b.world=compose(a.world,[u,v,rot,b.v[3],b.v[4]])
  if(g.layer.kind==='target')return
  const end=tipOf(b)
  if(dist(end,goal)<.0001)return
  const basis=g.folder?.world
  const [dx,dy]=basis?local([0,0,basis[2],basis[3]],end[0]-goal[0],end[1]-goal[1]):[end[0]-goal[0],end[1]-goal[1]]
  g.raw[0]+=dx;g.raw[1]+=dy
  if(basis){g.world[0]=end[0];g.world[1]=end[1]}
}
function solveTransforms(pr,clip,f,plan=null,plain=false) {
  const nodes=Object.create(null),pairs=Object.create(null)
  for(const layer of controls(pr)){
    nodes[layer.id]={layer,v:sample(clip.tracks[layer.id],f,clip.frames,layer.base)}
    if(layer.ik)for(const id of [layer.id,layer.parent,layer.ik.target])pairs[id]=layer
  }
  if(!plain&&clip!==baseClip&&pr.bones?.some(b=>b.smart))solveSmart(pr,nodes,clip,f)
  function place(n) {
    const l=n.layer,v=n.v,p=l.parent?solve(nodes[l.parent]):null
    let pose=v
    if(l.limits){pose=v.slice();pose[2]=angleLimit(l,v[2])}
    n.raw=p?compose(l.kind==='bone'?p.world:p.raw,pose):pose.slice(0,5)
    if(l.hidden||n.inactive)n.raw[4]=0
    const folder=nodes[l.id==='face'?nodes.head.layer.folder:l.folder]
    n.folder=folder
    n.world=folder?inFolder(solve(folder).world,folder.layer.base,n.raw):n.raw
    if(plan)plan.push(l.id)
  }
  function solve(n) {
    if(n.world)return n
    const b=pairs[n.layer.id]
    if(b){
      const top=nodes[b.parent],bottom=nodes[b.id],goal=nodes[b.ik.target]
      place(top);place(bottom);place(goal)
      solvePair(top,bottom,goal)
      if(plan)plan.push([b.parent,b.id,b.ik.target])
    }else place(n)
    return n
  }
  for(const n of Object.values(nodes))solve(n)
  return nodes
}
