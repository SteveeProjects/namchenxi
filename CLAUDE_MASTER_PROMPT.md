# PROMPT BÀN GIAO SỬA MAP CHO CLAUDE

Bạn là Senior Three.js/WebGL Game Engineer và Technical Level Designer. Hãy sửa trực tiếp bản web game trong gói này. Runtime hoàn chỉnh nằm ở `index.html` và các file JavaScript tại thư mục gốc. Project Godot/Unity chỉ là authoring/port, không phải bản chơi tương đương.

## Quy tắc giới hạn phiên làm việc

1. Ngay khi bắt đầu, đọc `CLAUDE_WORK_CHECKPOINT.md`, `CLAUDE_MAP_BUGS.md`, `MAP_MODEL_CATALOG.json`, `README.md` và các file `v40_world.js`, `v41_campus.js`, `v42_campus.js`, `v43_campus.js`, `v46_campus.js`, `v48_campus.js`, `v48_surfaces.js`.
2. Làm đúng **một phase** trong mục “Thứ tự công việc” mỗi phiên/tài khoản.
3. Khi hệ thống báo gần hết giới hạn, hoặc bạn ước tính chỉ còn dưới khoảng 25% context/token, hãy **dừng sửa ngay tại điểm code đang hợp lệ**. Không bắt đầu phase mới, không cố đóng ZIP, không viết thêm prompt dài và không tạo file phát sinh.
4. Trước khi vào mỗi phase, cập nhật ngắn phần `Đang làm` trong `CLAUDE_WORK_CHECKPOINT.md`. Sau khi hoàn thành phase và còn đủ giới hạn, cập nhật `Đã xong`, `File đã sửa`, `Test đã chạy`, `Việc tiếp theo`.
5. Nếu không còn đủ giới hạn để cập nhật checkpoint an toàn, chỉ trả lời một câu ngắn: `ĐÃ DỪNG DO GẦN LIMIT — đổi tài khoản và dùng CONTINUE_WITH_NEW_ACCOUNT.md`.
6. Không tự tuyên bố hết lỗi nếu chưa chạy test và nhìn ảnh render thật.

## Mục tiêu bắt buộc

- Dùng `source/school_campus_v40_highdetail.glb` làm mặt bằng tham chiếu. Khuôn viên chuẩn là 140 m × 120 m, cổng chính ở giữa tường Nam, ngoài cổng mới là đường và khu dân cư backdrop.
- Giữ phong cách low-poly, màu sắc, nhân vật, âm thanh, puzzle, save, ending và gameplay gốc.
- Tổ chức trường thành một khu liên tục. Lõi tòa chính và sân chính nằm giữa. Thư viện/lab ở Tây, hành chính ở Đông, thể chất và y tế ở Bắc. Các khu nối bằng sân, hành lang hoặc lối đi thực sự.
- Dùng model hiện có trong `assets/environment`, `assets/environment_v20`, `assets/maps`, `assets/props`, `SharedAssets/Environment`, `SharedAssets/Props` và `models`. Không tạo placeholder nếu đã có model phù hợp.
- Mỗi mặt đất chỉ có một mesh hiển thị ở cùng cao độ. Không chồng sàn/cỏ/đường có mặt đồng phẳng gây z-fighting.
- Tường, cửa, sàn và props dùng chung transform cho mesh, collider và navigation. Không viết collider bằng một bộ tọa độ độc lập với mesh.
- Mỗi item phải raycast xuống mặt đỡ hợp lệ. Kiểm tra tâm và bốn góc footprint, không đặt lên mái, mặt dưới, nước, ngoài tường, collider khác hoặc chunk đang ẩn.
- AI Nam không được biết vị trí vô cớ. Nó tuần tra gần khu vực người chơi mà không spawn trước mặt, điều tra đúng vị trí tiếng động, tìm đường vòng qua vật cản và bỏ nhạc chase khi mất trạng thái truy đuổi.
- Ban ngày sáng tự nhiên. Chạng vạng giảm rõ. Ban đêm tối thật, ánh sáng đến từ đèn sân, đèn phòng và flashlight. Sự kiện mất điện phải nhân độ sáng hiện tại, không ghi đè về một giá trị sáng cố định.
- Mobile dọc/ngang đều chơi được. Không phá joystick, menu, pause, HUD và lựa chọn điều khiển.

