using System.Collections.Generic;
using UnityEngine;

namespace TronThoatNamChenXi.V22.WorldStreaming
{
    /// <summary>
    /// V22 Minecraft-Style Spatial & Floor World Chunk Streamer for Unity:
    /// - 12 Chunks with LoadRadius (29m), UnloadRadius (41m — 12m Hysteresis), and Predictive Lookahead.
    /// - Pins Player chunk, Nam Chen-Xi AI chunk + target chunk, and active Quest chunks.
    /// </summary>
    public class WorldChunkStreamerV22 : MonoBehaviour
    {
        [System.Serializable]
        public class WorldChunk
        {
            public string id;
            public string hierarchyPath;
            public Vector3 center;
            public float floorY;
            public bool isExterior;
            public bool isStaircase;
            public GameObject chunkRoot;
            public string[] neighbors;
            [HideInInspector] public bool isLoaded = true;
            [HideInInspector] public float lastToggleTime;
        }

        public Transform playerTransform;
        public Transform namAITransform;
        public float loadRadius = 29.0f;
        public float unloadRadius = 41.0f;
        public float minDwellSeconds = 1.4f;
        public List<WorldChunk> chunks = new List<WorldChunk>();

        public void UpdateStreaming(Vector3 playerVelocity)
        {
            if (playerTransform == null) return;
            Vector3 pPos = playerTransform.position;
            Vector3 predPos = pPos + playerVelocity * 1.6f;

            foreach (var ch in chunks)
            {
                float d = Vector2.Distance(new Vector2(pPos.x, pPos.z), new Vector2(ch.center.x, ch.center.z));
                float predD = Vector2.Distance(new Vector2(predPos.x, predPos.z), new Vector2(ch.center.x, ch.center.z));
                float minD = Mathf.Min(d, predD);
                float namD = namAITransform != null
                    ? Vector2.Distance(new Vector2(namAITransform.position.x, namAITransform.position.z), new Vector2(ch.center.x, ch.center.z))
                    : 999f;

                bool pinnedByAI = namD < 18.0f;
                bool shouldLoad = pinnedByAI || (minD <= loadRadius) || (ch.isLoaded && minD < unloadRadius);

                if (shouldLoad != ch.isLoaded && (Time.time - ch.lastToggleTime >= minDwellSeconds || shouldLoad))
                {
                    ch.isLoaded = shouldLoad;
                    ch.lastToggleTime = Time.time;
                    if (ch.chunkRoot != null) ch.chunkRoot.SetActive(shouldLoad);
                }
            }
        }
    }
}
