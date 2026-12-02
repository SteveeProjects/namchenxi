extends Node
class_name CampusTouchController
# V22 Independent Touch Index Controller for Godot 4 Mobile (Android / iOS / Web)
# Tracks joy_touch_index, look_touch_index, and sprint_touch_index independently.

var joy_touch_index: int = -1
var look_touch_index: int = -1
var sprint_touch_index: int = -1
var joy_vector: Vector2 = Vector2.ZERO
var joy_origin: Vector2 = Vector2.ZERO
var sprint_area: Control
var interact_area: Control
var _interact_index := -1

signal look_delta(motion: Vector2)
signal interact_tapped


static func uses_touch_ui() -> bool:
	return OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios") \
		or (OS.has_feature("web") and DisplayServer.is_touchscreen_available())


static func hud_density(view_size: Vector2) -> float:
	return maxf(1.0, minf(view_size.x, view_size.y)/640.0) if uses_touch_ui() or view_size.y > view_size.x else 1.0


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if not event.pressed or event.canceled:
			_release(event.index)
			return
		var width := get_viewport().get_visible_rect().size.x
		if event.position.x < width * 0.43 and joy_touch_index == -1:
			joy_touch_index = event.index
			joy_origin = event.position
		elif event.position.x >= width * 0.43 and look_touch_index == -1:
			look_touch_index = event.index
	elif event is InputEventScreenDrag:
		if event.index == joy_touch_index:
			joy_vector = ((event.position - joy_origin) / 84.0).limit_length()
		elif event.index == look_touch_index:
			look_delta.emit(event.relative)


func _input(event: InputEvent) -> void:
	if not event is InputEventScreenTouch:
		return
	if not event.pressed or event.canceled:
		var released_sprint: bool = event.index == sprint_touch_index
		var released_interact: bool = event.index == _interact_index
		_release(event.index)
		if released_sprint or released_interact:
			get_viewport().set_input_as_handled()
		if released_interact and not event.canceled and _inside(interact_area, event.position):
			interact_tapped.emit()
		return
	if _inside(sprint_area, event.position):
		if sprint_touch_index == -1:
			sprint_touch_index = event.index
		get_viewport().set_input_as_handled()
	elif _inside(interact_area, event.position) and (joy_touch_index >= 0 or look_touch_index >= 0 or sprint_touch_index >= 0):
		# A secondary finger does not generate the GUI's emulated mouse click.
		if _interact_index < 0:
			_interact_index = event.index
		get_viewport().set_input_as_handled()


func _inside(area: Control, point: Vector2) -> bool:
	return is_instance_valid(area) and area.is_visible_in_tree() and area.get_global_rect().has_point(point)


func reset_gestures() -> void:
	joy_touch_index = -1
	look_touch_index = -1
	sprint_touch_index = -1
	_interact_index = -1
	joy_vector = Vector2.ZERO


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		reset_gestures()


func _release(touch_index: int) -> void:
	if touch_index == joy_touch_index:
		joy_touch_index = -1
		joy_vector = Vector2.ZERO
	if touch_index == look_touch_index:
		look_touch_index = -1
	if touch_index == sprint_touch_index:
		sprint_touch_index = -1
	if touch_index == _interact_index:
		_interact_index = -1
