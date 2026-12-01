// KHO THỰC ĐƠN MẪU VÀ LỊCH XOAY VÒNG (Đ260d).
//
// Góp ý 18/11: *"Thực đơn sẽ có 4 thực đơn mẫu lặp đi lặp lại, đôi khi điều
// chỉnh chút theo nhà cung cấp… văn phòng setup từ thời gian này tới thời gian
// này dùng thực đơn 1, sau đó tự động tới 2, 3, 4 rồi quay vòng về 1. Cho quyền
// sửa lại thực đơn cụ thể theo từng tuần sau khi chọn từ thực đơn mẫu."*
//
// MỘT MẪU = MỘT TUẦN T2–T6. Một đoạn lịch là "từ Thứ Hai A tới ngày B, xoay
// vòng [M1, M2, M3, M4]": tuần thứ k của đoạn dùng thuTu[k % n]. Mẫu dài hai
// tuần thì ghi lặp ([M1, M1, M2…]).
//
// THỨ TỰ ƯU TIÊN KHI GIẢI THỰC ĐƠN MỘT NGÀY CỦA CƠ SỞ X — chỉ ở đúng tệp này:
//
//   1. dòng riêng của X trong `menu_campus`
//   2. mẫu theo lịch của X
//   3. dòng dùng chung trong `menus`
//   4. mẫu theo lịch dùng chung
//
// Đây là luật "riêng cơ sở thắng chung" có sẵn từ Đ91, nối dài thêm một lớp mẫu
// ở mỗi phạm vi. Dòng thật luôn thắng mẫu của cùng phạm vi, nên "sửa riêng một
// tuần" chỉ là ghi dòng thật như văn phòng vẫn làm.
//
// AI SỬA LUẬT ƯU TIÊN CHỈ SỬA Ở `giai` DƯỚI ĐÂY. Màn thực đơn, thẻ "Hôm nay",
// tệp Excel và Nhật ký đều hỏi về đây; chép thêm một bản luật ở chỗ khác là
// đúng lỗi Nhật ký từng mắc (đọc `menus` mà quên `menu_campus`).
//
// QUÁ KHỨ KHÔNG BỊ VIẾT LẠI (Nguyên tắc số 1, điều 3). Mẫu giải lúc đọc, nên
// sửa mẫu là mọi tuần dùng nó đổi theo — kể cả tuần đã ăn xong. Vì vậy trước
// mỗi lần sửa mẫu hay sửa/huỷ lịch, `chotQuaKhu` chép thực đơn đang giải của
// các ngày tới hôm nay thành dòng thật. Nhật ký tháng trước giữ đúng món đã ăn.
//
// Chiều ngược lại cũng vậy: đặt hay sửa một đoạn lịch phủ lên ngày đã qua thì
// mẫu KHÔNG áp cho ngày đó. Mốc là `capNhatLuc` của đoạn lịch (theo giờ Việt
// Nam): mẫu chỉ áp cho ngày SAU mốc. Mọi đường đổi `capNhatLuc` (sửa, huỷ)
// đều `chotQuaKhu` trước, nên ngày đã ăn theo mẫu trước lần sửa đã thành dòng
// thật; ngày chưa từng có món thì vẫn trống — bếp không đăng gì hôm đó.
const db = require('./db');
const ngay = require('./ngay');

const TOI_DA_MAU = 12;          // số mẫu mỗi phạm vi
const TOI_DA_THU_TU = 12;       // số tuần một vòng xoay
const TOI_DA_NGAY_LICH = 731;   // một đoạn lịch dài tối đa hai năm
const TOI_DA_NGAY_GIAI = 800;   // khoảng ngày một lần giải

function congNgay(ngayStr, n) {
  const t = Date.parse(`${ngayStr}T00:00:00Z`);
  if (Number.isNaN(t)) return '';
  return new Date(t + n * 86400000).toISOString().slice(0, 10);
}

// Thứ Hai = 0 … Chủ nhật = 6.
function lechThuHai(ngayStr) {
  const t = Date.parse(`${ngayStr}T00:00:00Z`);
  return (new Date(t).getUTCDay() + 6) % 7;
}

const thuHaiCua = (d) => congNgay(d, -lechThuHai(d));
const soNgayGiua = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
const phamVi = (campusId) => (campusId ? String(campusId) : '');

