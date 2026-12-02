# V53 COMPLETE SOURCE

## Bản nào chứa game gốc

| Thành phần | Có thể mở bằng | Trạng thái |
| --- | --- | --- |
| `index.html` và các file `v*.js` ở gốc | Chrome, Safari, Firefox qua HTTP | Bản chơi V53. Có cốt truyện, âm thanh, save, puzzle và ending của V44 trong khuôn viên 140 × 120 m. |
| `EngineProjects/Godot4/project.godot` | Godot 4.7.2 | Port native nền móng. Chạy được nhưng chưa tương đương V44. |
| `EngineProjects/Unity` | Unity 2022.3 LTS | Project authoring/import. Có controller C# nền móng và công cụ nhập toàn bộ SharedAssets. Chưa phải bản game V44 port sang Unity. |
| `SharedAssets`, `assets`, `source` | Godot, Unity, Blender và công cụ ngoài | Toàn bộ asset dùng chung, file authoring, dữ liệu collision/nav, model, texture, âm thanh và script build/QA. |

HTML/JavaScript, GDScript và C# là ba runtime khác nhau. Việc mở cùng một ZIP trong Godot hoặc Unity sẽ nhập được source/asset tương ứng, nhưng không tự chuyển gameplay Three.js thành scene và script của engine.

APK Godot Đợt 4 không được đưa vào ZIP source này vì nó thiếu menu/cốt truyện V44, save tương thích, toàn bộ âm thanh, hệ thống ending, Credits/After Credits và nhiều cơ chế gameplay gốc. Muốn có APK giống bản V44 cần port từng hệ thống từ JavaScript sang GDScript hoặc C# và kiểm thử lại. ZIP này giữ nguyên tất cả source cần cho quá trình đó.

## Chạy bản đầy đủ

Từ thư mục gốc đã giải nén:

```bash
python -m http.server 3000 --bind 127.0.0.1
```

Mở `http://127.0.0.1:3000/` trên chính thiết bị chạy server.

## Push lên Git bằng Termux

```bash
termux-setup-storage
cd /sdcard/Download
unzip NamChenXi_V53_COMPLETE_SOURCE.zip -d NamChenXi-V53
cd NamChenXi-V53
git init
git branch -M main
git config --global --add safe.directory "$PWD"
git add -A
git commit -m "Publish Nam Chen-Xi V53 COMPLETE SOURCE"
gh repo create NamChenXi-V53 --public --source=. --remote=origin --push
```

Nếu repo đã tồn tại trên tài khoản:

```bash
git remote add origin https://github.com/TEN_GITHUB/NamChenXi-V53.git
git push -u origin main
```

Nếu `origin` đã có:

```bash
git remote set-url origin https://github.com/TEN_GITHUB/NamChenXi-V53.git
git push -u origin main
```

Chạy `git init` trong thư mục `NamChenXi-V53` chứa `index.html`.

## Mở bằng Godot

Trong Godot Project Manager chọn **Import**, trỏ tới:

```text
NamChenXi-V53/EngineProjects/Godot4/project.godot
```

Chờ import hoàn tất rồi bấm F6/F5. Godot project là nhánh port để tiếp tục phát triển. Bản web hoàn chỉnh vẫn nằm hai cấp phía trên.

## Mở bằng Unity

Trong Unity Hub chọn **Add project from disk**, trỏ tới:

```text
NamChenXi-V53/EngineProjects/Unity
```

Dùng Unity 2022.3 LTS. Đợi Package Manager cài glTFast, rồi chọn **Tools → Nam Chen-Xi → Import Shared Assets and Build Preview**. Công cụ sao chép `SharedAssets` vào cache import bị Git bỏ qua, tạo prefab hợp lệ cho An, Đăng, Thịnh và Nam, sau đó tạo scene preview.

Các file prefab ba dòng cũ đã được bỏ vì đó không phải YAML Unity hợp lệ. Danh sách nguồn model vẫn được giữ trong công cụ importer và lịch sử Git.

## Tạo lại ZIP và kiểm tra toàn vẹn

```bash
python source/package_v40.py
node verify_package.cjs
node source/check_complete_source.cjs
```

ZIP mới nằm tại `dist/NamChenXi_V53_COMPLETE_SOURCE.zip`. Script giữ source, asset, dữ liệu authoring, QA và cấu hình engine, đồng thời bỏ cache và file build.
