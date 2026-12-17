// KẾ HOẠCH CỦA BÉ — kế hoạch tháng cho từng bé, có phê duyệt.
//
// ĐỌC TRƯỚC KHI XOÁ BẤT CỨ THỨ GÌ Ở ĐÂY (Câu 2, trường trả lời 15/09/2026).
//
// Trong đợt phản hồi 35 câu, nhà trường viết: *"Class Progress bỏ đi vì đã
// lồng ghép trong lịch sinh hoạt rồi"*. Đọc theo nghĩa đen là xoá phân hệ này,
// và làm thế thì trường mất chỗ DUY NHẤT trong app để lập kế hoạch riêng cho
// từng bé, cộng quy trình duyệt, cộng phần tự điền của Báo cáo học tập.
//
// Thứ đã lồng ghép vào Lịch sinh hoạt là KẾ HOẠCH GIÁO DỤC — kế hoạch tháng
// của cả NHÓM, khoá `kehoach` trong `lib/modules.js`, gộp từ Đ148. Còn thứ
// mang tên "Class Progress" trong sổ lại chính là phân hệ này: kế hoạch tháng
// cho TỪNG BÉ. Hai thứ khác hẳn nhau, trùng tên là do sổ cũ đặt tên tiếng Anh.
//
// Đã hỏi thẳng và trường trả lời một chữ: **"Đúng"** — bỏ mục của cả nhóm,
// KHÔNG bỏ phần riêng từng bé. Nên phân hệ này ở nguyên, và câu trên không
// phải là căn cứ để gỡ nó.
//
// HAI RỦI RO ĐÃ ĐƯỢC NÊU TRƯỚC KHI VIẾT DÒNG ĐẦU TIÊN
//
//   1. KHỐI LƯỢNG NHẬP LIỆU CHO CÔ RẤT LỚN. Một nhóm 20 bé nhân 5 góc lĩnh
//      vực là 100 ô mỗi tháng. Bắt cô gõ 100 ô là bảo đảm phân hệ này bị bỏ
//      xó sau tháng thứ hai. Nên ở đây có ba đường tắt, và cả ba đều là
//      đường CHÍNH chứ không phải tiện ích thêm:
//
//        • "Đặt cả nhóm": gõ 5 dòng, cả 20 bé có kế hoạch, rồi sửa lẻ bé nào
//          khác. Cùng họ với "đặt nhanh cho cả nhóm" của Nhật ký ngày.
//        • "Chép tháng trước": một lần bấm, và những mục cô đã đánh dấu
//          "tiếp tục ở tháng sau" được mang sang trước tiên.
//        • Lưu CẢ NHÓM trong một giao dịch, không phải 20 lần bấm Lưu.
//
//   2. VẾ CUỐI THÁNG CỦA NHÀ TRƯỜNG CHẠM QUY TẮC 2. Nhà trường mô tả bước
//      cuối tháng bằng một cặp từ đúng/sai rồi ôn tiếp. Giữ nguyên tinh
//      thần — nhìn lại, và làm tiếp thứ chưa xong — nhưng đổi cách nói và đổi
//      cả cấu trúc dữ liệu: `ketQua` dùng đúng năm trạng thái của phân hệ Hành
//      trình học tập, không có giá trị nào là một trong cặp từ đó. Phần "ôn
//      tiếp" thành ô tích `tiepTucThangSau` — trung tính, và cũng chính là
//      việc-làm-tiếp mà QUY TẮC 5 đòi hỏi.
//
//      Chú thích này CỐ Ý không chép lại nguyên văn cặp từ kia. Bài test quét
//      cả chú thích, và một bộ canh có ngoại lệ "trong ngoặc kép thì không
//      tính" là một bộ canh có lỗ.
//
// ĐỢT 2 — PHẢN HỒI NHÀ TRƯỜNG 07/09, ba việc thêm vào tệp này:
//
//   • DANH MỤC BÀI HỌC theo góc lĩnh vực, cô TÍCH CHỌN thay vì gõ. Nhà trường:
//     "Từ những tên bài học có sẵn, cô sẽ tích chọn trong tháng đó bé sẽ được
//     học những bài nào, cần ôn tập thêm hay mở rộng thêm." Ô chữ tự do giữ
//     nguyên làm tuỳ chọn — hai cách lập cùng tồn tại, không cách nào bắt buộc.
//   • ĐỀ XUẤT SỬA kế hoạch ĐÃ DUYỆT: "Khi có điều chỉnh khác lộ trình ban đầu
//     thì có quyền đề xuất sửa, ghi rõ lý do rồi quản lý mới phê duyệt."
//   • NHÌN LẠI TỪNG BÀI ở HAI MỨC, chữ trung tính: "Đã thấy con làm được" và
//     "Tiếp tục cùng con". Bài "tiếp tục" tự được gợi ý khi lập tháng sau.
const { requireRole } = require('../../lib/auth');
const ngay = require('../../lib/ngay');
const huyHieu = require('../../lib/huy-hieu');
const baoNT = require('../../lib/bao-nha-truong');
const tbnv = require('../../lib/thong-bao-nv');
const tbb = require('../../lib/thong-bao-be');
const xlsx = require('../../lib/xlsx');

const THANG_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

// GÓC LĨNH VỰC của lớp học CASA (sáu góc của nhà trường + góc Thể chất Đ195)
// và CHƯƠNG TRÌNH của từng góc: MỘT bảng duy nhất ở `lib/goc-linh-vuc.js`, cùng
// bảng mà Hành trình, Báo cáo học tập và Xuất báo cáo đọc (09/12 — trước đó mỗi
// phân hệ giữ một bản chép). Lịch sử và lý do từng góc ghi ở tệp ấy.
const gocLv = require('../../lib/goc-linh-vuc');
const { GOC_LINH_VUC, MA_GOC } = gocLv;

// ===========================================================================
// MỖI GÓC THUỘC CHƯƠNG TRÌNH NÀO (Đ195, việc 22)
// ===========================================================================
//
// Nhà trường muốn màn Kế hoạch chia theo BA CHƯƠNG TRÌNH chứ không theo bảy
// góc. Nhưng hai cách chia ấy KHÔNG thay thế nhau, và đó là điều quan trọng
// nhất ở khối này:
//
//   • GÓC là thứ cô soạn và tích bài — mịn, và kế hoạch đã lưu đang trỏ vào
//     mã góc. Đổi nó là làm hỏng dữ liệu đã có, thứ Nguyên tắc số 1 cấm.
//   • CHƯƠNG TRÌNH là cách NHÌN, gộp mấy góc lại thành một tab cho đúng ba
//     nhóm cô của trường.
//
// Nên đây là một BẢN ĐỒ GỘP, không phải một cột mới: góc giữ nguyên, thêm một
// tầng nhìn ở trên. Không một dòng dữ liệu nào phải sửa.
//
// Mã chương trình dùng ĐÚNG mã nhóm cô của `lib/nhom-co.js` — không đặt bộ mã
// thứ hai cho cùng một khái niệm, vì hai bộ mã là hai bộ sẽ trôi khỏi nhau.
const nhomCo = require('../../lib/nhom-co');
// Bản đồ góc → chương trình đọc từ `lib/goc-linh-vuc.js` (xem đầu tệp). Góc lạ
// (dữ liệu cũ, hoặc trường tự thêm sau) về chương trình của cô phụ trách nhóm.
const { chuongTrinhCuaGoc } = gocLv;
// Ba tab, kèm danh sách góc của từng tab, để màn hình không phải tự gộp lại.
function tabChuongTrinh() {
  return nhomCo.NHOM.map(([ma, ten, ct]) => ({
    ma, ten, chuongTrinh: ct,
    goc: GOC_LINH_VUC.filter(([g]) => chuongTrinhCuaGoc(g) === ma).map(([g, t]) => ({ ma: g, ten: t })),
  }));
}

// BA NHÃN cho một bài đã tích — đúng ba chữ của nhà trường.
// Góp ý 06/10 (mục 6): trường gọi là "Dạy mới" — chữ của người dạy. Mã giữ
// nguyên 'hoc-moi' vì kế hoạch đã lưu và báo cáo học tập đang trỏ vào mã đó.
const NHAN_BAI = [
  ['hoc-moi', 'Dạy mới'],
  ['on-tap', 'Ôn tập'],
  ['mo-rong', 'Mở rộng'],
];
const MA_NHAN = NHAN_BAI.map(x => x[0]);
// Phản hồi trường 09/12 (mục 10): Montessori & Kỹ năng sống và Thể chất chỉ
// còn "Dạy mới" và "Ôn tập". Chỉ chặn GHI MỚI nhãn "Mở rộng" ở hai phần này;
// bài đã lưu "Mở rộng" từ trước vẫn đọc được và lưu lại giữ nguyên (Nguyên
// tắc số 1). Cambridge giữ ba nhãn. `NHAN_BAI` vẫn đủ ba để mọi chỗ ra chữ.
const CT_KHONG_MO_RONG = { 'chu-nhiem': 'Montessori & Kỹ năng sống', 'the-chat': 'Thể chất' };
const nhanMoiCuaCt = (ct) => (CT_KHONG_MO_RONG[ct] ? MA_NHAN.filter(m => m !== 'mo-rong') : MA_NHAN);
// Nhãn khi app tự mang bài sang tháng mới (gợi ý, chép tháng trước): hai phần
// không còn "Mở rộng" thì bài đó sang tháng mới là ôn tập.
function nhanSangThangMoi(nhan, gocLinhVuc) {
  return nhan === 'mo-rong' && CT_KHONG_MO_RONG[chuongTrinhCuaGoc(gocLinhVuc)] ? 'on-tap' : nhan;
}

// HAI MỨC NHÌN LẠI CHO TỪNG BÀI — CHỮ TRUNG TÍNH, ĐÚNG QUY TẮC 2.
//
// Nhà trường tả bước cuối tháng bằng một cặp từ đúng/sai. Ở đây giữ đúng hai
// mức như nhà trường cần, nhưng mức thứ hai là một VIỆC-LÀM-TIẾP ("tiếp tục
// cùng con"), không phải một dấu trừ. Và cũng chính nó là thứ được gợi ý sẵn
// khi lập kế hoạch tháng sau — QUY TẮC 5.
const KET_LUAN_BAI = [
  ['da-thay', 'Đã thấy con làm được'],
  ['tiep-tuc', 'Tiếp tục cùng con'],
];
const MA_KET_LUAN = KET_LUAN_BAI.map(x => x[0]);

// DANH MỤC MẶC ĐỊNH theo tinh thần Montessori, nạp LƯỜI khi bảng còn trống.
//
// Đây là điểm xuất phát để cô có thứ mà tích ngay ngày đầu, không phải bản
// chốt: văn phòng thêm / sửa / ẩn từng bài ở màn Quản trị. Không INSERT trong
// schema.sql vì tệp đó chạy mỗi lần khởi động và bộ kiểm tra lược đồ chỉ nhận
// CREATE.
const BAI_MAC_DINH = {
  'toan': [
    'Gậy số', 'Số nhám', 'Hộp con quay', 'Thẻ số và hạt', 'Hạt cườm vàng',
    'Bảng Seguin 1 (11–19)', 'Bảng Seguin 2 (10–99)', 'Chuỗi hạt 100', 'Bảng cộng', 'Bảng trừ',
  ],
  'tieng-viet': [
    'Trò chơi âm thanh', 'Chữ nhám', 'Bảng chữ rời', 'Hộp đồ vật – chữ cái',
    'Ghép từ ba âm', 'Thẻ từ – tranh', 'Đọc sách cùng cô', 'Kể chuyện theo tranh', 'Tô hình – cầm bút',
  ],
  'cambridge': [
    'Colours', 'Numbers 1–10', 'Animals', 'My family', 'Body parts',
    'Food', 'Shapes', 'Greetings & songs', 'Classroom objects', 'Weather',
    'Big and small', 'Patterns',
  ],
  'thuc-hanh-cuoc-song': [
    'Rót nước', 'Xúc hạt', 'Cài khuy', 'Gấp khăn', 'Lau bàn', 'Rửa tay',
    'Mang khay', 'Đi trên vạch', 'Mặc áo khoác', 'Cắm hoa', 'Tưới cây',
  ],
  'giac-quan': [
    'Tháp hồng', 'Cầu thang nâu', 'Gậy đỏ', 'Trụ có núm', 'Hộp màu 1', 'Hộp màu 2',
    'Hộp màu 3', 'Túi bí mật', 'Hộp âm thanh', 'Bảng nhám', 'Tam giác dựng hình',
  ],
  'van-hoa': [
    'Quả địa cầu cát – nước', 'Bản đồ ghép châu lục', 'Thẻ động vật – nơi sống',
    'Vòng đời của bướm', 'Chìm – nổi', 'Nam châm hút gì', 'Bộ phận của cây', 'Bốn mùa trong năm', 'Cờ các nước',
  ],
  // Bài mở màn cho góc Thể chất (Đ195, việc 22). Danh mục này cô sửa được
  // ngay trong app, nên đây chỉ là chỗ để cô thể chất không phải mở màn ra
  // trước một danh sách rỗng — một danh sách rỗng là chỗ người ta đóng app lại.
  'the-chat': [
    'Đi theo vạch', 'Bật xa tại chỗ', 'Ném bóng trúng đích', 'Bò chui qua cổng',
    'Đi thăng bằng trên ghế', 'Chuyền bóng qua đầu', 'Chạy đổi hướng theo hiệu lệnh',
    'Nhảy lò cò', 'Leo thang gióng', 'Khởi động cùng nhạc',
    'Xâu hạt theo mẫu', 'Cắt giấy theo đường thẳng',
  ],
};

// LĨNH VỰC CON (góp ý 20/10) — một tầng xếp mục NẰM TRÊN góc, không thay góc:
// kế hoạch đã lưu vẫn trỏ vào mã góc như cũ. Mỗi dòng: [mã, tên, góc cha, lứa
// mặc định của bài chưa gắn lứa (null = theo luật chung của `luaApDung`)].
//
// Chủ dự án đổi 03/12: Cambridge chỉ còn ba môn (bỏ mục 'tieng-anh' của nhà
// trẻ); góc Ngôn ngữ chia Tiếng Việt / Tiếng Anh; Thể chất KHÔNG chia mục nữa
// (bỏ 'van-dong-tho' / 'van-dong-tinh'). Mã đã bỏ vẫn còn trong bảng
// `kehoachbe_baihoc_con` — chỉ thôi đọc, bài mang nó coi như chưa xếp mục.
const LUA_MAU_GIAO = ['3-4', '4-5', '5-6'];
const LINH_VUC_CON = [
  ['cam-giao-tiep', 'Communication and Language', 'cambridge', LUA_MAU_GIAO],
  ['cam-toan', 'Maths', 'cambridge', LUA_MAU_GIAO],
  ['cam-kham-pha', "Let's Explore", 'cambridge', LUA_MAU_GIAO],
  ['ngon-ngu-viet', 'Tiếng Việt', 'tieng-viet', null],
  ['ngon-ngu-anh', 'Tiếng Anh', 'tieng-viet', ['0-3']],
];
// TIẾNG ANH CỦA MONTESSORI CHỈ CHO NHÀ TRẺ (chủ dự án 14/12: "môn tiếng Anh
// chỉ hiện với lớp nhà trẻ 15 tháng – 3 tuổi"; mẫu giáo học tiếng Anh ở
// Cambridge). Lứa này THẮNG lứa đã gắn trên bài: bài cũ lỡ gắn 3–4 vẫn chỉ
// hiện cho bé nhà trẻ, không cần ai sửa từng bài. Dữ liệu lứa giữ nguyên.
const LUA_BAT_BUOC = { 'ngon-ngu-anh': ['0-3'] };
function laMucConDangDung(ma) {
  return LINH_VUC_CON.some(([m]) => m === ma);
}
// CAMBRIDGE CHỈ CHO LỨA 3–6 (chủ dự án 03/12): nhà trẻ có Montessori & Kỹ năng
// sống và Thể chất. Kế hoạch Cambridge đã lưu của bé nhà trẻ vẫn đọc được —
// chỉ không lập mới.
const CT_CHI_MAU_GIAO = ['nuoc-ngoai'];
const GOC_CHI_MAU_GIAO = ['cambridge'];
// Môn Cambridge hiệu trưởng TẮT ĐƯỢC cho một cơ sở (góp ý 18/11): cơ sở chỉ
// dạy tiếng Anh thì "tắt 2 môn còn lại". Communication and Language là phần
// tiếng Anh nên không nằm ở đây.
const MON_TAT_DUOC = ['cam-toan', 'cam-kham-pha'];
function linhVucConHop(ma, goc) {
  return LINH_VUC_CON.some(([m, , g]) => m === ma && g === goc);
}
// LUẬT DUY NHẤT cho "bài này dùng cho lứa nào": bài gắn lứa thì theo lứa đã
// gắn; chưa gắn thì theo lứa mặc định của lĩnh vực con; không có nữa thì cho
// mẫu giáo 3–6. Bé nhà trẻ chỉ thấy bài gắn rõ '0-3'.
function luaApDung(lua, linhVucCon) {
  if (LUA_BAT_BUOC[linhVucCon]) return LUA_BAT_BUOC[linhVucCon].slice();
  if (lua.length) return lua;
  const con = LINH_VUC_CON.find(([m]) => m === linhVucCon);
  return (con && con[3]) || LUA_MAU_GIAO;
}

// Bài mặc định có lĩnh vực con — chỉ dùng khi nạp danh mục vào CSDL mới.
// Bài đã có trong CSDL đang chạy không bị xếp lại: đó là việc của văn phòng.
const CON_CUA_BAI_MAC_DINH = {
  'Colours': 'cam-giao-tiep', 'My family': 'cam-giao-tiep', 'Food': 'cam-giao-tiep',
  'Greetings & songs': 'cam-giao-tiep', 'Classroom objects': 'cam-giao-tiep',
  'Numbers 1–10': 'cam-toan', 'Shapes': 'cam-toan', 'Big and small': 'cam-toan', 'Patterns': 'cam-toan',
  'Animals': 'cam-kham-pha', 'Body parts': 'cam-kham-pha', 'Weather': 'cam-kham-pha',
};

// KHO BÀI NHÀ TRẺ (lứa 0–3) — điểm xuất phát cho nhóm nhà trẻ, văn phòng sửa /
// ẩn được như mọi bài khác. Mỗi dòng: [góc, lĩnh vực con, tên các bài]. Nạp
// đúng MỘT lần (dấu `DOT_NHA_TRE` ở bảng `kehoachbe_dot_nap`), kể cả vào CSDL
// đang chạy.
//
// Chủ dự án đổi 03/12: tiếng Anh nhà trẻ nằm ở Ngôn ngữ › Tiếng Anh, Thể chất
// không chia mục. CSDL đã nạp đợt này theo bố cục cũ thì đợt `DOT_NGON_NGU`
// dưới đây chuyển giúp.
const DOT_NHA_TRE = 'bai-nha-tre';
const BAI_NHA_TRE = [
  ['toan', '', ['Hộp thả hình khối', 'Xếp vòng theo cột', 'Đếm cùng cô 1–3', 'Phân loại to – nhỏ']],
  ['tieng-viet', 'ngon-ngu-viet', ['Gọi tên đồ vật thật', 'Giỏ đồ vật – tranh', 'Đồng dao', 'Xem sách tranh cùng cô']],
  ['tieng-viet', 'ngon-ngu-anh', ['Hello song', 'Animal sounds', 'Head shoulders knees and toes', 'Numbers 1–3', 'Bye-bye song']],
  ['thuc-hanh-cuoc-song', '', ['Tự cầm cốc', 'Tự xúc ăn', 'Cất giày lên kệ', 'Mở – đóng nắp hộp']],
  ['giac-quan', '', ['Giỏ kho báu', 'Hộp bóng vật thật', 'Lắc hộp âm thanh', 'Xếp tháp 3 khối']],
  ['van-hoa', '', ['Tranh con vật quen thuộc', 'Tưới cây cùng cô', 'Ngắm trời nắng, trời mưa', 'Hát về gia đình']],
  ['the-chat', '', ['Bò qua đường hầm', 'Đi men theo ghế', 'Đá bóng', 'Leo bậc thấp',
    'Bỏ hạt to vào lọ', 'Xé giấy', 'Nặn đất mềm', 'Xâu vòng to']],
];

// ĐỢT CHUYỂN NGÔN NGỮ (chủ dự án 03/12) — nạp đúng MỘT lần, dấu ở
// `kehoachbe_dot_nap`:
//   1. Bài góc Ngôn ngữ chưa xếp mục → mục "Tiếng Việt" (chỉ THÊM dòng mục con).
//   2. Mỗi bài NHÀ TRẺ đang dùng ở mục cũ 'tieng-anh' (lứa 0–3 hoặc chưa gắn
//      lứa) → một bài MỚI cùng tên, mô tả, lứa ở Ngôn ngữ › Tiếng Anh; bài cũ
//      được ẨN. Bài văn phòng đã gắn lứa mẫu giáo thì để nguyên ở Cambridge.
// Vì sao tạo bài mới thay vì đổi góc của bài cũ: kế hoạch đã lưu trỏ vào mã
// bài, và góc của bài quyết định nó thuộc PHẦN chương trình nào (trạng thái
// duyệt, ai được nhìn lại). Đổi góc là bài đã duyệt ở phần Cambridge nhảy sang
// phần Montessori — đổi nghĩa dữ liệu cũ. Bài cũ ẩn đi vẫn hiện đúng tên trong
// kế hoạch đã lập. Không DELETE dòng nào.
const DOT_NGON_NGU = 'ngon-ngu-0312';

// BỘ MỨC ĐÁNH GIÁ — đọc từ `lib/nhan-danh-gia.js`, nguồn chung của mọi phân
// hệ (Đ271): nhà trường thêm / ẩn mức, sửa chữ, ký tự quy ước (M/S/W/N/NA…)
// và diễn giải ở Quản trị → Cài đặt đánh giá. Lib không thuộc phân hệ nào, nên
// hai phân hệ cắm thêm vẫn không phụ thuộc nhau. Mọi bản ghi giữ MÃ mức.
const ndg = require('../../lib/nhan-danh-gia');
// "Tiếp tục ở tháng sau" (góp ý 06/10, mục 7): các cách mang bài sang tháng
// sau. Mã trùng mã nhãn bài (NHAN_BAI) — bài mang sang được tích đúng nhãn ấy.
// Góp ý 20/10 (N6): thêm "Mở rộng ở tháng sau". Cột `tiepTuc` là TEXT, chỉ thêm
// một giá trị, không đổi bảng.
const TIEP_TUC = [
  ['hoc-moi', 'Dạy mới ở tháng sau'],
  ['on-tap', 'Ôn tập ở tháng sau'],
  ['mo-rong', 'Mở rộng ở tháng sau'],
];
const MA_TIEP_TUC = TIEP_TUC.map(x => x[0]);
// Nhãn bài mang sang tháng sau của một dòng bài đã nhìn lại.
function nhanTiepTuc(m) {
  return nhanSangThangMoi(MA_TIEP_TUC.includes(m.tiepTuc) ? m.tiepTuc : 'on-tap', m.gocLinhVuc);
}

const TRANG_THAI_DUYET = ['nhap', 'cho-duyet', 'da-duyet', 'tra-lai'];

const TOI_DA_NOI_DUNG = 500;
const TOI_DA_NHAN_XET = 500;
const TOI_DA_MUC_MOI_BE = 12;
// Trần cho một lần lưu cả nhóm — nhóm đông nhất của trường vẫn dưới xa con số
// này, còn số lớn hơn thì gần như chắc chắn là lỗi ở phía gửi.
const TOI_DA_BE_MOT_LAN = 60;
// Trần cho số bài tích một bé một tháng, và cho tên / mô tả / lý do — đều là
// TRẦN chặn dữ liệu lỗi, không phải sàn nào về đứa trẻ.
const TOI_DA_BAI_MOI_BE = 40;
// Phần có trần riêng (chủ dự án 03/12): Cambridge theo lộ trình tuần — một
// tháng 4 tuần là 58–80 mục tiêu khác nhau của ba môn — nên 120. Bài của phần
// có trần riêng đếm riêng; các phần còn lại đếm chung trần 40 như cũ.
const TOI_DA_BAI_THEO_CT = { 'nuoc-ngoai': 120 };
const nhomTranBai = (ct) => (TOI_DA_BAI_THEO_CT[ct] ? ct : '');
const tranBai = (nhom) => TOI_DA_BAI_THEO_CT[nhom] || TOI_DA_BAI_MOI_BE;
// Giữ thứ tự, bỏ phần vượt trần của từng phần (chép tháng trước).
function catTheoTran(bai) {
  const dem = new Map();
  return bai.filter(m => {
    const nhom = nhomTranBai(chuongTrinhCuaGoc(m.gocLinhVuc));
    dem.set(nhom, (dem.get(nhom) || 0) + 1);
    return dem.get(nhom) <= tranBai(nhom);
  });
}
const TOI_DA_TEN_BAI = 120;
const TOI_DA_MO_TA = 300;
const TOI_DA_LY_DO = 500;
const TOI_DA_DE_XUAT_NOI_DUNG = 1500;
// Nạp danh sách bài từ Excel (03/12): trần tệp và số hàng — chặn tệp lỗi, một
// kho bài của trường chỉ vài trăm bài.
const TOI_DA_TEP_BAI = 2 * 1024 * 1024;
const TOI_DA_DONG_NAP = 500;
const COT_TEP_BAI = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];

// Bỏ dấu, chữ thường, chỉ giữ chữ và số — để so khớp chữ người dùng gõ.
function boDau(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
}

function thangNay() {
  return ngay.thangNay();
}

// ===========================================================================
// GÓP Ý 06/10 (mục 6) — BA CHƯƠNG TRÌNH, MỖI CÔ TỰ LƯU NHÁP VÀ GỬI DUYỆT
// ===========================================================================
//
// Mã chương trình là mã nhóm cô của `lib/nhom-co.js` (chu-nhiem = Montessori &
// Kỹ năng sống, nuoc-ngoai = Cambridge, the-chat = Thể chất chuyên sâu).
const MA_CT = nhomCo.NHOM.map(x => x[0]);
function gocCuaCt(ct) {
  return MA_GOC.filter(g => chuongTrinhCuaGoc(g) === ct);
}
// Chương trình bé học được theo lứa của kho bài: nhà trẻ không có Cambridge
// (chủ dự án 03/12). Chưa rõ lứa (thiếu ngày sinh) thì cả ba như trước.
function ctCuaLua(lua) {
  return lua === '0-3' ? MA_CT.filter(ct => !CT_CHI_MAU_GIAO.includes(ct)) : MA_CT.slice();
}
// Bài / mục đang có của một bản (mã bài, hoặc góc + nội dung) thì vẫn giữ
// được — luật chỉ chặn THÊM MỚI phần bé không học.
function tenNhomKhongHoc(ct) {
  return `Nhóm nhà trẻ không học phần ${nhomCo.CHUONG_TRINH[ct] || ct}`;
}

// LỨA TUỔI CỦA KHO BÀI: nhà trẻ (dưới 3 tuổi) và ba lứa 3–4, 4–5, 5–6 nhà
// trường đặt. Tính ở GIỮA tháng lập kế hoạch. Nhóm đã khai lứa (lib/lua-tuoi-
// nhom.js) thì lời khai thắng ngày sinh: nhóm nhà trẻ → kho nhà trẻ cho mọi bé;
// nhóm mẫu giáo → theo ngày sinh, thấp nhất là 3–4. Chưa khai: dưới 36 tháng
// dùng kho nhà trẻ. Đây là chỗ XẾP KHO BÀI, không phải nhận định về bé — không
// so bé với "chuẩn" nào (QUY TẮC 4).
const luaNhom = require('../../lib/lua-tuoi-nhom');
const LUA_KHO = [['0-3', 'Nhà trẻ (dưới 3 tuổi)'], ['3-4', '3–4 tuổi'], ['4-5', '4–5 tuổi'], ['5-6', '5–6 tuổi']];
const MA_LUA_KHO = LUA_KHO.map(x => x[0]);
function luaKhoCuaBe(dob, thang, khai = null) {
  if (khai === 'nha-tre') return '0-3';
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(String(dob)) || !THANG_RE.test(String(thang || ''))) return '';
  const [ns, ts, ds] = String(dob).split('-').map(Number);
  const [nm, tm] = String(thang).split('-').map(Number);
  let soThang = (nm - ns) * 12 + (tm - ts);
  if (15 < ds) soThang -= 1;
  if (khai !== 'mau-giao' && soThang < 36) return '0-3';
  if (soThang < 48) return '3-4';
  return soThang < 60 ? '4-5' : '5-6';
}
function luaKhoChoManHinh() {
  return LUA_KHO.map(([ma, ten]) => ({ ma, ten, macDinh: LUA_MAU_GIAO.includes(ma) }));
}
function linhVucConChoManHinh() {
  return LINH_VUC_CON.map(([ma, ten, gocLinhVuc, lua]) => ({ ma, ten, gocLinhVuc, lua: lua || LUA_MAU_GIAO,
    ...(LUA_BAT_BUOC[ma] ? { chiLua: LUA_BAT_BUOC[ma] } : {}) }));
}

// "11/2026" từ "2026-11", để tin báo ghi "tháng 11/2026" chứ không phải dạng
// máy "tháng 2026-11" (Đ261e).
function thangSo(thang) {
  const [n, t] = String(thang || '').split('-');
  return t ? `${Number(t)}/${n}` : String(thang || '');
}

function thangTruoc(thang) {
  const [nam, th] = thang.split('-').map(Number);
  const d = new Date(Date.UTC(nam, th - 2, 1));
  return d.toISOString().slice(0, 7);
}

function chuoi(v, tran) {
  return String(v == null ? '' : v).trim().slice(0, tran);
}

// Nạp bộ mặc định đúng MỘT LẦN, khi bảng còn trống. Văn phòng ẩn hết đi
// rồi thì bảng vẫn có dòng (active = 0) nên không nạp lại — ẩn là quyết
// định của trường, không phải một lỗi cần máy sửa.
//
// Kho nhà trẻ nạp theo DẤU ĐỢT, không theo "bảng trống": CSDL đang chạy
// cũng nhận được nó, đúng một lần. Chỉ INSERT — không UPDATE / DELETE dòng
// nào đã có. Nạp hỏng thì ném lỗi, bên gọi quyết định bỏ qua.
//
// Đặt ngoài phần đăng ký đường dẫn để dữ liệu mẫu (data/seed.js) dựng được kho
// y như máy chủ dựng, rồi tích bài từ kho cho bé mẫu.
function themBai(db, goc, ten, thuTu, linhVucCon, lua, luc) {
  const id = db.nextId('khbh');
  db.insert('kehoachbe_baihoc', { id, gocLinhVuc: goc, ten, moTa: '', thuTu, active: 1, nguoiTao: null, taoLuc: luc });
  if (linhVucCon) db.run('INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, ?, ?)', [id, linhVucCon, luc]);
  if (lua) db.run('INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, ?)', [id, lua]);
}
function napBaiNhaTre(db, luc) {
  for (const [goc, con, ds] of BAI_NHA_TRE) {
    const tiep = db.count('SELECT COALESCE(MAX(thuTu) + 1, 0) AS n FROM kehoachbe_baihoc WHERE gocLinhVuc = ?', [goc]);
    ds.forEach((ten, i) => themBai(db, goc, ten, tiep + i, con, '0-3', luc));
  }
  db.run('INSERT INTO kehoachbe_dot_nap (dot, luc) VALUES (?, ?)', [DOT_NHA_TRE, luc]);
}
function napNgonNgu(db, luc) {
  db.run(`INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc)
          SELECT id, 'ngon-ngu-viet', ? FROM kehoachbe_baihoc
           WHERE gocLinhVuc = 'tieng-viet' AND id NOT IN (SELECT baiHocId FROM kehoachbe_baihoc_con)`, [luc]);
  const cu = db.all('kehoachbe_baihoc',
    `SELECT b.* FROM kehoachbe_baihoc b JOIN kehoachbe_baihoc_con c ON c.baiHocId = b.id
      WHERE c.linhVucCon = 'tieng-anh' AND b.active = 1 ORDER BY b.thuTu, b.rowid`);
  for (const b of cu) {
    // Chỉ bài NHÀ TRẺ của mục cũ (lứa 0–3, hoặc chưa gắn lứa — mục 'tieng-anh'
    // mặc định là nhà trẻ). Bài văn phòng tự gắn lứa mẫu giáo giữ ở Cambridge.
    const lua = db.all('kehoachbe_baihoc_lua', 'SELECT lua FROM kehoachbe_baihoc_lua WHERE baiHocId = ?', [b.id]).map(r => r.lua);
    if (lua.length && !lua.includes('0-3')) continue;
    const daCo = db.first('kehoachbe_baihoc',
      `SELECT b.id FROM kehoachbe_baihoc b JOIN kehoachbe_baihoc_con c ON c.baiHocId = b.id
        WHERE b.gocLinhVuc = 'tieng-viet' AND c.linhVucCon = 'ngon-ngu-anh' AND b.ten = ? AND b.active = 1`, [b.ten]);
    if (!daCo) {
      const id = db.nextId('khbh');
      const thuTu = db.count("SELECT COALESCE(MAX(thuTu) + 1, 0) AS n FROM kehoachbe_baihoc WHERE gocLinhVuc = 'tieng-viet'");
      db.insert('kehoachbe_baihoc', { id, gocLinhVuc: 'tieng-viet', ten: b.ten, moTa: b.moTa || '', thuTu, active: 1, nguoiTao: null, taoLuc: luc });
      db.run("INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, 'ngon-ngu-anh', ?)", [id, luc]);
      for (const l of (lua.length ? lua : ['0-3'])) db.run('INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, ?)', [id, l]);
    }
    db.run('UPDATE kehoachbe_baihoc SET active = 0 WHERE id = ?', [b.id]);
  }
  db.run('INSERT INTO kehoachbe_dot_nap (dot, luc) VALUES (?, ?)', [DOT_NGON_NGU, luc]);
}
function napDanhMuc(db) {
  const luc = new Date().toISOString();
  const daNap = (dot) => !!db.count('SELECT COUNT(*) AS n FROM kehoachbe_dot_nap WHERE dot = ?', [dot]);
  if (!db.count('SELECT COUNT(*) AS n FROM kehoachbe_baihoc')) {
    db.tx(() => {
      for (const [goc, ds] of Object.entries(BAI_MAC_DINH)) {
        ds.forEach((ten, i) => themBai(db, goc, ten, i, CON_CUA_BAI_MAC_DINH[ten] || '', null, luc));
      }
      napBaiNhaTre(db, luc);
    });
  } else if (!daNap(DOT_NHA_TRE)) {
    db.tx(() => napBaiNhaTre(db, luc));
  }
  if (!daNap(DOT_NGON_NGU)) db.tx(() => napNgonNgu(db, luc));
}

// ===========================================================================
// LỘ TRÌNH CAMBRIDGE THEO TUẦN (Đ275) — BỘ ĐỌC TỆP
// ===========================================================================
//
// Tệp "Kế hoạch theo tuần" của Cambridge Early Years 1–3: 6 Block × 5 tuần,
// mỗi hàng là một learning statement ở một tuần, kèm Loại Focus / Ongoing /
// Partial; trang "Chưa có hoạt động" kể statement không có tuần nào. EY1 →
// lứa 3–4, EY2 → 4–5, EY3 → 5–6. Câu chữ là của Cambridge — trường nạp bằng
// nút, kho mã không chứa bản sao nào.
//
// Hàm THUẦN: đọc tệp → { lua, linhVucCon, tuan, mucTieu, canhBao } hoặc
// { loi }. Không ghi gì. Đặt ngoài phần đăng ký đường dẫn để chạy tay được
// trên tệp thật và để bài test gọi thẳng.
const LUA_THEO_EY = { 1: '3-4', 2: '4-5', 3: '5-6' };
// Nhãn loại như tệp gốc của Cambridge (chủ dự án 04/12) — mã không đổi.
const LOAI_MUC_TIEU = [['focus', 'Focus'], ['ongoing', 'Ongoing'], ['partial', 'Partial']];
const TOI_DA_MUC_TIEU = 600;
const TOI_DA_MA_MUC_TIEU = 40;
const TOI_DA_TUAN_LAN = 80;
const TOI_DA_MUC_TUAN = 40;
const TOI_DA_HANG_LO_TRINH = 1500;

// Môn Cambridge từ một đoạn chữ đã bỏ dấu (tiêu đề "Đọc trước" hoặc tên tệp).
function monLoTrinh(chu) {
  if (/\b(communication|esl|cll)\b/.test(chu)) return 'cam-giao-tiep';
  if (/\bmath/.test(chu)) return 'cam-toan';
  if (/\bexplore\b/.test(chu)) return 'cam-kham-pha';
  return '';
}

// Hàng tiêu đề (trong 6 hàng đầu) có đủ các cột `can` (so theo boDau).
function hangTieuDe(trang, can) {
  for (let r = 0; r < Math.min(6, trang.hang.length); r++) {
    const o = (trang.hang[r] || []).map(boDau);
    if (can.every(k => o.some(x => x === k || x.startsWith(`${k} `)))) return r;
  }
  return -1;
}

function cotLoTrinh(hang) {
  const cot = {};
  (hang || []).forEach((x, i) => {
    const t = boDau(x);
    const dat = (k) => { if (cot[k] === undefined) cot[k] = i; };
    if (t === 'block') dat('soBlock');
    else if (t.startsWith('tuan chung')) dat('tuanChung');
    else if (t === 'tuan') dat('soTuan');
    else if (t === 'ma') dat('ma');
    else if (t.startsWith('learning statement')) dat('ten');
    else if (t === 'loai') dat('loai');
    else if (t === 'nhom chinh' || t === 'linh vuc') dat('nhom');
    else if (t === 'mang' || t === 'mon mang') dat('mang');
  });
  return cot;
}

function docTepLoTrinh(buf, tenTep = '') {
  const tenHien = String(tenTep || 'Excel');
  const bang = xlsx.doc(buf);
  const loiDang = `Tệp "${tenHien}" không phải lộ trình Cambridge theo tuần: cần trang "Kế hoạch theo tuần" có các cột Block, Tuần, Tuần chung, Mã, Learning statement, Loại.`;
  let trang = bang.find(b => boDau(b.ten).startsWith('ke hoach theo tuan'));
  let dau = trang ? hangTieuDe(trang, ['ma', 'learning statement']) : -1;
  if (!trang) {
    for (const b of bang) {
      const r = hangTieuDe(b, ['ma', 'learning statement', 'loai']);
      if (r >= 0) { trang = b; dau = r; break; }
    }
  }
  if (!trang || dau < 0) return { loi: loiDang };
  const cot = cotLoTrinh(trang.hang[dau]);
  if (cot.ma === undefined || cot.ten === undefined || cot.loai === undefined
    || (cot.tuanChung === undefined && (cot.soBlock === undefined || cot.soTuan === undefined))) {
    return { loi: loiDang };
  }

  // LỨA: "CAMBRIDGE EARLY YEARS n" ở ô đầu trang "Đọc trước" (không có thì ô
  // đầu của mọi trang), đối chiếu với "EYn" trong tên tệp.
  const docTruoc = bang.find(b => boDau(b.ten).startsWith('doc truoc'));
  const oDau = (b) => String(((b && b.hang[0]) || [])[0] == null ? '' : b.hang[0][0]);
  const tieuDe = (docTruoc && /EARLY\s+YEARS\s*\d/i.test(oDau(docTruoc)) ? oDau(docTruoc) : '')
    || bang.map(oDau).find(x => /EARLY\s+YEARS\s*\d/i.test(x)) || '';
  const eyTieuDe = (/EARLY\s+YEARS\s*(\d)/i.exec(tieuDe) || [])[1];
  const eyTen = (/EY\s*_?(\d)/i.exec(tenHien) || [])[1];
  if (eyTieuDe && eyTen && eyTieuDe !== eyTen) {
    return { loi: `Tệp "${tenHien}" ghi EARLY YEARS ${eyTieuDe} nhưng tên tệp là EY${eyTen} — kiểm tra lại tệp.` };
  }
  const ey = eyTieuDe || eyTen;
  const lua = LUA_THEO_EY[ey];
  if (!lua) {
    return { loi: ey
      ? `Tệp "${tenHien}" là Cambridge Early Years ${ey} — app chỉ nhận Early Years 1, 2, 3 (lứa 3–4, 4–5, 5–6 tuổi).`
      : `Tệp "${tenHien}" chưa cho biết Early Years mấy: cần dòng "CAMBRIDGE EARLY YEARS 1/2/3" ở trang "Đọc trước", hoặc tên tệp có EY1/EY2/EY3.` };
  }
  // MÔN: phần sau dấu gạch của tiêu đề, dự phòng tên tệp.
  const linhVucCon = monLoTrinh(boDau(tieuDe.split(/[–—-]/).slice(1).join(' '))) || monLoTrinh(boDau(tenHien));
  if (!linhVucCon) {
    return { loi: `Tệp "${tenHien}" chưa cho biết môn nào: tiêu đề hoặc tên tệp cần có Communication and Language (ESL), Maths hoặc Let's Explore.` };
  }

  const canhBao = [];
  const o = (h, k) => (cot[k] === undefined || h[cot[k]] == null ? '' : String(h[cot[k]]).trim());
  const so = (v) => { const k = /\d+/.exec(String(v == null ? '' : v)); return k ? Number(k[0]) : null; };
  const tuan = new Map();
  const mucTieu = new Map();
  const thuTuGap = new Map();
  let soHang = 0;
  for (let r = dau + 1; r < trang.hang.length; r++) {
    const h = trang.hang[r] || [];
    const hang = r + 1;
    if (!h.some(x => String(x == null ? '' : x).trim())) continue;
    if (++soHang > TOI_DA_HANG_LO_TRINH) return { loi: `Tệp "${tenHien}" có quá ${TOI_DA_HANG_LO_TRINH} hàng — đây không giống tệp lộ trình một môn.` };
    const chan = (loi) => canhBao.push({ hang, chan: true, loi: `Hàng ${hang}: ${loi}` });
    const soBlock = so(o(h, 'soBlock'));
    const soTuan = so(o(h, 'soTuan'));
    let tuanChung;
    if (cot.tuanChung !== undefined) {
      const v = h[cot.tuanChung];
      tuanChung = typeof v === 'number' ? v : (/^\s*\d+\s*$/.test(String(v == null ? '' : v)) ? Number(v) : null);
    } else if (soBlock && soTuan) {
      const k = `${soBlock}|${soTuan}`;
      if (!thuTuGap.has(k)) thuTuGap.set(k, thuTuGap.size + 1);
      tuanChung = thuTuGap.get(k);
    }
    if (!Number.isInteger(tuanChung) || tuanChung < 1) { chan('chưa rõ tuần (cột "Tuần chung" cần là số 1, 2, 3…).'); continue; }
    const ma = o(h, 'ma');
    if (!ma) { chan('chưa có mã learning statement.'); continue; }
    if (ma.length > TOI_DA_MA_MUC_TIEU) { chan(`mã dài quá ${TOI_DA_MA_MUC_TIEU} ký tự.`); continue; }
    const ten = o(h, 'ten').replace(/\s+/g, ' ');
    if (!ten) { chan(`mã ${ma} chưa có learning statement.`); continue; }
    if (ten.length > TOI_DA_MUC_TIEU) { chan(`learning statement của ${ma} dài quá ${TOI_DA_MUC_TIEU} ký tự.`); continue; }
    const chuLoai = o(h, 'loai');
    let loai = boDau(chuLoai);
    if (!LOAI_MUC_TIEU.some(([m]) => m === loai)) {
      if (chuLoai) canhBao.push({ hang, chan: false, loi: `Hàng ${hang}: Loại "${chuLoai}" app chưa biết (chỉ có Focus, Ongoing, Partial) — để trống loại.` });
      loai = '';
    }
    const cu = mucTieu.get(ma);
    if (!cu) mucTieu.set(ma, { ma, ten, nhom: o(h, 'nhom'), mang: o(h, 'mang'), coTuan: true });
    else if (cu.ten !== ten) canhBao.push({ hang, chan: false, loi: `Hàng ${hang}: mã ${ma} có câu khác hàng trước — app giữ câu gặp đầu tiên.` });
    if (!tuan.has(tuanChung)) tuan.set(tuanChung, { tuanChung, soBlock, soTuan, muc: [] });
    const t = tuan.get(tuanChung);
    if (t.muc.some(m => m.ma === ma)) {
      canhBao.push({ hang, chan: false, loi: `Hàng ${hang}: mã ${ma} lặp lại trong cùng tuần ${tuanChung} — app bỏ qua hàng này.` });
      continue;
    }
    t.muc.push({ ma, loai });
  }
  if (tuan.size > TOI_DA_TUAN_LAN) return { loi: `Tệp "${tenHien}" có quá ${TOI_DA_TUAN_LAN} tuần — lộ trình một môn chỉ vài chục tuần.` };
  const tuanDay = [...tuan.values()].find(t => t.muc.length > TOI_DA_MUC_TUAN);
  if (tuanDay) return { loi: `Tệp "${tenHien}": tuần ${tuanDay.tuanChung} có quá ${TOI_DA_MUC_TUAN} mục tiêu.` };

  const chua = bang.find(b => boDau(b.ten).startsWith('chua co hoat dong'));
  const dauChua = chua ? hangTieuDe(chua, ['ma', 'learning statement']) : -1;
  if (dauChua >= 0) {
    const cotChua = cotLoTrinh(chua.hang[dauChua]);
    const oc = (h, k) => (cotChua[k] === undefined || h[cotChua[k]] == null ? '' : String(h[cotChua[k]]).trim());
    for (let r = dauChua + 1; r < chua.hang.length; r++) {
      const h = chua.hang[r] || [];
      const ma = oc(h, 'ma');
      const ten = oc(h, 'ten').replace(/\s+/g, ' ');
      if (!ma || !ten || mucTieu.has(ma)) continue;
      const hang = `"${chua.ten}" ${r + 1}`;
      if (ma.length > TOI_DA_MA_MUC_TIEU || ten.length > TOI_DA_MUC_TIEU) {
        canhBao.push({ hang, chan: true, loi: `Trang "${chua.ten}" hàng ${r + 1}: mã hoặc learning statement dài quá.` });
        continue;
      }
      mucTieu.set(ma, { ma, ten, nhom: oc(h, 'nhom'), mang: oc(h, 'mang'), coTuan: false });
    }
  }
  if (!mucTieu.size) return { loi: `Tệp "${tenHien}" chưa có hàng mục tiêu nào ở trang "${trang.ten}".` };

  // Chữ số đầu của mã là số Early Years (1CLc.01, 2CL.ESLc.03) — lệch thì nhắc,
  // không chặn: tệp có thể đúng mà mã ghi theo cách khác.
  const lech = [...mucTieu.keys()].filter(m => /^\d/.test(m) && m[0] !== String(ey));
  if (lech.length) {
    canhBao.push({ hang: null, chan: false,
      loi: `${lech.length} mã không bắt đầu bằng số ${ey} của Early Years ${ey} (ví dụ ${lech.slice(0, 3).join(', ')}) — kiểm tra lại tệp có đúng lứa không.` });
  }
  return {
    lua, linhVucCon,
    tuan: [...tuan.values()].sort((a, b) => a.tuanChung - b.tuanChung),
    mucTieu: [...mucTieu.values()],
    canhBao,
  };
}

// ===========================================================================
// BLOCK VÀ TUẦN CỦNG CỐ CỦA LỘ TRÌNH (Đ276)
// ===========================================================================
//
// Tuần thuộc block nào = cột `soBlock` (tuần từ tệp, tuần củng cố, tuần chèn
// từ Đ276). Tuần chèn đời Đ275 không có `soBlock`: lấy block của tuần đứng
// TRƯỚC gần nhất có block, không có thì của tuần đứng SAU gần nhất, làn rỗng
// thì Block 1. Chỉ tính khi đọc — không UPDATE dòng cũ nào.
// `tuan`: các tuần của MỘT làn theo thứ tự (kể cả tuần đang ẩn).
function blockHieuLuc(tuan) {
  const kq = new Map();
  let truoc = null;
  const cho = [];
  for (const t of tuan) {
    if (t.soBlock != null) {
      for (const id of cho) kq.set(id, truoc != null ? truoc : t.soBlock);
      cho.length = 0;
      truoc = t.soBlock;
      kq.set(t.id, t.soBlock);
    } else if (truoc != null) {
      kq.set(t.id, truoc);
    } else {
      cho.push(t.id);
    }
  }
  for (const id of cho) kq.set(id, 1);
  return kq;
}

// Thứ tự tuần của một làn: đánh lại 10, 20, 30… theo `ids` (cả tuần đang ẩn).
// Bên gọi bọc giao dịch — đánh lại dở dang là hai tuần trùng chỗ.
function danhSoLaiTuan(db, lua, linhVucCon, ids) {
  ids.forEach((id, i) => db.run('UPDATE kehoachbe_lotrinh_tuan SET thuTu = ? WHERE id = ? AND lua = ? AND linhVucCon = ?',
    [(i + 1) * 10, id, lua, linhVucCon]));
}

// Hai tuần củng cố cuối mỗi block của một làn. Với mỗi block có trong các tuần
// TỪ TỆP của làn, mỗi tuần "Củng cố 1", "Củng cố 2": giữ chỗ trong bảng khoá
// trước; chỉ khi giữ được (chưa từng có) mới chèn tuần ngay sau tuần cuối của
// block. Bên gọi bọc giao dịch. Trả số tuần đã chèn.
function napCungCo(db, lua, linhVucCon, luc) {
  const lan = db.all('kehoachbe_lotrinh_tuan',
    'SELECT id, soBlock, tuanChung FROM kehoachbe_lotrinh_tuan WHERE lua = ? AND linhVucCon = ? ORDER BY thuTu, rowid',
    [lua, linhVucCon]);
  const cacBlock = [...new Set(lan.filter(t => t.tuanChung != null && t.soBlock != null).map(t => t.soBlock))]
    .sort((a, b) => a - b);
  let soMoi = 0;
  for (const b of cacBlock) {
    for (const thu of [1, 2]) {
      const tuanId = db.nextId('khlt');
      const giu = db.run(`INSERT OR IGNORE INTO kehoachbe_lotrinh_cung_co (lua, linhVucCon, soBlock, thu, tuanId, taoLuc)
                          VALUES (?, ?, ?, ?, ?, ?)`, [lua, linhVucCon, b, thu, tuanId, luc]);
      if (giu.changes !== 1) continue;
      db.insert('kehoachbe_lotrinh_tuan', { id: tuanId, lua, linhVucCon, thuTu: 0, ten: `Củng cố ${thu}`, soBlock: b, soTuan: null,
        tuanChung: null, active: 1, nguoiTao: null, taoLuc: luc, capNhatLuc: luc });
      const block = blockHieuLuc(lan);
      let cuoi = -1;
      lan.forEach((t, i) => { if (block.get(t.id) === b) cuoi = i; });
      lan.splice(cuoi + 1, 0, { id: tuanId, soBlock: b, tuanChung: null });
      soMoi++;
    }
  }
  if (soMoi) danhSoLaiTuan(db, lua, linhVucCon, lan.map(t => t.id));
  return soMoi;
}

// LỊCH BLOCK (Đ276): nhóm đặt ngày bắt đầu Block 1 + số tuần mỗi block (mặc
// định 7 — "áng chừng 7 tuần cho 1 block"); một bé sửa riêng được "đang học
// Block n từ ngày …". Không trừ tuần nghỉ: lệch thì đặt lại ngày — từ 09/12
// đặt được ngày bắt đầu / kết thúc của từng block (`kehoachbe_block_lich_moc`).
const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const SO_TUAN_BLOCK_MAC_DINH = 7;
const SO_TUAN_BLOCK_IT_NHAT = 4;
const SO_TUAN_BLOCK_NHIEU_NHAT = 12;
const SO_BLOCK_MAC_DINH = 6;
function ngayHopLe(s) {
  if (!NGAY_RE.test(String(s || ''))) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function congNgay(s, n) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const ngayDuCua = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
// Thân yêu cầu có gửi trường này không — KHÔNG GỬI = KHÔNG ĐỤNG.
function coTruong(o, khoa) {
  return Object.prototype.hasOwnProperty.call(o || {}, khoa);
}
// Lịch hiệu lực của một bé: lịch riêng có ngày thắng lịch nhóm; không có cả
// hai → null (màn hình mời đặt lịch).
function lichHieuLuc(lich, rieng) {
  if (rieng && rieng.ngayBatDau) {
    return { nguon: 'rieng', blockBatDau: rieng.blockBatDau, ngayBatDau: rieng.ngayBatDau,
      soTuanBlock: lich ? lich.soTuanBlock : SO_TUAN_BLOCK_MAC_DINH };
  }
  if (lich) return { nguon: 'nhom', blockBatDau: 1, ngayBatDau: lich.ngayBatDau, soTuanBlock: lich.soTuanBlock };
  return null;
}
const blockDauCua = (hl, soBlockToiDa) => Math.min(Math.max(1, hl.blockBatDau), soBlockToiDa);
// Khoảng ngày của Block b0…N — MỌI chỗ hỏi "ngày X thuộc block nào" / "block n
// từ ngày nào tới ngày nào" đi qua đây (kế hoạch block, ngày ghi vào kế hoạch
// mà gia đình và báo cáo đọc, nhìn lại cuối block).
//
// `moc` (09/12, mục 6): Map soBlock → { tuNgay, denNgay } của block đã đặt
// ngày riêng. Block không có mốc bắt đầu ngay sau ngày kết thúc của block
// trước, dài `soTuanBlock` tuần; block đầu luôn bắt đầu ở `ngayBatDau` (mốc
// của nó chỉ mang ngày kết thúc). Không có mốc nào thì y như trước 09/12.
//
// Block đang học hôm nay = block đầu tiên chưa kết thúc: trước ngày bắt đầu là
// b0 ("sắp bắt đầu"), giữa hai block (kỳ nghỉ) là block sắp tới, qua block N
// vẫn là N.
function cacBlockCua(hl, soBlockToiDa, homNay, moc = null) {
  if (!hl) return [];
  const dai = 7 * hl.soTuanBlock;
  const b0 = blockDauCua(hl, soBlockToiDa);
  const ra = [];
  let tuNgay = hl.ngayBatDau;
  for (let b = b0; b <= soBlockToiDa; b++) {
    const m = moc && moc.get(b);
    if (m && b > b0) tuNgay = m.tuNgay;
    const denNgay = m ? m.denNgay : congNgay(tuNgay, dai - 1);
    ra.push({ soBlock: b, tuNgay, denNgay });
    tuNgay = congNgay(denNgay, 1);
  }
  const hienTai = (ra.find(x => x.denNgay >= homNay) || ra[ra.length - 1]).soBlock;
  return ra.map(x => ({ ...x, hienTai: x.soBlock === hienTai }));
}
// Lỗi đầu tiên của một dãy block (kết thúc không trước bắt đầu, block sau bắt
// đầu sau khi block trước kết thúc); '' nếu hợp lệ.
function loiDayBlock(ds) {
  let truoc = null;
  for (const x of ds) {
    if (x.denNgay < x.tuNgay) return `Block ${x.soBlock}: ngày kết thúc phải từ ngày bắt đầu (${ngayDuCua(x.tuNgay)}) trở đi`;
    if (truoc && x.tuNgay <= truoc.denNgay) {
      return `Block ${x.soBlock} phải bắt đầu sau ngày kết thúc của Block ${truoc.soBlock} (${ngayDuCua(truoc.denNgay)})`;
    }
    truoc = x;
  }
  return '';
}
// Ngày từng block màn hình gửi lên (`cacBlock`: [{ soBlock, tuNgay, denNgay }])
// → mốc riêng. Chỉ block có ngày KHÁC dãy mặc định mới thành mốc: lưu lại đúng
// các ngày đang thấy mà không chỉnh gì thì không sinh mốc nào. Block đầu phải
// bắt đầu đúng `ngayBatDau`. Trả { moc } hoặc { loi } (chưa kiểm dãy —
// bên gọi kiểm bằng `loiDayBlock`).
function docMocBlock(ds, hl, soBlockToiDa) {
  if (!Array.isArray(ds) || ds.length > soBlockToiDa) return { loi: 'Ngày từng block chưa đúng dạng' };
  const b0 = blockDauCua(hl, soBlockToiDa);
  const theo = new Map();
  for (const x of ds) {
    const so = Number((x || {}).soBlock);
    if (!Number.isInteger(so) || so < b0 || so > soBlockToiDa) return { loi: `Block chỉ từ ${b0} đến ${soBlockToiDa}` };
    if (theo.has(so)) return { loi: `Block ${so} ghi hai lần` };
    const tuNgay = String(x.tuNgay || '').slice(0, 10);
    const denNgay = String(x.denNgay || '').slice(0, 10);
    if (!ngayHopLe(tuNgay) || !ngayHopLe(denNgay)) {
      return { loi: `Block ${so}: ngày bắt đầu và ngày kết thúc cần dạng ngày, ví dụ 2026-09-07` };
    }
    if (so === b0 && tuNgay !== hl.ngayBatDau) {
      return { loi: `Block ${so} bắt đầu đúng ngày bắt đầu đã chọn (${ngayDuCua(hl.ngayBatDau)})` };
    }
    theo.set(so, { tuNgay, denNgay });
  }
  const dai = 7 * hl.soTuanBlock;
  const moc = new Map();
  let tuNgay = hl.ngayBatDau;
  for (let b = b0; b <= soBlockToiDa; b++) {
    const x = theo.get(b);
    const macDinh = { tuNgay, denNgay: congNgay(tuNgay, dai - 1) };
    const that = x || macDinh;
    if (x && (x.tuNgay !== macDinh.tuNgay || x.denNgay !== macDinh.denNgay)) moc.set(b, x);
    tuNgay = congNgay(that.denNgay, 1);
  }
  return { moc };
}
// Năm học suy từ một ngày ('2026-2027') với mốc 01/08 — cùng mốc đầu năm học
// của app (`dauNamHoc`, lib/lich-su-lop.js). Chỉ dùng khi nhóm lớp không ghi
// năm học (xem `namHocTheoLich`).
function namHocCua(ngayBatDau) {
  const y = Number(ngayBatDau.slice(0, 4));
  return Number(ngayBatDau.slice(5, 7)) >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}
// Năm học của bé = năm học của NHÓM LỚP bé đang học (cột `year` — chuyển năm
// học là tạo nhóm mới mang năm mới, routes/schoolyear.js). Không suy từ ngày
// bắt đầu Block 1: văn phòng dời ngày đó qua 01/08 thì mọi kế hoạch đã lập sẽ
// bị coi là của năm khác — cô thấy "Chưa lập", bản chờ duyệt biến khỏi màn
// Duyệt, gửi lại là sinh bản thứ hai. Nhóm không ghi năm học (dữ liệu rất cũ)
// mới suy từ ngày: Block 1 của lịch nhóm; chỉ có lịch riêng thì ngày Block 1
// suy ngược từ "Block n từ ngày …"; chưa có lịch thì hôm nay.
function namHocTheoLich(lop, lich, rieng, homNay) {
  const nam = String((lop && lop.year) || '').trim();
  if (/^\d{4}-\d{4}$/.test(nam)) return nam;
  if (lich) return namHocCua(lich.ngayBatDau);
  const hl = lichHieuLuc(null, rieng);
  return namHocCua(hl ? congNgay(hl.ngayBatDau, -(hl.blockBatDau - 1) * 7 * hl.soTuanBlock) : homNay);
}

module.exports = (app, { db, modules }) => {
  function nhomCuaToi(user) {
    return db.classIdsOf(user).map(id => db.findClass(id))
      .filter(c => c && c.active !== false && c.active !== 0);
  }

  function beCuaNhom(classId) {
    return db.all('students',
      'SELECT * FROM students WHERE classId = ? AND active = 1 ORDER BY name', [classId]);
  }

  // CHỌN VÀI BÉ (Đ287, phản hồi 14/12): đường tắt cả nhóm và gửi duyệt nhận
  // thêm `studentIds` tuỳ chọn. Không gửi (app đời cũ) = cả nhóm như trước.
  // Trả Set mã bé, null khi không gửi; undefined khi đã trả lỗi. Mỗi bé phải
  // đang học trong ĐÚNG nhóm đã chọn và người gọi được xem bé đó — chọn bé nhóm
  // khác lọt vào là đặt kế hoạch lên bé mình không phụ trách.
  const TOI_DA_BE_CHON = 200;
  function docBeChon(b, classId, user, res) {
    if (b.studentIds === undefined || b.studentIds === null) return null;
    if (!Array.isArray(b.studentIds) || !b.studentIds.length || b.studentIds.length > TOI_DA_BE_CHON) {
      res.status(400).json({ error: 'Danh sách bé đã chọn chưa hợp lệ — cô chọn lại bé nhé' });
      return undefined;
    }
    const trongNhom = new Set(beCuaNhom(classId).map(x => x.id));
    const chon = new Set();
    for (const v of b.studentIds) {
      const id = chuoi(v, 40);
      if (!trongNhom.has(id) || !db.canAccessStudent(user, id)) {
        res.status(400).json({ error: 'Có bé không thuộc nhóm lớp đang chọn — cô tải lại màn rồi chọn lại nhé' });
        return undefined;
      }
      chon.add(id);
    }
    return chon;
  }

  function mucCuaKe(keId) {
    return db.all('kehoachbe_muc',
      'SELECT * FROM kehoachbe_muc WHERE keId = ? ORDER BY rowid', [keId])
      .map(m => ({ ...m, tiepTucThangSau: m.tiepTucThangSau !== 0 }));
  }

  function tenNguoi(userId) {
    const u = userId ? db.findUser(userId) : null;
    return u ? [u.title, u.name].filter(Boolean).join(' ') : '';
  }

  // ---------------------------------------------------------- DANH MỤC BÀI

  let daNapXong = false;
  function napDanhMucNeuTrong() {
    if (daNapXong) return;
    try {
      napDanhMuc(db);
      daNapXong = true;
    } catch (_) { /* nạp hỏng: đọc danh mục như đang có */ }
  }

  // MÔN CƠ SỞ ĐANG TẮT (góp ý 18/11). Chưa có bảng, hoặc nhóm chưa gắn cơ sở:
  // không môn nào tắt — kho như cũ.
  function tatCuaCoSo(campusId) {
    if (!campusId) return new Set();
    try {
      return new Set(db.all('kehoachbe_tat_mon_coso',
        'SELECT linhVucCon FROM kehoachbe_tat_mon_coso WHERE campusId = ?', [campusId]).map(r => r.linhVucCon));
    } catch (_) { return new Set(); }
  }
  function tatCuaNhom(classId) {
    return tatCuaCoSo(db.campusOfClass(classId));
  }

  // `tat`: tập mục con cơ sở đang tắt — bài thuộc đó không vào kho khi lập mới.
  function danhMucBai({ tatCa = false, tat = null } = {}) {
    napDanhMucNeuTrong();
    const lua = new Map();
    try {
      for (const r of db.all('kehoachbe_baihoc_lua', 'SELECT * FROM kehoachbe_baihoc_lua ORDER BY lua')) {
        if (!lua.has(r.baiHocId)) lua.set(r.baiHocId, []);
        lua.get(r.baiHocId).push(r.lua);
      }
    } catch (_) { /* chưa có bảng lứa: mọi bài dùng cho mọi lứa */ }
    const con = new Map();
    try {
      for (const r of db.all('kehoachbe_baihoc_con', 'SELECT baiHocId, linhVucCon FROM kehoachbe_baihoc_con')) {
        con.set(r.baiHocId, r.linhVucCon);
      }
    } catch (_) { /* chưa có bảng lĩnh vực con: mọi bài chưa xếp mục */ }
    // Mục tiêu lộ trình Cambridge (Đ275): mã và vị trí theo tuần — chỉ THÊM khoá.
    const maMuc = new Map();
    let viTri = new Map();
    try {
      for (const r of db.all('kehoachbe_lotrinh_muctieu', 'SELECT baiHocId, ma FROM kehoachbe_lotrinh_muctieu')) {
        maMuc.set(r.baiHocId, r.ma);
      }
      viTri = viTriLoTrinh(boLoTrinh());
    } catch (_) { /* chưa có bảng lộ trình: không bài nào là mục tiêu */ }
    return db.all('kehoachbe_baihoc',
      `SELECT * FROM kehoachbe_baihoc ${tatCa ? '' : 'WHERE active = 1'} ORDER BY gocLinhVuc, thuTu, rowid`)
      .map(b => {
        const l = lua.get(b.id) || [];
        // Mục con đã bỏ (03/12: vận động thô / tinh, tiếng Anh của Cambridge)
        // thì thôi đọc — bài coi như chưa xếp mục, dòng cũ vẫn nằm trong bảng.
        const c = laMucConDangDung(con.get(b.id)) ? con.get(b.id) : '';
        return { ...b, active: b.active !== 0, lua: l, linhVucCon: c, luaApDung: luaApDung(l, c),
          laMucTieu: maMuc.has(b.id), maMucTieu: maMuc.get(b.id) || '',
          thuTuLoTrinh: viTri.has(b.id) ? viTri.get(b.id) : null };
      })
      .filter(b => !tat || !tat.has(b.linhVucCon));
  }

  // LỘ TRÌNH CAMBRIDGE THEO TUẦN (Đ275) — đọc ba bảng một lượt. Mặc định chỉ
  // phần đang dùng (tuần, liên kết, mục tiêu active); `tatCa` kèm cả phần đã
  // ẩn cho màn sửa của quản trị. `lienKet`: tuanId → liên kết theo thứ tự.
  function boLoTrinh(tatCa = false) {
    const tuan = db.all('kehoachbe_lotrinh_tuan',
      `SELECT * FROM kehoachbe_lotrinh_tuan ${tatCa ? '' : 'WHERE active = 1'} ORDER BY lua, linhVucCon, thuTu, rowid`);
    const mucTieu = db.all('kehoachbe_lotrinh_muctieu',
      `SELECT m.*, b.ten AS ten, b.active AS active FROM kehoachbe_lotrinh_muctieu m
         JOIN kehoachbe_baihoc b ON b.id = m.baiHocId ${tatCa ? '' : 'WHERE b.active = 1'} ORDER BY m.rowid`);
    const coMuc = new Set(mucTieu.map(m => m.baiHocId));
    const lienKet = new Map();
    for (const l of db.all('kehoachbe_lotrinh_tuan_muc',
      `SELECT * FROM kehoachbe_lotrinh_tuan_muc ${tatCa ? '' : 'WHERE active = 1'} ORDER BY thuTu, rowid`)) {
      if (!coMuc.has(l.baiHocId)) continue;
      if (!lienKet.has(l.tuanId)) lienKet.set(l.tuanId, []);
      lienKet.get(l.tuanId).push(l);
    }
    // Block hiệu lực (Đ276) tính trên CẢ làn, kể cả tuần ẩn — tuần chèn đời
    // Đ275 đứng sau một tuần ẩn vẫn nhận đúng block; tuần củng cố từ bảng khoá.
    const block = new Map();
    let lan = [];
    const theoLan = () => { for (const [k, v] of blockHieuLuc(lan)) block.set(k, v); };
    for (const t of db.all('kehoachbe_lotrinh_tuan',
      'SELECT id, lua, linhVucCon, soBlock FROM kehoachbe_lotrinh_tuan ORDER BY lua, linhVucCon, thuTu, rowid')) {
      if (lan.length && (lan[0].lua !== t.lua || lan[0].linhVucCon !== t.linhVucCon)) { theoLan(); lan = []; }
      lan.push(t);
    }
    theoLan();
    let cungCo = new Set();
    try {
      cungCo = new Set(db.all('kehoachbe_lotrinh_cung_co', 'SELECT tuanId FROM kehoachbe_lotrinh_cung_co').map(r => r.tuanId));
    } catch (_) { /* chưa có bảng khoá: không tuần nào là tuần củng cố */ }
    return { tuan, mucTieu, lienKet, block, cungCo };
  }
  // Nhãn tuần: tên trường đặt, không có thì "Block b · Tuần t" của Cambridge.
  function nhanTuan(t) {
    if (t.ten) return t.ten;
    return t.soBlock && t.soTuan ? `Block ${t.soBlock} · Tuần ${t.soTuan}` : `Tuần ${t.tuanChung || ''}`.trim();
  }
  // Vị trí xuất hiện ĐẦU TIÊN của mỗi mục tiêu trong làn (theo tuần, rồi thứ
  // tự trong tuần). Mục chưa xếp tuần không có vị trí.
  function viTriLoTrinh(bo) {
    const vi = new Map();
    const dem = new Map();
    for (const t of bo.tuan) {
      const lan = `${t.lua}|${t.linhVucCon}`;
      for (const l of bo.lienKet.get(t.id) || []) {
        if (vi.has(l.baiHocId)) continue;
        const n = dem.get(lan) || 0;
        vi.set(l.baiHocId, n);
        dem.set(lan, n + 1);
      }
    }
    return vi;
  }
  // Khoá `loTrinh` của màn lập kế hoạch: tuần đang dùng, mục tiêu đang dùng,
  // bỏ làn của môn cơ sở đang tắt. Hỏng thì rỗng — màn lập vẫn chạy như cũ.
  function loTrinhChoKe(tat) {
    try {
      const bo = boLoTrinh();
      const lan = [];
      for (const t of bo.tuan) {
        if (tat && tat.has(t.linhVucCon)) continue;
        let l = lan.find(x => x.lua === t.lua && x.linhVucCon === t.linhVucCon);
        if (!l) lan.push(l = { lua: t.lua, linhVucCon: t.linhVucCon, tuan: [] });
        l.tuan.push({ id: t.id, nhan: nhanTuan(t), ids: (bo.lienKet.get(t.id) || []).map(x => x.baiHocId),
          soBlockHieuLuc: bo.block.get(t.id), laCungCo: bo.cungCo.has(t.id) });
      }
      return lan;
    } catch (_) { return []; }
  }

  // Bài đã tích của một kế hoạch, kèm tên và góc lấy từ danh mục. Bài đã bị
  // ẨN sau này vẫn hiện đúng tên — kế hoạch tháng cũ không được đổi nghĩa.
  const TEN_BAI_DA_GO = '(bài đã gỡ khỏi danh mục)';
  function baiCuaKe(keId) {
    let rows;
    try {
      rows = db.all('kehoachbe_muc_bai',
        `SELECT mb.*, b.ten AS ten, b.gocLinhVuc AS gocLinhVuc, d.mucDo AS mucDo, d.tiepTuc AS tiepTuc,
                c.linhVucCon AS linhVucCon
           FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
           LEFT JOIN kehoachbe_bai_muc_do d ON d.mucBaiId = mb.id
           LEFT JOIN kehoachbe_baihoc_con c ON c.baiHocId = mb.baiHocId
          WHERE mb.keId = ? ORDER BY mb.rowid`, [keId]);
    } catch (_) {
      // Chưa có bảng mức độ (lần khởi động đầu lỗi giữa chừng): đọc như cũ.
      rows = db.all('kehoachbe_muc_bai',
        `SELECT mb.*, b.ten AS ten, b.gocLinhVuc AS gocLinhVuc
           FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
          WHERE mb.keId = ? ORDER BY mb.rowid`, [keId]);
    }
    // Mục con (góp ý 18/11): màn hình chia bài Cambridge / Thể chất theo mục.
    return rows.map(m => ({ ...m, ten: m.ten || TEN_BAI_DA_GO, gocLinhVuc: m.gocLinhVuc || '',
      linhVucCon: m.linhVucCon || '', mucDo: m.mucDo || '', tiepTuc: m.tiepTuc || '',
      tiepTucThangSau: m.tiepTucThangSau !== 0 }));
  }

  const nhanCuaKe = (keId) => new Map(db.all('kehoachbe_muc_bai',
    'SELECT baiHocId, nhan FROM kehoachbe_muc_bai WHERE keId = ?', [keId]).map(o => [o.baiHocId, o.nhan]));

  function ghiMucDo(mucBaiId, mucDo, tiepTuc, nguoiGhi, luc) {
    if (!mucDo && !tiepTuc) {
      db.run('DELETE FROM kehoachbe_bai_muc_do WHERE mucBaiId = ?', [mucBaiId]);
      return;
    }
    db.run(`INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(mucBaiId) DO UPDATE SET mucDo = excluded.mucDo, tiepTuc = excluded.tiepTuc,
              nguoiGhi = excluded.nguoiGhi, capNhatLuc = excluded.capNhatLuc`,
    [mucBaiId, mucDo || '', tiepTuc || '', nguoiGhi || null, luc]);
  }

  // Thang của từng chương trình cho màn hình (09/12, mục 9).
  const mucDoTheoCt = () => Object.fromEntries(MA_CT.map(c => [c, ndg.choManHinhCt(db, c)]));

  // Mức đang lưu của một bài — để ô mang sẵn một mức nhà trường vừa ẩn vẫn
  // lưu lại được (Đ271, `ndg.maHopLe`).
  function mucDoCu(mucBaiId) {
    try {
      return (db.first('kehoachbe_bai_muc_do', 'SELECT mucDo FROM kehoachbe_bai_muc_do WHERE mucBaiId = ?', [mucBaiId]) || {}).mucDo || '';
    } catch (_) { return ''; }
  }

  // Đề xuất gần nhất của một kế hoạch (đang chờ thì ưu tiên).
  // Báo người của nhà trường (Đ154). Bọc một chỗ để phân hệ đang TẮT thì không
  // gửi gì, và một lỗi ở đường đẩy không làm hỏng lượt gửi của cô. Từ Đ260c
  // báo qua chuông của quản lý (lib/thong-bao-nv.js) — vẫn đúng những người
  // `baoNT.quanLyCuaBe` chọn, vẫn đẩy về điện thoại như trước.
  function baoNhaTruong(studentId, goi) {
    try {
      if (!modules.dangBat('kehoachbe')) return 0;
      return tbnv.gui({ ...goi, toi: { quanLyCuaBe: studentId }, studentId });
    } catch (_) { return 0; }
  }
  function baoNhaTruongTheoNhom(classId, goi) {
    try {
      if (!modules.dangBat('kehoachbe')) return 0;
      return tbnv.gui({ ...goi, toi: { quanLyCuaNhom: classId }, classId });
    } catch (_) { return 0; }
  }

  function deXuatCuaKe(keId) {
    const cho = db.first('kehoachbe_de_xuat',
      "SELECT * FROM kehoachbe_de_xuat WHERE keId = ? AND trangThai = 'cho-duyet' ORDER BY taoLuc DESC LIMIT 1", [keId]);
    const d = cho || db.first('kehoachbe_de_xuat',
      'SELECT * FROM kehoachbe_de_xuat WHERE keId = ? ORDER BY taoLuc DESC LIMIT 1', [keId]);
    return d ? { ...d, coDeXuatTen: tenNguoi(d.coDeXuat), nguoiDuyetTen: tenNguoi(d.nguoiDuyet), ban: banChoManHinh(d) } : null;
  }

  // BẢN MỚI CỦA MỘT ĐỀ XUẤT (góp ý 18/11) — dòng ở bảng phụ, hoặc null với đề
  // xuất đời cũ (chỉ có lời).
  function banCuaDeXuat(deXuatId) {
    let r;
    try {
      r = db.first('kehoachbe_de_xuat_ban', 'SELECT * FROM kehoachbe_de_xuat_ban WHERE deXuatId = ?', [deXuatId]);
    } catch (_) { return null; }
    if (!r) return null;
    try {
      const ban = JSON.parse(r.banJSON);
      return {
        chuongTrinh: r.chuongTrinh,
        baiHoc: Array.isArray(ban.baiHoc) ? ban.baiHoc : [],
        muc: Array.isArray(ban.muc) ? ban.muc : [],
        cu: r.banCuJSON ? JSON.parse(r.banCuJSON) : null,
      };
    } catch (_) { return null; }
  }

  // Tên, góc, mục con của một loạt bài theo mã — cả bài đã ẩn.
  function thongTinBai(ids) {
    const ra = new Map();
    if (!ids.length) return ra;
    const dau = ids.map(() => '?').join(', ');
    let rows;
    try {
      rows = db.all('kehoachbe_baihoc',
        `SELECT b.id, b.ten, b.gocLinhVuc, c.linhVucCon FROM kehoachbe_baihoc b
           LEFT JOIN kehoachbe_baihoc_con c ON c.baiHocId = b.id WHERE b.id IN (${dau})`, ids);
    } catch (_) {
      rows = db.all('kehoachbe_baihoc', `SELECT id, ten, gocLinhVuc FROM kehoachbe_baihoc WHERE id IN (${dau})`, ids);
    }
    for (const r of rows) ra.set(r.id, { ten: r.ten, gocLinhVuc: r.gocLinhVuc, linhVucCon: r.linhVucCon || '' });
    return ra;
  }

  // Thêm / bỏ / đổi nhãn của bản mới so với `goc` (danh sách {baiHocId, ten, nhan}).
  function thayDoiBan(goc, moi) {
    const cu = new Map(goc.map(b => [b.baiHocId, b]));
    const sau = new Map(moi.map(b => [b.baiHocId, b]));
    return {
      them: moi.filter(b => !cu.has(b.baiHocId)).map(b => b.ten),
      bo: goc.filter(b => !sau.has(b.baiHocId)).map(b => b.ten),
      doiNhan: moi.filter(b => cu.has(b.baiHocId) && cu.get(b.baiHocId).nhan !== b.nhan)
        .map(b => ({ ten: b.ten, tu: cu.get(b.baiHocId).nhan, sang: b.nhan })),
    };
  }

  // Bản mới cho màn hình: kèm tên / mục con từng bài, và thay đổi so với bản đã
  // duyệt của phần đó. Đề xuất đã đồng ý thì so với bản cũ đã chụp lại.
  function banChoManHinh(d) {
    const ban = banCuaDeXuat(d.id);
    if (!ban) return null;
    const tin = thongTinBai(ban.baiHoc.map(b => b.baiHocId));
    const baiHoc = ban.baiHoc.map(b => ({
      baiHocId: b.baiHocId, nhan: b.nhan, ...(tin.get(b.baiHocId) || { ten: TEN_BAI_DA_GO, gocLinhVuc: '', linhVucCon: '' }),
    }));
    const gocCt = gocCuaCt(ban.chuongTrinh);
    const goc = ban.cu ? ban.cu.baiHoc || []
      : baiCuaKe(d.keId).filter(b => gocCt.includes(b.gocLinhVuc)).map(b => ({ baiHocId: b.baiHocId, ten: b.ten, nhan: b.nhan }));
    return { chuongTrinh: ban.chuongTrinh, baiHoc, muc: ban.muc, thayDoi: thayDoiBan(goc, baiHoc) };
  }

  // Chương trình của một đề xuất (Đ229 ghi ở bảng phụ); đề xuất đời cũ không có
  // dòng phụ thì là đề xuất cho CẢ BẢN — trả null.
  function ctCuaDeXuat(deXuatId) {
    try {
      const r = db.first('kehoachbe_de_xuat_ct', 'SELECT chuongTrinh FROM kehoachbe_de_xuat_ct WHERE deXuatId = ?', [deXuatId]);
      return r ? r.chuongTrinh : null;
    } catch (_) { return null; }
  }

  // ĐỀ XUẤT THEO TỪNG CHƯƠNG TRÌNH (vòng rà Đ232). Đề xuất của cô Montessori
  // không được hiện — và không được chặn — ở tab Cambridge. Đề xuất đời cũ
  // (cả bản) thì vẫn áp cho mọi phần như trước. Khoá cũ `deXuat` giữ nguyên.
  function deXuatTheoCt(keId) {
    const ds = db.all('kehoachbe_de_xuat',
      'SELECT * FROM kehoachbe_de_xuat WHERE keId = ? ORDER BY taoLuc DESC LIMIT 50', [keId]);
    const ra = {};
    for (const ct of MA_CT) {
      const cua = ds.filter(d => { const c = ctCuaDeXuat(d.id); return c === null || c === ct; });
      const d = cua.find(x => x.trangThai === 'cho-duyet') || cua[0] || null;
      ra[ct] = d ? { ...d, coDeXuatTen: tenNguoi(d.coDeXuat), nguoiDuyetTen: tenNguoi(d.nguoiDuyet), ban: banChoManHinh(d) } : null;
    }
    return ra;
  }

  function keCuaBe(studentId, thang) {
    const k = db.first('kehoachbe_ke',
      'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [studentId, thang]);
    if (!k) return null;
    const tt = trangThaiCt(k);
    return {
      ...k,
      coLapTen: tenNguoi(k.coLap),
      nguoiDuyetTen: tenNguoi(k.nguoiDuyet),
      muc: mucCuaKe(k.id),
      baiHoc: baiCuaKe(k.id),
      deXuat: deXuatCuaKe(k.id),
      deXuatTheoCt: deXuatTheoCt(k.id),
      // Trạng thái từng chương trình (góp ý 06/10, mục 6) — thêm khoá mới,
      // không đổi khoá cũ.
      chuongTrinh: Object.fromEntries(MA_CT.map(ct => [ct, {
        ...tt[ct], coLapTen: tenNguoi(tt[ct].coLap), nguoiDuyetTen: tenNguoi(tt[ct].nguoiDuyet),
      }])),
    };
  }

  // "Tháng trước" của một bé = THÁNG GẦN NHẤT bé có kế hoạch, lùi tối đa 12
  // tháng — cùng luật với nút "Chép tháng trước" (xem chú thích ở đó).
  function keGanNhatTruoc(studentId, thang) {
    const lui12 = `${Number(thang.slice(0, 4)) - 1}${thang.slice(4)}`;
    return db.first('kehoachbe_ke',
      `SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang < ? AND thang >= ?
        ORDER BY thang DESC LIMIT 1`, [studentId, thang, lui12]);
  }

  // LỊCH SỬ CÁC THÁNG TRƯỚC của cả nhóm (góp ý 20/10, N3): mỗi bé tối đa
  // SO_THANG_LICH_SU tháng gần nhất trước `thang`, lùi tối đa 12 tháng (cùng
  // luật với `keGanNhatTruoc`), tháng mới nhất trước. Mọi trạng thái duyệt đều
  // hiện, kèm `trangThai` để màn hình ghi rõ bản chưa duyệt. Chỉ nhãn bài (dạy
  // mới · ôn tập · mở rộng) và mục chữ — không mang mức độ nhìn lại cuối tháng.
  // Gom ba truy vấn cho cả nhóm, không hỏi từng bé.
  const SO_THANG_LICH_SU = 3;
  function lichSuCuaNhom(studentIds, thang) {
    const ra = new Map(studentIds.map(id => [id, []]));
    if (!studentIds.length) return ra;
    const lui12 = `${Number(thang.slice(0, 4)) - 1}${thang.slice(4)}`;
    const theoKe = new Map();
    for (const k of db.all('kehoachbe_ke',
      `SELECT id, studentId, thang, trangThai FROM kehoachbe_ke
        WHERE studentId IN (${studentIds.map(() => '?').join(', ')}) AND thang < ? AND thang >= ?
        ORDER BY thang DESC`, [...studentIds, thang, lui12])) {
      const cua = ra.get(k.studentId);
      if (cua.length >= SO_THANG_LICH_SU) continue;
      const thangKe = { thang: k.thang, trangThai: k.trangThai, baiHoc: [], muc: [] };
      cua.push(thangKe);
      theoKe.set(k.id, thangKe);
    }
    if (!theoKe.size) return ra;
    const keIds = [...theoKe.keys()];
    const dauHoi = keIds.map(() => '?').join(', ');
    let bai;
    try {
      bai = db.all('kehoachbe_muc_bai',
        `SELECT mb.keId, mb.baiHocId, mb.nhan, b.ten, b.gocLinhVuc, c.linhVucCon
           FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
           LEFT JOIN kehoachbe_baihoc_con c ON c.baiHocId = mb.baiHocId
          WHERE mb.keId IN (${dauHoi}) ORDER BY mb.rowid`, keIds);
    } catch (_) {
      // Chưa có bảng lĩnh vực con: đọc như mọi bài chưa xếp mục.
      bai = db.all('kehoachbe_muc_bai',
        `SELECT mb.keId, mb.baiHocId, mb.nhan, b.ten, b.gocLinhVuc
           FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
          WHERE mb.keId IN (${dauHoi}) ORDER BY mb.rowid`, keIds);
    }
    for (const m of bai) {
      theoKe.get(m.keId).baiHoc.push({ baiHocId: m.baiHocId, ten: m.ten || TEN_BAI_DA_GO,
        gocLinhVuc: m.gocLinhVuc || '', linhVucCon: m.linhVucCon || '', nhan: m.nhan });
    }
    for (const m of db.all('kehoachbe_muc',
      `SELECT keId, gocLinhVuc, noiDung FROM kehoachbe_muc WHERE keId IN (${dauHoi}) ORDER BY rowid`, keIds)) {
      theoKe.get(m.keId).muc.push({ gocLinhVuc: m.gocLinhVuc, noiDung: m.noiDung });
    }
    return ra;
  }

  // LỊCH SỬ TỪNG BÀI TỪ ĐẦU NĂM HỌC (Đ281, phản hồi trường 09/12 mục 12–13).
  // Chỉ màn của cô đọc (đường cả nhóm, teacher/admin) — gia đình không có.
  //
  // { [studentId]: { [baiHocId]: {
  //     thang: [{ thang, nhan }]          — các tháng đã tích bài, cũ trước;
  //     ganNhat: { thang, mucDo, chuCai, ten, mau } | null
  //                                       — lần nhìn lại gần nhất có mức;
  //     hoanThanh: bool } } }             — mức ấy mang vai "hoàn thành", cô
  //                                         không chọn tiếp tục, và bài không
  //                                         được tích lại ở tháng sau đó.
  // Chữ mức theo thang của chương trình của bài (mã ngoài thang tra bộ chung).
  // "Hoàn thành" là một VAI của mức, không phải con số; không đếm gì về bé.
  // Một truy vấn cho cả nhóm; mỗi thang đọc một lần.
  function dauNamHocCua(thang) {
    const y = Number(thang.slice(0, 4));
    return Number(thang.slice(5, 7)) >= 8 ? `${y}-08` : `${y - 1}-08`;
  }
  function lichSuBaiCuaNhom(studentIds, thang) {
    const ra = new Map(studentIds.map(id => [id, {}]));
    if (!studentIds.length) return ra;
    const dauHoi = studentIds.map(() => '?').join(', ');
    const thamSo = [...studentIds, dauNamHocCua(thang), thang];
    let dong;
    try {
      dong = db.all('kehoachbe_ke',
        `SELECT k.studentId, k.thang, mb.baiHocId, mb.nhan, b.gocLinhVuc, d.mucDo, d.tiepTuc
           FROM kehoachbe_ke k JOIN kehoachbe_muc_bai mb ON mb.keId = k.id
           LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
           LEFT JOIN kehoachbe_bai_muc_do d ON d.mucBaiId = mb.id
          WHERE k.studentId IN (${dauHoi}) AND k.thang >= ? AND k.thang < ?
          ORDER BY k.thang, mb.rowid`, thamSo);
    } catch (_) {
      // Chưa có bảng mức độ: lịch sử chỉ có nhãn.
      dong = db.all('kehoachbe_ke',
        `SELECT k.studentId, k.thang, mb.baiHocId, mb.nhan, b.gocLinhVuc
           FROM kehoachbe_ke k JOIN kehoachbe_muc_bai mb ON mb.keId = k.id
           LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
          WHERE k.studentId IN (${dauHoi}) AND k.thang >= ? AND k.thang < ?
          ORDER BY k.thang, mb.rowid`, thamSo);
    }
    const nhoMuc = new Map();
    const mucCua = (ct, ma) => {
      const khoa = `${ct}|${ma}`;
      if (!nhoMuc.has(khoa)) nhoMuc.set(khoa, ndg.timMucCt(db, ct, ma));
      return nhoMuc.get(khoa);
    };
    for (const r of dong) {
      const cua = ra.get(r.studentId);
      const x = cua[r.baiHocId] || (cua[r.baiHocId] = { thang: [], ganNhat: null, hoanThanh: false, _cuoi: '', _tiep: '' });
      x.thang.push({ thang: r.thang, nhan: r.nhan });
      x._cuoi = r.thang;
      if (r.mucDo) {
        const ct = chuongTrinhCuaGoc(r.gocLinhVuc);
        const m = mucCua(ct, r.mucDo);
        x.ganNhat = { thang: r.thang, mucDo: r.mucDo, chuCai: m ? m.kyTu : '', ten: m ? m.nhan : '', mau: m ? m.mau : 'gray' };
        x._vai = m ? m.vaiTro : null;
        x._tiep = r.tiepTuc || '';
      }
    }
    for (const cua of ra.values()) {
      for (const x of Object.values(cua)) {
        x.hoanThanh = !!x.ganNhat && x.ganNhat.thang === x._cuoi && x._vai === 'hoan-thanh' && !x._tiep;
        delete x._cuoi; delete x._tiep; delete x._vai;
      }
    }
    return ra;
  }

  // GỢI Ý CHO THÁNG SAU — QUY TẮC 5 thành một việc máy làm giúp.
  //
  // Bài cô kết luận "Tiếp tục cùng con" (hoặc tích "tiếp tục ở tháng sau") ở
  // tháng gần nhất được đưa lên sẵn khi lập tháng này. Chỉ là GỢI Ý: màn hình
  // tích sẵn, cô bỏ tích được, và không có gì được ghi cho tới khi cô bấm Lưu.
  //
  // Phản hồi trường 09/12 (mục 9): mức nhìn lại tự quyết tháng sau theo VAI
  // của mức trong thang chương trình của bài — mức hoàn thành thì không gợi ý
  // (bài vào "Bài đã hoàn thành"), mức ôn tập thì Ôn tập, mức dạy mới thì Dạy
  // mới. Cô chọn hẳn một lựa chọn ở "Tiếp tục ở tháng sau" (Dạy mới / Ôn tập)
  // thì lựa chọn ấy thắng; để "Không" (giá trị rỗng, cũng là mặc định khi cô
  // không bấm gì) nghĩa là "theo mức" — màn hình không phân biệt được "cô chọn
  // Không" với "cô chưa chọn", nên vai của mức quyết định. Đây chỉ là bài tích
  // sẵn ở tháng sau, cô bỏ tích được trước khi Lưu. Mức không có vai (bản cũ
  // mang mã ngoài thang) thì đi luật cũ.
  //
  // `vaiCua` (taoVaiCua) đọc mỗi thang một lần cho cả lượt, không mỗi bài một lần.
  function taoVaiCua() {
    const thang = new Map();
    return (ct, ma) => {
      if (!thang.has(ct)) thang.set(ct, ndg.boMucCt(db, ct));
      const m = thang.get(ct).find(x => x.ma === ma);
      return m ? m.vaiTro : null;
    };
  }
  function goiYBai(m, vaiCua) {
    if (MA_TIEP_TUC.includes(m.tiepTuc)) return nhanTiepTuc(m);
    const vai = m.mucDo ? vaiCua(chuongTrinhCuaGoc(m.gocLinhVuc), m.mucDo) : null;
    if (vai === 'hoan-thanh') return '';
    if (vai) return vai === 'day-moi' ? 'hoc-moi' : 'on-tap';
    // "Tiếp tục ở tháng sau" đời cũ: kết luận hai mức → ôn tập như trước.
    return m.ketQua === 'tiep-tuc' || m.tiepTucThangSau ? nhanTiepTuc(m) : '';
  }
  function goiYChoThang(studentId, thang) {
    const cu = keGanNhatTruoc(studentId, thang);
    if (!cu) return { tuThang: '', baiHoc: [], muc: [] };
    const vaiCua = taoVaiCua();
    return {
      tuThang: cu.thang,
      baiHoc: baiCuaKe(cu.id)
        .map(m => ({ m, nhan: goiYBai(m, vaiCua) }))
        .filter(x => x.nhan)
        .map(({ m, nhan }) => ({ baiHocId: m.baiHocId, ten: m.ten, gocLinhVuc: m.gocLinhVuc, nhanXet: m.nhanXet, nhan })),
      muc: mucCuaKe(cu.id)
        .filter(m => m.tiepTucThangSau)
        .map(m => ({ gocLinhVuc: m.gocLinhVuc, noiDung: m.noiDung, nhanXet: m.nhanXet })),
    };
  }

  // Đọc danh sách bài tích từ thân yêu cầu. Trả về null khi màn hình KHÔNG
  // gửi trường này (bản app cũ) — null nghĩa là "không đụng tới", khác với
  // mảng rỗng nghĩa là "bỏ tích hết".
  //
  // `tat` (góp ý 18/11): mục con cơ sở đang tắt — bài MỚI thuộc đó bị từ chối;
  // bài có trong `daTich` (đã tích từ trước khi tắt) thì vẫn giữ được.
  //
  // `ctBe` (03/12): chương trình bé này học được — bài MỚI của phần khác (nhà
  // trẻ với Cambridge) bị từ chối; bài đã tích từ trước thì giữ được.
  //
  // `camBlock` (06/12): bé đã lập Cambridge theo block — `ctBe` đã bỏ Cambridge,
  // lời báo nói đúng lý do đó.
  //
  // `nhanCu` (09/12): Map mã bài → nhãn đang lưu của kế hoạch — bài đã lưu
  // "Mở rộng" ở phần không còn nhãn đó thì lưu lại vẫn giữ được.
  function docBaiHoc(x, res, ct = null, { tat = null, daTich = null, ctBe = null, tenBe = '', camBlock = false, nhanCu = null } = {}) {
    if (!x || !Array.isArray(x.baiHoc)) return null;
    const ra = [];
    const daCo = new Set();
    const demTran = new Map();
    for (const b of x.baiHoc) {
      const id = chuoi((b || {}).baiHocId, 40);
      if (!id || daCo.has(id)) continue;
      const bai = db.first('kehoachbe_baihoc', 'SELECT * FROM kehoachbe_baihoc WHERE id = ?', [id]);
      if (!bai) { res.status(400).json({ error: 'Có bài học không còn trong danh mục' }); return undefined; }
      if (ct && chuongTrinhCuaGoc(bai.gocLinhVuc) !== ct) {
        res.status(400).json({ error: `Bài "${bai.ten}" không thuộc chương trình ${nhomCo.CHUONG_TRINH[ct] || ct}` });
        return undefined;
      }
      const ctBai = chuongTrinhCuaGoc(bai.gocLinhVuc);
      if (ctBe && !ctBe.includes(ctBai) && !(daTich && daTich.has(id))) {
        res.status(400).json({ error: camBlock && ctBai === 'nuoc-ngoai' ? LOI_CAM_BLOCK
          : `${tenNhomKhongHoc(ctBai)} nên bài "${bai.ten}" không thêm cho bé ${tenBe} được` });
        return undefined;
      }
      if (tat && tat.size && !(daTich && daTich.has(id)) && tat.has(conCuaBai(id))) {
        res.status(400).json({ error: `Môn này cơ sở đang không dạy nên bài "${bai.ten}" không thêm mới được` });
        return undefined;
      }
      const nhan = chuoi((b || {}).nhan, 20) || 'hoc-moi';
      if (!MA_NHAN.includes(nhan)) { res.status(400).json({ error: 'Nhãn bài học phải là học mới, ôn tập hoặc mở rộng' }); return undefined; }
      if (!nhanMoiCuaCt(ctBai).includes(nhan) && !(nhanCu && nhanCu.get(id) === nhan)) {
        res.status(400).json({ error: `Phần ${CT_KHONG_MO_RONG[ctBai]} nay chỉ có Dạy mới hoặc Ôn tập — bài "${bai.ten}" cô chọn một trong hai nhé` });
        return undefined;
      }
      daCo.add(id);
      ra.push({ baiHocId: id, nhan });
      const nhom = nhomTranBai(ctBai);
      demTran.set(nhom, (demTran.get(nhom) || 0) + 1);
    }
    for (const [nhom, n] of demTran) {
      if (n <= tranBai(nhom)) continue;
      res.status(400).json({ error: nhom
        ? `Mỗi bé tối đa ${tranBai(nhom)} bài ${nhomCo.CHUONG_TRINH[nhom] || nhom} một tháng`
        : `Mỗi bé tối đa ${TOI_DA_BAI_MOI_BE} bài một tháng` });
      return undefined;
    }
    return ra;
  }

  // Đọc mục chữ ("Việc khác") từ thân yêu cầu; `ct` = chỉ góc của chương trình
  // đó. Lỗi thì đã trả 400 và trả về undefined.
  function docMuc(x, res, ct = null, { ctBe = null, mucCu = [], tenBe = '', camBlock = false } = {}) {
    const gocCt = ct ? gocCuaCt(ct) : null;
    const muc = [];
    for (const m of ((x || {}).muc || [])) {
      const goc = chuoi((m || {}).gocLinhVuc, 40);
      if (!MA_GOC.includes(goc)) { res.status(400).json({ error: `Góc lĩnh vực "${goc}" không hợp lệ` }); return undefined; }
      if (gocCt && !gocCt.includes(goc)) {
        res.status(400).json({ error: `Góc "${goc}" không thuộc chương trình ${nhomCo.CHUONG_TRINH[ct] || ct}` });
        return undefined;
      }
      const noiDung = chuoi((m || {}).noiDung, TOI_DA_NOI_DUNG);
      if (!noiDung) continue;   // ô trống là ô cô chưa định làm gì ở góc đó
      const ctMuc = chuongTrinhCuaGoc(goc);
      if (ctBe && !ctBe.includes(ctMuc) && !mucCu.some(o => o.gocLinhVuc === goc && o.noiDung === noiDung)) {
        res.status(400).json({ error: camBlock && ctMuc === 'nuoc-ngoai' ? LOI_CAM_BLOCK
          : `${tenNhomKhongHoc(ctMuc)} nên không thêm việc mới cho bé ${tenBe} được` });
        return undefined;
      }
      muc.push({ gocLinhVuc: goc, noiDung });
    }
    if (muc.length > TOI_DA_MUC_MOI_BE) {
      res.status(400).json({ error: `Mỗi bé tối đa ${TOI_DA_MUC_MOI_BE} mục một tháng` });
      return undefined;
    }
    return muc;
  }

  // GHI ĐÈ mục chữ của các góc `gocCt` — mục và bài của tab khác giữ nguyên.
  // Mục trùng nguyên (góc, nội dung) giữ phần nhìn lại.
  function ghiMucCt(keId, gocCt, muc, luc) {
    const cuMucCt = mucCuaKe(keId).filter(o => gocCt.includes(o.gocLinhVuc));
    db.run(`DELETE FROM kehoachbe_muc WHERE keId = ? AND gocLinhVuc IN (${gocCt.map(() => '?').join(', ')})`, [keId, ...gocCt]);
    for (const m of muc) {
      const giong = cuMucCt.find(o => o.gocLinhVuc === m.gocLinhVuc && o.noiDung === m.noiDung);
      db.insert('kehoachbe_muc', {
        id: db.nextId('khm'), keId, gocLinhVuc: m.gocLinhVuc, noiDung: m.noiDung,
        ketQua: giong ? giong.ketQua : '', nhanXet: giong ? giong.nhanXet : '',
        tiepTucThangSau: giong && giong.tiepTucThangSau ? 1 : 0, capNhatLuc: luc,
      });
    }
  }

  // GHI ĐÈ danh sách bài của một kế hoạch, GIỮ phần nhìn lại cho bài còn được
  // tích — đổi nhãn (học mới → ôn tập) không đổi bài, nên nhận xét đi theo bài.
  function ghiBaiHoc(keId, ds, luc, ct = null) {
    const cu = baiCuaKe(keId);
    // Theo một chương trình (góp ý 06/10, mục 6): chỉ thay bài CỦA chương
    // trình đó — bài cô khác tích ở tab khác giữ nguyên.
    if (ct) {
      for (const o of cu) if (chuongTrinhCuaGoc(o.gocLinhVuc) === ct) db.run('DELETE FROM kehoachbe_muc_bai WHERE id = ?', [o.id]);
    } else db.run('DELETE FROM kehoachbe_muc_bai WHERE keId = ?', [keId]);
    // Dòng bài được ghi lại với mã MỚI, nên mức độ cuối tháng phải đi theo bài
    // sang dòng mới — không thì đổi một nhãn là mất phần đánh giá đã ghi.
    const xoa = ct ? cu.filter(o => chuongTrinhCuaGoc(o.gocLinhVuc) === ct) : cu;
    for (const o of xoa) { try { db.run('DELETE FROM kehoachbe_bai_muc_do WHERE mucBaiId = ?', [o.id]); } catch (_) { /* chưa có bảng */ } }
    for (const b of ds) {
      const giong = cu.find(o => o.baiHocId === b.baiHocId);
      const id = db.nextId('khmb');
      db.insert('kehoachbe_muc_bai', {
        id, keId, baiHocId: b.baiHocId, nhan: b.nhan,
        ketQua: giong ? giong.ketQua : '',
        nhanXet: giong ? giong.nhanXet : '',
        tiepTucThangSau: giong && giong.tiepTucThangSau ? 1 : 0,
        capNhatLuc: luc,
      });
      if (giong && (giong.mucDo || giong.tiepTuc)) {
        try { ghiMucDo(id, giong.mucDo, giong.tiepTuc, null, luc); } catch (_) { /* chưa có bảng */ }
      }
    }
  }

  // KHOÁ KHI ĐANG CHỜ DUYỆT, VÀ KHOÁ KHI ĐÃ DUYỆT.
  //
  // Sửa sau lưng người duyệt thì chữ ký duyệt không còn nghĩa gì. Cô muốn sửa
  // tiếp thì rút lại (`thu-hoi`) — một hành động có ghi lại, chứ không phải
  // sửa lén.
  //
  // Nhưng phần NHÌN LẠI CUỐI THÁNG thì vẫn ghi được trên bản đã duyệt — đó
  // chính là việc của cuối tháng, và nó không đụng tới nội dung đã duyệt.
  function duocSuaNoiDung(k) {
    return !k || k.trangThai === 'nhap' || k.trangThai === 'tra-lai';
  }

  function chanNeuKhoa(res, k) {
    if (duocSuaNoiDung(k)) return false;
    res.status(400).json({
      error: k.trangThai === 'cho-duyet'
        ? 'Kế hoạch này đã gửi quản lý duyệt nên đang khoá. Cô bấm "Rút lại" nếu muốn sửa tiếp.'
        : 'Kế hoạch này đã được duyệt nên phần nội dung khoá lại. Phần nhìn lại cuối tháng thì cô vẫn ghi được.',
    });
    return true;
  }

  // ---------------------------------------------- TRẠNG THÁI TỪNG CHƯƠNG TRÌNH

  function dongCt(keId) {
    try {
      return new Map(db.all('kehoachbe_ke_ct', 'SELECT * FROM kehoachbe_ke_ct WHERE keId = ?', [keId])
        .map(r => [r.chuongTrinh, r]));
    } catch (_) { return new Map(); }
  }

  // Phần nào của bản kế hoạch có nội dung: bài đã tích hoặc mục chữ, theo góc.
  function ctCoNoiDung(keId) {
    const co = new Set();
    for (const b of baiCuaKe(keId)) if (b.gocLinhVuc) co.add(chuongTrinhCuaGoc(b.gocLinhVuc));
    for (const m of mucCuaKe(keId)) co.add(chuongTrinhCuaGoc(m.gocLinhVuc));
    return co;
  }

  // Trạng thái của ba phần. Bản chưa có dòng ở bảng phụ (lập trước đợt này):
  // phần CÓ nội dung mang trạng thái của cả bản — đúng như nó đang hiện với
  // quản lý hôm nay; phần trống là nháp.
  function trangThaiCt(k) {
    const dong = dongCt(k.id);
    const co = ctCoNoiDung(k.id);
    const ra = {};
    for (const ct of MA_CT) {
      const r = dong.get(ct);
      const goc = r || (co.has(ct)
        ? { trangThai: k.trangThai, coLap: k.coLap, guiLuc: k.guiLuc, nguoiDuyet: k.nguoiDuyet,
          duyetLuc: k.duyetLuc, yKienDuyet: k.yKienDuyet, capNhatLuc: k.capNhatLuc }
        // Phần chưa ai soạn: KHÔNG có mốc. Mốc của cả bản đổi mỗi khi cô
        // khác lưu phần của họ — mượn mốc đó là cô soạn phần trống này bị báo
        // "đụng độ" oan với một phần cô không hề đụng tới.
        : { trangThai: 'nhap', coLap: null, guiLuc: null, nguoiDuyet: null, duyetLuc: null, yKienDuyet: '', capNhatLuc: null });
      ra[ct] = {
        trangThai: TRANG_THAI_DUYET.includes(goc.trangThai) ? goc.trangThai : 'nhap',
        coLap: goc.coLap || null, guiLuc: goc.guiLuc || null,
        nguoiDuyet: goc.nguoiDuyet || null, duyetLuc: goc.duyetLuc || null,
        yKienDuyet: goc.yKienDuyet || '', capNhatLuc: goc.capNhatLuc || null,
        coNoiDung: co.has(ct), daTach: !!r,
      };
    }
    return ra;
  }

  // Tách bản kế hoạch ra ba phần (ghi ba dòng ở bảng phụ) ngay trước lần ghi
  // đầu tiên theo chương trình. Ghi đúng trạng thái đang hiện — không phần nào
  // đổi trạng thái chỉ vì được tách.
  function damBaoCt(k) {
    const tt = trangThaiCt(k);
    for (const ct of MA_CT) {
      if (tt[ct].daTach) continue;
      const { coNoiDung: _c, daTach: _d, ...r } = tt[ct];
      db.run(`INSERT OR IGNORE INTO kehoachbe_ke_ct
        (keId, chuongTrinh, trangThai, coLap, guiLuc, nguoiDuyet, duyetLuc, yKienDuyet, capNhatLuc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [k.id, ct, r.trangThai, r.coLap, r.guiLuc, r.nguoiDuyet, r.duyetLuc, r.yKienDuyet, r.capNhatLuc]);
    }
  }

  function datCt(keId, ct, vao) {
    const cot = Object.keys(vao);
    db.run(`UPDATE kehoachbe_ke_ct SET ${cot.map(c => `${c} = ?`).join(', ')} WHERE keId = ? AND chuongTrinh = ?`,
      [...cot.map(c => vao[c]), keId, ct]);
  }

  // GIỮ `kehoachbe_ke.trangThai` ĐÚNG cho mọi chỗ đang đọc nó (Hành trình của
  // gia đình chỉ hiện bản 'da-duyet', huy hiệu, app đời cũ): gộp từ các phần
  // CÓ nội dung — còn phần nào chờ duyệt thì cả bản "chờ duyệt"; còn phần nào
  // bị gửi lại thì "gửi lại"; còn phần nào nháp thì "nháp"; tất cả đã duyệt
  // thì mới "đã duyệt".
  function dongBoKe(keId) {
    const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [keId]);
    if (!k) return;
    const tt = trangThaiCt(k);
    const co = MA_CT.filter(ct => tt[ct].coNoiDung).map(ct => tt[ct]);
    if (!co.length) {
      // Bản đã tách mà không còn phần nào có nội dung: cả bản là một bản nháp
      // trống — không để cột gộp kẹt "gửi lại" (vòng rà Đ232).
      if (MA_CT.some(ct => tt[ct].daTach) && k.trangThai === 'tra-lai') {
        db.update('kehoachbe_ke', k.id, { trangThai: 'nhap', guiLuc: null, yKienDuyet: '' });
      }
      return;
    }
    const gom = co.some(x => x.trangThai === 'cho-duyet') ? 'cho-duyet'
      : co.some(x => x.trangThai === 'tra-lai') ? 'tra-lai'
        : co.some(x => x.trangThai === 'nhap') ? 'nhap' : 'da-duyet';
    const moiNhat = (truong) => co.map(x => x[truong]).filter(Boolean).sort().pop() || null;
    const duyetCuoi = co.filter(x => x.duyetLuc).sort((a, b) => String(a.duyetLuc).localeCompare(String(b.duyetLuc))).pop();
    const traLai = co.find(x => x.trangThai === 'tra-lai');
    db.update('kehoachbe_ke', k.id, {
      trangThai: gom,
      guiLuc: gom === 'nhap' ? null : moiNhat('guiLuc'),
      nguoiDuyet: duyetCuoi ? duyetCuoi.nguoiDuyet : k.nguoiDuyet,
      duyetLuc: duyetCuoi ? duyetCuoi.duyetLuc : k.duyetLuc,
      yKienDuyet: traLai ? traLai.yKienDuyet : (gom === 'da-duyet' ? '' : k.yKienDuyet),
    });
  }

  // QUYỀN SOẠN TỪNG CHƯƠNG TRÌNH. Quản lý soạn được cả ba. Cô soạn phần của
  // vai cô ở nhóm đó (lib/nhom-co.js). Phần mà nhóm CHƯA khai cô nào giữ thì
  // cô phụ trách nhóm soạn thay — trường chưa khai vai thì mọi thứ chạy y như
  // trước đợt này (Nguyên tắc số 1).
  function ctCuaCo(user, classId) {
    if (user.role === 'admin') return MA_CT.slice();
    const cua = nhomCo.nhomCua(db, classId, user.id);
    const ds = [cua];
    if (cua === nhomCo.MAC_DINH) {
      const daKhai = new Set(Object.values(nhomCo.nhomTheoLop(db, classId)));
      for (const ct of MA_CT) if (ct !== cua && !daKhai.has(ct)) ds.push(ct);
    }
    return ds;
  }
  function chanNeuKhongPhanCua(res, user, classId, ct) {
    if (ctCuaCo(user, classId).includes(ct)) return false;
    res.status(403).json({
      error: `Phần ${nhomCo.CHUONG_TRINH[ct] || ct} do ${(nhomCo.TEN_NHOM[ct] || 'cô phụ trách').toLowerCase()} của nhóm soạn. `
        + 'Cô mở đúng tab chương trình của mình nhé.',
    });
    return true;
  }
  function chanNeuCtKhoa(res, tt) {
    if (tt.trangThai === 'nhap' || tt.trangThai === 'tra-lai') return false;
    res.status(400).json({
      error: tt.trangThai === 'cho-duyet'
        ? 'Phần này đã gửi quản lý duyệt nên đang khoá. Cô bấm "Rút lại" nếu muốn sửa tiếp.'
        : 'Phần này đã được duyệt nên nội dung khoá lại. Phần nhìn lại cuối tháng thì cô vẫn ghi được.',
    });
    return true;
  }

  // Báo cô đã gửi duyệt: được duyệt, hay được gửi lại kèm lý do. Tin đẩy là
  // dấu hiệu NGAY; huy hiệu ở cuối tệp là dấu vết BỀN (đếm phần bị gửi lại).
  // Từ Đ260c tin này vào cả chuông của cô (lib/thong-bao-nv.js), không chỉ đẩy.
  function baoCo(coId, goi) {
    try {
      if (!coId || !modules.dangBat('kehoachbe')) return;
      tbnv.gui({ ...goi, toi: { userIds: [coId] } });
    } catch (_) { /* chuông và đẩy là việc phụ */ }
  }

  // BÁO GIA ĐÌNH KHI PHẦN KẾ HOẠCH ĐƯỢC DUYỆT (Đ264a, phiếu 5 ngày 01/12).
  //
  // Gia đình đọc kế hoạch ĐÃ DUYỆT ở Hành trình học tập (modules/hanhtrinh,
  // `dongThangNay`) — nên tin trỏ về `#/hanhtrinh/<mã bé>`: nhà hai con mở đúng
  // bé (Đ262a). Hành trình tắt thì gia đình không có chỗ đọc, không báo.
  //
  // MỖI PHẦN BÁO ĐÚNG MỘT LẦN: bảng `kehoachbe_bao_gia_dinh` giữ dấu đã báo.
  // Mở lại theo đề xuất sửa rồi duyệt lần hai không làm chuông nhà kêu lại.
  // Chỉ báo SỰ KIỆN (tên bé, tháng, tên phần) — không chép bài, không chép ý
  // kiến duyệt, và không bao giờ nhắc tới phần còn đang nháp (lớp 1 của cô).
  // Tháng đã qua thì thôi: Hành trình chỉ hiện kế hoạch tháng này.
  function baoGiaDinhDaDuyet(sach, nguoiTao) {
    try {
      if (!modules.dangBat('kehoachbe') || !modules.dangBat('hanhtrinh')) return;
      const thangNayVN = thangNay();
      const theoBe = new Map();
      const luc = new Date().toISOString();
      for (const { k, ct } of sach) {
        if (k.thang < thangNayVN) continue;
        const moi = db.run('INSERT OR IGNORE INTO kehoachbe_bao_gia_dinh (keId, chuongTrinh, baoLuc) VALUES (?, ?, ?)',
          [k.id, ct, luc]).changes;
        if (!moi) continue;
        const khoa = `${k.studentId}|${k.thang}`;
        if (!theoBe.has(khoa)) theoBe.set(khoa, { studentId: k.studentId, thang: k.thang, phan: [] });
        theoBe.get(khoa).phan.push(nhomCo.CHUONG_TRINH[ct] || ct);
      }
      for (const { studentId, thang, phan } of theoBe.values()) {
        const be = db.findStudent(studentId);
        if (!be) continue;
        tbb.gui({
          studentId, loai: 'ke-hoach', nguoiTao,
          tieuDe: `Kế hoạch tháng ${thangSo(thang)} của ${be.name} đã được duyệt`,
          noiDung: `Phần ${phan.join(', ')}. `
            + (thang === thangNayVN
              ? 'Mở Hành trình học tập để xem những bài cô làm cùng con ở lớp tháng này.'
              : `Những bài cô làm cùng con ở lớp sẽ hiện ở Hành trình học tập từ đầu tháng ${thangSo(thang)}.`),
          hash: `#/hanhtrinh/${studentId}`,
        });
      }
    } catch (_) { /* tin gia đình là việc phụ — duyệt đã xong */ }
  }

  function luaCuaBai(baiHocId) {
    try {
      return db.all('kehoachbe_baihoc_lua', 'SELECT lua FROM kehoachbe_baihoc_lua WHERE baiHocId = ? ORDER BY lua', [baiHocId])
        .map(r => r.lua);
    } catch (_) { return []; }
  }
  function conCuaBai(baiHocId) {
    try {
      const r = db.first('kehoachbe_baihoc_con', 'SELECT linhVucCon FROM kehoachbe_baihoc_con WHERE baiHocId = ?', [baiHocId]);
      return r ? r.linhVucCon : '';
    } catch (_) { return ''; }
  }
  // Chưa có bảng lộ trình thì chưa có mục tiêu nào — bài nào cũng là bài thường.
  function laMucTieuLoTrinh(baiHocId) {
    try {
      return !!db.first('kehoachbe_lotrinh_muctieu', 'SELECT baiHocId FROM kehoachbe_lotrinh_muctieu WHERE baiHocId = ?', [baiHocId]);
    } catch (_) { return false; }
  }

  // =========================================================================
  // ĐỌC
  // =========================================================================

  // Cả nhóm, một tháng — màn chính của cô.
  app.get('/api/kehoachbe', requireRole('teacher', 'admin'), (req, res) => {
    const classId = chuoi(req.query.classId, 40) || (nhomCuaToi(req.user)[0] || {}).id || '';
    if (!classId) return res.json({ thang: thangNay(), classId: '', danhSach: [] });
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền xem kế hoạch của nhóm này' });
    }
    const thang = THANG_RE.test(String(req.query.thang || '')) ? req.query.thang : thangNay();
    const khaiLua = luaNhom.khaiCua(db, classId);
    const tat = tatCuaNhom(classId);
    damBaoCungCo();

    const be = beCuaNhom(classId);
    const lichSu = lichSuCuaNhom(be.map(b => b.id), thang);
    const lichSuBai = lichSuBaiCuaNhom(be.map(b => b.id), thang);
    const danhSach = be.map(b => {
      const ke = keCuaBe(b.id, thang);
      const lua = luaKhoCuaBe(b.dob, thang, khaiLua);
      return {
        studentId: b.id, hoTen: b.name, avatar: b.avatar, ke,
        // Các tháng trước, mới nhất trước (góp ý 20/10, N3) — khoá thêm.
        lichSu: lichSu.get(b.id),
        // Từng bài từ đầu năm học, kèm mức gần nhất (09/12, mục 12–13) — khoá thêm.
        lichSuBai: lichSuBai.get(b.id),
        // Lứa của kho bài cho bé này ở tháng đang xem (góp ý 06/10, mục 6).
        lua,
        // Chương trình bé học được theo lứa (03/12: nhà trẻ không có Cambridge).
        ctCuaBe: ctCuaLua(lua),
        // Gợi ý từ tháng gần nhất — chỉ khi bé CHƯA có bản tháng này; đã có
        // bản thì cô đã quyết rồi, gợi ý nữa là nói chen.
        goiY: ke ? null : goiYChoThang(b.id, thang),
        // KHOÁ MỚI (vòng rà Đ232): bé đã có bản nhưng còn PHẦN chương trình
        // chưa ai soạn. Từ Đ229 mỗi cô lưu phần của mình — cô Montessori lưu
        // trước không có nghĩa cô Cambridge "đã quyết rồi". Màn hình dùng khoá
        // này cho đúng phần còn trống; khoá `goiY` giữ nguyên nghĩa cũ.
        goiYPhanTrong: ke && MA_CT.some(ct => ke.chuongTrinh && ke.chuongTrinh[ct]
          && !ke.chuongTrinh[ct].coNoiDung && ke.chuongTrinh[ct].trangThai === 'nhap')
          ? goiYChoThang(b.id, thang) : null,
      };
    });

    res.json({
      thang, classId,
      thangTruoc: thangTruoc(thang),
      gocLinhVuc: GOC_LINH_VUC.map(([ma, ten]) => ({ ma, ten, chuongTrinh: chuongTrinhCuaGoc(ma) })),
      // BA TAB THEO CHƯƠNG TRÌNH (Đ195, việc 22) — THÊM MỘT KHOÁ BÊN CẠNH,
      // KHÔNG ĐỔI KHOÁ CŨ. `gocLinhVuc` giữ nguyên hình dạng cũ cộng đúng một
      // trường, nên điện thoại đang giữ bản app cũ đọc nó y như trước và
      // không hề biết `chuongTrinhTab` có mặt.
      //
      // Chủ dự án 03/12: chỉ những phần nhóm này học — nhóm toàn bé nhà trẻ
      // không có tab Cambridge, trừ khi tháng này còn bản Cambridge cũ để đọc.
      chuongTrinhTab: danhSach.length
        ? tabChuongTrinh().filter(t => danhSach.some(x => x.ctCuaBe.includes(t.ma)
          || (x.ke && x.ke.chuongTrinh && x.ke.chuongTrinh[t.ma] && x.ke.chuongTrinh[t.ma].coNoiDung)))
        : tabChuongTrinh(),
      // Bộ mức hiện hành (Đ271), kể cả mức đã ẩn (`an`) để bản cũ còn ra chữ.
      ketQua: ndg.choManHinh(db),
      nhanBai: NHAN_BAI.map(([ma, ten]) => ({ ma, ten })),
      // Nhãn được chọn MỚI theo từng chương trình (09/12, mục 10) — khoá thêm.
      nhanMoiTheoCt: Object.fromEntries(MA_CT.map(c => [c, nhanMoiCuaCt(c)])),
      ketLuanBai: KET_LUAN_BAI.map(([ma, ten]) => ({ ma, ten })),
      // Nhìn lại cuối tháng từng bài (góp ý 06/10, mục 7): các mức kèm chữ quy
      // ước và diễn giải, và hai cách "tiếp tục ở tháng sau".
      mucDo: ndg.choManHinh(db),
      // Thang riêng từng chương trình (09/12, mục 9) — khoá thêm; `mucDo` giữ
      // bộ chung để app cũ và mã ngoài thang vẫn ra chữ.
      mucDoTheoCt: mucDoTheoCt(),
      tiepTuc: TIEP_TUC.map(([ma, ten]) => ({ ma, ten })),
      // Kho của CƠ SỞ của nhóm: bỏ môn hiệu trưởng đã tắt (góp ý 18/11).
      baiHoc: danhMucBai({ tat }),
      // Lộ trình Cambridge theo tuần (Đ275) — khoá thêm, app cũ bỏ qua.
      loTrinh: loTrinhChoKe(tat),
      monTatCoSo: [...tat],
      laQuanLy: req.user.role === 'admin',
      nhom: nhomCuaToi(req.user).map(c => ({ id: c.id, name: c.name })),
      // Ba tab và phần cô này soạn được ở nhóm này (góp ý 06/10, mục 6).
      ctDuocSua: ctCuaCo(req.user, classId),
      ctCuaToi: req.user.role === 'admin' ? null : nhomCo.nhomCua(db, classId, req.user.id),
      luaKho: luaKhoChoManHinh(),
      linhVucCon: linhVucConChoManHinh(),
      danhSach,
      // Đếm theo TRẠNG THÁI DUYỆT, không đếm gì về đứa trẻ: đây là con số về
      // việc giấy tờ của cô và của quản lý, không phải con số về các bé.
      tong: {
        soBe: danhSach.length,
        chuaLap: danhSach.filter(x => !x.ke).length,
        choDuyet: danhSach.filter(x => x.ke && x.ke.trangThai === 'cho-duyet').length,
        daDuyet: danhSach.filter(x => x.ke && x.ke.trangThai === 'da-duyet').length,
        traLai: danhSach.filter(x => x.ke && x.ke.trangThai === 'tra-lai').length,
        deXuatCho: danhSach.filter(x => x.ke && x.ke.deXuat && x.ke.deXuat.trangThai === 'cho-duyet').length,
      },
    });
  });

  // XUẤT EXCEL KẾ HOẠCH THÁNG CỦA NHÓM (09/12, mục 11) — cho cô và quản lý
  // in ra, ghi tay rồi đối chiếu. Cùng quyền với màn lập kế hoạch: xem được
  // nhóm (`canAccessClass`); một bé (`studentId`) thì thêm quyền với bé và bé
  // phải thuộc nhóm. Ba trang: kế hoạch tháng (mỗi bài một hàng, kèm lịch sử
  // từ đầu năm học), Cambridge theo block chứa giữa tháng, chú giải ba thang.
  // Không cột phần trăm, không cột đếm gì về bé (QUY TẮC 4).
  const TEN_TRANG_THAI = { nhap: 'Nháp', 'cho-duyet': 'Chờ duyệt', 'da-duyet': 'Đã duyệt', 'tra-lai': 'Gửi lại cô sửa' };
  const thangNgan = (t) => `T${Number(t.slice(5, 7))}`;
  app.get('/api/kehoachbe/xuat-excel', requireRole('teacher', 'admin'), (req, res) => {
    const classId = chuoi(req.query.classId, 40);
    if (!classId) return res.status(400).json({ error: 'Chưa chọn nhóm lớp' });
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền xem kế hoạch của nhóm này' });
    }
    const thang = String(req.query.thang || '');
    if (!THANG_RE.test(thang)) return res.status(400).json({ error: 'Tháng chưa đúng dạng' });
    let dsBe = beCuaNhom(classId);
    const studentId = chuoi(req.query.studentId, 40);
    if (studentId) {
      if (!db.canAccessStudent(req.user, studentId)) {
        return res.status(403).json({ error: 'Không có quyền xem kế hoạch của bé này' });
      }
      dsBe = dsBe.filter(b => b.id === studentId);
      if (!dsBe.length) return res.status(404).json({ error: 'Bé này không thuộc nhóm lớp đã chọn' });
    } else if (req.query.studentIds) {
      // Vài bé đã chọn (Đ287): "a,b,c". Cùng luật với đường tắt: mỗi bé phải
      // thuộc nhóm này và người tải được xem bé đó.
      const chon = String(req.query.studentIds).split(',').map(x => chuoi(x, 40)).filter(Boolean);
      if (!chon.length || chon.length > TOI_DA_BE_CHON
        || chon.some(id => !dsBe.some(x => x.id === id) || !db.canAccessStudent(req.user, id))) {
        return res.status(400).json({ error: 'Có bé không thuộc nhóm lớp đang chọn — cô tải lại màn rồi chọn lại nhé' });
      }
      dsBe = dsBe.filter(x => chon.includes(x.id));
    }
    const khaiLua = luaNhom.khaiCua(db, classId);
    const lichSuBai = lichSuBaiCuaNhom(dsBe.map(b => b.id), thang);

    // Chữ mức theo thang của chương trình; "Chưa quan sát thấy" (bản cũ) và
    // mức ngoài thang trùng chữ của thang thì ghi nguyên chữ — cùng luật với
    // tệp xuất của văn phòng (xuatbaocao).
    const nhoMuc = new Map();
    const mucCua = (ct, ma) => {
      const khoa = `${ct}\n${ma}`;
      if (!nhoMuc.has(khoa)) nhoMuc.set(khoa, ndg.timMucCt(db, ct, ma));
      return nhoMuc.get(khoa);
    };
    const chuThang = new Map();
    const trungThang = (ct, k) => {
      if (!chuThang.has(ct)) chuThang.set(ct, new Set(ndg.boMucCt(db, ct).map(x => String(x.kyTu || '').toUpperCase())));
      return chuThang.get(ct).has(String(k || '').toUpperCase());
    };
    const chuMuc = (ct, ma) => {
      const m = ma ? mucCua(ct, ma) : null;
      if (!m) return '';
      if (!m.kyTu || ma === 'chua-quan-sat-thay' || (m.ngoaiThang && trungThang(ct, m.kyTu))) return m.nhan;
      return `${m.kyTu} · ${m.nhan}`;
    };
    const tenGoc = (g) => (GOC_LINH_VUC.find(x => x[0] === g) || [g, g || ''])[1];
    const thuTuGoc = (g) => { const i = MA_GOC.indexOf(g); return i < 0 ? MA_GOC.length : i; };
    const tenNhan = (ma) => (NHAN_BAI.find(x => x[0] === ma) || [ma, ''])[1];
    const tenTiep = (ma) => (TIEP_TUC.find(x => x[0] === ma) || [ma, ''])[1];
    const tenKetLuan = (ma) => (KET_LUAN_BAI.find(x => x[0] === ma) || [ma, ''])[1];
    const chuLichSu = (x) => (x ? x.thang.map(t => `${thangNgan(t.thang)} ${tenNhan(t.nhan).toLowerCase()}`).join(', ') : '');
    const chuGanNhat = (x) => {
      if (!x || !x.ganNhat) return '';
      const g = x.ganNhat;
      const chu = g.chuCai && g.mucDo !== 'chua-quan-sat-thay' ? `${g.chuCai} · ${g.ten}` : g.ten;
      return `${chu} (${thangNgan(g.thang)})`;
    };

    const COT_THANG = ['Bé', 'Lứa', 'Chương trình', 'Lĩnh vực', 'Môn', 'Bài / việc', 'Tháng này', 'Các tháng trước',
      'Gần nhất', 'Nhìn lại tháng này', 'Ghi chú', 'Trạng thái', 'Ghi chép tay'];
    const hangThang = [COT_THANG];
    for (const be of dsBe) {
      const lua = luaKhoCuaBe(be.dob, thang, khaiLua);
      const dau = [be.name, lua ? tenLuaDu(lua) : ''];
      const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [be.id, thang]);
      if (!k) { hangThang.push([...dau, '', '', '', 'Chưa lập kế hoạch tháng này', '', '', '', '', '', '', '']); continue; }
      const tt = trangThaiCt(k);
      const ls = lichSuBai.get(be.id) || {};
      const dong = [
        ...baiCuaKe(k.id).map(b => {
          const ct = chuongTrinhCuaGoc(b.gocLinhVuc);
          const nhinLai = [b.mucDo ? chuMuc(ct, b.mucDo) : tenKetLuan(b.ketQua), b.tiepTuc ? tenTiep(b.tiepTuc) : '']
            .filter(Boolean).join(' — ');
          return { goc: b.gocLinhVuc, ct, mon: b.linhVucCon ? tenConCua(b.linhVucCon) : '', ten: b.ten,
            nhan: tenNhan(b.nhan), truoc: chuLichSu(ls[b.baiHocId]), ganNhat: chuGanNhat(ls[b.baiHocId]),
            nhinLai, ghiChu: b.nhanXet || '' };
        }),
        ...mucCuaKe(k.id).map(m => {
          const ct = chuongTrinhCuaGoc(m.gocLinhVuc);
          return { goc: m.gocLinhVuc, ct, mon: '', ten: m.noiDung, nhan: 'Việc khác', truoc: '', ganNhat: '',
            nhinLai: chuMuc(ct, m.ketQua), ghiChu: m.nhanXet || '' };
        }),
      ].map((d, i) => ({ ...d, i })).sort((a, b) => thuTuGoc(a.goc) - thuTuGoc(b.goc) || a.i - b.i);
      if (!dong.length) {
        hangThang.push([...dau, '', '', '', 'Kế hoạch tháng này chưa có bài', '', '', '', '', '', TEN_TRANG_THAI[k.trangThai] || 'Nháp', '']);
      }
      for (const d of dong) {
        hangThang.push([...dau, nhomCo.CHUONG_TRINH[d.ct] || '', tenGoc(d.goc), d.mon, d.ten, d.nhan, d.truoc, d.ganNhat,
          d.nhinLai, d.ghiChu, TEN_TRANG_THAI[tt[d.ct].trangThai] || 'Nháp', '']);
      }
    }

    // CAMBRIDGE THEO BLOCK: block của bé chứa ngày 15 của tháng (tháng rơi vào
    // kỳ nghỉ giữa hai block thì block cuối cùng chạm tháng đó).
    const COT_BLOCK = ['Bé', 'Block', 'Môn', 'Tuần', 'Mã', 'Mục tiêu', 'Loại', 'Nhìn lại', 'Ở block sau', 'Ghi chú',
      'Trạng thái', 'Ghi chép tay'];
    const hangBlock = [COT_BLOCK];
    const giuaThang = `${thang}-15`;
    const dauThang = `${thang}-01`;
    const cuoiThang = `${thang}-31`;
    const soBlockDung = new Set();
    const tenLoai = (ma) => (LOAI_MUC_TIEU.find(x => x[0] === ma) || [ma, ma || ''])[1];
    const tenTiepBlock = (ma) => (TIEP_TUC_BLOCK.find(x => x[0] === ma) || [ma, ''])[1];
    let bo = null;
    try { damBaoCungCo(); bo = boLoTrinh(); } catch (_) { bo = null; }   // bảng lộ trình chưa có (máy cũ): trang này trống
    for (const be of bo ? dsBe : []) {
      const info = blockCuaBe(be, bo);
      if (info.khongHoc) continue;
      if (info.chuaRoLua) { hangBlock.push([be.name, '', '', '', '', 'Chưa rõ lứa Cambridge của bé', '', '', '', '', '', '']); continue; }
      const cham = info.cacBlock.filter(c => c.tuNgay <= cuoiThang && c.denNgay >= dauThang);
      const x = cham.find(c => c.tuNgay <= giuaThang && c.denNgay >= giuaThang) || cham[cham.length - 1];
      if (!x) {
        hangBlock.push([be.name, '', '', '', '', info.hl ? 'Tháng này không thuộc block nào' : 'Nhóm chưa đặt lịch block', '', '', '', '', '', '']);
        continue;
      }
      soBlockDung.add(x.soBlock);
      const ke = keBlockCua(be.id, info.namHoc, info.lua, x.soBlock);
      const song = mucTieuBlock(bo, info.lua, x.soBlock, tatCuaNhom(be.classId));
      const { tuNgay, denNgay } = khoangCua(info, x.soBlock, ke);
      const block = blockChoManHinh(docBan(ke) ? monTuBan(banCuaKe(ke.id), song, bo) : song.mon, x.soBlock, tuNgay, denNgay);
      const nl = new Map(ke ? nhinLaiCua(ke.id).map(r => [r.baiHocId, r]) : []);
      const nhanBlock = `Block ${x.soBlock} (${ngayDuCua(tuNgay)} – ${ngayDuCua(denNgay)})`;
      const trangThai = ke ? TEN_TRANG_THAI[ke.trangThai] || 'Nháp' : 'Chưa lập';
      let co = false;
      for (const m of block.mon) {
        for (const t of m.tuan) {
          for (const mu of t.muc) {
            const r = nl.get(mu.baiHocId);
            co = true;
            hangBlock.push([be.name, nhanBlock, m.ten, t.nhan, mu.ma, mu.ten, tenLoai(mu.loai),
              r ? chuMuc('nuoc-ngoai', r.mucDo) : '', r && r.tiepTuc ? tenTiepBlock(r.tiepTuc) : '', r ? r.nhanXet || '' : '',
              trangThai, '']);
          }
        }
      }
      if (!co) hangBlock.push([be.name, nhanBlock, '', '', '', 'Lộ trình của block này chưa có mục tiêu', '', '', '', '', trangThai, '']);
    }
    const tenTrangBlock = soBlockDung.size === 1 ? `Cambridge Block ${[...soBlockDung][0]}` : 'Cambridge theo block';

    // CHÚ GIẢI: ba thang (cả mức đã ẩn — bản cũ có thể mang mức ấy), mức ngoài
    // thang mà tệp này thật sự dùng, và nhãn bài của tháng.
    const dongGiai = (ct, m, them) => [nhomCo.CHUONG_TRINH[ct], m.kyTu || m.nhan,
      [[...new Set([m.nhan, m.nhanEn].filter(Boolean))].join(' · '), m.dienGiai].filter(Boolean).join(' — ') + them];
    const chuGiai = [['Chương trình', 'Chữ', 'Nghĩa']];
    for (const ct of ndg.CHUONG_TRINH_CT) {
      // Mức đã ẩn chỉ vào chú giải khi tệp này thật sự có ô mang mức ấy.
      for (const m of ndg.boMucCt(db, ct)) {
        if (m.an && !nhoMuc.has(`${ct}\n${m.ma}`)) continue;
        chuGiai.push(dongGiai(ct, m, m.an ? ' (mức cũ, chỉ còn ở bản đã ghi)' : ''));
      }
      for (const [khoa, m] of nhoMuc) {
        if (m && m.ngoaiThang && khoa.startsWith(`${ct}\n`)) chuGiai.push(dongGiai(ct, m, ' (mức chung của trường, ngoài thang này)'));
      }
    }
    chuGiai.push([],
      ['Cột "Tháng này"', '', `${NHAN_BAI.map(x => (x[0] === 'mo-rong' ? `${x[1]} (chỉ Cambridge và bản cũ)` : x[1])).join(' · ')} · Việc khác (việc cô tự ghi, ngoài kho bài)`],
      ['Cột "Các tháng trước"', '', 'Từ đầu năm học: T10 = tháng 10, kèm nhãn bài của tháng đó.'],
      ['Cột "Gần nhất"', '', 'Mức nhìn lại gần nhất của bài ở các tháng trước, kèm tháng.'],
      [],
      ['', '', 'Chữ chỉ là nhãn đọc kèm, đúng bộ chữ trên tờ giấy của trường; không dùng để so các bé với nhau.'],
      ['', '', 'Ô "Nhìn lại" còn trống: cô chưa ghi nhìn lại — không phải con không làm được.']);

    db.audit(req.user.id, 'kehoachbe-xuat-excel', studentId || null, { classId, thang, soBe: dsBe.length });
    const buf = xlsx.ghi([
      { ten: 'Kế hoạch tháng', dongTieuDe: true, cot: [24, 14, 18, 18, 18, 40, 12, 26, 22, 26, 30, 14, 30], hang: hangThang },
      { ten: tenTrangBlock, dongTieuDe: true, cot: [24, 28, 16, 18, 10, 50, 10, 22, 22, 30, 14, 30], hang: hangBlock },
      { ten: 'Chú giải', dongTieuDe: true, cot: [22, 14, 90], hang: chuGiai },
    ]);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Ke-hoach-${thang}.xlsx"`);
    res.send(buf);
  });

  // DANH MỤC BÀI HỌC — cô đọc, văn phòng / quản lý soạn.
  app.get('/api/kehoachbe/bai-hoc', requireRole('teacher', 'admin'), (req, res) => {
    const tatCa = req.user.role === 'admin' && String(req.query.tatCa || '') === '1';
    res.json({
      gocLinhVuc: GOC_LINH_VUC.map(([ma, ten]) => ({ ma, ten, chuongTrinh: chuongTrinhCuaGoc(ma) })),
      // BA TAB THEO CHƯƠNG TRÌNH (Đ195, việc 22) — THÊM MỘT KHOÁ BÊN CẠNH,
      // KHÔNG ĐỔI KHOÁ CŨ. `gocLinhVuc` giữ nguyên hình dạng cũ cộng đúng một
      // trường, nên điện thoại đang giữ bản app cũ đọc nó y như trước và
      // không hề biết `chuongTrinhTab` có mặt.
      chuongTrinhTab: tabChuongTrinh(),
      nhanBai: NHAN_BAI.map(([ma, ten]) => ({ ma, ten })),
      luaKho: luaKhoChoManHinh(),
      linhVucCon: linhVucConChoManHinh(),
      // Chương trình chỉ dành cho mẫu giáo (03/12) — kho lọc lứa nhà trẻ thì ẩn.
      ctChiMauGiao: CT_CHI_MAU_GIAO,
      // Nút nạp ở phần Cambridge chỉ hiện cho hiệu trưởng (Đ288).
      duocNapCambridge: laBanGiamHieu(req.user),
      baiHoc: danhMucBai({ tatCa }),
    });
  });

  // Kho bài do văn phòng / quản lý soạn: chặn mọi vai khác. Trả true khi đã chặn.
  function chiVanPhong(req, res) {
    if (req.user.role === 'admin') return false;
    res.status(403).json({ error: 'Danh mục bài học do văn phòng / quản lý soạn. Cô chỉ tích chọn từ danh mục.' });
    return true;
  }

  function luuBai(req, res, cu) {
    if (chiVanPhong(req, res)) return;
    // Mục tiêu lộ trình Cambridge (Đ275): đường này cắt tên còn 120 ký tự và
    // đổi được lứa / môn — làm lệch phần lộ trình. Sửa ở đường /lo-trinh.
    if (cu && laMucTieuLoTrinh(cu.id)) {
      return res.status(400).json({ error: 'Mục tiêu theo lộ trình Cambridge sửa ở phần Lộ trình tuần của kho bài' });
    }
    const b = req.body || {};
    const goc = b.gocLinhVuc === undefined && cu ? cu.gocLinhVuc : chuoi(b.gocLinhVuc, 40);
    if (!MA_GOC.includes(goc)) return res.status(400).json({ error: `Góc lĩnh vực "${goc}" không hợp lệ` });
    const ten = b.ten === undefined && cu ? cu.ten : chuoi(b.ten, TOI_DA_TEN_BAI);
    if (!ten) return res.status(400).json({ error: 'Bài học cần có tên' });
    const moTa = b.moTa === undefined && cu ? cu.moTa : chuoi(b.moTa, TOI_DA_MO_TA);
    const thuTu = b.thuTu === undefined
      ? (cu ? cu.thuTu : db.count('SELECT COUNT(*) AS n FROM kehoachbe_baihoc WHERE gocLinhVuc = ?', [goc]))
      : Number(b.thuTu);
    if (!Number.isInteger(thuTu) || thuTu < 0) return res.status(400).json({ error: 'Thứ tự chưa hợp lệ' });
    const active = b.active === undefined ? (cu ? cu.active : 1) : (b.active ? 1 : 0);
    // Lứa tuổi của bài (góp ý 06/10, mục 6). Không gửi = giữ nguyên; mảng rỗng
    // = dùng cho mọi lứa.
    let lua = null;
    if (b.lua !== undefined) {
      if (!Array.isArray(b.lua) || b.lua.some(x => !MA_LUA_KHO.includes(String(x)))) {
        return res.status(400).json({ error: 'Lứa tuổi chỉ có nhà trẻ (dưới 3 tuổi), 3–4, 4–5 hoặc 5–6' });
      }
      lua = [...new Set(b.lua.map(String))];
    }
    // Lĩnh vực con (góp ý 20/10). Không gửi = giữ nguyên; rỗng = chưa xếp mục.
    // Đổi góc mà không gửi thì mục cũ không thuộc góc mới sẽ được bỏ.
    let con = null;
    if (b.linhVucCon !== undefined) {
      con = chuoi(b.linhVucCon, 40);
      if (con && !linhVucConHop(con, goc)) {
        return res.status(400).json({ error: 'Mục con này không thuộc góc lĩnh vực đã chọn' });
      }
      // Mục con đã bỏ (03/12) không hiện trên màn nên màn gửi rỗng: giữ nguyên
      // dòng cũ trong bảng, không xoá.
      if (con === '' && cu && conCuaBai(cu.id) && !laMucConDangDung(conCuaBai(cu.id))) con = null;
    } else if (cu && cu.gocLinhVuc !== goc) {
      const cuCon = conCuaBai(cu.id);
      if (cuCon && laMucConDangDung(cuCon) && !linhVucConHop(cuCon, goc)) con = '';
    }
    if (GOC_CHI_MAU_GIAO.includes(goc) && lua && lua.includes('0-3')) {
      return res.status(400).json({ error: 'Cambridge chỉ dành cho lứa 3–6 tuổi — bỏ tích ô nhà trẻ giúp nhé' });
    }
    const conSau = con !== null ? con : (cu ? conCuaBai(cu.id) : '');
    if (LUA_BAT_BUOC[conSau] && lua && lua.some(l => !LUA_BAT_BUOC[conSau].includes(l))) {
      return res.status(400).json({ error: 'Tiếng Anh chỉ dành cho nhóm nhà trẻ — chỉ tích ô nhà trẻ (hoặc để trống) giúp nhé' });
    }

    napDanhMucNeuTrong();
    const id = cu ? cu.id : db.nextId('khbh');
    db.tx(() => {
      if (cu) db.update('kehoachbe_baihoc', id, { gocLinhVuc: goc, ten, moTa, thuTu, active });
      else db.insert('kehoachbe_baihoc', { id, gocLinhVuc: goc, ten, moTa, thuTu, active, nguoiTao: req.user.id, taoLuc: new Date().toISOString() });
      if (lua) {
        db.run('DELETE FROM kehoachbe_baihoc_lua WHERE baiHocId = ?', [id]);
        for (const l of lua) db.run('INSERT OR IGNORE INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, ?)', [id, l]);
      }
      if (con) {
        db.run(`INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, ?, ?)
                ON CONFLICT(baiHocId) DO UPDATE SET linhVucCon = excluded.linhVucCon, capNhatLuc = excluded.capNhatLuc`,
        [id, con, new Date().toISOString()]);
      } else if (con === '') {
        db.run('DELETE FROM kehoachbe_baihoc_con WHERE baiHocId = ?', [id]);
      }
    });
    db.audit(req.user.id, cu ? 'kehoachbe-sua-bai' : 'kehoachbe-them-bai', id,
      { gocLinhVuc: goc, ten, active, lua: lua || undefined, linhVucCon: con === null ? undefined : con });
    const r = db.first('kehoachbe_baihoc', 'SELECT * FROM kehoachbe_baihoc WHERE id = ?', [id]);
    const luaBai = luaCuaBai(id);
    const conBai = laMucConDangDung(conCuaBai(id)) ? conCuaBai(id) : '';
    res.json({ ok: true, baiHoc: { ...r, active: r.active !== 0, lua: luaBai, linhVucCon: conBai, luaApDung: luaApDung(luaBai, conBai) } });
  }

  app.post('/api/kehoachbe/bai-hoc', requireRole('teacher', 'admin'), (req, res) => luuBai(req, res, null));

  // SẮP XẾP MỘT KHỐI BÀI (góp ý 20/10, N5). Khối = góc + lĩnh vực con ('' là
  // khối "chưa xếp mục", cũng là cả góc Montessori). `ids` phải đúng trọn bộ
  // bài của khối, kể cả bài đã ẩn: lệch là màn hình đang giữ bản cũ, xếp theo
  // nó thì bài người khác vừa thêm / chuyển khối bị đặt sai chỗ. Đánh số lại
  // CẢ GÓC theo khối, để phân hệ khác chỉ đọc `thuTu` vẫn thấy đúng thứ tự.
  app.post('/api/kehoachbe/bai-hoc/sap-xep', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const b = req.body || {};
    const goc = chuoi(b.gocLinhVuc, 40);
    if (!MA_GOC.includes(goc)) return res.status(400).json({ error: `Góc lĩnh vực "${goc}" không hợp lệ` });
    const con = chuoi(b.linhVucCon, 40);
    if (con && !linhVucConHop(con, goc)) {
      return res.status(400).json({ error: 'Mục con này không thuộc góc lĩnh vực đã chọn' });
    }
    if (!Array.isArray(b.ids)) return res.status(400).json({ error: 'Danh sách bài cần xếp chưa hợp lệ' });
    const ids = b.ids.map(x => chuoi(x, 40));

    const baiGoc = danhMucBai({ tatCa: true }).filter(x => x.gocLinhVuc === goc);
    const cuaGoc = new Set(baiGoc.map(x => x.id));
    const lac = ids.filter(id => !cuaGoc.has(id));
    if (lac.length && db.first('kehoachbe_baihoc',
      `SELECT id FROM kehoachbe_baihoc WHERE id IN (${lac.map(() => '?').join(', ')}) LIMIT 1`, lac)) {
      return res.status(400).json({ error: 'Có bài không thuộc góc lĩnh vực này' });
    }
    // Bài mang mục con của góc khác (dữ liệu cũ) nằm ở khối "chưa xếp mục".
    const khoiCua = x => (x.linhVucCon && linhVucConHop(x.linhVucCon, goc) ? x.linhVucCon : '');
    const khoi = baiGoc.filter(x => khoiCua(x) === con).map(x => x.id);
    if (ids.length !== khoi.length || new Set(ids).size !== ids.length || ids.some(id => !khoi.includes(id))) {
      return res.status(409).json({ error: 'Kho bài vừa có người sửa, cô tải lại rồi xếp lại' });
    }

    const thuTuKhoi = [...LINH_VUC_CON.filter(([, , g]) => g === goc).map(([m]) => m), ''];
    const moi = thuTuKhoi.flatMap(k => (k === con ? ids : baiGoc.filter(x => khoiCua(x) === k).map(x => x.id)));
    db.tx(() => {
      moi.forEach((id, i) => db.run('UPDATE kehoachbe_baihoc SET thuTu = ? WHERE id = ?', [i, id]));
    });
    db.audit(req.user.id, 'kehoachbe-sap-xep-bai', goc, { linhVucCon: con, soBai: ids.length });
    res.json({ ok: true, baiHoc: danhMucBai({ tatCa: true }).filter(x => x.gocLinhVuc === goc) });
  });

  // =========================================================================
  // NẠP DANH SÁCH BÀI TỪ EXCEL (phiếu thử 02/12)
  // =========================================================================
  //
  // Văn phòng tải tệp mẫu, điền mỗi hàng một bài, nạp lại → XEM TRƯỚC (hàng nào
  // thêm, hàng nào đã có, hàng nào cần sửa) → Lưu. Cùng nếp với thực đơn và mẫu
  // báo cáo: không ghi gì cho tới khi bấm Lưu, và lúc Lưu đọc lại chính tệp ấy.
  //
  // TRÙNG = BỎ QUA, KHÔNG CẬP NHẬT: bài cùng lĩnh vực, cùng môn, cùng tên với
  // một bài đang dùng thì giữ nguyên bài đang có. Cập nhật thẳng là đổi lứa /
  // mô tả của bài đã tích trong kế hoạch của bé mà không ai nhìn thấy.
  //
  // "ẨN BÀI CŨ" (tuỳ chọn): bài đang dùng của những môn có trong tệp mà tệp
  // không nhắc tới thì ẨN (active = 0) — đúng cách kho bài vẫn ẩn bài, không
  // xoá. Bài trùng tên trong tệp được giữ. Màn xem trước kể tên từng bài sẽ ẩn.
  const tenGocCua = (ma) => (GOC_LINH_VUC.find(([m]) => m === ma) || [ma, ma])[1];
  const tenConCua = (ma) => (LINH_VUC_CON.find(([m]) => m === ma) || [ma, ''])[1];
  const tenLuaCua = (ma) => ({ '0-3': 'Nhà trẻ', '3-4': '3–4', '4-5': '4–5', '5-6': '5–6' })[ma] || ma;
  const GOC_THEO_CHU = new Map();
  for (const [ma, ten] of GOC_LINH_VUC) { GOC_THEO_CHU.set(boDau(ma), ma); GOC_THEO_CHU.set(boDau(ten), ma); }
  // Tên cũ / tên trường hay gọi.
  for (const [chu, ma] of [['Tiếng Việt', 'tieng-viet'], ['Tiếng Anh (Cambridge)', 'cambridge'], ['P.E', 'the-chat'], ['PE', 'the-chat']]) {
    GOC_THEO_CHU.set(boDau(chu), ma);
  }
  // Tên môn của góc không có trùng tên góc khác thì ghi ở cột Lĩnh vực cũng
  // hiểu (14/12): "Tiếng Anh" → Ngôn ngữ › Tiếng Anh. Tên trùng một góc thì
  // góc thắng. Hàng để trống cột Môn lấy luôn môn đó.
  const CON_THEO_CHU_GOC = new Map();
  for (const [m, t, g] of LINH_VUC_CON) {
    if (GOC_CHI_MAU_GIAO.includes(g)) continue;
    if (!GOC_THEO_CHU.has(boDau(t)) || GOC_THEO_CHU.get(boDau(t)) === g) {
      GOC_THEO_CHU.set(boDau(t), g);
      CON_THEO_CHU_GOC.set(boDau(t), m);
    }
  }
  function luaTheoChu(chu) {
    const t = boDau(chu).replace(/\s*tuoi$/, '').trim();
    if (t.startsWith('nha tre') || t === '0 3') return ['0-3'];
    if (t === 'mau giao') return LUA_MAU_GIAO.slice();
    const k = /^(\d) (\d)$/.exec(t);
    return k && MA_LUA_KHO.includes(`${k[1]}-${k[2]}`) ? [`${k[1]}-${k[2]}`] : null;
  }

  // Ô LỨA THÀNH NGÀY (review Đ273): văn phòng gõ "3-4" vào ô kiểu General,
  // Excel / Google Sheets đổi thành ngày (4/3 hay 3/4 tuỳ máy) và tệp lưu số
  // sê-ri ngày. Cặp {ngày, tháng}, không kể thứ tự, là {3,4} / {4,5} / {5,6}
  // thì ra đúng lứa đó; cặp khác → null.
  function luaTuSoNgay(so) {
    const ngay = xlsx.ngayTuSoExcel(so);
    if (!ngay) return null;
    const t = Number(ngay.slice(5, 7)); const d = Number(ngay.slice(8, 10));
    const ma = `${Math.min(t, d)}-${Math.max(t, d)}`;
    return Math.abs(t - d) === 1 && LUA_MAU_GIAO.includes(ma) ? [ma] : null;
  }

  // Đọc tệp → { dong, canhBao } hoặc { loi }. KHÔNG ghi gì.
  // `canhBao[].chan`: hàng phải sửa trước khi lưu; còn lại là lời nhắc.
  //
  // `gocNap` (09/12, mục 5): nạp ở MỘT khối lĩnh vực của kho. Hàng để trống
  // lĩnh vực lấy lĩnh vực đó; hàng ghi lĩnh vực khác bị chặn (nạp nhầm khối);
  // hàng chỉ có ô lĩnh vực điền sẵn của tệp mẫu là hàng trống.
  function docTepBai(buf, gocNap = '', conNap = '') {
    const bang = xlsx.doc(buf);
    const thuTu = [...bang.filter(b => b.ten === 'Bài học'), ...bang.filter(b => b.ten !== 'Bài học')];
    let trang = null; let dau = -1;
    for (const b of thuTu) {
      for (let r = 0; r < Math.min(6, b.hang.length) && !trang; r++) {
        if ((b.hang[r] || []).some(x => boDau(x).startsWith('ten bai'))) { trang = b; dau = r; }
      }
      if (trang) break;
    }
    if (!trang && bang.some(b => boDau(b.ten).startsWith('ke hoach theo tuan'))) {
      return { loi: 'Đây là tệp lộ trình Cambridge theo tuần — dùng nút “Nạp lộ trình Cambridge” ở phần Cambridge của kho bài (lộ trình do hiệu trưởng nạp).' };
    }
    if (!trang) return { loi: 'Tệp không có cột "Tên bài". Tải tệp mẫu của app về rồi điền vào đó nhé.' };
    const cot = {};
    (trang.hang[dau] || []).forEach((x, i) => {
      const t = boDau(x);
      const dat = (k) => { if (cot[k] === undefined) cot[k] = i; };
      if (t.startsWith('ten')) dat('ten');
      else if (t.startsWith('mon') || t.includes('linh vuc con')) dat('con');
      else if (t.startsWith('linh vuc') || t.startsWith('goc')) dat('goc');
      else if (t.startsWith('lua') || t.includes('do tuoi')) dat('lua');
      else if (t.startsWith('mo ta') || t.includes('muc tieu')) dat('moTa');
    });
    if (cot.goc === undefined && !gocNap) return { loi: 'Tệp không có cột "Lĩnh vực". Tải tệp mẫu của app về rồi điền vào đó nhé.' };
    const o = (h, k) => (cot[k] === undefined ? '' : String(h[cot[k]] == null ? '' : h[cot[k]]).trim());
    const coChu = (x) => !!String(x == null ? '' : x).trim();
    const dong = []; const canhBao = [];
    const daGap = new Map();
    for (let r = dau + 1; r < trang.hang.length; r++) {
      const h = trang.hang[r] || [];
      const hang = r + 1;
      if (!h.some((x, i) => coChu(x) && !(gocNap && i === cot.goc && GOC_THEO_CHU.get(boDau(x)) === gocNap)
        && !(conNap && i === cot.con && boDau(x) === boDau(tenConCua(conNap))))) continue;
      const chan = (loi) => canhBao.push({ hang, chan: true, loi: `Hàng ${hang}: ${loi}` });
      const ten = o(h, 'ten').replace(/\s+/g, ' ');
      if (!ten) { canhBao.push({ hang, chan: false, loi: `Hàng ${hang} có chữ nhưng chưa có tên bài — app bỏ qua hàng này.` }); continue; }
      if (ten.length > TOI_DA_TEN_BAI) { chan(`tên bài dài quá ${TOI_DA_TEN_BAI} ký tự.`); continue; }
      const chuGoc = o(h, 'goc');
      const goc = !chuGoc && gocNap ? gocNap : GOC_THEO_CHU.get(boDau(chuGoc));
      if (goc && gocNap && goc !== gocNap) {
        chan(`ghi lĩnh vực "${chuGoc}" nhưng cô đang nạp vào khối ${tenGocCua(gocNap)} — nạp hàng này ở khối ${tenGocCua(goc)}${GOC_CHI_MAU_GIAO.includes(goc) ? ' (khối Cambridge do hiệu trưởng nạp)' : ''}, hoặc sửa cột Lĩnh vực.`);
        continue;
      }
      if (!goc) {
        chan(`${chuGoc ? `lĩnh vực "${chuGoc}" app chưa biết` : 'chưa ghi lĩnh vực'} — ghi một trong: ${GOC_LINH_VUC.filter(x => gocNap || !GOC_CHI_MAU_GIAO.includes(x[0])).map(x => x[1]).join(', ')}.`);
        continue;
      }
      // Nút nạp chung không nhận bài Cambridge (chủ dự án 14/12, Đ288): bài
      // Cambridge chỉ vào kho ở phần Cambridge, do hiệu trưởng nạp.
      if (!gocNap && GOC_CHI_MAU_GIAO.includes(goc)) {
        chan('bài Cambridge không nạp ở đây — Cambridge do hiệu trưởng nạp ở phần Cambridge của kho bài. Xoá hàng này khỏi tệp rồi nạp lại nhé.');
        continue;
      }
      const conCuaGoc = LINH_VUC_CON.filter(([, , g]) => g === goc);
      const chuCon = o(h, 'con') || (goc === GOC_THEO_CHU.get(boDau(chuGoc)) && CON_THEO_CHU_GOC.has(boDau(chuGoc))
        ? tenConCua(CON_THEO_CHU_GOC.get(boDau(chuGoc))) : '') || (conNap ? tenConCua(conNap) : '');
      let con = '';
      if (conCuaGoc.length) {
        const k = conCuaGoc.find(([m, t]) => boDau(chuCon) && (boDau(m) === boDau(chuCon) || boDau(t) === boDau(chuCon)));
        if (k && conNap && k[0] !== conNap) {
          chan(`ghi môn "${chuCon}" nhưng cô đang nạp vào khối ${tenConCua(conNap)} — nạp hàng này ở khối ${k[1]}, hoặc sửa cột Môn.`);
          continue;
        }
        if (!k) {
          const ds = conCuaGoc.map(x => x[1]);
          chan(`${chuCon ? `môn "${chuCon}" không thuộc ${tenGocCua(goc)}` : `${tenGocCua(goc)} cần ghi môn`} — ghi một trong: ${ds.join(', ')}.`);
          continue;
        }
        con = k[0];
      } else if (chuCon) {
        canhBao.push({ hang, chan: false, loi: `Hàng ${hang}: ${tenGocCua(goc)} không chia môn — app bỏ qua chữ "${chuCon}" ở cột Môn.` });
      }
      const lua = [];
      let luaLoi = '';
      const oLua = cot.lua === undefined ? '' : h[cot.lua];
      if (typeof oLua === 'number') {
        const l = luaTuSoNgay(oLua);
        if (!l) {
          chan(Number.isInteger(oLua) && oLua < 100
            ? `lứa tuổi "${oLua}" app chưa hiểu — ghi Nhà trẻ, 3–4, 4–5 hoặc 5–6.`
            : 'ô Lứa tuổi đã bị Excel đổi thành ngày tháng — gõ lại dạng "4–5 tuổi" (có chữ "tuổi"), hoặc đặt ô là kiểu Văn bản (Text) rồi gõ 4-5.');
          continue;
        }
        lua.push(...l);
      }
      for (const p of (typeof oLua === 'number' ? '' : o(h, 'lua')).split(/[,;\n]+/).map(x => x.trim()).filter(Boolean)) {
        const l = luaTheoChu(p);
        if (!l) { luaLoi = p; break; }
        for (const x of l) if (!lua.includes(x)) lua.push(x);
      }
      if (luaLoi) { chan(`lứa tuổi "${luaLoi}" app chưa hiểu — ghi Nhà trẻ, 3–4, 4–5 hoặc 5–6 (nhiều lứa cách nhau dấu phẩy).`); continue; }
      if (GOC_CHI_MAU_GIAO.includes(goc) && lua.includes('0-3')) { chan('Cambridge chỉ dành cho lứa 3–6 tuổi, không ghi Nhà trẻ.'); continue; }
      if (LUA_BAT_BUOC[con] && lua.some(l => !LUA_BAT_BUOC[con].includes(l))) {
        chan(`${tenConCua(con)} chỉ dành cho nhóm nhà trẻ — ghi Nhà trẻ hoặc để trống ô Lứa tuổi.`); continue;
      }
      const moTa = o(h, 'moTa');
      if (moTa.length > TOI_DA_MO_TA) { chan(`mô tả dài quá ${TOI_DA_MO_TA} ký tự.`); continue; }
      const khoa = `${goc}|${con}|${boDau(ten)}`;
      if (daGap.has(khoa)) {
        canhBao.push({ hang, chan: false, loi: `Hàng ${hang}: bài "${ten}" trùng với hàng ${daGap.get(khoa)} trong tệp — app bỏ qua hàng này.` });
        continue;
      }
      daGap.set(khoa, hang);
      if (dong.length >= TOI_DA_DONG_NAP) return { loi: `Một lần nạp tối đa ${TOI_DA_DONG_NAP} bài — chia tệp ra nạp làm nhiều lần nhé.` };
      dong.push({ hang, khoa, gocLinhVuc: goc, tenGoc: tenGocCua(goc), linhVucCon: con, tenCon: con ? tenConCua(con) : '',
        lua, tenLua: lua.length ? lua.map(tenLuaCua).join(', ') : 'Theo mặc định của môn', ten, moTa });
    }
    return { dong, canhBao };
  }

  // Đối chiếu với kho đang dùng: hàng nào thêm, hàng nào đã có; bài nào sẽ ẩn
  // nếu chọn "ẩn bài cũ". Mục con đã bỏ coi như chưa xếp mục (cùng luật kho).
  //
  // "Ẩn bài cũ" chỉ đụng bài cùng (lĩnh vực, môn) VÀ có lứa giao với lứa tệp
  // nạp cho môn đó (review Đ273): nạp Maths 4–5 không ẩn bài 3–4, tệp cho mẫu
  // giáo không ẩn bài nhà trẻ. Lứa của bài / hàng không gắn lứa theo
  // `luaApDung` — đúng lứa màn lập kế hoạch đang dùng.
  //
  // Mục tiêu lộ trình Cambridge (Đ275) không bao giờ nằm trong tập "ẩn bài
  // cũ": nạp tệp bài Maths kèm "ẩn cũ" không được xoá sạch lộ trình Maths.
  function doiChieuKho(dong) {
    const kho = danhMucBai();
    const khoaCua = b => `${b.gocLinhVuc}|${b.linhVucCon}|${boDau(b.ten)}`;
    const daCo = new Set(kho.map(khoaCua));
    for (const d of dong) d.viec = daCo.has(d.khoa) ? 'trung' : 'them';
    const luaMon = new Map();
    for (const d of dong) {
      const k = `${d.gocLinhVuc}|${d.linhVucCon}`;
      if (!luaMon.has(k)) luaMon.set(k, new Set());
      for (const l of luaApDung(d.lua, d.linhVucCon)) luaMon.get(k).add(l);
    }
    const giu = new Set(dong.map(d => d.khoa));
    return kho.filter((b) => {
      const l = luaMon.get(`${b.gocLinhVuc}|${b.linhVucCon}`);
      return l && !b.laMucTieu && b.luaApDung.some(x => l.has(x)) && !giu.has(khoaCua(b));
    })
      .map(b => ({ id: b.id, ten: b.ten, tenGoc: tenGocCua(b.gocLinhVuc), tenCon: b.linhVucCon ? tenConCua(b.linhVucCon) : '' }));
  }

  // Khối lĩnh vực của kho mà tệp nạp vào (09/12, mục 5); '' = cả kho như cũ;
  // null = mã lạ.
  const gocNapCua = (v) => {
    const g = chuoi(v, 40);
    return !g ? '' : (MA_GOC.includes(g) ? g : null);
  };
  // Môn của khối (14/12): Ngôn ngữ › Tiếng Việt / Tiếng Anh có nút riêng.
  // '' = cả góc; null = mã lạ hoặc không thuộc góc.
  const conNapCua = (v, goc) => {
    const c = chuoi(v, 40);
    if (!c) return '';
    return goc && !GOC_CHI_MAU_GIAO.includes(goc) && linhVucConHop(c, goc) ? c : null;
  };
  // Số hàng điền sẵn ô Lĩnh vực ở tệp mẫu của một khối.
  const SO_HANG_MAU_GOC = 40;
  app.get('/api/kehoachbe/bai-hoc/mau-excel', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const gocNap = gocNapCua(req.query.goc);
    if (gocNap === null) return res.status(400).json({ error: 'Lĩnh vực chưa hợp lệ' });
    const conNap = conNapCua(req.query.con, gocNap);
    if (conNap === null) return res.status(400).json({ error: 'Môn chưa hợp lệ' });
    const mon = GOC_LINH_VUC.filter(([ma]) => gocNap || !GOC_CHI_MAU_GIAO.includes(ma)).map(([ma, ten]) => {
      const con = LINH_VUC_CON.filter(([, , g]) => g === ma).map(x => x[1]);
      return [`   • ${ten}${con.length ? ` — môn: ${con.join(', ')}` : ' — để trống cột Môn'}${GOC_CHI_MAU_GIAO.includes(ma) ? ' (chỉ lứa 3–6 tuổi)' : ''}`
        + `${LINH_VUC_CON.some(([m, , g]) => g === ma && LUA_BAT_BUOC[m]) ? ' (môn Tiếng Anh chỉ cho nhóm nhà trẻ)' : ''}`];
    });
    const huongDan = [
      ['TỆP DANH SÁCH BÀI HỌC — Kho bài của Kế hoạch của bé'],
      ['1. Mỗi hàng ở trang "Bài học" là một bài. Hàng trống thì app bỏ qua.'],
      ['2. Cột "Lĩnh vực" ghi đúng một trong các lĩnh vực dưới đây; cột "Môn / lĩnh vực con" ghi môn của lĩnh vực đó (nếu có):'],
      ...mon,
      ['3. Cột "Lứa tuổi": Nhà trẻ, 3–4 tuổi, 4–5 tuổi hoặc 5–6 tuổi; nhiều lứa thì cách nhau dấu phẩy (ví dụ: 4–5, 5–6). Để trống = dùng cho mẫu giáo 3–6 tuổi.'],
      ['   Nên gõ kèm chữ "tuổi" (4–5 tuổi): gõ trơn 4-5 thì Excel / Google Sheets hay tự đổi thành ngày tháng. App vẫn cố đọc lại ô đã bị đổi, nhưng ô nào không đọc được sẽ báo để sửa.'],
      [`4. "Tên bài" bắt buộc, tối đa ${TOI_DA_TEN_BAI} ký tự. "Mô tả / mục tiêu" không bắt buộc, tối đa ${TOI_DA_MO_TA} ký tự.`],
      ['5. Bài cùng lĩnh vực, cùng môn, cùng tên với một bài đang có trong kho thì app GIỮ bài đang có, không thêm lần nữa.'],
      ['6. Muốn thay hẳn danh sách của một môn: khi nạp, tích "Ẩn các bài cũ của những môn có trong tệp". Bài cũ được ẩn (không xoá) — kế hoạch đã lập vẫn hiện đúng tên bài.'],
      [`7. Mỗi lần nạp tối đa ${TOI_DA_DONG_NAP} bài. Điền xong: lưu tệp (giữ dạng .xlsx), vào app → Kế hoạch của bé → Kho bài học → "Tải danh sách bài lên". App cho xem trước rồi mới lưu.`],
      [''],
      ...(gocNap ? [] : [
        ['Ví dụ một hàng: Toán | | 4–5, 5–6 | Đếm đến 20 | Đếm và nhận biết số đến 20'],
        ['Bài Cambridge KHÔNG nạp ở tệp này — Cambridge do hiệu trưởng nạp ở phần Cambridge của kho bài. Hàng ghi Cambridge sẽ bị chặn.'],
      ]),
    ];
    const tenKhoi = conNap ? tenConCua(conNap) : tenGocCua(gocNap);
    if (gocNap) {
      huongDan.unshift([`TỆP NÀY DÀNH CHO KHỐI ${tenKhoi.toUpperCase()}: cột "Lĩnh vực"${conNap ? ' và "Môn"' : ''} đã điền sẵn. Nạp bằng nút "Nạp Excel" của khối ${tenKhoi} trong Kho bài học — hàng để trống cũng vào khối này, hàng ghi ${conNap ? 'môn' : 'lĩnh vực'} khác sẽ bị chặn.`
        + `${LUA_BAT_BUOC[conNap] ? ' Môn này chỉ dành cho nhóm nhà trẻ: ô Lứa tuổi ghi Nhà trẻ hoặc để trống.' : ''}`], ['']);
    }
    const hang = [COT_TEP_BAI];
    if (gocNap) for (let i = 0; i < SO_HANG_MAU_GOC; i++) hang.push(conNap ? [tenGocCua(gocNap), tenConCua(conNap)] : [tenGocCua(gocNap)]);
    const buf = xlsx.ghi([
      { ten: 'Bài học', dongTieuDe: true, cot: [24, 30, 22, 44, 50], hang },
      { ten: 'Hướng dẫn', cot: [120], hang: huongDan },
    ]);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Danh-sach-bai-hoc${gocNap ? `-${conNap || gocNap}` : ''}.xlsx"`);
    res.send(buf);
  });

  app.post('/api/kehoachbe/bai-hoc/nap-excel', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const b = req.body || {};
    const k = /^data:[^;,]*;base64,(.+)$/s.exec(String(b.tep || ''));
    if (!k) return res.status(400).json({ error: 'Chưa nhận được tệp Excel' });
    const buf = Buffer.from(k[1], 'base64');
    if (buf.length > TOI_DA_TEP_BAI) return res.status(400).json({ error: 'Tệp quá lớn — danh sách bài học chỉ vài chục KB' });
    const gocNap = gocNapCua(b.goc);
    if (gocNap === null) return res.status(400).json({ error: 'Lĩnh vực chưa hợp lệ' });
    const conNap = conNapCua(b.con, gocNap);
    if (conNap === null) return res.status(400).json({ error: 'Môn chưa hợp lệ' });
    if (GOC_CHI_MAU_GIAO.includes(gocNap) && !laBanGiamHieu(req.user)) {
      return res.status(403).json({ error: 'Bài Cambridge chỉ hiệu trưởng mới nạp được' });
    }
    let kq;
    try { kq = docTepBai(buf, gocNap, conNap); } catch (err) {
      return res.status(400).json({ error: `Không đọc được tệp: ${err.message}. Mở bằng Excel rồi lưu lại dạng .xlsx thử nhé.` });
    }
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    const seAn = doiChieuKho(kq.dong);
    const them = kq.dong.filter(d => d.viec === 'them');
    const soTrung = kq.dong.length - them.length;
    const hangLoi = kq.canhBao.filter(c => c.chan).map(c => c.hang);
    if (!b.luu) {
      return res.json({ dong: kq.dong.map(({ khoa: _k, ...d }) => d), canhBao: kq.canhBao,
        soThem: them.length, soTrung, soLoi: hangLoi.length, seAn });
    }
    if (hangLoi.length) {
      return res.status(400).json({ error: `Tệp còn ${hangLoi.length} hàng cần sửa (hàng ${hangLoi.join(', ')}) — sửa trong tệp rồi nạp lại nhé.` });
    }
    const anCu = b.anCu === true;
    if (!them.length && !(anCu && seAn.length)) return res.status(400).json({ error: 'Tệp không có bài mới nào để thêm' });
    const luc = new Date().toISOString();
    db.tx(() => {
      for (const d of them) {
        const id = db.nextId('khbh');
        const thuTu = db.count('SELECT COALESCE(MAX(thuTu) + 1, 0) AS n FROM kehoachbe_baihoc WHERE gocLinhVuc = ?', [d.gocLinhVuc]);
        db.insert('kehoachbe_baihoc', { id, gocLinhVuc: d.gocLinhVuc, ten: d.ten, moTa: d.moTa, thuTu, active: 1, nguoiTao: req.user.id, taoLuc: luc });
        if (d.linhVucCon) db.run('INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, ?, ?)', [id, d.linhVucCon, luc]);
        for (const l of d.lua) db.run('INSERT OR IGNORE INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, ?)', [id, l]);
      }
      if (anCu) for (const x of seAn) db.run('UPDATE kehoachbe_baihoc SET active = 0 WHERE id = ?', [x.id]);
    });
    const soAn = anCu ? seAn.length : 0;
    db.audit(req.user.id, 'kehoachbe-nap-bai', null, { soThem: them.length, soTrung, soAn: soAn || undefined, goc: gocNap || undefined, con: conNap || undefined });
    res.json({ ok: true, soThem: them.length, soTrung, soAn });
  });

  // ẨN chứ không xoá (active = 0): bài đã tích trong kế hoạch cũ vẫn phải
  // hiện đúng tên. Không có đường DELETE, cố ý.
  app.put('/api/kehoachbe/bai-hoc/:id', requireRole('teacher', 'admin'), (req, res) => {
    const cu = db.first('kehoachbe_baihoc', 'SELECT * FROM kehoachbe_baihoc WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!cu) return res.status(404).json({ error: 'Không tìm thấy bài học này' });
    return luuBai(req, res, cu);
  });

  // =========================================================================
  // LỘ TRÌNH CAMBRIDGE THEO TUẦN (Đ275)
  // =========================================================================
  //
  // Chủ dự án: các tệp Cambridge là "kế hoạch học tập theo từng tuần từng
  // block để upload lên", và "bỏ hết cái hiện tại đi". Mỗi learning statement
  // là một bài thường của kho (góc cambridge, đúng lứa, đúng môn); ba bảng
  // `kehoachbe_lotrinh_*` giữ tuần, mã và liên kết tuần–mục tiêu.
  //
  // NẠP LẠI KHÔNG NHÂN ĐÔI: mục tiêu khớp theo (lứa, mã), tuần theo (lứa, môn,
  // tuần chung), liên kết theo (tuần, mục tiêu). Đã có thì giữ nguyên — tuần
  // trường đã đổi tên / ẩn / dời chỗ, mục đã bỏ khỏi tuần đều không sống lại.
  //
  // "BỎ HẾT CÁI HIỆN TẠI" = ẨN (active = 0) mọi bài Cambridge không phải mục
  // tiêu lộ trình, đúng MỘT lần (dấu `cam-lo-trinh-an-cu`): bài văn phòng tự
  // thêm sau đó không bị các lần nạp tiếp theo ẩn đi. Kế hoạch cũ vẫn hiện đúng
  // tên bài nhờ `baiCuaKe` đọc cả bài đã ẩn.
  const DOT_AN_CAM_CU = 'cam-lo-trinh-an-cu';
  const TOI_DA_TEP_LO_TRINH = 12;
  const MON_LO_TRINH = LINH_VUC_CON.filter(([, , g]) => g === 'cambridge');
  const LAN_LO_TRINH = LUA_MAU_GIAO.flatMap(lua => MON_LO_TRINH.map(([m]) => ({ lua, linhVucCon: m })));
  const tenLuaDu = (ma) => (LUA_KHO.find(([m]) => m === ma) || [ma, ma])[1];

  function daAnCamCu() {
    return !!db.count('SELECT COUNT(*) AS n FROM kehoachbe_dot_nap WHERE dot = ?', [DOT_AN_CAM_CU]);
  }
  function camCuSeAn() {
    if (daAnCamCu()) return [];
    return danhMucBai().filter(b => b.gocLinhVuc === 'cambridge' && !b.laMucTieu)
      .map(b => ({ id: b.id, ten: b.ten, tenCon: b.linhVucCon ? tenConCua(b.linhVucCon) : '' }));
  }

  // Một tệp đã đọc → đếm phần mới; `ghi` thì ghi luôn (bên gọi bọc giao dịch).
  // Xem trước và Lưu đi chung đường này, nên số xem trước đúng là số sẽ lưu.
  function napMotTep(kq, { ghi = false, userId = null, luc = null } = {}) {
    const { lua, linhVucCon } = kq;
    const canhBao = [];
    const idCuaMa = new Map();   // mã → baiHocId; null = mục tiêu mới (xem trước)
    let soMucTieuMoi = 0; let soTuanMoi = 0; let soLienKetMoi = 0;
    let thuTuBai = ghi ? db.count("SELECT COALESCE(MAX(thuTu) + 1, 0) AS n FROM kehoachbe_baihoc WHERE gocLinhVuc = 'cambridge'") : 0;
    for (const m of kq.mucTieu) {
      const cu = db.first('kehoachbe_lotrinh_muctieu',
        `SELECT m.baiHocId, m.linhVucCon, b.ten AS ten FROM kehoachbe_lotrinh_muctieu m
           LEFT JOIN kehoachbe_baihoc b ON b.id = m.baiHocId WHERE m.lua = ? AND m.ma = ?`, [lua, m.ma]);
      if (cu && cu.linhVucCon !== linhVucCon) {
        canhBao.push({ hang: null, chan: true, loi: `Mã ${m.ma} đã có ở môn ${tenConCua(cu.linhVucCon)} của lứa ${tenLuaDu(lua)} — kiểm tra lại tệp.` });
        continue;
      }
      if (cu) {
        if (cu.ten !== m.ten) canhBao.push({ hang: null, chan: false, loi: `Mã ${m.ma}: câu trong tệp khác câu đang có trong kho — app giữ câu đang có.` });
        idCuaMa.set(m.ma, cu.baiHocId);
        continue;
      }
      soMucTieuMoi++;
      if (!ghi) { idCuaMa.set(m.ma, null); continue; }
      const id = db.nextId('khbh');
      db.insert('kehoachbe_baihoc', { id, gocLinhVuc: 'cambridge', ten: m.ten, moTa: '', thuTu: thuTuBai++, active: 1, nguoiTao: userId, taoLuc: luc });
      db.run('INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, ?, ?)', [id, linhVucCon, luc]);
      db.run('INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, ?)', [id, lua]);
      db.run(`INSERT INTO kehoachbe_lotrinh_muctieu (baiHocId, lua, linhVucCon, ma, nhom, mang, nguon, taoLuc)
              VALUES (?, ?, ?, ?, ?, ?, 'tep', ?)`, [id, lua, linhVucCon, m.ma, m.nhom, m.mang, luc]);
      idCuaMa.set(m.ma, id);
    }

    const lan = db.all('kehoachbe_lotrinh_tuan',
      'SELECT id, soBlock, tuanChung FROM kehoachbe_lotrinh_tuan WHERE lua = ? AND linhVucCon = ? ORDER BY thuTu, rowid', [lua, linhVucCon]);
    const soTuanCu = lan.length;
    const tuanCu = new Map(lan.filter(t => t.tuanChung != null).map(t => [t.tuanChung, t.id]));
    // Hai tuần củng cố mỗi block (Đ276) cũng tính vào trần số tuần của làn.
    const cacBlock = new Set([...lan.filter(t => t.tuanChung != null), ...kq.tuan].map(t => t.soBlock).filter(b => b != null));
    const daGiu = db.all('kehoachbe_lotrinh_cung_co',
      'SELECT soBlock FROM kehoachbe_lotrinh_cung_co WHERE lua = ? AND linhVucCon = ?', [lua, linhVucCon])
      .filter(r => cacBlock.has(r.soBlock)).length;
    const soCungCoMoi = cacBlock.size * 2 - daGiu;
    // Trần 120 mục tiêu cho MỘT block (Đ276), tính trên cả ba môn của lứa:
    // tệp làm block nào vượt trần thì chặn ngay từ xem trước. Lúc lưu cả lô,
    // tệp sau thấy phần tệp trước vừa ghi nên tổng của cả lô cũng bị chặn.
    const bo = boLoTrinh();
    const tuanDangDung = new Set(bo.tuan.map(t => t.id));
    const mucDangDung = new Set(bo.mucTieu.map(m => m.baiHocId));
    const themVaoBlock = new Map();
    for (const t of kq.tuan) {
      const id = tuanCu.get(t.tuanChung) || null;
      if (id && !tuanDangDung.has(id)) continue;
      const blk = id ? bo.block.get(id) : t.soBlock;
      for (const mu of t.muc) {
        if (!idCuaMa.has(mu.ma)) continue;
        const baiHocId = idCuaMa.get(mu.ma);
        if (baiHocId && !mucDangDung.has(baiHocId)) continue;
        if (id && baiHocId && db.first('kehoachbe_lotrinh_tuan_muc',
          'SELECT tuanId FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ? AND baiHocId = ?', [id, baiHocId])) continue;
        if (!themVaoBlock.has(blk)) themVaoBlock.set(blk, new Set());
        themVaoBlock.get(blk).add(baiHocId || `moi|${mu.ma}`);
      }
    }
    for (const [blk, them] of themVaoBlock) {
      const truoc = new Set();
      for (const t of bo.tuan) {
        if (t.lua !== lua || bo.block.get(t.id) !== blk) continue;
        for (const l of bo.lienKet.get(t.id) || []) truoc.add(l.baiHocId);
      }
      const sau = new Set([...truoc, ...them]);
      if (sau.size > TOI_DA_MUC_BLOCK && sau.size > truoc.size) {
        canhBao.push({ hang: null, chan: true,
          loi: `Block ${blk} của lứa ${tenLuaDu(lua)} sẽ có ${sau.size} mục tiêu, quá ${TOI_DA_MUC_BLOCK} — bỏ bớt trong tệp hoặc ở tuần khác trước.` });
      }
    }
    for (const t of kq.tuan) {
      let tuanId = tuanCu.get(t.tuanChung) || null;
      if (!tuanId) {
        soTuanMoi++;
        if (ghi) {
          tuanId = db.nextId('khlt');
          db.insert('kehoachbe_lotrinh_tuan', { id: tuanId, lua, linhVucCon, thuTu: 0, ten: '', soBlock: t.soBlock, soTuan: t.soTuan,
            tuanChung: t.tuanChung, active: 1, nguoiTao: userId, taoLuc: luc, capNhatLuc: luc });
          // Ngay sau tuần từ tệp có tuần chung lớn nhất nhỏ hơn nó; không có thì đầu làn.
          let sau = -1;
          lan.forEach((x, i) => {
            if (x.tuanChung != null && x.tuanChung < t.tuanChung && (sau < 0 || x.tuanChung > lan[sau].tuanChung)) sau = i;
          });
          // Tuần củng cố / tuần chèn của block TRƯỚC đứng sau tuần đó thì tuần
          // mới của block sau đứng sau chúng, không chen vào giữa block cũ.
          // Block HIỆU LỰC: tuần chèn đời Đ275 (soBlock NULL) cũng thuộc block
          // trước — chen vào trước nó là lặng lẽ đổi block của nó.
          const blockLan = blockHieuLuc(lan);
          while (sau >= 0 && sau + 1 < lan.length && lan[sau + 1].tuanChung == null
            && blockLan.get(lan[sau + 1].id) < t.soBlock) sau++;
          lan.splice(sau + 1, 0, { id: tuanId, soBlock: t.soBlock, tuanChung: t.tuanChung });
        }
      }
      t.muc.forEach((mu, i) => {
        if (!idCuaMa.has(mu.ma)) return;   // mã bị chặn ở trên
        const baiHocId = idCuaMa.get(mu.ma);
        if (tuanId && baiHocId && db.first('kehoachbe_lotrinh_tuan_muc',
          'SELECT tuanId FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ? AND baiHocId = ?', [tuanId, baiHocId])) return;
        soLienKetMoi++;
        if (ghi) {
          db.run(`INSERT OR IGNORE INTO kehoachbe_lotrinh_tuan_muc (tuanId, baiHocId, loai, thuTu, active, nguon, capNhatLuc)
                  VALUES (?, ?, ?, ?, 1, 'tep', ?)`, [tuanId, baiHocId, mu.loai, i, luc]);
        }
      });
    }
    if (soTuanCu + soTuanMoi + soCungCoMoi > TOI_DA_TUAN_LAN) {
      canhBao.push({ hang: null, chan: true, loi: `Lộ trình ${tenConCua(linhVucCon)} ${tenLuaDu(lua)} sẽ quá ${TOI_DA_TUAN_LAN} tuần.` });
    }
    if (ghi && soTuanMoi) danhSoLaiLan(lua, linhVucCon, lan.map(x => x.id));
    if (ghi) napCungCo(db, lua, linhVucCon, luc);
    return { soTuanMoi, soMucTieuMoi, soLienKetMoi, canhBao };
  }

  // Một tuần / một làn đúng hình dạng của GET /lo-trinh — các đường sửa trả
  // lại đúng hình dạng này để màn vẽ lại không phải tải cả lộ trình.
  function tuanLoTrinh(bo, t) {
    return {
      id: t.id, nhan: nhanTuan(t), ten: t.ten, soBlock: t.soBlock, soTuan: t.soTuan, tuanChung: t.tuanChung,
      goc: t.tuanChung != null, active: t.active !== 0,
      soBlockHieuLuc: bo.block.get(t.id), laCungCo: bo.cungCo.has(t.id),
      muc: (bo.lienKet.get(t.id) || []).map(l => ({ baiHocId: l.baiHocId, loai: l.loai, nguon: l.nguon, active: l.active !== 0 })),
    };
  }
  // "Chưa xếp tuần" không lưu: mục tiêu của làn không có liên kết đang dùng
  // nào tới một tuần đang dùng.
  function lanLoTrinh(bo, lua, linhVucCon) {
    const tuan = bo.tuan.filter(t => t.lua === lua && t.linhVucCon === linhVucCon);
    const daXep = new Set();
    for (const t of tuan) {
      if (t.active === 0) continue;
      for (const l of bo.lienKet.get(t.id) || []) if (l.active !== 0) daXep.add(l.baiHocId);
    }
    return {
      lua, linhVucCon,
      tuan: tuan.map(t => tuanLoTrinh(bo, t)),
      chuaXep: bo.mucTieu.filter(m => m.lua === lua && m.linhVucCon === linhVucCon && !daXep.has(m.baiHocId)).map(m => m.baiHocId),
    };
  }

  const danhSoLaiLan = (lua, linhVucCon, ids) => danhSoLaiTuan(db, lua, linhVucCon, ids);

  // Tuần củng cố cho các làn ĐÃ nạp trước Đ276, đúng MỘT lần (dấu
  // `cam-cung-co-0412`). Lần nạp sau đó tự có tuần củng cố trong `napMotTep`.
  // Hỏng thì lộ trình đọc như cũ, lần gọi sau thử lại.
  const DOT_CUNG_CO = 'cam-cung-co-0412';
  let daCungCo = false;
  function damBaoCungCo() {
    if (daCungCo) return;
    try {
      db.tx(() => {
        if (db.count('SELECT COUNT(*) AS n FROM kehoachbe_dot_nap WHERE dot = ?', [DOT_CUNG_CO])) return;
        const luc = new Date().toISOString();
        for (const { lua, linhVucCon } of LAN_LO_TRINH) napCungCo(db, lua, linhVucCon, luc);
        db.run('INSERT INTO kehoachbe_dot_nap (dot, luc) VALUES (?, ?)', [DOT_CUNG_CO, luc]);
      });
      daCungCo = true;
    } catch (_) { /* đọc lộ trình như đang có */ }
  }

  // Trần 120 mục tiêu cho MỘT block (chủ dự án 04/12): số mục tiêu KHÁC NHAU
  // của cả ba môn trong các tuần đang dùng thuộc block đó. `them`: tuần sẽ
  // vào block (hiện lại / bước qua ranh).
  const TOI_DA_MUC_BLOCK = TOI_DA_BAI_THEO_CT['nuoc-ngoai'];
  function mucCuaBlock(lua, soBlock, them = null) {
    const b = boLoTrinh();
    const ids = new Set();
    const lay = (tuanId) => { for (const l of b.lienKet.get(tuanId) || []) ids.add(l.baiHocId); };
    for (const t of b.tuan) if (t.lua === lua && b.block.get(t.id) === soBlock) lay(t.id);
    if (them) lay(them);
    return ids;
  }
  // Trả true (đã trả 400) khi thay đổi làm block vượt trần.
  function chanNeuQuaTranBlock(res, lua, soBlock, sau, truoc) {
    if (sau.size <= TOI_DA_MUC_BLOCK || sau.size <= truoc.size) return false;
    res.status(400).json({ error: `Block ${soBlock} của lứa ${tenLuaDu(lua)} đã đủ ${TOI_DA_MUC_BLOCK} mục tiêu — bỏ bớt ở tuần khác trước` });
    return true;
  }

  // Đọc: cô xem để lập kế hoạch, quản trị xem để sửa (`tatCa=1` kèm phần đã ẩn).
  app.get('/api/kehoachbe/lo-trinh', requireRole('teacher', 'admin'), (req, res) => {
    const tatCa = req.user.role === 'admin' && String(req.query.tatCa || '') === '1';
    damBaoCungCo();
    const bo = boLoTrinh(tatCa);
    const mucTieu = {};
    for (const m of bo.mucTieu) {
      mucTieu[m.baiHocId] = { ma: m.ma, ten: m.ten, nhom: m.nhom, mang: m.mang, active: m.active !== 0, nguon: m.nguon };
    }
    res.json({
      loai: LOAI_MUC_TIEU.map(([ma, ten]) => ({ ma, ten })),
      lua: LUA_MAU_GIAO.map(ma => ({ ma, ten: tenLuaDu(ma) })),
      mon: MON_LO_TRINH.map(([ma, ten]) => ({ ma, ten })),
      daAnCu: daAnCamCu(),
      // Chỉ hiệu trưởng nạp lộ trình Cambridge (chủ dự án 14/12, Đ288).
      duocNap: laBanGiamHieu(req.user),
      lan: LAN_LO_TRINH.map(({ lua, linhVucCon }) => lanLoTrinh(bo, lua, linhVucCon)),
      mucTieu,
    });
  });

  // Nạp một hay nhiều tệp: không `luu` = xem trước, không ghi gì; `luu` = cả
  // lô trong MỘT giao dịch, tệp nào lỗi thì cả lô không lưu.
  app.post('/api/kehoachbe/lo-trinh/nap-excel', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    // Phần Cambridge chỉ hiệu trưởng nạp (chủ dự án 14/12, Đ288). Văn phòng,
    // quản lý cơ sở vẫn sửa tuần / mục tiêu như trước.
    if (!laBanGiamHieu(req.user)) return res.status(403).json({ error: 'Lộ trình Cambridge chỉ hiệu trưởng mới nạp được' });
    const b = req.body || {};
    if (!Array.isArray(b.tep) || !b.tep.length) return res.status(400).json({ error: 'Chưa nhận được tệp Excel nào' });
    if (b.tep.length > TOI_DA_TEP_LO_TRINH) {
      return res.status(400).json({ error: `Một lần nạp tối đa ${TOI_DA_TEP_LO_TRINH} tệp — chia ra nạp làm nhiều lần nhé.` });
    }
    napDanhMucNeuTrong();
    const daLan = new Map();
    const maCuaLo = new Map();   // `lứa|mã` → { linhVucCon, ten } của tệp gặp đầu tiên trong lô
    const tep = b.tep.map((t, i) => {
      const ten = chuoi((t || {}).ten, 200) || `Tệp ${i + 1}`;
      const k = /^data:[^;,]*;base64,(.+)$/s.exec(String((t || {}).du || ''));
      if (!k) return { ten, loi: `Chưa nhận được nội dung tệp "${ten}".` };
      const buf = Buffer.from(k[1], 'base64');
      if (buf.length > TOI_DA_TEP_BAI) return { ten, loi: `Tệp "${ten}" quá lớn — tệp lộ trình một môn chỉ vài chục KB.` };
      let kq;
      try { kq = docTepLoTrinh(buf, ten); } catch (err) {
        return { ten, loi: `Không đọc được tệp "${ten}": ${err.message}. Mở bằng Excel rồi lưu lại dạng .xlsx thử nhé.` };
      }
      if (kq.loi) return { ten, loi: kq.loi };
      const khoa = `${kq.lua}|${kq.linhVucCon}`;
      if (daLan.has(khoa)) {
        return { ten, loi: `Tệp "${ten}" cùng lứa ${tenLuaDu(kq.lua)} và môn ${tenConCua(kq.linhVucCon)} với tệp "${daLan.get(khoa)}" — mỗi môn của mỗi lứa chỉ chọn một tệp.` };
      }
      daLan.set(khoa, ten);
      // Mã đã thuộc môn khác trong CHÍNH lô này: xem riêng từng tệp thì cả hai
      // đều "mới", lúc lưu tệp sau mới đụng — chặn ngay ở xem trước.
      const trungLo = [];
      for (const m of kq.mucTieu) {
        const truoc = maCuaLo.get(`${kq.lua}|${m.ma}`);
        if (!truoc) { maCuaLo.set(`${kq.lua}|${m.ma}`, { linhVucCon: kq.linhVucCon, ten }); continue; }
        trungLo.push({ hang: null, chan: true, loi: `Mã ${m.ma} có ở cả tệp "${truoc.ten}" (môn ${tenConCua(truoc.linhVucCon)}) và tệp "${ten}" (môn ${tenConCua(kq.linhVucCon)}) của lứa ${tenLuaDu(kq.lua)} — mỗi mã chỉ thuộc một môn, sửa lại một trong hai tệp.` });
      }
      const dem = napMotTep(kq);
      dem.canhBao.push(...trungLo);
      return { ten, kq, dem };
    });
    const ket = tep.map(({ ten, kq, dem, loi }) => (loi ? { ten, loi } : {
      ten, lua: kq.lua, tenLua: tenLuaDu(kq.lua), linhVucCon: kq.linhVucCon, tenMon: tenConCua(kq.linhVucCon),
      soTuan: kq.tuan.length, soMucTieu: kq.mucTieu.length, soChuaXep: kq.mucTieu.filter(m => !m.coTuan).length,
      soLienKet: kq.tuan.reduce((s, t) => s + t.muc.length, 0),
      soTuanMoi: dem.soTuanMoi, soMucTieuMoi: dem.soMucTieuMoi, soLienKetMoi: dem.soLienKetMoi,
      canhBao: [...kq.canhBao, ...dem.canhBao],
    }));
    const tepLoi = ket.filter(t => t.loi);
    if (tepLoi.length === ket.length) {
      return res.status(400).json({ error: `${tepLoi.map(t => t.loi).join(' ')} Chưa lưu gì vào kho bài.`, tep: ket });
    }
    const seAn = camCuSeAn();
    if (!b.luu) return res.json({ tep: ket, seAn, daAnCu: daAnCamCu() });
    if (tepLoi.length) {
      return res.status(400).json({ error: `Còn ${tepLoi.length} tệp chưa nạp được (${tepLoi.map(t => t.ten).join(', ')}) — bỏ tệp đó ra hoặc sửa rồi nạp lại. Chưa lưu gì vào kho bài.` });
    }
    const conHang = ket.filter(t => t.canhBao.some(c => c.chan));
    if (conHang.length) {
      return res.status(400).json({ error: `Tệp ${conHang.map(t => `"${t.ten}"`).join(', ')} còn chỗ cần sửa — sửa trong tệp rồi nạp lại nhé. Chưa lưu gì vào kho bài.` });
    }
    const anCu = b.anCu === true && !daAnCamCu();
    const luc = new Date().toISOString();
    const tong = { soTuanMoi: 0, soMucTieuMoi: 0, soLienKetMoi: 0 };
    // Lúc ghi, tệp sau thấy cả phần tệp trước vừa ghi: tệp nào lúc này mới
    // vướng chỗ chặn thì huỷ cả giao dịch, không lưu nửa lô.
    let vuong = null;
    try {
      db.tx(() => {
        for (const t of tep) {
          const d = napMotTep(t.kq, { ghi: true, userId: req.user.id, luc });
          if (d.canhBao.some(c => c.chan)) { vuong = { ten: t.ten, loi: d.canhBao.find(c => c.chan).loi }; throw vuong; }
          for (const k of Object.keys(tong)) tong[k] += d[k];
        }
        if (anCu) {
          for (const x of seAn) db.run('UPDATE kehoachbe_baihoc SET active = 0 WHERE id = ?', [x.id]);
          db.run('INSERT INTO kehoachbe_dot_nap (dot, luc) VALUES (?, ?)', [DOT_AN_CAM_CU, luc]);
        }
      });
    } catch (err) {
      if (err !== vuong) throw err;
      return res.status(400).json({ error: `Tệp "${vuong.ten}" còn chỗ cần sửa: ${vuong.loi} Chưa lưu gì vào kho bài.` });
    }
    const soAn = anCu ? seAn.length : 0;
    db.audit(req.user.id, 'kehoachbe-nap-lo-trinh', null,
      { lan: tep.map(t => `${t.kq.lua}|${t.kq.linhVucCon}`), ...tong, soAn: soAn || undefined });
    for (const lua of new Set(tep.map(t => t.kq.lua))) noiBanSauSuaLoTrinh(lua);
    res.json({ ok: true, ...tong, soAn });
  });

  // -------------------------------------------------------------------------
  // BỔ SUNG SAU KHI NẠP (Đ275): "cambridge nó có 5 tuần thôi, bên họ chỉ học
  // 9 tháng còn mình học 12 tháng lận nên vẫn phải chèn thêm các tuần ôn tập
  // lại và kiểm tra". Chèn / sửa / đổi chỗ / ẩn tuần, thêm / bỏ mục tiêu.
  //
  // Thao tác gửi lên là TƯƠNG ĐỐI ("trước tuần X", "lên một") — không gửi cả
  // danh sách, nên màn cũ không gây đụng độ. Không đường nào xoá: ẩn tuần và bỏ
  // mục chỉ là active = 0, nạp lại cùng tệp không bật lại.
  // -------------------------------------------------------------------------
  const TOI_DA_TEN_TUAN = 80;
  const LOI_TEN_TUAN_CHEN = 'Tuần chèn thêm cần có tên (ví dụ: Ôn tập, Kiểm tra)';
  const tenLanLoTrinh = (lua, con) => `${tenConCua(con)} ${tenLuaDu(lua)}`;
  const idTuanLan = (lua, con) => db.all('kehoachbe_lotrinh_tuan',
    'SELECT id FROM kehoachbe_lotrinh_tuan WHERE lua = ? AND linhVucCon = ? ORDER BY thuTu, rowid', [lua, con]).map(t => t.id);
  const blockCuaLan = (lua, con) => blockHieuLuc(db.all('kehoachbe_lotrinh_tuan',
    'SELECT id, soBlock FROM kehoachbe_lotrinh_tuan WHERE lua = ? AND linhVucCon = ? ORDER BY thuTu, rowid', [lua, con]));
  const timTuan = (id) => db.first('kehoachbe_lotrinh_tuan', 'SELECT * FROM kehoachbe_lotrinh_tuan WHERE id = ?', [chuoi(id, 40)]);
  const SQL_MUC_TIEU = `SELECT m.*, b.ten AS ten, b.active AS active FROM kehoachbe_lotrinh_muctieu m
    JOIN kehoachbe_baihoc b ON b.id = m.baiHocId`;
  // Tuần / làn sau khi sửa, kèm phần đã ẩn — chỉ quản trị gọi các đường này.
  const tuanSauSua = (id) => { const bo = boLoTrinh(true); return tuanLoTrinh(bo, bo.tuan.find(t => t.id === id)); };
  const lanSauSua = (lua, con) => lanLoTrinh(boLoTrinh(true), lua, con);
  function khongThayTuan(res) {
    res.status(404).json({ error: 'Không tìm thấy tuần này trong lộ trình — tải lại trang rồi thử lại nhé.' });
  }
  // Tên tuần từ thân yêu cầu: trả chuỗi đã gọn, hoặc null khi đã trả 400.
  function docTenTuan(v, res, { batBuoc }) {
    if (typeof v !== 'string') { res.status(400).json({ error: batBuoc ? LOI_TEN_TUAN_CHEN : 'Tên tuần cần là chữ' }); return null; }
    const ten = v.replace(/\s+/g, ' ').trim();
    if (ten.length > TOI_DA_TEN_TUAN) { res.status(400).json({ error: `Tên tuần tối đa ${TOI_DA_TEN_TUAN} ký tự` }); return null; }
    if (!ten && batBuoc) { res.status(400).json({ error: LOI_TEN_TUAN_CHEN }); return null; }
    return ten;
  }
  // Câu mục tiêu từ thân yêu cầu: gộp khoảng trắng; null khi đã trả 400.
  function docCauMucTieu(v, res) {
    const ten = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (!ten) { res.status(400).json({ error: 'Mục tiêu cần có câu mô tả' }); return null; }
    if (ten.length > TOI_DA_MUC_TIEU) { res.status(400).json({ error: `Mục tiêu tối đa ${TOI_DA_MUC_TIEU} ký tự` }); return null; }
    return ten;
  }

  app.post('/api/kehoachbe/lo-trinh/tuan', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const b = req.body || {};
    const lua = chuoi(b.lua, 10);
    const con = chuoi(b.linhVucCon, 40);
    if (!LUA_MAU_GIAO.includes(lua)) return res.status(400).json({ error: 'Lứa của lộ trình Cambridge chỉ có 3–4, 4–5 hoặc 5–6 tuổi' });
    if (!MON_LO_TRINH.some(([m]) => m === con)) {
      return res.status(400).json({ error: "Môn của lộ trình Cambridge chỉ có Communication and Language, Maths hoặc Let's Explore" });
    }
    const ten = docTenTuan(b.ten, res, { batBuoc: true });
    if (ten === null) return;
    const coTruoc = b.truoc != null && b.truoc !== '';
    const coSau = b.sau != null && b.sau !== '';
    if (coTruoc && coSau) return res.status(400).json({ error: 'Chỉ chọn chèn trước hoặc sau một tuần' });
    const ids = idTuanLan(lua, con);
    if (ids.length >= TOI_DA_TUAN_LAN) {
      return res.status(400).json({ error: `Lộ trình ${tenLanLoTrinh(lua, con)} đã đủ ${TOI_DA_TUAN_LAN} tuần` });
    }
    let viTri = ids.length;
    // Tuần chèn thuộc block của tuần neo (Đ276): "chèn trước Block 2 · Tuần 1"
    // là Block 2, "chèn sau Block 1 · Củng cố 2" là Block 1. Không neo = block
    // của tuần cuối làn; làn rỗng = Block 1.
    let neoId = ids[ids.length - 1];
    if (coTruoc || coSau) {
      const neo = ids.indexOf(chuoi(coTruoc ? b.truoc : b.sau, 40));
      if (neo < 0) return res.status(400).json({ error: `Tuần này không thuộc lộ trình ${tenLanLoTrinh(lua, con)}` });
      viTri = coTruoc ? neo : neo + 1;
      neoId = ids[neo];
    }
    const soBlock = neoId ? blockCuaLan(lua, con).get(neoId) : 1;
    const id = db.nextId('khlt');
    const luc = new Date().toISOString();
    db.tx(() => {
      db.insert('kehoachbe_lotrinh_tuan', { id, lua, linhVucCon: con, thuTu: 0, ten, soBlock, soTuan: null,
        tuanChung: null, active: 1, nguoiTao: req.user.id, taoLuc: luc, capNhatLuc: luc });
      ids.splice(viTri, 0, id);
      danhSoLaiLan(lua, con, ids);
    });
    db.audit(req.user.id, 'kehoachbe-them-tuan', id, { lua, linhVucCon: con, ten, viTri: viTri + 1 });
    res.json({ ok: true, tuan: tuanSauSua(id), lan: lanSauSua(lua, con) });
  });

  app.put('/api/kehoachbe/lo-trinh/tuan/:id', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const t = timTuan(req.params.id);
    if (!t) return khongThayTuan(res);
    const b = req.body || {};
    const doi = {};
    if (b.ten !== undefined) {
      // Tuần gốc từ tệp để trống tên = về nhãn "Block b · Tuần t".
      const ten = docTenTuan(b.ten, res, { batBuoc: t.tuanChung == null });
      if (ten === null) return;
      doi.ten = ten;
    }
    if (b.active !== undefined) {
      if (typeof b.active !== 'boolean') return res.status(400).json({ error: 'Chưa rõ muốn ẩn hay hiện lại tuần này' });
      doi.active = b.active ? 1 : 0;
    }
    if (!Object.keys(doi).length) return res.status(400).json({ error: 'Chưa có gì để sửa ở tuần này' });
    if (doi.active === 1 && t.active === 0) {
      const blk = blockCuaLan(t.lua, t.linhVucCon).get(t.id);
      if (chanNeuQuaTranBlock(res, t.lua, blk, mucCuaBlock(t.lua, blk, t.id), mucCuaBlock(t.lua, blk))) return;
    }
    db.update('kehoachbe_lotrinh_tuan', t.id, { ...doi, capNhatLuc: new Date().toISOString() });
    db.audit(req.user.id, 'kehoachbe-sua-tuan', t.id,
      { ten: doi.ten, active: doi.active === undefined ? undefined : doi.active === 1 });
    noiBanSauSuaLoTrinh(t.lua);
    res.json({ ok: true, tuan: tuanSauSua(t.id) });
  });

  // Đổi chỗ với tuần kề (kể cả tuần đang ẩn — quản trị thấy cả tuần ẩn). Ở
  // đầu / cuối làn thì không có gì để đổi: trả lại làn như cũ, không ghi gì.
  app.post('/api/kehoachbe/lo-trinh/tuan/:id/doi-cho', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const t = timTuan(req.params.id);
    if (!t) return khongThayTuan(res);
    const huong = (req.body || {}).huong;
    if (huong !== -1 && huong !== 1) return res.status(400).json({ error: 'Chỉ đổi chỗ lên một tuần hoặc xuống một tuần' });
    const ids = idTuanLan(t.lua, t.linhVucCon);
    const i = ids.indexOf(t.id);
    const j = i + huong;
    if (j >= 0 && j < ids.length) {
      // Tuần chèn / tuần củng cố đổi chỗ với tuần kề KHÁC block thì bước qua
      // ranh, nhận block của tuần kề (Đ276). Tuần từ tệp giữ block của nó —
      // đó là "Block b · Tuần t" của Cambridge.
      let soBlock;
      if (t.tuanChung == null) {
        const block = blockCuaLan(t.lua, t.linhVucCon);
        if (block.get(ids[j]) !== block.get(t.id)) soBlock = block.get(ids[j]);
        if (soBlock !== undefined && t.active !== 0
          && chanNeuQuaTranBlock(res, t.lua, soBlock, mucCuaBlock(t.lua, soBlock, t.id), mucCuaBlock(t.lua, soBlock))) return;
      }
      [ids[i], ids[j]] = [ids[j], ids[i]];
      db.tx(() => {
        danhSoLaiLan(t.lua, t.linhVucCon, ids);
        if (soBlock !== undefined) db.update('kehoachbe_lotrinh_tuan', t.id, { soBlock, capNhatLuc: new Date().toISOString() });
      });
      db.audit(req.user.id, 'kehoachbe-doi-cho-tuan', t.id, { huong, viTri: j + 1, soBlock });
      noiBanSauSuaLoTrinh(t.lua);
    }
    res.json({ ok: true, lan: lanSauSua(t.lua, t.linhVucCon) });
  });

  // Thêm mục vào tuần: chọn mục tiêu đã có của ĐÚNG làn, hoặc gõ mục mới (mã đã
  // có, hay câu trùng một mục đang dùng của làn, thì dùng lại mục đó). Mục đã
  // có trong tuần thì chỉ đổi loại; đã bỏ khỏi tuần thì bật lại.
  app.post('/api/kehoachbe/lo-trinh/tuan/:id/muc', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const t = timTuan(req.params.id);
    if (!t) return khongThayTuan(res);
    const b = req.body || {};
    let loai;
    if (b.loai !== undefined && b.loai !== null) {
      loai = chuoi(b.loai, 20);
      if (loai && !LOAI_MUC_TIEU.some(([m]) => m === loai)) {
        return res.status(400).json({ error: 'Loại chỉ là Focus, Ongoing, Partial hoặc để trống' });
      }
    }
    const LOI_DANG_AN = 'Mục tiêu này đang ẩn — hiện lại mục tiêu trước rồi mới thêm vào tuần';
    let baiHocId = null;
    let moi = null;
    if (b.baiHocId != null && b.baiHocId !== '') {
      const m = db.first('kehoachbe_lotrinh_muctieu', `${SQL_MUC_TIEU} WHERE m.baiHocId = ?`, [chuoi(b.baiHocId, 40)]);
      if (!m) return res.status(400).json({ error: 'Chỉ thêm được mục tiêu của lộ trình Cambridge — bài thường của kho không xếp vào tuần' });
      if (m.lua !== t.lua || m.linhVucCon !== t.linhVucCon) {
        return res.status(400).json({ error: 'Mục tiêu này thuộc môn / lứa khác — chọn mục của đúng môn này' });
      }
      if (m.active === 0) return res.status(400).json({ error: LOI_DANG_AN });
      baiHocId = m.baiHocId;
    } else {
      if (b.ten == null || String(b.ten).trim() === '') return res.status(400).json({ error: 'Chọn một mục tiêu đã có hoặc gõ mục tiêu mới' });
      const ten = docCauMucTieu(b.ten, res);
      if (ten === null) return;
      const ma = String(b.ma == null ? '' : b.ma).trim();
      if (ma.length > TOI_DA_MA_MUC_TIEU) return res.status(400).json({ error: `Mã mục tiêu tối đa ${TOI_DA_MA_MUC_TIEU} ký tự` });
      const trung = (ma && db.first('kehoachbe_lotrinh_muctieu', `${SQL_MUC_TIEU} WHERE m.lua = ? AND m.ma = ?`, [t.lua, ma]))
        || db.all('kehoachbe_lotrinh_muctieu', `${SQL_MUC_TIEU} WHERE m.lua = ? AND m.linhVucCon = ? AND b.active = 1`,
          [t.lua, t.linhVucCon]).find(m => m.ten.toLowerCase() === ten.toLowerCase());
      if (trung) {
        if (trung.linhVucCon !== t.linhVucCon) {
          return res.status(400).json({ error: `Mã ${ma} đã có ở môn ${tenConCua(trung.linhVucCon)} — chọn mã khác` });
        }
        if (trung.active === 0) return res.status(400).json({ error: LOI_DANG_AN });
        baiHocId = trung.baiHocId;
      } else {
        moi = { ten, ma };
      }
    }
    const lk = baiHocId ? db.first('kehoachbe_lotrinh_tuan_muc',
      'SELECT * FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ? AND baiHocId = ?', [t.id, baiHocId]) : null;
    if (!(lk && lk.active !== 0) && db.count(
      'SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ? AND active = 1', [t.id]) >= TOI_DA_MUC_TUAN) {
      return res.status(400).json({ error: `Một tuần tối đa ${TOI_DA_MUC_TUAN} mục tiêu` });
    }
    if (t.active !== 0) {
      const blk = blockCuaLan(t.lua, t.linhVucCon).get(t.id);
      const truoc = mucCuaBlock(t.lua, blk);
      if (chanNeuQuaTranBlock(res, t.lua, blk, new Set([...truoc, baiHocId || '(mục mới)']), truoc)) return;
    }
    const luc = new Date().toISOString();
    db.tx(() => {
      if (moi) {
        baiHocId = db.nextId('khbh');
        const thuTu = db.count("SELECT COALESCE(MAX(thuTu) + 1, 0) AS n FROM kehoachbe_baihoc WHERE gocLinhVuc = 'cambridge'");
        db.insert('kehoachbe_baihoc', { id: baiHocId, gocLinhVuc: 'cambridge', ten: moi.ten, moTa: '', thuTu, active: 1,
          nguoiTao: req.user.id, taoLuc: luc });
        db.run('INSERT INTO kehoachbe_baihoc_con (baiHocId, linhVucCon, capNhatLuc) VALUES (?, ?, ?)', [baiHocId, t.linhVucCon, luc]);
        db.run('INSERT INTO kehoachbe_baihoc_lua (baiHocId, lua) VALUES (?, ?)', [baiHocId, t.lua]);
        db.run(`INSERT INTO kehoachbe_lotrinh_muctieu (baiHocId, lua, linhVucCon, ma, nhom, mang, nguon, taoLuc)
                VALUES (?, ?, ?, ?, '', '', 'tu-go', ?)`, [baiHocId, t.lua, t.linhVucCon, moi.ma, luc]);
      }
      if (lk) {
        db.run('UPDATE kehoachbe_lotrinh_tuan_muc SET active = 1, loai = ?, capNhatLuc = ? WHERE tuanId = ? AND baiHocId = ?',
          [loai === undefined ? lk.loai : loai, luc, t.id, baiHocId]);
      } else {
        const thuTu = db.count('SELECT COALESCE(MAX(thuTu) + 1, 0) AS n FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ?', [t.id]);
        db.run(`INSERT INTO kehoachbe_lotrinh_tuan_muc (tuanId, baiHocId, loai, thuTu, active, nguon, capNhatLuc)
                VALUES (?, ?, ?, ?, 1, 'them', ?)`, [t.id, baiHocId, loai || '', thuTu, luc]);
      }
    });
    db.audit(req.user.id, 'kehoachbe-them-muc-tuan', t.id, { baiHocId, moi: moi ? true : undefined, loai });
    noiBanSauSuaLoTrinh(t.lua);
    res.json({ ok: true, tuan: tuanSauSua(t.id) });
  });

  // Bỏ mục khỏi tuần: active = 0 (bia mộ) — nạp lại cùng tệp không bật lại.
  app.post('/api/kehoachbe/lo-trinh/tuan/:id/bo-muc', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const t = timTuan(req.params.id);
    if (!t) return khongThayTuan(res);
    const baiHocId = chuoi((req.body || {}).baiHocId, 40);
    const lk = db.first('kehoachbe_lotrinh_tuan_muc',
      'SELECT * FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ? AND baiHocId = ?', [t.id, baiHocId]);
    if (!lk) return res.status(400).json({ error: 'Mục tiêu này không có trong tuần' });
    if (lk.active !== 0) {
      db.run('UPDATE kehoachbe_lotrinh_tuan_muc SET active = 0, capNhatLuc = ? WHERE tuanId = ? AND baiHocId = ?',
        [new Date().toISOString(), t.id, baiHocId]);
      db.audit(req.user.id, 'kehoachbe-bo-muc-tuan', t.id, { baiHocId });
    }
    res.json({ ok: true, tuan: tuanSauSua(t.id) });
  });

  // Sửa câu / ẩn một mục tiêu. Câu nằm ở dòng kho bài như mọi bài (trần 600 của
  // mục tiêu, không phải 120 của bài thường); mã, lứa, môn không đổi ở đây.
  app.put('/api/kehoachbe/lo-trinh/muc-tieu/:baiHocId', requireRole('teacher', 'admin'), (req, res) => {
    if (chiVanPhong(req, res)) return;
    const id = chuoi(req.params.baiHocId, 40);
    const mucTieu = () => db.first('kehoachbe_lotrinh_muctieu', `${SQL_MUC_TIEU} WHERE m.baiHocId = ?`, [id]);
    if (!mucTieu()) return res.status(404).json({ error: 'Không tìm thấy mục tiêu này trong lộ trình Cambridge' });
    const b = req.body || {};
    const doi = {};
    if (b.ten !== undefined) {
      const ten = docCauMucTieu(b.ten, res);
      if (ten === null) return;
      doi.ten = ten;
    }
    if (b.active !== undefined) {
      if (typeof b.active !== 'boolean') return res.status(400).json({ error: 'Chưa rõ muốn ẩn hay hiện lại mục tiêu này' });
      doi.active = b.active ? 1 : 0;
    }
    if (!Object.keys(doi).length) return res.status(400).json({ error: 'Chưa có gì để sửa ở mục tiêu này' });
    const truocKhi = mucTieu();
    // Hiện lại mục tiêu: liên kết đang dùng của nó quay lại các tuần đang dùng —
    // mỗi block nhận nó lại không được vượt trần 120 (Đ276).
    if (doi.active === 1 && truocKhi.active === 0) {
      const cacBlock = new Set();
      for (const l of db.all('kehoachbe_lotrinh_tuan_muc',
        `SELECT t.id AS tuanId, t.linhVucCon AS linhVucCon FROM kehoachbe_lotrinh_tuan_muc l
           JOIN kehoachbe_lotrinh_tuan t ON t.id = l.tuanId
          WHERE l.baiHocId = ? AND l.active = 1 AND t.active = 1`, [id])) {
        cacBlock.add(blockCuaLan(truocKhi.lua, l.linhVucCon).get(l.tuanId));
      }
      for (const blk of cacBlock) {
        const truoc = mucCuaBlock(truocKhi.lua, blk);
        if (chanNeuQuaTranBlock(res, truocKhi.lua, blk, new Set([...truoc, id]), truoc)) return;
      }
    }
    db.update('kehoachbe_baihoc', id, doi);
    db.audit(req.user.id, 'kehoachbe-sua-muc-tieu', id,
      { ten: doi.ten, active: doi.active === undefined ? undefined : doi.active === 1 });
    noiBanSauSuaLoTrinh(truocKhi.lua);
    const m = mucTieu();
    res.json({ ok: true, mucTieu: { baiHocId: m.baiHocId, ma: m.ma, ten: m.ten, nhom: m.nhom, mang: m.mang,
      active: m.active !== 0, nguon: m.nguon } });
  });

  // GỢI Ý cho một bé một tháng: bài "Tiếp tục cùng con" của tháng gần nhất.
  app.get('/api/kehoachbe/goi-y', requireRole('teacher', 'admin'), (req, res) => {
    const studentId = chuoi(req.query.studentId, 40);
    if (!db.canAccessStudent(req.user, studentId)) {
      return res.status(403).json({ error: 'Không có quyền xem kế hoạch của bé này' });
    }
    const thang = THANG_RE.test(String(req.query.thang || '')) ? req.query.thang : thangNay();
    res.json({ studentId, thang, ...goiYChoThang(studentId, thang) });
  });

  // ĐƯỜNG "KẾ HOẠCH CỦA MỘT BÉ" ĐÃ GỠ (Đ203, việc 47).
  //
  // `GET /api/kehoachbe/be` được viết cho một màn "kế hoạch tháng của bé này"
  // mở từ Hồ sơ của bé. Màn đó không bao giờ được dựng. Một mặt API đã xác
  // thực, trả dữ liệu của trẻ, mà không màn hình nào mở là thứ đáng lo nhất
  // trong cả tệp này: không ai mở nên cũng không ai phát hiện khi nó hở.
  //
  // Mọi thứ nó trả về đều có trong `GET /api/kehoachbe?classId=&thang=` ngay
  // trên: cùng `keCuaBe`, cùng `gocLinhVuc`, cùng `ketQua`. Nên gỡ đi KHÔNG
  // mất một dữ liệu nào và KHÔNG mất một màn nào — chỉ bớt đúng một cửa không
  // ai canh. Bài canh `test/ke-hoach-be.test.mjs` đã chuyển trọn phép kiểm
  // sang đường cả nhóm và còn đòi đường này phải trả 404.

  // =========================================================================
  // SOẠN — lưu CẢ NHÓM trong một giao dịch
  // =========================================================================
  app.put('/api/kehoachbe', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const classId = chuoi(b.classId, 40);
    if (!db.findClass(classId)) return res.status(404).json({ error: 'Không tìm thấy nhóm lớp' });
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền soạn kế hoạch cho nhóm này' });
    }
    const thang = chuoi(b.thang, 7) || thangNay();
    if (!THANG_RE.test(thang)) return res.status(400).json({ error: 'Tháng chưa đúng dạng, ví dụ đúng: 2026-09' });
    // SOẠN THEO MỘT CHƯƠNG TRÌNH (góp ý 06/10, mục 6). Không gửi = app đời cũ,
    // soạn cả bản như trước.
    const ct = b.chuongTrinh === undefined || b.chuongTrinh === null ? null : chuoi(b.chuongTrinh, 20);
    if (ct !== null && !MA_CT.includes(ct)) return res.status(400).json({ error: 'Chương trình chưa hợp lệ' });
    if (ct && chanNeuKhongPhanCua(res, req.user, classId, ct)) return;
    const gocCt = ct ? gocCuaCt(ct) : null;

    const ds = b.danhSach;
    if (!Array.isArray(ds) || !ds.length || ds.length > TOI_DA_BE_MOT_LAN) {
      return res.status(400).json({ error: `Danh sách bé chưa hợp lệ (1 đến ${TOI_DA_BE_MOT_LAN} bé một lần)` });
    }

    // KIỂM TOÀN BỘ TRƯỚC KHI GHI DÒNG NÀO.
    //
    // Cùng lý do như đường soạn thực đơn cả tuần: lỗi ở bé thứ mười để lại một
    // nhóm lưu dở, mà màn hình vừa báo lỗi nên cô không biết mình đang đứng ở
    // đâu.
    const sach = [];
    const boQua = [];
    const xungDot = [];
    const tatNhom = tatCuaNhom(classId);
    const khaiLua = luaNhom.khaiCua(db, classId);
    const luaCo = luaCoLoTrinh(classId);
    for (const x of ds) {
      const be = db.findStudent(chuoi((x || {}).studentId, 40));
      if (!be) return res.status(404).json({ error: 'Danh sách có bé không tồn tại' });
      if (be.classId !== classId) {
        return res.status(400).json({ error: `Bé ${be.name} không thuộc nhóm này` });
      }
      if (!db.canAccessStudent(req.user, be.id)) {
        return res.status(403).json({ error: `Không có quyền soạn kế hoạch cho bé ${be.name}` });
      }
      const cu = db.first('kehoachbe_ke',
        'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [be.id, thang]);

      // HAI CÔ CÙNG SOẠN MỘT NHÓM — NGƯỜI LƯU SAU KHÔNG ĐƯỢC XOÁ NGƯỜI LƯU TRƯỚC.
      //
      // Cùng lỗ, cùng bản vá với nhật ký ngày (modules/nhatky/routes.js): màn
      // hình gửi lên NGUYÊN ẢNH CHỤP mọi ô của mọi bé, còn phía dưới thì xoá
      // sạch mục rồi ghi lại — nên cô bấm Lưu sau ghi đè trọn tháng kế hoạch
      // bằng bản màn hình CŨ của mình, phần cô kia vừa soạn biến mất im lặng.
      //
      // Màn hình gửi kèm `capNhatLucGoc` — dấu thời gian của bản kế hoạch lúc
      // nó NẠP VỀ (null khi bé chưa có bản nào). Bản trên máy chủ đã đổi từ
      // lúc đó thì bỏ qua ĐÚNG BÉ ĐÓ và nói ra, các bé khác vẫn lưu bình
      // thường. KHÔNG gửi trường đó thì ghi như cũ — bản app cũ còn trong bộ
      // nhớ điện thoại vẫn phải lưu được, đúng Nguyên tắc số 1.
      const goc = x && Object.prototype.hasOwnProperty.call(x, 'capNhatLucGoc')
        ? x.capNhatLucGoc : undefined;
      // Theo chương trình thì so mốc của ĐÚNG PHẦN ĐÓ: cô nước ngoài vừa lưu
      // phần Cambridge không làm cô Montessori đụng độ ở phần của mình.
      const ttCu = cu ? trangThaiCt(cu) : null;
      const mocCu = ct ? (ttCu ? ttCu[ct].capNhatLuc : null) : (cu && cu.capNhatLuc);
      if (goc !== undefined && String(mocCu || '') !== String(goc || '')) {
        xungDot.push({ studentId: be.id, hoTen: be.name });
        continue;
      }
      if (ct) {
        if (ttCu && chanNeuCtKhoa(res, ttCu[ct])) return;
      } else {
        if (chanNeuKhoa(res, cu)) return;
        // App đời cũ ghi CẢ BẢN; bản đã tách theo chương trình mà có phần đang
        // chờ / đã duyệt thì ghi cả bản là ghi đè sau lưng người duyệt.
        if (ttCu && MA_CT.some(c => ttCu[c].daTach)
          && MA_CT.some(c => ttCu[c].coNoiDung && !['nhap', 'tra-lai'].includes(ttCu[c].trangThai))) {
          return res.status(400).json({
            error: 'Kế hoạch này nay soạn và duyệt theo từng chương trình. Cô tải lại trang (hoặc mở lại app) để soạn trong đúng tab của mình nhé.',
          });
        }
      }

      // GIA ĐÌNH ĐÃ DỪNG PHẦN HỒ SƠ HỌC TẬP: BỎ QUA BÉ ĐÓ, KHÔNG TỪ CHỐI CẢ LÔ.
      //
      // Đây là chỗ CỐ Ý làm khác ba phân hệ kia. Đường này ghi kế hoạch cho CẢ
      // NHÓM một lượt, nên trả 403 vì một bé là làm hỏng kế hoạch tháng của
      // hai mươi tư bé còn lại — và cô sẽ không hiểu vì sao, vì màn hình chỉ
      // báo một câu lỗi chung. Đó là vi phạm Nguyên tắc số 1 ở vế "mọi tính
      // năng khác vẫn chạy y như cũ".
      //
      // Nên: ghi cho những bé còn lại, và TRẢ VỀ TÊN những bé đã bỏ qua để màn
      // hình nói thẳng ra. Im lặng bỏ qua cũng sai — cô sẽ tưởng đã lập kế
      // hoạch cho cả nhóm.
      if (db.beNgungHoSoHocTap(be.id)) { boQua.push(be.name); continue; }

      const { ctBe, camBlock } = ctGhiThang(be, thang, khaiLua, luaCo);
      const hepCt = ctBe.length < MA_CT.length;
      const muc = docMuc(x, res, ct, { ctBe: hepCt ? ctBe : null, mucCu: hepCt && cu ? mucCuaKe(cu.id) : [], tenBe: be.name, camBlock });
      if (muc === undefined) return;
      // Bài tích chọn (đợt 2). `null` = màn hình không gửi trường này = không
      // đụng tới bài đã tích — bản app cũ trong điện thoại vẫn lưu ô chữ được.
      const baiHoc = docBaiHoc(x, res, ct, {
        tat: tatNhom, daTich: (tatNhom.size || hepCt) && cu ? new Set(baiCuaKe(cu.id).map(o => o.baiHocId)) : null,
        ctBe: hepCt ? ctBe : null, tenBe: be.name, camBlock, nhanCu: cu ? nhanCuaKe(cu.id) : null,
      });
      if (baiHoc === undefined) return;
      sach.push({ be, cu, muc, baiHoc });
    }

    const luc = new Date().toISOString();
    let daLuu = 0;
    db.tx(() => {
      for (const { be, cu, muc, baiHoc } of sach) {
        // Bé không có mục nào, không tích bài nào và cũng chưa có bản cũ: bỏ
        // qua. Tạo một bản rỗng là màn hình quản lý hiện ra một kế hoạch trắng
        // trông như cô đã lập.
        if (!muc.length && !(baiHoc && baiHoc.length) && !cu) continue;

        let keId = cu && cu.id;
        if (cu) {
          if (ct) damBaoCt(cu);
          db.update('kehoachbe_ke', cu.id, { capNhatLuc: luc });
        } else {
          keId = db.nextId('khb');
          db.insert('kehoachbe_ke', {
            id: keId, studentId: be.id, classId, thang,
            trangThai: 'nhap', coLap: req.user.id, lapLuc: luc,
            guiLuc: null, nguoiDuyet: null, duyetLuc: null, yKienDuyet: '', capNhatLuc: luc,
          });
          if (ct) damBaoCt(db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [keId]));
        }
        if (ct) {
          // CHỈ PHẦN CỦA CHƯƠNG TRÌNH NÀY — mục và bài của tab khác giữ nguyên.
          ghiMucCt(keId, gocCt, muc, luc);
          if (baiHoc) ghiBaiHoc(keId, baiHoc, luc, ct);
          const dong = dongCt(keId).get(ct);
          datCt(keId, ct, { capNhatLuc: luc, coLap: (dong && dong.coLap) || req.user.id });
          // Phần bị GỬI LẠI mà cô bỏ hết nội dung (quản lý dặn "tháng này bé
          // không học phần này"): về nháp. Không thế thì phần rỗng kẹt "gửi lại"
          // mãi — gửi duyệt bỏ qua phần rỗng, quản lý không có gì để duyệt, và
          // huy hiệu của cô không bao giờ về 0 (vòng rà Đ232).
          if (dong && dong.trangThai === 'tra-lai' && !ctCoNoiDung(keId).has(ct)) {
            datCt(keId, ct, { trangThai: 'nhap', guiLuc: null, yKienDuyet: '' });
          }
          dongBoKe(keId);
          daLuu += 1;
          continue;
        }

        // GHI ĐÈ TOÀN BỘ MỤC, giữ phần nhìn lại cho mục TRÙNG NGUYÊN nội dung.
        //
        // CHỦ Ý, CÓ BÀI CANH (test/ke-hoach-be.test.mjs mục [9]): nội dung ĐÃ
        // ĐỔI là một mục tiêu KHÁC, nên phần nhìn lại của mục cũ được DỌN chứ
        // không gán sang — một nhận xét "bé đã vững" dán nhầm lên mục tiêu
        // vừa viết lại còn tệ hơn một ô trống. Cái giá đi kèm: sửa cả một lỗi
        // chính tả cũng làm mục đó về ô trống — cô sửa chữ trong nội dung thì
        // ghi lại phần nhìn lại giúp trường. Chú thích cũ ở đây từng hứa điều
        // ngược lại ("sửa một chữ không làm bay nhận xét") — lời hứa đó chưa
        // bao giờ đúng với mã, nay sửa lời cho khớp luật đã chọn.
        const cuMuc = mucCuaKe(keId);
        db.run('DELETE FROM kehoachbe_muc WHERE keId = ?', [keId]);
        for (const m of muc) {
          const giong = cuMuc.find(o => o.gocLinhVuc === m.gocLinhVuc && o.noiDung === m.noiDung);
          db.insert('kehoachbe_muc', {
            id: db.nextId('khm'), keId,
            gocLinhVuc: m.gocLinhVuc, noiDung: m.noiDung,
            ketQua: giong ? giong.ketQua : '',
            nhanXet: giong ? giong.nhanXet : '',
            tiepTucThangSau: giong && giong.tiepTucThangSau ? 1 : 0,
            capNhatLuc: luc,
          });
        }
        if (baiHoc) ghiBaiHoc(keId, baiHoc, luc);
        if (dongCt(keId).size) dongBoKe(keId);
        daLuu += 1;
      }
    });

    db.audit(req.user.id, 'kehoachbe-luu', classId, {
      thang, soBe: daLuu, chuongTrinh: ct || undefined, boQua: boQua.length || undefined, xungDot: xungDot.length || undefined,
    });
    res.json({
      ok: true, thang, classId, chuongTrinh: ct, daLuu, boQuaNgungHoSo: boQua, xungDot,
      ...(xungDot.length ? {
        nhac: `${xungDot.length} bé chưa lưu được vì kế hoạch của các bé đó vừa đổi trong lúc màn hình `
          + `của cô đang mở (${xungDot.map(x => x.hoTen).join(', ')}) — cô khác vừa sửa, hoặc quản lý vừa duyệt / gửi lại. `
          + 'Mở lại màn để xem bản mới; còn bấm Lưu lần nữa là giữ phần cô đang gõ cho đúng những bé cô có sửa.',
      } : {}),
    });
  });

  // ĐẶT CẢ NHÓM — đường tắt số một cho khối lượng nhập liệu.
  //
  // Cô gõ 5 dòng, cả nhóm có kế hoạch, rồi sửa lẻ bé nào khác. KHÔNG ghi đè bé
  // đã có mục ở góc đó: cô thường lập riêng vài bé trước rồi mới đặt cho phần
  // còn lại, ghi đè hết là xoá đúng phần cô vừa nhập tay.
  app.post('/api/kehoachbe/dat-ca-nhom', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const classId = chuoi(b.classId, 40);
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền soạn kế hoạch cho nhóm này' });
    }
    const thang = chuoi(b.thang, 7) || thangNay();
    if (!THANG_RE.test(thang)) return res.status(400).json({ error: 'Tháng chưa đúng dạng, ví dụ đúng: 2026-09' });
    const ct = b.chuongTrinh === undefined || b.chuongTrinh === null ? null : chuoi(b.chuongTrinh, 20);
    if (ct !== null && !MA_CT.includes(ct)) return res.status(400).json({ error: 'Chương trình chưa hợp lệ' });
    if (ct && chanNeuKhongPhanCua(res, req.user, classId, ct)) return;
    const beChon = docBeChon(b, classId, req.user, res);
    if (beChon === undefined) return;   // đã trả lỗi

    const muc = [];
    for (const m of (b.muc || [])) {
      const goc = chuoi((m || {}).gocLinhVuc, 40);
      if (!MA_GOC.includes(goc)) return res.status(400).json({ error: `Góc lĩnh vực "${goc}" không hợp lệ` });
      if (ct && chuongTrinhCuaGoc(goc) !== ct) {
        return res.status(400).json({ error: `Góc "${goc}" không thuộc chương trình ${nhomCo.CHUONG_TRINH[ct] || ct}` });
      }
      const noiDung = chuoi((m || {}).noiDung, TOI_DA_NOI_DUNG);
      if (noiDung) muc.push({ gocLinhVuc: goc, noiDung });
    }
    // Đặt cả nhóm cũng tích được bài — cả nhóm cùng học "Tháp hồng" tháng này
    // là chuyện thường ở lớp Montessori.
    const baiHocDoc = docBaiHoc(b, res, ct, { tat: tatCuaNhom(classId) });
    if (baiHocDoc === undefined) return;   // đã trả lỗi
    const baiHoc = baiHocDoc || [];
    if (!muc.length && !baiHoc.length) {
      return res.status(400).json({ error: 'Cô gõ ít nhất một mục hoặc tích ít nhất một bài để đặt cho cả nhóm nhé' });
    }

    const luc = new Date().toISOString();
    let daDat = 0;
    let boQua = 0;
    const boQuaNgungHoSo = [];
    // Bé nhà trẻ chỉ nhận phần của chương trình bé học (03/12) — không còn gì
    // thì bỏ qua, kể tên riêng.
    const boQuaNhaTre = [];
    // Bé đã lập Cambridge theo block (06/12): bỏ phần Cambridge, phần khác vẫn
    // đặt — kể tên riêng.
    const boQuaCamBlock = [];
    const luaCo = luaCoLoTrinh(classId);
    const khaiLua = luaNhom.khaiCua(db, classId);
    const tinBai = thongTinBai(baiHoc.map(x => x.baiHocId));
    db.tx(() => {
      // Bé mà gia đình đã dừng phần hồ sơ học tập: bỏ qua, đếm riêng (Đ96).
      const dsDat = beCuaNhom(classId).filter(x => !beChon || beChon.has(x.id));
      const ngung = db.dsBeNgungHoSoHocTap(dsDat.map(x => x.id));
      for (const be of dsDat) {
        if (ngung.has(be.id)) { boQuaNgungHoSo.push(be.name); continue; }
        const ctBe = ctCuaLua(luaKhoCuaBe(be.dob, thang, khaiLua));
        let mucBe = muc.filter(m => ctBe.includes(chuongTrinhCuaGoc(m.gocLinhVuc)));
        const gocBai = (x) => (tinBai.get(x.baiHocId) || {}).gocLinhVuc;
        let baiBe = baiHoc.filter(x => ctBe.includes(chuongTrinhCuaGoc(gocBai(x))));
        if ((mucBe.some(m => laGocCam(m.gocLinhVuc)) || baiBe.some(x => laGocCam(gocBai(x)))) && camTheoBlock(be, luaCo)) {
          boQuaCamBlock.push(be.name);
          mucBe = mucBe.filter(m => !laGocCam(m.gocLinhVuc));
          baiBe = baiBe.filter(x => !laGocCam(gocBai(x)));
          if (!mucBe.length && !baiBe.length) continue;
        }
        if (!mucBe.length && !baiBe.length) { boQuaNhaTre.push(be.name); continue; }
        let k = db.first('kehoachbe_ke',
          'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [be.id, thang]);
        if (k && ct) {
          const tt = trangThaiCt(k)[ct];
          if (tt.trangThai !== 'nhap' && tt.trangThai !== 'tra-lai') { boQua += 1; continue; }
        } else if (k && !duocSuaNoiDung(k)) { boQua += 1; continue; }
        else if (k) {
          // App đời cũ (không gửi chuongTrinh) gặp bản ĐÃ TÁCH theo chương trình:
          // trạng thái gộp có thể là "nháp" trong khi một phần đã duyệt, và chèn
          // bài vào phần ấy là gia đình thấy ngay thứ chưa ai duyệt (vòng rà
          // Đ232). Cùng luật với PUT ở trên — bỏ qua bé đó, không ghi.
          const tt = trangThaiCt(k);
          if (MA_CT.some(c => tt[c].daTach)
            && MA_CT.some(c => tt[c].coNoiDung && !['nhap', 'tra-lai'].includes(tt[c].trangThai))) {
            boQua += 1; continue;
          }
        }
        if (!k) {
          const id = db.nextId('khb');
          db.insert('kehoachbe_ke', {
            id, studentId: be.id, classId, thang, trangThai: 'nhap',
            coLap: req.user.id, lapLuc: luc, guiLuc: null,
            nguoiDuyet: null, duyetLuc: null, yKienDuyet: '', capNhatLuc: luc,
          });
          k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [id]);
        }
        if (ct) damBaoCt(k);
        const dangCo = mucCuaKe(k.id);
        for (const m of mucBe) {
          if (dangCo.some(o => o.gocLinhVuc === m.gocLinhVuc)) continue;  // không đè phần cô đã nhập riêng
          db.insert('kehoachbe_muc', {
            id: db.nextId('khm'), keId: k.id,
            gocLinhVuc: m.gocLinhVuc, noiDung: m.noiDung,
            ketQua: '', nhanXet: '', tiepTucThangSau: 0, capNhatLuc: luc,
          });
        }
        const baiDangCo = baiCuaKe(k.id);
        for (const bh of baiBe) {
          if (baiDangCo.some(o => o.baiHocId === bh.baiHocId)) continue;  // bài cô đã tích riêng thì giữ nhãn cô chọn
          db.insert('kehoachbe_muc_bai', {
            id: db.nextId('khmb'), keId: k.id, baiHocId: bh.baiHocId, nhan: bh.nhan,
            ketQua: '', nhanXet: '', tiepTucThangSau: 0, capNhatLuc: luc,
          });
        }
        if (ct) {
          const dong = dongCt(k.id).get(ct);
          datCt(k.id, ct, { capNhatLuc: luc, coLap: (dong && dong.coLap) || req.user.id });
          db.update('kehoachbe_ke', k.id, { capNhatLuc: luc });
          dongBoKe(k.id);
        }
        daDat += 1;
      }
    });
    // Cả lượt chỉ có Cambridge (app cũ ở tab Cambridge): không ghi dòng nào,
    // nói lý do thay vì báo "đã đặt cho 0 bé".
    if (!daDat && boQuaCamBlock.length) return res.status(400).json({ error: LOI_CAM_BLOCK });
    db.audit(req.user.id, 'kehoachbe-dat-ca-nhom', classId, { thang, daDat, soMuc: muc.length, soBai: baiHoc.length, soBeChon: beChon ? beChon.size : undefined });
    res.json({ ok: true, daDat, boQua, boQuaNgungHoSo, boQuaNhaTre, boQuaCamBlock });
  });

  // CHÉP THÁNG TRƯỚC — đường tắt số hai.
  //
  // Mang sang những mục cô đã đánh dấu "tiếp tục ở tháng sau" TRƯỚC TIÊN, rồi
  // mới tới phần còn lại. Đây chính là vế "ôn tiếp" của nhà trường, làm thành
  // một hành động một lần bấm thay vì một lời dặn cô phải tự nhớ.
  app.post('/api/kehoachbe/chep-thang-truoc', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const classId = chuoi(b.classId, 40);
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền soạn kế hoạch cho nhóm này' });
    }
    const thang = chuoi(b.thang, 7) || thangNay();
    if (!THANG_RE.test(thang)) return res.status(400).json({ error: 'Tháng chưa đúng dạng, ví dụ đúng: 2026-09' });
    // "Tháng trước" là THÁNG GẦN NHẤT NHÓM CÓ KẾ HOẠCH, không phải tháng liền
    // kề trên lịch. Nhìn đúng tháng liền kề thì sau nghỉ hè — và ngay tháng
    // đầu năm học mới — nút "Chép tháng trước" thành vô dụng: tháng 8 không có
    // bản nào để chép. Lùi tối đa 12 tháng để không chép nhầm kế hoạch của một
    // năm học quá cũ; không tìm thấy thì lùi về tháng liền kề như cũ (kết quả
    // vẫn là "không có gì để chép", nhưng con số tuThang không nói dối).
    const lui12 = `${Number(thang.slice(0, 4)) - 1}${thang.slice(4)}`;
    const nguon = db.first('kehoachbe_ke',
      `SELECT k.thang AS thang FROM kehoachbe_ke k
        JOIN students s ON s.id = k.studentId
       WHERE s.classId = ? AND k.thang < ? AND k.thang >= ?
       ORDER BY k.thang DESC LIMIT 1`, [classId, thang, lui12]);
    const truoc = nguon ? nguon.thang : thangTruoc(thang);
    const chiTiepTuc = !!b.chiTiepTuc;
    // Chép theo MỘT chương trình (góp ý 06/10, mục 6): chỉ phần của tab đó.
    const ct = b.chuongTrinh === undefined || b.chuongTrinh === null ? null : chuoi(b.chuongTrinh, 20);
    if (ct !== null && !MA_CT.includes(ct)) return res.status(400).json({ error: 'Chương trình chưa hợp lệ' });
    if (ct && chanNeuKhongPhanCua(res, req.user, classId, ct)) return;
    const beChonChep = docBeChon(b, classId, req.user, res);
    if (beChonChep === undefined) return;   // đã trả lỗi

    // Môn cơ sở đang tắt thì không chép sang tháng mới (góp ý 18/11).
    const tatChep = tatCuaNhom(classId);
    const khaiChep = luaNhom.khaiCua(db, classId);
    // Bé đã lập Cambridge theo block (06/12): không chép phần Cambridge.
    const luaCoChep = luaCoLoTrinh(classId);
    const boQuaCamBlockChep = [];
    const luc = new Date().toISOString();
    let daChep = 0;
    let boQua = 0;
    const boQuaNgungHoSoChep = [];
    db.tx(() => {
      // Bé mà gia đình đã dừng phần hồ sơ học tập: bỏ qua, đếm riêng (Đ96).
      const dsChep = beCuaNhom(classId).filter(x => !beChonChep || beChonChep.has(x.id));
      const ngungChep = db.dsBeNgungHoSoHocTap(dsChep.map(x => x.id));
      for (const be of dsChep) {
        if (ngungChep.has(be.id)) { boQuaNgungHoSoChep.push(be.name); continue; }
        const cu = db.first('kehoachbe_ke',
          'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [be.id, truoc]);
        if (!cu) continue;
        const nay = db.first('kehoachbe_ke',
          'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [be.id, thang]);
        // Tháng đích đã có bản thì GIỮ NGUYÊN — bấm nhầm không được xoá cả
        // buổi soạn của cô. Theo chương trình: phần ĐÓ đã có nội dung hoặc
        // đang khoá thì giữ nguyên; phần trống thì chép vào.
        if (nay && !ct) { boQua += 1; continue; }
        if (nay && ct) {
          const tt = trangThaiCt(nay)[ct];
          if (tt.coNoiDung || (tt.trangThai !== 'nhap' && tt.trangThai !== 'tra-lai')) { boQua += 1; continue; }
        }

        // Phần bé không học ở tháng đích (nhà trẻ với Cambridge, 03/12) thì
        // không chép sang — bản tháng cũ vẫn nguyên.
        const ctBe = ctCuaLua(luaKhoCuaBe(be.dob, thang, khaiChep));
        let muc = mucCuaKe(cu.id).filter(m => ctBe.includes(chuongTrinhCuaGoc(m.gocLinhVuc)));
        if (ct) muc = muc.filter(m => chuongTrinhCuaGoc(m.gocLinhVuc) === ct);
        if (chiTiepTuc) muc = muc.filter(m => m.tiepTucThangSau);
        else muc = [...muc.filter(m => m.tiepTucThangSau), ...muc.filter(m => !m.tiepTucThangSau)];
        // Bài đã tích cũng chép sang, cùng luật: bài "Tiếp tục cùng con" lên
        // trước và mang nhãn ÔN TẬP — tháng sau làm lại thì không còn là học
        // mới nữa. Bài đã thấy con làm được thì chép nguyên nhãn cô chọn.
        const laTiep = (m) => m.ketQua === 'tiep-tuc' || m.tiepTucThangSau;
        let bai = baiCuaKe(cu.id).filter(m => m.gocLinhVuc && !tatChep.has(m.linhVucCon)   // bài đã gỡ khỏi danh mục thì thôi
          && ctBe.includes(chuongTrinhCuaGoc(m.gocLinhVuc)));
        if (ct) bai = bai.filter(m => chuongTrinhCuaGoc(m.gocLinhVuc) === ct);
        if (chiTiepTuc) bai = bai.filter(laTiep);
        else bai = [...bai.filter(laTiep), ...bai.filter(m => !laTiep(m))];
        if ((muc.some(m => laGocCam(m.gocLinhVuc)) || bai.some(m => laGocCam(m.gocLinhVuc))) && camTheoBlock(be, luaCoChep)) {
          boQuaCamBlockChep.push(be.name);
          muc = muc.filter(m => !laGocCam(m.gocLinhVuc));
          bai = bai.filter(m => !laGocCam(m.gocLinhVuc));
        }
        if (!muc.length && !bai.length) continue;

        let id = nay && nay.id;
        if (!nay) {
          id = db.nextId('khb');
          db.insert('kehoachbe_ke', {
            id, studentId: be.id, classId, thang, trangThai: 'nhap',
            coLap: req.user.id, lapLuc: luc, guiLuc: null,
            nguoiDuyet: null, duyetLuc: null, yKienDuyet: '', capNhatLuc: luc,
          });
        }
        if (ct) damBaoCt(db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [id]));
        for (const m of muc.slice(0, TOI_DA_MUC_MOI_BE)) {
          db.insert('kehoachbe_muc', {
            id: db.nextId('khm'), keId: id,
            gocLinhVuc: m.gocLinhVuc, noiDung: m.noiDung,
            // Kết quả và nhận xét KHÔNG chép sang: chúng nói về tháng trước.
            ketQua: '', nhanXet: '', tiepTucThangSau: 0, capNhatLuc: luc,
          });
        }
        for (const m of catTheoTran(bai)) {
          db.insert('kehoachbe_muc_bai', {
            id: db.nextId('khmb'), keId: id, baiHocId: m.baiHocId,
            nhan: laTiep(m) ? nhanTiepTuc(m) : nhanSangThangMoi(m.nhan, m.gocLinhVuc),
            ketQua: '', nhanXet: '', tiepTucThangSau: 0, capNhatLuc: luc,
          });
        }
        if (ct) {
          datCt(id, ct, { capNhatLuc: luc, coLap: req.user.id });
          db.update('kehoachbe_ke', id, { capNhatLuc: luc });
          dongBoKe(id);
        }
        daChep += 1;
      }
    });
    if (!daChep && boQuaCamBlockChep.length) return res.status(400).json({ error: LOI_CAM_BLOCK });
    db.audit(req.user.id, 'kehoachbe-chep-thang', classId, { thang, tuThang: truoc, daChep, soBeChon: beChonChep ? beChonChep.size : undefined });
    res.json({ ok: true, thang, tuThang: truoc, daChep, boQua, boQuaNgungHoSo: boQuaNgungHoSoChep, boQuaCamBlock: boQuaCamBlockChep });
  });

  // =========================================================================
  // GỬI DUYỆT · RÚT LẠI · DUYỆT
  // =========================================================================
  // GỬI DUYỆT — theo MỘT chương trình (góp ý 06/10, mục 6), hoặc cả bản như
  // app đời cũ (không gửi `chuongTrinh`): khi đó mọi phần có nội dung đang
  // nháp / bị gửi lại đều được gửi, đúng hành vi trước đợt này.
  app.post('/api/kehoachbe/gui-duyet', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const classId = chuoi(b.classId, 40);
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền với nhóm này' });
    }
    const thang = chuoi(b.thang, 7) || thangNay();
    const chiBe = chuoi(b.studentId, 40);
    const ct = b.chuongTrinh === undefined || b.chuongTrinh === null ? null : chuoi(b.chuongTrinh, 20);
    if (ct !== null && !MA_CT.includes(ct)) return res.status(400).json({ error: 'Chương trình chưa hợp lệ' });
    if (ct && chanNeuKhongPhanCua(res, req.user, classId, ct)) return;
    const beChonGui = docBeChon(b, classId, req.user, res);
    if (beChonGui === undefined) return;   // đã trả lỗi
    const dsCt = ct ? [ct] : MA_CT;

    const luc = new Date().toISOString();
    let daGui = 0;
    let trong = 0;
    // Bé không học phần đó tháng này (nhà trẻ với Cambridge, 03/12): phần nháp
    // cũ chỉ để đọc — không gửi, kể tên. Dữ liệu giữ nguyên; phần đã chờ duyệt
    // / đã duyệt từ trước không đụng.
    const boQuaKhongHoc = [];
    const khaiGui = luaNhom.khaiCua(db, classId);
    db.tx(() => {
      for (const be of beCuaNhom(classId)) {
        if (chiBe && be.id !== chiBe) continue;
        if (beChonGui && !beChonGui.has(be.id)) continue;
        const k = db.first('kehoachbe_ke',
          'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [be.id, thang]);
        if (!k) continue;
        const tt = trangThaiCt(k);
        const choGui = dsCt.filter(c => tt[c].trangThai === 'nhap' || tt[c].trangThai === 'tra-lai');
        const ctBe = ctCuaLua(luaKhoCuaBe(be.dob, thang, khaiGui));
        const guiDuoc = choGui.filter(c => ctBe.includes(c));
        if (choGui.some(c => !ctBe.includes(c) && tt[c].coNoiDung)) boQuaKhongHoc.push(be.name);
        if (!guiDuoc.length) continue;
        // Phần rỗng thì không gửi — quản lý mở ra thấy trang trắng.
        const coNoiDung = guiDuoc.filter(c => tt[c].coNoiDung);
        if (!coNoiDung.length) { trong += 1; continue; }
        damBaoCt(k);
        // NGƯỜI LẬP CỦA BẢN CHỜ DUYỆT = NGƯỜI BẤM GỬI (Đ264a, phiếu 1 ngày 01/12).
        // Trước đây giữ người LƯU ĐẦU TIÊN: quản lý đặt sẵn kế hoạch chung cho
        // cả nhóm, cô sửa rồi gửi, mà quản lý vẫn bị coi là người lập và không
        // duyệt được. Người gửi là người đứng tên nội dung đưa lên duyệt — luật
        // chống tự duyệt, tin "được duyệt / gửi lại" và huy hiệu "bị gửi lại"
        // đều đọc cột này.
        for (const c of coNoiDung) {
          datCt(k.id, c, { trangThai: 'cho-duyet', guiLuc: luc, capNhatLuc: luc, coLap: req.user.id });
        }
        db.update('kehoachbe_ke', k.id, { capNhatLuc: luc });
        dongBoKe(k.id);
        daGui += 1;
      }
    });
    db.audit(req.user.id, 'kehoachbe-gui-duyet', classId, { thang, daGui, chuongTrinh: ct || undefined });
    // BÁO QUẢN LÝ (Đ154). Gửi cả nhóm là một lượt bấm, nên báo MỘT tin cho cả
    // lượt chứ không phải mỗi bé một tin — quản lý không cần biết tên từng bé
    // để mở màn duyệt ra, mà 20 tiếng chuông liền nhau thì đúng là làm phiền.
    // Quản lý lập giúp rồi tự gửi cũng báo (Đ264a): chính họ không duyệt được
    // bản ấy, nên quản lý khác / ban giám hiệu phải biết — `tru` bỏ người gửi.
    if (daGui > 0) {
      const lop = db.findClass(classId);
      baoNhaTruongTheoNhom(classId, {
        loai: 'ke-hoach-gui', nguoiTao: req.user.id,
        tieuDe: 'Có kế hoạch của bé chờ duyệt',
        noiDung: `${tenNguoi(req.user.id) || 'Cô'} vừa gửi ${daGui} kế hoạch tháng ${thangSo(thang)}`
          + `${ct ? ` (${nhomCo.CHUONG_TRINH[ct]})` : ''}${lop ? ` của nhóm ${lop.name}` : ''}.`,
        hash: '#/kehoachbe/duyet',
        tru: req.user.id,
      });
    }
    res.json({ ok: true, daGui, trong, boQuaKhongHoc });
  });

  app.post('/api/kehoachbe/rut-lai', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [chuoi(b.id, 40)]);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }
    const ct = b.chuongTrinh === undefined || b.chuongTrinh === null ? null : chuoi(b.chuongTrinh, 20);
    if (ct !== null && !MA_CT.includes(ct)) return res.status(400).json({ error: 'Chương trình chưa hợp lệ' });
    if (ct && chanNeuKhongPhanCua(res, req.user, k.classId, ct)) return;
    const tt = trangThaiCt(k);
    const rut = (ct ? [ct] : MA_CT).filter(c => tt[c].trangThai === 'cho-duyet');
    if (!rut.length) {
      return res.status(400).json({ error: 'Chỉ rút lại được kế hoạch đang chờ duyệt' });
    }
    const luc = new Date().toISOString();
    db.tx(() => {
      damBaoCt(k);
      for (const c of rut) datCt(k.id, c, { trangThai: 'nhap', guiLuc: null, capNhatLuc: luc });
      db.update('kehoachbe_ke', k.id, { capNhatLuc: luc });
      dongBoKe(k.id);
    });
    db.audit(req.user.id, 'kehoachbe-rut-lai', k.studentId, { id: k.id, chuongTrinh: ct || undefined });
    res.json({ ok: true, id: k.id, trangThai: 'nhap', chuongTrinh: ct });
  });

  // DUYỆT — VIỆC CỦA QUẢN LÝ, KHÔNG PHẢI CỦA CÔ.
  //
  // Cùng luật với duyệt đơn nghỉ (Y2): người lập không phải người duyệt, nếu
  // không thì bước duyệt chỉ là một cái nút thừa.
  //
  // Nhận hai dạng: `ids` (mã kế hoạch — duyệt MỌI phần đang chờ của bản đó,
  // như trước) và `phan: [{ keId, chuongTrinh }]` (đúng một phần — góp ý
  // 06/10, mục 6). Trả lại BẮT BUỘC có lý do, và cô đã gửi được BÁO NGAY.
  app.post('/api/kehoachbe/duyet', requireRole('teacher', 'admin'), (req, res) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Kế hoạch do quản lý duyệt. Cô lập kế hoạch rồi bấm "Gửi duyệt" — '
          + 'người lập không duyệt kế hoạch của chính mình.',
      });
    }
    const b = req.body || {};
    const quyet = chuoi(b.quyetDinh, 20);
    if (quyet !== 'da-duyet' && quyet !== 'tra-lai') {
      return res.status(400).json({ error: 'Quyết định phải là duyệt hoặc trả lại' });
    }
    const yKien = chuoi(b.yKienDuyet, TOI_DA_NHAN_XET);
    // Trả lại mà không nói vì sao thì cô không biết phải sửa gì.
    if (quyet === 'tra-lai' && !yKien) {
      return res.status(400).json({ error: 'Trả lại thì ghi giúp cô một dòng vì sao nhé' });
    }

    const yeuCau = [];
    for (const id of (Array.isArray(b.ids) ? b.ids : [])) {
      const ma = chuoi(id, 40);
      if (ma) yeuCau.push({ keId: ma, ct: null });
    }
    for (const x of (Array.isArray(b.phan) ? b.phan : [])) {
      const ma = chuoi((x || {}).keId, 40);
      const c = chuoi((x || {}).chuongTrinh, 20);
      if (!ma || !MA_CT.includes(c)) return res.status(400).json({ error: 'Danh sách phần cần duyệt chưa hợp lệ' });
      yeuCau.push({ keId: ma, ct: c });
    }
    if (!yeuCau.length || yeuCau.length > TOI_DA_BE_MOT_LAN * MA_CT.length) {
      return res.status(400).json({ error: 'Danh sách kế hoạch cần duyệt chưa hợp lệ' });
    }

    const sach = [];
    for (const { keId, ct } of yeuCau) {
      const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [keId]);
      if (!k) return res.status(404).json({ error: 'Danh sách có kế hoạch không tồn tại' });
      if (!db.canAccessStudent(req.user, k.studentId)) {
        return res.status(403).json({ error: 'Có kế hoạch của bé ngoài phạm vi cơ sở mình' });
      }
      const tt = trangThaiCt(k);
      const phan = (ct ? [ct] : MA_CT).filter(c => tt[c].trangThai === 'cho-duyet');
      if (!phan.length) {
        return res.status(400).json({ error: 'Chỉ duyệt được kế hoạch đang chờ duyệt' });
      }
      // NGƯỜI LẬP KHÔNG DUYỆT KẾ HOẠCH CỦA CHÍNH MÌNH — với CẢ quản lý.
      //
      // Chốt vai ở đầu đường chỉ chặn được cô; một tài khoản quản trị tự lập
      // kế hoạch (đường lưu cho phép admin) rồi tự duyệt thì bước duyệt thành
      // cái nút thừa đúng như chú thích trên đã cảnh báo.
      //
      // "Người lập" là NGƯỜI GỬI DUYỆT bản này (Đ264a — xem `gui-duyet`), không
      // phải người lưu đầu tiên: quản lý đặt sẵn kế hoạch chung hay góp ý, đề
      // xuất sửa thì vẫn duyệt được bản cô đã sửa và gửi.
      for (const c of phan) {
        const nguoiLap = tt[c].coLap || k.coLap;
        if (nguoiLap === req.user.id) {
          const be = db.findStudent(k.studentId);
          return res.status(403).json({
            error: `Phần ${nhomCo.CHUONG_TRINH[c] || c} của bé ${be ? be.name : ''} do chính anh/chị`
              + ` (${tenNguoi(nguoiLap) || 'tài khoản này'}) gửi duyệt — nhờ một quản lý khác duyệt giúp.`,
          });
        }
        sach.push({ k, ct: c, coLap: tt[c].coLap || k.coLap });
      }
    }

    const luc = new Date().toISOString();
    db.tx(() => {
      const daDung = new Set();
      for (const { k, ct } of sach) {
        if (!daDung.has(k.id)) { damBaoCt(k); daDung.add(k.id); }
        datCt(k.id, ct, { trangThai: quyet, nguoiDuyet: req.user.id, duyetLuc: luc, yKienDuyet: yKien, capNhatLuc: luc });
      }
      for (const id of daDung) {
        db.update('kehoachbe_ke', id, { capNhatLuc: luc });
        dongBoKe(id);
      }
    });
    db.audit(req.user.id, 'kehoachbe-duyet', null, { quyetDinh: quyet, so: sach.length });

    // BÁO CÔ — mỗi người MỘT tin cho cả lượt, kể tên bé và chương trình.
    // Người nhận: cô đã gửi bản ấy, và các cô của nhóm cùng phụ trách đúng
    // phần đó (Đ264a: nhóm nhiều cô thì cô kia cũng cần biết phần đã duyệt
    // hay phải sửa). Cô phần khác — cô nước ngoài khi duyệt Montessori — không.
    const theoCo = new Map();
    const coCuaLop = new Map();
    for (const x of sach) {
      const be = db.findStudent(x.k.studentId);
      const nhan = new Set(x.coLap ? [x.coLap] : []);
      const lop = (be && be.classId) || x.k.classId;
      if (!coCuaLop.has(lop)) coCuaLop.set(lop, db.teachersOfClass(lop));
      for (const t of coCuaLop.get(lop)) {
        if (ctCuaCo(t, lop).includes(x.ct) && db.canAccessStudent(t, x.k.studentId)) nhan.add(t.id);
      }
      nhan.delete(req.user.id);
      for (const coId of nhan) {
        if (!theoCo.has(coId)) theoCo.set(coId, []);
        theoCo.get(coId).push(`${be ? be.name : 'một bé'} (${nhomCo.CHUONG_TRINH[x.ct] || x.ct}, tháng ${thangSo(x.k.thang)})`);
      }
    }
    for (const [coId, ds] of theoCo) {
      baoCo(coId, quyet === 'tra-lai'
        ? { loai: 'ke-hoach-tra-lai', nguoiTao: req.user.id, tieuDe: 'Kế hoạch của bé được gửi lại để sửa',
          noiDung: `${ds.join(', ')} — lý do: ${yKien}`.slice(0, 300), hash: '#/kehoachbe' }
        : { loai: 'ke-hoach-duyet', nguoiTao: req.user.id, tieuDe: 'Kế hoạch của bé đã được duyệt',
          noiDung: ds.join(', ').slice(0, 300), hash: '#/kehoachbe' });
    }
    if (quyet === 'da-duyet') baoGiaDinhDaDuyet(sach, req.user.id);
    res.json({ ok: true, quyetDinh: quyet, so: sach.length, daBaoCo: theoCo.size });
  });

  // MÀN DUYỆT THEO NGÀY / THÁNG / NĂM (góp ý 06/10, mục 6): mọi phần kế hoạch
  // gửi trong khoảng đó, trong phạm vi cơ sở của người xem, gom theo nhóm lớp
  // để duyệt từng bé hoặc cả nhóm một lần.
  app.get('/api/kehoachbe/cho-duyet', requireRole('teacher', 'admin'), (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Màn duyệt là của quản lý' });
    const ky = ['ngay', 'thang', 'nam'].includes(String(req.query.ky)) ? String(req.query.ky) : 'thang';
    const homNayVN = ngay.homNay();
    const moc = String(req.query.moc || '');
    const mau = { ngay: /^\d{4}-\d{2}-\d{2}$/, thang: THANG_RE, nam: /^\d{4}$/ }[ky];
    const mocDung = mau.test(moc) ? moc : (ky === 'ngay' ? homNayVN : ky === 'thang' ? homNayVN.slice(0, 7) : homNayVN.slice(0, 4));
    const tatCa = String(req.query.trangThai || '') === 'tat-ca';
    // Mốc gửi lưu bằng giờ quốc tế; so theo NGÀY VIỆT NAM.
    const ngayVN = (iso) => {
      const t = Date.parse(iso || '');
      return Number.isFinite(t) ? new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 10) : '';
    };
    const trongKy = (iso) => { const d = ngayVN(iso); return !!d && d.startsWith(mocDung); };
    // "Đang chờ duyệt": kỳ chỉ chặn TRÊN — mọi phần gửi tới hết kỳ đang xem mà
    // chưa ai duyệt. Cô gửi kế hoạch tháng sau vào cuối tháng là chuyện thường;
    // lọc đúng trong kỳ thì sang ngày 01 phần ấy biến khỏi màn duyệt (và số trên
    // tab), trong khi huy hiệu trang chủ vẫn đếm nó (Đ289, kehoachbe-1).
    const toiHetKy = (iso) => { const d = ngayVN(iso); return !!d && d.slice(0, mocDung.length) <= mocDung; };

    // Kế hoạch tháng nào thì thường gửi trong chính tháng đó hoặc sát trước —
    // chỉ quét các tháng kế hoạch quanh khoảng đang xem, không quét cả kho.
    // Phần đang chờ thì lấy hết, như huy hiệu trang chủ.
    const lechThang = (thang, n) => {
      const [y, m] = thang.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
    };
    const tu = ky === 'nam' ? `${Number(mocDung) - 1}-11` : lechThang(mocDung.slice(0, 7), -2);
    const den = ky === 'nam' ? `${Number(mocDung) + 1}-02` : lechThang(mocDung.slice(0, 7), 2);
    const ra = [];
    const keGoc = tatCa
      ? db.all('kehoachbe_ke',
        `SELECT * FROM kehoachbe_ke WHERE thang BETWEEN ? AND ?
            AND (guiLuc IS NOT NULL OR id IN (SELECT keId FROM kehoachbe_ke_ct WHERE guiLuc IS NOT NULL))`, [tu, den])
      : db.all('kehoachbe_ke', "SELECT * FROM kehoachbe_ke WHERE trangThai = 'cho-duyet'");
    // Quyền với từng bé, mỗi bé hỏi một lần dù có nhiều tháng kế hoạch.
    const duocXem = new Set([...new Set(keGoc.map(k => k.studentId))]
      .filter(id => db.canAccessStudent(req.user, id)));
    for (const k of keGoc) {
      if (!duocXem.has(k.studentId)) continue;
      const tt = trangThaiCt(k);
      for (const c of MA_CT) {
        const p = tt[c];
        if (!p.coNoiDung || !p.guiLuc) continue;
        if (!tatCa && p.trangThai !== 'cho-duyet') continue;
        if (tatCa && p.trangThai === 'nhap') continue;
        if (!(tatCa ? trongKy(p.guiLuc) : toiHetKy(p.guiLuc))) continue;
        ra.push({ k, ct: c, p });
      }
    }
    const be = new Map();
    const nhom = new Map();
    for (const { k, ct, p } of ra) {
      if (!be.has(k.studentId)) be.set(k.studentId, db.findStudent(k.studentId));
      const s = be.get(k.studentId);
      const cid = (s && s.classId) || k.classId;
      if (!nhom.has(cid)) {
        const lop = db.findClass(cid);
        nhom.set(cid, { classId: cid, tenNhom: lop ? lop.name : '', ds: [] });
      }
      const gocCt = gocCuaCt(ct);
      nhom.get(cid).ds.push({
        keId: k.id, studentId: k.studentId, hoTen: s ? s.name : '', thang: k.thang,
        chuongTrinh: ct, tenChuongTrinh: nhomCo.CHUONG_TRINH[ct] || ct,
        trangThai: p.trangThai, guiLuc: p.guiLuc, coLapTen: tenNguoi(p.coLap || k.coLap),
        laCuaToi: (p.coLap || k.coLap) === req.user.id,
        yKienDuyet: p.yKienDuyet, nguoiDuyetTen: tenNguoi(p.nguoiDuyet),
        baiHoc: baiCuaKe(k.id).filter(x => gocCt.includes(x.gocLinhVuc))
          .map(x => ({ ten: x.ten, gocLinhVuc: x.gocLinhVuc, linhVucCon: x.linhVucCon, nhan: x.nhan })),
        muc: mucCuaKe(k.id).filter(x => gocCt.includes(x.gocLinhVuc))
          .map(x => ({ gocLinhVuc: x.gocLinhVuc, noiDung: x.noiDung })),
      });
    }
    const dsNhom = [...nhom.values()].sort((a, b) => a.tenNhom.localeCompare(b.tenNhom, 'vi'));
    for (const n of dsNhom) n.ds.sort((a, b) => a.hoTen.localeCompare(b.hoTen, 'vi') || a.chuongTrinh.localeCompare(b.chuongTrinh));
    res.json({
      ky, moc: mocDung, trangThai: tatCa ? 'tat-ca' : 'cho-duyet',
      gocLinhVuc: GOC_LINH_VUC.map(([ma, ten]) => ({ ma, ten })),
      nhanBai: NHAN_BAI.map(([ma, ten]) => ({ ma, ten })),
      linhVucCon: linhVucConChoManHinh(),
      tong: ra.length, nhom: dsNhom,
    });
  });

  // =========================================================================
  // CUỐI THÁNG NHÌN LẠI
  // =========================================================================
  //
  // Ghi được cả trên bản ĐÃ DUYỆT — đó chính là việc của cuối tháng, và nó
  // không đụng tới nội dung kế hoạch đã được duyệt.
  app.put('/api/kehoachbe/nhin-lai', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [chuoi(b.id, 40)]);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }

    // ĐƯỜNG GHI THỨ CHÍN CỦA Đ96 — BỊ BỎ SÓT LẦN ĐẦU.
    //
    // Đ96 chốt tám đường ghi, nhưng quên đúng đường này. Mà "nhìn lại cuối
    // tháng" mới là chỗ cô xếp bé vào một trong năm mức phát triển và viết
    // nhận xét — tức là nội dung hồ sơ học tập theo nghĩa đúng nhất của nó.
    //
    // Gia đình gạt ô ①, màn của họ hứa "trường ngưng ghi mới ngay", màn quản
    // trị hứa "ngưng ghi quan sát, kế hoạch và báo cáo mới cho bé". Rồi cuối
    // tháng cô vẫn ghi được. Có nhật ký thao tác chứng minh trường đã nhận lời
    // rút, nên đây là chỗ khó giải thích nhất nếu có khiếu nại theo NĐ 13/2023.
    //
    // Chốt ở ĐÂY chứ không ở `gui-duyet`: gửi duyệt là thao tác trên CẢ NHÓM,
    // chặn nó là một bé làm cô không gửi được kế hoạch của mười chín bé còn
    // lại — đúng cái bẫy mà Đ96 đã tránh ở đường lưu cả nhóm.
    if (db.beNgungHoSoHocTap(k.studentId)) {
      return res.status(403).json({
        error: 'Gia đình bé này đã dừng phần hồ sơ học tập. Phần đã ghi vẫn giữ '
          + 'nguyên và cô xem lại được; chỉ ngưng ghi mới. Cô vẫn ghi nhật ký '
          + 'ngày và vẫn nhắn tin với gia đình như thường.',
      });
    }

    const sach = [];
    for (const m of (b.muc || [])) {
      const cu = db.first('kehoachbe_muc', 'SELECT * FROM kehoachbe_muc WHERE id = ?', [chuoi((m || {}).id, 40)]);
      if (!cu || cu.keId !== k.id) {
        return res.status(400).json({ error: 'Có mục không thuộc kế hoạch này' });
      }
      const kq = chuoi((m || {}).ketQua, 40);
      // "Việc khác" cũng nằm trong kế hoạch dạy → cùng thang bốn mức của
      // chương trình như bài trong kho (chủ dự án 09/12: không còn "Chưa quan
      // sát thấy"). Mã cũ ô đang mang sẵn vẫn lưu lại được.
      if (kq && !ndg.maHopLeCt(db, chuongTrinhCuaGoc(cu.gocLinhVuc), kq, () => cu.ketQua)) {
        return res.status(400).json({ error: 'Kết quả nhìn lại không hợp lệ' });
      }
      sach.push({
        id: cu.id,
        ketQua: kq,
        nhanXet: chuoi((m || {}).nhanXet, TOI_DA_NHAN_XET),
        tiepTucThangSau: (m || {}).tiepTucThangSau ? 1 : 0,
      });
    }
    // TỪNG BÀI ĐÃ TÍCH — hai mức, và chỉ hai giá trị ấy được nhận.
    // Cô nhìn lại đúng phần chương trình của mình (góp ý 06/10, mục 6–7).
    // Trường chưa khai vai thì cô phụ trách nhóm nhìn lại được cả ba như trước.
    const ctCua = ctCuaCo(req.user, k.classId);
    const ngoaiPhan = (goc) => !ctCua.includes(chuongTrinhCuaGoc(goc));
    for (const m of (b.muc || [])) {
      const cu = db.first('kehoachbe_muc', 'SELECT gocLinhVuc, keId FROM kehoachbe_muc WHERE id = ?', [chuoi((m || {}).id, 40)]);
      if (cu && cu.keId === k.id && ngoaiPhan(cu.gocLinhVuc)) {
        return res.status(403).json({ error: 'Có mục thuộc chương trình của cô khác — cô nhìn lại phần của mình nhé' });
      }
    }
    const sachBai = [];
    for (const m of (b.baiHoc || [])) {
      const cu = db.first('kehoachbe_muc_bai', 'SELECT * FROM kehoachbe_muc_bai WHERE id = ?', [chuoi((m || {}).id, 40)]);
      if (!cu || cu.keId !== k.id) {
        return res.status(400).json({ error: 'Có bài không thuộc kế hoạch này' });
      }
      const baiGoc = db.first('kehoachbe_baihoc', 'SELECT gocLinhVuc FROM kehoachbe_baihoc WHERE id = ?', [cu.baiHocId]);
      if (baiGoc && ngoaiPhan(baiGoc.gocLinhVuc)) {
        return res.status(403).json({ error: 'Có bài thuộc chương trình của cô khác — cô nhìn lại phần của mình nhé' });
      }
      // MỨC ĐỘ BẰNG CHỮ QUY ƯỚC + "TIẾP TỤC Ở THÁNG SAU" (góp ý 06/10, mục 7).
      // Màn đời mới gửi hai trường này; cột `ketQua` hai mức suy ra từ chúng
      // để gợi ý tháng sau và báo cáo học tập đọc đúng như trước: Đã vững /
      // Vượt trội = "đã thấy con làm được"; có chọn tiếp tục = "tiếp tục cùng con".
      const coMucDo = Object.prototype.hasOwnProperty.call(m || {}, 'mucDo')
        || Object.prototype.hasOwnProperty.call(m || {}, 'tiepTuc');
      const mucDo = chuoi((m || {}).mucDo, 40);
      // Thang của chương trình của bài (09/12, mục 9). Mã ngoài thang hay mức
      // đã ẩn chỉ nhận khi ô đang mang sẵn đúng mã ấy (bản cũ lưu lại được).
      const ctBai = chuongTrinhCuaGoc(baiGoc ? baiGoc.gocLinhVuc : '');
      if (mucDo && !ndg.maHopLeCt(db, ctBai, mucDo, () => mucDoCu(cu.id))) {
        return res.status(400).json({ error: 'Mức độ chưa hợp lệ — mức này có thể vừa được nhà trường ẩn, cô chọn mức khác nhé' });
      }
      const tiepTuc = chuoi((m || {}).tiepTuc, 20);
      if (tiepTuc && !MA_TIEP_TUC.includes(tiepTuc)) {
        return res.status(400).json({ error: 'Tiếp tục ở tháng sau chỉ có dạy mới, ôn tập hoặc mở rộng' });
      }
      let kl = chuoi((m || {}).ketQua, 20);
      if (coMucDo && !kl) kl = tiepTuc ? 'tiep-tuc' : (['da-vung', 'vuot-troi'].includes(mucDo) ? 'da-thay' : '');
      if (kl && !MA_KET_LUAN.includes(kl)) {
        return res.status(400).json({ error: 'Kết luận cho bài chỉ có hai lựa chọn: đã thấy con làm được, hoặc tiếp tục cùng con' });
      }
      // KHÔNG GỬI = KHÔNG ĐỤNG (vòng rà Đ232). Hai màn đời mới gửi MỌI bài của
      // phần, kể cả bài cô không chạm:
      //  • tab Kế hoạch của Hành trình không có ô ghi chú → thiếu `nhanXet` thì
      //    giữ ghi chú cũ, không xoá trắng (Báo cáo tháng đọc chính ghi chú ấy);
      //  • bài nhìn lại bằng kết luận hai mức ĐỜI CŨ (chưa có dòng mức độ) hiện
      //    trống ở ô chữ quy ước → hai ô trống thì giữ kết luận cũ và gợi ý tháng
      //    sau, chỉ suy ra lại khi cô thật sự chọn một mức.
      const coKhoa = (khoa) => Object.prototype.hasOwnProperty.call(m || {}, khoa);
      let giuKetLuanCu = false;
      if (coMucDo && !mucDo && !tiepTuc && !coKhoa('ketQua')) {
        let daCoMucDo = false;
        try {
          daCoMucDo = !!db.first('kehoachbe_bai_muc_do', 'SELECT mucBaiId FROM kehoachbe_bai_muc_do WHERE mucBaiId = ?', [cu.id]);
        } catch (_) { /* chưa có bảng */ }
        giuKetLuanCu = !daCoMucDo;
      }
      sachBai.push({
        id: cu.id,
        ketQua: giuKetLuanCu ? (cu.ketQua || '') : kl,
        nhanXet: coKhoa('nhanXet') ? chuoi((m || {}).nhanXet, TOI_DA_NHAN_XET) : (cu.nhanXet || ''),
        // "Tiếp tục cùng con" TỰ ĐỘNG là việc của tháng sau — cô không phải
        // tích thêm một ô nữa để nói cùng một điều.
        tiepTucThangSau: giuKetLuanCu ? (cu.tiepTucThangSau ? 1 : 0)
          : ((kl === 'tiep-tuc' || (m || {}).tiepTucThangSau || tiepTuc) ? 1 : 0),
        mucDo: coMucDo ? { mucDo, tiepTuc } : null,
      });
    }
    if (!sach.length && !sachBai.length) return res.status(400).json({ error: 'Chưa có mục nào để ghi' });

    const luc = new Date().toISOString();
    db.tx(() => {
      for (const m of sach) {
        db.update('kehoachbe_muc', m.id, {
          ketQua: m.ketQua, nhanXet: m.nhanXet,
          tiepTucThangSau: m.tiepTucThangSau, capNhatLuc: luc,
        });
      }
      for (const m of sachBai) {
        db.update('kehoachbe_muc_bai', m.id, {
          ketQua: m.ketQua, nhanXet: m.nhanXet,
          tiepTucThangSau: m.tiepTucThangSau, capNhatLuc: luc,
        });
        if (m.mucDo) ghiMucDo(m.id, m.mucDo.mucDo, m.mucDo.tiepTuc, req.user.id, luc);
      }
    });
    db.audit(req.user.id, 'kehoachbe-nhin-lai', k.studentId, { id: k.id, soMuc: sach.length, soBai: sachBai.length });
    res.json({ ok: true, ke: keCuaBe(k.studentId, k.thang) });
  });

  // =========================================================================
  // ĐỀ XUẤT SỬA KẾ HOẠCH ĐÃ DUYỆT
  // =========================================================================
  //
  // Nhà trường: "Khi có điều chỉnh khác lộ trình ban đầu thì có quyền đề xuất
  // sửa, ghi rõ lý do rồi quản lý mới phê duyệt."
  //
  // CÁCH ĐƠN GIẢN NHẤT ĐƯỢC CHỌN: quản lý duyệt đề xuất = MỞ LẠI kế hoạch cho
  // cô sửa (về 'nhap'), cô sửa xong gửi duyệt lại như thường. Không "áp nội
  // dung" tự động: đề xuất là văn bản mô tả, máy không đoán được cô muốn đổi ô
  // nào thành gì — và đoán sai ở đây là ghi vào kế hoạch một thứ không ai viết.
  // Dòng đề xuất nằm lại trong bảng làm vết: vì sao bản đã duyệt lại mở ra.
  //
  // GÓP Ý 18/11 — ĐỀ XUẤT MANG CẢ BẢN MỚI. Cô sửa thẳng trên danh sách đã duyệt
  // (Dạy mới → Ôn tập, bỏ bài, thêm bài, sửa "Việc khác") rồi gửi; bản ấy nằm ở
  // `kehoachbe_de_xuat_ban`. Quản lý đồng ý thì bản mới THAY bản đã duyệt
  // ngay, phần vẫn "đã duyệt" — không phải đoán gì, vì cô đã viết đúng từng ô.
  // Đề xuất chỉ có lời (app đời cũ) vẫn đi đường mở lại như trên.
  app.get('/api/kehoachbe/:id/de-xuat', requireRole('teacher', 'admin'), (req, res) => {
    const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }
    const ds = db.all('kehoachbe_de_xuat',
      'SELECT * FROM kehoachbe_de_xuat WHERE keId = ? ORDER BY taoLuc DESC LIMIT 50', [k.id])
      .map(d => ({ ...d, coDeXuatTen: tenNguoi(d.coDeXuat), nguoiDuyetTen: tenNguoi(d.nguoiDuyet) }));
    res.json({ keId: k.id, trangThai: k.trangThai, deXuat: ds });
  });

  app.post('/api/kehoachbe/:id/de-xuat', requireRole('teacher', 'admin'), (req, res) => {
    const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }
    // Đề xuất cho MỘT chương trình (góp ý 06/10, mục 6) — chỉ phần đó phải
    // đã duyệt; phần của cô khác đang chờ duyệt không cản cô này xin sửa.
    const ctDx = (req.body || {}).chuongTrinh === undefined || (req.body || {}).chuongTrinh === null
      ? null : chuoi(req.body.chuongTrinh, 20);
    if (ctDx !== null && !MA_CT.includes(ctDx)) return res.status(400).json({ error: 'Chương trình chưa hợp lệ' });
    if (ctDx && chanNeuKhongPhanCua(res, req.user, k.classId, ctDx)) return;
    const ttDx = ctDx ? trangThaiCt(k)[ctDx].trangThai : k.trangThai;
    if (ttDx !== 'da-duyet') {
      return res.status(400).json({
        error: ttDx === 'cho-duyet'
          ? 'Kế hoạch này đang chờ duyệt — cô bấm "Rút lại" để sửa, chưa cần đề xuất.'
          : 'Kế hoạch này chưa duyệt nên cô sửa thẳng được, không cần đề xuất.',
      });
    }
    if (db.beNgungHoSoHocTap(k.studentId)) {
      return res.status(403).json({ error: 'Gia đình bé này đã dừng phần hồ sơ học tập nên không ghi mới được.' });
    }
    const b = req.body || {};
    const lyDo = chuoi(b.lyDo, TOI_DA_LY_DO);
    // Lý do là thứ nhà trường đòi hỏi bằng lời: "ghi rõ lý do rồi quản lý mới
    // phê duyệt". Không có lý do thì quản lý không có gì để cân nhắc.
    if (!lyDo) return res.status(400).json({ error: 'Cô ghi rõ lý do muốn sửa nhé — quản lý đọc dòng này để quyết' });
    // Đang chờ thì chặn THEO PHẦN: đề xuất của chương trình khác không cản
    // cô này; đề xuất đời cũ (cả bản) và app đời cũ thì vẫn chặn cả bản.
    const dangCho = db.all('kehoachbe_de_xuat',
      "SELECT id FROM kehoachbe_de_xuat WHERE keId = ? AND trangThai = 'cho-duyet'", [k.id])
      .some(d => { const c = ctCuaDeXuat(d.id); return !ctDx || c === null || c === ctDx; });
    if (dangCho) return res.status(400).json({ error: 'Kế hoạch này đã có một đề xuất đang chờ quản lý xem' });

    // BẢN MỚI (tuỳ chọn). Kiểm như một lần lưu nháp của đúng phần đó: bài phải
    // thuộc chương trình, môn cơ sở đang tắt thì không thêm mới được.
    let ban = null;
    if (b.ban !== undefined && b.ban !== null) {
      if (!ctDx) return res.status(400).json({ error: 'Bản sửa cần ghi rõ phần chương trình nào' });
      const daTich = new Set(baiCuaKe(k.id).map(o => o.baiHocId));
      const beDx = db.findStudent(k.studentId) || {};
      const { ctBe, camBlock } = ctGhiThang(beDx, k.thang, luaNhom.khaiCua(db, k.classId), luaCoLoTrinh(k.classId));
      const bai = docBaiHoc(b.ban, res, ctDx, { tat: tatCuaNhom(k.classId), daTich, ctBe, tenBe: beDx.name || '', camBlock,
        nhanCu: nhanCuaKe(k.id) });
      if (bai === undefined) return;
      const muc = docMuc(b.ban, res, ctDx, { ctBe, mucCu: mucCuaKe(k.id), tenBe: beDx.name || '', camBlock });
      if (muc === undefined) return;
      if (!(bai || []).length && !muc.length) {
        return res.status(400).json({ error: 'Bản sửa cần còn ít nhất một bài hoặc một việc' });
      }
      ban = { baiHoc: bai || [], muc };
    }
    // Đề xuất mang bản mới mà không kèm lời: ghi tóm tắt thay đổi vào `noiDung`
    // — màn quản lý đời cũ đọc ô này.
    let noiDung = chuoi(b.noiDung, TOI_DA_DE_XUAT_NOI_DUNG);
    if (ban && !noiDung) {
      const tin = thongTinBai(ban.baiHoc.map(x => x.baiHocId));
      const gocCt = gocCuaCt(ctDx);
      const td = thayDoiBan(
        baiCuaKe(k.id).filter(x => gocCt.includes(x.gocLinhVuc)).map(x => ({ baiHocId: x.baiHocId, ten: x.ten, nhan: x.nhan })),
        ban.baiHoc.map(x => ({ ...x, ten: (tin.get(x.baiHocId) || {}).ten || TEN_BAI_DA_GO })));
      const tenNhan = (ma) => (NHAN_BAI.find(([m]) => m === ma) || [ma, ma])[1];
      noiDung = [
        td.them.length ? `Thêm: ${td.them.join(', ')}` : '',
        td.bo.length ? `Bỏ: ${td.bo.join(', ')}` : '',
        ...td.doiNhan.map(x => `${x.ten}: ${tenNhan(x.tu)} → ${tenNhan(x.sang)}`),
      ].filter(Boolean).join('\n').slice(0, TOI_DA_DE_XUAT_NOI_DUNG);
    }

    const luc = new Date().toISOString();
    const id = db.nextId('khdx');
    db.tx(() => {
      db.insert('kehoachbe_de_xuat', {
        id, keId: k.id, coDeXuat: req.user.id, lyDo,
        noiDung,
        trangThai: 'cho-duyet', nguoiDuyet: null, duyetLuc: null, yKien: '', taoLuc: luc,
      });
      if (ctDx) db.run('INSERT OR IGNORE INTO kehoachbe_de_xuat_ct (deXuatId, chuongTrinh) VALUES (?, ?)', [id, ctDx]);
      if (ban) {
        db.run(`INSERT INTO kehoachbe_de_xuat_ban (deXuatId, chuongTrinh, banJSON, banCuJSON, taoLuc)
                VALUES (?, ?, ?, '', ?)`, [id, ctDx, JSON.stringify(ban), luc]);
      }
    });
    db.audit(req.user.id, 'kehoachbe-de-xuat', k.studentId, { id, keId: k.id, coBan: !!ban || undefined });
    if (req.user.role !== 'admin') {
      const be = db.findStudent(k.studentId);
      baoNhaTruong(k.studentId, {
        loai: 'de-xuat', nguoiTao: req.user.id,
        tieuDe: 'Có đề xuất sửa kế hoạch chờ duyệt',
        noiDung: `${tenNguoi(req.user.id) || 'Cô'} xin sửa kế hoạch của ${be ? be.name : 'một bé'}: ${lyDo}`,
        hash: '#/kehoachbe',
        tru: req.user.id,
      });
    }
    res.status(201).json({ ok: true, deXuat: deXuatCuaKe(k.id) });
  });

  app.post('/api/kehoachbe/de-xuat/:id/duyet', requireRole('teacher', 'admin'), (req, res) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Đề xuất sửa do quản lý duyệt. Cô gửi đề xuất rồi chờ quản lý xem nhé.' });
    }
    const d = db.first('kehoachbe_de_xuat', 'SELECT * FROM kehoachbe_de_xuat WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!d) return res.status(404).json({ error: 'Không tìm thấy đề xuất này' });
    const k = db.first('kehoachbe_ke', 'SELECT * FROM kehoachbe_ke WHERE id = ?', [d.keId]);
    if (!k) return res.status(404).json({ error: 'Kế hoạch của đề xuất này không còn' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Kế hoạch của bé ngoài phạm vi cơ sở mình' });
    }
    if (d.trangThai !== 'cho-duyet') return res.status(400).json({ error: 'Đề xuất này đã được xem rồi' });
    // Cùng luật với duyệt kế hoạch: người đề xuất không tự duyệt đề xuất của mình.
    if (d.coDeXuat === req.user.id) {
      return res.status(403).json({ error: 'Đề xuất này do chính tài khoản của anh/chị gửi — nhờ một quản lý khác duyệt giúp' });
    }
    const b = req.body || {};
    const quyet = chuoi(b.quyetDinh, 20);
    if (quyet !== 'da-duyet' && quyet !== 'tu-choi') {
      return res.status(400).json({ error: 'Quyết định phải là duyệt hoặc từ chối' });
    }
    const yKien = chuoi(b.yKien, TOI_DA_NHAN_XET);
    if (quyet === 'tu-choi' && !yKien) {
      return res.status(400).json({ error: 'Từ chối thì ghi giúp cô một dòng vì sao nhé' });
    }
    // Đề xuất mang bản mới: kiểm TRƯỚC giao dịch — phần đó vẫn "đã duyệt", và
    // mọi bài trong bản vẫn còn trong kho. Lệch thì không ghi dòng nào.
    const ban = quyet === 'da-duyet' ? banCuaDeXuat(d.id) : null;
    if (ban) {
      const tt = trangThaiCt(k)[ban.chuongTrinh];
      if (!tt || tt.trangThai !== 'da-duyet') {
        return res.status(400).json({ error: 'Phần này đã đổi trạng thái, cô gửi lại đề xuất nhé' });
      }
      if (ban.baiHoc.some(x => !db.first('kehoachbe_baihoc', 'SELECT id FROM kehoachbe_baihoc WHERE id = ?', [x.baiHocId]))) {
        return res.status(400).json({ error: 'Có bài học trong bản sửa không còn trong danh mục — cô gửi lại đề xuất nhé' });
      }
      // Bản sửa phần Cambridge gửi từ trước khi bé chuyển sang lập theo block
      // (06/12): còn bài / việc Cambridge MỚI thì không thay vào kế hoạch tháng.
      const beDx = db.findStudent(k.studentId);
      if (ban.chuongTrinh === 'nuoc-ngoai' && beDx && camTheoBlock(beDx, luaCoLoTrinh(k.classId))) {
        const daTich = new Set(baiCuaKe(k.id).map(o => o.baiHocId));
        const mucCu = mucCuaKe(k.id);
        if (ban.baiHoc.some(x => !daTich.has(x.baiHocId))
          || ban.muc.some(m => !mucCu.some(o => o.gocLinhVuc === m.gocLinhVuc && o.noiDung === m.noiDung))) {
          return res.status(400).json({
            error: 'Bản sửa này thêm mục Cambridge mới, mà Cambridge của bé nay lập theo block — anh/chị từ chối đề xuất và nhờ cô lập ở kế hoạch theo block nhé.',
          });
        }
      }
    }
    const luc = new Date().toISOString();
    db.tx(() => {
      db.update('kehoachbe_de_xuat', d.id, { trangThai: quyet, nguoiDuyet: req.user.id, duyetLuc: luc, yKien });
      if (ban) {
        // BẢN MỚI THAY BẢN ĐÃ DUYỆT. Chụp bản cũ trước (kèm mức độ đã nhìn
        // lại) — bài bị bỏ thì dòng của nó đi, nhưng vết còn ở đây. Bài còn
        // giữ: `ghiBaiHoc` mang phần nhìn lại theo bài, kể cả khi đổi nhãn.
        const ct = ban.chuongTrinh;
        const gocCt = gocCuaCt(ct);
        damBaoCt(k);
        db.run('UPDATE kehoachbe_de_xuat_ban SET banCuJSON = ? WHERE deXuatId = ?', [JSON.stringify({
          baiHoc: baiCuaKe(k.id).filter(x => gocCt.includes(x.gocLinhVuc)).map(x => ({
            baiHocId: x.baiHocId, ten: x.ten, nhan: x.nhan, mucDo: x.mucDo, tiepTuc: x.tiepTuc,
            ketQua: x.ketQua, nhanXet: x.nhanXet,
          })),
          muc: mucCuaKe(k.id).filter(x => gocCt.includes(x.gocLinhVuc)).map(x => ({
            gocLinhVuc: x.gocLinhVuc, noiDung: x.noiDung, ketQua: x.ketQua, nhanXet: x.nhanXet,
          })),
        }), d.id]);
        ghiMucCt(k.id, gocCt, ban.muc, luc);
        ghiBaiHoc(k.id, ban.baiHoc, luc, ct);
        datCt(k.id, ct, { nguoiDuyet: req.user.id, duyetLuc: luc, capNhatLuc: luc });
        db.update('kehoachbe_ke', k.id, { capNhatLuc: luc });
        dongBoKe(k.id);
        return;
      }
      // DUYỆT = MỞ LẠI. Kế hoạch về tay cô ở trạng thái 'nhap'; chữ ký duyệt cũ
      // không còn hiệu lực với bản sắp sửa, nên xoá mốc gửi để cô gửi lại từ đầu.
      //
      // Đề xuất cho một chương trình thì chỉ mở lại phần đó. Đề xuất cũ (cả
      // bản) trên một bản đã tách theo chương trình: mở lại mọi phần đã duyệt.
      if (quyet === 'da-duyet') {
        let ctMo = null;
        try {
          const r = db.first('kehoachbe_de_xuat_ct', 'SELECT chuongTrinh FROM kehoachbe_de_xuat_ct WHERE deXuatId = ?', [d.id]);
          ctMo = r ? r.chuongTrinh : null;
        } catch (_) { ctMo = null; }
        if (ctMo || dongCt(k.id).size) {
          damBaoCt(k);
          const tt = trangThaiCt(k);
          for (const c of (ctMo ? [ctMo] : MA_CT)) {
            if (tt[c].trangThai === 'da-duyet') datCt(k.id, c, { trangThai: 'nhap', guiLuc: null, capNhatLuc: luc });
          }
          db.update('kehoachbe_ke', k.id, { capNhatLuc: luc });
          dongBoKe(k.id);
        } else if (k.trangThai === 'da-duyet') {
          db.update('kehoachbe_ke', k.id, { trangThai: 'nhap', guiLuc: null, capNhatLuc: luc });
        }
      }
    });
    {
      const be = db.findStudent(k.studentId);
      baoCo(d.coDeXuat, quyet === 'da-duyet'
        ? { loai: 'de-xuat-quyet', studentId: k.studentId, nguoiTao: req.user.id, tieuDe: 'Đề xuất sửa kế hoạch đã được đồng ý',
          noiDung: ban ? `Kế hoạch của ${be ? be.name : 'bé'}: bản sửa đã thay bản đã duyệt.`
            : `Kế hoạch của ${be ? be.name : 'bé'} đã mở lại cho cô sửa.`,
          hash: '#/kehoachbe' }
        : { loai: 'de-xuat-quyet', studentId: k.studentId, nguoiTao: req.user.id, tieuDe: 'Đề xuất sửa kế hoạch chưa được đồng ý', noiDung: `${be ? be.name : 'Bé'}: ${yKien}`.slice(0, 300), hash: '#/kehoachbe' });
    }
    db.audit(req.user.id, 'kehoachbe-duyet-de-xuat', k.studentId, { id: d.id, keId: k.id, quyetDinh: quyet, thayBan: !!ban || undefined });
    res.json({ ok: true, quyetDinh: quyet, thayBan: !!ban, deXuat: deXuatCuaKe(k.id), ke: keCuaBe(k.studentId, k.thang) });
  });

  // =========================================================================
  // MÔN CAMBRIDGE THEO CƠ SỞ (góp ý 18/11)
  // =========================================================================
  //
  // Nhà trường: một cơ sở chỉ dạy tiếng Anh — hiệu trưởng tắt hai môn còn lại
  // (Maths, Let's Explore) trong kho bài của cơ sở đó. Chỉ ban giám hiệu đổi
  // được (cùng nếp cài đặt nhắn tin ở routes/messages.js); hiệu trưởng đã khoá
  // vào một cơ sở thì chỉ đổi được cơ sở của mình.
  //
  // Tắt là ẨN KHỎI KHO KHI LẬP MỚI: không bài nào trong kho bị đụng, kế hoạch
  // đã lập giữ nguyên — bài đã tích từ trước vẫn hiện cho cô, quản lý, gia đình.
  const laBanGiamHieu = (u) => !!u && u.role === 'admin'
    && (db.chucVu(u) === null || db.chucVu(u) === 'hieu-truong');
  function monCoSo(campusId) {
    return { id: campusId, tat: MON_TAT_DUOC.filter(m => tatCuaCoSo(campusId).has(m)) };
  }

  app.get('/api/kehoachbe/mon-co-so', requireRole('admin'), (req, res) => {
    if (!laBanGiamHieu(req.user)) return res.status(403).json({ error: 'Chỉ ban giám hiệu mới đổi được môn dạy của từng cơ sở' });
    res.json({
      monTatDuoc: MON_TAT_DUOC.map(ma => ({ ma, ten: (LINH_VUC_CON.find(([m]) => m === ma) || [ma, ma])[1] })),
      coSo: db.campuses().filter(c => db.canAccessCampus(req.user, c.id))
        .map(c => ({ ...monCoSo(c.id), name: c.name })),
    });
  });

  app.put('/api/kehoachbe/mon-co-so', requireRole('admin'), (req, res) => {
    if (!laBanGiamHieu(req.user)) return res.status(403).json({ error: 'Chỉ ban giám hiệu mới đổi được môn dạy của từng cơ sở' });
    const b = req.body || {};
    const campusId = chuoi(b.campusId, 40);
    const linhVucCon = chuoi(b.linhVucCon, 40);
    if (!MON_TAT_DUOC.includes(linhVucCon)) {
      return res.status(400).json({ error: "Chỉ tắt được Maths hoặc Let's Explore" });
    }
    if (typeof b.tat !== 'boolean') return res.status(400).json({ error: 'Chưa rõ muốn tắt hay bật lại' });
    if (!db.campuses().some(c => c.id === campusId)) return res.status(400).json({ error: 'Không tìm thấy cơ sở này' });
    if (!db.canAccessCampus(req.user, campusId)) {
      return res.status(403).json({ error: 'Cơ sở này ngoài phạm vi của anh/chị' });
    }
    if (b.tat) {
      db.run(`INSERT OR IGNORE INTO kehoachbe_tat_mon_coso (campusId, linhVucCon, nguoiTat, tatLuc)
              VALUES (?, ?, ?, ?)`, [campusId, linhVucCon, req.user.id, new Date().toISOString()]);
    } else {
      // Bỏ dòng CẤU HÌNH, không phải dữ liệu của bé: bật lại là kho như cũ.
      db.run('DELETE FROM kehoachbe_tat_mon_coso WHERE campusId = ? AND linhVucCon = ?', [campusId, linhVucCon]);
    }
    db.audit(req.user.id, 'kehoachbe-mon-co-so', campusId, { linhVucCon, tat: b.tat });
    res.json({ ok: true, coSo: monCoSo(campusId) });
  });
  // =========================================================================
  // KẾ HOẠCH CAMBRIDGE THEO BLOCK (Đ276)
  // =========================================================================
  //
  // Chủ dự án 04/12: "riêng phần Cambridge sẽ k xây dựng kế hoạch theo tháng
  // mà sẽ xây dựng theo block, vì mục tiêu yêu cầu đầu ra sẽ được thể hiện sau
  // mỗi block" — và "bắt buộc đủ": kế hoạch block của bé luôn có MỌI mục tiêu
  // đang dùng của các tuần thuộc block trong lộ trình, cô không bỏ được. Cô ghi
  // lời nhắn, gửi duyệt, cuối block nhìn lại từng mục tiêu kèm việc làm tiếp.
  //
  // Tập mục tiêu SỐNG trước khi duyệt (văn phòng sửa lộ trình là kế hoạch đổi
  // theo), CHỤP lúc duyệt (`chupBan`), sau đó chỉ THÊM (`noiBanSauSuaLoTrinh`):
  // văn phòng xếp thêm mục vào tuần của block chưa qua thì mục đó vào bản đã
  // duyệt; bỏ một mục thì bản đã duyệt vẫn giữ — gia đình không thấy mục biến
  // mất, nhìn lại đã ghi không mồ côi, lịch sử năm trước đứng yên.
  //
  // Mã mục tiêu (2Mn.01…) chỉ đi qua các đường này — vai cô và văn phòng.
  // Gia đình đọc bản đã duyệt ở Hành trình học tập, không có mã, không có nhìn
  // lại (lớp 2). Không đường nào ở đây ghi vào bảng của kế hoạch tháng.
  const LOI_CHUA_LICH = 'Nhóm chưa có lịch Cambridge theo block — văn phòng hoặc cô Cambridge đặt ngày bắt đầu Block 1 trước nhé';
  const LOI_NHA_TRE_CAM = 'Nhóm nhà trẻ không học Cambridge';
  const LOI_CHUA_RO_LUA = 'Bé chưa có ngày sinh nên chưa rõ lứa Cambridge — văn phòng chọn lứa ở "Lịch riêng" của bé trước nhé';
  const LOI_NGUNG_HO_SO = 'Gia đình bé này đã dừng phần hồ sơ học tập. Phần đã ghi vẫn giữ '
    + 'nguyên và cô xem lại được; chỉ ngưng ghi mới. Cô vẫn ghi nhật ký '
    + 'ngày và vẫn nhắn tin với gia đình như thường.';
  const TOI_DA_GHI_CHU_BLOCK = 1000;
  const TOI_DA_MUC_NHIN_LAI = 300;
  const TIEP_TUC_BLOCK = [['cung-co', 'Củng cố ở block sau'], ['mo-rong', 'Mở rộng ở block sau']];
  const MA_TIEP_TUC_BLOCK = TIEP_TUC_BLOCK.map(x => x[0]);
  const ngayNgan = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');

  function lichNhom(classId) {
    if (!classId) return null;
    return db.first('kehoachbe_block_lich', 'SELECT * FROM kehoachbe_block_lich WHERE classId = ?', [classId]) || null;
  }
  function lichRiengCua(studentId, classId) {
    return db.first('kehoachbe_block_lich_be',
      'SELECT * FROM kehoachbe_block_lich_be WHERE studentId = ? AND classId = ? AND active = 1', [studentId, classId || '']) || null;
  }
  // Ngày riêng từng block (09/12, mục 6) của lịch nhóm (`studentId` '') hoặc
  // lịch riêng của một bé. Bảng chưa có (máy cũ khởi động lỗi giữa chừng) thì
  // như chưa chỉnh block nào.
  function mocCua(classId, studentId) {
    try {
      return new Map(db.all('kehoachbe_block_lich_moc',
        'SELECT soBlock, tuNgay, denNgay FROM kehoachbe_block_lich_moc WHERE classId = ? AND studentId = ? AND active = 1',
        [classId || '', studentId || '']).map(r => [r.soBlock, { tuNgay: r.tuNgay, denNgay: r.denNgay }]));
    } catch (_) { return new Map(); }
  }
  const dsMoc = (moc) => [...moc].sort((a, b) => a[0] - b[0]).map(([soBlock, x]) => ({ soBlock, ...x }));
  // Thay bộ mốc: dòng cũ không còn → active = 0 (giữ làm vết). Bên gọi bọc giao dịch.
  function ghiMoc(classId, studentId, moc, nguoiDat, luc) {
    db.run('UPDATE kehoachbe_block_lich_moc SET active = 0, nguoiDat = ?, capNhatLuc = ? WHERE classId = ? AND studentId = ? AND active = 1',
      [nguoiDat, luc, classId, studentId]);
    for (const [soBlock, x] of moc) {
      db.run(`INSERT INTO kehoachbe_block_lich_moc (classId, studentId, soBlock, tuNgay, denNgay, active, nguoiDat, capNhatLuc)
              VALUES (?, ?, ?, ?, ?, 1, ?, ?)
              ON CONFLICT (classId, studentId, soBlock) DO UPDATE SET tuNgay = excluded.tuNgay, denNgay = excluded.denNgay,
                active = 1, nguoiDat = excluded.nguoiDat, capNhatLuc = excluded.capNhatLuc`,
      [classId, studentId, soBlock, x.tuNgay, x.denNgay, nguoiDat, luc]);
    }
  }
  // Mốc của đúng lịch đang áp cho bé: lịch riêng có ngày thì mốc riêng của bé,
  // không thì mốc của nhóm.
  const mocHieuLuc = (be, hl) => (hl ? mocCua(be.classId, hl.nguon === 'rieng' ? be.id : '') : null);

  // Đặt lịch nhóm / lịch riêng: văn phòng – quản lý, hoặc cô giữ phần Cambridge
  // của nhóm (cô nước ngoài là người biết nhịp dạy). Hàm này KHÔNG hỏi quyền
  // xem dữ liệu — bên gọi đã hỏi quyền với nhóm / với bé trước.
  function quyenDatLich(user, classId) {
    return user.role === 'admin' || ctCuaCo(user, classId).includes('nuoc-ngoai');
  }

  // LỨA CAMBRIDGE CỦA BÉ: văn phòng chọn ở lịch riêng thì theo đó; không thì
  // theo tuổi tại ngày bắt đầu Block 1 của nhóm (mốc năm học) — tính MỘT lần
  // cho cả năm, nên bé qua sinh nhật giữa năm không nhảy làn giữa chừng. Nhóm
  // khai nhà trẻ / bé dưới 3 tuổi: không học Cambridge. Thiếu ngày sinh: chưa
  // rõ lứa — màn hình mời văn phòng chọn, không lỗi.
  function luaCambridgeCuaBe(be, lich, rieng) {
    const khai = luaNhom.khaiCua(db, be.classId);
    let lua;
    if (khai === 'nha-tre') lua = '0-3';
    else if (rieng && rieng.lua) lua = rieng.lua;
    else {
      const moc = (lich && lich.ngayBatDau) || (rieng && rieng.ngayBatDau) || ngay.homNay();
      lua = luaKhoCuaBe(be.dob, moc.slice(0, 7), khai);
    }
    return { lua: LUA_MAU_GIAO.includes(lua) ? lua : '', khongHoc: lua === '0-3', chuaRoLua: !lua };
  }

  // CAMBRIDGE NAY LẬP THEO BLOCK — KẾ HOẠCH THÁNG KHÔNG NHẬN MỤC CAMBRIDGE MỚI
  // (chủ dự án 06/12, Đ277). Bản app cũ còn trong điện thoại vẫn có lối lập
  // Cambridge theo tháng. Bé thuộc lứa đã nạp lộ trình — cùng khoá `loTrinh`
  // mà màn hình dùng để chuyển tab Cambridge sang kế hoạch block — thì mọi
  // đường ghi kế hoạch tháng chặn THÊM MỚI phần Cambridge; mục đã có giữ
  // nguyên (cùng luật "chỉ chặn thêm mới" của nhà trẻ, 03/12). Lứa chưa nạp lộ
  // trình thì như cũ.
  const LOI_CAM_BLOCK = 'Cambridge nay lập theo block nên không thêm mục Cambridge mới vào kế hoạch tháng được. '
    + 'Cô lập ở kế hoạch theo block — chưa thấy thì mở lại app để cập nhật bản mới.';
  // Lứa đã có lộ trình Cambridge ở cơ sở của nhóm — tính MỘT lần mỗi yêu cầu.
  const luaCoLoTrinh = (classId) => new Set(loTrinhChoKe(tatCuaNhom(classId)).map(l => l.lua));
  const laGocCam = (goc) => chuongTrinhCuaGoc(goc) === 'nuoc-ngoai';
  function camTheoBlock(be, luaCo) {
    if (!luaCo.size) return false;
    try {
      const l = luaCambridgeCuaBe(be, lichNhom(be.classId), lichRiengCua(be.id, be.classId));
      return !!l.lua && luaCo.has(l.lua);
    } catch (_) { return false; }   // bảng lịch chưa có (máy cũ): như trước
  }
  // Chương trình kế hoạch THÁNG của bé nhận mục MỚI: theo lứa (nhà trẻ không
  // có Cambridge), bỏ Cambridge khi bé đã lập theo block.
  function ctGhiThang(be, thang, khai, luaCo) {
    const ct = ctCuaLua(luaKhoCuaBe(be.dob, thang, khai));
    const camBlock = camTheoBlock(be, luaCo);
    return { ctBe: camBlock ? ct.filter(c => c !== 'nuoc-ngoai') : ct, camBlock };
  }
  // Số block của lứa = block lớn nhất trong các làn của lứa đó (cả nhóm: mọi
  // làn); chưa nạp lộ trình thì 6 như Cambridge.
  function soBlockToiDaCua(bo, lua) {
    let n = 0;
    for (const t of bo.tuan) if (!lua || t.lua === lua) n = Math.max(n, bo.block.get(t.id) || 0);
    return n || SO_BLOCK_MAC_DINH;
  }
  // Mọi thứ về block của một bé — tính ở MỘT chỗ.
  function blockCuaBe(be, bo, homNay = ngay.homNay()) {
    const lich = lichNhom(be.classId);
    const rieng = lichRiengCua(be.id, be.classId);
    const l = luaCambridgeCuaBe(be, lich, rieng);
    const soBlockToiDa = soBlockToiDaCua(bo, l.lua);
    const hl = lichHieuLuc(lich, rieng);
    const cacBlock = l.lua ? cacBlockCua(hl, soBlockToiDa, homNay, mocHieuLuc(be, hl)) : [];
    return { lich, rieng, ...l, namHoc: namHocTheoLich(db.findClass(be.classId), lich, rieng, homNay), soBlockToiDa, hl, cacBlock,
      hienTai: cacBlock.find(b => b.hienTai) || null };
  }
  // Chỉ năm học của bé (không cần lộ trình) — cho huy hiệu, màn duyệt, nối bản.
  const namHocCuaBe = (be) => namHocTheoLich(db.findClass(be.classId), lichNhom(be.classId),
    lichRiengCua(be.id, be.classId), ngay.homNay());
  // Giữ các kế hoạch thuộc năm học HIỆN TẠI của bé — kế hoạch năm trước là
  // lịch sử, không còn việc gì chờ ai.
  function chiNamNay(ds) {
    const nho = new Map();
    return ds.filter(k => {
      if (!nho.has(k.studentId)) {
        const be = db.findStudent(k.studentId);
        nho.set(k.studentId, be ? namHocCuaBe(be) : null);
      }
      return nho.get(k.studentId) === k.namHoc;
    });
  }

  const keBlockCua = (studentId, namHoc, lua, soBlock) => db.first('kehoachbe_block_kh',
    'SELECT * FROM kehoachbe_block_kh WHERE studentId = ? AND namHoc = ? AND lua = ? AND soBlock = ?',
    [studentId, namHoc, lua, soBlock]) || null;
  const timKeBlock = (id) => db.first('kehoachbe_block_kh', 'SELECT * FROM kehoachbe_block_kh WHERE id = ?', [chuoi(id, 40)]) || null;
  const nhinLaiCua = (keId) => db.all('kehoachbe_block_nhin_lai',
    'SELECT * FROM kehoachbe_block_nhin_lai WHERE keBlockId = ? ORDER BY rowid', [keId]);
  const coNhinLai = (r) => !!(r.mucDo || r.tiepTuc || r.nhanXet);

  // TẬP MỤC TIÊU SỐNG của một block (thuần đọc, từ một lần `boLoTrinh()`):
  // tuần đang dùng của ba làn (bỏ môn cơ sở đang tắt) có block hiệu lực =
  // soBlock, theo thứ tự → liên kết đang dùng → mục tiêu đang dùng. Mục "Chưa
  // xếp tuần" tự vắng vì không có liên kết nào. Mục lặp nhiều tuần hiện ở mỗi
  // tuần như lộ trình.
  function mucTieuBlock(bo, lua, soBlock, tat) {
    const mt = new Map(bo.mucTieu.map(m => [m.baiHocId, m]));
    const mon = [];
    const ids = new Set();
    const lienKet = [];
    for (const [con, tenMon] of MON_LO_TRINH) {
      if (tat && tat.has(con)) continue;
      const tuanLan = bo.tuan.filter(t => t.lua === lua && t.linhVucCon === con);
      const m = { linhVucCon: con, ten: tenMon, chuaNap: !tuanLan.length, tuan: [] };
      for (const t of tuanLan) {
        if (bo.block.get(t.id) !== soBlock) continue;
        const nhan = nhanTuan(t);
        const muc = [];
        for (const l of bo.lienKet.get(t.id) || []) {
          const x = mt.get(l.baiHocId);
          if (!x) continue;
          muc.push({ baiHocId: l.baiHocId, ma: x.ma, ten: x.ten, loai: l.loai });
          ids.add(l.baiHocId);
          lienKet.push({ tuanId: t.id, baiHocId: l.baiHocId, linhVucCon: con, tenMon, nhanTuan: nhan,
            thuTuTuan: t.thuTu, loai: l.loai, thuTu: l.thuTu });
        }
        m.tuan.push({ id: t.id, nhan, laCungCo: bo.cungCo.has(t.id), muc });
      }
      mon.push(m);
    }
    return { mon, ids, lienKet };
  }
  // Nhiều bé cùng lứa, cùng block, cùng cơ sở thì cùng một tập — tính một lần.
  function boTapSong(bo) {
    const nho = new Map();
    return (lua, soBlock, classId) => {
      const tat = tatCuaNhom(classId);
      const khoa = `${lua}|${soBlock}|${[...tat].sort().join(',')}`;
      if (!nho.has(khoa)) nho.set(khoa, mucTieuBlock(bo, lua, soBlock, tat));
      return nho.get(khoa);
    };
  }

  // Bản đã duyệt: chỉ THÊM liên kết còn thiếu; liên kết đã tắt ở lần duyệt
  // trước mà nay lộ trình có lại thì bật lại. Bên gọi bọc giao dịch.
  function themVaoBan(keId, lienKet, luc) {
    for (const l of lienKet) {
      const moi = db.run(`INSERT OR IGNORE INTO kehoachbe_block_ban
        (keBlockId, tuanId, baiHocId, linhVucCon, tenMon, nhanTuan, thuTuTuan, loai, thuTu, active, capNhatLuc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [keId, l.tuanId, l.baiHocId, l.linhVucCon, l.tenMon, l.nhanTuan, l.thuTuTuan, l.loai, l.thuTu, luc]).changes;
      if (!moi) {
        db.run('UPDATE kehoachbe_block_ban SET active = 1, capNhatLuc = ? WHERE keBlockId = ? AND tuanId = ? AND baiHocId = ? AND active = 0',
          [luc, keId, l.tuanId, l.baiHocId]);
      }
    }
  }
  // CHỤP LÚC DUYỆT (cùng giao dịch với lần duyệt): mọi liên kết sống vào bản;
  // dòng của lần duyệt trước (sau "Mở lại") không còn trong lộ trình và chưa
  // có nhìn lại thì tắt — "Mở lại + duyệt lại" là cách gỡ một mục xếp nhầm.
  function chupBan(ke, song, luc) {
    themVaoBan(ke.id, song.lienKet, luc);
    const conSong = new Set(song.lienKet.map(l => `${l.tuanId}|${l.baiHocId}`));
    const daNhin = new Set(nhinLaiCua(ke.id).filter(coNhinLai).map(r => r.baiHocId));
    for (const r of db.all('kehoachbe_block_ban',
      'SELECT tuanId, baiHocId FROM kehoachbe_block_ban WHERE keBlockId = ? AND active = 1', [ke.id])) {
      if (conSong.has(`${r.tuanId}|${r.baiHocId}`) || daNhin.has(r.baiHocId)) continue;
      db.run('UPDATE kehoachbe_block_ban SET active = 0, capNhatLuc = ? WHERE keBlockId = ? AND tuanId = ? AND baiHocId = ?',
        [luc, ke.id, r.tuanId, r.baiHocId]);
    }
  }
  // Gọi cuối mỗi đường ghi lộ trình thành công: kế hoạch ĐÃ DUYỆT của lứa đó mà
  // block chưa qua nhận thêm liên kết sống còn thiếu ("phân vào tuần thì vào
  // kế hoạch của bé và phụ huynh thấy"). Kế hoạch năm học trước của bé thì
  // thôi — lịch sử đứng yên. Lộ trình đã ghi xong trước đó, nên hỏng
  // ở đây không làm hỏng lượt sửa của văn phòng — ghi ra nhật ký máy chủ, lần
  // sửa lộ trình sau nối lại đủ.
  function noiBanSauSuaLoTrinh(lua) {
    try {
      const ds = chiNamNay(db.all('kehoachbe_block_kh',
        `SELECT id, studentId, namHoc, lua, soBlock, classId FROM kehoachbe_block_kh
          WHERE lua = ? AND trangThai = 'da-duyet' AND (denNgay = '' OR denNgay >= ?)`, [lua, ngay.homNay()]));
      if (!ds.length) return;
      const song = boTapSong(boLoTrinh());
      const luc = new Date().toISOString();
      db.tx(() => { for (const k of ds) themVaoBan(k.id, song(k.lua, k.soBlock, k.classId).lienKet, luc); });
    } catch (err) {
      console.error('[kehoachbe] chưa nối được mục mới của lộ trình vào kế hoạch Cambridge theo block đã duyệt:', err.message);
    }
  }

  // Đổi lịch nhóm / lịch riêng: khoảng ngày của kế hoạch chưa qua theo lịch
  // mới. Chỉ hai cột ngày — không đổi gì khác. Bên gọi bọc giao dịch.
  function capNhatNgayKe(dsBe, bo) {
    const homNay = ngay.homNay();
    for (const be of dsBe) {
      const info = blockCuaBe(be, bo, homNay);
      for (const k of db.all('kehoachbe_block_kh',
        "SELECT id, soBlock, tuNgay, denNgay FROM kehoachbe_block_kh WHERE studentId = ? AND namHoc = ? AND (denNgay = '' OR denNgay >= ?)",
        [be.id, info.namHoc, homNay])) {
        const x = info.cacBlock.find(c => c.soBlock === k.soBlock);
        if (x && (x.tuNgay !== k.tuNgay || x.denNgay !== k.denNgay)) {
          db.run('UPDATE kehoachbe_block_kh SET tuNgay = ?, denNgay = ? WHERE id = ?', [x.tuNgay, x.denNgay, k.id]);
        }
      }
    }
  }

  function banCuaKe(keId) {
    return db.all('kehoachbe_block_ban',
      `SELECT bn.*, b.ten AS ten, m.ma AS ma FROM kehoachbe_block_ban bn
         LEFT JOIN kehoachbe_baihoc b ON b.id = bn.baiHocId
         LEFT JOIN kehoachbe_lotrinh_muctieu m ON m.baiHocId = bn.baiHocId
        WHERE bn.keBlockId = ? AND bn.active = 1 ORDER BY bn.thuTuTuan, bn.thuTu, bn.rowid`, [keId]);
  }
  // Kế hoạch đã duyệt đọc bản chụp: nhãn tuần, tên môn chụp lúc duyệt; câu
  // và mã đọc từ kho (văn phòng sửa câu thì mọi nơi thấy câu mới).
  function monTuBan(ban, song, bo) {
    const mon = song.mon.map(m => ({ linhVucCon: m.linhVucCon, ten: m.ten, chuaNap: m.chuaNap, tuan: [] }));
    for (const r of ban) {
      let m = mon.find(x => x.linhVucCon === r.linhVucCon);
      if (!m) mon.push(m = { linhVucCon: r.linhVucCon, ten: r.tenMon || tenConCua(r.linhVucCon), chuaNap: false, tuan: [] });
      let t = m.tuan.find(x => x.id === r.tuanId);
      if (!t) m.tuan.push(t = { id: r.tuanId, nhan: r.nhanTuan, laCungCo: bo.cungCo.has(r.tuanId), muc: [] });
      t.muc.push({ baiHocId: r.baiHocId, ma: r.ma || '', ten: r.ten || TEN_BAI_DA_GO, loai: r.loai });
    }
    return mon;
  }
  function blockChoManHinh(mon, soBlock, tuNgay, denNgay) {
    const tatCa = new Set();
    const monRa = mon.map(m => {
      const ids = new Set();
      for (const t of m.tuan) for (const x of t.muc) { ids.add(x.baiHocId); tatCa.add(x.baiHocId); }
      return { linhVucCon: m.linhVucCon, ten: m.ten, soMucTieu: ids.size, chuaNap: m.chuaNap, tuan: m.tuan };
    });
    return { soBlock, tuNgay, denNgay, soMucTieu: tatCa.size, mon: monRa };
  }
  function keChoManHinh(k) {
    if (!k) return null;
    return {
      id: k.id, trangThai: k.trangThai, ghiChu: k.ghiChu, oLop: k.oLop, oNha: k.oNha,
      coLapTen: tenNguoi(k.coLap), guiLuc: k.guiLuc || null, nguoiDuyetTen: tenNguoi(k.nguoiDuyet),
      duyetLuc: k.duyetLuc || null, yKienDuyet: k.yKienDuyet || '', capNhatLuc: k.capNhatLuc || null,
      daChup: !!db.count('SELECT COUNT(*) AS n FROM kehoachbe_block_ban WHERE keBlockId = ?', [k.id]),
    };
  }
  // Tập nhìn lại = bản đã duyệt (hoặc tập sống nếu chưa duyệt) ∪ mục đã có
  // dòng nhìn lại.
  function tapNhinLai(k, bo, daCo) {
    const ids = new Set(daCo);
    if (docBan(k)) for (const r of banCuaKe(k.id)) ids.add(r.baiHocId);
    else for (const id of mucTieuBlock(bo, k.lua, k.soBlock, tatCuaNhom(k.classId)).ids) ids.add(id);
    return ids;
  }
  // Kế hoạch đã có bản chụp mà block đã qua là LỊCH SỬ: mở lại rồi duyệt lại
  // chỉ đổi lời nhắn — không chụp lại theo lộ trình hôm nay, không tính lại
  // khoảng ngày theo lịch hôm nay.
  function laLichSu(k) {
    return !!k && !!k.denNgay && k.denNgay < ngay.homNay()
      && !!db.count('SELECT COUNT(*) AS n FROM kehoachbe_block_ban WHERE keBlockId = ?', [k.id]);
  }
  // Kế hoạch đọc từ bản chụp: đã duyệt, hoặc là lịch sử ở bất kỳ trạng thái
  // nào (mở lại rồi đang soạn / chờ duyệt) — lần duyệt sau cũng không chụp lại,
  // nên đọc lộ trình hôm nay là cô thấy và nhìn lại những mục không thuộc kế
  // hoạch.
  function docBan(k) {
    return !!k && (k.trangThai === 'da-duyet' || laLichSu(k));
  }
  function khoangCua(info, soBlock, k) {
    if (laLichSu(k)) return { tuNgay: k.tuNgay, denNgay: k.denNgay };
    const x = info.cacBlock.find(c => c.soBlock === soBlock);
    if (x) return { tuNgay: x.tuNgay, denNgay: x.denNgay };
    return { tuNgay: k ? k.tuNgay : '', denNgay: k ? k.denNgay : '' };
  }
  function chanNeuKeBlockKhoa(res, k) {
    if (!k || k.trangThai === 'nhap' || k.trangThai === 'tra-lai') return false;
    res.status(400).json({
      error: k.trangThai === 'cho-duyet'
        ? 'Kế hoạch này đã gửi quản lý duyệt nên đang khoá. Cô bấm "Rút lại" nếu muốn sửa tiếp.'
        : 'Kế hoạch block này đã được duyệt nên lời nhắn khoá lại. Phần nhìn lại cuối block thì cô vẫn ghi được.',
    });
    return true;
  }
  function docSoBlock(v, res, info) {
    const n = Number(v);
    if (v === '' || v === null || !Number.isInteger(n) || n < 1 || n > info.soBlockToiDa) {
      res.status(400).json({ error: `Block chỉ từ 1 đến ${info.soBlockToiDa}` });
      return null;
    }
    return n;
  }
  // Kiểm chung của các đường SOẠN cho một bé. Trả { be, info } hoặc null khi đã
  // trả lỗi.
  function beDeSoanBlock(req, res, studentId, bo) {
    const be = db.findStudent(chuoi(studentId, 40));
    if (!be) { res.status(404).json({ error: 'Không tìm thấy bé này' }); return null; }
    if (!db.canAccessStudent(req.user, be.id)) {
      res.status(403).json({ error: 'Không có quyền soạn kế hoạch cho bé này' });
      return null;
    }
    if (chanNeuKhongPhanCua(res, req.user, be.classId, 'nuoc-ngoai')) return null;
    if (db.beNgungHoSoHocTap(be.id)) { res.status(403).json({ error: LOI_NGUNG_HO_SO }); return null; }
    const info = blockCuaBe(be, bo);
    if (info.khongHoc) { res.status(400).json({ error: LOI_NHA_TRE_CAM }); return null; }
    if (info.chuaRoLua) { res.status(400).json({ error: LOI_CHUA_RO_LUA }); return null; }
    return { be, info };
  }

  // Một hàng bé ở thẻ lịch của nhóm.
  function dongBeLich(be, bo, homNay) {
    const info = blockCuaBe(be, bo, homNay);
    const ke = info.lua && info.hienTai ? keBlockCua(be.id, info.namHoc, info.lua, info.hienTai.soBlock) : null;
    const r = info.rieng;
    return {
      studentId: be.id, hoTen: be.name, avatar: be.avatar, lua: info.lua, tenLua: info.lua ? tenLuaDu(info.lua) : '',
      khongHoc: info.khongHoc, chuaRoLua: info.chuaRoLua,
      rieng: r ? { blockBatDau: r.blockBatDau, ngayBatDau: r.ngayBatDau, lua: r.lua, lyDo: r.lyDo,
        ngayRieng: r.ngayBatDau ? dsMoc(mocCua(be.classId, be.id)) : [] } : null,
      soBlockToiDa: info.soBlockToiDa,
      blockHienTai: info.hienTai ? { soBlock: info.hienTai.soBlock, tuNgay: info.hienTai.tuNgay, denNgay: info.hienTai.denNgay } : null,
      ke: ke ? { id: ke.id, trangThai: ke.trangThai } : null,
    };
  }
  function lichNhomChoManHinh(user, classId) {
    const lop = db.findClass(classId);
    const laNhaTre = luaNhom.khaiCua(db, classId) === 'nha-tre';
    const bo = boLoTrinh();
    const lich = lichNhom(classId);
    const soBlockToiDa = soBlockToiDaCua(bo, '');
    const homNay = ngay.homNay();
    const moc = mocCua(classId, '');
    return {
      classId, tenNhom: lop ? lop.name : '', laNhaTre,
      duocDat: !laNhaTre && quyenDatLich(user, classId),
      duocDatLua: !laNhaTre && user.role === 'admin',
      lich: lich ? { ngayBatDau: lich.ngayBatDau, soTuanBlock: lich.soTuanBlock, nguoiDatTen: tenNguoi(lich.nguoiDat),
        capNhatLuc: lich.capNhatLuc || lich.datLuc || null } : null,
      soBlockToiDa,
      cacBlock: cacBlockCua(lichHieuLuc(lich, null), soBlockToiDa, homNay, moc),
      // Block đã đặt ngày riêng (09/12, mục 6) — khoá thêm, app cũ bỏ qua.
      ngayRieng: dsMoc(moc),
      be: beCuaNhom(classId).map(b => dongBeLich(b, bo, homNay)),
    };
  }

  // Báo gia đình khi kế hoạch block được duyệt — MỘT lần cho mỗi kế hoạch (cột
  // `baoGiaDinhLuc`): "Mở lại" rồi duyệt lại không làm chuông nhà kêu lại.
  // Chỉ báo sự kiện (tên bé, block, khoảng ngày) — không chép mục tiêu, không
  // chép ý kiến duyệt. Hành trình tắt thì gia đình không có chỗ đọc, không báo.
  // Block đã qua thì thôi.
  function baoGiaDinhBlock(dsKe, nguoiTao) {
    try {
      if (!modules.dangBat('kehoachbe') || !modules.dangBat('hanhtrinh')) return;
      const homNay = ngay.homNay();
      const luc = new Date().toISOString();
      for (const id of dsKe) {
        const k = timKeBlock(id);
        if (!k || k.trangThai !== 'da-duyet' || (k.denNgay && k.denNgay < homNay)) continue;
        if (!db.run('UPDATE kehoachbe_block_kh SET baoGiaDinhLuc = ? WHERE id = ? AND baoGiaDinhLuc IS NULL', [luc, k.id]).changes) continue;
        const be = db.findStudent(k.studentId);
        if (!be) continue;
        tbb.gui({
          studentId: k.studentId, loai: 'ke-hoach', nguoiTao,
          tieuDe: `Kế hoạch Cambridge Block ${k.soBlock} của ${be.name} đã được duyệt`,
          noiDung: (k.tuNgay ? `Từ ${ngayNgan(k.tuNgay)} đến ${ngayNgan(k.denNgay)}. ` : '')
            + 'Mở Hành trình học tập để xem những mục tiêu cô cùng con làm ở lớp trong block này.',
          hash: `#/hanhtrinh/${k.studentId}`,
        });
      }
    } catch (_) { /* tin gia đình là việc phụ — duyệt đã xong */ }
  }

  // LỊCH CỦA NHÓM, kèm block đang học của từng bé.
  app.get('/api/kehoachbe/block/lich', requireRole('teacher', 'admin'), (req, res) => {
    const classId = chuoi(req.query.classId, 40) || (nhomCuaToi(req.user)[0] || {}).id || '';
    if (!classId || !db.findClass(classId)) return res.status(404).json({ error: 'Không tìm thấy nhóm lớp' });
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Không có quyền xem kế hoạch của nhóm này' });
    }
    damBaoCungCo();
    res.json(lichNhomChoManHinh(req.user, classId));
  });

  app.put('/api/kehoachbe/block/lich', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const classId = chuoi(b.classId, 40);
    if (!classId || !db.findClass(classId)) return res.status(404).json({ error: 'Không tìm thấy nhóm lớp' });
    if (!db.canAccessClass(req.user, classId)) return res.status(403).json({ error: 'Không có quyền với nhóm này' });
    if (!quyenDatLich(req.user, classId)) {
      return res.status(403).json({ error: 'Lịch Cambridge theo block do văn phòng / quản lý hoặc cô Cambridge của nhóm đặt' });
    }
    if (luaNhom.khaiCua(db, classId) === 'nha-tre') return res.status(400).json({ error: LOI_NHA_TRE_CAM });
    const ngayBatDau = chuoi(b.ngayBatDau, 10);
    if (!ngayHopLe(ngayBatDau)) return res.status(400).json({ error: 'Ngày bắt đầu cần dạng ngày, ví dụ 2026-09-07' });
    const cu = lichNhom(classId);
    const soTuan = b.soTuanBlock === undefined || b.soTuanBlock === null || b.soTuanBlock === ''
      ? (cu ? cu.soTuanBlock : SO_TUAN_BLOCK_MAC_DINH) : Number(b.soTuanBlock);
    if (!Number.isInteger(soTuan) || soTuan < SO_TUAN_BLOCK_IT_NHAT || soTuan > SO_TUAN_BLOCK_NHIEU_NHAT) {
      return res.status(400).json({ error: `Mỗi block từ ${SO_TUAN_BLOCK_IT_NHAT} đến ${SO_TUAN_BLOCK_NHIEU_NHAT} tuần` });
    }
    damBaoCungCo();
    const bo = boLoTrinh();
    // NGÀY TỪNG BLOCK (09/12, mục 6). Gửi `cacBlock` = thay bộ ngày riêng của
    // nhóm (mảng rỗng = về mặc định); không gửi (app cũ) = giữ ngày riêng đã
    // đặt, và lịch mới phải còn khớp với chúng.
    const hl = { nguon: 'nhom', blockBatDau: 1, ngayBatDau, soTuanBlock: soTuan };
    const soBlockToiDa = soBlockToiDaCua(bo, '');
    const coMoc = coTruong(b, 'cacBlock');
    let moc;
    if (coMoc) {
      const r = docMocBlock(b.cacBlock, hl, soBlockToiDa);
      if (r.loi) return res.status(400).json({ error: r.loi });
      moc = r.moc;
    } else moc = mocCua(classId, '');
    const loiDay = loiDayBlock(cacBlockCua(hl, soBlockToiDa, ngay.homNay(), moc));
    if (loiDay) {
      return res.status(400).json({ error: coMoc ? loiDay : `${loiDay} — nhóm có block đã đặt ngày riêng, sửa ngày từng block ở "Sửa lịch"` });
    }
    const luc = new Date().toISOString();
    db.tx(() => {
      if (cu) {
        db.update('kehoachbe_block_lich', classId, { ngayBatDau, soTuanBlock: soTuan, nguoiDat: req.user.id, capNhatLuc: luc }, 'classId');
      } else {
        db.insert('kehoachbe_block_lich', { classId, ngayBatDau, soTuanBlock: soTuan, nguoiDat: req.user.id, datLuc: luc, capNhatLuc: luc });
      }
      if (coMoc) ghiMoc(classId, '', moc, req.user.id, luc);
      capNhatNgayKe(beCuaNhom(classId), bo);
    });
    db.audit(req.user.id, 'kehoachbe-dat-lich-block', classId,
      { ngayBatDau, soTuanBlock: soTuan, ...(coMoc ? { ngayRieng: dsMoc(moc) } : {}) });
    res.json(lichNhomChoManHinh(req.user, classId));
  });

  // LỊCH RIÊNG CỦA MỘT BÉ: "đang học Block n từ ngày …", lứa (chỉ văn phòng /
  // quản lý — đổi làn chương trình), lý do. `boRieng` = về lịch của nhóm
  // (active = 0, dòng giữ lại làm vết).
  app.put('/api/kehoachbe/block/lich-be', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const be = db.findStudent(chuoi(b.studentId, 40));
    if (!be) return res.status(404).json({ error: 'Không tìm thấy bé này' });
    if (!db.canAccessStudent(req.user, be.id) || !db.canAccessClass(req.user, be.classId)) {
      return res.status(403).json({ error: 'Không có quyền với bé này' });
    }
    if (!quyenDatLich(req.user, be.classId)) {
      return res.status(403).json({ error: 'Lịch Cambridge theo block do văn phòng / quản lý hoặc cô Cambridge của nhóm đặt' });
    }
    if (luaNhom.khaiCua(db, be.classId) === 'nha-tre') return res.status(400).json({ error: LOI_NHA_TRE_CAM });
    damBaoCungCo();
    const bo = boLoTrinh();
    const luc = new Date().toISOString();
    const cu = lichRiengCua(be.id, be.classId);
    if (b.boRieng === true) {
      if (cu) {
        db.tx(() => {
          db.run('UPDATE kehoachbe_block_lich_be SET active = 0, nguoiDat = ?, capNhatLuc = ? WHERE studentId = ? AND classId = ?',
            [req.user.id, luc, be.id, be.classId]);
          // Ngày riêng từng block của lịch riêng thôi áp theo (giữ làm vết).
          ghiMoc(be.classId, be.id, new Map(), req.user.id, luc);
          capNhatNgayKe([be], bo);
        });
        db.audit(req.user.id, 'kehoachbe-lich-rieng-be', be.id, { boRieng: true });
      }
      return res.json({ ok: true, be: dongBeLich(be, bo, ngay.homNay()) });
    }
    if (b.lua !== undefined && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Lứa Cambridge của bé do văn phòng / quản lý chọn' });
    }
    const goc = cu || { blockBatDau: 1, ngayBatDau: '', lua: '', lyDo: '' };
    const lua = b.lua === undefined ? goc.lua : chuoi(b.lua, 10);
    if (lua && !LUA_MAU_GIAO.includes(lua)) return res.status(400).json({ error: 'Lứa Cambridge chỉ có 3–4, 4–5 hoặc 5–6 tuổi' });
    const ngayBatDau = b.ngayBatDau === undefined ? goc.ngayBatDau : chuoi(b.ngayBatDau, 10);
    if (ngayBatDau && !ngayHopLe(ngayBatDau)) return res.status(400).json({ error: 'Ngày bắt đầu cần dạng ngày, ví dụ 2026-09-07' });
    const lyDo = b.lyDo === undefined ? goc.lyDo : chuoi(b.lyDo, TOI_DA_LY_DO);
    let blockBatDau;
    if (ngayBatDau) {
      const toiDa = soBlockToiDaCua(bo, lua || blockCuaBe(be, bo).lua);
      blockBatDau = b.blockBatDau === undefined ? goc.blockBatDau : Number(b.blockBatDau);
      if (!Number.isInteger(blockBatDau) || blockBatDau < 1 || blockBatDau > toiDa) {
        return res.status(400).json({ error: `Block chỉ từ 1 đến ${toiDa}` });
      }
    } else {
      // Không có "từ ngày …" thì bé theo khoảng ngày và block của nhóm — ô
      // "Bé đang học" không có nghĩa gì. Chỉ báo khi lượt lưu không đổi được gì
      // khác (lứa, lý do, bỏ ngày): lưu vào là cô tưởng đã sửa mà màn hình
      // không đổi. Màn cũ trong điện thoại luôn gửi kèm ô này, nên chọn lứa
      // với ngày trống vẫn phải lưu được.
      const coDoi = lua !== goc.lua || lyDo !== goc.lyDo || ngayBatDau !== goc.ngayBatDau;
      if (coTruong(b, 'blockBatDau') && !coDoi) return res.status(400).json({ error: 'Chọn ngày bé bắt đầu block này' });
      blockBatDau = 1;
    }
    // NGÀY TỪNG BLOCK của lịch riêng (09/12, mục 6) — cùng luật lịch nhóm.
    // Không có "từ ngày …" thì bé theo ngày của nhóm: không có ngày riêng.
    const coMoc = coTruong(b, 'cacBlock');
    let moc = new Map();
    if (ngayBatDau) {
      const lich = lichNhom(be.classId);
      const hl = { nguon: 'rieng', blockBatDau, ngayBatDau, soTuanBlock: lich ? lich.soTuanBlock : SO_TUAN_BLOCK_MAC_DINH };
      const toiDa = soBlockToiDaCua(bo, lua || blockCuaBe(be, bo).lua);
      if (coMoc) {
        const r = docMocBlock(b.cacBlock, hl, toiDa);
        if (r.loi) return res.status(400).json({ error: r.loi });
        moc = r.moc;
      } else moc = mocCua(be.classId, be.id);
      const loiDay = loiDayBlock(cacBlockCua(hl, toiDa, ngay.homNay(), moc));
      if (loiDay) {
        return res.status(400).json({ error: coMoc ? loiDay : `${loiDay} — bé có block đã đặt ngày riêng, sửa ngày từng block ở "Lịch riêng"` });
      }
    } else if (coMoc && Array.isArray(b.cacBlock) && b.cacBlock.length) {
      return res.status(400).json({ error: 'Chọn ngày bé bắt đầu block trước rồi mới sửa ngày từng block' });
    }
    db.tx(() => {
      db.run(`INSERT INTO kehoachbe_block_lich_be
                (studentId, classId, blockBatDau, ngayBatDau, lua, lyDo, active, nguoiDat, datLuc, capNhatLuc)
              VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
              ON CONFLICT (studentId, classId) DO UPDATE SET blockBatDau = excluded.blockBatDau,
                ngayBatDau = excluded.ngayBatDau, lua = excluded.lua, lyDo = excluded.lyDo, active = 1,
                nguoiDat = excluded.nguoiDat, capNhatLuc = excluded.capNhatLuc`,
      [be.id, be.classId, blockBatDau, ngayBatDau, lua, lyDo, req.user.id, luc, luc]);
      if (coMoc || !ngayBatDau) ghiMoc(be.classId, be.id, moc, req.user.id, luc);
      capNhatNgayKe([be], bo);
    });
    db.audit(req.user.id, 'kehoachbe-lich-rieng-be', be.id,
      { blockBatDau, ngayBatDau: ngayBatDau || undefined, lua: lua || undefined, ...(coMoc ? { ngayRieng: dsMoc(moc) } : {}) });
    res.json({ ok: true, be: dongBeLich(be, bo, ngay.homNay()) });
  });

  // KẾ HOẠCH BLOCK CỦA MỘT BÉ. `soBlock` thiếu = block đang học.
  app.get('/api/kehoachbe/block', requireRole('teacher', 'admin'), (req, res) => {
    const be = db.findStudent(chuoi(req.query.studentId, 40));
    if (!be) return res.status(404).json({ error: 'Không tìm thấy bé này' });
    if (!db.canAccessStudent(req.user, be.id)) {
      return res.status(403).json({ error: 'Không có quyền xem kế hoạch của bé này' });
    }
    damBaoCungCo();
    const bo = boLoTrinh();
    const info = blockCuaBe(be, bo);
    let soBlock = info.hienTai ? info.hienTai.soBlock : 1;
    if (req.query.soBlock !== undefined && req.query.soBlock !== '') {
      soBlock = docSoBlock(req.query.soBlock, res, info);
      if (soBlock === null) return;
    }
    // `cacKe`: mọi kế hoạch đã lập (cả năm học trước — lịch sử); kế hoạch của
    // từng block là của năm học này.
    const cacKe = db.all('kehoachbe_block_kh',
      'SELECT * FROM kehoachbe_block_kh WHERE studentId = ? ORDER BY namHoc, lua, soBlock', [be.id]);
    const keCuaLan = new Map(cacKe.filter(k => k.namHoc === info.namHoc && k.lua === info.lua).map(k => [k.soBlock, k]));
    const ke = info.lua ? keCuaLan.get(soBlock) || null : null;
    const ngungHoSo = db.beNgungHoSoHocTap(be.id);
    let block = null;
    const nhinLai = {};
    const roiLoTrinh = [];
    let tuBlockTruoc = [];
    if (info.lua) {
      const song = mucTieuBlock(bo, info.lua, soBlock, tatCuaNhom(be.classId));
      const { tuNgay, denNgay } = khoangCua(info, soBlock, ke);
      const coBan = docBan(ke);
      const ban = coBan ? banCuaKe(ke.id) : [];
      block = blockChoManHinh(coBan ? monTuBan(ban, song, bo) : song.mon, soBlock, tuNgay, denNgay);
      // Mục của bản đã duyệt mà lộ trình chung đã bỏ — vẫn giữ trong kế hoạch.
      for (const r of ban) {
        if (song.ids.has(r.baiHocId) || roiLoTrinh.some(x => x.baiHocId === r.baiHocId)) continue;
        roiLoTrinh.push({ baiHocId: r.baiHocId, ma: r.ma || '', ten: r.ten || TEN_BAI_DA_GO, linhVucCon: r.linhVucCon });
      }
      if (ke) for (const r of nhinLaiCua(ke.id)) nhinLai[r.baiHocId] = { mucDo: r.mucDo, tiepTuc: r.tiepTuc, nhanXet: r.nhanXet };
      const truoc = keCuaLan.get(soBlock - 1);
      if (truoc) {
        tuBlockTruoc = db.all('kehoachbe_block_nhin_lai',
          `SELECT n.baiHocId, n.tiepTuc, b.ten AS ten FROM kehoachbe_block_nhin_lai n
             LEFT JOIN kehoachbe_baihoc b ON b.id = n.baiHocId
            WHERE n.keBlockId = ? AND n.tiepTuc <> '' ORDER BY n.rowid`, [truoc.id])
          .map(r => ({ baiHocId: r.baiHocId, ten: r.ten || TEN_BAI_DA_GO, tiepTuc: r.tiepTuc }));
      }
    }
    const hl = info.hl;
    res.json({
      studentId: be.id, hoTen: be.name, classId: be.classId, namHoc: info.namHoc, lua: info.lua, tenLua: info.lua ? tenLuaDu(info.lua) : '',
      khongHoc: info.khongHoc, chuaRoLua: info.chuaRoLua,
      lich: hl ? { nguon: hl.nguon, blockBatDau: hl.blockBatDau, ngayBatDau: hl.ngayBatDau, soTuanBlock: hl.soTuanBlock } : null,
      cacBlock: info.cacBlock.map(c => {
        const k = keCuaLan.get(c.soBlock);
        return { ...c, ke: k ? { id: k.id, trangThai: k.trangThai } : null };
      }),
      cacKe: cacKe.map(k => ({ id: k.id, namHoc: k.namHoc, lua: k.lua, soBlock: k.soBlock, trangThai: k.trangThai,
        tuNgay: k.tuNgay, denNgay: k.denNgay })),
      block,
      ke: keChoManHinh(ke),
      nhinLai, roiLoTrinh, tuBlockTruoc,
      mucDo: ndg.choManHinh(db),
      mucDoTheoCt: mucDoTheoCt(),
      tiepTuc: TIEP_TUC_BLOCK.map(([ma, ten]) => ({ ma, ten })),
      loai: LOAI_MUC_TIEU.map(([ma, ten]) => ({ ma, ten })),
      // Quyền soạn của vai (phần Cambridge của nhóm hiện tại); lời nhắn còn tuỳ
      // trạng thái (nháp / gửi lại), nhìn lại ghi được ở mọi trạng thái.
      duocSua: !!info.lua && !ngungHoSo && ctCuaCo(req.user, be.classId).includes('nuoc-ngoai'),
      duocDatLich: luaNhom.khaiCua(db, be.classId) !== 'nha-tre' && quyenDatLich(req.user, be.classId),
      laQuanLy: req.user.role === 'admin',
      ngungHoSo,
    });
  });

  // LƯU LỜI NHẮN của cô (tạo kế hoạch nếu chưa có). Không có trường nào bỏ
  // được mục tiêu — tập mục tiêu là của lộ trình.
  app.put('/api/kehoachbe/block', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    damBaoCungCo();
    const bo = boLoTrinh();
    const x = beDeSoanBlock(req, res, b.studentId, bo);
    if (!x) return;
    const { be, info } = x;
    if (!info.hl) return res.status(400).json({ error: LOI_CHUA_LICH });
    const soBlock = docSoBlock(b.soBlock, res, info);
    if (soBlock === null) return;
    const cu = keBlockCua(be.id, info.namHoc, info.lua, soBlock);
    if (Object.prototype.hasOwnProperty.call(b, 'capNhatLucGoc')
      && String((cu && cu.capNhatLuc) || '') !== String(b.capNhatLucGoc || '')) {
      return res.status(409).json({
        error: 'Kế hoạch block của bé vừa đổi trong lúc màn hình của cô đang mở — cô khác vừa sửa, hoặc quản lý '
          + 'vừa duyệt / gửi lại. Mở lại để xem bản mới rồi lưu lại nhé.',
      });
    }
    if (chanNeuKeBlockKhoa(res, cu)) return;
    const ghiChu = b.ghiChu === undefined && cu ? cu.ghiChu : chuoi(b.ghiChu, TOI_DA_GHI_CHU_BLOCK);
    const { tuNgay, denNgay } = khoangCua(info, soBlock, cu);
    const luc = new Date().toISOString();
    const id = cu ? cu.id : db.nextId('khbk');
    if (cu) {
      db.update('kehoachbe_block_kh', cu.id, { ghiChu, classId: be.classId, tuNgay, denNgay, capNhatLuc: luc });
    } else {
      db.insert('kehoachbe_block_kh', {
        id, studentId: be.id, classId: be.classId, namHoc: info.namHoc, lua: info.lua, soBlock, tuNgay, denNgay, trangThai: 'nhap',
        ghiChu, coLap: req.user.id, lapLuc: luc, capNhatLuc: luc,
      });
    }
    db.audit(req.user.id, 'kehoachbe-luu-block', be.id, { id, soBlock });
    res.json({ ok: true, ke: keChoManHinh(timKeBlock(id)) });
  });

  // GỬI DUYỆT: một bé (`studentId`, `soBlock` thiếu = block đang học) hoặc cả
  // nhóm (`classId` — block đang học của từng bé). Cả nhóm thì bé nào không gửi
  // được bị BỎ QUA kèm lý do, không từ chối cả lượt.
  app.post('/api/kehoachbe/block/gui-duyet', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    damBaoCungCo();
    const bo = boLoTrinh();
    const luc = new Date().toISOString();
    // Bên gọi bọc giao dịch. Trả false khi kế hoạch đang chờ / đã duyệt.
    const guiMot = (be, info, soBlock) => {
      const cu = keBlockCua(be.id, info.namHoc, info.lua, soBlock);
      if (cu && cu.trangThai !== 'nhap' && cu.trangThai !== 'tra-lai') return false;
      const { tuNgay, denNgay } = khoangCua(info, soBlock, cu);
      // Người gửi là người đứng tên bản chờ duyệt (như kế hoạch tháng, Đ264a).
      const vao = { trangThai: 'cho-duyet', guiLuc: luc, coLap: req.user.id, classId: be.classId, tuNgay, denNgay, capNhatLuc: luc };
      if (cu) db.update('kehoachbe_block_kh', cu.id, vao);
      else {
        db.insert('kehoachbe_block_kh', { id: db.nextId('khbk'), studentId: be.id, namHoc: info.namHoc, lua: info.lua, soBlock,
          lapLuc: luc, ...vao });
      }
      return true;
    };
    let daGui = 0;
    const boQua = [];
    let classId;
    if (b.classId != null && b.classId !== '') {
      classId = chuoi(b.classId, 40);
      if (!db.findClass(classId)) return res.status(404).json({ error: 'Không tìm thấy nhóm lớp' });
      if (!db.canAccessClass(req.user, classId)) return res.status(403).json({ error: 'Không có quyền với nhóm này' });
      if (chanNeuKhongPhanCua(res, req.user, classId, 'nuoc-ngoai')) return;
      if (luaNhom.khaiCua(db, classId) === 'nha-tre') return res.status(400).json({ error: LOI_NHA_TRE_CAM });
      if (!lichNhom(classId)) return res.status(400).json({ error: LOI_CHUA_LICH });
      db.tx(() => {
        for (const be of beCuaNhom(classId)) {
          let lyDo = '';
          const info = blockCuaBe(be, bo);
          if (!db.canAccessStudent(req.user, be.id)) lyDo = 'Bé ngoài phạm vi của tài khoản này';
          else if (db.beNgungHoSoHocTap(be.id)) lyDo = 'Gia đình đã dừng phần hồ sơ học tập';
          else if (info.khongHoc) lyDo = 'Bé học lứa nhà trẻ, chưa học Cambridge';
          else if (info.chuaRoLua) lyDo = 'Chưa rõ lứa Cambridge — văn phòng chọn lứa ở "Lịch riêng" của bé';
          else if (!info.hienTai) lyDo = 'Chưa có lịch block';
          if (lyDo) { boQua.push({ hoTen: be.name, lyDo }); continue; }
          if (guiMot(be, info, info.hienTai.soBlock)) daGui += 1;
        }
      });
    } else {
      const x = beDeSoanBlock(req, res, b.studentId, bo);
      if (!x) return;
      if (!x.info.hl) return res.status(400).json({ error: LOI_CHUA_LICH });
      const soBlock = b.soBlock === undefined || b.soBlock === null || b.soBlock === ''
        ? x.info.hienTai.soBlock : docSoBlock(b.soBlock, res, x.info);
      if (soBlock === null) return;
      classId = x.be.classId;
      let duoc = false;
      db.tx(() => { duoc = guiMot(x.be, x.info, soBlock); });
      if (!duoc) return res.status(400).json({ error: 'Kế hoạch block này đang chờ duyệt hoặc đã được duyệt' });
      daGui = 1;
    }
    db.audit(req.user.id, 'kehoachbe-gui-duyet-block', classId, { daGui, boQua: boQua.length || undefined });
    if (daGui > 0) {
      const lop = db.findClass(classId);
      baoNhaTruongTheoNhom(classId, {
        loai: 'ke-hoach-gui', nguoiTao: req.user.id,
        tieuDe: 'Có kế hoạch của bé chờ duyệt',
        noiDung: `${tenNguoi(req.user.id) || 'Cô'} vừa gửi ${daGui} kế hoạch Cambridge theo block${lop ? ` của nhóm ${lop.name}` : ''}.`,
        hash: '#/kehoachbe/duyet',
        tru: req.user.id,
      });
    }
    res.json({ ok: true, daGui, boQua });
  });

  app.post('/api/kehoachbe/block/rut-lai', requireRole('teacher', 'admin'), (req, res) => {
    const k = timKeBlock((req.body || {}).id);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }
    const be = db.findStudent(k.studentId);
    if (chanNeuKhongPhanCua(res, req.user, (be && be.classId) || k.classId, 'nuoc-ngoai')) return;
    if (k.trangThai !== 'cho-duyet') return res.status(400).json({ error: 'Chỉ rút lại được kế hoạch đang chờ duyệt' });
    db.update('kehoachbe_block_kh', k.id, { trangThai: 'nhap', guiLuc: null, capNhatLuc: new Date().toISOString() });
    db.audit(req.user.id, 'kehoachbe-rut-lai-block', k.studentId, { id: k.id, soBlock: k.soBlock });
    res.json({ ok: true, ke: keChoManHinh(timKeBlock(k.id)) });
  });

  // MÀN DUYỆT của quản lý: mọi kế hoạch block đang chờ trong phạm vi của người
  // xem, thuộc năm học hiện tại của bé, gom theo nhóm lớp hiện tại của bé.
  app.get('/api/kehoachbe/block/cho-duyet', requireRole('teacher', 'admin'), (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Màn duyệt là của quản lý' });
    damBaoCungCo();
    const ds = chiNamNay(db.all('kehoachbe_block_kh',
      "SELECT * FROM kehoachbe_block_kh WHERE trangThai = 'cho-duyet' ORDER BY guiLuc LIMIT 1000"));
    // Quyền với từng bé, mỗi bé hỏi một lần dù có nhiều block chờ duyệt.
    const duocXem = new Set([...new Set(ds.map(k => k.studentId))]
      .filter(id => db.canAccessStudent(req.user, id)));
    const song = boTapSong(boLoTrinh());
    const nhom = new Map();
    let tong = 0;
    for (const k of ds) {
      if (!duocXem.has(k.studentId)) continue;
      const be = db.findStudent(k.studentId);
      const cid = (be && be.classId) || k.classId;
      if (!nhom.has(cid)) {
        const lop = db.findClass(cid);
        nhom.set(cid, { classId: cid, tenNhom: lop ? lop.name : '', ds: [] });
      }
      nhom.get(cid).ds.push({
        id: k.id, studentId: k.studentId, hoTen: be ? be.name : '', namHoc: k.namHoc, tenLua: tenLuaDu(k.lua), soBlock: k.soBlock,
        tuNgay: k.tuNgay, denNgay: k.denNgay, guiLuc: k.guiLuc, coLapTen: tenNguoi(k.coLap),
        laCuaToi: k.coLap === req.user.id, ghiChu: k.ghiChu,
        soMucTieu: laLichSu(k) ? new Set(banCuaKe(k.id).map(r => r.baiHocId)).size : song(k.lua, k.soBlock, k.classId).ids.size,
      });
      tong += 1;
    }
    const dsNhom = [...nhom.values()].sort((a, b) => a.tenNhom.localeCompare(b.tenNhom, 'vi'));
    for (const n of dsNhom) n.ds.sort((a, b) => a.hoTen.localeCompare(b.hoTen, 'vi') || a.soBlock - b.soBlock);
    res.json({ tong, nhom: dsNhom });
  });

  // DUYỆT / GỬI LẠI — chỉ quản lý; người gửi không tự duyệt; gửi lại bắt buộc
  // có lý do. Duyệt = chụp bản trong CÙNG giao dịch (trừ kế hoạch đã là lịch
  // sử — `laLichSu`).
  app.post('/api/kehoachbe/block/duyet', requireRole('teacher', 'admin'), (req, res) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Kế hoạch do quản lý duyệt. Cô lập kế hoạch rồi bấm "Gửi duyệt" — '
          + 'người lập không duyệt kế hoạch của chính mình.',
      });
    }
    const b = req.body || {};
    const quyet = chuoi(b.quyetDinh, 20);
    if (quyet !== 'da-duyet' && quyet !== 'tra-lai') return res.status(400).json({ error: 'Quyết định phải là duyệt hoặc trả lại' });
    const yKien = chuoi(b.yKienDuyet, TOI_DA_NHAN_XET);
    if (quyet === 'tra-lai' && !yKien) return res.status(400).json({ error: 'Trả lại thì ghi giúp cô một dòng vì sao nhé' });
    const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(id => chuoi(id, 40)).filter(Boolean))] : [];
    if (!ids.length || ids.length > TOI_DA_BE_MOT_LAN) {
      return res.status(400).json({ error: 'Danh sách kế hoạch cần duyệt chưa hợp lệ' });
    }
    const sach = [];
    for (const id of ids) {
      const k = timKeBlock(id);
      if (!k) return res.status(404).json({ error: 'Danh sách có kế hoạch không tồn tại' });
      if (!db.canAccessStudent(req.user, k.studentId)) {
        return res.status(403).json({ error: 'Có kế hoạch của bé ngoài phạm vi cơ sở mình' });
      }
      if (k.trangThai !== 'cho-duyet') return res.status(400).json({ error: 'Chỉ duyệt được kế hoạch đang chờ duyệt' });
      if (k.coLap === req.user.id) {
        const be = db.findStudent(k.studentId);
        return res.status(403).json({
          error: `Kế hoạch Cambridge Block ${k.soBlock} của bé ${be ? be.name : ''} do chính anh/chị`
            + ` (${tenNguoi(k.coLap) || 'tài khoản này'}) gửi duyệt — nhờ một quản lý khác duyệt giúp.`,
        });
      }
      sach.push(k);
    }
    damBaoCungCo();
    const bo = boLoTrinh();
    const song = boTapSong(bo);
    const luc = new Date().toISOString();
    db.tx(() => {
      for (const k of sach) {
        const vao = { trangThai: quyet, nguoiDuyet: req.user.id, duyetLuc: luc, yKienDuyet: yKien, capNhatLuc: luc };
        if (quyet === 'da-duyet' && !laLichSu(k)) {
          const be = db.findStudent(k.studentId);
          if (be) Object.assign(vao, khoangCua(blockCuaBe(be, bo), k.soBlock, k));
          chupBan(k, song(k.lua, k.soBlock, k.classId), luc);
        }
        db.update('kehoachbe_block_kh', k.id, vao);
      }
    });
    db.audit(req.user.id, 'kehoachbe-duyet-block', null, { quyetDinh: quyet, so: sach.length });

    // Báo cô: người gửi và các cô giữ phần Cambridge của nhóm — mỗi người MỘT tin.
    const theoCo = new Map();
    const coCuaLop = new Map();
    for (const k of sach) {
      const be = db.findStudent(k.studentId);
      const lop = (be && be.classId) || k.classId;
      const nhan = new Set(k.coLap ? [k.coLap] : []);
      if (!coCuaLop.has(lop)) coCuaLop.set(lop, db.teachersOfClass(lop));
      for (const t of coCuaLop.get(lop)) {
        if (ctCuaCo(t, lop).includes('nuoc-ngoai') && db.canAccessStudent(t, k.studentId)) nhan.add(t.id);
      }
      nhan.delete(req.user.id);
      for (const coId of nhan) {
        if (!theoCo.has(coId)) theoCo.set(coId, []);
        theoCo.get(coId).push(`${be ? be.name : 'một bé'} (Cambridge, Block ${k.soBlock})`);
      }
    }
    for (const [coId, ds] of theoCo) {
      baoCo(coId, quyet === 'tra-lai'
        ? { loai: 'ke-hoach-tra-lai', nguoiTao: req.user.id, tieuDe: 'Kế hoạch của bé được gửi lại để sửa',
          noiDung: `${ds.join(', ')} — lý do: ${yKien}`.slice(0, 300), hash: '#/kehoachbe' }
        : { loai: 'ke-hoach-duyet', nguoiTao: req.user.id, tieuDe: 'Kế hoạch của bé đã được duyệt',
          noiDung: ds.join(', ').slice(0, 300), hash: '#/kehoachbe' });
    }
    if (quyet === 'da-duyet') baoGiaDinhBlock(sach.map(k => k.id), req.user.id);
    res.json({ ok: true, quyetDinh: quyet, so: sach.length });
  });

  // MỞ LẠI kế hoạch đã duyệt cho cô sửa (về nháp) — chỉ quản lý, có lý do. Bản
  // chụp giữ nguyên tới lần duyệt sau, và lời nhắn đã duyệt chép sang
  // `kehoachbe_block_ban_ghi_chu`: trong lúc cô sửa, gia đình vẫn đọc đúng bản
  // đã duyệt lần trước ở Hành trình (Đ277).
  app.post('/api/kehoachbe/block/mo-lai', requireRole('teacher', 'admin'), (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Chỉ quản lý mở lại được kế hoạch đã duyệt' });
    const b = req.body || {};
    const k = timKeBlock(b.id);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }
    if (k.trangThai !== 'da-duyet') return res.status(400).json({ error: 'Chỉ mở lại được kế hoạch đã duyệt' });
    const lyDo = chuoi(b.lyDo, TOI_DA_LY_DO);
    if (!lyDo) return res.status(400).json({ error: 'Mở lại thì ghi giúp cô một dòng vì sao nhé' });
    const luc = new Date().toISOString();
    db.tx(() => {
      db.run(`INSERT INTO kehoachbe_block_ban_ghi_chu (keBlockId, ghiChu, chepLuc) VALUES (?, ?, ?)
                ON CONFLICT (keBlockId) DO UPDATE SET ghiChu = excluded.ghiChu, chepLuc = excluded.chepLuc`,
      [k.id, k.ghiChu || '', luc]);
      db.update('kehoachbe_block_kh', k.id, { trangThai: 'nhap', guiLuc: null, yKienDuyet: lyDo, capNhatLuc: luc });
    });
    db.audit(req.user.id, 'kehoachbe-mo-lai-block', k.studentId, { id: k.id, soBlock: k.soBlock, lyDo });
    res.json({ ok: true, ke: keChoManHinh(timKeBlock(k.id)) });
  });

  // NHÌN LẠI CUỐI BLOCK từng mục tiêu, bằng bộ mức chung (luôn có "Chưa quan
  // sát thấy"). Ghi được ở mọi trạng thái — không đụng nội dung đã duyệt. KHÔNG
  // GỬI = KHÔNG ĐỤNG: trường nào thiếu thì giữ giá trị cũ.
  //
  // QUY TẮC 5: còn một mục mang nhận định (mức không phải hai mức "chưa") mà cả
  // "ở lớp" lẫn "ở nhà" đều trống thì không lưu. "Chưa quan sát thấy" / "Chưa
  // dạy" không kéo theo nghĩa vụ này — chưa thấy thì chưa có gì để nhận định.
  app.put('/api/kehoachbe/block/nhin-lai', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    const k = timKeBlock(b.id);
    if (!k) return res.status(404).json({ error: 'Không tìm thấy kế hoạch này' });
    if (!db.canAccessStudent(req.user, k.studentId)) {
      return res.status(403).json({ error: 'Không có quyền với kế hoạch của bé này' });
    }
    const be = db.findStudent(k.studentId);
    if (chanNeuKhongPhanCua(res, req.user, (be && be.classId) || k.classId, 'nuoc-ngoai')) return;
    if (db.beNgungHoSoHocTap(k.studentId)) return res.status(403).json({ error: LOI_NGUNG_HO_SO });
    const muc = Array.isArray(b.muc) ? b.muc : [];
    if (muc.length > TOI_DA_MUC_NHIN_LAI) return res.status(400).json({ error: 'Danh sách mục tiêu nhìn lại quá dài' });
    damBaoCungCo();
    const cu = new Map(nhinLaiCua(k.id).map(r => [r.baiHocId, r]));
    const tap = tapNhinLai(k, boLoTrinh(), cu.keys());
    const sach = new Map();
    for (const m of muc) {
      const id = chuoi((m || {}).baiHocId, 40);
      if (!tap.has(id)) return res.status(400).json({ error: 'Có mục tiêu không thuộc kế hoạch block này' });
      const goc = cu.get(id) || { mucDo: '', tiepTuc: '', nhanXet: '' };
      const mucDo = coTruong(m, 'mucDo') ? chuoi(m.mucDo, 40) : goc.mucDo;
      if (coTruong(m, 'mucDo') && mucDo && !ndg.maHopLeCt(db, 'nuoc-ngoai', mucDo, () => goc.mucDo)) {
        return res.status(400).json({ error: 'Mức độ chưa hợp lệ — mức này có thể vừa được nhà trường ẩn, cô chọn mức khác nhé' });
      }
      const tiepTuc = coTruong(m, 'tiepTuc') ? chuoi(m.tiepTuc, 20) : goc.tiepTuc;
      if (tiepTuc && !MA_TIEP_TUC_BLOCK.includes(tiepTuc)) {
        return res.status(400).json({ error: 'Ở block sau chỉ có củng cố hoặc mở rộng' });
      }
      const nhanXet = coTruong(m, 'nhanXet') ? chuoi(m.nhanXet, TOI_DA_NHAN_XET) : goc.nhanXet;
      sach.set(id, { baiHocId: id, mucDo, tiepTuc, nhanXet });
    }
    const oLop = coTruong(b, 'oLop') ? chuoi(b.oLop, TOI_DA_GHI_CHU_BLOCK) : k.oLop;
    const oNha = coTruong(b, 'oNha') ? chuoi(b.oNha, TOI_DA_GHI_CHU_BLOCK) : k.oNha;
    if (!sach.size && !coTruong(b, 'oLop') && !coTruong(b, 'oNha')) return res.status(400).json({ error: 'Chưa có mục nào để ghi' });
    const sau = new Map([...cu, ...sach]);
    if ([...sau.values()].some(r => ndg.laNhanDinh(r.mucDo)) && !oLop && !oNha) {
      return res.status(400).json({
        error: 'Mỗi nhận định đi kèm một việc làm tiếp — cô ghi giúp ở lớp cô làm gì tiếp, hoặc ở nhà gia đình chơi gì cùng con',
      });
    }
    const luc = new Date().toISOString();
    db.tx(() => {
      for (const s of sach.values()) {
        db.run(`INSERT INTO kehoachbe_block_nhin_lai (keBlockId, baiHocId, mucDo, tiepTuc, nhanXet, nguoiGhi, capNhatLuc)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (keBlockId, baiHocId) DO UPDATE SET mucDo = excluded.mucDo, tiepTuc = excluded.tiepTuc,
                  nhanXet = excluded.nhanXet, nguoiGhi = excluded.nguoiGhi, capNhatLuc = excluded.capNhatLuc`,
        [k.id, s.baiHocId, s.mucDo, s.tiepTuc, s.nhanXet, req.user.id, luc]);
      }
      db.update('kehoachbe_block_kh', k.id, { oLop, oNha, nhinLaiLuc: luc });
    });
    db.audit(req.user.id, 'kehoachbe-nhin-lai-block', k.studentId, { id: k.id, soMuc: sach.size });
    const nhinLai = {};
    for (const r of nhinLaiCua(k.id)) nhinLai[r.baiHocId] = { mucDo: r.mucDo, tiepTuc: r.tiepTuc, nhanXet: r.nhanXet };
    res.json({ ok: true, nhinLai, oLop, oNha });
  });

  // =========================================================================
  // SỔ LỊCH BLOCK (09/12, mục 14) — phân hệ Cambridge hỏi qua lib/lich-block.js
  // =========================================================================
  //
  // Đăng ký đúng hàm tính của thẻ "Lịch block" (GET /block/lich): lịch nhóm
  // qua `cacBlockCua` kèm ngày riêng từng block của nhóm (mục 6); lứa Cambridge
  // của bé qua `luaCambridgeCuaBe` (lịch riêng / lứa văn phòng chọn thắng). Bên
  // hỏi không biết tên bảng nào; phân hệ này tắt thì sổ trả null. Nhóm chưa
  // đặt lịch (cả nhóm nhà trẻ) cũng null — "chưa biết tuần block", để bên hỏi
  // hiện lời nhắc đặt lịch thay vì một lịch rỗng. Hàm đọc không lọc quyền —
  // bên gọi tự hỏi canAccessClass / canAccessStudent.
  require('../../lib/lich-block').dangKy('kehoachbe', {
    lichNhom(classId) {
      const lich = lichNhom(classId);
      if (!lich) return null;
      damBaoCungCo();
      return cacBlockCua(lichHieuLuc(lich, null), soBlockToiDaCua(boLoTrinh(), ''), ngay.homNay(), mocCua(classId, ''))
        .map(({ soBlock, tuNgay, denNgay }) => ({ soBlock, tuNgay, denNgay }));
    },
    luaCuaBe(studentId) {
      const be = db.findStudent(studentId);
      if (!be) return '';
      return luaCambridgeCuaBe(be, lichNhom(be.classId), lichRiengCua(be.id, be.classId)).lua;
    },
  });

  // =========================================================================
  // HUY HIỆU (Đ154) — số việc đang chờ CHÍNH NGƯỜI NÀY duyệt
  // =========================================================================
  //
  // Hai loại cộng lại thành một con số: kế hoạch cô gửi chờ duyệt, và đề xuất
  // sửa kế hoạch đã duyệt. Cả hai đều mở cùng một màn nên tách hai con số chỉ
  // tổ rối. Lọc theo quyền với bé (`beDuocXemTrong`, cùng luật
  // `canAccessStudent`, hỏi một lượt cho cả danh sách) — quản lý cơ sở 1 không
  // đếm bé của cơ sở 2.
  const demDuocXem = (user, ds) => {
    const duoc = db.beDuocXemTrong(user, ds.map(k => k.studentId));
    return ds.filter(k => duoc.has(k.studentId)).length;
  };
  huyHieu.dangKy('kehoachbe', (user) => {
    if (!user) return 0;
    // CÔ: số phần kế hoạch quản lý GỬI LẠI cho chính cô sửa (góp ý 06/10,
    // mục 6: "gửi thông báo trả về cho giáo viên"). Tin đẩy có thể lạc; con số
    // này nằm trên ô Kế hoạch cho tới khi cô sửa và gửi lại.
    if (user.role === 'teacher') {
      try {
        const tach = db.all('kehoachbe_ke_ct',
          `SELECT k.studentId AS studentId FROM kehoachbe_ke_ct c JOIN kehoachbe_ke k ON k.id = c.keId
            WHERE c.trangThai = 'tra-lai' AND c.coLap = ? LIMIT 500`, [user.id]);
        const cu = db.all('kehoachbe_ke',
          `SELECT studentId FROM kehoachbe_ke WHERE trangThai = 'tra-lai' AND coLap = ?
              AND id NOT IN (SELECT keId FROM kehoachbe_ke_ct) LIMIT 500`, [user.id]);
        // Kế hoạch Cambridge theo block bị gửi lại cho chính cô (Đ276).
        const block = chiNamNay(db.all('kehoachbe_block_kh',
          "SELECT studentId, namHoc FROM kehoachbe_block_kh WHERE trangThai = 'tra-lai' AND coLap = ? LIMIT 500", [user.id]));
        return demDuocXem(user, [...tach, ...cu, ...block]);
      } catch (_) { return 0; }
    }
    if (user.role !== 'admin') return 0;
    const cv = db.chucVu(user);
    if (cv !== null && !baoNT.CHUC_VU_NHAN.includes(cv)) return 0;
    // Đếm theo KẾ HOẠCH (một bé một tháng), không theo từng phần: bản nào còn
    // phần chờ duyệt thì `trangThai` gộp của nó là 'cho-duyet' (dongBoKe).
    const ke = demDuocXem(user, db.all('kehoachbe_ke',
      "SELECT studentId FROM kehoachbe_ke WHERE trangThai = 'cho-duyet' ORDER BY guiLuc DESC LIMIT 500"));
    const dx = demDuocXem(user, db.all('kehoachbe_de_xuat',
      `SELECT k.studentId AS studentId FROM kehoachbe_de_xuat d
         JOIN kehoachbe_ke k ON k.id = d.keId
        WHERE d.trangThai = 'cho-duyet' ORDER BY d.taoLuc DESC LIMIT 500`));
    // Kế hoạch Cambridge theo block chờ duyệt (Đ276) — mỗi bé một block một bản.
    const blk = demDuocXem(user, chiNamNay(db.all('kehoachbe_block_kh',
      "SELECT studentId, namHoc FROM kehoachbe_block_kh WHERE trangThai = 'cho-duyet' ORDER BY guiLuc DESC LIMIT 500")));
    return ke + dx + blk;
  });
};

// Dữ liệu mẫu (data/seed.js) dựng kho bài bằng đúng hàm máy chủ dùng.
module.exports.napDanhMuc = napDanhMuc;
// Bộ đọc tệp lộ trình Cambridge (Đ275) — chạy tay trên tệp thật, bài test gọi thẳng.
module.exports.docTepLoTrinh = docTepLoTrinh;
