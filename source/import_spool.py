"""Spool to Blender 5. Run in the Text Editor or with
blender -b --factory-startup --python-exit-code 1 -P import_spool.py -- new.blend
"""
import bpy
import json
import math
import re
import sys
from cmath import rect
from functools import cache
from pathlib import Path
import numpy as np

UNIT = 0.1
RAD = math.pi / 180
# Blender может округлять значение драйвера 0.0001 до нуля.
MIN_FIX_SCALE = 0.0002
HERE = Path(__file__).resolve().parent
if not (HERE / 'rig.json').is_file() and getattr(bpy.context.space_data, 'text', None):
    HERE = Path(bpy.path.abspath(bpy.context.space_data.text.filepath)).resolve().parent
OUT = None
if bpy.app.background and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    if len(args) != 1 or not args[0].lower().endswith('.blend'):
        raise ValueError('Expected one new .blend path after --')
    OUT = Path(args[0]).resolve()
    if OUT.exists():
        raise FileExistsError(OUT)
if bpy.app.version < (5, 0, 0):
    raise RuntimeError('Open this importer with Blender 5 or newer')
D = json.loads((HERE / 'rig.json').read_text(encoding='utf8'))
if D.get('format') != 'spool.blender.1' or not D['clips']:
    raise ValueError('Expected rig.json exported by Spool 5')
layers = D['layers']
bones = {b['id']: b for b in D['bones']}
rules = {r['id']: r for r in D['rules']}
for key in [*layers, *bones, *rules, *(m['image'] for m in D['parts'])]:
    if not re.fullmatch('[a-zA-Z][a-zA-Z0-9_]{0,63}', key):
        raise ValueError('Invalid rig identifier')
for m in D['parts']:
    path = (HERE / 'art' / (m['image'] + '.png')).resolve()
    if not path.is_relative_to(HERE) or not path.is_file():
        raise ValueError('Missing local texture ' + m['image'])

# В интерактивном режиме исходная сцена и её объекты сохраняются.
if OUT and not bpy.data.filepath and '--factory-startup' in sys.argv:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='FILE_BROWSER' and area.spaces.active.params:
                params = area.spaces.active.params
                # В .blend попадает весь буфер поля, включая хвост предыдущей строки.
                params.directory = b'/' * len(params.directory)
                params.directory = b'//'
else:
    if bpy.context.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    scene = bpy.data.scenes.new('Spool')
    bpy.context.window.scene = scene
scene.unit_settings.scale_length = 0.1
scene.name = D['name']
scene.render.fps = max(c['fps'] for c in D['clips'])
scene.render.fps_base = 1
scene.render.resolution_x, scene.render.resolution_y = D['size']
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.use_stamp_filename = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 24
scene.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
scene.cycles.filter_width = 0.7
scene.cycles.preview_samples = 2
scene.cycles.max_bounces = 1
scene.cycles.transparent_max_bounces = min(1024, len(D['parts'])+4)
scene.cycles.use_denoising = False

arm = bpy.data.armatures.new('Spool')
rig = bpy.data.objects.new('Spool · ' + D['name'], arm)
scene.collection.objects.link(rig)
rig.show_in_front = True
arm.display_type = 'OCTAHEDRAL'
arm.show_names = bool(rules)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
collections = {k:arm.collections.new(k) for k in ('Control','Rig','Details','Corrections','IK')}
collections['Corrections'].is_visible = False
collections['Details'].is_visible = False
collections['IK'].is_visible = False
collections['Rig'].is_visible = not rules
origin = [0,0,0,1,1]
samples = [f for c in D['clips'] for f in c['frames']]
curves = {}
actions = {}
prop_paths = {}
weights = {}
pose_values = {}
theta = {}
angle_paths = {}
terms = {}

def xyz(x,y):
    return x*UNIT, -y*UNIT, 0

def number(x):
    x = float(x)
    if not math.isfinite(x):
        raise ValueError('Non-finite rig value')
    return format(x, '.10g')

