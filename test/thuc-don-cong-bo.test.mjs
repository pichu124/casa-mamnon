// Bài máy chủ cho CÔNG BỐ THỰC ĐƠN THEO LỊCH (Đ268, chủ dự án duyệt 02/12).
//
// Chạy bằng:  node test/thuc-don-cong-bo.test.mjs
//
//   1. Ngày đã qua CHƯA TỪNG có món lấy món theo mẫu khi văn phòng đặt dự kiến;
//      ngày đã có món giữ nguyên.
//   2. Gia đình chỉ nhận MỘT tuần: tuần chứa hôm nay; từ thứ Sáu sau giờ công
//      bố và cuối tuần thì tuần sau (nếu đã công bố). Tuần chưa công bố không lộ món.
//   3. Hẹn giờ, công bố ngay, tự công bố 17:30 thứ Sáu — không báo hai lần, mỗi
//      nhà một tin; tuần không có món thì không công bố.
//   4. Công bố là chốt: sửa mẫu sau đó không đổi món tuần đã công bố.
//   5. Sửa sau công bố: thiếu lý do → 400; có lý do → lịch sử + tin có từ → sang
//      và lý do. Nạp Excel cũng vậy.
//   6. Chuyển đổi khi cập nhật: tuần đang chạy coi là đã công bố.
//   7. Cô, văn phòng vẫn xem mọi tuần; app vẫn đăng nhập được.
//
// Mọi mốc giờ đi qua ĐỒNG HỒ THỬ `CASA_GIO_THU` (lib/ngay.js): bài không phụ
// thuộc hôm nay là thứ mấy. Đổi giờ = dựng lại máy chủ với đồng hồ mới trên
// cùng thư mục dữ liệu; việc hẹn giờ chạy một lượt ngay lúc khởi động.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, khoaVaoCoSo, datChucVu,
  dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 9510);
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

