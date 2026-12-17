// Bài canh CAMBRIDGE — việc hẹn giờ TỰ GỬI NỐT phần nạp sau của tuần đã gửi
// một phần (Đ289 U21, lỗi cambridge-hanhtrinh-2 vế a).
//
// Chạy bằng:  node test/cambridge-tu-gui-not-1712.test.mjs   (TEST_PORT tuỳ chọn)
//
// 17:30 thứ Sáu tự gửi tuần sau khi văn phòng mới nạp Weekly Plan; sáng thứ
// Bảy nạp Letter for Parent. Trước đây việc hẹn giờ bỏ qua mọi tuần đã có dấu
// "đã gửi", nên Letter không bao giờ tự đi. Chủ dự án chốt: lượt tự gửi sau gửi
// NỐT phần mới có mẫu, miễn tuần chưa qua; không gửi lại phần đã gửi; tuần
// "bỏ qua" không gửi.
//
// Giả giờ bằng CASA_GIO_THU, cùng cách test/cambridge-gui-not-1712.test.mjs.
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, datChucVu, batPhanHe,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();

const MA_CON = `
const G = process.cwd();
const db = require(G + '/lib/db.js');
const modules = require(G + '/lib/modules.js');
modules.napMoRong();
const LICH = JSON.parse(process.env.LDK_LICH);
const LUA = JSON.parse(process.env.LDK_LUA || '{}');
require(G + '/lib/lich-block.js').dangKy('kehoachbe', { lichNhom: (id) => LICH[id] || [], luaCuaBe: (id) => LUA[id] });
const henGio = require(G + '/lib/hen-gio.js');
const tay = new Map();
const app = {};
for (const m of ['get', 'post', 'put', 'delete']) app[m] = (d, ...f) => tay.set(m.toUpperCase() + ' ' + d, f[f.length - 1]);
require(G + '/modules/cambridge/routes.js')(app, { db, modules });
const goi = JSON.parse(process.env.LDK_GOI || 'null');
let ra;
if (goi) {
  let ma = 200; let data = null;
  const res = { status(n) { ma = n; return res; }, json(o) { data = o; return res; } };
  const u = db.first('users', 'SELECT id FROM users WHERE username = ?', [goi.ten]);
  tay.get(goi.khoa)({ user: db.findUser(u.id), query: goi.query || {}, params: goi.params || {}, body: goi.body || {} }, res);
  ra = { ma, data };
} else ra = henGio.chay();
process.stdout.write('\\n' + JSON.stringify(ra));
`;

const DIR = thuMucTam('cambridge-tu-gui-not-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['cambridge', 'kehoachbe']);
taoQuanTri(DIR, 'Hiệu Trưởng TGN', 'tgn_qt');
datChucVu(DIR, 'tgn_qt', 'hieu-truong');
// Bật máy chủ một lần để phân hệ dựng bảng của nó trên cơ sở dữ liệu này.
await (await dungMayChu({ port: Number(process.env.TEST_PORT || 8445), dir: DIR, env: { HEN_GIO_PHUT: '0' } })).dung();

// Lá 1 (c2): Block 2 từ thứ Hai 07/12 → 14/12 là Tuần 2, 21/12 Tuần 3, 28/12 Tuần 4.
const LICH = { c2: [{ soBlock: 2, tuNgay: '2026-12-07', denNgay: '2027-01-29' }] };
const LUA = { s2: '5-6', s7: '5-6', s8: '4-5' };
const BE = ['s2', 's7', 's8'];
function chay(gio, goi = null) {
  const out = execFileSync('node', ['-e', MA_CON], {
    cwd: GOC, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, DATA_DIR: DIR, CASA_GIO_THU: gio, HEN_GIO_PHUT: '0',
      LDK_LICH: JSON.stringify(LICH), LDK_LUA: JSON.stringify(LUA), LDK_GOI: JSON.stringify(goi) },
  });
  return JSON.parse(out.trim().split('\n').pop());
}
const goi = (khoa, x = {}) => ({ ten: 'tgn_qt', khoa, ...x });
const themMau = (gio, loai, lua, soTuan) => chay(gio, goi('POST /api/cambridge/kho-mau', { body: {
  loai, lua, soBlock: 2, soTuan, mon: [{ ten: 'Talk Time', chuDe: `Mưa ${soTuan}`, hocGi: `Nghe tiếng mưa ${lua}.`, oNha: '• Gấp thuyền giấy.' }],
} })).ma;
const doc = (sql, ...a) => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true, fileMustExist: true });
  try { return c.prepare(sql).all(...a); } finally { c.close(); }
};
const baiTuMau = (thuHai) => doc('SELECT loai, lua FROM cambridge_bai_tu_mau WHERE classId = ? AND thuHai = ? ORDER BY loai, lua', 'c2', thuHai)
  .map(r => `${r.loai}/${r.lua}`).join(',');