def driver(obj, prop, expr, inputs, index=-1):
    curve = obj.driver_add(prop, index)
    d = curve.driver
    d.type = 'SCRIPTED'
    d.use_self = False
    for name, path in inputs.items():
        var = d.variables.new()
        var.name = name
        var.type = 'SINGLE_PROP'
        var.targets[0].id = rig
        var.targets[0].data_path = path
    if len(expr) > 255:
        raise ValueError('Too many terms in driver')
    d.expression = expr
    return curve

def custom(owner, key, value, lo, hi, title=''):
    owner[key] = float(value)
    owner.id_properties_ui(key).update(min=float(lo),max=float(hi),default=float(value),description=title)
    return ('' if owner==rig else owner.path_from_id()) + '["' + key + '"]'

def channel(path, index, values, default, group):
    arr = np.asarray(values, dtype=float)
    if not np.isfinite(arr).all():
        raise ValueError('Invalid animation data')
    if np.max(abs(arr-default)) > 1e-7:
        curves[path,index] = (arr,group)

def smart_term(target, index, key, amount):
    if abs(amount)>1e-10:
        terms.setdefault((target,index),[]).append((key,amount))

def weighted_driver(obj, prop, items, base=0.0, index=-1):
    links = {}
    expr = number(base)
    for i,(key,amount) in enumerate(items):
        name = 'v'+str(i)
        links[name] = weights[key]
        expr += '+' + name + '*' + number(amount)
    if len(expr) > 230:
        # Промежуточные простые выражения обходят предел в 256 символов.
        small = []
        for i in range(0,len(items),7):
            part = items[i:i+7]
            key = ('sum',len(weights))
            name = 'sum_'+str(key[1])
            weights[key] = custom(rig,name,0,-1e10,1e10)
            weighted_driver(rig,'["'+name+'"]',part)
            small.append((key,1.0))
        return weighted_driver(obj,prop,small,base,index)
    if prop=='scale':
        expr = 'max('+number(MIN_FIX_SCALE)+','+expr+')'
    return driver(obj,prop,expr,links,index)

for id,b in bones.items():
    t = b['bind']
    p = bones[b['parent']]['bind'] if b['parent'] else origin
    q = complex(t[0]-p[0],p[1]-t[1])*rect(1/p[3],p[2]*RAD)
    b['rest'] = [q.real,-q.imag,t[2]-p[2],t[3]/p[3]]
    b['axes'] = rect(UNIT*p[3],(b['rest'][2]+90+b['axis'])*RAD)
    b['values'] = np.array([f['v'][id] for f in samples],float)

for src,rule in rules.items():
    for i,p in enumerate(rule['poses']):
        for id,row in p['changes'].items():
            if id not in bones:
                continue
            b = bones[id]
            shift = complex(row[0],-row[1])*b['axes']
            # Перемещение целей IK уже учтено в поворотах плеча и предплечья.
            if b['parent'] == layers[id]['parent']:
                smart_term(id,0,(src,i),shift.real)
                smart_term(id,1,(src,i),shift.imag)
            smart_term(id,2,(src,i),-row[2]*RAD)
            smart_term(id,3,(src,i),row[3]/b['rest'][3])

bpy.ops.object.mode_set(mode='EDIT')
def edit_bone(name, at, angle, length, group, deform=True):
    eb = arm.edit_bones.new(name)
    eb.head = xyz(*at)
    delta = rect(max(length,0.1),-angle*RAD)
    eb.tail = xyz(at[0]+delta.real,at[1]-delta.imag)
    eb.align_roll((0,0,1))
    eb.use_deform = deform
    collections[group].assign(eb)
    return eb

for id,b in bones.items():
    t = b['bind']
    group = 'Control' if id in rules else 'Rig'
    if id not in rules and layers[id]['kind']=='ink' and id not in ('head','root','skirt','body','handL','handR','footL','footR','duster','antenna'):
        group = 'Details'
    edit_bone(id,t[:2],t[2]+b['axis'],b['length']*t[3],group)
    if any((id,i) in terms for i in range(4)):
        edit_bone('Fix.'+id,t[:2],t[2]+b['axis'],b['length']*t[3],'Corrections',False)
