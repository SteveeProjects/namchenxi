using UnityEngine;

namespace TronThoatNamChenXi.V22.InputSystem
{
    /// <summary>
    /// V22 Independent Pointer ID Multi-Touch Controller for Mobile (Android / iOS):
    /// Separates joyFingerId, lookFingerId, and sprintFingerId so multi-touch never cancels or jumps.
    /// </summary>
    public class MobileMultiTouchControllerV22 : MonoBehaviour
    {
        public int joyFingerId = -1;
        public int lookFingerId = -1;
        public int sprintFingerId = -1;
        public Vector2 joystickInput;
        public Vector2 lookDelta;
        public bool sprintHeld;
    }
}
