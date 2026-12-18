// Kiểm thử giao diện: các ô chọn ở màn Quản trị (Đ289 — U12).
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/quan-tri-o-chon-1712-giao-dien.test.mjs
//
// [1] vai-quan-ly-3 — ba cơ sở trùng tên nhóm là chuyện thường. Mọi ô chọn
//     nhóm của tab Tài khoản và phiếu Sửa hồ sơ bé từng chỉ in tên nhóm, nên
//     ban giám hiệu thấy hai dòng "Chồi 2" giống hệt nhau, chọn nhầm là gắn cô
//     hay chuyển bé sang cơ sở khác. Nay mỗi dòng kèm tên cơ sở.
// [2] quantri-1 — Nhân sự tạo được cô nhưng không phân công cô vào nhóm: phiếu
//     "Thêm cô" của Nhân sự không có ô "Phụ trách nhóm".
// [3] quantri-2 — bé nhập từ trước còn lưu giới tính thô ("nữ"): phiếu Sửa hồ
//     sơ giữ nguyên giá trị ấy, văn phòng chỉ đổi nhóm rồi lưu thì được, và
//     giới tính không bị xoá trắng.
import path from 'path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, khoaVaoCoSo,
  taoBoDem, taoReq, taoLogin, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('quan-tri-o-chon-1712-giao-dien');
sinhDuLieu(DIR);
const mk = {};
for (const [ten, u, cv, cs] of [
  ['Hiệu Trưởng', 'htruong', null, null],
  ['Chị Nhân Sự', 'nhansu', 'nhansu', null],
  ['Văn Phòng CS1', 'vanphongcs1', 'vanphong-coso', 'cs1'],
]) {
  mk[u] = taoQuanTri(DIR, ten, u);
  daDoiMatKhau(DIR, u);
  if (cv) datChucVu(DIR, u, cv);
  if (cs) khoaVaoCoSo(DIR, u, cs);
}
// Dữ liệu cũ, nhập trước bản vá: giới tính lưu thô "nữ".
{
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare("UPDATE students SET gender = 'nữ' WHERE id = 's1'").run();
  c.close();
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8424), dir: DIR });
const BASE = sv.BASE;
const req = taoReq(BASE);
const login = taoLogin(req);
const BGH = (await login('htruong', mk.htruong)).cookie;

// Nhóm "Chồi 2" thứ hai, ở cơ sở 2 — trùng tên với c1 của cơ sở 1.
const moi = await req('POST', '/api/admin/classes', { cookie: BGH, body: { name: 'Chồi 2' } });
const C2_CS2 = moi.data?.id;
await req('PUT', `/api/admin/classes/${C2_CS2}/campus`, { cookie: BGH, body: { campusId: 'cs2' } });

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
const page = await ctx.newPage();
const loi = [];
page.on('pageerror', e => loi.push(e.message));

async function dangNhap(u, p) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 8000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 8000 });
}
async function dangXuat() {
  await page.evaluate(() => App.logout());
  await page.waitForSelector('#lg-user', { timeout: 8000 });
}
async function moTabTaiKhoan() {
  // Đổi mỗi phần băm thì trình duyệt không tải lại: đang đứng sẵn ở tab thì
  // tải lại hẳn, để danh sách tài khoản là bản mới nhất.
  if (page.url().endsWith('#/admin/taikhoan')) await page.reload({ waitUntil: 'networkidle' });
  else await page.goto(BASE + '/#/admin/taikhoan', { waitUntil: 'networkidle' });
  await page.waitForSelector('#admin-body .card', { timeout: 8000 });
  await page.waitForTimeout(400);
}
const chuOChon = (sel) => page.locator(`${sel} option`).allInnerTexts();
const khongTrung = (ds) => new Set(ds).size === ds.length;
const dongModal = async () => { await page.evaluate(() => UI.closeModal()); await page.waitForTimeout(200); };

