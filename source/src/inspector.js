const options=(values,current)=>Object.entries(values).map(([value,name])=>
  '<option value="'+h(value)+'"'+(String(current)===value?' selected':'')+'>'+h(name)+'</option>').join('')
const easing={smooth:'Плавная',linear:'Линейная',ease:'Разгон и торможение',hold:'Без перехода'}
const fieldHead=(title,icon,buttons='')=>'<div class="sectionTitle">'+I(icon)+'<h3>'+title+'</h3><div class="push"></div>'+buttons+'</div>'
const inputField=(name,id,value,min,max,tip='')=>'<label class="inlineField" title="'+h(tip)+'">'+name+
  '<input id="'+id+'" value="'+value+'" type="number" min="'+min+'" max="'+max+'" required></label>'
function xyFields(index=0){
  return '<div class="row">'+['X','Y'].map((a,i)=>
    '<label class="inputUnit prefix axis'+a+'"><span>'+a+'</span><input type="number" data-prop="'+(index+i)+'" data-unit="1" min="-100000" max="100000" step="0.5" aria-label="'+a+'"></label>'
  ).join('')+'</div>'
}
function prop(name,index,min,max,unit='',mult=1,wide=false,step=1) {
  const meta=(typeof index==='string'?' data-cloth="':' data-prop="')+index+'" data-unit="'+mult+'" min="'+min+'" max="'+max+'" step="'+step+'"'
  return '<div class="prop'+(wide?' wide':'')+'"><label for="num'+index+'">'+name+'</label>'+
    '<input type="range" '+meta+' aria-label="'+name+'">'+
    '<div class="inputUnit '+(unit?'suffix':'')+'">'+(unit?'<span class="'+(unit==='°'?'deg':'')+'">'+unit+'</span>':'')+
    '<input type="number" id="num'+index+'" '+meta+'></div></div>'
}
function faceFields() {
  return '<section class="section faceFields">'+fieldHead('Выражение на кадре','Smile')+
    '<button class="secondary openLooks" data-do="faceStudio">'+I('Smile')+'Библиотека выражений<div class="push"></div>'+I('ChevronRight')+'</button>'+
    prop('Глаза',5,0,100,'%',100)+prop('Взгляд',6,-14,14,'',1,false,.5)+prop('Улыбка',7,0,100,'%',100)+
    '<button class="saveLook" data-do="createLook">'+I('Plus')+'Сохранить как выражение</button>'+
    '<div class="row blinkTools"><button class="secondary" data-do="blink">'+I('EyeClosed')+'<span></span></button>'+
    iconButton('nextBlink','ChevronsRight','К следующему морганию','class="secondary"')+'</div>'+
    '<p class="help" id="blinkTip"></p></section>'
}
function imageFields(l) {
  const parents={'':'Холст'}
  for(const p of allowedParents(project,l))if(!p.faceSet)parents[p.id]=(p.kind==='bone'?'Кость · ':'')+p.name
  return '<section class="section links">'+fieldHead('Крепление детали','Link2')+
    '<label class="row inlineField">Двигать вместе с<select id="parent">'+options(parents,l.parent||'')+'</select></label>'+
    '<div class="row stretch"><button class="secondary" data-do="pivot">'+I('Crosshair')+(tool==='pivot'?'Выберите место на холсте':'Центр вращения')+'</button></div>'+
    (layerById(l.parent)?.kind==='bone'?'<button class="secondary" data-do="boundBone">'+I('Bone')+'К кости</button>':
      '<button class="secondary" data-do="bindBone">'+I('Bone')+'Нарисовать кость для слоя</button>')+'</section>'
}
function clothFields(l,c) {
  const cfg=c.cloth?.[l.id]
  return '<section class="section clothFields">'+fieldHead('Ткань','Waves','<label class="check" title="Применять в этом клипе"><span class="ellipsis">'+h(c.name)+'</span><input type="checkbox" id="clothOn" aria-label="Включить ткань в этом клипе"'+(cfg?.enabled?' checked':'')+'></label>')+
    '<div class="row stretch"><button data-tool="pin" class="secondary">'+I('MapPin')+'Точки</button><button data-do="mesh" class="secondary">'+I('Grid2x2')+'Сетка</button></div>'+
    '<p class="help meshWarning" hidden id="meshWarning">Сетка сложилась. Уменьшите смещение точек, инерцию или волну.</p>'+
    (cfg?.enabled?
      '<div class="row clothOptions"><label class="inlineField">Крепление<select id="edge">'+options({top:'Сверху',bottom:'Снизу',left:'Слева',right:'Справа'},cfg.edge)+'</select></label>'+
      inputField('Волн за цикл','cycles',cfg.cycles,1,12)+'</div>'+
      prop('Инерция','inertia',0,150,'%')+prop('Задержка','delay',0,350,'мс')+prop('Волна','wave',0,100,'%')+
      '<p class="help">Оранжевые узлы следуют за креплением. Инерция реагирует на движение слоя, волна работает и в покое.</p>':
      '<p class="help">Включите ткань для этого клипа, чтобы свободный край отставал при движении.</p>')+'</section>'
}
function meshFields(l) {
  const p=l.pins[pinIndex]
  return '<section class="section">'+fieldHead('Деформация','Grid3x3','<span class="counter">'+l.pins.length+' / 32</span>')+
    '<p class="help">Щелчок ставит точку. Потяните её, чтобы изменить форму. Shift + щелчок закрепляет точку.</p>'+
    (p?'<div class="sectionTitle" style="margin-top:14px"><h3>Точка '+(pinIndex+1)+'</h3><div class="push"></div>'+
    iconButton('fixed',p.fixed?'LockKeyhole':'LockKeyholeOpen',p.fixed?'Разблокировать':'Зафиксировать')+
    iconButton('delPin','Trash2','Удалить точку')+'</div>'+xyFields(5+2*pinIndex):'')+
    '<label class="inlineField" style="margin-top:13px">Режим<select id="rigid">'+options({soft:'Мягкое смещение',rigid:'Сохранение формы'},l.rigid?'rigid':'soft')+'</select></label>'+
    '<div class="row" style="margin-top:10px">'+inputField('Шагов сетки','density',l.density,4,40)+
    inputField('Радиус, %','falloff',Math.round(l.falloff*100),5,300)+'</div></section>'
}
function renderFields() {
  const panel=$('fields'),y=panel.scrollTop,c=current(),l=active()
  if(setupTool()){
    panel.innerHTML=tool==='bone'?restFields(l):weightFields(l)
    return
  }
  if(markedKeys.length){
    panel.innerHTML=batchFields(l)
    panel.scrollTop=y
    return
  }
  let markup=''
  if(l?.faceSet){
    panel.innerHTML='<section class="section">'+fieldHead(h(l.name),'Smile',iconButton('renameLayer','Pencil','Переименовать дорожку'))+
      '<div id="currentLook"></div><button class="secondary openLooks" data-do="faceStudio">'+I('Smile')+'Выбрать выражение</button>'+
      '<p class="help">Каждый квадрат на дорожке меняет рисунок. Выражение держится до следующего ключа.</p>'+
      '<button class="openRule" data-do="ruleStudio" data-kind="variants">'+I('SquareStack')+'Vitruvian Bones'+I('ArrowUpRight')+'</button></section>'
    return
  }
  if(l){
    markup='<div class="selectedTitle">'+layerThumb(l)+'<strong class="ellipsis">'+h(l.name)+'</strong>'+
      iconButton('renameLayer','Pencil','Переименовать слой')+'<div class="push"></div>'+
      iconButton('fieldKey','Diamond','Поставить ключ · K','class="keyBtn"')+'</div>'+
      (blockingFolder(l)?'<div class="lockNotice">Внутри скрытой или закрытой группы<div class="push"></div><button data-do="goGroup">К группе</button></div>':locked()?'<div class="lockNotice">'+(l.locked?'Слой заблокирован':'Слой скрыт')+'<div class="push"></div><button data-do="unlock">Вернуть</button></div>':'')+
      (assembly?'<div class="modeNotice"><strong>Сборка</strong> · Меняется исходная поза. Ключи не записываются.<button data-do="animateMode">'+I('Play')+'К анимации</button></div>':'')+
      (l.kind==='image'&&!l.skin?imageFields(l):'')+smartFields(l)+folderField(l)+(rigView||extraBone(l)?rigControls(l):'')+(l.kind==='image'?skinFields(l):'')+
      (l.id==='face'?faceFields():'')+
      (canMesh(l)?clothFields(l,c)+(tool==='pin'?meshFields(l):''):'')+
      (l.id==='head'?'<div class="faceLink"><button class="secondary" data-do="face">'+I('Smile')+'Настроить мимику<div class="push"></div>'+I('ChevronRight')+'</button></div>':'')+
      '<section class="section">'+fieldHead('Трансформация','Move',iconButton('resetPose','RotateCcw','Исходная поза слоя'))+
      '<label class="block" title="Координаты отсчитываются относительно родительского слоя">Положение, пикс.</label>'+xyFields()+
      prop('Поворот',2,-180,180,'°',1,true)+prop('Масштаб',3,.1,300,'%',100,true,.1)+
      prop('Непрозрачность',4,0,100,'%',100,true)+'</section>'
    if(l.id==='bow')markup+='<section class="section">'+fieldHead('Ленты','Spline')+prop('Взмах',5,-75,75,'°')+'</section>'
    if(canMesh(l)&&tool!=='pin')markup+=meshFields(l)
    if(!assembly)markup+='<section class="section">'+fieldHead('Ключевой кадр','Diamond')+
      '<label class="inlineField">Интерполяция<select id="ease">'+options(easing,'smooth')+'</select></label>'+
      '<label class="check" style="margin-top:14px" title="Применять изменение ко всем позам выбранного слоя в этом клипе"><input type="checkbox" id="allFrames"'+(allFrames?' checked':'')+'>Править весь клип</label></section>'
  }else markup='<section class="section firstSteps">'+fieldHead('Первая анимация','Sparkles')+
    '<ol><li><strong>Загрузите детали</strong><p>Экспортируйте PNG с одного холста. Слои встанут на свои места.</p></li>'+
    '<li><strong>Соберите персонажа</strong><p>Выберите деталь, задайте центр вращения или нарисуйте для неё кость.</p></li>'+
    '<li><strong>Задайте движение</strong><p>Выберите кадр и потяните деталь. Spool запишет позу в ключ.</p></li></ol>'+
    '<button class="secondary" data-do="timeHelp">'+I('CircleHelp')+'Как поставить два ключа</button></section>'
  markup+='<section class="section">'+fieldHead('Клип','Film',iconButton('editClip','Pencil','Название клипа'))+
    '<div class="row">'+inputField('Кадры','frames',c.frames,1,600,'Изменит длительность, сохранив ключи')+
    inputField('Кадров/с','fps',c.fps,1,60)+'</div><p class="help">'+h(c.name)+' · '+(c.frames/c.fps).toFixed(2).replace('.',',')+' с</p></section>'
  panel.innerHTML=markup
  drawThumbs(panel)
  if(l) {
    for(const input of all('.rigProps button,.rigProps input,.rigProps select,[data-prop],[data-cloth],#clothOn,#cycles,#edge,[data-do="blink"],#parent,#rigid,#falloff,#density,#ease,[data-do="pivot"],[data-do="bindBone"],[data-do="resetPose"],[data-do="delPin"],[data-do="fixed"]',panel)){
      input.disabled=!!locked()||(Number(input.dataset.prop)>=5&&!!l.pins?.[pinIndex]?.fixed)
    }
    if($('folder'))$('folder').disabled=!editable(project,l)
    if(l.kind==='folder')panel.querySelector('[data-do=ungroup]').disabled=!!locked()
    if(l.id==='face')btn('nextBlink').disabled=!c.blinks?.length
    if(canMesh(l)){
      highlight(btn('mesh'),drawNet);highlight(panel.querySelector('[data-tool]'),tool==='pin')
      if(btn('fixed'))highlight(btn('fixed'),l.pins[pinIndex].fixed)
    }
  }
  panel.scrollTop=y
}
function syncFields() {
  syncDrivers()
  if(!active()||setupTool())return
  const v=authored(nodes[selected])
  if($('currentLook')){$('currentLook').textContent=nodes[selected].variant||'Нет рисунков';return}
  if($('meshWarning'))$('meshWarning').hidden=!meshAt(nodes[selected]).triangles.some(folded)
  if(selected==='face'&&!markedKeys.length) {
    const on=current().blinks?.includes(frame),b=btn('blink')
    highlight(b,on);b.querySelector('span').textContent=on?'Убрать моргание':'Моргнуть'
    const open=visibleValues(nodes.face)[5]
    $('blinkTip').textContent=open<v[5]?(open?'Моргание · раскрытие '+Math.round(open*100)+' %.':'Моргание · глаза закрыты.')+' Ползунок задаёт позу до моргания.':'Потяните значок закрытого глаза на дорожке «Мимика», чтобы сдвинуть моргание.'
  }
  for(const input of all('[data-prop],[data-cloth]',$('fields'))) {
    const i=+input.dataset.prop
    const first=markedKeys.length?markedKeys[0].k.v[i]:v[i]
    const mixed=markedKeys.some(({k})=>Math.abs(k.v[i]-first)>1e-6)
    const value=input.dataset.cloth?current().cloth[selected][input.dataset.cloth]:first*Number(input.dataset.unit)
    input.classList.toggle('mixed',mixed)
    if(document.activeElement!==input){
      input.value=mixed&&input.type==='number'?'':String(Math.round(value*10)/10)
      if(input.type==='number')input.placeholder=mixed?'—':''
    }
    if(input.type==='range')input.style.setProperty('--pos',clamp((value-input.min)/(input.max-input.min),0,1)*100+'%')
  }
  const keys=current().tracks[selected],k=keyAt(current(),selected,frame)
  const ease=$('ease')
  if(ease&&document.activeElement!==ease)ease.value=(k||keys?.findLast(a=>a.f<frame)||keys?.at(-1))?.ease||'smooth'
  if(markedKeys.length&&document.activeElement!==ease){
    const type=markedKeys[0].k.ease
    ease.value=markedKeys.every(({k})=>k.ease===type)?type:''
  }
  const b=btn('fieldKey')
  if(b){
    b.classList.toggle('filled',!!k);b.disabled=!!locked()
    b.title=k?'Удалить ключ · K':'Поставить ключ · K';b.setAttribute('aria-label',b.title)
  }
}
let sliderGesture=null
const fields=$('fields')
fields.addEventListener('focusin',e=>{
  if(e.target.matches('input,select')&&playing&&!e.target.closest('.clothFields'))pause()
})
fields.addEventListener('input',e=>{
  const input=e.target
  if(input.type!=='range')return
  if(input.dataset.dial)return setDial(input.dataset.dial,input.valueAsNumber,false)
  if(markedKeys.length) {
    const i=+input.dataset.prop,value=input.valueAsNumber/Number(input.dataset.unit)
    sliderGesture??={before:snapshot(),initial:markedKeys.map(({k})=>k.v[i])}
    setMarkedProperty(i,value)
    sliderGesture.changed=sliderGesture.initial.some(old=>old!==value)
    displayFrame(frame);return
  }
  if(input.dataset.cloth){
    sliderGesture??={before:snapshot()}
    const key=input.dataset.cloth
    current().cloth[selected][key]=input.valueAsNumber
    sliderGesture.changed=sliderGesture.before.project.clips[clipIndex].cloth[selected][key]!==input.valueAsNumber
    displayFrame(frame);return
  }
  if(!sliderGesture)sliderGesture=startPose()
  if(!sliderGesture)return
  const v=sliderGesture.initial.slice()
  v[+input.dataset.prop]=Number(input.value)/Number(input.dataset.unit)
  during(sliderGesture,v)
})
fields.addEventListener('change',e=>{
  const el=e.target,l=active(),c=current()
  if(el.dataset.dial){
    if(!inRange(el.valueAsNumber,+el.min,+el.max)){syncDrivers();return toast('Угол должен быть от '+el.min+' до '+el.max+'°.',true)}
    return setDial(el.dataset.dial,el.valueAsNumber,true)
  }
  if(el.type==='range'){
    const g=sliderGesture;sliderGesture=null;endPose(g);return
  }
  if(el.type==='number'&&!inRange(el.valueAsNumber,+el.min,+el.max)) {
    toast('Допустимое значение от '+el.min+' до '+el.max+'.',true);renderFields();syncFields();return
  }
  const val=el.valueAsNumber
  if(markedKeys.length) {
    if(el.id==='ease')edit(()=>setMarkedProperty('ease',el.value))
    else if(el.dataset.prop!==undefined)edit(()=>setMarkedProperty(+el.dataset.prop,val/Number(el.dataset.unit)))
    return
  }
  if(el.closest('.rigProps'))return changeRigField(el,l)
  if(el.dataset.prop!==undefined)movePose(v=>v[+el.dataset.prop]=val/Number(el.dataset.unit))
  else if(el.dataset.cloth)edit(()=>setCloth(c,l.id,{[el.dataset.cloth]:val}),true)
  else if(el.id==='clothOn')edit(()=>setCloth(c,l.id,{enabled:el.checked}),true)
  else if(el.id==='edge')edit(()=>setCloth(c,l.id,{edge:el.value}),true)
  else if(el.id==='cycles')edit(()=>setCloth(c,l.id,{cycles:Math.round(val)}),true)
  else if(el.id==='allFrames')allFrames=el.checked
  else if(el.id==='ease')edit(()=>setKey(c,l.id,frame,authored(nodes[l.id]),el.value))
  else if(el.id==='folder')moveLayer(l,el.value||null)
  else if(el.id==='parent')edit(()=>reparent(project,l,el.value||null,nodes))
  else if(el.id==='rigid')edit(()=>l.rigid=el.value==='rigid')
  else if(el.id==='density')edit(()=>l.density=Math.round(val))
  else if(el.id==='falloff')edit(()=>l.falloff=Math.round(val)/100)
  else if(el.id==='fps')edit(()=>c.fps=Math.round(val))
  else if(el.id==='frames')edit(()=>{
    frame=Math.min(Math.round(val)-1,Math.round(frame*val/c.frames));setDuration(c,Math.round(val))
  })
})
fields.addEventListener('keydown',e=>{
  if(e.target.type==='number'&&e.key==='Enter')e.target.blur()
})
