import {configureAudio,stopLobby,lobbyMusic} from '../src/audio.js';
import {wordmark,createArrival} from './arrival.js';
import {credits,help,notice} from './legacy.js';
import {bodyDialog,button,deviceCards,graphicsPresetButtons,icon,sectionList,settingsView,useStyle} from './components.js';
import {loadSettings,loadStory,presetSettings,read,saveKey,settingsKey,validateSettings,write} from './settings.js';

const root=document.querySelector('#ncx-menu');
let config=loadSettings();
useStyle(config);
void lobbyMusic();
const save=loadStory();
const qualityNames={auto:'Tự động',low:'Tiết kiệm',medium:'Trung bình',high:'Cao',ultra:'Ultra',custom:'Tùy chỉnh'};
const chunkHint=radius=>radius<=1?'Nhẹ nhất · tầm tải ngắn, hợp máy yếu.':radius===2?'Khuyến nghị cho điện thoại · tải nhanh, ít lag.':radius===3?'Cân bằng cho PC · tầm nhìn tốt.':'Đẹp nhưng nặng · chỉ dùng khi máy khỏe.';
const graphicsSummary=()=>{
  const resolved=config.quality==='auto'?'medium':config.quality;
  const shadows=resolved!=='low'&&resolved!=='medium'&&config.shadows;
  return `${qualityNames[config.quality]??config.quality} · ${config.resolution}% · ${config.chunkRadius} vùng · ${shadows?'có bóng':'không bóng'}`;
};
function persist(next){
  config=validateSettings(next);
  write(settingsKey,JSON.stringify(config));
  useStyle(config);
  configureAudio(config);
}
function renderQuick(){
  if(!save&&root.querySelector('[data-action="continue"]'))root.querySelector('[data-action="continue"]').disabled=true;
  const slot=root.querySelector('[data-preset-slot]');
  if(slot)slot.innerHTML=graphicsPresetButtons(config);
  const slider=root.querySelector('.ncx-quick-graphics input[name="chunkRadius"]');
  if(slider)slider.value=String(config.chunkRadius);
  const output=root.querySelector('[data-chunk-output]');
  if(output)output.value=config.chunkRadius+' vùng';
  const summary=root.querySelector('[data-graphics-summary]');
  if(summary)summary.textContent=graphicsSummary();
  const hint=root.querySelector('[data-chunk-hint]');
  if(hint)hint.textContent=chunkHint(config.chunkRadius);
}
root.innerHTML=`<div class="ncx-menu-backdrop"></div><div class="ncx-menu-content">
  <header><strong>NCX</strong><span>THPT Nguyễn Trãi</span></header>
  <section class="ncx-menu-main">
  ${wordmark()}
  <nav class="ncx-menu-primary" aria-label="Bắt đầu chơi">
    ${button('Bắt đầu','new','play',save?'':'primary')}
    ${button('Tiếp tục','continue','continue',save?'primary':'')}
    ${button('Chọn chế độ','mode','target')}
  </nav>
  <section class="ncx-quick-graphics" aria-label="Thiết lập đồ họa trước khi chơi">
    <header><span>${icon('graphics')} Đồ họa trước khi chơi</span><small data-graphics-summary>${graphicsSummary()}</small></header>
    <div data-preset-slot>${graphicsPresetButtons(config)}</div>
    <label class="ncx-chunk-field"><span>Vùng chunk tải <output data-chunk-output>${config.chunkRadius} vùng</output></span>
      <input type="range" name="chunkRadius" min="1" max="8" step="1" value="${config.chunkRadius}" aria-label="Số vùng chunk tải trước khi vào game"></label>
    <p data-chunk-hint>${chunkHint(config.chunkRadius)}</p>
  </section></section>
  <nav class="ncx-menu-secondary" aria-label="Tùy chọn trò chơi">
    ${button('Cài đặt','settings','settings')}${button('Hướng dẫn','help','help')}
    ${button('Thông tin','about','info')}${button('Credits','credits','evidence')}
    ${button('Bật nhạc sảnh','music','audio')}<output data-music-status role="status"></output>
  </nav>
  <footer><b>V58.6 · Album sân trường</b><span>Nhóm phát triển ẩn danh</span></footer></div>`;
