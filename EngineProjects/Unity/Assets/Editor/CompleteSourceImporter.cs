using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.AI;
using UnityEngine.SceneManagement;

namespace TronThoatNamChenXi.Editor
{
    public static class CompleteSourceImporter
    {
        private const string ImportedRoot = "Assets/ImportedSharedAssets";
        private const string PrefabRoot = "Assets/Prefabs/Generated";
        private const string PreviewScene = "Assets/Scenes/CompleteAssetsPreview.unity";

        private static readonly IReadOnlyDictionary<string, string> CharacterModels =
            new Dictionary<string, string>
            {
                { "An_Player", ImportedRoot + "/Characters/An/an_v2.glb" },
                { "Dang_Companion", ImportedRoot + "/Characters/Dang/dang.glb" },
                { "Thinh_Investigator", ImportedRoot + "/Characters/Thinh/thinh.glb" },
                { "NamChenXi_Upgraded", ImportedRoot + "/Characters/NamChenXi/nam_upgraded.glb" }
            };

        [MenuItem("Tools/Nam Chen-Xi/Import Shared Assets and Build Preview")]
        public static void ImportAndBuild()
        {
            string sharedAssets = FindSharedAssets();
            if (sharedAssets == null)
            {
                EditorUtility.DisplayDialog(
                    "Không tìm thấy SharedAssets",
                    "Giữ EngineProjects/Unity trong gói COMPLETE và kiểm tra thư mục SharedAssets ở gốc repo.",
                    "Đóng");
                return;
            }

            CopyDirectory(sharedAssets, Path.Combine(Application.dataPath, "ImportedSharedAssets"));
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
            EnsureAssetFolder("Assets/Prefabs/Generated");
            EnsureAssetFolder("Assets/Scenes");

            var prefabs = new Dictionary<string, GameObject>();
            foreach (KeyValuePair<string, string> character in CharacterModels)
            {
                GameObject model = AssetDatabase.LoadAssetAtPath<GameObject>(character.Value);
                if (model == null)
                {
                    throw new InvalidOperationException(
                        "Unity chưa import được " + character.Value +
                        ". Đợi Package Manager cài glTFast rồi chạy lại lệnh.");
                }

                GameObject instance = PrefabUtility.InstantiatePrefab(model) as GameObject;
                if (instance == null)
                {
                    throw new InvalidOperationException("Không thể tạo instance từ " + character.Value);
                }

                instance.name = character.Key;
                AddRuntimeComponents(instance, character.Key);
                string prefabPath = PrefabRoot + "/" + character.Key + ".prefab";
                prefabs[character.Key] = PrefabUtility.SaveAsPrefabAsset(instance, prefabPath);
                UnityEngine.Object.DestroyImmediate(instance);
            }

            BuildPreviewScene(prefabs);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            EditorUtility.DisplayDialog(
                "Import hoàn tất",
                "Đã import SharedAssets, tạo bốn prefab và scene preview. Bản game hoàn chỉnh vẫn chạy từ index.html ở gốc repo.",
                "OK");
        }

        private static string FindSharedAssets()
        {
            string repoRoot = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "..", ".."));
            string candidate = Path.Combine(repoRoot, "SharedAssets");
            return Directory.Exists(candidate) ? candidate : null;
        }

        private static void CopyDirectory(string source, string destination)
        {
            Directory.CreateDirectory(destination);
            foreach (string directory in Directory.GetDirectories(source, "*", SearchOption.AllDirectories))
            {
                Directory.CreateDirectory(directory.Replace(source, destination));
            }

            foreach (string file in Directory.GetFiles(source, "*", SearchOption.AllDirectories))
            {
                string target = file.Replace(source, destination);
                Directory.CreateDirectory(Path.GetDirectoryName(target) ?? destination);
                File.Copy(file, target, true);
            }
        }

        private static void EnsureAssetFolder(string assetPath)
        {
            string current = "Assets";
            foreach (string part in assetPath.Substring("Assets/".Length).Split('/'))
            {
                string next = current + "/" + part;
                if (!AssetDatabase.IsValidFolder(next))
                {
                    AssetDatabase.CreateFolder(current, part);
                }
                current = next;
            }
        }

        private static void AddRuntimeComponents(GameObject instance, string characterName)
        {
            if (characterName == "NamChenXi_Upgraded")
            {
                instance.AddComponent<NavMeshAgent>();
                instance.AddComponent<TronThoatNamChenXi.V21.AI.NamChenXiAI6StateController>();
                return;
            }

            if (characterName == "An_Player")
            {
                instance.AddComponent<CharacterController>();
                instance.AddComponent<TronThoatNamChenXi.V22.InputSystem.MobileMultiTouchControllerV22>();
            }
        }

        private static void BuildPreviewScene(IReadOnlyDictionary<string, GameObject> prefabs)
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            var cameraObject = new GameObject("PreviewCamera");
            Camera camera = cameraObject.AddComponent<Camera>();
            cameraObject.transform.SetPositionAndRotation(new Vector3(0, 3.5f, -9), Quaternion.Euler(12, 0, 0));
            camera.clearFlags = CameraClearFlags.Skybox;

            var lightObject = new GameObject("Directional Light");
            Light light = lightObject.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.1f;
            lightObject.transform.rotation = Quaternion.Euler(45, -30, 0);

            float x = -3.6f;
            foreach (KeyValuePair<string, GameObject> prefab in prefabs)
            {
                GameObject character = PrefabUtility.InstantiatePrefab(prefab.Value, scene) as GameObject;
                if (character == null)
                {
                    continue;
                }
                character.name = prefab.Key;
                character.transform.position = new Vector3(x, 0, 0);
                x += 2.4f;
            }

            EditorSceneManager.SaveScene(scene, PreviewScene);
            Selection.activeObject = AssetDatabase.LoadAssetAtPath<SceneAsset>(PreviewScene);
        }
    }
}
