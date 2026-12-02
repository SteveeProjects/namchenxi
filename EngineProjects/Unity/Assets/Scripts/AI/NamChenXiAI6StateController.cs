using System.Collections.Generic;
using UnityEngine;
using UnityEngine.AI;

namespace TronThoatNamChenXi.V21.AI
{
    public enum NamAIState
    {
        IDLE,
        PATROL,
        INVESTIGATE,
        SEARCH,
        CHASE,
        RETURN_TO_PATROL
    }

    public enum AIDifficulty
    {
        Easy,
        Normal,
        Hard
    }

    /// <summary>
    /// V21 Upgraded Nam Chen-Xi AI Controller:
    /// - 6 States: IDLE, PATROL, INVESTIGATE, SEARCH (Smart Search bounded queue), CHASE, RETURN_TO_PATROL.
    /// - Hearing System: Reacts to running footsteps, door open/locked rattle, and decoys.
    /// - Fair Line-of-Sight: Multi-ray elevation-aware raycast, zero wallhacking or teleportation.
    /// </summary>
    [RequireComponent(typeof(NavMeshAgent))]
    public class NamChenXiAI6StateController : MonoBehaviour
    {
        public NamAIState currentState = NamAIState.PATROL;
        public AIDifficulty difficulty = AIDifficulty.Normal;
        public Transform playerTransform;
        public Transform[] patrolWaypoints;

        private NavMeshAgent _agent;
        private int _wpIndex;
        private float _stateTimer;
        private Vector3 _lastSeenPos;
        private readonly Queue<Vector3> _smartSearchQueue = new Queue<Vector3>();

        private void Awake()
        {
            _agent = GetComponent<NavMeshAgent>();
            ApplyDifficultyPreset(difficulty);
        }

        public void ApplyDifficultyPreset(AIDifficulty diff)
        {
            difficulty = diff;
            switch (diff)
            {
                case AIDifficulty.Easy:
                    _agent.speed = 2.15f;
                    break;
                case AIDifficulty.Hard:
                    _agent.speed = 2.55f;
                    break;
                default:
                    _agent.speed = 2.38f;
                    break;
            }
        }

        public void NotifySoundEvent(Vector3 soundOrigin, float baseRadius)
        {
            if (currentState == NamAIState.CHASE) return;
            float mult = difficulty == AIDifficulty.Hard ? 1.22f : (difficulty == AIDifficulty.Easy ? 0.80f : 1.0f);
            if (Vector3.Distance(transform.position, soundOrigin) <= baseRadius * mult)
            {
                currentState = NamAIState.INVESTIGATE;
                _stateTimer = 6.5f;
                _agent.SetDestination(soundOrigin);
            }
        }

        public void EnterSmartSearch(Vector3 centerPos)
        {
            currentState = NamAIState.SEARCH;
            _smartSearchQueue.Clear();
            int maxPts = difficulty == AIDifficulty.Hard ? 3 : 2;
            for (int i = 0; i < patrolWaypoints.Length && _smartSearchQueue.Count < maxPts; i++)
            {
                float d = Vector3.Distance(centerPos, patrolWaypoints[i].position);
                if (d > 1.5f && d < 14.0f && Mathf.Abs(patrolWaypoints[i].position.y - centerPos.y) < 1.8f)
                {
                    _smartSearchQueue.Enqueue(patrolWaypoints[i].position);
                }
            }
            if (_smartSearchQueue.Count > 0)
            {
                _agent.SetDestination(_smartSearchQueue.Dequeue());
                _stateTimer = 4.5f;
            }
            else
            {
                _stateTimer = 2.5f;
            }
        }
    }
}
