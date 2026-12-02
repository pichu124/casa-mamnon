// Bài máy chủ cho GỬI LẠI THỰC ĐƠN TRONG CÙNG NGÀY và NẠP EXCEL CÓ HAI NÚT
// (chủ dự án 01/12, sau Đ264 — đợt Đ265; đổi theo Đ268, chủ dự án 02/12).
//
// Chạy bằng:  node test/thuc-don-gui-lai.test.mjs
//
// Đ265: tin thực đơn gửi lại trong cùng ngày (món đã đổi) không được bị chặn
// trùng tiêu đề — tin mới ghi kèm giờ gửi; món không đổi thì không gửi. Nạp
// Excel cũng theo luật "người soạn chọn" như thẻ Thực đơn tuần.
//
// Đ268 thay nút "Lưu và gửi cho phụ huynh" bằng CÔNG BỐ: tuần chưa công bố lưu
// im lặng hay "Lưu và công bố ngay"; tuần đã công bố thì mỗi lần sửa món là một
// tin điều chỉnh (kèm lý do). Bài này canh đúng lời hứa của Đ265 theo đường mới:
//   • điều chỉnh ba lần trong một ngày, mỗi lần món đổi → ba tin, ba tiêu đề
//     khác nhau (lần sau ghi kèm giờ); lưu lại y nguyên → không tin nào;
//   • nạp Excel: "Lưu" không gửi; "Lưu và công bố ngay" công bố + mỗi nhà một
//     tin; tuần đã công bố thì cần lý do và gửi tin điều chỉnh.
//
// Chạy theo NGÀY THẬT (không đồng hồ thử): chống lặp tiêu đề tính theo ngày của
// mốc ghi tin thật. Bài không phụ thuộc thứ trong tuần: tuần +1, +2 do bài tự
// công bố; thực đơn dùng chung từ tuần này trở đi được xoá trước khi chạy nên
// việc tự công bố chiều thứ Sáu không có gì để công bố.
import path from 'node:path';
import { createRequire } from 'node:module';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau,
  dungMayChu, taoBoDem, taoReq, taoLogin, HOM_NAY,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lech = (s) => (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7;
const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const T2 = congNgay(HOM_NAY(), -lech(HOM_NAY()));
const tuan = (k) => congNgay(T2, 7 * k);
const ngayCua = (k) => [0, 1, 2, 3, 4].map(i => congNgay(tuan(k), i));
const bua = (mon) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${mon}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${mon}`, 'Canh rau'] },
];
const caTuan = (k, mon) => ngayCua(k).map((date, i) => ({ date, meals: bua(`${mon} ${i}`) }));
const thoat = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const DIR = thuMucTam('thuc-don-gui-lai');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(T2);
  c.close();
}
const mkQT = taoQuanTri(DIR, 'Ban Giám Hiệu', 'tdgl_qt');
daDoiMatKhau(DIR, 'tdgl_qt');

const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };

const { BASE, dung } = await dungMayChu({ port: Number(process.env.TEST_PORT || 7860), dir: DIR });
const req = taoReq(BASE);
const login = taoLogin(req);

async function tepTuan(QT, k, campusId, sua = () => {}) {
  const r = await fetch(`${BASE}/api/menu/mau-excel?tuan=${tuan(k)}&campusId=${campusId}`, { headers: { Cookie: QT } });
  const bang = xlsx.doc(Buffer.from(await r.arrayBuffer()));
  const trang = bang.find(b => b.ten === 'Thực đơn');
  sua(trang.hang);
  return `data:x;base64,${xlsx.ghi([{ ten: 'Thực đơn', dongTieuDe: true, hang: trang.hang }]).toString('base64')}`;
}
// Đổi món trưa của Thứ Sáu (cột F) trong tệp tuần.
const doiThuSau = (mon) => (hang) => {
  const i = hang.findIndex(h => /^Bữa trưa/.test(String(h[0] || '')));
  hang[i][5] = mon;
};

try {
  const QT = (await login('tdgl_qt', mkQT)).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;   // p1: hai con, Chồi 2 + Lá 1 (cơ sở 1)
  check('đối chứng — đăng nhập được quản trị và gia đình', !!(QT && PH));
  const tinThucDon = async () => {
    const d = (await req('GET', '/api/notifications', { cookie: PH })).data;
    return (Array.isArray(d) ? d : (d.list || d.thongBao || [])).filter(n => /^Thực đơn/.test(n.title || ''));
  };
  const LY_DO = 'Nhà cung cấp đổi hàng';
  const dieuChinh = (mon) => req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(1, mon), lyDo: LY_DO } });

  // =========================================================================
  console.log('\n[1] Tuần đã công bố: điều chỉnh ba lần trong một ngày, mỗi lần món đều đổi');
  {
    const cb = await req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(1, 'Gốc'), congBo: { ngay: true } } });
    check('đối chứng — cơ sở 1 lưu và công bố ngay tuần sau', cb.status === 200 && cb.data.daLuu === 5 && cb.data.congBo && cb.data.congBo.ngay === true, cb.data);
    check('…mỗi nhà một tin "đã có"', (await tinThucDon()).filter(n => n.title === `Thực đơn tuần từ ${ddmm(tuan(1))} đã có`).length === 1);
    const a = await dieuChinh('Lần một');
    check('lần một: gửi được tin điều chỉnh', a.status === 200 && a.data.dieuChinh && a.data.dieuChinh.daGui > 0, a.data);
    const b = await dieuChinh('Lần hai');
    check('lần hai (đổi món): gửi được', b.data.dieuChinh && b.data.dieuChinh.daGui > 0, b.data);
    const c = await dieuChinh('Lần ba');
    check('lần ba trong cùng ngày (đổi món): VẪN gửi được — không bị chặn trùng tiêu đề',
      c.data.dieuChinh && c.data.dieuChinh.daGui > 0, c.data);
    const tieuDe = `Thực đơn 5 ngày tuần từ ${ddmm(tuan(1))} được điều chỉnh`;
    const ds = (await tinThucDon()).filter(n => n.title.startsWith(tieuDe));
    check('nhà hai con nhận đúng ba tin điều chỉnh (không nhân đôi theo số con)', ds.length === 3, ds.map(n => n.title));
    check('ba tin mang ba tiêu đề khác nhau', new Set(ds.map(n => n.title)).size === 3, ds.map(n => n.title));
    check('tin đầu giữ tiêu đề gốc; hai tin sau ghi kèm giờ gửi để gia đình biết bản nào mới',
      ds.some(n => n.title === tieuDe) && ds.filter(n => new RegExp(`^${thoat(tieuDe)} \\(lúc \\d{2}:\\d{2}`).test(n.title)).length === 2,
      ds.map(n => n.title));
    const d = await dieuChinh('Lần ba');
    check('lưu lại khi món không đổi: không ghi, không tin điều chỉnh', d.status === 200 && d.data.daLuu === 0 && !d.data.dieuChinh, d.data);
    check('…số tin điều chỉnh vẫn là ba', (await tinThucDon()).filter(n => n.title.startsWith(tieuDe)).length === 3);
  }

  // =========================================================================
  console.log('\n[2] Nạp Excel: "Lưu" không gửi, "Lưu và công bố ngay" công bố một lần, sau đó là tin điều chỉnh');
  {
    const truoc = (await tinThucDon()).length;
    const nap = (tep, k, them = {}) => req('POST', '/api/menu/nap-excel', { cookie: QT, body: {
      campusId: 'cs1', tep, tuan: tuan(k), luu: true, ...them } });
    const tep1 = await tepTuan(QT, 2, 'cs1', doiThuSau('Bún Excel một'));
    const luu = await nap(tep1, 2);
    check('"Lưu" tuần +2 (chưa công bố): ghi được một ngày', luu.status === 200 && luu.data.daGhi === 1, luu.data);
    check('…KHÔNG gửi tin, không công bố', (await tinThucDon()).length === truoc && !('congBo' in luu.data)
      && !doc('SELECT 1 FROM menu_cong_bo WHERE campusId = ? AND thuHai = ?', 'cs1', tuan(2)).length, luu.data);

    const cb = await nap(tep1, 2, { congBo: { ngay: true } });
    check('nạp lại đúng tệp đó, bấm "Lưu và công bố ngay": không ghi gì nhưng công bố tuần +2',
      cb.status === 200 && cb.data.daGhi === 0 && cb.data.congBo && cb.data.congBo.soTuan === 1 && cb.data.congBo.daGui > 0, cb.data);
    const ds = await tinThucDon();
    check('…mỗi nhà đúng MỘT tin "Thực đơn tuần từ … đã có"',
      ds.length === truoc + 1 && ds.filter(n => n.title === `Thực đơn tuần từ ${ddmm(tuan(2))} đã có`).length === 1, ds.map(n => n.title));

    const lai = await nap(tep1, 2, { congBo: { ngay: true } });
    check('bấm "Lưu và công bố ngay" lần nữa: không gửi thêm (đã công bố, món không đổi)',
      lai.status === 200 && lai.data.daGhi === 0 && lai.data.congBo.soTuan === 0 && (await tinThucDon()).length === truoc + 1, lai.data);

    const tep3 = await tepTuan(QT, 2, 'cs1', doiThuSau('Bún Excel ba'));
    const xem = await req('POST', '/api/menu/nap-excel', { cookie: QT, body: { campusId: 'cs1', tep: tep3, tuan: tuan(2) } });
    check('xem trước tệp đổi món của tuần đã công bố: báo cần lý do', xem.status === 200 && xem.data.canLyDo === true, xem.data);
    const thieu = await nap(tep3, 2);
    check('lưu thiếu lý do → 400, không ghi', thieu.status === 400 && (await tinThucDon()).length === truoc + 1, thieu.data);
    const ba = await nap(tep3, 2, { lyDo: LY_DO });
    const ds3 = await tinThucDon();
    check('có lý do: ghi một ngày, thêm đúng một tin điều chỉnh có món mới',
      ba.data.daGhi === 1 && ba.data.dieuChinh && ds3.length === truoc + 2
      && ds3.some(n => n.title.startsWith(`Thực đơn thứ Sáu ${ddmm(congNgay(tuan(2), 4))} được điều chỉnh`)), [ba.data, ds3.map(n => n.title)]);

    const qua = await tepTuan(QT, -1, 'cs1', doiThuSau('Bún tuần trước'));
    const nq = await nap(qua, -1, { congBo: { ngay: true } });
    check('tuần trước kèm "công bố ngay": lưu được, không công bố, không tin',
      nq.status === 200 && nq.data.daGhi === 1 && nq.data.congBo && nq.data.congBo.soTuan === 0 && (await tinThucDon()).length === truoc + 2, nq.data);

    const nk = (ma) => doc('SELECT COUNT(*) AS n FROM audit_log WHERE action = ?', ma)[0].n;
    check('nhật ký thao tác: hai lượt công bố, bốn lượt điều chỉnh', nk('menu-cong-bo') === 2 && nk('menu-dieu-chinh') === 4,
      [nk('menu-cong-bo'), nk('menu-dieu-chinh')]);
  }

  // =========================================================================
  console.log('\n[3] Máy chủ vẫn chạy bình thường');
  {
    const lai = await login('phuhuynh', '123456');
    check('vẫn đăng nhập được', !!lai.cookie);
  }
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  dung();
  donThuMucTam(DIR);
}
tongKet();
