const docs={
  version:5,
  units:'Frames are zero-based. Pixels right/down in parent coordinates. Degrees clockwise. Scale and opacity are factors, 1 = 100%.',
  source:'Path to .spool or {preset:"klepa"}, {preset:"turn"} or {preset:"empty",name?,width?,height?,fps?,frames?}. Empty starts with clip1.',
  ids:'ASCII letter then 0–39 letters, digits or _. Use an existing ID only for edits. The ID all is reserved for exports.',
  recipe:{source:{preset:'klepa'},ops:[
    {op:'clip',id:'nod',from:'idle',frame:0,frames:24,fps:24},
    {op:'keys',layer:'head',clip:'nod',keys:[{frame:0,rotation:-3},{frame:12,rotation:10}]},
    {op:'keys',layer:'face',clip:'nod',keys:[{frame:12,smile:.85}]},
    {op:'blink',clip:'nod',to:10}],
    exports:[{clip:'nod',format:'gif',scale:.75,background:'#f2efe7'}]},
  ops:Object.fromEntries(Object.entries(engine.opFields).map(([k,[req,opt]])=>[k,{required:req,optional:opt}])),
  semantics:[
    'clip with from copies all keys. Add frame to start from just one pose. Without from or frame use the original layer bases.',
    'Use retime to adjust frames, fps or name of an existing clip. Frames 1..600. FPS 1..60. Keys keep their relative timing.',
    'Each keys item needs frame. Omitted channels sample the old track at that frame, before the operation. Use explicit keys including frame 0. Curves wrap.',
    'image embeds a PNG, JPEG or WebP. For PNGs exported from the same canvas set trim:true, use the source canvas size for the project, and omit x/y/scale to retain the original placement. Set the pivot in pixels of the resulting trimmed image. Parent is a layer ID or null. X and Y locate the pivot.',
    'faceSet makes an independent switching track from parts (ordered array of image IDs, first is the default). addExpressions adds images to a faceSet layer. Optional parent binds the images. applyExpression with layer writes a hold key by variant name. Optional duration restores the prior choice after N frames if free. inspect lists variant names on bones.',
    'expression creates a named face preset with eyes/independent smile in 0..1 and gaze in -14..14. Optional replace names a preset to edit. applyExpression writes the preset at one frame without changing blink events or transforms. removeExpression keeps existing keys. inspect lists expressions.',
    'shiftKeys takes targets such as {head:[0,8],body:"all"}, a signed integer offset in frames, and optional boolean copy. A collision or overflow rejects the whole edit. Blinks use their own op.',
    'blink on the face layer: to adds an event, from removes it, from and to move it. Times denote the first fully closed frame. Minimum clip length is 5. Pose reports visible eyes and authoredEyes.',
    'cloth applies to one clip on skirt or image. On first use it defaults to enabled. edge top/bottom/left/right fixes the first sixth. Inertia and wave are percentages, delay is in milliseconds. cycles is 1..12 per clip. Fixed pins damp cloth locally. Moving pins add keyframed offsets. Inspect gives settings. Pose provides mesh statistics.',
    'pin adds a control in native image pixels, by insertion order from index 0. Pin offsets are native pixels too. Use editPin to toggle fixed and removePin to delete.',
    'The skirt uses a 168 x 84 mesh, pivot [88,9]. Add pins and key their offsets as on an image. Face belongs to head and follows its drawing order.',
    'batch writes an absolute set to existing keys only. Omit targets to use all visible unlocked tracks, or supply a map of layer IDs to arrays of frame indices or "all".',
    'group creates a transform folder. Supply an ID, optional name, folder, layers array and pivot [x,y] in canvas units. Folder tracks transform their contents after rig solving. ungroup removes the folder and its keys but retains children.',
    'bone creates a joint along +X in parent space, with optional limits [min,max] in degrees. Omit x and y to start at the parent tip. editBone changes the rest pose and offsets existing keys. Null removes limits. Use keys and batch to animate FK rotation or a goal like any layer. Inspect lists bones, pose reports their world origins and tips.',
    'ik on the second of two bones creates a target with a new ID. Animate that ID in canvas pixels. bend is 1 or -1, weight 0 = FK and 1 = IK. stretch is boolean. Change settings with another ik op. Set weight 0 to turn off IK on the built-in forearmL, forearmR, shinL or shinR. Their target controls are handL, handR, footL and footR.',
    'Use layer parent to attach a rigid image to one bone. For a flexible image use skin with a list of bones to replace the rigid parent and generate normalized weights in rest pose. An empty list unbinds. weights paints a circular brush in image pixels, value and strength are 0..1. Four influences maximum per vertex.',
    'layer folder is a group ID or null. above or below references a sibling in the desired folder. They also move a layer across folders. Animation parent is independent of folder. Order is a zero-based sibling index, back to front. Mesh falloff is 0.05..3 times the long side and density is 4..40. rigid is boolean.',
    'smart replaces one bone’s rules. Set rules to null to remove them. poses and variants are sorted by angle in degrees. Each pose has {angle, changes:{id:{x,y,rotation,scale,opacity,eyes,gaze,smile,ribbon,pins:{"0":[dx,dy]}}}}. All properties are optional offsets, e.g. scale 0.2 adds 20 percentage points. At least two poses allow interpolation. Missing offsets are zero. Each variant has {angle,name,members:[rootIds...]}. The last threshold reached is active, with descendants. Key the bone rotation using keys. Use hold easing for discrete changes.',
    'preset adds idle, walk or run on the built-in rig, or a two-legged motion for a supplied image layer. Without pins it will add seven.'
  ],
  smart:{op:'smart',layer:'gesture',rules:{poses:[{angle:0,changes:{}},{angle:60,changes:{fingers:{rotation:-8}}}],
    variants:[{angle:0,name:'Fist',members:['fist']},{angle:30,name:'Palm',members:['palm']}]}},
  turn:'Use preset turn. Example smart replaces gesture rules. Each list allows 64 unique angles (-360..360) in ascending order. Variant names must be unique on a bone. Use inspect to preserve existing rules. Verify the turn clip at frame 48 with pose. The authored field precedes corrections. local includes them, world includes parent motion and visibility.',
  batch:{op:'batch',clip:'idle',targets:{head:[0,8,16]},set:{scale:1.2}},
  skeleton:[{op:'bone',id:'upper',x:100,y:200,length:80},{op:'bone',id:'lower',parent:'upper',length:65,rotation:25},
    {op:'ik',layer:'lower',target:'grip',bend:1},{op:'keys',clip:'clip1',layer:'grip',keys:[{frame:0,x:215,y:210},{frame:12,x:160,y:300}]}],
  group:{op:'group',id:'front',name:'Front',layers:['head','antenna','handL'],pivot:[240,190]},
  cloth:{enabled:'boolean',edge:'top | left | bottom | right',inertia:'0..150',delay:'0..350 ms',wave:'0..100',cycles:'integer 1..12'},
  key:{frame:'integer',x:'number',y:'number',rotation:'degrees',scale:'0.0001..100',opacity:'0..1',ease:'smooth | linear | ease | hold',
    face:'eyes and smile 0..1, gaze -14..14',bow:'ribbon in degrees',image:{pins:{0:[2,-10]}}},
  export:{clip:'id | all',format:'frame | frames | atlas | layers | godot | blender | gif | all',frame:'only for frame',scale:'0.0625..4',columns:'1..600',padding:'0..32',background:'transparent | #RRGGBB'},
  layers:'layers exports cropped transparent atlases with offsets, parent links, folders and order in <clip>/layers.json. Transforms are baked. all includes the flat atlas, frames and GIF. Request layers or godot separately.',
  blender:'blender writes Blender/rig.json, packed-source PNGs and import_spool.py. Run the script with Blender 5 to get an editable armature, one Action per clip, live pose drivers and shape keys. No spritesheets.',
  godot:'godot writes one live Skeleton2D rig with Bone2D joints, textured Polygon2D meshes, procedural gait, IK and a clock in AnimationPlayer. No sprite sheets. Copy spool/ to res://. The scale controls texture density only. Use a transparent background and omit padding and columns.',
  outputs:'run writes project.spool and exports. render writes exports. Use a new output path. Files are never overwritten.'
}
async function resolvePath(base,name,root,write=false) {
  check(typeof name==='string'&&name.trim()&&!name.includes('\0'),'Path is required')
  if(root)check(!path.isAbsolute(name),'Use a path relative to the MCP root')
  const p=path.resolve(base,name)
  if(root) {
    const inside=x=>{const r=path.relative(root,x);return r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r)}
    check(inside(p),'Path outside the MCP root')
    const real=await fs.realpath(write?path.dirname(p):p)
    check(inside(real),'Linked path outside the MCP root')
    return write?path.join(real,path.basename(p)):real
  }
  return p
}
async function readSmall(p,limit=maxBytes) {
  const info=await fs.stat(p)
  check(info.isFile()&&info.size<=limit,'Expected a file no larger than '+limit+' bytes: '+p)
  return fs.readFile(p)
}
async function jsonFile(p) {
  let data
  if(p==='-'){
    const buffers=[]
    let bytes=0
    for await(const chunk of process.stdin){bytes+=chunk.length;check(bytes<=maxBytes,'JSON input too large');buffers.push(chunk)}
    data=Buffer.concat(buffers)
  }else data=await readSmall(p)
  try{return JSON.parse(data.toString('utf8').replace(/^\uFEFF/,''))}catch(e){throw Error('Invalid JSON: '+p+' ('+e.message+')')}
}
async function sourceProject(source,base,root) {
  if(typeof source==='string'){
    check(/\.spool$/i.test(source),'Source must be a .spool file')
    const p=await resolvePath(base,source,root)
    return engine.validateProject(await jsonFile(p))
  }
  return engine.create(source)
}
async function inputs(pr,ops,base,root) {
  check(Array.isArray(ops)&&ops.length<=1000,'Provide an array of up to 1000 operations')
  const assets={}
  let total=JSON.stringify(pr).length
  for(const [i,o] of ops.entries())if(o?.op==='image'){
    check(typeof o.file==='string'&&/\.(png|jpe?g|webp)$/i.test(o.file),'Use a PNG/JPEG/WebP file')
    const p=await resolvePath(base,o.file,root)
    const data=await readSmall(p,44000000)
    const mime=data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':
      data[0]===255&&data[1]===216?'jpeg':data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP'?'webp':''
    check(mime,'Invalid image: '+o.file)
    total+=Math.ceil(data.length/3)*4
    check(total<=59000000,'Inputs exceed the project size limit')
    assets[i]='data:image/'+mime+';base64,'+data.toString('base64')
  }
  return assets
}
function setups(pr,exports) {
  check(Array.isArray(exports)&&exports.length<=100,'exports must contain at most 100 items')
  let pixels=0
  const list=[]
  for(const request of exports){
    shape(request,'','clip format scale frame background columns padding')
    const {format='godot',clip='all',scale=1,frame=0,padding=0,background='transparent'}=request
    check(['atlas','frames','gif','frame','layers','godot','blender','all'].includes(format),'Unknown export format')
    check(Number.isFinite(scale)&&scale>=.0625&&scale<=4,'scale must be 0.0625..4')
    check(Number.isInteger(padding)&&padding>=0&&padding<=32,'padding must be 0..32')
    check(background==='transparent'||typeof background==='string'&&/^#[a-f0-9]{6}$/i.test(background),'Use transparent or #RRGGBB for background')
    check(!engine.layerExport(format)||background==='transparent','Layer and rig exports need a transparent background')
    check(format==='frame'||request.frame===undefined,'--frame requires --format frame')
    const clips=clip==='all'?pr.clips:[engine.clipOf(pr,clip)]
    if(engine.isRigFormat(format)){
      check(!padding&&request.columns===undefined,'Skeleton export does not use atlas padding or columns')
      let rig=list.find(j=>j.type===format)
      if(!rig){rig={type:format,scale,clips:[]};list.push(rig)}
      check(scale===rig.scale,'Use one scale per skeleton export')
      for(const c of clips)if(!rig.clips.includes(c.id))rig.clips.push(c.id)
      continue
    }
    const w=Math.max(1,Math.round(pr.width*scale)),h=Math.max(1,Math.round(pr.height*scale))
    check(w*h<=24500000,'Frame too large')
    for(const c of clips){
      const cols=request.columns??Math.ceil(Math.sqrt(c.frames*h/w))
      check(Number.isInteger(cols)&&cols>=1&&cols<=600,'columns must be 1..600')
      for(const type of format==='all'?['atlas','frames','gif']:[format]){
        if(type==='frame')engine.checkFrame(c,frame)
        if(type==='gif')check(w*h<=3000000&&w*h*c.frames<=100000000,'GIF too large. Lower scale.')
        pixels+=w*h*(type==='frame'?1:c.frames)*(engine.layerExport(type)?pr.layers.filter(l=>l.kind==='ink'||l.kind==='image').length:1)
        check(pixels<=550000000,'Job too large, lower the scale or split the exports')
        list.push({type,clip:c.id,name:c.id,w,h,cols:Math.min(cols,c.frames),gap:padding,bg:background==='transparent'?null:background,frame})
      }
    }
  }
  return list
}
async function putFile(dest,bytes) {
  check(/\.spool$/i.test(dest),'Project output must have a .spool extension')
  check(bytes.length<=maxBytes,'Project exceeds 64 MB')
  await fs.writeFile(dest,bytes,{flag:'wx'})
}
async function outputFolder(dest,fn){
  check(!existsSync(dest),'Output exists, choose a new directory: '+dest)
  const temp=await fs.mkdtemp(path.join(path.dirname(dest),'.spool-'))
  try {
    const result=await fn(temp)
    check(!existsSync(dest),'Output directory already exists')
    await fs.rename(temp,dest)
    return result
  } catch(e){await fs.rm(temp,{recursive:true,force:true});throw e}
}
async function getBytes(invoke,index,size) {
  const pieces=[]
  for(let off=0;off<size;off+=3000000){
    const p=await invoke('readChunk',index,off,3000000)
    pieces.push(Buffer.from(p,'base64'))
  }
  const file=Buffer.concat(pieces)
  check(file.length===size,'Incomplete image from renderer')
  return file
}
async function runJob(job,base,root=null) {
  const {command,source,ops=[],exports=[],out}=job
  const p=await sourceProject(source,base,root)
  if(command==='inspect')return engine.inspect(p)
  if(command==='pose')return engine.pose(p,job.clip,job.frame)
  const dest=command==='preview'?null:await resolvePath(base,out,root,true)
  if(dest)check(!existsSync(dest),'Output already exists: '+out)
  const assets=await inputs(p,ops,base,root)
  const visualOps=ops.some(o=>o?.op==='image'||o?.op==='preset'&&o.layer)
  const needCanvas=visualOps||exports.length>0
  async function execute(invoke) {
    let pr=p
    if(!visualOps)pr=await engine.processOps(p,ops)
    if(invoke){
      const edited=await invoke('load',pr,visualOps?ops:[],assets)
      if(visualOps)pr=engine.validateProject(edited)
    }
    const jobs=setups(pr,exports)
    const bytes=Buffer.from(JSON.stringify(pr))
    if(command==='preview'){
      const [spec]=jobs
      const [[,size]]=await invoke('generate',spec)
      return (await getBytes(invoke,0,size)).toString('base64')
    }
    const result={out,clips:pr.clips.map(c=>c.id),files:[]}
    if(command==='init'||command==='apply') {
      await putFile(dest,bytes);result.files.push(out)
      return result
    }
    return outputFolder(dest,async folder=>{
      if(command==='run'){
        await putFile(path.join(folder,'project.spool'),bytes)
        result.files.push('project.spool')
      }
      for(const j of jobs){
        const entries=await invoke('generate',j)
        for(const [i,[file,size]] of entries.entries()){
          const expected=j.type==='blender'?
            /^Blender\/(rig\.json|import_spool\.py|art\/[a-zA-Z0-9_]+\.png)$/.test(file):j.type==='godot'?
            /^(project\.godot|demo\.(gd|tscn)|spool\/(Character\.tscn|Spool(Rig|Motion|Mesh|Goal)\.gd|art\/[a-zA-Z0-9_]+\.png))$/.test(file):
            /^[a-zA-Z0-9_/-]+\.(png|gif|json)$/.test(file)&&!path.isAbsolute(file)
          check(expected,'Unexpected renderer file name')
          const data=await getBytes(invoke,i,size)
          const target=path.join(folder,file)
          await fs.mkdir(path.dirname(target),{recursive:true})
          await fs.writeFile(target,data,{flag:'wx'})
          result.files.push(file)
        }
      }
      return result
    })
  }
  return needCanvas?renderer(execute):execute(null)
}
