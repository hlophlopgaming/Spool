function chooseTimelineLayer(id,blink=false,fromRow=false){
  const l=layerById(id)
  if(!l)return
  chooseLayer(id,!fromRow)
  blinkFocus=blink
  syncTimeline()
  if(!fromRow)ensureVisible('tracks')
  ensureVisible('layers')
}
function stripFrame(el,x){
  const r=el.getBoundingClientRect()
  return clamp(Math.floor((x-r.left)*current().frames/r.width),0,current().frames-1)
}
function editableKeys(){
  if(markedKeys.length)return markedKeys
  const k=keyAt(current(),selected,frame)
  return k&&!locked()&&!isBlink()?[{id:selected,k}]:[]
}
function copyTimeKeys(){
  const items=editableKeys()
  if(!items.length)return
  clipboard={keys:structuredClone(items)}
  btn('pasteKeys').hidden=false
  toast('Скопировано ключей · '+items.length+'. Перейдите на нужный кадр и нажмите «Вставить».')
}
function applyTimeEdit(plan,at,select,lead){
  const success=edit(()=>{
    current().tracks=plan.tracks
    markedKeys=select?plan.result:[]
    const id=lead||plan.result[0].id
    selected=id;frame=at
    if(extraBone(active())&&!active().faceSet){rigView=true;rigFolded.clear()}
    else if(outsideRig(active()))rigView=false
    if(!rigView)revealLayer(active())
    blinkFocus=false
    if(select){allFrames=false;pinIndex=-1}
  })
  if(success){keepTimeVisible();ensureVisible('tracks');ensureVisible('layers')}
}
function pasteTimeKeys(){
  const list=clipboard?.keys
  if(!list?.length)return
  startAnimating()
  const min=Math.min(...list.map(x=>x.k.f))
  try{applyTimeEdit(timeEdit(project,current(),list,frame-min,true),frame,true)}
  catch(e){toast(e.message,true)}
}
function shiftTimeKeys(offset){
  if(isBlink()&&current().blinks?.includes(frame)&&!locked()){
    const t=frame+offset
    if(edit(()=>{changeBlink(current(),frame,t);frame=t}))keepTimeVisible()
    return
  }
  const list=editableKeys()
  if(!list.length)return toast('Сначала выберите ключ.')
  try{
    const plan=timeEdit(project,current(),list,offset)
    const start=list.find(a=>a.k.f===frame&&a.id===selected)||list.find(a=>a.id===selected)||list[0]
    applyTimeEdit(plan,start.k.f+offset,!!markedKeys.length,start.id)
  }catch(e){toast(e.message,true)}
}
function deleteTimeKeys(){
  const list=editableKeys()
  if(!list.length)return
  const ids=new Set(list.map(x=>x.id)),keys=new Set(list.map(x=>x.k))
  if(edit(()=>{
    for(const id of ids)current().tracks[id]=current().tracks[id].filter(k=>!keys.has(k))
    forgetKeys()
  }))toast('Удалено ключей · '+list.length+'. Отменить — Ctrl Z.')
}
function hideTimeTip(){
  $('timeTip').hidden=$('timeHover').hidden=true
}
function timeTip(text,x,bad=false){
  const tip=$('timeTip'),rect=$('timeline').getBoundingClientRect()
  tip.hidden=false;tip.textContent=text;tip.classList.toggle('bad',bad)
  tip.style.left=clamp(x-rect.left-tip.offsetWidth/2,5,rect.width-tip.offsetWidth-5)+'px'
}
function hoverTrack(e){
  const strip=e.target.closest('.strip')
  if(!strip||e.pointerType==='touch')return hideTimeTip()
  const k=e.target.closest('[data-f],[data-blink]')
  const f=k?+(k.dataset.f??k.dataset.blink):stripFrame(strip,e.clientX)
  $('timeHover').hidden=false
  $('timeHover').style.left=framePos(f)
  if(k)timeTip(k.getAttribute('aria-label')+' · потяните для переноса',e.clientX)
  else if(strip===ruler||strip.id==='film')timeTip('Кадр '+(f+1)+' · '+timeText(f),e.clientX)
  else $('timeTip').hidden=true
}
const timePoint=(x,y)=>{
  const r=ruler.getBoundingClientRect(),body=lanes.getBoundingClientRect()
  return [clamp(x-r.left,0,r.width),clamp(y-body.top,0,body.height)]
}
function boxSelect(d,x,y){
  const [ax,ay]=d.origin,[bx,by]=timePoint(x,y),left=Math.min(ax,bx),top=Math.min(ay,by)
  const right=Math.max(ax,bx),bottom=Math.max(ay,by),rect=$('lasso')
  rect.hidden=false
  Object.assign(rect.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'})
  const result=new Map(d.initial.map(item=>[item.k,item]))
  for(const {row,id} of timeRows){
    if(!id||locked(layerById(id)))continue
    const visible=row.offsetTop<=bottom&&row.offsetTop+row.offsetHeight>=top
    for(const el of all('[data-f]',row)){
      const f=+el.dataset.f
      const hit=visible&&(f+.5)*timeStep>=left&&(f+.5)*timeStep<=right
      el.classList.toggle('includedKey',hit)
      if(hit){
        const k=keyAt(current(),id,f)
        result.set(k,{id,k})
      }
    }
  }
  d.items=[...result.values()]
  timeTip('Выбрано ключей · '+d.items.length,x)
}
function ghostKeys(d,offset){
  if(!d.ghosts){
    d.ghosts=[]
    const key=d.blink?'[data-blink="'+d.from+'"]':'[data-id="'+d.id+'"] [data-f="'+d.from+'"]'
    for(const el of all(d.group?'.picked':key,lanes)){
      const ghost=el.cloneNode(true)
      ghost.removeAttribute('data-f');ghost.removeAttribute('data-blink')
      ghost.disabled=true;ghost.classList.add('moving')
      if(!d.copy)el.classList.add('sourceKey')
      el.after(ghost)
      d.ghosts.push([ghost,+(el.dataset.f??el.dataset.blink)])
    }
  }
  for(const [el,f] of d.ghosts){
    el.style.left=framePos(f+offset);el.classList.toggle('hitError',!!d.error)
  }
}
function previewMove(d,x){
  const t=clamp(d.from+Math.round((x-d.x+tracks.scrollLeft-d.scroll)/timeStep),0,current().frames-1)
  if(d.to===t)return
  const c=current(),offset=t-d.from
  d.to=t;d.preview=null;d.error=null;d.swap=false;d.plan=null
  if(offset)try{
    if(d.blink){
      d.preview={...c,blinks:c.blinks.slice()};changeBlink(d.preview,d.from,t)
    }else{
      d.swap=!d.copy&&d.items.length===1&&!!keyAt(c,d.id,t)
      d.plan=timeEdit(project,c,d.items,offset,d.copy,d.swap)
      d.preview={...c,tracks:d.plan.tracks}
    }
  }catch(e){d.error=e.message;d.preview=null}
  ghostKeys(d,offset)
  const label=d.swap?'Обмен':d.blink?'Моргание':d.copy?'Копия':d.items.length>1?'Ключей · '+d.items.length:'Перенос'
  timeTip(d.error||label+'   '+(d.from+1)+' → '+(t+1)+'   ('+(offset>0?'+':'')+offset+')',x,!!d.error)
  displayFrame(d.error?d.from:t)
}
function updateTimeDrag(d,x,y){
  if(!d.moved&&Math.hypot(x-d.x,y-d.y)<4)return
  d.moved=true
  if(d.mode==='keys')return previewMove(d,x)
  if(d.mode==='box')return boxSelect(d,x,y)
  const f=stripFrame(ruler,x)
  if(d.mode==='range'){
    d.range=[Math.min(d.from,f),Math.max(d.from,f)]
    updateSpan(d.range)
    timeTip('Отрезок · '+(d.range[0]+1)+' – '+(d.range[1]+1),x)
  }else timeTip('Кадр '+(f+1)+' · '+timeText(f),x)
  if(frame!==f)displayFrame(f)
}
function scrollTimeDrag(){
  const d=keyDrag
  if(!d||!d.moved)return
  const area=tracks.getBoundingClientRect(),left=area.left+tracks.clientWidth-timeArea
  const edge=(value,min,max)=>value<min?-Math.min(26,Math.ceil((min-value)*.45)):value>max?Math.min(26,Math.ceil((value-max)*.45)):0
  const dx=edge(d.cx,left+10,area.right-10)
  const dy=d.mode==='box'?edge(d.cy,$('trackHead').getBoundingClientRect().bottom,area.bottom-6):0
  const sx=tracks.scrollLeft,sy=tracks.scrollTop
  tracks.scrollBy(dx,dy)
  d.scrollId=0
  if(sx!==tracks.scrollLeft||sy!==tracks.scrollTop){
    updateTimeDrag(d,d.cx,d.cy)
    d.scrollId=requestAnimationFrame(scrollTimeDrag)
  }
}
tracks.addEventListener('pointerdown',e=>{
  if(e.button!==0||keyDrag||drag)return
  const strip=e.target.closest('.strip')
  if(!strip)return
  const row=strip.closest('.trackRow'),blink=row.hasAttribute('data-blinks')
  const id=blink?'face':row.dataset.id,key=e.target.closest('[data-f],[data-blink]')
  const from=key?+(key.dataset.f??key.dataset.blink):stripFrame(strip,e.clientX)
  const initial=e.shiftKey?markedKeys.slice():[],group=key?.classList.contains('picked')
  const where=timePoint(e.clientX,e.clientY)
  e.preventDefault();tracks.focus({preventScroll:true})
  startAnimating();pause();hideTimeTip()
  if(e.shiftKey&&key&&!blink){togglePick(id,from);return}
  const moving=key&&!locked(layerById(id))
  const mode=!id?e.shiftKey?'range':'scrub':moving?'keys':blink||key||e.pointerType==='touch'?'scrub':'box'
  const d={mode,pointer:e.pointerId,from,id,blink,group,initial,origin:where,x:e.clientX,y:e.clientY,scroll:tracks.scrollLeft,oldFrame:frame,copy:!blink&&e.altKey}
  if(mode==='keys'&&!blink)d.items=group?markedKeys.slice():[{id,k:keyAt(current(),id,from)}]
  if(id&&!group&&mode!=='box')chooseTimelineLayer(id,blink,true)
  if(mode!=='box'&&mode!=='range')displayFrame(from)
  if(mode==='keys'&&!blink&&!group)keyAnchor=d.items[0]
  keyDrag=d;tracks.setPointerCapture(e.pointerId)
})
tracks.addEventListener('pointermove',e=>{
  if(!keyDrag)return hoverTrack(e)
  const d=keyDrag
  if(d.pointer!==e.pointerId)return
  d.cx=e.clientX;d.cy=e.clientY
  updateTimeDrag(d,d.cx,d.cy)
  if(d.moved&&!d.scrollId)d.scrollId=requestAnimationFrame(scrollTimeDrag)
})
function stopKeyDrag(e,cancel=false){
  if(!keyDrag||e&&e.pointerId!==keyDrag.pointer)return
  const d=keyDrag
  keyDrag=null;cancelAnimationFrame(d.scrollId)
  if(tracks.hasPointerCapture(d.pointer))tracks.releasePointerCapture(d.pointer)
  $('lasso').hidden=true;hideTimeTip()
  for(const b of all('.moving',lanes))b.remove()
  for(const b of all('.includedKey,.sourceKey',lanes))b.classList.remove('includedKey','sourceKey')
  if(cancel){displayFrame(d.oldFrame);updateSpan();return}
  if(d.mode==='range')return d.range?setSpan(d.range):seek(d.from)
  if(d.mode==='box'){
    if(d.moved&&d.items?.length)return pickKeys(d.items)
    chooseTimelineLayer(d.id,false,true);displayFrame(d.from);return
  }
  if(d.mode!=='keys')return
  if(d.error){displayFrame(d.from);toast(d.error,true);return}
  if(!d.preview)return
  frame=d.from
  if(d.blink){edit(()=>{current().blinks=d.preview.blinks;frame=d.to});return}
  applyTimeEdit(d.plan,d.to,d.group||d.copy,d.id)
  if(d.swap)toast('Ключи поменялись местами')
}
tracks.addEventListener('pointerup',e=>stopKeyDrag(e))
tracks.addEventListener('pointercancel',e=>stopKeyDrag(e,true))
tracks.addEventListener('lostpointercapture',e=>stopKeyDrag(e,true))
tracks.addEventListener('pointerleave',()=>{if(!keyDrag)hideTimeTip()})
tracks.addEventListener('dblclick',e=>{
  const target=document.elementFromPoint(e.clientX,e.clientY)||e.target
  if(!target.closest('.strip'))return
  const row=target.closest('[data-id],[data-blinks]')
  if(!row)return
  if(row.hasAttribute('data-blinks')){if(!target.closest('.blinkMark'))toggleBlink();return}
  if(target.closest('.key')){
    if(selected==='face'||active()?.faceSet)openLooks()
    else if(active()?.smart)openDrivers(active().smart.poses?.length?'poses':'variants',selected)
    return
  }
  if(!keyAt(current(),selected,frame))toggleKey()
})
function timeArrow(code,step){
  if(code==='ArrowLeft'||code==='ArrowRight')return seek(frame+(code==='ArrowLeft'?-step:step))
  const i=timeRows.findIndex(r=>r.row.classList.contains('selected'))
  const next=timeRows[clamp(i+(code==='ArrowUp'?-1:1),0,timeRows.length-1)]
  if(next)chooseTimelineLayer(next.id||'face',!next.id)
}
