import { auxiliaryBuilding, entryPoints, footprints, indoorCourt } from './campus-buildings.js';
import { bench, boundary, lamp, planter } from './site.js';
import { gardenShelter, sportsCanopy, wayfinding } from './site-details.js';

import { buildPond } from './pond.js';

import {academicBlock,blockChunks} from './academic-blocks.js';
import {stadium} from './stadium.js';
const rect=([a,b,c,d],y0,y1,pad=0)=>[[a-pad,y0,b-pad],[c+pad,y1,d+pad]];

export function expansionChunks(layout){
  const zones=footprints(layout);
  const chunks=layout.campusBuildings.flatMap(spec=>[
    {id:spec.id,bounds:rect(zones.get(spec.id),-.22,spec.height+.12,1),dependencies:['site.ground']},
    {id:spec.id+'.roof',roof:true,bounds:rect(zones.get(spec.id),spec.height*.76,spec.height+2.1,1),dependencies:[spec.id]},
    ...spec.rooms.map((label,i)=>{
      const zone=zones.get(spec.id);
      const {boundaries,front,rear}=entryPoints(zone,spec);
      return {id:spec.id+'.room.'+(i+1)+'.interior',interior:true,
        bounds:rect([boundaries[i],rear,boundaries[i+1],front],0,spec.height),dependencies:[spec.id]};
    }),
  ]);
  for(const [id,maxY,pad] of [
    ['building.parking',5.2,1],
    ['garden.sw',11,1],['walkway.east',5,1],['walkway.west',5,1],['building.student-parking',5.2,1],['site.pond',7,1],['court.sports',8,1],['gate.side',6.2,1],['campus.perimeter',3,.4]
  ]) chunks.push({id,bounds:rect(zones.get(id),id==='site.pond'?-1.5:-.2,maxY,pad),dependencies:['site.ground']});
  for(const id of ['walkway.east','walkway.west','building.parking','building.student-parking'])
    chunks.push({id:id+'.roof',roof:true,bounds:rect(zones.get(id),3.09,4.37,.2),dependencies:[id]});
  chunks.push({id:'gate.side.roof',roof:true,bounds:[[123.87,3.14,-26.39],[125.53,3.96,-19.61]],dependencies:['gate.side']});
  chunks.push({id:'site.pond.roof',roof:true,bounds:[[8.1,2.5,-49.2],[13.1,5,-43.4]],dependencies:['site.pond']});
  chunks.push({id:'site.circulation',bounds:[[-125,-.2,-125],[125,10,125]],dependencies:['site.ground']});
  chunks.push({id:'garden.sw.shelter.roof',roof:true,bounds:[[-81.03,2.98,-33.84],[-75.47,4.2,-28.86]],dependencies:['garden.sw']});
  return [...chunks,...layout.blocks.flatMap(b=>blockChunks(b,zones.get(b.id)))];
}

function lane(c,a,b,w){
  const [ax,az]=a,[bx,bz]=b;
  if(ax!==bx&&az!==bz) throw Error('Lane edges must be orthogonal');
  if(ax===bx&&az===bz) return;
  c.box('path',[(ax+bx)/2,.002,(az+bz)/2],[ax===bx?w:Math.abs(ax-bx)+w*.66,.024,az===bz?w:Math.abs(az-bz)+w*.66]);
}

function connector(c,roof,id,[a,n,b,s]){
  const x=(a+b)/2,z=(n+s)/2,w=b-a,d=s-n;
  c.object(id,'covered-walk',[x,0,z]);
  c.box('path',[x,-.019,z],[w,.051,d]);
  for(let j=0;j<Math.ceil(d/4.4);j++){
    const zz=n+2.17+j*(d-4.34)/(Math.ceil(d/4.4)-1);
    for(const xx of [a+.30,b-.30]){
      c.solid(id+'.column.'+j+'.'+xx,'obstacle','stucco',[xx,1.52,zz],[.27,3.04,.29]);
      c.box('basalt',[xx,.22,zz],[.34,.44,.34]);
      c.box('trim',[xx,2.92,zz],[.37,.16,.37]);
    }
    c.beam('iron',[a+.17,3.05,zz],[b-.17,3.05,zz],.10,'square');
  }
  roof.hip('roof',x,z,w+.16,d+.20,3.14,3.69,1.12);
  roof.box('roof-edge',[x,3.11,z],[w+.22,.083,d+.22]);
}

