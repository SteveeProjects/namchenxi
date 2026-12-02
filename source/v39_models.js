window.V39Models=(()=>{
 const rigs=new Set();let installed=false,weave;
 function fabric(){if(weave)return weave;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,64,64);for(let i=0;i<64;i+=4){g.fillStyle='#919191';g.fillRect(i,0,1,64);g.fillStyle='#747474';g.fillRect(0,i,64,1);}weave=new THREE.CanvasTexture(c);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(8,8);return weave;}
 function enhance(root,kind){
  root.name='Character_'+kind+'_V39';root.userData.v39Enhanced=true;
  const torso=root.getObjectByName('RigTorso');if(!torso)return root;
  const details=new THREE.Group();details.name='V39Tailoring';torso.add(details);
  const head=root.getObjectByName('RigHead');
  if(head){
   // Keep a visible eye line below the fringe; the original face texture alone is unreadable at gameplay distance.
   if(kind!=='Dang')head.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)&&o.material?.color&&o.material.color.r+o.material.color.g+o.material.color.b<.12)o.position.y+=.016;});
   const face=new THREE.Group();face.name='V39FaceDetails';head.add(face);
   const white=new THREE.MeshStandardMaterial({color:'#e5dfd2',roughness:.55}),iris=new THREE.MeshStandardMaterial({color:'#302820',roughness:.5});
   const front=kind==='Thinh'?.128:kind==='Dang'?.122:.116;
   for(const s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),white);eye.scale.set(.014,.0065,.004);eye.position.set(s*.044,.105,front);face.add(eye);const pupil=new THREE.Mesh(new THREE.SphereGeometry(.0045,10,6),iris);pupil.position.set(s*.044,.105,front+.004);face.add(pupil);const brow=new THREE.Mesh(new THREE.BoxGeometry(.026,.003,.003),iris);brow.position.set(s*.044,.120,front-.001);brow.rotation.z=s*.07;face.add(brow);}
  }
  const trim=new THREE.MeshStandardMaterial({color:kind==='Dang'?'#586174':'#9aafc9',roughness:.85});
  const box=(w,h,d,x,y,z,mat=trim,parent=details)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;};
  // Seams and a three-dimensional chest badge follow the original articulated torso.
  const front=kind==='Dang'?.133:kind==='An'?.112:.146;
  box(.003,.22,.003,0,.24,front);box(.058,.002,.003,-.082,.27,front+.003);box(.003,.055,.003,-.11,.295,front+.003);box(.003,.055,.003,-.055,.295,front+.003);
  const badge=new THREE.MeshStandardMaterial({color:kind==='Dang'?'#b53543':'#cfb66b',metalness:.28,roughness:.5});box(.023,.030,.005,.085,.33,front+.004,badge);
  for(let i=0;i<3;i++)box(.006,.002,.006,.085,.323+i*.007,front+.008,trim);
  // Small seam bands and knuckle highlights preserve the existing hand silhouette.
  for(const side of ['L','R']){const arm=root.getObjectByName('RigForearm'+side);if(!arm)continue;const detail=new THREE.Group();detail.name='V39Cuff';arm.add(detail);const band=new THREE.Mesh(new THREE.TorusGeometry(kind==='An'?.029:.039,.0025,4,12),trim);band.rotation.x=Math.PI/2;band.position.y=kind==='An'?-.19:-.207;detail.add(band);}
  root.traverse(o=>{if(!o.isMesh)return;const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){if(mat.isMeshStandardMaterial&&mat.roughness>=.8&&!mat.transparent){mat.bumpMap=fabric();mat.bumpScale=.00015;mat.needsUpdate=true;}if(mat.map){mat.map.anisotropy=2;mat.map.needsUpdate=true;}}});
  rigs.add(root);return root;
 }
 function install(){if(installed||!window.V30CharacterFactory)return;installed=true;for(const [method,kind]of [['createAn','An'],['createDang','Dang'],['createThinh','Thinh']]){const original=V30CharacterFactory[method];V30CharacterFactory[method]=function(...args){return enhance(original.apply(this,args),kind);};}}
 function update(){if(typeof camera==='undefined'||!camera)return;const pos=new THREE.Vector3();for(const r of rigs){r.getWorldPosition(pos);const visible=SaveManager.data.graphics!=='low'&&pos.distanceTo(camera.position)<14;r.traverse(o=>{if(o.name==='V39Tailoring'||o.name==='V39Cuff')o.visible=visible;});}}
 return {install,update,rigs};
})();
