/* Authored procedural expansion. Coordinates and collision/nav data are shared by rendering and gameplay. */
window.V40World=(()=>{
 const buildings=[
  {id:'library',name:'THƯ VIỆN CŨ',color:'#90774e',room:'Phòng thủ thư · Tủ hồ sơ',area:'Cánh Tây, phía Nam phòng lab'},
  {id:'lab',name:'PHÒNG THÍ NGHIỆM MỚI',color:'#507f89',room:'Hóa chất · Bảng điện · Máy phát',area:'Cánh Tây, lối lên vườn thực nghiệm'},
  {id:'gym',name:'NHÀ THỂ CHẤT / SÂN SAU',color:'#85674f',room:'Kho dụng cụ · Khán đài · Lối vòng',area:'Quảng trường phía Bắc'},
  {id:'admin',name:'KHU HÀNH CHÍNH',color:'#637c65',room:'Văn phòng · Camera · Y tế · Hồ sơ',area:'Cánh Đông, từ lối dạo Đông'}
 ];
 const clueLocations={
  library:{x:4.13,z:.23,support:'desk',label:'Phiếu thủ thư'},
  lab:{x:4.15,z:-4.75,support:'desk',label:'Cầu chì dự phòng'},
  gym:{x:4,z:3.8,support:'bleacher',label:'Nhật ký khán đài'},
  admin:{x:4.13,z:.23,support:'desk',label:'Lịch bảo trì'}
 };
 const stationHints={
  library:{find:'Tìm giá sách đánh số và phiếu thủ thư trong phòng đọc.',work:'Nhập mã sách, rồi xếp hồ sơ từ năm cũ đến mới.'},
  lab:{find:'Tìm cầu chì trên bàn an toàn cạnh tủ hóa chất.',work:'Tới bàn điều khiển, cân dòng từng nhánh rồi khởi động.'},
  gym:{find:'Đọc nhật ký kê trên bậc khán đài bên phải cửa vào.',work:'Nhập thứ tự ba trạm chạy tại khóa kho dụng cụ.'},
  admin:{find:'Đọc lịch bảo trì trên bàn văn phòng.',work:'Tại bàn giám sát, cô lập camera, ngắt còi rồi chọn cầu chì.'}
 };
 const fresh=()=>({schema:40,solved:{library:false,lab:false,gym:false,admin:false},read:{},order:[],code:'',circuit:[0,0,0],fuse:false,gymCode:'',cameraSequence:[],cameraOff:false,alarmOff:false,bag:{},power:{library:true,lab:false,gym:true,admin:true},picked:{},delivered:false,visited:{}});
 let state=fresh(),stream,ml,gateEdges=new Map(),tick=0;
 const doorGroups=new Map(),detailGroups=new Set(),lights=new Map(),doorColliders=new Map();
 const rearDoor={size:[2.6,2.4,.24],y:1.2,z:-7};
 const serialize=()=>JSON.parse(JSON.stringify(state));
 function restore(v){state=fresh();if(v?.schema===40){
  for(const key of ['solved','power'])for(const b of buildings)if(typeof v[key]?.[b.id]==='boolean')state[key][b.id]=v[key][b.id];
  for(const key of ['read','picked','visited'])if(v[key]&&typeof v[key]==='object')for(const [k,x]of Object.entries(v[key]))if(x===true&&/^[a-zA-Z0-9_-]{1,40}$/.test(k))state[key][k]=true;
  for(const k of ['fuse','cameraOff','alarmOff','delivered'])state[k]=v[k]===true;
  for(const k of ['code','gymCode'])if(typeof v[k]==='string'&&/^\d{0,3}$/.test(v[k]))state[k]=v[k];
  for(const [k,max,len]of [['order',2,3],['circuit',4,3],['cameraSequence',3,3]])if(Array.isArray(v[k])&&v[k].length<=(len)&&v[k].every(x=>Number.isInteger(x)&&x>=0&&x<=max))state[k]=v[k].slice();
  if(state.circuit.length!==3)state.circuit=[0,0,0];
  state.order=[...new Set(state.order)];
  if(!state.cameraOff && (state.cameraSequence.length===3 || state.cameraSequence.some(n=>n===0)))state.cameraSequence=[];
  if(!state.cameraOff)state.alarmOff=false;
  for(const k of ['fuse','gymKey','archiveKey','accessCard','files'])if(Number.isInteger(v.bag?.[k]))state.bag[k]=Math.max(0,Math.min(4,v.bag[k]));
  state.delivered=state.delivered&&buildings.every(b=>state.solved[b.id]);
 }if(typeof _bfsPathCache!=='undefined')_bfsPathCache.clear();sync();}
 function save(){SaveManager.saveCheckpoint();sync();}
 function grant(key,n=1){const inv=V34Upgrade.state.extraItems;inv[key]=(inv[key]||0)+n;V34Upgrade.state.everPickedExtra[key]=true;TrapAndItemSystem.syncHUD();}
 function panel(title,desc,actions=[],feedback=''){
  resetAllTouchAndKeyInputs();GameState.inModal=true;
  for(const [id,text]of [['pz-badge','TUYẾN KHÁM PHÁ V40 · TÙY CHỌN'],['pz-title',title],['pz-desc',desc],['pz-feedback',feedback]])document.getElementById(id).textContent=text;
  const body=document.getElementById('pz-body');body.replaceChildren();const grid=document.createElement('div');grid.className='v39-grid';
  for(const [key,text,action]of actions){const b=document.createElement('button');b.id='v40-'+key;b.type='button';b.textContent=text;b.onclick=()=>action();grid.append(b);}body.append(grid);
  const modal=document.getElementById('puzzle-modal');modal.classList.remove('hidden');modal.classList.add('flex');
 }
 function statusOf(id){
  if(state.solved[id])return 'Đã lưu hồ sơ · Lối sau đã mở';
  const clue={library:state.read.books,lab:state.fuse,gym:state.read.gym,admin:state.read.admin}[id];
  return clue?stationHints[id].work:stationHints[id].find;
 }
 function fail(b,fn,msg){V40Runtime.queueNoise(b.x,0,b.z,20,'V40_PUZZLE_ALARM');fn(msg+' Tiếng cảnh báo sẽ phát khi đóng bảng.');}
 function solve(id,reward){if(state.solved[id])return false;state.solved[id]=true;state.bag.files=(state.bag.files||0)+1;reward();V42Campus.invalidateDoorPaths();save();return true;}
 function bookClue(){state.read.books=true;save();panel('Mã sách trên giá','Ba gáy sách từ trái sang phải: “Sân trường” – 3, “Dòng điện” – 1, “Lối về” – 7.\nPhiếu thủ thư: nhập mã sách trước, rồi xếp hồ sơ từ năm cũ đến mới: 2019 → 2021 → 2024.');}
 function library(msg=''){
  if(state.solved.library)return panel('Tủ hồ sơ đã mở','Đã nhận chìa kho lưu trữ, một pin và hồ sơ thư viện. Cửa phía sau đã mở.',[],msg);
  const digits=[1,3,7].map(n=>['book-digit-'+n,'Nhập '+n,()=>{state.code=(state.code+n).slice(-3);save();library();}]);
  if(!state.read.codeAccepted)return panel('Thư viện · Bước 1/2','Nhập ba số trên giá sách theo thứ tự trái → phải.'+(state.read.books?' Đã ghi vào sổ: Sân trường → Dòng điện → Lối về.':' Hãy tìm biển ba gáy sách trong phòng đọc.'),[
   ...digits,['book-clear','Xóa mã',()=>{state.code='';save();library();}],['book-check','Mở khóa mã sách',()=>{if(!state.read.books)return library('Chưa đọc giá sách. Hãy khám phá phòng đọc.');if(state.code!=='317')return fail(buildings[0],library,'Mã chưa đúng.');state.read.codeAccepted=true;save();library();}]
  ],msg||'Mã đang nhập: '+(state.code||'—'));
  const years=[2024,2019,2021];const actions=years.map((year,k)=>['file-'+k,'Xếp hồ sơ '+year,()=>{if(state.order.includes(k))return library('Hồ sơ này đã trên bàn.');state.order.push(k);save();library();}]);
  actions.push(['file-clear','Xếp lại',()=>{state.order=[];save();library();}],['file-check','Lưu thứ tự tài liệu',()=>{if(state.order.join(',')!=='1,2,0')return fail(buildings[0],library,'Cần xếp từ năm cũ đến mới.');solve('library',()=>{state.bag.archiveKey=1;grant('BATTERY_CELL');});library('Đã mở tủ và cửa thủ thư phía sau.');}]);
  panel('Thư viện · Bước 2/2','Xếp ba hồ sơ từ năm cũ đến mới.',actions,msg||'Trên bàn: '+(state.order.map(i=>years[i]).join(' → ')||'chưa có hồ sơ'));
 }
 function lab(msg=''){
  if(state.solved.lab)return panel('Nguồn điện cục bộ đã ổn định','Máy phát đã chạy. Đã nhận một bộ dụng cụ và hồ sơ lab. Cầu chì không bị tiêu hao lần nữa.',[],msg);
  panel('Phòng lab · Bảng điện máy phát','Cầu chì: '+(state.fuse?'đã lấy':'còn ở bàn an toàn cạnh tủ hóa chất')+'. Nhãn định mức: đèn 2A, tủ mẫu 3A, quạt 1A. Cân đúng từng nhánh, tổng 6A.',[
   ...['Đèn','Tủ mẫu','Quạt'].map((name,i)=>['lab-'+i,name+': '+state.circuit[i]+'A (bấm tăng 0–4)',()=>{state.circuit[i]=(state.circuit[i]+1)%5;save();lab();}]),
   ['lab-start','Lắp cầu chì và khởi động',()=>{if(!state.fuse)return lab('Chưa có cầu chì. Tìm tủ hóa chất, có biển “Cầu chì dự phòng”.');if(state.circuit.join(',')!=='2,3,1')return fail(buildings[1],lab,'Sai định mức nhánh. Đọc nhãn từng thiết bị.');solve('lab',()=>{state.bag.fuse=0;state.power.lab=true;grant('REPAIR_TOOLKIT');});lab('Đã cấp điện và mở lối sau.');}]
  ],msg||'Tổng dòng: '+state.circuit.reduce((a,b)=>a+b,0)+'/6A');
 }
 function fuse(){if(state.picked.fuse)return panel('Tủ hóa chất','Cầu chì dự phòng đã lấy. Các lọ hóa chất được đóng kín.');state.fuse=true;state.bag.fuse=1;state.picked.fuse=true;save();panel('Đã lấy cầu chì dự phòng','Mang đến máy phát ở gian bên trái. Nhãn an toàn: Đèn 2A · Tủ mẫu 3A · Quạt 1A.');}
 function gymClue(){state.read.gym=true;save();panel('Khán đài · Nhật ký kiểm kê','Đường chạy đánh dấu ba trạm: Khán đài số 2 → Cột sân số 1 → Kho số 4.\nMã kho đi theo thứ tự đường chạy: 2 – 1 – 4. Chìa lối sau nằm trong ngăn kho, giúp vòng qua sân để tránh Nam.');}
 function gym(msg=''){
  if(state.solved.gym)return panel('Kho dụng cụ đã mở','Đã nhận chìa lối sau và một pin. Cửa sau mở cho cả người chơi và AI; dùng nó để đổi hướng, không phải vùng an toàn.',[],msg);
  panel('Kho dụng cụ · Chìa lối vòng','Đọc nhật ký ở khán đài bên phải. Nhập ba số theo các trạm của đường chạy.',[
   ...[1,2,4].map(n=>['gym-digit-'+n,'Nhập '+n,()=>{state.gymCode=(state.gymCode+n).slice(-3);save();gym();}]),
   ['gym-clear','Xóa mã',()=>{state.gymCode='';save();gym();}],['gym-check','Mở kho',()=>{if(!state.read.gym)return gym('Hãy đọc nhật ký kiểm kê trên khán đài.');if(state.gymCode!=='214')return fail(buildings[2],gym,'Mã chưa đúng thứ tự đường chạy.');solve('gym',()=>{state.bag.gymKey=1;grant('BATTERY_CELL');});gym('Đã lấy chìa và mở cửa sau.');}]
  ],msg||'Mã đang nhập: '+(state.gymCode||'—'));
 }
 function adminClue(){state.read.admin=true;save();panel('Văn phòng · Lịch bảo trì','Nhãn tuyến camera: số 2 = Hành lang, số 1 = Sân, số 3 = Kho.\nQuy trình cô lập: Hành lang → Sân → Kho. Sau đó ngắt còi báo động và thay cầu chì 10A. Cầu chì 5A quá yếu; 15A vượt định mức.');}
 function admin(msg=''){
  if(state.solved.admin)return panel('Bảng giám sát đã khôi phục','Đã ngắt cảnh báo, khôi phục điện khu hành chính và nhận thẻ ra vào cùng hồ sơ. Camera khu Đông Bắc cũng đã tắt.',[
   ['camera-view','Xem camera tĩnh các khu',cameraView]
  ],msg);
  const actions=[['camera-view','Xem bảng camera',cameraView]];
  if(!state.cameraOff){for(const [i,label]of [[2,'Hành lang'],[1,'Sân'],[3,'Kho']])actions.push(['camera-'+i,'Cô lập camera '+i+' · '+label,()=>{if(!state.read.admin)return admin('Đọc lịch bảo trì tại văn phòng trước.');state.cameraSequence.push(i);if(state.cameraSequence.length===3){if(state.cameraSequence.join(',')==='2,1,3')state.cameraOff=true;else{state.cameraSequence=[];save();return fail(buildings[3],admin,'Sai quy trình cô lập. Đã xóa thứ tự nhập.');}}save();admin();}]);}
  if (!state.cameraOff && state.cameraSequence.length) actions.push(['camera-clear','Nhập lại thứ tự',()=>{state.cameraSequence=[];save();admin();}]);
  if(state.cameraOff && !state.alarmOff)actions.push(['alarm-off','Ngắt còi báo động',()=>{state.alarmOff=true;save();admin();}]);
  else if(state.cameraOff && state.alarmOff) for(const amp of [5,10,15])actions.push(['admin-fuse-'+amp,'Thay cầu chì '+amp+'A',()=>{if(amp!==10)return fail(buildings[3],admin,'Định mức ghi trên bảng: 10A.');solve('admin',()=>{state.power.admin=true;state.bag.accessCard=1;grant('STAFF_KEYCARD');V39Systems.setPower(3,false);});admin('Đã mở tủ hồ sơ, cấp thẻ và tắt camera Đông Bắc.');}]);
  const step=state.alarmOff?3:state.cameraOff?2:1;
  const instruction=[
    state.read.admin?'Theo lịch bảo trì: Hành lang → Sân → Kho.':'Đọc lịch bảo trì ở văn phòng để biết thứ tự camera.',
    'Ba camera đã cô lập. Hãy ngắt còi báo động trước khi thay cầu chì.',
    'Còi đã ngắt. Chọn cầu chì theo định mức ghi trong lịch bảo trì.'
  ][step-1];
  panel('Phòng camera · Bước '+step+'/3',instruction,actions,msg||'Camera: '+(state.cameraOff?'Đã cô lập':state.cameraSequence.join(' → ')||'Chưa cô lập')+' · Còi: '+(state.alarmOff?'Tắt':'Bật'));
 }
 function cameraView(index=0){
  const b=buildings[index];panel('Camera · '+b.name,'Ảnh ghi tại cửa khu vực. Cập nhật ảnh để xem lại; thời gian trò chơi đang tạm dừng.',[
   ...buildings.map((r,i)=>['feed-'+i,r.name,()=>cameraView(i)]),['feed-refresh','Cập nhật ảnh',()=>cameraView(index)],['admin-back','Về bảng giám sát',()=>admin()]
  ]);
  const chunk=WorldChunkStreamer.chunks['chunk_v40_'+b.id];WorldChunkStreamer.transitionChunk(chunk,true,'CAMERA_VIEW');
  const feed=new THREE.PerspectiveCamera(65,camera.aspect,.18,90);feed.position.set(b.x+4,3.1,b.z+9);feed.lookAt(b.x,1,b.z+1);
  V46Campus.render(renderer,scene,feed);const img=document.createElement('img');img.src=renderer.domElement.toDataURL('image/jpeg',.72);img.alt='Ảnh camera tại '+b.name;img.style.cssText='display:block;width:100%;max-height:32vh;object-fit:contain;margin:8px 0;border:1px solid #8f9a90;border-radius:8px';document.getElementById('pz-body').prepend(img);V46Campus.render(renderer,scene,camera);
 }

 function routePanel(){panel('Bốn hồ sơ khám phá',buildings.map(b=>(state.solved[b.id]?'✓ ':'○ ')+b.name+' · '+b.area+'\n'+statusOf(b.id)).join('\n\n')+'\n\nXem vị trí trên bản đồ toàn phần. Giao đủ bốn hồ sơ tại trạm bàn giao sân Nam (-22, -71).',[],state.delivered?'Đã bàn giao hồ sơ.':'Đã thu '+(state.bag.files||0)+'/4 hồ sơ.');}
 function deliver(){if(state.delivered)return panel('Hồ sơ khám phá','Đã bàn giao. Phần thưởng được ghi trong save.');if(!buildings.every(b=>state.solved[b.id]))return routePanel();state.delivered=true;grant('BATTERY_CELL',2);grant('VOICE_TAPE_2');save();panel('Đã giao bốn hồ sơ khám phá','Nhận hai pin và một ghi âm. Nhiệm vụ chính vẫn giữ nguyên; các cửa sau tiếp tục mở.');}
 function journal(){return '<section class="p-3 rounded-xl bg-slate-900"><strong>Tuyến khám phá V40 · '+(state.delivered?'Đã bàn giao':Object.values(state.solved).filter(Boolean).length+'/4')+'</strong><p>'+buildings.map(b=>(state.solved[b.id]?'✓ ':'○ ')+b.name+' ('+b.x+', '+b.z+')').join(' · ')+'</p><p>Đọc manh mối ở giá sách/khán đài/văn phòng. Tìm cầu chì trong lab. Hồ sơ và chìa là vật phẩm nhiệm vụ riêng, pin/dụng cụ/thẻ/ghi âm tích hợp túi cũ. Giao đủ bốn hồ sơ tại bàn Cổng Nam; đây là tuyến phụ tùy chọn.</p></section>';}
 function parts(b){
  const p=[];const box=(name,color,w,h,d,x,y,z,col=false,detail=false)=>p.push({name,color,size:[w,h,d],at:[x,y,z],col,detail});
  box('floor','#747b72',12,.12,14,0,-.02,0,true);
  box('ceiling','#cbbb9c',12.4,.22,14.4,0,3.41,0,true);
  const masonry=(x,z,w,d)=>{
   box('plinth','#ae9676',w,.65,d,x,.325,z,true);
   box('wall','#e2c8a0',w,2.65,d,x,1.975,z,true);
   box('wall-band',b.color,w+.018,.095,d+.018,x,.67,z);
  };
  for(const x of [-6,6])masonry(x,0,.25,13.75);
  for(const z of [-7,7]){
   for(const x of [-3.65,3.65])masonry(x,z,4.7,.25);
   box('lintel','#e2c8a0',2.6,.9,.25,0,2.85,z,true);
  }
  // Interior side rooms. Doorways at z=0 keep a 2.4m central circulation aisle.
  for(const x of [-1.8,1.8])for(const z of [-4.1,4.1])box('partition','#9f9e8b',.16,2.7,5.8,x,1.35,z,true);
  // Front door is held open against its jamb; a real collider matches the open leaf.
  box('door','#324e5a',.12,2.4,1.8,-1.4,1.2,6.1,true);box('handle','#c6b06c',.09,.07,.25,-1.28,1.2,6.4,false,true);
  for(const x of [-4,4]) {
   box('window-frame','#dcc5a0',2.52,1.07,.044,x,2.17,7.147);
   box('window','#466779',2.36,.91,.022,x,2.17,7.179);
   for(const offset of [-.75,0,.75])box('window-mullion','#c4b79b',.048,.91,.018,x+offset,2.17,7.198);
   box('window-transom','#c4b79b',2.36,.044,.016,x,2.32,7.207);
   box('window-sill','#d4c2a6',2.62,.085,.17,x,1.61,7.15);
  }
  for(const z of [-7,7]) {
   const face=z/7;
   box('plaque-bracket','#92856f',3.2,.33,.077,0,2.9,z+face*.162);
   for(const x of [-1.34,1.34])box('door-frame','#b6a281',.1,2.4,.072,x,1.2,z+face*.142);
   box('door-frame','#b6a281',2.8,.12,.072,0,2.46,z+face*.142);
  }
  for(const x of [-1.1,1.1])box('sign-hanger','#4c5f61',.04,.27,.04,x,3.19,-1.5);
  box('lamp-mount','#4c5f61',1.45,.071,.34,0,3.29,0);
  box('lamp','#eddbb2',1.4,.05,.3,0,3.25,0);
  const table=(x,z,w=2,d=1)=>{box('desk','#706151',w,.12,d,x,.85,z,true);for(const dx of [-w/2+.12,w/2-.12])box('leg','#404b50',.08,.8,d-.15,x+dx,.4,z,true);};
  const cabinet=(x,z)=>{box('cabinet','#4c5f61',1.25,2,.6,x,1,z,true);for(let y=.5;y<2;y+=.5)box('drawer','#c0b78e',1.1,.025,.02,x,y,z+.32,false,true);};
  const papers=(x,z)=>{for(let i=0;i<3;i++)box('paper','#e5dec1',.3,.018,.42,x+i*.04,.92+i*.015,z);};
  if(b.id==='library'){
   for(const z of [-4.5,4.5]){
    box('shelf-back','#67513c',.07,2.5,2,-5.68,1.25,z,true);
    for(const end of [-.97,.97])box('shelf-side','#67513c',.8,2.5,.06,-5.3,1.25,z+end,true);
    for(let y=.4;y<2.5;y+=.5){
     box('shelf-board','#9d8055',.8,.06,2,-5.3,y,z,true);
     for(let k=0;k<7;k++)box('book'+k,['#a46950','#587b76','#beac71'][k%3],.42,.33,.14,-5.31,y+.195,z-.79+k*.25,false,true);
    }
   }
   table(-3.9,0,1.4,1.2);papers(-3.9,0);table(3.8,0,1.5,1.2);papers(3.46,-.24);cabinet(4.6,-5.5);box('chair','#53565d',.6,.65,.7,-3.9,.325,1.2,true);
   table(4.55,4.25,1.6,1.2);papers(4.55,4.25);
   box('reading-seat','#496366',.65,.46,.58,4.55,.23,5.2,true);
   box('reading-back','#496366',.65,.42,.08,4.55,.65,5.46,true);
   box('reading-lamp','#334f57',.08,.4,.08,4.86,1.11,4.02,false,true);
   box('lamp-shade','#e5c583',.29,.08,.20,4.86,1.35,4.02,false,true);
  }else if(b.id==='lab'){
   table(-3.8,0,1.5,1.5);table(-4,-4,1.6,1.5);cabinet(4.6,-6.35);table(4.15,-4.75,1.15,.82);
   for(let i=0;i<5;i++){box('bottle','#86aaa4',.13,.35,.13,4.2+i*.16,2.175,-6.35);box('cap','#ded2a3',.16,.05,.16,4.2+i*.16,2.375,-6.35,false,true);}
   box('generator','#4b5b56',1.5,.7,1.2,-4.2,.35,4.3,true);for(let i=0;i<5;i++)box('vent','#253742',.65,.025,.03,-4.2,.2+i*.1,4.92,false,true);box('panel','#293d49',1,.8,.14,-4.2,1.35,-6.8);papers(-3.8,0);
   box('sink','#9daaa4',.72,.11,.6,-4,.965,-4);
   box('sink-basin','#354952',.56,.018,.46,-4,1.023,-4);
   box('tap','#c1c9ba',.06,.22,.06,-4,1.125,-4.24);
   for(let i=0;i<3;i++)box('meter','#dbd399',.14,.15,.022,-4.52+i*.32,1.48,-6.72);
   box('sample-rack','#a0a394',.62,.07,.35,-4.03,.945,.3,false,true);
   for(let i=0;i<5;i++)box('sample-tube','#638889',.056,.22,.056,-4.26+i*.115,1.09,.3,false,true);
  }else if(b.id==='gym'){
   cabinet(-4.5,-4.6);table(-3.8,0,1.4,1.2);for(let i=0;i<3;i++)box('bleacher','#8a7960',2.2,.3+i*.25,.65,4,.15+i*.125,3.8+i*.7,true);
   for(let i=0;i<4;i++)box('equipment','#495f68',.15,1.8,.15,-4.9+i*.3,.9,4.4);
   box('tool-bench','#665747',1.55,.8,.72,-4.4,.4,4.45,true);
   box('hoop','#b8a775',1.2,.8,.1,4,2.4,-6.8);papers(-3.8,0);
   box('equipment-case','#435b62',1.5,.54,.64,4,.27,-4.2,true);
   box('exercise-mat','#82714d',1.7,.028,2.1,4,.054,-2.45);
   for(const x of [-.58,0,.58])box('locker-label','#dfc897',.18,.10,.014,-4.5+x,1.45,-4.29,false,true);
   box('rack-back','#586c72',1.4,.58,.055,4,.81,-4.49,false,true);
   for(const x of [3.52,4,4.48])box('sports-crate','#9c784e',.28,.29,.28,x,.685,-4.22,false,true);
  }else{
   table(-3.9,0,1.6,1.2);table(3.8,0,1.5,1.2);papers(3.46,-.24);cabinet(-4.8,-4.6);
   for(let i=0;i<3;i++){box('monitor','#203646',.45,.35,.10,-4.4+i*.5,1.15,0);box('screen','#689a8b',.36,.25,.02,-4.4+i*.5,1.15,.06,false,true);}
   box('bed','#dbd5c5',1.3,.55,2.3,4,.275,-4.5,true);box('pillow','#ece9de',1,.12,.45,4,.61,-5.2);
   box('medical','#a54c4c',.022,.50,.12,5.864,2,-4.5);
   for(const dz of [-.155,.155])box('medical','#a54c4c',.022,.12,.19,5.864,2,-4.5+dz);
   cabinet(4.6,4.7);
   box('medical-trolley','#607972',.56,.88,.64,4.95,.44,-2.85,true);
   box('medical-kit','#d9cfc0',.38,.19,.33,4.95,1.012,-2.85);
   box('swivel-chair','#415263',.56,.50,.56,-3.9,.25,1.15,true);
   for(const x of [-4.4,-3.9,-3.4])box('monitor-stand','#35444d',.15,.105,.11,x,.963,0,false,true);
   box('keyboard','#283f47',.69,.028,.24,-3.9,.925,.29,false,true);
   box('medical-tray','#9aafad',.48,.035,.42,4.95,.8975,-2.85);
  }
  for(const [x,z,y,h] of [[clueLocations[b.id].x,clueLocations[b.id].z-.27,b.id==='gym'?.30:.91,1.9],
      [-3.9,-.26,.91,1.65]]) {
   const plaqueBottom=h-(h===1.9?1.45:1.7)*192/2048;
   for(const dx of [-.28,.28])box('desk-sign','#6a726b',.045,plaqueBottom-y,.045,x+dx,(plaqueBottom+y)/2,z);
  }
  return p;
 }
 function build(b,c){const batch=new V37BuildTools.Batch(),detail=new V37BuildTools.Batch();
  for(const p of b.geometry){const [x,y,z]=p.at;(p.detail?detail:batch).addBox('v40_'+p.color,ml.get('v40_'+p.color,p.color,.85,.04),...p.size,b.x+x,y,b.z+z);}
  // Walkways connect both entrances to the north/south corridor, with open side yards.
  batch.addBox('v40_path',ml.get('v40_path','#a5a28d',.95,0),2.35,.06,2.4,b.x,-.005,b.z-8.15);
  const stats=batch.buildIntoGroup(c.group),d=new THREE.Group();d.name='V40_LOD_DETAILS';detail.buildIntoGroup(d);c.group.add(d);detailGroups.add(d);
  V49Architecture.roof(c.group,b.x,3.52,b.z,13.05,15.15,b.id==='gym'?1.45:1.16,b.id==='gym'?'#48647d':'#a95542');
  const door=new THREE.Mesh(new THREE.BoxGeometry(...rearDoor.size),ml.get('v40_door','#405866',.8,.1));door.position.set(b.x,rearDoor.y,b.z+rearDoor.z);c.group.add(door);doorGroups.set(b.id,door);
  const lamp=new THREE.PointLight('#ffdc9f',.55,10,2);lamp.position.set(b.x,2.9,b.z);c.group.add(lamp);lights.set(b.id,lamp);
  for(const [title,x,z]of [[b.name,0,7.2],[b.room,0,-1.5],['LỐI SAU · MỞ KHI HOÀN THÀNH',0,-7.2]])addSign(c.group,title,'HỒ SƠ KHÁM PHÁ',b.x+x,2.9,b.z+z,z< -7?Math.PI:0,z===7.2?5:3.2);

  // A physical pickup and a cabinet handle signal the interaction locations.
  const hint=clueLocations[b.id];
  addSign(c.group,hint.label,'MANH MỐI',b.x+hint.x,1.9,b.z+hint.z-.27,0,1.45);
  const stations={
   library:['TỦ HỒ SƠ','Nhập mã · Xếp hồ sơ'],
   lab:['MÁY PHÁT','Đèn · Tủ mẫu · Quạt'],
   gym:['KHO DỤNG CỤ','Nhập mã đường chạy'],
   admin:['BÀN GIÁM SÁT','Camera · Còi · Cầu chì']
  };
  addSign(c.group,...stations[b.id],b.x-3.9,1.65,b.z-.26,0,1.7);
  if(b.id==='library')addSign(c.group,'SÂN 3 · ĐIỆN 1 · LỐI VỀ 7','ĐỌC TỪ TRÁI SANG PHẢI',b.x-4.87,1.46,b.z+4.5,Math.PI/2,1.64);
  const item=new THREE.Group();item.name='V40_Item_'+b.id;
  const addItem=(w,h,d,x,y,z,color)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),ml.get('v40_item_'+color,color,.7,.05));m.position.set(x,y,z);item.add(m);};
  if(b.id==='lab'){addItem(.23,.07,.07,0,0,0,'#d8d3c0');for(const x of [-.105,.105])addItem(.04,.09,.09,x,0,0,'#969e9e');}
  else if(b.id==='gym'){addItem(.24,.025,.32,0,0,0,'#d8c7a3');for(let i=0;i<3;i++)addItem(.17,.005,.012,0,.015,-.08+i*.06,'#655c4b');}
  else {addItem(.29,.025,.38,0,0,0,b.id==='library'?'#a7804b':'#8b9d91');addItem(.22,.005,.28,0,.017,0,'#e6dec7');for(let i=0;i<3;i++)addItem(.15,.004,.01,0,.021,-.07+i*.05,'#6b7777');}
  const bottom=new THREE.Box3().setFromObject(item).min.y;
  item.position.set(b.x+hint.x,hint.y-bottom,b.z+hint.z);
  c.group.add(item);

  c.triCount=stats.triCount;c.vertCount=stats.vertCount;c.built=true;sync();
 }
 function addSign(parent,title,subtitle,x,y,z,rotation,width){const c=document.createElement('canvas');c.width=1024;c.height=192;const g=c.getContext('2d');g.fillStyle='#142937';g.fillRect(0,0,1024,192);g.strokeStyle='#ead49e';g.lineWidth=8;g.strokeRect(5,5,1014,182);g.textAlign='center';g.fillStyle='#fff0c9';g.font='700 64px Inter,sans-serif';g.fillText(title,512,88,960);g.fillStyle='#d0dce5';g.font='32px Inter,sans-serif';g.fillText(subtitle,512,150,950);const t=createReadableSignTexture(c,g);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width*192/1024),createReadableSignMaterial(t));mesh.position.set(x,y,z);mesh.rotation.y=rotation;mesh.userData.ownsSignTexture=true;parent.add(mesh);}
 function unbuild(c){for(const o of [...c.group.children]){o.traverse(m=>{if(m.name==='V40_LOD_DETAILS')detailGroups.delete(m);m.geometry?.dispose();if(m.userData.ownsSignTexture){m.material.map.dispose();m.material.dispose();}});c.group.remove(o);}const id=c.v40Building.id;doorGroups.delete(id);lights.delete(id);c.built=false;}
 function sync(){for(const [id,col]of doorColliders){col.minY=state.solved[id]?-101:0;col.maxY=state.solved[id]?-100:2.4;}for(const [id,door]of doorGroups)door.visible=!state.solved[id];for(const [id,lamp]of lights)lamp.intensity=state.power[id]?.55:.06;const fuseMesh=stream?.chunks.chunk_v40_lab?.group.getObjectByName('V40_Item_lab');if(fuseMesh)fuseMesh.visible=!state.picked.fuse;}
 function edgeAllowed(a,b){const id=gateEdges.get(a+':'+b);return !id||state.solved[id];}
 function blocked(x,z,r=.38){return COLLISION_BOXES.some(c=>!c.group.startsWith('Col_Floor')&&c.minY<1.65&&c.maxY>.25&&x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r);}
 function clear(a,b){const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*4));for(let i=0;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;}
 function reconcileNavigation(){
  const near=(a,b=a)=>buildings.some(r=>Math.max(a.x,b.x)>r.x-7&&Math.min(a.x,b.x)<r.x+7&&Math.max(a.z,b.z)>r.z-8&&Math.min(a.z,b.z)<r.z+8);
  for(const n of NAV_GRAPH_NODES)if(near(n)&&Math.abs(n.y)<1&&blocked(n.x,n.z))n.v40Blocked=true;
  for(const a of NAV_GRAPH_NODES)a.neighbors=a.neighbors.filter(id=>{const b=NAV_GRAPH_NODES[id];return b&&!a.v40Blocked&&!b.v40Blocked&&(!near(a,b)||clear(a,b));});
 }
 function navigation(){const base=NAV_GRAPH_NODES.length;
  const authored=new Set();
  const add=(x,z)=>{const key=x+':'+z;if(authored.has(key)||blocked(x,z))return;authored.add(key);NAV_GRAPH_NODES.push({id:NAV_GRAPH_NODES.length,x,y:0,z,neighbors:[]});};
  for(const b of buildings){for(let z=-9;z<=9;z+=3)add(b.x,b.z+z);for(const x of [-2.7,2.7])add(b.x+x,b.z);for(const x of [-4,-2.8,2.8,4])for(const z of [-4,-2,2,4])add(b.x+x,b.z+z);for(const z of [-9,9])for(let x=-10;x<=10;x+=2)add(b.x+x,b.z+z);}
  // Local paths connect entrances to existing routes without crossing current buildings.
  for(const r of buildings)for(let x=-16;x<=16;x+=4)for(let z=-16;z<=16;z+=4){
   if(Math.abs(x)>6.5||Math.abs(z)>7.3)add(r.x+x,r.z+z);
  }
  for(let i=base;i<NAV_GRAPH_NODES.length;i++)for(let j=0;j<i;j++){const a=NAV_GRAPH_NODES[i],b=NAV_GRAPH_NODES[j];if(b.v40Blocked||Math.abs(b.y)>.2||Math.hypot(a.x-b.x,a.z-b.z)>(j<base?8:5.8)||!clear(a,b))continue;a.neighbors.push(j);b.neighbors.push(i);
   for(const r of buildings){const dz=b.z-a.z;if(!dz)continue;const t=(r.z-7-a.z)/dz;if(t>=0&&t<=1&&Math.abs(a.x+(b.x-a.x)*t-r.x)<1.6){gateEdges.set(i+':'+j,r.id);gateEdges.set(j+':'+i,r.id);}}
  }_bfsPathCache.clear();
 }
 function init(){stream=WorldChunkStreamer;ml=V37BuildTools.materials;
  for(const b of buildings) {
   [b.x,b.z]=V48Campus.roomCenters[b.id];
   b.walkway=V48Campus.roomEntrances[b.id];
  }
  const oldAt=stream.getChunkIdAt.bind(stream);stream.getChunkIdAt=(x,y,z)=>{const b=buildings.find(b=>Math.abs(x-b.x)<6.5&&Math.abs(z-b.z)<7.5&&Math.abs(y||0)<2);return b?'chunk_v40_'+b.id:oldAt(x,y,z);};
  const transition=stream.transitionChunk.bind(stream);stream.transitionChunk=(c,on,why)=>{if(c?.v40Building){if(on&&!c.built)build(c.v40Building,c);else if(!on&&c.built)unbuild(c);}return transition(c,on,why);};
  for(const b of buildings){const id='chunk_v40_'+b.id,group=new THREE.Group();group.name=id;scene.add(group);const c={id,v40Building:b,path:'V40/'+b.name,cx:b.x,cz:b.z,cy:1,floorY:0,isExterior:false,isStaircase:false,group,extraProps:[],boundingBox:new THREE.Box3(new THREE.Vector3(b.x-11,-.3,b.z-10),new THREE.Vector3(b.x+11,5,b.z+10)),state:'UNLOADED',loaded:false,opLock:false,lastToggleTime:0,lastLoadMs:0,loadCount:0,unloadCount:0,errorCount:0,triCount:0,vertCount:0};stream.chunks[id]=c;stream.chunkOrder.push(id);stream.CHUNK_NEIGHBORS[id]=[];
   for(const [x,z] of b.walkway)c.boundingBox.expandByPoint(new THREE.Vector3(x,0,z));
   b.geometry=parts(b);
   const hint=clueLocations[b.id];
   const half=b.id==='lab'?[.125,.045]:b.id==='gym'?[.12,.16]:[.145,.19];
   const surface=b.geometry.find(p=>p.name===hint.support&&Math.abs(p.at[0]-hint.x)+half[0]<=p.size[0]/2&&Math.abs(p.at[2]-hint.z)+half[1]<=p.size[2]/2);
   hint.y=surface.at[1]+surface.size[1]/2+.006;
   for(const p of b.geometry)if(p.col){const [x,y,z]=p.at;V34Upgrade.regCol(b.x+x,y,b.z+z,...p.size,(p.name==='floor'?'Col_Floor_':'Col_V34_Wall_')+'V40_'+p.name);}
   const use=(id,x,z,label,fn,height=1.35)=>{const canReach=p=>Math.abs(p.y||0)<1&&Math.abs(p.x-b.x)<5.8&&Math.abs(p.z-b.z)<6.8&&Math.hypot(p.x-b.x-x,p.z-b.z-z)<=1.65&&hasInteractionLineOfSight(b.x+x,height,b.z+z,'V40_ITEM',null);V34Upgrade.interactables.push({id:'v40_'+b.id+'_'+id,x:b.x+x,y:0,z:b.z+z,radius:1.65,label,canReach,onUse:()=>{if(V40Runtime.canSimulate()&&canReach(GameState.player))fn();}});};
   const open={library,lab,gym,admin}[b.id];use('puzzle',-3.9,0,'Giải đố · '+b.name,()=>open());
   use('clue',hint.x,hint.z,hint.label,{library:bookClue,lab:fuse,gym:gymClue,admin:adminClue}[b.id],hint.y+.04);
   if(b.id==='library')use('shelf',-4.75,4.5,'Đọc mã trên gáy sách',bookClue);
  }
  V34Upgrade.interactables.push({id:'v40_dispatch',x:-22,y:0,z:-71,radius:1.5,label:'Giao bốn hồ sơ ở bàn sân Nam',canReach:p=>Math.abs(p.y||0)<1&&Math.hypot(p.x+22,p.z+71)<1.5&&hasInteractionLineOfSight(-22,1.25,-71,'V40_ITEM',null),onUse:()=>{if(V40Runtime.canSimulate())deliver();}});
  stream.totalChunkCount=stream.chunkOrder.length;
  CollisionGridV32.rebuildFrom(COLLISION_BOXES);reconcileNavigation();navigation();
  for(const b of buildings){V34Upgrade.regCol(b.x,rearDoor.y,b.z+rearDoor.z,...rearDoor.size,'Col_V34_Wall_V40_LockedDoor');const collider=COLLISION_BOXES.at(-1);collider.dynamicDoor=true;doorColliders.set(b.id,collider);}sync();CollisionGridV32.rebuildFrom(COLLISION_BOXES);
  Object.keys(_minimapStaticCache).forEach(k=>delete _minimapStaticCache[k]);
  // Distance-box predictive loading already includes these chunks; add explicit neighboring links too.
  for(const b of buildings){const id='chunk_v40_'+b.id;for(const dz of [-10,10]){const n=stream.getChunkIdAt(b.x,0,b.z+dz);if(stream.chunks[n]&&n!==id){stream.CHUNK_NEIGHBORS[id].push(n);stream.CHUNK_NEIGHBORS[n]??=[];stream.CHUNK_NEIGHBORS[n].push(id);}}}
  const oldEdge=V39Systems.edgeAllowed;V39Systems.edgeAllowed=(a,b)=>oldEdge(a,b)&&edgeAllowed(a,b);
 }
 function update(dt){tick+=dt;if(tick<.25)return;tick=0;const p=GameState.player;
  for(const b of buildings)if(Math.hypot(p.x-b.x,p.z-b.z)<8)state.visited[b.id]=true;
  for(const d of detailGroups){const c=d.parent;const b=buildings.find(b=>c.name==='chunk_v40_'+b.id);d.visible=!!b&&Math.hypot(p.x-b.x,p.z-b.z)<(SaveManager.data.graphics==='low'?11:24);}
  for(const [id,l]of lights){const b=buildings.find(b=>b.id===id);l.visible=Math.hypot(p.x-b.x,p.z-b.z)<18;}
 }
 return {init,update,serialize,restore,buildings,parts,edgeAllowed,routePanel,journal,library,lab,gym,admin,bookClue,fuse,gymClue,adminClue,deliver,blocked,clear,gateEdges};
})();
