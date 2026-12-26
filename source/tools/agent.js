// Shared data model. Art input and rendering call the browser canvas only when needed.
const names=smartKeys
const opFields={
  clip:['id','name from frame frames fps'],
  retime:['clip','frames fps name'],
  image:['id file','name x y rotation scale opacity parent pivot folder trim'],
  layer:['layer','name hidden locked parent pivot falloff density rigid order folder above below'],
  group:['id','name folder layers pivot'],
  ungroup:['layer',''],
  batch:['clip set','targets'],
  bone:['id length','name parent x y rotation limits'],
  smart:['layer rules',''],
  editBone:['layer','name parent length x y rotation limits'],
  removeBone:['layer',''],
  ik:['layer','target weight bend stretch'],
  removeIK:['layer',''],
  skin:['layer bones',''],
  weights:['layer bone x y radius value','strength'],
  pin:['layer x y','fixed'],
  editPin:['layer index fixed',''],
  removePin:['layer index',''],
  preset:['id motion','layer name from frame'],
  blink:['clip','from to'],
  expression:['name eyes gaze smile','replace'],
  removeExpression:['name',''],
  applyExpression:['clip frame name','layer duration'],
  faceSet:['id name parts','parent'],
  addExpressions:['layer parts','parent'],
  shiftKeys:['clip targets offset','copy'],
  cloth:['clip layer','enabled edge inertia delay wave cycles'],
  keys:['clip layer keys',''],
  removeKey:['clip layer frame',''],
  removeClip:['clip','']
}
function requireThat(value,reason) {if(!value)throw Error(reason)}
function objectWith(o,required,optional=''){
  requireThat(o&&typeof o==='object'&&!Array.isArray(o),'Expected an object')
  const fields=(required+' '+optional).split(' ').filter(Boolean)
  for(const k of required.split(' ').filter(Boolean))requireThat(Object.hasOwn(o,k),'Missing field: '+k)
  for(const k of Object.keys(o))requireThat(fields.includes(k),'Unknown field: '+k)
}
function clipOf(pr,id) {
  const c=pr.clips.find(c=>c.id===id)
  requireThat(c,'Unknown clip: '+id)
  return c
}
function layerOf(pr,id) {
  const l=byID(pr,id)
  requireThat(l,'Unknown layer: '+id)
  return l
}
function checkFrame(c,t) {requireThat(validInt(t,0,c.frames-1),'Frame must be 0..'+(c.frames-1)+' in '+c.id)}
const channels=smartChannels
function props(l,v) {
  const obj=Object.fromEntries(channels(l).map((k,i)=>[k,round(v[i])]))
  if(canMesh(l))obj.pins=l.pins.map((p,j)=>[round(v[5+j*2]),round(v[6+j*2])])
  return obj
}
function inspect(pr){
  validateProject(pr)
  return {expressions:byID(pr,'face')?looksOf(pr):[],name:pr.name,width:pr.width,height:pr.height,version:pr.version,
    bones:boneHierarchy(pr).map(({l,parent})=>({id:l.id,name:l.name,kind:l.kind,parent,controlParent:l.parent,base:props(l,l.base),
      length:l.length,limits:l.limits,ik:l.ik,smart:l.smart,faceSet:l.faceSet,locked:!!l.locked})),
    layers:pr.layers.map(l=>({id:l.id,name:l.name,kind:l.kind,parent:l.parent,folder:folderOf(pr,l),locked:!!l.locked,hidden:!!l.hidden,
      ...(l.skin?{skin:{bones:l.skin.bones,vertices:l.skin.weights.length}}:{}),
      base:props(l,l.base),...(canMesh(l)?{width:l.width,height:l.height,pivot:l.pivot,pins:l.pins,density:l.density,falloff:l.falloff,rigid:l.rigid}:{})})),
    clips:pr.clips.map(c=>({id:c.id,name:c.name,frames:c.frames,fps:c.fps,seconds:round(c.frames/c.fps),blinks:c.blinks||[],cloth:c.cloth||{},
      keys:Object.fromEntries(Object.entries(c.tracks).map(([id,t])=>[id,t.map(k=>k.f)]))}))}
}
function meshStats(n) {
  const {vertices,triangles,xs,ys}=meshAt(n)
  const reversed=triangles.filter(folded)
  return {cols:xs.length,rows:ys.length,foldedTriangles:reversed.length,
    maxOffset:round(Math.max(...vertices.map(v=>Math.hypot(v.x-v.u,v.y-v.t))))}
}
function pose(pr,clip,frame) {
  const c=clipOf(pr,clip)
  checkFrame(c,frame)
  const nodes=poseAt(pr,c,frame)
  return {clip,frame,layers:Object.fromEntries(controls(pr).map(l=>{
    const n=nodes[l.id],key=keyAt(c,l.id,frame)
    return [l.id,{local:props(l,visibleValues(n)),...(l.id==='face'?{authoredEyes:round(n.v[5])}:{}),world:props({id:'world'},n.world),
      ...(l.kind==='bone'?{tip:tipOf(n).map(round)}:{}),...(n.input?{authored:props(l,n.input)}:{}),...(n.angle!==undefined?{angle:round(n.angle),variant:n.variant}:{}),...(n.inactive?{inactive:true}:{}),...(n.goal?{goal:n.goal.slice(0,2).map(round)}:{}),
      ...(canMesh(l)?{mesh:meshStats(n)}:{}),ease:key?.ease??null}]
  }))}
}
function changeKeys(pr,l,c,keys) {
  requireThat(editable(pr,l),'Layer is locked: '+l.id)
  requireThat(Array.isArray(keys)&&keys.length&&keys.length<=c.frames,'Provide between 1 and '+c.frames+' keys')
  const seen=new Set()
  const changes=keys.map(k=>{
    const labels=channels(l)
    objectWith(k,'frame',labels.join(' ')+' ease'+(canMesh(l)?' pins':''))
    checkFrame(c,k.frame)
    requireThat(!seen.has(k.frame),'Duplicate frame in keys: '+k.frame)
    seen.add(k.frame)
    const v=sample(c.tracks[l.id],k.frame,c.frames,l.base)
    labels.forEach((name,i)=>{
      if(Object.hasOwn(k,name)){
        requireThat(Number.isFinite(k[name]),name+' must be a number')
        v[i]=k[name]
      }
    })
    if(k.ease!==undefined)requireThat(['smooth','linear','ease','hold'].includes(k.ease),'Unknown easing')
    if(k.pins!==undefined){
      requireThat(k.pins&&typeof k.pins==='object'&&!Array.isArray(k.pins),'pins must map pin index to [dx,dy]')
      for(const [idx,offset] of Object.entries(k.pins)){
        const j=Number(idx)
        requireThat(String(j)===idx&&validInt(j,0,l.pins.length-1),'Unknown pin index: '+idx)
        requireThat(!l.pins[j].fixed,'Pin '+j+' is fixed')
        requireThat(Array.isArray(offset)&&offset.length===2&&offset.every(Number.isFinite),'Expected pin offsets [dx,dy]')
        v[5+2*j]=offset[0];v[6+2*j]=offset[1]
      }
    }
    if(l.id==='face')requireThat(inRange(v[5],0,1)&&inRange(v[7],0,1)&&inRange(v[6],-14,14),'eyes and smile use 0..1, gaze uses -14..14')
    return [k.frame,v,k.ease]
  })
  for(const [f,v,e] of changes)setKey(c,l.id,f,v,e)
}
function batchKeys(pr,c,o) {
  const all=o.targets===undefined
  const targets=all?Object.fromEntries(controls(pr).filter(l=>editable(pr,l)&&!l.hidden&&!ancestors(pr,l).some(g=>g.hidden)&&c.tracks[l.id]?.length).map(l=>[l.id,'all'])):o.targets
  requireThat(targets&&typeof targets==='object'&&!Array.isArray(targets)&&Object.keys(targets).length,'Choose at least one track with keys')
  requireThat(o.set&&typeof o.set==='object'&&!Array.isArray(o.set)&&Object.keys(o.set).length&&!Object.hasOwn(o.set,'frame'),'Provide properties to set')
  for(const [id,which] of Object.entries(targets)){
    const l=layerOf(pr,id)
    requireThat(editable(pr,l)&&!l.hidden&&!ancestors(pr,l).some(g=>g.hidden),'Hidden or locked layer: '+id)
    const frames=which==='all'?c.tracks[id]?.map(k=>k.f):which
    requireThat(Array.isArray(frames)&&frames.length&&frames.every(f=>keyAt(c,id,f)),'Select existing keys on '+id)
    changeKeys(pr,l,c,frames.map(frame=>({frame,...o.set})))
  }
}
function setPivot(pr,l,pivot) {
  requireThat(l.kind==='image'&&Array.isArray(pivot)&&pivot.length===2&&pivot.every(Number.isFinite),'Image pivot must be [x,y]')
  changePivot(pr,l,...pivot)
}
function retime(c,o){
  if(Object.hasOwn(o,'name'))c.name=o.name
  if(Object.hasOwn(o,'fps'))c.fps=o.fps
  if(Object.hasOwn(o,'frames')){
    requireThat(validInt(o.frames,1,600),'frames must be 1..600')
    setDuration(c,o.frames)
  }
}
async function processOps(pr,ops,assets={}) {
  validateProject(pr)
  requireThat(Array.isArray(ops)&&ops.length<=1000,'ops must be an array of up to 1000 operations')
  if(typeof document!=='undefined')await prepareProject(pr)
  for(const [index,o] of ops.entries())try {
    requireThat(typeof o?.op==='string'&&Object.hasOwn(opFields,o.op),'Unknown operation')
    const [needed,extra]=opFields[o.op]
    objectWith(o,'op '+needed,extra)
    const c=Object.hasOwn(o,'clip')?clipOf(pr,o.clip):null
    const l=Object.hasOwn(o,'layer')?layerOf(pr,o.layer):null
    if(o.op==='clip'||o.op==='preset') {
      requireThat(idOK(o.id)&&o.id!=='all'&&!pr.clips.some(k=>k.id.toLowerCase()===o.id.toLowerCase()),'Clip ID is invalid or already used: '+o.id)
      const src=Object.hasOwn(o,'from')?clipOf(pr,o.from):pr.clips[0]
      const f=o.frame??0
      checkFrame(src,f)
      let dest
      if(o.op==='preset'){
        requireThat(Object.hasOwn(motions,o.motion),'Use idle, walk or run')
        if(l) {
          requireThat(l.kind==='image'&&editable(pr,l),'Image preset needs an unlocked image layer')
          dest=autoMotion(pr,l,o.motion,src,f)
        }else {
          requireThat(pr.layers.some(l=>l.id==='root'),'Specify an image layer for the preset')
          dest=makeClip(o.motion,pr.layers)
        }
      }else if(Object.hasOwn(o,'frame'))dest=poseClip(pr,src,f,o.name||o.id)
      else if(o.from)dest=structuredClone(src)
      else dest={frames:24,fps:24,tracks:{}}
      dest.id=o.id;dest.name=o.name??o.id
      retime(dest,o)
      pr.clips.push(dest)
    }else if(o.op==='retime')retime(c,o)
    else if(o.op==='batch')batchKeys(pr,c,o)
    else if(o.op==='bone'){
      const b=addBone(pr,o.id,o.name??o.id,o.parent??null,o.x,o.y,o.length,o.rotation)
      if(o.limits!=null)b.limits=o.limits
    }else if(o.op==='editBone')setBone(pr,l,o)
    else if(o.op==='smart')setSmart(pr,l,o.rules)
    else if(o.op==='removeBone')removeBone(pr,l)
    else if(o.op==='ik')setIK(pr,l,o,restPose(pr))
    else if(o.op==='removeIK'){
      requireThat(editable(pr,l),'Layer is locked')
      removeIK(pr,l)
    }else if(o.op==='skin')bindSkin(pr,l,o.bones)
    else if(o.op==='weights'){
      requireThat(editable(pr,l),'Layer is locked')
      paintWeights(l,o.bone,o.x,o.y,o.radius,o.value,o.strength)
    }
    else if(o.op==='group'){
      requireThat(o.layers===undefined||Array.isArray(o.layers),'layers must be a list of layer IDs')
      const items=(o.layers||[]).map(id=>layerOf(pr,id))
      requireThat(items.every(item=>editable(pr,item)),'A group member is locked')
      if(o.folder!=null)requireThat(editable(pr,layerOf(pr,o.folder)),'Target group is locked')
      createFolder(pr,o.id,o.name??o.id,o.folder??null,items,o.pivot)
    }else if(o.op==='ungroup'){
      requireThat(editable(pr,l),'Group is locked')
      dissolveFolder(pr,l)
    }else if(o.op==='image'){
      requireThat(idOK(o.id)&&!byID(pr,o.id)&&!rig.some(a=>a[0]===o.id),'Invalid or duplicate image ID')
      requireThat(o.trim===undefined||typeof o.trim==='boolean','trim must be boolean')
      const src=assets[index],img=await prepareAsset(src)
      const pixels=o.trim?await layerPixels(src,img,true):{src,width:img.naturalWidth,height:img.naturalHeight}
      const image=newImage(o.id,o.name??o.id,pixels.src,pixels.width,pixels.height,pr.width,pr.height)
      if(o.trim){
        image.base=atRest(pr.width/2+pixels.x,pr.height/2+pixels.y)
        if(src!==pixels.src&&!pr.layers.some(l=>l.src===src))bitmaps.delete(src)
      }
      if(Object.hasOwn(o,'parent')&&o.parent!==null)image.parent=layerOf(pr,o.parent).id
      if(Object.hasOwn(o,'pivot')){
        requireThat(Array.isArray(o.pivot)&&o.pivot.length===2&&o.pivot.every(Number.isFinite),'Invalid pivot')
        image.pivot=o.pivot.slice()
      }
      names.forEach((key,j)=>{if(Object.hasOwn(o,key))image.base[j]=o[key]})
      pr.layers.push(image)
      if(o.folder!=null){
        requireThat(editable(pr,layerOf(pr,o.folder)),'Target group is locked')
        placeLayer(pr,image,o.folder)
      }
    }else if(o.op==='layer'){
      if(['parent','pivot','density','falloff','rigid'].some(k=>Object.hasOwn(o,k)))requireThat(editable(pr,l),'Layer is locked')
      for(const name of ['name','hidden','locked','density','falloff','rigid'])if(Object.hasOwn(o,name)){
        if(['rigid','hidden','locked'].includes(name))requireThat(typeof o[name]==='boolean',name+' must be boolean')
        if(['rigid','density','falloff'].includes(name))requireThat(canMesh(l),'Mesh settings require an image or skirt')
        l[name]=o[name]
      }
      if(Object.hasOwn(o,'pivot'))setPivot(pr,l,o.pivot)
      if(Object.hasOwn(o,'parent')){
        requireThat(l.kind==='image'&&(o.parent===null||idOK(o.parent)),'Only images can change parents')
        reparent(pr,l,o.parent,poseAt(pr,pr.clips[0],0))
      }
      if(['folder','above','below','order'].some(k=>Object.hasOwn(o,k))){
        requireThat(editable(pr,l),'Layer is locked')
        requireThat(['order','above','below'].filter(k=>Object.hasOwn(o,k)).length<=1,'Use just one ordering operation')
        let ref=o.above!==undefined?layerOf(pr,o.above):o.below!==undefined?layerOf(pr,o.below):null
        const target=Object.hasOwn(o,'folder')?o.folder:(ref||l).folder??null
        requireThat(target===null||idOK(target)&&editable(pr,layerOf(pr,target)),'Invalid or locked group')
        let above=o.below===undefined
        if(o.order!==undefined){
          const peers=pr.layers.filter(p=>movable(p)&&p!==l&&(p.folder||null)===target)
          requireThat(validInt(o.order,0,peers.length),'Use a zero-based sibling index, back to front')
          ref=peers[o.order]||null;above=false
        }
        placeLayer(pr,l,target,ref,above)
      }
    }else if(['pin','editPin','removePin'].includes(o.op)){
      requireThat(canMesh(l)&&editable(pr,l),'Choose an unlocked image layer or skirt')
      if(Object.hasOwn(o,'fixed'))requireThat(typeof o.fixed==='boolean','fixed must be boolean')
      if(o.op==='pin'){
        requireThat(l.pins.length<32&&inRange(o.x,0,l.width)&&inRange(o.y,0,l.height),'Pin outside the image or pin limit exceeded')
        requireThat(!l.pins.some(p=>Math.hypot(o.x-p.x,o.y-p.y)<.01),'Duplicate pin location')
        addPin(pr,l,o.x,o.y);l.pins.at(-1).fixed=!!o.fixed
      }else{
        requireThat(validInt(o.index,0,l.pins.length-1),'Pin index not found')
        if(o.op==='editPin')l.pins[o.index].fixed=o.fixed
        else removePin(pr,l,o.index)
      }
    }else if(o.op==='cloth'){
      requireThat(canMesh(l)&&editable(pr,l),'Choose an unlocked image layer or skirt')
      const {op,layer,clip,...settings}=o
      setCloth(c,l.id,settings)
    }else if(o.op==='expression'){
      const {name,eyes,gaze,smile}=o
      storeLook(pr,o.replace,{name,eyes,gaze,smile})
    }else if(o.op==='removeExpression'){
      storeLook(pr,o.name,null)
    }else if(o.op==='faceSet'){
      addFaceSet(pr,o.id,o.name,o.parts,o.parent)
    }else if(o.op==='addExpressions'){
      addLooks(pr,l,o.parts,o.parent)
    }else if(o.op==='applyExpression'&&l){
      placeVariant(pr,c,l,o.name,o.frame,o.duration)
    }else if(o.op==='applyExpression'){
      requireThat(o.duration===undefined,'duration needs a named layer')

      const p=looksOf(pr).find(a=>a.name===o.name)
      requireThat(p,'Unknown expression: '+o.name)
      placeLook(pr,c,o.frame,p)
    }else if(o.op==='shiftKeys'){
      requireThat(o.targets&&typeof o.targets==='object'&&!Array.isArray(o.targets)&&(!Object.hasOwn(o,'copy')||typeof o.copy==='boolean'),'Provide targets and optional boolean copy')
      const items=Object.entries(o.targets).flatMap(([id,frames])=>{
        layerOf(pr,id)
        const keys=frames==='all'?c.tracks[id]:Array.isArray(frames)&&frames.map(f=>keyAt(c,id,f))
        requireThat(keys?.length&&keys.every(Boolean),'Select existing keys on '+id)
        return keys.map(k=>({id,k}))
      })
      c.tracks=timeEdit(pr,c,items,o.offset,o.copy).tracks
    }else if(o.op==='blink'){
      requireThat(editable(pr,layerOf(pr,'face')),'Layer is locked: face')
      requireThat(o.from!=null||o.to!=null,'Supply from, to or both')
      changeBlink(c,o.from??null,o.to??null)
    }else if(o.op==='keys')changeKeys(pr,l,c,o.keys)
    else if(o.op==='removeKey') {
      const k=keyAt(c,l.id,o.frame)
      requireThat(k&&editable(pr,l),'No editable key at the specified frame')
      c.tracks[l.id].splice(c.tracks[l.id].indexOf(k),1)
    }else if(o.op==='removeClip'){
      requireThat(pr.clips.length>1,'Keep at least one clip')
      pr.clips.splice(pr.clips.indexOf(c),1)
    }
    validateProject(pr)
  } catch(e) {throw Error('ops['+index+'] '+(o?.op||'?')+': '+e.message)}
  return pr
}
function create(source) {
  objectWith(source,'preset','width height name frames fps')
  requireThat(['klepa','turn','empty'].includes(source.preset),'Expected preset klepa, turn or empty')
  const pr=source.preset==='turn'?makeTurnMaid():source.preset==='klepa'?makeMaid():emptyProject(source.name??'Spool',source.width??512,source.height??512)
  if(source.preset!=='empty')requireThat(['width','height','frames','fps'].every(k=>source[k]===undefined),'Klepa uses its own stage and clips. Use retime to change timing.')
  if(source.name!==undefined)pr.name=source.name
  if(source.preset==='empty')retime(pr.clips[0],source)
  return validateProject(pr)
}
let loaded,blobs=[]
async function load(pr,ops,assets){
  loaded=await processOps(pr,ops,assets)
  return ops.length?loaded:null
}
async function generate(setup) {
  const files=isRigFormat(setup.type)?await rigFiles(loaded,setup.clips,setup.scale,undefined,setup.type):
    await renderFiles(loaded,clipOf(loaded,setup.clip),setup,()=>{})
  blobs=files.map(([,b])=>b instanceof Blob?b:new Blob([b]))
  return files.map(([file],i)=>[file,blobs[i].size])
}
async function readChunk(index,offset,length) {
  const blob=blobs[index].slice(offset,offset+length)
  return (await readURL(blob)).split(',')[1]
}
return {inspect,create,pose,processOps,validateProject,clipOf,checkFrame,objectWith,requireThat,opFields,load,generate,readChunk,layerExport,isRigFormat}
