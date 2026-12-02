const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function check(browser, device, options) {
  const page=await browser.newPage(options);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url()+': '+r.status());});
  try {
    await page.goto(new URL('?safe=1',process.env.GAME_URL||'http://127.0.0.1:3000/').href);
    await page.locator('#v40-understood').waitFor({timeout:45000});
    await page.evaluate(()=>cancelAnimationFrame(animFrameId));
    await page.locator('#v40-understood').click();
    await page.locator('#v40-mode-'+device).click();
    if(device==='mobile') await page.locator('#v45-landscape').click();
    await page.locator('#v40-controls-done').click();
    await page.locator('#btn-start-game').click();
    const result=await page.evaluate(()=>{
      const pickups=[
        ...Object.values(TrapAndItemSystem.pickupMeshes),
        ...Object.values(evidenceMeshes).map(e=>e.group),
        ...Object.values(V32Overhaul.evidenceMeshes), ...Object.values(V32Overhaul.secretMeshes)
      ];
      function gap(mesh) {
        const bounds=new THREE.Box3();
        mesh.updateWorldMatrix(true,true);
        mesh.traverse(o=>{
          if(!o.isMesh||o===mesh._haloRing||o.geometry.type==='OctahedronGeometry'&&o!==mesh) return;
          if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
        });
        return bounds.min.y-mesh.userData.supportY;
      }
      const placed=pickups.filter(o=>Math.abs(gap(o)-.006)<.001);
      const width=V46Campus.width, depth=V46Campus.depth;
      const [,courtZ]=V48Campus.point('fountain');
      const blocked=V41Campus.playerStep(0,0,courtZ-8,0,courtZ+8,.34);
      const side=V41Campus.playerStep(-9,0,courtZ-8,-9,courtZ+8,.34);
      const start={x:0,y:2.2,z:-94};
      WorldChunkStreamer.updateImmediateForPosition(start.x,0,start.z,0,0);
      updatePooledPointLights(start.x,0,start.z,true);
      anMeshGroup.visible=false;
      camera.position.set(start.x,start.y,start.z);
      camera.lookAt(0,1.6,-37);
      skyDomeMesh.position.set(start.x,0,start.z);
      const measure=mode=>{
        SaveManager.data.skyMode=mode;
        TimeOfDaySystem.update(0);
        V46Campus.render(renderer,scene,camera);
        const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
        const regionHeight=Math.floor(h*.13), regionWidth=Math.floor(w*.45);
        const pixels=new Uint8Array(regionWidth*regionHeight*4);
        gl.readPixels(Math.floor(w*.275),Math.floor(h*.35),regionWidth,regionHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let total=0;
        for(let i=0;i<pixels.length;i+=4) total+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
        return {luma:total/(pixels.length/4),ambient:ambientLight.intensity,hemi:hemiLight.intensity,
          key:dirLight.intensity,daylight:1-skyDomeMesh.material.uniforms.night.value,drawCalls:renderer.info.render.calls};
      };
      const day=measure('daylight'), twilight=measure('twilight'), night=measure('night');
      V34Upgrade.blackoutTimer=6;
      const darkPower=measure('night');
      V34Upgrade.blackoutTimer=0;
      return {width,depth,pickupCount:pickups.length,placed:placed.length,clipped:campusAudit.clipped,
        courtZ,blocked,side,day,twilight,night,darkPower};
    });
    console.log(device, JSON.stringify(result));
    assert.deepEqual([result.width,result.depth],[140,120]);
    assert.equal(result.pickupCount,46);
    assert.equal(result.placed,result.pickupCount);
    assert.ok(result.clipped>1000);
    assert.ok(result.blocked.z<result.courtZ-6 && result.side.z>result.courtZ+7.98);
    assert.ok(result.day.luma>result.twilight.luma && result.twilight.luma>result.night.luma);
    assert.ok(result.day.luma>1.9*result.night.luma);
    assert.ok(result.day.ambient>result.night.ambient*4 && result.day.hemi>result.night.hemi*2);
    assert.ok(result.night.key<.2 && result.night.daylight<.01 && result.darkPower.ambient<result.night.ambient);
    assert.deepEqual(errors,[]);
  } finally {
    await page.close();
  }
}

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--enable-unsafe-swiftshader']
  });
  try {
    await check(browser,'pc',{viewport:{width:960,height:600}});
    await check(browser,'mobile',{viewport:{width:390,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
