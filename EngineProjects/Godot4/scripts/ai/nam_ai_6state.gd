extends CharacterBody3D
class_name CampusNamAI

enum State { IDLE, PATROL, INVESTIGATE, SEARCH, CHASE, RETURN_TO_PATROL }
enum Difficulty { EASY, NORMAL, HARD }

signal player_caught(player: Node3D)

const WORLD_MASK := 1
const ROUTE_INTERVAL := .20
const VISION_INTERVAL := .10
const STUCK_SECONDS := 1.7
const VIEW_DOT := .51
const CAPTURE_DISTANCE := .88

@export var current_state: State = State.PATROL
@export var difficulty: Difficulty = Difficulty.NORMAL
@export var patrol_points: Array[Node3D] = []
@export var player_path: NodePath = ^"../An"

var search_queue: Array[Vector3] = []
var last_seen_pos: Vector3 = Vector3.ZERO
var state_timer: float = 0.0

var _agent: NavigationAgent3D
var _vision: RayCast3D
var _front: RayCast3D
var _low: RayCast3D
var _left: RayCast3D
var _right: RayCast3D
var _player: Node3D
var _patrol_index := 0
var _route_wait := 0.0
var _vision_wait := 0.0
var _last_route_goal := Vector3.INF
var _investigate_at := Vector3.ZERO
var _seen_seconds := 0.0
var _lost_seconds := 0.0
var _has_sight := false
var _capture_seconds := 0.0
var _caught := false
var _safe_planar := Vector3.ZERO
var _planar := Vector3.ZERO
var _progress_origin := Vector3.ZERO
var _stuck_time := 0.0
var _turn_preference := 1.0
var _blocked_time := 0.0
var _escape_heading := Vector3.ZERO
var _escape_time := 0.0
var _failed_recoveries := 0


func _ready() -> void:
	_player = get_node_or_null(player_path) as Node3D
	_agent = get_node_or_null("NavigationAgent3D") as NavigationAgent3D
	if _agent == null:
		_agent = NavigationAgent3D.new()
		_agent.name = "NavigationAgent3D"
		add_child(_agent)
	_agent.radius = .34
	_agent.height = 1.72
	_agent.max_speed = 6.3
	_agent.path_desired_distance = .32
	_agent.target_desired_distance = .48
	_agent.path_max_distance = 1.6
	_agent.avoidance_enabled = true
	_agent.velocity_computed.connect(_on_velocity_computed)
	_vision = _sensor("Sight", 1.56)
	_front = _sensor("Front", .85)
	_low = _sensor("Low", .24)
	_left = _sensor("FrontLeft", .60)
	_right = _sensor("FrontRight", .60)
	_progress_origin = global_position
	if not find_children("*", "CollisionShape3D", false, false).size():
		var capsule := CapsuleShape3D.new()
		capsule.radius = .33
		capsule.height = 1.72
		var shape := CollisionShape3D.new()
		shape.shape = capsule
		shape.position.y = .86
		add_child(shape)


func _sensor(node_name: String, height: float) -> RayCast3D:
	var ray := get_node_or_null(NodePath(node_name)) as RayCast3D
	if ray == null:
		ray = RayCast3D.new()
		ray.name = node_name
		add_child(ray)
	ray.position.y = height
	ray.collision_mask = WORLD_MASK
	ray.enabled = false # Explicit casts run only when the sample is needed.
	ray.add_exception(self)
	return ray


func notify_sound_event(origin: Vector3, base_radius: float) -> void:
	if _caught or current_state == State.CHASE or not is_instance_valid(_vision):
		return
	var mult := 1.22 if difficulty == Difficulty.HARD else (0.80 if difficulty == Difficulty.EASY else 1.0)
	var distance := global_position.distance_to(origin)
	var radius := base_radius * mult
	if distance > radius:
		return
	if _cast(_vision, origin + Vector3.UP) < 1.0:
		radius *= .64
	if distance <= radius:
		_investigate_at = origin
		_change_state(State.INVESTIGATE)
		state_timer = clampf(7 + distance / 1.7, 8, 18)


func enter_smart_search(center_pos: Vector3) -> void:
	_change_state(State.SEARCH)
	search_queue.clear()
	if not is_instance_valid(_agent):
		return
	var map := _agent.get_navigation_map()
	for offset in [Vector3.ZERO, Vector3(1.9,0,2.4), Vector3(-2.4,0,1.2), Vector3(0,0,-2.8)]:
		var probe: Vector3 = center_pos + offset
		var point := NavigationServer3D.map_get_closest_point(map, probe)
		if point.distance_to(probe) < .85:
			search_queue.append(point)
	state_timer = 11.0


