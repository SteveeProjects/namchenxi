import {campusEffects} from './campus-effects.js';
import {FramePacer,profiles} from './render-policy.js';
import {effect,gameplayReady,tickAudio} from './audio.js';
import {flashlightProfile,outageView} from './power-lighting.js';
import {PowerMode} from './power-manager.js';
import {loadSettings} from '../ui/settings.js';
import {addAlbums} from './easter-eggs.js';
import {createArrival} from '../ui/arrival.js';
import {skyFragment} from './sky-shader.js';
import {beamHalfAngle,beamRange,hours,moonDirection} from './lighting-cycle.js';
import {attachWalker,cellOf,playerMovement} from './walk.js';
import * as T from '../preview/vendor/three.module.js';
import { OrbitControls } from '../preview/vendor/controls/OrbitControls.js';
import { loadMap } from './map-loader.js';

const query=new URLSearchParams(location.search);
const exploreMode=query.get('mode')==='exploration';
const capture=query.has('capture'),phaseUI=exploreMode||query.get('game')==='1'&&query.get('phase')==='1';
let phaseStyle=null,arrival=null;
if(phaseUI){
  document.body.classList.add('phase01');
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';stylesheet.href=new URL('../ui/theme.css',import.meta.url).href;
  phaseStyle=new Promise(resolve=>{stylesheet.onload=resolve;stylesheet.onerror=resolve;});
  document.head.append(stylesheet);
  const menuStatus=document.querySelector('#status');
  arrival=createArrival(menuStatus,{exploration:exploreMode});
}
if(capture) document.documentElement.classList.add('capture');
const viewport=document.querySelector('#viewport');
const status=document.querySelector('#status');
const metrics=document.querySelector('#metrics');
const panel=document.querySelector('#panel');
const tools=document.querySelector('.tools');
const roofToggle=document.querySelector('#roof');
const roofNote=document.querySelector('#roof-note');

const shots={
  pond:{p:[-1.6,6.8,-39.8],t:[6.1,.8,-50.1],fov:62,mode:'day'},
  pondNight:{p:[-1.6,6.8,-39.8],t:[6.1,.8,-50.1],fov:62,mode:'night'},
  hall:{p:[26,11,-59.3],t:[47.5,2.5,-70],fov:53,mode:'day'},
  hallInside:{p:[36.8,1.82,-65.5],t:[45,1.67,-75.0],fov:75,mode:'day'},
  canteen:{p:[13.7,1.72,44.6],t:[18.4,1.1,37.1],fov:70,mode:'day'},
  technical:{p:[-60.3,1.8,-45.4],t:[-52.2,1.12,-51.2],fov:68,mode:'day'},
  studentParking:{p:[-4.9,5.7,51.5],t:[-11.7,1.5,41.5],fov:60,mode:'day'},
  rearCampus:{p:[-57,70,-109],t:[0,1,-26],fov:61,mode:'day'},
  cutaway:{p:[-48.6,9.7,46.0],t:[-58.12,1.51,35.45],fov:65,mode:'day'},
  gardenRoof:{p:[-48.6,9.7,46.0],t:[-58.12,1.51,35.45],fov:65,mode:'day'},
  planterDetail:{p:[17.2,4.65,4.1],t:[22.1,1.0,-1.2],fov:61,mode:'day'},
  roofDetail:{p:[27.9,19.8,-14.0],t:[13.7,11.15,-27.2],fov:52,mode:'day'},
  pavingDetail:{p:[8.5,6.3,36.7],t:[.0,.0,23.9],fov:62,mode:'day'},
  sideGate:{p:[62.5,1.69,-20.22],t:[69.68,2.13,-23.02],fov:61},
  campus:{p:[76,93,87],t:[0,1.5,-12],fov:63},
  library:{p:[-60.5,1.73,11.82],t:[-53.43,1.46,1.12],fov:74},
  lab:{p:[40.55,1.71,-1.18],t:[46,1.36,-15],fov:73},
  gym:{p:[-33.3,1.9,-44.91],t:[-16.4,2.6,-50],fov:76},
  sports:{p:[62.1,7.8,-35.2],t:[47.1,1.4,-46],fov:69},
  garden:{p:[-53.9,2.03,44.8],t:[-58.35,1.78,35.31],fov:65,mode:'day'},
  gardenNight:{p:[-53.9,2.03,44.8],t:[-58.35,1.78,35.31],fov:65,mode:'night'},
  wayfinding:{p:[34.16,1.64,10.86],t:[31.65,1.6,7.73],fov:63},
  canopy:{p:[56.7,2.24,-40.0],t:[63.2,1.97,-49.65],fov:62},
  wide:{p:[28,21.2,31],t:[0,4.4,-12.0],fov:58},
  top:{p:[0,152,-10],t:[0,0,-10],fov:58,rotation:0},
  facade:{p:[-17,7.5,13],t:[1,5.3,-26],fov:57},
  eye:{p:[-5.5,1.68,14.7],t:[-.1,4.7,-24.1],fov:65},
  corridor:{p:[-20.6,5.43,-24.01],t:[12.6,5.30,-25.21],fov:73,level:2},
  classroom:{p:[1.27,5.54,-27.06],t:[4.52,5.06,-33.48],fov:72,level:2},
  stair:{p:[-30.95,2.01,-26.97],t:[-30.19,2.96,-32.16],fov:72,level:1},
  stairEast:{p:[31.13,2.01,-26.97],t:[30.24,2.96,-32.16],fov:72,level:1},
  computer:{p:[1.57,9.11,-27.01],t:[5.1,8.65,-33.36],fov:73,level:3},
  teachers:{p:[-7.52,5.53,-27.02],t:[-4.3,5.16,-33.4],fov:72,level:2},
  gate:{p:[3.4,2.8,66.2],t:[0,2.33,57.8],fov:62},
  night:{p:[-15.8,8.9,23],t:[-.7,4.6,-18.2],fov:61,mode:'night'},
};

