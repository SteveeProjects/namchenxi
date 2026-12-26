const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const region=p=>[Math.floor(p.x/20),Math.round(p.y/3.6),Math.floor(p.z/20)].join('/');

export class NPCStrategy{
  constructor(routes,random=Math.random){
    this.routes=routes;
    this.random=random;
    this.reset();
  }
  reset(){this.observations=[];this.activity=new Map();this.assignments=new Map();}
  signal(point,time,strength=1,source='EVENT'){
    const key=region(point),prior=this.activity.get(key);
    const [x,y,z]=key.split('/').map(Number);
    const center={x:x*20+10,y:y*3.6,z:z*20+10};
    this.activity.set(key,{position:center,at:time,source,score:Math.min(5,strength+(prior?prior.score*Math.exp((prior.at-time)/35):0))});
    if(this.activity.size>32)this.activity.delete(this.activity.keys().next().value);
  }
  observe(point,time){
    const history=this.observations;
    if(history.length&&time-history.at(-1).at<.12)return;
    history.push({position:{...point},at:time,source:'VISION'});
    while(history.length>1&&time-history[0].at>2.6)history.shift();
    this.signal(point,time,.22,'VISION');
  }
  predict(agent,time,tuning){
    const last=this.observations.at(-1);
    if(!last||time-last.at>1.2||this.observations.length<3)return null;
    const first=this.observations.find(o=>last.at-o.at<=.75);
    const span=last.at-first.at,origin=last.position;
    if(span<.20||Math.abs(origin.y-first.position.y)>1.3)return null;
    const vx=(origin.x-first.position.x)/span,vz=(origin.z-first.position.z)/span,speed=Math.hypot(vx,vz);
    if(speed<1.25||speed>8)return null;
    const graph=this.routes,from=graph.nearestVisible(origin),hunter=graph.nearestVisible(agent.position);
    if(!from||!hunter)return null;
    const limit=Math.min(speed,5.5)*tuning.horizon;
    const candidates=graph.nearbyNodes(origin,3,limit,4).map(({id,d})=>{
      const p=graph.nodes.get(id),alignment=((p.x-origin.x)*vx+(p.z-origin.z)*vz)/(d*speed);
      return {id,d,alignment};
    }).filter(c=>c.alignment>.25).sort((a,b)=>b.alignment-a.alignment).slice(0,7);
    const cost=(point,path)=>path.reduce((s,step,i)=>s+Math.hypot(step.point.x-(path[i-1]?.point??point).x,
      step.point.y-(path[i-1]?.point??point).y,step.point.z-(path[i-1]?.point??point).z)+(step.door?1:0),0);
    const valid=[];
    for(const c of candidates){
      const playerPath=graph.path(from,c.id);
      if(!playerPath.length&&from!==c.id)continue;
      const playerETA=(flat(origin,graph.nodes.get(from))+cost(graph.nodes.get(from),playerPath))/speed;
      if(playerETA<.7||playerETA>tuning.horizon)continue;
      const npcPath=graph.path(hunter,c.id);
      if(!npcPath.length&&hunter!==c.id)continue;
      const npcETA=(flat(agent.position,graph.nodes.get(hunter))+cost(graph.nodes.get(hunter),npcPath))/tuning.chase;
      if(npcETA>playerETA-.25)continue;
      valid.push({...c,playerETA,npcETA,score:2*c.alignment+this.random()*.35, path:playerPath.map(step=>step.id)});
    }
    valid.sort((a,b)=>b.score-a.score);
    const pick=valid[0];
    return pick?{...pick,confidence:Math.max(0,pick.alignment*(1-pick.playerETA/8)),at:last.at,source:'VISION'}:null;
  }
  searchExit(agent,lead,tier,recent=[]){
    const graph=this.routes,from=graph.nearestVisible(agent.position);
    if(!from)return null;
    const speed=Math.hypot(lead.course?.x??0,lead.course?.z??0);
    const radius=lead.noise?8:7+tier;
    const candidates=graph.nearbyNodes(lead,2.1,radius,.65)
      .filter(({id})=>id!==from&&!lead.visited?.includes(id)&&!recent.includes(id))
      .slice(0,8+tier)
      .map(({id,d})=>{
        const point=graph.nodes.get(id);
        const forward=speed>1.25?((point.x-lead.x)*lead.course.x+(point.z-lead.z)*lead.course.z)/(d*speed):0;
        const exits=graph.links.get(id)?.filter(edge=>!edge.door||!graph.map.isDoorLocked(edge.door)).length??0;
        return {id,score:forward*(tier>=3?3.3:2.1)+Math.min(3,exits)*.62-d*.22+this.random()*.9};
      });
    candidates.sort((a,b)=>b.score-a.score);
    return candidates.slice(0,7).find(({id})=>graph.path(from,id).length)?.id??null;
  }

  patrol(id,agent,groups,time,tuning){
    const previous=this.assignments.get(id);
    if(previous&&previous.until>time)return previous.group;
    const graph=this.routes,from=graph.nearestVisible(agent.position);
    const candidates=groups.map((nodes,index)=>{
      const point=graph.nodes.get(nodes[Math.floor(nodes.length/2)]);
      const occupied=[...this.assignments].filter(([key,a])=>key!==id&&a.group===index&&a.until>time&&key!=='nam').length;
      let interest=0;
      for(const clue of this.activity.values()){
        const d=flat(clue.position,point);
        const ring=Math.max(0,1-Math.abs(d-25)/25);
        interest=Math.max(interest,clue.score*Math.exp((clue.at-time)/35)*ring/(1+Math.abs(clue.position.y-point.y)));
      }
      return {index,occupied,node:nodes[0],score:(index===agent.homeZone?1.2:0)+interest*(tuning.activity+(id==='nam'?.25:0))
        -occupied*3-(previous?.group===index?3.2:0)-(agent.preferredZones?.includes(index)===false?2.5:0)-flat(agent.position,point)*.011+this.random()*.6};
    }).sort((a,b)=>b.score-a.score);
    const canReach=c=>from&&(from===c.node||graph.path(from,c.node).length);
    const alternate=c=>c.index!==previous?.group&&c.occupied===0;
    const selected=candidates.find(c=>alternate(c)&&(!agent.preferredZones||agent.preferredZones.includes(c.index))&&canReach(c))
      ??candidates.find(c=>alternate(c)&&canReach(c))
      ??candidates.find(canReach);
    const group=selected?.index??previous?.group??agent.homeZone??0;
    this.assignments.set(id,{group,until:time+tuning.patrolMin+this.random()*25});
    return group;
  }
  debug(time){
    return {sighting:this.observations.at(-1)??null,activity:[...this.activity.values()].map(a=>({...a,score:a.score*Math.exp((a.at-time)/35)})),assignments:Object.fromEntries(this.assignments)};
  }
}
