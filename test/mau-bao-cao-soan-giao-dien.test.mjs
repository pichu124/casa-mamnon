// Bài canh GIAO DIỆN Đ266: trình soạn mẫu báo cáo kiểu Google Form, nạp Excel,
// và hai loại câu mới trên màn của cô và của gia đình. Bấm trên trình duyệt thật.
//
// Chạy bằng:  node test/mau-bao-cao-soan-giao-dien.test.mjs
//
//   1. (390px) Hiệu trưởng tạo mẫu: thêm câu, đổi loại sang Lựa chọn (điền sẵn
//      ba gợi ý), sửa lựa chọn, gõ chữ kiểu thất bại thấy lời nhắc, lưu.
//   2. (390px) Nạp Excel: xem trước rồi lưu; tệp có hàng lỗi thì không có nút lưu.
//   3. (390px) Cô soạn báo cáo: thấy ô trả lời ngắn và hàng nút lựa chọn.
//   4. (390px) Gia đình đọc chữ đã chọn như một nhãn trung tính, không màu đỏ/cam.
//   5. (1280px) Mở lại mẫu đã có báo cáo dùng: màn báo trước; đổi lựa chọn thì
//      app lưu thành bản mới.
//   Mọi màn: không cuộn ngang, không lỗi JavaScript.
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, datChucVu, CHROMIUM, tatBannerMoiCai, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('mau-bao-cao-soan-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap']);
const mkHt = taoQuanTri(DIR, 'Hiệu Trưởng', 'mbcgd_ht');
datChucVu(DIR, 'mbcgd_ht', 'hieu-truong');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9467), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
const DAU = ['Phần', 'Câu hỏi', 'Loại câu hỏi', 'Các lựa chọn (cách nhau bằng dấu ;)', 'Góc kế hoạch (để trống được)'];

async function moTrang(user, pass, rong) {
  const ctx = await tatBannerMoiCai(await browser.newContext(rong === 390
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 900 } }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(`${user}@${rong}: ${e.message}`));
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
async function moTheMau(page) {
  await page.evaluate(() => { location.hash = '#/baocaohoctap'; });
  await page.waitForSelector('#bc-tabs', { timeout: 10000 });
  await page.click('#bc-tabs button[data-tab="mau"]');
  await page.waitForSelector('#bc-them-mau', { timeout: 8000 });
}