try {
  // =========================================================================
  console.log('\n[1] vai-quan-ly-3: ô chọn nhóm kèm tên cơ sở');
  await dangNhap('htruong', mk.htruong);
  await moTabTaiKhoan();

  await page.evaluate(() => App.views.admin.themGiaoVien());
  await page.waitForSelector('#ad-gv-lop', { timeout: 5000 });
  const gv = await chuOChon('#ad-gv-lop');
  check('Thêm cô → Phụ trách nhóm: hai "Chồi 2" phân biệt được',
    gv.includes('Chồi 2 · Cơ sở 1') && gv.includes('Chồi 2 · Cơ sở 2') && khongTrung(gv), gv);
  check('ô vẫn có "— Chưa phân công —"', gv[0] === '— Chưa phân công —', gv);
  await dongModal();

  await page.evaluate(() => App.views.admin.tkNhanBeMoi());
  await page.waitForSelector('#tk-cb-nhom', { timeout: 5000 });
  const cb = await chuOChon('#tk-cb-nhom');
  check('Nhận bé mới → Nhóm: kèm cơ sở, không hai dòng giống nhau',
    cb.includes('Chồi 2 · Cơ sở 1') && cb.includes('Chồi 2 · Cơ sở 2') && khongTrung(cb), cb);
  await dongModal();

  await page.evaluate(() => App.views.admin.tkChuyenNhomBe());
  await page.waitForSelector('#tk-cb-nhom', { timeout: 5000 });
  await page.selectOption('#tk-cb-nhom', 'c1');
  await page.waitForFunction(() => !document.getElementById('tk-cb-tiep').disabled, null, { timeout: 5000 });
  await page.click('#tk-cb-tiep');
  await page.waitForSelector('#tk-cnb-den', { timeout: 5000 });
  const den = await chuOChon('#tk-cnb-den');
  check('Chuyển nhóm cho bé → Nhóm đến: "Chồi 2" còn lại nói rõ là của Cơ sở 2',
    den.includes('Chồi 2 · Cơ sở 2') && !den.includes('Chồi 2'), den);
  await dongModal();

  // Phân một cô chưa có nhóm, và chuyển nhóm cho một cô đang dạy.
  // Đi qua trình duyệt: mỗi tài khoản một phiên, nên cookie BGH của bài đã
  // hết hiệu lực từ lúc đăng nhập trên trang.
  const coMoi = await page.evaluate(() => API.post('/api/admin/teachers', { name: 'Cô Chưa Nhóm', phone: '0909111000' }));
  await moTabTaiKhoan();
  await page.evaluate((id) => App.views.admin.phanCoVaoNhom(id), coMoi.id);
  await page.waitForSelector('#tk-pv-nhom', { timeout: 5000 });
  const pv = await chuOChon('#tk-pv-nhom');
  check('Phân cô vào nhóm: kèm cơ sở', pv.includes('Chồi 2 · Cơ sở 1') && pv.includes('Chồi 2 · Cơ sở 2') && khongTrung(pv), pv);
  await dongModal();

  await page.evaluate(() => App.views.admin.chuyenNhomCo('t2'));
  await page.waitForSelector('#tk-cn-den', { timeout: 5000 });
  const cnTu = await chuOChon('#tk-cn-tu');
  const cnDen = await chuOChon('#tk-cn-den');
  check('Chuyển cô → Nhóm đi kèm cơ sở', cnTu.length > 0 && cnTu.every(t => / · Cơ sở \d$/.test(t)), cnTu);
  check('Chuyển cô → Nhóm đến: hai "Chồi 2" phân biệt được',
    cnDen.includes('Chồi 2 · Cơ sở 1') && cnDen.includes('Chồi 2 · Cơ sở 2') && khongTrung(cnDen), cnDen);
  await dongModal();

  await page.evaluate(() => {
    App.views.admin._lopDangXem = { classId: 'c1', tenLop: 'Chồi 2' };
    return App.views.admin.suaHocSinh('s3');
  });
  await page.waitForSelector('#ad-hs-lop', { timeout: 5000 });
  const hs = await chuOChon('#ad-hs-lop');
  check('Sửa hồ sơ bé → Nhóm: kèm cơ sở', hs.includes('Chồi 2 · Cơ sở 1') && hs.includes('Chồi 2 · Cơ sở 2') && khongTrung(hs), hs);
  check('nhóm đang học vẫn được chọn sẵn', await page.locator('#ad-hs-lop').inputValue() === 'c1');
  await dongModal();
  await dangXuat();

  // =========================================================================
  console.log('\n[2] quantri-1: Nhân sự tạo cô, không có ô phân công nhóm');
  await dangNhap('nhansu', mk.nhansu);
  await moTabTaiKhoan();
  await page.evaluate(() => App.views.admin.themGiaoVien());
  await page.waitForSelector('#ad-gv-ten', { timeout: 5000 });
  check('phiếu Thêm cô của Nhân sự KHÔNG có ô "Phụ trách nhóm"',
    await page.locator('#ad-gv-lop').count() === 0
      && !/Phụ trách nhóm/.test(await page.locator('.modal').innerText()));
  await page.fill('#ad-gv-ten', 'Cô Do Nhân Sự Tạo');
  await page.fill('#ad-gv-sdt', '0909222000');
  await page.click('#ad-gv-luu');
  await page.waitForSelector('.modal :text("Mật khẩu ban đầu")', { timeout: 8000 });
  check('Nhân sự vẫn tạo được cô (hiện mật khẩu tạm)',
    /Đã tạo tài khoản cho/.test(await page.locator('.modal').innerText()));
  await dongModal();
  await dangXuat();

  // =========================================================================
  console.log('\n[3] quantri-2: phiếu Sửa hồ sơ giữ giá trị giới tính cũ');
  await dangNhap('vanphongcs1', mk.vanphongcs1);
  await moTabTaiKhoan();
  await page.evaluate(() => {
    App.views.admin._lopDangXem = { classId: 'c1', tenLop: 'Chồi 2' };
    return App.views.admin.suaHocSinh('s1');
  });
  await page.waitForSelector('#ad-hs-gt', { timeout: 5000 });
  check('ô Giới tính đang chọn đúng giá trị đã lưu ("nữ"), không phải ô trống',
    await page.locator('#ad-hs-gt').inputValue() === 'nữ', await page.locator('#ad-hs-gt').inputValue());
  await page.selectOption('#ad-hs-lop', 'c2');
  await page.click('#ad-hs-luu');
  await page.waitForTimeout(1500);
  const toast = await page.locator('#toast-zone').innerText().catch(() => '');
  check('văn phòng chỉ đổi nhóm rồi lưu → "Đã lưu hồ sơ của bé"', /Đã lưu hồ sơ của bé/.test(toast), toast);
  const s1 = (await page.evaluate(() => API.get('/api/admin/students?classId=c2')) || []).find(s => s.id === 's1');
  check('máy chủ: bé đã sang Lá 1, giới tính giữ nguyên "nữ"', s1?.classId === 'c2' && s1?.gender === 'nữ',
    [s1?.classId, s1?.gender]);

  check('không có lỗi JavaScript trên trang', loi.length === 0, loi);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
