// Bài canh LỊCH DỰ KIẾN CAMBRIDGE — tuần đã gửi MỘT PHẦN (Đ289, lỗi cambridge-hanhtrinh-2).
//
// Chạy bằng:  node test/cambridge-gui-not-1712.test.mjs   (TEST_PORT tuỳ chọn)
//
// 17:30 thứ Sáu việc hẹn giờ tự gửi tuần sau cho nhóm Lá 1 khi văn phòng mới
// nạp Weekly Plan (Letter định nạp sáng thứ Bảy): tuần ấy được đánh dấu "Đã
// gửi". Thứ Bảy nạp Letter thì dòng "Thiếu mẫu … Letter for Parent" biến mất,
// nhưng tới lượt tự gửi kế tiếp Letter mới đi (U21 — xem
// test/cambridge-tu-gui-not-1712.test.mjs). Trong lúc ấy màn Lịch dự kiến phải
// nói ra phần đã có mẫu mà chưa gửi (`chuaGui`), để văn phòng bấm "Gửi ngay"
// nếu không muốn chờ; gửi xong thì thôi nói.
//
// Ngày cố định, giả giờ bằng CASA_GIO_THU: mọi lời gọi chạy trong tiến trình
// con (cùng cách test/cambridge-lich-du-kien.test.mjs), nạp đúng lib/hen-gio.js
// và một nguồn lịch block giả đăng ký dưới tên phân hệ `kehoachbe`.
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

const DIR = thuMucTam('cambridge-gui-not-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['cambridge', 'kehoachbe']);
taoQuanTri(DIR, 'Hiệu Trưởng GN', 'gn_qt');
datChucVu(DIR, 'gn_qt', 'hieu-truong');
// Bật máy chủ một lần để phân hệ dựng bảng của nó trên cơ sở dữ liệu này.
await (await dungMayChu({ port: Number(process.env.TEST_PORT || 8405), dir: DIR, env: { HEN_GIO_PHUT: '0' } })).dung();

// Lá 1 (c2): Block 2 từ thứ Hai 07/12 → tuần 21/12 là Block 2 · Tuần 3, 28/12 là Tuần 4.
const LICH = { c2: [{ soBlock: 2, tuNgay: '2026-12-07', denNgay: '2027-01-29' }] };
const LUA = { s2: '5-6', s7: '5-6', s8: '4-5' };
function chay(gio, goi = null) {
  const out = execFileSync('node', ['-e', MA_CON], {
    cwd: GOC, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, DATA_DIR: DIR, CASA_GIO_THU: gio, HEN_GIO_PHUT: '0',
      LDK_LICH: JSON.stringify(LICH), LDK_LUA: JSON.stringify(LUA), LDK_GOI: JSON.stringify(goi) },
  });
  return JSON.parse(out.trim().split('\n').pop());
}
const goi = (khoa, x = {}) => ({ ten: 'gn_qt', khoa, ...x });
const themMau = (gio, loai, lua, soTuan) => chay(gio, goi('POST /api/cambridge/kho-mau', { body: {
  loai, lua, soBlock: 2, soTuan, mon: [{ ten: 'Talk Time', chuDe: `Gió ${soTuan}`, hocGi: `Thổi chong chóng ${lua}.`, oNha: '• Thả diều.' }],
} })).ma;
const doc = (sql, ...a) => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true, fileMustExist: true });
  try { return c.prepare(sql).all(...a); } finally { c.close(); }
};
const baiTuMau = (thuHai) => doc('SELECT loai, lua FROM cambridge_bai_tu_mau WHERE classId = ? AND thuHai = ? ORDER BY loai, lua', 'c2', thuHai)
  .map(r => `${r.loai}/${r.lua}`).join(',');
const xemTuan = (gio, thuHai) => {
  const r = chay(gio, goi('GET /api/cambridge/lich-du-kien', { query: { tu: '2026-12-21', den: '2026-12-28' } }));
  return { ma: r.ma, o: (r.data?.nhom || []).find(n => n.classId === 'c2')?.tuan?.find(x => x.thuHai === thuHai) };
};

