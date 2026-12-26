// Координаты сеток в исходной позе скелета, до модификатора Armature.
async function blenderFiles(pr,clips,data,files,step,start) {
  const importer=/*IMPORTER*/
  const {parts,bones,origin}=data
  const grids=parts.filter(p=>p.grid)
  const tally=clips.reduce((sum,c)=>sum+c.frames,0)
  const points=grids.reduce((sum,p)=>sum+p.verts.length,0)
  assertFile(tally*(bones.length*3+points)<=5000000,'Очень большой объём ключей сетки для Blender. Выберите меньше клипов или уменьшите плотность сетки.')
  data.rules=smartRules(pr)
  data.targets=pr.bones.filter(b=>b.ik).map(b=>({id:b.ik.target,lower:b.id,upper:b.parent}))
  data.layers=Object.fromEntries(controls(pr).map(l=>[l.id,{name:l.name,kind:l.kind,parent:l.parent,folder:folderOf(pr,l),hidden:l.hidden,limits:l.limits,ik:l.ik}]))
  data.clips=[]
  const anchor=atRest(...origin)
  function gridVerts(n,bind,v=n.v,deform=n.deform){
    const l=n.layer,[px,py]=l.pivot
    return meshAt({...n,mesh:null,skin:null,v,deform}).vertices.map(p=>point(bind,p.x-px,p.y-py))
  }
  for(const mesh of grids){
    const l=byID(pr,mesh.id)
    mesh.morphs=[]
    for(const rule of data.rules)for(const [i,p] of rule.poses.entries()){
      const d=p.changes[l.id]
      if(!d?.slice(5).some(Boolean))continue
      const points=gridVerts({layer:l},mesh.bind,l.base.map((a,j)=>a+d[j]))
      mesh.morphs.push({id:rule.id,index:i,points})
    }
  }
  let done=0
  for(const c of clips){
    const frames=[]
    for(let f=0;f<c.frames;f++){
      if(f%3===0)await step(start+done)
      done++
      const ns=poseAt(pr,c,f),v={},geometry={}
      // Скрытые варианты тоже получают ключи, чтобы можно было переключить их уже в Blender.
      for(const {id,parent} of bones){
        const n=ns[id],local=relativePose(ns[parent]?.world||anchor,n.world)
        if(id==='face'||id==='bow')local.push(...visibleValues(n).slice(5))
        v[id]=local
      }
      for(const [id,n] of Object.entries(ns)){
        v[id]??=atRest()
        v[id][4]=authored(n)[4]
      }
      for(const m of grids){
        const n=ns[m.id],bind=n.layer.skin?relativePose(anchor,n.world):m.bind
        geometry[m.id]=gridVerts(n,bind)
      }
      const goals={}
      for(const {id} of data.targets)goals[id]=ns[id].goal.slice(0,2).map((x,i)=>x-origin[i])
      frames.push({v,geometry,goals})
    }
    const holds=Object.fromEntries(Object.entries(c.tracks).filter(([,ks])=>ks.some(k=>k.ease==='hold')).map(([id,ks])=>[id,ks.map(k=>[k.f,k.ease==='hold'])]))
    data.clips.push({id:c.id,name:c.name,fps:c.fps,frames,holds})
  }
  const json=JSON.stringify(data,(_,x)=>typeof x==='number'?Math.round(x*1e6)/1e6:x)
  return [...files,['Blender/rig.json',json],['Blender/import_spool.py',importer]]
}
