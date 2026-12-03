// Bài canh "NGÀY TỚI LUÔN ĐÚNG THỰC ĐƠN MẪU" (Đ272, phiếu thử thực đơn 02/12 mục 1).
//
// Chạy bằng:  node test/thuc-don-dung-mau.test.mjs
//
// Trường báo: *"Thực đơn mẫu tuần 1 có bữa sữa chiều hàng ngày tại kho thực đơn
// mẫu. Sau khi chuyển qua thực đơn tuần thì chỉ có 3/5 ngày có bữa sữa tươi
// chiều."* Chủ dự án quyết 03/12: *"các cái về sau lấy chuẩn 100% theo thực đơn
// mẫu đã đăng lên ở kho thực đơn mẫu, chứ không phải là sửa đè lên"*.
//
// LUẬT BÀI NÀY CANH, cho MỌI kịch bản bên dưới, sau MỖI bước:
//   • ngày TỪ HÔM NAY trở đi của tuần CHƯA công bố, có lịch mẫu → món đúng y
//     mẫu (đủ mọi bữa), trừ ngày văn phòng chủ ý sửa riêng;
//   • ngày ĐÃ QUA giữ nguyên món đã ăn (không viết đè quá khứ);
//   • tuần ĐÃ công bố giữ món đã chốt lúc công bố (C6, đã duyệt trước).
//
// Mỗi kịch bản một cơ sở dữ liệu riêng (chép từ một bản dữ liệu mẫu), mỗi bước
// chạy ở một tiến trình riêng với ĐỒNG HỒ THỬ `CASA_GIO_THU` của bước ấy. Mẫu
// mong đợi của từng ngày tính ĐỘC LẬP ở đây từ bảng lịch và bảng mẫu — không
// gọi lại bộ giải đang bị canh.
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoBoDem } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const W = '2026-12-07';       // tuần đang chạy (thứ Hai)
const W1 = '2026-12-14';      // tuần sau
const W2 = '2026-12-21';
const GIO = {
  T2s: '2026-12-07T08:00', T2: '2026-12-07T10:00', T3: '2026-12-08T10:00', T4: '2026-12-09T10:00',
};

// Năm bữa đủ như mẫu của trường; `khongSua` = các ngày (0 = thứ Hai) mẫu chưa có bữa sữa chiều.
const bua5 = (nhan, i, coSua = true) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${nhan} T${i + 2}`] },
  { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30', items: [`Phụ sáng ${nhan} T${i + 2}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${nhan} T${i + 2}`, 'Canh rau'] },
  { type: 'snack', label: 'Bữa phụ chiều', time: '14:00', items: [`Phụ chiều ${nhan} T${i + 2}`] },
  ...(coSua ? [{ type: 'milk', label: 'Bữa sữa chiều', time: '15:30', items: ['Sữa tươi'] }] : []),
];
const ngayMau = (nhan, khongSua = []) => Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), bua5(nhan, i, !khongSua.includes(i))]));
const KHONG_SUA = [0, 1, 2, 3, 4];

// Bản dữ liệu mẫu dùng chung cho mọi kịch bản: không còn dòng thực đơn nào từ
// 30/11, và đã chuyển đổi công bố từ tuần 30/11 (Đ268) — tuần đang chạy CHƯA
// công bố, việc hẹn giờ tắt (HEN_GIO_PHUT=0) để bài tự quyết lúc nào công bố.
process.env.CASA_GIO_THU = GIO.T2s;
const GOC_DL = thuMucTam('thuc-don-dung-mau-goc');
sinhDuLieu(GOC_DL);
buoc(GOC_DL, GIO.T2s, `
  db.run("DELETE FROM menus WHERE date >= '2026-11-30'");
  db.run("DELETE FROM menu_campus WHERE date >= '2026-11-30'");
  db.upsert('settings', { key: 'thucdon_cong_bo_chuyen_doi', value: { luc: '2026-11-30T01:00:00.000Z', thuHai: '2026-11-30' } }, ['key']);
