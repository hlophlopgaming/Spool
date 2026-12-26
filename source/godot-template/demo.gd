extends Node2D

const PANEL := Color("212229")
const INK := Color("f1f1f6")
const MUTED := Color("b3b4c3")
const ACCENT := Color("c3b2ff")
const PAPER := Color("f3eee4")
const DARK := Color("302e3a")

@onready var hero = $Character
@onready var player: AnimationPlayer = $Character/AnimationPlayer
var ids: Array
var controls: Array[Button] = []
var all_parts: Array[TreeItem] = []
var clips: OptionButton
var parts: Tree
var scrub: HSlider
var play_button: Button
var frame_text: Label
var timing: Label
var rig_button: Button
var speed_button: Button
var reset_button: Button
var info: Label
var overlay: Node2D
var dragging := ""
var selected_clip := 0
var dials: OptionButton
var dial: HSlider
var state: Label
var chosen := ""
var frames := 1
var step := 1.0 / 24.0

func box(color: Color, radius: int = 6) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.set_corner_radius_all(radius)
	style.content_margin_left = 7
	style.content_margin_right = 7
	return style

func place(ctrl: Control, x: int, y: int, w: int, h: int) -> void:
	add_child(ctrl)
	ctrl.position = Vector2(x, y)
	ctrl.size = Vector2(w, h)

func label(text: String, x: int, y: int, w: int, size_px: int, color: Color) -> Label:
	var node := Label.new()
	node.text = text
	node.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	node.clip_text = true
	node.add_theme_font_size_override("font_size", size_px)
	node.add_theme_color_override("font_color", color)
	place(node, x, y, w, size_px+12)
	return node

