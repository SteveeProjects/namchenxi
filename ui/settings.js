import {frameLimit} from '../src/render-policy.js';
export const settingsKey='ncx.v56.phase01.settings';
export const saveKey='ncx-v56-campus-story-1';
export const defaults={device:'auto',quality:'auto',frameLimit:'60',resolution:100,brightness:100,fpsDisplay:false,chunkRadius:2,
  profileDisplay:false,shadowQuality:'auto',textureDetail:'auto',shadows:true,foliage:true,adaptive:true,distanceDetail:false,
  master:100,music:65,gameplayMusic:52,chaseMusic:72,voice:100,footsteps:82,environment:65,sfx:100,uiSound:55,spatialAudio:true,audioDucking:true,subtitles:true,mute:false,difficulty:'normal',sensitivity:100,fov:65,joystick:100,opacity:96,buttons:100,
  tutorials:true,sprint:'hold',invert:false,inventorySlots:10,hints:true,notices:true,textSize:100,reduced:false,
  sensitivityY:100,hudPreset:'default',actionSide:'right',hudGap:8,minimapSize:100,
  runSize:100,flashSize:100,interactSize:100,actionOrder:'rfi'};
export const hudOrders={rfi:'Chạy · Đèn · Tương tác',rif:'Chạy · Tương tác · Đèn',
  fri:'Đèn · Chạy · Tương tác',fir:'Đèn · Tương tác · Chạy',irf:'Tương tác · Chạy · Đèn',ifr:'Tương tác · Đèn · Chạy'};