func _physics_process(delta: float) -> void:
	if _caught:
		return
	if NavigationServer3D.map_get_iteration_id(_agent.get_navigation_map()) == 0:
		_move(Vector3.ZERO, delta)
		return
	_update_vision(delta)
	if _caught:
		return
	var goal := _state_goal(delta)
	_route_wait -= delta
	var desired := Vector3.ZERO
	if goal.is_finite():
		var goal_change := .18 if current_state == State.CHASE and goal.distance_to(global_position) < 2 else .48
		if _route_wait <= 0 and goal.distance_to(_last_route_goal) > goal_change:
			_last_route_goal = goal
			_agent.target_position = goal
			_route_wait = ROUTE_INTERVAL
		var waypoint := _agent.get_next_path_position()
		if not _agent.is_navigation_finished() or _escape_time > 0:
			var offset := _flat(waypoint - global_position)
			desired = _steer(offset.normalized(), offset.length(), delta) * _speed()
		_check_progress(goal, delta)
	else:
		_stuck_time = 0
		_progress_origin = global_position
	var rate := 8.5 if desired.length_squared() > 0.01 else 13.0
	_planar = _planar.move_toward(desired, rate * delta)
	if desired.is_zero_approx() and _blocked_time > .16:
		_planar = Vector3.ZERO
	_agent.velocity = _planar
	var applied := _safe_planar.limit_length(_planar.length()) if _agent.avoidance_enabled else _planar
	_move(applied, delta)


func _update_vision(delta: float) -> void:
	_vision_wait -= delta
	if _vision_wait <= 0:
		_has_sight = can_see_player()
		_vision_wait = VISION_INTERVAL if is_instance_valid(_player) and global_position.distance_to(_player.global_position) < 25 else .24
		if _has_sight:
			last_seen_pos = _player.global_position
	if _has_sight and is_instance_valid(_player):
		_lost_seconds = 0
		_seen_seconds += delta
		if _seen_seconds >= .32:
			_change_state(State.CHASE)
	else:
		_lost_seconds += delta
		_seen_seconds = maxf(0, _seen_seconds - delta * 1.5)
		if current_state == State.CHASE and _lost_seconds >= 1.35:
			enter_smart_search(last_seen_pos)
	if current_state != State.CHASE or not _has_sight or not is_instance_valid(_player):
		_capture_seconds = 0
		return
	if global_position.distance_to(_player.global_position) > CAPTURE_DISTANCE:
		_capture_seconds = 0
		return
	_capture_seconds += delta
	if _capture_seconds >= .24 and can_see_player():
		_caught = true
		velocity = Vector3.ZERO
		_agent.avoidance_enabled = false
		player_caught.emit(_player)


func can_see_player() -> bool:
	if not is_instance_valid(_player) or not is_instance_valid(_vision):
		return false
	var target := _player.global_position + Vector3.UP * 1.24
	var offset := target - _vision.global_position
	var range_limit := 19.0 if difficulty == Difficulty.HARD else (13.5 if difficulty == Difficulty.EASY else 16.0)
	if offset.length_squared() > range_limit * range_limit:
		return false
	if absf(offset.y) > 4.2 or _forward().dot(_flat(offset).normalized()) < VIEW_DOT:
		return false
	return _cast(_vision, target) >= 1.0 or _cast(_vision, target - Vector3.UP * .47) >= 1.0


func _state_goal(delta: float) -> Vector3:
	state_timer -= delta
	match current_state:
		State.CHASE:
			return last_seen_pos
		State.INVESTIGATE:
			if state_timer <= 0 or _arrived(_investigate_at):
				enter_smart_search(_investigate_at)
			else:
				return _investigate_at
		State.IDLE:
			if state_timer > 0:
				return Vector3.INF
			_change_state(State.PATROL)
	if current_state == State.SEARCH:
		if not search_queue.is_empty() and _arrived(search_queue[0]):
			search_queue.pop_front()
		if state_timer > 0 and not search_queue.is_empty():
			return search_queue[0]
		_change_state(State.RETURN_TO_PATROL)
	if patrol_points.is_empty():
		return Vector3.INF
	if current_state == State.RETURN_TO_PATROL:
		_choose_nearest_patrol()
		_change_state(State.PATROL)
	for i in patrol_points.size():
		var point := patrol_points[_patrol_index % patrol_points.size()]
		if is_instance_valid(point) and not _arrived(point.global_position):
			return point.global_position
		_patrol_index += 1
	return Vector3.INF


func _choose_nearest_patrol() -> void:
	var best := INF
	for i in patrol_points.size():
		var point := patrol_points[i]
		if not is_instance_valid(point):
			continue
		var distance := point.global_position.distance_squared_to(global_position)
		if distance < best:
			best = distance
			_patrol_index = i