function fenceAlongZ(c,id,x,zA,zB){
  const count=Math.ceil((zB-zA)/3.75),step=(zB-zA)/count;
  for(let i=0;i<count;i++){
    const z=zA+i*step, middle=z+step*.5;
    c.box('stucco',[x,.93,z],[.43,1.86,.31]);
    c.box('trim',[x,1.87,z],[.57,.15,.45]);
    c.solid(id+'.plinth.'+i,'boundary','stucco',[x,.48,middle],[.255,.96,step]);
    c.box('trim',[x,.99,middle],[.34,.085,step]);
    c.proxy(id+'.grille.'+i,'boundary',[x,1.415,middle],[.13,.86,step]);
    for(let j=0;j<11;j++) c.box('iron',[x,1.44,z+(j+.5)*step/11],[.032,.74,.031]);
    for(const h of [1.13,1.68]) c.box('iron',[x,h,middle],[.048,.035,step]);
  }
  c.box('stucco',[x,.94,zB],[.43,1.88,.31]);
}

function perimeter(parts){
  const c=parts.chunk('campus.perimeter');
  c.object('campus.perimeter','boundary',[0,0,-124.7]);
  boundary(c,-124.7,-124.7,124.7,'campus.north');
  fenceAlongZ(c,'campus.west',-124.7,-124.7,117.8);
  fenceAlongZ(c,'campus.east.north',124.7,-124.7,-25.85);
  fenceAlongZ(c,'campus.east.south',124.7,-20.15,117.8);
}

function sideGate(c,roof){
  const x=69.7,z=-23;
  c.object('gate.side','gate',[x,0,z],{clearWidth:5.22});
  for(const s of [-1,1]){
    const post=z+s*2.82;
    c.solid('gate.side.post.'+s,'boundary','stucco',[x,1.52,post],[.71,3.04,.57]);
    c.box('basalt',[x,.32,post],[.79,.64,.68]);
    c.box('trim',[x,3.09,post],[.86,.15,.73]);
    c.door({id:'gate.side.leaf.'+s,gate:'side',roomId:null,level:1,
      position:[x,0,z+s*1.27],pivot:[x,0,z+s*2.54],leafWidth:2.54,leafHeight:2.24,thickness:.08,
      closedYaw:s<0?-Math.PI/2:Math.PI/2,openYaw:0,initialYaw:s<0?-Math.PI/2:Math.PI/2,
      navFrom:'gate.side.portal',navTo:'gate.side.exit'});
  }
  c.box('stucco',[x,2.91,z],[.62,.39,5.42]);
  c.box('lacquer',[x-.346,3.02,z],[.075,.56,3.93]);
  c.plane('campus-gate-side',[x-.39,3.02,z],[3.76,.49],-Math.PI/2);
  c.box('path',[68.83,-.018,z],[4.14,.072,4.74]);
  roof.box('wood-dark',[x,3.202,z],[1.32,.053,6.37]);
  roof.hip('roof',x,z,1.45,6.55,3.22,3.82,.35);
  c.nav('gate.side.portal',[68.29,0,z],'portal');
  c.nav('gate.side.exit',[69.74,0,z],'portal');
  c.link('gate.side.portal','gate.side.exit','door',{doorId:'gate.side.leaf.-1'});
  
  c.anchor('gate.side.exit.anchor','exit',[69.74,0,z],{rotationY:Math.PI/2});
  c.portal({id:'portal.gate.side',node:'gate.side.portal',width:5.22,height:2.71,kind:'exit'});
}

