# PROMPT CHO AI ARENA — DỰNG MAP TRƯỜNG HỌC TỪ ĐẦU

Bạn là Senior Three.js/WebGL Engineer, Technical Level Designer và Blender Technical Artist. Hãy tạo **một project map trường học 3D mới từ đầu**, độc lập với source game cũ, dùng để kiểm tra bố cục, va chạm, navigation và hiệu năng mobile trước khi tích hợp vào game.

## Chọn chế độ thực thi

Ưu tiên **MODE A — THREE.JS PLAYABLE MAP**. Chỉ chọn MODE B nếu môi trường của bạn có Blender/Python và thật sự xuất được GLB.

- **MODE A:** tạo project Three.js chạy qua HTTP, người dùng đi lại được trên PC và mobile. Toàn bộ Three.js phải nằm local, không dùng CDN bắt buộc.
- **MODE B:** dựng map trong Blender bằng Python, xuất `school_campus_140x120.glb`, đồng thời xuất `layout.json`, `colliders.json` và `nav_nodes.json`. Nếu có thể, tạo thêm viewer Three.js nhỏ để kiểm tra GLB.
- Không dừng ở bản mô tả hoặc pseudocode. Phải tạo file sử dụng được.

## Mặt bằng bắt buộc

Hệ tọa độ dùng mét, Y hướng lên. Tâm khuôn viên là `(0, 0, 0)`. Trục X chạy Tây–Đông. Trục Z chạy Nam–Bắc.

- Khuôn viên trong tường: X từ `-70` đến `70`, Z từ `-60` đến `60`.
- Mặt sân chính: Y = `0`.
- Tường bao cao `3 m`, dày tối thiểu `0.35 m`, kín toàn bộ chu vi.
- Cổng chính rộng `11 m`, ở chính giữa tường Nam tại `(0, 0, -60)`. Cổng có hai cánh và trạng thái khóa/mở để test collider.
- Ngoài tường Nam chỉ có đường dân cư/backdrop, không cho player hoặc AI đi vào.

### Bảng bố trí chuẩn

| Khu | Tâm X,Z | Kích thước gần đúng | Yêu cầu |
| --- | --- | --- | --- |
| Cổng chính | `0,-60` | rộng 11 m | Hai trụ, mái cổng, hai cánh khóa |
| Sân đệm | `0,-45` | `34 × 14 m` | Bảo vệ bên Tây, nhà xe bên Đông |
| Bảo vệ | `-20,-45` | `10 × 8 m` | Một cửa, bàn trực, camera |
| Nhà xe | `42,-42` | `22 × 14 m` | Mái, giá xe, lối đi xuyên suốt |
| Sân trường | `0,-22` | khoảng `70 × 32 m` | Cột cờ, đài phun thấp, cây và ghế |
| Tòa chính | `0,-8` | `62 × 18 m` | 2–3 tầng, sảnh giữa, cầu thang, hành lang |
| Thư viện | `-46,-8` | `22 × 20 m` | Kệ sách, bàn đọc, phòng thủ thư |
| Hành chính | `46,-8` | `22 × 20 m` | Văn phòng, phòng camera, hồ sơ, y tế nhỏ |
| Phòng lab | `-45,20` | `24 × 18 m` | Bàn lab, tủ hóa chất, bảng điện |
| Dãy lớp phụ | `48,20` | `36 × 18 m` | Hành lang có mái, nhiều cửa phòng |
| Hành lang Bắc | `0,20` | nối Tây–Đông | Nối lab, tòa chính, dãy lớp và sân thể chất |
| Sân thể chất | `-12,42` | `32 × 24 m` | Sân đa năng, đường chạy ngắn, khán đài |
| Kho dụng cụ | `-48,42` | `16 × 12 m` | Kệ, thùng, cửa khóa |
| Phòng y tế | `51,42` | `16 × 12 m` | Giường, tủ thuốc, bàn trực |

Có thể điều chỉnh mỗi tâm tối đa 3 m để tránh giao nhau, nhưng phải giữ đúng quan hệ không gian và ghi thay đổi vào `layout.json`.

## Luồng di chuyển phải có

1. Cổng chính → sân đệm → sân trường → sảnh tòa chính.
2. Sân trường → thư viện → lab → hành lang Bắc.
3. Sân trường → hành chính → dãy lớp phụ → hành lang Bắc.
4. Hành lang Bắc → sân thể chất → kho dụng cụ → y tế.
5. Có ít nhất hai đường vòng kín để player và AI có thể né hoặc đuổi nhau, không dùng đường cụt dài.
6. Lối chính rộng tối thiểu `2.4 m`, hành lang trong nhà rộng tối thiểu `2.0 m`, cửa dùng cho AI rộng tối thiểu `1.4 m`.

## Phong cách đồ họa

- Low-poly sạch, giữ cảm giác trường học Việt Nam với tường kem, chân tường vàng nhạt, mái đỏ hoặc xanh xám, cửa xanh và sân lát xám.
- Dùng primitive/procedural mesh có chi tiết hợp lý. Mỗi tòa cần cửa, cửa sổ, mái, viền tường, biển khu vực và nội thất cơ bản.
- Cây, bồn hoa, ghế, đèn sân, thùng rác, bảng tin và giá xe phải được bố trí có chủ ý.
- Không dùng placeholder trắng hoặc các khối không material trong bản bàn giao.
- Props lặp lại phải dùng `InstancedMesh` hoặc geometry/material dùng chung.
- Không đặt hai mặt opaque đồng phẳng. Decal phải lệch mặt nhỏ có kiểm soát hoặc dùng polygon offset riêng cho decal.

