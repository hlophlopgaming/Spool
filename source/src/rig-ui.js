let rigView=false,weightBone='',brushRadius=48,brushValue=1,brushPos=null
const setupTool=()=>tool==='bone'||tool==='weight'
const rigFolded=new Set()
const isGoal=l=>l?.kind==='target'||!!limbSpec[l?.id]
const chainFor=id=>project.bones.find(b=>b.ik&&(b.id===id||b.parent===id||b.ik.target===id))
const boneLevel=l=>boneHierarchy(project).find(x=>x.l===l)?.depth||0
const outsideRig=l=>l&&!rigItem(l)
function switchRig(on,id) {
  pause();forgetKeys();rigView=on;showBones=on;bindNext=null
  tool='select';pinIndex=-1
  if(on)selected=id||(rigItem(active())?selected:project.bones[0]?.id||layerById('root')?.id||null)
  else if(extraBone(active())||!active())selected=project.layers.find(l=>l.id==='head')?.id||project.layers.at(-1)?.id||null
  if(selected&&!on)revealLayer(active())
  $('fields').scrollTop=$('layers').scrollTop=$('tracks').scrollTop=0
  refresh()
  ensureVisible('layers');ensureVisible('tracks')
}
function rigList(){
  const all=boneHierarchy(project),parents=new Set(all.map(({parent})=>parent))
  let skip=Infinity
  return all.filter(row=>{
    if(row.depth>skip)return false
    skip=rigFolded.has(row.l.id)?row.depth:Infinity
    row.branch=parents.has(row.l.id)
    return true
  })
}
function showBoneList(){
  $('layers').innerHTML=rigList().map(({l,depth,branch})=>{
    const goal=isGoal(l),ik=goal||l.ik
    return '<div class="layer boneRow'+(l.id===selected?' selected':'')+(l.locked?' locked':'')+(goal?' goal':'')+'" data-id="'+l.id+'" style="--nest:'+Math.min(58,depth*11)+'px">'+
      (branch?iconButton('foldBones',rigFolded.has(l.id)?'ChevronRight':'ChevronDown','Свернуть или раскрыть '+l.name,'class="folderArrow" aria-expanded="'+!rigFolded.has(l.id)+'"'):'<span class="indent"></span>')+
      '<button class="layerPick" data-do="layer" title="'+h(l.name)+' · '+l.id+'">'+I(goal?'Target':'Bone')+'<span class="layerName">'+h(l.name)+'</span></button>'+
      (l.smart?'<small class="rigBadge" title="'+smartTitle(l)+'">'+I('SlidersHorizontal')+'</small>':ik?'<small class="rigBadge">'+(goal?'Цель':l.ik.weight?'IK':'FK')+'</small>':'')+
      iconButton('lock',l.locked?'LockKeyhole':'LockKeyholeOpen',(l.locked?'Разблокировать ':'Заблокировать ')+l.name,'class="lock"')+'</div>'
  }).join('')||'<div class="emptyRig"><p>Нарисуйте первую кость. Потяните от её конца, чтобы создать цепь.</p><button class="secondary" data-do="drawBone">'+I('Bone')+'Нарисовать кость</button></div>'
}
function foldBones(b) {
  const id=b.closest('[data-id]').dataset.id
  if(!rigFolded.delete(id))rigFolded.add(id)
  if(active()&&!rigList().some(r=>r.l===active()))chooseLayer(id,false)
  renderLayers();renderTimeline()
}
function focusRig(id) {
  rigFolded.clear()
  switchRig(true,id)
  hidePanels()
}
function rigControls(l) {
  if(!l||!rigItem(l))return ''
  const b=l.kind==='bone',chain=chainFor(l.id),ik=chain?.ik
  const other=chain&&chain!==l,goal=ik?.target===l.id
  const cfg=b?'<div class="row stretch"><button class="secondary" data-do="boneSetup">'+I('Settings2')+'Исходная поза</button></div>':''
  const addIK=b&&!ik&&layerById(l.parent)?.kind==='bone'&&!chainFor(l.parent)
  if(!b&&!other)return ''
  const field=(t,content)=>'<label class="inlineField">'+t+content+'</label>'
  const chainUI=chain===l?
    '<div class="row stretch"><button class="secondary" data-do="toGoal">'+I('Target')+'К цели · '+h(layerById(ik.target).name)+'</button></div>'+
    '<div class="row">'+inputField('Влияние, %','ikMix',round(100*ik.weight),0,100)+
    field('Сгиб','<select id="ikBend">'+options({'1':'Вправо','-1':'Влево'},ik.bend)+'</select>')+'</div>'+
    '<label class="check"><input type="checkbox" id="ikStretch"'+(ik.stretch?' checked':'')+'>Растягивать до цели</label>'+
    '<p class="help">100 % — цель ведёт обе кости. 0 % — вращайте их по отдельности.</p>'+
    (!limbLink(l.id)?'<button class="secondary" data-do="removeIK">Убрать цель IK</button>':''):
    other?'<div class="row stretch"><button class="secondary" data-do="toIK">'+I('Spline')+'Настроить цепь IK</button></div>'+
      (goal?'<p class="help">Тяните мишень на холсте. Ключ записывается на эту дорожку.</p>':''):
    addIK?'<button class="secondary" data-do="newIK">'+I('Target')+'Создать цель IK</button>':''
  return '<section class="section rigProps">'+fieldHead(ik?goal?'Цель IK':'Цепь IK':'Кость',goal?'Target':'Bone')+
    (b?'<p class="help">'+h(l.parent?layerById(l.parent).name:'Холст')+' · '+round(l.length)+' пикс.</p>':'')+cfg+chainUI+
    (b&&!l.smart?'<div class="row stretch"><button data-do="newDriver" class="secondary">'+I('SlidersHorizontal')+'Сделать управляющей</button></div>':'')+'</section>'
}
function restFields(l) {
  const bone=l?.kind==='bone'
  if(layerById(bindNext))return '<section class="section rigProps">'+fieldHead('Кость для слоя','Bone')+'<strong>'+h(layerById(bindNext).name)+'</strong><p>Проведите от сустава к концу детали. Например, от плеча до локтя. Рисунок закрепится на новой кости.</p><p>Чтобы продолжить цепь, начните с конца другой кости. Shift отключает привязку к концу.</p><button class="secondary" data-tool="select">Отмена</button></section>'
  return '<section class="section rigProps">'+fieldHead('Построение','Bone')+
    '<p class="help">Потяните по холсту, чтобы создать кость. Начните с конца кости, чтобы продолжить цепь. Shift создаёт отдельную кость.</p>'+
    (bone?'<p>Выбрана кость «'+h(l.name)+'»</p><button data-do="boneSetup" class="secondary">'+I('Settings2')+'Изменить исходную позу</button>':'')+
    '<p class="help">На холсте исходная поза. Клавиша V вернёт инструмент выбора.</p>'+
    '<button class="primary" data-do="animateMode">К анимации</button></section>'
}
function boneSetup(){
  const l=active()
  if(l?.kind!=='bone'||locked())return
  const parents={'':'Холст'}
  for(const p of boneParents(project,l))parents[p.id]=p.name
  const fixed=limbLink(l.id)||l.ik
  const num=(name,id,val,lo=-100000,hi=100000)=>inputField(name,id,round(val),lo,hi).replace('type="number"','type="number" step="any"')
  modal({title:'Исходная поза кости',icon:'Bone',content:
    '<div class="row">'+nameField(l.name)+'</div><label class="inlineField">Родитель<select id="boneParent"'+(fixed?' disabled':'')+'>'+options(parents,l.parent||'')+'</select></label>'+
    '<div class="row">'+num('Начало X','boneX',l.base[0])+num('Начало Y','boneY',l.base[1])+'</div>'+
    '<div class="row">'+num('Длина, пикс.','boneLength',l.length,.1,32768)+num('Угол, °','boneAngle',l.base[2])+'</div>'+
    '<label class="check"><input id="boneLimited" type="checkbox"'+(l.limits?' checked':'')+'>Ограничить местный поворот</label>'+
    '<div class="row" id="boneLimits">'+num('Минимум, °','boneMin',l.limits?.[0]??-90,-360,360)+num('Максимум, °','boneMax',l.limits?.[1]??90,-360,360)+'</div>'+
    '<p class="help">Координаты заданы относительно родителя. Изменение исходной позы сдвигает ключи этой кости во всех клипах.</p>',
    init:()=>{
      const toggle=()=>$('boneLimits').hidden=!$('boneLimited').checked
      toggle();$('boneLimited').onchange=toggle
      $('boneParent').onchange=()=>{
        const old=restPose(project),parent=old[$('boneParent').value]?.world||atRest()
        const [x,y,a]=relativePose(parent,old[l.id].world)
        $('boneX').value=round(x);$('boneY').value=round(y);$('boneAngle').value=round(a)
      }
    },submit:()=>{
      const limits=$('boneLimited').checked?[+$('boneMin').value,+$('boneMax').value]:null
      if(limits&&limits[0]>limits[1])throw Error('Минимальный угол больше максимального.')
      return edit(()=>setBone(project,l,{name:textValue(),parent:$('boneParent').value||null,length:+$('boneLength').value,
        x:+$('boneX').value,y:+$('boneY').value,rotation:+$('boneAngle').value,limits}))
    }})
}
function newIK(){
  const b=active()
  if(b?.kind!=='bone'||b.ik)return
  if(edit(()=>{
    const goal=setIK(project,b,{},nodes)
    selected=goal.id;forgetKeys();tool='select';rigFolded.clear()
  })){ensureVisible('layers');ensureVisible('tracks')}
}
function detachIK(){
  const b=active()
  if(!b?.ik||locked())return
  confirmAction('Убрать IK?','Цель и её ключи во всех клипах будут удалены. Кости останутся.','Убрать',()=>edit(()=>removeIK(project,b)))
}
function deleteBone(){
  const b=active()
  if(b?.kind!=='bone'||locked()||limbLink(b.id))return
  if(controls(project).some(l=>l.parent===b.id||l.skin?.bones.includes(b.id)))return toast('Сначала отсоедините дочерние кости и рисунки.',true)
  confirmAction('Удалить кость?','Кость «'+b.name+'», её цель IK и их ключи будут удалены.','Удалить',()=>edit(()=>{
    removeBone(project,b);forgetKeys();selected=b.parent||project.bones[0]?.id||null
  }))
}
function boneMenu(anchor){
  const l=active(),chain=chainFor(l?.id)
  menu(anchor,[
    ['Bone','Нарисовать кость',()=>setTool('bone')],
    ['Settings2','Исходная поза',boneSetup,'',l?.kind!=='bone'||locked()],
    ['Target',chain?'К цели IK':'Создать цель IK',chain?()=>focusRig(chain.ik.target):newIK,'',!chain&&(l?.kind!=='bone'||layerById(l.parent)?.kind!=='bone'||!!chainFor(l.parent)||locked())],
    ['Pencil','Переименовать',()=>rename(l,'Название кости'),'',!l],
    ['Trash2','Удалить кость',deleteBone,'',l?.kind!=='bone'||!!limbLink(l?.id)||locked(),true]
  ])
}
function skinDialog(){
  const l=active()
  if(l?.kind!=='image'||locked())return
  const list=boneHierarchy(project).filter(({l})=>l.kind!=='target')
  if(!list.length)return toast('Сначала нарисуйте кости во вкладке «Скелет».')
  modal({title:'Привязка к сетке',icon:'Bone',ok:'Рассчитать веса',content:
    '<p class="help">Выберите кости, которые будут деформировать рисунок. Веса рассчитываются по расстоянию до них в исходной позе. Ручные веса и жёсткая привязка заменятся.</p>'+
    '<div id="members" class="scroller">'+list.map(({l:b,depth})=>'<label class="check" style="padding-left:'+Math.min(50,depth*11)+'px"><input type="checkbox" value="'+b.id+'"'+
      ((l.skin?l.skin.bones.includes(b.id):l.parent?l.parent===b.id:b.kind==='bone'&&!limbLink(b.id))?' checked':'')+'>'+I('Bone')+h(b.name)+'</label>').join('')+'</div>',
    submit:()=>{
      const ids=all('#members input:checked').map(e=>e.value)
      if(!ids.length)throw Error('Отметьте хотя бы одну кость.')
      if(edit(()=>bindSkin(project,l,ids))){
        weightBone=ids[0];brushRadius=Math.max(1,Math.round(Math.max(l.width,l.height)/7))
        setTool('weight')
      }else return false
    }})
}
function weightFields(l) {
  const s=l.skin
  if(!s.bones.includes(weightBone))weightBone=s.bones[0]
  return '<section class="section rigProps">'+fieldHead('Веса вершин','Grid2x2')+
    '<label class="inlineField">Кость<select id="weightBone">'+options(Object.fromEntries(s.bones.map(id=>[id,layerById(id).name])),weightBone)+'</select></label>'+
    '<div class="row">'+inputField('Радиус, пикс.','brushRadius',brushRadius,1,32768)+inputField('Вес, %','brushValue',round(brushValue*100),0,100)+'</div>'+
    '<div class="weightBar"></div><div class="weightLegend"><span>0 %</span><span>50 %</span><span>100 %</span></div>'+
    '<p class="help">'+(s.bones.length>1?'Красьте вершины на холсте. Shift стирает вес выбранной кости. Влияние остальных пересчитывается автоматически.':'Весь рисунок следует за одной костью. Выберите несколько костей для смешивания.')+'</p>'+
    '<div class="row stretch"><button class="secondary" data-do="skin">Перепривязать</button><button class="primary" data-tool="select">Готово</button></div></section>'
}
function skinFields(l) {
  if(!project.bones.length&&!l.skin&&!layerById('root'))return ''
  return '<section class="section rigProps">'+fieldHead('Скелет','Bone')+
    (l.skin?'<p class="help">Привязано костей · '+l.skin.bones.length+'</p><div class="row stretch"><button class="secondary" data-tool="weight">Править веса</button>'+
       '<button class="secondary" data-do="unskin">Отвязать</button></div>':
      '<button class="secondary" data-do="skin">'+I('Grid2x2')+'Привязать к сетке</button><p class="help">Для жёсткой детали выберите одну кость в поле «Родительский слой».</p>')+'</section>'
}
function changeRigField(el,l){
  const id=el.id,v=el.valueAsNumber
  if(id==='ikMix')edit(()=>l.ik.weight=v/100)
  if(id==='ikStretch')edit(()=>l.ik.stretch=el.checked)
  if(id==='ikBend')edit(()=>l.ik.bend=+el.value)
  if(id==='weightBone'){weightBone=el.value;paintStage()}
  if(id==='brushRadius')brushRadius=v
  if(id==='brushValue')brushValue=v/100
}