Object.assign(shots,{"top": {"p": [0, 249, 0], "t": [0, 0, 0], "fov": 60, "mode": "day"}, "campus": {"p": [115, 160, 173], "t": [0, 1, 0], "fov": 62, "mode": "day"}, "rearCampus": {"p": [-90, 128, -157], "t": [0, 0, -7], "fov": 63, "mode": "day"}, "night": {"p": [112, 120, 150], "t": [0, 2, -4], "fov": 65, "mode": "night"}, "hall": {"p": [61, 12, -32], "t": [84, 2, -54], "fov": 60, "mode": "day"}, "hallInside": {"p": [69, 2.38, -50], "t": [80, 1.5, -69], "fov": 68, "mode": "day"}, "technical": {"p": [-98, 1.72, -100], "t": [-92, 1, -106], "fov": 65, "mode": "day"}, "canteen": {"p": [66, 2.4, 31.7], "t": [75, 1.24, 19], "fov": 65, "mode": "day"}, "studentParking": {"p": [-52, 7, 115], "t": [-82, 1, 103], "fov": 64, "mode": "day"}, "library": {"p": [-96, 1.7, 32], "t": [-85, 1.4, 15], "fov": 66, "mode": "day"}, "lab": {"p": [92.8, 5.43, -7.2], "t": [74, 4.9, -10.5], "fov": 70, "mode": "day"}, "gym": {"p": [66, 2, -89], "t": [91, 1.6, -105], "fov": 74, "mode": "day"}, "sports": {"p": [22, 20, -62], "t": [-9, 0, -95], "fov": 69, "mode": "day"}, "gate": {"p": [3.2, 2.8, 126], "t": [0, 2.65, 117], "fov": 62, "mode": "day"}, "sideGate": {"p": [117.5, 1.69, -20.22], "t": [124.68, 2.13, -23.02], "fov": 61, "mode": "day"}, "admin": {"p": [37, 19, 98], "t": [75, 4, 61], "fov": 68, "mode": "day"}, "west": {"p": [-26, 13, 33], "t": [-46, 5, -7], "fov": 67, "mode": "day"}, "rescue": {"p": [-105, 1.78, -71], "t": [-100, 1.1, -77], "fov": 65, "mode": "day"}, "canopy": {"p": [-21, 4.6, -110], "t": [-3, 1.6, -116], "fov": 70, "mode": "day"}, "wayfinding": {"p": [32, 4, 20], "t": [39, 2, 13], "fov": 65, "mode": "day"}});
for(const id of ['garden','gardenNight','gardenRoof','cutaway'])for(const v of [shots[id].p,shots[id].t]){v[0]-=20;v[2]-=67;}
shots.breaker={p:[-81.05,1.64,-106.2],t:[-79.1,1.43,-106.84],fov:53};
shots.evening={...shots.wide,mode:'dusk'};
shots.street={p:[-23,5,148],t:[14,6,125],fov:77,mode:'day'};
shots.skyCampus={p:[-42,9,70],t:[-7,22,-23],fov:68,mode:'day'};
shots.moonCourtyard={p:[-9,1.72,41],t:[-5,2.7,-13],fov:64,mode:'night'};
shots.entryNight={p:[-3,1.64,112],t:[-.9,1.2,94],fov:65,mode:'night'};
async function preview(){
  const scene=new T.Scene();
  const mobile=matchMedia('(pointer: coarse), (max-width: 650px)').matches;
  const initialQuality=phaseUI?loadSettings().quality:'high';
  const startsLow=initialQuality==='low';
  const startsSimple=['low','medium','auto'].includes(initialQuality);
  const antialias=!startsLow&&(!mobile||initialQuality==='high'||initialQuality==='ultra');
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{antialias,powerPreference:'high-performance'});
  if(!context)
    throw new Error('Trình duyệt chưa mở được WebGL 2. Hãy thử mở game trực tiếp bằng Safari hoặc Chrome.');
  const renderer=new T.WebGLRenderer({canvas,context,antialias,powerPreference:'high-performance'});
  renderer.domElement.setAttribute('aria-label','Khu mẫu 3D trường THPT Nguyễn Trãi');
  renderer.setPixelRatio(capture?1.22:Math.min(devicePixelRatio,mobile?1.35:2));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  viewport.appendChild(renderer.domElement);
  const camera=new T.PerspectiveCamera(60,1,.05,620);
  const orbit=new OrbitControls(camera,renderer.domElement);
  orbit.target.set(0,0,0);
  orbit.maxDistance=450;
  orbit.minDistance=.55;
  orbit.maxPolarAngle=Math.PI*.74;
  orbit.enableDamping=!capture;
  orbit.dampingFactor=.11;
  const backdrop=new T.Mesh(
    new T.SphereGeometry(140,32,18),
    new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      uniforms:{
        top:{value:new T.Color()},horizon:{value:new T.Color()},cloud:{value:new T.Color()},cloudAmount:{value:.2}, drift:{value:0}, keyDir:{value:new T.Vector3()}, keyGlow:{value:new T.Color()}, nightMix:{value:0}, moonDir:{value:moonDirection},
      },
      vertexShader:`varying vec3 dir;
        void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader:skyFragment
    })
  );
  const lightSky=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:backdrop.material.uniforms,
    vertexShader:backdrop.material.vertexShader,
    fragmentShader:`uniform vec3 top;
      uniform vec3 horizon;
      varying vec3 dir;
      void main(){
        float height=clamp(normalize(dir).y,0.0,1.0);
        gl_FragColor=vec4(mix(horizon,top,smoothstep(0.0,0.63,height)),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const detailedSky=backdrop.material;
  backdrop.renderOrder=-10;
  backdrop.frustumCulled=false;
  scene.add(backdrop);
  document.querySelector('#quality').onchange=e=>{
    const low=e.target.value==='low';
    renderer.setPixelRatio(low?1:Math.min(devicePixelRatio,mobile?1.45:2));
    renderer.shadowMap.enabled=!low;renderer.setSize(viewport.clientWidth,viewport.clientHeight);
    renderer.shadowMap.needsUpdate=true;
  };
  const terrain=new T.Mesh(new T.PlaneGeometry(650,650),new T.MeshStandardMaterial({color:0x58604a,roughness:1}));
  terrain.rotation.x=-Math.PI/2;
  terrain.position.y=-1.46;
  terrain.receiveShadow=true;
  scene.add(terrain);
  arrival?.set(1);
  const effects=campusEffects(renderer,query);
  const map=await loadMap(scene,{
    reflection:effects.reflection,atmosphere:!effects.off.has('air'),
    chunks:[],
    shadowSize:mobile&&!capture?1024:2048,
    shadowExtent:mobile&&!capture?48:72,
    textureResolution:mobile?512:1024,
    simple:startsSimple,
    anisotropy:Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?8:16),
  });
  let level='all', view='campus', preset='day', active=true,game=null,gameUI=null,exploration=null;
  let graphics=null,fps=0,displayFps=0,previousFrame=0,previousRender=0,renderScale=1,lowFpsTime=0,highFpsTime=0;
  const pacer=new FramePacer();
  pacer.reset('max');
  let profile=profiles.medium;
  let shadowsWanted=true,foliageWanted=true,shadowLevel=0;
  let chunkStreamDirty=true,shadowDue=0;
  const basePropViewDistance=mobile?23:34;
  let propViewDistance=basePropViewDistance;
  function applyPixelRatio(){
    if(!graphics)return;
    const caps={low:.70,medium:.85,high:mobile?1.24:1.45,ultra:mobile?1.45:1.72,custom:mobile?1.1:1.4,auto:.85};
    const cap=caps[graphics.quality]??caps.auto;
    const supersample=graphics.quality==='ultra'?1.28:graphics.quality==='high'?1.15:1;
    const ratio=Math.min(devicePixelRatio*supersample,cap)*graphics.resolution/100*renderScale;
    renderer.setPixelRatio(Math.max(.55,ratio));
  }
  let foliageThrottled=false;
  function syncFoliageBudget(){
    const next=mobile&&(foliageThrottled?renderScale<.94:renderScale<.84);
    if(next===foliageThrottled)return;
    foliageThrottled=next;
    map.setFoliageVisible(foliageWanted&&!foliageThrottled);
    nextFoliageLod=0;
  }
  function applyQuality(){
    const shadows=shadowsWanted&&!effects.off.has('shadows');
    renderer.shadowMap.enabled=shadows;
    renderer.shadowMap.autoUpdate=false;
    map.setFoliageVisible(foliageWanted&&!foliageThrottled);
    const quality=graphics?.quality==='auto'?'medium':graphics?.quality;
    const simple=profile.detail===0;
    const surfaceDetail=profile.detail;
    map.setEnvironmentQuality(profile.wind,Math.min(({low:1,medium:4,high:16})[graphics?.textureDetail]??profile.filter,renderer.capabilities.getMaxAnisotropy()));
    map.setSurfaceDetail(surfaceDetail);
    map.setSolarShadows(shadows?shadowLevel:0,renderer.capabilities.maxTextureSize,mobile);
    nextFoliageLod=0;
    game?.setVisualQuality(surfaceDetail,renderer.capabilities.getMaxAnisotropy());
    backdrop.material=simple?lightSky:detailedSky;
    map.setSimpleMaterials(simple);
    game?.setDetail(quality==='low'?'low':'full');
    const qualityCut=quality==='low'?12:quality==='medium'?7:0;
    propViewDistance=Math.max(mobile?14:20,basePropViewDistance-qualityCut);
    if(shadows)renderer.shadowMap.needsUpdate=true;
    shadowDue=0;
  }
  function setGraphics(settings){
    const previous=graphics;
    graphics=settings;
    if(!previous||previous.frameLimit!==settings.frameLimit){
      pacer.reset(settings.frameLimit);
      previousRender=0;displayFps=0;fps=0;previousFrame=0;sampleStart=0;
    }
    const changed=['quality','resolution','shadowQuality','shadows','textureDetail','chunkRadius','foliage','distanceDetail','adaptive','device']
      .some(key=>previous?.[key]!==settings[key]);
    if(previous&&!changed)return;
    renderScale=1;foliageThrottled=false;lowFpsTime=0;highFpsTime=0;
    const quality=settings.quality==='auto'?'medium':settings.quality;
    profile=profiles[quality]??profiles.high;
    shadowLevel=({off:0,low:1,medium:2,high:3})[settings.shadowQuality]??(settings.shadows===false?0:profile.shadow);
    shadowsWanted=shadowLevel>0;
    foliageWanted=settings.foliage!==false;
    applyPixelRatio();
    applyQuality();
    chunkStreamDirty=true;
    resize();
  }
  const gameMode=!exploreMode&&query.get('game')==='1';
  const debug=new T.Group();
  debug.name='preview.debug';
  scene.add(debug);
  const boxLines=new T.EdgesGeometry(new T.BoxGeometry(1,1,1));
  const linesMaterial=new T.LineBasicMaterial({color:0x92e3ff,transparent:true,opacity:.66,depthTest:false});
  const boundsMaterial=new T.LineBasicMaterial({color:0xffc67b,transparent:true,opacity:.8,depthTest:false});
  const navMaterial=new T.LineBasicMaterial({color:0x7cffa1,transparent:true,opacity:.9,depthTest:false});
  const anchorsMaterial=new T.MeshBasicMaterial({color:0xffc065,depthTest:false});
  const navNodeMaterial=new T.MeshBasicMaterial({color:0x7cffa1,depthTest:false});
  const pointGeometry=new T.SphereGeometry(.127,8,5);
  const debugLineGeometry=new Set();
  const chunkInfo=new Map(map.getChunks().map(c=>[c.id,c]));
  const walker=attachWalker(map,camera,orbit,renderer.domElement,()=>{if(game?.active){walker.start();game.pause();return;}showPanel(!mobile);setView('gate');});
  const albums=phaseUI?addAlbums(map,walker):null;
  const interiors=new Map(map.getChunks().filter(x=>x.interior||x.id.endsWith('.interior')||x.id==='A.11A2')
    .map(info=>[info.id,new T.Box3(...info.bounds.map(v=>new T.Vector3(...v)))]));
  const floorCutoff=7.8;
  const grid=await fetch('../map/grid.json').then(r=>r.json());
  const jobs=new Map(),queued=new Map(),requiredExterior=new Set(['site.ground','site.edge','site.circulation','campus.perimeter','site.gate']);
  let lastCell=-1,nearby=new Set(),previousPosition=new T.Vector3(Infinity,Infinity,Infinity);
  let streamCell=-1,streamScanAt=0,loadStartAt=-1e9,wantedExteriorCount=0;
  let streamYaw=0,streamScannedAt=-Infinity;
  const lastStreamPosition=new T.Vector3(),motion=new T.Vector3(),nextStreamPosition=new T.Vector3();
  const lastWanted=new Map(),retryAt=new Map(),prefetchRooms=new Set();
  const streamForward=new T.Vector3(),maxLoadJobs=mobile?1:2,loadCooldown=mobile?150:70;
  const runtimeChunkRadius=()=>{
    const requested=Math.min(8,Number(graphics?.chunkRadius??(mobile?2:3)));
    return Math.max(1,Math.min(requested,renderScale<.75?(mobile?3:5):8));
  };
  const chunkRoot=id=>map.getChunkRoot(id);
  function requestChunk(id,priority){
    if(!id||chunkRoot(id)||jobs.has(id)||(retryAt.get(id)??0)>performance.now())return;
    queued.set(id,priority);
  }
  function pumpLoads(now,force=false){
    if(jobs.size>=maxLoadJobs)return false;
    if(!force&&now-loadStartAt<loadCooldown)return false;
    let best=null,bestPriority=Infinity;
    for(const [id,priority] of queued){
      if(chunkRoot(id)||jobs.has(id)){queued.delete(id);continue;}
      if(priority<bestPriority){best=id;bestPriority=priority;}
    }
    if(!best)return false;
    queued.delete(best);loadStartAt=now;
    const job=map.loadChunk(best).then(group=>{
      if(group){
        const bounds=interiors.get(best),p=camera.position;
        group.visible=visibleChunk(best)&&(!bounds||(bounds.distanceToPoint(p)<propViewDistance&&p.y<bounds.max.y+floorCutoff));
        retryAt.delete(best);
        shadowDue=0;
        if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
      }
      return group;
    }).catch(error=>{
      retryAt.set(best,performance.now()+2500);
      console.warn('Không tải được vùng bản đồ',best,error);
      return null;
    }).finally(()=>jobs.delete(best));
    jobs.set(best,job);
    return true;
  }
  function scanChunkWindow(now){
    const p=camera.position,cell=cellOf(p.x,p.z),radius=runtimeChunkRadius();
    chunkStreamDirty=false;streamCell=cell;
    streamYaw=walker.yaw;
    // Estimate walking direction separately from look direction so strafing can prefetch.
    const interval=(now-streamScannedAt)*.001;
    motion.subVectors(p,lastStreamPosition).setY(0);
    const motionDistance=motion.length();
    const speed=interval>.01&&motionDistance<=interval*8+1?motionDistance/interval:0;
    lastStreamPosition.copy(p);streamScannedAt=now;
    const wanted=new Set(requiredExterior);
    const low=graphics?.quality==='low';
    const balanced=['medium','auto'].includes(graphics?.quality);
    const decorationRange=low?(mobile?16:21):balanced?(mobile?26:33):45;
    const closeEnough=(info,range)=>{
      const [a,b]=info.bounds;
      const dx=Math.max(a[0]-p.x,0,p.x-b[0]),dz=Math.max(a[2]-p.z,0,p.z-b[2]);
      return dx*dx+dz*dz<=range*range;
    };
    prefetchRooms.clear();
    const addWindow=(center,steps)=>{
      const row=Math.floor(center/25),col=center%25;
      for(let r=Math.max(0,row-steps);r<=Math.min(24,row+steps);r++)
        for(let c=Math.max(0,col-steps);c<=Math.min(24,col+steps);c++)
          for(const id of grid.cells[r*25+c]){
            const info=chunkInfo.get(id);
            if(!interiors.has(id)&&(!info.detail||closeEnough(info,decorationRange)))wanted.add(id);
          }
    };
    addWindow(cell,radius);
    camera.getWorldDirection(streamForward);
    if(walker.active){
      // Use horizontal heading even when looking down at a step or up at a ceiling.
      streamForward.set(-Math.sin(walker.yaw),0,-Math.cos(walker.yaw));
      addWindow(cellOf(p.x+streamForward.x*16,p.z+streamForward.z*16),1);
      const upper=grid.cells[cellOf(p.x+streamForward.x*8,p.z+streamForward.z*8)];
      for(const id of upper){
        const bounds=interiors.get(id);
        if(bounds&&bounds.distanceToPoint(p)<propViewDistance+4&&p.y>=bounds.min.y-3.85&&p.y<=bounds.max.y+4)
          prefetchRooms.add(id);
      }
      if(speed>2.1&&motionDistance>.6){
        nextStreamPosition.copy(p).addScaledVector(motion,Math.min(19,8+speed*1.25)/motionDistance);
        addWindow(cellOf(nextStreamPosition.x,nextStreamPosition.z),1);
      }else nextStreamPosition.copy(p);
      // Keep large landmarks visible past the detail window. Three.js still culls offscreen meshes.
      if(!low&&radius>=3)addWindow(cellOf(p.x+streamForward.x*32,p.z+streamForward.z*32),1);
      const horizon=graphics?.distanceDetail?(mobile?100:145):low?(mobile?41:52):balanced?(mobile?52:70):(mobile?60:graphics?.quality==='ultra'?97:84);
      for(const info of chunkInfo.values()){
        if(!interiors.has(info.id)&&closeEnough(info,info.detail?decorationRange:horizon))wanted.add(info.id);
      }
    }else{
      for(const id of chunkInfo.keys())if(!interiors.has(id))wanted.add(id);
    }
    wantedExteriorCount=wanted.size;
    for(const id of wanted)lastWanted.set(id,now);
    for(const id of [...queued.keys()]){
      if(!interiors.has(id)&&!wanted.has(id))queued.delete(id);
    }
    for(const id of wanted){
      const info=chunkInfo.get(id);
      if(!info||interiors.has(id))continue;
      const [a,b]=info.bounds,cx=(a[0]+b[0])*.5,cz=(a[2]+b[2])*.5;
      let priority=requiredExterior.has(id)?-1:Math.hypot(Math.max(a[0]-p.x,0,p.x-b[0]),Math.max(a[2]-p.z,0,p.z-b[2]));
      if(priority>=0){
        const lead=walker.active&&speed>2.1&&motionDistance>.6
          ?Math.hypot(Math.max(a[0]-nextStreamPosition.x,0,nextStreamPosition.x-b[0]),Math.max(a[2]-nextStreamPosition.z,0,nextStreamPosition.z-b[2]))
          :priority;
        priority=Math.min(priority,lead+3);
        priority-=Math.min(priority*.6,Math.max(0,(cx-p.x)*streamForward.x+(cz-p.z)*streamForward.z)*.36);
      }
      requestChunk(id,priority+(info.detail?18:0));
    }
    // Chỉ gỡ tối đa vài vùng mỗi lần quét để tránh khựng do dispose hàng loạt.
    let unloaded=0;
    const unloadBudget=mobile?4:7;
    for(const id of map.getLoadedChunks()){
      if(unloaded>=unloadBudget)break;
      if(interiors.has(id)||wanted.has(id)||now-(lastWanted.get(id)??-Infinity)<1800)continue;
      const info=chunkInfo.get(id);
      if(!info)continue;
      const [a,b]=info.bounds,margin=(radius+2)*10;
      if(p.x<a[0]-margin||p.x>b[0]+margin||p.z<a[2]-margin||p.z>b[2]+margin){
        if(map.unloadChunk(id)){unloaded++;shadowDue=0;}
      }
    }
  }
  function updateStreaming(now){
    const turned=walker.active&&now-streamScannedAt>=180&&Math.cos(walker.yaw-streamYaw)<.866;
    const rescan=chunkStreamDirty||turned||cellOf(camera.position.x,camera.position.z)!==streamCell||now>=streamScanAt;
    if(rescan){
      streamScanAt=now+650;
      scanChunkWindow(now);
    }
    updateRoomDetail(rescan);
    pumpLoads(now);
  }
  function updateRoomDetail(force=false){
    const p=camera.position,cell=cellOf(p.x,p.z);
    if(!force&&previousPosition.distanceToSquared(p)<.4)return;
    previousPosition.copy(p);
    if(cell!==lastCell){
      nearby=new Set();lastCell=cell;
      for(let row=Math.max(0,Math.floor(cell/25)-5);row<=Math.min(24,Math.floor(cell/25)+5);row++)
        for(let col=Math.max(0,cell%25-5);col<=Math.min(24,cell%25+5);col++)
          for(const id of grid.cells[row*25+col])if(interiors.has(id))nearby.add(id);
    }
    const candidates=new Set(nearby);
    for(const id of map.getLoadedChunks())if(interiors.has(id))candidates.add(id);
    for(const id of queued.keys())if(interiors.has(id))candidates.add(id);
    for(const id of prefetchRooms)candidates.add(id);
    for(const id of candidates){
      const box=interiors.get(id);
      const distance=nearby.has(id)?box.distanceToPoint(p):Infinity;
      const group=chunkRoot(id);
      const allowed=visibleChunk(id);
      const visible=allowed&&distance<propViewDistance&&p.y<box.max.y+floorCutoff;
      if(group){
        const show=visible||(group.visible&&allowed&&distance<propViewDistance+3&&p.y<box.max.y+floorCutoff+1);
        if(show!==group.visible){group.visible=show;shadowDue=0;}
        if(distance>propViewDistance+11&&map.unloadChunk(id))shadowDue=0;
      }else if(visible||(allowed&&prefetchRooms.has(id))){
        requestChunk(id,visible?distance+.01:12+box.distanceToPoint(p));
      }else{
        queued.delete(id);
      }
    }
  }
  async function ensureInterior(){
    updateRoomDetail(true);
    for(let guard=0;guard<240;guard++){
      if(!jobs.size){
        if(!queued.size)break;
        pumpLoads(performance.now(),true);
        if(!jobs.size)break;
      }
      await Promise.all([...jobs.values()]);
    }
  }
  // Nạp sẵn các vùng nền (mặt đất, đường, tường bao, cổng) trước khi vào game
  // để người chơi không thấy khoảng trống trong vài giây đầu.
  async function warmBaseChunks(){
    for(const id of requiredExterior){
      if(map.getChunkRoot(id)){queued.delete(id);continue;}
      if(jobs.has(id)){
        try{await jobs.get(id);}catch{}
        if(map.getChunkRoot(id))continue;
      }
      queued.delete(id);
      try{await map.loadChunk(id);}
      catch(error){console.warn('Không tải được vùng nền',id,error);}
    }
    shadowDue=0;
    if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
  }
  let roofBeforeCutaway=null;
  function restoreRoofPreference(){
    if(roofBeforeCutaway===null) return;
    roofToggle.checked=roofBeforeCutaway;
    roofBeforeCutaway=null;
  }
  function visibleChunk(id){
    const d=chunkInfo.get(id);
    return (!d.level||level==='all'||d.level<=+level)
      && (!d.roof||(roofToggle.checked && level==='all'));
  }
  function updateDebug(){
    debug.clear();
    debugLineGeometry.forEach(g=>g.dispose());
    debugLineGeometry.clear();
    const addBox=(center,size,rot,material)=>{
      const o=new T.LineSegments(boxLines,material);
      o.renderOrder=20;
      o.position.set(...center);o.scale.set(...size);
      if(rot)o.rotation.set(...rot);
      debug.add(o);
    };
    const addLine=(points)=>{
      const g=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p).add(new T.Vector3(0,.07,0))));
      debugLineGeometry.add(g);
      const line=new T.Line(g,navMaterial);
      line.renderOrder=21;
      debug.add(line);
    };
    const addPoint=(p,mat)=>{
      const o=new T.Mesh(pointGeometry,mat);
      o.position.set(...p).y+=.13;
      o.renderOrder=22;
      debug.add(o);
    };
    if(document.querySelector('#collision').checked){
      for(const c of map.getColliders().filter(c=>visibleChunk(c.chunk))){
        if(c.shape==='box') addBox(c.center,c.size,c.rotationEuler,linesMaterial);
        else {
          const p=new T.Vector3(...c.from),q=new T.Vector3(...c.to);
          const d=q.clone().sub(p);
          addBox(p.clone().lerp(q,.5).toArray(),[c.width,.056,d.length()],[-Math.atan2(d.y,d.z),0,0],linesMaterial);
        }
      }
    }
    if(document.querySelector('#chunks').checked){
      for(const {bounds:[a,b]} of map.getChunks().filter(c=>visibleChunk(c.id))){
        addBox(a.map((x,i)=>(x+b[i])*.5),a.map((x,i)=>Math.max(.06,b[i]-x)),null,boundsMaterial);
      }
    }
    if(document.querySelector('#navigation').checked){
      const {nodes,links}=map.getNavigation();
      const visible=new Map(nodes.filter(n=>visibleChunk(n.chunk)).map(n=>[n.id,n]));
      for(const {from,to} of links){
        if(visible.has(from)&&visible.has(to)) addLine([visible.get(from).position,visible.get(to).position]);
      }
      for(const node of visible.values()) addPoint(node.position,navNodeMaterial);
      for(const anchor of map.getAnchors().filter(a=>visibleChunk(a.chunk))) addPoint(anchor.position,anchorsMaterial);
    }
  }
  function pressed(selector,value){
    for(const button of document.querySelectorAll(selector)){
      button.setAttribute('aria-pressed',String(Object.values(button.dataset)[0]===value));
    }
  }
  function visibility(){
    roofNote.hidden=roofBeforeCutaway===null;
    map.setRoofVisible(roofToggle.checked&&level==='all');
    for(const c of map.getChunks()){
      const group=map.getChunkRoot(c.id);
      if(group) group.visible=visibleChunk(c.id);
    }
    renderer.shadowMap.needsUpdate=true;
    updateRoomDetail(true);
    updateDebug();
  }
  function setLevel(value,move=true){
    level=String(value);
    pressed('#levels button',level);
    if(move){
      if(level==='all') setView('campus',false);
      else {
        restoreRoofPreference();
        const yy=map.layout.buildingA.levelYs[+level-1];
        camera.position.set(-22,yy+1.67,-23.84);
        orbit.target.set(17,yy+1.44,-25.05);
        camera.fov=72;
        camera.updateProjectionMatrix();
        orbit.update();
      }
    }
    visibility();
  }
  const clockInput=document.querySelector('#campus-time');
  const clockText=document.querySelector('#campus-time-label');
  const autoButton=document.querySelector('#campus-auto');
  const powerText=document.querySelector('#power-state');
  const walkPower=document.querySelector('#walk-power');
  const tripButton=document.querySelector('#trip-power');
  const breakerButton=document.querySelector('#reset-breaker');
  const flashButton=document.querySelector('#flashlight');
  let clock=map.getLightingState(),skyHour=-1,auto=false,previousTime=null,playHour=hours.day;
  let mapLightRevision=0,flashEnabled=false;
  const flash=new T.SpotLight(0xfff1d5,0,beamRange,beamHalfAngle,.52,1.35);
  flash.name='preview.flashlight';
  // Keep one non-shadowed spotlight in the light list when off to avoid shader recompile.
  flash.castShadow=false;
  scene.add(flash,flash.target);
  const ahead=new T.Vector3();
  let outage=0;
  const flashPose=new T.Vector3(Infinity,Infinity,Infinity),flashAim=new T.Vector3();
  let flashShadowDue=0;
  const breaker=map.getAnchor('Campus_MainBreaker')?.position;
  function setFlash(value){
    if(value&&game&&!game.canFlash())return false;
    flashEnabled=Boolean(value);
    if(!flashEnabled)flash.intensity=0;
    flashButton.setAttribute('aria-pressed',String(flashEnabled));
    document.querySelector('#walk-flash').setAttribute('aria-pressed',String(flashEnabled));
    return flashEnabled;
  }
  function toggleFlash(){setFlash(!flashEnabled);game?.savePowerState();}
  function updateFlash(){
    if(!flashEnabled)return;
    camera.getWorldDirection(ahead);
    flash.position.copy(camera.position).addScaledVector(ahead,.13);
    flash.target.position.copy(camera.position).addScaledVector(ahead,9);
    const profile=flashlightProfile(game?.state.battery??100,game?.reserveLight);
    flash.intensity=profile.intensity;
    flash.distance=profile.distance;
  }
  function setAuto(value){
    auto=value;previousTime=null;
    if(auto)playHour=map.getTime();
    autoButton.textContent=auto?'Tạm dừng thời gian':'Chạy từ sáng đến tối';
    autoButton.setAttribute('aria-pressed',String(auto));
  }
  function setTime(value){
    if(!map.setTime(value))return;
    const hour=map.getTime();
    if(hour===skyHour)return;
    skyHour=hour;clock=map.getLightingState();mapLightRevision++;
    const u=backdrop.material.uniforms;
    u.top.value.copy(clock.sky);u.horizon.value.copy(clock.horizon);u.cloud.value.copy(clock.cloud);
    u.cloudAmount.value=T.MathUtils.lerp(.66,.46,clock.night);
    u.keyDir.value.copy(clock.direction);u.keyGlow.value.copy(clock.key);u.nightMix.value=clock.night;
    const minute=Math.round(hour*60);
    clockText.textContent=`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
    clockInput.value=String(hour);
    scene.fog=new T.Fog(clock.fog,47-18*clock.night,197-65*clock.night);
    renderer.toneMappingExposure=1+.05*clock.night;
    renderer.shadowMap.needsUpdate=true;
  }
  function setLighting(value){
    preset=value;setAuto(false);playHour=hours[value];setTime(playHour);
    pressed('#lighting button',value);
  }
  function refreshPower(){
    const on=map.hasPower(), near=breaker&&Math.hypot(camera.position.x-breaker[0],camera.position.z-breaker[2])<2.9&&Math.abs(camera.position.y-breaker[1]-playerMovement.eyeHeight)<1.3;
    const description=map.power.mode===PowerMode.REPAIRING?'Đang khôi phục nguồn'
      :map.power.mode===PowerMode.PARTIAL_OUTAGE?'Mất điện cục bộ'
      :map.power.mode===PowerMode.RESTORED?'Đã khôi phục nguồn'
      :on?'Có điện':near?'Mất điện · Có thể gạt cầu dao':'Mất điện toàn trường · Đến trạm kỹ thuật';
    if(powerText.textContent!==description)powerText.textContent=description;
    const local=map.hasPowerAt(camera.position.x,camera.position.z);
    const short=map.power.mode===PowerMode.REPAIRING?'Đang khôi phục nguồn':local?'Khu này có điện':'Khu này mất điện';
    if(walkPower.textContent!==short)walkPower.textContent=short;
    tripButton.disabled=!on;
    breakerButton.disabled=on||!near;
    document.querySelector('#walk-breaker').disabled=on||!near;
    document.querySelector('#walk-trip').disabled=!on;
  }
  function setPower(on){
    map.setPower(on);mapLightRevision++;refreshPower();
  }
  function useBreaker(){
    if(game?.active){game.interact();return;}
    refreshPower();
    if(!breakerButton.disabled)setPower(true);
  }
  flashButton.onclick=toggleFlash;tripButton.onclick=()=>setPower(false);breakerButton.onclick=useBreaker;
  document.querySelector('#walk-flash').onclick=toggleFlash;
  document.querySelector('#walk-breaker').onclick=useBreaker;
  document.querySelector('#walk-trip').onclick=()=>setPower(false);
  document.querySelector('#walk-night').onclick=()=>setLighting(map.getTime()>19?'day':'night');
  addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    if(phaseUI&&((!exploreMode&&!game?.active)||walker.blocked||document.documentElement.classList.contains('ncx-mobile')))return;
    if(e.code==='KeyF')toggleFlash();
    if(e.code==='KeyG'&&!exploreMode)useBreaker();
  });
  clockInput.oninput=()=>{setAuto(false);playHour=Number(clockInput.value);setTime(playHour);};
  autoButton.onclick=()=>{
    if(auto){setAuto(false);return;}
    if(playHour>=22||playHour===hours.day)playHour=8;
    setTime(playHour);setAuto(true);
  };
  function setView(value,adjustLevel=true){
    if(walker.active)walker.stop();
    const shot=shots[value];
    if(!shot) return;
    if(value==='cutaway'&&roofBeforeCutaway===null){
      roofBeforeCutaway=roofToggle.checked;
      roofToggle.checked=false;
    } else if(value!=='cutaway'){
      restoreRoofPreference();
    }
    view=value;
    if(adjustLevel) setLevel('all',false);
    if(shot.mode&&!auto&&skyHour<0) setLighting(shot.mode);
    const p=shot.p.slice();
    if(mobile&&!capture && (value==='wide'||value==='facade')) p[2]+=18;
    camera.position.set(...p);
    camera.fov=shot.fov+(mobile&&!capture&&value!=='top'?8:0);
    orbit.target.set(...shot.t);
    if(value==='top') orbit.target.z-=.005;
    camera.updateProjectionMatrix();
    orbit.update();
    pressed('#views button',value);
  }
  const cameraFarLimits=mobile?{low:110,medium:146,high:192,ultra:285}:{low:145,medium:175,high:242,ultra:350};
  function updateDepthRange(){
    const near=walker.active?.075:Math.max(.055,camera.position.distanceTo(orbit.target)*.0055);
    const quality=graphics?.quality==='auto'?'medium':graphics?.quality==='custom'?'high':graphics?.quality;
    const far=walker.active?(graphics?.distanceDetail?(mobile?250:380):cameraFarLimits[quality]??620):620;
    if(Math.abs(near-camera.near)<.008&&camera.far===far) return;
    camera.near=near;camera.far=far;
    camera.updateProjectionMatrix();
  }
  function resize(){
    const width=viewport.clientWidth,height=viewport.clientHeight;
    if(!width||!height)return;
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  let lightCell=-1,lightMode=-1,lightChunks=-1,lightBand=-1,lightPower=-1;
  const lampPosition=new T.Vector3(),lastLampView=new T.Vector3(Infinity,Infinity,Infinity);
  const nearestLamps=Array(6),lampDistances=new Float64Array(6);
  function budgetLights(){
    const p=camera.position,cell=cellOf(p.x,p.z),band=Math.floor(p.y/2);
    const cheap=graphics?.quality==='low';
    const balanced=['medium','auto'].includes(graphics?.quality);
    const budget=cheap?1:balanced?(mobile?2:3):mobile?3:6;
    const revision=map.getChunkRevision();
    if(cell===lightCell&&lightMode===mapLightRevision&&lightPower===map.power.revision&&revision===lightChunks&&band===lightBand&&budget===budgetLights.previous&&lastLampView.distanceToSquared(p)<4)return;
    lightCell=cell;lightMode=mapLightRevision;lightPower=map.power.revision;lightChunks=revision;lightBand=band;budgetLights.previous=budget;
    lastLampView.copy(p);
    nearestLamps.fill(null);lampDistances.fill(Infinity);
    for(const lamp of map.getLocalLights()){
      lamp.visible=false;
      if(lamp.intensity<=.03)continue;
      lamp.getWorldPosition(lampPosition);
      const gap=lampPosition.distanceToSquared(p);
      if(gap>=2500||Math.abs(lampPosition.y-p.y)>=3.3||gap>=lampDistances[budget-1])continue;
      let slot=budget-1;
      while(slot>0&&gap<lampDistances[slot-1]){
        nearestLamps[slot]=nearestLamps[slot-1];
        lampDistances[slot]=lampDistances[slot-1];
        slot--;
      }
      nearestLamps[slot]=lamp;lampDistances[slot]=gap;
    }
    for(let i=0;i<budget&&nearestLamps[i];i++)nearestLamps[i].visible=true;
  }
  const rainPoints=new Float32Array(96*6);
  const rainGeometry=new T.BufferGeometry();
  const rainAttribute=new T.BufferAttribute(rainPoints,3).setUsage(T.DynamicDrawUsage);
  rainGeometry.setAttribute('position',rainAttribute);
  const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xb9ccdb,transparent:true,opacity:.32,depthWrite:false}));
  rain.frustumCulled=false;rain.visible=false;
  scene.add(rain);
  let nextRain=0,surfaceWetness=0;
  function updateRain(time,context){
    rain.visible=game?.weather==='rain'&&context.interior<.35;
    if(!rain.visible||time<nextRain)return;
    const dropCount=graphics?.quality==='low'?36:['medium','auto'].includes(graphics?.quality)?60:96;
    rainGeometry.setDrawRange(0,dropCount*2);
    nextRain=time+.05;
    rain.position.copy(camera.position);
    for(let i=0;i<dropCount;i++){
      const x=(i*1.618%1-.5)*27,z=(i*.4142%1-.5)*27,y=((i*.723-time*1.8)%1+1)%1*9-3;
      const offset=i*6;
      rainPoints[offset]=x; rainPoints[offset+1]=y; rainPoints[offset+2]=z;
      rainPoints[offset+3]=x-.10; rainPoints[offset+4]=y+.48; rainPoints[offset+5]=z+.025;
    }
    rainAttribute.needsUpdate=true;
  }
  let visualTime=null,roomDarkness=0,nextPowerUi=0,nextFoliageLod=0;
  let lastStepPosition=null,stride=0;
  function simulate(time){
    if(walker.active){
      const {x,y,z}=walker.position;
      walker.update(time);
      const p=walker.position,moved=Math.hypot(p.x-x,p.z-z);
      if(!walker.blocked&&moved<1.3&&Math.abs(p.y-y)<.55){
        if(lastStepPosition&&Math.hypot(x-lastStepPosition.x,z-lastStepPosition.z)>1.3)stride=0;
        stride+=moved;
        const interval=walker.sprinting?1.3:1.12;
        if(stride>=interval){stride%=interval;effect(walker.sprinting?'run':'step');}
      }else stride=0;
      lastStepPosition??={};lastStepPosition.x=p.x;lastStepPosition.z=p.z;
    }
    tickAudio();
    const timing=graphics?.profileDisplay&&game;
    if(timing)game.routes.pathMs=0;
    const start=timing?performance.now():0;
    game?.update(time);
    if(timing)gameMs=performance.now()-start;
  }
  const shadowLook=new T.Vector3();
  function draw(time,stepSimulation=true){
    albums?.update(time);
    const dt=visualTime===null?.08:Math.max(0,Math.min(.2,time-visualTime));
    visualTime=time;
    map.update(time);
    if(stepSimulation)simulate(time);
    if(!walker.active)orbit.update();
    updateDepthRange();
    if(graphics&&camera.fov!==graphics.fov){camera.fov=graphics.fov;camera.updateProjectionMatrix();}
    gameUI?.update(time,displayFps);
    updateStreaming(time*1000);
    if(time>=nextFoliageLod){
      nextFoliageLod=time+.33;
      const balanced=['medium','auto'].includes(graphics?.quality);
      const range=walker.active?(graphics?.quality==='low'?18:balanced?(mobile?23:32):mobile?33:53):Infinity;
      map.updateFoliageLod(camera.position.x,camera.position.z,range);
    }
    if(auto&&previousTime!==null&&(!exploreMode||!walker.blocked)){
      playHour+=Math.max(0,Math.min(.2,time-previousTime))*.20*(exploreMode?exploration.speed:1);
      playHour=exploreMode?playHour%24:Math.min(22,playHour);
      const step=Math.floor(playHour*60)/60;
      if(step!==skyHour)setTime(step);
      if(!exploreMode&&playHour>=22)setAuto(false);
    }
    previousTime=time;
    backdrop.material.uniforms.drift.value=time*.014;
    const altitude=Math.max(0,camera.position.y-17);
    scene.fog.near=T.MathUtils.lerp(47,29,clock.night)+altitude*T.MathUtils.lerp(1.45,1.70,clock.night);
    if(!walker.active)scene.fog.near+=altitude*.65;
    scene.fog.far=Math.max(scene.fog.near+155,T.MathUtils.lerp(197,132,clock.night)+altitude*T.MathUtils.lerp(.8,2.50,clock.night));
    if(camera.far<200){
      scene.fog.near=Math.min(scene.fog.near,camera.far*.40);
      scene.fog.far=Math.min(scene.fog.far,camera.far-5);
    }
    if(graphics?.distanceDetail){
      scene.fog.near=Math.max(scene.fog.near,Math.min(camera.far*.62,155));
      scene.fog.far=Math.max(scene.fog.far,camera.far-5);
    }
    const p=camera.position;
    const context=map.getPowerLighting(p.x,p.y,p.z);
    game?.updateGroundShading();
    updateRain(time,context);
    const raining=game?.weather==='rain';
    surfaceWetness=T.MathUtils.damp(surfaceWetness,raining?1:0,raining?.35:.16,dt);
    map.setSurfaceRain(surfaceWetness);
    outage=T.MathUtils.damp(outage,map.power.hasPower(context.zone)?0:1,18,dt);
    roomDarkness=T.MathUtils.damp(roomDarkness,context.interior,16,dt);
    updateFlash();
    const beam=flashEnabled?flash.distance:0;
    const visibility=outageView({outage,night:clock.night,interior:roomDarkness,window:context.window,beam});
    scene.fog.color.copy(clock.fog).lerp(visibility.color,visibility.weight);
    scene.fog.near=T.MathUtils.lerp(scene.fog.near,visibility.near,visibility.weight);
    scene.fog.far=T.MathUtils.lerp(scene.fog.far,visibility.far,visibility.weight);
    renderer.toneMappingExposure=1.05*(graphics?graphics.brightness/100:1);
    const beamShadow=flashEnabled&&!mobile&&graphics?.quality==='ultra'&&renderer.shadowMap.enabled;
    if(flash.castShadow!==beamShadow){
      flash.castShadow=beamShadow;flash.shadow.mapSize.setScalar(512);
      flash.shadow.bias=-.00055;flash.shadow.normalBias=.02;
      flash.shadow.autoUpdate=false;flashShadowDue=0;
      renderer.shadowMap.needsUpdate=true;
    }
    if(beamShadow&&time>=flashShadowDue&&(!flashShadowDue||flashPose.distanceToSquared(p)>.015||flashAim.dot(ahead)<.998)){
      flashShadowDue=time+.085;flashPose.copy(p);flashAim.copy(ahead);
      flash.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
    }
    if(time>=nextPowerUi){nextPowerUi=time+.2;refreshPower();}
    budgetLights();
    backdrop.position.copy(camera.position);
    backdrop.scale.setScalar(Math.min(1,camera.far/155));
    if(renderer.shadowMap.enabled&&time*1000>=shadowDue&&(shadowDue===0||walker.active&&!walker.blocked)){
      if(walker.active){
        camera.getWorldDirection(shadowLook);
        if(map.followSolarShadows(p,shadowLook,time))renderer.shadowMap.needsUpdate=true;
      }
      if(shadowDue===0||!walker.active)renderer.shadowMap.needsUpdate=true;
      const cadence=shadowLevel===3?(mobile?170:110):mobile?230:160;
      shadowDue=time*1000+cadence;
    }
    effects.render(map,scene,camera,time,graphics?profile.detail:0,context.interior>.45);
    return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,
      textures:renderer.info.memory.textures,chunks:map.getLoadedChunkCount(),view,level,preset};
  }
  let lastStats=-1,gameMs=0,peak=0,totalMs=0,frames=0;
  const gpuDebug=context.getExtension('WEBGL_debug_renderer_info');
  const backend=context.getParameter(gpuDebug?gpuDebug.UNMASKED_RENDERER_WEBGL:context.RENDERER);
  let sampleStart=0,rafCount=0,simCount=0,submits=0;
  const durations=[];
  const monitor=document.createElement('output');
  monitor.style.cssText='position:fixed;left:1vw;top:29%;z-index:90;background:#092027dd;color:#fff;padding:8px;max-width:95vw;overflow:hidden;font:11px monospace;white-space:pre;pointer-events:none';
  monitor.hidden=true;
  document.body.append(monitor);
  const aiMonitor=new URLSearchParams(location.search).has('aiDebug')?monitor.cloneNode():null;
  if(aiMonitor){aiMonitor.style.left='auto';aiMonitor.style.right='1vw';document.body.append(aiMonitor);}

  document.addEventListener('visibilitychange',()=>{
    previousRender=previousFrame=fps=displayFps=0;
    pacer.due=null;
    peak=totalMs=frames=sampleStart=0;
  });
  function frame(now,schedule=true){
    if(!active)return;
    if(schedule)requestAnimationFrame(frame);
    const frameMs=previousFrame?Math.min(250,now-previousFrame):0;
    if(frameMs>0)fps=1000/(fps?T.MathUtils.lerp(1000/fps,frameMs,.12):frameMs);
    previousFrame=now;
    if(graphics&&graphics.adaptive!==false){
      const target=pacer.interval?Math.min(60,1000/pacer.interval):60;
      if(fps&&fps<target*.80){lowFpsTime+=frameMs;highFpsTime=0;}
      else if(fps>target*.94){highFpsTime+=frameMs;lowFpsTime=Math.max(0,lowFpsTime-10);}
      else{lowFpsTime=Math.max(0,lowFpsTime-8);highFpsTime=Math.max(0,highFpsTime-8);}
      if(lowFpsTime>1600&&renderScale>Math.max(profile.minimum,60/graphics.resolution)){
        renderScale=Math.max(profile.minimum,60/graphics.resolution,renderScale-.05);lowFpsTime=0;applyPixelRatio();chunkStreamDirty=true;
      }else if(highFpsTime>5200&&renderScale<1){
        renderScale=Math.min(1,renderScale+.05);highFpsTime=0;applyPixelRatio();chunkStreamDirty=true;
      }
      syncFoliageBudget();
    }
    const time=now*.001;
    const measure=graphics?.profileDisplay;
    if(measure){
      if(!sampleStart){sampleStart=lastStats=now;rafCount=simCount=submits=0;durations.length=0;}
      rafCount++;
    }else sampleStart=0;
    simulate(time);
    if(measure&&walker.active&&!walker.blocked)simCount++;
    if(!pacer.ready(now))return;
    if(measure){submits++;if(previousRender)durations.push(now-previousRender);}
    if(previousRender&&now>previousRender){
      const ms=now-previousRender;
      displayFps=1000/(displayFps?T.MathUtils.lerp(1000/displayFps,ms,.12):ms);
      peak=Math.max(ms,peak);totalMs+=ms;frames++;
    }
    previousRender=now;
    const stats=draw(time,false);
    if(now-lastStats>420){
      metrics.textContent=`${stats.calls.toLocaleString('vi-VN')} draw calls · ${stats.triangles.toLocaleString('vi-VN')} tam giác`;
      if(aiMonitor&&game?.active){
        const debug=game.debug,decision=debug.strategy;
        const zones=Object.entries(decision.assignments).map(([id,entry])=>id+' '+entry.group).join(', ');
        const lead=decision.interception;
        aiMonitor.hidden=false;
        aiMonitor.textContent=[debug.ai,'Target '+(debug.namLead?[debug.namLead.x,debug.namLead.y,debug.namLead.z].map(v=>v?.toFixed(1)).join(', '):'—'),
          'Seen '+JSON.stringify(decision.sighting),'Heard '+JSON.stringify(decision.lastHeard),
          'Patrol '+zones,'Activity '+decision.activity.map(a=>a.source+' '+a.score.toFixed(1)).join(' / '),
          lead?'Intercept '+lead.id+' '+lead.confidence.toFixed(2)+' '+lead.path.join(' → '):''].join('\n');
      }
      monitor.hidden=!graphics?.profileDisplay;
      if(!monitor.hidden){
        let lights=0,casters=0;
        scene.traverseVisible(o=>{if(o.isLight&&o.intensity>0){lights++;if(o.castShadow&&renderer.shadowMap.enabled)casters++;}});
        const hz=1000/Math.max(1,now-sampleStart);
        durations.sort((a,b)=>a-b);
        const pct=f=>(durations[Math.floor(durations.length*f)]??0).toFixed(1);
        monitor.textContent=[
          graphics.frameLimit+' / cap '+(pacer.interval?Math.round(1000/pacer.interval):'OFF')+' · '+document.visibilityState,
          'RAF '+(rafCount*hz).toFixed(1)+' · sim '+(simCount*hz).toFixed(1)+' · submit '+(submits*hz).toFixed(1),
          'p50 '+pct(.5)+' p95 '+pct(.95)+' ms · '+effects.stats.variant,
          String(backend).slice(0,52),
          graphics.quality+' ×'+renderScale.toFixed(2)+' · '+displayFps.toFixed(1)+' FPS',
          'TB '+(1000*frames/(totalMs||1)).toFixed(1)+' FPS · max '+peak.toFixed(1)+' ms',
          stats.calls+' calls · '+stats.triangles+' tris',
          stats.textures+' tex · '+stats.geometries+' geo · '+stats.chunks+' chunks',
          lights+' đèn · '+casters+' bóng · '+(game?.routes.agents.length??0)+' NPC',
          'Game '+gameMs.toFixed(2)+' ms · A* '+(game?.routes.pathMs??0).toFixed(2)+' ms'
        ].join('\n');
      }
      peak=totalMs=frames=0;
      if(measure){sampleStart=now;rafCount=simCount=submits=0;durations.length=0;}
      lastStats=now;
    }
  }
  function showPanel(open){tools.hidden=!open;panel.setAttribute('aria-expanded',String(open));}
  tools.addEventListener('click',e=>{
    if(e.target.dataset.view){setView(e.target.dataset.view);if(['evening','night','pondNight','gardenNight','entryNight','moonCourtyard'].includes(e.target.dataset.view))setLighting(shots[e.target.dataset.view].mode);}
  });
  document.querySelector('#levels').addEventListener('click',e=>{
    if(e.target.dataset.level) setLevel(e.target.dataset.level);
  });
  document.querySelector('#lighting').addEventListener('click',e=>{
    if(e.target.dataset.mode) setLighting(e.target.dataset.mode);
  });
  roofToggle.addEventListener('change',()=>{
    roofBeforeCutaway=null;
    visibility();
  });
  for(const id of ['collision','navigation','chunks']) document.querySelector('#'+id).addEventListener('change',visibility);
  panel.addEventListener('click',()=>showPanel(tools.hidden));
  if(mobile) showPanel(false);
  let orientation=matchMedia('(orientation: portrait)').matches;
  let resizeQueued=false;
  const queueResize=()=>{
    if(resizeQueued)return;
    resizeQueued=true;
    requestAnimationFrame(()=>{
      resizeQueued=false;
      const portrait=matchMedia('(orientation: portrait)').matches;
      if(portrait!==orientation){orientation=portrait;walker.clearInput();}
      resize();
      if(capture)draw(3.85);
    });
  };
  new ResizeObserver(queueResize).observe(viewport);
  addEventListener('resize',queueResize);
  const initialMode=query.get('mode');
  const requestedView=shots[query.get('view')];
  setLighting(Object.hasOwn(hours,initialMode)?initialMode:requestedView?.mode??'day');
  if(query.has('hour')){playHour=Number(query.get('hour'));setTime(playHour);}
  const startView=shots[query.get('view')]?query.get('view'):'campus';
  roofToggle.checked=startView==='cutaway'||query.get('roof')!=='off';
  setView(startView);
  if(exploreMode){
    document.body.classList.add('exploration');
    arrival.set(2);
    const [{attachGameUI},{createExploration}]=await Promise.all([
      import('../ui/game-adapter.js'),import('./exploration.js'),phaseStyle,
    ]);
    exploration=createExploration({map,walker,setTime,setAuto,getTime:()=>map.getTime(),getAuto:()=>auto,
      setClock:value=>{playHour=value;}});
    arrival.set(3);
    gameUI=attachGameUI({game:null,exploration,albums,walker,map,layout:map.layout,visualSettings:setGraphics,setFlash:value=>{setFlash(value);game?.savePowerState();},isFlashOn:()=>flashEnabled});
    walker.start();exploration.reset();
  }else if(gameMode){
    document.body.classList.add('story');
    arrival?.set(2);
    const {attachGame}=await import('./gameplay.js');
    game=await attachGame({map,scene,camera,walker,setLighting,setTime,setFlash,isFlashOn:()=>flashEnabled,getNight:()=>clock.night,phaseUI});
    if(phaseUI){
      arrival.set(3);
      const [{attachGameUI},layout]=await Promise.all([
        import('../ui/game-adapter.js'),
        fetch('../map/layout.json').then(r=>{if(!r.ok)throw new Error('Không đọc được bản đồ trường');return r.json();}),
        phaseStyle,
      ]);
      gameUI=attachGameUI({game,albums,walker,map,layout,visualSettings:setGraphics,setFlash:value=>{setFlash(value);game?.savePowerState();},isFlashOn:()=>flashEnabled});
      if(query.get('play')==='resume'&&document.querySelector('#game-continue').disabled){
        location.replace('../game/');return;
      }
      game.begin(query.get('play')==='resume');
      if(query.get('play')==='new'&&game.hasSave()){
        const current=new URL(location.href);
        current.searchParams.set('play','resume');
        history.replaceState(null,'',current);
      }
    }
  }else if(query.get('walk')==='1')walker.start();
  if(gameMode||exploreMode){
    await warmBaseChunks();
    scanChunkWindow(performance.now());
    updateRoomDetail(true);
    // The spawn floor and room are necessary before the loading screen clears.
    const spawn=walker.active?walker.position:camera.position;
    const spawnCell=cellOf(spawn.x,spawn.z);
    for(const id of grid.cells[spawnCell]){
      const info=chunkInfo.get(id), [a,b]=info.bounds;
      if(!visibleChunk(id)||info.roof||info.detail||spawn.y<a[1]-.25||spawn.y>b[1]+.25)continue;
      if(!chunkRoot(id))await map.loadChunk(id);
      queued.delete(id);
    }
  }
  resize();
  draw(3.85);
  arrival?.set(4);
  status.hidden=true;
  if(capture) {
    window.mapReview={effects:effects.stats,map,renderer,camera,scene,walker,game,exploration,draw,ensureInterior,setLighting,setTime,setPower,toggleFlash,useBreaker,setAuto,setView,setLevel,visibility,shots,setGraphics,
      stepFrame:now=>frame(now,false),
      getStreamInfo:()=>({loaded:map.getLoadedChunks().length,queued:queued.size,jobs:jobs.size,wantedExterior:wantedExteriorCount,radius:runtimeChunkRadius(),renderScale,shadows:renderer.shadowMap.enabled,propViewDistance,streamYaw}),
      stop(){active=false;}};
  } else requestAnimationFrame(frame);
  document.documentElement.dataset.mapReady='true';
  if(gameMode||exploreMode){
    document.title='Trốn Thoát Khỏi Nam Chen-Xi · V59.10';
    gameplayReady(exploreMode);
  }
}

preview().catch(error=>{
  const message='Không tải được khuôn viên. '+error.message;
  if(arrival)arrival.fail(message);else status.textContent=message;
  document.documentElement.dataset.mapError=error.message;
  console.error(error);
});
