// Gỡ ảnh "con tới lớp" và giờ "con đã về" (Đ289, nhóm U06).
//
// Chạy bằng:  node test/go-anh-va-gio-ra-1712.test.mjs
//
// HAI LỖI CÓ THẬT, tái hiện trên máy chủ thật lúc 10:21 sáng thứ Năm:
//
// [1] mot-ngay-cua-be-1 — Bé chưa có dòng điểm danh, cô chụp nhầm ảnh "con
//     tới lớp" cho bé ấy (đúng ra là bé khác) rồi bấm gỡ. Máy chủ chỉ gỡ ảnh:
//     dòng "có mặt 10:21" do chính tấm ảnh sinh ra ở nguyên, gia đình vẫn giữ
//     tin "đã tới lớp", bé rơi khỏi danh sách văn phòng cần gọi xác nhận.
//     LUẬT:
//       - gỡ ảnh thì tin "đã tới lớp" của tấm ảnh ấy lặn khỏi chuông gia đình
//         (tấm ảnh tin hứa "bấm để xem" không còn nữa);
//       - cô nói rõ bé chưa tới (`boCoMat=1`) thì dòng có mặt bỏ đi: bé về
//         "chưa điểm danh", quay lại danh sách cần gọi, gia đình không thấy
//         "có mặt" nữa; nhật ký giữ lại dòng vừa bỏ;
//       - không nói gì (app đời cũ) thì dòng ở nguyên như trước;
//       - bé đã ra về (có giờ ra) thì dòng không bị bỏ dù có `boCoMat=1`;
//       - chụp lại sau khi gỡ thì gia đình nhận tin mới bình thường.
//
// [4] mot-ngay-cua-be-4 — "Con đã về" nhận giờ hỏng (99:99) và giờ chưa tới
//     (23:59 lúc mới 10:21), rồi báo gia đình đúng giờ ấy. LUẬT giống đường
//     sửa giờ tới lớp (Đ254): giờ gõ hỏng và giờ chưa tới bị từ chối, không
//     ghi sổ, không lưu ảnh, không báo gia đình. Lệch đồng hồ điện thoại vài
//     phút vẫn nhận.
import path from 'node:path';
import fs from 'node:fs';
import Database from 'better-sqlite3';

const GIO_THU = '2026-12-17T10:21';
process.env.CASA_GIO_THU = GIO_THU;
const {
  thuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin, HOM_NAY,
} = await import('./_chung.mjs');

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('go-anh-va-gio-ra-1712');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
const NGAY = HOM_NAY();
const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function csdl(viec) {
  const c = new Database(CSDL);
  try { return viec(c); } finally { c.close(); }
}
// Hôm nay nhóm c1 chưa ai chấm, chưa ai có ảnh.
csdl((c) => {
  c.prepare("DELETE FROM attendance WHERE date = ? AND studentId IN (SELECT id FROM students WHERE classId = 'c1')").run(NGAY);
  c.prepare('DELETE FROM attendance_photo WHERE date = ?').run(NGAY);
});
const phCua = (studentId) => csdl(c => c.prepare(
  `SELECT u.username FROM student_parents sp JOIN users u ON u.id = sp.parentId
    WHERE sp.studentId = ? ORDER BY u.username LIMIT 1`).get(studentId).username);
const dongCua = (studentId) => csdl(c =>
  c.prepare('SELECT * FROM attendance WHERE studentId = ? AND date = ?').get(studentId, NGAY));
const soTepAnh = () => (fs.existsSync(path.join(DIR, 'uploads')) ? fs.readdirSync(path.join(DIR, 'uploads')).length : 0);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8411), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

