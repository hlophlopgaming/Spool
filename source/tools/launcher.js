import fs from 'node:fs/promises'
import {constants,existsSync,accessSync} from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
const engine=studioEngine()
const {requireThat:check,objectWith:shape}=engine
const maxBytes=64000000
function browserPath() {
  const w=process.platform==='win32'
  const names=w?['chrome.exe','msedge.exe','chromium.exe']:['chromium','google-chrome','google-chrome-stable','chromium-browser','microsoft-edge','chrome']
  const list=process.env.SPOOL_CHROME?[process.env.SPOOL_CHROME]:[
    ...[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA].filter(Boolean).flatMap(p=>['Google/Chrome/Application/chrome.exe','Microsoft/Edge/Application/msedge.exe'].map(s=>path.join(p,s))),
    ...['Google Chrome','Chromium','Microsoft Edge'].map(s=>'/Applications/'+s+'.app/Contents/MacOS/'+s),
    ...(process.env.PATH||'').split(path.delimiter).filter(path.isAbsolute).flatMap(dir=>names.map(n=>path.join(dir,n)))
  ]
  return list.find(p=>{try{if(!path.isAbsolute(p))return false;accessSync(p,constants.X_OK);return true}catch{return false}})
}
async function renderer(fn) {
  const exe=browserPath()
  check(exe,'Install Chromium, Chrome or Edge, or set SPOOL_CHROME to its absolute executable path')
  const profile=await fs.mkdtemp(path.join(os.tmpdir(),'spool-render-'))
  const browser=spawn(exe,['--headless','--remote-debugging-pipe','--user-data-dir='+profile,
    '--no-first-run','--disable-default-apps','--disable-extensions','--disable-component-update',
    '--disable-background-networking','--disable-sync','--no-default-browser-check','--disable-dev-shm-usage',
    '--no-startup-window','--password-store=basic','--force-color-profile=srgb'],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true})
  let stderr='',message='',id=0,sessionId,stopped=false
  const pending=new Map()
  const finished=new Promise(resolve=>{browser.once('close',resolve);browser.once('error',resolve)})
  function fail(error) {
    stopped=true
    for(const {reject} of pending.values())reject(error)
    pending.clear()
  }
  browser.stderr.on('data',chunk=>stderr=(stderr+chunk).slice(-700))
  browser.on('error',fail)
  browser.on('exit',()=>fail(Error('Chromium stopped. Check the browser and permissions. '+stderr.trim())))
  browser.stdio[3].on('error',fail)
  browser.stdio[4].on('error',fail)
  browser.stdio[4].setEncoding('utf8')
  browser.stdio[4].on('data',data=>{
    message+=data
    let end
    while((end=message.indexOf('\0'))!==-1){
      const raw=message.slice(0,end);message=message.slice(end+1)
      if(!raw)continue
      let response
      try {response=JSON.parse(raw)}catch{fail(Error('Invalid response from renderer'));return}
      const p=pending.get(response.id)
      if(p){
        pending.delete(response.id)
        if(response.error)p.reject(Error(response.error.message))
        else p.resolve(response.result)
      }
    }
  })
  function call(method,params={},browserCommand=false) {
    check(!stopped,'Renderer unavailable')
    const n=++id
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(n);reject(Error('Renderer timed out at '+method))},180000)
      pending.set(n,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}})
      browser.stdio[3].write(JSON.stringify({id:n,method,params,sessionId:browserCommand?undefined:sessionId})+'\0')
    })
  }
  function value(response) {
    if(response.exceptionDetails)throw Error(response.exceptionDetails.exception?.description?.split('\n')[0]||response.exceptionDetails.text)
    return response.result
  }
  try {
    const {targetId}=await call('Target.createTarget',{url:'about:blank'})
    sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
    // The renderer only receives bundled code. Project data travels as typed arguments.
    const {objectId}=value(await call('Runtime.evaluate',{expression:'('+studioEngine.toString()+')()'}))
    const invoke=async (name,...args)=>{
      const result=await call('Runtime.callFunctionOn',{objectId,
        functionDeclaration:'function(name,...args){return this[name](...args)}',
        arguments:[name,...args].map(value=>({value})),awaitPromise:true,returnByValue:true})
      return value(result).value
    }
    return await fn(invoke)
  } finally {
    if(!stopped)browser.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0')
    const timeout=setTimeout(()=>browser.kill(),3500)
    await finished
    clearTimeout(timeout)
    await fs.rm(profile,{force:true,recursive:true,maxRetries:4,retryDelay:150}).catch(()=>{})
  }
}
