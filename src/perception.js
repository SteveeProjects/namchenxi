export {difficultyProfiles} from './story-director.js';

export function trackSight(agent,now,distance,profile,sample){
  if(now<(agent.sightAt??0))return Boolean(agent.sightConfirmed);
  agent.sightAt=now+(distance<32?.08:distance<46?.16:.65);
  const result=sample();
  if(!result){
    agent.sightSince=undefined;
    agent.sightLevel=0;
    agent.sightPoint=null;
    agent.sightConfirmed=false;
    return false;
  }
  agent.sightSince??=now;
  const kind=typeof result==='string'?result:result.kind;
  const transmission=result.transmission??1;
  const delay=profile.notice*(kind==='peripheral'?1.7:1)*(distance<3?.5:1)/transmission;
  // A more oblique or partially obscured sample must not restart acquisition.
  agent.sightConfirmed=agent.sightConfirmed||kind==='beam'||now-agent.sightSince>=delay;
  agent.sightLevel=agent.sightConfirmed?1:Math.min(1,(now-agent.sightSince+.03)/delay);
  if(agent.sightConfirmed&&result.point){
    agent.sightPoint={...result.point};
    agent.sightObservedAt=now;
  }
  return agent.sightConfirmed;
}
