import {PowerManager} from './power-manager.js';
import {createPowerLighting} from './power-lighting.js';
import {addSurfaceDetail} from './surface-shading.js';
import {shelterAt} from './indoor-light.js';
import {hours,sampleLighting} from './lighting-cycle.js';
import * as T from '../preview/vendor/three.module.js';
import { GLTFLoader } from '../preview/vendor/loaders/GLTFLoader.js';
import { compileMap } from './recipe.js';
import { buildChunk, gltfPrototype } from './geometry.js';

const files=['layout','chunks','rooms','doors','colliders','navigation','anchors','objects','asset-registry'];
const isURL=value=>value instanceof URL;
const mapBase=new URL('../',import.meta.url);

async function readJSON(base,path){
  const response=await fetch(new URL(path,base));
  if(!response.ok) throw new Error(`Cannot read ${path}: HTTP ${response.status}`);
  return response.json();
}

function release(root,disposeImages=true){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(mesh=>{
    if(mesh.geometry) geometries.add(mesh.geometry);
    if(mesh.material) {
      for(const m of [].concat(mesh.material)) materials.add(m);
    }
  });
  for(const g of geometries) g.dispose();
  for(const m of materials){
    for(const p of Object.values(m)) if(p?.isTexture) textures.add(p);
    m.dispose();
  }
  for(const t of textures){
    t.dispose();
    if(disposeImages) t.source.data?.close?.();
  }
}

function createLighting(root,shadowSize,shadowExtent){
  const hemi=new T.HemisphereLight();
  hemi.name='map.ambient';
  root.add(hemi);
  const sun=new T.DirectionalLight();
  sun.name='map.key';
  sun.castShadow=shadowSize>0;
  sun.shadow.mapSize.setScalar(shadowSize);
  sun.shadow.camera.left=-shadowExtent; sun.shadow.camera.right=shadowExtent;
  sun.shadow.camera.top=shadowExtent; sun.shadow.camera.bottom=-shadowExtent;
  sun.shadow.camera.near=.85; sun.shadow.camera.far=170;
  sun.shadow.normalBias=.039;
  sun.shadow.bias=-.00017;
  sun.shadow.intensity=.85;
  sun.shadow.radius=1.65;
  sun.target.position.set(0,0,-17);
  sun.target.name='map.key.target';
  root.add(sun,sun.target);
  return {hemi,sun};
}

function prepareMaterial(desc,id='') {
  const {map,extension,normal,tile,side,highResolution=false,macro=0,water=false,...properties}=desc;
  const material=new T.MeshStandardMaterial(properties);
  material.name=id;
  if(side==='double') material.side=T.DoubleSide;
  return {material,highResolution,tile:Array.isArray(tile)?tile:[tile??1,tile??1], map, extension:extension??'webp', normal,macro,water};
}

/**
 * Attaches a WIP environment to the supplied scene. Uses host Three.js and no render loop.
 * Pass `chunks: []` to control every initial load manually.
 */
