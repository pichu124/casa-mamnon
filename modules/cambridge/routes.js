// CAMBRIDGE & KẾT NỐI Ở NHÀ — văn phòng đăng, gia đình đọc.
//
// PHÂN HỆ NÀY CHỦ YẾU LÀ MỘT BÀI TOÁN PHẠM VI
//
// Nội dung thì đơn giản: một tiêu đề, một khối chữ, vài tấm ảnh. Chỗ khó là
// AI ĐỌC ĐƯỢC BÀI NÀO — và sai ở đó có hai kiểu, cả hai đều tệ:
//
//   GỬI THIẾU: gia đình nhóm Lá 1 không thấy tờ Home Connection của chính
//   nhóm mình. Họ không biết mình đang thiếu, nên không ai báo, và văn phòng
//   tưởng đã gửi rồi.
//
//   GỬI THỪA: tờ của nhóm Lá 1 hiện cho gia đình nhóm nhà trẻ. Nhìn thì vô
//   hại, nhưng đó là thư rác — và thư rác làm gia đình ngừng đọc MỌI THỨ
//   khác, kể cả thông báo thật sự quan trọng.
//
// Nên phạm vi lọc ở TẦNG DỮ LIỆU, có một hàm duy nhất quyết định, và có bài
// test đi đủ ba mức phạm vi nhân ba loại người đọc.
const { requireRole } = require('../../lib/auth');
// Lứa tuổi của nhóm lớp — nhóm nhà trẻ thì không có Cambridge (Đ193, việc 12).
const luaNhom = require('../../lib/lua-tuoi-nhom');
const ngay = require('../../lib/ngay');
const uploads = require('../../lib/uploads');
const tbb = require('../../lib/thong-bao-be');

const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
// BA TAB, TÊN TIẾNG ANH — nhà trường chốt 10/09/2026 (A25).
//
// *"Đây là chương trình quốc tế nên mình muốn để tên tiếng Anh. Trong mục
// Cambridge và kết nối ở nhà thì tôi đang muốn để 3 tab: Letter for Parent /
// Cambridge Weekly Plan / Home Connection."*
//
// ĐÂY LÀ NGOẠI LỆ CÓ CHỦ Ý so với quy định "giao diện tiếng Việt" của
// CLAUDE.md, và phạm vi ngoại lệ đúng bằng BA NHÃN TAB NÀY — không lan ra chỗ
// khác. Mọi câu hướng dẫn và mọi câu báo lỗi của phân hệ vẫn phải là tiếng
// Việt, vì người đọc chúng là cô và gia đình. Ghi lại ở đây để lần rà sau
// không ai "sửa lại cho đúng CLAUDE.md" rồi làm hỏng ý nhà trường.
//
// MÃ GIỮ NGUYÊN, CHỈ NHÃN ĐỔI. `cambridge` và `ket-noi` là hai mã đã nằm trong
// cơ sở dữ liệu của mọi bài đã đăng; đổi mã là làm mọi bài cũ rơi ra ngoài mọi
// bộ lọc. Chỉ thêm MỘT mã mới cho tab thứ ba.
// Thứ tự trong mảng này LÀ thứ tự dải tab trên màn hình, đúng như nhà trường
// liệt kê. Mọi chỗ khác chỉ dùng nó để hỏi `includes` nên xếp lại không đổi
// nghĩa; và mặc định khi không gửi loại vẫn ghi thẳng 'cambridge', không lấy
// phần tử đầu mảng — đổi thứ tự không được kéo theo đổi mặc định.
const LOAI = ['thu-phu-huynh', 'cambridge', 'ket-noi'];
const TEN_LOAI = {
  'thu-phu-huynh': 'Letter for Parent',
  cambridge: 'Cambridge Weekly Plan',
  'ket-noi': 'Home Connection',
};
const PHAM_VI = ['truong', 'coso', 'nhom'];

const TOI_DA_TIEU_DE = 200;
const TOI_DA_NOI_DUNG = 8000;
const TOI_DA_ANH = 6;
const GIOI_HAN = 60;
// Trần cho lượt hỏi tự đặt số — không để một lượt gọi kéo cả kho về.
const TRANG_TOI_DA = 200;

// KHUNG THEO MẪU TRƯỜNG GỬI 07/09 (Đ143): Block / Week / lứa tuổi, năm ô nội
// dung, tệp PDF / Word kèm bài.
const LUA_TUOI = ['', '3-4', '4-5', '5-6'];
const TEN_LUA_TUOI = { '': 'Mọi lứa', '3-4': '3–4 tuổi', '4-5': '4–5 tuổi', '5-6': '5–6 tuổi' };

// CHUỖI RỖNG MANG HAI NGHĨA KHÁC HẲN NHAU, TUỲ NÓ GẮN VÀO ĐÂU.
//
// Gắn vào một BÀI thì '' nghĩa là "bài này dùng cho mọi lứa". Gắn vào một BÉ
// thì '' nghĩa là "bé chưa vào chương trình" — bé dưới 36 tháng. Hai nghĩa
// ngược nhau: một bên là rộng nhất, một bên là chưa có gì.
//
// Chỗ trả lứa của con đang viết `TEN_LUA_TUOI[c.luaTuoi] || 'Chưa vào chương
// trình Cambridge'`, mà `TEN_LUA_TUOI['']` là một chuỗi KHÔNG RỖNG nên nhánh
// `||` không bao giờ chạy. Kết quả: màn hình của nhà có bé 14 tháng nói con
// mình thuộc "Cả hai lứa" Cambridge. Bài canh chỉ đo bé ấy không nhận block
// nào, không đo chữ hiện ra, nên chuyện này nằm im.
//
// Tách hẳn thành một hàm riêng thay vì sửa chuỗi trong bảng: bảng còn phải
// dùng cho ô chọn lúc soạn bài, nơi '' đúng là "mọi lứa".
function tenLuaCuaBe(ma) {
  return ma ? (TEN_LUA_TUOI[ma] || ma) : 'Chưa vào chương trình Cambridge';
}
const TOI_DA_O_KHUNG = 2000;
const TOI_DA_TEN_BLOCK = 80;
const TOI_DA_MUC_TIEU = 4000;
const TOI_DA_TEP = 4;
// Weekly Plan có 2 hoặc 3 hoạt động (góp ý 16/10, mục 8).
const TOI_DA_HOAT_DONG = 3;
const TOI_DA_TEN_TEP = 120;
const TUAN_TOI_DA = 52;

// LỨA CAMBRIDGE CỦA MỘT BÉ, tính từ ngày sinh ở thời điểm đang xem.
//
// BA LỨA, KHÔNG PHẢI HAI (Đ187). Nhà trường trả lời ngày 15/09 rằng Cambridge
// *"có tài liệu riêng"* cho 5–6 tuổi. Trước đó mã gộp mọi bé từ 48 tháng trở
// lên vào lứa 4–5 vì đó là lứa lớn nhất chương trình có — đúng theo lời trường
// hôm 07/09, nay lời ấy đã được sửa lại.
//
// Bé dưới 36 tháng chưa vào chương trình (về '' — chỉ thấy bài dành cho mọi
// lứa). Đây là chỗ XẾP LỚP của chương trình, không phải một nhận định về bé —
// không so bé với "chuẩn" nào (QUY TẮC 4).
//
// ĐIỀU CẦN BIẾT TRƯỚC KHI TRƯỜNG SOẠN XONG BỘ 5–6: từ hôm nay bé từ 60 tháng
// trở lên không còn nhận bài lứa 4–5 nữa. Không mất dữ liệu gì — bài cũ vẫn
// còn nguyên, cô và văn phòng vẫn thấy đủ — nhưng màn hình của những nhà ấy
// sẽ trống cho tới khi có bài 5–6 đầu tiên. Nên màn hình phải NÓI RA điều đó
// thay vì để một khoảng trắng (xem `view.js`).
function luaTuoiCuaBe(dob, moc) {
  if (!dob || !NGAY_RE.test(String(dob))) return '';
  const sinh = new Date(`${dob}T00:00:00Z`);
  const nay = new Date(`${moc}T00:00:00Z`);
  if (Number.isNaN(sinh.getTime()) || Number.isNaN(nay.getTime())) return '';
  let thang = (nay.getUTCFullYear() - sinh.getUTCFullYear()) * 12 + (nay.getUTCMonth() - sinh.getUTCMonth());
  if (nay.getUTCDate() < sinh.getUTCDate()) thang -= 1;
  if (thang < 36) return '';
  if (thang < 48) return '3-4';
  return thang < 60 ? '4-5' : '5-6';
}

function homNay() {
  return ngay.homNay();
}

function chuoi(v, tran) {
  return String(v == null ? '' : v).trim().slice(0, tran);
}

function thuHaiCua(ngay) {
  const t = Date.parse(`${ngay}T00:00:00Z`);
  if (Number.isNaN(t)) return '';
  const lui = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - lui * 86400000).toISOString().slice(0, 10);
}

// =========================================================================
// KHOẢNG NGÀY ÁP DỤNG CỦA MỘT BÀI (góp ý 18/11 — Đ260m)
// =========================================================================
//
// Trường: *"chương trình này dạy từ thời gian này tới thời gian này, chứ không
// phải theo từng tuần … còn lại không lưu vết cho phụ huynh (phụ huynh không
// xem lại bài học tuần trước, tháng trước)"*.
//
// Gia đình chỉ nhận bài có khoảng chứa hôm nay. Khoảng lấy theo thứ tự:
//   1. dòng riêng ở `cambridge_bai_khoang` — văn phòng ghi "Áp dụng từ … đến …";
//   2. tuần đã gắn (`tuan`), thứ Hai tới Chủ nhật — nên thứ Bảy, Chủ nhật gia
//      đình vẫn đọc được bài của tuần đang học;
//   3. tuần gửi tới gia đình (`congBoLuc`, nháp thì `taoLuc`).
//
// KHÔNG SUY TỪ BLOCK. Bài cũ gắn một block đã qua mà suy theo block thì biến
// khỏi màn gia đình ngay lúc triển khai, không ai được báo. Block chỉ là gợi
// ý ở mẫu soạn (nút "Lấy theo thời gian của block" ghi ra một dòng riêng).
//
// `tuan` sai dạng (dữ liệu nhập tay, '2026-W37') rơi xuống bước 3, không ném.
const KHOANG_TOI_DA_NGAY = 366;

function ngayThat(s) {
  if (!NGAY_RE.test(String(s || ''))) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}
function congNgay(s, n) {
  return new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}
function khoangTuan(thuHai, nguon) {
  return { tuNgay: thuHai, denNgay: congNgay(thuHai, 6), nguon };
}
function khoangCua(bai, rieng) {
  if (rieng && rieng.tuNgay && rieng.denNgay) {
    return { tuNgay: rieng.tuNgay, denNgay: rieng.denNgay, nguon: 'rieng' };
  }
  if (ngayThat(bai.tuan)) return khoangTuan(thuHaiCua(bai.tuan), 'tuan');
  const moc = Date.parse(bai.congBoLuc || bai.taoLuc || '');
  const ngayGui = Number.isFinite(moc) ? ngay.ngayCua(moc) : '';
  return ngayGui ? khoangTuan(thuHaiCua(ngayGui), 'cong-bo') : null;
}
// Không ra được khoảng nào (bài không có cả ngày gửi lẫn ngày tạo) thì coi
// như đang áp dụng — thà hiện thừa một bài còn hơn giấu mà không ai biết vì sao.
function trongKhoang(k, hom) {
  return !k || (k.tuNgay <= hom && hom <= k.denNgay);
}

// Danh sách ảnh lưu phẳng: mỗi dòng một tên tệp.
function tachAnh(s) {
  return String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
}

// ĐỌC TỆP WORD MẪU — hàm thuần, không đụng cơ sở dữ liệu (Đ281, U4).
const { docTepMau } = require('./doc-mau');
// Lịch block của nhóm: hỏi qua sổ đăng ký, KHÔNG đọc bảng của "Kế hoạch của
// bé" — gỡ hay tắt phân hệ ấy thì sổ trả null và Cambridge vẫn chạy.
const lichBlock = require('../../lib/lich-block');
const henGio = require('../../lib/hen-gio');

// KHO MẪU (góp ý 09/12, mục 14). Chỉ hai loại có mẫu: Home Connection không còn
// trên dải tab, bài cũ của nó vẫn đọc như cũ.
const LOAI_MAU = ['thu-phu-huynh', 'cambridge'];
const LUA_MAU = ['3-4', '4-5', '5-6'];
const TEN_EY = { '3-4': 'EY1', '4-5': 'EY2', '5-6': 'EY3' };
const TOI_DA_MON_MAU = 8;
const TOI_DA_CHU_MAU = 4000;
const TOI_DA_TEN_MON = 200;
const SO_BLOCK_TOI_DA = 12;
const SO_TUAN_TOI_DA = 12;
const TOI_DA_TEP_NAP = 12;

// Văn phòng, quản lý cơ sở, ban giám hiệu — và quản trị chưa khai chức vụ
// (như mọi chỗ khác: chưa khai là "như hôm nay"). Marketing, Kế toán, Nhân sự
// thì không: kho mẫu không thuộc phần việc của họ.
const CHUC_VU_KHO_MAU = [null, 'hieu-truong', 'quanly-coso', 'vanphong-coso'];

function docBase64(t) {
  const s = String((t && (t.dataUrl || t.base64)) || '');
  const i = s.indexOf('base64,');
  const tho = i >= 0 ? s.slice(i + 7) : s;
  // Tệp 0 byte (trường đã gặp: 4 trên 9 tệp Letter) vẫn là MỘT tệp — để bộ đọc
  // nói "tệp có thể bị hỏng", không nói "chọn lại tệp".
  if (!tho && i >= 0) return Buffer.alloc(0);
  if (!tho || !/^[A-Za-z0-9+/=\s]+$/.test(tho)) return null;
  try { return Buffer.from(tho, 'base64'); } catch (_) { return null; }
}

