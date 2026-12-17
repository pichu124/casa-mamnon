// Màn Điểm danh của cô: ngày cả nhóm không học, và gỡ ảnh tới lớp (Đ289, U06).
//
// Cần Playwright. Chạy bằng:
//   node test/diem-danh-ngay-khong-hoc-go-anh-1712-giao-dien.test.mjs
//
// [A] vai-co-giao-5 — Thứ Bảy thường (không học bù, không bé nào đăng ký thứ
//     Bảy). Trang chủ nói từng bé "Không học hôm nay", còn màn Điểm danh đếm
//     cả 5 bé là "Chưa điểm danh" và mời "Cả nhóm có mặt". LUẬT: bé không có
//     ngày học không bao giờ bị đếm "Chưa điểm danh"; ngày cả nhóm không học
//     thì có thẻ xám nói rõ và không mời "Cả nhóm có mặt"; danh sách bé vẫn
//     còn để chấm bé nào vẫn tới trường.
//
// [B] mot-ngay-cua-be-1 — Cô chụp nhầm ảnh tới lớp cho bé chưa có dòng rồi
//     gỡ. Màn hình phải hỏi "bé có thực sự tới lớp không": chọn "chưa tới"
//     thì bé về "chưa điểm danh" và gia đình không còn tin "đã tới lớp"; chọn
//     "có ở lớp" thì chỉ gỡ ảnh. Bé đã ra về thì không hỏi, gỡ như cũ.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  dungMayChu, thuMucTam, sinhDuLieu, daDoiMatKhau, taoBoDem, taoReq, taoLogin, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 8412);
const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const browser = await chromium.launch({ executablePath: CHROMIUM });
let sv = null;
let ctx = null;

// Một máy chủ + một trình duyệt cùng đồng hồ thử.
async function dung(ten, gioThu) {
  const DIR = thuMucTam(ten);
  sinhDuLieu(DIR, { phanHe: true });
  daDoiMatKhau(DIR, 'giaovien');
  const ngay = gioThu.slice(0, 10);
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare("DELETE FROM attendance WHERE date = ? AND studentId IN (SELECT id FROM students WHERE classId = 'c1')").run(ngay);
  c.prepare('DELETE FROM attendance_photo WHERE date = ?').run(ngay);
  c.close();
  sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: gioThu } });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const co = (await login('giaovien', '123456')).cookie;
  ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Ho_Chi_Minh',
  }));
  await ctx.clock.setSystemTime(new Date(`${gioThu}:00+07:00`));
  const [n, v] = co.split('=');
  await ctx.addCookies([{ name: n, value: v, url: sv.BASE }]);
  const page = await ctx.newPage();
  const loiJs = [];
  page.on('pageerror', e => loiJs.push(e.message));
  const csdl = (fn) => {
    const d = new Database(path.join(DIR, 'school.db'), { readonly: true });
    try { return fn(d); } finally { d.close(); }
  };
  return { DIR, ngay, req, login, co, page, loiJs, csdl };
}
async function tat() {
  if (ctx) await ctx.close().catch(() => {});
  if (sv) await sv.dungHan();
  ctx = null; sv = null;
}
const moMan = async (page, hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
};
const chu = (page, sel) => page.locator(sel).first().innerText().catch(() => '');
// Bấm một nút; nút không có thì ghi một phép kiểm đỏ thay vì làm sập cả bài.
const bam = async (page, sel) => {
  const ok = await page.locator(sel).first().click({ timeout: 3000 }).then(() => true, () => false);
  check(`có nút ${sel} để bấm`, ok);
};

