// Bài giao diện THỰC ĐƠN NGÀY HỌC BÙ (Đ263d), trên điện thoại 390px.
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/thuc-don-hoc-bu-giao-dien.test.mjs
//
// Chủ dự án chốt 30/11: ngày học bù là ngày học đầy đủ — văn phòng soạn được
// thực đơn cho đúng ngày ấy, gia đình xem được. Thứ Bảy chỉ có đợt học thêm
// thì không có thực đơn.
//
// Máy chủ và trình duyệt cùng đứng ở thứ Bảy 05/12/2026 10:30 (đồng hồ thử
// CASA_GIO_THU và đồng hồ giả của Playwright). Cơ sở 1 học bù Chủ nhật 06/12.
//   1. Quản lý cơ sở 1: tuần này có thẻ Chủ nhật 06/12 mang nhãn "Học bù", dải
//      ngày có nút CN; "Soạn cả tuần" có ngày ấy, gõ món, lưu.
//   2. Gia đình cơ sở 1: mở vào thứ Bảy (không học bù) thì về Thứ Hai như cũ;
//      có nút CN, bấm vào thấy món vừa soạn kèm nhãn "Học bù". Không có nút T7.
//   Tiêu đề tuần có ngày học bù kéo tới ngày ấy ("Tuần 30/11 – 06/12/2026", phiếu
//   thử 07/12); tuần thường giữ "Thứ Hai – Thứ Sáu".
// Mỗi màn đều đo: không tràn ngang.
import { chromium } from 'playwright';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, taoBoDem, taoReq, taoLogin,
  khoaVaoCoSo, datChucVu, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const GIO_THU = '2026-12-05T10:30';
const DIR = thuMucTam('thuc-don-hoc-bu-giao-dien');
sinhDuLieu(DIR);
const mkHt = taoQuanTri(DIR, 'Ban Giám Hiệu', 'bgh');
const mkQl = taoQuanTri(DIR, 'Quản Lý Một', 'qlcs1');
daDoiMatKhau(DIR, 'bgh', 'qlcs1');
datChucVu(DIR, 'qlcs1', 'quanly-coso'); khoaVaoCoSo(DIR, 'qlcs1', 'cs1');
const { BASE, dung } = await dungMayChu({
  port: Number(process.env.TEST_PORT || 7681), dir: DIR, env: { CASA_GIO_THU: GIO_THU },
});
const req = taoReq(BASE);
const HT = (await taoLogin(req)('bgh', mkHt)).cookie;
const hb = await req('POST', '/api/ngayhoc/hoc-bu', { cookie: HT, body: { ngay: '2026-12-06', campusId: 'cs1', ten: 'Bù ngày 2/9' } });

const { check, tongKet } = taoBoDem();
check('dựng bối cảnh: cơ sở 1 học bù Chủ nhật 06/12', hb.status === 201, hb);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
async function moTrang() {
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }));
  await ctx.clock.setFixedTime(new Date('2026-12-05T03:30:00Z'));   // 10:30 giờ Việt Nam
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept());
  return { ctx, page };
}
async function dangNhap(page, u, p) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 8000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 8000 });
}
const khongTranNgang = (page) => page.evaluate(() => {
  const w = window.innerWidth;
  const lo = [...document.querySelectorAll('#view *')].filter(e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.right > w + 1 && !e.closest('.seg');
  }).map(e => `${e.tagName}.${e.className}`).slice(0, 5);
  return { ok: document.documentElement.scrollWidth <= w + 1 && !lo.length, rong: document.documentElement.scrollWidth, lo };
});
const nutNgay = (page) => page.locator('#menu-ngay-seg button').allInnerTexts();
const tenTuan = (page) => page.locator('#mn-ten-tuan').innerText();
const theCN = (page) => page.locator('#menu-days .card', { hasText: 'Chủ nhật, 06/12' });