module.exports = (app, { db, modules }) => {
  // =========================================================================
  // MỘT HÀM DUY NHẤT QUYẾT ĐỊNH AI ĐỌC ĐƯỢC BÀI NÀO
  // =========================================================================
  //
  // Quản trị đi theo tầng cơ sở như mọi chỗ khác. Cô và gia đình đi theo NHÓM
  // của mình — và với gia đình, "nhóm của mình" nghĩa là nhóm của bất kỳ đứa
  // con nào, vì một nhà có thể có hai bé ở hai nhóm.
  function xemDuoc(bai, user) {
    if (!bai || !user) return false;
    // Nháp chỉ người đăng và quản trị thấy.
    if (!bai.congBoLuc && user.role !== 'admin') return false;

    if (user.role === 'admin') {
      const pham = db.phamViCoSo(user);
      if (pham === null) return true;                     // Cấp 1 — toàn hệ thống
      if (bai.phamVi === 'truong') return true;
      if (bai.phamVi === 'coso') return bai.campusId === pham;
      return db.classIdsOfCampus(pham).includes(bai.classId);
    }

    if (bai.phamVi === 'truong') return true;
    // Phạm vi NHÓM đi qua `db.canAccessClass` — chính là "nhóm của mình có
    // nhóm đó không", và là tên mà bộ canh `test/anh-qua-canh-quyen.test.mjs`
    // nhận ra ở mọi đường trả tệp (ảnh, và từ Đ143 cả tệp PDF / Word).
    if (bai.phamVi === 'nhom') return db.canAccessClass(user, bai.classId);
    // Phạm vi CƠ SỞ: đúng khi một trong những nhóm của mình thuộc cơ sở đó.
    const nhomCuaToi = db.classIdsOf(user);
    return nhomCuaToi.some(cid => db.campusOfClass(cid) === bai.campusId);
  }

  // BẢN TÍNH SẴN của `xemDuoc` cho ĐƯỜNG LIỆT KÊ — cùng luật từng chữ.
  //
  // `xemDuoc` hỏi cơ sở dữ liệu vài câu cho MỖI bài (phamViCoSo, classIdsOf,
  // campusOfClass từng nhóm), mà đường liệt kê chạy nó trên TOÀN BỘ bảng
  // trước khi cắt trang — đúng hình dạng vụ 8.218 truy vấn của Album, chỉ
  // khác bảng. Hàm này hỏi MỘT lượt lúc tạo bộ lọc rồi trả lời từ bộ nhớ;
  // các đường một-bài vẫn dùng `xemDuoc` cũ.
  function taoBoLocXemDuoc(user) {
    if (!user) return () => false;
    if (user.role === 'admin') {
      const pham = db.phamViCoSo(user);
      const nhomCoSo = pham ? new Set(db.classIdsOfCampus(pham)) : null;
      return (bai) => {
        if (!bai) return false;
        if (pham === null) return true;
        if (bai.phamVi === 'truong') return true;
        if (bai.phamVi === 'coso') return bai.campusId === pham;
        return nhomCoSo.has(bai.classId);
      };
    }
    const nhomCuaToi = db.classIdsOf(user);
    const nhomSet = new Set(nhomCuaToi);
    const coSoCuaToi = new Set(nhomCuaToi.map(cid => db.campusOfClass(cid)).filter(Boolean));
    return (bai) => {
      if (!bai || !bai.congBoLuc) return false;   // nháp: chỉ quản trị
      if (bai.phamVi === 'truong') return true;
      if (bai.phamVi === 'nhom') return nhomSet.has(bai.classId);
      return coSoCuaToi.has(bai.campusId);
    };
  }

  // =========================================================================
  // ẢNH CỦA BÀI CŨNG PHẢI ĐI QUA LUẬT ẢNH NHÓM
  // =========================================================================
  //
  // BẢN ĐẦU CỦA PHÂN HỆ NÀY QUÊN HẲN LUẬT ẢNH NHÓM, VÀ ĐÓ LÀ MỘT LỖ THẬT.
  //
  // `xemDuoc` trả lời câu "người này có đọc được BÀI này không" — theo phạm vi
  // trường / cơ sở / nhóm. Nó không nói gì về ẢNH. Nhưng CLAUDE.md có một dòng
  // riêng cho ảnh: "một ảnh chỉ hiện cho gia đình khác khi MỌI bé trong ảnh
  // đều có đồng ý chia sẻ. Lọc ở tầng dữ liệu, không che ở giao diện."
  //
  // Một tờ Home Connection của nhóm Chồi 2 gần như chắc chắn có ảnh các bé
  // Chồi 2 đang làm việc. Nếu chỉ hỏi phạm vi thì tấm ảnh đó tới mọi gia đình
  // trong nhóm — kể cả gia đình mà một nhà khác đã nói KHÔNG.
  //
  // VÌ SAO KHÔNG GẮN THẺ BÉ NHƯ ALBUM
  //
  // Album có bảng `photo_students` và có màn cho cô gắn thẻ. Ảnh Cambridge thì
  // không, và thêm cả cơ chế gắn thẻ vào đây là một hạng mục riêng. Nên ảnh
  // Cambridge rơi đúng vào NHÁNH 3 của `db.locAnhChoNguoiXem`: ảnh CHƯA GẮN
  // THẺ — app không biết trong đó có ai.
  //
  // Luật của nhánh đó, chép nguyên sang đây: chưa ai trong phạm vi từ chối thì
  // ảnh hiện như thường (đây là chỗ Nguyên tắc số 1 được giữ — trường chưa thu
  // giấy đồng ý thì không mất tấm ảnh nào); chỉ cần MỘT gia đình nói không là
  // ảnh của bài tạm ẩn với TẤT CẢ gia đình trong phạm vi ấy.
  //
  // ĐƯỜNG RA PHẢI CÓ THẬT, NẾU KHÔNG LUẬT NÀY GIẾT CHÍNH TÍNH NĂNG
  //
  // Bản đầu của bản vá này dừng ở đó: trong phạm vi có nhà nói không thì ẩn
  // ảnh. Chạy thử trên dữ liệu mẫu — một trường bình thường, một nhà trong hai
  // mươi nhà nói không — thì MỌI ảnh Cambridge biến mất vĩnh viễn, và không có
  // cách nào lấy lại. Đó không phải "tạm ẩn", đó là gỡ bỏ tính năng.
  //
  // Album không rơi vào cái bẫy đó vì nó có ĐƯỜNG RA: cô gắn thẻ bé, ảnh hiện
  // lại. Ở đây đường ra là một câu hỏi cho cả bài — ẢNH NÀY CÓ MẶT BÉ KHÔNG.
  // Người vừa tải ảnh lên chính là người biết câu trả lời, và giáo cụ, sách,
  // tranh chủ điểm thì chiếm phần lớn ảnh của một tờ Home Connection.
  //
  // MẶC ĐỊNH LÀ "CÓ MẶT BÉ", tức phía đóng. Quên tích ô thì quên theo hướng
  // giữ ảnh lại, không phải hướng thả ảnh ra — cùng một luật với danh sách cho
  // phép của tầng chức vụ.
  //
  // Cô và văn phòng vẫn thấy hết — họ là người đăng, người chịu trách nhiệm,
  // và giấu ảnh khỏi họ thì không ai sửa được bài. Màn của họ nhận thêm một
  // dòng nói rõ ảnh đang tạm ẩn và vì sao.
  // =========================================================================
  // BỘ NHỚ CHO MỘT LƯỢT ĐỌC (Đ158 — món 1 của Đ120)
  // =========================================================================
  //
  // `keml` dựng gói dữ liệu cho MỘT bài, và nó hỏi cơ sở dữ liệu rất nhiều
  // lần: ô tích ảnh (hai lần), danh sách nhóm trong phạm vi, câu hỏi "nhóm này
  // có nhà nào từ chối chia sẻ ảnh không" cho TỪNG nhóm (hai truy vấn mỗi
  // nhóm), khung bài, tệp đính kèm, tên người đăng, tên nhóm, tên cơ sở.
  //
  // Với một bài phạm vi TRƯỜNG ở một trường ba cơ sở hai chục nhóm, riêng vế
  // "nhà nào từ chối" đã là bốn chục truy vấn — và đường liệt kê gọi `keml`
  // cho cả một trang. Đó là con số ~65 truy vấn mỗi bài mà vòng rà Đ120 ghi
  // lại, và là lý do món này có mốc "làm TRƯỚC khi trường bật Cambridge".
  //
  // Cách chữa giống hệt `taoBoLocXemDuoc` ngay bên trên: hỏi MỘT lượt rồi trả
  // lời từ bộ nhớ. Bộ nhớ sống đúng một lượt yêu cầu HTTP, nên không có
  // chuyện đọc phải dữ liệu cũ của lượt trước.
  //
  // KHÔNG BẮT BUỘC: `keml(bai, user)` không kèm bộ nhớ thì chạy y như trước.
  // Các đường một-bài (tạo, sửa, công bố) giữ nguyên đường cũ — một bài thì
  // bộ nhớ không tiết kiệm được gì mà lại thêm một chỗ để sai.
  function taoBoNho() {
    return {
      coMatBe: null,
      tuChoi: new Map(),
      nhomCuaCoSo: new Map(),
      moiNhom: null,
      khung: null,
      hoatDong: null,
      story: null,
      tep: null,
      khoang: null,
      tuMau: null,
      nguoi: new Map(),
      lop: new Map(),
      coSo: new Map(),
    };
  }

  // Nạp sẵn những thứ hỏi được theo LÔ cho đúng các bài sắp vẽ.
  function napTruoc(nho, ids) {
    if (!nho || !ids.length) return nho;
    const marks = ids.map(() => '?').join(',');
    nho.coMatBe = new Map(db.all('cambridge_anh_be',
      `SELECT baiId, coMatBe FROM cambridge_anh_be WHERE baiId IN (${marks})`, ids)
      .map(r => [r.baiId, !!r.coMatBe]));
    nho.khung = new Map(db.all('cambridge_bai_khung',
      `SELECT * FROM cambridge_bai_khung WHERE baiId IN (${marks})`, ids)
      .map(r => [r.baiId, r]));
    nho.hoatDong = new Map();
    for (const h of db.all('cambridge_bai_hoat_dong',
      `SELECT * FROM cambridge_bai_hoat_dong WHERE baiId IN (${marks}) ORDER BY baiId, thuTu`, ids)) {
      if (!nho.hoatDong.has(h.baiId)) nho.hoatDong.set(h.baiId, []);
      nho.hoatDong.get(h.baiId).push(h);
    }
    nho.khoang = new Map(db.all('cambridge_bai_khoang',
      `SELECT baiId, tuNgay, denNgay FROM cambridge_bai_khoang WHERE baiId IN (${marks})`, ids)
      .map(r => [r.baiId, r]));
    nho.tuMau = new Map(db.all('cambridge_bai_tu_mau',
      `SELECT * FROM cambridge_bai_tu_mau WHERE baiId IN (${marks})`, ids)
      .map(r => [r.baiId, r]));
    nho.story = new Map(db.all('cambridge_bai_them',
      `SELECT baiId, story FROM cambridge_bai_them WHERE baiId IN (${marks})`, ids)
      .map(r => [r.baiId, r.story]));
    nho.tep = new Map();
    for (const t of db.all('cambridge_tep',
      `SELECT id, baiId, tenGoc, bytes, file, taoLuc FROM cambridge_tep
        WHERE baiId IN (${marks}) ORDER BY taoLuc, rowid`, ids)) {
      if (!nho.tep.has(t.baiId)) nho.tep.set(t.baiId, []);
      nho.tep.get(t.baiId).push(t);
    }
    return nho;
  }

  function anhCoMatBe(baiId, nho) {
    if (nho && nho.coMatBe) {
      return nho.coMatBe.has(baiId) ? nho.coMatBe.get(baiId) : true;
    }
    const r = baiId
      ? db.first('cambridge_anh_be', 'SELECT coMatBe FROM cambridge_anh_be WHERE baiId = ?', [baiId])
      : null;
    return r ? !!r.coMatBe : true;   // không có dòng nào = coi như CÓ mặt bé
  }

  function ghiAnhCoMatBe(baiId, coMatBe) {
    db.run(`INSERT INTO cambridge_anh_be (baiId, coMatBe, ghiLuc) VALUES (?, ?, ?)
            ON CONFLICT(baiId) DO UPDATE SET coMatBe = excluded.coMatBe, ghiLuc = excluded.ghiLuc`,
    [baiId, coMatBe ? 1 : 0, new Date().toISOString()]);
  }

  function nhomTrongPhamVi(bai, nho) {
    if (!bai) return [];
    if (bai.phamVi === 'nhom') return bai.classId ? [bai.classId] : [];
    if (bai.phamVi === 'coso') {
      if (!bai.campusId) return [];
      if (!nho) return db.classIdsOfCampus(bai.campusId);
      if (!nho.nhomCuaCoSo.has(bai.campusId)) {
        nho.nhomCuaCoSo.set(bai.campusId, db.classIdsOfCampus(bai.campusId));
      }
      return nho.nhomCuaCoSo.get(bai.campusId);
    }
    if (!nho) return db.classes().map(c => c.id);
    if (!nho.moiNhom) nho.moiNhom = db.classes().map(c => c.id);
    return nho.moiNhom;
  }

  // "Nhóm này có nhà nào từ chối chia sẻ ảnh không" — hai truy vấn mỗi lần
  // hỏi, và một bài phạm vi trường hỏi nó cho MỌI nhóm. Nhớ theo nhóm.
  function nhomCoBeTuChoi(classId, nho) {
    if (!nho) return db.coBeTuChoiChiaSeTungHoc(classId);
    if (!nho.tuChoi.has(classId)) nho.tuChoi.set(classId, db.coBeTuChoiChiaSeTungHoc(classId));
    return nho.tuChoi.get(classId);
  }

  function anhHienVoiGiaDinh(bai, nho) {
    if (!anhCoMatBe(bai.id, nho)) return true; // văn phòng đã nói: trong ảnh không có bé nào
    // Bản TỪNG HỌC, không phải bản chỉ nhìn nhóm hiện tại. Tờ Home Connection
    // của năm ngoái vẫn còn trên màn hình gia đình, nên lời từ chối cũng phải
    // còn hiệu lực ở đó — xem chú thích dài ở `coBeTuChoiChiaSeTungHoc`.
    return !nhomTrongPhamVi(bai, nho).some(cid => nhomCoBeTuChoi(cid, nho));
  }

  // MARKETING MANG ẢNH RA NGOÀI TRƯỜNG, NÊN LUẬT CỦA HỌ CHẶT HƠN LUẬT ẢNH NHÓM.
  //
  // Mô tả chức vụ Marketing hứa thẳng với nhà trường: "Chỉ thấy ảnh mà MỌI bé
  // trong ảnh đều có đồng ý truyền thông." `routes/albums.js` giữ đúng lời hứa
  // đó bằng `db.locAnhChoTruyenThong`. Phân hệ này thì KHÔNG: chốt duy nhất ở
  // đây hỏi `role === 'parent'`, mà Marketing là `role === 'admin'` nên đi
  // thẳng qua — cả đường liệt kê lẫn đường trả byte của ảnh.
  //
  // Ảnh Cambridge KHÔNG có bảng gắn thẻ từng bé, nên không bao giờ đối chiếu
  // được "mọi bé trong ảnh đã tích ô ③ chưa". Không biết thì KHÔNG cho — đúng
  // tinh thần "không gắn ai thì không dùng được" của `locAnhChoTruyenThong`.
  // Và ô ③ MẶC ĐỊNH KHÔNG TÍCH, nên mọi bé chưa thu giấy đều thuộc diện chưa
  // cho phép.
  //
  // Đường ra đã có sẵn, không phải dựng thêm gì: ô "Ảnh không có mặt bé nào".
  // Văn phòng tích thì trong ảnh không có bé nào, đồng ý truyền thông không còn
  // là câu hỏi, Marketing dùng được ngay. Tính năng không chết.
  function anhHienVoiTruyenThong(bai, nho) {
    return !anhCoMatBe(bai.id, nho);
  }

  const LOI_NGOAI_KHOANG = 'Bài này không nằm trong thời gian áp dụng hiện tại — '
    + 'gia đình chỉ xem được bài của chương trình đang học.';

  function laTruyenThong(user) {
    return !!user && user.role === 'admin' && db.chucVu(user) === 'marketing';
  }

  const LOI_TRUYEN_THONG = 'Ảnh của bài này chưa dùng cho truyền thông được: bài đang '
    + 'được đánh dấu là ảnh CÓ mặt bé, mà ảnh Cambridge không ghi được từng bé nên không '
    + 'đối chiếu được đồng ý truyền thông của từng nhà. Nếu ảnh chỉ là giáo cụ, sách hay '
    + 'tranh chủ điểm thì nhờ văn phòng tích ô "Ảnh không có mặt bé nào".';

  function tenNguoi(userId, nho) {
    if (!userId) return '';
    if (nho) {
      if (!nho.nguoi.has(userId)) {
        const c = db.findUser(userId);
        nho.nguoi.set(userId, c ? `${c.title} ${c.name}` : '');
      }
      return nho.nguoi.get(userId);
    }
    const u = db.findUser(userId);
    return u ? `${u.title} ${u.name}` : '';
  }

  function tenLop(classId, nho) {
    if (!classId) return '';
    if (!nho) return (db.findClass(classId) || {}).name || '';
    if (!nho.lop.has(classId)) nho.lop.set(classId, (db.findClass(classId) || {}).name || '');
    return nho.lop.get(classId);
  }
  function tenCoSo(campusId, nho) {
    if (!campusId) return '';
    if (!nho) return (db.findCampus(campusId) || {}).name || '';
    if (!nho.coSo.has(campusId)) nho.coSo.set(campusId, (db.findCampus(campusId) || {}).name || '');
    return nho.coSo.get(campusId);
  }

  // ---- Khung, block, tệp của một bài (Đ143) ----
  function khungCua(baiId, nho) {
    if (nho && nho.khung) return nho.khung.get(baiId) || null;
    return db.first('cambridge_bai_khung', 'SELECT * FROM cambridge_bai_khung WHERE baiId = ?', [baiId]) || null;
  }
  function blockCua(id, nho) {
    if (!id) return null;
    if (!nho) return db.first('cambridge_block', 'SELECT * FROM cambridge_block WHERE id = ?', [id]) || null;
    if (!nho.block) nho.block = new Map();
    if (!nho.block.has(id)) {
      nho.block.set(id, db.first('cambridge_block', 'SELECT * FROM cambridge_block WHERE id = ?', [id]) || null);
    }
    return nho.block.get(id);
  }
  function tepCua(baiId, nho) {
    const rows = (nho && nho.tep)
      ? (nho.tep.get(baiId) || [])
      : db.all('cambridge_tep', 'SELECT id, tenGoc, bytes, file, taoLuc FROM cambridge_tep WHERE baiId = ? ORDER BY taoLuc, rowid', [baiId]);
    return rows.map(t => ({ id: t.id, tenGoc: t.tenGoc, bytes: t.bytes, loai: String(t.file).split('.').pop(), taoLuc: t.taoLuc }));
  }
  function vePhiaKhung(k, nho) {
    if (!k) return null;
    const b = blockCua(k.blockId, nho);
    return {
      blockId: k.blockId || '', blockTen: b ? b.ten : '',
      tuanSo: Number(k.tuanSo) || 0, luaTuoi: k.luaTuoi || '',
      tenLuaTuoi: TEN_LUA_TUOI[k.luaTuoi || ''] || '',
      monHoc: k.monHoc || '', chuDe: k.chuDe || '', tuVung: k.tuVung || '',
      songChant: k.songChant || '', ketNoiONha: k.ketNoiONha || '',
    };
  }
  // CÁC HOẠT ĐỘNG CỦA MỘT BÀI (Đ239f), theo đúng thứ tự văn phòng điền.
  //
  // Weekly Plan CŨ chưa có dòng nào thì suy MỘT hoạt động từ khung (Hoạt
  // động / Chủ đề / Từ vựng, mục tiêu rỗng) để thẻ bài cũ và bài mới hiện cùng
  // một kiểu. Chỉ suy cho Weekly Plan: ở Letter và Home Connection các ô ấy là
  // chữ cũ của khung, thẻ vẽ chúng như trước. Suy là chỉ đọc, không ghi gì.
  function hoatDongCua(bai, k, nho) {
    const rows = (nho && nho.hoatDong)
      ? (nho.hoatDong.get(bai.id) || [])
      : db.all('cambridge_bai_hoat_dong', 'SELECT * FROM cambridge_bai_hoat_dong WHERE baiId = ? ORDER BY thuTu', [bai.id]);
    if (rows.length) {
      return rows.map(h => ({ hoatDong: h.hoatDong || '', chuDe: h.chuDe || '', tuVung: h.tuVung || '', mucTieu: h.mucTieu || '' }));
    }
    if (bai.loai === 'cambridge' && k && (k.monHoc || k.chuDe || k.tuVung)) {
      return [{ hoatDong: k.monHoc || '', chuDe: k.chuDe || '', tuVung: k.tuVung || '', mucTieu: '' }];
    }
    return [];
  }
  // Khoảng riêng của một bài — đường liệt kê nạp sẵn cho cả trang (`napTruoc`).
  function khoangRiengCua(baiId, nho) {
    if (nho && nho.khoang) return nho.khoang.get(baiId) || null;
    return db.first('cambridge_bai_khoang', 'SELECT tuNgay, denNgay FROM cambridge_bai_khoang WHERE baiId = ?', [baiId]) || null;
  }
  function baiDangApDung(bai, nho) {
    return trongKhoang(khoangCua(bai, khoangRiengCua(bai.id, nho)), homNay());
  }
  // Bài chép từ Kho mẫu (Đ281): BẢN CHỤP của mẫu lúc gửi, vẽ theo từng môn.
  // Bài soạn tay không có dòng nào → null, màn hình vẽ như cũ.
  function tuMauCua(baiId, nho) {
    const r = (nho && nho.tuMau)
      ? (nho.tuMau.get(baiId) || null)
      : (db.first('cambridge_bai_tu_mau', 'SELECT * FROM cambridge_bai_tu_mau WHERE baiId = ?', [baiId]) || null);
    if (!r) return null;
    let ban = {};
    try { ban = JSON.parse(r.banJSON || '{}') || {}; } catch (_) { ban = {}; }
    return {
      soBlock: r.soBlock, soTuan: r.soTuan, lua: r.lua, ey: TEN_EY[r.lua] || '', tenLua: TEN_LUA_TUOI[r.lua] || r.lua,
      thuHai: r.thuHai, chuDeBlock: ban.chuDeBlock || '', laOnTap: !!ban.laOnTap, sapToi: ban.sapToi || '',
      loiMo: typeof ban.loiMo === 'string' ? ban.loiMo : '',
      mon: Array.isArray(ban.mon) ? ban.mon : [],
    };
  }
  function storyCua(baiId, nho) {
    if (nho && nho.story) return nho.story.get(baiId) || '';
    const r = db.first('cambridge_bai_them', 'SELECT story FROM cambridge_bai_them WHERE baiId = ?', [baiId]);
    return (r && r.story) || '';
  }
  // LỨA CAMBRIDGE CỦA MỘT BÉ HÔM NAY (Đ281). "Kế hoạch của bé" giữ lứa văn
  // phòng đã chọn cho từng bé (sổ `lib/lich-block.js`); có thì theo đó — chính
  // lứa ấy quyết định bài nào được chép từ Kho mẫu cho bé. Sổ chưa có nguồn
  // (phân hệ ấy tắt, gỡ, hay chưa đăng ký) thì tính theo ngày sinh như cũ.
  function luaHienTai(be) {
    const l = be ? lichBlock.luaCuaBe(be.id) : null;
    return l === null ? luaTuoiCuaBe(be && be.dob, homNay()) : l;
  }
  // Lứa Cambridge của các con một gia đình — tập rỗng với cô và văn phòng
  // (họ xem đủ cả hai lứa, vì họ cần biết cả hai).
  function luaTuoiCuaCon(user) {
    if (!user || user.role !== 'parent') return null;
    const ra = [];
    for (const id of db.studentIdsCuaPhuHuynh(user.id)) {
      const be = db.findStudent(id);
      if (!be || !be.active) continue;
      ra.push({ studentId: be.id, ten: be.name, luaTuoi: luaHienTai(be), classId: be.classId });
    }
    return ra;
  }
  // Bài này có dành cho nhà này không, xét theo lứa của các con.
  //
  // Bài PHẠM VI NHÓM chỉ xét con HỌC NHÓM ẤY (Đ281). Nhà có bé 4–5 ở Chồi 2 và
  // bé 5–6 ở Lá 1 không nhận Letter lứa 4–5 của Lá 1: không con nào của nhà ấy
  // vừa ở Lá 1 vừa ở lứa 4–5 — đó là thư rác, đúng loại phân hệ này tránh.
  function hopLua(khung, cacCon, bai) {
    if (!cacCon) return true;                       // cô, văn phòng
    if (!khung || !khung.luaTuoi) return true;      // bài cho cả hai lứa
    const con = bai && bai.phamVi === 'nhom' ? cacCon.filter(c => c.classId === bai.classId) : cacCon;
    return con.some(c => c.luaTuoi === khung.luaTuoi);
  }
  function blockHopLua(b, cacCon) {
    if (!cacCon) return true;
    if (!b.luaTuoi) return true;
    return cacCon.some(c => c.luaTuoi === b.luaTuoi);
  }
  function danhSachBlock() {
    return db.all('cambridge_block', 'SELECT * FROM cambridge_block ORDER BY thuTu, tuNgay, rowid');
  }

  function keml(bai, user, nho) {
    const anh = tachAnh(bai.anh);
    const an = !!anh.length && !anhHienVoiGiaDinh(bai, nho);
    const laGiaDinh = !!user && user.role === 'parent';
    const laMkt = laTruyenThong(user);
    const anMkt = !!anh.length && laMkt && !anhHienVoiTruyenThong(bai, nho);
    const coBe = anhCoMatBe(bai.id, nho);
    const k = khungCua(bai.id, nho);
    const apDung = khoangCua(bai, khoangRiengCua(bai.id, nho));
    return {
      ...bai,
      apDung,
      dangApDung: trongKhoang(apDung, homNay()),
      // LỌC Ở TẦNG DỮ LIỆU. Gia đình không nhận về tên tệp của ảnh bị ẩn —
      // không phải nhận rồi giao diện che bớt, vì tên tệp là thứ tải được.
      anh: ((an && laGiaDinh) || anMkt) ? [] : anh,
      daCongBo: !!bai.congBoLuc,
      khung: vePhiaKhung(k, nho),
      hoatDong: hoatDongCua(bai, k, nho),
      story: storyCua(bai.id, nho),
      tuMau: tuMauCua(bai.id, nho),
      tep: tepCua(bai.id, nho),
      nguoiDangTen: tenNguoi(bai.nguoiDang, nho),
      tenNhom: tenLop(bai.classId, nho),
      tenCoSo: tenCoSo(bai.campusId, nho),
      // Trạng thái ô tích, chỉ gửi cho người đăng được — gia đình không cần và
      // không nên biết bài nào đang được đánh dấu là có mặt bé.
      ...(laGiaDinh ? {} : { anhCoMatBe: coBe }),
      // Nói cho người đăng biết ảnh đang tạm ẩn, và nói cách làm nó hiện lại.
      // Ẩn mà không giải thích là chỗ cô mất lòng tin vào app nhanh nhất.
      // Marketing được nói lý do RIÊNG của họ. Đưa họ câu dành cho cô thì họ đi
      // hỏi gia đình một chuyện không liên quan tới việc họ đang làm.
      ...(anMkt ? { nhacAnhTamAn: LOI_TRUYEN_THONG } : {}),
      ...(an && !laGiaDinh && !laMkt ? {
        nhacAnhTamAn: `${anh.length} ảnh của bài này đang tạm ẩn với gia đình. `
          + 'Trong phạm vi bài có gia đình chưa đồng ý cho ảnh của con hiện với các nhà khác, '
          + 'mà bài này đang được đánh dấu là ảnh CÓ mặt bé. '
          + 'Nếu ảnh chỉ là giáo cụ, sách hay tranh chủ điểm thì sửa bài và tích ô '
          + '"Ảnh không có mặt bé nào" — ảnh sẽ hiện lại ngay.',
      } : {}),
    };
  }

  // =========================================================================
  // KHO MẪU — văn phòng nạp từ tệp Word, sửa từng tuần (Đ281, U5)
  // =========================================================================
  //
  // Hàm phụ đặt TRƯỚC đường đầu tiên của tệp: bộ canh quyền dữ liệu bé cắt mỗi
  // đường tới đường kế tiếp, nên hàm nằm giữa hai đường là bị tính vào đường
  // đứng trước nó.
  function chiKhoMau(user) {
    return !!user && user.role === 'admin' && CHUC_VU_KHO_MAU.includes(db.chucVu(user));
  }
  function chanNeuKhongQuanLyMau(req, res) {
    if (chiKhoMau(req.user)) return false;
    res.status(403).json({
      error: 'Kho mẫu và Lịch dự kiến dành cho văn phòng, quản lý cơ sở và ban giám hiệu.',
    });
    return true;
  }
  function soNguyen(v, tu, den) {
    const n = Number(v);
    return Number.isInteger(n) && n >= tu && n <= den ? n : null;
  }
  const O_MON = ['ten', 'chuDe', 'hocGi', 'tuVung', 'oNha'];
  function lamSachMon(ds) {
    if (!Array.isArray(ds)) return { loi: 'Phần các môn gửi lên chưa đúng dạng — tải lại màn rồi thử lại nhé' };
    const mon = ds.map((m) => {
      const o = m && typeof m === 'object' ? m : {};
      return {
        ten: chuoi(o.ten, TOI_DA_TEN_MON),
        chuDe: chuoi(o.chuDe, TOI_DA_CHU_MAU),
        hocGi: chuoi(o.hocGi, TOI_DA_CHU_MAU),
        tuVung: chuoi(o.tuVung, TOI_DA_CHU_MAU),
        oNha: chuoi(o.oNha, TOI_DA_CHU_MAU),
      };
    }).filter(m => O_MON.some(k => m[k]));
    if (!mon.length) return { loi: 'Mẫu cần ít nhất một môn' };
    if (mon.length > TOI_DA_MON_MAU) return { loi: `Mỗi mẫu tối đa ${TOI_DA_MON_MAU} môn` };
    if (mon.some(m => !m.ten)) return { loi: 'Mỗi môn cần một tên, ví dụ: Mathematics' };
    return { mon };
  }
  // Trả { mau } hoặc { loi }. `cu` = mẫu đang sửa: loại / lứa / block / tuần
  // là KHOÁ của mẫu, không đổi khi sửa.
  function lamSachMau(b, cu) {
    const o = b || {};
    const khoa = cu ? { loai: cu.loai, lua: cu.lua, soBlock: cu.soBlock, soTuan: cu.soTuan } : {
      loai: chuoi(o.loai, 20),
      lua: chuoi(o.lua, 5),
      soBlock: soNguyen(o.soBlock, 1, SO_BLOCK_TOI_DA),
      soTuan: soNguyen(o.soTuan, 1, SO_TUAN_TOI_DA),
    };
    if (!LOAI_MAU.includes(khoa.loai)) return { loi: 'Loại mẫu chỉ có Letter for Parent hoặc Cambridge Weekly Plan' };
    if (!LUA_MAU.includes(khoa.lua)) return { loi: 'Lứa chỉ có 3–4, 4–5 hoặc 5–6 tuổi' };
    if (!khoa.soBlock) return { loi: `Block từ 1 tới ${SO_BLOCK_TOI_DA}` };
    if (!khoa.soTuan) return { loi: `Tuần trong block từ 1 tới ${SO_TUAN_TOI_DA}` };
    const m = lamSachMon(o.mon);
    if (m.loi) return m;
    return {
      mau: {
        ...khoa,
        chuDeBlock: chuoi(o.chuDeBlock !== undefined ? o.chuDeBlock : (cu || {}).chuDeBlock, 200),
        laOnTap: (o.laOnTap !== undefined ? !!o.laOnTap : !!(cu || {}).laOnTap) ? 1 : 0,
        sapToi: chuoi(o.sapToi !== undefined ? o.sapToi : (cu || {}).sapToi, TOI_DA_CHU_MAU),
        loiMo: chuoi(o.loiMo !== undefined ? o.loiMo : (cu || {}).loiMo, TOI_DA_CHU_MAU),
        mon: m.mon,
      },
    };
  }
  function monCuaMau(ids) {
    const ra = new Map(ids.map(id => [id, []]));
    for (let i = 0; i < ids.length; i += 400) {
      const lo = ids.slice(i, i + 400);
      const marks = lo.map(() => '?').join(',');
      for (const r of db.all('cambridge_mau_mon',
        `SELECT * FROM cambridge_mau_mon WHERE mauId IN (${marks}) ORDER BY mauId, thuTu`, lo)) {
        ra.get(r.mauId).push({ ten: r.ten, chuDe: r.chuDe, hocGi: r.hocGi, tuVung: r.tuVung, oNha: r.oNha });
      }
    }
    return ra;
  }
  // Đoạn mở đầu thư của từng mẫu (bảng phụ `cambridge_mau_loi_mo`).
  function loiMoCuaMau(ids) {
    const ra = new Map(ids.map(id => [id, '']));
    for (let i = 0; i < ids.length; i += 400) {
      const lo = ids.slice(i, i + 400);
      const marks = lo.map(() => '?').join(',');
      for (const r of db.all('cambridge_mau_loi_mo',
        `SELECT mauId, loiMo FROM cambridge_mau_loi_mo WHERE mauId IN (${marks})`, lo)) {
        ra.set(r.mauId, r.loiMo || '');
      }
    }
    return ra;
  }
  function mauTheoKhoa(loai, lua, soBlock, soTuan) {
    return db.first('cambridge_mau',
      'SELECT * FROM cambridge_mau WHERE loai = ? AND lua = ? AND soBlock = ? AND soTuan = ?',
      [loai, lua, soBlock, soTuan]) || null;
  }
  function vePhiaMau(m, mon, dayDu, loiMo = '') {
    return {
      id: m.id, loai: m.loai, tenLoai: TEN_LOAI[m.loai] || m.loai,
      lua: m.lua, tenLua: TEN_LUA_TUOI[m.lua] || m.lua, ey: TEN_EY[m.lua] || '',
      soBlock: m.soBlock, soTuan: m.soTuan, chuDeBlock: m.chuDeBlock, laOnTap: !!m.laOnTap,
      sapToi: m.sapToi, nguon: m.nguon, tenTep: m.tenTep, daSuaTay: !!m.daSuaTay, active: !!m.active,
      nguoiSuaTen: tenNguoi(m.nguoiSua), capNhatLuc: m.capNhatLuc,
      ...(dayDu ? { mon, loiMo } : { monTen: mon.map(x => x.ten) }),
    };
  }
  // Ghi một mẫu (mới hoặc sửa) cùng các môn của nó. Gọi trong giao dịch.
  function ghiMau(id, mau, them) {
    const luc = new Date().toISOString();
    const { mon, loiMo, ...goc } = mau;
    if (them.moi) {
      db.insert('cambridge_mau', {
        id, ...goc, nguon: them.nguon, tenTep: them.tenTep || '', daSuaTay: them.daSuaTay ? 1 : 0,
        active: 1, nguoiSua: them.nguoi, taoLuc: luc, capNhatLuc: luc,
      });
    } else {
      db.update('cambridge_mau', id, {
        chuDeBlock: goc.chuDeBlock, laOnTap: goc.laOnTap, sapToi: goc.sapToi,
        ...(them.nguon ? { nguon: them.nguon } : {}),
        ...(them.tenTep !== undefined ? { tenTep: them.tenTep } : {}),
        daSuaTay: them.daSuaTay ? 1 : 0, nguoiSua: them.nguoi, capNhatLuc: luc,
      });
    }
    db.run('DELETE FROM cambridge_mau_loi_mo WHERE mauId = ?', [id]);
    if (loiMo) db.insert('cambridge_mau_loi_mo', { mauId: id, loiMo, ghiLuc: luc });
    db.run('DELETE FROM cambridge_mau_mon WHERE mauId = ?', [id]);
    mon.forEach((x, i) => db.insert('cambridge_mau_mon', {
      mauId: id, thuTu: i + 1, ten: x.ten, chuDe: x.chuDe, hocGi: x.hocGi, tuVung: x.tuVung, oNha: x.oNha, sapToi: '',
    }));
  }
  // Mẫu đang có và mục vừa đọc từ tệp có nói cùng một điều không.
  function giongMau(cu, monCu, muc, loiMoCu = '') {
    if ((cu.chuDeBlock || '') !== (muc.chuDeBlock || '') || !!cu.laOnTap !== !!muc.laOnTap
      || (loiMoCu || '') !== (muc.loiMo || '')
      || (cu.sapToi || '') !== (muc.sapToi || '') || monCu.length !== muc.mon.length) return false;
    return monCu.every((m, i) => O_MON.every(k => (m[k] || '') === (muc.mon[i][k] || '')));
  }

  // =========================================================================
  // LỊCH GỬI THEO TUẦN — chép mẫu tới gia đình theo lịch block (Đ281, U6)
  // =========================================================================
  //
  // Chủ dự án chốt: Block n · Tuần m của NHÓM rơi vào tuần nào thì Letter /
  // Weekly Plan của tuần ấy thuộc tuần đó; không đặt giờ thì tự gửi 17:30 thứ
  // Sáu cho tuần sau. Khuôn chép từ `congBoTheoLich` của thực đơn
  // (lib/thuc-don-mau.js): dấu đã gửi trong cơ sở dữ liệu, báo bù khi tin hỏng,
  // gửi bù tuần đang chạy, chạy lại bao nhiêu lần cũng không gửi trùng.
  const CAI_DAT_MAC_DINH = { tuDong: true, thu: 6, gio: '17:30' };
  const TEN_THU = { 2: 'thứ Hai', 3: 'thứ Ba', 4: 'thứ Tư', 5: 'thứ Năm', 6: 'thứ Sáu', 7: 'thứ Bảy', 8: 'Chủ nhật' };
  const GIO_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const SO_TUAN_XEM_TOI_DA = 20;
  const ddmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

  function caiDatLich() {
    const r = db.first('cambridge_cai_dat', 'SELECT giaTri FROM cambridge_cai_dat WHERE khoa = ?', ['lich']);
    let o = {};
    try { o = JSON.parse((r && r.giaTri) || '{}') || {}; } catch (_) { o = {}; }
    return {
      tuDong: typeof o.tuDong === 'boolean' ? o.tuDong : CAI_DAT_MAC_DINH.tuDong,
      thu: TEN_THU[o.thu] ? Number(o.thu) : CAI_DAT_MAC_DINH.thu,
      gio: GIO_RE.test(String(o.gio || '')) ? o.gio : CAI_DAT_MAC_DINH.gio,
    };
  }
  const nhanCaiDat = (cd) => (cd.tuDong ? `${cd.gio} ${TEN_THU[cd.thu]} trước tuần được gửi` : 'Đang tắt tự gửi');
  // Mốc ISO (UTC) của một giờ Việt Nam.
  function mocVN(ngayStr, gio) {
    const t = Date.parse(`${ngayStr}T${gio}:00Z`);
    return Number.isNaN(t) ? '' : new Date(t - ngay.LECH_PHUT * 60000).toISOString();
  }
  // "Bây giờ" theo đồng hồ của app (đồng hồ thử CASA_GIO_THU ở máy thử).
  const bayGioISO = () => mocVN(homNay(), ngay.bayGio());
  // Giờ tự gửi của tuần `thuHai`: thu = 6 (thứ Sáu) → thứ Hai − 3 ngày.
  const gioMacDinh = (thuHai, cd) => mocVN(congNgay(thuHai, cd.thu - 9), cd.gio);

  function banGhiLich(classId, thuHai) {
    return db.first('cambridge_lich_cong_bo', 'SELECT * FROM cambridge_lich_cong_bo WHERE classId = ? AND thuHai = ?',
      [classId, thuHai]) || null;
  }
  function ghiLich(classId, thuHai, patch) {
    const cu = banGhiLich(classId, thuHai) || {};
    db.upsert('cambridge_lich_cong_bo', {
      classId, thuHai,
      henLuc: cu.henLuc || null, boQua: cu.boQua ? 1 : 0, nguoiHen: cu.nguoiHen || null,
      congBoLuc: cu.congBoLuc || null, cach: cu.cach || null, baoLuc: cu.baoLuc || null,
      ...patch, ghiLuc: new Date().toISOString(),
    }, ['classId', 'thuHai']);
  }
  // Nhóm nhận Cambridge: đang mở và KHÔNG khai là nhà trẻ.
  function nhomNhanCambridge(c) {
    return !!c && c.active !== false && c.active !== 0 && luaNhom.khaiCua(db, c.id) !== 'nha-tre';
  }
  function beCuaNhom(classId) {
    return db.all('students', 'SELECT id, name, dob, classId FROM students WHERE classId = ? AND active = 1', [classId]);
  }
  // Mẫu đang dùng được của mọi khoá, đọc MỘT lượt cho cả màn.
  function bangMauDangDung() {
    return new Map(db.all('cambridge_mau', 'SELECT * FROM cambridge_mau WHERE active = 1')
      .map(m => [`${m.loai}|${m.lua}|${m.soBlock}|${m.soTuan}`, m]));
  }
  // Kế hoạch gửi của một nhóm một tuần: lứa các bé, mẫu nào có, mẫu nào thiếu.
  function keHoachNhom(classId, thuHai, nho = {}) {
    const lich = nho.lich !== undefined ? nho.lich : lichBlock.lichNhom(classId);
    if (!lich) return { lich: null, tuan: null, lua: [], co: [], thieu: [] };
    // Tuần `thuHai` là Block mấy · Tuần mấy: hỏi đúng luật chung của sổ lịch
    // block, không tự đếm riêng (tuần giáp ranh hai block phải ra cùng một số
    // ở mọi phân hệ).
    const tuan = lichBlock.tuanCua(classId, thuHai);
    const lua = nho.lua || [...new Set(beCuaNhom(classId).map(luaHienTai).filter(l => LUA_MAU.includes(l)))].sort();
    if (!tuan) return { lich, tuan: null, lua, co: [], thieu: [] };
    const mau = nho.mau || bangMauDangDung();
    const co = [];
    const thieu = [];
    for (const l of lua) {
      for (const loai of LOAI_MAU) {
        const m = mau.get(`${loai}|${l}|${tuan.soBlock}|${tuan.soTuan}`);
        if (m) co.push({ loai, lua: l, mau: m });
        else thieu.push({ loai, lua: l, nhan: `Thiếu mẫu ${TEN_EY[l]} Block ${tuan.soBlock} Tuần ${tuan.soTuan} · ${TEN_LOAI[loai]}` });
      }
    }
    return { lich, tuan, lua, co, thieu };
  }
  // Chữ thường của bản chụp, ghi vào `noiDung`: màn hình đời cũ còn trong bộ
  // nhớ đệm điện thoại chỉ biết vẽ ô nội dung — nó vẫn đọc được thư.
  function vanBanTuMau(ban, loai) {
    const phan = [];
    if (ban.loiMo) phan.push(ban.loiMo);
    for (const m of ban.mon) {
      const dong = [m.ten];
      if (loai === 'cambridge' && m.chuDe) dong.push(`Chủ đề: ${m.chuDe}`);
      if (m.hocGi) dong.push(m.hocGi);
      if (loai === 'cambridge' && m.tuVung) dong.push(`Từ vựng: ${m.tuVung}`);
      if (m.oNha) dong.push(`Cùng con ở nhà:\n${m.oNha}`);
      phan.push(dong.join('\n'));
    }
    if (ban.sapToi) phan.push(`Sắp tới: ${ban.sapToi}`);
    return chuoi(phan.join('\n\n'), TOI_DA_NOI_DUNG);
  }

  // Báo gia đình các bé của nhóm có bài mới tuần `thuHai`: MỖI BÉ MỘT TIN cho
  // cả Letter lẫn Weekly Plan của lứa mình. `baiIds` = chỉ báo cho các bài này
  // (bài vừa tạo hay vừa làm lại trong lượt gửi) — bé đã nhận tin cho bài gửi
  // trước không nhận lại. Không truyền thì báo cho mọi bài đã công bố của tuần
  // (báo bù sau một lượt tin báo hỏng hết). Trả { daBao, tong }.
  function baoGiaDinhTuMau(classId, thuHai, nguoi, baiIds = null) {
    if (baiIds && !baiIds.length) return { daBao: 0, tong: 0 };
    const coTheoLua = new Map();
    for (const r of db.all('cambridge_bai_tu_mau',
      `SELECT t.loai AS loai, t.lua AS lua FROM cambridge_bai_tu_mau t JOIN cambridge_bai b ON b.id = t.baiId
        WHERE t.classId = ? AND t.thuHai = ? AND b.congBoLuc IS NOT NULL
        ${baiIds ? `AND t.baiId IN (${baiIds.map(() => '?').join(',')})` : ''}`, [classId, thuHai, ...(baiIds || [])])) {
      if (!coTheoLua.has(r.lua)) coTheoLua.set(r.lua, new Set());
      coTheoLua.get(r.lua).add(r.loai);
    }
    let daBao = 0;
    let tong = 0;
    for (const be of beCuaNhom(classId)) {
      const loai = coTheoLua.get(luaHienTai(be));
      if (!loai) continue;
      tong += 1;
      const ten = [loai.has('thu-phu-huynh') ? 'Letter for Parent' : '', loai.has('cambridge') ? 'Weekly Plan' : '']
        .filter(Boolean).join(' và ');
      const id = tbb.gui({
        studentId: be.id,
        loai: 'cambridge',
        tieuDe: `Cambridge tuần từ ${ddmm(thuHai)}: ${ten}`,
        noiDung: 'Nhà trường vừa gửi bài Cambridge của tuần cho lứa của con. Mở Cambridge & Kết nối ở nhà để đọc.',
        hash: `#/cambridge/${loai.has('thu-phu-huynh') ? 'thu-phu-huynh' : 'cambridge'}`,
        nguoiTao: nguoi || null,
      });
      if (id) daBao += 1;
    }
    return { daBao, tong };
  }

  // CHÉP MẪU THÀNH BÀI cho một nhóm một tuần. Chỉ tạo phần CHƯA có (khoá
  // UNIQUE của cambridge_bai_tu_mau chặn trùng), ghi dấu đã gửi, rồi báo gia
  // đình. Bài là bài thường của phân hệ: phạm vi nhóm, khung theo lứa, khoảng
  // áp dụng [min(hôm nay, thứ Hai), Chủ nhật] — gửi chiều thứ Sáu thì gia đình
  // đọc được ngay tối ấy.
  //
  // `lamLai` (chỉ nút "Gửi ngay"): phần đã có nhưng văn phòng đã THU HỒI thì
  // chép lại từ mẫu hiện tại lên ĐÚNG dòng cũ và công bố lại — đường sửa lỗi
  // chính tả là sửa mẫu → thu hồi → Gửi ngay. Không xoá dòng nào. Việc hẹn giờ
  // không làm lại: bài văn phòng đã thu hồi thì đồng hồ không tự đưa ra lại.
  function congBoNhom(classId, thuHai, { cach, nguoi = null, luc = bayGioISO(), lamLai = false }) {
    const kh = keHoachNhom(classId, thuHai);
    if (!kh.lich || !kh.tuan) return { kh, taoMoi: [], lamLai: [] };
    const daCo = new Map(db.all('cambridge_bai_tu_mau',
      `SELECT t.loai, t.lua, t.baiId, t.soBlock, t.soTuan, t.banJSON, b.congBoLuc, b.tieuDe,
              k.tuNgay, k.denNgay
         FROM cambridge_bai_tu_mau t
         LEFT JOIN cambridge_bai b ON b.id = t.baiId
         LEFT JOIN cambridge_bai_khoang k ON k.baiId = t.baiId
        WHERE t.classId = ? AND t.thuHai = ?`, [classId, thuHai])
      .map(r => [`${r.loai}|${r.lua}`, r]));
    const can = kh.co.filter(x => !daCo.has(`${x.loai}|${x.lua}`));
    const lam = lamLai ? kh.co.filter((x) => {
      const r = daCo.get(`${x.loai}|${x.lua}`);
      return r && !r.congBoLuc;
    }) : [];
    if (!can.length && !lam.length) return { kh, taoMoi: [], lamLai: [] };
    const hom = homNay();
    const tu = hom < thuHai ? hom : thuHai;
    const den = congNgay(thuHai, 6);
    const ghi = new Date().toISOString();
    const mon = monCuaMau([...can, ...lam].map(x => x.mau.id));
    const loiMo = loiMoCuaMau([...can, ...lam].map(x => x.mau.id));
    const banCua = (m) => ({
      chuDeBlock: m.chuDeBlock, laOnTap: !!m.laOnTap, loiMo: loiMo.get(m.id) || '', sapToi: m.sapToi, mon: mon.get(m.id) || [],
    });
    const tieuDeTu = (loai, lua, soBlock, soTuan, chuDeBlock) => chuoi(`${TEN_LOAI[loai]} · ${TEN_EY[lua]} · Block ${soBlock} · Tuần ${soTuan}`
      + (chuDeBlock ? ` — ${chuDeBlock}` : ''), TOI_DA_TIEU_DE);
    const tieuDeCua = (x) => tieuDeTu(x.loai, x.lua, x.mau.soBlock, x.mau.soTuan, x.mau.chuDeBlock);
    // Làm lại bài đã thu hồi: tiêu đề / khoảng áp dụng văn phòng đã SỬA TAY
    // (khác bản máy tự sinh lần trước) thì giữ nguyên, chỉ chép lại nội dung
    // từ mẫu — "Gửi ngay" không lặng lẽ xoá công sửa của văn phòng.
    const tieuDeMayLanTruoc = (r) => {
      let cu = {};
      try { cu = JSON.parse(r.banJSON || '{}') || {}; } catch { cu = {}; }
      return tieuDeTu(r.loai, r.lua, r.soBlock, r.soTuan, cu.chuDeBlock);
    };
    const khoangMayTuSinh = (r) => !r.tuNgay || (r.denNgay === den && r.tuNgay <= thuHai);
    const taoMoi = [];
    const lamLaiXong = [];
    db.tx(() => {
      for (const x of lam) {
        const m = x.mau;
        const ban = banCua(m);
        const r = daCo.get(`${x.loai}|${x.lua}`);
        const baiId = r.baiId;
        const suaTayTieuDe = r.tieuDe != null && r.tieuDe !== tieuDeMayLanTruoc(r);
        db.update('cambridge_bai', baiId, {
          ...(suaTayTieuDe ? {} : { tieuDe: tieuDeCua(x) }),
          noiDung: vanBanTuMau(ban, x.loai), congBoLuc: luc, capNhatLuc: ghi,
        });
        db.update('cambridge_bai_khung', baiId, { tuanSo: m.soTuan, luaTuoi: x.lua, ghiLuc: ghi }, 'baiId');
        if (khoangMayTuSinh(r)) db.update('cambridge_bai_khoang', baiId, { tuNgay: tu, denNgay: den, ghiLuc: ghi }, 'baiId');
        db.update('cambridge_bai_tu_mau', baiId, {
          mauId: m.id, soBlock: m.soBlock, soTuan: m.soTuan, banJSON: JSON.stringify(ban),
        }, 'baiId');
        lamLaiXong.push({ loai: x.loai, lua: x.lua, baiId });
      }
      for (const x of can) {
        const m = x.mau;
        const ban = banCua(m);
        const id = db.nextId('cam');
        db.insert('cambridge_bai', {
          id, loai: x.loai, tieuDe: tieuDeCua(x), noiDung: vanBanTuMau(ban, x.loai), tuan: thuHai,
          phamVi: 'nhom', campusId: '', classId, anh: '', congBoLuc: luc, nguoiDang: nguoi, taoLuc: ghi, capNhatLuc: ghi,
        });
        db.insert('cambridge_bai_khung', {
          baiId: id, blockId: '', tuanSo: m.soTuan, luaTuoi: x.lua,
          monHoc: '', chuDe: '', tuVung: '', songChant: '', ketNoiONha: '', ghiLuc: ghi,
        });
        db.insert('cambridge_bai_khoang', { baiId: id, tuNgay: tu, denNgay: den, ghiLuc: ghi });
        db.insert('cambridge_bai_tu_mau', {
          baiId: id, mauId: m.id, classId, thuHai, loai: x.loai, lua: x.lua,
          soBlock: m.soBlock, soTuan: m.soTuan, banJSON: JSON.stringify(ban), taoLuc: ghi,
        });
        taoMoi.push({ loai: x.loai, lua: x.lua, baiId: id });
      }
      const cu = banGhiLich(classId, thuHai) || {};
      ghiLich(classId, thuHai, { congBoLuc: cu.congBoLuc || luc, cach: cu.cach || cach, boQua: 0, baoLuc: null });
    });
    const bao = baoGiaDinhTuMau(classId, thuHai, nguoi, [...taoMoi, ...lamLaiXong].map(x => x.baiId));
    // Tin báo hỏng hết (không bé nào nhận được) thì để trống `baoLuc` cho lượt sau báo bù.
    if (bao.daBao || !bao.tong) ghiLich(classId, thuHai, { baoLuc: new Date().toISOString() });
    return { kh, taoMoi, lamLai: lamLaiXong, bao };
  }

  // VIỆC HẸN GIỜ (mỗi phút). `homNayStr`, `gio` nhận vào để chạy thử ở một
  // thời điểm bất kỳ; mặc định là đồng hồ của app (có CASA_GIO_THU ở máy thử).
  const daNhacThieu = new Set();
  function congBoTheoLich({ homNayStr = homNay(), gio = ngay.bayGio() } = {}) {
    // Tắt phân hệ là chặn API — nhưng đồng hồ không đi qua API (lib/hen-gio.js).
    if (modules && typeof modules.dangBat === 'function' && !modules.dangBat('cambridge')) return [];
    const ra = [];
    const luc = mocVN(homNayStr, gio);
    // Đã gửi mà tin báo hỏng: báo bù, chỉ cho tuần chưa qua.
    for (const r of db.all('cambridge_lich_cong_bo',
      'SELECT classId, thuHai FROM cambridge_lich_cong_bo WHERE congBoLuc IS NOT NULL AND baoLuc IS NULL AND thuHai >= ?',
      [congNgay(homNayStr, -6)])) {
      try {
        const bao = baoGiaDinhTuMau(r.classId, r.thuHai, null);
        if (bao.daBao || !bao.tong) {
          ghiLich(r.classId, r.thuHai, { baoLuc: new Date().toISOString() });
          ra.push({ classId: r.classId, thuHai: r.thuHai, cach: 'bao-bu' });
        }
      } catch (err) {
        console.error(`[cambridge] chưa báo bù được bài tuần ${r.thuHai} của nhóm ${r.classId}: ${err.message}`);
      }
    }
    const cd = caiDatLich();
    const t0 = thuHaiCua(homNayStr);
    const t1 = congNgay(t0, 7);
    // Tuần cần xét của từng nhóm: tuần này, tuần sau (giờ mặc định), cộng mọi
    // tuần xa hơn có giờ hẹn riêng ĐÃ TỚI — PUT /lich-du-kien/hen nhận mọi tuần
    // từ tuần này trở đi, nên giờ hẹn nào cũng phải chạy đúng giờ.
    //
    // Tuần ĐÃ GỬI MỘT PHẦN vẫn được xét (Đ289 U21): Weekly Plan đi 17:30 thứ
    // Sáu, Letter nạp sáng thứ Bảy thì lượt kế tiếp gửi nốt Letter.
    // `congBoNhom` chỉ chép phần CHƯA có bài, nên phần đã gửi (kể cả đã thu
    // hồi) không đi lại. Tuần đã qua không nằm trong danh sách này.
    const henToi = new Map();
    for (const r of db.all('cambridge_lich_cong_bo',
      `SELECT classId, thuHai FROM cambridge_lich_cong_bo
        WHERE henLuc IS NOT NULL AND henLuc <= ? AND (boQua IS NULL OR boQua = 0) AND thuHai > ?`,
      [luc, t1])) {
      if (!henToi.has(r.classId)) henToi.set(r.classId, []);
      henToi.get(r.classId).push(r.thuHai);
    }
    for (const c of db.classes().filter(nhomNhanCambridge)) {
      for (const w of [t0, t1, ...(henToi.get(c.id) || [])]) {
        try {
          const r = banGhiLich(c.id, w);
          if (r && r.boQua) continue;
          const hen = r && r.henLuc ? r.henLuc : (cd.tuDong ? gioMacDinh(w, cd) : '');
          if (!hen || hen > luc) continue;
          const cach = r && r.henLuc ? 'hen' : (w === t0 ? 'tu-dong-bu' : 'tu-dong');
          const kq = congBoNhom(c.id, w, { cach, luc });
          if (kq.taoMoi.length) ra.push({ classId: c.id, thuHai: w, cach, so: kq.taoMoi.length });
          for (const t of kq.kh.thieu) {
            const khoa = `${c.id}|${w}|${t.loai}|${t.lua}`;
            if (daNhacThieu.has(khoa)) continue;
            daNhacThieu.add(khoa);
            console.warn(`[cambridge] nhóm ${c.name} tuần ${w}: ${t.nhan} — chưa gửi phần này`);
          }
        } catch (err) {
          console.error(`[cambridge] chưa gửi được bài tuần ${w} của nhóm ${c.name}: ${err.message}`);
        }
      }
    }
    return ra;
  }
  henGio.dangKy('cambridge:cong-bo-tuan', () => congBoTheoLich(), { moiPhut: 1 });

  // Phạm vi nhóm cho các đường của Lịch dự kiến: `classIds` (từng nhóm phải
  // trong quyền) hoặc `campusId` (cả cơ sở, trong quyền). Trả { nhom } | { loi, ma }.
  function nhomTheoYeuCau(user, b) {
    if (Array.isArray(b.classIds) && b.classIds.length) {
      const ids = [...new Set(b.classIds.map(x => chuoi(x, 40)))];
      if (ids.some(id => !db.canAccessClass(user, id))) return { ma: 403, loi: 'Có nhóm nằm ngoài phạm vi của mình' };
      return { nhom: ids.map(id => db.findClass(id)).filter(Boolean) };
    }
    const campusId = chuoi(b.campusId, 40);
    if (campusId) {
      if (!db.canAccessCampus(user, campusId)) return { ma: 403, loi: 'Cơ sở này nằm ngoài phạm vi của mình' };
      const cuaCoSo = new Set(db.classIdsOfCampus(campusId));
      return { nhom: db.classIdsOf(user).filter(id => cuaCoSo.has(id)).map(id => db.findClass(id)).filter(Boolean) };
    }
    return { ma: 400, loi: 'Chưa chọn nhóm hay cơ sở nào' };
  }

  // =========================================================================
  // ĐỌC
  // =========================================================================
  app.get('/api/cambridge', (req, res) => {
    const loai = LOAI.includes(String(req.query.loai || '')) ? req.query.loai : '';

    // CẮT CỬA SỔ SAU KHI LỌC QUYỀN, KHÔNG PHẢI TRONG CÂU TRUY VẤN.
    //
    // Câu cũ lấy `GIOI_HAN * 2` dòng MỚI NHẤT CỦA CẢ TRƯỜNG rồi mới lọc còn
    // phần người này được xem. Bộ lọc ấy (`xemDuoc`) chạy trong JavaScript và
    // nó rất chặt: gia đình chỉ thấy bài phạm vi trường, bài của nhóm con
    // mình, hoặc bài của cơ sở con mình. Nên cửa sổ THẬT của một gia đình là
    // 120 chia cho số nhóm đang mở — thêm một cơ sở là cửa sổ của MỌI gia đình
    // ngắn lại, mà nháp chưa công bố cũng chiếm chỗ trong 120 dòng đó.
    //
    // Hỏng theo lịch chứ không hỏng ngay: năm đầu ít nhóm thì không ai nhận
    // ra, và tới lúc nhận ra thì nhà trường đã tin vào tính năng. Gia đình kéo
    // xuống thấy vài tờ rồi hết, không lỗi, không dòng nhắc.
    //
    // Cùng cách chữa với Album (Đ98b): câu SQL là MỘT câu trên một bảng có chỉ
    // mục, phần đắt nằm ở lọc và ở ảnh phía sau. Cắt SAU khi lọc thì số dòng
    // trả về đúng bằng số dòng người này xem được, nên màn hình suy ra "còn
    // nữa hay hết" chỉ bằng cách đếm.
    const bo = Math.max(0, Math.floor(Number(req.query.bo) || 0));
    const soLuong = Math.min(TRANG_TOI_DA,
      Math.max(1, Math.floor(Number(req.query.soLuong) || GIOI_HAN)));

    // CHỈ ĐỌC CỘT DÙNG ĐỂ LỌC VÀ XẾP, KHÔNG ĐỌC CẢ BÀI (Đ158 — món 3 của Đ120).
    //
    // Vẫn phải quét cả bảng: cửa sổ trang được cắt SAU khi lọc quyền, và lý do
    // đó ghi ngay bên trên — đổi lại thành cắt trong SQL là làm hỏng đúng thứ
    // Đ98b vừa chữa. Nhưng bản cũ `SELECT *` kéo theo cả cột `anh` (danh sách
    // tên tệp, có bài mười dòng) và mọi cột chữ dài của MỌI bài trong lịch sử,
    // chỉ để vứt đi gần hết. Sáu cột dưới đây là đủ cho `taoBoLocXemDuoc` và
    // cho phép lọc lứa tuổi; nguyên bài chỉ đọc cho đúng một trang.
    const rows = db.all('cambridge_bai',
      `SELECT id, congBoLuc, phamVi, classId, campusId FROM cambridge_bai ${loai ? 'WHERE loai = ?' : ''}
       ORDER BY COALESCE(NULLIF(tuan, ''), substr(taoLuc, 1, 10)) DESC, taoLuc DESC`,
      loai ? [loai] : []);

    const xemNhanh = taoBoLocXemDuoc(req.user);
    // LỨA TUỔI LỌC Ở TẦNG DỮ LIỆU (Đ143): gia đình bé 3–4 không nhận bài của
    // lứa 4–5 — đó cũng là thư rác. Khung của cả bảng tra MỘT lượt, không tra
    // từng bài trước khi cắt trang.
    const cacCon = luaTuoiCuaCon(req.user);
    const khungTheoBai = new Map();
    if (cacCon) {
      for (const k of db.all('cambridge_bai_khung', 'SELECT baiId, luaTuoi FROM cambridge_bai_khung')) {
        khungTheoBai.set(k.baiId, k);
      }
    }
    // GIA ĐÌNH CHỈ NHẬN BÀI ĐANG ÁP DỤNG (Đ260m) — cắt ở đây, TRƯỚC khi cắt
    // trang, cùng lý do với bộ lọc quyền ở trên. Cô và văn phòng nhận đủ: họ
    // cần thấy bài đã qua để đặt lại khoảng. Khoảng của cả bảng tính MỘT lượt,
    // bằng một câu riêng: câu lọc ở trên giữ đúng mấy cột gọn của nó.
    let dangApDung = null;
    if (req.user.role === 'parent') {
      const hom = homNay();
      dangApDung = new Set(db.all('cambridge_bai',
        `SELECT b.id AS id, b.tuan AS tuan, b.taoLuc AS taoLuc, b.congBoLuc AS congBoLuc,
                k.tuNgay AS tuNgay, k.denNgay AS denNgay
           FROM cambridge_bai b LEFT JOIN cambridge_bai_khoang k ON k.baiId = b.id`)
        .filter(r => trongKhoang(khoangCua(r, r), hom)).map(r => r.id));
    }
    const trang = rows.filter(xemNhanh)
      .filter(b => hopLua(khungTheoBai.get(b.id) || null, cacCon, b))
      .filter(b => !dangApDung || dangApDung.has(b.id))
      .slice(bo, bo + soLuong);
    // Nguyên bài chỉ đọc cho đúng một trang, và giữ NGUYÊN THỨ TỰ đã xếp ở
    // trên — `WHERE id IN (...)` không hứa thứ tự nào cả.
    const idTrang = trang.map(b => b.id);
    const daySo = new Map(idTrang.map((id, i) => [id, i]));
    const dayDu = [];
    for (let i = 0; i < idTrang.length; i += 400) {
      const lo = idTrang.slice(i, i + 400);
      const m = lo.map(() => '?').join(',');
      dayDu.push(...db.all('cambridge_bai', `SELECT * FROM cambridge_bai WHERE id IN (${m})`, lo));
    }
    dayDu.sort((a, b) => daySo.get(a.id) - daySo.get(b.id));
    const nho = napTruoc(taoBoNho(), idTrang);
    const bai = dayDu.map(b => keml(b, req.user, nho));
    res.json({
      bai,
      // Thứ tự đúng như nhà trường liệt kê: thư gửi phụ huynh trước, rồi kế
      // hoạch tuần, rồi phần làm cùng con ở nhà.
      loai: LOAI.map(ma => ({ ma, ten: TEN_LOAI[ma] })),
      // Dải tab của màn hình (Đ281). `loai` ở trên giữ nguyên cho app cũ còn
      // nằm trong điện thoại; màn mới đọc `tab`: Home Connection thôi có tab
      // (bài cũ vẫn mở được bằng đường dẫn và `?loai=ket-noi`), người quản lý
      // mẫu có thêm Kho mẫu và Lịch dự kiến.
      tab: [
        ...LOAI_MAU.map(ma => ({ ma, ten: TEN_LOAI[ma] })),
        ...(chiKhoMau(req.user) ? [{ ma: 'kho-mau', ten: 'Kho mẫu' }, { ma: 'lich-du-kien', ten: 'Lịch dự kiến' }] : []),
      ],
      // Các block của chương trình (Đ143): gia đình chỉ nhận block đúng lứa
      // của con; cô và văn phòng nhận đủ.
      blocks: danhSachBlock().filter(b => blockHopLua(b, cacCon)),
      luaTuoi: LUA_TUOI.map(ma => ({ ma, ten: TEN_LUA_TUOI[ma] })),
      ...(cacCon ? { luaTuoiCuaCon: cacCon.map(({ classId, ...c }) => ({ ...c, tenLuaTuoi: tenLuaCuaBe(c.luaTuoi) })) } : {}),
      duocDang: req.user.role === 'admin',
      // Người mở được Kho mẫu (Đ281). Marketing đăng / đọc bài được nhưng không
      // soạn mẫu cho cả năm.
      quanLyMau: chiKhoMau(req.user),
      // Danh mục để văn phòng dựng ô chọn phạm vi. Chỉ gửi cho người đăng
      // được — danh sách nhóm và cơ sở của cả trường không việc gì phải đi ra
      // màn hình của gia đình.
      ...(req.user.role === 'admin' ? {
        nhom: db.classIdsOf(req.user).map(id => db.findClass(id)).filter(Boolean)
          .map(c => ({ id: c.id, name: c.name })),
        coSo: db.campuses().map(c => ({ id: c.id, name: c.name })),
      } : {}),
    });
  });

  // ---- Kho mẫu (Đ281, U5) ----
  app.get('/api/cambridge/kho-mau', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const loc = [];
    const thamSo = [];
    const loai = String(req.query.loai || '');
    const lua = String(req.query.lua || '');
    const soBlock = soNguyen(req.query.soBlock, 1, SO_BLOCK_TOI_DA);
    if (LOAI_MAU.includes(loai)) { loc.push('loai = ?'); thamSo.push(loai); }
    if (LUA_MAU.includes(lua)) { loc.push('lua = ?'); thamSo.push(lua); }
    if (soBlock) { loc.push('soBlock = ?'); thamSo.push(soBlock); }
    const ca = db.all('cambridge_mau',
      `SELECT * FROM cambridge_mau ${loc.length ? `WHERE ${loc.join(' AND ')}` : ''}
        ORDER BY loai, lua, soBlock, soTuan`, thamSo);
    const hienAn = req.query.an === '1';
    const ds = ca.filter(m => hienAn || m.active);
    const mon = monCuaMau(ds.map(m => m.id));
    res.json({
      mau: ds.map(m => vePhiaMau(m, mon.get(m.id) || [], false)),
      soAn: ca.filter(m => !m.active).length,
      blocks: [...new Set(db.all('cambridge_mau', 'SELECT DISTINCT soBlock FROM cambridge_mau ORDER BY soBlock')
        .map(r => r.soBlock))],
      loai: LOAI_MAU.map(ma => ({ ma, ten: TEN_LOAI[ma] })),
      lua: LUA_MAU.map(ma => ({ ma, ten: TEN_LUA_TUOI[ma], ey: TEN_EY[ma] })),
    });
  });

  // Nạp nhiều tệp Word một lượt. `luu: false` (mặc định) chỉ XEM TRƯỚC — không
  // ghi gì. `luu: true` ghi cả lô trong MỘT giao dịch: hỏng giữa chừng thì
  // không mẫu nào bị ghi dở. Nạp lại cùng tệp không nhân đôi (khoá loại · lứa ·
  // block · tuần); mẫu văn phòng đã sửa tay thì giữ nguyên, trừ khi chọn
  // `ghiDe`.
  app.post('/api/cambridge/kho-mau/nap-word', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const b = req.body || {};
    const ds = b.tep;
    if (!Array.isArray(ds) || !ds.length) return res.status(400).json({ error: 'Chưa chọn tệp nào' });
    if (ds.length > TOI_DA_TEP_NAP) {
      return res.status(400).json({ error: `Mỗi lượt nạp tối đa ${TOI_DA_TEP_NAP} tệp — chia thành nhiều lượt nhé` });
    }
    const luu = b.luu === true;
    const ghiDe = b.ghiDe === true;
    const tong = { moi: 0, capNhat: 0, giuSuaTay: 0, giong: 0, trung: 0 };
    const viec = [];
    const daThay = new Set();
    const tep = ds.map((t) => {
      const ten = chuoi((t || {}).ten, TOI_DA_TEN_TEP) || 'tep.docx';
      if (!/\.docx$/i.test(ten)) return { ten, loi: 'Chỉ nhận tệp Word dạng .docx' };
      const buf = docBase64(t);
      if (!buf) return { ten, loi: 'Không đọc được tệp này — chọn lại tệp rồi nạp lại.' };
      const r = docTepMau(buf, ten);
      if (r.loi) return { ten, loi: r.loi };
      const muc = r.muc.map((x) => {
        const sach = lamSachMon(x.mon);
        const mau = {
          loai: r.loai, lua: r.lua, soBlock: x.soBlock, soTuan: x.soTuan,
          chuDeBlock: chuoi(x.chuDeBlock, 200), laOnTap: x.laOnTap ? 1 : 0,
          sapToi: chuoi(x.sapToi, TOI_DA_CHU_MAU), loiMo: chuoi(x.loiMo, TOI_DA_CHU_MAU), mon: sach.mon || [],
        };
        const ra = { soBlock: x.soBlock, soTuan: x.soTuan, chuDeBlock: mau.chuDeBlock, laOnTap: !!x.laOnTap, soMon: mau.mon.length };
        const khoa = `${r.loai}|${r.lua}|${x.soBlock}|${x.soTuan}`;
        if (sach.loi || !soNguyen(x.soBlock, 1, SO_BLOCK_TOI_DA) || !soNguyen(x.soTuan, 1, SO_TUAN_TOI_DA)) {
          return { ...ra, trangThai: 'loi', loi: sach.loi || 'Số block hoặc số tuần nằm ngoài khoảng app nhận' };
        }
        if (daThay.has(khoa)) { tong.trung += 1; return { ...ra, trangThai: 'trung' }; }
        daThay.add(khoa);
        const cu = mauTheoKhoa(r.loai, r.lua, x.soBlock, x.soTuan);
        if (!cu) {
          tong.moi += 1;
          viec.push({ id: db.nextId('cmau'), mau, moi: true, tenTep: ten });
          return { ...ra, trangThai: 'moi' };
        }
        if (cu.daSuaTay && !ghiDe) { tong.giuSuaTay += 1; return { ...ra, id: cu.id, trangThai: 'giu-sua-tay' }; }
        if (giongMau(cu, monCuaMau([cu.id]).get(cu.id), mau, loiMoCuaMau([cu.id]).get(cu.id))) { tong.giong += 1; return { ...ra, id: cu.id, trangThai: 'giong' }; }
        tong.capNhat += 1;
        viec.push({ id: cu.id, mau, moi: false, tenTep: ten });
        return { ...ra, id: cu.id, trangThai: 'cap-nhat' };
      });
      return {
        ten, loai: r.loai, tenLoai: TEN_LOAI[r.loai], lua: r.lua, tenLua: TEN_LUA_TUOI[r.lua], ey: TEN_EY[r.lua],
        canhBao: r.canhBao || [], muc,
      };
    });
    if (luu && viec.length) {
      db.tx(() => {
        for (const v of viec) {
          ghiMau(v.id, v.mau, { moi: v.moi, nguon: 'word', tenTep: v.tenTep, daSuaTay: false, nguoi: req.user.id });
        }
      });
      db.audit(req.user.id, 'cambridge-kho-mau-nap', '', { tep: tep.map(t => t.ten), ...tong, ghiDe });
    }
    res.json({ luu: luu && viec.length > 0, ghiDe, tep, tong });
  });

  app.get('/api/cambridge/kho-mau/:id', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const m = db.first('cambridge_mau', 'SELECT * FROM cambridge_mau WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!m) return res.status(404).json({ error: 'Không tìm thấy mẫu này' });
    res.json(vePhiaMau(m, monCuaMau([m.id]).get(m.id), true, loiMoCuaMau([m.id]).get(m.id)));
  });

  app.post('/api/cambridge/kho-mau', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const s = lamSachMau(req.body, null);
    if (s.loi) return res.status(400).json({ error: s.loi });
    const cu = mauTheoKhoa(s.mau.loai, s.mau.lua, s.mau.soBlock, s.mau.soTuan);
    if (cu) {
      return res.status(409).json({
        error: `Đã có mẫu ${TEN_EY[s.mau.lua]} · Block ${s.mau.soBlock} · Tuần ${s.mau.soTuan} `
          + `của ${TEN_LOAI[s.mau.loai]}${cu.active ? '' : ' (đang ẩn)'} — mở mẫu ấy ra để sửa.`,
        id: cu.id,
      });
    }
    const id = db.nextId('cmau');
    db.tx(() => ghiMau(id, s.mau, { moi: true, nguon: 'tay', daSuaTay: true, nguoi: req.user.id }));
    db.audit(req.user.id, 'cambridge-kho-mau-tao', id, { loai: s.mau.loai, lua: s.mau.lua });
    const m = db.first('cambridge_mau', 'SELECT * FROM cambridge_mau WHERE id = ?', [id]);
    res.status(201).json(vePhiaMau(m, monCuaMau([id]).get(id), true, loiMoCuaMau([m.id]).get(m.id)));
  });

  app.put('/api/cambridge/kho-mau/:id', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const cu = db.first('cambridge_mau', 'SELECT * FROM cambridge_mau WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!cu) return res.status(404).json({ error: 'Không tìm thấy mẫu này' });
    const s = lamSachMau(req.body, { ...cu, loiMo: loiMoCuaMau([cu.id]).get(cu.id) });
    if (s.loi) return res.status(400).json({ error: s.loi });
    db.tx(() => ghiMau(cu.id, s.mau, { moi: false, daSuaTay: true, nguoi: req.user.id }));
    db.audit(req.user.id, 'cambridge-kho-mau-sua', cu.id, {});
    const m = db.first('cambridge_mau', 'SELECT * FROM cambridge_mau WHERE id = ?', [cu.id]);
    res.json(vePhiaMau(m, monCuaMau([cu.id]).get(cu.id), true, loiMoCuaMau([m.id]).get(m.id)));
  });

  // Ẩn / hiện một mẫu. KHÔNG có đường xoá: mẫu ẩn vẫn nằm nguyên, bài đã gửi từ
  // nó vẫn giữ bản chụp, và văn phòng bấm "Hiện lại" là dùng tiếp được.
  app.post('/api/cambridge/kho-mau/:id/an', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const cu = db.first('cambridge_mau', 'SELECT * FROM cambridge_mau WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!cu) return res.status(404).json({ error: 'Không tìm thấy mẫu này' });
    const an = (req.body || {}).an !== false;
    db.update('cambridge_mau', cu.id, { active: an ? 0 : 1, nguoiSua: req.user.id, capNhatLuc: new Date().toISOString() });
    if (an) db.audit(req.user.id, 'cambridge-kho-mau-an', cu.id, {});
    else db.audit(req.user.id, 'cambridge-kho-mau-hien', cu.id, {});
    res.json({ ok: true, id: cu.id, active: !an });
  });

  // ---- Lịch dự kiến (Đ281, U6) ----
  //
  // Theo cơ sở: quản lý / văn phòng bị khoá một cơ sở chỉ thấy nhóm của cơ sở
  // mình (danh sách nhóm theo người dùng đã lo tầng cơ sở). Mỗi nhóm × tuần: Block · Tuần của
  // nhóm, giờ sẽ gửi (hẹn riêng / mặc định / bỏ qua / đã gửi), bài đã gửi, và
  // mẫu còn thiếu ("Thiếu mẫu EY1 Block 2 Tuần 3" — chữ xám, không phải lỗi).
  app.get('/api/cambridge/lich-du-kien', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const pham = db.phamViCoSo(req.user);
    const campusId = chuoi(req.query.campusId, 40);
    if (campusId && !db.canAccessCampus(req.user, campusId)) {
      return res.status(403).json({ error: 'Cơ sở này nằm ngoài phạm vi của mình' });
    }
    const tu = ngayThat(req.query.tu) ? thuHaiCua(req.query.tu) : thuHaiCua(homNay());
    let den = ngayThat(req.query.den) ? thuHaiCua(req.query.den) : congNgay(tu, 35);
    if (den < tu) den = tu;
    const tuan = [];
    for (let w = tu; w <= den && tuan.length < SO_TUAN_XEM_TOI_DA; w = congNgay(w, 7)) tuan.push(w);
    const cuaCoSo = campusId ? new Set(db.classIdsOfCampus(campusId)) : null;
    const nhom = db.classIdsOf(req.user)
      .filter(id => (!cuaCoSo || cuaCoSo.has(id)) && db.canAccessClass(req.user, id))
      .map(id => db.findClass(id))
      .filter(c => c && c.active !== false && c.active !== 0);
    const cd = caiDatLich();
    const mau = bangMauDangDung();
    let coLich = false;
    const ds = nhom.map((c) => {
      const goc = { classId: c.id, tenNhom: c.name, campusId: db.campusOfClass(c.id) || '' };
      goc.tenCoSo = tenCoSo(goc.campusId);
      if (!nhomNhanCambridge(c)) return { ...goc, nhaTre: true, tuan: [] };
      const lich = lichBlock.lichNhom(c.id);
      if (!lich) return { ...goc, coLich: false, tuan: [] };
      coLich = true;
      const lua = [...new Set(beCuaNhom(c.id).map(luaHienTai).filter(l => LUA_MAU.includes(l)))].sort();
      const baiCua = new Map();
      for (const r of db.all('cambridge_bai_tu_mau',
        `SELECT t.*, b.congBoLuc AS baiCongBo FROM cambridge_bai_tu_mau t JOIN cambridge_bai b ON b.id = t.baiId
          WHERE t.classId = ? AND t.thuHai >= ? AND t.thuHai <= ?`, [c.id, tu, den])) {
        if (!baiCua.has(r.thuHai)) baiCua.set(r.thuHai, []);
        baiCua.get(r.thuHai).push({
          baiId: r.baiId, loai: r.loai, tenLoai: TEN_LOAI[r.loai], lua: r.lua, ey: TEN_EY[r.lua], daThuHoi: !r.baiCongBo,
        });
      }
      return {
        ...goc,
        coLich: true,
        lua: lua.map(l => ({ ma: l, ey: TEN_EY[l], ten: TEN_LUA_TUOI[l] })),
        tuan: tuan.map((w) => {
          const kh = keHoachNhom(c.id, w, { lich, lua, mau });
          const r = banGhiLich(c.id, w) || {};
          const bai = baiCua.get(w) || [];
          const coBai = new Set(bai.map(x => `${x.loai}|${x.lua}`));
          let trangThai = 'mac-dinh';
          let guiLuc = cd.tuDong ? gioMacDinh(w, cd) : '';
          if (r.congBoLuc) { trangThai = 'da-gui'; guiLuc = r.congBoLuc; }
          else if (r.boQua) { trangThai = 'bo-qua'; guiLuc = ''; }
          else if (r.henLuc) { trangThai = 'hen'; guiLuc = r.henLuc; }
          else if (!cd.tuDong) trangThai = 'tat';
          return {
            thuHai: w,
            block: kh.tuan,
            trangThai, guiLuc, cach: r.cach || null, baoLuc: r.baoLuc || null,
            bai,
            thieu: kh.thieu.filter(t => !coBai.has(`${t.loai}|${t.lua}`)).map(t => t.nhan),
            // Tuần đã gửi khi còn thiếu mẫu, rồi mẫu mới được nạp: phần ấy có
            // mẫu mà chưa thành bài. Lượt tự gửi kế tiếp sẽ gửi nốt (nếu tự
            // gửi đang bật hoặc tuần có giờ hẹn); màn vẫn nói ra để văn phòng
            // bấm "Gửi ngay" khi không muốn chờ.
            chuaGui: r.congBoLuc
              ? kh.co.filter(x => !coBai.has(`${x.loai}|${x.lua}`)).map(x => `${TEN_LOAI[x.loai]} · ${TEN_EY[x.lua]}`)
              : [],
          };
        }),
      };
    });
    res.json({
      lich: coLich ? true : null,
      ...(coLich ? {} : {
        nhac: 'Chưa đọc được lịch block của nhóm nào. Lịch block của từng nhóm đặt ở “Kế hoạch của bé” '
          + '(phần Block Cambridge). Khi có lịch, Block · Tuần và giờ gửi của từng nhóm hiện ở đây; '
          + 'trước đó app chưa tự gửi Letter / Weekly Plan nào.',
      }),
      caiDat: { ...cd, nhan: nhanCaiDat(cd) },
      suaCaiDat: pham === null,
      tuan,
      campusId,
      coSo: pham === null ? db.campuses().map(x => ({ id: x.id, name: x.name })) : [],
      nhom: ds,
    });
  });

  // Hẹn giờ riêng, bỏ qua, hoặc trả về giờ mặc định cho một tuần của một hay
  // nhiều nhóm. Nhóm đã gửi tuần ấy thì không đổi được nữa (báo lại tên).
  app.put('/api/cambridge/lich-du-kien/hen', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const b = req.body || {};
    if (!ngayThat(b.thuHai)) return res.status(400).json({ error: 'Chưa chọn tuần, ví dụ đúng: 2026-12-14' });
    const thuHai = thuHaiCua(b.thuHai);
    if (thuHai < thuHaiCua(homNay())) return res.status(400).json({ error: 'Tuần này đã qua — chỉ hẹn được tuần này hoặc các tuần sau' });
    let henLuc = null;
    if (b.henLuc) {
      const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(String(b.henLuc));
      if (!m || !ngayThat(m[1]) || !GIO_RE.test(m[2])) return res.status(400).json({ error: 'Giờ gửi chưa đúng, ví dụ đúng: 2026-12-11 17:30' });
      henLuc = mocVN(m[1], m[2]);
      if (henLuc > mocVN(congNgay(thuHai, 6), '23:59')) {
        return res.status(400).json({ error: 'Giờ gửi phải trước khi tuần ấy kết thúc (Chủ nhật)' });
      }
    }
    const pv = nhomTheoYeuCau(req.user, b);
    if (pv.loi) return res.status(pv.ma).json({ error: pv.loi });
    const daGui = [];
    let daLuu = 0;
    db.tx(() => {
      for (const c of pv.nhom) {
        const r = banGhiLich(c.id, thuHai);
        if (r && r.congBoLuc) { daGui.push(c.name); continue; }
        ghiLich(c.id, thuHai, { henLuc, boQua: b.boQua ? 1 : 0, nguoiHen: req.user.id });
        daLuu += 1;
      }
    });
    db.audit(req.user.id, 'cambridge-lich-hen', thuHai, { so: daLuu, henLuc, boQua: !!b.boQua });
    res.json({ ok: true, thuHai, daLuu, daGuiTruoc: daGui });
  });

  // Gửi ngay tuần đã chọn cho một hay nhiều nhóm. Chỉ chép phần CHƯA có — bấm
  // hai lần, hay bấm sau khi việc hẹn giờ đã gửi, không sinh bài trùng. Thêm
  // mẫu còn thiếu rồi bấm lại là gửi nốt phần thiếu.
  app.post('/api/cambridge/lich-du-kien/gui-ngay', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const b = req.body || {};
    if (!ngayThat(b.thuHai)) return res.status(400).json({ error: 'Chưa chọn tuần, ví dụ đúng: 2026-12-14' });
    const thuHai = thuHaiCua(b.thuHai);
    const t0 = thuHaiCua(homNay());
    if (thuHai < t0 || thuHai > congNgay(t0, 56)) {
      return res.status(400).json({ error: 'Chỉ gửi ngay được tuần này hoặc tối đa tám tuần tới' });
    }
    const pv = nhomTheoYeuCau(req.user, b);
    if (pv.loi) return res.status(pv.ma).json({ error: pv.loi });
    const nhom = pv.nhom.map((c) => {
      if (!nhomNhanCambridge(c)) return { classId: c.id, tenNhom: c.name, nhaTre: true, taoMoi: 0, lamLai: 0, thieu: [] };
      const kq = congBoNhom(c.id, thuHai, { cach: 'ngay', nguoi: req.user.id, lamLai: true });
      return {
        classId: c.id, tenNhom: c.name, coLich: !!kq.kh.lich, block: kq.kh.tuan,
        taoMoi: kq.taoMoi.length, lamLai: kq.lamLai.length,
        thieu: kq.kh.thieu.map(t => t.nhan), soBeDuocBao: kq.bao ? kq.bao.daBao : 0,
      };
    });
    db.audit(req.user.id, 'cambridge-lich-gui-ngay', thuHai, {
      so: nhom.reduce((s, x) => s + x.taoMoi, 0), lamLai: nhom.reduce((s, x) => s + x.lamLai, 0),
    });
    res.json({ ok: true, thuHai, nhom });
  });

  app.get('/api/cambridge/lich-du-kien/cai-dat', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    const cd = caiDatLich();
    res.json({ ...cd, nhan: nhanCaiDat(cd), cacThu:Object.entries(TEN_THU).map(([ma, ten]) => ({ ma: Number(ma), ten })) });
  });

  // Giờ tự gửi là CHUNG cho cả trường — chỉ tài khoản không bị khoá cơ sở đổi được.
  app.put('/api/cambridge/lich-du-kien/cai-dat', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongQuanLyMau(req, res)) return;
    if (db.phamViCoSo(req.user) !== null) {
      return res.status(403).json({ error: 'Giờ tự gửi dùng chung cho cả trường nên do ban giám hiệu đặt.' });
    }
    const b = req.body || {};
    const cu = caiDatLich();
    const moi = {
      tuDong: b.tuDong !== undefined ? !!b.tuDong : cu.tuDong,
      thu: b.thu !== undefined ? Number(b.thu) : cu.thu,
      gio: b.gio !== undefined ? String(b.gio) : cu.gio,
    };
    if (!TEN_THU[moi.thu]) return res.status(400).json({ error: 'Ngày gửi chỉ từ thứ Hai tới Chủ nhật' });
    if (!GIO_RE.test(moi.gio)) return res.status(400).json({ error: 'Giờ gửi chưa đúng, ví dụ đúng: 17:30' });
    db.upsert('cambridge_cai_dat', { khoa: 'lich', giaTri: JSON.stringify(moi), capNhatLuc: new Date().toISOString() }, ['khoa']);
    db.audit(req.user.id, 'cambridge-lich-cai-dat', 'lich', moi);
    res.json({ ...moi, nhan: nhanCaiDat(moi) });
  });

  // Ảnh của một bài. ĐI QUA CANH QUYỀN, không phục vụ tĩnh: một tờ Home
  // Connection của nhóm có thể có ảnh các bé đang làm việc.
  app.get('/api/cambridge/anh/:file', (req, res) => {
    const file = String(req.params.file || '');
    // TRA BẰNG CHỈ MỤC (Đ158). Bản cũ quét cả bảng bài bằng `LIKE '%…%'` cho
    // MỖI tấm ảnh — một trang Home Connection mười ảnh là mười lượt quét.
    let chu = null;
    const dong = db.first('cambridge_anh', 'SELECT baiId FROM cambridge_anh WHERE file = ?', [file]);
    if (dong) chu = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [dong.baiId]);
    if (!chu) {
      // ĐƯỜNG LÙI, GIỮ CÓ CHỦ Ý. Chỉ mục dựng lại được nhưng vẫn có thể lệch
      // (một bản sao lưu khôi phục nửa chừng, một lần ghi hỏng). Rơi về cách
      // cũ thì chậm, nhưng ảnh vẫn ra đúng — thà chậm còn hơn báo "không tìm
      // thấy" cho một tấm ảnh vẫn nằm nguyên trên đĩa.
      //
      // Nối chuỗi thay vì nhúng biến vào chuỗi mẫu: ký tự đại diện của SQL
      // đứng ngay sau một biến nhúng sẽ trùng với dấu hiệu mà bộ canh QUY TẮC
      // 4 đi tìm.
      const mau = '%' + file + '%';
      chu = db.all('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE anh LIKE ?', [mau])
        .find(b => tachAnh(b.anh).includes(file)) || null;
      if (chu) dongBoAnh(chu.id, chu.anh);   // vá lại chỉ mục ngay tại chỗ
    }
    if (!chu) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
    if (!xemDuoc(chu, req.user)) return res.status(403).json({ error: 'Không có quyền xem ảnh này' });
    // Bài ngoài thời gian áp dụng (Đ260m): tên tệp nằm trong gói JSON gia
    // đình nhận từ tuần trước, nên cắt ở đường liệt kê thôi là chưa đủ.
    if (req.user.role === 'parent' && !baiDangApDung(chu)) {
      return res.status(403).json({ error: LOI_NGOAI_KHOANG });
    }

    // ĐÂY MỚI LÀ CHỐT CHẶN THẬT CỦA LUẬT ẢNH NHÓM Ở PHÂN HỆ NÀY.
    //
    // Đường này trả về đúng các byte của tấm ảnh. Lọc ở đường liệt kê chỉ làm
    // ảnh không hiện trên màn hình; ai biết tên tệp vẫn tải được thẳng qua đây,
    // mà tên tệp thì không bí mật — nó nằm trong gói JSON gia đình đó đã nhận ở
    // lần xem trước, TRƯỚC khi nhà kia rút đồng ý. Kiểm đồng ý phải đứng TRƯỚC
    // phép kiểm tệp có tồn tại: hỏi ngược thứ tự thì câu "không tìm thấy ảnh"
    // vô tình xác nhận rằng người hỏi đáng lẽ được xem, chỉ là tệp đã mất.
    if (req.user.role === 'parent' && !anhHienVoiGiaDinh(chu)) {
      return res.status(403).json({
        error: 'Ảnh này chưa hiện với gia đình: trong nhóm có bé mà gia đình chưa đồng ý chia sẻ ảnh',
      });
    }
    // Và chốt tương ứng cho Marketing. Cắt ở đường liệt kê là chưa đủ: tên tệp
    // nằm trong gói JSON họ đã nhận ở lần xem trước.
    if (laTruyenThong(req.user) && !anhHienVoiTruyenThong(chu)) {
      return res.status(403).json({ error: LOI_TRUYEN_THONG });
    }
    const duong = uploads.pathOf(file);
    if (!duong || !uploads.exists(file)) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
    res.setHeader('Content-Type', uploads.mimeOf(file));
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(duong);
  });

  // =========================================================================
  // ĐĂNG — VIỆC CỦA VĂN PHÒNG
  // =========================================================================
  //
  // Nhà trường nói rõ "văn phòng đăng lên, phụ huynh đọc". Cô không đăng: nội
  // dung Cambridge là chương trình của cả trường, và một tờ gửi nhầm nhóm thì
  // không rút lại được khỏi điện thoại đã đọc.
  //
  // `requireRole` để rộng tới 'teacher' một cách CÓ CHỦ Ý: nếu chặn ngay ở đó
  // thì cô nhận câu "Không có quyền thực hiện" cụt lủn. Hàm này chặn thật, và
  // nói được một câu có ích — kèm chỉ đường sang phần thuộc về cô.
  function chanNeuKhongPhaiVanPhong(req, res) {
    if (req.user.role === 'admin') return false;
    res.status(403).json({
      error: 'Nội dung Cambridge và Kết nối ở nhà do văn phòng đăng. '
        + 'Cô có mục "Cùng con ở nhà" theo tuần ở phân hệ Hành trình học tập.',
    });
    return true;
  }

  function lamSach(req, b, cu) {
    const tieuDe = chuoi(b.tieuDe !== undefined ? b.tieuDe : (cu || {}).tieuDe, TOI_DA_TIEU_DE);
    if (!tieuDe) return { loi: 'Cần một tiêu đề cho bài đăng' };

    const loai = chuoi(b.loai !== undefined ? b.loai : (cu || {}).loai, 20) || 'cambridge';
    if (!LOAI.includes(loai)) return { loi: 'Loại bài đăng không hợp lệ' };

    const phamVi = chuoi(b.phamVi !== undefined ? b.phamVi : (cu || {}).phamVi, 20) || 'truong';
    if (!PHAM_VI.includes(phamVi)) return { loi: 'Phạm vi gửi không hợp lệ' };

    let campusId = '';
    let classId = '';
    if (phamVi === 'coso') {
      campusId = chuoi(b.campusId !== undefined ? b.campusId : (cu || {}).campusId, 40);
      if (!db.findCampus(campusId)) return { loi: 'Chưa chọn cơ sở, hoặc cơ sở không tồn tại' };
      if (!db.canAccessCampus(req.user, campusId)) return { loi: 'Không có quyền đăng cho cơ sở này' };
    }
    if (phamVi === 'nhom') {
      classId = chuoi(b.classId !== undefined ? b.classId : (cu || {}).classId, 40);
      if (!db.findClass(classId)) return { loi: 'Chưa chọn nhóm, hoặc nhóm không tồn tại' };
      if (!db.canAccessClass(req.user, classId)) return { loi: 'Không có quyền đăng cho nhóm này' };
    }
    // GỬI CẢ TRƯỜNG THÌ PHẢI LÀ NGƯỜI CỦA CẢ TRƯỜNG.
    //
    // Quản lý một cơ sở gửi được cho cơ sở mình và các nhóm của mình, nhưng
    // không gửi được cho hai cơ sở kia — cùng luật với thực đơn ở N15.
    if (phamVi === 'truong' && db.phamViCoSo(req.user) !== null) {
      return {
        loi: 'Gửi cho cả trường thì cần tài khoản quản trị toàn hệ thống. '
          + 'Quản lý cơ sở gửi được cho cơ sở mình hoặc cho một nhóm.',
      };
    }

    const tuanRaw = chuoi(b.tuan !== undefined ? b.tuan : (cu || {}).tuan, 10);
    const tuan = tuanRaw ? (NGAY_RE.test(tuanRaw) ? thuHaiCua(tuanRaw) : null) : '';
    if (tuan === null) return { loi: 'Tuần chưa đúng dạng, ví dụ đúng: 2026-09-07' };

    return {
      loai, tieuDe, phamVi, campusId, classId, tuan,
      noiDung: chuoi(b.noiDung !== undefined ? b.noiDung : (cu || {}).noiDung, TOI_DA_NOI_DUNG),
    };
  }

  // KHUNG của bài (Đ143). KHÔNG GỬI = KHÔNG ĐỤNG TỚI, cùng luật với ô tích ảnh:
  // màn hình cũ không gửi trường này thì khung đã có vẫn còn nguyên.
  // Trả { khung } (có thể null = không đổi) hoặc { loi }.
  function lamSachKhung(b) {
    if (!b || b.khung === undefined) return { khung: null };
    const k = b.khung || {};
    const blockId = chuoi(k.blockId, 40);
    if (blockId && !blockCua(blockId)) return { loi: 'Block đã chọn không còn — cô chọn lại block nhé' };
    const luaTuoi = chuoi(k.luaTuoi, 5);
    if (!LUA_TUOI.includes(luaTuoi)) return { loi: 'Lứa tuổi chỉ có 3–4, 4–5, 5–6 hoặc mọi lứa' };
    const tuanSo = Math.floor(Number(k.tuanSo) || 0);
    if (tuanSo < 0 || tuanSo > TUAN_TOI_DA) return { loi: `Số tuần trong block từ 1 tới ${TUAN_TOI_DA}` };
    return {
      khung: {
        blockId, tuanSo, luaTuoi,
        monHoc: chuoi(k.monHoc, 200),
        chuDe: chuoi(k.chuDe, 300),
        tuVung: chuoi(k.tuVung, TOI_DA_O_KHUNG),
        songChant: chuoi(k.songChant, TOI_DA_O_KHUNG),
        ketNoiONha: chuoi(k.ketNoiONha, TOI_DA_O_KHUNG),
      },
    };
  }
  function ghiKhung(baiId, khung) {
    if (!khung) return;
    const co = khungCua(baiId);
    const luc = new Date().toISOString();
    if (co) db.update('cambridge_bai_khung', baiId, { ...khung, ghiLuc: luc }, 'baiId');
    else db.insert('cambridge_bai_khung', { baiId, ...khung, ghiLuc: luc });
  }

  // HOẠT ĐỘNG CỦA WEEKLY PLAN (Đ239f). Cùng luật với khung: KHÔNG GỬI = KHÔNG
  // ĐỤNG TỚI. Gửi danh sách thì nó THAY toàn bộ — kể cả danh sách rỗng.
  // Phần tử rỗng hẳn bị bỏ (mẫu soạn luôn gửi đủ các khối, kể cả khối chưa
  // điền). Quá ba thì từ chối chứ không cắt: cắt là hoạt động văn phòng đã gõ
  // biến mất mà không ai được báo.
  // Trả { hoatDong } (null = không đổi) hoặc { loi }.
  function lamSachHoatDong(b) {
    if (!b || b.hoatDong === undefined) return { hoatDong: null };
    if (!Array.isArray(b.hoatDong)) {
      return { loi: 'Phần hoạt động gửi lên chưa đúng dạng — cô tải lại màn rồi thử lại nhé' };
    }
    const ds = b.hoatDong.map((h) => {
      const o = h && typeof h === 'object' ? h : {};
      return {
        hoatDong: chuoi(o.hoatDong, 200),
        chuDe: chuoi(o.chuDe, 300),
        tuVung: chuoi(o.tuVung, TOI_DA_O_KHUNG),
        mucTieu: chuoi(o.mucTieu, TOI_DA_O_KHUNG),
      };
    }).filter(h => h.hoatDong || h.chuDe || h.tuVung || h.mucTieu);
    if (ds.length > TOI_DA_HOAT_DONG) return { loi: `Mỗi Weekly Plan tối đa ${TOI_DA_HOAT_DONG} hoạt động` };
    return { hoatDong: ds };
  }
  function ghiHoatDong(baiId, ds) {
    if (!ds) return;
    const luc = new Date().toISOString();
    db.tx(() => {
      db.run('DELETE FROM cambridge_bai_hoat_dong WHERE baiId = ?', [baiId]);
      ds.forEach((h, i) => db.insert('cambridge_bai_hoat_dong', { baiId, thuTu: i + 1, ...h, ghiLuc: luc }));
    });
  }

  // HOẠT ĐỘNG THỨ NHẤT CHÉP VÀO KHUNG CŨ, chỉ với Weekly Plan. Màn hình đời
  // cũ còn trong bộ nhớ đệm điện thoại chỉ biết đọc khung — nó vẫn thấy hoạt
  // động đầu tiên thay vì một tờ trống. Các ô khác của khung (block, tuần,
  // lứa, Song / Chant) giữ đúng như vừa gửi, hoặc như đang có nếu không gửi.
  const O_KHUNG = ['blockId', 'tuanSo', 'luaTuoi', 'monHoc', 'chuDe', 'tuVung', 'songChant', 'ketNoiONha'];
  function khungKemHoatDong(baiId, loai, khung, ds) {
    if (loai !== 'cambridge' || !ds) return khung;
    const goc = khung || khungCua(baiId);
    if (!goc && !ds.length) return null;
    const ra = { blockId: '', tuanSo: 0, luaTuoi: '', songChant: '', ketNoiONha: '' };
    for (const t of O_KHUNG) if (goc && goc[t] != null) ra[t] = goc[t];
    const dau = ds[0] || {};
    return { ...ra, monHoc: dau.hoatDong || '', chuDe: dau.chuDe || '', tuVung: dau.tuVung || '' };
  }

  // KHOẢNG "ÁP DỤNG TỪ … ĐẾN …" (Đ260m). Cùng luật với khung: KHÔNG GỬI =
  // KHÔNG ĐỤNG TỚI. Gửi null hoặc hai ô rỗng = bỏ khoảng riêng, bài quay về
  // áp dụng theo tuần gửi tới gia đình.
  // Trả { doi: false } | { doi: true, khoang: {tuNgay, denNgay} | null } | { loi }.
  function lamSachKhoang(b) {
    if (!b || b.apDung === undefined) return { doi: false };
    if (b.apDung !== null && typeof b.apDung !== 'object') {
      return { loi: 'Thời gian áp dụng gửi lên chưa đúng dạng — cô tải lại màn rồi thử lại nhé' };
    }
    const a = b.apDung || {};
    const tuNgay = chuoi(a.tuNgay, 10);
    const denNgay = chuoi(a.denNgay, 10);
    if (!tuNgay && !denNgay) return { doi: true, khoang: null };
    if (!tuNgay || !denNgay) {
      return { loi: 'Cần cả ngày bắt đầu và ngày kết thúc áp dụng — hoặc để trống cả hai ô' };
    }
    if (!ngayThat(tuNgay) || !ngayThat(denNgay)) {
      return { loi: 'Ngày áp dụng chưa đúng, ví dụ đúng: 2026-11-23' };
    }
    if (denNgay < tuNgay) return { loi: 'Ngày kết thúc áp dụng phải từ ngày bắt đầu trở đi' };
    const soNgay = (Date.parse(`${denNgay}T00:00:00Z`) - Date.parse(`${tuNgay}T00:00:00Z`)) / 86400000 + 1;
    if (soNgay > KHOANG_TOI_DA_NGAY) {
      return { loi: `Một bài áp dụng tối đa ${KHOANG_TOI_DA_NGAY} ngày — chia thành nhiều bài theo block nhé` };
    }
    return { doi: true, khoang: { tuNgay, denNgay } };
  }
  // Có khoảng riêng thì `tuan` đi theo thứ Hai của ngày bắt đầu, để thứ tự
  // xếp ở đường liệt kê vẫn đúng. Bỏ khoảng mà không gửi tuần thì bỏ luôn tuần
  // cũ — người soạn vừa nói "không giới hạn riêng", không phải "tuần cũ".
  function tuanTheoKhoang(s, kh, b) {
    if (!kh.doi) return s;
    if (kh.khoang) return { ...s, tuan: thuHaiCua(kh.khoang.tuNgay) };
    return b.tuan === undefined ? { ...s, tuan: '' } : s;
  }
  function ghiKhoang(baiId, kh) {
    if (!kh.doi) return;
    if (!kh.khoang) {
      db.run('DELETE FROM cambridge_bai_khoang WHERE baiId = ?', [baiId]);
      return;
    }
    db.run(`INSERT INTO cambridge_bai_khoang (baiId, tuNgay, denNgay, ghiLuc) VALUES (?, ?, ?, ?)
            ON CONFLICT(baiId) DO UPDATE SET tuNgay = excluded.tuNgay, denNgay = excluded.denNgay, ghiLuc = excluded.ghiLuc`,
    [baiId, kh.khoang.tuNgay, kh.khoang.denNgay, new Date().toISOString()]);
  }

  // STORY — mục chung của Weekly Plan, cạnh Song / Chant. Không gửi = không đổi.
  function lamSachStory(b) {
    if (!b || b.story === undefined) return null;
    return chuoi(b.story, TOI_DA_O_KHUNG);
  }
  function ghiStory(baiId, story) {
    if (story === null) return;
    if (!story && !db.first('cambridge_bai_them', 'SELECT baiId FROM cambridge_bai_them WHERE baiId = ?', [baiId])) return;
    db.run(`INSERT INTO cambridge_bai_them (baiId, story, ghiLuc) VALUES (?, ?, ?)
            ON CONFLICT(baiId) DO UPDATE SET story = excluded.story, ghiLuc = excluded.ghiLuc`,
    [baiId, story, new Date().toISOString()]);
  }

  // =========================================================================
  // CHỈ MỤC ẢNH THEO TÊN TỆP (Đ158 — món 2 của Đ120)
  // =========================================================================
  //
  // `cambridge_bai.anh` vẫn là NGUỒN SỰ THẬT. Bảng `cambridge_anh` chỉ là
  // "tên tệp → bài nào", dựng lại được bất cứ lúc nào từ cột ấy. Nên chỗ nào
  // ghi cột `anh` thì gọi `dongBoAnh` ngay sau đó, và nếu quên thì lượt khởi
  // động sau tự dựng bù (xem `dungLaiChiMucAnh`).
  function dongBoAnh(baiId, anh) {
    try {
      const ten = tachAnh(anh);
      db.tx(() => {
        db.run('DELETE FROM cambridge_anh WHERE baiId = ?', [baiId]);
        const luc = new Date().toISOString();
        for (const f of ten) {
          db.run(`INSERT INTO cambridge_anh (file, baiId, ghiLuc) VALUES (?, ?, ?)
                  ON CONFLICT(file) DO UPDATE SET baiId = excluded.baiId, ghiLuc = excluded.ghiLuc`,
          [f, baiId, luc]);
        }
      });
    } catch (err) {
      // Chỉ mục hỏng thì đường tra ảnh tự rơi về cách cũ (quét bảng) — chậm,
      // nhưng vẫn ra đúng ảnh. Không được để việc đăng bài của cô hỏng theo.
      console.error(`[cambridge] không ghi được chỉ mục ảnh: ${err.message}`);
    }
  }

  // Dựng bù cho những bài có ảnh mà chưa có dòng nào trong chỉ mục.
  //
  // Chạy MỘT LẦN lúc nạp phân hệ. Bài đã có dòng thì bỏ qua, nên khởi động lại
  // mười lần cũng không làm gì thêm; và trường chưa bật Cambridge thì bảng bài
  // rỗng, câu này gần như miễn phí.
  function dungLaiChiMucAnh() {
    try {
      const thieu = db.all('cambridge_bai',
        `SELECT b.id AS id, b.anh AS anh FROM cambridge_bai b
          WHERE b.anh <> '' AND NOT EXISTS (SELECT 1 FROM cambridge_anh a WHERE a.baiId = b.id)`);
      for (const b of thieu) dongBoAnh(b.id, b.anh);
      if (thieu.length) console.log(`[cambridge] dựng lại chỉ mục ảnh cho ${thieu.length} bài.`);
    } catch (err) {
      console.error(`[cambridge] không dựng lại được chỉ mục ảnh: ${err.message}`);
    }
  }
  dungLaiChiMucAnh();

  // Nhận danh sách ảnh dạng data URL, trả { anh } hoặc { loi }.
  function nhanAnh(ds) {
    if (!Array.isArray(ds)) return { anh: null };
    if (ds.length > TOI_DA_ANH) return { loi: `Mỗi bài tối đa ${TOI_DA_ANH} ảnh` };
    const ten = [];
    for (const a of ds) {
      if (!a) continue;
      try { ten.push(uploads.saveDataUrl(a).file); }
      catch (err) { return { loi: err.message || 'Ảnh không hợp lệ' }; }
    }
    return { anh: ten.join('\n') };
  }

  // Đọc ô tích từ thân yêu cầu. KHÔNG GỬI = KHÔNG ĐỤNG TỚI, cùng luật với
  // `luuHoSoBe`: màn hình cũ còn trong bộ nhớ đệm điện thoại không gửi trường
  // này, và nó không được vô tình biến một bài đã đánh dấu thành chưa đánh dấu.
  function ghiCoTich(baiId, b) {
    if (!b || b.anhCoMatBe === undefined) return;
    ghiAnhCoMatBe(baiId, !!b.anhCoMatBe);
  }

  app.post('/api/cambridge', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const s = lamSach(req, req.body || {}, null);
    if (s.loi) return res.status(400).json({ error: s.loi });
    const kh = lamSachKhung(req.body || {});
    if (kh.loi) return res.status(400).json({ error: kh.loi });
    const hd = lamSachHoatDong(req.body || {});
    if (hd.loi) return res.status(400).json({ error: hd.loi });
    const ad = lamSachKhoang(req.body || {});
    if (ad.loi) return res.status(400).json({ error: ad.loi });
    const a = nhanAnh((req.body || {}).anh);
    if (a.loi) return res.status(400).json({ error: a.loi });

    const luc = new Date().toISOString();
    const rec = {
      id: db.nextId('cam'), ...tuanTheoKhoang(s, ad, req.body || {}), anh: a.anh || '',
      congBoLuc: null, nguoiDang: req.user.id, taoLuc: luc, capNhatLuc: luc,
    };
    db.insert('cambridge_bai', rec);
    dongBoAnh(rec.id, rec.anh);
    ghiKhoang(rec.id, ad);
    ghiCoTich(rec.id, req.body || {});
    ghiKhung(rec.id, khungKemHoatDong(rec.id, rec.loai, kh.khung, hd.hoatDong));
    ghiHoatDong(rec.id, hd.hoatDong);
    ghiStory(rec.id, lamSachStory(req.body || {}));
    db.audit(req.user.id, 'cambridge-tao', rec.id, { loai: rec.loai, phamVi: rec.phamVi });
    res.status(201).json(keml(rec, req.user));
  });

  app.put('/api/cambridge/:id', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const cu = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [req.params.id]);
    if (!cu) return res.status(404).json({ error: 'Không tìm thấy bài đăng' });
    if (!xemDuoc(cu, req.user)) return res.status(403).json({ error: 'Bài đăng ngoài phạm vi của mình' });

    const s = lamSach(req, req.body || {}, cu);
    if (s.loi) return res.status(400).json({ error: s.loi });
    const kh = lamSachKhung(req.body || {});
    if (kh.loi) return res.status(400).json({ error: kh.loi });
    const hd = lamSachHoatDong(req.body || {});
    if (hd.loi) return res.status(400).json({ error: hd.loi });
    const ad = lamSachKhoang(req.body || {});
    if (ad.loi) return res.status(400).json({ error: ad.loi });
    const patch = { ...tuanTheoKhoang(s, ad, req.body || {}), capNhatLuc: new Date().toISOString() };
    const a = nhanAnh((req.body || {}).anh);
    if (a.loi) return res.status(400).json({ error: a.loi });
    if (a.anh !== null) {
      // Ảnh cũ không còn ai trỏ tới thì bỏ tệp đi.
      const giu = new Set(tachAnh(a.anh));
      for (const f of tachAnh(cu.anh)) {
        if (!giu.has(f)) { try { uploads.remove(f); } catch (_) { /* tệp đã mất thì thôi */ } }
      }
      patch.anh = a.anh;
    }

    db.update('cambridge_bai', cu.id, patch);
    if (patch.anh !== undefined) dongBoAnh(cu.id, patch.anh);
    ghiKhoang(cu.id, ad);
    db.audit(req.user.id, 'cambridge-sua', cu.id, { phamVi: patch.phamVi });
    ghiCoTich(cu.id, req.body || {});
    ghiKhung(cu.id, khungKemHoatDong(cu.id, s.loai, kh.khung, hd.hoatDong));
    ghiHoatDong(cu.id, hd.hoatDong);
    ghiStory(cu.id, lamSachStory(req.body || {}));
    res.json(keml(db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [cu.id]), req.user));
  });

  // Công bố là một BƯỚC RIÊNG, không phải hệ quả của việc bấm Lưu.
  app.post('/api/cambridge/:id/cong-bo', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const b = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [req.params.id]);
    if (!b) return res.status(404).json({ error: 'Không tìm thấy bài đăng' });
    if (!xemDuoc(b, req.user)) return res.status(403).json({ error: 'Bài đăng ngoài phạm vi của mình' });
    if (b.congBoLuc) return res.status(400).json({ error: 'Bài này đã công bố rồi' });
    // MẪU SOẠN WEEKLY PLAN KHÔNG CÒN Ô NỘI DUNG (góp ý 06/10, mục 5). Nội dung
    // của nó nằm ở khung (Hoạt động, Chủ đề, Từ vựng, Song/Chant) và tệp kèm —
    // nên một tờ chỉ có những thứ ấy vẫn gửi được. Tờ TRỐNG HẲN vẫn bị chặn y
    // như trước, cùng câu báo.
    if (!chuoi(b.noiDung, 10) && !tachAnh(b.anh).length && !coNoiDungKhac(b.id)) {
      return res.status(400).json({ error: 'Bài chưa có nội dung hay ảnh nào để gửi tới gia đình' });
    }
    const luc = new Date().toISOString();
    db.update('cambridge_bai', b.id, { congBoLuc: luc, capNhatLuc: luc });
    db.audit(req.user.id, 'cambridge-cong-bo', b.id, { phamVi: b.phamVi });
    // BÁO GIA ĐÌNH TỪNG BÉ ĐÚNG LỨA (Đ143). Đi đường thông báo riêng của bé
    // chứ không đường thông báo nhóm: tờ lứa 3–4 không rung điện thoại của nhà
    // có bé 4–5. Việc phụ — hỏng cũng không làm hỏng công bố.
    // Bài chưa tới (hoặc đã qua) thời gian áp dụng thì chưa rung điện thoại:
    // tin báo trỏ tới một bài mà màn hình gia đình chưa hiện là tin báo hỏng.
    const soBao = baiDangApDung({ ...b, congBoLuc: luc }) ? baoGiaDinh(b) : 0;
    res.json({ ok: true, id: b.id, daCongBo: true, congBoLuc: luc, soGiaDinhDuocBao: soBao });
  });

  // Thu hồi: gỡ khỏi màn hình gia đình, KHÔNG xoá chữ đã viết.
  app.post('/api/cambridge/:id/thu-hoi', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const b = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [req.params.id]);
    if (!b) return res.status(404).json({ error: 'Không tìm thấy bài đăng' });
    if (!xemDuoc(b, req.user)) return res.status(403).json({ error: 'Bài đăng ngoài phạm vi của mình' });
    if (!b.congBoLuc) return res.status(400).json({ error: 'Bài này chưa công bố' });
    db.update('cambridge_bai', b.id, { congBoLuc: null, capNhatLuc: new Date().toISOString() });
    db.audit(req.user.id, 'cambridge-thu-hoi', b.id, {});
    res.json({ ok: true, id: b.id, daCongBo: false });
  });

  // Tờ không có chữ ở ô Nội dung vẫn có gì để gửi không: khung có chữ, có
  // hoạt động hay Story (Đ239f), hoặc có tệp kèm. Dùng cho Weekly Plan, mẫu
  // soạn không còn ô Nội dung.
  function coNoiDungKhac(baiId) {
    const k = khungCua(baiId);
    if (k && ['monHoc', 'chuDe', 'tuVung', 'songChant', 'ketNoiONha'].some(t => chuoi(k[t], 10))) return true;
    // Dòng hoạt động không bao giờ rỗng hẳn (`lamSachHoatDong` đã bỏ).
    if (db.first('cambridge_bai_hoat_dong', 'SELECT baiId FROM cambridge_bai_hoat_dong WHERE baiId = ? LIMIT 1', [baiId])) return true;
    if (storyCua(baiId)) return true;
    return !!db.first('cambridge_tep', 'SELECT id FROM cambridge_tep WHERE baiId = ? LIMIT 1', [baiId]);
  }

  // Bé này có thuộc chương trình Cambridge không: nhóm KHÔNG khai là nhà trẻ,
  // và bé đã vào một lứa (từ 36 tháng). Cùng luật với ô trên trang chủ
  // (`/pham-vi`) — một câu, hai chỗ dùng, để tin báo không trỏ tới một mục mà
  // màn hình của gia đình ấy không có.
  function beTrongChuongTrinh(be) {
    if (luaNhom.khaiCua(db, be.classId) === 'nha-tre') return false;
    return !!luaTuoiCuaBe(be.dob, homNay());
  }

  // Báo gia đình từng bé trong phạm vi bài, lọc theo lứa. Trả số bé được báo.
  //
  // KHÔNG BÁO NHÀ NHÀ TRẺ (góp ý 06/10, mục 5: *"mục này sẽ không xuất hiện
  // trong ứng dụng của PH và giáo viên lứa tuổi nhà trẻ"*). Trước đây tờ "mọi
  // lứa" rung cả điện thoại nhà bé 14 tháng, mà bấm vào thì trang chủ của họ
  // không có ô Cambridge. Đường ĐỌC thì vẫn mở như cũ — chỉ thôi đẩy tin.
  function baoGiaDinh(bai) {
    let so = 0;
    try {
      const khung = khungCua(bai.id);
      const nhom = nhomTrongPhamVi(bai);
      if (!nhom.length) return 0;
      const marks = nhom.map(() => '?').join(',');
      const ds = db.all('students',
        `SELECT id, name, dob, classId FROM students WHERE active = 1 AND classId IN (${marks})`, nhom);
      const tenLoai = TEN_LOAI[bai.loai] || TEN_LOAI.cambridge;
      for (const be of ds) {
        if (!beTrongChuongTrinh(be)) continue;
        if (khung && khung.luaTuoi && luaHienTai(be) !== khung.luaTuoi) continue;
        tbb.gui({
          studentId: be.id,
          loai: 'cambridge',
          tieuDe: `${tenLoai}: ${bai.tieuDe}`,
          noiDung: chuoi(bai.noiDung, 160) || 'Mở Cambridge & Kết nối ở nhà để đọc.',
          // Mở thẳng đúng tab của loại bài — màn không còn tab "Tất cả".
          hash: `#/cambridge/${LOAI.includes(bai.loai) ? bai.loai : 'cambridge'}`,
          nguoiTao: bai.nguoiDang,
        });
        so += 1;
      }
    } catch (_) { /* việc phụ */ }
    return so;
  }

  // =========================================================================
  // BLOCK CỦA CHƯƠNG TRÌNH — văn phòng soạn, mọi người đọc (Đ143)
  // =========================================================================
  function lamSachBlock(b, cu) {
    const ten = chuoi(b.ten !== undefined ? b.ten : (cu || {}).ten, TOI_DA_TEN_BLOCK);
    if (!ten) return { loi: 'Cần tên block, ví dụ: Block 1' };
    const luaTuoi = chuoi(b.luaTuoi !== undefined ? b.luaTuoi : (cu || {}).luaTuoi, 5);
    if (!LUA_TUOI.includes(luaTuoi)) return { loi: 'Lứa tuổi chỉ có 3–4, 4–5, 5–6 hoặc mọi lứa' };
    const tuNgay = chuoi(b.tuNgay !== undefined ? b.tuNgay : (cu || {}).tuNgay, 10);
    const denNgay = chuoi(b.denNgay !== undefined ? b.denNgay : (cu || {}).denNgay, 10);
    if (tuNgay && !NGAY_RE.test(tuNgay)) return { loi: 'Ngày bắt đầu chưa đúng dạng, ví dụ đúng: 2026-09-08' };
    if (denNgay && !NGAY_RE.test(denNgay)) return { loi: 'Ngày kết thúc chưa đúng dạng, ví dụ đúng: 2026-10-17' };
    if (tuNgay && denNgay && denNgay < tuNgay) return { loi: 'Ngày kết thúc phải sau ngày bắt đầu' };
    const thuTu = Math.floor(Number(b.thuTu !== undefined ? b.thuTu : (cu || {}).thuTu) || 0);
    return {
      ten, luaTuoi, tuNgay, denNgay, thuTu,
      mucTieu: chuoi(b.mucTieu !== undefined ? b.mucTieu : (cu || {}).mucTieu, TOI_DA_MUC_TIEU),
    };
  }

  // Ô Cambridge có hiện với người này không (Đ193, việc 12).
  //
  // Nhà trường chốt (A8): bỏ mục Cambridge khỏi app phụ huynh nhóm nhà trẻ.
  //
  // Dùng đúng cơ chế `dieuKienHien` đã có sẵn cho Nhật ký ngày — một đường API
  // trả `{ hien }`, trang chủ tự ẩn ô. Không dựng cơ chế thứ hai cho cùng một
  // việc.
  //
  // CHỈ ẨN Ô, KHÔNG CHẶN API. Bài đã đăng vẫn đọc được với ai có quyền, để dữ
  // liệu đã có không bao giờ thành "không đọc được" — cùng luật đã ghi ở
  // `/api/nhatky/pham-vi`.
  //
  // Văn phòng LUÔN thấy — văn phòng nhìn cả trường.
  //
  // CÔ NHÀ TRẺ THÌ KHÔNG (góp ý 06/10, mục 5): *"mục này sẽ không xuất hiện
  // trong ứng dụng của PH và GIÁO VIÊN lứa tuổi nhà trẻ"*. Trước đợt này cô
  // nào cũng thấy. Nay cô thấy khi ít nhất MỘT bé trong các nhóm của cô thuộc
  // chương trình — cùng một câu hỏi với gia đình (`beTrongChuongTrinh`). Cô
  // dạy cả nhóm nhà trẻ lẫn nhóm mẫu giáo thì vẫn thấy. Cô chưa phụ trách
  // nhóm nào thì giữ như cũ (thấy) — ẩn đi là cô không biết mục này có tồn tại.
  app.get('/api/cambridge/pham-vi', (req, res) => {
    if (req.user.role === 'admin') return res.json({ hien: true });
    const ds = db.studentsOf(req.user) || [];
    if (req.user.role === 'teacher' && !ds.length) return res.json({ hien: true });
    // Hiện khi có ÍT NHẤT MỘT con đã vào chương trình. Nhà có bé nhà trẻ và bé
    // mẫu giáo thì vẫn thấy — ẩn đi là bé lớn mất mục của mình.
    res.json({ hien: ds.some(beTrongChuongTrinh) });
  });

  // =========================================================================
  // MÀN CỦA VĂN PHÒNG: NHÌN CHƯƠNG TRÌNH THEO TỪNG LỨA (Đ206, việc 13)
  // =========================================================================
  //
  // Mã đã tách đủ ba lứa từ Đ187, nhưng văn phòng chưa có chỗ nào nhìn theo
  // lứa. Câu họ cần trả lời rất cụ thể: *"lứa 5–6 năm nay có mấy bé, và đã có
  // bài nào cho lứa ấy chưa"* — hôm nay phải mở từng bài ra đếm bằng mắt.
  //
  // ĐÂY LÀ BẢN KIỂM KÊ CHƯƠNG TRÌNH, KHÔNG PHẢI BẢN ĐÁNH GIÁ TRẺ. Ranh giới
  // ấy quyết định mọi thứ màn này được phép trả về:
  //
  //   • ĐẾM BÉ THEO LỨA thì được — đó là nhóm theo tuổi, cùng loại với danh
  //     sách nhóm lớp. Không phải một cách đặt bé trên dưới nhau.
  //   • ĐẾM BÀI THEO LỨA thì được — đó là kiểm kê tài liệu CỦA TRƯỜNG.
  //   • TUYỆT ĐỐI KHÔNG đếm "bé này đã học mấy bài", không phần trăm, không
  //     thanh tiến độ, không xếp bé nào trước bé nào. QUY TẮC 4, và ở màn này
  //     nó đặc biệt dễ trượt vì đã có sẵn cả danh sách bé lẫn danh sách bài —
  //     ghép hai thứ lại là ra đúng cái bảng bị cấm.
  //   • Và lứa CHƯA CÓ BÀI NÀO không được trình bày như một khoảng trống cần
  //     lấp: máy chỉ nói con số, màn hình nói "chưa có bài nào cho lứa này".
  app.get('/api/cambridge/theo-lua', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;

    // Chỉ nhóm trong phạm vi của người hỏi — quản lý cơ sở 1 không đếm bé của
    // cơ sở 2. `db.classIdsOf` đã lo tầng cơ sở (bài học Đ202).
    const nhom = db.classIdsOf(req.user)
      .map(id => db.findClass(id))
      .filter(c => c && c.active !== false && c.active !== 0);

    const theoLua = new Map(LUA_TUOI.filter(Boolean).map(ma => [ma, []]));
    const ngoaiChuongTrinh = [];
    for (const lop of nhom) {
      // NHÓM ĐÃ KHAI LÀ NHÀ TRẺ THÌ ĐỨNG NGOÀI, kể cả khi có bé đủ 36 tháng
      // (Đ193): lời khai của trường thắng ngày sinh của từng bé.
      const laNhaTre = luaNhom.khaiCua(db, lop.id) === 'nha-tre';
      for (const be of db.all('students',
        'SELECT id, name, dob FROM students WHERE classId = ? AND active = 1 ORDER BY name COLLATE NOCASE',
        [lop.id])) {
        const lua = laNhaTre ? '' : luaTuoiCuaBe(be.dob, homNay());
        const dong = { studentId: be.id, hoTen: be.name, tenNhom: lop.name };
        if (lua && theoLua.has(lua)) theoLua.get(lua).push(dong);
        else ngoaiChuongTrinh.push({ ...dong, viSao: laNhaTre ? 'nhóm nhà trẻ' : 'chưa tới tuổi' });
      }
    }

    // Kiểm kê BÀI theo lứa. Bài khai "mọi lứa" đếm riêng chứ không cộng vào
    // từng lứa — cộng vào là con số của mỗi lứa trông đầy hơn thực tế, và văn
    // phòng tưởng lứa ấy đã đủ tài liệu.
    //
    // LỨA NẰM Ở BẢNG KHUNG, KHÔNG Ở BẢNG BÀI. `cambridge_bai` giữ tiêu đề và
    // nội dung; `cambridge_bai_khung` giữ phần Block/Week/lứa của khuôn trường
    // gửi (Đ143). Bản đầu của đường này hỏi `cambridge_bai.luaTuoi` và nhận
    // "no such column" — bài canh bắt ngay ở lượt chạy đầu tiên.
    //
    // Bài KHÔNG có dòng khung thì coi như "mọi lứa": đó đúng là cách
    // `blockHopLua` đang đọc nó ở đường liệt kê, nên hai chỗ nói cùng một
    // chuyện.
    const demBai = new Map(LUA_TUOI.filter(Boolean).map(ma => [ma, 0]));
    let baiMoiLua = 0;
    {
      const khung = new Map(db.all('cambridge_bai_khung', 'SELECT baiId, luaTuoi FROM cambridge_bai_khung')
        .map(k => [k.baiId, k.luaTuoi || '']));
      for (const x of db.all('cambridge_bai', 'SELECT id FROM cambridge_bai')) {
        const l = khung.get(x.id) || '';
        if (!l) baiMoiLua += 1;
        else if (demBai.has(l)) demBai.set(l, demBai.get(l) + 1);
      }
    }

    res.json({
      baiMoiLua,
      lua: LUA_TUOI.filter(Boolean).map(ma => ({
        ma,
        ten: TEN_LUA_TUOI[ma],
        soBe: theoLua.get(ma).length,
        danhSachBe: theoLua.get(ma),
        soBai: demBai.get(ma),
      })),
      // Bé ngoài chương trình: nói ra để văn phòng không tưởng app bỏ quên
      // bé, và nói kèm LÝ DO. Đây là trạng thái ĐÚNG của các bé ấy — bé 20
      // tháng không ở trong chương trình tiếng Anh là chuyện bình thường, và
      // màn hình không được trình bày nó như một việc còn dở.
      ngoaiChuongTrinh,
      soNhom: nhom.length,
    });
  });

  app.get('/api/cambridge/block', (req, res) => {
    const cacCon = luaTuoiCuaCon(req.user);
    res.json({ blocks: danhSachBlock().filter(b => blockHopLua(b, cacCon)), luaTuoi: LUA_TUOI.map(ma => ({ ma, ten: TEN_LUA_TUOI[ma] })) });
  });

  app.post('/api/cambridge/block', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const s = lamSachBlock(req.body || {}, null);
    if (s.loi) return res.status(400).json({ error: s.loi });
    const luc = new Date().toISOString();
    const rec = { id: db.nextId('cbl'), ...s, nguoiTao: req.user.id, taoLuc: luc, capNhatLuc: luc };
    db.insert('cambridge_block', rec);
    db.audit(req.user.id, 'cambridge-block-tao', rec.id, { ten: rec.ten, luaTuoi: rec.luaTuoi });
    res.status(201).json(rec);
  });

  app.put('/api/cambridge/block/:id', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const cu = blockCua(chuoi(req.params.id, 40));
    if (!cu) return res.status(404).json({ error: 'Không tìm thấy block này' });
    const s = lamSachBlock(req.body || {}, cu);
    if (s.loi) return res.status(400).json({ error: s.loi });
    db.update('cambridge_block', cu.id, { ...s, capNhatLuc: new Date().toISOString() });
    db.audit(req.user.id, 'cambridge-block-sua', cu.id, { ten: s.ten });
    res.json(blockCua(cu.id));
  });

  // =========================================================================
  // TỆP PDF / WORD KÈM BÀI (Đ143) — đi qua canh quyền như ảnh
  // =========================================================================
  function tenTepSach(ten, ext) {
    // Tên hiển thị khi tải về: bỏ ký tự điều khiển và dấu ngoặc kép, giữ tiếng Việt.
    const goc = chuoi(ten, TOI_DA_TEN_TEP).replace(/[\x00-\x1f"\\/]/g, '').trim();
    const co = goc || `tai-lieu.${ext}`;
    return co.toLowerCase().endsWith(`.${ext}`) ? co : `${co}.${ext}`;
  }

  app.post('/api/cambridge/:id/tep', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const b = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!b) return res.status(404).json({ error: 'Không tìm thấy bài đăng' });
    if (!xemDuoc(b, req.user)) return res.status(403).json({ error: 'Bài đăng ngoài phạm vi của mình' });
    const ds = (req.body || {}).tep;
    if (!Array.isArray(ds) || !ds.length) return res.status(400).json({ error: 'Chưa chọn tệp nào' });
    const dangCo = tepCua(b.id).length;
    if (dangCo + ds.length > TOI_DA_TEP) {
      return res.status(400).json({ error: `Mỗi bài kèm tối đa ${TOI_DA_TEP} tệp` });
    }
    const daLuu = [];
    try {
      for (const t of ds) {
        const r = uploads.saveTaiLieuDataUrl((t || {}).dataUrl);
        daLuu.push({ id: db.nextId('ctp'), baiId: b.id, file: r.file, tenGoc: tenTepSach((t || {}).ten, r.ext), bytes: r.bytes, taoLuc: new Date().toISOString() });
      }
      db.tx(() => { for (const t of daLuu) db.insert('cambridge_tep', t); });
    } catch (err) {
      for (const t of daLuu) uploads.removeTaiLieu(t.file);
      return res.status(400).json({ error: err.message || 'Tệp không hợp lệ' });
    }
    db.update('cambridge_bai', b.id, { capNhatLuc: new Date().toISOString() });
    db.audit(req.user.id, 'cambridge-tep-them', b.id, { so: daLuu.length });
    res.status(201).json({ ok: true, tep: tepCua(b.id) });
  });

  app.delete('/api/cambridge/:id/tep/:tepId', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuKhongPhaiVanPhong(req, res)) return;
    const b = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [chuoi(req.params.id, 40)]);
    if (!b) return res.status(404).json({ error: 'Không tìm thấy bài đăng' });
    if (!xemDuoc(b, req.user)) return res.status(403).json({ error: 'Bài đăng ngoài phạm vi của mình' });
    const t = db.first('cambridge_tep', 'SELECT * FROM cambridge_tep WHERE id = ? AND baiId = ?', [chuoi(req.params.tepId, 40), b.id]);
    if (!t) return res.status(404).json({ error: 'Không tìm thấy tệp' });
    db.remove('cambridge_tep', t.id);
    uploads.removeTaiLieu(t.file);
    db.audit(req.user.id, 'cambridge-tep-xoa', b.id, { tenGoc: t.tenGoc });
    res.json({ ok: true, tep: tepCua(b.id) });
  });

  // Tải một tệp. Kiểm quyền TRƯỚC khi kiểm tệp có tồn tại, cùng lý do với ảnh.
  app.get('/api/cambridge/tep/:tepId', (req, res) => {
    const t = db.first('cambridge_tep', 'SELECT * FROM cambridge_tep WHERE id = ?', [chuoi(req.params.tepId, 40)]);
    if (!t) return res.status(404).json({ error: 'Không tìm thấy tệp' });
    const chu = db.first('cambridge_bai', 'SELECT * FROM cambridge_bai WHERE id = ?', [t.baiId]);
    if (!chu || !xemDuoc(chu, req.user)) return res.status(403).json({ error: 'Không có quyền tải tệp này' });
    const cacCon = luaTuoiCuaCon(req.user);
    if (!hopLua(khungCua(chu.id), cacCon, chu)) return res.status(403).json({ error: 'Tệp này thuộc bài dành cho lứa tuổi khác' });
    if (req.user.role === 'parent' && !baiDangApDung(chu)) return res.status(403).json({ error: LOI_NGOAI_KHOANG });
    const duong = uploads.pathOfTaiLieu(t.file);
    if (!duong || !uploads.existsTaiLieu(t.file)) return res.status(404).json({ error: 'Tệp không còn trên máy chủ' });
    res.setHeader('Content-Type', uploads.mimeOfTaiLieu(t.file));
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(t.tenGoc)}`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(duong);
  });

  void homNay;
};
