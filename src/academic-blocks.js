import {flightDetails,landingGuard,shaftParapet} from './stair-details.js';
// All corridors share Nhà A's measured floor levels. The north bay contains an open stairwell.
export function blockChunks(spec,zone){
  const [a,n,b,s]=zone, result=[];
  spec.rooms.forEach((rooms,k)=>{
    const id=spec.id+'.L'+(k+1),y=.16+3.6*k;
    result.push({id,level:k+1,bounds:[[a-.4,y-.25,n-.4],[b+.4,y+3.65,s+1.8]],dependencies:['site.ground']});
    rooms.forEach((_,i)=>result.push({id:id+'.r'+i+'.interior',interior:true,level:k+1,bounds:[[a,y,n+12+i*(s-n-12)/rooms.length],[b-3,y+3.55,n+12+(i+1)*(s-n-12)/rooms.length]],dependencies:[id]}));
  });
  result.push({id:spec.id+'.roof',roof:true,bounds:[[a-.8,spec.floors*3.6,n-.8],[b+.8,spec.floors*3.6+3.4,s+.8]],dependencies:[spec.id+'.L'+spec.floors]});
  return result;
}

function furniture(c,id,label,x,z,y,w,d){
  const prop=(key,model,dx,dz,width,depth,height,offset=0,yaw=0,scale=[1,1,1])=>{
    c.prop(id+'.'+key,model,[x+dx,y+offset,z+dz],yaw,scale);
    if(width)c.proxy(id+'.'+key+'.proxy','obstacle',[x+dx,y+offset+height/2,z+dz],[width,height,depth]);
  };
  const chair=(key,dx,dz)=>prop(key,'student_chair',dx,dz,.48,.48,.85,0,Math.PI);
  const desk=(key,dx,dz)=>prop(key,'teacher_desk',dx,dz,1.42,.7,.75);
  if(label==='Nhà vệ sinh'){
    for(const i of [-1,0,1]){
      prop('wc'+i,'v2_toilet',i*1.8,-d*.24,.7,.88,.9);
      c.box('painted-wall',[x+i*1.8+.77,y+.88,z-d*.24],[.08,1.76,1.83]);
    }
    prop('sink','v2_basin',0,d*.24,1,.68,.85);
  }else if(/^1\dB/.test(label)||label==='Phòng máy tính'){
    c.prop(id+'.board','blackboard',[x,y+1.1,z-d/2+.25]);
    desk('teacher',-w*.25,-d*.29);
    for(let row=0;row<3;row++)for(let col=0;col<(label==='Phòng máy tính'?8:3);col++){
      const dx=label==='Phòng máy tính'?-w*.31+col*w*.077:(col-1)*Math.min(2.65,w/4),dz=(row-.6)*Math.min(1.8,d/4.8),key=row+'.'+col;
      prop(key,'double_desk',dx,dz,1.2,.52,.75);chair('chair'+key,dx,dz+.53);
      if(label==='Phòng máy tính'){
        prop('screen'+key,'computer_monitor',dx,dz-.045,0,0,0,.76);
        prop('keys'+key,'keyboard',dx,dz+.14,0,0,0,.76);
        c.box('basalt',[x+dx+.45,y+.79,z+dz+.12],[.068,.043,.11]);
      }
    }
  }else if(['Hóa học','Vật lý','Sinh học','Chuẩn bị','Thiết bị mạng'].includes(label)){
    for(let row=0;row<2;row++)for(let col=0;col<Math.max(2,Math.floor(w/6));col++){
      const cols=Math.max(2,Math.floor(w/6));
      const dx=(col-(cols-1)/2)*Math.min(4.4,w/(cols+1)),dz=(row-.5)*d*.43,key=row+'.'+col;
      prop('bench'+key,'lab_table',dx,dz,1.5,.72,.95);
      const model={'Hóa học':'v2_testTubes','Vật lý':'v2_physics','Sinh học':'v2_scope','Chuẩn bị':'v2_chemistry','Thiết bị mạng':'desktop_pc'}[label];
      prop('kit'+key,model,dx,dz,0,0,0,.95,0,[.72,.72,.72]);
    }
    for(let i=0;i<3;i++)prop('cabinet'+i,'lab_cabinet',-w*.39,(i-1)*1.36,.65,1.12,1.85,0,Math.PI/2);
    for(let i=0;i<Math.floor((w-7)/2.65);i++){
      const dx=-w/2+2.8+i*2.65,dz=-d/2+.53;
      c.solid(id+'.worktop.'+i,'obstacle','basalt',[x+dx,y+.87,z+dz],[2.60,.14,.92]);
      c.solid(id+'.cabinet-base.'+i,'obstacle','painted-wall',[x+dx,y+.41,z+dz],[2.55,.83,.86]);
      c.box('iron',[x+dx,y+.46,z+dz+.44],[.055,.52,.042]);
    }
    if(label==='Hóa học')prop('sink','v2_basin',w*.30,-d*.36,1,.7,.85);
  }else{
    desk('desk',0,-d*.23);chair('office-chair',0,-d*.23-.76);
    prop('files','file_cabinet',-w*.35,d*.24,.55,.58,1.48);
    if(label.includes('họp')||label==='Giáo viên'){
      for(const dx of [-1.55,0,1.55]){desk('table'+dx,dx,1);chair('meeting'+dx,dx,1.73);}
    }else if(label==='Hiệu trưởng'||label==='Hiệu phó'){
      prop('books','bookshelf',-w*.33,-d*.18,.65,1.15,1.85,0,Math.PI/2);
      for(const dx of [-.65,.65])chair('guest'+dx,dx,-d*.23+.92);
      if(label==='Hiệu trưởng')prop('plant','flower_pot',w*.29,d*.27,.46,.46,.6);
    }else prop('counter','reception_counter',0,d*.22,1.82,.75,1.1);
  }
  c.prop(id+'.fan','ceiling_fan',[x,y+2.88,z]);
  for(const offset of [-.30,0,.30]){
    const px=x+w*offset;
    c.box('trim',[px,y+3.39,z],[1.44,.1,.24]);
    c.box('lamp',[px,y+3.32,z],[1.31,.055,.16]);
    c.light([px,y+3.24,z],[px,y+.25,z],0xffead0,9,26,9,1.1);
  }
}

