# MASTER ASSET PACK V2 — TRỐN THOÁT KHỎI NAM CHEN-XI
**Nền tảng mục tiêu:** Android (Vulkan / OpenGL ES 3.0)  
**Phong cách nghệ thuật:** Stylized Low-Poly 3D Horror (Môi trường học đường Á Đông)  

---

## 1. BẢNG NGHIỆM THU TRẠNG THÁI CHI TIẾT TỪNG ASSET (SECTION 11 STANDARD)

| Nhóm / Tên Asset | Đường dẫn File Chính | CONCEPT | MESH | TEXTURED | RIGGED | ANIMATED | EXPORTED | VALIDATED | INTEGRATED |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **An V1 (Fallback)** | `assets/characters/an/v1/an_v1_rigged_animated.glb` | YES | YES (3.059v) | YES | YES (19b) | YES (6 clips) | GLB/OBJ | PASSED | Playable Ready |
| **An V2 (Polished)** | `assets/characters/an/v2/an_v2_rigged_animated.glb` | YES | YES (5.179v) | YES | YES (19b) | YES (6 clips) | GLB/OBJ | PASSED | Playable Ready |
| **Đăng (Companion)** | `assets/characters/dang/model/dang_character_lowpoly.glb` | YES | YES (2.212v) | YES | YES (19b) | YES (4 clips) | GLB/OBJ | PASSED | Playable Ready |
| **Nam Chen-Xi (NPC)**| `assets/characters/nam/model/nam_character_lowpoly.glb` | YES | YES (2.200v) | YES | YES (19b) | YES (3 clips) | GLB/OBJ | PASSED | Playable Ready |
| **NPC 01 (Thu Hà)** | `assets/characters/npcs/npc_01/document_portrait/npc_01_witness_dossier.png` | YES | N/A (2D Doc) | YES | N/A | N/A | PNG/JSON | PASSED | Dossier Ready |
| **NPC 02 (Minh Anh)**| `assets/characters/npcs/npc_02/document_portrait/npc_02_incident_report.png` | YES | N/A (2D Doc) | YES | N/A | N/A | PNG/JSON | PASSED | Dossier Ready |
| **NPC 03 (Hoàng Yến)**| `assets/characters/npcs/npc_03/document_portrait/npc_03_secret_clue_dossier.png` | YES | N/A (2D Doc) | YES | N/A | N/A | PNG/JSON | PASSED | Dossier Ready |
| **Map 1F Floor Plan**| `assets/maps/floor_plan/school_1f_floor_plan_blueprint.png` | YES | N/A (2D Map) | YES | N/A | N/A | PNG | PASSED | Level Design |
| **Map 1F Graybox 3D**| `assets/maps/graybox/school_1f_graybox.glb` | YES | YES (2.640v) | YES | N/A | N/A | GLB/OBJ | PASSED | Scene Root |
| **Map 1F Collision** | `assets/maps/graybox/school_1f_collision_proxy.glb` | YES | YES (1.896v) | YES | N/A | N/A | GLB/OBJ | PASSED | Physics Mesh |
| **Architecture Kit** | `assets/environment/architecture/modular_architecture_kit.glb` | YES | YES (1.056v) | YES | N/A | N/A | GLB/OBJ | PASSED | Prefab Kit |
| **Corridor Module**  | `assets/environment/corridor/corridor_module.glb` | YES | YES (120v) | YES | N/A | N/A | GLB/OBJ | PASSED | Prefab Kit |
| **Main Gate Set**    | `assets/environment/gate/school_main_gate.glb` | YES | YES (144v) | YES | N/A | N/A | GLB/OBJ | PASSED | Prefab Kit |
| **Furniture Props**  | `assets/props/furniture/furniture_props_kit.glb` | YES | YES (816v) | YES | N/A | N/A | GLB/OBJ | PASSED | Prefab Kit |
| **Gameplay Props**   | `assets/props/gameplay/gameplay_and_horror_props.glb` | YES | YES (528v) | YES | N/A | N/A | GLB/OBJ | PASSED | Prefab Kit |
| **Tileable Textures**| `assets/materials/textures/tex_01..10.png` | YES | N/A | YES (10x) | N/A | N/A | PNG/JSON | PASSED | Material Lib |
| **Gameplay UI Pack** | `assets/ui/icon_*.png` & `missions_1_to_5_config.json` | YES | N/A | YES (6x) | N/A | N/A | PNG/JSON | PASSED | HUD Ready |

---

## 2. HƯỚNG DẪN TÍCH HỢP PLAYABLE PROTOTYPE (UNITY URP / GODOT 4)
1. **Dựng Scene Trường Học 1 Tầng:**
   - Kéo `assets/maps/graybox/school_1f_graybox.glb` vào Scene tại tọa độ `(0, 0, 0)`.
   - Kéo `assets/maps/graybox/school_1f_collision_proxy.glb` vào cùng tọa độ `(0, 0, 0)`, gắn `MeshCollider` và tắt `MeshRenderer`.
   - Bake `NavMeshSurface` trên mặt sàn của Collision Proxy để Nam Chen-Xi và Đăng tìm đường thông minh.
2. **Thiết lập Nhân vật Chính (An) & Bạn đồng hành (Đăng):**
   - Đặt `an_v2_rigged_animated.glb` (hoặc bản fallback `an_v1_rigged_animated.glb`) cùng `dang_character_lowpoly.glb` tại Sân trường nhỏ `(0, 0, -10)`.
3. **Thiết lập Kẻ Truy Đuổi (Nam Chen-Xi):**
   - Đặt `nam_character_lowpoly.glb` tại Phòng Giám Thị `(18.5, 0, -8.8)` với lộ trình tuần tra vòng quanh Hành lang Chính - Đông - Bắc - Tây.
4. **Kịch bản 5 Nhiệm Vụ (Missions 1 - 5):**
   - Cấu hình tọa độ và vật phẩm tương tác theo đúng file `assets/ui/missions_1_to_5_config.json`.
