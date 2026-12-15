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
  if(macro) {
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPatchWorld;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvPatchWorld=(modelMatrix*vec4(transformed,1.)).xz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPatchWorld;')
        .replace('#include <map_fragment>',`#include <map_fragment>
          float shift=sin(dot(vPatchWorld,vec2(.27,.39)))+.47*sin(dot(vPatchWorld,vec2(-.83,.64)))+.27*sin(dot(vPatchWorld,vec2(.67,-1.28)));
          diffuseColor.rgb *= 1.0+shift*${macro.toFixed(3)};
        `);
    };
    material.customProgramCacheKey=()=>`terrain-patch-${macro}`;
  }
  return {material,highResolution,tile:Array.isArray(tile)?tile:[tile??1,tile??1], map, extension:extension??'webp', normal};
}

/**
 * Attaches a WIP environment to the supplied scene. Uses host Three.js and no render loop.
 * Pass `chunks: []` to control every initial load manually.
 */
export async function loadMap(scene,{
  baseURL=mapBase,chunks:initialChunks,lighting=true,shadowSize=2048,shadowExtent=72,textureResolution=1024,anisotropy=8,simple=false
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
  const definitions=new Map(Object.entries(palette).map(([id,spec])=>[id,prepareMaterial(spec,id)]));
  const textures=new Map(), prototypes=new Map(), live=new Map(), pending=new Map(), wanted=new Set(), ownedPrototypeResources=[];
  const manager=new T.LoadingManager();
  const gltfLoader=new GLTFLoader(manager);
  const textureLoader=new T.TextureLoader(manager);
  const weather=lighting?createLighting(root,shadowSize,shadowExtent):null;
  const wave={value:0};
  let simpleMaterials=simple;
  const water=definitions.get('pond-water')?.material;
  if(water){
    water.customProgramCacheKey=()=>simpleMaterials?'pond-simple':'pond-surface';
    water.onBeforeCompile=shader=>{
      if(simpleMaterials)return;
      shader.uniforms.uPondTime=wave;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPondXZ;')
        .replace('#include <project_vertex>','#include <project_vertex>\nvPondXZ=(modelMatrix*vec4(transformed,1.)).xz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPondXZ;\nuniform float uPondTime;')
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          float rippleA=sin(dot(vPondXZ,vec2(1.29,2.42))-uPondTime*1.48);
          float rippleB=sin(dot(vPondXZ,vec2(-4.10,1.23))+uPondTime*1.12);
          normal=normalize(normal+mat3(viewMatrix)*vec3(.05*rippleA,0.,.035*rippleB));
          float angle=1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb*(.84+.13*rippleA+.08*rippleB),vec3(.25,.38,.41),.56*angle*angle);
        `);
    };
  }
  const lamp=definitions.get('lamp').material;
  const flag=definitions.get('flag').material;
  let chunkRevision=0;
  let disposed=false,roofVisible=true,foliageVisible=true,hour=hours.day,power=true;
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
          if(disposed) {release(gltf.scene);return [];}
          const meshes=gltfPrototype(gltf);
          ownedPrototypeResources.push({root:gltf.scene,meshes});
          return meshes;
        }catch(error){release(gltf.scene);throw error;}
      }).catch(error=>{prototypes.delete(id);throw error;});
      prototypes.set(id,promise);
    }
    return prototypes.get(id);
  }
  const neutralIndoor=new T.Color(0xe9edf4);
  function applySkyLighting(){
    if(!weather)return;
    const {hemi,sun}=weather;
    const night=T.MathUtils.smoothstep(clock.night,.36,.98);
    const blackout=power?0:night;
    const insideDark=shelter*blackout;
    hemi.color.copy(clock.ambient).lerp(neutralIndoor,shelter*.69);
    hemi.groundColor.copy(clock.ground).lerp(neutralIndoor,shelter*.38);
    hemi.intensity=clock.fill*T.MathUtils.lerp(1,.74,blackout)*T.MathUtils.lerp(1,.095,insideDark);
    sun.color.copy(clock.key).lerp(neutralIndoor,shelter*.67);
    sun.intensity=clock.strength*T.MathUtils.lerp(1,.55,shelter)*T.MathUtils.lerp(1,.88,blackout)*T.MathUtils.lerp(1,.05,insideDark);
    const next=sun.target.position.clone().addScaledVector(clock.direction,83);
    if(sun.position.distanceToSquared(next)>.001){sun.position.copy(next);sun.shadow.needsUpdate=true;}
  }
  function applyLighting(){
    applySkyLighting();
    lamp.emissiveIntensity=power?T.MathUtils.lerp(.10,1.3,clock.night):0;
    for(const chunk of live.values())for(const light of chunk.lights){
      const {day,night}=light.userData;
      light.intensity=power&&lighting?T.MathUtils.lerp(day,night,clock.night):0;
      light.visible=light.intensity>.03;
    }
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
    const promise=Promise.all([
      Promise.all([...dependencies(id)].map(loadChunk)),
      Promise.all([...neededMaterials].map(prepareMapMaterial)),
      Promise.all(neededAssets.map(async a=>[a,await asset(a)])),
    ]).then(([, ,assetPairs])=>{
      if(disposed||!wanted.has(id)) return null;
      const chunk=buildChunk(id,plan,definitions,new Map(assetPairs));
      chunk.fineLeaves=chunk.root.children.find(node=>node.name==='leaf');
      chunk.coarseLeaves=chunk.root.children.find(node=>node.name==='leaf.coarse');
      const shift=index.get(id).offset;
      if(shift)chunk.root.position.set(shift[0],0,shift[1]);
      live.set(id,chunk);chunkRevision++;
      for(const [key,node] of chunk.doors){
        if(yawByDoor.has(key)) node.rotation.y=yawByDoor.get(key);
      }
      chunk.root.visible=!knownRoof.has(id)||roofVisible;
      chunk.root.traverse(node=>{
        if(!node.isMesh)return;
        const foliage=node.name==='leaf.coarse'||node.material?.name==='plant'||node.material?.name==='leaf'||node.material?.name==='mulch-detail';
        node.visible=node.name==='leaf.coarse'?!foliageVisible:foliage?foliageVisible:true;
      });
      root.add(chunk.root);
      applyLighting();
      return chunk.root;
    }).finally(()=>pending.delete(id));
    pending.set(id,promise);
    return promise;
  }
  function unloadChunk(id,{cascade=false}={}){
    assertAlive();
    if(!index.has(id)) return false;
    const users=[...wanted].filter(other=>[...dependencies(other)].includes(id));
    if(users.length&&!cascade) return false;
    for(const other of users) unloadChunk(other,{cascade:true});
    const present=wanted.delete(id);
    live.get(id)?.dispose();
    if(live.delete(id))chunkRevision++;
    if(weather) weather.sun.shadow.needsUpdate=true;
    return present;
  }
  const locks=new Set();
  function setDoorAngle(id,yaw){
    assertAlive();
    const d=dynamicIds.get(id);
    if(!d||locks.has(id)||!Number.isFinite(yaw)) return false;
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
    const key=id+'|'+yaw.toFixed(4);
    if(doorProxyCache.has(key))return doorProxyCache.get(key);
    const [px,y,pz]=d.pivot,r=d.leafWidth*.5;
    const proxy={id:d.id+'.leaf',doorId:d.id,chunk:d.chunk,kind:'door',shape:'box',
      center:[px+Math.cos(yaw)*r,y+d.leafHeight*.5,pz-Math.sin(yaw)*r],
      size:[d.leafWidth,d.leafHeight,d.thickness],rotationEuler:[0,yaw,0]};
    if(doorProxyCache.size>6000)doorProxyCache.clear();
    doorProxyCache.set(key,proxy);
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
    for(const {root:original,meshes} of ownedPrototypeResources) {
      for(const mesh of meshes) mesh.geometry.dispose();
      release(original);
    }
    ownedPrototypeResources.length=0;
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
    getDoorProxy:doorProxy,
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
      if(water)water.needsUpdate=true;
      for(const spec of definitions.values()){
        if(spec.loadedNormal){
          spec.material.normalMap=simple?null:spec.loadedNormal;
          spec.material.needsUpdate=true;
        }else if(!simple&&spec.ready){
          void prepareNormal(spec).catch(error=>console.warn('Không tải được normal map',error));
        }
      }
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
    hasPower:()=>power,
    setPower(enabled){
      assertAlive();power=Boolean(enabled);applyLighting();return power;
    },
    setDoorAngle,
    isDoorLocked:id=>locks.has(id),
    setDoorLocked(id,locked){
      if(!dynamicIds.has(id))return false;
      if(locked){setDoorAngle(id,dynamicIds.get(id).closedYaw);locks.add(id);}else locks.delete(id);
      return true;
    },
    update(elapsedSeconds){if(!disposed&&Number.isFinite(elapsedSeconds)) wave.value=elapsedSeconds;},
  };
  try{
    const startup=initialChunks==='exteriors'?data.chunks.filter(c=>!c.interior&&!c.id.endsWith('.interior')&&c.id!=='A.11A2').map(c=>c.id):initialChunks??data.chunks.map(c=>c.id);
    await Promise.all(startup.map(loadChunk));
    scene.add(root);
    applyLighting();
    return api;
  }catch(error){
    dispose();
    throw error;
  }
}
