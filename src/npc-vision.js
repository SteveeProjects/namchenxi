import {WalkSurface,cellOf,colliderRotation,indexDoors} from './walk.js';

function intersects(from,to,box){
  const {cp,sp,cy,sy}=colliderRotation(box.rotationEuler);
  const local=p=>{
    const x=p.x-box.center[0],y=p.y-box.center[1],z=p.z-box.center[2];
    const depth=x*sy+z*cy;
    return [x*cy-z*sy,y*cp+depth*sp,depth*cp-y*sp];
  };
  const a=local(from),b=local(to);
  let enter=.002,exit=.998;
  for(let i=0;i<3;i++){
    const edge=box.size[i]/2,delta=b[i]-a[i];
    if(Math.abs(delta)<1e-8){if(Math.abs(a[i])>edge)return false;continue;}
    const u=(-edge-a[i])/delta,v=(edge-a[i])/delta;
    enter=Math.max(enter,Math.min(u,v));exit=Math.min(exit,Math.max(u,v));
    if(exit<enter)return false;
  }
  return true;
}

const bodyHeights=[1.68,1.53,1.23,.87];

export class NPCVision {
  constructor(map,solids){
    const optical=solids.filter(shape=>shape.shape==='box'&&!/\.glass(?:\.|$)/i.test(shape.id??''));
    for(const tree of map.getObjects?.()??[]){
      if(tree.kind!=='tree'||tree.style==='backdrop')continue;
      const [x,y,z]=tree.position,h=tree.height,shrub=tree.style==='shrub';
      optical.push({shape:'box',foliage:true,center:[x,y+h*(shrub?.48:.76),z],
        size:[h*(shrub?1.2:.7),h*(shrub?.82:.44),h*(shrub?1.2:.7)]});
    }
    this.index=new WalkSurface(optical);
    this.doors=indexDoors(map);
    this.locker=map.getAnchor?.('A203.hide');
    this.map=map;
  }
  ray(from,to){
    // Every solid is indexed into every overlapping cell, so narrow panes/doors
    // use a segment intersection rather than relying on hitting a sampled point.
    const lo=cellOf(Math.min(from.x,to.x),Math.min(from.z,to.z));
    const hi=cellOf(Math.max(from.x,to.x),Math.max(from.z,to.z));
    const visited=new Set();
    let shade=1;
    const locker=this.locker&&this.map.getLockerProxy?.(this.locker.position[0],this.locker.position[2]);
    if(locker&&intersects(from,to,locker))return 0;
    for(let row=Math.floor(lo/25);row<=Math.floor(hi/25);row++){
      for(let col=lo%25;col<=hi%25;col++){
        const cell=row*25+col;
        for(const shapes of [this.index.cells[cell],this.index.floors[cell],this.doors(col*10-120,row*10-120)]){
          for(const shape of shapes){
            if(visited.has(shape))continue;
            visited.add(shape);
            if(!intersects(from,to,shape))continue;
            if(!shape.foliage)return 0;
            shade=Math.max(.56,shade*.84);
          }
        }
      }
    }
    return shade;
  }
  body(from,to){
    const eyes={x:from.x,y:from.y+1.62,z:from.z};
    let transmission=0;
    for(const height of bodyHeights){
      transmission=Math.max(transmission,this.ray(eyes,{x:to.x,y:to.y+height,z:to.z}));
      if(transmission===1)break;
    }
    if(transmission===0){
      // A planter post or trunk can hide the center while one shoulder is exposed.
      const dx=to.x-from.x,dz=to.z-from.z,span=Math.hypot(dx,dz);
      if(span>.25)for(const side of [-1,1]){
        const shoulder={x:to.x+side*.22*dz/span,y:to.y+1.42,z:to.z-side*.22*dx/span};
        transmission=Math.max(transmission,this.ray(eyes,shoulder)*.78);
      }
    }
    return transmission;
  }
}

export function hears(vision,from,to,range){
  const dy=Math.abs(from.y-to.y),gap=Math.hypot(from.x-to.x,from.z-to.z,dy);
  if(dy>4.1||gap+dy*2>range)return false;
  return gap+dy*3<=range*(vision.body(from,to)>0?1:dy<1.3?.38:.22);
}
