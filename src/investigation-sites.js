import * as T from '../preview/vendor/three.module.js';
import {puzzles,evidence,cashFinds,areaName} from './investigation-catalog.js';
import {seedNumber,shuffled} from './investigation-state.js';

const offsets=[[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6],[1.4,1.3],[-1.4,-1.3],[1.4,-1.3],[-1.4,1.3]];
const sites=[
  ...puzzles.filter(puzzle=>!puzzle.event).map(puzzle=>({id:puzzle.id,label:puzzle.title,area:puzzle.area,kind:'puzzle'})),
  ...evidence.filter(entry=>!/^P\d/.test(entry.source)).map(entry=>({id:entry.id,label:entry.title,area:entry.source,kind:'evidence'})),
  ...cashFinds.map(find=>({id:find.id,label:find.title,area:find.area,kind:'cash',value:find.value})),
];
const headingFor={puzzle:'Kiểm tra',evidence:'Đọc',cash:'Nhặt'};
const plateShape=new T.BoxGeometry(.33,.075,.25);
const edgeShape=new T.BoxGeometry(.27,.015,.196);
const colors={puzzle:0xc39254,evidence:0x9cbead,cash:0xd6b46a};
const colorsByKind=new Map();
const horizontal=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const closeOnFloor=(a,b,gap)=>Math.abs(a.y-b.y)<.65&&horizontal(a,b)<gap**2;

export function attachInvestigationSites({map,routes,stations,placements,root}){
  const areaNodes=new Map(),registry=new Map();
  const baseline=[...stations.values()].flatMap(station=>{
    const p=placements.get(station.id);return p?[station.position,{...p,y:station.position.y}]:[station.position];
  });
  for(const spec of sites){
    if(!areaNodes.has(spec.area)){
      const candidates=[...routes.nodes].filter(([id])=>id===spec.area||id.startsWith(spec.area+'.'));
      if(!candidates.length)throw Error('Thiếu node cho '+spec.id+' · '+spec.area);
      areaNodes.set(spec.area,candidates);
    }
    const model=new T.Group();
    model.name='evidence-station.'+spec.id;model.visible=false;
    if(!colorsByKind.has(spec.kind)){
      const color=colors[spec.kind];
      colorsByKind.set(spec.kind,[
        new T.MeshStandardMaterial({color:0x242a30,roughness:.73}),
        new T.MeshStandardMaterial({color,roughness:.49,emissive:color,emissiveIntensity:.10}),
      ]);
    }
    const materials=colorsByKind.get(spec.kind);
    const stem=new T.Mesh(plateShape,materials[0]),face=new T.Mesh(edgeShape,materials[1]);
    stem.position.y=.038;face.position.y=.081;
    model.add(stem,face);root.add(model);map.decoratePowerMaterials(model);
    registry.set(spec.id,{...spec,label:headingFor[spec.kind]+' · '+spec.label,model,position:{x:0,y:0,z:0}});
  }
  function reset(seed){
    const occupied=[...baseline];
    const doors=map.getDoors().map(({position:[x,y,z]})=>({x,y,z}));
    for(const site of registry.values()){
      const available=areaNodes.get(site.area);
      const nodes=shuffled(site.id==='P29'?available.filter(([id])=>id==='gate.threshold'):available,seedNumber(seed,site.id));
      const local=site.id==='P29'?[[0,-3.3],[-1.6,-3.1],[1.6,-3.1]]:offsets;
      const grid=shuffled(local,seedNumber(seed,site.id+'local'));
      let match;
      for(const spacing of [3.2,2.55,1.80,1.24]){
        for(const [node,base] of nodes){
          for(const [dx,dz] of grid){
            const p={...base};
            if(!routes.surface.step(p,base.x+dx,base.z+dz)||Math.abs(p.y-base.y)>.20||!routes.bodyClear(base,p))continue;
            if(doors.some(door=>closeOnFloor(p,door,1.12))||occupied.some(other=>closeOnFloor(p,other,spacing)))continue;
            match={node,p};break;
          }
          if(match)break;
        }
        if(match)break;
      }
      if(!match)throw Error('Không đặt được '+site.id+' trong '+areaName(site.area));
      site.position=match.p;site.node=match.node;
      site.model.position.set(match.p.x,match.p.y,match.p.z);
      occupied.push(match.p);stations.set(site.id,site);
    }
  }
  function update(p,data){
    for(const site of registry.values())site.model.visible=Math.abs(p.y-site.position.y)<2.7&&horizontal(p,site.position)<17**2
      &&!(site.kind==='cash'&&data.found[site.id]);
  }
  return {registry,reset,update};
}
