const dialog=$('dialog')
function modal({title,icon,content,ok='Готово',cancel='Отмена',kind='',danger=false,submit,init,cleanup}){
  pause();hidePanels();hidePopup()
  if(dialog.open)return
  dialog.className=kind
  dialog.innerHTML='<form><div class="modalHead">'+I(icon)+'<h2 id="dialogTitle">'+h(title)+'</h2><div class="push"></div>'+
    '<button type="button" id="closeDialog" aria-label="Закрыть">'+I('X')+'</button></div>'+content+
    '<div role="alert" class="error" id="dialogError"></div>'+
    '<div class="footer">'+(cancel?'<button type="button" id="cancelDialog">'+h(cancel)+'</button>':'')+
    '<button type="submit" id="ok" class="primary'+(danger?' danger':'')+'">'+h(ok)+'</button></div></form>'
  const form=dialog.querySelector('form')
  let busy=false,aborted=false
  function cancelModal(e){
    if(busy){e.preventDefault();aborted=true;$('ok').textContent='Отмена…'}
    else dialog.close()
  }
  dialog.oncancel=cancelModal
  dialog.onclose=()=>{cleanup?.();dialog.replaceChildren();dialog.onclose=null}
  $('closeDialog').onclick=cancelModal
  if(cancel)$('cancelDialog').onclick=cancelModal
  form.onsubmit=async e=>{
    e.preventDefault()
    if(busy)return
    busy=true;aborted=false;$('ok').disabled=true;$('dialogError').textContent=''
    try {
      const result=await submit?.(()=>aborted)
      if(result!==false)dialog.close()
    }catch(error){
      if(aborted){dialog.close();toast('Экспорт отменён')}
      else $('dialogError').textContent=error.message||String(error)
    }finally{
      busy=false
      if($('ok')){$('ok').disabled=false;$('ok').textContent=ok}
    }
  }
  dialog.showModal();init?.()
  if($('entry')){$('entry').focus();$('entry').select()}
}
function nameField(value,label='Название'){
  return '<label class="inlineField">'+label+'<input id="entry" type="text" maxlength="64" required value="'+h(value)+'"></label>'
}
function textValue(){
  const s=$('entry').value.trim()
  if(!s)throw Error('Введите название.')
  return s
}
function rename(obj,title) {
  if(!obj)return
  modal({title,icon:'Pencil',content:nameField(obj.name),submit:()=>{
    const name=textValue()
    if(name!==obj.name)edit(()=>obj.name=name)
  }})
}
function confirmAction(title,body,ok,action){
  modal({title,icon:'Info',content:'<p>'+h(body)+'</p>',danger:true,ok,submit:action})
}
function replaceProject(pr,dirty=false) {
  const replace=()=>{startProject(pr,dirty);if(pr.layers.some(l=>l.id==='head')&&!dirty&&!reduced)play()}
  if(revision!==savedRev)confirmAction('Открыть другой проект?','Есть несохранённые изменения. При замене проекта они останутся только в локальном черновике, если браузер разрешил его запись.','Заменить',replace)
  else replace()
}
function newDialog() {
  modal({title:'Новый проект',icon:'FilePlus2',ok:'Создать',content:
    '<div class="row">'+nameField('Новый проект')+'</div><div class="row">'+inputField('Ширина, пикс.','newW',512,16,4096)+inputField('Высота, пикс.','newH',512,16,4096)+'</div>'+
    '<p class="help">Начните с пустого холста и перетащите на него PNG, JPEG или WebP.</p>'+
    (revision!==savedRev?'<p>Текущие несохранённые изменения будут потеряны.</p>':''),
    submit:()=>startProject(emptyProject(textValue(),+$('newW').value,+$('newH').value))})
}
function clipDialog() {
  if(project.clips.length>=48)return toast('В одном проекте можно создать до 48 клипов.')
  const l=active(),robot=!!layerById('root'),image=l?.kind==='image'
  const types={base:'Исходная поза без ключей',pose:'Текущая поза',copy:'Копия клипа'}
  if(robot||image)for(const [id,m] of Object.entries(motions))types[id]=m.name+(image?' · сетка':' · Клёпа')
  modal({title:'Добавить анимацию',icon:'Film',ok:'Добавить',
    content:'<div class="row">'+nameField('Анимация '+(project.clips.length+1))+'</div>'+
      '<div class="row"><label class="inlineField">Начать с<select id="clipType">'+options(types,assembly?'base':'pose')+'</select></label></div>'+
      '<p class="help" id="clipHelp"></p>',
    init:()=>{
      const sel=$('clipType')
      const explain=()=>{
        const t=sel.value
        $('clipHelp').textContent=t==='copy'?'Все ключи и параметры исходного клипа будут скопированы.':
          t==='base'?'Новая анимация с собранным персонажем. Пустые дорожки готовы к записи движения.':
          t==='pose'?'Начальная поза всех слоёв будет взята из текущего кадра.':
          image?'Заготовка для слоя «'+l.name+'». При отсутствии точек редактор расставит семь опор для двуногого персонажа. Подстройте их под рисунок.':'Движение Клёпы с исходными ключевыми позами.'
      }
      sel.onchange=()=>{
        $('entry').value=motions[sel.value]?.name||(sel.value==='copy'?current().name.slice(0,53)+' — копия':'Анимация '+(project.clips.length+1));explain()
      }
      explain()
    },
    submit:()=>{
      const type=$('clipType').value,name=textValue()
      if(image&&motions[type]&&locked(l))throw Error('Сначала покажите и разблокируйте слой.')
      const done=edit(()=>{
        const clip=type==='base'?{tracks:{},frames:current().frames,fps:current().fps}:type==='copy'?structuredClone(current()):type==='pose'?poseClip(project,current(),frame,name):
          image?autoMotion(project,l,type,current(),frame):makeClip(type,project.layers)
        clip.id=unusedId('clip',project.clips);clip.name=name
        project.clips.push(clip)
        assembly=false;clipIndex=project.clips.length-1;frame=0;timeZoom=1
        if(image&&motions[type]){tool='pin';drawNet=true}
      })
      if(!done)throw Error('Не удалось создать анимацию. Проверьте слои.')
      ensureVisible('clips')
      if(motions[type]&&!reduced)play()
    }})
}
function saveProject() {
  validateProject(project)
  const blob=new Blob([JSON.stringify(project)],{type:'application/json'})
  if(blob.size>MAX_BYTES)throw Error('Проект больше 64 МБ. Уменьшите исходные изображения.')
  download(blob,filename(project.name)+'.spool')
  savedRev=revision;updateHeader();toast('Файл проекта передан браузеру')
}
async function loadProject(file) {
  if(!file)return
  if(file.size>MAX_BYTES)throw Error('Максимальный размер проекта — 64 МБ.')
  let data
  try {data=JSON.parse(await file.text())}catch{throw Error('Не удалось прочитать проект. Выберите файл .spool.')}
  await prepareProject(data)
  replaceProject(data)
}
function releaseImage(src,keep=[]){
  if(!keep.some(l=>l.src===src)&&!project.layers.some(l=>l.src===src)&&
    !undoStack.concat(redoStack).some(s=>s.project.layers.some(l=>l.src===src)))bitmaps.delete(src)
}
async function prepareParts(input,target=active()){
  const files=Array.from(input)
  if(!files.length)return
  pause()
  const base=project
  const folder=target?.kind==='folder'?target:null
  if(folder&&locked(folder))throw Error('Сначала покажите и разблокируйте группу.')
  if(project.layers.length+files.length>80)throw Error('В проекте может быть до 80 слоёв.')
  let bytes=project.layers.reduce((n,l)=>n+(l.src?.length||0),0)
  let px=project.layers.reduce((n,l)=>n+(l.kind==='image'?l.width*l.height:0),0)
  const add=[],origins=[]
  const fit=autoCanvas&&!project.layers.length&&!project.bones.length
  const align=fit||!layerById('root')
  let pw=fit?16:project.width,ph=fit?16:project.height
  for(const file of files){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Поддерживаются файлы PNG, JPEG и WebP.')
    if((bytes+=file.size*1.34)>55000000)throw Error('Слишком много данных. Уменьшите размер исходных файлов.')
    const raw=await readURL(file)
    const img=await prepareAsset(raw)
    const w=img.naturalWidth,h=img.naturalHeight
    if(fit){pw=Math.min(4096,Math.max(pw,w));ph=Math.min(4096,Math.max(ph,h))}
    const {src,width,height,x,y}=await layerPixels(raw,img,align&&(fit||w===pw&&h===ph),file.size)
    if(raw!==src)releaseImage(raw,add)
    if((px+=width*height)>MAX_PIXELS)throw Error('Все изображения вместе должны занимать не более 24 Мп после подрезки.')
    const name=file.name.replace(/\.[^.]+$/,'').trim().slice(0,60)||'Рисунок'
    add.push(newImage(unusedId('image',controls(project).concat(add)),name,src,width,height,pw,ph))
    origins.push({w,h,x,y})
  }
  if(align&&(fit||origins.every(o=>o.w<=pw&&o.h<=ph))){
    const fitScale=Math.min(1,pw/Math.max(...origins.map(o=>o.w)),ph/Math.max(...origins.map(o=>o.h)))
    add.forEach((l,i)=>{
      const {x,y}=origins[i]
      l.base=atRest(pw/2+x*fitScale,ph/2+y*fitScale,0,fitScale)
    })
  }
  if(project!==base||folder&&(!project.layers.includes(folder)||locked(folder)))throw Error('Проект изменился во время импорта. Повторите загрузку.')
  if(add.concat(project.layers).reduce((n,l)=>n+(l.src?.length||0),0)>55000000)throw Error('Изображения превысили 55 МБ в проекте.')
  return {add,fit,pw,ph,folder}
}
function placeParts({add,pw,ph,folder,fit}){
  if(fit){project.width=pw;project.height=ph;autoCanvas=false;assembly=true}
  if(folder)for(const l of add)l.folder=folder.id
  project.layers.push(...add)
}
async function importImages(input,target=active()){
  const files=Array.from(input)
  if(!files.length)return
  if(files.length===1&&/\.(spool|json)$/i.test(files[0].name))return loadProject(files[0])
  const result=await prepareParts(files,target)
  const {add,fit}=result
  const ok=edit(()=>{
    placeParts(result)
    rigView=false;forgetKeys();clearSearch()
    selected=add.at(-1).id;pinIndex=-1;tool='select'
    revealLayer(active())
  })
  if(!ok)return
  $('fields').scrollTop=0;ensureVisible('layers');ensureVisible('tracks')
  if(fit)fitView()
  toast(add.length>1?'Слоёв добавлено · '+add.length+'. Перетаскивайте их в списке, чтобы изменить порядок.':'Слой добавлен. Передвиньте деталь на холсте.')
  return add
}
function snapshotDialog(){
  const w=project.width,h=project.height
  modal({title:'Кадр как рисунок',icon:'Image',ok:'Создать слой',
    content:'<p>Текущий кадр станет отдельным слоем PNG. Остальные слои скроются. К рисунку можно добавить точки и настроить деформацию.</p>',
    submit:async ()=>{
      const src=await readURL(await png(frameCanvas(project,current(),frame)))
      await prepareAsset(src)
      const l=newImage(unusedId('image',controls(project)),'Кадр '+(frame+1),src,w,h,w,h)
      l.base[3]=1
      edit(()=>{
        for(const item of project.layers)item.hidden=true
        project.layers.push(l);selected=l.id;tool='pin';drawNet=true;pinIndex=-1
      })
      $('fields').scrollTop=0;ensureVisible('layers');ensureVisible('tracks')
    }})
}
function exportDialog(){
  if(!project.layers.some(drawable)&&!project.bones.length)return toast('Добавьте изображение или кость.')
  const formats={godot:'Godot 4 · скелет и IK · ZIP',blender:'Blender · арматура и Actions · ZIP',atlas:'PNG-атлас + JSON · ZIP',layers:'Атласы по слоям + JSON · ZIP',sequence:'Кадры PNG · ZIP',gif:'GIF-анимация',frame:'Текущий кадр · PNG'}
  const c=current(),start=performance.now()
  let raf,busy=false
  function settings(clip) {
    const factor=+$('exScale').value
    const type=$('exType').value
    const w=Math.max(1,Math.round(project.width*factor)),h=Math.max(1,Math.round(project.height*factor))
    const auto=clip!==c&&$('exCols').value===$('exCols').defaultValue
    const cols=clamp(auto?Math.ceil(Math.sqrt(clip.frames*project.height/project.width)):Math.round(+$('exCols').value),1,clip.frames)
    const gap=Math.round(+$('exGap').value),bg=layerExport(type)?null:$('exBg').value||null
    return {type,w,h,cols,gap,bg,frame,scale:factor,name:filename(clip.id)}
  }
  function summary(){
    const cfg=settings(c),{type,w,h,cols,gap,bg}=cfg
    const rigOut=isRigFormat(type),split=type==='layers',atlas=type==='atlas'||split
    $('exUnits').textContent=rigOut?'Разрешение текстур':'Масштаб'
    $('exBg').parentElement.hidden=rigOut
    $('exBg').disabled=split||rigOut
    if(split||rigOut)$('exBg').value=''
    $('gridOpts').hidden=!atlas
    $('exCols').disabled=$('exGap').disabled=!atlas
    $('whichClips').hidden=type==='frame'
    const info=atlasInfo(project,c,w,h,cols,gap,c.id+'.png')
    const dims=w+' × '+h
    $('exportInfo').textContent=rigOut?'Кости · '+nativeBones(project).length+'   /   Цели IK · '+project.bones.filter(l=>l.ik).length+'\nОдин набор рисунков на все движения':split?'Холст '+dims+' · '+c.frames+' кадр.\nОтдельная сетка '+cols+' × '+info.rows+' для каждой детали':atlas?'Кадр '+dims+' · '+cols+' × '+info.rows+'\nАтлас '+info.width+' × '+info.height+' пикс.':
      dims+' пикс.'+(type==='frame'?' · кадр '+(frame+1):' · '+c.frames+' кадров · '+c.fps+' кадр/с')
    $('exHint').textContent=type==='blender'?'Распакуйте ZIP. В Blender 5 откройте Blender/import_spool.py в рабочем пространстве Scripting и нажмите Run Script. Создастся новая сцена с арматурой, текстурами и клипами.':type==='godot'?'Skeleton2D, кости, веса сеток и ключи. Движение рассчитывается в игре. Откройте project.godot или скопируйте папку spool в свой проект.':
      split?'Прозрачный PNG для каждой видимой детали. В layers.json сохранятся группы, порядок и смещения. Движение уже учтено в кадрах.':type==='gif'?'У GIF один уровень прозрачности. Для мягких границ используйте PNG.':
      atlas?'В архиве будут PNG и JSON с координатами, частотой и точкой опоры.':
      type==='sequence'?'Кадры пронумерованы с нуля. Каждый клип помещается в свою папку.':'Сохранится один кадр без элементов редактора.'
    $('exPreview').style.backgroundColor=bg||'transparent'
    preview(true)
  }
  let last=-1
  function preview(force=false){
    const canvas=$('exPreview')
    if(!canvas||busy)return
    const f=($('exType').value==='frame'||reduced)?frame:Math.floor((performance.now()-start)*c.fps/1000)%c.frames
    if(last!==f||force){
      const m=Math.min(1,510/Math.max(project.width,project.height))
      canvas.width=Math.max(1,Math.round(project.width*m));canvas.height=Math.max(1,Math.round(project.height*m))
      const cx=canvas.getContext('2d')
      cx.scale(canvas.width/project.width,canvas.height/project.height)
      renderScene(cx,project,c,f)
      last=f
    }
  }
  modal({title:'Экспорт',icon:'Download',ok:'Скачать',kind:'export',
    content:'<div class="modalLayout"><div><div class="previewBox"><canvas id="exPreview"></canvas></div><p id="exportInfo" style="white-space:pre-line"></p></div>'+
      '<div><div class="row"><label class="inlineField">Формат<select id="exType">'+options(formats,'godot')+'</select></label></div>'+
      '<div class="row" id="whichClips"><label class="inlineField">Анимации<select id="exScope">'+options({one:c.name,all:'Все клипы ('+project.clips.length+')'},'all')+'</select></label></div>'+
      '<div class="row"><label class="inlineField"><span id="exUnits">Масштаб</span><select id="exScale">'+options({'0.25':'25 %','0.5':'50 %','1':'100 %','2':'200 %'},'1')+'</select></label>'+
      '<label class="inlineField">Фон<select id="exBg">'+options({'':'Прозрачный','#f2efe7':'Бумага','#ffffff':'Белый','#282937':'Тёмный'},'')+'</select></label></div>'+
      '<div class="row" id="gridOpts">'+inputField('Столбцы','exCols',Math.ceil(Math.sqrt(c.frames*project.height/project.width)),1,600)+
      inputField('Отступ, пикс.','exGap',0,0,32,'Отступ с каждой стороны кадра')+'</div>'+
      '<p class="help" id="exHint"></p></div></div><progress id="progress" value="0" max="1" hidden></progress>',
    init:()=>{
      for(const el of all('input,select',dialog))el.oninput=summary
      $('exType').oninput=()=>{
        $('exScope').value=isRigFormat($('exType').value)?'all':'one'
        summary()
      }
      summary()
      const tick=()=>{preview();raf=requestAnimationFrame(tick)}
      if(!reduced)raf=requestAnimationFrame(tick)
    },
    cleanup:()=>cancelAnimationFrame(raf),
    submit:async cancelled=>{
      const cfg=settings(c),{type,w,h}=cfg
      const list=type==='frame'||$('exScope').value==='one'?[c]:project.clips
      const rigOut=isRigFormat(type),count=project.layers.filter(drawable).length
      if(!rigOut&&!count)throw Error('Для экспорта изображения нужен рисунок.')
      const factor=type==='layers'?2*count:1
      const frames=list.reduce((n,c)=>n+c.frames,0)
      const total=rigOut?Math.max(1,count+(type==='blender'?frames:0)):type==='frame'?1:frames*factor
      if(!rigOut&&(w*h>24500000||w*h*total>(type==='layers'?1100000000:370000000)))throw Error('Слишком большой объём экспорта. Уменьшите масштаб или выберите один клип.')
      if(type==='gif'&&(w*h>3000000||w*h*total>100000000))throw Error('Для GIF выберите масштаб поменьше или один клип.')
      const files=[]
      let done=0,lastUpdate=-1
      const progress=$('progress')
      progress.hidden=false;progress.max=total;progress.value=0;busy=true
      const controls=all('select,input',dialog)
      controls.forEach(el=>el.disabled=true)
      function check(){if(cancelled())throw Error('Экспорт отменён')}
      try{
        const step=async i=>{
          check();progress.value=done+i
          if(performance.now()-lastUpdate>45){
            $('ok').textContent='Экспорт '+Math.round((done+i)*100/total)+' %'
            await new Promise(r=>setTimeout(r,1))
            lastUpdate=performance.now()
          }
        }
        if(rigOut)files.push(...await rigFiles(project,list.map(c=>c.id),cfg.scale,step,type))
        else for(const clip of list){
          check()
          files.push(...await renderFiles(project,clip,settings(clip),step))
          done+=clip.frames*factor
        }
        check();progress.value=total
        $('ok').textContent='Упаковка…'
        const [suffix,blob]=files.length===1&&['gif','frame'].includes(type)?files[0]:
          [(list.length===1?cfg.name:'all')+'_'+type+'.zip',await zip(files)]
        check()
        download(blob,filename(project.name)+'_'+suffix)
        toast('Экспорт завершён')
      }finally{
        controls.forEach(el=>el.disabled=false);progress.hidden=true;busy=false
        summary()
      }
    }
  })
}
function helpDialog(){
  modal({title:'Как работать в Spool',icon:'CircleHelp',kind:'helpDoc',ok:'Понятно',cancel:null,content:
    '<h3>Начните со своих PNG</h3><p>Экспортируйте каждую деталь отдельно на одном прозрачном холсте. Откройте пустой проект и перетащите файлы вместе. Spool сохранит положение частей. Верхний слой будет ближе всего к зрителю.</p>'+
    '<h3>1. Соберите персонажа</h3><p>В режиме «Сборка» расположите детали. Чтобы рот двигался за головой, выберите слой рта и в поле «Двигать вместе с» укажите голову. Для руки нажмите «Центр вращения» и щёлкните по плечу. Если хотите управлять рукой через кость, выберите «Нарисовать кость для слоя» и проведите от плеча к кисти.</p>'+
    '<h3>2. Запишите движение</h3><p>Перейдите в «Анимацию». На кадре 1 выберите руку и нажмите «Поставить ключ». На кадре 13 нажмите R и потяните за рисунок или поверните кость за конец. Второй ключ появится сам. Пробел запускает движение. Spool плавно возвращается от последней позы к первой.</p>'+
    '<p>Нажмите на название клипа у ленты кадров, чтобы поменять длительность или частоту. Кнопка «+» у «Анимаций» создаёт следующий клип. Выберите «Исходная поза без ключей», если хотите начать с чистых дорожек.</p>'+
    '<h3>3. Поработайте со временем</h3><p>Перетаскивайте ромбы. При переносе одного ключа на занятое место два ключа поменяются местами. Для копии удерживайте Alt. Протяните рамку с пустого места на дорожке для выбора целой группы. Shift и перетаскивание по линейке задают отрезок воспроизведения. Экспорт сохранит весь клип.</p>'+
    '<h3>4. Добавьте мимику</h3><p>Откройте «Мимика» сверху. На дорожке «Глаза» выберите два слоя с разными глазами или нажмите «Добавить PNG». Отметьте открытые глаза кнопкой «Сначала», выберите голову в «Двигать вместе с» и создайте дорожку. Для рта сделайте ещё одну через «Новая дорожка».</p>'+
    '<p>Перейдите к нужному кадру и откройте «Мимика». Нажмите на закрытые глаза, затем «На 2 кадра». Spool запишет закрытие и возврат. «На кадр» оставит выбранный рисунок до следующего ключа. «Добавить выражение» расширяет набор, карандаш меняет название и рисунки во всех клипах.</p>'+
    '<h3>Smart Bones · плавные позы</h3><p>Нажмите «Подключить кость» и выберите кость руки. Исходная поза уже есть. Поверните ползунок до другого угла, нажмите «Добавить позу» и потяните, например, за край рукава прямо в окне. Нажмите «Применить». Теперь при повороте руки рукав последует за ней. Поправки действуют во всех клипах.</p>'+
    '<h3>Vitruvian Bones · сменные рисунки</h3><p>Подготовьте два вида одной детали. В «Подключить кость» выберите отдельную кость. Через «Добавить вариант» задайте «Кулак» при 0° и «Ладонь» при 30°. Для каждого отметьте свои рисунки или группу. При достижении порога Spool поменяет целую ветку.</p>'+
    '<p>Оба окна позволяют примерять углы ползунком без записи. Карандаш меняет правило во всех клипах. Для записи выберите нужный кадр, затем угол и нажмите «На кадр». В «Управлении» ползунки записывают ключи сразу.</p>'+
    '<h3>Скелет и IK</h3><p>Перейдите со «Слоёв» на «Скелет». Нажмите «+ Кость» и проведите по холсту от основания к концу. От конца можно вытянуть дочернюю кость. Shift начинает новую цепь. Клавиша V вернёт инструмент выбора. В «Исходной позе» настраиваются родитель, длина и пределы угла.</p>'+
    '<p>Выберите вторую кость и нажмите «Создать цель IK». Тяните оранжевую мишень по холсту. При влиянии 100 % сгиб рассчитывается автоматически. При 0 % поворачивайте кости вручную, потянув за стержень или выбрав R. Вкладка «Скелет» показывает дорожки костей и целей.</p>'+
    '<p>У рисунка выберите родительскую кость для жёсткой привязки. Для гибкой сетки нажмите «Привязать к сетке» и отметьте кости. В режиме «Веса вершин» наведите кисть на сетку. Тёплые цвета означают сильное влияние. Shift снимает вес выбранной кости. Кнопка «Готово» вернёт к анимации.</p>'+
    '<h3>Группы и порядок</h3><p>Лицевая сторона стопки находится вверху. Ctrl G создаёт группу из отмеченных слоёв. Потяните строку в середину папки, чтобы вложить её, или между строками, чтобы сменить порядок. Для выхода выберите «Верхний уровень» в поле «Группа». Стрелка сворачивает содержимое в списке и на шкале.</p>'+
    '<p>У группы есть собственная дорожка. Её поза и видимость действуют на содержимое. Чтобы добавить рисунок внутрь, выберите группу и нажмите Ctrl I. Поле «Двигать вместе с» задаёт отдельную связь движения для рисунков. Ctrl Shift G разгруппирует содержимое после подтверждения.</p>'+
    '<h3>Правка нескольких ключей</h3><p>Зажмите Shift и щёлкайте по ромбам на одной или нескольких дорожках. Повторный щелчок с Shift убирает ключ из выделения. Ctrl A выделяет ключи текущего слоя, Ctrl Shift A — всего клипа. Скрытые и заблокированные слои пропускаются.</p>'+
    '<p>Введите в свойствах справа, например, масштаб 120 %. Все выбранные ключи получат одно значение, другие параметры сохранятся. Для равномерного увеличения всего персонажа меняйте масштаб общей группы. Esc снимает выделение.</p>'+
    '<h3>Пример с Клёпой</h3><p>В меню «Файл» откройте «Клёпа · Ракурсы». В клипе «Поворот» на кадре 49 попробуйте «Управление». В «Мимике» у Клёпы есть библиотека выражений. Настройте глаза, взгляд и улыбку и нажмите «Сохранить» в библиотеке. «На кадр» ставит копию. Кнопка «Моргнуть» в свойствах добавляет метку на отдельной строке.</p>'+
    '<h3>Движение ткани</h3><p>Выберите «Юбка и фартук» или отдельный рисунок с одеждой. В разделе «Ткань» поставьте галочку у названия клипа. «Сетка» показывает деформацию в движении. Крепление удерживает край, инерция и задержка управляют отставанием, а волна проходит по свободной части. Настройки независимы для каждого клипа.</p>'+
    '<p>Для локальной правки нажмите «Точки» и перетяните участок подола. Свободная точка добавляет движение по ключам. Shift и щелчок закрепляют участок и гасят волну вокруг него. При сильной деформации уменьшите инерцию или амплитуду волны.</p>'+
    '<p>Инструмент P добавляет точки на выбранный рисунок. Закрепите неподвижные участки с Shift, перейдите на другой кадр и потяните свободную точку. Красная точка закреплена. Точки и связи общие для всех клипов, их движение хранится в ключах. Через «+» в списке анимаций можно применить заготовку движения.</p>'+
    '<h3>Для игры</h3><p>«Godot 4» выгружает скелет со всеми клипами. Распакуйте архив, импортируйте project.godot и нажмите F5. Клавиши 1–9 переключают клипы. Нажмите B и потяните оранжевую цель. Esc отпускает цели. У Клёпы кнопка «По скорости» превращает шкалу времени в регулятор скорости ходьбы и бега.</p>'+
    '<p>Для своей игры скопируйте папку spool и добавьте сцену spool/Character.tscn. Она содержит Skeleton2D, Bone2D, цели IK и сетки Polygon2D с весами. Текстуры в spool/art общие для всех движений. AnimationPlayer задаёт время клипа. IK, мимика и ткань вычисляются в движке.</p>'+
    '<p>Для покадрового вывода формат «Атласы по слоям» создаёт прозрачный PNG для каждой видимой детали. В layers.json есть порядок от дальних к ближним, папки, связи, смещения и точка опоры. Движение и масштаб уже применены.</p>'+
    '<h3>Для Blender</h3><p>Выберите экспорт Blender и распакуйте ZIP. В Blender 5 откройте Scripting → Text Editor → Open, выберите Blender/import_spool.py и нажмите Run Script. Сохраните созданную сцену как .blend. Рисунки упакованы в файл, движения доступны в Action Editor.</p>'+
    '<p>В Pose Mode поверните ручку через R. Вращение в Spool на 60° соответствует −60° вокруг Z в Blender. Остальные кости включаются в Bone Collections. Влияние IK меняется в свойствах цели. Вторичное движение ткани переносится в ключи, поправки формы остаются связанными с ручками.</p>'+
    '<h3>Сохранение</h3><p>Файл .spool содержит все клипы и рисунки. Браузер сохраняет локальный черновик по возможности. Для переноса и надёжного хранения скачайте проект. Сетка, суставы, соседние кадры и тень сцены не попадают в экспорт.</p>'+
    '<h3>Сочетания клавиш</h3><dl class="shortcuts">'+
    [['Пробел','Пуск или пауза'],['V · R · P · H','Выбор, поворот, точки, панорама'],['B · O · G','Суставы, соседние кадры, сетка'],['K · Delete','Переключить ключ, удалить ключ или точку'],['[  ] · ,  .','Предыдущий и следующий ключ или кадр'],['Стрелки · Shift','По холсту или таймлайну, шаг 1 или 10'],['Ctrl F','Поиск дорожки'],['Ctrl A / Ctrl Shift A','Ключи дорожки или клипа'],['Alt ← / →','Сдвинуть ключи на кадр'],['Ctrl C / V','Копировать и вставлять выделенные ключи или позу слоя'],['Ctrl Shift C / V','Скопировать и вставить всю позу'],['Ctrl Z · Ctrl Shift Z','Отменить, повторить'],['Ctrl I · Ctrl O','Добавить рисунок, открыть проект'],['Ctrl S · Ctrl E','Сохранить проект, экспортировать'],['Колесо · 0 · 1','Масштаб, вписать в окно, 100 %'],['Esc','Отменить перетаскивание или закрыть меню']].map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+
    '</dl><p class="help">На macOS можно использовать ⌘ вместо Ctrl. Для справки нажмите ?.</p>'})
}
