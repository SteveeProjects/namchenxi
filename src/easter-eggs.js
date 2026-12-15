import * as T from '../preview/vendor/three.module.js';

const photoCount=24;
export const albumImage=index=>new URL('../ui/art/albums/'+String(index+1).padStart(2,'0')+'.webp',import.meta.url).href;

export function addAlbums(map,walker){
  const classrooms=new Map(map.getRooms()
    .filter(room=>/\b1[012][AB]\d|Tin học|Phòng máy tính/.test(room.label))
    .map(room=>[room.id,room]));
  const boards=map.getObjects().filter(board=>board.asset==='blackboard'
    &&classrooms.has(board.roomId??board.id.replace(/\.board$/,'')));
  const loader=new T.TextureLoader();
  const geometry=new T.PlaneGeometry(1,1);
  const textures=new Map();
  const prints=new WeakMap();
  const albums=boards.map((board,index)=>{
    const room=classrooms.get(board.roomId??board.id.replace(/\.board$/,''));
    const [x,y,z]=board.position;
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),board.rotationY??0),
      new T.Vector3(...board.scale));
    // Coordinates on the face of the normalized Blackboard.glb. Leave the writing area clear.
    const position=new T.Vector3(1.09,.73,.045).applyMatrix4(matrix);
    return {id:board.id,title:'Bảng lớp '+room.label,room,chunk:board.chunk,position,
      angle:board.rotationY??0,scale:board.scale,start:index%photoCount};
  });
  function texture(index){
    if(!textures.has(index)){
      textures.set(index,loader.loadAsync(albumImage(index)).then(image=>{
        image.colorSpace=T.SRGBColorSpace;
        image.anisotropy=4;
        return image;
      }).catch(error=>{textures.delete(index);throw error;}));
    }
    return textures.get(index);
  }
  const sameRoom=(p,room)=>{
    const [a,b]=room.bounds;
    return Math.abs(p.y-room.floorY)<.65&&p.x>=a[0]&&p.x<=b[0]&&p.z>=a[2]&&p.z<=b[2];
  };
  let nextCheck=-Infinity;
  function update(time){
    if(!walker.active||time<nextCheck&&nextCheck-time<=.2)return;
    nextCheck=time+.20;
    for(const album of albums){
      const root=map.getChunkRoot(album.chunk);
      if(!root?.visible||!sameRoom(walker.position,album.room)||prints.has(root))continue;
      const material=new T.MeshBasicMaterial({color:0xf3efe5,toneMapped:false});
      const print=new T.Mesh(geometry,material);
      print.name='album.print.'+album.id;
      print.rotation.y=album.angle;
      print.position.copy(root.worldToLocal(album.position.clone()));
      print.visible=false;
      root.add(print);
      prints.set(root,print);
      root.addEventListener('removed',()=>material.dispose());
      void texture(album.start).then(image=>{
        if(map.getChunkRoot(album.chunk)!==root)return;
        const ratio=image.image.width/image.image.height;
        const height=Math.min(.83,1.06/ratio);
        print.scale.set(height*ratio*album.scale[0],height*album.scale[1],1);
        material.map=image;
        material.needsUpdate=true;
        print.visible=true;
      }).catch(()=>{
        material.dispose();
        print.removeFromParent();
        prints.delete(root);
      });
    }
  }
  function nearby(){
    const p=walker.position,fx=-Math.sin(walker.yaw),fz=-Math.cos(walker.yaw);
    return albums.find(album=>{
      if(!sameRoom(p,album.room)||!prints.get(map.getChunkRoot(album.chunk))?.visible)return false;
      const q=album.position,dx=q.x-p.x,dz=q.z-p.z,range=Math.hypot(dx,dz);
      return range<2.25&&(range<.55||dx*fx+dz*fz>range*.42)&&walker.lineClear({...p,y:p.y+1.45},q);
    });
  }
  return {nearby,update};
}
