import {loadSettings} from '../ui/settings.js';

const base=new URL('../assets/audio/',import.meta.url);
const mixKeys={menu:'music',gameplay:'gameplayMusic',chase:'chaseMusic',voice:'voice',
  footsteps:'footsteps',environment:'environment',sfx:'sfx',ui:'uiSound'};
const scenes={calm:['campus-score.mp3','gameplay',.77],suspicious:['pursuit-score.mp3','chase',.24],
  chase:['pursuit-score.mp3','chase',.86],blackout:['blackout-bed.mp3','environment',.75],
  ending:['closing-score.mp3','gameplay',.85]};
const targets={};
const npcVoiceGain=1.22;
const buffers=new Map(),cooldowns=new Map(),voiceVariants=new Map(),vehicles=new Map();
let config=loadSettings(),context,channels,menu,menuNode,menuGain,menuWanted=false,menuPlaying,fadeTimer,menuEnd=0,menuFadeDuration=0;
let appPaused=false,worldReady=false,manifestPromise,currentVoice,pendingVoice,voiceEpoch=0,musicEpoch=0,music,scene='silence',paused=false;
let decodedBytes=0,effects=0,lastUi=-Infinity,lastAlert=-Infinity,nextSpatial=0;
const blocked=()=>appPaused||globalThis.document?.hidden;
const level=name=>config[mixKeys[name]]/100;
const ready=()=>context?.state==='running'&&!blocked();
function gainValue(parameter,value,seconds=.07){
  const at=context.currentTime;
  parameter.cancelScheduledValues(at);
  parameter.setTargetAtTime(value,at,seconds);
}
function mix(){
  if(menu){
    menu.muted=config.mute;
    if(!menuNode)menu.volume=menuEnd?menu.volume:config.master*level('menu')*.88/100;
  }
  if(!context)return;
  targets.master=config.mute?0:config.master/100;
  gainValue(channels.master.gain,targets.master);
  const duck=config.audioDucking&&(currentVoice?.source||context.currentTime<lastAlert+.6)? .43:1;
  for(const name of Object.keys(mixKeys)){
    const musicBus=['menu','gameplay','chase'].includes(name);
    targets[name]=level(name)*(musicBus?duck:1);
    gainValue(channels[name].gain,targets[name]);
  }
  if(music)gainValue(music.gain.gain,paused?music.target*.4:music.target,.16);
}
export function configureAudio(value){config=value;syncSubtitle();mix();if(menuWanted)void startLobby();}
function driver(){
  if(context)return context;
  const Driver=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Driver)return null;
  context=new Driver();
  channels=Object.fromEntries(['master',...Object.keys(mixKeys)].map(name=>[name,context.createGain()]));
  const limiter=context.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=14;limiter.ratio.value=8;
  limiter.attack.value=.004;limiter.release.value=.18;
  channels.master.connect(limiter).connect(context.destination);
  for(const name of Object.keys(mixKeys))channels[name].connect(channels.master);
  mix();
  return context;
}
function decode(file){
  if(!buffers.has(file)){
    const job=fetch(new URL(file,base)).then(response=>{
      if(!response.ok)throw Error('HTTP '+response.status+' · '+file);
      return response.arrayBuffer();
    }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
      decodedBytes+=buffer.length*buffer.numberOfChannels*Float32Array.BYTES_PER_ELEMENT;
      return buffer;
    }).catch(error=>{buffers.delete(file);throw error;});
    buffers.set(file,job);
  }
  return buffers.get(file);
}

function unlock(){
  if(blocked())return;
  try{
    const audio=driver();
    if(audio&&audio.state!=='running')void audio.resume().then(()=>applyScene()).catch(()=>{});
    else if(audio)void applyScene();
  }catch{}
}

