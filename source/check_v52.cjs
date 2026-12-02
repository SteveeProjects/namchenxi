const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(new URL('?safe=1', process.env.GAME_URL || 'http://127.0.0.1:3000/').href);
    await page.locator('#v40-understood').waitFor({ timeout: 90000 });
    const map = await page.evaluate(() => {
      cancelAnimationFrame(animFrameId);
      const rooms = V38World.rooms;
      const walk = (x, z, nextX, nextZ) => V41Campus.playerStep(x, 0, z, nextX, nextZ, .34);
      const edgesClear = [-95, 95].every(x => [-88, -38, 12, 62].every(z => {
        const end = walk(x, z - 3.8, x, z + 3.8);
        return end.z > z + 3.75;
      }));
      const stadium = findClosestNavNode(-51, 0, 64.7);
      const lakeside = findClosestNavNode(62, 0, 86);
      const northPath = findNavPathBFS(stadium, lakeside);
      const stations = rooms.map(room => {
        const it = V34Upgrade.interactables.find(item => item.id === room.id);
        const p = resolveCharacterCollision(it.x, it.z, .34, true, 0);
        const node = findClosestNavNode(p.x, p.y, p.z);
        return Math.hypot(p.x-it.x,p.z-it.z)<.09 && findNavPathBFS(stadium,node).at(-1)===node;
      });
      const evidenceOnDesks = ['ev_sports_field_log', 'ev_lake_pavilion_usb']
        .map(id => Math.abs(campusAudit.items[id] - .77) < .005);
      const yardAssets = V43Campus.footprints.filter(
        prop => prop.z > -75 && prop.z < -35 && Math.abs(prop.x) < 38
      );
      const oldStationSave = { x: -94, y: 0, z: -88 };
      V41Campus.migratePosition(oldStationSave, 49);
      return {
        edgesClear, stations, evidenceOnDesks, yardCount: yardAssets.length,
        yardKinds: [...new Set(yardAssets.map(prop => prop.kind))],
        linked: northPath.length>3 && northPath.at(-1)===lakeside,
        railBlocks: walk(40, 103, 40, 94).z > 100,
        openCorridor: [-17.5,17.5].every(x=>walk(x,52,x,64).z>63.95),
        corridorWalls: walk(12,52,12,57).z<54,
        perimeterBlocks: walk(-98, 5, -113, 5).x > -104,
        oldStationSave, duplicateSolids: COLLISION_BOXES.filter(b => /^Col_(Soccer|Lake_)/.test(b.group)).length,
        items: Object.values(campusAudit.items).filter(y => y !== null).length
      };
    });
    console.log(JSON.stringify(map));
    assert.ok(map.edgesClear && map.linked && map.railBlocks && map.perimeterBlocks && map.openCorridor && map.corridorWalls);
    assert.ok(map.stations.every(Boolean) && map.evidenceOnDesks.every(Boolean));
    assert.ok(map.yardCount>=20 && ['tree','flowerbed','lamp','bench'].every(kind=>map.yardKinds.includes(kind)));
    assert.deepEqual(map.oldStationSave, { x: -46, y: 0, z: -82.4 });
    assert.equal(map.duplicateSolids, 0);
    assert.equal(map.items, 46);

    await page.locator('#v40-understood').click();
    await page.locator('#v40-mode-pc').click();
    await page.locator('#v40-controls-done').click();
    await page.locator('#btn-start-game').click();
    for (const [index,answer] of [1,2,0,2,1,2,0,2].entries()) {
      const target = await page.evaluate(index => {
        cancelAnimationFrame(animFrameId);
        const room = V38World.rooms[index];
        const item = V34Upgrade.interactables.find(entry => entry.id === room.id);
        Object.assign(GameState.player,{x:item.x,y:0,z:item.z,yaw:0,isHiding:false});
        checkContextualPrompt(true);
        return currentInteractTarget?.expItem?.id;
      },index);
      assert.equal(target,'v38_room_'+index);
      await page.keyboard.press('KeyE');
      await page.locator('#pz-body button').nth(answer).click();
      await page.locator('#btn-close-puzzle').click();
      await page.waitForTimeout(230);
    }
    assert.equal(await page.evaluate(()=>Object.keys(V38World.serialize().solved).length),8);
    const gameplay = await page.evaluate(() => {
      const player = GameState.player;
      const ai = GameState.namAI;
      const picks = V39Systems.serialize().tasks;
      for (const i of picks) {
        const console = V34Upgrade.interactables.find(entry=>entry.id==='v39_console_'+i);
        Object.assign(player,{x:console.x,y:0,z:console.z});
        V39Systems.collectRecord(i);
      }
      V39Systems.deliver();
      const saved = JSON.parse(localStorage.getItem(SaveManager.checkpointKey));
      PuzzleSystem.closeModal();
      Object.assign(ai,{x:17.5,y:0,z:52,yaw:0,state:'PATROL',lastX:17.5,lastZ:52,_cachedStepTarget:null});
      Object.assign(player,{x:0,y:0,z:-40,isHiding:true,noiseLevel:0});
      const heard = notifyNamSoundEvent(17.5,0,65,32,'QA_NORTH_WALK');
      let farthest=ai.z;
      for (let i=0;i<180;i++) {
        V42Campus.tick(.04);
        updateNamAI(.04);
        farthest=Math.max(farthest,ai.z);
      }
      return {delivered:saved?.v39State?.delivered===true, heard, crossed:farthest>64};
    });
    assert.deepEqual(gameplay,{delivered:true,heard:true,crossed:true});
    assert.deepEqual(errors,[]);
    console.log('PASS relocated puzzle stations, north route, grounded evidence and collision');
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
