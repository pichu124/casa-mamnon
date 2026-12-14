// Bài canh PHẢN HỒI 14/12 (Đ287) trên trình duyệt thật.
//
// Chạy bằng:  node test/ke-hoach-chon-vai-be-giao-dien.test.mjs   (nằm trong test:giao-dien)
//
//   [1] Kho bài (quản trị): phần Cambridge chỉ còn lộ trình — không còn dòng
//       "Bài Cambridge ngoài lộ trình tuần", không khối Cambridge cũ. Phần
//       Montessori & Kỹ năng sống luôn có khối "Tiếng Việt" và "Tiếng Anh"
//       (kể cả khi môn chưa có bài), mỗi khối có tệp mẫu / nút nạp riêng;
//       "Tiếng Anh" ghi "chỉ nhà trẻ", lọc lứa 4–5 thì khối Tiếng Anh ẩn.
//       Hộp "Thêm bài học": không còn Cambridge; chọn Ngôn ngữ › Tiếng Anh thì
//       ô lứa mẫu giáo bị khoá.
//   [2] Lập kế hoạch (cô): ô Bé có "Chọn vài bé…" → tích 2 bé → ô ghi
//       "2 bé đã chọn: …", màn chỉ còn 2 thẻ bé, đường tắt và nút Lưu ghi
//       "2 bé đã chọn"; "Đặt một kế hoạch cho 2 bé đã chọn" chỉ ghi cho 2 bé
//       đó; Xuất Excel gửi kèm 2 bé. Chọn lại còn 1 bé → như chọn thẳng bé đó.
//   [3] Khổ 390px: hộp chọn bé không tràn ngang; không lỗi JavaScript.
//
// Phần máy chủ có `test/ke-hoach-chon-vai-be-1412.test.mjs`.
import { chromium } from 'playwright';
import path from 'path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, batPhanHe, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-chon-vai-be-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'cvbg_ht');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8344), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
{
  const d = await login('cvbg_ht', mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
}
const QL = (await login('cvbg_ht', 'quantri2026')).cookie;
const GV = (await login('giaovien', '123456')).cookie;
const THANG = HOM_NAY().slice(0, 7);
const csdl = (fn) => { const c = new Database(path.join(DIR, 'school.db')); try { return fn(c); } finally { c.close(); } };

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
async function vao(user, pass, viewport = { width: 1280, height: 900 }, mobile = false) {
  const ctx = await tatBannerMoiCai(await browser.newContext(mobile
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', user);
  await page.fill('#lg-pass', pass);
  await page.click('button[type=submit]');
  await page.waitForFunction((u) => window.App && App.state.user && App.state.user.username === u, user, { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = '#/kehoachbe'; });
  await page.waitForTimeout(1200);
  return { ctx, page };
}
const tieuDe = async (page) => (await page.locator('details.kb-khoi > summary').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());

try {
  // Môn Tiếng Việt chưa có bài nào: khối vẫn phải hiện. Kho nạp lười ở lần
  // gọi đầu, nên gọi một lần rồi mới làm rỗng môn đó trong CSDL thử này.
  await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL });
  csdl(c => {
    const ids = c.prepare("SELECT baiHocId AS id FROM kehoachbe_baihoc_con WHERE linhVucCon = 'ngon-ngu-viet'").all().map(r => r.id);
    for (const id of ids) {
      for (const bang of ['kehoachbe_muc_bai', 'kehoachbe_baihoc_con', 'kehoachbe_baihoc_lua']) {
        c.prepare(`DELETE FROM ${bang} WHERE baiHocId = ?`).run(id);
      }
      c.prepare('DELETE FROM kehoachbe_baihoc WHERE id = ?').run(id);
    }
  });
  // Máy của trường đã nạp lộ trình Cambridge: dựng một mục tiêu lộ trình (máy
  // chưa có lộ trình thì khối Cambridge cũ giữ như trước —
  // test/phan-hoi-2010-kho-bai-hoc-giao-dien canh vế đó).
  csdl(c => {
    const bai = c.prepare("SELECT b.id FROM kehoachbe_baihoc b JOIN kehoachbe_baihoc_con k ON k.baiHocId = b.id WHERE b.gocLinhVuc = 'cambridge' AND k.linhVucCon = 'cam-toan' LIMIT 1").get();
    c.prepare("INSERT INTO kehoachbe_lotrinh_muctieu (baiHocId, lua, linhVucCon, ma, taoLuc) VALUES (?, '4-5', 'cam-toan', '2Mn.01', '2026-12-01')").run(bai.id);
  });
  check('CSDL thử: môn Tiếng Việt không còn bài',
    csdl(c => c.prepare("SELECT COUNT(*) AS n FROM kehoachbe_baihoc_con WHERE linhVucCon = 'ngon-ngu-viet'").get().n) === 0);

  // =========================================================================
  console.log('\n[1] Kho bài: Cambridge chỉ còn lộ trình; Tiếng Việt / Tiếng Anh');
  {
    const { ctx, page } = await vao('cvbg_ht', 'quantri2026');
    await page.click('#kb-tabs [data-tab="baihoc"]');
    await page.waitForTimeout(1200);
    const td = await tieuDe(page);
    check('không còn dòng "Bài Cambridge ngoài lộ trình tuần"', await page.locator('.kb-lt-ngoai').count() === 0
      && !/ngoài lộ trình tuần/i.test(await page.locator('#kb-than').innerText()));
    check('không còn khối Cambridge nào trong kho (Communication / Maths / Let\'s Explore / nút nạp Cambridge)',
      !td.some(t => /^(Communication and Language|Maths|Let's Explore)/.test(t)) && await page.locator('[data-nap-goc="cambridge"]').count() === 0, td);
    const tv = td.find(t => /^Tiếng Việt/.test(t)) || '';
    const ta = td.find(t => /^Tiếng Anh/.test(t)) || '';
    check('khối "Tiếng Việt · 0 bài" hiện dù chưa có bài', tv === 'Tiếng Việt · 0 bài', td);
    check('khối "Tiếng Anh" ghi "chỉ nhà trẻ"', /^Tiếng Anh · \d+ bài · chỉ nhà trẻ$/.test(ta), ta);
    const khoiTa = page.locator('details.kb-khoi[data-con="ngon-ngu-anh"]');
    check('khối Tiếng Anh: "Tải tệp mẫu Tiếng Anh" (kèm mã môn) và "Nạp Excel vào Tiếng Anh"',
      /Tải tệp mẫu Tiếng Anh/.test(await khoiTa.locator('[data-mau-goc]').textContent())
        && /goc=tieng-viet&con=ngon-ngu-anh$/.test(await khoiTa.locator('[data-mau-goc]').getAttribute('href'))
        && /Nạp Excel vào Tiếng Anh/.test(await khoiTa.locator('[data-nap-goc]').textContent())
        && await khoiTa.locator('[data-nap-goc]').getAttribute('data-nap-con') === 'ngon-ngu-anh');
    check('khối Toán vẫn như cũ', td.some(t => /^Toán · \d+ bài$/.test(t)), td);

    await page.selectOption('#kb-bh-loc', '4-5');
    await page.waitForTimeout(900);
    const td45 = await tieuDe(page);
    check('lọc lứa 4–5: khối Tiếng Anh ẩn, Tiếng Việt còn', !td45.some(t => /^Tiếng Anh/.test(t)) && td45.some(t => /^Tiếng Việt/.test(t)), td45);
    await page.selectOption('#kb-bh-loc', '0-3');
    await page.waitForTimeout(900);
    check('lọc nhà trẻ: khối Tiếng Anh hiện', (await tieuDe(page)).some(t => /^Tiếng Anh/.test(t)));
    await page.selectOption('#kb-bh-loc', '');
    await page.waitForTimeout(900);

    await page.click('#kb-bh-them');
    await page.waitForSelector('#kb-bh-goc');
    const gocs = await page.locator('#kb-bh-goc option').allInnerTexts();
    check('hộp "Thêm bài học" không còn Cambridge', !gocs.some(g => /Cambridge/i.test(g)) && gocs.length >= 4, gocs);
    await page.selectOption('#kb-bh-goc', 'tieng-viet');
    await page.selectOption('#kb-bh-con', 'ngon-ngu-anh');
    const khoa = await page.$$eval('.kb-bh-lua', os => os.map(o => `${o.value}:${o.disabled ? 'khoa' : 'mo'}`).join(','));
    check('chọn Tiếng Anh: chỉ ô nhà trẻ còn tích được', khoa === '0-3:mo,3-4:khoa,4-5:khoa,5-6:khoa', khoa);
    check('lời gợi ý nói rõ Tiếng Anh chỉ cho nhà trẻ', /chỉ dành cho nhóm nhà trẻ/.test(await page.locator('#kb-bh-lua-goi-y').innerText()));
    await page.selectOption('#kb-bh-con', 'ngon-ngu-viet');
    const mo = await page.$$eval('.kb-bh-lua', os => os.every(o => !o.disabled));
    check('đổi sang Tiếng Việt: mọi ô lứa mở lại', mo);
    await page.screenshot({ path: path.join(DIR, 'kho.png'), fullPage: true });
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Lập kế hoạch: chọn vài bé');
  const ds1 = (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data.danhSach || [];
  const [a, b, c] = ds1;
  check('dữ liệu mẫu: nhóm c1 có ít nhất 3 bé', ds1.length >= 3, ds1.length);
  for (const [vp, mobile, ten] of [[{ width: 1280, height: 900 }, false, '1280px'], [{ width: 390, height: 844 }, true, '390px']]) {
    const { ctx, page } = await vao('giaovien', '123456', vp, mobile);
    const opts = await page.locator('#kb-be option').allInnerTexts();
    check(`${ten}: ô Bé có "Cả nhóm", "Chọn vài bé…" rồi từng bé`, /^Cả nhóm/.test(opts[0]) && opts[1] === 'Chọn vài bé…' && opts.includes(a.hoTen), opts.slice(0, 3));
    await page.selectOption('#kb-be', '__chon-vai');
    await page.waitForSelector('.kb-vai-be');
    check(`${ten}: hộp "Chọn vài bé" liệt kê đủ bé của nhóm`, await page.locator('.kb-vai-be').count() === ds1.length);
    await page.locator(`.kb-vai-be[value="${a.studentId}"]`).check();
    await page.locator(`.kb-vai-be[value="${b.studentId}"]`).check();
    await page.click('#kb-vai-xong');
    await page.waitForTimeout(900);
    const chu = await page.$eval('#kb-be', s => s.options[s.selectedIndex].text);
    check(`${ten}: ô Bé ghi "2 bé đã chọn: …"`, chu === `2 bé đã chọn: ${a.hoTen}, ${b.hoTen}`, chu);
    const soThe = await page.locator('#kb-than .card:has(.kb-vung)').count();
    check(`${ten}: màn chỉ còn 2 thẻ bé`, soThe === 2, soThe);
    const thanChu = await page.locator('#kb-than').innerText();
    check(`${ten}: thẻ của bé thứ ba không còn`, !thanChu.includes(c.hoTen));
    check(`${ten}: đường tắt và nút ghi "2 bé đã chọn"`,
      /Đường tắt cho 2 bé đã chọn/.test(thanChu) && /Đặt một kế hoạch cho 2 bé đã chọn/.test(thanChu)
        && /Lưu nháp 2 bé đã chọn/.test(await page.locator('#kb-luu').innerText())
        && /Gửi quản lý duyệt 2 bé đã chọn/.test(await page.locator('#kb-gui').innerText()));
    const rong = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    check(`${ten}: không tràn ngang`, rong);
    if (mobile) await page.screenshot({ path: path.join(DIR, 'chon-vai-be-390.png'), fullPage: false });

    if (!mobile) {
      await page.click('#kb-xuat-excel');
      const href = await page.getAttribute('#kb-xuat-excel', 'href');
      check('Xuất Excel gửi kèm đúng 2 bé', href.includes(`studentIds=${encodeURIComponent([a.studentId, b.studentId].join(','))}`), href);

      await page.click('#kb-ca-nhom');
      await page.waitForSelector('#kb-cn-luu');
      check('hộp đặt chung ghi "Đặt cho 2 bé đã chọn"', /Đặt cho 2 bé đã chọn/.test(await page.locator('#kb-cn-luu').innerText()));
      const o = page.locator('input[id^="kb-cn-"]').first();
      await o.fill('VÀI BÉ GIAO DIỆN: việc chung (thử)');
      await page.click('#kb-cn-luu');
      await page.waitForTimeout(1500);
      const d = (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data.danhSach || [];
      const co = d.filter(x => (x.ke?.muc || []).some(m => /VÀI BÉ GIAO DIỆN/.test(m.noiDung))).map(x => x.studentId).sort();
      check('đặt chung chỉ ghi cho đúng 2 bé đã chọn', JSON.stringify(co) === JSON.stringify([a.studentId, b.studentId].sort()), co);
      const chuSau = await page.$eval('#kb-be', s => s.options[s.selectedIndex].text);
      check('sau khi đặt: vẫn đang chọn 2 bé', /^2 bé đã chọn/.test(chuSau), chuSau);

      await page.selectOption('#kb-be', '__chon-vai');
      await page.waitForSelector('.kb-vai-be');
      check('mở lại: 2 bé đã tích sẵn', await page.locator('.kb-vai-be:checked').count() === 2);
      await page.locator(`.kb-vai-be[value="${b.studentId}"]`).uncheck();
      await page.click('#kb-vai-xong');
      await page.waitForTimeout(900);
      check('còn 1 bé → như chọn thẳng bé đó', await page.$eval('#kb-be', s => s.value) === a.studentId);
      await page.selectOption('#kb-be', '');
      await page.waitForTimeout(900);
      check('về "Cả nhóm": đường tắt ghi cả nhóm', /Đường tắt cho cả nhóm/.test(await page.locator('#kb-than').innerText()));
      // Vòng rà Đ287: đang chọn vài bé mà chọn thẳng một bé trong ô — dòng
      // "2 bé đã chọn" cũ phải biến mất (bấm vào nó không làm gì).
      await page.selectOption('#kb-be', '__chon-vai');
      await page.waitForSelector('.kb-vai-be');
      await page.locator(`.kb-vai-be[value="${a.studentId}"]`).check();
      await page.locator(`.kb-vai-be[value="${b.studentId}"]`).check();
      await page.click('#kb-vai-xong');
      await page.waitForTimeout(900);
      await page.selectOption('#kb-be', c.studentId);
      await page.waitForTimeout(900);
      const optSau = await page.$$eval('#kb-be option', os => os.map(o => o.value + '=' + o.text));
      check('đang chọn vài bé rồi chọn thẳng một bé: không còn dòng "2 bé đã chọn" cũ, chữ về "Chọn vài bé…"',
        !optSau.some(o => o.startsWith('__da-chon')) && optSau.includes('__chon-vai=Chọn vài bé…')
          && await page.$eval('#kb-be', s => s.value) === c.studentId, optSau.slice(0, 3));
    }
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2b] Chọn vài bé đều là bé nhà trẻ: không hiện tab Cambridge trống');
  {
    // Hai bé cuối của nhóm c1 thành bé dưới 3 tuổi (nhóm không khai mẫu giáo)
    // — bé nhà trẻ không học Cambridge (03/12).
    const [x, y] = ds1.slice(-2);
    csdl(c => { for (const id of [x.studentId, y.studentId]) c.prepare("UPDATE students SET dob = '2025-01-10' WHERE id = ?").run(id); });
    const { ctx, page } = await vao('giaovien', '123456');
    const tabCa = await page.locator('#kb-ct [data-ct]').allInnerTexts();
    await page.selectOption('#kb-be', '__chon-vai');
    await page.waitForSelector('.kb-vai-be');
    await page.locator(`.kb-vai-be[value="${x.studentId}"]`).check();
    await page.locator(`.kb-vai-be[value="${y.studentId}"]`).check();
    await page.click('#kb-vai-xong');
    await page.waitForTimeout(900);
    const tabVai = await page.locator('#kb-ct [data-ct]').allInnerTexts();
    check('cả nhóm có tab Cambridge; chọn 2 bé nhà trẻ thì tab Cambridge không còn',
      tabCa.some(t => /Cambridge|nước ngoài/i.test(t)) && !tabVai.some(t => /Cambridge|nước ngoài/i.test(t)), { tabCa, tabVai });
    check('màn vẫn có 2 thẻ bé đã chọn', await page.locator('#kb-than .card:has(.kb-vung)').count() === 2);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Không lỗi JavaScript');
  check('không lỗi JavaScript trên mọi màn', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
