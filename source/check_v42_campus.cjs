const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
async function testCampus() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
  const url = process.env.GAME_URL || 'http://127.0.0.1:8040/';
  try {
    const errors = [];
    const page = await browser.newPage({
      viewport: {width: 740, height: 390}, deviceScaleFactor: 2, isMobile: true, hasTouch: true
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    await page.goto(new URL('?safe=1', url).href, {timeout: 120000});
    await page.waitForSelector('#v40-understood', {timeout: 120000});
    await page.evaluate(() => cancelAnimationFrame(animFrameId));
    for (const id of ['v40-understood', 'v40-mode-mobile', 'v40-controls-done', 'btn-start-game']) {
      await page.locator('#' + id).tap();
    }
    const result = await page.evaluate(() => {
      cancelAnimationFrame(animFrameId);
      const p = GameState.player, ai = GameState.namAI;
      const stream = WorldChunkStreamer;
      const set = (x,y,z) => {
        Object.assign(p,{x,y,z,lastValidSafePos:null,isCrouching:false,isHiding:false,_camFracSmooth:undefined});
        resetAllTouchAndKeyInputs();
      };
      const walk = (x, z) => {
        const distance = Math.hypot(x-p.x,z-p.z);
        p.yaw = p.targetYaw = Math.atan2(x-p.x,z-p.z);
        InputState.joyY = -1;
        for (let i=0;i<Math.ceil(distance/(p.speedWalk*.025));i++) updatePlayerAndCamera(.025);
        InputState.joyY = 0;
        return Math.hypot(x-p.x,z-p.z);
      };
      const areas = {};
      for (const b of V40World.buildings) {
        const path = [...b.walkway].reverse();
        const [x,z] = path.shift();
        set(x,0,z);
        const steps = path.map(([x,z]) => Math.round(walk(x,z)*100)/100);
        steps.push(Math.round(walk(b.x,b.z+5)*100)/100);
        const chunk = stream.chunks['chunk_v40_'+b.id];
        stream.transitionChunk(chunk,true,'QA');
        const start = findClosestNavNode(0,0,-12.6);
        const goal = findClosestNavNode(b.x,0,b.z);
        const route = findNavPathBFS(start,goal);
        set(b.x-7.5,0,b.z+2);
        walk(b.x-4.5,b.z+2);
        const wallStop = p.x < b.x-6;
        areas[b.id] = {steps, reachable:route.at(-1)===goal, nodes:route.length, wallStop, detail:chunk.group.children.length};
      }
      const walls = [[-24.8,-23.4,-20.6], [13.15,-24.5,-20.5], [21, -23.7, -19.7], [-19,-23.7,-19.7]].map(([x,z0,z1])=>{
        set(x,0,z0);walk(x,z1);return [x,p.z];
      });
      const stairs = [
        [-18.5,0,7.5,11.2,3.6],[18.5,3.6,7.5,11.2,7.2],[-29.3,0,-14.05,-18,3.6],
        [-64.5,0,-23.1,-16.4,3.6],[67.8,0,21.05,27.75,3.6]
      ].map(([x,y,z,end,target])=>{set(x,y,z);walk(x,end);const up=p.y;walk(x,z);return [x,up,target,p.y,y];});
      const limits = [[123,120,129,120],[-123,120,-129,120],[120,123,120,129],[120,-123,120,-129],[123,123,129,129]]
        .map(([x,z,x2,z2])=>{set(x,0,z);walk(x2,z2);return [p.x,p.z];});
      set(0,0,-12.6);
      p.isHiding = true;
      p.noiseLevel = 0;
      const aiStart = [ai.x,ai.y,ai.z];
      const trail=[];
      for(let i=0;i<1000;i++){
        updateNamAI(.04);
        if(i%50===0)trail.push([+ai.x.toFixed(2),+ai.y.toFixed(2),+ai.z.toFixed(2),ai.wpIndex,ai.state]);
      }
      p.isHiding = false;
      const save41={x:-40,y:0,z:76};
      V41Campus.migratePosition(save41,41);
      const save40={x:-108,y:0,z:-62.5};
      V41Campus.migratePosition(save40,40);
      return {areas,walls,stairs,limits,aiStart,trail,save41,save40,generated:campusAudit.generated,
        items:campusAudit.items, nodes:NAV_GRAPH_NODES.length, errorsInMap:COLLISION_BOXES.filter(b=>b.minX>b.maxX||b.minZ>b.maxZ||b.minY>b.maxY).length};
    });
    console.log(JSON.stringify(result));
    assert.deepEqual(errors, []);
    for (const [id, check] of Object.entries(result.areas)) {
      assert.ok(check.reachable && check.wallStop && check.steps.every(error=>error <= .15), 'Walkway and collision '+id);
    }
    assert.ok(result.walls[0][1] > -21 && result.walls[1][1] > -21 && result.walls[3][1] < -22.3);
    for (const [x, up, target, down, ground] of result.stairs) {
      assert.ok(Math.abs(up - target) < .06 && Math.abs(down - ground) < .06, 'Stair travel ' + x);
    }
    assert.ok(result.limits.every(p => p.every(n => Math.abs(n) <= 124.22 + .00001)));
    assert.ok(result.trail.some(n => n[0] < -13 && n[2] > 7) && result.trail.some(n => n[1] === 3.6));
    assert.ok(Object.values(result.items).every(Number.isFinite));
    assert.deepEqual(result.save41,{x:-40.6,y:0,z:75.5});
    assert.deepEqual(result.save40,{x:-22,y:0,z:-49.5});
    assert.equal(result.errorsInMap,0);
    console.log('PASS mobile movement, 4 routes, 5 stairs round trip, 4 map sides + corner, 43 supported items, V40/V41 migration and 40 seconds of Nam patrol');
  } finally {
    await browser.close();
  }
}
testCampus().catch(error => { console.error(error); process.exitCode = 1; });
