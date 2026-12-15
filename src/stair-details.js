// The rail base is sampled from the visible treads; the collision ramp stays smooth.
export function flightDetails(chunk,id,from,to,width,count){
  chunk.stairMesh('cement',from,to,width,count);
  const [x,y,z]=from,[,top,end]=to;
  const dz=end-z,dy=top-y;
  // The walk ramp is a floor surface. This separate volume blocks the underside.
  chunk.proxy(id+'.soffit','obstacle',[x,y+dy*.5-.17,z+dz*.5],
    [width,.18,Math.hypot(dz,dy)],{rotationEuler:[-Math.atan(dy/dz),0,0]});
  for(const side of [-1,1]){
    // Keep the 88 mm mounting plate on the tread instead of hanging off its edge.
    const railX=x+side*(width*.5-.055);
    const a=[railX,y+.98,z],b=[railX,top+.98,end];
    chunk.beam('wood-dark',a,b,.068,'square');
    const bars=Math.ceil(Math.abs(dz)/.205);
    for(let i=0;i<=bars;i++){
      const t=.015+.97*i/bars;
      const foot=y+dy*Math.min(count,Math.floor(t*count)+1)/count;
      const height=y+dy*t+.98-foot;
      const main=i===0||i===bars||i%7===0;
      const size=main?.049:.023;
      chunk.box('iron',[railX,foot+height/2-.008,z+dz*t],[size,height+.025,size],{picket:true});
      if(main)chunk.box('iron',[railX,foot+.015,z+dz*t],[.088,.033,.086]);
    }
    chunk.proxy(id+'.rail.'+side,'railing',[railX,y+dy*.5+.51,z+dz*.5],
      [.085,1.02,Math.hypot(dz,dy)],{rotationEuler:[-Math.atan2(dy,dz),0,0]});
  }
}
export function landingGuard(chunk,id,from,to,{collision=true,height=1.06}={}){
  const [x,y,z]=from,[endX,,endZ]=to,dx=endX-x,dz=endZ-z;
  const length=Math.hypot(dx,dz);
  if(length<.1)return;
  chunk.beam('wood-dark',[x,y+height,z],[endX,y+height,endZ],.068,'square');
  const bars=Math.ceil(length/.18);
  for(let i=0;i<=bars;i++){
    const t=i/bars,px=x+dx*t,pz=z+dz*t;
    const main=i===0||i===bars||i%7===0;
    const size=main?.052:.024;
    chunk.box('iron',[px,y+height*.5,pz],[size,height,size],{picket:true});
    if(main)chunk.box('iron',[px,y+.019,pz],[.09,.036,.09]);
  }
  if(collision){
    chunk.proxy(id,'railing',[(x+endX)*.5,y+height*.5,(z+endZ)*.5],
      [length,height,.09],{rotationEuler:[0,-Math.atan2(dz,dx),0]});
  }
}

export function shaftParapet(chunk,id,x,y,from,to){
  const center=(from+to)/2,length=to-from;
  chunk.solid(id,'railing','lower-stucco',[x,y+.49,center],[.12,.98,length]);
  chunk.box('trim',[x,y+1.005,center],[.19,.065,length+.02]);
}
