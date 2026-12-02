// Bộ mức đánh giá (Đ271) trên trình duyệt thật, màn 390px.
//
// Chạy bằng:  node test/muc-danh-gia-giao-dien.test.mjs
//
//   [1] Ban giám hiệu: thêm mức HT, đổi thứ tự, ẩn "Vượt trội", lưu; "Chưa
//       quan sát thấy" không có nút Ẩn; màn nhắc trước ký tự là số; chữ xếp
//       loại thì máy chủ từ chối và màn hiện đúng câu; không cuộn ngang.
//   [2] Quản lý cơ sở: chỉ đọc bộ mức, không ô nhập, không nút lưu.
//   [3] Cô soạn báo cáo: ô Thang mức độ có HT, không còn mức đã ẩn — trừ ô
//       đang mang sẵn đúng mức ấy; chọn một mức thì hiện diễn giải.
//   [4] Gia đình đọc báo cáo: nhãn "Hoàn thành (HT)" màu trung tính, kèm
//       bảng "Thang mức độ" có diễn giải.
//   [5] Không lỗi JS nào.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoReq, taoLogin, taoBoDem,
  CHROMIUM, tatBannerMoiCai, batPhanHe, taoQuanTri, khoaVaoCoSo, datChucVu, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('muc-danh-gia-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap', 'kehoachbe']);
const mk = { ht: taoQuanTri(DIR, 'Hiệu Trưởng', 'mdggd_ht'), ql: taoQuanTri(DIR, 'Quản Lý CS1', 'mdggd_ql') };
datChucVu(DIR, 'mdggd_ht', 'hieu-truong');
khoaVaoCoSo(DIR, 'mdggd_ql', 'cs1'); datChucVu(DIR, 'mdggd_ql', 'quanly-coso');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9721), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang(user, pass) {
  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(`${user}: ${e.message}`));
  page.on('dialog', (d) => { d.accept().catch(() => {}); });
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
  await page.waitForSelector('#ad-ndg-ds .ad-ndg-muc, #ad-ndg-ds .list-row', { timeout: 10000 });
}
const dongCua = (page, kyTu) => page.locator('.ad-ndg-muc').filter({ has: page.locator(`input.ad-ndg-kytu[value="${kyTu}"]`) });

const HOM = HOM_NAY();
const THANG = HOM.slice(0, 7);

