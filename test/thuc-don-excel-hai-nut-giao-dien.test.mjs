// Bài canh GIAO DIỆN: hộp xem trước Excel thực đơn có HAI NÚT (chủ dự án
// 01/12, sau Đ264 — đợt Đ265). Bấm trên trình duyệt thật.
//
// Chạy bằng:  node test/thuc-don-excel-hai-nut-giao-dien.test.mjs
//
//   1. Nạp tệp tuần sau (chưa công bố): hộp xem trước có "Lưu N ngày vào thực
//      đơn" và "Lưu và công bố ngay" (Đ268, thay "Lưu và gửi cho phụ huynh"),
//      kèm một dòng nói rõ nút nào báo gia đình.
//   2. Bấm "Lưu": thực đơn đổi, gia đình KHÔNG nhận tin.
//   3. Nạp lại tệp có sửa, bấm "Lưu và công bố ngay": gia đình (hai con ở hai
//      nhóm) nhận đúng MỘT tin; lời báo trên màn nói đã công bố.
//   4. 390px: hộp không tràn ngang.
//
// Máy chủ chạy ĐỒNG HỒ THỬ thứ Tư 09/12/2026 (trình duyệt cùng giờ): tuần sau
// chưa công bố chỉ khi chưa tới chiều thứ Sáu (Đ268).
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));

const { check, tongKet } = taoBoDem();
const GIO_THU = '2026-12-09T10:00';   // thứ Tư
process.env.CASA_GIO_THU = GIO_THU;
const DIR = thuMucTam('td-excel-hai-nut-gd');
sinhDuLieu(DIR);
const mkQt = taoQuanTri(DIR, 'Hiệu Trưởng', 'tdx2_qt');

const HOM = GIO_THU.slice(0, 10);
const cong = (x, n) => new Date(Date.parse(`${x}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const t2Sau = cong(cong(HOM, -((new Date(`${HOM}T00:00:00Z`).getUTCDay() + 6) % 7)), 7);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7266), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

try {
  const tam = await login('tdx2_qt', mkQt);
  await req('POST', '/api/auth/set-new-password', { cookie: tam.cookie, body: { newPassword: 'quantri2026' } });
  const QT = (await login('tdx2_qt', 'quantri2026')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;   // hai con, Chồi 2 + Lá 1 (cơ sở 1)
  const tinThucDon = async () => {
    const d = (await req('GET', '/api/notifications', { cookie: PH })).data;
    return (Array.isArray(d) ? d : (d.list || d.thongBao || [])).filter(n => /^Thực đơn/.test(n.title || ''));
  };
  const tepSua = async (mon) => {
    const r = await fetch(`${sv.BASE}/api/menu/mau-excel?tuan=${t2Sau}&campusId=cs1`, { headers: { Cookie: QT } });
    const trang = xlsx.doc(Buffer.from(await r.arrayBuffer())).find(b => b.ten === 'Thực đơn');
    const iTrua = trang.hang.findIndex(h => /^Bữa trưa/.test(String(h[0] || '')));
    trang.hang[iTrua][2] = mon;     // cột C = Thứ Ba
    return xlsx.ghi([{ ten: 'Thực đơn', dongTieuDe: true, hang: trang.hang }]);
  };
  const thuBa = async () => ((await req('GET', `/api/menu?week=1&campusId=cs1`, { cookie: QT })).data.menus || [])
    .find(m => m.date === cong(t2Sau, 1));
  const truoc = (await tinThucDon()).length;

  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  }));
  await ctx.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));   // 10:00 giờ Việt Nam
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'tdx2_qt');
  await page.fill('#lg-pass', 'quantri2026');
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
  const moTuanSau = async () => {
    await page.evaluate((h) => { location.hash = h; }, `#/menu/tuan/${t2Sau}`);
    await page.waitForSelector('#mn-xl-file', { state: 'attached', timeout: 10000 });
    // Bếp cơ sở 1, để tin đi đúng các nhóm của cơ sở 1.
    const chon = page.locator('#menu-coso, select[id*="coso"]').first();
    if (await chon.count()) await chon.selectOption('cs1').catch(() => {});
    await page.waitForTimeout(600);
  };
  const napTep = async (buffer) => {
    await page.setInputFiles('#mn-xl-file', {
      name: 'thuc-don.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer });
    await page.waitForSelector('#mn-xl-xem', { timeout: 10000 });
  };
  const choToast = async (re) => {
    await page.waitForSelector(`.toast >> text=/${re.source}/`, { timeout: 8000 }).catch(() => {});
    return (await page.locator('.toast').allInnerTexts()).join(' | ');
  };

  console.log('\n[1] Hộp xem trước có hai nút');
  await moTuanSau();
  await napTep(await tepSua('Bún cá hai nút một'));
  const nutLuu = await page.locator('#mn-xl-luu').innerText().catch(() => '');
  const nutGui = await page.locator('#mn-xl-luu-cong-bo').innerText().catch(() => '');
  check('có nút "Lưu 1 ngày vào thực đơn"', /Lưu 1 ngày vào thực đơn/.test(nutLuu), nutLuu);
  check('có nút "Lưu và công bố ngay"', /Lưu và công bố ngay/.test(nutGui), nutGui);
  const hop = await page.locator('#modal-overlay').innerText();
  check('có dòng nói rõ "Lưu" chưa báo gia đình', /“Lưu” chưa báo gia đình/.test(hop), hop.slice(-300));
  const tran = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('390px: hộp xem trước không tràn ngang', tran);

  console.log('\n[2] Bấm "Lưu": thực đơn đổi, gia đình không nhận tin');
  await page.click('#mn-xl-luu');
  const t1 = await choToast(/Đã lưu thực đơn/);
  check('lời báo "Đã lưu thực đơn 1 ngày", không nói đã gửi', /Đã lưu thực đơn 1 ngày/.test(t1) && !/Đã gửi/.test(t1), t1);
  const ba1 = await thuBa();
  check('Thứ Ba tuần sau có món trong tệp', !!ba1 && JSON.stringify(ba1.meals).includes('Bún cá hai nút một'), ba1);
  check('gia đình KHÔNG nhận tin thực đơn nào', (await tinThucDon()).length === truoc, (await tinThucDon()).map(n => n.title));

  console.log('\n[3] Nạp tệp có sửa, bấm "Lưu và công bố ngay"');
  await page.waitForTimeout(800);
  await moTuanSau();
  await napTep(await tepSua('Bún cá hai nút hai'));
  await page.click('#mn-xl-luu-cong-bo');
  const t2 = await choToast(/Đã công bố/);
  check('lời báo nói đã lưu và đã công bố cho phụ huynh', /Đã lưu thực đơn 1 ngày/.test(t2) && /Đã công bố cho phụ huynh/.test(t2), t2);
  const ds = await tinThucDon();
  check('nhà hai con nhận đúng MỘT tin', ds.length === truoc + 1, ds.map(n => n.title));
  const ba2 = await thuBa();
  check('Thứ Ba tuần sau có món vừa sửa', !!ba2 && JSON.stringify(ba2.meals).includes('Bún cá hai nút hai'), ba2);
  await ctx.close();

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
