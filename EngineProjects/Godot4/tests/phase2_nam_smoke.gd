extends SceneTree

const CAMPUS := "res://scenes/levels/SchoolCampus.tscn"
var _failures: Array[String] = []
var _campus: Node3D
var _nam: CampusNamAI
var _player: CampusPlayer
var _map: RID


func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	if change_scene_to_file(CAMPUS) != OK:
		quit(1)
		return
	await process_frame
	await process_frame
	_campus = current_scene as Node3D
	_nam = _campus.get_node("NamChenXi")
	_player = _campus.get_node("An")
	_player.set_physics_process(false)
	_player.position = Vector3(71, .03, 70)
	await _frames(7)
	var region := _campus.get_node("NavigationRegion3D") as NavigationRegion3D
	var agent := _nam.get_node("NavigationAgent3D") as NavigationAgent3D
	_map = agent.get_navigation_map()
	_check(agent.avoidance_enabled and region.navigation_mesh.get_polygon_count() > 100, "baked navigation and RVO loaded")
	_check(NavigationServer3D.map_get_iteration_id(_map) > 0, "navigation server synchronized")
	var rebake := region.navigation_mesh.duplicate() as NavigationMesh
	var source := NavigationMeshSourceGeometryData3D.new()
	NavigationServer3D.parse_source_geometry_data(rebake, source, region)
	NavigationServer3D.bake_from_source_geometry_data(rebake, source)
	_check(rebake.get_polygon_count() == region.navigation_mesh.get_polygon_count(), "editor region can rebake the same static geometry")
	_test_sprint_touch()
	await _frames(105)
	_check(_nam.position.distance_to(Vector3(-11,0,-25)) > .8, "Nam patrols with no sight or sound")
	var patrol_reached := await _closest_approach(Vector3(7,0,-15.6), 1200)
	print("Patrol from south yard to core closest: ",patrol_reached)
	_check(patrol_reached < .90, "patrol crosses the old courtyard entrance")

	var spawn := Vector3(0,0,-16)
	for destination in [Vector3(-96,0,-30), Vector3(96,0,-30),Vector3(-96,0,29),Vector3(96,0,29),Vector3(0,0,-94)]:
		var path := NavigationServer3D.map_get_path(_map, spawn, destination, true)
		_check(path.size()>1 and path[-1].distance_to(destination) < .55, "route from core to "+str(destination))
	var outside := NavigationServer3D.map_get_closest_point(_map, Vector3(0,0,-99))
	_check(outside.z > -96, "NavMesh ends inside locked gate")

	var target := Vector3(96,.03,-28)
	await _place_nam(Vector3(102, .02, -29), -PI / 2)
	_player.position = target
	await _frames(2)
	_check(not _nam.can_see_player(), "lab side wall blocks player sight")
	_player.position = Vector3(71,.03,70)
	_nam.notify_sound_event(target, 15)
	_check(_nam.current_state == CampusNamAI.State.INVESTIGATE, "heard sound enters investigate")
	var best := await _closest_approach(target, 420)
	print("Lab detour closest: ", best, " ending at ",_nam.position)
	_check(best < 1.10, "Nam goes around lab wall and enters through a door")

	await _place_nam(Vector3(-97, .03, 77), PI)
	target = Vector3(-97,2.32,65)
	_nam.notify_sound_event(target, 28)
	best = await _closest_approach(target, 350)
	print("Stair approach closest: ",best)
	_check(best < 1.05, "Nam climbs the terrace stairs")

	await _place_nam(Vector3(92,.03,-66), 0)
	target = Vector3(92,0,-58)
	_nam.notify_sound_event(target, 18)
	await _frames(20)
	var prop := _add_blocker(Vector3(92,.38,-62.25), Vector3(2.1,.86,1.2))
	best = await _closest_approach(target, 340)
	print("Unbaked low obstacle closest: ",best)
	_check(best < 1.15, "whiskers steer Nam around unbaked low furniture")
	prop.queue_free()

	var held := Vector3(92,.03,-74)
	var blockers := [
		_add_blocker(held+Vector3(.52,.75,0),Vector3(.12,1.5,1.25)),
		_add_blocker(held+Vector3(-.52,.75,0),Vector3(.12,1.5,1.25)),
		_add_blocker(held+Vector3(0,.75,.52),Vector3(1.25,1.5,.12)),
		_add_blocker(held+Vector3(0,.75,-.52),Vector3(1.25,1.5,.12))
	]
	await _place_nam(held, 0)
	target = Vector3(92,0,-70)
	_nam.notify_sound_event(target, 18)
	await _frames(130)
	_check(_nam._failed_recoveries > 0 and _nam.position.distance_to(held) < .4, "blocked capsule replans after 1.7 seconds without teleporting")
	for blocker: Node3D in blockers:
		blocker.queue_free()
	best = await _closest_approach(target, 180)
	_check(best < 1.05, "Nam resumes when the blockage is removed")

	await _place_nam(Vector3(101.8,.03,-31), 0)
	_nam.set_physics_process(true)
	_player.position = Vector3(101.8,.03,-26.0)
	await _frames(28)
	_check(_nam.current_state == CampusNamAI.State.CHASE, "visible target enters chase after reaction delay")
	var memory := _nam.last_seen_pos
	_player.position = Vector3(96,.03,-26.0)
	await _frames(94)
	_check(_nam.current_state == CampusNamAI.State.SEARCH, "losing visible target enters search")
	_check(_nam.last_seen_pos.distance_to(memory) < .15, "search remembers visible position only")
	_player.position = Vector3(71,.03,70)
	await _frames(720)
	_check(_nam.current_state == CampusNamAI.State.PATROL, "search expires back to patrol")

	await _place_nam(Vector3(92,.03, -83), 0)
	_player.set_physics_process(true)
	_player.position = Vector3(92,.03,-82.17)
	var captured: Array[Node3D] = []
	_nam.player_caught.connect(func(victim: Node3D): captured.append(victim))
	await _frames(65)
	var dialog := _campus.get_node("Overlay/CaughtDialog") as ConfirmationDialog
	_check(captured.size()==1 and captured[0]==_player and dialog.visible, "LOS capture opens game-over once")
	_check(not _player.is_physics_processing(), "game-over disables movement")
	var bare := CampusNamAI.new()
	bare.player_path = ^"../MissingPlayer"
	bare.position = Vector3(82,.2,-89)
	_campus.add_child(bare)
	_check(bare.get_node_or_null("NavigationAgent3D") != null and bare.get_node_or_null("Sight") != null and not bare.can_see_player(),
		"standalone AI safely initializes missing children and player")
	bare.queue_free()
	if dialog.visible:
		dialog.confirmed.emit()
		await _frames(7)
		_check(is_instance_valid(current_scene) and current_scene != _campus, "retry rebuilds the campus")
	print("PHASE 2: ","PASS" if _failures.is_empty() else "FAIL")
	quit(0 if _failures.is_empty() else 1)


