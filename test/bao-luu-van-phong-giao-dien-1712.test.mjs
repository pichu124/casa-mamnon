// Bài canh giao diện: văn phòng cơ sở cho bé bảo lưu đi học lại sau lượt
// chuyển năm học (Đ289 — quantri-3, phần văn phòng), trên trình duyệt thật.
//
// Chạy bằng:  TEST_PORT=8428 node test/bao-luu-van-phong-giao-dien-1712.test.mjs
//
// Chuyển năm đóng nhóm Chồi 2 mà bé bảo lưu vẫn ở đó. Ô "Nghỉ học bảo lưu /
// Đi học lại" của văn phòng chỉ liệt kê nhóm đang mở, nên trước bản vá văn
// phòng duyệt hết các nhóm cũng không thấy bé.
//
//   [1] Mở "Nghỉ học bảo lưu / Đi học lại": có mục "Bé đang bảo lưu" với bé ở
//       nhóm đã đóng, nói rõ nhóm đã đóng và tháng hẹn quay lại.
//   [2] Bấm "Đi học lại": chọn nhóm đang mở, bé về đúng nhóm ấy.
//   [3] Đối chứng: ô chọn nhóm → bé để ghi bảo lưu vẫn còn.
//   [4] Không lỗi JS nào.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoReq, taoLogin, taoBoDem,
  CHROMIUM, tatBannerMoiCai, taoQuanTri, daDoiMatKhau, khoaVaoCoSo, datChucVu,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bao-luu-van-phong-gd-1712');
sinhDuLieu(DIR);
const mk = {
  vg_bgh: taoQuanTri(DIR, 'Hiệu Trưởng', 'vg_bgh'),
  vg_vp: taoQuanTri(DIR, 'Văn phòng CS1', 'vg_vp'),
};
daDoiMatKhau(DIR, 'vg_bgh', 'vg_vp');
datChucVu(DIR, 'vg_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'vg_vp', 'cs1');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8428), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const ck = {};
for (const u of Object.keys(mk)) ck[u] = (await login(u, mk[u])).cookie;

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));
page.on('dialog', (d) => { d.accept().catch(() => {}); });

async function dangNhap(u) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { App.logout(); } catch (_) {} });
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', mk[u]);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
}
async function moBaoLuu() {
  await page.goto(`${sv.BASE}/#/admin`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#tk-van-phong', { timeout: 10000 });
  await page.locator('#tk-van-phong button', { hasText: 'Nghỉ học bảo lưu / Đi học lại' }).click();
  await page.waitForSelector('#tk-cb-nhom', { timeout: 5000 });
  await page.waitForFunction(() => !/Đang tải…/.test(document.querySelector('.modal')?.innerText || ''),
    null, { timeout: 5000 }).catch(() => {});
}
const chuHop = () => page.locator('.modal').innerText().catch(() => '');

try {
  const bl = await req('POST', '/api/admin/students/s4/bao-luu', { cookie: ck.vg_vp, body: { duKienQuayLai: '2027-09' } });
  if (bl.status !== 200) throw new Error(`Không ghi được bảo lưu: ${JSON.stringify(bl.data)}`);
  const pv = await req('GET', '/api/schoolyear/preview', { cookie: ck.vg_bgh });
  const pr = await req('POST', '/api/schoolyear/promote', { cookie: ck.vg_bgh, body: { namMoi: pv.data.namMoi } });
  if (pr.status !== 200) throw new Error(`Không chuyển năm được: ${JSON.stringify(pr.data)}`);

  // =========================================================================
  console.log('\n[1] Văn phòng mở "Nghỉ học bảo lưu / Đi học lại"');
  await dangNhap('vg_vp');
  await moBaoLuu();
  {
    const chu = await chuHop();
    check('CÓ MỤC "Bé đang bảo lưu" VỚI BÉ Vũ Đức Anh', /Bé đang bảo lưu/.test(chu) && /Vũ Đức Anh/.test(chu), chu);
    check('nói nhóm cũ Chồi 2 đã đóng', /Chồi 2/.test(chu) && /đã đóng/.test(chu), chu);
    check('có tháng hẹn quay lại 09/2027', /09\/2027/.test(chu), chu);
    const tuyChon = await page.locator('#tk-cb-nhom option').allInnerTexts();
    check('đối chứng — ô chọn nhóm không có Chồi 2 đã đóng', !tuyChon.some(t => /Chồi 2/.test(t)), tuyChon);
  }

  // =========================================================================
  console.log('\n[2] Đi học lại: chọn nhóm đang mở');
  const nut = page.locator('.modal button', { hasText: /^Đi học lại$/ });
  check('có nút "Đi học lại" cho bé', await nut.count() === 1, await nut.count());
  if (await nut.count() === 1) {
    await nut.click();
    await page.waitForSelector('#ny-bl-nhom', { timeout: 5000 });
    const tuyChon = await page.locator('#ny-bl-nhom option').allInnerTexts();
    check('ô chọn nhóm chỉ có nhóm đang mở (có Lá 2, không có Chồi 2)',
      tuyChon.some(t => /Lá 2/.test(t)) && !tuyChon.some(t => /Chồi 2/.test(t)), tuyChon);
    const la2 = await page.locator('#ny-bl-nhom option', { hasText: 'Lá 2' }).getAttribute('value');
    await page.selectOption('#ny-bl-nhom', la2);
    await page.click('#ny-bl-ok');
    await page.waitForFunction(() => !document.getElementById('ny-bl-ok'), null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(500);
    const s4 = (await req('GET', '/api/admin/students', { cookie: ck.vg_vp })).data.find(s => s.id === 's4');
    check('BÉ ĐI HỌC LẠI, Ở ĐÚNG NHÓM LÁ 2, có trong danh sách của văn phòng',
      s4?.active === true && s4.classId === la2, s4 && { active: s4.active, classId: s4.classId });
    await moBaoLuu();
    const conLai = await page.locator('#tk-bao-luu').innerText().catch(() => '');
    check('bé không còn trong mục bảo lưu', !/Vũ Đức Anh/.test(conLai), conLai);
  }

  // =========================================================================
  console.log('\n[3] Đối chứng: ghi bảo lưu qua ô chọn nhóm → bé vẫn như cũ');
  {
    const la2 = await page.locator('#tk-cb-nhom option', { hasText: 'Lá 2' }).getAttribute('value');
    await page.selectOption('#tk-cb-nhom', la2);
    await page.waitForFunction(() => /Vũ Đức Anh/.test(document.getElementById('tk-cb-be')?.innerText || ''),
      null, { timeout: 5000 }).catch(() => {});
    await page.selectOption('#tk-cb-be', 's4').catch(() => {});
    check('chọn bé đang học thì nút là "Ghi nghỉ học bảo lưu"',
      (await page.locator('#tk-cb-tiep').innerText()) === 'Ghi nghỉ học bảo lưu', await page.locator('#tk-cb-tiep').innerText());
  }

  console.log('\n[4] Không lỗi JS');
  check('không lỗi JS nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