for id,b in bones.items():
    eb = arm.edit_bones[id]
    fix = arm.edit_bones.get('Fix.'+id)
    if fix:
        eb.parent = fix
        eb = fix
    if b['parent']:
        eb.parent = arm.edit_bones[b['parent']]
for goal in D['targets']:
    id = goal['id']
    b = bones[goal['lower']]
    t = b['bind']
    delta = rect(b['length']*t[3],-t[2]*RAD)
    goal['at'] = (t[0]+delta.real,t[1]-delta.imag)
    edit_bone('IK.'+id,goal['at'],-90,23,'IK',False)
bpy.ops.object.mode_set(mode='POSE')
pose = rig.pose.bones
for pb in pose:
    pb.rotation_mode = 'XYZ'
    pb.lock_location[2] = True
    pb.lock_rotation = (True,True,False)
    pb.lock_scale[2] = True
    pb.bone.color.palette = 'THEME04' if pb.name in rules else 'THEME03'
    if pb.name in layers:
        pb['Label'] = layers[pb.name]['name']

def control_shape(name,points,edges):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points,edges,[])
    return bpy.data.objects.new(name,data)

def ring(name,arm_length):
    pts = []
    lines = []
    def circle(x,y,r):
        n = len(pts)
        for i in range(32):
            a = i*math.tau/32
            pts.append((x+math.cos(a)*r,y+math.sin(a)*r,0))
            lines.append((n+i,n+(i+1)%32))
    circle(0,0,0.55 if arm_length else 0.65)
    if arm_length:
        circle(0,0,.11)
        circle(0,.8,.14)
        pts.extend([(0,.11,0),(0,.66,0)])
        lines.append((len(pts)-2,len(pts)-1))
    else:
        pts.extend([(-.82,0,0),(.82,0,0),(0,-.82,0),(0,.82,0)])
        lines.extend([(32,33),(34,35)])
    return control_shape(name,pts,lines)

def handle(bone,shape,color):
    bone.custom_shape = shape
    bone.bone.color.palette = 'CUSTOM'
    wire = bone.bone.color.custom
    wire.normal = color
    wire.select = (1,.76,.38)
    wire.active = (1,.91,.59)

knob = ring('Spool.Dial',True) if rules else None
target_shape = ring('Spool.Target',False) if D['targets'] else None
for goal in D['targets']:
    id = goal['id']
    pb = pose['IK.'+id]
    handle(pb,target_shape,(1,.55,.31))
    loc = np.array([f['goals'][id] for f in samples])-goal['at']
    for dim,scale in enumerate([UNIT,-UNIT]):
        channel(pb.path_from_id('location'),dim,loc[:,dim]*scale,0,pb.name)
    # Нулевое влияние сохраняет авторский результат расчёта Spool.
    influence = custom(pb,'IK',0,0,1,'0 · Spool FK, 1 · Blender IK')
    lower = pose[goal['lower']]
    ik = lower.constraints.new('IK')
    ik.name = 'Spool · '+id
    ik.target = rig
    ik.subtarget = pb.name
    ik.chain_count = 2+int(lower.parent.name.startswith('Fix.'))
    ik.use_stretch = False
    ik.iterations = 128
    driver(ik,'influence','w',{'w':influence})
    for link in [lower,pose[goal['upper']]]:
        link.lock_ik_x = link.lock_ik_y = True
        limits = layers[link.name].get('limits')
        if limits:
            base = bones[link.name]['rest'][2]
            lo,hi = (base-limits[1])*RAD, (base-limits[0])*RAD
            if -math.pi <= lo <= hi <= math.pi:
                link.use_ik_limit_z = True
                link.ik_min_z,link.ik_max_z = lo,hi

def read_solved_angle(id):
    pair = next(t for t in D['targets'] if id in (t['upper'],t['lower']))
    # shortcut: если поправки сами двигают цепь, оставляем входной FK-угол, чтобы избежать цикла зависимостей.
    link = pair['lower']
    while link:
        if 'Fix.'+link in pose:
            return False
        link = bones[link]['parent']
    return True

