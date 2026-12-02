# Godot 4.7 · Đợt 1–4

Đây là bản port native đang phát triển. Nó có An, 18 đồ nhặt, Nam và tuyến ba câu đố để mở cổng chính, nhưng chưa chứa toàn bộ gameplay, UI, âm thanh, save và ending của V44. Bản hoàn chỉnh hiện chạy bằng Three.js từ `../../index.html`.

Mở thư mục này bằng Godot 4.7.x để tiếp tục port hoặc kiểm thử nền móng native.

Xem [Hướng dẫn vận hành và chơi bản Đợt 4](RELEASE_GUIDE.md) để tải đúng gói, triển khai GitHub Pages, xuất lại APK hoặc xem kết quả QA.

## Mở trên PC và Android

1. Trong Godot Project Manager, chọn **Import** rồi mở `EngineProjects/Godot4/project.godot`. Nếu chép riêng dự án sang điện thoại, chép nguyên thư mục `Godot4`, gồm cả `assets/`.
2. Chờ lượt import đầu hoàn tất. Góc trên của Editor phải hiện **Compatibility**. Nếu máy đang giữ thiết lập import cũ, chọn GLB liên quan trong FileSystem, mở **Import → Reimport** rồi chờ xong.
3. Bấm **F5 → Vào trường**. Trên PC dùng WASD, giữ/kéo chuột trái để nhìn, Shift để chạy và E để tương tác. Trên điện thoại kéo bên trái để đi, vuốt bên phải để nhìn, giữ **Chạy** và bấm **Tương tác**. Có thể chạy và điều khiển joystick bằng hai ngón riêng.
4. Khi export, cài export templates Godot 4.7.2. Các preset đã bao gồm `assets/data/*.json`. Android cần SDK và thiết lập ký phù hợp. iOS cần export qua Godot trên macOS, sau đó ký và chạy bằng Xcode.

`SchoolCampus.tscn` có sẵn collider và NavMesh đã bake, nên mở và chạy ngay sau khi import. Bật **Debug → Visible Collision Shapes** và **Debug → Visible Navigation** để xem khi chạy. Khi chỉnh collider trong scene, mở `SchoolCampus.tscn`, chọn `NavigationRegion3D` → **Bake NavigationMesh**, rồi lưu scene và resource. Bake lấy collider lớp 1 thuộc hai nhóm nguồn `SchoolCollision` và `Expansion`. Nếu chỉnh GLB gốc hoặc generator `campus_layout.gd`, dùng lệnh tạo lại collider và NavMesh ở cuối tài liệu.

## Tuyến puzzle native · Đợt 3

1. Đọc bảng phân công ở sân chính. Theo mục tiêu ở góc phải, đọc hồ sơ tại **Thư viện** (Tây), **Lab** và **Kho thể chất** (Đông). Bấm tiêu đề mục tiêu để thu gọn hoặc mở hướng dẫn.
2. Tới **Hành chính** (Tây), dùng khóa kho điện. Mỗi hồ sơ cung cấp một năm và một số. Bảng nhập mã giữ các ghi chép đã đọc.
3. Nhặt ba cầu chì ở **tủ hành chính**, **Thư viện** và **Kho thể chất**. Đến bảng mạch trong Lab, lắp đủ và đọc sơ đồ trước khi gạt. Sai thứ tự đặt lại các công tắc, còn cầu chì vẫn lắp.
4. Khi có điện, thu ấn la bàn ở Thư viện, lăng kính ở Lab và huy hiệu ở Kho thể chất. Đem về bàn xác nhận Hành chính. Bấm từng ô để đổi hiện vật rồi bấm **Xác nhận vị trí**.
5. Tới cổng chính cuối sân Nam và đi qua cổng. Trò chơi xác nhận An đã thoát rồi cho về menu.

Đáp án để QA nhanh. Mã là **257**. Thứ tự mạch là **Bơm → Quạt → Đèn**. Hiện vật từ trái qua phải là **Huy hiệu → Ấn la bàn → Lăng kính**.

Các bảng đọc và giải đố tạm dừng An và Nam. Trạng thái puzzle gắn với lượt chơi trong scene. Thử lại hay khởi động lượt mới sẽ đưa nhiệm vụ về đầu.

## Kiểm tra node trong Editor

