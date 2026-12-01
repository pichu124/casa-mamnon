// Bài máy chủ cho GỬI LẠI THỰC ĐƠN TRONG CÙNG NGÀY và NẠP EXCEL CÓ HAI NÚT
// (chủ dự án 01/12, sau Đ264 — đợt Đ265).
//
// Chạy bằng:  node test/thuc-don-gui-lai.test.mjs
//
// Trước đây:
//   • "Lưu và gửi cho phụ huynh" lần thứ ba trong một ngày (món đã đổi) bị chặn
//     trùng tiêu đề — màn báo "Chưa gửi được… thử lại sau", hôm sau mới gửi được.
//   • Nạp Excel thực đơn là tự báo gia đình ngay, không theo luật "người soạn chọn".
// Nay:
//   • Món đổi rồi thì gửi lại được trong cùng ngày; tin mới ghi kèm giờ gửi.
//     Món không đổi thì vẫn không gửi ("khong-doi").
//   • Nạp Excel không kèm `guiPhuHuynh` = "Lưu": không gửi tin. Kèm
//     `guiPhuHuynh: true` = "Lưu và gửi": gửi THEO TUẦN như thẻ Thực đơn tuần
//     (cùng tiêu đề, cùng vân tay), mỗi nhà một tin, trả `guiTin`.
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
  const luuGui = (mon) => req('PUT', '/api/menu/tuan', { cookie: QT, body: { campusId: 'cs1', ngay: caTuan(1, mon), guiPhuHuynh: true } });

  // =========================================================================
  console.log('\n[1] "Lưu và gửi" ba lần trong một ngày, mỗi lần món đều đổi');
  {
    const a = await luuGui('Lần một');
    check('lần một: gửi được', a.status === 200 && a.data.guiTin && a.data.guiTin.lyDo === 'da-gui', a.data);
    const b = await luuGui('Lần hai');
    check('lần hai (đổi món): gửi được, tin ghi "đã cập nhật"', b.data.guiTin && b.data.guiTin.lyDo === 'da-gui', b.data);
    const c = await luuGui('Lần ba');
    check('lần ba trong cùng ngày (đổi món): VẪN gửi được — không còn "chưa gửi được"',
      c.data.guiTin && c.data.guiTin.lyDo === 'da-gui', c.data);
    const ds = await tinThucDon();
    check('nhà hai con nhận đúng ba tin (mỗi lần gửi một tin, không nhân đôi theo số con)', ds.length === 3, ds.map(n => n.title));
    const tieuDe = `Thực đơn tuần từ ${ddmm(tuan(1))} đã cập nhật`;
    check('tin lần ba ghi kèm giờ gửi để gia đình biết bản nào mới',
      ds.some(n => new RegExp(`^${tieuDe.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')} \\(lúc \\d{2}:\\d{2}\\)$`).test(n.title)),
      ds.map(n => n.title));
    check('tin lần hai giữ tiêu đề cũ, không kèm giờ', ds.some(n => n.title === tieuDe), ds.map(n => n.title));
    const d = await luuGui('Lần ba');
    check('bấm lại khi món không đổi: KHÔNG gửi ("khong-doi")', d.data.guiTin && d.data.guiTin.lyDo === 'khong-doi', d.data);
    check('…số tin vẫn là ba', (await tinThucDon()).length === 3);
  }

  // =========================================================================
  console.log('\n[2] Nạp Excel: "Lưu" không gửi, "Lưu và gửi" gửi theo tuần, mỗi nhà một tin');
  {
    const truoc = (await tinThucDon()).length;
    const tieuDeTuan = `Thực đơn tuần từ ${ddmm(tuan(1))} đã cập nhật`;
    const nap = (tep, k, gui) => req('POST', '/api/menu/nap-excel', { cookie: QT, body: {
      campusId: 'cs1', tep, tuan: tuan(k), luu: true, ...(gui ? { guiPhuHuynh: true } : {}) } });
    const tep1 = await tepTuan(QT, 1, 'cs1', doiThuSau('Bún Excel một'));
    const luu = await nap(tep1, 1, false);
    check('"Lưu" (không kèm cờ gửi): ghi được một ngày', luu.status === 200 && luu.data.daGhi === 1, luu.data);
    check('…KHÔNG gửi tin cho gia đình, không trả guiTin', (await tinThucDon()).length === truoc && !('guiTin' in luu.data), luu.data);

    const gui = await nap(tep1, 1, true);
    check('nạp lại đúng tệp đó, bấm "Lưu và gửi": không ghi gì nhưng VẪN gửi (gia đình chưa nhận bản này)',
      gui.status === 200 && gui.data.daGhi === 0 && gui.data.guiTin && gui.data.guiTin.lyDo === 'da-gui' && gui.data.guiTin.soTuan === 1, gui.data);
    const ds = await tinThucDon();
    const moi = ds.filter(n => n.title.startsWith(tieuDeTuan));
    check('tin theo TUẦN ("Thực đơn tuần từ … đã cập nhật"), không phải tin vài ngày',
      ds.length === truoc + 1 && !ds.some(n => /^Thực đơn từ /.test(n.title)), ds.map(n => n.title));
    check('nhà hai con nhận đúng MỘT tin mới, kèm giờ (hôm nay tuần này đã có tin cùng tên)',
      moi.length === 3 && moi.filter(n => /\(lúc \d{2}:\d{2}/.test(n.title)).length === 2, moi.map(n => n.title));

    const lai = await nap(tep1, 1, true);
    check('bấm "Lưu và gửi" lần nữa: không gửi ("khong-doi")',
      lai.data.guiTin && lai.data.guiTin.lyDo === 'khong-doi' && (await tinThucDon()).length === truoc + 1, lai.data);
    const the = await req('PUT', '/api/menu/tuan', { cookie: QT, body: {
      campusId: 'cs1', guiPhuHuynh: true,
      ngay: (await req('GET', `/api/menu?tuan=${tuan(1)}&campusId=cs1`, { cookie: QT })).data.menus
        .filter(m => ngayCua(1).includes(m.date)).map(m => ({ date: m.date, meals: m.meals })) } });
    check('thẻ tuần "Lưu và gửi" không đổi gì sau đó: cũng "khong-doi" (cùng một vân tay cả tuần)',
      the.data.guiTin && the.data.guiTin.lyDo === 'khong-doi', the.data);

    const tep3 = await tepTuan(QT, 1, 'cs1', doiThuSau('Bún Excel ba'));
    const ba = await nap(tep3, 1, true);
    const ds3 = await tinThucDon();
    check('đổi món rồi nạp kèm "gửi" lần nữa trong cùng ngày: gửi được, thêm đúng một tin',
      ba.data.daGhi === 1 && ba.data.guiTin && ba.data.guiTin.lyDo === 'da-gui' && ds3.length === truoc + 2, [ba.data, ds3.map(n => n.title)]);
    check('…bốn tin "đã cập nhật" hôm nay mang bốn tiêu đề khác nhau',
      new Set(ds3.filter(n => n.title.startsWith(tieuDeTuan)).map(n => n.title)).size === 4, ds3.map(n => n.title));

    const xa = await tepTuan(QT, 3, 'cs1', doiThuSau('Bún tuần xa'));
    const nx = await nap(xa, 3, true);
    check('tuần +3 kèm "gửi": lưu được nhưng chưa gửi (gia đình chưa mở được tuần đó)',
      nx.data.daGhi === 1 && nx.data.guiTin && nx.data.guiTin.lyDo === 'xa' && (await tinThucDon()).length === truoc + 2, nx.data);
    const qua = await tepTuan(QT, -1, 'cs1', doiThuSau('Bún tuần trước'));
    const nq = await nap(qua, -1, true);
    check('tuần trước kèm "gửi": báo "da-qua", không gửi tin',
      nq.status === 200 && nq.data.guiTin && nq.data.guiTin.lyDo === 'da-qua' && (await tinThucDon()).length === truoc + 2, nq.data);

    const nk = doc("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'menu-gui-tuan'")[0].n;
    check('nhật ký thao tác: mỗi lượt gửi thật một dòng (3 từ thẻ tuần + 2 từ Excel)', nk === 5, nk);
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
