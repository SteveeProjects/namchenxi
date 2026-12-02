extends SceneTree

const CAMPUS := "res://scenes/levels/SchoolCampus.tscn"
var _campus: Node3D
var _player: CampusPlayer
var _ui: MissionInterface
var _manager: PuzzleManager
var _nam: CampusNamAI
var _failures: Array[String] = []


func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	if change_scene_to_file(CAMPUS) != OK:
		quit(1)
		return
	await process_frame
	await process_frame
	_campus = current_scene as Node3D
	_player = _campus.get_node("An")
	_nam = _campus.get_node("NamChenXi")
	_ui = _campus.get_node("Overlay/MissionInterface")
	_manager = _campus.get_node("PuzzleManager")
	var sequence: Array[StringName] = []
	_manager.puzzle_completed.connect(func(id: StringName): sequence.append(id))
	for i in 10:
		await physics_frame
	var agent := _nam.get_node("NavigationAgent3D") as NavigationAgent3D
	var nav := agent.get_navigation_map()
	for i in 600:
		if not NavigationServer3D.map_get_path(nav, Vector3(0,0,-16), Vector3(96,0,-30), true).is_empty():
			break
		await physics_frame
	_check(NavigationServer3D.map_get_iteration_id(nav) > 0, "navigation map synchronized")

	_check(_ui._hint.text.contains("0/3"), "new player sees clue progress")
	await _visit(&"briefing", true)
	_check(paused and not _nam.can_process() and not _player.can_process(), "briefing pauses gameplay and AI")
	_ui.close()
	_check(not paused and _player.touch.joy_vector == Vector2.ZERO, "briefing restores controls without a held gesture")
	_nam.process_mode = Node.PROCESS_MODE_DISABLED
	_player.set_physics_process(false)

	await _visit(&"keypad")
	for digit in ["2","5","7"]:
		_press("Key"+digit)
	_press("Submit")
	_check(not _manager.solved.has(&"keypad") and _ui._feedback.text.contains("ba hồ sơ"), "correct digits need the three discovered clues")
	_ui.close()
	for id in [&"clue_library", &"clue_lab", &"clue_gym"]:
		await _visit(id)
		_check(_ui._content.get_node("Note").text.contains("Năm"), "read clue in the map: "+String(id))
		_ui.close()
	_check(_ui._hint.text.contains("3/3"), "objective updates after last clue")

	await _visit(&"keypad")
	await _layout_sweep()
	await _click(_ui._widgets["Key1"], true)
	_check(_ui._code == "1", "real pointer input reaches keypad while gameplay is paused")
	_press("Erase")
	for digit in ["7","5","2"]:
		_press("Key"+digit)
	_press("Submit")
	_check(not _manager.solved.has(&"keypad") and _ui._feedback.text.contains("Mã sai"), "wrong clue order is rejected")
	for i in 3:
		_press("Erase")
	for digit in ["2","5","7"]:
		_press("Key"+digit)
	_press("Submit")
	_check(_manager.solved.has(&"keypad") and _ui._hint.text.contains("Cầu chì 0/3"), "solving keypad unlocks fuse objective")
	_check(not _campus.get_node("PuzzleStations/ElectricLocker/Door").visible, "electric locker opens visually")
	_ui.close()

	await _visit(&"power")
	_press("Install")
	_check(not _manager.fuses_installed and _ui._feedback.text.contains("thiếu 3"), "circuit checks actual fuse inventory")
	_ui.close()
	for id in [&"fuse_admin", &"fuse_library", &"fuse_gym"]:
		await _visit(id)
		_check(not paused and _manager.collected.has(id), "fuse gets picked in world: "+String(id))
	_check(_ui._hint.text.contains("Cầu chì 3/3"), "fuse tracker advances")

	await _visit(&"power")
	_press("Install")
	_press("Switch_pump")
	_press("Switch_light")
	_check(_manager.switches.is_empty() and _manager.fuses_installed, "wrong switch resets sequence and retains installed fuses")
	for branch in ["pump","fan","light"]:
		_press("Switch_"+branch)
	_check(_manager.solved.has(&"power") and _ui._hint.text.contains("Hiện vật 0/3"), "power reveals relic objective")
	_ui.close()
	for id in [&"item_library", &"item_lab", &"item_gym"]:
		await _visit(id)
		_check(not paused and _manager.collected.has(id), "relic gets picked in world: "+String(id))

	await _visit(&"placement")
	for slot in ["Slot0","Slot1","Slot2"]:
		_press(slot)
	_press("ConfirmSlots")
	_check(not _manager.solved.has(&"placement"), "incorrect placement leaves the gate locked")
	_check(_manager.slots[0] != _manager.slots[1] and _manager.slots[1] != _manager.slots[2], "relic cannot occupy multiple slots")
	_press("ClearSlots")
	for i in 3:
		_press("Slot0")
	_press("Slot1")
	_press("Slot2")
	_press("ConfirmSlots")
	_manager.submit_placement()
	_check(sequence == [&"keypad", &"power", &"placement"], "three completion signals fire exactly once in order")
	_check(_ui._hint.text.contains("sân Nam"), "quest points to unlocked gate")
	_ui.close()
	for i in 40:
		await physics_frame
	var gate := _campus.get_node("Expansion/MainGateLocked")
	var collision := gate.find_children("*", "CollisionShape3D", false, false)[0] as CollisionShape3D
	_check(collision.disabled and gate.get_node("LeftLeaf").rotation.y > 1.45, "gate opens physically and visibly")
	_player.global_position = Vector3(0,.02,-94.6)
	for i in 46:
		await physics_frame
		if paused:
			break
		_player.velocity = Vector3(0,-.50,-4.6)
		_player.move_and_slide()
	await process_frame
	_check(_manager.solved.has(&"escape") and paused and _ui._heading.text.contains("rời khỏi"), "walking through gate triggers escape")
	_campus._player_caught(_player)
	_check(not _campus.get_node("Overlay/CaughtDialog").visible, "a late capture cannot override escape")
	_ui.close()
	await process_frame
	await process_frame
	_check(not paused and current_scene.name == "MainMenu3D", "leaving ending returns to active menu")
	print("PHASE 3: ", "PASS" if _failures.is_empty() else "FAIL")
	quit(0 if _failures.is_empty() else 1)


