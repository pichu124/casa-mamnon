// Bài canh NẠP DANH SÁCH BÀI THEO TỪNG KHỐI LĨNH VỰC của Kho bài (Đ281, phản
// hồi trường 09/12 mục 5 — U14).
//
// Chạy bằng:  node test/ke-hoach-nap-theo-goc.test.mjs
//
//   [1] Tệp mẫu của một khối (`mau-excel?goc=`): vẫn đúng năm cột cũ, cột
//       Lĩnh vực điền sẵn, hướng dẫn nói rõ khối; mã lạ → 400; cô → 403;
//       tệp mẫu chung không đổi.
//   [2] Nạp vào khối Toán (`nap-excel {goc}`): hàng ghi Toán và hàng để trống
//       lĩnh vực vào Toán; hàng ghi Giác quan bị CHẶN, lời báo nói rõ hai
//       khối; hàng chỉ có ô lĩnh vực điền sẵn là hàng trống; tệp mẫu tải về
//       điền một bài là nạp được; tệp không có cột Lĩnh vực vẫn nạp được.
//   [3] "Ẩn bài cũ" chỉ trong khối đang nạp: bài Toán cũ ẩn, bài Giác quan
//       không bị đụng; không dòng nào bị xoá; nhật ký ghi khối.
//   [4] Đường cũ (không có `goc`) y như trước: hàng để trống lĩnh vực bị chặn,
//       hàng Giác quan được nhận. Mã khối lạ → 400; cô, gia đình → 403.
import path from 'path';
import Database from 'better-sqlite3';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-nap-theo-goc');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'ntg_ht');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8337), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const dem = (sql, ...p) => { const c = new Database(path.join(DIR, 'school.db')); try { return c.prepare(sql).get(...p).n; } finally { c.close(); } };

const COT = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
const tepExcel = (hang) => du(xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang }]));

