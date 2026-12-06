// Bài canh KẾ HOẠCH CAMBRIDGE THEO BLOCK Ở MÀN GIA ĐÌNH trên trình duyệt thật
// (Đ276, đơn vị 4).
//
// Chạy bằng:  node test/hanh-trinh-block-cambridge-giao-dien.test.mjs   (nằm trong test:giao-dien)
//
// Phần máy chủ ở test/hanh-trinh-block-cambridge.test.mjs. Ở đây, khổ điện
// thoại 390px:
//   [1] tab "Kế hoạch của bé" có thẻ "Cambridge · Block 2 · dd/mm – dd/mm",
//       lời nhắn của cô, mỗi môn một ô gập sẵn ("Maths · n mục tiêu"), block
//       đã duyệt khác gập bên dưới; mở môn thấy câu tiếng Anh; không mã, không
//       nhãn loại, không "%", không màu đỏ / cam, không cuộn ngang.
//   [2] tắt phân hệ Kế hoạch của bé: màn gia đình vẫn vẽ, thẻ biến mất, không
//       lỗi trang.
//
// Câu tiếng Anh là câu tự đặt. ANH_DIR=<thư mục> thì chụp một ảnh màn hình.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC, HOM_NAY, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 4952);
const ANH = process.env.ANH_DIR || '';

// --------------------------------------------------------------- TỆP TỔNG HỢP
// Cùng bố cục với tệp kế hoạch theo tuần của trường (xem
// test/ke-hoach-block-cambridge.test.mjs), câu tự đặt.
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
function tep(ey, mon, tuan, chua = []) {
  const hang = [COT];
  for (const [w, ds] of tuan) {
    ds.forEach(([ma, cau], i) => hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w),
      'Group', 'Strand', ma, cau, LOAI[(w + i) % 3]]));
  }
  const trang = [
    { ten: 'Đọc trước', hang: [[`CAMBRIDGE EARLY YEARS ${ey} – ${TEN_MON[mon]}: Kế hoạch học theo tuần`]] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ];
  if (chua.length) {
    trang.push({ ten: 'Chưa có hoạt động', hang: [['Learning statement không có tick nào'],
      ['Mã', 'Nhóm chính', 'Mảng', 'Learning statement'], ...chua.map(([ma, cau]) => [ma, 'Group', 'Strand', cau])] });
  }
  return { ten: `EY${ey}_${mon}_Ke_hoach_theo_tuan.xlsx`, du: du(xlsx.ghi(trang)) };
}
const tuanDen = (n, muc) => Array.from({ length: n }, (_, i) => [i + 1, muc(i + 1)]);
const MA_MAU = /\b2(Mn|EL|KX)\.\d/;
const cong = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