`);
const cacThuMuc = [GOC_DL];
function kichBan(ten) {
  const dir = thuMucTam(`thuc-don-dung-mau-${ten}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const t of fs.readdirSync(GOC_DL)) {
    if (/^school\.db/.test(t)) fs.copyFileSync(path.join(GOC_DL, t), path.join(dir, t));
  }
  cacThuMuc.push(dir);
  return dir;
}

// Một bước ở một thời điểm: `ma` dùng được `mau` (lib/thuc-don-mau.js), `db`, `A` (đối số).
function buoc(dir, gio, ma, A = {}) {
  const ra = execFileSync(process.execPath, ['-e', `
    const mau = require('./lib/thuc-don-mau');
    const db = require('./lib/db');
    const A = JSON.parse(process.argv[1]);
    const kq = (() => { ${ma} })();
    setTimeout(() => { require('fs').writeSync(1, '@@' + JSON.stringify(kq === undefined ? null : kq)); process.exit(0); }, 200);
  `, JSON.stringify(A)], { cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: dir, CASA_GIO_THU: gio, HEN_GIO_PHUT: '0' } });
  return JSON.parse(ra.split('@@').pop());
}

// Ảnh chụp một phạm vi bếp: món đang giải (đúng thứ màn tuần trả), món mẫu MONG
// ĐỢI tính độc lập từ bảng lịch + bảng mẫu, và tuần nào đã công bố.
const ANH = `
  const docJ = (s) => { if (s && typeof s === 'object') return s; try { return JSON.parse(s); } catch (_) { return null; } };
  const cong = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const lechT2 = (s) => (new Date(s + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const lichCua = (pv) => db.all('menu_lich_xoay', 'SELECT * FROM menu_lich_xoay WHERE campusId = ? AND huy = 0', [pv]);
  const mauCuaPhamVi = (pv, d) => {
    const l = lichCua(pv).find(x => x.tuNgay <= d && d <= x.denNgay);
    if (!l) return undefined;
    const thuTu = docJ(l.thuTu) || [];
    const k = Math.floor((Date.parse(cong(d, -lechT2(d)) + 'T00:00:00Z') - Date.parse(l.tuNgay + 'T00:00:00Z')) / (7 * 86400000));
    const m = db.first('menu_mau', 'SELECT * FROM menu_mau WHERE id = ?', [thuTu[k % thuTu.length]]);
    const meals = m && (docJ(m.ngay) || {})[String(lechT2(d))];
    return Array.isArray(meals) && meals.length ? meals : null;
  };
  const anh = (pv, tu, den) => {
    const giai = mau.giaiKhoang(pv || null, tu, den);
    const ra = { homNay: require('./lib/ngay').homNay(), ngay: {}, mau: {}, congBo: {} };
    for (let d = tu; d <= den; d = cong(d, 1)) {
      if (lechT2(d) > 4) continue;
      const x = giai.get(d);
      ra.ngay[d] = x ? x.meals : null;
      let m = mauCuaPhamVi(pv || '', d);
      if (m === undefined && pv) m = mauCuaPhamVi('', d);
      ra.mau[d] = m || null;
      ra.congBo[cong(d, -lechT2(d))] = mau.daCongBo(pv || '', cong(d, -lechT2(d)));
    }
    return ra;
  };
`;
const chup = (dir, gio, pv, tu = W, den = congNgay(W2, 4)) => buoc(dir, gio, `${ANH} return anh(A.pv, A.tu, A.den);`, { pv, tu, den });

const J = (x) => JSON.stringify(x);
const coSuaChieu = (meals) => (meals || []).some(b => b.type === 'milk' && (b.items || []).length);
const tuanCua = (d) => congNgay(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));

