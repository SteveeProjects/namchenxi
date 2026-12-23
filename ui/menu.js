import {configureAudio,lobbyMusic} from '../src/audio.js';
import {wordmark,createArrival} from './arrival.js';
import {credits,help,notice} from './legacy.js';
import {bodyDialog,button,deviceCards,difficultyCards,graphicsPresetButtons,icon,sectionList,settingsView,useStyle} from './components.js';
import {loadSettings,loadStory,presetSettings,read,saveKey,settingsKey,validateSettings,write} from './settings.js';

const root=document.querySelector('#ncx-menu');
let config=loadSettings(),launching=false;
useStyle(config);
void lobbyMusic();
const save=loadStory();
const qualityNames={auto:'Tự động',low:'Tiết kiệm',medium:'Trung bình',high:'Cao',ultra:'Ultra',custom:'Tùy chỉnh'};
const graphicsSummary=()=>{
  const resolved=config.quality==='auto'?'medium':config.quality;
  const shadows=config.shadowQuality==='auto'?resolved!=='low'&&config.shadows:config.shadowQuality!=='off';
  return `${config.graphicsCustom?'Tự phối':qualityNames[config.quality]??config.quality} · ${config.resolution}% · ${shadows?'có bóng':'không bóng'}`;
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
  const summary=root.querySelector('[data-graphics-summary]');
  if(summary)summary.textContent=graphicsSummary();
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
  </section></section>
  <nav class="ncx-menu-secondary" aria-label="Tùy chọn trò chơi">
    ${button('Cài đặt','settings','settings')}${button('Hướng dẫn','help','help')}
    ${button('Cốt truyện','about','info')}${button('Credits','credits','evidence')}
    ${button('Bật nhạc sảnh','music','audio')}<output data-music-status role="status"></output>
  </nav>
  <footer><b>V59.10</b><span>Nhóm phát triển ẩn danh</span></footer></div>`;
renderQuick();
const modal=bodyDialog(root);
const back=()=>modal.close();
const notices=new Map([['Credits','credits'],['Thông tin game','about'],['Chọn thiết bị','device'],['Chọn chế độ','mode']]);
function launch(mode){
  if(mode!=='new'){openSetup(mode);return;}
  show('Chọn độ khó',difficultyCards(config.difficulty)+`<div class="ncx-buttons">${button('Quay lại','back','back')}</div>`);
  modal.content.onclick=e=>{
    const value=e.target.closest('[data-difficulty]')?.dataset.difficulty;
    if(value){openSetup(mode,value);return;}
    if(e.target.closest('[data-action="back"]'))back();
  };
}
function openSetup(mode,difficulty=config.difficulty){
  let draft={...config,difficulty};
  const paint=()=>{
    modal.content.innerHTML=`<div class="ncx-preload">
      <p class="ncx-preload-lead">Chọn thiết bị và mức đồ họa để vào trường.</p>
      <section><h3>Thiết bị</h3><div class="ncx-preload-grid">
        <label class="ncx-field"><span>Điều khiển</span><select name="device">
          <option value="auto" ${draft.device==='auto'?'selected':''}>Tự nhận diện</option>
          <option value="mobile" ${draft.device==='mobile'?'selected':''}>Điện thoại</option>
          <option value="pc" ${draft.device==='pc'?'selected':''}>Máy tính</option></select></label>
      </div></section>
      <section><h3>Đồ họa</h3>${graphicsPresetButtons(draft)}</section>
      ${mode==='new'?'<label class="ncx-field"><span>Hiện hướng dẫn khi chơi</span><input type="checkbox" name="tutorials" '+(draft.tutorials?'checked':'')+'></label>':''}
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

  };
}
async function enterGame(mode,draft){
  if(launching)return;
  if(mode==='new'&&loadStory()&&!write(saveKey+'.backup.phase01',read(saveKey))){
    modal.content.querySelector('[data-preload-status]').textContent='Không thể sao lưu tiến độ hiện tại. Hãy thử lại.';
    return;
  }
  launching=true;
  persist(draft);
  modal.close();
  root.inert=true;
  const loading=document.createElement('section');
  loading.setAttribute('role','status');
  document.body.append(loading);
  const arrival=createArrival(loading,{exploration:mode==='exploration'});
  const url=new URL(mode==='exploration'?'../preview/?mode=exploration':'../preview/?game=1&phase=1&play='+mode,location.href);
  try{
    const response=await fetch(url);
    if(!response.ok)throw Error('HTTP '+response.status);
    const preview=new DOMParser().parseFromString(await response.text(),'text/html');
    if(!preview.querySelector('#viewport'))throw Error('Thiếu màn hình tải khuôn viên');
    for(const link of preview.head.querySelectorAll('link[rel="stylesheet"]')){
      const stylesheet=document.createElement('link');
      stylesheet.rel='stylesheet';
      stylesheet.href=new URL(link.getAttribute('href'),url).href;
      document.head.append(stylesheet);
    }
    preview.body.querySelectorAll('script').forEach(script=>script.remove());
    history.pushState(null,'',url);
    addEventListener('popstate',()=>location.reload(),{once:true});
    document.body.className=preview.body.className;
    document.body.replaceChildren(...preview.body.childNodes);
    document.title=preview.title;
    await import('../src/map-preview.js');
  }catch(error){
    if(loading.isConnected)arrival.fail('Không tải được khuôn viên. '+error.message);
    else{
      const status=document.querySelector('#status');
      if(status){status.hidden=false;createArrival(status).fail('Không tải được game. '+error.message);}
    }
  }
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
      show('Credits',sectionList(credits)+'<div class="ncx-license"><a href="../preview/vendor/THREE-LICENSE">Giấy phép Three.js</a><a href="../ui/art/fonts/OFL-Oswald.txt">Giấy phép font Oswald</a><span>V59.10</span></div>');break;
    case 'about':
      show('Cốt truyện và nhân vật',`<article class="ncx-story-intro">
        <img class="ncx-game-cover" src="../ui/art/ncx-cover.webp" alt="Khuôn viên trường trong Nam Chen-Xi" width="1280" height="720">
        <p>An trở lại trường THPT Nguyễn Trãi để tìm chiếc điện thoại bỏ quên. Những manh mối quanh buổi triển lãm kéo An vào một cuộc điều tra qua các lớp học, kho và khu kỹ thuật. Hãy quan sát, thu thập chứng cứ và tìm đường về cổng trước khi bị Nam bắt.</p>
        <dl class="ncx-cast">${[
          ['An','Nhân vật bạn điều khiển. An tìm vật dụng, giải đố và ghép lại hồ sơ.'],
          ['Nam','Tuần tra và truy đuổi khi phát hiện An. Nam có thể điều tra tiếng động và đón đầu ở hành lang.'],
          ['Đăng','Bạn đồng hành có xe điện. Đăng có thể cảnh báo và đánh lạc hướng Nam.'],
          ['Thịnh','Đi xe đạp quanh sân thể thao và có thể trò chuyện với An.'],
          ['Cô Thảo','Có thể yêu cầu An làm bài kiểm tra Ngữ văn.'],
          ['Cô Hương','Có thể yêu cầu An làm bài kiểm tra tiếng Anh.'],
          ['Thầy Quang','Ra hiệu lệnh ở sân và khu thể thao. An cần canh đúng nhịp để hoàn thành bài.'],
          ['Bác bảo vệ','Trực ở cổng, hướng dẫn An và hỗ trợ khi đủ điều kiện.'],
        ].map(([name,role])=>`<div><dt>${name}</dt><dd>${role}</dd></div>`).join('')}</dl>
        </article>`+button('Lưu ý khi chia sẻ','notice','info'));
      modal.content.onclick=e=>{if(e.target.closest('[data-action="notice"]'))privacy(false);};break;
  }
});
if(read('ncx.phase01.notice')!=='1')privacy(true);
else if(!read('ncx.phase01.device.seen'))device();
