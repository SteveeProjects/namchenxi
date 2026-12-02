const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const roots = [
  'assets/environment', 'assets/environment_v20', 'assets/maps', 'assets/props',
  'SharedAssets/Environment', 'SharedAssets/Props', 'models', 'source'
];
const extensions = new Set(['.glb', '.gltf', '.obj', '.fbx', '.dae', '.blend']);

function filesBelow(relative) {
  const base = path.join(root, relative);
  if (!fs.existsSync(base)) return [];
  const output = [];
  const walk = current => {
    for (const entry of fs.readdirSync(current, {withFileTypes:true})) {
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) walk(target);
      else if (extensions.has(path.extname(entry.name).toLowerCase())) output.push(target);
    }
  };
  walk(base);
  return output;
}

function glbInfo(filename) {
  const source = fs.readFileSync(filename);
  if (source.length < 20 || source.toString('ascii',0,4) !== 'glTF') return {};
  const jsonLength = source.readUInt32LE(12);
  const gltf = JSON.parse(source.subarray(20,20+jsonLength));
  return {
    gltfVersion:gltf.asset?.version || null,
    generator:gltf.asset?.generator || null,
    scenes:gltf.scenes?.length || 0,
    nodes:gltf.nodes?.length || 0,
    meshes:gltf.meshes?.length || 0,
    materials:gltf.materials?.length || 0,
    animations:gltf.animations?.length || 0,
    textures:gltf.textures?.length || 0
  };
}

const files = [...new Set(roots.flatMap(filesBelow))].sort();
const records = files.map(filename => {
  const source = fs.readFileSync(filename);
  return {
    path:path.relative(root,filename).split(path.sep).join('/'),
    bytes:source.length,
    sha256:crypto.createHash('sha256').update(source).digest('hex'),
    ...glbInfo(filename)
  };
});
const result = {
  generatedAt:new Date().toISOString(),
  purpose:'Complete map, architecture, environment and prop model catalog for Claude handoff',
  count:records.length,
  totalBytes:records.reduce((sum,record)=>sum+record.bytes,0),
  files:records
};
fs.writeFileSync(path.join(root,'MAP_MODEL_CATALOG.json'),JSON.stringify(result,null,2)+'\n');
console.log(`Catalogued ${result.count} model files, ${result.totalBytes} bytes.`);