// LUẬT CHUNG — canh sau mỗi bước. `chuY`: ngày văn phòng chủ ý sửa riêng.
// `truoc`: ảnh chụp bước trước (ngày đã qua phải giữ nguyên so với nó).
function canh(ten, a, { chuY = [], truoc = null } = {}) {
  const sai = [];
  const quaKhuDoi = [];
  for (const [d, meals] of Object.entries(a.ngay)) {
    if (d < a.homNay) {
      if (truoc && d in truoc.ngay && J(truoc.ngay[d]) !== J(meals)) quaKhuDoi.push(d);
      continue;
    }
    if (a.congBo[tuanCua(d)] || chuY.includes(d) || !a.mau[d]) continue;
    if (J(meals) !== J(a.mau[d])) sai.push(d);
  }
  check(`${ten}: mọi ngày từ hôm nay (${a.homNay.slice(8)}/12) của tuần chưa công bố đúng y mẫu`, !sai.length,
    sai.map(d => ({ ngay: d, dangCo: (a.ngay[d] || []).map(b => `${b.label}: ${(b.items || []).join(', ')}`), mau: (a.mau[d] || []).map(b => `${b.label}: ${(b.items || []).join(', ')}`) })));
  if (truoc) check(`${ten}: ngày đã qua giữ nguyên món đã ăn`, !quaKhuDoi.length, quaKhuDoi);
}
const demSua = (a, t2) => [0, 1, 2, 3, 4].filter(i => coSuaChieu(a.ngay[congNgay(t2, i)])).length;