try {
  const co = (await login('giaovien', '123456')).cookie;
  check('đăng nhập được giaovien', !!co);
  const PH3 = phCua('s3');
  const ph3 = (await login(PH3, '123456')).cookie;
  check(`đăng nhập được phụ huynh của s3 (${PH3})`, !!ph3);

  const chupToiLop = (studentId) => req('POST', '/api/attendance/anh',
    { cookie: co, body: { studentId, date: NGAY, anh: ANH, yDinh: 'toi-lop' } });
  const goAnh = (studentId, them = '') => req('DELETE',
    `/api/attendance/anh?studentId=${studentId}&date=${NGAY}${them}`, { cookie: co });
  const raSoat = async () => ((await req('GET', '/api/attendance/ra-soat', { cookie: co })).data.danhSach || [])
    .map(x => x.studentId);
  const tinToiLop = async (ck, studentId) => ((await req('GET', '/api/notifications/rieng-be', { cookie: ck })).data || [])
    .filter(t => t.studentId === studentId && t.loai === 'toi-lop');
  const dongPhThay = async (ck, studentId) => ((await req('GET',
    `/api/attendance?studentId=${studentId}&month=${NGAY.slice(0, 7)}`, { cookie: ck })).data || [])
    .find(r => r.date === NGAY);

  // =========================================================================
  console.log('\n[1] Chụp nhầm ảnh tới lớp cho bé chưa có dòng, rồi gỡ: bé trở lại "chưa điểm danh"');
  {
    check('trước khi chụp: s3 nằm trong danh sách cần gọi', (await raSoat()).includes('s3'), await raSoat());
    const a = await chupToiLop('s3');
    check('chụp ảnh tới lớp cho s3 → 201, có mặt 10:21',
      a.status === 201 && a.data.record.status === 'present' && a.data.record.checkIn === '10:21', a.data);
    check('đối chứng: gia đình nhận tin "đã tới lớp"', (await tinToiLop(ph3, 's3')).length === 1, await tinToiLop(ph3, 's3'));
    check('đối chứng: s3 rời danh sách cần gọi', !(await raSoat()).includes('s3'));

    const g = await goAnh('s3', '&boCoMat=1');
    check('gỡ ảnh kèm "bé chưa tới lớp" → 200, báo đã bỏ có mặt', g.status === 200 && g.data.boCoMat === true, g);
    check('gỡ ảnh: không còn ảnh tới lớp', !csdl(c => c.prepare(
      'SELECT 1 FROM attendance_photo WHERE studentId = ? AND date = ?').get('s3', NGAY)));
    check('sổ: s3 không còn dòng điểm danh hôm nay', !dongCua('s3'), dongCua('s3'));
    check('gia đình không còn thấy "có mặt" hôm nay', !(await dongPhThay(ph3, 's3')), await dongPhThay(ph3, 's3'));
    check('tin "đã tới lớp" lặn khỏi chuông của gia đình', (await tinToiLop(ph3, 's3')).length === 0, await tinToiLop(ph3, 's3'));
    check('tin vẫn nằm trong bảng (không xoá dữ liệu)', csdl(c => c.prepare(
      "SELECT COUNT(*) n FROM thongbao_be WHERE studentId = 's3' AND loai = 'toi-lop'").get().n) === 1);
    check('s3 trở lại danh sách văn phòng cần gọi', (await raSoat()).includes('s3'), await raSoat());
    const vet = csdl(c => c.prepare(
      "SELECT detail FROM audit_log WHERE action = 'bo-co-mat-khi-go-anh' AND target = 's3'").get());
    check('nhật ký giữ lại dòng vừa bỏ (trạng thái, giờ vào)',
      !!vet && /present/.test(vet.detail) && /10:21/.test(vet.detail), vet);
  }

  // =========================================================================
  console.log('\n[2] Chụp lại sau khi gỡ: gia đình nhận tin mới, không bị lặn theo tin cũ');
  {
    const a = await chupToiLop('s3');
    check('chụp lại → 201, có mặt', a.status === 201 && a.data.record.status === 'present', a.data);
    check('gia đình thấy đúng một tin "đã tới lớp" (tin mới)', (await tinToiLop(ph3, 's3')).length === 1, await tinToiLop(ph3, 's3'));
  }

  // =========================================================================
  console.log('\n[3] Gỡ ảnh mà không nói bé chưa tới (app đời cũ): dòng ở nguyên, tin vẫn lặn');
  {
    const g = await goAnh('s3');
    check('gỡ ảnh → 200, không bỏ có mặt', g.status === 200 && g.data.ok && !g.data.boCoMat, g.data);
    check('dòng có mặt ở nguyên', (dongCua('s3') || {}).status === 'present', dongCua('s3'));
    check('tin "đã tới lớp" của tấm ảnh đã gỡ lặn khỏi chuông', (await tinToiLop(ph3, 's3')).length === 0, await tinToiLop(ph3, 's3'));
    check('gỡ lần nữa khi không còn ảnh → 200 như cũ', (await goAnh('s3', '&boCoMat=1')).data.daGoTruocDo === true);
    check('…và không bỏ dòng có mặt khi không có ảnh nào để gỡ', (dongCua('s3') || {}).status === 'present');
  }

  // =========================================================================
  console.log('\n[4] Bé đã ra về: "bé chưa tới" không xoá được dòng');
  {
    check('chụp ảnh tới lớp s5', (await chupToiLop('s5')).status === 201);
    const r = await req('POST', '/api/attendance/ra-ve', { cookie: co, body: { studentId: 's5', date: NGAY, gio: '10:21' } });
    check('ghi s5 ra về 10:21', r.status === 200, r.data);
    const g = await goAnh('s5', '&boCoMat=1');
    check('gỡ ảnh → 200, không bỏ có mặt', g.status === 200 && !g.data.boCoMat, g.data);
    const d = dongCua('s5') || {};
    check('dòng có mặt + giờ ra ở nguyên', d.status === 'present' && d.checkOut === '10:21', d);
  }

  // =========================================================================
  console.log('\n[5] "Con đã về": giờ gõ hỏng và giờ chưa tới bị từ chối');
  {
    check('chấm s4 có mặt', (await req('POST', '/api/attendance/mark',
      { cookie: co, body: { studentId: 's4', date: NGAY, status: 'present' } })).status === 200);
    const PH4 = phCua('s4');
    const ph4 = (await login(PH4, '123456')).cookie;
    const tinVe = async () => ((await req('GET', '/api/notifications/rieng-be', { cookie: ph4 })).data || [])
      .filter(t => t.studentId === 's4' && /đón về/.test(t.title));
    const raVe = (than) => req('POST', '/api/attendance/ra-ve', { cookie: co, body: { studentId: 's4', date: NGAY, ...than } });
    const tepTruoc = soTepAnh();

    for (const gio of ['99:99', '24:00', '10:60', '9:30', 'abc']) {
      const r = await raVe({ gio });
      check(`giờ hỏng "${gio}" → 400, câu tiếng Việt`, r.status === 400 && /Giờ ra về/.test(r.data.error || ''), r);
    }
    check('…sổ chưa ghi giờ ra', !(dongCua('s4') || {}).checkOut, dongCua('s4'));

    const r1 = await raVe({ gio: '23:59', anh: ANH });
    check('giờ chưa tới 23:59 (lúc 10:21) → 400', r1.status === 400 && /chưa tới/.test(r1.data.error || '') && /10:21/.test(r1.data.error || ''), r1);
    check('…sổ chưa ghi giờ ra', !(dongCua('s4') || {}).checkOut, dongCua('s4'));
    check('…không lưu tệp ảnh', soTepAnh() === tepTruoc, { truoc: tepTruoc, sau: soTepAnh() });
    check('…gia đình không nhận tin "đã được đón về"', (await tinVe()).length === 0, await tinVe());
    const r2 = await raVe({ gio: '10:40' });
    check('giờ chưa tới 10:40 → 400', r2.status === 400, r2);

    const r3 = await raVe({ gio: '10:24' });
    check('lệch đồng hồ điện thoại vài phút (10:24 lúc 10:21) → nhận', r3.status === 200 && r3.data.record.checkOut === '10:24', r3);
    const r4 = await raVe({ gio: '10:21', anh: ANH });
    check('giờ đúng bây giờ, kèm ảnh → 200', r4.status === 200 && r4.data.record.checkOut === '10:21', r4);
    check('…gia đình nhận tin với đúng giờ ấy', (await tinVe()).some(t => /10:21/.test(t.body)), await tinVe());
    const r5 = await raVe({});
    check('không gửi giờ → lấy giờ hiện tại như cũ', r5.status === 200 && r5.data.gio === '10:21', r5.data);
  }
} finally {
  sv.dung();
}
tongKet();
