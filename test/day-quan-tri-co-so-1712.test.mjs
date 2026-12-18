// Bài canh: QUẢN LÝ MỘT CƠ SỞ chỉ thấy và gỡ máy đẩy của người thuộc cơ sở mình,
// và KHÔNG đổi được khoá thông báo của cả trường (L27, chủ dự án quyết 17/12,
// sửa ở Đ289).
//
// Chạy bằng:  TEST_PORT=8433 node test/day-quan-tri-co-so-1712.test.mjs
//
// Trước Đ289 `routes/push.js` chỉ hỏi CHỨC VỤ, không hỏi cơ sở: quản lý cơ sở 2
// mở được danh sách máy của cả trường (họ tên, tên đăng nhập của phụ huynh cơ
// sở 1), gỡ được máy của bất kỳ ai — kể cả hiệu trưởng — và đổi khoá VAPID làm
// mọi máy của ba cơ sở phải bật lại thông báo.
//
// Luật đã chốt:
//   • phụ huynh thuộc cơ sở nào là theo CON ĐANG HỌC (có ít nhất một con đang
//     học ở cơ sở đó);
//   • cô thuộc cơ sở của nhóm cô đang phụ trách;
//   • nhân viên văn phòng thuộc cơ sở được gán;
//   • đổi khoá cả trường chỉ hiệu trưởng hoặc quản trị toàn trường.
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('day-quan-tri-co-so-1712');
sinhDuLieu(DIR);
const mkHT = taoQuanTri(DIR, 'Hiệu Trưởng Đ', 'ht_1712');
const mkQL1 = taoQuanTri(DIR, 'Quản Lý Một', 'ql1_1712');
const mkQL2 = taoQuanTri(DIR, 'Quản Lý Hai', 'ql2_1712');
const mkKT2 = taoQuanTri(DIR, 'Kế Toán Hai', 'kt2_1712');
daDoiMatKhau(DIR, 'ht_1712', 'ql1_1712', 'ql2_1712', 'kt2_1712');
datChucVu(DIR, 'ht_1712', 'hieu-truong');
datChucVu(DIR, 'ql1_1712', 'quanly-coso');
khoaVaoCoSo(DIR, 'ql1_1712', 'cs1');
datChucVu(DIR, 'ql2_1712', 'quanly-coso');
khoaVaoCoSo(DIR, 'ql2_1712', 'cs2');
datChucVu(DIR, 'kt2_1712', 'ketoan');
khoaVaoCoSo(DIR, 'kt2_1712', 'cs2');

const CSDL = path.join(DIR, 'school.db');
function chay(fn) {
  const c = new Database(CSDL);
  try { return fn(c); } finally { c.close(); }
}

// Bối cảnh cơ sở 2 (dữ liệu mẫu chỉ có bé ở cơ sở 1):
//   s11 (con p9) chuyển sang Mầm 1 (cơ sở 2)      → p9 thuộc cơ sở 2;
//   s8  (con thứ hai của p3) chuyển sang Mầm 1     → p3 thuộc CẢ HAI cơ sở;
//   s10 (con p8) ở Mầm 1 nhưng ĐÃ NGHỈ             → p8 không thuộc cơ sở 2;
//   cô t6 phụ trách Mầm 1                          → t6 thuộc cơ sở 2.
chay((c) => {
  c.prepare("UPDATE students SET classId = 'c3' WHERE id IN ('s11', 's8', 's10')").run();
  c.prepare("UPDATE students SET active = 0, leftAt = '2026-09-01' WHERE id = 's10'").run();
});
const id = (tenDangNhap) => chay(c => c.prepare('SELECT id FROM users WHERE username = ?').get(tenDangNhap).id);
const HT_ID = id('ht_1712');
const KT2_ID = id('kt2_1712');

function themDangKy(userId) {
  chay(c => c.prepare(`INSERT OR REPLACE INTO push_dang_ky (endpoint, userId, p256dh, auth, taoLuc, loiCuoi)
                       VALUES (?, ?, 'p256dh-gia', 'auth-gia', ?, '')`)
    .run(`https://fcm.googleapis.com/fcm/send/${userId}`, userId, new Date().toISOString()));
}
const soMayCua = (userId) => chay(c => c.prepare('SELECT COUNT(*) AS n FROM push_dang_ky WHERE userId = ?').get(userId).n);
const soMay = () => chay(c => c.prepare('SELECT COUNT(*) AS n FROM push_dang_ky').get().n);
const khoa = () => chay(c => (c.prepare("SELECT value FROM settings WHERE key = 'push-vapid'").get() || {}).value || null);

for (const u of ['p1', 'p3', 'p8', 'p9', 't1', 't6', KT2_ID, HT_ID]) themDangKy(u);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8433), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const ai = (ds) => (ds || []).map(x => x.userId).sort();
const bang = (a, b) => JSON.stringify(a) === JSON.stringify([...b].sort());

