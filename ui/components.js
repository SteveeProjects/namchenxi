import {defaults,deviceFor,graphicsPresets,groups,presetSettings,settingsKey,validateSettings,write} from './settings.js';
export const svg=id=>new URL('./assets/icons/'+id+'.svg',import.meta.url).href;
export function icon(id){return `<img class="ncx-icon" src="${svg(id)}" alt="" aria-hidden="true">`;}
export function button(label,id,iconId='',kind=''){
  return `<button type="button" class="ncx-button ${kind}" data-action="${id}">${iconId?icon(iconId):''}<span>${label}</span></button>`;
}
export function iconButton(label,id,iconId){
  return `<button type="button" class="ncx-icon-button" data-action="${id}" aria-label="${label}" title="${label}">${icon(iconId)}</button>`;
}
export function graphicsPresetButtons(settings){
  const active=settings.graphicsCustom?'':Object.entries(graphicsPresets).find(([,preset])=>
    preset.quality===settings.quality&&preset.chunkRadius===settings.chunkRadius&&
    preset.shadows===settings.shadows&&preset.foliage===settings.foliage)?.[0]??'';
  return `<div class="ncx-preset-row" role="group" aria-label="Thiết lập đồ họa nhanh">${Object.entries(graphicsPresets).map(([id,preset])=>
    `<button type="button" data-preset="${id}" aria-pressed="${id===active}"><strong>${preset.label}</strong><small>${preset.resolution}% · ${preset.shadows?'Có bóng':'Tắt bóng'}</small></button>`).join('')}</div>`;
}
export const sectionList=entries=>entries.map(([h,p])=>`<section class="ncx-text"><h3>${h}</h3><p>${p}</p></section>`).join('');
export function bodyDialog(root){
  const dialog=document.createElement('dialog');
  dialog.className='ncx-dialog ncx';
  dialog.innerHTML='<div class="ncx-sheet"><header><h2></h2><button type="button" class="ncx-icon-button" aria-label="Đóng">'+icon('close')+'</button></header><div class="ncx-dialog-body"></div></div>';
  const title=dialog.querySelector('h2'),content=dialog.querySelector('.ncx-dialog-body');
  const close=dialog.querySelector('header button');
  title.id='ncx-modal-title';dialog.setAttribute('aria-labelledby',title.id);
  root.append(dialog);
  let onClose=()=>dialog.close();
  close.onclick=()=>onClose?.();
  dialog.addEventListener('cancel',e=>{e.preventDefault();onClose?.();});
  return {
    dialog,content,
    show(name,html,handler=()=>dialog.close(),screen='standard'){
      dialog.dataset.screen=screen;
      onClose=handler;close.hidden=!handler;
      title.textContent=name;content.innerHTML=html;
      if(!dialog.open)dialog.showModal();
      content.querySelector('button:not(:disabled), input, select')?.focus({preventScroll:true});
    },
    close(){dialog.close();}
  };
}
export function difficultyCards(selected){
  const choices=[
    ['easy','Dễ','AI phản ứng chậm hơn, nhiều tài nguyên hơn.'],
    ['normal','Bình thường','Cân bằng giữa khám phá và truy đuổi.'],
    ['hard','Khó','Nam đoán đường xa hơn và tìm kiếm lâu hơn.'],
    ['expert','Chuyên gia','Tuần tra đổi tuyến nhanh, tài nguyên hạn chế.'],
  ];
  return '<div class="ncx-mode-cards">'+choices.map(([id,title,description])=>
    `<button type="button" data-action="${id}" data-difficulty="${id}" class="ncx-mode-card" aria-pressed="${selected===id}"><strong>${title}</strong><span>${description}</span></button>`).join('')+'</div>';
}

