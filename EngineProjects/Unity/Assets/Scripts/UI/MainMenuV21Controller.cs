using UnityEngine;
using UnityEngine.UI;

namespace TronThoatNamChenXi.V21.UI
{
    /// <summary>
    /// V21 Main Menu Controller with 6 required buttons:
    /// 1. TIẾP TỤC, 2. CHƠI MỚI (with overwrite save confirmation modal),
    /// 3. CÀI ĐẶT, 4. THƯ VIỆN / HỒ SƠ, 5. TÍN DỤNG, 6. THOÁT GAME.
    /// </summary>
    public class MainMenuV21Controller : MonoBehaviour
    {
        public Button btnContinue;
        public Button btnNewGame;
        public Button btnSettings;
        public Button btnLibrary;
        public Button btnCredits;
        public Button btnExit;
        public GameObject newGameConfirmModal;

        private const string SaveKey = "tron_thoat_nam_chenxi_checkpoint_v2";

        private void Start()
        {
            bool hasSave = PlayerPrefs.HasKey(SaveKey);
            if (btnContinue != null) btnContinue.interactable = hasSave;
        }

        public void OnClickNewGame()
        {
            if (PlayerPrefs.HasKey(SaveKey) && newGameConfirmModal != null)
            {
                newGameConfirmModal.SetActive(true);
                return;
            }
            StartNewGameImmediate();
        }

        public void StartNewGameImmediate()
        {
            PlayerPrefs.DeleteKey(SaveKey);
            PlayerPrefs.Save();
            if (newGameConfirmModal != null) newGameConfirmModal.SetActive(false);
        }
    }
}
