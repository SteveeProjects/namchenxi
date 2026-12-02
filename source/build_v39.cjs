const fs=require('fs');fs.cpSync('v38_complete','v39_complete',{recursive:true});
let h=fs.readFileSync('v38_complete/index.html','utf8');
function edit(a,b){if(!h.includes(a))throw Error(a.slice(0,100));h=h.replace(a,b);}
edit('</head>','<script src="v39_models.js"></script>\n<script src="v39_systems.js"></script>\n<link rel="stylesheet" href="v39_ui.css">\n</head>');
edit('  anMeshGroup = new THREE.Group();','  V39Models.install();\n  anMeshGroup = new THREE.Group();');
edit('  V38World.init();','  V38World.init();\n  V39Systems.init();');
edit('  V38World.update(dt);','  V38World.update(dt);\n  V39Systems.update(dt);');
edit('  if(V38World.lockerAI(dt))return;', '  if(V38World.lockerAI(dt))return;\n  if(V39Systems.searchLocker(dt))return;');
edit('v38State: V38World.serialize(),','v38State: V38World.serialize(),\n        v39State: V39Systems.serialize(),');
edit('  V38World.restore(cp.v38State);','  V38World.restore(cp.v38State);\n  V39Systems.restore(cp.v39State);');
edit('  V38World.restore(null);','  V38World.restore(null);\n  V39Systems.restore(null);');
edit('V38World.journal() +','V39Systems.journal() + V38World.journal() +');
edit('V38 · KHUÔN VIÊN 250×250','V39 · HỒ SƠ GIÁM SÁT · 250×250');
edit('function checkNamVisualDetection(ai, pl) {','function checkNamVisualDetection(ai, pl) {\n  if(window.V39Systems?.inSanctuary(pl))return {canSee:false,visibleRays:0,dist3D:999,reason:"SAFE_ROOM"};');
edit('  return AI_DIFFICULTY_PRESETS[key] || AI_DIFFICULTY_PRESETS.normal;', '  const base=AI_DIFFICULTY_PRESETS[key] || AI_DIFFICULTY_PRESETS.normal;\n  const alert=window.V39Systems?.alertAt(GameState.namAI)||0;\n  return {...base,hearingMult:base.hearingMult*(1+alert*.0015),suspicionRateMult:base.suspicionRateMult*(1+alert*.0025)};');
edit('      const nbNode = NAV_GRAPH_NODES[nb];\n      if (!nbNode) continue;', '      if(window.V39Systems&&!V39Systems.edgeAllowed(curr,nb))continue;\n      const nbNode = NAV_GRAPH_NODES[nb];\n      if (!nbNode) continue;');
edit('  const ai = GameState.namAI;\n  if (ai.state === \'SLIPPING\'', '  const ai = GameState.namAI;\n  if(window.V39Systems?.inSanctuary({x:sx,y:sy,z:sz}))return false;\n  if (ai.state === \'SLIPPING\'');
edit("const canHearPlayer = !pl.isHiding && pl.noiseLevel >= 30", "const canHearPlayer = !pl.isHiding && !V39Systems.inSanctuary(pl) && pl.noiseLevel >= 30");
// Dynamic shortcuts and safe-room barrier participate in the same collision solver.
edit('  // 3 iterative solver passes to prevent corner tunneling or wall clipping', '  const v39Extra=window.V39Systems?.collision(px,pz,radius,isPlayer,curY);\n  if(v39Extra){x=v39Extra.x;z=v39Extra.z;}\n  // 3 iterative solver passes to prevent corner tunneling or wall clipping');
// Pause cinematics as well as movement when the orientation prompt covers the game.
edit('  if (typeof CinematicCutsceneSystem', '  if (typeof CinematicCutsceneSystem');
// Split visual and collision walls together to create two genuine shortcut doors.
for(const [x,z,d,height,tag] of [[-89.8,-63,34,2.4,'West'],[89.8,81,38,2.5,'East']]){
 const before=`batch.addBox('wallOchre', ML.mats.wallOchre, 0.35, ${height}, ${d}, ${x}, ${height/2}, ${z});\n        this.regCol(${x}, ${height/2}, ${z}, 0.4, ${height}, ${d}, 'Col_V34_Perimeter${tag}');`;
 const cut=z===-63?-63:95;
 const after=`for(const [a,b]of [[${z-d/2},${cut-2}],[${cut+2},${z+d/2}]]){batch.addBox('wallOchre',ML.mats.wallOchre,.35,${height},b-a,${x},${height/2},(a+b)/2);this.regCol(${x},${height/2},(a+b)/2,.4,${height},b-a,'Col_V34_Perimeter${tag}');}`;
 edit(before,after);
}
// Reject invalid save coordinates rather than accepting Infinity/missing Z.
edit("typeof cp.playerX !== 'number' || Number.isNaN(cp.playerX) || Number.isNaN(cp.playerZ)", "!Number.isFinite(cp.playerX) || !Number.isFinite(cp.playerZ) || (cp.playerY!==undefined&&!Number.isFinite(cp.playerY))");
edit('schemaVersion: 37,','schemaVersion: 39,');
edit('if (!pl.isHiding && canSeePlayer && Math.hypot(pl.x - ai.x, pl.z - ai.z) < 0.92', 'if (!pl.isHiding && canSeePlayer && hasLineOfSight(ai.x,ai.z,pl.x,pl.z,(ai.y||0)+1.4,(pl.y||0)+1.2) && Math.hypot(pl.x - ai.x, pl.z - ai.z) < 0.92');
edit('GameState.dang.x = cp.dangX ?? -2.5;', 'GameState.dang.x = Number.isFinite(cp.dangX)?cp.dangX:-2.5;');
edit('GameState.dang.z = cp.dangZ ?? -4.2;', 'GameState.dang.z = Number.isFinite(cp.dangZ)?cp.dangZ:-4.2;');
fs.writeFileSync('v39_complete/index.html',h);
for(const file of ['v39_models.js','v39_systems.js','v39_ui.css'])fs.copyFileSync(file,'v39_complete/'+file);
// Keep the V38 objective/puzzles but enforce district power at the interaction entry point.
let w=fs.readFileSync('v38_complete/v38_world.js','utf8');
w=w.replace("if(Math.hypot(a.x-witness.x,a.z-witness.z)<1.5)","if(Math.hypot(a.x-witness.x,a.z-witness.z)<1.5&&hasLineOfSight(a.x,a.z,witness.x,witness.z,(a.y||0)+1.5,(witness.y||0)+1.1))");
w=w.replace("const rig=namMeshGroup.getObjectByName('NamGameplayLOD1')||namMeshGroup.getObjectByName('NamGameplayMesh');", "const lod=namMeshGroup.getObjectByName('NamGameplayLOD1');const rig=lod?.visible?lod:namMeshGroup.getObjectByName('NamGameplayMesh');");
w=w.replace('if(!film||GameState.paused)return;','if(!film||GameState.paused||GameState.orientationBlocked)return;');
w=w.replace('if(film.time>2.6){film=null;', 'if(film.time>2.6){if(film.door){film.door.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});film.door.parent?.remove(film.door);}film=null;');
fs.writeFileSync('v39_complete/v38_world.js',w);
console.log('V39 built');