function parking(c,roof,[a,n,b,s],id='parking'){
  const x=(a+b)/2,z=(n+s)/2,w=b-a,d=s-n;
  c.object(id==='parking'?'building.parking':id,'open-shelter',[x,0,z]);
  c.box('cement',[x,-.04,z],[w,.085,d]);
  for(let i=0;i<8;i++){
    const xx=a+.46+i*(w-.92)/7;
    for(const zz of [n+.43,s-.51]){
      c.solid(id+'.post.'+i+'.'+zz,'obstacle','iron',[xx,1.69,zz],[.16,3.38,.16]);
      c.box('basalt',[xx,.14,zz],[.31,.28,.31]);
    }
    c.beam('iron',[xx,3.33,n+.35],[xx,3.33,s-.38],.102,'square');
  }
  roof.hip('roof',x,z,w+.35,d+.33,3.43,4.27,w-5.5);
  const count=Math.floor(w/4.5);
  for(let i=0;i<count;i++){
    const xx=a+(i+.5)*w/count, zz=n+1.86;
    c.prop(id+'.rack.'+i,'bike_rack',[xx,0,zz],0);
    c.proxy(id+'.rack.'+i+'.proxy','obstacle',[xx,.35,zz],[2.71,.69,.82]);
    for(const dx of [-.83,.68]){
      const bike=id==='parking'?'motorbike_lowpoly':(i%3===0&&dx>0?'v2_electric':'bicycle');
      c.prop(id+'.vehicle.'+i+'.'+dx,bike,[xx+dx,0,zz+1.19],Math.PI*.5);
      c.proxy(id+'.vehicle.'+i+'.'+dx+'.proxy','obstacle',[xx+dx,.59,zz+1.19],[1.81,1.18,.75]);
    }
    c.box('sport-line',[xx,.012,n+5.11],[3.5,.012,.047]);
  }
  c.nav(id+'.center',[x,0,s-2.72]);
  c.nav(id+'.door',[x,0,s+.8],'portal');
  c.link(id+'.door',id+'.center');
  c.anchor(id+'.inspect','interaction',[x,0,s-2.72]);
}

function sports(c,[a,n,b,s]){
  const cx=(a+b)/2,z=(n+s)/2;
  c.object('court.sports','sports-court',[cx,0,z]);
  c.box('cement',[cx,-.03,z],[b-a,.074,s-n]);
  indoorCourt(c,'outdoor', [cx,z],b-a-4.6,s-n-4.0);
  for(let i=0;i<3;i++){
    const p=[b-1.68,0,n+4+i*3.25];
    c.prop('court.bleacher.'+i,'sports_bleacher',p,-Math.PI/2);
    c.proxy('court.bleacher.'+i+'.proxy','obstacle',[p[0],1.285,p[2]],[2.14,2.57,3.0]);
  }
  for(const [i,x] of [a+.95,b-.65].entries()){
    lamp(c,'court.sports.lamp.'+i,x,s-1.35,false);
    lamp(c,'court.sports.far-lamp.'+i,x,n+1.12,false);
  }
  c.nav('sports.entry',[42.5,0,-31.1],'portal');
  c.nav('sports.aisle',[42.5,0,-44.5]);
  c.link('sports.entry','sports.aisle');
  c.anchor('sports.patrol','patrol',[42.5,0,-44.5]);
}

function garden(c,roof,[a,n,b,s]){
  const cx=(a+b)/2;
  c.object('garden.sw','garden',[cx,0,(s+n)/2]);
  const nodes=[[-64.6,41.7],[-54.8,41.7],[-54.8,32.8],[-49.4,32.8],[-49.4,41.7],[-54.8,41.7]];
  for(let i=1;i<nodes.length;i++) lane(c,nodes[i-1],nodes[i],1.54);
  for(const [i,[x,z]] of [[-61.8,30.4],[-124.75,47.3],[-49.85,46.3],[-47.4,26.2],[-64.1,36.8]].entries()){
    const key='garden.sw.planter.'+i;
    planter(c,key,x,z,3.25,2.55,.35);
    c.tree(key+'.tree',[x,.35,z],5.1+i*.27,548+i*32,i%2?'shade':'flamboyant');
    c.plants([x,.37,z],[3,2.23],31,91+i*21);
  }
  bench(c,'garden.sw.bench.e',-47.65,38.4,Math.PI/2);
  bench(c,'garden.sw.bench.w',-53.26,37.5,Math.PI/2);
  for(const [i,p] of [[-61.1,42.92],[-48.2,31.52]].entries()) lamp(c,'garden.sw.lamp.'+i,p[0],p[1],i===0);
  nodes.slice(0,-1).forEach(([x,z],i)=>c.nav('garden.node.'+i,[x,0,z]));
  for(const i of [1,3,4]) c.link('garden.node.'+(i-1),'garden.node.'+i);
  gardenShelter(c,roof);
  c.link('garden.node.4','garden.node.1');
  c.anchor('garden.hiding','hiding_spot',[-52.45,0,37.5]);
  c.anchor('garden.checkpoint','checkpoint',[-54.8,0,32.8]);
}