// Tuần A (đang chạy lúc bắt đầu), tuần B, tuần C.
const A = '2026-12-07';
const B = '2026-12-14';
const C = '2026-12-21';
const ngayCua = (t2) => [0, 1, 2, 3, 4].map(i => congNgay(t2, i));
const bua = (mon) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${mon}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${mon}`, 'Canh rau'] },
];
const caTuan = (t2, mon) => ngayCua(t2).map((date, i) => ({ date, meals: bua(`${mon} ${i}`) }));
const ngayMau = (ten) => Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), bua(`${ten} ${i}`)]));

process.env.CASA_GIO_THU = '2026-12-09T10:00';   // thứ Tư của tuần A: dữ liệu mẫu sinh theo mốc này
const DIR = thuMucTam('thuc-don-cong-bo');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  // Tuần A: thứ Hai trống hẳn, thứ Ba có món riêng của cơ sở 1, thứ Tư (hôm
  // nay) – thứ Sáu giữ món dùng chung của dữ liệu mẫu. Tuần B, C trống.
  c.prepare('DELETE FROM menus WHERE date IN (?, ?) OR date >= ?').run(A, congNgay(A, 1), B);
  c.prepare('INSERT INTO menu_campus (campusId, date, meals, nguoiDang, capNhatLuc) VALUES (?, ?, ?, NULL, ?)')
    .run('cs1', congNgay(A, 1), JSON.stringify(bua('riêng cs1 thứ Ba')), new Date().toISOString());
  // Tuần gia đình đã được báo theo luật cũ (Đ264c) — chuyển đổi phải coi là đã công bố.
  c.prepare('INSERT INTO menu_mau_bao (campusId, thuHai, baoLuc) VALUES (?, ?, ?)').run('cs1', '2026-11-30', '2026-11-27T10:00:00.000Z');
  // Tuần TRƯỚC tuần chuyển đổi (23/11): ngày 26/11 có món dùng chung — gia đình
  // đọc lại nhật ký ngày ấy sau khi cập nhật vẫn phải thấy món.
  c.prepare('INSERT INTO menus (id, date, meals) VALUES (?, ?, ?)').run('menu_thu_2611', '2026-11-26', JSON.stringify(bua('ngày 26/11')));
  // Cơ sở 2 có lịch mẫu riêng từ trước tuần 30/11; tuần ấy gia đình đã được báo
  // theo luật cũ (menu_tuan_da_gui). Bản dùng chung cũng có món thứ Ba 01/12.
  c.prepare('INSERT INTO menu_mau (id, campusId, so, ten, ngay, nguoiSua, capNhatLuc) VALUES (?, ?, ?, ?, ?, NULL, ?)')
    .run('mm_cs2_cu', 'cs2', 1, 'Mẫu cũ cơ sở 2', JSON.stringify({ 1: bua('mẫu cũ cs2 thứ Ba') }), '2026-11-01T00:00:00.000Z');
  c.prepare('INSERT INTO menu_lich_xoay (id, campusId, tuNgay, denNgay, thuTu, huy, nguoiSua, capNhatLuc) VALUES (?, ?, ?, ?, ?, 0, NULL, ?)')
    .run('ml_cs2_cu', 'cs2', '2026-11-30', '2026-12-06', JSON.stringify(['mm_cs2_cu']), '2026-11-01T00:00:00.000Z');
  c.prepare('INSERT INTO menus (id, date, meals) VALUES (?, ?, ?)').run('menu_thu_0112', '2026-12-01', JSON.stringify(bua('chung 01/12')));
  c.prepare('INSERT INTO menu_tuan_da_gui (campusId, thuHai, vanTay, guiLuc) VALUES (?, ?, ?, ?)').run('cs2', '2026-11-30', 'cu', '2026-11-27T10:00:00.000Z');
  c.close();
}
const mkQT = taoQuanTri(DIR, 'Ban Giám Hiệu', 'tdcb_qt');
const mkQL2 = taoQuanTri(DIR, 'Quản Lý Cơ Sở 2', 'tdcb_ql2');
datChucVu(DIR, 'tdcb_ql2', 'quanly-coso');
khoaVaoCoSo(DIR, 'tdcb_ql2', 'cs2');
daDoiMatKhau(DIR, 'tdcb_qt', 'tdcb_ql2');

const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };
const congBo = (cs, t2) => doc('SELECT * FROM menu_cong_bo WHERE campusId = ? AND thuHai = ?', cs, t2)[0] || null;
const tinTieuDe = (t) => doc('SELECT audience, body FROM notifications WHERE title = ? ORDER BY audience', t);
const soTinThucDon = () => doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;

// Gọi thẳng một hàm của lib/thuc-don-mau.js ở một thời điểm bất kỳ (tiến trình riêng).
function goiMau(ten, ...doiSo) {
  const ra = execFileSync(process.execPath, ['-e', `
    const kq = require('./lib/thuc-don-mau')[process.argv[1]](...JSON.parse(process.argv[2]));
    setTimeout(() => { require('fs').writeSync(1, '@@' + JSON.stringify(kq)); process.exit(0); }, 300);
  `, ten, JSON.stringify(doiSo)], { cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: DIR, HEN_GIO_PHUT: '0' } });
  return JSON.parse(ra.split('@@').pop());
}

let sv = null;
let req = null;
let login = null;
async function dungLuc(gio, env = {}) {
  if (sv) await sv.dungHan();
  sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: gio, ...env } });
  req = taoReq(sv.BASE);
  login = taoLogin(req);
  const ck = {
    QT: (await login('tdcb_qt', mkQT)).cookie,
    QL2: (await login('tdcb_ql2', mkQL2)).cookie,
    GV: (await login('giaovien', '123456')).cookie,
    PH: (await login('phuhuynh', '123456')).cookie,   // p1: hai con, Chồi 2 + Lá 1 (cơ sở 1)
  };
  check(`[${gio}] app vẫn đăng nhập được cả bốn vai`, !!(ck.QT && ck.QL2 && ck.GV && ck.PH));
  return ck;
}
const tinCua = async (ck, tieuDe) => {
  const d = (await req('GET', '/api/notifications', { cookie: ck })).data;
  return (Array.isArray(d) ? d : (d.list || d.thongBao || [])).filter(n => n.title === tieuDe);
};
const monNgay = (data, date) => {
  const m = (data.menus || []).find(x => x.date === date);
  return m ? m.meals.flatMap(b => b.items).join(' | ') : '';
};

try {
  // =========================================================================
  let ck = await dungLuc('2026-12-09T10:00');   // thứ Tư, tuần A
  console.log('\n[6] Chuyển đổi khi cập nhật: tuần đang chạy coi là đã công bố');
  {
    for (const cs of ['', 'cs1', 'cs2', 'cs3']) {
      const r = congBo(cs, A);
      check(`(${cs || 'bản chung'}, tuần A) đã công bố, cách "chuyển đổi"`, r && r.congBoLuc && r.cach === 'chuyen-doi', r);
    }
    const cu = congBo('cs1', '2026-11-30');
    check('tuần đã báo theo luật cũ (menu_mau_bao) cũng coi là đã công bố', cu && cu.congBoLuc === '2026-11-27T10:00:00.000Z', cu);
    check('tuần B chưa công bố', !congBo('cs1', B));
    const cs2Cu = (await req('GET', '/api/menu?tuan=2026-11-30&campusId=cs2', { cookie: ck.QT })).data;
    check('tuần đã qua được chuyển đổi: ngày cơ sở 2 ăn theo mẫu riêng cũ GIỮ món mẫu (bản dùng chung không viết lại)',
      monNgay(cs2Cu, '2026-12-01').includes('mẫu cũ cs2 thứ Ba'), monNgay(cs2Cu, '2026-12-01'));
    check('…món ấy đã chép thành dòng thật của cơ sở 2',
      doc('SELECT 1 FROM menu_campus WHERE campusId = ? AND date = ?', 'cs2', '2026-12-01').length === 1);
    {
      const w = new Database(CSDL);
      w.prepare("INSERT INTO nhatky_ngay (id, studentId, ngay, anTrua, capNhatLuc) VALUES ('nk_thu_2611', 's1', '2026-11-26', 'het', '2020-01-01T00:00:00.000Z')").run();
      w.close();
    }
    const nk = (await req('GET', '/api/nhatky?studentId=s1&tu=2026-11-26&den=2026-11-26', { cookie: ck.PH })).data;
    const ngay2611 = ((nk && nk.ngayCo) || []).find(n => n.ngay === '2026-11-26');
    check('tuần TRƯỚC tuần chuyển đổi: nhật ký của gia đình vẫn kèm món ngày 26/11 như trước khi cập nhật',
      !!ngay2611 && JSON.stringify(ngay2611.buaAn || []).includes('ngày 26/11'), ngay2611);
    const r = await req('GET', '/api/menu', { cookie: ck.PH });
    check('gia đình thấy tuần A, có món', r.status === 200 && r.data.from === A && r.data.menus.length >= 3 && r.data.chuaCongBo === false, r.data);
    check('…và thẻ "Hôm nay" có món của hôm nay', r.data.homNay && r.data.homNay.date === '2026-12-09', r.data.homNay);
  }

  // =========================================================================
  console.log('\n[1] Ngày đã qua chưa từng có món lấy theo mẫu; ngày đã có món giữ nguyên');
  let mauId;
  {
    const m = await req('POST', '/api/menu/mau', { cookie: ck.QT, body: { campusId: 'cs1', ten: 'Mẫu một', ngay: ngayMau('M1') } });
    check('thêm được mẫu cho bếp cơ sở 1', m.status === 201, m.data);
    mauId = m.data.mau.id;
    const thang = await req('GET', '/api/menu/du-kien-thang?thang=2026-12&campusId=cs1', { cookie: ck.QT });
    const tuan = thang.data.tuan.map(t => ({ thuHai: t.thuHai, mauId: t.thuHai === A || t.thuHai === B ? mauId : null }));
    const d = await req('PUT', '/api/menu/du-kien-thang', { cookie: ck.QT, body: { campusId: 'cs1', thang: '2026-12', tuan } });
    check('đặt dự kiến tháng 12 (tuần A, B theo Mẫu một)', d.status === 200, d.data);
    const r = (await req('GET', `/api/menu?tuan=${A}&campusId=cs1`, { cookie: ck.QT })).data;
    check('thứ Hai đã qua, trống hẳn → lấy món thứ Hai của mẫu', monNgay(r, A).includes('M1 0'), monNgay(r, A));
    check('…ghi thành dòng thật của cơ sở 1',
      doc('SELECT 1 FROM menu_campus WHERE campusId = ? AND date = ?', 'cs1', A).length === 1);
    check('thứ Ba đã có món riêng → giữ nguyên', monNgay(r, congNgay(A, 1)).includes('riêng cs1 thứ Ba'), monNgay(r, congNgay(A, 1)));
    const chungHomNay = doc('SELECT meals FROM menus WHERE date = ?', '2026-12-09')[0];
    check('thứ Tư (hôm nay) đã có món dùng chung → giữ nguyên, không lấy mẫu',
      !monNgay(r, '2026-12-09').includes('M1') && !!chungHomNay && monNgay(r, '2026-12-09') === JSON.parse(chungHomNay.meals).flatMap(b => b.items).join(' | '));
    check('[4] tuần A đã công bố: thứ Năm đang có món dùng chung KHÔNG bị mẫu che',
      !monNgay(r, '2026-12-10').includes('M1') && monNgay(r, '2026-12-10') !== '', monNgay(r, '2026-12-10'));
  }

  // =========================================================================
  console.log('\n[7] Cô và văn phòng vẫn xem mọi tuần');
  {
    const gv = (await req('GET', '/api/menu?week=1', { cookie: ck.GV })).data;
    check('cô mở được tuần sau (chưa công bố)', gv.from === B && monNgay(gv, congNgay(B, 1)).includes('M1 1'), gv.from);
    const qt = (await req('GET', `/api/menu?tuan=${C}&campusId=cs1`, { cookie: ck.QT })).data;
    check('văn phòng mở được tuần bất kỳ, kèm trạng thái công bố', qt.from === C && qt.congBo && qt.congBo.daCongBo === false
      && qt.congBo.tuDongLuc === '2026-12-18T10:30:00.000Z', qt.congBo);
    check('cô không nhận khoá trạng thái công bố / lịch sử', gv.congBo === undefined && gv.lichSuDieuChinh === undefined);
  }

  // =========================================================================
  console.log('\n[2] Gia đình chỉ nhận đúng một tuần');
  {
    for (const q of ['?week=1', `?tuan=${B}`, '?week=-1']) {
      const r = (await req('GET', `/api/menu${q}`, { cookie: ck.PH })).data;
      check(`tham số ${q} bị bỏ qua — vẫn tuần A`, r.from === A && !(r.menus || []).some(m => m.date >= B), r.from);
    }
  }

  // =========================================================================
  console.log('\n[3a] Soạn tuần B trước khi công bố: lưu im lặng, không ai thấy');
  {
    const truoc = soTinThucDon();
    const t1 = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: [{ date: B, meals: bua('cs1 sửa T2') }] } });
    check('cơ sở 1 sửa riêng thứ Hai tuần B — không cần lý do', t1.status === 200 && t1.data.daLuu === 1 && !t1.data.dieuChinh, t1.data);
    const t2 = await req('PUT', '/api/menu/tuan', { cookie: ck.QL2, body: { ngay: caTuan(B, 'cs2') } });
    check('cơ sở 2 lưu cả tuần B', t2.status === 200 && t2.data.daLuu === 5, t2.data);
    const t3 = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { ngay: caTuan(B, 'chung') } });
    check('bản dùng chung lưu cả tuần B', t3.status === 200 && t3.data.daLuu === 5, t3.data);
    check('không có tin thực đơn nào', soTinThucDon() === truoc, [truoc, soTinThucDon()]);
    const vuot = await req('POST', '/api/menu/cong-bo', { cookie: ck.QL2, body: { campusId: 'cs1', tuan: B } });
    check('quản lý cơ sở 2 không công bố được cơ sở 1', vuot.status === 403, vuot.status);
    const qua = await req('POST', '/api/menu/cong-bo', { cookie: ck.QT, body: { campusId: 'cs1', tuan: '2026-11-30' } });
    check('tuần đã qua → 400', qua.status === 400 && /đã qua/.test(qua.data.error), qua.data);
    const trong = await req('POST', '/api/menu/cong-bo', { cookie: ck.QT, body: { campusId: 'cs1', tuan: '2027-01-04' } });
    check('tuần chưa có món → 400 tiếng Việt', trong.status === 400 && /chưa có món/.test(trong.data.error), trong.data);
    const sai = await req('POST', '/api/menu/cong-bo', { cookie: ck.QT, body: { tuan: B, congBo: { henLuc: '2026-12-10 8h' } } });
    check('giờ hẹn sai dạng → 400', sai.status === 400, sai.data);
  }

  console.log('\n[3b] Công bố ngay (cơ sở 2), hẹn giờ (bản dùng chung)');
  {
    const r = await req('POST', '/api/menu/cong-bo', { cookie: ck.QL2, body: { tuan: B } });
    check('cơ sở 2 "công bố ngay" tuần B', r.status === 200 && r.data.ngay === true && r.data.congBo.daCongBo === true, r.data);
    const cb = congBo('cs2', B);
    check('…ghi dấu công bố "ngay", người công bố', cb && cb.cach === 'ngay' && !!cb.nguoiCongBo, cb);
    check('…tin "Thực đơn tuần từ 14/12 đã có" tới nhóm cơ sở 2 (Mầm 1), không tới cơ sở 1',
      tinTieuDe('Thực đơn tuần từ 14/12 đã có').map(x => x.audience).join() === 'c3', tinTieuDe('Thực đơn tuần từ 14/12 đã có'));
    check('…ghi vân tay tuần đã báo', doc('SELECT 1 FROM menu_tuan_da_gui WHERE campusId = ? AND thuHai = ?', 'cs2', B).length === 1);
    const than = (tinTieuDe('Thực đơn tuần từ 14/12 đã có')[0] || {}).body || '';
    check('…tin công bố sớm (thứ Tư) nói rõ gia đình xem được từ 17:30 thứ Sáu 11/12, không gọi "tuần tới"',
      /xem được từ 17:30 thứ Sáu 11\/12/.test(than) && /tuần từ 14\/12/.test(than) && !/tuần tới/.test(than), than);
    check('gia đình cơ sở 2 công bố sớm (thứ Tư): thứ Năm vẫn xem tuần A',
      goiMau('tuanGiaDinhXem', 'cs2', { homNay: '2026-12-10', gio: '09:00' }) === A);
    // Mốc chuyển = muộn hơn trong hai giờ: 17:30 thứ Sáu và giờ công bố tuần sau.
    check('…thứ Sáu 10:00 vẫn xem tuần A (công bố sớm không làm mất món thứ Sáu)',
      goiMau('tuanGiaDinhXem', 'cs2', { homNay: '2026-12-11', gio: '10:00' }) === A);
    check('…thứ Sáu 17:31 xem tuần B',
      goiMau('tuanGiaDinhXem', 'cs2', { homNay: '2026-12-11', gio: '17:31' }) === B);
    {
      // Công bố muộn — Chủ nhật 18:00 — thì chuyển đúng lúc ấy.
      const c = new Database(CSDL);
      c.prepare("INSERT INTO menu_cong_bo (campusId, thuHai, congBoLuc, cach) VALUES ('cs3', '2027-01-04', '2027-01-03T11:00:00.000Z', 'ngay')").run();
      c.close();
    }
    check('công bố Chủ nhật 18:00: Chủ nhật 17:59 vẫn tuần này, 18:00 sang tuần sau',
      goiMau('tuanGiaDinhXem', 'cs3', { homNay: '2027-01-03', gio: '17:59' }) === '2026-12-28'
      && goiMau('tuanGiaDinhXem', 'cs3', { homNay: '2027-01-03', gio: '18:00' }) === '2027-01-04');
    const h = await req('POST', '/api/menu/cong-bo', { cookie: ck.QT, body: { tuan: B, congBo: { henLuc: '2026-12-10T08:00' } } });
    check('bản dùng chung hẹn công bố 08:00 thứ Năm', h.status === 200 && h.data.ngay === false
      && h.data.congBo.henLuc === '2026-12-10T01:00:00.000Z' && h.data.congBo.daCongBo === false, h.data);
    const qt = (await req('GET', `/api/menu?tuan=${B}`, { cookie: ck.QT })).data;
    check('màn văn phòng thấy giờ hẹn', qt.congBo.henLuc === '2026-12-10T01:00:00.000Z', qt.congBo);
  }

  console.log('\n[3c] Thứ Năm 08:05: việc hẹn giờ công bố bản dùng chung, kéo theo cơ sở ăn hoàn toàn theo bản chung');
  {
    const ra = goiMau('congBoTheoLich', { homNay: '2026-12-10', gio: '07:59' });
    check('07:59 chưa tới giờ hẹn → chưa công bố', ra.length === 0 && !congBo('', B).congBoLuc, ra);
    const ra2 = goiMau('congBoTheoLich', { homNay: '2026-12-10', gio: '08:05' });
    check('08:05 → công bố bản chung, cách "hẹn"', congBo('', B).cach === 'hen' && !!congBo('', B).congBoLuc, congBo('', B));
    check('…kéo theo cơ sở 3 (không món riêng)', congBo('cs3', B) && !!congBo('cs3', B).congBoLuc, ra2);
    check('…KHÔNG kéo cơ sở 1 (có món riêng tuần B)', !congBo('cs1', B), congBo('cs1', B));
    const lai = goiMau('congBoTheoLich', { homNay: '2026-12-10', gio: '08:06' });
    check('chạy lại phút sau: không công bố gì thêm', lai.length === 0, lai);
  }

  // =========================================================================
  ck = await dungLuc('2026-12-11T17:00');   // thứ Sáu, trước giờ tự công bố
  console.log('\n[2b] Thứ Sáu 17:00: cơ sở 1 chưa công bố tuần B → gia đình vẫn xem tuần A');
  {
    check('khởi động lúc 17:00 thứ Sáu không tự công bố', !congBo('cs1', B));
    const r = (await req('GET', '/api/menu', { cookie: ck.PH })).data;
    check('gia đình cơ sở 1 xem tuần A', r.from === A, r.from);
  }

  // =========================================================================
  const truocTuDong = soTinThucDon();
  ck = await dungLuc('2026-12-11T17:31');   // thứ Sáu, sau 17:30
  console.log('\n[3d] Thứ Sáu 17:31: app tự công bố tuần B cho cơ sở 1, mỗi nhà một tin');
  {
    const cb = congBo('cs1', B);
    check('cơ sở 1 tuần B đã công bố, cách "tự động"', cb && cb.cach === 'tu-dong' && !!cb.congBoLuc, cb);
    const tieuDe = 'Thực đơn tuần từ 14/12 đã có';
    const nhan = tinTieuDe(tieuDe).map(x => x.audience);
    check('nhóm cơ sở 1 (Chồi 2, Lá 1, Nhà trẻ 1) nhận tin', ['c1', 'c2', 'c4'].every(c => nhan.includes(c)), nhan);
    const tin = await tinCua(ck.PH, tieuDe);
    check('nhà hai con chỉ thấy MỘT tin', tin.length === 1, tin.length);
    check('bấm vào mở đúng tuần B', tin[0] && tin[0].lienKet === `#/menu/tuan/${B}`, tin[0] && tin[0].lienKet);
    const r = (await req('GET', '/api/menu', { cookie: ck.PH })).data;
    check('gia đình cơ sở 1 nay xem tuần B', r.from === B && r.chuaCongBo === false && monNgay(r, B).includes('cs1 sửa T2'), r.from);
    check('[4] lúc công bố, món theo mẫu của tuần B đã chép thành dòng thật',
      doc('SELECT COUNT(*) AS n FROM menu_campus WHERE campusId = ? AND date BETWEEN ? AND ?', 'cs1', B, congNgay(B, 4))[0].n === 5);
    check('"Hôm nay" vẫn là món thứ Sáu tuần A', r.homNay && r.homNay.date === '2026-12-11', r.homNay);
    const soTin = soTinThucDon();
    check('chỉ thêm đúng tin công bố của cơ sở 1', soTin === truocTuDong + 3, [truocTuDong, soTin]);
  }
  const sauTuDong = soTinThucDon();
  ck = await dungLuc('2026-12-11T17:45');
  console.log('\n[3e] Khởi động lại 17:45 và chạy lại thứ Bảy: không báo hai lần');
  {
    check('khởi động lại không gửi thêm tin', soTinThucDon() === sauTuDong, [sauTuDong, soTinThucDon()]);
    const ra = goiMau('congBoTheoLich', { homNay: '2026-12-12', gio: '09:00' });
    check('thứ Bảy chạy lại: không công bố gì nữa', ra.length === 0 && soTinThucDon() === sauTuDong, ra);
    // Tuần B đã công bố ở mọi bếp; tuần C chưa ai soạn.
    check('[1 trống] tuần C trống hẳn: 17:31 thứ Sáu 18/12 không công bố gì',
      goiMau('congBoTheoLich', { homNay: '2026-12-18', gio: '17:31' }).length === 0
      && !doc('SELECT 1 FROM menu_cong_bo WHERE thuHai = ? AND congBoLuc IS NOT NULL', C).length);
  }

  console.log('\n[5d] Chép tuần (đường cũ) không ghi được vào tuần đã công bố');
  {
    const chep = await req('POST', '/api/menu/copy-week', { cookie: ck.QT, body: { campusId: 'cs3', week: 1 } });
    check('chép vào tuần B của cơ sở 3 (đã công bố, đang trống riêng) → 400 chỉ sang thẻ Thực đơn tuần',
      chep.status === 400 && /đã công bố cho phụ huynh/.test(chep.data.error || '') && /thẻ Thực đơn tuần/.test(chep.data.error || ''), chep.data);
    check('…không ghi dòng nào', doc('SELECT COUNT(*) AS n FROM menu_campus WHERE campusId = ?', 'cs3')[0].n === 0);
    const khong = await req('POST', '/api/menu/copy-week', { cookie: ck.QT, body: { campusId: 'cs1', week: 1 } });
    check('tuần đã công bố mà không còn ngày trống để chép → 200, chép 0 ngày', khong.status === 200 && khong.data.daChep === 0, khong.data);
  }

  // =========================================================================
  console.log('\n[4] Chốt: sửa mẫu sau khi công bố không đổi món tuần B');
  {
    const truoc = (await req('GET', `/api/menu?tuan=${B}&campusId=cs1`, { cookie: ck.QT })).data;
    check('thứ Ba tuần B đang là món Mẫu một', monNgay(truoc, congNgay(B, 1)).includes('M1 1'), monNgay(truoc, congNgay(B, 1)));
    const s = await req('PUT', `/api/menu/mau/${mauId}`, { cookie: ck.QT, body: { ngay: ngayMau('M1 MỚI') } });
    check('sửa Mẫu một', s.status === 200, s.data);
    const sau = (await req('GET', `/api/menu?tuan=${B}&campusId=cs1`, { cookie: ck.QT })).data;
    check('thứ Ba tuần B giữ món cũ', monNgay(sau, congNgay(B, 1)) === monNgay(truoc, congNgay(B, 1)), monNgay(sau, congNgay(B, 1)));
    const ph = (await req('GET', '/api/menu', { cookie: ck.PH })).data;
    check('gia đình cũng thấy món cũ', monNgay(ph, congNgay(B, 1)) === monNgay(truoc, congNgay(B, 1)));
  }

  // =========================================================================
  console.log('\n[5] Sửa sau khi đã công bố: bắt buộc lý do, có lịch sử, báo gia đình');
  const LY_DO = 'Nhà cung cấp hết cá, đổi sang gà';
  {
    const cuMon = (await req('GET', `/api/menu?tuan=${B}&campusId=cs1`, { cookie: ck.QT })).data.menus;
    const tuanSua = cuMon.filter(m => m.date <= congNgay(B, 4)).map(m => ({ date: m.date, meals: m.meals }));
    const giongHet = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: tuanSua } });
    check('lưu lại y nguyên (không đổi món) không cần lý do', giongHet.status === 200 && giongHet.data.daLuu === 0, giongHet.data);
    const doi = JSON.parse(JSON.stringify(tuanSua));
    const ngayBa = congNgay(B, 1);
    const monCu = doi[1].meals.find(b => b.type === 'lunch').items.join(', ');
    doi[1].meals.find(b => b.type === 'lunch').items = ['Gà kho gừng', 'Canh rau'];
    const truoc = soTinThucDon();
    const thieu = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: doi } });
    check('thiếu lý do → 400 đúng câu tiếng Việt', thieu.status === 400
      && thieu.data.error === 'Thực đơn tuần này đã công bố cho phụ huynh — ghi lý do điều chỉnh giúp nhé', thieu.data);
    check('…không ghi gì', !doc('SELECT 1 FROM menu_dieu_chinh').length && soTinThucDon() === truoc);
    const dai = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: doi, lyDo: 'x'.repeat(301) } });
    check('lý do quá 300 ký tự → 400', dai.status === 400, dai.data);
    const ok = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: doi, lyDo: LY_DO } });
    check('có lý do → lưu, ghi đúng một ngày', ok.status === 200 && ok.data.daLuu === 1 && ok.data.dieuChinh && ok.data.dieuChinh.soNgay === 1, ok.data);
    const ls = doc('SELECT * FROM menu_dieu_chinh WHERE campusId = ? AND date = ?', 'cs1', ngayBa);
    check('lịch sử: món trước, món sau, lý do, người sửa', ls.length === 1 && ls[0].lyDo === LY_DO && !!ls[0].nguoiSua
      && JSON.parse(ls[0].truoc).some(b => b.items.join(', ') === monCu) && JSON.parse(ls[0].sau).some(b => b.items.includes('Gà kho gừng')), ls);
    const tieuDe = 'Thực đơn thứ Ba 15/12 được điều chỉnh';
    const tin = tinTieuDe(tieuDe);
    check('tin điều chỉnh tới nhóm cơ sở 1', ['c1', 'c2', 'c4'].every(c => tin.map(x => x.audience).includes(c)), tin.map(x => x.audience));
    // Phiếu thử 02/12 mục 3 (Đ272): tin chỉ nêu MÓN ĐỔI — "Canh rau" giữ nguyên thì không nhắc.
    const monBiThay = monCu.split(', ').filter(x => x !== 'Canh rau').join(', ');
    check('…nội dung có bữa, chỉ món bị thay → món mới, và lý do', tin[0] && tin[0].body.includes(`Bữa trưa: ${monBiThay} → Gà kho gừng.`)
      && !tin[0].body.includes('Canh rau') && tin[0].body.includes(`Vì lý do: ${LY_DO}`), tin[0] && tin[0].body);
    const nha = await tinCua(ck.PH, tieuDe);
    // Phiếu thử 02/12 mục 2 (Đ272): bấm tin điều chỉnh mở đúng NGÀY điều chỉnh (trước: tuần B).
    check('…nhà hai con nhận một tin, bấm mở đúng ngày thứ Ba', nha.length === 1 && nha[0].lienKet === `#/menu/ngay/${ngayBa}`, nha);

    // Nhiều ngày một lượt → một tin liệt kê các ngày.
    const doi2 = JSON.parse(JSON.stringify(doi));
    doi2[2].meals.find(b => b.type === 'breakfast').items = ['Phở gà'];
    doi2[3].meals.find(b => b.type === 'breakfast').items = ['Cháo thịt'];
    const hai = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: doi2, lyDo: 'Đổi bữa sáng theo mùa' } });
    check('sửa hai ngày một lượt', hai.status === 200 && hai.data.daLuu === 2, hai.data);
    const t2 = tinTieuDe('Thực đơn thứ Tư 16/12, thứ Năm 17/12 được điều chỉnh');
    check('…một tin nêu cả hai ngày', t2.length >= 3 && t2[0].body.includes('Thứ Tư 16/12') && t2[0].body.includes('Phở gà')
      && t2[0].body.includes('Thứ Năm 17/12') && t2[0].body.includes('Cháo thịt'), t2[0]);

    // Một ngày, đường cũ.
    const motNgay = await req('PUT', `/api/menu/${congNgay(B, 4)}`, { cookie: ck.QT, body: { campusId: 'cs1', meals: bua('thứ Sáu mới') } });
    check('PUT một ngày thiếu lý do → 400', motNgay.status === 400 && /ghi lý do/.test(motNgay.data.error), motNgay.data);
    const motNgay2 = await req('PUT', `/api/menu/${congNgay(B, 4)}`, { cookie: ck.QT, body: { campusId: 'cs1', meals: bua('thứ Sáu mới'), lyDo: 'Bếp đổi lịch' } });
    check('…có lý do → lưu và ghi lịch sử', motNgay2.status === 200 && motNgay2.data.dieuChinh
      && doc('SELECT 1 FROM menu_dieu_chinh WHERE date = ?', congNgay(B, 4)).length === 1, motNgay2.data);

    // Bản dùng chung: cơ sở 3 ăn theo bản chung tuần B → sửa bản chung cũng cần lý do.
    const chung = await req('PUT', `/api/menu/${congNgay(B, 2)}`, { cookie: ck.QT, body: { meals: bua('chung sửa') } });
    check('sửa bản dùng chung của tuần đã công bố thiếu lý do → 400', chung.status === 400, chung.data);

    // Tuần chưa công bố: không cần lý do, không tin.
    const t = soTinThucDon();
    const c = await req('PUT', '/api/menu/tuan', { cookie: ck.QT, body: { campusId: 'cs1', ngay: caTuan(C, 'cs1 tuần C') } });
    check('tuần C chưa công bố: lưu im lặng', c.status === 200 && c.data.daLuu === 5 && !c.data.dieuChinh && soTinThucDon() === t, c.data);
    const hen = await req('POST', '/api/menu/cong-bo', { cookie: ck.QT, body: { campusId: 'cs1', tuan: C, congBo: { henLuc: '2026-12-21T15:00' } } });
    check('cơ sở 1 hẹn công bố tuần C lúc 15:00 thứ Hai 21/12', hen.status === 200 && hen.data.ngay === false, hen.data);
  }

  console.log('\n[5b] Nạp Excel cho tuần đã công bố cũng hỏi lý do');
  {
    const tai = await fetch(`${sv.BASE}/api/menu/mau-excel?tuan=${B}&campusId=cs1`, { headers: { Cookie: ck.QT } });
    check('tải được tệp mẫu tuần B', tai.ok);
    const buf = Buffer.from(await tai.arrayBuffer());
    const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
    const bang = xlsx.doc(buf);
    const trang = bang.find(b => b.hang.some(h => (h || []).some(o => String(o || '').startsWith('Bữa trưa'))));
    const hang = trang.hang.findIndex(h => String((h || [])[0] || '').startsWith('Bữa trưa'));
    trang.hang[hang][1] = 'Bún bò Excel';
    const tep = xlsx.ghi([{ ten: trang.ten, hang: trang.hang }]);
    const than = { campusId: 'cs1', tuan: B, tep: `data:application/octet-stream;base64,${tep.toString('base64')}` };
    const xem = await req('POST', '/api/menu/nap-excel', { cookie: ck.QT, body: than });
    check('xem trước báo cần lý do (thứ Hai đổi món)', xem.status === 200 && xem.data.canLyDo === true
      && xem.data.ngay.some(n => n.date === B && n.daCongBo && !n.khongDoi), xem.data);
    const thieu = await req('POST', '/api/menu/nap-excel', { cookie: ck.QT, body: { ...than, luu: true } });
    check('lưu thiếu lý do → 400', thieu.status === 400 && /ghi lý do/.test(thieu.data.error), thieu.data);
    const ok = await req('POST', '/api/menu/nap-excel', { cookie: ck.QT, body: { ...than, luu: true, lyDo: 'Bếp gửi bảng mới' } });
    check('có lý do → lưu, lịch sử, tin', ok.status === 200 && ok.data.dieuChinh && ok.data.dieuChinh.soNgay >= 1, ok.data);
    const tin = tinTieuDe('Thực đơn thứ Hai 14/12 được điều chỉnh');
    check('…tin có món mới và lý do', tin.length >= 1 && tin[0].body.includes('Bún bò Excel') && tin[0].body.includes('Vì lý do: Bếp gửi bảng mới'), tin[0]);
  }

  console.log('\n[5c] Dòng "Đã điều chỉnh" cho gia đình, cô; lịch sử cho văn phòng');
  {
    const ph = (await req('GET', '/api/menu', { cookie: ck.PH })).data;
    const dc = ph.dieuChinh && ph.dieuChinh[congNgay(B, 1)];
    check('gia đình: ngày thứ Ba có dòng điều chỉnh (bữa, cũ → mới, lý do)', dc && dc.lyDo === LY_DO
      && dc.tomTat.some(x => x.startsWith('Bữa trưa:') && x.includes('→ Gà kho gừng')), dc);
    check('gia đình không nhận lịch sử đầy đủ', ph.lichSuDieuChinh === undefined);
    const gv = (await req('GET', `/api/menu?week=1`, { cookie: ck.GV })).data;
    check('cô thấy dòng điều chỉnh như gia đình', gv.dieuChinh && gv.dieuChinh[congNgay(B, 1)] && gv.dieuChinh[congNgay(B, 1)].lyDo === LY_DO);
    const qt = (await req('GET', `/api/menu?tuan=${B}&campusId=cs1`, { cookie: ck.QT })).data;
    const ls = qt.lichSuDieuChinh || [];
    check('văn phòng: lịch sử điều chỉnh của tuần (ai, lúc nào, bữa, trước → sau, lý do)', ls.length >= 5
      && ls.every(x => x.nguoiSuaTen && x.luc && x.lyDo && Array.isArray(x.tomTat))
      && ls.some(x => x.date === congNgay(B, 1) && x.lyDo === LY_DO), ls);
  }

  // =========================================================================
  // Thứ Hai tuần C — tuần C của cơ sở 1 đang hẹn 15:00, chưa công bố. Tắt đồng hồ
  // định giờ của máy chủ để tự gọi việc hẹn giờ đúng lúc (không đua với nhịp mỗi phút).
  ck = await dungLuc('2026-12-21T09:00', { HEN_GIO_PHUT: '0' });
  console.log('\n[2c] Tuần chưa công bố: không lộ món cho gia đình');
  {
    const r = (await req('GET', '/api/menu', { cookie: ck.PH })).data;
    check('gia đình nhận tuần C, chưa công bố, không món', r.from === C && r.chuaCongBo === true && r.menus.length === 0, r);
    check('…không lộ tệp, không có món "Hôm nay"', r.tep.length === 0 && r.homNay === null, r);
    const gv = (await req('GET', '/api/menu', { cookie: ck.GV })).data;
    check('cô vẫn thấy món tuần C', gv.from === C && gv.menus.length === 5);
    const chep = await req('POST', '/api/menu/copy-week', { cookie: ck.QL2, body: { week: 0 } });
    check('chép tuần vào tuần C chưa công bố của cơ sở 2: chép được 5 ngày, không tin nào',
      chep.status === 200 && chep.data.daChep === 5, chep.data);

    // Tệp của tuần chưa công bố: gia đình không tải được.
    const PDF = `data:application/pdf;base64,${Buffer.from('%PDF-1.4\nthuc don\n%%EOF\n').toString('base64')}`;
    const tepC = await req('POST', '/api/menu/tep', { cookie: ck.QT, body: { campusId: 'cs1', tuNgay: C, ten: 'Tuần C.pdf', dataUrl: PDF } });
    const tepB = await req('POST', '/api/menu/tep', { cookie: ck.QT, body: { campusId: 'cs1', tuNgay: B, ten: 'Tuần B.pdf', dataUrl: PDF } });
    globalThis.idTepC = ((tepC.data && tepC.data.tep) || []).find(t => t.tenGoc === 'Tuần C.pdf')?.id;
    const idB = ((tepB.data && tepB.data.tep) || []).find(t => t.tenGoc === 'Tuần B.pdf')?.id;
    const tai = async (ckie, id) => (await fetch(`${sv.BASE}/api/menu/tep/${encodeURIComponent(id)}`, { headers: { Cookie: ckie } })).status;
    check('tệp của tuần C (chưa công bố): gia đình KHÔNG tải được', !!globalThis.idTepC && await tai(ck.PH, globalThis.idTepC) === 403);
    check('…cô vẫn tải được', await tai(ck.GV, globalThis.idTepC) === 200);
    check('tệp của tuần B (đã công bố): gia đình tải được', !!idB && await tai(ck.PH, idB) === 200);

    // Tuần ĐANG CHẠY chưa công bố mà đã có món (cơ sở 2 vừa chép): việc hẹn giờ công bố bù.
    const truocBu = tinTieuDe('Thực đơn tuần từ 21/12 đã có').length;
    const bu = goiMau('congBoTheoLich', { homNay: '2026-12-21', gio: '09:05' });
    check('tuần đang chạy chưa công bố mà có món: công bố bù cơ sở 2; cơ sở 1 đang hẹn 15:00 thì chờ',
      bu.some(x => x.campusId === 'cs2' && x.cach === 'tu-dong-bu') && !bu.some(x => x.campusId === 'cs1') && !congBo('cs1', C).congBoLuc, bu);
    check('…một tin cho nhóm cơ sở 2', tinTieuDe('Thực đơn tuần từ 21/12 đã có').map(x => x.audience).join() === 'c3' && truocBu === 0,
      tinTieuDe('Thực đơn tuần từ 21/12 đã có'));
    check('…chạy lại: không công bố, không gửi thêm', goiMau('congBoTheoLich', { homNay: '2026-12-21', gio: '09:06' }).length === 0
      && tinTieuDe('Thực đơn tuần từ 21/12 đã có').length === 1);
    const cb = await req('POST', '/api/menu/cong-bo', { cookie: ck.QT, body: { campusId: 'cs1', tuan: C, congBo: { henLuc: '2026-12-01T08:00' } } });
    check('hẹn giờ đã qua = công bố ngay', cb.status === 200 && cb.data.ngay === true && cb.data.congBo.daCongBo, cb.data);
    const r2 = (await req('GET', '/api/menu', { cookie: ck.PH })).data;
    check('…gia đình thấy món ngay', r2.chuaCongBo === false && r2.menus.length === 5, r2.menus.length);
    check('…và tải được tệp tuần C', (await fetch(`${sv.BASE}/api/menu/tep/${encodeURIComponent(globalThis.idTepC)}`, { headers: { Cookie: ck.PH } })).status === 200);
  }
} finally {
  if (sv) await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
