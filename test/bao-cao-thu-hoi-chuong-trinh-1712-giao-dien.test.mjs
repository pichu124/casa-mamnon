// Bài canh GIAO DIỆN nút "Thu về nháp" theo chương trình (Đ289, lỗi
// baocao-xuat-4). Bấm trên trình duyệt thật.
//
// Chạy bằng:  node test/bao-cao-thu-hoi-chuong-trinh-1712-giao-dien.test.mjs
//
//   [1] Cô nước ngoài mở báo cáo THÁNG gia đình đang đọc: không có nút thu về
//       nháp (trước đây có, bấm là kéo bản khỏi gia đình rồi kẹt ở nháp).
//   [2] Cô phụ trách nhóm mở cùng bản: vẫn có nút, bấm thì bản về nháp.
//   Mọi màn: không lỗi JavaScript.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bao-cao-thu-hoi-1712-gd');
sinhDuLieu(DIR, { phanHe: true });
batPhanHe(DIR, ['baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'th1712gd_ht');
daDoiMatKhau(DIR, 'th1712gd_ht');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8436), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moBan(user, banId) {
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 390, height: 844 } }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(`${user}: ${e.message}`));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', user);
  await page.fill('#lg-pass', '123456');
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
  await page.evaluate(() => { location.hash = '#/baocaohoctap'; });
  await page.waitForSelector('#bc-loai', { timeout: 10000 });
  await page.evaluate((id) => { App.views.baocaohoctap._banId = id; App.route(); }, banId);
  await page.waitForSelector('#bc-quay', { timeout: 10000 });
  await page.waitForTimeout(400);
  return { ctx, page };
}

try {
  const HT = (await login('th1712gd_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;
  const mauThang = ((await req('GET', '/api/baocaohoctap/mau', { cookie: HT })).data.mau || [])
    .find(m => m.loai === 'thang' && m.active);
  const mo = await req('POST', '/api/baocaohoctap/ban', {
    cookie: GV, body: { studentId: 's1', mauId: mauThang?.id, tuNgay: `${HOM_NAY().slice(0, 7)}-01`, denNgay: HOM_NAY() } });
  const BAN = mo.data.ban?.id;
  const o = (mo.data.ban?.dong || []).find(d => d.kieu === 'chu');
  await req('PUT', `/api/baocaohoctap/ban/${BAN}`, { cookie: GV, body: { o: [{ dongId: o?.id, chu: 'Con tự rót nước.' }] } });
  const g = await req('POST', `/api/baocaohoctap/ban/${BAN}/gui`, { cookie: GV, body: {} });
  const d = await req('POST', `/api/baocaohoctap/ban/${BAN}/duyet`, { cookie: HT, body: { quyetDinh: 'da-duyet', ngayCongBo: '' } });
  check('chuẩn bị: bản tháng của bé s1 đã công bố, gia đình đọc được',
    g.status === 200 && d.status === 200 && (await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH })).status === 200, [g.data, d.data]);

  // =========================================================================
  console.log('\n[1] Cô nước ngoài mở bản tháng đã công bố: không có nút thu về nháp');
  {
    const { ctx, page } = await moBan('giaovien.nn', BAN);
    const chu = await page.innerText('body');
    check('đối chứng: màn soạn đang mở đúng bản (có dòng "Gia đình đang đọc bản này")', /Gia đình đang đọc bản này/.test(chu));
    check('không có nút "Thu về nháp để sửa"', await page.locator('#bc-thu').count() === 0 && !/Thu về nháp để sửa/.test(chu));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Cô phụ trách nhóm mở cùng bản: có nút, bấm thì về nháp');
  {
    const { ctx, page } = await moBan('giaovien', BAN);
    const nut = page.locator('#bc-thu');
    check('có nút "Thu về nháp để sửa"', await nut.count() === 1 && (await nut.innerText()).includes('Thu về nháp để sửa'));
    await nut.click();
    await page.waitForSelector('#bc-gui', { timeout: 10000 });
    const ban = (await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: GV })).data.ban;
    check('bấm xong: bản về nháp, màn hiện nút gửi quản lý duyệt', ban?.trangThai === 'nhap'
      && (await page.innerText('#bc-gui')).includes('Gửi quản lý duyệt'), ban?.trangThai);
    await ctx.close();
  }

  check('không lỗi JavaScript trên mọi màn', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
