extends RefCounted

# Параметры в файле Spool заданы в градусах и пикселях исходного холста.
static func transform_of(b: Dictionary, v: Array) -> Transform2D:
	return Transform2D(deg_to_rad(limit_angle(b,v[2])), Vector2.ONE * float(v[3]), 0, Vector2(v[0], v[1]))

static func turn(angle: float) -> float:
	return wrapf(angle, -180.0, 180.0)

static func limit_angle(b: Dictionary, angle: float) -> float:
	if not b.has("limits") or angle >= b.limits[0] and angle <= b.limits[1]:
		return angle
	var mid: float = (float(b.limits[0]) + b.limits[1])*0.5
	return clampf(mid + turn(angle - mid), b.limits[0], b.limits[1])

static func _slope(a: float, b: float) -> float:
	return 0.0 if a*b <= 0.0 else 2.0*a*b/(a+b)

static func sample(keys: Array, base: Array, f: float, count: int) -> Array:
	var size := keys.size()
	if size == 0:
		return base.duplicate()
	if size == 1:
		return keys[0].v.duplicate()
	f = fposmod(f, count)
	var lo := 0
	var hi := size
	while lo < hi:
		var mid := (lo+hi) >> 1
		if keys[mid].f <= f:
			lo = mid+1
		else:
			hi = mid
	var idx := lo % size
	var b: Dictionary = keys[idx-1]
	var c: Dictionary = keys[idx]
	var v: Array = b.v.duplicate()
	if b.ease == "hold" or is_equal_approx(float(b.f), f):
		return v
	var dt := posmod(c.f-b.f, count)
	var t := fposmod(f-b.f, count)/dt
	if b.ease == "linear" or b.ease == "ease":
		var u := t if b.ease == "linear" else t*t*(3.0-2.0*t)
		for j in v.size():
			v[j] = lerpf(v[j], c.v[j], u)
		return v
	var a: Dictionary = keys[posmod(idx-2, size)]
	var d: Dictionary = keys[(idx+1)%size]
	var left := posmod(b.f-a.f, count)
	var right := posmod(d.f-c.f, count)
	for j in v.size():
		var y: float = v[j]
		var z: float = c.v[j]
		var m := (z-y)/dt
		var first := _slope((y-a.v[j])/left,m)*dt
		var last := _slope(m,(d.v[j]-z)/right)*dt
		v[j] = y+(z-y)*t*t*(3.0-2.0*t)+t*(1.0-t)*((1.0-t)*first-t*last)
	return v

static func blink(clip: Dictionary, f: float) -> float:
	var span := maxf(1.0,minf(clip.fps/24.0,clip.frames/5.0))
	var openness := 1.0
	for t in clip.blinks:
		var dt := fposmod(f-t,clip.frames)
		if dt < span:
			return 0.0
		openness = minf(openness, minf((dt-span)/(2.0*span),(clip.frames-dt)/span))
	return clampf(openness,0.0,1.0)

# Решение цепи из двух звеньев. Цель и конец могут расходиться при ограничении угла.
static func solve_ik(top: Dictionary, bottom: Dictionary, va: Array, vb: Array, a: Transform2D, goal: Vector2) -> Array:
	var cfg: Dictionary = bottom.ik
	var weight := float(cfg.weight)
	var delta := goal-a.origin
	var distance := maxf(0.000001,delta.length())
	var x := float(top.length)*a.x.length()
	var y := float(bottom.length)*a.x.length()*float(vb[3])
	var ratio := maxf(1.0,distance/(x+y)) if cfg.stretch else 1.0
	x *= ratio
	y *= ratio
	var reach := maxf(0.000001, clampf(distance,absf(x-y),x+y))
	var bend := float(cfg.bend)
	var alpha := rad_to_deg(delta.angle()-bend*acos(clampf((x*x+reach*reach-y*y)/(2.0*x*reach),-1.0,1.0)))
	var beta := rad_to_deg(bend*acos(clampf((reach*reach-x*x-y*y)/(2.0*x*y),-1.0,1.0)))
	var parent_angle := rad_to_deg(a.get_rotation())-limit_angle(top,va[2])
	var r := limit_angle(top,va[2]+weight*turn(alpha-parent_angle-va[2]))
	var r2 := limit_angle(bottom,vb[2]+weight*turn(beta-vb[2]))
	var factor := a.x.length()*lerpf(1.0,ratio,weight)
	a = Transform2D(deg_to_rad(r+parent_angle),Vector2.ONE*factor,0,a.origin)
	var joint := Vector2(lerpf(vb[0],top.length,weight),vb[1]*(1.0-weight))
	var b := a*Transform2D(deg_to_rad(r2),Vector2.ONE*float(vb[3]),0,joint)
	return [a,b,b*Vector2(bottom.length,0)]

