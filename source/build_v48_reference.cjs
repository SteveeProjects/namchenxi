const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const THREE = require('../vendor/three.min.js');
const source = fs.readFileSync(path.join(__dirname, 'school_campus_v40_highdetail.glb'));
if (source.toString('ascii',0,4)!=='glTF' || source.readUInt32LE(4)!==2) throw Error('Expected glTF 2.0 GLB');
const gltf = JSON.parse(source.subarray(20,20+source.readUInt32LE(12)));
const campus = gltf.nodes.find(node=>node.name==='CampusV40_HighDetail');
if (!campus) throw Error('Campus root is missing');

const referenceNodes = {
  grounds:0, road:2, westWall:13, northWall:15, gateWest:22, gateEast:23,
  fountain:24, flagCourt:35, guard:100, parking:139, library:170, admin:216,
  main:245, lab:417, annex:446, equipment:501, infirmary:519, sports:538
};
const round = n=>Math.round(n*1000)/1000;
const plots = {};
for (const [name,index] of Object.entries(referenceNodes)) {
  if (!campus.children.includes(index)) throw Error(name+' must be a direct campus mesh');
  const node = gltf.nodes[index];
  const primitive = gltf.meshes[node.mesh].primitives[0];
  const position = gltf.accessors[primitive.attributes.POSITION];
  const bounds = new THREE.Box3(new THREE.Vector3(...position.min),new THREE.Vector3(...position.max));
  if (node.matrix) bounds.applyMatrix4(new THREE.Matrix4().fromArray(node.matrix));
  plots[name] = {
    center:bounds.getCenter(new THREE.Vector3()).toArray().map(round),
    size:bounds.getSize(new THREE.Vector3()).toArray().map(round)
  };
}
const result = {glbSHA256:crypto.createHash('sha256').update(source).digest('hex'),plots};
const script = '/* Generated from the source GLB by source/build_v48_reference.cjs. */\n'+
  'window.V48Reference = '+JSON.stringify(result,null,2)+';\n';
const destination=path.join(__dirname,'../v48_reference.js');
if(process.argv.includes('--check')) {
  if(fs.readFileSync(destination,'utf8')!==script) throw Error('Campus reference data is out of date');
} else {
  fs.writeFileSync(destination,script);
}
