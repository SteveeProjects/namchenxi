import {read,write,deviceFor} from './settings.js';
import {sectionList} from './components.js';

export function tutorialTopics(device){
  const phone=deviceFor(device)==='mobile';
  return [
    ['move','Điều khiển',phone?'Joystick trái để đi. Vuốt bên phải để nhìn. Dùng nút Chạy và nút Tương tác khi hiện.':'WASD để đi, chuột để nhìn, Shift để chạy, E để tương tác, Esc để tạm dừng.'],
    ['sprint','Thể lực và tiếng động','Chạy tốn thể lực. Đi bộ để hồi sức. Nam có thể nghe tiếng chạy, cửa và loa đánh lạc hướng.'],
    ['hide','Ẩn nấp','Cắt tầm nhìn trước khi vào tủ. Nếu Nam thấy An vào, Nam có thể kiểm tra chỗ trốn.'],
    ['light','Đèn pin',phone?'Dùng nút Đèn pin. Chọn pin trong Hành trang để thay khi cần.':'Nhấn F để bật đèn. Chọn pin trong Hành trang để thay khi cần.'],
    ['power','Mất điện','Tìm thông tin hoặc thiết bị để khôi phục điện. Đèn pin giúp quan sát trong phòng tối.'],
    ['items','Vật phẩm','Vật phẩm nhiệm vụ mở đường. Pin và đồ uống tiêu hao khi dùng. Bẫy và loa giúp đánh lạc hướng.'],
    ['evidence','Chứng cứ','Đọc hồ sơ và lưu dấu vết. Chất lượng chứng cứ ảnh hưởng đến kết quả khi thoát trường.'],
    ['puzzle','Giải đố','Quan sát manh mối và xem lại sổ tay. Một số câu đố có hậu quả khi thử sai nhiều lần.'],
    ['teacher','Giáo viên','Cô Thảo hỏi Ngữ văn, cô Hương hỏi tiếng Anh. Thầy Quang yêu cầu thực hiện điều lệnh.'],
    ['drill','Điều lệnh','Bấm khi vạch vào vùng xanh. Khi bước đều, bấm theo nhịp và theo dõi số nhịp trên thanh.'],
    ['difficulty','Độ khó','Độ khó thay đổi khi bắt đầu lượt mới. Mức cao cho Nam tìm lâu hơn, đoán đường xa hơn và giảm tài nguyên.'],
  ];
}

export function tutorialHelp(device){
  return tutorialTopics(device).map(([,title,description],index)=>
    `<details ${index===0?'open':''}><summary>${title}</summary>${sectionList([['',description]]).replace('<h3></h3>','')}</details>`).join('');
}

export function seenTutorials(){
  try{const list=JSON.parse(read('ncx.tutorial.seen'));return new Set(Array.isArray(list)?list:[]);}
  catch{return new Set();}
}

export function markTutorial(seen,id){
  seen.add(id);write('ncx.tutorial.seen',JSON.stringify([...seen]));
}
