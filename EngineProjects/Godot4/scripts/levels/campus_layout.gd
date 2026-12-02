extends RefCounted
class_name CampusLayout

const WEST := -105.0
const EAST := 105.0
const SOUTH := -96.0
const NORTH := 100.0
const WALL := 0.45
const GATE_HALF := 3.4
const OUTDOOR_GRADE := -0.05
const PALETTE := {
	"wall": Color(0.72, 0.62, 0.45), "trim": Color(0.88, 0.82, 0.68),
	"grass": Color(0.27, 0.36, 0.25), "path": Color(0.53, 0.50, 0.44),
	"iron": Color(0.21, 0.25, 0.27), "roof": Color(0.39, 0.22, 0.15),
	"wood": Color(0.48, 0.32, 0.18), "blue": Color(0.28, 0.42, 0.46),
	"leaf": Color(0.22, 0.39, 0.24), "white": Color(0.80, 0.78, 0.71),
	"paper": Color(0.75, 0.70, 0.47)
}

var _root: Node3D
var _groups: Dictionary = {}
var _unit_box := BoxMesh.new()


func build(root: Node3D) -> void:
	_root = root
	_box(Vector3(0, OUTDOOR_GRADE-.2, 2), Vector3(214, 0.4, 200), "grass")
	_perimeter()
	_paths()
	_room(Vector3(-96, 0, -30), "Thư viện", 0)
	_room(Vector3(96, 0, -30), "Phòng thí nghiệm", 1)
	_room(Vector3(-96, 0, 29), "Hành chính", 2)
	_room(Vector3(96, 0, 29), "Kho nhà thể chất", 3)
	_terrace()
	for x in [-101.0, 101.0]:
		for z in [-68.0, -49.0, 0.0, 49.0, 82.0]:
			_tree(x, z)
			_bench(x + (-1.65 if x < 0 else 1.65), z + 2.2)
			_lamp(x, z + 5.0)
	_label("CỔNG CHÍNH  ·  KHÓA", Vector3(0, 3, SOUTH + .3), 52, .015).name = "MainGateSign"
	_wayfinding("Cổng chính · Sân Nam", Vector3(7, OUTDOOR_GRADE, -91))
	_wayfinding("Thư viện · Hành chính", Vector3(-95, OUTDOOR_GRADE, -58))
	_wayfinding("Phòng thí nghiệm · Nhà thể chất", Vector3(95, OUTDOOR_GRADE, -58))
	_flush()


func _perimeter() -> void:
	for x in [WEST, EAST]:
		for z in range(int(SOUTH), int(NORTH), 14):
			var length := minf(14, NORTH - z)
			_wall(Vector3(x, 0, z + length/2), WALL, length)
	for z in [NORTH, SOUTH]:
		for side in [-1.0, 1.0]:
			var start := GATE_HALF if z == SOUTH else 0.0
			while start < EAST + WALL/2:
				var length := minf(14, EAST + WALL/2 - start)
				_wall(Vector3(side * (start + length/2), 0, z), length, WALL)
				start += length
	for side in [-1.0, 1.0]:
		_box(Vector3(side * (GATE_HALF + .32), 1.52, SOUTH), Vector3(.64, 3.6, .72), "wall")
	_box(Vector3(0, 3, SOUTH), Vector3(7.4, .54, .50), "wall")
	var gate := StaticBody3D.new()
	gate.name = "MainGateLocked"
	gate.collision_mask = 0
	gate.position = Vector3(0, 1.03, SOUTH)
	_root.add_child(gate)
	_collider(gate, Transform3D.IDENTITY, Vector3(6.8, 2.65, .28))
	_gate_leaf(gate, -1.0, "LeftLeaf")
	_gate_leaf(gate, 1.0, "RightLeaf")


func _gate_leaf(gate: StaticBody3D, side: float, leaf_name: String) -> void:
	var leaf := Node3D.new()
	leaf.name = leaf_name
	leaf.position = Vector3(side * GATE_HALF, -gate.position.y, 0)
	gate.add_child(leaf)
	var parts: Array[Transform3D] = []
	for i in 17:
		parts.append(Transform3D(Basis.from_scale(Vector3(.055, 2.6, .075)), Vector3(-side * (.1+i*.20), 1.10, 0)))
	for y in [.20, 1.22, 2.32]:
		parts.append(Transform3D(Basis.from_scale(Vector3(3.38, .095, .14)), Vector3(-side * 1.70, y, 0)))
	var material := StandardMaterial3D.new()
	material.albedo_color = PALETTE["iron"]
	_add_batch(leaf, parts, material)


