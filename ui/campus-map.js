const ns='http://www.w3.org/2000/svg';
const make=(tag,attributes={})=>{
  const node=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attributes))node.setAttribute(k,v);
  return node;
};
const areaClass=id=>id==='site.pond'?'water':id.startsWith('building.')?'building':id==='yard.central'||id==='court.sports'?'yard':'ground';
export function createCampusMap(target,layout,rooms,{mini=false}={}){
  let zoom=1,center=[0,0],floor=1,pointer=null,last=null;
  const svg=make('svg',{role:'img','aria-label':'Bản đồ trường THPT Nguyễn Trãi'});
  const layer=make('g'),interiors=make('g'),marker=make('g'),goal=make('circle',{r:3.8,class:'ncx-map-goal'});
  const player=make('path',{d:'M0 -5 3.6 4 0 2.1 -3.6 4Z',class:'ncx-map-player'});
  const pursuer=mini?make('circle',{r:4,class:'ncx-map-pursuer'}):null;
  const view=()=>{
    const size=(mini?106:260)/zoom;
    svg.setAttribute('viewBox',`${center[0]-size/2} ${center[1]-size/2} ${size} ${size}`);
  };
  svg.classList.add('ncx-campus-map');
  svg.append(make('rect',{x:-125,y:-125,width:250,height:250,class:'ncx-map-ground'}));
  for(const path of layout.paths??[]){
    const points=Array.isArray(path)&&path.every(v=>Array.isArray(v)&&v.length===2)?path:null;
    if(points)svg.append(make('polyline',{points:points.map(p=>p.join(',')).join(' '),class:'ncx-map-path'}));
  }
  for(const {id,label,footprint} of layout.zones){
    if(!Array.isArray(footprint)||footprint.length!==4||id==='campus.perimeter')continue;
    const [x,z,x1,z1]=footprint;
    layer.append(make('rect',{x,y:z,width:x1-x,height:z1-z,rx:1.6,class:'ncx-zone-'+areaClass(id)}));
    if(!mini&&['building','yard','water'].includes(areaClass(id))){
      const text=make('text',{x:(x+x1)/2,y:(z+z1)/2});
      text.textContent=label.replace('Trạm phát điện & khu kỹ thuật','Khu kỹ thuật').replace('Dãy lớp học phía tây','Dãy Tây')
        .replace('Nhà xe giáo viên','Xe giáo viên').replace('Nhà xe học sinh','Xe học sinh').replace('Quản trị hai tầng','Quản trị 2T').replace('Quản trị ba tầng','Quản trị 3T');
      layer.append(text);
    }
  }
  marker.append(player);svg.append(layer,interiors,goal);
  if(pursuer){pursuer.style.display='none';svg.append(pursuer);}
  svg.append(marker);
  target.append(svg);view();
  function setFloor(level){
    floor=level;interiors.replaceChildren();
    if(mini)return;
    for(const r of rooms.filter(r=>r.level===level)){
      const [[x,,z],[x1,,z1]]=r.bounds;
      const rectangle=make('rect',{x,y:z,width:x1-x,height:z1-z,class:'ncx-map-room'});
      const tooltip=make('title');tooltip.textContent=r.label;rectangle.append(tooltip);
      interiors.append(rectangle);
    }
    if(last)update(...last);
  }
  function update(position,yaw,objective,playerFloor,threat){
    last=[{...position},yaw,objective,playerFloor,threat];
    if(mini){center=[position.x,position.z];view();}
    marker.setAttribute('transform',`translate(${position.x} ${position.z}) rotate(${-yaw*180/Math.PI})`);
    marker.style.display=mini||floor===playerFloor?'':'none';
    if(objective){goal.setAttribute('cx',objective.x);goal.setAttribute('cy',objective.z);}
    goal.style.display=objective&&(mini||Math.max(1,Math.round(objective.y/3.6)+1)===floor)?'':'none';
    if(pursuer){
      pursuer.style.display=threat?'':'none';
      if(threat){pursuer.setAttribute('cx',threat.x);pursuer.setAttribute('cy',threat.z);}
    }
  }
  function pan(dx,dz){
    center=[Math.max(-125,Math.min(125,center[0]+dx)),Math.max(-125,Math.min(125,center[1]+dz))];view();
  }
  function scale(delta){zoom=Math.min(4,Math.max(1,zoom+delta));view();}
  function reset(){center=[0,0];zoom=1;view();}
  if(!mini){
    svg.addEventListener('pointerdown',e=>{
      if(pointer)return;
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove',e=>{
      if(e.pointerId!==pointer?.id)return;
      const ratio=260/(Math.max(1,Math.min(svg.clientWidth,svg.clientHeight))*zoom);
      pan((pointer.x-e.clientX)*ratio,(pointer.y-e.clientY)*ratio);
      pointer.x=e.clientX;pointer.y=e.clientY;
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,e=>{if(e.pointerId===pointer?.id)pointer=null;});
    svg.addEventListener('wheel',e=>{e.preventDefault();scale(e.deltaY<0?.25:-.25);},{passive:false});
  }
  return {update,setFloor,scale,pan,reset};
}
export function floorFor(rooms,p){
  const room=rooms.find(({bounds:[[x,y,z],[x1,y1,z1]]})=>p.x>=x&&p.x<=x1&&p.z>=z&&p.z<=z1&&p.y>=y-.18&&p.y<y1-.18);
  return room?.level??Math.max(1,Math.min(3,Math.floor((p.y+.18)/3.6)+1));
}