export function deviceCards(choice){
  const cards=[
    ['mobile','Điện thoại','phone','Joystick di chuyển · Vuốt để nhìn'],
    ['pc','Máy tính','graphics','WASD di chuyển · Chuột để nhìn'],
  ];
  return `<div class="ncx-device-grid">${cards.map(([id,label,asset,description])=>`<button type="button" data-action="${id}" aria-pressed="${choice===id}" aria-label="${label}" aria-describedby="ncx-device-${id}">
    <span class="ncx-device-diagram" aria-hidden="true">${icon(asset)}<span>${id==='pc'?'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>':'<i></i><i></i>'}</span></span>
    <strong>${label}</strong><small id="ncx-device-${id}">${description}</small>
  </button>`).join('')}</div><div class="ncx-buttons">${button('Tự nhận diện','auto','controls',choice==='auto'?'primary':'')}</div>`;
}
export function useStyle(settings,root=document.documentElement){
  root.style.setProperty('--ncx-text-scale',settings.textSize/100);
  root.style.setProperty('--ncx-hud-opacity',settings.opacity/100);
  root.style.setProperty('--ncx-joy-scale',settings.joystick/100);
  root.style.setProperty('--ncx-buttons-scale',settings.buttons/100);
  root.style.setProperty('--ncx-minimap-scale',settings.minimapSize/100);
  root.style.setProperty('--ncx-action-gap',settings.hudGap+'px');
  root.classList.toggle('ncx-left-hand',settings.actionSide==='left');
  for(const [letter,control,size] of [['r','run','runSize'],['f','flashlight','flashSize'],['i','interact','interactSize']]){
    const slot=settings.actionOrder.indexOf(letter);
    root.style.setProperty('--'+control+'-col',slot===0?1:2);
    root.style.setProperty('--'+control+'-row',slot===2?1:2);
    root.style.setProperty('--'+control+'-scale',settings[size]/100);
  }
  root.classList.toggle('ncx-reduced',settings.reduced);
  root.classList.toggle('ncx-mobile',deviceFor(settings.device)==='mobile');
}
export function settingsView(modal,settings,apply,back){
  let draft={...settings},tab=0;
  const fieldsById=new Map(groups.flatMap(([, , fields])=>fields.map(field=>[field[0],field])));
  const tabsConfig=[
    ['mission','Game',['difficulty','tutorials','hints','subtitles','textSize','reduced'],['inventorySlots','notices']],
    ['graphics','Đồ họa',['resolution','textureDetail','shadowQuality','distanceDetail'],['quality','chunkRadius','foliage','brightness']],
    ['audio','Âm thanh',['master','music','sfx','voice'],['gameplayMusic','chaseMusic','footsteps','environment','uiSound','spatialAudio','audioDucking','mute']],
    ['controls','Điều khiển',['device','sensitivity','sprint','hudPreset','joystick','buttons'],['invert','sensitivityY','fov','actionSide','opacity','runSize','flashSize','interactSize','actionOrder','hudGap','minimapSize']],
    ['performance','FPS',['frameLimit','adaptive','fpsDisplay'],[]],
  ];
  fieldsById.set('tutorials',['tutorials','Gợi ý làm quen']);
  const tabIcons={display:'graphics',performance:'stamina',hud:'controls',mission:'mission'};
  const hudProfiles={default:{},small:{joystick:82,buttons:88,hudGap:5},large:{joystick:118,buttons:116,hudGap:11},left:{actionSide:'left'}};
  const hudPreview=()=>`<div class="ncx-hud-editor" aria-label="Xem trước bố trí HUD">
    <div class="ncx-hud-demo-stick" aria-hidden="true"></div><div class="ncx-hud-demo-actions">${[...draft.actionOrder].map(id=>{
      const [label,name]=({r:['Chạy','run'],f:['Đèn','flashlight'],i:['Tương tác','interact']})[id];
      return `<button type="button" data-hud-slot="${id}" title="${label}" aria-label="${label}">${icon(name)}</button>`;
    }).join('')}</div></div><p class="ncx-graphics-note">Kéo giữa các nút trong khung để đổi chỗ. Cũng có thể chọn thứ tự bằng danh sách.</p>`;
  const units={resolution:'%',chunkRadius:' vùng',brightness:'%',master:'%',sfx:'%',sensitivity:'%',fov:'°',joystick:'%',opacity:'%',buttons:'%',textSize:'%'};
  function render(focusTab=false){
    const tabs=tabsConfig.map(([id,label],i)=>`<button type="button" role="tab" id="ncx-tab-${i}" aria-selected="${tab===i}" aria-controls="ncx-settings-fields" data-tab="${i}">${icon(tabIcons[id]??id)}${label}</button>`).join('');
    const [group,,basic,advanced]=tabsConfig[tab];
    const renderFields=ids=>ids.map(key=>{
      const [id,label,domain]=fieldsById.get(key);
      let input;
      if(Array.isArray(domain))input=`<span class="ncx-slider"><input type="range" name="${id}" min="${domain[0]}" max="${domain[1]}" value="${draft[id]}"><output data-unit="${units[id]??''}">${draft[id]}${units[id]??''}</output></span>`;
      else if(domain)input=`<select name="${id}">${Object.entries(domain).filter(([value])=>id!=='frameLimit'||['30','45','60','90','120','max',draft.frameLimit].includes(value)).map(([v,label])=>`<option value="${v}" ${draft[id]===v?'selected':''}>${id==='frameLimit'&&v==='max'?'Không giới hạn':label}</option>`).join('')}</select>`;
      else input=`<input type="checkbox" name="${id}" ${draft[id]?'checked':''}>`;
      return `<label class="ncx-field"><span>${label}</span>${input}</label>`;
    }).join('');
    const quality=group==='graphics'?`<section class="ncx-quality-panel"><header><strong>Cấu hình đồ họa</strong>
      <span data-quality-name>${draft.graphicsCustom?'Tự phối':'Cài sẵn'}</span></header>${graphicsPresetButtons(draft)}</section>`:'';
    modal.show('Cài đặt',`<div class="ncx-settings"><nav role="tablist" aria-label="Nhóm cài đặt">${tabs}</nav><div id="ncx-settings-fields" role="tabpanel" aria-labelledby="ncx-tab-${tab}">
      ${quality}${renderFields(basic)}
      ${group==='mission'?button('Đặt lại hướng dẫn','reset-tutorials','reset'):''}
      ${advanced.length?`<details class="ncx-settings-advanced"><summary>Nâng cao</summary>${group==='controls'?hudPreview():''}${renderFields(advanced)}${group==='graphics'&&document.fullscreenEnabled?button('Toàn màn hình','fullscreen','graphics'):''}</details>`:''}
      </div></div>
      <p role="status" data-settings-status></p><footer class="ncx-buttons">${button('Mặc định','reset','reset')}${button('Hủy','cancel','back')}${button('Áp dụng','apply','check','primary')}</footer>`,back,'settings');
    const preview=modal.content.querySelector('.ncx-hud-editor');
    if(preview){
      useStyle(draft,preview);
      preview.addEventListener('pointerdown',e=>{
        const slot=e.target.closest('[data-hud-slot]');
        if(slot)slot.setPointerCapture(e.pointerId);
      });
      preview.addEventListener('pointerup',e=>{
        const from=e.target.closest('[data-hud-slot]')?.dataset.hudSlot;
        const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hud-slot]')?.dataset.hudSlot;
        if(from&&to&&from!==to){
          draft.actionOrder=[...draft.actionOrder].map(c=>c===from?to:c===to?from:c).join('');
          draft.hudPreset='custom';render();
        }
      });
    }
    modal.content.oninput=e=>{
      const {name,type,value,checked}=e.target;
      if(!Object.hasOwn(defaults,name))return;
      draft[name]=type==='checkbox'?checked:type==='range'?Number(value):value;
      if(group==='graphics'){
        draft.graphicsCustom=true;
        modal.content.querySelector('[data-quality-name]').textContent='Tự phối';
        modal.content.querySelectorAll('[data-preset]').forEach(button=>button.setAttribute('aria-pressed','false'));
      }
      if(name==='music'){draft.gameplayMusic=Math.round(draft.music*.80);draft.chaseMusic=Math.min(100,Math.round(draft.music*1.1));}
      if(name==='sfx'){draft.environment=Math.round(draft.sfx*.65);draft.footsteps=Math.round(draft.sfx*.82);}

      if(type==='range'){const meter=e.target.nextElementSibling;meter.value=value+meter.dataset.unit;}
      if(name==='hudPreset'&&value!=='custom'){
        const keys=['actionSide','actionOrder','joystick','buttons','runSize','flashSize','interactSize','hudGap','minimapSize','opacity'];
        for(const key of keys)draft[key]=hudProfiles[value]?.[key]??defaults[key];
        render();return;
      }
      if(group==='controls'&&['actionSide','actionOrder','joystick','buttons','runSize','flashSize','interactSize','hudGap','minimapSize','opacity'].includes(name)){
        draft.hudPreset='custom';modal.content.querySelector('[name="hudPreset"]').value='custom';
        if(name==='actionOrder'){render();return;}
        useStyle(draft,preview);
      }
    };
    modal.content.onclick=e=>{
      const preset=e.target.closest('[data-preset]');
      if(preset){draft=presetSettings(draft,preset.dataset.preset);render();return;}
      const tabButton=e.target.closest('[data-tab]');
      if(tabButton){tab=Number(tabButton.dataset.tab);render(true);return;}
      switch(e.target.closest('[data-action]')?.dataset.action){
        case 'fullscreen':{
          const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
          change.catch(()=>{modal.content.querySelector('[data-settings-status]').textContent='Trình duyệt chưa cho phép toàn màn hình.';});
          break;
        }
        case 'cancel':back();break;
        case 'reset-tutorials':write('ncx.tutorial.seen','[]');modal.content.querySelector('[data-settings-status]').textContent='Đã đặt lại hướng dẫn.';break;
        case 'reset':draft={...defaults};render();break;
        case 'apply':{
          const value=validateSettings(draft);
          if(!write(settingsKey,JSON.stringify(value))){
            modal.content.querySelector('[data-settings-status]').textContent='Không lưu được cài đặt vào bộ nhớ trình duyệt.';
            return;
          }
          apply(value);back();break;
        }
      }
    };
    if(focusTab)modal.content.querySelector('[aria-selected="true"]').focus();
  }
  render();
}
