import {planDiversion} from './diversion.js';
import {createPuzzleEngine} from './investigation-puzzles.js';
import {attachInvestigationSites} from './investigation-sites.js';
import {armCooldown,attempt,canCarry,cooldown,createInvestigation,credit,products,productStatus,purchase,refreshMarket,stockInterval,usedSlots,VND} from './investigation-state.js';
import {PowerMode,exteriorGrid} from './power-manager.js';
import {batteryDrain,batterySwapTime,flashlightProfile} from './power-lighting.js';
import {alertTone,configureAudio,effect,pauseMusic,prepareDrillVoice,resetVoices,scheduleDrillVoice,setMusicScene,spatialPlacement,stopVoice,stopWorldLoops,tone as sound,vehicleSound,voice} from './audio.js';
import {createCharacterContactShadows,tuneCharacterMaterials} from './character-rendering.js';
import {hears} from './npc-vision.js';
import {createDetentionController,DETENTION_ACTIVE,QUIZ_ACTIVE} from './detention.js';
import {commands,makeDrill,restoreDrill} from './drill.js';
import {mountDrill} from '../ui/drill-panel.js';
import {teacherRules,teacherGrace,teacherEncounter,englishRewardChance,namReleaseGrace,releaseAreaGrace,protectedAfterRelease,detentionPlan} from './npc-policy.js';
import {trackSight} from './perception.js';
import {alertLabels,alertLevel,chapterFor,chapters,chooseEvent,countEvidence,decayAlert,difficultyProfiles,endingForEscape,endingLabels,mainEvidence,noteAlert,restoreDirector,secretEvidence,startEvent} from './story-director.js';
import {paintPuzzle} from '../ui/puzzle-display.js';
import {placeEvidence} from './game-stations.js';
import * as T from '../preview/vendor/three.module.js';
import {beamHalfAngle} from './lighting-cycle.js';
import {playerMovement} from './walk.js';
import {NPCStrategy} from './npc-strategy.js';
import {actor,prop,vehicle,namForms,CampusRoutes} from './game-actors.js';
import {createPuzzles,festivalNotes,fresh,gateVoltage,items,phases} from './game-puzzles.js';

import {loadStory,saveKey as KEY} from '../ui/settings.js';
import {afterCredits} from '../ui/legacy.js';
import {audioStation,createLegacyPuzzles,nightProgress,nightStations,observationDevice} from './legacy-puzzles.js';
import {newQuiz,quizLength as literatureLength,quizQuestion,restoreQuiz} from './teacher-quiz.js';

const FORM='ncx-v59-nam-look';
const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const store=(k,value)=>{try{localStorage.setItem(k,value);}catch{}};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const voiceRanges={nam:32,thao:28,huong:28,dang:33,thinh:23,guard:25,quang:27};
const dialogueNPCs=new Set(['meet','thinh','thao','huong','guard']);
const deployables={banana:['Banana_Peel',.075,75],cleaner:['Wet_Floor_Mesh',.032,75],
  speaker:['Portable_Bluetooth_Speaker',.16,23],alarmBeacon:['Electrical_Switch',.12,12]};
const trapLimit={banana:2,cleaner:2,speaker:1,alarmBeacon:2};
const speakerPulseTimes=[16,9,2];
export const patrols={
  nam:['yard.south','yard.approach','corr.L1.bay4','corr.L2.bay0','yard.front','building.canteen.room.1.outside','yard.entry',
    'yard.se','sports.entry','yard.sw','yard.approach','corr.L2.bay3',
    'building.technical.room.1.outside','building.library.room.1.outside','building.student-parking.door'],
  thao:['corr.L2.bay0','building.C.L3.south','building.library.room.1.outside','building.medical.room.1.outside',
    'gate.threshold','parking.door','building.admin.L1.approach','building.lab.L2.out0',
    'building.canteen.room.1.rear.outside','building.hall.room.1.rear.outside','sports.entry','pond.south','corr.L3.bay3'],
};
export const npcTuning={nam:{walk:2.8,chase:4.8,daySight:32,nightSight:24,indoorSight:32,fov:125,runHearing:22},
  thao:{walk:2.2,chase:4.1,daySight:34,nightSight:27,indoorSight:24,fov:120},
  huong:{walk:2.15,chase:3.7,daySight:28,nightSight:22,indoorSight:22,fov:115},
  quang:{walk:2.65,chase:3.85,daySight:31,nightSight:24,indoorSight:25,fov:124}};
const track=patrols.nam;
const cast={nam:'yard.entry',dang:'corr.L1.bay4',thinh:'sports.entry',thao:'corr.L2.bay0',huong:'corr.L1.bay2',guard:'building.guard.room.1.outside'};
const teacherRoutes=[
  ['corr.L2.bay0','corr.L2.bay4','stair.CT1.L2.finish','corr.L2.bay2','building.C.L2.bridge','building.C.L2.out1','building.C.L2.south','corr.L2.bay3'],
  ['sports.entry','yard.se','yard.south','yard.front','sports.aisle'],
  ['yard.se','yard.entry','path.19','gate.threshold','yard.sw','yard.approach','corr.L1.bay4','yard.south'],
  ['building.admin.L1.approach','building.admin.L2.out0','building.lab.L2.out0','building.canteen.room.1.rear.outside'],
  ['building.library.room.1.outside','corr.L1.bay0','corr.L1.bay4','stair.CT1.L2.finish'],
  ['building.lab.L2.out0','building.admin.L1.approach','building.canteen.room.1.rear.outside'],
];
const detentionRooms={
  A203:{door:'door.A203',spawn:'room.A203.aisle.entry'},
  'A2.bay2':{door:'door.A2.bay2',spawn:'room.A2.bay2.aisle'},
};
const quangCooldown=120,quangChance=.85;
const pursuitMemory=3.75;
const routeSupplies={
  'supply-class':{item:'battery',count:2},
  'supply-corridor':{item:'banana',count:2},
  'supply-office':{item:'speaker',count:1},
  'supply-archive':{item:'cleaner',count:2},
  'supply-technical':{item:'batteryPack',count:1},
  'supply-rally':{item:'water',count:2},
};
const caseLeads=[
  ['paper','Ghép thông báo đổi lịch tại dãy C','P11'],
  ['camera','Khôi phục truy cập camera ở khu quản trị','P18'],
  ['usb','Khôi phục bản USB ở khán đài','P16'],
];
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
 ['supply-class','Nhặt 2 pin ở lối vào 11A2','room.A203.aisle.entry','Battery_AA',.052],
 ['supply-corridor','Nhặt 2 vỏ chuối ở hành lang tầng 2','corr.L2.bay2','Banana_Peel',.085],
 ['supply-office','Nhặt loa trước phòng giáo viên','building.admin3.L2.out1','Portable_Bluetooth_Speaker',.18],
 ['supply-archive','Nhặt 2 chai lau sàn gần kho hồ sơ','building.admin3.L3.out0','Floor_Cleaner_Bottle',.24],
 ['supply-technical','Nhặt hộp pin ở lối vào trạm','building.technical.room.1.outside','Battery_Box',.13],
 ['supply-rally','Nhặt thùng nước ở sân','yard.south','Battery_Box',.12],
 ['case-review','Bàn đối chiếu hồ sơ','building.admin3.L2.out0'],
 ['case-rally','Điểm tập hợp trước khi ra cổng','yard.entry'],
 ['emergency-light','Nhận đèn pin tại lối vào trạm','building.technical.room.1.outside'],
 ['clue-library','Phiếu thủ thư','building.library.room.1.inside','Document_Sheet',.045],
 ['library','Tủ hồ sơ thư viện','building.library.room.1.aisle','Secret_Box',.24],
 ['gate-fuse','Lõi tiếp điện · Bàn gần cửa','building.technical.room.1.inside','Fuse',.11],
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
 ['huong','Hỏi cô Hương',cast.huong],
 ['guard','Nói chuyện với bác bảo vệ',cast.guard],
 ['generator','Bảng điều khiển máy phát','building.technical.room.1.service-turn'],
 ['canteen-battery','Quầy căn tin','building.canteen.room.2.aisle'],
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

