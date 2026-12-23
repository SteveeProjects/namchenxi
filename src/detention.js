export const QUIZ_ACTIVE='QUIZ_ACTIVE';
export const DETENTION_ACTIVE='DETENTION_ACTIVE';
export const DETENTION_COMPLETE='DETENTION_COMPLETE';
export const RELEASED='RELEASED';
const teachers={
  thao:{room:'A203',duration:wrong=>10+5*wrong},
  huong:{room:'A2.bay2',duration:wrong=>5+3*wrong},
};
const wrongCount=n=>Number.isFinite(n)?Math.max(0,Math.min(5,Math.trunc(n))):0;

export function createDetentionController({doorsFor,lock,onRelease}){
  let run=null,locked=[];
  function clearLocks(){
    for(const door of locked)lock(door,false);
    locked=[];
  }
  function ensureLocked(){
    const ids=doorsFor(run.room);
    if(!ids?.length){
      console.warn('Detention: missing room exit',run.room);
      return false;
    }
    for(const id of ids)lock(id,true);
    locked=ids;
    return true;
  }
  function release(){
    run.remaining=0;
    run.phase=DETENTION_COMPLETE;
    clearLocks();
    run.phase=RELEASED;
    onRelease(run);
  }
  return {
    get current(){return run;},
    get holding(){return run?.phase===DETENTION_ACTIVE;},
    reset(){clearLocks();run=null;},
    begin(teacher){
      clearLocks();
      run={teacher,room:teachers[teacher].room,phase:QUIZ_ACTIVE,wrong:0,duration:0,remaining:0,reward:null};
      if(run.room)ensureLocked();
    },
    complete(wrong,reward=null){
      if(run?.phase!==QUIZ_ACTIVE)return false;
      run.wrong=wrongCount(wrong);
      run.reward=reward;
      run.duration=run.remaining=teachers[run.teacher].duration(run.wrong);
      if(run.duration>0&&locked.length)run.phase=DETENTION_ACTIVE;
      else release();
      return true;
    },
    tick(seconds){
      if(run?.phase!==DETENTION_ACTIVE||!Number.isFinite(seconds)||seconds<=0)return false;
      run.remaining=Math.max(0,run.remaining-seconds);
      if(run.remaining<=1e-6){release();return true;}
      return false;
    },
    restore(saved){
      clearLocks();run=null;
      if(!saved||!Object.hasOwn(teachers,saved.teacher))return;
      const {teacher,phase}=saved;
      if(![QUIZ_ACTIVE,DETENTION_ACTIVE,DETENTION_COMPLETE,RELEASED].includes(phase))return;
      const wrong=wrongCount(saved.wrong);
      // Old literature saves can still have up to 40 seconds left.
      const limit=teacher==='thao'?40:20;
      const duration=Number.isFinite(saved.duration)?Math.max(0,Math.min(limit,saved.duration)):0;
      run={teacher,phase,room:teachers[teacher].room,wrong,duration,reward:saved.reward??null,
        remaining:Number.isFinite(saved.remaining)?Math.max(0,Math.min(duration,saved.remaining)):0};
      if(phase===QUIZ_ACTIVE&&run.room)ensureLocked();
      if(phase===DETENTION_COMPLETE||phase===DETENTION_ACTIVE&&(!run.remaining||!ensureLocked()))release();
    },
    snapshot(){return run?{...run}:null;},
  };
}
