import {neighborhood} from './neighborhood.js';
const PI=Math.PI;

export function bench(c,id,x,z,rot) {
  c.prop(id,'outdoor_bench',[x,0,z],rot);
  const alongZ=Math.abs(Math.sin(rot))>.5;
  c.contact([x,.008,z],alongZ?[1.16,2.28]:[2.28,1.16]);
  c.proxy(id+'.base','obstacle',[x,.42,z],alongZ?[.67,.84,1.8]:[1.8,.84,.67]);
}

export function planter(c,id,x,z,w,d,h=.52) {
  c.object(id,'planter',[x,0,z]);
  c.solid(id+'.body','obstacle','lower-stucco',[x,h*.45,z],[w,h*.90,d]);
  c.box('soil',[x,h-.05,z],[w-.18,.13,d-.18]);
  for(const side of [-1,1]){
    c.box('basalt',[x,h*.13,z+side*(d*.5-.01)],[w+.04,.14,.06]);
    c.box('basalt',[x+side*(w*.5-.012),h*.13,z],[.06,.14,d-.02]);
    c.box('basalt',[x,h-.047,z+side*(d*.5+.024)],[w+.075,.052,.052]);
    c.box('basalt',[x+side*(w*.5+.023),h-.047,z],[.052,.052,d-.035]);
    for(const alongX of [true,false]){
      const length=alongX?w+.134:d-.246;
      const pieces=Math.ceil(length/.69),step=length/pieces;
      const at=side*((alongX?d:w)*.5-.058);
      for(let i=0;i<pieces;i++){
        const u=(i+.5)*step-length/2;
        c.box('planter-stone',alongX?[x+u,h+.024,z+at]:[x+at,h+.024,z+u],
          alongX?[step-.008,.122,.204]:[.204,.122,step-.008]);
      }
    }
  }
  c.leafLitter([x,h+.02,z],[w-.40,d-.39],Math.floor(w*d*5),Math.round(163+x*17+z*53));
  c.contact([x,.009,z],[w+.61,d+.61]);
}

export function lamp(c,id,x,z,lit=true) {
  c.object(id,'lamp',[x,0,z]);
  c.cyl('basalt',[x,.11,z],.20,.24,.22,10);
  c.cyl('iron',[x,1.88,z],.047,.072,3.55,12);
  c.cyl('iron',[x,.34,z],.095,.133,.35,12);
  c.cyl('bronze-trim',[x,.515,z],.10,.11,.035,12);
  c.cyl('bronze-trim',[x,3.635,z],.072,.086,.041,12);
  c.box('iron',[x-.012,.41,z+.083],[.103,.165,.029]);
  c.box('bronze-trim',[x-.012,.409,z+.101],[.018,.028,.009]);
  c.cyl('iron',[x,3.73,z],.19,.11,.16,8);
  c.cyl('lamp',[x,3.88,z],.15,.14,.22,12);
  for(let i=0;i<6;i++){
    const a=i*PI/3;
    c.cyl('iron',[x+Math.cos(a)*.141,3.88,z+Math.sin(a)*.141],.008,.008,.224,5);
  }
  c.cyl('bronze-trim',[x,3.766,z],.157,.146,.026,12);
  c.cyl('iron',[x,4.02,z],.09,.23,.12,8);
  c.cyl('iron',[x,4.11,z],.035,.055,.10,8);
  c.proxy(id+'.post','obstacle',[x,1.88,z],[.16,3.8,.16]);
  if (lit) c.light([x,3.68,z],[x,.02,z],0xffc885,0,105,16,1.11);
}

export function boundary(c,z,from,to,base) {
  const count=Math.ceil((to-from)/3.75);
  const step=(to-from)/count;
  for(let i=0;i<=count;i++) {
    const x=from+step*i;
    c.box('stucco',[x,.92,z],[.30,1.84,.42]);
    c.box('trim',[x,1.86,z],[.47,.17,.58]);
    c.box('basalt',[x,.20,z],[.33,.4,.45]);
    if(i===count) break;
    const mid=x+step*.5;
    c.solid(base+'.wall.'+i,'boundary','stucco',[mid,.52,z],[step,.98,.26]);
    c.box('trim',[mid,1.025,z],[step,.09,.34]);
    c.proxy(base+'.fence.'+i,'boundary',[mid,1.42,z],[step,.85,.10]);
    for(let j=1;j<14;j++) {
      const sx=x+step*j/14;
      c.box('iron',[sx,1.43,z],[.025,.76,.027]);
    }
    c.box('iron',[mid,1.70,z],[step,.035,.043]);
    c.box('iron',[mid,1.13,z],[step,.035,.043]);
  }
}

