// All records describe the fictitious exhibition in this game.
const make=(id,title,area,stages,options={})=>({id,title,area,stages:Array.isArray(stages)?stages:[stages],...options});
const bridge=(id,title,area,event)=>({id,title,area,event});
const code=(labels,rule='listed')=>({type:'keypad',labels,rule});
const dial=(labels,rule='listed')=>({type:'dial',labels,rule});
const pattern=(type,labels,prompt)=>({type,labels,prompt});
const sequence=(labels,prompt,fixed=false)=>({...pattern('sequence',labels,prompt),fixed});
const pairs=(rows,prompt)=>({type:'pairs',rows,prompt});
const cards=(labels,answer,prompt)=>({type:'select',labels,answer,prompt});
const tiles=(labels,prompt,type='tiles')=>pattern(type,labels,prompt);
const board=(type,prompt)=>({type,prompt});

export const puzzles=[
  make('P01','Mở khóa điện thoại của An','room.A203',code(['Trang bìa','Gáy sổ','Trang cuối'],'reverse'),{item:'phone'}),
  make('P02','Két xoay số phòng hành chính','building.admin.L1',dial(['Vòng ngoài','Vòng giữa','Vòng trong'],'reverse')),
  make('P03','Hộp ký hiệu câu lạc bộ','building.B',sequence(['◇ Diều','○ Trăng','△ Cờ','□ Cửa'],'Đọc thứ tự dán dưới nắp, từ bản lề đến chốt.')),
  make('P04','Mật thư trong sách','building.library',code(['Mục lục','Trang gấp','Bìa sau'],'sorted')),
  make('P05','Mật khẩu lịch trình','building.C.L1',code(['07:15','11:30','16:45'])),
  make('P06','Nối mạch trên bàn mô phỏng','building.lab.L1',pairs([['◇ Đầu phát','◇ Đầu thu'],['○ Đầu phát','○ Đầu thu'],['□ Đầu phát','□ Đầu thu']],'Nối các đầu phát và đầu thu mang cùng ký hiệu.')),
  bridge('P07','Lắp lõi tiếp điện','building.technical','fuse'),
  bridge('P08','Khởi động máy phát','building.technical','generator'),
  make('P09','Van áp suất mô phỏng','building.lab.L2',dial(['Van bầu trời','Van hồ','Van sân'],'sorted')),
  make('P10','Cân bằng nguồn mô phỏng','building.lab.L2',{type:'balance',labels:['◇ Đọc','○ Chiếu','△ Quạt','□ Tín hiệu'],weights:[1,2,4,8],prompt:'Chỉ bật những nhánh để tổng tải bằng số điểm mô phỏng yêu cầu.'}),
  make('P11','Ghép thông báo bị xé','building.C.L2',tiles(['Thông báo','Đổi lịch triển lãm','Sang chiều thứ sáu','Đóng dấu tổ trực'],'Ghép văn bản từ đầu trang xuống dưới để đọc lịch mới.')),
  make('P12','Dựng lại dòng sự kiện','building.admin3.L1',sequence(['Mở cửa kho','Chuyển mô hình','Chụp ảnh kiểm kê','Bàn giao sổ'],'Xếp việc theo nhật ký ca trực từ lúc mở kho đến khi bàn giao.',true)),
  make('P13','Đối chiếu ba lời khai','building.B',pairs([['Người chụp ảnh','Giữ phiếu mượn máy'],['Người dựng sân khấu','Giữ sơ đồ bục'],['Người phụ trách kho','Giữ sổ bàn giao']],'Ghép vai trò hư cấu với tài liệu người đó phụ trách.'),{requires:['E15']}),
  make('P14','So ảnh trưng bày','building.hall',{type:'anomaly',labels:['Biển ở bục số 1','Vị trí khung số 2','Cửa sau','Màu nền bàn'],answer:[1],prompt:'So hai ảnh sơ đồ sân khấu. Chọn chi tiết đã đổi vị trí.'}),
  make('P15','Liên kết chuỗi chứng cứ','building.admin3.L2',pairs([['Lịch đổi phòng','Thông báo ghép từ giấy'],['Giờ bàn giao','Dòng sự kiện ca trực'],['Chênh lệch vị trí khung','Đối chiếu ảnh sân khấu']],'Ghép từng câu hỏi với nguồn kiểm chứng.'),{requires:['E09','E10']}),
  make('P16','Khôi phục USB triển lãm','sports',[pairs([['Đầu tệp có nhãn H','Khối H'],['Đoạn giữa có nhãn M','Khối M'],['Kết thúc có nhãn T','Khối T']],'Ghép mã đầu, giữa và cuối của USB.'),sequence(['Đọc bản gốc','Ghép khối','Ghi bản sao'],'Khôi phục theo thứ tự đọc, ghép rồi sao lưu.',true)],{item:'usb|decodedUsb'}),
  make('P17','Giải mã tệp mô phỏng','building.lab.L3',code(['Header','Chỉ mục','Checksum'],'reverse'),{requires:['E11'],power:'building.lab'}),
  make('P18','Cổng truy cập CCTV','building.admin.L2',{type:'memory',labels:['◇ Phòng','○ Sân','△ Hành lang','□ Kho'],prompt:'Xem chuỗi trên thiết bị rồi nhập lại. Bạn có thể xem lại bất cứ lúc nào.'},{power:'building.admin'}),
  make('P19','Tìm khung CCTV bị thiếu','building.admin.L2',cards(['17:21 · Cửa mở','17:22 · Bục được kéo vào','17:24 · Bàn đã kê xong','17:25 · Cất dụng cụ'],[2],'Nhật ký kiểm tra có các khung liên tiếp 17:21–17:25. Chọn khung bắt đầu sau khoảng trống thời gian.'),{power:'building.admin'}),
  make('P20','Ghép dữ liệu sao lưu','building.lab.L3',tiles(['Đầu bản sao','Chỉ mục cảnh','Khối ảnh','Dấu kiểm cuối'],'Xếp đầu bản sao, chỉ mục, dữ liệu rồi dấu kiểm.'),{requires:['E12']}),
  make('P21','Vớt hộp nổi ở hồ','pond',board('route','Dẫn móc cứu hộ từ mép hồ đến phao mang hộp. Các ô đá và bụi sen không cho đi qua.')),
  make('P22','Sắp xếp lọ màu','building.lab.L1',sequence(['◇ Tím','○ Xanh','△ Đỏ','□ Vàng'],'Dùng cả hình trên nhãn và tên màu để đọc dãy trên giá.')),
  make('P23','Tìm sách theo mã','building.library',pairs([['Mục A · Lịch sử','A — Ngày hội qua ảnh'],['Mục B · Thiết kế','B — Khung và bố cục'],['Mục C · Khoa học','C — Ánh sáng trong phòng']],'Ghép mã kệ với nhãn đầu sách, sau đó nộp phiếu.')),
  make('P24','Chìa tủ đạo cụ','building.gym',pairs([['Chìa vạch I','Ổ có một rãnh'],['Chìa vạch II','Ổ có hai rãnh'],['Chìa vạch III','Ổ có ba rãnh']],'Đối chiếu số vạch với số rãnh trên ổ khóa.')),
  make('P25','Dời thùng chặn lối','building.storage.room.2',board('crate','Đẩy thùng trên sơ đồ vào ô đỗ. Bạn đẩy được nhưng không thể kéo thùng.')),
  bridge('P26','Bài kiểm tra Ngữ văn','room.A203','literature'),
  bridge('P27','Bài kiểm tra tiếng Anh','building.admin','english'),
  bridge('P28','Giải cứu Đăng','building.storage','rescue'),
  make('P29','Mở khóa cổng trường','gate',[
    pairs([['Tín hiệu nguồn','Đèn báo ổn định'],['Tín hiệu chắn đường','Cờ xác nhận lối trống'],['Tín hiệu mở','Mã chốt của tổ trực']],'Ghép trạng thái với tín hiệu trên khóa mô phỏng.'),
    code(['Nhãn ngoài','Nhãn giữa','Nhãn trong'],'reverse'),
  ],{phase:5,power:'exterior'}),
  make('P30','Xác minh hồ sơ triển lãm','building.admin3.L2',cards(['Phiếu có dấu và mã trùng','Trang rời thiếu mã đối chiếu','Bản sao không rõ nguồn','Tệp không có mốc giờ'],[0],'Chọn tài liệu có cả dấu tổ trực lẫn mã trùng với mục lục đã thu.'),{requires:['E07','E09','E11']}),
  make('P31','Ghép bộ chìa mô hình','building.storage.room.2',[pairs([['Nửa chìa hình lá','Khớp hình lá'],['Nửa chìa hình tròn','Khớp hình tròn'],['Nửa chìa hình vuông','Khớp hình vuông']],'Ghép các nửa theo mặt cắt.'),sequence(['Ghép thân','Giữ khớp','Thử trên ổ mô hình'],'Lắp thân và giữ khớp trước khi thử.',true)]),
  make('P32','Phân phối điện các khu','building.technical',{type:'balance',labels:['A · Nhà A','C · Dãy C','L · Phòng lab','S · Sân'],weights:[2,4,8,16],prompt:'Chọn mạch dự phòng theo số điểm. Các mạch đã thử sẽ dùng được cho thiết bị kiểm tra khi nguồn chính ngắt.'}),
  make('P33','Đồng hồ giấu mã','building.guard',dial(['Vòng giờ','Vòng phút','Vòng nhịp'],'reverse')),
  make('P34','Ghép bản đồ giao nhận','garden',tiles(['Tây bắc · Vườn','Đông bắc · Phòng lab','Tây nam · Nhà xe','Đông nam · Căn tin'],'Ghép bản đồ nhìn từ trên xuống. Đọc theo hàng từ tây sang đông.')),
  make('P35','Giải mã băng âm thanh','building.library',pattern('audio',['● Ngắn','▬ Dài'],'Phát đoạn kiểm tra hoặc đọc bản ký âm tương đương, rồi nhập lại.'),{requires:['E25']}),
  make('P36','Xếp lại hồ sơ lưu trữ','building.admin3.L3',tiles(['Bìa hồ sơ','Phiếu mở hồ sơ','Phiếu kiểm kê','Phiếu bàn giao','Dấu niêm phong'],'Sắp từ bìa đến trang niêm phong.')),
  make('P37','Quy luật trên hộp biểu tượng','building.C.L3',{type:'series',labels:['◇','○','△','□'],prompt:'Tìm ký hiệu còn thiếu bằng cách quan sát quy luật lặp trên hai hàng.'}),
  make('P38','Bộ bánh răng biểu diễn','building.gym',pairs([['Trục I · bánh nhỏ','Bánh 8 răng'],['Trục II · bánh vừa','Bánh 12 răng'],['Trục III · bánh lớn','Bánh 16 răng']],'Chọn bánh theo kích thước và số răng in trên khay.'),{requires:['E23']}),
  make('P39','Ghi nhớ tín hiệu đèn','building.technical',{type:'memory',labels:['◇ Đèn trắng','○ Đèn xanh','△ Đèn vàng','□ Đèn tím'],prompt:'Mở màn thử đèn, ghi nhớ thứ tự, rồi nhập theo hình hoặc tên.'}),
  make('P40','Ghép ảnh camera sân','building.admin.L2',tiles(['Trên trái','Trên phải','Dưới trái','Dưới phải'],'Đổi vị trí bốn mảnh ảnh. Đường chân trời ở trên, sân gạch ở dưới.','photo'),{requires:['E13'],power:'building.admin'}),
  make('P41','Lọc bản ghi thật và bản dựng','building.lab.L3',cards(['Có mã kiểm và nguồn gốc','Ngày ghi sớm hơn ngày tạo máy','Mất dấu người bàn giao','Mốc giờ nhảy lùi'],[0],'Chọn bản ghi có mã kiểm và nguồn gốc đối chiếu được.'),{requires:['E26','E27']}),
  make('P42','Mật thư ánh tím','building.C.L3',{type:'uv',labels:['Góc cửa','Mép bàn','Gáy sổ'],prompt:'Chuyển bộ lọc sang UV của hộp. Ghi ba dấu hiện theo thứ tự cửa, bàn, sổ.'},{requires:['E29']}),
  make('P43','Tìm dụng cụ trong sơ đồ kho','building.hall',board('route','Dò lối giữa các kiện sân khấu đến ô có biểu tượng dụng cụ.')),
  make('P44','Hộp khóa kép','building.B',[dial(['Vòng bạc','Vòng đồng','Vòng sắt']),sequence(['◇ Chốt trái','○ Chốt giữa','□ Chốt phải'],'Gạt các chốt theo dấu khắc ở nắp bên trong.')],{requires:['E30','E31']}),
  make('P45','Tổng hợp chứng cứ cuối','building.admin3.L2',[
    pairs([['Lịch triển lãm','Đối chiếu thông báo'],['Giờ kiểm kê','Băng đã kiểm'],['Vị trí khung','Ảnh ghép CCTV'],['Nguồn dữ liệu','Bản sao xác minh']],'Đưa mỗi kết luận về đúng nguồn.'),
    cards(['Đổi lịch có thông báo','Khung được chuyển theo biên bản','Bản dựng là chứng cứ gốc','CCTV đúng mốc kiểm kê'],[0,1,3],'Chọn các kết luận được hồ sơ đối chiếu. Bản dựng trong buổi tập không được coi là dữ liệu gốc.'),
  ],{requires:['E33','E34','E35','E36']}),
  make('P46','Bảng đèn sân thể chất','sports',board('lights','Bật cả chín đèn. Mỗi nút đảo đèn của chính nó và bốn ô kề cạnh.')),
  make('P47','Lịch bàn giao đạo cụ','building.hall',{...pattern('schedule',
    ['Giá vẽ','Hộp ảnh','Cuộn phông','Khay nhãn','Bảng lịch'],
    'Sắp thứ tự bàn giao từ sớm đến muộn theo các ghi chú còn lại.'),indirect:true}),
  make('P48','Mã ca trực thư viện','building.library',[
    {...pattern('schedule',['Mượn sổ','Chụp nhãn','Đổi ca','Kiểm kê','Giao sổ','Niêm phong'],'Dựng lại ca trực từ những ghi chú bị xáo.'),indirect:true},
    code(['Thẻ ca đầu','Thẻ ca giữa','Thẻ ca cuối'],'reverse'),
  ],{phase:2,requires:['E07']}),
  make('P49','Đối chiếu biên bản lưu trữ','building.admin3.L2',[
    cards(['Bản có dấu CK-31 và giờ nhận','Bản đề mục CK-31 thiếu giờ','Bản tổng duyệt có giờ nhưng thiếu dấu','Phiếu kèm có mã CK-31 và giờ giao'],[0,3],
      'Chọn hai giấy tờ có đủ mã CK-31 và mốc bàn giao.'),
    {...pattern('schedule',['Nhận thẻ','So dấu','Kiểm số trang','Ghép phiếu','Kiểm giờ','Niêm phong'],'Xếp lại chuỗi xác minh theo hồ sơ ca trực.'),indirect:true},
  ],{after:'P48',note:'Phiếu nhận và phiếu giao xác nhận hồ sơ từng được lưu với mã CK-31. Bản thiếu giờ chỉ là tài liệu tổng duyệt.'}),
  make('P50','Tín hiệu đường chuyển đồ','sports',[
    board('lights','Bật toàn bộ bảng chỉ đường. Mỗi công tắc đổi trạng thái đèn đó và đèn sát cạnh.'),
    {...pattern('schedule',['Kiện gỗ','Giá trưng bày','Hộp ảnh','Mô hình sân','Bục tròn','Khung kép'],'Dựng lại thứ tự chuyển đồ từ các ghi chú trên kiện.'),indirect:true},
  ],{phase:2}),
  make('P51','Dấu bàn giao bên hồ','pond',[
    board('route','Dẫn móc qua tuyến đánh dấu để lấy tấm nhãn của chuyến giao cuối.'),
    code(['Mép nhãn trên','Góc nhãn','Mép nhãn dưới'],'reverse'),
  ],{after:'P50',note:'Tấm nhãn bên hồ khớp chuyến giao mô hình đã ghi ở sân thể chất.'}),
  make('P52','Bộ nguồn bàn trình chiếu','building.lab.L2',[
    {type:'balance',labels:['A · Quạt','B · Chiếu','C · Đèn','D · Đọc','E · Âm','F · Dự phòng'],weights:[1,2,4,8,16,32],
      prompt:'Thử nguồn phụ của bàn trình chiếu. Chọn số nhánh và tổng tải theo phiếu.'},
    code(['Cầu A','Cầu B','Cầu C'],'sorted'),
  ],{phase:3}),
  make('P53','Khung màn chiếu lưu động','building.hall',[
    {...pattern('schedule',['Lấy cuộn','So bìa','Dựng khung','Căn hình','Đọc tem','Ghi giờ'],'Dùng các ghi chú còn lại để dựng quy trình kiểm tra màn chiếu.'),indirect:true},
    cards(['Khung ghi rõ lần chạy thử','Ảnh có tem bàn giao bản gốc','Tệp có giờ kiểm kê và mã nhận','Ảnh không rõ nguồn'],[1,2],
      'Giữ bản có tem bàn giao hoặc có đủ giờ kiểm kê và mã nhận.'),
  ],{after:'P52',note:'Bàn trình chiếu giữ được tem bàn giao và mốc giờ kiểm kê của hai tư liệu có nguồn rõ ràng.'}),

];

