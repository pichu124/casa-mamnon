// Nút việc của trang chủ và màn "Nhóm …" phải nói về ĐÚNG NHÓM đang xem —
// màn hình thật, trình duyệt thật (Đ289).
//
// Cần Playwright. Chạy bằng:
//   node test/viec-theo-nhom-1712-giao-dien.test.mjs
//
// Ba lỗi cùng một gốc: nút việc không mang theo nhóm đang xem.
//
//   vai-co-giao-2  Cô hai nhóm bấm tab Lá 1, nút "Điểm danh · còn 3 bé", rồi
//                  bấm — sổ mở Chồi 2 (đã đủ), ô "Chưa điểm danh" ghi 0, cô
//                  tưởng việc đã xong.
//   vai-co-giao-4  Màn "Nhóm Lá 1" (văn phòng, hoặc cô mở thẳng đường dẫn)
//                  giục "Nhật ký ngày · còn N" cho nhóm không có bé nhà trẻ;
//                  bấm vào thì màn Nhật ký nói nhóm này không dùng nhật ký.
//   vai-co-giao-1  (phần màn hình) Bé cô đã chấm nghỉ ở Điểm danh: thẻ Nhật ký
//                  có nhãn nghỉ, "Áp cho cả nhóm" bỏ qua bé.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, batPhanHe, taoQuanTri, datChucVu, khoaVaoCoSo,
  daDoiMatKhau, taoBoDem, taoReq, taoLogin, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('viec-theo-nhom-1712-gd');
