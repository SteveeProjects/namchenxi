import * as T from '../preview/vendor/three.module.js';
import {clone as cloneRig} from '../preview/vendor/utils/SkeletonUtils.js';
import {GLTFLoader} from '../preview/vendor/loaders/GLTFLoader.js';
import {NPCVision} from './npc-vision.js';
import {WalkSurface,cellOf,indexDoors} from './walk.js';

const loader=new GLTFLoader(),cache=new Map(),propBounds=new WeakMap();
const replacementModels={
  'nam-current':'Nam_V59',dang:'Dang_V59',thinh:'Thinh_V59',thao:'CoThao_V59_NEW',
  'huong-current':'CoHuong_V59_NEW','guard-v59':'BaoVe_V59',quang:'ThayQuang_V59',an:'An_V59',
};
export const namForms=[
  ['nam-current','Nam V59'],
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
  return normalizedProp(scene,height,maxWidth,key);
}

export async function vehicle(path,height){
  const file=new URL('../assets/'+path,import.meta.url);
  if(!cache.has(file.href))cache.set(file.href,loader.loadAsync(file.href).catch(error=>{cache.delete(file.href);throw error;}));
  const {scene}=await cache.get(file.href);
  return normalizedProp(scene,height,2,path);
}

function normalizedProp(scene,height,maxWidth,key){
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
  const loaded=await asset('characters',replacementModels[key]??key),scene=cloneRig(loaded.scene);
  const {animations}=loaded;
  const root=new T.Group(),heading=new T.Group(),pivot=new T.Group();
  root.name=key;root.add(heading);heading.add(pivot);pivot.add(scene);
  // The supplied rigs face +Z, matching the navigation heading.
  const box=new T.Box3().setFromObject(scene),center=box.getCenter(new T.Vector3());
  const scale=height/Math.max(.001,box.max.y-box.min.y);
  pivot.scale.setScalar(scale);
  pivot.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
  const casters=[];
  scene.traverse(o=>{
    if(!o.isMesh)return;
    o.receiveShadow=true;
    o.castShadow=!Array.isArray(o.material)&&!o.material.transparent;
    if(o.castShadow)casters.push(o);
  });
  const mixer=new T.AnimationMixer(scene);
  let state='',current;
  function change(name){
    if(state===name)return;
    state=name;
    const aliases={ride:key==='dang'?['rideelectricbike','sit']:['ridebicycle','sit'],
      run:['run','chaserun','fastwalk'],stop_gesture:['stopplayer','stop_gesture','talk'],
      search:['search','idlelookaround','idle'],slip:['slip','idle'],instruction:['instructiongesture','talk'],
      attention:['attention'],ease:['atease'],left:['turnleft90','turnleft'],right:['turnright90','turnright'],
      stand:['standup'],sit:['sitdown'],half:['turn180'],full:['turn360'],march:['marchinplace']};
    const clipName=name;
    const clip=(aliases[name]??[clipName]).map(alias=>animations.find(a=>a.name.toLowerCase()===alias)).find(Boolean)
      ??animations.find(a=>a.name.toLowerCase().includes(clipName))
      ??animations.find(a=>a.name.toLowerCase()==='idle')??animations[0];
    if(!clip)return;
    const next=mixer.clipAction(clip);
    if(next!==current){
      current?.fadeOut(.15);next.reset();
      next.setLoop(['salute','announcedecision','announce_decision','slip','left','right','stand','sit','half','full'].includes(name)?T.LoopOnce:T.LoopRepeat,Infinity);
      next.clampWhenFinished=true;next.fadeIn(.15).play();current=next;
    }
  }
  return {root,pivot,setShadow(active){for(const mesh of casters)mesh.castShadow=active;},update(state,dt,speed){
    change(state);
    const reference=state==='run'?3.1:1.65;
    mixer.timeScale=state==='idle'||speed===undefined?1:T.MathUtils.clamp(speed/reference,.60,1.55);
    const stepCycle=['walk','run'].includes(state)&&/walk|run/.test(current?.getClip().name.toLowerCase()??'');
    const duration=current?.getClip().duration??0;
    const before=current?.time??0;
    mixer.update(dt);
    if(!stepCycle||!duration||!dt)return false;
    const after=current.time;
    return [.19,.69].some(fraction=>{
      const contact=fraction*duration;
      return after<before?contact>before||contact<=after:contact>before&&contact<=after;
    });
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
    const colliders=map.getColliders(null,{includeDoors:false});
    this.surface=new WalkSurface(colliders,indexDoors(map));
    this.vision=new NPCVision(map,colliders);
    this.pathCache=new Map();
    this.pathMs=0;
    this.agents=[];
    this.speedScale=1;
  }
  point(id){
    const p=this.nodes.get(id);
    if(!p)throw new Error('Thiếu điểm trên bản đồ '+id);
    return {...p};
  }
  nearest(p){
    let best=null,gap=Infinity;
    for(const [id,q] of this.nodes){
      const d=(p.x-q.x)**2+9*(p.y-q.y)**2+(p.z-q.z)**2;
      if(d<gap){best=id;gap=d;}
    }
    return best;
  }
  path(from,to,avoid){
    if(this.routeRevision!==this.map.routeRevision){
      this.routeRevision=this.map.routeRevision;
      this.pathCache.clear();
    }
    const cacheable=!avoid&&this.routeRevision!==undefined;
    const key=cacheable?from+'>'+to:null;
    if(cacheable&&this.pathCache.has(key))return this.pathCache.get(key).slice();
    const started=performance.now();
    const path=this.findPath(from,to,avoid);
    this.pathMs+=performance.now()-started;
    if(cacheable){
      if(this.pathCache.size>=128)this.pathCache.delete(this.pathCache.keys().next().value);
      this.pathCache.set(key,path.slice());
    }
    return path;
  }
  findPath(from,to,avoid){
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
    return this.vision.body(from,to)>0;
  }
  sectorLead(agent,p,range=30,previous){
    const from=this.nearestVisible(agent.position);
    if(!from)return null;
    const candidates=this.nearbyNodes(p,5,range,.65);
    // A report points to a nearby route node, never the player's exact position.
    return candidates.slice(0,12).find(c=>c.id!==from&&c.id!==previous&&this.path(from,c.id).length)?.id??null;
  }
  create(position){
    return {position:{...position},next:[],goal:null,refresh:0,angle:Math.PI,speed:0};
  }
  moveBody(agent,dx,dz){
    dx*=this.speedScale;dz*=this.speedScale;
    const p=agent.position;
    const obstacle=this.agents.find(other=>{
      const q=other.position;
      return other!==agent&&Math.abs(p.y-q.y)<.65&&Math.hypot(q.x-p.x,q.z-p.z)<.85
        &&dx*(q.x-p.x)+dz*(q.z-p.z)>0;
    });
    if(!obstacle){this.surface.move(p,dx,dz);return;}
    const q=obstacle.position,side=(q.x-p.x)*dz-(q.z-p.z)*dx>=0?1:-1;
    const next={...p};
    this.surface.move(next,dx*.20-dz*side*.7,dz*.20+dx*side*.7);
    if(flatDistance(next,q)>=Math.min(.48,flatDistance(p,q)))Object.assign(p,next);
  }
  openNearbyDoor(door,agent){
    if(door.gate||this.map.isDoorLocked(door.id))return;
    const current=this.map.getDoorProxy(door.id).rotationEuler[1];
    if(Math.abs(current-door.openYaw)<.005)return;
    const [x,y,z]=door.pivot,w=door.leafWidth,h=door.leafHeight;
    const bodies=[...this.agents.filter(other=>other!==agent).map(other=>other.position),this.playerPosition].filter(Boolean);
    for(let i=1;i<=12;i++){
      const angle=current+(door.openYaw-current)*i/12;
      const leaf={shape:'box',center:[x+Math.cos(angle)*w/2,y+h/2,z-Math.sin(angle)*w/2],
        size:[w,h,door.thickness],rotationEuler:[0,angle,0]};
      if(bodies.some(p=>this.surface.blocked(leaf,p.x,p.y,p.z)))return;
      // NPC doors snap to their final angle. Let the opener stand in the swing arc,
      // but never place the final collider through the opener's body.
      if(i===12){
        const p=agent.position;
        if(this.surface.blocked(leaf,p.x,p.y,p.z))return;
      }
    }
    if(this.map.setDoorAngle(door.id,door.openYaw))this.onDoorOpened?.(door);
  }
  routeDistances(from,excludedDoor){
    if(!this.links.has(from))return new Map();
    const lengths=new Map([[from,0]]),open=new Set([from]);
    while(open.size){
      let id,shortest=Infinity;
      for(const key of open)if(lengths.get(key)<shortest){id=key;shortest=lengths.get(key);}
      open.delete(id);
      for(const edge of this.links.get(id)){
        if(edge.door&&(edge.door===excludedDoor||this.map.isDoorLocked(edge.door)))continue;
        const cost=shortest+edge.length;
        if(cost>=(lengths.get(edge.id)??Infinity))continue;
        lengths.set(edge.id,cost);open.add(edge.id);
      }
    }
    return lengths;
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
    agent.routeOnlyFor=(agent.routeOnlyFor??0)-dt;
    let direct=false;
    if(gap>.05&&agent.routeOnlyFor<=0&&Math.abs(goal.y-p.y)<.7){
      const probe=agent.directProbe;
      if(probe&&probe.revision===this.map.routeRevision&&agent.directProbeTime>0&&flatDistance(probe.target,goal)<.65&&flatDistance(probe.from,p)<.9){
        direct=probe.clear;
      }else{
      // Chỉ soi trước 7 m: đủ để né tường gần, nhưng không quét cả đường dài mỗi frame.
      const look=Math.min(gap,7),inv=1/gap;
        direct=this.bodyClear(p,{x:p.x+(goal.x-p.x)*inv*look,y:p.y,z:p.z+(goal.z-p.z)*inv*look});
        agent.directProbe={revision:this.map.routeRevision,target:{...goal},from:{...p},clear:direct};
        agent.directProbeTime=.14;
      }
    }
    if(direct){
      const dx=goal.x-p.x,dz=goal.z-p.z,len=Math.hypot(dx,dz)||1;
      const amount=Math.min(gap-stop,speed*dt),prevX=p.x,prevZ=p.z;
      this.moveBody(agent,dx*amount/len,dz*amount/len);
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
      if(agent.blockedFor>=.23){agent.blockedFor=0;agent.routeOnlyFor=1.6;agent.next=[];agent.refresh=0;}
      else{agent.speed=0;return false;}
    }
    const moved=this.move(agent,target,speed,dt,{stop});
    if(moved||typeof target==='string'||agent.next?.length||gap<=stop+.28||Math.abs(p.y-goal.y)>.55)return moved;
    // An outdoor obstacle can leave both actors attached to the same sparse route node.
    // Keep a collision-checked detour for a short interval instead of alternating sides.
    let detour=agent.detour;
    agent.detourRetry=(agent.detourRetry??0)-dt;
    if(detour&&(flatDistance(p,detour)<.28||flatDistance(goal,detour.goal)>3))detour=agent.detour=null;
    if(!detour&&agent.detourRetry<=0){
      const x=(goal.x-p.x)/gap,z=(goal.z-p.z)/gap;
      agent.detourRetry=.33;
      for(const side of [1,-1]){
        const candidate={x:p.x+x*.9+z*side*2,y:p.y,z:p.z+z*.9-x*side*2,goal:{...goal}};
        if(this.bodyClear(p,candidate)&&(!detour||flatDistance(candidate,goal)<flatDistance(detour,goal)))detour=candidate;
      }
      agent.detour=detour;
    }
    if(!detour)return false;
    const dx=detour.x-p.x,dz=detour.z-p.z,length=Math.hypot(dx,dz);
    const amount=Math.min(length,speed*dt),prevX=p.x,prevZ=p.z;
    this.moveBody(agent,dx*amount/length,dz*amount/length);
    const travelled=Math.hypot(p.x-prevX,p.z-prevZ);
    agent.speed=travelled/dt;
    if(travelled<amount*.25){agent.detour=null;return false;}
    this.face(agent,p.x-prevX,p.z-prevZ,dt);
    return true;
  }
  move(agent,target,speed,dt,{stop=0}={}){
    if(dt<=0){agent.speed=0;return false;}
    const p=agent.position;
    const point=typeof target==='string'?null:target;
    agent.goalSample=(agent.goalSample??0)-dt;
    agent.avoidTime=(agent.avoidTime??0)-dt;
    if(typeof target==='string'){agent.sampledGoal=target;agent.goalSample=0;}
    else if(agent.goalSample<=0){
      agent.sampledGoal=this.nearestVisible(target);
      agent.goalSample=.28;
    }
    const goalId=agent.sampledGoal;
    if(!goalId||!this.nodes.has(goalId)){agent.speed=0;return false;}
    if(!point){
      const destination=this.nodes.get(goalId);
      if(flatDistance(p,destination)<.095&&Math.abs(p.y-destination.y)<.015){
        agent.next=[];agent.speed=0;
        return false;
      }
    }
    agent.refresh=Math.max(0,(agent.refresh??0)-dt);
    while(agent.next?.length){
      const {point}=agent.next[0],final=agent.next.length===1;
      if(flatDistance(p,point)>=(final?.10:.38)||Math.abs(p.y-point.y)>=(final?.07:.24))break;
      agent.next.shift();
    }
    const stepClosed=agent.next?.[0]?.door&&this.map.isDoorLocked(agent.next[0].door);
    const goalChanged=agent.goal!==goalId;
    const changed=agent.routeRevision!==this.map.routeRevision;
    if(changed){agent.routeRevision=this.map.routeRevision;agent.refresh=0;}
    const needsPath=changed||stepClosed||goalChanged||!agent.next?.length;
    if(needsPath&&(agent.refresh<=0||stepClosed)){
        const nearestId=this.nearestVisible(p);
        const path=this.path(nearestId,goalId,agent.avoidTime>0?agent.avoid:null);
        agent.goal=goalId;
        agent.failed=nearestId!==goalId&&!path.length;
        agent.next=path;
        agent.refresh=agent.failed?1.1:.55;
        if(nearestId){
          const entry=this.nodes.get(nearestId);
          const gap=flatDistance(p,entry);
          if((path.length&&gap>.46)||(nearestId===goalId&&gap>=.10&&this.bodyClear(p,entry)))
            agent.next.unshift({point:entry});
        }
    }
    agent.smoothAt=(agent.smoothAt??0)-dt;
    // Remove waypoints that are already directly reachable (funnel smoothing).
    if((agent.smoothAt??0)<=0){
      agent.smoothAt=.12;
      while(agent.next?.length>1){
        const next=agent.next[1].point;
        if(agent.next[0].door||Math.abs(next.y-p.y)>.55||!this.bodyClear(p,next))break;
        if(agent.next[1].door&&this.map.isDoorLocked(agent.next[1].door))break;
        agent.next.shift();
      }
    }
    const step=agent.next?.[0];
    if(!step){
      // Graph ended at the nearest node: close the last metres to a point target.
      if(point&&flatDistance(p,point)>stop+.05&&Math.abs(point.y-p.y)<1.35&&this.bodyClear(p,point)){
        const dx=point.x-p.x,dz=point.z-p.z,len=Math.hypot(dx,dz)||1;
        const amount=Math.min(flatDistance(p,point)-stop,speed*dt),prevX=p.x,prevZ=p.z;
        this.moveBody(agent,dx*amount/len,dz*amount/len);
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
    if(step.door&&Math.abs(p.y-step.point.y)<.85&&flatDistance(p,step.point)<3.1){
      if((agent.doorRetry??0)<=0){this.openNearbyDoor(this.map.getDoor(step.door),agent);agent.doorRetry=.2;}
    }
    agent.doorRetry=(agent.doorRetry??0)-dt;
    const dest=step.point,dx=dest.x-p.x,dz=dest.z-p.z,len=Math.hypot(dx,dz)||1;
    const amount=Math.min(len,speed*dt),prevX=p.x,prevZ=p.z;
    this.moveBody(agent,dx*amount/len,dz*amount/len);
    const travelled=Math.hypot(p.x-prevX,p.z-prevZ);
    if(travelled<Math.max(.0001,amount*.29)){
      agent.blockedFor=(agent.blockedFor??0)+dt;
      // Sidestep around door frames and desk corners before rebuilding the path.
      if(agent.blockedFor>.22&&agent.blockedFor<=.9){
        const side=agent.sideStep??1;
        this.moveBody(agent,-dz/len*side*speed*dt*.65,dx/len*side*speed*dt*.65);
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
        agent.next=[];agent.refresh=0;agent.goalSample=0;agent.goal=null;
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