function startLobby(){
  if(!menuWanted||blocked()||config.mute||config.master===0||level('menu')===0)return Promise.resolve(false);
  if(!menu){
    menu=new Audio(new URL('lobby.mp3',base).href);
    menu.loop=true;menu.preload='auto';
  }
  try{
    const audio=driver();
    if(audio&&!menuNode){
      menuGain=audio.createGain();menuGain.gain.value=.88;
      menuNode=audio.createMediaElementSource(menu);
      menuNode.connect(menuGain).connect(channels.menu);
      menu.volume=1;
    }
    mix();
    if(menuPlaying)return menuPlaying;
    if(!menu.paused)return Promise.resolve(true);
    const item=menu;
    menuPlaying=Promise.resolve(item.play()).then(()=>!item.paused,()=>false).finally(()=>{menuPlaying=null;});
    return menuPlaying;
  }catch{return Promise.resolve(false);}
}
export function lobbyMusic(){menuWanted=true;const playing=startLobby();unlock();return playing;}
function releaseMenu(){
  clearTimeout(fadeTimer);
  if(!menu)return;
  menu.pause();
  menu.removeAttribute('src');menu.load();
  menuNode?.disconnect();menuGain?.disconnect();
  menu=null;menuNode=null;menuGain=null;menuEnd=0;
}
export function stopLobby(duration=0){
  menuWanted=false;
  if(!menu||menuEnd)return;
  if(!duration||menu.paused){releaseMenu();return;}
  menuFadeDuration=duration;
  menuEnd=performance.now()+duration*1000;
  if(menuGain){
    menuGain.gain.cancelScheduledValues(context.currentTime);
    menuGain.gain.setValueAtTime(menuGain.gain.value,context.currentTime);
    menuGain.gain.linearRampToValueAtTime(0,context.currentTime+duration);
  }else{
    const item=menu,volume=menu.volume;
    const fade=()=>{
      if(menu!==item)return;
      item.volume=volume*Math.max(0,(menuEnd-performance.now())/(duration*1000));
      if(item.volume>0)requestAnimationFrame(fade);
    };
    requestAnimationFrame(fade);
  }
  fadeTimer=setTimeout(releaseMenu,duration*1000);
}
export function gameplayReady(exploration=false){
  stopLobby(1);worldReady=true;
  setMusicScene(exploration?'calm':scene==='silence'?'calm':scene);
  void applyScene();
  prewarmVoices(!exploration);
}
function lifecycle(){
  if(blocked()){
    if(menuEnd)releaseMenu();else menu?.pause();
    syncSubtitle();
    stopWorldLoops();
    void context?.suspend().catch(()=>{});
    return;
  }
  syncSubtitle();
  if(menuWanted)void startLobby();
  if(context)unlock();
}
globalThis.document?.addEventListener('visibilitychange',lifecycle);
globalThis.addEventListener?.('pageshow',lifecycle);
globalThis.addEventListener?.('ncx-app-paused',()=>{appPaused=true;lifecycle();});
globalThis.addEventListener?.('ncx-app-resumed',()=>{appPaused=false;lifecycle();});
for(const type of ['touchend','click','keydown'])globalThis.addEventListener?.(type,event=>{
  if(!event.isTrusted)return;
  if(menuWanted)void startLobby();
  unlock();
  if(type==='click'&&event.target?.closest?.('button:not([disabled])')){
    if(!ready()||context.currentTime<lastUi+.045)return;
    lastUi=context.currentTime;
    tone(570,.055,.035,'ui');
  }
},{capture:true,passive:true});

let scenePending;
export function setMusicScene(next){
  if(next===scene)return;
  scene=next;
  void applyScene();
}
async function applyScene(){
  if(!worldReady||!ready()||scenePending===scene)return;
  const next=scene,entry=scenes[next];
  if(entry&&music?.file===entry[0]){
    music.target=entry[2];mix();return;
  }
  if(!entry&&!music)return;
  const ticket=++musicEpoch;
  scenePending=next;
  try{
    if(!entry){fadeTrack(music);music=null;return;}
    const [file,bus,target]=entry;
    const buffer=await decode(file);
    if(ticket!==musicEpoch||scene!==next||!ready())return;
    fadeTrack(music);
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;source.loop=true;gain.gain.value=0;
    source.connect(gain).connect(channels[bus]);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    music={source,gain,file,target};
    source.start();
    mix();
  }catch(error){console.warn('Không tải được nhạc cảnh.',error);}
  finally{if(ticket===musicEpoch)scenePending=null;}
}
function fadeTrack(track){
  if(!track)return;
  gainValue(track.gain.gain,0,.21);
  track.source.stop(context.currentTime+.88);
}
export function pauseMusic(value){
  paused=value;
  if(value)stopWorldLoops();
  mix();
}

function manifest(){
  return manifestPromise??=(fetch(new URL('voice-manifest.json',base)).then(response=>{
    if(!response.ok)throw Error('HTTP '+response.status);
    return response.json();
  }).catch(error=>{manifestPromise=null;throw error;}));
}
function prewarmVoices(enabled){
  if(!enabled)return;
  void manifest().then(data=>{
    if(context)return Promise.allSettled(data.voices.filter(v=>v.filePath&&['detect','statement'].includes(v.trigger)).map(v=>decode(v.filePath)));
  }).catch(()=>{});
}

