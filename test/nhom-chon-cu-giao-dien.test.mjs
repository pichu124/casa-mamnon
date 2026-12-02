// Bài canh GIAO DIỆN: ô "Nhóm" của Báo cáo học tập / Nhật ký ngày không kẹt
// nhóm của tài khoản khác (video trường 02/12/2026).
//
// Chạy bằng:  node test/nhom-chon-cu-giao-dien.test.mjs
//
// Lỗi gốc, hai lớp chồng nhau:
//   1. Quản lý cơ sở 1 mở Báo cáo học tập: ô "Nhóm" liệt kê cả nhóm Mầm 1 của cơ
//      sở 2 → bấm vào là máy chủ trả 403 → màn "Có lỗi xảy ra".
//   2. Màn nhớ nhóm vừa chọn trong bộ nhớ trang (`_classId`) mà không hỏi lại
//      nhóm ấy còn thuộc tài khoản đang đăng nhập không → quay lại màn, hay đăng
//      xuất rồi đăng nhập cô ngay trên trang đó, vẫn kẹt "Nhóm lớp này không
//      thuộc phạm vi của tài khoản".
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai, khoaVaoCoSo, datChucVu, daDoiMatKhau,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('nhom-chon-cu-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap', 'nhatky']);
const mkHt = taoQuanTri(DIR, 'Hiệu Trưởng', 'ncc_ht');
const mkQl = taoQuanTri(DIR, 'Quản Lý Cơ Sở 1', 'ncc_ql');
datChucVu(DIR, 'ncc_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'ncc_ql', 'cs1');
daDoiMatKhau(DIR, 'ncc_ht', 'ncc_ql');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7276), dir: DIR });
taoLogin(taoReq(sv.BASE));

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

try {
  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });

  // Đăng nhập trên CÙNG một trang (không tải lại) — đúng như người dùng làm.
  const dangNhap = async (u, p) => {
    await page.waitForSelector('#lg-user', { timeout: 10000 });
    await page.fill('#lg-user', u);
    await page.fill('#lg-pass', p);
    await page.click('button[type=submit]');
    await page.waitForSelector('.tile-grid', { timeout: 10000 });
  };
  const dangXuat = async () => {
    await page.evaluate(() => App.logout());
    await page.waitForSelector('#lg-user', { timeout: 10000 });
  };
  const moMan = async (hash) => {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForTimeout(1500);
  };
  const coLoi = async () => /Có lỗi xảy ra|không thuộc phạm vi/.test(await page.locator('#view').innerText());
  const nhomTrongO = (sel) => page.locator(`${sel} option`).allInnerTexts().catch(() => []);

  console.log('\n[1] Quản lý cơ sở 1: ô "Nhóm" của Báo cáo học tập chỉ có nhóm cơ sở 1');
  await dangNhap('ncc_ql', mkQl);
  await moMan('#/baocaohoctap');
  const oQl = await nhomTrongO('#bc-nhom');
  check('đối chứng — màn Báo cáo học tập mở được, có ô chọn nhóm', oQl.length > 0 && !(await coLoi()), oQl);
  check('ô "Nhóm" KHÔNG có Mầm 1 (cơ sở 2)', !oQl.some(t => /Mầm 1/.test(t)), oQl);
  check('ô "Nhóm" có đủ nhóm cơ sở 1 (Chồi 2, Lá 1, Nhà trẻ 1)',
    ['Chồi 2', 'Lá 1', 'Nhà trẻ 1'].every(n => oQl.some(t => t.includes(n))), oQl);
  await dangXuat();

  console.log('\n[2] Hiệu trưởng chọn nhóm Mầm 1 ở Báo cáo học tập rồi đăng xuất; cô đăng nhập trên cùng trang');
  await dangNhap('ncc_ht', mkHt);
  await moMan('#/baocaohoctap');
  const oHt = await nhomTrongO('#bc-nhom');
  check('đối chứng — hiệu trưởng thấy Mầm 1 trong ô "Nhóm"', oHt.some(t => /Mầm 1/.test(t)), oHt);
  await page.selectOption('#bc-nhom', 'c3');
  await page.waitForTimeout(1200);
  check('đối chứng — hiệu trưởng mở sổ Mầm 1 được', !(await coLoi()));
  await moMan('#/nhatky');
  const oNk = page.locator('select').filter({ has: page.locator('option[value="c3"]') }).first();
  if (await oNk.count()) { await oNk.selectOption('c3'); await page.waitForTimeout(1200); }
  await dangXuat();

  await dangNhap('giaovien', '123456');   // cô Mai Anh, Chồi 2 (c1)
  await moMan('#/baocaohoctap');
  check('cô mở Báo cáo học tập: KHÔNG kẹt "Có lỗi xảy ra" của nhóm Mầm 1', !(await coLoi()),
    (await page.locator('#view').innerText()).slice(0, 200));
  // Cô một nhóm không có ô chọn: sổ phải là của Chồi 2 — có bé Nguyễn Bảo An (s1).
  const soCo = await page.locator('#view').innerText();
  check('…sổ mở đúng nhóm của cô (Chồi 2: có bé Bảo An), không có Mầm 1',
    /Bảo An/.test(soCo) && !/Mầm 1/.test(soCo), soCo.slice(0, 300));
  await moMan('#/nhatky');
  check('cô mở Nhật ký ngày: KHÔNG kẹt nhóm Mầm 1 của hiệu trưởng', !(await coLoi()),
    (await page.locator('#view').innerText()).slice(0, 200));
  await dangXuat();

  console.log('\n[3] Quản lý cơ sở 1 đăng nhập sau hiệu trưởng (vẫn trên cùng trang)');
  await dangNhap('ncc_ht', mkHt);
  await moMan('#/baocaohoctap');
  await page.selectOption('#bc-nhom', 'c3');
  await page.waitForTimeout(1000);
  await dangXuat();
  await dangNhap('ncc_ql', mkQl);
  await moMan('#/baocaohoctap');
  check('quản lý cơ sở 1 mở Báo cáo học tập: không kẹt nhóm Mầm 1', !(await coLoi()),
    (await page.locator('#view').innerText()).slice(0, 200));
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
