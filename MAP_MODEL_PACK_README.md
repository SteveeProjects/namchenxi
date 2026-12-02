# GÓI MODEL 3D MAP

Gói model-only chứa model kiến trúc, mặt bằng, phòng học, cổng, tường, nội thất, props, collision proxy và file Blender dùng cho map. Cấu trúc thư mục được giữ nguyên để Claude đối chiếu đường dẫn trong source.

Các file quan trọng:

- `source/school_campus_v40_highdetail.glb`: sơ đồ 3D tham chiếu 140 × 120 m.
- `assets/maps/graybox/school_1f_graybox.glb`: graybox trường gốc.
- `assets/maps/graybox/school_1f_collision_proxy.glb`: proxy va chạm gốc.
- `assets/environment_v20/sections/`: các section tòa chính, tòa phụ, sân, hồ và kho.
- `assets/environment/`: kit kiến trúc, cửa, cổng, phòng học và điện.
- `assets/props/`: đồ nội thất, giấy tờ, vật phẩm gameplay và ánh sáng.
- `SharedAssets/Environment` và `SharedAssets/Props`: asset dùng chung cho project engine.
- `models/`: các công trình phụ.
- `source/Campus_V43.blend`: file Blender authoring của tuyến map V43.
- `MAP_MODEL_CATALOG.json`: kích thước, SHA-256 và metadata GLB của từng file.

Model nhân vật không nằm trong gói model-only vì yêu cầu này tập trung vào map. Gói Claude COMPLETE giữ toàn bộ project và asset nhân vật.
