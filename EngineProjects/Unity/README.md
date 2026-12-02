# Unity authoring project

Mở thư mục này bằng Unity 2022.3 LTS. Project cài glTFast để Unity nhận các file GLB.

Sau khi Package Manager hoàn tất, chọn **Tools → Nam Chen-Xi → Import Shared Assets and Build Preview**. Unity sẽ lấy toàn bộ model, âm thanh, texture và JSON từ `../../SharedAssets`, tạo prefab hợp lệ và scene preview.

Project Unity là môi trường authoring/import asset và các controller C# nền móng. Gameplay hoàn chỉnh V44 hiện là Three.js trong `index.html` ở gốc gói. JavaScript/HTML không tự chuyển thành C# hoặc scene Unity khi import.
