# Trốn thoát khỏi Nam Chen-Xi · V53 COMPLETE SOURCE

Gói V53 chứa bản chơi Three.js tại `index.html`, project port native Godot và project nhập asset Unity. Bản web giữ tuyến nhiệm vụ, âm thanh, kho đồ, save và các kết thúc của V44.

Đọc `COMPLETE_SOURCE_GUIDE.md` để push Git, mở đúng project và hiểu phạm vi từng bản.

Khuôn viên 140 × 120 m giữ một cổng Nam. Hai dải sát tường là đường dạo. Phòng y tế chuyển về sân đệm và bảy trạm hồ sơ chuyển vào các khu bên trong. Hành lang Bắc nối sân vận động với hồ lớn, còn phần sân bóng và ao cũ trở thành vườn. Sân chính có thêm cây, bồn hoa, ghế, đèn và bảng chỉ đường. Bản web có preset Hoàng hôn (17:30) giữa chiều muộn và chạng vạng. Nhà xe có xe đạp, khu hồ có phao và gợn nước, khu văn thư có bàn lưu hồ sơ. V53 kiểm tra thêm điểm tựa cho 18 manh mối và khôi phục đúng tiến độ các câu đố điện, nước, cửa hầm và camera.

## Chạy thử

Giải nén **toàn bộ ZIP** và mở terminal trong thư mục chứa `index.html`.

```sh
python -m http.server 3000 --bind 127.0.0.1
```

Mở `http://127.0.0.1:3000/`. Đọc thông báo chia sẻ rồi chọn điều khiển điện thoại, PC hoặc tự nhận diện. Có thể đổi trong menu chính hoặc Pause → **Đổi thiết bị / Điều khiển**.

- PC: WASD di chuyển, chuột để nhìn, E tương tác, F thiết bị gần nhất, Shift chạy, J nhật ký, ESC tạm dừng. Giữ cách dùng chuột của bản gốc (nhấn/kéo vùng nhìn nếu chưa khóa con trỏ).
- Điện thoại dùng joystick trái, vuốt vùng phải để nhìn và chạm các nút hành động. Game tự bố trí lại khi xoay ngang hoặc dọc. Bấm **+** trên thẻ nhiệm vụ để mở chi tiết.
- Máy yếu: mở `?safe=1` hoặc Settings → Low. Có tùy chọn thu gọn HUD trong Pause.
- Nếu gặp màn hình lỗi WebGL, nút **Chế độ An toàn** thử WebGL 1 và cấu hình nhẹ. Dùng Chrome hoặc Safari cập nhật. Game cần ít nhất một ngữ cảnh WebGL hoạt động.

## Public GitHub Pages

1. Tạo repository trên GitHub. Upload **nội dung bên trong ZIP** vào thư mục gốc của nhánh `main`, sao cho `index.html` ở ngay gốc repo. Giữ nguyên chữ hoa/thường, `vendor/`, `assets/`, `SharedAssets/`, `EngineProjects/`, `models/`, `source/`, mọi JS/CSS và `.nojekyll`.
2. Vào **Settings → Pages → Build and deployment**. Chọn **Deploy from a branch → main → / (root) → Save**.
3. Chờ deployment hoàn tất, mở URL Pages do GitHub cấp, thường là `https://TEN-TAI-KHOAN.github.io/TEN-REPO/`.
4. Kiểm tra trên Chrome điện thoại và PC. Bản web đã được kiểm thử ở đường dẫn con `/game/`, không dùng đường dẫn asset tuyệt đối bắt đầu bằng `/`.

Nếu GitHub web UI không cho tải nhiều file cùng lúc, dùng Git/GitHub Desktop để commit toàn bộ thư mục đã giải nén. Không upload riêng file ZIP rồi mong Pages tự giải nén. Không cần thiết lập server Node, API hoặc bí mật triển khai.

Save nằm trong localStorage của trình duyệt theo origin. Khi thay bản web tại cùng GitHub Pages URL, tiếp tục bằng **Chơi tiếp**. V49 dùng `campusLayout` để chuyển checkpoint bốt bảo vệ V48 và checkpoint trong các tòa đã dời từ các bản trước. Tiến trình và kho đồ dùng các ID cũ.

V44 có Chơi mới và Chơi tiếp. Cảnh phiên tòa xuất hiện khi đi tới kết thúc tương ứng trong cốt truyện. Nếu checkpoint cũ nằm dưới hồ lớn, nhân vật được đưa lên bờ khi tải.

## Đường đi trong trường

Mặt bằng hiển thị 140 × 120 m. Code lưu tọa độ gốc của nhiệm vụ, collider và save trong lưới cũ để giữ các tầng và các khu có gameplay.

Cổng Nam dẫn tới hai lối đi vòng qua đài phun nước rồi nhập vào sân chính. Cánh Tây nối thư viện, phòng lab và vườn thực nghiệm. Cánh Đông nối hành chính với lối dạo trong tường bao. Hành lang Bắc, sân thể chất và cầu gỗ vẫn kết nối với các lối đi cũ.

| Khu | Tọa độ lưới gốc x, z | Nội thất / gameplay |
| --- | --- | --- |
| Thư viện cũ | -57, -5 | Cánh Tây, bên Nam phòng lab. Có kệ, bàn đọc và phòng thủ thư. |
| Phòng thí nghiệm mới | -56, 10 | Cánh Tây, theo lối lên vườn thực nghiệm. Cầu chì ở bàn cạnh tủ hóa chất. |
| Nhà thể chất / sân sau | -36, 75.5 | Từ quảng trường Bắc qua đường lát sát phòng nhiếp ảnh. Nhật ký ở khán đài. |
| Hành chính | 77, -11 | Cánh Đông, nối với lối dạo Đông. Lịch bảo trì ở bàn đối diện phòng camera. |

