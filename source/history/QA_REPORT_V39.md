# V39 · Kiểm tra phát hành web

Các kiểm tra chạy trên Chromium 131 với WebGL SwiftShader, HTTP nội bộ, mô phỏng các kích thước màn hình. Không phải benchmark GPU thật của điện thoại.

## Đã xác nhận bằng kiểm tra tự động

- Khởi động và tải tài nguyên ở đường dẫn con /game/; không có page error, HTTP 4xx/5xx hay runtime request ngoài máy chủ trong lượt kiểm tra tích hợp.
- 125 chunk, 508 node AI. Các phòng ngoại vi có kết nối từ cổng; vị trí ở các góc map nằm trong ranh giới. Chunk ngoại vi gỡ và dựng lại được, giữ khu người chơi đứng.
- Tám thử nghiệm V38 giải đúng và được ghi vào localStorage. Tuyến nhiệm vụ V39 chọn ba phòng, lấy hồ sơ sau khi giải, bàn giao và phát thưởng một lần.
- Tắt/bật điện qua nút trạm. Điện tắt chặn thiết bị. Giải rơ-le và nhịp âm thanh, kiểm tra cờ phần thưởng còn sau tải save; bấm lại không nhân đồ.
- Camera phát hiện có thời gian lộ diện, báo đúng vị trí đã thấy; tắt nguồn thì không báo. Phòng nghỉ chặn phát hiện/nghe, lưu số lượt đã dùng.
- Hai đường tắt tạo đường đi ngắn hơn khi mở. Đã phát hiện và sửa vị trí cửa Đông Bắc đâm vào tường trạm bơm; loại điểm nav nằm trong vật cản. A* cũng được thử với chỉ số node vượt 512.
- Nam không chuyển sang điều tra người chơi chỉ vì hết cooldown; có phản ứng với điểm phát tiếng. Trốn tủ trước mặt và ngoài tầm nhìn được phân biệt. Lục soát có thể chọn tủ trống, không dùng trạng thái tủ có người để chọn mục tiêu. Cảnh bắt chuyển đến ending.
- An, Đăng, Thịnh mang bản nâng chi tiết; không áp dụng nâng model cho Nam. Kiểm tra tọa độ hình học hữu hạn, rig cũ được giữ. Có xem hình render nội bộ của cả ba nhân vật.
- Kiểm tra menu ở 360×740,740×360,1024×768. Một tiến trình trình duyệt riêng mô phỏng Android 390×740 và quyền fullscreen/orientation bị từ chối: overlay dọc hiện và chặn gameplay, đổi sang 740×390 thì overlay tắt; không có page error.
- Kiểm tra gói đối chiếu tài nguyên gốc bằng SHA-256; kiểm tra các URI dữ liệu nhúng còn nguyên; kiểm tra tham chiếu src/href nội bộ tồn tại. verify_package.cjs và unzip -t dùng cho gói cuối.

## Giới hạn

Chưa đo FPS/RAM trên Galaxy Note 9, chưa chơi hết mọi tuyến ending cũ hoặc kiểm từng va chạm trong cả map. Một số phòng dùng cùng bộ model kiến trúc. Nâng An/Thịnh/Đăng là bổ sung chi tiết rig/material/face, không phải ba nhân vật AAA mới. Các project Unity/Godot đi kèm vẫn là tài nguyên gốc; thay đổi áp dụng cho bản web.