function circulation(parts,layout,zones){
  const c=parts.chunk('site.circulation');
  const points=new Map();
  function point(id,x,z){points.set(id,[x,z]);c.nav(id,[x,0,z]);}
  function route(...ids){
    for(let i=1;i<ids.length;i++){
      const [a,b]=[ids[i-1],ids[i]];
      c.link(a,b);
      if(points.has(a)&&points.has(b)) lane(c,points.get(a),points.get(b),1.75);
    }
  }
  const west=-66.5,east=67.1,north=-58.25,south=56.83;
  [
    ['ring.w.s',west,53.85],['ring.w.B',west,51.47],['ring.w.garden',west,41.7],['ring.w.mid',west,-39.6],['ring.w.n',west,north],
    ['ring.n.center',31,north],['ring.e.n',east,north],['ring.e.upper',east,-29.7],['ring.e.side',east,-23],
    ['ring.e.medical',east,36.31],['ring.e.parking',east,51.7],['ring.e.s',east,south],
    ['ring.s.main',0,53.85],['ring.s.guard',12.62,south],['ring.s.turn',9.3,south],['ring.s.inner',9.3,53.85],
    ['west.hub',-36,-16],['west.north',-36,-39.6],['west.C',-36,-8.14],['west.library',-36,16.6],
    ['north.gym',-33.38,-39.6],['north.storage',15.62,-39.6],['north.main',31,-39.6],
    ['yard.e.connector',0,-17.25],['east.hub',36,-17.25],['east.sports',36,-29.7],['sports.path',42.5,-29.7],
    ['hall.north',31,-62.5],['canteen.turn',9.3,49.1],['parking.students.path',-11.7,53.85],['pond.south.approach',5.6,-39.6],['pond.north.approach',5.6,north],
    ['east.lab',36,3.05],['east.admin',36,22.85],
  ].forEach(([id,x,z])=>point(id,x,z));
  route('ring.s.main','parking.students.path','ring.w.s','ring.w.B','ring.w.garden','ring.w.mid','ring.w.n','pond.north.approach','ring.n.center','ring.e.n','ring.e.upper','ring.e.side','ring.e.medical','ring.e.parking','ring.e.s','ring.s.guard','ring.s.turn','ring.s.inner','ring.s.main');
  route('gate.threshold','ring.s.main');
  route('ring.w.garden','garden.node.0');
  route('yard.front','west.hub','west.north','ring.w.mid');
  route('west.hub','west.C','west.library');
  route('west.north','north.gym','pond.south.approach','north.storage','north.main','ring.n.center');
  route('yard.front','yard.e.connector','east.hub','east.sports','sports.path','ring.e.upper');
  route('sports.path','sports.entry');
  route('east.hub','east.lab','east.admin');
  route('ring.n.center','hall.north');
  route('ring.s.inner','canteen.turn');
  route('parking.students.path','building.student-parking.door');
  lane(c,[-11.7,53.85],[-11.7,47.65],1.8);
  route('pond.south.approach','pond.south');
  route('pond.north.approach','pond.north');
  lane(c,[5.6,-39.6],[5.6,-42.8],2);
  lane(c,[5.6,north],[5.6,-56.2],2);
  const access={
    'building.hall':'hall.north','building.canteen':'canteen.turn',
    'building.B':'ring.w.B','building.C':'west.C','building.library':'west.library','building.lab':'east.lab',
    'building.gym':'north.gym','building.medical':'ring.e.medical','building.admin':'east.admin',
    'building.guard':'ring.s.guard','building.storage':'north.storage','building.technical':'ring.w.mid'
  };
  for(const spec of layout.campusBuildings){
    const zone=zones.get(spec.id), main=access[spec.id], [,zp]=points.get(main);
    const {doors}=entryPoints(zone,spec);
    if(['hall','canteen'].includes(spec.style)){
      const x=spec.style==='hall'?31:9.3,z=zone[1]-.78;
      const turn=spec.id+'.rear.turn';
      point(turn,x,z);
      route(main,turn,spec.id+'.room.1.rear.outside');
      lane(c,[x,z],[doors[0],z],1.24);
    }
    const accessNodes=doors.map((x,i)=>{
      const id=spec.id+'.approach.'+i;
      const coincides=Math.abs(points.get(main)[0]-x)<.001;
      if(!coincides) point(id,x,zp);
      route(coincides?main:id,spec.id+'.room.'+(i+1)+'.outside');
      lane(c,[x,zp],[x,zone[3]+.035],1.24);
      return coincides?null:id;
    });
    const dir=points.get(main)[0]>doors[0]?-1:1;
    const ordered=accessNodes.filter(Boolean);
    route(main,...(dir===1?ordered:ordered.reverse()));
  }
  const parkMid=(zones.get('building.parking')[0]+zones.get('building.parking')[2])/2;
  point('parking.path',parkMid,51.7);
  route('ring.e.parking','parking.path','parking.door');
  lane(c,[parkMid,51.7],[parkMid,48.99],2.8);

  for(const [i,[x,z,size]] of [
    [-63.6,52.32,5.1],[-62.72,18,6.1],[-64.51,4.25,4.1],[-64.31,-8.38,4.45],[-64.23,-51.8,6.3],
    [-9,-40.4,5.7],[2.48,-41.75,5.4],[30.1,14,5.1],
    [64.85,3.86,5.7],[64.71,25.23,5.6],[62.93,54.1,5.6],[7.85,49.96,4.15]
  ].entries()){
    const key='campus.verge.'+i;
    c.tree(key,[x,0,z],size,318+i*67,i%3===0?'flamboyant':'shade');
    c.plants([x,0,z],[2.5,2.2],17,478+i*11);
  }
  for(const [i,[x,z,lit]] of [[-64.45,-22,false],[-64.45,18,false],[-33.2,22,true],[38.6,25,true],[65.6,6.7,false],[64.1,-26.5,true],[-26.2,-41.5,false],[20.65,-41.3,false]].entries()){
    lamp(c,'campus.path.lamp.'+i,x,z,lit);
  }
  c.prop('west.noticeboard','outdoor_noticeboard',[-32.1,0,16.9],Math.PI/2);
  c.proxy('west.noticeboard.proxy','obstacle',[-32.1,1.20,16.9],[.82,2.4,2.10]);
}