try {
  // =========================================================================
  console.log('\n[A] Thứ Bảy thường: màn Điểm danh không đếm bé nào là "Chưa điểm danh"');
  {
    const { page, loiJs, req, co } = await dung('ngay-khong-hoc-1712-a', '2027-01-02T08:00');
    const lop = await req('GET', '/api/attendance/class?date=2027-01-02', { cookie: co });
    const soBe = (lop.data.students || []).length;
    check('đối chứng — máy chủ nói mọi bé của nhóm đều không học hôm nay',
      soBe > 0 && lop.data.students.every(s => s.ngayHoc && s.ngayHoc.laNgayHoc === false),
      (lop.data.students || []).map(s => s.ngayHoc));

    await moMan(page, '#/attendance');
    check('ô "Chưa điểm danh" là 0', (await chu(page, '#att-so-chua')) === '0', await chu(page, '#att-o-so'));
    const the = await chu(page, '#att-khong-phai-ngay-hoc');
    check('có thẻ nói rõ hôm nay không phải ngày học của nhóm', /không phải ngày học/i.test(the), the);
    check('…thẻ nói bé nào vẫn tới thì vẫn chấm được', /vẫn tới/.test(the), the);
    check('không mời "Cả nhóm có mặt"', (await page.locator('.dd-ca-nhom').count()) === 0);
    check('danh sách bé vẫn còn đủ để chấm', (await page.locator('[id^="att-dong-"]').count()) === soBe,
      await page.locator('[id^="att-dong-"]').count());

    // Bé vẫn tới trường thì vẫn chấm được, ô đếm đi theo.
    const id = await page.evaluate(() => App.views.attendance._roster[0].student.id);
    await page.locator(`#att-dong-${id} button[data-viec-khac]`).click();
    await page.waitForTimeout(400);
    await page.locator('#att-sua-present').click();
    await page.waitForTimeout(1200);
    check('chấm tay một bé có mặt → "Đã tới lớp" 1', (await chu(page, '#att-so-toi')) === '1', await chu(page, '#att-o-so'));
    check('…"Chưa điểm danh" vẫn 0', (await chu(page, '#att-so-chua')) === '0', await chu(page, '#att-o-so'));
    check('không lỗi JavaScript', loiJs.length === 0, loiJs);
    await tat();
  }

  // =========================================================================
  console.log('\n[A2] Đối chứng ngày thường: ô "Chưa điểm danh" và "Cả nhóm có mặt" như cũ');
  {
    const { page, req, co } = await dung('ngay-khong-hoc-1712-a2', '2026-12-17T08:00');
    const soBe = ((await req('GET', '/api/attendance/class?date=2026-12-17', { cookie: co })).data.students || []).length;
    await moMan(page, '#/attendance');
    check(`ô "Chưa điểm danh" đếm đủ ${soBe} bé`, (await chu(page, '#att-so-chua')) === String(soBe), await chu(page, '#att-o-so'));
    check('không có thẻ "không phải ngày học"', (await page.locator('#att-khong-phai-ngay-hoc').count()) === 0);
    check('còn nút "Cả nhóm có mặt"', (await page.locator('.dd-ca-nhom').count()) === 1);
    await tat();
  }

  // =========================================================================
  console.log('\n[B] Gỡ ảnh tới lớp chụp nhầm: màn hình hỏi bé có thực sự tới lớp không');
  {
    const { page, req, login, co, csdl, ngay, loiJs } = await dung('go-anh-1712-b', '2026-12-17T10:21');
    const chup = (studentId) => req('POST', '/api/attendance/anh',
      { cookie: co, body: { studentId, date: ngay, anh: ANH, yDinh: 'toi-lop' } });
    const dong = (id) => csdl(d => d.prepare('SELECT * FROM attendance WHERE studentId = ? AND date = ?').get(id, ngay) || null);
    const anh = (id) => csdl(d => d.prepare('SELECT 1 FROM attendance_photo WHERE studentId = ? AND date = ?').get(id, ngay) || null);
    const ph3 = csdl(d => d.prepare(`SELECT u.username FROM student_parents sp JOIN users u ON u.id = sp.parentId
      WHERE sp.studentId = 's3' ORDER BY u.username LIMIT 1`).get().username);
    const ckPh3 = (await login(ph3, '123456')).cookie;
    const tinToiLop = async () => ((await req('GET', '/api/notifications/rieng-be', { cookie: ckPh3 })).data || [])
      .filter(t => t.studentId === 's3' && t.loai === 'toi-lop');

    check('chụp ảnh tới lớp cho s3, s5, s1', (await chup('s3')).status === 201
      && (await chup('s5')).status === 201 && (await chup('s1')).status === 201);
    check('s1 đã ra về', (await req('POST', '/api/attendance/ra-ve',
      { cookie: co, body: { studentId: 's1', date: ngay, gio: '10:21' } })).status === 200);
    check('đối chứng: gia đình s3 có tin "đã tới lớp"', (await tinToiLop()).length === 1);

    await moMan(page, '#/attendance');
    const goAnhCua = async (id) => {
      await page.locator(`#att-dong-${id} button[data-viec-khac]`).click();
      await page.waitForTimeout(400);
      await page.locator('#modal-overlay button', { hasText: 'Gỡ ảnh tới lớp' }).click();
      await page.waitForTimeout(600);
    };

    await goAnhCua('s3');
    const hoi = await chu(page, '#modal-overlay');
    check('gỡ ảnh bé đang có mặt: hỏi bé có thực sự tới lớp không', /thực sự tới lớp/.test(hoi), hoi);
    check('…chưa gỡ gì khi mới hỏi', !!anh('s3') && (dong('s3') || {}).status === 'present');
    await bam(page, '#att-go-anh-bo');
    await page.waitForTimeout(1500);
    check('chọn "bé chưa tới lớp": ảnh gỡ, sổ không còn dòng của s3', !anh('s3') && !dong('s3'), dong('s3'));
    check('dòng s3 trên màn về "Chưa có ảnh đến lớp"', /Chưa có ảnh đến lớp/.test(await chu(page, '#att-dong-s3')),
      await chu(page, '#att-dong-s3'));
    check('gia đình s3 không còn tin "đã tới lớp"', (await tinToiLop()).length === 0, await tinToiLop());

    await goAnhCua('s5');
    check('gỡ ảnh s5: cũng hỏi', /thực sự tới lớp/.test(await chu(page, '#modal-overlay')));
    await bam(page, '#att-go-anh-giu');
    await page.waitForTimeout(1500);
    check('chọn "bé có ở lớp": ảnh gỡ, dòng có mặt ở nguyên', !anh('s5') && (dong('s5') || {}).status === 'present', dong('s5'));

    await goAnhCua('s1');
    await page.waitForTimeout(900);
    check('bé đã ra về: không hỏi, gỡ ảnh ngay như cũ',
      !anh('s1') && (dong('s1') || {}).checkOut === '10:21' && (await page.locator('#att-go-anh-bo').count()) === 0, dong('s1'));
    check('không lỗi JavaScript', loiJs.length === 0, loiJs);
    await tat();
  }
} finally {
  await tat().catch(() => {});
  await browser.close();
}
tongKet();
