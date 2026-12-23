import {teacherRules} from './npc-policy.js';

export const chapters=[
  'Quay lại trường','Chiếc điện thoại','Bí mật đầu tiên','Điều tra toàn trường',
  'Kiểm tra trạm kỹ thuật','Hồ sơ bị che giấu','Cao trào','Trốn thoát',
];

export const difficultyProfiles={
  easy:{timingBonus:.06,horizon:1.5,interception:.22,patrolMin:50,activity:.25,chase:4.05,vision:24,runHearing:16,catchReach:1.48,thao:.43,huong:.29,dang:.03,wallet:30000,notice:.78,hearing:.82,search:24,pressure:.8,stock:1,code:0},
  normal:{timingBonus:0,horizon:2.6,interception:.50,patrolMin:45,activity:.35,chase:4.78,vision:37,runHearing:26,catchReach:1.79,thao:teacherRules.thao.chance,huong:teacherRules.huong.chance,dang:.05,wallet:20000,notice:.28,hearing:1,search:35,pressure:1,stock:0,code:1},
  hard:{timingBonus:-.015,horizon:3.3,interception:.68,patrolMin:40,activity:.42,chase:4.90,vision:41,runHearing:26,catchReach:1.88,thao:.87,huong:.73,dang:.07,wallet:10000,notice:.26,hearing:1.15,search:43,pressure:1.16,stock:-1,code:2},
  expert:{timingBonus:-.03,horizon:4,interception:.84,patrolMin:35,activity:.48,chase:5.03,vision:46,runHearing:30,catchReach:1.98,thao:.95,huong:.84,dang:.09,wallet:5000,notice:.22,hearing:1.25,search:49,pressure:1.3,stock:-2,code:3},
};

export function chapterFor(state){
  if(state.phase===0)return state.read.guardBriefing?2:1;
  if(state.phase===5)return state.read.reviewedCase?7:6;
  return [1,2,3,4,5,6,8][state.phase]??1;
}

const evidenceRange=(first,last)=>Array.from({length:last-first+1},(_,i)=>'E'+String(first+i).padStart(2,'0'));
export const mainEvidence=evidenceRange(1,14);
export const secretEvidence=evidenceRange(25,32);
export function countEvidence(state,ids){
  let total=0;
  for(const id of ids)if(state.investigation.evidence[id])total++;
  return total;
}

export function endingForEscape(state){
  if(state.phase!==6||!state.investigation.runs.P29?.done)return null;
  if(state.read.secretTransferred&&state.investigation.runs.P44?.done&&countEvidence(state,secretEvidence)===8)return 'secret';
  if(state.read.caseBackedUp&&state.investigation.runs.P20?.done&&state.investigation.runs.P30?.done&&state.investigation.runs.P45?.done
      &&countEvidence(state,mainEvidence)===14)return 'good';
  return 'neutral';
}

export const endingLabels={good:'Kết thúc tốt',neutral:'Kết thúc trung lập',bad:'Kết thúc xấu',secret:'Kết thúc bí mật'};
export const alertLabels=['Tuần tra bình thường','Nghi ngờ','Cảnh giác cao','Chủ động truy tìm','Cao trào'];
export const eventRules={
  'local-outage':{duration:35,cooldown:40},blackout:{duration:32,cooldown:62},
  doors:{duration:35,cooldown:210},patrol:{duration:50,cooldown:160},
  inspection:{duration:35,cooldown:170},stock:{duration:50,cooldown:210},
  'dang-caught':{duration:0,cooldown:150},cctv:{duration:50,cooldown:200},
  battery:{duration:0,cooldown:120},rain:{duration:58,cooldown:40},
};

const number=(value,otherwise=0)=>Number.isFinite(value)?Math.max(0,value):otherwise;
export function restoreDirector(saved,selection,clock){
  return {
    difficulty:Object.hasOwn(difficultyProfiles,saved?.difficulty)?saved.difficulty:selection,
    pressure:Math.min(88,number(saved?.pressure)),detections:Math.trunc(number(saved?.detections)),
    signalAt:number(saved?.signalAt),peak:Math.min(5,Math.max(1,number(saved?.peak,1))),
    nextEventAt:number(saved?.nextEventAt,clock+20),eventIndex:Math.trunc(number(saved?.eventIndex)),
    ending:Object.hasOwn(endingLabels,saved?.ending)?saved.ending:null,
    active:Object.fromEntries(Object.entries(saved?.active??{}).filter(([id,event])=>Object.hasOwn(eventRules,id)&&
      event&&Number.isFinite(event.until))),
    cooldowns:Object.fromEntries(Object.entries(saved?.cooldowns??{}).filter(([id,until])=>Object.hasOwn(eventRules,id)&&Number.isFinite(until))),
  };
}

export function alertLevel(state){
  const chapter=chapterFor(state);
  if(chapter<3)return 1;
  const floor=[1,1,2,2,2,3,4,4][chapter-1];
  const caseProgress=countEvidence(state,mainEvidence)*1.85;
  return Math.min(5,Math.max(floor,1+Math.floor((caseProgress+state.director.pressure)/20)));
}

export function noteAlert(state,amount,detected=false){
  if(chapterFor(state)<3)return;
  const director=state.director;
  director.pressure=Math.min(88,director.pressure+amount*difficultyProfiles[director.difficulty].pressure);
  director.signalAt=state.investigation.clock;
  if(detected)director.detections++;
  director.peak=Math.max(director.peak,alertLevel(state));
}

export function decayAlert(state,dt){
  const director=state.director;
  if(state.investigation.clock-director.signalAt>22)director.pressure=Math.max(0,director.pressure-dt*.9);
  director.peak=Math.max(director.peak,alertLevel(state));
}

export function startEvent(director,id,clock,data={},mandatory=false){
  const rule=eventRules[id];
  if(!rule||director.active[id]||(!mandatory&&clock<(director.cooldowns[id]??0))||
      (!mandatory&&rule.duration&&Object.keys(director.active).length>=2))return false;
  director.cooldowns[id]=clock+rule.duration+rule.cooldown;
  if(rule.duration&&!mandatory)director.active[id]={...data,until:clock+rule.duration};
  return true;
}

export function chooseEvent(director,clock,seed,eligible){
  if(clock<director.nextEventAt||Object.keys(director.active).length>=2)return null;
  const index=director.eventIndex++;
  const roll=Math.imul((seed>>>0)^Math.imul(index+1,0x9e3779b9),0x85ebca6b)>>>0;
  director.nextEventAt=clock+17+roll%14;
  const available=eligible.filter(id=>!director.active[id]&&clock>=(director.cooldowns[id]??0));
  const weather=available.filter(id=>['rain','blackout','local-outage'].includes(id));
  const pool=weather.length&&((roll>>>16)%8!==0)?weather:available;
  return pool.length?pool[(roll>>>8)%pool.length]:null;
}