export async function loadMap(scene,{
  reflection,atmosphere=true,baseURL=mapBase,chunks:initialChunks,lighting=true,shadowSize=2048,shadowExtent=72,textureResolution=1024,anisotropy=8,simple=false
}={}){
  if(!scene?.isScene) throw new TypeError('loadMap requires a THREE.Scene');
  const url=isURL(baseURL)?baseURL:new URL(baseURL,mapBase);
  const base=new URL(url.href.endsWith('/')?url.href:url.href+'/',mapBase);
  const [data,palette]=await Promise.all([
    Promise.all(files.map(k=>readJSON(base,`map/${k}.json`))).then(entries=>Object.fromEntries(files.map((k,i)=>[k,entries[i]]))),
    readJSON(base,'assets/materials/palette.json'),
  ]);
  const {commands}=compileMap(data.layout);
  const index=new Map(data.chunks.map(chunk=>[chunk.id,chunk]));
  const root=new T.Group();
  root.name='THPT NGUYỄN TRÃI · '+data.layout.milestone;
  const powerLighting=createPowerLighting(data.layout,data.rooms,data.objects);
  const definitions=new Map(Object.entries(palette).map(([id,spec])=>[id,prepareMaterial(spec,id)]));
  const textures=new Map(), prototypes=new Map(), live=new Map(), pending=new Map(), wanted=new Set(), ownedPrototypeResources=[];
  const manager=new T.LoadingManager();
  const gltfLoader=new GLTFLoader(manager);
  const textureLoader=new T.TextureLoader(manager);
  const weather=lighting?createLighting(root,shadowSize,shadowExtent):null;
  const wave={value:0};
  let simpleMaterials=simple;
  const surfaceProfile={level:simple?0:1};
  const rain={value:0},sky={value:new T.Color()},horizon={value:new T.Color()};
  const wetSurfaces=new Set(['pavers','path','roof']);
  const surfaceFinishes={stucco:.09,'lower-stucco':.08,cement:.10,'painted-wall':.05,
    wood:.09,'wood-dark':.07,terrazzo:.11,pavers:.12,path:.09,roof:.08};
  const skyReflections={glass:.68,'door-glass':.48,iron:.22,pole:.41,brass:.35,
    terrazzo:.21,pavers:.08,path:.08,'pond-water':.85};
  const detailedMaterials=[];
  for(const [id,{material,macro,water}] of definitions){
    if(addSurfaceDetail(material,{reflection,atmosphere,macro,roughnessJitter:surfaceFinishes[id]??0,reflectance:skyReflections[id]??0,water,
      wet:wetSurfaces.has(id),profile:surfaceProfile,rain,time:wave,sky,horizon}))
      detailedMaterials.push(material);
  }
  const leaves=definitions.get('leaf').material;
  const pond=definitions.get('pond-water').material;
  let windLevel=0;
  const pondCompile=pond.onBeforeCompile,pondKey=pond.customProgramCacheKey;
  pond.customProgramCacheKey=()=>pondKey()+(windLevel===1?'-wave':'');
  pond.onBeforeCompile=shader=>{
    pondCompile(shader);
    if(windLevel!==1)return;
    shader.uniforms.uRippleTime=wave;
    shader.vertexShader='varying vec2 rippleXZ; uniform float uRippleTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n rippleXZ=position.xz; transformed.y+=.016*sin(position.x*2.1+position.z+uRippleTime);');
    shader.fragmentShader='varying vec2 rippleXZ; uniform float uRippleTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*vec3(.06*sin(rippleXZ.x*3.+uRippleTime),0.,.045*cos(rippleXZ.y*3.-uRippleTime)));');
  };
  leaves.customProgramCacheKey=()=>'leaf-wind-'+windLevel;
  leaves.onBeforeCompile=shader=>{
    if(!windLevel)return;
    shader.uniforms.uBreeze=wave;
    shader.vertexShader='uniform float uBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float sway=sin(uBreeze*1.35+position.x*.57+position.z*.42);
      ${windLevel>=2?'sway+=.44*sin(position.y*1.8+uBreeze*2.4);':''}
      ${windLevel===3?'sway+=.18*sin(position.z*4.+uBreeze*4.);':''}
      transformed.x+=.043*sway*smoothstep(.2,2.,position.y);
    `);
  };
  const lamp=definitions.get('lamp').material;
  const flag=definitions.get('flag').material;
  let chunkRevision=0;
  let disposed=false,roofVisible=true,foliageVisible=true,hour=hours.day;
  const grid=new PowerManager(powerLighting.zones,()=>{powerLighting.refresh(grid);applyLighting();});
  let clock=sampleLighting(hour),shelter=0;
  flag.onBeforeCompile=shader=>{
    shader.uniforms.uMapWindTime=wave;
    shader.vertexShader='uniform float uMapWindTime;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float loose = smoothstep(0.0, 1.0, uv.x);
      float t = uMapWindTime;
      transformed.z += loose * (0.21*sin(uv.x*9.0 - t*2.30 + uv.y*1.8)
                           + 0.09*sin(uv.x*17.0 - t*3.6 - uv.y*3.3));
      transformed.y += loose*(0.055*sin(uv.x*6.5-t*2.1+uv.y) - 0.16*uv.x);
      transformed.x -= loose*0.067*(1.0+sin(t*1.45+uv.x*7.2));
    `);
  };

  for(const [id,spec] of definitions)powerLighting.material(spec.material,{poweredEmission:id==='lamp'});

  // Static palette only. Keep powered, animated and interactive materials intact.
  const diffuse=new Map(),originals=new Map();
  let cheap=false;
  function selectStatic(root){
    for(const mesh of root.children){
      if(!mesh.isMesh)continue;
      const base=originals.get(mesh.material)??mesh.material;
      if(!cheap){mesh.material=base;continue;}
      if(!Object.hasOwn(surfaceFinishes,base.name)||definitions.get(base.name)?.material!==base||base.transparent)continue;
      if(!diffuse.has(base)){
        const mat=new T.MeshLambertMaterial({color:base.color,map:base.map,side:base.side,vertexColors:base.vertexColors});
        mat.name=base.name;
        powerLighting.material(mat);
        diffuse.set(base,mat);originals.set(mat,base);
      }
      mesh.material=diffuse.get(base);
    }
  }

  function texture(key,ext,color){
    const path=`assets/textures/${key}.${ext}`;
    if(!textures.has(path)) {
      const promise=textureLoader.loadAsync(new URL(path,base).href).then(t=>{
        if(disposed){t.dispose();return t;}
        t.wrapS=t.wrapT=T.RepeatWrapping;
        t.anisotropy=anisotropy;
        t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
        return t;
      }).catch(error=>{textures.delete(path);throw error;});
      textures.set(path,promise);
    }
    return textures.get(path);
  }
  function prepareNormal(spec){
    if(!spec.normal)return Promise.resolve();
    const suffix=spec.highResolution&&textureResolution<=512?'-mobile':'';
    spec.normalReady??=texture(spec.map+'-n'+suffix,'webp',false).then(normal=>{
      if(disposed)return;
      spec.loadedNormal=normal;
      spec.material.normalScale.setScalar(spec.normal);
      if(!simpleMaterials){
        spec.material.normalMap=normal;
        spec.material.needsUpdate=true;
      }
    }).catch(error=>{spec.normalReady=undefined;throw error;});
    return spec.normalReady;
  }
  function prepareMapMaterial(id) {
    const spec=definitions.get(id);
    if(!spec) throw new Error(`Unknown material ${id}`);
    if(!spec.map) return Promise.resolve();
    const suffix=spec.highResolution&&textureResolution<=512?'-mobile':'';
    spec.ready??=texture(spec.map+suffix,spec.extension,true).then(diffuse=>{
      if(disposed)return;
      spec.material.map=diffuse;
      spec.material.needsUpdate=true;
    }).catch(error=>{spec.ready=undefined;throw error;});
    return simpleMaterials?spec.ready:Promise.all([spec.ready,prepareNormal(spec)]);
  }
  function asset(id){
    if(!prototypes.has(id)){
      const def=data['asset-registry'][id];
      if(!def) throw new Error(`Unknown GLB asset ${id}`);
      const promise=gltfLoader.loadAsync(new URL(def.path,base).href).then(gltf=>{
        try{
          if(disposed) {release(gltf.scene);return {meshes:[]};}
          powerLighting.decorate(gltf.scene,/(lamp|light|monitor|computer|projector|generator|electrical|cctv)/i.test(id));
          const prototype=gltfPrototype(gltf,id==='hiding_locker'?'Door_Hinge':undefined);
          ownedPrototypeResources.push({root:gltf.scene,meshes:prototype.meshes});
          return prototype;
        }catch(error){release(gltf.scene);throw error;}
      }).catch(error=>{prototypes.delete(id);throw error;});
      prototypes.set(id,promise);
    }
    return prototypes.get(id);
  }
  const neutralIndoor=new T.Color(0xe9edf4);
  const clearSkyFill=new T.Color(0xaec8f1),shadeBounce=new T.Color(0x9e9380);
  const solarOffset=new T.Vector3(),focus=new T.Vector3();
  let solarDetail=0,lastSolar=-Infinity;
  function positionSun(){
    if(!weather)return;
    const {sun}=weather;
    solarOffset.copy(sun.target.position).addScaledVector(clock.direction,83);
    if(sun.position.distanceToSquared(solarOffset)>.0001){
      sun.position.copy(solarOffset);sun.shadow.needsUpdate=true;
    }
  }
  function applySkyLighting(){
    if(!weather)return;
    const {hemi,sun}=weather;

    hemi.color.copy(clock.ambient).lerp(neutralIndoor,shelter*.69);
    hemi.groundColor.copy(clock.ground).lerp(neutralIndoor,shelter*.38);
    const daylight=(1-clock.night)*(1-shelter*.87);
    const contrast=(surfaceProfile.level===2?.44:surfaceProfile.level?.33:0)*daylight;
    hemi.color.lerp(clearSkyFill,contrast*.92);
    hemi.groundColor.lerp(shadeBounce,contrast*.85);
    hemi.intensity=clock.fill*(1-contrast);
    sun.color.copy(clock.key).lerp(neutralIndoor,shelter*.67);
    sun.intensity=clock.strength*T.MathUtils.lerp(1,.55,shelter)*(1+contrast*.78);
    positionSun();
  }
  function applyChunkLights(chunk){
    for(const light of chunk.lights){
      const {day,night,circuit}=light.userData;
      light.intensity=grid.hasPower(circuit)&&lighting?T.MathUtils.lerp(day,night,clock.night):0;
      light.visible=light.intensity>.03;
    }
  }
  function applyLighting(){
    applySkyLighting();
    powerLighting.setNight(clock.night);
    sky.value.copy(clock.sky);
    horizon.value.copy(clock.horizon);
    lamp.emissiveIntensity=T.MathUtils.lerp(.10,1.3,clock.night);
    for(const chunk of live.values())applyChunkLights(chunk);
  }

  function setTime(value){
    assertAlive();
    if(!Number.isFinite(value))return false;
    const next=T.MathUtils.clamp(value,0,24);
    if(next!==hour){hour=next;clock=sampleLighting(hour);applyLighting();}
    return true;
  }

  const recipes=commands;
  const dynamicIds=new Map(data.doors.map(d=>[d.id,d]));
  const yawByDoor=new Map();
  const doorProxyCache=new Map();
  const knownRoof=new Set(data.chunks.filter(c=>c.roof).map(c=>c.id));
  const noDeps=new Set();
  const dependencies=id=>index.get(id)?.dependencies??noDeps;
  const dependents=new Map();
  for(const id of index.keys())for(const prerequisite of dependencies(id)){
    if(!dependents.has(prerequisite))dependents.set(prerequisite,[]);
    dependents.get(prerequisite).push(id);
  }
  const locker=data.anchors.find(anchor=>anchor.id==='A203.hide');
  const lockerProp=locker&&data.objects.find(object=>object.id===locker.targetId);
  let lockerLeaf=null,lockerAngle=0,lockerGoal=0,lockerTime=null,lockerCollider=null;
  function updateLocker(angle){
    lockerAngle=angle;lockerCollider=null;
    if(lockerLeaf)lockerLeaf.rotation.y=angle;
  }
  function lockerProxy(x,z){
    if(!lockerProp||Math.abs(x-locker.position[0])>1.5||Math.abs(z-locker.position[2])>1.5)return null;
    if(lockerCollider)return lockerCollider;
    // The normalized GLB hinge is 0.35 m forward of the body and 0.40 m off center.
    const [px,y,pz]=locker.position,yaw=-Math.PI/2+lockerAngle;
    lockerCollider={id:locker.targetId+'.leaf',shape:'box',kind:'door',
      size:[.81,1.86,.056],rotationEuler:[0,yaw,0],
      center:[px-.35+Math.cos(yaw)*.405,y+.90,pz-.40-Math.sin(yaw)*.405]};
    return lockerCollider;
  }
  function assertAlive(){if(disposed) throw new Error('Map has been disposed');}
  function loadChunk(id){
    assertAlive();
    if(!index.has(id)) return Promise.reject(new RangeError(`Unknown chunk ${id}`));
    wanted.add(id);
    if(live.has(id)) return Promise.resolve(live.get(id).root);
    if(pending.has(id)) return pending.get(id);
    const plan=recipes.get(id);
    const neededAssets=[...new Set(plan.filter(o=>o.type==='prop').map(o=>o.args[1]))];
    const neededMaterials=new Set(plan.filter(o=>!['tree','flag','prop','door','light','plants','leafLitter','contact'].includes(o.type)).map(o=>o.args[0]));
    if(plan.some(o=>o.type==='tree')) for(const m of ['bark','leaf']) neededMaterials.add(m);
    if(plan.some(o=>o.type==='leafLitter')) neededMaterials.add('mulch-detail');
    if(plan.some(o=>o.type==='contact')) neededMaterials.add('contact');
    if(plan.some(o=>o.type==='flag')) neededMaterials.add('flag');
    if(plan.some(o=>o.type==='door'&&o.args[0].gate)) neededMaterials.add('iron');
    if(plan.some(o=>o.type==='door'&&!o.args[0].gate)) for(const m of ['wood','wood-dark','door-glass','brass']) neededMaterials.add(m);
    if(plan.some(o=>o.type==='stairMesh')) for(const key of ['basalt','terrazzo']) neededMaterials.add(key);
    if(plan.some(o=>o.type==='hip')) for(const key of ['roof-edge','roof-cap']) neededMaterials.add(key);
    const prerequisites=[...dependencies(id)];
    const promise=Promise.all([
      Promise.all(prerequisites.map(loadChunk)),
      Promise.all([...neededMaterials].map(prepareMapMaterial)),
      Promise.all(neededAssets.map(async a=>[a,await asset(a)])),
    ]).then(async ([, ,assetPairs])=>{
      // A renewed request can reuse this pending task after a cascade cancelled
      // its prerequisites. Restore them before exposing any part of the child.
      while(!disposed&&wanted.has(id)){
        const missing=prerequisites.filter(parent=>!live.has(parent));
        if(!missing.length)break;
        await Promise.all(missing.map(loadChunk));
      }
      if(disposed||!wanted.has(id)) return null;
      const chunk=buildChunk(id,plan,definitions,new Map(assetPairs));
      if(cheap)selectStatic(chunk.root);
      chunk.fineLeaves=chunk.root.children.find(node=>node.name==='leaf');
      chunk.coarseLeaves=chunk.root.children.find(node=>node.name==='leaf.coarse');
      const shift=index.get(id).offset;
      if(shift)chunk.root.position.set(shift[0],0,shift[1]);
      for(const light of chunk.lights){
        light.userData.circuit=powerLighting.zoneAt(light.position.x+chunk.root.position.x,light.position.z+chunk.root.position.z);
      }
      live.set(id,chunk);chunkRevision++;
      for(const [key,node] of chunk.doors){
        if(yawByDoor.has(key)) node.rotation.y=yawByDoor.get(key);
      }
      if(locker&&chunk.hinges.has(locker.targetId)){
        lockerLeaf=chunk.hinges.get(locker.targetId);
        lockerLeaf.rotation.y=lockerAngle;
      }
      chunk.root.visible=!knownRoof.has(id)||roofVisible;
      chunk.root.traverse(node=>{
        if(!node.isMesh)return;
        const foliage=node.name==='leaf.coarse'||node.material?.name==='plant'||node.material?.name==='leaf'||node.material?.name==='mulch-detail';
        node.visible=node.name==='leaf.coarse'?!foliageVisible:foliage?foliageVisible:true;
      });
      root.add(chunk.root);
      applyChunkLights(chunk);
      return chunk.root;
    }).finally(()=>pending.delete(id));
    pending.set(id,promise);
    return promise;
  }
  function unloadChunk(id,{cascade=false}={}){
    assertAlive();
    if(!index.has(id)) return false;
    const users=(dependents.get(id)??[]).filter(other=>wanted.has(other));
    if(users.length&&!cascade) return false;
    for(const other of users) unloadChunk(other,{cascade:true});
    const present=wanted.delete(id);
    if(locker&&live.get(id)?.hinges.has(locker.targetId))lockerLeaf=null;
    live.get(id)?.dispose();
    if(live.delete(id))chunkRevision++;
    if(weather) weather.sun.shadow.needsUpdate=true;
    return present;
  }
  let routeRevision=0;
  const locks=new Set(),detentionLocks=new Set();
  const isDoorLocked=id=>locks.has(id)||detentionLocks.has(id);
  function setDoorAngle(id,yaw){return !isDoorLocked(id)&&moveDoor(id,yaw);}
  function moveDoor(id,yaw){
    assertAlive();
    const d=dynamicIds.get(id);
    if(!d||!Number.isFinite(yaw)) return false;
    const value=T.MathUtils.clamp(yaw,Math.min(d.closedYaw,d.openYaw),Math.max(d.closedYaw,d.openYaw));
    if(yawByDoor.get(id)===value)return true;
    yawByDoor.set(id,value);
    const group=live.get(d.chunk)?.doors.get(id);
    if(group) group.rotation.y=value;
    if(weather) weather.sun.shadow.needsUpdate=true;
    return true;
  }
  function doorProxy(id){
    const d=dynamicIds.get(id);
    if(!d) return null;
    const yaw=yawByDoor.get(id)??d.initialYaw;
    const cached=doorProxyCache.get(id);
    if(cached?.rotationEuler[1]===yaw)return cached;
    const [px,y,pz]=d.pivot,r=d.leafWidth*.5;
    const proxy={id:d.id+'.leaf',doorId:d.id,chunk:d.chunk,kind:'door',shape:'box',
      center:[px+Math.cos(yaw)*r,y+d.leafHeight*.5,pz-Math.sin(yaw)*r],
      size:[d.leafWidth,d.leafHeight,d.thickness],rotationEuler:[0,yaw,0]};
    doorProxyCache.set(id,proxy);
    return proxy;
  }
  function dispose(){
    if(disposed) return;
    disposed=true;
    wanted.clear();
    for(const chunk of live.values()) chunk.dispose();
    live.clear();
    root.removeFromParent();
    root.clear();
    powerLighting.dispose();
    for(const {root:original,meshes} of ownedPrototypeResources) {
      for(const mesh of meshes) mesh.geometry.dispose();
      release(original);
    }
    ownedPrototypeResources.length=0;
    for(const material of diffuse.values())material.dispose();
    for(const item of definitions.values()) item.material.dispose();
    for(const promise of textures.values()) promise.then(t=>t.dispose(),()=>{});
    textures.clear(); prototypes.clear();
    weather?.sun.shadow.dispose();
  }

  const filter=(list,chunk)=>chunk?list.filter(o=>o.chunk===chunk):list;
  const api={
    root,layout:data.layout, loadChunk,unloadChunk,dispose,
    getChunk:id=>index.get(id)??null,
    getChunkRoot:id=>live.get(id)?.root??null,
    getChunks:()=>data.chunks,
    getLoadedChunks:()=>[...live.keys()],
    getLoadedChunkCount:()=>live.size,
    getChunkRevision:()=>chunkRevision,
    *getLocalLights(){for(const chunk of live.values())yield* chunk.lights;},
    getRooms:chunk=>filter(data.rooms,chunk),
    getRoom:id=>data.rooms.find(o=>o.id===id)??null,
    getColliders:(chunk,{includeDoors=true,loadedOnly=false}={})=>{
      const all=includeDoors?[...data.colliders,...data.doors.map(d=>doorProxy(d.id))]:data.colliders;
      return filter(all,chunk).filter(o=>!loadedOnly||live.has(o.chunk));
    },
    getDoors:chunk=>filter(data.doors,chunk),
    getDoor:id=>dynamicIds.get(id)??null,
    getDoorObject:id=>live.get(dynamicIds.get(id)?.chunk)?.doors.get(id)??null,
    getDoorProxy:doorProxy, getLockerProxy:lockerProxy,
    setLockerOccupied(occupied){lockerGoal=occupied?-.62:0;},
    getNavigation:()=>data.navigation,
    getAnchors:chunk=>filter(data.anchors,chunk),
    getAnchor:id=>data.anchors.find(a=>a.id===id)??null,
    getObjects:chunk=>filter(data.objects,chunk),
    setRoofVisible(visible){
      roofVisible=Boolean(visible);
      for(const id of knownRoof) if(live.has(id)) live.get(id).root.visible=roofVisible;
      if(weather) weather.sun.shadow.needsUpdate=true;
    },
    setSimpleMaterials(simple){
      if(simple===simpleMaterials)return;
      simpleMaterials=simple;

      for(const spec of definitions.values()){
        if(spec.loadedNormal){
          spec.material.normalMap=simple?null:spec.loadedNormal;
          spec.material.needsUpdate=true;
        }else if(!simple&&spec.ready){
          void prepareNormal(spec).catch(error=>console.warn('Không tải được normal map',error));
        }
      }
    },
    setEnvironmentQuality(level,filter){
      if(cheap!==(level===0)){
        cheap=level===0;
        for(const chunk of live.values())selectStatic(chunk.root);
        if(!cheap){
          for(const material of diffuse.values())material.dispose();
          diffuse.clear();originals.clear();
        }
      }
      if(windLevel!==level){
        windLevel=level;leaves.needsUpdate=true;pond.needsUpdate=true;
      }
      if(filter===anisotropy)return;
      anisotropy=filter;
      for(const promise of textures.values())promise.then(texture=>{
        if(!disposed&&texture.anisotropy!==anisotropy){
          texture.anisotropy=anisotropy;texture.needsUpdate=true;
        }
      },()=>{});
    },
    setSurfaceDetail(level){
      if(surfaceProfile.level===level)return;
      surfaceProfile.level=level;
      for(const material of detailedMaterials)material.needsUpdate=true;
      applySkyLighting();
    },
    setSurfaceRain(amount){rain.value=amount;},
    setSolarShadows(level,maxSize,mobile){
      if(!weather||level===solarDetail)return;
      solarDetail=level;
      const {sun}=weather,{shadow}=sun;
      const size=level?Math.min(maxSize,level===3?(mobile?2048:3072):level===2?(mobile?1536:2048):(mobile?512:1024)):shadowSize;
      const extent=level?(level===3?42:level===2?33:26):shadowExtent;
      if(shadow.mapSize.x!==size){
        shadow.dispose();shadow.map=null;shadow.mapPass=null;
        shadow.mapSize.setScalar(size);
      }
      shadow.camera.left=shadow.camera.bottom=-extent;
      shadow.camera.right=shadow.camera.top=extent;
      shadow.camera.updateProjectionMatrix();
      shadow.normalBias=level?.024:.039;
      shadow.bias=level?-.00009:-.00017;
      shadow.radius=level===3?3.6:level===2?2.65:1.65;
      shadow.autoUpdate=!level;
      shadow.intensity=level?.96:.85;
      if(!level)sun.target.position.set(0,0,-17);
      positionSun();
      shadow.needsUpdate=true;
    },
    followSolarShadows(p,look,time){
      if(!weather||!solarDetail)return;
      const {sun}=weather;
      // Move in discrete steps so small camera motions leave the shadow texels in place.
      const step=2,lead=solarDetail===3?13:9;
      focus.set(Math.round((p.x+look.x*lead)/step)*step,
        Math.round((p.y-1.5)/step)*step,Math.round((p.z+look.z*lead)/step)*step);
      if(sun.target.position.equals(focus)){
        // Refresh moving silhouettes less frequently when the camera stays in one cell.
        if(time-lastSolar>=(solarDetail===3?.20:solarDetail===2?.32:.5)){
          sun.shadow.needsUpdate=true;lastSolar=time;
          return true;
        }
        return;
      }
      lastSolar=time;
      sun.target.position.copy(focus);
      positionSun();
      return true;
    },
    setFoliageVisible(visible){
      foliageVisible=Boolean(visible);
      for(const chunk of live.values())chunk.root.traverse(node=>{
        if(node.isMesh&&(node.name==='leaf.coarse'||node.material?.name==='plant'||node.material?.name==='leaf'||node.material?.name==='mulch-detail'))node.visible=node.name==='leaf.coarse'?!foliageVisible:foliageVisible;
      });
    },
    updateFoliageLod(x,z,range){
      for(const [id,chunk] of live){
        if(!chunk.fineLeaves||!chunk.coarseLeaves)continue;
        const [a,b]=index.get(id).bounds;
        const dx=Math.max(a[0]-x,0,x-b[0]),dz=Math.max(a[2]-z,0,z-b[2]);
        const limit=range+(chunk.fineLeaves.visible?5:0);
        const fine=foliageVisible&&dx*dx+dz*dz<=limit*limit;
        chunk.fineLeaves.visible=fine;chunk.coarseLeaves.visible=!fine;
        // Only nearby crowns need to cast alpha-tested silhouettes.
        const casterDistance=solarDetail===3?42:29;
        const casts=solarDetail>=2&&dx*dx+dz*dz<=casterDistance*casterDistance;
        chunk.fineLeaves.castShadow=casts;
        chunk.coarseLeaves.castShadow=casts;
      }
    },
    setLighting(preset){
      if(!Object.hasOwn(hours,preset))throw new RangeError(`Unknown lighting ${preset}`);
      setTime(hours[preset]);
    },
    setTime,
    getTime:()=>hour,
    getLightingState:()=>sampleLighting(hour),
    getShelterAt:(x,y,z)=>shelterAt(x,y,z,data.rooms,data.layout.buildingA),
    setLightingShelter(value){
      if(!Number.isFinite(value))return;
      const next=T.MathUtils.clamp(value,0,1);
      if(Math.abs(next-shelter)<.004)return;
      shelter=next;applySkyLighting();
    },
    hasPower:()=>grid.online,
    hasPowerAt:(x,z)=>grid.hasPower(powerLighting.zoneAt(x,z)),
    getPowerLighting:(x,y,z)=>powerLighting.sample(x,y,z),
    decoratePowerMaterials:powerLighting.decorate,
    power:grid,
    setPower(enabled){
      assertAlive();
      if(enabled)grid.restore();else grid.blackout();
      return grid.online;
    },
    setDoorAngle,
    isDoorLocked,
    get routeRevision(){return routeRevision;},
    setDoorLocked(id,locked){
      if(locks.has(id)!==Boolean(locked))routeRevision++;
      if(!dynamicIds.has(id))return false;
      if(locked){moveDoor(id,dynamicIds.get(id).closedYaw);locks.add(id);}else locks.delete(id);
      return true;
    },
    setDetentionDoorLocked(id,locked){
      if(detentionLocks.has(id)!==Boolean(locked))routeRevision++;
      const door=dynamicIds.get(id);
      if(!door)return;
      if(locked){moveDoor(id,door.closedYaw);detentionLocks.add(id);}
      else detentionLocks.delete(id);
    },
    update(elapsedSeconds){
      if(disposed||!Number.isFinite(elapsedSeconds))return;
      wave.value=elapsedSeconds;
      const dt=lockerTime===null?0:Math.max(0,Math.min(.1,elapsedSeconds-lockerTime));
      lockerTime=elapsedSeconds;
      if(lockerAngle!==lockerGoal&&dt>0)updateLocker(lockerAngle+T.MathUtils.clamp(lockerGoal-lockerAngle,-dt*3.8,dt*3.8));
    },
  };
  try{
    const startup=initialChunks==='exteriors'?data.chunks.filter(c=>!c.interior&&!c.id.endsWith('.interior')&&c.id!=='A.11A2').map(c=>c.id):initialChunks??data.chunks.map(c=>c.id);
    applyLighting();
    await Promise.all(startup.map(loadChunk));
    scene.add(root);
    return api;
  }catch(error){
    dispose();
    throw error;
  }
}
