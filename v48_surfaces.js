/* Resolve coplanar faces while keeping a surface when either chunk streams out. */
window.V48Surfaces = (() => {
  const epsilon=.0015;
  const grid=6;
  const fallbackByChunk=new Map();

  function overlap(rect,cover) {
    const lo=Math.max(rect[0],cover[0]), hi=Math.min(rect[1],cover[1]);
    const bottom=Math.max(rect[2],cover[2]), top=Math.min(rect[3],cover[3]);
    return hi-lo>=epsilon&&top-bottom>=epsilon?[lo,hi,bottom,top]:null;
  }

  function subtract(rect,[lo,hi,bottom,top]) {
    return [
      [rect[0],lo,rect[2],rect[3]], [hi,rect[1],rect[2],rect[3]],
      [lo,hi,rect[2],bottom], [lo,hi,top,rect[3]]
    ].filter(r=>r[1]-r[0]>=epsilon&&r[3]-r[2]>=epsilon);
  }

  function forCells(axis,sign,plane,rect,visit) {
    for (let u=Math.floor(rect[0]/grid);u<=Math.floor(rect[1]/grid);u++) {
      for (let v=Math.floor(rect[2]/grid);v<=Math.floor(rect[3]/grid);v++) {
        visit(axis+':'+sign+':'+plane+':'+u+':'+v);
      }
    }
  }

  function inspect(mesh,owner) {
    const g=mesh.geometry;
    const {position:p,normal:n,uv}=g.attributes;
    if (!g.index || !p || !n || !uv || g.index.count%6 || g.groups.length>1&&Array.isArray(mesh.material)) return null;
    const translation=mesh.getWorldPosition(new THREE.Vector3()).toArray();
    const m=mesh.matrixWorld.elements;
    for (const i of [0,1,2,4,5,6,8,9,10]) {
      const expected=i===0||i===5||i===10?1:0;
      if(Math.abs(m[i]-expected)>1e-6) return null;
    }
    const component=(a,i,axis)=>axis===0?a.getX(i):axis===1?a.getY(i):a.getZ(i);
    const indices=g.index.array, faces=[];
    for(let i=0;i<indices.length;i+=6) {
      const ids=[...new Set(indices.subarray(i,i+6))];
      if(ids.length!==4) continue;
      const j=ids[0];
      const normal=[n.getX(j),n.getY(j),n.getZ(j)];
      const axis=normal.findIndex(value=>Math.abs(value)>.999);
      if(axis===-1 || !ids.every(k=>Math.abs(component(n,k,axis)-normal[axis])<1e-5)) continue;
      const u=(axis+1)%3,v=(axis+2)%3,level=component(p,j,axis);
      if(!ids.every(k=>Math.abs(component(p,k,axis)-level)<1e-5)) continue;
      const colors=g.attributes.color;
      const corners=ids.map(k=>[component(p,k,u)+translation[u],component(p,k,v)+translation[v],uv.getX(k),uv.getY(k),
        ...(colors?[colors.getX(k),colors.getY(k),colors.getZ(k)]:[])]);
      const us=corners.map(c=>c[0]), vs=corners.map(c=>c[1]);
      const rect=[Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)];
      if(rect[1]-rect[0]<epsilon||rect[3]-rect[2]<epsilon) continue;
      const ordered=[[0,2],[1,2],[0,3],[1,3]].map(([a,b])=>corners.find(c=>
        Math.abs(c[0]-rect[a])<1e-5 && Math.abs(c[1]-rect[b])<1e-5));
      if(ordered.some(c=>!c)) continue;
      faces.push({owner,axis,sign:Math.sign(normal[axis]),level:level+translation[axis],
        u,v,rect,corners:ordered,start:i,size:(rect[1]-rect[0])*(rect[3]-rect[2])});
    }
    return {faces,translation};
  }

  function makeGeometry(original, faces, translation, fallback) {
    const {position,normal,uv,color}=original.attributes;
    const vertices=[], normals=[], texcoords=[], colors=[], indices=[];
    const copy=i=>{
      vertices.push(position.getX(i),position.getY(i),position.getZ(i));
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      texcoords.push(uv.getX(i),uv.getY(i));
      if(color) colors.push(color.getX(i),color.getY(i),color.getZ(i));
    };
    if(!fallback) for(let i=0;i<position.count;i++) copy(i);
    const map=new Map(faces.map(f=>[f.start,f]));
    for(let i=0;i<original.index.count;i+=6) {
      const face=map.get(i);
      if(!face) {
        if(!fallback) indices.push(...original.index.array.subarray(i,i+6));
        continue;
      }
      const {axis,u,v,level,sign,rect,corners}=face;
      for (const r of face.parts) {
        const base=vertices.length/3;
        for (const [a,b] of [[0,2],[1,2],[0,3],[1,3]]) {
          const point=[0,0,0], n=[0,0,0];
          point[axis]=level;
          point[u]=r[a];
          point[v]=r[b];
          n[axis]=sign;
          vertices.push(...point.map((x,k)=>x-translation[k]));
          normals.push(...n);
          const su=(r[a]-rect[0])/(rect[1]-rect[0]), sv=(r[b]-rect[2])/(rect[3]-rect[2]);
          const interpolate=k=>THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(corners[0][k],corners[1][k],su),
            THREE.MathUtils.lerp(corners[2][k],corners[3][k],su),sv);
          texcoords.push(interpolate(2),interpolate(3));
          if(color) colors.push(interpolate(4),interpolate(5),interpolate(6));
        }
        if(sign>0) indices.push(base,base+1,base+2,base+1,base+3,base+2);
        else indices.push(base,base+2,base+1,base+1,base+2,base+3);
      }
    }
    const g=new THREE.BufferGeometry();
    for (const [key,data,size] of [['position',vertices,3],['normal',normals,3],['uv',texcoords,2]]) {
      g.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
    }
    if(color) g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }

  function syncChunk(chunkId) {
    for(const patch of fallbackByChunk.get(chunkId)||[]) {
      patch.mesh.visible=patch.blockers.every(id=>!WorldChunkStreamer.chunks[id].loaded);
    }
  }

  function removeCoplanar(stream) {
    const meshes=[], all=[], cells=new Map();
    const oldChunks=Object.values(stream.chunks).filter(c=>c.group && !c.v40Building);
    const base=scene.getObjectByName('World/BaseShell_AntiVoid');
    if(base) oldChunks.push({id:null,group:base});
    const rewards=new Set([...Object.values(V32Overhaul.evidenceMeshes),...Object.values(V32Overhaul.secretMeshes)]);
    const visited=new Set();
    for(const c of oldChunks) c.group.traverse(o=>{
      if(visited.has(o)||rewards.has(o)||!o.isMesh||Array.isArray(o.material)||o.material.transparent ||
          !(o.geometry.type==='BoxGeometry'||/^(V34Batch_|Batched_|World\/)/.test(o.name)) ||
          Object.keys(o.geometry.attributes).some(k=>!['position','normal','uv','color'].includes(k))) return;
      visited.add(o);
      const part=inspect(o,c.id);
      if(part?.faces.length) {
        meshes.push({mesh:o,...part});
        all.push(...part.faces);
      }
    });
    all.sort((a,b)=>a.size-b.size);
    let clipped=0;
    for(const face of all) {
      const {axis,sign,level,rect}=face,q=Math.round(level/epsilon);
      const candidates=new Set();
      for(let k=q-1;k<=q+1;k++) forCells(axis,sign,k,rect,key=>{
        for(const peer of cells.get(key)||[]) if(Math.abs(level-peer.level)<=epsilon) candidates.add(peer);
      });
      let pieces=[{rect,blockers:[]}], changed=false;
      for(const peer of candidates) {
        pieces=pieces.flatMap(piece=>{
          if(piece.blockers.includes(peer.owner)) return [piece];
          const shared=overlap(piece.rect,peer.rect);
          if(!shared) return [piece];
          changed=true;
          const rest=subtract(piece.rect,shared).map(rect=>({...piece,rect}));
          if(peer.owner!==null&&peer.owner!==face.owner) rest.push({rect:shared,blockers:[...piece.blockers,peer.owner]});
          return rest;
        });
        if (!pieces.length) break;
      }
      if(changed) {
        face.parts=pieces.filter(p=>!p.blockers.length).map(p=>p.rect);
        face.fallback=pieces.filter(p=>p.blockers.length);
        clipped++;
      }
      // An earlier face continues to cover this rectangle whenever its chunk is loaded.
      forCells(axis,sign,q,rect,key=>{
        if(!cells.has(key)) cells.set(key,[]);
        cells.get(key).push(face);
      });
    }
    for(const {mesh,faces,translation} of meshes) {
      const clippedFaces=faces.filter(f=>f.parts);
      if(!clippedFaces.length) continue;
      const geometry=mesh.geometry;
      const wasBox=geometry.type==='BoxGeometry';
      if(wasBox) mesh.userData.staticBoxSurface=true;
      const fallback=new Map();
      for(const face of clippedFaces) for(const piece of face.fallback) {
        const key=piece.blockers.sort().join('|');
        if(!fallback.has(key)) fallback.set(key,new Map());
        const byFace=fallback.get(key);
        if(!byFace.has(face.start)) byFace.set(face.start,{...face,parts:[]});
        byFace.get(face.start).parts.push(piece.rect);
      }
      for(const [key,byFace] of fallback) {
        const alternate=new THREE.Mesh(makeGeometry(geometry,[...byFace.values()],translation,true),mesh.material);
        alternate.name=mesh.name+'_Seam';
        alternate.position.copy(mesh.position);
        alternate.receiveShadow=mesh.receiveShadow;
        alternate.castShadow=mesh.castShadow;
        const blockers=key.split('|');
        alternate.userData.seamBlockers=blockers;
        if(wasBox) alternate.userData.staticBoxSurface=true;
        const patch={mesh:alternate,blockers};
        for(const id of blockers) {
          if(!fallbackByChunk.has(id)) fallbackByChunk.set(id,[]);
          fallbackByChunk.get(id).push(patch);
        }
        mesh.parent.add(alternate);
      }
      mesh.geometry=makeGeometry(geometry,clippedFaces,translation,false);
    }
    for(const id of fallbackByChunk.keys()) syncChunk(id);
    return clipped;
  }
  return {removeCoplanar,syncChunk};
})();