for id,r in rules.items():
    pb,b = pose[id],bones[id]
    if b['parent'] is None and not any(l['parent']==id for l in bones.values()):
        handle(pb,knob,(.65,.83,1.0))
    base = b['rest'][2]
    vals = b['values'][:,2]
    theta[id] = vals
    name = 'Spool angle'
    lo,hi = layers[id].get('limits',[-1e6,1e6])
    angle_paths[id] = custom(pb,name,base,lo,hi,'Spool · угол, °')
    rotation = pb.path_from_id('rotation_euler')+'[2]'
    expr = 'min('+number(hi)+',max('+number(lo)+','+number(base)+'-degrees(r)))'
    curve = driver(pb,'["'+name+'"]',expr,{'r':rotation})
    if r['ik'] and read_solved_angle(id):
        var = curve.driver.variables[0]
        var.type = 'TRANSFORMS'
        target = var.targets[0]
        target.id = rig
        target.bone_target = id
        target.transform_type = 'ROT_Z'
        target.transform_space = 'LOCAL_SPACE'
        target.rotation_mode = 'XYZ'
    options = r['variants']
    for i,v in enumerate(options):
        name = 'Option '+str(i+1)
        weights['switch',id,i] = custom(pb,name,int(i==0),0,1,v['name'])
        tests = []
        if i:
            tests.append('(a>='+number(v['angle']-1e-5)+')')
        if i+1 < len(options):
            tests.append('(a<'+number(options[i+1]['angle']-1e-5)+')')
        driver(pb,'["'+name+'"]','*'.join(tests) or '1',{'a':angle_paths[id]})
    stops = r['poses']
    for i,p in enumerate(stops):
        key = (id,i)
        a = p['angle']
        name = 'Pose '+str(i+1)
        weights[key] = custom(pb,name,0,0,1,'Spool · '+str(a)+'°')
        expr = ['1.0']
        val = np.ones(len(samples))
        for j in (i-1,i+1):
            if 0<=j<len(stops):
                x = stops[j]['angle']
                val = np.minimum(val,(vals-x)/(a-x))
                expr.append('(a-'+number(x)+')/'+number(a-x))
        pose_values[key] = np.maximum(val,0)
        eq = 'max(0.0,min('+','.join(expr)+'))' if len(expr)>1 else '1.0'
        driver(pb,'["'+name+'"]',eq,{'a':angle_paths[id]})

def correction(id,index):
    items = terms.get((id,index),[])
    if not items:
        return 0
    pb = pose['Fix.'+id]
    if index==3:
        for j in (0,1):
            weighted_driver(pb,'scale',items,1.0,j)
    else:
        weighted_driver(pb,'location' if index<2 else 'rotation_euler',items,0.0,index)
    return sum(w*pose_values[key] for key,w in items)

for id,b in bones.items():
    pb = pose[id]
    t,x = b['rest'],b['values']
    shift = ((x[:,0]-t[0])-1j*(x[:,1]-t[1]))*b['axes']
    angle = (t[2]-x[:,2])*RAD
    if id not in rules:
        angle = np.unwrap(angle)
        angle -= round(angle[0]/math.tau)*math.tau
    fix = correction(id,0)+1j*correction(id,1)
    turn = correction(id,2)
    scale = np.maximum(MIN_FIX_SCALE,1+correction(id,3))
    shift = (shift-fix)*np.exp(-1j*turn)/scale
    for i,vals in enumerate((shift.real,shift.imag)):
        channel(pb.path_from_id('location'),i,vals,0,id)
        channel(pb.path_from_id('scale'),i,x[:,3]/(t[3]*scale),1,id)
    channel(pb.path_from_id('rotation_euler'),2,angle-turn,0,id)

def animated_prop(owner, key, values, base, lo, hi, group):
    path = custom(owner,key,base,lo,hi)
    channel(path,0,values,base,group)
    return path