try {
  for (const u of ['mdggd_ht', 'mdggd_ql']) {
    const d = await login(u, mk[u === 'mdggd_ht' ? 'ht' : 'ql']);
    await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  }
  const HT = (await login('mdggd_ht', 'quantri2026')).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const boMuc = async () => (await req('GET', '/api/admin/nhan-danh-gia', { cookie: HT })).data.boMuc;

  // Ba bản báo cáo dựng sẵn qua API: s3 chấm "Vượt trội" (sẽ ẩn), s4 để trống,
  // s1 sẽ chấm HT rồi gửi gia đình.
  const mau = await req('POST', '/api/baocaohoctap/mau', { cookie: HT, body: {
    loai: 'thang', ten: 'Báo cáo tháng Đ271 GD', tuThang: 0, denThang: 72,
    dong: [{ nhom: 'I. THANG', tieuDe: 'Tự phục vụ', kieu: 'muc' }] } });
  const moBan = async (studentId) => (await req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
    studentId, mauId: mau.data.mau.id, tuNgay: `${THANG}-01`, denNgay: HOM } })).data.ban;
  const [ban1, ban3, ban4] = [await moBan('s1'), await moBan('s3'), await moBan('s4')];
  const oMuc = (b) => b.dong.find(d => d.kieu === 'muc').id;
  await req('PUT', `/api/baocaohoctap/ban/${ban3.id}`, { cookie: GV, body: { o: [{ dongId: oMuc(ban3), muc: 'vuot-troi' }] } });

  // =========================================================================
  console.log('\n[1] Ban giám hiệu sửa bộ mức (390px)');
  {
    const { ctx, page } = await moTrang('mdggd_ht', 'quantri2026');
    await moTab(page);
    check('thấy đủ năm mức, mỗi mức có ô ký tự, chữ, diễn giải',
      await page.locator('.ad-ndg-muc').count() === 5 && await page.locator('.ad-ndg-dg').count() === 5);
    const the = await page.locator('#ad-ndg-bo-muc').innerText();
    check('màn nói rõ: dùng chung ba cơ sở, mức đã dùng không bị xoá, không xếp loại bé',
      /dùng chung cho cả ba cơ sở/.test(the) && /không bị xoá/.test(the) && /bản báo cáo cũ vẫn giữ đúng chữ/.test(the)
      && /không xếp các bé trên dưới nhau/.test(the), the.slice(0, 600));
    const cqs = dongCua(page, 'N');
    check('"Chưa quan sát thấy" KHÔNG có nút Ẩn', await cqs.locator('[data-an]').count() === 0
      && /Luôn giữ/.test(await cqs.innerText()));
    check('mức khác có nút Ẩn', await dongCua(page, 'M').locator('[data-an]').count() === 1);

    await page.click('#ad-ndg-them');
    const moi = page.locator('.ad-ndg-muc').last();
    await moi.locator('.ad-ndg-kytu').fill('1');
    await moi.locator('.ad-ndg-nhan').fill('Hoàn thành');
    await page.click('#ad-ndg-luu');
    const t0 = await choToast(page, /chỉ gồm chữ cái/);
    check('màn nhắc trước: ký tự là số thì không gửi', /chỉ gồm chữ cái/.test(t0), t0);
    check('và máy chủ chưa đổi gì', (await boMuc()).length === 5);

    await moi.locator('.ad-ndg-kytu').fill('HT');
    await moi.locator('.ad-ndg-nhan').fill('Giỏi');
    await page.click('#ad-ndg-luu');
    const t1 = await choToast(page, /không xếp các bé/);
    check('chữ xếp loại: máy chủ từ chối, màn hiện đúng câu giải thích', /không xếp các bé trên dưới nhau/.test(t1), t1);

    await page.locator('.ad-ndg-muc').last().locator('.ad-ndg-nhan').fill('Hoàn thành');
    await page.locator('.ad-ndg-muc').last().locator('.ad-ndg-dg').fill('Con tự làm trọn việc này theo cách của mình.');
    await page.locator('.ad-ndg-muc').last().locator('[data-len]').click();
    check('nút ↑ đưa mức mới lên trên "Vượt trội", chữ đã gõ còn nguyên',
      await page.locator('.ad-ndg-muc').nth(4).locator('.ad-ndg-kytu').inputValue() === 'HT'
      && await page.locator('.ad-ndg-muc').nth(4).locator('.ad-ndg-nhan').inputValue() === 'Hoàn thành');
    await dongCua(page, 'M').locator('[data-an]').click();
    check('bấm Ẩn: dòng "Vượt trội" ghi "Đã ẩn" và nút đổi thành "Hiện lại"',
      /Đã ẩn/.test(await dongCua(page, 'M').innerText()) && (await dongCua(page, 'M').locator('[data-an]').innerText()).trim() === 'Hiện lại');
    check('390px: thẻ bộ mức không cuộn ngang', await khongCuonNgang(page));
    await page.click('#ad-ndg-luu');
    const t2 = await choToast(page, /Đã lưu bộ mức/);
    check('lưu được', /Đã lưu bộ mức/.test(t2), t2);
    const bo = await boMuc();
    check('máy chủ có HT đứng trước "Vượt trội", "Vượt trội" đã ẩn',
      bo.map(m => m.kyTu).join(' ') === 'NA N W S HT M' && bo.find(m => m.ma === 'vuot-troi').an === true, bo.map(m => [m.kyTu, m.an]));
    await page.waitForSelector('#ad-ndg-ds .ad-ndg-muc', { timeout: 5000 });
    check('vẽ lại xong vẫn đủ sáu dòng (mức ẩn không biến mất)', await page.locator('.ad-ndg-muc').count() === 6);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Quản lý cơ sở chỉ đọc bộ mức');
  {
    const { ctx, page } = await moTrang('mdggd_ql', 'quantri2026');
    await moTab(page);
    const tho = await page.locator('#ad-ndg-bo-muc').innerText();
    check('thấy HT · Hoàn thành và diễn giải', /HT · Hoàn thành/.test(tho) && /trọn việc/.test(tho), tho.slice(0, 500));
    check('thấy "Vượt trội" ghi đã ẩn', /M · Vượt trội \(đã ẩn\)/.test(tho), tho.slice(0, 500));
    check('không ô nhập, không nút lưu', await page.locator('.ad-ndg-kytu').count() === 0 && await page.locator('#ad-ndg-luu').count() === 0);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Cô soạn báo cáo: ô Thang mức độ theo bộ mức mới');
  {
    let { ctx, page } = await moTrang('giaovien', '123456');
    const moBanUI = async (id) => {
      // Màn nhớ bản đang mở: mỗi bản một lần đăng nhập mới cho sạch trạng thái.
      await ctx.close();
      ({ ctx, page } = await moTrang('giaovien', '123456'));
      await page.goto(`${sv.BASE}/#/baocaohoctap`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-mo="${id}"]`, { timeout: 10000 });
      await page.click(`[data-mo="${id}"]`);
      await page.waitForSelector('[data-muc-cua]', { timeout: 8000 });
      return (await page.locator('[data-muc-cua] button').allInnerTexts()).map(s => s.trim());
    };
    const nut4 = await moBanUI(ban4.id);
    check('ô trống: có HT, không còn M (đã ẩn)', nut4.includes('HT') && !nut4.includes('M'), nut4);
    await page.locator('[data-muc-cua] button', { hasText: 'HT' }).click();
    const moTa = await page.locator('[data-ten-muc]').innerText();
    check('chọn HT thì hiện chữ và diễn giải ngay dưới', /Hoàn thành — Con tự làm trọn việc/.test(moTa), moTa);
    check('390px: màn soạn không cuộn ngang', await khongCuonNgang(page));
    const nut3 = await moBanUI(ban3.id);
    check('ô đang mang "Vượt trội" (đã ẩn): nút M vẫn còn và đang sáng — lưu lại không mất lựa chọn cũ',
      nut3.includes('M') && (await page.locator('[data-muc-cua] button.active').innerText()).trim() === 'M', nut3);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] Gia đình đọc báo cáo có mức HT');
  {
    const bo = await boMuc();
    const htMa = bo.find(m => m.kyTu === 'HT').ma;
    await req('PUT', `/api/baocaohoctap/ban/${ban1.id}`, { cookie: GV, body: {
      o: [{ dongId: oMuc(ban1), muc: htMa }], oNhaChoiGi: 'Cho con tự mặc áo buổi sáng.' } });
    const g = await req('POST', `/api/baocaohoctap/ban/${ban1.id}/gui`, { cookie: GV, body: {} });
    const d = await req('POST', `/api/baocaohoctap/ban/${ban1.id}/duyet`, { cookie: HT, body: { quyetDinh: 'da-duyet' } });
    check('đối chứng — cô gửi, hiệu trưởng duyệt', g.status === 200 && d.status === 200, [g.data, d.data]);
    const { ctx, page } = await moTrang('phuhuynh', '123456');
    await page.goto(`${sv.BASE}/#/baocaohoctap/be/s1`, { waitUntil: 'networkidle' });
    await page.waitForSelector(`[data-mo="${ban1.id}"]`, { timeout: 10000 });
    await page.click(`[data-mo="${ban1.id}"]`);
    await page.waitForSelector('.bc-thang-muc', { timeout: 8000 });
    const nhan = page.locator('.badge', { hasText: 'Hoàn thành (HT)' });
    check('gia đình thấy nhãn "Hoàn thành (HT)" màu trung tính', await nhan.count() === 1
      && /\bgray\b/.test(await nhan.getAttribute('class')) && await page.locator('.badge.red, .badge.orange').count() === 0);
    const thang = await page.locator('.bc-thang-muc').innerText();
    check('và bảng "Thang mức độ" kèm diễn giải', /Thang mức độ/.test(thang) && /HT · Hoàn thành — Con tự làm trọn việc/.test(thang), thang);
    check('390px: màn gia đình không cuộn ngang', await khongCuonNgang(page));
    await ctx.close();
  }

  console.log('\n[5] Không lỗi JS');
  check('không lỗi JS nào trên mọi màn đã mở', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}

tongKet('Bộ mức đánh giá trên trình duyệt');
