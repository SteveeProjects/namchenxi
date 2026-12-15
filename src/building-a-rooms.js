const PI=Math.PI;

// The first 1.9 m of the bay is an aisle from the door to the teaching area.
export function furnishRoom(parts,b,level,bay,label){
  const id=`A${level}.bay${bay+1}`, y=b.levelYs[level-1];
  const left=b.roomBoundaries[bay], right=b.roomBoundaries[bay+1], rear=b.rearZ;
  const c=parts.chunk(id+'.interior');
  const prop=(key,asset,x,z,rot=0,raise=0)=>c.prop(id+'.'+key,asset,[x,y+raise,z],rot,[1,1,1],{roomId:id});
  const blocker=(key,x,z,w,h,d)=>c.proxy(id+'.'+key+'.collider','obstacle',[x,y+h/2,z],[w,h,d]);
  const middle=(left+right)*.5;
  const frontAisle=[left+1.27,y,rear+2.45];
  c.nav('room.'+id+'.aisle',frontAisle,'room');
  c.link('room.'+id+'.threshold','room.'+id+'.aisle');
  c.anchor(id+'.inspect','interaction',frontAisle,{roomId:id});
  const desk=(key,x,z,rot=0)=>{
    prop(key,'teacher_desk',x,z,rot);
    blocker(key,x,z,1.4,.74,.67);
    c.contact([x,y+.004,z],[1.83,1.31]);
  };
  const chair=(key,x,z,rot=PI)=>{
    prop(key,'student_chair',x,z,rot);
    blocker(key,x,z,.43,.83,.45);
  };
  for(const z of [rear+2.7,rear+6.9]){
    prop('fan.'+z,'ceiling_fan',middle,z,0,2.9);
    for(const x of [left+2.7,right-2.25]){
      c.box('trim',[x,y+3.35,z],[1.43,.08,.19]);
      c.box('lamp',[x,y+3.302,z],[1.32,.022,.128]);
    }
  }
  if(label.match(/^1[012]A/) || label==='Tin học'){
    prop('board','blackboard',middle,rear+.22,0,1.05);
    c.plane('class-banner',[middle,y+2.955,rear+.15],[4.32,.37],0);
    prop('clock','wall_clock',right-.95,rear+.185,0,2.45);
    desk('teacher',right-1.53,rear+2.25);
    prop('teacher-chair','teacher_chair',right-1.53,rear+1.48);
    blocker('teacher-chair',right-1.53,rear+1.48,.58,.88,.56);
    prop('teacher.books','stack_of_books',right-1.85,rear+2.25,0,.75);
    prop('locker','metal_locker',right-.39,rear+8.87,-PI/2);
    blocker('locker',right-.39,rear+8.87,.47,1.5,.9);
    const computer=label==='Tin học';
    for(const [row,z] of [rear+3.9,rear+5.38,rear+6.86,rear+8.24].entries()){
      for(const [col,x] of [left+2.63,middle+.37,right-1.58].entries()){
        const key=`r${row+1}.c${col+1}`;
        prop(key+'.desk','double_desk',x,z,PI);
        blocker(key+'.desk',x,z,1.2,.75,.52);
        c.contact([x,y+.004,z],[1.66,1.06]);
        if(computer){
          chair(key+'.chair',x,z+.56);
          prop(key+'.monitor','computer_monitor',x-.13,z-.1,0,.75);
          prop(key+'.keyboard','keyboard',x-.13,z+.13,0,.75);
          prop(key+'.pc','desktop_pc',x+.42,z,0,.75);
        } else {
          chair(key+'.chair.left',x-.31,z+.53);
          chair(key+'.chair.right',x+.31,z+.53);
          if((row+col)%4===0) prop(key+'.book','textbook',x+.23,z+.02,.17,.75);
        }
      }
    }
    if(computer){
      const x=right-.39,z=rear+6.9;
      c.solid(id+'.network-rack','obstacle','iron',[x,y+.70,z],[.53,1.4,.61]);
      c.box('wood-dark',[x-.278,y+.70,z],[.035,1.29,.55]);
      for(let h=.22;h<1.2;h+=.14){
        c.box('iron',[x-.303,y+h,z],[.027,.071,.40]);
        c.box('lamp',[x-.322,y+h,z+.137],[.025,.014,.024]);
      }
      c.anchor(id+'.network','puzzle',[x-.81,y+.76,z],{roomId:id,objectId:id+'.network-rack'});
    }
    return;
  }
  if(label==='Nhà vệ sinh'){
    for(const [i,z] of [rear+1.55,rear+3.25,rear+4.95].entries()){
      prop('wc'+i,'v2_toilet',right-.80,z,-Math.PI/2);
      blocker('wc'+i,right-.80,z,.81,.85,.52);
      c.solid(id+'.stall'+i,'wall','painted-wall',[right-1.16,y+.92,z+.78],[2.06,1.84,.075]);
    }
    for(let i=0;i<2;i++)prop('basin'+i,'v2_basin',middle-1+i*1.35,rear+.64);
    return;
  }
  if(label==='Thiết bị'||label==='Lưu trữ'){
    const asset=label==='Thiết bị'?'storage_shelf':'bookshelf';
    const depth=asset==='storage_shelf'?.46:.30;
    for(const [i,z] of [rear+1.6,rear+3.4,rear+5.2,rear+7,rear+8.75].entries()){
      prop('shelf.'+i,asset,right-.42,z,-PI/2);
      blocker('shelf.'+i,right-.42,z,depth,1.85,1.01);
      if(i<4){
        prop('inner-shelf.'+i,asset,middle-.41,z,PI/2);
        blocker('inner-shelf.'+i,middle-.41,z,depth,1.85,1.01);
      }
    }
    desk('catalog-desk',left+2.55,rear+1.21);
    prop('inventory','stack_of_books',left+2.47,rear+1.21,0,.75);
    return;
  }
  const meeting=label==='Phòng họp';
  for(const [i,z] of [rear+2.7,rear+5.4,rear+7.45].entries()){
    if(meeting){
      c.box('wood',[middle,y+.737,z],[2.03,.086,1.47]);
      c.box('wood-dark',[middle,y+.654,z],[1.81,.092,1.27]);
      for(const dx of [-.83,.83]) for(const dz of [-.56,.56]){
        c.box('iron',[middle+dx,y+.34,z+dz],[.092,.68,.092]);
      }
      blocker('meeting.'+i,middle,z,2.03,.78,1.47);
      for(const side of [-1,1]) chair('meeting.'+i+'.chair.'+side,middle+side*1.31,z,side*PI/2);
    } else {
      desk('workstation.'+i,right-1.97,z);
      chair('workstation.'+i+'.chair',right-1.97,z+.76);
      prop('workstation.'+i+'.books','stack_of_books',right-1.68,z,0,.75);
      if(i===0) prop('printer','printer',right-2.22,z,0,.75);
    }
    prop('files.'+i,'file_cabinet',right-.42,z+.95,-PI/2);
    blocker('files.'+i,right-.42,z+.95,.66,1.32,.46);
  }
  prop('board','blackboard',middle,rear+.22,0,1.05);
}
