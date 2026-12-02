extends SceneTree
## Regenerates the editor-visible campus sectors after campus_layout.gd changes.

const DESTINATION := "res://scenes/levels/CampusExpansion.tscn"


func _initialize() -> void:
	var expansion := Node3D.new()
	expansion.name = "Expansion"
	root.add_child(expansion)
	CampusLayout.new().build(expansion)
	_set_owner(expansion, expansion)
	var scene := PackedScene.new()
	var result := scene.pack(expansion)
	if result == OK:
		result = ResourceSaver.save(scene, DESTINATION)
	expansion.free()
	print("Bake %s: %s" % [DESTINATION, error_string(result)])
	quit(0 if result == OK else 1)


func _set_owner(node: Node, scene_root: Node) -> void:
	for child in node.get_children():
		child.owner = scene_root
		_set_owner(child, scene_root)