const DIR = thuMucTam('hanh-trinh-block-cambridge-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'hanhtrinh']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'blk276u4gd_ht');
daDoiMatKhau(DIR, 'blk276u4gd_ht');

const sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  const QL = (await login('blk276u4gd_ht', mk)).cookie;
  const GVNN = (await login('giaovien.nn', '123456')).cookie;   // cô Cambridge của nhóm c1
  const SID = 's3';                                              // con của phuhuynh2 (một con)
  const BL = '/api/kehoachbe/block';
  const D0 = cong(HOM_NAY(), -59);   // Block 1 đã qua, Block 2 đang học
  const lapVaDuyet = async (soBlock, ghiChu) => {
    const l = await req('PUT', BL, { cookie: GVNN, body: { studentId: SID, soBlock, ghiChu } });
    await req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: SID, soBlock } });
    return req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [l.data?.ke?.id], quyetDinh: 'da-duyet', yKienDuyet: '' } });
  };

  // ------------------------------------------------------------- CHUẨN BỊ
  const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL, body: { luu: true, tep: [
    tep(2, 'Maths', tuanDen(15, w => [[`2Mn.${w}`, `Count pebbles in a row, set ${w} (made up)`]])),
    tep(2, 'ESL', tuanDen(15, w => [[`2EL.${w}`, `Greet a friend in a new way, round ${w} (made up)`]])),
    tep(2, 'KP', tuanDen(15, w => [[`2KX.${w}`, `Watch how bean ${w} grows (made up)`]])),
  ] } });
  const lich = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c1', ngayBatDau: D0, soTuanBlock: 7 } });
  const d2 = await lapVaDuyet(2, 'Con thích hát bài chào, cô và con tập thêm ở góc âm nhạc (thử)');
  const d1 = await lapVaDuyet(1, 'Block 1: con làm quen với lớp (thử)');
  check('chuẩn bị: lộ trình 4–5, lịch nhóm c1, Block 2 và Block 1 của s3 đã duyệt',
    nap.status === 200 && lich.status === 200 && d2.status === 200 && d1.status === 200, [nap.status, lich.status, d2.data, d1.data]);

  // =========================================================================
  console.log('\n[1] Trình duyệt 390px — gia đình');
  const ctx = await tatBannerMoiCai(await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  }));
  const page = await ctx.newPage();
  const loi = [];
  page.on('pageerror', e => loi.push(e.message));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'phuhuynh2');
  await page.fill('#lg-pass', '123456');
  await page.click('button[type=submit]');
  await page.waitForTimeout(1200);
  await page.goto(`${sv.BASE}/#/hanhtrinh`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#ht-blk', { timeout: 10000 }).catch(() => {});
  const the = page.locator('#ht-blk');
  check('tab "Kế hoạch của bé" đang mở và có thẻ #ht-blk',
    /Kế hoạch của bé/.test(await page.locator('#ht-ph-tabs button.active').innerText().catch(() => '')) && await the.count() === 1);
  const chuThe = await the.innerText().catch(() => '');
  check('tiêu đề "Cambridge · Block 2 · dd/mm – dd/mm"',
    new RegExp(`Cambridge · Block 2 · ${cong(D0, 49).slice(8, 10)}/${cong(D0, 49).slice(5, 7)}`).test(chuThe), chuThe.slice(0, 200));
  check('lời nhắn của cô hiện ra', chuThe.includes('Lời nhắn của cô') && chuThe.includes('Con thích hát bài chào'));
  const mon = the.locator('details.ht-blk-mon');
  check('mỗi môn một ô gập sẵn (ba ô của Block 2, đều đóng), nhãn "Maths · n mục tiêu"',
    await the.locator(':scope > .ht-kh-ct details.ht-blk-mon').count() === 3
      && await the.locator(':scope > .ht-kh-ct details.ht-blk-mon[open]').count() === 0
      && /Maths · \d+ mục tiêu/.test(chuThe), await mon.count());
  check('block khác (Block 1) gập bên dưới', await the.locator('details.ht-blk-khac').count() === 1
    && /Block 1/.test(await the.locator('details.ht-blk-khac > summary').innerText()));
  await the.locator(':scope > .ht-kh-ct details.ht-blk-mon summary').first().click();
  await page.waitForTimeout(200);
  const chuMo = await the.innerText();
  check('mở môn đầu: thấy câu tiếng Anh', /Greet a friend in a new way, round \d+ \(made up\)/.test(chuMo), chuMo.slice(0, 300));
  check('không mã mục tiêu, không nhãn loại, không "%" trên thẻ',
    !MA_MAU.test(chuMo) && !/\b(Focus|Ongoing|Partial)\b/.test(chuMo) && !chuMo.includes('%'));
  const doCam = await page.evaluate(() => {
    const ra = [];
    const doCam = (s) => {
      const m = (s || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
      if (!m || (m[4] !== undefined && Number(m[4]) === 0)) return false;
      const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
      return r > 170 && r - g > 60 && r - b > 60;
    };
    for (const el of document.querySelectorAll('#ht-blk, #ht-blk *')) {
      const st = getComputedStyle(el);
      if (doCam(st.color) || doCam(st.backgroundColor) || doCam(st.borderLeftColor)) ra.push(el.className || el.tagName);
    }
    return ra;
  });
  check('trong thẻ không phần tử nào chữ / nền / viền đỏ – cam', doCam.length === 0, doCam.slice(0, 5));
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('390px: không cuộn ngang', tran <= 1, tran);
  if (ANH) {
    fs.mkdirSync(ANH, { recursive: true });
    // Ảnh để người duyệt nhìn: đợi lời chào sau đăng nhập tự tắt, mở luôn
    // block khác cho thấy hình gập / mở.
    await page.waitForTimeout(3500);
    await the.locator('details.ht-blk-khac > summary').click();
    await page.screenshot({ path: path.join(ANH, 'ht-blk-390.png'), fullPage: true });
  }


  // =========================================================================
  console.log('\n[2] Tắt phân hệ Kế hoạch của bé — màn gia đình vẫn chạy');
  const tat = await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: false } });
  await page.evaluate(() => App.route());
  await page.waitForTimeout(1500);
  check('390px sau khi tắt: màn gia đình vẫn vẽ (dải tab còn), không còn thẻ #ht-blk',
    tat.status === 200 && await page.locator('#ht-ph-tabs').count() === 1 && await page.locator('#ht-blk').count() === 0);
  check('không có lỗi trang (pageerror)', loi.length === 0, loi);
} finally {
  await browser.close();
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
