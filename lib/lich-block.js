// LỊCH BLOCK CỦA NHÓM — SỔ ĐĂNG KÝ CHO PHÂN HỆ KHÁC HỎI (góp ý 09/12, mục 14).
//
// Lịch block Cambridge của từng nhóm nằm trong phân hệ "Kế hoạch của bé"
// (`kehoachbe`, mục 6: sửa được ngày bắt đầu và ngày kết thúc từng block).
// Phân hệ Cambridge cần biết "tuần này là Block mấy · Tuần mấy của nhóm" để
// gắn Letter / Weekly Plan đúng tuần — nhưng KHÔNG được đọc thẳng bảng của
// `kehoachbe` (modules/README.md: đọc chéo phải hỏi công tắc trước).
//
// Cùng cách với `lib/huy-hieu.js`:
//
//   • Phân hệ giữ lịch tự đăng ký hàm đọc. Bên hỏi chỉ gọi hàm ở đây, không
//     biết tên bảng nào.
//   • Chưa ai đăng ký, phân hệ đăng ký đang TẮT hoặc đang lỗi, hay hàm đọc ném
//     lỗi → trả `null`, KHÔNG BAO GIỜ ném. Gỡ hẳn `kehoachbe` thì phân hệ
//     Cambridge vẫn chạy, chỉ là không biết tuần block (Nguyên tắc số 1).
//   • Hàm đọc lỗi thì ghi log MỘT lần cho mỗi phân hệ, không ghi mỗi lượt gọi.
//   • Chỉ MỘT phân hệ giữ lịch: phân hệ thứ hai xin đăng ký thì bị từ chối
//     (xem `dangKy`), không âm thầm thay nguồn đang có.
//
// Hàm đọc KHÔNG tự lọc quyền: nó nhận mã nhóm / mã bé, bên gọi phải tự kiểm
// `db.canAccessClass` / `db.canAccessStudent` trước khi đưa kết quả ra màn hình.
const modules = require('./modules');

const LUA = new Set(['3-4', '4-5', '5-6', '']);
const NGAY_ISO = /^\d{4}-\d{2}-\d{2}$/;

let nguon = null;
const daGhiLoi = new Set();

// nguonMoi = { lichNhom(classId) → [{ soBlock, tuNgay, denNgay }], luaCuaBe(studentId) → '3-4'|'4-5'|'5-6'|'' }
//
// MỘT NGUỒN DUY NHẤT, AI ĐĂNG KÝ TRƯỚC GIỮ (09/12, sau Đ281). Trước đây phân hệ
// nào đăng ký sau thì lặng lẽ thay phân hệ trước: thêm một phân hệ thứ hai có
// "lịch" của riêng nó là Cambridge đọc nhầm lịch, số tuần và lịch dự kiến gửi
// gia đình lệch ngày mà không ai thấy dấu vết. Nay phân hệ KHÁC tên xin đăng
// ký khi đã có nguồn thì bị TỪ CHỐI và ghi log rõ ràng — nguồn cũ giữ nguyên.
// Cùng một phân hệ đăng ký lại (nạp lại mã) thì vẫn được thay như cũ.
const daBaoTranh = new Set();
function dangKy(key, nguonMoi) {
  if (!key || !nguonMoi || typeof nguonMoi.lichNhom !== 'function'
    || typeof nguonMoi.luaCuaBe !== 'function') return false;
  if (nguon && nguon.key !== String(key)) {
    if (!daBaoTranh.has(String(key))) {
      daBaoTranh.add(String(key));
      console.error(`[lich-block] phân hệ "${key}" xin giữ lịch block nhưng "${nguon.key}" đã giữ — từ chối, lịch vẫn đọc từ "${nguon.key}".`);
    }
    return false;
  }
  nguon = { key: String(key), lichNhom: nguonMoi.lichNhom, luaCuaBe: nguonMoi.luaCuaBe };
  daGhiLoi.delete(String(key));
  return true;
}

