@tool
extends EditorScenePostImport


func _post_import(scene: Node) -> Object:
	var meshes := scene.find_children("*", "MeshInstance3D", true, false)
	if scene is MeshInstance3D:
		meshes.push_front(scene)
	for node in meshes:
		var model := node as MeshInstance3D
		if model.mesh == null:
			continue
		for surface in model.mesh.get_surface_count():
			if model.mesh.surface_get_arrays(surface)[Mesh.ARRAY_COLOR] == null:
				continue
			var material := model.get_active_material(surface) as StandardMaterial3D
			if material:
				material.vertex_color_use_as_albedo = true
				material.vertex_color_is_srgb = true
	return scene
