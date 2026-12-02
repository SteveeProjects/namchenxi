# HỆ THỐNG ANIMATION CONTROLLER & TÍCH HỢP ENGINE CHO AN V1
**Dự án:** Trốn Thoát Khỏi Nam Chen-Xi (3D Low-Poly Horror trên Android)  
**Tài nguyên:** `an_v1_rigged_animated.glb`  

---

## 1. THIẾT LẬP ANIMATION STATE MACHINE (UNITY MECANIM / GODOT)

### 1.1. Bảng Tham Số Điều Khiển (Animator Parameters)
| Tên Parameter | Kiểu | Giá trị mặc định | Chức năng |
| :--- | :---: | :---: | :--- |
| `Speed` | Float | `0.0` | $0.0$: Idle, $0.1 - 1.5$: Walk, $> 1.5$: Run |
| `IsCrouching` | Bool | `false` | Bật/tắt trạng thái cúi núp gầm bàn/sau tủ |
| `InteractTrigger`| Trigger| — | Kích hoạt động tác vươn tay tương tác/mở cửa |
| `IsPanicking` | Bool | `false` | Bật hoạt ảnh sợ hãi, cảnh giác khi quái vật lại gần |

---

### 1.2. Cấu Trúc Lớp Hoạt Ảnh (Layer Structure)

#### Layer 1: Base Layer (Toàn thân - Full Body)
* **Locomotion Blend Tree:**
  * Điều khiển bởi biến `Speed`.
  * $0.0\text{ m/s}$: Clip `Idle` (thở nhẹ, nhịp nhàng).
  * $1.2\text{ m/s}$: Clip `Walk` (chu kỳ bước đều).
  * $3.8\text{ m/s}$: Clip `Run` (chạy dồn dập).
* **Trạng thái Crouch:**
  * Chuyển từ `Locomotion` sang `Crouch` khi `IsCrouching == true` (Transition Duration: $0.15\text{ s}$).
  * Trở về khi `IsCrouching == false`.
* **Trạng thái Fear_LookAround:**
  * Kích hoạt khi `IsPanicking == true` hoặc ở trong vùng phát hiện của Nam Chen-Xi.

#### Layer 2: Action Layer (Upper Body Mask)
* Áp dụng `AvatarMask` chỉ tác động từ xương `Spine` trở lên (`Chest`, `Neck`, `Head`, hai tay).
* Khi kích hoạt `InteractTrigger`: Chạy clip `Interact` để An vươn tay nhặt đồ/mở khóa tủ ngay cả khi đang bước đi hoặc đứng yên.

---

## 2. HƯỚNG DẪN MAPPING TOUCH INPUT CHO ANDROID

### 2.1. Cấu hình Điều khiển Màn hình Cảm ứng
```text
+--------------------------------------------------------------+
| [HP / Stamina]                                   [Pause Menu]|
|                                                              |
|                                                              |
|         (L)                                      (R)         |
|   Virtual Joystick                         Screen Touch Drag |
|   Di chuyển (Walk/Run)                     Xoay Camera Look  |
|                                                              |
|                         [Crouch]             [Interact]      |
|                         (Nút Núp)            (Nút Tương Tác) |
+--------------------------------------------------------------+
```

1. **Virtual Joystick (Ngón cái trái):**
   * Khoảng kéo $0 - 50\%$: `Speed` từ $0$ đến $1.2$ (Đi bộ rón rén tránh gây tiếng động).
   * Khoảng kéo $50 - 100\%$: `Speed` từ $1.2$ đến $3.8$ (Chạy nhanh - tiêu tốn thể lực Stamina).
2. **Camera Touch Drag (Ngón cái phải):**
   * Vuốt trên nửa phải màn hình điều khiển góc quay Yaw/Pitch của camera theo nhân vật.
3. **Nút Crouch (Icon Người Cúi):**
   * Chạm để đổi trạng thái `IsCrouching = !IsCrouching`. Khi cúi, tốc độ tối đa bị khóa ở $0.8\text{ m/s}$ và giảm bán kính phát hiện tiếng động của AI quái vật.
4. **Nút Interact (Icon Bàn Tay / Đèn Pin):**
   * Xuất hiện khi raycast tâm màn hình chạm vào Collider có tag `Interactable` (Cửa, Chìa khóa, Manh mối, Tủ đồ).
   * Kích hoạt `animator.SetTrigger("InteractTrigger")`.

---

## 3. TỐI ƯU HÓA ENGINE CHO ANDROID MOBILE
1. **Cull Mode & Skinning:**
   * Trong Unity: Project Settings -> Quality -> **Skin Weights: 4 Bones** (khớp chính xác với cấu hình xuất trong GLB).
2. **In-Place Locomotion:**
   * Toàn bộ 6 animation đều được nướng ở dạng In-Place (không tự dời tọa độ gốc trong clip).
   * Di chuyển thực tế trong game hoàn toàn do `CharacterController.Move()` điều khiển theo vector vận tốc, giúp triệt tiêu hiện tượng trượt chân (foot sliding).
