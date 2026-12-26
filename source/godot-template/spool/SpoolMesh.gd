extends RefCounted

# Полигон хранит координаты исходной позы. Привязкой вершин занимается Skeleton2D.
var poly: Polygon2D
var layer: String
var role: String
var bind: Transform2D
var source: PackedVector2Array
var link: String
var length: float
var _previous: Transform2D
var _initialized := false
var _rows := {}

func _init(node: Polygon2D, id: String) -> void:
	poly = node
	layer = id
	role = node.get_meta("spool_role")
	bind = node.get_meta("spool_bind")
	source = node.get_meta("spool_source")
	link = node.get_meta("spool_link","")
	length = node.get_meta("spool_length",0.0)

func update(rig) -> void:
	var v: Array = rig._v[layer]
	var t := Transform2D.IDENTITY
	var visible := true
	match role:
		"mesh":
			_mesh(rig,v)
			return
		"armLink", "legLink":
			var bone: Transform2D = rig._world[link]
			var target: Transform2D = rig._world[layer]
			t = Transform2D(-PI*0.5,Vector2(target.x.length()/bone.x.length(),float(rig.controls[link].length)/length),0,Vector2.ZERO)
		"eyeL","eyeR","lidL","lidR":
			var left := role.ends_with("L")
			var lid := role.begins_with("lid")
			var open := float(v[5])
			visible = (open < 0.16) == lid
			var x: float = -7.0+float(v[6]) if left else 76.0+0.84*v[6]
			var y := (21.0 if left else 17.0)+(0.0 if lid else 3.0-3.0*open)
			t = Transform2D(0.0,Vector2(1.06 if left else -0.87,1.0 if lid else open),0,Vector2(x,y))
		"smile":
			visible = v[7]>0.15
			t = Transform2D(deg_to_rad(-5.0),Vector2(36,45))*Transform2D(0.0,Vector2(1.0,v[7]),0,Vector2(0,2))
		"blushL","blushR":
			var left := role=="blushL"
			var p := Vector2(-31,47) if left else Vector2(91,39)
			t = Transform2D(deg_to_rad(-8.0),Vector2.ONE*(1.0 if left else 0.74),0,p+Vector2(v[6]*0.35,0))
		"ribbonL":
			t = Transform2D(deg_to_rad(v[5]),Vector2(-2,1))
		"ribbonR":
			t = Transform2D(deg_to_rad(v[5]*0.7+8.0),Vector2(-5,1))
	poly.visible = visible
	if visible and (not _initialized or not t.is_equal_approx(_previous)):
		poly.polygon = (bind*t)*source
		_previous = t
		_initialized = true

func _settings(rig) -> Dictionary:
	var cfg: Dictionary = rig._clip.cloth.get(layer,{})
	if not rig.use_velocity or not cfg.get("enabled",false):
		return cfg
	# При разгоне край фартука не должен перескакивать между двумя позами.
	var slow: bool = rig.speed<90.0
	var a: Dictionary = rig.clips.get("idle" if slow else "walk",rig._clip).cloth.get(layer,cfg)
	var b: Dictionary = rig.clips.get("walk" if slow else "run",rig._clip).cloth.get(layer,cfg)
	if not a.enabled or not b.enabled or a.edge!=b.edge:
		return cfg
	var t := smoothstep(0.0,90.0,rig.speed) if slow else smoothstep(265.0,760.0,rig.speed)
	var result := cfg.duplicate()
	for key in ["inertia","delay","wave"]:
		result[key] = lerpf(a[key],b[key],t)
	return result

