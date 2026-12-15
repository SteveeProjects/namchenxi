import * as T from '../preview/vendor/three.module.js';
import {clone as cloneRig} from '../preview/vendor/utils/SkeletonUtils.js';
import {GLTFLoader} from '../preview/vendor/loaders/GLTFLoader.js';
import {WalkSurface,cellOf,indexDoors} from './walk.js';

const loader=new GLTFLoader(),cache=new Map(),propBounds=new WeakMap();
export const namForms=[
  ['nam-v54','Nam V54 · nguyên bản'],
  ['nam-funny','Nam Funny Source'],
  ['nam-r2','Nam R2'],
];

function asset(kind,key){
  const id=kind+'/'+key;
  if(!cache.has(id)){
    const url=new URL('../assets/game/'+id+'.glb',import.meta.url);
    cache.set(id,loader.loadAsync(url.href).catch(error=>{cache.delete(id);throw error;}));
  }
  return cache.get(id);
}

export async function prop(key,height,maxWidth=Infinity){
  const {scene}=await asset('items',key);
  let bounds=propBounds.get(scene);
  if(!bounds){
    const box=new T.Box3().setFromObject(scene,true);
    if(box.isEmpty()||!Number.isFinite(box.min.y))throw new Error('Model vật phẩm không có giới hạn hợp lệ: '+key);
    bounds={bottom:box.min.y,center:box.getCenter(new T.Vector3()),size:box.getSize(new T.Vector3())};
    propBounds.set(scene,bounds);
  }
  const mesh=scene.clone();
  const {bottom,center,size}=bounds;
  const scale=Math.min(height/Math.max(.001,size.y),maxWidth/Math.max(.001,size.x,size.z));
  const group=new T.Group(),normalized=new T.Group();
  normalized.scale.setScalar(scale);
  normalized.position.set(-center.x*scale,-bottom*scale,-center.z*scale);
  normalized.add(mesh);group.add(normalized);return group;
}

