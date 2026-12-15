import {alertTone,configureAudio,stopVoice,tone as sound,voice} from './audio.js';
import {difficultyProfiles,trackSight} from './perception.js';
import {paintPuzzle} from '../ui/puzzle-display.js';
import {placeEvidence} from './game-stations.js';
import * as T from '../preview/vendor/three.module.js';
import {beamHalfAngle,beamRange} from './lighting-cycle.js';
import {playerMovement} from './walk.js';
import {actor,prop,namForms,CampusRoutes} from './game-actors.js';
import {createPuzzles,festivalNotes,fresh,gateVoltage,items,phases} from './game-puzzles.js';

import {loadStory,saveKey as KEY} from '../ui/settings.js';
import {afterCredits} from '../ui/legacy.js';
import {audioStation,createLegacyPuzzles,nightProgress,nightStations,observationDevice} from './legacy-puzzles.js';
import {questions} from './literature-questions.js';

const FORM='ncx-v56-nam-look';
const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const store=(k,value)=>{try{localStorage.setItem(k,value);}catch{}};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const literatureLength=5;
export const patrols={
  nam:['yard.entry','building.canteen.room.1.outside','building.admin3.L3.out0','building.lab.L1.approach',
    'building.hall.room.1.outside','building.gym.room.1.outside','sports.entry','pond.north',
    'building.technical.room.1.outside','building.library.room.1.outside','building.student-parking.door'],
  thao:['corr.L2.bay0','building.C.L3.south','building.library.room.1.outside','building.medical.room.1.outside',
    'gate.threshold','parking.door','building.admin.L1.approach','building.lab.L2.out0',
    'building.canteen.room.1.rear.outside','building.hall.room.1.rear.outside','sports.entry','pond.south','corr.L3.bay3'],
};
export const npcTuning={nam:{walk:2.55,chase:5.25,daySight:43,nightSight:33,indoorSight:22},
  thao:{walk:2.2,chase:5.4,daySight:38,nightSight:30,indoorSight:20}};
const track=patrols.nam;
const cast={nam:'yard.entry',dang:'corr.L1.bay4',thinh:'sports.entry',thao:'corr.L2.bay0'};
const teacherRoute=patrols.thao;
const room={archive:'door.building.admin3.L3.r0',technical:'door.building.technical.room.1',rescue:'door.building.storage.room.1'};
const tasks=[
 ['phone','Điện thoại trên bàn 11A2','room.A203.aisle.front','Smartphone',.12],
 ['meet','Nói chuyện với Đăng',cast.dang],
 ['teacher','Hộp khóa số · Phòng giáo viên','building.admin3.L2.inside1','Key_Storage_Box',.21],
 ['record','Mở khóa máy ghi âm','building.admin3.L3.inside0','Voice_Recorder',.14],
 ['breaker','Cầu dao trạm kỹ thuật','building.technical.room.1.breaker'],
 ['rescue','Cứu Đăng','building.storage.room.1.aisle'],
 ['escape','Mở cổng chính','gate.threshold'],
];

const stationData=[
 ['clue-library','Phiếu thủ thư','building.library.room.1.inside','Document_Sheet',.045],
 ['library','Tủ hồ sơ thư viện','building.library.room.1.aisle','Secret_Box',.24],
 ['gate-fuse','Hộp cầu chì bảo vệ cổng','building.technical.room.1.inside','Fuse',.11],
 ['fuse','Nhặt cầu chì dự phòng','building.lab.L2.inside0','Fuse',.11],
 ['lab','Bảng điện phòng thực hành','building.lab.L2.inside1','Circuit_Breaker',.23],
 ['clue-gym','Nhật ký khán đài','sports.entry','Notebook',.055],
 ['gym','Khóa kho dụng cụ','building.gym.room.1.inside','Padlock',.13],
 ['clue-admin','Lịch bảo trì camera','building.admin.L1.inside0','Document_Sheet',.06],
 ['admin','Bảng giám sát','building.admin.L2.inside1','CCTV_Monitor',.32],
 ['dispatch','Bàn trực · Bàn giao hồ sơ','building.guard.room.1.inside','Folder_File',.075],
 ['parking-note','Nhật ký nhà xe','building.student-parking.center','Notebook',.065],
 ['usb','Nhặt USB dữ liệu','pond.shelter','USB_Drive',.085],
 ['thinh','Nói chuyện với Thịnh',cast.thinh],
 ['thao','Hỏi cô Thảo',cast.thao],
 ['uplink','Đồng bộ máy chủ tầng 3','building.lab.L3.inside1','Memory_Card',.08],
 ['locker','Tủ ẩn nấp lớp 11A2','room.A203.aisle.entry'],
 ['banana','Nhặt vỏ chuối','building.canteen.room.1.inside','Banana_Peel',.085],
 ['cleaner','Nhặt chai lau sàn','building.storage.room.2.aisle','Floor_Cleaner_Bottle',.24],
 ['speaker','Nhặt loa cầm tay','building.hall.room.1.inside','Portable_Bluetooth_Speaker',.18],
 ['battery','Nhặt pin','building.medical.room.1.inside','Battery_AA',.052],
 ['batteryPack','Nhặt hộp pin dự phòng','building.guard.room.1.aisle','Battery_Box',.13],
 ['alarmBeacon','Nhặt còi hẹn giờ','building.gym.room.1.aisle','Electrical_Switch',.12],
 ['voltageMeter','Nhặt đồng hồ đo điện','building.lab.L1.inside0','Electrical_Meter',.15],
 ['witness1','Lời khai ở phòng câu lạc bộ','building.B.room.1.aisle','Document_Sheet',.055],
 ['witness2','Lời khai ở phòng đọc','building.library.room.2.aisle','Envelope',.055],
 ['witness3','Lời khai ở phòng chức năng','building.B.room.2.aisle','Document_Sheet',.055],
 ['ledger','Sổ điểm trong kho lưu trữ','building.admin3.L3.inside0','Notebook',.06],
 ...festivalNotes.map(([id,label,node])=>[id,label,node,'Document_Sheet',.055]),
 ['festival-cache','Hộp hậu cần ngày hội','building.hall.room.1.rear.inside','Key_Storage_Box',.21],
 ['projection-note','Sổ vận hành sân khấu','sports.aisle','Notebook',.065],
 ['projectorCable','Nhặt dây nối máy chiếu','building.gym.room.1.outside','Electrical_Cable_Set',.14],
 ['projectorFuse','Nhặt cầu chì máy chiếu','building.lab.L1.inside1','Fuse',.11],
 ['projector-console','Tủ máy chiếu · Nhà đa năng','building.hall.room.2.aisle','Main_Electrical_Cabinet',.4],
];

export const stationSpecs=[...tasks,...stationData];

