// Bài canh giao diện: tab Quản trị → Năm học sau lượt chuyển năm (Đ289 —
// vai-quan-ly-2, quantri-3), trên trình duyệt thật.
//
// Chạy bằng:  TEST_PORT=8426 node test/nam-hoc-bao-luu-giao-dien-1712.test.mjs
//
//   [1] Quản lý cơ sở mở tab Năm học: xem trước chuyển năm trả 403 cho Cấp 3,
//       nhưng màn hình vẫn hiện bé đã ra trường của cơ sở mình, không rơi vào
//       mặt buồn; phần chuyển năm nói rõ là việc của ban giám hiệu.
//   [2] Bé bảo lưu nằm ở mục riêng "Bé đang bảo lưu", không lẫn vào "Bé đã ra
//       trường".
//   [3] Đi học lại khi nhóm cũ đã đóng: có ô chọn nhóm đang mở, chọn xong bé
//       về đúng nhóm ấy.
//   [4] Đối chứng: ban giám hiệu vẫn thấy nút chuyển năm học.
//   [5] Không lỗi JS nào.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoReq, taoLogin, taoBoDem,
  CHROMIUM, tatBannerMoiCai, taoQuanTri, daDoiMatKhau, khoaVaoCoSo, datChucVu, taoBeRaTruong,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('nam-hoc-bao-luu-gd-1712');
sinhDuLieu(DIR);
const mk = {
  nh_bgh: taoQuanTri(DIR, 'Hiệu Trưởng', 'nh_bgh'),
  nh_ql: taoQuanTri(DIR, 'Quản lý CS1', 'nh_ql'),
};
daDoiMatKhau(DIR, 'nh_bgh', 'nh_ql');
datChucVu(DIR, 'nh_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'nh_ql', 'cs1');
// Một bé đã ra trường từ năm trước ở nhóm Chồi 2 (cơ sở 1).
taoBeRaTruong(DIR, 'c1', 1, '2026-06-30', 'cu');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8426), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const ck = {};
for (const u of Object.keys(mk)) ck[u] = (await login(u, mk[u])).cookie;

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));
page.on('dialog', (d) => { d.accept().catch(() => {}); });

async function dangNhap(u) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { App.logout(); } catch (_) {} });
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', mk[u]);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
}
async function moNamHoc() {
  await page.goto(`${sv.BASE}/#/admin/namhoc`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#admin-body .card, #admin-body .empty-state', { timeout: 10000 });
  await page.waitForFunction(() => !/Đang xem…/.test(document.getElementById('admin-body')?.innerText || ''),
    null, { timeout: 10000 }).catch(() => {});
}

try {
  const bl = await req('POST', '/api/admin/students/s4/bao-luu', { cookie: ck.nh_bgh, body: { duKienQuayLai: '2027-09' } });
  if (bl.status !== 200) throw new Error(`Không ghi được bảo lưu: ${JSON.stringify(bl.data)}`);
  const pv = await req('GET', '/api/schoolyear/preview', { cookie: ck.nh_bgh });
  const pr = await req('POST', '/api/schoolyear/promote', { cookie: ck.nh_bgh, body: { namMoi: pv.data.namMoi } });
  if (pr.status !== 200) throw new Error(`Không chuyển năm được: ${JSON.stringify(pr.data)}`);

  // =========================================================================
  console.log('\n[1] Quản lý cơ sở mở tab Năm học');
  await dangNhap('nh_ql');
  await moNamHoc();
  {
    const chu = await page.locator('#admin-body').innerText();
    check('KHÔNG rơi vào màn lỗi (mặt buồn)', !/😥/.test(chu), chu.slice(0, 300));
    check('nói rõ chuyển năm là việc của ban giám hiệu', /ban giám hiệu/i.test(chu), chu.slice(0, 300));
    check('không có nút chuyển năm học', await page.locator('button', { hasText: 'Chuyển sang năm học' }).count() === 0);
    const cuu = await page.locator('#ny-cuu').innerText().catch(() => '');
    check('THẤY DANH SÁCH BÉ ĐÃ RA TRƯỜNG CỦA CƠ SỞ MÌNH', /Bé cũ 0/.test(cuu), cuu);
  }

  // =========================================================================
  console.log('\n[2] Bé bảo lưu ở mục riêng');
  {
    const cuu = await page.locator('#ny-cuu').innerText().catch(() => '');
    check('bé bảo lưu KHÔNG nằm trong "Bé đã ra trường"', !/Vũ Đức Anh/.test(cuu), cuu);
    const bl2 = await page.locator('#ny-bao-luu').innerText().catch(() => '');
    check('có mục "Bé đang bảo lưu" với bé Vũ Đức Anh', /Bé đang bảo lưu/.test(bl2) && /Vũ Đức Anh/.test(bl2), bl2);
    check('nói nhóm cũ Chồi 2 đã đóng', /Chồi 2/.test(bl2) && /đã đóng/.test(bl2), bl2);
    check('có tháng hẹn quay lại 09/2027', /09\/2027/.test(bl2), bl2);
  }

  // =========================================================================
  console.log('\n[3] Đi học lại: chọn nhóm đang mở');
  const nut = page.locator('#ny-bao-luu button', { hasText: 'Đi học lại' });
  check('có nút "Đi học lại" cho bé bảo lưu', await nut.count() === 1, await nut.count());
  if (await nut.count() === 1) {
    await nut.click();
    await page.waitForSelector('#ny-bl-nhom', { timeout: 5000 });
    const tuyChon = await page.locator('#ny-bl-nhom option').allInnerTexts();
    check('ô chọn nhóm chỉ có nhóm đang mở (có Lá 2, không có Chồi 2 đã đóng)',
      tuyChon.some(t => /Lá 2/.test(t)) && !tuyChon.some(t => /Chồi 2/.test(t)), tuyChon);
    const la2 = await page.locator('#ny-bl-nhom option', { hasText: 'Lá 2' }).getAttribute('value');
    await page.selectOption('#ny-bl-nhom', la2);
    await page.click('#ny-bl-ok');
    await page.waitForFunction(() => !document.getElementById('ny-bl-ok'), null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(500);
    const s4 = (await req('GET', '/api/admin/students?keCaNghi=1', { cookie: ck.nh_ql })).data.find(s => s.id === 's4');
    check('BÉ ĐI HỌC LẠI, Ở ĐÚNG NHÓM LÁ 2', s4?.active === true && s4.classId === la2, s4 && { active: s4.active, classId: s4.classId });
    await moNamHoc();
    const bl3 = await page.locator('#ny-bao-luu').innerText().catch(() => '');
    check('bé không còn trong mục bảo lưu', !/Vũ Đức Anh/.test(bl3), bl3);
  }

  // =========================================================================
  console.log('\n[4] Đối chứng: ban giám hiệu');
  await dangNhap('nh_bgh');
  await moNamHoc();
  {
    check('ban giám hiệu vẫn thấy nút chuyển năm học',
      await page.locator('button', { hasText: 'Chuyển sang năm học' }).count() === 1);
    const cuu = await page.locator('#ny-cuu').innerText().catch(() => '');
    check('và danh sách bé đã ra trường', /Bé cũ 0/.test(cuu), cuu);
  }

  console.log('\n[5] Không lỗi JS');
  check('không lỗi JS nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
