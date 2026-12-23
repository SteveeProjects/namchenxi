import * as T from '../preview/vendor/three.module.js';
import {exteriorGrid} from './power-manager.js';

const size=512,origin=-128,span=256;
const cell=value=>Math.floor((value-origin)*size/span);
const world=index=>origin+(index+.5)*span/size;
const ink=new T.Color(0x010206);
const moonHaze=new T.Color(0x101b30);

export const batteryDrain=100/(4*60);
export const batterySwapTime=2;

export function flashlightProfile(charge,reserve=false){
  if(reserve)return {intensity:42,distance:8};
  const fraction=T.MathUtils.clamp(charge/10,0,1);
  return {intensity:T.MathUtils.lerp(24,150,fraction),distance:T.MathUtils.lerp(5,17,fraction)};
}

export function outageView({outage,night,interior,window,beam}){
  const darkness=T.MathUtils.smoothstep(night,.36,.94);
  const indoor=interior*outage*T.MathUtils.lerp(.55,1,darkness);
  const outdoor=outage*(1-interior)*T.MathUtils.lerp(.10,1,darkness);
  const weight=Math.max(indoor,outdoor);
  const inside=indoor>=outdoor;
  const indoorDistance=T.MathUtils.lerp(39+16*window,2.15+1.05*window,darkness);
  const outdoorDistance=T.MathUtils.lerp(138,9.5,darkness);
  return {
    weight,
    near:inside?T.MathUtils.lerp(8,.68+window*.67,darkness):T.MathUtils.lerp(32,3.5,darkness),
    far:inside?Math.max(indoorDistance,beam*1.04):Math.max(outdoorDistance,beam*1.06),
    color:inside?ink:moonHaze,
  };
}

