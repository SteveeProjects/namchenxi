const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('?safe=1', process.env.GAME_URL || 'http://127.0.0.1:3000/').href);
    await page.locator('#v40-understood').waitFor({ timeout: 60000 });

    const map = await page.evaluate(() => {
      cancelAnimationFrame(animFrameId);
      const stream = WorldChunkStreamer;
      const chunks = [
        'chunk_grand_ecological_lake', 'chunk_staff_parking_garage', 'chunk_southwest_maintenance_yard'
      ];
      for (const id of chunks) stream.transitionChunk(stream.chunks[id], true, 'QA');
      scene.updateMatrixWorld(true);
      const visible = object => {
        for (let parent = object; parent; parent = parent.parent) if (!parent.visible) return false;
        return true;
      };
      const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 2);
      const water = [[40, 82], [40, 89], [40, 91], [40, 96], [25, 89]].every(([x, z]) => {
        ray.ray.origin.set(x, 1, z);
        const top = ray.intersectObject(scene, true).find(hit => hit.face?.normal.y > 0.9 && visible(hit.object));
        return top?.object.name === 'V34Batch_waterDeep';
      });
      const wheel = stream.chunks.chunk_staff_parking_garage.group.getObjectByName('V34Batch_rubber');
      wheel.geometry.computeBoundingBox();
      const [sign] = COLLISION_BOXES.filter(box => box.group === 'Col_V51_Sign' && box.minX < -76);
      const blocked = V41Campus.playerStep(-76, 0, -53, -76, -49, 0.34);
      return {
        water, wheelGap: Math.abs(wheel.geometry.boundingBox.min.y), signBase: sign.minY,
        signBlocks: blocked.z < sign.minZ, snapped: Object.values(campusAudit.items).filter(y => y !== null).length
      };
    });
    assert.ok(map.wheelGap < .001, JSON.stringify(map));
    assert.deepEqual({ ...map, wheelGap: 0 }, { water: true, wheelGap: 0, signBase: 0, signBlocks: true, snapped: 46 });

    await page.locator('#v40-understood').tap();
    await page.locator('#v40-mode-mobile').tap();
    await page.locator('#v40-controls-done').tap();
    await page.locator('#btn-start-game').tap();
    const prompt = await page.evaluate(() => {
      cancelAnimationFrame(animFrameId);
      const building = V40World.buildings.find(building => building.id === 'library');
      const player = GameState.player;
      Object.assign(player, { x: building.x - 2.7, y: 0, z: building.z, yaw: -Math.PI / 2 });
      const legacy = document.getElementById('v31-env-interact-btn');
      const button = document.getElementById('btn-touch-interact');
      const action = document.getElementById('btn-touch-item-action');
      const system = TrapAndItemSystem;
      system.selectedItemType = 'DECOY_CAN';
      V34Upgrade.state.extraItems.DECOY_CAN = 2;
      system.syncHUD();
      checkContextualPrompt(true);
      const target = currentInteractTarget?.expItem?.id;
      const observer = new MutationObserver(() => {});
      for (const element of [legacy, button, action]) {
        observer.observe(element, { attributes: true, attributeFilter: ['class', 'disabled'] });
      }
      for (let i = 0; i < 12; i++) {
        V34Upgrade.update(1 / 60, performance.now());
        checkContextualPrompt(true);
        system.syncHUD();
      }
      const flips = observer.takeRecords().length;
      observer.disconnect();
      return { target, flips, interactAvailable: !button.disabled, actionAvailable: !action.disabled };
    });
    assert.deepEqual(prompt, { target: 'v40_library_puzzle', flips: 0, interactAvailable: true, actionAvailable: true });
    await page.locator('#btn-touch-item-action').tap();
    assert.equal(await page.evaluate(() => V34Upgrade.state.extraItems.DECOY_CAN), 1);
    await page.locator('#btn-touch-interact').tap();
    assert.equal(await page.locator('#puzzle-modal').isVisible(), true);
    assert.deepEqual(errors, []);
    console.log('PASS visible lake surface, grounded wheels and sign, item placement and stable touch buttons');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
