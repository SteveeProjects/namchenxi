const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),vm=require('vm');
const {chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright');const root=path.resolve('v38_complete');
const h=fs.readFileSync(root+'/index.html','utf8');for(const m of h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
const server=http.createServer((req,res)=>{const rel=new URL(req.url,'http://x').pathname.replace(/^\/game\//,'');const p=path.resolve(root,rel||'index.html');if(!p.startsWith(root+'/')||!fs.existsSync(p)){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'})[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const headless=require('/tmp/nam-v38-deps/node_modules/@sparticuz/chromium');const browser=await chromium.launch({executablePath:await headless.executablePath(),args:[...headless.args,'--enable-unsafe-swiftshader'],headless:true});
try{const page=await browser.newPage({viewport:{width:960,height:540}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+':'+r.url());});const origin='http://127.0.0.1:'+server.address().port;
await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():(errors.push('external '+r.request().url()),r.abort()));
await page.goto(origin+'/game/index.html');await page.waitForFunction(()=>window.V34Upgrade?.initialized&&WorldChunkStreamer.chunkOrder.some(id=>id.startsWith('v38_tile_')),null,{timeout:120000});
await page.evaluate(()=>cancelAnimationFrame(animFrameId));await page.locator('#btn-start-game').click();await page.waitForFunction(()=>GameState.running);
console.log(await page.evaluate(()=>({chunks:WorldChunkStreamer.chunkOrder.length,nodes:NAV_GRAPH_NODES.length})));
const answers=[1,2,0,2,1,2,0,2];
for(let i=0;i<8;i++){
 await page.evaluate(i=>{GameState.inModal=false;const r=V38World.rooms[i],ix=r.width*.25,iz=-r.depth/2+1.61;Object.assign(GameState.player,{x:r.x+ix,z:r.z+iz,y:0});V34Upgrade.interactables.find(x=>x.id===r.id).onUse();},i);
 await page.locator('#pz-body button').nth(answers[i]).click();
 await page.evaluate(()=>{document.querySelector('#puzzle-modal').classList.add('hidden');GameState.inModal=false;});
}
assert.equal(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem(SaveManager.checkpointKey)).v38State.solved).length),8);
console.log('Eight puzzle completions persisted to checkpoint');
const tests=await page.evaluate(()=>{
const s=WorldChunkStreamer,a=GameState.namAI,p=GameState.player;const fails=[];const check=(b,n)=>{if(!b)fails.push(n);};
check(NAV_GRAPH_NODES.length>198,'navigation expanded');
const start=findClosestNavNode(-2,0,-85);
for(const room of V38World.rooms){const goal=findClosestNavNode(room.x,0,room.z+2),route=findNavPathBFS(start,goal);check(route.at(-1)===goal,'route '+room.id);}
for(const [x,z]of [[-124,-124],[124,124],[-110,-88],[110,62]]){p.x=x;p.z=z;p.y=0;check(!validateAndRecoverPlayerPosition(p),'bounds');s.updateImmediateForPosition(x,0,z,0,0);const ch=s.chunks[s.getChunkIdAt(x,0,z)];check(ch?.loaded&&ch.group.visible,'loaded');}
const tile=s.chunks[s.getChunkIdAt(-110,0,-88)];s.transitionChunk(tile,false,'TEST');check(!tile.built&&tile.group.children.length===0,'dispose');s.transitionChunk(tile,true,'TEST');check(tile.built&&tile.group.children.length>0,'rebuild');
// No perception, no hearing: cooldown expiry cannot choose player location.
p.x=0;p.z=-12;p.y=0;p.isHiding=false;p.noiseLevel=0;a.x=-20;a.z=-12;a.y=0;a.yaw=-Math.PI/2;a.state='PATROL';a.stalkCooldown=0;a.foreshadowCooldown=100;a.suspicion=0;a._cachedVis={canSee:false};a._perceptionTimer=100;updateNamAI(.01);check(a.state!=='INVESTIGATE','no omniscient stalk');
// Localized sound directs the AI to its source.
a.x=-2;a.z=-118;a.y=0;a.state='PATROL';check(notifyNamSoundEvent(-7,0,-118,24,'TEST'),'hearing accepted');check(a.targetX===-7&&a.targetZ===-118,'sound source');
// Witnessing uses actual perception, not global hidden state.
V38World.restore(null);a.x=-2;a.z=-118;a.y=0;a.yaw=0;p.x=-2;p.z=-114;p.y=0;p.isHiding=false;p.isCrouching=false;const spot={id:'test',x:-2,z:-114,y:0};check(checkNamVisualDetection(a,p).canSee,'visible setup');V38World.witnessHide(spot);p.isHiding=true;p.activeHideSpot=spot;check(V38World.lockerAI(.01),'witness pursued');
V38World.restore(null);p.isHiding=false;a.yaw=Math.PI;V38World.witnessHide(spot);p.isHiding=true;check(!V38World.lockerAI(.01),'unseen hide safe');p.isHiding=false;
return fails;});assert.deepEqual(tests,[]);console.log('Bounds, navigation, lazy chunks, hearing, witness hiding and no-omniscience passed');
for(const [w,h]of [[360,740],[740,360],[1024,768]]){await page.setViewportSize({width:w,height:h});await page.evaluate(()=>ViewportOrientationManager.updateViewportMetrics());const ok=await page.evaluate(()=>{const g=document.querySelector('#main-menu-buttons-grid');return g.scrollWidth<=g.clientWidth+2;});assert.ok(ok);}
await page.evaluate(()=>{GameState.player.isHiding=false;GameState.paused=false;GameState.inModal=false;V38World.capture(null);for(let i=0;i<28;i++)V38World.update(.1);});assert.equal(await page.evaluate(()=>GameState.running),false);
assert.deepEqual(errors,[]);console.log('Capture completion, responsive viewports and local asset loading passed');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
