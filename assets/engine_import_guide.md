# HƯỚNG DẪN IMPORT VÀ TÍCH HỢP ASSET VÀO GAME ENGINE
**Dự án:** Trốn Thoát Khỏi Nam Chen-Xi (3D Low-Poly Horror trên Android)  
**Vai trò:** Technical Artist / Character Artist  

---

## 1. TỔNG QUAN HỆ THỐNG ASSET VÀ CẤU TRÚC THƯ MỤC
Toàn bộ asset đã được phân chia theo cấu trúc chuẩn công nghiệp, phục vụ pipeline từ concept, tài liệu kỹ thuật đến tích hợp engine:

```text
assets/
└── characters/
    ├── an/
    │   ├── model/                  # Quy chuẩn hình học, polycount budget, topology loops
    │   ├── textures/               # Bảng màu hex, thông số PBR/Toon material atlas
    │   ├── rig/                    # Cấu trúc xương Humanoid chuẩn (38 bones)
    │   ├── animations/             # Thông số Animation Controller & 6 trạng thái cốt lõi
    │   ├── previews/               # Turnaround trực giao (Front, Side, Back, 3/4) & Silhouette
    │   ├── expressions/            # 8 sprite biểu cảm UI thoại (Bình thường, Lo sợ, Giận dữ...)
    │   └── accessories/            # Chi tiết Balo, Nơ, Huy hiệu, Cổ áo đồng phục
    ├── npc_01/
    │   ├── document_portrait/      # Ảnh chân dung hồ sơ & Thẻ hồ sơ nhân chứng Trần Thu Hà
    │   ├── npc_01_full_body.png    # Thiết kế toàn thân (Tóc đen dài, nơ đỏ sẫm)
    │   └── profile_dossier.json    # Dữ liệu thoại & manh mối số 04
    ├── npc_02/
    │   ├── document_portrait/      # Ảnh chân dung hồ sơ & Biên bản sự việc Lê Minh Anh
    │   ├── npc_02_full_body.png    # Thiết kế toàn thân (Tóc buộc cao, cardigan sáng màu)
    │   └── profile_dossier.json    # Dữ liệu thoại & thẻ ra vào phụ
    └── npc_03/
        ├── document_portrait/      # Ảnh chân dung hồ sơ & Mật thư giải mã Nguyễn Hoàng Yến
        ├── npc_03_full_body.png    # Thiết kế toàn thân (Đeo kính, tóc tối màu)
        └── profile_dossier.json    # Dữ liệu thoại & bản đồ sơ tán
```

---

## 2. QUY CHUẨN KỸ THUẬT CHO MODEL 3D TRÊN ANDROID

### 2.1. Ngân sách Polycount (Polygon Budget)
- **Tổng số Triangle (Tris):** Tối ưu trong khoảng **5.000 – 6.500 tris** (tối đa 7.800 tris cho LOD0).
- **Phân bổ chi tiết:**
  - *Đầu & Tóc (Head & Hair):* ~2.400 tris (Khuôn mặt anime tối giản 800 tris, tóc khối stylized 1.600 tris).
  - *Thân áo sơ mi & Tay (Upper Body):* ~1.500 tris.
  - *Chân váy & Chân/Giày (Lower Body):* ~1.600 tris (Váy xếp ly 16-20 cạnh lượn sóng).
  - *Balo phụ kiện (Backpack Prop):* ~800 tris (Độc lập, có thể bật/tắt khi vào các phân cảnh đặc biệt).

### 2.2. Kích thước & Trục tọa độ (Scale & Coordinate Convention)
- **Tỉ lệ:** Metric 1:1. Chiều cao nhân vật An: **1,58 mét** (tỷ lệ nữ sinh Việt Nam độ tuổi 16-17).
- **Gốc tọa độ (Origin/Pivot):** Đặt tại tâm điểm giữa hai bàn chân `(0, 0, 0)`.
- **Hướng trục:**
  - *Unity:* Y-Up, Z-Forward (Left-Handed).
  - *glTF/Godot/Unreal:* Y-Up, Z-Forward hoặc X-Forward tùy engine. Khi export từ Blender cần kiểm tra "Apply Transform" để tránh scale = 100 hay góc xoay -90 độ trên trục X.

---

## 3. HƯỚNG DẪN TÍCH HỢP VÀO UNITY (URP - UNIVERSAL RENDER PIPELINE)

