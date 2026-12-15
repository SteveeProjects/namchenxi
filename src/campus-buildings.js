const PI=Math.PI;

function strip(c,id,mat,l,r,y,h,z){
  if(r-l>.011) c.solid(id,'wall',mat,[(l+r)/2,y+h/2,z],[r-l,h,.24]);
}

function window(c,id,l,r,z,y,h){
  const mid=(l+r)/2, w=r-l;
  c.object(id,'window',[mid,y+h/2,z],{width:w,height:h});
  c.proxy(id+'.glass','wall',[mid,y+h/2,z],[w,h,.16]);
  c.box('glass',[mid,y+h/2,z],[w-.09,h-.09,.018]);
  for(const x of [l+.019,mid,r-.019]) c.box('wood-dark',[x,y+h/2,z],[.052,h,.099]);
  for(const yy of [y+.025,y+h*.57,y+h-.025]) c.box('wood-dark',[mid,yy,z],[w,.055,.105]);
  c.box('trim',[mid,y-.05,z],[w+.22,.09,.36]);
  c.box('trim',[mid,y+h+.05,z],[w+.19,.085,.31]);
  for(const face of [-1,1]){
    c.box('planter-stone',[mid,y-.102,z+face*.129],[w+.16,.031,.118]);
    for(const x of [l+.057,r-.057]) c.box('wood',[x,y+h/2,z+face*.047],[.019,h-.11,.030]);
    c.box('bronze-trim',[mid+.066,y+h*.36,z+face*.068],[.021,.118,.042]);
  }
}

