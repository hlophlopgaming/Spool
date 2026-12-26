const help=`Spool 5.0 · offline 2D animation tools · Node.js 18+
  node spool.mjs doctor
  node spool.mjs schema
  node spool.mjs init --preset klepa|turn|empty --out character.spool
  node spool.mjs inspect character.spool
  node spool.mjs pose character.spool --clip walk --frame 5
  node spool.mjs apply character.spool ops.json --out edited.spool
  node spool.mjs render character.spool --clip all --format godot --out rig
  node spool.mjs render character.spool --clip all --format blender --out scene
  blender -b --factory-startup --python-exit-code 1 -P scene/Blender/import_spool.py -- character.blend
  node spool.mjs render character.spool --clip all --format atlas --out build
  node spool.mjs run recipe.json --out build
  node spool.mjs mcp --root /absolute/workspace

init: --name TEXT, empty also takes --width 512 --height 512 --fps 24 --frames 24
render: --clip ID|all --format frame|frames|atlas|layers|godot|blender|gif|all --scale 1 --padding 0
        Defaults to a Godot 4 rig with every clip. Omit columns and padding for rigs.
        --background transparent|#RRGGBB --columns N, --frame N for frame
Use - for JSON on stdin (apply/run). Output paths must be new, parent must exist.
Read schema for recipes and operations. JSON frame indices start at 0.
Image import and rendering use a local headless Chromium, Chrome or Edge.
Set SPOOL_CHROME to an absolute executable path if automatic detection fails.`
async function main(argv){
  const [cmd,...rest]=argv
  if(!cmd||cmd==='help'||cmd==='--help'||cmd==='-h'){console.log(help);return}
  const args=[],flags={}
  for(let i=0;i<rest.length;i++) {
    const token=rest[i]
    if(!token.startsWith('--')){args.push(token);continue}
    const field=token.slice(2),val=rest[++i]
    check(/^[a-z]+$/.test(field)&&!(field in flags)&&val!==undefined&&!val.startsWith('--'),'Invalid or duplicate option: '+token)
    flags[field]=['frame','frames','fps','width','height','columns','padding','scale'].includes(field)?Number(val):val
    if(typeof flags[field]==='number')check(Number.isFinite(flags[field]),'Invalid number: '+token)
  }
  const formats={
    doctor:[0,'',''],schema:[0,'',''],mcp:[0,'root',''],
    init:[0,'preset out','width height name frames fps'],inspect:[1,'',''],pose:[1,'clip frame',''],
    apply:[2,'out',''],run:[1,'out',''],render:[1,'out','clip format frame columns padding scale background']
  }
  check(Object.hasOwn(formats,cmd),'Unknown command. Run node spool.mjs help')
  const [n,required,opts]=formats[cmd]
  check(args.length===n,'Expected '+n+' positional arguments for '+cmd)
  shape(flags,required,opts)
  if(cmd==='mcp')return mcp(flags.root)
  if(cmd==='schema')return docs
  if(cmd==='doctor')return {node:process.version,browser:browserPath()||null,renderAvailable:!!browserPath(),version:docs.version}
  const {out,...params}=flags,cwd=process.cwd()
  let base=cwd,job={source:args[0]}
  if(cmd==='init')job.source=params
  if(cmd==='pose')Object.assign(job,params)
  if(cmd==='render')job.exports=[params]
  if(cmd==='run'||cmd==='apply'){
    const spec=args.at(-1),obj=await jsonFile(spec)
    if(spec!=='-')base=path.dirname(path.resolve(spec))
    if(cmd==='run'){
      shape(obj,'source','ops exports')
      if(obj.exports!==undefined)check(Array.isArray(obj.exports),'exports must be an array')
      job=obj
    }else{
      job.source=path.resolve(args[0])
      job.ops=obj
    }
  }
  return runJob({...job,command:cmd,out:out?path.resolve(out):undefined},base)
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  process.stdout.on('error',e=>{if(e.code!=='EPIPE')throw e})
  try {
    const result=await main(process.argv.slice(2))
    if(result!==undefined)process.stdout.write(JSON.stringify(result,null,2)+'\n')
  } catch(e) {
    process.stderr.write(JSON.stringify({error:e.message||String(e)})+'\n')
    process.exitCode=1
  }
}
export {runJob,docs}
