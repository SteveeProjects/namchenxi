using System.Collections.Generic;
using UnityEngine;

namespace TronThoatNamChenXi.V23.Gameplay
{
    public enum SupportItemType
    {
        BananaPeel,
        PASpeaker,
        WaterSpillOneTime
    }

    /// <summary>
    /// V23 Item-Based Skill System:
    /// - Starts with 0 items; player must approach 3D world pickups with clear LOS and press INTERACT.
    /// - WaterSpillOneTime can only be used ONCE per playthrough (transitions permanently to USED).
    /// </summary>
    public class WorldItemPickupSystemV23 : MonoBehaviour
    {
        public int bananaPeels = 0;
        public int speakerCharges = 0;
        public int waterSpillKits = 0;
        public bool waterSpillUsed = false;
        public HashSet<string> collectedPickupIds = new HashSet<string>();

        public bool TryUseWaterSpill()
        {
            if (waterSpillUsed || waterSpillKits <= 0) return false;
            waterSpillKits = 0;
            waterSpillUsed = true;
            return true;
        }
    }
}
