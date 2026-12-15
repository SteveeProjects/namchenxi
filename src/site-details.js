import { bench, planter } from './site.js';

export function gardenShelter(c,roof){
  const x=-58.25,z=35.65,id='garden.sw.shelter';
  c.object(id,'garden-shelter',[x,0,z]);
  c.box('path',[x,-.036,z],[5.16,.094,4.79]);
  c.box('path',[-55.41,-.017,z],[2.33,.07,1.52]);
  for(const dx of [-2.06,2.06]){
    for(const dz of [-1.84,1.84]){
      const xx=x+dx,zz=z+dz,key=id+'.post.'+dx+'.'+dz;
      c.solid(key,'obstacle','stucco',[xx,1.48,zz],[.30,2.96,.30]);
      c.box('basalt',[xx,.21,zz],[.45,.42,.45]);
      c.box('trim',[xx,2.83,zz],[.40,.18,.40]);
    }
    c.beam('wood-dark',[x+dx,2.97,z-2.12],[x+dx,2.97,z+2.12],.16,'square');
  }
  for(const dz of [-1.84,1.84]){
    c.beam('wood-dark',[x-2.18,2.97,z+dz],[x+2.18,2.97,z+dz],.16,'square');
    c.beam('wood-dark',[x-2.05,2.73,z+dz],[x-1.60,2.98,z+dz],.13,'square');
    c.beam('wood-dark',[x+2.05,2.73,z+dz],[x+1.60,2.98,z+dz],.13,'square');
  }
  roof.box('wood-dark',[x,3.026,z],[5.25,.075,4.64]);
  roof.hip('roof',x,z,5.38,4.78,3.06,4.07,2.05);
  bench(c,id+'.bench',x-1.68,z,Math.PI/2);
  c.cyl('iron',[x,2.82,z],.038,.038,.29,8);
  c.cyl('iron',[x,2.64,z],.10,.23,.09,12);
  c.cyl('lamp',[x,2.565,z],.097,.09,.095,12);
  c.light([x,2.54,z],[x,0,z],0xffd195,0,35,7,1.11);
  c.box('wood-dark',[x,2.72,z+1.946],[2.50,.39,.083]);
  c.plane('refresh-garden',[x,2.72,z+1.994],[2.43,.34],0);
  c.nav(id+'.junction',[-54.8,0,z]);
  c.nav(id+'.seat',[x+.38,0,z]);
  c.link('garden.node.1',id+'.junction');
  c.link(id+'.junction','garden.node.2');
  c.link(id+'.junction',id+'.seat');
  c.anchor(id+'.rest','interaction',[x+.38,0,z],{targetId:id+'.bench'});
  for(const [i,zz] of [z-2.95,z+2.96].entries()){
    const px=x+.55;
    const bed=id+'.bed.'+i;
    planter(c,bed,px,zz,2.84,.85,.35);
    c.plants([px,.36,zz],[2.63,.67],26,912+i*63);
    for(const d of [-.94,0,.94]) c.tree(bed+'.shrub.'+d,[px+d,.37,zz],.68,269+Math.round(d*20)+i*76,'shrub');
  }
}

export function sportsCanopy(c,roof){
  const x=63.23,z=-49.68,id='court.sports.canopy';
  c.object(id,'spectator-canopy',[x,0,z]);
  for(const dx of [-1.48,1.48]){
    for(const dz of [-5.20,.18,5.25]){
      const xx=x+dx,zz=z+dz;
      c.solid(id+'.post.'+dx+'.'+dz,'obstacle','iron',[xx,1.67,zz],[.105,3.34,.105]);
      c.box('basalt',[xx,.12,zz],[.29,.24,.29]);
    }
    roof.beam('iron',[x+dx,3.29,z-5.32],[x+dx,3.29,z+5.32],.11,'square');
  }
  for(const dz of [-5.20,.18,5.25]){
    roof.beam('iron',[x-1.59,3.31,z+dz],[x+1.59,3.31,z+dz],.105,'square');
  }
  roof.box('wood-dark',[x,3.334,z],[3.29,.057,11.16]);
  roof.hip('roof',x,z,3.43,11.28,3.36,4.06,1.17);
  c.box('path',[x,-.018,z],[3.66,.061,11.2]);
  c.box('wood-dark',[x-1.69,3.07,z],[.05,.31,3.18]);
  c.plane('refresh-sports',[x-1.722,3.07,z],[3.12,.27],-Math.PI/2);
}

export function wayfinding(c){
  const locations=[
    {id:'west',x:-32.3,z:-12.2,yaw:0,material:'refresh-west'},
    {id:'east',x:31.62,z:7.73,yaw:0,material:'refresh-east'},
    {id:'sports',x:40.02,z:-28.23,yaw:0,material:'refresh-court'},
    {id:'garden',x:-64.32,z:43.11,yaw:Math.PI/2,material:'refresh-garden-route'},
  ];
  for(const {id,x,z,yaw,material} of locations){
    const key='campus.wayfinding.'+id;
    const dx=Math.cos(yaw),dz=-Math.sin(yaw);
    c.object(key,'wayfinding',[x,0,z],{rotationY:yaw});
    for(const side of [-1,1]){
      const xx=x+dx*side*.62,zz=z+dz*side*.62;
      c.solid(key+'.post.'+side,'obstacle','iron',[xx,.97,zz],[.078,1.94,.078]);
      c.box('basalt',[xx,.08,zz],[.20,.16,.20]);
    }
    if(yaw===0) c.box('wood-dark',[x,1.64,z],[1.56,.62,.078]);
    else c.box('wood-dark',[x,1.64,z],[.078,.62,1.56]);
    c.plane(material,[x+Math.sin(yaw)*.047,1.64,z+Math.cos(yaw)*.047],[1.49,.553],yaw);
  }
}