def exposed(id, key, index, base, lo, hi):
    pb = pose[id]
    values = bones[id]['values'][:,index].copy()
    items = []
    for src,rule in rules.items():
        for i,p in enumerate(rule['poses']):
            row = p['changes'].get(id)
            if row and row[index]:
                items.append(((src,i),row[index]))
                values -= pose_values[src,i]*row[index]
    source = animated_prop(pb,key,values,base,lo,hi,id)
    if not items:
        return source
    name = key+' offset'
    delta = custom(pb,name,0,-1e6,1e6)
    weighted_driver(pb,'["'+name+'"]',items)
    name = key+' result'
    path = custom(pb,name,base,lo,hi)
    driver(pb,'["'+name+'"]','min('+number(hi)+',max('+number(lo)+',x+d))',{'x':source,'d':delta})
    return path

if 'face' in bones:
    eyes = exposed('face','Eyes',5,1,0,1)
    gaze = exposed('face','Gaze',6,0,-14,14)
    smile = exposed('face','Smile',7,0,0,1)
if 'bow' in bones:
    ribbon = exposed('bow','Ribbon',5,0,-360,360)

def shape(obj,name,coords):
    if not obj.data.shape_keys:
        obj.shape_key_add(name='Basis',from_mix=False)
    block = obj.shape_key_add(name=name,from_mix=False)
    block.slider_min = -1
    block.slider_max = 1
    xyzs = np.zeros((len(coords),3),np.float32)
    xyzs[:,0] = coords[:,0]*UNIT
    xyzs[:,1] = -coords[:,1]*UNIT
    block.data.foreach_set('co',xyzs.ravel())
    return block

def shape_control(obj,name,verts,expr,inputs):
    driver(shape(obj,name,verts),'value',expr,inputs)

def mesh_keys(obj,part,verts):
    id = part['id']
    seq = np.array([f['geometry'][id] for f in samples],float)-verts
    for m in part['morphs']:
        key = (m['id'],m['index'])
        points = np.array(m['points'])
        shape_control(obj,'Pose '+key[0]+' '+str(key[1]+1),points,'w',{'w':weights[key]})
        seq -= pose_values[key][:,None,None]*(points-verts)
    # Базис движений ткани общий для всех клипов. Погрешность контролируем в пикселях.
    data = seq.reshape(len(samples),-1)
    if np.max(np.abs(data))<0.001:
        return
    u,s,v = np.linalg.svd(data,full_matrices=False)
    for i,value in enumerate(s):
        if value<0.001:
            break
        coeff = u[:,i]*value
        factor = np.abs(coeff).max()
        key = 'Warp '+str(i+1)
        owner = pose.get(id,rig)
        path = animated_prop(owner,key if owner!=rig else id+' '+key,coeff/factor,0,-1,1,id)
        delta = (v[i]*factor).reshape(verts.shape)
        shape_control(obj,key,verts+delta,'w',{'w':path})
        data -= coeff[:,None]*v[i]
        if np.max(np.abs(data))<0.003:
            break

def local_art(part, points):
    t = part['bind']
    z = (points[:,0]+1j*points[:,1])*rect(t[3],t[2]*RAD)
    return np.stack((t[0]+z.real,t[1]+z.imag),axis=-1)

def face_art(part, opened=1, look=0, mouth=1, bow=0):
    role = part['role']
    x,y = np.array(part['source'],float).T
    left = role.endswith('L')
    if role.startswith(('eye','lid')):
        h = 1 if role.startswith('lid') else opened
        u = x*(1.06 if left else -0.87) + (-7+look if left else 76+0.84*look)
        v = y*h+(21 if left else 17)+3*(1-h)
        return local_art(part,np.stack((u,v),axis=-1))
    if role=='smile':
        z = (x+1j*(y*mouth+2))*rect(1,-5*RAD) + 36+45j
    elif role.startswith('blush'):
        z = (x+1j*y)*rect(1 if left else .74,-8*RAD)+(-31+47j if left else 91+39j)+look*.35
    else:
        z = (x+1j*y)*rect(1,bow*RAD)+( -2+1j if left else -5+1j )
    return local_art(part,np.stack((z.real,z.imag),axis=-1))

