import * as T from '../preview/vendor/three.module.js';
// V36Investigation (embedded in the V54 index) and V39 soundPanel.
export const nightStations=[
  ['night-visitor','Sổ khách Cổng Nam','building.guard.room.1.inside','Notebook',.065],
  ['night-signal','Bảng phát tín hiệu','sports.aisle','CCTV_Monitor',.32],
  ['night-optics','Máy quan sát ven hồ','pond.junction','Legacy_Optics',.32],
  ['night-print','Tủ bản in xưởng bảo trì','building.storage.room.2.inside','Secret_Box',.24],
  ['night-receipt','Biên bản giao ca','building.guard.room.1.inside','Folder_File',.075],
];
export const audioStation=['calibration','Băng hiệu chuẩn','building.lab.L3.inside0','Voice_Recorder',.14];
const signalNames=['▲ Tam giác đỏ','● Tròn vàng','■ Vuông xanh lá','◆ Thoi xanh lam'];
const expected=[1,3,0],beat=[0,0,1];
const sites=['Bến đá','Trạm bơm','Cầu gỗ','Vườn liễu'],filters=['Hổ phách','Lam','Trong'];
const visitor='Sổ ghi thứ tự gọi ca: Tròn vàng → Thoi xanh lam → Tam giác đỏ.';
const signal='Điểm quan sát đêm nay: Cầu gỗ. Dùng bộ lọc lam để đọc dấu phản quang.';
const lake='Dấu phản quang chỉ bản in gốc ở xưởng sau trạm bơm. Bật sáng cả ba đèn kiểm tra, hoặc mở ngăn kỹ thuật bằng Bộ dụng cụ sửa chữa.';
const receipt='Biên bản Hồ số 07 xác nhận bản ghi gốc đã được chuyển từ trạm bơm trước khi niêm phong.';
export function nightProgress(state){
  const progress=state.nightInvestigation;
  return progress&&Number.isInteger(progress.stage)&&progress.stage>=0&&progress.stage<=5?progress.stage:0;
}
export function createLegacyPuzzles({panel,state,save,grant,noise,sound,discovered,hasDevicePower,oldChallenge}){
  const info=(title,text)=>panel(title,text,[],'',{kind:'document'});
  function accepted(id,correct,render,message){
    const result=oldChallenge(id,correct);
    if(result.status==='correct')return true;
    render(result.status==='locked'?'Đang khóa · '+result.seconds+' giây.':message+(result.seconds?' · '+result.seconds+' giây.':''));
    return false;
  }
  function investigation(step){
    const progress=state.nightInvestigation??={stage:0,signal:[],sight:0,filter:0,relays:0};
    if(step!==nightProgress(state))return false;
    const advance=(title,text,next)=>{
      if(progress.stage!==step)return;
      progress.stage+=1;
      if(step===4)grant('battery');
      discovered(nightStations[step][0],title,text);
      panel(title,text,[],next,{kind:'document'});
    };
    function signals(message=''){
      panel('Bảng phát tín hiệu',visitor,signalNames.map((label,index)=>[label,()=>{
        if(progress.stage!==step)return;
        const correct=index===expected[progress.signal.length];
        if(!correct){progress.signal=[];save();}
        if(!accepted('night-signal',correct,signals,'Sai nhịp. Bảng đã xóa dãy vừa nhập.'))return;
        progress.signal.push(index);
        if(progress.signal.length===expected.length){progress.signal=[];advance('Đã nhận tín hiệu',signal,'Tới đường dạo ven hồ.');}
        else{save();signals();}
      }]),message||'Đã nhập '+progress.signal.length+'/3 tín hiệu.',{kind:'sequence',instrument:{entered:progress.signal.length,total:expected.length}});
    }
    function optics(message=''){
      function adjust(key,options){
        return ()=>{progress[key]=(progress[key]+1)%options.length;save();optics();};
      }
      panel('Máy quan sát ven hồ',signal,[
        ['Hướng ngắm · '+sites[progress.sight],adjust('sight',sites)],
        ['Bộ lọc · '+filters[progress.filter],adjust('filter',filters)],
        ['Đọc dấu phản quang',()=>{
          if(accepted('night-optics',progress.sight===2&&progress.filter===1,optics,'Chưa thấy dấu. Hãy kiểm tra cả hướng ngắm và bộ lọc.'))
            advance('Đã đọc dấu phản quang',lake,'Tới xưởng bảo trì.');
        }],
      ],message,{kind:'observation',instrument:{filter:progress.filter,direction:progress.sight,label:sites[progress.sight]}});
    }
    function cabinet(){
      const buttons=['A · Đảo đèn 1 và 2','B · Đảo đèn 2 và 3','C · Đảo riêng đèn 2'].map((label,index)=>[label,()=>{
        progress.relays^=[3,6,2][index];save();cabinet();
      }]);
      if(progress.relays===7)buttons.push(['Mở ngăn bản in (gây tiếng động)',()=>{
        if(progress.relays!==7||progress.stage!==step)return;
        noise();advance('Đã lấy bản in gốc','Rơ-le đóng mạnh. Nếu Nam ở gần, Nam có thể đến kiểm tra.','Mang bản in về bàn trực Cổng Nam.');
      }]);
      if(state.bag.toolkit>0)buttons.push(['Dùng bộ dụng cụ (mở êm)',()=>{
        if(state.bag.toolkit>0)advance('Đã lấy bản in gốc','An mở ngăn kỹ thuật bằng bộ dụng cụ.','Mang bản in về bàn trực Cổng Nam.');
      }]);
      panel('Tủ bản in xưởng bảo trì','Bật sáng cả ba đèn. Mỗi nút đảo trạng thái các đèn ghi trên nhãn.',buttons,
        [1,2,4].map((bit,i)=>'Đèn '+(i+1)+': '+(progress.relays&bit?'sáng':'tắt')).join(' · '),{kind:'circuit',instrument:{branches:['1','2','3'],active:[1,2,4].map(bit=>Boolean(progress.relays&bit))}});
    }
    if(step===0)advance('Sổ khách Cổng Nam',visitor,'Tới sân vận động để phát tín hiệu.');
    if(step===1)signals();
    if(step===2)optics();
    if(step===3)cabinet();
    if(step===4)advance('Biên bản Hồ số 07',receipt,'Đã nhận một pin.');
    return true;
  }
  function audio(message=''){
    if(!hasDevicePower('building.lab'))return info('Băng hiệu chuẩn','Đầu đọc ghi âm cần điện.');
    if(state.solved.calibration)return info('Băng hiệu chuẩn','Đã lấy bộ dụng cụ.');
    const input=state.read.calibration??=[];
    const tone=long=>sound(long?240:540,long?.29:.10);
    function play(){
      tone(0);setTimeout(()=>tone(0),220);setTimeout(()=>tone(1),440);
    }
    function press(value){
      if(!hasDevicePower('building.lab')||state.solved.calibration)return audio();
      tone(value);
      const correct=value===beat[input.length];
      if(!correct){input.length=0;save();}
      if(!accepted('calibration',correct,audio,'Sai nhịp. Đã xóa dãy.'))return;
      input.push(value);
      if(input.length===beat.length){
        delete state.read.calibration;state.solved.calibration=true;grant('toolkit');save();
        info('Đã mở ngăn dụng cụ','Đã nhận bộ dụng cụ.');return;
      }
      save();audio();
    }
    panel('Băng hiệu chuẩn','Nghe mẫu hoặc đọc nhãn băng: ngắn · ngắn · dài.',[
      ['Phát mẫu',play],['Tiếng ngắn ·',()=>press(0)],['Tiếng dài ━',()=>press(1)],
    ],message||'Đã nhập '+input.length+'/3 tín hiệu.',{kind:'audio',instrument:{entered:input.length,total:beat.length}});
  }
  return {investigation,audio};
}

export function observationDevice(){
  const group=new T.Group();
  const metal=new T.MeshStandardMaterial({color:0x445466,roughness:.64,metalness:.42});
  const brass=new T.MeshStandardMaterial({color:0x9e8155,roughness:.54,metalness:.40});
  const glass=new T.MeshStandardMaterial({color:0x334f6d,roughness:.25,metalness:.30});
  function part(geometry,material,x,y,z){
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;group.add(m);return m;
  }
  part(new T.BoxGeometry(.23,.025,.22),metal,0,.0125,0);
  part(new T.CylinderGeometry(.025,.047,.135,12),metal,0,.093,0);
  part(new T.CylinderGeometry(.043,.039,.30,16),metal,0,.195,0).rotation.z=Math.PI/2;
  part(new T.CylinderGeometry(.056,.053,.044,16),brass,.151,.195,0).rotation.z=Math.PI/2;
  part(new T.CylinderGeometry(.044,.044,.009,16),glass,.177,.195,0).rotation.z=Math.PI/2;
  part(new T.CylinderGeometry(.032,.033,.032,12),brass,-.154,.195,0).rotation.z=Math.PI/2;
  return group;
}
