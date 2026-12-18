// Bài canh GIAO DIỆN cho đường sửa ghi nhận sức khoẻ và ô ngày (Đ289 — lỗi
// mot-ngay-cua-be-2, mot-ngay-cua-be-3). Bấm trên trình duyệt thật, 390px.
//
// Chạy bằng:  node test/suc-khoe-sua-can-do-1712-giao-dien.test.mjs
//
//   1. Ô "Ngày ghi nhận" ở hộp thêm và hộp sửa không cho chọn ngày chưa tới
//      (max = hôm nay), như ô ngày của bảng cả nhóm đã làm.
//   2. Hộp sửa: đổi một sự cố thành Khám có số trong tháng đã có lần cân đo →
//      cô đọc được câu từ chối, ghi nhận giữ nguyên.
//   3. Hộp sửa: gõ tay một ngày chưa tới → cô đọc được câu từ chối.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  HOM_NAY, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('suc-khoe-sua-can-do-1712-gd');
sinhDuLieu(DIR);
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8414), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const NGAY = HOM_NAY();
const SANG_NAM = `${Number(NGAY.slice(0, 4)) + 1}-03-01`;

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

try {
  const GV = (await login('giaovien', '123456')).cookie;    // cô Chồi 2 (c1)
  const canDo = await req('POST', '/api/health', { cookie: GV, body: {
    studentId: 's1', type: 'checkup', title: 'Cân đo tháng', date: NGAY, height: 104, weight: 16.5 } });
  const suCo = await req('POST', '/api/health', { cookie: GV, body: {
    studentId: 's1', type: 'incident', title: 'Va nhẹ đầu gối', date: NGAY } });
  check('đối chứng — đã có lần cân đo tháng này và một sự cố hôm nay',
    canDo.status === 201 && suCo.status === 201, [canDo.status, suCo.status]);

  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'giaovien');
  await page.fill('#lg-pass', '123456');
  await page.click('button[type=submit]');
  await page.waitForTimeout(1200);
  await page.goto(`${sv.BASE}/#/health`, { waitUntil: 'networkidle' });
  await page.evaluate(() => { App.views.health._beDangMo = 's1'; App.route(); });
  await page.waitForSelector('#btn-new-health', { timeout: 8000 });
  await page.waitForTimeout(500);

  // Toast báo lỗi (lớp `error`) — không lẫn với toast "Xin chào" lúc đăng nhập.
  const toastLoi = async () => {
    await page.waitForSelector('#toast-zone .toast.error', { timeout: 5000 }).catch(() => {});
    const ds = await page.locator('#toast-zone .toast.error').allInnerTexts().catch(() => []);
    return ds[ds.length - 1] || '';
  };
  const moSua = async (id) => {
    await page.evaluate((x) => App.views.health.showDetail(x), id);
    await page.getByRole('button', { name: 'Sửa lại' }).click();
    await page.waitForSelector('#ht-s-luu', { timeout: 5000 });
  };

  // =========================================================================
  console.log('\n[1] Ô ngày không cho chọn ngày chưa tới');
  {
    await page.click('#btn-new-health');
    await page.waitForSelector('#ht-date', { timeout: 5000 });
    const o = await page.locator('#ht-date').evaluate(e => ({ value: e.value, max: e.max }));
    check('hộp thêm: ô ngày mặc định hôm nay', o.value === NGAY, o);
    check('hộp thêm: ô ngày có max = hôm nay', o.max === NGAY, o);
    await page.evaluate(() => UI.closeModal());

    await moSua(suCo.data.id);
    const s = await page.locator('#ht-s-date').evaluate(e => ({ value: e.value, max: e.max }));
    check('hộp sửa: ô ngày giữ ngày của ghi nhận', s.value === NGAY, s);
    check('hộp sửa: ô ngày có max = hôm nay', s.max === NGAY, s);
  }

  // =========================================================================
  console.log('\n[2] Hộp sửa: đổi sự cố thành Khám có số trong tháng đã có cân đo');
  {
    await page.click('#ht-s-seg button[data-type="checkup"]');
    await page.fill('#ht-s-height', '120');
    await page.fill('#ht-s-weight', '22');
    await page.click('#ht-s-luu');
    const t = await toastLoi();
    check('cô đọc được câu từ chối bằng tiếng của trường',
      /Tháng này đã gửi số đo cho gia đình/.test(t) && /Một tháng chỉ gửi gia đình một lần cân đo/.test(t), t);
    check('hộp sửa vẫn mở để cô đổi lại', await page.locator('#ht-s-luu').isVisible());
    const r = ((await req('GET', '/api/health?studentId=s1', { cookie: GV })).data.records || []).find(x => x.id === suCo.data.id);
    check('ghi nhận vẫn là sự cố, không có số', !!r && r.type === 'incident' && r.height == null && r.weight == null, r);
    await page.evaluate(() => UI.closeModal());
  }

  // =========================================================================
  console.log('\n[3] Hộp sửa: gõ tay một ngày chưa tới');
  {
    await page.waitForTimeout(3200);                        // chờ toast cũ tắt
    await moSua(canDo.data.id);
    await page.fill('#ht-s-date', SANG_NAM);
    await page.click('#ht-s-luu');
    const t = await toastLoi();
    check('cô đọc được câu "ngày chưa tới"', /ngày chưa tới/.test(t), t);
    const r = ((await req('GET', '/api/health?studentId=s1', { cookie: GV })).data.records || []).find(x => x.id === canDo.data.id);
    check('ngày của lần cân đo giữ nguyên', !!r && r.date === NGAY, r);
    await page.evaluate(() => UI.closeModal());
  }

  check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
  await ctx.close();
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}

tongKet('Sức khoẻ giao diện: ô ngày có max, hộp sửa báo rõ khi bị từ chối');