def detail_keys(obj,part,verts):
    role = part['role']
    if role.startswith(('eye','lid','blush')):
        shape_control(obj,'Gaze',face_art(part,look=14),'g/14',{'g':gaze})
        if role.startswith('eye'):
            shape_control(obj,'Blink',face_art(part,opened=0),'1-o',{'o':eyes})
    elif role=='smile':
        shape_control(obj,'Smile',face_art(part,mouth=0),'1-s',{'s':smile})
    elif role.startswith('ribbon'):
        a = 'radians(r)' if role=='ribbonL' else 'radians(0.7*r+8)'
        center = face_art(part,bow=180)
        shape_control(obj,'Curl',center,'(1-cos('+a+'))/2',{'r':ribbon})
        shape_control(obj,'Sway',face_art(part,bow=90)+(verts-center)/2,'sin('+a+')',{'r':ribbon})
    elif role in ('armLink','legLink'):
        # Толщина звена остаётся постоянной при продольном растяжении IK.
        bone = bones[part['bone']]
        def world_scale(id):
            b = bones[id]
            return b['values'][:,3]*(world_scale(b['parent']) if b['parent'] else 1)
        width = world_scale(part['id'])/world_scale(part['bone']) - 1.0
        gain = max(1,np.abs(width).max())
        if np.abs(width).max()>1e-6:
            path = animated_prop(pose[part['bone']],'Width',width/gain,0,-1,1,part['bone'])
            x,y = np.array(part['source'],float).T
            coords = np.stack((y*bone['length']/(43 if role=='armLink' else 56),-x*(1+gain)),axis=-1)
            shape_control(obj,'Width',local_art(part,coords),'w',{'w':path})

images,folders = {},{}
opacity = {}
for id,l in layers.items():
    values = np.array([f['v'][id][4] for f in samples])
    items = [((src,i),p['changes'][id][4]) for src,r in rules.items()
             for i,p in enumerate(r['poses']) if id in p['changes'] and p['changes'][id][4]]
    if l.get('hidden'):
        opacity[id] = custom(rig,'Alpha '+id,0,0,1)
    elif items or np.min(values)<1:
        path = animated_prop(rig,'Alpha '+id,values,1,0,1,id)
        if items:
            delta = custom(rig,'Fade '+id,0,-1e6,1e6)
            weighted_driver(rig,delta,items)
            path_out = custom(rig,'Opacity '+id,1,0,1)
            driver(rig,path_out,'min(1,max(0,a+d))',{'a':path,'d':delta})
            path = path_out
        opacity[id] = path

@cache
def alpha(id,raw=False):
    if not id:
        return None
    l = layers[id]
    # Папка рисунка учитывается один раз, даже если в неё же входит родитель.
    paths = [opacity.get(id),alpha(l['parent'],l['kind']!='bone')]
    if not raw:
        paths.append(alpha(l['folder']))
    paths = [p for p in paths if p]
    if len(paths)<2:
        return next(iter(paths),None)
    prop = custom(rig,('Raw ' if raw else 'Total ')+id,1,0,1)
    args = dict(zip('abc',paths))
    driver(rig,prop,'*'.join(args),args)
    return prop

@cache
def branch_mask(id):
    masks = []
    for src,r in rules.items():
        if any(id in v['members'] for v in r['variants']):
            masks.extend(('switch',src,i) for i,v in enumerate(r['variants']) if id not in v['members'])
    if not masks:
        return None
    if len(masks)==1:
        return weights[masks[0]]
    prop = custom(rig,'Hide '+id,0,0,len(masks))
    weighted_driver(rig,prop,[(key,1) for key in masks])
    return prop

def switches(obj,id,role):
    tests = []
    links = {}
    if isinstance(obj,bpy.types.Object) and alpha(id):
        links['a'] = alpha(id)
        tests.append('(a<=0)')
    if branch_mask(id):
        tests.append('hidden')
        links['hidden'] = branch_mask(id)
    if role.startswith(('eye','lid')):
        links['o'] = eyes
        tests.append('(o<0.16)' if role.startswith('eye') else '(o>=0.16)')
    if role=='smile':
        links['s'] = smile
        tests.append('(s<=0.15)')
    if tests:
        expr = '('+'+'.join(tests)+')>0'
        flags = ('hide',) if isinstance(obj,bpy.types.PoseBone) else ('hide_render','hide_viewport')
        for key in flags:
            driver(obj,key,expr,links)

