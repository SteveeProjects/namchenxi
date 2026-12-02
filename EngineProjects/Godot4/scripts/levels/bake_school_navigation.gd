extends SceneTree
## Generate the original school's exact collision and the shared baked NavMesh.

const ORIGINAL := preload("res://assets/environment/school_1f_graybox.glb")
const EXPANSION := preload("res://scenes/levels/CampusExpansion.tscn")
const COLLISION_DEST := "res://scenes/levels/SchoolCollision.scn"
const NAV_DEST := "res://assets/environment/school_navigation.res"
const SOURCE_GROUP := &"campus_nav_source"


func _initialize() -> void:
	call_deferred("_bake")


func _bake() -> void:
	var original := ORIGINAL.instantiate() as Node3D
	root.add_child(original)
	var collision_root := Node3D.new()
	collision_root.name = "SchoolCollision"
	root.add_child(collision_root)
	var meshes := original.find_children("*", "MeshInstance3D", true, false)
	if original is MeshInstance3D:
		meshes.push_front(original)
	for node in meshes:
		var visual := node as MeshInstance3D
		if visual.mesh == null:
			continue
		var body := StaticBody3D.new()
		body.name = "SchoolSolid"
		body.collision_mask = 0
		collision_root.add_child(body)
		body.transform = visual.global_transform
		body.owner = collision_root
		var collider := CollisionShape3D.new()
		var shape := visual.mesh.create_trimesh_shape()
		shape.backface_collision = true
		collider.shape = shape
		body.add_child(collider)
		collider.owner = collision_root
	if collision_root.get_child_count() == 0:
		push_error("No collision source in the original school model.")
		quit(1)
		return
	var scene := PackedScene.new()
	if scene.pack(collision_root) != OK or ResourceSaver.save(scene, COLLISION_DEST, ResourceSaver.FLAG_COMPRESS) != OK:
		push_error("Could not save original school collision.")
		quit(1)
		return
	original.free()
	collision_root.add_to_group(SOURCE_GROUP)
	var expansion := EXPANSION.instantiate()
	root.add_child(expansion)
	expansion.add_to_group(SOURCE_GROUP)

	var mesh := NavigationMesh.new()
	mesh.geometry_parsed_geometry_type = NavigationMesh.PARSED_GEOMETRY_STATIC_COLLIDERS
	mesh.geometry_source_geometry_mode = NavigationMesh.SOURCE_GEOMETRY_GROUPS_WITH_CHILDREN
	mesh.geometry_source_group_name = SOURCE_GROUP
	mesh.geometry_collision_mask = 1
	mesh.cell_size = .20
	mesh.cell_height = .12
	mesh.agent_radius = .40
	mesh.agent_height = 1.80
	mesh.agent_max_climb = .24
	mesh.agent_max_slope = 42
	mesh.filter_baking_aabb = AABB(Vector3(-104.75,-.44,-95.75), Vector3(209.50,12.6,195.5))
	var source := NavigationMeshSourceGeometryData3D.new()
	NavigationServer3D.parse_source_geometry_data(mesh, source, root)
	NavigationServer3D.bake_from_source_geometry_data(mesh, source)
	if mesh.get_polygon_count() == 0 or ResourceSaver.save(mesh, NAV_DEST, ResourceSaver.FLAG_COMPRESS) != OK:
		push_error("Could not save a nonempty campus NavMesh.")
		quit(1)
		return
	print("Campus NavMesh: ", mesh.get_polygon_count(), " polygons, ", mesh.get_vertices().size(), " vertices.")
	quit()
