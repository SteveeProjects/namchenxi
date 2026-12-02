/* V40: one simulation gate for every legacy subsystem; manual controls and viewport. */
window.V40Runtime=(()=>{
  let ready=false, boot=true, choice='auto', lastBlocked=null, audioHeld=false, lastDpr=0, selectedRatio=null, hud=true, pulse=0, returnFocus=null;
  let preferredOrientation = '';
  const orientationKey = 'namchenxi.orientation.v45';
  const noises=[],oneShots=new Set();
  const sharingNoticeKey='namchenxi.sharingNotice.v44';
  function trackAudio(el){oneShots.add(el);el.addEventListener('ended',()=>oneShots.delete(el),{once:true});}
  const visible=id=>{const e=document.getElementById(id);return !!e&&!e.classList.contains('hidden')&&e.getClientRects().length>0;};
  const isMobile=()=>window.V29DeviceControlMode ? V29DeviceControlMode.shouldShowTouchHUD() : choice==='mobile'||choice==='auto'&&/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  function currentOrientation() {
    const v=window.visualViewport;
    return (v?.width||innerWidth) < (v?.height||innerHeight) ? 'portrait' : 'landscape';
  }
  function syncOrientation() {
    GameState.orientationBlocked=false;
    const options=document.getElementById('v45-orientation');
    if (options && visible('v40-controls')) {
      options.hidden=!isMobile();
      const note=options.querySelector('p');
      const message=preferredOrientation && preferredOrientation!==currentOrientation()
        ? 'Bạn có thể xoay máy theo ý thích. Game vẫn chơi được ở tư thế hiện tại.'
        : 'Game tự đổi bố cục khi bạn xoay máy.';
      if(note.textContent!==message) note.textContent=message;
    }
  }
  function cinematic(){return V38World.isCapturing()||window.V32Overhaul?.courtroom?.active||(typeof CinematicCutsceneSystem!=='undefined'&&CinematicCutsceneSystem.active)||(typeof ReferenceMaleTestInspector!=='undefined'&&ReferenceMaleTestInspector.active);}
  function modalVisible(){return [...document.querySelectorAll('.interactive-ui[id$="-modal"]')].some(e=>e.id!=='main-menu-modal'&&!e.classList.contains('hidden')&&e.getClientRects().length>0);}
  function baseBlocked(){return !ready||document.hidden||GameState.paused||GameState.orientationBlocked||visible('v40-share')||visible('v40-controls')||visible('webgl-error-overlay')||!!document.getElementById('v36-tools')?.open;}
  function canSimulate(){return !baseBlocked()&&GameState.running&&!GameState.inMainMenu&&!GameState.inModal&&!cinematic()&&!modalVisible();}
  function canAnimateScene(){return !baseBlocked()&&(!modalVisible()||cinematic());}
  function syncInputAvailability(blocked=!canSimulate()){document.body.classList.toggle('v40-blocked',blocked);}
  function gameplayFov(pl){const viewport=window.visualViewport;const a=(viewport?.width||innerWidth)/(viewport?.height||innerHeight);const base=a<1.3?72:66;return base+(pl?.isSprinting?6:pl?.isCrouching?-3:0);}
  function syncPixelRatio(){
    if(typeof renderer==='undefined'||!renderer)return;
    const mobileGpu=V43Boot.mobileGpu();
    const cap=SaveManager.data.graphics==='low'?1:(mobileGpu?1.5:2);
    const scale=Math.max(.5,Math.min(1,(Number(SaveManager.data.resolutionScale)||100)/100));
    const area=Math.max(1,innerWidth*innerHeight);
    const pixelBudget=mobileGpu?1800000:4200000;
    const next=Math.min(Math.min(devicePixelRatio||1,cap)*scale,Math.sqrt(pixelBudget/area));
    if(renderer.getPixelRatio()!==next)renderer.setPixelRatio(next);
    selectedRatio=next;lastDpr=devicePixelRatio;
  }
  function holdAudio(blocked){
    const ctx=SoundEngine.ctx||SoundEngine.audioCtx||SoundEngine.audioContext;
    if(blocked!==audioHeld||(ctx&&blocked&&ctx.state==='running')){audioHeld=blocked;if(ctx){const promise=blocked?ctx.suspend():ctx.resume();promise?.catch(()=>{});}}
    // HTMLAudio elements run outside AudioContext and need their own pause/resume.
    const chase = GameState.running && GameState.namAI.state === 'CHASE' &&
      !GameState.player.isHiding && !V38World.isCapturing();
    if (!chase && (SoundEngine.namChaseLoopActive || SoundEngine.namChaseAudioEl?.dataset.v40Resume ||
        SoundEngine.namChaseAudioEl?.paused === false || SoundEngine.namDetectionAudioEl?.paused === false)) {
      SoundEngine.stopNamChaseLoop();
    }
    const tracks = [SoundEngine.namPatrolAudioEl, SoundEngine.namCaptureAudioEl];
    if (chase) tracks.push(SoundEngine.namChaseAudioEl, SoundEngine.namDetectionAudioEl);
    for(const a of [...oneShots,...tracks]){if(!a)continue;if(blocked&&!a.paused){a.dataset.v40Resume='1';a.pause();}else if(!blocked&&a.dataset.v40Resume){delete a.dataset.v40Resume;a.play().catch(()=>{});}}
  }
  function frame(dt){
    syncOrientation();const blocked=!canSimulate();
    syncInputAvailability(blocked);
    if(blocked!==lastBlocked){if(blocked)resetAllTouchAndKeyInputs();lastBlocked=blocked;}
    holdAudio(blocked);
    if(lastDpr!==devicePixelRatio){ViewportOrientationManager.updateViewportMetrics();}
    pulse+=dt;if(pulse>.25){pulse=0;updateHUD();V39Models.update();V40Models.update();}
  }
  function updateHUD(){
    const status=document.getElementById('v40-status');
    if (!status) return;
    if (!GameState.running || GameState.inMainMenu || GameState.inModal) {
      status.textContent='';
      return;
    }
    const p=GameState.player, s=V40World.serialize();
    const building=V40World.buildings.find(b=>Math.abs(p.x-b.x)<6.5 && Math.abs(p.z-b.z)<7.5 && p.y<1.2);
    const warning=GameState.namAI.state==='CHASE' ? 'Nam đang đuổi' :
      GameState.namAI.state==='SEARCH' ? 'Nam đang tìm' : '';
    const zone=getZoneName(p.x,p.z,p.y);
    const battery=V34Upgrade.state.extraItems.BATTERY_CELL || 0;
    status.dataset.alert=String(Boolean(warning));
    status.title=zone;
    const fields=[warning || zone];
    if (building && !s.power[building.id]) fields.push('Mất điện');
    if (battery) fields.push('Pin '+battery);
    if (!warning && Object.values(s.solved).some(Boolean)) fields.push('Hồ sơ phụ '+Object.values(s.solved).filter(Boolean).length+'/4');
    const label=fields.join(' · ');
    if (status.textContent!==label) status.textContent=label;
  }
  function flushNoise(){if(!canSimulate())return;for(const args of noises.splice(0))notifyNamSoundEvent(...args);}
  function queueNoise(...args){
    if (noises.some(old=>old[0]===args[0]&&old[2]===args[2]&&old[4]===args[4])) return;
    if(noises.length<8)noises.push(args);
  }
  function clearNoise(){noises.length=0;}
  function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function button(id,label,fn){const b=element('button','v40-button',label);b.id=id;b.type='button';b.onclick=fn;return b;}
  function makeModal(id,title){const m=element('div','v40-modal');m.id=id;m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby',id+'-title');const c=element('section','v40-card');const h=element('h2','',title);h.id=id+'-title';c.append(h);m.append(c);document.body.append(m);return {m,c};}
  function applyMode(mode){choice=mode;SaveManager.data.touchHudMode=mode;SaveManager.save();try{localStorage.setItem('namchenxi.controls.v40',mode);}catch(e){}if(window.V29DeviceControlMode){V29DeviceControlMode.lastInputType=null;V29DeviceControlMode.apply();}const sel=document.getElementById('sel-touch-hud-mode');if(sel)sel.value=mode;syncOrientation();ViewportOrientationManager.updateViewportMetrics();resetAllTouchAndKeyInputs();}
  function openControls(onBoot=false){boot=onBoot;returnFocus=document.activeElement;resetAllTouchAndKeyInputs();const m=document.getElementById('v40-controls');m.classList.remove('hidden');m.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===choice)));syncOrientation();m.querySelector('[data-mode="'+choice+'"]').focus();}
  function closeControls(){
    if(isMobile()&&!preferredOrientation) selectOrientation(currentOrientation());
    document.getElementById('v40-controls').classList.add('hidden');
    document.body.classList.add('v40-ready');boot=false;returnFocus?.focus?.();
  }
  function selectOrientation(value) {
    preferredOrientation=value;
    try { localStorage.setItem(orientationKey,value); } catch(e) {}
    document.querySelectorAll('[data-play-orientation]').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.playOrientation===value));
    });
    syncOrientation();
  }
  function toggleHUD(){hud=!hud;document.body.classList.toggle('v40-hud-minimal',!hud);document.getElementById('v40-toggle-hud').textContent=hud?'Thu gọn HUD':'Hiện đầy đủ HUD';try{localStorage.setItem('namchenxi.hud.v40',String(hud));}catch(e){}}
  function initUI(){
    if(ready)return;ready=true;
    try{choice=localStorage.getItem('namchenxi.controls.v40')||SaveManager.data.touchHudMode||'auto';}catch(e){}if(!['mobile','pc','auto'].includes(choice))choice='auto';
    try {
      const saved=localStorage.getItem(orientationKey);
      if(saved==='portrait'||saved==='landscape') preferredOrientation=saved;
    } catch(e) {}
    const share=makeModal('v40-share','LƯU Ý KHI CHIA SẺ');
    const notice=element('div','v44-notice-body');
    notice.tabIndex=0;
    notice.setAttribute('role','region');
    notice.setAttribute('aria-label','Nội dung thông báo');
    notice.append(
      element('p','','Xin chào mọi người, cả những bạn đã chơi bản beta và những bạn lần đầu trải nghiệm. Em đã gỡ bản cũ vì game lan truyền rộng và một số thông tin cá nhân của nhóm phát triển bị lộ. Em và nhóm xin phép giữ ẩn danh.'),
      element('p','','Mong mọi người chia sẻ có trách nhiệm. Xin đừng chuyển tiếp game đến nhà trường hoặc vào các nhóm của trường để tránh việc lan truyền dẫn đến kiểm tra hay kỷ luật. Nếu có vấn đề phát sinh, xin đừng tiết lộ bạn nhận game từ ai hay ai đã tạo ra game.'),
      element('p','','Game làm để giải trí và châm biếm. Một số tình tiết lấy cảm hứng từ chuyện có thật và đã được phóng đại, hư cấu hóa. Xin đừng dùng game để suy đoán danh tính hay gán tình tiết cho người thật.'),
      element('p','','Game được làm bởi Codex và Antigravity. Quá trình phát triển tốn khá nhiều thời gian và chi phí.'),
      element('p','','Cảm ơn mọi người đã chơi, yêu thích game và tôn trọng việc nhóm giữ ẩn danh!')
    );
    const footer=element('div','v44-notice-actions');
    const label=element('label','v40-check'),check=element('input');
    check.type='checkbox';check.id='v40-no-share';label.append(check,document.createTextNode('Không hiện lại'));
    footer.append(label,button('v40-understood','Tôi đã hiểu',()=>{
      if(check.checked)try{localStorage.setItem(sharingNoticeKey,'1');}catch(e){}
      share.m.classList.add('hidden');openControls(true);
    }));
    share.c.append(notice,footer);
    const controls=makeModal('v40-controls','Chọn thiết bị / Điều khiển');controls.m.classList.add('hidden');controls.c.append(element('p','','Bạn luôn có thể đổi lựa chọn trong menu tạm dừng.'));
    const grid=element('div','v40-mode-grid');
    for(const [mode,title,desc]of [['mobile','Chơi trên điện thoại','Joystick trái · Vuốt phải để nhìn · Nút chạy và tương tác'],['pc','Chơi trên PC','WASD di chuyển · Chuột để nhìn · E tương tác · Shift chạy'],['auto','Tự nhận diện','Chọn điều khiển theo thiết bị và nguồn nhập hiện tại']]){const b=button('v40-mode-'+mode,title,()=>{applyMode(mode);grid.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});b.dataset.mode=mode;b.append(element('small','',desc));grid.append(b);}
    const orientation=element('fieldset','v45-orientation');
    orientation.id='v45-orientation';
    orientation.append(element('legend','','Bạn muốn chơi ngang hay dọc?'));
    const layout=element('div','v45-orientation-buttons');
    for(const [id,label] of [['landscape','Chơi ngang'],['portrait','Chơi dọc']]){
      const b=button('v45-'+id,label,()=>selectOrientation(id));
      b.dataset.playOrientation=id;
      b.setAttribute('aria-pressed',String(preferredOrientation===id));
      layout.append(b);
    }
    orientation.append(layout,element('p'));
    controls.c.append(grid,orientation,button('v40-controls-done','Tiếp tục',()=>{applyMode(choice);closeControls();}));
    const pause=document.getElementById('pause-main-buttons');pause.append(button('v40-change-controls','Đổi thiết bị / Điều khiển',()=>openControls(false)),button('v40-toggle-hud','Thu gọn HUD',toggleHUD),button('v40-explore','Tuyến khám phá V40',()=>V40World.routePanel()));
    const menuBtn=button('v40-menu-controls','Đổi thiết bị / Điều khiển',()=>openControls(false));document.getElementById('btn-open-settings-menu').parentElement.append(menuBtn);
    const status=element('div','');
    status.id='v40-status';
    document.getElementById('hud-quest-card').append(status);
    const pc=document.getElementById('pc-controls-hint');pc.textContent='WASD: Di chuyển · Chuột: Nhìn · E/F: Tương tác · Shift: Chạy · ESC: Tạm dừng';
    const originalNoise=notifyNamSoundEvent;notifyNamSoundEvent=function(...args){if(!canSimulate())return false;return originalNoise.apply(this,args);};
    // Legacy action handlers also check paused/inModal; prevent keyboard actions behind any overlay.
    window.addEventListener('keydown',e=>{if(e.code==='Tab'&&(visible('v40-share')||visible('v40-controls'))){const m=document.getElementById(visible('v40-share')?'v40-share':'v40-controls'),els=[...m.querySelectorAll('button,input,[tabindex="0"]')].filter(el=>el.getClientRects().length),i=els.indexOf(document.activeElement);e.preventDefault();els[(i+(e.shiftKey?-1:1)+els.length)%els.length].focus();return;}if((e.code==='Escape')&&visible('v40-controls')){e.stopImmediatePropagation();e.preventDefault();if(!boot)closeControls();return;}if(!canSimulate()&&e.code!=='Escape'&&!['Tab','Enter','Space'].includes(e.code)){e.stopImmediatePropagation();}},true);
    // Respect viewport and manual selection changes made through the original Settings panel too.
    document.getElementById('sel-touch-hud-mode')?.addEventListener('change',e=>applyMode(e.target.value));
    document.addEventListener('visibilitychange',()=>{resetAllTouchAndKeyInputs();holdAudio(!canSimulate());});
    let skipped=false;try{skipped=localStorage.getItem(sharingNoticeKey)==='1';if(localStorage.getItem('namchenxi.hud.v40')==='false')toggleHUD();}catch(e){}
    applyMode(choice);if(skipped){share.m.classList.add('hidden');openControls(true);}else notice.focus();
    const oldJournal=V39Systems.journal;V39Systems.journal=()=>V43Campus.journal()+V40World.journal()+oldJournal();
    document.getElementById('lbl-menu-subtitle').textContent='V53 · KHUÔN VIÊN 140 × 120 M';
    for(const e of document.querySelectorAll('button'))if(!e.getAttribute('aria-label')&&e.title)e.setAttribute('aria-label',e.title);
  }
  return {initUI,frame,trackAudio,canSimulate,canAnimateScene,isMobile,syncOrientation,syncInputAvailability,gameplayFov,syncPixelRatio,queueNoise,flushNoise,clearNoise,openControls};
})();
