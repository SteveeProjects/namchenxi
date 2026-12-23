export const limits=['30','45','60','90','120','144','165','240'];
export function frameLimit(value){
  return limits.includes(String(value))?String(value):'max';
}
export class FramePacer{
  reset(value){
    const cap=frameLimit(value);
    this.interval=cap==='max'?0:1000/Number(cap);
    this.due=null;
  }
  ready(now){
    if(!this.interval)return true;
    if(this.due!==null&&now<this.due-.2)return false;
    if(this.due===null||now-this.due>=this.interval)this.due=now;
    this.due+=this.interval;
    return true;
  }
}
export const profiles={
  low:{detail:0,wind:0,filter:1,shadow:0,minimum:.60},
  medium:{detail:0,wind:1,filter:4,shadow:1,minimum:.80},
  high:{detail:1,wind:2,filter:8,shadow:2,minimum:.78},
  ultra:{detail:2,wind:3,filter:12,shadow:3,minimum:.80}
};