for id in bones:
    switches(pose[id],id,'')
for goal in D['targets']:
    switches(pose['IK.'+goal['id']],goal['id'],'')

def material(part):
    key,id = part['image'],part['id']
    if key not in images:
        raw = (HERE / 'art' / (key+'.png')).read_bytes()
        img = bpy.data.images.new(key+'.png',width=1,height=1,alpha=True)
        img.source = 'FILE'
        img.filepath_raw = '//art/'+key+'.png'
        img.pack(data=raw,data_len=len(raw))
        if not img.packed_file or min(img.size)<1:
            raise ValueError('Cannot load PNG '+key)
        images[key] = img
    mat = bpy.data.materials.new(id+' · '+part['name'])
    if mat.node_tree is None:
        mat.use_nodes = True
    mat.surface_render_method = 'DITHERED'
    nt = mat.node_tree
    nt.nodes.clear()
    def node(t,x,y):
        n = nt.nodes.new(t)
        n.location = (x,y)
        return n
    tex = node('ShaderNodeTexImage',-680,100)
    tex.image = images[key]
    tex.extension = 'CLIP'
    tex.interpolation = 'Linear'
    emit = node('ShaderNodeEmission',-200,0)
    trans = node('ShaderNodeBsdfTransparent',-200,150)
    mix = node('ShaderNodeMixShader',40,140)
    output = node('ShaderNodeOutputMaterial',270,140)
    nt.links.new(tex.outputs['Color'],emit.inputs['Color'])
    factor = tex.outputs['Alpha']
    if alpha(id):
        mult = node('ShaderNodeMath',-395,-120)
        mult.operation = 'MULTIPLY'
        nt.links.new(factor,mult.inputs[0])
        driver(mult.inputs[1],'default_value','a',{'a':alpha(id)})
        factor = mult.outputs[0]
    nt.links.new(factor,mix.inputs[0])
    nt.links.new(trans.outputs[0],mix.inputs[1])
    nt.links.new(emit.outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],output.inputs['Surface'])
    nt.nodes.active = tex
    return mat

def folder(id):
    if id not in folders:
        item = layers[id] if id else {}
        parent = folder(item.get('folder')) if id else scene.collection
        coll = bpy.data.collections.new(item.get('name','Artwork'))
        parent.children.link(coll)
        folders[id] = coll
    return folders[id]

bpy.ops.object.mode_set(mode='OBJECT')
for index,m in enumerate(D['parts']):
    id,role = m['id'],m['role']
    name = id+'.'+m['name']
    verts = face_art(m) if role.startswith(('eye','lid','smile','blush','ribbon')) else np.array(m['verts'],float)
    mesh = bpy.data.meshes.new(name)
    faces = m.get('faces',[[0,1,2,3]])
    mesh.from_pydata([xyz(*v) for v in verts],[],[f[::-1] for f in faces])
    mesh.update()
    uv = mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        uv.data[loop.index].uv = m['uv'][loop.vertex_index]
    obj = bpy.data.objects.new(name,mesh)
    folder(layers[id].get('folder')).objects.link(obj)
    obj['Spool ID'] = id
    obj.parent = rig
    obj.location.z = (index+1)*0.001
    obj.hide_select = True
    mesh.materials.append(material(m))
    if 'matrix' in m:
        groups = {}
        for i,row in enumerate(m['matrix']):
            for key,value in row.items():
                if key not in groups:
                    groups[key] = obj.vertex_groups.new(name=key)
                groups[key].add([i],float(value),'REPLACE')
    else:
        obj.vertex_groups.new(name=m['bone']).add(list(range(len(verts))),1,'REPLACE')
    mod = obj.modifiers.new('Spool','ARMATURE')
    mod.object = rig
    mod.use_bone_envelopes = False
    if m['grid']:
        mesh_keys(obj,m,verts)
    elif role:
        detail_keys(obj,m,verts)
    switches(obj,id,role)

