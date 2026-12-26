const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), mod=(x,n)=>(x%n+n)%n
const round=x=>Math.round(x*1000)/1000
const atRest=(x=0,y=0,r=0,s=1,o=1,...more)=>[x,y,r,s,o,...more]
const point=(t,x=0,y=0)=>{
  const a=t[2]*rad, c=Math.cos(a)*t[3],s=Math.sin(a)*t[3]
  return [t[0]+c*x-s*y, t[1]+s*x+c*y]
}
const local=(t,x,y)=>point([0,0,-t[2],1/t[3]],x-t[0],y-t[1])
function compose(parent,v) {
  return [...point(parent,v[0],v[1]),parent[2]+v[2],parent[3]*v[3],parent[4]*v[4]]
}
function apply(ctx,t) {
  ctx.translate(t[0],t[1]);ctx.rotate(t[2]*rad);ctx.scale(t[3],t[3])
  ctx.globalAlpha*=clamp(t[4],0,1)
}
function sample(track,f,n,base) {
  if(!track?.length) return base.slice()
  if(track.length===1) return track[0].v.slice()
  f=mod(f,n)
  let i=track.findIndex(k=>k.f>f)
  if(i<0) i=0
  const key=d=>track[mod(i+d,track.length)], b=key(-1),c=key(0)
  if(b.f===f||b.ease==='hold') return b.v.slice()
  const dt=mod(c.f-b.f,n), t=mod(f-b.f,n)/dt
  if(b.ease==='linear'||b.ease==='ease') {
    const u=b.ease==='linear'?t:t*t*(3-2*t)
    return b.v.map((v,j)=>v+(c.v[j]-v)*u)
  }
  // Циклическая кубическая интерполяция без выбросов у крайних поз.
  const a=key(-2),d=key(1),left=mod(b.f-a.f,n),right=mod(d.f-c.f,n)
  const slope=(p,q)=>p*q<=0?0:2*p*q/(p+q)
  return b.v.map((v,j)=>{
    const w=c.v[j], m=(w-v)/dt
    const start=slope((v-a.v[j])/left,m)*dt, end=slope(m,(d.v[j]-w)/right)*dt
    return v+(w-v)*t*t*(3-2*t)+t*(1-t)*((1-t)*start-t*end)
  })
}
// Метка означает первый полностью закрытый кадр. Огибающая не меняет ключи выражения.
function blinkWeight(clip,f) {
  if(!clip.blinks?.length)return 1
  const span=Math.max(1,Math.min(clip.fps/24,clip.frames/5))
  let weight=1
  for(const center of clip.blinks) {
    const t=mod(f-center,clip.frames)
    if(t<span) return 0
    weight=Math.min(weight,clamp((t-span)/(2*span),0,1),clamp((clip.frames-t)/span,0,1))
  }
  return weight
}
const authored=n=>n.input||n.v
function visibleValues(node) {
  if(!node.display)return node.v
  return node.display
}
function poseAt(pr,clip,f,rest=false) {
  const nodes=solveTransforms(pr,clip,f)
  if(!rest&&pr.layers.some(l=>l.skin)){
    const bind=restPose(pr)
    for(const l of pr.layers)if(l.skin)nodes[l.id].skin=skinMotion(nodes[l.id],nodes,bind)
  }
  if(clip.cloth)for(const [id,cfg] of Object.entries(clip.cloth)){
    if(cfg.enabled)nodes[id].deform=clothDeform(pr,nodes[id],nodes,clip,f,cfg)
  }
  if(nodes.face&&clip.blinks?.length) {
    const face=nodes.face
    face.display=face.v.slice()
    face.display[5]*=blinkWeight(clip,f)
  }
  return nodes
}
function keyAt(clip,id,f) {return clip.tracks[id]?.find(k=>k.f===f)}
function setKey(clip,id,f,v,ease) {
  const track=clip.tracks[id]??=[]
  const k=keyAt(clip,id,f)
  if(k) { k.v=v.slice(); if(ease)k.ease=ease }
  else {track.push({f,v:v.slice(),ease:ease||'smooth'});track.sort((a,b)=>a.f-b.f)}
}
function drawLayer(ctx,nodes,id) {
  const n=nodes[id],w=n.world
  if(!w[4]||!drawable(n.layer))return
  ctx.save()
  if(n.layer.kind==='image') {
    apply(ctx,w)
    drawImageLayer(ctx,n)
  }else {
    Ink.begin(ctx)
    const far=id==='footR'||id==='handR'
    if(id==='footL'||id==='footR') limb(ctx,nodes,n,far,false)
    if(id==='handL'||id==='handR') limb(ctx,nodes,n,far,true)
    apply(ctx,w)
    if(n.layer.mountOnly){ctx.restore();return}
    if(id==='footL'||id==='footR') Ink.boot(far)
    else if(id==='handL'||id==='handR') Ink.glove(far)
    else if(id==='skirt'&&(n.deform||n.layer.pins.length))Ink.skirt(n.v,skirtMap(n))
    else Ink[id](visibleValues(n))
  }
  ctx.restore()
}
function renderScene(ctx,pr,clip,f,nodes=poseAt(pr,clip,f)) {
  for(const layer of pr.layers){
    if(layer.id==='face')continue
    drawLayer(ctx,nodes,layer.id)
    if(layer.id==='head')drawLayer(ctx,nodes,'face')
  }
  return nodes
}
// Положение локтя или колена из двух равных звеньев и цели кисти или стопы.
function joints(body,target,far,arm) {
  const a=point(body,arm?(far?39:-41):(far?17:-17),arm?-53:5)
  const b=target.slice(0,2),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(.01,Math.hypot(dx,dy))
  const len=(arm?43:57)*body[3]
  const h=Math.sqrt(Math.max(0,len*len-d*d*.25))*(arm?-1:1)
  const mid=[(a[0]+b[0])/2+dy*h/d, (a[1]+b[1])/2-dx*h/d]
  return [a,mid,b]
}
function limb(ctx,nodes,n,far,arm) {
  const [,upper,lower]=limbSpec[n.layer.id]
  const target=n.world
  function link(start,end,draw,len) {
    const x=end[0]-start[0],y=end[1]-start[1]
    ctx.save()
    ctx.globalAlpha*=target[4]
    ctx.translate(...start);ctx.rotate(Math.atan2(-x,y))
    ctx.scale(target[3],Math.hypot(x,y)/len)
    draw(far)
    ctx.restore()
  }
  link(nodes[upper].world,tipOf(nodes[upper]),arm?Ink.armTop:Ink.legTop,arm?43:56)
  link(nodes[lower].world,tipOf(nodes[lower]),arm?Ink.armBase:Ink.legBase,arm?43:56)
}
