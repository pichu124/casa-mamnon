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
//      (rồi món mẫu dùng chung đã chốt cho X lúc X công bố — `menu_chot_chung`)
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
// Nam): mẫu áp từ CHÍNH NGÀY mốc trở đi (đoạn lịch bản cũ ghi: từ sau ngày mốc,
// xem `ngayApMau`). Mọi đường đổi `capNhatLuc` (sửa, huỷ)
// đều `chotQuaKhu` trước, nên ngày đã ăn theo mẫu trước lần sửa đã thành dòng
// thật. Ngày chưa từng có món nào thì lấy món của mẫu, ghi thành dòng thật
// ngay lúc đặt / sửa đoạn lịch (`lapNgayTrong`, chủ dự án 02/12).
//
// "ĐÃ QUA" LÀ TRƯỚC HÔM NAY, KHÔNG TÍNH HÔM NAY (Đ272, phiếu thử 02/12 mục 1).
// Chủ dự án 03/12: *"các cái về sau lấy chuẩn 100% theo thực đơn mẫu đã đăng
// lên ở kho thực đơn mẫu"*. Bản trước chốt và lấp tới HẾT hôm nay, và mẫu đặt
// hôm nay chỉ áp từ ngày mai: thứ Ba thêm bữa sữa chiều vào mẫu thì thứ Ba vẫn
// giữ bản cũ — tuần chỉ còn 3/5 ngày có sữa (`test/thuc-don-dung-mau.test.mjs`,
// KB1). Nay hôm nay đi theo mẫu như mọi ngày tới; tuần ĐÃ công bố thì vẫn chốt
// món trước mỗi lần sửa mẫu / lịch (`chotTruocKhiDoi`) — sửa mẫu không tự đổi
// món gia đình đã thấy (C6).
//
// CÔNG BỐ (Đ268): gia đình chỉ thấy tuần đã công bố; công bố là chốt món của
// tuần thành dòng thật. Luật ở phần "CÔNG BỐ THỰC ĐƠN TUẦN" cuối tệp.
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
    if (ngayMau !== undefined) chotTruocKhiDoi(cu.campusId);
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

// Ngày (giờ Việt Nam) đoạn lịch được đặt / sửa lần cuối: mẫu áp từ ngày ấy trở đi.
const mocCua = (l) => ngay.ngayCua(Date.parse(l.capNhatLuc || ''));

// ĐOẠN LỊCH BẢN CŨ GHI (trước Đ272) áp mẫu từ SAU ngày mốc: ngày mốc đã qua của
// chúng là ngày đã ăn theo lớp dưới (bản dùng chung…), đọc theo luật mới là viết
// lại món đã ăn. Lần đầu bản mới ghi một đoạn lịch, nó ghi giờ ấy vào `settings`
// (`mocLich`); đoạn lịch có `capNhatLuc` trước giờ đó — hay chưa có giờ đó nào —
// là của bản cũ và giữ luật cũ. Không ghi gì vào dữ liệu cũ.
const KHOA_LUAT_NGAY_MOC = 'thucdon_mau_ap_tu_ngay_moc';
function gioLuatNgayMoc() {
  const r = db.first('settings', 'SELECT value FROM settings WHERE key = ?', [KHOA_LUAT_NGAY_MOC]);
  return (r && r.value && typeof r.value === 'object' && r.value.luc) || null;
}
// Ngày đầu tiên đoạn lịch áp mẫu.
function ngayApMau(l, gioLuat) {
  const moc = mocCua(l);
  return gioLuat && l.capNhatLuc >= gioLuat ? moc : congNgay(moc, 1);
}

// …nên `capNhatLuc` của đoạn lịch lấy theo ĐỒNG HỒ CỦA APP (Đ268), cùng đồng hồ
// với `ngay.homNay()`. Máy thử chạy đồng hồ thử (CASA_GIO_THU) mà mốc lấy giờ
// thật thì mẫu áp nhầm cho cả những ngày "đã qua". Máy thật: đúng là giờ thật.
function mocLich() {
  const luc = bayGioISO();
  if (!gioLuatNgayMoc()) db.upsert('settings', { key: KHOA_LUAT_NGAY_MOC, value: { luc } }, ['key']);
  return luc;
}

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
    thuTu: JSON.stringify(k.thuTu), huy: 0, nguoiSua, capNhatLuc: mocLich(),
  };
  // Không cần chốt: lịch mới không áp cho ngày đã qua (xem `mocCua`).
  db.tx(() => {
    db.insert('menu_lich_xoay', rec);
    lapNgayTrong(pv, docLich(rec));
  });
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
    chotTruocKhiDoi(cu.campusId, [[cu.tuNgay, cu.denNgay]]);
    db.update('menu_lich_xoay', cu.id, {
      tuNgay: k.tuNgay, denNgay: k.denNgay, thuTu: JSON.stringify(k.thuTu), nguoiSua, capNhatLuc: mocLich(),
    });
    lapNgayTrong(cu.campusId, layLich(cu.id));
  });
  return { lich: layLich(cu.id) };
}

// Huỷ = đặt cờ, không xoá dòng: còn tra lại được lịch cũ đã chạy thế nào.
function huyLich(id, nguoiSua = null) {
  const cu = layLich(id);
  if (!cu || cu.huy) return { loi: 'Không tìm thấy đoạn lịch này' };
  db.tx(() => {
    chotTruocKhiDoi(cu.campusId, [[cu.tuNgay, cu.denNgay]]);
    db.update('menu_lich_xoay', cu.id, { huy: 1, nguoiSua, capNhatLuc: mocLich() });
  });
  return { lich: layLich(cu.id) };
}

// ---------------------------------------------------------------------------
// GIẢI THỰC ĐƠN
// ---------------------------------------------------------------------------

