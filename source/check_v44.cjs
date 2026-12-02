const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL('?safe=1',process.env.GAME_URL||'http://127.0.0.1:8040/');

async function run() {
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--enable-unsafe-swiftshader']
  });
  try {
    const page=await browser.newPage({viewport:{width:640,height:360},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('namchenxi.sharingNotice.v40','1'));
    await page.goto(url.href,{timeout:120000});
    await page.locator('#v40-share').waitFor();
    await page.evaluate(()=>cancelAnimationFrame(animFrameId));
    const notice=page.locator('#v40-share');
    for(const wording of ['giữ ẩn danh','Codex và Antigravity','tốn khá nhiều thời gian và chi phí']) {
      assert.ok((await notice.textContent()).includes(wording));
    }
    assert.doesNotMatch(await notice.textContent(), /300[.]000|Gemini và ChatGPT/u);
    const sizes=await page.evaluate(()=>{
      const notice=document.querySelector('.v44-notice-body');
      const button=document.getElementById('v40-understood').getBoundingClientRect();
      return {content:notice.clientHeight,scroll:notice.scrollHeight,button:button.bottom};
    });
    assert.ok(sizes.content>=80&&sizes.scroll>sizes.content&&sizes.button<=360);
    await page.locator('#v40-no-share').check();
    await page.locator('#v40-understood').tap();
    await page.reload({timeout:120000});
    await page.locator('#v40-controls').waitFor();
    await page.evaluate(()=>cancelAnimationFrame(animFrameId));
    assert.equal(await notice.isVisible(),false);
    await page.locator('#v40-mode-mobile').tap();
    await page.locator('#v40-controls-done').tap();
    const oldShortcuts='#btn-open-chapters,#chapter-modal,#btn-menu-courtroom-v34,#v32-btn-court,#btn-ending-replay-cutscene';
    assert.equal(await page.locator(oldShortcuts).count(),0);
    assert.equal(await page.evaluate(()=>typeof window.startChapterPreset),'undefined');
    await page.locator('#btn-open-credits-menu').tap();
    assert.match(await page.locator('#credits-modal').textContent(),/Nhóm phát triển ẩn danh/u);
    await page.locator('#btn-close-credits').tap();
    await page.locator('#btn-start-game').tap();
    const result=await page.evaluate(()=>{
      cancelAnimationFrame(animFrameId);
      const p=GameState.player;
      const walk=(x0,z0,x1,z1)=>{
        let position={x:x0,y:0,z:z0};
        const count=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/.045));
        for(let i=1;i<=count;i++){
          const dx=(x1-x0)/count, dz=(z1-z0)/count;
          position=V41Campus.playerStep(position.x,position.y,position.z,position.x+dx,position.z+dz,.34);
        }
        return position;
      };
      const shore=[walk(18,92,23,92),walk(62,92,57,92),walk(18,80,23,80),walk(62,80,57,80)];
      const bridge=walk(18,86,62,86);
      const basinNodes=NAV_GRAPH_NODES.filter(n=>!n.v40Blocked&&V41Campus.inLakeBasin(n.x,n.y,n.z)).length;
      const blockedShortcut=!V42Campus.directWalk({x:18,y:0,z:92},{x:62,y:0,z:92},Infinity);
      Object.assign(p,{x:34,y:0,z:91,lastValidSafePos:null,isHiding:false});
      const recovered=V41Campus.validatePosition(p);
      const safeBank=p.x;
      const a={x:18,y:0,z:92}, b={x:62,y:0,z:92};
      const step=V42Campus.stepToward(a,b);
      const stepValid=step.z<91.8&&V42Campus.directWalk(a,step);
      p.isHiding=true;
      p.noiseLevel=0;
      const nam=GameState.namAI;
      Object.assign(nam,{...a,lastX:a.x,lastZ:a.z,state:'INVESTIGATE',targetX:b.x,targetY:b.y,targetZ:b.z,
        stateTimer:31,_pathTimer:0,_cachedStepTarget:null,_cachedVis:null});
      let waterFrames=0, furthest=nam.x;
      for(let i=0;i<500;i++){
        updateNamAI(.04);
        if(V41Campus.inLakeBasin(nam.x,nam.y,nam.z))waterFrames++;
        furthest=Math.max(furthest,nam.x);
      }
      p.isHiding=false;
      triggerEnding('TRUE_ENDING');
      const ending=V32Overhaul.courtroom.active;
      return {shore,bridge,blockedShortcut,basinNodes,recovered,safeBank,stepValid,step,waterFrames,furthest,ending};
    });
    console.log(JSON.stringify(result));
    assert.ok(result.shore.every((p,i)=>i%2===0?p.x<20:p.x>60));
    assert.ok(result.bridge.x>61.95&&result.blockedShortcut&&result.basinNodes===0);
    assert.ok(result.recovered&&result.safeBank<20);
    assert.ok(result.stepValid,'first navigation step aims toward the footbridge');
    assert.ok(result.waterFrames===0&&result.furthest>60.4,'Nam investigates across the bridge');
    assert.equal(result.ending,true);
    assert.deepEqual(errors,[]);
    console.log('PASS notice, anonymous credits, removed shortcuts, shore barriers, bridge, checkpoint recovery and story ending.');
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
