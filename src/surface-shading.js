// Extra material detail for High and Ultra. Three.js still handles PBR lighting,
// shadows, fog and the campus power grid in the original material.
export function addSurfaceDetail(material,{reflection,atmosphere=true,macro=0,roughnessJitter=0,reflectance=0,wet=false,water=false,profile,rain,time,sky,horizon}){
  if(!macro&&!roughnessJitter&&!reflectance&&!wet&&!water)return false;
  material.customProgramCacheKey=()=>profile.level
    ?`campus-surface-${profile.level}-${macro}-${roughnessJitter}-${reflectance}-${Number(wet)}-${Number(water)}`
    :'campus-surface-basic';
  material.onBeforeCompile=shader=>{
    if(!profile.level)return;
    const ultra=profile.level===2;
    const relief=roughnessJitter>0&&!water;
    shader.uniforms.ncxRain=rain;
    shader.uniforms.ncxSurfaceTime=time;
    shader.uniforms.ncxWaterSky=sky;
    shader.uniforms.ncxWaterHorizon=horizon;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 ncxSurfacePosition;')
      .replace('#include <project_vertex>',`#include <project_vertex>
        vec4 ncxLocal=vec4(transformed,1.);
        #ifdef USE_BATCHING
          ncxLocal=batchingMatrix*ncxLocal;
        #endif
        #ifdef USE_INSTANCING
          ncxLocal=instanceMatrix*ncxLocal;
        #endif
        ncxSurfacePosition=(modelMatrix*ncxLocal).xyz;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 ncxSurfacePosition;
        #define ncxSurfaceXZ (ncxSurfacePosition.xz)
        uniform float ncxRain, ncxSurfaceTime;
        uniform vec3 ncxWaterSky, ncxWaterHorizon;
      `)
      .replace('#include <map_fragment>',`#include <map_fragment>
        float ncxVariation=sin(dot(ncxSurfaceXZ,vec2(.22,.38)));
        ${profile.level===2?'ncxVariation += .38*sin(dot(ncxSurfaceXZ,vec2(-.77, .62)));':''}
        float ncxWetness=${wet?'ncxRain * smoothstep(-.72, .90, ncxVariation)':'0.0'};
        float ncxAging = sin(dot(ncxSurfaceXZ,vec2(.63,-1.16)) + ncxVariation*.67);
        ${relief?`vec3 ncxP=ncxSurfacePosition;
        float ncxPixel=length(fwidth(ncxP));
        float ncxFade=1.0-smoothstep(.024,.095,ncxPixel);
        float ncxGrain=sin(dot(ncxP,vec3(16.7,9.4,12.3)))
          *sin(dot(ncxP,vec3(-10.2,15.7,19.8))+ncxVariation);
        float ncxRelief=ncxGrain*ncxFade;
        ${ultra?`float ncxFine=.42*cos(dot(ncxP,vec3(38.,24.,-30.))+ncxGrain);
        float ncxFineFade=1.0-smoothstep(.008,.038,ncxPixel);
        ncxRelief += ncxFine*ncxFineFade;`:''}
        diffuseColor.rgb *= 1.0 + ncxRelief*${Math.min(.14,roughnessJitter*(ultra?1.4:1.0)).toFixed(3)};`:''}
        diffuseColor.rgb *= (1.0 + ncxVariation * ${macro.toFixed(3)}
          + ncxAging * ${(roughnessJitter*.35).toFixed(3)}) * (1.0 - .30 * ncxWetness);
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        ${roughnessJitter?`float ncxFinish=sin(dot(ncxSurfaceXZ,vec2(4.3,-2.6)));
        float ncxFinishFade=1.0-smoothstep(.13,.75,length(fwidth(ncxSurfaceXZ)));
        roughnessFactor=clamp(roughnessFactor+ncxFinish*ncxFinishFade*${roughnessJitter.toFixed(3)}, .12, 1.0);`:''}
        roughnessFactor=mix(roughnessFactor, ${water?'0.16 + .045 * ncxVariation':'0.23'}, ${water?'1.0':'ncxWetness'});
      `)
      .replace('#include <lights_fragment_maps>',`
        #if defined(RE_IndirectSpecular)
          vec3 ncxReflectDir=reflect(-geometryViewDir,geometryNormal);
          vec3 ncxUpInView=mat3(viewMatrix)*vec3(0.,1.,0.);
          float ncxReflectedSkyWeight=smoothstep(-.16,.52,dot(ncxReflectDir,ncxUpInView));
          vec3 ncxAtmosphere=mix(ncxWaterHorizon*.54,ncxWaterSky,ncxReflectedSkyWeight);
          float ncxCoat=${reflectance.toFixed(3)}+ncxWetness*.62;
          float ncxGrazing=1.0-saturate(dot(geometryNormal,geometryViewDir));
          float ncxSkyFresnel=mix(.36,1.0,pow(ncxGrazing,3.0));
          radiance+=ncxAtmosphere*ncxCoat*ncxSkyFresnel*${ultra?'2.10':'1.42'}*(1.0 - roughnessFactor*.63);
        #endif
        #include <lights_fragment_maps>
      `);
    // Add depth to the lower courtyard, leaving near surfaces and outage fog alone.
    if(atmosphere)shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
      #if defined(USE_FOG) && !defined(FOG_EXP2)
        float ncxAir = (1.-smoothstep(1.,16.,ncxSurfacePosition.y))
          *smoothstep(24.,115.,vFogDepth)*smoothstep(65.,125.,fogFar);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ncxAir*${ultra?'0.21':'0.10'});
      #endif
    `);
    if(relief)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 ncxViewDx=dFdx(-vViewPosition);
      vec3 ncxViewDy=dFdy(-vViewPosition);
      vec3 ncxBasisX=cross(ncxViewDy,normal);
      vec3 ncxBasisY=cross(normal,ncxViewDx);
      float ncxDet=dot(ncxViewDx,ncxBasisX);
      vec2 ncxHeightGradient=vec2(dFdx(ncxGrain),dFdy(ncxGrain))*ncxFade;
      ${ultra?'ncxHeightGradient+=vec2(dFdx(ncxFine),dFdy(ncxFine))*ncxFineFade;':''}
      vec3 ncxGradient=sign(ncxDet)*${(roughnessJitter*(ultra?.12:.073)).toFixed(4)}
        *(ncxHeightGradient.x*ncxBasisX+ncxHeightGradient.y*ncxBasisY);
      normal=normalize(max(abs(ncxDet),1e-8)*normal-ncxGradient);
    `);
    if(!water)return;
    if(ultra&&reflection){
      shader.uniforms.lakeMirror=reflection.texture;
      shader.uniforms.lakeProjection=reflection.projection;
      shader.uniforms.lakeAmount=reflection.amount;
      shader.fragmentShader='uniform sampler2D lakeMirror; uniform mat4 lakeProjection; uniform float lakeAmount;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(lakeAmount>.5){
          vec4 reflected=lakeProjection*vec4(ncxSurfacePosition,1.);
          vec2 uvR=reflected.xy/reflected.w*.5+.5+ncxWaterSlope.xz*.092;
          vec2 edge=min(uvR,1.-uvR);
          float rim=smoothstep(0.,.045,min(edge.x,edge.y));
          vec2 bank=vec2(7.28,6.38)-abs(ncxSurfaceXZ-vec2(5.6,-49.5));
          float shore=smoothstep(0.,.72,min(bank.x,bank.y));
          outgoingLight=mix(outgoingLight,texture2D(lakeMirror,uvR).rgb, (.31+.53*ncxFresnel)*rim*shore);
        }
        #include <opaque_fragment>
      `);
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 ncxWaterDx=dFdx(ncxSurfaceXZ);
      vec2 ncxWaterDy=dFdy(ncxSurfaceXZ);
      float ncxRippleDetail=1.0-smoothstep(.10,.65,length(ncxWaterDx)+length(ncxWaterDy));
      float ncxRippleA=cos(dot(ncxSurfaceXZ,vec2(1.6,2.7))-ncxSurfaceTime*1.16);
      float ncxRippleB=cos(dot(ncxSurfaceXZ,vec2(-3.4,1.9))+ncxSurfaceTime*.86);
      ${profile.level===2?'ncxRippleB += .28*cos(dot(ncxSurfaceXZ,vec2(4.9,3.7))-ncxSurfaceTime*1.62);':''}
      vec3 ncxWaterSlope=vec3(.082*ncxRippleA,0.,.054*ncxRippleB) * ncxRippleDetail;
      normal=normalize(normal+mat3(viewMatrix)*ncxWaterSlope);
      vec3 ncxViewDir=normalize(vViewPosition);
      float ncxFacing=1.0-clamp(dot(normal,ncxViewDir),0.,1.);
      float ncxFresnel=.02+.98*pow(ncxFacing,5.0);
      vec3 ncxReflect=reflect(-ncxViewDir,normal);
      float ncxReflectedHeight=clamp(dot(ncxReflect,mat3(viewMatrix)*vec3(0.,1.,0.)),0.,1.);
      vec3 ncxReflectedSky=mix(ncxWaterHorizon,ncxWaterSky,smoothstep(0.0,.65,ncxReflectedHeight));
      diffuseColor.rgb=mix(diffuseColor.rgb,ncxReflectedSky,.78*ncxFresnel);
    `);
  };
  return true;
}
