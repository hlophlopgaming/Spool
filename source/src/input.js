const popup=$('popup'),mobile=matchMedia('(max-width:735px)'),compact=matchMedia('(max-width:969px)')
function guard(fn){return (...args)=>{try{Promise.resolve(fn(...args)).catch(e=>toast(e.message,true))}catch(e){toast(e.message,true)}}}
function hidePopup(){popup.hidden=true;popup.replaceChildren()}
function hidePanels(){
  document.body.classList.remove('showLeft','showRight')
  $('shade').hidden=true
}
function panel(side) {
  if(side==='Right'&&!compact.matches){document.body.classList.toggle('hideRight');return}
  const cls='show'+side,open=document.body.classList.contains(cls)
  hidePanels()
  if(!open){document.body.classList.add(cls);$('shade').hidden=false}
}
function menu(anchor,items) {
  hidePopup()
  for(const item of items) {
    if(!item){popup.append(document.createElement('hr'));continue}
    const [icon,label,run,shortcut,disabled,danger]=item
    const b=document.createElement('button')
    b.innerHTML=I(icon)+h(label)+'<div class="push"></div>'+(shortcut?'<small>'+h(shortcut)+'</small>':'')
    b.disabled=!!disabled;b.setAttribute('role','menuitem')
    if(danger)b.className='danger'
    b.onclick=guard(()=>{hidePopup();return run()})
    popup.append(b)
  }
  const rect=anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:anchor.clientX,top:anchor.clientY,bottom:anchor.clientY}
  popup.hidden=false;popup.style.left='0px';popup.style.top='0px'
  const w=popup.offsetWidth,ht=popup.offsetHeight
  popup.style.left=clamp(rect.left,7,innerWidth-w-7)+'px'
  popup.style.top=clamp(rect.bottom+ht+10>innerHeight?rect.top-ht-5:rect.bottom+5,6,innerHeight-ht-6)+'px'
  popup.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
}
function fileMenu(b) {
  menu(b,[
    ['FilePlus2','Новый проект',newDialog],
    ['FolderOpen','Открыть проект',()=>$('projectFile').click(),'Ctrl O'],
    ['Save','Сохранить проект',saveProject,'Ctrl S'],
    ['History','Открыть черновик',async()=>{const pr=structuredClone(latestDraft.project);await prepareProject(pr);replaceProject(pr,true)},latestDraft?new Date(latestDraft.date).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'}):'',!latestDraft],
    ['Pencil','Переименовать',()=>rename(project,'Название проекта')],null,
    ['ImagePlus','Добавить рисунок',()=>$('imageFile').click(),'Ctrl I'],
    ['Image','Кадр как рисунок',snapshotDialog,'',!active()],
    ['Download','Экспорт',exportDialog,'Ctrl E'],null,
    ['Sparkles','Клёпа · Ракурсы',()=>replaceProject(makeTurnMaid())],
    ['Bone','Клёпа · Базовый риг',()=>replaceProject(makeMaid())],
    ['CircleHelp','Справка',helpDialog,'?']
  ])
}
function clipMenu(b,i) {
  const c=project.clips[i]
  menu(b,[
    ['Play','Воспроизвести',()=>{switchClip(i,false);play()}],
    ['Pencil','Переименовать',()=>rename(c,'Название клипа')],
    ['Copy','Дублировать',()=>{edit(()=>{
      const copy=structuredClone(c)
      copy.name=c.name.slice(0,55)+' — копия';copy.id=unusedId('clip',project.clips)
      project.clips.splice(i+1,0,copy);clipIndex=i+1;frame=0;timeZoom=1
    });ensureVisible('clips')},'',project.clips.length>=48],
    ['Download','Экспортировать',()=>{switchClip(i,false);exportDialog()}],
    null,['Trash2','Удалить',()=>confirmAction('Удалить анимацию?','Клип «'+c.name+'» и его ключи будут удалены.','Удалить',()=>edit(()=>{
      project.clips.splice(i,1)
      if(clipIndex>i)clipIndex--
      else if(clipIndex===i){clipIndex=Math.min(i,project.clips.length-1);frame=0}
    })),'',project.clips.length<2,true]
  ])
}
function deleteImage(l){
  confirmAction('Удалить слой?','Слой «'+l.name+'», его ключи и поправки во всех клипах будут удалены. Дочерние слои останутся на холсте.','Удалить',()=>edit(()=>{
    forgetSmartTarget(project,l.id,project.layers.filter(p=>p.parent===l.id).map(p=>p.id))
    for(const child of project.layers)if(child.parent===l.id)reparent(project,child,null,nodes)
    for(const c of project.clips){delete c.tracks[l.id];if(c.cloth)delete c.cloth[l.id]}
    project.layers.splice(project.layers.indexOf(l),1);pinIndex=-1;tool='select'
  }))
}
function layerMenu(b){
  const l=active()
  if(!l)return $('imageFile').click()
  const itemsByDepth=project.layers.filter(item=>movable(item)&&(item.folder||null)===(l.folder||null))
  const index=itemsByDepth.indexOf(l)
  const fixed=!editable(project,l)
  const neighbor=step=>itemsByDepth[index+step]
  const items=[
    ['FolderPlus','Новая группа',folderDialog,'Ctrl G'],
    ...(l.kind==='folder'?[['Layers','Разгруппировать',ungroup,'Ctrl Shift G',locked(l)]]:[]),
    ...(l.folder?[['ArrowUpRight','Вынести из группы',()=>moveLayer(l,layerById(l.folder).folder,layerById(l.folder)), '',fixed]]:[]),
    ['ImagePlus','Добавить рисунок',()=>$('imageFile').click(),'Ctrl I'],
    ['Pencil','Переименовать',()=>rename(l,'Название слоя')],
    [l.hidden?'Eye':'EyeOff',l.hidden?'Показать':'Скрыть',()=>edit(()=>l.hidden=!l.hidden)],
    [l.locked?'LockKeyholeOpen':'LockKeyhole',l.locked?'Разблокировать':'Заблокировать',()=>edit(()=>l.locked=!l.locked)],
    null,['ArrowUp','Поднять выше',()=>moveLayer(l,l.folder,neighbor(1),true),'',fixed||index<0||index===itemsByDepth.length-1],
    ['ArrowDown','Опустить ниже',()=>moveLayer(l,l.folder,neighbor(-1),false),'',fixed||index<1],
    ['RotateCcw','Исходная поза слоя',()=>actions.resetPose(),'',locked(l)]
  ]
  if(l.kind==='image')items.push(null,
    ['Crosshair','Центр вращения',()=>setTool('pivot'),'',locked(l)],
    ['Trash2','Удалить слой',()=>deleteImage(l),'',fixed,true])
  menu(b,items)
}
function keyMenu(b) {
  if(markedKeys.length)return selectionMenu(b)
  const noKey=!keyAt(current(),selected,frame)
  menu(b,[
    ...(selected==='face'?[['EyeClosed',current().blinks?.includes(frame)?'Убрать моргание':'Моргнуть',toggleBlink,'',locked()]]:[]),
    [noKey?'DiamondPlus':'DiamondMinus',noKey?'Поставить ключ':'Удалить ключ',toggleKey,'K',locked()],
    ['Copy','Скопировать слой',()=>copyPose(false),'Ctrl C',!active()],
    ['Copy','Скопировать позу',()=>copyPose(true),'Ctrl Shift C',!active()],
    ['ClipboardPaste',clipboard?.keys?'Вставить ключи':clipboard?.full?'Вставить позу':'Вставить параметры',pastePose,'Ctrl V',!clipboard||!active()],
    null,['ChevronsLeft','Предыдущий ключ',()=>adjacentKey(-1),'[',!active()],
    ['ChevronsRight','Следующий ключ',()=>adjacentKey(1),']',!active()]
  ])
}
function backgroundMenu(b) {
  menu(b,[...Object.entries({paper:'Бумага',night:'Тёмный',white:'Белый',alpha:'Прозрачность'}).map(([key,label])=>
    [previewMode===key?'Check':'Circle',label,()=>{previewMode=key;paintStage()}]),null,
    [showFloor?'Check':'Minus','Опора и тень',()=>{showFloor=!showFloor;paintStage()},'',!nodes.root]
  ])
}
function deletePin(){
  const l=active()
  if(!canMesh(l)||!l.pins[pinIndex]||locked())return
  edit(()=>{removePin(project,l,pinIndex);pinIndex=-1})
}
function setSpeed(k){rate=k;if(playing)play();else playState()}
function toggleView(what){
  if(what==='grid')showGrid=!showGrid
  if(what==='skeleton')showBones=!showBones
  if(what==='onion')showOnion=!showOnion
  updateTools();paintStage()
}
const actions={
  bindBone:()=>{
    const l=active()
    if(!l||l.kind!=='image'||locked(l)||l.skin)return
    switchRig(true);bindNext=l.id;setTool('bone');hidePanels()
  },boundBone:()=>focusRig(active().parent),
  openProject:()=>$('projectFile').click(),openDemo:()=>replaceProject(makeTurnMaid()),
  startImport:()=>$('imageFile').click(),buildMode:()=>changeMode(true),animateMode:()=>changeMode(false),
  timeHelp:timelineHelp,timing:timingDialog,playRange:rangeDialog,clearRange:()=>setSpan(null),
  film:()=>{showFilm=!showFilm;sizeTimeline();ensureVisible('tracks')},expandTime,filterTracks,findTrack:startSearch,
  pickLane:b=>chooseTimelineLayer(b.closest('[data-id]').dataset.id),pickBlink:()=>chooseTimelineLayer('face',true),
  rowBlink:()=>{chooseTimelineLayer('face',true,true);toggleBlink()},
  earlier:()=>shiftTimeKeys(-1),later:()=>shiftTimeKeys(1),endSelection:clearPicked,
  copyKeys:copyTimeKeys,pasteKeys:pasteTimeKeys,deleteKeys:deleteTimeKeys,
  panelMenu:b=>menu(b,[['ChartSpline','Smart Bones',()=>openDrivers('poses')],['SquareStack','Vitruvian Bones',()=>openDrivers('variants')],['SlidersHorizontal','Управление',()=>showDriver()]]),
  laneLooks:el=>{
    const id=el.closest('[data-id]').dataset.id
    if(layerById(id)?.faceSet)faceLibrary(id)
    else openLooks()
  },faceStudio:()=>openLooks(),createLook:()=>openLooks(true),
  smartStudio:()=>openDrivers('poses'),variantStudio:()=>openDrivers('variants'),
  ruleStudio:b=>openDrivers(b.dataset.kind,selected),
  drivers:()=>{if(drivers().some(b=>!b.faceSet))startAnimating();showDriver()},newDriver:driverDialog,detachDriver,pickVariant,
  goDriver:el=>showDriver(layerById(el.closest('[data-control]').dataset.control)),
  editRule:el=>ruleAction(el),delRule:el=>ruleAction(el,true),
  bonesView:()=>switchRig(true),layersView:()=>switchRig(false),foldBones,
  drawBone:()=>{if(!rigView)switchRig(true);setTool(tool==='bone'?'select':'bone');hidePanels()},
  boneMenu,boneSetup,newIK,removeIK:detachIK,toIK:()=>focusRig(chainFor(selected).id),toGoal:()=>focusRig(active().ik.target),
  skin:skinDialog,unskin:()=>confirmAction('Снять привязку?','Ручные веса удалятся. Точки и ключи рисунка сохранятся.','Отвязать',()=>edit(()=>bindSkin(project,active(),[]))),
  newFolder:folderDialog,ungroup,fold:foldGroup,goGroup:()=>chooseLayer(blockingFolder(active()).id),
  selectionMenu,clearPicked,pickTrack:()=>pickAll(),pickClip:()=>pickAll(true),
  file:fileMenu,help:helpDialog,new:newDialog,save:saveProject,export:exportDialog,
  rename:()=>rename(project,'Название проекта'),undo:()=>historyStep(false),redo:()=>historyStep(true),
  addClip:clipDialog,clip:b=>{switchClip(+b.closest('[data-idx]').dataset.idx);hidePanels()},
  clipMenu:b=>clipMenu(b,+b.closest('[data-idx]').dataset.idx),editClip:()=>rename(current(),'Название клипа'),
  import:()=>$('imageFile').click(),layer:b=>{chooseLayer(b.closest('[data-id]').dataset.id);hidePanels()},
  layerMenu,renameLayer:()=>rename(active(),'Название слоя'),
  lock:b=>{const l=layerById(b.closest('[data-id]').dataset.id);edit(()=>l.locked=!l.locked)},
  unlock:()=>edit(()=>{active().locked=false;active().hidden=false}),
  visibility:b=>{const l=layerById(b.closest('[data-id]').dataset.id);edit(()=>l.hidden=!l.hidden)},
  leftPanel:()=>panel('Left'),rightPanel:()=>panel('Right'),
  face:()=>chooseLayer('face'),blink:toggleBlink,
  nextBlink:()=>{const list=current().blinks;blinkFocus=true;seek(list.find(t=>t>frame)??list[0]);ensureVisible('tracks')},
  resetPose:()=>movePose(v=>{const base=active().base;v.splice(0,v.length,...base)}),
  skeleton:()=>toggleView('skeleton'),onion:()=>toggleView('onion'),grid:()=>toggleView('grid'),bg:backgroundMenu,
  zoomOut:()=>zoomAt(.8),zoomIn:()=>zoomAt(1.25),actual:()=>zoomAt(1/scale),fit:fitView,
  pivot:()=>{setTool(tool==='pivot'?'select':'pivot');hidePanels()},
  fixed:()=>edit(()=>{const p=active().pins[pinIndex];p.fixed=!p.fixed}),
  delPin:deletePin,mesh:()=>{drawNet=!drawNet;highlight(btn('mesh'),drawNet);paintStage()},
  play:()=>playing?pause():play(),loop:()=>{loop=!loop;playState()},
  start:()=>seek(viewRange?.[0]||0),prev:()=>seek(frame-1),next:()=>seek(frame+1),
  prevKey:()=>adjacentKey(-1),nextKey:()=>adjacentKey(1),fieldKey:toggleKey,key:()=>markedKeys.length?clearPicked():isBlink()?toggleBlink():toggleKey(),keyMenu,
  rowKey:b=>{chooseLayer(b.closest('[data-id]').dataset.id,false);toggleKey()},
  speed:b=>menu(b,[.25,.5,.75,1,1.5,2].map(v=>[rate===v?'Check':'Circle',String(v).replace('.',',')+'×',()=>setSpeed(v)])),
  timeOut:()=>zoomTime(timeZoom/1.5),timeIn:()=>zoomTime(timeZoom*1.5),timeFit:()=>zoomTime(1)
}
document.addEventListener('click',guard(e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.dataset.tool){setTool(b.dataset.tool);if(b.closest('#properties'))hidePanels()}
  else if(b.dataset.do)return actions[b.dataset.do]?.(b)
}))
let tabFocus=false
document.addEventListener('pointerdown',e=>{tabFocus=false;if(!popup.contains(e.target))hidePopup()},true)
$('shade').onclick=hidePanels
document.addEventListener('contextmenu',e=>{
  const row=e.target.closest('.layer,.clip,.trackRow[data-id],[data-blinks]')
  if(!row)return
  e.preventDefault()
  if(row.hasAttribute('data-blinks')){
    chooseTimelineLayer('face',true,true)
    const s=e.target.closest('.strip')
    if(s)seek(stripFrame(s,e.clientX))
    menu(e,[['EyeClosed',current().blinks?.includes(frame)?'Убрать моргание':'Моргнуть',toggleBlink,'',locked()],['Smile','Библиотека выражений',()=>openLooks()]])
  }else if(e.target.closest('.picked'))selectionMenu(e)
  else if(row.classList.contains('clip'))clipMenu(e,+row.dataset.idx)
  else {
    chooseLayer(row.dataset.id,false)
    if(row.classList.contains('layer'))rigView?boneMenu(e):layerMenu(e)
    else {
      const strip=e.target.closest('.strip')
      if(strip)seek(stripFrame(strip,e.clientX))
      keyMenu(e)
    }
  }
})
stage.addEventListener('contextmenu',e=>{
  e.preventDefault()
  const l=active()
  if(canMesh(l)&&tool==='pin'){
    const j=pinHit(nodes[selected],cursorPos(e))
    if(j<0)return
    pinIndex=j;renderFields();syncFields();paintStage()
    const p=l.pins[j]
    menu(e,[[p.fixed?'LockKeyholeOpen':'LockKeyhole',p.fixed?'Разблокировать':'Закрепить',actions.fixed,'',locked()],
      ['Trash2','Удалить точку',deletePin,'Del',locked(),true]])
  }else layerMenu(e)
})
$('projectFile').onchange=guard(async e=>{const file=e.target.files[0];e.target.value='';await loadProject(file)})
$('imageFile').onchange=guard(async e=>{const files=Array.from(e.target.files);e.target.value='';await importImages(files);hidePanels()})
window.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return
  e.preventDefault()
  if(!dialog.open&&!workbench.open)$('drop').hidden=false
})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true})
window.addEventListener('drop',guard(async e=>{
  if(!e.dataTransfer.types.includes('Files'))return
  e.preventDefault();$('drop').hidden=true
  if(!dialog.open&&!workbench.open)await importImages(e.dataTransfer.files,layerById(e.target.closest('.layer.folder')?.dataset.id))
}))
const typing=target=>target.matches('input,textarea,select,[contenteditable=true]')
window.addEventListener('paste',guard(async e=>{
  if(dialog.open||workbench.open||typing(e.target))return
  if(e.clipboardData.files.length){e.preventDefault();await importImages(e.clipboardData.files)}
}))
function nudge(code,s) {
  if(!active())return
  if(markedKeys.length)return edit(()=>{for(const {k} of markedKeys)k.v[code==='ArrowRight'||code==='ArrowLeft'?0:1]+=s*(code==='ArrowLeft'||code==='ArrowUp'?-1:1)})
  const index=tool==='pin'&&active().pins?.[pinIndex]?5+pinIndex*2:0
  if(index&&active().pins[pinIndex].fixed)return
  movePose(v=>{
    if(code==='ArrowRight')v[index]+=s
    if(code==='ArrowLeft')v[index]-=s
    if(code==='ArrowUp')v[index+1]-=s
    if(code==='ArrowDown')v[index+1]+=s
  })
}
document.addEventListener('keydown',guard(e=>{
  if(e.code==='Tab')tabFocus=true
  if(dialog.open||workbench.open||e.isComposing)return
  const code=e.code,ctrl=e.ctrlKey||e.metaKey
  if(code==='Escape'){
    if(drag)finishDrag(null,true)
    else if(keyDrag)stopKeyDrag(null,true)
    else if(!popup.hidden)hidePopup()
    else if(document.body.matches('.showLeft,.showRight'))hidePanels()
    else if(typing(e.target)){e.target.blur()}
    else if(markedKeys.length)clearPicked()
    else setTool('select')
    return
  }
  if(!popup.hidden&&['ArrowDown','ArrowUp'].includes(code)){
    const list=all('button:not(:disabled)',popup)
    list[mod(list.indexOf(document.activeElement)+(code==='ArrowDown'?1:-1),list.length)]?.focus()
    e.preventDefault();return
  }
  if(drag||keyDrag||sliderGesture||dialEdit||typing(e.target)&&!(code==='Space'&&e.target.type==='range'))return
  if(e.altKey){
    if(['ArrowLeft','ArrowRight'].includes(code)&&!ctrl){e.preventDefault();shiftTimeKeys((code==='ArrowLeft'?-1:1)*(e.shiftKey?10:1))}
    return
  }
  if(setupTool()&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyK','KeyA','KeyG','KeyV','BracketLeft','BracketRight','Delete','Backspace'].includes(code))setTool('select')
  if(code==='Space'&&e.target.closest('button')&&(tabFocus||!popup.hidden))return
  if(code==='Space'&&e.repeat){e.preventDefault();return}
  let action
  if(ctrl){
    action={KeyF:()=>{if($('findTrack').hidden)startSearch();else $('findTrack').focus()},KeyG:e.shiftKey?ungroup:folderDialog,KeyA:()=>pickAll(e.shiftKey),KeyS:saveProject,KeyO:()=>$('projectFile').click(),KeyI:actions.import,KeyE:exportDialog,KeyZ:e.shiftKey?actions.redo:actions.undo,KeyY:actions.redo,
      KeyC:()=>copyPose(e.shiftKey),KeyV:clipboard?pastePose:null}[code]
  }else if(code.startsWith('Arrow'))action=()=>e.target.closest('#timeline')?timeArrow(code,e.shiftKey?10:1):nudge(code,e.shiftKey?10:1)
  else if(e.key==='?')action=helpDialog
  else if(code==='Delete'||code==='Backspace'){
    if(markedKeys.length)action=deleteTimeKeys
    else if(tool==='pin'&&active()?.pins?.[pinIndex])action=deletePin
    else if(isBlink()){if(current().blinks?.includes(frame))action=toggleBlink}
    else if(keyAt(current(),selected,frame))action=toggleKey
  }else action={
    Space:actions.play,KeyL:actions.loop,KeyK:toggleKey,Home:actions.start,End:()=>seek(viewRange?.[1]??current().frames-1),
    KeyV:()=>setTool('select'),KeyP:()=>setTool('pin'),KeyH:()=>setTool('pan'),KeyR:()=>setTool('rotate'),
    KeyB:actions.skeleton,KeyO:actions.onion,KeyG:actions.grid,Comma:actions.prev,Period:actions.next,
    BracketLeft:actions.prevKey,BracketRight:actions.nextKey,Digit0:fitView,Digit1:actions.actual,Minus:actions.zoomOut,Equal:actions.zoomIn
  }[code]
  if(action){e.preventDefault();hidePopup();return action()}
}))
window.addEventListener('beforeunload',e=>{if(savedRev!==revision){e.preventDefault();e.returnValue=''}})
window.addEventListener('resize',()=>{
  if(document.documentElement.style.getPropertyValue('--bottom'))resizeTime($('timeline').offsetHeight)
  hidePopup();hidePanels()
})
new ResizeObserver(()=>{paintStage();if(!keyDrag){sizeTimeline();ensureVisible('tracks');keepTimeVisible()}}).observe(view)
iconize()
refresh()
playState()
drafts()
if(!reduced&&demoStart)play()
