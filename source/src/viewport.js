const stage=$('stage'),ctx=stage.getContext('2d'),view=$('view')
let camera={zoom:1,x:0,y:0},scale=1,ox=0,oy=0,drag=null,drawNet=false
const tone={
  paper:['#f2efe7','#e8e5df','#8c847b45','#625b5a'],
  night:['#383a46','#30313b','#bebed830','#d3cfe0'],
  white:['#fff','#eeeff2','#64687533','#555862'],
  alpha:['#d7d8dd','#c8c9d0','#70688435','#444654']
}
function fitView() {camera={zoom:1,x:0,y:0};if(nodes)paintStage()}
function zoomAt(factor,x=view.clientWidth/2,y=view.clientHeight/2) {
  const z=clamp(camera.zoom*factor,.1,14),r=z/camera.zoom
  camera.x+= (x-view.clientWidth/2-camera.x)*(1-r)
  camera.y+= (y-view.clientHeight/2-camera.y)*(1-r)
  camera.zoom=z;paintStage()
}
function setTool(t) {
  if(t==='weight'&&!active()?.skin)return
  if(t==='weight'&&!active().skin.bones.includes(weightBone))weightBone=active().skin.bones[0]
  forgetKeys()
  tool=t
  if(t!=='bone')bindNext=null
  if(t==='pin')drawNet=true
  if(tool!=='pan')pause()
  if(tool!=='pin')pinIndex=-1
  nodes=workspacePose()
  updateTools();renderFields();syncFields();syncTimeline();paintStage()
}
function updateTools() {
  syncWorkspace()
  all('[data-tool]').forEach(b=>highlight(b,b.dataset.tool===tool))
  highlight(btn('drawBone'),tool==='bone')
  highlight(btn('skeleton'),showBones);highlight(btn('onion'),showOnion);highlight(btn('grid'),showGrid)
  stage.style.cursor=tool==='pan'?'grab':tool==='select'?'default':'crosshair'
  $('toolHint').textContent=({bone:'Создание костей · V завершить',weight:'Веса · Shift стирает',rotate:'Вращение',pan:'Панорама',pivot:'Укажите центр вращения',pin:canMesh(active())?'Точки · Shift — закрепить':'Суставы'})[tool]||''
}
function dotHandle(x,y,r,fill,stroke='#21222a',width=1.5) {
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()
}
function handlePoint(n) {
  if(n.layer.id==='face')return point(n.world,36,27)
  if(n.layer.id==='duster')return point(n.world,0,-111)
  if(n.layer.id==='antenna')return point(n.world,-13,-56)
  if(n.layer.id==='body')return point(n.world,0,-37)
  if(n.layer.id==='skirt')return point(n.world,0,29)
  if(n.layer.id==='bow')return point(n.world,-38,-15)
  return n.world.slice(0,2)
}
function screen(p){return [ox+p[0]*scale,oy+p[1]*scale]}
function pinPoint(n,i) {
  const p=n.layer.pins[i],{vertices,xs,ys}=meshAt(n)
  const v=vertices[ys.indexOf(p.y)*xs.length+xs.indexOf(p.x)]
  return point(n.world,v.x-n.layer.pivot[0],v.y-n.layer.pivot[1])
}
function pinBasis(n,i) {
  if(!n.skin)return n.world
  // Смешение поворотов с равномерным масштабом сохраняет ортогональность осей.
  const {x,y}=n.layer.pins[i],a=n.skin(x,y,x,y),b=n.skin(x+1,y,x,y)
  return compose(n.world,atRest(0,0,direction(a,b),Math.max(.001,dist(a,b))))
}
function showHandles() {
  if(tool==='weight'){showWeightMap();return}
  if(tool==='bone'||showBones||tool==='pin'&&!canMesh(active()))showRig()
  if(tool==='bone'||!active()||!nodes[selected].world[4])return
  const l=active(),a=nodes[selected]
  if(canMesh(l)) {
    const pos=(x,y)=>screen(point(a.world,x-l.pivot[0],y-l.pivot[1]))
    ctx.save()
    if(drawNet) {
      const {vertices,triangles}=meshAt(a)
      ctx.beginPath()
      for(const [u,v,w] of triangles){
        ctx.moveTo(...pos(u.x,u.y));ctx.lineTo(...pos(v.x,v.y));ctx.lineTo(...pos(w.x,w.y));ctx.closePath()
      }
      ctx.lineWidth=1.8;ctx.strokeStyle='#2816567a';ctx.stroke()
      ctx.lineWidth=.75;ctx.strokeStyle='#d2baff';ctx.stroke()
      const cloth=current().cloth?.[l.id]
      if(cloth?.enabled){
        const side=cloth.edge==='left'||cloth.edge==='right',rev=cloth.edge==='bottom'||cloth.edge==='right'
        for(const p of vertices){
          const t=side?p.u/l.width:p.t/l.height
          const held=(rev?1-t:t)<=1/6+1e-6
          if(held||vertices.length<450)dotHandle(...pos(p.x,p.y),held?2.7:1.9,held?'#ff9979':'#d2f8eb','#252436',.85)
        }
      }
    }else if(l.kind==='image'&&!playing){
      ctx.beginPath()
      for(const p of [[0,0],[l.width,0],[l.width,l.height],[0,l.height]])ctx.lineTo(...pos(...p))
      ctx.closePath();ctx.strokeStyle='#795dc7';ctx.lineWidth=1.5;ctx.setLineDash([6,4]);ctx.stroke()
    }
    ctx.restore()
    if(!playing&&tool==='pin')l.pins.forEach((p,i)=>{
      const [x,y]=screen(pinPoint(a,i))
      if(i===pinIndex)dotHandle(x,y,10,'#fff3','#a16dff',2)
      dotHandle(x,y,6,p.fixed?'#ff987c':i===pinIndex?'#b9a2ff':'#f8f3ec')
      dotHandle(x,y,1.6,'#22232f','#22232f',0)
    })
  }
  if(!playing&&(tool==='rotate'||tool==='pivot'||(['image','folder'].includes(l.kind)&&tool==='select'))){
    const [x,y]=screen(a.world)
    if(tool==='rotate'){
      ctx.save();ctx.setLineDash([4,4]);ctx.strokeStyle='#8867bd'
      ctx.beginPath();ctx.arc(x,y,52,0,Math.PI*2);ctx.stroke()
      if(drag){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...drag.last);ctx.stroke()}
      ctx.restore()
    }
    dotHandle(x,y,5,'#c2aaff')
  }
}
function paintStage(){
  const W=view.clientWidth,H=view.clientHeight,dpr=Math.min(3,window.devicePixelRatio||1)
  if(!W||!H||!nodes)return
  if(stage.width!==Math.round(W*dpr)||stage.height!==Math.round(H*dpr)){
    stage.width=Math.round(W*dpr);stage.height=Math.round(H*dpr)
  }
  const w=project.width,h=project.height
  scale=Math.min((W-18)/w,(H-10)/h)*camera.zoom
  if(scale<=0)return
  const width=w*scale,height=h*scale
  ox=(W-width)/2+camera.x;oy=(H-height)/2+camera.y
  const [paper,outer,ink,tip]=tone[previewMode]
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.fillStyle=outer;ctx.fillRect(0,0,W,H)
  ctx.save()
  ctx.beginPath();ctx.rect(ox,oy,width,height);ctx.clip()
  ctx.fillStyle=paper;ctx.fillRect(ox,oy,width,height)
  if(previewMode==='alpha'){
    ctx.fillStyle='#f6f6f8'
    for(let y=0;y<H;y+=12)for(let x=12*(Math.floor(y/12)%2);x<W;x+=24)ctx.fillRect(x,y,12,12)
  }
  ctx.restore()
  if(showGrid){
    let step=scale*20
    while(step<15)step*=2
    while(step>37)step/=2
    ctx.fillStyle=ink
    for(let x=mod(ox+width/2,step);x<W;x+=step)
      for(let y=mod(oy+height/2,step);y<H;y+=step)ctx.fillRect(x-.7,y-.7,1.4,1.4)
  }
  ctx.lineWidth=1;ctx.strokeStyle=ink
  ctx.strokeRect(ox,oy,width,height)
  ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale)
  const root=nodes.root
  if(root&&showFloor&&root.world[4]){
    const [x,y]=root.world
    const lift=nodes.body.world[1]-y+143
    ctx.save()
    ctx.translate(x,y)
    ctx.fillStyle=previewMode==='night'?'#0b0b1680':'#4138421d'
    ctx.beginPath();ctx.ellipse(-10,1,clamp(112+lift*.6,72,132),8,0,0,Math.PI*2);ctx.fill()
    ctx.lineCap='round';ctx.lineWidth=1.3;ctx.strokeStyle=previewMode==='night'?'#d6c6df66':'#544c5855'
    ctx.stroke(new Path2D('M-145 1L116 1M-94 5L61 5M-154 1L-151 1M122 1L129 1M-61 8L-27 8'))
    ctx.restore()
  }
  if(!assembly&&showOnion&&current().frames>1) {
    ctx.save();ctx.globalAlpha=.16
    for(const i of [-1,1])renderScene(ctx,project,current(),frame+i)
    ctx.restore()
  }
  renderScene(ctx,project,current(),frame,nodes)
  ctx.restore()
  if(!playing||showBones||drawNet&&canMesh(active()))showHandles()
  view.style.setProperty('--hint',tip)
  $('zoomVal').textContent=Math.round(scale*100)+'%'
}
const hit=surface(5,5).getContext('2d',{willReadFrequently:true})
function hitLayer(q,pose=nodes) {
  for(const l of frontLayers(true)){
    if(l.id==='face'&&selected!=='face')continue
    if(locked(l)||!pose[l.id].world[4]||!drawable(l))continue
    const n=pose[l.id]
    if(l.kind==='image') {
      const pos=local(n.world,...q)
      const uv=meshSource(n,pos[0]+l.pivot[0],pos[1]+l.pivot[1])
      if(uv&&uv[0]>=0&&uv[1]>=0&&uv[0]<l.width&&uv[1]<l.height&&pixels(l)[4*(Math.floor(uv[1])*l.width+Math.floor(uv[0]))+3]>16)return l.id
    }else{
      hit.resetTransform();hit.clearRect(0,0,5,5)
      hit.translate(2.5,2.5);hit.scale(scale,scale);hit.translate(-q[0],-q[1])
      drawLayer(hit,pose,l.id)
      const data=hit.getImageData(0,0,5,5).data
      for(let k=3;k<data.length;k+=4)if(data[k]>45){
        if(l.id!==selected&&turnParts.some(([id])=>id===l.id)){
          const mount=layerById(l.id==='fingers'?'handL':l.parent)
          if(mount?.mountOnly&&!locked(mount))return mount.id
        }
        return l.id
      }
    }
  }
  return null
}
function cursorPos(e) {
  const rect=stage.getBoundingClientRect()
  return [e.clientX-rect.left,e.clientY-rect.top]
}
function scenePos([x,y]){return [(x-ox)/scale,(y-oy)/scale]}
function pinHit(n,pos) {
  return n.layer.pins.findIndex((_,i)=>{
    const [x,y]=screen(pinPoint(n,i))
    return Math.hypot(x-pos[0],y-pos[1])<13
  })
}
stage.addEventListener('pointerdown',e=>{
  if(e.button===2||drag||e.button>1)return
  if(markedKeys.length)clearPicked()
  stage.focus({preventScroll:true})
  const pos=cursorPos(e),q=scenePos(pos)
  let mode=tool,g,pin=-1
  if(e.button===1||tool==='pan') {
    drag={mode:'pan',pos,x:camera.x,y:camera.y};stage.style.cursor='grabbing'
  }else{
    pause()
    if(setupTool())return startRigDrag(e,pos,q)
    if(!project.layers.length&&!project.bones.length){btn('import').click();return}
    if(tool==='pin'&&canMesh(active())){
      if(locked())return toast('Слой скрыт или заблокирован.')
      const l=active(),n=nodes[selected]
      pin=pinHit(n,pos)
      if(pin===-1) {
        if(l.pins.length>=32)return toast('На одном слое доступно 32 точки.')
        const m=local(n.world,...q),uv=meshSource(n,m[0]+l.pivot[0],m[1]+l.pivot[1])
        if(!uv||!inRange(uv[0],-.01,l.width+.01)||!inRange(uv[1],-.01,l.height+.01))return toast('Укажите место внутри сетки слоя.')
        pin=l.pins.length
        edit(()=>{
          addPin(project,l,clamp(uv[0],0,l.width),clamp(uv[1],0,l.height))
          l.pins[pin].fixed=e.shiftKey;pinIndex=pin
        })
      }else if(e.shiftKey){
        pinIndex=pin;edit(()=>l.pins[pin].fixed=!l.pins[pin].fixed);return
      }
      pinIndex=pin;renderFields();syncFields();paintStage()
      if(l.pins[pin].fixed)return
    }else if(tool==='pivot'&&active()?.kind==='image'){
      const l=active()
      if(locked())return
      const m=local(nodes[selected].world,...q)
      edit(()=>changePivot(project,l,m[0]+l.pivot[0],m[1]+l.pivot[1]))
      setTool('select');return
    }else if(tool!=='rotate') {
      const picked=(e.ctrlKey||e.metaKey)?selected:((showBones||tool==='pin')&&nearHandle(...pos))||hitLayer(q)
      if(!picked)return
      chooseLayer(picked)
      if(e.altKey||active()?.kind==='bone'&&dist(q,nodes[selected].world)*scale>10)mode='rotate'
      else mode='select'
    }
    g=startPose()
    if(!g)return
    const n=nodes[selected],w=n.world,v=n.v
    const basis=mode==='pin'?pinBasis(n,pin):[0,0,w[2]-v[2],w[3]/v[3],1]
    if(mode!=='pin'){
      const [x,y]=point(basis,v[0],v[1])
      basis[0]=w[0]-x;basis[1]=w[1]-y
    }
    drag={mode,pos,last:pos,g,pin,basis,center:n.world.slice(0,2),anchor:local(basis,...q)}
  }
  drag.pointer=e.pointerId
  stage.setPointerCapture(e.pointerId)
})
stage.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId){
    if(tool==='weight'){brushPos=cursorPos(e);paintStage()}
    return
  }
  const pos=cursorPos(e),q=scenePos(pos),d=drag
  d.last=pos
  if(d.mode==='bone'||d.mode==='weight')return moveRigDrag(d,pos,q,e)
  if(d.mode==='pan') {
    camera.x=d.x+pos[0]-d.pos[0];camera.y=d.y+pos[1]-d.pos[1];paintStage();return
  }
  if(Math.hypot(pos[0]-d.pos[0],pos[1]-d.pos[1])<1.5&&!d.g.changed)return
  const v=d.g.initial.slice()
  if(d.mode==='rotate'){
    const [x,y]=d.center,src=scenePos(d.pos)
    const a=Math.atan2(q[1]-y,q[0]-x)-Math.atan2(src[1]-y,src[0]-x)
    v[2]+=mod(a/rad+180,360)-180
    if(e.shiftKey)v[2]=Math.round(v[2]/15)*15
  }else{
    const m=local(d.basis,...q),i=d.mode==='pin'?5+d.pin*2:0
    let dx=m[0]-d.anchor[0],dy=m[1]-d.anchor[1]
    if(e.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0}
    v[i]+=dx;v[i+1]+=dy
  }
  during(d.g,v)
})
function finishDrag(e,cancel=false) {
  if(!drag||e&&drag.pointer!==e.pointerId)return
  const d=drag;drag=null
  if(stage.hasPointerCapture(d.pointer))stage.releasePointerCapture(d.pointer)
  if(d.mode==='bone'||d.mode==='weight')return endRigDrag(d,cancel)
  if(d.mode==='pan'){updateTools();return}
  if(d.g.touched||cancel)endPose(d.g,cancel)
  else paintStage()
}
stage.addEventListener('pointerup',e=>finishDrag(e))
stage.addEventListener('pointercancel',e=>finishDrag(e,true))
stage.addEventListener('lostpointercapture',e=>finishDrag(e))
stage.addEventListener('dblclick',e=>{
  if(tool==='select'&&selected==='head'&&hitLayer(scenePos(cursorPos(e)))==='head')chooseLayer('face')
})
stage.addEventListener('wheel',e=>{
  e.preventDefault()
  if(!drag)zoomAt(Math.exp(-clamp(e.deltaY,-220,220)*.0016),...cursorPos(e))
},{passive:false})
