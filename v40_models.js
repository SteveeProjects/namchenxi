/* Accessories are children of the original rig bones. Nam's factory and assets are untouched. */
window.V40Models=(()=>{
 let installed=false;const rigs=new Set();
 const cloth=new Map();const mat=(color)=>{if(!cloth.has(color))cloth.set(color,new THREE.MeshStandardMaterial({color,roughness:.88}));return cloth.get(color);};
 function enhance(r,kind){
  const torso=r.getObjectByName('RigTorso'),head=r.getObjectByName('RigHead');if(!torso)return r;
  const detail=new THREE.Group();detail.name='V40_Accessories';torso.add(detail);
  const box=(parent,size,position,color)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat(color));m.position.set(...position);m.castShadow=true;parent.add(m);return m;};
  // Backpack rear pockets, piping and metal zipper follow torso rotation and crouching.
  const back=kind==='An'?-.145:kind==='Dang'?-.17:-.18;
  box(detail,[.15,.12,.027],[0,.18,back-.05],kind==='An'?'#695548':kind==='Dang'?'#343c49':'#455969');
  box(detail,[.13,.005,.006],[0,.235,back-.067],'#bcad8c');
  box(detail,[.008,.022,.006],[.055,.225,back-.072],'#9eacb2');
  for(const side of [-1,1])box(detail,[.013,.24,.012],[side*.10,.27,.12],kind==='An'?'#89765c':'#758190');
  if(kind==='An'){box(detail,[.038,.028,.012],[-.095,.36,.13],'#9b4d56');box(detail,[.012,.012,.014],[-.095,.36,.14],'#d7b56f');}
  if(kind==='Dang')box(detail,[.065,.038,.008],[.068,.27,.153],'#8f9ca5');
  if(kind==='Thinh'){box(detail,[.024,.075,.015],[.12,.24,.15],'#b1a282');box(detail,[.035,.028,.02],[.12,.19,.15],'#cdb866');}
  if(head){
   // Lift the lower edge of spherical hair caps so fringe does not conceal the eyes.
   head.traverse(o=>{const g=o.geometry,p=g?.parameters;if(o.isMesh&&p?.radius>.10&&p.thetaLength<Math.PI*.7&&o.material?.color&&o.material.color.r+o.material.color.g+o.material.color.b<.4){const pos=g.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,Math.max(pos.getY(i),p.radius*.24));pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}});
   const eyes=head.getObjectByName('V39FaceDetails');if(eyes&&kind==='Dang')eyes.position.y=.022;
   const hair=new THREE.Group();hair.name='V40_HairFinish';head.add(hair);for(const side of [-1,1]){const lock=box(hair,[.013,.07,.012],[side*.104,.12,.015],kind==='An'?'#25242b':kind==='Dang'?'#22252b':'#322b29');lock.rotation.z=side*.14;}}
  r.userData.v40Enhanced=kind;rigs.add(r);return r;
 }
 function install(){if(installed)return;installed=true;for(const [method,kind]of [['createAn','An'],['createDang','Dang'],['createThinh','Thinh']]){const old=V30CharacterFactory[method];V30CharacterFactory[method]=(...args)=>enhance(old(...args),kind);}}
 function update(){if(typeof camera==='undefined'||!camera)return;const p=new THREE.Vector3();for(const r of rigs){r.getWorldPosition(p);const on=SaveManager.data.graphics!=='low'&&p.distanceTo(camera.position)<13;r.traverse(o=>{if(o.name==='V40_Accessories'||o.name==='V40_HairFinish'||o.name==='V39FaceDetails')o.visible=on;});}}
 return {install,update,rigs};
})();
