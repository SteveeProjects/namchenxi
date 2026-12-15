import {flightDetails,landingGuard} from './stair-details.js';
import { furnishRoom } from './building-a-rooms.js';
const PI=Math.PI;

function wall(c,id,x1,x2,z,y,h,mat='stucco',depth=.24) {
  if(x2-x1>.005) c.solid(id,'wall',mat,[(x1+x2)*.5,y+h*.5,z],[x2-x1,h,depth]);
}

function trimBand(c,x1,x2,z,y,h,depth=.26,mat='interior-dado') {
  if(x2-x1>.005) c.box(mat,[(x1+x2)*.5,y+h*.5,z],[x2-x1,h,depth]);
}

function glazing(c,id,x,y,z,w,h,rot=0) {
  c.object(id,'window',[x,y,z],{width:w,height:h,rotationY:rot});
  const widthX=Math.abs(Math.sin(rot))<.5;
  const put=(m,u,v,d,sx,sy,sz) => c.box(m,[x+(widthX?u:d),y+v,z+(widthX?d:u)],widthX?[sx,sy,sz]:[sz,sy,sx]);
  for(const s of [-1,1]) {
    put('trim',s*(w*.5+.038),0,0,.13,h+.16,.35);
    put('wood-dark',s*(w*.5-.043),0,0,.071,h,.10);
    put('trim',0,s*(h*.5+.038),0,w+.18,.10,.37);
    put('wood-dark',0,s*(h*.5-.040),0,w,.07,.11);
  }
  put('basalt',0,-h*.5-.065,0,w+.3,.075,.46);
  for(const face of [-1,1]){
    put('planter-stone',0,-h*.5-.090,face*.159,w+.24,.028,.16);
    put('wood',0,h*.5-.046,face*.068,w-.15,.022,.029);
    for(const s of [-1,1]){
      put('wood',s*(w*.5-.083),0,face*.061,.021,h-.15,.031);
      put('bronze-trim',s*(w*.25-.052),-.14,face*.069,.028,.112,.038);
    }
  }
  put('wood-dark',0,h*.18,0,w-.10,.045,.085);
  for(let i=1;i<4;i++) put('wood-dark',-w*.5+i*w/4,0,0,.039,h-.10,.073);
  put('glass',0,0,0,w-.13,h-.13,.012);
  c.proxy(id+'.pane','wall',[x,y,z],widthX?[w,h,.12]:[.12,h,w]);
}

function rail(c,id,x1,x2,y,z,level) {
  const length=x2-x1;
  if (level===1) return;
  c.solid(id+'.parapet','railing','lower-stucco',[(x1+x2)*.5,y+.195,z],[length,.39,.27]);
  c.box('trim',[(x1+x2)*.5,y+.40,z],[length,.10,.32]);
  c.box('iron',[(x1+x2)*.5,y+1.061,z],[length,.048,.061]);
  c.box('iron',[(x1+x2)*.5,y+.52,z],[length,.032,.045]);
  for(let x=x1+.11;x<x2-.09;x+=.175) {
    c.box('iron',[x,y+.785,z],[.019,.53,.023]);
  }
  c.proxy(id+'.upper','railing',[(x1+x2)*.5,y+.755,z],[length,.70,.11]);
}

function litStrip(c,x,y,z,size) {
  c.box('trim',[x,y,z],[size,.086,.215]);
  c.box('lamp',[x,y-.048,z],[size-.10,.021,.142]);
  for(const side of [-1,1]) c.box('iron',[x+side*(size*.5-.035),y-.024,z],[.07,.079,.205]);
}