function furnishing(c,id,profile,l,r,n,f){
  const w=r-l,d=f-n,m=(l+r)/2;
  const prop=(key,model,x,z,y=0,yaw=0,scale=[1,1,1])=>c.prop(id+'.'+key,model,[x,y,z],yaw,scale,{roomId:id});
  const obstacle=(key,x,z,width,height,depth)=>c.proxy(id+'.'+key+'.proxy','obstacle',[x,height/2,z],[width,height,depth]);
  const desk=(key,x,z)=>{
    prop(key,'teacher_desk',x,z);
    obstacle(key,x,z,1.4,.74,.67);
    c.contact([x,.006,z],[1.83,1.18]);
  };
  const chair=(key,x,z,yaw=PI)=>{
    prop(key,'student_chair',x,z,0,yaw);
    obstacle(key,x,z,.43,.83,.45);
  };
  const bench=(key,x,z)=>{
    prop(key,'double_desk',x,z,0,PI);
    obstacle(key,x,z,1.2,.75,.52);
  };
  const shelf=(key,x,z,asset)=>{
    prop(key,asset,x,z,0,-PI/2);
    obstacle(key,x,z,.56,1.86,1.08);
  };
  for(const x of [l+w*.32,l+w*.69]){
    c.box('trim',[x,profile.height-.25,n+d*.49],[1.5,.09,.2]);
    c.box('lamp',[x,profile.height-.303,n+d*.49],[1.42,.02,.13]);
    c.light([x,profile.height-.34,n+d*.49],[x,.1,n+d*.49],0xffe7c6,8,31,12,1.08);
    if(profile.style!=='gym') prop('fan.'+x,'ceiling_fan',x,n+d*.63,profile.height-.68,0,[1.12,1,1.12]);
  }
  switch(profile.style){
    case 'hall':{
      if(profile.index===1){
        shelf('cases',r-.53,n+2,'storage_shelf');
        shelf('supplies',r-.53,n+4,'storage_shelf');
        break;
      }
      const stageLeft=l+2.65, stageRight=r-1;
      const center=(stageLeft+stageRight)/2, stageZ=n+1.65;
      c.solid(id+'.stage','obstacle','wood-dark',[center,.24,stageZ],[stageRight-stageLeft,.48,2.8]);
      c.box('wood',[center,.5,stageZ],[stageRight-stageLeft,.04,2.8]);
      c.box('stage-curtain',[center,2.42,n+.32],[stageRight-stageLeft,3.7,.18]);
      for(let i=0;i<32;i++){
        const x=stageLeft+i*(stageRight-stageLeft)/32;
        c.cyl('stage-curtain',[x,2.42,n+.4],.06,.06,3.7,8);
      }
      prop('lectern','v2_lectern',center,n+2.04,.52);
      for(let row=0;row<10;row++) for(let col=0;col<16;col++){
        const x=l+4.1+col*1.25+(col>=8?2:0);
        chair('audience.'+row+'.'+col,x,n+6.05+row*1.48,PI);
      }
      for(const z of [n+5,n+12,n+19,n+25]){
        c.box('trim',[center,profile.height-.19,z],[w-1,.18,.26]);
        for(const dx of [-8,0,8])c.box('lamp',[center+dx,profile.height-.30,z],[1.62,.044,.14]);
      }
      c.light([center,4.9,n+4],[center,1.2,stageZ],0xffd0a1,0,110,13,.73);
      break;
    }
    case 'canteen':{
      if(profile.index===0){
        for(let row=0;row<4;row++)for(let col=0;col<3;col++){
          const i=row*3+col,x=l+5.2+col*5.7,z=n+4.2+row*3.65;
          c.solid(id+'.dining.'+i,'obstacle','wood',[x,.73,z],[2.38,.093,.92]);
          obstacle('table-base.'+i,x,z,2.2,.70,.88);
          for(const dx of [-1.03,1.03])for(const dz of [-.34,.34])
            c.box('iron',[x+dx,.345,z+dz],[.055,.69,.055]);
          c.box('painted-wall',[x,.786,z],[.16,.043,.12]);
          c.cyl('glass',[x+.18,.842,z],.039,.04,.115,12);
          for(const side of [-1,1]) for(const dx of [-.74,0,.74]){
            chair('dining.'+i+'.'+side+'.'+dx,x+dx,z+side*.84,side>0?PI:0);
          }
        }
        for(let i=0;i<3;i++){
          const x=r-2.4-i*1.58,z=n+2.15;
          c.solid(id+'.service.'+i,'obstacle','lower-stucco',[x,.50,z],[1.56,1,.72]);
          c.box('trim',[x,1.02,z],[1.62,.078,.87]);
          c.box('glass',[x,1.25,z+.28],[1.49,.37,.025]);
        }
        prop('counter','reception_counter',r-1.10,n+1.04);
        obstacle('counter',r-1.10,n+1.04,1.84,1.1,.72);
      } else {
        c.solid(id+'.worktop','obstacle','iron',[r-.49,.46,n+4],[.84,.92,4.6]);
        c.box('trim',[r-.49,.94,n+4],[.89,.05,4.69]);
        c.box('basalt',[r-.51,.971,n+3],[.44,.018,.48]);
        c.beam('iron',[r-.34,1.02,n+3.1],[r-.34,1.29,n+3.1],.039);
        prop('fridge','v2_fridge',r-.86,n+8.1);
        obstacle('fridge',r-.86,n+8.1,.64,1.7,.7);
        prop('stove','v2_stove',r-2.24,n+8.1);
        obstacle('stove',r-2.24,n+8.1,.91,1,.65);
        shelf('supplies',r-.43,n+10.45,'storage_shelf');
      }
      break;
    }
    case 'gym':
      indoorCourt(c,id,[m,n+d*.51],Math.min(w-9,29),Math.min(d-5,16));
      for(let i=0;i<8;i++){
        const x=m-12+i*3.35,z=n+2;
        prop('stands.'+i,'sports_bleacher',x,z,0,PI);
        obstacle('stands.'+i,x,z,3.1,2.48,2.1);
      }
      for(const z of [n+4,n+10,n+16,n+22]){
        c.beam('iron',[l+.23,profile.height-.36,z],[r-.23,profile.height-.36,z],.18,'square');
        for(const x of [m-10,m,m+10]) c.box('lamp',[x,profile.height-.52,z],[1.95,.064,.30]);
      }
      prop('equipment','storage_shelf',r-.56,n+1.1,0,-PI/2);
      obstacle('equipment',r-.56,n+1.1,.5,1.85,1.04);
      break;
    case 'teaching':
      prop('board','blackboard',m,n+.18,1.12);
      desk('teacher',r-1.42,n+1.85);
      prop('books','stack_of_books',r-1.31,n+1.85,.75);
      for(let row=0;row<4;row++) for(let col=0;col<2;col++){
        const x=l+3.17+col*(w-5.03),z=n+3.6+row*1.59;
        const key='student.'+row+'.'+col;
        bench(key,x,z);
        chair(key+'.a',x-.30,z+.55);
        chair(key+'.b',x+.30,z+.55);
      }
      shelf('cupboard',r-.45,f-1.25,'metal_locker');
      break;
    case 'library':
      for(let i=0;i<Math.floor((d-2.2)/1.7);i++){
        const z=n+1.35+i*1.65;
        shelf('shelf.'+i,r-.40,z,'bookshelf');
        if(profile.index===1) shelf('stock.'+i,m+.08,z,'bookshelf');
      }
      if(profile.index===0){
        prop('counter','reception_counter',m,f-1.33);
        obstacle('counter',m,f-1.33,1.86,1.05,.71);
        for(let i=0;i<4;i++){
          const z=n+2.51+i*2.79;
          for(const [j,x] of [m-3.25,m+1.48].entries()){
            const key='reading.'+i+'.'+j;
            c.box('wood',[x,.738,z],[1.85,.083,.90]);
            c.box('wood-dark',[x,.655,z],[1.62,.09,.72]);
            for(const dx of [-.77,.77]) for(const dz of [-.34,.34]){
              c.box('iron',[x+dx,.34,z+dz],[.074,.68,.074]);
            }
            obstacle(key,x,z,1.85,.79,.91);
            for(const s of [-1,1]) for(const dx of [-.37,.37]){
              chair(key+'.seat.'+s+'.'+dx,x+dx,z+s*.78,s===1?PI:0);
            }
            prop(key+'.books','stack_of_books',x+.29,z,.78);
          }
        }
      }
      break;
    case 'lab':
      for(let i=0;i<Math.floor((d-3.0)/2.15);i++){
        const z=n+1.70+i*2.15;
        shelf('supply.'+i,r-.42,z,'lab_cabinet');
        for(const [j,x] of (profile.index===0?[m-2.8,m+1.65]:[m]).entries()){
          const key='station.'+i+'.'+j;
          prop(key,'lab_table',x,z);
          obstacle(key,x,z,1.50,.95,.70);
          c.cyl('glass',[x+.37,1.07,z],.076,.086,.23,10);
          c.cyl('brass',[x-.27,.99,z+.18],.039,.047,.085,8);
          chair('stool.'+key,x,z+.63);
        }
      }
      if(profile.index===0) c.anchor(id+'.experiment','puzzle',[m-.85,0,n+1.7],{roomId:id});
      break;
    case 'medical':
      for(const [i,x] of [m,m+2.05].entries()){
        prop('bed.'+i,'medical_bed',x,n+1.85);
        obstacle('bed.'+i,x,n+1.85,.93,.95,1.96);
      }
      c.beam('iron',[m+1,2.18,n+.45],[m+1,2.18,n+3.15],.043);
      c.box('trim',[m+1,1.41,n+1.8],[.032,1.48,2.66]);
      obstacle('screen',m+1,n+1.8,.06,2.14,2.66);
      desk('intake',r-1.49,f-1.72);
      prop('first-aid','first_aid_kit',r-1.44,f-1.72,.74);
      shelf('medicine',r-.42,n+1.18,'lab_cabinet');
      break;
    case 'storage':
    case 'technical':{
      for(let i=0;i<Math.floor((d-2)/1.7);i++){
        if(profile.style==='technical'&&i<4)continue;
        shelf('rack.'+i,r-.48,n+1.23+i*1.7,'storage_shelf');
      }
      for(let i=0;i<3;i++){
        prop('crate.'+i,'cardboard_box',m+.5,n+1.01+i*.60);
        obstacle('crate.'+i,m+.5,n+1.01+i*.60,.43,.30,.34);
      }
      if(profile.style==='storage'&&profile.index===0){
        chair('rescue-chair',m,n+3.8,0);
        prop('toolbox','v2_tools',m+.50,n+1.01,.31);
        c.anchor('Dang_RescueSpawn','spawn',[l+1.42,0,n+1.45],{roomId:id});
        c.anchor('Dang_RescueInteraction','interaction',[m-.8,0,n+3.8],{roomId:id});
        c.anchor('Dang_RescueDoor','lock',[l+1.42,1.0,f+.12],{roomId:id});
        c.anchor('Rescue_KeySpawnCandidates','candidate',[l+1.42,0,n+2.15],{roomId:id,candidates:[[l+1.42,0,n+2.15],[m-.8,0,n+3.8]]});
      }
      if(profile.style==='technical'){
        const gx=m+1.35,gz=n+3.17;
        prop('generator','v2_generator',gx,gz,0,0,[1.5,1.5,1.5]);
        obstacle('generator',gx,gz,2.71,1.96,1.24);
        for(const [i,dz] of [-.12,0,.12].entries()){
          c.beam('basalt',[gx+1.35,.26,gz+dz],[r-.24,.26,gz+dz],.056);
          c.beam('basalt',[r-.24,.26,gz+dz],[r-.24,2.2,gz+dz],.056);
        }
        for(const [i,x] of [m-4,r-3.8].entries()){
          const z=f-2.9;
          c.solid(id+'.workbench.'+i,'obstacle','cement',[x,.46,z],[2.05,.92,.76]);
          c.box('wood-dark',[x,.95,z],[2.20,.08,.86]);
          prop('workbench.tools.'+i,'v2_tools',x,z,.99,0,[.65,.65,.65]);
          c.box('iron',[x,.45,z-.4],[1.75,.62,.045]);
        }
        c.light([gx+1.2,3.8,gz+1.2],[gx,1.1,gz],0xffe3ad,0,68,10,.82);
        c.anchor(id+'.generator.control','interaction',[gx+1.1,0,gz+1.45],{roomId:id});
        prop('panel','electrical_panel',r-.235,n+2.95,1.42,-PI/2);
        c.anchor(id+'.switch','puzzle',[r-1.11,0,n+2.95],{roomId:id});
        c.nav(id+'.service-start',[l+1.42,0,n+6.8]);
        c.nav(id+'.service-turn',[r-1.42,0,n+6.8]);
        c.nav(id+'.breaker',[r-1.42,0,n+2.95]);
        c.link(id+'.aisle',id+'.service-start');
        c.link(id+'.service-start',id+'.service-turn');
        c.link(id+'.service-turn',id+'.breaker');
        c.anchor('Campus_MainBreaker','breaker',[r-1.42,0,n+2.95],{roomId:id});
        c.box('iron',[r-.17,1.43,n+2.95],[.12,.64,.46]);
        c.box('generator-case',[r-.246,1.43,n+2.95],[.052,.15,.13]);
      }
      break;
    }
    default:{
      const z1=n+Math.min(2.15,d*.39), x1=r-1.58;
      desk('desk',x1,z1);
      chair('chair',x1,z1+.70);
      prop('documents','stack_of_books',x1+.22,z1,.75);
      if(profile.style==='guard'){
        prop('monitor','computer_monitor',x1-.26,z1,.75);
      } else {
        prop('printer','printer',x1-.40,z1,.74);
        for(let i=0;i<Math.floor((d-3)/2.45);i++){
          const z=n+3.65+i*2.39;
          shelf('cabinet.'+i,r-.43,z,'file_cabinet');
          if(i%2===0 && w>7) {
            desk('side-desk.'+i,m+.37,z);
            chair('side-chair.'+i,m+.37,z+.67);
          }
        }
      }
    }
  }
}

