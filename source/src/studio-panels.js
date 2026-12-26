const workbench=$('workbench')
function showBench(icon,title,subtitle,menu,control,preview,foot){
  pause();hidePanels();hidePopup()
  if(setupTool())setTool('select')
  workbench.innerHTML='<div class="modalHead">'+I(icon)+'<h2 id="benchName">'+h(title)+'</h2><div class="push"></div>'+
    '<button data-close title="Закрыть · Esc" aria-label="Закрыть">'+I('X')+'</button></div><p class="benchIntro">'+h(subtitle)+'</p>'+
    '<div class="benchGrid"><div class="benchList">'+menu+'</div>'+
    '<div class="benchPreview"><div class="stageCard"><canvas id="benchCanvas" width="720" height="720" aria-label="Предпросмотр на текущем кадре"></canvas></div>'+preview+'</div>'+
    '<div class="benchSide">'+control+'</div></div>'+
    '<div role="status" aria-live="polite" id="benchNote"></div>'+
    '<div class="benchFoot"><span class="ellipsis">'+I('Film')+h(current().name)+' · кадр '+(frame+1)+'</span><div class="push"></div>'+
    foot+'<button class="primary" id="benchApply">'+I('DiamondPlus')+'На кадр '+(frame+1)+'</button></div>'
  workbench.querySelector('[data-close]').onclick=()=>workbench.close()
  workbench.showModal()
  workbench.scrollTop=0
}
function benchNote(s='',bad=false){
  $('benchNote').textContent=s
  $('benchNote').classList.toggle('warn',bad)
}
function previewClip(id,v){
  const c=current()
  return {...c,tracks:{...c.tracks,[id]:[{f:0,v}]}}
}
function renderPreview(pr,c,closeup=false){
  const cv=$('benchCanvas'),ctx=cv.getContext('2d'),pose=poseAt(pr,c,frame)
  const [x,y,,s]=closeup?pose.head.world:[pr.width/2,pr.height/2,0,1]
  const k=cv.width/(closeup?Math.max(.01,s*348):Math.max(pr.width,pr.height))
  ctx.resetTransform();ctx.clearRect(0,0,cv.width,cv.height)
  ctx.translate(cv.width/2,cv.height/2);ctx.scale(k,k);ctx.translate(-x,-y)
  renderScene(ctx,pr,c,frame,pose)
  return pose
}
function setRail(slider,value){
  slider.value=value
  slider.style.setProperty('--pos',((slider.value-slider.min)/(slider.max-slider.min||1)*100)+'%')
}
function benchButton(icon,title,id,cls='secondary'){
  return '<button type="button" id="'+id+'" class="'+cls+'">'+I(icon)+h(title)+'</button>'
}
function faceTile(cv,p){
  const ctx=cv.getContext('2d')
  ctx.translate(61,21);ctx.scale(1.18,1.18);Ink.begin(ctx)
  Ink.face([...atRest(),...faceValues(p)])
}
function openLooks(create=false){
  if(!layerById('face'))return faceLibrary(active()?.faceSet?selected:undefined)
  const properties=[['eyes','Открытие глаз',0,100,1,' %'],['gaze','Взгляд',-14,14,.5,''],['smile','Улыбка',0,100,1,' %']]
  const panel=properties.map(([k,label,min,max,step,unit])=>
    '<div class="lookProp"><label for="look_'+k+'">'+label+'</label><output for="look_'+k+'"></output>'+
    '<input type="range" id="look_'+k+'" min="'+min+'" max="'+max+'" step="'+step+'"></div>').join('')
  showBench('Smile','Мимика','Выберите выражение или соберите своё. Сохраните его в библиотеке, чтобы использовать в разных анимациях.',
    '<h3>Выражения</h3><div id="lookList" class="scroller"></div>'+benchButton('Plus','Создать выражение','newLook'),
    '<h3>Настроить выражение</h3><label class="inlineField" for="lookName">Название</label><input maxlength="48" id="lookName" autocomplete="off">'+panel+
    '<div class="lookCommands">'+benchButton('Save','Сохранить','saveLook')+
    iconButton('','Copy','Создать копию','id="copyLook"')+iconButton('','Trash2','Удалить из библиотеки','id="removeLook" class="danger"')+'</div>'+
    '<p class="help" id="lookInfo"></p>',
    '<div class="underPreview"><span>'+I('Eye')+' Предпросмотр без моргания</span><button id="lookReset" title="Вернуть исходные значения">'+I('RotateCcw')+'Сбросить</button></div>',
    benchButton('X','Закрыть','closeLooks',''))
  const face=layerById('face'),v=authored(nodes.face),raw={name:'С кадра '+(frame+1),eyes:v[5],gaze:v[6],smile:v[7]}
  const list=$('lookList'),name=$('lookName')
  let base,draft,source
  function menu(){
    const items=[raw,...looksOf(project)]
    list.innerHTML=items.map((item,i)=>'<button class="lookTile" data-look="'+(i-1)+'" title="'+h(item.name)+'"><canvas width="206" height="106"></canvas>'+
      '<span class="ellipsis">'+h(item.name)+'</span>'+I('Check')+'</button>').join('')
    for(const [i,cv] of all('canvas',list).entries())faceTile(cv,items[i])
    $('newLook').disabled=$('copyLook').disabled=looksOf(project).length>=64
  }
  function update(redraw=true){
    for(const [k,,,max,,unit] of properties){
      const rail=$('look_'+k),a=round(draft[k]*(max===100?100:1))
      setRail(rail,a)
      rail.previousElementSibling.textContent=String(a).replace('.',',')+unit
    }
    const dirty=draft.name!==base.name||!sameFrame(faceValues(draft),faceValues(base))
    $('saveLook').disabled=source>=0&&!dirty
    $('lookReset').disabled=!dirty
    $('removeLook').disabled=source<0
    $('saveLook').innerHTML=I('Save')+(source>=0?'Сохранить':'В библиотеку')
    $('lookInfo').textContent=source>=0?'Сохранение изменит шаблон. Уже поставленные ключи останутся прежними.':'Кнопка «В библиотеку» сохранит новый шаблон без изменения анимации.'
    if(redraw){
      const a=v.slice()
      a.splice(5,3,...faceValues(draft))
      renderPreview(project,{...previewClip('face',a),blinks:[]},true)
    }
    $('benchApply').disabled=!!locked(face)
    if(locked(face))benchNote('Слой мимики скрыт или заблокирован. Верните его для записи ключа.',true)
    else if(current().blinks?.includes(frame))benchNote('В этом кадре глаза прикрывает отдельное моргание. Оно сохранится.')
    else benchNote(dirty?'Пробная поза. Кнопка «На кадр» запишет её только в этот кадр.':'')
  }
  function load(index,values){
    source=index
    base={...(values||looksOf(project)[index]||raw)}
    draft={...base};name.value=base.name
    for(const b of all('[data-look]',list))highlight(b,+b.dataset.look===index)
    list.querySelector('.on')?.scrollIntoView({block:'nearest'})
    update()
  }
  function createFrom(p){
    const names=new Set(looksOf(project).map(v=>v.name.toLowerCase()))
    let i=1
    while(names.has('выражение '+i))i++
    load(-2,{...p,name:'Выражение '+i})
    name.focus();name.select()
  }
  list.onclick=e=>{const b=e.target.closest('[data-look]');if(b)load(+b.dataset.look)}
  $('lookReset').onclick=()=>load(source,base)
  $('copyLook').onclick=()=>createFrom(draft)
  $('newLook').onclick=()=>createFrom(raw)
  name.oninput=()=>{draft.name=name.value.trim();update(false)}
  for(const [key,,,max] of properties)$('look_'+key).oninput=e=>{draft[key]=+e.target.value/(max===100?100:1);update()}
  $('saveLook').onclick=()=>{
    const item={...draft}
    try{
      const temp={...project}
      storeLook(temp,source>=0?base.name:null,item)
      if(!edit(()=>project.expressions=temp.expressions))return
      menu();load(looksOf(project).indexOf(item));benchNote('«'+item.name+'» сохранено в библиотеке проекта. Ключи не изменены.')
    }catch(e){benchNote(e.message,true);name.focus()}
  }
  $('removeLook').onclick=()=>confirmAction('Удалить «'+base.name+'»?','Выражение исчезнет из библиотеки проекта. Ключи во всех клипах сохранятся.','Удалить',()=>{
    if(edit(()=>storeLook(project,base.name,null))){menu();load(-1);benchNote('Выражение удалено из библиотеки.')}
  })
  $('closeLooks').onclick=()=>workbench.close()
  $('benchApply').onclick=()=>{
    workbench.close();startAnimating();chooseLayer('face')
    allFrames=false
    if(edit(()=>placeLook(project,current(),frame,draft)))toast('Мимика · ключ на кадре '+(frame+1))
  }
  menu()
  if(create)createFrom(raw)
  else load(looksOf(project).findIndex(p=>sameFrame(faceValues(p),faceValues(raw))))
}
// Изолируем ручку в предпросмотре. В клипе угол при активной IK по-прежнему задаёт цель.
function driverPreviewRig(b,smart=b.smart){
  const chain=chainFor(b.id)
  return {...project,bones:project.bones.map(l=>{
    let p=l===b?{...b,smart}:l
    if(l===chain)p={...p,ik:{...p.ik,weight:0}}
    return p
  })}
}
function openDrivers(kind,id){
  const variants=kind==='variants',icon=variants?'SquareStack':'ChartSpline'
  const title=variants?'Vitruvian Bones · Витрувианские кости':'Smart Bones · Плавные позы'
  const hint=variants?'Выберите кость и потяните ползунок. Когда угол пройдёт порог, переключится вся ветка с её рисунками.':'Выберите кость и потяните ползунок. Между заданными углами Spool плавно меняет позу и форму сетки.'
  showBench(icon,title,hint,
    '<h3>Управляющие кости</h3><div id="driverShelf" class="scroller"></div>'+benchButton('Plus','Подключить кость','addDriver'),
    '<h3>'+(variants?'Варианты':'Плавные позы')+'</h3><div class="scroller" id="studioRules"></div>'+
    benchButton('Plus',variants?'Добавить вариант':'Добавить позу','addRule')+'<p id="ruleHint" class="help"></p>',
    '<div id="tryPanel"><div class="underPreview"><label for="tryAngle" class="ellipsis"></label><output for="tryAngle"></output></div>'+
    '<div class="trySlide"><span></span><input id="tryAngle" type="range" step=".1" aria-label="Попробовать угол кости"><span></span></div>'+
    '<div class="underPreview"><span id="tryStatus" class="ellipsis"></span>'+benchButton('Play','Показать','playAngle','')+'</div></div>',
    benchButton('SlidersHorizontal','К дорожке','goControl'))
  const list=$('driverShelf'),rules=$('studioRules'),slider=$('tryAngle')
  let b,run,lo,hi
  const items=()=>b.smart[kind]||[]
  const configured=a=>a.smart[kind]?.length>0
  function stop(){
    cancelAnimationFrame(run);run=0
    if($('playAngle'))$('playAngle').innerHTML=I('Play')+'Показать'
  }
  workbench.addEventListener('close',stop,{once:true})
  function sampleAngle(a){
    setRail(slider,a)
    a=+slider.value
    const v=authored(nodes[b.id]).slice()
    v[2]=a
    const pose=renderPreview(driverPreviewRig(b),previewClip(b.id,v))
    const val=pose[b.id].angle
    $('tryPanel').querySelector('output').textContent=round(val)+'°'
    const picked=variants?activeVariant(items(),val):items().find(row=>Math.abs(row.angle-val)<.05)
    for(const row of all('[data-point]',rules))highlight(row,items()[row.dataset.point]===picked)
    $('tryStatus').textContent=variants?picked?.name||'Без варианта':picked?'Поза '+picked.angle+'°':items().length>1&&val>items()[0].angle&&val<items().at(-1).angle?'Между позами':'Предпросмотр'
  }
  function paint(){
    stop()
    const listAll=drivers().filter(l=>variants||!l.faceSet),own=listAll.filter(configured)
    if(variants)own.sort((a,b)=>Number(!!a.faceSet)-Number(!!b.faceSet)||Number(!!a.smart.poses?.length)-Number(!!b.smart.poses?.length))
    b=listAll.find(l=>l.id===id)||own[0]||listAll[0]
    id=b?.id
    const row=l=>'<button class="driverTile" data-driver="'+l.id+'">'+I(configured(l)?icon:'Bone')+'<span class="ellipsis">'+h(l.name)+'</span>'+I('ChevronRight')+'</button>'
    const other=listAll.filter(l=>!configured(l))
    list.innerHTML=own.map(row).join('')+(other.length?'<p class="help">Можно настроить</p>'+other.map(row).join(''):'')
    for(const el of all('button',list))highlight(el,el.dataset.driver===id)
    list.querySelector('.on')?.scrollIntoView({block:'nearest'})
    $('benchApply').disabled=$('goControl').disabled=$('addRule').disabled=!b
    $('tryPanel').hidden=!b
    benchNote()
    if(!b){
      renderPreview(project,current())
      list.innerHTML='<p class="help">Нажмите «Подключить кость». Можно выбрать кость персонажа или создать отдельный регулятор.</p>'
      rules.innerHTML=''
      $('ruleHint').textContent=variants?'Создайте два варианта. Например, при 0° показывайте кулак, а при 30° — ладонь. Отметьте рисунок или целую ветку для каждого угла.':'У кости будет начальная поза. Добавьте вторую на другом угле и сдвиньте деталь. Между углами она будет двигаться плавно.'
      if(!project.layers.length)benchNote('В проекте пока нет рисунков. Их можно загрузить на холст.')
      return
    }
    const linked=!!chainFor(id)?.ik.weight
    $('benchApply').disabled=linked||!!locked(b)
    if(locked(b))benchNote('Эта кость заблокирована. Доступен только просмотр.',true)
    else if(linked)benchNote('Угол здесь можно примерить. Для записи позы двигайте цель IK на холсте.')
    else benchNote('Ползунок работает в предпросмотре. «На кадр» запишет угол кости в клип.')
    ;[lo,hi]=b.limits||[-180,180]
    slider.min=lo;slider.max=hi
    slider.disabled=$('playAngle').disabled=lo===hi
    slider.previousElementSibling.textContent=lo+'°'
    slider.nextElementSibling.textContent=hi+'°'
    $('tryPanel').querySelector('label').textContent=b.name
    const values=items()
    $('addRule').disabled=!!locked(b)||values.length>=64
    rules.innerHTML=values.map((p,i)=>{
      const targets=variants?p.members:Object.keys(p.changes)
      const names=targets.map(k=>layerById(k).name).join(', ')
      const title=variants?p.name:targets.length?'Изменено слоёв · '+targets.length:'Исходная поза'
      const sample=variants&&targets.length?layerThumb(layerById(targets[0])):''
      return '<div class="studioRule" data-i-rule="'+i+'"><button data-point="'+i+'" title="'+h(names||title)+'">'+
        '<b>'+p.angle+'°</b>'+sample+'<span class="ellipsis">'+h(title)+'</span></button>'+
        iconButton('','Pencil','Изменить · '+p.angle+'°','data-amend'+(locked(b)?' disabled':''))+
        iconButton('','Trash2','Удалить · '+p.angle+'°','data-remove'+(locked(b)?' disabled':''))+
        (names?'<small class="ellipsis" title="'+h(names)+'">'+h(names)+'</small>':'')+'</div>'
    }).join('')||'<p class="help">Пока нет '+(variants?'вариантов.':'поз.')+'</p>'
    drawThumbs(rules)
    const help=variants?(values.length<=1?'Добавьте '+(values.length?'второй вариант, например при 30°.':'первый вариант при 0°.')+' Укажите, какие рисунки должны быть видны.':'Нажмите вариант, чтобы примерить его. При смене угла меняется вся ветка.'):
      values.length===1?'Добавьте вторую позу. Задайте другой угол и переместите деталь прямо на рисунке.':'Выберите угол и сдвиньте слой или точку сетки. У остальных углов свои поправки.'
    $('ruleHint').textContent=help+(values.length?' Карандаш открывает настройку для всех клипов.':'')
    sampleAngle(nodes[id].angle??nodes[id].v[2])
  }
  function editPoint(i,remove){
    if(!b||locked(b))return
    stop()
    const prev=items(),entry=prev[i]
    openRule(b,kind,i,remove,+slider.value)
    dialog.addEventListener('close',()=>{
      paint()
      const fresh=items().find(t=>!prev.includes(t))
      if(fresh||entry&&!remove)sampleAngle((fresh||entry).angle)
    },{once:true})
  }
  slider.oninput=()=>{stop();sampleAngle(slider.value)}
  $('playAngle').onclick=()=>{
    if(run)return stop()
    const origin=performance.now()
    $('playAngle').innerHTML=I('Pause')+'Пауза'
    function tick(t){
      const u=clamp((t-origin)/2000,0,1)
      sampleAngle(lo+(hi-lo)*(.5-.5*Math.cos(Math.PI*u)))
      if(u===1)stop();else run=requestAnimationFrame(tick)
    }
    run=requestAnimationFrame(tick)
  }
  $('addDriver').onclick=()=>{
    stop();driverDialog(created=>id=created.id)
    dialog.addEventListener('close',paint,{once:true})
  }
  list.onclick=e=>{const el=e.target.closest('[data-driver]');if(el){id=el.dataset.driver;paint()}}
  rules.onclick=e=>{
    const el=e.target.closest('button'),row=el?.closest('[data-i-rule]')
    if(!row||el.disabled)return
    const index=+row.dataset.iRule
    if(el.hasAttribute('data-point')){stop();sampleAngle(items()[index].angle)}
    else editPoint(index,el.hasAttribute('data-remove'))
  }
  $('addRule').onclick=()=>editPoint(undefined,false)
  $('goControl').onclick=()=>{workbench.close();startAnimating();showDriver(b)}
  $('benchApply').onclick=()=>{
    const a=+slider.value
    workbench.close();showDriver(b)
    setDial(id,a,true)
    toast(b.name+' · '+a+'° · кадр '+(frame+1))
  }
  paint()
}
const faceSets=()=>project.bones.filter(b=>b.faceSet)
function faceSetDialog(existing,done){
  const used=new Set(drivers().flatMap(b=>b.smart.variants?.flatMap(q=>variantMembers(project,q.members))||[]))
  const layers=project.layers.filter(l=>l.kind==='image'&&!used.has(l.id)&&!locked(l))
  const choices={'':'Сохранить текущие связи'}
  for(const l of controls(project))if(!l.faceSet&&['image','bone'].includes(l.kind)&&!locked(l))choices[l.id]=(l.kind==='bone'?'Кость · ':'')+l.name
  const names=faceSets().map(b=>b.name)
  const nextName=['Глаза','Рот','Лицо'].find(name=>!names.includes(name))||'Мимика '+(names.length+1)
  const currentParent=existing&&layerById(existing.smart.variants?.[0]?.members[0])?.parent
  let pending,busy=false,id,first,submitted=false
  const chosen=new Set()
  function members(){
    const list=[...layers,...pending?.add||[]]
    if(!chosen.has(first))first=chosen.values().next().value
    const pane=$('lookParts'),scroll=pane.scrollTop
    pane.innerHTML=list.map(l=>'<div class="partChoice"><label class="check"><input type="checkbox" value="'+l.id+'"'+(chosen.has(l.id)?' checked':'')+'>'+
      layerThumb(l)+'<span class="ellipsis" title="'+h(l.name)+'">'+h(l.name)+'</span></label>'+
      (existing||!chosen.has(l.id)?'':'<button type="button" class="'+(l.id===first?'on':'')+'" data-first="'+l.id+'" aria-pressed="'+(l.id===first)+'">Сначала</button>')+'</div>').join('')||
      '<p class="help">Загрузите отдельные варианты одной детали. Сохраните одинаковые размеры холста, чтобы рисунки совпали.</p>'
    for(const cv of all('[data-thumb]',pane))thumbnail(cv,list.find(l=>l.id===cv.dataset.thumb))
    pane.scrollTop=scroll
    $('partsCount').textContent=chosen.size
    $('partsParent').disabled=list.some(l=>chosen.has(l.id)&&l.skin)
    for(const opt of $('partsParent').options)opt.disabled=chosen.has(opt.value)
    if(chosen.has($('partsParent').value))$('partsParent').value=''
  }
  modal({title:existing?'Добавить выражения · '+existing.name:'Новая дорожка мимики',icon:'Smile',kind:'faceSetup',ok:existing?'Добавить':'Создать дорожку',content:
    '<p>Выберите слои, которые сменяют друг друга. Для глаз подойдут два рисунка — с открытыми и закрытыми глазами. Рот можно вынести на другую дорожку.</p>'+
    (existing?'':nameField(nextName,'Название дорожки'))+
    '<div class="row partTitle"><h3>Варианты</h3><span class="counter" id="partsCount"></span><div class="push"></div>'+
    benchButton('ImagePlus','Добавить PNG','loadParts')+'<input id="partsInput" type="file" hidden multiple accept="image/png,image/webp,image/jpeg"></div>'+
    '<div id="lookParts" class="scroller"></div>'+
    '<label class="inlineField">Двигать вместе с<select id="partsParent">'+options(choices,currentParent||'')+'</select></label>'+
    '<p class="help">Выберите голову или её кость, чтобы все рисунки следовали за ней.'+(existing?'':' Кнопкой «Сначала» отметьте первый видимый рисунок.')+'</p>',
    init:()=>{
      const pane=$('lookParts'),input=$('partsInput')
      members()
      pane.onchange=e=>{
        const el=e.target
        if(el.checked)chosen.add(el.value);else chosen.delete(el.value)
        members()
        pane.querySelector('[value="'+el.value+'"]')?.focus({preventScroll:true})
      }
      pane.onclick=e=>{
        const b=e.target.closest('[data-first]')
        if(b){first=b.dataset.first;members()}
      }
      $('loadParts').onclick=()=>input.click()
      input.onchange=async()=>{
        if(!input.files.length||busy)return
        busy=$('ok').disabled=$('loadParts').disabled=true
        $('dialogError').textContent=''
        try{
          const result=await prepareParts(input.files,null)
          if(!input.isConnected){for(const l of result.add)releaseImage(l.src);return}
          for(const l of pending?.add||[]){chosen.delete(l.id);releaseImage(l.src,result.add)}
          pending=result;for(const l of result.add)chosen.add(l.id)
          members()
          pane.scrollTop=pane.scrollHeight
          $('loadParts').innerHTML=I('ImagePlus')+'Заменить файлы'
        }catch(e){if(input.isConnected)$('dialogError').textContent=e.message}
        finally{
          if(input.isConnected)busy=$('ok').disabled=$('loadParts').disabled=false
          input.value=''
        }
      }
    },
    submit:()=>{
      if(busy)return false
      const name=existing?existing.name:textValue()
      if(!existing&&names.some(n=>n.toLowerCase()===name.toLowerCase()))throw Error('Такая дорожка уже есть. Выберите другое имя.')
      if(!chosen.size)throw Error('Отметьте хотя бы один рисунок.')
      const parent=$('partsParent').disabled?null:$('partsParent').value||null
      const ids=[first,...[...chosen].filter(v=>v!==first)]
      const tmp={...project,layers:structuredClone(project.layers),bones:structuredClone(project.bones),clips:structuredClone(project.clips)}
      if(pending){
        if(pending.fit){tmp.width=pending.pw;tmp.height=pending.ph}
        tmp.layers.push(...structuredClone(pending.add.filter(l=>chosen.has(l.id))))
      }
      id=existing?.id||unusedId('look',controls(tmp))
      if(existing)addLooks(tmp,byID(tmp,id),ids,parent)
      else addFaceSet(tmp,id,name,ids,parent)
      validateProject(tmp)
      return submitted=edit(()=>{
        forgetKeys()
        project=tmp
        if(pending?.fit)autoCanvas=false
        selected=id;tool='select';pinIndex=-1;rigFolded.clear();showBones=false;clearSearch()
      })
    },cleanup:()=>{
      for(const l of pending?.add||[])releaseImage(l.src)
      if(submitted&&id&&layerById(id)?.faceSet){
        ensureVisible('tracks');ensureVisible('layers')
        if(done)done(id);else faceLibrary(id)
      }
    }})
}
function faceLibrary(id){
  if(!faceSets().length)return faceSetDialog()
  showBench('Smile','Мимика','Выберите дорожку и примерьте рисунок. Глаза, рот и другие детали можно менять независимо.',
    '<h3>Дорожки мимики</h3><div class="scroller" id="setList"></div>'+benchButton('Plus','Новая дорожка','anotherSet'),
    '<h3>Выражения</h3><div id="setChoices" class="scroller"></div>'+
    benchButton('Plus','Добавить выражение','addLookParts')+
    '<p class="help">Карандаш меняет название и состав выражения во всех клипах. Для короткого моргания выберите закрытые глаза и нажмите «На 2 кадра».</p>',
    '<div class="underPreview"><span>'+I('Eye')+' Предпросмотр</span><button id="restoreChoice">'+I('RotateCcw')+'Сбросить</button></div>',
    benchButton('Timer','На 2 кадра','flashLook'))
  let b,choice
  const shelf=$('setList'),parts=$('setChoices')
  const render=i=>{
    choice=b.smart.variants[i]
    const v=authored(nodes[b.id]).slice()
    if(choice)v[2]=choice.angle
    const pose=renderPreview(project,previewClip(b.id,v))
    for(const el of all('[data-choice]',parts))highlight(el,+el.dataset.choice===i)
    const hidden=choice&&!variantMembers(project,choice.members).some(q=>drawable(pose[q].layer)&&pose[q].world[4])
    $('benchApply').disabled=$('flashLook').disabled=!choice||!!locked(b)
    const atEnd=frame+2>=current().frames
    $('flashLook').disabled||=atEnd
    if(locked(b))benchNote('Дорожка заблокирована. Разблокируйте кость для изменения.',true)
    else if(hidden)benchNote('Ни один рисунок этого варианта не виден. Проверьте состав, видимость и родительскую группу.',true)
    else if(atEnd&&choice)benchNote('Для возврата через два кадра нужно больше места. Выберите более ранний кадр или нажмите «На кадр».')
    else benchNote(choice?'«'+choice.name+'» останется на экране до следующего ключа.':'Добавьте рисунок для этой дорожки.')
  }
  function select(id){
    b=faceSets().find(l=>l.id===id)||faceSets()[0]
    const list=b.smart.variants
    shelf.innerHTML=faceSets().map(l=>'<button class="driverTile" data-set="'+l.id+'">'+I('Smile')+'<span class="ellipsis">'+h(l.name)+'</span>'+I('ChevronRight')+'</button>').join('')
    for(const el of all('button',shelf))highlight(el,el.dataset.set===b.id)
    parts.innerHTML=list.map((v,i)=>{
      const root=layerById(v.members[0])
      return '<div class="setChoice"><button data-choice="'+i+'">'+(root?layerThumb(root):I('Layers'))+'<span class="ellipsis">'+h(v.name)+'</span>'+I('Check')+'</button>'+
        iconButton('','Pencil','Изменить «'+v.name+'»','data-edit-look="'+i+'"'+(locked(b)?' disabled':''))+'</div>'
    }).join('')
    drawThumbs(parts)
    $('addLookParts').disabled=!!locked(b)
    render(list.indexOf(activeVariant(list,authored(nodes[b.id])[2])))
  }
  function apply(span){
    const c=current()
    try{
      const tmp={...c,tracks:{...c.tracks,[b.id]:structuredClone(c.tracks[b.id]||[])}}
      placeVariant(project,tmp,b,choice.name,frame,span)
      workbench.close();startAnimating();showDriver(b)
      if(edit(()=>c.tracks=tmp.tracks))toast(b.name+' · '+choice.name+' · кадр '+(frame+1))
    }catch(e){benchNote(e.message,true)}
  }
  parts.onclick=e=>{
    const el=e.target.closest('button')
    if(!el)return
    if(el.dataset.choice!==undefined)return render(+el.dataset.choice)
    openRule(b,'variants',el.dataset.editLook,false,undefined,true)
    dialog.addEventListener('close',()=>select(b.id),{once:true})
  }
  $('restoreChoice').onclick=()=>select(b.id)
  shelf.onclick=e=>{const el=e.target.closest('[data-set]');if(el)select(el.dataset.set)}
  $('anotherSet').onclick=()=>faceSetDialog(null,select)
  $('addLookParts').onclick=()=>faceSetDialog(b,select)
  $('flashLook').onclick=()=>apply(2)
  $('benchApply').onclick=()=>apply()
  select(id)
}
