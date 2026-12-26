// folder управляет стопкой и общей трансформацией. parent остаётся связью рига.
const drawable=l=>l.kind==='ink'||l.kind==='image'
const movable=l=>l&&!extraBone(l)&&l.id!=='root'&&l.id!=='face'
const editable=(pr,l)=>!l.locked&&!ancestors(pr,l).some(g=>g.locked)
const folderOf=(pr,l)=>(l.id==='face'?pr.layers.find(x=>x.id==='head'):l)?.folder||null
function ancestors(pr,l) {
  const chain=[]
  let id=folderOf(pr,l)
  while(id) {
    const folder=pr.layers.find(x=>x.id===id)
    assertFile(folder?.kind==='folder'&&folder!==l&&!chain.includes(folder),'Группа не может быть вложена в саму себя.')
    chain.push(folder)
    id=folder.folder
  }
  return chain
}
function arrange(pr) {
  const byParent=new Map(),root=pr.layers.find(l=>l.id==='root'),face=pr.layers.find(l=>l.id==='face')
  for(const l of pr.layers)if(movable(l)){
    const id=l.folder||null
    if(!byParent.has(id))byParent.set(id,[])
    byParent.get(id).push(l)
  }
  const ordered=root?[root]:[]
  function visit(id) {
    for(const l of byParent.get(id)||[]) {
      if(l.kind==='folder')visit(l.id)
      ordered.push(l)
      if(l.id==='head')ordered.push(face)
    }
  }
  visit(null)
  assertFile(ordered.length===pr.layers.length,'Проверьте вложенность групп.')
  pr.layers=ordered
}
function placeLayer(pr,l,folder,relative=null,above=true) {
  assertFile(movable(l),'Мимика перемещается вместе с головой.')
  if(folder){
    const target=pr.layers.find(p=>p.id===folder)
    assertFile(target?.kind==='folder'&&target!==l&&!ancestors(pr,target).includes(l),'Нельзя переместить группу внутрь себя.')
  }
  assertFile(!relative||movable(relative)&&relative!==l&&(relative.folder||null)===(folder||null),'Выберите соседний слой в этой группе.')
  l.folder=folder||null
  const list=pr.layers.filter(p=>p!==l)
  list.splice(relative?list.indexOf(relative)+Number(above):list.length,0,l)
  pr.layers=list
  arrange(pr)
}
function createFolder(pr,id,name,parent=null,children=[],pivot=[pr.width/2,pr.height/2]){
  assertFile(idOK(id)&&!rig.some(r=>r[0]===id)&&!byID(pr,id)&&labelOK(name),'Проверьте имя или идентификатор группы.')
  assertFile(!parent||pr.layers.some(l=>l.id===parent&&l.kind==='folder'),'Группа не найдена.')
  assertFile(Array.isArray(pivot)&&pivot.length===2&&pivot.every(Number.isFinite),'Укажите две координаты центра группы.')
  assertFile(new Set(children).size===children.length&&children.every(l=>movable(l)&&l.id!==parent),'Проверьте список слоёв группы.')
  const group={id,name,parent:null,kind:'folder',folder:parent,base:atRest(...pivot)}
  const index=pr.layers.findLastIndex(l=>children.includes(l)&&(l.folder||null)===parent)
  pr.layers.splice(index<0?pr.layers.length:index+1,0,group)
  for(const l of children)l.folder=id
  arrange(pr)
  return group
}
function dissolveFolder(pr,group) {
  assertFile(group?.kind==='folder','Выберите группу слоёв.')
  forgetSmartTarget(pr,group.id,pr.layers.filter(l=>l.folder===group.id).map(l=>l.id))
  for(const l of pr.layers)if(l.folder===group.id)l.folder=group.folder||null
  for(const c of pr.clips)delete c.tracks[group.id]
  pr.layers.splice(pr.layers.indexOf(group),1)
  arrange(pr)
}
function inFolder(world,pivot,v){
  return compose(world,[v[0]-pivot[0],v[1]-pivot[1],v[2],v[3],v[4]])
}
function hierarchy(pr){
  return pr.layers.map(l=>({
    id:l.id,name:l.name,kind:l.kind,folder:folderOf(pr,l),parent:l.parent,
    hidden:!!l.hidden,locked:!!l.locked,
    ...(l.kind==='folder'?{pivot:l.base.slice(0,2)}:{})
  }))
}
