const fs=require('fs');fs.cpSync('v37_complete','v38_complete',{recursive:true});
let h=fs.readFileSync('v37_complete/index.html','utf8');
function edit(a,b){if(!h.includes(a))throw Error(a.slice(0,100));h=h.replace(a,b);}
edit('</head>','<script src="v38_world.js"></script>\n</head>');
edit('  setupV36HudTools();','  setupV36HudTools();');
edit('  V37Enhancement.init(scene, WorldChunkStreamer, V37BuildTools);','  V37Enhancement.init(scene, WorldChunkStreamer, V37BuildTools);\n  V38World.init();');
edit('  V37Enhancement.update(dt, now);','  V37Enhancement.update(dt, now);\n  V38World.update(dt);');
const a=h.indexOf('    if (!pl.isHiding && distToPl >= 13.0'),b=h.indexOf("  } else if (ai.state === 'SLIPPING'",a);
if(a<0||b<0)throw Error('stalk block');h=h.slice(0,a)+h.slice(b);
edit("  if (ai.state === 'CHASE' || ai.state === 'SLIPPING'", "  if (ai.state === 'SLIPPING'");
edit('    ai.stateTimer = 6.5;\n    return true;', '    ai.stateTimer = Math.max(6.5,dist/Math.max(.5,ai.speedInvestigate||2)+3);\n    ai._pathTimer=0;\n    return true;');
edit("  if (ai.state === 'SLIPPING' || ai.state === 'BANANA_SLIP') return false;", "  if (ai.state === 'SLIPPING' || ai.state === 'BANANA_SLIP') return false;\n  if(ai.state==='CHASE' && checkNamVisualDetection(ai,GameState.player).canSee)return false;");
edit('  const ai = GameState.namAI;\n  const pl = GameState.player;\n  const prevState', '  const ai = GameState.namAI;\n  const pl = GameState.player;\n  if(V38World.lockerAI(dt))return;\n  const prevState');
edit('    pl.isHiding = true;\n    pl.activeHideSpot = targetSpot;', '    V38World.witnessHide(targetSpot);\n    pl.isHiding = true;\n    pl.activeHideSpot = targetSpot;');
edit("      triggerEnding('BAD_ENDING');\n      return;", "      V38World.capture(null);\n      return;");
edit('if (!pl.isHiding && Math.hypot(pl.x - ai.x, pl.z - ai.z) < 0.92', 'if (!pl.isHiding && canSeePlayer && Math.hypot(pl.x - ai.x, pl.z - ai.z) < 0.92');
edit('const cacheKey = startId * 4096 + goalId;', 'const cacheKey = startId + ":" + goalId;');
h=h.replaceAll('new Int16Array(512)','new Int32Array(NAV_GRAPH_NODES.length)').replaceAll('new Float32Array(512)','new Float32Array(NAV_GRAPH_NODES.length)');
edit('pl.x < -90.5 || pl.x > 90.5 || pl.z < -112.5 || pl.z > 100.5 || (pl.z < -80.5 && (pl.x < -26 || pl.x > 22))','pl.x < -125 || pl.x > 125 || pl.z < -125 || pl.z > 125');
edit('v37State: V37Enhancement.serialize(),','v37State: V37Enhancement.serialize(),\n        v38State: V38World.serialize(),');
edit('  V37Enhancement.restore(cp.v37State);','  V37Enhancement.restore(cp.v37State);\n  V38World.restore(cp.v38State);');
edit('  V37Enhancement.restore(null);','  V37Enhancement.restore(null);\n  V38World.restore(null);');
edit('V37Enhancement.journal() +','V38World.journal() + V37Enhancement.journal() +');
edit("V37 · KHU NGHIÊN CỨU PHÍA NAM · 67 KHU",'V38 · KHUÔN VIÊN 250×250');
// Minimap coordinates share one square world extent.
h=h.replaceAll('((wx + 106.0) / 212.0)','((wx + 125.0) / 250.0)').replaceAll('((100.0 - wz) / 212.0)','((125.0 - wz) / 250.0)');
h=h.replace('fullMode ? 212.0 : 76.0','fullMode ? 250.0 : 76.0').replace('fullMode ? -106.0 : Math.max(-90.0, Math.min(90.0 - span','fullMode ? -125.0 : Math.max(-125.0, Math.min(125.0 - span');
h=h.replace('fullMode ? 100.0 : Math.min(100.0, Math.max(-112.0 + span','fullMode ? 125.0 : Math.min(125.0, Math.max(-125.0 + span');
h=h.replace('((minWX + 106.0) / 212.0)','((minWX + 125.0) / 250.0)').replace('((100.0 - maxWZ) / 212.0)','((125.0 - maxWZ) / 250.0)').replace('(span / 212.0)','(span / 250.0)').replace('MAP V37','MAP 250×250');
// Keep the familiar south exit to the new perimeter, split collision and visual fence.
let j=fs.readFileSync('v37_complete/v37_upgrade.js','utf8');
j=j.replace("box('fence','#677f75',east-west,1.2,.25,(west+east)/2,.6,-112);V34Upgrade.regCol((west+east)/2,.6,-112,east-west,1.2,.25,'Col_V34_Wall_V37Fence');", "for(const [l,r] of [[west,Math.min(east,-5)],[Math.max(west,1),east]])if(r>l){box('fence','#677f75',r-l,1.2,.25,(l+r)/2,.6,-112);V34Upgrade.regCol((l+r)/2,.6,-112,r-l,1.2,.25,'Col_V34_Wall_V37Fence');}");
j=j.replace("orientationOverlay.classList.toggle('is-visible',show);", "GameState.orientationBlocked=show;orientationOverlay.classList.toggle('is-visible',show);");
h=h.replace('} else if (GameState.running && !GameState.paused && !GameState.inModal) {','} else if (GameState.running && !GameState.paused && !GameState.inModal && !GameState.orientationBlocked) {');
fs.writeFileSync('v38_complete/v37_upgrade.js',j);fs.writeFileSync('v38_complete/index.html',h);fs.copyFileSync('v38_world.js','v38_complete/v38_world.js');
console.log('V38 built');