const evidenceRows=[
  ['Tin nhắn dời giờ triển lãm','Một tin nhắn trong sổ trực nhắc chuyển triển lãm sang chiều thứ sáu.','room.A203'],
  ['Nhật ký đội sắp xếp','Nhóm trực ghi rõ thứ tự nhận và cất mô hình sân trường.','building.C.L1'],
  ['Phiếu mượn máy quay','Máy quay của câu lạc bộ được mượn để ghi buổi tổng duyệt, không phải để ghi hồ sơ gốc.','building.B'],
  ['Lịch nhận chìa khóa','Tổ trực phát chìa khóa trưng bày sau khi kiểm vị trí bục.','building.guard'],
  ['Nhãn bàn giao bản gốc','Nhãn bản gốc mang hình thoi và phải có đầy đủ giờ giao nhận.','building.admin3.L1'],
  ['Sơ đồ gian sân khấu','Bục số 1 sát sân, khung số 2 ở bên trái mép bàn.','building.hall'],
  ['Mục lục sổ triển lãm','Trang mục lục có dấu tổ trực và mã CK-31.','building.library'],
  ['Tin đã khôi phục trên điện thoại','An nhận yêu cầu đem thông báo đến bàn kiểm để sửa lịch trên bản treo.','P01'],
  ['Thông báo ghép từ giấy','Bản đã ghép ghi đổi triển lãm sang chiều thứ sáu, có dấu tổ trực.','P11'],
  ['Dòng sự kiện ca trực','Nhật ký xác nhận chuyển mô hình trước khi chụp ảnh và bàn giao.','P12'],
  ['Bản USB đọc được','USB chứa ba khối xuất từ máy trưng bày và lưu được một bản sao.','P16'],
  ['Chỉ mục tệp đã giải mã','Mục lục tệp tách bản tổng duyệt khỏi bản kiểm kê.','P17'],
  ['Danh sách khung camera','Giữa hai ảnh 17:22 và 17:24 thiếu khung 17:23.','P19'],
  ['Đối chiếu chuỗi hồ sơ','Lịch, ảnh và thời điểm bàn giao dẫn về cùng đợt sắp lại triển lãm.','P15'],
  ['Phiếu phân vai triển lãm','Ba vai trò hư cấu là chụp ảnh, dựng sân khấu và giữ kho.','building.B'],
  ['Lời khai đã đối chiếu','Các phiếu mượn, sơ đồ và sổ bàn giao khớp lời người phụ trách.','P13'],
  ['Ghi chú góc ảnh','Khung số 2 bị dịch sang phải trong ảnh buổi tổng duyệt.','P14'],
  ['Sơ đồ dây mô phỏng','Các đầu phát và đầu thu ghép cùng hình. Đây là bảng giáo cụ của triển lãm.','P06'],
  ['Biên bản thử máy phát','Máy phát phục hồi được điện cho các mạch sân và tòa nhà.','P08'],
  ['Bản sao dự phòng','Đầu tệp, chỉ mục, khối ảnh và dấu kiểm còn đầy đủ.','P20'],
  ['Phiếu tra sách','Sách mã A ghi lịch triển lãm, B ghi bố cục và C ghi cách đọc ánh sáng.','P23'],
  ['Thông báo di chuyển đạo cụ','Một thùng được đưa sang chỗ đỗ để mở lối đưa mô hình vào kho.','P25'],
  ['Dấu niêm phong khóa dụng cụ','Ổ tủ đạo cụ có số rãnh trùng vạch chìa khóa.','P24'],
  ['Bản đồ bàn giao','Bốn góc ghi vườn, lab, nhà xe và căn tin.','P34'],
  ['Băng ký âm dưới hồ','Đồ nổi ở hồ có nhãn băng thử với dấu ngắn và dài.','P21'],
  ['Bản ghi đã giải mã','Băng thử xác nhận thời điểm chạy âm thanh là trước bàn giao.','P35'],
  ['Tem bộ bánh răng','Ba cỡ bánh 8, 12 và 16 răng được đánh số theo khay.','P38'],
  ['Nhãn ngăn kép','Hộp dùng vòng số ở ngoài và bộ chốt hình ở trong.','P44'],
  ['Quy luật hình trên nắp hộp','Ký hiệu trên hộp là dấu đọc trong bộ lọc UV.','P37'],
  ['Dấu UV đã đọc','Ba vị trí cửa, bàn, sổ là điểm mang tem hướng dẫn giấu dụng cụ.','P42'],
  ['Phiếu tìm dụng cụ','Ngăn xanh trong sơ đồ kho giữ bộ gá dùng khi bày mô hình.','P43'],
  ['Dấu mốc trong tủ triển lãm','Một bản nháp đề tên Nhóm Bản Sao nằm bên dãy C, kèm dấu cho biết hồ sơ gốc đã bị chép lại.','building.C.L3'],
  ['Hồ sơ đã đóng dấu đối chiếu','Mã CK-31 và dấu kiểm trùng trang mục lục.','P30'],
  ['Xác minh mốc âm thanh','Băng thử và ghi chú sau khi vớt khớp thời điểm bàn giao.','P35'],
  ['Ảnh CCTV ghép và xác nhận','Ảnh đủ bốn mảnh, thấy được đường mái và vị trí khung sau khi đổi.','P40'],
  ['Kết quả lọc dữ liệu','Bản giữ lại có mã kiểm và phiên bản; ba bản khác chỉ là dữ liệu tập.','P41'],
];
export const evidence=evidenceRows.map(([title,text,source],index)=>({
  id:'E'+String(index+1).padStart(2,'0'),title,text,source,
  category:index<14?'Chính':index<24?'Bổ sung':index<32?'Bí mật':'Xác minh',
}));
export const cashFinds=[
  {id:'M01',title:'Phong bì tiền lẻ',area:'building.canteen',value:8000},
  {id:'M02',title:'Hộp tiền hoàn ký gửi',area:'building.student-parking',value:5000},
  {id:'M03',title:'Túi tiền của tổ trực',area:'yard',value:6000},
  {id:'M04',title:'Tiền lẻ dưới ghế',area:'garden',value:4000},
];
export const areaNames={
 'building.A':'Nhà A','room.A203':'Lớp 11A2','building.B':'Nhà B','building.library':'Thư viện','building.gym':'Nhà thể chất',
 'building.guard':'Phòng trực','building.storage':'Kho','building.technical':'Trạm kỹ thuật','building.hall':'Nhà đa năng',
 'building.canteen':'Căn tin','building.C':'Dãy C','building.admin':'Nhà quản trị 2 tầng','building.admin3':'Nhà quản trị 3 tầng',
 'building.lab':'Nhà thực hành','building.student-parking':'Nhà xe học sinh',yard:'Sân chính',gate:'Cổng chính',garden:'Vườn',sports:'Sân thể chất',pond:'Hồ sen',
};
export function areaName(key){
  if(!key)return '';
  const best=Object.keys(areaNames).filter(id=>key===id||key.startsWith(id+'.')).sort((a,b)=>b.length-a.length)[0];
  return areaNames[best]??key;
}
