import {read,write} from '../ui/settings.js';

const key='ncx.v57.exploration';
const speeds=[.5,1,2,4];
export function createExploration({map,walker,setTime,setAuto,getTime,getAuto,setClock}){
  const spawn=map.getNavigation().nodes.find(node=>node.id==='gate.threshold').position;
  const [x,y,z]=spawn;
  let paused=false,openPause=()=>{},feedback='';
  let saved;
  try{saved=JSON.parse(read(key));}catch{}
  let speed=speeds.includes(saved?.speed)?saved.speed:1;
  const hour=Number.isFinite(saved?.hour)?Math.max(0,Math.min(1439/60,saved.hour)):12;
  let power=['normal','partial','blackout'].includes(saved?.power)?saved.power:'normal';
  const persist=()=>write(key,JSON.stringify({hour:getTime(),cycling:getAuto(),speed,power}));
  const applyPower=()=>{
    map.power.reset();
    if(power==='partial')map.power.setZone('building.A',false);
    if(power==='blackout')map.power.blackout();
  };
  applyPower();
  setTime(hour);setClock(hour);setAuto(saved?.cycling===true);
  for(const door of map.getDoors()){
    map.setDoorLocked(door.id,Boolean(door.gate));
    if(!door.gate)map.setDoorAngle(door.id,door.closedYaw);
  }
  const reset=()=>{walker.teleport({x,y,z},0);feedback='Đã trở về cổng trường.';};
  walker.configure({stamina:false,animateDoors:true,gameSpawn:{x,y,z},pause:()=>paused,onReset:reset,
    onPause:()=>{if(paused)return false;openPause();},
    onDoorFeedback:value=>{feedback=value;}});
  return {
    reset,get speed(){return speed;},get time(){return getTime();},get cycling(){return getAuto();},
    takeFeedback(){const text=feedback;feedback='';return text;},
    setPaused(value){paused=value;walker.clearInput();if(value&&document.pointerLockElement)document.exitPointerLock?.();},
    connectUI(fn){openPause=fn;},
    setTime(value){
      if(!Number.isFinite(value))return;
      const next=Math.max(0,Math.min(1439/60,value));
      setTime(next);setClock(next);persist();
    },
    setCycle(value){setClock(getTime());setAuto(value);persist();},
    get power(){return power;},
    setPower(value){if(['normal','partial','blackout'].includes(value)){power=value;applyPower();persist();}},
    setSpeed(value){if(speeds.includes(value)){speed=value;persist();}},
  };
}
