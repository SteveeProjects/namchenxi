extends Node
# V23 Item-Based Skill System for Godot 4.x
# Starts with 0 items; enforces ONE-TIME USE on Water Spill per playthrough.

var banana_peels: int = 0
var speaker_charges: int = 0
var water_spill_kits: int = 0
var water_spill_used: bool = false
var collected_pickup_ids: Dictionary = {}
var inventory: Dictionary = {}

func collect_pickup(id: String, type: String, count: int) -> bool:
	if id.is_empty() or count <= 0 or collected_pickup_ids.has(id):
		return false
	collected_pickup_ids[id] = true
	inventory[type] = int(inventory.get(type, 0)) + count
	match type:
		"BANANA_PEEL":
			banana_peels += count
		"PA_SPEAKER":
			speaker_charges += count
		"WATER_SPILL":
			if not water_spill_used:
				water_spill_kits += count
	return true

func try_use_water_spill() -> bool:
	if water_spill_used or water_spill_kits <= 0:
		return false
	water_spill_kits = 0
	water_spill_used = true
	return true
