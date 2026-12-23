export function wordmark(){
  return '<h1 class="ncx-wordmark"><span>TRỐN THOÁT KHỎI</span><em>NAM CHEN-XI</em></h1>';
}
export function createArrival(host,{exploration=false}={}){
  const steps=['Khởi tạo đồ họa','Dựng khuôn viên',
    exploration?'Chuẩn bị chế độ khám phá':'Tải nhân vật và vật phẩm','Chuẩn bị vào trường'];
  host.classList.add('ncx','ncx-arrival');
  host.innerHTML=`<div class="ncx-arrival-art"></div><section>
    <p class="ncx-location">THPT Nguyễn Trãi</p>
    ${wordmark()}
    <div class="ncx-load-state"><span data-load-label></span><span data-load-count aria-hidden="true"></span></div>
    <progress max="${steps.length}" value="0" aria-label="Các giai đoạn tải đã hoàn thành"></progress>
    <p class="ncx-tip">${exploration?'Chọn ánh sáng và ẩn HUD để chụp ảnh khuôn viên.':'Đọc ghi chú và nhật ký quanh trường để tìm manh mối.'}</p>
    <footer>V59 · Phase 07</footer>
  </section>`;
  const bar=host.querySelector('progress'),label=host.querySelector('[data-load-label]'),count=host.querySelector('[data-load-count]');
  const set=done=>{
    bar.value=done;
    label.textContent=steps[done]??'Đã sẵn sàng';
    count.textContent=done+' / '+steps.length+' giai đoạn';
  };
  set(0);
  return {set,fail(message){
    label.textContent=message;count.textContent='';bar.hidden=true;
    const link=document.createElement('a');link.href='../game/';link.textContent='Về menu chính';label.after(link);
  }};
}
