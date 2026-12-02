const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = new URL(process.env.GAME_URL || 'http://127.0.0.1:8040/');

async function verifyCampus(browser) {
  const page = await browser.newPage({
    viewport:{width:844,height:390},
    isMobile:true, hasTouch:true, deviceScaleFactor:3,
    userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 Version/15.0 Mobile Safari/604.1'
  });
  const errors=[];
  page.on('pageerror', error=>errors.push(error.message));
  await page.addInitScript(() => {
    Array.prototype.at=undefined;
    Element.prototype.replaceChildren=undefined;
    Object.defineProperty(window,'visualViewport',{value:undefined,configurable:true});
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type==='webgl2' ? null : original.call(this,type,...args);
    };
  });
  await page.goto(url.href,{timeout:120000});
  await page.waitForSelector('#v40-understood',{timeout:120000});
  await page.evaluate(() => {
    cancelAnimationFrame(animFrameId);
    for(const id of ['v40-understood','v40-controls-done','btn-start-game'])document.getElementById(id).click();
  });
  const results = await page.evaluate(() => {
    cancelAnimationFrame(animFrameId);
    const p = GameState.player;
    Object.assign(p,{x:17.5,y:0,z:96,lastValidSafePos:null,yaw:0,targetYaw:0});
    resetAllTouchAndKeyInputs();
    InputState.joyY=-1;
    for(let i=0;i<130;i++)updatePlayerAndCamera(.026);
    InputState.joyY=0;
    const north=[p.x,p.z];
    const stream=WorldChunkStreamer;
    const start=findClosestNavNode(0,0,-12.6);
    const routes=V38World.rooms.map(r=>{
      const goal=findClosestNavNode(r.x,0,r.z+2);
      return [r.id,findNavPathBFS(start,goal).at(-1)===goal];
    });
    const lanes=V43Campus.routes.map(r=>[r.id,r.points.slice(1).every(([x,z],i)=>{
      const [sx,sz]=r.points[i];
      return V42Campus.staticWalkable({x:sx,y:0,z:sz},{x,y:0,z});
    })]);
    const seed={x:15.6,y:0,z:100.85,yaw:Math.PI};
    let a={...seed};
    let blocked=0;
    let sideTravel=0;
    for(let i=0;i<36;i++){
      const next=V43Campus.steer(a,{x:15.6,y:0,z:98.3},2.6,.04);
      if(next.blocked)blocked++;
      a={...a,...next};
      sideTravel=Math.max(sideTravel,Math.abs(a.x-seed.x));
    }
    const freePassage=V42Campus.directWalk({x:-91,y:0,z:-63},{x:-88,y:0,z:-63});
    const room=EVIDENCE_DB.find(e=>e.id==='ev_phone');
    Object.assign(p,{x:room.pos.x,y:0,z:room.pos.z});
    stream.updateImmediateForPosition(p.x,p.y,p.z,0,0);
    const itemShown=evidenceMeshes.ev_phone.group.visible;
    Object.assign(GameState.namAI,{x:-102,y:0,z:109,targetX:-102,targetY:0,targetZ:109});
    stream.updateImmediateForPosition(-102,0,109,0,0);
    const itemHidden=!evidenceMeshes.ev_phone.group.visible;
    const fixtureChunks=stream.chunkOrder.filter(id=>id.startsWith('v43_campus_'));
    const nearby=V43Campus.nearbyChunkIds(-102,109,25);
    const obsolete=stream.chunks[fixtureChunks.find(id=>!nearby.has(id)&&!stream.chunks[id].loaded)];
    obsolete.state='QUEUED';
    stream.pendingQueue.push({chunk:obsolete,load:true,priority:50});
    stream._lastEvalMs=-Infinity;
    stream.update(-102,0,109,0,0);
    const cancelled=!obsolete.loaded&&obsolete.state==='UNLOADED'&&!stream.pendingQueue.some(q=>q.chunk===obsolete);
    return {
      profile:window.__V43_WEBGL_PROFILE, controls:document.body.classList.contains('v29-mobile-mode'),
      north,routes,lanes,blocked,sideTravel,steered:[a.x,a.z],freePassage,itemShown,itemHidden,
      sectors:fixtureChunks.length,nearby:nearby.size,total:stream.chunkOrder.length,fixtures:V43Campus.footprints.length,cancelled
    };
  });
  console.log(JSON.stringify(results));
  assert.deepEqual(errors,[]);
  assert.equal(results.profile,'webgl');
  assert.equal(results.controls,true);
  assert.ok(results.north[1]>100.5,'walk through north opening');
  assert.ok(results.routes.every(([,connected])=>connected),'all eight practice rooms reachable');
  assert.ok(results.lanes.filter(([id])=>!['west','east'].includes(id)).every(([,clear])=>clear),'open lanes clear');
  assert.ok(results.blocked>0&&results.sideTravel>.25&&results.steered[1]<99.1,'steering senses and skirts a wall');
  assert.equal(results.freePassage,true);
  assert.ok(results.itemShown&&results.itemHidden);
  assert.ok(results.sectors>=16&&results.fixtures>=36&&results.nearby<results.total/2);
  assert.equal(results.cancelled,true);
  if(process.env.CAMPUS_MESH_DUMP){
    const data = await page.evaluate(() => Object.values(WorldChunkStreamer.chunks)
      .filter(c=>c.id.startsWith('v43_campus_'))
      .map(c=>({name:c.id,meshes:c.group.children.filter(o=>o.isMesh&&!o.material.map).map(o=>({
        name:o.name,color:o.material.color.getHexString(),vertices:Array.from(o.geometry.attributes.position.array),
        indices:Array.from(o.geometry.index.array)
      }))})));
    fs.writeFileSync(process.env.CAMPUS_MESH_DUMP,JSON.stringify(data));
  }
  await page.close();
}