try {
  const HT = (await login('ht_1712', mkHT)).cookie;
  const QL1 = (await login('ql1_1712', mkQL1)).cookie;
  const QL2 = (await login('ql2_1712', mkQL2)).cookie;

  // =========================================================================
  console.log('\n[1] Danh sách máy: mỗi quản lý cơ sở chỉ thấy người của cơ sở mình');
  {
    const q2 = await req('GET', '/api/push/quan-tri', { cookie: QL2 });
    check('quản lý cơ sở 2 vẫn mở được thẻ', q2.status === 200, q2.status);
    check('quản lý cơ sở 2 thấy đúng p3, p9 (con đang học ở cơ sở 2), cô t6 và kế toán cơ sở 2',
      bang(ai(q2.data.danhSach), ['p3', 'p9', 't6', KT2_ID]), ai(q2.data.danhSach));
    check('KHÔNG thấy tên đăng nhập của phụ huynh cơ sở 1',
      !JSON.stringify(q2.data).includes('"phuhuynh"'), JSON.stringify(q2.data).slice(0, 200));

    const q1 = await req('GET', '/api/push/quan-tri', { cookie: QL1 });
    check('quản lý cơ sở 1 thấy đúng p1, p3 (có con ở cả hai cơ sở) và cô t1',
      q1.status === 200 && bang(ai(q1.data.danhSach), ['p1', 'p3', 't1']), [q1.status, ai(q1.data.danhSach)]);

    const ht = await req('GET', '/api/push/quan-tri', { cookie: HT });
    check('hiệu trưởng vẫn thấy cả trường như cũ',
      ht.status === 200 && bang(ai(ht.data.danhSach), ['p1', 'p3', 'p8', 'p9', 't1', 't6', KT2_ID, HT_ID]),
      [ht.status, ai(ht.data.danhSach)]);

    check('máy chủ nói cho màn hình biết ai đổi được khoá',
      q2.data.doiKhoaDuoc === false && q1.data.doiKhoaDuoc === false && ht.data.doiKhoaDuoc === true,
      [q2.data.doiKhoaDuoc, q1.data.doiKhoaDuoc, ht.data.doiKhoaDuoc]);
  }

  // =========================================================================
  console.log('\n[2] Gỡ máy: người ngoài cơ sở thì từ chối, bằng tiếng Việt');
  {
    for (const [ten, uid] of [['phụ huynh cơ sở 1', 'p1'], ['hiệu trưởng', HT_ID],
      ['phụ huynh có con đã nghỉ', 'p8'], ['cô cơ sở 1', 't1']]) {
      const go = await req('POST', '/api/push/quan-tri/go', { cookie: QL2, body: { userId: uid } });
      check(`quản lý cơ sở 2 KHÔNG gỡ được máy của ${ten} (403)`, go.status === 403, [go.status, go.data]);
      check(`  câu từ chối tiếng Việt, nói rõ vì sao (${ten})`,
        /cơ sở/.test(go.data?.error || '') && !/[A-Za-z]+Id|undefined/.test(go.data?.error || ''), go.data?.error);
      check(`  máy của ${ten} còn nguyên`, soMayCua(uid) === 1, soMayCua(uid));
    }

    const go9 = await req('POST', '/api/push/quan-tri/go', { cookie: QL2, body: { userId: 'p9' } });
    check('quản lý cơ sở 2 VẪN gỡ được máy của phụ huynh cơ sở mình',
      go9.status === 200 && go9.data.daXoa === 1 && soMayCua('p9') === 0, [go9.status, go9.data]);
    const go6 = await req('POST', '/api/push/quan-tri/go', { cookie: QL2, body: { userId: 't6' } });
    check('…và của cô cơ sở mình', go6.status === 200 && soMayCua('t6') === 0, [go6.status, go6.data]);
    const goKt = await req('POST', '/api/push/quan-tri/go', { cookie: QL2, body: { userId: KT2_ID } });
    check('…và của nhân viên được gán cơ sở mình', goKt.status === 200 && soMayCua(KT2_ID) === 0, [goKt.status, goKt.data]);

    const go3 = await req('POST', '/api/push/quan-tri/go', { cookie: QL1, body: { userId: 'p3' } });
    check('quản lý cơ sở 1 gỡ được máy gia đình có con ở cả hai cơ sở', go3.status === 200 && soMayCua('p3') === 0,
      [go3.status, go3.data]);

    const goHt = await req('POST', '/api/push/quan-tri/go', { cookie: HT, body: { userId: 'p1' } });
    check('hiệu trưởng vẫn gỡ được máy của bất kỳ ai', goHt.status === 200 && soMayCua('p1') === 0, [goHt.status, goHt.data]);
  }

  // =========================================================================
  console.log('\n[3] Đổi khoá cả trường: chỉ hiệu trưởng / quản trị toàn trường');
  {
    await req('GET', '/api/push/khoa-cong-khai', { cookie: HT });
    const cu = khoa();
    const truoc = soMay();
    for (const [ten, cookie] of [['quản lý cơ sở 2', QL2], ['quản lý cơ sở 1', QL1]]) {
      const doi = await req('POST', '/api/push/doi-khoa', { cookie, body: { xacNhan: 'DOI KHOA' } });
      check(`${ten} KHÔNG đổi được khoá (403)`, doi.status === 403, [doi.status, doi.data]);
      check(`  câu từ chối tiếng Việt, nói đây là việc của cả trường (${ten})`,
        /hiệu trưởng/.test(doi.data?.error || ''), doi.data?.error);
    }
    check('khoá chưa đổi và không máy nào bị dọn', khoa() === cu && soMay() === truoc, [soMay(), truoc]);

    const ok = await req('POST', '/api/push/doi-khoa', { cookie: HT, body: { xacNhan: 'DOI KHOA' } });
    if (ok.status === 200) {
      check('hiệu trưởng vẫn đổi được khoá', ok.data.ok === true && khoa() !== cu, ok.data);
    } else {
      check('máy chưa cài web-push thì hiệu trưởng nhận 503 (không phải 403)', ok.status === 503, [ok.status, ok.data]);
    }
  }
} finally {
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
}

tongKet('Quản trị đường đẩy theo cơ sở (L27, Đ289)');