func button(text: String, x: int, y: int, w: int, action: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.clip_text = true
	b.add_theme_font_size_override("font_size", 14)
	b.add_theme_color_override("font_color", INK)
	b.add_theme_color_override("font_disabled_color", Color("756f79"))
	b.add_theme_stylebox_override("disabled", box(Color("dfd9d1")))
	b.add_theme_color_override("font_pressed_color", DARK)
	b.add_theme_color_override("font_hover_pressed_color", DARK)
	b.add_theme_stylebox_override("normal", box(Color("343440")))
	b.add_theme_stylebox_override("hover", box(Color("484858")))
	b.add_theme_stylebox_override("pressed", box(ACCENT))
	b.add_theme_stylebox_override("hover_pressed", box(ACCENT))
	b.pressed.connect(action)
	place(b, x, y, w, 36)
	return b

func _ready() -> void:
	var dims: Vector2 = hero.get_meta("spool_size")
	var origin: Vector2 = hero.get_meta("spool_origin")
	var ratio := minf(610.0/dims.x, 528.0/dims.y)
	hero.scale = Vector2.ONE * ratio
	hero.position = Vector2(342, 310) + (origin - dims * 0.5) * ratio
	overlay = Node2D.new()
	add_child(overlay)
	overlay.draw.connect(draw_rig)
	var names: Dictionary = hero.get_meta("spool_clips")
	ids = names.keys()
	label("Spool", 65, 12, 78, 21, DARK)
	label("Godot 4", 142, 17, 100, 14, Color("736c76"))
	var title := label(str(hero.get_meta("spool_name")), 710, 18, 194, 27, INK)
	var font := title.get_theme_font("font")
	var px := 27
	while px>16 and font.get_string_size(title.text,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x>title.size.x:
		px -= 1
	title.add_theme_font_size_override("font_size",px)
	title.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	title.mouse_filter = Control.MOUSE_FILTER_STOP
	title.tooltip_text = title.text
	rig_button = button("Кости", 441, 13, 88, toggle_rig)
	rig_button.toggle_mode = true
	rig_button.tooltip_text = "B · Показать скелет и цели IK"
	reset_button = button("Сброс IK",538,13,113,reset_ik)
	reset_button.disabled = true
	reset_button.visible = not hero.targets.is_empty()
	if hero.controls.has("body"):
		speed_button = button("По скорости",294,13,138,toggle_speed)
		speed_button.toggle_mode = true
		speed_button.tooltip_text = "Процедурная походка без ключей. Внизу регулируется скорость."
	info = label("",30,550,624,13,Color("625975"))
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	timing = label("", 904, 24, 110, 14, MUTED)
	timing.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	if ids.size() <= 3:
		var width := floori(312.0/ids.size())
		for i in ids.size():
			var b := button(str(names[ids[i]]), 710+i*width, 74, width-7, select_clip.bind(i))
			b.toggle_mode = true
			b.tooltip_text = str(i+1)+" · "+str(names[ids[i]])
			controls.append(b)
	else:
		clips = OptionButton.new()
		for i in ids.size():
			clips.add_item(str(names[ids[i]]))
		clips.item_selected.connect(select_clip)
		place(clips, 710, 74, 304, 36)
	var shift := 0
	if not hero.rules.is_empty():
		dials = OptionButton.new()
		for rule in hero.rules:
			dials.add_item(hero.controls[rule.id].name)
		place(dials, 710, 125, 192, 34)
		dials.item_selected.connect(select_dial)
		button("Сброс", 912, 125, 102, reset_dials)
		dial = HSlider.new()
		dial.step = 0.1
		dial.value_changed.connect(change_angle)
		place(dial, 710, 164, 172, 34)
		state = label("", 886, 168, 128, 13, ACCENT)
		state.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		select_dial(0)
		shift = 78
	label("Слои", 710, 137+shift, 130, 19, INK)
	button("Показать все", 887, 134+shift, 127, show_all)
	parts = Tree.new()
	parts.hide_root = true
	parts.add_theme_stylebox_override("panel", box(Color("1a1b21"), 9))
	parts.add_theme_color_override("font_color", Color("e9e8f3"))
	parts.add_theme_constant_override("v_separation", 4)
	parts.add_theme_constant_override("item_margin", 19)
	parts.add_theme_font_size_override("font_size", 14)
	place(parts, 710, 184+shift, 304, 432-shift)
	populate(hero.get_node("Layers"), parts.create_item())
	parts.item_edited.connect(toggled)
	play_button = button("Пауза", 33, 588, 96, pause_or_play)
	frame_text = label("", 523, 592, 128, 15, DARK)
	frame_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	scrub = HSlider.new()
	scrub.step = 1.0
	var rail := box(Color("cec7bb"), 3)
	rail.content_margin_top = 3
	rail.content_margin_bottom = 3
	var fill := rail.duplicate() as StyleBoxFlat
	fill.bg_color = Color("8266cc")
	scrub.add_theme_stylebox_override("slider", rail)
	scrub.add_theme_stylebox_override("grabber_area", fill)
	scrub.add_theme_stylebox_override("grabber_area_highlight", fill)
	place(scrub, 149, 588, 380, 36)
	scrub.value_changed.connect(scrub_to)
	label("1–9  Клип      Пробел  Пауза      B  Кости", 711, 622, 305, 12, MUTED)
	select_clip(maxi(0, ids.find("turn" if ids.has("turn") else "idle")))
	if all_parts.is_empty():
		rig_button.set_pressed_no_signal(true)
		toggle_rig()
	queue_redraw()

func populate(parent: Node, branch: TreeItem) -> void:
	var front_first := parent.get_children()
	front_first.reverse()
	for n in front_first:
		if not n.has_meta("spool_id"):
			continue
		var row := parts.create_item(branch)
		row.set_cell_mode(0, TreeItem.CELL_MODE_CHECK)
		row.set_text(0, str(n.get_meta("spool_name")))
		row.set_tooltip_text(0, str(n.get_path()))
		row.set_checked(0, n.visible)
		row.set_editable(0, true)
		row.set_metadata(0, n)
		if n.get_children().any(func(c): return c.has_meta("spool_id")):
			row.set_custom_color(0, ACCENT)
		all_parts.append(row)
		populate(n, row)

func toggled() -> void:
	var row := parts.get_edited()
	if row:
		row.get_metadata(0).visible = row.is_checked(0)

func show_all() -> void:
	for row in all_parts:
		row.set_checked(0, true)
		row.get_metadata(0).visible = true

func select_clip(index: int) -> void:
	if index < 0 or index >= ids.size():
		return
	selected_clip = index
	if speed_button:
		speed_button.set_pressed_no_signal(false)
	var id := StringName(ids[index])
	var anim := player.get_animation(id)
	step = anim.step
	frames = roundi(anim.length/step)
	scrub.set_block_signals(true)
	scrub.max_value = frames-1
	scrub.step = 1.0
	scrub.set_block_signals(false)
	if clips:
		clips.select(index)
	for i in controls.size():
		controls[i].set_pressed_no_signal(i == index)
	hero.play(id)
	describe()
	play_button.text = "Пауза"
	timing.text = str(roundi(1.0/step))+" кадр/с"
	display_frame()

func scrub_to(value: float) -> void:
	if hero.use_velocity:
		var was_playing: bool = hero.animate
		hero.drive(value)
		hero.animate = was_playing
		frame_text.text = "%d пикс/с" % roundi(value)
		return
	player.pause()
	player.seek((value+0.01)*step, true)
	play_button.text = "Пуск"
	display_frame()

func pause_or_play() -> void:
	if hero.use_velocity:
		hero.animate = not hero.animate
		play_button.text = "Пауза" if hero.animate else "Пуск"
		return
	if player.is_playing():
		player.pause()
	else:
		player.play()
	play_button.text = "Пауза" if player.is_playing() else "Пуск"

func display_frame() -> void:
	var current := clampi(floori(player.current_animation_position/step + 0.0001), 0, frames-1)
	scrub.set_value_no_signal(current)
	frame_text.text = "%02d  /  %02d" % [current+1, frames]

func select_dial(index: int) -> void:
	chosen = hero.rules[index].id
	var limits: Array = hero.controls[chosen].get("limits", [-180,180])
	dial.set_block_signals(true)
	dial.min_value = limits[0]
	dial.max_value = limits[1]
	dial.set_block_signals(false)

func change_angle(degrees: float) -> void:
	hero.set_angle(chosen, degrees)

func reset_dials() -> void:
	for rule in hero.rules:
		hero.release_angle(rule.id)

func _process(_delta: float) -> void:
	if dial:
		var a: float = hero.angles.get(chosen,0.0)
		dial.set_value_no_signal(a)
		state.text = str(roundi(a))+"°  "+str(hero.variants.get(chosen,""))
		if hero.angle_overrides.has(chosen):
			state.text += " •"
	if rig_button.button_pressed:
		overlay.queue_redraw()
	if player.is_playing() and not hero.use_velocity:
		display_frame()

func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed and rig_button.button_pressed:
			for id in hero.targets:
				if hero.inactive.has(id):
					continue
				if hero.targets[id].global_position.distance_to(event.position)<20:
					dragging = id
					get_viewport().set_input_as_handled()
					return
		elif not event.pressed:
			dragging = ""
	if event is InputEventMouseMotion and not dragging.is_empty():
		hero.set_goal(dragging,hero.to_local(event.position.clamp(Vector2(16,65),Vector2(665,534))))
		reset_button.disabled = false
		get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE:
			pause_or_play()
		elif event.keycode == KEY_B:
			rig_button.button_pressed = not rig_button.button_pressed
			toggle_rig()
		elif event.keycode == KEY_ESCAPE:
			reset_ik()
		elif event.keycode >= KEY_1 and event.keycode <= KEY_9:
			select_clip(event.keycode-KEY_1)
		else:
			return
		get_viewport().set_input_as_handled()

func describe() -> void:
	if rig_button.button_pressed and not hero.targets.is_empty():
		info.text = "Потяните за оранжевую цель · Esc сбросит изменения"
	elif hero.use_velocity:
		info.text = "Меняйте скорость ползунком · Шаг и наклон рассчитываются в движке"
	else:
		info.text = ""

func toggle_rig() -> void:
	overlay.visible = rig_button.button_pressed
	overlay.queue_redraw()
	describe()

func reset_ik() -> void:
	dragging = ""
	hero.goal_overrides.clear()
	hero.refresh_pose()
	reset_button.disabled = true
	overlay.queue_redraw()

func toggle_speed() -> void:
	if not speed_button.button_pressed:
		select_clip(selected_clip)
		return
	for b in controls:
		b.set_pressed_no_signal(false)
	hero.drive(hero.speed)
	hero.animate = true
	scrub.max_value = 1000.0
	scrub.step = 5.0
	scrub.set_value_no_signal(hero.speed)
	frame_text.text = "%d пикс/с" % roundi(hero.speed)
	play_button.text = "Пауза"
	timing.text = "Скорость"
	describe()

func draw_rig() -> void:
	if not rig_button or not rig_button.button_pressed:
		return
	for id in hero.bones:
		if hero.inactive.has(id):
			continue
		var b: Bone2D = hero.bones[id]
		var p := b.global_position
		var tip := b.to_global(Vector2.from_angle(b.get_bone_angle())*b.get_length())
		var d := tip-p
		var normal := d.orthogonal().normalized()*minf(6.0,d.length()*0.14)
		var col := Color("79efd3") if hero.controls[id].kind == "bone" else ACCENT
		var pts := PackedVector2Array([p,p+d*0.24+normal,tip,p+d*0.24-normal])
		overlay.draw_colored_polygon(pts,Color(col,0.74))
		pts.append(p)
		overlay.draw_polyline(pts,DARK,2.2,true)
		overlay.draw_polyline(pts,col,1.0,true)
		overlay.draw_circle(p,4.7,DARK,true,-1,true)
		overlay.draw_circle(p,3.2,col,true,-1,true)
	for id in hero.targets:
		if hero.inactive.has(id):
			continue
		var pos: Vector2 = hero.targets[id].global_position
		var color := Color("ff9764") if not hero.goal_overrides.has(id) else Color("ffe28a")
		overlay.draw_circle(pos,10,DARK,true,-1,true)
		overlay.draw_circle(pos,8,color,false,2,true)
		overlay.draw_line(pos+Vector2(-12,0),pos+Vector2(12,0),color,1.8,true)
		overlay.draw_line(pos+Vector2(0,-12),pos+Vector2(0,12),color,1.8,true)

func _draw() -> void:
	draw_rect(Rect2(0, 0, 684, 656), PAPER)
	draw_rect(Rect2(684, 0, 356, 656), PANEL)
	for x in range(18, 683, 22):
		for y in range(60, 571, 22):
			draw_circle(Vector2(x, y), 0.9, Color("dcd5c9"), true, -1, true)
	for i in 3:
		draw_line(Vector2(32, 24+i*7), Vector2(53, 19+i*7), Color("8968cf"), 5, true)
	var y: float = hero.position.y+1
	draw_line(Vector2(184,y), Vector2(500,y), Color("b0a597"), 1.2, true)
	draw_line(Vector2(283,y+5), Vector2(416,y+5), Color("d4caba"), 1.0, true)