const soBaiNhom = (thuHai, loai) => doc('SELECT COUNT(*) AS n FROM cambridge_bai WHERE classId = ? AND tuan = ? AND loai = ?',
  'c2', thuHai, loai)[0].n;
const tinCua = (studentId) => doc(
  "SELECT tieuDe FROM thongbao_be WHERE studentId = ? AND loai = 'cambridge' AND tieuDe LIKE 'Cambridge tuần từ%' ORDER BY rowid",
  studentId).map(r => r.tieuDe);
const xemTuan = (gio, thuHai) => {
  const r = chay(gio, goi('GET /api/cambridge/lich-du-kien', { query: { tu: '2026-12-14', den: '2026-12-28' } }));
  return (r.data?.nhom || []).find(n => n.classId === 'c2')?.tuan?.find(x => x.thuHai === thuHai);
};

try {
  const nap = [
    themMau('2026-12-10T09:00', 'cambridge', '4-5', 2),
    themMau('2026-12-17T09:00', 'cambridge', '4-5', 3), themMau('2026-12-17T09:00', 'cambridge', '5-6', 3),
    themMau('2026-12-17T09:00', 'cambridge', '4-5', 4),
  ];
  check('đối chứng — nạp được Weekly Plan EY2 Tuần 2, EY2 + EY3 Tuần 3, EY2 Tuần 4', nap.every(m => m === 201), nap);
  chay('2026-12-11T17:31');
  check('đối chứng — thứ Sáu 11/12 tự gửi tuần 14/12: chỉ Weekly Plan EY2', baiTuMau('2026-12-14') === 'cambridge/4-5', baiTuMau('2026-12-14'));
  const hen = chay('2026-12-17T09:05', goi('PUT /api/cambridge/lich-du-kien/hen', { body: { classIds: ['c2'], thuHai: '2026-12-28', boQua: true } }));
  check('đối chứng — văn phòng chọn "bỏ qua" tuần 28/12', hen.ma === 200 && hen.data?.daLuu === 1, hen);

  // =========================================================================
  console.log('\n[1] Thứ Sáu 18/12 17:31 — tự gửi tuần 21/12 khi mới có Weekly Plan');
  chay('2026-12-18T17:31');
  check('Lá 1 tuần 21/12 nhận đúng hai Weekly Plan', baiTuMau('2026-12-21') === 'cambridge/4-5,cambridge/5-6', baiTuMau('2026-12-21'));
  const tinTruoc = Object.fromEntries(BE.map(s => [s, tinCua(s).length]));
  check('đối chứng — mỗi bé Lá 1 đã có tin Weekly Plan tuần 21/12',
    BE.every(s => tinCua(s).some(t => t.startsWith('Cambridge tuần từ 21/12') && t.includes('Weekly Plan'))), tinTruoc);

  // =========================================================================
  console.log('\n[2] Thứ Bảy 19/12 — nạp nốt Letter EY2, EY3; lượt tự gửi kế tiếp gửi nốt');
  const napLetter = [themMau('2026-12-19T08:00', 'thu-phu-huynh', '4-5', 3), themMau('2026-12-19T08:00', 'thu-phu-huynh', '5-6', 3)];
  check('đối chứng — nạp được hai Letter', napLetter.every(m => m === 201), napLetter);
  {
    const o = xemTuan('2026-12-19T08:00', '2026-12-21');
    check('đối chứng — trước lượt tự gửi, Lịch dự kiến báo Letter EY2, EY3 chưa gửi',
      JSON.stringify(o?.chuaGui) === JSON.stringify(['Letter for Parent · EY2', 'Letter for Parent · EY3']), o?.chuaGui);
  }
  const ra = chay('2026-12-19T08:01');
  check('lượt tự gửi 08:01 thứ Bảy gửi nốt hai Letter cho tuần 21/12',
    baiTuMau('2026-12-21') === 'cambridge/4-5,cambridge/5-6,thu-phu-huynh/4-5,thu-phu-huynh/5-6', { bai: baiTuMau('2026-12-21'), ra });
  check('Weekly Plan không nhân đôi (vẫn đúng 2 bài), Letter đúng 2 bài',
    soBaiNhom('2026-12-21', 'cambridge') === 2 && soBaiNhom('2026-12-21', 'thu-phu-huynh') === 2,
    { wp: soBaiNhom('2026-12-21', 'cambridge'), letter: soBaiNhom('2026-12-21', 'thu-phu-huynh') });
  {
    const moi = Object.fromEntries(BE.map(s => [s, tinCua(s).slice(tinTruoc[s])]));
    check('mỗi bé Lá 1 nhận ĐÚNG MỘT tin mới, nói Letter for Parent, không nhắc lại Weekly Plan',
      BE.every(s => moi[s].length === 1 && moi[s][0] === 'Cambridge tuần từ 21/12: Letter for Parent'), moi);
    const ph = chay('2026-12-19T08:05', { ten: 'phuhuynh', khoa: 'GET /api/cambridge', query: { loai: 'thu-phu-huynh' } });
    const ds = ph.data?.bai || [];
    check('mẹ của bé s2 (EY3) đọc được Letter EY3 tuần 21/12',
      ph.ma === 200 && ds.some(b => String(b.tieuDe || '').startsWith('Letter for Parent · EY3 · Block 2 · Tuần 3')),
      { ma: ph.ma, tieuDe: ds.map(b => b.tieuDe) });
    const o = xemTuan('2026-12-19T08:10', '2026-12-21');
    check('Lịch dự kiến tuần 21/12: đã gửi, hết thiếu mẫu, hết "chưa gửi"',
      o?.trangThai === 'da-gui' && (o?.thieu || []).length === 0 && JSON.stringify(o?.chuaGui) === '[]', o);
  }
  chay('2026-12-19T08:02');
  chay('2026-12-19T17:31');
  check('chạy lại nhiều lượt: không bài trùng, không tin trùng',
    soBaiNhom('2026-12-21', 'cambridge') === 2 && soBaiNhom('2026-12-21', 'thu-phu-huynh') === 2
      && BE.every(s => tinCua(s).length === tinTruoc[s] + 1),
    BE.map(s => tinCua(s).length));

  // =========================================================================
  console.log('\n[2b] Tuần xa (04/01) có giờ hẹn riêng đã tới, gửi một phần → cũng gửi nốt');
  {
    const wp5 = themMau('2026-12-19T09:00', 'cambridge', '4-5', 5);
    const h = chay('2026-12-19T09:05', goi('PUT /api/cambridge/lich-du-kien/hen',
      { body: { classIds: ['c2'], thuHai: '2027-01-04', henLuc: '2026-12-19T10:00' } }));
    check('đối chứng — nạp Weekly Plan EY2 Tuần 5, hẹn gửi tuần 04/01 lúc 10:00 ngày 19/12', wp5 === 201 && h.ma === 200 && h.data?.daLuu === 1, h);
    chay('2026-12-19T10:01');
    check('đối chứng — 10:01 gửi Weekly Plan EY2 tuần 04/01', baiTuMau('2027-01-04') === 'cambridge/4-5', baiTuMau('2027-01-04'));
    check('đối chứng — nạp Letter EY2 Tuần 5', themMau('2026-12-19T11:00', 'thu-phu-huynh', '4-5', 5) === 201);
    chay('2026-12-19T11:01');
    check('lượt kế tiếp gửi nốt Letter EY2 cho tuần xa 04/01, không nhân đôi Weekly Plan',
      baiTuMau('2027-01-04') === 'cambridge/4-5,thu-phu-huynh/4-5' && soBaiNhom('2027-01-04', 'cambridge') === 1, baiTuMau('2027-01-04'));
  }

  // =========================================================================
  console.log('\n[3] Tuần "bỏ qua" (28/12) không gửi');
  chay('2026-12-25T17:31');
  chay('2026-12-28T08:01');
  check('tuần 28/12 đã chọn bỏ qua: không bài nào dù đã có mẫu Weekly Plan EY2 Tuần 4', baiTuMau('2026-12-28') === '', baiTuMau('2026-12-28'));

  // =========================================================================
  console.log('\n[4] Tuần đã qua (14/12) không gửi nốt');
  check('đối chứng — nạp Letter EY2 Tuần 2 sau khi tuần 14/12 đã qua', themMau('2026-12-21T08:00', 'thu-phu-huynh', '4-5', 2) === 201);
  chay('2026-12-21T08:01');
  check('tuần 14/12 vẫn chỉ có Weekly Plan EY2 — không gửi Letter cho tuần đã qua',
    baiTuMau('2026-12-14') === 'cambridge/4-5', baiTuMau('2026-12-14'));
} finally {
  donThuMucTam(DIR);
}

tongKet('Cambridge — tự gửi nốt phần nạp sau');