export async function actor(key,height){
  const loaded=await asset('characters',key),scene=cloneRig(loaded.scene);
  const {animations}=loaded;
  const root=new T.Group(),heading=new T.Group(),pivot=new T.Group();
  root.name=key;root.add(heading);heading.add(pivot);pivot.add(scene);
  // Thảo's face points along local -Z, whereas the navigation heading is +Z.
  heading.rotation.y=key==='thao'?Math.PI:0;
  const box=new T.Box3().setFromObject(scene),center=box.getCenter(new T.Vector3());
  const scale=height/Math.max(.001,box.max.y-box.min.y);
  pivot.scale.setScalar(scale);
  pivot.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
  scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  const mixer=new T.AnimationMixer(scene);
  let state='',current;
  function change(name){
    if(state===name)return;
    state=name;
    const clip=animations.find(a=>a.name.toLowerCase()===name)||animations.find(a=>a.name.toLowerCase().includes(name))||animations[0];
    if(!clip)return;
    const next=mixer.clipAction(clip);
    if(next!==current){current?.fadeOut(.15);next.reset().fadeIn(.15).play();current=next;}
  }
  return {root,update(state,dt,speed){
    change(state);
    const reference=state==='run'?3.1:1.65;
    mixer.timeScale=state==='idle'||speed===undefined?1:T.MathUtils.clamp(speed/reference,.60,1.55);
    mixer.update(dt);
  }};
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const flatDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export class CampusRoutes{
  constructor(map){
    this.map=map;
    const {nodes,links}=map.getNavigation();
    this.nodes=new Map(nodes.map(n=>[n.id,{x:n.position[0],y:n.position[1],z:n.position[2]}]));
    this.nodeCells=Array.from({length:625},()=>[]);
    let order=0;
    for(const [id,point] of this.nodes)this.nodeCells[cellOf(point.x,point.z)].push({id,point,order:order++});
    this.links=new Map(nodes.map(n=>[n.id,[]]));
    for(const edge of links){
      const length=distance(this.nodes.get(edge.from),this.nodes.get(edge.to));
      this.links.get(edge.from).push({id:edge.to,door:edge.doorId,length});
      if(edge.bidirectional)this.links.get(edge.to).push({id:edge.from,door:edge.doorId,length});
    }
    this.surface=new WalkSurface(map.getColliders(null,{includeDoors:false}),indexDoors(map));
  }
  point(id){
    const p=this.nodes.get(id);
    if(!p)throw new Error('Thiếu điểm trên bản đồ '+id);
    return {...p};
  }
  nearest(p){
    let best=null,gap=Infinity;
    for(const [id,q] of this.nodes){
      const d=Math.hypot(p.x-q.x,(p.y-q.y)*3,p.z-q.z);
      if(d<gap){best=id;gap=d;}
    }
    return best;
  }
  path(from,to,avoid){
    if(!this.nodes.has(from)||!this.nodes.has(to))return [];
    const toPoint=this.nodes.get(to),g=new Map([[from,0]]),prev=new Map(),todo=new Set([from]);
    const scores=new Map([[from,distance(this.nodes.get(from),toPoint)]]);
    while(todo.size){
      let best=Infinity,id;
      for(const k of todo){
        const f=scores.get(k);
        if(f<best){best=f;id=k;}
      }
      todo.delete(id);
      if(id===to){
        const path=[];
        for(let next=to;prev.has(next);){
          const step=prev.get(next);path.unshift({id:next,from:step.from,point:this.nodes.get(next),door:step.door});next=step.from;
        }
        return path;
      }
      for(const edge of this.links.get(id)){
        if(avoid&&avoid.from===id&&avoid.to===edge.id)continue;
        if(edge.door&&this.map.isDoorLocked(edge.door))continue;
        const cost=g.get(id)+edge.length;
        if(cost>=(g.get(edge.id)??Infinity))continue;
        g.set(edge.id,cost);scores.set(edge.id,cost+distance(this.nodes.get(edge.id),toPoint));
        prev.set(edge.id,{from:id,door:edge.door});todo.add(edge.id);
      }
    }
    return [];
  }
  lineClear(from,to,ignore){return this.surface.lineClear(from,to,ignore);}
  canSee(from,to){
    return this.lineClear({...from,y:from.y+1.38},{...to,y:to.y+1.30});
  }
  sectorLead(agent,p){
    const from=this.nearestVisible(agent.position);
    if(!from)return null;
    const candidates=this.nearbyNodes(p,7,30,.55);
    // A report points to a nearby route node, never the player's exact position.
    return candidates.slice(0,12).find(c=>c.id!==from&&this.path(from,c.id).length)?.id??null;
  }
  create(position){
    return {position:{...position},next:[],goal:null,refresh:0,angle:Math.PI,speed:0};
  }
  nearbyNodes(p,min,max,level=3.5){
    const out=[];
    const lo=cellOf(p.x-max,p.z-max),hi=cellOf(p.x+max,p.z+max);
    for(let row=Math.floor(lo/25);row<=Math.floor(hi/25);row++){
      for(let col=lo%25;col<=hi%25;col++){
        for(const {id,point:q,order} of this.nodeCells[row*25+col]){
          if(Math.abs(q.y-p.y)>level)continue;
          const d=Math.hypot(p.x-q.x,p.z-q.z);
          if(d>=min&&d<=max)out.push({id,d,order});
        }
      }
    }
    out.sort((a,b)=>a.d-b.d||a.order-b.order);
    return out;
  }
  /** True when a walker body can cross the straight segment without clipping a wall, desk or closed door. */
  bodyClear(from,to){
    const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
    if(d<.05)return Math.abs(from.y-to.y)<.45;
    const probe={...from},samples=Math.ceil(d/.19);
    for(let i=1;i<=samples;i++){
      const t=i/samples;
      if(!this.surface.step(probe,from.x+dx*t,from.z+dz*t))return false;
    }
    return Math.abs(probe.y-to.y)<.45;
  }
  intercept(agent,target,velocity){
    const gap=flatDistance(agent.position,target),speed=Math.hypot(velocity.x,velocity.z);
    if(gap<3.2||speed<1.5||Math.abs(agent.position.y-target.y)>.8)return target;
    const lead=Math.min(.65,gap*.056,3.5/speed);
    const ahead={x:target.x+velocity.x*lead,y:target.y,z:target.z+velocity.z*lead};
    if(this.bodyClear(target,ahead))return ahead;
    // If the far projection overshoots a corner, use a shorter reachable lead.
    const nearer={x:(target.x+ahead.x)*.5,y:target.y,z:(target.z+ahead.z)*.5};
    return this.bodyClear(target,nearer)?nearer:target;
  }
  /** Nearest route node the walker can reach in a straight line, so pathing never starts behind a wall. */
  nearestVisible(p,maxDistance=14){
    const candidates=this.nearbyNodes(p,0,maxDistance,1.15);
    for(const candidate of candidates.slice(0,14)){
      if(this.bodyClear(p,this.nodes.get(candidate.id)))return candidate.id;
    }
    return null;
  }
  face(agent,dx,dz,dt){
    if(Math.abs(dx)<1e-6&&Math.abs(dz)<1e-6)return;
    const heading=Math.atan2(dx,dz);
    const turn=Math.atan2(Math.sin(heading-agent.angle),Math.cos(heading-agent.angle));
    if(Math.abs(turn)>1.15)agent.angle=heading;
    else agent.angle+=turn*Math.min(1,dt*16);
  }
  /**
   * Smart pursuit: walk straight only when the body actually fits. Otherwise fall back
   * to the navigation graph and re-use the reliable path follower. `stop` keeps the
   * NPC from standing inside the player after a catch.
   */
  chase(agent,target,speed,dt,{stop=0}={}){
    if(dt<=0){agent.speed=0;return false;}
    const p=agent.position;
    const goal=typeof target==='string'?this.nodes.get(target):target;
    if(!goal)return false;
    const gap=flatDistance(p,goal);
    if(Math.abs(goal.y-p.y)<.65&&gap<=stop+.02){agent.speed=0;return false;}
    agent.directProbeTime=(agent.directProbeTime??0)-dt;
    let direct=false;
    if(gap>.05&&Math.abs(goal.y-p.y)<.7){
      const probe=agent.directProbe;
      if(probe&&agent.directProbeTime>0&&flatDistance(probe.target,goal)<.65&&flatDistance(probe.from,p)<.9){
        direct=probe.clear;
      }else{
      // Chỉ soi trước 7 m: đủ để né tường gần, nhưng không quét cả đường dài mỗi frame.
      const look=Math.min(gap,7),inv=1/gap;
        direct=this.bodyClear(p,{x:p.x+(goal.x-p.x)*inv*look,y:p.y,z:p.z+(goal.z-p.z)*inv*look});
        agent.directProbe={target:{...goal},from:{...p},clear:direct};
        agent.directProbeTime=.14;
      }
    }
    if(direct){
      const dx=goal.x-p.x,dz=goal.z-p.z,len=Math.hypot(dx,dz)||1;
      const amount=Math.min(gap-stop,speed*dt),prevX=p.x,prevZ=p.z;
      this.surface.move(p,dx*amount/len,dz*amount/len);
      const travelled=Math.hypot(p.x-prevX,p.z-prevZ);
      if(travelled>=amount*.3||travelled>.012){
        agent.blockedFor=0;
        this.face(agent,p.x-prevX,p.z-prevZ,dt);
        agent.speed=travelled/Math.max(.001,dt);
        return true;
      }
      // Sight is clear but a prop corner still blocks the exact body line.
      agent.blockedFor=(agent.blockedFor??0)+dt;
      this.face(agent,dx,dz,dt);
      // A closed door or a corner can invalidate the cached line immediately.
      agent.directProbeTime=0;
      if(agent.blockedFor>=.23){agent.blockedFor=0;agent.next=[];agent.refresh=0;}
      else{agent.speed=0;return false;}
    }
    return this.move(agent,target,speed,dt,{stop});
  }
  move(agent,target,speed,dt,{stop=0}={}){
    if(dt<=0){agent.speed=0;return false;}
    const p=agent.position;
    const point=typeof target==='string'?null:target;
    agent.goalSample=(agent.goalSample??0)-dt;
    agent.avoidTime=(agent.avoidTime??0)-dt;
    if(typeof target==='string')agent.sampledGoal=target;
    else if(agent.goalSample<=0){
      agent.sampledGoal=this.nearestVisible(target);
      agent.goalSample=.28;
    }
    const goalId=agent.sampledGoal;
    if(!goalId||!this.nodes.has(goalId)){agent.speed=0;return false;}
    agent.refresh=Math.max(0,(agent.refresh??0)-dt);
    while(agent.next?.length&&flatDistance(p,agent.next[0].point)<.46&&Math.abs(p.y-agent.next[0].point.y)<.75)agent.next.shift();
    const stepClosed=agent.next?.[0]?.door&&this.map.isDoorLocked(agent.next[0].door);
    const goalChanged=agent.goal!==goalId;
    const needsPath=stepClosed||goalChanged||!agent.next?.length;
    if(needsPath&&(agent.refresh<=0||stepClosed)){
        const nearestId=this.nearestVisible(p);
        const path=this.path(nearestId,goalId,agent.avoidTime>0?agent.avoid:null);
        agent.goal=goalId;
        agent.failed=nearestId!==goalId&&!path.length;
        agent.next=path;
        agent.refresh=agent.failed?1.1:.55;
        if(nearestId&&(path.length||nearestId===goalId)&&flatDistance(p,this.nodes.get(nearestId))>.46)
          agent.next.unshift({point:this.nodes.get(nearestId)});
    }
    // Remove waypoints that are already directly reachable (funnel smoothing).
    while(agent.next?.length>1){
      const next=agent.next[1].point;
      if(agent.next[0].door||Math.abs(next.y-p.y)>.55||!this.bodyClear(p,next))break;
      if(agent.next[1].door&&this.map.isDoorLocked(agent.next[1].door))break;
      agent.next.shift();
    }
    const step=agent.next?.[0];
    if(!step){
      // Graph ended at the nearest node: close the last metres to a point target.
      if(point&&flatDistance(p,point)>stop+.05&&Math.abs(point.y-p.y)<1.35&&this.bodyClear(p,point)){
        const dx=point.x-p.x,dz=point.z-p.z,len=Math.hypot(dx,dz)||1;
        const amount=Math.min(flatDistance(p,point)-stop,speed*dt),prevX=p.x,prevZ=p.z;
        this.surface.move(p,dx*amount/len,dz*amount/len);
        const travelled=Math.hypot(p.x-prevX,p.z-prevZ);
        if(travelled>0&&travelled>=amount*.34){
          this.face(agent,p.x-prevX,p.z-prevZ,dt);
          agent.speed=travelled/Math.max(.001,dt);
          return true;
        }
      }
      agent.speed=0;
      return false;
    }
    if(step.door&&!this.map.isDoorLocked(step.door)&&!this.map.getDoor(step.door).gate
      && Math.abs(p.y-step.point.y)<.85&&flatDistance(p,step.point)<3.1)
      this.map.setDoorAngle(step.door,this.map.getDoor(step.door).openYaw);
    const dest=step.point,dx=dest.x-p.x,dz=dest.z-p.z,len=Math.hypot(dx,dz)||1;
    const amount=Math.min(len,speed*dt),prevX=p.x,prevZ=p.z;
    this.surface.move(p,dx*amount/len,dz*amount/len);
    const travelled=Math.hypot(p.x-prevX,p.z-prevZ);
    if(travelled<amount*.29){
      agent.blockedFor=(agent.blockedFor??0)+dt;
      // Sidestep around door frames and desk corners before rebuilding the path.
      if(agent.blockedFor>.22&&agent.blockedFor<=.9){
        const side=agent.sideStep??1;
        this.surface.move(p,-dz/len*side*speed*dt*.65,dx/len*side*speed*dt*.65);
        const sidestep=Math.hypot(p.x-prevX,p.z-prevZ);
        if(sidestep>dt*.1){
          this.face(agent,p.x-prevX,p.z-prevZ,dt);
          agent.speed=sidestep/dt;
          return true;
        }
      }
      if(agent.blockedFor>.9){
        agent.blockedFor=0;agent.sideStep=-(agent.sideStep??1);
        agent.avoid={from:step.from,to:step.id};agent.avoidTime=3;
        agent.next=[];agent.refresh=0;agent.goal=null;
      }
      agent.speed=0;
      return false;
    }
    agent.blockedFor=0;
    this.face(agent,p.x-prevX,p.z-prevZ,dt);
    agent.speed=travelled/Math.max(.001,dt);
    return true;
  }
}
