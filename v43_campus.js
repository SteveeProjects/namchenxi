/* Campus route, modular fixtures and spatial index for render chunks. */
window.V43Campus = (() => {
  const sectorSize = 50;
  const routes = [
    { id: 'ring', points: [[-100.5,-101.65],[-100.5,104],[100.5,104],[100.5,-101.65],[-100.5,-101.65]], width: 2.5 },
    { id: 'north', points: [[17.5,68],[17.5,104]], width: 2.45 },
    { id: 'sports-lake', points: [[-53,63],[-43,63],[-34,62.7],[-26,63],[-17.5,63],[-17.5,59],[17.5,59],[17.5,67],[62,67],[62,86]], width: 3.1 },
    { id: 'rear-garden', points: [[-15,27],[-13,34],[0,34],[13,34],[16,41],[16,45]], width: 2.55 },
    { id: 'school-square-crossing', points: [[-41,-49],[-12,-49],[-2,-49],[12,-49],[24,-49]], width: 3.0 },
    { id: 'school-square-walk', points: [[-21,-63],[-11,-60],[-2,-61],[11,-60],[24,-64]], width: 2.55 },
    { id: 'covered', points: [[-33,49],[-19,45],[16,45],[26,49]], width: 3.5 },
    { id: 'research', points: [[-18,-91],[-18,-86],[32,-86],[32,-91]], width: 2.5 },
    { id: 'west', points: [[-100.5,-63],[-90,-63],[-82,-63]], width: 2.6 },
    { id: 'east', points: [[100.5,95],[90,95],[85,95]], width: 2.6 }
  ];
  const palettes = {
    ochre:'#b39364', cream:'#e4ce9d', teal:'#406465', steel:'#41535f',
    green:'#5d744f', dark:'#394f3e', wood:'#896b51', rust:'#975341', glass:'#86a6a8', paper:'#eee0b8',
    stone:'#9c8971', soil:'#574235', pink:'#c77d83', gold:'#d9a14e', bark:'#755439'
  };
  const boards = [
    [-5,-25,'SẢNH PHỤ PHÍA NAM','Sân chính · Cổng Nam · Lối sang cánh Tây','south'],
    [-46,-27,'SÂN NỘI BỘ CÁNH TÂY','Thư viện · Phòng thí nghiệm · Sân thể chất','west'],
    [93,1,'LỐI DẠO CÁNH ĐÔNG','Hành chính · Dãy thực hành','east'],
    [-26,65,'QUẢNG TRƯỜNG BẮC','Nhà thể chất · CLB nhiếp ảnh','north'],
    [-17,41.7,'HÀNH LANG BẮC','Thể chất · Dãy lớp · Đường dạo','north'],
    [19.25,69,'LỐI DẠO BỜ HỒ','Vành đai trường qua bờ Tây hồ','north'],
    [-96,-60,'DÃY THỰC HÀNH TÂY','Y tế · xưởng điện · âm thanh · kho','west'],
    [97,92,'DÃY THỰC HÀNH ĐÔNG','Ký túc · phòng mẫu · khí tượng','east'],
    [-4.2,-100.25,'CỔNG CHÍNH PHÍA NAM','Lối ra phố · khóa điện tử','south'],
    [20.5,105,'LỐI DẠO PHÍA BẮC','Bờ hồ · đường vòng về cổng Nam','north'],
    [9.4,-60.8,'SÂN TRƯỜNG','Tòa chính · Căn tin · Phòng y tế','south'],
    [-37,66,'KHU THỂ CHẤT VEN HỒ','Sân vận động · Lối dạo đến bờ Nam hồ','north'],
    [16.5,61,'KHU THỂ CHẤT VEN HỒ','Qua hành lang Bắc đến sân vận động','north']
  ];
  const fixtures = [
    ['bench',-5,-27],['bin',-7,-26],['planter',2,-25],['board',3,-30],
    ['rack',-46,-55],['bench',-46,-27],['bin',-36,-29],['equipment',-44,-34],
    ['bench',-24,67],['bin',-23,66],['planter',-28,64.5],['equipment',-38,65],
    ['bench',18.8,103],['bin',20,104],['planter',23,107],['board',19.9,90],
    ['bench',13,-28],['bin',15,-31],['planter',7.8,-32],['rack',19,-57],
    ['bench',-13,41.6],['planter',11,41.6],['bin',9,41.6],['bench',18,48.6],
    ['planter',-59,5],['bin',-52,8],['rack',66,-26],['planter',80,-38],
    ['bench',-24,-93],['planter',-27,-93],['planter',19,-93],['bench',21,-93],
    ['planter',-39,55],['bench',-18,69],['bench',55,-40],['bin',57,-40],
    ['planter',-96,106],['planter',96,106],['bench',-9,-101.8],['bin',4.4,-101.4],
    ['tree',-13.3,-54],['tree',13.3,-54],['tree',-14.5,-67.5],['tree',13.7,-68.5],
    ['tree',-30,-52],['tree',-32,-38],['tree',26.5,-37],['tree',28,-71],
    ['flowerbed',-10,-54],['flowerbed',10,-54],['flowerbed',-10,-66],['flowerbed',10,-67],
    ['flowerbed',-26,-57],['flowerbed',24,-72],['flowerbed',-32,-42],['flowerbed',26,-43],
    ['bench',-14.5,-50.8],['bench',13.7,-51.5],['bench',-14.5,-65.3],['bench',13.7,-65.7],
    ['bench',-31,-47],['bench',25,-68],['bench',-33,-39.7],['bench',27,-40.2],
    ['lamp',-6,-47],['lamp',6,-47],['lamp',-8,-62.8],['lamp',8,-63.5],
    ['bin',-17,-50.5],['bin',16,-51.4],['bin',-19,-69],['bin',28,-68],
    ['rack',-29,-56],['rack',21.5,-74],
    ['tree',-19.8,36.6],['tree',20,36.9],['tree',-6.5,38.9],['tree',10,29.6],
    ['flowerbed',-18,30],['flowerbed',19,29],['flowerbed',8,38.8],['flowerbed',-9,39.2],
    ['bench',-18,32.8],['bench',18,32.8],['bench',46,70],['bench',53,70],
    ['lamp',-45,65],['lamp',14.1,68.8],['lamp',32,67],['lamp',59.5,70]
  ];
  const badgeText = {
    south: 'An để quên điện thoại trong lớp 11A2 ở tầng 1. Theo biển Sảnh chính để trở lại lớp; kho giao ca tại Cổng Nam giữ các hồ sơ phụ.',
    west: 'Hồ sơ thư viện ghi lại thứ tự tài liệu. Tìm cầu chì dự phòng cạnh tủ hóa chất trước khi thử bảng điện phòng lab.',
    north: 'Khán đài giữ nhật ký kiểm kê dẫn tới kho dụng cụ. Qua lối bờ hồ để vòng ra dãy thực hành mà không đi xuyên khu dân cư.',
    east: 'Lịch bảo trì trong văn phòng hành chính ghi thứ tự cô lập ba camera. Kho hồ sơ nối các biên bản của dãy thực hành.'
  };
  const sectors = new Map();
  const renderCells = new Map();
  const footprints = [];
  const routeNodes = [];
  const floorMeshes = [];
  const evidenceOwners = new Map();
  const probe = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0,-1,0), 0, .75);
  const gridKey = (x,z) => x + ':' + z;
  const sectorFor = (x,z) => [Math.floor((x+125)/sectorSize),Math.floor((z+125)/sectorSize)];
  const dimensions = {
    bench:[1.85,.55], bin:[.44,.44], planter:[.82,.82], board:[1.16,.28],
    rack:[1.85,.86], equipment:[.94,.56], tree:[2.6,2.5], flowerbed:[3.15,1.45], lamp:[.40,.40]
  };

  function footprintClear(x,z,width,depth,y) {
    const boxes = CollisionGridV32.queryAABB(x-width/2-.12,x+width/2+.12,z-depth/2-.12,z+depth/2+.12,[]);
    return !boxes.some(b => !b.group.startsWith('Col_Floor') && b.minY < y+1.5 && b.maxY > y+.11 &&
      b.maxX > x-width/2-.14 && b.minX < x+width/2+.14 &&
      b.maxZ > z-depth/2-.14 && b.minZ < z+depth/2+.14);
  }

  function floorAt(x,z) {
    probe.ray.origin.set(x,.37,z);
    const hit = probe.intersectObjects(floorMeshes,false).find(h => h.face?.normal.y > .8 && h.point.y >= -.12);
    return hit ? hit.point.y : null;
  }

  function registerSector(x,z) {
    const [sx,sz] = sectorFor(x,z);
    const key = gridKey(sx,sz);
    if (sectors.has(key)) return sectors.get(key);
    const left = sx*sectorSize-125, near = sz*sectorSize-125;
    const group = new THREE.Group();
    const id = 'v43_campus_' + sx + '_' + sz;
    group.name = id;
    group.visible = false;
    scene.add(group);
    const chunk = {
      id, group, path:'V43/Lối đi trong trường', cx:left+sectorSize/2, cy:1, cz:near+sectorSize/2,
      floorY:0, isExterior:true, isStaircase:false, extraProps:[], state:'UNLOADED',
      loaded:false, opLock:false, lastToggleTime:0, lastLoadMs:0, loadCount:0, unloadCount:0, errorCount:0,
      boundingBox:new THREE.Box3(), triCount:0, vertCount:0
    };
    const sector = {chunk, batch: new V37BuildTools.Batch(), paving:[]};
    sectors.set(key,sector);
    const stream = WorldChunkStreamer;
    stream.chunks[id] = chunk;
    stream.chunkOrder.push(id);
    stream.CHUNK_NEIGHBORS[id] = [];
    return sector;
  }

  function box(sector,name,w,h,d,x,y,z) {
    const mat = V37BuildTools.materials.get('v43_' + name,palettes[name],.87,.025);
    sector.batch.addBox(name,mat,w,h,d,x,y,z);
    sector.chunk.boundingBox.expandByPoint(new THREE.Vector3(x-w/2,y-h/2,z-d/2));
    sector.chunk.boundingBox.expandByPoint(new THREE.Vector3(x+w/2,y+h/2,z+d/2));
  }

  function fixture(kind,x,z,title) {
    const [w,d] = dimensions[kind];
    const clearance = title ? .7 : 1.15;
    const anchors = [[0,0],[0,-.65],[0,.65],[-.6,0],[.6,0],[-1,0],[1,0],[0,-1.1],[0,1.1]];
    const pickups = [...EVIDENCE_DB.map(e=>e.pos),...WORLD_PICKUP_ITEMS_DB.map(e=>e.pos)];
    for (const [dx,dz] of anchors) {
      const px=x+dx, pz=z+dz;
      if (pickups.some(p=>Math.hypot(p.x-px,p.z-pz)<1.3+Math.max(w,d)/2)) continue;
      if (V40World.buildings.some(b=>Math.abs(px-b.x)<6.45+w/2&&Math.abs(pz-b.z)<7.45+d/2)) continue;
      if (routes.some(r => r.points.slice(1).some((b,i) => pointSegmentDistance(px,pz,r.points[i],b)<r.width/2+clearance))) continue;
      const height = floorAt(px,pz);
      if (height === null || !footprintClear(px,pz,w,d,height)) continue;
      const cornerHeights = [-1,1].flatMap(sx=>[-1,1].map(sz=>floorAt(px+sx*w*.45,pz+sz*d*.45)));
      if (cornerHeights.some(h=>h===null||Math.abs(h-height)>.07)) continue;
      const sector=registerSector(px,pz);
      const add=(m,sw,h,sd,ox,base,oz)=>box(sector,m,sw,h,sd,px+ox,height+base+h/2,pz+oz);
      let h;
      switch(kind) {
        case 'bench':
          h=.81;
          for(const x0 of [-.67,.67]) {
            add('steel',.14,.42,.42,x0,0,0);
            add('steel',.07,.48,.07,x0,.32,-.21);
          }
          for(const z0 of [-.18,-.06,.06,.18]) add('wood',w,.075,.104,0,.395,z0);
          for(const y0 of [.53,.64,.75]) add('wood',w,.088,.077,0,y0,-.21);
          for(const x0 of [-.78,.78]) {
            add('steel',.065,.17,.065,x0,.47,.16);
            add('steel',.065,.065,.42,x0,.63,0);
          }
          break;
        case 'bin':
          h=.72;
          add('teal',w,.66,d,0,0,0);
          add('steel',w,.06,d,0,.66,0);
          add('dark',.20,.04,.08,0,.716,-.015);
          add('cream',.18,.105,.025,0,.43,d/2);
          break;
        case 'planter':
          h=.97;
          add('ochre',w,.35,d,0,0,0);
          add('cream',w,.055,d,0,.35,0);
          add('dark',.22,.36,.22,0,.37,0);
          add('green',.62,.29,.61,0,.68,0);
          break;
        case 'tree':
          h=.64;
          add('stone',w,.24,d,0,0,0);
          add('soil',w-.20,.06,d-.18,0,.222,0);
          add('bark',.26,2.7,.25,0,.22,0);
          V49Architecture.treeCrown(sector.batch,V34MaterialLibrary,px,pz,1.06,height);
          sector.chunk.boundingBox.expandByPoint(new THREE.Vector3(px, height+4.7, pz));
          V34Upgrade.regCol(px,height+1.34,pz,.35,2.68,.35,'Col_V43_CampusTree');
          break;
        case 'flowerbed':
          h=.63;
          add('stone',w,.25,d,0,0,0);
          add('soil',w-.20,.055,d-.20,0,.237,0);
          for (const x0 of [-1.21,-.72,-.24,.24,.72,1.21]) {
            add('green',.45,.26,.64,x0,.263,0);
            add(x0<0?'pink':'gold',.26,.14,.33,x0,.47,x0*.15);
          }
          break;
        case 'lamp':
          h=2.7;
          add('stone',w,.13,d,0,0,0);
          add('steel',.104,2.55,.104,0,.12,0);
          add('steel',.54,.085,.11,0,2.63,0);
          for (const x0 of [-.25,.25]) {
            add('glass',.17,.20,.18,x0,2.47,0);
            add('steel',.22,.07,.2,x0,2.65,0);
          }
          window.ALL_LIGHT_FIXTURES.push({x:px,y:height+2.51,z:pz,col:0xffd19a,inten:.91,dist:10});
          break;
        case 'rack':
          h=.72;
          add('steel',w,.07,d,0,0,0);
          for(const x0 of [-.7,-.35,0,.35,.7]) {
            add('steel',.055,.68,.055,x0,0,.29);
            add('teal',.055,.055,.62,x0,.61,0);
          }
          break;
        case 'equipment':
          h=.85;
          add('rust',w,.72,d,0,0,0);
          add('steel',w,.13,d,0,.72,0);
          add('cream',.25,.06,.03,0,.57,d/2);
          break;
        default:
          h=1.86;
          for(const x0 of [-.48,.48]) add('steel',.085,1.77,.12,x0,0,0);
          add('wood',w,.71,.10,0,1.15,0);
          if (!title) for(const x0 of [-.36,0,.34]) add('paper',.22,.3,.015,x0,1.34,.06);
          break;
      }
      V34Upgrade.regCol(px,height+h/2,pz,w,h,d,'Col_V43_CampusFixture');
      footprints.push({kind,x:px,z:pz,y:height,w,d});
      if (title) addBoard(sector.chunk,px,height,pz,title);
      return true;
    }
    return false;
  }

  function addBoard(chunk,x,y,z,info) {
    const [, ,title,subtitle,stage] = info;
    V34Upgrade.addSignboard(chunk.group,title,[subtitle],x,y+1.5,z+.072,0,'#213a3b','#ead29e',1.1,.58);
    const canReach = p => Math.abs(p.y-y)<1.2 && Math.hypot(p.x-x,p.z-z)<=1.65 &&
      hasInteractionLineOfSight(x,y+1.45,z+.08,'EXPLORATION_POI',null);
    V34Upgrade.interactables.push({id:'v43_board_'+title,x,y,z,radius:1.65,label:'Đọc biển · '+title,canReach,onUse:()=>{
      if(V40Runtime.canSimulate()&&canReach(GameState.player))showToastSubtitle(title,badgeText[stage],EMBEDDED_IMAGES.an_normal);
    }});
  }

  function pointSegmentDistance(x,z,a,b) {
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
  }

  function buildPaths() {
    routes.push(...V48Campus.routes());
    for (const room of V38World.rooms) routes.push({
      id:room.id, width:1.9, points:room.clinic
        ? [[-27,-94],[-41,-94],[-41,-82],[room.x,room.z+6],[room.x,room.z+4.25]]
        : [[room.x-3,room.z-2.7],[room.x+2.6,room.z-2.7]]
    });
    const tileSize=.8, tiles=new Set();
    const centre = cell => (cell+.5)*tileSize;
    const {west,east,south,north}=V41Campus.bounds;
    const height=.076; // Above the original ground accents, below every prop's visible base.
    function tile(ix,iz) {
      const key=gridKey(ix,iz);
      if (tiles.has(key)) return;
      tiles.add(key);
      const x=centre(ix), z=centre(iz), r=tileSize/2;
      if (x-r<west+.7 || x+r>east-.7 || z-r<south+.72 || z+r>north-.7 ||
          (x>19.5&&x<60.5&&z>77.7&&z<100.3) ||
          !footprintClear(x,z,tileSize,tileSize,0)) return;
      const sector=registerSector(x,z), x0=ix*tileSize, x1=(ix+1)*tileSize, z0=iz*tileSize, z1=(iz+1)*tileSize;
      sector.paving.push(x0,height,z0, x0,height,z1, x1,height,z0, x1,height,z1);
      sector.chunk.boundingBox.expandByPoint(new THREE.Vector3(x0,0,z0));
      sector.chunk.boundingBox.expandByPoint(new THREE.Vector3(x1,height,z1));
    }
    for (const route of routes) for (let i=1;i<route.points.length;i++) {
      const a=route.points[i-1], b=route.points[i];
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]), half=route.width/2;
      if (length<.01) continue;
      const minX=Math.floor((Math.min(a[0],b[0])-half)/tileSize);
      const maxX=Math.floor((Math.max(a[0],b[0])+half)/tileSize);
      const minZ=Math.floor((Math.min(a[1],b[1])-half)/tileSize);
      const maxZ=Math.floor((Math.max(a[1],b[1])+half)/tileSize);
      for(let ix=minX;ix<=maxX;ix++) for(let iz=minZ;iz<=maxZ;iz++) {
        if(pointSegmentDistance(centre(ix),centre(iz),a,b)<=half) tile(ix,iz);
      }
      const steps=Math.ceil(length/2.4);
      for(let step=0;step<=steps;step++) routeNodes.push({
        x:THREE.MathUtils.lerp(a[0],b[0],step/steps),y:0,z:THREE.MathUtils.lerp(a[1],b[1],step/steps)
      });
    }
  }

  function coverNorthWalk() {
    const sideZ = [43.02,46.98];
    const firstX = -12, lastX = 11;
    const width = lastX-firstX;
    const center = (firstX+lastX)/2, sector = registerSector(center,45);
    box(sector,'steel',width+1,.16,4.4,center,3.22,45);
    box(sector,'teal',width+1.14,.13,4.58,center,3.34,45);
    box(sector,'cream',width+1,.11,.12,center,3.10,43);
    box(sector,'cream',width+1,.11,.12,center,3.10,47);
    for (const x of [firstX,-6,0,6,lastX]) for (const z of sideZ) {
      if (!footprintClear(x,z,.28,.28,0)) continue;
      box(sector,'ochre',.26,3.15,.26,x,1.575,z);
      box(sector,'cream',.38,.15,.38,x,.075,z);
      V34Upgrade.regCol(x,1.575,z,.32,3.15,.32,'Col_V46_NorthWalkPost');
    }
    V34Upgrade.regCol(center,3.28,45,width+1,.28,4.4,'Col_FloorSlab_V46_NorthWalk');
  }

  function preparePaths() {
    buildPaths();
    const paving=V37BuildTools.materials.get('v52_paving','#c7ae8d',.91,0,'courtyardPaver');
    for (const sector of sectors.values()) {
      if (sector.paving.length) {
        const geo = new THREE.BufferGeometry();
        const triangles = [], positions=[],uv=[];
        for(let j=0;j<sector.paving.length;j+=12) {
          const quad=sector.paving.slice(j,j+12);
          const i=positions.length/3;
          positions.push(...quad);
          for(let k=0;k<quad.length;k+=3) uv.push(quad[k]*.55,quad[k+2]*.55);
          triangles.push(i,i+1,i+2,i+1,i+3,i+2);
        }
        geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        geo.setIndex(triangles);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo,paving);
        mesh.name = 'CampusPaving';
        mesh.receiveShadow = true;
        sector.chunk.group.add(mesh);
        sector.paving.length=0;
      }
    }
  }

  function buildSectors() {
    for (const sector of sectors.values()) {
      sector.batch.buildIntoGroup(sector.chunk.group);
      sector.chunk.boundingBox.expandByScalar(.4);
    }
    WorldChunkStreamer.totalChunkCount = WorldChunkStreamer.chunkOrder.length;
  }

  function forEachPaver(visit) {
    for (const {chunk} of sectors.values()) {
      const position=chunk.group.getObjectByName('CampusPaving')?.geometry.attributes.position;
      if (!position) continue;
      for(let i=0;i<position.count;i+=4) {
        visit(position.getX(i),position.getZ(i),position.getX(i+3),position.getZ(i+3));
      }
    }
  }

  function eachSector(x,z,d,fn) {
    const min=sectorFor(x-d,z-d), max=sectorFor(x+d,z+d);
    for(let sx=min[0];sx<=max[0];sx++) for(let sz=min[1];sz<=max[1];sz++) fn(gridKey(sx,sz));
  }

  function indexChunks() {
    for (const id of WorldChunkStreamer.chunkOrder) {
      const c=WorldChunkStreamer.chunks[id], bb=c.boundingBox;
      // Some legacy mesh groups extend beyond their hand-entered chunk bounds.
      if (bb && c.group?.children.length) bb.union(new THREE.Box3().setFromObject(c.group));
      const min=sectorFor(bb?.min.x??c.cx,bb?.min.z??c.cz), max=sectorFor(bb?.max.x??c.cx,bb?.max.z??c.cz);
      for(let x=min[0];x<=max[0];x++) for(let z=min[1];z<=max[1];z++) {
        const key=gridKey(x,z);
        if(!renderCells.has(key))renderCells.set(key,[]);
        renderCells.get(key).push(id);
      }
    }
  }

  function nearbyChunkIds(x,z,d,tx=x,tz=z) {
    const ids = new Set();
    const collect = key => { for (const id of renderCells.get(key)||[]) ids.add(id); };
    eachSector(x,z,d,collect);
    if (tx!==x||tz!==z) eachSector(tx,tz,d,collect);
    return ids;
  }

  function distanceToChunk(c,x,z) {
    const b=c.boundingBox;
    if(!b) return Math.hypot(c.cx-x,c.cz-z);
    return Math.hypot(Math.max(b.min.x-x,x-b.max.x,0),Math.max(b.min.z-z,z-b.max.z,0));
  }

  const viewFrustum=new THREE.Frustum(), viewMatrix=new THREE.Matrix4();
  const skylineChunks=['chunk_main_f1','chunk_main_f2','chunk_main_f3','chunk_main_stairs',
    'chunk_side_f1','chunk_side_f2','chunk_west_cloister','chunk_storage'];
  function preloadVisibleArchitecture(set,x,z) {
    if(!camera) return;
    const radius=WorldChunkStreamer.loadRadius+23;
    V46Campus.viewFrustum(camera,viewFrustum,viewMatrix);
    const candidates=nearbyChunkIds(x,z,radius);
    for(const id of skylineChunks) candidates.add(id);
    for(const id of candidates) {
      const chunk=WorldChunkStreamer.chunks[id];
      if(set.has(id)||!chunk.boundingBox||id.startsWith('v43_campus_')||
          id.startsWith('v38_tile_')&&!chunk.landmark) continue;
      const box=chunk.boundingBox;
      const dx=Math.max(box.min.x-x,x-box.max.x,0), dz=Math.max(box.min.z-z,z-box.max.z,0);
      const range=skylineChunks.includes(id)?60:radius*.67;
      if(V46Campus.distance(dx,dz)<=range&&viewFrustum.intersectsBox(box)) set.add(id);
    }
  }

  function supportChunk(surface) {
    const stream = WorldChunkStreamer;
    for (let group=surface?.parent;group;group=group.parent) {
      const direct = group.name.replace(/^V34Chunk_/, '');
      if (stream.chunks[direct]?.group===group) return direct;
      const attached = stream.chunkOrder.find(id=>stream.chunks[id].group===group);
      if (attached) return attached;
    }
    return null;
  }

  function trackEvidence(id,point,surface) {
    const y=point.y>=6?7.2:point.y>=2.5?3.6:0;
    evidenceOwners.set(id,supportChunk(surface) ?? WorldChunkStreamer.getChunkIdAt(point.x,y,point.z));
  }

  function syncEvidence(chunkId) {
    for (const [id,owner] of evidenceOwners) {
      if (chunkId && owner!==chunkId) continue;
      evidenceMeshes[id].group.visible = !GameState.collected[id] && !!WorldChunkStreamer.chunks[owner]?.loaded;
    }
  }

  function steer(actor,target,speed,dt,radius=.35) {
    const desired = Math.atan2(target.x-actor.x,target.z-actor.z);
    const stride = V46Campus.strideScale(target.x-actor.x,target.z-actor.z,actor.y);
    const length = Math.min(Math.hypot(target.x-actor.x,target.z-actor.z),speed*stride*dt);
    if (length<.005) return {...actor,angle:actor.yaw,blocked:false,moved:0};
    const ahead = Math.max(length,Math.min(.68,Math.hypot(target.x-actor.x,target.z-actor.z)));
    function probeAngle(angle,distance) {
      const x = actor.x+Math.sin(angle)*distance, z = actor.z+Math.cos(angle)*distance;
      return {x,z,y:getFloorElevation(x,actor.y,z)};
    }
    const straight = probeAngle(desired,length);
    const forward = V41Campus.playerStep(actor.x,actor.y,actor.z,straight.x,straight.z,radius,false);
    const advance = Math.hypot(forward.x-straight.x,forward.z-straight.z)<.004;
    if (advance && (target.precise || V42Campus.directWalk(actor,probeAngle(desired,ahead)))) {
      actor._avoidSide = 0;
      return {...forward,angle:desired,blocked:false,moved:length};
    }
    // Prefer the previous side while visibility at the corner is ambiguous.
    let chosen=null, bestScore=-Infinity;
    for (const offset of [.48,-.48,.90,-.90,1.35,-1.35]) {
      const angle=desired+offset, near=probeAngle(angle,length), far=probeAngle(angle,ahead);
      const next=V41Campus.playerStep(actor.x,actor.y,actor.z,near.x,near.z,radius,false);
      const moved=Math.hypot(next.x-actor.x,next.z-actor.z);
      if (moved<length*.42 || Math.hypot(next.x-near.x,next.z-near.z)>.025) continue;
      const side=Math.sign(offset);
      const score=(V42Campus.directWalk(actor,far)?2:0)+Math.cos(offset)+(side === actor._avoidSide ? .48 : 0);
      if (score>bestScore) { bestScore=score; chosen={...next,angle,moved,side,blocked:true}; }
    }
    if (chosen) {
      actor._avoidSide=chosen.side;
      return chosen;
    }
    return {...forward,angle:advance?desired:actor.yaw,blocked:true,moved:Math.hypot(forward.x-actor.x,forward.z-actor.z)};
  }

  function init() {
    scene.updateMatrixWorld(true);
    scene.traverse(o=>{
      if (o.isMesh && /^(World\/|V34Batch_|Batched_|V37Batch_|CampusPaving)/.test(o.name)) floorMeshes.push(o);
    });
    coverNorthWalk();
    for (const b of boards) fixture('board',b[0],b[1],b);
    for (const [type,x,z] of fixtures) fixture(type,x,z);
    for (const [x,z] of [[-13,34],[13,34]]) {
      const sector=registerSector(x,z);
      box(sector,'green',20,.076,11.2,x,-.016,z);
    }
    window._lightScoreBuf=window.ALL_LIGHT_FIXTURES.map((_,idx)=>({idx,d2:0}));
    floorMeshes.length=0;
    buildSectors();
    indexChunks();
  }

  function journal() {
    return '<section class="p-3 rounded-xl bg-slate-900"><strong>Đường nội bộ trường</strong><p>Từ Cổng Nam, đi vòng đài phun nước để vào sân chính. Theo cánh Tây đến thư viện, phòng lab và vườn thực nghiệm. Lối dạo Đông dẫn tới hành chính. Khu thể chất ven hồ nối sân vận động với hồ lớn qua hành lang Bắc. Bàn dụng cụ sau khán đài giữ sổ của Thịnh. Bàn trực bờ Nam hồ giữ USB. Hai cửa sau mở khi hoàn tất hồ sơ.</p></section>';
  }

  return {preparePaths,init,journal,routes,routeNodes,footprints,forEachPaver,nearbyChunkIds,distanceToChunk,preloadVisibleArchitecture,supportChunk,trackEvidence,syncEvidence,steer};
})();
