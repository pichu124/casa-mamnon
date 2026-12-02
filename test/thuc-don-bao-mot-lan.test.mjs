// Bài canh THỰC ĐƠN TUẦN CHỈ BÁO GIA ĐÌNH MỘT LẦN (Đ260l, việc thêm).
//
// Chạy bằng:  node test/thuc-don-bao-mot-lan.test.mjs
//
// Hai đường báo "Thực đơn tuần từ dd/mm đã có" cho cùng một tuần:
//   • văn phòng "công bố ngay" (PUT /api/menu/tuan với `congBo`, POST
//     /api/menu/cong-bo — Đ268, thay nút "Lưu và gửi" của Đ264c) — báo ngay;
//   • việc hẹn giờ tự công bố lúc 17:30 thứ Sáu (lib/thuc-don-mau.js
//     `congBoTheoLich`, Đ268 — thay việc báo lúc 8 giờ sáng thứ Sáu).
// Văn phòng công bố tuần sau từ thứ Ba, thứ Sáu đồng hồ báo thêm lần nữa: hai
// tiếng chuông cho một tin. Chống lặp theo tiêu đề chỉ bắt được trong cùng một
// ngày. Dấu chung của hai đường là `menu_cong_bo(campusId, thuHai)`.
//
// Chạy trên ĐỒNG HỒ THỬ (thứ Tư 09/12/2026): giờ tự công bố phụ thuộc thứ trong tuần.
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lech = (s) => (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7;
const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const GIO_THU = '2026-12-09T10:00';   // thứ Tư
process.env.CASA_GIO_THU = GIO_THU;   // dữ liệu mẫu và việc hẹn giờ gọi thẳng cũng theo đồng hồ này
const T2 = congNgay(GIO_THU.slice(0, 10), -lech(GIO_THU.slice(0, 10)));
const tuan = (k) => congNgay(T2, 7 * k);
const thuSauCua = (k) => congNgay(tuan(k), 4);
const bua = (mon) => [{ type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [mon] }];

const DIR = thuMucTam('thuc-don-bao-mot-lan');
sinhDuLieu(DIR);
const mkQT = taoQuanTri(DIR, 'Ban Giám Hiệu', 'tdb_qt');
const chay = (ma, ...thamSo) => execFileSync(process.execPath, ['-e', ma, ...thamSo],
  { cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: DIR, HEN_GIO_PHUT: '0' } });

// Mỗi cơ sở một thực đơn mẫu, lịch phủ tuần +1 → +4: tuần nào cũng "lấy từ mẫu".
chay(`
  const mau = require('./lib/thuc-don-mau');
  const ngay = Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), [{ type: 'lunch', label: 'Bữa trưa', time: '11:20', items: ['Mẫu ' + i] }]]));
  for (const cs of ['cs1', 'cs2']) {
    const m = mau.themMau(cs, { ngay }).mau;
    const kq = mau.themLich(cs, { tuNgay: process.argv[1], denNgay: process.argv[2], thuTu: [m.id] });
    if (!kq.lich) throw new Error(JSON.stringify(kq));
  }
`, tuan(1), thuSauCua(4));

const CSDL = path.join(DIR, 'school.db');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };
const ghi = (sql, ...p) => { const c = new Database(CSDL); try { return c.prepare(sql).run(...p); } finally { c.close(); } };
// Đã công bố VÀ đã báo gia đình (Đ268).
const daDanhDau = (cs, thuHai) => doc('SELECT 1 FROM menu_cong_bo WHERE campusId = ? AND thuHai = ? AND congBoLuc IS NOT NULL AND baoLuc IS NOT NULL', cs, thuHai).length === 1;
const daCongBo = (cs, thuHai) => doc('SELECT 1 FROM menu_cong_bo WHERE campusId = ? AND thuHai = ? AND congBoLuc IS NOT NULL', cs, thuHai).length === 1;
const soTin = (thuHai, nhom) => doc('SELECT COUNT(*) AS n FROM notifications WHERE title = ? AND audience = ?',
  `Thực đơn tuần từ ${ddmm(thuHai)} đã có`, nhom)[0].n;