function corridor(c,y,level) {
  for (let i=0;i<=12;i++) {
    const x=-32.76+i*5.46;
    const id=`A.L${level}.column.${i}`;
    if(!(i===6&&level===1)){
      c.solid(id,'wall','stucco',[x,y+1.71,-23.19],[.46,3.42,.52]);
      c.box('lower-stucco',[x,y+.273,-23.19],[.515,.546,.58]);
      c.box('trim',[x,y+.553,-23.19],[.545,.075,.596]);
      c.box('trim',[x,y+3.15,-23.19],[.554,.105,.61]);
      c.box('trim',[x,y+3.302,-23.19],[.63,.19,.68]);
      c.box('planter-stone',[x,y+3.058,-23.19],[.507,.046,.564]);
      c.box('planter-stone',[x,y+.646,-23.19],[.495,.039,.562]);
      for(const s of [-1,1]) c.box('trim',[x+s*.171,y+1.844,-22.921],[.036,2.38,.034]);

    }
    if(i<12) rail(c,`A.L${level}.rail.${i}`,x+.25,x+5.21,y,-23.19,level);
    if(i%2===1) litStrip(c,x,y+3.365,-24.52,1.43);
  }
  c.box('stucco',[0,y+3.36,-23.06],[66.55,.37,.52]);
  c.box('trim',[0,y+3.445,-22.757],[66.65,.10,.12]);
  c.box('trim',[0,y+3.14,-22.82],[66.58,.065,.14]);
  c.box('lower-stucco',[0,y-.055,-22.899],[66.51,.142,.21]);
  for(const x of [-21,17]) if(level<3) c.light([x,y+3.27,-24.52],[x,y,-24.52],0xffe5ae,0,17,7,1.36);
}

