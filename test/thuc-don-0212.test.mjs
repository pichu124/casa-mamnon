// Bài máy chủ cho PHIẾU THỬ THỰC ĐƠN 02/12 (Đ272).
//
// Chạy bằng:  node test/thuc-don-0212.test.mjs
//
//   [1] Lưu lưới tuần khi chỉ sửa MỘT ngày: chỉ ghi đúng ngày ấy; bốn ngày kia
//       vẫn theo mẫu, sửa mẫu về sau vẫn tới (mục 1, kịch bản e).
//   [2] "Lấy lại theo mẫu" ở tuần CHƯA công bố: im lặng, không xoá dòng nào,
//       ngày ấy đi theo mẫu tiếp (sửa mẫu sau đó vẫn tới) — mục 1, việc 3.
//   [3] "Lấy lại theo mẫu" ở tuần ĐÃ công bố: bắt buộc lý do, lịch sử điều
//       chỉnh, một tin cho mỗi nhà.
//   [4] Tin điều chỉnh chỉ nêu MÓN ĐỔI (mục 3) và mở đúng NGÀY điều chỉnh
//       (mục 2); lịch sử của văn phòng vẫn đủ cả bữa.
//   [5] Tệp Excel thực đơn có ô "Bữa sữa chiều" GỘP NGANG qua các cột ngày: mọi
//       ngày của vùng gộp đều có sữa (mục 1, kịch bản f) — kho mẫu và tuần.
//   [6] Bản dùng chung chưa công bố mà một cơ sở đã công bố đang ăn theo nó:
//       GET báo `canLyDo` để màn soạn hiện ô lý do (máy chủ bắt lý do ngày ấy).
//   [7] Cơ sở đã công bố đang giữ món chốt từ mẫu dùng chung: văn phòng CỐ Ý
//       sửa bản chung (lưới tuần, nạp Excel, lấy lại theo mẫu) thì tới cơ sở ấy,
//       có lý do và tin báo; sửa MẪU thì không (C6).
//
// Đồng hồ thử: thứ Tư 09/12/2026 10:00. Việc hẹn giờ tắt (HEN_GIO_PHUT=0), và
// đã chuyển đổi công bố từ tuần 30/11 — tuần đang chạy CHƯA công bố cho tới khi
// bài tự công bố.
import path from 'node:path';
import { createRequire } from 'node:module';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

