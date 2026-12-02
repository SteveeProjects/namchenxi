# LỖI MAP CẦN CLAUDE XỬ LÝ

## Hiện trạng người chơi quan sát được

- Map vẫn có cảm giác nhiều khu đứng tách biệt, khó khám phá theo một tuyến tự nhiên.
- Có vật phẩm và hồ sơ lơ lửng hoặc nằm trên mặt đỡ không hợp lệ.
- Có tường hoặc cạnh công trình đi xuyên được.
- Nhiều mesh, mặt sàn, mái và props chồng nhau gây chập chờn/z-fighting.
- Một số model bị đè lên nhau, cấu trúc cũ còn sót trong khu đã dựng lại.
- Tường bao và cổng chưa luôn tạo thành một chu vi trường hợp lý.
- Cổng hoặc công trình có lúc đứng riêng, thiếu đoạn nối với sân và tường.
- Khu mới còn trống hoặc dùng primitive đơn giản dù source có model GLB/OBJ phù hợp.
- Map rộng làm Nam thường ở quá xa. Khi bị cản, AI có thể đâm vào vật cản hoặc giữ route lỗi.
- Nhạc truy đuổi từng tiếp tục sau khi đã thoát trạng thái chase.
- Trời tối còn sáng đều như ban ngày ở một số profile/sự kiện mất điện.

## Nguyên nhân kỹ thuật có khả năng cao

- Nhiều thế hệ world builder V32–V48 cùng dựng geometry tại vùng giao nhau.
- Render dùng phép scale/projection 140 × 120 m trong khi gameplay vẫn giữ lưới tọa độ cũ.
- Một số collider được khai báo tay, không sinh từ transform mesh cuối.
- Ground/path/courtyard được dựng bởi nhiều chunk với cao độ gần bằng nhau.
- Item snap từng dùng danh sách mesh quá rộng, có thể chọn mái hoặc surface thuộc chunk khác.
- Khu V40 có thể được dựng procedural và trùng với kiến trúc cũ đã có collider.
- Navigation được bổ sung qua nhiều phase, dễ giữ node/cạnh cũ sau khi map đổi.
- Nhiều hệ thống từng ghi trực tiếp `ambientLight.intensity`, làm mất profile thời gian hiện tại.

## Tiêu chí hoàn thành

- Đi bộ quanh toàn bộ tường bao không thoát được, chỉ cổng hợp lệ cho qua khi mở.
- Từ sân chính có ít nhất hai tuyến vòng tới Tây, Đông và Bắc.
- Mỗi khu có một nguồn kiến trúc hiển thị và một bộ collider tương ứng.
- Audit item báo 100% item có support mesh hợp lệ và gap đáy trong sai số nhỏ.
- Không có cặp mặt opaque đồng phẳng giao nhau đáng kể trong các chunk đang tải cùng lúc.
- AI đi tới nguồn tiếng động sau vật cản mà không xuyên collider, không đứng kẹt quá 2 giây.
- Chase audio dừng ở SEARCH/PATROL, pause, ending, load và menu.
- Ảnh cùng camera cho thấy day > dusk > twilight > night về độ sáng đo được.

