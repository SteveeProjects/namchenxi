/* Modular roof shapes and collision for hinged leaves. */
window.V49Architecture = (() => {
  let roofPattern, crown;
  function treeCrown(batch,library,x,z,scale,base=0) {
    if(!crown) crown=new THREE.IcosahedronGeometry(1,1).scale(1,.74,1);
    for(const [dx,y,dz,size,key] of [[-.34,2.95,.18,.98,'foliage'],[.39,3.16,-.25,.9,'foliage'],
        [.09,3.68,-.05,.81,'foliageLight']]) {
      batch.addGeometry(key,library.mats[key],crown,x+dx*scale,base+y*scale,z+dz*scale,size*scale);
    }
  }
  function parkedBikes(batch, library, parking) {
    const wheel=new THREE.TorusGeometry(.294,.038,5,12).rotateY(Math.PI/2).toNonIndexed();
    const bar=new THREE.CylinderGeometry(.019,.019,1,6);
    const tube=(start,end,radius)=>{
      const a=new THREE.Vector3(...start), b=new THREE.Vector3(...end);
      const axis=b.clone().sub(a), mid=a.lerp(b,.5);
      const length=axis.length();
      const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
      const oriented=bar.clone().scale(radius,length,radius)
        .applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(rotation))
        .translate(mid.x,mid.y,mid.z);
      const mesh=oriented.toNonIndexed();
      oriented.dispose();
      return mesh;
    };
    const crank=[0,.31,-.08], saddle=[0,.75,-.25], head=[0,.76,.43], rear=[0,.332,-.54], front=[0,.332,.54];
    const frame=[[rear,saddle],[rear,crank],[saddle,crank],[saddle,head],[head,crank],[head,front]]
      .map(([a,b])=>tube(a,b,1.14));
    const steering=[tube(head,[0,.94,.43],1),tube([-.28,.94,.43],[.28,.94,.43],1)];
    const rubber=library.get('v53_tire','#242c2b',.94,0);
    const paint=['#884f47','#426a67','#495369'].map(hex=>library.get('v53_bike_'+hex,hex,.72,.06));
    parking.forEach(([x,z],index)=>{
      for(const axle of [-.54,.54])batch.addGeometry('v53_tire',rubber,wheel,x,.332,z+axle,1);
      for(const piece of frame)batch.addGeometry('v53_bike_'+index%3,paint[index%3],piece,x,0,z,1);
      for(const piece of steering)batch.addGeometry('steel',library.mats.steel,piece,x,0,z,1);
      batch.addBox('v53_tire',rubber,.21,.048,.27,x,.789,z-.25);
      V34Upgrade.regCol(x,.48,z,.55,.96,1.75,'Col_V53_ParkedBike');
    });
    for(const geometry of [wheel,bar,...frame,...steering])geometry.dispose();
  }

  function tilePattern() {
    if(roofPattern) return roofPattern;
    const tile=document.createElement('canvas');
    tile.width=tile.height=64;
    const paint=tile.getContext('2d');
    paint.fillStyle='#dedad4';
    paint.fillRect(0,0,64,64);
    for(let y=0;y<64;y+=16) {
      const offset=y%32===0?0:8;
      paint.fillStyle='#8f8a84';
      paint.fillRect(0,y,64,1);
      paint.fillStyle='#f5f1e8';
      paint.fillRect(0,y+1,64,1);
      for(let x=offset;x<64;x+=16) {
        paint.fillStyle='#aba49e';
        paint.fillRect(x,y+2,1,14);
      }
    }
    roofPattern=new THREE.CanvasTexture(tile);
    roofPattern.encoding=THREE.sRGBEncoding;
    roofPattern.wrapS=roofPattern.wrapT=THREE.RepeatWrapping;
    return roofPattern;
  }

  function roof(group, x, y, z, width, depth, rise, color) {
    const {materials}=V37BuildTools;
    const roofMat=materials.get('v49_roof_'+color,color,.82,.04);
    if(!roofMat.map) {
      roofMat.map=tilePattern();
      roofMat.needsUpdate=true;
    }
    const cap=materials.get('v49_gable','#e2cca6',.93,0);
    const trim=materials.get('v49_roof_trim','#b9a58b',.92,0);
    const create=(geometry,material,name,cx,cy,cz)=>{
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=name;
      mesh.position.set(cx,cy,cz);
      mesh.receiveShadow=true;
      group.add(mesh);
      return mesh;
    };
    const slope=Math.hypot(depth/2,rise);
    const angle=Math.atan2(rise,depth/2);
    for(const side of [-1,1]) {
      const geometry=new THREE.BoxGeometry(width,.15,slope+.025);
      const uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*width*.82,uv.getY(i)*slope*.65);
      const panel=create(geometry,roofMat,'V49RoofPanel',
        x,y+rise/2,z+side*depth/4);
      panel.rotation.x=side*angle;
      create(new THREE.BoxGeometry(width,.17,.13),trim,'V49Eave',x,y-.037,z+side*depth/2);
    }
    create(new THREE.BoxGeometry(width+.07,.18,.19),roofMat,'V49RoofRidge',x,y+rise,z);
    const triangle=new THREE.Shape();
    triangle.moveTo(-depth/2,0);
    triangle.lineTo(depth/2,0);
    triangle.lineTo(0,rise);
    triangle.closePath();
    for(const side of [-1,1]) {
      const gable=create(new THREE.ShapeGeometry(triangle),cap,'V49Gable',x+side*(width/2-.11),y,z);
      gable.rotation.y=side*Math.PI/2;
    }
  }

  const angle=.48*Math.PI;
  function openDoorHit(door,x,y,z,radius,height) {
    // Project the cylinder into the same local frame used by the rendered hinge.
    const base=door.rotY||0, bc=Math.cos(base), bs=Math.sin(base);
    const hinge=-door.width/2+.08;
    const centreX=door.x+hinge*bc, centreZ=door.z-hinge*bs;
    if(Math.hypot(x-centreX,z-centreZ)>door.width+radius) return null;
    const rotation=base+angle, c=Math.cos(rotation), s=Math.sin(rotation);
    const dx=x-centreX,dz=z-centreZ;
    const local=checkCircleBoxCollision3D(dx*c-dz*s,y,dx*s+dz*c,radius,height,{
      minX:0,maxX:door.width-.16,minZ:-.055,maxZ:.055,minY:door.y-1.1,maxY:door.y+1.1
    });
    return local&&{nx:local.nx*c+local.nz*s,nz:-local.nx*s+local.nz*c,overlap:local.overlap};
  }

  return {roof,treeCrown,parkedBikes,openDoorHit,doorAngle:angle};
})();
