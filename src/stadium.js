import {lamp} from './site.js';
export function stadium(c,[a,n,b,s]){
  const x=(a+b)/2,z=(n+s)/2+2,half=25,r=17;
  function capsule(mat,y,radius){
    c.box(mat,[x,y-.025,z],[2*half,.05,radius*2]);
    for(const side of [-1,1])c.cyl(mat,[x+side*half,y-.026,z],radius,radius,.05,48);
  }
  capsule('track',.036,r);capsule('pitch',.052,r-3.1);
  for(let i=1;i<=3;i++){
    const rad=r-i*.82;
    for(const side of [-1,1]){
      c.box('sport-line',[x,.058,z+side*rad],[2*half,.016,.046]);
      for(let j=0;j<24;j++){
        const p=t=>[x+side*(half+rad*Math.cos(t)),.056,z+rad*Math.sin(t)];
        c.beam('sport-line',p(j*Math.PI/24-Math.PI/2),p((j+1)*Math.PI/24-Math.PI/2),.047,'square');
      }
    }
  }
  for(const side of [-1,1]){
    const gx=x+side*27;
    c.box('sport-line',[gx,.077,z],[.105,.018,24]);
    c.box('sport-line',[x,.077,z+side*12],[54,.018,.10]);
    for(const dz of [-2.8,2.8]){
      c.solid('stadium.goal.'+side+'.'+dz,'obstacle','trim',[gx,1.12,z+dz],[.12,2.24,.12]);
      c.beam('trim',[gx,2.21,z+dz],[gx+side*1.6,.10,z+dz],.067);
    }
    c.beam('trim',[gx,2.21,z-2.82],[gx,2.21,z+2.82],.12);
    for(let j=0;j<=18;j++)c.beam('rope',[gx,2.21,z-2.8+j*.31],[gx+side*1.6,.10,z-2.8+j*.31],.017);
  }
  c.box('sport-line',[x,.077,z],[.1,.018,24]);
  for(let j=0;j<40;j++){
    const p=t=>[x+4*Math.cos(t),.08,z+4*Math.sin(t)];
    c.beam('sport-line',p(j*Math.PI/20),p((j+1)*Math.PI/20),.11,'square');
  }
  for(let j=0;j<12;j++){
    const px=x-18+j*3.2;
    c.prop('stadium.stand.'+j,'sports_bleacher',[px,0,n+1.8]);
    c.proxy('stadium.seat.'+j,'obstacle',[px,1.25,n+1.8],[3,2.5,2.1]);
  }
  for(const px of [a+1,b-1])for(const pz of [n+1,s-1])lamp(c,'stadium.lamp.'+px+'.'+pz,px,pz,true);
  for(const side of [-1,1]){
    const px=side<0?a:b;
    c.solid('stadium.bound.'+side,'boundary','iron',[px,.56,(n+s)/2],[.1,.12,s-n]);
    for(let t=n;t<s;t+=3)c.box('iron',[px,.54,t],[.066,1.08,.066]);
  }
  c.nav('sports.entry',[x,0,s+.7],'portal');c.nav('sports.aisle',[x,0,z]);c.link('sports.entry','sports.aisle');
}