try {
  const tam = await login('mbcgd_ht', mkHt);
  await req('POST', '/api/auth/set-new-password', { cookie: tam.cookie, body: { newPassword: 'quantri2026' } });
  const HT = (await login('mbcgd_ht', 'quantri2026')).cookie;
  const mauTheoTen = async (ten) => {
    const m = ((await req('GET', '/api/baocaohoctap/mau?tatCa=1', { cookie: HT })).data?.mau || []).find(x => x.ten === ten);
    return m ? (await req('GET', `/api/baocaohoctap/mau/${m.id}`, { cookie: HT })).data : null;
  };

  // =========================================================================
  console.log('\n[1] 390px — tạo mẫu bằng trình soạn kiểu Google Form');
  {
    const { ctx, page } = await moTrang('mbcgd_ht', 'quantri2026', 390);
    await moTheMau(page);
    const man = await page.locator('#bc-than').innerText();
    check('thẻ Mẫu báo cáo có nút "Tải mẫu Excel" và "Nạp từ Excel"',
      await page.locator('#bm-tai-excel').count() === 1 && await page.locator('#bm-nap-excel').count() === 1);
    check('màn nói rõ mẫu dùng chung cả trường', /Mẫu dùng chung cả trường: sửa ở đây là ba cơ sở cùng đổi\./.test(man), man.slice(0, 300));

    await page.click('#bc-them-mau');
    await page.waitForSelector('#bm-ten', { timeout: 8000 });
    check('trình soạn mở với một thẻ câu hỏi trống', await page.locator('.bm-the').count() === 1);
    check('màn soạn ghi dòng "Mẫu dùng chung cả trường"', /ba cơ sở cùng đổi/.test(await page.locator('#bm-chung').innerText()));
    check('không còn ô gõ "Mục lớn | Tiêu đề" cũ', await page.locator('#bm-dong').count() === 0);
    await page.fill('#bm-ten', 'Mẫu Google Form thử');
    await page.selectOption('#bm-loai', 'hocky');
    await page.fill('#bm-tu', '0');
    await page.fill('#bm-den', '240');
    const the = (i) => page.locator('.bm-the').nth(i);
    await the(0).locator('.bm-tieu-de').fill('Một điều con thích nhất');
    await the(0).locator('.bm-nhom').fill('I. TỰ PHỤC VỤ');
    await the(0).locator('.bm-kieu').selectOption('ngan');
    check('đổi loại xong chữ vừa gõ vẫn còn', await the(0).locator('.bm-tieu-de').inputValue() === 'Một điều con thích nhất');

    await page.click('#bm-them-cau');
    check('bấm "Thêm câu hỏi" thì có thẻ thứ hai', await page.locator('.bm-the').count() === 2);
    check('câu mới nhận sẵn phần của câu trước', await the(1).locator('.bm-nhom').inputValue() === 'I. TỰ PHỤC VỤ');
    await the(1).locator('.bm-tieu-de').fill('Tự xúc cơm');
    await the(1).locator('.bm-kieu').selectOption('chon');
    const lc = async () => the(1).locator('.bm-lc').evaluateAll(os => os.map(o => o.value));
    check('đổi sang "Lựa chọn" thì điền sẵn ba gợi ý',
      JSON.stringify(await lc()) === JSON.stringify(['Đã làm được', 'Đang tập', 'Cần thực hành thêm']), await lc());

    await the(1).locator('.bm-lc').nth(2).fill('chua dat');
    const nhac = the(1).locator('.bm-nhac');
    check('gõ chữ kiểu thất bại (không dấu) thì thấy lời nhắc ngay',
      await nhac.isVisible() && /Đang tập/.test(await nhac.innerText()), await nhac.innerText().catch(() => ''));
    const mauNhac = await nhac.evaluate(e => getComputedStyle(e).color);
    check('lời nhắc không tô đỏ', !/rgb\((1[5-9]\d|2\d\d), ([0-9]|[1-7]\d), ([0-9]|[1-7]\d)\)/.test(mauNhac), mauNhac);
    await the(1).locator('.bm-lc').nth(2).fill('Đang làm quen');
    check('sửa thành chữ khác thì lời nhắc tắt', !(await nhac.isVisible()));

    await the(1).locator('[data-them-lc]').click();
    check('bấm "Thêm lựa chọn" thì có ô thứ tư', (await lc()).length === 4, await lc());
    await the(1).locator('.bm-lc').nth(3).fill('Thích tự làm');
    await the(1).locator('[data-xoa-lc="3"]').click();
    check('bấm ✕ thì ô lựa chọn ấy mất, ba ô kia giữ chữ',
      JSON.stringify(await lc()) === JSON.stringify(['Đã làm được', 'Đang tập', 'Đang làm quen']), await lc());

    await page.click('#bm-them-cau');
    await the(2).locator('.bm-tieu-de').fill('Câu sẽ xoá');
    await the(2).locator('.bm-nhom').fill('II. VẬN ĐỘNG');
    await the(2).locator('[data-len="2"]').click();
    check('nút "Lên" đổi chỗ câu', await the(1).locator('.bm-tieu-de').inputValue() === 'Câu sẽ xoá');
    check('câu hỏi gom theo phần, mỗi đoạn phần có tiêu đề',
      (await page.locator('.bm-phan').allInnerTexts()).join('|') === 'I. TỰ PHỤC VỤ|II. VẬN ĐỘNG|I. TỰ PHỤC VỤ',
      await page.locator('.bm-phan').allInnerTexts());
    await the(1).locator('[data-xoa-cau="1"]').click();
    check('nút "Xoá" bỏ câu, còn hai câu', await page.locator('.bm-the').count() === 2
      && await the(1).locator('.bm-tieu-de').inputValue() === 'Tự xúc cơm');
    await the(0).locator('[data-nhan-ban="0"]').click();
    check('nút "Nhân bản" chép câu ngay bên dưới', await page.locator('.bm-the').count() === 3
      && await the(1).locator('.bm-tieu-de').inputValue() === 'Một điều con thích nhất');
    await the(1).locator('[data-xoa-cau="1"]').click();
    check('390px: trình soạn không cuộn ngang', await khongCuonNgang(page));

    await page.click('#bm-luu');
    const t = await choToast(page, /Đã lưu mẫu/);
    check('bấm Lưu: báo "Đã lưu mẫu"', /Đã lưu mẫu/.test(t), t);
    const m = await mauTheoTen('Mẫu Google Form thử');
    check('máy chủ có mẫu với đúng hai câu, đúng loại',
      JSON.stringify((m?.dong || []).map(d => [d.tieuDe, d.kieu])) === JSON.stringify([['Một điều con thích nhất', 'ngan'], ['Tự xúc cơm', 'chon']]), m?.dong);
    check('và đúng ba lựa chọn đã sửa',
      JSON.stringify(m?.dong?.[1]?.luaChon) === JSON.stringify(['Đã làm được', 'Đang tập', 'Đang làm quen']), m?.dong?.[1]);
    check('lưu xong quay về danh sách mẫu', await page.locator('[data-sua]').count() >= 1);

    // =======================================================================
    console.log('\n[2] 390px — nạp Excel: xem trước rồi lưu');
    const napTep = async (buffer) => {
      await page.setInputFiles('#bm-xl-file', { name: 'mau-bao-cao.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer });
      await page.waitForSelector('#bm-xl-xem', { timeout: 10000 });
    };
    await napTep(xlsx.ghi([{ ten: 'Mẫu báo cáo', dongTieuDe: true, hang: [DAU,
      ['I', 'Con kể chuyện', 'Đoạn văn', '', ''],
      ['I', 'Câu chữ chê', 'Lựa chọn', 'Đang tập; khong dat', ''],
    ] }]));
    const hopLoi = await page.locator('#modal-overlay').innerText();
    check('tệp có hàng lỗi: xem trước chỉ ra hàng 3 cần sửa', /Cần sửa/.test(hopLoi) && /Hàng 3/.test(hopLoi), hopLoi.slice(0, 400));
    check('và KHÔNG có nút lưu', await page.locator('#bm-xl-luu').count() === 0 && await page.locator('#bm-xl-con-loi').count() === 1);
    await page.evaluate(() => UI.closeModal());

    await napTep(xlsx.ghi([{ ten: 'Mẫu báo cáo', dongTieuDe: true, hang: [DAU,
      ['I. TỰ PHỤC VỤ', 'Con thích gì ở lớp', 'Trả lời ngắn', '', ''],
      ['II. VẬN ĐỘNG', 'Tự cất giày', 'Lựa chọn', 'Đã làm được; Đang tập', ''],
    ] }]));
    const hop = await page.locator('#bm-xl-xem').innerText();
    check('xem trước liệt kê câu hỏi đọc được kèm loại và lựa chọn',
      /Con thích gì ở lớp/.test(hop) && /Trả lời ngắn/.test(hop) && /Đã làm được · Đang tập/.test(hop), hop);
    check('390px: hộp xem trước không cuộn ngang', await khongCuonNgang(page));
    await page.fill('#bm-xl-ten', 'Mẫu từ Excel giao diện');
    await page.click('#bm-xl-luu');
    const t2 = await choToast(page, /Đã lưu mẫu từ tệp Excel/);
    check('bấm Lưu: báo đã lưu mẫu từ tệp Excel', /Đã lưu mẫu từ tệp Excel/.test(t2), t2);
    const mx = await mauTheoTen('Mẫu từ Excel giao diện');
    check('máy chủ có mẫu từ Excel đúng hai câu', JSON.stringify((mx?.dong || []).map(d => d.kieu)) === JSON.stringify(['ngan', 'chon']), mx?.dong);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] 390px — cô soạn báo cáo: ô ngắn và nút lựa chọn');
  let banId = null;
  {
    const { ctx, page } = await moTrang('giaovien', '123456', 390);
    await page.evaluate(() => { location.hash = '#/baocaohoctap'; });
    await page.waitForSelector('#bc-loai', { timeout: 10000 });
    await page.selectOption('#bc-loai', 'hocky');
    await page.waitForSelector('[data-tao="s1"]', { timeout: 8000 });
    await page.click('[data-tao="s1"]');
    await page.waitForSelector('#bc-luu', { timeout: 8000 });
    const oNgan = page.locator('input[data-chu]');
    check('ô "Trả lời ngắn" là ô một dòng, tối đa 200 ký tự',
      await oNgan.count() === 1 && await oNgan.getAttribute('maxlength') === '200');
    const nut = page.locator('[data-chon-cua] button');
    check('câu "Lựa chọn" hiện đúng ba nút lựa chọn',
      JSON.stringify(await nut.allInnerTexts()) === JSON.stringify(['Đã làm được', 'Đang tập', 'Đang làm quen']), await nut.allInnerTexts());
    await oNgan.fill('Con thích tô màu');
    await page.locator('[data-chon-cua] button', { hasText: 'Đang tập' }).click();
    check('bấm một lựa chọn thì nút ấy sáng lên', await page.locator('[data-chon-cua] button.active').innerText() === 'Đang tập');
    const mauNut = await page.locator('[data-chon-cua] button.active').evaluate(e => getComputedStyle(e).color);
    check('nút đã chọn không tô đỏ hay cam', !/rgb\((1[5-9]\d|2\d\d), ([0-9]|[1-9]\d|1[0-7]\d), ([0-9]|[1-7]\d)\)/.test(mauNut), mauNut);
    check('390px: màn soạn không cuộn ngang', await khongCuonNgang(page));
    // Đ270: không còn ô "Ở nhà gia đình chơi cùng con" và không còn bị chặn gửi
    // vì thiếu nó (chủ dự án bỏ 02/12).
    await page.click('#bc-gui');
    const t = await choToast(page, /Đã gửi quản lý duyệt/);
    check('cô gửi quản lý duyệt được', /Đã gửi quản lý duyệt/.test(t), t);
    const cua = (await req('GET', '/api/baocaohoctap/cua-be?studentId=s1', { cookie: HT })).data?.ban || [];
    banId = (cua.find(b => b.loai === 'hocky') || {}).id;
    const ban = (await req('GET', `/api/baocaohoctap/ban/${banId}`, { cookie: HT })).data?.ban;
    check('máy chủ lưu đúng chữ ô ngắn và chữ đã chọn',
      JSON.stringify((ban?.dong || []).map(d => d.chu)) === JSON.stringify(['Con thích tô màu', 'Đang tập']), ban?.dong);
    const duyet = await req('POST', `/api/baocaohoctap/ban/${banId}/duyet`, { cookie: HT, body: { quyetDinh: 'da-duyet' } });
    check('hiệu trưởng duyệt bản', duyet.status === 200, duyet.data);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] 390px — gia đình đọc chữ đã chọn, nhãn trung tính');
  {
    const { ctx, page } = await moTrang('phuhuynh', '123456', 390);
    await page.evaluate(() => { location.hash = '#/baocaohoctap/be/s1'; });
    await page.waitForSelector(`[data-mo="${banId}"]`, { timeout: 10000 });
    await page.click(`[data-mo="${banId}"]`);
    await page.waitForSelector('#bc-ve-ds', { timeout: 8000 });
    const nhan = page.locator('.bc-da-chon .badge');
    check('gia đình thấy chữ đã chọn "Đang tập" như một nhãn', await nhan.count() === 1 && (await nhan.innerText()).trim() === 'Đang tập');
    check('nhãn màu trung tính (xám), không đỏ, không cam',
      /\bgray\b/.test(await nhan.getAttribute('class')) && await page.locator('.badge.red, .badge.orange').count() === 0,
      await nhan.getAttribute('class'));
    check('gia đình thấy chữ ô trả lời ngắn', /Con thích tô màu/.test(await page.locator('#view, #app').first().innerText()));
    check('390px: màn gia đình không cuộn ngang', await khongCuonNgang(page));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[5] 1280px — mẫu đã có báo cáo dùng: đổi lựa chọn thì lưu thành bản mới');
  {
    const { ctx, page } = await moTrang('mbcgd_ht', 'quantri2026', 1280);
    await moTheMau(page);
    const truoc = await mauTheoTen('Mẫu Google Form thử');
    await page.click(`[data-sua="${truoc.mau.id}"]`);
    await page.waitForSelector('.bm-the', { timeout: 8000 });
    const man = await page.locator('#bc-than').innerText();
    check('màn báo trước: đã có báo cáo dùng, đổi câu hỏi thì lưu thành bản mới',
      /Đã có 1 báo cáo dùng mẫu này/.test(man) && /lưu thành bản mới/.test(man), man.slice(0, 500));
    check('1280px: trình soạn không cuộn ngang', await khongCuonNgang(page));
    await page.locator('.bm-the').nth(1).locator('.bm-lc').nth(2).fill('Cần thực hành thêm');
    await page.click('#bm-luu');
    const t = await choToast(page, /bản mới/);
    check('bấm Lưu: báo "lưu thành bản mới; báo cáo đã viết giữ nguyên"',
      /Mẫu đã có báo cáo dùng nên app lưu thành bản mới; báo cáo đã viết giữ nguyên/.test(t), t);
    const cu = (await req('GET', `/api/baocaohoctap/mau/${truoc.mau.id}`, { cookie: HT })).data?.mau;
    check('mẫu cũ tắt và chỉ sang bản mới', cu?.active === false && !!cu?.thayBang, cu);
    const moi = (await req('GET', `/api/baocaohoctap/mau/${cu?.thayBang}`, { cookie: HT })).data;
    check('bản mới mang lựa chọn vừa sửa',
      JSON.stringify(moi?.dong?.[1]?.luaChon) === JSON.stringify(['Đã làm được', 'Đang tập', 'Cần thực hành thêm']), moi?.dong);
    check('danh sách gấp mẫu cũ vào "Bản cũ"', await page.locator('#bm-ban-cu [data-sua]').count() === 1);
    const ban = (await req('GET', `/api/baocaohoctap/ban/${banId}`, { cookie: HT })).data?.ban;
    check('báo cáo đã gửi gia đình giữ nguyên lựa chọn cũ',
      JSON.stringify(ban?.dong?.[1]?.luaChon) === JSON.stringify(['Đã làm được', 'Đang tập', 'Đang làm quen']) && ban?.dong?.[1]?.chu === 'Đang tập', ban?.dong);    await ctx.close();
  }

  check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  await browser.close();
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
}
tongKet();
