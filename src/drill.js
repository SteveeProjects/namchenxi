export const commands={
  attention:{label:'Nghiêm',zone:.35,description:'Đứng thẳng và giữ yên.'},
  ease:{label:'Nghỉ',zone:.35,description:'Thả lỏng vai và giữ vị trí.'},
  left:{label:'Quay trái',zone:.28,turn:Math.PI/2},
  right:{label:'Quay phải',zone:.28,turn:-Math.PI/2},
  stand:{label:'Đứng lên',zone:.32,description:'Trở lại tư thế đứng.'},
  sit:{label:'Ngồi xuống',zone:.32,description:'Hạ người tại chỗ.'},
  march:{label:'Bước đều'},
  half:{label:'Quay nửa vòng',zone:.25,turn:Math.PI},
  full:{label:'Quay một vòng',zone:.22,turn:-Math.PI*2},
};
export const marchTempos=[80,80,95,95,110,110,125,125];
export const marchTimes=marchTempos.reduce((times,bpm)=>[...times,(times.at(-1)??.25)+60/bpm],[]);
const pick=(values,random)=>values[Math.floor(random()*values.length)];
const standing=['attention','ease','left','right','half','full','sit'];

export function makeDrill(random=Math.random){
  const length=5,sequence=[];
  const rhythmIndex=1+Math.floor(random()*(length-1));
  for(let i=0;i<length;i++){
    const previous=sequence.at(-1);
    if(previous==='sit'){sequence.push('stand');continue;}
    if(i===rhythmIndex){sequence.push('march');continue;}
    const canSit=i<length-1&&i+1!==rhythmIndex;
    sequence.push(pick(standing.filter(id=>!sequence.includes(id)&&(id!=='sit'||canSit)),random));
  }
  return {sequence,index:0,failures:0,assisted:false,stage:'active'};
}

export function restoreDrill(value){
  if(!value||!Array.isArray(value.sequence)||value.sequence.length<3||value.sequence.length>5)return null;
  let seated=false,marches=0;
  for(const command of value.sequence){
    if(!Object.hasOwn(commands,command)||(seated&&command!=='stand')||(!seated&&command==='stand'))return null;
    seated=command==='sit';
    if(command==='march')marches++;
  }
  if(seated||marches!==1)return null;
  const index=Number.isInteger(value.index)?Math.max(0,Math.min(value.sequence.length,value.index)):0;
  const sequence=[...value.sequence];
  while(sequence.length<5)sequence.push(standing.find(id=>id!=='sit'&&!sequence.includes(id)));
  return {...value,sequence,index,failures:Math.max(0,Math.min(999,Math.trunc(value.failures)||0)),
    assisted:value.assisted===true,stage:'active'};
}

export function applyDrillResult(run,correct){
  if(correct){run.index++;return;}
  run.failures++;
  if(run.sequence[run.index]==='march')run.index=0;
}
export function timingPosition(seconds){
  const phase=Math.max(0,seconds)%2;
  return phase<=1?phase:2-phase;
}
export function timingZone(id,assisted){
  return commands[id].zone+(assisted?.12:0);
}

export class MarchRound {
  constructor(assisted=false){this.hits=Array(8).fill(null);this.window=assisted?.24:.18;this.lastInput=-Infinity;}
  update(seconds){
    for(let i=0;i<marchTimes.length;i++){
      if(this.hits[i]===null&&seconds>marchTimes[i]+this.window)this.hits[i]=false;
    }
  }
  input(seconds){
    if(seconds-this.lastInput<.1)return null;
    this.lastInput=seconds;
    this.update(seconds);
    let nearest=0;
    for(let i=1;i<8;i++)if(Math.abs(seconds-marchTimes[i])<Math.abs(seconds-marchTimes[nearest]))nearest=i;
    if(this.hits[nearest]!==null)return null;
    const ok=Math.abs(seconds-marchTimes[nearest])<=this.window;
    this.hits[nearest]=ok;
    return ok;
  }
  get score(){return this.hits.filter(hit=>hit===true).length;}
  get complete(){return this.hits.every(hit=>hit!==null);}
}
