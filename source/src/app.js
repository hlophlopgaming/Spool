const $=id=>document.getElementById(id)
const all=(selector,root=document)=>[...root.querySelectorAll(selector)]
const btn=action=>document.querySelector('[data-do="'+action+'"]')
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const I=(name,filled=false)=>'<svg class="icon'+(filled?' fill':'')+'" aria-hidden="true"><use href="#i'+name+'"/></svg>'
const iconButton=(action,icon,title,attr='')=>'<button type="button" data-do="'+action+'" title="'+h(title)+'" aria-label="'+h(title)+'" '+attr+'>'+I(icon)+'</button>'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const demoStart=location.hash==='#klepa'
let assembly=!demoStart,autoCanvas=!demoStart,bindNext=null
let project=demoStart?makeTurnMaid():emptyProject('Моя анимация',512,512),clipIndex=0,selected=demoStart?'head':null,frame=0,nodes,playing=false,rate=1,loop=true
let tool='select',pinIndex=-1,allFrames=false,clipboard=null,timeZoom=1
let previewMode='paper',showGrid=true,showBones=false,showOnion=false,showFloor=true
let revision=0,savedRev=0,serial=0,toastTimeout,playId,saveTimer,latestDraft=null
const undoStack=[],redoStack=[]
const current=()=>project.clips[clipIndex]
const layerById=id=>byID(project,id)
const active=()=>layerById(selected)
const blockingFolder=l=>ancestors(project,l).find(p=>p.locked||p.hidden)
const locked=(l=active())=>!l||l.locked||l.hidden||!!blockingFolder(l)
const sameFrame=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-8)
const stateLabel=()=>current().frames+' кадр. · '+current().fps+' к/с'
function toast(message,error=false) {
  const box=$('toast')
  clearTimeout(toastTimeout)
  box.classList.toggle('error',error);box.textContent=message;box.hidden=false
  toastTimeout=setTimeout(()=>box.hidden=true,error?5000:2700)
}
function iconize(root=document) {
  for(const el of all('[data-i]',root))el.outerHTML=I(el.dataset.i)
  for(const b of all('button[title]',root))if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.title)
}
function highlight(el,on) {
  el.classList.toggle('on',!!on);el.setAttribute('aria-pressed',!!on)
}
function snapshot() {
  const {layers,clips}=project
  // Строки изображений общие для шагов истории.
  const copy={...project,bones:structuredClone(project.bones),layers:layers.map(l=>({...l,base:l.base.slice(),...(l.skin?{skin:structuredClone(l.skin)}:{}),pins:l.pins?.map(p=>({...p})),pivot:l.pivot?.slice()})),clips:structuredClone(clips)}
  return {project:copy,assembly,autoCanvas,rigView,clipIndex,selected,frame,revision,keys:markedKeys.map(({id,k})=>[id,k.f])}
}
function restore(s) {
  project=s.project;assembly=s.assembly;autoCanvas=s.autoCanvas;rigView=s.rigView;if(rigView)showBones=true;clipIndex=s.clipIndex;selected=s.selected;frame=s.frame;revision=s.revision
  pinIndex=-1
  markedKeys=s.keys.map(([id,f])=>({id,k:keyAt(current(),id,f)}))
  refresh()
}
function updateHeader() {
  $('projectName').textContent=project.name
  $('changed').hidden=revision===savedRev
  document.title=(revision===savedRev?'':'• ')+project.name+' — Spool'
  btn('undo').disabled=!undoStack.length;btn('redo').disabled=!redoStack.length
  const empty=!project.layers.length&&!project.bones.length
  $('size').textContent=empty&&autoCanvas?'Холст по рисункам':project.width+' × '+project.height
  btn('export').disabled=empty
  syncWorkspace()
}
async function drafts(write) {
  try {
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('SpoolAnimation',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('drafts')
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
    })
    const data=await new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts',write?'readwrite':'readonly'),store=tx.objectStore('drafts')
      const req=write?store.put(write,location.pathname):store.get(location.pathname)
      tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
    })
    db.close()
    if(!write&&data&&!latestDraft)latestDraft=data
  } catch {if(write)toast('Браузер не записал черновик. Сохраните проект в файл.',true)}
}
function scheduleDraft() {
  clearTimeout(saveTimer)
  saveTimer=setTimeout(()=>{
    latestDraft={date:Date.now(),project:snapshot().project}
    drafts(latestDraft)
  },700)
}
function commit(before) {
  try {validateProject(project)}
  catch(e){restore(before);toast(e.message,true);return false}
  undoStack.push(before)
  if(undoStack.length>60)undoStack.shift()
  redoStack.length=0
  revision=++serial
  scheduleDraft()
  refresh()
  return true
}
function edit(fn,live=false) {
  if(!live)pause()
  const before=snapshot()
  try {fn();return commit(before)}
  catch(e){restore(before);toast(e.message,true);return false}
}
function historyStep(redo) {
  pause()
  const src=redo?redoStack:undoStack,dst=redo?undoStack:redoStack
  if(!src.length)return
  dst.push(snapshot());restore(src.pop());scheduleDraft()
}
function startProject(pr,dirty=false) {
  pause();clearTimeout(saveTimer)
  forgetKeys();collapsed.clear();rigFolded.clear();rigView=!pr.layers.length&&pr.bones.length>0
  project=pr;clipIndex=0;frame=0;resetTime();bindNext=null;autoCanvas=false;assembly=!pr.layers.length&&!pr.bones.length
  if(layerById('palm')?.kind==='ink')collapsed.add('wave')
  selected=layerById('head')?'head':project.layers.at(-1)?.id||null
  revision=++serial;savedRev=dirty?-1:revision
  allFrames=false;pinIndex=-1;tool='select';timeZoom=1
  undoStack.length=0;redoStack.length=0;clipboard=null
  showBones=rigView;showOnion=false;drawNet=false
  nodes=null;fitView();refresh()
  for(const src of bitmaps.keys())if(!pr.layers.some(l=>l.src===src))bitmaps.delete(src)
  if(dirty)scheduleDraft()
}
function during(gesture,v) {
  const c=current(),l=active()
  if(assembly)l.base=v.slice()
  else if(gesture.list) {
    const track=c.tracks[l.id]
    for(let i=0;i<track.length;i++) {
      const ref=gesture.list[i]
      track[i].v=ref.map((a,j)=>a+v[j]-gesture.initial[j])
      track[i].v[3]=clamp(track[i].v[3],.001,100)
      track[i].v[4]=clamp(track[i].v[4],0,1)
      if(l.id==='face') {
        track[i].v[5]=clamp(track[i].v[5],0,1)
        track[i].v[6]=clamp(track[i].v[6],-14,14)
        track[i].v[7]=clamp(track[i].v[7],0,1)
      }
    }
  }else {
    if(!c.tracks[l.id]?.length&&frame&&!allFrames)setKey(c,l.id,0,l.base)
    setKey(c,l.id,frame,v)
  }
  gesture.touched=true
  gesture.changed=!sameFrame(v,gesture.initial)
  displayFrame(frame)
}
function startPose() {
  pause()
  if(locked()){toast('Сначала покажите и разблокируйте слой.');return}
  const before=snapshot(),initial=authored(nodes[selected]).slice()
  const list=allFrames&&!assembly?current().tracks[selected]?.map(k=>k.v.slice()):null
  return {before,initial,list:list?.length?list:null,changed:false}
}
function endPose(g,cancel=false) {
  if(!g)return
  if(cancel||!g.changed)restore(g.before)
  else commit(g.before)
}
function movePose(fn) {
  const g=startPose()
  if(!g)return
  const v=g.initial.slice()
  fn(v);during(g,v);endPose(g)
}
function pause() {
  playing=false
  cancelAnimationFrame(playId)
  playState()
}
function playState() {
  const play=btn('play')
  play.innerHTML=I(playing?'Pause':'Play',true)
  play.setAttribute('aria-label',playing?'Пауза':'Воспроизвести')
  play.title=(playing?'Пауза':'Воспроизвести')+' · Пробел'
  highlight(btn('loop'),loop)
  $('rate').textContent=String(rate).replace('.',',')+'×'
  if(nodes&&nodes[selected])paintStage()
}
function play() {
  startAnimating()
  const [lo,hi]=viewRange||[0,current().frames-1],span=hi-lo+1
  if(!inRange(frame,lo,hi)||!loop&&frame===hi)displayFrame(lo)
  cancelAnimationFrame(playId)
  const origin=performance.now(),start=frame
  playing=true;playState()
  function tick(now) {
    const c=current(),pos=start+Math.floor(Math.max(0,now-origin)*c.fps*rate/1000)
    if(pos>hi&&!loop){pause();displayFrame(hi);return}
    const at=lo+mod(pos-lo,span)
    if(frame!==at)displayFrame(at)
    playId=requestAnimationFrame(tick)
  }
  playId=requestAnimationFrame(tick)
}
function displayFrame(f) {
  frame=mod(Math.round(f),current().frames)
  const c=current()
  nodes=workspacePose(keyDrag?.preview||c)
  paintStage();syncFields();syncTimeline()
}
function seek(f){startAnimating();pause();displayFrame(f);keepTimeVisible()}
function switchClip(i,auto=true) {
  startAnimating()
  if(i===clipIndex&&auto){playing?pause():play();return}
  pause();clipIndex=i;frame=0;timeZoom=1;pinIndex=-1
  $('tracks').scrollLeft=0
  refresh()
  if(auto&&!reduced)play()
}
function ensureVisible(id) {
  const p=$(id)
  const row=p.querySelector('.selected')
  if(!row)return
  const r=row.getBoundingClientRect(),b=p.getBoundingClientRect(),top=id==='tracks'?$('trackHead').offsetHeight:0
  if(r.top<b.top+top)p.scrollTop+=r.top-b.top-top
  else if(r.bottom>b.top+p.clientHeight)p.scrollTop+=r.bottom-b.top-p.clientHeight
}
function chooseLayer(id,scroll=true) {
  const item=layerById(id)
  if(!item)return
  if(!rigView&&extraBone(item)&&!item.faceSet)return focusRig(id)
  if(rigView&&outsideRig(item))switchRig(false)
  if(setupTool()&&selected!==id)setTool('select')
  const old=selected,wasSearching=!$('findTrack').hidden
  forgetKeys();blinkFocus=false
  pause()
  if(scroll&&!$('findTrack').hidden)clearSearch()
  if(selected!==id){selected=id;pinIndex=-1;$('fields').scrollTop=0}
  if(rigView&&!rigList().some(r=>r.l===active())){rigFolded.clear();renderLayers();renderTimeline()}
  else if(revealLayer(active())){renderLayers();renderTimeline()}
  if(wasSearching&&scroll||!lanes.querySelector('[data-id="'+selected+'"]')||old!==selected&&timeFilter==='keyed'&&!current().tracks[old]?.length||timeFilter==='solo'&&old!==selected)renderTimeline()
  all('.layer',$('layers')).forEach(el=>el.classList.toggle('selected',el.dataset.id===id))
  all('.trackRow[data-id]',$('tracks')).forEach(el=>el.classList.toggle('selected',el.dataset.id===id))
  renderFields();syncFields();syncTimeline();updateTools();paintStage()
  if(scroll){ensureVisible('layers');ensureVisible('tracks')}
}
const thumbPos={fist:[0,-1,1.24],palm:[0,13,1.14],fingers:[0,14,1.18],earLeft:[0,0,.37],earRight:[0,0,.37],shell:[0,0,.23],fringe:[0,16,.26],visor:[-5,-2,.26],cap:[0,23,.255],sideL:[-12,0,.92],sideR:[-12,0,.92],frontR:[0,0,1.3],frontL:[0,0,1.3],head:[2,5,.245],face:[-16,-13,.48],body:[0,27,.72],skirt:[0,-13,.41],bow:[20,0,.57],antenna:[5,21,.79],
  duster:[0,19,.325],footL:[-12,0,.92],footR:[-12,0,.92],handL:[-4,-2,1.38],handR:[-4,-2,1.38]}