// Bộ tra mẫu của MỘT phạm vi: nạp lịch và mẫu một lần, hỏi nhiều ngày.
// `boQuaMoc`: mẫu lịch đặt cho ngày ấy, kể cả ngày đã qua trước mốc (để so
// "ngày này đang khác mẫu" — `khacMau`), không dùng để giải món.
function boTraMau(campusId, { boQuaMoc = false } = {}) {
  const pv = phamVi(campusId);
  const gioLuat = gioLuatNgayMoc();
  const lich = dsLich(pv).map(l => ({ ...l, tuNgayMau: ngayApMau(l, gioLuat) }));
  const mau = lich.length ? new Map(dsMau(pv).map(m => [m.id, m])) : new Map();
  return (date) => {
    const lech = lechThuHai(date);
    if (lech > 4) return null;
    const l = lich.find(x => x.tuNgay <= date && date <= x.denNgay);
    if (!l || !l.thuTu.length || (!boQuaMoc && date < l.tuNgayMau)) return null;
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
// đang đến từ đâu: 'coso' | 'mau-coso' | 'chung' | 'mau-chung', và
// 'chot-chung' — món mẫu dùng chung đã chốt cho riêng cơ sở lúc công bố
// (`chotTuan`), đứng ngay sau dòng riêng của cơ sở.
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
  const chotChung = campusId ? dsChotChung(campusId, tu, cuoi) : new Map();
  // Dòng văn phòng đã bấm "Lấy lại theo mẫu" (Đ272) đứng ngoài: ngày ấy đi
  // theo mẫu như chưa từng có dòng — xem `layLaiTheoMau`.
  for (const [pv, bang] of [['', chung], [campusId || null, rieng]]) {
    if (pv === null) continue;
    for (const r of dsTheoMau(pv, tu, cuoi)) {
      const x = bang.get(r.date);
      if (x && vanTayBua(x.meals) === r.vanTay) bang.delete(r.date);
    }
  }
  const mauCoSo = campusId ? boTraMau(campusId) : () => null;
  const mauChung = boTraMau('');
  // Tuần cơ sở đã công bố (Đ268): món mẫu đã chốt thành dòng thật lúc công bố;
  // ngày cơ sở đang ăn theo bản dùng chung thì mẫu riêng đặt về sau KHÔNG che
  // được nữa — chỉ lấp ngày còn trống hẳn. Không thì đổi thực đơn dự kiến là
  // gia đình đang xem tuần ấy thấy món đổi mà không ai báo.
  const daCongBoCuaCoSo = campusId ? cacTuanDaCongBo(campusId, tu, cuoi) : new Set();
  for (let d = tu; d && d <= cuoi; d = congNgay(d, 1)) {
    const r = rieng.get(d);
    if (r) { ra.set(d, { date: d, meals: r.meals, rieng: true, capNhatLuc: r.capNhatLuc, tuMau: null, nguon: 'coso' }); continue; }
    const s = chotChung.get(d);
    if (s) { ra.set(d, { date: d, meals: s, rieng: false, tuMau: null, nguon: 'chot-chung' }); continue; }
    const c = chung.get(d);
    const mg = c ? null : mauChung(d);
    const mc = mauCoSo(d);
    if (mc && !(daCongBoCuaCoSo.has(thuHaiCua(d)) && ((c && coMon(c.meals)) || mg))) {
      ra.set(d, { date: d, meals: mc.meals, rieng: true, tuMau: mc.mau, nguon: 'mau-coso' });
      continue;
    }
    if (c) { ra.set(d, { date: d, meals: c.meals, rieng: false, tuMau: null, nguon: 'chung' }); continue; }
    if (mg) ra.set(d, { date: d, meals: mg.meals, rieng: false, tuMau: mg.mau, nguon: 'mau-chung' });
  }
  return ra;
}

// Ngày đó phạm vi đang ăn từ đâu: 'coso' | 'mau-coso' | 'chung' | 'mau-chung' | 'chot-chung', hoặc null.
function nguonNgay(campusId, date) {
  const x = giai(campusId || null, date, date).get(date);
  return x ? x.nguon : null;
}

// Thực đơn đã gộp của một khoảng ngày: Map date → {date, meals, rieng,
// capNhatLuc?, tuMau: null | {id, so, ten}, trungMau?}. Chưa có lịch nào thì
// kết quả đúng bằng luật cũ "riêng cơ sở thắng chung".
//
// `trungMau` {id, so, ten} — chỉ có khi ngày là dòng thật (tuMau null) mà món
// đúng y mẫu lịch đặt cho ngày ấy (`mauCuaNgay`): món mẫu công bố đã chốt thành
// dòng thật (Đ268), hay văn phòng gõ lại đúng như mẫu. Màn tuần ghi "Theo <mẫu>"
// thay vì "Đã chỉnh riêng" (phiếu thử 07/12). `tuMau` vẫn chỉ nói món đang
// lấy trực tiếp từ mẫu (sửa mẫu là đổi theo).
function giaiKhoang(campusId, tu, den) {
  const ra = new Map();
  let mauNgay = null;
  for (const [d, x] of giai(campusId || null, tu, den)) {
    const { nguon, ...congKhai } = x;
    if (nguon !== 'coso') delete congKhai.capNhatLuc;
    if (!x.tuMau && coMon(x.meals)) {
      mauNgay = mauNgay || boMauCuaNgay(campusId);
      const m = mauNgay(d);
      if (m && JSON.stringify(m.meals) === JSON.stringify(x.meals)) congKhai.trungMau = m.mau;
    }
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
// (mặc định hôm qua — hôm nay chưa ăn xong, đi theo mẫu như ngày tới) thành
// dòng thật của phạm vi. Gọi trong `db.tx` của đường ghi.
//
// • Dùng chung: ngày chưa có dòng `menus` mà đang lấy từ mẫu chung → ghi `menus`.
// • Cơ sở X: ngày chưa có dòng riêng mà đang lấy từ mẫu của X → ghi `menu_campus`.
//   Ngày đang ăn bản DÙNG CHUNG thì không chép: lịch của X không bao giờ che
//   ngày đã qua (`mocCua`), mà chép sang thì ngày đó thành "bếp riêng" và
//   Nhật ký hiện lại bữa cơ sở đã tắt.
//
// `cacKhoang` mặc định là mọi đoạn lịch đang chạy của phạm vi.
function chotQuaKhu(campusId, cacKhoang = null, denNgay = congNgay(ngay.homNay(), -1)) {
  const pv = phamVi(campusId);
  const khoang = cacKhoang || dsLich(pv).map(l => [l.tuNgay, l.denNgay]);
  const luc = new Date().toISOString();
  let soDong = 0;
  for (const [tu, den0] of khoang) {
    const den = den0 < denNgay ? den0 : denNgay;
    if (!tu || den < tu) continue;
    for (const [d, x] of giai(pv || null, tu, den)) {
      if (x.nguon !== (pv ? 'mau-coso' : 'mau-chung')) continue;
      ghiDongTuMau(pv, d, x.meals, luc);
      soDong++;
    }
  }
  return soDong;
}

// TRƯỚC MỖI LẦN SỬA MẪU / SỬA, HUỶ LỊCH (Đ272): chốt ngày đã qua (`chotQuaKhu`)
// và chốt món đang lấy từ mẫu của các tuần ĐÃ công bố còn chưa qua — tuần đã
// công bố từ lúc còn trống rồi mới đặt lịch thì món mẫu chưa thành dòng thật,
// sửa mẫu là gia đình thấy món đổi mà không ai báo. Mẫu dùng chung thì chốt cả
// tuần đã công bố của từng cơ sở đang ăn theo nó. Gọi trong `db.tx`.
function chotTruocKhiDoi(campusId, cacKhoang = null) {
  const pv = phamVi(campusId);
  const khoang = cacKhoang || dsLich(pv).map(l => [l.tuNgay, l.denNgay]);
  let n = chotQuaKhu(pv, khoang);
  const homNay = ngay.homNay();
  const cacPhamVi = pv ? [pv] : ['', ...db.campuses().map(c => c.id)];
  for (const [tu, den] of khoang) {
    const tu2 = tu > homNay ? tu : homNay;
    if (!tu || den < tu2) continue;
    for (const s of cacPhamVi) for (const t of cacTuanDaCongBo(s, tu2, den)) n += chotTuan(s, t);
  }
  return n;
}

// Ghi món mẫu thành dòng thật của phạm vi. Ngày đó có thể đã có một dòng văn
// phòng bấm "Lấy lại theo mẫu" (đang đứng ngoài, `giai` bỏ qua): ghi đè lên
// dòng ấy và thôi đánh dấu, từ nay nó là món đã chốt.
function ghiDongTuMau(pv, d, meals, luc) {
  if (pv) {
    db.upsert('menu_campus', { campusId: pv, date: d, meals, nguoiDang: null, capNhatLuc: luc }, ['campusId', 'date']);
  } else {
    const cu = db.first('menus', 'SELECT id FROM menus WHERE date = ?', [d]);
    if (cu) db.update('menus', cu.id, { meals });
    else db.insert('menus', { id: db.nextId('menu'), date: d, meals });
  }
  boTheoMau(pv, d);
}

// NGÀY ĐÃ QUA CHƯA TỪNG CÓ MÓN (chủ dự án 02/12) — tới hôm qua; hôm nay đã đi
// theo mẫu (`mocCua`), ghi dòng thật cho hôm nay là khoá nó khỏi lần sửa mẫu sau. `mocCua` giữ mẫu khỏi ngày đã
// qua để không viết lại món đã ăn — nhưng ngày chưa từng có món nào (văn phòng
// đặt dự kiến hôm 1/12 cho tuần bắt đầu từ 30/11) thì không có gì để giữ, mà để
// trống là gia đình thấy một ngày trắng. Đặt / sửa đoạn lịch thì ngày thứ Hai –
// thứ Sáu từ đầu đoạn tới hôm nay mà TRỐNG HẲN (không dòng thật của phạm vi,
// không món nào giải được) lấy món của mẫu tuần ấy, ghi thành dòng thật như
// `chotQuaKhu`. Ngày đã có món giữ nguyên. Gọi trong `db.tx` của đường ghi.
function lapNgayTrong(campusId, lich, denNgay = congNgay(ngay.homNay(), -1)) {
  const pv = phamVi(campusId);
  const den = lich.denNgay < denNgay ? lich.denNgay : denNgay;
  if (!lich.tuNgay || den < lich.tuNgay || !lich.thuTu.length) return 0;
  const mau = new Map(dsMau(pv).map(m => [m.id, m]));
  const daGiai = giai(pv || null, lich.tuNgay, den);
  const luc = new Date().toISOString();
  let n = 0;
  for (let d = lich.tuNgay; d <= den; d = congNgay(d, 1)) {
    const lech = lechThuHai(d);
    const x = daGiai.get(d);
    if (lech > 4 || (x && (x.nguon === (pv ? 'coso' : 'chung') || coMon(x.meals)))) continue;
    const m = mau.get(lich.thuTu[Math.floor(soNgayGiua(lich.tuNgay, thuHaiCua(d)) / 7) % lich.thuTu.length]);
    const meals = m && m.ngay[String(lech)];
    if (!coMon(meals)) continue;
    ghiDongTuMau(pv, d, meals, luc);
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------
// NGÀY TỚI ĐANG KHÁC MẪU — "LẤY LẠI THEO MẪU" (Đ272, phiếu thử 02/12 mục 1)
// ---------------------------------------------------------------------------
//
// Dữ liệu đã lệch trước bản vá (hay văn phòng sửa rồi muốn bỏ) không tự sửa,
// không xoá: màn tuần ghi "Khác thực đơn mẫu" và văn phòng bấm "Lấy lại theo
// mẫu". Tuần CHƯA công bố: ghi dòng = món mẫu và đánh dấu ở `menu_theo_mau`
// (vân tay món của dòng); `giai` thấy dòng còn đúng vân tay thì bỏ qua — ngày ấy
// đi theo mẫu như chưa từng có dòng, sửa mẫu về sau vẫn tới. Văn phòng sửa lại
// ngày ấy (món khác vân tay) hay công bố / chốt quá khứ (`ghiDongTuMau`) thì dấu
// hết hiệu lực. Món cũ của dòng nằm trong nhật ký quản trị. Tuần ĐÃ công bố đi
// đường điều chỉnh có lý do ở routes/menu.js.
const vanTayBua = (meals) => require('crypto').createHash('sha1').update(JSON.stringify(meals ?? null)).digest('hex');

function dsTheoMau(pv, tu, den) {
  return db.all('menu_theo_mau',
    "SELECT date, vanTay FROM menu_theo_mau WHERE campusId = ? AND date BETWEEN ? AND ? AND vanTay <> ''", [pv, tu, den]);
}

// Dòng của phạm vi ngày `d` không còn "theo mẫu" nữa (văn phòng ghi món khác,
// hay app chốt). Không xoá dấu: chỉ xoá vân tay.
function boTheoMau(campusId, d) {
  db.run("UPDATE menu_theo_mau SET vanTay = '' WHERE campusId = ? AND date = ?", [phamVi(campusId), d]);
}

// Món mẫu lịch đặt cho ngày `d` của một phạm vi: lịch của chính phạm vi, cơ sở
// chưa có lịch phủ ngày ấy thì lịch dùng chung (cơ sở ăn theo nó). null = không có.
function mauCuaNgay(campusId, d) {
  return boMauCuaNgay(campusId)(d);
}

// Như `mauCuaNgay`, nạp lịch và mẫu một lần để hỏi nhiều ngày.
function boMauCuaNgay(campusId) {
  const pv = phamVi(campusId);
  const rieng = boTraMau(pv, { boQuaMoc: true });
  if (!pv) return rieng;
  const lichRieng = dsLich(pv);
  let chung = null;
  return (d) => {
    const m = rieng(d);
    if (m || lichRieng.some(l => l.tuNgay <= d && d <= l.denNgay)) return m;
    chung = chung || boTraMau('', { boQuaMoc: true });
    return chung(d);
  };
}

// Những ngày TỪ HÔM NAY trong [tu, den] đang có món khác mẫu mà phạm vi này tự
// lấy lại được: dòng của chính phạm vi; hay — cơ sở có lịch riêng, tuần đã
// công bố — bản dùng chung đang che mẫu riêng. → { date: { mau, meals, nguon } }.
function khacMau(campusId, tu, den, homNay = ngay.homNay()) {
  const pv = phamVi(campusId);
  const ra = {};
  const dau = tu > homNay ? tu : homNay;
  if (!ngayHopLe(dau) || !ngayHopLe(den) || den < dau) return ra;
  const daGiai = giai(pv || null, dau, den);
  for (let d = dau; d <= den; d = congNgay(d, 1)) {
    if (lechThuHai(d) > 4) continue;
    const m = mauCuaNgay(pv, d);
    const x = daGiai.get(d);
    if (!m || (x && JSON.stringify(x.meals) === JSON.stringify(m.meals))) continue;
    const cuaMinh = x && x.nguon === (pv ? 'coso' : 'chung');
    const cheMauRieng = pv && x && ['chung', 'mau-chung', 'chot-chung'].includes(x.nguon)
      && daCongBo(pv, thuHaiCua(d)) && boTraMau(pv, { boQuaMoc: true })(d);
    if (cuaMinh || cheMauRieng) ra[d] = { mau: m.mau, meals: m.meals, nguon: x.nguon };
  }
  return ra;
}

// Ghi dòng của phạm vi ngày `d` = món mẫu. `theoMau`: tuần CHƯA công bố — đánh
// dấu để ngày ấy đi theo mẫu tiếp (xem trên); tuần đã công bố thì dòng là món
// đã chốt (đường điều chỉnh có lý do). Gọi trong `db.tx` của đường ghi.
function layLaiTheoMau(campusId, d, meals, nguoi = null, theoMau = true) {
  const pv = phamVi(campusId);
  const luc = new Date().toISOString();
  if (pv) {
    db.upsert('menu_campus', { campusId: pv, date: d, meals, nguoiDang: nguoi, capNhatLuc: luc }, ['campusId', 'date']);
  } else {
    const cu = db.first('menus', 'SELECT id FROM menus WHERE date = ?', [d]);
    if (cu) db.update('menus', cu.id, { meals });
    else db.insert('menus', { id: db.nextId('menu'), date: d, meals });
  }
  if (theoMau) db.upsert('menu_theo_mau', { campusId: pv, date: d, vanTay: vanTayBua(meals), nguoi, luc }, ['campusId', 'date']);
  else boTheoMau(pv, d);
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
  const dongThat = new Set([...giai(pv || null, dau, cuoi).values()]
    .filter(x => x.nguon === (pv ? 'coso' : 'chung')).map(x => x.date));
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
  const luc = mocLich();
  db.tx(() => {
    const chong = dsLich(pv).filter(l => !(l.denNgay < A || l.tuNgay > B));
    // Chốt quá khứ TRƯỚC khi đổi đoạn nào (xem đầu tệp): đổi `capNhatLuc` là mẫu
    // thôi áp cho mọi ngày đã qua của đoạn đó.
    chotTruocKhiDoi(pv, chong.map(l => [l.tuNgay, l.denNgay]));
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
      const doan = {
        id: db.nextId('mlich'), campusId: pv, tuNgay: tuan[i].thuHai, denNgay: congNgay(tuan[j].thuHai, 6),
        thuTu: JSON.stringify(tuan.slice(i, j + 1).map(t => t.mauId)), huy: 0, nguoiSua, capNhatLuc: luc,
      };
      db.insert('menu_lich_xoay', doan);
      lapNgayTrong(pv, docLich(doan), congNgay(homNay, -1));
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
// CÔNG BỐ THỰC ĐƠN TUẦN THEO LỊCH (Đ268)
// ---------------------------------------------------------------------------
//
// Chủ dự án 02/12: gia đình chỉ xem MỘT tuần, và chỉ tuần nhà trường đã công
// bố. Văn phòng soạn thoải mái tới lúc công bố (lưu im lặng, phụ huynh không
// thấy); công bố là ngay, theo giờ hẹn, hoặc app tự công bố lúc 17:30 thứ Sáu
// trước tuần đó. Sau khi công bố, sửa món phải có lý do và gia đình được báo
// (đường ghi ở routes/menu.js).
//
// MỖI PHẠM VI BẾP MỘT DẤU CÔNG BỐ: từng cơ sở, và bản dùng chung (''). Gia đình
// ở cơ sở X xem tuần W khi (X, W) đã công bố; nhóm chưa gắn cơ sở theo ('', W).
//
// CÔNG BỐ LÀ CHỐT: món đang giải từ mẫu được chốt trong phạm vi vừa công bố
// (`chotTuan`), nên sửa mẫu hay thực đơn dự kiến về sau không đổi món gia đình
// đã thấy. Ngày cơ sở đang ăn theo DÒNG bản dùng chung thì KHÔNG chép sang cơ sở —
// sửa bản dùng chung vẫn tới được gia đình cơ sở ấy, kèm lý do và tin báo (ngày
// chốt từ mẫu dùng chung cũng vậy — xem `coSoChotChung`); còn mẫu riêng của cơ
// sở đặt về sau không che được ngày ấy (xem `giai`).
const GIO_TU_CONG_BO = '17:30';

// Mốc ISO (UTC) của một giờ Việt Nam.
function mocVN(ngayStr, gio) {
  const t = Date.parse(`${ngayStr}T${gio}:00Z`);
  return Number.isNaN(t) ? '' : new Date(t - ngay.LECH_PHUT * 60000).toISOString();
}

// "Bây giờ" theo đồng hồ của app (đồng hồ thử CASA_GIO_THU ở máy thử).
const bayGioISO = () => mocVN(ngay.homNay(), ngay.bayGio());

// 17:30 thứ Sáu trước tuần `thuHai`: giờ app tự công bố khi văn phòng chưa hẹn.
const gioTuCongBo = (thuHai) => mocVN(congNgay(thuHai, -3), GIO_TU_CONG_BO);

function banGhiCongBo(campusId, thuHai) {
  return db.first('menu_cong_bo', 'SELECT * FROM menu_cong_bo WHERE campusId = ? AND thuHai = ?', [phamVi(campusId), thuHai]) || null;
}

function daCongBo(campusId, thuHai) {
  const r = banGhiCongBo(campusId, thuHai);
  return !!(r && r.congBoLuc);
}

// Thứ Hai của các tuần đã công bố của một phạm vi, trong [tu, den].
function cacTuanDaCongBo(campusId, tu, den) {
  return new Set(db.all('menu_cong_bo',
    'SELECT thuHai FROM menu_cong_bo WHERE campusId = ? AND congBoLuc IS NOT NULL AND thuHai BETWEEN ? AND ?',
    [phamVi(campusId), thuHaiCua(tu), den]).map(r => r.thuHai));
}

// Thứ Hai của tuần đang chạy lúc chuyển đổi (`chuyenDoiCongBo`), hoặc null.
function tuanChuyenDoi() {
  const r = db.first('settings', 'SELECT value FROM settings WHERE key = ?', [KHOA_CHUYEN_DOI]);
  return (r && r.value && typeof r.value === 'object' && r.value.thuHai) || null;
}

// GIA ĐÌNH ĐỌC ĐƯỢC MÓN CỦA TUẦN NÀY KHÔNG (mọi đường đọc của gia đình: thực
// đơn, thẻ "Hôm nay", nhật ký, tệp): tuần đã công bố, hoặc tuần TRƯỚC tuần
// chuyển đổi — gia đình đã xem những tuần ấy theo luật cũ, cập nhật xong không
// được mất món của ngày đã qua. Chỉ cho đường đọc: luật sửa / giải món không đổi.
function giaDinhXemDuoc(campusId, thuHai) {
  const moc = tuanChuyenDoi();
  return !!(moc && thuHai < moc) || daCongBo(campusId, thuHai);
}

function cacTuanGiaDinhXemDuoc(campusId, tu, den) {
  const ra = cacTuanDaCongBo(campusId, tu, den);
  const moc = tuanChuyenDoi();
  if (moc) for (let t = thuHaiCua(tu); t <= den && t < moc; t = congNgay(t, 7)) ra.add(t);
  return ra;
}

// Trạng thái công bố một tuần cho màn người soạn.
function trangThaiCongBo(campusId, thuHai) {
  const r = banGhiCongBo(campusId, thuHai);
  return {
    daCongBo: !!(r && r.congBoLuc),
    congBoLuc: (r && r.congBoLuc) || null,
    henLuc: (r && r.henLuc) || null,
    tuDongLuc: gioTuCongBo(thuHai),
    cach: (r && r.cach) || null,
  };
}

// Những ngày gia đình xem được của một tuần: thứ Hai – thứ Sáu, và ngày học bù.
function ngayGiaDinhXem(campusId, thuHai) {
  const ngayHoc = require('./ngay-hoc');
  const bu = new Set(ngayHoc.hocBuTrongKhoang(congNgay(thuHai, 5), congNgay(thuHai, 6), campusId || null).map(r => r.ngay));
  return (d) => lechThuHai(d) < 5 || bu.has(d);
}

function coMonTuan(campusId, thuHai) {
  const xem = ngayGiaDinhXem(campusId, thuHai);
  return [...giai(campusId || null, thuHai, congNgay(thuHai, 6)).values()].some(x => xem(x.date) && coMon(x.meals));
}

// Chốt món đang giải từ mẫu của tuần, CHỈ trong phạm vi đang công bố: mẫu cơ
// sở → `menu_campus`; mẫu dùng chung → `menus` khi chốt bản dùng chung, còn
// khi chốt một cơ sở thì → `menu_chot_chung` của cơ sở ấy. Chép vào `menus` là
// khoá luôn bản dùng chung và mọi cơ sở chưa công bố khỏi mẫu (review Đ272);
// chép vào `menu_campus` là biến ngày ấy thành bếp riêng — Nhật ký hiện lại bữa
// cơ sở đã tắt (Đ260g). Món giải ra y nguyên như trước khi chốt.
function chotTuan(campusId, thuHai) {
  const pv = phamVi(campusId);
  const luc = new Date().toISOString();
  let n = 0;
  for (const [d, x] of giai(pv || null, thuHai, congNgay(thuHai, 6))) {
    if (x.nguon === 'mau-coso') ghiDongTuMau(pv, d, x.meals, luc);
    else if (x.nguon === 'mau-chung' && pv) ghiChotChung(pv, d, x.meals, luc);
    else if (x.nguon === 'mau-chung') ghiDongTuMau('', d, x.meals, luc);
    else continue;
    n++;
  }
  return n;
}

// MÓN MẪU DÙNG CHUNG ĐÃ CHỐT CHO MỘT CƠ SỞ (`menu_chot_chung`): cơ sở công bố
// tuần mà ngày ấy đang ăn theo mẫu dùng chung. Bộ giải đặt nó ngay sau dòng
// riêng của cơ sở (`giai`) — sửa mẫu, sửa lịch hay app chốt bản dùng chung về
// sau không đổi món gia đình cơ sở ấy đã thấy. Văn phòng CỐ Ý sửa bản dùng
// chung ngày ấy (từ hôm nay) thì tới cơ sở ấy, có lý do và tin báo: đường ghi
// ở routes/menu.js hỏi `coSoChotChung` rồi ghi món mới bằng `ghiChotChung`.
// Ngày ấy vẫn là bản dùng chung với Nhật ký (`rieng: false`).
function dsChotChung(campusId, tu, den) {
  return new Map(db.all('menu_chot_chung',
    'SELECT date, meals FROM menu_chot_chung WHERE campusId = ? AND date BETWEEN ? AND ?', [phamVi(campusId), tu, den])
    .map(r => [r.date, docJson(r.meals, null)]).filter(([, m]) => coMon(m)));
}

function ghiChotChung(campusId, d, meals, luc = new Date().toISOString()) {
  db.upsert('menu_chot_chung', { campusId: phamVi(campusId), date: d, meals: JSON.stringify(meals), luc }, ['campusId', 'date']);
}

// Cơ sở đã công bố tuần chứa `date` mà ngày ấy đang ăn món chốt từ mẫu dùng
// chung — từ hôm nay trở đi; ngày đã qua giữ đúng món đã ăn. → [{ campusId, meals }].
function coSoChotChung(date, homNay = ngay.homNay()) {
  if (!ngayHopLe(date) || date < homNay) return [];
  const ra = [];
  for (const r of db.all('menu_chot_chung', 'SELECT campusId FROM menu_chot_chung WHERE date = ?', [date])) {
    if (!daCongBo(r.campusId, thuHaiCua(date))) continue;
    const x = giai(r.campusId, date, date).get(date);
    if (x && x.nguon === 'chot-chung') ra.push({ campusId: r.campusId, meals: x.meals });
  }
  return ra;
}

// Cơ sở có món riêng (dòng riêng hay mẫu riêng) ở ngày nào trong tuần không.
function coMonRieng(campusId, thuHai) {
  return [...giai(campusId, thuHai, congNgay(thuHai, 6)).values()].some(x => x.nguon === 'coso' || x.nguon === 'mau-coso');
}

// Các nhóm đang mở ăn theo một phạm vi bếp: nhóm của cơ sở, hay ('') nhóm chưa gắn cơ sở.
const nhomCuaPhamVi = (pv) => (pv ? db.classIdsOfCampus(pv)
  : db.classes().map(c => c.id).filter(id => !db.campusOfClass(id)));

// CÔNG BỐ tuần `thuHai` của phạm vi `campusId`.
//
// Bản dùng chung kéo theo những cơ sở đang ăn HOÀN TOÀN theo nó tuần ấy (không
// có ngày nào món riêng), chưa công bố và chưa tự hẹn giờ — bản dùng chung là
// thực đơn của mọi nhóm như vậy. Cơ sở có món riêng giữ lịch của mình: công bố
// bản chung không được đẩy thực đơn cơ sở đang soạn dở ra cho gia đình.
//
// Tuần không có món thì không công bố phạm vi đó. Báo gia đình mỗi nhà một tin
// cho mọi phạm vi vừa công bố; báo hỏng thì VẪN công bố (gia đình mở app vẫn
// thấy) nhưng chưa ghi `baoLuc` — việc hẹn giờ gửi bù ở lượt sau (`congBoTheoLich`).
function congBoTuan(campusId, thuHai, { nguoi = null, cach = 'ngay', luc = bayGioISO() } = {}) {
  const pv = phamVi(campusId);
  const ds = [pv];
  if (!pv) {
    for (const c of db.campuses()) {
      const r = banGhiCongBo(c.id, thuHai);
      if (r && (r.congBoLuc || r.henLuc)) continue;
      if (!coMonRieng(c.id, thuHai)) ds.push(c.id);
    }
  }
  const moi = ds.filter(s => !daCongBo(s, thuHai) && coMonTuan(s, thuHai));
  if (!moi.length) return { phamVi: [], daGui: 0 };
  db.tx(() => {
    for (const s of moi) {
      chotTuan(s, thuHai);
      const cu = banGhiCongBo(s, thuHai) || {};
      db.upsert('menu_cong_bo', {
        campusId: s, thuHai, henLuc: cu.henLuc || null, nguoiHen: cu.nguoiHen || null,
        congBoLuc: luc, nguoiCongBo: nguoi, cach, baoLuc: null,
      }, ['campusId', 'thuHai']);
      ghiDaGui(s, thuHai);
    }
  });
  return { phamVi: moi, daGui: baoGiaDinh(moi, thuHai, nguoi) };
}

// Báo gia đình của các phạm vi vừa công bố: mỗi nhà một tin. Gửi được (hay
// phạm vi không có nhóm nào) thì ghi `baoLuc`; hỏng thì để trống cho lượt sau.
function baoGiaDinh(cacPhamVi, thuHai, nguoi = null) {
  const nhom = [...new Set(cacPhamVi.flatMap(nhomCuaPhamVi))];
  let daGui = 0;
  if (nhom.length) {
    const tb = require('./thong-bao');
    // Công bố trước 17:30 thứ Sáu thì gia đình chưa xem được ngay (mốc chuyển
    // tuần — `tuanGiaDinhXem`): nói rõ từ lúc nào, kẻo bấm tin lại thấy tuần này.
    // Công bố bù tuần đang chạy thì không gọi là "tuần tới".
    const ddmm = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
    const moc = gioTuCongBo(thuHai);
    const chuaXemDuoc = bayGioISO() < moc;
    daGui = tb.guiMoiNhaMotTin(nhom, {
      title: `Thực đơn tuần từ ${ddmm(thuHai)} đã có`,
      body: `Nhà trường vừa đăng thực đơn tuần từ ${ddmm(thuHai)}. `
        + (chuaXemDuoc ? `Gia đình xem được từ 17:30 thứ Sáu ${ddmm(congNgay(thuHai, -3))}. ` : '')
        + 'Mở Thực đơn để xem từng ngày con ăn gì.',
      category: 'Khác', createdBy: nguoi, hash: `#/menu/tuan/${thuHai}`,
    }).length;
    if (!daGui) {
      console.error(`[thucdon] đã công bố thực đơn tuần ${thuHai} nhưng chưa gửi được tin cho gia đình — lượt sau gửi bù`);
      return 0;
    }
  }
  const luc = new Date().toISOString();
  for (const s of cacPhamVi) db.run('UPDATE menu_cong_bo SET baoLuc = ? WHERE campusId = ? AND thuHai = ?', [luc, s, thuHai]);
  return daGui;
}

// Hẹn giờ công bố (ISO). Giờ đã qua thì công bố ngay.
function henCongBo(campusId, thuHai, henLuc, nguoi = null) {
  const pv = phamVi(campusId);
  if (henLuc <= bayGioISO()) return { ...congBoTuan(pv, thuHai, { nguoi, cach: 'ngay' }), ngay: true };
  const cu = banGhiCongBo(pv, thuHai) || {};
  db.upsert('menu_cong_bo', {
    campusId: pv, thuHai, henLuc, nguoiHen: nguoi,
    congBoLuc: cu.congBoLuc || null, nguoiCongBo: cu.nguoiCongBo || null, cach: cu.cach || null, baoLuc: cu.baoLuc || null,
  }, ['campusId', 'thuHai']);
  return { phamVi: [], daGui: 0, ngay: false };
}

// VIỆC HẸN GIỜ (chạy mỗi phút): công bố các tuần có giờ hẹn đã tới, và từ 17:30
// thứ Sáu tới hết Chủ nhật tự công bố tuần sau cho mọi phạm vi chưa hẹn giờ mà
// có món. Dấu công bố ở `menu_cong_bo`: chạy lại bao nhiêu lần cũng chỉ một
// tiếng chuông. Thay việc báo tuần sau lúc 8 giờ sáng thứ Sáu (Đ260d).
//
// `homNay`, `gio` nhận vào để bài kiểm thử gọi thẳng cho một thời điểm bất kỳ.
const daNhacTuanTrong = new Set();
function congBoTheoLich({ homNay = ngay.homNay(), gio = ngay.bayGio() } = {}) {
  const modules = require('./modules');
  if (!modules.dangBat('thucdon')) return [];
  const luc = mocVN(homNay, gio);
  const ra = [];
  const thu = (campusId, thuHai, cach) => {
    try {
      if (!coMonTuan(campusId, thuHai)) {
        const khoa = `${campusId}|${thuHai}`;
        if (!daNhacTuanTrong.has(khoa)) {
          daNhacTuanTrong.add(khoa);
          console.warn(`[thucdon] tuần ${thuHai} của "${campusId || 'bản dùng chung'}" chưa có món nào — chưa công bố`);
        }
        return;
      }
      const kq = congBoTuan(campusId, thuHai, { cach, luc });
      for (const s of kq.phamVi) ra.push({ campusId: s, thuHai, cach });
    } catch (err) {
      console.error(`[thucdon] chưa công bố được thực đơn tuần ${thuHai} của "${campusId || 'bản dùng chung'}": ${err.message}`);
    }
  };
  // Đã công bố mà tin gửi hỏng: gửi bù, mỗi phạm vi một lần (tuần chưa qua).
  for (const r of db.all('menu_cong_bo',
    'SELECT campusId, thuHai FROM menu_cong_bo WHERE congBoLuc IS NOT NULL AND baoLuc IS NULL AND thuHai >= ?',
    [congNgay(homNay, -6)])) {
    try {
      if (baoGiaDinh([r.campusId], r.thuHai)) ra.push({ campusId: r.campusId, thuHai: r.thuHai, cach: 'bao-bu' });
    } catch (err) {
      console.error(`[thucdon] chưa gửi bù được tin thực đơn tuần ${r.thuHai}: ${err.message}`);
    }
  }
  // Bản dùng chung trước ('' đứng đầu khi xếp): nó kéo theo cơ sở đang ăn theo nó.
  for (const r of db.all('menu_cong_bo',
    `SELECT campusId, thuHai FROM menu_cong_bo
      WHERE congBoLuc IS NULL AND henLuc IS NOT NULL AND henLuc <= ? AND thuHai >= ? ORDER BY campusId, thuHai`,
    [luc, congNgay(homNay, -6)])) {
    if (!daCongBo(r.campusId, r.thuHai)) thu(r.campusId, r.thuHai, 'hen');
  }
  const lech = lechThuHai(homNay);
  if (lech > 4 || (lech === 4 && gio >= GIO_TU_CONG_BO)) {
    const thuHai = congNgay(homNay, 7 - lech);
    for (const s of ['', ...db.campuses().map(c => c.id)]) {
      const r = banGhiCongBo(s, thuHai);
      if (r && (r.congBoLuc || r.henLuc)) continue;
      thu(s, thuHai, 'tu-dong');
    }
  }
  // TUẦN ĐANG CHẠY chưa công bố mà đã có món — máy tắt suốt chiều thứ Sáu tới
  // Chủ nhật, hay văn phòng chỉ bấm "Lưu": gia đình đang ở tuần này mà không thấy
  // gì. Công bố bù một lần (dấu công bố chặn lần sau); văn phòng đã hẹn giờ chưa
  // tới thì chờ đúng giờ ấy.
  const t0 = thuHaiCua(homNay);
  for (const s of ['', ...db.campuses().map(c => c.id)]) {
    const r = banGhiCongBo(s, t0);
    if (r && (r.congBoLuc || (r.henLuc && r.henLuc > luc))) continue;
    if (!coMonTuan(s, t0)) continue;
    if (daCongBo(s, t0)) continue;   // vừa được bản dùng chung kéo theo ở vòng trước
    console.warn(`[thucdon] tuần ${t0} của "${s || 'bản dùng chung'}" đang chạy mà chưa công bố — app công bố bù cho gia đình`);
    thu(s, t0, 'tu-dong-bu');
  }
  return ra;
}

// TUẦN GIA ĐÌNH XEM (chủ dự án 02/12): tuần chứa hôm nay; sang tuần sau khi
// tuần sau đã công bố VÀ đã tới mốc = muộn hơn trong hai giờ: 17:30 thứ Sáu và
// giờ công bố tuần sau. Công bố sớm (thứ Tư) thì gia đình vẫn xem tuần này hết
// ngày học thứ Sáu; công bố muộn (Chủ nhật 18:00) thì chuyển đúng lúc ấy.
//
// Tuần này còn ngày học bù thứ Bảy / Chủ nhật (hôm nay hay sắp tới) thì gia
// đình vẫn xem tuần này tới hết ngày ấy: thực đơn ngày học bù (Đ263) là thực
// đơn của chính hôm con đi học.
function tuanGiaDinhXem(campusId, { homNay = ngay.homNay(), gio = ngay.bayGio() } = {}) {
  const t0 = thuHaiCua(homNay);
  const lech = lechThuHai(homNay);
  if (lech < 4) return t0;
  const thuBay = congNgay(t0, 5);
  if (require('./ngay-hoc').hocBuTrongKhoang(homNay > thuBay ? homNay : thuBay, congNgay(t0, 6), phamVi(campusId)).length) return t0;
  const t1 = congNgay(t0, 7);
  const r = banGhiCongBo(campusId, t1);
  if (!r || !r.congBoLuc) return t0;
  const thuSau = mocVN(congNgay(t0, 4), GIO_TU_CONG_BO);
  return mocVN(homNay, gio) >= (r.congBoLuc > thuSau ? r.congBoLuc : thuSau) ? t1 : t0;
}

// CHUYỂN ĐỔI KHI CẬP NHẬT (một lần): tuần đang diễn ra và các tuần gia đình đã
// được báo theo luật cũ (`menu_mau_bao`, `menu_tuan_da_gui`) coi là đã công bố —
// cập nhật xong, máy gia đình không gặp một tuần trống. Chỉ THÊM dòng vào bảng
// mới, và chốt món đang lấy từ mẫu của MỌI tuần ấy TRƯỚC khi ghi dấu: tuần đã
// công bố thì mẫu riêng không che bản dùng chung nữa (`giai`), chưa chốt là ngày
// đã ăn theo mẫu cơ sở bị viết lại thành món bản chung. Dữ liệu cũ không đổi.
const KHOA_CHUYEN_DOI = 'thucdon_cong_bo_chuyen_doi';
function chuyenDoiCongBo(homNay = ngay.homNay()) {
  if (db.first('settings', 'SELECT key FROM settings WHERE key = ?', [KHOA_CHUYEN_DOI])) return 0;
  const luc = bayGioISO();
  const t0 = thuHaiCua(homNay);
  const ds = new Map();
  const them = (campusId, thuHai, moc) => {
    if (!ngayHopLe(thuHai)) return;
    const x = { campusId: phamVi(campusId), thuHai: thuHaiCua(thuHai), moc: moc || luc };
    if (!ds.has(`${x.campusId}|${x.thuHai}`)) ds.set(`${x.campusId}|${x.thuHai}`, x);
  };
  for (const s of ['', ...db.campuses().map(c => c.id)]) them(s, t0, luc);
  for (const r of db.all('menu_mau_bao', 'SELECT campusId, thuHai, baoLuc FROM menu_mau_bao')) them(r.campusId, r.thuHai, r.baoLuc);
  for (const r of db.all('menu_tuan_da_gui', 'SELECT campusId, thuHai, guiLuc FROM menu_tuan_da_gui')) them(r.campusId, r.thuHai, r.guiLuc);
  db.tx(() => {
    for (const x of ds.values()) {
      if (banGhiCongBo(x.campusId, x.thuHai)) continue;
      chotTuan(x.campusId, x.thuHai);
      db.insert('menu_cong_bo', { campusId: x.campusId, thuHai: x.thuHai, congBoLuc: x.moc, cach: 'chuyen-doi', baoLuc: x.moc });
    }
    db.upsert('settings', { key: KHOA_CHUYEN_DOI, value: { luc, thuHai: t0 } }, ['key']);
  });
  return ds.size;
}

module.exports = {
  TOI_DA_MAU, TOI_DA_THU_TU,
  congNgay, lechThuHai, thuHaiCua, coMon,
  dsMau, layMau, themMau, suaMau,
  dsLich, layLich, kiemLich, themLich, suaLich, huyLich,
  mauTheoNgay, giaiKhoang, nenMau, nenKeThua, chotQuaKhu, chotTruocKhiDoi, duKien,
  mauCuaNgay, khacMau, layLaiTheoMau, boTheoMau, coSoChotChung, ghiChotChung,
  thangHopLe, cacThuHaiCuaThang, duKienThang, datThang, vanTayTuan, tinDaGui, ghiDaGui,
  mocVN, bayGioISO, gioTuCongBo, banGhiCongBo, daCongBo, cacTuanDaCongBo, trangThaiCongBo, coMonTuan,
  congBoTuan, henCongBo, congBoTheoLich, tuanGiaDinhXem, chuyenDoiCongBo, nguonNgay, nhomCuaPhamVi,
  giaDinhXemDuoc, cacTuanGiaDinhXemDuoc,
};
