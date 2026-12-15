import {loadSettings} from '../ui/settings.js';

const base=new URL('../assets/audio/',import.meta.url);
let context,suspended=false,channels,config=loadSettings(),music=null,wantsMusic=false,resumeLobby=false;
let currentVoice=null,pendingVoice=null,voiceEpoch=0,manifestPromise;
const cooldowns=new Map(),voiceVariants=new Map(),buffers=new Map();
let effects=0,lastAlert=-Infinity;
const subtitle=globalThis.document?.createElement('div');
if(subtitle){
  subtitle.className='ncx-subtitle';
  subtitle.hidden=true;
  subtitle.setAttribute('role','status');
}

function mix(){
  if(music){
    music.volume=config.master*config.music*.88/10000;
    music.muted=config.mute||!config.master||!config.music;
  }
  if(!channels)return;
  const t=context.currentTime, gain=(name,value)=>channels[name].gain.setTargetAtTime(value,t,.09);
  gain('master',config.mute?0:config.master/100);
  gain('voice',config.voice/100*1.3);
  gain('sfx',config.sfx/100);
}
export function configureAudio(value){config=value;mix();if(wantsMusic)void startMusic();}
function driver(){
  if(context)return context;
  const Driver=window.AudioContext||window.webkitAudioContext;
  if(!Driver)return null;
  context=new Driver();
  channels=Object.fromEntries(['master','voice','sfx'].map(name=>[name,context.createGain()]));
  const limiter=context.createDynamicsCompressor();
  limiter.threshold.value=-8;
  limiter.ratio.value=8;
  channels.master.connect(limiter).connect(context.destination);
  for(const name of ['voice','sfx'])channels[name].connect(channels.master);
  mix();
  return context;
}
function decode(file){
  if(!buffers.has(file)){
    const result=fetch(new URL(file,base)).then(response=>{
      if(!response.ok)throw new Error('HTTP '+response.status);
      return response.arrayBuffer();
    }).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{buffers.delete(file);throw error;});
    buffers.set(file,result);
  }
  return buffers.get(file);
}
async function unlock(){
  if(suspended||document.hidden)return;
  try{
    const audio=driver();
    if(!audio)return;
    if(audio.state!=='running')await audio.resume();
    if(!prewarming) {
      prewarming=true;
      void voicesManifest().then(manifest=>Promise.all(manifest.voices
        .filter(entry=>entry.trigger==='detect'&&entry.filePath).map(entry=>decode(entry.filePath))))
        .catch(()=>{prewarming=false;});
    }
  }catch{}
}
for(const type of ['touchend','click','keydown'])globalThis.addEventListener?.(type,event=>{
  if(!event.isTrusted)return;
  // Safari unlocks media only when play() runs directly in the gesture.
  if(wantsMusic)void startMusic();
  else void unlock();
},{capture:true,passive:true});
function lifecycle(){
  if(suspended||document.hidden){
    music?.pause();
    void context?.suspend().catch(()=>{});
    return;
  }
  if(wantsMusic)void startMusic();
  else if(context)void unlock();
}
globalThis.document?.addEventListener('visibilitychange',lifecycle);
globalThis.addEventListener?.('ncx-app-paused',()=>{suspended=true;lifecycle();});
globalThis.addEventListener?.('ncx-app-resumed',()=>{suspended=false;lifecycle();});