### 3.1. Thiết lập Texture & Material
1. Kéo thư mục `assets/characters/an/textures/` vào Unity Project (`Assets/Art/Characters/An/Textures/`).
2. **Texture Settings:**
   - Texture Type: `Default`.
   - Compression: `ASTC 6x6` hoặc `ASTC 8x8` cho Android (giảm RAM tối đa cho mobile).
   - Generate Mip Maps: Bật (`True`).
   - Filter Mode: `Bilinear`.
3. **Shader Khuyên dùng:**
   - Tạo Material `M_An_Toon` dùng Shader **URP/Toon** (Cel Shader) hoặc viết Custom Shader HLSL với 1-step Ramp Lighting.
   - Gán Ramp Texture từ thông số ánh sáng trong `material_specs.json`.
   - Tắt tính năng nhận nhiều bóng đổ thời gian thực phức tạp (chỉ nhận Shadow từ Main Directional Light / Flashlight của nhân vật).

### 3.2. Cấu hình Rigging & Mecanim (Humanoid Avatar)
1. Khi file model 3D (`.fbx` hoặc `.glb`) được đưa vào:
   - Chọn file model trong Project Window -> Chuyển sang thẻ **Rig**.
   - Animation Type: Chọn **Humanoid**.
   - Avatar Definition: Chọn **Create From This Model**.
   - Bấm **Configure...** để kiểm tra Bone Mapping:
     - Khớp các xương theo danh sách trong `humanoid_skeleton_spec.json`.
     - Đảm bảo các xương `Hips`, `Spine`, `Chest`, `Neck`, `Head`, `LeftUpperArm`, `LeftLowerArm`, `LeftHand`, `LeftUpperLeg`, `LeftLowerLeg`, `LeftFoot` khớp 100%.
2. **Dynamic Skirt (Tùy chọn Mobile):**
   - Không dùng Cloth Simulation của Unity (gây sụt FPS nặng trên chip Mali/Adreno tầm trung).
   - Sử dụng xương phụ (`Skirt_F_01`, `Skirt_B_01`) kết hợp script lò xo nhẹ (SpringBone / Animation Rigging Bone) hoặc bake trực tiếp vào clip animation.

### 3.3. Tích hợp Animation Controller
- Tạo Animator Controller `AC_An_Controller`:
  - **Trạng thái Mặc định (Base Layer):** `Locomotion_Idle` -> Chuyển sang `Locomotion_Walk` (Blend Tree theo biến `Speed`).
  - **Chạy (Run):** Kích hoạt khi nhấn nút chạy nhanh (`IsSprinting = true`).
  - **Cúi núp (Crouch):** Kích hoạt khi vào khu vực bàn học/tủ chứa (`IsCrouching = true`).
  - **Action Layer (Override Layer with Mask):** Áp dụng Avatar Mask chỉ tác động lên Upper Body để thực hiện `Interact_Phone_Check` (soi đèn pin/đọc điện thoại) ngay cả khi đang di chuyển.

---

## 4. TÍCH HỢP HỆ THỐNG NPC VÀ HỒ SƠ 2D (GAMEPLAY DOCUMENT SYSTEM)

Các NPC nữ sinh (NPC 1, NPC 2, NPC 3) phục vụ cốt truyện trinh thám - kinh dị thông qua hệ thống hồ sơ tài liệu nhặt được trong các phòng học:

1. **Sprite Thẻ Hồ Sơ:**
   - Import các file `npc_01_witness_dossier.png`, `npc_02_incident_report.png`, `npc_03_secret_clue_dossier.png` vào thư mục `Assets/UI/Inventory/Documents/`.
   - Texture Type: `Sprite (2D and UI)`.
   - Wrap Mode: `Clamp`.
2. **Dữ liệu Lore & Manh mối:**
   - Parse các file `profile_dossier.json` thành ScriptableObject trong Unity để hiển thị tên, phân loại, lời khai nhân chứng và vật phẩm mở khóa (chìa khóa, thẻ từ, bản đồ tầng 2).
3. **Biểu Cảm UI Thoại của An:**
   - Sử dụng 8 biểu cảm cắt sẵn từ `assets/characters/an/expressions/` để thay đổi avatar tương ứng với trạng thái tâm lý của An trong khung hội thoại khi tiếp cận các manh mối kinh dị.