// Thứ Năm — ngày học, có thực đơn. Cố định cả máy chủ lẫn trình duyệt.
const GIO_THU = '2026-12-17T09:00';
const NGAY = GIO_THU.slice(0, 10);
process.env.CASA_GIO_THU = GIO_THU;
sinhDuLieu(DIR);
batPhanHe(DIR, ['xinphep', 'diemdanh', 'nhatky']);
const mkVP = taoQuanTri(DIR, 'Văn phòng CS1', 'vp1');
datChucVu(DIR, 'vp1', 'vanphong-coso');
khoaVaoCoSo(DIR, 'vp1', 'cs1');
daDoiMatKhau(DIR, 'giaovien', 'giaovien3', 'giaovien4', 'vp1');
{
  const c = new Database(path.join(DIR, 'school.db'));
  // Lá 1 (c2) và Nhà trẻ 1 (c4) chưa chấm ai; Chồi 2 (c1) chấm đủ.
  c.prepare("DELETE FROM attendance WHERE date = ? AND studentId IN (SELECT id FROM students WHERE classId IN ('c2','c4'))").run(NGAY);
  for (const s of c.prepare("SELECT id FROM students WHERE classId = 'c1' AND active = 1").all()) {
    c.prepare(`INSERT OR REPLACE INTO attendance (id, studentId, date, status, checkIn, note, markedBy)
               VALUES (?, ?, ?, 'present', '07:30', '', 't1')`).run(`att_t_${s.id}`, s.id, NGAY);
  }
  // Cô giaovien3 phụ trách thêm Nhà trẻ 1: ba nhóm, hai mẫu giáo một nhà trẻ.
  c.prepare(`INSERT OR IGNORE INTO class_teachers (classId, teacherId, vaiTro, ganLuc)
             VALUES ('c4', 't3', 'phu', ?)`).run(new Date().toISOString());
  c.close();
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8428), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang(user, matKhau = '123456') {
  const l = await login(user, matKhau);
  if (!l.cookie) throw new Error(`Không đăng nhập được ${user}: ${JSON.stringify(l.data)}`);
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 390, height: 844 } }));
  await ctx.clock.setSystemTime(new Date(`${GIO_THU}:00+07:00`));
  const [ten, giaTri] = l.cookie.split('=');
  await ctx.addCookies([{ name: ten, value: giaTri, url: sv.BASE }]);
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  return { page, cookie: l.cookie };
}
const chu = (page) => page.evaluate(() => document.getElementById('view').innerText);
const nutViec = (page) => page.$$eval('.viec-nut', ds => ds.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
const coNutNhatKy = async (page) => (await nutViec(page)).some(t => t.includes('Nhật ký ngày'));
async function chonTab(page, ten) {
  await page.locator('#hn-panel .seg button', { hasText: ten }).click();
  await page.waitForFunction((t) => {
    const b = document.querySelector('#hn-panel .seg button.active');
    return b && b.textContent.trim() === t;
  }, ten, { timeout: 8000 });
  await page.waitForTimeout(300);
}

// ===========================================================================
console.log('\n[1] vai-co-giao-2 — cô ba nhóm bấm "Điểm danh · còn 3 bé" ở tab Lá 1 → sổ mở Lá 1');
{
  const { page } = await moTrang('giaovien3');
  await page.goto(`${sv.BASE}/#/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#hn-panel', { timeout: 10000 });
  await chonTab(page, 'Lá 1');
  const nut = page.locator('#hn-panel .viec-nut', { hasText: 'Điểm danh' });
  check('đối chứng — tab Lá 1: nút Điểm danh nhắc "còn 3 bé"', /còn 3 bé/.test(await nut.innerText()), await nutViec(page));
  await nut.click();
  await page.waitForFunction(() => location.hash === '#/attendance', null, { timeout: 8000 });
  await page.waitForSelector('select', { timeout: 8000 });
  await page.waitForTimeout(800);
  const t = await chu(page);
  check('sổ điểm danh mở ĐÚNG nhóm Lá 1', /Nhóm Lá 1/.test(t) && !/Nhóm Chồi 2/.test(t), t.slice(0, 300));

  // Quay về, sang tab Nhà trẻ 1, bấm nút Nhật ký ngày → màn Nhật ký mở Nhà trẻ 1.
  await page.goto(`${sv.BASE}/#/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#hn-panel', { timeout: 10000 });
  await chonTab(page, 'Nhà trẻ 1');
  const nutNk = page.locator('#hn-panel .viec-nut', { hasText: 'Nhật ký ngày' });
  check('đối chứng — tab Nhà trẻ 1 có nút "Nhật ký ngày"', (await nutNk.count()) === 1, await nutViec(page));
  if (await nutNk.count()) {
    await nutNk.click();
    await page.waitForFunction(() => location.hash === '#/nhatky', null, { timeout: 8000 });
    await page.waitForSelector('#nk-nhom', { timeout: 8000 });
    check('màn Nhật ký mở ĐÚNG nhóm Nhà trẻ 1', (await page.locator('#nk-nhom').inputValue()) === 'c4',
      await page.locator('#nk-nhom').inputValue());
  }
  await page.context().close();
}

// ===========================================================================
console.log('\n[2] vai-co-giao-4 — trang chủ: tab nhóm mẫu giáo không giục ghi Nhật ký ngày');
{
  const { page } = await moTrang('giaovien3');
  await page.goto(`${sv.BASE}/#/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#hn-panel', { timeout: 10000 });
  await chonTab(page, 'Nhà trẻ 1');
  check('đối chứng — tab Nhà trẻ 1 có nút Nhật ký ngày', await coNutNhatKy(page), await nutViec(page));
  await chonTab(page, 'Lá 1');
  check('tab Lá 1 (không có bé nhà trẻ) KHÔNG có nút Nhật ký ngày', !(await coNutNhatKy(page)), await nutViec(page));
  check('nhưng nút Điểm danh vẫn còn', (await nutViec(page)).some(t => t.includes('Điểm danh')), await nutViec(page));
  await page.context().close();
}

// ===========================================================================
console.log('\n[3] vai-co-giao-4 — màn "Nhóm …" mở thẳng: chỉ nhóm có bé nhà trẻ mới có nút Nhật ký');
{
  const { page } = await moTrang('vp1', mkVP);
  await page.goto(`${sv.BASE}/#/dashboard/nhom/c2`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.hn-viec .viec-nut', { timeout: 10000 });
  check('văn phòng, nhóm Lá 1: KHÔNG có nút Nhật ký ngày', !(await coNutNhatKy(page)), await nutViec(page));
  check('văn phòng, nhóm Lá 1: nút Điểm danh vẫn còn', (await nutViec(page)).some(t => t.includes('Điểm danh')), await nutViec(page));
  await page.goto(`${sv.BASE}/#/dashboard/nhom/c4`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => /Nhà trẻ 1/.test(document.getElementById('view').innerText), null, { timeout: 10000 });
  await page.waitForSelector('.hn-viec .viec-nut', { timeout: 10000 });
  check('văn phòng, nhóm Nhà trẻ 1: VẪN có nút Nhật ký ngày', await coNutNhatKy(page), await nutViec(page));
  await page.context().close();

  const co = await moTrang('giaovien');
  await co.page.goto(`${sv.BASE}/#/dashboard/nhom/c1`, { waitUntil: 'networkidle' });
  await co.page.waitForSelector('.hn-viec .viec-nut', { timeout: 10000 });
  check('cô mở thẳng màn nhóm Chồi 2: KHÔNG có nút Nhật ký ngày', !(await coNutNhatKy(co.page)), await nutViec(co.page));
  await co.page.context().close();

  // Đường hỏi theo nhóm trả lời đúng, và không mở rộng quyền của ai.
  const vp = (await login('vp1', mkVP)).cookie;
  const gv = (await login('giaovien', '123456')).cookie;
  const pv = (cookie, q = '') => req('GET', `/api/nhatky/pham-vi${q}`, { cookie });
  check('pham-vi?classId=c2 (văn phòng) → hien: false', (await pv(vp, '?classId=c2')).data?.hien === false);
  check('pham-vi?classId=c4 (văn phòng) → hien: true', (await pv(vp, '?classId=c4')).data?.hien === true);
  check('pham-vi không kèm nhóm (văn phòng) vẫn hien: true như cũ', (await pv(vp)).data?.hien === true);
  check('cô Chồi 2 hỏi nhóm không phụ trách → 403', (await pv(gv, '?classId=c4')).status === 403);
}

// ===========================================================================
console.log('\n[4] vai-co-giao-1 — màn Nhật ký: bé cô đã chấm nghỉ có nhãn, "Áp cho cả nhóm" bỏ qua bé');
{
  const { page, cookie } = await moTrang('giaovien4');
  const m = await req('POST', '/api/attendance/mark', { cookie, body: { studentId: 's9', date: NGAY, status: 'absent_excused' } });
  check('đối chứng — cô chấm Nghỉ CP cho bé Huy', m.status === 200, m.data);
  await page.goto(`${sv.BASE}/#/nhatky`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#nk-ca-muc', { timeout: 10000 });
  const t = await chu(page);
  check('thẻ bé nói bé đã được chấm nghỉ ở Điểm danh', t.includes('Bé đã được chấm nghỉ ở Điểm danh hôm nay'), t.slice(0, 600));
  check('ô của bé Huy mang dấu nghỉ', (await page.locator('.nk-o[data-nghi][data-be="s9"]').count()) > 0);
  check('ô của bé khác KHÔNG mang dấu nghỉ', (await page.locator('.nk-o[data-nghi][data-be="s10"]').count()) === 0);
  await page.selectOption('#nk-ca-muc', 'het');
  await page.click('#nk-ap');
  const toast = await page.waitForSelector('.toast', { timeout: 5000 }).then(e => e.innerText());
  check('áp cả nhóm báo đã bỏ qua 1 bé', /Bỏ qua 1 bé/.test(toast), toast);
  const giaTri = await page.$$eval('.nk-o', ds => ds.map(x => [x.dataset.be, x.value]));
  check('ô của bé Huy vẫn trống', giaTri.filter(([b]) => b === 's9').every(([, v]) => !v), giaTri);
  check('ô của bé đi học được điền', giaTri.filter(([b]) => b === 's10').some(([, v]) => v === 'het'), giaTri);
  await page.context().close();
}

check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);

await browser.close();
sv.dung();
donThuMucTam(DIR);
tongKet();