# Непрерывный шаг. Пока подошва опирается на землю, её горизонтальная скорость
# противоположна скорости персонажа. Время переноса зависит от скорости бега.
const SLOW_WALK := 90.0

static func locomotion(id: String, base: Array, cycles: float, seconds: float, speed: float, stride: float, lift: float, bob: float) -> Array:
	var v := base.duplicate()
	var run := smoothstep(265.0,760.0,speed)
	var moving := minf(1.0,speed/SLOW_WALK)
	var phase := cycles*TAU
	var swing := cos(phase)
	var step_cycle := sin(2.0*phase-0.45)
	var breath := sin(seconds*TAU/2.5)
	match id:
		"body":
			v[0] = -13.0+1.8*breath*(1.0-moving)-16.0*run
			v[1] = lerpf(-143.0-3.3*breath*bob,-136.0+lerpf(8.4,14.4,run)*step_cycle*bob,moving)
			v[2] = lerpf(-0.8+breath,4.8+11.0*run+1.7*step_cycle,moving)
		"footL", "footR":
			var p := fposmod(cycles+(0.5 if id=="footR" else 0.0),1.0)
			var duty := lerpf(0.5,0.255,run)
			var travel := lerpf(200.0,398.0,run)*stride
			var center := (-30.0 if id=="footL" else 0.0)-14.0*run
			var swing_t := clampf((p-duty)/(1.0-duty),0.0,1.0)
			var arc := sin(PI*swing_t)
			var x := travel*(duty*0.5-p)
			if p > duty:
				var u := smoothstep(0.0,1.0,swing_t)
				x = travel*(duty*0.5-p+u)
			v[0] = lerpf(v[0],center+x,moving)
			v[1] = -24.0-moving*lift*lerpf(43.0,88.0,run)*pow(maxf(arc,0.0),1.45)
			v[2] = moving*arc*(lerpf(8.0,22.0,run)+lerpf(45.0,85.0,run)*cos(PI*swing_t))
		"head":
			v[0] = 5.0+1.8*breath
			v[1] = -162.0+1.5*breath+moving*2.7*sin(phase*2.0-1.8)
			v[2] = -2.0-5.8*run+2.3*lerpf(breath,cos(phase*2.0-1.4),moving)
		"handL":
			v[0] = lerpf(-65.0+4.0*breath,-49.0-(60.0+9.0*run)*swing,moving)
			v[1] = lerpf(17.0+3.0*breath,21.0-(32.0+14.0*run)*swing*swing-(14.0-28.0*run)*swing-10.0*run,moving)
			v[2] = lerpf(-6.0+6.0*breath,(35.0+16.0*run)*swing-5.0-9.0*run,moving)
		"handR":
			v[0] = lerpf(101.0+4.0*breath,77.0-13.0*run+(33.0+17.0*run)*swing,moving)
			v[1] = lerpf(-29.0-7.0*breath,10.0-27.0*swing-(14.0+16.0*run)*swing*swing,moving)
			v[2] = 4.0+moving*(5.0*swing+run*5.0)
		"duster":
			v[2] = lerpf(40.0+4.0*breath,48.0-14.0*run-15.0*cos(phase-0.34),moving)
		"antenna":
			v[2] = lerpf(-28.0-10.0*breath,-38.0-16.0*run+(13.0+5.0*run)*cos(2.0*phase-0.3),moving)
		"skirt":
			v[2] = lerpf(-2.0-2.8*breath,-2.0-2.0*run+(5.0+3.0*run)*cos(phase*2.0+0.42),moving)
		"bow":
			v[2] = lerpf(6.0*breath,4.0+10.0*cos(phase*2.0+1.4),moving)
			v[5] = lerpf(5.0*cos(seconds*2.5),9.0+5.0*run+9.0*cos(phase*2.0+2.7),moving)
		"face":
			var t := fposmod(seconds+1.25,3.36)
			v[5] = smoothstep(0.02,0.11,absf(t-0.13))
			v[6] = lerpf(4.0*sin(1.65*seconds),2.0+2.0*run,moving)
			v[7] = lerpf(0.27+0.25*breath,0.65+0.33*run+0.18*step_cycle,moving)
	return v
