/* Campus geometry, collision and checkpoint compatibility for the V41 layout. */
window.V41Campus = (() => {
  const bounds = { west: -104, east: 104, south: -104, north: 108 };
  const fenceThickness = .62;
  const spawn = { x: 0, y: 0, z: -12.6 };
  const wings = {
    west: { minX: -89.6, maxX: -62, minZ: -45.6, maxZ: -14.2,
      hole: [-66.8, -62.2, -24.4, -15.8], x: -64.5, width: 3.2, start: -22.4, end: -17.6, outerWall: -62 },
    east: { minX: 46.2, maxX: 69.8, minZ: 20.2, maxZ: 47.8,
      hole: [65.8, 69.8, 20.4, 28.4], x: 67.8, width: 2.8, start: 22, end: 26.8, outerWall: 69.8 }
  };
  const previousBuildingOrigins = { library: [-108, -63], lab: [108, -63], gym: [-108, 37], admin: [108, 37] };
  const v45MovedRooms = { library: [-22,-50], lab: [-42,-44], gym: [-40.6,75.5], admin: [11,-46] };
  const v46MovedRooms = { library: [-56,-6], lab: [-42,-44], gym: [-40.6,75.5], admin: [74,-28] };
  const v47MovedRooms = { library: [-28,-38], lab: [-42,-46], gym: [-36,75.5], admin: [11,-46] };
  const pickupPositions = {
    v34_pk_can_canteen: [30, 0.778, -54],
    v34_pk_can_stadium: [-58, 0.458, 71],
    v34_pk_bat_chemlab: [-83.5, 0.848, 22],
    v34_pk_bat_vending: [48, 0.008, -51.24],
    v34_pk_bat_east2f: [58, 4.378, 34],
    v34_pk_tool_bikelot: [-44, 0.778, -62],
    v34_pk_tool_pump: [77, 0.778, 78],
    v34_pk_card_parking: [72, 0.778, -53.2],
    v34_pk_usb_westdepot: [-82, 0.778, 48],
    v34_pk_usb_lakebridge: [40, 0.078, 86],
    v34_pk_tape2_west2f: [-76, 4.378, -29.77]
  };

  function placePickup(pickup) {
    if(pickup.id==='v34_pk_card_southgate') {
      const {x,z}=V48Campus.guard;
      Object.assign(pickup.pos,{x,y:.778,z});
      return;
    }
    const position = pickupPositions[pickup.id];
    if (!position) return;
    [pickup.pos.x, pickup.pos.y, pickup.pos.z] = position;
  }

  function addStairLanding(world, batch, materials, name) {
    const { hole: [left, right, near, far], end, outerWall } = wings[name];
    const center = (left + right) / 2;
    const width = right - left;
    const slab = (z0, z1) => {
      batch.addBox('terrazzo', materials.mats.terrazzo, width, 0.16, z1 - z0, center, 3.52, (z0 + z1) / 2);
      world.regCol(center, 3.52, (z0 + z1) / 2, width, 0.16, z1 - z0, 'Col_Floor_V41_Landing');
    };
    // The original upper floors removed the entire shaft, including both landings.
    slab(end, far + 0.02);
    const rail = (x, z, w, d) => {
      batch.addBox('metal', materials.mats.metal, w, 1.05, d, x, 4.125, z);
      world.regCol(x, 4.125, z, w, 1.05, d, 'Col_V34_Wall_StairRail');
    };
    rail(left, (near + end) / 2, 0.12, end - near);
    if (outerWall - right > 0.12) rail(right, (near + end) / 2, 0.12, end - near);
    rail(center, near, width, 0.12);
  }

  function wingElevation(x, y, z) {
    for (const w of Object.values(wings)) {
      if (x < w.minX || x > w.maxX || z < w.minZ || z > w.maxZ) continue;
      const [left, right, near] = w.hole;
      if (x >= left && x <= right && z >= near && z < w.end) {
        if (z >= w.start && Math.abs(x - w.x) <= w.width / 2 + 0.04) {
          return 3.6 * (z - w.start) / (w.end - w.start);
        }
        return 0;
      }
      return y >= 1.85 ? 3.6 : 0;
    }
    return 0;
  }

  function limitCoordinate(coord, radius, axis = 'x') {
    const low = axis === 'x' ? bounds.west : bounds.south;
    const high = axis === 'x' ? bounds.east : bounds.north;
    const margin = fenceThickness / 2 + radius;
    return Math.max(low + margin, Math.min(high - margin, coord));
  }

  function inLakeBasin(x,y,z) {
    return y<1.5 && x>20 && x<60 && z>78.2 && z<99.8 && (z<84.15 || z>87.85);
  }

  function lakeBankPosition(actor, radius, isPlayer) {
    if (!inLakeBasin(actor.x,actor.y,actor.z)) return null;
    const x=actor.x<40?19.25:60.75;
    for (const dz of [0,-.7,.7,-1.4,1.4]) {
      const z=actor.z+dz;
      const candidate=resolveCharacterCollision(x,z,radius,isPlayer,0);
      if (Math.hypot(candidate.x-x,candidate.z-z)<.02 && candidate.y===0) return candidate;
    }
    return null;
  }

  function shortStep(x, y, z, nextX, nextZ, radius, isPlayer) {
    const probe = (px, pz) => {
      if (inLakeBasin(px,y,pz)) return null;
      const result = resolveCharacterCollision(px, pz, radius, isPlayer, y);
      // A depenetration that changes sides is unsafe as a movement response.
      // Keep the prior side and try an axis slide instead.
      if (Math.hypot(result.x - px, result.z - pz) > 0.003 || Math.abs(result.y - y) > 0.28) return null;
      if (Math.abs(result.y - y) > 0.02) {
        const atNewHeight = resolveCharacterCollision(px, pz, radius, isPlayer, result.y);
        if (Math.hypot(atNewHeight.x - px, atNewHeight.z - pz) > 0.003) return null;
      }
      return result;
    };
    const direct = probe(nextX, nextZ);
    if (direct) return direct;
    if (nextX !== x && nextZ !== z) {
      const firstX = Math.abs(nextX - x) >= Math.abs(nextZ - z);
      const alongX = () => probe(nextX, z);
      const alongZ = () => probe(x, nextZ);
      const slide = firstX ? alongX() || alongZ() : alongZ() || alongX();
      if (slide) return slide;
    }
    return { x, y, z };
  }

  function playerStep(x, y, z, nextX, nextZ, radius, isPlayer = true) {
    // Sample at less than half a character radius even on a single long step.
    const count = Math.max(1, Math.ceil(Math.hypot(nextX - x, nextZ - z) / .13));
    const dx = (nextX - x) / count, dz = (nextZ - z) / count;
    let point = {x,y,z};
    for (let i = 0; i < count; i++) {
      const next = shortStep(point.x,point.y,point.z,point.x+dx,point.z+dz,radius,isPlayer);
      if (next.x === point.x && next.z === point.z) break;
      point = next;
    }
    return point;
  }

  function validatePosition(player) {
    if (!player || player.isHiding) return false;
    const radius = player.isCrouching ? 0.30 : player.radius;
    const valid = p => {
      if (!p || ![p.x, p.y, p.z].every(Number.isFinite) || p.y < -0.15 || p.y > 7.35 ||
          limitCoordinate(p.x, radius) !== p.x || limitCoordinate(p.z, radius, 'z') !== p.z ||
          inLakeBasin(p.x,p.y,p.z)) return false;
      const resolved = resolveCharacterCollision(p.x, p.z, radius, true, p.y);
      return Math.abs(resolved.y - p.y) <= 0.33 && Math.hypot(resolved.x - p.x, resolved.z - p.z) <= 0.02;
    };
    const wasValid = valid(player);
    if (!wasValid) {
      const x = player.x, z = player.z, y = player.y;
      let safe = player.lastValidSafePos;
      if (!valid(safe)) safe=lakeBankPosition(player,radius,true);
      if (!valid(safe)) safe=nearestCampusPoint(player,radius,valid);
      if (!valid(safe) && [x, y, z].every(Number.isFinite) &&
          Math.abs(x) <= 125 && Math.abs(z) <= 125 && y >= -0.15 && y <= 7.35) {
        const nearby = resolveCharacterCollision(x, z, radius, true, y);
        if (Math.hypot(nearby.x - x, nearby.z - z) < 1.4 && Math.abs(nearby.y - y) <= 0.4 && valid(nearby)) safe = nearby;
      }
      Object.assign(player, valid(safe) ? safe : spawn);
      player._camFracSmooth = undefined;
      GameState.mapRecoveryCount = (GameState.mapRecoveryCount || 0) + 1;
    }
    player.lastValidSafePos = { x: player.x, y: player.y, z: player.z };
    return !wasValid;
  }

  function nearestCampusPoint(actor,r,valid) {
    if (![actor.x, actor.z, actor.y].every(Number.isFinite)) return null;
    const x=limitCoordinate(actor.x,r+.18);
    const z=limitCoordinate(actor.z,r+.18,'z');
    if (x === actor.x && z === actor.z) return null;
    for (const offset of [0,1,-1,2,-2,5,-5]) {
      const p={x:limitCoordinate(x+offset,r+.18),y:0,z:limitCoordinate(z+offset,r+.18,'z')};
      if (valid(p)) return p;
    }
    return null;
  }

  function recoverNam(actor) {
    const moved = nearestCampusPoint(actor,.35,p=>V42Campus.directWalk(p,p));
    if (moved) Object.assign(actor,moved,{_pathTimer:0});
  }

  function migratePosition(actor, layoutVersion) {
    if (!(layoutVersion >= 52) && Math.abs(actor.y)<1.25) {
      const edgeX=layoutVersion>=45?95:110;
      const oldZ=[-88,-38,12,62];
      const station=V38World.rooms.find((r,i)=>Math.abs(actor.x-(i<4?-edgeX:edgeX))<4.6 &&
        Math.abs(actor.z-oldZ[i%4])<4.6);
      if (station) {
        Object.assign(actor,{x:station.x,y:0,z:station.z+(station.clinic?5.6:-1.35)});
        return;
      }
    }

    if (!(layoutVersion >= 49) && Math.abs(actor.y)<1.85 && Math.abs(actor.x+8)<3.25 && Math.abs(actor.z+56)<3.25) {
      actor.x+=V48Campus.guard.x+8;
      actor.z+=V48Campus.guard.z+56;
      return;
    }
    if (!(layoutVersion >= 48) && Math.abs(actor.y)<1.85) {
      if (!(layoutVersion >= 46) && Math.abs(actor.x)<4.55 && Math.abs(actor.z+96)<3.55) {
        actor.x += V37Enhancement.buildings[1].x;
        return;
      }
      for (const b of V40World.buildings) {
        const old = layoutVersion === 47 ? v47MovedRooms[b.id] :
          layoutVersion === 46 ? v46MovedRooms[b.id] : v45MovedRooms[b.id];
        if (!old) continue;
        const dx = actor.x-old[0], dz = actor.z-old[1];
        if (Math.abs(dx)<6.4 && Math.abs(dz)<7.4) {
          actor.x = b.x+dx;
          actor.z = b.z+dz;
          return;
        }
      }
    }
    if (!(layoutVersion >= 45) && Math.abs(actor.y)<1.85) {
      recoverNam(actor);
    }
    if (layoutVersion >= 42 || Math.abs(actor.y) > 1.85) return;
    for (const b of V40World.buildings) {
      const [x, z] = layoutVersion === 41 ? (b.id === 'gym' ? [-40, 76] : [b.x, b.z]) : previousBuildingOrigins[b.id];
      const dx = actor.x - x, dz = actor.z - z;
      if (Math.abs(dx) < 6.4 && Math.abs(dz) < 7.4) {
        actor.x = b.x + dx;
        actor.z = b.z + dz;
        return;
      }
    }
  }

  function buildPerimeter() {
    const { Batch, materials } = V37BuildTools;
    const boundary = new THREE.Group();
    boundary.name = 'V41CampusPerimeter';
    scene.add(boundary);
    const batch = new Batch();
    const wall = materials.get('v49_wall', '#b4a998', 0.94, 0);
    const trim = materials.get('v49_wall_top', '#dbceb4', 0.9, 0);
    const baseTrim = materials.get('v49_base_trim', '#77766a', 0.96, 0);
    const ground = materials.get('v41_ground', '#52614d', 0.98, 0);
    // Keep the older lake basin below grade exposed.
    for (const [x0, x1, z0, z1] of [
      [-125, 125, -125, 78.05], [-125, 125, 99.55, 125],
      [-125, 20, 78.05, 99.55], [60, 125, 78.05, 99.55]
    ]) {
      batch.addBox('ground', ground, x1 - x0, 0.12, z1 - z0, (x0 + x1) / 2, -0.16, (z0 + z1) / 2);
    }
    const {west,east,south,north}=bounds;
    const halfGate=V46Campus.gateWidth/2;
    const sideDepth=north-south+fenceThickness;
    const zCenter=(south+north)/2;
    const wallSpans=[
      [west,zCenter,fenceThickness,sideDepth],[east,zCenter,fenceThickness,sideDepth],
      [0,north,east-west,fenceThickness],
      [(west-halfGate)/2,south,-halfGate-west,fenceThickness],
      [(east+halfGate)/2,south,east-halfGate,fenceThickness]
    ];
    for (const [x,z,w,d] of wallSpans) {
        const wallHeight = 3.12, capHeight = .14, base = -.12;
        const plinth=.38;
        batch.addBox('base',baseTrim,w,plinth,d,x,base+plinth/2,z);
        batch.addBox('wall',wall,w,wallHeight-capHeight-plinth,d,x,base+(wallHeight-capHeight+plinth)/2,z);
        batch.addBox('trim', trim, w, capHeight, d, x, base + wallHeight - capHeight / 2, z);
        V34Upgrade.regCol(x, base + wallHeight / 2, z, w, wallHeight, d, 'Col_Fence_V45_Campus');
        const horizontal = w > d;
        const run = horizontal ? w : d;
        for (let i = -run/2 + 5; i < run/2 - 2; i += 8) {
          const px = horizontal ? x+i : x, pz = horizontal ? z : z+i;
          batch.addBox('pilaster', trim, .85, 3.06, .85, px, 1.53, pz);
          batch.addBox('pilaster-cap', trim, 1.02, .14, 1.02, px, 3.08, pz);
          V34Upgrade.regCol(px, 1.53, pz, .85, 3.06, .85, 'Col_Fence_V46_Pilaster');
        }
    }
    const brick = materials.get('v46_gate_brick', '#965f52', .96, 0);
    for (const side of [-1,1]) {
      const x=side*(halfGate+.52);
      batch.addBox('column',brick,1.04,3.45,1.12,x,1.725,south);
      batch.addBox('cap',trim,1.30,.23,1.28,x,3.49,south);
      V34Upgrade.regCol(x,1.725,south,1.04,3.45,1.12,'Col_Fence_V45_GatePost');
    }
    batch.addBox('gate-beam',wall,V46Campus.gateWidth+2.2,.55,.44,0,3.39,south);
    V49Architecture.roof(boundary,0,3.66,south,V46Campus.gateWidth+2.65,2.06,.65,'#a95542');
    batch.addBox('apron',trim,V46Campus.gateWidth+1.6,.11,11.6,0,-.04,south);
    const street=materials.get('v45_street','#454a4d',.98,0);
    const [streetW,streetD]=V48Campus.size('road'), [,streetZ]=V48Campus.point('road');
    batch.addBox('street',street,streetW,.12,streetD,0,-.09,streetZ);
    batch.addBox('sidewalk',trim,streetW,.13,1.85,0,-.075,streetZ+streetD/2+1);
    V46Campus.addGateGardens(batch, materials, south);
    V48Campus.addForecourt(batch,materials);
    window._lightScoreBuf=window.ALL_LIGHT_FIXTURES.map((_,idx)=>({idx,d2:0}));
    batch.buildIntoGroup(boundary);
  }

  function bindPickupsToChunks() {
    const stream = WorldChunkStreamer;
    for (const item of WORLD_PICKUP_ITEMS_DB) {
      const model = TrapAndItemSystem.pickupMeshes[item.id];
      if (!model) continue;
      if (model.userData.supportChunk) item.chunkId = model.userData.supportChunk;
      // The authored floor owns the prop, even where a coordinate lookup is
      // ambiguous (stairwell, adjacent garden or a tile overlapping the room).
      for (const c of Object.values(stream.chunks)) {
        c.extraProps = c.extraProps.filter(o => o !== model &&
          o.name !== 'WorldPickup_' + item.id && o.name !== 'WorldPickupV34_' + item.id);
      }
      stream.chunks[item.chunkId]?.extraProps.push(model);
    }
    TrapAndItemSystem.syncPickupMeshesVisibility();
  }

  function keepStructureNearby(x, y, z, set) {
    const stream = WorldChunkStreamer;
    const nearby = V43Campus.nearbyChunkIds(x,z,8);
    for (const id of nearby.size ? nearby : stream.chunkOrder) {
      const c = stream.chunks[id], bounds = c.boundingBox;
      if (!bounds || bounds.min.x > x + 8 || bounds.max.x < x - 8 ||
          bounds.min.z > z + 8 || bounds.max.z < z - 8 ||
          bounds.min.y > y + 4 || bounds.max.y < y - 4) continue;
      set.add(id);
    }
    if (x > -29 && x < 29 && z > -14 && z < 23) {
      for (const id of ['chunk_main_f1', 'chunk_main_f2', 'chunk_main_f3', 'chunk_main_stairs']) set.add(id);
    }
  }

  function init() {
    buildPerimeter();
    const stream = WorldChunkStreamer;
    const mainRoof=stream.chunks.chunk_main_f3;
    V49Architecture.roof(mainRoof.group,.12,10.85,4.58,43.1,22.45,2.2,'#a95542');
    mainRoof.boundingBox.expandByPoint(new THREE.Vector3(.12,13.16,4.58));
    const desired = stream.computeDesiredChunks.bind(stream);
    stream.computeDesiredChunks = (x, y, z, vx, vz) => {
      const set = desired(x, y, z, vx, vz);
      keepStructureNearby(x, y, z, set);
      V43Campus.preloadVisibleArchitecture(set,x,z);
      return set;
    };
    CollisionGridV32.rebuildFrom(COLLISION_BOXES);
  }

  return { bounds, addStairLanding, wingElevation, limitCoordinate, inLakeBasin, lakeBankPosition, playerStep, validatePosition, migratePosition, placePickup, bindPickupsToChunks, init };
})();
