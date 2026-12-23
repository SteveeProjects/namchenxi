import {configureAudio,pauseMusic} from '../src/audio.js';
import {chapters} from '../src/story-director.js';
import {bagSection,VND} from '../src/investigation-state.js';
import {albumImage} from '../src/easter-eggs.js';
import {bodyDialog,button,deviceCards,difficultyCards,icon,iconButton,sectionList,settingsView,useStyle,svg} from './components.js';
import {tutorialHelp,tutorialTopics,seenTutorials,markTutorial} from './tutorial.js';
import {deviceFor,loadSettings,read,saveKey,settingsKey,write} from './settings.js';
import {createCampusMap,floorFor} from './campus-map.js';
import {festivalNotes,festivalProgress,items} from '../src/game-puzzles.js';

const itemInfo={
  water:['battery','Tiêu hao','Hồi 24 điểm thể lực.','Uống nước'],
  snack:['battery','Tiêu hao','Hồi 45 điểm thể lực.','Ăn nhẹ'],
  rescueKey:['key','Chìa khóa','Chìa do bác bảo vệ cấp khi Đăng bị giữ.'],

  phone:['phone','Dụng cụ','Điện thoại tìm thấy trong lớp 11A2.'],key:['key','Chìa khóa','Mở phòng lưu trữ ở tòa quản trị.'],
  recorder:['audio','Chứng cứ','Bản ghi đã sắp xếp theo nhật ký ca trực.'],card:['key','Thẻ kỹ thuật','Cho phép vào khu kỹ thuật khi đến nhiệm vụ cấp điện.'],
  fuse:['repair','Linh kiện','Cầu chì dự phòng cho bảng điện phòng thực hành.'],gateFuse:['repair','Linh kiện','Lõi tiếp điện dùng tại bảng mô phỏng.'],
  usb:['evidence','Chứng cứ','Mang USB đến Thịnh ở sân vận động.'],decodedUsb:['evidence','Chứng cứ','Dữ liệu có thể đồng bộ từ phòng máy chủ.'],
  battery:['battery','Tiêu hao','Thay pin trong 2 giây, nạp đầy đèn pin.','Lắp pin'],toolkit:['repair','Dụng cụ','Bộ dụng cụ nhận được từ phòng thực hành.'],
  batteryPack:['battery','Tiêu hao','Hộp dự phòng nạp đầy đèn pin sau 2 giây.','Sạc đèn pin'],
  alarmBeacon:['speaker','Đánh lạc hướng','Đặt xuống sàn. Còi kêu sau 4 giây để kéo Nam về phía đó.','Đặt còi hẹn giờ'],
  voltageMeter:['repair','Dụng cụ','Kiểm tra nguồn hoặc tổng điện áp mạch cổng.','Đo điện áp'],
  projectorCable:['repair','Linh kiện','Dùng với tủ máy chiếu phía sân khấu nhà đa năng.'],
  projectorFuse:['repair','Linh kiện','Cầu chì riêng cho máy chiếu nhà đa năng.'],
  files:['evidence','Hồ sơ','Hồ sơ phụ để giao cho bàn trực.'],letter:['evidence','Chứng cứ','Sổ điểm thu được trong kho.'],
  banana:['target','Đánh lạc hướng','Đặt vỏ chuối trên sàn để làm chậm Nam.','Đặt vỏ chuối'],
  cleaner:['target','Đánh lạc hướng','Tạo một vùng sàn trơn trước mặt An.','Đổ nước lau sàn'],
  speaker:['speaker','Đánh lạc hướng','Loa phát tiếng theo nhịp trong 23 giây. Hồi 45 giây sau khi đặt.','Đặt loa'],
  witness1:['evidence','Chứng cứ','Lời khai ở phòng câu lạc bộ.'],witness2:['evidence','Chứng cứ','Lời khai ở phòng đọc.'],
  witness3:['evidence','Chứng cứ','Lời khai ở phòng chức năng.'],
};
const itemName=id=>items[id]??{witness1:'Lời khai phòng câu lạc bộ',witness2:'Lời khai phòng đọc',witness3:'Lời khai phòng chức năng'}[id]??'Vật phẩm';
const round=(id,label)=>`<button class="ncx-round" data-round="${id}" type="button" aria-label="${label}"><img alt="" src="${svg(id)}"><span>${label}</span></button>`;
const changeText=(el,value)=>{if(el.textContent!==value)el.textContent=value;};

