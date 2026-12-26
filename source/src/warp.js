const bitmaps=new Map()
function surface(width,height) {
  const cv=document.createElement('canvas')
  cv.width=width;cv.height=height
  return cv
}
function newImage(id,name,src,width,height,pw,ph) {
  const s=Math.min(1,pw*.87/width,ph*.87/height)
  return {id,name,kind:'image',src,width,height,base:atRest(pw/2,ph/2,0,s),pivot:[width/2,height/2],
    parent:null,pins:[],density:16,falloff:.5,rigid:false}
}
// Числитель — сумма локальных смещений, знаменатель добавляет мягкую опору вдали от точек.
function warp(x,y,layer,v) {
  const pins=layer.pins
  let sum=0,dx=0,dy=0,cx=0,cy=0,dot=0,cross=0
  for(let i=0;i<pins.length;i++) {
    const px=pins[i].x-x,py=pins[i].y-y,rx=v[5+i*2],ry=v[6+i*2]
    const d=px*px+py*py
    if(d<1e-9)return [x+rx,y+ry]
    const w=1/d
    sum+=w;dx+=w*rx;dy+=w*ry
    if(layer.rigid) {
      cx+=w*px;cy+=w*py
      dot+=w*(px*(px+rx)+py*(py+ry))
      cross+=w*(px*ry-py*rx)
    }
  }
  if(layer.rigid&&sum>0&&pins.length>1) {
    dot-=(cx*(cx+dx)+cy*(cy+dy))/sum
    cross-=(cx*dy-cy*dx)/sum
    const length=Math.hypot(dot,cross)
    if(length>1e-9) {
      dx+=cx-(dot*cx-cross*cy)/length
      dy+=cy-(cross*cx+dot*cy)/length
    }
  }
  const influence=layer.falloff*Math.max(layer.width,layer.height)
  return [x+dx/(sum+1/(influence*influence)),y+dy/(sum+1/(influence*influence))]
}
function meshGrid(l) {
  const {width:w,height:h,pins,density}=l
  function axis(len,dim) {
    const count=Math.max(2,Math.ceil(density*len/Math.max(w,h)))
    const lines=[0,len,...pins.map(p=>p[dim])]
    for(let i=1;i<count;i++)if(!lines.some(p=>Math.abs(p-i*len/count)<len/count*.18))lines.push(i*len/count)
    return [...new Set(lines)].sort((a,b)=>a-b)
  }
  return {xs:axis(w,'x'),ys:axis(h,'y')}
}
function meshAt(n) {
  if(n.mesh)return n.mesh
  const {layer:l,v}=n,{xs,ys}=meshGrid(l),cols=xs.length
  const vertices=[],triangles=[]
  for(let j=0;j<ys.length;j++)for(let i=0;i<cols;i++) {
    const u=xs[i],t=ys[j],[x,y]=warp(u,t,l,v)
    const k=vertices.length
    if(n.deform){
      const [dx,dy]=n.deform(u,t)
      vertices.push({x:x+dx,y:y+dy,u,t})
    }else vertices.push({x,y,u,t})
    if(n.skin){
      const pt=vertices[k],q=n.skin(pt.x,pt.y,u,t)
      pt.x=q[0];pt.y=q[1]
    }
    if(i&&j) {
      const a=vertices[k-cols-1],b=vertices[k-cols],c=vertices[k-1],d=vertices[k]
      if((i+j)%2)triangles.push([a,b,c],[c,b,d])
      else triangles.push([a,b,d],[a,d,c])
    }
  }
  return n.mesh={vertices,triangles,xs,ys}
}
function folded([a,b,c]) {
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<=0
}
function meshSource(n,x,y) {
  if(!n.skin&&!n.deform&&!n.layer.pins.length)return [x,y]
  for(const [a,b,c] of meshAt(n).triangles) {
    const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-by*cx
    if(Math.abs(det)<1e-7)continue
    const p=((x-a.x)*cy-(y-a.y)*cx)/det,q=(bx*(y-a.y)-by*(x-a.x))/det
    if(p>=-1e-6&&q>=-1e-6&&p+q<=1.000001)
      return [a.u+p*(b.u-a.u)+q*(c.u-a.u),a.t+p*(b.t-a.t)+q*(c.t-a.t)]
  }
  return null
}
function layerValues(pr,l) {
  return [l.base,...pr.clips.flatMap(c=>(c.tracks[l.id]||[]).map(k=>k.v))]
}
function addPin(pr,l,x,y) {
  for(const v of layerValues(pr,l)) {
    const [X,Y]=warp(x,y,l,v)
    v.push(X-x,Y-y)
  }
  l.pins.push({x,y})
}
function removePin(pr,l,i) {
  for(const v of layerValues(pr,l))v.splice(5+i*2,2)
  for(const b of pr.bones)for(const p of b.smart?.poses||[]){
    const d=p.changes[l.id]
    if(d?.pins)d.pins=Object.fromEntries(Object.entries(d.pins).filter(([k])=>+k!==i).map(([k,xy])=>[+k>i?k-1:k,xy]))
  }
  l.pins.splice(i,1)
}
function changePivot(pr,l,x,y) {
  const dx=x-l.pivot[0],dy=y-l.pivot[1]
  for(const v of layerValues(pr,l)) {
    const [X,Y]=point(v,dx,dy);v[0]=X;v[1]=Y
  }
  for(const child of pr.layers)if(child.parent===l.id)
    for(const v of layerValues(pr,child)){v[0]-=dx;v[1]-=dy}
  l.pivot=[x,y]
}
function pixels(l) {
  const asset=bitmaps.get(l.src)
  if(!asset.pixels) {
    const c=surface(l.width,l.height).getContext('2d')
    c.drawImage(asset.img,0,0)
    asset.pixels=c.getImageData(0,0,l.width,l.height).data
  }
  return asset.pixels
}
let scratch
// Обратное отображение по треугольникам устраняет светлые швы на полупрозрачных краях.
function drawImageLayer(ctx,n) {
  const l=n.layer,w=l.width,h=l.height
  ctx.translate(-l.pivot[0],-l.pivot[1])
  if(!n.skin&&!n.deform&&!n.v.slice(5).some(x=>Math.abs(x)>.0001)) {
    ctx.drawImage(bitmaps.get(l.src).img,0,0)
    return
  }
  const {vertices,triangles}=meshAt(n)
  const X=vertices.map(v=>v.x),Y=vertices.map(v=>v.y)
  const x0=Math.floor(Math.min(...X)),y0=Math.floor(Math.min(...Y))
  const width=Math.ceil(Math.max(...X))-x0,height=Math.ceil(Math.max(...Y))-y0
  if(width<1||height<1)return
  const m=ctx.getTransform()
  const scale=Math.min(Math.max(.01,Math.hypot(m.a,m.b)),2,4096/width,4096/height,Math.sqrt(4500000/(width*height)))
  const W=Math.ceil(width*scale),H=Math.ceil(height*scale)
  scratch??=surface(1,1)
  if(scratch.width!==W)scratch.width=W
  if(scratch.height!==H)scratch.height=H
  const gc=scratch.getContext('2d'),img=gc.createImageData(W,H),src=pixels(l),dst=img.data
  for(const [a,b,c] of triangles) {
    const ax=(a.x-x0)*scale,ay=(a.y-y0)*scale,bx=(b.x-a.x)*scale,by=(b.y-a.y)*scale,cx=(c.x-a.x)*scale,cy=(c.y-a.y)*scale
    const det=bx*cy-by*cx
    if(Math.abs(det)<1e-8)continue
    const xa=Math.max(0,Math.floor(ax+Math.min(0,bx,cx))),xb=Math.min(W,Math.ceil(ax+Math.max(0,bx,cx)))
    const ya=Math.max(0,Math.floor(ay+Math.min(0,by,cy))),yb=Math.min(H,Math.ceil(ay+Math.max(0,by,cy)))
    for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++) {
      const px=x+.5-ax,py=y+.5-ay,p=(px*cy-py*cx)/det,q=(bx*py-by*px)/det
      if(p<-.000001||q<-.000001||p+q>1.000001)continue
      const sx=clamp(a.u+p*(b.u-a.u)+q*(c.u-a.u)-.5,0,w-1),sy=clamp(a.t+p*(b.t-a.t)+q*(c.t-a.t)-.5,0,h-1)
      const i=sx|0,j=sy|0,u=sx-i,v=sy-j,off=(y*W+x)*4
      const A=(j*w+i)*4,B=A+(i<w-1?4:0),C=A+(j<h-1?w*4:0),D=B+C-A
      const wa=(1-u)*(1-v)*src[A+3],wb=u*(1-v)*src[B+3],wc=(1-u)*v*src[C+3],wd=u*v*src[D+3]
      const alpha=wa+wb+wc+wd
      if(alpha<.5)continue
      dst[off+3]=alpha
      for(let k=0;k<3;k++)dst[off+k]=(wa*src[A+k]+wb*src[B+k]+wc*src[C+k]+wd*src[D+k])/alpha
    }
  }
  gc.putImageData(img,0,0)
  ctx.drawImage(scratch,x0,y0,W/scale,H/scale)
}
