// Run against the game served over HTTP, e.g. GAME_URL=http://127.0.0.1:8040/.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 740, height: 390 }, deviceScaleFactor: 2,
      isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36'
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    await page.goto(new URL('?safe=1', process.env.GAME_URL || 'http://127.0.0.1:8040/').href, { waitUntil: 'load' });
    await page.waitForSelector('#v40-understood');
    await page.evaluate(() => cancelAnimationFrame(animFrameId));
    const tap = id => page.locator('#' + id).tap({ timeout: 15000 });
    await tap('v40-understood');
    await tap('v40-mode-mobile');
    await tap('v40-controls-done');
    await tap('btn-start-game');
    await page.evaluate(() => { cancelAnimationFrame(animFrameId); V40Runtime.frame(.3); });
    const result = await page.evaluate(() => {
      const issues = [], summaries = {};
      const check = (condition, label) => { if (!condition) issues.push(label); };
      const p = GameState.player;
      const stream = WorldChunkStreamer;
      const set = (x, y, z) => {
        resetAllTouchAndKeyInputs();
        Object.assign(p, { x, y, z, isCrouching: false, isHiding: false, activeHideSpot: null, lastValidSafePos: null });
      };
      const march = (dx, dz, metres) => {
        p.yaw = p.targetYaw = Math.atan2(dx, dz);
        InputState.joyY = -1;
        for (let i = 0; i < Math.ceil(metres / (p.speedWalk * .035)); i++) updatePlayerAndCamera(.035);
        InputState.joyY = 0;
      };
      check(V40Runtime.canSimulate(), 'mobile gameplay entry');
      for (const [x,z,dx,dz] of [[123,110,1,0],[-123,110,-1,0],[2,123,0,1],[2,-123,0,-1],[123,123,1,1]]) {
        set(x,0,z); march(dx,dz,4);
        check(Math.abs(p.x)<=124.22+1e-5 && Math.abs(p.z)<=124.22+1e-5, 'outer perimeter '+x+','+z);
      }
      set(0,0,-12.6);
      validateAndRecoverPlayerPosition(p);
      Object.assign(p,{x:129,z:131,y:-4});
      check(validateAndRecoverPlayerPosition(p) && p.x===0 && p.z===-12.6, 'out of bounds recovers to previous safe point');
      set(-42,0,-29);
      const stairRoutes = [
        ['main west',-18.5,0,7.5,1,3.7,3.6],
        ['main east',18.5,3.6,7.5,1,3.7,7.2],
        ['annex',-29.3,0,-14.05,-1,3.95,3.6],
        ['west wing',-64.5,0,-23.1,1,6.7,3.6],
        ['east wing',67.8,0,21.05,1,6.7,3.6]
      ];
      summaries.stairs = {};
      for (const [name,x,y,z,dir,dist,targetY] of stairRoutes) {
        set(x,y,z); march(0,dir,dist);
        const up = [p.x,p.y,p.z];
        check(Math.abs(p.y-targetY)<.045, 'stairs up '+name+' '+up.join(','));
        march(0,-dir,dist);
        const down = [p.x,p.y,p.z];
        check(Math.abs(p.y-y)<.07, 'stairs down '+name+' '+down.join(','));
        summaries.stairs[name]={ up, down };
      }
      for (const [x,z] of [[-66.64,-18.6],[65.94,25.6]]) {
        set(x,0,z);
        check(getFloorElevation(x,0,z)===0, 'side of staircase stays at ground level');
      }
      const start = findClosestNavNode(0,0,-12.6);
      summaries.buildings = {};
      for (const b of V40World.buildings) {
        const c=stream.chunks['chunk_v40_'+b.id];
        stream.transitionChunk(c,true,'QA');
        check(c.built && c.group.getObjectByName('V40_Item_'+b.id).visible, 'visible room item '+b.id);
        const plotWalls = COLLISION_BOXES.filter(box => !box.group.includes('V40') && !box.group.startsWith('Col_Floor') &&
          box.maxY>.15 && box.minY<3.4 && box.maxX>b.x-6.3 && box.minX<b.x+6.3 &&
          box.maxZ>b.z-7.15 && box.minZ<b.z+7.15).map(box=>box.group);
        check(plotWalls.length===0, 'new room intersects old object '+b.id+' '+plotWalls.join(','));
        set(b.x,0,b.z+8.4); march(0,-1,4.5);
        check(p.z < b.z+6.7 && p.z>b.z+2.7, 'front entrance '+b.id+' '+p.z);
        set(b.x,0,b.z-5); march(0,-1,4);
        check(p.z>b.z-7, 'closed rear door '+b.id+' '+p.z);
        for (const dir of [-1,1]) {
          set(b.x+dir*7.2,0,b.z+2); march(-dir,0,3);
          check((p.x-b.x)*dir>6, 'side wall '+b.id+' '+p.x);
        }
        const goal = findClosestNavNode(b.x,0,b.z), route=findNavPathBFS(start,goal);
        check(route.at(-1)===goal, 'AI route from main school '+b.id);
        summaries.buildings[b.id]={ center:[b.x,b.z], routeNodes:route.length, plotWalls };
      }
      const lab = V40World.buildings.find(b=>b.id==='lab');
      const fuse = V34Upgrade.interactables.find(i=>i.id==='v40_lab_clue');
      set(fuse.x,0,fuse.z+1.05);
      p.yaw=p.targetYaw=Math.PI;
      stream.updateImmediateForPosition(p.x,p.y,p.z,0,0);
      checkContextualPrompt(true);
      check(currentInteractTarget?.expItem?.id==='v40_lab_clue', 'fuse touchscreen target');
      return { issues, ...summaries, lab:[lab.x,lab.z] };
    });
    console.log(JSON.stringify(result,null,2));
    assert.deepEqual(result.issues,[]);
    await tap('btn-touch-interact');
    assert.equal(await page.locator('#pz-title').textContent(),'Đã lấy cầu chì dự phòng');
    await tap('btn-close-puzzle');
    await page.evaluate(() => V40Runtime.frame(.3));
    assert.equal(await page.evaluate(() => WorldChunkStreamer.chunks.chunk_v40_lab.group.getObjectByName('V40_Item_lab').visible),false);
    await tap('btn-hud-pause');
    await tap('btn-pause-mainmenu');
    await tap('btn-pause-confirm-yes');
    assert.equal(await page.evaluate(() => GameState.inMainMenu),true);
    await tap('btn-continue-game');
    await page.evaluate(() => V40Runtime.frame(.3));
    assert.equal(await page.evaluate(() => V40World.serialize().picked.fuse),true);
    await tap('btn-hud-pause');
    await tap('btn-pause-restart');
    await tap('btn-pause-confirm-yes');
    assert.equal(await page.evaluate(() => V40World.serialize().picked.fuse),undefined);
    const migration = await page.evaluate(() => {
      const cp = SaveManager.loadCheckpoint();
      delete cp.campusLayout;
      Object.assign(cp,{playerX:-108,playerY:0,playerZ:-62.5,collected:{ev_phone:true}});
      localStorage.setItem(SaveManager.checkpointKey, JSON.stringify(cp));
      continueSavedGameSession();
      return [GameState.player.x,GameState.player.z,GameState.collected.ev_phone];
    });
    assert.deepEqual(migration,[-22,-49.5,true]);
    assert.deepEqual(errors,[]);
    console.log('PASS mobile tap, fuse visibility, pause exit/restart and V40 save migration');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
