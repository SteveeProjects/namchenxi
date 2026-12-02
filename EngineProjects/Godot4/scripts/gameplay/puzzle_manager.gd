extends Node
class_name PuzzleManager

signal progress_changed
signal puzzle_completed(puzzle_id: StringName)

const STATIONS := {
	&"briefing": ["Bảng phân công", "Bắt đầu tại sân chính"],
	&"clue_library": ["Phiếu thủ thư", "Thư viện · dãy Tây"],
	&"clue_lab": ["Sổ phòng thí nghiệm", "Phòng lab · dãy Đông"],
	&"clue_gym": ["Biên bản kiểm kê", "Kho thể chất · dãy Đông"],
	&"keypad": ["Khóa kho điện", "Hành chính · dãy Tây"],
	&"fuse_admin": ["Cầu chì điều khiển", "Kho điện hành chính"],
	&"fuse_library": ["Cầu chì đèn", "Thư viện"],
	&"fuse_gym": ["Cầu chì động lực", "Kho thể chất"],
	&"power": ["Bảng mạch điện", "Phòng thí nghiệm"],
	&"item_library": ["Ấn la bàn", "Thư viện"],
	&"item_lab": ["Lăng kính", "Phòng thí nghiệm"],
	&"item_gym": ["Huy hiệu thi đấu", "Kho thể chất"],
	&"placement": ["Bàn xác nhận", "Hành chính"]
}
const CLUES := {
	&"clue_library": "Sổ đăng ký thủ thư · Năm 2023 · Số 7",
	&"clue_lab": "Sổ bàn giao mẫu · Năm 2018 · Số 2",
	&"clue_gym": "Biên bản kiểm kê dụng cụ · Năm 2020 · Số 5"
}
const FUSES: Array[StringName] = [&"fuse_admin", &"fuse_library", &"fuse_gym"]
const RELICS: Array[StringName] = [&"item_library", &"item_lab", &"item_gym"]
const CIRCUIT: Array[StringName] = [&"pump", &"fan", &"light"]
const SWITCH_NAMES := {&"pump": "Bơm", &"fan": "Quạt", &"light": "Đèn"}
const SLOT_SOLUTION: Array[StringName] = [&"item_gym", &"item_library", &"item_lab"]
const CODE := "257"

var clues: Dictionary = {}
var collected: Dictionary = {}
var solved: Dictionary = {}
var fuses_installed := false
var switches: Array[StringName] = []
var slots: Array[StringName] = [&"", &"", &""]


func title(id: StringName) -> String:
	return STATIONS[id][0]


func can_show(id: StringName) -> bool:
	if id == &"fuse_admin":
		return solved.has(&"keypad") and not collected.has(id)
	if FUSES.has(id):
		return not collected.has(id)
	if RELICS.has(id):
		return solved.has(&"power") and not collected.has(id)
	return true


func inspect(id: StringName) -> String:
	if CLUES.has(id):
		if not clues.has(id):
			clues[id] = true
			progress_changed.emit()
		return CLUES[id]
	if not FUSES.has(id) and not RELICS.has(id):
		return ""
	if not can_show(id):
		return ""
	collected[id] = true
	progress_changed.emit()
	return "Đã thu: " + title(id)


func submit_code(attempt: String) -> String:
	if solved.has(&"keypad"):
		return "Kho điện đã mở. Nhặt cầu chì điều khiển ở ngăn điện bên cạnh."
	if clues.size() < CLUES.size():
		return "Cần đối chiếu đủ ba hồ sơ có năm và số."
	if attempt != CODE:
		return "Mã sai. Hãy đối chiếu năm của từng hồ sơ từ cũ đến mới."
	_complete(&"keypad")
	return "Kho điện đã mở. Nhặt cầu chì điều khiển ở ngăn điện bên cạnh."


func install_fuses() -> String:
	if not solved.has(&"keypad"):
		return "Cần mở kho điện ở hành chính trước."
	if count_items(FUSES) != FUSES.size():
		return "Còn thiếu %d cầu chì." % (FUSES.size() - count_items(FUSES))
	if not fuses_installed:
		fuses_installed = true
		progress_changed.emit()
	return "Đã lắp đủ cầu chì theo nhãn. Gạt từng nhánh theo sơ đồ."


