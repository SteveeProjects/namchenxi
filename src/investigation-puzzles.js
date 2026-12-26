import {puzzles,evidence,areaName} from './investigation-catalog.js';
import {attempt,credit,VND,seedNumber,shuffled} from './investigation-state.js';

const ordinal=n=>Array.from({length:n},(_,i)=>i);
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const secretText=(answer,labels)=>answer.map(i=>labels[i]).join(' → ');
const directions=[['Lên',-4],['Xuống',4],['Trái',-1],['Phải',1]];

const crateLayouts=[
  {start:8,crate:5,goal:15,walls:[9,0,7]},
  {start:13,crate:5,goal:0,walls:[14,9,15]},
  {start:5,crate:9,goal:12,walls:[11,10,3]},
  {start:7,crate:6,goal:3,walls:[5,0,1]},
];
const beginnerClue=['P01','P02'];
const codeRules={
  listed:'Đọc các dấu theo thứ tự ghi bên dưới.',
  reverse:'Đọc các dấu từ cuối về đầu.',
  sorted:'Xếp các chữ số từ nhỏ tới lớn.',
  highFirst:'Xếp các chữ số từ lớn tới nhỏ.',
};
const draftVersion=2;

const tableOrder=challenge=>JSON.stringify(['keypad','dial','uv'].includes(challenge.type)?challenge.answer:[
  challenge.labels,challenge.order,challenge.answer,challenge.initial,challenge.start,challenge.crate,challenge.goal,challenge.walls,
  challenge.weights,challenge.count,challenge.clue,
]);