async function startMusic(){
  if(!wantsMusic||suspended||document.hidden||config.mute||!config.master||!config.music)return false;
  if(!music){
    music=new Audio(new URL('lobby.mp3',base).href);
    music.loop=true;
    music.preload='metadata';
    mix();
  }
  try{
    if(music.paused)await music.play();
    return !music.paused;
  }catch{return false;}
}
export function lobbyMusic(){
  wantsMusic=true;
  return startMusic();
}
globalThis.addEventListener?.('pageshow',event=>{if(event.persisted&&resumeLobby)void lobbyMusic();});
export function stopLobby(){
  resumeLobby=wantsMusic;
  wantsMusic=false;
  music?.pause();
}
function finishVoice(entry){
  if(currentVoice!==entry)return;
  currentVoice=null;
  subtitle.hidden=true;
  mix();
}
export function stopVoice(character){
  if(!character||pendingVoice?.character===character){voiceEpoch++;pendingVoice=null;}
  if(currentVoice&&(!character||currentVoice.character===character)){
    const entry=currentVoice;
    entry.source.stop();
    finishVoice(entry);
  }
  if(!character){cooldowns.clear();voiceVariants.clear();}
}

let prewarming=false;
function voicesManifest(){
  manifestPromise??=fetch(new URL('voice-manifest.json',base)).then(response=>{
    if(!response.ok)throw new Error('HTTP '+response.status);
    return response.json();
  }).catch(error=>{manifestPromise=null;throw error;});
  return manifestPromise;
}
export function alertTone(){
  if(!context||context.state!=='running'||context.currentTime-lastAlert<.9)return;
  lastAlert=context.currentTime;
  tone(645,.15,.10);
}

export async function voice(character,trigger,{spatial,valid=()=>true}={}){
  if(config.mute||config.voice<=0||!context||context.state!=='running'||suspended||document.hidden)return;
  // An inaudible actor never owns the channel and its clip is never requested.
  if(spatial&&spatial().gain<.045)return;
  try{
    const manifest=await voicesManifest();
    if(!valid())return;
    const choices=manifest.voices.filter(v=>v.characterId===character&&v.trigger===trigger&&v.filePath);
    if(!choices.length)return;
    const key=character+'.'+trigger;
    const index=voiceVariants.get(key)??Math.floor(Math.random()*choices.length);
    const spec=choices[index%choices.length];
    const now=context.currentTime;
    if((cooldowns.get(key)??0)>now||Math.max(currentVoice?.priority??0,pendingVoice?.priority??0)>spec.priority)return;
    voiceVariants.set(key,index+1);
    const epoch=++voiceEpoch;
    pendingVoice={character,priority:spec.priority};
    try{
      const buffer=await decode(spec.filePath);
      if(epoch!==voiceEpoch||!valid()||config.mute||context.state!=='running')return;
      const placement=spatial?.();
      if(placement&&placement.gain<.045)return;
      cooldowns.set(key,context.currentTime+spec.cooldown);
      if(currentVoice){const previous=currentVoice;previous.source.stop();finishVoice(previous);}
      const source=context.createBufferSource(),gain=context.createGain();
      source.buffer=buffer;
      source.connect(gain);
      gain.gain.value=placement?.gain??1;
      if(placement&&context.createStereoPanner){
        const pan=context.createStereoPanner();
        pan.pan.value=placement.pan;
        gain.connect(pan).connect(channels.voice);
      }else gain.connect(channels.voice);
      const entry={source,priority:spec.priority,character};
      currentVoice=entry;
      source.onended=()=>finishVoice(entry);
      source.start();
      if(config.subtitles&&spec.subtitle){
        if(!subtitle.isConnected)document.body.append(subtitle);
        subtitle.textContent=spec.subtitle;
        subtitle.hidden=false;
      }
      mix();
    }finally{if(epoch===voiceEpoch)pendingVoice=null;}
  }catch(error){console.warn('Không nghe được lời thoại.',error);}
}

export function tone(hz,duration=.11,volume=.033){
  if(!context||context.state!=='running'||config.mute||!config.sfx||effects>=8)return;
  const t=context.currentTime,note=context.createOscillator(),amp=context.createGain();
  note.type='triangle';note.frequency.value=hz;
  amp.gain.setValueAtTime(volume,t);
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
  note.connect(amp).connect(channels.sfx);
  effects++;
  note.onended=()=>{effects--;note.disconnect();amp.disconnect();};
  note.start(t);note.stop(t+duration);
}
