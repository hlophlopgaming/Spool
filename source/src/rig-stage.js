function boneStroke(a,b,selected=false,link=false){
  const [x,y]=screen(a),[X,Y]=screen(b),d=Math.hypot(X-x,Y-y)
  if(d<.05)return
  const color=selected?'#ffc779':link?'#ccbcff':'#83ebd1'
  ctx.save()
  ctx.translate(x,y);ctx.rotate(Math.atan2(Y-y,X-x))
  ctx.beginPath();ctx.moveTo(0,0)
  const w=clamp(d*.1,2.5,7.4)
  ctx.lineTo(w*1.6,-w);ctx.lineTo(d,0);ctx.lineTo(w*1.6,w);ctx.closePath()
  ctx.fillStyle=color+(selected?'ea':'b5');ctx.fill()
  ctx.strokeStyle='#271e38';ctx.lineWidth=2.8;ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=1.15;ctx.stroke()
  dotHandle(0,0,selected?5.6:4.5,color)
  dotHandle(d,0,selected?4.5:3.4,color)
  ctx.restore()
}
function guide(a,b){
  ctx.beginPath();ctx.moveTo(...screen(a));ctx.lineTo(...screen(b))
  ctx.save();ctx.setLineDash([4,3]);ctx.lineWidth=2.6;ctx.strokeStyle='#271e38ab';ctx.stroke()
  ctx.lineWidth=1;ctx.strokeStyle='#ffeaba';ctx.stroke();ctx.restore()
}
function goalPoint(n){return n.goal||n.world}
function showRig(){
  ctx.save()
  const list=Object.values(nodes).filter(n=>rigItem(n.layer)&&!n.layer.faceSet&&n.world[4])
  for(const n of list){
    const l=n.layer,p=nodes[l.parent]
    if(!p||isGoal(l))continue
    if(l.kind==='bone'){
      const origin=p.layer.kind==='bone'?tipOf(p):p.world
      if(dist(origin,n.world)>1)guide(origin,n.world)
    }
    else guide(handlePoint(p),handlePoint(n))
  }
  for(const n of list){
    const l=n.layer
    if(l.kind==='bone')boneStroke(n.world,tipOf(n),selected===l.id)
    else if(!isGoal(l)){
      const q=handlePoint(n),lead=selected===l.id
      if(l.kind==='ink'&&dist(q,n.world)>15)boneStroke(n.world,q,lead,true)
      dotHandle(...screen(q),lead?7:5,l.locked?'#888594':lead?'#ffc779':'#e7dcff')
    }
  }
  for(const n of list.filter(n=>isGoal(n.layer))){
    const q=goalPoint(n),b=chainFor(n.layer.id)
    if(b&&dist(tipOf(nodes[b.id]),q)>1)guide(tipOf(nodes[b.id]),q)
    const [x,y]=screen(q),r=n.layer.id===selected?10:8
    dotHandle(x,y,r,'#3d283ce6','#ffc9a6',1.8)
    ctx.beginPath();ctx.moveTo(x-r-3,y);ctx.lineTo(x+r+3,y);ctx.moveTo(x,y-r-3);ctx.lineTo(x,y+r+3)
    ctx.lineWidth=1.8;ctx.strokeStyle='#ffac77';ctx.stroke()
    dotHandle(x,y,3,'#ffedc7')
  }
  if(drag?.mode==='bone')boneStroke(drag.start,scenePos(drag.last),true)
  ctx.restore()
}
function nearHandle(x,y) {
  let nearest=null,best=14
  for(const n of Object.values(nodes)) {
    const l=n.layer
    if(!n.world[4]||l.faceSet||locked(l)||!rigItem(l)&&l.id!==selected)continue
    const q=[x,y]
    let d=dist(q,screen(isGoal(l)?goalPoint(n):handlePoint(n)))
    if(l.kind==='bone'){
      const a=screen(n.world),b=screen(tipOf(n)),dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
      d=dist(q,[a[0]+t*dx,a[1]+t*dy])+3
    }
    if(d<best){best=d;nearest=l.id}
  }
  return nearest
}
function showWeightMap(){
  const n=nodes[selected],l=n.layer,s=l.skin,m=meshAt(n)
  const pos=p=>screen(point(n.world,p.x-l.pivot[0],p.y-l.pivot[1]))
  const val=p=>weightsAt(s,p.u,p.t)[weightBone]||0
  const color=w=>'hsl('+Math.round(236-222*w)+' 91% 59%)'
  ctx.save()
  for(const [a,b,c] of m.triangles){
    ctx.beginPath();ctx.moveTo(...pos(a));ctx.lineTo(...pos(b));ctx.lineTo(...pos(c));ctx.closePath()
    ctx.fillStyle=color((val(a)+val(b)+val(c))/3);ctx.globalAlpha=.37;ctx.fill()
    ctx.strokeStyle='#241940';ctx.lineWidth=.8;ctx.globalAlpha=.62;ctx.stroke()
  }
  ctx.globalAlpha=1
  for(const p of m.vertices)dotHandle(...pos(p),3.1,color(val(p)),'#261e32',1)
  for(const id of s.bones){
    const b=nodes[id]
    if(b.layer.kind==='bone')boneStroke(b.world,tipOf(b),id===weightBone)
    else dotHandle(...screen(b.world),6,id===weightBone?'#ffc779':'#d5c3ff')
  }
  if(brushPos){
    ctx.beginPath();ctx.arc(...brushPos,brushRadius*scale*n.world[3],0,Math.PI*2)
    ctx.strokeStyle='#30263a';ctx.lineWidth=3;ctx.stroke()
    ctx.strokeStyle='#fff6df';ctx.lineWidth=1.5;ctx.stroke()
  }
  ctx.restore()
}
function startRigDrag(e,pos,q) {
  if(tool==='bone'){
    let start=q,anchor=null,best=16
    if(!e.shiftKey)for(const n of Object.values(nodes)){
      if(n.layer.faceSet||!rigItem(n.layer)||locked(n.layer)||n.layer.kind==='target')continue
      const p=n.layer.kind==='bone'?tipOf(n):n.world
      const d=dist(q,p)*scale
      if(d<best){best=d;start=p.slice(0,2);anchor=n}
    }
    drag={mode:tool,pointer:e.pointerId,start,anchor,last:pos}
  }else{
    const l=active()
    if(!l?.skin||locked(l)||l.skin.bones.length<2)return
    drag={mode:tool,pointer:e.pointerId,last:pos,before:snapshot(),changed:0}
    moveRigDrag(drag,pos,q,e)
  }
  stage.setPointerCapture(e.pointerId)
}
function moveRigDrag(d,pos,q,e){
  if(d.mode==='weight'){
    brushPos=pos
    const n=nodes[selected],l=n.layer,p=local(n.world,...q),x=p[0]+l.pivot[0],y=p[1]+l.pivot[1]
    if(x>=0&&x<=l.width&&y>=0&&y<=l.height)d.changed+=paintWeights(l,weightBone,x,y,brushRadius,e.shiftKey?0:brushValue)
  }
  paintStage()
}
function endRigDrag(d,cancel){
  if(d.mode==='weight'){
    if(cancel)restore(d.before)
    else if(d.changed)commit(d.before)
    else paintStage()
    return
  }
  const end=scenePos(d.last),n=d.anchor,a=d.start,p=n?.world||atRest(),len=dist(a,end)
  if(cancel||len*scale<5){paintStage();return}
  const [x,y]=local(p,...a)
  const id=unusedId('bone',controls(project)),layer=layerById(bindNext)
  const ok=edit(()=>{
    const name=layer?('Кость · '+layer.name).slice(0,68):'Кость '+id.slice(4)
    addBone(project,id,name,n?.layer.id||null,x,y,len/p[3],angleDelta(direction(a,end)-p[2]))
    if(layer){
      if(locked(layer)||layer.skin)throw Error('Для привязки нужен свободный слой.')
      reparent(project,layer,id,restPose(project))
      bindNext=null;tool='select'
    }
    selected=id;rigFolded.clear()
  })
  if(layer&&ok)toast('«'+layer.name+'» закреплён на кости. Теперь выберите кадр и поверните кость.')
  ensureVisible('layers');ensureVisible('tracks')
}
stage.addEventListener('pointerleave',()=>{if(tool==='weight'){brushPos=null;paintStage()}})
