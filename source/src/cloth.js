// Для каждого ряда берём прошлые позы всей цепочки. Перемотка не требует накопленного состояния.
const defaultCloth={edge:'top',inertia:65,delay:90,wave:28,cycles:1,enabled:true}
const canMesh=l=>l?.kind==='image'||l?.id==='skirt'
function skirtMesh() {
  return {width:168,height:84,pivot:[88,9],pins:[],density:12,falloff:.32,rigid:false}
}
function setCloth(c,id,settings) {
  const map=c.cloth??={}
  map[id]={...defaultCloth,...map[id],...settings}
}
function clothDeform(pr,n,nodes,c,f,cfg) {
  const l=n.layer, {edge,inertia,delay,wave,cycles}=cfg
  const side=edge==='left'||edge==='right',flip=edge==='right'||edge==='bottom'?-1:1
  const span=side?l.height:l.width,len=side?l.width:l.height
  const phase=2*Math.PI*cycles*mod(f,c.frames)/c.frames
  const strength=inertia*.01,flutter=wave*.00165*Math.min(len,span*1.35)
  const radius=Math.min(len,span)*.22
  const rows=new Map()
  function rawAt(node,t) {
    const part=node.layer
    if(part.kind==='bone'||node.goal||pr.bones?.some(b=>b.smart))return solveTransforms(pr,c,t)[part.id].raw
    const v=sample(c.tracks[part.id],t,c.frames,part.base)
    return part.parent?compose(rawAt(nodes[part.parent],t),v):v
  }
  function worldAt(node,t) {
    const v=rawAt(node,t)
    return node.folder?inFolder(worldAt(node.folder,t),node.folder.layer.base,v):v
  }
  function previous(dt) {
    const w=worldAt(n,f-dt)
    return [...local(n.world,w[0],w[1]),w[2]-n.world[2],w[3]/n.world[3]]
  }
  return (u,v)=>{
    const along=(side?u:v)/len,cross=(side?v:u)/span
    // Верхняя шестая часть остаётся на поясе. Неподвижные точки ограничивают автоматическое движение.
    const depth=clamp(((flip>0?along:1-along)*6-1)/5,0,1)
    if(!depth)return [0,0]
    let weight=depth**1.4
    for(const p of l.pins) {
      if(!p.fixed)continue
      const t=Math.min(1,Math.hypot(p.x-u,p.y-v)/radius)
      weight*=t*t*(3-2*t)
    }
    if(!weight)return [0,0]
    let row=rows.get(depth)
    if(!row){
      const lag=delay*.001*c.fps*(.32+.68*depth)
      row=[previous(lag),previous(lag*1.85)]
      rows.set(depth,row)
    }
    const x=u-l.pivot[0],y=v-l.pivot[1]
    const a=point(row[0],x,y),b=point(row[1],x,y)
    // Второй отсчёт даёт небольшой отскок, а ограничение удерживает край при резком скачке позы.
    const delta=i=>strength*(1.18*a[i]-.18*b[i]-(i?y:x))
    const drag=.27*len*Math.tanh(delta(side?1:0)/(.27*len))
    const lift=.14*len*Math.tanh(flip*delta(side?0:1)/(.36*len))
    const angle=phase+Math.PI*(cross*1.84-depth*.72)
    const curl=Math.sin(angle)+.22*Math.sin(2*angle-.6)
    const sway=.76*Math.sin(phase-depth*1.7)+.34*Math.sin(angle-.8)
    const dx=weight*(drag-lift*(cross-.5)*1.25+flutter*sway)
    const dy=weight*flip*(lift+flutter*.61*curl-.45*dx*dx/len)
    return side?[dy,dx]:[dx,dy]
  }
}
// Прямое отображение для контуров фартука по тем же треугольникам, что у растровых слоёв.
function skirtMap(n) {
  const {vertices,xs,ys}=meshAt(n),[px,py]=n.layer.pivot
  return (x,y)=>{
    const u=clamp(x+px,0,n.layer.width),v=clamp(y+py,0,n.layer.height)
    const i=Math.max(1,xs.findIndex(a=>a>=u)),j=Math.max(1,ys.findIndex(a=>a>=v))
    const p=(u-xs[i-1])/(xs[i]-xs[i-1]),q=(v-ys[j-1])/(ys[j]-ys[j-1])
    const k=j*xs.length+i,a=vertices[k-xs.length-1],b=vertices[k-xs.length],c=vertices[k-1],d=vertices[k]
    const t=(i+j)%2?Math.max(0,p+q-1):Math.min(p,q)
    const mix=key=>(1-p-q+t)*a[key]+(p-t)*b[key]+(q-t)*c[key]+t*d[key]
    return [mix('x')-px,mix('y')-py]
  }
}
