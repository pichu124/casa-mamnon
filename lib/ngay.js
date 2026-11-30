// MỘT ĐỊNH NGHĨA DUY NHẤT CHO CHỮ "HÔM NAY".
//
// VÌ SAO TỆP NÀY TỒN TẠI
//
// Trước tệp này, app có HAI câu trả lời khác nhau cho cùng một câu hỏi:
//
//   • Tám phân hệ mầm non hỏi `new Date().toISOString().slice(0, 10)` — ngày
//     theo giờ UTC.
//   • Các màn lõi (điểm danh, thực đơn, trang chủ, album, sức khoẻ) hỏi
//     `getFullYear()/getMonth()/getDate()` — ngày theo giờ của MÁY CHỦ.
//
// Việt Nam là UTC+7, nên từ 0 giờ tới 7 giờ sáng hai bên nói hai ngày khác
// nhau. Mà 7 giờ sáng chính là lúc cô điểm danh và chốt báo ăn.
//
// Đây không phải lỗi hiển thị. `tienan_chot` có UNIQUE (ngay, classId): cô
// chốt báo ăn lúc 6 giờ 50 thì bản ghi rơi vào NGÀY HÔM TRƯỚC và ĐÈ LÊN con
// số hôm trước — mất dữ liệu, âm thầm, mỗi sáng.
//
// VÌ SAO ĐÓNG CỨNG UTC+7 CHỨ KHÔNG DÙNG GIỜ MÁY CHỦ
//
// Ba lẽ, xếp theo mức quan trọng:
//
//   1. Trường ở Việt Nam, cả ba cơ sở. Không có tình huống nào mà một múi giờ
//      khác là câu trả lời đúng.
//   2. Giờ máy chủ là thứ ĐỔI ÂM THẦM. Máy thử đặt ở nước ngoài, máy thật là
//      VPS trong nước theo mục N7 — mà VPS thuê về thường đặt sẵn UTC. Nếu
//      "hôm nay" phụ thuộc biến môi trường TZ thì một lần dọn nhà là lệch ngày
//      cả trường, và không ai phát hiện cho tới cuối tháng khi bảng tiền ăn
//      không khớp.
//   3. Việt Nam không có giờ mùa hè và giữ UTC+7 từ 1975. Một con số cố định
//      ở đây là ĐÚNG CHÍNH XÁC, không phải xấp xỉ cho tiện.
//
// Muốn đổi múi giờ thì sửa đúng một dòng dưới đây, và bài canh trong
// test/mot-hom-nay.test.mjs sẽ bắt mọi chỗ lén quay về cách cũ.
const LECH_PHUT = 7 * 60;   // Việt Nam: UTC+7, không có giờ mùa hè

const os = require('os');
const path = require('path');

// Ngày (YYYY-MM-DD) theo giờ Việt Nam của một mốc thời gian bất kỳ.
function ngayCua(moc) {
  const t = moc instanceof Date ? moc.getTime() : Number(moc);
  if (!Number.isFinite(t)) return '';
  return new Date(t + LECH_PHUT * 60000).toISOString().slice(0, 10);
}

// ĐỒNG HỒ THỬ (Đ263) — CHỈ CHO MÁY THỬ, KHÔNG BAO GIỜ CHO MÁY THẬT.
//
// Thứ Bảy, Chủ nhật, ngày học bù chỉ thử được vào đúng ngày ấy. Đặt
// `CASA_GIO_THU=2026-12-05T10:30` (giờ Việt Nam) thì `homNay()` và `bayGio()`
// chạy như thể bây giờ là lúc đó: độ lệch tính MỘT lần lúc nạp tệp, đồng hồ
// vẫn trôi bình thường từ mốc ấy.
//
// Lệch "hôm nay" trên máy thật là đè dữ liệu: `tienan_chot` có UNIQUE (ngay,
// classId), chốt báo ăn nhầm ngày là ghi lên con số của ngày khác. Nên biến
// chỉ có hiệu lực khi CẢ HAI điều kiện cùng đúng:
//   • NODE_ENV khác 'production';
//   • DATA_DIR để trống, hoặc nằm trong thư mục tạm của hệ điều hành.
// Dữ liệu thật không bao giờ nằm trong thư mục tạm, nên lỡ đặt nhầm biến trên
// máy của trường thì nó cũng không có tác dụng.
//
// `ngayCua()`, `gioCua()` và `LECH_PHUT` KHÔNG đổi: chúng đọc một mốc đã biết,
// không hỏi "bây giờ". Mốc ghi vào cơ sở dữ liệu (`createdAt`, `taoLuc`…) vẫn
// là giờ thật.
function trongThuMucTam(thuMuc) {
  const tuongDoi = path.relative(path.resolve(os.tmpdir()), path.resolve(thuMuc));
  return tuongDoi === '' || (!tuongDoi.startsWith('..') && !path.isAbsolute(tuongDoi));
}