export async function attachGame({map,scene,camera,walker,setLighting,setTime,setFlash,isFlashOn,getNight,phaseUI=false}){
  const el=id=>document.getElementById(id);
  const hud=el('game-hud'),dialog=el('game-dialog'),start=el('game-start');
  hud.hidden=false;
  const select=el('nam-form');
  for(const [value,label] of namForms){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}
  select.value=namForms.some(([id])=>id===read(FORM))?read(FORM):namForms[0][0];
  const routes=new CampusRoutes(map);
  const strategy=new NPCStrategy(routes);
  let interception=null,lastHeard=null,drillGesture="instruction";
  const aiDebug=new URLSearchParams(location.search).has("aiDebug");
  for(const id of [...track,...teacherRoutes.flat(),...Object.values(detentionRooms).map(room=>room.spawn)])routes.point(id);
  const startNode=routes.point('gate.threshold');
  const technicalEntrance=routes.point('building.technical.room.1.outside');
  const stations=new Map();
  for(const [id,label,node,model,height] of phaseUI?[...stationSpecs,...nightStations,audioStation]:stationSpecs){
    const safeNode=node;
    stations.set(id,{id,label,node:safeNode,position:routes.point(safeNode),model,height});
  }
  const generatorAnchor=map.getAnchor('building.technical.room.1.generator.control');
  if(generatorAnchor){
    const [x,y,z]=generatorAnchor.position;
    const control={x,y,z};
    if(routes.surface.step(control,x,z))stations.get('generator').position=control;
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
  const shadeCharacters=createCharacterContactShadows(renderGroup);
  let visualQuality=0,textureAnisotropy=2;
  let characterModels=[];
  const gateLeaves=map.getDoors().filter(door=>door.gate);
  const props=new Map();
  const {tables,placements}=placeEvidence(map,routes,stations);
  for(const {mesh} of tables.values())renderGroup.add(mesh);
  const investigationSites=attachInvestigationSites({map,routes,stations,placements,root:renderGroup});
  const nearbyCameraDirection=new T.Vector3();
  function addStationObject(station,visual){
    const {x,y,z}=placements.get(station.id);
    visual.name='item.'+station.id;
    map.decoratePowerMaterials(visual,station.model==='CCTV_Monitor');
    visual.position.set(x,y+.0015,z);
    visual.rotation.y=.12;
    renderGroup.add(visual);props.set(station.id,visual);
  }
  const consumableStations=new Set([...Object.keys(routeSupplies),'phone','usb','gate-fuse','fuse','banana','cleaner','speaker','battery','batteryPack','alarmBeacon','voltageMeter','witness1','witness2','witness3','ledger','projectorCable','projectorFuse']);
  function stationTaken(id){
    if(id==='phone')return (state.bag.phone??0)>0;
    if(id==='usb')return (state.bag.usb??0)>0||(state.bag.decodedUsb??0)>0;
    if(id==='gate-fuse')return Boolean(state.read.gateFuseInstalled||state.bag.gateFuse);
    if(id==='fuse')return Boolean(state.read.tookFuse);
    return Boolean(state.read['pickup-'+id]);
  }
  function refreshStationItems(){
    for(const [id,visual] of props)if(consumableStations.has(id))visual.visible=!stationTaken(id);
  }
  let overlay=false,quizAnswered=0,quizWrong=0,quizDeck=[],quizAnswerReadyAt=0;
  let state={...fresh(),director:restoreDirector(null,'normal',0)},active=false,modal=false,livePuzzle=false,hidden=false,hideReturn=null,lockerReadyAt=0,grace=0,elapsed=0,last=null,checkpoint=0;
  let namVisual,formId,swap=0,notice='',noticeTime=0,near=null,nextSense=0;
  let diversion=null,distraction=0,patrol=0,lastSeen=null,noiseTarget=null,noiseUntil=0,remember=0,ai='Tuần tra';
  let caughtQuiz=false,frameLight=null,stun=0;
  let batterySwap=null,lowBatteryWarned=false;
  const confirmedDeviceZones={uplink:'building.lab','night-signal':exteriorGrid};
  const batteryItem=id=>id==='battery'||id==='batteryPack';
  const hasDevicePower=zone=>!(state.director?.active.cctv&&zone==='building.admin')&&(map.power.hasPower(zone)
    ||Array.isArray(state.read.backupCircuits)&&state.read.backupCircuits.includes(zone));
  const forward=new T.Vector3();
  const traps=[],deploying=new Map();
  let itemDrawRange=23,inventoryLimit=10;
  let selectedDifficulty='normal',difficulty=difficultyProfiles.normal,namSight=npcTuning.nam,lockerWitness=null,lastInterception=-Infinity;
  let namLead=null,thaoAttemptAt=0;
  let teacherSafeUntil=0,huongAttemptAt=0,englishIndex=0,englishScore=0,englishActive=false,englishDeck=[];
  let namProtectedUntil=0,releaseArea=null,detention=null;
  let endingActors=[],endingSceneTime=0,endingLoad=0,endingScene=null,endingLight=null;
  let huong,guard,thinh,quang,quangVisual,quangAttemptAt=0,stopDrillUI=null,drillGestureAt=0;
  const teacherDetention=createDetentionController({
    doorsFor(roomId){return map.getDoors().filter(door=>door.roomId===roomId&&!door.gate).map(door=>door.id);},
    lock:(id,locked)=>map.setDetentionDoorLocked(id,locked),
    onRelease(run){
      beginRelease();
      if(run.teacher==='huong')speak('huong','release',{local:true});
      sound(780,.18,.09);
      if(run.room){
        const exit=map.getDoor(detentionRooms[run.room]?.door);
        if(exit)effect('latch',positionSound({x:exit.position[0],y:exit.position[1],z:exit.position[2]},12));
        toast('Đã hết giờ. An có thể mở cửa để ra ngoài.');
      }
    },
  });
  const guardRoute=[cast.guard,'gate.threshold','yard.entry','yard.approach','corr.L1.bay0','building.technical.room.1.outside'];
  const cycleRoute=['sports.entry','sports.aisle'];
  let namPatrolTarget=null,namPatrolAt=0;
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
    dangFollow=true;state.read.dangFollow=true;distraction=0;
    save();close();toast('Đăng dẫn đường. Đi gần cậu ấy, cậu ấy sẽ chờ nếu An tụt lại.');
  }
  let playerPrev=null,playerSpeed=0,playerNoiseAt=0;
  const playerVelocity={x:0,z:0};
  let caughtShade=null,caughtTimer=0;
  let nam=routes.create(routes.point(cast.nam)),dang=routes.create(routes.point(cast.dang));
  let thao=routes.create(routes.point(teacherRoutes[0][0]));
  let overlayOpen=null;
  const documentIds=new Set(['clue-library','clue-gym','clue-admin','parking-note','witness1','witness2','witness3','ledger','projection-note']);
  const discovered=(id,title,text)=>{
    state.documents??={};state.documents[id]={title,text};save();
  };
  const initialForm=select.value;
  const investigation=createPuzzleEngine({getState:()=>state,panel,save,notify:toast,noise:()=>queueNoise(),
    sound,hasPower:hasDevicePower,difficulty:()=>difficulty.code,isOpen:()=>modal&&livePuzzle,locate:id=>investigationSites.registry.get(id),onComplete:(id,details)=>{
      if(id==='P43'&&!state.bag.toolkit)state.bag.toolkit=1;
      if(id==='P32'){
        const zones=['building.A','building.C','building.lab','exterior'];
        state.read.backupCircuits=details.input.map(i=>zones[i]);
      }
      if(id==='P45')state.read.exhibitionVerified=true;
      if(['P30','P44','P45'].includes(id))noteAlert(state,5);
    }});
  function oldChallenge(id,correct){
    const run=state.investigation.runs['legacy:'+id]??={failures:0,until:0};
    const result=attempt(run,correct,state.investigation.clock);
    if(result.noise)queueNoise();
    if(result.status==='wrong')save();
    return result;
  }
  const puzzle=createPuzzles({panel,state:proxyState(),save,grant,advance,gridReady,hasDevicePower,oldChallenge,onFuse:()=>investigation.bridge('fuse')});
  const legacyPuzzle=createLegacyPuzzles({panel,state:proxyState(),save,grant,noise:queueNoise,sound,discovered,hasDevicePower,oldChallenge});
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
    const [models,,hand,rides]=await Promise.all([
      Promise.all([
        actor(initialForm,1.82),actor('dang',1.68),actor('thinh',1.72),actor('thao',1.69),
        actor('huong-current',1.67),actor('guard-v59',1.73),actor('quang',1.76),
      ]),
      loadStationObjects(),
      prop('Flashlight',.14),
      Promise.all([vehicle('v2/electric.glb',1.04),vehicle('interiors/Bicycle.glb',1.02)]),
    ]);
    [namVisual]=models;formId=initialForm;
    characterModels=models;
    frameLight=hand;scene.add(camera);camera.add(frameLight);
    frameLight.position.set(.21,-.23,-.46);frameLight.rotation.set(Math.PI*.42,0,.1);
    frameLight.visible=false;
    const [,dangVisual,thinhVisual,thaoVisual,huongVisual,guardVisual]=models;
    quangVisual=models[6];
    for(const [i,model] of [dangVisual,thinhVisual].entries()){
      model.ride=rides[i];model.ride.visible=false;model.root.add(model.ride);
    }
    for(const {root} of models)map.decoratePowerMaterials(root);
    map.decoratePowerMaterials(frameLight);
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
    return wire(dangVisual,thinhVisual,thaoVisual,huongVisual,guardVisual);
  }catch(error){renderGroup.removeFromParent();throw error;}

  function previewActor(model,agent,moving,dt,sprint=false,motion){
    const p=agent.position;
    const riding=motion==='ride'&&Boolean(model.ride);
    if(model.ride){model.ride.visible=riding;model.pivot.parent.position.y=riding?.53:0;}
    const distanceSq=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2;
    const drawRange=itemDrawRange===16?52:85;
    model.root.visible=distanceSq<drawRange**2;
    const shadowed=distanceSq<(model.shadowed?29:25)**2;
    if(shadowed!==model.shadowed){model.shadowed=shadowed;model.setShadow(shadowed);}
    if(!model.root.visible){
      if(agent===dang)vehicleSound('dang');
      if(agent===thinh)vehicleSound('thinh');
      return;
    }
    model.root.position.set(p.x,p.y,p.z);
    const turn=Math.atan2(Math.sin(agent.angle-model.root.rotation.y),Math.cos(agent.angle-model.root.rotation.y));
    model.root.rotation.y+=turn*(dt>0?1-Math.exp(-dt*13):1);
    if(distanceSq>30**2){
      agent.animationDebt=(agent.animationDebt??0)+dt;
      if(agent.animationDebt<.075)return;
      dt=agent.animationDebt;
    }
    agent.animationDebt=0;
    const animation=riding?'ride':motion&&motion!=='ride'?motion:moving?(sprint?'run':'walk'):'idle';
    if(model.update(animation,dt,agent.speed))effect(sprint?'run':'step',positionSound(p,sprint?30:20));
    if(agent===dang||agent===thinh){
      const id=agent===dang?'dang':'thinh';
      if(elapsed>=(agent.vehicleAudioAt??0)||(!riding&&agent.wasRiding)){
        agent.vehicleAudioAt=elapsed+.14;
        vehicleSound(id,riding?positionSound(p,id==='dang'?22:15):null,agent.speed);
      }
      agent.wasRiding=riding;
    }
  }
  function positionSound(source,range,door){
    const p=walker.position,dx=source.x-p.x,dz=source.z-p.z;
    if(dx*dx+dz*dz>range*range)return {gain:0,pan:0};
    const eye={x:p.x,y:p.y+1.5,z:p.z},target={x:source.x,y:source.y+1.25,z:source.z};
    const obscured=door?!routes.lineClear(eye,target,door+'.leaf'):routes.vision.ray(target,eye)<.65;
    return spatialPlacement(p,walker.yaw,source,range,obscured);
  }
  function speak(character,trigger,{local=false,valid}={}){
    const getPosition=()=>({nam,thao,huong,dang,thinh,guard,quang})[character].position;
    const spatial=local?undefined:()=>positionSound(getPosition(),voiceRanges[character]);
    if(trigger==='detect'||trigger==='warn')alertTone(spatial?.());
    void voice(character,trigger,{spatial,valid:()=>active&&(trigger==='catch'||!state.ending)&&!overlay&&(!valid||valid())});
  }
  function toast(message){notice=message;noticeTime=3.5;el('game-status').textContent=message;}
  function panel(title,text,actions=[],message='',presentation={}){
    modal=true;livePuzzle=presentation.live===true;
    if(!livePuzzle)stopWorldLoops();
    dialog.classList.toggle('ncx-live-puzzle',livePuzzle);
    walker.clearInput();
    if(document.pointerLockElement)document.exitPointerLock?.();
    dialog.dataset.kind=presentation.kind??'standard';
    dialog.toggleAttribute('data-investigation',Boolean(presentation.investigation));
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
    for(const [index,[label,fn,pressed,disabled]] of actions.entries()){
      const btn=document.createElement('button');btn.type='button';btn.textContent=label;
      const answerDelay=presentation.quiz?quizAnswerReadyAt-performance.now():0;
      btn.disabled=disabled===true||answerDelay>0;
      if(answerDelay>0)setTimeout(()=>{
        if(!body.contains(btn))return;
        btn.disabled=disabled===true;
        if(phaseUI&&!btn.disabled&&!dialog.contains(document.activeElement))btn.focus({preventScroll:true});
      },Math.ceil(answerDelay));
      if(presentation.investigation&&label==='Xác nhận')btn.dataset.primary='';
      btn.onclick=fn?()=>{
        if(btn.disabled||dialog.hidden||!body.contains(btn))return;
        if(presentation.quiz){
          const now=performance.now();
          if(now<quizAnswerReadyAt)return;
          quizAnswerReadyAt=now+250;
        }
        fn();
      }:null;
      if(phaseUI&&presentation.kind==='literature'){
        btn.dataset.answer=String.fromCharCode(65+index);
        btn.setAttribute('aria-label',label);
      }
      if(phaseUI&&presentation.kind==='keypad'&&/^\d$/.test(label))btn.dataset.key=label;
      if(pressed!==undefined)btn.setAttribute('aria-pressed',String(pressed));body.append(btn);
    }
    el('game-close').hidden=caughtQuiz||englishActive||Boolean(state.drill)||Boolean(state.ending);
    dialog.hidden=false;
    if(phaseUI&&!dialog.contains(document.activeElement)){
      const target=[...body.children].find(b=>b.textContent===focused)??body.querySelector('button')??dialog.querySelector('#game-close:not([hidden])');
      target?.focus({preventScroll:true});
    }
  }
  function close(force=false){
    if(force!==true&&(caughtQuiz||englishActive||state.drill||state.ending))return;
    modal=false;livePuzzle=false;dialog.hidden=true;delete dialog.dataset.feedback;walker.clearInput();
    if(phaseUI)document.querySelector('#viewport canvas')?.focus({preventScroll:true});
  }
  function grant(key,n=1){
    if(canCarry(state.bag,key,n,inventoryLimit))state.bag[key]=(state.bag[key]||0)+n;
    else{
      const shelf=state.investigation.overflow;
      shelf[key]=(shelf[key]??0)+n;
      toast('Ngăn thường đã đầy. Nhận phần thưởng ở quầy căn tin.');
    }
    sound(480);save();
  }
  function save(){
    if(!active)return;
    state.hidden=hidden;
    state.npcs=Object.fromEntries(Object.entries({nam,dang,thao,huong,guard,thinh,quang}).map(([id,agent])=>
      [id,{...agent.position,angle:agent.angle}]));
    state.read.dangTransit=Boolean(dang.detainedRoute);
    state.resources=walker.staminaSnapshot();
    if(state.director.ending!=='bad'){
      const position=hidden&&hideReturn?hideReturn.position:walker.position;
      if(Math.abs(position.y-nam.position.y)>2||distance(position,nam.position)>=14){
        const node=routes.nearestVisible(position);
        if(node&&distance(position,routes.point(node))<5)state.checkpoint=node;
      }
    }
    state.investigation.stunned=stun;
    state.investigation.traps=traps.map(({id,position,time,armed})=>({id,position,time,armed}));
    state.power=map.power.online;
    state.grid=map.power.snapshot();
    state.timeOfDay=map.getTime();
    state.flashOn=isFlashOn();
    state.batterySwap=batterySwap?{...batterySwap}:null;
    state.diversion=distraction>0&&diversion?{...diversion,remaining:distraction,noiseDelay:Math.max(0,dangNoiseAt-elapsed),rolled:!!dang.captureRolled}:null;
    state.teacherTimers={thao:Math.max(0,thaoAttemptAt-elapsed),huong:Math.max(0,huongAttemptAt-elapsed),
      teachers:Math.max(0,teacherSafeUntil-elapsed),nam:Math.max(0,namProtectedUntil-elapsed),
      quang:Math.max(0,quangAttemptAt-elapsed)};
    state.releaseArea=releaseArea&&elapsed<releaseArea.until
      ?{...releaseArea,until:releaseArea.until-elapsed}:null;
    state.rolledTeachers={thao:!!thao.encounterRolled,huong:!!huong.encounterRolled};
    state.quangEncounter={rolled:quang.encounterRolled===true,age:Math.max(0,Math.min(2,elapsed-(quang.lastContact??-Infinity)))};
    state.teacherDetention=teacherDetention.snapshot();
    if(teacherDetention.holding||state.teacherDetention?.room&&inReleaseProtection()&&validDetentionPose(walker.position,state.teacherDetention.room))
      state.teacherDetention.pose={...walker.position,angle:walker.yaw};
    state.english=englishActive?{index:englishIndex,score:englishScore,ids:englishDeck}:null;
    state.literature=caughtQuiz?{held:true,ids:quizDeck,answered:quizAnswered,wrong:quizWrong}:null;
    store(KEY,JSON.stringify(state));updateHud();
  }
  function gridReady(){
    state.read.gridCalibrated=true;state.read.gridWait=0;
    save();
  }
  function startGenerator(){
    if(state.read.generatorLeft>0){toast('Máy phát đang ổn định nguồn.');return;}
    if(!state.read.gridCalibrated||state.phase!==4){toast('Cần hiệu chỉnh bảng mô phỏng trước.');return;}
    if(!map.power.online)map.power.startRepair();
    state.read.generatorLeft=3;
    effect('power',positionSound(stations.get('generator').position,40));
    toast('Đang khởi động máy phát…');
    save();
  }
  function temporaryDoor(position){
    const excluded=new Set(Object.values(room));
    let tested=0;
    for(const door of map.getDoors()){
      if(door.gate||Object.hasOwn(detentionRooms,door.roomId)||excluded.has(door.id)||map.isDoorLocked(door.id)||!door.navFrom||!door.navTo)continue;
      const from=routes.nodes.get(door.navFrom);
      if(!from||distance(position,from)<10||distance(position,from)>48)continue;
      if(routes.agents.some(agent=>distance(agent.position,from)<3&&Math.abs(agent.position.y-from.y)<1.5))continue;
      if(routes.routeDistances(door.navFrom,door.id).has(door.navTo))return door.id;
      if(++tested>=6)break;
    }
    return null;
  }
  function tickDirector(dt,position){
    const director=state.director,clock=state.investigation.clock;
    decayAlert(state,dt);
    for(const [id,event] of Object.entries(director.active)){
      if(clock<event.until)continue;
      delete director.active[id];
      if(id==='doors')map.setDoorLocked(event.door,false);
      if(id==='local-outage'&&map.power.mode===PowerMode.PARTIAL_OUTAGE)map.power.setZone('building.admin',true);
      if(id==='blackout'&&!(state.read.generatorLeft>0))map.power.restore();
      if(id==='cctv')toast('Camera khu quản trị đã hoạt động trở lại.');
      save();
    }
    if(!phaseUI||chapterFor(state)<2||clock<director.nextEventAt)return;
    const eligible=['rain','patrol','inspection','stock'];
    if(state.phase!==4)eligible.push('doors');
    if(map.power.online&&!director.active.cctv&&!director.active.blackout)eligible.push('local-outage');
    if(map.power.hasPower('building.admin')&&!director.active['local-outage'])eligible.push('cctv');
    if(map.power.online&&state.read.generatorLeft<=0&&!director.active.cctv)eligible.push('blackout');
    if(isFlashOn()&&state.battery>0&&state.battery<7)eligible.push('battery');
    const event=chooseEvent(director,clock,state.investigation.seed,eligible);
    if(!event)return;
    const door=event==='doors'?temporaryDoor(position):null;
    if(event==='doors'&&!door)return;
    if(!startEvent(director,event,clock,door?{door}:{}))return;
    if(event==='doors')map.setDoorLocked(door,true);
    if(event==='local-outage'){
      map.power.setZone('building.admin',false);
      effect('power',positionSound(routes.point('building.admin.L1.approach'),25));
    }
    if(event==='blackout'){
      map.power.blackout();state.read.reserveUnlocked=true;effect('power');
    }
    if(event==='patrol')namPatrolTarget=null;
    if(event==='battery'){state.battery=0;state.read.reserveUnlocked=true;setFlash(false);}
    const messages={
      doors:'Một cửa phụ tạm khóa. Vẫn còn lối đi khác.',patrol:'Nam đổi tuyến tuần tra.',
      inspection:'Bác bảo vệ đang kiểm tra quanh trạm kỹ thuật.',stock:'Căn tin tạm hết đồ ăn nhẹ và loa.',
      rain:'Mưa bắt đầu rơi ngoài sân.','local-outage':'Khu quản trị tạm mất điện.',
      cctv:'Camera khu quản trị tạm ngừng.',blackout:'Nguồn chính tạm ngắt. Máy phát đang cấp lại điện.',battery:'Pin yếu đã cạn. Thay pin hoặc bật lại bằng đèn quay tay.',
    };
    toast(messages[event]);save();
  }
  function restorePower(){
    map.power.restore();
    delete state.director.active.blackout;
    delete state.director.active['local-outage'];
    state.read.generatorLeft=0;
    state.read.outageDelay=0;
    investigation.bridge('generator');
    dangGuide=null;dangFollow=false;delete state.read.dangFollow;distraction=0;
    advance(5);
    toast('Đã kiểm tra nguồn dự phòng. Đến tầng hai tòa quản trị để đối chiếu hồ sơ.');
  }
  function canUseReserve(){
    if(hidden||state.battery>0)return false;
    return !map.power.online||state.read.reserveUnlocked===true;
  }
  function hasFlashlight(){return state.read.flashlightFound||state.phase===4;}
  function startBatterySwap(id){
    if(!state.bag[id])return false;
    if(!hasFlashlight()){toast('Cần có đèn pin trước khi lắp pin.');return false;}
    if(batterySwap){toast('Đang thay pin.');return false;}
    if(hidden){toast('Ra khỏi tủ để thay pin.');return false;}
    if(state.battery>=100){toast('Đèn pin đang đầy.');return false;}
    batterySwap={id,left:batterySwapTime,relight:isFlashOn()};
    setFlash(false);
    walker.clearInput();
    toast('Đang thay pin · 2 giây');
    save();
    return true;
  }
  function tickBatterySwap(dt){
    if(!batterySwap)return;
    batterySwap.left=Math.max(0,batterySwap.left-dt);
    if(batterySwap.left>1e-6)return;
    const {id,relight}=batterySwap;
    batterySwap=null;
    if(state.bag[id]>0){
      state.bag[id]--;state.battery=100;lowBatteryWarned=false;
      if(relight)setFlash(true);
      toast('Đã thay pin.');
    }
    save();
  }
  function refreshGate(){
    for(const door of gateLeaves){
      const open=door.gate==='main'&&['good','neutral','secret'].includes(state.director.ending);
      map.setDoorLocked(door.id,!open);
      map.setDoorAngle(door.id,open?door.openYaw:door.closedYaw);
    }
  }
  function applyLocks(){
    map.setDoorLocked(room.archive,!state.bag.key);
    map.setDoorLocked(room.technical,!state.bag.card||state.phase<4);
    map.setDoorLocked(room.rescue,state.read.dangHeld?!state.bag.rescueKey&&!dang.detainedRoute:state.phase<5);
    refreshGate();
  }
  function advance(phase){
    const previous=chapterFor(state);
    state.phase=Math.max(state.phase,Math.min(phase,6));
    const chapter=chapterFor(state);
    namVisual.root.visible=true;
    if(chapter>previous)toast('Chương '+chapter+' · '+chapters[chapter-1]);
    if(chapter===4&&chapter>previous){
      const place=positionSound(routes.point('corr.L2.bay0'),35);
      sound(740,.54,.10,'environment',place);sound(1110,.41,.045,'environment',place);
    }
    applyLocks();save();
  }
  function pursuing(){return namLead?.visibleAt!==undefined&&elapsed-namLead.visibleAt<pursuitMemory;}
  function namHears(position,range,scaled=true){
    return hears(routes.vision,nam.position,position,range*(scaled?difficulty.hearing:1));
  }
  function investigateNoise(position,seconds,priority=1){
    if(detention||inReleaseProtection()||lockerWitness||namLead?.visibleAt!=null&&elapsed-namLead.visibleAt<1.25)return;
    if(namLead?.noise&&elapsed<(namLead.noiseUntil??0)&&priority<(namLead.priority??0))return;
    interception=null;
    lastHeard={position:{...position},at:elapsed};
    strategy.signal(position,elapsed,Math.min(priority,3),"HEARING");
    noteAlert(state,.9*priority);
    lastSeen={...position};remember=Math.max(remember,seconds);
    namLead={...position,until:elapsed+seconds,noise:true,priority,noiseUntil:elapsed+1.7};
  }
  function queueNoise(position=walker.position,strength=1){
    noiseTarget={...position};
    noiseUntil=elapsed+1.5;
    if(namHears(position,24*strength))investigateNoise(position,10,3*strength);
    sound(168,.22,.08,'sfx',positionSound(position,24));
  }
  function proxyState(){
    return new Proxy({}, {get:(_,key)=>state[key],set:(_,key,value)=>(state[key]=value,true)});
  }
  function objective(){
    const chapter=chapterFor(state);
    if(chapter===1)return stations.get('guard');
    if(chapter===2&&state.bag.phone&&!state.investigation.runs.P01?.done)return stations.get('P01')??stations.get('meet');
    if(chapter===6){
      if(state.read.caseLead==='usb'&&!state.bag.usb&&!state.bag.decodedUsb)return stations.get('usb');
      const lead=caseLeads.find(([key,,puzzle])=>key===state.read.caseLead&&!state.investigation.runs[puzzle]?.done);
      return stations.get(lead?.[2]??'case-review');
    }
    if(state.read.dangHeld&&state.read.companionDecision==='search'&&chapter>=7)return stations.get(state.bag.rescueKey?'rescue':'guard');
    if(chapter===7)return stations.get('case-rally');
    if(state.phase===4){
      const id=state.read.gridCalibrated?'generator':state.read.gateFuseInstalled||state.bag.gateFuse?'breaker':'gate-fuse';
      return stations.get(id);
    }
    return stations.get(tasks[state.phase]?.[0]);
  }
  function updateHud(){
    const line=el('game-objective');
    const goal=objective();
    const goalPosition=goal?positionFor(goal.id):null;
    const meters=active&&goalPosition?Math.round(distance(walker.position,goalPosition)):0;
    const label=state.ending?'Kết thúc · '+state.ending:chapterFor(state)+'/8 · '+(goal?.label??chapters[chapterFor(state)-1])+(active?' · '+meters+' m':'');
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
    const status='Pin '+Math.ceil(state.battery)+'% · '+(map.power.online?'Có điện':'Sự cố điện')+' · Nam: '+ai+(hidden?' · Đang ẩn':'')+(state.uplink>0&&!state.solved.uplink?' · Đồng bộ '+Math.ceil(15-state.uplink)+'s':'');
    if(el('game-state-line').textContent!==status)el('game-state-line').textContent=status;
  }
  function unlockedStation(id){
    const site=investigationSites.registry.get(id);
    if(site)return site.kind!=='cash'||!state.investigation.found[id];
    const taskIndex=tasks.findIndex(a=>a[0]===id);
    if(id==='case-review')return state.phase>=5;
    if(id==='case-rally')return state.phase===5&&state.read.reviewedCase===true;
    if(id==='emergency-light')return state.phase===4&&!state.read.flashlightFound;
    if(id==='rescue')return state.read.dangHeld===true&&(!dang.detainedRoute||distance(dang.position,routes.point(state.read.dangLast))<1.6);
    if(id==='phone'&&phaseUI&&!state.read.guardBriefing)return false;
    if(id==='meet'&&state.read.dangHeld)return false;
    if(taskIndex>=0){
      if(id==='meet')return [1,2,3,4,5,6].includes(state.phase);
      if(id==='escape')return state.phase>=5;
      return taskIndex===state.phase;
    }
    if(id.startsWith('night-'))return nightStations[nightProgress(state)]?.[0]===id;
    if(id==='calibration')return true;
    if(id==='thao')return true;
    if(id==='phone')return !state.bag.phone;
    if(id==='fuse')return !state.read.tookFuse;
    if(id==='gate-fuse')return state.phase===4&&!stationTaken(id);
    if(id==='generator')return state.phase===4&&Boolean(state.read.gridCalibrated);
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
      map.setLockerOccupied(true);
      setFlash(false);
      walker.teleport(spot.inside,spot.yaw+.17);
      camera.position.z+=.29;
      camera.position.y=spot.inside.y+1.26;
      lastSeen=null;remember=0;namLead=null;thao.pursuit=null;huong.pursuit=null;
    }else{
      hidden=false;
      map.setLockerOccupied(false);
      lockerWitness=null;
      walker.teleport(safeLockerExit(hideReturn?.position),hideReturn?.yaw??walker.yaw);
      hideReturn=null;
    }
    lockerReadyAt=elapsed+.42;
    near=null;nextSense=0;
    updateHud();
    save();
    return true;
  }
  function positionFor(id){
    if(id==='meet')return dang.position;
    if(id==='rescue'&&!dang.detainedRoute)return dang.position;
    if(id==='thao')return thao.position;
    if(id==='huong')return huong.position;
    if(id==='guard')return guard.position;
    if(id==='thinh')return thinh.position;
    return stations.get(id).position;
  }
  function currentStation(){
    const p=walker.position,cameraDir=camera.getWorldDirection(nearbyCameraDirection);
    let best=null,gap=Infinity;
    for(const s of stations.values()){
      const anchor=positionFor(s.id);
      if(Math.abs(p.y-anchor.y)>.47)continue;
      const placed=placements.get(s.id),q=placed??anchor;
      const dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz;
      const range=s.id==='locker'?1.72:s.kind?1.55:2.45;
      if(d2>range*range||!unlockedStation(s.id))continue;
      if(s.id==='locker'&&(!s.hide||p.x>s.hide.front.x+.015||!routes.bodyClear(p,s.hide.entry)))continue;
      const d=Math.sqrt(d2),forward=dx*cameraDir.x+dz*cameraDir.z;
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
  function showClassroom(roomId=teacherDetention.current?.room??'A203'){
    const classroom=routes.point(detentionRooms[roomId].spawn);
    walker.teleport(classroom);
    if(phaseUI){
      // A restored detention freezes the walker before it can publish the camera pose.
      camera.position.set(classroom.x,classroom.y+playerMovement.eyeHeight,classroom.z);
      camera.rotation.set(0,0,0,'YXZ');
      camera.updateMatrixWorld();
    }
  }
  function validDetentionPose(pose,roomId){
    if(!pose||![pose.x,pose.y,pose.z].every(Number.isFinite))return false;
    const bounds=map.getRoom(roomId)?.bounds;
    if(!bounds)return false;
    const [[x1,y1,z1],[x2,,z2]]=bounds;
    if(pose.x<=x1+.34||pose.x>=x2-.34||pose.z<=z1+.34||pose.z>=z2-.34||Math.abs(pose.y-y1)>=.45)return false;
    const probe={...pose};
    return routes.surface.step(probe,pose.x,pose.z)&&Math.abs(probe.y-pose.y)<.15;
  }
  function caughtByThao(){
    if(caughtQuiz||englishActive||state.drill)return;
    quizAnswered=0;quizWrong=0;quizAnswerReadyAt=0;quizDeck=newQuiz(state,'thao');
    caughtQuiz=true;teacherDetention.begin('thao');
    thaoAttemptAt=elapsed+teacherRules.thao.cooldown;
    thao.pursuit=null;
    speak('thao','catch',{local:true});
    save();
    caughtCutscene('Cô Thảo đã tóm được An','An bị giữ lại kiểm tra Ngữ văn.',()=>{
      showClassroom();thao.patrolGoal=null;renderLiterature();
    },thao.position);
  }
  function notifyNam(zoneNode,position=walker.position,{restore=false}={}){
    if(!restore||!state.teacherReport){
      state.teacherReport={x:position.x,y:position.y,z:position.z,
        expires:state.investigation.clock+(teacherDetention.current?.remaining??0)+38};
    }
    const outside=detentionRooms[zoneNode]?map.getDoor(detentionRooms[zoneNode].door)?.navFrom:zoneNode;
    if(outside&&routes.nodes.has(outside)){
      const plan=detentionPlan(routes,outside,nam.position);
      detention=plan.goal?{...plan,expires:elapsed+(teacherDetention.current?.remaining??0)+13}:null;
    }else detention=null;
    clearNamPursuit();
  }
  function clearNamPursuit(){
    namLead=null;lastSeen=null;remember=0;lockerWitness=null;
    nam.sightLevel=0;nam.sightConfirmed=false;nam.sightSince=undefined;
    stopVoice('nam');
  }
  function inReleaseProtection(){
    return protectedAfterRelease(elapsed,namProtectedUntil,releaseArea,walker.position);
  }
  function beginRelease(){
    teacherSafeUntil=Math.max(teacherSafeUntil,elapsed+teacherGrace);
    namProtectedUntil=elapsed+namReleaseGrace;
    releaseArea={...walker.position,until:elapsed+releaseAreaGrace};
    for(const teacher of [thao,huong,quang]){
      teacher.pursuit=null;
      teacher.sightLevel=0;
      teacher.sightConfirmed=false;
      teacher.sightSince=undefined;
    }
    clearNamPursuit();
  }
  function renderLiterature(message='Chọn một đáp án. Sai cộng thêm 5 giây.'){
    const [question,answers,correct]=quizQuestion(state,'thao',quizDeck[quizAnswered]);
    panel('Cô Thảo · Kiểm tra Ngữ văn',question,answers.map((label,i)=>[label,()=>{
      const right=i===correct;
      sound(right?690:224,.16,.11);
      speak('thao',right?'answerCorrect':'answerWrong',{local:true,valid:()=>caughtQuiz});
      if(!right)quizWrong++;
      quizAnswered++;
      if(quizAnswered===literatureLength){
        caughtQuiz=false;
        teacherDetention.complete(quizWrong);
        if(teacherDetention.holding)notifyNam(teacherDetention.current.room);
        close();
        investigation.bridge('literature');
        toast('Ngữ văn · Đúng '+(literatureLength-quizWrong)+'/5. Cô Thảo đã báo vị trí cho Nam.');
      }else renderLiterature(right?'Đúng rồi.':'Sai rồi · cộng 5 giây.');
      save();
    }]),message,{kind:'literature',quiz:true});
    el('game-title').dataset.detail='Câu '+(quizAnswered+1)+' / '+literatureLength;
  }

  function englishQuiz(message='Chọn một đáp án. Mỗi câu sai cộng 3 giây.'){
    englishActive=true;
    const [question,answers,correct]=quizQuestion(state,'huong',englishDeck[englishIndex]);
    panel('Cô Hương · Kiểm tra tiếng Anh',question,answers.map((label,i)=>[label,()=>{
      sound(i===correct?690:224,.16,.11);
      if(i===correct)englishScore++;
      if(++englishIndex<literatureLength){
        speak('huong',i===correct?'correct':'wrong',{local:true,valid:()=>englishActive});
        englishQuiz(i===correct?'Đúng rồi.':'Chưa đúng · cộng 3 giây.');save();return;
      }
      englishActive=false;
      const economy=state.investigation;
      let reward=null;
      if(!economy.huongPaid&&Math.random()<englishRewardChance[englishScore]){
        economy.huongPaid=true;
        reward=['cash','battery','speaker'][Math.floor(Math.random()*3)];
        if(reward==='cash')credit(economy,12000);
        else grant(reward);
      }
      investigation.bridge('english');
      teacherDetention.complete(literatureLength-englishScore,reward);
      if(reward)speak('huong','reward',{local:true});
      if(teacherDetention.holding)notifyNam(teacherDetention.current.room);
      close();
      toast('Tiếng Anh · Đúng '+englishScore+'/5. Cô Hương đã báo vị trí cho Nam.'+(reward?' Nhận '+(reward==='cash'?VND(12000):items[reward])+'.':''));

      save();
    }]),message,{kind:'literature',quiz:true});
    el('game-title').dataset.detail='Câu '+(englishIndex+1)+' / 5';
  }

  function caughtByQuang(){
    if(modal||overlay||hidden||pursuing()||teacherDetention.holding||state.drill)return;
    quangAttemptAt=elapsed+quangCooldown;
    quang.pursuit=null;
    speak('quang','catch',{local:true});
    state.drill={...makeDrill(),pose:{...walker.position,angle:walker.yaw}};
    sound(510,.18,.10,'sfx',positionSound(quang.position,18));
    drillGesture="instruction";drillGestureAt=performance.now()+1800;
    save();openDrill();
  }
  function finishDrill(){
    stopDrillUI=null;
    walker.clearDrillPose();
    state.drill=null;
    beginRelease();
    notifyNam(routes.nearestVisible(walker.position));
    close();
    sound(880,.23,.09);
    speak('quang','finish',{local:true});
    toast('Đã xong điều lệnh. Thầy Quang đã báo vị trí cho Nam.');
    save();
  }
  function openDrill(){
    prepareDrillVoice();
    const run=state.drill;
    if(run.index>=run.sequence.length){finishDrill();return;}
    if(run.sequence[run.index-1]==='sit')walker.playDrillPose({height:-.48,duration:200});
    modal=true;livePuzzle=false;dialog.hidden=true;walker.clearInput();
    const host=document.createElement('div');
    host.className='drill-strip';
    (document.querySelector('.ncx-hud-bottom')??document.body).prepend(host);
    document.body.classList.add('drilling');
    stopDrillUI=mountDrill({host,run,sound,timingBonus:difficulty.timingBonus,onChange:save,onDone:finishDrill,
      onPrompt:id=>speak('quang',id,{local:true,valid:()=>Boolean(state.drill)}),
      scheduleCounts:scheduleDrillVoice,
      onBeat:()=>walker.playDrillPose({bob:.014,duration:170}),
      onAction:(id,correct)=>{
        speak('quang',correct?'correct':'wrong',{local:true,valid:()=>Boolean(state.drill)});
        if(!correct){if(id==='march')walker.clearDrillPose();return;}
        const {turn}=commands[id];
        if(turn)walker.playDrillPose({turn,duration:id==='full'?600:420});
        else if(id==='sit'||id==='stand')walker.playDrillPose({height:id==='sit'?-.48:0});
        drillGesture=id;drillGestureAt=performance.now()+650;
      },
    });
  }

  function caughtCutscene(title,text,after,actor=nam.position){
    clearTimeout(caughtTimer);
    stopWorldLoops();caughtShade?.remove();
    const shade=document.createElement('div');
    shade.className='ncx-caught';
    shade.innerHTML=`<div><small>Bị phát hiện</small><strong>${title}</strong><p>${text}</p></div>`;
    document.body.append(shade);caughtShade=shade;modal=true;livePuzzle=false;dialog.hidden=true;walker.clearInput();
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
    if(state.ending||teacherDetention.holding||inReleaseProtection())return;
    const caughtAt={...nam.position};
    if(hidden)setHidden(false);
    speak('nam','catch',{local:true});
    walker.clearInput();
    finish('bad',false);
    caughtCutscene(endingLabels.bad,'An bị Nam bắt trước khi ra khỏi trường.',showEnding,caughtAt);
  }
  function retryCheckpoint(){
    const checkpointState={...state,ending:null,english:null,literature:null,hidden:false,
      director:{...state.director,ending:null},read:{...state.read,retries:(state.read.retries??0)+1}};
    begin(true,checkpointState);
    save();
  }
  function clearEndingScene(){
    ++endingLoad;
    if(endingScene){stopVoice('police');stopVoice('judge');setMusicScene('silence');}
    endingScene?.remove();endingScene=null;
    endingLight?.removeFromParent();endingLight=null;
    document.body.classList.remove('ncx-playing-ending');
    for(const model of endingActors)model.root.removeFromParent();
    endingActors=[];
  }
  async function stageEnding(){
    clearEndingScene();
    const ticket=endingLoad;
    modal=true;livePuzzle=false;dialog.hidden=true;
    stopWorldLoops();
    document.body.classList.add('ncx-playing-ending');
    const narration=document.createElement('div');
    narration.className='ncx-ending-scene';
    narration.innerHTML='<p role="status">Đang chuẩn bị cảnh kết…</p><button type="button">Xem kết quả</button>';
    const skip=narration.querySelector('button');
    skip.onclick=()=>{clearEndingScene();showEnding();};
    document.body.append(narration);endingScene=narration;
    setMusicScene('ending');
    skip.focus({preventScroll:true});
    try{
      const actors=await Promise.all([actor('police-v59',1.77),actor('judge-v59',1.72),actor('an',1.68)]);
      if(ticket!==endingLoad||!['good','secret'].includes(state.director.ending))return;
      if(state.read.dangRescued&&!state.read.dangHeld){
        try{actors.push(await actor('dang',1.68));}
        catch(error){console.warn('Không tải được Đăng trong phần kết',error);}
        if(ticket!==endingLoad||!state.ending)return;
      }
      endingActors=actors;
      const {x,y,z}=startNode;
      actors.forEach((model,index)=>{
        if(index===2)model.root.name='ending.an';
        if(index===3)model.root.name='ending.dang';
        model.root.position.set(x+[-.95,1.3,-2.05,-2.75][index],y,z-(index===1?1.15:2.25));
        model.root.rotation.y=Math.PI;
        map.decoratePowerMaterials(model.root);
        renderGroup.add(model.root);
      });
      endingLight=new T.DirectionalLight(0xffeac7,1.25);
      endingLight.position.set(x-2,y+5,z-7);
      endingLight.target.position.set(2,-4,5);
      endingLight.add(endingLight.target);
      renderGroup.add(endingLight);
      endingSceneTime=0;
    }catch(error){
      console.warn('Không tải được diễn viên ending',error);
      if(ticket===endingLoad){clearEndingScene();showEnding();}
    }
  }
  function finish(id,show=true){
    state.director.ending=id;state.ending=endingLabels[id];
    walker.clearInput();setFlash(false);refreshGate();save();
    if(['good','secret'].includes(id))void stageEnding();
    else{setMusicScene('ending');if(show)showEnding();}
  }
  function showEnding(){
    const id=state.director.ending;
    const endingCopy={
      good:'An rời trường với hồ sơ triển lãm đã xác minh. Cảnh sát tiếp nhận bản sao và hồ sơ được trình tại phiên xét xử.',
      neutral:'An rời trường an toàn. Hồ sơ vẫn thiếu dữ liệu để xác minh toàn bộ sự việc.',
      bad:'Nam bắt được An trước khi thoát. Có thể quay lại từ vị trí đã lưu an toàn.',
      secret:'An bàn giao hồ sơ đã đối chiếu về Nhóm Bản Sao cho cơ quan chức năng. Nhóm và vụ việc trong game đều là hư cấu.',
    };
    const companion=state.read.dangHeld?'Đăng vẫn bị giữ trong kho.':state.read.dangRescued?'Đã giải cứu Đăng.':'Đăng tự rời khu vực.';
    const summary='Chứng cứ chính '+countEvidence(state,mainEvidence)+'/14 · Bí mật '+countEvidence(state,secretEvidence)+'/8'
      +' · Bị phát hiện '+state.director.detections+' lần · '+Math.floor(state.investigation.clock/60)+' phút chơi'
      +' · Chơi lại checkpoint '+(state.read.retries??0)+' lần';
    const actions=[['Xem hồ sơ',()=>phaseUI?overlayOpen?.('journal'):journal()],['Chơi mới',()=>phaseUI?overlayOpen?.('restart'):begin(false)]];
    if(id==='bad')actions.unshift(['Chơi lại từ checkpoint',retryCheckpoint]);
    if(['good','secret'].includes(id))actions.push(['Xem lại cảnh kết',()=>void stageEnding()]);
    if(phaseUI&&['good','secret'].includes(id))actions.push(['After Credits',()=>{
      state.read.afterCreditsSeen=true;save();
      panel('After Credits',afterCredits.join('\n\n'),[['Trở lại kết quả',showEnding],['Về menu chính',()=>overlayOpen?.('menu')]],'',{kind:'document'});
    }]);
    if(phaseUI)actions.push(['Về menu chính',()=>overlayOpen?.('menu')]);
    panel(state.ending,[endingCopy[id]??'Lượt chơi đã hoàn thành.',companion,summary].join('\n\n'),actions);
  }
  function ending(){
    if(state.phase<6){toast('Hãy đến điểm tập hợp trước khi ra cổng.');return;}
    if(!map.power.hasPower(exteriorGrid)){toast('Cần chờ nguồn điện cổng.');return;}
    if(!state.investigation.runs.P29?.done){investigation.open('P29');return;}
    const id=endingForEscape(state);
    if(!id)return;
    panel('Rời trường','Có thể tiếp tục tìm chứng cứ hoặc xác nhận rời trường.',[
      ['Xác nhận rời trường',()=>finish(id)],['Tiếp tục điều tra',close],
    ]);
  }
  function caseReview(){
    const runs=state.investigation.runs;
    const actions=[];
    const leads=caseLeads.filter(([,,id])=>runs[id]?.done).length;
    if(!state.read.reviewedCase){
      if(leads>=2)actions.push(['Mở hướng điều tra cuối',()=>{
        state.read.reviewedCase=true;delete state.read.caseLead;save();caseReview();
      }]);
      else for(const [key,label,id] of caseLeads){
        if(!runs[id]?.done)actions.push([label,()=>{state.read.caseLead=key;save();close();}]);
      }
    }
    if(!state.read.caseBackedUp&&runs.P20?.done&&runs.P30?.done&&runs.P45?.done){
      actions.push(['Xác minh và sao lưu để rời trường',()=>{state.read.caseBackedUp=true;save();caseReview();}]);
    }
    if(!state.read.secretTransferred&&runs.P44?.done&&countEvidence(state,secretEvidence)===8){
      actions.push(['Niêm phong và chuyển hồ sơ mật',()=>{state.read.secretTransferred=true;save();caseReview();}]);
    }
    actions.push(['Trở lại',close]);
    panel('Bàn đối chiếu hồ sơ','Hai bản hồ sơ triển lãm có nội dung khác nhau. Kiểm chứng hai trong ba nguồn: thông báo giấy, camera hành lang hoặc dữ liệu USB.'
      +'\nĐã kiểm chứng '+leads+'/2 nguồn. Hồ sơ đầy đủ cần đối chiếu P30, P45 và bản sao máy chủ P20.'
      +'\n\nChứng cứ chính '+countEvidence(state,mainEvidence)+'/14 · '+(state.read.caseBackedUp?'Đã sao lưu':'Chưa sao lưu')
      +'\nNhánh Nhóm Bản Sao: tám chứng cứ bí mật và hộp khóa kép P44. '+(state.read.secretTransferred?'Đã chuyển hồ sơ mật.':''),actions,'',{kind:'document'});
  }
  function journal(){
    const notebook=Object.entries(state.bag).filter(([,q])=>q>0).map(([id,q])=>(items[id]??id)+' × '+q).join('\n');
    panel('Nhật ký và túi đồ',phases[state.phase]+'\n\n'+(notebook||'Túi đồ đang trống.')+'\n\nHồ sơ phụ '+(state.bag.files||0)+'/4',[
      ['Lắp pin mới',()=>{if(startBatterySwap('battery'))close();else if(!state.bag.battery)toast('Chưa có pin dự phòng.');}],
      ['Dùng vật phẩm',utility],
      ['Đổi dạng Nam',settings],
    ]);
  }
  function utility(){
    const tools=[['banana','Đặt vỏ chuối','Banana_Peel',.075],['cleaner','Đổ nước lau sàn','Wet_Floor_Mesh',.032],
      ['speaker','Đặt loa gây tiếng động','Portable_Bluetooth_Speaker',.16],
      ['alarmBeacon','Đặt còi hẹn giờ','Electrical_Switch',.12]];
    const actions=tools.filter(([id])=>state.bag[id]>0).map(([id,label])=>
      [label+' · ×'+state.bag[id],()=>deploy(id)]);
    if(!actions.length){toast('Chưa nhặt vật phẩm đánh lạc hướng.');return;}
    panel('Dụng cụ đánh lạc hướng','Vỏ chuối và nước lau sàn làm Nam chậm lại. Loa dụ Nam đến chỗ đặt.',actions);
  }
  function attachTrap(trap,owner){
    const [model,height]=deployables[trap.id];
    return prop(model,height).then(mesh=>{
      if(state!==owner||!traps.includes(trap))return;
      const q=trap.position;
      mesh.position.set(q.x,q.y+.014,q.z);
      map.decoratePowerMaterials(mesh);
      trap.mesh=mesh;renderGroup.add(mesh);
    });
  }
  function restoreTraps(){
    for(const saved of state.investigation.traps){
      const {id,position,time,armed}=saved??{};
      if(!Object.hasOwn(deployables,id)||!position||![position.x,position.y,position.z,time].every(Number.isFinite)||time<=0
        ||Math.abs(position.x)>124||Math.abs(position.z)>124||Math.abs(position.y)>20
        ||traps.filter(existing=>existing.id===id).length>=trapLimit[id])continue;
      const [, ,life]=deployables[id];
      const trap={id,position:{...position},time:Math.min(life,time),armed:id==='alarmBeacon'&&armed===true,mesh:null};
      traps.push(trap);
      void attachTrap(trap,state).catch(console.warn);
    }
  }
  function deploy(id){
    if(hidden){toast('Ra khỏi tủ để đặt vật phẩm.');return false;}
    if(!state.bag[id]){toast('Chưa nhặt vật phẩm này.');return false;}
    if(deploying.has(id)){toast('Đang chuẩn bị vật phẩm.');return false;}
    if(traps.filter(trap=>trap.id===id).length>=trapLimit[id]){toast('Đã đạt giới hạn vật phẩm đang hoạt động.');return false;}
    if(id==='speaker'&&cooldown(state.investigation,'speaker')>0){
      toast('Loa đang hồi · '+Math.ceil(cooldown(state.investigation,'speaker'))+' giây.');return false;
    }
    const p=walker.position,dx=-Math.sin(walker.yaw),dz=-Math.cos(walker.yaw);
    const occupied=[...traps,...deploying.values()];
    let q=null;
    for(const reach of [1.25,1.05,.82]){
      const candidate={...p};
      routes.surface.move(candidate,dx*reach,dz*reach);
      if(Math.hypot(candidate.x-p.x-dx*reach,candidate.z-p.z-dz*reach)>.08)continue;
      if(Math.abs(candidate.y-p.y)>.16||occupied.some(trap=>Math.abs(trap.position.y-candidate.y)<.35&&distance(trap.position,candidate)<.55))continue;
      if(!routes.lineClear({...p,y:p.y+1.42},{...candidate,y:candidate.y+.18}))continue;
      q=candidate;break;
    }
    if(!q){toast('Không có chỗ đặt vật phẩm.');return false;}
    const run=state;
    const reservation={position:q};
    deploying.set(id,reservation);
    const [model,height,time]=deployables[id];
    close();
    void prop(model,height).then(mesh=>{
      if(state!==run||!state.bag[id])return;
      if(id==='speaker'&&!armCooldown(state.investigation,'speaker',45))return;
      state.bag[id]--;
      mesh.position.set(q.x,q.y+.014,q.z);
      map.decoratePowerMaterials(mesh);renderGroup.add(mesh);
      traps.push({id,mesh,position:q,time,armed:id==='alarmBeacon'});
      if(id==='speaker'){queueNoise(q,1.5);sound(260,.45,.10,'sfx',positionSound(q,24));}
      save();toast('Đã đặt '+items[id].toLowerCase()+'.');
    }).catch(error=>{if(state===run)toast(error.message);}).finally(()=>{
      if(deploying.get(id)===reservation)deploying.delete(id);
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
    map.decoratePowerMaterials(replacement.root);
    characterModels[0]=replacement;
    tuneCharacterMaterials(replacement.root,visualQuality,textureAnisotropy);
    renderGroup.add(replacement.root);previewActor(namVisual,nam,false,0);
    namVisual.root.visible=true;
    select.value=id;store(FORM,id);toast('Đã đổi model Nam.');
  }
  function canteen(message=''){
    const store=state.investigation;
    refreshMarket(store);
    const actions=products.map(original=>{
      const product={...original,stock:Math.max(1,original.stock+difficulty.stock),limit:Math.max(1,original.limit+Math.sign(difficulty.stock))};
      if(state.director.active.stock&&['snack','speaker'].includes(product.id))return [product.label+' · Tạm hết hàng',null,undefined,true];
      const {left,available}=productStatus(store,product);
      const label=product.label+' · '+VND(product.price)+' · '+(available<=0?'Hết lượt mua':left+' còn');
      return [label,()=>{
        const problem=purchase(store,state.bag,product,inventoryLimit);
        if(!problem){sound(480);save();}
        canteen(problem||'Đã mua '+product.label.toLowerCase()+'.');
      },undefined,available<=0];
    });
    for(const [id,n] of Object.entries(store.overflow)){
      if(n<=0)continue;
      actions.push(['Nhận '+items[id]+' ×'+n,()=>{
        if(!canCarry(state.bag,id,1,inventoryLimit)){canteen('Ngăn thường đã đầy.');return;}
        state.bag[id]=(state.bag[id]??0)+1;store.overflow[id]--;save();canteen('Đã lấy một vật phẩm.');
      }]);
    }
    actions.push(['Rời quầy',close]);
    const restock=Math.ceil(stockInterval-store.clock%stockInterval);
    panel('Quầy căn tin','Ví '+VND(store.wallet)+' · Bổ sung hàng sau '+restock+' giây chơi.',
      actions,message||'Hàng bán có hạn theo ca.',{kind:'canteen'});
  }
  function useStation(id){
    const store=state.investigation;
    if(dialogueNPCs.has(id)){
      if(!armCooldown(store,'npc:'+id,3)){toast('Chờ một chút rồi hãy nói tiếp.');return;}
      save();
    }
    dialog.dataset.station=id;
    const field=investigationSites.registry.get(id);
    if(field){
      if(field.kind==='puzzle')investigation.open(id);
      else if(field.kind==='evidence')investigation.revealRecord(id);
      else if(!store.found[id]){
        store.found[id]=true;credit(store,field.value);save();sound(480);toast('Đã tìm thấy '+VND(field.value)+'.');
      }
      return;
    }
    if(confirmedDeviceZones[id]&&!hasDevicePower(confirmedDeviceZones[id])){
      panel(stations.get(id).label,'Khu vực đang mất điện. Thiết bị chờ nguồn chính hoạt động trở lại.');return;
    }
    const note=festivalNotes.find(([noteId])=>noteId===id);
    if(note){
      const [,title,,text]=note;
      discovered(id,title,text);
      panel(title,text,[['Đã đọc',close]],'',{kind:'document'});
      return;
    }
    if(id.startsWith('night-')){legacyPuzzle.investigation(nightStations.findIndex(station=>station[0]===id));return;}
    if(id==='calibration'){legacyPuzzle.audio();return;}
    if(Object.hasOwn(routeSupplies,id)){
      const {item,count}=routeSupplies[id];
      if(!canCarry(state.bag,item,count,inventoryLimit)){toast('Ngăn vật phẩm thường đã đầy.');return;}
      state.read['pickup-'+id]=true;
      grant(item,count);refreshStationItems();toast('Đã nhặt '+items[item]+' × '+count);return;
    }
    switch(id){
      case 'phone':
        grant('phone');advance(1);panel('Điện thoại của An','Trong máy có bản chụp giấy bàn giao triển lãm. Mở khóa điện thoại, sau đó tìm Đăng tại Nhà A.',[
          ['Mở khóa điện thoại',()=>investigation.open('P01')],['Để sau',close],
        ]);break;
      case 'case-review':caseReview();break;
      case 'case-rally':{
        const held=state.read.dangHeld===true;
        panel('Cao trào',held?'Đăng còn trong kho. Có thể quay lại cứu bạn trước khi rời trường.':'An có thể kiểm tra bản sao lần cuối hoặc tiến ra cổng.',[
          ...(held?[['Tìm Đăng',()=>{state.read.companionDecision='search';save();close();}]]:[]),
          [held?'Tiếp tục ra cổng và để Đăng lại':'Tiến ra cổng',()=>{state.read.companionDecision=held?'left':'depart';advance(6);close();}],
          ['Tiếp tục điều tra',close],
        ]);break;
      }
      case 'emergency-light':state.read.flashlightFound=true;save();toast('Đã nhận đèn pin.');break;
      case 'meet': {
        if(distraction>0){toast('Đăng đang đánh lạc hướng Nam.');return;}
        if(state.phase===1&&!state.investigation.runs.P01?.done){investigation.open('P01');return;}
        if(state.phase===1)advance(2);
        const info={
          2:'Đăng biết đường tới hộp khóa ở phòng giáo viên.',
          3:'Đăng biết lối lên phòng lưu trữ.',
          4:'Đăng có thể đưa An tới cửa trạm kỹ thuật.',
          5:'Đăng có thể trông đường trong lúc An đối chiếu hồ sơ.',
          6:'Đăng đi cùng An tới điểm nhiệm vụ tiếp theo.',
        }[state.phase];
        panel('Đăng',info,[
          ['Dẫn đường tới mục tiêu',startDangGuide],
          [dangFollow?'Dừng đi cùng':'Đi cùng An',()=>{
            dangFollow=!dangFollow;state.read.dangFollow=dangFollow;dangGuide=null;distraction=0;close();save();
            toast(dangFollow?'Đăng sẽ đi theo và báo khi thấy Nam hoặc cô Thảo.':'Đăng đã dừng dẫn đường.');
          }],
          ['Nhờ Đăng đánh lạc hướng · 25 giây',()=>{
            if(distraction>0||state.read.dangHeld)return;
            dangGuide=null;distraction=25;dangNoiseAt=0;dang.retreat=null;
            diversion={phase:'PLAN',origin:{...walker.position},retries:0};
            dang.next=[];dang.refresh=0;dang.patrolGoal=null;
            close();save();toast('Đăng đang tìm đường dụ Nam.');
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
        if(!state.read.fieldBriefing&&phaseUI){
          state.read.fieldBriefing=true;save();
          panel('Ba hướng điều tra','Dữ liệu triển lãm có ba dấu vết độc lập. Tìm hồ sơ giấy ở thư viện và dãy C, kiểm tra camera tòa quản trị hoặc lấy USB ở hồ để nhờ Thịnh đọc. Căn tin có pin và đồ gây nhiễu. Có thể quay lại máy ghi âm sau.',[
            ['Kiểm tra máy ghi âm',()=>puzzle.recorder()],['Đi điều tra',close],
          ]);
        }else puzzle.recorder();
        break;
      case 'breaker':puzzle.breaker();break;
      case 'generator':startGenerator();break;
      case 'canteen-battery':canteen();break;
      case 'rescue':
        if(state.read.dangHeld){
          if(!state.bag.rescueKey){toast('Hỏi bác bảo vệ để xin chìa khóa kho.');return;}
          delete state.read.dangHeld;delete state.read.dangLast;
          investigation.bridge('rescue');
          state.read.dangRescued=true;state.read.companionDecision='rescued';
          dangFollow=true;state.read.dangFollow=true;applyLocks();save();panel('Đã giải cứu Đăng','Đăng sẽ tiếp tục đi cùng An.');return;
        }
        break;
      case 'escape':ending();break;
      case 'clue-library':puzzle.libraryClue();break;
      case 'library':puzzle.library();break;
      case 'gate-fuse':grant('gateFuse');panel('Lõi tiếp điện','Lắp lõi tại bảng mô phỏng, rồi chọn biểu tượng để đạt 100 điểm.');break;
      case 'fuse':state.read.tookFuse=true;grant('fuse');panel('Đã nhặt cầu chì','Đem tới bảng điện trong phòng bên cạnh.');break;
      case 'lab':puzzle.lab();break;
      case 'clue-gym':puzzle.gymClue();break;
      case 'gym':puzzle.gym();break;
      case 'clue-admin':puzzle.adminClue();break;
      case 'admin':puzzle.admin();break;
      case 'dispatch':puzzle.deliver();break;
      case 'parking-note':panel('Nhật ký nhà xe','Lớp 11A2 ở cánh số 2. Mã hộp khóa ghép khối 11 với số cánh.');break;
      case 'usb':grant('usb');panel('USB ở hồ','Tìm Thịnh ở sân vận động để đọc dữ liệu.');break;
      case 'guard':{
        if(!state.read.guardBriefing)speak('guard','guide');
        const actions=[];
        if(!state.read.guardBriefing)actions.push(['Nhận hướng dẫn',()=>{
          state.read.guardBriefing=true;save();close();
        }]);
        if(!state.read.flashlightFound)actions.push(['Mượn đèn pin trực ban',()=>{
          state.read.flashlightFound=true;save();close();
        }]);
        if(!state.read.guardBattery&&state.battery<=55)actions.push(['Xin pin dự phòng',()=>{
          state.read.guardBattery=true;grant('battery');close();
        }]);
        if(state.read.dangHeld&&!state.bag.rescueKey)actions.push(['Xin chìa khóa kho',()=>{grant('rescueKey');applyLocks();close();}]);
        panel('Bác bảo vệ',state.read.dangHeld?'Bác có chìa khóa để đưa Đăng ra. Xem vị trí của Đăng trong nhiệm vụ.':'Điện thoại để quên trong lớp 11A2. Dùng WASD hoặc joystick để đi, E hoặc nút bàn tay để tương tác. Mở bản đồ để xem tầng. Chỉ vào trạm kỹ thuật khi có thẻ.',
          [...actions,['Tiếp tục',close]],'',{kind:'dialogue'});break;
      }
      case 'huong':panel('Cô Hương','Đi cẩn thận trên cầu thang nhé, An.');break;
      case 'thao':panel('Cô Thảo','Cô trực ở hành lang tầng hai. Nếu cần tìm đồ để quên, em kiểm tra lại lớp 11A2 và chú ý các mốc giờ trong nhật ký ca trực.');break;
      case 'thinh':
        if(!state.bag.usb&&!state.bag.decodedUsb)speak('thinh','guide');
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
        if(!canCarry(state.bag,id,1,inventoryLimit)){toast('Ngăn vật phẩm thường đã đầy.');return;}
        state.read['pickup-'+id]=true;grant(id);refreshStationItems();toast('Đã nhặt '+(items[id]??id)+'.');break;
      case 'locker':
        if(elapsed>=lockerReadyAt&&setHidden(true))toast('Đã ẩn trong tủ. Bấm E để ra.');break;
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
    if(teacherDetention.holding){toast('Cửa phòng vẫn khóa. Còn '+Math.ceil(teacherDetention.current.remaining)+' giây.');return true;}
    if(modal||overlay||state.ending||englishActive||state.drill||batterySwap)return true;
    if(hidden){
      if(elapsed>=lockerReadyAt){setHidden(false);toast('Đã ra khỏi tủ.');}
      return true;
    }
    near=currentStation();
    if(!near)return false;
    const id=near.id;useStation(id);near=null;nextSense=0;return true;
  }
  function begin(resume,checkpointState){
    strategy.reset();interception=null;lastHeard=null;
    resetVoices();setMusicScene('calm');pauseMusic(false);lockerWitness=null;lastInterception=-Infinity;
    stopDrillUI?.();stopDrillUI=null;walker.clearDrillPose();teacherDetention.reset();
    quizAnswered=0;quizWrong=0;quizAnswerReadyAt=0;overlay=false;
    clearTimeout(caughtTimer);caughtShade?.remove();caughtShade=null;
    caughtQuiz=false;englishActive=false;close(true);last=null;elapsed=0;nextSense=0;checkpoint=0;grace=checkpointState?8:0;
    hidden=false;hideReturn=null;lockerReadyAt=0;map.setLockerOccupied(false);distraction=0;lastSeen=null;noiseTarget=null;noiseUntil=0;remember=0;near=null;patrol=0;ai='Tuần tra';stun=0;
    thao=routes.create(routes.point(teacherRoutes[0][0]));
    namLead=null;thaoAttemptAt=0;
    teacherSafeUntil=0;huongAttemptAt=0;namProtectedUntil=0;detention=null;englishActive=false;
    clearEndingScene();
    huong=routes.create(routes.point(teacherRoutes[1][0]));guard=routes.create(routes.point(cast.guard));thinh=routes.create(routes.point(cast.thinh));
    namPatrolTarget=null;namPatrolAt=0;
    dangGoal=null;dangWait=0;dangGoalAt=0;dangNoiseAt=0;dangGuide=null;dangFollow=false;dangWarnAt=0;dangRetryAt=0;playerPrev=null;playerSpeed=0;playerNoiseAt=0;
    playerVelocity.x=playerVelocity.z=0;
    for(const trap of traps)trap.mesh?.removeFromParent();
    traps.length=0;
    deploying.clear();
    if(state.director.active.doors?.door)map.setDoorLocked(state.director.active.doors.door,false);
    state=fresh();
    const data=resume?(checkpointState??loadStory()):null;
    if(data)state={...state,...data};
    state.investigation=createInvestigation(state.investigation,state.bag.cash??0);
    state.director=restoreDirector(state.director,data?'normal':selectedDifficulty,state.investigation.clock);
    difficulty=difficultyProfiles[state.director.difficulty];
    namSight={...npcTuning.nam,daySight:difficulty.vision,indoorSight:difficulty.vision,nightSight:difficulty.vision*.75};
    if(!data){state.investigation.wallet=difficulty.wallet;state.read.guardBriefing=!phaseUI;state.read.flashlightFound=!phaseUI;}
    else if(!data.director){
      if(state.phase>0)state.read.guardBriefing=true;
      state.read.flashlightFound=true;
      if(state.phase>=5)state.read.fullBlackout=true;
      if(state.phase>=6)state.read.reviewedCase=true;
    }
    if(state.ending&&!state.director.ending){
      state.director.ending=state.ending==='Kết thúc bí mật'?'secret':state.ending==='Kết thúc thật'||state.ending==='Kết thúc tốt'?'good':'neutral';
    }
    delete state.bag.cash;
    stun=state.investigation.stunned;
    investigationSites.reset(state.investigation.seed);
    restoreTraps();
    const remaining=(value,limit)=>Number.isFinite(value)?Math.max(0,Math.min(limit,value)):0;
    thaoAttemptAt=remaining(state.teacherTimers?.thao,teacherRules.thao.cooldown);huongAttemptAt=remaining(state.teacherTimers?.huong,teacherRules.huong.cooldown);
    teacherSafeUntil=remaining(state.teacherTimers?.teachers,teacherGrace);namProtectedUntil=remaining(state.teacherTimers?.nam,namReleaseGrace);
    const area=state.releaseArea;
    releaseArea=area&&[area.x,area.y,area.z].every(Number.isFinite)&&remaining(area.until,releaseAreaGrace)
      ?{...area,until:remaining(area.until,releaseAreaGrace)}:null;
    const pending=state.batterySwap;
    batterySwap=batteryItem(pending?.id)&&state.bag[pending.id]>0&&Number.isFinite(pending.left)&&pending.left>0
      ?{id:pending.id,left:Math.min(batterySwapTime,pending.left),relight:pending.relight===true}:null;
    lowBatteryWarned=false;
    state.read.gridErrors=Math.trunc(remaining(state.read.gridErrors,5));
    state.read.gridWait=remaining(state.read.gridWait,30);
    if(state.read.gridWait>0&&!state.investigation.runs['legacy:breaker']){
      state.investigation.runs['legacy:breaker']={failures:state.read.gridErrors,until:state.investigation.clock+state.read.gridWait};
    }
    state.read.generatorLeft=state.phase===4&&state.read.gridCalibrated?remaining(state.read.generatorLeft,3):0;
    state.read.outageDelay=remaining(state.read.outageDelay,22);
    state.read.nightFallLeft=remaining(state.read.nightFallLeft,3);
    const savedInLocker=resume&&state.hidden===true;
    state.hidden=false;hidden=false;dangFollow=!state.read.dangHeld&&(state.read.dangFollow??state.phase>=6);
    nam=routes.create(routes.point(cast.nam));
    dang=routes.create(routes.point(cast.dang));
    quang=routes.create(routes.point(teacherRoutes[2][0]));
    quangAttemptAt=remaining(state.teacherTimers?.quang,quangCooldown);
    for(const [id,a] of Object.entries({thao,huong})){
      a.encounterRolled=state.rolledTeachers?.[id]===true;a.lastContact=0;
    }
    quang.encounterRolled=state.quangEncounter?.rolled===true;
    quang.lastContact=-remaining(state.quangEncounter?.age,2);
    state.drill=restoreDrill(state.drill);
    if(state.read.dangHeld&&routes.nodes.has(state.read.dangLast))dang=routes.create(routes.point(state.read.dangLast));
    if(state.read.dangHeld&&state.read.dangTransit){dang=routes.create(routes.point(cast.dang));dang.detainedRoute=true;dang.escortUntil=38;}
    for(const [id,agent] of Object.entries({nam,dang,thao,huong,guard,thinh,quang})){
      if(id==='dang'&&state.read.dangHeld&&!dang.detainedRoute)continue;
      const pose=state.npcs?.[id];
      if(!pose||![pose.x,pose.y,pose.z].every(Number.isFinite))continue;
      const valid={x:pose.x,y:pose.y,z:pose.z};
      if(routes.surface.step(valid,pose.x,pose.z)&&Math.abs(valid.y-pose.y)<.5){
        Object.assign(agent.position,valid);
        if(Number.isFinite(pose.angle))agent.angle=pose.angle;
      }
    }
    diversion=state.read.dangHeld?null:state.diversion;
    if(diversion&&Number.isFinite(diversion.origin?.x)&&Number.isFinite(diversion.origin?.z)){
      distraction=remaining(diversion.remaining,25);dangNoiseAt=remaining(diversion.noiseDelay,2.2);
      dang.captureRolled=!!diversion.rolled;
      diversion.last=null;
    }else diversion=null;
    routes.agents=[nam,dang,thao,huong,guard,thinh,quang];
    const meetStation=stations.get('meet');
    if(meetStation)meetStation.position=dang.position;
    applyLocks();setLighting('dusk');
    const legacyOutage=state.phase===4&&state.read.fullBlackout&&!state.director.active.blackout&&state.read.generatorLeft<=0;
    map.power.reset(legacyOutage?null:state.grid,legacyOutage||state.power);
    if(state.read.generatorLeft>0)map.power.startRepair();
    if(Object.values(detentionRooms).some(room=>room.door===state.director.active.doors?.door))delete state.director.active.doors;
    if(state.director.active.doors?.door&&map.getDoors().some(door=>door.id===state.director.active.doors.door&&!door.gate))map.setDoorLocked(state.director.active.doors.door,true);
    if(Number.isFinite(state.timeOfDay))setTime(state.timeOfDay);
    else if(!map.power.online)setTime(21);
    setFlash(false);renderGroup.visible=true;namVisual.root.visible=true;
    refreshStationItems();
    active=true;start.hidden=true;hud.classList.add('playing');
    refreshGate();
    walker.start();
    walker.resetStamina(state.resources);
    let position=startNode;
    if(resume&&routes.nodes.has(state.checkpoint)){
      const saved={...routes.point(state.checkpoint)};
      if(routes.surface.step(saved,saved.x,saved.z)&&(Math.abs(saved.y-nam.position.y)>2||distance(saved,nam.position)>=14))position=saved;
    }
    const lockerExit=savedInLocker?safeLockerExit(lockerStation?.hide?.entry):null;
    if(lockerExit&&(Math.abs(lockerExit.y-nam.position.y)>2||distance(lockerExit,nam.position)>=14))position=lockerExit;
    if(checkpointState&&!state.drill&&state.teacherDetention?.phase!==DETENTION_ACTIVE&&!state.literature?.held&&distance(position,nam.position)<14&&Math.abs(position.y-nam.position.y)<2){
      const safePatrol=track.find(id=>distance(position,routes.point(id))>=18);
      if(safePatrol)Object.assign(nam.position,routes.point(safePatrol));
    }
    walker.teleport(position);
    if(resume&&state.flashOn&&!batterySwap&&!savedInLocker&&!state.ending)setFlash(true);
    if(state.read.gateFuseInstalled)investigation.bridge('fuse');
    if(state.phase>=5)investigation.bridge('generator');
    if(state.read.dangRescued)investigation.bridge('rescue');
    if(state.ending&&state.director.ending!=='bad')state.investigation.runs.P29??={done:true};
    if(!resume||savedInLocker)save();else updateHud();
    if(resume&&!state.ending&&state.teacherDetention?.phase===DETENTION_ACTIVE){
      const saved=state.teacherDetention,pose=saved.pose;
      teacherDetention.restore(saved);
      if(teacherDetention.holding){
        if(validDetentionPose(pose,teacherDetention.current.room))walker.teleport(pose,Number.isFinite(pose.angle)?pose.angle:0);
        else showClassroom();
        notifyNam(teacherDetention.current.room,walker.position,{restore:true});
      }
      save();
    }else if(resume&&!state.ending&&state.literature?.held){
      showClassroom();
      const saved=state.literature;
      quizAnswered=Math.max(0,Math.min(literatureLength,Math.trunc(saved.answered)||(saved.correct===true?literatureLength:0)));
      quizWrong=Math.max(0,Math.min(quizAnswered,Math.trunc(saved.wrong)||0));
      quizDeck=restoreQuiz(state,'thao',saved,quizAnswered);
      if(quizAnswered===literatureLength){
        const duration=15+5*quizWrong;
        teacherDetention.restore({teacher:'thao',phase:DETENTION_ACTIVE,wrong:quizWrong,duration,remaining:Math.min(duration,Number(saved.time)||0)});
        if(teacherDetention.holding)notifyNam(teacherDetention.current.room,walker.position,{restore:true});
      }else{
        teacherDetention.begin('thao');caughtQuiz=true;renderLiterature();
      }
      save();
    }else if(resume&&!state.ending&&state.english&&Number.isInteger(state.english.index)&&state.english.index>=0&&state.english.index<5){
      englishIndex=state.english.index;
      englishScore=Math.max(0,Math.min(englishIndex,Math.trunc(state.english.score)||0));
      englishDeck=restoreQuiz(state,'huong',state.english,englishIndex);
      teacherDetention.begin('huong');showClassroom();englishQuiz();save();
    }else if(resume&&!state.ending&&state.drill){
      const pose=state.drill.pose;
      if(pose&&[pose.x,pose.y,pose.z].every(Number.isFinite)){
        const valid={x:pose.x,y:pose.y,z:pose.z};
        if(routes.surface.step(valid,pose.x,pose.z)&&Math.abs(valid.y-pose.y)<.5)walker.teleport(valid,pose.angle||0);
      }
      openDrill();
    }else if(state.teacherDetention?.phase==='RELEASED'){
      teacherDetention.restore(state.teacherDetention);
      const pose=state.teacherDetention.pose;
      if(!state.ending&&pose&&protectedAfterRelease(elapsed,namProtectedUntil,releaseArea,pose)&&validDetentionPose(pose,teacherDetention.current?.room))
        walker.teleport(pose,Number.isFinite(pose.angle)?pose.angle:0);
    }
    if(state.ending){setMusicScene('ending');showEnding();}
  }
  function wire(dangVisual,thinhVisual,thaoVisual,huongVisual,guardVisual){
    walker.configure({
      stamina:true,animateDoors:true,allowDoorAction:door=>{
        if(!armCooldown(state.investigation,'door:'+door.id,.5))return false;
        save();return true;
      },onDoorStart:door=>{
        const [x,y,z]=door.position;effect('latch',positionSound({x,y,z},12,door.id));
      },onDoorMoved:(door,open)=>{
        if(namHears(walker.position,open?9:7))investigateNoise(walker.position,4,2);
        if(!open){const [x,y,z]=door.position;sound(98,.14,.09,'sfx',positionSound({x,y,z},12,door.id));}
      },
      doorVisible:door=>{
        const p=walker.position,[x,y,z]=door.position;
        return routes.lineClear({x:p.x,y:p.y+1.40,z:p.z},{x,y:y+1.40,z},door.id+'.leaf');
      },
      onDoorFeedback:toast,
      allowLook:()=>!!state.drill&&!overlay,interaction:interact,pause:()=>overlay||modal||hidden||Boolean(state.ending)||Boolean(batterySwap),
      gameSpawn:startNode,onStart:()=>{},onReset:()=>{if(teacherDetention.holding||state.drill||caughtQuiz||englishActive)return;if(hidden)setHidden(false);walker.teleport(startNode);grace=12;toast('Đã về cổng trường.');},
      onPause:()=>{
        if(overlay)return false;
        if(caughtQuiz||englishActive||state.drill)return;
        if(modal)close();
        else if(phaseUI)overlayOpen?.('pause');
        else journal();
      },
      solids:[...tables.values()].map(t=>t.collider),
    });
    routes.onDoorOpened=door=>{const [x,y,z]=door.position;effect('latch',positionSound({x,y,z},12,door.id));};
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
        if(id!==from&&routes.path(from,id).length)return id;
      }
      return null;
    }
    const beamDirection=new T.Vector3(),beamCos=Math.cos(beamHalfAngle);
    function sightSample(agent,p,tuning){
      const pos=agent.position,gap=distance(p,pos);
      if(hidden||Math.abs(pos.y-p.y)>4.3){
        agent.sightSince=undefined;agent.sightLevel=0;agent.sightConfirmed=false;agent.sightAt=elapsed;agent.sightPoint=null;
        return false;
      }
      // A direct flashlight hit bypasses the buildup, with a single occlusion check at 20 Hz.
      const beamReach=isFlashOn()?flashlightProfile(state.battery,canUseReserve()).distance:0;
      if(beamReach>0&&gap<beamReach&&elapsed>=(agent.beamAt??0)){
        agent.beamAt=elapsed+.05;
        const from=camera.position,head={x:pos.x,y:pos.y+1.32,z:pos.z};
        const dx=head.x-from.x,dy=head.y-from.y,dz=head.z-from.z;
        const length=Math.hypot(dx,dy,dz);
        if(length<beamReach){
          camera.getWorldDirection(beamDirection);
          if(beamDirection.x*dx+beamDirection.y*dy+beamDirection.z*dz>=beamCos*length&&routes.vision.ray(from,head)>0){
            agent.sightSince=elapsed-difficulty.notice;agent.sightConfirmed=true;agent.sightLevel=1;agent.sightAt=elapsed+.10;
            agent.sightPoint={...p};agent.sightObservedAt=elapsed;
            return true;
          }
        }
      }
      // Between LOS samples, follow the recorded lead instead of reading live coordinates.
      const band=gap<32?0:gap<46?1:2;
      if(band!==agent.sightBand){agent.sightBand=band;agent.sightAt=elapsed;}
      if(elapsed<(agent.sightAt??0))return Boolean(agent.sightConfirmed);
      return trackSight(agent,elapsed,gap,difficulty,()=>{
        if(Math.abs(Math.atan2(p.y-pos.y,gap))>Math.PI/4)return false;
        const range=T.MathUtils.lerp(tuning.daySight,tuning.nightSight,getNight());
        const indoors=gap>10&&map.getShelterAt(p.x,p.y+1.38,p.z)>.52;
        if(gap>(indoors?Math.min(range,tuning.indoorSight*(1-getNight()*.22)):range)-(map.hasPowerAt(p.x,p.z)?0:indoors?8:5))return false;
        const angle=Math.atan2(p.x-pos.x,p.z-pos.z),facing=Math.cos(angle-agent.angle);
        // Movement can point Nam along a detour while he is still looking toward An.
        const tracking=agent===nam&&namLead?.visibleAt!==undefined&&elapsed-namLead.visibleAt<1.35
          &&gap<18&&Math.cos(angle-(namLead.angle??agent.angle))>-.48;
        const main=tracking||gap<3||facing>=Math.cos(tuning.fov*.76*Math.PI/360);
        const peripheral=facing>=Math.cos(tuning.fov*Math.PI/360);
        if(main||peripheral){
          const transmission=routes.vision.body(pos,p);
          if(!transmission)return false;
          agent.observedAngle=angle;
          return {kind:main?'center':'peripheral',transmission,point:p};
        }
        return false;
      });
    }
    function faceStimulus(agent,visual,dt){
      const turn=(agent.observedAngle-agent.angle+Math.PI*3)%(Math.PI*2)-Math.PI;
      agent.angle+=T.MathUtils.clamp(turn,-dt*3.6,dt*3.6);
      previewActor(visual,agent,false,dt);
    }
    function waitAwayFromClass(dt){
      const destination=detention.goal;
      if(!destination){ai='Tuần tra';return true;}
      const point=routes.nodes.get(destination);
      const arrived=Math.abs(nam.position.y-point.y)<.55&&distance(nam.position,point)<1;
      const moved=!arrived&&routes.move(nam,destination,npcTuning.nam.walk,dt);
      previewActor(namVisual,nam,moved,dt);
      ai='Đi đến điểm chờ';
      return arrived;
    }
    function updateNam(dt,p){
      const n=nam.position,gap=distance(p,n),sameFloor=Math.abs(p.y-n.y)<1.35;
      if(stun>0){ai='Đang trượt';stopVoice('nam');previewActor(namVisual,nam,false,dt,false,'slip');return false;}
      if(detention){
        const arrived=waitAwayFromClass(dt);
        if(!teacherDetention.holding&&!inReleaseProtection()&&(arrived||elapsed>=detention.expires))detention=null;
        return false;
      }
      const protectedPlayer=inReleaseProtection()||teacherDetention.holding;
      const report=state.teacherReport;
      if(report&&(report.expires<=state.investigation.clock||!protectedPlayer)){
        delete state.teacherReport;
        if(report.expires>state.investigation.clock&&[report.x,report.y,report.z].every(Number.isFinite))
          investigateNoise(report,18,3);
        save();
      }
      const tier=alertLevel(state),searchTime=difficulty.search+(tier-3)*3;
      const sees=!protectedPlayer&&!caughtQuiz&&sightSample(nam,p,namSight);
      const wasChasing=Boolean(namLead&&namLead.visibleAt!==undefined&&elapsed-namLead.visibleAt<.55);
      if(sees&&nam.sightObservedAt===elapsed){
        strategy.observe(nam.sightPoint,elapsed);interception=null;
        if(!wasChasing)nam.recentSearch=null;
        lastSeen=nam.sightPoint;
        remember=searchTime;
        if(!wasChasing&&elapsed>=(nam.nextAlertAt??0)){noteAlert(state,9,true);nam.nextAlertAt=elapsed+5;}
        if(!wasChasing)speak('nam','detect',{valid:()=>nam.sightConfirmed&&!hidden});
        else if(elapsed-(namLead.started??elapsed)>3&&elapsed>=(nam.chaseVoiceAt??0)){
          nam.chaseVoiceAt=elapsed+7;
          speak('nam','chase',{valid:()=>nam.sightConfirmed&&!hidden});
        }
        // Reuse the route prediction between decisions, not between lost-sight updates.
        if(!wasChasing||namLead?.intercept||elapsed-lastInterception>=.30){
          const started=wasChasing?namLead.started:elapsed;
          namLead={...routes.intercept(nam,p,caughtQuiz?{x:0,z:0}:playerVelocity),until:elapsed+searchTime,started,course:{...playerVelocity}};
          lastInterception=elapsed;
        }
        namLead.visibleAt=elapsed;
        namLead.angle=Math.atan2(lastSeen.x-n.x,lastSeen.z-n.z);
      }else if(wasChasing&&elapsed-namLead.visibleAt>.28){
        stopVoice('nam');
      }
      if(lockerWitness&&elapsed>=lockerWitness.until)lockerWitness=null;
      const inspecting=hidden&&lockerWitness;
      if(inspecting){
        const atDoor=Math.abs(n.y-inspecting.y)<.65&&distance(n,inspecting)<1.05
          &&routes.canSee(n,inspecting)&&routes.bodyClear(n,inspecting);
        inspecting.inspectAt=atDoor?inspecting.inspectAt??elapsed:null;
        if(inspecting.inspectAt!==null&&elapsed-inspecting.inspectAt>=.48&&!protectedPlayer&&!caughtQuiz&&grace<=0){
          caughtByNam();return true;
        }
      }
      if(!hidden&&!caughtQuiz&&!protectedPlayer&&(sees||gap<.96)&&sameFloor&&grace<=0&&gap<difficulty.catchReach
          &&Math.abs(p.y-n.y)<.8&&routes.canSee(n,p)&&routes.bodyClear(n,p)){
        caughtByNam();return true;
      }
      if(!sees&&nam.sightLevel>0&&!namLead&&!inspecting){
        ai='Đang quan sát';
        faceStimulus(nam,namVisual,dt);
        return false;
      }
      if(!sees&&wasChasing&&elapsed-namLead.visibleAt>.24&&!namLead.predictionChecked){
        namLead.predictionChecked=true;
        const estimate=Math.random()<difficulty.interception?strategy.predict(nam,elapsed,{...difficulty,chase:difficulty.chase*routes.speedScale}):null;
        if(estimate){
          interception={...estimate,until:elapsed+estimate.playerETA+1.25};
          const point=routes.point(estimate.id);
          Object.assign(namLead,point,{intercept:true});
        }
      }
      const interceptBlocked=interception&&nam.goal===interception.id&&nam.failed&&elapsed>interception.at+.8;
      if(interception&&(elapsed>=interception.until||interceptBlocked)){
        if(namLead?.intercept&&lastSeen)Object.assign(namLead,lastSeen,{intercept:false});
        interception=null;
      }
      if(namLead&&namLead.until<=elapsed){namLead=null;interception=null;nam.returning=true;}
      const chasing=Boolean(sees||namLead?.visibleAt!==undefined&&elapsed-namLead.visibleAt<pursuitMemory);
      const investigating=Boolean(namLead?.noise);
      const searching=Boolean(namLead&&!investigating&&!chasing);

      let goal;
      if(inspecting)goal=lockerWitness;
      else if(namLead&&namLead.until>elapsed)goal=sees&&gap<6?lastSeen??namLead:namLead;
      else if(remember>0&&lastSeen)goal=lastSeen;

      else{
        const district=strategy.patrol('nam',nam,teacherRoutes,elapsed,difficulty);
        const sector=nam.returning?sectorPatrol(nam,routes.nodes.get(teacherRoutes[district][0]),32,24):null;
        if(sector){
          const moved=routes.move(nam,sector,npcTuning.nam.walk,dt);
          ai='Kiểm tra khu vực';previewActor(namVisual,nam,moved,dt);return false;
        }
        if(!namPatrolTarget||elapsed>=namPatrolAt||Math.hypot(n.y-routes.nodes.get(namPatrolTarget).y,distance(n,routes.nodes.get(namPatrolTarget)))<1.35){
          const cycle=patrol++%5;
          namPatrolTarget=cycle===4?teacherRoutes[district][0]:track[((state.director.active.patrol?track.length-1:0)+patrol)%track.length];
          namPatrolAt=elapsed+(tier>=4?37:55);nam.returning=false;
        }
        goal=namPatrolTarget;
        if(elapsed>=(nam.patrolVoiceAt??0)&&gap<15&&!hidden){
          nam.patrolVoiceAt=elapsed+25;
          speak('nam','patrol',{valid:()=>!hidden&&!namLead});
        }
      }
      if(elapsed>=(nam.trapLookAt??0)){
        nam.trapLookAt=elapsed+.1;
        nam.avoidTrap=traps.find(trap=>['banana','cleaner'].includes(trap.id)&&distance(n,trap.position)<4
          &&Math.abs(n.y-trap.position.y)<.5&&Math.cos(Math.atan2(trap.position.x-n.x,trap.position.z-n.z)-nam.angle)>.45
          &&routes.vision.ray({x:n.x,y:n.y+1.52,z:n.z},{x:trap.position.x,y:trap.position.y+.13,z:trap.position.z})>0);
      }
      if(nam.avoidTrap&&traps.includes(nam.avoidTrap)){
        const trap=nam.avoidTrap.position;
        const target=typeof goal==='string'?routes.nodes.get(goal):goal;
        const dx=target.x-n.x,dz=target.z-n.z,len=Math.hypot(dx,dz)||1;
        const forward=((trap.x-n.x)*dx+(trap.z-n.z)*dz)/len;
        const side=((trap.x-n.x)*dz-(trap.z-n.z)*dx)/len;
        if(forward>0&&forward<3.5&&Math.abs(side)<1){
          const sign=side>=0?-1:1;
          const bypass={x:trap.x+dz/len*sign*1.45+dx/len*.65,y:n.y,z:trap.z-dx/len*sign*1.45+dz/len*.65};
          if(routes.bodyClear(n,bypass))goal=bypass;
        }
      }
      const moved=!sees&&namLead?.intercept&&interception&&goal===namLead
        ?routes.move(nam,interception.id,difficulty.chase,dt)
        :namLead?.searchNode&&goal===namLead?routes.move(nam,namLead.searchNode,npcTuning.nam.walk,dt)
        :routes.chase(nam,goal,chasing?difficulty.chase:npcTuning.nam.walk,dt,{stop:sees?difficulty.catchReach-.32:.45});
      if(sees&&!moved&&lastSeen)routes.face(nam,lastSeen.x-n.x,lastSeen.z-n.z,dt);
      const freshSight=namLead?.visibleAt!==undefined&&elapsed-namLead.visibleAt<.25;
      if(!sees&&!freshSight&&namLead?.scanning&&distance(n,namLead)<1.3&&Math.abs(n.y-namLead.y)<.7){
        namLead.until=Math.min(namLead.until,elapsed+3);
        nam.angle+=dt*.8;
        ai='Tìm kiếm';
        previewActor(namVisual,nam,false,dt,false,'search');
        return false;
      }
      const stalled=namLead?.searchNode&&nam.goal===namLead.searchNode&&nam.failed&&elapsed>=(namLead.checkAt??Infinity);
      if(!sees&&!freshSight&&namLead&&(stalled||distance(n,namLead)<1.3&&Math.abs(n.y-namLead.y)<.7)){
        const previous=namLead;
        const search=(previous.visited?.length??0)<(previous.noise?2:4+tier)
          ?strategy.searchExit(nam,previous,tier,nam.recentSearch):null;
        if(search){
          nam.recentSearch=[...(nam.recentSearch??[]),search].slice(-8);
          namLead={...routes.point(search),until:previous.until,visited:[...(previous.visited??[]),search],
            noise:previous.noise,course:previous.course,searchNode:search,checkAt:elapsed+1.6};
        }else if(previous.noise){namLead=null;lastSeen=null;remember=0;nam.returning=true;}
        else if(stalled){namLead=null;lastSeen=null;remember=0;nam.returning=true;}
        else previous.scanning=true;
      }
      ai=inspecting?'Kiểm tra tủ':interception&&namLead?.intercept?'Đón đầu':chasing?'Truy đuổi':investigating?'Điều tra tiếng động':searching?'Tìm kiếm':nam.returning?'Quay lại tuần tra':'Tuần tra';
      previewActor(namVisual,nam,moved,dt,chasing);
      return false;
    }
    function updateDang(dt,p){
      if(state.read.dangHeld){
        const moving=dang.detainedRoute&&distance(dang.position,routes.point(state.read.dangLast))>1
          &&routes.move(dang,state.read.dangLast,2.2,dt);
        if(dang.detainedRoute&&distance(dang.position,routes.point(state.read.dangLast))<=1){
          dang.detainedRoute=false;applyLocks();save();
        }else if(dang.detainedRoute&&elapsed>=dang.escortUntil){
          dang.detainedRoute=false;state.read.dangLast=routes.nearestVisible(dang.position)??state.read.dangLast;
          toast('Đăng đang bị giữ dọc đường về kho. Xem vị trí trong nhiệm vụ.');
          applyLocks();save();
        }
        previewActor(dangVisual,dang,moving,dt);return;
      }
      if(distraction>0){
        const position=dang.position;
        if(elapsed>=(dang.threatAt??0)){
          const gap=distance(nam.position,position);
          const seen=gap<(map.hasPowerAt(nam.position.x,nam.position.z)?18:9)&&Math.abs(nam.position.y-position.y)<1.4&&routes.canSee(position,nam.position);
          const heard=nam.speed>3&&hears(routes.vision,position,nam.position,13);
          dang.threatAt=elapsed+(gap<25?.09:.7);
          if(seen||heard){
            if(elapsed>=dangWarnAt){toast('Đăng: Nam ở gần, An đi lối khác!');speak('dang','warn');dangWarnAt=elapsed+7;}
            diversion.threat={...nam.position};
          }else diversion.threat=null;
        }
        const task=diversion;
        const goal=routes.nodes.get(task.goal);
        const reached=goal&&Math.abs(position.y-goal.y)<.6&&distance(position,goal)<1;
        if(!goal||reached||task.blocked>1.5){
          if(task.blocked>1.5)task.retries++;
          if(reached)task.phase='ATTRACT';
          task.goal=task.retries>=3?null:planDiversion(routes,dang,task.origin,task.goal,task.threat);
          task.blocked=0;dang.refresh=0;dang.next=[];
          if(!task.goal){
            distraction=0;diversion=null;dangGoal=null;
            toast('Đăng: Đường bị chặn, để mình thử lại sau.');save();return;
          }
          if(!task.last)task.phase='MOVE';
          task.last={...position};
        }
        if(distance(task.origin,position)>2&&elapsed>=dangNoiseAt){
          queueNoise(position,1.15);dangNoiseAt=elapsed+2.2;
          task.phase='LEAD_AWAY';
        }
        if(!task.last||distance(task.last,position)>.45){task.last={...position};task.blocked=0;}
        else task.blocked=(task.blocked||0)+dt;
        const sightToDang=distance(nam.position,position)<1.3&&Math.abs(nam.position.y-position.y)<.6;
        if(!sightToDang&&distance(nam.position,position)>4)dang.captureRolled=false;
        if(sightToDang&&chapterFor(state)>=4&&!state.read.dangRescued&&!dang.captureRolled&&!inReleaseProtection()&&!detention&&!stun
            &&routes.canSee(nam.position,position)&&routes.bodyClear(nam.position,position)){
          dang.captureRolled=true;
          if(!startEvent(state.director,'dang-caught',state.investigation.clock)||Math.random()>=difficulty.dang)return;
          state.read.dangHeld=true;state.read.dangLast='building.storage.room.1.aisle';
          dang.detainedRoute=true;dang.escortUntil=elapsed+38;
          delete state.bag.rescueKey;
          distraction=0;dangFollow=false;delete state.read.dangFollow;dangGuide=null;dang.retreat=null;applyLocks();save();
          toast('Nam đã tới chỗ Đăng. Hỏi bác bảo vệ để lấy chìa khóa và quay lại giải cứu.');
          return;
        }
        const target=task.goal;
        const outdoors=position.y<.45&&map.getShelterAt(position.x,position.y+1.2,position.z)<.2;
        const follow=routes.move(dang,target,outdoors?4.8:3.4,dt);
        previewActor(dangVisual,dang,follow,dt,true,outdoors?'ride':undefined);return;
      }
      if(diversion){diversion=null;dangGoal=null;dang.next=[];dang.refresh=0;toast('Đăng đã kết thúc đánh lạc hướng.');save();}
      if(dangGuide?.phase!==state.phase)dangGuide=null;
      if(dangFollow){
        const sameLevel=Math.abs(dang.position.y-p.y)<1.25;
        const separation=Math.hypot(p.x-dang.position.x,p.y-dang.position.y,p.z-dang.position.z);
        if(separation<14&&!hidden&&elapsed>=dangWarnAt){
          dangWarnAt=elapsed+1;
          for(const [actor,name] of [[nam,'Nam'],[thao,'cô Thảo']]){
            if(distance(actor.position,dang.position)<20&&Math.abs(actor.position.y-dang.position.y)<1.2
              &&(routes.canSee(dang.position,actor.position)||actor.speed>3&&hears(routes.vision,dang.position,actor.position,11))){
              toast('Đăng: Cẩn thận, '+name+' ở gần!');if(actor===nam)speak('dang','warn');dangWarnAt=elapsed+7;break;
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
        }else if(!hidden&&(separation>2.2||!sameLevel)){
          if(elapsed>=(dang.followAt??0)){
            dang.followAt=elapsed+.32;
            const heading=Math.hypot(playerVelocity.x,playerVelocity.z);
            const trail=heading>1?{x:p.x-playerVelocity.x/heading*1.6,y:p.y,z:p.z-playerVelocity.z/heading*1.6}:p;
            dang.followPoint=routes.bodyClear(p,trail)?trail:{...p};
          }
          const speed=separation>7||!sameLevel?6.15:5.4;
          moving=routes.chase(dang,dang.followPoint??p,speed,dt,{stop:1.15});
        }
        previewActor(dangVisual,dang,moving,dt,moving&&dang.speed>4.1);return;
      }
      if(dangWait>0){dangWait=Math.max(0,dangWait-dt);previewActor(dangVisual,dang,false,dt);return;}
      if(elapsed>=dangGoalAt||dangGoal&&distance(dang.position,routes.point(dangGoal))<1.1){
        const home=routes.point(cast.dang);
        // A player deep inside a room may have no reachable nearby patrol nodes.
        const local=state.phase>=2?pickNodeNear(dang,4,16,p,1.2):null;
        dangGoal=local??pickNodeNear(dang,1.5,16,home,1.2)
          ??pickNodeNear(dang,1.5,24,dang.position,1.2);
        dangGoalAt=elapsed+(dangGoal?12:1.5);
      }
      if(!dangGoal){previewActor(dangVisual,dang,false,dt);return;}
      const follow=routes.move(dang,dangGoal,2.35,dt);
      if(distance(dang.position,routes.point(dangGoal))<1.1){
        dangGoal=null;dangGoalAt=elapsed;dangWait=1.8+Math.random()*3.2;
      }else if(!follow&&dang.failed){
        dangGoal=null;dangGoalAt=elapsed+1.1;
      }
      previewActor(dangVisual,dang,follow,dt,false);
    }
    function sectorPatrol(agent,position,interval,range){
      if(elapsed>=(agent.sectorAt??0)){
        agent.sectorAt=elapsed+interval;
        agent.sectorGoal=grace>0?null:routes.sectorLead(agent,position,range,agent.previousSector);
        if(agent.sectorGoal)agent.previousSector=agent.sectorGoal;
      }
      const node=routes.nodes.get(agent.sectorGoal);
      if(node&&Math.abs(node.y-agent.position.y)<.6&&distance(node,agent.position)<1)agent.sectorGoal=null;
      return agent.sectorGoal;
    }
    function patrolActor(agent,model,nodes,speed,dt,motion){
      const pos=agent.position;
      if(!agent.patrolGoal||elapsed>=agent.patrolDue||distance(pos,routes.nodes.get(agent.patrolGoal))<.8
          &&Math.abs(pos.y-routes.nodes.get(agent.patrolGoal).y)<.6){
        agent.patrolGoal=nodes[(agent.patrolStep??0)%nodes.length];agent.patrolStep=(agent.patrolStep??0)+1;
        agent.patrolDue=elapsed+32;
      }
      const moved=routes.move(agent,agent.patrolGoal,speed,dt);
      previewActor(model,agent,moved,dt,false,motion);
    }
    function updateTeacher(id,agent,model,p,dt){
      const tuning=npcTuning[id],gap=distance(agent.position,p);
      const isQuang=id==='quang',retryAt=isQuang?quangAttemptAt:id==='thao'?thaoAttemptAt:huongAttemptAt;
      const enabled=!inReleaseProtection()&&elapsed>=teacherSafeUntil&&elapsed>=retryAt&&grace<=0
        &&!teacherDetention.holding&&!modal&&!overlay&&!state.drill&&!pursuing()&&!batterySwap&&state.uplink<=0&&!state.read.generatorLeft;
      const chance=isQuang?quangChance:difficulty[id];
      const sees=enabled&&sightSample(agent,p,tuning);
      if(sees&&agent.sightObservedAt===elapsed&&elapsed>=(agent.shareAt??0)){
        agent.shareAt=elapsed+1.5;strategy.signal(agent.sightPoint,elapsed,.55,'SHARED_ALERT');
      }
      const contact=!hidden&&gap<(isQuang?2.22:1.85)&&Math.abs(p.y-agent.position.y)<.8;
      let caught=false;
      if(contact&&sees&&routes.canSee(agent.position,p)&&routes.bodyClear(agent.position,p)){
        const rolled=agent.encounterRolled;
        caught=teacherEncounter(agent,true,enabled,elapsed,chance);
        if(!rolled&&agent.encounterRolled&&!caught)save();
        if(agent.encounterRolled)agent.pursuit=null;
      }else if(!contact&&(gap>4||Math.abs(p.y-agent.position.y)>1.3))
        teacherEncounter(agent,false,enabled,elapsed,chance);
      else if(agent.encounterRolled)agent.lastContact=elapsed;
      if(caught&&id==='thao'){caughtByThao();return true;}
      if(caught&&isQuang){caughtByQuang();return true;}
      if(caught){
        teacherDetention.begin('huong');
        speak('huong','catch',{local:true});
        huongAttemptAt=elapsed+teacherRules.huong.cooldown;
        englishIndex=0;englishScore=0;quizAnswerReadyAt=0;englishDeck=newQuiz(state,'huong');englishActive=true;save();
        caughtCutscene('Cô Hương gọi An','An vào lớp 11A3 để kiểm tra tiếng Anh.',()=>{showClassroom();englishQuiz();speak('huong','quiz',{local:true,valid:()=>englishActive});},huong.position);
        return true;
      }
      if(sees&&agent.sightObservedAt===elapsed&&!agent.encounterRolled){
        if(!agent.pursuit)speak(id,'detect',{valid:()=>agent.sightConfirmed&&!hidden&&!caughtQuiz&&!englishActive});
        agent.pursuit={point:agent.sightPoint,until:elapsed+4};
      }
      if(enabled&&!hidden&&agent.pursuit?.until>elapsed){
        const moved=routes.chase(agent,agent.pursuit.point,tuning.chase,dt,{stop:1.15});
        previewActor(model,agent,moved,dt,true);
        return false;
      }
      agent.pursuit=null;
      if(enabled&&!agent.encounterRolled&&agent.sightLevel>0&&agent.observedAngle!==undefined){
        faceStimulus(agent,model,dt);return false;
      }
      agent.homeZone??={thao:0,huong:3,quang:1}[id];
      agent.preferredZones??={thao:[0,4],huong:[3,5],quang:[1,2]}[id];
      const zone=strategy.patrol(id,agent,teacherRoutes,elapsed,difficulty);
      if(agent.patrolZone!==zone){
        agent.patrolZone=zone;
        agent.patrolGoal=null;
        agent.patrolStep=0;
      }
      patrolActor(agent,model,teacherRoutes[zone],tuning.walk,dt);
      return false;
    }
    function update(time){
      const elapsedFrame=last===null?0:Math.max(0,time-last);
      const dt=Math.min(.12,elapsedFrame);last=time;
      if(endingScene&&endingActors.length&&!overlay){
        const previous=endingSceneTime;
        endingSceneTime=Math.min(8,endingSceneTime+dt);
        if(previous===0&&dt>0)void voice('police','statement',{valid:()=>Boolean(endingScene)&&endingSceneTime<3.4});
        if(previous<3.4&&endingSceneTime>=3.4)void voice('judge','statement',{valid:()=>Boolean(endingScene)});
        endingActors[0].update(endingSceneTime<3.4?'salute':'idle',dt);
        endingActors[1].update(endingSceneTime>=3.4?'announce_decision':'idle',dt);
        endingActors[2]?.update('idle',dt);
        endingActors[3]?.update('idle',dt);
        const {x,y,z}=startNode;
        const judge=endingSceneTime>=3.4;
        const caption=endingScene.querySelector('p');
        const story=judge?'Bản sao đã xác minh được trình tại phiên xét xử.'
          :state.director.ending==='secret'?'Cảnh sát tiếp nhận hồ sơ mật đã niêm phong.':'Cảnh sát tiếp nhận hồ sơ triển lãm.';
        if(caption.textContent!==story)caption.textContent=story;
        camera.position.set(x+(judge?2.7:-.4),y+1.6,z-(judge?4.95:6.25));
        camera.lookAt(x+(judge?1.3:-1),y+1.25,z-(judge?1.15:2.25));
        if(endingSceneTime===8){clearEndingScene();showEnding();}
      }
      const motion=batterySwap?Math.sin(Math.PI*(1-batterySwap.left/batterySwapTime)):0;
      frameLight.position.y=-.23-motion*.40;
      frameLight.rotation.x=Math.PI*.42+motion*.9;
      frameLight.visible=active&&walker.active&&!hidden&&(isFlashOn()||Boolean(batterySwap));
      if(active&&!overlay&&!state.ending){
        state.investigation.clock+=dt;
        stun=Math.max(0,stun-dt);
      }
      if(active&&!overlay&&!state.ending&&state.read.gridWait>0)state.read.gridWait=Math.max(0,state.read.gridWait-dt);
      if(active&&!overlay&&!modal&&!state.ending)tickBatterySwap(dt);
      if(state.drill&&modal&&active&&quang){
        const p=walker.position,n=quang.position;
        routes.face(quang,p.x-n.x,p.z-n.z,dt);
        previewActor(quangVisual,quang,false,dt,false,performance.now()<drillGestureAt?drillGesture:undefined);
      }
      if(!active||!walker.active||overlay||modal&&!livePuzzle||state.ending)return;
      elapsed+=dt;grace=Math.max(0,grace-dt);distraction=Math.max(0,distraction-dt);remember=Math.max(0,remember-dt);
      if(!document.hidden&&teacherDetention.tick(elapsedFrame))save();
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
        playerPrev.x=p.x;playerPrev.y=p.y;playerPrev.z=p.z;
        if(playerSpeed>1.6&&elapsed>=playerNoiseAt){
          const running=walker.sprinting||playerSpeed>5;
          playerNoiseAt=elapsed+(running?.56:1.15);
          const range=running?difficulty.runHearing:6.5;
          if(namHears(p,range,!running))investigateNoise(p,running?7:4,running?1.6:1);
        }
      }
      tickDirector(dt,p);
      routes.speedScale=state.director.active.rain?.90:1;
      if(state.read.nightFallLeft>0){
        const duration=state.read.nightFallLeft;
        const hour=map.getTime();
        setTime(hour+(21-hour)*Math.min(1,dt/duration));
        state.read.nightFallLeft=Math.max(0,duration-dt);
      }
      if(state.phase===4&&state.read.generatorLeft>0){
        if(elapsed>=(state.generatorAudioAt??0)){
          state.generatorAudioAt=elapsed+.12;
          vehicleSound('generator',positionSound(stations.get('generator').position,40),2.6);
        }
        state.read.generatorLeft=Math.max(0,state.read.generatorLeft-dt);
        if(state.read.generatorLeft===0){vehicleSound('generator');restorePower();}
      }
      if(!hidden&&isFlashOn()&&state.battery>0){
        state.battery=Math.max(0,state.battery-dt*batteryDrain);
        if(!lowBatteryWarned&&state.battery>0&&state.battery<10){
          lowBatteryWarned=true;toast('Pin yếu · dưới 10%. Chuẩn bị thay pin.');
        }
        if(state.battery===0){startEvent(state.director,'battery',state.investigation.clock);setFlash(false);toast(canUseReserve()?'Hết pin. Bật lại để dùng đèn quay tay.':'Đèn pin đã hết pin.');save();}
      }
      const n=nam.position;
      for(let i=traps.length-1;i>=0;i--){
        const trap=traps[i],lastTime=trap.time;
        trap.time-=dt;
        // Keep the speaker audible while it is playing. The timer in the save also
        // carries the pulse schedule, so resuming never replays the first pulse.
        if(trap.id==='speaker'&&speakerPulseTimes.some(at=>lastTime>at&&trap.time<=at)){
          queueNoise(trap.position,1.5);
          sound(260,.34,.10,'sfx',positionSound(trap.position,24));
        }
        if(trap.armed&&trap.time<=8){
          trap.armed=false;queueNoise(trap.position,1.5);sound(345,.42);
        }
        const stepped=cooldown(state.investigation,'nam-slip')<=0&&['banana','cleaner'].includes(trap.id)&&Math.abs(n.y-trap.position.y)<.6&&distance(n,trap.position)<.8;
        if(stepped){
          stun=Math.max(stun,trap.id==='banana'?4.1:2.8);
          armCooldown(state.investigation,'nam-slip',stun+10);effect('slip',positionSound(n,24));
        }
        if(stepped||trap.time<=0){
          trap.mesh?.removeFromParent();traps.splice(i,1);
          if(stepped)save();
        }
      }
      routes.playerPosition=p;
      if(updateNam(dt,p)){updateHud();return;}
      setMusicScene(pursuing()?'chase':!map.power.online?'blackout':nam.sightLevel>0||namLead?'suspicious':'calm');
      updateDang(dt,p);
      if(updateTeacher('thao',thao,thaoVisual,p,dt)||updateTeacher('huong',huong,huongVisual,p,dt)||updateTeacher('quang',quang,quangVisual,p,dt)){updateHud();return;}
      if(map.isDoorLocked(room.technical)&&Math.abs(guard.position.y-p.y)<.7&&distance(guard.position,p)<4
          &&distance(p,technicalEntrance)<6&&elapsed>=(guard.warnAt??0)&&routes.canSee(guard.position,p)){
        guard.warnAt=elapsed+6;guard.stopUntil=elapsed+1.4;speak('guard','warn');
        toast('Bác bảo vệ: Khu kỹ thuật cần thẻ. An quay lại sau nhé.');
      }
      if(elapsed<(guard.stopUntil??0)){
        routes.face(guard,p.x-guard.position.x,p.z-guard.position.z,dt);
        previewActor(guardVisual,guard,false,dt,false,'stop_gesture');
      }else if(state.director.active.inspection){
        const moving=routes.move(guard,'building.technical.room.1.outside',1.9,dt);
        previewActor(guardVisual,guard,moving,dt);
      }else{
        if(state.read.guardBriefing&&elapsed>=(guard.reportAt??0)&&distance(guard.position,p)<11
            &&Math.abs(guard.position.y-p.y)<.8&&routes.canSee(guard.position,p)){
          guard.reportAt=elapsed+20;
          const threat=distance(nam.position,guard.position)<20&&routes.canSee(guard.position,nam.position);
          toast(threat?'Bác bảo vệ: Nam đang đi vòng gần đây.':'Bác bảo vệ đang tuần tra gần An.');
        }
        patrolActor(guard,guardVisual,guardRoute,2.25,dt);
      }
      patrolActor(thinh,thinhVisual,cycleRoute,3.1,dt,'ride');
      const refreshNearby=elapsed>=nextSense;
      if(refreshNearby){
        nextSense=elapsed+.24;
        investigationSites.update(p,state.investigation);
        const area=map.getPowerLighting(p.x,p.y+1,p.z).zone;
        if(!state.investigation.explored[area]){
          state.investigation.explored[area]=map.layout.zones.find(zone=>zone.id===area)?.label??'Sân trường';
        }
        near=currentStation();
        if(hidden){
          if(el('game-status').textContent!=='E · Ra khỏi tủ')el('game-status').textContent='E · Ra khỏi tủ';
        }else if(noticeTime===0){
          const prompt=near?'E · '+near.label:phaseUI?'':'E · Tương tác hoặc mở cửa';
          if(el('game-status').textContent!==prompt)el('game-status').textContent=prompt;
        }
      }
      if(state.uplink>0&&!state.solved.uplink){
        if(!hasDevicePower('building.lab')){state.uplink=0;toast('Máy chủ mất điện. Đồng bộ tạm dừng.');}
        else if(distance(p,stations.get('uplink').position)>4||Math.abs(p.y-stations.get('uplink').position.y)>.6){state.uplink=0;toast('Đã rời máy chủ. Đồng bộ dừng.');}
        else if((state.uplink+=dt)>=15){state.solved.uplink=true;save();toast('Đã đồng bộ dữ liệu tầng 3.');}
      }
      checkpoint+=dt;if(checkpoint>9){checkpoint=0;save();}
      if(!refreshNearby)return;
      for(const [id,mesh] of props){
        const placed=placements.get(id),pos=placed??stations.get(id).position;
        mesh.visible=distance(p,pos)<itemDrawRange&&unlockedStation(id);
      }
      for(const {mesh} of tables.values())mesh.visible=distance(p,mesh.position)<24;
      updateHud();
    }
    addEventListener('pagehide',()=>save());
    document.addEventListener('visibilitychange',()=>{last=null;});
    start.classList.add('ready');
    el('game-loading').hidden=true;
    return {update,interact,begin,changeForm,
      setVisualQuality(level,anisotropy){
        visualQuality=level;textureAnisotropy=anisotropy;
        for(const {root} of characterModels)tuneCharacterMaterials(root,level,anisotropy);
      },
      updateGroundShading(){shadeCharacters(characterModels,visualQuality);},
      setDetail(detail){itemDrawRange=detail==='low'?16:23;},canFlash:()=>!active||!hidden&&!batterySwap&&hasFlashlight()&&(state.battery>0||canUseReserve()),savePowerState:save,
      get chapter(){return chapterFor(state);},get alert(){return active?alertLevel(state):1;},get alertLabel(){return alertLabels[(active?alertLevel(state):1)-1];},
      get weather(){return state.director?.active.rain?'rain':'clear';},
      get reserveLight(){return canUseReserve();},
      get batterySwapLeft(){return batterySwap?.left??0;},
      get repairTime(){return state.read.generatorLeft??0;},
      get active(){return active;},get namPose(){return {...nam.position,yaw:nam.angle};},get state(){return state;},get stations(){return stations;},get placements(){return placements;},get actorPositions(){return {quang:{...quang?.position},huong:{...huong?.position},guard:{...guard?.position},thinh:{...thinh?.position},thao:{...thao.position,yaw:thao.angle},dang:{...dang.position},nam:{...nam.position}};},get routes(){return routes;},
      get awareness(){
        if(!active||overlay||modal||hidden||grace>0)return 0;
        return Math.max(stun>0||inReleaseProtection()?0:nam.sightLevel??0,
          elapsed>=Math.max(thaoAttemptAt,teacherSafeUntil)?thao.sightLevel??0:0,
          elapsed>=Math.max(huongAttemptAt,teacherSafeUntil)?huong.sightLevel??0:0,
          elapsed>=Math.max(quangAttemptAt,teacherSafeUntil)?quang?.sightLevel??0:0);
      },
      get chasing(){return pursuing();},
      get pursuitMarker(){
        const player=walker.position,n=nam.position;
        const sameFloor=Math.abs(n.y-player.y)<1.35;
        return active&&!hidden&&!stun&&!modal&&!overlay&&sameFloor
          &&(pursuing()?distance(n,player)<58:distance(n,player)<22)?n:null;
      },
      get detentionSeconds(){return teacherDetention.holding?Math.ceil(teacherDetention.current.remaining):0;},
      get debug(){return {strategy:aiDebug?{...strategy.debug(elapsed),interception,lastHeard}:undefined,diversion:distraction>0?diversion:null,noiseTarget:noiseTarget?{...noiseTarget}:null,alarmArmed:traps.some(trap=>trap.armed),grace,caughtQuiz,thaoAttemptAt,elapsed,namLead:namLead?{...namLead}:null,quizTime:teacherDetention.current?.remaining??0,teacherDetention:teacherDetention.snapshot(),quangAttemptAt,dangGuide:dangGuide?{...dangGuide}:null,
        detention:detention?{...detention}:null,teacherSafeUntil,huongAttemptAt,namProtectedUntil,releaseProtected:inReleaseProtection(),englishActive,ai,
        catchNam:()=>caughtByNam(),catchThao:()=>caughtByThao(),stationInReach:currentStation()?.id};},
      pause(){if(!modal){if(phaseUI)overlayOpen?.('pause');else journal();}},
      hasSave:()=>Boolean(loadStory()),
      connectUI(callback){overlayOpen=callback;},
      setOverlay(value){overlay=value;pauseMusic(value);if(value)stopVoice();walker.clearInput();if(value&&document.pointerLockElement)document.exitPointerLock?.();},
      configure(settings){inventoryLimit=Math.round(settings.inventorySlots??10);selectedDifficulty=Object.hasOwn(difficultyProfiles,settings.difficulty)?settings.difficulty:'normal';configureAudio(settings);},
      get hiding(){return hidden;},
      get modal(){return modal;},
      get inTeacherQuiz(){return caughtQuiz||englishActive;},
      get inPuzzle(){return livePuzzle;},
      get forms(){return namForms;},get form(){return formId;},
      get goal(){return objective();},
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
      get investigation(){return investigation.journal(investigationSites.registry);},
      get inventorySlots(){return {used:usedSlots(state.bag),limit:inventoryLimit};},
      get selectedItem(){return state.investigation?.selected??'';},
      selectItem(id){
        if(!state.bag[id])return false;
        state.investigation.selected=id;save();return true;
      },
      useItem(id){
        if(!state.bag[id])return false;
        if(id==='water'||id==='snack'){
          if(!walker.recoverStamina(id==='water'?24:45)){toast('Thể lực đã đầy.');return false;}
          state.bag[id]--;save();toast('Thể lực đã hồi phục.');return true;
        }
        if(batteryItem(id))return startBatterySwap(id);
        if(id==='voltageMeter'){
          if(state.phase!==4){toast(map.power.online?'Đồng hồ: nguồn chính đang có điện.':'Đồng hồ: có khu vực đang mất điện.');return true;}
          const total=gateVoltage(state.voltage);
          toast('Mạch cổng: '+total+' V / 100 V · '+(state.read.gateFuseInstalled?'đã lắp cầu chì.':'chưa lắp cầu chì.'));
          return true;
        }
        if(!Object.hasOwn(deployables,id))return false;
        return deploy(id);
      }};
  }
}