func _wall(at: Vector3, width: float, depth: float) -> void:
	_box(at + Vector3.UP * 1.09, Vector3(width, 2.7, depth), "wall")
	_box(at + Vector3.UP * 2.48, Vector3(width, .12, depth), "trim")


func _paths() -> void:
	for x in [-92.0, 92.0]:
		_box(Vector3(x, -.025, 2), Vector3(3.4, .02, 187), "path", false)
	for z in [-91.8, 96.6]:
		_box(Vector3(0, -.025, z), Vector3(184.0, .02, 3.8), "path", false)
	_box(Vector3(0, -.028, -89.0), Vector3(6, .02, 14), "path", false)
	for x in [-96.0, 96.0]:
		for z in [-22.0, 37.0]:
			_box(Vector3((x + signf(x)*92)/2, -.028, z), Vector3(7.5, .02, 2.9), "path", false)


func _room(at: Vector3, title: String, kind: int) -> void:
	_box(at + Vector3.DOWN * .12, Vector3(7.2, .24, 12.0), "path")
	for side in [-1.0, 1.0]:
		_box(at + Vector3(side*3.6, 1.42, 0), Vector3(.22, 2.84, 12), "wall")
	for side in [-1.0, 1.0]:
		for x in [-2.35, 2.35]:
			_box(at + Vector3(x, 1.42, side*6), Vector3(2.50, 2.84, .22), "wall")
		_box(at + Vector3(0, 2.55, side*6), Vector3(2.20, .58, .22), "wall")
	_box(at + Vector3.UP*2.95, Vector3(7.65, .24, 12.45), "roof")
	_label(title.to_upper(), at + Vector3(0, 2.59, 6.14), 45, .014)
	_label(title, at + Vector3(-2.3, 1.55, -5.84), 34, .012)
	_table(at + Vector3(-1.92, 0, 0.8), kind)
	for z in [-3.65, 3.85]:
		_box(at + Vector3(2.74, .84, z), Vector3(.78, 1.68, 1.64), "blue")
		for y in [.46, .92, 1.38]:
			_box(at + Vector3(2.30, y, z), Vector3(.10, .065, 1.32), "trim", false)
	for z in [-3, 3]:
		_box(at + Vector3(0, 2.79, z), Vector3(1.5, .06, .27), "white", false)


func _table(at: Vector3, kind: int) -> void:
	_box(at + Vector3.UP*.79, Vector3(1.55, .12, 2.0), "wood")
	for x in [-.61, .61]:
		for z in [-.79, .79]:
			_box(at + Vector3(x, .37, z), Vector3(.10, .74, .10), "iron")
	match kind:
		0:
			for z in [-.68, -.18, .32]:
				_box(at + Vector3(-.19, .89, z), Vector3(.44, .08, .30), "paper", false)
		1:
			for z in [-.68, -.32, .04, .40]:
				_box(at + Vector3(-.33, .98, z), Vector3(.16, .26, .16), "blue", false)
				_box(at + Vector3(-.33, 1.12, z), Vector3(.11, .03, .11), "white", false)
		2:
			_box(at + Vector3(-.34, .91, -.12), Vector3(.24, .12, .89), "iron", false)
			_box(at + Vector3(-.42, 1.19, -.12), Vector3(.11, .42, .76), "blue", false)
		3:
			_box(at + Vector3(-.19, 1.0, -.35), Vector3(.61, .30, .87), "iron", false)
			_box(at + Vector3(-.19, 1.17, -.35), Vector3(.70, .04, .91), "roof", false)


func _terrace() -> void:
	var center := Vector3(-97, 0, 65)
	var height := 2.32
	_box(center + Vector3.UP*(height-.13), Vector3(5.5, .26, 10.0), "path")
	for x in [-2.62, 2.62]:
		_box(center + Vector3(x, height+.39, 0), Vector3(.12, .78, 10), "iron")
		for z in [-4.45, 4.45]:
			_box(center + Vector3(x, 1.03, z), Vector3(.25, 2.06, .25), "wall")
	for side in [-1.0, 1.0]:
		var foot := center + Vector3(0, 0, side*10)
		var top := center + Vector3(0, height, side*5)
		for step in range(10):
			var t := float(step+1)/10.0
			var top_y := t*height
			_box(foot.lerp(top, t-.05) - Vector3.UP*(top_y/2-.116),
				Vector3(2.6, top_y, .5), "path", false)
		var ramp := ConvexPolygonShape3D.new()
		var vertices := PackedVector3Array()
		for x in [-1.30, 1.30]:
			vertices.append(foot + Vector3(x, -.18, 0))
			vertices.append(foot + Vector3(x, 0, 0))
			vertices.append(top + Vector3(x, -height-.18, 0))
			vertices.append(top + Vector3(x, 0, 0))
		ramp.points = vertices
		var body := StaticBody3D.new()
		body.collision_mask = 0
		_root.add_child(body)
		var collision := CollisionShape3D.new()
		collision.shape = ramp
		body.add_child(collision)
	_label("HÀNH LANG NỐI", center + Vector3(0, height-.12, 5.02), 25, .007)


