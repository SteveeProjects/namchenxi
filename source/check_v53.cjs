const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({viewport: {width: 414, height: 772}, isMobile:true, hasTouch:true});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if(message.type()==='error') errors.push(message.text()); });
    await page.goto(new URL('?safe=1', process.env.GAME_URL || 'http://127.0.0.1:3000/').href);
    await page.locator('#v40-understood').waitFor({timeout:90000});
    const map=await page.evaluate(()=>{
      cancelAnimationFrame(animFrameId);
      const clues=[...V33_CLUES.map(clue=>[clue,V33Upgrade]),...V34_CLUES.map(clue=>[clue,V34Upgrade])];
      const problems=[];
      const heights={};
      for(const [clue,upgrade] of clues) {
        const model=upgrade.clueMeshes[clue.id], bounds=new THREE.Box3();
        model.updateWorldMatrix(true,true);
        model.traverse(mesh=>{
          if (!mesh.isMesh || mesh===model._haloRing) return;
          mesh.geometry.computeBoundingBox();
          bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
        });
        const hasSupport=model.userData.placed && Math.abs(bounds.min.y-model.userData.supportY-.006)<.001;
        if(!hasSupport) problems.push(clue.id);
        const interaction=upgrade.interactables.find(it=>it.id.endsWith(clue.id));
        if(interaction.x!==clue.x || interaction.z!==clue.z) problems.push(clue.id+' target');
        heights[clue.id]=model.userData.supportY;
      }
      const light=['dusk','sunset','twilight'].map(mode=>{
        SaveManager.data.skyMode=mode;
        TimeOfDaySystem.update(0);
        V46Campus.render(renderer,scene,camera);
        return [TimeOfDaySystem.progress,dirLight.intensity,skyDomeMesh.material.uniforms.dusk.value];
      });
      const bikes=COLLISION_BOXES.filter(box=>box.group==='Col_V53_ParkedBike');
      const ring=COLLISION_BOXES.find(box=>box.group==='Col_V53_LifeRingStand');
      const items=Object.values(campusAudit.items).filter(y=>y!==null).length;
      return {problems,heights,light,bikes:bikes.length,ring:!!ring,items};
    });
    console.log(JSON.stringify(map));
    assert.deepEqual(map.problems,[]);
    assert.equal(Object.keys(map.heights).length,18);
    for(const id of ['v33_photocopy_sheet','v33_classroom_diary']) {
      assert.ok(Math.abs(map.heights[id]-.775)<.01, `${id} should sit on the desk`);
    }
    assert.ok(Math.abs(map.heights.v34_cl_lake_boathouse-.07)<.002);
    assert.ok(Math.abs(map.heights.v34_cl_guard_register-.77)<.01);
    assert.ok(map.light[0][1]>map.light[1][1] && map.light[1][1]>map.light[2][1]);
    assert.ok(map.light[1][2]>map.light[0][2] && map.light[1][2]>map.light[2][2]);
    assert.equal(map.bikes,4);
    assert.ok(map.ring);
    assert.equal(map.items,46);

    const tap=selector=>page.locator(selector).tap();
    for(const id of ['v40-understood','v40-mode-mobile','v40-controls-done','btn-start-game']) await tap('#'+id);
    await page.evaluate(()=>{
      cancelAnimationFrame(animFrameId);
      V34Upgrade.openMicrofilmReader();
    });
    assert.match(await page.locator('#v31-modal-body').textContent(),/chưa có điện/);
    assert.doesNotMatch(await page.locator('#v31-modal-body').textContent(),/1079/);
    await tap('#v31-modal-close');
    await page.evaluate(()=>V34Upgrade.openEast120VPuzzle());
    for(const id of ['s50','s40','s30']) await tap('#v34-sw-'+id);
    await tap('#v31-modal-close');
    await page.evaluate(()=>V34Upgrade.openWaterPressurePuzzle());
    await tap('#v34-wv-0');
    await tap('#v31-modal-close');
    await page.evaluate(()=>{
      const saved=JSON.parse(localStorage.getItem(SaveManager.checkpointKey));
      V34Upgrade.resetRunState();
      V34Upgrade.restoreState(saved.v34State);
      V34Upgrade.openMicrofilmReader();
    });
    assert.match(await page.locator('#v31-modal-body').textContent(),/1079/);
    const progress=await page.evaluate(()=>V34Upgrade.serializeState().puzzles);
    assert.ok(progress.water_pressure && progress.east_power_120v && progress.library_microfilm);
    await tap('#v31-modal-close');
    await page.evaluate(()=>V34Upgrade.openBunkerDoorModal());
    await page.fill('#v34-bunker-pin','0000');
    await tap('#v34-bunker-btn');
    assert.match(await page.locator('#v34-bunker-feedback').textContent(),/chưa đúng/);
    await page.fill('#v34-bunker-pin','1079');
    await page.locator('#v34-bunker-pin').press('Enter');
    assert.ok(await page.evaluate(()=>V34Upgrade.serializeState().unlockedDoors.v34_door_bunker_blast));
    await tap('#v31-modal-close');
    await page.evaluate(()=>{
      V40World.restore({schema:40, read:{admin:true}, cameraSequence:[2,1,1], alarmOff:true});
      V40World.admin();
    });
    await tap('#v40-camera-3');
    await tap('#v40-camera-clear');
    for(const i of [2,1,3]) await tap('#v40-camera-'+i);
    await tap('#v40-alarm-off');
    await tap('#v40-admin-fuse-10');
    assert.ok(await page.evaluate(()=>V40World.serialize().solved.admin));
    assert.deepEqual(errors,[]);
    console.log('PASS clue supports, sunset profile, touch switches, persisted puzzle progress, bunker PIN and camera recovery');
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
