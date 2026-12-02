const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

async function run() {
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--enable-unsafe-swiftshader']
  });
  try {
    const page=await browser.newPage({viewport:{width:390,height:740},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(new URL('?safe=1',process.env.GAME_URL||'http://127.0.0.1:3000/').href);
    await page.locator('#v40-understood').waitFor({timeout:60000});
    const result=await page.evaluate(()=>{
      cancelAnimationFrame(animFrameId);
      const stream=WorldChunkStreamer;
      const transition=(id,load)=>stream.transitionChunk(stream.chunks[id],load,'QA');
      const seatSecret=V32Overhaul.secretMeshes.sec_dang_bikes;
      const actualOwner=V43Campus.supportChunk(seatSecret);
      const supportOwner=seatSecret.userData.supportChunk;
      const visible=o=>{
        for(let parent=o;parent;parent=parent.parent) if(!parent.visible) return false;
        return true;
      };
      transition(actualOwner,true);
      const secretShown=visible(seatSecret);
      transition(actualOwner,false);
      const secretHidden=!visible(seatSecret);
      // Inspect the rendered triangle at a seam with independently streamed owners.
      const seams=[];
      scene.traverse(o=>{
        if(o.userData.seamBlockers?.length===1&&V43Campus.supportChunk(o)) seams.push(o);
      });
      let seamCases=0;
      const sample=seams.slice().sort((a,b)=>b.geometry.index.count-a.geometry.index.count).slice(0,20);
      for(const mesh of sample) {
        const owner=V43Campus.supportChunk(mesh), [neighbor]=mesh.userData.seamBlockers;
        const pos=mesh.geometry.attributes.position;
        const ids=mesh.geometry.index.array;
        const pa=new THREE.Vector3().fromBufferAttribute(pos,ids[0]).applyMatrix4(mesh.matrixWorld);
        const pb=new THREE.Vector3().fromBufferAttribute(pos,ids[1]).applyMatrix4(mesh.matrixWorld);
        const pc=new THREE.Vector3().fromBufferAttribute(pos,ids[2]).applyMatrix4(mesh.matrixWorld);
        const normal=pb.clone().sub(pa).cross(pc.clone().sub(pa)).normalize();
        const point=pa.add(pb).add(pc).divideScalar(3);
        const ray=new THREE.Raycaster(point.clone().addScaledVector(normal,.015),normal.clone().negate(),0,.03);
        const covered=()=>ray.intersectObject(scene,true).some(hit=>
          visible(hit.object)&&hit.object.isMesh&&Math.abs(hit.distance-.015)<.003);
        transition(owner,true);
        transition(neighbor,true);
        if(mesh.visible||!covered()) continue;
        transition(neighbor,false);
        if(mesh.visible&&covered()) seamCases++;
        transition(neighbor,true);
        if(mesh.visible) seamCases--;
      }
      const anchored=Object.entries(campusAudit.items).filter(([,height])=>height!==null);
      const deskItems=['v34_pk_can_canteen','v34_pk_tool_bikelot','v34_pk_tool_pump',
        'v34_pk_card_parking','v34_pk_card_southgate','v34_pk_usb_westdepot','v34_pk_tape2_west2f'];
      const deskHeights=deskItems.map(id=>campusAudit.items[id]);
      const start={x:0,y:0,z:-96};
      camera.position.set(0,1.8,-98);
      camera.lookAt(0,6,0);
      const desired=stream.computeDesiredChunks(start.x,start.y,start.z,0,0);
      stream.updateImmediateForPosition(start.x,start.y,start.z,0,0);
      const oldFacade=['chunk_main_f1','chunk_main_f2','chunk_main_f3']
        .every(id=>desired.has(id)&&stream.chunks[id].group.visible);
      camera.lookAt(0,1.8,-130);
      const oldFacadeBehind=stream.computeDesiredChunks(start.x,start.y,start.z,0,0).has('chunk_main_f3');
      const gardenPosts=COLLISION_BOXES.filter(b=>b.group==='Col_V50_GazeboPost').length;
      const wall=V41Campus.playerStep(-55,0,13,-48,13,.34);
      return {seamCases,anchored:anchored.length,deskHeights,actualOwner,supportOwner,secretShown,secretHidden,
        oldFacade,oldFacadeBehind,gardenPosts,blockedByWall:wall.x<-50.4};
    });
    console.log('V50',JSON.stringify(result));
    assert.ok(result.seamCases>=15);
    assert.equal(result.anchored,46);
    assert.ok(result.deskHeights.every((h,i)=>Math.abs(h-(i===6?4.37:.77))<.01));
    assert.equal(result.actualOwner,result.supportOwner);
    assert.ok(result.secretShown&&result.secretHidden);
    assert.ok(result.oldFacade&&!result.oldFacadeBehind);
    assert.equal(result.gardenPosts,4);
    assert.ok(result.blockedByWall);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
