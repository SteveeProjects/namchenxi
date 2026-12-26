import {button,icon,sectionList} from './components.js';
import {credits} from './legacy.js';

export const modes=[
  {id:'story',title:'Cốt truyện',image:'courtyard-dusk.webp',icon:'mission',
    tagline:'Theo dấu hồ sơ triển lãm',description:'Tìm điện thoại, ghép manh mối cùng Đăng và tìm đường rời trường trước khi Nam bắt.'},
  {id:'exploration',title:'Khám phá tự do',image:'pond-exploration.webp',icon:'map',
    tagline:'Tham quan khuôn viên',description:'Tự do chỉnh ngày đêm, quan sát từng khu và chụp ảnh mà không bị truy đuổi.'},
];
const art=name=>new URL('./art/'+name,import.meta.url).href;

export function modePage(){
  return `<div class="ncx-mode-cards ncx-dossier-modes" role="group" aria-label="Chế độ chơi">
    ${modes.map((mode,index)=>`<button type="button" data-mode-choice="${mode.id}" class="ncx-mode-card" aria-pressed="${index===0}">
      <img src="${art(mode.image)}" alt="" width="720" height="405">
      <span class="ncx-mode-copy">${icon(mode.icon)}<small>${mode.tagline}</small><strong>${mode.title}</strong><span>${mode.description}</span></span>
    </button>`).join('')}
    </div><div class="ncx-dossier-actions ncx-buttons">
      ${button('Quay lại','back','back')}${button('Chọn thiết bị','device','controls')}${button('Bắt đầu cốt truyện','launch-mode','play','primary')}
    </div>`;
}

export function storyPage(){
  return `<article class="ncx-dossier-story">
    <div class="ncx-dossier-art">
      <img src="${art('courtyard-dusk.webp')}" alt="Khuôn viên trường Nguyễn Trãi vào chiều muộn" width="1280" height="720">
      <div><span>THPT Nguyễn Trãi</span><h3>Buổi chiều trở lại trường</h3></div>
    </div>
    <div class="ncx-dossier-prologue">
      <p>An quay lại lớp 11A2 tìm chiếc điện thoại bỏ quên. Cuộc gặp với Đăng và một phiếu bàn giao dẫn cả hai đến những điểm bất thường trong hồ sơ triển lãm của trường.</p>
      <ol>
        <li><strong>Thu thập manh mối</strong><span>Đối chiếu giấy tờ, camera và chiếc USB để phân biệt hồ sơ gốc với tài liệu buổi tổng duyệt.</span></li>
        <li><strong>Khôi phục nguồn điện</strong><span>Khi trường mất điện, An phải tìm đường qua khu kỹ thuật trong lúc Nam lùng sục các lối đi.</span></li>
        <li><strong>Tìm đường ra cổng</strong><span>An có thể quay lại giúp Đăng hoặc tiếp tục tìm lối thoát. Chứng cứ và lựa chọn dọc đường ảnh hưởng đến kết thúc.</span></li>
      </ol>
      <p class="ncx-fiction">Nhân vật và tình tiết trong game đều được hư cấu.</p>
    </div>
  </article>`;
}

export function creditsPage(){
  return `<div class="ncx-dossier-credits">
    <header><strong>Nam Chen-Xi</strong><p>Cảm ơn bạn đã đến thăm trường Nguyễn Trãi.</p></header>
    <div class="ncx-credit-grid">${sectionList(credits)}</div>
    <div class="ncx-license"><a href="../preview/vendor/THREE-LICENSE">Giấy phép Three.js</a>
      <a href="../ui/art/fonts/OFL-Oswald.txt">Giấy phép font Oswald</a></div>
  </div>`;
}
