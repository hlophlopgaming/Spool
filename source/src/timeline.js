const tracks=$('tracks'),gridTime=$('trackGrid'),lanes=$('lanes'),ruler=$('ruler')
const laneColors=['#bfa5fc','#79d3bd','#eeb86d','#94b9f2','#f39c89','#c9a1dc']
const filterLabels={keyed:'С ключами',all:'Все дорожки',solo:'Выбранная'}
const timeText=(f,c=current())=>(f/c.fps).toFixed(2).replace('.',',')+' с'
const framePos=f=>(f+.5)*100/current().frames+'%'
let keyDrag=null,resizing=null,timeFilter='keyed',blinkFocus=false,viewRange=null,lastClip='',lastLength=0
let tickList=[],timeStep=1,timeArea=1,zoomLimit=5,timeRows=[],showFilm=true,lastHeight=null
function resetTime(){
  viewRange=null;lastClip='';blinkFocus=false;timeFilter='keyed';timeZoom=1
  clearSearch()
  tracks.scrollTop=tracks.scrollLeft=0
}
function clearSearch(){
  $('findTrack').value='';$('findTrack').hidden=true
  btn('filterTracks').hidden=false
  btn('findTrack').innerHTML=I('Search')
}
function startSearch(){
  if(!$('findTrack').hidden){clearSearch();renderTimeline();ensureVisible('tracks');return}
  btn('filterTracks').hidden=true
  $('findTrack').hidden=false;btn('findTrack').innerHTML=I('X')
  $('findTrack').focus()
}
$('findTrack').oninput=()=>{renderTimeline();tracks.scrollTop=0}
$('findTrack').onkeydown=e=>{
  if(e.key!=='Escape'&&e.key!=='Enter')return
  e.preventDefault();e.stopPropagation()
  const match=lanes.querySelector('[data-id]')
  if(e.key==='Enter'&&!match)return
  startSearch()
  if(e.key==='Enter')chooseTimelineLayer(match.dataset.id)
  tracks.focus({preventScroll:true})
}
function filterTracks(b){
  menu(b,Object.entries(filterLabels).map(([id,label])=>[timeFilter===id?'Check':'Circle',label,()=>{
    clearSearch();timeFilter=id;renderTimeline();ensureVisible('tracks')
  }]))
}
function timeLayers(){
  const c=current(),query=$('findTrack').value.trim().toLowerCase().replaceAll('ё','е')
  const keyed=l=>c.tracks[l.id]?.length||l.id==='face'&&c.blinks?.length
  if(query)return controls(project).filter(l=>(l.name+(l.id==='face'?' моргание':'')).toLowerCase().replaceAll('ё','е').includes(query))
  if(timeFilter==='solo')return active()?[active()]:[]
  const list=layerRows()
  if(!layerById('root')){
    if(rigView)list.push(...frontLayers().filter(l=>!ancestors(project,l).some(g=>collapsed.has(g.id))))
    else list.unshift(...project.bones)
  }
  if(timeFilter==='all'||!list.some(keyed))return list
  return list.filter(l=>l.id===selected||l.faceSet||keyed(l)||l.kind==='folder'&&collapsed.has(l.id)&&project.layers.some(item=>keyed(item)&&ancestors(project,item).includes(l)))
}
function isBlink(){return blinkFocus&&selected==='face'&&!markedKeys.length}
function expressionSegments(l,keys,n){
  const parts=l.smart.variants
  const start=!keys.length||keys[0].f?[[0,keys.at(-1)?.v[2]??l.base[2]]]:[]
  const marks=start.concat(keys.map(k=>[k.f,k.v[2]]))
  return marks.map(([f,a],i)=>{
    const next=marks[i+1]?.[0]??n,p=activeVariant(parts,a)
    if(!p)return ''
    return '<span class="exposure" style="left:'+framePos(f)+';width:calc('+(next-f)*100/n+'% - 5px)">'+h(p.name)+'</span>'
  }).join('')
}
function keyLabel(l,k){
  const name=l.faceSet?activeVariant(l.smart.variants,k.v[2])?.name:
    l.id==='face'?looksOf(project).find(p=>sameFrame(faceValues(p),k.v.slice(5)))?.name:null
  return [l.name,name,'кадр '+(k.f+1),easing[k.ease]].filter(Boolean).join(' · ')
}
function renderTimeline(){
  const c=current(),n=c.frames,changed=lastClip!==c.id||lastLength!==n
  if(changed){
    viewRange=null;blinkFocus=false;timeZoom=1;tracks.scrollLeft=0
    lastClip=c.id;lastLength=n
  }
  if(selected!=='face'||markedKeys.length)blinkFocus=false
  const y=tracks.scrollTop,x=tracks.scrollLeft
  const list=timeLayers(),picked=new Set(markedKeys.map(x=>x.k)),ids=new Set(markedKeys.map(x=>x.id))
  const flat=timeFilter!=='all'||!$('findTrack').hidden
  const hierarchy=rigView?new Map(rigList().map(r=>[r.l,r])):null
  const colors=controls(project)
  lanes.innerHTML=list.map(l=>{
    const a=c.tracks[l.id]||[],lock=locked(l),isFace=l.id==='face'
    const rowColor=l.faceSet?'#7ed6c0':({face:'#7ed6c0',head:'#bfa5fc',body:'#8cbbff'})[l.id]||laneColors[colors.indexOf(l)%laneColors.length]
    const link=l.faceSet?expressionSegments(l,a,n):a.length>1?'<span class="keySpan" style="left:'+framePos(a[0].f)+';right:'+framePos(n-1-a.at(-1).f)+'"></span>':''
    const cells=a.map(k=>'<button type="button" class="key '+k.ease+(picked.has(k)?' picked':'')+'" aria-pressed="'+picked.has(k)+'" tabindex="-1" data-f="'+k.f+
      '" aria-label="'+h(keyLabel(l,k))+'" style="left:'+framePos(k.f)+'"></button>').join('')
    const blinks=!isFace?'':(c.blinks||[]).map(t=>'<button type="button" class="blinkMark" tabindex="-1" data-blink="'+t+'" aria-label="Моргание, кадр '+(t+1)+'" style="left:'+framePos(t)+'">'+I('EyeClosed')+'</button>').join('')
    const rig=hierarchy?.get(l)
    const depth=flat?0:Math.min(46,rigView?(rig?.depth||0)*10:ancestors(project,l).length*11+(isFace?11:0))
    const fold=l.kind==='folder'?folderArrow(l):(!flat&&rig?.branch?iconButton('foldBones',rigFolded.has(l.id)?'ChevronRight':'ChevronDown','Свернуть или раскрыть '+l.name,'class="folderArrow" aria-expanded="'+!rigFolded.has(l.id)+'"'):'')
    const small=l.faceSet?I('Smile'):l.smart?I('SlidersHorizontal'):layerThumb(l)
    const open=l.faceSet||isFace?iconButton('laneLooks','Smile','Выбрать или создать выражение','class="toLooks"'):''
    return '<div class="trackRow'+(l.id===selected?' selected':'')+(ids.has(l.id)?' hasKeys':'')+(lock?' unavailable':'')+'" data-id="'+l.id+'" style="--color:'+rowColor+';--depth:'+depth+'px">'+
      '<div class="lane">'+fold+'<button type="button" class="nameBtn" data-do="pickLane" title="'+h(l.name)+'" aria-label="Выбрать дорожку «'+h(l.name)+'»">'+small+
      '<span class="laneName">'+h(l.name)+'</span></button>'+open+
      iconButton('rowKey',lock?'LockKeyhole':'Diamond','Ключ слоя «'+l.name+'»','class="keyBtn"'+(lock?' disabled':''))+
      '</div><div class="strip">'+link+cells+'</div></div>'+
      (isFace?'<div class="trackRow blinkRow'+(lock?' unavailable':'')+'" data-blinks style="--depth:'+depth+'px"><div class="lane">'+
        '<button data-do="pickBlink" class="nameBtn">'+I('EyeClosed')+'<span class="laneName">Моргание</span></button>'+
        iconButton('rowBlink','Plus','Моргнуть','class="keyBtn"'+(lock?' disabled':''))+'</div><div class="strip">'+blinks+'</div></div>':'')
  }).join('')||'<div class="noTracks">'+($('findTrack').value?'Дорожек с таким названием нет.':controls(project).length?'Выберите слой или кость.':'Загрузите PNG. Здесь у каждого слоя появится своя дорожка.')+'</div>'
  drawThumbs(lanes)
  timeRows=all('.trackRow',lanes).map(row=>({row,id:row.dataset.id,btn:row.querySelector('.keyBtn')}))
  $('filterTitle').textContent=timeFilter==='keyed'&&!Object.values(c.tracks).some(row=>row.length)?'Все дорожки':filterLabels[timeFilter]
  $('cName').textContent=c.name
  $('cTiming').textContent=timeText(n)+' · '+c.fps+' кадр/с'
  $('total').textContent='/ '+n
  $('frame').max=n
  $('multiTools').hidden=!markedKeys.length
  $('pickedCount').textContent='Ключей · '+markedKeys.length
  highlight(btn('selectionMenu'),markedKeys.length>0)
  btn('pasteKeys').hidden=!clipboard?.keys
  for(const b of all('#multiTools button'))b.disabled=!markedKeys.length
  $('tracks').classList.toggle('hasMotion',!!controls(project).length)
  sizeTimeline()
  tracks.scrollTop=y;tracks.scrollLeft=x
  syncTimeline()
  if(changed){ensureVisible('tracks');keepTimeVisible()}
}
function sizeTimeline(){
  const n=current().frames
  $('filmRow').hidden=!showFilm||!controls(project).length
  highlight(btn('film'),!$('filmRow').hidden)
  btn('film').disabled=!controls(project).length
  timeArea=Math.max(50,tracks.clientWidth-tracks.querySelector('.ruler .lane').offsetWidth)
  zoomLimit=Math.max(2,Math.min(240,Math.max(6,64*n/timeArea)))
  timeZoom=clamp(timeZoom,1,zoomLimit)
  const width=Math.round(timeArea*timeZoom)
  timeStep=width/n
  gridTime.style.width='calc(var(--labelW) + '+width+'px)'
  const major=[1,2,5,10,15,20,30,50,100,150,200,300,500].find(t=>t*timeStep>46)||600
  const style=gridTime.style
  style.setProperty('--cell',timeStep+'px')
  style.setProperty('--step',timeStep>=5?timeStep+'px':'0px')
  style.setProperty('--major',major*timeStep+'px')
  style.setProperty('--headerH',$('trackHead').offsetHeight+'px')
  gridTime.classList.toggle('dense',timeStep<9)
  let ticks=''
  for(let i=0;i<n;i++){
    const x=(i+.5)*timeStep
    if(i===0||i===n-1||((i+1)%major===0&&x>32&&width-x>35))ticks+='<span class="tick" style="left:clamp(13px,'+x+'px,100% - 14px)">'+(i+1)+'</span>'
  }
  $('ticks').innerHTML=ticks
  tickList=all('.tick',$('ticks')).map(el=>({el,x:clamp((Number(el.textContent)-.5)*timeStep,13,width-14)}))
  const x=clamp((frame+.5)*timeStep,16,width-16)
  for(const tick of tickList)tick.el.hidden=Math.abs(tick.x-x)<27
  btn('timeOut').disabled=timeZoom<=1
  btn('timeIn').disabled=timeZoom>=zoomLimit
  setRail($('zoomTrack'),Math.log(timeZoom)*100/Math.log(zoomLimit))
  $('zoomTrack').setAttribute('aria-valuetext',Math.round(timeZoom*100)+' %')
  updateSpan()
  renderFilm(width,n)
  hideTimeTip()
}
let filmCache=new Map(),filmToken='',filmRequest=0
function renderFilm(width,n){
  if($('filmRow').hidden||!$('filmRow').offsetHeight){$('film').replaceChildren();return}
  const token=revision+'/'+current().id
  if(token!==filmToken){filmCache.clear();filmToken=token}
  const count=Math.min(n,Math.max(1,Math.floor(width/74)))
  $('film').innerHTML=Array.from({length:count},(_,i)=>{
    const f=Math.min(n-1,Math.floor((i+.5)*n/count))
    return '<span class="filmCell" data-pose="'+f+'"></span>'
  }).join('')
  drawFilm()
}
function drawFilm(){
  if(filmRequest||!$('film').childElementCount)return
  filmRequest=requestAnimationFrame(()=>{
    filmRequest=0
    const el=$('film'),length=el.childElementCount
    if(!length||!el.offsetWidth)return
    const cell=el.offsetWidth/length,begin=Math.max(0,Math.floor(tracks.scrollLeft/cell)-1)
    const end=Math.min(length,Math.ceil((tracks.scrollLeft+timeArea)/cell)+1)
    const now=performance.now()
    for(let i=begin;i<end;i++){
      const holder=el.children[i],f=+holder.dataset.pose
      if(holder.firstChild)continue
      if(!filmCache.has(f)){
        const cv=surface(112,112),ctx=cv.getContext('2d'),s=110/Math.max(project.width,project.height)
        ctx.translate((112-s*project.width)/2,(112-s*project.height)/2);ctx.scale(s,s)
        renderScene(ctx,project,current(),f)
        filmCache.set(f,cv)
      }
      holder.append(filmCache.get(f))
      if(performance.now()-now>7){drawFilm();break}
    }
  })
}
function zoomTime(zoom,anchor){
  const n=current().frames,pos=(frame+.5)*timeStep-tracks.scrollLeft
  const x=anchor??(pos<0||pos>timeArea?timeArea/2:pos)
  const f=anchor==null?(frame+.5):(tracks.scrollLeft+x)/timeStep
  timeZoom=clamp(zoom,1,zoomLimit)
  sizeTimeline()
  tracks.scrollLeft=clamp(f,0,n)*timeStep-x
  drawFilm()
}
$('zoomTrack').oninput=e=>zoomTime(zoomLimit**(+e.target.value/100))
tracks.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey){
    e.preventDefault()
    if(!keyDrag)zoomTime(timeZoom*Math.exp(-clamp(e.deltaY,-240,240)*.0028),clamp(e.clientX-ruler.getBoundingClientRect().left-tracks.scrollLeft,0,timeArea))
  }else if(e.shiftKey&&e.deltaY){e.preventDefault();tracks.scrollLeft+=e.deltaY}
},{passive:false})
tracks.onscroll=()=>{drawFilm();if(!keyDrag)hideTimeTip()}
function keepTimeVisible(){
  if(timeZoom<=1||keyDrag)return
  const x=(frame+.5)*timeStep-tracks.scrollLeft
  if(x<0||x>timeArea)tracks.scrollLeft=(frame+.5)*timeStep-(playing?24:timeArea/2)
}
function syncTimeline(){
  if(document.activeElement!==$('frame'))$('frame').value=frame+1
  $('seconds').textContent=timeText(frame)
  gridTime.style.setProperty('--cursor',framePos(frame))
  $('currentTick').textContent=frame+1
  const marker=clamp((frame+.5)*timeStep,16,timeStep*current().frames-16)
  for(const tick of tickList)tick.el.hidden=Math.abs(tick.x-marker)<27
  const c=current(),blink=isBlink(),marked=!!markedKeys.length
  const focus=lanes.querySelector('.key.focus,.blinkMark.focus')
  if(focus)focus.classList.remove('focus')
  for(const {row,id,btn:b} of timeRows){
    const here=id?!!keyAt(c,id,frame):!!c.blinks?.includes(frame)
    b.classList.toggle('filled',here)
    if(id===selected&&blink)row.classList.remove('selected')
    if(!id)row.classList.toggle('selected',blink)
    if(id==='face'&&!blink)row.classList.toggle('selected',id===selected)
    if(here&&!marked&&(blink?!id:id===selected))row.querySelector('['+(id?'data-f':'data-blink')+'="'+frame+'"]')?.classList.add('focus')
    if(!id&&b.dataset.on!==String(here)){
      b.dataset.on=String(here);b.innerHTML=I(here?'Minus':'Plus')
      b.title=here?'Убрать моргание':'Моргнуть';b.setAttribute('aria-label',b.title)
    }
  }
  const b=btn('key'),here=blink?c.blinks?.includes(frame):keyAt(c,selected,frame)
  const label=marked?'Снять выбор':blink?here?'Убрать':'Моргнуть':here?'Убрать ключ':'Поставить ключ'
  if(b.dataset.value!==label){
    b.dataset.value=label
    b.innerHTML=I(marked?'X':blink?'EyeClosed':here?'DiamondMinus':'DiamondPlus')+'<span>'+label+'</span>'
    b.title=marked?'Снять выделение · Esc':blink?label:label+' · K'
    b.setAttribute('aria-label',b.title)
  }
  b.disabled=!!locked()&&!marked
  const empty=!(blink?c.blinks:c.tracks[selected])?.length
  btn('prevKey').disabled=btn('nextKey').disabled=empty
  $('timeHint').textContent=timeHint()
  if(playing)keepTimeVisible()
}
function timeHint(){
  if(setupTool())return 'Щёлкните по кадру, чтобы вернуться к анимации.'
  if(!active())return 'Выберите рисунки для первого слоя или откройте проект.'
  if(assembly)return 'Сборка меняет исходное положение. Выберите кадр для анимации.'
  if(markedKeys.length)return 'Тяните вместе · Alt — копировать · Esc — снять'
  if(locked())return active()?'Покажите и разблокируйте дорожку.':'Выберите слой.'
  if(isBlink())return 'Тяните значок глаза, чтобы сдвинуть моргание.'
  if(active().faceSet)return 'Выберите кадр и откройте «Мимика», чтобы поставить выражение.'
  if(!current().tracks[selected]?.length)return 'Переместите деталь на холсте. Ключ появится автоматически.'
  return 'Ромб хранит позу. Тяните его по времени или выделите несколько рамкой.'
}
function updateSpan(range=viewRange){
  const b=btn('playRange'),shade=$('spanShade')
  b.querySelector('span').textContent=range?(range[0]+1)+' – '+(range[1]+1):'Весь клип'
  highlight(b,!!range)
  shade.hidden=btn('clearRange').hidden=!range
  if(range){
    shade.style.left=range[0]*100/current().frames+'%'
    shade.style.width=(range[1]-range[0]+1)*100/current().frames+'%'
  }
}
function setSpan(range){
  pause()
  viewRange=range&&range[1]-range[0]+1<current().frames?range:null
  updateSpan()
  if(viewRange)seek(range[0])
}
function rangeDialog(){
  const n=current().frames
  const fs=markedKeys.map(({k})=>k.f)
  const [from,to]=viewRange||(fs.length>1?[Math.min(...fs),Math.max(...fs)]:[0,n-1])
  modal({title:'Отрезок просмотра',icon:'Timer',ok:'Выбрать',content:
    '<div class="row">'+inputField('Первый кадр','fromTime',from+1,1,n)+inputField('Последний кадр','toTime',to+1,1,n)+'</div>'+
    '<p class="help">Пробел запустит этот отрезок. Все ключи и длительность экспорта сохранятся. Отрезок можно выделить с Shift на линейке кадров.</p>',
    submit:()=>{
      const a=+$('fromTime').value-1,b=+$('toTime').value-1
      if(b<a)throw Error('Последний кадр должен идти после первого.')
      setSpan([a,b])
    }})
}
function timingDialog(){
  const c=current()
  modal({title:'Параметры анимации',icon:'Timer',ok:'Применить',content:
    nameField(c.name)+'<div class="row">'+inputField('Всего кадров','newFrames',c.frames,1,600)+inputField('Кадров в секунду','newFps',c.fps,1,60)+'</div>'+
    '<p class="help" id="newDuration"></p><p>При изменении длины ключи и моргания распределятся по всей анимации пропорционально.</p>',
    init:()=>{
      const update=()=>$('newDuration').textContent='Длительность · '+(+$('newFrames').value/Math.max(1,+$('newFps').value)).toFixed(2).replace('.',',')+' с'
      $('newFrames').oninput=$('newFps').oninput=update;update()
    },submit:()=>{
      const n=+$('newFrames').value,name=textValue(),fps=+$('newFps').value
      const clone=structuredClone(c)
      setDuration(clone,n)
      if(name===c.name&&fps===c.fps&&n===c.frames)return
      return edit(()=>{frame=Math.min(n-1,Math.round(frame*n/c.frames));c.fps=fps;c.name=name;setDuration(c,n)})
    }})
}
function timelineHelp(){
  modal({title:'Своя первая анимация',icon:'Film',ok:'Понятно',kind:'helpDoc',cancel:null,content:
    '<h3>1. Расставьте детали</h3><p>В режиме «Сборка» расположите свои PNG на холсте. Если нужно вращать руку от плеча, выберите рисунок руки и нажмите «Центр вращения». Щёлкните по плечу.</p>'+
    '<h3>2. Задайте две позы</h3><p>Нажмите кадр 1 на линейке, выберите руку и нажмите «Поставить ключ». На кадре 13 передвиньте её или включите вращение клавишей R и потяните за деталь. Появится ещё один ромб. Пробел запустит движение между позами.</p>'+
    '<h3>3. Измените время</h3><p>Потяните ромб ближе к предыдущему, чтобы ускорить движение. Перемещайте оранжевый указатель по линейке или миниатюрам. Для повтора участка протяните по линейке с Shift. Крестик у отрезка вернёт весь клип.</p>'+
    '<h3>Сразу несколько ключей</h3><p>Протяните рамку с пустого места на дорожке или щёлкайте по ромбам с Shift. Тяните выделенные ключи вместе. Alt при перетаскивании делает копию. Ctrl Z отменяет правку, Esc сбрасывает выделение.</p>'+
    '<h3>Дорожки и масштаб</h3><p>Слева от линейки можно показать все дорожки, только выбранную или найти деталь по названию. Ctrl и колесо увеличивают шкалу около курсора. Стрелки при фокусе на таймлайне меняют кадр и дорожку, Alt со стрелками двигает ключи.</p>'})
}
function toggleBlink(){
  if(selected!=='face'||locked())return
  startAnimating()
  const c=current(),exists=c.blinks?.includes(frame)
  blinkFocus=true
  edit(()=>changeBlink(c,exists?frame:null,exists?null:frame))
  ensureVisible('tracks')
}
function toggleKey(){
  startAnimating()
  if(markedKeys.length)return toast('Снимите выделение клавишей Esc, чтобы изменить один ключ.')
  if(locked())return
  blinkFocus=false
  const c=current(),at=keyAt(c,selected,frame)
  edit(()=>{
    if(at)c.tracks[selected].splice(c.tracks[selected].indexOf(at),1)
    else setKey(c,selected,frame,authored(nodes[selected]),active().faceSet?'hold':undefined)
  })
  ensureVisible('tracks')
}
function adjacentKey(dir){
  const list=isBlink()?current().blinks:current().tracks[selected]?.map(k=>k.f)
  if(!list?.length)return toast('На этой дорожке пока нет ключей.')
  seek(dir>0?(list.find(f=>f>frame)??list[0]):(list.findLast(f=>f<frame)??list.at(-1)))
}
function copyPose(full) {
  if(!full&&markedKeys.length)return copyTimeKeys()
  btn('pasteKeys').hidden=true
  if(!selected)return
  pause()
  const ids=full?controls(project).map(l=>l.id):[selected]
  clipboard={full,values:ids.map(id=>({id,v:authored(nodes[id]).slice(),ease:keyAt(current(),id,frame)?.ease}))}
  toast(full?'Поза скопирована':'Параметры слоя скопированы')
}
function pastePose(){
  if(clipboard?.keys)return pasteTimeKeys()
  startAnimating()
  if(!clipboard||!selected)return
  if(markedKeys.length)return toast('Снимите выделение клавишей Esc перед вставкой позы.')
  const entries=clipboard.values.filter(({id,v})=>{
    const l=layerById(clipboard.full?id:selected)
    return !locked(l)&&(l.base.length===v.length||!clipboard.full)
  })
  if(!entries.length)return toast('Подходящие слои отсутствуют или заблокированы.')
  edit(()=>{
    for(const row of entries) {
      const id=clipboard.full?row.id:selected
      const v=authored(nodes[id]).slice()
      for(let i=0;i<(row.id===id&&v.length===row.v.length?v.length:5);i++)v[i]=row.v[i]
      setKey(current(),id,frame,v,row.ease)
    }
  })
}
$('frame').addEventListener('focus',pause)
$('frame').addEventListener('change',e=>{
  const el=e.target
  const f=el.value?clamp(Math.round(Number(el.value))-1,0,current().frames-1):frame
  el.value=f+1;seek(f)
})
$('frame').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()})
function resizeTime(height){
  const h=clamp(height,155,Math.max(155,innerHeight-238))
  document.documentElement.style.setProperty('--bottom',h+'px')
  split.setAttribute('aria-valuenow',Math.round(h))
  split.setAttribute('aria-valuemax',Math.max(155,innerHeight-238))
  split.setAttribute('aria-valuemin',155)
}
function expandTime(){
  const enlarged=lastHeight!==null
  if(enlarged){document.documentElement.style.setProperty('--bottom',lastHeight);lastHeight=null}
  else{lastHeight=document.documentElement.style.getPropertyValue('--bottom');resizeTime(innerHeight*.61)}
  btn('expandTime').innerHTML=I(enlarged?'Maximize':'Minimize')
  btn('expandTime').title=enlarged?'Расширить таймлайн':'Вернуть размер таймлайна'
  btn('expandTime').setAttribute('aria-label',btn('expandTime').title)
}
const split=$('split')
split.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  resizing=e.pointerId;split.setPointerCapture(resizing)
})
split.addEventListener('pointermove',e=>{if(resizing===e.pointerId)resizeTime(innerHeight-e.clientY)})
split.addEventListener('lostpointercapture',()=>resizing=null)
split.addEventListener('keydown',e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();resizeTime($('timeline').offsetHeight+(e.key==='ArrowDown'?-20:20))}
})
split.ondblclick=()=>{if(lastHeight!==null)expandTime();document.documentElement.style.removeProperty('--bottom')}