let subtitle;
function syncSubtitle(){
  if(!globalThis.document)return;
  if(!subtitle){
    subtitle=document.createElement('div');
    subtitle.className='ncx-subtitle';
    subtitle.innerHTML='<span role="status"></span><button type="button" hidden>Bỏ qua lời thoại</button>';
    subtitle.querySelector('button').onclick=()=>stopVoice(currentVoice?.character);
    document.body.append(subtitle);
  }
  if(!subtitle.isConnected)document.body.append(subtitle);
  subtitle.hidden=blocked()||!config.subtitles||!currentVoice?.text;
  if(!subtitle.hidden){
    subtitle.querySelector('span').textContent=currentVoice.text;
    subtitle.querySelector('button').hidden=!currentVoice.source||currentVoice.source.buffer.duration<3.5;
  }
}
function finishVoice(entry){
  if(entry!==currentVoice)return;
  clearTimeout(entry.timer);
  entry.source?.disconnect();entry.gain?.disconnect();entry.pan?.disconnect();
  currentVoice=null;
  syncSubtitle();mix();
}
export function stopVoice(character){
  if(!character||pendingVoice?.character===character){voiceEpoch++;pendingVoice=null;}
  if(currentVoice&&(!character||currentVoice.character===character)){
    const entry=currentVoice;
    entry.source?.stop();
    finishVoice(entry);
  }
}
export function resetVoices(){stopVoice();cooldowns.clear();voiceVariants.clear();}

export async function voice(character,trigger,{spatial,valid=()=>true,fallback}={}){
  if(blocked()||!valid()||spatial?.().gain<.024)return;
  let spec;
  try{
    const data=await manifest();
    const choices=data.voices.filter(v=>v.characterId===character&&v.trigger===trigger&&v.subtitle);
    const index=voiceVariants.get(character+'.'+trigger)??0;
    spec=choices[index%choices.length];
  }catch{}
  if(!spec&&fallback)spec={subtitle:fallback,priority:4,cooldown:5};
  if(!spec||!valid()||blocked())return;
  const key=character+'.'+trigger, now=performance.now()/1000;
  if((cooldowns.get(key)??0)>now||Math.max(currentVoice?.priority??0,pendingVoice?.priority??0)>spec.priority)return;
  cooldowns.set(key,now+spec.cooldown);
  voiceVariants.set(key,(voiceVariants.get(key)??0)+1);
  const epoch=++voiceEpoch;
  pendingVoice={character,priority:spec.priority};
  let buffer;
  try{
    if(ready()&&spec.filePath&&!config.mute&&level('voice')){
      let limit;
      try{
        buffer=await Promise.race([decode(spec.filePath),new Promise(resolve=>{limit=setTimeout(resolve,2400);})]);
      }catch{}finally{clearTimeout(limit);}
    }
    if(epoch!==voiceEpoch||!valid()||blocked())return;
    const placement=spatial?.();
    if(placement?.gain<.024)return;
    if(currentVoice){const previous=currentVoice;previous.source?.stop();finishVoice(previous);}
    const entry={character,priority:spec.priority,text:spec.subtitle,spatial,valid};
    currentVoice=entry;
    if(buffer&&ready()){
      const source=context.createBufferSource();
      source.buffer=buffer;
      const position=spatialSource(source,'voice',placement,npcVoiceGain);
      Object.assign(entry,{source,...position});
      source.onended=()=>finishVoice(entry);
      source.start();
    }else{
      const seconds=Math.max(1.8,Math.min(5,spec.subtitle.length/16));
      entry.timer=setTimeout(()=>finishVoice(entry),seconds*1000);
    }
    syncSubtitle();mix();
  }finally{if(epoch===voiceEpoch)pendingVoice=null;}
}

