// У мягкого рисунка уже есть кости с весами. Ему нужна отдельная опора только для дочерних деталей.
function nativeBones(pr) {
  const parents=new Set(pr.layers.map(l=>l.parent))
  return controls(pr).filter(l=>l.kind!=='folder'&&l.kind!=='target'&&(!l.skin||parents.has(l.id)))
}
// Атласы не участвуют в экспорте рига. На каждый рисунок приходится одна текстура.
async function rigFiles(pr,ids,scale=1,step=()=>{},format='godot') {
  const blender=format==='blender',parts=[]
  const examples=/*EXAMPLE*/
  const clips=ids.map(id=>pr.clips.find(c=>c.id===id))
  if(!clips.length||clips.some(c=>!c))throw Error('Выберите анимацию для экспорта.')
  if(!pr.layers.some(drawable)&&!pr.bones.length)throw Error('Добавьте рисунок или кость.')
  const files=blender?[]:Object.entries(examples),art=new Map(),plan=[]
  const rest=solveTransforms(pr,baseClip,0,plan)
  const initial=pr.bones.some(b=>b.smart)?solveTransforms(pr,{...baseClip},0):rest
  const [ox,oy]=rest.root?.layer.base||[pr.width/2,pr.height]
  const origin=atRest(ox,oy),world=id=>rest[id]?.world||origin
  const projectPose=id=>relativePose(origin,world(id))
  const q=v=>JSON.stringify(v,(k,x)=>typeof x==='string'?x.replace(/[\u0000-\u001f]/g,' '):x)
  const num=x=>Math.round(x*1e7)/1e7
  const vec=(x,y)=>'Vector2('+num(x)+', '+num(y)+')'
  const packed=a=>'PackedVector2Array('+a.flat().map(num).join(', ')+')'
  const tr=v=>{
    const c=num(Math.cos(v[2]*rad)*v[3]),s=num(Math.sin(v[2]*rad)*v[3])
    return 'Transform2D('+[c,s,-s,c,num(v[0]),num(v[1])].join(', ')+')'
  }
  const node=(name,type,parent)=>'[node name='+q(name)+' type="'+type+'"'+(parent?' parent='+q(parent):'')+']'
  const rs=['[ext_resource type="Script" path="SpoolRig.gd" id="script"]',
    '[ext_resource type="Script" path="SpoolGoal.gd" id="goal"]']
  const tree=[],layers=[],clock=[],shapes=[]
  const data=Object.fromEntries(controls(pr).map(l=>{
    const {id,name,kind,parent,base,hidden,length,limits,ik,width,height,pivot,pins,falloff,rigid}=l
    return [id,{name,kind,parent,base,folder:folderOf(pr,l),length,limits,ik,hidden,width,height,pivot,pins,falloff,rigid,skin:l.skin?true:undefined}]
  }))
  const boneData=nativeBones(pr)
  const parent=l=>limbSpec[l.id]?.[2]??l.parent
  const paths={}
  const angles={root:[144,-90],head:[76,-90],body:[55,-90],face:[32,40],skirt:[53,90],bow:[48,170],antenna:[59,-103],duster:[155,-90]}
  function branch(id) {
    for(const l of boneData.filter(b=>parent(b)===id)){
      const path=id?paths[id]+'/':''
      paths[l.id]=path+l.id
      const t=tr(relativePose(world(id),world(l.id))),[len,ang]=angles[l.id]||[l.length||28,0]
      tree.push(node(l.id,'Bone2D',id?'Skeleton2D/'+paths[id]:'Skeleton2D'),'transform = '+t,'rest = '+t,
        'auto_calculate_length_and_angle = false','length = '+num(len),'bone_angle = '+ang,
        'metadata/spool_name = '+q(l.name),'metadata/spool_id = '+q(l.id),'')
      branch(l.id)
    }
  }
  branch(null)
  if(Object.keys(paths).length!==boneData.length)throw Error('Проверьте иерархию костей.')
  tree.push(node('Targets','Node2D','.'),'')
  for(const b of pr.bones.filter(b=>b.ik)){
    const id=b.ik.target,n=rest[id]
    tree.push(node(id,'Marker2D','Targets'),'position = '+vec(n.goal[0]-ox,n.goal[1]-oy),
      'script = ExtResource("goal")','influence = '+b.ik.weight,'bend = '+b.ik.bend,
      'allow_stretch = '+b.ik.stretch,'metadata/spool_id = '+q(id),'')
  }
  async function texture(id,l,draw) {
    if(art.has(id))return art.get(id)
    const image=l.kind==='image',grid=image||l.id==='skirt'
    const w=grid?l.width:512,h=grid?l.height:512
    const density=scale*(image?1:2)
    const W=Math.max(1,Math.round(w*density)),H=Math.max(1,Math.round(h*density))
    if(W*H>24500000||W>8192||H>8192)throw Error('Слишком крупная текстура для рига. Уменьшите разрешение.')
    const sx=W/w,sy=H/h,cv=surface(W,H),c=cv.getContext('2d',{willReadFrequently:!grid})
    const pivot=grid?l.pivot:[w/2,h/2]
    c.scale(sx,sy)
    if(image)c.drawImage(bitmaps.get(l.src).img,0,0)
    else {c.translate(...pivot);Ink.begin(c);draw()}
    let x=0,y=0,r=W,b=H,out=cv
    if(!grid){
      x=W;y=H;r=0;b=0
      const pixels=c.getImageData(0,0,W,H).data
      for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(pixels[4*(i+j*W)+3]){
        x=Math.min(i,x);y=Math.min(j,y);r=Math.max(r,i+1);b=Math.max(b,j+1)
      }
      x=Math.max(x-2,0);y=Math.max(y-2,0);r=Math.min(W,r+2);b=Math.min(H,b+2)
      if(x>=r||y>=b)throw Error('Не удалось отрисовать деталь '+id)
      out=surface(r-x,b-y)
      out.getContext('2d').drawImage(cv,-x,-y)
    }
    const name=(blender?'Blender':'spool')+'/art/'+id+'.png',key='t'+art.size
    files.push([name,await png(out)])
    rs.push('[ext_resource type="Texture2D" path='+q(name.slice(6))+' id="'+key+'"]')
    const info={key,id,sx,sy,w:r-x,h:b-y,x:x/sx-pivot[0],y:y/sy-pivot[1]}
    art.set(id,info)
    cv.width=out.width=1
    return info
  }
  function mesh(l,path,name,t,bone,offset=atRest(),role=''){
    const grid=canMesh(l)&&(l.skin||l.pins.length||clips.some(c=>c.cloth?.[l.id]?.enabled))
    let vertices,uv,polygons=[],weights=[],base,faces,matrix
    if(grid){
      const m=meshAt(rest[l.id]),idx=new Map(m.vertices.map((v,i)=>[v,i]))
      faces=m.triangles.map(tri=>tri.map(v=>idx.get(v)))
      if(!blender)polygons=faces.map(tri=>'PackedInt32Array('+tri.join(', ')+')')
      vertices=m.vertices.map(p=>[p.x-l.pivot[0],p.y-l.pivot[1]])
      base=m.vertices.map(p=>[p.u,p.t])
      uv=base.map(([u,v])=>[u*t.sx,v*t.sy])
      if(l.skin){
        matrix=base.map(([u,v])=>weightsAt(l.skin,u,v))
        if(!blender)for(const id of l.skin.bones)weights.push(q(paths[id]),'PackedFloat32Array('+matrix.map(row=>num(row[id]||0)).join(', ')+')')
      }
    }else{
      uv=[[0,0],[t.w,0],[t.w,t.h],[0,t.h]]
      vertices=uv.map(([x,y])=>[x/t.sx+t.x,y/t.sy+t.y])
    }
    if(!blender&&!weights.length)weights.push(q(paths[bone]),'PackedFloat32Array('+vertices.map(()=>1).join(', ')+')')
    const bind=projectPose(bone),shape=vertices.map(([x,y])=>{
      if(role==='eyeL')x*=1.06
      if(role==='eyeR')x*=-.87
      if(role==='legLink'||role==='armLink')y*=rest[bone].layer.length/(role==='legLink'?56:43)
      return point(bind,...point(offset,x,y))
    })
    if(blender){
      parts.push({id:l.id,name,bone,image:t.id,role,verts:shape,uv:uv.map(([x,y])=>[x/t.w,1-y/t.h]),faces,matrix,
        source:role?vertices:undefined,grid:!!base,bind})
      return
    }
    const up='../'.repeat(path.split('/').length+1)
    shapes.push(node(name,'Polygon2D',path),'texture = ExtResource("'+t.key+'")',
      'skeleton = NodePath("'+up+'Skeleton2D")','polygon = '+packed(shape),'uv = '+packed(uv),
      'bones = ['+weights.join(', ')+']')
    if(polygons.length)shapes.push('polygons = ['+polygons.join(', ')+']')
    if(role==='armLink'||role==='legLink')shapes.push('metadata/spool_link = '+q(bone),'metadata/spool_length = '+(role==='armLink'?43:56))
    if(role||grid){
      shapes.push('metadata/spool_role = '+q(role||'mesh'),'metadata/spool_bind = '+tr(bind),
        'metadata/spool_source = '+packed(base||vertices))
      if(role.startsWith('lid')||role==='smile')shapes.push('visible = false')
    }
    shapes.push('')
  }
  const visParent=l=>l.id==='face'?'head':l.folder||null
  let count=0
  const imageIDs=new Map()
  async function emit(id,path){
    for(const l of pr.layers.filter(l=>l.id!=='root'&&visParent(l)===id)){
      const p=path+'/'+l.id
      layers.push(node(l.id,'Node2D',path),'metadata/spool_id = '+q(l.id),'metadata/spool_name = '+q(l.name))
      if(l.hidden)layers.push('visible = false')
      if(drawable(l)&&initial[l.id].inactive)layers.push('modulate = Color(1, 1, 1, 0)')
      layers.push('')
      if(drawable(l)){
        await step(count++)
        const part=async(name,key,draw,bone=l.id,offset=atRest(),role='')=>mesh(l,p,name,await texture(key,l,draw),bone,offset,role)
        const far=l.id.endsWith('R')
        if(limbSpec[l.id]){
          const [,a,b]=limbSpec[l.id],arm=l.id.startsWith('hand')
          for(const [id,top] of [[a,true],[b,false]]){
            const method=arm?top?'armTop':'armBase':top?'legTop':'legBase'
            await part(top?'Upper':'Lower',id,()=>Ink[method](far),id,atRest(0,0,-90),arm?'armLink':'legLink')
          }
          if(!l.mountOnly)await part('Tip',l.id,()=>arm?Ink.glove(far):Ink.boot(far))
        }else if(l.id==='face'){
          for(const key of ['L','R']){
            const left=key==='L'
            await part('Eye'+key,'eye',()=>Ink.eye(0,0,1,1,0),l.id,atRest(left?-7:76,left?21:17),'eye'+key)
            await part('Lid'+key,'lid',()=>Ink.eye(0,0,1,0,0),l.id,atRest(),'lid'+key)
          }
          await part('Mouth','mouth',Ink.mouth,l.id,atRest(36,45,-5))
          await part('Smile','smile',Ink.smile,l.id,atRest(),'smile')
          for(const key of ['L','R'])await part('Blush'+key,'blush',Ink.blush,l.id,key==='L'?atRest(-31,47,-8):atRest(91,39,-8,.74),'blush'+key)
        }else if(l.id==='bow'){
          await part('RibbonL','ribbonL',Ink.ribbonL,l.id,atRest(-2,1),'ribbonL')
          await part('RibbonR','ribbonR',Ink.ribbonR,l.id,atRest(-5,1,8),'ribbonR')
          await part('Knot','knot',Ink.knot)
        }else if(l.kind==='image'){
          if(!imageIDs.has(l.src))imageIDs.set(l.src,'image_'+imageIDs.size)
          await part('Art',imageIDs.get(l.src))
        }else if(!l.mountOnly)await part('Art',l.id,()=>Ink[l.id](l.base))
        layers.push(...shapes.splice(0))
      }
      await emit(l.id,p)
    }
  }
  await emit(null,'Layers')
  if(blender) {
    const bones=boneData.map(l=>{
      const [length,axis]=angles[l.id]||[l.length||28,0]
      return {id:l.id,parent:parent(l),bind:projectPose(l.id),axis,length}
    })
    const data={format:'spool.blender.1',name:pr.name,size:[pr.width,pr.height],origin:[ox,oy],bones,parts}
    return blenderFiles(pr,clips,data,files,step,count)
  }
  const labels={},motion={},library=[]
  for(const [i,c] of clips.entries()){
    const key=c.id==='RESET'?'_RESET':c.id,anim='Motion_'+i,d=c.frames/c.fps
    labels[key]=c.name
    motion[key]={frames:c.frames,fps:c.fps,tracks:c.tracks,blinks:c.blinks||[],cloth:c.cloth||{}}
    library.push('&'+q(key)+': SubResource("'+anim+'")')
    clock.push('[sub_resource type="Animation" id="'+anim+'"]','resource_name = '+q(key),'length = '+d,'loop_mode = 1','step = '+1/c.fps,
      'tracks/0/type = "value"','tracks/0/path = NodePath(".:phase")','tracks/0/interp = 1','tracks/0/loop_wrap = false',
      'tracks/0/keys = { "times": PackedFloat32Array(0, '+d+'), "transitions": PackedFloat32Array(1, 1), "update": 0, "values": [0.0, 1.0] }','')
  }
  const scene=['[gd_scene load_steps='+(rs.length+clips.length+2)+' format=3]','',...rs,'',...clock,
    '[sub_resource type="AnimationLibrary" id="Library"]','_data = {'+library.join(', ')+'}','','[node name="Character" type="Node2D"]','script = ExtResource("script")',
    'metadata/spool_name = '+q(pr.name),'metadata/spool_size = '+vec(pr.width,pr.height),'metadata/spool_origin = '+vec(ox,oy),
    'metadata/spool_smart = '+q(pr.bones.some(b=>b.smart)?smartRules(pr):[]),
    'metadata/spool_clips = '+q(labels),'metadata/spool_motion = '+q(motion),'metadata/spool_controls = '+q(data),'metadata/spool_plan = '+q(plan),'',
    node('Skeleton2D','Skeleton2D','.'),'',...tree,node('Layers','Node2D','.'),'',...layers,
    node('AnimationPlayer','AnimationPlayer','.'),'libraries = {&"": SubResource("Library")}',
    'autoplay = &'+q(labels.idle?'idle':Object.keys(labels)[0]),''].join('\n')
  files.push(['spool/Character.tscn',scene])
  return files
}
