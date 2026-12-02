# Hướng dẫn vận hành và chơi · Đợt 4

Bản phát hành dùng Godot 4.7.2 Stable, renderer Compatibility và texture ETC2/ASTC. Đây là bản Godot phát triển qua Đợt 1–3. Save và các ending của bản web V44 vẫn nằm trong bản web gốc. Tiến độ puzzle Godot gắn với lượt chơi và được đặt lại khi chọn **Thử lại** hoặc bắt đầu lượt mới.

## Tệp phát hành

| Nền tảng | Đường dẫn từ gốc repo sau khi export |
| --- | --- |
| Android 7+ ARM 32/64 bit | `EngineProjects/Godot4/builds/TruongHoc_Godot47.apk` |
| Web | `EngineProjects/Godot4/builds/TruongHoc_Godot47_Web.zip` |
| Web đã giải nén | `EngineProjects/Godot4/builds/web/index.html` cùng JS, WASM, PCK, worklets và ảnh bên cạnh |
| Windows x86-64 | `EngineProjects/Godot4/builds/TruongHoc_Godot47_Windows_x86_64.zip` |
| Linux x86-64 | `EngineProjects/Godot4/builds/TruongHoc_Godot47_Linux_x86_64.zip` |
| Gói tài nguyên | `EngineProjects/Godot4/builds/TruongHoc_Godot47.pck` |

Các tệp export nằm trong `builds/` ở máy build. GitHub Actions lưu chúng làm Artifacts hoặc đính kèm vào Releases theo tag. Kiểm tra gói bằng `sha256sum -c SHA256SUMS.txt` trong thư mục chứa các file tải xuống.

Gói bàn giao có thêm `TruongHoc_Godot47_Source.bundle` chứa bốn commit Godot từ Đợt 1 đến Đợt 4. Áp dụng bundle trong bản clone của `SteveeProjects/NamChenXi-V44` có commit gốc `71bd649`. Nếu giải nén bundle thẳng vào Downloads, dùng các lệnh sau trong thư mục clone. Có thể đổi đường dẫn cho đúng vị trí file đã giải nén.

```bash
git fetch origin
git bundle verify /sdcard/Download/TruongHoc_Godot47_Source.bundle
git fetch /sdcard/Download/TruongHoc_Godot47_Source.bundle godot/phase-4-release:refs/heads/godot/phase-4-release
git switch godot/phase-4-release
git push -u origin godot/phase-4-release
```

## Cài và chơi

1. **Android.** Tải `TruongHoc_Godot47.apk` hoặc giải nén Artifact `TruongHoc_Android` để lấy APK. Mở tệp từ **Downloads**, **Files** hoặc ZArchiver. Nếu Android hỏi, bật quyền **Cài ứng dụng không rõ nguồn gốc** cho đúng app đang mở APK rồi bấm **Cài đặt → Mở**. APK bàn giao dùng khóa ký thử nghiệm. Hồ sơ Android cũ có chữ ký khác sẽ cần APK cùng khóa hoặc cài mới sau khi tự sao lưu dữ liệu.
2. **Windows/Linux.** Giải nén ZIP, giữ file chạy và PCK cùng thư mục. Windows mở `TruongHoc_Godot47.exe`. Linux chạy `chmod +x TruongHoc_Godot47.x86_64` nếu mất bit thực thi khi giải nén, rồi chạy `./TruongHoc_Godot47.x86_64`.
3. **PCK.** Đặt PCK cùng thư mục với một bản Godot 4.7.2 phù hợp. Chạy `godot --main-pack TruongHoc_Godot47.pck` từ thư mục đó.
4. **Web.** Giải nén mọi file cùng cấp, gồm cả `.nojekyll`, rồi đưa thư mục lên máy chủ HTTP. Test nhanh bằng `python3 -m http.server 8040`, mở địa chỉ `http://localhost:8040/`. Trình duyệt cần WebGL 2 và WebAssembly. Template đơn luồng chạy được trên GitHub Pages với cấu hình HTTP mặc định.

Bấm **Vào trường**. PC dùng WASD, kéo chuột trái để nhìn, Shift để chạy và E để tương tác. Trên điện thoại kéo bên trái để đi, vuốt bên phải để nhìn, chạm **Tương tác** và giữ **Chạy** khi cần. Đọc bảng phân công ở sân chính và theo dõi gợi ý. Đọc hồ sơ để mở kho điện, tìm cầu chì và sửa bảng mạch Lab, rồi đưa ba hiện vật về bàn xác nhận Hành chính. Khi cổng chính mở, đi qua cổng để kết thúc lượt. Bảng giải đố dừng An và Nam trong lúc người chơi đọc hoặc nhập đáp án.

## Tự động build và public GitHub Pages