function roomsFor(c,b,level,y) {
  const roomFront=b.roomFrontZ;
  const rear=b.rearZ;
  const edges=b.roomBoundaries;
  const height=3.39;
  for (const [i,x] of edges.entries()) {
    c.solid(`A.L${level}.partition.${i}`,'wall','painted-wall',[x,y+height*.5,(rear+roomFront)*.5],[.19,height,roomFront-rear]);
    c.box('interior-dado',[x,y+.55,(rear+roomFront)*.5],[.205,1.1,roomFront-rear]);
  }
  for (let i=0;i<edges.length-1;i++) {
    const left=edges[i], right=edges[i+1], mid=(left+right)*.5;
    const label=b.roomLabels[level-1][i];
    const id=label==='11A2'?'A203':`A${level}.bay${i+1}`;
    const dId='door.'+id;
    const doorL=left+.62;
    const width=1.33, doorR=doorL+width, heightDoor=2.22;
    const center=(doorL+doorR)*.5;
    const winL=mid+.12, winR=right-.49, sill=1.12, wh=1.31;
    wall(c,id+'.south.start',left,doorL,roomFront,y,height,'painted-wall');
    wall(c,id+'.south.between',doorR,winL,roomFront,y,height,'painted-wall');
    wall(c,id+'.south.end',winR,right,roomFront,y,height,'painted-wall');
    wall(c,id+'.south.lintel',doorL,doorR,roomFront,y+heightDoor,height-heightDoor,'painted-wall');
    wall(c,id+'.south.sill',winL,winR,roomFront,y,sill,'painted-wall');
    wall(c,id+'.south.head',winL,winR,roomFront,y+sill+wh,height-sill-wh,'painted-wall');
    glazing(c,id+'.window.corridor',(winL+winR)*.5,y+sill+wh*.5,roomFront,winR-winL,wh);
    for (const [k,l,r] of [[0,left,doorL],[1,doorR,right]]) trimBand(c,l,r,roomFront,y,1.07,.26);
    c.box('basalt',[center,y+.012,roomFront],[width,.024,.36]);
    for(const x of [doorL-.045,doorR+.045]) c.box('wood-dark',[x,y+heightDoor*.5,roomFront],[.104,heightDoor,.35]);
    c.box('wood-dark',[center,y+heightDoor+.04,roomFront],[width+.20,.10,.35]);
    const open=id==='A203';
    c.door({id:dId, roomId:id, level, position:[center,y,roomFront],
      pivot:[doorL+.035,y,roomFront-.04], leafWidth:width-.07,clearWidth:width,clearHeight:heightDoor,
      leafHeight:heightDoor-.035, thickness:.062, initialYaw:open?1.50:0, closedYaw:0, openYaw:1.56,
      navFrom:`corr.L${level}.bay${i}`, navTo:`room.${id}.threshold`});
    const signX=doorR+.26;
    if(open){
      c.box('wood-dark',[signX,y+1.87,roomFront+.139],[.42,.22,.025]);
      c.plane('room-11a2',[signX,y+1.87,roomFront+.154],[.403,.202],0);
    } else {
      c.box('wood-dark',[signX,y+1.87,roomFront+.139],[.62,.22,.025]);
      c.plane('room-'+id.toLowerCase(),[signX,y+1.87,roomFront+.154],[.60,.202],0);
    }

    let cursor=left;
    const rearWindows=/^1[012]A/.test(label)||!['Thiết bị','Lưu trữ'].includes(label)?[[left+1.50,1.74],[right-1.21,1.45]]:[[mid-2.03,2.64],[mid+2.03,2.64]];
    for (const [j,[wx,ww]] of rearWindows.entries()) {
      const wy=1.10, hh=1.55;
      const lo=wx-ww*.5, hi=wx+ww*.5;
      wall(c,id+'.north.pier.'+j,cursor,lo,rear,y,height);
      wall(c,id+'.north.sill.'+j,lo,hi,rear,y,wy);
      wall(c,id+'.north.head.'+j,lo,hi,rear,y+wy+hh,height-wy-hh);
      glazing(c,id+'.window.rear.'+j,wx,y+wy+hh*.5,rear,ww,hh);
      cursor=hi;
    }
    wall(c,id+'.north.end',cursor,right,rear,y,height);
    trimBand(c,left,right,rear,y,1.035,.26);
    c.room({id,label:id==='A203'?'Phòng Ngữ văn · 11A2':label,buildingId:'building.A',level,floorY:y,bounds:[[left+.105,y,rear+.13],[right-.105,y+height,roomFront-.14]],
      status:open?'furnished-slice':'furnished',doors:[dId]});
    const outside=`corr.L${level}.bay${i}`, inside=`room.${id}.threshold`;
    c.nav(outside,[center,y,-24.60],'corridor');
    c.nav(inside,[center,y,-26.90],'room');
    c.link(outside,inside,'door',{doorId:dId,minWidth:1.26});
    c.portal({id:'portal.'+dId,node:inside,doorId:dId,width:width,height:heightDoor,kind:'door'});
    if(i) c.link(`corr.L${level}.bay${i-1}`,outside);
  }
}

function endWall(c,x,y,level,z1,z2,windowZ) {
  const id=`A.L${level}.end.${x<0?'west':'east'}`;
  const h=3.39, w=2.28, sill=1.13, wh=1.56;
  const left=windowZ-w*.5,right=windowZ+w*.5;
  const bar=(n,a,b,y0,h0,m='stucco')=>c.solid(id+'.'+n,'wall',m,[x,y0+h0*.5,(a+b)*.5],[.24,h0,b-a]);
  bar('rear',z1,left,y,h); bar('front',right,z2,y,h);
  bar('sill',left,right,y,sill); bar('head',left,right,y+sill+wh,h-sill-wh);
  glazing(c,id+'.window',x,y+sill+wh*.5,windowZ,w,wh,PI*.5);
  c.box('lower-stucco',[x,y+.48,(z1+z2)*.5],[.262,.96,z2-z1]);
}