function lechDongHoThu(env) {
  const gio = String(env.CASA_GIO_THU || '').trim();
  if (!gio) return 0;
  if (env.NODE_ENV === 'production') {
    console.warn('[ngay] Bỏ qua CASA_GIO_THU: máy chủ đang chạy NODE_ENV=production.');
    return 0;
  }
  if (env.DATA_DIR && !trongThuMucTam(env.DATA_DIR)) {
    console.warn('[ngay] Bỏ qua CASA_GIO_THU: DATA_DIR không nằm trong thư mục tạm.');
    return 0;
  }
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(gio);
  const moc = m ? Date.parse(`${m[1]}T${m[2]}:${m[3]}:00Z`) : NaN;
  if (Number.isNaN(moc)) {
    console.warn(`[ngay] Bỏ qua CASA_GIO_THU="${gio}": cần dạng YYYY-MM-DDTHH:MM.`);
    return 0;
  }
  console.warn(`[ngay] ĐỒNG HỒ THỬ: "bây giờ" là ${m[1]} ${m[2]}:${m[3]} giờ Việt Nam (CASA_GIO_THU).`);
  return moc - LECH_PHUT * 60000 - Date.now();
}

const LECH_THU_MS = lechDongHoThu(process.env);

// Hôm nay, theo giờ Việt Nam.
function homNay() {
  return ngayCua(Date.now() + LECH_THU_MS);
}

// Tháng này (YYYY-MM), theo giờ Việt Nam.
function thangNay() {
  return homNay().slice(0, 7);
}

// Giờ phút (HH:MM) theo giờ Việt Nam — dùng cho những chỗ ghi mốc trong ngày.
function gioCua(moc) {
  const t = moc instanceof Date ? moc.getTime() : Number(moc);
  if (!Number.isFinite(t)) return '';
  return new Date(t + LECH_PHUT * 60000).toISOString().slice(11, 16);
}

function bayGio() {
  return gioCua(Date.now() + LECH_THU_MS);
}

// KHOẢNG THỜI GIAN UTC ỨNG VỚI MỘT NGÀY VIỆT NAM.
//
// Dùng khi phải lọc những bản ghi lưu MỐC THỜI GIAN (ISO đầy đủ, giờ UTC) theo
// một NGÀY của trường.
//
// Cách hay bị viết nhầm là cắt chuỗi trong SQL: `substr(taoLuc, 1, 10) = ?`.
// Nó gọn, nó chạy, và nó cắt ra ngày theo giờ UTC — tức là một định nghĩa
// "hôm nay" THỨ BA, nằm trong câu SQL nên không bộ canh nào quét mã JavaScript
// nhìn thấy. Sáng sớm ở Việt Nam thì bản ghi vừa tạo rơi vào ngày hôm trước và
// biến mất khỏi màn hình của cô.
//
// Trả về [từ, đến) — nửa mở, để không bao giờ đếm hai lần mốc nửa đêm.
function khoangUtcCuaNgay(ngayStr) {
  const dau = Date.parse(`${ngayStr}T00:00:00Z`);
  if (Number.isNaN(dau)) return ['', ''];
  const goc = dau - LECH_PHUT * 60000;
  return [new Date(goc).toISOString(), new Date(goc + 86400000).toISOString()];
}

module.exports = { LECH_PHUT, ngayCua, homNay, thangNay, gioCua, bayGio, khoangUtcCuaNgay };
