// Bài canh máy chủ — "MÃ BỘ DỮ LIỆU": LÀM LẠI DỮ LIỆU THÌ BÀI CŨ TRONG MÁY
// KHÔNG ĐƯỢC LÊN NHẦM NGƯỜI, NHẦM BÉ (Đ289 U19).
//
// Chạy bằng:  node test/bo-du-lieu-lam-lai-1712.test.mjs
//
// Mã tài khoản, mã bé, mã nhóm của dữ liệu mẫu đánh tuần tự (t1, s6, c1…).
// Nhà trường xoá dữ liệu làm lại từ đầu thì mã được đánh lại từ đầu: cùng mã
// `t1` giờ là một người khác, `s6` là một bé khác. Hàng chờ Ghi nhanh trong
// điện thoại lưu kèm `nguoiGhi` — nên nếu máy còn bài chưa gửi lúc làm lại,
// người được cấp lại đúng mã ấy đăng nhập là bài tự lên DƯỚI TÊN NGƯỜI ĐÓ,
// GẮN VÀO BÉ MỚI cùng mã.
//
// Mã bộ dữ liệu là một chuỗi ngẫu nhiên nằm trong chính cơ sở dữ liệu: bộ dữ
// liệu mới thì mã mới, khôi phục bản sao lưu thì mã đi theo bản sao lưu.
//
//   [1] /api/auth/me mang `boDuLieu`.
//   [2] Khởi động lại máy chủ: mã giữ nguyên.
//   [3] Một DATA_DIR khác: mã khác.
//   [4] POST /api/thuchup: mã sai → 409, không ghi gì; đúng → 200; thiếu
//       (app đời cũ) → 200.
//   [5] Làm lại dữ liệu (`npm run seed -- --force`): mã mới.
//   [6] Sao lưu → làm lại → khôi phục bản sao lưu: mã quay về mã của bản sao.
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 8441);
const DIR = thuMucTam('bo-du-lieu-lam-lai-1712');
const DIR2 = thuMucTam('bo-du-lieu-lam-lai-1712-b');
const Database = createRequire(path.join(GOC, 'package.json'))('better-sqlite3');

const lamLai = (dir) => execSync('node data/seed.js --force', {
  cwd: GOC, stdio: 'ignore', env: { ...process.env, DATA_DIR: dir, CASA_SEED_PHAN_HE: '0' },
});
const chay = (script, dir) => spawnSync('node', [path.join(GOC, 'scripts', script)],
  { cwd: GOC, encoding: 'utf8', env: { ...process.env, DATA_DIR: dir } });
const banGhi = (dir) => {
  const c = new Database(path.join(dir, 'school.db'), { readonly: true });
  try { return c.prepare('SELECT id, studentId, byTeacherId FROM thuchup_ghinhanh').all(); }
  finally { c.close(); }
};

async function maCua(port, dir) {
  const sv = await dungMayChu({ port, dir });
  try {
    const req = taoReq(sv.BASE);
    const co = await taoLogin(req)('giaovien', '123456');
    const me = await req('GET', '/api/auth/me', { cookie: co.cookie });
    return me.data?.user?.boDuLieu;
  } finally { await sv.dungHan(); }
}

