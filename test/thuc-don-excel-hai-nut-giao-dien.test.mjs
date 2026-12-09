// Bài canh: nạp Excel thực đơn có HAI CÁCH LƯU (chủ dự án 01/12, sau Đ264 —
// đợt Đ265) — "Lưu" im lặng và "Lưu và công bố ngay".
//
// Chạy bằng:  node test/thuc-don-excel-hai-nut-giao-dien.test.mjs
//
// Phản hồi của trường 09/12 (Đ281): thẻ "Thực đơn bằng tệp Excel" và hộp xem
// trước hai nút đã BỎ khỏi thẻ Thực đơn tuần — nạp Excel chỉ còn ở Kho thực đơn
// mẫu. Đường máy chủ `/api/menu/nap-excel` giữ nguyên (Nguyên tắc số 1), nên bài
// canh hai cách lưu trên chính đường ấy, và canh màn không còn thẻ cũ:
//
//   1. 390px: thẻ Thực đơn tuần không còn thẻ Excel; Kho thực đơn mẫu có "Nạp Excel".
//   2. Lưu (không công bố): thực đơn đổi, gia đình KHÔNG nhận tin.
//   3. Lưu kèm công bố ngay: gia đình (hai con ở hai nhóm) nhận đúng MỘT tin.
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
  const napXl = (buf, than = {}) => req('POST', '/api/menu/nap-excel', { cookie: QT, body: {
    tep: `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${Buffer.from(buf).toString('base64')}`,
    campusId: 'cs1', tuan: t2Sau, ...than } });

  console.log('\n[1] Thẻ Thực đơn tuần không còn thẻ Excel; Excel ở Kho thực đơn mẫu (Đ281)');
  await page.evaluate((h) => { location.hash = h; }, `#/menu/tuan/${t2Sau}`);
  await page.waitForSelector('#menu-days textarea', { timeout: 10000 });
  check('không còn thẻ "Thực đơn bằng tệp Excel" và ô nạp tệp',
    await page.locator('#mn-xl-file, #mn-xl-tai, #mn-xl-nap').count() === 0
    && !/Thực đơn bằng tệp Excel/.test(await page.locator('#view').innerText()));
  await page.click('#menu-tab-seg [data-tab="kho"]');
  await page.waitForSelector('#mn-mau-them, [data-nap-mau]', { timeout: 8000 });
  check('Kho thực đơn mẫu nói cách "Nạp Excel"', /Nạp Excel/.test(await page.locator('#view').innerText()));
  const tran = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('390px: không tràn ngang', tran);
  await ctx.close();

  console.log('\n[2] Lưu từ tệp, không công bố: thực đơn đổi, gia đình không nhận tin');
  const xem = await napXl(await tepSua('Bún cá hai nút một'));
  check('xem trước: một ngày có đổi, chưa cần lý do', xem.status === 200
    && (xem.data.ngay || []).filter(n => !n.khongDoi).length === 1 && !xem.data.canLyDo, xem.data);
  const l1 = await napXl(await tepSua('Bún cá hai nút một'), { luu: true });
  check('lưu được 1 ngày, không công bố', l1.status === 200 && l1.data.daGhi === 1 && !l1.data.congBo, l1.data);
  const ba1 = await thuBa();
  check('Thứ Ba tuần sau có món trong tệp', !!ba1 && JSON.stringify(ba1.meals).includes('Bún cá hai nút một'), ba1);
  check('gia đình KHÔNG nhận tin thực đơn nào', (await tinThucDon()).length === truoc, (await tinThucDon()).map(n => n.title));

  console.log('\n[3] Tệp có sửa, lưu kèm công bố ngay');
  const l2 = await napXl(await tepSua('Bún cá hai nút hai'), { luu: true, congBo: { ngay: true } });
  check('lưu được và đã công bố cho phụ huynh', l2.status === 200 && l2.data.daGhi === 1 && l2.data.congBo && l2.data.congBo.soTuan === 1, l2.data);
  const ds = await tinThucDon();
  check('nhà hai con nhận đúng MỘT tin', ds.length === truoc + 1, ds.map(n => n.title));
  const ba2 = await thuBa();
  check('Thứ Ba tuần sau có món vừa sửa', !!ba2 && JSON.stringify(ba2.meals).includes('Bún cá hai nút hai'), ba2);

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
