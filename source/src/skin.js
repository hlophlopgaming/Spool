// Четыре веса на вершину совпадают с ограничением Polygon2D.
function normalizedWeights(weights) {
  const best=Object.entries(weights).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=best.reduce((s,[,w])=>s+w,0)
  return Object.fromEntries(best.map(([id,w])=>[id,w/sum]))
}
function validateSkin(l,ids) {
  const s=l.skin
  assertFile(l.kind==='image'&&l.parent===null&&s&&Array.isArray(s.bones)&&validInt(s.bones.length,1,64)&&
    s.bones.every(id=>idOK(id)&&rigItem(ids.get(id))&&ids.get(id).kind!=='target')&&new Set(s.bones).size===s.bones.length,'Проверьте привязку рисунка к скелету.')
  for(const [axis,dim] of [[s.xs,l.width],[s.ys,l.height]])assertFile(Array.isArray(axis)&&validInt(axis.length,2,75)&&axis[0]===0&&axis.at(-1)===dim&&
    axis.every((v,i)=>Number.isFinite(v)&&(!i||v>axis[i-1])),'Проверьте сетку весов.')
  assertFile(Array.isArray(s.weights)&&s.weights.length===s.xs.length*s.ys.length&&s.weights.every(w=>w&&typeof w==='object'&&!Array.isArray(w)&&
    Object.keys(w).length<=4&&Object.entries(w).every(([id,v])=>s.bones.includes(id)&&inRange(v,0,1))&&
    Math.abs(Object.values(w).reduce((a,x)=>a+x,0)-1)<.00001),'Сумма весов вершины должна быть равна единице.')
}
function bindSkin(pr,l,bones) {
  assertFile(l?.kind==='image'&&editable(pr,l)&&Array.isArray(bones),'Для весов выберите разблокированный рисунок.')
  if(!bones.length){delete l.skin;return}
  assertFile(bones.length<=64&&new Set(bones).size===bones.length&&bones.every(id=>{
    const n=byID(pr,id);return rigItem(n)&&n.kind!=='target'
  }),'Выберите доступные кости без повторов.')
  const pose=restPose(pr),n=pose[l.id]
  if(l.parent)reparent(pr,l,null,pose)
  const {vertices,xs,ys}=meshAt(n)
  const lines=bones.map(id=>{
    const b=pose[id],a=b.world,end=b.layer.length?tipOf(b):a
    return {id,a,dx:end[0]-a[0],dy:end[1]-a[1]}
  })
  const weights=vertices.map(({u,t})=>{
    const [x,y]=point(n.world,u-l.pivot[0],t-l.pivot[1])
    const row={}
    for(const {id,a,dx,dy} of lines){
      const v=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
      const d=Math.hypot(x-a[0]-dx*v,y-a[1]-dy*v)
      row[id]=1/(d*d+9)**1.45
    }
    return normalizedWeights(row)
  })
  l.skin={bones:[...bones],xs,ys,weights}
}
// При смене плотности или добавлении точек ручные веса интерполируются на новую сетку.
function weightsAt(s,x,y) {
  const {xs,ys,weights}=s
  const i=Math.max(1,xs.findIndex(u=>u>=x)),j=Math.max(1,ys.findIndex(t=>t>=y))
  const h=(x-xs[i-1])/(xs[i]-xs[i-1]),v=(y-ys[j-1])/(ys[j]-ys[j-1])
  const w=xs.length,k=j*w+i
  if((h===0||h===1)&&(v===0||v===1))return weights[k-(1-v)*w-(1-h)]
  const row={}
  for(const [idx,s] of [[k-w-1,(1-h)*(1-v)],[k-w,h*(1-v)],[k-1,(1-h)*v],[k,h*v]]){
    if(!s)continue
    for(const [id,a] of Object.entries(weights[idx]))row[id]=(row[id]||0)+a*s
  }
  return normalizedWeights(row)
}
function paintWeights(l,id,x,y,radius,value,strength=1) {
  const s=l.skin
  assertFile(s?.bones.includes(id)&&s.bones.length>1,'Чтобы править веса, привяжите не меньше двух костей.')
  assertFile(inRange(x,0,l.width)&&inRange(y,0,l.height)&&inRange(radius,.01,32768)&&inRange(value,0,1)&&inRange(strength,0,1),'Проверьте радиус, вес и положение кисти.')
  const {xs,ys}=meshGrid(l)
  if(xs.length!==s.xs.length||ys.length!==s.ys.length||xs.some((v,i)=>s.xs[i]!==v)||ys.some((v,i)=>s.ys[i]!==v)){
    s.weights=ys.flatMap(y=>xs.map(x=>weightsAt(s,x,y)))
    s.xs=xs;s.ys=ys
  }
  let changed=0
  for(let j=0;j<ys.length;j++)for(let i=0;i<xs.length;i++){
    const d=Math.hypot(x-xs[i],y-ys[j])/radius
    if(d>=1)continue
    const k=j*xs.length+i,w=s.weights[k],prev=w[id]||0
    const v=prev+(value-prev)*strength*(1-d*d)**2
    if(Math.abs(v-prev)<1e-8)continue
    const other=Object.entries(w).filter(([a])=>a!==id).sort((a,b)=>b[1]-a[1]).slice(0,3)
    if(!other.length)other.push([s.bones.find(a=>a!==id),1])
    const sum=other.reduce((z,[,a])=>z+a,0),next={[id]:v}
    for(const [a,b] of other)next[a]=(1-v)*b/sum
    s.weights[k]=normalizedWeights(next)
    changed++
  }
  return changed
}
function relativePose(p,w) {
  return [...local(p,w[0],w[1]),w[2]-p[2],w[3]/p[3],1]
}
function skinMotion(n,nodes,rest) {
  const {skin,pivot}=n.layer
  const maps={}
  for(const id of skin.bones){
    const a=relativePose(rest[id].world,n.world),b=relativePose(n.world,nodes[id].world)
    maps[id]=compose(b,a)
  }
  return (x,y,u,t)=>{
    let X=0,Y=0
    for(const [id,w] of Object.entries(weightsAt(skin,u,t))){
      const q=point(maps[id],x-pivot[0],y-pivot[1])
      X+=w*q[0];Y+=w*q[1]
    }
    return [X+pivot[0],Y+pivot[1]]
  }
}
