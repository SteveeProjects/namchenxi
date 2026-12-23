export const teacherRules={thao:{chance:.7,cooldown:120},huong:{chance:.55,cooldown:240}};
export const teacherGrace=60;
export const teacherRotationSeconds=90;
const teacherSlots={thao:0,huong:1,quang:2};
export const teacherZone=(id,clock)=>(teacherSlots[id]+Math.floor(Math.max(0,clock)/teacherRotationSeconds))%3;
export const namReleaseGrace=12;
export const releaseAreaGrace=25;
export function protectedAfterRelease(now,until,area,position){
  return now<until||Boolean(area&&now<area.until&&Math.abs(position.y-area.y)<1.5
    &&Math.hypot(position.x-area.x,position.z-area.z)<8);
}

export function teacherEncounter(agent,contact,enabled,now,chance,random=Math.random){
  if(!contact){
    if(now-(agent.lastContact??-Infinity)>2)agent.encounterRolled=false;
    return false;
  }
  agent.lastContact=now;
  if(!enabled||agent.encounterRolled)return false;
  agent.encounterRolled=true;
  return random()<chance;
}

export const englishRewardChance=[0,0,.2,.5,.8,1];
export const englishQuestions=[
  ['If I ___ enough time, I would join the school club.',['have','had','will have','has'],1],
  ['The library ___ in 2010.',['built','was built','has built','was building'],1],
  ['Choose the sentence with the same meaning: “An started studying English three years ago.”',
    ['An has studied English for three years.','An studied English since three years.','An will study English in three years.','An had studied English tomorrow.'],0],
  ['The student ___ found the keys went to the guard.',['which','where','who','whose'],2],
  ['To save electricity, please turn ___ the lights when you leave the classroom.',['on','over','up','off'],3],
];

export function detentionPlan(routes,doorNode,agentPosition){
  const lengths=routes.routeDistances(doorNode),from=routes.nearestVisible(agentPosition);
  if(!from)return {goal:null,available:false};
  const paths=routes.routeDistances(from);
  const preferred=[...lengths].filter(([id,d])=>d>=18&&d<=25&&paths.has(id));
  // Choose a side route rather than the classroom doorway or its immediate hall.
  preferred.sort(([a,ad],[b,bd])=>Math.abs(ad-22)-Math.abs(bd-22)||paths.get(a)-paths.get(b));
  if(preferred.length)return {goal:preferred[0][0],available:true};
  const fallback=[...lengths].filter(([id,d])=>d>25&&paths.has(id)).sort((a,b)=>paths.get(a[0])-paths.get(b[0]));
  return {goal:fallback[0]?.[0]??null,available:false};
}
