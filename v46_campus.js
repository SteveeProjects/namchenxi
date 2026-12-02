/* Compact XZ projection for the web campus, with the original mission grid. */
window.V46Campus = (() => {
  const [width,,depth] = V48Reference.plots.grounds.size;
  const {gateWest,gateEast} = V48Reference.plots;
  const gateOpening=Math.round(gateEast.center[0]-gateWest.center[0]+(gateEast.size[0]+gateWest.size[0])/2);
  const {west, east, south, north} = V41Campus.bounds;
  const scaleX = width / (east - west);
  const scaleZ = depth / (north - south);
  const centerZ = (north + south) / 2;
  const gateWidth = gateOpening / scaleX;
  const physicalCamera = new THREE.PerspectiveCamera();
  const aim = new THREE.Vector3(), up = new THREE.Vector3();
  const worldToPhysical=new THREE.Matrix4().makeScale(scaleX,1,scaleZ);
  worldToPhysical.setPosition(0,0,-centerZ*scaleZ);
  const toMetres = (x, z) => ({x: x * scaleX, z: (z - centerZ) * scaleZ});
  const fromMetres = (x,z,position=true) => [x/scaleX,z/scaleZ+(position?centerZ:0)];
  const distance = (dx, dz) => Math.hypot(dx * scaleX, dz * scaleZ);

  function strideScale(dx, dz, y) {
    const length = Math.hypot(dx, dz);
    if (length < .001 || y > .2) return 1;
    return Math.min(1.58, length / distance(dx, dz));
  }

  function syncPhysicalCamera(view) {
    physicalCamera.copy(view, false);
    physicalCamera.position.set(view.position.x * scaleX, view.position.y, (view.position.z - centerZ) * scaleZ);
    aim.set(0, 0, -1).applyQuaternion(view.quaternion);
    aim.set(aim.x * scaleX, aim.y, aim.z * scaleZ).add(physicalCamera.position);
    up.copy(view.up).applyQuaternion(view.quaternion);
    physicalCamera.up.set(up.x * scaleX, up.y, up.z * scaleZ).normalize();
    physicalCamera.lookAt(aim);
    physicalCamera.updateMatrixWorld();
  }

  function viewFrustum(view,frustum,matrix) {
    syncPhysicalCamera(view);
    matrix.multiplyMatrices(physicalCamera.projectionMatrix,physicalCamera.matrixWorldInverse).multiply(worldToPhysical);
    return frustum.setFromProjectionMatrix(matrix);
  }

  function render(renderer, world, view) {
    window.skyDomeMesh?.position.copy(view.position);
    syncPhysicalCamera(view);
    world.scale.set(scaleX, 1, scaleZ);
    world.position.z = -centerZ * scaleZ;
    try {
      renderer.render(world, physicalCamera);
    } finally {
      world.scale.set(1, 1, 1);
      world.position.z = 0;
      // Raycasts and chunk culling query the original grid between draws.
      world.updateMatrixWorld(true);
      view.updateMatrixWorld(true);
    }
  }

  function addGateGardens(batch, materials, gateZ) {
    const stone = materials.get('v46_stone', '#8c8174', .91, 0);
    const hedge = materials.get('v46_hedge', '#4b623a', .91, 0);
    for (const side of [-1, 1]) {
      const x = side * 17, z = gateZ + 4.7;
      batch.addBox('v46Border', stone, 9.6, .26, 1.55, x, .13, z);
      batch.addBox('v46Shrub', hedge, 9.1, .48, 1.16, x, .5, z);
      V34Upgrade.regCol(x, .37, z, 9.6, .74, 1.55, 'Col_V46_GateGarden');
      for (const dx of [-3.4, 3.4]) V34Upgrade.addTropicalTree(batch, x + dx, z, .83);
      V34Upgrade.addStreetLamp(batch, side * 10.2, gateZ + 3.5);
    }
    const roadZ=V48Campus.point('road')[1];
    for (let i=-4; i<=4; i++) {
      const [x]=fromMetres(i*1.5,0,false);
      batch.addBox('v46Crosswalk',materials.mats.trimCream,.75/scaleX,.025,5.2/scaleZ,x,-.017,roadZ);
    }
    // The old road through the entrance is now part of the pedestrian square.
    batch.addBox('v46Square',V34MaterialLibrary.mats.courtyard,88,.12,21.5,0,-.042,-32.75);
  }

  function supportCanopy(world, batch, materials, xs, zs, roofBottom, base=0) {
    const height = roofBottom-base;
    const y = base+height/2;
    for (const x of xs) for (const z of zs) {
      batch.addBox('metal',materials.mats.metal,.22,height,.22,x,y,z);
      batch.addBox('trimCream',materials.mats.trimCream,.36,.12,.36,x,base+.06,z);
      world.regCol(x,y,z,.22,height,.22,'Col_V47_CanopyPost');
    }
  }

  function stadiumOval(group, material, radius, inner, elevation) {
    function trace(path, r) {
      path.moveTo(-12, -r);
      path.lineTo(12, -r);
      path.absarc(12, 0, r, -Math.PI / 2, Math.PI / 2, false);
      path.lineTo(-12, r);
      path.absarc(-12, 0, r, Math.PI / 2, Math.PI * 1.5, false);
      path.closePath();
      return path;
    }
    const shape = trace(new THREE.Shape(), radius);
    if (inner) shape.holes.push(trace(new THREE.Path(), inner));
    const geometry = new THREE.ShapeGeometry(shape, 18);
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'World/V46/Stadium';
    mesh.position.set(-62, elevation, 81);
    group.add(mesh);
  }

  function addStadium(batch, group, materials) {
    const track = materials.get('v46_running_track', '#ab554c', .96, 0);
    const turf = materials.get('v46_sport_grass', '#4c7354', .97, 0);
    const marks = materials.get('v46_field_lines', '#dfd8bb', .88, 0);
    stadiumOval(group, track, 14, 9.35, .037);
    stadiumOval(group, turf, 9.35, 0, .046);
    for (const lane of [9.6, 10.9, 12.2, 13.5]) stadiumOval(group, marks, lane, lane - .095, .051);
    for (const side of [-1,1]) {
      batch.addBox('v46FieldLine', marks, 28,.012,.08,-62,.063,81+side*7.35);
      batch.addBox('v46FieldLine', marks, .08,.012,14.7,-62+side*14,.063,81);
    }
    batch.addBox('v46FieldLine', marks, .08,.012,14.7,-62,.063,81);
    batch.addBox('v46StandSeat', materials.mats.wood, 20,.08,.32,-58,.49,71);
    batch.addBox('v46StandSeat', materials.mats.wood, 20,.08,.32,-58,.94,69.8);
  }

  return {width, depth, gateWidth, toMetres, fromMetres, strideScale, distance, render, viewFrustum, addGateGardens, addStadium, supportCanopy};
})();