// Lùi tin vừa gửi về ba hôm trước, như văn phòng lưu từ thứ Ba: chống lặp theo
// tiêu đề trong ngày không còn che giùm nữa, chỉ còn dấu `menu_cong_bo`.
const lui = (tieuDe) => ghi('UPDATE notifications SET createdAt = ? WHERE title = ?',
  new Date(Date.now() - 3 * 86400000).toISOString(), tieuDe);

// Một lượt việc hẹn giờ công bố lúc 17:31 của `homNay`; trả các cơ sở vừa công bố / gửi bù.
function baoTuanSau(homNay) {
  const ra = chay(`
    const kq = require('./lib/thuc-don-mau').congBoTheoLich({ homNay: process.argv[1], gio: '17:31' }).map(x => x.campusId);
    setTimeout(() => { require('fs').writeSync(1, '@@' + JSON.stringify(kq)); process.exit(0); }, 300);
  `, homNay);
  return JSON.parse(ra.split('@@').pop());
}

const { BASE } = await dungMayChu({ port: Number(process.env.TEST_PORT || 5204), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(BASE);
const login = taoLogin(req);

try {
  const d0 = await login('tdb_qt', mkQT);
  await req('POST', '/api/auth/set-new-password', { cookie: d0.cookie, body: { newPassword: 'quantri2026' } });
  const QT = (await login('tdb_qt', 'quantri2026')).cookie;

  // =========================================================================
  // Đ268 (chủ dự án đổi 02/12): báo ngay là "Lưu và công bố ngay" (`congBo`).
  // Mục này canh cùng lời hứa "đã báo lúc lưu thì thứ Sáu không báo lại".
  console.log('\n[1] "Lưu và công bố ngay" của cơ sở 1 cho tuần sau → thứ Sáu không báo lại cơ sở 1');
  {
    const r = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: [{ date: tuan(1), meals: bua('Cơm gà') }], congBo: { ngay: true } } });
    check('đối chứng — lưu được', r.status === 200 && r.data.daLuu === 1, r.data);
    check('đối chứng — gia đình cơ sở 1 được báo ngay', soTin(tuan(1), 'c1') === 1, soTin(tuan(1), 'c1'));
    check('ghi dấu "đã công bố, đã báo" cho (cơ sở 1, tuần sau)', daDanhDau('cs1', tuan(1)));
    check('…không ghi dấu cho cơ sở 2', !daCongBo('cs2', tuan(1)));
    lui(`Thực đơn tuần từ ${ddmm(tuan(1))} đã có`);
    const kq = baoTuanSau(thuSauCua(0));
    check('thứ Sáu: KHÔNG báo lại cơ sở 1', !kq.includes('cs1'), kq);
    check('thứ Sáu: vẫn báo cơ sở 2 (chưa ai báo tuần đó)', kq.includes('cs2'), kq);
    check('gia đình cơ sở 1 chỉ có MỘT tin cho tuần đó', soTin(tuan(1), 'c1') === 1, soTin(tuan(1), 'c1'));
    check('gia đình cơ sở 2 có đúng một tin', soTin(tuan(1), 'c3') === 1, soTin(tuan(1), 'c3'));
  }

  // =========================================================================
  // Đ261e (R1-B8, chủ dự án duyệt): tuần còn xa (≥ 2 tuần) KHÔNG báo ngay lúc
  // lưu — gia đình chưa mở được tuần ấy — mà để việc báo thứ Sáu lo. Hai mục
  // dưới trước đây canh "lưu là ghi dấu, thứ Sáu không báo lại"; nay canh
  // cùng lời hứa "đúng một lần" theo đường mới: lưu không báo, không ghi dấu;
  // thứ Sáu báo một lần rồi ghi dấu.
  console.log('\n[2] Nạp tệp Excel cho cơ sở 1 tuần +2 → không báo ngay, thứ Sáu báo đúng một lần');
  {
    const thang = tuan(2).slice(0, 7);
    const r0 = await fetch(`${BASE}/api/menu/mau-excel?thang=${thang}&campusId=cs1`, { headers: { Cookie: QT } });
    const bang = xlsx.doc(Buffer.from(await r0.arrayBuffer()));
    const hang = bang.find(b => b.ten === 'Thực đơn').hang;
    const dong = hang.find(h => h[0] === `${tuan(2).slice(8, 10)}/${tuan(2).slice(5, 7)}/${tuan(2).slice(0, 4)}`);
    check('đối chứng — tệp mẫu có hàng của Thứ Hai tuần +2', !!dong);
    dong[4] = 'Bún cá; Rau cải';
    const tep = `data:x;base64,${xlsx.ghi([{ ten: 'Thực đơn', dongTieuDe: true, hang }]).toString('base64')}`;
    const r = await req('POST', '/api/menu/nap-excel', { cookie: QT, body: { campusId: 'cs1', tep, luu: true } });
    check('đối chứng — nạp được, ghi đúng một ngày', r.status === 200 && r.data.daGhi === 1, r.data);
    check('tuần còn xa: KHÔNG báo ngay, chưa công bố (cơ sở 1, tuần +2)',
      !daCongBo('cs1', tuan(2)) && soTin(tuan(2), 'c1') === 0);
    const kq = baoTuanSau(thuSauCua(1));
    check('thứ Sáu: báo cơ sở 1 và cơ sở 2 cho tuần +2', kq.includes('cs1') && kq.includes('cs2'), kq);
    check('…gia đình cơ sở 1 có đúng một tin, có dấu đã báo', soTin(tuan(2), 'c1') === 1 && daDanhDau('cs1', tuan(2)), soTin(tuan(2), 'c1'));
    check('gọi lại: KHÔNG báo lần hai', baoTuanSau(thuSauCua(1)).length === 0 && soTin(tuan(2), 'c1') === 1);
  }

  // =========================================================================
  console.log('\n[3] Lưu thực đơn DÙNG CHUNG tuần +3 → không báo ngay, thứ Sáu báo mỗi cơ sở một lần');
  {
    const r = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: [{ date: tuan(3), meals: bua('Phở bò') }] } });
    check('đối chứng — lưu được', r.status === 200 && r.data.daLuu === 1, r.data);
    check('tuần còn xa: chưa công bố phạm vi nào, chưa có tin', ['', 'cs1', 'cs2'].every(cs => !daCongBo(cs, tuan(3)))
      && soTin(tuan(3), 'c1') === 0);
    const kq = baoTuanSau(thuSauCua(2));
    check('thứ Sáu: báo cả hai cơ sở', kq.includes('cs1') && kq.includes('cs2'), kq);
    check('…mỗi nhóm đúng một tin, gọi lại không báo thêm',
      soTin(tuan(3), 'c1') === 1 && soTin(tuan(3), 'c3') === 1 && baoTuanSau(thuSauCua(2)).length === 0);
  }

  // =========================================================================
  // Đ268: gửi tin hỏng thì VẪN công bố (gia đình mở app vẫn thấy thực đơn),
  // chỉ chưa ghi dấu "đã báo" — lượt sau gửi bù đúng một lần.
  console.log('\n[4] Thứ Sáu gửi hỏng → vẫn công bố, chưa ghi dấu "đã báo", lượt sau gửi bù');
  {
    // Chặn mọi tin mới ở tầng dữ liệu: guiChoNhom nuốt lỗi và trả danh sách rỗng.
    ghi("CREATE TRIGGER chan_tin_thu BEFORE INSERT ON notifications BEGIN SELECT RAISE(ABORT, 'thử gửi hỏng'); END");
    baoTuanSau(thuSauCua(3));
    check('gửi hỏng: tuần +4 vẫn công bố cho cả hai cơ sở', daCongBo('cs1', tuan(4)) && daCongBo('cs2', tuan(4)));
    check('gửi hỏng: KHÔNG ghi dấu "đã báo" cho tuần +4', !daDanhDau('cs1', tuan(4)) && !daDanhDau('cs2', tuan(4)));
    ghi('DROP TRIGGER chan_tin_thu');
    const lai = baoTuanSau(thuSauCua(3));
    check('lượt sau (gửi được): gửi bù cả hai cơ sở', lai.includes('cs1') && lai.includes('cs2'), lai);
    check('…lượt sau nữa không gửi thêm', baoTuanSau(congNgay(thuSauCua(3), 1)).length === 0);
    check('…gia đình nhận đúng một tin, có dấu đã báo',
      soTin(tuan(4), 'c1') === 1 && soTin(tuan(4), 'c3') === 1 && daDanhDau('cs1', tuan(4)), [soTin(tuan(4), 'c1'), soTin(tuan(4), 'c3')]);
  }
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  donThuMucTam(DIR);
}
tongKet();
