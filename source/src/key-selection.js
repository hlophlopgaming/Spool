let markedKeys=[],keyAnchor=null
function forgetKeys(){
  keyAnchor=null
  if(!markedKeys.length)return
  markedKeys=[];renderTimeline()
}
function pruneKeys(){
  const c=current()
  keyAnchor=null
  if(!markedKeys.length)return
  const keys=new Set(Object.values(c.tracks).flat())
  markedKeys=markedKeys.filter(({id,k})=>keys.has(k)&&!locked(layerById(id)))
  if(!markedKeys.some(x=>x.id===selected))markedKeys=[]
}
function pickKeys(items,lead){
  startAnimating();pause();keyAnchor=null;blinkFocus=false
  markedKeys=items
  $('fields').scrollTop=0
  if(items.length) {
    const id=lead?.id||(items.some(item=>item.id===selected)?selected:items.at(-1).id)
    if(id!==selected)pinIndex=-1
    selected=id;allFrames=false
    if(lead)frame=lead.k.f
    if(!compact.matches)document.body.classList.remove('hideRight')
  }
  nodes=poseAt(project,current(),frame)
  if(items.length){
    if(extraBone(active()))rigView=showBones=true
    if(outsideRig(active())&&rigView)rigView=showBones=false
    if(rigView&&!rigList().some(row=>row.l===active()))rigFolded.clear()
    if(!rigView)revealLayer(active())
    renderLayers()
  }
  for(const row of all('.layer',$('layers')))row.classList.toggle('selected',row.dataset.id===selected)
  ensureVisible('layers')
  renderTimeline();renderFields();syncFields();updateTools();paintStage();keepTimeVisible()
}
function togglePick(id,f) {
  if(locked(layerById(id)))return toast('Слой скрыт или заблокирован.')
  const k=keyAt(current(),id,f)
  if(!k)return
  const item={id,k},list=markedKeys.slice()
  if(!list.length&&keyAnchor&&keyAnchor.k!==k&&keyAnchor.k.f===frame&&keyAnchor.id===selected)list.push(keyAnchor)
  const i=list.findIndex(e=>e.k===k)
  if(i<0)list.push(item)
  else list.splice(i,1)
  pickKeys(list,i<0?item:list.at(-1))
}
function pickAll(whole=false) {
  const layers=whole?controls(project):[active()]
  const list=layers.filter(l=>!locked(l)).flatMap(l=>(current().tracks[l.id]||[]).map(k=>({id:l.id,k})))
  if(!list.length)return toast('Нет доступных ключей. Проверьте видимость и блокировку слоёв.')
  pickKeys(list)
}
function clearPicked(){pickKeys([])}
function selectionMenu(b) {
  menu(b,[
    ['Diamond','Выбрать ключи слоя',()=>pickAll(),'Ctrl A',locked()],
    ['Layers','Выбрать все ключи клипа',()=>pickAll(true),'Ctrl Shift A'],
    ...(markedKeys.length?[null,
      ['Copy','Скопировать ключи',copyTimeKeys,'Ctrl C'],
      ['ArrowLeft','На кадр раньше',()=>shiftTimeKeys(-1),'Alt ←'],
      ['ArrowRight','На кадр позже',()=>shiftTimeKeys(1),'Alt →'],
      ['Timer','Смотреть выделенный отрезок',()=>setSpan([Math.min(...markedKeys.map(q=>q.k.f)),Math.max(...markedKeys.map(q=>q.k.f))])],
      ['Trash2','Удалить выбранные ключи',deleteTimeKeys,'Del',false,true]]:[]),
    null,['X','Снять выделение',clearPicked,'Esc',!markedKeys.length]
  ])
}
function batchFields(l) {
  const ids=new Set(markedKeys.map(x=>x.id)),one=ids.size===1
  const frames=markedKeys.map(x=>x.k.f+1).sort((a,b)=>a-b)
  const description=one?h(l.name)+' · '+(frames.length<=7?frames.join(', '):'кадры '+frames[0]+'…'+frames.at(-1)):'Дорожек в выделении · '+ids.size
  const extra=one&&l.id==='face'?prop('Глаза',5,0,100,'%',100)+prop('Взгляд',6,-14,14,'',1,false,.5)+prop('Улыбка',7,0,100,'%',100):
    one&&l.id==='bow'?prop('Взмах',5,-75,75,'°'):
    one&&l.pins?.[pinIndex]&&!l.pins[pinIndex].fixed?'<p class="help">Точка '+(pinIndex+1)+'</p>'+xyFields(5+2*pinIndex):''
  return '<div class="selectionHead"><div class="row">'+I('SquareDashedMousePointer')+'<strong>Выбрано ключей</strong><span class="counter">'+markedKeys.length+'</span><div class="push"></div>'+
    iconButton('clearPicked','X','Снять выделение · Esc')+'</div><p>'+description+'</p></div>'+
    '<section class="section">'+fieldHead('Общие свойства','Move')+
    '<label class="block">Положение, пикс.</label>'+xyFields()+
    prop('Поворот',2,-180,180,'°',1,true)+prop('Масштаб',3,.1,300,'%',100,true,.1)+
    prop('Непрозрачность',4,0,100,'%',100,true)+extra+
    '<label class="inlineField batchEase">Интерполяция<select id="ease"><option disabled value="">Разные</option>'+options(easing,'')+'</select></label>'+
    '<p class="help">Прочерк означает разные значения. Новое значение применится ко всем выделенным ключам.</p></section>'+
    '<section class="section">'+fieldHead('Выделение','SquareDashedMousePointer')+
    '<button class="secondary" data-do="pickTrack">Все ключи слоя</button><button class="secondary" data-do="pickClip">Все ключи клипа</button>'+
    '<p class="help">Shift + щелчок добавляет или убирает ключ. Esc снимает выделение. Метки моргания остаются на месте.</p></section>'
}
function setMarkedProperty(index,value){
  for(const {k} of markedKeys) {
    if(index==='ease')k.ease=value
    else k.v[index]=value
  }
}