export function buildChallenge(seed,id,index,spec,difficulty=0,variant=0){
  const base=seedNumber(seed,id+':'+index+(variant?':'+variant:''));
  const n=spec.labels?.length??0;
  const order=shuffled(ordinal(n),base);
  const puzzle={...spec,order};
  switch(spec.type){
    case 'keypad':case 'dial':case 'uv':{
      const labels=[...spec.labels];
      for(let i=0;i<difficulty;i++)labels.push('Dấu '+(i+1));
      const digits=labels.map((label,i)=>1+seedNumber(base,label+i)%9);
      const rules=Object.keys(codeRules);
      const rule=difficulty>=2?rules[seedNumber(base,'reading order')%rules.length]:spec.rule??'listed';
      const answer=rule==='reverse'?[...digits].reverse():rule==='sorted'?[...digits].sort((a,b)=>a-b)
        :rule==='highFirst'?[...digits].sort((a,b)=>b-a):digits;
      const clue=digits.map((value,i)=>{
        const offset=2+seedNumber(base,'offset:'+i)%7;
        if(difficulty&&seedNumber(base,'equation:'+i)%2){
          const factor=2+seedNumber(base,'factor:'+i)%3;
          return labels[i]+' = ('+(value*factor+offset)+' − '+offset+') ÷ '+factor;
        }
        return labels[i]+' = '+(offset+value)+' − '+offset;
      }).join(' · ');
      const explanation=digits.map((value,i)=>labels[i]+' = '+value).join(' · ');
      const shownClue=!difficulty&&beginnerClue.includes(id)?explanation:clue;
      const equipment=spec.type==='uv'?'Bật bộ lọc UV để đọc dấu. ':'';
      return {...puzzle,labels,answer,clue:shownClue,explanation,prompt:equipment+codeRules[rule]};
    }
    case 'lights':{
      const switches=shuffled(ordinal(9),seedNumber(base,'switches')).slice(0,3+difficulty);
      const initial=ordinal(9).map(i=>1^(switches.filter(cell=>lampNeighbors(cell).includes(i)).length%2));
      return {...puzzle,answer:switches,initial,clue:'Từ bàn ban đầu, đổi các ô '+switches.map(i=>i+1).join(', ')+'.'};
    }
    case 'schedule':{
      const answer=shuffled(ordinal(n),seedNumber(base,'handover'));
      if(spec.indirect){
        const label=i=>spec.labels[answer[i]];
        // Fix the first two slots, then reconstruct two interleaved chains.
        const notes=[label(0)+' đứng đầu',label(1)+' đứng ngay trước '+label(2)];
        for(let i=2;i<n;i++)notes.push('Giữa '+label(i-2)+' và '+label(i)+' có đúng một mục, theo thứ tự đó');
        if(!difficulty)notes.push(label(n-1)+' đứng cuối');
        return {...puzzle,answer,clue:shuffled(notes,seedNumber(base,'notes')).join(' · '),explanation:secretText(answer,spec.labels)};
      }
      const notes=answer.slice(1).map((next,i)=>spec.labels[answer[i]]+' bàn giao trước '+spec.labels[next]);
      const clue=shuffled(notes,seedNumber(base,'notes')).join(' · ');
      return {...puzzle,answer,clue,explanation:secretText(answer,spec.labels)};
    }
    case 'sequence':case 'memory':case 'audio':{
      const mask=spec.type==='audio'?ordinal(5+difficulty).map(i=>seedNumber(base,'beat:'+i)%2)
        :spec.type==='memory'?ordinal(5+difficulty).map(i=>seedNumber(base,'lamp:'+i)%n):spec.fixed?ordinal(n):order;
      const clue=secretText(mask,spec.labels);
      if(spec.type==='sequence'&&difficulty&&!spec.fixed&&mask.length>2){
        const links=mask.slice(1).map((next,i)=>spec.labels[mask[i]]+' liền trước '+spec.labels[next]);
        const shuffledLinks=shuffled(ordinal(links.length),seedNumber(base,'sequence notes'));
        return {...puzzle,answer:mask,clue:shuffledLinks.map(i=>links[i]).join(' · '),explanation:clue};
      }
      return {...puzzle,answer:mask,clue};
    }
    case 'pairs':return {...puzzle,answer:ordinal(spec.rows.length),order:shuffled(ordinal(spec.rows.length),base),
      clue:spec.rows.map(([a,b])=>a+' ↔ '+b).join(' · ')};
    case 'tiles':case 'photo':{
      const answer=ordinal(n),initial=same(answer,order)?[...order.slice(1),order[0]]:order;
      return {...puzzle,answer,initial,clue:spec.labels.join(' → ')};
    }
    case 'anomaly':case 'select':return {...puzzle,answer:spec.answer,clue:'Đối chiếu các lựa chọn với dấu kiểm hoặc thứ tự thời gian mô tả ở trên.'};
    case 'balance':{
      const count=difficulty>=2?2+seedNumber(base,'branches')%2:2;
      const weights=difficulty?spec.weights.map((_,i)=>2+seedNumber(base,'load:'+i)%9):spec.weights;
      const answer=order.slice(0,count);
      return {...puzzle,answer,count,weights,goal:answer.reduce((sum,i)=>sum+weights[i],0),
        clue:answer.map(i=>spec.labels[i]).join(' + ')};
    }
    case 'series':{
      const group=order.slice(0,3),offset=base%3,answer=[group[(5+offset)%3]];
      const chain=ordinal(5).map(i=>spec.labels[group[(offset+i)%3]]);
      return {...puzzle,answer,chain,clue:'Cứ ba dấu, nhịp lặp lại.'};
    }
    case 'route':case 'crate':{
      const mirror=base%2,flip=Math.floor(base/2)%2;
      const tile=i=>(flip?3-Math.floor(i/4):Math.floor(i/4))*4+(mirror?3-i%4:i%4);
      if(spec.type==='crate'){
        const {start,crate,goal,walls}=crateLayouts[(base>>>2)%crateLayouts.length];
        return {...puzzle,start:tile(start),crate:tile(crate),goal:tile(goal),walls:walls.map(tile),
          revision:1,clue:'Chừa chỗ đi vòng ra sau thùng trước khi đổi hướng. Tránh đẩy thùng vào góc cụt.'};
      }
      const grid=base%3===0?{start:12,goal:3,walls:[5,6,7,10,15]}
        :base%3===1?{start:12,goal:3,walls:[0,4,6,10,11]}:{start:12,goal:3,walls:[2,5,9,10,4]};
      return {...puzzle,start:tile(grid.start),goal:tile(grid.goal),walls:grid.walls.map(tile),clue:'Tránh ô cản. Đường có thể vòng qua mép sơ đồ.'};
    }
    default:throw new RangeError('Unknown puzzle type '+spec.type);
  }
}

