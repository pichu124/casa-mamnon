// Bài canh NẠP DANH SÁCH BÀI THEO KHỐI LĨNH VỰC trên trình duyệt thật (Đ281,
// phản hồi trường 09/12 mục 5 — U14).
//
// Chạy bằng:  node test/ke-hoach-nap-theo-goc-giao-dien.test.mjs   (nằm trong test:giao-dien)
//
//   [1] Kho bài (quản trị): mỗi khối lĩnh vực có hai nút "Tải tệp mẫu <khối>"
//       và "Nạp Excel vào <khối>"; nút chung đầu kho vẫn còn.
//   [2] Khối Toán: tải tệp mẫu → tệp của khối Toán; nạp tệp có hàng Giác quan →
//       hộp xem trước "Xem trước bài cho khối Toán" báo cần sửa, không có nút
//       Lưu; nạp tệp sạch (một hàng để trống lĩnh vực) → Lưu → bài vào khối
//       Toán.
//   [3] Khổ 390px không tràn ngang; không lỗi JavaScript.
//
// Phần máy chủ có `test/ke-hoach-nap-theo-goc.test.mjs`.
import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, batPhanHe, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-nap-theo-goc-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'ntgd_ht');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8339), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
{
  const d = await login('ntgd_ht', mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
}
const QL = (await login('ntgd_ht', 'quantri2026')).cookie;
const COT = ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'];
const tepXlsx = (hang) => ({ name: 'bai-toan.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer: xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang }]) });

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
async function moKho(viewport, mobile) {
  const ctx = await tatBannerMoiCai(await browser.newContext(mobile
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'ntgd_ht');
  await page.fill('#lg-pass', 'quantri2026');
  await page.click('button[type=submit]');
  await page.waitForFunction(() => window.App && App.state.user && App.state.user.username === 'ntgd_ht', null, { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = '#/kehoachbe'; });
  await page.waitForTimeout(1200);
  await page.click('#kb-tabs [data-tab="baihoc"]');
  await page.waitForTimeout(1000);
  return { ctx, page };
}
const khoiToan = (page) => page.locator('details.kb-khoi', { has: page.locator('[data-nap-goc="toan"]') });

try {
  // =========================================================================
  console.log('\n[1] Mỗi khối lĩnh vực có hai nút');
  const { ctx, page } = await moKho({ width: 1280, height: 900 }, false);
  {
    const soKhoi = await page.locator('details.kb-khoi').count();
    const soNut = await page.locator('details.kb-khoi .kb-khoi-excel').count();
    check('mọi khối của kho đều có hàng hai nút', soKhoi >= 6 && soNut === soKhoi, { soKhoi, soNut });
    check('khối Toán: "Tải tệp mẫu Toán" và "Nạp Excel vào Toán"',
      await khoiToan(page).count() === 1
        && /Tải tệp mẫu Toán/.test(await khoiToan(page).locator('[data-mau-goc="toan"]').innerText())
        && /Nạp Excel vào Toán/.test(await khoiToan(page).locator('[data-nap-goc="toan"]').innerText()));
    check('nút chung đầu kho vẫn còn', await page.locator('#kb-bh-tai-mau').count() === 1 && await page.locator('#kb-bh-nap').count() === 1);
  }

  // =========================================================================
  console.log('\n[2] Khối Toán: tải mẫu, nạp nhầm khối, nạp sạch');
  {
    await khoiToan(page).evaluate(el => { el.open = true; });
    const [tai] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), khoiToan(page).locator('[data-mau-goc="toan"]').click()]);
    const bang = xlsx.doc(fs.readFileSync(await tai.path()));
    check('tải tệp mẫu của khối Toán: năm cột, ô Lĩnh vực điền sẵn "Toán"',
      /mau-excel\?goc=toan$/.test(tai.url()) && bang[0].hang[0].join('|') === COT.join('|') && bang[0].hang[1][0] === 'Toán', tai.url());

    const [chon] = await Promise.all([page.waitForEvent('filechooser'), khoiToan(page).locator('[data-nap-goc="toan"]').click()]);
    await chon.setFiles(tepXlsx([COT, ['Toán', '', '', 'Đếm hạt khối Toán (thử)', ''], ['Giác quan', '', '', 'Tháp nhầm khối (thử)', '']]));
    await page.waitForSelector('#kb-nap-xem', { timeout: 10000 });
    const tieuDe = await page.locator('#modal-overlay').innerText();
    check('hộp xem trước ghi "Xem trước bài cho khối Toán"', /Xem trước bài cho khối Toán/.test(tieuDe), tieuDe.slice(0, 120));
    const cb = await page.locator('#kb-nap-canh-bao').innerText();
    check('hàng Giác quan: "Cần sửa", nói rõ khối Toán', /Cần sửa/.test(cb) && /Giác quan/.test(cb) && /khối Toán/.test(cb), cb);
    check('còn hàng cần sửa thì không có nút Lưu', await page.locator('#kb-nap-luu').count() === 0 && await page.locator('#kb-nap-con-loi').count() === 1);
    await page.evaluate(() => UI.closeModal());
    await page.waitForTimeout(300);

    const [chon2] = await Promise.all([page.waitForEvent('filechooser'), khoiToan(page).locator('[data-nap-goc="toan"]').click()]);
    await chon2.setFiles(tepXlsx([COT, ['', '', '', 'Đếm hạt khối Toán (thử)', 'Hàng để trống lĩnh vực']]));
    await page.waitForSelector('#kb-nap-luu', { timeout: 10000 });
    const xem = await page.locator('#kb-nap-xem').innerText();
    check('hàng để trống lĩnh vực hiện là Toán, "Thêm mới"', /Đếm hạt khối Toán/.test(xem) && /Toán/.test(xem) && /Thêm mới/.test(xem), xem);
    await page.locator('#kb-nap-luu').click();
    await page.waitForTimeout(1500);
    const khoSau = (await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data?.baiHoc || [];
    check('Lưu → bài vào khối Toán', khoSau.some(b => b.ten === 'Đếm hạt khối Toán (thử)' && b.gocLinhVuc === 'toan' && b.active));
    await page.click('#kb-tabs [data-tab="baihoc"]');
    await page.waitForTimeout(800);
    await khoiToan(page).evaluate(el => { el.open = true; });
    check('khối Toán trên màn hiện bài vừa nạp', /Đếm hạt khối Toán \(thử\)/.test(await khoiToan(page).innerText()));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Khổ 390px');
  {
    const { ctx: c2, page: p2 } = await moKho({ width: 390, height: 844 }, true);
    await khoiToan(p2).evaluate(el => { el.open = true; });
    const tran = await p2.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check('không tràn ngang', tran <= 1, `tràn ${tran}px`);
    await c2.close();
  }
  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