func _mesh(rig, v: Array) -> void:
	var part: Dictionary = rig.controls[layer]
	var anchor := Vector2(part.pivot[0],part.pivot[1])
	var cfg := _settings(rig)
	var fabric: bool = cfg.get("enabled",false) and rig.cloth_strength>0.0
	var space := bind
	if part.get("skin",false):
		space = Transform2D(0,-rig.origin)*rig._world[layer]
	if not fabric and part.pins.is_empty() and _initialized and space.is_equal_approx(_previous):
		return
	var moved := PackedVector2Array()
	moved.resize(source.size())
	_rows.clear()
	var phase := 0.0
	if fabric:
		var cycle: float = rig._cloth_cycle if rig.use_velocity else rig._frame/float(rig._clip.frames)
		phase = TAU*float(cfg.cycles)*cycle
	for i in source.size():
		var uv := source[i]
		var p := uv if part.pins.is_empty() else _warp(uv,part,v)
		if fabric:
			p += _cloth(uv,part,cfg,anchor,rig,phase)*rig.cloth_strength
		moved[i] = space*(p-anchor)
	poly.polygon = moved
	_previous = space
	_initialized = not fabric

static func _warp(uv: Vector2, part: Dictionary, v: Array) -> Vector2:
	var total := 0.0
	var drag := Vector2.ZERO
	var center := Vector2.ZERO
	var dot := 0.0
	var cross := 0.0
	for i in part.pins.size():
		var pin: Dictionary = part.pins[i]
		var a := Vector2(pin.x,pin.y)-uv
		var b := Vector2(v[5+2*i],v[6+2*i])
		if a.length_squared()<1e-9:
			return uv+b
		var w := 1.0/a.length_squared()
		total += w
		drag += b*w
		if part.rigid:
			center += a*w
			dot += w*a.dot(a+b)
			cross += w*a.cross(b)
	if part.rigid and total>0.0 and part.pins.size()>1:
		dot -= center.dot(center+drag)/total
		cross -= center.cross(drag)/total
		if Vector2(dot,cross).length()>1e-9:
			drag += center-center.rotated(atan2(cross,dot))
	var influence := float(part.falloff)*maxf(part.width,part.height)
	return uv+drag/(total+1.0/(influence*influence))

func _cloth(uv: Vector2, part: Dictionary, cfg: Dictionary, anchor: Vector2, rig, phase: float) -> Vector2:
	var side: bool = cfg.edge in ["left","right"]
	var flip := -1.0 if cfg.edge in ["right","bottom"] else 1.0
	var span := float(part.height if side else part.width)
	var size := float(part.width if side else part.height)
	var along := (uv.x if side else uv.y)/size
	var across := (uv.y if side else uv.x)/span
	var depth := clampf(((along if flip>0 else 1.0-along)*6.0-1.0)/5.0,0,1)
	if depth <= 0.0:
		return Vector2.ZERO
	var weight := pow(depth,1.4)
	for pin in part.pins:
		if pin.get("fixed",false):
			weight *= smoothstep(0.0,minf(size,span)*0.22,uv.distance_to(Vector2(pin.x,pin.y)))
	var p := uv-anchor
	if not _rows.has(depth):
		var delay := float(cfg.delay)*0.001*(0.32+0.68*depth)
		var now: Transform2D = rig._world[layer]
		var inv := now.affine_inverse()
		_rows[depth]=[inv*rig.earlier(layer,delay),inv*rig.earlier(layer,delay*1.85)]
	var row: Array = _rows[depth]
	var delta: Vector2 = ((row[0]*p)*1.18-(row[1]*p)*0.18-p)*float(cfg.inertia)*0.01
	var drag := 0.27*size*tanh((delta.y if side else delta.x)/(0.27*size))
	var lift := 0.14*size*tanh(flip*(delta.x if side else delta.y)/(0.36*size))
	var flutter := float(cfg.wave)*0.00165*minf(size,span*1.35)
	var angle := phase+PI*(across*1.84-depth*0.72)
	var curl := sin(angle)+0.22*sin(2.0*angle-0.6)
	var sway := 0.76*sin(phase-depth*1.7)+0.34*sin(angle-0.8)
	var dx := weight*(drag-lift*(across-0.5)*1.25+flutter*sway)
	var dy := weight*flip*(lift+flutter*0.61*curl-0.45*dx*dx/size)
	return Vector2(dy,dx) if side else Vector2(dx,dy)
