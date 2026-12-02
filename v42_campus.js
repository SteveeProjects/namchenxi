/* Geometry-derived collision, support surfaces and navigation for the preserved campus. */
window.V42Campus = (() => {
  const cutFenceTags = new Set(['Col_Fence_SouthL', 'Col_Fence_SouthR', 'Col_Fence_East',
    'Col_Fence_West','Col_Fence_NorthW','Col_Fence_NorthE','Col_GatePillar_L','Col_GatePillar_R',
    'Col_RearGarden_Fence_West', 'Col_RearGarden_Fence_East', 'Col_RearGarden_Fence_North']);
  const packedSolids = [];
  const radius = 0.35;
  const candidateBoxes = [];
  const transientEdges = new Map();
  const changingEdges = new Map();
  const liveResults = new Map();
  const navCells = new Map();
  const navCellWidth = 6;
  const navCellKey = (x,z) => x + ',' + z;
  const edgeKey = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  let lastSimulationTime = 0;

  function relocateBackdrop(positions) {
    // The V20 street facade was scenery outside the original wall at z=-22.
    // The larger campus expanded across it. Move the complete row past the new wall.
    for (let i = 53456; i < 54536; i++) positions[i * 3 + 2] -= 128;
  }

  function cutPackedTriangle(firstIndex) {
    const retiredStreet = firstIndex >= 52152 && firstIndex < 52680;
    const oldEntrance = firstIndex >= 168 * 24 && firstIndex < 186 * 24;
    const steppedRoof = firstIndex >= 152 * 24 && firstIndex < 156 * 24;
    // Props and turf of the old mini-field and ornamental pond were packed as separate blocks.
    const duplicateRecreation = (firstIndex >= 49656 && firstIndex < 50784) ||
      (firstIndex >= 50856 && firstIndex < 52152) || (firstIndex >= 55424 && firstIndex < 55976);
    return retiredStreet || oldEntrance || steppedRoof || duplicateRecreation ||
      (firstIndex >= 46816 && firstIndex < 46888);
  }

  function readPackedSolids(positions, indices, keptFaces) {
    for (let start = 0; start + 24 <= positions.length / 3; start += 4) {
      const triangle = start * 1.5;
      // The original exporter packs box faces in six groups of four vertices.
      // Other primitives and faces removed at passages are left to authored collision.
      let fullBox = true;
      for (let face = 0; face < 6 && fullBox; face++) {
        const offset = triangle + face * 6;
        const first = start + face * 4;
        fullBox = keptFaces[offset / 3] && keptFaces[offset / 3 + 1] &&
          indices[offset] === first && indices[offset + 1] === first + 1 &&
          indices[offset + 2] === first + 2 && indices[offset + 3] === first &&
          indices[offset + 4] === first + 2 && indices[offset + 5] === first + 3;
      }
      if (!fullBox) continue;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = start * 3; i < (start + 24) * 3; i++) {
        const k = i % 3;
        min[k] = Math.min(min[k], positions[i]);
        max[k] = Math.max(max[k], positions[i]);
      }
      const [w, h, d] = max.map((v, k) => v - min[k]);
      if (h < .42 || Math.min(w, d) < .075 || (h < 1.2 && Math.min(w, d) < .34)) continue;
      const mid = min.map((v, k) => (v + max[k]) / 2);
      if (Math.abs(mid[2]) > 125) continue;
      // A true solid has six distinct planes and every corner of every face at the box bounds.
      const planes = new Set();
      for (let face = 0; face < 6; face++) {
        for (let axis = 0; axis < 3; axis++) {
          const values = [0, 1, 2, 3].map(i => positions[(start + face * 4 + i) * 3 + axis]);
          if (values.every(v => Math.abs(v - values[0]) < .001)) {
            const fillsFace = [0, 1, 2].filter(k => k !== axis).every(k => {
              const corners = [0, 1, 2, 3].map(i => positions[(start + face * 4 + i) * 3 + k]);
              return Math.abs(Math.min(...corners) - min[k]) < .001 &&
                Math.abs(Math.max(...corners) - max[k]) < .001 &&
                corners.every(v => Math.abs(v - min[k]) < .001 || Math.abs(v - max[k]) < .001);
            });
            if (!fillsFace) continue;
            if (Math.abs(values[0] - min[axis]) < .001) planes.add(axis * 2);
            if (Math.abs(values[0] - max[axis]) < .001) planes.add(axis * 2 + 1);
          }
        }
      }
      if (planes.size !== 6) continue;
      // Do not reintroduce legacy fence into a deliberately open connector.
      if ((Math.abs(mid[2] - 42) < .8 && w > 4) ||
          ((Math.abs(mid[0] + 24.8) < .8 || Math.abs(mid[0] - 25.3) < .8) && d > 4) ||
          DOORS_CONFIG.some(door => Math.abs(door.x - mid[0]) < .65 &&
            Math.abs(door.z - mid[2]) < .65 && Math.abs(door.y - mid[1]) < .8)) continue;
      packedSolids.push({
        group: 'Col_Wall_V42_Packed_' + start,
        minX: min[0], minY: min[1], minZ: min[2],
        maxX: max[0], maxY: max[1], maxZ: max[2]
      });
      start += 20;
    }
  }

  function bindArchitecture() {
    const tabletopHeights = new Map([
      ['Col_2F_Council_Table',4.4],['Col_Annex2F_LabTable',4.4],['Col_3F_Classified_Table',8]
    ]);
    for (const box of COLLISION_BOXES) {
      if(tabletopHeights.has(box.group)) box.maxY=tabletopHeights.get(box.group);
    }
    for (let i=COLLISION_BOXES.length-1; i>=0; i--) {
      const tag = COLLISION_BOXES[i].group;
      if (cutFenceTags.has(tag) || /^Col_(Soccer|Lake_)/.test(tag)) COLLISION_BOXES.splice(i,1);
    }
    const covered = (b, c) => b.minX >= c.minX - .07 && b.maxX <= c.maxX + .07 &&
      b.minZ >= c.minZ - .07 && b.maxZ <= c.maxZ + .07 &&
      b.minY >= c.minY - .13 && b.maxY <= c.maxY + .13;
    let added = 0;
    for (const b of packedSolids) {
      if (!COLLISION_BOXES.some(c => covered(b, c))) {
        COLLISION_BOXES.push(b);
        added++;
      }
    }
    return added;
  }

  function snapMesh(mesh, point, surfaces, reservations, skip, evidenceId) {
    const bounds = new THREE.Box3();
    mesh.updateWorldMatrix(true, true);
    mesh.traverse(o => {
      if (!o.isMesh || o === skip) return;
      o.geometry.computeBoundingBox();
      bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    if (bounds.isEmpty()) return null;
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0,-1,0), 0, 2.2);
    const surfaceMeshes=surfaces
      .filter(({bounds:b})=>b.max.x>=bounds.min.x-2.26 && b.min.x<=bounds.max.x+2.26 &&
        b.max.z>=bounds.min.z-2.26 && b.min.z<=bounds.max.z+2.26 &&
        b.max.y>=bounds.min.y-2.2 && b.min.y<=bounds.max.y+.32)
      .map(({mesh:surface})=>surface);
    const floorY=getFloorElevation(point.x,point.y,point.z);
    const offsets = [-1,1].flatMap(sx=>[-1,1].map(sz=>[
      (sx<0?bounds.min.x+.005:bounds.max.x-.005)-point.x,
      (sz<0?bounds.min.z+.005:bounds.max.z-.005)-point.z
    ]));
    const neighbors = [[0,0]];
    for (const d of [.14,.28,.43,.62,.86,1.15,1.45,1.8,2.25]) {
      for (let i=0;i<8;i++) neighbors.push([Math.cos(i*Math.PI/4)*d,Math.sin(i*Math.PI/4)*d]);
    }
    const solid = box => {
      const nearby = CollisionGridV32.queryAABB(box.minX,box.maxX,box.minZ,box.maxZ,[]);
      return [...nearby,...reservations].some(b =>
        b.maxY>box.minY+(b.group?.startsWith('Col_Floor') ? .027 : .013) && b.minY<box.maxY-.01 &&
        b.maxX>box.minX && b.minX<box.maxX &&
        b.maxZ>box.minZ && b.minZ<box.maxZ);
    };
    let best=null;
    for (const [dx,dz] of neighbors) {
      const distance=Math.hypot(dx,dz);
      if(best&&distance>=best.cost) break;
      const x=point.x+dx,z=point.z+dz;
      const {west,east,south,north}=V41Campus.bounds;
      if(x<=west+.5||x>=east-.5||z<=south+.5||z>=north-.5||
          V41Campus.inLakeBasin(x,floorY,z)||Math.abs(getFloorElevation(x,floorY,z)-floorY)>.28) continue;
      ray.ray.origin.set(point.x+dx,bounds.min.y+.31,point.z+dz);
      const hits=ray.intersectObjects(surfaceMeshes,false).filter(h=>h.face?.normal.y>.78);
      for(const hit of hits) {
        const height=hit.point.y;
        if (height<floorY-.13 || height>floorY+1.41 || Math.abs(height-point.y)>1.6) continue;
        const box={minX:bounds.min.x+dx,maxX:bounds.max.x+dx,
          minZ:bounds.min.z+dz,maxZ:bounds.max.z+dz,minY:height+.006,
          maxY:height+.006+bounds.max.y-bounds.min.y};
        if(solid(box)) continue;
        const supported=[[0,0],...offsets].every(([ox,oz])=>{
          ray.ray.origin.set(point.x+dx+ox,height+.12,point.z+dz+oz);
          const top=ray.intersectObjects(surfaceMeshes,false).find(h=>h.face?.normal.y>.78);
          return top&&Math.abs(top.point.y-height)<.018;
        });
        if(!supported) continue;
        const cost=distance+Math.abs(height-bounds.min.y)*1.45;
        if(!best||cost<best.cost) best={hit,dx,dz,box,cost};
      }
    }
    if(!best) return null;
    const {hit,dx,dz,box}=best;
    mesh.position.x+=dx;
    mesh.position.z+=dz;
    mesh.position.y+=box.minY-bounds.min.y;
    point.x+=dx;
    point.z+=dz;
    point.y = mesh.position.y;
    reservations.push(box);
    mesh.userData.supportChunk = V43Campus.supportChunk(hit.object);
    mesh.userData.supportY = hit.point.y;
    mesh.userData.placed = true;
    if(evidenceId) V43Campus.trackEvidence(evidenceId,point,hit.object);
    return hit.point.y;
  }

  function snapLegacyItems() {
    const surfaces = [];
    scene.updateMatrixWorld(true);
    const addSurface = mesh => {
      if(!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      surfaces.push({mesh,bounds:mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)});
    };
    scene.traverse(o => {
      if (o.isMesh && /^(World\/|V34Batch_|Batched_|V37Batch_|CampusPaving)/.test(o.name)) addSurface(o);
    });
    const v32Items = new Set([...Object.values(V32Overhaul.evidenceMeshes),...Object.values(V32Overhaul.secretMeshes)]);
    for (const group of Object.values(V32Overhaul.chunkGroups)) {
      group.traverse(o => {
        if (o.isMesh && (o.geometry.type==='BoxGeometry'||o.userData.staticBoxSurface) && !v32Items.has(o)) addSurface(o);
      });
    }
    const results = {};
    const reservations = [];
    const attachToSupport = mesh => {
      const owner=mesh.userData.supportChunk;
      if(owner) WorldChunkStreamer.chunks[owner]?.group.attach(mesh);
    };
    for (const item of EVIDENCE_DB) {
      const {group, beacon} = evidenceMeshes[item.id];
      results[item.id] = snapMesh(group, item.pos, surfaces, reservations, beacon, item.id);
    }
    for (const item of WORLD_PICKUP_ITEMS_DB) {
      const mesh = TrapAndItemSystem.pickupMeshes[item.id];
      results[item.id] = snapMesh(mesh, item.pos, surfaces, reservations, mesh._haloRing);
      mesh.userData.placed = results[item.id] !== null;
      if (mesh._haloRing && mesh.userData.placed) {
        mesh._haloRing.position.y = results[item.id] + .009 - mesh.position.y;
      }
    }
    for (const item of V32_EVIDENCE_ITEMS) {
      const mesh = V32Overhaul.evidenceMeshes[item.id];
      if (mesh) {
        results[item.id] = snapMesh(mesh, item, surfaces, reservations);
        mesh.userData.placed=results[item.id]!==null;
        if (mesh.userData.placed) attachToSupport(mesh);
      }
      const interaction = V32Overhaul.interactables.find(p=>p.id==='ev_'+item.id);
      if (interaction) { interaction.x=item.x; interaction.z=item.z; }
    }
    for (const interaction of V32Overhaul.interactables) {
      if (interaction.type!=='secret') continue;
      const item=interaction.data, mesh=V32Overhaul.secretMeshes[item.id];
      if (mesh) {
        results[item.id]=snapMesh(mesh,item,surfaces,reservations);
        mesh.userData.placed=results[item.id]!==null;
        if (mesh.userData.placed) attachToSupport(mesh);
      }
      interaction.x=item.x;
      interaction.z=item.z;
    }
    const clueResults = {};
    for (const [upgrade, clues, prefix] of [
      [V33Upgrade, V33_CLUES, 'v33_'], [V34Upgrade, V34_CLUES, 'v34_cl_']
    ]) {
      for (const clue of clues) {
        const mesh = upgrade.clueMeshes[clue.id];
        const interaction = upgrade.interactables.find(item => item.id === prefix + clue.id);
        if (!mesh || !interaction) continue;
        const halo = mesh._haloRing;
        const height = snapMesh(mesh, clue, surfaces, reservations, halo);
        clueResults[clue.id] = height;
        mesh.userData.placed = height !== null;
        if (height === null) continue;
        if (halo) halo.position.y = height + .009 - mesh.position.y;
        attachToSupport(mesh);
        Object.assign(interaction, {x:clue.x, z:clue.z});
        interaction.canReach = () => hasInteractionLineOfSight(clue.x,clue.y+.06,clue.z,'EXPLORATION_POI',null);
      }
    }
    return {items:results, clues:clueResults};
  }

  function staticWalkable(a, b = a) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const count = Math.max(1, Math.ceil(d / .24));
    CollisionGridV32.queryAABB(Math.min(a.x, b.x) - radius, Math.max(a.x, b.x) + radius,
      Math.min(a.z, b.z) - radius, Math.max(a.z, b.z) + radius, candidateBoxes);
    let y = a.y;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const elevation = getFloorElevation(x, y, z);
      if (V41Campus.limitCoordinate(x, radius) !== x || V41Campus.limitCoordinate(z, radius, 'z') !== z ||
          V41Campus.inLakeBasin(x,elevation,z) ||
          Math.abs(elevation - y) > (i === 0 ? .15 : .33)) return false;
      y = elevation;
      for (const box of candidateBoxes) {
        if (!box.dynamicDoor && checkCircleBoxCollision3D(x, y, z, radius, 1.72, box)) return false;
      }
    }
    return Math.abs(y - b.y) < .16;
  }

  function regenerateNavigation() {
    const nodes = NAV_GRAPH_NODES;
    for (const n of nodes) {
      const elevation = getFloorElevation(n.x, n.y, n.z);
      if (Math.abs(elevation - n.y) < .7) n.y = elevation;
      n.v40Blocked = !staticWalkable(n);
    }
    for (const n of nodes) {
      n.neighbors = [...new Set(n.neighbors)].filter(id => {
        const next = nodes[id];
        return next && !n.v40Blocked && !next.v40Blocked && staticWalkable(n, next);
      });
    }

    // Stable authored IDs remain valid for scripted patrols and old saves.
    // A finer lattice covers intersections and the four room interiors.
    function add(x, y, z) {
      const point = {x, y, z};
      if (!staticWalkable(point)) return;
      if (nodes.some(n => !n.v40Blocked && Math.abs(n.y - y) < .25 && Math.hypot(n.x - x, n.z - z) < .65)) return;
      nodes.push({id: nodes.length, ...point, neighbors: []});
    }
    for (let x = -34; x <= 26; x += 1.8) {
      for (let z = -23; z <= 18; z += 1.8) {
        add(x, 0, z);
        if (z >= -6 && Math.abs(x) < 20.8) for (const y of [3.6, 7.2]) add(x, y, z);
      }
    }
    for (const b of V40World.buildings) {
      for (let x = -8; x <= 8; x += 1.5) for (let z = -9; z <= 9; z += 1.5) add(b.x + x, 0, b.z + z);
      for (const [x, z] of b.walkway) add(x, 0, z);
    }
    for (let x = -88; x <= 88; x += 4) for (let z = -78; z <= 98; z += 4) add(x, 0, z);
    for (let x = -88; x <= 88; x += 4) for (let z = -98; z < -78; z += 4) add(x, 0, z);
    for (const p of V43Campus.routeNodes) add(p.x,p.y,p.z);
    for (const n of nodes) {
      if (n.v40Blocked) continue;
      const margin = radius + .20;
      const near = CollisionGridV32.queryAABB(n.x-margin,n.x+margin,n.z-margin,n.z+margin,[]);
      n.tightApproach = near.some(box => !box.dynamicDoor &&
        checkCircleBoxCollision3D(n.x,n.y,n.z,margin,1.72,box));
      const cx = Math.floor(n.x / navCellWidth), cz = Math.floor(n.z / navCellWidth);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        for (const m of navCells.get(navCellKey(cx + dx, cz + dz)) || []) {
          const distance = Math.hypot(n.x - m.x, n.z - m.z);
          if (distance > 5.95 || Math.abs(n.y - m.y) > .3 || n.neighbors.includes(m.id)) continue;
          if (!staticWalkable(m, n) || !staticWalkable(n, m)) continue;
          n.neighbors.push(m.id);
          m.neighbors.push(n.id);
        }
      }
      const k = navCellKey(cx, cz);
      if (!navCells.has(k)) navCells.set(k, []);
      navCells.get(k).push(n);
    }
    _bfsPathCache.clear();
  }

  function directWalk(a, b, maxDistance = 9) {
    const distance = Math.hypot(b.x - a.x, b.z - a.z);
    if (distance > maxDistance) return false;
    const count = Math.max(1, Math.ceil(distance / .27));
    let y = a.y;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      if (V41Campus.inLakeBasin(x,y,z)) return false;
      const next = resolveCharacterCollision(x, z, radius, false, y);
      if (Math.hypot(next.x - x, next.z - z) > .005 ||
          Math.abs(next.y - y) > (i === 0 ? .16 : .38)) return false;
      y = next.y;
    }
    return Math.abs(y - b.y) < .17;
  }

  function stepToward(a, b) {
    if (directWalk(a, b)) return b;
    const closest = p => {
      const nearby=[];
      for(let x=Math.floor((p.x-10)/navCellWidth);x<=Math.floor((p.x+10)/navCellWidth);x++){
        for(let z=Math.floor((p.z-10)/navCellWidth);z<=Math.floor((p.z+10)/navCellWidth);z++){
          for(const n of navCells.get(navCellKey(x,z))||[]) nearby.push(n);
        }
      }
      return nearby.filter(n => n.neighbors.length &&
      Math.abs(n.y - p.y) < 1.3 && Math.abs(n.x - p.x) < 10 && Math.abs(n.z - p.z) < 10)
      .map(n => ({n, d: Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 2}))
      .sort((l, r) => l.d - r.d).slice(0, 22).map(v => v.n);
    };
    function connect(candidates, reachable) {
      const links=[];
      for(const node of candidates) {
        if (reachable(node)) links.push(node);
        if (links.length===4) break;
      }
      return links;
    }
    const starts = connect(closest(a), n=>directWalk(a,n)).map(node=>({node,cost:navDistance(a,node)}));
    const nearestGoals = closest(b);
    const goals = connect(nearestGoals,n=>directWalk(n,b)).map(node=>({node,cost:navDistance(node,b)}));
    // A noise can originate in an obstacle. Approach the nearest reachable node in that case.
    if (!goals.length) {
      for(const node of nearestGoals.slice(0,4))goals.push({node,cost:navDistance(node,b)*3});
    }
    const path=findNavRoute(starts,goals);
    for(let i=Math.min(path.length-1,3);i>0;i--) {
      const next=NAV_GRAPH_NODES[path[i]];
      if (Math.hypot(next.x-a.x,next.z-a.z)<=.10) continue;
      // Skip close waypoints on one clear corridor. Keep explicit steps across floors.
      if (i>1 && Math.abs(next.y-a.y)>.23) continue;
      if (!directWalk(a,next,6.5)) continue;
      return {...next,edge:[path[i-1],next.id]};
    }
    // A few centimetres off a graph node can point through a door jamb.
    // Reach the exact entry node before evaluating the next edge.
    const entry=NAV_GRAPH_NODES[path[0]];
    if(entry&&Math.hypot(entry.x-a.x,entry.z-a.z)>.009){
      return {...entry,precise:true};
    }
    return {...a, waiting:true};
  }

  function tick(dt) { lastSimulationTime += dt; }

  function patrolNear(actor, player, dt) {
    if (player.isHiding) return null;
    const sectorSize = 28;
    const sx = Math.floor(player.x/sectorSize), sz = Math.floor(player.z/sectorSize);
    const sector = sx + ':' + sz;
    const old = actor._sectorPatrol;
    if (old && old.retry > 0) old.retry -= dt;
    const arrived = old?.node && Math.hypot(old.node.x-actor.x, old.node.z-actor.z)<1 &&
      Math.abs(old.node.y-actor.y)<.6;
    if (old?.retry>0 && old.sector===sector && !arrived) return old.node;
    const centerX=(sx+.5)*sectorSize, centerZ=(sz+.5)*sectorSize;
    const candidates = [];
    for (const node of NAV_GRAPH_NODES) {
      if (node.v40Blocked || !node.neighbors.length || node===old?.node) continue;
      const radius=V46Campus.distance(node.x-centerX,node.z-centerZ);
      if (radius<10 || radius>24 || V39Systems.inSanctuary(node)) continue;
      const travel=navDistance(actor,node);
      if (travel<4) continue;
      const cost=Math.abs(radius-15)+Math.min(travel,90)*.18+Math.abs(node.y-player.y)*1.3;
      candidates.push({node,cost});
    }
    candidates.sort((a,b)=>a.cost-b.cost);
    const selected = candidates.slice(0,24).find(({node}, index)=>{
      if (Math.hypot(node.x-player.x,node.z-player.z)<12) return false;
      const visible=hasLineOfSight(node.x,node.z,player.x,player.z,node.y+1.4,player.y+1.2);
      if (visible && index<14) return false;
      return !stepToward(actor,node).waiting;
    });
    actor._sectorPatrol={sector,node:selected?.node ?? null,retry:selected ? 7 : 4};
    return actor._sectorPatrol.node;
  }

  function forgetBlockedStep(step) {
    if (!step?.edge) return;
    transientEdges.set(edgeKey(...step.edge), lastSimulationTime + 3.5);
    _bfsPathCache.clear();
  }

  function edgeAllowed(a, b) {
    const key = edgeKey(a, b);
    const expires = transientEdges.get(key);
    if (expires > lastSimulationTime) return false;
    if (expires !== undefined) transientEdges.delete(key);
    if (!V39Systems.edgeAllowed(a, b)) return false;
    const from = NAV_GRAPH_NODES[a], to = NAV_GRAPH_NODES[b];
    let changes = changingEdges.get(key);
    if (changes === undefined) {
      const regions = [
        ...DOORS_CONFIG.map(d => [d.x, d.z, d.width / 2 + radius, d.width / 2 + radius]),
        ...HIDING_LOCKERS.map(l => [l.x, l.z, 1, 1]),
        ...V40World.buildings.map(r => [r.x, r.z - 7, 1.7, .6]),
        [-110, -84, 1.8, .7], [-10, 80, .65, 2.4], [15, 80, .65, 2.4]
      ];
      changes = regions.some(([x, z, w, d]) =>
        Math.min(from.x, to.x) < x + w && Math.max(from.x, to.x) > x - w &&
        Math.min(from.z, to.z) < z + d && Math.max(from.z, to.z) > z - d);
      changingEdges.set(key, changes);
    }
    if (!changes) return true;
    const direction = a + ':' + b;
    const cached = liveResults.get(direction);
    if (cached && cached.until >= lastSimulationTime) return cached.clear;
    const clear = directWalk(from, to, Infinity);
    liveResults.set(direction, {clear, until:lastSimulationTime + .22});
    return clear;
  }

  function invalidateDoorPaths() {
    liveResults.clear();
    _bfsPathCache.clear();
  }

  function init() {
    const generated = bindArchitecture();
    CollisionGridV32.rebuildFrom(COLLISION_BOXES);
    _cachedStructuralBarriers = null;
    scene.updateMatrixWorld(true);
    const clipped = V48Surfaces.removeCoplanar(WorldChunkStreamer);
    V43Campus.preparePaths();
    V43Campus.init();
    CollisionGridV32.rebuildFrom(COLLISION_BOXES);
    const {items,clues} = snapLegacyItems();
    V41Campus.bindPickupsToChunks();
    regenerateNavigation();
    return {generated,clipped,items,clues};
  }

  return {cutPackedTriangle, relocateBackdrop, readPackedSolids, init, directWalk, staticWalkable,
    stepToward, tick, patrolNear, forgetBlockedStep, edgeAllowed, invalidateDoorPaths};
})();
