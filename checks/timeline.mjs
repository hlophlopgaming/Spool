import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {docs,runJob} from '../spool.mjs'

const kit=fileURLToPath(new URL('../examples/',import.meta.url))
const dir=await mkdtemp(join(tmpdir(),'spool-timeline-'))
const clip='clip1',source=join(kit,'Wave.spool')
const apply=(ops,out='test.spool',input=source)=>runJob({command:'apply',source:input,ops,out},dir)
const pose=async(source,frame,clipId=clip)=>(await runJob({command:'pose',source,clip:clipId,frame},dir)).layers
const shift=(targets,offset,copy=false)=>({op:'shiftKeys',targets,clip,offset,copy})
const blink={op:'applyExpression',layer:'look1',clip,name:'Глаза закрыты',frame:15,duration:2}
try{
  for(const op of ['faceSet','addExpressions','applyExpression','expression','removeExpression','shiftKeys'])assert.ok(docs.ops[op])
  assert.ok(docs.ops.image.optional.includes('trim'))
  const info=await runJob({command:'inspect',source},dir)
  assert.deepEqual(info.clips[0].keys,{bone1:[0,9],look1:[0,5,7]})
  assert.deepEqual(info.bones.filter(b=>b.faceSet).map(b=>b.name),['Глаза'])
  const input=await readFile(source)
  await apply([shift({look1:[5,7],bone1:[9]},1),shift({look1:[6,8]},5,true),blink,{op:'batch',clip,targets:{bone1:'all'},set:{scale:1.1}}])
  const now=await runJob({command:'inspect',source:'test.spool'},dir)
  assert.deepEqual(now.clips[0].keys,{bone1:[0,10],look1:[0,6,8,11,13,15,17]})
  for(const f of [0,6,7,8,10,11,12,13,15,16,17,23]){
    const p=await pose('test.spool',f)
    const shut=[6,7,11,12,15,16].includes(f)
    assert.equal(p.look1.variant,shut?'Глаза закрыты':'Глаза открыты')
    assert.equal(p.bone1.local.scale,1.1)
    assert.equal(p.image5.world.opacity,shut?0:1)
    assert.equal(p.image9.world.opacity,shut?1:0)
  }
  const fail=async op=>{
    await assert.rejects(apply([op],'rejected.spool'),/ops\[0\]/)
    await assert.rejects(readFile(join(dir,'rejected.spool')),{code:'ENOENT'})
  }
  for(const op of [shift({bone1:[9],look1:[5]},2),shift({look1:[5]},2,true),shift({look1:[5,5]},1),shift({look1:[0]},-1),shift({bone1:[9]},15),shift({bone1:[1]},1),{...blink,frame:4},{...blink,frame:22},{...blink,layer:'bone1'},{...blink,name:'Missing'},{op:'faceSet',id:'eyes2',name:'Повтор',parts:['image5']}])await fail(op)
  assert.deepEqual(await readFile(source),input)
  const linked=join(kit,'Linked.spool')
  await apply([{op:'smart',layer:'bone1',rules:null},{op:'faceSet',id:'mouth',name:'Рот',parts:['image6'],parent:'image4'},
    {op:'addExpressions',layer:'mouth',parts:['image10'],parent:'image4'},{op:'applyExpression',layer:'mouth',clip,frame:5,name:'Удивление'}],'second.spool',linked)
  const p=await pose('second.spool',5)
  assert.equal(p.mouth.variant,'Удивление')
  assert.equal(p.look1.variant,'Глаза закрыты')
  const expression={op:'expression',name:'Восторг',eyes:1,gaze:6,smile:.76}
  await apply([expression,{...expression,name:'Радость',replace:expression.name},{op:'applyExpression',clip:'idle',name:'Радость',frame:12},{op:'removeExpression',name:'Радость'}],'copy.spool',{preset:'klepa'})
  const robot=await pose('copy.spool',12,'idle')
  assert.equal(robot.face.local.smile,.76)
  assert.equal((await pose(linked,0)).bone1.variant,'Улыбка')
  const up=await pose(linked,9)
  assert.equal(up.bone1.variant,'Удивление')
  assert.equal(up.image1.local.rotation,-12)
  console.log('OK · timeline, batch edit, eyes, expressions, Smart / Vitruvian, collision and bounds')
}finally{await rm(dir,{recursive:true,force:true})}