const GIO_THU = '2026-12-09T10:00';
const W = '2026-12-07';
const W1 = '2026-12-14';
const W2 = '2026-12-21';
const bua5 = (nhan, i) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${nhan} T${i + 2}`] },
  { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30', items: [`Phụ sáng ${nhan} T${i + 2}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${nhan} T${i + 2}`, 'Canh rau'] },
  { type: 'snack', label: 'Bữa phụ chiều', time: '14:00', items: [`Phụ chiều ${nhan} T${i + 2}`] },
  { type: 'milk', label: 'Bữa sữa chiều', time: '15:30', items: ['Sữa tươi'] },
];
const ngayMau = (nhan) => Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), bua5(nhan, i)]));
const cacNgay = (t2) => [0, 1, 2, 3, 4].map(i => congNgay(t2, i));
const trua = (meals) => (((meals || []).find(b => b.type === 'lunch') || {}).items || []).join(', ');
const J = (x) => JSON.stringify(x);

process.env.CASA_GIO_THU = GIO_THU;
const DIR = thuMucTam('thuc-don-0212');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  c.prepare("DELETE FROM menus WHERE date >= '2026-11-30'").run();
  c.prepare("DELETE FROM menu_campus WHERE date >= '2026-11-30'").run();
  c.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
    .run('thucdon_cong_bo_chuyen_doi', JSON.stringify({ luc: '2026-11-30T01:00:00.000Z', thuHai: '2026-11-30' }));
  c.close();
}
const mkQT = taoQuanTri(DIR, 'Ban Giám Hiệu', 'td0212_qt');
daDoiMatKhau(DIR, 'td0212_qt');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };
const dataUrl = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9730), dir: DIR, env: { CASA_GIO_THU: GIO_THU, HEN_GIO_PHUT: '0' } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

try {
  const QT = (await login('td0212_qt', mkQT)).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;   // hai bé ở cơ sở 1
  const GV = (await login('giaovien', '123456')).cookie;
  check('app vẫn đăng nhập được: văn phòng, gia đình, cô', !!(QT && PH && GV));
  const xem = async (q, cookie = QT) => (await req('GET', `/api/menu?${q}`, { cookie })).data;
  const theoNgay = (data) => new Map((data.menus || []).map(m => [m.date, m]));
  const tinThucDon = async (cookie) => {
    const d = (await req('GET', '/api/notifications', { cookie })).data;
    return (Array.isArray(d) ? d : (d.list || d.thongBao || [])).filter(n => /^Thực đơn/.test(n.title || ''));
  };

  // =========================================================================
  console.log('\n[1] Lưu lưới tuần khi chỉ sửa MỘT ngày (bản dùng chung, tuần sau chưa công bố)');
  const taoM = await req('POST', '/api/menu/mau', { cookie: QT, body: { ten: 'Mẫu tuần 1', ngay: ngayMau('M') } });
  const M = taoM.data.mau;
  const lich = await req('POST', '/api/menu/lich-xoay', { cookie: QT, body: { tuNgay: W, denNgay: '2027-01-29', thuTu: [M.id] } });
  check('tạo mẫu và đặt lịch dùng chung', taoM.status === 201 && lich.status === 201, [taoM.data, lich.data]);
  const T5 = congNgay(W1, 3);
  {
    const d = await xem(`tuan=${W1}`);
    check('tuần sau: năm ngày theo "Mẫu tuần 1", đủ năm bữa có sữa chiều',
      (d.menus || []).length === 5 && d.menus.every(m => m.tuMau && m.meals.some(b => b.type === 'milk')), (d.menus || []).map(m => m.date));
    const luoi = d.menus.map(m => ({ date: m.date, meals: m.date === T5 ? bua5('văn phòng sửa', 3) : m.meals }));
    const luu = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: luoi } });
    check('lưu cả lưới: chỉ ghi đúng thứ Năm, bốn ngày kia "giống bản đang có"',
      luu.status === 200 && luu.data.daLuu === 1 && luu.data.khongDoi === 4 && J(luu.data.ngay) === J([T5]), luu.data);
    check('…bảng `menus` chỉ có đúng một dòng của tuần sau',
      J(doc('SELECT date FROM menus WHERE date BETWEEN ? AND ?', W1, congNgay(W1, 6)).map(r => r.date)) === J([T5]));
    const sua = await req('PUT', `/api/menu/mau/${M.id}`, { cookie: QT, body: { ngay: ngayMau('M2') } });
    const sau = theoNgay(await xem(`tuan=${W1}`));
    check('sửa mẫu sau đó: bốn ngày không sửa đi theo bản mới', sua.status === 200
      && cacNgay(W1).filter(x => x !== T5).every(x => trua(sau.get(x).meals).startsWith('Trưa M2')), cacNgay(W1).map(x => trua((sau.get(x) || {}).meals)));
    check('…thứ Năm giữ món văn phòng đã chủ ý sửa', trua(sau.get(T5).meals).startsWith('Trưa văn phòng sửa'));
    const k = (await xem(`tuan=${W1}`)).khacMau || {};
    check('màn tuần: thứ Năm ghi "Khác thực đơn mẫu" (kèm tên mẫu), bốn ngày kia không',
      J(Object.keys(k)) === J([T5]) && k[T5].mau && k[T5].mau.ten === 'Mẫu tuần 1', k);
    check('…chỉ gửi tên mẫu, không gửi món', !('meals' in (k[T5] || {})), k[T5]);
  }

  // =========================================================================
  console.log('\n[2] "Lấy lại theo mẫu" ở tuần chưa công bố — im lặng, không xoá dòng');
  {
    const soTin = doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;
    for (const [ai, ck] of [['gia đình', PH], ['cô', GV]]) {
      const r = await req('POST', '/api/menu/lay-lai-mau', { cookie: ck, body: { ngay: [T5] } });
      check(`${ai} không gọi được "Lấy lại theo mẫu" (403)`, r.status === 403, r.status);
    }
    const qua = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { ngay: [congNgay(W, 1)] } });
    check('ngày đã qua → 400, câu tiếng Việt', qua.status === 400 && /không cần lấy lại/.test(qua.data.error), qua.data);
    const sai = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { ngay: ['abc'] } });
    check('ngày sai dạng → 400', sai.status === 400, sai.data);
    const ok = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { ngay: [T5] } });
    check('văn phòng lấy lại thứ Năm theo mẫu: 200, một ngày, không có điều chỉnh',
      ok.status === 200 && ok.data.daLay === 1 && !ok.data.dieuChinh, ok.data);
    const sau = theoNgay(await xem(`tuan=${W1}`));
    check('…thứ Năm về lại đúng món mẫu, ghi "Theo Mẫu tuần 1"',
      J(sau.get(T5).meals) === J(bua5('M2', 3)) && sau.get(T5).tuMau && sau.get(T5).tuMau.ten === 'Mẫu tuần 1', sau.get(T5));
    check('…không còn ngày nào "Khác thực đơn mẫu"', !Object.keys((await xem(`tuan=${W1}`)).khacMau || {}).length);
    check('…dòng của thứ Năm vẫn còn trong bảng (không xoá dữ liệu)',
      doc('SELECT COUNT(*) AS n FROM menus WHERE date = ?', T5)[0].n === 1);
    const nk = doc("SELECT detail FROM audit_log WHERE action = 'menu-lay-lai-mau' ORDER BY rowid DESC LIMIT 1")[0];
    check('…món cũ (bản văn phòng sửa) ghi trong nhật ký quản trị', nk && /văn phòng sửa/.test(nk.detail), nk);
    check('…không báo ai', doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n === soTin);

    await req('PUT', `/api/menu/mau/${M.id}`, { cookie: QT, body: { ngay: ngayMau('M3') } });
    const sau3 = theoNgay(await xem(`tuan=${W1}`));
    check('sửa mẫu tiếp: thứ Năm (đã lấy lại) đi theo bản mới như bốn ngày kia',
      cacNgay(W1).every(x => J(sau3.get(x).meals) === J(bua5('M3', cacNgay(W1).indexOf(x)))), cacNgay(W1).map(x => trua((sau3.get(x) || {}).meals)));
    const luu = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: [...sau3.values()].map(m => ({ date: m.date, meals: m.meals })) } });
    check('bấm "Lưu" cả lưới không sửa gì: không ghi ngày nào (ngày đã lấy lại không bị khoá lại)',
      luu.status === 200 && luu.data.daLuu === 0 && luu.data.khongDoi === 5, luu.data);
    const sua = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: [{ date: T5, meals: bua5('M2', 3) }] } });
    const sauSua = theoNgay(await xem(`tuan=${W1}`));
    check('văn phòng sửa lại thứ Năm — kể cả đúng y bản mẫu cũ — thì món ấy được giữ (dấu "theo mẫu" hết hiệu lực)',
      sua.status === 200 && sua.data.daLuu === 1 && J(sauSua.get(T5).meals) === J(bua5('M2', 3)) && !sauSua.get(T5).tuMau, [sua.data, sauSua.get(T5)]);
  }

  // =========================================================================
  console.log('\n[3] "Lấy lại theo mẫu" ở tuần ĐÃ công bố (cơ sở 1, tuần đang chạy)');
  const T6 = congNgay(W, 4);
  const T5W = congNgay(W, 3);
  let mauC;
  {
    mauC = (await req('POST', '/api/menu/mau', { cookie: QT, body: { campusId: 'cs1', ten: 'Mẫu cơ sở 1', ngay: ngayMau('C') } })).data.mau;
    const l = await req('POST', '/api/menu/lich-xoay', { cookie: QT, body: { campusId: 'cs1', tuNgay: W, denNgay: '2027-01-29', thuTu: [mauC.id] } });
    check('cơ sở 1 đặt lịch từ tuần này', l.status === 201, l.data);
    const nay = theoNgay(await xem(`week=0&campusId=cs1`));
    check('đặt lịch thứ Tư: HÔM NAY (thứ Tư) đã theo mẫu, có sữa chiều',
      nay.get(congNgay(W, 2)).tuMau && nay.get(congNgay(W, 2)).meals.some(b => b.type === 'milk'), nay.get(congNgay(W, 2)));
    const s6 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: [{ date: T6, meals: bua5('sửa trước công bố', 4) }] } });
    const cb = await req('POST', '/api/menu/cong-bo', { cookie: QT, body: { campusId: 'cs1', tuan: W } });
    check('văn phòng sửa thứ Sáu rồi công bố tuần này cho cơ sở 1', s6.status === 200 && cb.status === 200 && cb.data.ngay === true, [s6.data, cb.data]);
    const k = (await xem(`week=0&campusId=cs1`)).khacMau || {};
    check('màn tuần (đã công bố): thứ Sáu "Khác thực đơn mẫu"; ngày đã qua không bao giờ có',
      J(Object.keys(k)) === J([T6]), k);
    const soTinTruoc = (await tinThucDon(PH)).length;
    const thieu = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { campusId: 'cs1', ngay: [T6] } });
    check('thiếu lý do → 400 đúng câu tiếng Việt', thieu.status === 400 && /ghi lý do điều chỉnh/.test(thieu.data.error), thieu.data);
    const ok = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { campusId: 'cs1', ngay: [T6], lyDo: 'Về lại thực đơn mẫu' } });
    check('có lý do → 200, một ngày điều chỉnh, có gửi tin', ok.status === 200 && ok.data.daLay === 1
      && ok.data.dieuChinh && ok.data.dieuChinh.soNgay === 1 && ok.data.dieuChinh.daGui >= 1, ok.data);
    const sau = theoNgay(await xem(`week=0&campusId=cs1`));
    check('…thứ Sáu đúng món mẫu', J(sau.get(T6).meals) === J(bua5('C', 4)), sau.get(T6));
    check('…lịch sử điều chỉnh có ngày thứ Sáu kèm lý do',
      doc('SELECT lyDo FROM menu_dieu_chinh WHERE campusId = ? AND date = ?', 'cs1', T6).some(r => r.lyDo === 'Về lại thực đơn mẫu'));
    const tin = (await tinThucDon(PH)).filter(n => /được điều chỉnh/.test(n.title));
    check('…nhà hai con nhận đúng MỘT tin mới', tin.length === 1 && (await tinThucDon(PH)).length === soTinTruoc + 1, tin.map(n => n.title));
    check('…bấm vào tin mở đúng NGÀY thứ Sáu (mục 2)', tin[0] && tin[0].lienKet === `#/menu/ngay/${T6}`, tin[0] && tin[0].lienKet);
    check('…tin chỉ nêu món đổi: "Bữa trưa: Trưa sửa trước công bố T6 → Trưa C T6", không nhắc món giữ nguyên',
      tin[0] && tin[0].body.includes('Bữa trưa: Trưa sửa trước công bố T6 → Trưa C T6') && !tin[0].body.includes('Canh rau')
      && !tin[0].body.includes('Sữa tươi'), tin[0] && tin[0].body);
  }

  // =========================================================================
  console.log('\n[4] Tin điều chỉnh chỉ nêu món đổi; dòng "Đã điều chỉnh"; lịch sử văn phòng đủ cả bữa');
  {
    const meals = bua5('C', 3).map(b => {
      if (b.type === 'lunch') return { ...b, items: ['Gà kho', 'Canh rau'] };
      if (b.type === 'milk') return { ...b, items: ['Sữa tươi', 'Sữa chua'] };
      if (b.type === 'snack') return { ...b, items: [] };
      return b;
    });
    const ok = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: [{ date: T5W, meals }], lyDo: 'Nhà cung cấp hết cá' } });
    check('sửa thứ Năm sau công bố, có lý do', ok.status === 200 && ok.data.dieuChinh && ok.data.dieuChinh.soNgay === 1, ok.data);
    const tin = (await tinThucDon(PH)).find(n => n.title.includes(`thứ Năm ${T5W.slice(8, 10)}/12`));
    // phiếu thử 02/12 mục 3: "món nào đổi thì chỉ hiện với phụ huynh món đó".
    const than = (tin && tin.body) || '';
    check('tin: món bị thay → món mới ("Bữa trưa: Trưa C T5 → Gà kho")', than.includes('Bữa trưa: Trưa C T5 → Gà kho'), than);
    check('tin: chỉ thêm → "Bữa sữa chiều: thêm Sữa chua"', than.includes('Bữa sữa chiều: thêm Sữa chua'), than);
    check('tin: chỉ bỏ → "Bữa phụ chiều: bỏ Phụ chiều C T5"', than.includes('Bữa phụ chiều: bỏ Phụ chiều C T5'), than);
    check('tin: món giữ nguyên không nhắc (Canh rau, Sữa tươi, bữa sáng)',
      !than.includes('Canh rau') && !than.includes('Sữa tươi') && !than.includes('Bữa sáng'), than);
    check('tin: kèm lý do', than.includes('Vì lý do: Nhà cung cấp hết cá'), than);
    check('tin: mở đúng ngày thứ Năm', tin && tin.lienKet === `#/menu/ngay/${T5W}`, tin && tin.lienKet);
    const ph = await xem('week=0', PH);
    const dc = (ph.dieuChinh || {})[T5W];
    check('gia đình: dòng "Đã điều chỉnh" dưới thứ Năm cũng chỉ nêu món đổi',
      dc && J(dc.tomTat) === J(['Bữa trưa: Trưa C T5 → Gà kho', 'Bữa phụ chiều: bỏ Phụ chiều C T5', 'Bữa sữa chiều: thêm Sữa chua']), dc);
    const ls = ((await xem('week=0&campusId=cs1')).lichSuDieuChinh || []).find(x => x.date === T5W);
    check('văn phòng: lịch sử điều chỉnh vẫn ghi đủ cả bữa trước → sau',
      ls && ls.tomTat.includes('Bữa trưa: Trưa C T5, Canh rau → Gà kho, Canh rau'), ls);

    // Món ghi trùng hai lần rồi bỏ một lần: là "bỏ", không phải "đổi thứ tự món".
    const voiSua = (items) => meals.map(b => (b.type === 'milk' ? { ...b, items } : b));
    const s1 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: [{ date: T5W, meals: voiSua(['Sữa chua', 'Sữa chua']) }], lyDo: 'Ghi nhầm' } });
    const s2 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: [{ date: T5W, meals: voiSua(['Sữa chua']) }], lyDo: 'Bỏ dòng trùng' } });
    check('sửa món trùng hai lượt, có lý do', s1.status === 200 && s2.status === 200, [s1.data, s2.data]);
    const cacTin = (await tinThucDon(PH)).filter(n => n.title.includes(`thứ Năm ${T5W.slice(8, 10)}/12`)).map(n => n.body);
    check('tin: ["Sữa chua", "Sữa chua"] → ["Sữa chua"] nói "bỏ Sữa chua"',
      cacTin.some(b => b.includes('Bữa sữa chiều: bỏ Sữa chua')) && !cacTin.some(b => b.includes('đổi thứ tự món')), cacTin);
  }

  // =========================================================================
  console.log('\n[5] Excel: ô "Bữa sữa chiều" gộp ngang qua năm cột ngày');
  {
    const hang = [
      ['THỰC ĐƠN TUẦN'],
      ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu'],
      ['Bữa sáng', 'Phở', 'Cháo', 'Xôi', 'Bún', 'Mì'],
      ['Bữa trưa', 'Cơm cá', 'Cơm gà', 'Cơm bò', 'Cơm tôm', 'Cơm thịt'],
      ['Bữa sữa chiều', 'Sữa tươi Vinamilk', '', '', '', ''],
      ['Bữa phụ chiều', 'Chè đậu', 'Bánh flan', '', 'Sữa chua', 'Chuối'],
    ];
    const tep = xlsx.ghi([{ ten: 'Thực đơn', hang, gop: ['B5:F5', 'C6:D6'] }]);
    const m = (await req('POST', '/api/menu/mau', { cookie: QT, body: { ten: 'Mẫu từ Excel' } })).data.mau;
    const nap = await req('POST', `/api/menu/mau/${m.id}/nap-excel`, { cookie: QT, body: { tep: dataUrl(tep), luu: true } });
    const kho = ((await req('GET', '/api/menu/mau', { cookie: QT })).data.mau || []).find(x => x.id === m.id) || { ngay: {} };
    const sua = [0, 1, 2, 3, 4].map(i => ((kho.ngay[String(i)] || []).find(b => b.type === 'milk') || {}).items || []);
    check('kho mẫu: cả năm ngày có "Sữa tươi Vinamilk"', nap.status === 200 && sua.every(x => J(x) === J(['Sữa tươi Vinamilk'])), [nap.data, sua]);
    const chieu = [0, 1, 2, 3, 4].map(i => (((kho.ngay[String(i)] || []).find(b => b.type === 'snack') || {}).items || []).join());
    check('ô gộp ngang ở giữa (thứ Ba–thứ Tư) chép đúng hai ngày, ngày ngoài vùng gộp giữ món của nó',
      J(chieu) === J(['Chè đậu', 'Bánh flan', 'Bánh flan', 'Sữa chua', 'Chuối']), chieu);
    const xemTuan = await req('POST', '/api/menu/nap-excel', { cookie: QT, body: { tep: dataUrl(tep), tuan: W2 } });
    const suaTuan = (xemTuan.data.ngay || []).map(n => ((n.bua.find(b => b.type === 'milk') || {}).items || []).join());
    check('nạp tệp tuần: xem trước năm ngày đều có sữa chiều', xemTuan.status === 200 && suaTuan.length === 5
      && suaTuan.every(x => x === 'Sữa tươi Vinamilk'), [xemTuan.status, suaTuan]);
  }

  // =========================================================================
  console.log('\n[6] Bản dùng chung CHƯA công bố mà cơ sở 2 đã công bố đang ăn theo nó: màn soạn biết cần ô lý do');
  {
    const T2 = W2;
    const truoc = await xem(`tuan=${W2}`);
    check('trước khi cơ sở 2 công bố: tuần 21/12 của bản dùng chung không cần lý do', truoc.canLyDo === false, truoc.canLyDo);
    const dong = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: [{ date: T2, meals: bua5('chung riêng', 0) }] } });
    const cb = await req('POST', '/api/menu/cong-bo', { cookie: QT, body: { campusId: 'cs2', tuan: W2 } });
    check('bối cảnh: bản dùng chung có dòng thứ Hai 21/12, cơ sở 2 công bố tuần ấy', dong.status === 200 && cb.status === 200, [dong.data, cb.data]);
    const sau = await xem(`tuan=${W2}`);
    check('…bản dùng chung (chưa công bố) báo canLyDo — màn soạn hiện ô lý do', sau.canLyDo === true && !sau.congBo.daCongBo, [sau.canLyDo, sau.congBo]);
    const thieu = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: [{ date: T2, meals: bua5('chung sửa', 0) }] } });
    check('…đúng là máy chủ bắt lý do khi sửa ngày ấy', thieu.status === 400 && /lý do/.test(thieu.data.error || ''), thieu.data);
  }

  // =========================================================================
  console.log('\n[7] Cơ sở 1 đã công bố (đang giữ món chốt từ mẫu dùng chung), văn phòng CỐ Ý sửa bản dùng chung');
  // Review vòng 2 (Đ272): sửa bản chung có chủ ý phải tới cơ sở đã công bố đang
  // ăn theo nó — có lý do, có tin — như trước Đ272; chỉ sửa MẪU là không tới (C6).
  {
    const W3 = '2026-12-28';
    const [N0, N1, N2] = [W3, congNgay(W3, 1), congNgay(W3, 2)];
    const tuanCs1 = async () => theoNgay(await xem(`tuan=${W3}&campusId=cs1`));
    const doan = ((await req('GET', '/api/menu/lich-xoay?campusId=cs1', { cookie: QT })).data.doan || [])[0];
    const rut = await req('PUT', `/api/menu/lich-xoay/${doan && doan.id}`, { cookie: QT, body: { denNgay: '2026-12-27' } });
    const cb = await req('POST', '/api/menu/cong-bo', { cookie: QT, body: { campusId: 'cs1', tuan: W3 } });
    const truoc = await tuanCs1();
    check('bối cảnh: lịch cơ sở 1 dừng trước 28/12, cơ sở 1 công bố tuần 28/12 (ăn theo mẫu dùng chung)',
      rut.status === 200 && cb.status === 200 && trua(truoc.get(N1).meals).startsWith('Trưa M'), [rut.data, cb.data, trua((truoc.get(N1) || {}).meals)]);

    const DI_UNG = 'Gà kho (thay cá — dị ứng)';
    const luoiVoi = async (d, items) => (await xem(`tuan=${W3}`)).menus.map(m => ({ date: m.date,
      meals: m.date === d ? m.meals.map(b => (b.type === 'lunch' ? { ...b, items } : b)) : m.meals }));
    const thieu = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: await luoiVoi(N1, [DI_UNG]) } });
    check('bản chung CHƯA công bố, sửa thứ Ba 29/12 không lý do: bị đòi lý do (cơ sở 1 đang xem ngày ấy)',
      thieu.status === 400 && /lý do/.test(thieu.data.error || ''), [thieu.status, thieu.data]);
    check('…lời nhắc nói đúng: có cơ sở đã công bố (không nói "tuần này đã công bố")',
      /Có cơ sở đã công bố/.test(thieu.data.error || '') && !/^Thực đơn tuần này đã công bố/.test(thieu.data.error || ''), thieu.data.error);
    const soTin = doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;
    const ok = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: await luoiVoi(N1, [DI_UNG]), lyDo: 'Có bé dị ứng cá' } });
    check('có lý do: lưu được, có điều chỉnh', ok.status === 200 && !!ok.data.dieuChinh, ok.data);
    const sau = await tuanCs1();
    check('…cơ sở 1 nhận đúng món văn phòng vừa sửa', trua(sau.get(N1).meals) === DI_UNG, trua((sau.get(N1) || {}).meals));
    check('…bản chung và cơ sở 2 cũng vậy', trua(theoNgay(await xem(`tuan=${W3}`)).get(N1).meals) === DI_UNG
      && trua(theoNgay(await xem(`tuan=${W3}&campusId=cs2`)).get(N1).meals) === DI_UNG);
    check('…bốn ngày kia của cơ sở 1 không đổi', [N0, N2].every(d => J(sau.get(d).meals) === J(truoc.get(d).meals)));
    const tin = (await tinThucDon(PH)).find(n => n.title.includes('thứ Ba 29/12'));
    check('…gia đình cơ sở 1 nhận tin điều chỉnh kèm lý do', !!tin && tin.body.includes(DI_UNG) && tin.body.includes('Có bé dị ứng cá')
      && doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n > soTin, tin);
    const ls = ((await xem(`tuan=${W3}&campusId=cs1`)).lichSuDieuChinh || []).find(x => x.date === N1);
    check('…lịch sử điều chỉnh của cơ sở 1 có lần sửa này', !!ls && ls.lyDo === 'Có bé dị ứng cá', ls);

    const suaMau = await req('PUT', `/api/menu/mau/${M.id}`, { cookie: QT, body: { ngay: ngayMau('M9') } });
    const sauMau = await tuanCs1();
    check('sửa MẪU dùng chung sau đó: tuần cơ sở 1 đã công bố không đổi (C6)', suaMau.status === 200
      && cacNgay(W3).every(d => J((sauMau.get(d) || {}).meals) === J((sau.get(d) || {}).meals)),
    cacNgay(W3).map(d => trua((sauMau.get(d) || {}).meals)));

    // Biến thể nạp Excel: tệp đổi bữa trưa cả tuần của bản dùng chung.
    const hang = [['THỰC ĐƠN'], ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu'],
      ['Bữa trưa', 'Excel T2', 'Excel T3', 'Excel T4', 'Excel T5', 'Excel T6']];
    const tep = dataUrl(xlsx.ghi([{ ten: 'Thực đơn', hang }]));
    const exThieu = await req('POST', '/api/menu/nap-excel', { cookie: QT, body: { tep, tuan: W3, luu: true } });
    check('nạp Excel bản chung không lý do: bị đòi lý do (cơ sở 1 đang xem)', exThieu.status === 400 && /lý do/.test(exThieu.data.error || ''), [exThieu.status, exThieu.data]);
    const exOk = await req('POST', '/api/menu/nap-excel', { cookie: QT, body: { tep, tuan: W3, luu: true, lyDo: 'Đổi nhà cung cấp' } });
    const sauEx = await tuanCs1();
    check('…có lý do: cơ sở 1 nhận món từ tệp (thứ Tư "Excel T4")', exOk.status === 200 && trua(sauEx.get(N2).meals) === 'Excel T4',
      [exOk.status, exOk.data && exOk.data.error, trua((sauEx.get(N2) || {}).meals)]);

    // Biến thể "Lấy lại theo mẫu" của bản chung: thứ Tư về món mẫu.
    const llThieu = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { ngay: [N2] } });
    check('lấy lại theo mẫu (bản chung) không lý do: bị đòi lý do (cơ sở 1 đang xem)', llThieu.status === 400 && /lý do/.test(llThieu.data.error || ''), [llThieu.status, llThieu.data]);
    const llOk = await req('POST', '/api/menu/lay-lai-mau', { cookie: QT, body: { ngay: [N2], lyDo: 'Về lại thực đơn mẫu' } });
    const sauLl = await tuanCs1();
    check('…có lý do: cơ sở 1 về đúng món mẫu', llOk.status === 200 && trua(sauLl.get(N2).meals).startsWith('Trưa M9 T4'),
      [llOk.status, llOk.data, trua((sauLl.get(N2) || {}).meals)]);

    // Bản chung công bố rồi, sửa lần nữa có lý do: tin tới cả cơ sở 1.
    await req('POST', '/api/menu/cong-bo', { cookie: QT, body: { tuan: W3 } });
    const lan2 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: await luoiVoi(N1, ['Thịt bò']), lyDo: 'Đổi nhà cung cấp lần 2' } });
    const sau2 = await tuanCs1();
    const tin2 = (await tinThucDon(PH)).filter(n => n.title.includes('thứ Ba 29/12')).map(n => n.body);
    check('bản chung đã công bố, sửa lại có lý do: cơ sở 1 theo, gia đình cơ sở 1 được báo',
      lan2.status === 200 && trua(sau2.get(N1).meals) === 'Thịt bò' && tin2.some(b => b.includes('Thịt bò')), [lan2.status, trua((sau2.get(N1) || {}).meals), tin2]);

    // Review vòng 3: cùng một lượt sửa bản chung chạm ngày cơ sở 1 ăn theo DÒNG
    // bản chung lẫn ngày cơ sở 1 giữ món chốt → mỗi nhóm của cơ sở 1 MỘT tin, đủ cả hai ngày.
    const W4 = '2027-01-04';
    const [M0, M1] = [W4, congNgay(W4, 1)];
    const dongChung = await req('PUT', `/api/menu/${M1}`, { cookie: QT, body: { meals: bua5('chung có dòng', 1) } });
    const cb4 = await req('POST', '/api/menu/cong-bo', { cookie: QT, body: { campusId: 'cs1', tuan: W4 } });
    check('bối cảnh: thứ Ba 05/01 bản chung có dòng (chưa ai công bố), cơ sở 1 công bố tuần 04/01',
      dongChung.status === 200 && cb4.status === 200, [dongChung.data, cb4.data]);
    const lopCs1 = doc("SELECT classId FROM class_campus WHERE campusId = 'cs1'").map(r => r.classId);
    const moc = doc('SELECT MAX(rowid) AS n FROM notifications')[0].n || 0;
    const g4 = await xem(`tuan=${W4}`);
    const luoi4 = g4.menus.map(m => ({ date: m.date,
      meals: [M0, M1].includes(m.date) ? m.meals.map(b => (b.type === 'lunch' ? { ...b, items: [`Cá basa ${m.date.slice(8)}`] } : b)) : m.meals }));
    const lan3 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { ngay: luoi4, lyDo: 'Đổi nhà cung cấp cá' } });
    const tinMoi = doc('SELECT audience, title, body FROM notifications WHERE rowid > ?', moc);
    const theoLop = Object.fromEntries(lopCs1.map(id => [id, tinMoi.filter(n => n.audience === id)]));
    check('một lượt sửa hai ngày (một ngày theo dòng bản chung, một ngày món chốt): mỗi nhóm cơ sở 1 nhận ĐÚNG 1 tin',
      lan3.status === 200 && lopCs1.length > 0 && lopCs1.every(id => theoLop[id].length === 1),
    [lan3.status, Object.fromEntries(Object.entries(theoLop).map(([k, v]) => [k, v.map(n => n.title)]))]);
    check('…tin có đủ cả thứ Hai 04/01 và thứ Ba 05/01',
      lopCs1.every(id => theoLop[id].length && /Cá basa 04/.test(theoLop[id][0].body) && /Cá basa 05/.test(theoLop[id][0].body)),
    lopCs1.map(id => (theoLop[id][0] || {}).body));
    const dc4 = (await xem(`tuan=${W4}&campusId=cs1`)).dieuChinh || {};
    check('…dòng "Đã điều chỉnh" của cơ sở 1 thứ Hai (món chốt) nêu đúng món cơ sở 1 đã thấy → món mới',
      !!dc4[M0] && dc4[M0].tomTat.some(t => t.includes('Cá basa 04')) && dc4[M0].lyDo === 'Đổi nhà cung cấp cá', dc4[M0]);
  }
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
