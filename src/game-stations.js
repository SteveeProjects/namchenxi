import * as T from '../preview/vendor/three.module.js';

const desk=new T.MeshStandardMaterial({color:0x755842,roughness:.78});
const steel=new T.MeshStandardMaterial({color:0x343f49,roughness:.61});
const size={x:.66,z:.47,h:.75};
const worktop = new T.BoxGeometry(size.x,.055,size.z);
const leg = new T.BoxGeometry(.041,.665,.041);
const sq=(x,z)=>x*x+z*z;
const dist=(p,a,b)=>{
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=T.MathUtils.clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(.0001,sq(dx,dz)),0,1);
  return Math.sqrt(sq(p.x-a.x-dx*t,p.z-a.z-dz*t));
};
const grounded=new Set(['banana','cleaner','speaker']);

export function placeEvidence(map,routes,stations){
  const links=map.getNavigation().links.map(e=>[routes.nodes.get(e.from),routes.nodes.get(e.to)]);
  const doors=map.getDoors();
  const fixed=map.getColliders(null,{includeDoors:false});
  const rooms=map.getRooms();
  const roomAt=p=>rooms.find(({bounds:[a,b]})=>p.x>=a[0]&&p.x<=b[0]&&p.y+.25>=a[1]&&p.y+.25<=b[1]&&p.z>=a[2]&&p.z<=b[2]);
  const used=[],tables=new Map(),placements=new Map();
  const fits=(x,y,z)=>!used.some(t=>Math.abs(t.y-y)<.5&&sq(t.x-x,t.z-z)<.92**2);
  const awayFromDoors=({x,y,z})=>!doors.some(d=>Math.abs(d.position[1]-y)<.5
    &&sq(x-d.position[0],z-d.position[2])<1.36);
  for(const s of stations.values()){
    if(!s.model)continue;
    const q=s.position,room=roomAt(q);
    if(s.id==='phone'){
      const o=fixed.find(c=>c.id==='A203.r1.c1.desk.collider');
      if(o){
        placements.set(s.id,{x:o.center[0],y:o.center[1]+o.size[1]/2+.003,z:o.center[2],support:o.id});
        used.push({x:o.center[0],y:q.y,z:o.center[2]});
        continue;
      }
    }
    let selected;
    for(const radius of [.94,1.18,1.43,1.66,1.92]){
      if(selected)break;
      for(let j=0;j<16;j++){
        const angle=j*Math.PI/8,qx=q.x+Math.cos(angle)*radius,qz=q.z+Math.sin(angle)*radius;
        const p={x:qx,y:q.y,z:qz};
        if(room){
          const [min,max]=room.bounds;
          if(qx<min[0]+.34||qx>max[0]-.34||qz<min[2]+.25||qz>max[2]-.25)continue;
        }
        if(!fits(qx,p.y,qz)||!awayFromDoors(p))continue;
        if(grounded.has(s.id)){
          const foot={...q};
          if(routes.surface.step(foot,qx,qz)&&Math.abs(foot.y-q.y)<.09&&routes.canSee(q,foot)){
            selected={...foot,y:foot.y,support:'floor'};break;
          }
          continue;
        }
        if(links.some(([a,b])=>Math.min(a.y,b.y)-.28<=p.y&&Math.max(a.y,b.y)+.28>=p.y&&dist(p,a,b)<.61))continue;

        let clear=routes.canSee(q,p),floorY=null;
        for(const dx of [-.30,0,.30])for(const dz of [-.21,0,.21]){
          const foot={...q};
          if(!routes.surface.step(foot,qx+dx,qz+dz)||Math.abs(foot.y-q.y)>.09){clear=false;continue;}
          if(floorY===null)floorY=foot.y;
          else if(Math.abs(floorY-foot.y)>.022)clear=false;
        }
        if(!clear)continue;
        selected={x:qx,y:floorY+size.h,z:qz,floorY,support:'evidence-table.'+s.id};
        break;
      }
    }
    if(!selected){
      const foot={...q};
      for(const radius of [0,.4,.7,1,1.4,1.8]){
        if(selected)break;
        for(let i=0;i<16;i++){
          const angle=i*Math.PI/8,x=q.x+Math.cos(angle)*radius,z=q.z+Math.sin(angle)*radius;
          if(!fits(x,q.y,z)||!routes.surface.step(foot,x,z)||Math.abs(foot.y-q.y)>.09)continue;
          if(room&&roomAt(foot)!==room)continue;
          if(!routes.canSee(q,foot))continue;
          selected={...foot,support:'floor'};
          break;
        }
      }
      if(!selected)throw new Error('Không tìm được mặt đặt cho '+s.id);
    }
    placements.set(s.id,selected);
    used.push({x:selected.x,y:q.y,z:selected.z});
    if(selected.support==='floor')continue;
    const table=new T.Group();
    table.name=selected.support;table.position.set(selected.x,selected.floorY,selected.z);
    const top=new T.Mesh(worktop,desk);
    top.position.y=size.h-.0275;top.castShadow=true;top.receiveShadow=true;table.add(top);
    for(const dx of [-.28,.28])for(const dz of [-.183,.183]){
      const post=new T.Mesh(leg,steel);post.position.set(dx,.359,dz);post.castShadow=true;table.add(post);
    }
    const collider={id:table.name,shape:'box',kind:'obstacle',center:[selected.x,selected.floorY+size.h/2,selected.z],size:[size.x,size.h,size.z]};
    tables.set(s.id,{mesh:table,collider});routes.surface.add(collider);
  }
  return {tables,placements};
}
