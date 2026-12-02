// Campus landmarks. Distances are in metres. Doorways stay open for exploration.
const V35MapModels = (() => {
  const materials = {
    plaster: '#e4d9bd', ochre: '#ae8655', trim: '#e4bf80',
    rust: '#994b37', teal: '#2d5954', steel: '#34404b',
    concrete: '#747974', wood: '#78563e', glass: '#527684',
    light: '#f5d398', paper: '#d8d1ab'
  };
  const buildings = [
    { id: 'south_visitor_office', name: 'NHÀ TIẾP KHÁCH', chunk: 'chunk_south_avenue_plaza',
      x: -20, z: -73, width: 8, depth: 6, accent: 'rust', facing: 1,
      approach: [-20, -67], walkFromMap: [[-2, -68], [-2, -65.5], [-13, -65.5], [-20, -67]],
      route: 'visitor_log', subtitle: 'Cổng Nam · Điểm tiếp nhận khách' },
    { id: 'lakeside_observatory', name: 'NHÀ QUAN SÁT VEN HỒ', chunk: 'chunk_lakeside_pavilion_path',
      x: 30, z: 71.7, width: 5.6, depth: 3.6, accent: 'teal', facing: -1,
      approach: [30, 68], walkFromMap: [[18, 68], [30, 68]],
      route: 'lake_observation', subtitle: 'Bờ hồ · Điểm quan sát' },
    { id: 'pump_service_workshop', name: 'XƯỞNG BẢO TRÌ HỒ', chunk: 'chunk_northeast_pump_station',
      x: 77, z: 93, width: 10, depth: 6, accent: 'steel', facing: 1,
      approach: [77, 97.5], walkFromMap: [[78, 68], [68, 68], [68, 97.5], [77, 97.5]],
      route: 'maintenance_log', subtitle: 'Trạm bơm · Nhà xưởng kỹ thuật' }
  ];

  const newBuildings = [
    { id: 'stadium_signal_station', name: 'TRẠM TÍN HIỆU SÂN VẬN ĐỘNG', chunk: 'chunk_stadium_track_west',
      x: -77, z: 96.1, width: 8, depth: 4, accent: 'rust', facing: -1,
      approach: [-77, 92.2], walkFromMap: [[-62, 92], [-77, 92.2]],
      route: 'signal_sequence', subtitle: 'Khán đài bắc · Bảng phát tín hiệu' },
    { id: 'south_dispatch_archive', name: 'KHO HỒ SƠ GIAO CA', chunk: 'chunk_south_avenue_plaza',
      x: 16.5, z: -65.5, width: 7, depth: 5, accent: 'teal', facing: 1,
      approach: [16.5, -61.65], walkFromMap: [[-2, -68], [-2, -64.5], [16.5, -61.65]],
      route: 'archive_receipt', subtitle: 'Cổng Nam · Kho biên bản giao ca' }
  ];
  const allBuildings = [...buildings, ...newBuildings];

  function describe(building) {
    const { width: w, depth: d, accent, id } = building;
    const parts = [];
    const doors = [];
    const add = (material, x, y, z, width, height, depth, collision = null) => {
      parts.push({ material, at: [x, y, z], size: [width, height, depth], collision });
    };
    const wall = 'Wall';
    const roofHeight = 3.15;
    const thickness = 0.22;
    const doorway = 1.65;
    const sideDoorZ = -0.35;
    const solidWall = (x, z, width, depth) => {
      add('ochre', x, 0.5, z, width, 1, depth, wall);
      add('plaster', x, 2.075, z, width, 2.15, depth, wall);
    };
    const faceZ = d / 2;
    const faceX = w / 2 - thickness / 2;
    add('concrete', 0, 0.008, 0, w, 0.016, d);
    add(accent, 0, 3.24, 0, w + 0.55, 0.18, d + 0.5, 'Roof');
    add('trim', 0, 3.09, 0, w + 0.35, 0.12, d + 0.31, 'Roof');
    add(accent, 0, 3.55, -faceZ + 0.54, w - 0.55, 0.46, 0.18);
    add(accent, 0, 3.55, faceZ - 0.54, w - 0.55, 0.46, 0.18);
    for (const side of [-1, 1]) {
      add(accent, side * (w / 2 - 0.365), 3.55, 0, 0.18, 0.46, d - 1.08);
      const section = (w - doorway) / 2;
      const x = side * (doorway / 2 + section / 2);
      solidWall(x, faceZ, section, thickness);
      add(accent, side * (doorway / 2 + 0.04), 1.08, faceZ + 0.12, 0.09, 2.16, 0.1);
      add('steel', x, 1.83, faceZ + 0.125, section * 0.63, 0.78, 0.05);
      add('glass', x, 1.83, faceZ + 0.158, section * 0.54, 0.60, 0.03);
      add('trim', x, 1.49, faceZ + 0.22, section * 0.66, 0.07, 0.22);
      for (const y of [1.70, 1.95]) add('steel', x, y, faceZ + 0.18, section * 0.54, 0.035, 0.03);
    }
    add('plaster', 0, 2.65, faceZ, doorway, 1, thickness, wall);
    add(accent, 0, 2.17, faceZ + 0.12, doorway + 0.18, 0.09, 0.12);
    add('light', 0, 2.98, faceZ + 0.16, 0.60, 0.09, 0.10);
    solidWall(0, -faceZ, w, thickness);
    solidWall(faceX, 0, thickness, d - thickness);
    const sideMin = -faceZ + thickness / 2;
    const sideMax = faceZ - thickness / 2;
    for (const [start, end] of [[sideMin, sideDoorZ - doorway / 2], [sideDoorZ + doorway / 2, sideMax]]) {
      solidWall(-faceX, (start + end) / 2, thickness, end - start);
    }
    add('plaster', -faceX, 2.65, sideDoorZ, thickness, 1, doorway, wall);
    add(accent, -faceX - 0.12, 2.17, sideDoorZ, 0.1, 0.09, doorway + 0.18);
    add('light', 0, roofHeight - 0.10, 0, 1.6, 0.10, 0.20);
    doors.push({ outside: [0, faceZ + 0.7], inside: [0, faceZ - 0.7] },
      { outside: [-faceX - 0.7, sideDoorZ], inside: [-faceX + 0.7, sideDoorZ] });

    const fixtureX = w * 0.25;
    const fixtureZ = -d / 2 + 0.63;
    if (id === 'south_visitor_office') {
      add('wood', fixtureX, 0.44, fixtureZ, 2.25, 0.88, 0.76, 'Fixture');
      add('trim', fixtureX, 0.93, fixtureZ, 2.36, 0.09, 0.85);
      add('paper', fixtureX, 0.99, fixtureZ, 0.31, 0.03, 0.43);
      add('teal', -1.25, 1.88, -faceZ + 0.14, 1.7, 0.9, 0.09);
      for (const x of [-1.8, -1.34, -0.87]) add('paper', x, 1.92, -faceZ + 0.20, 0.28, 0.40, 0.02);
    } else if (id === 'lakeside_observatory') {
      add('wood', fixtureX, 0.48, fixtureZ, 1.55, 0.96, 0.66, 'Fixture');
      add('steel', fixtureX, 1.16, fixtureZ, 0.58, 0.40, 0.42);
      add('glass', fixtureX, 1.22, fixtureZ - 0.23, 0.43, 0.18, 0.06);
      add('teal', -1.05, 1.8, -faceZ + 0.15, 1.3, 0.8, 0.10);
      add('paper', -1.05, 1.8, -faceZ + 0.21, 0.92, 0.52, 0.03);
    } else if (id === 'stadium_signal_station') {
      add('steel', fixtureX, 0.55, fixtureZ, 2.4, 1.1, 0.82, 'Fixture');
      add('teal', fixtureX, 1.33, fixtureZ, 2.35, 0.48, 0.34);
      for (const [i, color] of ['rust', 'light', 'teal', 'glass'].entries()) {
        add(color, fixtureX + (i - 1.5) * 0.51, 1.36, fixtureZ + 0.19, 0.27, 0.23, 0.10);
      }
      add('steel', -2.1, 4.2, -1.0, 0.15, 2.25, 0.15);
      add('steel', -2.1, 5.20, -1.0, 1.25, 0.10, 0.22);
      add('steel', -2.1, 4.94, -1.0, 0.88, 0.09, 0.17);
      add('rust', -2.1, 5.39, -1.0, 0.24, 0.25, 0.24);
      add('steel', 0, 2.27, faceZ + 0.40, 3.8, 0.10, 0.64);
    } else if (id === 'south_dispatch_archive') {
      add('steel', fixtureX, 0.59, fixtureZ, 2.0, 1.18, 0.76, 'Fixture');
      add('wood', fixtureX, 1.22, fixtureZ, 2.1, 0.09, 0.84);
      add('paper', fixtureX, 1.28, fixtureZ, 0.38, 0.04, 0.51);
      for (const y of [0.36, 0.72, 1.08]) {
        add('concrete', fixtureX, y, fixtureZ + 0.39, 1.82, 0.30, 0.035);
        add('trim', fixtureX, y + 0.04, fixtureZ + 0.42, 0.18, 0.045, 0.05);
      }
      add('wood', -1.65, 0.99, -faceZ + 0.45, 1.65, 1.98, 0.50, 'Fixture');
      for (const y of [0.31, 0.89, 1.47]) {
        add('steel', -1.65, y, -faceZ + 0.72, 1.48, 0.32, 0.06);
        add('paper', -1.65, y, -faceZ + 0.77, 0.47, 0.15, 0.04);
      }
      add('teal', 0, 2.32, faceZ + 0.37, 5.0, 0.15, 0.68);
    } else {
      add('steel', fixtureX, 0.75, fixtureZ, 2.25, 1.50, 0.85, 'Fixture');
      add('teal', fixtureX, 1.35, fixtureZ + 0.44, 2.0, 0.58, 0.06);
      for (const offset of [-0.6, 0, 0.6]) {
        add('trim', fixtureX + offset, 1.43, fixtureZ + 0.49, 0.20, 0.20, 0.06);
        add(offset === 0 ? 'rust' : 'light', fixtureX + offset, 1.22, fixtureZ + 0.49, 0.12, 0.12, 0.06);
      }
      add('wood', -1.9, 0.42, -faceZ + 0.58, 2.5, 0.84, 0.80, 'Fixture');
      add('trim', -1.9, 0.87, -faceZ + 0.58, 2.6, 0.08, 0.86);
    }
    return { parts, doors, interaction: [fixtureX, fixtureZ + 0.98] };
  }

  function worldPoint(building, x, z) {
    return [building.x + building.facing * x, building.z + building.facing * z];
  }

  function addToChunk(upgrade, chunk, batch, group, materialLibrary) {
    for (const building of allBuildings.filter(entry => entry.chunk === chunk)) {
      addBuilding(upgrade, building, batch, group, materialLibrary);
    }
  }

  function addBuilding(upgrade, building, batch, group, materialLibrary) {
    const layout = describe(building);
    for (const part of layout.parts) {
      const [x, y, z] = part.at;
      const [wx, wz] = worldPoint(building, x, z);
      const [width, height, depth] = part.size;
      const key = 'v35_' + part.material;
      const material = materialLibrary.get(key, materials[part.material], 0.82, 0.04);
      batch.addBox(key, material, width, height, depth, wx, y, wz);
      if (part.collision) {
        const tag = part.collision === 'Roof' ? 'Col_FloorSlab_V35' : 'Col_V34_Wall_V35_' + part.collision;
        upgrade.regCol(wx, y, wz, width, height, depth, tag);
      }
    }
    const [signX, signZ] = worldPoint(building, 0, building.depth / 2 + 0.18);
    upgrade.addSignboard(group, building.name, [building.subtitle], signX, 2.62, signZ,
      building.facing === 1 ? 0 : Math.PI, '#18282d', '#d4a359', 2.65, 0.65);
    if (!group.userData.v35Landmark) group.userData.v35Landmark = building.id;
    const landmarks = group.userData.campusLandmarks || (group.userData.campusLandmarks = []);
    landmarks.push(building.id);
  }

  return { materials, buildings, newBuildings, allBuildings, describe, worldPoint, addToChunk };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = V35MapModels;
