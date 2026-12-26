const str={type:'string',minLength:1},frameNumber={type:'integer',minimum:0}
const sourceSchema={description:'A relative .spool path or a template such as {"preset":"klepa"}, {"preset":"turn"} or {"preset":"empty"}.',
  oneOf:[str,{type:'object',properties:{preset:{enum:['klepa','turn','empty']},name:str,width:{type:'integer'},height:{type:'integer'},frames:{type:'integer'},fps:{type:'integer'}},required:['preset'],additionalProperties:false}]}
const opSchema={type:'array',maxItems:1000,items:{type:'object',properties:{op:{enum:Object.keys(engine.opFields)}},required:['op']},description:'Ordered edits. Call spool_schema for fields and examples.'}
const exportSchema={type:'array',maxItems:100,items:{type:'object',properties:{clip:str,format:{enum:['frame','frames','gif','atlas','layers','godot','blender','all']},
  scale:{type:'number',minimum:.0625,maximum:4},columns:{type:'integer'},padding:{type:'integer'},frame:frameNumber,background:str},additionalProperties:false}}
function tool(name,description,properties,required,read=false) {
  return {name:'spool_'+name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
    annotations:{readOnlyHint:read,destructiveHint:false,openWorldHint:false}}
}
const tools=[
  tool('schema','Get the animation recipe grammar, coordinate system, limits and examples. Start here.',{},[],true),
  tool('inspect','List bones, smart rules, variants, IK, skin bindings, layers, base transforms, pins, clips, blinks, FPS and zero-based key times.',{source:sourceSchema},['source'],true),
  tool('pose','Sample local and world transforms, driver angles, active variants, inactive branches and mesh status at one zero-based frame.',{source:sourceSchema,clip:str,frame:frameNumber},['source','clip','frame'],true),
  tool('create','Save an editable .spool project from the built-in maid or an empty canvas.',{source:sourceSchema,out:str},['source','out']),
  tool('apply','Apply JSON operations and write a new .spool file. Source is preserved.',{source:sourceSchema,ops:opSchema,out:str},['source','ops','out']),
  tool('preview','Return a rendered PNG as image content for visual checks. No project files are created.',{source:sourceSchema,clip:str,frame:frameNumber,scale:{type:'number'},background:str},['source','clip','frame'],true),
  tool('render','Export Godot 4 skeletons, Blender armature packages, atlases, layers, PNGs or GIFs into a new directory.',{source:sourceSchema,exports:exportSchema,out:str},['source','exports','out']),
  tool('run','Build project.spool and optional exports from a recipe, inside a new directory. Paths are relative to the configured root.',{source:sourceSchema,ops:opSchema,exports:exportSchema,out:str},['source','out'])
]
async function toolCall(params,root){
  const tool=tools.find(t=>t.name===params?.name)
  if(!tool)throw Error('Unknown tool')
  const args=params.arguments??{},schema=tool.inputSchema
  shape(args,schema.required.join(' '),Object.keys(schema.properties).join(' '))
  const name=tool.name.slice(6)
  if(args.exports!==undefined)check(Array.isArray(args.exports)&&args.exports.length<=100,'Expected an array of exports')
  if(name==='render')check(args.exports.length>0,'Request at least one export')
  if(name==='preview'){
    const {source,clip,frame,scale=.75,background='#f2efe7'}=args
    const data=await runJob({command:name,source,exports:[{format:'frame',frame,clip,scale,background}]},root,root)
    return {content:[{type:'image',mimeType:'image/png',data}]}
  }
  const obj=name==='schema'?docs:await runJob({command:name==='create'?'init':name,...args},root,root)
  return {content:[{type:'text',text:JSON.stringify(obj)}]}
}
async function mcp(rootDir){
  check(rootDir,'Use mcp --root DIR to set the MCP workspace')
  const root=await fs.realpath(rootDir)
  check((await fs.stat(root)).isDirectory(),'MCP root must be an existing directory')
  const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
  const rl=createInterface({input:process.stdin,crlfDelay:Infinity})
  const send=response=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...response})+'\n')
  let ready=false
  for await(const line of rl) {
    if(!line.trim())continue
    let req
    try{req=JSON.parse(line)}catch{send({id:null,error:{code:-32700,message:'Parse error'}});continue}
    if(!req||req.jsonrpc!=='2.0'||typeof req.method!=='string'){send({id:null,error:{code:-32600,message:'Invalid request'}});continue}
    const {method,id,params}=req
    if(id===undefined)continue
    try {
      let result
      if(method==='initialize') {
        result={protocolVersion:versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0],capabilities:{tools:{listChanged:false}},
          serverInfo:{name:'spool',version:'5.0.0'},instructions:'Call spool_schema first. Files are relative to the configured workspace. Choose a fresh output name.'}
        ready=true
      }else if(method==='ping')result={}
      else if(!ready){send({id,error:{code:-32002,message:'Initialize first'}});continue}
      else if(method==='tools/list')result={tools}
      else if(method==='tools/call'){
        if(!tools.some(t=>t.name===params?.name)){send({id,error:{code:-32602,message:'Unknown tool'}});continue}
        try{result=await toolCall(params,root)}
        catch(e){result={isError:true,content:[{type:'text',text:e.message}]}}
      }else{send({id,error:{code:-32601,message:'Method not found'}});continue}
      send({id,result})
    }catch(e){send({id,error:{code:-32603,message:e.message}})}
  }
}
