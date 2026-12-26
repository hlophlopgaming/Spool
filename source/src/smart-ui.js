const drivers=()=>project.bones.filter(b=>b.smart)
const smartTitle=b=>b.smart?.poses?.length?'Умная кость':'Варианты'
function showDriver(b=drivers().find(b=>!b.faceSet)){
  if(!b)return driverDialog()
  if(b.faceSet){chooseLayer(b.id);return}
  focusRig(b.id);showBones=!!chainFor(b.id)?.ik.weight;updateTools();paintStage()
  if(compact.matches)panel('Right')
  else document.body.classList.remove('hideRight')
}
function driverDialog(created){
  const choices={'':'Создать отдельную кость'}
  for(const b of project.bones)if(b.kind==='bone'&&!b.smart&&!locked(b))choices[b.id]=b.name
  modal({title:'Управляющая кость',icon:'Bone',ok:'Добавить',content:
    '<label class="inlineField">Источник угла<select id="sourceBone">'+options(choices,active()?.id||'')+'</select></label>'+
    '<div id="newDriverName" class="row">'+nameField('Ракурс '+(drivers().length+1))+'</div>'+
    '<p class="help">Отдельную кость можно вращать независимо. Для сгиба рукава выберите предплечье. В цепи IK учитывается угол после решения цепи.</p>',
    init:()=>{
      const change=()=>$('entry').disabled=$('newDriverName').hidden=!!$('sourceBone').value
      $('sourceBone').onchange=change;change()
    },submit:()=>{
      let b=layerById($('sourceBone').value)
      const ok=edit(()=>{
        if(!b){
          const id=unusedId('dial',controls(project)),u=Math.min(project.width,project.height)
          b=addBone(project,id,textValue(),null,project.width*.11,project.height*(.12+.125*(drivers().length%7)),u*.08)
          b.limits=[-90,90]
        }
        setSmart(project,b,{poses:[{angle:round(clamp(b.base[2],-360,360)),changes:{}}]})
      })
      if(ok){if(typeof created==='function')created(b);else showDriver(b)}
      return ok
    }})
}
function smartFields(l){
  const list=drivers().filter(b=>!b.faceSet)
  if(!list.length||!l.smart&&!['head','root'].includes(l.id))return ''
  const sliders=list.map(b=>{
    const [lo,hi]=b.limits||[-180,180],id=b.id
    const linked=!!chainFor(id)?.ik.weight
    const disabled=locked(b)||linked?' disabled':''
    const name=h(b.name)
    return '<div class="dial'+(l===b?' current':'')+'" data-control="'+id+'">'+
      '<div class="row"><button data-do="goDriver" title="Положения и варианты · '+name+'">'+I('Bone')+'<span class="ellipsis">'+name+'</span></button>'+
      '<div class="push"></div><div class="inputUnit suffix"><span class="deg">°</span><input type="number" data-dial="'+id+'" min="'+lo+'" max="'+hi+'" step=".1" aria-label="Угол · '+name+'"'+disabled+'></div></div>'+
      '<input type="range" data-dial="'+id+'" min="'+lo+'" max="'+hi+'" step=".1" aria-label="'+name+'"'+disabled+'>'+
      (linked?'<p class="help">Угол задаёт цель IK. Потяните оранжевую мишень на холсте. Клавиша B показывает кости.</p>':'')+
      '<div class="stops">'+(b.smart.variants||[]).map((v,i)=>'<button data-do="pickVariant" data-which="'+i+'" title="'+h(v.name)+' · от '+v.angle+'°"'+disabled+'>'+h(v.name)+'</button>').join('')+'</div></div>'
  }).join('')
  let edit=''
  if(l.smart){
    const block=(key,title,icon)=>{
      const rows=(l.smart[key]||[]).map((p,i)=>{
        const label=key==='poses'?(Object.keys(p.changes).length?'Слоёв · '+Object.keys(p.changes).length:'Исходная поза'):p.name
        return '<div class="row rule" data-index="'+i+'"><button data-do="editRule" title="Изменить">'+
          '<strong>'+round(p.angle)+'°</strong><span class="ellipsis">'+h(label)+'</span>'+I('Pencil')+'</button>'+
          iconButton('delRule','Trash2','Удалить положение')+'</div>'
      }).join('')
      return '<div class="rules" data-list="'+key+'">'+
        '<button class="openRule" data-do="ruleStudio" data-kind="'+key+'">'+I(icon)+(key==='poses'?'Smart Bones':'Vitruvian Bones')+I('ArrowUpRight')+'</button>'+
        fieldHead(title,icon,iconButton('editRule','Plus','Добавить · '+title))+rows+'</div>'
    }
    edit='<section class="section ruleList rigProps">'+block('poses','Плавные позы','ChartSpline')+block('variants','Варианты','SquareStack')+
      '<p class="help">Поза меняет рисунки и кости плавно. Вариант переключает видимые ветки, когда угол достигает порога.</p>'+
      '<button data-do="detachDriver" class="secondary">Снять управление</button></section>'
  }
  if(assembly)return edit
  return '<section class="section driverList">'+fieldHead('Управление','SlidersHorizontal',iconButton('newDriver','Plus','Добавить управляющую кость'))+
    sliders+'<p class="help">'+(list.some(b=>!chainFor(b.id)?.ik.weight)?'Ползунок ставит ключ. ':'')+'Нажмите на название кости, чтобы настроить её позы.</p></section>'+edit
}
function syncDrivers(){
  for(const row of all('[data-control]',$('fields'))){
    const n=nodes[row.dataset.control],b=n.layer,a=n.angle??n.v[2]
    const [num,slider]=all('[data-dial]',row)
    if(document.activeElement!==num)num.value=round(a)
    if(document.activeElement!==slider||!dialEdit)slider.value=a
    slider.style.setProperty('--pos',clamp((a-slider.min)/(slider.max-slider.min||1),0,1)*100+'%')
    for(const button of all('[data-which]',row))highlight(button,b.smart.variants[button.dataset.which]===activeVariant(b.smart.variants,a))
  }
  for(const row of all('#layers .layer'))row.classList.toggle('offBranch',!!nodes[row.dataset.id]?.inactive)
}
let dialEdit=null
function setDial(id,angle,finish){
  const b=layerById(id)
  if(!b?.smart||locked(b))return
  startAnimating();pause()
  if(!dialEdit){
    const n=nodes[id]
    dialEdit={before:snapshot(),v:authored(n).slice()}
  }
  const c=current(),v=dialEdit.v.slice()
  v[2]=angle
  const step=b.faceSet||b.smart.variants?.length&&!b.smart.poses?.some(p=>Object.keys(p.changes).length)
  if(frame&&!c.tracks[id]?.length)setKey(c,id,0,b.base,step?'hold':undefined)
  setKey(c,id,frame,v,step?'hold':undefined)
  if(finish){const g=dialEdit;dialEdit=null;commit(g.before)}
  else displayFrame(frame)
}
function pickVariant(el){
  const id=el.closest('[data-control]').dataset.control
  setDial(id,layerById(id).smart.variants[+el.dataset.which].angle,true)
}
function detachDriver(){
  const b=active()
  confirmAction('Снять управление?','Позы и варианты этой кости удалятся. Сама кость и все ключи останутся.','Снять',()=>edit(()=>setSmart(project,b,null)))
}
function ruleAction(el,remove=false){
  openRule(active(),el.closest('[data-list]').dataset.list,el.closest('[data-index]')?.dataset.index,remove)
}
function openRule(b,key,i,remove=false,at=nodes[b.id].angle,look=false){
  if(locked(b))return
  const item=b.smart[key]?.[i]
  if(remove)return confirmAction('Удалить положение '+item.angle+'°?','Ключи кости и рисунки сохранятся.','Удалить',()=>edit(()=>b.smart[key].splice(+i,1)))
  const draft=structuredClone(item||{angle:clamp(round(at),-360,360),...(key==='poses'?{changes:{}}:{name:'Вариант '+((b.smart.variants||[]).length+1),members:[]})})
  const rest=(b.smart[key]||[]).filter(v=>v!==item)
  if(!item&&rest.some(v=>v.angle===draft.angle)){
    const [lo,hi]=b.limits||[-180,180]
    draft.angle=[hi,lo,...Array.from({length:63},(_,j)=>round(lo+(hi-lo)*(j+1)/64))].find(a=>!rest.some(v=>v.angle===a))??draft.angle
  }
  function submit(){
    draft.angle=+$('ruleAngle').value
    assertFile(!rest.some(v=>v.angle===draft.angle),'Такой угол уже занят. Выберите другой или отредактируйте существующее положение.')
    if(key==='variants'){
      draft.name=textValue()
      assertFile(!rest.some(v=>v.name===draft.name),'Название уже занято на этой кости. Укажите другое.')
    }
    if(b.limits&&!b.faceSet)assertFile(inRange(draft.angle,...b.limits),'Угол вне диапазона этой кости ('+b.limits[0]+'…'+b.limits[1]+'°). Измените его или настройте ограничения в «Исходной позе».')
    return edit(()=>{
      b.smart[key]=[...rest,draft].sort((a,b)=>a.angle-b.angle)
      if(b.faceSet)fitLookLimits(b)
    })
  }
  ruleDialog(b,key,draft,submit,look)
}
function ruleDialog(b,key,draft,submit,look){
  const variant=key==='variants',others=controls(project).filter(l=>l!==b&&!l.faceSet)
  const angle=()=>Number($('ruleAngle').value)
  const content='<div class="ruleGrid"><div class="rulePreview"><canvas id="ruleCanvas" width="888" height="888" aria-label="Предпросмотр позы"></canvas>'+
    '<p class="help">'+(look?'Отметьте рисунки для этого выражения. Изменения будут видны во всех клипах.':variant?'Выберите корни веток. Дочерние кости и привязанные рисунки переключатся вместе с ними.':'Потяните рисунок прямо здесь или выберите слой в списке. Оранжевая точка двигает слой. Сиреневые точки меняют сетку.')+'</p></div>'+
    '<div class="ruleSettings"><div class="row">'+(variant?nameField(draft.name):'')+
    (look?'<input type="hidden" id="ruleAngle" value="'+draft.angle+'">':inputField(variant?'Порог, °':'Угол кости, °','ruleAngle',draft.angle,-360,360).replace('type="number"','type="number" step="any"'))+
    '</div><div id="ruleBody"></div></div></div>'
  let target,pose,dragging
  function render(){
    const a=angle()
    const s={...b.smart}
    if(variant)s.variants=[...(s.variants||[]).filter(v=>v.angle!==draft.angle),{...draft,angle:a}].sort((p,q)=>p.angle-q.angle)
    else s.poses=[{...draft,angle:a}]
    const tmp=driverPreviewRig(b,s)
    const c=current(),v=authored(nodes[b.id]).slice()
    v[2]=a
    const clip={...c,tracks:{...c.tracks,[b.id]:[{f:0,v}]}}
    // В окне настройки показываем выбранный порог даже при активной IK.
    if(s.variants?.length){
      const chosen=variant?draft:activeVariant(s.variants,a)
      s.variants=[{...chosen,angle:-Infinity},{angle:Infinity,name:'',members:s.variants.flatMap(p=>p.members)}]
    }
    const cv=$('ruleCanvas'),ctx=cv.getContext('2d'),k=cv.width/Math.max(project.width,project.height)
    ctx.resetTransform();ctx.clearRect(0,0,cv.width,cv.height)
    ctx.translate((cv.width-project.width*k)/2,(cv.height-project.height*k)/2);ctx.scale(k,k)
    pose=renderScene(ctx,tmp,clip,frame)
    if(!target)return
    function dot(q,hot){
      ctx.beginPath();ctx.arc(q[0],q[1],hot?10/k:7.5/k,0,Math.PI*2)
      ctx.fillStyle=hot?'#ffc070':'#b8a0fa';ctx.fill();ctx.lineWidth=3/k;ctx.strokeStyle='#322643';ctx.stroke()
    }
    dot(pose[target.id].world,true)
    for(let i=0;i<(target.pins?.length||0);i++)dot(pinPoint(pose[target.id],i),false)
  }
  function variants(){
    const row=(l,depth)=>'<label class="check" style="padding-left:'+Math.min(72,4+depth*12)+'px" title="'+h(l.name)+' · '+l.id+'">'+
      '<input type="checkbox" value="'+l.id+'"'+(draft.members.includes(l.id)?' checked':'')+'>'+layerThumb(l)+'<span class="ellipsis">'+h(l.name)+'</span><small>В ветке</small></label>'
    const art=frontLayers().map(l=>row(l,ancestors(project,l).length+Number(l.id==='face'))).join('')
    const bones=boneHierarchy(project).filter(({l})=>l!==b&&!l.faceSet&&extraBone(l)).map(({l,depth})=>row(l,depth)).join('')
    $('ruleBody').innerHTML='<p class="help" id="memberCount"></p><div class="memberList scroller">'+
      (art?'<b>Слои и группы</b>'+art:'')+(bones?'<b>Кости и цели</b>'+bones:'')+'</div>'
    drawThumbs($('ruleBody'))
    function showMembers(){
      const included=new Set(variantMembers(project,draft.members))
      $('memberCount').textContent='Выбрано · '+draft.members.length+'     С потомками · '+included.size
      for(const box of all('input',$('ruleBody')))box.parentElement.classList.toggle('included',included.has(box.value)&&!box.checked)
    }
    $('ruleBody').onchange=()=>{
      draft.members=all('input:checked',$('ruleBody')).map(el=>el.value)
      showMembers();render()
    }
    showMembers()
    const first=$('ruleBody').querySelector(':checked')
    if(first)first.closest('.memberList').scrollTop=first.parentElement.offsetTop-first.closest('.memberList').clientHeight/3
  }
  function changes(){
    const ids=Object.keys(draft.changes)
    target??=layerById(ids.find(id=>draft.changes[id].pins)||ids[0])||others.find(l=>l.id==='head')||others[0]
    if(!target){$('ruleBody').innerHTML='<p>Сначала добавьте рисунок или кость для поправки.</p>';return}
    const list=Object.fromEntries(others.map(l=>[l.id,(ids.includes(l.id)?'• ':'')+l.name]))
    $('ruleBody').innerHTML='<label class="inlineField">Слой или кость<select id="ruleTarget">'+options(list,target.id)+'</select></label>'+
      '<div id="deltaInputs"></div><div class="row"><button type="button" id="resetDelta" class="secondary">'+I('RotateCcw')+'Сбросить этот слой</button></div>'+
      '<p class="help">С поправкой</p><div id="affected" class="stops"></div>'
    $('ruleTarget').onchange=e=>{target=layerById(e.target.value);changes();render()}
    $('resetDelta').onclick=()=>{delete draft.changes[target.id];changes();render()}
    deltaFields()
  }
  function affected(){
    const ids=Object.keys(draft.changes)
    $('affected').innerHTML=ids.map(id=>'<button type="button" data-target="'+id+'" class="'+(id===target.id?'on':'')+'">'+h(layerById(id).name)+'</button>').join('')||'<p class="help">Исходная поза</p>'
    $('affected').onclick=e=>{if(e.target.dataset.target){target=layerById(e.target.dataset.target);changes();render()}}
    for(const opt of $('ruleTarget').options)opt.textContent=(ids.includes(opt.value)?'• ':'')+layerById(opt.value).name
  }
  const labels={x:'Сдвиг X',y:'Сдвиг Y',rotation:'Поворот, °',scale:'Масштаб, ± %',opacity:'Видимость, ± %',eyes:'Глаза, ± %',gaze:'Взгляд',smile:'Улыбка, ± %',ribbon:'Ленты, °'}
  const factor=k=>['scale','opacity','eyes','smile'].includes(k)?100:1
  function deltaFields(){
    const d=draft.changes[target.id]||{}
    const field=(k,t,x)=>inputField(t,'delta_'+k,round(x),-100000,100000).replace('type="number"','type="number" step="any"')
    $('deltaInputs').innerHTML=smartChannels(target).map(k=>field(k,labels[k],(d[k]||0)*factor(k))).join('')+
      (target.pins||[]).map((p,i)=>['X','Y'].map((t,j)=>field(i+'_'+j,'Точка '+(i+1)+' · '+t,d.pins?.[i]?.[j]||0)).join('')).join('')
    $('deltaInputs').oninput=e=>{
      const el=e.target
      if(!el.validity.valid)return
      const [_,k,j]=el.id.split('_')
      setDelta(k,j,el.valueAsNumber/factor(k))
      affected();render()
    }
    affected()
  }
  function setDelta(key,axis,value){
    const d=draft.changes[target.id]??={}
    if(axis!==undefined){
      d.pins??={};const xy=d.pins[key]??=[0,0];xy[axis]=value
      if(!xy.some(Boolean))delete d.pins[key]
      if(!Object.keys(d.pins).length)delete d.pins
    }else if(value)d[key]=value
    else delete d[key]
    if(!Object.keys(d).length)delete draft.changes[target.id]
  }
  modal({title:(look?'Изменить выражение':variant?'Vitruvian Bones · Вариант':'Smart Bones · Плавная поза')+' · '+b.name,icon:variant?'SquareStack':'ChartSpline',content,kind:'smartEditor',ok:'Применить',submit,init:()=>{
    if(variant)variants();else changes()
    render();$('ruleAngle').oninput=render
    const cv=$('ruleCanvas')
    if(!target)return
    function position(e){
      const r=cv.getBoundingClientRect(),k=Math.max(project.width,project.height)/r.width
      return [(e.clientX-r.left-r.width/2)*k+project.width/2,(e.clientY-r.top-r.height/2)*k+project.height/2]
    }
    cv.onpointerdown=e=>{
      if(e.button!==0)return
      const q=position(e),k=Math.max(project.width,project.height)/cv.clientWidth
      let n=pose[target.id]
      const pin=(target.pins||[]).findIndex((_,i)=>dist(pinPoint(n,i),q)<11*k)
      if(pin<0&&dist(n.world,q)>13*k&&!e.altKey){
        const id=hitLayer(q,pose)
        if(!id)return
        if(id!==target.id){target=layerById(id);changes();render();n=pose[id]}
      }
      const v=n.v,w=n.world,basis=pin>=0?pinBasis(n,pin):[0,0,w[2]-v[2],w[3]/v[3]]
      const d=draft.changes[target.id]||{}
      const xy=pin>=0?d.pins?.[pin]||[0,0]:[d.x||0,d.y||0]
      dragging={pin,basis,xy:xy.slice(),from:local(basis,...q)}
      cv.setPointerCapture(e.pointerId)
    }
    cv.onpointermove=e=>{
      if(!dragging)return
      const {pin,basis,xy,from}=dragging,to=local(basis,...position(e))
      for(let i=0;i<2;i++)setDelta(pin>=0?pin:i?'y':'x',pin>=0?i:undefined,round(xy[i]+to[i]-from[i]))
      deltaFields();render()
    }
    cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>dragging=null
  }})
}
