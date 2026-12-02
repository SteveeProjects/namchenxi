extends Control

const CAMPUS := "res://scenes/levels/SchoolCampus.tscn"

@onready var content: VBoxContainer = $SafeMargins/Center/Content
@onready var start: Button = $SafeMargins/Center/Content/Start
@onready var status: Label = $SafeMargins/Center/Content/Status
@onready var progress: ProgressBar = $SafeMargins/Center/Content/Progress


func _ready() -> void:
	start.pressed.connect(_start_loading)
	resized.connect(_fit_width)
	_fit_width()
	set_process(false)


func _fit_width() -> void:
	var density := CampusTouchController.hud_density(size)
	content.custom_minimum_size.x = minf(540.0*density, maxf(0.0, size.x-52.0))
	start.custom_minimum_size.y = ceilf(100*density)
	start.add_theme_font_size_override("font_size", roundi(26*density))
	content.get_node("Title").add_theme_font_size_override("font_size", roundi(34*density))
	status.add_theme_font_size_override("font_size", roundi(21*density))


func _start_loading() -> void:
	start.disabled = true
	progress.show()
	progress.value = 0
	status.text = "Đang tải trường học…"
	var error := ResourceLoader.load_threaded_request(CAMPUS, "PackedScene")
	if error != OK:
		_load_failed()
		return
	set_process(true)


func _process(_delta: float) -> void:
	var load_progress: Array = []
	match ResourceLoader.load_threaded_get_status(CAMPUS, load_progress):
		ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			if not load_progress.is_empty():
				progress.value = float(load_progress[0]) * 100.0
		ResourceLoader.THREAD_LOAD_LOADED:
			set_process(false)
			var campus := ResourceLoader.load_threaded_get(CAMPUS) as PackedScene
			if campus == null or get_tree().change_scene_to_packed(campus) != OK:
				_load_failed()
		_:
			_load_failed()


func _load_failed() -> void:
	set_process(false)
	progress.hide()
	start.disabled = false
	start.text = "Thử tải lại"
	status.text = "Thiếu tài nguyên trường học. Mở project trong Godot Editor để import."
