// Batched decorative geometry beyond the four school fences.
export function neighborhood(c){
  const fronts=['town-cream','town-sage','town-clay','town-gray'];
  const road=(x,z,w,d)=>c.box('asphalt',[x,-.138,z],[w,.10,d]);
  const sidewalk=(x,z,w,d)=>c.box('cement',[x,-.085,z],[w,.17,d]);
  for(const side of [-1,1]){
    sidewalk(0,side*145,300,5.1);
    sidewalk(side*145,0,5.1,300);
    sidewalk(side*126.8,0,3.5,250);
    sidewalk(0,side*150.8,300,6.8);
    sidewalk(side*150.8,0,6.8,300);
    c.box('lawn',[0,-.17,side*184],[305,.18,50]);
    c.box('lawn',[side*184,-.169,0],[50,.18,305]);
    road(0,side*136,294,14);
    road(side*136,0,14,294);
    for(let i=-17;i<=17;i++){
      c.box('road-paint',[i*8.25,.003,side*136],[3.35,.015,.13]);
      c.box('road-paint',[side*136,.003,i*8.25],[.13,.015,3.35]);
    }
  }
  function house(id,x,z,w,d,floors,face,idx,roof){
    const height=3.1*floors;
    const acrossZ=face[0]!==0, width=acrossZ?d:w,depth=acrossZ?w:d;
    function front(mat,u,y,out,ww,hh,dd){
      c.box(mat,[x+(acrossZ?out*face[0]:u),y,z+(acrossZ?u:out*face[1])],
        acrossZ?[dd,hh,ww]:[ww,hh,dd]);
    }
    const facade=depth/2;
    c.object(id,'decorative-building',[x,0,z],{floors});
    c.box('cement',[x,-.28,z],[w+1.3,.61,d+1.3]);
    const apron=facade+1.55;
    front('cement',0,-.045,apron,width+.24,.13,3.1);
    c.box(fronts[idx%fronts.length],[x,height/2,z],[w,height,d]);
    c.box('trim',[x,height-.10,z],[w+.27,.22,d+.27]);
    for(let f=0;f<floors;f++){
      const y=f*3.1;
      front('trim',0,y+.14,facade+.078,width+.15,.18,.28);
      for(let j=0;j<Math.max(2,Math.round(width/3.35));j++){
        const count=Math.max(2,Math.round(width/3.35));
        const u=width*((j+.5)/count-.5),door=f===0&&j===0;
        front('iron',u,y+(door?1.15:1.72),facade+.063,door?1.31:1.62,door?2.19:1.37,.12);
        front('town-window',u,y+(door?1.16:1.72),facade+.138,door?1.11:1.42,door?1.98:1.19,.037);
        if(door&&idx%3===0){
          front('town-roof',u+.56,y+2.38,facade+.48,2.86,.11,.89);
          front('trim',u+.55,y+2.57,facade+.18,2.75,.24,.09);
        }
        if(!door){
          front('trim',u,y+1.025,facade+.147,1.83,.12,.31);
          front('wood-dark',u,y+1.72,facade+.163,.064,1.21,.061);
        }
        if(f>0&&idx%4===0&&j===0){
          front('cement',u,y+.27,facade+.48,2.4,.16,1.13);
          front('iron',u,y+.99,facade+.95,2.4,.055,.06);
          for(const dx of [-1,-.5,0,.5,1])front('iron',u+dx,y+.62,facade+.95,.043,.73,.05);
        }
      }
    }
    if(roof)c.hip('town-roof',x,z,w+.48,d+.48,height+.05,height+1.9,Math.max(1,w*.62));
    else{
      c.box('cement',[x,height+.05,z],[w+.33,.24,d+.33]);
      for(const s of [-1,1]){
        c.box(fronts[idx%fronts.length],[x+s*(w/2-.085),height+.39,z],[.17,.52,d]);
        c.box(fronts[idx%fronts.length],[x,height+.39,z+s*(d/2-.085)],[w,.52,.17]);
      }
      if(idx%2===0)c.box('cement',[x-w*.24,height+.68,z-d*.21],[2.1,1.3,2.4]);
    }
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*166,z=sz*168;
    sidewalk(x,z,28,23);
    for(const k of [-1,1]){
      c.box('lawn',[x+k*9,.10,z],[7.2,.24,15]);
      for(const j of [-1,1])
        c.tree('district.corner.'+sx+'.'+sz+'.'+k+'.'+j,[x+k*9,.23,z+j*4.8],6.8,956+k*9+j*22+sx*17+sz,'backdrop');
    }
    house('district.corner-building.'+sx+'.'+sz,sx*190,sz*174,17,18,3,[0,-sz],5,true);
    road(sx*173,sz*185,47,6.4);
    sidewalk(sx*173,sz*190,47,3.8);
    // Broad green outer edge blends the city blocks into the terrain.
    c.box('lawn',[sx*218,-.34,sz*221],[76,.38,52]);
  }
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const t=-122+i*22.0, w=13+(i*7%8),d=11+(i*5%7);
      house('district.z.'+side+'.'+i,t,side*(157+d/2),w,d,2+(i*3%5===0?2:i%3===0?1:0),[0,-side],i+(side>0?1:0),i%5===1);
      house('district.x.'+side+'.'+i,side*(157+d/2),t,d,w,1+(i*7%4),[-side,0],i+2,i%5===2);
      if(i%4===1){
        c.tree('district.street-tree.z.'+side+'.'+i,[t+9.8,0,side*146],6.2,514+i*41,'backdrop');
        c.tree('district.street-tree.x.'+side+'.'+i,[side*146,0,t-9.8],6.2,659+i*61,'backdrop');
      }
    }
    for(let i=0;i<5;i++){
      const x=-133+i*68+(side<0?11:0),floors=5+(i%3);
      house('district.back.'+side+'.'+i,x,side*(198+i%2*16),27+i%3*4,16,floors,[0,-side],i+2,false);
    }
    for(let i=0;i<4;i++){
      house('district.side.'+side+'.'+i,side*(204+i%2*15),-109+i*73,18,27,4+(i%3),[-side,0],i+3,false);
    }
  }
}
