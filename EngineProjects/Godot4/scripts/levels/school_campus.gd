extends Node3D

const ITEM_SOURCE := "res://assets/data/world_pickup_items_v34.json"
const MENU := "res://scenes/levels/MainMenu3D.tscn"
const FOOTPRINT := 0.105
const CAMPUS_LAYER := 1
enum RunOutcome { ACTIVE, CAUGHT, ESCAPED }
var _outcome := RunOutcome.ACTIVE
const NATIVE_PICKUP_ANCHORS := {
	"v34_pk_bat_east2f": Vector3(94.4, .90, -29.72),
	"v34_pk_tape2_west2f": Vector3(-97, 2.38, 65.5)
}

var _manifest: Array = []
var _physics_frames := 0
var _pickups_created := false
var _item_colors := {
	"BANANA_PEEL": Color("#e3bd45"), "PA_SPEAKER": Color("#485e74"),
	"WATER_SPILL": Color("#87bfda"), "DECOY_CAN": Color("#b55849"),
	"BATTERY_CELL": Color("#72a36e"), "REPAIR_TOOLKIT": Color("#ac6b48"),
	"STAFF_KEYCARD": Color("#d6d2a4"), "ENCRYPTED_USB": Color("#9b89b9"),
	"VOICE_TAPE_2": Color("#cf9d7a")
}

@onready var player: CampusPlayer = $An
@onready var items: Node = preload("res://scripts/gameplay/world_item_pickup_system_v23.gd").new()
@onready var pickup_root: Node3D = $Pickups
@onready var margins: MarginContainer = $Overlay/SafeMargins
@onready var help: Label = $Overlay/SafeMargins/Stack/Help
@onready var puzzles: PuzzleManager = $PuzzleManager
@onready var puzzle_stations: Node3D = $PuzzleStations
@onready var mission_ui: MissionInterface = $Overlay/MissionInterface


func _ready() -> void:
	items.name = "WorldItemPickupSystem"
	add_child(items)
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(ITEM_SOURCE))
	if data is Array:
		_manifest = data
	player.interact_requested.connect(_interact)
	$Overlay/SafeMargins/Stack/Actions/Menu.pressed.connect(_return_to_menu)
	var interact_button: Button = $Overlay/SafeMargins/Stack/Actions/Interact
	interact_button.pressed.connect(_interact)
	player.bind_interact_area(interact_button)
	_bind_nam()
	_bind_puzzles()
	get_viewport().size_changed.connect(_fit_safe_area)
	_fit_safe_area()
	_update_help()


func _bind_puzzles() -> void:
	mission_ui.bind(puzzles)
	mission_ui.modal_changed.connect(_pause_for_puzzle)
	mission_ui.return_requested.connect(_return_to_menu)
	puzzles.progress_changed.connect(_update_stations)
	puzzles.puzzle_completed.connect(_puzzle_completed)
	for child in puzzle_stations.get_children():
		if child is PuzzleStation:
			var pickup := PuzzleManager.FUSES.has(child.station_id) or PuzzleManager.RELICS.has(child.station_id)
			child.build_label(puzzles.title(child.station_id), pickup)
	$PuzzleStations/Exit.body_entered.connect(_escape)
	_update_stations()


func _update_stations() -> void:
	for child in puzzle_stations.get_children():
		if child is PuzzleStation:
			child.visible = puzzles.can_show(child.station_id)


func _pause_for_puzzle(open: bool) -> void:
	player.clear_motion_inputs()
	get_tree().paused = open


func _puzzle_completed(id: StringName) -> void:
	if id == &"keypad":
		var door: MeshInstance3D = $PuzzleStations/ElectricLocker/Door
		door.hide()
		door.get_node("Lock/Shape").set_deferred("disabled", true)
	elif id == &"placement":
		var gate := $Expansion/MainGateLocked
		for child in gate.get_children():
			if child is CollisionShape3D:
				child.set_deferred("disabled", true)
		$Expansion/MainGateSign.text = "CỔNG CHÍNH  ·  ĐÃ MỞ"
		var tween := create_tween().set_parallel()
		tween.tween_property($Expansion/MainGateLocked/LeftLeaf, "rotation:y", PI / 2, .52)
		tween.tween_property($Expansion/MainGateLocked/RightLeaf, "rotation:y", -PI / 2, .52)