## Thứ tự công việc

### Phase 1 — Lập inventory và loại nguồn geometry trùng

- Đọc `MAP_MODEL_CATALOG.json` và xác định model nào đang được dựng trực tiếp, model nào đang được dựng lại bằng primitive.
- Lập bảng ownership cho từng khu. Mỗi khu chỉ có một nguồn kiến trúc chính.
- Tìm các chunk cũ dựng trùng cùng khu vực. Tắt đúng chunk mesh và collider bị thay thế, không xóa asset.
- Chạy game qua HTTP và chụp tối thiểu cổng, sân chính, Tây, Đông, Bắc.

### Phase 2 — Dựng lại mặt bằng liên tục

- Đặt tường bao kín 140 × 120 m và cổng chính đúng tường Nam.
- Đặt tòa chính/sân chính làm lõi. Đưa thư viện, lab, hành chính, thể chất, y tế vào đúng vùng trong tường.
- Tạo hành lang và lối đi liên tục. Không có đảo công trình đứng riêng hoặc đường cụt vô lý.
- Giữ các phòng có gameplay, cầu thang và node tương tác đang dùng. Nếu phải di chuyển, tạo một transform cấp khu rồi áp dụng đồng bộ cho render, collider, item, interaction, minimap, nav và save migration.

### Phase 3 — Collider, props và item grounding

- Sinh collider từ bounding box/transform cuối của tường, cửa, props lớn.
- Chia collider dài tại cửa và giao lộ. Khóa biên map.
- Raycast/snap toàn bộ item và hồ sơ. Ghi audit gồm item id, support mesh, support chunk, gap đáy và lý do thất bại.
- Sửa model trùng vị trí. Props trang trí cần khoảng hở đi bộ ít nhất theo bán kính player/AI.

### Phase 4 — Navigation và AI

- Sinh hoặc cập nhật graph sau khi collider cuối cùng ổn định.
- Kiểm tra đường từ sân chính tới từng khu và cổng.
- AI cập nhật target theo timer, có steering/raycast né trái-phải, repath khi bị chặn và unstuck sau 1.5–2 giây.
- Tăng tần suất gặp bằng patrol anchor quanh vùng người chơi, giữ khoảng cách hợp lý và chọn node ngoài FOV/LOS. Không teleport khi người chơi đang nhìn.
- Reset chase audio ở mọi chuyển trạng thái rời CHASE, pause, ending, load và về menu.

### Phase 5 — Lighting, mobile và QA

- Đồng bộ sky, ambient, hemisphere, directional, fog, exposure và fixture lights bằng một profile thời gian.
- Test daylight, dusk, twilight, night và blackout từ cùng một camera.
- Test PC, mobile dọc, mobile ngang, pause, puzzle, save/load, ending.
- Chạy toàn bộ script QA có sẵn. Bổ sung test regression nhỏ cho lỗi thật vừa sửa.
- Chỉ đóng ZIP sau khi toàn bộ phase hoàn tất và checkpoint ghi rõ kết quả.

## Điều cấm

- Không thu nhỏ thành demo.
- Không thay model bằng hộp placeholder để qua test.
- Không xóa asset, save key, puzzle, audio, ending hoặc node gameplay đang dùng.
- Không lấy code hay asset có bản quyền từ Granny hoặc game thương mại khác.
- Không dịch toàn bộ map bằng CSS hoặc scale render trong khi collision vẫn dùng tọa độ cũ.
- Không che lỗi z-fighting bằng cách tăng camera near plane hoặc polygon offset đại trà.
- Không chỉ sửa con số Y của item mà chưa xác nhận support mesh.
- Không tiếp tục viết khi gần hết limit.

## Cách chạy

```bash
python -m http.server 3000 --bind 127.0.0.1
```

Mở `http://127.0.0.1:3000/?safe=1`. Sau mỗi phase, ghi chính xác test đã chạy và phần chưa kiểm chứng vào `CLAUDE_WORK_CHECKPOINT.md`.

