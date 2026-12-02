extends SceneTree

const MENU := "res://scenes/levels/MainMenu3D.tscn"
var failures: Array[String] = []


func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	_check(ProjectSettings.get_setting("rendering/renderer/rendering_method") == "gl_compatibility", "desktop renderer")
	_check(ProjectSettings.get_setting("rendering/renderer/rendering_method.mobile") == "gl_compatibility", "mobile renderer")
	_check(ProjectSettings.get_setting("rendering/textures/vram_compression/import_etc2_astc"), "mobile compression")
	_check(change_scene_to_file(MENU) == OK, "main scene can be loaded")
	await process_frame
	await process_frame
	var start := current_scene.get_node("SafeMargins/Center/Content/Start") as Button
	start.pressed.emit()
	var elapsed := Time.get_ticks_msec()
	while current_scene == null or current_scene.name != "SchoolCampus":
		await process_frame
		if Time.get_ticks_msec() - elapsed > 8000:
			_check(false, "normal threaded menu-to-campus flow")
			quit(1)
			return
	for i in range(56):
		await physics_frame
	var campus := current_scene as Node3D
	var player := campus.get_node("An") as CharacterBody3D
	var space := campus.get_world_3d().direct_space_state
	_check(player.is_on_floor(), "player initial spawn on original school floor")
	_check(campus.get_viewport().get_camera_3d() != null, "active 3D camera")
	_check(player.collision_layer == 2 and player.collision_mask == 1, "player Layer 2/Mask 1")
	_check(_colored_model(campus.get_node("SchoolOriginal")), "school imports its authored palette")
	_check(_colored_model(player.get_node("Model")), "An imports her authored palette")
	_check(_colored_model(campus.get_node("NamChenXi/Model")), "Nam imports his authored palette")
	_test_touch(player.get_node("TouchController"))

	for z in [CampusLayout.SOUTH, CampusLayout.NORTH]:
		for x in range(-104, 105):
			_check(_blocked(space, Vector3(x, 1, z-1), Vector3(x, 1, z+1)),
				"horizontal perimeter at %s,%s" % [x,z])
	for x in [CampusLayout.WEST, CampusLayout.EAST]:
		for z in range(-96, 101):
			_check(_blocked(space, Vector3(x-1, 1, z), Vector3(x+1, 1, z)),
				"side perimeter at %s,%s" % [x,z])
	var gate := campus.get_node("Expansion/MainGateLocked") as StaticBody3D
	_check(gate.collision_layer == 1 and gate.collision_mask == 0 and gate.find_children("*", "CollisionShape3D", false, false).size() == 1, "locked gate has collision")
	var reachable := _ground_routes(space)
	for destination in [Vector2i(0,-94), Vector2i(-96,-30), Vector2i(96,-30),
			Vector2i(-96,28), Vector2i(96,28)]:
		_check(reachable.has(destination), "path from schoolyard to %s" % destination)
	for x in [-96,96]:
		for z in [-30,29]:
			var center := Vector3(x, 1, z)
			_check(not _blocked(space, center+Vector3(0,0,7), center-Vector3(0,0,7)), "room has two open entries %s" % center)
			_check(_blocked(space, center, center+Vector3(5,0,0)), "room side wall %s" % center)
			_check(_blocked(space, center, center+Vector3.UP*3), "room roof %s" % center)

	var pickup_root := campus.get_node("Pickups")
	_check(pickup_root.get_child_count() == 18, "all 18 authored item IDs are present")
	for node: Area3D in pickup_root.get_children():
		var p := node.global_position
		var ray := PhysicsRayQueryParameters3D.create(p,p-Vector3.UP*.15,1)
		var hit := space.intersect_ray(ray)
		_check(not hit.is_empty() and absf(hit.position.y-p.y+.097) < .012, "item support %s" % node.name)
		_check(node.collision_layer == 4 and node.collision_mask == 2, "pickup Layer 3/Mask 2")

	player.set_physics_process(false)
	var tape := pickup_root.get_node("v34_pk_tape2_west2f") as Area3D
	player.global_position = tape.global_position + Vector3(0,-.09,-.45)
	for i in range(4):
		await physics_frame
	player.emit_signal("interact_requested")
	var items := campus.get_node("WorldItemPickupSystem")
	_check(items.collected_pickup_ids.has(&"v34_pk_tape2_west2f") or
		items.collected_pickup_ids.has("v34_pk_tape2_west2f"), "interaction collects supported pickup")
	_check(not items.collect_pickup("v34_pk_tape2_west2f","VOICE_TAPE_2",1), "stable ID prevents duplicate pickup")
	var entry := Vector3(-97, .04, 75.1)
	player.global_position = entry
	var max_height := 0.0
	for i in range(150):
		await physics_frame
		player.velocity = Vector3(0,-.5,-5.5)
		player.move_and_slide()
		max_height = maxf(max_height, player.global_position.y)
	_check(max_height > 2.2 and player.global_position.z < 63, "player climbs north stairs onto terrace")
	player.global_position = Vector3(0,.03,CampusLayout.SOUTH+1)
	for i in range(16):
		await physics_frame
		player.velocity = Vector3(0,-.5,-13)
		player.move_and_slide()
	_check(player.global_position.z > CampusLayout.SOUTH+.4, "sprint capsule stopped by gate")
	player.global_position = Vector3(96,.04,-22)
	for i in range(165):
		await physics_frame
		player.velocity = Vector3(0,-.5,-6)
		player.move_and_slide()
	_check(player.global_position.z < -37, "player walks through both laboratory doors")
	print("PHASE 1: ", "PASS" if failures.is_empty() else "FAIL")
	quit(0 if failures.is_empty() else 1)


