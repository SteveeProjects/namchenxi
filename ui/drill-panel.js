import {commands,MarchRound,marchTimes,marchTempos,timingPosition,timingZone,applyDrillResult} from '../src/drill.js';

export function mountDrill({host,run,sound,timingBonus=0,onAction,onBeat,onChange,onDone,onPrompt,scheduleCounts}){
  host.hidden=false;
  host.innerHTML=`<div class="ncx-drill">
    <header><strong data-command></strong><span data-step></span></header>
    <p data-instruction></p>
    <div class="ncx-drill-track" aria-hidden="true"><div data-zone></div><div data-mark></div><div data-beats></div></div>
    <p data-rhythm></p>
    <p data-result role="status"></p>
    <button type="button" data-hit>TAP <kbd>Space / E</kbd></button>
    <button type="button" data-assist hidden>Bật hỗ trợ canh nhịp</button>
  </div>`;
  const node=selector=>host.querySelector(selector);
  const title=node('[data-command]'),step=node('[data-step]'),instructions=node('[data-instruction]');
  const track=node('.ncx-drill-track'),zone=node('[data-zone]'),mark=node('[data-mark]'),beats=node('[data-beats]');
  const rhythmLabel=node('[data-rhythm]'),status=node('[data-result]'),hit=node('[data-hit]'),assist=node('[data-assist]');
  const dots=marchTimes.map(()=>{
    const dot=document.createElement('span');beats.append(dot);return dot;
  });
  const eventController=new AbortController(),{signal}=eventController;
  let frame=0,started=0,readyAt=0,action='',rhythm=null,beatVisual=0,cancelSounds=[],stopped=false;
  const clock=()=>performance.now();
  const cancelAudio=()=>{for(const cancel of cancelSounds)cancel?.();cancelSounds=[];};
  function cleanup(){
    stopped=true;cancelAnimationFrame(frame);cancelAudio();eventController.abort();
    host.remove();document.body.classList.remove('drilling');
  }
  function controls(){
    assist.hidden=run.failures<3||run.assisted;
    hit.disabled=Boolean(readyAt||document.hidden);
  }
  function start(now){
    if(run.index===run.sequence.length){cleanup();onDone();return;}
    status.textContent='';readyAt=0;started=now;beatVisual=0;action=run.sequence[run.index];
    rhythm=action==='march'?new MarchRound(run.assisted):null;
    title.textContent=commands[action].label;
    step.textContent=(run.index+1)+' / '+run.sequence.length;
    track.dataset.type=rhythm?'rhythm':'timing';
    instructions.textContent=rhythm?'Trúng 7/8 nhịp xanh'
      : 'Bấm khi vạch vào vùng xanh';
    rhythmLabel.hidden=!rhythm;
    onPrompt?.(action);
    if(rhythm){
      // Schedule against the Web Audio clock once. Drawing and input see the same target times.
      const stopCounts=scheduleCounts?.(marchTimes);
      cancelSounds=stopCounts?[stopCounts]:marchTimes.map((t,i)=>sound(i%2?590:780,.058,.055,'sfx',undefined,t));
      zone.style.width='19%';zone.style.left='20%';
      for(const dot of dots)dot.dataset.result='';
    }else{
      const width=Math.min(.65,timingZone(action,run.assisted)+timingBonus)*100;
      zone.style.width=width+'%';zone.style.left=(50-width/2)+'%';
    }
    controls();
  }
  function result(correct,now){
    cancelAudio();
    status.textContent=correct?(rhythm?'Đúng '+rhythm.score+'/8 nhịp.':'Đúng nhịp.')
      :rhythm?'Đúng '+rhythm.score+'/8 nhịp. Làm lại từ động tác đầu.':'Sai nhịp. Thử lại động tác này.';
    status.dataset.result=correct?'ok':'miss';
    sound(correct?740:240,.13,.088);
    onAction(action,correct);
    applyDrillResult(run,correct);
    onChange();
    readyAt=now+(rhythm?950:650);
    controls();
  }
  function elapsed(now){return Math.max(0,(now-started)*.001);}
  function press(event){
    if(stopped||readyAt||document.hidden)return;
    const now=clock(),stamp=event?.timeStamp;
    const seconds=elapsed(Number.isFinite(stamp)&&stamp>=started&&Math.abs(now-stamp)<200?stamp:now);
    if(rhythm){
      const accepted=rhythm.input(seconds);
      if(accepted!==null){
        status.textContent=accepted?'Trúng nhịp.':'Lệch nhịp.';
        status.dataset.result=accepted?'ok':'miss';
        if(!accepted)sound(280,.06,.042);
      }
      return;
    }
    const correct=Math.abs(timingPosition(seconds)-.5)<=Math.min(.65,timingZone(action,run.assisted)+timingBonus)/2;
    result(correct,now);
  }
  function render(now){
    if(stopped||document.hidden)return;
    if(readyAt){
      if(now>=readyAt)start(now);
    }else if(rhythm){
      const seconds=elapsed(now);
      rhythm.update(seconds);
      const remaining=marchTimes.findIndex(t=>seconds<t+rhythm.window);
      const number=remaining<0?8:remaining+1;
      const label='Nhịp '+number+'/8 · '+marchTempos[number-1]+' BPM · Trúng '+rhythm.score;if(rhythmLabel.textContent!==label)rhythmLabel.textContent=label;
      for(let i=0;i<dots.length;i++){
        const delta=marchTimes[i]-seconds,x=.295+delta*.77;
        dots[i].style.left=(x*100)+'%';
        dots[i].hidden=x<0||x>1;
        dots[i].dataset.result=rhythm.hits[i]===true?'ok':rhythm.hits[i]===false?'miss':'';
      }
      while(beatVisual<8&&seconds>=marchTimes[beatVisual]){
        if(seconds-marchTimes[beatVisual]<.14)onBeat(beatVisual);
        beatVisual++;
      }
      if(rhythm.complete&&seconds>=marchTimes.at(-1)+rhythm.window)result(rhythm.score>=7,now);
    }else mark.style.left=timingPosition(elapsed(now))*100+'%';
    if(!stopped)frame=requestAnimationFrame(render);
  }
  hit.addEventListener('click',press,{signal});
  addEventListener('keydown',event=>{
    if(event.code!=='Space'&&event.code!=='KeyE')return;
    if(event.code==='Space'&&document.activeElement===assist)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey)press(event);
  },{capture:true,signal});
  assist.addEventListener('click',()=>{
    run.assisted=true;
    onChange();cancelAudio();start(clock());hit.focus();
  },{signal});
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(frame);cancelAudio();controls();
    if(document.hidden)return;
    status.textContent='Đã trở lại. Thực hiện tiếp động tác hiện tại.';
    start(clock());
    if(!stopped)frame=requestAnimationFrame(render);
  },{signal});
  start(clock());
  if(!stopped){hit.focus({preventScroll:true});frame=requestAnimationFrame(render);}
  return cleanup;
}