- Mở `SchoolCampus.tscn`. `PuzzleManager` phát `progress_changed` cho bảng hướng dẫn và `puzzle_completed` cho tủ điện, cổng và kết thúc. Trạng thái tách khỏi túi đồ cũ.
- `PuzzleStations` chứa các `Marker3D` có `station_id`, tủ `ElectricLocker` và vùng `Exit` bên kia cổng. Nếu dời marker, đặt chân marker trên sàn, chừa khoảng đứng trong 1,94 m và một đường nhìn liền tới mặt tương tác. Thư viện ở x = −96, z = −30; Lab x = 96, z = −30; Hành chính x = −96, z = 29; Kho thể chất x = 96, z = 29.
- `Overlay/MissionInterface` nằm trong CanvasLayer có sẵn. `Tracker` dùng panel neo góc phải, `Modal` dùng vùng cuộn và giữ nút **Đóng** trong tầm bấm. E trên PC và nút **Tương tác** dùng chung đường gọi. Nút cảm ứng cũng nhận ngón phụ khi đang giữ joystick.
- `Expansion/MainGateLocked` có collider riêng và hai pivot `LeftLeaf`, `RightLeaf`. Khi giải xong, collider tắt và hai cánh mở. NavMesh giữ biên phía trong để Nam đứng trong trường. Project hiện đã có sẵn toàn bộ liên kết.

## File thay đổi · Đợt 3

- Mới `scripts/gameplay/puzzle_manager.gd`, `puzzle_station.gd`, `scenes/levels/PuzzleStations.tscn`, `scenes/ui/MissionInterface.tscn`, `scripts/ui/mission_interface.gd` và `tests/phase3_puzzles_smoke.gd`.
- Sửa `scenes/levels/SchoolCampus.tscn`, `scripts/levels/school_campus.gd`, `scripts/levels/campus_layout.gd`, `scripts/player/player.gd`, `scripts/input/mobile_multitouch_controller_v22.gd` và kiểm tra collider cổng trong `tests/phase1_smoke.gd`. Tái xuất `CampusExpansion.tscn` và các tài nguyên từ script bake. Các script mới có metadata `.uid`.

## AI Nam · Đợt 2

- NavMesh 2.146 polygon. Bán kính bake 0,40 m, chiều cao 1,80 m, bậc tối đa 0,24 m, dốc tối đa 42°. Capsule thật bán kính 0,33 m. NavMesh dừng phía trong cổng khóa.
- Đổi đích tối đa mỗi 0,20 giây khi mục tiêu thay đổi đủ xa. Agent lấy điểm kế tiếp của đường đi ở mỗi bước vật lý. Bốn tia dò trước, thấp và hai bên đánh giá vật cản; capsule và NavMesh kiểm tra khoảng trống trước khi đánh lái. RVO xử lý vận tốc khi có agent hoặc vật cản điều hướng khác.
- Kẹt 1,7 giây thì yêu cầu tìm đường lại và thử bước sang điểm gần còn hợp lệ. Nếu waypoint tuần tra hết đường sau những lần thử lại, chuyển waypoint. Nam luôn di chuyển qua collider.
- Nam tuần tra theo `NamPatrol`, nghe bước chân theo vị trí tiếng động và có suy giảm qua tường. Tầm nhìn xét góc khoảng 119°, khoảng cách và tia tới người chơi. Khi mất dấu 1,35 giây, Nam tìm quanh vị trí thấy lần cuối rồi quay lại tuần tra. Khi bắt, signal `player_caught` mở hộp thoại **Thử lại** hoặc **Về menu**.

## Cấu trúc và hiệu năng

- Khuôn viên rộng 210×196 m. Hai đường ven nối sân Nam, sân Bắc và bốn khu hai cửa. Một hành lang nâng có cầu thang lên từ cả hai đầu. Tường và cổng khóa có collider xuyên suốt theo kích thước hiển thị.
- Map có 31.176 tam giác nguồn. Collider map gốc tạo từ GLB và lưu trong `SchoolCollision.scn`, phần mở rộng dùng BoxShape3D và mặt dốc convex. Đồ trang trí lặp dùng MultiMesh theo vùng 25 m và vật liệu. Nam dùng model LOD1 gốc.
- Cả PC và mobile dùng Compatibility. Scene khởi đầu nhẹ và tải map bằng ResourceLoader luồng nền. Mặt trời không dùng bóng động, đèn trang trí không tạo thêm nguồn sáng. Đã tắt SSAO, SSR, SDFGI, volumetric fog và import thêm shadow mesh/lightmap cho các GLB đang dùng.
- Layer 1 là vật cản trường, Layer 2 là An, Layer 3 là cảm biến đồ nhặt, Layer 4 là Nam. An và SpringArm dò Layer 1. Nam va chạm với Layer 1 và 2; tia và NavMesh xét Layer 1. Vật phẩm dò Layer 2 và kiểm tra đường nhìn.
- Pin và băng ghi tầng 2 vẫn giữ ID nhưng được chuyển đến bàn phòng lab và hành lang nâng phía Tây vì model Godot gốc chưa có hai mặt đỡ ở tọa độ cũ. Các món khác ưu tiên điểm từ dữ liệu gốc, dịch quanh điểm đó nếu cần mặt đỡ và khoảng trống.