function stair(parts,b,s,index,y) {
  const level=index+1;
  const name=s.id.split('.')[1];
  const id=`A.${name}.${level}`;
  const c=parts.chunk(id);
  const h=b.floorToFloor*.5;
  const [x1,x2]=s.flightX;
  const lower=s.startZ, far=lower-s.run, back=s.landingRearZ;
  const landCenter=(back+far)*.5, landDepth=far-back, landWidths=5.48;
  c.object(s.id+'.'+level,'stair',[x1,y,lower],{fromLevel:level,toLevel:level+1});
  c.solid(id+'.midlanding','floor','terrazzo',[(x1+x2)*.5,y+h-.09,landCenter],[landWidths,.18,landDepth]);
  c.light([(x1+x2)*.5,y+h+1.7,back+.38],[(x1+x2)*.5,y+h,landCenter],0xffebce,2,11,5.1,.9);
  for(const [flight,x] of [[0,x1],[1,x2]]) {
    const start=flight===0?lower:far;
    const sign=flight===0?-1:1;
    const base=y+flight*h;
    const a=[x,base,start], e=[x,base+h,start+sign*s.run];
    c.ramp(id+'.ramp.'+flight,a,e,s.width);
    flightDetails(c,id+'.flight.'+flight,a,e,s.width,s.stepsPerFlight);
  }
  c.box('trim',[(x1+x2)*.5,y+h-.03,back+.09],[5.51,.10,.21]);
  const farNav=far-.68;
  const n=[`${s.id}.L${level}.start`,`${s.id}.L${level}.lower-end`,`${s.id}.L${level}.mid-w`,`${s.id}.L${level}.mid-e`,`${s.id}.L${level}.upper-start`,`${s.id}.L${level+1}.finish`];
  const ps=[[x1,y,lower],[x1,y+h,far],[x1,y+h,farNav],[x2,y+h,farNav],[x2,y+h,far],[x2,y+2*h,lower]];
  n.forEach((node,i)=>c.nav(node,ps[i],i===2||i===3?'landing':'stairs'));
  n.slice(1).forEach((node,i)=>c.link(n[i],node,i===0||i===4?'ramp':'landing',{stairId:s.id,minWidth:s.width-.14}));
  c.link(`${s.id}.L${level}.south-w`,n[0]);
  c.link(n[5],`${s.id}.L${level+1}.south-e`);
  c.stair({id:id+'.connection',stairId:s.id,fromLevel:level,toLevel:level+1,nodes:n,bidirectional:true,clearWidth:s.width-.14});
}

