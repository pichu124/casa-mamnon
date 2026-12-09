// Thang đánh giá theo chương trình (Đ281, phản hồi 09/12 mục 9b) trên trình
// duyệt thật, màn 390px.
//
// Chạy bằng:  node test/thang-theo-ct-giao-dien.test.mjs
//
//   [1] Hiệu trưởng mở Cài đặt đánh giá: thẻ có ba tab; tab Montessori có mức
//       P; mỗi dòng có Ký tự / Tiếng Việt / English / Diễn giải / Tháng sau /
//       Ẩn; mỗi thang bốn mức đang hiện, không có "Chưa quan sát thấy"
//       (chủ dự án chốt 09/12/2026), Montessori còn "Đã vững" ở dạng ẩn;
//       Cambridge S mặc định "Đạt yêu cầu"; không %, không điểm; không cuộn
//       ngang; thẻ bộ mức chung vẫn còn.
//   [2] Sửa chữ mức S ở tab Cambridge, Lưu, tải lại trang: chữ mới còn.
//   [3] Chữ xếp loại: máy chủ từ chối, màn hiện câu giải thích, sổ không đổi.
//   [4] Thêm một mức mới ở tab Thể chất, lưu được.
//   [5] Quản lý cơ sở chỉ đọc: không ô nhập, không nút lưu.
//   [6] Không lỗi JS nào.
import path from 'path';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoReq, taoLogin, taoBoDem,
  CHROMIUM, tatBannerMoiCai, taoQuanTri, khoaVaoCoSo, datChucVu,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('thang-theo-ct-gd');