func _place_nam(point: Vector3, angle: float) -> void:
	_nam.set_physics_process(false)
	_nam.global_position = point
	_nam.rotation.y = angle
	_nam.velocity = Vector3.ZERO
	_nam._planar = Vector3.ZERO
	_nam._safe_planar = Vector3.ZERO
	_nam._has_sight = false
	_nam._seen_seconds = 0
	_nam._vision_wait = 0
	_nam._last_route_goal = Vector3.INF
	_nam._route_wait = 0
	_nam._escape_time = 0
	_nam._progress_origin = point
	_nam.current_state = CampusNamAI.State.IDLE
	_nam.state_timer = 90
	await _frames(3)
	_nam.set_physics_process(true)


func _test_sprint_touch() -> void:
	var touch := _player.get_node("TouchController") as CampusTouchController
	var button := _campus.get_node("Overlay/SafeMargins/Stack/Actions/Sprint") as Button
	var event := InputEventScreenTouch.new()
	event.index = 5
	event.pressed = true
	event.position = button.get_global_rect().get_center()
	touch.joy_touch_index = 3
	touch.look_touch_index = 4
	touch._input(event)
	_check(touch.sprint_touch_index == 5 and touch.joy_touch_index == 3 and touch.look_touch_index == 4,
		"sprint accepts a separate mobile finger")
	event.pressed = false
	touch._input(event)
	_check(touch.sprint_touch_index == -1 and touch.joy_touch_index == 3, "sprint release retains joystick")
	touch._release(3)
	touch._release(4)


func _closest_approach(goal: Vector3, frames: int) -> float:
	var best := INF
	for i in frames:
		await physics_frame
		best = minf(best, _nam.global_position.distance_to(goal))
		if best < .72:
			break
	return best


func _add_blocker(at: Vector3, size: Vector3) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.position = at
	var collider := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = size
	collider.shape = box
	body.add_child(collider)
	_campus.add_child(body)
	return body


func _frames(count: int) -> void:
	for i in count:
		await physics_frame


func _check(ok: bool, explanation: String) -> void:
	if not ok:
		_failures.append(explanation)
		printerr("FAIL: ",explanation)