function classFurnish(parts,b) {
  const y=b.levelYs[1], c=parts.chunk('A.11A2');
  const rear=b.rearZ, front=b.roomFrontZ;
  const prop=(id,asset,x,z,rot=0,scale=[1,1,1],raise=0)=>c.prop('A203.'+id,asset,[x,y+raise,z],rot,scale,{roomId:'A203'});
  const boardX=4.79;
  c.light([7.92,y+2.56,rear+.28],[4.1,y+.18,-29.96],0xffe7bd,27,1,8,.85);
  c.light([1.68,y+2.34,rear+.29],[3.94,y+.13,-30.75],0xc7dcec,14,0,7.5,.81);
  c.contact([6.99,y+.004,-33.91],[1.83,1.33]);
  c.contact([6.97,y+.004,-34.62],[.89,.78]);
  prop('blackboard','blackboard',boardX,rear+.215,0,[1.13,1,1],1.04);
  c.plane('class-banner',[boardX,y+2.955,rear+.15],[4.32,.37],0);
  prop('clock','wall_clock',7.56,rear+.185,0,[1,1,1],2.45);
  prop('teacher-desk','teacher_desk',6.99,-33.91,0);
  c.proxy('A203.teacher-desk.collider','obstacle',[6.99,y+.37,-33.91],[1.4,.74,.67]);
  prop('teacher-chair','teacher_chair',6.97,-34.62,0);
  c.proxy('A203.teacher-chair.collider','obstacle',[6.97,y+.44,-34.62],[.58,.88,.56]);
  prop('books','stack_of_books',7.41,-34.02,.14,[.84,.72,.84],.75);
  prop('locker','hiding_locker',8.60,-27.05,-PI/2);
  c.proxy('A203.locker.collider','obstacle',[8.60,y+.97,-27.05],[.75,1.94,.82]);
  prop('cabinet','metal_locker',8.54,-29.02,-PI/2,[1,.82,1]);
  c.proxy('A203.cabinet.collider','obstacle',[8.54,y+.75,-29.02],[.47,1.5,.9]);
  c.box('wood-dark',[8.29,y+1.79,-30.52],[.09,.88,.67]);
  c.plane('notice',[8.225,y+1.79,-30.52],[.62,.81],-PI/2);
  prop('broom','broom',8.80,-35.75,.23);
  prop('speaker','school_speaker',.55,-35.70,.14,[.84,.84,.84],2.63);

  const rows=[-32.25,-30.73,-29.21,-28.09];
  const cols=[2.04,4.72,7.03];
  rows.forEach((z,i)=>cols.forEach((x,j)=>{
    const slot=`r${i+1}.c${j+1}`;
    prop(slot+'.desk','double_desk',x,z,PI);
    c.contact([x,y+.004,z],[1.67,1.12]);
    c.proxy('A203.'+slot+'.desk.collider','obstacle',[x,y+.375,z],[1.2,.75,.52]);
    for (const s of [-1,1]){
      const xx=x+s*.31, zz=z+.52+(((i*3+j+s+7)%3)-1)*.10;
      prop(slot+'.chair.'+s,'student_chair',xx,zz,PI+(i===3&&j===1?s*.19:0));
      c.contact([xx,y+.004,zz],[.68,.72]);
      c.proxy('A203.'+slot+'.chair.'+s+'.collider','obstacle',[xx,y+.414,zz],[.43,.828,.45]);
    }
    if((i*5+j)%4===0) prop(slot+'.textbook','textbook',x+.24,z+.07,i*.63,[1,1,1],.748);
  }));
  prop('backpack','backpack',7.82,-29.64,PI*.2);
  c.proxy('A203.backpack.collider','obstacle',[7.82,y+.24,-29.64],[.4,.48,.29]);
  for (const z of [-32.95,-29.21]) {
    prop('fan.'+z,'ceiling_fan',4.80,z,0,[1.22,.86,1.22],2.89);
    for(const x of [2.58,7.22]){
      litStrip(c,x,y+3.352,z,1.40);
      c.light([x,y+3.22,z],[x,y+.12,z],0xf3e4bd,3,x<5?27:0,7,1.20);
    }
  }
  c.nav('room.A203.aisle.entry',[1.15,y,-27.36],'room');
  c.nav('room.A203.aisle.front',[1.15,y,-33.4],'room');
  c.nav('room.A203.teaching',[3.46,y,-33.9],'room');
  c.link('room.A203.threshold','room.A203.aisle.entry');
  c.link('room.A203.aisle.entry','room.A203.aisle.front');
  c.link('room.A203.aisle.front','room.A203.teaching');
  c.anchor('Literature_PlayerSpawn','player_spawn',[1.15,y,-30.0],{roomId:'A203'});
  c.anchor('Literature_TeacherSpawn','spawn',[3.46,y,-33.9],{roomId:'A203'});
  c.anchor('Literature_QuestionAnchor','interaction',[4.81,y+1.55,rear+.32],{roomId:'A203'});
  c.anchor('Literature_DoorAnchor','lock',[1.47,y+1.04,-26.05],{doorId:'door.A203'});
  c.anchor('Literature_ExitAnchor','exit',[1.30,y,-24.65],{roomId:'A203'});
  c.prop('literature.bookcase','bookshelf',[8.43,y,-32.6],-Math.PI/2);
  c.proxy('literature.bookcase.proxy','obstacle',[8.43,y+.86,-32.6],[.62,1.72,1.16]);
  c.anchor('A203.item.books','item_spawn',[7.41,y+.758,-34.02],{roomId:'A203',supportId:'A203.teacher-desk'});
  c.anchor('A203.board','puzzle',[4.81,y+1.69,rear+.30],{roomId:'A203',targetId:'A203.blackboard'});
  c.anchor('A203.hide','hiding_spot',[8.60,y+.10,-27.05],{roomId:'A203',targetId:'A203.locker',rotationY:PI/2,entryPosition:[7.77,y,-27.05],interactionPosition:[8.19,y,-27.05]});
  c.anchor('A203.inspect.notice','interaction',[8.16,y+1.6,-30.52],{roomId:'A203'});
}