export function footprints(layout){
  return new Map(layout.zones.map(z=>[z.id,z.footprint]));
}

export function entryPoints(zone,spec){
  const [x,n,r,s]=zone;
  const left=x+.20,right=r-.20;
  const boundaries=spec.rooms.length===1?[left,right]:[left,left+(right-left)*(spec.split??.5),right];
  return {boundaries,doors:boundaries.slice(0,-1).map(l=>l+1.42),front:s-.86,rear:n+.20};
}

export function auxiliaryBuilding(parts,layout,spec,zone){
  const mat=spec.style==='gym'?'cement':'stucco', id=spec.id;
  const [x,n,r,s]=zone,w=r-x,d=s-n,cx=(r+x)/2;
  const c=parts.chunk(id), roof=parts.chunk(id+'.roof');
  const {boundaries,doors,front:f,rear}=entryPoints(zone,spec);
  const h=spec.height, left=boundaries[0], right=boundaries.at(-1);
  c.object(id,'building',[cx,0,(n+s)/2],{profile:spec.style});
  c.solid(id+'.floor','floor','terrazzo',[cx,-.081,(n+s)/2],[w,.176,d]);
  c.box('lower-stucco',[cx,.055,s-.075],[w,.11,.14]);
  c.box('trim',[cx,h-.045,(rear+f)/2],[w,.19,f-rear+.33]);
  const gym=spec.style==='gym';
  roof.hip('roof',cx,(n+s)/2-.25,w+.43,d+.34,h+.075,h+(gym?2.08:1.55),Math.max(1,w-d*.57));
  roof.box('roof-edge',[cx,h+.081,(n+s)/2-.25],[w+.48,.14,d+.43]);
  for(const [i,bx] of boundaries.entries()){
    const end=i===0||i===boundaries.length-1;
    c.solid(id+'.divider.'+i,'wall',end?mat:'painted-wall',[bx,h/2,(rear+f)/2],[.24,h,f-rear]);
    c.box('lower-stucco',[bx,.47,(rear+f)/2],[.262,.94,f-rear]);
    c.box('trim',[bx,h-.165,f+.23],[.31,.16,.38]);
    c.box('stucco',[bx,h*.5,f+.105],[.32,h,.41]);
  }
  for(const [i,label] of spec.rooms.entries()){
    const a=boundaries[i],b=boundaries[i+1],width=b-a;
    const name=id+'.room.'+(i+1),did='door.'+name,px=doors[i],dl=px-.65,dr=px+.65;
    const sill=gym?1.92:1.02,wh=gym?2.38:1.46, height=2.22;
    const wl=dr+.45,wr=b-.62;
    strip(c,name+'.south.a',mat,a,dl,0,h,f);
    strip(c,name+'.south.b',mat,dr,wl,0,h,f);
    strip(c,name+'.south.c',mat,wr,b,0,h,f);
    strip(c,name+'.south.d',mat,dl,dr,height,h-height,f);
    strip(c,name+'.south.sill',mat,wl,wr,0,sill,f);
    strip(c,name+'.south.lintel',mat,wl,wr,sill+wh,h-sill-wh,f);
    for(let j=0;j<Math.ceil((wr-wl)/2.7);j++){
      const step=(wr-wl)/Math.ceil((wr-wl)/2.7), start=wl+j*step;
      window(c,name+'.front-window.'+j,start+.03,start+step-.03,f,sill,wh);
    }
    const rearExit=i===0&&['hall','canteen'].includes(spec.style);
    if(rearExit){
      const exit=did+'.rear',outside=name+'.rear.outside',inside=name+'.rear.inside';
      strip(c,name+'.rear.end',mat,a,dl,0,h,rear);
      strip(c,name+'.rear.head',mat,dl,dr,height,h-height,rear);
      for(const frame of [dl,dr]) c.box('wood-dark',[frame,height/2,rear],[.09,height,.35]);
      c.box('wood-dark',[px,height+.04,rear],[1.40,.09,.31]);
      c.box('basalt',[px,.012,rear],[1.20,.026,.35]);
      c.door({id:exit,roomId:name,level:1,position:[px,0,rear],pivot:[dl+.035,0,rear+.039],leafWidth:1.23,clearWidth:1.30,
        clearHeight:height,leafHeight:height-.035,thickness:.062,initialYaw:-1.56,closedYaw:0,openYaw:-1.56,navFrom:outside,navTo:inside});
      c.nav(outside,[px,0,n-.78],'portal');
      c.nav(inside,[px,0,rear+.98],'room');
      c.link(outside,inside,'door',{doorId:exit,minWidth:1.20});
      c.link(inside,name+'.aisle');
      c.portal({id:'portal.'+exit,node:outside,doorId:exit,width:1.30,height,kind:'exit'});
    }
    const windows=rearExit?[[dr+.43,b-.71]]:spec.style==='teaching'?[[a+.63,a+2.22],[b-2.04,b-.61]]:[[a+.71,b-.71]];
    let cursor=rearExit?dr:a;
    for(const [j,[l,rw]] of windows.entries()){
      strip(c,name+'.north.wall.'+j,mat,cursor,l,0,h,rear);
      strip(c,name+'.north.sill.'+j,mat,l,rw,0,sill,rear);
      strip(c,name+'.north.head.'+j,mat,l,rw,sill+wh,h-sill-wh,rear);
      const count=Math.ceil((rw-l)/2.87), step=(rw-l)/count;
      for(let k=0;k<count;k++) window(c,name+'.north-window.'+j+'.'+k,l+k*step+.04,l+(k+1)*step-.04,rear,sill,wh);
      cursor=rw;
    }
    strip(c,name+'.north.end',mat,cursor,b,0,h,rear);
    for(const [l,rw] of (rearExit?[[a,dl],[dr,b]]:[[a,b]])) c.box('lower-stucco',[(l+rw)/2,.249,rear],[rw-l,.498,.253]);
    // Keep the plinth physically clear at the real doorway.
    for(const [l,rw] of [[a,dl],[dr,b]]) c.box('lower-stucco',[(l+rw)/2,.41,f+.029],[rw-l,.82,.24]);
    for(const frame of [dl,dr]) c.box('wood-dark',[frame,height/2,f],[.09,height,.35]);
    c.box('wood-dark',[px,height+.04,f],[1.40,.09,.31]);
    c.box('basalt',[px,.012,f],[1.20,.026,.35]);
    c.box('wood-dark',[px,2.53,f+.132],[1.66,.315,.057]);
    c.plane('campus-sign-'+id.split('.').at(-1).toLowerCase()+'-'+(i+1),[px,2.53,f+.165],[1.58,.262],0);
    const outside=name+'.outside', inside=name+'.inside', aisle=name+'.aisle';
    c.room({id:name,label,buildingId:id,level:1,floorY:0,bounds:[[a+.13,0,rear+.13],[b-.13,h-.13,f-.13]],status:'furnished',doors:rearExit?[did,did+'.rear']:[did]});
    c.door({id:did,metal:['storage','technical'].includes(spec.style),roomId:name,level:1,position:[px,0,f],pivot:[dl+.035,0,f-.039],leafWidth:1.23,clearWidth:1.30,
      clearHeight:height,leafHeight:height-.035,thickness:.062,initialYaw:1.56,closedYaw:0,openYaw:1.56,navFrom:outside,navTo:inside});
    c.nav(outside,[px,0,s+.72],'portal');
    c.nav(inside,[px,0,f-.86],'room');
    c.nav(aisle,[px,0,rear+1.33],'room');
    c.link(outside,inside,'door',{doorId:did,minWidth:1.20});
    c.link(inside,aisle);
    c.portal({id:'portal.'+did,node:inside,doorId:did,width:1.30,height,kind:'door'});
    c.anchor(name+'.inspect','interaction',[px,0,rear+1.33],{roomId:name});
    furnishing(parts.chunk(name+'.interior'),name,{...spec,index:i},a,b,rear,f);
  }
  c.box('trim',[cx,h*.76,s-.32],[w+.05,.20,1.12]);
  roof.hip('roof',cx,s-.32,w+.29,1.45,h*.76+.10,h*.76+.45,w*.87);
  if(w>10){
    const signW=Math.min(5.3,w*.45);
    const signY=gym?h*.67:h*.70;
    c.box('lacquer',[cx,signY,f+.17],[signW+.13,.48,.120]);
    c.plane('campus-title-'+id.split('.').at(-1).toLowerCase(),[cx,signY,f+.236],[signW,.414],0);
  }
}