function docJson(s, macDinh) {
  if (s && typeof s === 'object') return s;
  try { return JSON.parse(s); } catch (_) { return macDinh; }
}

// Một ngày của mẫu có món không. Bữa có tên mà chưa có món là "chưa soạn".
function coMon(meals) {
  return Array.isArray(meals) && meals.some(m => m && Array.isArray(m.items) && m.items.length);
}

// ---------------------------------------------------------------------------
// MẪU
// ---------------------------------------------------------------------------

function docMau(r) {
  if (!r) return null;
  const ngayMau = docJson(r.ngay, {});
  return {
    id: r.id, campusId: r.campusId || '', so: Number(r.so) || 0, ten: r.ten || '',
    ngay: ngayMau && typeof ngayMau === 'object' ? ngayMau : {},
    nguoiSua: r.nguoiSua || null, capNhatLuc: r.capNhatLuc || null,
  };
}

const tenMau = (m) => m.ten || `Thực đơn ${m.so}`;
const tomTatMau = (m) => ({ id: m.id, so: m.so, ten: tenMau(m) });

function dsMau(campusId) {
  return db.all('menu_mau', 'SELECT * FROM menu_mau WHERE campusId = ? ORDER BY so', [phamVi(campusId)]).map(docMau);
}

function layMau(id) {
  return docMau(db.first('menu_mau', 'SELECT * FROM menu_mau WHERE id = ?', [String(id || '')]));
}

// `ngayMau` đã được bên gọi làm sạch: {"0": [bữa], …, "4": [bữa]}.
function themMau(campusId, { ten = '', ngay: ngayMau = {} } = {}, nguoiSua = null) {
  const pv = phamVi(campusId);
  const dangCo = db.count('SELECT COUNT(*) FROM menu_mau WHERE campusId = ?', [pv]);
  if (dangCo >= TOI_DA_MAU) return { loi: `Mỗi bếp giữ tối đa ${TOI_DA_MAU} thực đơn mẫu. Sửa một mẫu đang có thay vì thêm mới nhé.` };
  const so = db.count('SELECT COALESCE(MAX(so), 0) FROM menu_mau WHERE campusId = ?', [pv]) + 1;
  const rec = {
    id: db.nextId('mmau'), campusId: pv, so, ten: String(ten || '').trim().slice(0, 60) || `Thực đơn ${so}`,
    ngay: JSON.stringify(ngayMau || {}), nguoiSua, capNhatLuc: new Date().toISOString(),
  };
  db.insert('menu_mau', rec);
  return { mau: docMau(rec) };
}

// Sửa mẫu. Chốt quá khứ TRƯỚC, trong cùng giao dịch: tuần đã ăn xong giữ món cũ.
function suaMau(id, { ten, ngay: ngayMau } = {}, nguoiSua = null) {
  const cu = layMau(id);
  if (!cu) return { loi: 'Không tìm thấy thực đơn mẫu này' };
  const patch = { nguoiSua, capNhatLuc: new Date().toISOString() };
  if (ten !== undefined) patch.ten = String(ten || '').trim().slice(0, 60) || `Thực đơn ${cu.so}`;
  if (ngayMau !== undefined) patch.ngay = JSON.stringify(ngayMau || {});
  db.tx(() => {
    if (ngayMau !== undefined) chotQuaKhu(cu.campusId);
    db.update('menu_mau', cu.id, patch);
  });
  return { mau: layMau(cu.id) };
}

// ---------------------------------------------------------------------------
// LỊCH XOAY VÒNG
// ---------------------------------------------------------------------------

function docLich(r) {
  if (!r) return null;
  const thuTu = docJson(r.thuTu, []);
  return {
    id: r.id, campusId: r.campusId || '', tuNgay: r.tuNgay, denNgay: r.denNgay,
    thuTu: Array.isArray(thuTu) ? thuTu.map(String) : [], huy: !!Number(r.huy),
    nguoiSua: r.nguoiSua || null, capNhatLuc: r.capNhatLuc || null,
  };
}

// Ngày (giờ Việt Nam) đoạn lịch được đặt / sửa lần cuối: mẫu chỉ áp cho ngày sau đó.
const mocCua = (l) => ngay.ngayCua(Date.parse(l.capNhatLuc || ''));

