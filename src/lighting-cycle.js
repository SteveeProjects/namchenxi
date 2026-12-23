import {Color,Vector3,MathUtils} from '../preview/vendor/three.module.js';
export const beamRange=17,beamHalfAngle=Math.PI/8;

const frames=[
  {hour:8,sky:0x7296ad,horizon:0xc7d8e0,cloud:0xdde0ce,fog:0xc5d4da,ambient:0xe5eff6,ground:0xaea18c,key:0xffedd8,fill:1.69,strength:2.62,night:0,direction:[-.54,.69,.47]},
  {hour:16.5,sky:0x6685a1,horizon:0xe8bd97,cloud:0xf3cfaf,fog:0xdab69f,ambient:0xdcd7e5,ground:0xad9078,key:0xffcc95,fill:1.48,strength:2.12,night:.08,direction:[-.88,.37,.31]},
  {hour:18,sky:0x474975,horizon:0xe7a38c,cloud:0xd09991,fog:0xb58d91,ambient:0xafabd3,ground:0x75646f,key:0xffa970,fill:.92,strength:.84,night:.52,direction:[-.95,.14,.28]},
  {hour:19,sky:0x233453,horizon:0x78879f,cloud:0x6d718d,fog:0x63778e,ambient:0x97addf,ground:0x555f6e,key:0xb1c9ef,fill:.63,strength:.43,night:.92,direction:[-.93,.23,.28]},
  {hour:22,sky:0x182842,horizon:0x536579,cloud:0x52617a,fog:0x475b76,ambient:0x8fa8d3,ground:0x4d5a60,key:0x9fbcf1,fill:.63,strength:.56,night:1,direction:[-.70,.58,.42]},
];
const midnight={...frames.at(-1),hour:0};
frames.unshift(midnight,{...midnight,hour:5.5});
frames.push({...midnight,hour:24});
export const moonDirection=new Vector3(.56,.40,-.72).normalize();
const colors=['sky','horizon','cloud','fog','ambient','ground','key'];
export const hours={day:12,dusk:17.8,night:22};

export function sampleLighting(hour){
  const hi=frames.findIndex(f=>f.hour>hour), index=hi<0?frames.length-1:Math.max(1,hi);
  const a=frames[index-1],b=frames[index],t=MathUtils.smoothstep(hour,a.hour,b.hour);
  const sample={};
  for(const key of colors)sample[key]=new Color(a[key]).lerp(new Color(b[key]),t);
  for(const key of ['fill','strength','night'])sample[key]=MathUtils.lerp(a[key],b[key],t);
  sample.direction=new Vector3(...a.direction).lerp(new Vector3(...b.direction),t).normalize();
  sample.direction.lerp(moonDirection,MathUtils.smoothstep(sample.night,.62,1)).normalize();
  return sample;
}