function lampNeighbors(cell){
  const column=cell%3;
  return [cell,cell-3,cell+3,...column>0?[cell-1]:[],...column<2?[cell+1]:[]].filter(i=>i>=0&&i<9);
}

export function startDraft(challenge){
  const {type}=challenge;
  return {version:draftVersion,input:type==='dial'?challenge.answer.map(()=>0)
    :type==='pairs'?challenge.answer.map(()=>-1)
    :['tiles','photo','lights'].includes(type)?[...challenge.initial]:[],
    cursor:challenge.start??-1,crate:challenge.crate??-1,selected:-1,revealed:false,revision:challenge.revision};
}
function adjacent(cell,delta){
  const next=cell+delta;
  if(next<0||next>=16||Math.abs(delta)===1&&Math.floor(cell/4)!==Math.floor(next/4))return -1;
  return next;
}
export function editChallenge(challenge,draft,op,value){
  const {type,labels}=challenge,{input}=draft;
  if(op==='reset'||op==='restart')return startDraft(challenge);
  if(op==='switch'&&type==='lights'&&Number.isInteger(value)&&value>=0&&value<9){
    for(const lamp of lampNeighbors(value))input[lamp]^=1;
    return draft;
  }
  if(op==='reveal'){draft.revealed=!draft.revealed;return draft;}
  if(op==='back'){
    if(!['dial','pairs','tiles','photo','lights'].includes(type))input.pop();
    draft.selected=-1;
    return draft;
  }
  if(op==='move'&&(type==='route'||type==='crate')){
    const next=adjacent(draft.cursor,value);
    if(next<0||challenge.walls.includes(next))return draft;
    if(next===draft.crate){
      const moved=adjacent(next,value);
      if(moved<0||challenge.walls.includes(moved))return draft;
      draft.crate=moved;
    }
    draft.cursor=next;
    return draft;
  }
  if(op==='wheel'&&type==='dial'&&value>=0&&value<input.length){
    input[value]=(input[value]+1)%10;return draft;
  }
  if(op==='left'&&type==='pairs'&&value>=0&&value<input.length){draft.selected=value;return draft;}
  if(op==='right'&&type==='pairs'&&draft.selected>=0&&value>=0&&value<input.length){
    const assigned=input.indexOf(value);
    if(assigned>=0)input[assigned]=-1;
    input[draft.selected]=value;draft.selected=-1;return draft;
  }
  if(op==='piece'&&(type==='tiles'||type==='photo')&&value>=0&&value<input.length){
    if(draft.selected<0)draft.selected=value;
    else{[input[draft.selected],input[value]]=[input[value],input[draft.selected]];draft.selected=-1;}
    return draft;
  }
  if(op!=='choice'||!Number.isInteger(value)||value<0)return draft;
  if(type==='keypad'||type==='uv'){
    if(value<10&&input.length<challenge.answer.length)input.push(value);
  }else if(['balance','select','anomaly','series','sequence','schedule','audio','memory'].includes(type)&&value<labels.length){
    if(['sequence','schedule','audio','memory'].includes(type)){
      if(input.length<challenge.answer.length&&(!['sequence','schedule'].includes(type)||!input.includes(value))){
        input.push(value);
        if(type==='memory'||type==='audio')draft.revealed=false;
      }
    }else if(type==='series')draft.input=[value];
    else if(input.includes(value))input.splice(input.indexOf(value),1);
    else input.push(value);
  }
  return draft;
}

