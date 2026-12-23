// Pick reachable routes, never a point already under the bike.
export function planDiversion(routes,agent,origin,previous,threat){
  const here=agent.position,from=routes.nearestVisible(here);
  if(!from)return null;
  const candidates=routes.nearbyNodes(here,3,35,1).filter(c=>c.id!==from&&c.id!==previous);
  const score=({id,d})=>{
    const p=routes.nodes.get(id);
    return Math.min(18,Math.hypot(p.x-origin.x,p.z-origin.z))-.55*Math.abs(d-12)
      +(threat?Math.min(20,Math.hypot(p.x-threat.x,p.z-threat.z)):0);
  };
  candidates.sort((a,b)=>score(b)-score(a));
  for(const {id} of candidates.slice(0,8)){
    if(routes.path(from,id).length)return id;
  }
  return null;
}
