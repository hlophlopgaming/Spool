extends Node2D
## Кости, цели IK и сетки одного персонажа. Все координаты API локальны для Character.
const Motion = preload("SpoolMotion.gd")
const MeshPose = preload("SpoolMesh.gd")

@export_group("Procedural animation")
@export_range(0.35,1.65,0.01) var stride_scale := 1.0
@export_range(0.0,1.7,0.01) var step_height := 1.0
@export_range(0.0,1.7,0.01) var body_bounce := 1.0
@export_range(-14.0,14.0,0.1) var look := 0.0
@export_range(-1.0,1.0,0.01) var smile_offset := 0.0
@export_range(0.0,1.5,0.01) var cloth_strength := 1.0
@export_group("Playback")
@export var animate := true
@export var use_velocity := false
@export_range(0.0,1500.0,1.0) var speed := 240.0

@onready var player: AnimationPlayer = $AnimationPlayer
@onready var skeleton: Skeleton2D = $Skeleton2D
@onready var origin: Vector2 = get_meta("spool_origin")
@onready var controls: Dictionary = get_meta("spool_controls").duplicate(true)
@onready var clips: Dictionary = get_meta("spool_motion")
@onready var rules: Array = get_meta("spool_smart", [])
var variants := {}
var angles := {}
var inactive := {}
var _offsets := {}
var _turns := {}
var _sampling := false
@onready var plan: Array = get_meta("spool_plan")
var phase := 0.0:
	set(value):
		phase = value
		if _prepared and animate and not use_velocity:
			refresh_pose()

var bones := {}
var parts := {}
var targets := {}
var goal_overrides := {}
var angle_overrides := {}
var _prepared := false
var _shapes: Array = []
var _chains := {}
var _v := {}
var _world := {}
var _raw := {}
var _alpha := {}
var _opacity := {}
var _clip: Dictionary
var _frame := 0.0
var _elapsed := 0.0
var _cycle := 0.0
var _cloth_cycle := 0.0
var _blink_time := 0.0
var _phase_rate := 0.0

func _ready() -> void:
	for rule in rules:
		angles[rule.id] = controls[rule.id].base[2]
	for i in skeleton.get_bone_count():
		var b := skeleton.get_bone(i)
		bones[str(b.name)] = b
		if controls[str(b.name)].has("length"):
			controls[str(b.name)].length = b.get_length()
	for target in $Targets.get_children():
		targets[str(target.name)] = target
	for item in plan:
		if item is Array:
			for id in item:
				_chains[id] = item
	_collect($Layers)
	_prepared = true
	if use_velocity or not animate:
		player.pause()
	if animate:
		refresh_pose()

func _collect(parent: Node) -> void:
	for child in parent.get_children():
		if child is Polygon2D and child.has_meta("spool_role"):
			_shapes.append(MeshPose.new(child,str(parent.name)))
		elif child.has_meta("spool_id"):
			parts[str(child.name)] = child
			_collect(child)

## Запустить авторскую анимацию. Кривая AnimationPlayer управляет временем, а не индексом картинки.
func play(id: StringName) -> void:
	if not player.has_animation(id):
		push_error("Неизвестная анимация: "+str(id))
		return
	animate = true
	use_velocity = false
	player.play(id)
	player.seek(0.0,true)

## Вызывать при изменении скорости. Смена темпа не сбрасывает шаг.
func drive(pixels_per_second: float) -> void:
	if not controls.has("body") or not is_finite(pixels_per_second):
		return
	if use_velocity and animate and speed == absf(pixels_per_second):
		return
	if not use_velocity:
		player.pause()
		_cycle = phase
		_cloth_cycle = phase
	speed = absf(pixels_per_second)
	use_velocity = true
	animate = true
	refresh_pose()

func set_goal(id: String, local_position: Vector2) -> void:
	if not targets.has(id) or not local_position.is_finite():
		return
	goal_overrides[id] = local_position
	refresh_pose()

func release_goal(id: String) -> void:
	goal_overrides.erase(id)
	refresh_pose()

func set_ik(lower: String, weight: float, bend: int = 0) -> void:
	if not controls.has(lower) or not controls[lower].has("ik"):
		return
	var ik: Dictionary = controls[lower].ik
	targets[ik.target].influence = clampf(weight,0.0,1.0)
	if bend != 0:
		targets[ik.target].bend = signi(bend)
	refresh_pose()

func _stop_turn(id: String) -> void:
	if _turns.has(id):
		_turns[id].kill()
		_turns.erase(id)

## Мягко довести управляющую кость до указанного угла поверх текущего клипа или походки.
func turn_to(id: String, degrees: float, seconds := 0.25) -> void:
	if not bones.has(id) or not is_finite(degrees) or not is_finite(seconds):
		return
	if seconds <= 0.0:
		set_angle(id, degrees)
		return
	_stop_turn(id)
	var initial := float(angles.get(id, _v[id][2]))
	var tween := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_turns[id] = tween
	tween.tween_method(_turn_frame.bind(id), initial, degrees, seconds)
	tween.finished.connect(func(): _turns.erase(id))