export function createPowerLighting(layout,rooms,objects){
  const zones=layout.zones.filter(z=>z.id.startsWith('building.')&&z.footprint);
  const zoneNames=[exteriorGrid,...zones.map(z=>z.id)];
  const cells=new Uint8Array(size*size);
  const pixels=new Uint8Array(size*size*4);
  const texture=new T.DataTexture(pixels,size,size);
  texture.needsUpdate=true;
  const uniforms={ncxGrid:{value:texture},ncxExterior:{value:0},ncxNight:{value:0},ncxFault:{value:0}};
  function paint(rect,fn){
    const [x0,z0,x1,z1]=rect;
    for(let z=Math.max(0,cell(z0));z<=Math.min(size-1,cell(z1));z++){
      for(let x=Math.max(0,cell(x0));x<=Math.min(size-1,cell(x1));x++){
        if(world(x)>=x0&&world(x)<=x1&&world(z)>=z0&&world(z)<=z1)fn(z*size+x,world(x),world(z));
      }
    }
  }
  for(const [i,zone] of zones.entries())paint(zone.footprint,index=>{cells[index]=i+1;});
  function cover([a,b]){
    paint([a[0],a[2],b[0],b[2]],index=>{
      pixels[index*4+1]=Math.max(pixels[index*4+1],Math.round(b[1]*10));
    });
  }
  for(const room of rooms)cover(room.bounds);
  const main=layout.buildingA;
  cover([[main.boundsX[0],0,main.rearZ],[main.boundsX[1],main.eaveY,main.frontZ]]);
  for(const {position:[x,y,z],width=1.3} of objects.filter(item=>item.kind==='window')){
    const radius=Math.min(2.35,1+width*.48);
    paint([x-radius,z-radius,x+radius,z+radius],(index,px,pz)=>{
      const ceiling=pixels[index*4+1]/10;
      if(!ceiling||y>ceiling+.5)return;
      const factor=1-T.MathUtils.smoothstep(Math.hypot(px-x,pz-z),.25,radius);
      pixels[index*4+2]=Math.max(pixels[index*4+2],Math.round(factor*255));
    });
  }
  const indexAt=(x,z)=>x<origin||z<origin||x>=origin+span||z>=origin+span?-1:cell(z)*size+cell(x);
  const zoneAt=(x,z)=>zoneNames[cells[indexAt(x,z)]??0];
  function sample(x,y,z){
    const i=indexAt(x,z)*4;
    const ceiling=(pixels[i+1]??0)/10;
    return {zone:zoneAt(x,z),interior:ceiling>0&&y>-.2&&y<ceiling+.12?1:0,window:(pixels[i+2]??0)/255};
  }
  function refresh(manager){
    uniforms.ncxFault.value=Number(!manager.online);
    const off=zoneNames.map(id=>manager.hasPower(id)?0:255);
    for(let i=0;i<cells.length;i++)pixels[i*4]=off[cells[i]];
    uniforms.ncxExterior.value=off[0]/255;
    texture.needsUpdate=true;
  }
  const hooked=new WeakSet();
  function material(mat,{poweredEmission=false}={}){
    if(!(mat?.isMeshStandardMaterial||mat?.isMeshLambertMaterial)||hooked.has(mat))return;
    hooked.add(mat);
    const original=mat.onBeforeCompile,oldKey=mat.customProgramCacheKey;
    const baseKey=oldKey===T.Material.prototype.customProgramCacheKey?()=>original.toString():()=>oldKey.call(mat);
    mat.customProgramCacheKey=()=>baseKey()+':campus-power:'+Number(poweredEmission);
    mat.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader='varying vec3 vNcxPowerWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 ncxPowerPosition = vec4(transformed,1.);
        #ifdef USE_BATCHING
          ncxPowerPosition = batchingMatrix * ncxPowerPosition;
        #endif
        #ifdef USE_INSTANCING
          ncxPowerPosition = instanceMatrix * ncxPowerPosition;
        #endif
        vNcxPowerWorld = (modelMatrix * ncxPowerPosition).xyz;
      `);
      shader.fragmentShader='varying vec3 vNcxPowerWorld; uniform sampler2D ncxGrid; uniform float ncxExterior; uniform float ncxNight; uniform float ncxFault;\n'+
        shader.fragmentShader.replace('#include <lights_fragment_begin>',`
          vec2 ncxUV = (vNcxPowerWorld.xz + vec2(128.)) / 256.;
          vec3 ncxField = vec3(0.);
          if(ncxFault > .5) ncxField = texture2D(ncxGrid, ncxUV).rgb;
          if(any(lessThan(ncxUV, vec2(0.))) || any(greaterThanEqual(ncxUV, vec2(1.)))) ncxField = vec3(ncxExterior,0.,0.);
          float ncxIndoor = step(.001, ncxField.g) * (1. - step(ncxField.g * 25.5 + .12, vNcxPowerWorld.y)) * step(-.2,vNcxPowerWorld.y);
          float ncxDarkness = smoothstep(.36,.94,ncxNight);
          float ncxRoomDay = .38 + .35 * ncxField.b;
          float ncxRoomNight = .009 + .020 * ncxField.b;
          float ncxSky = mix(mix(1.,.30,ncxDarkness),mix(ncxRoomDay,ncxRoomNight,ncxDarkness),ncxIndoor);
          float ncxPowerSky = mix(1., ncxSky, ncxField.r);
          ${poweredEmission?'totalEmissiveRadiance *= (1. - ncxField.r);':''}
          ${T.ShaderChunk.lights_fragment_begin.replace(
            'getDirectionalLightInfo( directionalLight, directLight );',
            'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= ncxPowerSky;')}
        `).replace('#include <lights_fragment_maps>',`
          #include <lights_fragment_maps>
          #if defined(RE_IndirectDiffuse)
            irradiance *= ncxPowerSky;
            iblIrradiance *= ncxPowerSky;
          #endif
          #if defined(RE_IndirectSpecular)
            radiance *= ncxPowerSky;
            clearcoatRadiance *= ncxPowerSky;
          #endif
        `);
    };
    mat.needsUpdate=true;
  }
  function decorate(root,poweredEmission=false){
    root.traverse(node=>{
      if(!node.isMesh)return;
      for(const mat of [].concat(node.material))material(mat,{poweredEmission});
    });
  }
  return {zones:zoneNames,zoneAt,sample,refresh,material,decorate,
    setNight:value=>{uniforms.ncxNight.value=value;},dispose:()=>texture.dispose()};
}
