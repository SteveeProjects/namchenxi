// Presentation reads the current puzzle state. The existing callbacks own validation.
export function paintPuzzle(display,presentation){
  display.replaceChildren();
  const {kind,instrument}=presentation;
  display.hidden=!instrument;
  if(!instrument)return;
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
