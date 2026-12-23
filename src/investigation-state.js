export const products=[
  {id:'banana',label:'Vỏ chuối',price:2000,stock:5,limit:3,stack:3},
  {id:'water',label:'Nước uống',price:5000,stock:5,limit:3,stack:3},
  {id:'battery',label:'Pin',price:8000,stock:4,limit:3,stack:4},
  {id:'cleaner',label:'Nước lau sàn',price:10000,stock:3,limit:2,stack:2},
  {id:'snack',label:'Đồ ăn nhẹ',price:12000,stock:4,limit:2,stack:2},
  {id:'speaker',label:'Loa Bluetooth',price:25000,stock:2,limit:1,stack:1},
];
const ordinary=Object.fromEntries([...products.map(({id,stack})=>[id,stack]),['alarmBeacon',2],['batteryPack',2]]);
const papers=new Set(['files','letter','witness1','witness2','witness3','recorder','decodedUsb']);
const finite=(n,fallback)=>Number.isFinite(n)?n:fallback;
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export const stockInterval=360;
export const VND=value=>new Intl.NumberFormat('vi-VN').format(value)+'đ';
export const bagSection=id=>Object.hasOwn(ordinary,id)?'Thường':papers.has(id)?'Chứng cứ':'Nhiệm vụ';
export const usedSlots=bag=>Object.entries(ordinary).reduce((sum,[id,stack])=>sum+Math.ceil((bag[id]??0)/stack),0);
export function canCarry(bag,id,count,limit){
  if(!Object.hasOwn(ordinary,id))return true;
  const stack=ordinary[id],before=bag[id]??0;
  const used=usedSlots(bag),next=used-Math.ceil(before/stack)+Math.ceil((before+count)/stack);
  return next<=Math.max(used,limit);
}
export function createInvestigation(recovered,oldCash=0){
  const data=record(recovered);
  return {
    seed:Number.isInteger(data.seed)?data.seed>>>0:Math.floor(Math.random()*2**32),
    wallet:Math.min(9999999,Math.max(0,Math.trunc(finite(data.wallet,oldCash*8000)))),
    clock:Math.max(0,finite(data.clock,0)),
    runs:record(data.runs),evidence:record(data.evidence),explored:record(data.explored),found:record(data.found),
    cooldowns:record(data.cooldowns),overflow:record(data.overflow),
    market:Math.floor(Math.max(0,finite(data.market,0))),sold:record(data.sold),
    selected:typeof data.selected==='string'?data.selected:'',
    huongPaid:data.huongPaid===true,
    traps:Array.isArray(data.traps)?data.traps.slice(0,12):[],
    stunned:Math.min(4.1,Math.max(0,finite(data.stunned,0))),
  };
}
export const attemptDelay=failures=>[0,0,3,10,20,30][Math.min(5,failures)];
export function attempt(run,correct,clock){
  const remaining=Math.max(0,(run.until??0)-clock);
  if(remaining>0)return {status:'locked',seconds:Math.ceil(remaining)};
  if(correct)return {status:'correct'};
  run.failures=Math.min(5,(run.failures??0)+1);
  const seconds=attemptDelay(run.failures);
  run.until=clock+seconds;
  return {status:'wrong',seconds,noise:run.failures===3};
}
export const cooldown=(store,key)=>Math.max(0,finite(store.cooldowns[key],0)-store.clock);
export function armCooldown(store,key,seconds){
  if(cooldown(store,key)>0)return false;
  store.cooldowns[key]=store.clock+seconds;
  return true;
}
export function credit(store,amount){store.wallet=Math.min(9999999,store.wallet+amount);}
export function refreshMarket(store){
  const cycle=Math.floor(store.clock/stockInterval);
  if(cycle!==store.market){store.market=cycle;store.sold={};}
}
export function productStatus(store,product){
  const sold=store.sold[product.id]??0;
  return {left:product.stock-sold,available:Math.min(product.stock,product.limit)-sold};
}
export function purchase(store,bag,product,limit){
  refreshMarket(store);
  if(productStatus(store,product).available<=0)return 'Đã đến giới hạn mua trong ca này.';
  if(store.wallet<product.price)return 'Không đủ tiền trong game.';
  if(!canCarry(bag,product.id,1,limit))return 'Ngăn vật phẩm thường đã đầy.';
  store.wallet-=product.price;
  store.sold[product.id]=(store.sold[product.id]??0)+1;
  bag[product.id]=(bag[product.id]??0)+1;
  return '';
}
export function seedNumber(seed,key){
  let n=seed^2166136261;
  for(const char of key)n=Math.imul(n^char.codePointAt(0),16777619);
  return (n^(n>>>15))>>>0;
}
export function shuffled(list,seed){
  const result=[...list];
  for(let i=result.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=seed%(i+1);
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
