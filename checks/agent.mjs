import assert from 'node:assert/strict'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runJob,docs} from '../spool.mjs'

const dir=await mkdtemp(join(tmpdir(),'spool-check-'))
const recipe=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'))
const run=job=>runJob(job,dir)
const source={preset:'klepa'}
try {
  const info=await run({source,command:'inspect'})
  assert.equal(info.version,4)
  assert.equal(info.bones.length,20)
  assert.equal(info.bones.filter(b=>b.ik).length,4)
  assert.deepEqual(info.clips.map(c=>c.id),['idle','walk','run'])
  const custom=await recipe('curtsy.json')
  await run({command:'apply',source,ops:custom.ops,out:'test.spool'})
  const pose=await run({command:'pose',source:'test.spool',clip:'curtsy',frame:20})
  assert.equal(pose.layers.face.local.eyes,0)
  assert.equal(pose.layers.head.local.rotation,12)
  assert.equal(pose.layers.skirt.mesh.foldedTriangles,0)
  const ops=await recipe('examples/edit.json')
  await run({command:'apply',source,ops,out:'front.spool'})
  const front=await run({command:'pose',source:'front.spool',clip:'idle',frame:8})
  assert.equal(front.layers.face.local.eyes,0)
  assert.equal(front.layers.bow.local.scale,1.2)
  await assert.rejects(run({command:'apply',source,ops,out:'front.spool'}))
  await run({command:'apply',source:{preset:'empty'},ops:docs.skeleton,out:'custom.spool'})
  const chain=await run({command:'pose',source:'custom.spool',clip:'clip1',frame:12})
  assert.deepEqual(chain.layers.lower.tip,[160,300])
  const rig=await run({command:'pose',source:fileURLToPath(new URL('../examples/rig.spool',import.meta.url)),clip:'clip1',frame:12})
  assert.equal(rig.layers.cloth.mesh.foldedTriangles,0)
  const turn={preset:'turn'}
  const rig5=await run({source:turn,command:'inspect'})
  assert.equal(rig5.version,5)
  assert.deepEqual(rig5.clips.map(c=>c.id),['idle','walk','run','turn'])
  assert.equal(rig5.bones.filter(b=>b.smart).length,4)
  const at=async(frame)=> (await run({command:'pose',source:turn,clip:'turn',frame})).layers
  const wave=await at(48)
  assert.equal(wave.turnHips.variant,'Анфас')
  assert.equal(wave.face.local.x-wave.face.authored.x,-33)
  assert.equal(wave.gesture.variant,'Ладонь')
  assert.equal(wave.fist.world.opacity,0)
  assert.equal(wave.fingers.world.opacity,1)
  assert.equal(wave.skirt.mesh.foldedTriangles,0)
  for(const f of [40,59]) assert.equal((await at(f)).fingers.inactive,true)
  for(const f of [41,58]) assert.equal((await at(f)).fist.inactive,true)
  const smart={op:'smart',layer:'turnHead',rules:{poses:[
    {angle:0,changes:{}},{angle:60,changes:{face:{x:-20}}}]}}
  await run({command:'apply',source:turn,ops:[smart,
    {op:'keys',clip:'idle',layer:'turnHead',keys:[{frame:0,rotation:30}]}],out:'half.spool'})
  const half=await run({command:'pose',source:'half.spool',clip:'idle',frame:0})
  assert.equal(half.layers.face.local.x-half.layers.face.authored.x,-10)
  await assert.rejects(run({command:'apply',source:turn,ops:[{...smart,rules:{
    variants:[{angle:0,name:'Bad',members:['unknown']}]
  }}],out:'bad.spool'}))
  const hand=fileURLToPath(new URL('../examples/hand.spool',import.meta.url))
  const branch=async frame=>(await run({command:'pose',source:hand,clip:'clip1',frame})).layers
  const closed=await branch(0),open=await branch(16)
  assert.equal(closed.tipsArt.inactive,true)
  assert.equal(closed.tips.inactive,true)
  assert.equal(open.closed.inactive,true)
  assert.equal(open.tipsArt.world.opacity,1)
  const variants=[{angle:0,name:'Off',members:[]},{angle:30,name:'On',members:['glove']}]
  const rule={op:'smart',layer:'switchHand',rules:{variants}}
  await run({source:hand,command:'apply',ops:[rule,{op:'ungroup',layer:'glove'}],out:'unpacked.spool'})
  const off=await run({source:'unpacked.spool',command:'pose',clip:'clip1',frame:0})
  assert.equal(off.layers.tipsArt.inactive,true)
  assert.equal(off.layers.closedArt.inactive,true)
  const detached=[{op:'bone',id:'b0',length:10},{op:'bone',id:'b1',length:10},
    {op:'smart',layer:'b0',rules:{poses:[{angle:0,changes:{b1:{x:1}}}]}},{op:'removeBone',layer:'b1'}]
  await run({source:{preset:'empty'},command:'apply',ops:detached,out:'detached.spool'})
  variants[0].name='On'
  await assert.rejects(run({source:hand,command:'apply',ops:[rule],out:'duplicate.spool'}))
  await assert.rejects(run({source:hand,command:'apply',ops:[{...rule,rules:[]}],out:'list.spool'}))
  const fold=await run({command:'pose',source:fileURLToPath(new URL('../examples/fold.spool',import.meta.url)),clip:'clip1',frame:12})
  assert.ok(fold.layers.hem.angle>28 && fold.layers.hem.angle<29)
  assert.ok(fold.layers.cloth.local.pins[2][1]<-4)
  assert.equal(fold.layers.cloth.mesh.foldedTriangles,0)
  console.log(JSON.stringify({ok:true,bones:rig5.bones.length,clips:rig5.clips.map(c=>c.id),curtsy:true,ik:true,mesh:true,smart:true,variants:true}))
} finally {
  await rm(dir,{recursive:true,force:true})
}