export async function attachGame({map,scene,camera,walker,setPower,setLighting,setTime,setFlash,isFlashOn,getNight,phaseUI=false}){
  const el=id=>document.getElementById(id);
  const hud=el('game-hud'),dialog=el('game-dialog'),start=el('game-start');
  hud.hidden=false;
  const select=el('nam-form');
  for(const [value,label] of namForms){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}
  select.value=namForms.some(([id])=>id===read(FORM))?read(FORM):namForms[0][0];
  const routes=new CampusRoutes(map);
  for(const id of [...track,...teacherRoute])routes.point(id);
  const startNode=routes.point('gate.threshold');
  const classroom=routes.point('room.A203.aisle.entry');
  const stations=new Map();
  for(const [id,label,node,model,height] of phaseUI?[...stationSpecs,...nightStations,audioStation]:stationSpecs){
    const safeNode=node;
    stations.set(id,{id,label,node:safeNode,position:routes.point(safeNode),model,height});
  }
  const hideSpot=map.getAnchor?.('A203.hide')??null;
  const lockerStation=stations.get('locker');
  if(lockerStation&&hideSpot){
    const pick=v=>Array.isArray(v)?{x:v[0],y:v[1],z:v[2]}:{x:v.x,y:v.y,z:v.z};
    const inside=pick(hideSpot.position),entry=pick(hideSpot.entryPosition??hideSpot.position);
    const front=hideSpot.interactionPosition?pick(hideSpot.interactionPosition):entry;
    lockerStation.position=front;
    lockerStation.hide={inside,entry,front,yaw:Number(hideSpot.rotationY)||Math.PI/2};
  }
  const renderGroup=new T.Group();renderGroup.name='v56.gameplay';scene.add(renderGroup);
  const gateLeaves=map.getDoors().filter(door=>door.gate);
  const props=new Map();
  const {tables,placements}=placeEvidence(map,routes,stations);
  for(const {mesh} of tables.values())renderGroup.add(mesh);
  function addStationObject(station,visual){
    const {x,y,z}=placements.get(station.id);
    visual.name='item.'+station.id;
    visual.position.set(x,y+.0015,z);
    visual.rotation.y=.12;
    renderGroup.add(visual);props.set(station.id,visual);
  }
  const consumableStations=new Set(['phone','usb','gate-fuse','fuse','banana','cleaner','speaker','battery','batteryPack','alarmBeacon','voltageMeter','witness1','witness2','witness3','ledger','projectorCable','projectorFuse']);
  function stationTaken(id){
    if(id==='phone')return (state.bag.phone??0)>0;
    if(id==='usb')return (state.bag.usb??0)>0||(state.bag.decodedUsb??0)>0;
    if(id==='gate-fuse')return Boolean(state.read.gateFuseFound);
    if(id==='fuse')return Boolean(state.read.tookFuse);
    return Boolean(state.read['pickup-'+id]);
  }
  function refreshStationItems(){
    for(const [id,visual] of props)if(consumableStations.has(id))visual.visible=!stationTaken(id);
  }
  let overlay=false,quizTime=0,quizIndex=0,quizAnswered=0,quizWrong=0,creditsTimer=0;
  let state=fresh(),active=false,modal=false,hidden=false,hideReturn=null,grace=0,elapsed=0,last=null,checkpoint=0;
  let namVisual,formId,swap=0,notice='',noticeTime=0,near=null,nextSense=0;
  let distraction=0,patrol=0,lastSeen=null,noiseTarget=null,noiseUntil=0,remember=0,ai='Tuần tra',nextClassCheck=0,classUntil=0;
  let caughtQuiz=false,frameLight=null,stun=0,thaoHunt=75,thaoPatrol=0;
  const forward=new T.Vector3();
  const traps=[],deploying=new Map();
  let itemDrawRange=23;
  let difficulty=difficultyProfiles.normal,lockerWitness=null,lastInterception=-Infinity;
  let namLead=null,thaoLead=null,thaoHuntUntil=0,thaoAttemptAt=0;
  let nextAreaReport=28,reportToNam=true;
  let namPatrolTarget=null,namPatrolAt=0,thaoPatrolTarget=null,thaoPatrolAt=0;
  let dangGoal=null,dangWait=0,dangGoalAt=0,dangNoiseAt=0;
  let dangGuide=null,dangFollow=false,dangWarnAt=0,dangRetryAt=0;
  function startDangGuide(){
    const target={
      2:'building.admin3.L2.out1',
      3:'building.admin3.L3.out0',
      4:'building.technical.room.1.outside',
      6:state.bag.decodedUsb&&!state.solved.uplink?'building.lab.L3.out1':'gate.threshold',
    }[state.phase];
    if(!target)return;
    const from=routes.nearestVisible(dang.position);
    if(from!==target&&!routes.path(from,target).length){
      close();toast('Đăng chưa tìm được đường qua khu này.');return;
    }
    dangGuide={target,phase:state.phase,waiting:false};
    dangFollow=true;distraction=0;
    close();toast('Đăng dẫn đường. Đi gần cậu ấy, cậu ấy sẽ chờ nếu An tụt lại.');
  }
  let playerPrev=null,playerSpeed=0,playerNoiseAt=0;
  const playerVelocity={x:0,z:0};
  let caughtShade=null,caughtTimer=0;
  let nam=routes.create(routes.point(cast.nam)),dang=routes.create(routes.point(cast.dang));
  let thao=routes.create(routes.point(teacherRoute[0]));
  let overlayOpen=null;
  const documentIds=new Set(['clue-library','clue-gym','clue-admin','parking-note','witness1','witness2','witness3','ledger','projection-note']);
  const discovered=(id,title,text)=>{
    state.documents??={};state.documents[id]={title,text};save();
  };
  const initialForm=select.value;
  const puzzle=createPuzzles({panel,state:proxyState(),save,grant,advance,noise:queueNoise,restorePower});
  const legacyPuzzle=createLegacyPuzzles({panel,state:proxyState(),save,grant,noise:queueNoise,sound,discovered});
  async function loadStationObjects(){
    const props=[...stations.values()].filter(station=>station.model);
    const batch=matchMedia('(pointer: coarse)').matches?4:8;
    for(let offset=0;offset<props.length;offset+=batch){
      await Promise.all(props.slice(offset,offset+batch).map(async station=>{
        const visual=station.model==='Legacy_Optics'?observationDevice():await prop(station.model,station.height,.44);
        addStationObject(station,visual);
      }));
    }
  }
  try{
    const [models,,hand]=await Promise.all([
      Promise.all([
        actor(initialForm,1.82),actor('dang',1.68),actor('thinh',1.72),actor('thao',1.69),
      ]),
      loadStationObjects(),
      prop('Flashlight',.14),
    ]);
    [namVisual]=models;formId=initialForm;
    frameLight=hand;scene.add(camera);camera.add(frameLight);
    frameLight.position.set(.21,-.23,-.46);frameLight.rotation.set(Math.PI*.42,0,.1);
    frameLight.visible=false;
    const [,dangVisual,thinhVisual,thaoVisual]=models;
    renderGroup.add(...models.map(m=>m.root));
    const thinhPos=routes.point(cast.thinh),thaoPos=routes.point(cast.thao);
    const nextThinh={...thinhPos};
    if(routes.surface.step(nextThinh,thinhPos.x+2.0,thinhPos.z-2.2))
      stations.get('thinh').position=nextThinh;
    const visibleThinh=stations.get('thinh').position;
    thinhVisual.root.position.set(visibleThinh.x,visibleThinh.y,visibleThinh.z);
    thinhVisual.root.rotation.y=-.6;
    thaoVisual.root.position.set(thaoPos.x,thaoPos.y,thaoPos.z);
    thaoVisual.root.rotation.y=Math.PI/3;
    thaoVisual.root.visible=true;
    renderGroup.visible=false;
    previewActor(namVisual,nam,false,0);previewActor(dangVisual,dang,false,0);
    return wire(dangVisual,thinhVisual,thaoVisual);
  }catch(error){renderGroup.removeFromParent();throw error;}

  function previewActor(model,agent,moving,dt,sprint=false){
    const p=agent.position;
    const distanceSq=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2;
    model.root.visible=distanceSq<85**2;
    if(!model.root.visible)return;
    model.root.position.set(p.x,p.y,p.z);
    const turn=Math.atan2(Math.sin(agent.angle-model.root.rotation.y),Math.cos(agent.angle-model.root.rotation.y));
    model.root.rotation.y+=turn*(dt>0?1-Math.exp(-dt*13):1);
    if(distanceSq>30**2){
      agent.animationDebt=(agent.animationDebt??0)+dt;
      if(agent.animationDebt<.075)return;
      dt=agent.animationDebt;
    }
    agent.animationDebt=0;
    model.update(moving?(sprint?'run':'walk'):'idle',dt,agent.speed);
  }
  function speak(character,trigger,{local=false,valid}={}){
    const getPosition=()=>character==='nam'?nam.position:thao.position;
    const warning=trigger==='detect';
    if(warning)alertTone();
    const spatial=local?undefined:()=>{
      const actorPosition=getPosition(),p=walker.position;
      const dx=actorPosition.x-p.x,dz=actorPosition.z-p.z;
      const gap=Math.hypot(dx,(actorPosition.y-p.y)*2.2,dz);
      if(!warning&&gap>35)return {gain:0,pan:0};
      const audible=warning?1:routes.canSee(actorPosition,p)?1:.45;
      return {gain:Math.max(warning?.48:0,audible/(1+(gap/17)**2)),pan:T.MathUtils.clamp((dx*Math.cos(walker.yaw)-dz*Math.sin(walker.yaw))/15,-.7,.7)};
    };
    void voice(character,trigger,{spatial,valid:()=>active&&!state.ending&&!overlay&&(!valid||valid())});
  }
  function toast(message){notice=message;noticeTime=3.5;el('game-status').textContent=message;}
  function panel(title,text,actions=[],message='',presentation={}){
    modal=true;
    walker.clearInput();
    if(document.pointerLockElement)document.exitPointerLock?.();
    dialog.dataset.kind=presentation.kind??'standard';
    if(phaseUI){
      dialog.dataset.feedback=message&&/^(Sai|Mã chưa|Cần đúng|Chưa)/i.test(message)?'error':'';
      paintPuzzle(el('game-instrument'),presentation);
    }
    dialog.classList.remove('ncx-large-document');
    delete el('game-title').dataset.detail;
    el('game-title').textContent=title;el('game-copy').textContent=text;
    el('game-feedback').textContent=message;
    const body=el('game-options');
    const focused=body.contains(document.activeElement)?document.activeElement.textContent:null;
    body.replaceChildren();
    for(const [index,[label,fn,pressed]] of actions.entries()){
      const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.onclick=fn;
      if(phaseUI&&presentation.kind==='literature'){
        btn.dataset.answer=String.fromCharCode(65+index);
        btn.setAttribute('aria-label',label);
      }
      if(phaseUI&&presentation.kind==='keypad'&&/^\d$/.test(label))btn.dataset.key=label;
      if(pressed!==undefined)btn.setAttribute('aria-pressed',String(pressed));body.append(btn);
    }
    el('game-close').hidden=caughtQuiz;
    dialog.hidden=false;
    if(phaseUI&&!dialog.contains(document.activeElement)){
      const target=[...body.children].find(b=>b.textContent===focused)??body.querySelector('button')??dialog.querySelector('#game-close:not([hidden])');
      target?.focus({preventScroll:true});
    }
  }
  function close(){
    if(caughtQuiz)return;
    clearTimeout(creditsTimer);modal=false;dialog.hidden=true;delete dialog.dataset.feedback;walker.clearInput();
    if(phaseUI)document.querySelector('#viewport canvas')?.focus({preventScroll:true});
  }
  function grant(key,n=1){state.bag[key]=(state.bag[key]||0)+n;sound(480);save();}
  function save(){
    if(!active)return;
    state.hidden=hidden;
    state.checkpoint=routes.nearest(hidden&&hideReturn?hideReturn.position:walker.position);
    if(phaseUI)state.literature=caughtQuiz?{held:true,time:quizTime,index:quizIndex,answered:quizAnswered,wrong:quizWrong}:null;
    store(KEY,JSON.stringify(state));updateHud();
  }
  function power(on){setPower(on);state.power=on;applyLocks();}
  function refreshGate(){
    for(const door of gateLeaves){
      const open=door.gate==='main'&&Boolean(state.ending);
      map.setDoorLocked(door.id,!open);
      map.setDoorAngle(door.id,open?door.openYaw:door.closedYaw);
    }
  }
  function applyLocks(){
    map.setDoorLocked(room.archive,!state.bag.key);
    map.setDoorLocked(room.technical,!state.bag.card||state.phase<4);
    map.setDoorLocked(room.rescue,state.phase!==5&&state.phase!==6);
    refreshGate();
  }
  function advance(phase){state.phase=Math.max(state.phase,Math.min(phase,6));applyLocks();save();}
  function restorePower(){
    power(true);dangGuide=null;dangFollow=false;dang=routes.create(routes.point('building.storage.room.1.aisle'));distraction=0;
  }
  function namHears(position,range){
    const n=nam.position,gap=distance(n,position);
    const vertical=Math.abs(n.y-position.y),limit=range*difficulty.hearing;
    if(vertical>4.1||gap+vertical*2>limit)return false;
    const clear=routes.canSee(n,position);
    return gap+vertical*3<limit*(clear?1:vertical<1.3?.38:.22);
  }
  function investigateNoise(position,seconds,priority=1){
    if(lockerWitness||namLead?.visibleAt!=null&&elapsed-namLead.visibleAt<1.25)return;
    if(namLead?.noise&&elapsed<(namLead.noiseUntil??0)&&priority<(namLead.priority??0))return;
    lastSeen={...position};remember=Math.max(remember,seconds);
    namLead={...position,until:elapsed+seconds,noise:true,priority,noiseUntil:elapsed+1.7};
  }
  function queueNoise(position=walker.position,strength=1){
    noiseTarget={...position};
    noiseUntil=elapsed+1.5;
    if(namHears(position,24*strength))investigateNoise(position,10,3*strength);
    sound(168,.22);
  }
  function proxyState(){
    return new Proxy({}, {get:(_,key)=>state[key],set:(_,key,value)=>(state[key]=value,true)});
  }
  function updateHud(){
    const line=el('game-objective');
    const goal=stations.get(tasks[state.phase]?.[0]);
    const goalPosition=goal?positionFor(goal.id):null;
    const meters=active&&goalPosition?Math.round(distance(walker.position,goalPosition)):0;
    const label=state.ending?'Kết thúc · '+state.ending:(state.phase+1)+'/7 · '+phases[state.phase]+(active?' · '+meters+' m':'');
    if(line.textContent!==label)line.textContent=label;
    if(active&&goal&&!state.ending){
      const p=walker.position,q=positionFor(goal.id);
      const dx=q.x-p.x,dz=q.z-p.z;
      camera.getWorldDirection(forward);
      const dot=forward.x*dx+forward.z*dz,cross=forward.z*dx-forward.x*dz;
      const direction=meters<2.45?'Đã đến nơi':dot<-.64*meters?'Quay lại':Math.abs(cross)>.58*meters?(cross>0?'Chếch trái':'Chếch phải'):'Phía trước';
      const floor=q.y-p.y>1.8?' · Lên tầng':q.y-p.y<-1.8?' · Xuống tầng':'';
      const hint=direction+floor;
      if(el('game-direction').textContent!==hint)el('game-direction').textContent=hint;
    }else el('game-direction').textContent='';
    const status='Pin '+Math.ceil(state.battery)+'% · Nam: '+ai+(hidden?' · Đang ẩn':'')+(state.uplink>0&&!state.solved.uplink?' · Đồng bộ '+Math.ceil(15-state.uplink)+'s':'');
    if(el('game-state-line').textContent!==status)el('game-state-line').textContent=status;
  }
  function unlockedStation(id){
    const taskIndex=tasks.findIndex(a=>a[0]===id);
    if(taskIndex>=0){
      if(id==='meet')return [1,2,3,4,6].includes(state.phase);
      if(id==='escape')return state.phase>=5;
      return taskIndex===state.phase;
    }
    if(id.startsWith('night-'))return nightStations[nightProgress(state)]?.[0]===id;
    if(id==='calibration')return true;
    if(id==='thao')return true;
    if(id==='phone')return !state.bag.phone;
    if(id==='fuse')return !state.read.tookFuse;
    if(id==='gate-fuse')return state.phase===4&&!state.read.gateFuseFound;
    if(id==='usb')return !state.bag.usb&&!state.bag.decodedUsb;
    if(consumableStations.has(id))return !stationTaken(id)&&(id!=='ledger'||state.phase>=4);
    return true;
  }
  function safeLockerExit(preferred){
    for(const point of [preferred,lockerStation?.hide?.entry,classroom]){
      if(!point)continue;
      const candidate={...point};
      if(routes.surface.step(candidate,point.x,point.z))return candidate;
    }
    return {...startNode};
  }
  function setHidden(value){
    if(value===hidden)return true;
    const spot=lockerStation?.hide;
    if(value){
      if(!spot)return false;
      const p=walker.position;
      hideReturn={position:safeLockerExit(p),yaw:walker.yaw};
      const n=nam.position;
      const recentlySeen=namLead?.visibleAt!=null&&elapsed-namLead.visibleAt<.65;
      lockerWitness=grace<=0&&stun<=0&&recentlySeen&&Math.abs(p.y-n.y)<.8
        &&distance(n,p)<18&&routes.canSee(n,p)&&routes.canSee(n,spot.entry)
        ?{...spot.entry,until:elapsed+16,inspectAt:null}:null;
      hidden=true;
      setFlash(false);
      walker.teleport(spot.inside,spot.yaw);
      camera.position.y=spot.inside.y+1.26;
      lastSeen=null;remember=0;namLead=null;thaoHuntUntil=0;thaoLead=null;
    }else{
      hidden=false;
      lockerWitness=null;
      walker.teleport(safeLockerExit(hideReturn?.position),hideReturn?.yaw??walker.yaw);
      hideReturn=null;
    }
    near=null;nextSense=0;
    updateHud();
    save();
    return true;
  }
  function positionFor(id){
    if(id==='meet'||id==='rescue')return dang.position;
    if(id==='thao')return thao.position;
    return stations.get(id).position;
  }
  function currentStation(){
    const p=walker.position;
    const cameraDir=camera.getWorldDirection(new T.Vector3());
    let best=null,gap=Infinity;
    for(const s of stations.values()){
      if(!unlockedStation(s.id))continue;
      const anchor=positionFor(s.id),placed=placements.get(s.id);
      const q=placed??anchor,d=distance(p,q);
      if(s.id==='locker'){
        const spot=s.hide;
        if(!spot||d>1.72||p.x>spot.front.x+.015||!routes.bodyClear(p,spot.entry))continue;
      }
      if(d>2.45||Math.abs(p.y-anchor.y)>.47)continue;
      const forward=(q.x-p.x)*cameraDir.x+(q.z-p.z)*cameraDir.z;
      if(d>.72&&forward<d*.18)continue;
      const score=d+Math.max(0,d-forward)*.6;
      if(score>=gap)continue;
      const visible=placed
        ? routes.lineClear({...p,y:p.y+1.42},{...placed,y:placed.y+.065},placed.support)
        : routes.canSee(p,q);
      if(visible){best=s;gap=score;}
    }
    return best;
  }
  function showClassroom(){
    walker.teleport(classroom);
    if(phaseUI){
      // A restored detention freezes the walker before it can publish the camera pose.
      camera.position.set(classroom.x,classroom.y+playerMovement.eyeHeight,classroom.z);
      camera.rotation.set(0,0,0,'YXZ');
      camera.updateMatrixWorld();
    }
  }
  function releaseThao(){
    thaoAttemptAt=elapsed+30;
    thaoHuntUntil=0;thaoLead=null;
    thao.next=[];thao.goal=null;thao.refresh=0;
    thao.areaReport=null;
  }
  function caughtByThao(){
    thaoHuntUntil=0;thaoLead=null;
    speak('thao','catch',{local:true});
    caughtCutscene('Cô Thảo đã tóm được An','An bị giữ lại kiểm tra Ngữ văn.',()=>quiz(),thao.position);
  }
  function notifyNamOfDetention(){
    lastSeen={...classroom};
    remember=Math.max(remember,12);
    namLead={...lastSeen,until:elapsed+quizTime+12};
  }
  function quiz(){
    showClassroom();
    grace=16;classUntil=phaseUI?0:elapsed+15;caughtQuiz=true;
    thaoHunt=65;thaoHuntUntil=0;thaoAttemptAt=elapsed+16;
    // Giữ cô Thảo ở hành lang xa lớp để không đứng đè lên người chơi ngay sau bài kiểm tra.
    thao=routes.create(routes.point('corr.L2.bay0'));
    thaoPatrolTarget='corr.L2.bay0';thaoPatrolAt=elapsed+16;
    if(phaseUI){
      quizTime=0;quizAnswered=0;quizWrong=0;
      quizIndex=(quizIndex+1+Math.floor(Math.random()*(questions.length-1)))%questions.length;
      renderLiterature();
      save();
      return;
    }
    const question=()=>panel('Cô Thảo · Kiểm tra Ngữ văn','Trong câu “Mặt trời xuống biển như hòn lửa”, tác giả dùng biện pháp tu từ nào?',[
      ['So sánh',()=>{caughtQuiz=false;grace=Math.max(grace,12);releaseThao();close();toast('Trả lời đúng. Chờ hết giờ kiểm tra.');}],
      ['Nhân hóa',()=>{classUntil+=5;question();}],
      ['Nói quá',()=>{classUntil+=5;question();}],
    ],'Sai cộng thêm 5 giây.');
    question();
  }
  function renderLiterature(message='Chọn một đáp án. Sai cộng thêm 5 giây.'){
    if(quizAnswered===literatureLength){
      panel('Cô Thảo · Kiểm tra Ngữ văn',
        'Đúng '+(literatureLength-quizWrong)+' / '+literatureLength+' câu. Chờ hết giờ để ra ngoài.',
        [],'Nam đã được báo vị trí của An.',{kind:'literature'});
      el('game-title').dataset.detail='Còn '+Math.ceil(quizTime)+' giây';
      return;
    }
    const [question,answers,correct]=questions[quizIndex];
    panel('Cô Thảo · Kiểm tra Ngữ văn',question,answers.map((label,i)=>[label,()=>{
      const right=i===correct;
      speak('thao',right?'answerCorrect':'answerWrong',{local:true,valid:()=>caughtQuiz});
      if(!right)quizWrong++;
      quizAnswered++;
      if(quizAnswered===literatureLength){
        quizTime=15+5*quizWrong;
        notifyNamOfDetention();
      }else quizIndex=(quizIndex+1)%questions.length;
      renderLiterature(right?'Đúng rồi.':'Sai rồi · cộng 5 giây.');
      save();
    }]),message,{kind:'literature'});
    el('game-title').dataset.detail='Câu '+(quizAnswered+1)+' / '+literatureLength;
  }

  function caughtCutscene(title,text,after,actor=nam.position){
    clearTimeout(caughtTimer);
    caughtShade?.remove();
    const shade=document.createElement('div');
    shade.className='ncx-caught';
    shade.innerHTML=`<div><small>Bị phát hiện</small><strong>${title}</strong><p>${text}</p></div>`;
    document.body.append(shade);caughtShade=shade;modal=true;walker.clearInput();
    if(document.pointerLockElement)document.exitPointerLock?.();
    const p=walker.position,n=actor,dx=p.x-n.x,dz=p.z-n.z,len=Math.hypot(dx,dz)||1;
    camera.position.set(p.x-dx/len*2.4,p.y+2.35,p.z-dz/len*2.4);
    camera.lookAt(n.x,n.y+1.22,n.z);
    caughtTimer=setTimeout(()=>{
      shade.remove();caughtShade=null;
      after();
    },1450);
  }
  function caughtByNam(){
    if(hidden)setHidden(false);
    const caughtAt={...nam.position};
    speak('nam','catch',{local:true});
    nam=routes.create(routes.point(cast.nam));lastSeen=null;remember=0;namLead=null;distraction=0;stun=0;
    namPatrolTarget=null;namPatrolAt=0;grace=16;ai='Đã bắt được An';
    caughtCutscene('Nam đã tóm được An','An không kịp thoát khỏi tầm với của Nam.',()=>{
      panel('Nam đã bắt gặp An','Tiến độ nhiệm vụ đã thu vẫn còn. Quay về cổng hoặc chơi lại.',[
        ['Về cổng trường',()=>{walker.teleport(startNode);grace=Math.max(grace,10);close();}],
        ['Chơi lại',()=>begin(false)],
      ]);
    },caughtAt);
  }
  function finish(label,text){
    state.ending=label;refreshGate();save();
    const actions=[['Xem hồ sơ',()=>phaseUI?overlayOpen?.('journal'):journal()],['Chơi lại',()=>phaseUI?overlayOpen?.('restart'):begin(false)]];
    if(phaseUI&&label==='Kết thúc tốt'){
      const showCredits=()=>{
        clearTimeout(creditsTimer);
        state.read.afterCreditsSeen=true;save();
        panel('After Credits',afterCredits.join('\n\n'),[
          ['Về menu chính',()=>overlayOpen?.('menu')],['Chơi lại',()=>overlayOpen?.('restart')],
        ],'',{kind:'document'});
      };
      actions.unshift(['After Credits',showCredits]);
      creditsTimer=setTimeout(()=>{if(modal&&!overlay&&state.ending===label&&el('game-title').textContent===label)showCredits();},3200);
    }
    panel(label,text,actions);
  }
  function ending(){
    if(state.phase<5||!state.power){toast('Cần khôi phục nguồn điện cổng.');return;}
    if(state.phase===5){
      panel('Đăng vẫn còn trong kho','Cổng đã có điện. An có thể quay lại cứu Đăng hoặc thoát một mình.',[
        ['Quay lại cứu Đăng',close],
        ['Thoát một mình',()=>finish('Kết thúc một mình','An đã rời trường nhưng Đăng vẫn còn trong kho.')],
      ]);return;
    }
    if(distance(walker.position,dang.position)>15){toast('Chờ Đăng đến gần cổng.');return;}
    if(state.solved.uplink)return finish('Kết thúc thật','An và Đăng đã rời trường và lưu đầy đủ dữ liệu camera tầng ba.');
    const secret=state.bag.recorder&&['witness1','witness2','witness3','ledger'].every(k=>state.read['pickup-'+k]);
    if(secret)return finish('Kết thúc bí mật','An và Đăng ra khỏi trường, mang theo ba lời khai, sổ điểm và máy ghi âm.');
    finish('Kết thúc tốt','An và Đăng đã cùng rời trường.');
  }
  function journal(){
    const notebook=Object.entries(state.bag).filter(([,q])=>q>0).map(([id,q])=>(items[id]??id)+' × '+q).join('\n');
    panel('Nhật ký và túi đồ',phases[state.phase]+'\n\n'+(notebook||'Túi đồ đang trống.')+'\n\nHồ sơ phụ '+(state.bag.files||0)+'/4',[
      ['Lắp pin mới',()=>{if(!state.bag.battery){toast('Chưa có pin dự phòng.');return;}if(state.battery>=100){toast('Đèn pin đang đầy.');return;}state.bag.battery--;state.battery=Math.min(100,state.battery+60);save();journal();}],
      ['Dùng vật phẩm',utility],
      ['Đổi dạng Nam',settings],
    ]);
  }
  function utility(){
    const tools=[['banana','Đặt vỏ chuối','Banana_Peel',.075],['cleaner','Đổ nước lau sàn','Wet_Floor_Mesh',.032],
      ['speaker','Đặt loa gây tiếng động','Portable_Bluetooth_Speaker',.16],
      ['alarmBeacon','Đặt còi hẹn giờ','Electrical_Switch',.12]];
    const actions=tools.filter(([id])=>state.bag[id]>0).map(([id,label,model,height])=>
      [label+' · ×'+state.bag[id],()=>deploy(id,model,height)]);
    if(!actions.length){toast('Chưa nhặt vật phẩm đánh lạc hướng.');return;}
    panel('Dụng cụ đánh lạc hướng','Vỏ chuối và nước lau sàn làm Nam chậm lại. Loa dụ Nam đến chỗ đặt.',actions);
  }
  function deploy(id,model,height){
    if(!state.bag[id]){toast('Chưa nhặt vật phẩm này.');return false;}
    if(deploying.has(id))return false;
    const p=walker.position,dx=-Math.sin(walker.yaw),dz=-Math.cos(walker.yaw);
    let q=null;
    for(const reach of [1.25,1.05,.82]){
      const candidate={...p};
      routes.surface.move(candidate,dx*reach,dz*reach);
      if(Math.hypot(candidate.x-p.x-dx*reach,candidate.z-p.z-dz*reach)>.08)continue;
      if(Math.abs(candidate.y-p.y)>.16||traps.some(trap=>Math.abs(trap.position.y-candidate.y)<.35&&distance(trap.position,candidate)<.45))continue;
      if(!routes.lineClear({...p,y:p.y+1.42},{...candidate,y:candidate.y+.18}))continue;
      q=candidate;break;
    }
    if(!q){toast('Không có chỗ đặt vật phẩm.');return false;}
    const run=state;
    deploying.set(id,run);
    close();
    void prop(model,height).then(mesh=>{
      if(state!==run||!state.bag[id])return;
      state.bag[id]--;save();
      mesh.position.set(q.x,q.y+.014,q.z);renderGroup.add(mesh);
      traps.push({id,mesh,position:q,time:id==='speaker'?23:id==='alarmBeacon'?12:75,armed:id==='alarmBeacon'});
      if(id==='speaker'){queueNoise(q,1.5);sound(260,.6);}
      toast('Đã đặt '+items[id].toLowerCase()+'.');
    }).catch(error=>{if(state===run)toast(error.message);}).finally(()=>{
      if(deploying.get(id)===run)deploying.delete(id);
    });
    return true;
  }
  function settings(){
    panel('Chọn model Nam', 'Lựa chọn chỉ đổi model hiển thị. Tiến độ và AI tiếp tục ở vị trí cũ.',
      namForms.map(([id,label])=>[label,()=>void changeForm(id).then(()=>settings()).catch(error=>toast(error.message))]),'Đang dùng '+(namForms.find(([id])=>id===formId)?.[1]||formId));
  }
  async function changeForm(id){
    if(id===formId)return;
    const serial=++swap;
    const replacement=await actor(id,1.82);
    if(serial!==swap)return;
    renderGroup.remove(namVisual.root);namVisual=replacement;formId=id;
    renderGroup.add(replacement.root);previewActor(namVisual,nam,false,0);
    select.value=id;store(FORM,id);toast('Đã đổi model Nam.');
  }
  function useStation(id){
    dialog.dataset.station=id;
    const note=festivalNotes.find(([noteId])=>noteId===id);
    if(note){
      const [,title,,text]=note;
      discovered(id,title,text);
      panel(title,text,[['Đã đọc',close]],'',{kind:'document'});
      return;
    }
    if(id.startsWith('night-')){legacyPuzzle.investigation(nightStations.findIndex(station=>station[0]===id));return;}
    if(id==='calibration'){legacyPuzzle.audio();return;}
    switch(id){
      case 'phone':
        grant('phone');advance(1);panel('Điện thoại của An','Có ghi chú về học sinh bị giữ lại sau giờ học. Tìm Đăng ở hành lang tầng một Nhà A.');break;
      case 'meet': {
        if(state.phase===1)advance(2);
        const info={
          2:'Đăng biết đường tới hộp khóa ở phòng giáo viên.',
          3:'Đăng biết lối lên phòng lưu trữ.',
          4:'Đăng có thể đưa An tới cửa trạm kỹ thuật.',
          6:'Đăng đi cùng An tới điểm nhiệm vụ tiếp theo.',
        }[state.phase];
        panel('Đăng',info,[
          ['Dẫn đường tới mục tiêu',startDangGuide],
          [dangFollow?'Dừng đi cùng':'Đi cùng An',()=>{
            dangFollow=!dangFollow;dangGuide=null;distraction=0;close();
            toast(dangFollow?'Đăng sẽ đi theo và báo khi thấy Nam hoặc cô Thảo.':'Đăng đã dừng dẫn đường.');
          }],
          ['Nhờ Đăng đánh lạc hướng · 25 giây',()=>{
            dangGuide=null;distraction=25;close();toast('Đăng chạy tới sân để gây tiếng động.');
          }],
          ['Tiếp tục',close],
        ]);break;
      }
      case 'teacher':puzzle.keypad();break;
      case 'festival-cache':puzzle.festivalCache();break;
      case 'projection-note':{
        const text='Mở nguồn trước khi làm mát. Bật làm mát ngay trước máy chiếu. Âm thanh mở sau máy chiếu. Khi chạy thử hình ảnh, tủ cần đúng 10 A.';
        if(!phaseUI)discovered(id,stations.get(id).label,text);
        panel(stations.get(id).label,text);break;
      }
      case 'projector-console':puzzle.projector();break;
      case 'record':
        if(!state.bag.card)grant('card');
        puzzle.recorder();break;
      case 'breaker':puzzle.breaker();break;
      case 'rescue':
        advance(6);dangFollow=true;panel('Đã giải cứu Đăng','Đăng sẽ theo An. Hai bạn có thể ra cổng, hoặc lấy USB ở hồ và đồng bộ dữ liệu ở tầng ba.');break;
      case 'escape':ending();break;
      case 'clue-library':puzzle.libraryClue();break;
      case 'library':puzzle.library();break;
      case 'gate-fuse':state.read.gateFuseFound=true;grant('gateFuse');panel('Cầu chì bảo vệ cổng','Lắp cầu chì này tại bảng điện cổng, rồi cân đúng tổng 100V.');break;
      case 'fuse':state.read.tookFuse=true;grant('fuse');panel('Đã nhặt cầu chì','Đem tới bảng điện trong phòng bên cạnh.');break;
      case 'lab':puzzle.lab();break;
      case 'clue-gym':puzzle.gymClue();break;
      case 'gym':puzzle.gym();break;
      case 'clue-admin':puzzle.adminClue();break;
      case 'admin':puzzle.admin();break;
      case 'dispatch':puzzle.deliver();break;
      case 'parking-note':panel('Nhật ký nhà xe','Lớp 11A2 ở cánh số 2. Mã hộp khóa ghép khối 11 với số cánh.');break;
      case 'usb':grant('usb');panel('USB ở hồ','Tìm Thịnh ở sân vận động để đọc dữ liệu.');break;
      case 'thao':panel('Cô Thảo','Cô trực ở hành lang tầng hai. Nếu cần tìm đồ để quên, em kiểm tra lại lớp 11A2 và chú ý các mốc giờ trong nhật ký ca trực.');break;
      case 'thinh':
        if(state.bag.usb&&!state.bag.decodedUsb){state.bag.usb--;grant('decodedUsb');}
        panel('Thịnh',state.bag.decodedUsb?'USB đã giải mã. Dẫn Đăng lên máy chủ tầng ba để đồng bộ.':'Tìm USB cạnh chòi hồ rồi mang tới đây.');break;
      case 'uplink':
        if(state.phase<6||!state.bag.decodedUsb){toast('Cần Đăng và USB đã giải mã.');return;}
        if(distance(walker.position,dang.position)>8){toast('Chờ Đăng tới phòng máy.');return;}
        if(state.solved.uplink){toast('Dữ liệu đã đồng bộ.');return;}
        state.uplink=.01;toast('Giữ vị trí gần máy chủ trong 15 giây.');break;
      case 'witness1':case 'witness2':case 'witness3':case 'ledger':
        state.read['pickup-'+id]=true;grant(id==='ledger'?'letter':id);panel('Đã lưu hồ sơ',stations.get(id).label);break;
      case 'banana':case 'cleaner':case 'speaker':case 'battery':case 'batteryPack':case 'alarmBeacon':case 'voltageMeter':case 'projectorCable':case 'projectorFuse':
        state.read['pickup-'+id]=true;grant(id);refreshStationItems();toast('Đã nhặt '+(items[id]??id)+'.');break;
      case 'locker':
        if(setHidden(true))toast('Đã ẩn trong tủ. Bấm E để ra.');break;
    }
    refreshStationItems();
    if(phaseUI&&documentIds.has(id)){
      const text=el('game-copy').textContent;
      const title=stations.get(id).label;
      discovered(id,title,text);
      panel(title,text,[['Cỡ chữ tài liệu',()=>dialog.classList.toggle('ncx-large-document')],['Đã đọc',close]],'',{kind:'document'});
    }
    if(phaseUI&&['meet','thinh','thao'].includes(id))dialog.dataset.kind='dialogue';
  }
  function interact(){
    if(!active)return false;
    if(modal||overlay||state.ending)return true;
    if(elapsed<classUntil){toast('Đang làm bài Ngữ văn · còn '+Math.ceil(classUntil-elapsed)+' giây');return true;}
    if(hidden){setHidden(false);toast('Đã ra khỏi tủ.');return true;}
    near=currentStation();
    if(!near)return false;
    const id=near.id;useStation(id);near=null;nextSense=0;return true;
  }
  function begin(resume){
    stopVoice();lockerWitness=null;lastInterception=-Infinity;
    quizTime=0;quizAnswered=0;quizWrong=0;overlay=false;
    clearTimeout(caughtTimer);caughtShade?.remove();caughtShade=null;
    close();caughtQuiz=false;modal=false;dialog.hidden=true;last=null;elapsed=0;nextSense=0;classUntil=0;grace=25;
    hidden=false;hideReturn=null;distraction=0;lastSeen=null;noiseTarget=null;noiseUntil=0;remember=0;near=null;patrol=0;ai='Tuần tra';nextClassCheck=0;stun=0;thaoHunt=75;thaoPatrol=0;
    thao=routes.create(routes.point('building.C.L3.south'));
    namLead=null;thaoLead=null;thaoHuntUntil=0;thaoAttemptAt=0;
    nextAreaReport=28;reportToNam=true;
    namPatrolTarget=null;namPatrolAt=0;thaoPatrolTarget=null;thaoPatrolAt=0;
    dangGoal=null;dangWait=0;dangGoalAt=0;dangNoiseAt=0;dangGuide=null;dangFollow=false;dangWarnAt=0;dangRetryAt=0;playerPrev=null;playerSpeed=0;playerNoiseAt=0;
    playerVelocity.x=playerVelocity.z=0;
    for(const trap of traps)trap.mesh.removeFromParent();
    traps.length=0;
    deploying.clear();
    state=fresh();
    if(resume){
      const data=loadStory();if(data)state={...state,...data};
    }
    const savedInLocker=resume&&state.hidden===true;
    state.hidden=false;hidden=false;dangFollow=state.phase>=6;
    nam=routes.create(routes.point(cast.nam));
    dang=routes.create(routes.point(state.phase===5?'building.storage.room.1.aisle':cast.dang));
    const meetStation=stations.get('meet');
    if(meetStation)meetStation.position={x:dang.position.x,y:dang.position.y,z:dang.position.z};
    applyLocks();setLighting('dusk');
    if(!state.power)setTime(21);
    power(state.power);setFlash(false);renderGroup.visible=true;
    refreshStationItems();
    active=true;start.hidden=true;hud.classList.add('playing');
    refreshGate();
    walker.start();
    walker.resetStamina();
    let position=startNode;
    if(resume&&routes.nodes.has(state.checkpoint)){
      const saved={...routes.point(state.checkpoint)};
      if(routes.surface.step(saved,saved.x,saved.z))position=saved;
    }
    walker.teleport(savedInLocker?safeLockerExit(lockerStation?.hide?.entry):position);
    if(!resume||savedInLocker)save();else updateHud();
    if(phaseUI&&resume&&state.literature?.held){
      showClassroom();caughtQuiz=true;
      const saved=state.literature;
      quizAnswered=Math.max(0,Math.min(literatureLength,Math.trunc(saved.answered)||(saved.correct===true?literatureLength:0)));
      quizWrong=Math.max(0,Math.min(quizAnswered,Math.trunc(saved.wrong)||0));
      quizIndex=Math.max(0,Math.min(questions.length-1,Math.trunc(saved.index)||0));
      if(quizAnswered===literatureLength){
        quizTime=Math.max(0,Math.min(15+5*quizWrong,Number(saved.time)||0));
        notifyNamOfDetention();
      }
      renderLiterature();
    }
    if(state.ending)panel(state.ending,'Lượt chơi đã hoàn thành.',[
      ['Chơi lại',()=>phaseUI?overlayOpen?.('restart'):begin(false)],
      ['Nhật ký',()=>phaseUI?overlayOpen?.('journal'):journal()],
    ]);
  }
  function wire(dangVisual,thinhVisual,thaoVisual){
    walker.configure({
      stamina:true,onDoorMoved:(door,open)=>{
        if(namHears(walker.position,open?9:7))investigateNoise(walker.position,4,2);
        sound(open?126:98,.14);
      },
      doorVisible:door=>{
        const p=walker.position,[x,y,z]=door.position;
        return routes.lineClear({x:p.x,y:p.y+1.40,z:p.z},{x,y:y+1.40,z},door.id+'.leaf');
      },
      onDoorFeedback:toast,
      interaction:interact,pause:()=>overlay||modal||hidden||Boolean(state.ending)||elapsed<classUntil,
      gameSpawn:startNode,onStart:()=>{},onReset:()=>{if(hidden)setHidden(false);walker.teleport(startNode);grace=12;toast('Đã về cổng trường.');},
      onPause:()=>{
        if(overlay)return false;
        if(caughtQuiz)return;
        if(modal)close();
        else if(phaseUI)overlayOpen?.('pause');
        else journal();
      },
      solids:[...tables.values()].map(t=>t.collider),
    });
    el('game-close').onclick=close;
    el('game-new').onclick=()=>begin(false);
    el('game-continue').disabled=!loadStory();
    el('game-continue').onclick=()=>begin(true);
    el('game-journal').onclick=journal;
    el('game-settings').onclick=settings;
    el('game-item').onclick=utility;
    select.onchange=()=>void changeForm(select.value).catch(error=>toast(error.message));
    if(phaseUI)document.addEventListener('keydown',e=>{
      if(!modal||overlay)return;
      const buttons=[...dialog.querySelectorAll('button:not([hidden]):not(:disabled)')];
      if(e.key==='Tab'&&buttons.length){
        const index=buttons.indexOf(document.activeElement),direction=e.shiftKey?-1:1;
        if(index<0||index+direction<0||index+direction>=buttons.length){
          e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus();
        }
      }
      if(dialog.dataset.kind!=='keypad'||e.repeat||e.ctrlKey||e.metaKey)return;
      const label=/^\d$/.test(e.key)?e.key:e.key==='Backspace'?'Xóa':e.key==='Enter'&&document.activeElement?.id!=='game-close'?'Xác nhận':null;
      const target=buttons.find(b=>b.textContent===label);
      if(target){e.preventDefault();target.focus({preventScroll:true});target.click();}
    },true);
    addEventListener('keydown',e=>{
      if(!active||e.repeat||overlay||modal||caughtQuiz||e.defaultPrevented)return;
      if(e.code==='KeyJ'){if(phaseUI)overlayOpen?.('journal');else journal();}
      if(e.code==='KeyQ'){if(phaseUI)overlayOpen?.('inventory');else utility();}
      if(e.code==='KeyM'&&phaseUI)overlayOpen?.('map');

    });
    function pickNodeNear(agent,min,max,anchor=walker.position,level=3.2,limit=18){
      const pool=routes.nearbyNodes(anchor,min,max,level);
      if(!pool.length)return null;
      const from=routes.nearestVisible(agent.position),choices=pool.slice(0,limit);
      if(!from)return null;
      const start=Math.floor(Math.random()*choices.length);
      for(let i=0;i<choices.length;i++){
        const {id}=choices[(start+i)%choices.length];
        if(id===from||routes.path(from,id).length)return id;
      }
      return null;
    }
    const beamDirection=new T.Vector3(),beamCos=Math.cos(beamHalfAngle);
    function sightSample(agent,p,tuning){
      const pos=agent.position,gap=distance(p,pos);
      if(hidden||Math.abs(pos.y-p.y)>=1.3){
        agent.sightSince=undefined;agent.sightLevel=0;agent.sightConfirmed=false;agent.sightAt=elapsed;
        return false;
      }
      // A direct flashlight hit bypasses the buildup, with a single occlusion check at 20 Hz.
      if(isFlashOn()&&gap<beamRange&&elapsed>=(agent.beamAt??0)){
        agent.beamAt=elapsed+.05;
        const from=camera.position,head={x:pos.x,y:pos.y+1.32,z:pos.z};
        const dx=head.x-from.x,dy=head.y-from.y,dz=head.z-from.z;
        const length=Math.hypot(dx,dy,dz);
        if(length<beamRange){
          camera.getWorldDirection(beamDirection);
          if(beamDirection.x*dx+beamDirection.y*dy+beamDirection.z*dz>=beamCos*length&&routes.lineClear(from,head)){
            agent.sightSince=elapsed-difficulty.notice;agent.sightConfirmed=true;agent.sightLevel=1;agent.sightAt=elapsed+.10;
            return true;
          }
        }
      }
      // Between LOS samples, follow the recorded lead instead of reading live coordinates.
      if(elapsed<(agent.sightAt??0))return false;
      return trackSight(agent,elapsed,gap,difficulty,()=>{
        const range=T.MathUtils.lerp(tuning.daySight,tuning.nightSight,getNight());
        const indoors=gap>10&&map.getShelterAt(p.x,p.y+1.38,p.z)>.52;
        if(gap>(indoors?Math.min(range,tuning.indoorSight*(1-getNight()*.22)):range)-(state.power?0:2))return false;
        const angle=Math.atan2(p.x-pos.x,p.z-pos.z),facing=Math.cos(angle-agent.angle);
        const main=gap<2.5||facing>.57;
        const peripheral=gap<11&&(playerSpeed>3||gap<5)&&facing>-.1;
        if((main||peripheral)&&routes.canSee(pos,p)){
          agent.observedAngle=angle;
          return main?'center':'peripheral';
        }
        return false;
      });
    }
    function faceStimulus(agent,visual,dt){
      const turn=(agent.observedAngle-agent.angle+Math.PI*3)%(Math.PI*2)-Math.PI;
      agent.angle+=T.MathUtils.clamp(turn,-dt*3.6,dt*3.6);
      previewActor(visual,agent,false,dt);
    }
    function areaReportTarget(agent){
      const report=agent.areaReport;
      if(!report)return null;
      const target=routes.point(report.id),pos=agent.position;
      if(elapsed>=report.until||(distance(pos,target)<1.1&&Math.abs(pos.y-target.y)<.65)){
        agent.areaReport=null;
        return null;
      }
      return report.id;
    }
    function updateAreaReports(p){
      if(elapsed<nextAreaReport||grace>0||hidden||elapsed<classUntil)return;
      // Alternate so two NPCs do not converge on An from the same report.
      const toNam=reportToNam,agent=toNam?nam:thao;
      nextAreaReport=elapsed+25;reportToNam=!reportToNam;
      if(toNam?namLead?.until>elapsed||stun>0:thaoLead?.until>elapsed||elapsed<thaoAttemptAt)return;
      if(Math.abs(p.y-agent.position.y)<1.3&&distance(p,agent.position)<13)return;
      const id=routes.sectorLead(agent,p);
      if(!id)return;
      agent.areaReport={id,until:elapsed+58};
      toast(toNam?'Nam nhận tin và sẽ kiểm tra khu gần An.':'Cô Thảo nhận tin và sẽ kiểm tra khu gần An.');
    }
    function updateNam(dt,p){
      const n=nam.position,gap=distance(p,n),sameFloor=Math.abs(p.y-n.y)<1.35;
      if(stun>0){ai='Đang trượt';stopVoice('nam');return false;}
      const sees=sightSample(nam,p,npcTuning.nam);
      const wasChasing=Boolean(namLead&&namLead.visibleAt!==undefined&&elapsed-namLead.visibleAt<.55);
      if(sees){
        lastSeen={...p};
        remember=difficulty.search;
        if(!wasChasing)speak('nam','detect',{valid:()=>nam.sightConfirmed&&!hidden});
        else if(elapsed-(namLead.started??elapsed)>3&&elapsed>=(nam.chaseVoiceAt??0)){
          nam.chaseVoiceAt=elapsed+14;
          speak('nam','chase',{valid:()=>nam.sightConfirmed&&!hidden});
        }
        // Reuse the route prediction between decisions, not between lost-sight updates.
        if(!wasChasing||elapsed-lastInterception>=.30){
          const started=wasChasing?namLead.started:elapsed;
          namLead={...routes.intercept(nam,p,caughtQuiz?{x:0,z:0}:playerVelocity),until:elapsed+difficulty.search,started,course:{...playerVelocity}};
          lastInterception=elapsed;
        }
        namLead.visibleAt=elapsed;
      }else if(wasChasing&&elapsed-namLead.visibleAt>.28){
        stopVoice('nam');
      }
      if(lockerWitness&&elapsed>=lockerWitness.until)lockerWitness=null;
      const inspecting=hidden&&lockerWitness;
      if(inspecting){
        const atDoor=Math.abs(n.y-inspecting.y)<.65&&distance(n,inspecting)<1.05
          &&routes.canSee(n,inspecting)&&routes.bodyClear(n,inspecting);
        inspecting.inspectAt=atDoor?inspecting.inspectAt??elapsed:null;
        if(inspecting.inspectAt!==null&&elapsed-inspecting.inspectAt>=.48&&!caughtQuiz&&grace<=0){
          caughtByNam();return true;
        }
      }
      if(!hidden&&!caughtQuiz&&(sees||gap<.85)&&sameFloor&&grace<=0&&gap<1.45
          &&Math.abs(p.y-n.y)<.8&&routes.canSee(n,p)&&routes.bodyClear(n,p)){
        caughtByNam();return true;
      }
      if(!sees&&nam.sightLevel>0&&!namLead&&!inspecting){
        ai='Đang quan sát';
        faceStimulus(nam,namVisual,dt);
        return false;
      }
      if(namLead&&namLead.until<=elapsed)namLead=null;
      const chasing=Boolean(sees||namLead?.visibleAt!==undefined&&elapsed-namLead.visibleAt<2.2);
      const investigating=Boolean(namLead?.noise);
      const searching=Boolean(namLead&&!investigating&&!chasing);
      const reported=areaReportTarget(nam);
      let goal;
      if(inspecting)goal=lockerWitness;
      else if(namLead&&namLead.until>elapsed)goal=sees&&gap<3.2?p:namLead;
      else if(remember>0&&lastSeen)goal=lastSeen;
      else if(reported)goal=reported;
      else{
        if(!namPatrolTarget||elapsed>=namPatrolAt||Math.hypot(n.y-routes.nodes.get(namPatrolTarget).y,distance(n,routes.nodes.get(namPatrolTarget)))<1.35){
          namPatrolTarget=track[patrol++%track.length];
          namPatrolAt=elapsed+55;
        }
        goal=namPatrolTarget;
        if(elapsed>=(nam.patrolVoiceAt??0)&&gap<15&&!hidden){
          nam.patrolVoiceAt=elapsed+25;
          speak('nam','patrol',{valid:()=>!hidden&&!namLead&&!nam.areaReport});
        }
      }
      const moved=goal===reported
        ? routes.move(nam,reported,3.25,dt)
        : routes.chase(nam,goal,chasing?npcTuning.nam.chase:npcTuning.nam.walk,dt,{stop:sees?1.0:.45});
      const freshSight=namLead?.visibleAt!==undefined&&elapsed-namLead.visibleAt<.25;
      if(!sees&&!freshSight&&namLead&&distance(n,namLead)<1.3&&Math.abs(n.y-namLead.y)<.7){
        const from=routes.nearestVisible(n),previous=namLead;
        const candidates=routes.nearbyNodes(previous,2.1,8,.65).slice(0,10);
        if(previous.course){
          const {x,z}=previous.course,speed=Math.hypot(x,z)||1;
          const score=({id,d})=>{
            const point=routes.nodes.get(id);
            return d-.75*((point.x-previous.x)*x+(point.z-previous.z)*z)/speed;
          };
          candidates.sort((a,b)=>score(a)-score(b));
        }
        const search=candidates.find(({id})=>!previous.visited?.includes(id)&&routes.path(from,id).length);
        if(search&&(previous.visited?.length??0)<(previous.noise?1:2)){
          namLead={...routes.point(search.id),until:Math.min(previous.until,elapsed+5),visited:[...(previous.visited??[]),search.id],noise:previous.noise,course:previous.course};
        }else{namLead=null;lastSeen=null;remember=0;}
      }
      ai=inspecting?'Kiểm tra tủ':chasing?'Truy đuổi':investigating?'Điều tra tiếng động':searching?'Tìm kiếm':reported?'Kiểm tra khu vực':'Tuần tra';
      previewActor(namVisual,nam,moved,dt,chasing);
      return false;
    }
    function updateDang(dt,p){
      if(distraction>0){
        if(elapsed>=dangNoiseAt){queueNoise(dang.position,1.15);dangNoiseAt=elapsed+2.2;}
        const follow=routes.move(dang,'yard.entry',4.8,dt);
        previewActor(dangVisual,dang,follow,dt,true);return;
      }
      if(state.phase===5){
        if(dangWait>0){dangWait=Math.max(0,dangWait-dt);previewActor(dangVisual,dang,false,dt);return;}
        if(!dangGoal||elapsed>=dangGoalAt||distance(dang.position,routes.point(dangGoal))<1.15){
          dangGoal=pickNodeNear(dang,1,7,routes.point('building.storage.room.1.aisle'))??'building.storage.room.1.aisle';
          dangGoalAt=elapsed+9;
        }
        const follow=routes.move(dang,dangGoal,2.35,dt);
        if(distance(dang.position,routes.point(dangGoal))<1.1){dangGoal=null;dangWait=1.2+Math.random()*2.2;}
        previewActor(dangVisual,dang,follow,dt,false);return;
      }
      if(dangGuide?.phase!==state.phase)dangGuide=null;
      if(dangFollow){
        const sameLevel=Math.abs(dang.position.y-p.y)<1.25;
        const separation=Math.hypot(p.x-dang.position.x,p.y-dang.position.y,p.z-dang.position.z);
        if(separation<8&&!hidden&&elapsed>=dangWarnAt){
          dangWarnAt=elapsed+1;
          for(const [actor,name] of [[nam,'Nam'],[thao,'cô Thảo']]){
            if(distance(actor.position,dang.position)<12&&Math.abs(actor.position.y-dang.position.y)<1.2
              &&routes.canSee(dang.position,actor.position)){
              toast('Đăng: Cẩn thận, '+name+' ở gần!');dangWarnAt=elapsed+14;break;
            }
          }
        }
        let moving=false;
        if(dangGuide){
          const point=routes.point(dangGuide.target);
          const arrival=Math.hypot(point.x-dang.position.x,point.y-dang.position.y,point.z-dang.position.z);
          if(arrival<.85){
            dangGuide=null;toast('Đăng: Đến rồi. An kiểm tra mục tiêu nhé.');
          }else{
            if(separation>8.5&&!dangGuide.waiting){dangGuide.waiting=true;toast('Đăng đang chờ An.');}
            else if(separation<4.5)dangGuide.waiting=false;
            if(!dangGuide.waiting){
              moving=routes.move(dang,dangGuide.target,3.2,dt);
              if(dang.failed&&elapsed>=dangRetryAt){
                dangRetryAt=elapsed+3;
                const from=routes.nearestVisible(dang.position);
                if(from!==dangGuide.target&&!routes.path(from,dangGuide.target).length){
                  dangGuide=null;toast('Đăng không thể đi tiếp từ đây.');
                }
              }
            }
          }
        }else if(!hidden&&(separation>2.5||!sameLevel)){
          moving=routes.chase(dang,p,4.7,dt,{stop:2.1});
        }
        previewActor(dangVisual,dang,moving,dt,false);return;
      }
      if(dangWait>0){dangWait=Math.max(0,dangWait-dt);previewActor(dangVisual,dang,false,dt);return;}
      if(!dangGoal||elapsed>=dangGoalAt||distance(dang.position,routes.point(dangGoal))<1.15){
        const anchor=state.phase<2?routes.point(cast.dang):p;
        dangGoal=pickNodeNear(dang,state.phase<2?1.5:4,state.phase<2?9:16,anchor);
        dangGoalAt=elapsed+12;
      }
      if(!dangGoal){previewActor(dangVisual,dang,false,dt);return;}
      const follow=routes.move(dang,dangGoal,2.35,dt);
      if(distance(dang.position,routes.point(dangGoal))<1.1){dangGoal=null;dangWait=1.8+Math.random()*3.2;}
      previewActor(dangVisual,dang,follow,dt,false);
    }
    function updateThao(dt,p){
      if(elapsed<classUntil)return false;
      const sees=elapsed>=thaoAttemptAt&&sightSample(thao,p,npcTuning.thao);
      if(elapsed>=thaoAttemptAt&&sees){
        if(!thaoLead||elapsed-thaoLead.visibleAt>.9)
          speak('thao','detect',{valid:()=>thao.sightConfirmed&&!hidden&&!caughtQuiz});
        thaoHuntUntil=elapsed+5.5;
        const point=elapsed<(thao.repathAt??0)&&thaoLead?thaoLead.point:routes.intercept(thao,p,playerVelocity);
        if(!thaoLead||elapsed>=(thao.repathAt??0))thao.repathAt=elapsed+.30;
        thaoLead={point:{...point},until:thaoHuntUntil,visibleAt:elapsed};
      }
      const hunting=!hidden&&elapsed>=thaoAttemptAt&&thaoLead?.until>elapsed;
      if(hunting){
        const target=sees&&distance(thao.position,p)<3.2?p:thaoLead.point;
        const moved=routes.chase(thao,target,npcTuning.thao.chase,dt,{stop:sees?1.35:.6});
        if(sees&&!hidden&&Math.abs(p.y-thao.position.y)<.8&&distance(p,thao.position)<1.85&&grace<=0
          &&routes.canSee(thao.position,p)&&routes.bodyClear(thao.position,p)){
          caughtByThao();return true;
        }
        if(!sees&&elapsed-thaoLead.visibleAt>.3&&distance(thao.position,target)<.85&&Math.abs(thao.position.y-target.y)<.65)
          thaoLead=null;
        previewActor(thaoVisual,thao,moved,dt,true);
        return false;
      }
      if(!sees&&elapsed>=thaoAttemptAt&&thao.sightLevel>0&&!thaoLead){
        faceStimulus(thao,thaoVisual,dt);
        return false;
      }
      const report=areaReportTarget(thao);
      if(report&&elapsed>=thaoAttemptAt){
        const moved=routes.move(thao,report,3.1,dt);
        previewActor(thaoVisual,thao,moved,dt,false);
        return false;
      }
      if(!thaoPatrolTarget||elapsed>=thaoPatrolAt||Math.hypot(thao.position.y-routes.nodes.get(thaoPatrolTarget).y,distance(thao.position,routes.nodes.get(thaoPatrolTarget)))<1.35){
        thaoPatrolTarget=teacherRoute[thaoPatrol++%teacherRoute.length];
        thaoPatrolAt=elapsed+55;
      }
      const moved=routes.move(thao,thaoPatrolTarget,npcTuning.thao.walk,dt);
      previewActor(thaoVisual,thao,moved,dt,false);
      return false;
    }
    function update(time){
      const dt=last===null?0:Math.min(.12,Math.max(0,time-last));last=time;
      frameLight.visible=active&&walker.active&&!hidden&&isFlashOn();
      if(phaseUI&&caughtQuiz&&quizAnswered===literatureLength&&!overlay&&active){
        quizTime=Math.max(0,quizTime-dt);
        elapsed+=dt;
        stun=Math.max(0,stun-dt);
        updateNam(dt,walker.position);
        checkpoint+=dt;
        if(checkpoint>9){checkpoint=0;save();}
        const clock='Còn '+Math.ceil(quizTime)+' giây';
        if(el('game-title').dataset.detail!==clock)el('game-title').dataset.detail=clock;
        if(quizTime===0){
          caughtQuiz=false;classUntil=0;grace=Math.max(grace,12);thaoHunt=65;thaoHuntUntil=0;releaseThao();close();save();
        }
        return;
      }
      if(!active||!walker.active||overlay||modal||state.ending)return;
      elapsed+=dt;grace=Math.max(0,grace-dt);distraction=Math.max(0,distraction-dt);remember=Math.max(0,remember-dt);
      if(classUntil>0&&elapsed>=classUntil){
        classUntil=0;grace=Math.max(grace,12);thaoHuntUntil=0;releaseThao();
      }
      if(elapsed>=noiseUntil)noiseTarget=null;
      noticeTime=Math.max(0,noticeTime-dt);
      const p=walker.position;
      if(!playerPrev||hidden){playerPrev={x:p.x,y:p.y,z:p.z};playerVelocity.x=playerVelocity.z=0;}
      if(!hidden&&dt>0){
        const dx=p.x-playerPrev.x,dz=p.z-playerPrev.z;
        if(Math.hypot(dx,dz)>dt*8+.03||Math.abs(p.y-playerPrev.y)>.65)playerVelocity.x=playerVelocity.z=0;
        else{
          const blend=1-Math.exp(-dt*11);
          playerVelocity.x+=(dx/dt-playerVelocity.x)*blend;
          playerVelocity.z+=(dz/dt-playerVelocity.z)*blend;
        }
        playerSpeed=Math.hypot(playerVelocity.x,playerVelocity.z);
        playerPrev={x:p.x,y:p.y,z:p.z};
        if(playerSpeed>1.6&&elapsed>=playerNoiseAt){
          const running=walker.sprinting||playerSpeed>5;
          playerNoiseAt=elapsed+(running?.56:1.15);
          const range=running?17.5:6.5;
          if(namHears(p,range))investigateNoise(p,5);
        }
      }
      if(state.phase>=2&&state.phase<5&&state.power&&elapsed>58){
        power(false);setTime(21);toast('Mất điện. Bật đèn pin.');save();
      }
      if(!hidden&&isFlashOn()){
        state.battery=Math.max(0,state.battery-dt*.52);
        if(state.battery===0){setFlash(false);toast('Đèn pin đã hết pin.');save();}
      }
      const n=nam.position;
      stun=Math.max(0,stun-dt);
      for(let i=traps.length-1;i>=0;i--){
        const trap=traps[i];trap.time-=dt;
        if(trap.armed&&trap.time<=8){
          trap.armed=false;queueNoise(trap.position,1.5);sound(345,.42);
        }
        const stepped=['banana','cleaner'].includes(trap.id)&&Math.abs(n.y-trap.position.y)<.6&&distance(n,trap.position)<.8;
        if(stepped){stun=Math.max(stun,trap.id==='banana'?4.1:2.8);sound(118,.22);}
        if(stepped||trap.time<=0){trap.mesh.removeFromParent();traps.splice(i,1);}
      }
      updateAreaReports(p);
      if(updateNam(dt,p)){updateHud();return;}
      updateDang(dt,p);
      const meet=stations.get('meet');
      if(meet)meet.position={x:dang.position.x,y:dang.position.y,z:dang.position.z};
      if(updateThao(dt,p)){updateHud();return;}
      const refreshNearby=elapsed>=nextSense;
      if(refreshNearby){
        nextSense=elapsed+.24;
        near=currentStation();
        if(hidden){
          if(el('game-status').textContent!=='E · Ra khỏi tủ')el('game-status').textContent='E · Ra khỏi tủ';
        }else if(noticeTime===0){
          const prompt=near?'E · '+near.label:phaseUI?'':'E · Tương tác hoặc mở cửa';
          if(el('game-status').textContent!==prompt)el('game-status').textContent=prompt;
        }
      }
      if(state.uplink>0&&!state.solved.uplink){
        if(distance(p,stations.get('uplink').position)>4||Math.abs(p.y-stations.get('uplink').position.y)>.6){state.uplink=0;toast('Đã rời máy chủ. Đồng bộ dừng.');}
        else if((state.uplink+=dt)>=15){state.solved.uplink=true;save();toast('Đã đồng bộ dữ liệu tầng 3.');}
      }
      checkpoint+=dt;if(checkpoint>9){checkpoint=0;save();}
      if(!refreshNearby)return;
      for(const [id,mesh] of props){
        const placed=placements.get(id),pos=placed??stations.get(id).position;
        mesh.visible=unlockedStation(id)&&distance(p,pos)<itemDrawRange;
      }
      for(const {mesh} of tables.values())mesh.visible=distance(p,mesh.position)<24;
      updateHud();
    }
    start.classList.add('ready');
    el('game-loading').hidden=true;
    return {update,interact,begin,changeForm,setDetail(detail){itemDrawRange=detail==='low'?16:23;},canFlash:()=>!active||state.battery>0,
      get active(){return active;},get namPose(){return {...nam.position,yaw:nam.angle};},get state(){return state;},get stations(){return stations;},get placements(){return placements;},get actorPositions(){return {thao:{...thao.position,yaw:thao.angle},dang:{...dang.position},nam:{...nam.position}};},get routes(){return routes;},
      get awareness(){
        if(!active||overlay||modal||hidden||grace>0)return 0;
        return Math.max(stun>0?0:nam.sightLevel??0,elapsed>=thaoAttemptAt?thao.sightLevel??0:0);
      },
      get pursuitMarker(){
        const player=walker.position,n=nam.position;
        return active&&!hidden&&!stun&&!modal&&!overlay&&namLead?.visibleAt!==undefined
          &&namLead.until>elapsed&&Math.abs(n.y-player.y)<1.35&&distance(n,player)<48?n:null;
      },
      get debug(){return {noiseTarget:noiseTarget?{...noiseTarget}:null,alarmArmed:traps.some(trap=>trap.armed),grace,caughtQuiz,classUntil,thaoHuntUntil,thaoAttemptAt,elapsed,namLead:namLead?{...namLead}:null,quizTime,dangGuide:dangGuide?{...dangGuide}:null,
        areaReports:{nam:nam.areaReport?.id??null,thao:thao.areaReport?.id??null},
        catchNam:()=>caughtByNam(),catchThao:()=>caughtByThao()};},
      pause(){if(!modal){if(phaseUI)overlayOpen?.('pause');else journal();}},
      hasSave:()=>Boolean(loadStory()),
      connectUI(callback){overlayOpen=callback;},
      setOverlay(value){overlay=value;walker.clearInput();if(value&&document.pointerLockElement)document.exitPointerLock?.();},
      configure(settings){difficulty=difficultyProfiles[settings.difficulty]??difficultyProfiles.normal;configureAudio(settings);},
      get hiding(){return hidden;},
      get modal(){return modal;},
      get forms(){return namForms;},get form(){return formId;},
      get goal(){return stations.get(tasks[state.phase]?.[0]);},
      get sideGoal(){return phaseUI?stations.get(nightStations[nightProgress(state)]?.[0]):null;},
      get stationPrompt(){return near?.label??'';},
      get prompt(){
        if(hidden)return 'Ra khỏi tủ';
        if(modal||overlay||state.ending)return '';
        const target=near;
        if(target)return target.label;
        const door=walker.doorTarget();
        return door?(map.isDoorLocked(door.id)?'Cửa đang khóa':'Tương tác cửa'):'';
      },
      useItem(id){
        if(!state.bag[id])return false;
        if(id==='battery'||id==='batteryPack'){
          if(state.battery>=100){toast('Đèn pin đang đầy.');return false;}
          state.bag[id]--;state.battery=Math.min(100,state.battery+(id==='batteryPack'?100:60));
          save();toast('Đã nạp pin cho đèn.');return true;
        }
        if(id==='voltageMeter'){
          if(state.phase!==4){toast(state.power?'Đồng hồ: nguồn chính đang có điện.':'Đồng hồ: nguồn chính đang mất điện.');return true;}
          const total=gateVoltage(state.voltage);
          toast('Mạch cổng: '+total+' V / 100 V · '+(state.read.gateFuseInstalled?'đã lắp cầu chì.':'chưa lắp cầu chì.'));
          return true;
        }
        const tools={banana:['Banana_Peel',.075],cleaner:['Wet_Floor_Mesh',.032],speaker:['Portable_Bluetooth_Speaker',.16],alarmBeacon:['Electrical_Switch',.12]};
        if(!Object.hasOwn(tools,id))return false;
        return deploy(id,...tools[id]);
      }};
  }
}
