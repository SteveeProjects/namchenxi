const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--enable-unsafe-swiftshader']
  });
  try {
    const page=await browser.newPage({viewport:{width:1024,height:640}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
    page.on('response',response=>{if(response.status()>=400) errors.push(response.url());});
    await page.goto(new URL('?safe=1',process.env.GAME_URL||'http://127.0.0.1:3000/').href);
    await page.locator('#v40-understood').waitFor({timeout:60000});
    const audit=await page.evaluate(()=>{
      cancelAnimationFrame(animFrameId);
      const move=(x,z,xx,zz,r=.34)=>V41Campus.playerStep(x,0,z,xx,zz,r);
      const legacy=COLLISION_BOXES.filter(({group})=>/^(Col_Fence_(South|West|East|North)|Col_GatePillar|Col_V32_Fence|Col_V33_Fence|Col_Fence_V43_Shortcut)/.test(group));
      const mainGate=DOORS_CONFIG.find(d=>d.id==='door_main_escape_gate');
      const innerGates=V34Upgrade.interactables.filter(i=>i.id.startsWith('v39_gate'));
      const sidePaths=[[-91,-63,-88,-63],[88,95,91,95],[-47,39,-44.5,39]];
      const cleared=sidePaths.map(([x,z,xx,zz])=>{
        const moved=move(x,z,xx,zz);
        return Math.hypot(moved.x-xx,moved.z-zz)<.02;
      });
      const perimeter=COLLISION_BOXES.filter(b=>b.group==='Col_Fence_V45_Campus');
      const {north,south,east,west}=V41Campus.bounds;
      const blocked=move(0,south+2,0,south-4);
      const escapes=[[east-3,0,east+6,0],[west+3,0,west-6,0],[11,north-3,11,north+6],
        [11,south+3,11,south-6],[east-2,north-2,east+8,north+8]]
        .map(args=>move(...args)).filter(p=>p.x<=west||p.x>=east||p.z<=south||p.z>=north);
      const door=DOORS_CONFIG.find(d=>d.id==='door_annex_lab');
      const hingeX=door.x+(-door.width/2+.08)*Math.cos(door.rotY);
      const hingeZ=door.z-(-door.width/2+.08)*Math.sin(door.rotY);
      const yaw=door.rotY+V49Architecture.doorAngle;
      const leafHit=V49Architecture.openDoorHit(door,hingeX+.7*Math.cos(yaw),3.6,
        hingeZ-.7*Math.sin(yaw),.34,1.72);
      const guard={x:-7.5,y:0,z:-56.5};
      V41Campus.migratePosition(guard,48);
      const [roof,wing]=['chunk_main_f3','chunk_v40_library'].map(id=>{
        const chunk=WorldChunkStreamer.chunks[id];
        WorldChunkStreamer.transitionChunk(chunk,true,'QA');
        return !!chunk.group.getObjectByName('V49RoofRidge');
      });
      const card=TrapAndItemSystem.pickupMeshes.v34_pk_card_southgate;
      const movesThroughWall=V41Campus.playerStep(-58,0,-3,-47,-3,.34).x>-51;
      return {legacy:legacy.length,innerGates:innerGates.length,cleared,blocked,gateZ:mainGate.z,
        perimeter:perimeter.length,escapes:escapes.length,leaf:leafHit?.overlap,guard,layoutGuard:V48Campus.guard,
        roofs:roof&&wing,card:card.userData.supportChunk,items:Object.values(campusAudit.items).filter(y=>y!==null).length,
        movesThroughWall};
    });
    assert.equal(audit.legacy,0);
    assert.equal(audit.innerGates,0);
    assert.ok(audit.cleared.every(Boolean),JSON.stringify(audit));
    assert.equal(audit.perimeter,5);
    assert.equal(audit.escapes,0);
    assert.ok(audit.blocked.z>audit.gateZ+.5);
    assert.ok(audit.leaf>.35);
    assert.deepEqual(audit.guard,{x:audit.layoutGuard.x+.5,y:0,z:audit.layoutGuard.z-.5});
    assert.equal(audit.card,'chunk_south_avenue_plaza');
    assert.equal(audit.items,46);
    assert.ok(audit.roofs&&!audit.movesThroughWall);
    assert.deepEqual(errors,[]);
    console.log('V49 PASS',JSON.stringify(audit));
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