func _turn_frame(value: float, id: String) -> void:
	angle_overrides[id] = value
	refresh_pose()

func select_variant(id: String, title: String) -> bool:
	for rule in rules:
		if rule.id == id:
			for option in rule.variants:
				if option.name == title:
					set_angle(id, option.angle)
					return true
	return false

func set_angle(id: String, degrees: float) -> void:
	if bones.has(id) and is_finite(degrees):
		_stop_turn(id)
		angle_overrides[id] = degrees
		refresh_pose()

func release_angle(id: String) -> void:
	_stop_turn(id)
	angle_overrides.erase(id)
	refresh_pose()

func blink() -> void:
	_blink_time = 0.16
	refresh_pose()

func _process(delta: float) -> void:
	if not animate:
		return
	if use_velocity and controls.has("body"):
		var cycle_distance := lerpf(200.0,398.0,smoothstep(265.0,760.0,speed))*maxf(0.01,stride_scale)
		# Ниже порога уменьшается длина шага. Частота сохраняется до остановки.
		_phase_rate = maxf(speed,Motion.SLOW_WALK)/cycle_distance if speed>0.0 else 0.0
		_elapsed += delta
		_cycle = fposmod(_cycle + _phase_rate*delta,1.0)
		var cloth_rate := lerpf(0.4,_phase_rate,minf(1.0,speed/Motion.SLOW_WALK))
		_cloth_cycle = fposmod(_cloth_cycle+cloth_rate*delta,1.0)
	if _blink_time > 0.0:
		_blink_time = maxf(0.0,_blink_time-delta)
		refresh_pose()
	elif use_velocity:
		refresh_pose()

func _sample(id: String, offset: float) -> Array:
	var b: Dictionary = controls[id]
	var v: Array
	if use_velocity and (b.kind in ["ink","group"] or angles.has(id)) and controls.has("body"):
		v = Motion.locomotion(id,b.base,_cycle-offset*_phase_rate,_elapsed-offset,speed,stride_scale,step_height,body_bounce)
	else:
		v = Motion.sample(_clip.tracks.get(id,[]),b.base,_frame-offset*_clip.fps,_clip.frames)
	if angle_overrides.has(id):
		v[2] = angle_overrides[id]
	return v

func _values(id: String, offset: float = 0.0) -> Array:
	var v := _sample(id, offset)
	if rules.is_empty() or _sampling:
		return v
	if not _offsets.has(offset):
		_corrections(offset)
	var d: Array = _offsets[offset].get(id, [])
	if d.is_empty():
		return v
	for i in v.size():
		v[i] = float(v[i]) + d[i]
	v[3] = clampf(v[3], 0.0001, 100.0)
	v[4] = clampf(v[4], 0.0, 1.0)
	if id == "face":
		v[5] = clampf(v[5], 0.0, 1.0)
		v[6] = clampf(v[6], -14.0, 14.0)
		v[7] = clampf(v[7], 0.0, 1.0)
	return v

func _add_pose(changes: Dictionary, pose: Dictionary, weight: float) -> void:
	for id in pose.changes:
		var delta: Array = pose.changes[id]
		if not changes.has(id):
			var row := []
			row.resize(delta.size())
			row.fill(0.0)
			changes[id] = row
		var v: Array = changes[id]
		for i in delta.size():
			v[i] += weight * float(delta[i])

# Для локтя берём угол после IK без поправок. Повторная оценка исключает обратную связь.
func _corrections(offset: float) -> void:
	_sampling = true
	var changes := {}
	for rule in rules:
		var id: String = rule.id
		var b: Dictionary = controls[id]
		var a := Motion.limit_angle(b, _sample(id, offset)[2])
		if rule.ik:
			var r := earlier(id, offset).get_rotation()
			if b.parent != null:
				r -= earlier(b.parent, offset).get_rotation()
			a += Motion.turn(rad_to_deg(r) - a)
		if offset == 0.0:
			angles[id] = a
			if not rule.variants.is_empty():
				var active: Dictionary = rule.variants[0]
				for v in rule.variants:
					if float(v.angle) <= a + 0.00001:
						active = v
				variants[id] = active.name
				for v in rule.variants:
					for item in v.members:
						if not active.members.has(item):
							inactive[item] = true
		var poses: Array = rule.poses
		if poses.is_empty():
			continue
		var lo: Dictionary = poses[0]
		var hi: Dictionary = poses[-1]
		for p in poses:
			if float(p.angle) <= a:
				lo = p
			if float(p.angle) >= a:
				hi = p
				break
		if lo.angle == hi.angle:
			_add_pose(changes, lo, 1.0)
		else:
			var weight := inverse_lerp(float(lo.angle), float(hi.angle), a)
			_add_pose(changes, lo, 1.0-weight)
			_add_pose(changes, hi, weight)
	_offsets[offset] = changes
	_sampling = false

