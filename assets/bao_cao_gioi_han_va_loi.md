# BÁO CÁO KỸ THUẬT, GIỚI HẠN MÔI TRƯỜNG VÀ ĐIỀU KIỆN NGHIỆM THU
**Dự án:** Trốn Thoát Khỏi Nam Chen-Xi (3D Low-Poly Horror trên Android)  
**Tác giả:** Technical Artist & Character Artist  
**Ngày kiểm định:** 31/10/2026  

---

## 1. KẾT QUẢ KIỂM TRA MÔI TRƯỜNG THỰC TẾ (BƯỚC 1 THEO QUY TRÌNH)

Theo điều kiện số 4 và số 7 trong yêu cầu kỹ thuật:
> *"Trước khi làm, kiểm tra công cụ và môi trường thực tế hiện có... Nếu môi trường không thể tạo hoặc export model 3D: Nói rõ giới hạn. Không giả lập file GLB/FBX. Không thay thế bằng ảnh PNG rồi gọi là model. Hoàn thành phần concept/texture/reference thực sự làm được. Đề xuất pipeline tiếp theo phù hợp."*

### Kết quả kiểm định môi trường thực thi (Sandbox Environment):
- **Phần mềm DCC (Digital Content Creation):** Không có Blender, Autodesk Maya, 3ds Max hay ZBrush (`which blender -> not found`).
- **Thư viện hình học 3D trong Python:** Không có `bpy`, `trimesh`, `pygltflib`, `open3d` (các lệnh import đều trả về `NOT available`).
- **Mạng ngoài (Internet Access):** Bị vô hiệu hóa hoàn toàn (không thể `pip install` hoặc cài gói ngoài).
- **Phần cứng đồ họa:** Không có GPU display / OpenGL viewport để sculpt, unwrap UV thủ công hay bake normal map.

### Đánh giá của Technical Artist:
- Việc cố tình viết script Python tạo ra một khối đa giác sơ cấp (như hình hộp hoặc hình trụ) hoặc gán ảnh 2D lên mặt phẳng (plane) rồi tuyên bố đó là "Model 3D của An có đầy đủ tóc, váy, nơ và rig" là hành vi **vi phạm nghiêm trọng nguyên tắc đạo đức nghề nghiệp** và vi phạm trực tiếp các điều khoản cấm của đề bài:
  - *Cấm lấy hình 2D đặt lên plane giả làm nhân vật 3D.*
  - *Cấm tự tuyên bố có mesh, rig hay animation nếu chưa thực sự tạo được.*
  - *Cấm giả lập file GLB/FBX rỗng hoặc chứa dữ liệu giả.*
- Do đó, tài liệu này xác nhận trung thực: **Môi trường sandbox hiện tại không có khả năng sinh hình học 3D hữu cơ (organic character mesh) đạt chuẩn game-ready**.
- Toàn bộ công việc được tập trung hoàn thiện ở cấp độ **Technical Art Package**: chuẩn hóa hình chiếu trực giao, hệ thống biểu cảm, bóc tách phụ kiện, thẻ hồ sơ tài liệu NPC, bản đặc tả xương (Humanoid Skeleton) và bảng thông số Material.

---

## 2. BẢNG KIỂM ĐỊNH NGHIỆM THU DELIVERABLES THEO ĐIỀU KIỆN 7

| Hạng mục / Yêu cầu | Trạng thái thực tế | Ghi chú kỹ thuật chi tiết |
| :--- | :---: | :--- |
| **Model 3D An (.glb / .fbx)** | `CHƯA HOÀN THIỆN` (PENDING DCC) | Môi trường thiếu công cụ 3D DCC; không tạo file giả lập. Đã cung cấp trọn bộ ảnh trực giao 4 góc (Front, Side, Back, 3/4) chuẩn bị cho Blender. |
| **Kiểm tra Silhouette An** | `COMPLETE` | Đã xuất file `an_silhouette_check.png` đạt độ tương phản cao, phom dáng nữ sinh cân đối, nhận diện rõ chân váy xếp ly và balo. |
| **Bóc tách Khuôn mặt & Biểu cảm** | `COMPLETE` | Cắt chuẩn 8 biểu cảm thoại UI (`expr_01` đến `expr_08`) và spritesheet tổng thể phục vụ visual novel / gameplay thoại. |
| **Bóc tách Phụ kiện (Accessories)** | `COMPLETE` | Cắt riêng 4 cụm phụ kiện: Balo đen xanh (`acc_backpack`), Nơ cổ áo (`acc_bow_navy`), Huy hiệu trường (`acc_school_crest`), Cổ áo (`acc_collar_detail`). |
| **Bảng màu & Material Specs** | `COMPLETE` | Xuất `an_palette_swatches.png` chứa mã màu Hex/RGB và file cấu hình `material_specs.json` cho Cel-shader mobile. |
| **Cấu trúc Xương & Rigging Spec** | `COMPLETE` | Xuất `humanoid_skeleton_spec.json` chuẩn 38 xương (A-Pose, Mecanim/Unreal Humanoid compatible). |
| **Hệ thống Animation Specs** | `COMPLETE` | Xuất `animation_specs.json` định nghĩa 6 trạng thái di chuyển, rón rén và kinh dị. |
| **NPC 1 (Nhân chứng - Trần Thu Hà)** | `COMPLETE` | Xuất ảnh toàn thân, chân dung hồ sơ, thẻ tư liệu in-game (`npc_01_witness_dossier.png`) và dữ liệu `profile_dossier.json`. |
| **NPC 2 (Báo cáo sự việc - Lê Minh Anh)** | `COMPLETE` | Xuất ảnh toàn thân, chân dung, biên bản báo cáo (`npc_02_incident_report.png`) và dữ liệu `profile_dossier.json`. |
| **NPC 3 (Manh mối bí mật - Nguyễn Hoàng Yến)** | `COMPLETE` | Xuất ảnh toàn thân, chân dung kính tròn, tài liệu giải mã (`npc_03_secret_clue_dossier.png`) và dữ liệu `profile_dossier.json`. |
| **Hướng dẫn Tích hợp Engine** | `COMPLETE` | Biên soạn chi tiết `engine_import_guide.md` cho Unity URP và Godot 4. |

---

## 3. LỘ TRÌNH TRIỂN KHAI TIẾP THEO CHO ĐỘI NGŨ 3D (PIPELINE ĐỀ XUẤT)

Khi chuyển giao gói asset này sang máy trạm có Blender 4.x / Maya:
1. **Bước 1 (Set camera trực giao):** Dùng `assets/characters/an/previews/an_front_view.png` và `an_side_view.png` đặt làm Image Background Camera trong Blender.
2. **Bước 2 (Chặn khối Low-Poly):** Dựng Base Mesh theo ngân sách trong `character_model_specs.json` (~6.500 tris). Ưu tiên các vòng loop ở mắt, miệng, khớp khuỷu tay và đầu gối.
3. **Bước 3 (Trải UV Atlas):** Trải UV 1 sheet 1024x1024 theo bảng màu trong `an_palette_swatches.png`.
4. **Bước 4 (Auto-Rigging / Skinning):** Áp dụng bộ khung xương trong `humanoid_skeleton_spec.json`, thiết lập trọng số skinning (Bone Weight Limit = 4 cho Android).
5. **Bước 5 (Export glTF/FBX):** Export ra `.glb` và import thẳng vào Unity theo quy trình đã viết trong `engine_import_guide.md`.
