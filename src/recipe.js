import { campus } from './site.js';
import { expansion, expansionChunks } from './campus-expansion.js';
import { building } from './building-a.js';

const round = x => Number(x.toFixed(5));
const vec = a => a.map(round);

export function chunksFor(layout) {
  const chunks = [
    {id:'site.ground', bounds:[[-125,-.88,-125],[125,.01,125]]},
    {id:'site.court', bounds:[[-34,0,-23],[34,11,87]], dependencies:['site.ground']},
    {id:'site.gate', bounds:[[-125,-.1,90],[125,10,138.38]], dependencies:['site.ground']},
    {id:'site.gate.roof',bounds:[[-5.4,4.51,116.48],[5.4,5.5,119.12]],roof:true,dependencies:['site.gate']},
    {id:'A.portico.roof',bounds:[[-4.81,3.55,-23.54],[4.81,4.3,-20.58]],roof:true,dependencies:['A.L1']},
    {id:'site.edge', bounds:[[-259,-.6,-247],[259,29,247]], dependencies:['site.ground']},
    {id:'A.roof', bounds:[[-34,10.65,-37.2],[34,14.7,-21.3]], roof:true},
    {id:'A.11A2', level:2, bounds:[[.2,3.76,-36.2],[9.2,7.17,-26.05]], dependencies:['A.L2']},
  ];
  for (const [i,y] of layout.buildingA.levelYs.entries()) {
    const level=i+1;
    chunks.push({id:`A.L${level}`, level, bounds:[[-33.4,y-.2,-38.5],[36.2,y+3.61,level===1?-20.6:-21.3]]});
    const b=layout.buildingA;
    b.roomLabels[i].forEach((label,j)=>{
      if(label!=='11A2') chunks.push({id:`A${level}.bay${j+1}.interior`,level,bounds:[[b.roomBoundaries[j],y,b.rearZ],[b.roomBoundaries[j+1],y+3.45,b.roomFrontZ]],dependencies:[`A.L${level}`]});
    });
    if (i<2) chunks.push({id:`A.CT2.${level}`, level, bounds:[[27.03,y-.23,-34.15],[32.76,y+4.6,-26.05]], dependencies:[`A.L${level}`,`A.L${level+1}`]});
    if (i<2) chunks.push({id:`A.CT1.${level}`, level, bounds:[[-32.76,y-.23,-34.15],[-27.03,y+4.6,-26.05]], dependencies:[`A.L${level}`,`A.L${level+1}`]});
  }
  return [...chunks,...expansionChunks(layout)];
}

