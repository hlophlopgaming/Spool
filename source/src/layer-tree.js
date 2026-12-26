const collapsed=new Set(project.layers.some(l=>l.id==='palm'&&l.kind==='ink')?['wave']:[])
function layerRows(){
  if(rigView)return rigList().map(row=>row.l)
  return frontLayers().sort((a,b)=>Number(b.id==='root')-Number(a.id==='root'))
    .filter(l=>!ancestors(project,l).some(g=>collapsed.has(g.id)))
}
function revealLayer(l) {
  let changed=false
  for(const g of ancestors(project,l))if(collapsed.delete(g.id))changed=true
  return changed
}
function folderArrow(l) {
  const closed=collapsed.has(l.id)
  return iconButton('fold',closed?'ChevronRight':'ChevronDown',(closed?'Раскрыть ':'Свернуть ')+l.name,
    'class="folderArrow" aria-expanded="'+!closed+'"')
}
function foldGroup(b){
  const g=layerById(b.closest('[data-id]').dataset.id)
  if(!collapsed.delete(g.id)){
    collapsed.add(g.id)
    if(active()&&ancestors(project,active()).includes(g))chooseLayer(g.id,false)
  }
  renderLayers();renderTimeline()
}
function folderOptions(l) {
  const labels={'':'Верхний уровень'}
  for(const group of frontLayers())if(group.kind==='folder'&&group!==l) {
    const outer=ancestors(project,group)
    if(outer.includes(l)||group.id!==l?.folder&&(group.locked||outer.some(p=>p.locked)))continue
    labels[group.id]='　'.repeat(outer.length)+group.name
  }
  return labels
}
function folderField(l) {
  if(!movable(l))return ''
  return '<div class="folderInfo"><label>Группа<select id="folder">'+options(folderOptions(l),l.folder||'')+'</select></label>'+
    (l.kind==='folder'?'<p class="help">Изменения группы действуют на всё содержимое. Ctrl или ⌘ и перетаскивание двигают группу.</p>'+
    '<div class="row stretch"><button class="secondary" data-do="newFolder">'+I('FolderPlus')+'Вложить</button><button class="secondary" data-do="ungroup">Разгруппировать</button></div>':'')+'</div>'
}
function folderDialog(){
  const l=active(),id=unusedId('folder',controls(project))
  const parent=l?.kind==='folder'&&!locked(l)?l.id:l?.folder||''
  modal({title:'Новая группа',icon:'FolderPlus',ok:'Создать',content:
    nameField('Группа '+id.slice(6))+
    '<div class="row"><label class="inlineField">Вложить в<select id="groupParent">'+options(folderOptions(null),parent)+'</select></label></div>'+
    '<h3 class="includeTitle">Включить в группу</h3><div id="members" class="scroller"></div>'+
    '<p class="help">Можно создать пустую группу и перетащить в неё слои позже.</p>',
    init:()=>{
      function refreshMembers(){
        const items=frontLayers().filter(p=>movable(p)&&(p.folder||'')===$('groupParent').value)
        $('members').innerHTML=items.map(p=>'<label class="check"><input type="checkbox" value="'+p.id+'"'+(p===l&&!locked(p)?' checked':'')+(locked(p)?' disabled':'')+'>'+layerThumb(p)+'<span class="ellipsis">'+h(p.name)+'</span></label>').join('')||'<p class="help">Здесь пока нет слоёв.</p>'
        drawThumbs($('members'))
      }
      $('groupParent').onchange=refreshMembers;refreshMembers()
    },
    submit:()=>{
      const children=all('#members input:checked').map(el=>layerById(el.value))
      const name=textValue(),parent=$('groupParent').value||null
      const pivot=children.length?[0,1].map(i=>round(children.reduce((sum,l)=>sum+nodes[l.id].raw[i],0)/children.length)):undefined
      const ok=edit(()=>{
        const folder=createFolder(project,id,name,parent,children,pivot)
        revealLayer(folder);collapsed.delete(id)
        forgetKeys();selected=id;pinIndex=-1;tool='select';$('fields').scrollTop=0
      })
      if(ok){ensureVisible('layers');ensureVisible('tracks')}
      return ok
    }})
}
function ungroup(){
  const l=active()
  if(l?.kind!=='folder'||locked(l))return
  const msg='Содержимое «'+l.name+'» перейдёт на уровень выше. Ключи самих слоёв сохранятся. Свойства и ключи группы будут удалены.'
  confirmAction('Разгруппировать?',msg,'Разгруппировать',()=>edit(()=>{
    const first=frontLayers().find(p=>p.folder===l.id)
    selected=first?.id||l.folder||null;forgetKeys()
    dissolveFolder(project,l);collapsed.delete(l.id)
  }))
}
function moveLayer(l,parent,relative=null,above=true) {
  if(!movable(l)||!editable(project,l))return
  if(parent&&!editable(project,layerById(parent)))return toast('Группа заблокирована.')
  const ok=edit(()=>{
    placeLayer(project,l,parent,relative,above)
    revealLayer(l);forgetKeys();selected=l.id;pinIndex=-1
  })
  if(ok){ensureVisible('layers');ensureVisible('tracks')}
}
let movingLayer=null,drop=null
const layers=$('layers')
function clearLayerDrag(){
  if(drop)drop.row.classList.remove('dropBefore','dropAfter','dropInside')
  drop=null
}
layers.ondragstart=e=>{
  const row=e.target.closest('.layer')
  if(!row)return
  const l=layerById(row.dataset.id)
  if(!movable(l)||!editable(project,l)){e.preventDefault();return}
  movingLayer=l;e.dataTransfer.setData('text/plain',l.name);e.dataTransfer.effectAllowed='move'
}
layers.ondragover=e=>{
  if(!movingLayer)return
  let row=e.target.closest('.layer')
  clearLayerDrag()
  if(!row)return
  if(row.dataset.id==='face')row=layers.querySelector('[data-id="head"]')
  const ref=layerById(row.dataset.id),r=row.getBoundingClientRect()
  if(ref===movingLayer||ancestors(project,ref).includes(movingLayer))return
  const fraction=(e.clientY-r.top)/r.height
  const inside=ref.kind==='folder'&&fraction>.23&&fraction<.77
  const relative=inside||ref.id==='root'?null:ref,above=fraction<.5
  const parent=inside?ref.id:ref.folder||null
  e.preventDefault()
  drop={row,relative,parent,above}
  row.classList.add(inside?'dropInside':above&&relative?'dropBefore':'dropAfter')
}
layers.ondragleave=e=>{if(!layers.contains(e.relatedTarget))clearLayerDrag()}
layers.ondrop=e=>{
  if(!movingLayer)return
  e.preventDefault()
  const l=movingLayer,d=drop
  movingLayer=null;clearLayerDrag()
  if(d)moveLayer(l,d.parent,d.relative,d.above)
}
layers.ondragend=()=>{movingLayer=null;clearLayerDrag()}