func _escape(body: Node3D) -> void:
	if body != player or _outcome != RunOutcome.ACTIVE or not puzzles.solved.has(&"placement"):
		return
	_outcome = RunOutcome.ESCAPED
	player.stop_input_for_capture()
	puzzles.finish_escape()
	mission_ui.call_deferred("show_escape")


func _bind_nam() -> void:
	var nam := get_node_or_null("NamChenXi") as CampusNamAI
	var route := get_node_or_null("NamPatrol")
	var sprint := get_node_or_null("Overlay/SafeMargins/Stack/Actions/Sprint") as Button
	if sprint:
		player.bind_sprint_area(sprint)
		sprint.button_down.connect(player.set_touch_sprint.bind(true))
		sprint.button_up.connect(player.set_touch_sprint.bind(false))
	if nam == null:
		return
	if route:
		for marker in route.get_children():
			if marker is Marker3D:
				nam.patrol_points.append(marker)
	player.footstep.connect(nam.notify_sound_event)
	nam.player_caught.connect(_player_caught)
	var dialog := get_node_or_null("Overlay/CaughtDialog") as ConfirmationDialog
	if dialog:
		dialog.confirmed.connect(func(): get_tree().reload_current_scene())
		dialog.canceled.connect(_return_to_menu)


func _player_caught(victim: Node3D) -> void:
	if victim != player or _outcome != RunOutcome.ACTIVE:
		return
	_outcome = RunOutcome.CAUGHT
	var dialog := get_node_or_null("Overlay/CaughtDialog") as ConfirmationDialog
	if dialog == null:
		_return_to_menu()
		return
	player.stop_input_for_capture()
	dialog.popup_centered()


func _physics_process(_delta: float) -> void:
	if _pickups_created:
		return
	# Wait until the imported and generated static shapes enter the physics world.
	_physics_frames += 1
	if _physics_frames >= 3:
		for item: Dictionary in _manifest:
			_spawn_pickup(item)
		_pickups_created = true


func _spawn_pickup(item: Dictionary) -> void:
	var source: Dictionary = item.pos
	var initial := Vector3(float(source.x), float(source.y), float(source.z))
	var floor_y := float(item.floorY)
	if NATIVE_PICKUP_ANCHORS.has(item.id):
		initial = NATIVE_PICKUP_ANCHORS[item.id]
		floor_y = 2.32 if item.id == "v34_pk_tape2_west2f" else 0.0
	var support := _find_support(initial, floor_y)
	if not support.is_finite():
		push_error("Không tìm được vị trí đặt vật phẩm " + String(item.id))
		return
	var area := Area3D.new()
	area.name = String(item.id)
	area.collision_layer = 4
	area.collision_mask = 2
	area.monitorable = false
	pickup_root.add_child(area)
	area.global_position = support + Vector3.UP*.097
	area.set_meta("pickup", item)
	var shape := SphereShape3D.new()
	shape.radius = 1.27
	var sensor := CollisionShape3D.new()
	sensor.shape = shape
	area.add_child(sensor)

	_build_pickup_visual(area, item.itemType)


func _build_pickup_visual(area: Area3D, type: String) -> void:
	var color: Color = _item_colors.get(type, Color("#bdab84"))
	match type:
		"BATTERY_CELL", "DECOY_CAN", "WATER_SPILL":
			var radius := .034 if type == "BATTERY_CELL" else .067
			var height := .14 if type == "BATTERY_CELL" else .19
			_pickup_cylinder(area, radius, height, 0, color)
			_pickup_cylinder(area, radius*.58, .028, height, Color("#ddd1b7"))
		"STAFF_KEYCARD", "ENCRYPTED_USB", "VOICE_TAPE_2":
			var depth := .065 if type == "ENCRYPTED_USB" else .125
			_pickup_box(area, Vector3(.175, .036, depth), 0, color)
			_pickup_box(area, Vector3(.10, .012, depth*.42), .036, Color("#ddd1b7"))
		"BANANA_PEEL":
			for i in range(3):
				var model := PrismMesh.new()
				model.size = Vector3(.062, .032, .142)
				var leaf := _mesh_pickup_part(area, model, .016, color)
				leaf.rotation.y = i*TAU/3.0
			_pickup_cylinder(area, .019, .04, .032, Color("#786637"))
		_:
			_pickup_box(area, Vector3(.195,.132,.16), 0, color)
			_pickup_box(area, Vector3(.185,.024,.154), .098, Color("#dde0ce"))


