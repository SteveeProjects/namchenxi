import * as T from '../preview/vendor/three.module.js';

const materialDefaults=new WeakMap();
const textureQuality=new WeakMap();

export function tuneCharacterMaterials(root,level,maxAnisotropy){
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    for(const material of [].concat(mesh.material)){
      if(!materialDefaults.has(material)){
        materialDefaults.set(material,{roughness:material.roughness,metalness:material.metalness});
      }
      const original=materialDefaults.get(material);
      const skin=/skin|^lip/i.test(material.name);
      const cloth=/polo|shorts|shirt|clothes|suit|tee|fabric|trousers|skirt|aodai/i.test(material.name);
      material.userData.ncxActorMaterial=level;
      if(material.isMeshStandardMaterial){
        // Broader skin highlights and less metallic cloth reduce bright pixel-sized flecks.
        material.roughness=level?(skin?Math.max(.68,original.roughness):cloth?Math.max(.82,original.roughness):original.roughness):original.roughness;
        material.metalness=level&&(skin||cloth)?Math.min(.04,original.metalness):original.metalness;
      }
      const anisotropy=Math.min(maxAnisotropy,level===2?12:level?8:2);
      for(const key of ['map','normalMap','roughnessMap','metalnessMap','alphaMap']){
        const texture=material[key];
        if(!texture||texture.isCompressedTexture||textureQuality.get(texture)===anisotropy)continue;
        texture.magFilter=T.LinearFilter;
        texture.minFilter=T.LinearMipmapLinearFilter;
        texture.generateMipmaps=true;
        texture.anisotropy=anisotropy;
        texture.needsUpdate=true;
        textureQuality.set(texture,anisotropy);
      }
    }
  });
}

export function createCharacterContactShadows(parent){
  const geometry=new T.PlaneGeometry(1,1);
  geometry.rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    uniforms:{opacity:{value:.5}},
    vertexShader:`varying vec2 localUV;
      void main(){
        localUV=uv;
        gl_Position=projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 localUV;
      uniform float opacity;
      void main(){
        vec2 p=localUV*2.-1.;
        float radius=dot(p,p);
        float shadow=1.-smoothstep(0.,1.,radius);
        gl_FragColor=vec4(.015,.022,.036,opacity*shadow*shadow);
      }`,
  });
  const areas=new T.InstancedMesh(geometry,material,7);
  areas.name='characters.contact-shadows';
  areas.frustumCulled=false;areas.visible=false;areas.count=0;
  areas.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(areas);
  const matrix=new T.Matrix4();
  return (models,level)=>{
    areas.visible=level>0;
    if(!areas.visible)return;
    material.uniforms.opacity.value=level===2?.58:.49;
    let count=0;
    for(const model of models){
      const {root,ride}=model;
      if(!root.visible)continue;
      const {x,y,z}=root.position;
      const radius=ride?.visible?1.75:1.1;
      matrix.makeScale(radius,1,ride?.visible?1.4:.86).setPosition(x,y+.025,z);
      areas.setMatrixAt(count++,matrix);
    }
    areas.count=count;
    areas.instanceMatrix.needsUpdate=true;
  };
}