export function validateChallenge(challenge,draft){
  const {type,answer}=challenge;
  if(type==='lights')return draft.input.length===9&&draft.input.every(lamp=>lamp===1);
  if(type==='route')return draft.cursor===challenge.goal;
  if(type==='crate')return draft.crate===challenge.goal;
  if(type==='balance')return draft.input.length===challenge.count&&draft.input.reduce((sum,i)=>sum+challenge.weights[i],0)===challenge.goal;
  if(type==='select'||type==='anomaly')return same([...draft.input].sort((a,b)=>a-b),[...answer].sort((a,b)=>a-b));
  return same(draft.input,answer);
}

const catalog=new Map(puzzles.map(spec=>[spec.id,spec]));
const recordsById=new Map(evidence.map(record=>[record.id,record]));
const assets=new Map();
for(const record of evidence){
  if(!assets.has(record.source))assets.set(record.source,[]);
  assets.get(record.source).push(record);
}
const payout=spec=>spec.id==='P45'?20000:spec.event?0:spec.note?3500:1500;
const cardTypes=['select','anomaly','balance','series','sequence','schedule','memory','audio'];

export function createPuzzleEngine({getState,panel,save,notify,noise,sound,hasPower,isOpen,onComplete,locate,difficulty}){
  const book=()=>getState().investigation;
  function evidenceText(record){
    const source=catalog.get(record.source);
    const targets=puzzles.filter(spec=>spec.requires?.includes(record.id));
    const site=locate?.(source?.id??record.id);
    const origin=source?source.id+' '+source.title:'Tài liệu thu tại hiện trường';
    const role=targets.length?'Dùng để mở '+targets.map(spec=>spec.id+' '+spec.title).join(', ')+'.'
      :'Ghi nhận trong hồ sơ '+record.category.toLowerCase()+'.';
    return record.text+'\nNguồn · '+origin+' · '+areaName(site?.node??source?.area??record.source)+'\n'+role;
  }
  function recordEvidence(record){
    const store=book();
    if(store.evidence[record.id])return;
    store.evidence[record.id]=true;
    getState().documents??={};
    getState().documents[record.id]={title:record.title,text:evidenceText(record)};
  }
  function getRun(id){
    return book().runs[id]??={stage:0,hint:0,failures:0,until:0};
  }
  function complete(spec,details){
    const store=book(),run=getRun(spec.id);
    if(run.done)return false;
    run.done=true;
    delete run.draft;
    for(const record of assets.get(spec.id)??[])recordEvidence(record);
    if(spec.note){
      getState().documents??={};
      getState().documents[spec.id]={title:spec.title,text:spec.note};
    }
    credit(store,payout(spec));onComplete?.(spec.id,details);save();
    return true;
  }
  function bridge(event){
    for(const spec of puzzles)if(spec.event===event)complete(spec);
  }
  function missing(spec){
    if(spec.phase&&getState().phase<spec.phase)return 'Cần hoàn thành nhánh điện chính trước.';
    if(spec.after&&!book().runs[spec.after]?.done){
      const previous=catalog.get(spec.after);
      return 'Hoàn thành '+previous.id+' · '+previous.title+' tại '+areaName(previous.area)+' trước.';
    }
    if(spec.requires?.some(id=>!book().evidence[id]))
      return 'Cần đối chiếu '+spec.requires.filter(id=>!book().evidence[id]).map(id=>id+' '+recordsById.get(id).title).join(', ')+'.';
    if(spec.item&&!spec.item.split('|').some(id=>getState().bag[id]>0))return 'Mang vật phẩm gốc của nhiệm vụ đến để tiếp tục.';
    if(spec.power&&!hasPower(spec.power))return 'Khu này đang mất điện. Chờ nguồn chính trở lại.';
    return '';
  }
  function revealRecord(id){
    const record=recordsById.get(id);
    if(!record||!book().evidence[id]&&/^P\d/.test(record.source))return false;
    recordEvidence(record);save();
    panel(record.id+' · '+record.title,evidenceText(record),[],'Đã lưu vào sổ tay.',{kind:'document'});
    return true;
  }
  let panelToken=0;
  function open(id,message=''){
    const spec=catalog.get(id);
    if(!spec||spec.event)return false;
    const store=book(),run=getRun(id),token=++panelToken;
    const title=id+' · '+spec.title;
    if(run.done){
      panel(title,'Đã hoàn thành. '+(spec.note??'')+' '+(assets.get(id)??[]).map(asset=>asset.id+' '+asset.title).join(' · '),[],'Xem lại trong sổ tay.',{kind:'result'});
      return true;
    }
    const lock=missing(spec);
    if(lock){panel(title,lock,[],'Ghi chú đã lưu vào sổ tay.',{kind:'document'});save();return true;}
    const stage=Math.max(0,Math.min(spec.stages.length-1,run.stage||0));
    const build=variant=>buildChallenge(store.seed,id,stage,spec.stages[stage],difficulty?.(),variant);
    const c=build(run.variant??0);
    function reshuffle(){
      const current=tableOrder(c);
      let variant=run.variant??0,next;
      for(let tries=0;tries<32;tries++){
        next=build(++variant);
        if(tableOrder(next)!==current)break;
      }
      run.variant=variant;
      run.draft=startDraft(next);
      run.hint=0;
    }
    if(run.draft?.version!==draftVersion||run.draft.revision!==c.revision)run.draft=startDraft(c);
    const d=run.draft;
    function edit(op,value){
      if(token!==panelToken||book()!==store)return;
      if(op==='reset')reshuffle();
      else run.draft=editChallenge(c,d,op,value);
      save();open(id);
    }
    const actions=[];
    const field=(label,op,value,pressed)=>actions.push([label,()=>edit(op,value),pressed]);
    let desc=c.prompt??spec.title;
    if(c.type==='keypad'){
      desc+=' '+c.clue;
      for(const digit of ordinal(10))field(String(digit),'choice',digit);
    }
    if(c.type==='dial'){
      desc+=' '+c.clue;
      c.labels.forEach((label,i)=>field('Xoay '+label,'wheel',i));
    }
    if(c.type==='uv'){
      field(d.revealed?'Về bộ lọc thường':'Bật bộ lọc UV','reveal',0);
      if(d.revealed){
        desc+=' '+c.clue;
        for(const digit of ordinal(10))field(String(digit),'choice',digit);
      }
    }
    if(c.type==='pairs'){
      c.rows.forEach(([label],i)=>field('Nguồn '+(i+1)+' · '+label,'left',i,d.selected===i));
      c.order.forEach(i=>field('Đích · '+c.rows[i][1],'right',i,d.input.includes(i)));
    }
    if(c.type==='tiles'||c.type==='photo'){
      d.input.forEach((piece,i)=>field('Ô '+(i+1)+(c.type==='photo'?'':' · '+c.labels[piece]),'piece',i,d.selected===i));
    }
    if(c.type==='lights'){
      for(const cell of ordinal(9))field('Đảo đèn '+(cell+1),'switch',cell,Boolean(d.input[cell]));
      field('Về trạng thái đề này','restart',0);
    }
    if(c.type==='route'||c.type==='crate'){
      for(const [label,value] of directions)field(label,'move',value);
    }
    if(cardTypes.includes(c.type)){
      if(c.type==='sequence'||c.type==='schedule')desc+=' Ghi chú: '+c.clue+'.';
      if(c.type==='series')desc+=' '+c.chain.join('  ')+'  ?';
      if(c.type==='balance')desc+=' Bật đúng '+c.count+' nhánh để đạt '+c.goal+' điểm.';
      if(c.type==='memory'||c.type==='audio'){
        actions.push([d.revealed?'Ẩn bản ký hiệu':'Xem bản ký hiệu',()=>edit('reveal',0)]);
        if(d.revealed)desc+=' '+c.clue+'.';
        if(c.type==='audio')actions.push(['Phát băng mẫu',()=>{
          if(token!==panelToken||!isOpen())return;
          open(id,'Đang phát băng mẫu.');
          const playing=panelToken;
          c.answer.forEach((n,i)=>setTimeout(()=>{if(panelToken===playing&&isOpen())sound(n?520:360,n?.26:.10);},i*440));
        }]);
      }
      c.order.forEach(i=>field(c.labels[i]+(c.type==='balance'?' · '+c.weights[i]+' điểm':''),'choice',i,d.input.includes(i)));
    }
    if(['keypad','uv','audio','memory','sequence','schedule'].includes(c.type))field('Lùi một bước','back',0);
    field('Đảo đề và làm lại bước này','reset',0);
    actions.push(['Gợi ý '+Math.min(3,(run.hint??0)+1)+'/3',()=>{
      if(token!==panelToken||book()!==store)return;
      run.hint=Math.min(3,(run.hint??0)+1);save();
      open(id);
    }],['Xác nhận',()=>{
      if(token!==panelToken||book()!==store)return;
      if(missing(spec)){open(id);return;}
      const result=attempt(run,validateChallenge(c,d),store.clock);
      if(result.status==='locked'){open(id,'Chờ '+result.seconds+' giây.');return;}
      if(result.status==='wrong'){
        sound?.(225,.14,.085);
        if(result.noise)noise();
        reshuffle();
        save();open(id,result.seconds?'Sai · đề đã đảo · khóa '+result.seconds+' giây.':'Sai · đề và manh mối đã đổi.');
        return;
      }
      sound?.(680,.13,.09);
      if(stage+1<spec.stages.length){
        run.stage=stage+1;run.hint=0;delete run.draft;delete run.variant;
        save();open(id,'Đã xong phần '+(stage+1)+'.');return;
      }
      if(complete(spec,{challenge:c,input:[...d.input]}))notify('Đã giải '+id+'.');
      panel(title,'Đã hoàn thành.'+(payout(spec)?' Nhận '+VND(payout(spec))+'.':''),
        [],spec.note??(assets.get(id)??[]).map(asset=>asset.id+' · '+asset.title).join(' · '),{kind:'result'});
    }]);
    if(run.hint>0){
      const first=c.type==='lights'?'ô '+(c.answer[0]+1)+' từ trạng thái ban đầu'
        :c.type==='pairs'?c.rows[0].join(' ↔ ')
        :c.type==='route'||c.type==='crate'?'Đích ở hàng '+(1+Math.floor(c.goal/4))+', cột '+(1+c.goal%4)
        :c.type==='balance'?c.labels[c.answer[0]]
        :c.labels&&['sequence','schedule','audio','memory','series','select','anomaly','tiles','photo'].includes(c.type)?c.labels[c.answer[0]]
        :String(c.answer?.[0]??'');
      const hint=[c.prompt??'Đọc dấu trên dụng cụ rồi mới xác nhận.',
        'Bắt đầu từ '+first+'.',c.explanation??c.clue??'Đọc lại thứ tự trong sổ bàn giao.'];
      desc+='\nGợi ý '+run.hint+'/3 · '+hint[run.hint-1];
    }
    if(run.note!==desc){run.note=desc;save();}
    const remaining=Math.ceil(Math.max(0,(run.until??0)-store.clock));
    const footer=message||(remaining?'Khóa · '+remaining+' giây.':'');
    panel(title,desc,actions,footer,{
      kind:c.type==='keypad'||c.type==='uv'?'keypad':'investigation',live:true,
      investigation:true,
      instrument:{format:'investigation',type:c.type,draft:d,labels:c.labels,rows:c.rows,goal:c.goal,
        walls:c.walls,start:c.start,weights:c.weights,revealed:d.revealed,stage:stage+1,total:spec.stages.length},
    });
    return true;
  }
  function journal(siteById){
    const store=book();
    return {
      wallet:store.wallet,solved:puzzles.filter(p=>store.runs[p.id]?.done).length,total:puzzles.length,evidence:evidence.filter(e=>store.evidence[e.id]),
      entries:puzzles.map(spec=>({id:spec.id,title:spec.title,area:areaName(siteById.get(spec.id)?.node??spec.area),
        done:Boolean(store.runs[spec.id]?.done),note:store.runs[spec.id]?.note??'',hint:store.runs[spec.id]?.hint??0,lock:missing(spec)})),
      explored:Object.keys(store.explored).map(key=>store.explored[key]),
    };
  }
  return {open,bridge,revealRecord,journal};
}