## Collision và grounding

- Player dùng capsule hoặc cylinder collider, bán kính khoảng `0.35 m`, cao khoảng `1.7 m`.
- Collider của tường/cửa/props lớn phải sinh từ cùng dữ liệu transform với mesh.
- Tường dài phải chia segment tại cửa. Không đặt một collider xuyên qua cửa nhìn thấy được.
- Mọi prop và item trang trí phải raycast xuống sàn trước khi chốt vị trí.
- Kiểm tra tâm và bốn góc footprint. Không cho vật thể lơ lửng, lún sàn, nằm xuyên tường hoặc đè lên prop khác.
- Khóa biên khuôn viên. Player không được rơi khỏi map hoặc đi vào khu dân cư backdrop.
- Tạo chế độ debug bật/tắt collider bằng phím `C`.

## Navigation và AI test dummy

- Tạo `nav_nodes.json` hoặc graph runtime sau khi collider hoàn tất.
- Nav node cách nhau khoảng `1.5–2.5 m`, không nằm trong collider và có clearance ít nhất `0.45 m`.
- Kết nối node chỉ khi segment đi được và không cắt tường.
- Thêm một AI capsule đơn giản để kiểm tra, gồm `PATROL`, `INVESTIGATE`, `CHASE`, `SEARCH`.
- AI chỉ thấy player qua FOV + line-of-sight raycast.
- Nhấn `N` để phát tiếng động tại vị trí player. AI phải chạy tới điểm phát tiếng rồi tìm kiếm xung quanh.
- AI dùng pathfinding trên graph, raycast trước/trái/phải để né vật cản, repath khi bị chặn và unstuck sau 1.8 giây.
- AI không teleport trước mặt player. Khi cần đưa AI về gần để test, chọn nav node cách player 14–28 m, ngoài camera frustum và không có line of sight.
- Tạo chế độ debug nav bằng phím `V`.

## Ánh sáng ngày đêm

- Tạo các profile `DAY`, `DUSK`, `TWILIGHT`, `NIGHT` và `BLACKOUT`.
- Mỗi profile điều khiển đồng bộ sky, ambient/hemisphere, directional light, fog, exposure và đèn khu vực.
- DAY phải sáng tự nhiên. NIGHT phải tối rõ, nhưng cửa, hành lang và lối chính vẫn đọc được nhờ đèn trường.
- BLACKOUT nhân giảm độ sáng profile hiện tại, không đặt ambient về một giá trị sáng cố định.
- Phím `L` chuyển profile để test.

## Mobile và hiệu năng

- Responsive cho PC, mobile ngang và mobile dọc.
- Có joystick cảm ứng, vùng vuốt nhìn và nút chạy/tương tác tối thiểu 44 px.
- Camera cập nhật FOV, aspect, renderer size và DPR khi resize/xoay máy.
- DPR giới hạn theo chất lượng, tối đa khoảng 1.5 trên mobile.
- Dùng chunk 20–30 m hoặc grid hợp lý. Chỉ hiện chi tiết gần player, preload chunk kề bên.
- Mục tiêu khoảng dưới 150 draw calls ở mobile medium khi đứng trong sân chính.
- Có LOD hoặc ẩn props nhỏ ở xa.

## File phải tạo

### MODE A

```text
index.html
src/main.js
src/campus-layout.js
src/campus-builder.js
src/collision.js
src/navigation.js
src/ai-test.js
src/mobile-controls.js
src/lighting.js
data/layout.json
data/colliders.json
data/nav_nodes.json
vendor/three.min.js
README.md
QA_REPORT.md
```

Nếu dùng module khác của Three.js, đặt chúng trong `vendor/`. Không phụ thuộc CDN.

### MODE B

```text
school_campus_140x120.blend
school_campus_140x120.glb
build_school_campus.py
layout.json
colliders.json
nav_nodes.json
viewer/index.html
README.md
QA_REPORT.md
```

GLB phải đặt tên node rõ ràng theo nhóm `MAP_`, `BUILDING_`, `PROP_`, `COLLIDER_`, `NAV_`, `DOOR_`. Không gộp toàn bộ map thành một mesh duy nhất.

## Kiểm thử bắt buộc

- Chạy qua HTTP server, không mở bằng `file://`.
- Test đường đi tới tất cả khu trong bảng bố trí.
- Test bốn cạnh tường và cổng đóng/mở.
- Test 20 vị trí props ngẫu nhiên về grounding và overlap.
- Test AI đi từ sân chính tới Tây, Đông và Bắc.
- Test tiếng động sau một bức tường khiến AI tìm đường vòng.
- Test DAY/NIGHT từ cùng camera và ghi kết quả vào QA.
- Test desktop, viewport mobile dọc và mobile ngang.
- Không được báo hoàn thành nếu console còn lỗi hoặc có resource 404.

## Cách bàn giao

1. Tạo toàn bộ file và chạy test.
2. Nêu ngắn các quyết định bố cục và giới hạn còn lại.
3. Đóng một ZIP duy nhất tên `SchoolCampus_140x120_Arena_COMPLETE.zip`.
4. Nếu môi trường không cho xuất ZIP, in đầy đủ cây file và nội dung từng file để người dùng lưu lại.

Nếu gần chạm giới hạn context/token, dừng tại file đang hợp lệ. Không bắt đầu hạng mục mới và không giả vờ đã test. Chỉ ghi ngắn file nào đã tạo, file nào còn thiếu để tài khoản khác tiếp tục.
