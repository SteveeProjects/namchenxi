# HƯỚNG DẪN TÍCH HỢP & PHÁT TRIỂN TRỰC TIẾP TRÊN ANDROID (KHÔNG CẦN PC)
**Dự án:** Trốn Thoát Khỏi Nam Chen-Xi  
**Trạng thái hiện tại:** Standalone Asset Pack đã chuẩn hóa (Chưa gắn vào Engine Project hoặc xuất APK)  

---

## 1. LỰA CHỌN ENGINE CHO QUY TRÌNH ANDROID-FIRST (KHÔNG CÓ PC)
Do dự án định hướng phát triển trực tiếp trên thiết bị Android mà không phụ thuộc vào PC:
- **Giải pháp số 1 (Khuyên dùng trực tiếp trên điện thoại/máy tính bảng Android):** **Godot Engine 4.x (Bản chính thức trên Google Play Store)**.
  - Godot 4 chạy trực tiếp Editor đầy đủ trên Android, hỗ trợ import trực tiếp chuẩn `.glb` (glTF 2.0) bao gồm cả Mesh, Vertex Color (`COLOR_0`), Skeleton 19 xương (`Skin`) và toàn bộ `AnimationPlayer` clips chỉ bằng thao tác chạm kéo thả.
- **Giải pháp số 2 (Nếu dùng Cloud/PC sau này):** **Unity 2022/6000 LTS (URP)**.

---

## 2. CÁC BƯỚC TÍCH HỢP VÀO GODOT 4 TRÊN ANDROID (10 PHÚT)
1. **Khởi tạo Project:**
   - Mở ứng dụng **Godot Engine 4** trên Android -> Tạo Project mới với Renderer **Mobile** hoặc **Compatibility** (OpenGL ES 3.0 tối ưu cho mọi chip Snapdragon/MediaTek/Mali).
   - Giải nén `tron_thoat_asset_pack_fixed.zip` vào thư mục gốc của project.
2. **Dựng Map Trường Học 1 Tầng & Collision:**
   - Tạo Scene mới `School_1F_Main.tscn` (Root node: `Node3D`).
   - Kéo `assets/maps/graybox/school_1f_graybox.glb` vào Scene tại tọa độ `(0, 0, 0)`.
   - Kéo `assets/maps/graybox/school_1f_collision_proxy.glb` vào Scene tại `(0, 0, 0)`:
     - Chọn node `school_1f_collision_proxy` -> Trên thanh công cụ 3D bấm **Mesh -> Create Trimesh Static Body** (hoặc trong tab Import chọn tạo `StaticBody3D` tự động cho từng submesh `Col_*`).
     - Ẩn hiển thị (`Visible = off`) của `school_1f_collision_proxy` để chỉ dùng làm tường/sàn vật lý.
3. **Bật Hiển Thị Màu Vertex Color (`COLOR_0`) Cho Vật Liệu:**
   - Các model `.glb` trong gói sử dụng màu Vertex Color kết hợp UV để đạt **1 Draw Call duy nhất/model**.
   - Trong Material của Godot (`StandardMaterial3D`): Bật mục **Vertex Color -> Use As Albedo = On**.
   - Nếu muốn phủ thêm vân bề mặt (gạch, gỗ, bê tông), kéo các texture `512x512` từ `assets/materials/textures/tex_01..10.png` vào ô **Albedo -> Texture**.
4. **Đưa Nhân Vật Đã Rig & Animation Vào Scene:**
   - **An (Player):** Kéo `assets/characters/an/v1/an_v1_rigged_animated.glb` (bản nhẹ 1.463 tris) hoặc `assets/characters/an/v2/an_v2_rigged_animated.glb` (bản chi tiết 2.453 tris) vào vị trí `(0, 0, -10.5)`. Bên trong node đã có sẵn `AnimationPlayer` với 6 clip (`Idle`, `Walk`, `Run`, `Crouch`, `Interact`, `Fear_LookAround`).
   - **Đăng (Companion):** Kéo `assets/characters/dang/model/dang_character_lowpoly.glb` vào `(1.2, 0, -10.5)` (có sẵn 4 clip: `Idle`, `Walk`, `Run`, `Wave`).
   - **Nam Chen-Xi (Stalker NPC):** Kéo `assets/characters/nam/model/nam_character_lowpoly.glb` vào Phòng Giám Thị `(18.5, 0, -8.8)` (có sẵn 3 clip: `Idle_Threatening`, `Walk_Stalking`, `Run_Chasing`).