export function expansion(parts,layout){
  const zones=footprints(layout);
  for(const spec of layout.campusBuildings)auxiliaryBuilding(parts,layout,spec,zones.get(spec.id));
  for(const spec of layout.blocks)academicBlock(parts,spec,zones.get(spec.id));
  for(const id of ['walkway.west','walkway.east'])connector(parts.chunk(id),parts.chunk(id+'.roof'),id,zones.get(id));
  garden(parts.chunk('garden.sw'),parts.chunk('garden.sw.shelter.roof'),[-65,23,-45,51]);
  perimeter(parts);
  sideGate(parts.chunk('gate.side'),parts.chunk('gate.side.roof'));
  stadium(parts.chunk('court.sports'),zones.get('court.sports'));
  for(const id of ['building.parking','building.student-parking'])
    parking(parts.chunk(id),parts.chunk(id+'.roof'),zones.get(id),id==='building.parking'?'parking':id);
  buildPond(parts);
  const site=parts.chunk('site.circulation');
  for(const n of layout.outdoorNavigation?.nodes??[])site.nav(n.id,[n.point[0],0,n.point[1]]);
  for(const [a,b] of layout.outdoorNavigation?.links??[])site.link(a,b);
  for(const path of layout.paths??[]){
    for(let i=1;i<path.length;i++)lane(site,path[i-1],path[i],2.0);
  }
  const groves=[[-110,-52],[-95,-54],[-63,-99],[49,-99],[44,-75],[18,-63],[-27,-60],[-17,-52],[22,-47],[-77,-5],[50,1],[-100,77],[-47,88],[37,101],[115,65]];
  for(const [i,[x,z]] of groves.entries()){
    for(const [j,[dx,dz]] of [[0,0],[-3.7,3.1],[3.2,4.9]].entries()){
      const key='grove.'+i+'.'+j;
      site.tree(key,[x+dx,0,z+dz],5.6+(i*3+j)%4,1531+51*i+j,j===2?'flamboyant':'shade');
      site.plants([x+dx,0,z+dz],[2.5,2.2],9,2531+i+j);
    }
  }
  for(const [i,[x,z]] of [[-34,51],[-60,81],[37,79],[40,36],[49,-9],[43,-56],[-69,-48],[-62,-77],[-72,3],[-95,-45],[-96,82],[94,87],[21,-60],[31,106],[-34,104]].entries()){
    site.tree('grounds.tree.'+i,[x,0,z],6.1+i%4,991+i*53,i%2?'shade':'flamboyant');
    bench(site,'grounds.bench.'+i,x+2.1,z,Math.PI/2);
    if(i%2===0)lamp(site,'grounds.lamp.'+i,x-2.4,z,true);
  }
}
