extends Marker3D
class_name PuzzleStation

@export var station_id: StringName
@export var on_cabinet_shelf := false

const STAND_HEIGHT := .83


func build_label(title: String, is_pickup: bool) -> void:
	var base_color := Color("#416770") if is_pickup else Color("#725637")
	if not on_cabinet_shelf:
		_part(Vector3(.23, .08, .21), .04, Color("#394853"))
		_part(Vector3(.09, STAND_HEIGHT, .09), STAND_HEIGHT * .5, Color("#3b4c56"))
		_part(Vector3(.42, .11, .30), STAND_HEIGHT, base_color)
	_part(Vector3(.28, .045, .18), STAND_HEIGHT+.072, Color("#e7d59b"))
	var label := Label3D.new()
	label.text = title
	label.position.y = 1.17
	label.font_size = 32
	label.pixel_size = .0075
	label.outline_size = 9
	label.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	label.modulate = Color("#fff0c1")
	add_child(label)


func interaction_point() -> Vector3:
	return global_position + Vector3.UP * .93


func _part(dimensions: Vector3, height: float, color: Color) -> void:
	var mesh := BoxMesh.new()
	mesh.size = dimensions
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	mesh.material = material
	var part := MeshInstance3D.new()
	part.mesh = mesh
	part.position.y = height
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(part)
