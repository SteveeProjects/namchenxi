// Static ownership uses the same 10 m cells as the streaming manifest.
export function cellOf(x,z){
  const clamp=v=>Math.max(0,Math.min(24,Math.floor((v+125)/10)));
  return clamp(x)+25*clamp(z);
}
const identityRotation={pitch:0,cp:1,sp:0,cy:1,sy:0};
const rotations=new WeakMap();
export function colliderRotation(angles){
  if(!angles)return identityRotation;
  let rotation=rotations.get(angles);
  if(!rotation){
    const [pitch=0,yaw=0]=angles;
    rotation={pitch,cp:Math.cos(pitch),sp:Math.sin(pitch),cy:Math.cos(yaw),sy:Math.sin(yaw)};
    rotations.set(angles,rotation);
  }
  return rotation;
}
export const playerMovement=Object.freeze({
  walkSpeed:4.15,sprintSpeed:6.2,eyeHeight:1.64,bodyHeight:1.66,radius:.19,
  maxStamina:100,staminaDrain:8,staminaRecovery:22,recoveryDelay:.65,sprintThreshold:18,
});
const {walkSpeed,sprintSpeed,eyeHeight,bodyHeight,maxStamina,staminaDrain,staminaRecovery,recoveryDelay,sprintThreshold}=playerMovement;
const physicsStep=1/120,maxPhysicsSteps=12;
const bodySamples=[.09,.48,1.05,eyeHeight],radiusSquared=playerMovement.radius**2;
export function indexDoors(map){
  const cells=Array.from({length:625},()=>[]);
  for(const door of map.getDoors()){
    const [x,,z]=door.pivot, radius=door.leafWidth+.3;
    const lo=cellOf(x-radius,z-radius),hi=cellOf(x+radius,z+radius);
    for(let row=Math.floor(lo/25);row<=Math.floor(hi/25);row++)
      for(let col=lo%25;col<=hi%25;col++)cells[row*25+col].push(door.id);
  }
  const locker=map.getAnchor?.('A203.hide')?.position;
  const lockerLo=locker?cellOf(locker[0]-1.5,locker[2]-1.5):-1;
  const lockerHi=locker?cellOf(locker[0]+1.5,locker[2]+1.5):-1;
  const result=[];
  return (x,z)=>{
    const cell=cellOf(x,z),ids=cells[cell];
    result.length=ids.length;
    for(let i=0;i<ids.length;i++)result[i]=map.getDoorProxy(ids[i]);
    const row=Math.floor(cell/25),col=cell%25;
    const nearLocker=locker&&row>=Math.floor(lockerLo/25)&&row<=Math.floor(lockerHi/25)&&col>=lockerLo%25&&col<=lockerHi%25;
    const leaf=nearLocker?map.getLockerProxy?.(locker[0],locker[2]):locker?null:map.getLockerProxy?.(x,z);
    if(leaf)result.push(leaf);
    return result;
  };
}

