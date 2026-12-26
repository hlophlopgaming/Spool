const fs=require('node:fs'),path=require('node:path')
const root=process.argv.includes('--icons') ? process.env.LUCIDE_DIR : null
function read(f){
  const src=fs.readFileSync(path.join(__dirname,'src',f),'utf8')
  if(f==='blender.js')return src.replace('/*IMPORTER*/',()=>JSON.stringify(fs.readFileSync(path.join(__dirname,'import_spool.py'),'utf8')))
  if(f!=='godot.js')return src
  const template=Object.fromEntries(['project.godot','demo.gd','demo.tscn','spool/SpoolRig.gd','spool/SpoolMotion.gd','spool/SpoolMesh.gd','spool/SpoolGoal.gd'].map(name=>[name,fs.readFileSync(path.join(__dirname,'godot-template',name),'utf8')]))
  return src.replace('/*EXAMPLE*/',()=>JSON.stringify(template))
}
let template=read('spool.html')
const js=['ink','core','groups','bones','smart','skin','maid','turn','warp','cloth','godot','blender','export','project','editor-ops','app','viewport','inspector','key-selection','timeline','time-input','dialogs','layer-tree','rig-ui','rig-stage','smart-ui','studio-panels','input'].map(f=>read(f+'.js')).join('\n')
const iconNames=read('icons.txt').trim().split(/\s+/)
if(process.argv.includes('--icons')){
  const icons=require(root)
  let symbols=''
  for(const name of new Set(iconNames)) {
    const data=icons[name]
    if(!data)throw Error(name)
    const tags=data.map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
    symbols+='<symbol id="i'+name+'" viewBox="0 0 24 24">'+tags+'</symbol>'
  }
  const license=fs.readFileSync(root+'/LICENSE','utf8')
  fs.writeFileSync(path.join(__dirname,'src','icons.svg'),symbols+'<desc>'+license.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</desc>')
}
const html=template.replace('/*STYLE*/',()=>read('style.css')).replace('<!--ICONS-->',()=>read('icons.svg')).replace('/*SCRIPT*/',()=>js)
fs.writeFileSync(path.join(__dirname,'../Spool.html'),html)
const tool=name=>fs.readFileSync(path.join(__dirname,'tools',name+'.js'),'utf8')
const core=['ink','core','groups','bones','smart','skin','maid','turn','warp','cloth','godot','blender','export','project','editor-ops'].map(n=>read(n+'.js')).join('\n')
const cli=['#!/usr/bin/env node','// Spool — offline 2D animation and rendering. No npm packages needed.',
  'function studioEngine(){',core,tool('agent'),'}',tool('launcher'),tool('jobs'),tool('server'),tool('main')].join('\n')
fs.writeFileSync(path.join(__dirname,'../spool.mjs'),cli,{mode:0o755})
