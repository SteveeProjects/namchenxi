const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const failures = [];

function requireFile(relative) {
  const filename = path.join(root, relative);
  if (!fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
    failures.push('missing ' + relative);
  }
  return filename;
}

const required = [
  'index.html',
  'v40_runtime.js',
  'v40_world.js',
  'v43_campus.js',
  'EngineProjects/Godot4/project.godot',
  'EngineProjects/Godot4/scenes/levels/SchoolCampus.tscn',
  'EngineProjects/Unity/ProjectSettings/ProjectVersion.txt',
  'EngineProjects/Unity/Packages/manifest.json',
  'EngineProjects/Unity/Assets/Editor/CompleteSourceImporter.cs',
  'SharedAssets/Environment/school_1f_graybox.glb',
  'SharedAssets/Characters/An/an_v2.glb',
  'SharedAssets/Characters/Dang/dang.glb',
  'SharedAssets/Characters/Thinh/thinh.glb',
  'SharedAssets/Characters/NamChenXi/nam_upgraded.glb',
  'source/Campus_V43.blend'
];
required.forEach(requireFile);

const html = fs.readFileSync(requireFile('index.html'), 'utf8');
for (const marker of [
  'const SaveManager',
  'localStorage',
  'EMBEDDED_NAM_AUDIO',
  'decodePackedModelToArticulatedRig',
  'ending'
]) {
  if (!html.includes(marker)) failures.push('index.html lacks ' + marker);
}

const project = fs.readFileSync(requireFile('EngineProjects/Godot4/project.godot'), 'utf8');
if (!project.includes('run/main_scene=') || !project.includes('gl_compatibility')) {
  failures.push('Godot project lacks main scene or Compatibility renderer');
}

const unityVersion = fs.readFileSync(
  requireFile('EngineProjects/Unity/ProjectSettings/ProjectVersion.txt'),
  'utf8'
);
if (!unityVersion.includes('2022.3.62f1')) failures.push('unexpected Unity editor version');

const unityPackages = JSON.parse(
  fs.readFileSync(requireFile('EngineProjects/Unity/Packages/manifest.json'), 'utf8')
);
if (!unityPackages.dependencies['com.unity.cloud.gltfast']) {
  failures.push('Unity project lacks glTFast');
}

const placeholderPrefabs = fs.readdirSync(path.join(
  root,
  'EngineProjects/Unity/Assets/Prefabs/Characters'
)).filter(name => name.endsWith('.prefab'));
if (placeholderPrefabs.length) {
  failures.push('invalid placeholder prefabs remain: ' + placeholderPrefabs.join(', '));
}

if (failures.length) {
  console.error(failures.join('\\n'));
  process.exit(1);
}

console.log(
  'COMPLETE SOURCE PASS: ' + required.length +
  ' core files, original Web systems, Godot project and Unity importer.'
);