export function building(parts,layout) {
  const b=layout.buildingA;
  const zs=[b.frontZ,b.rearZ,b.roomFrontZ];
  const [front,rear,roomFront]=zs;
  for (const [i,y] of b.levelYs.entries()){
    const level=i+1;
    const c=parts.chunk('A.L'+level);
    c.object('A.floor.'+level,'floor',[0,y,front]);
    c.solid(`A.L${level}.hall.slab`,'floor','terrazzo',[0,y-.085,(front+roomFront)*.5],[66.38,.17,front-roomFront]);
    c.solid(`A.L${level}.rooms.slab`,'floor','terrazzo',[0,y-.085,(roomFront+rear)*.5],[53.6,.17,roomFront-rear]);
    c.solid(`A.L${level}.stair.entrance`,'floor','terrazzo',[-29.9,y-.085,(roomFront+b.stairWest.startZ)*.5],[6.2,.17,roomFront-b.stairWest.startZ]);
    c.solid(`A.L${level}.stair.rear.floor`,'floor','terrazzo',[-29.9,y-.085,(rear+b.stairWest.landingRearZ)*.5],[6.2,.17,b.stairWest.landingRearZ-rear]);
    if(i===0) c.solid('A.CT1.floor.base','floor','cement',[-29.9,y-.085,(b.stairWest.startZ+b.stairWest.landingRearZ)*.5],[6.2,.17,b.stairWest.startZ-b.stairWest.landingRearZ]);
    const east=b.stairEast;
    c.solid(`A.L${level}.CT2.entrance`,'floor','terrazzo',[29.9,y-.085,(roomFront+east.startZ)*.5],[6.2,.17,roomFront-east.startZ]);
    c.solid(`A.L${level}.CT2.rear`,'floor','terrazzo',[29.9,y-.085,(rear+east.landingRearZ)*.5],[6.2,.17,east.landingRearZ-rear]);
    if(i===0) c.solid('A.CT2.floor.base','floor','cement',[29.9,y-.085,(east.startZ+east.landingRearZ)*.5],[6.2,.17,east.startZ-east.landingRearZ]);
    if(i>0){
      for(const [name,x,spec] of [['CT1',-29.9,b.stairWest],['CT2',29.9,east]]){
        landingGuard(c,'A.'+name+'.L'+level+'.rear.guard',
          [x-2.85,y,spec.landingRearZ-.045],[x+2.85,y,spec.landingRearZ-.045]);
        const [left,right]=[...spec.flightX].sort((a,b)=>a-b),z=spec.startZ+.045;
        landingGuard(c,'A.'+name+'.L'+level+'.flightGap.guard',
          [left+spec.width/2,y,z],[right-spec.width/2,y,z]);
      }
    }
    if(i===2){
      for(const [name,spec] of [['CT1',b.stairWest],['CT2',east]]){
        const x=spec.flightX[0],z=spec.startZ+.045;
        landingGuard(c,'A.'+name+'.top.guard',[x-spec.width/2,y,z],[x+spec.width/2,y,z]);
      }
    }
    roomsFor(c,b,level,y);
    b.roomLabels[i].forEach((label,j)=>{if(label!=='11A2') furnishRoom(parts,b,level,j,label);});
    corridor(c,y,level);
    const pipeStart=i===0?.195:y;
    const pipeEnd=i===2?10.885:b.levelYs[i+1];
    for(const x of [-25,-16,16,25]){
      c.cyl('pole',[x,(pipeStart+pipeEnd)*.5,-22.737],.040,.04,pipeEnd-pipeStart,8);
      c.box('iron',[x,[1.7,4.9,8.4][i],-22.84],[.10,.032,.21]);
    }
    if(i===2){
      c.box('wood-dark',[0,10.4,-22.56],[11.27,.60,.15]);
      c.plane('school-sign',[0,10.4,-22.472],[11.14,.52],0);
    }
    endWall(c,-32.98,y,level,rear,roomFront,-30.7);
    endWall(c,32.98,y,level,rear,i===0?roomFront:front,-29.7);
    if(i===0){
      c.solid('A.east.apron','floor','terrazzo',[34.83,y-.08,-23.98],[3.36,.16,1.30]);
      c.box('path',[35.32,.008,-30.92],[1.72,.032,14.8]);
      c.nav('A.east.sill',[33.96,y,-24.63],'portal');
      c.nav('A.east.turn',[35.28,y,-24.63],'walk');
      c.nav('A.east.path',[35.28,0,-25.95],'walk');
      c.ramp('A.east.ramp',[35.28,y,-24.63],[35.28,0,-25.95],1.5);
      c.gable('terrazzo','ramp',[35.28,y,-24.63],[35.28,0,-25.95],1.5,.09);
      c.nav('A.rear.approach',[35.28,0,-38.14],'walk');
      c.link('corr.L1.east','A.east.sill');c.link('A.east.sill','A.east.turn');c.link('A.east.turn','A.east.path');c.link('A.east.path','A.rear.approach');
    }
    for (const x of [-32.98,32.98]) c.box('trim',[x,y+3.49,(front+rear)*.5],[.28,.23,front-rear]);
    c.box('trim',[0,y+3.49,rear],[66.22,.23,.30]);
    for (const [name,l,r] of [['west',-33,-26.8],['east',26.8,33]]){
      const x=(r+l)*.5, w=2.71, sill=1.12, h=1.57;
      wall(c,`A.L${level}.${name}.rear.left`,l,x-w*.5,rear,y,3.39);
      wall(c,`A.L${level}.${name}.rear.right`,x+w*.5,r,rear,y,3.39);
      wall(c,`A.L${level}.${name}.rear.sill`,x-w*.5,x+w*.5,rear,y,sill);
      wall(c,`A.L${level}.${name}.rear.head`,x-w*.5,x+w*.5,rear,y+sill+h,3.39-sill-h);
      glazing(c,`A.L${level}.${name}.stair-window`,x,y+sill+h*.5,rear,w,h);
      trimBand(c,l,r,rear,y,1.05);
    }
    c.box('trim',[0,y+3.40,-29.44],[53.6,.109,13.35]);
    for(const x of [-29.9,29.9]) c.box('trim',[x,y+3.40,-24.505],[6.2,.109,2.99]);
    c.plane('stair-ct2',[27.07,y+2.39,-26.04],[.65,.325],PI/2);
    c.plane('floor-'+level,[26.688,y+1.68,-27.24],[.34,.34],-PI/2);
    c.plane('stair-ct1',[-27.07,y+2.39,-26.04],[.65,.325],-PI/2);
    c.plane('floor-'+level,[-26.688,y+1.68,-27.24],[.34,.34],PI/2);
    c.box('iron',[-27.08,y+.60,-25.25],[.12,1.20,.12]);
    c.nav(`corr.L${level}.west`,[-29.9,y,-24.65],'corridor');
    c.nav(`corr.L${level}.east`,[30.15,y,-24.65],'corridor');
    c.nav(`stair.CT1.L${level}.south-w`,[-31.42,y,-27.27],'landing');
    c.nav(`stair.CT1.L${level}.south-e`,[-28.48,y,-27.27],'landing');
    c.link(`corr.L${level}.west`,`stair.CT1.L${level}.south-w`);
    c.link(`corr.L${level}.west`,`stair.CT1.L${level}.south-e`);
    c.link(`corr.L${level}.west`,`corr.L${level}.bay0`);
    c.link(`corr.L${level}.east`,`corr.L${level}.bay5`);
    c.nav(`stair.CT2.L${level}.south-w`,[east.flightX[0],y,-27.27],'landing');
    c.nav(`stair.CT2.L${level}.south-e`,[east.flightX[1],y,-27.27],'landing');
    c.link(`corr.L${level}.east`,`stair.CT2.L${level}.south-w`);
    c.link(`corr.L${level}.east`,`stair.CT2.L${level}.south-e`);
    c.anchor(`A.L${level}.patrol`,'patrol',[14,y,-24.8]);
    if(i===1) {
      c.anchor('A.L2.npc','npc_spawn',[10.5,y,-24.65],{rotationY:-PI/2});
      c.prop('A.L2.extinguisher','fire_extinguisher',[10.21,y+.48,-25.89],0);
    }
    if(i===0) {
      c.object('building.A','building',[0,0,b.center[2]]);
      c.ramp('A.access.apron',[0,0,-21.95],[0,y,-23.0],6.38);
      const a=[0,0,-21.95], d=[0,y,-23.0];
      c.gable('terrazzo','ramp',a,d,6.38,.11);
      c.nav('A.entrance',[0,y,-23.0],'portal');
      c.nav('A.entrance.hall',[0,y,-24.6],'corridor');
      c.nav('A.entrance.low',[0,0,-21.95],'walk');
      c.link('yard.approach','A.entrance.low','walk');
      c.link('A.entrance.low','A.entrance','ramp',{minWidth:6.38});
      c.link('A.entrance','A.entrance.hall');
      c.link('A.entrance.hall','corr.L1.bay3');
      c.portal({id:'portal.A.entrance',node:'A.entrance',width:6.38,height:3.28,kind:'entrance'});
      c.anchor('A.lobby.spawn','player_spawn',[0,y,-24.35],{rotationY:0});
      c.anchor('A.lobby.checkpoint','checkpoint',[.5,y,-24.2]);
      for(const x of [-4.12,4.12]){
        c.solid('A.portico.pier.'+x,'wall','stucco',[x,1.72,-21.81],[.55,3.44,.6]);
        c.box('basalt',[x,.32,-21.81],[.73,.64,.77]);
        c.box('trim',[x,3.24,-21.81],[.68,.18,.74]);
      }
      c.box('trim',[0,3.47,-22.10],[9.0,.31,2.6]);
      const portico=parts.chunk('A.portico.roof');
      portico.box('roof-edge',[0,3.66,-21.98],[9.19,.16,2.73]);
      portico.hip('roof',0,-22.06,9.44,2.76,3.72,4.16,7.25);
    }
  }
  for(const spec of [b.stairWest,b.stairEast]) for(let i=0;i<2;i++) stair(parts,b,spec,i,b.levelYs[i]);
  classFurnish(parts,b);
  const r=parts.chunk('A.roof');
  r.box('trim',[0,10.84,-29.60],[66.1,.14,13.32]);
  r.hip('roof',0,-29.58,67.64,15.25,11.06,13.89,56.5);
  r.box('trim',[0,10.96,-29.58],[67.66,.28,15.55]);
  r.box('roof-edge',[0,11.075,-29.58],[68.15,.12,15.71]);
  r.gable('stucco','pediment',0,-22.53,14.3,10.92,12.77,.33);
  for (const side of [-1,1]){
    r.beam('trim',[0,12.83,-22.33],[side*7.21,10.93,-22.33],.19,'square');
    r.beam('roof-edge',[0,12.935,-22.33],[side*7.27,11.00,-22.33],.13,'square');
  }
  r.box('trim',[0,10.94,-22.36],[14.67,.21,.47]);
  r.plane('school-logo',[0,11.52,-22.347],[.65,.65],0);
  for(const x of [-25,-16,16,25]) r.box('iron',[x,10.968,-21.953],[.06,.07,.17]);
}
