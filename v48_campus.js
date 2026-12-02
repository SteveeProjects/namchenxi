/* The reference is measured in metres; the mission grid remains in its original coordinates. */
window.V48Campus = (() => {
  const {plots} = V48Reference;
  const point = name => V46Campus.fromMetres(plots[name].center[0],plots[name].center[2]);
  const size = name => {
    const plot=plots[name].size;
    return V46Campus.fromMetres(plot[0],plot[2],false);
  };
  const fountain = point('fountain');
  const [guardX,guardZ]=point('guard');
  const guard={x:Math.round(guardX)+2,z:Math.round(guardZ)-8};
  // These local adjustments reserve space for the original classrooms, garden and computer rooms.
  const accommodations = [
    ['library','library',11,7], ['lab','lab',11,-27],
    ['gym','sports',-39,1.5], ['admin','admin',9,1]
  ];
  const roomCenters = Object.fromEntries(accommodations.map(([room,plot,dx,dz])=>{
    const [x,z]=point(plot);
    return [room,[Math.round(x)+dx,Math.round(z)+dz]];
  }));
  const entry = id => {
    const [x,z]=roomCenters[id];
    return [x,z+7.2];
  };
  const roomEntrances = {
    library:[entry('library'),[-57,2.9],[-49,2.9],[-49,-10],[-50,-25]],
    lab:[entry('lab'),[-56,19.1],[-50,19.1],[-49,2.9]],
    gym:[entry('gym'),[-36,83.4],[-30,82.35],[-28,79]],
    admin:[entry('admin'),[77,-2.5],[84,-2.5],[91,-2.5],[97,-2.5]]
  };

  function routes() {
    const left=-10, right=10, entranceZ=point('road')[1]+24;
    const turn=fountain[1]+8;
    return [
      {id:'forecourt-west', width:3, points:[[0,entranceZ],[left,entranceZ+4],[left,turn],[-2,turn+3]]},
      {id:'forecourt-east', width:3, points:[[0,entranceZ],[right,entranceZ+4],[right,turn],[-2,turn+3]]},
      {id:'south',width:3.0,points:[[-2,turn+3],[-2,-37],[1,-30],[0,-12.6]]},
      {id:'guard-booth',width:3.6,points:[[guard.x,guard.z+3.6],[guard.x,guard.z+4.8],[-16,guard.z+4.8],[-10,turn]]},
      {id:'main-west',width:4.5,points:[[1,-30],[-25,-30],[-49,-30]]},
      {id:'main-east',width:4.5,points:[[1,-30],[18,-30],[18,-27],[34,-27],[52,-27],[54,-33],[96,-33]]},
      {id:'west-arcade',width:2.5,points:[[-49,-30],[-49,19.1],[-48.5,44],[-46.7,54],[-47,66],[-32,66],[-28,74]]},
      {id:'east-arcade',width:2.4,points:[[100.5,-84],[96,-84],[96,-2.5],[96,49],[96,64],[96,104]]},
      {id:'north-crossing',width:2.8,points:[[-26,65],[-26,60],[-24,53],[-24,45],[-19,45],[17.5,45],[17.5,76]]},
      ...Object.entries(roomEntrances).map(([id,points])=>({id:'room-'+id,width:2.2,points}))
    ];
  }

  function addForecourt(batch, materials) {
    const [x,z]=fountain, [w,d]=size('fountain');
    const stone=materials.get('v48_court_stone','#b4a384',.94,0);
    const inset=materials.get('v48_court_inset','#62787a',.61,.03);
    const turf=materials.get('v48_court_shrub','#4e6944',.92,0);
    const add=(key,mat,bw,h,bd,cx,cy,cz)=>batch.addBox(key,mat,bw,h,bd,cx,cy,cz);
    const courtSize=2.72*w;
    add('court', V34MaterialLibrary.mats.courtyard,courtSize,.12,d+8,x,-.003,z);
    add('fountainStone',stone,w,.16,d,x,.14,z);
    const rim=.38;
    for (const side of [-1,1]) {
      const dx=side*(w-rim)/2, dz=side*(d-rim)/2;
      add('fountainStone',stone,rim,.32,d-.76,x+dx,.35,z);
      add('fountainStone',stone,w,.32,rim,x,.35,z+dz);
      const px=x+side*(w/2+7.25);
      add('fountainStone',stone,2.75,.32,1.35,px,.215,z-4);
      add('gateShrub',turf,2.46,.37,1.09,px,.56,z-4);
      V34Upgrade.regCol(px,.36,z-4,2.75,.62,1.35,'Col_V48_ForecourtPlanter');
      V34Upgrade.addStreetLamp(batch,x+side*(w/2+2.1),z+4.6);
      window.ALL_LIGHT_FIXTURES.push({x:x+side*(w/2+2.1),y:3.7,z:z+4.6,col:0xffd596,inten:.87,dist:10});
    }
    add('fountainInset',inset,w-.77,.04,d-.77,x,.27,z);
    add('fountainStone',stone,2.35,.8,2.7,x,.67,z);
    add('fountainStone',stone,3,.13,3.45,x,1.12,z);
    V34Upgrade.regCol(x,.27,z,w,.54,d,'Col_V48_Fountain');
    V34Upgrade.regCol(x,.62,z,3,1.24,3.45,'Col_V48_FountainColumn');
  }

  return {point,size,guard,roomCenters,roomEntrances,routes,addForecourt};
})();
