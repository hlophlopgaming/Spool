const utf8=new TextEncoder()
const le16=n=>[n&255,(n>>>8)&255],le32=n=>[...le16(n),...le16(n>>>16)]
const crcTable=Uint32Array.from({length:256},(_,n)=>{
  for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1
  return n
})
// PNG уже сжат. Храним кадры в ZIP без второй компрессии.
async function zip(files) {
  const body=[],table=[]
  let offset=0,size=0
  for(const [name,file] of files) {
    const bytes=file instanceof Blob?new Uint8Array(await file.arrayBuffer()):utf8.encode(file)
    const key=utf8.encode(name),length=le32(bytes.length)
    let crc=-1
    for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8)
    const info=[20,0,0,8,0,0,0,0,33,0,...le32(~crc),...length,...length,...le16(key.length),0,0]
    const hdr=Uint8Array.from([80,75,3,4,...info,...key])
    const row=Uint8Array.from([80,75,1,2,20,0,...info,0,0,0,0,0,0,0,0,0,0,...le32(offset),...key])
    body.push(hdr,file);table.push(row)
    offset+=hdr.length+bytes.length;size+=row.length
    if(offset>1900000000)throw Error('Архив слишком велик. Уменьшите размер кадра.')
  }
  const count=le16(table.length)
  const end=Uint8Array.from([80,75,5,6,0,0,0,0,...count,...count,...le32(size),...le32(offset),0,0])
  return new Blob([...body,...table,end],{type:'application/zip'})
}
function png(cv) {
  return new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('Холст слишком велик для PNG.')),'image/png'))
}
function filename(s) {
  return s.replace(/[^a-z0-9а-яё_\- ]/gi,'').trim().replace(/ +/g,'-').slice(0,60)||'spool'
}
function download(blob,name) {
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=name
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function frameCanvas(pr,clip,f,w=pr.width,h=pr.height,bg=null) {
  const cv=surface(w,h),c=cv.getContext('2d',{willReadFrequently:true})
  if(bg) {c.fillStyle=bg;c.fillRect(0,0,w,h)}
  c.scale(w/pr.width,h/pr.height)
  renderScene(c,pr,clip,f)
  return cv
}
function colorBin(r,g,b) {return (r>>3)*1024+(g>>3)*32+(b>>3)}
function gifPalette(samples) {
  const hist=new Map()
  for(const data of samples) for(let i=0;i<data.length;i+=4) {
    if(data[i+3]<128)continue
    const code=colorBin(data[i],data[i+1],data[i+2])
    let a=hist.get(code)
    if(!a){a=[0,0,0,0];hist.set(code,a)}
    a[0]+=data[i];a[1]+=data[i+1];a[2]+=data[i+2];a[3]++
  }
  const colors=Array.from(hist.values(),a=>[a[0]/a[3],a[1]/a[3],a[2]/a[3],Math.sqrt(a[3])])
  if(!colors.length)colors.push([0,0,0,1])
  function box(items) {
    let axis=0,span=-1,weight=0
    for(let i=0;i<3;i++) {
      let lo=255,hi=0
      for(const p of items){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);if(i===0)weight+=p[3]}
      if(hi-lo>span){axis=i;span=hi-lo}
    }
    return {items,weight,axis,score:span*span*weight}
  }
  const groups=[box(colors)]
  while(groups.length<255) {
    groups.sort((a,b)=>b.score-a.score)
    if(!groups[0].score)break
    const {items,axis,weight}=groups.shift()
    items.sort((a,b)=>a[axis]-b[axis])
    let n=1,total=items[0][3]
    while(total<weight/2&&n<items.length-1)total+=items[n++][3]
    groups.push(box(items.slice(0,n)),box(items.slice(n)))
  }
  const rgb=new Uint8Array(768),cache=new Uint8Array(32768)
  groups.forEach(({items,weight},i)=>{
    for(let k=0;k<3;k++)rgb[(i+1)*3+k]=Math.round(items.reduce((s,c)=>s+c[k]*c[3],0)/weight)
  })
  function index(r,g,b) {
    const code=colorBin(r,g,b)
    if(cache[code])return cache[code]
    let best=Infinity,n=1
    for(let i=1;i<=groups.length;i++) {
      const ds=(rgb[i*3]-r)**2*2+(rgb[i*3+1]-g)**2*3+(rgb[i*3+2]-b)**2
      if(ds<best){best=ds;n=i}
    }
    return cache[code]=n
  }
  return {rgb,index}
}
function gifLzw(data,index) {
  const dict=new Map(),compressed=[]
  let bits=9,next=258,word=-1,buffer=0,used=0
  function emit(code) {
    buffer|=code<<used
    used+=bits
    while(used>=8){compressed.push(buffer&255);buffer>>>=8;used-=8}
  }
  emit(256)
  for(let i=0;i<data.length;i+=4) {
    const color=data[i+3]<128?0:index(data[i],data[i+1],data[i+2])
    if(word<0){word=color;continue}
    const key=word*256+color,found=dict.get(key)
    if(found!==undefined){word=found;continue}
    emit(word)
    if(next===1<<bits&&bits<12)bits++
    if(next<4096)dict.set(key,next++)
    else {emit(256);dict.clear();next=258;bits=9}
    word=color
  }
  emit(word)
  if(next===1<<bits&&bits<12)bits++
  emit(257)
  if(used)compressed.push(buffer&255)
  const blocks=new Uint8Array(compressed.length+Math.ceil(compressed.length/255)+1)
  let at=0
  for(let i=0;i<compressed.length;i+=255) {
    const chunk=compressed.slice(i,i+255)
    blocks[at++]=chunk.length;blocks.set(chunk,at);at+=chunk.length
  }
  return blocks
}
function gifWriter(w,h,fps,samples) {
  const {rgb,index}=gifPalette(samples),wh=[...le16(w),...le16(h)]
  const parts=['GIF89a',Uint8Array.from([...wh,247,0,0]),rgb,Uint8Array.of(33,255,11),'NETSCAPE2.0',Uint8Array.of(3,1,0,0,0)]
  return {
    frame(i,data) {
      const delay=Math.round(100*(i+1)/fps)-Math.round(100*i/fps)
      parts.push(Uint8Array.from([33,249,4,9,...le16(delay),0,0,44,0,0,0,0,...wh,0,8]),gifLzw(data,index))
    },
    finish(){return new Blob([...parts,Uint8Array.of(59)],{type:'image/gif'})}
  }
}
function rgba(cv){return cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data}
function atlasInfo(pr,clip,w,h,cols,gap,file) {
  const cellW=w+gap*2,cellH=h+gap*2,rows=Math.ceil(clip.frames/cols)
  const anchor=pr.layers.find(l=>l.id==='root')?.base||[pr.width/2,pr.height]
  return {
    image:file,id:clip.id,name:clip.name,layers:hierarchy(pr),order:'back-to-front',blinks:clip.blinks||[],fps:clip.fps,count:clip.frames,loop:true,columns:cols,rows,
    width:cols*cellW,height:rows*cellH,frameWidth:w,frameHeight:h,padding:gap,
    origin:{x:round(anchor[0]*w/pr.width),y:round(anchor[1]*h/pr.height)},
    frames:Array.from({length:clip.frames},(_,i)=>({index:i,x:i%cols*cellW+gap,y:Math.floor(i/cols)*cellH+gap,w,h,durationMs:round(1000/clip.fps)}))
  }
}
const isRigFormat=t=>t==='godot'||t==='blender'
const layerExport=type=>type==='layers'||isRigFormat(type)
async function renderFiles(pr,clip,options,step) {
  const {type,w,h,cols,gap,bg,frame,name}=options,files=[]
  const info=atlasInfo(pr,clip,w,h,cols,gap,name+'.png')
  if(type==='layers')return layerAtlases(pr,clip,info,step,name)
  if(type==='frame')return [[name+'_'+String(frame).padStart(3,'0')+'.png',await png(frameCanvas(pr,clip,frame,w,h,bg))]]
  if(type==='atlas'&&(info.width>16384||info.height>16384||info.width*info.height>65000000))
    throw Error('Атлас слишком большой. Уменьшите масштаб или измените число столбцов.')
  const atlas=type==='atlas'?surface(info.width,info.height):null
  let gif
  if(type==='gif'){
    const samples=[],s=Math.min(1,200/Math.max(w,h)),k=Math.min(8,clip.frames)
    for(let i=0;i<k;i++)samples.push(rgba(frameCanvas(pr,clip,Math.floor(i*clip.frames/k),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)),bg)))
    gif=gifWriter(w,h,clip.fps,samples)
  }
  for(const frame of info.frames) {
    await step(frame.index)
    const cv=frameCanvas(pr,clip,frame.index,w,h,bg)
    if(type==='gif')gif.frame(frame.index,rgba(cv))
    else if(type==='atlas')atlas.getContext('2d').drawImage(cv,frame.x,frame.y)
    else files.push([name+'/'+name+'_'+String(frame.index).padStart(3,'0')+'.png',await png(cv)])
  }
  if(gif)files.push([name+'.gif',gif.finish()])
  if(atlas)files.push([info.image,await png(atlas)],[name+'.json',JSON.stringify(info,null,2)])
  return files
}
// Одна рамка обрезки для всех кадров детали сохраняет её положение в цикле.
async function layerAtlases(pr,clip,info,step,name) {
  const {frameWidth:w,frameHeight:h,columns,rows,padding:gap,count,origin,layers}=info
  const files=[],tile=surface(w,h),ctx=tile.getContext('2d',{willReadFrequently:true})
  const manifest={format:'spool-layers-v1',id:clip.id,name:clip.name,order:'back-to-front',transforms:'baked',
    canvas:{width:w,height:h},origin,fps:clip.fps,count,loop:true,columns,rows,padding:gap,blinks:clip.blinks||[],layers}
  let pass=0
  const render=(id,i)=>{
    ctx.clearRect(0,0,w,h)
    ctx.save();ctx.scale(w/pr.width,h/pr.height)
    drawLayer(ctx,poseAt(pr,clip,i),id)
    ctx.restore()
  }
  for(const [z,l] of layers.entries()){
    if(!drawable(l))continue
    let left=w,top=h,right=0,bottom=0
    for(let i=0;i<count;i++) {
      await step(pass++)
      render(l.id,i)
      const data=ctx.getImageData(0,0,w,h).data
      for(let y=0;y<h;y++){
        const start=y*w*4+3
        let x=0
        while(x<w&&!data[start+x*4])x++
        if(x===w)continue
        left=Math.min(x,left)
        x=w
        while(!data[start+(x-1)*4])x--
        right=Math.max(x,right)
        top=Math.min(top,y);bottom=Math.max(bottom,y+1)
      }
    }
    if(right<=left||bottom<=top){pass+=count;continue}
    const sw=right-left,sh=bottom-top,cw=sw+2*gap,ch=sh+2*gap
    const aw=cw*columns,ah=ch*rows
    if(aw>16384||ah>16384||aw*ah>65000000)throw Error('Атлас слоя слишком большой. Уменьшите масштаб.')
    const atlas=surface(aw,ah),ac=atlas.getContext('2d')
    for(let i=0;i<count;i++){
      await step(pass++)
      render(l.id,i)
      ac.drawImage(tile,left,top,sw,sh,(i%columns)*cw+gap,Math.floor(i/columns)*ch+gap,sw,sh)
    }
    const image='part_'+String(z).padStart(2,'0')+'_'+l.id+'.png'
    Object.assign(l,{image,frameWidth:sw,frameHeight:sh,width:aw,height:ah,offset:{x:left,y:top},
      origin:{x:round(origin.x-left),y:round(origin.y-top)}})
    files.push([name+'/'+image,await png(atlas)])
    atlas.width=atlas.height=1
  }
  if(!files.length)throw Error('В этом клипе нет видимых деталей внутри холста.')
  files.push([name+'/layers.json',JSON.stringify(manifest,null,2)])
  return files
}