try {
  const d0 = await login('ntg_ht', mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d0.cookie, body: { newPassword: 'quantri2026' } });
  const QL = (await login('ntg_ht', 'quantri2026')).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;
  const nap = (cookie, body) => req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie, body });
  const kho = async () => (await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data?.baiHoc || [];
  const taiMau = (cookie, q = '') => fetch(`${sv.BASE}/api/kehoachbe/bai-hoc/mau-excel${q}`, { headers: { Cookie: cookie } });

  // =========================================================================
  console.log('\n[1] Tệp mẫu của một khối');
  let bufMau;
  {
    const r = await taiMau(QL, '?goc=toan');
    bufMau = Buffer.from(await r.arrayBuffer());
    const bang = r.status === 200 ? xlsx.doc(bufMau) : [];
    const hang = bang[0]?.hang || [];
    check('khối Toán → 200, tên tệp mang mã khối', r.status === 200 && /Danh-sach-bai-hoc-toan\.xlsx/.test(r.headers.get('content-disposition') || ''),
      [r.status, r.headers.get('content-disposition')]);
    check('vẫn đúng năm cột cũ', (hang[0] || []).join('|') === COT.join('|'), hang[0]);
    check('cột Lĩnh vực điền sẵn "Toán", bốn cột kia trống',
      hang.length > 10 && hang.slice(1).every(h => h[0] === 'Toán' && h.filter(x => x !== undefined && x !== '').length === 1), hang.slice(1, 3));
    const hd = (bang.find(b => b.ten === 'Hướng dẫn')?.hang || []).flat().join(' ');
    check('hướng dẫn nói rõ tệp dành cho khối Toán', /DÀNH CHO KHỐI TOÁN/.test(hd) && /bị chặn/.test(hd), hd.slice(0, 200));
    const chung = await taiMau(QL);
    const bChung = xlsx.doc(Buffer.from(await chung.arrayBuffer()));
    check('tệp mẫu chung không đổi: chỉ dòng tiêu đề năm cột, tên tệp cũ',
      chung.status === 200 && bChung[0].hang.length === 1 && bChung[0].hang[0].join('|') === COT.join('|')
        && /filename="Danh-sach-bai-hoc\.xlsx"/.test(chung.headers.get('content-disposition') || ''), bChung[0].hang.length);
    check('mã khối lạ → 400', (await taiMau(QL, '?goc=vu-tru')).status === 400);
    check('cô tải tệp mẫu của khối → 403', (await taiMau(GV, '?goc=toan')).status === 403);
  }

  // =========================================================================
  console.log('\n[2] Nạp vào khối Toán');
  {
    const tep = tepExcel([COT,
      ['Toán', '', '4–5 tuổi', 'Đếm hạt theo khối (thử)', 'Đếm tới 10'],
      ['', '', '', 'Xếp que để trống lĩnh vực (thử)', ''],
      ['Toán'],
      ['Giác quan', '', '', 'Tháp hồng nhầm khối (thử)', ''],
    ]);
    const xem = await nap(QL, { tep, goc: 'toan' });
    const dong = xem.data?.dong || [];
    check('xem trước → 200, hai bài vào Toán (kể cả hàng để trống lĩnh vực)',
      xem.status === 200 && dong.length === 2 && dong.every(d => d.gocLinhVuc === 'toan' && d.viec === 'them'), xem.data);
    const chan = (xem.data?.canhBao || []).filter(c => c.chan);
    check('hàng ghi Giác quan bị chặn, đúng hàng 5, lời báo nói rõ hai khối',
      chan.length === 1 && chan[0].hang === 5 && /Giác quan/.test(chan[0].loi) && /khối Toán/.test(chan[0].loi), chan);
    check('hàng chỉ có ô lĩnh vực điền sẵn: hàng trống, không nhắc gì',
      (xem.data?.canhBao || []).filter(c => !c.chan).length === 0, xem.data?.canhBao);
    const luuLoi = await nap(QL, { tep, goc: 'toan', luu: true });
    check('lưu khi còn hàng nhầm khối → 400, kho không đổi',
      luuLoi.status === 400 && /hàng 5/.test(luuLoi.data?.error || '') && !(await kho()).some(b => b.ten === 'Đếm hạt theo khối (thử)'), luuLoi.data);

    // Tệp mẫu tải về ở [1], điền tên bài vào hàng đầu.
    const bang = xlsx.doc(bufMau);
    const hang = bang[0].hang.map(h => Array.from({ length: 5 }, (_, i) => (h[i] === undefined ? '' : String(h[i]))));
    hang[1][3] = 'Bài điền vào tệp mẫu (thử)';
    const tuMau = await nap(QL, { tep: du(xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang }])), goc: 'toan' });
    check('tệp mẫu của khối, điền một bài: một bài thêm mới, không cảnh báo nào (39 hàng điền sẵn là hàng trống)',
      tuMau.status === 200 && tuMau.data.soThem === 1 && (tuMau.data.canhBao || []).length === 0, tuMau.data);
    const khongCot = await nap(QL, { tep: tepExcel([['Tên bài', 'Mô tả / mục tiêu'], ['Bài không cột lĩnh vực (thử)', '']]), goc: 'toan' });
    check('tệp không có cột Lĩnh vực, nạp ở khối Toán → bài vào Toán',
      khongCot.status === 200 && khongCot.data.dong?.[0]?.gocLinhVuc === 'toan', khongCot.data);
  }

  // =========================================================================
  console.log('\n[3] "Ẩn bài cũ" chỉ trong khối đang nạp');
  {
    const truoc = await kho();
    const toanCu = truoc.filter(b => b.gocLinhVuc === 'toan' && b.active);
    const giacQuanCu = truoc.filter(b => b.gocLinhVuc === 'giac-quan' && b.active).length;
    const soDong = dem('SELECT COUNT(*) AS n FROM kehoachbe_baihoc');
    const tep = tepExcel([COT,
      ['Toán', '', '', 'Đếm hạt theo khối (thử)', 'Đếm tới 10'],
      ['', '', '', 'Xếp que để trống lĩnh vực (thử)', ''],
    ]);
    const xem = await nap(QL, { tep, goc: 'toan' });
    // Luật lứa cũ giữ nguyên (Đ273): tệp không ghi lứa chỉ ẩn bài mẫu giáo.
    const seAn = new Set((xem.data?.seAn || []).map(b => b.id));
    check('danh sách sẽ ẩn: có bài, và chỉ gồm bài Toán đang dùng',
      seAn.size > 0 && [...seAn].every(id => toanCu.some(b => b.id === id)), (xem.data?.seAn || []).map(b => b.tenGoc));
    const luu = await nap(QL, { tep, goc: 'toan', luu: true, anCu: true });
    const sau = await kho();
    check('lưu → 200, thêm 2 bài, ẩn đúng số bài đã kể', luu.status === 200 && luu.data.soThem === 2 && luu.data.soAn === seAn.size, luu.data);
    const xepQue = sau.find(b => b.ten === 'Xếp que để trống lĩnh vực (thử)');
    check('bài để trống lĩnh vực nằm ở Toán, đang dùng', xepQue && xepQue.gocLinhVuc === 'toan' && xepQue.active, xepQue);
    check('bài Toán đã kể bị ẩn, không xoá; bài Toán ngoài danh sách vẫn dùng',
      toanCu.every(b => sau.some(x => x.id === b.id && x.active === !seAn.has(b.id))));
    check('bài Giác quan không bị đụng', sau.filter(b => b.gocLinhVuc === 'giac-quan' && b.active).length === giacQuanCu);
    check('không dòng nào bị xoá: số bài = trước + 2', dem('SELECT COUNT(*) AS n FROM kehoachbe_baihoc') === soDong + 2);
    check('nhật ký nạp ghi khối Toán',
      dem(`SELECT COUNT(*) AS n FROM audit_log WHERE action = 'kehoachbe-nap-bai' AND detail LIKE '%"goc":"toan"%'`) === 1);
  }

  // =========================================================================
  console.log('\n[4] Đường cũ không đổi; quyền');
  {
    const tep = tepExcel([COT,
      ['', '', '', 'Bài thiếu lĩnh vực (thử)', ''],
      ['Giác quan', '', '', 'Hộp âm thanh (thử)', ''],
    ]);
    const cu = await nap(QL, { tep });
    const chan = (cu.data?.canhBao || []).filter(c => c.chan);
    check('không có khối: hàng để trống lĩnh vực vẫn bị chặn như cũ',
      cu.status === 200 && chan.length === 1 && chan[0].hang === 2 && /chưa ghi lĩnh vực/.test(chan[0].loi), cu.data?.canhBao);
    check('không có khối: hàng Giác quan được nhận', (cu.data?.dong || []).some(d => d.ten === 'Hộp âm thanh (thử)' && d.gocLinhVuc === 'giac-quan'));
    const la = await nap(QL, { tep, goc: 'vu-tru' });
    check('mã khối lạ → 400', la.status === 400 && /Lĩnh vực chưa hợp lệ/.test(la.data?.error || ''), la.data);
    check('cô nạp vào khối → 403', (await nap(GV, { tep, goc: 'toan' })).status === 403);
    check('gia đình nạp vào khối → 403', (await nap(PH, { tep, goc: 'toan' })).status === 403);
  }
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
