const MAX_PIXELS=24000000, MAX_BYTES=64000000
const idOK=x=>typeof x==='string'&&/^[a-z][a-z0-9_]{0,39}$/i.test(x)&&!(x in Object.prototype)
const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
const validInt=(x,a,b)=>Number.isInteger(x)&&inRange(x,a,b)
const labelOK=x=>typeof x==='string'&&x.length<=70&&x.trim().length>0
const sizeOK=(w,h)=>validInt(w,16,4096)&&validInt(h,16,4096)
function assertFile(test,message='Повреждённый проект Spool. Проверьте файл.') {
  if(!test)throw Error(message)
}
function imageOK(src) {
  return typeof src==='string'&&src.length<=MAX_BYTES&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(src)
}
function upgradeProject(pr) {
  assertFile(Array.isArray(pr.layers)&&Array.isArray(pr.clips))
  const legacyFace=pr.layers.find(l=>l?.id==='face')
  if(legacyFace){
    assertFile(legacyFace.kind==='image')
    legacyFace.id=unusedId('image',pr.layers)
    for(const l of pr.layers)if(l.parent==='face')l.parent=legacyFace.id
    for(const c of pr.clips)if(c.tracks.face){
      c.tracks[legacyFace.id]=c.tracks.face;delete c.tracks.face
    }
  }
  const i=pr.layers.findIndex(l=>l?.id==='head'&&l.kind==='ink')
  if(i!==-1) {
    const head=pr.layers[i]
    const split=v=>{
      assertFile(Array.isArray(v)&&v.length===8)
      return atRest(0,0,0,1,1,...v.splice(5))
    }
    pr.layers.splice(i+1,0,{id:'face',name:'Мимика',kind:'ink',parent:'head',base:split(head.base),locked:!!head.locked})
    for(const c of pr.clips)if(c.tracks.head)c.tracks.face=c.tracks.head.map(k=>({...k,v:split(k.v)}))
  }
  pr.version=2
}
function validateProject(pr,legacy=false) {
  if(pr?.format==='spool'&&pr.version===1)upgradeProject(pr)
  if(pr?.format==='spool'&&pr.version===2)pr.version=3
  if(pr?.format==='spool'&&pr.version===3){
    assertFile(Array.isArray(pr.layers)&&Array.isArray(pr.clips))
    pr.bones=[]
    pr.version=4
    validateProject(pr,true)
    // В старых проектах пользователь мог занять ID будущей кости слоем или папкой.
    if(pr.layers.some(l=>l.id==='body'))for(const l of pr.layers.filter(l=>limbLink(l.id))){
      const prev=l.id
      l.id=unusedId(l.kind,pr.layers)
      for(const child of pr.layers){
        if(child.parent===prev)child.parent=l.id
        if(child.folder===prev)child.folder=l.id
      }
      for(const c of pr.clips)for(const map of [c.tracks,c.cloth]){
        if(map?.[prev]){map[l.id]=map[prev];delete map[prev]}
      }
    }
    initializeBones(pr)
  }
  assertFile(pr?.format==='spool'&&[4,5].includes(pr.version),'Нужен проект Spool версии 1–5.')
  assertFile(labelOK(pr.name)&&sizeOK(pr.width,pr.height))
  assertFile(Array.isArray(pr.layers)&&pr.layers.length<=81&&Array.isArray(pr.clips)&&inRange(pr.clips.length,1,48))
  const layers=new Map(),ids=new Set()
  let total=0,count=0
  function values(v,size,id) {
    if(id==='face')assertFile(Array.isArray(v)&&inRange(v[5],0,1)&&inRange(v[6],-14,14)&&inRange(v[7],0,1),'Некорректные параметры мимики.')
    assertFile(Array.isArray(v)&&v.length===size&&v.every(n=>inRange(n,-1e6,1e6))&&inRange(v[3],.0001,100)&&inRange(v[4],0,1))
  }
  for(const l of pr.layers) {
    assertFile(l&&idOK(l.id)&&!layers.has(l.id)&&labelOK(l.name))
    assertFile(l.ik===undefined&&l.limits===undefined)
    if(l.mountOnly!==undefined)assertFile(pr.version===5&&['head','footL','footR','handL'].includes(l.id)&&l.mountOnly===true)
    assertFile(l.folder==null||movable(l)&&idOK(l.folder),'Некорректная группа.')
    if(l.kind==='folder'){
      assertFile(l.parent===null&&!rig.some(r=>r[0]===l.id)&&l.pins===undefined)
      values(l.base,5)
    }else if(l.kind==='image'){
      assertFile(!rig.some(r=>r[0]===l.id)&&imageOK(l.src)&&validInt(l.width,1,8192)&&validInt(l.height,1,8192))
      total+=l.width*l.height
    }else{
      const r=rig.find(x=>x[0]===l.id)||(pr.version===5&&turnParts.find(x=>x[0]===l.id))
      assertFile(r&&l.parent===r[2]&&l.kind===(l.id==='root'?'group':'ink'))
      if(l.id==='skirt'){
        const spec=skirtMesh()
        if(l.pins===undefined)Object.assign(l,spec)
        assertFile(l.width===spec.width&&l.height===spec.height&&l.pivot?.[0]===spec.pivot[0]&&l.pivot?.[1]===spec.pivot[1])
      }else {
        assertFile(l.pins===undefined)
        values(l.base,atRest(...r[3]).length,l.id)
      }
    }
    if(canMesh(l)){
      assertFile(Array.isArray(l.pins)&&l.pins.length<=32&&Array.isArray(l.pivot)&&l.pivot.length===2&&l.pivot.every(n=>inRange(n,-8192,16384)))
      assertFile(validInt(l.density,4,40)&&inRange(l.falloff,.05,3))
      for(const p of l.pins)assertFile(p&&inRange(p.x,0,l.width)&&inRange(p.y,0,l.height))
      values(l.base,5+2*l.pins.length)
    }
    layers.set(l.id,l)
  }
  assertFile(total<=MAX_PIXELS,'Суммарный размер изображений превышает 24 мегапикселя.')
  if(pr.layers.some(l=>l.kind==='ink'||l.kind==='group'))assertFile(rig.every(r=>layers.has(r[0])))
  if(!legacy)validateBones(pr,layers,values)
  for(const l of controls(pr)) {
    ancestors(pr,l)
    let parent=l.parent,depth=0
    while(parent!==null) {
      assertFile(layers.has(parent)&&!['folder','target'].includes(layers.get(parent).kind)&&++depth<65,'Проверьте связи между слоями.')
      parent=layers.get(parent).parent
    }
  }
  arrange(pr)
  if(legacy)return pr
  for(const b of pr.bones)if(b.faceSet!==undefined)assertFile(b.faceSet===true&&Array.isArray(b.smart?.variants),'Повреждена дорожка мимики.')
  if(pr.expressions!==undefined)checkLooks(pr,pr.expressions)
  if(pr.bones.some(b=>b.smart!==undefined))validateSmart(pr,layers)
  for(const c of pr.clips){
    assertFile(c&&idOK(c.id)&&!ids.has(c.id)&&labelOK(c.name)&&validInt(c.frames,1,600)&&validInt(c.fps,1,60))
    ids.add(c.id)
    if(c.cloth!==undefined){
      assertFile(c.cloth&&typeof c.cloth==='object'&&!Array.isArray(c.cloth))
      for(const [id,t] of Object.entries(c.cloth)){
        assertFile(canMesh(layers.get(id))&&t&&typeof t.enabled==='boolean'&&['top','left','bottom','right'].includes(t.edge)&&
          inRange(t.inertia,0,150)&&inRange(t.delay,0,350)&&inRange(t.wave,0,100)&&validInt(t.cycles,1,12),'Проверьте настройки ткани для слоя '+id+'.')
      }
    }
    if(c.blinks!==undefined)assertFile(layers.has('face')&&Array.isArray(c.blinks)&&(!c.blinks.length||c.frames>=5)&&c.blinks.length<=c.frames&&
      c.blinks.every((x,i)=>validInt(x,0,c.frames-1)&&(i===0||c.blinks[i-1]<x)),'Неверные метки моргания.')
    assertFile(c.tracks&&typeof c.tracks==='object'&&!Array.isArray(c.tracks))
    for(const [id,track] of Object.entries(c.tracks)){
      assertFile(layers.has(id)&&Array.isArray(track)&&track.length<=c.frames)
      let prev=-1
      for(const k of track) {
        assertFile(k&&validInt(k.f,prev+1,c.frames-1)&&['ease','smooth','hold','linear'].includes(k.ease))
        values(k.v,layers.get(id).base.length,id)
        prev=k.f
        count++
      }
    }
  }
  assertFile(count<=100000,'Слишком много ключевых кадров.')
  return pr
}
function readURL(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(Error('Не удалось прочитать файл.'))
    reader.onload=()=>resolve(reader.result)
    reader.readAsDataURL(file)
  })
}
async function prepareAsset(src) {
  if(bitmaps.has(src))return bitmaps.get(src).img
  assertFile(imageOK(src),'Поддерживаются изображения PNG, JPEG и WebP.')
  const img=new Image()
  img.src=src
  try{await img.decode()}catch{throw Error('Браузер не смог открыть изображение.')}
  assertFile(img.naturalWidth*img.naturalHeight<=MAX_PIXELS&&Math.max(img.naturalWidth,img.naturalHeight)<=8192,'Изображение крупнее 24 Мп или 8192 пикселей по стороне.')
  bitmaps.set(src,{img})
  return img
}
async function layerPixels(src,img,trim,originalBytes=Infinity){
  const w=img.naturalWidth,h=img.naturalHeight
  let left=0,top=0,width=w,height=h
  if(src.startsWith('data:image/webp;')||src.startsWith('data:image/png;')){
    const cv=surface(w,h),ctx=cv.getContext('2d')
    ctx.drawImage(img,0,0)
    // Пустые поля общих холстов не нужны сетке. Центр детали возвращаем в исходные координаты.
    if(trim){
      const data=ctx.getImageData(0,0,w,h).data
      let x0=w,y0=h,x1=-1,y1=-1
      for(let i=3;i<data.length;i+=4)if(data[i]){
        const pixel=(i-3)/4,x=pixel%w,y=Math.floor(pixel/w)
        x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
      }
      if(x1>=0){
        left=Math.max(0,x0-1);top=Math.max(0,y0-1)
        width=Math.min(w,x1+2)-left;height=Math.min(h,y1+2)-top
      }
    }
    const cut=width<w||height<h
    const out=cut?surface(width,height):cv
    if(cut)out.getContext('2d').drawImage(cv,-left,-top)
    const flat=await png(out)
    if(cut||flat.size<=originalBytes*1.2||src.startsWith('data:image/webp;')){
      src=await readURL(flat)
      await prepareAsset(src)
    }
  }
  return {src,width,height,x:left+(width-w)/2,y:top+(height-h)/2}
}
async function prepareProject(pr) {
  validateProject(pr)
  for(const l of pr.layers)if(l.kind==='image'){
    const img=await prepareAsset(l.src)
    assertFile(img.naturalWidth===l.width&&img.naturalHeight===l.height,'Размер слоя не совпадает с изображением.')
  }
  return pr
}
function unusedId(prefix,items) {
  let i=1
  while(items.some(l=>l.id===prefix+i))i++
  return prefix+i
}
function emptyProject(name,width,height) {
  return {format:'spool',version:4,name,width,height,layers:[],bones:[],clips:[{id:'clip1',name:'Анимация 1',fps:24,frames:24,tracks:{}}]}
}
function poseClip(pr,source,f,name) {
  const clip={id:unusedId('clip',pr.clips),name,frames:source.frames,fps:source.fps,tracks:{}}
  const pose=poseAt(pr,source,f)
  for(const l of controls(pr)){
    const n=pose[l.id],v=authored(n).slice()
    if(l.id==='face'&&n.display)v[5]=clamp(v[5]+n.display[5]-n.v[5],0,1)
    setKey(clip,l.id,0,v)
  }
  return clip
}
function changeBlink(clip,from,to) {
  const blinks=clip.blinks??=[]
  assertFile(to===null||clip.frames>=5,'Для моргания нужен клип от пяти кадров.')
  if(from!==null)assertFile(blinks.includes(from),'Моргание не найдено.')
  if(to!==null)assertFile(validInt(to,0,clip.frames-1)&&!blinks.includes(to),'Выберите свободный кадр.')
  if(from!==null)blinks.splice(blinks.indexOf(from),1)
  if(to!==null)blinks.push(to)
  blinks.sort((a,b)=>a-b)
}
function setDuration(clip,n) {
  const old=clip.frames
  if(n===old)return
  if(clip.blinks?.length){
    const times=clip.blinks.map(t=>Math.min(n-1,Math.round(t*n/old)))
    assertFile(n>=5&&new Set(times).size===times.length,'Слишком мало кадров для всех морганий.')
    clip.blinks=times
  }
  for(const track of Object.values(clip.tracks)){
    if(track.length>n)throw Error('Ключей больше, чем кадров. Сначала удалите часть ключей.')
    let prev=-1
    for(let i=0;i<track.length;i++){
      const k=track[i]
      k.f=clamp(Math.round(k.f*n/old),prev+1,n-track.length+i)
      prev=k.f
    }
  }
  clip.frames=n
}
function allowedParents(pr,l){
  return controls(pr).filter(p=>{
    if(p.kind==='folder'||p.kind==='target'||l.skin)return false
    for(let cur=p;cur;cur=byID(pr,cur.parent))if(cur===l)return false
    return true
  })
}
function reparent(pr,l,id,pose) {
  if(id===l.parent)return
  if(id&&!allowedParents(pr,l).some(p=>p.id===id))throw Error('Нельзя создать круговую связь.')
  const basis=l.kind==='bone'?'world':'raw'
  const a=pose[l.parent]?.[basis]||atRest(),b=pose[id]?.[basis]||atRest()
  for(const v of layerValues(pr,l)) {
    const [x,y]=local(b,...point(a,v[0],v[1]))
    v[0]=x;v[1]=y;v[2]+=a[2]-b[2];v[3]*=a[3]/b[3]
  }
  l.parent=id
}
function autoMotion(pr,l,id,source,frame) {
  const clip=poseClip(pr,source,frame,motions[id].name)
  Object.assign(clip,motions[id],{fps:24})
  const w=l.width,h=l.height
  if(!l.pins.length){
    const src=pixels(l)
    let x0=w,y0=h,x1=0,y1=0
    for(let i=3;i<src.length;i+=4)if(src[i]>64) {
      const x=((i-3)/4)%w,y=Math.floor(i/(4*w))
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
    }
    if(x1<=x0||y1<=y0)throw Error('В слое нет видимых пикселей.')
    const points=[[.5,.16],[.5,.42],[.5,.66],[.24,.55],[.76,.55],[.38,.94],[.62,.94]]
    for(const [x,y] of points)addPin(pr,l,x0+(x1-x0)*x,y0+(y1-y0)*y)
  }
  const base=sample(source.tracks[l.id],frame,source.frames,l.base)
  const bins=id==='idle'?6:Math.min(clip.frames,10)
  for(let i=0;i<bins;i++){
    const f=Math.round(i*clip.frames/bins),t=f*2*Math.PI/clip.frames,v=base.slice()
    l.pins.forEach((p,j)=>{
      if(p.fixed)return
      const x=p.x/w-.5,y=p.y/h,leg=y>.70,arm=Math.abs(x)>.16&&y>.32
      const phase=t+(x<0?0:Math.PI),run=id==='run',amplitude=run?1.4:1
      const sway=Math.sin(t),bounce=Math.cos(2*t),stride=Math.cos(phase)
      let dx,dy
      if(id==='idle'){
        dx=w*(1-y)*.012*sway;dy=h*(1-y)*.022*Math.cos(t)
      }else if(leg){
        dx=w*stride*.13*amplitude;dy=-h*Math.max(0,-Math.sin(phase))*.085*amplitude
      }else if(arm){
        dx=-w*stride*.095*amplitude;dy=h*(.022*bounce-.025*Math.abs(stride))*amplitude
      }else{
        dx=w*(.009*sway+(run?.085:0))*(1-y);dy=h*.026*amplitude*bounce
      }
      v[5+j*2]+=dx;v[6+j*2]+=dy
    })
    setKey(clip,l.id,f,v)
  }
  return clip
}