1. Push source có workflow `.github/workflows/godot-export.yml`. Mở **Actions → Godot 4.7 export → lượt chạy thành công → Artifacts** để lấy Android, Web hoặc PC/PCK.
2. Để xuất bản dưới **Releases**, tạo và push một tag bắt đầu bằng `v`, ví dụ `v1.0.0`. Workflow tự tạo release theo tag và đính kèm APK, các ZIP, PCK cùng checksum.
3. Để đưa bản Godot Web lên URL Pages của repo, đưa workflow lên nhánh mặc định. Trong **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**. Mở **Actions → Godot 4.7 export → Run workflow**, chọn nhánh mặc định, đánh dấu `publish_pages`, rồi chạy và mở URL ở job **pages**. Tuỳ chọn này đổi website tại URL Pages sang bản Godot. Nếu cần hai bản cùng online, dùng một repo Pages khác cho bản Godot.
4. Để ký mọi APK bằng cùng một khóa, thêm ba Actions secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_ALIAS` và `ANDROID_KEYSTORE_PASSWORD`. Khi chưa khai báo, CI ký debug bằng khóa tạo cho từng lượt chạy. APK từ hai lượt có thể cần cài mới nếu chữ ký khác nhau.

## Xuất lại trong Godot 4.7.2 Editor

1. Mở `EngineProjects/Godot4/project.godot` và kiểm tra renderer ở góc trên là **Compatibility**. Bấm **Editor → Manage Export Templates → Download and Install** để lấy template đúng 4.7.2 Stable.
2. Với Android, cài JDK 21, SDK Android gồm platform-tools và Build Tools 36.0.0. Điền JDK/SDK trong **Editor Settings → Export → Android**.
3. Vào **Project → Export → Android → Export Project**. Giữ **Export With Debug** cho bản thử, hoặc chọn keystore riêng và bỏ debug để ký phát hành. Preset dùng APK mặc định của Godot, nên không cần cài Gradle template.
4. Bấm **F5** để kiểm tra menu và vào trường. Dùng **Debug → Visible Collision Shapes** và **Debug → Visible Navigation** khi cần xem ranh giới và đường đi. NavMesh đã được bake sẵn. Nếu thay đổi collider, chọn `NavigationRegion3D` trong `SchoolCampus.tscn`, bấm **Bake NavigationMesh** và lưu thay đổi. Khi giữ cache import từ trước Đợt 4, chọn GLB của trường, An và Nam rồi bấm **Import → Reimport**.

Có thể chạy cùng quy trình build từ terminal.

```bash
cd EngineProjects/Godot4
bash tools/check_project.sh
bash tools/export_release.sh
bash tools/check_exported.sh
```

## Báo cáo kiểm thử và các bản vá

| Đã kiểm tra | Kết quả |
| --- | --- |
| Import và biên dịch GDScript trên Godot 4.7.2 | Import, kiểm tra cú pháp và ba bộ smoke test đạt. Kiểm tra 32 tệp nguồn với 28 đường dẫn `res://` duy nhất, cùng layer/mask, collider, vật phẩm và điểm tiếp cận các trạm. |
| Gameplay từ PCK tách khỏi source | Tải map, dùng bảng nhiệm vụ, thử phương án sai và giải đúng ba puzzle, Nam rượt đuổi/thử lại, mở cổng và đi qua cổng đạt. |
| Web ZIP qua HTTP | Chromium WebGL 2 mở trang ở đường dẫn con, tải màu model đúng và mở/đóng bảng phân công bằng chuột lẫn chạm. Đã thử desktop 960×540, dọc 390×740, ngang 740×390. Không có lỗi tải file hoặc lỗi runtime trong lượt smoke. |
| Android APK | `apksigner` xác minh v2/v3. Manifest khai API 24–36 và hai ABI ARM. |
| Linux và Windows | Linux x86-64 chạy từ executable và PCK. ZIP Windows x86-64 qua kiểm tra toàn vẹn và định dạng executable. |

- Sửa GLB của trường, An và Nam hiện trắng/xám bằng cách giữ màu vertex trong bước import. Màu và hình học vẫn dùng model nguồn.
- Kích hoạt đúng nút/mô tả cảm ứng trên Chrome Android và Safari iOS theo nhận diện thiết bị của Godot. Tăng kích thước nút và sửa ký tự bị thiếu glyph trên HUD.
- Chặn tín hiệu bắt người chơi đến muộn sau khi đã qua cổng, để màn kết thúc giữ đúng trạng thái. Kiểm tra đường NavMesh tới từng trạm sau khi hệ thống điều hướng đồng bộ.
- Sửa cấu hình SDK bị từ chối khi export APK mặc định. Bổ sung biểu tượng ứng dụng và hai Web Audio worklet bị thiếu trong ZIP Web.

Kiểm thử trên máy thật còn cần cho việc cài và chơi APK, Safari iOS và Windows. Kết quả Chromium Mobile dùng giả lập viewport và input. Workflow đã qua lint cục bộ, còn lượt CI và URL Pages sẽ có khi source được push và workflow chạy trên GitHub.