sinhDuLieu(DIR);
const mk = { ht: taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong'), ql: taoQuanTri(DIR, 'Quản Lý CS1', 'tctgd_ql') };
datChucVu(DIR, 'hieutruong', 'hieu-truong');
khoaVaoCoSo(DIR, 'tctgd_ql', 'cs1'); datChucVu(DIR, 'tctgd_ql', 'quanly-coso');

const ANH = process.env.ANH_DIR || '';
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9742), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang(user, pass) {
  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(`${user}: ${e.message}`));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', user);
  await page.fill('#lg-pass', pass);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
  return { ctx, page };
}
const khongCuonNgang = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
async function choToast(page, re) {
  await page.waitForSelector(`.toast >> text=/${re.source}/`, { timeout: 8000 }).catch(() => {});
  return (await page.locator('.toast').allInnerTexts()).join(' | ');
}
async function moTab(page) {
  await page.goto(`${sv.BASE}/#/admin/danhgia`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#ad-tct-ds .ad-tct-muc', { timeout: 10000 });
}
async function chonCt(page, ct) {
  await page.click(`#ad-tct-tabs [data-ct="${ct}"]`);
  await page.waitForSelector(`#ad-tct-tabs [data-ct="${ct}"].active`, { timeout: 5000 });
}
const dong = (page, ma) => page.locator(`#ad-tct-ds .ad-tct-muc[data-ma="${ma}"]`);

try {
  for (const [u, m] of [['hieutruong', mk.ht], ['tctgd_ql', mk.ql]]) {
    const d = await login(u, m);
    await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  }
  const HT = (await login('hieutruong', 'quantri2026')).cookie;
  const thang = async (ct) => ((await req('GET', '/api/admin/nhan-danh-gia', { cookie: HT })).data.boMucCt || {})[ct] || [];

  // =========================================================================
  console.log('\n[1] Hiệu trưởng mở thẻ thang theo chương trình (390px)');
  {
    const { ctx, page } = await moTrang('hieutruong', 'quantri2026');
    await moTab(page);
    const tabs = (await page.locator('#ad-tct-tabs [data-ct]').allInnerTexts()).map(t => t.trim());
    check('ba tab: Cô phụ trách – Montessori & KNS / Cô nước ngoài – Cambridge / Thể chất',
      tabs.join(' | ') === 'Cô phụ trách – Montessori & KNS | Cô nước ngoài – Cambridge | Thể chất', tabs);
    check('mở ra ở tab Montessori', await page.locator('#ad-tct-tabs [data-ct="chu-nhiem"].active').count() === 1);
    const p = dong(page, 'da-gioi-thieu');
    check('tab Montessori có mức P "Đã giới thiệu"',
      await p.locator('.ad-tct-kytu').inputValue() === 'P' && await p.locator('.ad-tct-nhan').inputValue() === 'Đã giới thiệu');
    check('mỗi dòng có ô Ký tự, Tiếng Việt, English, Diễn giải, Tháng sau',
      await p.locator('.ad-tct-kytu').count() === 1 && await p.locator('.ad-tct-nhan').count() === 1
      && await p.locator('.ad-tct-en').inputValue() === 'Presented' && await p.locator('.ad-tct-dg').count() === 1
      && await p.locator('.ad-tct-vt').count() === 1);
    const vai = (await p.locator('.ad-tct-vt option').allInnerTexts()).map(t => t.trim());
    check('"Tháng sau" có Dạy mới · Ôn tập · Vào Bài đã hoàn thành',
      vai.join(' · ') === 'Dạy mới · Ôn tập · Vào Bài đã hoàn thành', vai);
    check('mức P: tháng sau Ôn tập', await p.locator('.ad-tct-vt').inputValue() === 'on-tap');
    check('mức P có nút Ẩn', await p.locator('[data-an]').count() === 1);
    const dangHien = async () => {
      const ra = [];
      for (const d of await page.locator('#ad-tct-ds .ad-tct-muc').all()) {
        if ((await d.locator('[data-an]').innerText()).trim() === 'Ẩn') ra.push(await d.locator('.ad-tct-kytu').inputValue());
      }
      return ra.join(' ');
    };
    check('Montessori: bốn mức đang hiện NA P W M', await dangHien() === 'NA P W M', await dangHien());
    check('Montessori còn "Đã vững" ở dạng ẩn, có nút Hiện lại',
      /Đã ẩn/.test(await dong(page, 'da-vung').innerText())
      && (await dong(page, 'da-vung').locator('[data-an]').innerText()).trim() === 'Hiện lại');
    check('không có dòng "Chưa quan sát thấy"', await page.locator('#ad-tct-ds .ad-tct-muc[data-ma="chua-quan-sat-thay"]').count() === 0
      && !/Chưa quan sát thấy/.test(await page.locator('#ad-tct').innerText()));
    await chonCt(page, 'nuoc-ngoai');
    check('Cambridge: bốn mức NA W S M, S là "Đạt yêu cầu"', await dangHien() === 'NA W S M'
      && await dong(page, 'da-vung').locator('.ad-tct-nhan').inputValue() === 'Đạt yêu cầu', await dangHien());
    await chonCt(page, 'the-chat');
    check('Thể chất: bốn mức NA N S M', await dangHien() === 'NA N S M', await dangHien());
    await chonCt(page, 'chu-nhiem');
    const tho = await page.locator('#ad-tct').innerText();
    check('không phần trăm, không điểm, không xếp hạng', !/%|điểm|xếp hạng|xếp loại/i.test(tho), tho.slice(0, 400));
    check('thẻ bộ mức chung vẫn còn ngay trên', await page.locator('#ad-ndg-bo-muc').count() === 1);
    check('390px: không cuộn ngang', await khongCuonNgang(page));
    if (ANH) await page.locator('#ad-tct').screenshot({ path: path.join(ANH, 'thang-ct-montessori.png') });
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Sửa mức S ở tab Cambridge, tải lại vẫn còn');
  {
    const { ctx, page } = await moTrang('hieutruong', 'quantri2026');
    await moTab(page);
    await chonCt(page, 'nuoc-ngoai');
    const s = dong(page, 'da-vung');
    check('tab Cambridge có mức S', await s.locator('.ad-tct-kytu').inputValue() === 'S');
    check('Cambridge không có mức P', await dong(page, 'da-gioi-thieu').count() === 0);
    await s.locator('.ad-tct-nhan').fill('Làm được chắc chắn');
    await s.locator('.ad-tct-en').fill('Secure');
    check('390px: tab Cambridge không cuộn ngang', await khongCuonNgang(page));
    if (ANH) await page.locator('#ad-tct').screenshot({ path: path.join(ANH, 'thang-ct-cambridge.png') });
    await page.click('#ad-tct-luu');
    const t = await choToast(page, /Đã lưu thang/);
    check('lưu được', /Đã lưu thang/.test(t), t);
    const dsS = (await thang('nuoc-ngoai')).find(m => m.ma === 'da-vung');
    check('máy chủ có chữ mới cho mức S', dsS && dsS.nhan === 'Làm được chắc chắn' && dsS.nhanEn === 'Secure', dsS);
    check('lưu xong vẫn đứng ở tab Cambridge', await page.locator('#ad-tct-tabs [data-ct="nuoc-ngoai"].active').count() === 1);

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('#ad-tct-ds .ad-tct-muc', { timeout: 10000 });
    await chonCt(page, 'nuoc-ngoai');
    check('tải lại trang: mức S vẫn mang chữ mới',
      await dong(page, 'da-vung').locator('.ad-tct-nhan').inputValue() === 'Làm được chắc chắn'
      && await dong(page, 'da-vung').locator('.ad-tct-en').inputValue() === 'Secure');
    await chonCt(page, 'chu-nhiem');
    check('tab Montessori không bị đổi theo', await dong(page, 'da-vung').locator('.ad-tct-nhan').inputValue() === 'Đã vững');
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Chữ xếp loại bị từ chối');
  {
    const truoc = JSON.stringify(await thang('nuoc-ngoai'));
    const { ctx, page } = await moTrang('hieutruong', 'quantri2026');
    await moTab(page);
    await chonCt(page, 'nuoc-ngoai');
    await dong(page, 'vuot-troi').locator('.ad-tct-nhan').fill('Giỏi');
    await page.click('#ad-tct-luu');
    const t1 = await choToast(page, /không xếp các bé/);
    check('chữ xếp loại tiếng Việt: màn hiện câu giải thích của máy chủ', /không xếp các bé trên dưới nhau/.test(t1), t1);
    await dong(page, 'vuot-troi').locator('.ad-tct-nhan').fill('Thuần thục');
    await dong(page, 'vuot-troi').locator('.ad-tct-en').fill('Excellent');
    await page.click('#ad-tct-luu');
    const t2 = await choToast(page, /tiếng Anh/);
    check('chữ xếp loại tiếng Anh: bị từ chối', /tiếng Anh/.test(t2), t2);
    check('sổ không đổi', JSON.stringify(await thang('nuoc-ngoai')) === truoc);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] Thêm mức mới ở tab Thể chất');
  {
    const { ctx, page } = await moTrang('hieutruong', 'quantri2026');
    await moTab(page);
    await chonCt(page, 'the-chat');
    const truoc = await page.locator('#ad-tct-ds .ad-tct-muc').count();
    await page.click('#ad-tct-them');
    const moi = page.locator('#ad-tct-ds .ad-tct-muc').last();
    check('có thêm một dòng ghi "Mức mới"', await page.locator('#ad-tct-ds .ad-tct-muc').count() === truoc + 1
      && /Mức mới/.test(await moi.innerText()));
    await moi.locator('.ad-tct-kytu').fill('TL');
    await moi.locator('.ad-tct-nhan').fill('Tự tin vận động');
    await moi.locator('.ad-tct-en').fill('Confident mover');
    await moi.locator('.ad-tct-dg').fill('Con tự tin thử động tác mới.');
    await moi.locator('.ad-tct-vt').selectOption('hoan-thanh');
    await page.click('#ad-tct-luu');
    const t = await choToast(page, /Đã lưu thang/);
    check('lưu được', /Đã lưu thang/.test(t), t);
    const tl = (await thang('the-chat')).find(m => m.kyTu === 'TL');
    check('máy chủ có mức TL, vai trò Vào Bài đã hoàn thành', tl && tl.vaiTro === 'hoan-thanh' && /^muc_/.test(tl.ma), tl);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[5] Quản lý cơ sở chỉ đọc');
  {
    const { ctx, page } = await moTrang('tctgd_ql', 'quantri2026');
    await moTab(page);
    await chonCt(page, 'nuoc-ngoai');
    const tho = await page.locator('#ad-tct').innerText();
    check('thấy chữ của mức S và tháng sau', /S · Làm được chắc chắn/.test(tho) && /Tháng sau: Ôn tập/.test(tho), tho.slice(0, 500));
    check('không ô nhập, không nút lưu, không nút thêm',
      await page.locator('.ad-tct-kytu').count() === 0 && await page.locator('#ad-tct-luu').count() === 0
      && await page.locator('#ad-tct-them').count() === 0);
    check('390px: không cuộn ngang', await khongCuonNgang(page));
    await ctx.close();
  }

  console.log('\n[6] Không lỗi JS');
  check('không lỗi JS nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Thang đánh giá theo chương trình — giao diện');