// Gọi một hàm của nguồn đang đăng ký; mọi đường hỏng đều ra `undefined`.
function goi(ten, thamSo) {
  const n = nguon;
  if (!n) return undefined;
  try {
    if (!modules.dangBat(n.key)) return undefined;
    return n[ten](thamSo);
  } catch (err) {
    if (!daGhiLoi.has(n.key)) {
      daGhiLoi.add(n.key);
      console.error(`[lich-block] phân hệ "${n.key}" đọc lịch lỗi: ${err && err.message}`);
    }
    return undefined;
  }
}

function ngayHopLe(s) {
  if (typeof s !== 'string' || !NGAY_ISO.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Số ngày kể từ 1970-01-01 (theo lịch, không theo múi giờ).
const soNgay = (s) => Math.round(Date.parse(`${s}T00:00:00Z`) / 86400000);
// Thứ Hai của tuần chứa ngày `n` (1970-01-01 là thứ Năm → lệch 3).
const thuHai = (n) => n - ((n + 3) % 7);

// Danh sách block đã làm sạch: bỏ dòng thiếu số block / ngày sai / ngày ngược.
function lichNhom(classId) {
  const ds = goi('lichNhom', classId);
  if (!Array.isArray(ds)) return null;
  return ds
    .filter(b => b && Number.isInteger(Number(b.soBlock)) && Number(b.soBlock) > 0
      && ngayHopLe(b.tuNgay) && ngayHopLe(b.denNgay) && b.tuNgay <= b.denNgay)
    .map(b => ({ soBlock: Number(b.soBlock), tuNgay: b.tuNgay, denNgay: b.denNgay }))
    .sort((a, b) => (a.tuNgay < b.tuNgay ? -1 : a.tuNgay > b.tuNgay ? 1 : a.soBlock - b.soBlock));
}

// MỘT LUẬT CHO MỌI BÊN HỎI (Đ281): một tuần thứ Hai → Chủ nhật thuộc block có
// NHIỀU ngày thứ Hai–thứ Sáu nằm trong block nhất; bằng nhau thì block bắt đầu
// trước; tuần không có ngày thứ Hai–thứ Sáu nào trong block nào thì không thuộc
// block nào. Số tuần = thứ tự của tuần ấy trong các tuần được gán cho block.
//
// Vì sao không lấy "tuần chứa ngày bắt đầu": block cũ rút về thứ Sáu, block mới
// bắt đầu thứ Bảy thì tuần ấy bị đếm là Tuần 1 của block mới, trong khi cả năm
// ngày học vẫn là block cũ — Tuần 1 thật (tuần kế tiếp) thành Tuần 2 và mẫu
// Tuần 1 không bao giờ được gửi.
function soNgayHocTrongTuan(b, th) {
  const tu = Math.max(soNgay(b.tuNgay), th);
  const den = Math.min(soNgay(b.denNgay), th + 4);
  return den >= tu ? den - tu + 1 : 0;
}
// `ds` đã sắp theo ngày bắt đầu, nên giữ block đứng trước khi bằng nhau.
function chuCuaTuan(ds, th) {
  let chu = null;
  let nhieuNhat = 0;
  for (const b of ds) {
    const n = soNgayHocTrongTuan(b, th);
    if (n > nhieuNhat) { chu = b; nhieuNhat = n; }
  }
  return chu;
}

// Block · Tuần của tuần chứa `ngayISO`, theo luật ở trên. Không thuộc block nào → null.
function tuanCua(classId, ngayISO) {
  if (!ngayHopLe(ngayISO)) return null;
  const ds = lichNhom(classId);
  if (!ds) return null;
  const th = thuHai(soNgay(ngayISO));
  const b = chuCuaTuan(ds, th);
  if (!b) return null;
  let soTuan = 0;
  for (let w = thuHai(soNgay(b.tuNgay)); w <= th; w += 7) {
    if (chuCuaTuan(ds, w) === b) soTuan += 1;
  }
  return { soBlock: b.soBlock, soTuan };
}

function luaCuaBe(studentId) {
  const lua = goi('luaCuaBe', studentId);
  if (lua === undefined) return null;
  return LUA.has(lua) ? lua : '';
}

module.exports = { dangKy, lichNhom, tuanCua, luaCuaBe };