## File thay đổi · Đợt 2

- `project.godot` khai báo layer Nam và kích thước ô NavMesh.
- `scenes/characters/NamChenXi.tscn` gắn model LOD1, capsule, agent và script.
- `scenes/levels/SchoolCampus.tscn` gắn Nam, các mốc tuần tra, region, collider và hộp thoại bắt được An. `SchoolCollision.scn` chứa collider map gốc.
- `scripts/ai/nam_ai_6state.gd` điều khiển tuần tra, điều tra, đuổi, tìm, dò vật cản và chống kẹt.
- `scripts/player/player.gd`, `scripts/input/mobile_multitouch_controller_v22.gd` và `scripts/levels/school_campus.gd` nối tiếng bước, chạy cảm ứng và luồng bắt được An.
- `scripts/levels/bake_school_navigation.gd` tạo collider và `assets/environment/school_navigation.res`. `assets/characters/nam_upgraded_lod1.glb` và `.glb.import` cung cấp model native. `tests/phase2_nam_smoke.gd` kiểm tra các tình huống AI.

## File thay đổi · Đợt 1

- Gốc repo có `.gitignore` cho cache, bản export và thông tin ký.
- `project.godot` đổi phiên bản, renderer, cấu hình màn hình, đầu vào và layer.
- `scenes/levels/MainMenu3D.tscn`, `SchoolCampus.tscn`, `CampusExpansion.tscn` là menu, scene chơi và sector hình học có thể xem trong Editor.
- `scenes/characters/An.tscn` gắn model gốc, capsule, camera và controller.
- `scripts/levels/main_menu.gd`, `school_campus.gd`, `campus_layout.gd`, `bake_campus_layout.gd` xử lý tải nền, map, đặt vật phẩm và tạo scene.
- `scripts/player/player.gd`, `scripts/input/mobile_multitouch_controller_v22.gd` xử lý di chuyển, camera, cảm ứng và tương tác.
- `scripts/gameplay/world_item_pickup_system_v23.gd` bổ sung nhận vật phẩm theo ID.
- `assets/environment/school_1f_graybox.glb`, `assets/characters/an_v2.glb` và `assets/data/world_pickup_items_v34.json` là bản sao các tài nguyên gốc đặt trong `res://`. Giữ metadata `.import` và `.uid` trong Git.
- `tests/phase1_smoke.gd` kiểm tra luồng mở game, input, map, va chạm, đường đi và vật phẩm.

## Kiểm tra từ terminal

Chạy từ gốc repo với Godot 4.7.x.

```sh
godot --headless --editor --path EngineProjects/Godot4 --import
godot --headless --path EngineProjects/Godot4 --script res://tests/phase1_smoke.gd
godot --headless --fixed-fps 60 --path EngineProjects/Godot4 --script res://tests/phase2_nam_smoke.gd
godot --headless --fixed-fps 60 --path EngineProjects/Godot4 --script res://tests/phase3_puzzles_smoke.gd
# Chỉ dùng khi cần tạo lại CampusExpansion.tscn từ thông số layout
godot --headless --path EngineProjects/Godot4 --script res://scripts/levels/bake_campus_layout.gd
# Tạo lại collider GLB và NavMesh sau khi thay đổi hình học nguồn
godot --headless --path EngineProjects/Godot4 --script res://scripts/levels/bake_school_navigation.gd
```

Kiểm tra bằng Godot 4.7.2 trên Linux headless. Đợt 2 kiểm tra tuần tra, né vật cản và đuổi bắt. Đợt 3 đi qua các điểm tương tác, thử sai và giải đúng cả ba puzzle, đi qua gate thật và về menu. Bài thử còn kiểm tra nhấp keypad trong lúc game dừng, tương tác ngón phụ và bố cục ở viewport PC, ngang nhỏ và dọc. Cần Android/iOS thật để đo FPS, RAM và cảm giác điều khiển. Save và các ending cốt truyện của bản web chưa được port.