export function campus(parts,layout) {
  const g=parts.chunk('site.ground');
  const [a,n,b,s]=layout.zones.find(zone=>zone.id==='site.pond').footprint;
  const [[west,,north],[east,,south]]=layout.siteGroundBounds;
  const ground=[[west,north,east,n],[west,s,east,south],[west,n,a,s],[b,n,east,s]];
  for(const [i,[x0,z0,x1,z1]] of ground.entries()){
    const x=(x0+x1)/2,z=(z0+z1)/2;
    g.box('lawn',[x,-.46,z],[x1-x0,.84,z1-z0]);
    g.proxy('site.ground.surface.'+i,'floor',[x,-.42,z],[x1-x0,.84,z1-z0]);
  }
  g.box('pavers',[0,-.029,33],[57,.056,110]);
  g.box('path',[0,-.021,102.94],[12,.058,30.88]);
  g.box('path',[0,-.024,-20.9],[67,.056,5.05]);
  g.box('path',[-29,-.011,4.7],[1.3,.034,55]);
  g.box('path',[29,-.011,4.7],[1.3,.034,55]);
  for(const side of [-1,1]){
    for(let i=0;i<60;i++){
      const z=-21.85+i*.90;
      g.box('planter-stone',[side*28.27,.001,z],[.22,.036,.886]);
    }
    for(let i=0;i<9;i++) g.plants([side*29.9,-.030,-17.1+i*5.7],[.54,4.3],24,183+i*83+side,.38);
  }
  for(const side of [-1,1]) for(let i=0;i<6;i++) g.plants([side*(7+i*2.8),-.030,33.0],[2.45,.62],29,648+i*47+side,.34);
  for(const x of [-17.8,-9.2,9.2,17.8]) g.box('planter-stone',[x,.001,31.58],[8.00,.030,.21]);
  for (let i=0;i<17;i++) {
    const x=-26+i*3.25;
    const z=-18.7;
    g.box('basalt',[x,-.015,z],[3.22,.031,.26]);
    if(i%4===1){
      g.prop('site.grate.'+i,'drain_grate',[x,-.095,z],0,[.86,1,.55]);
      g.box('iron',[x,.006,z],[.43,.014,.16]);
      for(let bar=0;bar<7;bar++) g.box('pole',[x-.174+bar*.058,.015,z],[.019,.011,.129]);
    }
  }
  g.nav('yard.entry',[0,0,40]); g.nav('yard.south',[0,0,17]); g.nav('yard.front',[0,0,-16]); g.nav('yard.approach',[0,0,-21.5]);
  g.link('yard.entry','yard.south'); g.link('yard.front','yard.approach');

  const c=parts.chunk('site.court');
  c.object('flag.plaza','flag-plaza',[0,0,-2.1]);
  for (const [i,w,d,y,h] of [[0,7.6,5.9,.09,.18],[1,6.78,5.12,.26,.16],[2,5.93,4.25,.425,.17]]) {
    c.solid('flag.plaza.step.'+i,'obstacle',i===1?'cement':'basalt',[0,y,-2.2],[w,h,d]);
    const cap=y+h*.5+.003;
    for(const side of [-1,1]){
      c.box('planter-stone',[0,cap,-2.2+side*(d*.5-.06)],[w-.02,.015,.11]);
      c.box('planter-stone',[side*(w*.5-.06),cap,-2.2],[.11,.015,d-.24]);
      for(let j=1;j<6;j++) c.box('basalt',[(j/6-.5)*w,cap+.01,-2.2+side*(d*.5-.06)],[.012,.009,.096]);
    }
  }
  c.solid('flag.plaza.pedestal','obstacle','lower-stucco',[0,.75,-2.47],[2.56,.5,1.8]);
  c.box('trim',[0,1.02,-2.47],[2.76,.11,1.99]);
  c.box('lacquer',[0,.760,-1.559],[2.24,.46,.025]);
  c.plane('flag-plaque',[.16,.76,-1.54],[1.81,.41],0);
  c.plane('school-logo',[-.942,.765,-1.539],[.34,.34],0);
  c.object('flag.pole','flagpole',[0,1.08,-2.47]);
  c.cyl('basalt',[0,1.141,-2.47],.23,.28,.13,12);
  c.cyl('bronze-trim',[0,1.244,-2.47],.138,.17,.086,12);
  c.cyl('pole',[0,5.22,-2.47],.043,.093,8.21,14);
  c.cyl('brass',[0,9.35,-2.47],.092,.071,.15,12);
  c.proxy('flag.pole.collider','obstacle',[0,5.22,-2.47],[.18,8.21,.18]);
  c.flag('flag.vietnam',[.067,8.92,-2.47],2.38,1.59);
  c.beam('rope',[.071,9.24,-2.391],[.098,1.82,-2.391],.011);
  c.light([0,7.6,4.7],[0,1.5,-2.55],0xffd19b,0,105,17,.84);
  c.anchor('flag.review','cutscene',[0,0,10],{target:[0,5,-2.47]});
  c.anchor('yard.checkpoint','checkpoint',[0,0,-15],{rotationY:PI});
  c.anchor('yard.patrol.w','patrol',[-7,0,9]);
  c.anchor('yard.patrol.e','patrol',[8,0,-10]);
  c.nav('yard.sw',[-7,0,9]); c.nav('yard.se',[7,0,9]);
  c.nav('yard.nw',[-7,0,-10]); c.nav('yard.ne',[7,0,-10]);
  c.link('yard.south','yard.sw'); c.link('yard.south','yard.se');
  c.link('yard.sw','yard.nw'); c.link('yard.se','yard.ne');
  c.link('yard.nw','yard.front'); c.link('yard.ne','yard.front');
  c.link('yard.sw','yard.se'); c.link('yard.nw','yard.ne');

  for (const s of [-1,1]) {
    const side=s<0?'w':'e';
    for (const [i,z,x,w,d,h] of [[0,-13.2,18,5.4,3.05,7.7],[1,-1.0,22.15,6.1,3.52,8.8],[2,17.5,22.0,6.0,3.4,8.3],[3,28.0,15.0,5.1,3.05,6.6]]) {
      const id='yard.'+side+'.'+i;
      planter(c,id,s*x,z,w,d);
      c.tree(id+'.tree',[s*x,.52,z],h,872+i*95+(s+1)*171,i===0?'flamboyant':'shade');
      c.plants([s*x,.54,z],[w-.40,d-.32],31,87+i*2+s);
      for(const [j,dx] of [-.34,.34].entries()) c.tree(id+'.shrub.'+j,[s*x+dx*w,.52,z-.23],.78,879+i*62+j+s,'shrub');
      if (i!==3) bench(c,id+'.bench',s*(x-w/2-.92),z,s*PI/2);
    }
    for(const [i,z] of [46,67,82].entries()){
      const x=s*(i===2?23:19),key='yard.south.'+side+i;
      planter(c,key,x,z,4.3,3.3,.42);
      c.tree(key+'.tree',[x,.42,z],7.1+i*.51,671+i*31+s,i===1?'flamboyant':'shade');
      bench(c,key+'.bench',x-s*3.03,z,s*PI/2);
    }
    for(const [i,z] of [-18,1,25,51,75].entries()) lamp(c,'yard.lamp.'+side+i,s*27.2,z,i!==1 || s===-1);
    planter(c,'A.entry.planter.'+side,s*9,-21.55,5.4,1.26,.48);
    c.plants([s*9,.48,-21.55],[4.9,.95],15,93+s);
    c.tree('A.entry.shrub.'+side,[s*9,.48,-21.55],1,98+s,'shrub');
  }
  c.object('yard.direction','sign',[-24.4,0,-17.9]);
  c.box('iron',[-24.4,.98,-17.9],[.09,1.96,.09]);
  c.box('iron',[-24.4,1.72,-17.88],[1.34,.36,.08]);
  c.plane('direction',[-24.4,1.72,-17.831],[1.30,.325],0);
  c.proxy('yard.direction.foot','obstacle',[-24.4,.98,-17.9],[.16,1.96,.16]);

  neighborhood(parts.chunk('site.edge'));

  const e=parts.chunk('site.gate');
  const gateRoof=parts.chunk('site.gate.roof');
  e.object('gate.main','gate',[0,0,57.9],{clearWidth:8.7});
  boundary(e,57.8,-124.7,-5.1,'gate.w'); boundary(e,57.8,5.1,124.7,'gate.e');
  for(const s of [-1,1]) {
    const x=s*4.89;
    e.solid('gate.main.pier.'+s,'wall','stucco',[x,2.06,57.8],[1.07,4.12,1.35]);
    e.box('basalt',[x,.42,57.8],[1.19,.84,1.49]);
    e.box('trim',[x,3.81,57.8],[1.24,.24,1.52]);
    e.box('trim',[x,4.19,57.8],[1.37,.19,1.61]);
    for(const f of [-1,1]){
      e.box('planter-stone',[x,2.49,57.8+f*.687],[.69,2.67,.04]);
      e.box('stucco',[x,2.49,57.8+f*.713],[.566,2.50,.036]);
      e.box('bronze-trim',[x,3.14,57.8+f*.749],[.44,.06,.068]);
    }
    e.door({id:'gate.main.leaf.'+s,gate:'main',roomId:null,level:1,
      position:[s*2.18,0,57.8],pivot:[s*4.36,0,57.8],leafWidth:4.36,leafHeight:2.82,thickness:.09,
      closedYaw:s<0?0:PI,openYaw:PI/2,initialYaw:s<0?0:PI,navFrom:'gate.threshold',navTo:'gate.exit'});
    e.plants([s*17.2,0,s>0?41.5:52],[5,7],22,283+s);
    e.tree('gate.tree.'+s,[s*16.5,0,s>0?41.5:51],7.1,985+s,'flamboyant');
    lamp(e,'gate.lamp.'+s,s*6.8,54.6);
  }
  e.box('stucco',[0,3.95,57.8],[9.05,.66,.68]);
  e.box('trim',[0,4.31,57.8],[9.30,.12,.79]);
  for(const x of [-4.89,4.89]){
    e.box('trim',[x,4.44,57.8],[1.08,.38,1.4]);
    gateRoof.box('wood-dark',[x,4.61,57.8],[.19,.13,2.30]);
  }
  for(const zz of [57.17,58.43]) gateRoof.box('wood-dark',[0,4.61,zz],[10.0,.185,.14]);
  gateRoof.box('wood-dark',[0,4.62,57.8],[10.10,.07,2.29]);
  e.box('lacquer',[0,4.16,58.21],[8.04,1.02,.09]);
  e.plane('gate-sign',[.28,4.16,58.262],[6.90,.94],0);
  e.plane('school-logo',[-3.33,4.16,58.267],[.77,.77],0);
  e.box('lacquer',[0,4.16,57.39],[8.04,1.02,.09]);
  e.plane('gate-sign',[-.28,4.16,57.336],[6.9,.94],PI);
  e.plane('school-logo',[3.33,4.16,57.33],[.77,.77],PI);
  gateRoof.hip('roof',0,57.8,10.6,2.46,4.65,5.36,7.9);
  e.solid('gate.main.lintel','wall','trim',[0,3.70,57.8],[8.7,.15,.7]);
  e.anchor('gate.main.exit','exit',[0,0,59.5],{rotationY:0});
  e.anchor('gate.main.spawn','player_spawn',[0,0,55],{rotationY:PI});
  e.box('path',[0,-.04,61.05],[16.1,.045,5.80]);
  e.box('cement',[0,-.045,64.03],[74,.035,1.42]);
  for(const side of [-1,1]) for(let i=0;i<26;i++){
    e.box('planter-stone',[side*(8.58+i*1.10),-.012,64.65],[1.086,.12,.28]);
  }
  for(const x of [-7.8,7.8]){
    e.box('iron',[x,-.019,64.74],[.72,.023,.31]);
    for(let i=0;i<11;i++) e.box('pole',[x-.31+i*.062,-.005,64.74],[.020,.011,.27]);
  }
  e.box('asphalt',[0,-.063,71.55],[94,.064,13.65]);
  for(let i=0;i<12;i++) e.box('road-paint',[-5.5+i, -.027,66.75],[.47,.013,4.18]);
  e.nav('gate.threshold',[0,0,56.85],'portal');
  e.nav('gate.exit',[0,0,59.5],'portal');
  e.link('gate.exit','gate.threshold','door',{doorId:'gate.main.leaf.-1'}); e.link('gate.threshold','yard.entry');
  e.portal({id:'portal.gate.main', node:'gate.threshold',width:8.7,height:3.62,kind:'exit'});
}