export const graphicsPresets={
  save:{label:'Tiết kiệm',quality:'low',shadowQuality:'off',textureDetail:'low',resolution:65,chunkRadius:1,distanceDetail:false,shadows:false,foliage:false},
  balanced:{label:'Cân bằng',quality:'medium',shadowQuality:'low',textureDetail:'medium',resolution:85,chunkRadius:2,distanceDetail:false,shadows:true,foliage:true},
  high:{label:'Cao',quality:'high',shadowQuality:'medium',textureDetail:'high',resolution:100,chunkRadius:4,distanceDetail:true,shadows:true,foliage:true},
  ultra:{label:'Ultra',quality:'ultra',shadowQuality:'high',textureDetail:'high',resolution:110,chunkRadius:6,distanceDetail:true,shadows:true,foliage:true},
};
export const groups=[
  ['graphics','Đồ họa',[
    ['quality','Chất lượng',{auto:'Tự động',low:'Tiết kiệm',medium:'Trung bình',high:'Cao',ultra:'Ultra',custom:'Tùy chỉnh'}],
    ['resolution','Độ phân giải 3D',[60,110]],
    ['textureDetail','Lọc bề mặt',{auto:'Theo cài sẵn',low:'Nhẹ',medium:'Cân bằng',high:'Sắc nét'}],
    ['shadowQuality','Chất lượng bóng',{auto:'Theo cài sẵn',off:'Tắt',low:'Thấp',medium:'Vừa',high:'Cao'}],
    ['distanceDetail','Giữ chi tiết ở xa'],['shadows','Đổ bóng'],['foliage','Cây cỏ và lá']]],
  ['display','Hiển thị',[['brightness','Độ sáng',[70,130]],['fov','Góc nhìn FOV',[55,100]]]],
  ['performance','Hiệu năng',[['chunkRadius','Bán kính tải chunk',[1,8]],
    ['frameLimit','Giới hạn FPS',{max:'Không giới hạn · Max',30:'30 FPS',45:'45 FPS',60:'60 FPS',90:'90 FPS',120:'120 FPS',144:'144 FPS',165:'165 FPS',240:'240 FPS'}],
    ['profileDisplay','Thống kê kết xuất'],['fpsDisplay','Hiển thị FPS'],['adaptive','Độ phân giải thích ứng']]],
  ['audio','Âm thanh',[['master','Âm lượng tổng',[0,100]],['music','Nhạc sảnh',[0,100]],['gameplayMusic','Nhạc khi chơi và cảnh kết',[0,100]],['chaseMusic','Nhạc truy đuổi',[0,100]],['voice','Giọng NPC',[0,100]],['footsteps','Bước chân',[0,100]],['environment','Môi trường và xe',[0,100]],['sfx','Hiệu ứng tương tác',[0,100]],['uiSound','Âm thanh giao diện',[0,100]],['spatialAudio','Âm thanh định hướng'],['audioDucking','Giảm nhạc khi có thoại'],['subtitles','Phụ đề lời thoại'],['mute','Tắt âm']]],
  ['controls','Điều khiển',[['device','Thiết bị',{auto:'Tự nhận diện',mobile:'Điện thoại',pc:'Máy tính'}],
    ['sensitivity','Độ nhạy ngang',[30,170]],['sensitivityY','Độ nhạy dọc',[30,170]],
    ['sprint','Chạy',{hold:'Giữ',toggle:'Bật / Tắt'}],['invert','Đảo chiều dọc camera']]],
  ['hud','HUD',[['hudPreset','Bố trí',{default:'Mặc định',small:'Tay nhỏ',large:'Tay lớn',left:'Thuận tay trái',custom:'Tùy chỉnh'}],
    ['actionSide','Cụm nút hành động',{right:'Bên phải',left:'Bên trái'}],
    ['joystick','Kích thước joystick',[65,125]],['opacity','Độ trong suốt HUD',[50,100]],
    ['buttons','Kích thước cụm nút',[85,125]],['runSize','Kích thước nút chạy',[85,125]],
    ['flashSize','Kích thước nút đèn',[85,125]],['interactSize','Kích thước nút tương tác',[85,125]],
    ['actionOrder','Thứ tự nút',hudOrders],['hudGap','Khoảng cách nút',[4,14]],['minimapSize','Kích thước minimap',[75,125]]]],
  ['mission','Gameplay',[['difficulty','Độ khó cho lượt mới',{easy:'Dễ',normal:'Bình thường',hard:'Khó',expert:'Chuyên gia'}],['inventorySlots','Ô vật phẩm thường',[6,16]],['hints','Chỉ hướng nhiệm vụ'],['notices','Thông báo khi chơi']]],
  ['language','Ngôn ngữ và hỗ trợ',[['textSize','Độ lớn chữ',[90,130]],['reduced','Giảm chuyển động UI']]],
];
export function read(key){try{return localStorage.getItem(key);}catch{return null;}}
export function write(key,value){try{localStorage.setItem(key,value);return true;}catch{return false;}}
function json(key){try{return JSON.parse(read(key));}catch{return null;}}
export function validateSettings(input){
  const result={...defaults};
  for(const [,,fields] of groups)for(const [id,,domain] of fields){
    const value=input?.[id];
    if(Array.isArray(domain)){
      if(typeof value==='number'&&Number.isFinite(value))result[id]=Math.max(domain[0],Math.min(domain[1],value));
    }else if(domain){
      if(typeof value==='string'&&Object.hasOwn(domain,value))result[id]=value;
    }else if(typeof value==='boolean')result[id]=value;
  }
  if(input?.foliage===undefined&&result.quality==='low')result.foliage=false;
  if(input?.shadowQuality===undefined&&input?.shadows===false)result.shadowQuality='off';
  result.frameLimit=frameLimit(input?.frameLimit??input?.fps??defaults.frameLimit);
  result.tutorials=input?.tutorials!==false;
  const suggested={auto:40,low:15,medium:40,high:68,ultra:90,custom:40};
  result.graphicsCustom=input?.graphicsCustom===true;
  result.qualityLevel=Number.isFinite(input?.qualityLevel)?Math.max(0,Math.min(100,input.qualityLevel)):suggested[result.quality];
  if(input?.distanceDetail===undefined)result.distanceDetail=['high','ultra'].includes(result.quality);
  if(input?.sensitivityY===undefined)result.sensitivityY=result.sensitivity;
  return result;
}
export function presetSettings(settings,key){
  const preset=graphicsPresets[key];
  if(!preset)return validateSettings(settings);
  const {label,...values}=preset;
  return validateSettings({...settings,...values,qualityLevel:undefined,graphicsCustom:false});
}
export function loadSettings(){
  const settings=json(settingsKey);
  if(settings)return validateSettings(settings);
  const legacy=read('namchenxi.controls.v40');
  const pack=json('ncx.v56.ui.settings');
  return validateSettings({device:legacy,sensitivity:pack?.sensitivity*2,joystick:pack?.joystickSize,
    fov:pack?.fov,opacity:pack?.buttonOpacity,master:pack?.master,sfx:pack?.sfx});
}
export function loadStory(){
  const data=json(saveKey);
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(data?.version!==1||!Number.isInteger(data.phase)||data.phase<0||data.phase>6||
    !record(data.bag)||!Object.values(data.bag).every(n=>Number.isInteger(n)&&n>=0)||!record(data.read)||
    !record(data.solved)||typeof data.power!=='boolean'||!Number.isFinite(data.battery)||data.battery<0||data.battery>100||
    data.voltage?.length!==4||!Array.isArray(data.voltage)||!data.voltage.every(v=>typeof v==='boolean')||
    !Array.isArray(data.circuit)||data.circuit.length!==3||!data.circuit.every(v=>Number.isInteger(v)&&v>=0&&v<5)||
    !Array.isArray(data.camera)||data.camera.length>3||!data.camera.every(v=>[1,2,3].includes(v)))return null;
  return data;
}
export function deviceFor(choice){
  return choice==='auto'?(matchMedia('(any-pointer: coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent)?'mobile':'pc'):choice;
}