export function academicBlock(parts,spec,zone){
  const [a,n,b,s]=zone,wall=b-3,axis=b-1.4,sx=wall-2.0;
  const height=3.6;
  spec.rooms.forEach((rooms,k)=>{
    const floor=k+1,id=spec.id+'.L'+floor,y=.16+k*height,c=parts.chunk(id);
    const solid=(key,kind,mat,x,h,z,w,hh,d)=>c.solid(id+'.'+key,kind,mat,[x,y+h,z],[w,hh,d]);
    const slab=(key,x1,z1,x2,z2)=>solid(key,'floor','terrazzo',(x1+x2)/2,-.09,(z1+z2)/2,x2-x1,.18,z2-z1);
    slab('corridor',wall,n,b,s);slab('rooms',a,n+10.5,wall,s);slab('landingN',a,n,wall,n+2);
    slab('shaftWest',a,n+2,sx-1.15,n+10.5);
    if(k===0)slab('stairBase',sx-1.15,n+2,wall,n+10.5);
    solid('shaft.outerWest','wall','stucco',a,1.7,n+6,.22,3.40,12);
    solid('north-wall','wall','stucco',(a+b)/2,1.72,n,b-a,3.44,.22);
    const node=(name,x,z,yy=y)=>{const key=id+'.'+name;c.nav(key,[x,yy,z]);return key;};
    let previous=node('north',axis,n+1.25);
    const lower=node('lower',sx,n+1.25),upper=node('upper',sx,n+11.18);
    c.link(previous,lower);
    const mid=node('stairExit',axis,n+11.18);c.link(previous,mid);c.link(mid,upper);
    if(k<spec.floors-1){
      const count=22;
      const p=[sx,y,n+2],q=[sx,y+height,n+10.5];
      c.ramp(id+'.stair',p,q,2.25);
      const start=node('flightStart',sx,n+2),end=node('flightEnd',sx,n+10.5,y+height);
      c.link(lower,start);c.link(start,end,'stairs');c.link(end,spec.id+'.L'+(floor+1)+'.upper');
      c.stair({id:id+'.flight',stairId:spec.id+'.stair',fromLevel:floor,toLevel:floor+1,nodes:[start,end],bidirectional:true,clearWidth:2.1});
      flightDetails(c,id+'.stair',p,q,2.25,count);
      c.light([sx,y+2.4,n+1.1],[sx,y+.4,n+3.5],0xffebce,2,11,5.5,.9);
    }
    if(k>0){
      // Keep the top and bottom stair openings clear, especially at the corridor turn.
      shaftParapet(c,id+'.shaft.corridor.guard',wall+.035,y,n+2.12,n+10.28);
      shaftParapet(c,id+'.shaft.west.guard',sx-1.18,y,n+2.12,n+10.40);
      if(k===spec.floors-1){
        landingGuard(c,id+'.shaft.top.guard',[sx-1.18,y,n+1.96],[wall+.035,y,n+1.96]);
      }
    }
    previous=mid;
    const d=(s-n-12)/rooms.length,w=wall-a;
    rooms.forEach((label,i)=>{
      const room=id+'.r'+i,z0=n+12+i*d,z1=z0+d,cz=(z0+z1)/2,doorZ=z0+1.45;
      solid('part'+i,'wall','stucco',(a+wall)/2,1.7,z0,w,3.4,.18);
      if(i===rooms.length-1)solid('end','wall','stucco',(a+wall)/2,1.7,s,w,3.4,.20);
      for(const [key,x] of [['rear',a],['front',wall]]){
        const left=key==='front'?doorZ+.76:z0+.15, winA=left+.55,winB=z1-.75;
        function strip(tag,p,q,h0,h1,mat='stucco'){
          if(q>p)solid(key+i+tag,'wall',mat,x,(h1+h0)/2,(p+q)/2,.20,h1-h0,q-p);
        }
        if(key==='front'){strip('doorpost',z0,doorZ-.76,0,3.4);strip('header',doorZ-.76,left,2.25,3.4);}
        strip('pier',left,winA,0,3.4);strip('tail',winB,z1,0,3.4);
        strip('sill',winA,winB,0,.98);strip('head',winA,winB,2.52,3.4);
        c.proxy(id+'.'+key+i+'.glass','wall',[x,y+1.75,(winA+winB)/2],[.16,1.54,winB-winA]);
        c.box('glass',[x,y+1.75,(winA+winB)/2],[.024,1.48,winB-winA-.044]);
        c.box('trim',[x,y+.95,(winA+winB)/2],[.43,.12,winB-winA+.24]);
        c.box('trim',[x,y+2.58,(winA+winB)/2],[.33,.14,winB-winA+.28]);
        for(const height of [1.04,1.95,2.49])
          c.box('wood-dark',[x,y+height,(winA+winB)/2],[.15,.052,winB-winA]);
        for(const z of [winA,winB])
          c.box('trim',[x,y+1.76,z],[.35,1.68,.14]);
        for(let j=0;j<=Math.ceil((winB-winA)/1.05);j++){
          const z=winA+(winB-winA)*j/Math.ceil((winB-winA)/1.05);
          c.box('wood-dark',[x,y+1.75,z],[.24,1.55,.044]);
        }
      }
      const did='door.'+room,inside=node('inside'+i,wall-.95,doorZ),outside=node('out'+i,axis,doorZ);
      c.link(previous,outside);previous=outside;
      c.link(outside,inside,'door',{doorId:did});c.room({id:room,label,buildingId:spec.id,level:floor,floorY:y,bounds:[[a+.13,y,z0+.13],[wall-.13,y+3.36,z1-.13]],doors:[did],status:'furnished'});
      c.door({id:did,roomId:room,level:floor,position:[wall,y,doorZ],pivot:[wall-.08,y,doorZ-.7],leafWidth:1.36,leafHeight:2.16,clearWidth:1.52,clearHeight:2.25,thickness:.065,initialYaw:-Math.PI+.02,openYaw:-Math.PI+.02,closedYaw:-Math.PI/2,navFrom:outside,navTo:inside});
      c.portal({id:'portal.'+did,node:inside,doorId:did,width:1.52,height:2.25,kind:'door'});
      c.plane('room-'+spec.id.split('.').pop()+'-'+floor+'-'+i,[wall+.12,y+2.57,doorZ],[1.55,.29],Math.PI/2);
      furniture(parts.chunk(room+'.interior'),room,label,(a+wall)/2,cz,y,w,d);
    });
    const tail=node('south',axis,s-.6);c.link(previous,tail);
    if(k===0){
      c.ramp(id+'.entryRamp',[axis,0,s+1.5],[axis,y,s],2.1);
      c.gable('terrazzo','ramp',[axis,0,s+1.5],[axis,y,s],2.1,.085);
      const top=node('threshold',axis,s),outside=node('approach',axis,s+1.5,0);
      c.link(tail,top);c.link(top,outside);
    }
    if(spec.id==='building.C'){
      const bridge=node('bridge',axis,-24.65);
      c.link(bridge,id+'.north');
      c.link(bridge,'corr.L'+floor+'.west');
      slab('bridgeFloor',b,-25.9,-33.19,-23.4);
      if(k>0)for(const z of [-25.88,-23.42])
        landingGuard(c,id+'.bridge.guard.'+z,[b,y,z],[-33.19,y,z]);
    }
    for(let j=0;j<Math.ceil((s-n)/4);j++){
      const z=n+j*(s-n)/Math.ceil((s-n)/4);
      if(spec.id==='building.C'&&Math.abs(z+24.65)<3.9)continue;
      solid('column'+j,'wall','stucco',b-.18,1.70,z,.32,3.4,.35);
      c.box('trim',[b-.18,y+.28,z],[.42,.56,.44]);
    }
    if(k>0){
      const spans=spec.id==='building.C'?[[n,-25.92],[-23.38,s]]:[[n,s]];
      spans.forEach(([from,to],i)=>{
        const x=b-.18,width=to-from,center=(from+to)/2;
        c.solid(id+'.parapet.'+i,'railing','lower-stucco',[x,y+.18,center],[.20,.36,width]);
        solid('handrail'+i,'railing','wood-dark',x,1.045,center,.138,.104,width);
        c.proxy(id+'.grille.'+i,'railing',[x,y+.68,center],[.080,.67,width]);
        for(let z=from+.12;z<to;z+=.19)c.box('iron',[x,y+.69,z],[.041,.70,.039]);
      });
      c.solid(id+'.south-guard','railing','iron',[(wall+b)/2,y+.57,s-.035],[b-wall,1.14,.07]);
    }
    c.box('trim',[(a+b)/2,y+3.47,n+1.0],[b-a,.18,2]);
    c.box('trim',[(a+wall)/2,y+3.47,(n+12+s)/2],[wall-a,.18,s-n-12]);
  });
  const roof=parts.chunk(spec.id+'.roof');
  roof.box('trim',[(a+b)/2,spec.floors*3.6+.13,(n+s)/2],[b-a,.16,s-n]);
  roof.hip('roof',(a+b)/2,(n+s)/2,b-a+1,s-n+1,spec.floors*3.6+.27,spec.floors*3.6+3.02,2.2);
}
