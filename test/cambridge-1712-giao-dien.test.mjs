// Bài canh GIAO DIỆN — Cambridge, hai lỗi của đợt Đ289.
//
// Chạy bằng:  node test/cambridge-1712-giao-dien.test.mjs   (cần Playwright; TEST_PORT tuỳ chọn)
//
//   [1] vai-phu-huynh-1: gia đình mở tab Letter for Parent khi trường đã đăng
//       bài nhưng chưa khai block nào — màn không được vừa nói "Trường chưa
//       đăng bài Cambridge nào…" vừa hiện bài ngay bên dưới. Câu ấy chỉ dành
//       cho lúc lứa của con thật sự chưa có bài (Đ187).
//   [2] cambridge-hanhtrinh-2: tuần đã gửi khi còn thiếu mẫu, rồi văn phòng
//       nạp nốt mẫu — thẻ nhóm ở Lịch dự kiến phải nói "Còn phần chưa gửi…",
//       bấm "Gửi ngay" xong thì thôi nói.
//
// Lịch block do "Kế hoạch của bé" cung cấp; bài này nạp một nguồn lịch giả vào
// máy chủ (NODE_OPTIONS --require), như test/cambridge-bon-tab-giao-dien.test.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, datChucVu, khoaVaoCoSo, HOM_NAY, CHROMIUM, tatBannerMoiCai, GOC,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const cong = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const HOM = HOM_NAY();
const T0 = cong(HOM, -((new Date(`${HOM}T00:00:00Z`).getUTCDay() + 6) % 7));
const T1 = cong(T0, 7);   // tuần sau: Block 3 · Tuần 3

const DIR = thuMucTam('cambridge-1712-giao-dien');
sinhDuLieu(DIR);
batPhanHe(DIR, ['cambridge', 'kehoachbe']);
const NGUON_LICH = path.join(DIR, 'nguon-lich.cjs');
fs.writeFileSync(NGUON_LICH, `setImmediate(() => require(${JSON.stringify(path.join(GOC, 'lib', 'lich-block.js'))}).dangKy('kehoachbe', {
  lichNhom: () => [{ soBlock: 3, tuNgay: ${JSON.stringify(cong(T0, -7))}, denNgay: ${JSON.stringify(cong(T0, 40))} }],
  luaCuaBe: () => undefined,
}));\n`);
const mk = { qt: taoQuanTri(DIR, 'Hiệu Trưởng GD', 'gd_qt'), vp: taoQuanTri(DIR, 'Văn phòng GD', 'gd_vp') };
daDoiMatKhau(DIR, 'gd_qt', 'gd_vp');
datChucVu(DIR, 'gd_qt', 'hieu-truong');
datChucVu(DIR, 'gd_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'gd_vp', 'cs1');

const sv = await dungMayChu({
  port: Number(process.env.TEST_PORT || 8406), dir: DIR,
  env: { HEN_GIO_PHUT: '0', NODE_OPTIONS: `--require ${NGUON_LICH}` },
});
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const QT = (await login('gd_qt', mk.qt)).cookie;
const PH = (await login('phuhuynh', '123456')).cookie;

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));
page.on('dialog', (d) => { d.accept().catch(() => {}); });

async function dangNhap(u, pw) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { App.logout(); } catch (_) {} });
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', pw);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
}
const moMan = async (hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
};
const CAU_TRONG = /Trường chưa đăng bài Cambridge nào/;

try {
  // =========================================================================
  console.log('\n[1] Gia đình: câu "Trường chưa đăng bài…" chỉ hiện khi thật sự chưa có bài');
  {
    const truoc = await req('GET', '/api/cambridge?loai=thu-phu-huynh', { cookie: PH });
    const conCo = (truoc.data?.luaTuoiCuaCon || []).filter(c => c.luaTuoi);
    check('đối chứng — trường chưa khai block nào, con đã vào chương trình Cambridge',
      truoc.status === 200 && (truoc.data?.blocks || []).length === 0 && conCo.length > 0, truoc.data);
    await dangNhap('phuhuynh', '123456');
    if ((truoc.data?.bai || []).length === 0) {
      await moMan('#/cambridge');
      const chu = await page.locator('#view').innerText();
      check('chưa có bài: vẫn nói "Trường chưa đăng bài Cambridge nào cho lứa…" (Đ187)', CAU_TRONG.test(chu), chu.slice(0, 400));
    }
    const thu = await req('POST', '/api/cambridge', { cookie: QT, body: {
      loai: 'thu-phu-huynh', phamVi: 'truong', tieuDe: 'Thư tuần này của trường', noiDung: 'Tuần này các bé tập gấp quần áo.' } });
    const cb = await req('POST', `/api/cambridge/${thu.data?.id}/cong-bo`, { cookie: QT, body: {} });
    check('đối chứng — đăng được một Letter cho cả trường', thu.status === 201 && cb.status === 200, { thu: thu.status, cb: cb.status });
    await moMan('#/cambridge');
    await page.reload({ waitUntil: 'networkidle' });   // cùng đường dẫn: goto không tải lại màn
    await page.waitForTimeout(1000);
    const chu = await page.locator('#view').innerText();
    check('gia đình thấy bài vừa đăng', /Thư tuần này của trường/.test(chu), chu.slice(0, 600));
    check('… và KHÔNG còn câu "Trường chưa đăng bài Cambridge nào…" ngay phía trên', !CAU_TRONG.test(chu), chu.slice(0, 600));
  }

  // =========================================================================
  console.log('\n[2] Lịch dự kiến: tuần đã gửi một phần, mẫu nạp sau → "Còn phần chưa gửi"');
  {
    const mau = (loai) => req('POST', '/api/cambridge/kho-mau', { cookie: QT, body: {
      loai, lua: '4-5', soBlock: 3, soTuan: 3, mon: [{ ten: 'Talk Time', chuDe: 'Mưa', hocGi: 'Nghe tiếng mưa.', oNha: '• Hứng nước mưa.' }] } });
    const wp = await mau('cambridge');
    const gui = await req('POST', '/api/cambridge/lich-du-kien/gui-ngay', { cookie: QT, body: { classIds: ['c1'], thuHai: T1 } });
    const lt = await mau('thu-phu-huynh');
    check('đối chứng — Chồi 2 tuần sau đã gửi Weekly Plan EY2, rồi mới nạp Letter EY2',
      wp.status === 201 && gui.data?.nhom?.[0]?.taoMoi >= 1 && lt.status === 201, { wp: wp.status, gui: gui.data, lt: lt.status });

    await dangNhap('gd_vp', mk.vp);
    await moMan('#/cambridge/lich-du-kien');
    const the = page.locator('[data-ldk-nhom="c1"]');
    const truoc = await the.innerText().catch(() => '');
    check('thẻ Chồi 2 tuần sau: đã gửi', /Đã gửi/.test(truoc), truoc);
    check('… và nói rõ còn Letter for Parent · EY2 chưa gửi, chỉ nút "Gửi ngay"',
      /Còn phần chưa gửi gia đình: [^\n]*Letter for Parent · EY2/.test(truoc) && /Gửi ngay/.test(truoc), truoc);
    await page.locator('[data-ldk-gui="c1"]').click();
    await page.waitForTimeout(2000);
    const sau = await page.locator('[data-ldk-nhom="c1"]').innerText().catch(() => '');
    check('bấm "Gửi ngay": Letter EY2 thành bài, thẻ thôi nhắc "Còn phần chưa gửi"',
      /Letter for Parent · EY2/.test(sau) && !/Còn phần chưa gửi/.test(sau), sau);
  }

  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet('Cambridge 17/12 — giao diện');