try {
  const nap = [themMau('2026-12-17T09:00', 'cambridge', '4-5', 3), themMau('2026-12-17T09:00', 'cambridge', '5-6', 3),
    themMau('2026-12-17T09:00', 'cambridge', '4-5', 4)];
  check('đối chứng — nạp được Weekly Plan EY2, EY3 Tuần 3 và EY2 Tuần 4 (chưa có Letter)', nap.every(m => m === 201), nap);

  // =========================================================================
  console.log('\n[1] Thứ Sáu 18/12 17:31 — tự gửi tuần 21/12 khi mới có Weekly Plan');
  chay('2026-12-18T17:31');
  check('Lá 1 tuần 21/12 nhận đúng hai Weekly Plan', baiTuMau('2026-12-21') === 'cambridge/4-5,cambridge/5-6', baiTuMau('2026-12-21'));
  {
    const { ma, o } = xemTuan('2026-12-18T17:40', '2026-12-21');
    check('Lịch dự kiến: tuần 21/12 đã gửi, còn ghi thiếu mẫu Letter EY2 và EY3',
      ma === 200 && o?.trangThai === 'da-gui' && (o?.thieu || []).length === 2, o);
    check('… mẫu còn thiếu thì chưa tính là "chưa gửi" (đã có dòng "Thiếu mẫu")', JSON.stringify(o?.chuaGui) === '[]', o?.chuaGui);
  }

  // =========================================================================
  console.log('\n[2] Thứ Bảy 19/12 — văn phòng nạp nốt Letter EY2, EY3');
  const napLetter = [themMau('2026-12-19T08:00', 'thu-phu-huynh', '4-5', 3), themMau('2026-12-19T08:00', 'thu-phu-huynh', '5-6', 3)];
  check('đối chứng — nạp được hai Letter', napLetter.every(m => m === 201), napLetter);
  check('đối chứng — trước lượt tự gửi kế tiếp, Letter chưa tới gia đình', baiTuMau('2026-12-21') === 'cambridge/4-5,cambridge/5-6', baiTuMau('2026-12-21'));
  {
    const { o } = xemTuan('2026-12-19T18:00', '2026-12-21');
    check('dòng "Thiếu mẫu" đã hết (mẫu đã có)', (o?.thieu || []).length === 0, o?.thieu);
    check('Lịch dự kiến nói rõ còn phần CHƯA GỬI: Letter for Parent EY2 và EY3',
      JSON.stringify(o?.chuaGui) === JSON.stringify(['Letter for Parent · EY2', 'Letter for Parent · EY3']), o);
    const { o: o28 } = xemTuan('2026-12-19T18:00', '2026-12-28');
    check('tuần chưa tới giờ gửi (28/12, đã có mẫu Weekly Plan EY2) không bị ghi "chưa gửi"',
      o28?.trangThai === 'mac-dinh' && JSON.stringify(o28?.chuaGui) === '[]', o28);
  }

  // =========================================================================
  console.log('\n[3] Văn phòng bấm "Gửi ngay" — gửi nốt, màn thôi nhắc');
  {
    const g = chay('2026-12-19T18:05', goi('POST /api/cambridge/lich-du-kien/gui-ngay', { body: { classIds: ['c2'], thuHai: '2026-12-21' } }));
    check('"Gửi ngay" tạo đúng hai Letter còn lại', g.ma === 200 && g.data?.nhom?.[0]?.taoMoi === 2, g.data);
    check('Lá 1 tuần 21/12 đủ bốn bài',
      baiTuMau('2026-12-21') === 'cambridge/4-5,cambridge/5-6,thu-phu-huynh/4-5,thu-phu-huynh/5-6', baiTuMau('2026-12-21'));
    const { o } = xemTuan('2026-12-19T18:10', '2026-12-21');
    check('Lịch dự kiến: không còn phần chưa gửi', o?.trangThai === 'da-gui' && JSON.stringify(o?.chuaGui) === '[]', o);
  }
} finally {
  donThuMucTam(DIR);
}

tongKet('Cambridge — tuần gửi một phần');