try {
  console.log('\n[1] Quản lý cơ sở 1 soạn thực đơn Chủ nhật học bù');
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'qlcs1', mkQl);
    await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    // Đ264c: người soạn luôn thấy cả tuần dạng lưới gõ được (không còn dải
    // T2…CN và nút "Soạn cả tuần" riêng); thẻ ngày học bù vẫn có ở thẻ 1.
    // Tuần này đã công bố cho gia đình (Đ268): lưu là "Lưu và gửi điều chỉnh", kèm lý do.
    await page.waitForSelector('#td-luu-dieu-chinh', { timeout: 8000 });
    check('tiêu đề tuần kéo tới Chủ nhật học bù', await tenTuan(page) === 'Tuần 30/11 – 06/12/2026', await tenTuan(page));
    const tuanXl = await page.locator('#mn-xl-tuan option').allInnerTexts();
    check('thẻ Excel: tuần này ghi tới Chủ nhật học bù, tuần sau giữ Thứ Hai – Thứ Sáu',
      tuanXl[0] === 'Tuần 30/11 – 06/12/2026 (tuần này)' && tuanXl[1] === 'Tuần 07/12 – 11/12/2026 (tuần sau)', tuanXl);
    const theSoan = page.locator('.luoi-tuan.dang-soan > .card');
    check('lưới tuần có 6 ngày, ngày cuối là "Chủ nhật, 06/12" mang nhãn học bù', await theSoan.count() === 6
      && /Chủ nhật, 06\/12/.test(await theSoan.nth(5).innerText()) && /Học bù: Bù ngày 2\/9/.test(await theSoan.nth(5).innerText()),
    await theSoan.count());
    check('không có thẻ thứ Bảy 05/12', await page.locator('#menu-days .card', { hasText: 'Thứ Bảy' }).count() === 0);
    const tran2 = await khongTranNgang(page);
    check('lưới thực đơn tuần không tràn ngang (390px)', tran2.ok, tran2);
    await page.fill('#tt-mon-5-2', 'Cháo gà ác\nCanh bí đỏ');
    await page.fill('#td-ly-do', 'Thêm thực đơn ngày học bù');
    await page.click('#td-luu-dieu-chinh');
    // Chờ ĐÚNG lời báo lưu: lời chào lúc đăng nhập ("Xin chào …") có thể còn
    // đang hiện, và chờ `.toast` bất kỳ thì máy chậm (CI) đọc nhầm lời chào.
    await page.waitForFunction(() => [...document.querySelectorAll('.toast')]
      .some(t => /Đã lưu thực đơn|Không|lỗi/i.test(t.textContent || '')), null, { timeout: 10000 }).catch(() => {});
    const toast = (await page.locator('.toast').allInnerTexts()).join(' | ');
    check('lưu được', /Đã lưu thực đơn/.test(toast), toast);
    await page.waitForFunction(() => [...document.querySelectorAll('#menu-days .card')]
      .some(c => /Chủ nhật, 06\/12/.test(c.innerText) && /Đã chỉnh riêng/.test(c.innerText)), null, { timeout: 8000 }).catch(() => {});
    check('thẻ Chủ nhật giữ món vừa soạn (đã lưu, tải lại)', /Cháo gà ác/.test(await page.inputValue('#tt-mon-5-2'))
      && /Đã chỉnh riêng/.test(await theCN(page).innerText()), await page.inputValue('#tt-mon-5-2'));
    await page.click('#menu-seg button:nth-child(2)');
    await page.waitForFunction(() => /07\/12/.test(document.getElementById('mn-ten-tuan')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    check('tuần sau (không học bù): tiêu đề giữ Thứ Hai – Thứ Sáu', await tenTuan(page) === 'Tuần 07/12 – 11/12/2026', await tenTuan(page));
    await ctx.close();
  }

  console.log('\n[2] Gia đình cơ sở 1 xem thực đơn Chủ nhật học bù');
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'phuhuynh', '123456');
    await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await page.waitForSelector('#menu-ngay-seg', { timeout: 8000 });
    await page.waitForSelector('#menu-days .card, #menu-days .empty-state', { timeout: 8000 });
    check('gia đình: dải ngày có CN, không có T7', JSON.stringify(await nutNgay(page))
      === JSON.stringify(['T2', 'T3', 'T4', 'T5', 'T6', 'CN', 'Cả tuần']), await nutNgay(page));
    check('gia đình: tiêu đề tuần kéo tới Chủ nhật học bù', await tenTuan(page) === 'Tuần 30/11 – 06/12/2026', await tenTuan(page));
    check('mở vào thứ Bảy (không học bù) thì đứng ở Thứ Hai như cũ',
      (await page.locator('#menu-ngay-seg button.active').innerText()) === 'T2', await page.locator('#menu-ngay-seg button.active').innerText());
    await page.click('#menu-ngay-seg button[data-ngay="7"]');
    await page.waitForFunction(() => /Chủ nhật, 06\/12/.test(document.querySelector('#menu-days')?.innerText || ''), null, { timeout: 8000 });
    const the = await theCN(page).innerText();
    check('bấm CN: thấy món Chủ nhật học bù kèm nhãn', /Cháo gà ác/.test(the) && /Canh bí đỏ/.test(the) && /Học bù/.test(the), the);
    check('gia đình không có nút Sửa / Soạn', await page.locator('#menu-days .head-action').count() === 0);
    const tran = await khongTranNgang(page);
    check('màn gia đình không tràn ngang (390px)', tran.ok, tran);
    await ctx.close();
  }
  console.log('\n[3] Thẻ Excel: tuần sau có ngày học bù thì nhãn ô chọn tuần kéo tới ngày ấy (Đ280)');
  {
    const hb2 = await req('POST', '/api/ngayhoc/hoc-bu', { cookie: HT, body: { ngay: '2026-12-12', campusId: 'cs1', ten: 'Bù thử' } });
    check('dựng bối cảnh: cơ sở 1 học bù thứ Bảy 12/12', hb2.status === 201, hb2);
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'qlcs1', mkQl);
    await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await page.waitForSelector('#mn-xl-tuan', { timeout: 8000 });
    const tuanXl = await page.locator('#mn-xl-tuan option').allInnerTexts();
    check('thẻ Excel: tuần này tới CN 06/12, tuần sau tới thứ Bảy 12/12, tuần sau nữa giữ Thứ Sáu',
      tuanXl[0] === 'Tuần 30/11 – 06/12/2026 (tuần này)' && tuanXl[1] === 'Tuần 07/12 – 12/12/2026 (tuần sau)'
        && tuanXl[2] === 'Tuần 14/12 – 18/12/2026 (tuần sau nữa)', tuanXl);
    await ctx.close();
  }
  check('không có lỗi JavaScript trên trang', !loiJs.length, loiJs);
} finally {
  await browser.close();
  dung();
  donThuMucTam(DIR);
}
tongKet();
