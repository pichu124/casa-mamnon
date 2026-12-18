// Hai lỗi của public/js/app.js tìm thấy ở đợt soát Đ289, trên màn hình thật.
//
// Chạy bằng:  node test/dang-xuat-mat-mang-1712-giao-dien.test.mjs
//
// A. ĐĂNG XUẤT KHÔNG TỚI ĐƯỢC MÁY CHỦ THÌ KHÔNG ĐƯỢC GIẢ NHƯ ĐÃ ĐĂNG XUẤT
//    (lỗi nen-chung-2). Phụ huynh bấm Đăng xuất trên máy mượn lúc mất sóng:
//    bản cũ vẫn hiện màn đăng nhập, người dùng tưởng đã thoát và trả máy —
//    trong khi cookie phiên HttpOnly còn nguyên 30 ngày, người cầm máy sau mở
//    lại app là vào thẳng tài khoản cũ, thấy hồ sơ hai bé.
//
//    [A1] Mất mạng → giữ nguyên màn, báo "chưa đăng xuất được", phiên còn đó
//         và màn hình nói thật điều ấy.
//    [A2] Máy chủ trả lỗi 5xx → cũng không giả như đã đăng xuất.
//    [A3] Có mạng bấm lại → đăng xuất thật: ra màn đăng nhập, tải lại trang
//         vẫn ở màn đăng nhập.
//
// B. BỘ ĐẾM "GIA ĐÌNH QUAN TÂM ĐIỀU GÌ" LẤY NGÀY CỦA TRƯỜNG (lỗi vai-phu-huynh-3).
//    Khoá chống đếm trùng "mỗi nhà một lượt mỗi mục mỗi ngày" lấy ngày UTC,
//    nên từ 0h tới 7h sáng giờ Việt Nam lượt xem bị gán vào hôm trước và bị
//    coi là trùng với lượt tối hôm trước — không được gửi lên.
//
//    [B1] 06:30 sáng 18/12 giờ VN, tối 17/12 nhà ấy đã mở Thông báo: lượt sáng
//         nay vẫn được gửi, khoá mang ngày 18/12, khoá hôm trước được dọn.
//    [B2] Mở lại cùng mục trong ngày → không gửi thêm lượt nào.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('dang-xuat-mat-mang-1712-gd');
sinhDuLieu(DIR);
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8432), dir: DIR });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moMay(opts = {}) {
  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...opts,
  }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  return { ctx, page };
}
async function dangNhap(page) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'phuhuynh');
  await page.fill('#lg-pass', '123456');
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
}
async function moCaiDat(page) {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForSelector('button:has-text("Đăng xuất")', { timeout: 10000 });
}
const nguoiDangNhap = page => page.evaluate(() => (App.state.user ? App.state.user.username : null));
const phienMayChu = page => page.evaluate(async () => (await fetch('/api/auth/me')).status);
// Bấm Đăng xuất rồi chờ MỘT trong hai kết cục: màn đăng nhập hiện ra, hoặc
// một lời báo về đăng xuất. Dọn lời báo cũ trước ("Xin chào..." lúc đăng nhập).
async function bamDangXuat(page) {
  await page.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await page.click('button:has-text("Đăng xuất")');
  await page.waitForFunction(() => document.querySelector('#lg-user')
    || [...document.querySelectorAll('.toast')].some(t => /đăng xuất/i.test(t.textContent)), null, { timeout: 10000 });
}
// Bản cũ đã đưa về màn đăng nhập thì đăng nhập lại cho mục sau chạy được.
async function veLaiCaiDat(page) {
  if (await page.locator('#lg-user').isVisible()) {
    await page.fill('#lg-user', 'phuhuynh');
    await page.fill('#lg-pass', '123456');
    await page.click('button[type=submit]');
    await page.waitForSelector('.tile-grid', { timeout: 10000 });
    await moCaiDat(page);
  }
}
const chuToast = page => page.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));

