// Bài máy chủ cho "LƯU" / "LƯU VÀ CÔNG BỐ" và THỰC ĐƠN DỰ KIẾN THEO THÁNG
// (Đ264c — phản hồi trường 01/12, phiếu 3; đổi theo Đ268, chủ dự án 02/12).
//
// Chạy bằng:  node test/thuc-don-luu-gui.test.mjs
//
// Người soạn chọn lúc gia đình được báo (Đ264c). Đ268 thay nút "Lưu và gửi cho
// phụ huynh" bằng CÔNG BỐ:
//   • PUT /api/menu/tuan không kèm `congBo` = "Lưu": tuần chưa công bố lưu im
//     lặng; tuần đã công bố thì bắt buộc lý do và gửi tin điều chỉnh.
//   • `congBo: { ngay: true }` = "Lưu và công bố ngay": mỗi nhà một tin; bấm lại
//     không gửi trùng. `congBo: { henLuc }` = hẹn giờ công bố.
//   • 17:30 thứ Sáu app tự công bố tuần sau cho bếp chưa công bố, không gửi trùng.
//   • GET/PUT /api/menu/du-kien-thang: mỗi tuần của tháng một mẫu; tuần ngoài
//     tháng giữ nguyên mẫu đang theo lịch xoay.
//
// Chạy trên ĐỒNG HỒ THỬ (thứ Tư 09/12/2026): giờ tự công bố phụ thuộc thứ trong tuần.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, khoaVaoCoSo, datChucVu,
  dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lech = (s) => (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7;
const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const GIO_THU = '2026-12-09T10:00';   // thứ Tư
process.env.CASA_GIO_THU = GIO_THU;   // dữ liệu mẫu và việc hẹn giờ gọi thẳng cũng theo đồng hồ này
const T2 = congNgay(GIO_THU.slice(0, 10), -lech(GIO_THU.slice(0, 10)));
const tuan = (k) => congNgay(T2, 7 * k);
const ngayCua = (k) => [0, 1, 2, 3, 4].map(i => congNgay(tuan(k), i));
const bua = (mon) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${mon}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${mon}`, 'Canh rau'] },
];
const caTuan = (k, mon) => ngayCua(k).map((date, i) => ({ date, meals: bua(`${mon} ${i}`) }));

const DIR = thuMucTam('thuc-don-luu-gui');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  // Bắt đầu từ chỗ trống: thực đơn mẫu của dữ liệu giả không lẫn vào phép đếm.
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(T2);
  c.close();
}
const mkQT = taoQuanTri(DIR, 'Ban Giám Hiệu', 'tdlg_qt');
const mkQL2 = taoQuanTri(DIR, 'Quản Lý Cơ Sở 2', 'tdlg_ql2');
datChucVu(DIR, 'tdlg_ql2', 'quanly-coso');
khoaVaoCoSo(DIR, 'tdlg_ql2', 'cs2');
daDoiMatKhau(DIR, 'tdlg_qt', 'tdlg_ql2');

const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };
const soTinThucDon = () => doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;
const tinTieuDe = (t) => doc('SELECT audience FROM notifications WHERE title = ? ORDER BY audience', t).map(r => r.audience);

function baoTuanSau(homNay) {
  const ra = execFileSync(process.execPath, ['-e', `
    const kq = require('./lib/thuc-don-mau').congBoTheoLich({ homNay: process.argv[1], gio: '17:31' }).map(x => x.campusId);
    setTimeout(() => { require('fs').writeSync(1, '@@' + JSON.stringify(kq)); process.exit(0); }, 300);
  `, homNay], { cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: DIR, HEN_GIO_PHUT: '0' } });
  return JSON.parse(ra.split('@@').pop());
}

const { BASE, dung } = await dungMayChu({ port: Number(process.env.TEST_PORT || 7840), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(BASE);
const login = taoLogin(req);

try {
  const QT = (await login('tdlg_qt', mkQT)).cookie;
  const QL2 = (await login('tdlg_ql2', mkQL2)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;   // p1: hai con, Chồi 2 + Lá 1 (cơ sở 1)
  check('đối chứng — đăng nhập được bốn vai', !!(QT && QL2 && GV && PH));
  const tinCua = async (ck, tieuDe) => {
    const d = (await req('GET', '/api/notifications', { cookie: ck })).data;
    return (Array.isArray(d) ? d : (d.list || d.thongBao || [])).filter(n => n.title === tieuDe);
  };
  const congBoCua = async (k, cs) => (await req('GET', `/api/menu?tuan=${tuan(k)}&campusId=${cs}`, { cookie: QT })).data.congBo;
  const tieuDeCo = `Thực đơn tuần từ ${ddmm(tuan(1))} đã có`;

  // =========================================================================
  console.log('\n[1] "Lưu" tuần chưa công bố: lưu, KHÔNG gửi tin; tuần đã công bố thì phải có lý do');
  {
    const r = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(1, 'cs1') } });
    check('lưu được 5 ngày tuần sau của cơ sở 1', r.status === 200 && r.data.daLuu === 5, r.data);
    check('không có khoá công bố / điều chỉnh khi chỉ "Lưu"', r.data.congBo === undefined && r.data.dieuChinh === undefined, r.data);
    const r0 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(0, 'nay cs1') } });
    check('tuần này đã công bố (chuyển đổi lúc cập nhật): "Lưu" thiếu lý do → 400', r0.status === 400 && /ghi lý do/.test(r0.data.error), r0.data);
    check('KHÔNG có tin thực đơn nào gửi đi', soTinThucDon() === 0, soTinThucDon());
    check('tuần sau chưa công bố', doc('SELECT COUNT(*) AS n FROM menu_cong_bo WHERE thuHai = ?', tuan(1))[0].n === 0);
    const cb = await congBoCua(1, 'cs1');
    check('màn người soạn biết tuần sau chưa công bố, app sẽ tự công bố 17:30 thứ Sáu',
      cb && cb.daCongBo === false && cb.henLuc === null && cb.tuDongLuc === '2026-12-11T10:30:00.000Z', cb);
  }

  // =========================================================================
  console.log('\n[2] "Lưu và công bố ngay": mỗi nhà đúng một tin, mở đúng tuần');
  {
    const r = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(1, 'cs1'), congBo: { ngay: true } } });
    check('món không đổi: không ghi ngày nào', r.status === 200 && r.data.daLuu === 0 && r.data.khongDoi === 5, r.data);
    check('…nhưng vẫn công bố (người soạn đã chọn)', r.data.congBo && r.data.congBo.ngay === true && r.data.congBo.daGui > 0, r.data.congBo);
    const nhan = tinTieuDe(tieuDeCo);
    check('mọi nhóm cơ sở 1 nhận (Chồi 2, Lá 1, Nhà trẻ 1), cơ sở 2 thì không',
      ['c1', 'c2', 'c4'].every(c => nhan.includes(c)) && !nhan.includes('c3'), nhan);
    const tin = await tinCua(PH, tieuDeCo);
    check('nhà hai con (Chồi 2 + Lá 1) chỉ thấy MỘT tin', tin.length === 1, tin.length);
    check('bấm vào mở đúng tuần sau', tin[0] && tin[0].lienKet === `#/menu/tuan/${tuan(1)}`, tin[0] && tin[0].lienKet);
    check('ghi dấu công bố và vân tay cho (cơ sở 1, tuần sau)',
      doc('SELECT 1 FROM menu_cong_bo WHERE campusId = ? AND thuHai = ? AND congBoLuc IS NOT NULL', 'cs1', tuan(1)).length === 1
      && doc('SELECT 1 FROM menu_tuan_da_gui WHERE campusId = ? AND thuHai = ?', 'cs1', tuan(1)).length === 1);
    const cb = await congBoCua(1, 'cs1');
    check('màn người soạn: đã công bố, kèm giờ', cb.daCongBo === true && !!cb.congBoLuc && cb.cach === 'ngay', cb);
  }

  // =========================================================================
  console.log('\n[3] Bấm "công bố ngay" lần nữa → không gửi trùng');
  {
    const truoc = soTinThucDon();
    const r = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(1, 'cs1'), congBo: { ngay: true } } });
    check('trả "đã công bố từ trước"', r.status === 200 && r.data.congBo && r.data.congBo.daCongBoTruoc === true, r.data);
    check('không có tin mới', soTinThucDon() === truoc, [truoc, soTinThucDon()]);
  }

  // =========================================================================
  console.log('\n[4] Đổi món tuần đã công bố: thiếu lý do → 400; có lý do → một tin điều chỉnh');
  {
    const doi = caTuan(1, 'cs1');
    doi[2].meals = bua('đổi món T4');
    const truoc = soTinThucDon();
    const thieu = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: doi } });
    check('thiếu lý do → 400, không ghi', thieu.status === 400 && soTinThucDon() === truoc, thieu.data);
    const r = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: doi, lyDo: 'Đổi theo mùa' } });
    check('có lý do: ghi đúng ngày đổi, gửi tin điều chỉnh', r.status === 200 && r.data.daLuu === 1 && r.data.dieuChinh && r.data.dieuChinh.daGui > 0, r.data);
    const tin = await tinCua(PH, `Thực đơn thứ Tư ${ddmm(ngayCua(1)[2])} được điều chỉnh`);
    check('nhà hai con nhận đúng MỘT tin điều chỉnh', tin.length === 1, tin.length);
    check('…và vẫn chỉ một tin "đã có" từ trước', (await tinCua(PH, tieuDeCo)).length === 1);
  }

  // =========================================================================
  console.log('\n[5] 17:30 thứ Sáu: không công bố lại tuần đã công bố; công bố cơ sở chưa ai công bố');
  {
    const r2 = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs2', ngay: caTuan(1, 'cs2') } });
    check('đối chứng — "Lưu" thực đơn tuần sau của cơ sở 2', r2.data.daLuu === 5, r2.data);
    const kq = baoTuanSau(congNgay(tuan(0), 4));
    check('thứ Sáu: KHÔNG công bố lại cơ sở 1', !kq.includes('cs1'), kq);
    check('thứ Sáu: tự công bố cơ sở 2 (đã lưu mà chưa công bố)', kq.includes('cs2'), kq);
    check('nhóm cơ sở 2 nhận đúng một tin', tinTieuDe(tieuDeCo).filter(a => a === 'c3').length === 1);
    const truoc = soTinThucDon();
    const g = await req('PUT', '/api/menu/tuan', { cookie: QL2, body: { ngay: caTuan(1, 'cs2'), congBo: { ngay: true } } });
    check('quản lý cơ sở 2 bấm "công bố ngay" ngay sau: không gửi trùng',
      g.status === 200 && g.data.congBo && g.data.congBo.daCongBoTruoc === true && soTinThucDon() === truoc, g.data);
  }

  // =========================================================================
  console.log('\n[6] Hẹn giờ công bố tuần xa; tuần chưa có món thì không công bố được');
  {
    const truoc = soTinThucDon();
    const xa = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(3, 'xa'), congBo: { henLuc: `${congNgay(tuan(2), 4)}T16:00` } } });
    check('tuần +3: lưu được 5 ngày, hẹn công bố 16:00 thứ Sáu tuần +2', xa.status === 200 && xa.data.daLuu === 5
      && xa.data.congBo && xa.data.congBo.ngay === false && xa.data.congBo.henLuc === `${congNgay(tuan(2), 4)}T09:00:00.000Z`, xa.data);
    check('…chưa gửi tin', soTinThucDon() === truoc);
    check('…màn người soạn thấy giờ hẹn', (await congBoCua(3, 'cs1')).henLuc === `${congNgay(tuan(2), 4)}T09:00:00.000Z`);
    const trong = await req('PUT', '/api/menu/tuan', { cookie: QL2, body: {
      ngay: ngayCua(4).map(date => ({ date, meals: bua('x').map(b => ({ ...b, items: [] })) })), congBo: { ngay: true } } });
    check('tuần +4 của cơ sở 2 chưa có món: báo lỗi tiếng Việt, không gửi',
      trong.status === 200 && trong.data.daLuu === 0 && trong.data.congBo && /chưa có món/.test(trong.data.congBo.loi || '') && soTinThucDon() === truoc, trong.data);
  }

  // =========================================================================
  console.log('\n[7] Phân quyền công bố = phân quyền lưu');
  {
    const truoc = soTinThucDon();
    const ql = await req('PUT', '/api/menu/tuan', { cookie: QL2, body: { campusId: 'cs1', ngay: caTuan(2, 'lạ'), congBo: { ngay: true } } });
    check('quản lý cơ sở 2 công bố cho cơ sở 1: 403', ql.status === 403, ql.status);
    const gv = await req('POST', '/api/menu/cong-bo', { cookie: GV, body: { campusId: 'cs1', tuan: tuan(2) } });
    check('cô: 403', gv.status === 403, gv.status);
    const ph = await req('POST', '/api/menu/cong-bo', { cookie: PH, body: { campusId: 'cs1', tuan: tuan(2) } });
    check('gia đình: 403', ph.status === 403, ph.status);
    check('không có tin nào gửi đi', soTinThucDon() === truoc);
    const tg = (await req('GET', '/api/menu?week=1', { cookie: PH })).data;
    check('gia đình không nhận trạng thái công bố / lịch sử điều chỉnh', tg.congBo === undefined && tg.lichSuDieuChinh === undefined, Object.keys(tg));
  }

  // =========================================================================
  console.log('\n[8] Thực đơn dự kiến theo tháng');
  {
    const mau = [];
    for (const ten of ['Mẫu A', 'Mẫu B', 'Mẫu C']) {
      const ngay = Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), bua(`${ten} ${i}`)]));
      const r = await req('POST', '/api/menu/mau', { cookie: QT, body: { campusId: 'cs1', ten, ngay } });
      mau.push(r.data.mau);
    }
    check('đối chứng — ba mẫu của cơ sở 1', mau.every(Boolean) && mau.length === 3);
    // Lịch xoay dài hạn A → B từ tuần +4 tới tuần +30.
    const lich = await req('POST', '/api/menu/lich-xoay', { cookie: QT, body: {
      campusId: 'cs1', tuNgay: tuan(4), denNgay: congNgay(tuan(30), 6), thuTu: [mau[0].id, mau[1].id] } });
    check('đối chứng — đặt lịch xoay', lich.status === 201, lich.data);
    // Tháng của tuần +10 (chắc chắn nằm gọn trong lịch).
    const thang = congNgay(tuan(10), 0).slice(0, 7);
    const g = await req('GET', `/api/menu/du-kien-thang?thang=${thang}&campusId=cs1`, { cookie: QT });
    const ds = g.data.tuan || [];
    check('GET tháng: 4–6 tuần, mỗi tuần là Thứ Hai, có ngày thường trong tháng',
      g.status === 200 && ds.length >= 4 && ds.length <= 6
      && ds.every(t => lech(t.thuHai) === 0 && [0, 1, 2, 3, 4].some(i => congNgay(t.thuHai, i).slice(0, 7) === thang)), ds.map(t => t.thuHai));
    check('…tuần nào cũng đang theo lịch xoay (A hoặc B)', ds.every(t => t.mau && [mau[0].id, mau[1].id].includes(t.mau.id)), ds.map(t => t.mau));
    check('…kèm đủ món của từng mẫu để xem trước', (g.data.mau || []).length === 3 && g.data.mau.every(m => m.ngay && m.ngay['0']));
    const truocThang = congNgay(ds[0].thuHai, -7);
    const sauThang = congNgay(ds[ds.length - 1].thuHai, 7);
    const mauTuan = async (thuHai) => {
      const x = (await req('GET', `/api/menu?tuan=${thuHai}&campusId=cs1`, { cookie: QT })).data.menus;
      return x.length ? (x[0].tuMau && x[0].tuMau.id) || 'rieng' : null;
    };
    const truocA = await mauTuan(truocThang);
    const sauA = await mauTuan(sauThang);

    // Mọi tuần dùng C, trừ tuần thứ hai không dùng mẫu.
    const dat = ds.map((t, i) => ({ thuHai: t.thuHai, mauId: i === 1 ? null : mau[2].id }));
    const p = await req('PUT', '/api/menu/du-kien-thang', { cookie: QT, body: { campusId: 'cs1', thang, tuan: dat } });
    check('PUT tháng: lưu được, trả lại đúng mẫu từng tuần',
      p.status === 200 && p.data.tuan.every((t, i) => (i === 1 ? !t.mau : t.mau && t.mau.id === mau[2].id)), p.data);
    const tuan0 = (await req('GET', `/api/menu?tuan=${ds[0].thuHai}&campusId=cs1`, { cookie: QT })).data.menus;
    check('thẻ "Thực đơn tuần" của tuần trong tháng: 5 ngày theo Mẫu C, đúng món',
      tuan0.length === 5 && tuan0.every(m => m.tuMau && m.tuMau.id === mau[2].id)
      && tuan0[0].meals[1].items[0] === 'Trưa Mẫu C 0', tuan0.map(m => [m.date, m.tuMau]));
    const tuan1 = (await req('GET', `/api/menu?tuan=${ds[1].thuHai}&campusId=cs1`, { cookie: QT })).data.menus;
    check('tuần chọn "không dùng mẫu": không lấy món mẫu nào', tuan1.every(m => !m.tuMau), tuan1);
    check('tuần ngay trước tháng giữ nguyên mẫu cũ', (await mauTuan(truocThang)) === truocA, [truocA, await mauTuan(truocThang)]);
    check('tuần ngay sau tháng giữ nguyên mẫu cũ (lịch xoay nối tiếp đúng thứ tự)',
      (await mauTuan(sauThang)) === sauA && !!sauA, [sauA, await mauTuan(sauThang)]);
    const doan = (await req('GET', '/api/menu/lich-xoay?campusId=cs1', { cookie: QT })).data.doan;
    const chong = doan.filter((a, i) => doan.some((b, j) => i !== j && !(a.denNgay < b.tuNgay || a.tuNgay > b.denNgay)));
    check('các đoạn lịch không chồng nhau', chong.length === 0, doan);

    // Sai phạm vi, sai tuần.
    const lac = await req('PUT', '/api/menu/du-kien-thang', { cookie: QL2, body: { campusId: 'cs1', thang, tuan: dat } });
    check('quản lý cơ sở 2 xếp tháng cho cơ sở 1: 403', lac.status === 403, lac.status);
    const lacMau = await req('PUT', '/api/menu/du-kien-thang', { cookie: QL2, body: { thang, tuan: dat } });
    check('quản lý cơ sở 2 dùng mẫu của cơ sở 1: 400', lacMau.status === 400, lacMau.data);
    const thieu = await req('PUT', '/api/menu/du-kien-thang', { cookie: QT, body: { campusId: 'cs1', thang, tuan: dat.slice(1) } });
    check('thiếu tuần: 400, không đổi gì', thieu.status === 400
      && (await req('GET', `/api/menu/du-kien-thang?thang=${thang}&campusId=cs1`, { cookie: QT })).data.tuan[0].mau.id === mau[2].id, thieu.data);
    const gvXem = await req('GET', `/api/menu/du-kien-thang?thang=${thang}`, { cookie: GV });
    check('cô không mở được thực đơn dự kiến: 403', gvXem.status === 403, gvXem.status);
    const sai = await req('GET', '/api/menu/du-kien-thang?thang=2026-13&campusId=cs1', { cookie: QT });
    check('tháng sai dạng: 400', sai.status === 400, sai.status);
  }
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  dung();
  donThuMucTam(DIR);
}
tongKet();
