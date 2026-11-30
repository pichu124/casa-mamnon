// Tin "Câu chuyện về <bé>" mở Hành trình của ĐÚNG BÉ (Đ262a, cùng lỗi Đ262b).
//
// Chạy bằng:  node test/hanh-trinh-cham-tin-giao-dien.test.mjs
//
// Máy chủ gửi tin câu chuyện kèm địa chỉ `#/hanhtrinh/<mã bé>`
// (`baoGiaDinhCauChuyen`, bài máy chủ album-che-do canh địa chỉ ấy). Màn
// Hành trình của gia đình đọc theo "bé đang chọn" và bỏ qua mã bé trong địa
// chỉ — nhà hai con chạm tin về bé thứ hai là đọc Hành trình của bé kia.
//
// Vai `phuhuynh` (hai con: s1, s2). Mọi tin trong bài là của s2 — bé THỨ HAI.
//   [1] Mở app mới tinh ở địa chỉ của tin → Hành trình của s2, máy chủ được
//       hỏi đúng s2; địa chỉ về `#/hanhtrinh` trơn.
//   [2] Chạm MỘT lần vào dòng tin trong màn Thông báo (đang chọn s1) → s2.
//   [3] Vào từ tin rồi vẫn bấm sang bé kia được.
//   [4] Mã trong địa chỉ không phải con của tài khoản → bỏ qua, không đổi bé;
//       địa chỉ tab (`#/hanhtrinh/nuoc-ngoai`) vẫn mở tab như cũ.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('hanh-trinh-cham-tin-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh']);
const TIEU_DE = 'Câu chuyện về bé thứ hai: Đ262a thử chạm tin';
{
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare(`INSERT INTO thongbao_be (id, studentId, loai, tieuDe, noiDung, hash, nguoiTao, taoLuc)
             VALUES ('tbb_d262a_ht', 's2', 'hanh-trinh', ?, 'Cô vừa kể một câu chuyện về con.', '#/hanhtrinh/s2', 't2', ?)`)
    .run(TIEU_DE, new Date().toISOString());
  c.close();
}
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7530), dir: DIR });
const req = taoReq(sv.BASE);
const ph = (await taoLogin(req)('phuhuynh', '123456')).cookie;
const tin = ((await req('GET', '/api/notifications/rieng-be', { cookie: ph })).data || []).find(n => n.id === 'tbb_d262a_ht');
check('dựng cảnh — gia đình có tin câu chuyện của s2, địa chỉ #/hanhtrinh/s2', tin && tin.hash === '#/hanhtrinh/s2', tin);

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
async function moTrang() {
  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  }));
  await ctx.addCookies([{ name: ph.split('=')[0], value: ph.split('=').slice(1).join('='), url: sv.BASE }]);
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  const hoi = [];
  page.on('request', (r) => {
    const m = /\/api\/hanhtrinh\?studentId=([^&]+)/.exec(r.url());
    if (m) hoi.push(decodeURIComponent(m[1]));
  });
  return { ctx, page, hoi };
}
const man = page => page.evaluate(() => ({
  hash: location.hash,
  be: App.state.currentStudentId,
  chip: ((document.querySelector('#view .student-chip.active') || {}).textContent || '').trim(),
  tieuDe: ((document.querySelector('#view h1, #view h2, #view .page-title')) || {}).textContent || '',
}));
async function choBe(page, be, ms = 6000) {
  const het = Date.now() + ms;
  let m = await man(page);
  while ((m.be !== be || !/Hành trình/.test(m.tieuDe)) && Date.now() < het) {
    await page.waitForTimeout(150);
    m = await man(page);
  }
  await page.waitForTimeout(1200);
  return man(page);
}

try {
  // =========================================================================
  console.log('\n[1] Mở app mới tinh ở địa chỉ của tin');
  {
    const { ctx, page, hoi } = await moTrang();
    await page.goto(`${sv.BASE}/${tin.hash}`);
    const m = await choBe(page, 's2');
    check('ra Hành trình của bé s2 (bé thứ hai)', m.be === 's2' && /Hành trình/.test(m.tieuDe), m);
    check('máy chủ được hỏi đúng s2, lần hỏi cuối là s2', hoi.length > 0 && hoi[hoi.length - 1] === 's2', hoi);
    check('địa chỉ về #/hanhtrinh trơn (không giữ mã bé)', m.hash === '#/hanhtrinh', m.hash);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Chạm một lần vào dòng tin trong màn Thông báo');
  {
    const { ctx, page, hoi } = await moTrang();
    await page.goto(`${sv.BASE}/#/`);
    await page.waitForSelector('.tile-grid', { timeout: 10000 });
    await page.evaluate(() => { App.state.currentStudentId = 's1'; });
    await page.click('#bottom-nav button:has-text("Thông báo")');
    const dong = page.locator('#view .list-row', { hasText: TIEU_DE }).first();
    await dong.waitFor({ timeout: 10000 });
    await page.waitForTimeout(300);
    await dong.click();
    const m = await choBe(page, 's2');
    check('đang chọn s1, chạm tin của s2 → Hành trình của s2', m.be === 's2' && /Hành trình/.test(m.tieuDe)
      && hoi[hoi.length - 1] === 's2', { ...m, hoi });

    // =======================================================================
    console.log('\n[3] Vào từ tin rồi vẫn bấm sang bé kia được');
    const chip = page.locator('#view .student-chip', { hasText: 'Nguyễn Bảo An' }).first();
    const coChip = await chip.count() > 0;
    if (coChip) await chip.click();
    const m2 = await choBe(page, 's1');
    check('bấm bé kia → màn đổi sang s1, máy chủ được hỏi s1', coChip && m2.be === 's1' && hoi[hoi.length - 1] === 's1',
      { coChip, ...m2, hoi });
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] Mã không phải con của tài khoản thì bỏ qua; địa chỉ tab vẫn như cũ');
  {
    const { ctx, page } = await moTrang();
    await page.goto(`${sv.BASE}/#/`);
    await page.waitForSelector('.tile-grid', { timeout: 10000 });
    await page.evaluate(() => { App.state.currentStudentId = 's1'; });
    await page.goto(`${sv.BASE}/#/hanhtrinh/s9`);
    const m = await choBe(page, 's1');
    check('#/hanhtrinh/s9 (con nhà khác) → vẫn bé s1, không lỗi', m.be === 's1' && /Hành trình/.test(m.tieuDe), m);
    await page.goto(`${sv.BASE}/#/hanhtrinh/nuoc-ngoai`);
    await page.waitForTimeout(1500);
    const tab = await page.evaluate(() => ((document.querySelector('#ht-ph-tabs button.active, #ht-ph-tabs .active')) || {}).textContent || '');
    check('#/hanhtrinh/nuoc-ngoai vẫn mở tab Cambridge', /Cambridge/.test(tab), tab);
    await ctx.close();
  }
} catch (err) {
  console.error(err);
  check('bài chạy hết không ném lỗi', false, err.message);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
tongKet();