export function indoorCourt(c,id,[x,z],w,d){
  const y=.026,sw=w*.5,sd=d*.5;
  c.box('sport-green',[x,y-.008,z],[w,.019,d]);
  for(const s of [-1,1]){
    c.box('sport-line',[x+s*(sw-.29),y+.008,z],[.047,.007,d-.54]);
    c.box('sport-line',[x,y+.008,z+s*(sd-.29)],[w-.54,.007,.047]);
  }
  c.box('sport-line',[x,y+.008,z],[w-.54,.007,.048]);
  for(let i=0;i<28;i++){
    const theta=i*Math.PI*2/28,next=(i+1)*Math.PI*2/28, rr=1.52;
    c.beam('sport-line',[x+rr*Math.cos(theta),y+.008,z+rr*Math.sin(theta)],
      [x+rr*Math.cos(next),y+.008,z+rr*Math.sin(next)],.042,'square');
  }
  for(const s of [-1,1]) {
    const hoopZ=z+s*(sd-1.17),yaw=s===1?PI:0;
    c.prop(id+'.hoop.'+s,'basketball_hoop',[x,0,hoopZ],yaw,[.92,.92,.92]);
    c.proxy(id+'.hoop-post.'+s,'obstacle',[x,1.17,hoopZ+s*.55],[.27,2.34,.29]);
    for(const xOffset of [-2.04,2.04])
      c.box('sport-line',[x+xOffset,y+.008,z+s*(sd-2.2)],[.046,.007,3.84]);
    c.box('sport-line',[x,y+.008,z+s*(sd-4.12)],[4.08,.007,.047]);
  }
}