func _visit(id: StringName, secondary_touch := false) -> void:
	var station: PuzzleStation
	for node in _campus.get_node("PuzzleStations").get_children():
		if node is PuzzleStation and node.station_id == id:
			station = node
			break
	_check(station != null and station.visible, "world station present: "+String(id))
	var space := _campus.get_world_3d().direct_space_state
	var agent := _nam.get_node("NavigationAgent3D") as NavigationAgent3D
	var navigation := agent.get_navigation_map()
	var target := station.interaction_point()
	var approached := false
	var route_probes := []
	for offset in [Vector3(0,0,.68), Vector3(0,0,-.68),Vector3(-.68,0,0),Vector3(.68,0,0),Vector3(-1.58,0,0)]:
		var foot: Vector3 = station.global_position+offset
		var floor_hit := space.intersect_ray(PhysicsRayQueryParameters3D.create(foot+Vector3.UP*.32,foot-Vector3.UP*.31,1))
		if floor_hit.is_empty():
			continue
		foot.y = floor_hit.position.y+.03
		var eye := foot+Vector3.UP*1.27
		var route := NavigationServer3D.map_get_path(navigation, Vector3(0,0,-16), foot, true)
		route_probes.append([foot,route.size(),route[-1] if not route.is_empty() else Vector3.ZERO])
		if route.is_empty() or route[-1].distance_to(foot) > .65:
			continue
		if not space.intersect_ray(PhysicsRayQueryParameters3D.create(eye,target,1)).is_empty():
			continue
		if _campus._near_station(eye,1.94,space) != station:
			continue
		_player.global_position=foot
		approached=true
		break
	_check(approached,"reachable station has visible approach: "+String(id)+(" "+str(route_probes) if not approached else ""))
	var button := _campus.get_node("Overlay/SafeMargins/Stack/Actions/Interact") as Button
	if secondary_touch:
		_player.touch.joy_touch_index = 1
		_player.touch.joy_vector = Vector2(.4, .2)
		var event := InputEventScreenTouch.new()
		event.index = 2
		event.position = button.get_global_rect().get_center()
		event.pressed = true
		_player.touch._input(event)
		event.pressed = false
		_player.touch._input(event)
	else:
		button.pressed.emit()
	await process_frame


func _layout_sweep() -> void:
	var original := root.size
	var scale_size := root.content_scale_size
	_ui._toggle_details()
	_check(not _ui._details.visible, "mission tracker can collapse")
	_ui._toggle_details()
	root.content_scale_size = Vector2i.ZERO
	for viewport in [Vector2i(1280,720),Vector2i(640,360),Vector2i(390,720)]:
		root.size = viewport
		await process_frame
		await process_frame
		var actual := Rect2(Vector2.ZERO,root.get_visible_rect().size)
		_check(actual.encloses(_ui._card.get_global_rect()), "responsive puzzle fits "+str(actual.size))
		_check(actual.encloses(_ui._close.get_global_rect()) and _ui._close.size.y>=100, "close visible and touch-sized")
		_check(_ui._scroll.size.y > 55, "puzzle still has usable scroll area")
		_check(actual.encloses(_ui._objective.get_global_rect()), "tracker stays in viewport")
	# Exercise a real logical portrait size used by the stretch/expand setting.
	root.size = Vector2i(1280,2360)
	await process_frame
	await process_frame
	_check(_ui._close.size.y >= 185, "portrait touch targets grow with the scale factor")
	root.size = original
	root.content_scale_size = scale_size
	await process_frame


func _click(button: Button, in_scroll: bool) -> void:
	if in_scroll:
		_ui._scroll.ensure_control_visible(button)
	await process_frame
	var point := button.get_global_rect().get_center()
	for pressed in [true,false]:
		var event := InputEventMouseButton.new()
		event.position = point
		event.global_position = point
		event.button_index = MOUSE_BUTTON_LEFT
		event.pressed = pressed
		root.push_input(event, true)
		await process_frame


func _press(name: String) -> void:
	var button: Button = _ui._widgets.get(name)
	_check(button != null and not button.disabled, "usable puzzle button "+name)
	if button != null and not button.disabled:
		button.pressed.emit()


func _check(ok: bool, explanation: String) -> void:
	if not ok:
		_failures.append(explanation)
		printerr("FAIL: ", explanation)
