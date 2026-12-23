import * as T from '../preview/vendor/three.module.js';
import { mergeGeometries } from '../preview/vendor/utils/BufferGeometryUtils.js';

const UP=new T.Vector3(0,1,0);
const WHITE=new T.Color(1,1,1);
const YAW_AXIS=new T.Vector3(0,1,0);
const vec=a=>new T.Vector3(...a);
const noShadow=new Set(['glass','door-glass','school-logo','lamp','flag','pavers','path','lawn','soil','terrazzo','plant','mulch-detail','leaf']);
const unitBox=new T.BoxGeometry();
const groundedUV=new Set(['pavers','path','lawn','asphalt']);

function boxGeometry(p,size,tile,worldUV=false) {
  const geo=unitBox.clone();
  const uv=geo.attributes.uv;
  const [dx,dy,dz]=size;
  const faces=[[dz,dy],[dz,dy],[dx,dz],[dx,dz],[dx,dy],[dx,dy]];
  faces.forEach(([u,v],i)=>{
    for(let j=i*4;j<i*4+4;j++) uv.setXY(j,uv.getX(j)*u/tile,uv.getY(j)*v/tile);
  });
  geo.scale(...size).translate(...p);
  if(worldUV) for(let i=8;i<16;i++) uv.setXY(i,geo.attributes.position.getX(i)/tile,-geo.attributes.position.getZ(i)/tile);
  geo.clearGroups();
  return geo;
}

function colored(geo,color) {
  const n=geo.attributes.position.count, values=new Float32Array(n*3);
  for(let i=0;i<n;i++) color.toArray(values,3*i);
  geo.setAttribute('color',new T.BufferAttribute(values,3));
  return geo;
}

function surface(points,indices,uvs) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs.flat(),2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function random(seed) {
  let n=seed|0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};
}

function gltfPrototype(gltf,hingeName) {
  gltf.scene.updateMatrixWorld(true);
  const meshes=[],hinge=hingeName&&gltf.scene.getObjectByName(hingeName);
  const bounds=new T.Box3();
  function visit(o, excluded) {
    const hidden=excluded || /^(col_|ucx_|collider|collision|interact_anchor)/i.test(o.name);
    if (o.isMesh&&!hidden) {
      meshes.push(o);
      o.geometry.computeBoundingBox();
      bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    }
    o.children.forEach(ch=>visit(ch,hidden));
  }
  visit(gltf.scene,false);
  if(bounds.isEmpty()) throw new Error('GLB has no renderable mesh');
  const center=bounds.getCenter(new T.Vector3());
  center.y=bounds.min.y;
  const normal=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
  // The prepared geometry keeps original UVs/materials but leaves source collision nodes out.
  const materials=new Map();
  for(const mesh of meshes){
    if(hinge&&mesh.parent===hinge)continue;
    const g=mesh.geometry;
    const list=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    const groups=list.length>1?g.groups:[{start:0,count:g.index?.count??g.attributes.position.count,materialIndex:0}];
    for(const group of groups){
      const mat=list[group.materialIndex];
      const output=new T.BufferGeometry();
      for(const name of ['position','normal','uv','color','tangent','uv1','uv2']){
        const input=g.attributes[name];
        if(!input) continue;
        const array=new Float32Array(group.count*input.itemSize);
        for(let i=0;i<group.count;i++){
          const point=g.index?g.index.getX(group.start+i):group.start+i;
          for(let j=0;j<input.itemSize;j++) array[i*input.itemSize+j]=input.getComponent(point,j);
        }
        output.setAttribute(name,new T.BufferAttribute(array,input.itemSize));
      }
      output.applyMatrix4(new T.Matrix4().multiplyMatrices(normal,mesh.matrixWorld));
      if(!materials.has(mat)) materials.set(mat,[]);
      materials.get(mat).push(output);
    }
  }
  const meshesByMaterial=[...materials].map(([mat,geos])=>{
    const geometry=mergeGeometries(geos);
    geos.forEach(g=>g.dispose());
    if(!geometry) throw new Error('Inconsistent vertex attributes in GLB material group');
    return {geometry,material:mat};
  });
  const moving=hinge?.clone();
  if(moving)moving.position.setFromMatrixPosition(hinge.matrixWorld).applyMatrix4(normal);
  return {meshes:meshesByMaterial,hinge:moving};
}

