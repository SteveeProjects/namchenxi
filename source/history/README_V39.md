# Nam Chen-Xi V39 · Hồ sơ giám sát

## Chạy và đưa lên GitHub Pages

Giải nén toàn bộ ZIP, upload nội dung bên trong vào thư mục gốc repo. Bật GitHub Pages với main / (root). index.html, vendor/, models/, các JS/CSS phải cùng vị trí như trong ZIP. Không cần cài npm để chơi. Bản web dùng tài nguyên nội bộ, không cần CDN. Mở qua HTTP/HTTPS, không dùng file://.

## Nội dung tích hợp

- Map 250×250 giữ toàn bộ khu cũ; 125 chunk. Chunk ngoại vi dựng/gỡ hình học khi cần; chunk cũ vẫn tối ưu ẩn/hiện. Đường vành đai phía Nam đi qua x=-2,z=-112, vòng bên trái nhà kính tại x≈-7. Tám công trình ngoại vi ở x=±110, z=-88,-38,12,62.
- Tám camera trước tám phòng, phát hiện theo góc nhìn, tường che, tầng và thời gian lộ diện 1.5 giây. Đèn xanh/vàng/đỏ biểu thị nguồn/phát hiện/báo động. Camera gửi đúng vị trí vừa thấy cho Nam qua radio, không cập nhật liên tục vị trí đã khuất.
- Bốn khu điện: Tây Nam, Tây Bắc, Đông Nam, Đông Bắc. Tắt nguồn ngừng camera và thiết bị giải đố trong khu; công tắc nằm ở trạm điều khiển bên trái phía trong cửa mỗi phòng. Đèn báo/đèn trần đổi theo nguồn. Ánh sáng mặt trời và nền đêm vẫn dùng hệ thời gian cũ, không phải mô phỏng mất điện toàn cảnh.
- Cảnh giác cục bộ tăng sau camera/báo động và giảm theo thời gian. Trong khu bị cảnh giác, Nam nhạy tiếng động và tăng nghi ngờ nhanh hơn. Không có cooldown tự dò tọa độ người chơi.
- Ba nhóm thao tác mới tại trạm: đảo rơ-le, lặp nhịp ghi âm, xoay gương theo hướng. Rơ-le cấp lon gây tiếng, nhịp đúng cấp bộ dụng cụ, đọc gương cấp pin. Cờ nhận thưởng và thao tác dở được lưu để tránh nhận đồ lặp.
- Tuyến phụ lấy ba hồ sơ từ tám phòng; bộ ba thay đổi khi tạo game mới và giữ nguyên khi tải save. Giải thử nghiệm phòng, sau đó lấy hồ sơ ở trạm điều khiển. Giao đủ cho Thịnh hoặc bàn Cổng Nam x=-20,z=-71 để nhận hai pin, bộ dụng cụ và mở hai đường tắt.
- Đường tắt Tây Nam x=-89.8,z=-63 và Đông Bắc x=89.8,z=95 có cửa, va chạm và kết nối AI. Mở sau 1/2 hồ sơ hoặc dùng thẻ nhân viên. Hoàn thành tuyến phụ mở cả hai.
- Phòng y tế có hai lượt nghỉ an toàn, mỗi lượt 20 giây và hồi 35 thể lực. Không thể kích hoạt khi Nam cách phòng dưới 12m. Trạng thái nghỉ/cảnh giác/sụt điện chỉ chạy khi game đang chơi, không chạy trong pause, menu hay hộp giải đố.
- Sự kiện nhẹ theo chu kỳ 100 giây chơi: sụt điện cục bộ 18 giây, loa phát tiếng dẫn Nam đến điều tra nếu trong tầm nghe, thông báo radio. Không có sự kiện tự bắt hoặc teleport Nam.
- Nam nhớ khi thấy người chơi vào tủ, di chuyển theo đường đi rồi mở tủ và có cảnh bắt. Khi SEARCH, 12% khả năng kiểm tra một tủ gần vị trí đã thấy; chọn tủ không dựa vào việc người chơi đang trốn ở đâu. Bắt trực tiếp/từ tủ có kiểm tra tầm nhìn, giảm bắt xuyên tường. Dọn hình học cửa tủ sau cảnh bắt.
- An/Thịnh/Đăng có chi tiết huy hiệu nổi, đường may, cổ tay áo và bề mặt vải. Chi tiết phụ giảm theo khoảng cách/Low. Dùng rig và nhận dạng cũ; đây là nâng chi tiết model thủ tục, không phải thay toàn bộ bằng nhân vật quét 3D. Không nâng model Nam.
- Menu, chữ tiếng Việt, điều khiển cảm ứng, thông báo xoay ngang và nút công cụ tiếp tục dùng bản vá; thêm thanh tình trạng khu vực, Nhật ký và bảng nhiệm vụ. Phát hiện save tọa độ không hợp lệ; reset trạng thái truy đuổi tạm thời khi tải checkpoint, giữ vị trí đã lưu.

## Lưu và bản gốc

Save V36–V38 vẫn đọc được; phần V39 bắt đầu mặc định. Save gắn với trình duyệt/địa chỉ trang. Chọn game mới tạo tuyến hồ sơ mới. Tài nguyên gốc trong assets/, SharedAssets/, EngineProjects/, vendor/, models/ được giữ. Thay đổi V39 áp dụng cho web; project Unity/Godot đi kèm là tài nguyên gốc.

ASSET_MANIFEST.json ghi kích thước và SHA-256. Có Node thì chạy `node verify_package.cjs` để kiểm tra gói. source/ chứa các script nâng cấp/kiểm thử; build_v39.cjs nhận bản V38 làm đầu vào.

Đọc QA_REPORT.md để biết phạm vi đã kiểm tra. Chưa đo FPS/RAM trên điện thoại thật; không coi đây là cam kết không còn lỗi trên mọi máy. Thiết bị yếu có thể mở ?safe=1 và chọn Low.