function segmentHitsBox(from,to,box,enter,exit){
  const [cx,cy,cz]=box.center;
  const rotation=colliderRotation(box.rotationEuler);
  const local=point=>{
    const dx=point.x-cx,dy=point.y-cy,dz=point.z-cz;
    const depth=dx*rotation.sy+dz*rotation.cy;
    return [dx*rotation.cy-dz*rotation.sy,dy*rotation.cp+depth*rotation.sp,depth*rotation.cp-dy*rotation.sp];
  };
  const start=local(from),end=local(to);
  for(let i=0;i<3;i++){
    const half=box.size[i]/2+.016,delta=end[i]-start[i];
    if(Math.abs(delta)<1e-8){
      if(Math.abs(start[i])>half)return false;
      continue;
    }
    const a=(-half-start[i])/delta,b=(half-start[i])/delta;
    enter=Math.max(enter,Math.min(a,b));
    exit=Math.min(exit,Math.max(a,b));
    if(enter>exit)return false;
  }
  return true;
}
export class WalkSurface{
  constructor(solids,doors=()=>[]){
    this.cells=Array.from({length:625},()=>[]);
    this.floors=Array.from({length:625},()=>[]);
    this.doors=doors;
    for(const o of solids)this.add(o);
  }
  add(o){
      let a,b;
      if(o.shape==='ramp'){
        a=[Math.min(o.from[0],o.to[0])-o.width/2,Math.min(o.from[2],o.to[2])];
        b=[Math.max(o.from[0],o.to[0])+o.width/2,Math.max(o.from[2],o.to[2])];
      }else{
        const [x,,z]=o.center,[w,h,d]=o.size,reach=o.rotationEuler?Math.hypot(w,h,d)/2:0;
        a=[x-(reach||w/2),z-(reach||d/2)];b=[x+(reach||w/2),z+(reach||d/2)];
      }
      const lo=cellOf(a[0]-.3,a[1]-.3),hi=cellOf(b[0]+.3,b[1]+.3);
      const cells=o.shape==='ramp'||o.kind==='floor'?this.floors:this.cells;
      for(let row=Math.floor(lo/25);row<=Math.floor(hi/25);row++)
        for(let col=lo%25;col<=hi%25;col++)cells[row*25+col].push(o);
  }
  blocked(o,x,y,z){
    if(o.shape!=='box'||o.kind==='floor')return false;
    const [a,b,c]=o.center,[w,h,d]=o.size;
    if(Math.abs(a-x)+Math.abs(c-z)>w+d+h+2)return false;
    const {pitch,cp,sp,cy,sy}=colliderRotation(o.rotationEuler);
    if(!pitch&&(y+bodyHeight<=b-h/2+.005||y+.07>=b+h/2))return false;
    const wx=x-a,wz=z-c,dx=wx*cy-wz*sy,dz=wx*sy+wz*cy;
    const side=Math.max(0,Math.abs(dx)-w/2),sideSquared=side*side;
    if(sideSquared>=radiusSquared)return false;
    if(pitch){
      for(const dy of bodySamples){
        const yy=y+dy-b,localZ=-yy*sp+dz*cp;
        const end=Math.max(0,Math.abs(localZ)-d/2);
        if(Math.abs(yy*cp+dz*sp)<=h/2&&sideSquared+end*end<radiusSquared)return true;
      }
      return false;
    }
    const end=Math.max(0,Math.abs(dz)-d/2);
    return sideSquared+end*end<radiusSquared;
  }
  lineClear(from,to,ignore){
    const distance=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z);
    if(distance<.002)return true;
    const lo=cellOf(Math.min(from.x,to.x),Math.min(from.z,to.z));
    const hi=cellOf(Math.max(from.x,to.x),Math.max(from.z,to.z));
    const inset=.001/distance;
    const blocks=box=>box?.shape==='box'&&box.kind!=='floor'&&(ignore===undefined||box.id!==ignore)
      &&segmentHitsBox(from,to,box,inset,1-inset);
    for(let row=Math.floor(lo/25);row<=Math.floor(hi/25);row++){
      for(let col=lo%25;col<=hi%25;col++){
        if(this.cells[col+25*row].some(blocks)||this.doors(col*10-120,row*10-120).some(blocks))return false;
      }
    }
    return true;
  }
  step(p,x,z){
    if(Math.abs(x)>124.78||Math.abs(z)>124.78||this.guard?.(p,x,z)===false)return false;
    const cell=cellOf(x,z);let top=-Infinity;
    for(const o of this.floors[cell]){
      let h;
      if(o.shape==='ramp'){
        const {from:a,to:b}=o,dx=b[0]-a[0],dz=b[2]-a[2],lengthSquared=dx*dx+dz*dz;
        if(!lengthSquared)continue;
        const rx=x-a[0],rz=z-a[2],t=(rx*dx+rz*dz)/lengthSquared;
        if(t<-.003||t>1.003||(rx*dz-rz*dx)**2>lengthSquared*(o.width/2+.02)**2)continue;
        h=a[1]+(b[1]-a[1])*t;
      }else if(o.kind==='floor'){
        if(Math.abs(x-o.center[0])>o.size[0]/2+.025||Math.abs(z-o.center[2])>o.size[2]/2+.025)continue;
        h=o.center[1]+o.size[1]/2;
      }else continue;
      if(h<=p.y+.23)top=Math.max(h,top);
    }
    if(!Number.isFinite(top)||top<p.y-.32)return false;
    for(const slab of this.floors[cell]){
      if(slab.kind!=='floor'||slab.shape!=='box')continue;
      const [cx,cy,cz]=slab.center,[w,h,d]=slab.size;
      if(cy+h/2<=top+.23||cy-h/2>=top+bodyHeight)continue;
      const dx=Math.max(0,Math.abs(cx-x)-w/2),dz=Math.max(0,Math.abs(cz-z)-d/2);
      if(dx*dx+dz*dz<radiusSquared)return false;
    }
    for(const o of this.cells[cell])if(this.blocked(o,x,top,z))return false;
    for(const o of this.doors(x,z))if(this.blocked(o,x,top,z))return false;
    p.x=x;p.z=z;p.y=top;return true;
  }
  move(p,dx,dz){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075));
    for(let i=0;i<n;i++)if(!this.step(p,p.x+dx/n,p.z+dz/n)){
      if(dx)this.step(p,p.x+dx/n,p.z);
      if(dz)this.step(p,p.x,p.z+dz/n);
    }
  }
}