function thumbnail(canvas,l) {
  const c=canvas.getContext('2d')
  canvas.width=canvas.height=74
  c.translate(37,37)
  if(l.kind==='image'){
    const s=69/Math.max(l.width,l.height)
    c.drawImage(bitmaps.get(l.src).img,-l.width*s/2,-l.height*s/2,l.width*s,l.height*s);return
  }
  const [x,y,s]=thumbPos[l.id]||[0,0,1]
  c.translate(x,y);c.scale(s,s)
  Ink.begin(c)
  if(l.id.startsWith('hand'))Ink.glove(l.id==='handR')
  else if(l.id.startsWith('foot'))Ink.boot(l.id==='footR')
  else if(l.id==='duster'){c.rotate(.44);Ink.duster()}
  else if(l.id==='head'){Ink.head();Ink.face(layerById('face').base)}
  else Ink[l.id](l.base)
}
function frontLayers(pick=false) {
  const list=[]
  for(const l of project.layers.slice().reverse()){
    if(l.id==='face')continue
    if(l.id==='head'&&pick)list.push(layerById('face'))
    list.push(l)
    if(l.id==='head'&&!pick)list.push(layerById('face'))
  }
  return list
}
function layerThumb(l){
  return '<span class="layerThumb">'+(extraBone(l)?I(l.kind==='target'?'Target':'Bone'):l.kind==='group'?I('Layers'):l.kind==='folder'?I(collapsed.has(l.id)?'FolderClosed':'FolderOpen'):'<canvas data-thumb="'+l.id+'"></canvas>')+'</span>'
}
function drawThumbs(el){for(const cv of all('[data-thumb]',el))thumbnail(cv,layerById(cv.dataset.thumb))}
function renderLibrary(){
  const clipsY=$('clips').scrollTop
  $('clipCount').textContent=project.clips.length
  $('clips').innerHTML=project.clips.map((c,i)=>
    '<div class="clip '+(i===clipIndex?'selected':'')+'" data-idx="'+i+'">'+
    '<button class="clipMain" data-do="clip" aria-pressed="'+(i===clipIndex)+'" title="'+h(c.name)+' · воспроизвести или остановить">'+
    '<span class="clipThumb"><canvas></canvas></span><span class="clipText"><span class="clipName">'+h(c.name)+'</span>'+
    '<small>'+c.frames+' кадр. · '+(c.frames/c.fps).toFixed(2).replace('.',',')+' с</small></span></button>'+
    iconButton('clipMenu','Ellipsis','Меню анимации','class="clipBtn"')+'</div>').join('')
  for(const [i,cv] of all('.clipThumb canvas',$('clips')).entries()){
    const c=project.clips[i],t=({walk:10,run:5,idle:8,turn:38})[c.id]||0
    cv.width=cv.height=112
    const ctx=cv.getContext('2d'),s=112/Math.max(project.width,project.height)
    ctx.translate((112-s*project.width)/2,(112-s*project.height)/2)
    ctx.scale(s,s);renderScene(ctx,project,c,t%c.frames)
  }
  $('clips').scrollTop=clipsY
  renderLayers()
}
function renderLayers(){
  for(const id of ['newFolder','import','layerMenu'])btn(id).hidden=rigView
  for(const id of ['drawBone','boneMenu'])btn(id).hidden=!rigView
  highlight(btn('bonesView'),rigView);highlight(btn('layersView'),!rigView)
  const y=$('layers').scrollTop
  if(rigView){showBoneList();$('layers').scrollTop=y;return}
  const scrollY=$('layers').scrollTop
  $('layers').innerHTML=layerRows().map(l=>{
    const folder=l.kind==='folder'
    const depth=ancestors(project,l).length
    return '<div class="layer'+(l.id===selected?' selected':'')+(l.hidden||blockingFolder(l)?' invisible':'')+(l.locked?' locked':'')+(folder?' folder':'')+'" data-id="'+l.id+'" style="--nest:'+Math.min(58,depth*13)+'px" draggable="'+!!movable(l)+'">'+
      (folder?folderArrow(l):'')+
      '<button class="layerPick" data-do="layer" title="'+h(l.name)+'">'+layerThumb(l)+'<span class="layerName">'+h(l.name)+'</span></button>'+
      iconButton('lock',l.locked?'LockKeyhole':'LockKeyholeOpen',(l.locked?'Разблокировать ':'Заблокировать ')+l.name,'class="lock"')+
      iconButton('visibility',l.hidden?'EyeOff':'Eye',(l.hidden?'Показать ':'Скрыть ')+l.name,'class="vis"')+'</div>'
  }).join('')||'<button data-do="import" class="secondary">'+I('ImagePlus')+'Загрузить рисунок</button>'
  drawThumbs($('layers'))
  $('layers').scrollTop=scrollY
}
function refresh(){
  if(tool==='weight'&&!active()?.skin)tool='select'
  if(!active())selected=rigView?project.bones[0]?.id||layerById('root')?.id||null:project.layers.at(-1)?.id||null
  if(active()&&extraBone(active())&&!active().faceSet)rigView=true
  if(rigView&&outsideRig(active()))rigView=false
  clipIndex=clamp(clipIndex,0,project.clips.length-1)
  frame=clamp(frame,0,current().frames-1)
  pruneKeys()
  nodes=workspacePose()
  updateHeader();renderLibrary();renderFields();renderTimeline();updateTools();displayFrame(frame)
}

function syncWorkspace(){
  const empty=!project.layers.length&&!project.bones.length
  $('welcome').hidden=!empty||rigView||setupTool()
  $('workspaceMode').hidden=empty||!!layerById('root')
  highlight(btn('buildMode'),assembly||setupTool())
  highlight(btn('animateMode'),!assembly&&!setupTool())
  $('timeline').classList.toggle('assembling',assembly||setupTool())
}
function workspacePose(c=current()){
  if(setupTool())return restPose(project)
  return assembly?poseAt(project,{...baseClip,fps:c.fps},0):poseAt(project,c,frame)
}
function changeMode(build){
  if(assembly===build&&!setupTool())return
  pause();forgetKeys();assembly=build;allFrames=false;bindNext=null
  if(setupTool())tool='select'
  if(tool!=='pin')pinIndex=-1
  refresh()
}
function startAnimating(){if(assembly||setupTool())changeMode(false)}
