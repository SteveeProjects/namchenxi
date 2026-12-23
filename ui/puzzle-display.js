// Presentation reads the current puzzle state. The existing callbacks own validation.
export function paintPuzzle(display,presentation){
  display.replaceChildren();
  const {kind,instrument}=presentation;
  display.hidden=!instrument;
  if(!instrument)return;
  if(instrument.format==='investigation'){paintInvestigation(display,instrument);return;}
  switch(kind){
    case 'circuit':{
      const {branches,active,fuse,value,unit}=instrument;
      const wiring=document.createElement('div');
      wiring.className='puzzle-wiring';
      for(const [i,name] of branches.entries()){
        const branch=document.createElement('span');
        branch.dataset.lit=String(Boolean(active[i]));
        branch.textContent=name;wiring.append(branch);
      }
      const meter=document.createElement('strong');meter.className='puzzle-meter';
      meter.textContent=value===undefined?'RƠ-LE':value+' '+unit;
      if(fuse!==undefined){
        const slot=document.createElement('span');slot.className='puzzle-fuse';slot.dataset.lit=String(fuse);
        slot.textContent=fuse?'Có cầu chì':'Thiếu cầu chì';display.append(slot);
      }
      display.append(wiring,meter);break;
    }
    case 'audio':case 'sequence':{
      const signal=document.createElement('div');signal.className=kind==='audio'?'puzzle-wave':'puzzle-sequence';
      for(let i=0;i<instrument.total;i++){
        const pulse=document.createElement('span');pulse.classList.toggle('entered',i<instrument.entered);
        signal.append(pulse);
      }
      signal.setAttribute('aria-label','Đã nhập '+instrument.entered+' trên '+instrument.total);
      display.append(signal);break;
    }
    case 'observation':{
      const lens=document.createElement('div');lens.className='puzzle-lens';lens.dataset.filter=String(instrument.filter);
      lens.style.setProperty('--bearing',instrument.direction*90+'deg');
      const cap=document.createElement('span');cap.textContent=instrument.label;
      lens.append(cap);display.append(lens);break;
    }
  }
}

const campusPhoto=new URL('./art/courtyard-dusk.webp',import.meta.url);
function paintInvestigation(display,instrument){
  const {type,draft,labels,rows,goal,walls,weights,stage,total}=instrument;
  const element=(tag,text,className)=>{
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    if(className)node.className=className;
    return node;
  };
  if(total>1)display.append(element('small','Phần '+stage+'/'+total));
  const strip=element('div',undefined,'investigation-strip');
  if(type==='lights'){
    strip.classList.add('investigation-lights');
    for(const [i,on] of draft.input.entries()){
      const lamp=element('span',String(i+1));
      lamp.dataset.lit=String(Boolean(on));
      lamp.setAttribute('aria-label','Đèn '+(i+1)+' '+(on?'sáng':'tắt'));
      strip.append(lamp);
    }
  }else if(type==='route'||type==='crate'){
    strip.classList.add('investigation-board');
    for(let i=0;i<16;i++){
      const content=i===draft.cursor?'An':i===draft.crate?'Thùng':i===goal?'Đích':walls.includes(i)?'Cản':'·';
      const tile=element('span',content);
      tile.dataset.cell=content;
      tile.setAttribute('aria-label','Hàng '+(1+Math.floor(i/4))+' cột '+(1+i%4)+' · '+content);
      strip.append(tile);
    }
  }else if(type==='photo'){
    strip.classList.add('investigation-photo');
    for(const [slot,piece] of draft.input.entries()){
      const tile=element('span',String(slot+1));
      tile.style.backgroundImage='url("'+campusPhoto.href+'")';
      tile.style.backgroundPosition=(piece%2?'100%':'0')+' '+(piece>=2?'100%':'0');
      tile.dataset.selected=String(draft.selected===slot);
      tile.setAttribute('aria-label','Ô '+(slot+1)+' · '+['Trời phía tây','Mái phía đông','Sân phía tây','Sân phía đông'][piece]);
      strip.append(tile);
    }
  }else if(type==='anomaly'){
    strip.classList.add('investigation-comparison');
    for(const [i,title] of ['Sơ đồ gốc','Sơ đồ đối chiếu'].entries()){
      const card=element('div',undefined,'investigation-scene');
      card.dataset.shift=String(i===1);
      card.append(element('small',title),element('i','Cửa'),element('b','Khung'),element('em','Bục'));
      strip.append(card);
    }
  }else if(type==='pairs'){
    strip.classList.add('investigation-pairs');
    rows.forEach(([title],i)=>{
      const row=element('span',title+' → '+(draft.input[i]<0?'…':rows[draft.input[i]][1]));
      row.dataset.selected=String(draft.selected===i);
      strip.append(row);
    });
  }else if(type==='dial'){
    strip.classList.add('investigation-dials');
    draft.input.forEach((value,i)=>strip.append(element('span',labels[i]+' · '+value)));
  }else if(type==='balance'){
    const load=draft.input.reduce((sum,i)=>sum+weights[i],0);
    strip.append(element('strong',load+' / '+goal+' điểm'));
  }else if(type==='tiles'){
    draft.input.forEach((piece,slot)=>{
      const tile=element('span',labels[piece]);tile.dataset.selected=String(draft.selected===slot);strip.append(tile);
    });
  }else if(type==='keypad'||type==='uv'){
    strip.append(element('strong',draft.input.join(' ')||'—'));
  }else{
    const shown=draft.input.map(i=>labels[i]);
    strip.append(element('strong',shown.join(' → ')||'Chưa chọn'));
  }
  display.append(strip);
}