func _pickup_box(parent: Node3D, dimensions: Vector3, base: float, color: Color) -> void:
	var box := BoxMesh.new()
	box.size = dimensions
	_mesh_pickup_part(parent, box, base+dimensions.y*.5, color)


func _pickup_cylinder(parent: Node3D, radius: float, height: float, base: float, color: Color) -> void:
	var cylinder := CylinderMesh.new()
	cylinder.radial_segments = 8
	cylinder.rings = 0
	cylinder.height = height
	cylinder.top_radius = radius
	cylinder.bottom_radius = radius
	_mesh_pickup_part(parent, cylinder, base+height*.5, color)


func _mesh_pickup_part(parent: Node3D, mesh: Mesh, height: float, color: Color) -> MeshInstance3D:
	var model := MeshInstance3D.new()
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.emission_enabled = true
	mat.emission = mat.albedo_color
	mat.emission_energy_multiplier = .20
	model.mesh = mesh
	model.position.y = height-.09
	model.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	model.material_override = mat
	parent.add_child(model)
	return model


func _find_support(initial: Vector3, floor_y: float) -> Vector3:
	var space := get_world_3d().direct_space_state
	var probe := SphereShape3D.new()
	probe.radius = .128
	var clear := PhysicsShapeQueryParameters3D.new()
	clear.shape = probe
	clear.collision_mask = CAMPUS_LAYER
	var origins: Array[Vector3] = [initial]
	for radius in [.19, .38, .72, 1.05, 1.5, 2.1, 2.75, 3.5]:
		for i in range(8):
			var direction := Vector3(cos(i*PI/4), 0, sin(i*PI/4))
			origins.append(initial + direction*radius)
	for origin in origins:
		var hit := _down(space, origin, minf(initial.y+.48, floor_y+1.4), floor_y-.21)
		if hit.is_empty() or Vector3(hit.normal).y < .8:
			continue
		var support: Vector3 = hit.position
		clear.transform.origin = support + Vector3.UP*.142
		if not space.intersect_shape(clear, 1).is_empty():
			continue
		var complete := true
		for x in [-FOOTPRINT, FOOTPRINT]:
			for z in [-FOOTPRINT, FOOTPRINT]:
				var corner := _down(space, support + Vector3(x, 0, z), support.y+.055, support.y-.06)
				if corner.is_empty() or absf(Vector3(corner.position).y - support.y) > .035:
					complete = false
		if complete and not _overlaps_pickup(support):
			return support
	return Vector3.INF


func _down(space: PhysicsDirectSpaceState3D, origin: Vector3, top: float, bottom: float) -> Dictionary:
	return space.intersect_ray(PhysicsRayQueryParameters3D.create(
		Vector3(origin.x, top, origin.z), Vector3(origin.x, bottom, origin.z), CAMPUS_LAYER
	))


func _overlaps_pickup(support: Vector3) -> bool:
	for area: Area3D in pickup_root.get_children():
		if area.global_position.distance_to(support) < .31:
			return true
	return false


