import {MathUtils} from '../preview/vendor/three.module.js';

// Use authored room extents and the two enclosed Nhà A stair shafts.
export function shelterAt(x,y,z,rooms,buildingA){
  let coverage=0;
  for(const {bounds:[min,max]} of rooms){
    if(y<min[1]-.09||y>max[1]+.08)continue;
    const edge=Math.min(x-min[0],max[0]-x,z-min[2],max[2]-z);
    if(edge>-.07)coverage=Math.max(coverage,MathUtils.smoothstep(edge,-.07,.48));
    if(coverage===1)return 1;
  }
  if(buildingA&&y>.10&&y<buildingA.eaveY){
    for(const stair of [buildingA.stairWest,buildingA.stairEast]){
      const [west,east]=stair.boundsX;
      const edge=Math.min(x-west,east-x,z-buildingA.rearZ,buildingA.roomFrontZ-z);
      if(edge>0)coverage=Math.max(coverage,MathUtils.smoothstep(edge,0,.52));
    }
  }
  return coverage;
}
