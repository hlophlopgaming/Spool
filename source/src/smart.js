// Угол берётся до поправок. Даже если позы двух костей меняют одну точку, результат не зависит от порядка.
const smartKeys=['x','y','rotation','scale','opacity']
function smartChannels(l) {
  return smartKeys.concat(l.id==='face'?['eyes','gaze','smile']:l.id==='bow'?['ribbon']:[])
}
function deltaVector(l,changes) {
  const labels=smartChannels(l)
  assertFile(changes&&typeof changes==='object'&&!Array.isArray(changes),'Задайте поправки для '+l.name+'.')
  const v=l.base.map(()=>0)
  for(const [name,delta] of Object.entries(changes)){
    if(name==='pins'){
      assertFile(canMesh(l)&&delta&&typeof delta==='object'&&!Array.isArray(delta),'На этом слое нет сетки.')
      for(const [i,xy] of Object.entries(delta)){
        assertFile(String(+i)===i&&validInt(+i,0,l.pins.length-1)&&Array.isArray(xy)&&xy.length===2&&xy.every(x=>inRange(x,-1e5,1e5)),'Проверьте индекс и смещения точки сетки.')
        v[5+i*2]=xy[0];v[6+i*2]=xy[1]
      }
    }else{
      const i=labels.indexOf(name)
      assertFile(i!==-1&&inRange(delta,-1e5,1e5),'Неизвестная или неверная поправка «'+name+'».')
      v[i]=delta
    }
  }
  return v
}
function validateSmart(pr,ids) {
  let count=0
  for(const b of pr.bones)if(b.smart!==undefined) {
    const s=b.smart
    assertFile(pr.version===5&&b.kind==='bone'&&s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).every(k=>['poses','variants'].includes(k)),'Проверьте правила управляющей кости.')
    for(const key of ['poses','variants']){
      const list=s[key]===undefined?[]:s[key]
      assertFile(Array.isArray(list)&&list.length<=64,'Максимум 64 положения на кости.')
      if(key==='variants')assertFile(new Set(list.map(v=>v?.name)).size===list.length,'Дайте каждому варианту на кости своё название.')
      let prev=-Infinity
      for(const p of list) {
        assertFile(p&&inRange(p.angle,-360,360)&&p.angle>prev,'Углы должны идти по возрастанию без повторов, от −360° до 360°.')
        prev=p.angle
        if(key==='poses'){
          const c=p.changes
          assertFile(c&&typeof c==='object'&&!Array.isArray(c),'Задайте список изменений позы.')
          for(const [id,d] of Object.entries(c)){
            const l=ids.get(id)
            assertFile(l&&l!==b,'Не найдена цель поправки или кость управляет собой. Проверьте «'+b.name+'».')
            deltaVector(l,d);count++
          }
        }else{
          assertFile(labelOK(p.name)&&Array.isArray(p.members)&&new Set(p.members).size===p.members.length&&p.members.every(id=>ids.has(id)&&id!==b),'Проверьте состав варианта на кости «'+b.name+'».')
          count+=p.members.length
        }
        assertFile(count<=8192,'Слишком много поправок и вариантов.')
      }
    }
  }
}
function setSmart(pr,b,rules) {
  assertFile(b?.kind==='bone'&&editable(pr,b),'Выберите разблокированную кость.')
  if(rules===null){delete b.smart;delete b.faceSet}
  else {pr.version=5;b.smart=rules;if(!rules.variants)delete b.faceSet}
}
// При разгруппировке сохраняем выбор рисунков, которые раньше включала папка.
function forgetSmartTarget(pr,id,replacements=[]) {
  for(const b of pr.bones)if(b.smart){
    for(const p of b.smart.poses||[])if(p.changes[id]){
      assertFile(editable(pr,b),'Сначала разблокируйте управляющую кость «'+b.name+'».')
      delete p.changes[id]
    }
    for(const v of b.smart.variants||[])if(v.members.includes(id)){
      assertFile(editable(pr,b),'Сначала разблокируйте управляющую кость «'+b.name+'».')
      v.members=[...new Set(v.members.filter(x=>x!==id).concat(replacements))]
    }
  }
}
function variantMembers(pr,roots) {
  const members=new Set(roots)
  let prev=-1
  const list=controls(pr)
  while(prev!==members.size) {
    prev=members.size
    for(const l of list)if(members.has(l.parent)||members.has(l.folder)||members.has(limbSpec[l.id]?.[2])||
      l.skin?.bones.every(id=>members.has(id))||l.kind==='target'&&pr.bones.some(b=>members.has(b.id)&&b.ik?.target===l.id))members.add(l.id)
  }
  return [...members]
}
function smartRules(pr) {
  const rules=[]
  for(const b of pr.bones)if(b.smart) {
    const poses=(b.smart.poses||[]).map(({angle,changes})=>({angle,changes:Object.fromEntries(
      Object.entries(changes).map(([id,d])=>[id,deltaVector(byID(pr,id),d)]))}))
    const variants=(b.smart.variants||[]).map(p=>({...p,members:variantMembers(pr,p.members)}))
    const ik=pr.bones.some(l=>l.ik&&(l===b||l.parent===b.id))
    rules.push({id:b.id,poses,variants,ik})
  }
  return rules
}
function poseWeights(poses,angle) {
  const i=poses.findIndex(p=>p.angle>=angle)
  if(i<0)return poses.length?[[poses.at(-1),1]]:[]
  if(!i||poses[i].angle===angle)return [[poses[i],1]]
  const a=poses[i-1],b=poses[i],t=(angle-a.angle)/(b.angle-a.angle)
  return [[a,1-t],[b,t]]
}
const activeVariant=(list,a)=>list.findLast(v=>v.angle<=a+1e-6)||list[0]
function solveSmart(pr,nodes,c,f) {
  const rules=smartRules(pr),changed=new Set()
  const pre=rules.some(r=>r.ik)?solveTransforms(pr,c,f,null,true):null
  for(const {id,poses,variants,ik} of rules){
    const n=nodes[id],b=n.layer
    let a=angleLimit(b,(n.input||n.v)[2])
    if(ik){
      const r=pre[id].world[2]-(pre[b.parent]?.world[2]||0)
      a+=angleDelta(r-a)
    }
    n.angle=a
    for(const [p,w] of poseWeights(poses,a))for(const [target,delta] of Object.entries(p.changes)){
      const t=nodes[target]
      if(!t.input){t.input=t.v;t.v=t.v.slice();changed.add(t)}
      for(let j=0;j<t.v.length;j++)t.v[j]+=w*delta[j]
    }
    if(variants.length){
      const active=activeVariant(variants,a)
      n.variant=active.name
      const visible=new Set(active.members)
      for(const v of variants)for(const target of v.members)if(!visible.has(target))nodes[target].inactive=true
    }
  }
  for(const {v,layer} of changed){
    v[3]=clamp(v[3],.0001,100);v[4]=clamp(v[4],0,1)
    if(layer.id==='face'){
      v[5]=clamp(v[5],0,1);v[6]=clamp(v[6],-14,14);v[7]=clamp(v[7],0,1)
    }
  }
}