renderQuick();
const modal=bodyDialog(root);
const back=()=>modal.close();
const notices=new Map([['Credits','credits'],['Thông tin game','about'],['Chọn thiết bị','device'],['Chọn chế độ','mode']]);
function launch(mode){openSetup(mode);}
function openSetup(mode){
  let draft={...config};
  const paint=()=>{
    modal.content.innerHTML=`<div class="ncx-preload">
      <p class="ncx-preload-lead">Thiết lập nhanh trước khi vào trường. Cấu hình nhẹ giúp tải chunk ít hơn và giữ FPS ổn định trên điện thoại.</p>
      <section><h3>Thiết bị</h3><div class="ncx-preload-grid">
        <label class="ncx-field"><span>Điều khiển</span><select name="device">
          <option value="auto" ${draft.device==='auto'?'selected':''}>Tự nhận diện</option>
          <option value="mobile" ${draft.device==='mobile'?'selected':''}>Điện thoại</option>
          <option value="pc" ${draft.device==='pc'?'selected':''}>Máy tính</option></select></label>
        <label class="ncx-field"><span>Chất lượng</span><select name="quality">
          ${Object.entries(qualityNames).map(([id,label])=>`<option value="${id}" ${draft.quality===id?'selected':''}>${label}</option>`).join('')}</select></label>
      </div></section>
      <section><h3>Đồ họa nhanh</h3>${graphicsPresetButtons(draft)}</section>
      <section><h3>Tải map và hiệu năng</h3><div class="ncx-preload-grid">
        <label class="ncx-field ncx-preload-wide"><span>Vùng chunk tải <output data-chunk-output>${draft.chunkRadius} vùng</output></span>
          <input type="range" name="chunkRadius" min="1" max="8" step="1" value="${draft.chunkRadius}"></label>
        <label class="ncx-field"><span>Độ phân giải render</span><span class="ncx-slider"><input type="range" name="resolution" min="60" max="110" value="${draft.resolution}"><output>${draft.resolution}%</output></span></label>
        <label class="ncx-field"><span>Đổ bóng</span><input type="checkbox" name="shadows" ${draft.shadows?'checked':''}></label>
        <label class="ncx-field"><span>Cây cỏ và lá</span><input type="checkbox" name="foliage" ${draft.foliage?'checked':''}></label>
      </div><p class="ncx-chunk-hint" data-chunk-hint>${chunkHint(draft.chunkRadius)}</p></section>
      <p role="status" data-preload-status></p>
      <footer class="ncx-buttons">${button('Quay lại','cancel','back')}${button('Vào game','enter','play','primary')}</footer>
    </div>`;
  };
  show('Thiết lập trước khi chơi','');
  paint();
  modal.content.onclick=e=>{
    const preset=e.target.closest('[data-preset]');
    if(preset){draft=presetSettings(draft,preset.dataset.preset);persist(draft);paint();return;}
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(action==='cancel'){back();return;}
    if(action==='enter')enterGame(mode,draft);
  };
  modal.content.oninput=e=>{
    const {name,type,value,checked}=e.target;
    if(!Object.hasOwn(config,name))return;
    draft[name]=type==='checkbox'?checked:type==='range'?Number(value):value;
    if(type==='range'){const meter=e.target.nextElementSibling;if(meter?.tagName==='OUTPUT')meter.value=value+(name==='chunkRadius'?' vùng':name==='resolution'?'%':'');}
    persist(draft);
    const hint=modal.content.querySelector('[data-chunk-hint]');
    if(hint)hint.textContent=chunkHint(draft.chunkRadius);
  };
}
function enterGame(mode,draft){
  if(mode==='new'&&loadStory()&&!write(saveKey+'.backup.phase01',read(saveKey))){
    modal.content.querySelector('[data-preload-status]').textContent='Không thể sao lưu tiến độ hiện tại. Hãy thử lại.';
    return;
  }
  persist(draft);
  modal.close();
  const loading=document.createElement('section');
  loading.setAttribute('role','status');root.append(loading);createArrival(loading,{exploration:mode==='exploration'});
  stopLobby();
  location.assign(mode==='exploration'?'../preview/?mode=exploration':'../preview/?game=1&phase=1&play='+mode);
}
function show(title,html,close=back){
  modal.content.oninput=null;modal.content.onclick=null;
  modal.show(title,html,close,notices.get(title));
}
function device(){
  show('Chọn thiết bị',deviceCards(config.device));
  modal.content.onclick=e=>{
    const pick=e.target.closest('[data-action]')?.dataset.action;
    if(!['mobile','pc','auto'].includes(pick))return;
    config={...config,device:pick};write(settingsKey,JSON.stringify(config));write('ncx.phase01.device.seen','1');useStyle(config);back();
  };
}
function privacy(first){
  show('Lưu ý khi chia sẻ',notice.map(p=>'<p>'+p+'</p>').join('')+
    '<label class="ncx-field"><span>Không hiện lại</span><input type="checkbox" id="ncx-notice-hide"></label>'+
    button('Tôi đã hiểu','understood','check','primary'),first?null:back);
  modal.content.onclick=e=>{
    if(!e.target.closest('[data-action="understood"]'))return;
    if(document.querySelector('#ncx-notice-hide').checked)write('ncx.phase01.notice','1');
    if(first&&!read('ncx.phase01.device.seen'))device();else back();
  };
}
root.addEventListener('input',e=>{
  if(e.target.name==='chunkRadius'&&e.target.closest('.ncx-quick-graphics')){
    persist({...config,chunkRadius:Number(e.target.value)});renderQuick();
  }
});
root.addEventListener('click',e=>{
  if(e.target.closest('dialog'))return;
  const preset=e.target.closest('.ncx-quick-graphics [data-preset]');
  if(preset){persist(presetSettings(config,preset.dataset.preset));renderQuick();return;}
  switch(e.target.closest('[data-action]')?.dataset.action){
    case 'new':
      if(!loadStory()){launch('new');break;}
      show('Bắt đầu lượt chơi mới','<p>Lượt mới sẽ thay tiến độ đang dùng. Một bản sao của tiến độ cũ sẽ được lưu trên thiết bị.</p><div class="ncx-buttons">'+
        button('Quay lại','cancel','back')+button('Bắt đầu lượt mới','confirm','play','primary')+'</div>');
      modal.content.onclick=e=>{
        const action=e.target.closest('[data-action]')?.dataset.action;
        if(action==='confirm')launch('new');
        if(action==='cancel')back();
      };break;
    case 'continue':if(loadStory())launch('resume');break;
    case 'mode':
      show('Chọn chế độ',`<div class="ncx-mode-cards">
        <button type="button" data-action="story" class="ncx-mode-card ncx-mode-story">
          ${icon('mission')}<strong>Cốt truyện</strong><span>Giải đố, thu thập manh mối và tìm đường rời trường cùng Đăng.</span></button>
        <button type="button" data-action="exploration" class="ncx-mode-card ncx-mode-explore">
          ${icon('map')}<strong>Khám phá tự do</strong><span>Tham quan trường, chỉnh ngày đêm và chụp ảnh mà không bị truy đuổi.</span></button>
        </div><div class="ncx-buttons">${button('Chọn thiết bị','device','controls')}${button('Quay lại','back','back')}</div>`);
      modal.content.onclick=e=>{
        const action=e.target.closest('[data-action]')?.dataset.action;
        if(action==='device')device();
        if(action==='back')back();
        if(action==='story'){back();root.querySelector('[data-action="new"]').click();}
        if(action==='exploration')enterGame('exploration',config);
      };break;
    case 'music':{
      const status=root.querySelector('[data-music-status]');
      if(config.mute||!config.master||!config.music){
        persist({...config,mute:false,master:config.master||100,music:config.music||65});
      }
      void lobbyMusic().then(playing=>{status.textContent=playing?'Đang phát nhạc sảnh.':'Không phát được nhạc. Thử chạm lại.';});
      break;
    }
    case 'settings':settingsView(modal,config,s=>{config=s;useStyle(s);configureAudio(s);renderQuick();},back);break;
    case 'help':show('Hướng dẫn',sectionList(help));break;
    case 'credits':
      show('Credits',sectionList(credits)+'<div class="ncx-license"><a href="../preview/vendor/THREE-LICENSE">Giấy phép Three.js</a><a href="../ui/art/fonts/OFL-Oswald.txt">Giấy phép font Oswald</a><span>V58.6</span></div>');break;
    case 'about':
      show('Thông tin game','<img class="ncx-game-cover" src="../ui/art/ncx-cover.webp" alt="Trốn Thoát Khỏi Nam Chen-Xi" width="1280" height="720">'+sectionList([
        ['Trốn Thoát Khỏi Nam Chen-Xi','Game phiêu lưu, hài hước và giải đố. An tìm manh mối và tìm đường rời trường THPT Nguyễn Trãi.'],
        ['V58','Lồng tiếng Nam và cô Thảo, nhạc sảnh, độ khó AI và giới hạn FPS 45 tùy chọn.'],
        ['V57 · Exploration','Thêm chế độ tham quan tự do và điều chỉnh giao diện trên PC, điện thoại.'],
        ['V57 · R6','Bổ sung va chạm cầu thang, cân bằng rượt đuổi và nhận diện khi đèn pin chiếu trúng.'],
        ['V57 · R5','Chỉnh thể lực, dấu Nam trên minimap, tay vịn cầu thang và HUD dọc.'],
        ['V57 · R4','Gói chơi gọn hơn, giảm tính lại bóng khi tạm dừng và lưu công tắc máy chiếu.'],
        ['V57 · R3','Tối ưu định tuyến NPC, kiểm tra va chạm và khoảng cách vẽ theo chất lượng.'],
        ['V57 · R2','Theo dõi nhiệm vụ phụ trên bản đồ và ưu tiên tải khu vực phía trước khi quay người.'],
        ['V57','Thêm tuyến máy chiếu ở nhà đa năng, dự đoán hướng chạy khi truy đuổi và tùy chọn tải chunk rộng hơn.'],
        ['V56 · R2','Giao diện điện ảnh cho menu, HUD, bản đồ, nhật ký và các câu đố của trường.'],
      ])+button('Lưu ý khi chia sẻ','notice','info'));
      modal.content.onclick=e=>{if(e.target.closest('[data-action="notice"]'))privacy(false);};break;
  }
});
if(read('ncx.phase01.notice')!=='1')privacy(true);
else if(!read('ncx.phase01.device.seen'))device();