let sv = null;
try {
  sinhDuLieu(DIR);
  batPhanHe(DIR, ['thuchup']);
  sv = await dungMayChu({ port: PORT, dir: DIR });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);

  console.log('\n[1] /api/auth/me mang mã bộ dữ liệu');
  const co = (await login('giaovien', '123456')).cookie;
  const me = await req('GET', '/api/auth/me', { cookie: co });
  const MA = me.data?.user?.boDuLieu;
  check('/api/auth/me có user.boDuLieu là chuỗi ngẫu nhiên 24 ký tự', /^[0-9a-f]{24}$/.test(MA || ''), me.data?.user);
  const me2 = await req('GET', '/api/auth/me', { cookie: co });
  check('hỏi lại lần nữa vẫn đúng mã ấy', me2.data?.user?.boDuLieu === MA, me2.data?.user?.boDuLieu);
  const ph = (await login('phuhuynh', '123456')).cookie;
  const meph = await req('GET', '/api/auth/me', { cookie: ph });
  check('tài khoản gia đình cũng nhận đúng mã của bộ dữ liệu', meph.data?.user?.boDuLieu === MA, meph.data?.user);
  check('các trường cũ của gói vẫn còn (id, students)',
    me.data?.user?.id === 't1' && Array.isArray(me.data?.students), me.data?.user?.id);

  console.log('\n[4] POST /api/thuchup đối chiếu mã bộ dữ liệu');
  const id = `bdl-${Date.now()}`;
  const rSai = await req('POST', '/api/thuchup', { cookie: co, body: {
    id: `${id}-sai`, studentId: 's6', note: 'bài từ bộ dữ liệu cũ', nguoiGhi: 't1',
    boDuLieu: 'aaaaaaaaaaaaaaaaaaaaaaaa', giay: 5,
  } });
  check('mã bộ dữ liệu khác → 409', rSai.status === 409, rSai);
  check('lời từ chối tiếng Việt nói về việc làm lại dữ liệu, không lộ mã',
    /làm lại dữ liệu/.test(rSai.data?.error || '') && !/aaaa|[0-9a-f]{24}/.test(rSai.data?.error || ''), rSai.data);
  check('và KHÔNG ghi gì vào máy chủ', !banGhi(DIR).some(r => r.id === `${id}-sai`), banGhi(DIR));
  const rDung = await req('POST', '/api/thuchup', { cookie: co, body: {
    id: `${id}-dung`, studentId: 's6', note: 'bài đúng bộ dữ liệu', nguoiGhi: 't1', boDuLieu: MA, giay: 5,
  } });
  check('mã đúng → 200, đúng tên cô', rDung.status === 200 && rDung.data?.byTeacherId === 't1', rDung);
  const rThieu = await req('POST', '/api/thuchup', { cookie: co, body: {
    id: `${id}-thieu`, studentId: 's6', note: 'app đời cũ không gửi mã', giay: 5,
  } });
  check('không gửi mã (app đời cũ) → 200 như trước', rThieu.status === 200 && rThieu.data?.byTeacherId === 't1', rThieu);

  console.log('\n[2] Khởi động lại máy chủ: mã giữ nguyên');
  await sv.khoiDongLai();
  const co2 = (await login('giaovien', '123456')).cookie;
  const sauKhoiDong = (await req('GET', '/api/auth/me', { cookie: co2 })).data?.user?.boDuLieu;
  check('cùng thư mục dữ liệu, khởi động lại vẫn đúng mã cũ', !!MA && sauKhoiDong === MA, [sauKhoiDong, MA]);
  await sv.dungHan();
  sv = null;

  console.log('\n[3] Một thư mục dữ liệu khác: mã khác');
  sinhDuLieu(DIR2);
  const MA2 = await maCua(PORT, DIR2);
  check('bộ dữ liệu thứ hai có mã của riêng nó', /^[0-9a-f]{24}$/.test(MA2 || '') && MA2 !== MA, [MA, MA2]);

  console.log('\n[6a] Sao lưu bộ dữ liệu đang có');
  const sl = chay('backup.js', DIR);
  check('sao lưu chạy xong', sl.status === 0, (sl.stdout + sl.stderr).slice(0, 300));

  console.log('\n[5] Làm lại dữ liệu từ đầu (seed --force): mã mới');
  lamLai(DIR);
  const MA3 = await maCua(PORT, DIR);
  check('làm lại dữ liệu xong thì mã đổi', /^[0-9a-f]{24}$/.test(MA3 || '') && MA3 !== MA, [MA, MA3]);

  console.log('\n[6b] Khôi phục bản sao lưu: mã đi theo bản sao lưu');
  const kp = chay('restore.js', DIR);
  check('khôi phục chạy xong', kp.status === 0, (kp.stdout + kp.stderr).slice(0, 400));
  const MA4 = await maCua(PORT, DIR);
  check('sau khôi phục, mã quay về đúng mã của bản sao lưu', !!MA && MA4 === MA, [MA, MA4]);
} finally {
  if (sv) sv.dung();
  donThuMucTam(DIR);
  donThuMucTam(DIR2);
}

tongKet();