func _colored_model(root_node: Node) -> bool:
	var meshes := root_node.find_children("*", "MeshInstance3D", true, false)
	if root_node is MeshInstance3D:
		meshes.push_front(root_node)
	if meshes.is_empty():
		return false
	for node in meshes:
		var model := node as MeshInstance3D
		for i in model.mesh.get_surface_count():
			var material := model.get_active_material(i) as StandardMaterial3D
			if material == null or not material.vertex_color_use_as_albedo:
				return false
	return true


func _blocked(space: PhysicsDirectSpaceState3D, origin: Vector3, target: Vector3) -> bool:
	return not space.intersect_ray(PhysicsRayQueryParameters3D.create(origin, target, 1)).is_empty()


func _ground_routes(space: PhysicsDirectSpaceState3D) -> Dictionary:
	var seed := Vector2i(0,-16)
	var queue: Array[Vector2i] = [seed]
	var reached: Dictionary = {seed: true}
	var head := 0
	while head < queue.size():
		var start := queue[head]
		head += 1
		for direction in [Vector2i(2,0), Vector2i(-2,0), Vector2i(0,2), Vector2i(0,-2)]:
			var target: Vector2i = start + direction
			if reached.has(target) or absi(target.x) > 104 or target.y < -94 or target.y > 98:
				continue
			var from := Vector3(start.x,.54,start.y)
			var to := Vector3(target.x,.54,target.y)
			var shoulder := Vector3(direction.y * .16,0,-direction.x * .16)
			if _blocked(space,from,to) or _blocked(space,from+shoulder,to+shoulder) or _blocked(space,from-shoulder,to-shoulder):
				continue
			reached[target] = true
			queue.append(target)
	return reached


func _test_touch(controller: CampusTouchController) -> void:
	var width := root.get_visible_rect().size.x
	var left := InputEventScreenTouch.new()
	left.pressed = true
	left.index = 7
	left.position = Vector2(width*.25, 350)
	controller._unhandled_input(left)
	var right := InputEventScreenTouch.new()
	right.pressed = true
	right.index = 8
	right.position = Vector2(width*.77, 350)
	controller._unhandled_input(right)
	var drag := InputEventScreenDrag.new()
	drag.index = left.index
	drag.position = left.position - Vector2(0,84)
	controller._unhandled_input(drag)
	_check(controller.joy_vector.y < -.95 and controller.look_touch_index == 8, "touch movement and look have independent indices")
	left.pressed = false
	controller._input(left)
	_check(controller.joy_vector == Vector2.ZERO and controller.look_touch_index == 8, "releasing joystick keeps look touch")
	right.pressed = false
	controller._input(right)


func _check(ok: bool, label: String) -> void:
	if not ok:
		failures.append(label)
		printerr("FAIL: ", label)