function dsLich(campusId, { caHuy = false } = {}) {
  return db.all('menu_lich_xoay',
    `SELECT * FROM menu_lich_xoay WHERE campusId = ? ${caHuy ? '' : 'AND huy = 0'} ORDER BY tuNgay`,
    [phamVi(campusId)]).map(docLich);
}

function layLich(id) {
  return docLich(db.first('menu_lich_xoay', 'SELECT * FROM menu_lich_xoay WHERE id = ?', [String(id || '')]));
}

function ngayHopLe(s) {
  const t = String(s || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return null;
  const nam = Number(t.slice(0, 4));
  if (nam < 2020 || nam > 2100) return null;
  return congNgay(t, 0) === t ? t : null;
}

// Kiểm một đoạn lịch trước khi ghi. Trả { loi } hoặc { tuNgay, denNgay, thuTu }.
function kiemLich(campusId, { tuNgay, denNgay, thuTu } = {}, boQuaId = null) {
  const pv = phamVi(campusId);
  const tu0 = ngayHopLe(tuNgay);
  const den = ngayHopLe(denNgay);
  if (!tu0 || !den) return { loi: 'Ngày bắt đầu và ngày kết thúc cần đúng dạng, ví dụ 2026-12-07' };
  const tu = thuHaiCua(tu0);
  if (den < tu) return { loi: 'Ngày kết thúc phải sau ngày bắt đầu' };
  if (soNgayGiua(tu, den) > TOI_DA_NGAY_LICH) return { loi: 'Một đoạn lịch dài tối đa hai năm. Chia thành nhiều đoạn nhé.' };
  if (!Array.isArray(thuTu) || !thuTu.length || thuTu.length > TOI_DA_THU_TU) {
    return { loi: `Chọn từ 1 đến ${TOI_DA_THU_TU} thực đơn mẫu theo thứ tự dùng` };
  }
  const cuaPhamVi = new Set(dsMau(pv).map(m => m.id));
  const ds = thuTu.map(x => String(x || ''));
  if (ds.some(x => !cuaPhamVi.has(x))) return { loi: 'Có thực đơn mẫu không thuộc bếp này. Chọn lại trong kho của bếp đang soạn nhé.' };
  const chong = dsLich(pv).find(l => l.id !== boQuaId && !(den < l.tuNgay || tu > l.denNgay));
  if (chong) {
    return { loi: `Trùng thời gian với đoạn lịch ${ddmmyyyy(chong.tuNgay)} – ${ddmmyyyy(chong.denNgay)}. `
      + 'Rút ngắn hay huỷ đoạn đó trước nhé.' };
  }
  return { tuNgay: tu, denNgay: den, thuTu: ds };
}

const ddmmyyyy = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;

function themLich(campusId, duLieu, nguoiSua = null) {
  const pv = phamVi(campusId);
  const k = kiemLich(pv, duLieu);
  if (k.loi) return k;
  const rec = {
    id: db.nextId('mlich'), campusId: pv, tuNgay: k.tuNgay, denNgay: k.denNgay,
    thuTu: JSON.stringify(k.thuTu), huy: 0, nguoiSua, capNhatLuc: new Date().toISOString(),
  };
  // Không cần chốt: lịch mới không áp cho ngày tới hôm nay (xem `mocCua`).
  db.insert('menu_lich_xoay', rec);
  return { lich: docLich(rec) };
}

function suaLich(id, duLieu, nguoiSua = null) {
  const cu = layLich(id);
  if (!cu || cu.huy) return { loi: 'Không tìm thấy đoạn lịch này' };
  const k = kiemLich(cu.campusId, {
    tuNgay: duLieu.tuNgay ?? cu.tuNgay, denNgay: duLieu.denNgay ?? cu.denNgay, thuTu: duLieu.thuTu ?? cu.thuTu,
  }, cu.id);
  if (k.loi) return k;
  db.tx(() => {
    chotQuaKhu(cu.campusId, [[cu.tuNgay, cu.denNgay]]);
    db.update('menu_lich_xoay', cu.id, {
      tuNgay: k.tuNgay, denNgay: k.denNgay, thuTu: JSON.stringify(k.thuTu), nguoiSua, capNhatLuc: new Date().toISOString(),
    });
  });
  return { lich: layLich(cu.id) };
}

// Huỷ = đặt cờ, không xoá dòng: còn tra lại được lịch cũ đã chạy thế nào.
function huyLich(id, nguoiSua = null) {
  const cu = layLich(id);
  if (!cu || cu.huy) return { loi: 'Không tìm thấy đoạn lịch này' };
  db.tx(() => {
    chotQuaKhu(cu.campusId, [[cu.tuNgay, cu.denNgay]]);
    db.update('menu_lich_xoay', cu.id, { huy: 1, nguoiSua, capNhatLuc: new Date().toISOString() });
  });
  return { lich: layLich(cu.id) };
}

// ---------------------------------------------------------------------------
// GIẢI THỰC ĐƠN
// ---------------------------------------------------------------------------

// Bộ tra mẫu của MỘT phạm vi: nạp lịch và mẫu một lần, hỏi nhiều ngày.
function boTraMau(campusId) {
  const pv = phamVi(campusId);
  const lich = dsLich(pv).map(l => ({ ...l, moc: mocCua(l) }));
  const mau = lich.length ? new Map(dsMau(pv).map(m => [m.id, m])) : new Map();
  return (date) => {
    const lech = lechThuHai(date);
    if (lech > 4) return null;
    const l = lich.find(x => x.tuNgay <= date && date <= x.denNgay);
    if (!l || !l.thuTu.length || date <= l.moc) return null;
    const k = Math.floor(soNgayGiua(l.tuNgay, thuHaiCua(date)) / 7);
    const m = mau.get(l.thuTu[k % l.thuTu.length]);
    if (!m) return null;
    const meals = m.ngay[String(lech)];
    if (!coMon(meals)) return null;
    return { mau: tomTatMau(m), meals };
  };
}

// Chỉ lớp mẫu của MỘT phạm vi ('' = dùng chung).
function mauTheoNgay(campusId, date) {
  return boTraMau(campusId)(date);
}

// Bốn lớp, có ghi `nguon` để `chotQuaKhu` và đường nạp Excel biết ngày đó
// đang đến từ đâu: 'coso' | 'mau-coso' | 'chung' | 'mau-chung'.
function giai(campusId, tu, den) {
  const ra = new Map();
  if (!ngayHopLe(tu) || !ngayHopLe(den) || den < tu) return ra;
  const cuoi = soNgayGiua(tu, den) > TOI_DA_NGAY_GIAI ? congNgay(tu, TOI_DA_NGAY_GIAI) : den;
  const chung = new Map(db.all('menus',
    'SELECT * FROM menus WHERE date BETWEEN ? AND ?', [tu, cuoi]).map(m => [m.date, m]));
  const rieng = campusId
    ? new Map(db.all('menu_campus',
      'SELECT * FROM menu_campus WHERE campusId = ? AND date BETWEEN ? AND ?', [campusId, tu, cuoi]).map(m => [m.date, m]))
    : new Map();
  const mauCoSo = campusId ? boTraMau(campusId) : () => null;
  const mauChung = boTraMau('');
  for (let d = tu; d && d <= cuoi; d = congNgay(d, 1)) {
    const r = rieng.get(d);
    if (r) { ra.set(d, { date: d, meals: r.meals, rieng: true, capNhatLuc: r.capNhatLuc, tuMau: null, nguon: 'coso' }); continue; }
    const mc = mauCoSo(d);
    if (mc) { ra.set(d, { date: d, meals: mc.meals, rieng: true, tuMau: mc.mau, nguon: 'mau-coso' }); continue; }
    const c = chung.get(d);
    if (c) { ra.set(d, { date: d, meals: c.meals, rieng: false, tuMau: null, nguon: 'chung' }); continue; }
    const mg = mauChung(d);
    if (mg) ra.set(d, { date: d, meals: mg.meals, rieng: false, tuMau: mg.mau, nguon: 'mau-chung' });
  }
  return ra;
}

// Thực đơn đã gộp của một khoảng ngày: Map date → {date, meals, rieng,
// capNhatLuc?, tuMau: null | {id, so, ten}}. Chưa có lịch nào thì kết quả
// đúng bằng luật cũ "riêng cơ sở thắng chung".
function giaiKhoang(campusId, tu, den) {
  const ra = new Map();
  for (const [d, x] of giai(campusId || null, tu, den)) {
    const { nguon, ...congKhai } = x;
    if (nguon !== 'coso') delete congKhai.capNhatLuc;
    ra.set(d, congKhai);
  }
  return ra;
}

// Món đang lấy từ mẫu của một ngày, khi phạm vi CHƯA có dòng thật ngày đó.
// Dùng để nhận ra "lưu lại đúng như mẫu" (không cần ghi dòng riêng).
function nenMau(campusId, date) {
  const x = giai(campusId || null, date, date).get(date);
  return x && x.tuMau ? x.meals : null;
}

// Món một phạm vi đang ăn ngày đó mà KHÔNG đến từ dòng thật của chính nó
// (Đ261e): cơ sở → từ mẫu của cơ sở, từ bản dùng chung hay mẫu chung; dùng
// chung → từ mẫu chung. null = ngày đó phạm vi đang có dòng thật, hoặc chưa có
// món nào. Đường lưu so với món này để nhận ra "lưu y nguyên bản đang có": ghi
// dòng riêng cho một ngày cơ sở chỉ đang ăn theo bản dùng chung là về sau sửa
// bản dùng chung, gia đình cơ sở ấy không thấy nữa.
function nenKeThua(campusId, date) {
  const x = giai(campusId || null, date, date).get(date);
  if (!x || x.nguon === (campusId ? 'coso' : 'chung')) return null;
  return x.meals;
}

// CHỐT QUÁ KHỨ: chép thực đơn đang giải từ mẫu của các ngày tới `denNgay`
// thành dòng thật của phạm vi. Gọi trong `db.tx` của đường ghi.
//
// • Dùng chung: ngày chưa có dòng `menus` mà đang lấy từ mẫu chung → ghi `menus`.
// • Cơ sở X: ngày chưa có dòng riêng mà đang lấy từ mẫu của X → ghi `menu_campus`.
//   Ngày đang ăn bản DÙNG CHUNG thì không chép: lịch của X không bao giờ che
//   ngày đã qua (`mocCua`), mà chép sang thì ngày đó thành "bếp riêng" và
//   Nhật ký hiện lại bữa cơ sở đã tắt.
//
// `cacKhoang` mặc định là mọi đoạn lịch đang chạy của phạm vi.
function chotQuaKhu(campusId, cacKhoang = null, denNgay = ngay.homNay()) {
  const pv = phamVi(campusId);
  const khoang = cacKhoang || dsLich(pv).map(l => [l.tuNgay, l.denNgay]);
  const luc = new Date().toISOString();
  let soDong = 0;
  for (const [tu, den0] of khoang) {
    const den = den0 < denNgay ? den0 : denNgay;
    if (!tu || den < tu) continue;
    for (const [d, x] of giai(pv || null, tu, den)) {
      if (pv) {
        if (x.nguon !== 'mau-coso') continue;
        db.insert('menu_campus', { campusId: pv, date: d, meals: x.meals, nguoiDang: null, capNhatLuc: luc });
      } else {
        if (x.nguon !== 'mau-chung') continue;
        db.insert('menus', { id: db.nextId('menu'), date: d, meals: x.meals });
      }
      soDong++;
    }
  }
  return soDong;
}

// Mẫu mà lịch của MỘT phạm vi đặt cho tuần bắt đầu bằng `thuHai`, hoặc null.
function mauCuaTuan(campusId, thuHai) {
  const lich = dsLich(campusId).find(l => l.tuNgay <= congNgay(thuHai, 4) && thuHai <= l.denNgay);
  if (!lich || !lich.thuTu.length) return null;
  const k = Math.floor(soNgayGiua(lich.tuNgay, thuHai) / 7);
  const m = layMau(lich.thuTu[k % lich.thuTu.length]);
  return m ? tomTatMau(m) : null;
}

// Mẫu của từng tuần bắt đầu bằng `dau`, để văn phòng nhìn trước. Cơ sở chưa có
// lịch riêng thì nói mẫu của lịch dùng chung (`tuLichChung`).
function cacTuanDuKien(pv, dau, soTuan) {
  const cuoi = congNgay(dau, soTuan * 7 - 1);
  const dongThat = new Set((pv
    ? db.all('menu_campus', 'SELECT date FROM menu_campus WHERE campusId = ? AND date BETWEEN ? AND ?', [pv, dau, cuoi])
    : db.all('menus', 'SELECT date FROM menus WHERE date BETWEEN ? AND ?', [dau, cuoi])).map(r => r.date));
  const ra = [];
  for (let i = 0; i < soTuan; i++) {
    const thuHai = congNgay(dau, i * 7);
    let mau = mauCuaTuan(pv, thuHai);
    let tuLichChung = false;
    if (!mau && pv) {
      mau = mauCuaTuan('', thuHai);
      tuLichChung = !!mau;
    }
    const cacNgay = [0, 1, 2, 3, 4].map(n => congNgay(thuHai, n));
    ra.push({ thuHai, mau, tuLichChung, soNgaySuaRieng: cacNgay.filter(d => dongThat.has(d)).length });
  }
  return ra;
}

// 12 tuần tới.
function duKien(campusId, soTuan = 12, homNay = ngay.homNay()) {
  return cacTuanDuKien(phamVi(campusId), thuHaiCua(homNay), soTuan);
}

// ---------------------------------------------------------------------------
// THỰC ĐƠN DỰ KIẾN THEO THÁNG (Đ264c)
// ---------------------------------------------------------------------------
//
// Góp ý 01/12: *"Thực đơn dự kiến: dựa vào kho thực đơn mẫu để setup thực đơn
// cho cả tháng."* Một tháng = các tuần có ít nhất một ngày thứ Hai – thứ Sáu
// trong tháng (tuần vắt qua hai tháng có mặt ở cả hai). Mỗi tuần một mẫu, hoặc
// không dùng mẫu. Lưu tháng KHÔNG thêm loại bản ghi mới: nó cắt các đoạn lịch
// đang phủ lên những tuần ấy rồi đặt đoạn lịch mới, mỗi chuỗi tuần liền nhau có
// mẫu là một đoạn với `thuTu` đúng bằng mẫu của từng tuần — luật giải bốn lớp ở
// trên không đổi một dòng nào.

function thangHopLe(thang) {
  const t = String(thang || '');
  return /^\d{4}-\d{2}$/.test(t) && ngayHopLe(`${t}-01`) ? t : null;
}

// Thứ Hai của các tuần thuộc tháng `YYYY-MM`.
function cacThuHaiCuaThang(thang) {
  let dau = `${thang}-01`;
  while (lechThuHai(dau) > 4) dau = congNgay(dau, 1);
  let cuoi = congNgay(congNgay(`${thang}-28`, 4).slice(0, 7) + '-01', -1);
  while (lechThuHai(cuoi) > 4) cuoi = congNgay(cuoi, -1);
  const ra = [];
  for (let t = thuHaiCua(dau); t <= cuoi; t = congNgay(t, 7)) ra.push(t);
  return ra;
}

function duKienThang(campusId, thang, homNay = ngay.homNay()) {
  const ds = cacThuHaiCuaThang(thang);
  return cacTuanDuKien(phamVi(campusId), ds[0], ds.length)
    .map(t => ({ ...t, daQua: congNgay(t.thuHai, 4) <= homNay }));
}

// `cacTuan`: [{thuHai, mauId | null}] đúng các tuần của tháng. Tuần đã qua giữ
// mẫu đang có (món đã ăn không đổi được nữa). Trả { loi } hoặc { tuan }.
function datThang(campusId, thang, cacTuan, nguoiSua = null, homNay = ngay.homNay()) {
  const pv = phamVi(campusId);
  const ds = cacThuHaiCuaThang(thang);
  const vao = new Map((Array.isArray(cacTuan) ? cacTuan : []).map(t => [String((t || {}).thuHai || ''), String((t || {}).mauId || '')]));
  if (vao.size !== ds.length || ds.some(t => !vao.has(t))) {
    return { loi: 'Danh sách tuần chưa khớp với tháng đã chọn. Tải lại trang rồi xếp lại nhé.' };
  }
  const cuaPhamVi = new Set(dsMau(pv).map(m => m.id));
  if ([...vao.values()].some(id => id && !cuaPhamVi.has(id))) {
    return { loi: 'Có thực đơn mẫu không thuộc bếp này. Chọn lại trong kho của bếp đang soạn nhé.' };
  }
  const tuan = ds.map(thuHai => {
    if (congNgay(thuHai, 4) > homNay) return { thuHai, mauId: vao.get(thuHai) || null };
    const m = mauCuaTuan(pv, thuHai);
    return { thuHai, mauId: m ? m.id : null };
  });
  const A = ds[0];
  const B = congNgay(ds[ds.length - 1], 6);
  const luc = new Date().toISOString();
  db.tx(() => {
    const chong = dsLich(pv).filter(l => !(l.denNgay < A || l.tuNgay > B));
    // Chốt quá khứ TRƯỚC khi đổi đoạn nào (xem đầu tệp): đổi `capNhatLuc` là mẫu
    // thôi áp cho mọi ngày tới hôm nay của đoạn đó.
    chotQuaKhu(pv, chong.map(l => [l.tuNgay, l.denNgay]));
    for (const l of chong) {
      if (l.tuNgay < A) db.update('menu_lich_xoay', l.id, { denNgay: congNgay(A, -1), nguoiSua, capNhatLuc: luc });
      else db.update('menu_lich_xoay', l.id, { huy: 1, nguoiSua, capNhatLuc: luc });
      if (l.denNgay > B) {
        // Phần sau tháng giữ đúng mẫu từng tuần như trước: xoay `thuTu` theo số tuần đã đi.
        const dau = congNgay(B, 1);
        const k0 = Math.floor(soNgayGiua(l.tuNgay, dau) / 7);
        const n = l.thuTu.length;
        db.insert('menu_lich_xoay', {
          id: db.nextId('mlich'), campusId: pv, tuNgay: dau, denNgay: l.denNgay,
          thuTu: JSON.stringify(l.thuTu.map((_, i) => l.thuTu[(k0 + i) % n])), huy: 0, nguoiSua, capNhatLuc: luc,
        });
      }
    }
    for (let i = 0; i < tuan.length; i++) {
      if (!tuan[i].mauId) continue;
      let j = i;
      while (j + 1 < tuan.length && tuan[j + 1].mauId) j++;
      db.insert('menu_lich_xoay', {
        id: db.nextId('mlich'), campusId: pv, tuNgay: tuan[i].thuHai, denNgay: congNgay(tuan[j].thuHai, 6),
        thuTu: JSON.stringify(tuan.slice(i, j + 1).map(t => t.mauId)), huy: 0, nguoiSua, capNhatLuc: luc,
      });
      i = j;
    }
  });
  return { tuan: duKienThang(pv, thang, homNay) };
}

// ---------------------------------------------------------------------------
// VÂN TAY THỰC ĐƠN TUẦN ĐÃ BÁO (Đ264c)
// ---------------------------------------------------------------------------
//
// Băm những ngày gia đình xem được của một tuần (thứ Hai – thứ Sáu và ngày học
// bù của bếp) đúng như máy đang giải. Cùng vân tay với lần báo trước = gia đình
// đã thấy đúng thực đơn này, không báo lại.
function vanTayTuan(campusId, thuHai) {
  const ngayHoc = require('./ngay-hoc');
  const cn = congNgay(thuHai, 6);
  const bu = new Set(ngayHoc.hocBuTrongKhoang(congNgay(thuHai, 5), cn, campusId || null).map(r => r.ngay));
  const ds = [...giai(campusId || null, thuHai, cn).values()]
    .filter(x => (lechThuHai(x.date) < 5 || bu.has(x.date)) && coMon(x.meals))
    .map(x => [x.date, x.meals]);
  return require('crypto').createHash('sha1').update(JSON.stringify(ds)).digest('hex');
}

function tinDaGui(campusId, thuHai) {
  return db.first('menu_tuan_da_gui', 'SELECT * FROM menu_tuan_da_gui WHERE campusId = ? AND thuHai = ?', [phamVi(campusId), thuHai]) || null;
}

function ghiDaGui(campusId, thuHai) {
  db.upsert('menu_tuan_da_gui', {
    campusId: phamVi(campusId), thuHai, vanTay: vanTayTuan(campusId, thuHai), guiLuc: new Date().toISOString(),
  }, ['campusId', 'thuHai']);
}

// ---------------------------------------------------------------------------
// BÁO GIA ĐÌNH VÀO THỨ SÁU (việc hẹn giờ)
// ---------------------------------------------------------------------------
//
// Lưu thực đơn không tự báo gia đình (Đ264c): người soạn bấm "Lưu và gửi cho
// phụ huynh" khi muốn. Quên bấm thì việc này lo tuần sau: từ 8 giờ sáng thứ Sáu tới hết Chủ
// nhật, nhóm nào tuần sau có món (từ mẫu, hay dòng thật sửa lúc tuần ấy còn
// xa — Đ261e) mà chưa được báo thì nhận một tin "Thực đơn tuần từ dd/mm đã có",
// mỗi gia đình một tin. Dấu đã báo ở `menu_mau_bao` theo (cơ sở,
// tuần): đồng hồ gọi lại mỗi 15 phút cũng chỉ một tiếng chuông.
//
// `homNay`, `gio` nhận vào để bài kiểm thử gọi thẳng cho một thứ Sáu bất kỳ.
function baoTuanSau({ homNay = ngay.homNay(), gio = ngay.bayGio() } = {}) {
  const modules = require('./modules');
  if (!modules.dangBat('thucdon')) return [];
  const lech = lechThuHai(homNay);
  if (lech < 4 || (lech === 4 && gio < '08:00')) return [];
  const thuHai = congNgay(homNay, 7 - lech);
  const thuSau = congNgay(thuHai, 4);
  const tb = require('./thong-bao');
  const daBao = [];
  const nhomKhongCoSo = db.classes().map(c => c.id).filter(id => !db.campusOfClass(id));
  const cacPhamVi = [...db.campuses().map(c => ({ campusId: c.id, nhom: db.classIdsOfCampus(c.id) })),
    { campusId: '', nhom: nhomKhongCoSo }];
  for (const { campusId, nhom } of cacPhamVi) {
    try {
      if (!nhom.length) continue;
      if (db.first('menu_mau_bao', 'SELECT thuHai FROM menu_mau_bao WHERE campusId = ? AND thuHai = ?', [campusId, thuHai])) continue;
      // Có món nào cho tuần sau là báo — từ mẫu, hay từ dòng thật văn phòng sửa
      // khi tuần ấy còn xa (đường lưu không báo ngay tuần còn xa, Đ261e). Tuần
      // đã báo lúc lưu thì có dấu `menu_mau_bao` ở trên, không báo lại.
      const coMonTuanSau = [...giai(campusId || null, thuHai, thuSau).values()].some(x => coMon(x.meals));
      if (!coMonTuanSau) continue;
      const daGui = tb.guiMoiNhaMotTin(nhom, {
        title: `Thực đơn tuần từ ${thuHai.slice(8, 10)}/${thuHai.slice(5, 7)} đã có`,
        body: 'Thực đơn tuần tới đã sẵn sàng. Mở Thực đơn để xem từng ngày con ăn gì.',
        category: 'Khác', createdBy: null, hash: `#/menu/tuan/${thuHai}`,
      });
      // guiChoNhom nuốt lỗi và trả rỗng: chưa gửi được thì chưa ghi dấu, lượt sau thử lại.
      if (!daGui.length) {
        console.error(`[thucdon] chưa gửi được tin thực đơn tuần ${thuHai} cho "${campusId || 'cả trường'}", lượt sau thử lại`);
        continue;
      }
      db.upsert('menu_mau_bao', { campusId, thuHai, baoLuc: new Date().toISOString() }, ['campusId', 'thuHai']);
      ghiDaGui(campusId, thuHai);
      daBao.push(campusId);
    } catch (err) {
      console.error(`[thucdon] chưa báo được thực đơn tuần ${thuHai} cho "${campusId || 'cả trường'}": ${err.message}`);
    }
  }
  return daBao;
}

module.exports = {
  TOI_DA_MAU, TOI_DA_THU_TU,
  congNgay, lechThuHai, thuHaiCua, coMon,
  dsMau, layMau, themMau, suaMau,
  dsLich, layLich, kiemLich, themLich, suaLich, huyLich,
  mauTheoNgay, giaiKhoang, nenMau, nenKeThua, chotQuaKhu, duKien, baoTuanSau,
  thangHopLe, cacThuHaiCuaThang, duKienThang, datThang, vanTayTuan, tinDaGui, ghiDaGui,
};