export function spatialPlacement(listener,yaw,source,range,occluded=false,enabled=config.spatialAudio){
  const dx=source.x-listener.x,dz=source.z-listener.z;
  const distance=Math.hypot(dx,dz,(source.y-listener.y)*1.55);
  const ratio=distance/range;
  const gain=Math.max(0,1-ratio**2)/(1+1.9*ratio**2)*(occluded&&enabled?.55:1);
  const pan=enabled?Math.max(-.9,Math.min(.9,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(3,Math.hypot(dx,dz)))):0;
  return {gain,pan};
}
function spatialSource(source,bus,placement,volume){
  const gain=context.createGain();
  gain.gain.value=(placement?.gain??1)*volume;
  source.connect(gain);
  const pan=placement&&context.createStereoPanner?.();
  if(pan){
    pan.pan.value=placement.pan;
    gain.connect(pan).connect(channels[bus]);
  }else gain.connect(channels[bus]);
  return {gain,pan};
}
export function tickAudio(){
  const now=performance.now();
  if(now<nextSpatial)return;
  nextSpatial=now+90;
  if(currentVoice?.source&&currentVoice.valid&&!currentVoice.valid())stopVoice(currentVoice.character);
  if(currentVoice?.spatial&&currentVoice.source&&ready()){
    const point=currentVoice.spatial();
    gainValue(currentVoice.gain.gain,point.gain*npcVoiceGain);
    if(currentVoice.pan)gainValue(currentVoice.pan.pan,point.pan);
  }
  if(ready()&&context.currentTime-lastAlert>=.6&&context.currentTime-lastAlert<1.1)mix();
}
export function alertTone(placement){
  if(!ready()||context.currentTime-lastAlert<.9||placement?.gain<.024)return;
  lastAlert=context.currentTime;
  tone(645,.19,.095,'sfx',placement);mix();
}
export function tone(hz,duration=.11,volume=.033,bus='sfx',placement,delay=0){
  if(!ready()||config.mute||!level(bus)||placement?.gain<.016||effects>=18)return;
  const t=context.currentTime+Math.max(0,delay),source=context.createOscillator(),amp=context.createGain();
  source.type='triangle';source.frequency.value=hz;
  amp.gain.setValueAtTime(volume,t);
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
  source.connect(amp);
  const {gain,pan}=spatialSource(amp,bus,placement,1);
  effects++;
  source.onended=()=>{effects--;source.disconnect();amp.disconnect();gain.disconnect();pan?.disconnect();};
  source.start(t);source.stop(t+duration);
  return ()=>{try{source.stop(context.currentTime);}catch{}};
}

const cues={
  step:[.115,105,.32,'footsteps'],run:[.14,85,.38,'footsteps'],
  latch:[.27,149,.35,'sfx'],slip:[.34,410,.35,'sfx'],power:[.55,95,.39,'environment'],
};
const cueBuffers=new Map();
export function effect(id,placement){
  const cue=cues[id];
  if(!ready()||!cue||config.mute||placement?.gain<.016||effects>=18)return;
  const [duration,frequency,volume,bus]=cue;
  if(!level(bus))return;
  if(!cueBuffers.has(id)){
    const buffer=context.createBuffer(1,Math.round(context.sampleRate*duration),context.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const t=i/context.sampleRate,envelope=Math.min(t*550,1)*(1-t/duration)**2;
      const hz=id==='slip'?frequency*(1-t*.9):frequency;
      data[i]=envelope*(Math.sin(2*Math.PI*hz*t)*.54+(Math.random()*2-1)*.42);
    }
    cueBuffers.set(id,buffer);
  }
  const source=context.createBufferSource();source.buffer=cueBuffers.get(id);
  const {gain,pan}=spatialSource(source,bus,placement,bus==='footsteps'&&!placement?volume*.36:volume);
  effects++;
  source.onended=()=>{effects--;source.disconnect();gain.disconnect();pan?.disconnect();};
  source.start();
}
export function stopWorldLoops(){
  for(const id of vehicles.keys())vehicleSound(id);
}
export function vehicleSound(id,point,speed=0){
  let loop=vehicles.get(id);
  if(!ready()||paused||!level('environment')||!point||point.gain<.018||speed<.35){
    if(loop){loop.source.stop();vehicles.delete(id);}
    return;
  }
  if(!loop){
    const source=context.createOscillator();source.type=id==='thinh'?'triangle':'sine';
    loop={source,...spatialSource(source,'environment',point,0)};
    source.onended=()=>{source.disconnect();loop.gain.disconnect();loop.pan?.disconnect();};
    vehicles.set(id,loop);source.start();
  }
  gainValue(loop.source.frequency,id==='generator'?63:(id==='dang'?92:52)+speed*(id==='dang'?22:11),.14);
  gainValue(loop.gain.gain,point.gain*(id==='dang'?.096:.065),.12);
  if(loop.pan)gainValue(loop.pan.pan,point.pan);
}
export function audioStatus(){
  return {context:context?.state,menu:menu?(menu.paused?'paused':'playing'):'stopped',menuTime:menu?.currentTime,
    menuFading:Boolean(menuEnd),menuFadeDuration,scene,track:music?.file,voice:currentVoice?.character,paused,
    decodedBytes,bufferCount:buffers.size,targets:{...targets},levels:Object.fromEntries(['master',...Object.keys(mixKeys)].map(name=>[name,channels?.[name].gain.value]))};
}
