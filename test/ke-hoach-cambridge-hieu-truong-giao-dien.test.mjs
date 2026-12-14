// Bài canh Đ288 trên trình duyệt thật (chủ dự án 14/12): phần Cambridge của
// kho bài chỉ HIỆU TRƯỞNG thấy nút tải lên; nút nạp chung chặn hàng Cambridge.
//
// Chạy bằng:  node test/ke-hoach-cambridge-hieu-truong-giao-dien.test.mjs   (nằm trong test:giao-dien)
//
//   [1] Máy chưa có lộ trình — quản lý cơ sở: thẻ lộ trình không có nút nạp, ghi
//       "Lộ trình Cambridge do hiệu trưởng nạp."; khối Cambridge không có hai
//       nút Excel, ghi "Bài Cambridge do hiệu trưởng nạp."; khối Toán vẫn có.
//   [2] Quản lý cơ sở nạp nhầm hàng Cambridge ở nút chung → hộp xem trước báo
//       "Cần sửa … bài Cambridge không nạp ở đây", không có nút Lưu.
//   [3] Hiệu trưởng: thấy nút nạp lộ trình và hai nút của khối Cambridge.
//   [4] Khổ 390px không tràn ngang; không lỗi JavaScript.
//
// Phần máy chủ có `test/ke-hoach-cambridge-hieu-truong-1412.test.mjs`.
import { chromium } from 'playwright';
import path from 'path';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem,
  CHROMIUM, tatBannerMoiCai, batPhanHe, datChucVu, daDoiMatKhau, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-cam-ht-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = {
  camgd_ht: taoQuanTri(DIR, 'Hiệu Trưởng', 'camgd_ht'),
  camgd_ql: taoQuanTri(DIR, 'Quản Lý Cơ Sở', 'camgd_ql'),
};
daDoiMatKhau(DIR, 'camgd_ht', 'camgd_ql');
datChucVu(DIR, 'camgd_ql', 'quanly-coso');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8347), dir: DIR });

const COT = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];
const tepXlsx = (hang) => ({ name: 'bai-chung.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer: xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang }]) });

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
async function moKho(u, viewport = { width: 1280, height: 900 }, mobile = false) {
  const ctx = await tatBannerMoiCai(await browser.newContext(mobile
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', mk[u]);
  await page.click('button[type=submit]');
  await page.waitForFunction((ten) => window.App && App.state.user && App.state.user.username === ten, u, { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = '#/kehoachbe'; });
  await page.waitForTimeout(1200);
  await page.click('#kb-tabs [data-tab="baihoc"]');
  await page.waitForSelector('#kb-lt', { timeout: 10000 });
  await page.waitForTimeout(800);
  return { ctx, page };
}

const khoiCambridge = (page) => page.locator('details.kb-khoi[data-nho^="bh|cambridge|"]').first();

try {
  // =========================================================================
  console.log('\n[1] Quản lý cơ sở: phần Cambridge không có nút tải lên');
  const { ctx, page } = await moKho('camgd_ql');
  {
    const the = await page.locator('#kb-lt').innerText();
    check('thẻ lộ trình: không có nút nạp, ghi "Lộ trình Cambridge do hiệu trưởng nạp."',
      await page.locator('#kb-lt-nap').count() === 0 && await page.locator('#kb-lt-tep').count() === 0
        && /Lộ trình Cambridge do hiệu trưởng nạp\./.test(the), the.slice(0, 300));
    check('khối Cambridge không có nút tải mẫu / nạp Excel',
      await page.locator('[data-nap-goc="cambridge"]').count() === 0 && await page.locator('[data-mau-goc="cambridge"]').count() === 0);
    const kc = khoiCambridge(page);
    check('đối chứng: kho có khối Cambridge (máy chưa nạp lộ trình)', await kc.count() === 1);
    await kc.evaluate(el => { el.open = true; });
    const chuKhoi = await kc.innerText();
    check('khối Cambridge ghi "Bài Cambridge do hiệu trưởng nạp."', /Bài Cambridge do hiệu trưởng nạp\./.test(chuKhoi), chuKhoi.slice(0, 300));
    check('đối chứng: khối Toán vẫn có hai nút Excel',
      await page.locator('[data-nap-goc="toan"]').count() === 1 && await page.locator('[data-mau-goc="toan"]').count() === 1);
    check('đối chứng: nút chung đầu kho vẫn còn', await page.locator('#kb-bh-nap').count() === 1);
    await page.screenshot({ path: path.join(DIR, 'ql-kho.png') });
  }

  // =========================================================================
  console.log('\n[2] Quản lý cơ sở nạp nhầm hàng Cambridge ở nút chung');
  {
    await page.setInputFiles('#kb-bh-tep', tepXlsx([COT,
      ['Toán', '', '4–5 tuổi', 'Đếm hạt Đ288 (thử)', ''],
      ['Cambridge', 'Maths', '4–5 tuổi', 'Numbers nhầm chỗ (thử)', '']]));
    await page.waitForSelector('#kb-nap-xem', { timeout: 10000 });
    const cb = await page.locator('#kb-nap-canh-bao').innerText();
    check('hộp xem trước: "Cần sửa", hàng 3 "bài Cambridge không nạp ở đây", chỉ đường sang hiệu trưởng',
      /Cần sửa/.test(cb) && /Hàng 3/.test(cb) && /bài Cambridge không nạp ở đây/.test(cb) && /hiệu trưởng/.test(cb), cb);
    check('còn hàng cần sửa thì không có nút Lưu',
      await page.locator('#kb-nap-luu').count() === 0 && await page.locator('#kb-nap-con-loi').count() === 1);
    await page.evaluate(() => UI.closeModal());
    await page.waitForTimeout(300);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Hiệu trưởng: thấy đủ nút tải lên phần Cambridge');
  {
    const { ctx: c3, page: p3 } = await moKho('camgd_ht');
    check('thẻ lộ trình có nút nạp, không có dòng "do hiệu trưởng nạp"',
      await p3.locator('#kb-lt-nap').isVisible() && await p3.locator('#kb-lt-chi-ht').count() === 0);
    check('khối Cambridge có hai nút Excel',
      await p3.locator('[data-nap-goc="cambridge"]').count() >= 1 && await p3.locator('[data-mau-goc="cambridge"]').count() >= 1);
    await c3.close();
  }

  // =========================================================================
  console.log('\n[4] Khổ 390px');
  {
    const { ctx: c4, page: p4 } = await moKho('camgd_ql', { width: 390, height: 844 }, true);
    await khoiCambridge(p4).evaluate(el => { el.open = true; });
    const tran = await p4.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check('không tràn ngang', tran <= 1, `tràn ${tran}px`);
    await c4.close();
  }
  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
