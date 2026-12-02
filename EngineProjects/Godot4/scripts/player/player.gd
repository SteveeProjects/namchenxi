extends CharacterBody3D
class_name CampusPlayer

signal interact_requested
signal footstep(origin: Vector3, radius: float)

const WALK_SPEED := 4.6
const RUN_SPEED := 6.7
var _touch_sprint := false
var _step_distance := 0.0

@onready var view: Node3D = get_node_or_null("View") as Node3D
@onready var model: Node3D = get_node_or_null("Model") as Node3D
@onready var touch: CampusTouchController = get_node_or_null("TouchController") as CampusTouchController


func _ready() -> void:
	if touch:
		touch.look_delta.connect(_look)
		touch.interact_tapped.connect(func(): interact_requested.emit())


func _physics_process(delta: float) -> void:
	var keys := Vector2(
		float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)),
		float(Input.is_physical_key_pressed(KEY_S)) - float(Input.is_physical_key_pressed(KEY_W))
	)
	var input := (keys + (touch.joy_vector if touch else Vector2.ZERO)).limit_length()
	var sprinting := _touch_sprint or (touch != null and touch.sprint_touch_index >= 0) or Input.is_physical_key_pressed(KEY_SHIFT)
	var speed := RUN_SPEED if sprinting else WALK_SPEED
	var direction := Basis(Vector3.UP, view.rotation.y if view else 0.0) * Vector3(input.x, 0, input.y)
	velocity.x = direction.x * speed
	velocity.z = direction.z * speed
	if model and direction.length_squared() > 0.02:
		model.rotation.y = lerp_angle(model.rotation.y, atan2(direction.x, direction.z), minf(1, delta * 14))
	velocity.y = -0.5 if is_on_floor() else maxf(-26, velocity.y - 18 * delta)
	move_and_slide()
	if is_on_floor() and input.length_squared() > .07:
		var motion := get_position_delta()
		_step_distance += Vector2(motion.x, motion.z).length()
		if _step_distance >= (1.42 if sprinting else 1.64):
			_step_distance = 0
			footstep.emit(global_position, 11.5 if sprinting else 4.0)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.physical_keycode == KEY_E:
		interact_requested.emit()
	elif event is InputEventMouseMotion and event.device != InputEvent.DEVICE_ID_EMULATION:
		if event.button_mask & MOUSE_BUTTON_MASK_LEFT:
			_look(event.relative)


func _look(motion: Vector2) -> void:
	if view == null:
		return
	view.rotation.y = wrapf(view.rotation.y - motion.x * 0.004, -PI, PI)
	view.rotation.x = clampf(view.rotation.x - motion.y * 0.004, -1.05, 0.44)


func set_touch_sprint(active: bool) -> void:
	_touch_sprint = active


func bind_sprint_area(area: Control) -> void:
	if touch:
		touch.sprint_area = area


func bind_interact_area(area: Control) -> void:
	if touch:
		touch.interact_area = area


func clear_motion_inputs() -> void:
	_touch_sprint = false
	velocity = Vector3.ZERO
	if touch:
		touch.reset_gestures()


func stop_input_for_capture() -> void:
	set_physics_process(false)
	set_process_unhandled_input(false)
	if touch:
		touch.set_process_input(false)
		touch.set_process_unhandled_input(false)
	clear_motion_inputs()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		_touch_sprint = false