export function compileMap(layout) {
  const chunks = chunksFor(layout);
  const commands = new Map(chunks.map(c=>[c.id,[]]));
  const colliders=[], rooms=[], doors=[], anchors=[], items=[], nodes=[], links=[], stairConnections=[], portals=[];
  const ids=new Set();
  const claim = id => {
    if (ids.has(id)) throw new Error(`Duplicate map ID ${id}`);
    ids.add(id);
  };
  const parts = {
    chunk(id) {
      const cmd = (type,...args) => commands.get(id).push({type,args});
      const box = (mat,p,size,shape) => cmd('box',mat,p,size,shape);
      const proxy = (objectId,kind,center,size,extra={}) => {
        claim(objectId);
        colliders.push({id:objectId,chunk:id,kind,shape:'box',center:vec(center),size:vec(size),...extra});
      };
      const anchor = (aid,type,p,extra={}) => {
        claim(aid);
        anchors.push({id:aid,type,chunk:id,position:vec(p),...extra});
      };
      return {
        box,
        solid(objectId,kind,mat,p,size,extra) {
          box(mat,p,size);
          proxy(objectId,kind,p,size,extra);
        },
        cyl:(...a)=>cmd('cyl',...a),
        beam:(...a)=>cmd('beam',...a),
        plane:(...a)=>cmd('plane',...a),
        hip:(...a)=>cmd('hip',...a),
        gable:(...a)=>cmd('gable',...a),
        stairMesh:(...a)=>cmd('stairMesh',...a),
        tree(objectId,p,height,seed,style='shade') {
          claim(objectId);
          cmd('tree',p,height,seed,style);
          items.push({id:objectId,chunk:id,kind:'tree',position:p,height,style});
          if (style!=='shrub'&&style!=='backdrop') proxy(objectId+'.trunk','obstacle',[p[0],p[1]+height*.23,p[2]],[height*.065,height*.46,height*.065]);
        },
        plants:(...a)=>cmd('plants',...a),
        leafLitter:(...a)=>cmd('leafLitter',...a),
        contact:(...a)=>cmd('contact',...a),
        flag(objectId,p,w,h) {
          claim(objectId);
          cmd('flag',objectId,p,w,h);
          items.push({id:objectId,chunk:id,kind:'flag',position:p,width:w,height:h});
        },
        prop(objectId,asset,p,rotation=0,scale=[1,1,1],extra={}) {
          claim(objectId);
          cmd('prop',objectId,asset,p,rotation,scale);
          items.push({id:objectId,chunk:id,kind:'asset',asset,position:vec(p),rotationY:round(rotation),scale,...extra});
        },
        object(objectId,kind,p,extra={}) {
          claim(objectId);
          items.push({id:objectId,chunk:id,kind,position:vec(p),...extra});
        },
        proxy,
        ramp(objectId,from,to,width) {
          claim(objectId);
          colliders.push({id:objectId,chunk:id,kind:'stairs',shape:'ramp',from:vec(from),to:vec(to),width});
        },
        room(data) {
          claim(data.id);
          rooms.push({chunk:id,...data});
        },
        door(data) {
          claim(data.id);
          doors.push({chunk:id,...data});
          cmd('door',data);
          anchor(data.id+'.anchor','door',[data.position[0],data.position[1],data.position[2]],{doorId:data.id,roomId:data.roomId});
        },
        anchor,
        light:(...a)=>cmd('light',...a),
        nav(nid,p,kind='walk') {
          claim(nid);
          nodes.push({id:nid,chunk:id,position:vec(p),kind});
        },
        link(from,to,kind='walk',extra={}) { links.push({from,to,kind,bidirectional:true,...extra}); },
        stair(data) { stairConnections.push({chunk:id,...data}); },
        portal(data) { portals.push({chunk:id,...data}); },
      };
    }
  };
  campus(parts,layout);
  expansion(parts,layout);
  building(parts,layout);
  // Build vegetation in small visual regions. Static colliders stay in their original
  // chunk so an unloaded tree mesh never removes its trunk collision.
  const landscape='site.circulation',detailTypes=new Set(['tree','plants','leafLitter']);
  const regions=new Map(),trees=items.filter(item=>item.chunk===landscape&&item.kind==='tree');
  let treeIndex=0;
  commands.set(landscape,commands.get(landscape).filter(command=>{
    if(!detailTypes.has(command.type))return true;
    const [x,y,z]=command.args[0],column=Math.floor((x+125)/20),row=Math.floor((z+125)/20);
    const id=`detail.campus.${column}.${row}`;
    let region=regions.get(id);
    if(!region){
      region={id,detail:true,bounds:[[x,y,z],[x,y,z]]};
      regions.set(id,region);
      chunks.push(region);
      commands.set(id,[]);
    }
    const margin=command.type==='tree'?command.args[1]:3;
    const [min,max]=region.bounds;
    min[0]=Math.min(min[0],x-margin);min[2]=Math.min(min[2],z-margin);
    max[0]=Math.max(max[0],x+margin);max[1]=Math.max(max[1],y+margin);max[2]=Math.max(max[2],z+margin);
    if(command.type==='tree')trees[treeIndex++].chunk=id;
    commands.get(id).push(command);
    return false;
  }));
  const offsets={'garden.sw':[-20,-67],'garden.sw.shelter.roof':[-20,-67],'site.gate':[0,60],'site.gate.roof':[0,60],'gate.side':[55,0],'gate.side.roof':[55,0]};
  for(const chunk of chunks)if(offsets[chunk.id])chunk.offset=offsets[chunk.id];
  for(const obj of [...colliders,...nodes,...items,...anchors,...doors]){
    const shift=offsets[obj.chunk];
    if(!shift)continue;
    for(const key of ['position','center','from','to','target','pivot']){
      if(Array.isArray(obj[key]))obj[key]=[obj[key][0]+shift[0],obj[key][1],obj[key][2]+shift[1]];
    }
  }
  return {commands, metadata:{chunks,colliders,rooms,doors,anchors,objects:items,navigation:{nodes,links,stairConnections,portals}}};
}