async function verifyDesktopGPU(browser) {
  const page=await browser.newPage({viewport:{width:1024,height:650}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url.href,{timeout:120000});
  await page.waitForSelector('#v40-understood',{timeout:120000});
  assert.equal(await page.evaluate(()=>window.__V43_WEBGL_PROFILE),'webgl2');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS desktop WebGL 2 startup.');
}

async function verifyNoGPU(browser) {
  const page = await browser.newPage({viewport:{width:740,height:390}});
  await page.addInitScript(() => {
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type.startsWith('webgl') ? null : original.call(this,type,...args);
    };
  });
  await page.goto(url.href,{timeout:120000});
  await page.locator('#webgl-error-overlay').waitFor({state:'visible'});
  await Promise.all([
    page.waitForURL(address=>address.searchParams.get('safe')==='1'),
    page.locator('#btn-webgl-safemode').click()
  ]);
  await page.locator('#webgl-error-overlay').waitFor({state:'visible'});
  console.log('PASS WebGL failure exposes and runs the Safe Mode recovery action.');
  await page.close();
}

async function verifyTouchDesktopUserAgent(browser) {
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,
    userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/16.0 Safari/605.1.15'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'maxTouchPoints',{value:5});
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError');}});
  });
  await page.goto(url.href,{timeout:120000});
  await page.waitForSelector('#v40-understood',{timeout:120000});
  const info=await page.evaluate(()=>{
    for(const id of ['v40-understood','v40-controls-done','btn-start-game'])document.getElementById(id).click();
    cancelAnimationFrame(animFrameId);
    return {mobile:document.body.classList.contains('v29-mobile-mode'),low:SaveManager.data.graphics==='low',running:GameState.running};
  });
  assert.deepEqual(info,{mobile:true,low:true,running:true});
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS iPad-style desktop user agent and restricted storage boot.');
}

(async () => {
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--enable-unsafe-swiftshader']
  });
  try {
    await verifyCampus(browser);
    await verifyDesktopGPU(browser);
    await verifyNoGPU(browser);
    await verifyTouchDesktopUserAgent(browser);
    console.log('PASS campus connectivity, streaming, steering, gate LOS and compatibility.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