try {
  // =========================================================================
  console.log('\n[A1] Mất mạng lúc bấm Đăng xuất → không giả như đã đăng xuất');
  const { ctx: ctxA, page: pA } = await moMay();
  await dangNhap(pA);
  await moCaiDat(pA);
  await ctxA.setOffline(true);
  await bamDangXuat(pA);
  check('màn đăng nhập KHÔNG hiện', !(await pA.locator('#lg-user').isVisible()));
  check('vẫn đứng ở màn Cài đặt, nút Đăng xuất còn đó',
    await pA.locator('button:has-text("Đăng xuất")').isVisible());
  check('app vẫn biết người đang dùng là phụ huynh', (await nguoiDangNhap(pA)) === 'phuhuynh');
  const baoA1 = await chuToast(pA);
  check('báo rõ: mất mạng, CHƯA đăng xuất được, có mạng thì bấm lại',
    /mất mạng/i.test(baoA1) && /chưa đăng xuất được/i.test(baoA1) && /bấm.*lại/i.test(baoA1), baoA1);
  await ctxA.setOffline(false);
  check('phiên trên máy chủ quả thật còn sống — đúng điều màn hình đã nói', (await phienMayChu(pA)) === 200);
  await veLaiCaiDat(pA);

  // =========================================================================
  console.log('\n[A2] Máy chủ trả 5xx → cũng không giả như đã đăng xuất');
  await pA.route('**/api/auth/logout', r => r.fulfill({
    status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'Bad Gateway' }),
  }));
  await bamDangXuat(pA);
  await pA.unroute('**/api/auth/logout');
  check('màn đăng nhập KHÔNG hiện', !(await pA.locator('#lg-user').isVisible()));
  check('app vẫn biết người đang dùng', (await nguoiDangNhap(pA)) === 'phuhuynh');
  const baoA2 = await chuToast(pA);
  check('báo chưa đăng xuất được, không lộ chữ kỹ thuật của máy chủ',
    /chưa đăng xuất được/i.test(baoA2) && !/Bad Gateway|502/.test(baoA2), baoA2);
  check('phiên trên máy chủ còn sống', (await phienMayChu(pA)) === 200);
  await veLaiCaiDat(pA);

  // =========================================================================
  console.log('\n[A3] Có mạng bấm lại → đăng xuất thật');
  await bamDangXuat(pA);
  check('ra màn đăng nhập', await pA.locator('#lg-user').isVisible());
  check('phiên trên máy chủ đã hết (401)', (await phienMayChu(pA)) === 401);
  await pA.reload({ waitUntil: 'networkidle' });
  await pA.waitForSelector('#lg-user', { timeout: 10000 });
  check('tải lại trang vẫn ở màn đăng nhập, không vào thẳng tài khoản cũ',
    (await pA.locator('#lg-user').isVisible()) && (await nguoiDangNhap(pA)) === null);
  await ctxA.close();

  // =========================================================================
  console.log('\n[B1] 06:30 sáng 18/12 giờ VN, tối 17/12 đã mở Thông báo → lượt sáng nay vẫn được đếm');
  const { ctx: ctxB, page: pB } = await moMay({ timezoneId: 'Asia/Ho_Chi_Minh' });
  await ctxB.clock.setFixedTime(new Date('2026-12-18T06:30:00+07:00'));
  const luotQuanTam = [];
  pB.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/dashboard/quan-tam') {
      try { luotQuanTam.push(JSON.parse(r.postData() || '{}').muc); } catch (_) { luotQuanTam.push('?'); }
    }
  });
  await dangNhap(pB);
  check('đồng hồ của máy đúng là 06:30 sáng 18/12 giờ Việt Nam',
    (await pB.evaluate(() => UI.todayStr() + ' ' + UI.gioVN())) === '2026-12-18 06:30');
  // Dấu của lượt tối hôm trước (20:00 ngày 17/12 giờ VN), như máy đã ghi lúc ấy.
  await pB.evaluate(() => localStorage.setItem('qt:2026-12-17:notifications', '1'));
  await pB.evaluate(() => { location.hash = '#/notifications'; });
  await pB.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('qt:2026-12-18:')), null, { timeout: 5000 })
    .catch(() => {});
  await pB.waitForTimeout(500);
  const khoaB1 = await pB.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('qt:')).sort());
  check('khoá mang ngày của trường: qt:2026-12-18:notifications, khoá hôm trước đã dọn',
    JSON.stringify(khoaB1) === JSON.stringify(['qt:2026-12-18:notifications']), khoaB1);
  check('đúng một lượt "notifications" được gửi lên máy chủ',
    JSON.stringify(luotQuanTam) === JSON.stringify(['notifications']), luotQuanTam);

  // =========================================================================
  console.log('\n[B2] Mở lại Thông báo trong cùng ngày → không đếm thêm');
  await pB.evaluate(() => { location.hash = '#/'; });
  await pB.waitForSelector('.tile-grid', { timeout: 10000 });
  await pB.evaluate(() => { location.hash = '#/notifications'; });
  await pB.waitForTimeout(800);
  check('vẫn chỉ một lượt', luotQuanTam.length === 1, luotQuanTam);
  await ctxB.close();

  check('không lỗi JS nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