def key_points(values,hold):
    # Повтор первой позы задаёт шов. Статичные каналы получают один ключ на клип.
    if np.ptp(values) < 1e-7:
        return [(0,values[0],False)]
    pts = []
    for i,value in enumerate(values):
        if (i>0 and i+1<len(values) and hold[i-1]==hold[i] and
                abs(2*value-values[i-1]-values[i+1])<1e-7):
            continue
        pts.append((i,value,hold[i]))
    pts.append((len(values),values[0],False))
    return pts

start = 0
for clip in D['clips']:
    n = len(clip['frames'])
    step = scene.render.fps/clip['fps']
    action = bpy.data.actions.new(clip['id'])
    action.use_fake_user = True
    action['Spool clip'] = clip['id']
    action['Spool name'] = clip['name']
    action['Frames'] = n
    action['FPS'] = clip['fps']
    action.use_frame_range = True
    action.frame_start = 1
    action.frame_end = max(1,round(n*step))
    slot = action.slots.new('OBJECT',rig.name)
    strip = action.layers.new('Spool').strips.new(type='KEYFRAME')
    bag = strip.channelbag(slot,ensure=True)
    holds = {}
    for id,keys in clip['holds'].items():
        state = keys[-1][1]
        hits = dict(keys)
        row = []
        for f in range(n):
            state = hits.get(f,state)
            row.append(state)
        holds[id] = row
    straight = [False]*n
    for (path,index),(array,group) in curves.items():
        fc = bag.fcurves.new(path,index=index,group_name=group)
        use_hold = group in rules or group in holds and layers[group]['kind']!='bone'
        points = key_points(array[start:start+n],holds.get(group,straight) if use_hold else straight)
        fc.keyframe_points.add(len(points))
        for p,(frame,value,constant) in zip(fc.keyframe_points,points):
            p.co = (1+frame*step,value)
            p.interpolation = 'CONSTANT' if constant else 'LINEAR'
        fc.update()
        if len(points)>1:
            fc.modifiers.new('CYCLES')
    actions[clip['id']] = (action,slot)
    start += n

chosen = 'turn' if 'turn' in actions else next(iter(actions))
active,slot = actions[chosen]
anim = rig.animation_data_create()
anim.action = active
anim.action_slot = slot
scene.frame_start = 1
scene.frame_end = max(1,round(active.frame_end))
scene.frame_set(min(49,scene.frame_end) if chosen=='turn' else 1)
camera = bpy.data.cameras.new('Spool')
cam = bpy.data.objects.new('Camera · Spool',camera)
scene.collection.objects.link(cam)
camera.type = 'ORTHO'
w,h = D['size']
camera.ortho_scale = max(w,h)*UNIT
ox,oy = D['origin']
cam.location = ((w/2-ox)*UNIT,(oy-h/2)*UNIT,12)
scene.camera = cam
rig['Spool version'] = 5
rig['Clips'] = ', '.join(actions)
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode='POSE')
for pb in pose:
    pb.select = False
arm.bones.active = arm.bones.get(next(iter(rules),next(iter(bones))))
if arm.bones.active:
    pose[arm.bones.active.name].select = True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space = area.spaces.active
        space.region_3d.view_perspective = 'CAMERA'
        space.region_3d.view_camera_zoom = 26
        space.shading.type = 'SOLID'
        space.shading.light = 'FLAT'
        space.shading.color_type = 'TEXTURE'
        space.shading.show_specular_highlight = False
        space.shading.show_object_outline = False
        space.overlay.show_floor = False
        space.overlay.show_axis_x = space.overlay.show_axis_y = False
        space.overlay.show_cursor = False
        space.overlay.show_relationship_lines = False
        space.overlay.show_overlays = bool(rules)
    if area.type=='DOPESHEET_EDITOR' and area.ui_type=='TIMELINE':
        area.ui_type = 'DOPESHEET'
        area.spaces.active.mode = 'ACTION'
        area.spaces.active.dopesheet.show_only_selected = False
print('Spool:',len(bones),'bones,',len(images),'packed textures,',len(curves),'channels,',list(actions))
if OUT:
    if OUT.exists():
        raise FileExistsError(OUT)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT),compress=True,check_existing=False)
