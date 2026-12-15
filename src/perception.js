export const difficultyProfiles={
  easy:{notice:.78,hearing:.82,search:10},
  normal:{notice:.59,hearing:1,search:14},
  hard:{notice:.36,hearing:1.15,search:18},
};

export function trackSight(agent,now,distance,profile,sample){
  if(now<(agent.sightAt??0))return Boolean(agent.sightConfirmed);
  agent.sightAt=now+(distance<13?.10:distance<32?.17:.26);
  const result=sample();
  if(!result){
    agent.sightSince=undefined;
    agent.sightLevel=0;
    agent.sightConfirmed=false;
    return false;
  }
  agent.sightSince??=now;
  const delay=profile.notice*(result==='peripheral'?1.7:1)*(distance<3?.5:1);
  agent.sightLevel=result==='beam'?1:Math.min(1,(now-agent.sightSince+.03)/delay);
  agent.sightConfirmed=result==='beam'||now-agent.sightSince>=delay;
  return agent.sightConfirmed;
}
