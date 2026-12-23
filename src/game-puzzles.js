import {seedNumber,shuffled} from './investigation-state.js';

// V54 puzzle answers and progress gates. These remain independent of map positions.
export const phases=['Điện thoại ở lớp 11A2','Gặp Đăng ở hành lang Nhà A','Lấy chìa kho ở Phòng giáo viên',
  'Tìm máy ghi âm và thẻ kỹ thuật trong kho hành chính','Kiểm tra nguồn dự phòng ở trạm kỹ thuật',
  'Đối chiếu hai nguồn chứng cứ','Cùng Đăng ra cổng chính'];
export const items={water:'Nước uống',snack:'Đồ ăn nhẹ',cash:'Tiền thưởng',rescueKey:'Chìa khóa cứu Đăng',phone:'Điện thoại',key:'Chìa kho lưu trữ',recorder:'Máy ghi âm',card:'Thẻ kỹ thuật',fuse:'Cầu chì',
  usb:'USB dữ liệu',decodedUsb:'USB đã giải mã',battery:'Pin',batteryPack:'Hộp pin dự phòng',alarmBeacon:'Còi hẹn giờ',voltageMeter:'Đồng hồ đo điện',toolkit:'Bộ dụng cụ',files:'Hồ sơ',letter:'Hồ sơ điểm',gateFuse:'Lõi tiếp điện',banana:'Vỏ chuối',cleaner:'Chai lau sàn',speaker:'Loa cầm tay',
  projectorCable:'Dây nối máy chiếu',projectorFuse:'Cầu chì máy chiếu'};
