const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  try {
    const page = await browser.newPage({
      viewport:{width:390,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:2
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status()>=400) errors.push(response.url()); });
    await page.goto(new URL('?safe=1',process.env.GAME_URL || 'http://127.0.0.1:8040/').href);
    await page.locator('#v40-understood').waitFor();
    await page.evaluate(()=>{
      cancelAnimationFrame(animFrameId);
      window.orientationCalls=[];
      document.documentElement.requestFullscreen=()=>{orientationCalls.push('fullscreen');};
      screen.orientation.lock=()=>{orientationCalls.push('lock');};
    });
    await page.locator('#v40-no-share').check();
    await page.locator('#v40-understood').tap();
    await page.locator('#v40-mode-mobile').tap();
    await page.locator('#v45-landscape').tap();
    await page.locator('#v40-controls-done').tap();
    await page.locator('#btn-start-game').tap();
    assert.equal(await page.evaluate(()=>V40Runtime.canSimulate()),true);
    assert.equal(await page.locator('#joystick-zone').isVisible(),true);
    assert.equal(await page.locator('#btn-touch-interact').isVisible(),true);
    assert.deepEqual(await page.evaluate(()=>orientationCalls),[]);

    const cdp=await page.context().newCDPSession(page);
    for(const viewport of [{width:390,height:740},{width:640,height:360},{width:740,height:390}]) {
      await page.setViewportSize(viewport);
      await page.evaluate(()=>ViewportOrientationManager.updateViewportMetrics());
      const details=page.locator('#hud-mission-desc');
      const objective=page.locator('#btn-toggle-quest-card');
      assert.equal(await details.isVisible(),false);
      await objective.tap();
      assert.equal(await details.isVisible(),true);
      await objective.tap();
      assert.equal(await details.isVisible(),false);
      assert.equal(await page.evaluate(()=>V40Runtime.canSimulate()),true,JSON.stringify(await page.evaluate(()=>({
        paused:GameState.paused, running:GameState.running, inModal:GameState.inModal,
        open:[...document.querySelectorAll('.interactive-ui[id$="-modal"]')].filter(e=>e.getClientRects().length).map(e=>e.id)
      }))));
      await page.locator('#btn-hud-pause').tap();
      await page.locator('#btn-pause-settings').tap();
      const scroll=page.locator('.v45-settings-scroll');
      await scroll.evaluate(el=>el.scrollTop=0);
      const rect=await scroll.boundingBox();
      assert.ok(rect.height>100);
      const x=Math.round(rect.x+rect.width*.8), y=Math.round(rect.y+rect.height*.83);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let i=1;i<=10;i++) {
        await cdp.send('Input.dispatchTouchEvent',{
          type:'touchMove',touchPoints:[{x,y:y-Math.round(rect.height*.65*i/10)}]
        });
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(()=>document.querySelector('.v45-settings-scroll').scrollTop>30);
      assert.ok((await page.locator('#btn-resume-game').boundingBox()).y<viewport.height-43);
      await page.locator('#btn-resume-game').tap();
      if(await page.locator('#settings-modal').isVisible()) await page.locator('#btn-resume-game').tap();
      await page.locator('#settings-modal').waitFor({state:'hidden'});
      if(await page.locator('#btn-pause-resume').isVisible()) await page.locator('#btn-pause-resume').tap();
    }
    console.log('PASS mobile HUD on first spawn, preferred orientation without locking, real touch scrolling and Settings close.');

    await page.evaluate(()=>{
      GameState.namAI.state='CHASE';
      SoundEngine.onNamStateTransition('PATROL','CHASE',8);
      V40Runtime.frame(0);
    });
    await page.waitForFunction(()=>SoundEngine.namChaseAudioEl?.currentTime>.025);
    await page.locator('#btn-hud-pause').tap();
    await page.evaluate(()=>{
      V40Runtime.frame(0);
      if (!SoundEngine.namChaseAudioEl.paused || !SoundEngine.namChaseAudioEl.dataset.v40Resume) {
        throw Error('Chase loop was not paused with the menu');
      }
      GameState.namAI.state='SEARCH';
    });
    await page.locator('#btn-pause-resume').tap();
    await page.evaluate(()=>V40Runtime.frame(0));
    assert.ok(await page.evaluate(()=>SoundEngine.namChaseAudioEl.paused &&
      SoundEngine.namChaseAudioEl.currentTime===0 && !SoundEngine.namChaseAudioEl.dataset.v40Resume));
    console.log('PASS real chase audio plays, pauses in the menu and stays stopped after search begins.');

    const map = await page.evaluate(()=>{
      const seed=findClosestNavNode(0,0,-12.6);
      const visited=new Set([seed]), queue=[seed];
      while(queue.length) {
        const n=NAV_GRAPH_NODES[queue.pop()];
        for(const id of n.neighbors) {
          if(visited.has(id)||!V42Campus.edgeAllowed(n.id,id)) continue;
          visited.add(id);
          queue.push(id);
        }
      }
      const near=(x,z)=>[...visited].some(i=>{
        const n=NAV_GRAPH_NODES[i];
        return Math.abs(n.y)<.2 && Math.hypot(n.x-x,n.z-z)<1.5;
      });
      const gate=DOORS_CONFIG.find(d=>d.id==='door_main_escape_gate');
      const bounds=V41Campus.bounds;
      const southwest=V46Campus.toMetres(bounds.west,bounds.south);
      const northeast=V46Campus.toMetres(bounds.east,bounds.north);
      const gap=V46Campus.distance(gate.width,0);
      const posts=COLLISION_BOXES.filter(box=>box.group==='Col_Fence_V45_GatePost');
      const clearAxis=V42Campus.directWalk({x:0,y:0,z:gate.z+2},{x:0,y:0,z:-87},Infinity);
      const closed=!isDoorUnlocked(gate.id);
      const crossing=V41Campus.playerStep(0,0,gate.z+1.25,0,gate.z-4,.34);
      const walls=[[-103,19,-110,19],[103,19,110,19],[67,106,67,112],[70,-103,70,-110]]
        .map(([x,z,xx,zz])=>V41Campus.playerStep(x,0,z,xx,zz,.34));
      const legacy={x:-110,y:0,z:-86,radius:.34};
      V41Campus.migratePosition(legacy,44);
      const oldGreenhouse={x:0,y:0,z:-95};
      V41Campus.migratePosition(oldGreenhouse,45);
      const oldLibrary={x:-28,y:0,z:-37};
      V41Campus.migratePosition(oldLibrary,47);
      const conflicts=V40World.buildings.flatMap(room=>COLLISION_BOXES
        .filter(box=>!box.group.includes('_V40_') && box.maxY>.24 && box.minY<3.55 &&
          box.minX<room.x+6.3 && box.maxX>room.x-6.3 && box.minZ<room.z+7.3 && box.maxZ>room.z-7.3)
        .map(box=>[room.id,box.group]));
      const oldWalls=COLLISION_BOXES.filter(b=>b.group.startsWith('Col_V34_Perimeter') ||
        /^(Col_Fence_South|Col_Fence_East|Col_RearGarden_Fence)/.test(b.group)).length;
      const annexDoor=V41Campus.playerStep(-60.8,0,-30,-63.4,-30,.34);
      const bridgePosts=COLLISION_BOXES.filter(b=>b.group==='Col_V47_CanopyPost' && b.minZ>83 && b.maxZ<89);
      const bridgePickup=TrapAndItemSystem.pickupMeshes.v34_pk_usb_lakebridge;
      const ringY=bridgePickup.position.y+bridgePickup._haloRing.position.y;
      const bridgeGrounded=Math.abs(ringY-campusAudit.items.v34_pk_usb_lakebridge-.009)<.001;
      const bridgeChunk=WorldChunkStreamer.chunks.chunk_grand_ecological_lake;
      assertBridgeOwnership();
      function assertBridgeOwnership() {
        if (bridgePickup.userData.supportChunk!==bridgeChunk?.id || !bridgeChunk.extraProps.includes(bridgePickup)) {
          throw Error('Bridge pickup does not stream with its support');
        }
        WorldChunkStreamer.transitionChunk(bridgeChunk,true,'QA');
        if (!bridgePickup.visible) throw Error('Bridge pickup missing with bridge loaded');
        WorldChunkStreamer.transitionChunk(bridgeChunk,false,'QA');
        if (bridgePickup.visible) throw Error('Bridge pickup visible with bridge unloaded');
      }
      const p=GameState.player, a=GameState.namAI, lab=V40World.buildings[1];
      const waypoint=V42Campus.patrolNear(a,{x:0,y:0,z:-95},0);
      const patrolNear=waypoint && navDistance(waypoint,{x:0,y:0,z:-95})<32;
      const savedAudio=SoundEngine.namChaseAudioEl;
      const fake={dataset:{v40Resume:'1'},paused:false,currentTime:4,pause(){this.paused=true;}};
      SoundEngine.namChaseAudioEl=fake;
      SoundEngine.namChaseLoopActive=true;
      a.state='SEARCH';
      V40Runtime.frame(0);
      const audioStopped=fake.paused && fake.currentTime===0 && !fake.dataset.v40Resume && !SoundEngine.namChaseLoopActive;
      SoundEngine.namChaseAudioEl=savedAudio;
      const sx=lab.x+4.4, sz=lab.z+2.28;
      const outside=[8,8.5,9,9.5,10].map(offset=>({x:lab.x+offset,y:0,z:sz}))
        .find(point=>V42Campus.directWalk(point,point));
      if (!outside) throw Error('No clear test start outside the lab');
      Object.assign(a,{...outside,state:'PATROL'});
      const hears=notifyNamSoundEvent(sx,0,sz,13.5,'PLAYER_SPRINT');
      const heardPoint=hears && a.state==='INVESTIGATE' && a.targetX===sx && a.targetZ===sz;
      const wallCross=V41Campus.playerStep(sx,0,sz,lab.x+8,sz,.34);
      a.yaw=-Math.PI/2;
      Object.assign(p,{x:sx,y:0,z:sz,isHiding:false,noiseLevel:0});
      const visionBlocked=!checkNamVisualDetection(a,p).canSee;
      const detour=V42Campus.stepToward(a,p);
      const canDetour=V42Campus.directWalk(a,detour)&&!detour.waiting;
      const stations=V34Upgrade.interactables.filter(i=>/^v40_(library|lab|gym|admin)_(clue|puzzle|shelf)$/.test(i.id));
      const reachable=stations.map(i=>{
        const nearby=[...visited].map(id=>NAV_GRAPH_NODES[id]).filter(n=>Math.abs(n.y)<.2&&Math.hypot(n.x-i.x,n.z-i.z)<1.65);
        return [i.id,nearby.some(n=>{
          Object.assign(p,{x:n.x,y:n.y,z:n.z});
          return i.canReach(p);
        })];
      });
      p.isHiding=true;
      Object.assign(a,{
        state:'INVESTIGATE',targetX:sx,targetY:0,targetZ:sz,stateTimer:27,
        lastX:a.x,lastZ:a.z,_cachedStepTarget:null
      });
      let closest=Infinity, penetrations=0;
      for(let i=0;i<500;i++){
        updateNamAI(.04);
        const resolved=resolveCharacterCollision(a.x,a.z,.35,false,a.y);
        if(Math.hypot(a.x-resolved.x,a.z-resolved.z)>.008) penetrations++;
        closest=Math.min(closest,Math.hypot(a.x-sx,a.z-sz));
      }
      p.isHiding=false;
      triggerEnding('GOOD_ENDING');
      const gateEnding=CinematicCutsceneSystem.active&&Math.abs(camera.position.z-gate.z)<6;
      return {closed,gate:gate.z,crossing,walls,legacy,seen:visited.size,gateRoute:near(0,gate.z+2),
        southwest,northeast,gap,clearAxis,posts:posts.length,oldLibrary,oldGreenhouse,
        conflicts,oldWalls,annexDoor,bridgePosts:bridgePosts.length,bridgeGrounded,patrolNear,heardPoint,audioStopped,
        research:V37Enhancement.buildings.map(room=>near(room.x,room.z+2)),
        canopy:COLLISION_BOXES.filter(box=>box.group==='Col_V46_NorthWalkPost').length,
        rooms:V38World.rooms.map(r=>near(r.x,r.z+2)),readyItems:Object.values(campusAudit.items).filter(y=>y!==null).length,
        failedItems:Object.entries(campusAudit.items).filter(([,y])=>y===null).map(([id])=>id),
        wallCross,wallLimit:lab.x+5.55,visionBlocked,canDetour,reachable,closest,penetrations,gateEnding};
    });
    console.log(JSON.stringify(map));
    assert.ok(map.closed&&map.gateRoute&&map.crossing.z>map.gate+.49);
    assert.deepEqual(map.southwest,{x:-70,z:-60});
    assert.deepEqual(map.northeast,{x:70,z:60});
    assert.ok(Math.abs(map.gap-11)<.001);
    assert.ok(map.posts===2&&map.canopy>=8&&map.clearAxis);
    assert.ok(map.oldGreenhouse.x===32&&map.oldLibrary.x===-57);
    assert.deepEqual(map.conflicts,[]);
    assert.equal(map.oldWalls,0);
    assert.ok(map.annexDoor.x < -63);
    assert.ok(map.bridgePosts===4&&map.bridgeGrounded);
    assert.ok(map.patrolNear&&map.heardPoint&&map.audioStopped);
    assert.ok(map.research.every(Boolean));
    assert.ok(map.walls.every(p=>p.x>-104&&p.x<104&&p.z>-104&&p.z<108));
    assert.deepEqual(map.legacy,{x:-46,y:0,z:-82.4,radius:.34});
    assert.ok(map.rooms.every(Boolean));
    assert.equal(map.readyItems,46);
    assert.ok(map.wallCross.x<map.wallLimit&&map.visionBlocked&&map.canDetour);
    assert.ok(map.reachable.every(([,yes])=>yes));
    assert.ok(map.closest<1.15&&map.penetrations===0&&map.gateEnding);
    assert.deepEqual(errors,[]);
    console.log('PASS gate, walls, campus routes, old positions, item support, puzzle access, Nam vision and detour.');
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