export function attachGameUI({game,exploration,albums,walker,map,layout,visualSettings,setFlash,isFlashOn}){
  let settings=loadSettings(),screen='',selected='',category='',joy=null,runPointer=null,lastUpdate=-Infinity,lastFps=-Infinity,toastText='';
  let missionPhase=-1;
  const quickOrder=['battery','batteryPack','banana','cleaner','speaker','alarmBeacon','voltageMeter','water','snack'];
  const rooms=map.getRooms();
  const root=document.createElement('aside');
  root.id='ncx-game-ui';root.className=exploration?'ncx ncx-exploration':'ncx ncx-story';
  root.innerHTML=`<div class="ncx-hud-top"><button class="ncx-minimap" type="button" data-action="map" aria-label="Mở bản đồ">
    <span>B ↑</span><div data-mini></div><small data-floor></small></button>
    <div class="ncx-mission"><small>${icon('mission')} ${exploration?'Tham quan tự do':'Nhiệm vụ hiện tại'}</small><strong data-objective></strong><span data-guidance></span></div>
    <nav aria-label="Giao diện trò chơi">${exploration
      ?iconButton('Thời gian','time','settings')+iconButton('Ẩn HUD','photo','hide')+iconButton('Về cổng','reset-position','reset')
      :iconButton('Túi đồ','inventory','inventory')+iconButton('Nhật ký','journal','mission')}
      ${iconButton('Tạm dừng','pause','pause')}</nav>
    </div><span class="ncx-reticle" aria-hidden="true"></span>
    ${game?'<progress class="ncx-awareness" max="1" value="0" aria-label="Mức bị chú ý" hidden></progress>':''}
    <output class="ncx-toast" role="status" hidden></output>
    <output class="ncx-fps" hidden></output>
    <div class="ncx-touch-only ncx-joystick" aria-label="Cần di chuyển"><div></div></div>
    <div class="ncx-touch-only ncx-mobile-actions" role="group" aria-label="Hành động">${round('run','Chạy')}${round('flashlight','Đèn pin')}${round('interact','Tương tác')}</div>
    <div class="ncx-hud-bottom"><button class="ncx-context ncx-button" type="button" data-action="interact" hidden>${icon('interact')}<span></span></button>
    <p class="ncx-detained" hidden></p>
    <div class="ncx-vitals">
      <div class="ncx-wallet" aria-label="Tiền trong game"><span></span></div>
      <div class="ncx-battery ncx-stamina">${icon('run')}<progress aria-label="Thể lực" max="100" value="100"></progress><span>100%</span></div>
      <div class="ncx-battery">${icon('flashlight')}<progress aria-label="Pin đèn" max="100" value="100"></progress><span></span></div>
    </div>
    <div class="ncx-quick" aria-label="Vật phẩm dùng nhanh"></div><small class="ncx-desktop-hint" hidden>WASD di chuyển · Chuột / mũi tên nhìn · Shift chạy · E tương tác · F đèn</small></div>`;
  if(exploration){
    root.querySelector('.ncx-vitals').remove();
    root.querySelector('.ncx-quick').remove();
    root.querySelector('.ncx-desktop-hint').textContent='WASD · Chuột / mũi tên · Shift chạy · E tương tác · F đèn · M bản đồ · T giờ · H chụp ảnh';
    root.insertAdjacentHTML('beforeend','<button class="ncx-button ncx-restore-hud" type="button" data-action="restore-hud" hidden>Hiện HUD</button>');
  }
  document.body.append(root);
  const hudNodes=new Map();
  const query=selector=>{
    const cached=hudNodes.get(selector);
    if(cached?.isConnected)return cached;
    const element=root.querySelector(selector);
    if(element)hudNodes.set(selector,element);
    return element;
  };
  const mini=createCampusMap(query('[data-mini]'),layout,rooms,{mini:true});
  const modal=bodyDialog(root),canvas=document.querySelector('#viewport canvas');
  const base=query('.ncx-joystick'),thumb=base.firstElementChild;
  const legacy=document.querySelector('#game-dialog');
  const inputReset=()=>{
    const stick=joy,heldRun=runPointer,run=query('[data-round="run"]');
    joy=null;runPointer=null;
    if(stick!==null&&base.hasPointerCapture(stick))base.releasePointerCapture(stick);
    if(heldRun!==null&&run.hasPointerCapture(heldRun))run.releasePointerCapture(heldRun);
    thumb.style.transform='';base.classList.remove('held');
    paintRound(run,'normal');walker.clearInput();
  };
  function configure(s){
    settings=s;useStyle(s);inputReset();
    if(document.pointerLockElement)document.exitPointerLock?.();
    walker.configureControls({...s,device:deviceFor(s.device)});
    if(game)game.configure(s);else configureAudio(s);
    visualSettings(s);
  }
  const setPaused=value=>{
    if(exploration){exploration.setPaused(value);pauseMusic(value);}
    else game.setOverlay(value);
  };
  function photo(hidden){
    inputReset();root.classList.toggle('ncx-photo',hidden);query('.ncx-restore-hud').hidden=!hidden;
    if(hidden)query('.ncx-restore-hud').focus();
    else query('[data-action="photo"]').focus();
  }
  function close(){
    screen='';modal.close();setPaused(false);root.classList.remove('ncx-overlay-open');
    if(legacy.hidden)canvas?.focus({preventScroll:true});
    else legacy.querySelector('#game-close:not([hidden]), #game-options button')?.focus({preventScroll:true});
  }
  function show(id,title,html,handler,back=close){
    inputReset();screen=id;setPaused(true);root.classList.add('ncx-overlay-open');
    modal.show(title,html,back,id);
    modal.content.onclick=e=>{
      const action=e.target.closest('[data-action]')?.dataset.action;
      if(action)handler?.(action);
    };
    modal.content.oninput=null;
  }
  function openAlbum(){
    const album=albums?.nearby();
    if(!album)return false;
    show('album',album.title,'<figure class="ncx-album"><img decoding="async" alt=""></figure>');
    const img=modal.content.querySelector('img');
    img.alt='Ảnh dán trên '+album.title.toLowerCase();
    img.src=albumImage(album.start);
    return true;
  }
  walker.setExtraInteraction(openAlbum);
  function panel(id){
    if(game?.modal&&!['journal','restart','menu'].includes(id)&&!screen)return;
    if(exploration){
      if(root.classList.contains('ncx-photo'))photo(false);
      if(id==='pause'){
        show(id,'Tạm dừng · Khám phá',`<div class="ncx-pause-actions">${[
          ['Tiếp tục','resume','play','primary'],['Thời gian','time','settings'],['Về cổng','reset-position','reset'],
          ['Cài đặt','settings','settings'],['Về menu chính','explore-menu','back'],
        ].map(args=>button(...args)).join('')}</div>`,action=>action==='resume'?close():panel(action));
        return;
      }
      if(id==='explore-menu'){location.assign('../game/');return;}
      if(id==='reset-position'){close();exploration.reset();return;}
      if(id==='time'){timePanel();return;}
      if(!['map','settings'].includes(id))return;
    }
    switch(id){
      case 'pause':
        show(id,'Tạm dừng','<div class="ncx-pause-goal"><small>Nhiệm vụ hiện tại</small><strong data-pause-goal></strong></div><div class="ncx-pause-actions">'+[
          ['Tiếp tục','resume','play','primary'],['Cài đặt','settings','settings'],['Hướng dẫn','help','help'],
          ['Nhật ký','journal','mission'],['Đổi thiết bị','device','controls'],['Chọn model Nam','forms','target'],
          ['Chơi lại','restart','reset'],['Về menu chính','menu','back'],
        ].map(args=>button(...args)).join('')+'</div>',action=>action==='resume'?close():panel(action));
        changeText(modal.content.querySelector('[data-pause-goal]'),document.querySelector('#game-objective').textContent);break;
      case 'settings':
        screen=id;settingsView(modal,settings,configure,()=>panel('pause'));break;
      case 'help':
        show(id,'Hướng dẫn',tutorialHelp(settings.device),null,()=>panel('pause'));break;
      case 'forms':
        show(id,'Chọn model Nam','<p data-form>Đang dùng '+(game.forms.find(([key])=>key===game.form)?.[1]??'')+'</p><div class="ncx-buttons">'+
          game.forms.map(([key,label])=>button(label,key,'target',key===game.form?'primary':'')).join('')+'</div>',async key=>{
          try{await game.changeForm(key);if(screen==='forms')panel('forms');}
          catch{if(screen==='forms')changeText(modal.content.querySelector('[data-form]'),'Không tải được model.');}
        },()=>panel('pause'));break;
      case 'device':
        show(id,'Chọn thiết bị',deviceCards(settings.device),device=>{
          const next={...settings,device};
          write(settingsKey,JSON.stringify(next));configure(next);panel('pause');
        },()=>panel('pause'));break;
      case 'restart':case 'menu':{
        const restart=id==='restart';
        const back=game.modal?close:()=>panel('pause');
        show(id,restart?'Chơi lại':'Về menu chính',
          '<p>'+(restart?'Lượt mới sẽ thay tiến độ đang dùng. Một bản sao được lưu trên thiết bị.':'Quay về menu. Tiến độ được lưu ở điểm kiểm tra gần nhất.')+'</p>'+
          '<p data-confirm-status role="status"></p><div class="ncx-buttons">'+button('Quay lại','cancel','back')+
          button(restart?'Chơi lại':'Về menu','confirm',restart?'reset':'back','primary')+'</div>',action=>{
          if(action==='cancel'){back();return;}
          if(action!=='confirm')return;
          if(restart){
            panel('restart-difficulty');
          }else location.assign('../game/');
        },back);break;
      }
      case 'restart-difficulty':
        show(id,'Chọn độ khó',difficultyCards(settings.difficulty)+'<p data-confirm-status role="status"></p>',difficulty=>{
            const old=read(saveKey);
            if(old&&!write(saveKey+'.backup.phase01',old)){
              changeText(modal.content.querySelector('[data-confirm-status]'),'Không thể sao lưu. Tiến độ hiện tại vẫn còn.');return;
            }
            const next={...settings,difficulty};
            write(settingsKey,JSON.stringify(next));configure(next);
            close();game.begin(false);
        },()=>panel('restart'));break;
      case 'journal':{
        const s=game.state;
        show(id,'Sổ tay điều tra',`<div class="ncx-journal"><section><h3>${icon('mission')} Nhiệm vụ chính</h3><ol>${chapters.map((label,i)=>`<li ${i+1===game.chapter?'aria-current="step"':''}><span>${i+1}. ${label}</span><small>${i+1<game.chapter||i+1===game.chapter&&s.ending&&s.director.ending!=='bad'?'Đã hoàn thành':i+1===game.chapter?'Đang thực hiện':'Chưa mở'}</small></li>`).join('')}</ol></section>
          <section><h3>${icon('evidence')} Hồ sơ và manh mối</h3><p>Ca đêm · ${game.sideGoal?.label??'Đã hoàn thành'}</p><p>Hồ sơ đã thu · ${s.bag.files??0}/4</p>
          <p>Hậu cần ngày hội · ${s.solved.festivalCache?'Đã mở hộp':festivalProgress(s)+'/3 phiếu'} · Hộp ở gian sau nhà đa năng</p>
          <p>Máy chiếu nhà đa năng · ${s.solved.projector?'Đã sửa':'Cần dây nối, cầu chì và sổ vận hành'}</p><div data-documents></div>
          <details><summary data-field-progress></summary><div class="ncx-investigation-list" data-field-list></div></details>
          <details><summary data-evidence-progress></summary><div class="ncx-investigation-list" data-evidence-list></div></details>
          <details><summary>Khu vực đã khám phá</summary><ul data-areas></ul></details></section></div>`,id=>{
          const doc=s.documents?.[id];
          if(!doc||typeof doc.title!=='string'||typeof doc.text!=='string')return;
          show('document',doc.title,'<p class="ncx-document" data-page></p>',null,()=>panel('journal'));
          changeText(modal.content.querySelector('[data-page]'),doc.text);
        });
        const list=modal.content.querySelector('[data-documents]');
        for(const [id,doc] of Object.entries(s.documents??{})){
          if(typeof doc?.title!=='string')continue;
          const el=document.createElement('button');el.type='button';el.dataset.action=id;el.append(document.createTextNode(doc.title));list.append(el);
        }
        if(!list.children.length)list.textContent='Tài liệu đã đọc sẽ xuất hiện ở đây.';
        const field=game.investigation;
        changeText(modal.content.querySelector('[data-field-progress]'),'Puzzle · '+field.solved+'/'+field.total+' · Ví '+VND(field.wallet));
        changeText(modal.content.querySelector('[data-evidence-progress]'),'Chứng cứ · '+field.evidence.length+'/36');
        const fieldList=modal.content.querySelector('[data-field-list]');
        for(const entry of field.entries){
          const line=document.createElement('small');
          line.textContent=entry.id+' · '+entry.title+' · '+entry.area+(entry.done?' · Đã giải':entry.lock?' · '+entry.lock:entry.hint?' · Gợi ý '+entry.hint+'/3':' · Chưa hoàn thành');
          fieldList.append(line);
          if(entry.note){
            const detail=document.createElement('small');detail.className='ncx-investigation-note';
            detail.textContent=entry.note;fieldList.append(detail);
          }
        }
        const evidenceList=modal.content.querySelector('[data-evidence-list]');
        for(const entry of field.evidence){
          const control=document.createElement('button');control.type='button';control.dataset.action=entry.id;
          control.textContent=entry.id+' · '+entry.category+' · '+entry.title;evidenceList.append(control);
        }
        if(!evidenceList.children.length)evidenceList.textContent='Chưa ghi nhận chứng cứ.';
        const explored=modal.content.querySelector('[data-areas]');
        for(const name of field.explored){
          const line=document.createElement('li');line.textContent=name;explored.append(line);
        }
        break;
      }
      case 'inventory':renderInventory();break;
      case 'map':renderMap();break;
    }
  }
  function renderInventory(){
    const bag=Object.entries(game.state.bag).filter(([id,n])=>n>0&&Object.hasOwn(itemInfo,id));
    const kinds=['Thường','Nhiệm vụ','Chứng cứ'];
    if(!kinds.includes(category))category='';
    const visible=category?bag.filter(([id])=>bagSection(id)===category):bag;
    if(!visible.some(([id])=>id===selected))
      selected=visible.some(([id])=>id===game.selectedItem)?game.selectedItem:visible[0]?.[0]??'';
    const {used,limit}=game.inventorySlots;
    const [image,kind,desc,use]=itemInfo[selected]??[];
    const batteryFull=['battery','batteryPack'].includes(selected)&&game.state.battery>=100;
    const categories=['',...kinds].map((name,i)=>`<button type="button" aria-pressed="${name===category}" data-action="filter:${i}">${name||'Tất cả'}</button>`).join('');
    show('inventory','Túi đồ',`<p>Ngăn thường ${used}/${limit} ô · Ví ${VND(game.investigation.wallet)}</p><nav class="ncx-item-filters" aria-label="Danh mục vật phẩm">${categories}</nav>
      <div class="ncx-inventory"><div class="ncx-inventory-grid">${visible.map(([id,n])=>
      `<button type="button" aria-pressed="${id===selected}" data-action="select:${id}">${icon(itemInfo[id][0])}<span>${itemName(id)}</span><small>×${n}</small></button>`).join('')}</div>
      ${selected?`<section class="ncx-item-detail"><div class="ncx-item-art" aria-hidden="true">${icon(image)}</div><div class="ncx-item-description">
      <small>${kind} · ×${game.state.bag[selected]}</small><h3>${itemName(selected)}</h3><p>${desc}</p>
      ${batteryFull?'<p>Đèn pin đang đầy.</p>':use?button(use,'use','check','primary'):''}<p data-item-feedback role="status" hidden></p></div></section>`:'<p>Ngăn này đang trống.</p>'}</div>`,action=>{
        if(action.startsWith('filter:')){category=['',...kinds][Number(action.slice(7))];renderInventory();return;}
        if(action.startsWith('select:')){selected=action.slice(7);game.selectItem(selected);renderInventory();return;}
        if(action==='use'){
          if(game.useItem(selected)){close();return;}
          const feedback=modal.content.querySelector('[data-item-feedback]');
          changeText(feedback,document.querySelector('#game-status').textContent);
          feedback.hidden=false;
        }
      });
  }
  function timePanel(){
    const moments=[['Sáng',8],['Trưa',12],['Chiều',16],['Hoàng hôn',17.8],['Đêm',22]];
    const clockLabel=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
    const minutes=Math.min(1439,Math.floor(exploration.time*60+.01));
    show('time','Ánh sáng khuôn viên',`<div class="ncx-time">
      <div class="ncx-buttons">${moments.map(([label,hour])=>button(label,String(hour))).join('')}</div>
      <label class="ncx-field"><span>Giờ trong game <output>${clockLabel(minutes)}</output></span>
      <input type="range" aria-label="Giờ trong game" min="0" max="1439" value="${minutes}"></label>
      <label class="ncx-field">Chu kỳ tự động <input type="checkbox" name="cycle" ${exploration.cycling?'checked':''}></label>
      <label class="ncx-field">Tốc độ <select name="speed">${[.5,1,2,4].map(n=>`<option ${n===exploration.speed?'selected':''} value="${n}">${n}×</option>`).join('')}</select></label>
      <label class="ncx-field">Nguồn điện <select name="power">${[['normal','Bình thường'],['partial','Mất điện Nhà A'],['blackout','Mất điện toàn trường']].map(([id,label])=>`<option value="${id}" ${id===exploration.power?'selected':''}>${label}</option>`).join('')}</select></label>
      ${button('Trở lại tham quan','resume','play','primary')}</div>`,action=>{
        if(action==='resume'){close();return;}
        exploration.setCycle(false);exploration.setTime(Number(action));timePanel();
      });
    modal.content.oninput=e=>{
      const input=e.target;
      if(input.type==='range'){
        exploration.setCycle(false);modal.content.querySelector('[name="cycle"]').checked=false;
        exploration.setTime(Number(input.value)/60);
        changeText(modal.content.querySelector('output'),clockLabel(Number(input.value)));
      }else if(input.name==='cycle')exploration.setCycle(input.checked);
      else if(input.name==='speed')exploration.setSpeed(Number(input.value));
      else if(input.name==='power')exploration.setPower(input.value);
    };
  }
  function renderMap(){
    const floor=floorFor(rooms,walker.position);
    const state=game?.state??{solved:{},bag:{}},stations=game?.stations;
    const festival=state.solved.festivalCache?null:festivalNotes.find(([id])=>!state.documents?.[id])?.[0]??'festival-cache';
    const projector=state.solved.projector?null:!state.documents?.['projection-note']?'projection-note'
      :!state.bag.projectorCable?'projectorCable':!state.bag.projectorFuse?'projectorFuse':'projector-console';
    show('map','Bản đồ THPT Nguyễn Trãi',`<div class="ncx-map-tools"><label>Tầng <select aria-label="Tầng">${[1,2,3].map(i=>`<option ${i===floor?'selected':''}>${i}</option>`).join('')}</select></label>
      ${exploration?'':`<label>Theo dõi <select aria-label="Theo dõi nhiệm vụ"><option value="main">Nhiệm vụ chính</option>
      ${festival?'<option value="festival">Hậu cần ngày hội</option>':''}
      ${projector?'<option value="projector">Máy chiếu nhà đa năng</option>':''}</select></label>`}
      ${iconButton('Phóng to','plus','target')}${button('Thu nhỏ','minus')}${button('Đặt lại','reset','reset')}
      <p data-map-target aria-live="polite"></p></div>
      <div class="ncx-map-wrap" tabindex="0" aria-label="Kéo hoặc dùng phím mũi tên để di chuyển bản đồ"></div>
      <ul class="ncx-map-legend"><li><i data-key="north"></i>Bắc ↑</li><li><i data-key="player"></i>Vị trí của An</li><li><i data-key="goal"></i>Mục tiêu hiện tại</li><li><i data-key="building"></i>Công trình</li><li><i data-key="path"></i>Lối đi</li><li><i data-key="water"></i>Mặt nước</li></ul>`,action=>{
        if(action==='plus')full.scale(.5);
        if(action==='minus')full.scale(-.5);
        if(action==='reset')full.reset();
      });
    const wrap=modal.content.querySelector('.ncx-map-wrap');
    const full=createCampusMap(wrap,layout,rooms);
    full.setFloor(floor);
    const floorSelect=modal.content.querySelector('[aria-label="Tầng"]');
    const showTarget=(station,focusFloor=false)=>{
      const target=station?.position;
      if(focusFloor&&target){
        const targetFloor=Math.max(1,Math.min(3,Math.round(target.y/3.6)+1));
        floorSelect.value=targetFloor;
        full.setFloor(targetFloor);
      }
      full.update(walker.position,walker.yaw,target,floor);
      changeText(modal.content.querySelector('[data-map-target]'),station?.label??'Đã hoàn thành mục tiêu.');
    };
    const main=state.ending?null:game?.goal;
    showTarget(main);
    if(exploration)modal.content.querySelector('[data-map-target]').hidden=true;
    floorSelect.onchange=e=>full.setFloor(Number(e.target.value));
    const track=modal.content.querySelector('[aria-label="Theo dõi nhiệm vụ"]');
    if(track)track.onchange=e=>{
      showTarget(e.target.value==='main'?main:stations.get(e.target.value==='festival'?festival:projector),true);
    };
    wrap.onkeydown=e=>{
      const delta={ArrowUp:[0,-16],ArrowDown:[0,16],ArrowLeft:[-16,0],ArrowRight:[16,0]}[e.code];
      if(delta){e.preventDefault();full.pan(...delta);}
    };
  }
  const tutorialCard=document.createElement('aside');
  tutorialCard.className='ncx-context-tutorial';
  tutorialCard.setAttribute('role','status');
  tutorialCard.hidden=true;
  root.append(tutorialCard);
  let tutorialUntil=0,tutorialCheckAt=0;
  function tutorial(time){
    tutorialCard.hidden=!settings.tutorials||time>=tutorialUntil||Boolean(screen);
    if(!settings.tutorials||screen||!game.active||time<tutorialUntil||time<tutorialCheckAt)return;
    tutorialCheckAt=time+.8;
    const seen=seenTutorials(),data=game.state;
    const topic=Object.entries({drill:!!data.drill,teacher:game.inTeacherQuiz||game.detentionSeconds>0,
      power:!map.power.online,hide:game.hiding,sprint:walker.sprinting,
      light:!!data.read.flashlightFound,evidence:Object.keys(data.investigation.evidence).length>0,
      puzzle:game.inPuzzle,
      items:Object.keys(data.bag).length>0,move:true}).find(([id,show])=>show&&!seen.has(id));
    if(!topic)return;
    const [id,title,description]=tutorialTopics(settings.device).find(([id])=>id===topic[0]);
    tutorialCard.replaceChildren();
    const heading=document.createElement('strong');heading.textContent=title;
    tutorialCard.append(heading,document.createTextNode(description));
    tutorialUntil=time+7;tutorialCard.hidden=false;
    markTutorial(seen,id);
  }
  function update(time,fps){
    if(time-lastUpdate<.16)return;
    lastUpdate=time;
    const floor=floorFor(rooms,walker.position);
    const threat=game?.pursuitMarker;
    mini.update(walker.position,walker.yaw,game?.state.ending?null:game?.goal?.position,floor,threat);
    query('.ncx-minimap').classList.toggle('under-pursuit',Boolean(threat&&game.chasing));
    changeText(query('[data-floor]'),'Tầng '+floor);
    if(exploration){
      const p=walker.position;
      const zone=layout.zones.find(({id,footprint:f})=>id!=='campus.perimeter'&&f?.length===4&&p.x>=f[0]&&p.z>=f[1]&&p.x<=f[2]&&p.z<=f[3]);
      changeText(query('[data-objective]'),zone?.label??'Khuôn viên trường');
      const door=walker.doorTarget(),label=door?(map.isDoorLocked(door.id)?'Cổng đã khóa':'Tương tác cửa'):'';
      showInteraction(albums?.nearby()?.title??label);
      paintRound(query('[data-round="flashlight"]'),isFlashOn()?'active':'normal');
      const hint=exploration.takeFeedback();
      if(hint){toastText=time+2;changeText(query('.ncx-toast'),hint);}
      query('.ncx-toast').hidden=!(time<toastText);
      updateFps(time,fps);
      return;
    }
    tutorial(time);
    const countdown=query('.ncx-detained');
    const remaining=game.detentionSeconds;
    countdown.hidden=!remaining;
    if(remaining)changeText(countdown,'Giữ lại · '+remaining+' giây');
    const awareness=query('.ncx-awareness');
    awareness.value=game.awareness;
    awareness.hidden=awareness.value===0;
    changeText(query('[data-objective]'),document.querySelector('#game-objective').textContent);
    if(missionPhase!==game.chapter){
      missionPhase=game.chapter;
      const card=query('.ncx-mission');
      if(!settings.reduced&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        card.animate([{transform:'translateY(-5px)',opacity:.4},{transform:'translateY(0)',opacity:1}],{duration:230,easing:'ease-out'});
    }
    const hint=settings.hints?document.querySelector('#game-direction').textContent:'';
    root.classList.toggle('ncx-chased',Boolean(threat&&game.chasing));
    changeText(query('.ncx-wallet span'),VND(game.state.investigation.wallet));
    changeText(query('[data-guidance]'),[hint,threat?(game.chasing?'Nam đang truy đuổi':'Nam ở gần'):game.alert>=3?'Nam · '+game.alert+'/5 · '+game.alertLabel:''].filter(Boolean).join(' · '));
    const batteryHud=query('.ncx-battery:not(.ncx-stamina)');
    changeText(batteryHud.querySelector('span'),game.batterySwapLeft?'Thay pin · '+game.batterySwapLeft.toFixed(1)+'s'
      :isFlashOn()&&game.reserveLight?'Đèn dự phòng':Math.ceil(game.state.battery)+'%');
    batteryHud.querySelector('progress').value=game.state.battery;
    batteryHud.dataset.state=game.state.battery<10?'low':'ready';
    const stamina=query('.ncx-stamina');
    stamina.querySelector('progress').value=walker.stamina;
    changeText(stamina.querySelector('span'),walker.exhausted?'Kiệt sức':Math.ceil(walker.stamina)+'%');
    stamina.dataset.state=walker.exhausted?'exhausted':walker.stamina<25?'low':walker.sprinting?'running':walker.stamina<100?'recovering':'ready';
    const runControl=query('[data-round="run"]');
    runControl.classList.toggle('exhausted',walker.exhausted);
    if(settings.sprint==='toggle')paintRound(runControl,walker.runRequested?'active':'normal');
    root.classList.toggle('ncx-hiding',game.hiding);
    showInteraction(game.hiding||walker.blocked?game.prompt:game.stationPrompt||albums?.nearby()?.title||game.prompt);
    paintRound(query('[data-round="flashlight"]'),isFlashOn()?'active':game.canFlash()?'normal':'disabled');
    const status=document.querySelector('#game-status').textContent;
    if(status!==toastText){
      toastText=status;
      const toast=query('.ncx-toast');
      toast.hidden=!settings.notices||!status||status.startsWith('E ·');
      changeText(toast,toast.hidden?'':status);
    }
    updateFps(time,fps);
    const quick=query('.ncx-quick'),keys=quickOrder.filter(id=>game.state.bag[id]>0);
    const sig=game.selectedItem+'|'+keys.map(id=>id+':'+game.state.bag[id]).join(',');
    if(quick.dataset.sig!==sig){
      quick.dataset.sig=sig;
      quick.innerHTML=keys.map(id=>`<button class="ncx-icon-button" type="button" data-action="item:${id}" aria-label="${itemName(id)} × ${game.state.bag[id]}" aria-pressed="${id===game.selectedItem}">${icon(itemInfo[id][0])}<small aria-hidden="true">${game.state.bag[id]}</small></button>`).join('');
    }
    if((game.modal||screen)&&(joy!==null||runPointer!==null))inputReset();
  }
  function showInteraction(label){
    const prompt=query('.ncx-context'),action=query('[data-round="interact"]');
    const actionIcon=/^nhặt/i.test(label)?'pickup':/cửa|cổng/i.test(label)?'door':/tủ ẩn|ra khỏi tủ/i.test(label)?'hide':'interact';
    if(action.dataset.icon!==actionIcon){
      action.dataset.icon=actionIcon;
      action.querySelector('img').src=svg(actionIcon);
      prompt.querySelector('img').src=svg(actionIcon);
    }
    query('.ncx-reticle').classList.toggle('ready',Boolean(label));
    prompt.hidden=!label;
    action.setAttribute('aria-disabled',String(!label));
    action.hidden=!label;
    changeText(prompt.querySelector('span'),(deviceFor(settings.device)==='pc'?'E · ':'')+label);
  }
  function updateFps(time,fps){
    const fpsBox=query('.ncx-fps');
    fpsBox.hidden=!settings.fpsDisplay;
    if(settings.fpsDisplay&&time-lastFps>=.5){lastFps=time;changeText(fpsBox,fps>0?Math.round(fps)+' FPS':'FPS —');}
  }
  function paintRound(el,state){
    if(el.dataset.state===state)return;
    el.dataset.state=state;
    if(el.dataset.round==='flashlight')el.setAttribute('aria-pressed',String(state==='active'));
    el.disabled=state==='disabled';
  }
  function steer(e){
    if(e.pointerId!==joy||walker.blocked)return;
    const r=base.getBoundingClientRect(),radius=r.width*.32;
    const dx=(e.clientX-r.left-r.width/2)/radius,dz=(e.clientY-r.top-r.height/2)/radius;
    const len=Math.hypot(dx,dz),strength=Math.max(0,Math.min(1,(len-.12)/.88));
    const x=len?dx/len*strength:0,z=len?dz/len*strength:0;
    walker.steer(x,z);thumb.style.transform=`translate(${x*radius}px,${z*radius}px)`;
  }
  base.onpointerdown=e=>{if(e.button!==0||joy!==null||walker.blocked)return;joy=e.pointerId;base.classList.add('held');base.setPointerCapture(joy);steer(e);};
  base.onpointermove=steer;
  base.onpointerup=base.onpointercancel=base.onlostpointercapture=e=>{
    if(e.pointerId!==joy)return;
    joy=null;thumb.style.transform='';base.classList.remove('held');walker.steer(0,0);
  };
  const run=query('[data-round="run"]');
  run.onpointerdown=e=>{
    if(e.button!==0||walker.blocked||runPointer!==null)return;
    runPointer=e.pointerId;run.setPointerCapture(runPointer);walker.sprint(true);
    paintRound(run,settings.sprint==='toggle'?(walker.runRequested?'active':'normal'):'pressed');
  };
  run.onpointerup=run.onpointercancel=run.onlostpointercapture=e=>{
    if(runPointer!==e.pointerId)return;
    runPointer=null;walker.sprint(false);
    if(settings.sprint!=='toggle')paintRound(run,'normal');
  };
  root.addEventListener('click',e=>{
    if(e.target.closest('dialog')||walker.blocked&&!e.target.closest('[data-action="pause"],[data-action="interact"],[data-round="interact"]'))return;
    const action=e.target.closest('[data-action],[data-round]')?.dataset;
    const id=action?.action??action?.round;
    if(exploration&&id==='photo')photo(true);
    else if(exploration&&id==='restore-hud')photo(false);
    else if(id==='flashlight')setFlash(!isFlashOn());
    else if(id==='interact')walker.openDoor();
    else if(id?.startsWith('item:')){selected=id.slice(5);game.selectItem(selected);category='';panel('inventory');}
    else if(id)panel(id);
  });
  if(game)addEventListener('keydown',event=>{
    if(!game.active||screen||game.modal||walker.blocked||event.altKey||event.ctrlKey||event.metaKey||event.repeat
        ||/^(INPUT|SELECT|TEXTAREA)$/.test(event.target?.tagName??''))return;
    if(!/^Digit[1-9]$/.test(event.code))return;
    const id=quickOrder.filter(item=>game.state.bag[item]>0)[Number(event.code.slice(5))-1];
    if(!id)return;
    event.preventDefault();
    if(game.selectedItem===id)game.useItem(id);
    else game.selectItem(id);
  });
  canvas?.setAttribute('tabindex','-1');
  addEventListener('blur',inputReset);
  addEventListener('orientationchange',inputReset);
  addEventListener('ncx-app-paused',inputReset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)inputReset();});
  let locked=false;
  document.addEventListener('pointerlockchange',()=>{
    const wasLocked=locked;
    locked=document.pointerLockElement===canvas;
    if(wasLocked&&!locked&&!walker.blocked)panel('pause');
  });
  if(exploration){
    exploration.connectUI(()=>panel('pause'));
    addEventListener('keydown',e=>{
      if(e.repeat||screen||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.code==='KeyH')photo(!root.classList.contains('ncx-photo'));
      if(e.code==='KeyM')panel('map');
      if(e.code==='KeyT')panel('time');
    });
  }else game.connectUI(panel);
  configure(settings);
  return {update};
}