export { gltfPrototype };

const smallShadowProps=new Set(['keyboard','textbook','stack_of_books','ceiling_fan','drain_grate']);

export function buildChunk(id,commands,materials,assets) {
  const root=new T.Group();
  root.name=id;
  root.userData.chunk=id;
  const batches=new Map(), transparent=new Map(), props=new Map(), flags=[], doors=new Map(), hinges=new Map(), lights=[];
  const owned=new Set(),coarseFoliage=[];
  const mat=id=>materials.get(id).material;
  const tile=id=>materials.get(id).tile;
  let roofPlacement=null;
  function add(id,geo,planeKey=id) {
    if(roofPlacement)geo.rotateY(Math.PI/2).translate(roofPlacement[0],0,roofPlacement[1]);
    if(mat(id).transparent){
      if(!transparent.has(planeKey)) transparent.set(planeKey,{id,geos:[]});
      transparent.get(planeKey).geos.push(geo);
    } else {
      if (!batches.has(id)) batches.set(id,[]);
      batches.get(id).push(geo);
    }
  }
  function box(m,p,s,opts={}){
    if(opts.cutWestStair){
      // Full slab underside except the clear shaft and its approach. Upper floors supply the walkable slabs.
      const end=-26.8;
      add(m,boxGeometry([(33+end)*.5,p[1],p[2]],[33-end,s[1],s[2]],tile(m)[0]));
      add(m,boxGeometry([-29.9,p[1],-24.505],[6.2,s[1],2.99],tile(m)[0]));
      return;
    }
    const key=m==='glass'?(s[2]<s[0]?m+'.z'+p[2]:m+'.x'+p[0]):m;
    const geometry=boxGeometry(p,s,tile(m)[0],groundedUV.has(m));
    if(opts.picket){
      // Both ends are buried in the tread and rail, so only the vertical faces are visible.
      const index=geometry.index.array;
      geometry.setIndex([...index.slice(0,12),...index.slice(24)]);
    }
    add(m,geometry,key);
  }
  function cyl(m,p,rt,rb,h,segments=8){
    const geo=new T.CylinderGeometry(rt,rb,h,segments,1);
    geo.clearGroups();
    geo.translate(...p);
    add(m,geo);
  }
  function beam(m,a,b,width,shape='round'){
    const v=vec(b).sub(vec(a)), length=v.length(), mid=vec(a).addScaledVector(v,.5);
    if(length<.00001) return;
    const g=shape==='square'?boxGeometry([0,0,0],[width,length,width],tile(m)[0]):new T.CylinderGeometry(width*.46,width*.5,length,7,1);
    if(m==='bark'){
      const uv=g.getAttribute('uv');const scale=tile(m)[0];
      for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*Math.max(.47,width*Math.PI/scale),uv.getY(i)*length/scale);
    }
    g.clearGroups();
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,v.normalize()));
    g.translate(...mid);
    add(m,g);
  }
  function plane(m,p,size,yaw=0){
    const geo=new T.PlaneGeometry(...size);
    geo.rotateY(yaw);
    geo.translate(...p);
    add(m,geo);
  }
  function clayCaps(from,to,width) {
    const start=vec(from),delta=vec(to).sub(start),length=delta.length();
    if(length<.12) return;
    const axis=delta.normalize(),cross=new T.Vector3().crossVectors(axis,UP).normalize();
    const count=Math.max(1,Math.ceil(length/.32)),step=length/count;
    const points=[],indices=[],uv=[],colors=[];
    const shape=[[-1,0],[-.79,.49],[-.43,.84],[0,1],[.43,.84],[.79,.49],[1,0]];
    for(let tile=0;tile<count;tile++){
      const tone=.76+((tile*13+3)%11)*.025;
      for(const [ring,at] of [[0,tile*step],[1,(tile+1)*step-.009]]){
        const wave=ring===0?1:.87, center=start.clone().addScaledVector(axis,at);
        for(const [u,h] of shape){
          const p=center.clone().addScaledVector(cross,u*width*.5*wave);
          p.y+=.014+h*width*.43*wave;
          points.push(p.toArray());uv.push([(u+1)*.5,ring]);colors.push(tone,tone,tone);
        }
      }
      const off=tile*shape.length*2;
      for(let i=0;i+1<shape.length;i++){
        const a=off+i,b=a+shape.length;
        indices.push(a+1,b,a,a+1,b+1,b);
      }
      for(let i=1;i+1<shape.length;i++){
        indices.push(off,off+i,off+i+1);
        const end=off+shape.length;
        indices.push(end,end+i+1,end+i);
      }
    }
    const geo=surface(points,indices,uv);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    add('roof-cap',geo);
  }
  function hip(m,x,z,w,d,y,ridge,rw){
    if(d>w*1.35&&!roofPlacement){
      roofPlacement=[x,z];
      try{hip(m,0,0,d,w,y,ridge,d-w*.68);}finally{roofPlacement=null;}
      return;
    }
    const west=x-w*.5,east=x+w*.5,north=z-d*.5,south=z+d*.5;
    const rw0=x-rw*.5,rw1=x+rw*.5;
    const [u,v]=tile(m);
    const run=Math.hypot(d*.5,ridge-y);
    const endRun=Math.hypot((w-rw)*.5,ridge-y);
    const quads=[
      [[[west,y,south],[east,y,south],[rw1,ridge,z],[rw0,ridge,z]],[[0,0],[w/u,0],[(w+rw)/2/u,run/v],[(w-rw)/2/u,run/v]]],
      [[[east,y,north],[west,y,north],[rw0,ridge,z],[rw1,ridge,z]],[[0,0],[w/u,0],[(w+rw)/2/u,run/v],[(w-rw)/2/u,run/v]]],
    ];
    for(const [p,uv] of quads) add(m,surface(p,[0,1,2,0,2,3],uv));
    add(m,surface([[west,y,north],[west,y,south],[rw0,ridge,z]],[0,1,2],[[0,0],[d/u,0],[d/(2*u),endRun/v]]));
    add(m,surface([[east,y,south],[east,y,north],[rw1,ridge,z]],[0,1,2],[[0,0],[d/u,0],[d/(2*u),endRun/v]]));
    clayCaps([rw0,ridge+.016,z],[rw1,ridge+.016,z],.235);
    for(const [edge,k] of [[west,rw0],[east,rw1]]) for(const zz of [north,south]){
      clayCaps([edge,y+.009,zz],[k,ridge+.022,z],.20);
    }
    for(const zz of [north,south]) beam('roof-edge',[west,y,zz],[east,y,zz],.12,'square');
    for(const xx of [west,east]) beam('roof-edge',[xx,y,north],[xx,y,south],.12,'square');
  }
  function stairMesh(m,from,to,width,count){
    const [x,y,z]=from,[,top,end]=to,run=end-z,rise=top-y;
    const direction=Math.sign(run),left=x-width/2,right=x+width/2,depth=.20;
    function face(key,points,normal){
      const [a,b,c]=points, scale=tile(key)[0];
      const cross=vec(b).sub(vec(a)).cross(vec(c).sub(vec(a)));
      const indices=cross.dot(vec(normal))>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
      const uv=points.map(([px,py,pz])=>normal[0]?[pz/scale,py/scale]:normal[2]?[px/scale,py/scale]:[px/scale,pz/scale]);
      add(key,surface(points,indices,uv));
    }
    const span=(key,a,b,h,normal)=>face(key,[[left,h,a],[right,h,a],[right,h,b],[left,h,b]],normal);
    for(let i=0;i<count;i++){
      const a=z+run*i/count,b=z+run*(i+1)/count;
      const low=y+rise*i/count,high=y+rise*(i+1)/count;
      const edge=a+(b-a)*.17;
      span('basalt',a,edge,high,[0,1,0]);
      span('terrazzo',edge,b,high,[0,1,0]);
      const nosing=high-.028;
      face(m,[[left,low,a],[right,low,a],[right,nosing,a],[left,nosing,a]],[0,0,-direction]);
      face('basalt',[[left,nosing,a],[right,nosing,a],[right,high,a],[left,high,a]],[0,0,-direction]);
      for(const [side,px] of [[-1,left],[1,right]]){
        face(m,[[px,low-depth,a],[px,high-depth,b],[px,high,b],[px,high,a]],[side,0,0]);
      }
    }
    face(m,[[left,y-depth,z],[right,y-depth,z],[right,top-depth,end],[left,top-depth,end]],[0,-1,0]);
    face(m,[[left,y-depth,z],[right,y-depth,z],[right,y,z],[left,y,z]],[0,0,-direction]);
    face(m,[[left,top-depth,end],[right,top-depth,end],[right,top,end],[left,top,end]],[0,0,direction]);
  }

  function gable(m,shape,...a){
    if(shape==='ramp'){
      const [from,to,w]=a;
      const [x,y,z]=from, [xx,yy,zz]=to;
      add(m,surface([[x-w/2,y,z],[x+w/2,y,z],[xx+w/2,yy,zz],[xx-w/2,yy,zz]],
        [0,1,2,0,2,3],[[0,0],[w/2.4,0],[w/2.4,.44],[0,.44]]));
    } else {
      const [x,z,w,b,t,d]=a;
      add(m,surface([[x-w*.5,b,z+d*.5],[x+w*.5,b,z+d*.5],[x,t,z+d*.5]],[0,1,2],[[0,0],[w/2.5,0],[w/5,(t-b)/2.5]]));
      add(m,surface([[x+w*.5,b,z-d*.5],[x-w*.5,b,z-d*.5],[x,t,z-d*.5]],[0,1,2],[[0,0],[w/2.5,0],[w/5,(t-b)/2.5]]));
    }
  }

  function taperedTrunk(x,y,z,height,stem,bend,lean,seed,backdrop) {
    const sections=[[0,.054],[.055,.049],[.16,.044],[.29,.038],[.47,.031],[.67,.027],[.84,.023],[1,.018]];
    const radius=backdrop?8:14, points=[],indices=[],uv=[];
    const phase=seed*.35,textureScale=tile('bark')[0];
    for(const [fraction,width] of sections){
      const t=fraction*fraction*(2-fraction);
      for(let i=0;i<=radius;i++){
        const a=i/radius*Math.PI*2;
        const ridges=Math.sin(a*3+phase)*.085+Math.sin(a*5+phase*.7)*.055;
        const root=Math.max(0,1-fraction*6)*Math.max(0,Math.sin(a*5+phase))*.28;
        const r=width*height*(1+ridges+root);
        points.push([x+bend*t+r*Math.cos(a),y-.055+fraction*(height*stem+.055),z+lean*t+r*Math.sin(a)]);
        uv.push([i/radius*Math.max(1,height*.19/textureScale),fraction*height*stem/textureScale]);
      }
    }
    const stride=radius+1;
    for(let row=0;row<sections.length-1;row++) for(let j=0;j<radius;j++){
      const a=row*stride+j,b=a+stride;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
    const geo=surface(points,indices,uv),normal=geo.getAttribute('normal');
    for(let row=0;row<sections.length;row++){
      const p=row*stride,q=p+radius;
      const n=new T.Vector3().fromBufferAttribute(normal,p).add(new T.Vector3().fromBufferAttribute(normal,q)).normalize();
      normal.setXYZ(p,n.x,n.y,n.z);normal.setXYZ(q,n.x,n.y,n.z);
    }
    add('bark',geo);
  }

  function tree(p,h,seed,style) {
    const r=random(seed), [x,y,z]=p;
    const shrub=style==='shrub';
    const backdrop=style==='backdrop';
    const flamboyant=style==='flamboyant';
    const stem=shrub?.27:flamboyant?.48:.55;
    const bend=(r()-.5)*h*.16;
    const lean=(r()-.5)*h*.16;
    const trunk=[x+bend,y+h*stem,z+lean];
    if(!shrub){
      taperedTrunk(x,y,z,h,stem,bend,lean,seed,backdrop);
      for(let i=0;i<5;i++){
        const a=r()*Math.PI*2, spread=h*(.031+r()*.031);
        beam('bark',[x+Math.cos(a)*spread,y+.008,z+Math.sin(a)*spread],[x,y+h*.106,z],h*.027);
      }
    }
    const zones=shrub?8:backdrop?9:flamboyant?16:17;
    for(let i=0;i<zones;i++){
      const a=i*2.399+(r()-.5)*.51;
      const radial=(.20+r()*.83) * (shrub?h*.29:flamboyant?h*.50:h*.37);
      const altitude=h*((shrub?.46:flamboyant?.52:.61)+r()*(shrub?.30:flamboyant?.32:.28)) - radial*.19;
      const center=[x+Math.cos(a)*radial+bend,y+altitude,z+Math.sin(a)*radial+lean];
      if(!shrub){
        const base=[x+bend*(.70+r()*.2),trunk[1]-h*(.19+r()*.05),z+lean*.72];
        const middle=[(base[0]+center[0])*.5,Math.min(center[1]-.18,trunk[1]+h*.11),(base[2]+center[2])*.5];
        beam('bark',base,middle,h*(.018+r()*.011));
        beam('bark',middle,center,h*.013);
      }
      const ring=shrub?5:backdrop?5:13;
      for(let j=0;j<ring;j++){
        const aa=r()*Math.PI*2, rr=(.15+r())*h*(shrub?.20:.112);
        const offset=[center[0]+Math.cos(aa)*rr,center[1]+(r()-.43)*h*.18,center[2]+Math.sin(aa)*rr];
        const cards=shrub||backdrop?2:3;
        for(let k=0;k<cards;k++){
          const size=h*(shrub?.41:backdrop?.37:.204)*(.73+r()*.64);
          const geo=new T.PlaneGeometry(size,size*(.72+r()*.20));
          geo.rotateX((r()-.53)*2.42);
          geo.rotateZ((r()-.52)*1.71);
          geo.rotateY(k*Math.PI/3+a+(r()-.5)*.83);
          geo.translate(...offset);
          const color=WHITE.clone().multiplyScalar(.82+r()*.48);
          if(flamboyant && i%3===0) color.multiply(new T.Color(1.15,1.00,.68));
          colored(geo,color);
          if(k===0&&j%2===0)coarseFoliage.push(geo.clone().translate(-offset[0],-offset[1],-offset[2])
            .scale(1.32,1.28,1.32).translate(...offset));
          add('leaf',geo);
        }
      }
    }
  }

  function plants(p,d,count,seed,scale=1) {
    const r=random(seed);
    for(let i=0;i<count;i++){
      const x=p[0]+(r()-.5)*d[0], z=p[2]+(r()-.5)*d[1];
      const h=(.17+r()*.26)*scale;
      for(let j=0;j<8;j++){
        const a=r()*Math.PI*2, w=(.017+r()*.040)*Math.sqrt(scale);
        const dx=Math.cos(a), dz=Math.sin(a);
        const geo=surface([
          [x-dz*w,p[1],z+dx*w],[x+dz*w,p[1],z-dx*w],
          [x+dx*h*.21,p[1]+h*.51,z+dz*h*.21],[x+dx*h*.69,p[1]+h*.83,z+dz*h*.69],
        ],[0,1,2,1,3,2],[[0,0],[1,0],[.5,.56],[.5,1]]);
        const color=new T.Color().setRGB(.105+r()*.09,.145+r()*.12,.025+r()*.021);
        add('plant',colored(geo,color));
      }
    }
  }

  function leafLitter(p,d,count,seed) {
    const rng=random(seed);
    const palette=['#6c5433','#a27a4a','#937259','#ad9163','#67703a','#545d33'].map(c=>new T.Color(c));
    const points=[],indices=[],uv=[],colors=[];
    for(let i=0;i<count;i++){
      const angle=rng()*Math.PI*2, dx=Math.cos(angle),dz=Math.sin(angle);
      const x=p[0]+(rng()-.5)*d[0],z=p[2]+(rng()-.5)*d[1], len=.025+rng()*.086;
      const y=p[1]+rng()*.009,w=len*(.18+rng()*.17),off=points.length;
      points.push([x-dx*len*.4,y,z-dz*len*.4],[x-dz*w,y+.005,z+dx*w],
        [x+dx*len*.6,y+.009,z+dz*len*.6],[x+dz*w,y+.002,z-dx*w],[x,y+len*.125,z]);
      uv.push([0,0],[0,.5],[1,1],[1,.5],[.5,.5]);
      const c=palette[i%palette.length];
      for(let j=0;j<5;j++) colors.push(c.r,c.g,c.b);
      for(let j=0;j<4;j++) indices.push(off+j,off+4,off+(j+1)%4);
    }
    const geo=surface(points,indices,uv);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    add('mulch-detail',geo);
  }

  function flag(objectId,p,w,h){
    const g=new T.PlaneGeometry(w,h,24,12);
    g.translate(w*.5,-h*.5,0);
    const mesh=new T.Mesh(g,mat('flag'));
    mesh.name=objectId;
    mesh.position.set(...p);
    mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    root.add(mesh);
    flags.push(mesh);
    owned.add(g);
  }

  function door(d){
    const group=new T.Group();
    group.name=d.id;
    group.position.set(...d.pivot);
    group.rotation.y=d.initialYaw;
    const w=d.leafWidth,h=d.leafHeight;
    const pieces=new Map();
    function piece(m,p,s){
      if(d.metal&&['wood','wood-dark'].includes(m))m='iron';
      if(!pieces.has(m)) pieces.set(m,[]);
      pieces.get(m).push(boxGeometry(p,s,tile(m)[0]));
    }
    if(d.gate){
      for(const y of [.21,h-.08])piece('iron',[w/2,y,0],[w,.075,.083]);
      for(const x of [.045,w-.045])piece('iron',[x,h/2,0],[.084,h,.085]);
      const bars=Math.floor(w/.16);
      for(let i=1;i<bars;i++)piece('iron',[w*i/bars,h*.51,0],[.034,h*.85,.038]);
    }else{
      for(const x of [.066,w-.066]) piece('wood-dark',[x,h*.5,0],[.137,h,.068]);
      for(const y of [.08,1.022,1.155,h-.065]) piece('wood-dark',[w*.5,y,0],[w,.129,.072]);
      piece('wood',[w*.5,.570,0],[w-.24,.89,.057]);
      piece('wood-dark',[w*.5,.56,.038],[w-.32,.74,.019]);
      piece('wood',[w*.5,.56,.054],[w-.37,.69,.015]);
      piece('door-glass',[w*.5,1.64,0],[w-.243,.866,.024]);
      piece('wood-dark',[w*.5,1.64,0],[.051,.87,.069]);
      piece('wood-dark',[w*.5,1.70,0],[w-.25,.044,.069]);
      for(const z of [-.065,.065]) piece('brass',[w-.168,1.049,z],[.138,.037,.060]);
    }
    for(const [key,geos] of pieces){
      const geo=mergeGeometries(geos);
      geos.forEach(g=>g.dispose());
      owned.add(geo);
      const mesh=new T.Mesh(geo,mat(key));
      mesh.castShadow=!mat(key).transparent;
      mesh.receiveShadow=true;
      group.add(mesh);
    }
    doors.set(d.id,group);
    root.add(group);
  }

  function light(p,target,color,day,night,distance,angle){
    const l=new T.SpotLight(color,day,distance,angle,.86,1.6);
    l.position.set(...p);
    l.target.position.set(...target);
    l.userData={day,night};
    lights.push(l);
    root.add(l,l.target);
  }

  function contact(p,size){
    const g=new T.PlaneGeometry(...size);
    g.rotateX(-Math.PI/2);g.translate(...p);
    add('contact',g);
  }

  const op={
    box,cyl,beam,plane,hip,gable,stairMesh,tree,plants,leafLitter,flag,door,light,contact,
    prop(id,asset,p,yaw,scale){
      if(!props.has(asset)) props.set(asset,[]);
      props.get(asset).push({id,p,yaw,scale});
    }
  };
  for(const {type,args} of commands) op[type](...args);
  // These batches bake all local transforms into vertices or instance matrices.
  // World updates from a moving parent are still supported. Never freeze hinges.
  function attachStatic(mesh){
    mesh.matrixAutoUpdate=false;
    root.add(mesh);
  }
  for(const [key,geos] of batches){
    const output=mergeGeometries(geos);
    geos.forEach(g=>g.dispose());
    owned.add(output);
    const mesh=new T.Mesh(output,mat(key));
    mesh.name=key;
    mesh.castShadow=!noShadow.has(key)&&!mesh.material.transparent;
    mesh.receiveShadow=true;
    mesh.geometry.computeBoundingSphere();
    attachStatic(mesh);
  }
  if(coarseFoliage.length){
    const geometry=mergeGeometries(coarseFoliage);
    coarseFoliage.forEach(g=>g.dispose());owned.add(geometry);
    const mesh=new T.Mesh(geometry,mat('leaf'));
    mesh.name='leaf.coarse';mesh.visible=false;attachStatic(mesh);
  }
  for(const [key,{id,geos}] of transparent){
    const g=mergeGeometries(geos);
    geos.forEach(geo=>geo.dispose());
    owned.add(g);
    const mesh=new T.Mesh(g,mat(id));
    mesh.name=key;
    mesh.receiveShadow=id==='glass';
    attachStatic(mesh);
  }
  for(const [asset,instances] of props){
    const {meshes,hinge}=assets.get(asset);
    if(hinge)for(const {id,p,yaw,scale} of instances){
      const group=new T.Group(),leaf=hinge.clone();
      group.position.set(...p);group.rotation.y=yaw;group.scale.set(...scale);
      leaf.name=id+'.hinge';group.add(leaf);root.add(group);hinges.set(id,leaf);
    }
    for(const [i,prototype] of meshes.entries()){
      const batch=new T.InstancedMesh(prototype.geometry,prototype.material,instances.length);
      batch.name=asset+'.'+i;
      // Small desktop accessories receive the room's shadow. Their silhouettes add
      // little at the sun map's distance and would redraw every instance.
      batch.castShadow=!prototype.material.transparent&&!smallShadowProps.has(asset);
      batch.receiveShadow=true;
      instances.forEach(({p,yaw,scale},j)=>{
        const transform=new T.Matrix4().compose(vec(p),new T.Quaternion().setFromAxisAngle(YAW_AXIS,yaw),vec(scale));
        batch.setMatrixAt(j,transform);
      });
      batch.userData.instanceIds=instances.map(a=>a.id);
      batch.computeBoundingSphere();
      attachStatic(batch);
    }
  }
  return {root,doors,hinges,flags,lights,dispose(){
    root.removeFromParent();
    root.traverse(o=>{ if(o.isInstancedMesh) o.dispose(); });
    for(const g of owned) g.dispose();
    root.clear();
  }};
}