func _tree(x: float, z: float) -> void:
	_box(Vector3(x, OUTDOOR_GRADE+1.30, z), Vector3(.26, 2.6, .26), "wood")
	_box(Vector3(x, OUTDOOR_GRADE+2.74, z), Vector3(1.7, 1.0, 1.8), "leaf", false)
	_box(Vector3(x-.38, OUTDOOR_GRADE+3.33, z-.23), Vector3(1.3, .62, 1.25), "leaf", false)
	_box(Vector3(x, OUTDOOR_GRADE+.18, z), Vector3(.93, .36, .93), "trim")


func _bench(x: float, z: float) -> void:
	_box(Vector3(x, OUTDOOR_GRADE+.44, z), Vector3(1.7, .15, .58), "path")
	for dx in [-.59, .59]:
		_box(Vector3(x+dx, OUTDOOR_GRADE+.19, z), Vector3(.16, .38, .46), "iron")
	_box(Vector3(x, OUTDOOR_GRADE+.69, z-.23), Vector3(1.7, .36, .12), "wood")


func _lamp(x: float, z: float) -> void:
	_box(Vector3(x, OUTDOOR_GRADE+1.22, z), Vector3(.14, 2.44, .14), "iron")
	_box(Vector3(x, OUTDOOR_GRADE+2.47, z), Vector3(.37, .12, .32), "iron", false)
	_box(Vector3(x, OUTDOOR_GRADE+2.38, z), Vector3(.25, .06, .24), "paper", false)


func _wayfinding(text: String, base: Vector3) -> void:
	for x in [-1.47, 1.47]:
		_box(base+Vector3(x,.79,0), Vector3(.11,1.58,.11), "iron")
	_box(base+Vector3.UP*1.6, Vector3(3.15,.54,.12), "blue")
	_label(text, base+Vector3(0,1.6,.066), 36, .008)


func _label(title: String, at: Vector3, font: int, pixel: float) -> Label3D:
	var label := Label3D.new()
	label.text = title
	label.position = at
	label.font_size = font
	label.outline_size = 9
	label.pixel_size = pixel
	label.modulate = Color(0.98, 0.84, 0.58)
	_root.add_child(label)
	return label


func _box(at: Vector3, dimensions: Vector3, material: String, solid := true) -> void:
	var cell := Vector2i(floori(at.x/25), floori(at.z/25))
	if not _groups.has(cell):
		var body := StaticBody3D.new()
		body.name = "Sector_%d_%d" % [cell.x, cell.y]
		body.collision_mask = 0
		_root.add_child(body)
		_groups[cell] = {"body": body, "instances": {}}
	var group: Dictionary = _groups[cell]
	var instances: Dictionary = group.instances
	if not instances.has(material):
		instances[material] = []
	instances[material].append(Transform3D(Basis.from_scale(dimensions), at))
	if solid:
		_collider(group.body, Transform3D(Basis.IDENTITY, at), dimensions)


func _collider(body: StaticBody3D, placement: Transform3D, dimensions: Vector3) -> void:
	var collision := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = dimensions
	collision.shape = shape
	collision.transform = placement
	body.add_child(collision)


func _flush() -> void:
	var materials: Dictionary = {}
	for key in PALETTE:
		var material := StandardMaterial3D.new()
		material.albedo_color = PALETTE[key]
		material.roughness = .93
		materials[key] = material
	for group: Dictionary in _groups.values():
		for key: String in group.instances:
			_add_batch(group.body, group.instances[key], materials[key])
	_groups.clear()


func _add_batch(parent: Node3D, transforms: Array, material: Material) -> void:
	var data := MultiMesh.new()
	data.transform_format = MultiMesh.TRANSFORM_3D
	data.mesh = _unit_box
	data.instance_count = transforms.size()
	for i in transforms.size():
		data.set_instance_transform(i, transforms[i])
	var render := MultiMeshInstance3D.new()
	render.multimesh = data
	render.material_override = material
	render.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(render)
