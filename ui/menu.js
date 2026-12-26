import {configureAudio,fixLobbyTrack,lobbyMusic,lobbyStatus,selectLobbyTrack,toggleLobby} from '../src/audio.js';
import {wordmark,createArrival} from './arrival.js';
import {help,notice} from './legacy.js';
import {creditsPage,modePage,modes,storyPage} from './dossier.js';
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
  <details class="ncx-quick-graphics" aria-label="Thiết lập đồ họa trước khi chơi">
    <summary><span>${icon('graphics')} Đồ họa nhanh</span><small data-graphics-summary>${graphicsSummary()}</small></summary>
    <div data-preset-slot>${graphicsPresetButtons(config)}</div>
  </details></section>
  <nav class="ncx-menu-secondary" aria-label="Tùy chọn trò chơi">
    ${button('Cài đặt','settings','settings')}${button('Hướng dẫn','help','help')}
    ${button('Cốt truyện','prologue','evidence')}${button('Credits','credits','evidence')}

  </nav>
  <section class="ncx-lobby-player" aria-label="Nhạc sảnh">
    <button type="button" data-lobby-step="-1" aria-label="Bài trước">‹</button>
    <button type="button" data-lobby-play aria-label="Bật nhạc sảnh">▶</button>
    <button type="button" data-lobby-step="1" aria-label="Bài tiếp theo">›</button>
    <select data-lobby-track aria-label="Chọn bài nhạc sảnh"></select>
    <label title="Lặp bài đang chọn"><input type="checkbox" data-lobby-fixed> Lặp bài</label>
    <label><span>Âm lượng</span><input type="range" min="0" max="100" data-lobby-volume value="${config.music}" aria-label="Âm lượng nhạc sảnh"></label>
  </section>
  <footer><b>V59.10</b><span>Nhóm phát triển ẩn danh</span></footer></div>`;
const player=root.querySelector('.ncx-lobby-player');
const trackList=player.querySelector('[data-lobby-track]');
const playButton=player.querySelector('[data-lobby-play]');
const volume=player.querySelector('[data-lobby-volume]');
function renderPlayer(){
  const {tracks,index,paused}=lobbyStatus();
  if(trackList.options.length!==tracks.length){
    trackList.replaceChildren(...tracks.map((track,i)=>new Option(track.title,i)));
  }
  trackList.value=index;
  playButton.textContent=paused?'▶':'Ⅱ';
  playButton.setAttribute('aria-label',paused?'Bật nhạc sảnh':'Tạm dừng nhạc sảnh');
  player.querySelectorAll('[data-lobby-step]').forEach(control=>control.disabled=tracks.length<2);
  volume.value=config.music;
}
player.addEventListener('click',event=>{
  if(event.target===playButton){toggleLobby();return;}
  const step=event.target.closest('[data-lobby-step]');
  if(!step)return;
  const {tracks,index}=lobbyStatus();
  if(tracks.length)void selectLobbyTrack((index+Number(step.dataset.lobbyStep)+tracks.length)%tracks.length);
});
trackList.addEventListener('change',()=>void selectLobbyTrack(Number(trackList.value)));
player.querySelector('[data-lobby-fixed]').addEventListener('change',event=>fixLobbyTrack(event.target.checked));
volume.addEventListener('input',()=>persist({...config,music:Number(volume.value)}));
addEventListener('ncx-lobby',renderPlayer);
renderPlayer();
renderQuick();
const modal=bodyDialog(root);
const back=()=>modal.close();
const notices=new Map([['Credits','credits'],['Cốt truyện','prologue'],['Chọn thiết bị','device'],['Chọn chế độ','mode']]);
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
    removeEventListener('ncx-lobby',renderPlayer);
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
    case 'mode':{
      let selected=modes[0];
      show('Chọn chế độ',modePage());
      modal.content.onclick=e=>{
        const choice=e.target.closest('[data-mode-choice]');
        if(choice){
          selected=modes.find(mode=>mode.id===choice.dataset.modeChoice);
          modal.content.querySelectorAll('[data-mode-choice]').forEach(card=>card.setAttribute('aria-pressed',card===choice));
          modal.content.querySelector('[data-action="launch-mode"] span').textContent=
            selected.id==='story'?'Bắt đầu cốt truyện':'Vào khám phá';
          return;
        }
        const action=e.target.closest('[data-action]')?.dataset.action;
        if(action==='device')device();
        if(action==='back')back();
        if(action==='launch-mode'){
          if(selected.id==='story'){back();root.querySelector('[data-action="new"]').click();}
          else enterGame('exploration',config);
        }
      };break;
    }
    case 'settings':settingsView(modal,config,s=>{config=s;useStyle(s);configureAudio(s);renderQuick();renderPlayer();},back);break;
    case 'help':show('Hướng dẫn',sectionList(help));break;
    case 'credits':show('Credits',creditsPage());break;
    case 'prologue':show('Cốt truyện',storyPage());break;
  }
});
if(read('ncx.phase01.notice')!=='1')privacy(true);
else if(!read('ncx.phase01.device.seen'))device();
