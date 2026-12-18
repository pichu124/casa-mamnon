// Giao diện (Đ289): hai lỗi của vai quản lý.
//
//   [1] vai-quan-ly-5 — Quản trị → Tính năng: một cú chạm vào nút "Đang bật"
//       từng tắt NGAY phân hệ cho cả ba cơ sở, không hỏi lại. Nay tắt phải qua
//       một câu hỏi nêu tên phân hệ và nói rõ dữ liệu vẫn giữ; bấm "Hủy" thì
//       không đổi gì. Bật lại thì không hỏi.
//   [2] vai-quan-ly-1 — Kế toán: thanh dưới không còn ô Thông báo (chức vụ này
//       không đọc được thông báo), nên không còn số đỏ mở ra màn "Có lỗi xảy ra".
//
// Cần trình duyệt Playwright. Chạy bằng:  npm run test:giao-dien
import { chromium } from 'playwright';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu,
  khoaVaoCoSo, taoBoDem, taoReq, taoLogin, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('tinh-nang-hoi-truoc-khi-tat-1712');
sinhDuLieu(DIR);
const mkHt = taoQuanTri(DIR, 'Hieu Truong H', 'htruong_h');
const mkKt = taoQuanTri(DIR, 'Ke Toan H', 'ketoan_h');
datChucVu(DIR, 'ketoan_h', 'ketoan');
khoaVaoCoSo(DIR, 'ketoan_h', 'cs1');
daDoiMatKhau(DIR, 'htruong_h', 'ketoan_h');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8430), dir: DIR });
const req = taoReq(sv.BASE);
const ckHt = (await taoLogin(req)('htruong_h', mkHt)).cookie;
const dangBat = async (key) => ((await req('GET', '/api/admin/modules', { cookie: ckHt })).data || [])
  .find(m => m.key === key)?.enabled;

const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
  const page = await ctx.newPage();
  const loiJs = [];
  page.on('pageerror', e => loiJs.push(e.message));
  const hopThoai = [];
  let traLoi = 'dismiss';
  page.on('dialog', (d) => { hopThoai.push(d.message()); (traLoi === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });

  const dangNhap = async (u, p) => {
    await page.goto(sv.BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#lg-user', { timeout: 8000 });
    await page.fill('#lg-user', u);
    await page.fill('#lg-pass', p);
    await page.click('button[type=submit]');
    await page.waitForSelector('.tile-grid', { timeout: 8000 });
  };
  const moTinhNang = async () => {
    await page.goto(sv.BASE + '/#/admin/tinhnang', { waitUntil: 'networkidle' });
    await page.waitForSelector('.list-row', { timeout: 8000 });
  };
  const nutCua = (ten) => page.locator('.list-row', { hasText: ten }).first().locator('button');

  console.log('\n[1] Tắt phân hệ phải hỏi lại');
  await dangNhap('htruong_h', mkHt);
  await moTinhNang();
  check('đối chứng — Điểm danh đang bật', await dangBat('diemdanh') === true);

  traLoi = 'dismiss';
  await nutCua('Điểm danh').click();
  await page.waitForTimeout(1200);
  check('chạm nút của Điểm danh thì có câu hỏi lại', hopThoai.length === 1, hopThoai);
  const cau = hopThoai[0] || '';
  check('câu hỏi nêu tên phân hệ và nói tắt cho mọi người dùng',
    /Điểm danh/.test(cau) && /mọi người dùng|toàn trường/i.test(cau), cau);
  check('câu hỏi nói rõ dữ liệu vẫn giữ, bật lại được', /giữ/.test(cau) && /bật lại/i.test(cau), cau);
  check('bấm Hủy thì Điểm danh VẪN BẬT', await dangBat('diemdanh') === true);
  check('nút vẫn ghi "Đang bật"', (await nutCua('Điểm danh').innerText()).includes('Đang bật'));

  traLoi = 'accept';
  await nutCua('Điểm danh').click();
  await page.waitForTimeout(1500);
  check('đồng ý thì Điểm danh tắt', await dangBat('diemdanh') === false);
  await moTinhNang();
  check('nút đổi sang "Đang tắt"', (await nutCua('Điểm danh').innerText()).includes('Đang tắt'));

  const soTruoc = hopThoai.length;
  traLoi = 'dismiss';
  await nutCua('Điểm danh').click();
  await page.waitForTimeout(1500);
  check('BẬT LẠI không hỏi', hopThoai.length === soTruoc, hopThoai.slice(soTruoc));
  check('và bật lại ngay', await dangBat('diemdanh') === true);

  console.log('\n[2] Kế toán: thanh dưới không có ô Thông báo');
  await page.evaluate(() => App.logout());
  await page.waitForTimeout(600);
  const loiHttp = [];
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/api/')) loiHttp.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await dangNhap('ketoan_h', mkKt);
  await page.goto(sv.BASE + '/#/hocphi', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const thanhDuoi = (await page.locator('#bottom-nav .nav-item').allInnerTexts()).map(s => s.replace(/\s+/g, ' ').trim());
  check('thanh dưới của kế toán không có ô Thông báo', !thanhDuoi.some(s => /Thông báo/.test(s)), thanhDuoi);
  check('đối chứng — vẫn có Trang chủ và Cài đặt',
    thanhDuoi.some(s => /Trang chủ/.test(s)) && thanhDuoi.some(s => /Cài đặt/.test(s)), thanhDuoi);
  check('không gọi đường thông báo nào bị từ chối', !loiHttp.some(s => s.includes('/api/notifications')), loiHttp);

  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
  tongKet();
}
