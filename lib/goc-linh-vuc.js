// GÓC LĨNH VỰC CỦA LỚP CASA VÀ CHƯƠNG TRÌNH CỦA TỪNG GÓC — MỘT BẢNG DUY NHẤT.
//
// Trước 09/12/2026 bảng này có BỐN bản chép: Kế hoạch của bé, Hành trình học
// tập, Báo cáo học tập và Xuất báo cáo. Lý do chép là quy ước "hai phân hệ cắm
// thêm không phụ thuộc mã của nhau" (modules/README.md). Bốn bản có bài đối
// chiếu canh, nhưng ai thêm một góc vẫn phải sửa đủ bốn chỗ và mỗi lần đều có
// thể quên một chỗ. Quy ước kia chỉ cấm phân hệ gọi sang PHÂN HỆ; gọi vào `lib/`
// thì phân hệ nào cũng đang làm (`lib/nhom-co.js`, `lib/nhan-danh-gia.js`). Nên
// bảng về đây, bốn phân hệ cùng đọc một chỗ, và bài canh đổi thành "không phân
// hệ nào còn bản chép riêng".
//
// GÓC là thứ cô soạn và tích bài — kế hoạch, báo cáo đã lưu đang trỏ vào MÃ
// góc, nên mã KHÔNG BAO GIỜ được đổi (Nguyên tắc số 1). Muốn đổi chữ hiện ra
// màn hình thì đổi tên, giữ mã.
//
// CHƯƠNG TRÌNH là cách NHÌN, gộp mấy góc thành một tab cho đúng ba nhóm cô của
// trường. Mã chương trình dùng ĐÚNG mã nhóm cô của `lib/nhom-co.js` — không đặt
// bộ mã thứ hai cho cùng một khái niệm.
//
// Tệp này chỉ chứa dữ liệu tĩnh, không đọc cơ sở dữ liệu, không nạp gì ngoài
// `nhom-co`. Mọi thứ xuất ra đều bị đóng băng: phân hệ nào lỡ tay sửa mảng
// dùng chung thì lệnh sửa không có tác dụng (ở chế độ strict thì báo lỗi ngay
// chỗ đó), không làm hỏng ngầm ba phân hệ kia.
const nhomCo = require('./nhom-co');

// SÁU GÓC đầu do nhà trường liệt kê. Bản đầu có năm; "Văn hoá" thêm ở đợt 2
// cho khớp mẫu báo cáo tháng lứa 3–6 của chính nhà trường. Mã 'cambridge' giữ
// nguyên vì kế hoạch đã lưu và mẫu báo cáo đang trỏ vào mã đó.
//
// GÓC THỨ BẢY "Thể chất" thêm ở Đ195 (việc 22): không có trong danh sách của
// trường, nhưng trường giao cho cô thể chất việc "lên kế hoạch và đánh giá ->
// báo cáo học tập cho từng trẻ" (Câu 11). Không có góc này thì cô thể chất
// không có chỗ nào để soạn. Trường muốn gọi khác thì đổi nhãn, giữ mã.
const GOC_LINH_VUC = Object.freeze([
  Object.freeze(['toan', 'Toán']),
  // Chủ dự án đổi 03/12: góc này gọi là "Ngôn ngữ", chia hai mục con Tiếng
  // Việt / Tiếng Anh (tiếng Anh của nhà trẻ gộp vào đây). Mã giữ nguyên.
  Object.freeze(['tieng-viet', 'Ngôn ngữ']),
  // Cambridge chỉ còn ba môn, không còn phần "Tiếng Anh" riêng (03/12).
  Object.freeze(['cambridge', 'Cambridge']),
  Object.freeze(['thuc-hanh-cuoc-song', 'Thực hành cuộc sống']),
  Object.freeze(['giac-quan', 'Giác quan']),
  Object.freeze(['van-hoa', 'Văn hoá']),
  Object.freeze(['the-chat', 'Thể chất']),
]);
const MA_GOC = Object.freeze(GOC_LINH_VUC.map(x => x[0]));
// Tên góc để hiện cho cô và gia đình — mã góc ("giac-quan") không bao giờ được
// lên màn hình hay vào chữ gửi gia đình.
const TEN_GOC = Object.freeze(Object.fromEntries(GOC_LINH_VUC));

const CHUONG_TRINH_CUA_GOC = Object.freeze({
  'toan': 'chu-nhiem',
  'tieng-viet': 'chu-nhiem',
  'thuc-hanh-cuoc-song': 'chu-nhiem',
  'giac-quan': 'chu-nhiem',
  'van-hoa': 'chu-nhiem',
  'cambridge': 'nuoc-ngoai',
  'the-chat': 'the-chat',
});

// Góc lạ (dữ liệu cũ, dòng không khai góc, hoặc góc trường tự thêm sau) thì về
// chương trình của cô phụ trách nhóm — đứng ở đâu đó còn hơn biến mất khỏi mọi
// tab, vì mất một dòng là mất một điều cô đã viết về đứa trẻ.
function chuongTrinhCuaGoc(ma) {
  const k = String(ma || '');
  // Object.hasOwn: mã lạ trùng tên thuộc tính có sẵn ("constructor") không
  // được lọt ra thành một "chương trình".
  return Object.hasOwn(CHUONG_TRINH_CUA_GOC, k) ? CHUONG_TRINH_CUA_GOC[k] : nhomCo.MAC_DINH;
}

module.exports = { GOC_LINH_VUC, MA_GOC, TEN_GOC, CHUONG_TRINH_CUA_GOC, chuongTrinhCuaGoc };