const gateVoltages=[40,50,30,20];
export const gateVoltage=branches=>gateVoltages.reduce((total,value,i)=>total+(branches[i]?value:0),0);
export const festivalNotes=[
  ['festival-canteen','Phiếu căn tin ngày hội','building.canteen.room.1.rear.inside','Chữ số đầu là số bình còn lại cho đội trực. Có 9 bình, căn tin đã giao 3 bình cho sân khấu.'],
  ['festival-class','Phiếu trực cánh lớp C','building.C.L2.inside2','Chữ số giữa là số phòng mở để trưng bày. Trong 5 phòng, 2 dùng làm kho và 1 dùng để tập.'],
  ['festival-pond','Phiếu sân khấu bên hồ','pond.south','Chữ số cuối là số dãy ghế chuyển sang nhà đa năng. Có hai xe, mỗi xe chở 4 dãy.'],
];
export const festivalProgress=state=>festivalNotes.filter(([id])=>state.documents?.[id]).length;
export function fresh(){
  return {version:1,phase:0,bag:{},read:{},solved:{},power:true,voltage:[false,false,false,false],
    circuit:[0,0,0],camera:[],alarm:false,battery:100,ending:null,uplink:0,hidden:false};
}
export function createPuzzles({panel,state,save,grant,advance,gridReady,hasDevicePower,oldChallenge,onFuse}){
  const info=(title,text)=>panel(title,text,[],'',{kind:'result'});
  const reply=(id,correct,screen,message)=>{
    const verdict=oldChallenge(id,correct);
    if(verdict.status==='correct')return true;
    if(verdict.status==='locked')screen('Đang khóa · '+verdict.seconds+' giây.');
    else screen(message+(verdict.seconds?' · chờ '+verdict.seconds+' giây.':''));
    return false;
  };
  function controls(values,key){
    const failures=state.investigation.runs['legacy:'+key]?.failures??0;
    return shuffled(values,seedNumber(state.investigation.seed,key+':'+failures));
  }
  function code(title,hint,digits,len,expected,done,key,assist=[]){
    let input=typeof state.read[key]==='string'?state.read[key].replace(/[^0-9]/g,'').slice(-len):'';
    let hintLevel=0,attempts=0;
    const screen=(message='')=>{
      panel(title,hint+(hintLevel?' '+assist[hintLevel-1]:''),[...controls(digits,key).map(d=>[String(d),()=>{input=(input+d).slice(-len);state.read[key]=input;save();screen();}]),
        ['Xóa',()=>{input='';state.read[key]='';save();screen();}],
        ['Xác nhận',()=>{
          if(input.length!==len){screen('Cần nhập đủ '+len+' chữ số.');return;}
          if(!reply(key,input===expected,screen,'Mã chưa đúng.')){attempts++;return;}
          delete state.read[key];done();
        }],
        ...(assist.length?[[hintLevel?'Gợi ý tiếp':'Xem gợi ý',()=>{
          hintLevel=Math.min(assist.length,attempts>=2?hintLevel+1:1);screen();
        }]]:[])],
        (message?message+' · ':'')+'Mã đang nhập '+(input||'—'),{kind:'keypad'});
    };
    screen();
  }
  function order(title,text,entries,expected,done,clue,clueLabel='Đọc nhật ký ca trực'){
    const key='attempt:'+title;
    let queue=Array.isArray(state.read[key])?state.read[key].filter(id=>entries.some(entry=>entry[0]===id)):[];
    const persist=()=>{state.read[key]=queue;save();};
    const screen=(message='')=>panel(title,text,[...controls(entries,title).map(([id,label])=>[
      label,()=>{if(queue.includes(id))return;queue.push(id);
        if(queue.length===expected.length){
          const correct=queue.join(',')===expected.join(',');
          queue=[];persist();
          if(reply(title,correct,screen,'Sai thứ tự. Chọn lại.')){delete state.read[key];done();}
        }else{persist();screen();}
      }
    ]),['Lùi một bước',()=>{queue.pop();persist();screen();}],
      ...(clue?[[clueLabel,clue]]:[])],
      message||('Đã chọn '+queue.length+'/'+expected.length+(queue.length?' · '+queue.map(k=>entries.find(e=>e[0]===k)[1]).join(' → '):'')),{kind:'sequence',instrument:{entered:queue.length,total:expected.length}});
    screen();
  }
  const solve=(key,reward)=>{
    if(state.solved[key])return;
    state.solved[key]=true;
    grant('files');if(reward)grant(reward);save();
  };
  return {
    projector(){
      const title='Tủ máy chiếu · Nhà đa năng';
      const showManual=back=>panel('Sổ vận hành sân khấu',state.documents['projection-note'].text,[['Trở lại tủ',back]],'',{kind:'document'});
      if(state.solved.projector)return info(title,'Máy chiếu đã chạy. An đã nhận đồ dự phòng.');
      if(!hasDevicePower('building.hall'))return info(title,'Nhà đa năng mất điện. Tủ máy chiếu đang ngừng hoạt động.');
      if(!state.bag.projectorCable||!state.bag.projectorFuse||!state.documents?.['projection-note'])
        return info(title,'Cần dây nối ở nhà thể chất, cầu chì ở lab tầng 1 và sổ vận hành ở khán đài.');
      const branches=['Nguồn','Làm mát','Máy chiếu','Âm thanh'],amps=[2,3,5,7];
      const balance=()=>{
        const enabled=[true,...[1,2,3].map(i=>state.read.projectorBranches?.[i]===true)];
        const screen=(message='')=>{
          const total=amps.reduce((sum,n,i)=>sum+(enabled[i]?n:0),0);
          panel(title,'Giữ nguồn chính, bật máy chiếu và cân đúng tải quy định trong sổ.',[
            ...branches.slice(1).map((name,i)=>[name+' · '+amps[i+1]+'A · '+(enabled[i+1]?'Bật':'Tắt'),()=>{
              enabled[i+1]=!enabled[i+1];
              state.read.projectorBranches=[...enabled];save();screen();
            },enabled[i+1]]),
            ['Đọc sổ vận hành',()=>showManual(screen)],
            ['Chạy thử',()=>{
              if(!reply('projector-balance',enabled[2]&&total===10,screen,'Chưa chạy: sai tải hoặc máy chiếu đang tắt.'))return;
              state.solved.projector=true;
              delete state.read.projectorBranches;
              state.bag.projectorCable--;state.bag.projectorFuse--;
              grant('batteryPack');grant('alarmBeacon');
              info(title,'Máy chiếu đã chạy. Nhận một hộp pin và một còi hẹn giờ.');
            }],
          ],message||'Tải hiện tại '+total+' A',{kind:'circuit',instrument:{branches,active:enabled,fuse:true,value:total,unit:'A'}});
        };
        screen();
      };
      if(state.read.projectorSequence)return balance();
      const ignition=()=>order(title,'Chọn thứ tự bật bốn thiết bị theo sổ vận hành.',
        [[2,branches[2]],[0,branches[0]],[3,branches[3]],[1,branches[1]]],[0,1,2,3],()=>{
          state.read.projectorSequence=true;save();balance();
        },()=>showManual(ignition),'Đọc sổ vận hành');
      ignition();
    },
    festivalCache(){
      const title='Hộp hậu cần ngày hội';
      if(state.solved.festivalCache)return info(title,'An đã lấy phần đồ dự phòng trong hộp.');
      const found=festivalProgress(state);
      if(found<festivalNotes.length)return info(title,'Đã tìm '+found+'/3 phiếu. Tìm ở gian sau căn tin, cánh lớp C tầng 2 và lối dạo phía nam hồ.');
      code(title,'Ghép ba chữ số theo thứ tự căn tin → cánh C → hồ. Có thể mở Nhật ký để đọc lại các phiếu.',
        [0,1,2,3,4,5,6,7,8,9],3,'628',()=>{
          state.solved.festivalCache=true;
          grant('batteryPack');
          grant('speaker');
          info(title,'Đã lấy hộp pin dự phòng và một loa cầm tay.');
        },'festivalInput',['Đọc lại ba phiếu trong Nhật ký. Mỗi phiếu đóng góp một chữ số.', 'Đối chiếu tên nơi ghi trên phiếu với thứ tự trên nắp hộp.']);
    },
    keypad(){
      code('Hộp khóa Phòng giáo viên','Mã gồm khối lớp của An và số cánh ghi trong nhật ký nhà xe.',[0,1,2,3,4,5,6,7,8,9],3,'112',()=>{
        grant('key');advance(3);info('Đã lấy chìa khóa','Một phiếu bàn giao có hai số lưu kho. Tới phòng lưu trữ ở tầng ba tòa quản trị để đối chiếu.');
      },'keypadCode',['Tách số khối và tên lớp trên biển phòng 11A2.', 'Số cuối lấy từ số cánh được nhắc trong nhật ký nhà xe, không lấy từ số tầng.']);
    },
    recorder(){
      const timeline='Nam thu sổ trước 17:30. Camera mất hình đúng 17:30. Cuộc ghi âm xảy ra sau khi camera mất hình.';
      const show=()=>order('Khôi phục máy ghi âm',
        'Xếp ba bản ghi theo thứ tự từ sớm đến muộn.'+(state.read.recordTimeline?' '+timeline:' Mở nhật ký ca trực nếu cần đối chiếu.'),[
        [2,'Camera hành lang bị ngắt nguồn'],[3,'Ghi âm bàn giao bản sao'],[1,'Nam thu sổ đầu bài'],
      ],[1,2,3],()=>{grant('recorder');advance(4);info('Máy ghi âm đã mở','Đã thu thẻ kỹ thuật. Tới trạm phát điện. Lấy lõi tiếp điện trên bàn gần cửa và đọc bảng mô phỏng.');},()=>{
        state.read.recordTimeline=true;save();show();
      });
      show();
    },
    breaker(){
      const symbols=['◇','○','△','□'];
      const title='Bảng mô phỏng trạm kỹ thuật';
      const screen=(msg='')=>{
        const total=gateVoltage(state.voltage);
        const installed=Boolean(state.read.gateFuseInstalled);
        if(state.read.gridCalibrated)return info(title,'Bảng kiểm tra đạt. Đi đến bảng điều khiển cạnh máy phát để khởi động.');
        const actions=[
          ['Lắp lõi tiếp điện',()=>{
            if(installed)return screen('Lõi đã lắp.');
            if(!state.bag.gateFuse)return screen('Chưa có lõi. Tìm hộp trên bàn gần cửa phòng máy.');
            state.bag.gateFuse--;state.read.gateFuseInstalled=true;onFuse();save();screen('Đã lắp lõi tiếp điện.');
          }],
          ...gateVoltages.map((n,i)=>[symbols[i]+' · '+n+' điểm · '+(state.voltage[i]?'Bật':'Tắt'),()=>{
            state.voltage[i]=!state.voltage[i];save();screen();
          },state.voltage[i]]),
          ['Kiểm tra mô phỏng',()=>{
            if(!installed)return screen('Chưa lắp lõi tiếp điện.');
            const result=oldChallenge('breaker',total===100);
            if(result.status==='locked')return screen('Đang chờ đặt lại · còn '+result.seconds+' giây.');
            if(result.status==='wrong'){
              state.read.gridErrors=Math.min(5,(state.read.gridErrors||0)+1);
              state.read.gridWait=result.seconds;
              save();
              return screen('Sai tổng điểm.'+(result.seconds?' Chờ '+result.seconds+' giây.':' Xem lại các biểu tượng.'));
            }
            gridReady();
            info(title,'Đã hiệu chỉnh. Đi đến bảng điều khiển cạnh máy phát để khởi động.');
          }],
        ];
        const help=state.read.gridErrors>=2?' Gợi ý · Thử ○, △ và □.':'';
        panel(title,'Trò mô phỏng dùng điểm. Sau khi lắp lõi, chọn các biểu tượng để đạt đúng 100 điểm.'+help,
          actions,msg||'Tổng '+total+' / 100 điểm',{kind:'circuit',instrument:{branches:symbols,active:state.voltage,fuse:installed,value:total,unit:'điểm'}});
      };
      screen();
    },
    libraryClue(){state.read.books=true;save();info('Phiếu thủ thư','Gáy sách theo thứ tự trái sang phải: 3 – 1 – 7. Xếp hồ sơ từ năm cũ đến mới.');},
    library(){
      if(state.solved.library)return info('Hồ sơ thư viện','Đã mở tủ hồ sơ thư viện.');
      if(!state.read.books)return info('Tủ hồ sơ','Hãy đọc phiếu thủ thư trước.');
      const files=()=>order('Hồ sơ thư viện','Xếp các hồ sơ từ năm cũ đến mới.',[[2024,'2024'],[2019,'2019'],[2021,'2021']],[2019,2021,2024],()=>{
        solve('library','battery');info('Đã mở tủ','Nhận hồ sơ thư viện và pin.');
      });
      if(state.read.bookCodeOK)return files();
      code('Mã tủ thư viện','Nhập thứ tự các số trên gáy sách.',[1,3,7],3,'317',()=>{state.read.bookCodeOK=true;save();files();},'bookInput');
    },
    lab(){
      if(state.solved.lab)return info('Nguồn phòng thực hành','Máy phát đã ổn định.');
      const screen=(msg='')=>panel('Phòng lab · Bảng điện','Lắp cầu chì. Cân nhánh Đèn 2A, Tủ mẫu 3A, Quạt 1A.',[
        ...['Đèn','Tủ mẫu','Quạt'].map((n,i)=>[n+' · '+state.circuit[i]+'A',()=>{state.circuit[i]=(state.circuit[i]+1)%5;save();screen();}]),
        ['Khởi động',()=>{
          if(!state.bag.fuse)return screen('Chưa có cầu chì dự phòng.');
          if(!reply('lab',state.circuit.join(',')==='2,3,1',screen,'Sai định mức.'))return;
          state.bag.fuse--;solve('lab','toolkit');info('Máy phát đã chạy','Nhận hồ sơ lab và bộ dụng cụ.');
        }],
      ],msg,{kind:'circuit',instrument:{branches:['Đèn','Tủ mẫu','Quạt'],active:state.circuit.map(Boolean),fuse:Boolean(state.bag.fuse),value:state.circuit.reduce((a,b)=>a+b,0),unit:'A'}});screen();
    },
    gymClue(){state.read.gym=true;save();info('Nhật ký khán đài','Khán đài số 2 → Cột sân số 1 → Kho số 4.');},
    gym(){
      if(!state.read.gym)return info('Kho dụng cụ','Đọc nhật ký khán đài trước.');
      if(state.solved.gym)return info('Kho dụng cụ','Đã lấy hồ sơ nhà thể chất.');
      code('Khóa kho dụng cụ','Nhập thứ tự ba mốc chạy.',[1,2,4],3,'214',()=>{solve('gym','battery');info('Kho mở','Nhận hồ sơ và pin.');},'gymCode');
    },
    adminClue(){state.read.admin=true;save();info('Lịch bảo trì','Cô lập camera Hành lang (2) → Sân (1) → Kho (3), ngắt còi rồi thay cầu chì 10A.');},
    admin(){
      if(state.solved.admin)return info('Camera đã cô lập','Đã nhận hồ sơ hành chính.');
      if(!hasDevicePower('building.admin'))return info('Bảng giám sát','Khu quản trị mất điện. Camera và máy tính đang tắt.');
      if(!state.read.admin)return info('Bảng giám sát','Đọc lịch bảo trì trước.');
      const screen=(msg='')=>{
        const actions=[];
        if(state.camera.length<3)for(const [id,text] of [[1,'Sân'],[2,'Hành lang'],[3,'Kho']])actions.push([text,()=>{
          state.camera.push(id);
          if(state.camera.length===3){
            const correct=state.camera.join(',')==='2,1,3';
            if(!correct)state.camera=[];
            if(!reply('admin-sequence',correct,screen,'Sai trình tự.')){state.camera=[];save();screen('Kiểm tra lại trình tự hoặc chờ hết khóa.');return;}
          }
          save();screen();
        }]);
        else if(!state.alarm)actions.push(['Ngắt còi',()=>{state.alarm=true;save();screen();}]);
        else for(const amp of [5,10,15])actions.push(['Cầu chì '+amp+'A',()=>{
          if(!reply('admin-fuse',amp===10,screen,'Sai định mức.'))return;
          solve('admin');info('Xong bảng giám sát','Đã nhận hồ sơ hành chính.');
        }]);
        panel('Bảng giám sát','Cô lập ba camera, tắt còi báo động và lắp cầu chì.',actions,msg||state.camera.join(' → '),{kind:'terminal'});
      };screen();
    },
    deliver(){
      if(state.solved.deliver)return info('Bàn trực','Đã bàn giao bốn hồ sơ.');
      if(!['library','lab','gym','admin'].every(k=>state.solved[k]))return info('Bàn trực','Đã có '+(state.bag.files||0)+'/4 hồ sơ. Thu đủ tại thư viện, phòng lab, nhà thể chất và hành chính.');
      state.solved.deliver=true;grant('battery',2);save();info('Đã bàn giao','Nhận hai pin.');
    },
  };
}