export function attachWalker(map,camera,orbit,canvas,onExit){
  const doors=map.getDoors(),surface=new WalkSurface(map.getColliders(null,{includeDoors:false}),indexDoors(map));
  const p={x:0,y:0,z:115},keys=new Set(),pad={x:0,z:0};
  let interaction=null,doorVisible=null,onDoorFeedback=null,onDoorStart=null,onDoorMoved=null,pause=()=>false,gameSpawn=null,onStart=null,onReset=null,onPause=null;
  let allowLook,animateDoors=false,extraInteraction=null,allowDoorAction=null;
  const doorSweeps=new Map();
  let active=false,yaw=0,pitch=0,look=null,stick=null,last=null,accumulator=0,padRun=false,toggledRun=false;
  let eyeY=null,drillHeight=0,drillMove=null;
  let staminaEnabled=false,stamina=maxStamina,recoveryWait=0,exhausted=false,sprinting=false;
  let controls={device:'auto',sensitivity:100,invert:false,sprint:'hold'};
  function clearInput(){
    keys.clear();pad.x=pad.z=0;padRun=false;toggledRun=false;
    const pointer=look?.id,stickPointer=stick;
    look=null;stick=null;
    if(pointer!==undefined&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
    if(stickPointer!==null&&joy.hasPointerCapture(stickPointer))joy.releasePointerCapture(stickPointer);
    sprinting=false;
  }
  const hud=document.querySelector('#walk-ui'),joy=document.querySelector('#stick');
  function stop(){if(!active)return;active=false;clearInput();hud.hidden=true;document.body.classList.remove('walking');orbit.enabled=true;if(document.pointerLockElement)document.exitPointerLock();onExit();}
  function doorTarget(){
    let best=null,score=Infinity;
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
    for(const d of doors){
      const [x,y,z]=d.position,dx=x-p.x,dz=z-p.z,distance=Math.hypot(dx,dz);
      if(Math.abs(y-p.y)>.7||distance>2.45)continue;
      const facing=distance>.05?(dx*fx+dz*fz)/distance:1;
      if(distance>.60&&facing<.36)continue;
      const rank=distance+(.8-facing)*1.15;
      if(rank>=score)continue;
      const visible=doorVisible?doorVisible(d):!animateDoors||surface.lineClear(
        {x:p.x,y:p.y+1.4,z:p.z},{x,y:y+1.4,z},d.id+'.leaf');
      if(visible){best=d;score=rank;}
    }
    return best;
  }
  function leafAt(door,angle){
    const w=door.leafWidth,h=door.leafHeight,[x,y,z]=door.pivot;
    return {shape:'box',center:[x+Math.cos(angle)*w*.5,y+h*.5,z-Math.sin(angle)*w*.5],
      size:[w,h,door.thickness],rotationEuler:[0,angle,0]};
  }
  function openDoor(){
    if(!active||interaction?.()||pause()||extraInteraction?.())return;
    const door=doorTarget();
    if(!door||doorSweeps.has(door.id))return;
    if(map.isDoorLocked(door.id)){onDoorFeedback?.('Cửa đang khóa.');return;}
    const current=map.getDoorProxy(door.id).rotationEuler[1];
    const angle=Math.abs(current-door.openYaw)<.2?door.closedYaw:door.openYaw;
    if(surface.blocked(leafAt(door,angle),p.x,p.y,p.z)){onDoorFeedback?.('Lùi lại để nhường chỗ cho cánh cửa.');return;}
    if(allowDoorAction?.(door)===false)return;
    onDoorStart?.(door,angle===door.openYaw);
    if(animateDoors)doorSweeps.set(door.id,{door,current,angle});
    else{map.setDoorAngle(door.id,angle);onDoorMoved?.(door,angle===door.openYaw);}
  }
  function start(){
    if(active)return;
    active=true;orbit.enabled=false;hud.hidden=false;document.body.classList.add('walking');
    document.querySelector('.tools').hidden=true;
    document.querySelector('#panel').setAttribute('aria-expanded','false');
    Object.assign(p,gameSpawn??{x:0,y:0,z:115});yaw=gameSpawn?.yaw??0;pitch=0;last=null;accumulator=0;eyeY=null;onStart?.();
  }
  document.querySelector('#walk').onclick=start;
  document.querySelector('#leave-walk').onclick=stop;
  document.querySelector('#use-door').onclick=openDoor;
  document.querySelector('#reset-walk').onclick=()=>{if(onReset){onReset();return;}Object.assign(p,{x:0,y:0,z:115});};
  addEventListener('keydown',e=>{
    if(!active||e.defaultPrevented||e.isComposing||document.activeElement?.matches('input,select,textarea,[contenteditable=true]'))return;
    if(e.code==='Escape'&&!e.repeat){
      if(!onPause){e.preventDefault();stop();}
      else if(onPause()!==false)e.preventDefault();
      return;
    }
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='KeyE'&&!e.repeat&&controls.device!=='mobile'){openDoor();return;}
    if(pause()||controls.device==='mobile')return;
    if(e.code.startsWith('Arrow'))e.preventDefault();
    keys.add(e.code);
    if(e.code.startsWith('Shift')&&!e.repeat&&controls.sprint==='toggle')toggledRun=!toggledRun;
  });
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clearInput);
  addEventListener('orientationchange',clearInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
  function rotate(dx,dy,touch=false){
    const gain=touch ? .0058 : .005;
    const factor=gain*controls.sensitivity/100;
    const vertical=gain*(controls.sensitivityY??controls.sensitivity)/100;
    yaw-=dx*factor;pitch=Math.max(-1.35,Math.min(1.35,pitch-dy*vertical*(controls.invert?-1:1)));
  }
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement!==canvas)clearInput();
    else if(look&&canvas.hasPointerCapture(look.id))canvas.releasePointerCapture(look.id);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!active||pause()&&!allowLook?.())return;
    if(look||e.button!==0||document.pointerLockElement===canvas)return;
    const touch=e.pointerType!=='mouse';
    if(touch&&controls.device==='pc')return;
    look={id:e.pointerId,x:e.clientX,y:e.clientY,touch};
    canvas.setPointerCapture(e.pointerId);
    if(!touch&&controls.device!=='mobile'){
      canvas.focus({preventScroll:true});
      try{canvas.requestPointerLock?.()?.catch(()=>{});}catch{}
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active||pause()&&!allowLook?.())return;
    if(document.pointerLockElement!==canvas&&look?.id===e.pointerId){rotate(e.clientX-look.x,e.clientY-look.y,look.touch);look.x=e.clientX;look.y=e.clientY;}
  });
  // Pointer-locked mouse events are dispatched to the document on some browsers.
  document.addEventListener('mousemove',e=>{
    if(active&&(!pause()||allowLook?.())&&document.pointerLockElement===canvas)rotate(e.movementX||0,e.movementY||0);
  });
  function releaseLook(e){if(e.pointerId===look?.id)look=null;}
  canvas.addEventListener('pointerup',releaseLook);canvas.addEventListener('pointercancel',releaseLook);canvas.addEventListener('lostpointercapture',releaseLook);
  const steer=e=>{const b=joy.getBoundingClientRect();pad.x=Math.max(-1,Math.min(1,(e.clientX-b.left-b.width/2)/(b.width*.4)));pad.z=Math.max(-1,Math.min(1,(e.clientY-b.top-b.height/2)/(b.height*.4)));};
  joy.onpointerdown=e=>{stick=e.pointerId;joy.setPointerCapture(stick);steer(e);};joy.onpointermove=e=>{if(e.pointerId===stick)steer(e);};
  joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{
    if(e.pointerId===stick){stick=null;pad.x=pad.z=0;}
  };
  function tick(dt){
    for(const [id,sweep] of doorSweeps){
      // A lock applied by gameplay supersedes an in-progress player action.
      if(map.isDoorLocked(id)||map.getDoorProxy(id).rotationEuler[1]!==sweep.current){doorSweeps.delete(id);continue;}
      const delta=sweep.angle-sweep.current;
      const next=Math.abs(delta)<=dt*4.6?sweep.angle:sweep.current+Math.sign(delta)*dt*4.6;
      if(surface.blocked(leafAt(sweep.door,next),p.x,p.y,p.z)||!map.setDoorAngle(id,next)){
        doorSweeps.delete(id);onDoorFeedback?.('Lùi lại để nhường chỗ cho cánh cửa.');continue;
      }
      sweep.current=next;
      if(next===sweep.angle){doorSweeps.delete(id);onDoorMoved?.(sweep.door,next===sweep.door.openYaw);}
    }
    const lookX=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const lookY=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'));
    if(lookX||lookY)rotate(lookX*470*dt,lookY*400*dt);
    const x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+pad.x,z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'))+pad.z;
    const wantsSprint=controls.sprint==='toggle'?toggledRun:padRun||keys.has('ShiftLeft')||keys.has('ShiftRight');
    const sprint=wantsSprint&&(!staminaEnabled||!exhausted);
    const speed=(sprint?sprintSpeed:walkSpeed)*dt/Math.max(1,Math.hypot(x,z));
    const beforeX=p.x,beforeZ=p.z;
    if(x||z)surface.move(p,(x*Math.cos(yaw)+z*Math.sin(yaw))*speed,(-x*Math.sin(yaw)+z*Math.cos(yaw))*speed);
    sprinting=sprint&&Math.hypot(p.x-beforeX,p.z-beforeZ)>dt*.08;
    if(!staminaEnabled)return;
    if(sprinting){
      recoveryWait=recoveryDelay;
      stamina=Math.max(0,stamina-staminaDrain*dt);
      if(stamina<=.0001){stamina=0;exhausted=true;sprinting=false;toggledRun=false;}
    }else{
      const rest=Math.min(dt,recoveryWait);
      recoveryWait-=rest;
      stamina=Math.min(maxStamina,stamina+staminaRecovery*(dt-rest));
      if(stamina>=sprintThreshold-1e-8)exhausted=false;
    }
  }
  return {start,get active(){return active;},get position(){return p;},
    configure(config){allowLook=config.allowLook;({interaction,doorVisible,onDoorFeedback,onDoorStart,onDoorMoved,pause,gameSpawn,onStart,onReset,onPause,allowDoorAction}=config);staminaEnabled=Boolean(config.stamina);animateDoors=Boolean(config.animateDoors);surface.guard=config.guard;for(const solid of config.solids??[])surface.add(solid);},
    teleport(position,angle=0,lookPitch=0){Object.assign(p,position);yaw=angle;pitch=lookPitch;last=null;accumulator=0;eyeY=p.y+eyeHeight;clearInput();
      if(active){camera.position.set(p.x,eyeY,p.z);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);}},
    clearInput,openDoor,doorTarget,
    playDrillPose({turn=0,height=drillHeight,bob=0,duration=420}={}){
      drillMove={fromYaw:yaw,toYaw:yaw+turn,fromHeight:drillHeight,toHeight:height,bob,duration,start:performance.now()};
    },
    clearDrillPose(){
      if(drillMove)yaw=drillMove.toYaw;
      drillMove=null;drillHeight=0;eyeY=p.y+eyeHeight;
      camera.position.set(p.x,eyeY,p.z);camera.rotation.set(pitch,yaw,0,'YXZ');
    },
    setExtraInteraction(handler){extraInteraction=handler;},
    lineClear(from,to){return surface.lineClear(from,to);},
    get blocked(){return pause();},
    get yaw(){return yaw;},
    get stamina(){return stamina;},
    get exhausted(){return exhausted;},
    get sprinting(){return sprinting;},
    recoverStamina(value){
      if(!staminaEnabled||stamina>=maxStamina)return false;
      stamina=Math.min(maxStamina,stamina+value);
      if(stamina>=sprintThreshold)exhausted=false;
      return true;
    },
    staminaSnapshot(){return {stamina,recoveryWait,exhausted};},
    resetStamina(snapshot){
      stamina=Number.isFinite(snapshot?.stamina)?Math.max(0,Math.min(maxStamina,snapshot.stamina)):maxStamina;
      recoveryWait=Number.isFinite(snapshot?.recoveryWait)?Math.max(0,Math.min(recoveryDelay,snapshot.recoveryWait)):0;
      exhausted=stamina===0||Boolean(snapshot?.exhausted)&&stamina<sprintThreshold;
      sprinting=false;
    },
    configureControls(config){clearInput();controls=config;},
    steer(x,z){pad.x=x;pad.z=z;},
    get runRequested(){return controls.sprint==='toggle'?toggledRun:padRun;},
    sprint(pressed){if(controls.sprint==='toggle'){if(pressed)toggledRun=!toggledRun;}else padRun=pressed;},
    update(t){
      if(!active||!Number.isFinite(t))return;
      // Limit catch-up after stalls. Collision remains substepped at every render cap.
      const dt=last===null?0:Math.min(physicsStep*maxPhysicsSteps,Math.max(0,t-last));
      if(last!==null&&t<last)accumulator=0;
      last=t;
      if(pause()){
        accumulator=0;
        if(allowLook?.())camera.rotation.set(pitch,yaw,0,"YXZ");
        if(drillMove){
          const move=drillMove,progress=Math.min(1,(performance.now()-move.start)/move.duration);
          const ease=progress*progress*(3-2*progress);
          yaw=move.fromYaw+(move.toYaw-move.fromYaw)*ease;
          drillHeight=move.fromHeight+(move.toHeight-move.fromHeight)*ease;
          camera.position.set(p.x,p.y+eyeHeight+drillHeight+move.bob*Math.sin(progress*Math.PI),p.z);
          camera.rotation.set(pitch,yaw,0,'YXZ');
          if(progress===1)drillMove=null;
        }
        return;
      }
      accumulator+=dt;
      const steps=Math.min(maxPhysicsSteps,Math.floor((accumulator+1e-9)/physicsStep));
      for(let i=0;i<steps;i++)tick(physicsStep);
      accumulator=Math.max(0,accumulator-steps*physicsStep);
      const targetEye=p.y+eyeHeight;
      eyeY=eyeY===null||!dt?targetEye:targetEye+Math.max(-.10,Math.min(.10,(eyeY-targetEye)*Math.exp(-dt*18)));
      camera.position.set(p.x,eyeY,p.z);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
    },stop};
}