func toggle_switch(id: StringName) -> String:
	if solved.has(&"power"):
		return "Mạch điện đang hoạt động."
	if not fuses_installed or not SWITCH_NAMES.has(id):
		return "Lắp đủ cầu chì trước khi gạt công tắc."
	if id != CIRCUIT[switches.size()]:
		switches.clear()
		progress_changed.emit()
		return "Rơ-le ngắt vì sai thứ tự. Các cầu chì vẫn đang lắp."
	switches.append(id)
	if switches.size() == CIRCUIT.size():
		_complete(&"power")
		return "Đã cấp điện cho bàn xác nhận và báo đèn tại ba vị trí hiện vật."
	progress_changed.emit()
	return "Đã đóng nhánh " + SWITCH_NAMES[id] + "."


func cycle_slot(index: int) -> String:
	if not solved.has(&"power") or solved.has(&"placement") or index < 0 or index >= slots.size():
		return ""
	var choices: Array[StringName] = [&""]
	for relic in RELICS:
		if collected.has(relic) and (not slots.has(relic) or slots[index] == relic):
			choices.append(relic)
	slots[index] = choices[(choices.find(slots[index]) + 1) % choices.size()]
	progress_changed.emit()
	return ""


func clear_slots() -> void:
	if not solved.has(&"placement"):
		slots.fill(&"")
		progress_changed.emit()


func submit_placement() -> String:
	if not solved.has(&"power"):
		return "Bàn xác nhận chưa có điện."
	if solved.has(&"placement"):
		return "Cổng chính đã mở."
	if count_items(RELICS) != RELICS.size() or slots.has(&""):
		return "Thu đủ ba hiện vật và điền đủ ba ô."
	if slots != SLOT_SOLUTION:
		return "Thứ tự chưa hợp lệ. Kiểm tra cả hai quy tắc ghi trên bàn."
	_complete(&"placement")
	return "Đã xác nhận hiện vật. Cổng chính đã mở."


func finish_escape() -> void:
	if solved.has(&"placement"):
		_complete(&"escape")


func count_items(ids: Array[StringName]) -> int:
	var count := 0
	for id in ids:
		if collected.has(id):
			count += 1
	return count


func objective() -> PackedStringArray:
	if solved.has(&"escape"):
		return PackedStringArray(["Đã rời khỏi trường", "Hoàn thành cả ba câu đố."])
	if solved.has(&"placement"):
		return PackedStringArray(["Rời trường qua cổng chính", "Về sân Nam, đi qua cổng sắt ở cuối lối lát."])
	if solved.has(&"power"):
		var missing := _missing_places(RELICS)
		return PackedStringArray(["Xác nhận ba hiện vật", "Hiện vật %d/3 · %s" % [count_items(RELICS),
			"Còn ở " + missing if not missing.is_empty() else "Đến bàn xác nhận trong phòng hành chính."]])
	if solved.has(&"keypad"):
		var missing := _missing_places(FUSES)
		var step := "Còn ở " + missing if not missing.is_empty() else "Đến bảng mạch trong phòng lab."
		if fuses_installed:
			step = "Đã gạt đúng %d/3 nhánh. Xem sơ đồ trên bảng mạch." % switches.size()
		return PackedStringArray(["Cấp điện cho cổng", "Cầu chì %d/3 · %s" % [count_items(FUSES), step]])
	var clue_misses: Array[StringName] = [&"clue_library", &"clue_lab", &"clue_gym"]
	var places := PackedStringArray()
	for id in clue_misses:
		if not clues.has(id):
			places.append(STATIONS[id][1])
	return PackedStringArray(["Mở kho điện hành chính", "Hồ sơ %d/3 · %s" % [clues.size(),
		"Còn ở " + ", ".join(places) if not places.is_empty() else "Đến khóa kho điện ở hành chính."]])


func _missing_places(ids: Array[StringName]) -> String:
	var places := PackedStringArray()
	for id in ids:
		if not collected.has(id):
			places.append(STATIONS[id][1])
	return ", ".join(places)


func _complete(id: StringName) -> void:
	if solved.has(id):
		return
	solved[id] = true
	puzzle_completed.emit(id)
	progress_changed.emit()