func _change_state(next: State) -> void:
	if current_state == next:
		return
	current_state = next
	_last_route_goal = Vector3.INF
	_stuck_time = 0
	_failed_recoveries = 0
	_progress_origin = global_position


func _steer(direction: Vector3, waypoint_distance: float, delta: float) -> Vector3:
	if _escape_time > 0:
		_escape_time -= delta
		if _can_step(_escape_heading):
			return _escape_heading
		_escape_time = 0
	if direction.is_zero_approx():
		return direction
	var reach := minf(.94 + _planar.length() * .12, maxf(.50, waypoint_distance + .08))
	var front := minf(_clearance(_front, direction, reach), _clearance(_low, direction, reach))
	if front >= .99:
		_blocked_time = 0
		return direction
	_blocked_time += delta
	if _blocked_time >= .35 and _route_wait <= 0:
		_last_route_goal = Vector3.INF
	var left := _clearance(_left, direction.rotated(Vector3.UP, .57), reach)
	var right := _clearance(_right, direction.rotated(Vector3.UP, -.57), reach)
	if absf(left - right) > .18:
		_turn_preference = 1.0 if left > right else -1.0
	for angle in [.57, -.57, 1.10, -1.10, 1.50, -1.50]:
		var candidate := direction.rotated(Vector3.UP, angle * _turn_preference)
		if _can_step(candidate):
			return candidate * .82
	return Vector3.ZERO


func _check_progress(goal: Vector3, delta: float) -> void:
	if _arrived(goal) or global_position.distance_squared_to(_progress_origin) > .32 * .32:
		_progress_origin = global_position
		_stuck_time = 0
		_failed_recoveries = 0
		return
	_stuck_time += delta
	if _stuck_time < STUCK_SECONDS:
		return
	_stuck_time = 0
	_failed_recoveries += 1
	_last_route_goal = Vector3.INF
	_route_wait = 0
	var direction := _flat(goal - global_position).normalized()
	for angle in [1.32, -1.32, 2.28, -2.28, PI]:
		var candidate := direction.rotated(Vector3.UP, angle * _turn_preference)
		if _can_step(candidate):
			_escape_heading = candidate * .67
			_escape_time = .70
			return
	if _failed_recoveries >= 2 and current_state == State.PATROL:
		_patrol_index += 1
		_failed_recoveries = 0


func _can_step(direction: Vector3) -> bool:
	if direction.is_zero_approx():
		return false
	var step := direction.normalized() * .70
	var position_on_path := global_position + step
	var nav_point := NavigationServer3D.map_get_closest_point(_agent.get_navigation_map(), position_on_path)
	return nav_point.distance_squared_to(position_on_path) < .36 * .36 and not test_move(global_transform, step)


func _clearance(ray: RayCast3D, direction: Vector3, distance: float) -> float:
	var result := _cast(ray, ray.global_position + direction * distance)
	if result < 1.0 and ray.get_collision_normal().y > .62:
		return 1.0 # A traversable ramp or stair surface.
	return result


func _cast(ray: RayCast3D, target: Vector3) -> float:
	ray.target_position = ray.to_local(target)
	ray.force_raycast_update()
	if not ray.is_colliding():
		return 1.0
	var distance := ray.global_position.distance_to(target)
	return clampf(ray.global_position.distance_to(ray.get_collision_point()) / maxf(.001, distance), 0, .999)


func _move(planar: Vector3, delta: float) -> void:
	velocity.x = planar.x
	velocity.z = planar.z
	velocity.y = -.5 if is_on_floor() else maxf(-26, velocity.y - 18 * delta)
	move_and_slide()
	var look := planar
	if _has_sight and is_instance_valid(_player) and global_position.distance_to(last_seen_pos) < 2:
		look = _flat(last_seen_pos - global_position)
	if look.length_squared() > .024:
		rotation.y = lerp_angle(rotation.y, atan2(look.x, look.z), minf(1, delta * 6.8))


func _on_velocity_computed(computed: Vector3) -> void:
	_safe_planar = _flat(computed)


func _speed() -> float:
	match current_state:
		State.CHASE:
			return 5.95 if difficulty == Difficulty.HARD else (4.95 if difficulty == Difficulty.EASY else 5.45)
		State.INVESTIGATE, State.SEARCH:
			return 3.55
	return 2.75


func _arrived(goal: Vector3) -> bool:
	return _flat(goal-global_position).length_squared() < .68*.68 and absf(goal.y - global_position.y) < .72


func _forward() -> Vector3:
	return _flat(global_transform.basis.z).normalized()


func _flat(vector: Vector3) -> Vector3:
	return Vector3(vector.x, 0, vector.z)
