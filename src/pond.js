import { bench, lamp } from './site.js';

export function buildPond(parts){
  const c=parts.chunk('site.pond'), roof=parts.chunk('site.pond.roof');
  const west=-1.8,east=13,north=-56,south=-43,bridge=5.6;
  const x=(west+east)/2,z=(north+south)/2,w=east-west,d=south-north;
  c.object('site.pond','pond',[x,-.38,z],{width:w,length:d});
  c.box('basalt',[x,-1.24,z],[w,.3,d]);
  c.box('pond-water',[x,-.43,z],[w-.24,.032,d-.24]);
  for(const side of [-1,1]){
    const bx=side<0?west:east, bz=side<0?north:south;
    c.solid('pond.bank.side.'+side,'boundary','basalt',[bx,-.25,z],[.34,1.28,d]);
    for(const [i,[a,b]] of [[west,bridge-1.02],[bridge+1.02,east]].entries()){
      c.solid('pond.bank.end.'+side+'.'+i,'boundary','planter-stone',[(a+b)/2,-.22,bz],[b-a,1.10,.36]);
    }
    c.box('path',[bridge,.001,bz+side*.66],[2.04,.032,1.5]);
    for(const dx of [-1,1]){
      c.box('basalt',[bridge+dx*.88,-.63,bz-side*2],[.27,1.02,.3]);
    }
  }
  c.solid('pond.bridge.floor','floor','wood-dark',[bridge,-.09,z],[2.07,.2,d+.55]);
  for(let i=0;i<49;i++){
    c.box(i%5===0?'wood-dark':'wood',[bridge,.017,north-.22+i*.28],[2.08,.032,.262]);
  }
  function railing(id,x1,x2,z1,z2){
    const horizontal=z1===z2;
    const length=Math.hypot(x2-x1,z2-z1);
    c.solid(id,'rail','wood-dark',[(x1+x2)/2,.91,(z1+z2)/2],[horizontal?length:.10,.115,horizontal?.10:length]);
    c.proxy(id+'.balusters','rail',[(x1+x2)/2,.48,(z1+z2)/2],[horizontal?length:.08,.86,horizontal?.08:length]);
    for(let i=0;i<=Math.ceil(length/.54);i++){
      const t=i/Math.ceil(length/.54);
      c.box('wood-dark',[x1+t*(x2-x1),.48,z1+t*(z2-z1)],[.082,.95,.082]);
    }
  }
  railing('pond.bridge.west',bridge-1,bridge-1,north,south);
  railing('pond.bridge.east.north',bridge+1,bridge+1,north,-47.48);
  railing('pond.bridge.east.south',bridge+1,bridge+1,-45.10,south);
  const deck={west:bridge+1,east:12.55,north:-47.48,south:-45.10};
  c.solid('pond.deck.floor','floor','wood',[(deck.west+deck.east)/2,-.09,-46.29],[deck.east-deck.west,.20,2.38]);
  c.solid('pond.pavilion.floor','floor','wood',[10.62,-.09,-46.29],[3.86,.20,4.66]);
  railing('pond.deck.north',deck.west,8.69,deck.north,deck.north);
  railing('pond.deck.south',deck.west,8.69,deck.south,deck.south);
  railing('pond.pavilion.north',8.69,12.55,-48.62,-48.62);
  railing('pond.pavilion.south',8.69,12.55,-43.96,-43.96);
  railing('pond.pavilion.east',12.55,12.55,-48.62,-43.96);
  railing('pond.pavilion.west.north',8.69,8.69,-48.62,deck.north);
  railing('pond.pavilion.west.south',8.69,8.69,deck.south,-43.96);
  for(const px of [8.80,12.42]) for(const pz of [-48.49,-44.10]){
    c.solid('pond.post.'+px+'.'+pz,'obstacle','wood-dark',[px,1.38,pz],[.20,2.74,.20]);
    c.box('basalt',[px,-.42,pz],[.42,.85,.42]);
  }
  roof.hip('roof',10.62,-46.29,4.55,5.32,2.67,3.98,1.4);
  for(let i=0;i<47;i++){
    const px=west+.55+((i*2.913)%13.45), pz=north+.64+((i*1.749)%11.65);
    if(Math.abs(px-bridge)<1.25||(px>6.45&&pz>-49&&pz<-43.85)) continue;
    const radius=.17+(i%7)*.038;
    c.cyl('lotus-leaf',[px,-.391,pz],radius,radius,.030,9);
    c.beam('lotus-leaf',[px,-.374,pz],[px+radius*.76,-.374,pz+radius*.3],.012);
    if(i%3===0){
      c.cyl('lotus-leaf',[px+.18,-.25,pz],.025,.03,.3,6);
      for(let j=0;j<6;j++){
        const t=j*Math.PI/3;
        c.cyl('lotus-petal',[px+.18+Math.cos(t)*.093,-.092,pz+Math.sin(t)*.093],.067,.026,.118,6);
      }
      c.cyl('generator-case',[px+.18,-.054,pz],.057,.05,.08,8);
    }
  }
  for(let i=0;i<9;i++)c.prop('pond.rock.'+i,'v2_stone',[west+.6+i*.60,-.56,north+1+(i%3)*.24],i*.64,[2,2.3,2]);
  for(let i=0;i<5;i++)c.prop('pond.flower.'+i,'v2_bloom',[east-1.1-i*.64,-1.05,north+1.2+i*.4],i*.74);
  bench(c,'pond.bench',1.32,-41.25,Math.PI);
  lamp(c,'pond.lamp.s',8.1,-42.04,true);
  lamp(c,'pond.lamp.n',3.4,-57.13,false);
  for(const [id,point] of [
    ['south',[bridge,0,-42.55]],['junction',[bridge,.01,-46.29]],['north',[bridge,0,-56.45]],['shelter',[10.65,.01,-46.29]],
  ]) c.nav('pond.'+id,point);
  for(const id of ['south','north','shelter']) c.link('pond.junction','pond.'+id);
  c.anchor('pond.shelter.inspect','interaction',[10.65,.01,-46.29]);
}
