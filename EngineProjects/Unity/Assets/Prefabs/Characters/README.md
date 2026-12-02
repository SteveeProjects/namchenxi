# Prefab được tạo trong Unity

Bốn file `.prefab` cũ chỉ là ba dòng văn bản tham chiếu, không phải YAML prefab hợp lệ của Unity. Chúng đã được thay bằng bộ tạo prefab có kiểm tra.

Mở project bằng Unity 2022.3 LTS, đợi Package Manager cài glTFast, rồi chọn:

**Tools → Nam Chen-Xi → Import Shared Assets and Build Preview**

Lệnh này sao chép nguyên `SharedAssets/` vào cache import bị Git bỏ qua, tạo prefab An, Đăng, Thịnh, Nam và scene `Assets/Scenes/CompleteAssetsPreview.unity`.