try {
  // =========================================================================
  console.log('\n[KB1] Sửa mẫu giữa tuần (thêm bữa sữa chiều) — bản dùng chung, tuần chưa công bố');
  // Thứ Hai: mẫu chưa có bữa sữa chiều, đặt lịch từ tuần này. Thứ Hai (cùng
  // ngày) sửa mẫu một lần; thứ Ba thêm sữa chiều cho cả năm ngày; thứ Tư sửa tiếp.
  {
    const dir = kichBan('kb1');
    const id = buoc(dir, GIO.T2s, `
      const m = mau.themMau('', { ngay: A.v1 }).mau;
      mau.themLich('', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      return m.id;`, { v1: ngayMau('v1', KHONG_SUA), W });
    let a = chup(dir, GIO.T2s, '');
    canh('thứ Hai 08:00, vừa đặt lịch', a);
    let truoc = a;
    buoc(dir, GIO.T2, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v1b', KHONG_SUA) });
    a = chup(dir, GIO.T2, '');
    canh('thứ Hai 10:00, sửa mẫu ngay trong ngày (hôm nay chưa ăn hết)', a, { truoc });
    truoc = a;
    buoc(dir, GIO.T3, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v2') });
    a = chup(dir, GIO.T3, '');
    console.log(`    (tuần này có sữa chiều ${demSua(a, W)}/5 ngày; tuần sau ${demSua(a, W1)}/5)`);
    canh('thứ Ba, thêm sữa chiều vào mẫu', a, { truoc });
    check('thứ Ba: hôm nay (thứ Ba) có bữa sữa chiều như mẫu', coSuaChieu(a.ngay['2026-12-08']), a.ngay['2026-12-08']);
    check('thứ Ba: tuần sau đủ 5/5 ngày sữa chiều', demSua(a, W1) === 5, demSua(a, W1));
    truoc = a;
    buoc(dir, GIO.T4, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v3') });
    a = chup(dir, GIO.T4, '');
    canh('thứ Tư, sửa mẫu lần nữa', a, { truoc });
    check('thứ Tư: thứ Ba (đã qua) giữ đúng món đã ăn hôm ấy (bản có sữa chiều)', J(a.ngay['2026-12-08']) === J(truoc.ngay['2026-12-08']));
  }

  // =========================================================================
  console.log('\n[KB2] Đổi mẫu cho tuần đang chạy vào thứ Tư (Thực đơn dự kiến theo tháng) — cơ sở 1');
  {
    const dir = kichBan('kb2');
    const [a1, b1] = buoc(dir, GIO.T2s, `
      const a = mau.themMau('cs1', { ten: 'Mẫu A', ngay: A.va }).mau;
      const b = mau.themMau('cs1', { ten: 'Mẫu B', ngay: A.vb }).mau;
      const tuan = mau.cacThuHaiCuaThang('2026-12').map(t => ({ thuHai: t, mauId: a.id }));
      mau.datThang('cs1', '2026-12', tuan);
      return [a.id, b.id];`, { va: ngayMau('A', KHONG_SUA), vb: ngayMau('B') });
    let a = chup(dir, GIO.T2s, 'cs1');
    canh('thứ Hai, cả tháng theo Mẫu A', a);
    const truoc = a;
    const kq = buoc(dir, GIO.T4, `
      const tuan = mau.cacThuHaiCuaThang('2026-12').map(t => ({ thuHai: t, mauId: A.b }));
      return mau.datThang('cs1', '2026-12', tuan);`, { b: b1 });
    check('datThang chạy được', kq && Array.isArray(kq.tuan), kq);
    a = chup(dir, GIO.T4, 'cs1');
    console.log(`    (tuần này có sữa chiều ${demSua(a, W)}/5 ngày; tuần sau ${demSua(a, W1)}/5)`);
    canh('thứ Tư, đổi cả tháng sang Mẫu B', a, { truoc });
    check('thứ Tư: hôm nay theo Mẫu B (có sữa chiều)', coSuaChieu(a.ngay['2026-12-09']) && /Trưa B/.test(J(a.ngay['2026-12-09'])), a.ngay['2026-12-09']);
    check('thứ Tư: thứ Hai, thứ Ba (đã qua) giữ Mẫu A', /Trưa A/.test(J(a.ngay[W])) && /Trưa A/.test(J(a.ngay['2026-12-08'])));
    void a1;
  }

  // =========================================================================
  console.log('\n[KB3] Bản dùng chung có dòng thiếu sữa ở vài ngày, cơ sở 2 đặt mẫu riêng');
  {
    const dir = kichBan('kb3');
    const id = buoc(dir, GIO.T2s, `
      for (const d of A.ngayChung) db.insert('menus', { id: db.nextId('menu'), date: d, meals: A.thieu });
      const m = mau.themMau('cs2', { ngay: A.c }).mau;
      mau.themLich('cs2', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      return m.id;`, { ngayChung: ['2026-12-10', '2026-12-11', W1], thieu: bua5('chung thiếu sữa', 0, false), c: ngayMau('C'), W });
    let a = chup(dir, GIO.T2s, 'cs2');
    canh('thứ Hai, cơ sở 2 theo mẫu riêng (dòng dùng chung không che)', a);
    const chung = chup(dir, GIO.T2s, '');
    canh('thứ Hai, bản dùng chung không có lịch: dòng của văn phòng giữ nguyên', chung, { chuY: ['2026-12-10', '2026-12-11', W1] });
    const truoc = a;
    buoc(dir, GIO.T3, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('C2') });
    a = chup(dir, GIO.T3, 'cs2');
    canh('thứ Ba, sửa mẫu cơ sở 2', a, { truoc });
  }

  // =========================================================================
  console.log('\n[KB4] Công bố rồi sửa mẫu: tuần đã công bố giữ món đã chốt, tuần chưa công bố theo mẫu');
  {
    const dir = kichBan('kb4');
    const id = buoc(dir, GIO.T2s, `
      const m = mau.themMau('', { ngay: A.v1 }).mau;
      mau.themLich('', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      mau.congBoTuan('', A.W, { cach: 'ngay' });
      return m.id;`, { v1: ngayMau('v1', KHONG_SUA), W });
    const daCongBo = chup(dir, GIO.T2s, '');
    buoc(dir, GIO.T3, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v2') });
    let a = chup(dir, GIO.T3, '');
    canh('thứ Ba, sửa mẫu sau khi công bố tuần này', a, { truoc: daCongBo });
    check('tuần này đã công bố: cả năm ngày giữ món đã chốt (C6)',
      [0, 1, 2, 3, 4].every(i => J(a.ngay[congNgay(W, i)]) === J(daCongBo.ngay[congNgay(W, i)])));
    buoc(dir, GIO.T3, "mau.congBoTuan('', A.W1, { cach: 'ngay' });", { W1 });
    const cb1 = chup(dir, GIO.T3, '');
    buoc(dir, GIO.T4, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v3') });
    a = chup(dir, GIO.T4, '');
    canh('thứ Tư, sửa mẫu sau khi công bố cả tuần sau', a, { truoc: cb1 });
    check('tuần sau đã công bố: giữ món đã chốt (C6)', [0, 1, 2, 3, 4].every(i => J(a.ngay[congNgay(W1, i)]) === J(cb1.ngay[congNgay(W1, i)])));
    check('tuần sau nữa (chưa công bố) theo bản mới', /Trưa v3/.test(J(a.ngay[W2])), a.ngay[W2]);
  }

  console.log('\n[KB4b] Tuần đã công bố từ lúc chưa có món, đặt lịch sau đó, rồi sửa mẫu — cơ sở 3');
  {
    const dir = kichBan('kb4b');
    // Chuyển đổi lúc cập nhật (Đ268) công bố tuần đang chạy dù chưa có món.
    buoc(dir, GIO.T2s, "db.insert('menu_cong_bo', { campusId: 'cs3', thuHai: A.W, congBoLuc: '2026-12-07T00:00:00.000Z', cach: 'chuyen-doi', baoLuc: '2026-12-07T00:00:00.000Z' });", { W });
    const id = buoc(dir, GIO.T3, `
      const m = mau.themMau('cs3', { ngay: A.v1 }).mau;
      mau.themLich('cs3', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      return m.id;`, { v1: ngayMau('v1', KHONG_SUA), W });
    const truoc = chup(dir, GIO.T3, 'cs3');
    check('thứ Ba, đặt lịch: các ngày tới của tuần (đã công bố, đang trống) có món mẫu',
      ['2026-12-09', '2026-12-10', '2026-12-11'].every(d => /Trưa v1/.test(J(truoc.ngay[d]))), truoc.ngay);
    buoc(dir, GIO.T4, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v2') });
    const a = chup(dir, GIO.T4, 'cs3');
    check('thứ Tư, sửa mẫu: tuần đã công bố KHÔNG tự đổi món (kể cả thứ Năm, thứ Sáu chưa tới) — C6',
      [0, 1, 2, 3, 4].every(i => J(a.ngay[congNgay(W, i)]) === J(truoc.ngay[congNgay(W, i)])),
      [0, 1, 2, 3, 4].map(i => congNgay(W, i)).filter(d => J(a.ngay[d]) !== J(truoc.ngay[d])));
    canh('thứ Tư, tuần sau (chưa công bố) theo bản mới', a, { truoc });
  }

  // =========================================================================
  console.log('\n[KB7] Đặt lịch ngay trong ngày rồi sửa mẫu cùng ngày — cơ sở 1 (lapNgayTrong không được khoá hôm nay)');
  {
    const dir = kichBan('kb7');
    const id = buoc(dir, GIO.T4, `
      const m = mau.themMau('cs1', { ngay: A.v1 }).mau;
      mau.themLich('cs1', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      return m.id;`, { v1: ngayMau('v1', KHONG_SUA), W });
    const truoc = chup(dir, GIO.T4, 'cs1');
    check('thứ Tư đặt lịch: thứ Hai, thứ Ba (đã qua, trống hẳn) lấy món mẫu',
      /Trưa v1/.test(J(truoc.ngay[W])) && /Trưa v1/.test(J(truoc.ngay['2026-12-08'])));
    canh('thứ Tư, vừa đặt lịch', truoc);
    buoc(dir, '2026-12-09T14:00', 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v2') });
    const a = chup(dir, '2026-12-09T14:00', 'cs1');
    canh('thứ Tư 14:00, sửa mẫu cùng ngày', a, { truoc });
    check('…hôm nay có bữa sữa chiều như mẫu vừa sửa', coSuaChieu(a.ngay['2026-12-09']), a.ngay['2026-12-09']);
  }

  // =========================================================================
  console.log('\n[KB8] Đoạn lịch BẢN CŨ ghi hôm 25/11 phủ cả tuần 23/11 — ngày 25/11 đã ăn bản dùng chung, cập nhật xong không được viết lại');
  // Bản trước Đ272 áp mẫu từ SAU ngày mốc: hôm 25/11 cơ sở 1 ăn bản dùng chung.
  // Đoạn lịch ghi thẳng như dữ liệu đã có sẵn lúc cập nhật (bản mới không còn
  // đường nào ghi ra một đoạn lịch theo luật cũ).
  {
    const dir = kichBan('kb8');
    const T = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'];
    const id = buoc(dir, '2026-11-25T10:00', `
      db.run("DELETE FROM menus WHERE date BETWEEN '2026-11-23' AND '2026-11-29'");
      db.run("DELETE FROM menu_campus WHERE date BETWEEN '2026-11-23' AND '2026-11-29'");
      A.T.forEach((d, i) => db.insert('menus', { id: db.nextId('menu'), date: d, meals: A.chung[String(i)] }));
      const m = mau.themMau('cs1', { ten: 'Mẫu cs1', ngay: A.v }).mau;
      db.insert('menu_lich_xoay', { id: db.nextId('mlich'), campusId: 'cs1', tuNgay: '2026-11-23', denNgay: '2027-01-29',
        thuTu: JSON.stringify([m.id]), huy: 0, nguoiSua: null, capNhatLuc: '2026-11-25T03:00:00.000Z' });
      return m.id;`, { T, chung: ngayMau('Chung'), v: ngayMau('cs1') });
    const trua = (a, d) => ((a.ngay[d] || []).find(b => b.type === 'lunch') || { items: [] }).items[0] || null;
    const ky = (a) => T.map(d => trua(a, d));
    const DUNG = ['Trưa Chung T2', 'Trưa Chung T3', 'Trưa Chung T4', 'Trưa cs1 T5', 'Trưa cs1 T6'];
    let a = chup(dir, '2026-12-03T10:00', 'cs1', T[0], T[4]);
    check('03/12 đọc lại: 23–24/11 bản dùng chung, 25/11 (ngày mốc) VẪN bản dùng chung như đã ăn, 26–27/11 theo mẫu',
      J(ky(a)) === J(DUNG), ky(a));
    // Bản mới ghi một đoạn lịch khác (ghi mốc luật mới) rồi sửa mẫu cơ sở 1 (chốt quá khứ).
    buoc(dir, '2026-12-03T10:00', `
      const m2 = mau.themMau('cs2', { ngay: A.v }).mau;
      mau.themLich('cs2', { tuNgay: '2026-12-07', denNgay: '2027-01-29', thuTu: [m2.id] });
      mau.suaMau(A.id, { ngay: A.v2 });`, { id, v: ngayMau('cs2'), v2: ngayMau('cs1 mới') });
    a = chup(dir, '2026-12-03T10:00', 'cs1', T[0], T[4]);
    check('03/12 sau khi bản mới đặt lịch và sửa mẫu: tuần 23/11 vẫn y như đã ăn', J(ky(a)) === J(DUNG), ky(a));
  }

  // =========================================================================
  console.log('\n[KB9] Cơ sở 1 công bố tuần sau (ăn theo mẫu dùng chung) rồi mẫu dùng chung được sửa');
  // Món chốt lúc cơ sở 1 công bố là của CƠ SỞ 1: bản dùng chung và cơ sở chưa
  // công bố vẫn theo mẫu; cơ sở 1 giữ món gia đình đã thấy, kể cả khi bản dùng
  // chung công bố sau với món mới.
  {
    const dir = kichBan('kb9');
    const id = buoc(dir, GIO.T2s, `
      const m = mau.themMau('', { ngay: A.v1 }).mau;
      mau.themLich('', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      mau.congBoTuan('cs1', A.W1, { cach: 'ngay' });
      return m.id;`, { v1: ngayMau('v1', KHONG_SUA), W, W1 });
    const cs1Truoc = chup(dir, GIO.T2s, 'cs1');
    buoc(dir, GIO.T3, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v2') });
    const chung = chup(dir, GIO.T3, '');
    console.log(`    (tuần sau: bản dùng chung có sữa chiều ${demSua(chung, W1)}/5 ngày)`);
    canh('thứ Ba, bản dùng chung (chưa công bố tuần sau) theo mẫu vừa sửa', chung);
    const cs2 = chup(dir, GIO.T3, 'cs2');
    console.log(`    (tuần sau: cơ sở 2 có sữa chiều ${demSua(cs2, W1)}/5 ngày)`);
    canh('thứ Ba, cơ sở 2 (ăn theo bản dùng chung, chưa công bố) theo mẫu vừa sửa', cs2);
    const cs1 = chup(dir, GIO.T3, 'cs1');
    const giuCs1 = (a) => [0, 1, 2, 3, 4].every(i => J(a.ngay[congNgay(W1, i)]) === J(cs1Truoc.ngay[congNgay(W1, i)]));
    check('thứ Ba, cơ sở 1: tuần sau đã công bố giữ món đã chốt (C6)', giuCs1(cs1));
    canh('thứ Ba, cơ sở 1: tuần chưa công bố theo mẫu vừa sửa', cs1);
    const rieng = buoc(dir, GIO.T3, `return [...mau.giaiKhoang('cs1', A.W1, A.den).values()].map(x => x.rieng);`, { W1, den: congNgay(W1, 4) });
    check('cơ sở 1: món đã chốt KHÔNG thành thực đơn bếp riêng (Nhật ký không hiện lại bữa cơ sở đã tắt — Đ260g)',
      rieng.length === 5 && rieng.every(x => x === false), rieng);
    buoc(dir, '2026-12-11T18:00', "mau.congBoTuan('', A.W1, { cach: 'tu-dong' });", { W1 });
    const sau = chup(dir, '2026-12-11T18:00', 'cs1');
    check('thứ Sáu bản dùng chung công bố tuần sau (món mới): cơ sở 1 vẫn giữ món đã công bố', giuCs1(sau));
    const cs2Sau = chup(dir, '2026-12-11T18:00', 'cs2');
    check('…cơ sở 2 công bố theo bản dùng chung, đủ 5/5 ngày sữa chiều', demSua(cs2Sau, W1) === 5, demSua(cs2Sau, W1));
  }

  // =========================================================================
  console.log('\n[KB10] Cơ sở 1 công bố tuần sau lúc còn trống, rồi bản dùng chung đặt lịch phủ tuần ấy, rồi sửa mẫu dùng chung');
  {
    const dir = kichBan('kb10');
    buoc(dir, GIO.T2s, "db.insert('menu_cong_bo', { campusId: 'cs1', thuHai: A.W1, congBoLuc: '2026-12-07T00:00:00.000Z', cach: 'ngay', baoLuc: '2026-12-07T00:00:00.000Z' });", { W1 });
    const id = buoc(dir, GIO.T2, `
      const m = mau.themMau('', { ngay: A.v1 }).mau;
      mau.themLich('', { tuNgay: A.W, denNgay: '2027-01-29', thuTu: [m.id] });
      return m.id;`, { v1: ngayMau('v1', KHONG_SUA), W });
    const truoc = chup(dir, GIO.T2, 'cs1');
    buoc(dir, GIO.T3, 'mau.suaMau(A.id, { ngay: A.v });', { id, v: ngayMau('v2') });
    const a = chup(dir, GIO.T3, 'cs1');
    const doi = [0, 1, 2, 3, 4].map(i => congNgay(W1, i)).filter(d => J(a.ngay[d]) !== J(truoc.ngay[d]));
    check('thứ Ba, sửa mẫu dùng chung: tuần cơ sở 1 đã công bố KHÔNG tự đổi món (không ai được báo)', !doi.length, doi);
    canh('thứ Ba, bản dùng chung theo mẫu vừa sửa', chup(dir, GIO.T3, ''));
  }
} finally {
  for (const d of cacThuMuc) donThuMucTam(d);
}
tongKet();
