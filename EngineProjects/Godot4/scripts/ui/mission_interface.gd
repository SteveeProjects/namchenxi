extends Control
class_name MissionInterface

signal modal_changed(open: bool)
signal return_requested

var _manager: PuzzleManager
var _view: StringName
var _code := ""
var _widgets: Dictionary = {}
var _insets := Vector4(16, 16, 16, 16)
var _owns_pause := false
var _density := 1.0

@onready var _objective: Button = $Tracker/Card/Stack/Objective
@onready var _details: Control = $Tracker/Card/Stack/Details
@onready var _hint: Label = $Tracker/Card/Stack/Details/Hint
@onready var _progress: Label = $Tracker/Card/Stack/Details/Progress
@onready var _modal: MarginContainer = $Modal
@onready var _card: PanelContainer = $Modal/Card
@onready var _heading: Label = $Modal/Card/Stack/Heading
@onready var _scroll: ScrollContainer = $Modal/Card/Stack/Scroll
@onready var _content: VBoxContainer = $Modal/Card/Stack/Scroll/Content
@onready var _feedback: Label = $Modal/Card/Stack/Feedback
@onready var _close: Button = $Modal/Card/Stack/Close


func _ready() -> void:
	resized.connect(_fit)
	_objective.pressed.connect(_toggle_details)
	_close.pressed.connect(close)
	_fit()


func bind(manager: PuzzleManager) -> void:
	_manager = manager
	manager.progress_changed.connect(_refresh)
	_refresh()


func set_safe_insets(insets: Vector4) -> void:
	_insets = insets
	_fit()


func _fit() -> void:
	# With stretch/expand, portrait retains a wide logical viewport and scales
	# it onto the phone's short edge. Grow text and touch targets with that edge.
	_density = CampusTouchController.hud_density(size)
	var width := minf(560 * _density, size.x * .46)
	$Tracker.offset_left = -width - _insets.z
	$Tracker.offset_right = -_insets.z
	$Tracker.offset_top = _insets.y
	for entry in [["left", _insets.x], ["top", _insets.y], ["right", _insets.z], ["bottom", _insets.w]]:
		_modal.add_theme_constant_override("margin_" + String(entry[0]), roundi(entry[1]))
	_card.custom_minimum_size.x = minf(710 * _density, maxf(0, size.x - _insets.x - _insets.z))
	_style_button(_objective, 24)
	_style_button(_close, 24)
	_hint.add_theme_font_size_override("font_size", roundi(22 * _density))
	_progress.add_theme_font_size_override("font_size", roundi(19 * _density))
	_heading.add_theme_font_size_override("font_size", roundi(32 * _density))
	_feedback.add_theme_font_size_override("font_size", roundi(21 * _density))
	for widget in _widgets.values():
		if widget is Button:
			_style_button(widget, 23)
		elif widget is Label:
			widget.add_theme_font_size_override("font_size", roundi(24 * _density))


func _toggle_details() -> void:
	_details.visible = not _details.visible
	_refresh()


func show_station(id: StringName) -> void:
	_open(id, _manager.title(id))
	match id:
		&"briefing":
			_paragraph("Ghi chú trực đêm", "Theo lối ven trường. Dãy Tây có Thư viện và Hành chính, dãy Đông có Lab và Kho thể chất. Đọc ba biên bản có năm và số rồi đối chiếu ở khóa kho điện. Xem bảng nhiệm vụ để biết còn thiếu gì.")
		&"keypad":
			_build_keypad()
		&"power":
			_build_power()
		&"placement":
			_build_placement()
		_:
			_paragraph("Note", _manager.inspect(id))
	_refresh()


func show_escape() -> void:
	_open(&"escape", "Đã rời khỏi trường")
	_paragraph("Ending", "Kho điện đã mở, mạch điện đã khôi phục và cả ba hiện vật được xác nhận. An đã đi qua cổng chính.")
	_close.text = "Về menu"


func _open(id: StringName, heading: String) -> void:
	for child in _content.get_children():
		_content.remove_child(child)
		child.queue_free()
	_widgets.clear()
	_view = id
	_code = ""
	_heading.text = heading
	_feedback.text = ""
	_close.text = "Đóng"
	_modal.show()
	_scroll.scroll_vertical = 0
	_close.grab_focus()
	if not _owns_pause:
		_owns_pause = true
		modal_changed.emit(true)


func close() -> void:
	if not _owns_pause:
		return
	var escaped := _view == &"escape"
	_owns_pause = false
	_view = &""
	_modal.hide()
	modal_changed.emit(false)
	if escaped:
		return_requested.emit()


func _exit_tree() -> void:
	if _owns_pause and get_tree():
		get_tree().paused = false


func _unhandled_key_input(event: InputEvent) -> void:
	if _owns_pause and event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		close()


func _build_keypad() -> void:
	_paragraph("RecordedClues")
	_paragraph("Display")
	var grid := GridContainer.new()
	grid.columns = 3
	_content.add_child(grid)
	for digit in ["1","2","3","4","5","6","7","8","9","0"]:
		_button(grid, "Key" + digit, digit, _append_digit.bind(digit))
	_button(grid, "Erase", "Xóa", _erase_digit)
	_button(grid, "Submit", "Mở khóa", _submit_code)


