window.V38World=(()=>{
 const rooms=[
   [-46,-88,'PHÒNG Y TẾ'],[-65,-58,'TRẠM XƯỞNG ĐIỆN'],
   [-57,-38,'TRẠM ÂM THANH'],[-57,53,'TRẠM KHO THỰC ĐỊA'],
   [46,-87,'TRẠM KÝ TÚC XÁ'],[68,-31,'TRẠM THÍ NGHIỆM'],
   [65,50,'TRẠM TRƯNG BÀY'],[62,67,'TRẠM KHÍ TƯỢNG']
 ].map(([x,z,name],i)=>({id:'v38_room_'+i,x,z,name,width:8,depth:8,facing:1,accent:'rust',clinic:i===0}));
 let solved={},attempts={},witness=null,film=null,s,tools;
 const inside=(x,z)=>x>=-90&&x<=90&&z>=-80&&z<=100||x>=-26&&x<=40&&z>=-104&&z< -80;
 const idAt=(x,z)=>'v38_tile_'+Math.max(0,Math.min(9,Math.floor((x+125)/25)))+'_'+Math.max(0,Math.min(9,Math.floor((z+125)/25)));
 const api={init,update,witnessHide,lockerAI,capture,isCapturing:()=>!!film,cleanupCapture,serialize:()=>({solved:{...solved}}),restore,journal,rooms};
 function restore(v){cleanupCapture();solved={};for(const r of rooms)if(v?.solved?.[r.id]===true)solved[r.id]=true;attempts={};witness=null;film=null;}
 function journal(){return '<section class="p-3"><strong>Hồ sơ khuôn viên · '+Object.keys(solved).length+'/8</strong><p>Tìm tám trạm hồ sơ bên trong sân trường, các dãy thực hành và khu thể chất ven hồ.</p></section>';}
 function puzzle(r,i,feedback=''){
   const variants=[{text:'Cầu chì chịu tối đa 12A. Chọn cặp có tổng đúng 12A.',opts:['3A + 6A','5A + 7A','8A + 7A'],answer:1},
    {text:'Nhật ký: bơm chạy trước đèn, đèn trước quạt. Thiết bị nào khởi động thứ hai?',opts:['Bơm','Quạt','Đèn'],answer:2},
    {text:'Ghi âm phát hai tiếng ngắn rồi một tiếng dài. Chọn bản ghi trùng khớp.',opts:['Ngắn · Ngắn · Dài','Dài · Ngắn · Dài','Ngắn · Dài · Ngắn'],answer:0},
    {text:'Ba mẫu lần lượt là 2, 4, 8. Theo quy luật gấp đôi, mẫu tiếp theo?',opts:['10','12','16'],answer:2}];
   const q=variants[i%4];GameState.inModal=true;if(window.resetAllTouchAndKeyInputs)resetAllTouchAndKeyInputs();
   document.getElementById('pz-title').textContent=r.name;document.getElementById('pz-badge').textContent='HỒ SƠ NGOẠI VI';document.getElementById('pz-desc').textContent=solved[r.id]?'Đã lưu hồ sơ và nhận pin.':q.text;
   document.getElementById('pz-feedback').textContent=feedback;
   const body=document.getElementById('pz-body');body.replaceChildren();
   if(!solved[r.id])q.opts.forEach((label,k)=>{const b=document.createElement('button');b.textContent=label;b.className='p-3 m-1 rounded-xl bg-slate-800 border border-amber-500 text-white';b.style.minHeight='44px';b.onclick=()=>{if(solved[r.id])return;if(k===q.answer){solved[r.id]=true;V34Upgrade.state.extraItems.BATTERY_CELL++;V34Upgrade.state.everPickedExtra.BATTERY_CELL=true;SaveManager.saveCheckpoint();puzzle(r,i,'Đúng. Đã nhận 1 pin.');}else{notifyNamSoundEvent(r.x,0,r.z,24,'V38_PUZZLE');puzzle(r,i,'Sai. Tiếng báo động có thể thu hút Nam.');}};body.appendChild(b);});
   const m=document.getElementById('puzzle-modal');m.classList.remove('hidden');m.classList.add('flex');
 }
 function init(){s=WorldChunkStreamer;tools=V37BuildTools;
   const old=s.getChunkIdAt.bind(s);s.getChunkIdAt=(x,y,z)=>inside(x,z)?old(x,y,z):idAt(x,z);
   for(let a=0;a<10;a++)for(let b=0;b<10;b++){
    const x=-125+a*25,z=-125+b*25;if(x>=-75&&x+25<=90&&z>=-75&&z+25<=100)continue;
    const id=idAt(x+1,z+1),group=new THREE.Group();scene.add(group);
    s.chunks[id]={id,path:'V38/Vành đai '+a+'–'+b,cx:x+12.5,cz:z+12.5,cy:1,floorY:0,isExterior:true,isStaircase:false,group,extraProps:[],boundingBox:new THREE.Box3(new THREE.Vector3(x,-.2,z),new THREE.Vector3(x+25,6,z+25)),state:'UNLOADED',loaded:false,opLock:false,lastToggleTime:0,lastLoadMs:0,loadCount:0,unloadCount:0,errorCount:0,triCount:0,vertCount:0};
    s.chunkOrder.push(id);s.CHUNK_NEIGHBORS[id]=[];
   }
   for(const id of s.chunkOrder.filter(id=>id.startsWith('v38_tile_'))){const c=s.chunks[id];for(const [dx,dz]of [[25,0],[-25,0],[0,25],[0,-25]]){const nb=idAt(c.cx+dx,c.cz+dz);if(nb!==id&&s.chunks[nb])s.CHUNK_NEIGHBORS[id].push(nb);}}
   const oldTransition=s.transitionChunk.bind(s);s.transitionChunk=(c,on,why)=>{if(c?.id.startsWith('v38_tile_')){if(on&&!c.built)buildTile(c);if(!on&&c.built){for(const child of [...c.group.children]){child.traverse(o=>{o.geometry?.dispose();if(o.userData.v38Sign){o.material?.map?.dispose();o.material?.dispose();}});c.group.remove(child);}c.built=false;}}return oldTransition(c,on,why);};
   s.totalChunkCount=s.chunkOrder.length;
   rooms.forEach((r,i)=>{
    const group=new THREE.Group();
    group.name='V52Station_'+r.id;
    r.group=group;
    scene.add(group);
    const chunk=s.chunks[s.getChunkIdAt(r.x,0,r.z)];
    chunk.extraProps.push(group);
    chunk.landmark=true;
    group.visible=chunk.loaded;

    const batch=new tools.Batch(), ml=tools.materials;
    let ix=0, iz=-1.35;
    if(r.clinic) {
     const room=V35MapModels.describe(r);
     for(const p of room.parts){
      const [x,y,z]=p.at;
      batch.addBox(p.material,ml.get('v38_'+p.material,V35MapModels.materials[p.material],.9,.02),...p.size,r.x+x,y,r.z+z);
      if(p.collision) V34Upgrade.regCol(r.x+x,y,r.z+z,...p.size,p.collision==='Roof'?'Col_FloorSlab_V38':'Col_V34_Wall_V38');
     }
     [ix,iz]=room.interaction;
     const face=4.12;
     batch.addBox('steel',ml.get('v38_steel',V35MapModels.materials.steel,.9,.02),3.08,.66,.15,r.x,2.71,r.z+face);
     V34Upgrade.addSignboard(group,r.name,['Sơ cứu · Hồ sơ giám sát'],r.x,2.71,r.z+face+.078,0,'#26464c','#dfc38d',3,.6);
    } else {
     // Low cabinet and a grounded camera pole share the same pad.
     batch.addBox('base',ml.mats.terrazzo,2.65,.27,2.55,r.x,-.053,r.z);
     batch.addBox('steel',ml.mats.steel,1.30,1.05,.68,r.x,.607,r.z);
     batch.addBox('trim',ml.mats.trimCream,1.44,.11,.8,r.x,1.186,r.z);
     batch.addBox('metal',ml.mats.metal,.13,2.75,.13,r.x+.92,1.445,r.z+.20);
     batch.addBox('metal',ml.mats.metal,.31,.15,.31,r.x+.92,.155,r.z+.20);
     batch.addBox('steel',ml.mats.steel,1.27,.31,.11,r.x,.94,r.z-.32);
     V34Upgrade.addSignboard(group,r.name,['Bảng thử nghiệm · Trạm điều khiển'],r.x,.94,r.z-.379,Math.PI,'#26464c','#dfc38d',1.20,.28);
     V34Upgrade.regCol(r.x,.636,r.z,1.44,1.272,.80,'Col_V52_Station');
     V34Upgrade.regCol(r.x+.92,1.445,r.z+.20,.24,2.75,.24,'Col_V52_StationPole');
    }
    batch.buildIntoGroup(group);
    V34Upgrade.interactables.push({id:r.id,x:r.x+ix,y:0,z:r.z+iz,radius:1.5,label:'Kiểm tra '+r.name,canReach:p=>Math.abs(p.y||0)<1&&Math.abs(p.x-r.x)<3.8&&Math.abs(p.z-r.z)<3.8,onUse:()=>{const p=GameState.player;if(GameState.running&&!GameState.inModal&&Math.hypot(p.x-r.x-ix,p.z-r.z-iz)<1.5)puzzle(r,i);}});
   });
   // A traversable perimeter graph joins the existing south entrance.
   const base=NAV_GRAPH_NODES.length,points=[];
   for(let z=-99;z<=103;z+=4)points.push([-100.5,z],[100.5,z]);
   for(let z=-99;z<=-86;z+=4)points.push([-7,z]);
   const add=(x,z)=>{const id=NAV_GRAPH_NODES.length;NAV_GRAPH_NODES.push({id,x,y:0,z,neighbors:[]});return id;};
   points.forEach(p=>add(...p));
   rooms.forEach(r=>{add(r.x,r.z+6);add(r.x,r.z+2);add(Math.sign(r.x)*100.5,r.z+6);});
   const clear=(a,b)=>{const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*2);for(let k=0;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;if(COLLISION_BOXES.some(c=>!c.group.startsWith('Col_Floor')&&c.minY<1.6&&c.maxY>.2&&x>c.minX-.36&&x<c.maxX+.36&&z>c.minZ-.36&&z<c.maxZ+.36))return false;}return true;};
   for(let i=base;i<NAV_GRAPH_NODES.length;i++)for(let j=0;j<i;j++){const a=NAV_GRAPH_NODES[i],b=NAV_GRAPH_NODES[j];if(Math.abs(b.y)<.1&&Math.hypot(a.x-b.x,a.z-b.z)<=6.1&&clear(a,b)){a.neighbors.push(j);b.neighbors.push(i);}}
   _bfsPathCache.clear();
   const origDesired=s.computeDesiredChunks.bind(s);s.computeDesiredChunks=(...args)=>{const set=origDesired(...args);if(witness)set.add(s.getChunkIdAt(witness.x,0,witness.z));return set;};
   // Keep the player's chunk immediate while the stream queue drains each frame.
   const prevUpdate=s.update.bind(s);s.update=(...args)=>{const id=s.getChunkIdAt(args[0],args[1],args[2]);if(!s.chunks[id]?.loaded)s.transitionChunk(s.chunks[id],true,'PLAYER');prevUpdate(...args);};
 }
 function buildTile(c){const batch=new tools.Batch(),ml=tools.materials;const box=(key,color,w,h,d,x,y,z)=>batch.addBox('v38_'+key,ml.get('v38_'+key,color,.9,.02),w,h,d,x,y,z);
   box('ground','#637665',25,.10,25,c.cx,-.08,c.cz);
   batch.buildIntoGroup(c.group);c.built=true;
 }
 function witnessHide(spot){const a=GameState.namAI,p=GameState.player,v=checkNamVisualDetection(a,p);witness=v.canSee?{...spot}:null;if(witness){a.targetX=spot.x;a.targetZ=spot.z;a.targetY=spot.y||0;a._pathTimer=0;}}
 function lockerAI(dt){if(!witness)return false;const a=GameState.namAI,p=GameState.player;if(!p.isHiding||p.activeHideSpot?.id!==witness.id){witness=null;return false;}
   const step=getNextGraphStepToward(a.x,a.y,a.z,witness.x,witness.y||0,witness.z);
   if(Math.hypot(a.x-witness.x,a.z-witness.z)<1.5&&hasLineOfSight(a.x,a.z,witness.x,witness.z,(a.y||0)+1.5,(witness.y||0)+1.1)){capture(witness);witness=null;return true;}
   const speed=getActiveAIDifficultyPreset().speedChase,r=V43Campus.steer(a,step,speed,dt);
   a.x=r.x;a.y=r.y;a.z=r.z;a.yaw=r.angle;a.animPhase=(a.animPhase||0)+r.moved*3.8;if(namMeshGroup){namMeshGroup.position.set(a.x,a.y,a.z);namMeshGroup.rotation.y=a.yaw;const lod=namMeshGroup.getObjectByName('NamGameplayLOD1');const rig=lod?.visible?lod:namMeshGroup.getObjectByName('NamGameplayMesh');if(rig)animateArticulatedRig(rig,a.animPhase,r.moved/dt,true,true,dt);}return true;
 }
 function capture(spot){if(film||!V40Runtime.canSimulate())return;GameState.inModal=true;resetAllTouchAndKeyInputs();film={time:0,spot,camera:camera.position.clone(),quaternion:camera.quaternion.clone()};SoundEngine.playDoorOrLockerSound(false);}
 function update(dt){if(!film||GameState.paused||GameState.orientationBlocked)return;film.time+=dt;const a=GameState.namAI;
   if(film.spot){const mesh=lockerMeshes[film.spot.id];if(mesh){if(!film.door){const pivot=new THREE.Group(),door=new THREE.Mesh(new THREE.BoxGeometry(.78,1.85,.05),new THREE.MeshLambertMaterial({color:'#536574'}));door.position.set(.39,0,0);pivot.position.set(-.4,0,.42);pivot.add(door);mesh.add(pivot);film.door=pivot;}film.door.rotation.y=Math.min(1.7,film.time*1.3);}}
   const target=new THREE.Vector3(a.x+Math.sin(a.yaw)*2.5,(a.y||0)+1.45,a.z+Math.cos(a.yaw)*2.5);const t=1-Math.exp(-film.time*1.8);camera.position.lerpVectors(film.camera,target,t);const view=camera.clone();view.lookAt(a.x,(a.y||0)+1.5,a.z);camera.quaternion.slerpQuaternions(film.quaternion,view.quaternion,t);
   if(film.time>2.6){cleanupCapture();GameState.inModal=false;triggerEnding('BAD_ENDING');}
 }
 function cleanupCapture(){if(film?.door){film.door.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});film.door.parent?.remove(film.door);}film=null;}
 return api;
})();
