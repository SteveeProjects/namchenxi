import * as T from '../preview/vendor/three.module.js';

// Pack half-resolution bright highlights and occlusion into one buffer.
const vertexShader='varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const gather=`
varying vec2 v;
uniform sampler2D colorMap,depthMap;
uniform mat4 inverseProjection;
uniform vec2 pixel;
vec3 pointAt(vec2 uv){
 vec4 p=inverseProjection*vec4(uv*2.-1.,texture2D(depthMap,uv).x*2.-1.,1.);
 return p.xyz/p.w;
}
void main(){
 vec3 p=pointAt(v);
 #ifdef OCCLUSION
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 #endif
 float ao=0.;
 vec3 glow=vec3(0.);
 if(-p.z<48.){
   vec2 dir=vec2(1.,0.);
   for(int i=0;i<TAPS;i++){
     float f=(float(i)+1.)/float(TAPS);
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     #ifdef OCCLUSION
       vec2 u=v+pixel*dir*(2.+f*clamp(100./max(.1,-p.z),3.,28.));
       vec3 delta=pointAt(u)-p;
       float d=length(delta);
       ao+=max(0.,(dot(normal,delta)-.018)/max(.001,d)-.08)*(1.-smoothstep(.14,1.15,d));
     #endif
     #ifdef GLOW
       vec3 c=texture2D(colorMap,v+pixel*dir*(1.+f*10.)).rgb;
       glow+=min(c,vec3(5.))*smoothstep(1.65,3.4,max(c.r,max(c.g,c.b)))*(1.-f*.65);
     #endif
   }
 }
 gl_FragColor=vec4(glow/float(TAPS),min(.37,ao*1.65/float(TAPS)));
}`;
const resolve=`
varying vec2 v;
uniform sampler2D colorMap,depthMap,features;
uniform vec2 pixel;
uniform mat4 inverseProjection;
float zAt(vec2 u){
 float d=texture2D(depthMap,u).r*2.-1.;
 return 1./(inverseProjection[2].w*d+inverseProjection[3].w);
}
void main(){
 vec3 c=texture2D(colorMap,v).rgb;
 float z=zAt(v);
 #ifdef EDGE_AA
   // Only soften contrast edges. Preserve depth boundaries in the AO resolve below.
   float center=dot(c,vec3(.2126,.7152,.0722));
   vec3 a=texture2D(colorMap,v+vec2(pixel.x,0.)).rgb;
   vec3 b=texture2D(colorMap,v-vec2(pixel.x,0.)).rgb;
   vec3 d=texture2D(colorMap,v+vec2(0.,pixel.y)).rgb;
   vec3 e=texture2D(colorMap,v-vec2(0.,pixel.y)).rgb;
   vec3 luma=vec3(.2126,.7152,.0722);
   vec2 edge=vec2(abs(dot(a-b,luma)),abs(dot(d-e,luma)));
   float blend=smoothstep(.07,.35,max(edge.x,edge.y))/4.;
   vec3 pair=edge.x>edge.y?(a+b)*.5:(d+e)*.5;
   if(abs(dot(pair,luma)-center)>.018)c=mix(c,pair,blend);
 #endif
 vec4 sum=vec4(0.);
 if(z<49.){
 sum=texture2D(features,v);
 float weight=1.;
 for(int i=0;i<FILTERS;i++){
   float a=float(i)*6.2831853/float(FILTERS);
   vec2 uv=v+vec2(cos(a),sin(a))*pixel*2.;
   float w=1.-smoothstep(.035,.12+z*.014,abs(z-zAt(uv)));
   sum+=texture2D(features,uv)*w;
   weight+=w;
 }
 sum/=weight;
 }
 gl_FragColor=vec4(c*(1.-sum.a)+sum.rgb*.16,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

function buffers(ultra,ao,bloom){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const main=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});
 const half=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const uniforms={colorMap:{value:main.texture},depthMap:{value:main.depthTexture},features:{value:half.texture},
   inverseProjection:{value:null},pixel:{value:new T.Vector2()}};
 const defines={TAPS:ultra?12:6,FILTERS:ultra?8:4};
 if(ao)defines.OCCLUSION=1;
 if(ultra)defines.EDGE_AA=1;
 if(bloom)defines.GLOW=1;
 const shader=fragmentShader=>new T.ShaderMaterial({defines,uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false});
 const first=shader(gather),final=shader(resolve);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),first);
 quad.frustumCulled=false;scene.add(quad);
 return {main,half,uniforms,first,final,quad,scene,camera,dispose(){
   main.dispose();half.dispose();first.dispose();final.dispose();quad.geometry.dispose();
 }};
}
export function campusEffects(renderer,query){
 const off=new Set((query.get('fxOff')||'').split(','));
 const capable=renderer.extensions.has('EXT_color_buffer_float')&&renderer.capabilities.maxTextures>=12;
 const lastAim=new T.Quaternion(),size=new T.Vector2(),eye=new T.PerspectiveCamera(),dir=new T.Vector3(),plane=new T.Plane(),
   clip=new T.Vector4(),q=new T.Vector4(),frustum=new T.Frustum(),vp=new T.Matrix4();
 let fx,mirror,variant='',water,root,next=0;
 const reflection={texture:{value:null},projection:{value:new T.Matrix4()},amount:{value:0}};
 const stats={capable,variant:'',reflections:0};
 function lake(map,scene,camera,time,enabled){
   reflection.amount.value=0;
   if(!enabled){next=0;return;}
   const pond=map.getChunkRoot('site.pond');
   if(!pond?.visible)return;
   if(pond!==root){root=pond;water=root.getObjectByName('pond-water');next=0;}
   if(!water?.visible||camera.position.y<-.4||camera.position.distanceToSquared(water.geometry.boundingSphere.center)>27*27)return;
   camera.updateMatrixWorld();
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   if(!frustum.intersectsObject(water))return;
   if(!mirror)mirror=new T.WebGLRenderTarget(384,256,{type:T.HalfFloatType});
   reflection.texture.value=mirror.texture;
   const stationary=eye.position.x===camera.position.x&&eye.position.z===camera.position.z
     &&Math.abs(eye.position.y+camera.position.y+.828)<.001
     &&eye.fov===camera.fov&&eye.aspect===camera.aspect&&lastAim.equals(camera.quaternion);
   if(time>=next&&(next===0||!stationary||time>=next+1)){
     lastAim.copy(camera.quaternion);
     next=time+.24;
     const h=-.414;
     eye.copy(camera);eye.position.y=2*h-camera.position.y;
     camera.getWorldDirection(dir);dir.y*=-1;
     eye.up.set(0,1,0).applyQuaternion(camera.quaternion);eye.up.y*=-1;
     eye.lookAt(dir.add(eye.position));eye.updateMatrixWorld();
     // Oblique near plane clips submerged geometry from the mirrored view.
     plane.setComponents(0,1,0,-h).applyMatrix4(eye.matrixWorldInverse);
     clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
     const m=eye.projectionMatrix.elements;
     q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
     const dot=clip.dot(q);
     if(Math.abs(dot)<1e-5){next=0;return;}
     clip.multiplyScalar(2/dot);
     m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
     eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
     reflection.projection.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
     const shadows=renderer.shadowMap.needsUpdate;
     water.visible=false;renderer.shadowMap.needsUpdate=false;
     try{renderer.setRenderTarget(mirror);renderer.render(scene,eye);stats.reflections++;}
     finally{water.visible=true;renderer.shadowMap.needsUpdate=shadows;renderer.setRenderTarget(null);}
   }
   reflection.amount.value=1;
 }
 function render(map,scene,camera,time,detail,indoors){
   const ultra=detail===2,active=capable&&detail>0;
   const ao=active&&!off.has('ao'),bloom=active&&!off.has('bloom')&&map.power.online;
   const live=active&&ultra&&!off.has('reflection')&&map.power.online;
   const key=ao||bloom?[detail,+ao,+bloom].join(':'):'direct';
   if(key!==variant){
     variant=stats.variant=key;fx?.dispose();
     fx=ao||bloom?buffers(ultra,ao,bloom):null;
   }
   if(!live&&mirror){mirror.dispose();mirror=null;reflection.texture.value=null;}
   renderer.info.autoReset=false;renderer.info.reset();
   lake(map,scene,camera,time,live&&!indoors);
   if(!fx){renderer.render(scene,camera);return;}
   renderer.getDrawingBufferSize(size);
   const {main,half,uniforms,quad,first,final}=fx;
   if(main.width!==size.x||main.height!==size.y){
     main.setSize(size.x,size.y);
     half.setSize(Math.max(1,size.x>>1),Math.max(1,size.y>>1));
   }
   uniforms.inverseProjection.value=camera.projectionMatrixInverse;
   uniforms.pixel.value.set(1/size.x,1/size.y);
   renderer.setRenderTarget(main);renderer.render(scene,camera);
   quad.material=first;renderer.setRenderTarget(half);renderer.render(fx.scene,fx.camera);
   quad.material=final;renderer.setRenderTarget(null);renderer.render(fx.scene,fx.camera);
 }
 return {render,stats,reflection,off};
}
