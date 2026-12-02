window.V39Systems=(()=>{
 const districts=['Tây Nam','Tây Bắc','Đông Nam','Đông Bắc'];
 const gates=[{x:-89.8,z:-63,need:1},{x:89.8,z:95,need:2}];
 let state,rooms=[],cameras=[],group,status,lastTick=0,eventClock=0,inspectClock=0,edgeGate=new Map(),restDoor,search=null,searchAttempted=false;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const zoneOf=i=>Math.floor(i/2);
 const fresh=()=>{const seed=(Date.now()^Math.floor(Math.random()*0x7fffffff))>>>0;const pool=[0,1,2,3,4,5,6,7];let n=seed;for(let i=7;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}return {schema:39,seed,power:[true,true,true,true],alert:[0,0,0,0],outages:[0,0,0,0],tasks:pool.slice(0,3),records:{},delivered:false,gates:[false,false],restUses:0,rest:0,relays:[0,0,0,0],audio:[],mirror:1,decoded:false,event:0};};
 const api={init,update,serialize:()=>JSON.parse(JSON.stringify(state)),restore,journal,inSanctuary,collision,edgeAllowed,powered,securityTest:scanCamera,console:openConsole,collectRecord,deliver,openGate,tryRest,cameras,gates,rooms:()=>rooms,searchLocker,alertAt};
 state=fresh();
 function powered(z){return !!state.power[z]&&state.outages[z]<=0;}
 function persist(){SaveManager.saveCheckpoint();}
 function toast(text){V34Upgrade.toast(text);}
 function restore(v){
  const base=fresh();
  if(v?.schema===39){
   if(Number.isInteger(v.seed))base.seed=v.seed>>>0;
   for(const k of ['power','gates'])if(Array.isArray(v[k])&&v[k].length===base[k].length&&v[k].every(x=>typeof x==='boolean'))base[k]=v[k].slice();
   if(Array.isArray(v.tasks)&&v.tasks.length===3&&new Set(v.tasks).size===3&&v.tasks.every(i=>Number.isInteger(i)&&i>=0&&i<8))base.tasks=v.tasks.slice();
   for(const k of ['alert','outages','relays'])if(Array.isArray(v[k]))for(let i=0;i<4;i++)if(Number.isFinite(v[k][i]))base[k][i]=Math.max(0,Math.min(k==='relays'?7:k==='alert'?100:40,Math.floor(v[k][i])));
   for(const id of base.tasks)if(v.records?.[id]===true)base.records[id]=true;
   for(const id of ['relay0','relay1','relay2','relay3','audio'])if(v.records?.[id]===true)base.records[id]=true;
   base.delivered=v.delivered===true&&base.tasks.every(i=>base.records[i]);
   base.restUses=Number.isInteger(v.restUses)?Math.max(0,Math.min(2,v.restUses)):0;base.rest=Number.isFinite(v.rest)?Math.max(0,Math.min(20,v.rest)):0;
   base.mirror=Number.isInteger(v.mirror)?Math.max(0,Math.min(3,v.mirror)):0;base.decoded=v.decoded===true;
   if(Array.isArray(v.audio)&&v.audio.length<3&&v.audio.every((x,i)=>x===[0,0,1][i]))base.audio=v.audio.slice();
   base.event=Number.isInteger(v.event)?Math.max(0,v.event):0;
  }
  state=base;cameras.forEach(c=>{c.exposure=0;c.cooldown=0;});eventClock=0;inspectClock=0;search=null;searchAttempted=false;_bfsPathCache.clear();
  // A checkpoint stores positions, not a live pursuit target from another run.
  if(typeof GameState!=='undefined'&&GameState.namAI){const a=GameState.namAI;if(!Number.isFinite(a.x)||Math.abs(a.x)>125)a.x=14.2;if(!Number.isFinite(a.z)||Math.abs(a.z)>125)a.z=2;if(!Number.isFinite(a.y)||a.y<0||a.y>10)a.y=0;if(!Number.isFinite(a.yaw))a.yaw=0;a.state='PATROL';a.suspicion=0;a.lastSeenPos={x:a.x,y:a.y||0,z:a.z};a._cachedVis=null;a._cachedStepTarget=null;a._pathTimer=0;}
  sync();
 }
 function panel(title,text,choices=[],feedback=''){
  resetAllTouchAndKeyInputs();GameState.inModal=true;
  for(const [id,value]of [['pz-badge','HỒ SƠ GIÁM SÁT'],['pz-title',title],['pz-desc',text],['pz-feedback',feedback]])document.getElementById(id).textContent=value;
  const body=document.getElementById('pz-body');body.replaceChildren();const grid=document.createElement('div');grid.className='v39-grid';
  for(const [id,label,action]of choices){const b=document.createElement('button');b.id='v39-'+id;b.type='button';b.textContent=label;b.onclick=action;grid.appendChild(b);}body.appendChild(grid);
  const m=document.getElementById('puzzle-modal');m.classList.remove('hidden');m.classList.add('flex');
 }
 function nearRoom(i){const r=rooms[i],p=GameState.player;return r&&Math.abs(p.x-r.x)<3.8&&Math.abs(p.z-r.z)<3.8&&Math.abs(p.y||0)<1;}
 function openConsole(i,feedback=''){
  const z=zoneOf(i),r=rooms[i];
  const choices=[['power','Điện '+districts[z]+': '+(powered(z)?'Bật':'Tắt'),()=>{state.power[z]=!state.power[z];state.outages[z]=0;_bfsPathCache.clear();notifyNamSoundEvent(r.x,0,r.z,16,'DISTRICT_SWITCH');persist();sync();openConsole(i,'Camera và thiết bị dùng chung nguồn điện.');}],
   ['circuit','Bảng điện / rơ-le',()=>relayPanel(z,i)],['radio','Ghi âm nhịp hiệu chuẩn',()=>soundPanel(i)],['mirror','Máy phản chiếu',()=>mirrorPanel(i)],
   ['record','Lấy hồ sơ nhiệm vụ',()=>{collectRecord(i);openConsole(i);}],['mission','Xem tuyến hồ sơ',()=>missionPanel()]];
  if(i===0)choices.push(['rest','Nghỉ an toàn 20 giây ('+(2-state.restUses)+' lượt)',()=>{const msg=tryRest();openConsole(i,msg);}]);
  panel(r.name+' · Trạm điều khiển', 'Nguồn '+districts[z]+' · Camera '+(powered(z)?'đang hoạt động':'mất điện')+'. Tắt điện để đi qua camera; bật lại để chạy thiết bị. Mỗi rơ-le giải xong cấp một lon gây tiếng động.',choices,feedback);
 }
 function relayPanel(z,i,feedback=''){
  if(!powered(z))return openConsole(i,'Máy mất điện. Bật nguồn khu vực trước.');
  const masks=[3,6,2],names=['A: đảo đèn 1 và 2','B: đảo đèn 2 và 3','C: đảo đèn 2'];
  const choices=names.map((label,k)=>['relay-'+k,label,()=>{if(!powered(z))return openConsole(i,'Nguồn đã ngắt.');state.relays[z]^=masks[k];persist();relayPanel(z,i);}]);
  choices.push(['relay-read','Khởi động bộ điều áp',()=>{if(state.relays[z]!==7){raiseAlert(z,12,rooms[i]);return relayPanel(z,i,'Chưa sáng cả ba đèn.');}const key='relay'+z;if(!state.records[key]){state.records[key]=true;grant('DECOY_CAN',1);}persist();relayPanel(z,i,'Bộ điều áp ổn định. Phần thưởng chỉ nhận một lần.');}],['back','Về trạm',()=>openConsole(i)]);
  panel('Mạch điện '+districts[z], 'Bật sáng cả ba đèn. A đảo 1+2, B đảo 2+3, C đảo 2. Gợi ý: có thể thử A → C → B.',choices,'Đèn: '+[1,2,4].map(bit=>state.relays[z]&bit?'● Bật':'○ Tắt').join(' · ')+' '+feedback);
 }
 function soundPanel(i,feedback=''){
  const z=zoneOf(i);if(!powered(z))return openConsole(i,'Đầu đọc ghi âm cần điện.');
  const press=k=>{if(!powered(z))return openConsole(i,'Nguồn đã ngắt.');if(k!==[0,0,1][state.audio.length]){state.audio=[];raiseAlert(z,10,rooms[i]);persist();return soundPanel(i,'Sai nhịp. Đã xóa dãy.');}state.audio.push(k);V32Overhaul.playTone(k?240:540,k?.3:.1,.07);if(state.audio.length===3){state.audio=[];if(!state.records.audio){state.records.audio=true;grant('REPAIR_TOOLKIT',1);}persist();soundPanel(i,'Đã mở ngăn dụng cụ.');}else{persist();soundPanel(i);}};
  panel('Băng hiệu chuẩn','Nhãn băng ghi: ngắn · ngắn · dài. Lặp đúng nhịp để mở ngăn dụng cụ.',[['short','Tiếng ngắn',()=>press(0)],['long','Tiếng dài',()=>press(1)],['back','Về trạm',()=>openConsole(i)]],feedback||'Đã nhập '+state.audio.length+'/3');
 }
 function mirrorPanel(i,feedback=''){
  if(!powered(zoneOf(i)))return openConsole(i,'Máy phản chiếu cần điện.');
  panel('Bàn phản chiếu','Mũi tên nguồn sáng chỉ hướng Đông. Gương cần xoay hướng Bắc để đưa tia vào khe đọc; vòng đánh dấu Bắc → Đông → Nam → Tây.',[
   ['turn','Xoay gương: '+['Bắc','Đông','Nam','Tây'][state.mirror],()=>{state.mirror=(state.mirror+1)%4;persist();mirrorPanel(i);}],
   ['mirror-read','Đọc ký hiệu phản chiếu',()=>{if(state.mirror!==0){raiseAlert(zoneOf(i),8,rooms[i]);return mirrorPanel(i,'Tia chưa vào khe đọc.');}if(!state.decoded){state.decoded=true;grant('BATTERY_CELL',1);}persist();mirrorPanel(i,'Đã lưu ký hiệu: NGUỒN – GIÁM SÁT – HỒ SƠ.');}],['back','Về trạm',()=>openConsole(i)]],feedback);
 }
 function grant(key,n){const inv=V34Upgrade.state.extraItems;inv[key]=(inv[key]||0)+n;V34Upgrade.state.everPickedExtra[key]=true;TrapAndItemSystem.syncHUD();}
 function collectRecord(i){if(!state.tasks.includes(i))return toast('Phòng này không nằm trong tuyến hồ sơ lần chơi này.');if(!nearRoom(i))return toast('Đứng trong phòng để lấy hồ sơ.');if(!V38World.serialize().solved[rooms[i].id])return toast('Hãy giải bảng thử nghiệm của phòng trước.');if(!powered(zoneOf(i)))return toast('Tủ hồ sơ điện tử đang mất điện.');if(state.records[i])return toast('Hồ sơ đã có trong túi.');state.records[i]=true;persist();toast('Đã lấy hồ sơ '+rooms[i].name+'. Có thể mở thêm đường tắt.');}
 function missionPanel(){panel('Tuyến hồ sơ đổi theo lần chơi',state.tasks.map(i=>(state.records[i]?'✓ ':'○ ')+rooms[i].name).join(' · ')+'. Giải thử nghiệm, lấy hồ sơ tại trạm điều khiển rồi giao cho Thịnh hoặc bàn nhận ở Cổng Nam.',[['deliver','Giao tại bàn tiếp nhận',()=>{const p=GameState.player;if(distance(p,{x:-20,z:-73})>5)return missionPanelWith('Bạn cần đến bàn tiếp nhận Cổng Nam.');deliver();}],['guide','Gợi ý đường đi',()=>panel('Đường vành đai','Qua lối x=-2,z=-112 ở phía Nam, đi vòng bên trái nhà kính (x≈-7). Hai dãy phòng nằm ở x=±110. Mở đường tắt ở x=-89.8,z=-63 và x=89.8,z=95 khi đã có hồ sơ.')]]);}
 function missionPanelWith(msg){panel('Tuyến hồ sơ',msg,[['mission','Xem nhiệm vụ',missionPanel]]);}
 function deliver(){if(state.delivered)return missionPanelWith('Đã giao hồ sơ và nhận thưởng.');if(!state.tasks.every(i=>state.records[i]))return missionPanelWith('Cần đủ ba hồ sơ trong tuyến.');state.delivered=true;grant('BATTERY_CELL',2);grant('REPAIR_TOOLKIT',1);state.gates=[true,true];persist();sync();_bfsPathCache.clear();panel('Thịnh đã nhận đủ hồ sơ','Đã mở hai đường tắt và nhận hai pin cùng một bộ dụng cụ. Hồ sơ giám sát đã được lưu trong Nhật ký.');}
 function inSanctuary(p){const r=rooms[0];return !!r&&state.rest>0&&Math.abs(p.y||0)<1&&Math.abs(p.x-r.x)<3.7&&Math.abs(p.z-r.z)<3.7;}
 function tryRest(){if(!nearRoom(0))return 'Chỉ nghỉ tại Phòng y tế.';if(state.restUses>=2)return 'Đã hết hai lượt nghỉ trong lần chơi này.';if(distance(GameState.namAI,rooms[0])<12)return 'Nam đang quá gần, chưa thể đóng cửa an toàn.';state.restUses++;state.rest=20;GameState.player.stamina=Math.min(100,GameState.player.stamina+35);persist();sync();return 'Đã đóng cửa an toàn 20 giây. Dùng thời gian này để đọc hồ sơ.';}
 function openGate(i){if(state.gates[i])return toast('Đường tắt đã mở.');if(Object.keys(state.records).filter(k=>/^\d$/.test(k)).length<gates[i].need&&!V34Upgrade.state.extraItems.STAFF_KEYCARD)return toast('Cần '+gates[i].need+' hồ sơ nhiệm vụ hoặc thẻ nhân viên.');state.gates[i]=true;_bfsPathCache.clear();persist();sync();toast('Đã mở đường tắt '+(i?'Đông Bắc':'Tây Nam')+'.');}
 function collision(x,z,r,isPlayer,y){if(y>2)return null;let changed=false;
  for(let i=0;i<2;i++){const g=gates[i];if(state.gates[i]||Math.abs(z-g.z)>2+r)continue;if(Math.abs(x-g.x)<r+.15){x=g.x+(x>=g.x?1:-1)*(r+.16);changed=true;}}
  if(!isPlayer&&state.rest>0){const room=rooms[0];if(Math.abs(x-room.x)<1.3+r&&Math.abs(z-room.z-4)<r+.15){z=room.z+4+r+.16;changed=true;}}
  return changed?{x,z}:null;
 }
 function edgeAllowed(a,b){const g=edgeGate.get(a+':'+b);return g===undefined||state.gates[g];}
 function alertAt(p){if(!rooms.length||!p)return 0;const r=rooms.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);return distance(r,p)<40?state.alert[zoneOf(rooms.indexOf(r))]:0;}
 function searchLocker(dt){
  const a=GameState.namAI,p=GameState.player;
  if(!['SEARCH','LOST_TARGET'].includes(a.state)){search=null;searchAttempted=false;return false;}
  if(!searchAttempted){searchAttempted=true;const origin=a.lastSeenPos||{x:a.targetX,z:a.targetZ};
   // Roll once per search; candidates use remembered evidence, never the occupied locker.
   if(Math.random()>=.12)return false;
   const possible=HIDING_LOCKERS.filter(l=>distance(l,origin)<8&&distance(l,a)<6&&Math.abs((l.y||0)-(a.y||0))<1);
   if(possible.length)search={spot:possible[Math.floor(Math.random()*possible.length)],time:0};
  }
  if(!search)return false;search.time+=dt;if(search.time>10){search=null;return false;}
  const l=search.spot;
  if(distance(a,l)<1.6&&hasLineOfSight(a.x,a.z,l.x,l.z,(a.y||0)+1.5,(l.y||0)+1.1)){
   SoundEngine.playDoorOrLockerSound(false);if(p.isHiding&&p.activeHideSpot?.id===l.id)V38World.capture(l);search=null;return true;
  }
  const step=getNextGraphStepToward(a.x,a.y||0,a.z,l.x,l.y||0,l.z),angle=Math.atan2(step.x-a.x,step.z-a.z),speed=getActiveAIDifficultyPreset().speedInvestigate;
  const r=resolveCharacterCollision(a.x+Math.sin(angle)*speed*dt,a.z+Math.cos(angle)*speed*dt,.35,false,a.y||0);a.x=r.x;a.y=r.y;a.z=r.z;a.yaw=angle;a.animPhase=(a.animPhase||0)+speed*dt*3.8;
  if(namMeshGroup){namMeshGroup.position.set(a.x,a.y,a.z);namMeshGroup.rotation.y=angle;const lod=namMeshGroup.getObjectByName('NamGameplayLOD1');const rig=lod?.visible?lod:namMeshGroup.getObjectByName('NamGameplayMesh');if(rig)animateArticulatedRig(rig,a.animPhase,speed,false,false,dt);}return true;
 }
 function raiseAlert(z,amount,at){state.alert[z]=Math.min(100,state.alert[z]+amount);notifyNamSoundEvent(at.x,0,at.z,26,'LOCAL_ALERT');}
 function dispatch(c){const a=GameState.namAI,p=GameState.player;if(a.state==='CHASE'&&checkNamVisualDetection(a,p).canSee)return;const diff=getActiveAIDifficultyPreset();a.state='INVESTIGATE';a.targetX=p.x;a.targetY=p.y||0;a.targetZ=p.z;a.stateTimer=distance(a,p)/Math.max(.5,diff.speedInvestigate)+10;a.lastHeardReason='SECURITY_CAMERA';a._pathTimer=0;}
 function scanCamera(c,dt){c.cooldown=Math.max(0,c.cooldown-dt);if(!powered(c.zone)){c.exposure=0;return;}
  const p=GameState.player,dx=p.x-c.x,dz=p.z-c.z,dist=Math.hypot(dx,dz);
  const visible=!p.isHiding&&!inSanctuary(p)&&Math.abs(p.y||0)<1.5&&dist<15&&dist>.2&&dz/dist>.55&&hasLineOfSight(c.x,c.z,p.x,p.z,2.7,(p.y||0)+1.2);
  c.exposure=visible?Math.min(2,c.exposure+dt):Math.max(0,c.exposure-dt*2);
  if(c.exposure>=1.5&&c.cooldown===0){state.alert[c.zone]=Math.min(100,state.alert[c.zone]+35);c.cooldown=12;dispatch(c);toast('Camera '+districts[c.zone]+' đã báo vị trí vừa thấy!');}
 }
 function init(){rooms=V38World.rooms;group=new THREE.Group();group.name='V39Systems';scene.add(group);
  const metal=new THREE.MeshStandardMaterial({color:'#46545d',roughness:.7}),lampMat=new THREE.MeshBasicMaterial({color:'#69d7a4'});
  function box(w,h,d,x,y,z,mat=metal){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);group.add(m);return m;}
  function interact(id,x,z,label,action,canReach){V34Upgrade.interactables.push({id,x,y:0,z,radius:1.5,label,canReach:canReach||((p)=>Math.abs(p.y||0)<1),onUse:()=>{const p=GameState.player;if(GameState.running&&!GameState.inModal&&Math.hypot(p.x-x,p.z-z)<1.5&&(!canReach||canReach(p)))action();}});}
  rooms.forEach((r,i)=>{
   const original=V34Upgrade.interactables.find(x=>x.id===r.id);if(original){const use=original.onUse;original.onUse=()=>{if(!powered(zoneOf(i))&&!V38World.serialize().solved[r.id])return toast('Bảng thử nghiệm mất điện. Dùng trạm điều khiển bên cạnh.');use();};}
   // Console stays inside the front wall, leaving both doorways and workbench paths clear.
   box(.48,.70,.12,r.x-2.7,1.45,r.z+3.75);const led=box(.12,.08,.13,r.x-2.7,1.62,r.z+3.83,lampMat.clone());
   box(.4,.18,.55,r.x,2.9,r.z+4.35);const lens=box(.16,.12,.04,r.x,2.9,r.z+4.65,lampMat.clone());
   const strip=box(1.2,.05,.2,r.x,3.05,r.z,lampMat.clone());
   cameras.push({i,zone:zoneOf(i),x:r.x,z:r.z+4.6,exposure:0,cooldown:0,lens,led,strip});
   interact('v39_console_'+i,r.x-2.7,r.z+2.85,'Trạm điều khiển '+r.name,()=>openConsole(i),()=>nearRoom(i));
  });
  gates.forEach((g,i)=>{g.mesh=box(.12,2.1,3.8,g.x,1.05,g.z);interact('v39_gate_'+i,g.x,g.z,'Mở đường tắt '+(i?'Đông Bắc':'Tây Nam'),()=>openGate(i));});
  restDoor=box(1.6,2.1,.10,rooms[0].x,1.05,rooms[0].z+4,new THREE.MeshStandardMaterial({color:'#335f66'}));restDoor.visible=false;
  interact('v39_dispatch',-20,-71,'Giao hồ sơ ngoại vi',()=>deliver());
  const oldNPC=NPCSystem.interactWithNPC.bind(NPCSystem);NPCSystem.interactWithNPC=n=>{if(n.config?.modelKey==='thinh'&&state.tasks.every(i=>state.records[i])&&!state.delivered)return deliver();return oldNPC(n);};
  const tools=document.getElementById('v31-preview-bar');for(const [label,action]of [['Hồ sơ giám sát',missionPanel],['Tình trạng điện',()=>panel('Nguồn điện khu vực',districts.map((d,i)=>d+': '+(powered(i)?'Bật':'Tắt')+' · cảnh giác '+Math.round(state.alert[i])+'%').join(' | '))]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.minHeight='40px';b.onclick=action;tools.appendChild(b);}
  status=document.createElement('div');status.id='v39-status';document.getElementById('hud-container').appendChild(status);
  addGateNavigation();sync();
 }
 function addGateNavigation(){
  const solid=(a,b)=>{const n=Math.ceil(distance(a,b)*3);for(let k=0;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;if(COLLISION_BOXES.some(c=>!c.group.startsWith('Col_Floor')&&c.minY<1.6&&c.maxY>.3&&x>c.minX-.36&&x<c.maxX+.36&&z>c.minZ-.36&&z<c.maxZ+.36))return true;}return false;};
  for(let i=0;i<2;i++){const g=gates[i],base=NAV_GRAPH_NODES.length;for(let dx=-32;dx<=32;dx+=4){const x=g.x+dx,z=g.z;const blocked=COLLISION_BOXES.some(c=>!c.group.startsWith('Col_Floor')&&c.minY<1.6&&c.maxY>.3&&x>c.minX-.36&&x<c.maxX+.36&&z>c.minZ-.36&&z<c.maxZ+.36);if(!blocked)NAV_GRAPH_NODES.push({id:NAV_GRAPH_NODES.length,x,y:0,z,neighbors:[]});}
   for(let a=base;a<NAV_GRAPH_NODES.length;a++)for(let b=0;b<a;b++){const A=NAV_GRAPH_NODES[a],B=NAV_GRAPH_NODES[b];if(Math.abs(B.y)>.1||distance(A,B)>10||solid(A,B))continue;A.neighbors.push(b);B.neighbors.push(a);if((A.x-g.x)*(B.x-g.x)<=0){edgeGate.set(a+':'+b,i);edgeGate.set(b+':'+a,i);}}
  }_bfsPathCache.clear();
 }
 function sync(){if(!group)return;gates.forEach((g,i)=>{if(g.mesh)g.mesh.visible=!state.gates[i];});if(restDoor)restDoor.visible=state.rest>0;}
 function journal(){return '<section class="p-3 rounded-xl bg-slate-900"><strong>Hồ sơ giám sát · '+(state.delivered?'Đã bàn giao':state.tasks.filter(i=>state.records[i]).length+'/3')+'</strong><p>'+state.tasks.map(i=>(state.records[i]?'✓ ':'○ ')+(rooms[i]?.name||'Phòng '+(i+1))).join(' · ')+'</p><p>Tắt camera bằng công tắc khu vực, bật lại để giải thử nghiệm. Nhận hồ sơ tại trạm, giao cho Thịnh hoặc bàn Cổng Nam. Hai đường tắt mở sau 1/2 hồ sơ. Phòng y tế có hai lượt nghỉ.</p></section>';}
 function update(dt){if(!group)return;const active=GameState.running&&!GameState.inMainMenu&&!GameState.paused&&!GameState.inModal&&!GameState.orientationBlocked;
  if(active){for(let i=0;i<4;i++){state.outages[i]=Math.max(0,state.outages[i]-dt);state.alert[i]=Math.max(0,state.alert[i]-dt*.8);}state.rest=Math.max(0,state.rest-dt);eventClock+=dt;inspectClock+=dt;
   if(eventClock>100){eventClock=0;state.event++;const z=(state.seed+state.event)%4;if(state.event%3===1){state.outages[z]=18;toast('Sụt điện '+districts[z]+' trong 18 giây.');}else if(state.event%3===2){const r=rooms[z*2];notifyNamSoundEvent(r.x,0,r.z+7,24,'SCHOOL_PA');toast('Loa trực vang lên ở '+districts[z]+'.');}else{toast('Radio: hãy kiểm tra hồ sơ và đường tắt trước khi quay vào trường.');}}
  }
  lastTick+=dt;if(lastTick<.2)return;const sample=lastTick;lastTick=0;
  if(active)cameras.forEach(c=>scanCamera(c,sample));
  for(const c of cameras){const color=!powered(c.zone)?'#53596a':c.exposure>.1?'#edb958':c.cooldown>0?'#ed665b':'#65cfa1';c.lens.material.color.set(color);c.led.material.color.set(powered(c.zone)?'#65cfa1':'#53596a');c.strip.material.color.set(powered(c.zone)?'#e7deb7':'#363a42');}
  sync();V39Models.update();
  if(status){if(!GameState.running||GameState.inModal||GameState.inMainMenu)status.textContent='';else{const nearest=rooms.reduce((a,b)=>distance(a,GameState.player)<distance(b,GameState.player)?a:b),i=rooms.indexOf(nearest),z=zoneOf(i);status.textContent=inSanctuary(GameState.player)?'Nghỉ an toàn · '+Math.ceil(state.rest)+'s':distance(nearest,GameState.player)<28?districts[z]+' · '+(powered(z)?'Có điện':'Mất điện')+' · Cảnh giác '+Math.round(state.alert[z])+'%':'';}}
 }
 return api;
})();