func refresh_pose() -> void:
	if not _prepared:
		return
	var id := str(player.assigned_animation)
	if use_velocity and controls.has("body"):
		id = "idle" if speed<45.0 else ("walk" if speed<470.0 else "run")
	_clip = clips.get(id,clips.values()[0])
	_frame = (_cycle if use_velocity else phase)*_clip.frames
	if absf(_frame-roundf(_frame)) < 0.0001:
		_frame = roundf(_frame)
	_offsets.clear()
	inactive.clear()
	for key in plan:
		if key is Array:
			_solve(key[0],key[1],key[2])
		else:
			_place(key)
	for key in bones:
		var b: Bone2D = bones[key]
		var p := b.get_parent() as Bone2D
		var basis: Transform2D = _world[str(p.name)] if p else Transform2D(0.0,origin)
		b.transform = basis.affine_inverse()*_world[key]
	for key in parts:
		if controls[key].kind != "folder":
			var part: Node2D = parts[key]
			var a := float(_opacity[key])
			if key == "face" and _opacity.head>0.0:
				a /= float(_opacity.head)
			part.modulate.a = clampf(a,0.0,1.0)
	if _v.has("face"):
		var face: Array = _v.face
		if not use_velocity:
			face[5] *= Motion.blink(_clip,_frame)
		if _blink_time > 0.0:
			face[5] *= smoothstep(0.025,0.075,absf(_blink_time-0.08))
		face[6] = clampf(face[6]+look,-14.0,14.0)
		face[7] = clampf(face[7]+smile_offset,0.0,1.0)
	for shape in _shapes:
		shape.update(self)

func _place(id: String) -> void:
	var b: Dictionary = controls[id]
	var v := _values(id)
	_v[id] = v
	var t := Motion.transform_of(b,v)
	var opacity := 0.0 if b.get("hidden",false) or inactive.has(id) else float(v[4])
	if b.parent != null:
		if b.kind == "bone":
			t = _world[b.parent]*t
			opacity *= _opacity[b.parent]
		else:
			t = _raw[b.parent]*t
			opacity *= _alpha[b.parent]
	_raw[id] = t
	_alpha[id] = opacity
	if b.folder != null:
		var pivot: Array = controls[b.folder].base
		t = _world[b.folder]*Transform2D(0.0,-Vector2(pivot[0],pivot[1]))*t
		opacity *= _opacity[b.folder]
	_world[id] = t
	_opacity[id] = opacity

func _goal(end: String, authored: Vector2) -> Vector2:
	if goal_overrides.has(end):
		return origin+goal_overrides[end]
	var marker = targets[end]
	return origin+marker.position if marker.use_own_position else authored

func _solve(first: String, last: String, end: String) -> void:
	var marker = targets[end]
	var ik: Dictionary = controls[last].ik
	ik.weight = marker.influence
	ik.bend = marker.bend
	ik.stretch = marker.allow_stretch
	var goal := _goal(end,_world[end].origin)
	if not marker.use_own_position:
		marker.position = goal-origin
	var pair := Motion.solve_ik(controls[first],controls[last],_v[first],_v[last],_world[first],goal)
	# Иллюстрации наследуют позу кости до группировки по слоям.
	for i in 2:
		var id := first if i==0 else last
		_world[id] = pair[i]
		_raw[id] = pair[i]
	var solved: Transform2D = _world[end]
	solved.origin = goal if controls[end].kind=="target" else pair[2]
	var local: Transform2D = _raw[end]
	_raw[end] = local * (_world[end] as Transform2D).affine_inverse() * solved
	_world[end] = solved

func earlier(id: String, seconds: float, with_folder := true, before_ik := false) -> Transform2D:
	# Для инерции рукава нужна прошлая поза уже согнутой руки.
	if not before_ik and _chains.has(id):
		var chain: Array = _chains[id]
		var a := earlier(chain[0],seconds,true,true)
		var target := earlier(chain[2],seconds,true,true)
		var pair := Motion.solve_ik(controls[chain[0]],controls[chain[1]],_values(chain[0],seconds),
			_values(chain[1],seconds),a,_goal(chain[2],target.origin))
		if id != chain[2]:
			return pair[0] if id==chain[0] else pair[1]
		var tip := target
		tip.origin = pair[2]
		return tip if with_folder else earlier(id,seconds,false,true)*target.affine_inverse()*tip
	var b: Dictionary = controls[id]
	var t := Motion.transform_of(b,_values(id,seconds))
	if b.parent != null:
		t = earlier(b.parent,seconds,b.kind=="bone")*t
	if with_folder and b.folder != null:
		var v: Array = controls[b.folder].base
		t = earlier(b.folder,seconds)*Transform2D(0.0,-Vector2(v[0],v[1]))*t
	return t