func _interact() -> void:
	if get_tree().paused or _outcome != RunOutcome.ACTIVE:
		return
	var closest: Area3D
	var best := 1.65
	var eye := player.global_position + Vector3.UP*1.27
	var space := get_world_3d().direct_space_state
	for area: Area3D in pickup_root.get_children():
		if not area.visible:
			continue
		var distance := eye.distance_to(area.global_position)
		if distance >= best or not area.overlaps_body(player):
			continue
		if not space.intersect_ray(PhysicsRayQueryParameters3D.create(
			eye, area.global_position, CAMPUS_LAYER
		)).is_empty():
			continue
		closest = area
		best = distance
	var station := _near_station(eye, best if closest else 1.94, space)
	if station:
		var id := station.station_id
		if PuzzleManager.FUSES.has(id) or PuzzleManager.RELICS.has(id):
			_update_help(puzzles.inspect(id))
		else:
			mission_ui.show_station(id)
		return
	if closest:
		var item: Dictionary = closest.get_meta("pickup")
		if items.collect_pickup(item.id, item.itemType, int(item.get("grantsCount", 1))):
			closest.hide()
			closest.queue_free()
			_update_help("Đã nhặt " + String(item.name))
	elif player.global_position.distance_to(Vector3(0, 0, CampusLayout.SOUTH)) < 4.0:
		_update_help("Cổng đã mở. Đi qua để rời trường." if puzzles.solved.has(&"placement") else "Cổng chính đang khóa. Hãy theo bảng nhiệm vụ.")


func _near_station(eye: Vector3, max_distance: float, space: PhysicsDirectSpaceState3D) -> PuzzleStation:
	var nearest: PuzzleStation
	for child in puzzle_stations.get_children():
		if not child is PuzzleStation or not child.visible:
			continue
		var target: Vector3 = child.interaction_point()
		var distance := eye.distance_to(target)
		if distance >= max_distance:
			continue
		if not space.intersect_ray(PhysicsRayQueryParameters3D.create(eye, target, CAMPUS_LAYER)).is_empty():
			continue
		nearest = child
		max_distance = distance
	return nearest


func _fit_safe_area() -> void:
	var viewport_size := get_viewport().get_visible_rect().size
	var density := CampusTouchController.hud_density(viewport_size)
	help.custom_minimum_size.x = minf(viewport_size.x*.46, 475*density)
	help.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	help.add_theme_font_size_override("font_size", roundi(21*density))
	$Overlay/SafeMargins/Stack/Title.add_theme_font_size_override("font_size", roundi(24*density))
	for path in ["Menu","Sprint","Interact"]:
		var button: Button = $Overlay/SafeMargins/Stack/Actions.get_node(path)
		button.custom_minimum_size = Vector2((165 if path == "Interact" else 108)*density, 100*density)
		button.add_theme_font_size_override("font_size", roundi(22*density))
	if not OS.has_feature("mobile"):
		return
	var physical := DisplayServer.window_get_size()
	if physical.x <= 0 or physical.y <= 0:
		return
	var safe := DisplayServer.get_display_safe_area()
	if safe.size == Vector2i.ZERO:
		return
	var ratio := viewport_size / Vector2(physical)
	margins.add_theme_constant_override("margin_left", 24 + maxi(0, ceili(safe.position.x*ratio.x)))
	margins.add_theme_constant_override("margin_top", 20 + maxi(0, ceili(safe.position.y*ratio.y)))
	margins.add_theme_constant_override("margin_right", 24 + maxi(0, ceili((physical.x-safe.end.x)*ratio.x)))
	margins.add_theme_constant_override("margin_bottom", 22 + maxi(0, ceili((physical.y-safe.end.y)*ratio.y)))
	mission_ui.set_safe_insets(Vector4(
		maxf(16, safe.position.x*ratio.x+12), maxf(16, safe.position.y*ratio.y+12),
		maxf(16, (physical.x-safe.end.x)*ratio.x+12), maxf(16, (physical.y-safe.end.y)*ratio.y+12)))


func _update_help(message := "") -> void:
	var instructions := "Kéo trái để đi · Vuốt phải để nhìn" if CampusTouchController.uses_touch_ui() else "WASD · Kéo chuột trái để nhìn · E tương tác"
	help.text = instructions if message.is_empty() else message + "\n" + instructions


func _return_to_menu() -> void:
	get_tree().change_scene_to_file(MENU)