Xem tên bốn khu trên bản đồ toàn phần ở tầng 1. Mỗi tòa có lối nối ra sân ở hai đầu. Giải xong hồ sơ sẽ mở cửa sau cho cả người chơi và AI. Giao đủ bốn hồ sơ tại bàn Cổng Nam (-22, -71) để nhận hai pin và một ghi âm.

Puzzle lưu cả thao tác dở, manh mối đã đọc, vật phẩm nhiệm vụ, trạng thái cửa/nguồn và cờ thưởng. Pin/dụng cụ/thẻ/ghi âm tích hợp túi cũ; chìa/cầu chì/hồ sơ riêng hiển thị trong tuyến V40. Camera cho xem ảnh chụp thật của scene tại cửa mỗi khu, cập nhật bằng nút; gameplay tạm dừng khi xem.

An, Đăng, Thịnh được thêm chi tiết ba lô, đường viền, phụ kiện, đường tóc và sửa mái tóc che mắt. Giữ rig, animation và nhận dạng low-poly. Chi tiết phụ ẩn khi Low hoặc ở xa. Ngoại hình và asset Nam không đổi.

## Mã nguồn, kiểm thử và toàn vẹn

- GLB tham chiếu nằm tại `source/school_campus_v40_highdetail.glb`. Chạy `node source/build_v48_reference.cjs --check` để kiểm dữ liệu đã đo. Cổng, đường ngoài tường và đài phun dùng số đo GLB. Một số khối dịch khỏi vị trí trong GLB để giữ các phòng, tầng, collider và mốc nhiệm vụ gốc.
- `v48_campus.js` bố trí lối đi và sân đệm. `v48_surfaces.js` xén phần mặt phẳng vẽ trùng; `v48_lighting.js` điều khiển gradient bầu trời, sương và đèn theo giờ.
- `v40_runtime.js`: chọn điều khiển, thông báo chia sẻ, viewport, DPR, HUD, điều kiện mô phỏng và dừng âm thanh.
- `v40_world.js`: công trình, collider, điều hòa nav cũ/mới, puzzle và save.
- `v41_campus.js`: tường bao, chiếu nghỉ, va chạm khi đi bộ, hồi vị trí an toàn và chuyển vị trí save V40.
- `v42_campus.js` đối chiếu mặt/tường của model gốc, tìm mặt đỡ vật phẩm và tái tạo mạng đường đi theo độ cao, cửa và chướng ngại vật.
- `v43_campus.js` quản lý đường nội bộ, đồ trang trí, liên kết item với chunk, tra cứu vùng 50 m và dò vật cản cho Nam.
- `v43_boot.js` chuẩn bị WebGL 1/2, chế độ nhẹ và các API tương thích cần cho Safari cũ hơn.
- `source/Campus_V43.blend` chứa các mesh đường đi và bộ trang trí V43, chia theo vùng. `source/build_v43_blender.py` dựng lại file từ dữ liệu mesh của bài kiểm tra V43 khi đặt biến `CAMPUS_MESH_DUMP`.
- `v40_models.js`: nâng chi tiết ba nhân vật bằng các bone gốc.
- `source/` và `source/history/`: giữ script/tài liệu V39 cùng các công cụ V40. Project Unity/Godot đi kèm vẫn là file authoring gốc; nâng cấp này áp dụng cho bản web.
- `ASSET_MANIFEST.json`: SHA-256 và số byte của mọi file, trừ chính manifest. Chạy `node verify_package.cjs` để đối chiếu.
- `source/package_v40.py`: tạo lại manifest và ZIP COMPLETE bằng Python 3; mặc định ghi vào `dist/`.
- `QA_REPORT.md`: phạm vi kiểm thử, bằng chứng và giới hạn.

Với HTTP server đang chạy và Playwright đã cài, chạy `GAME_URL=http://127.0.0.1:8080/ node source/check_v42_campus.cjs`. Bài test đi cả bốn đường nối, lên/xuống năm cầu thang, kiểm tra tường bao và cho Nam tuần tra khi người chơi ẩn. `source/check_v41_campus.cjs` kiểm tra luồng nhặt cầu chì, thoát, chơi lại và đọc save. Có thể đặt `PLAYWRIGHT_MODULE` và `CHROMIUM_PATH` để trỏ đến bộ công cụ đã cài.

`source/check_v43_campus.cjs` kiểm tra tuyến Bắc–Nam, tám phòng thực hành, lối vòng, culling bằng chứng, hủy yêu cầu chunk cũ, tránh tường và khởi động WebGL với các cấu hình PC và điện thoại.

`source/check_v44.cjs` kiểm tra thông báo mới, menu, Credits ẩn danh, va chạm hai bờ, cầu gỗ, khôi phục vị trí và đường điều tra của Nam.

`source/check_v50_streaming.cjs` kiểm tra các mặt giữa chunk, mặt tiền tòa chính, vật phẩm theo mặt đỡ và va chạm tường lab. `source/check_v49_campus.cjs` kiểm tra ba lối đã gỡ rào, biên khuôn viên và cửa đang mở. `source/check_v48.cjs` đo độ sáng thực tế sau render. `source/check_v47.cjs` chạy hồi quy đường đi, vật phẩm, tuần tra, tiếng động và HUD trong ba viewport.