func _build_power() -> void:
	_paragraph("CircuitGuide", "Sơ đồ bảo trì: bơm phải chạy trước quạt. Khi quạt đã chạy, mới bật đèn kiểm tra.")
	_paragraph("Circuit")
	_button(_content, "Install", "Lắp cầu chì", func(): _feedback.text = _manager.install_fuses())
	for id: StringName in [&"light", &"pump", &"fan"]:
		var branch := id
		_button(_content, "Switch_" + String(id), PuzzleManager.SWITCH_NAMES[id],
			func(): _feedback.text = _manager.toggle_switch(branch))


func _build_placement() -> void:
	_paragraph("PlacementGuide", "Lăng kính nằm ngay bên phải ấn la bàn. Huy hiệu ở ngoài cùng và không nằm sát lăng kính.")
	_paragraph("Relics")
	for i in 3:
		var index := i
		_button(_content, "Slot%d" % i, "",
			func():
				_manager.cycle_slot(index)
				_feedback.text = "")
	_button(_content, "ClearSlots", "Xếp lại", func(): _manager.clear_slots(); _feedback.text = "")
	_button(_content, "ConfirmSlots", "Xác nhận vị trí", func(): _feedback.text = _manager.submit_placement())


func _append_digit(digit: String) -> void:
	if _code.length() < 3:
		_code += digit
	_refresh()


func _erase_digit() -> void:
	_code = _code.left(maxi(0, _code.length() - 1))
	_refresh()


func _submit_code() -> void:
	_feedback.text = _manager.submit_code(_code)


func _refresh() -> void:
	if not _manager:
		return
	var state := _manager.objective()
	_objective.text = ("%s  %s" % ["[-]" if _details.visible else "[+]", state[0]])
	_hint.text = state[1]
	var done := PackedStringArray()
	for id in [&"keypad",&"power",&"placement"]:
		if _manager.solved.has(id):
			done.append(_manager.title(id))
	_progress.text = "Đã xong · " + " · ".join(done) if not done.is_empty() else ""
	_progress.visible = not done.is_empty()
	match _view:
		&"keypad":
			var notes := PackedStringArray(["Kho điện đã mở. Lấy cầu chì điều khiển ở ngăn bên cạnh."
				if _manager.solved.has(&"keypad") else "Xếp số theo năm hồ sơ từ cũ đến mới."])
			for id: StringName in PuzzleManager.CLUES:
				if _manager.clues.has(id):
					notes.append(PuzzleManager.CLUES[id])
			_widgets["RecordedClues"].text = "\n".join(notes)
			_widgets["Display"].text = "Mã: " + _code + "–".repeat(3 - _code.length())
			for key in _widgets:
				if _widgets[key] is Button:
					_widgets[key].disabled = _manager.solved.has(&"keypad")
		&"power":
			var status := "Có điện" if _manager.solved.has(&"power") else ("Đã lắp" if _manager.fuses_installed else "Chưa lắp")
			_widgets["Circuit"].text = "Cầu chì %d/3 · %s" % [_manager.count_items(PuzzleManager.FUSES), status]
			_widgets["Install"].disabled = _manager.fuses_installed
			for id: StringName in PuzzleManager.SWITCH_NAMES:
				var button: Button = _widgets["Switch_" + String(id)]
				var on := _manager.switches.has(id)
				button.text = ("%s · %s" % [PuzzleManager.SWITCH_NAMES[id], "Đã đóng" if on else "Mở mạch"])
				button.disabled = not _manager.fuses_installed or on or _manager.solved.has(&"power")
		&"placement":
			_widgets["Relics"].text = "Hiện vật đã thu: %d/3. Bấm vào từng ô để đổi hiện vật." % _manager.count_items(PuzzleManager.RELICS)
			var names := ["Trái", "Giữa", "Phải"]
			var locked := not _manager.solved.has(&"power") or _manager.solved.has(&"placement")
			for i in 3:
				var item: StringName = _manager.slots[i]
				var button: Button = _widgets["Slot%d" % i]
				button.text = names[i] + " · " + (_manager.title(item) if item != &"" else "Ô trống")
				button.disabled = locked
			_widgets["ClearSlots"].disabled = locked
			_widgets["ConfirmSlots"].disabled = _manager.solved.has(&"placement")


func _paragraph(id: String, copy := "") -> void:
	var label := Label.new()
	label.name = id
	label.text = copy
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_font_size_override("font_size", roundi(24 * _density))
	_widgets[id] = label
	_content.add_child(label)


func _button(parent: Container, id: String, caption: String, action: Callable) -> void:
	var button := Button.new()
	button.name = id
	_style_button(button, 23)
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	button.text = caption
	button.pressed.connect(action)
	parent.add_child(button)
	_widgets[id] = button


func _style_button(button: Button, base_font: int) -> void:
	button.custom_minimum_size.y = ceilf(100 * _density)
	button.add_theme_font_size_override("font_size", roundi(base_font * _density))
