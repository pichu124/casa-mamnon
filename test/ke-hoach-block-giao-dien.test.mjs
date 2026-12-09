// Bài canh KẾ HOẠCH CAMBRIDGE THEO BLOCK trên trình duyệt thật (Đ276, đơn vị 3).
//
// Chạy bằng:  node test/ke-hoach-block-giao-dien.test.mjs   (nằm trong test:giao-dien)
//
// Chủ dự án (04/12): "riêng phần Cambridge sẽ k xây dựng kế hoạch theo tháng
// mà sẽ xây dựng theo block" — đặt ngày bắt đầu Block 1 cho cả nhóm, mỗi block
// khoảng 7 tuần, sửa riêng được từng bé; kế hoạch block có ĐỦ mọi mục tiêu của
// lộ trình (cô không bỏ được); nhãn loại "như tệp gốc" Focus / Ongoing /
// Partial. Tệp thật là chữ của Cambridge — không nằm trong kho mã; bài này dựng
// tệp tổng hợp cùng bố cục bằng `xlsx.ghi`, câu tiếng Anh tự đặt.
//
// Chạy trọn kịch bản ở khổ 1280px rồi khổ 390px, mỗi khổ một máy chủ mới:
//   [1] Kho bài (quản trị): "Còn 2 mục tiêu chưa xếp tuần", dòng ngăn "Block n",
//       tuần "Củng cố 1", nhãn "Focus" (không còn "Trọng tâm").
//   [2] Cô Cambridge mở Kế hoạch của bé: tab Cambridge mời đặt lịch, không có
//       chip bài tháng, không có nút kế hoạch tháng cũ; đặt lịch (Block 1 bắt
//       đầu 59 ngày trước, 7 tuần) → thấy khoảng ngày Block 2 "đang diễn ra"; danh
//       sách bé ghi lứa và block đang học.
//   [3] Kế hoạch block của một bé: ô chọn 6 block kèm ngày, mục tiêu theo môn →
//       tuần (có tuần củng cố), mã, nhãn loại; không nút bỏ; lời nhắn → Lưu nháp
//       → Gửi → Rút lại → Gửi lại.
//   [4] Quản lý: số trên tab Duyệt, khối "#kb-dy-block", xem mục tiêu, gửi lại
//       phải có lý do, bản của chính mình không có nút duyệt; duyệt.
//   [5] Cô thấy "Đã duyệt"; nhìn lại cuối block toàn màn hình: mỗi mục có nút
//       "Chưa dạy"; chọn "Đạt yêu cầu" mà chưa ghi việc làm tiếp → báo
//       lỗi (QUY TẮC 5); ghi "ở nhà" → lưu được.
//   [5c] Bé thiếu ngày sinh: hộp "Lịch riêng" để trống ô ngày, khoá ô block;
//       chỉ chọn lứa → lưu được, bé theo block đang học của nhóm; mở lại chỉ
//       đổi lý do → vẫn lưu được.
//   [6] Phụ huynh không mở được màn này, không thấy mã mục tiêu.
//   [7] Bé có kế hoạch tháng Cambridge cũ → nút "#kb-cam-thang-cu" mở lối
//       tháng chỉ cho bé đó; bé không có thì không có nút.
//   [8] Nhóm khai nhà trẻ không có tab Cambridge.
//   Mọi màn block: không chữ / nền đỏ-cam, không "%", không dạng "x/y mục",
//   không tràn ngang, không lỗi JavaScript.
//
// Phần máy chủ có `test/ke-hoach-block-cambridge.test.mjs`.
import { chromium } from 'playwright';
import Database from 'better-sqlite3';
import { createRequire } from 'module';
import path from 'path';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, batPhanHe, HOM_NAY, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 47600);
const THANG = HOM_NAY().slice(0, 7);

// --------------------------------------------------------------- TỆP TỔNG HỢP
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const du = (buf) => `data:${MIME};base64,${buf.toString('base64')}`;
// `tuan`: [[tuanChung, [[mã, câu], …]], …]; `chua`: mục "Chưa có hoạt động".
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
// 4–5 tuổi: Maths 30 tuần, mỗi tuần hai mục riêng (mỗi block 10 mục); ESL
// 10 tuần (Block 1–2), mỗi tuần một mục. 3–4 tuổi: Let's Explore 3 tuần + 2
// mục "Chưa có hoạt động".
const BA_TEP = () => [
  tep(2, 'Maths', tuanDen(30, w => [[`2Mn.${w}a`, `Count shells in tray ${w} (made up)`], [`2Mn.${w}b`, `Sort buttons by size ${w} (made up)`]])),
  tep(2, 'ESL', tuanDen(10, w => [[`2EL.${w}`, `Greet a friend in way ${w} (made up)`]])),
  tep(1, 'KP', tuanDen(3, w => [[`1KX.${w}`, `Notice how leaf ${w} changes (made up)`]]),
    [['1KX.90', 'Wonder about rain clouds (made up)'], ['1KX.91', 'Wonder about shadows (made up)']]),
];

// --------------------------------------------------------------- NGÀY
const cong = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const ngan = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const duNgay = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const tenBlock = (b, tu, den) => `Block ${b} · ${tu.slice(0, 4) === den.slice(0, 4) ? ngan(tu) : duNgay(tu)} – ${duNgay(den)}`;
// Block 1 đã qua (kết thúc 11 ngày trước), Block 2 đang học.
const D0 = cong(HOM_NAY(), -59);
const BLOCK2 = tenBlock(2, cong(D0, 49), cong(D0, 97));

const browser = await chromium.launch({ executablePath: CHROMIUM });

async function chay(nhan, viewport, mobile, cong0) {
  console.log(`\n================ ${nhan} — khổ ${viewport.width}px ================`);
  const DIR = thuMucTam(`ke-hoach-block-gd-${viewport.width}`);
  sinhDuLieu(DIR);
  batPhanHe(DIR, ['kehoachbe']);
  const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
  const sv = await dungMayChu({ port: cong0, dir: DIR });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const ctx = await tatBannerMoiCai(await browser.newContext(mobile
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport }));
  const page = await ctx.newPage();
  const loiJs = [];
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', (d) => { d.accept().catch(() => {}); });

  const dangNhap = async (u, p) => {
    await page.goto(sv.BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => { try { App.logout(); } catch (_) {} });
    await page.goto(sv.BASE, { waitUntil: 'networkidle' });
    await page.waitForSelector('#lg-user', { timeout: 10000 });
    await page.fill('#lg-user', u);
    await page.fill('#lg-pass', p);
    await page.click('button[type=submit]');
    await page.waitForFunction((ten) => window.App && App.state.user && App.state.user.username === ten, u, { timeout: 10000 });
    await page.waitForTimeout(600);
  };
  // Tải lại cả trang: màn chỉ đọc được những gì máy chủ đã lưu.
  const moKeHoach = async () => {
    await page.goto(`${sv.BASE}/#/kehoachbe`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
  };
  const tran = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const chuCua = async (sel) => ((await page.locator(sel).count()) ? (await page.locator(sel).first().innerText()).replace(/\s+/g, ' ') : '');
  const toastCuoi = () => page.evaluate(() => { const z = document.querySelectorAll('#toast-zone .toast'); return z.length ? z[z.length - 1].textContent : ''; });
  // Phần tử chữ hay nền đỏ / cam (sắc độ 0–45° hoặc ≥ 340°, đủ đậm) trong vùng `sel`.
  const doCam = (sel) => page.evaluate((s) => {
    const la = (c) => {
      const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c);
      if (!m || (m[4] !== undefined && Number(m[4]) === 0)) return false;
      const [r, g, b] = [m[1], m[2], m[3]].map(Number);
      const max = Math.max(r, g, b); const min = Math.min(r, g, b);
      if (max < 100 || (max - min) / max < 0.45) return false;
      let h;
      if (max === r) h = (60 * ((g - b) / (max - min)) + 360) % 360;
      else if (max === g) h = 60 * ((b - r) / (max - min)) + 120;
      else h = 60 * ((r - g) / (max - min)) + 240;
      return h <= 45 || h >= 340;
    };
    // Ảnh đại diện của bé mang màu riêng của từng bé (dữ liệu hồ sơ), không
    // phải màu của trạng thái — không tính.
    return [...document.querySelectorAll(`${s}, ${s} *`)].filter(el => !el.closest('.avatar')).filter((el) => {
      const cs = getComputedStyle(el);
      return la(cs.color) || la(cs.backgroundColor);
    }).map(el => `${el.tagName}.${el.className}: ${getComputedStyle(el).color} / ${getComputedStyle(el).backgroundColor}`);
  }, sel);
  // Ba phép soi chung cho mọi màn block.
  const soiMan = async (sel, ten) => {
    const chu = await chuCua(sel);
    check(`${ten}: không chữ / nền đỏ-cam`, (await doCam(sel)).length === 0, (await doCam(sel)).slice(0, 5));
    check(`${ten}: không ký tự "%", không dạng "x/y mục"`, !chu.includes('%') && !/\d+\s*\/\s*\d+\s*mục/.test(chu), chu.slice(0, 300));
    check(`${ten}: khổ ${viewport.width}px không tràn ngang`, await tran() <= 1, `tràn ${await tran()}px`);
  };

  try {
    {
      const d = await login('hieutruong', mkQT);
      await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
    }
    const QL = (await login('hieutruong', 'quantri2026')).cookie;
    const NN = (await login('giaovien.nn', '123456')).cookie;   // t5 — cô Cambridge của nhóm c1
    const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL, body: { tep: BA_TEP(), luu: true } });
    check('(dựng cảnh) nạp lộ trình Maths + ESL 4–5 tuổi, Let\'s Explore 3–4 tuổi → 200', nap.status === 200, nap.data);
    const blockApi = async (sid, q = '') => (await req('GET', `/api/kehoachbe/block?studentId=${sid}${q}`, { cookie: NN })).data || {};

    // =======================================================================
    console.log('\n[1] Kho bài: còn N mục tiêu chưa xếp tuần, dòng ngăn block, tuần củng cố, nhãn Focus');
    await dangNhap('hieutruong', 'quantri2026');
    await moKeHoach();
    await page.click('#kb-tabs [data-tab="baihoc"]');
    await page.waitForSelector('#kb-lt', { timeout: 10000 });
    const chuaXep = await chuCua('#kb-lt-chua-xep');
    check('thẻ "#kb-lt-chua-xep": "Còn 2 mục tiêu chưa xếp tuần (Let\'s Explore 3–4 tuổi: 2)"',
      chuaXep.includes('Còn 2 mục tiêu chưa xếp tuần') && chuaXep.includes("Let's Explore 3–4 tuổi: 2"), chuaXep);
    await page.locator('details.kb-lt-lua[data-nho="lt|4-5"] > summary').click();
    await page.locator('details.kb-lt-mon[data-nho="lt|4-5|cam-toan"] > summary').click();
    await page.waitForTimeout(300);
    const monKho = page.locator('details.kb-lt-mon[data-nho="lt|4-5|cam-toan"]');
    const ngan6 = (await monKho.locator('.kb-lt-block').allInnerTexts()).map(x => x.trim());
    check('Maths 4–5: sáu dòng ngăn "Block 1" … "Block 6"', ngan6.join('|') === 'Block 1|Block 2|Block 3|Block 4|Block 5|Block 6', ngan6);
    const tdKho = (await monKho.locator('details.kb-lt-tuan > summary').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('tuần 6 là "Củng cố 1 · tuần củng cố", tuần 7 "Củng cố 2"',
      /^6\. Củng cố 1 · tuần củng cố/.test(tdKho[5] || '') && /^7\. Củng cố 2/.test(tdKho[6] || ''), tdKho.slice(4, 8));
    await monKho.locator('details.kb-lt-tuan').first().locator(':scope > summary').click();
    await page.waitForTimeout(200);
    const chuKho = await page.locator('#kb-lt').innerText();
    const loaiKho = [...new Set((await monKho.locator('.kb-lt-loai').allTextContents()).map(x => x.replace(/^·\s*/, '').trim()))].sort();
    check('nhãn loại như tệp gốc (Focus / Ongoing / Partial), "Trọng tâm" không còn',
      loaiKho.join('|') === 'Focus|Ongoing|Partial' && !/Trọng tâm/.test(chuKho), loaiKho);
    await soiMan('#kb-lt', 'kho lộ trình');

    // =======================================================================
    console.log('\n[2] Cô Cambridge: mời đặt lịch, đặt lịch, danh sách bé');
    await dangNhap('giaovien.nn', '123456');
    await moKeHoach();
    await page.waitForSelector('#kb-blk-lich', { timeout: 10000 });
    check('mở màn là tab Cambridge của cô', (await page.locator('#kb-ct [data-ct="nuoc-ngoai"]').getAttribute('class')) === 'active');
    const loiMoi = await chuCua('#kb-blk-lich');
    check('nhóm chưa có lịch: lời mời đặt lịch, có nút "#kb-blk-dat-lich", không phải lỗi',
      /Nhóm chưa có lịch Cambridge theo block/.test(loiMoi) && await page.locator('#kb-blk-dat-lich').count() === 1
        && !/không có quyền|lỗi/i.test(loiMoi), loiMoi);
    check('tab Cambridge không còn chip bài tháng (.kb-bai) và lối tắt của tháng',
      await page.locator('.kb-bai').count() === 0 && await page.locator('#kb-chep, #kb-ca-nhom, #kb-luu').count() === 0);
    check('chưa bé nào có kế hoạch tháng Cambridge → không có nút "#kb-cam-thang-cu"', await page.locator('#kb-cam-thang-cu').count() === 0);
    check('có dòng "Cambridge lập theo block … ô Tháng dùng cho hai phần còn lại"',
      /Cambridge lập theo block[\s\S]*ô Tháng phía trên dùng cho hai phần còn lại/.test(await chuCua('#kb-blk')));
    await soiMan('#kb-blk', 'màn mời đặt lịch');

    await page.click('#kb-blk-dat-lich');
    await page.waitForSelector('#kb-blk-ngay', { timeout: 5000 });
    check('hộp đặt lịch: số tuần mặc định 7', await page.inputValue('#kb-blk-so-tuan') === '7');
    await page.fill('#kb-blk-ngay', D0);
    await page.waitForTimeout(200);
    const xemTruoc = await chuCua('#kb-blk-xem-truoc');
    check(`xem trước tính ngay trên máy: có "${BLOCK2}"`, xemTruoc.includes(BLOCK2), xemTruoc);
    await page.click('#kb-blk-luu-lich');
    await page.waitForTimeout(1200);
    const lich = await chuCua('#kb-blk-lich');
    check(`thẻ lịch có "${BLOCK2}" và chữ "đang diễn ra"`, lich.includes(BLOCK2) && /đang diễn ra/.test(lich), lich);
    const dongDangHoc = (await page.locator('.kb-blk-dong-lich', { hasText: 'đang diễn ra' }).allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('"đang diễn ra" nằm đúng ở Block 2', dongDangHoc.length === 1 && dongDangHoc[0].startsWith('Block 2'), dongDangHoc);
    const dongS1 = await chuCua('.kb-blk-be[data-be="s1"]');
    check('hàng bé s1: lứa "4–5 tuổi", "Block 2 · …", trạng thái "Chưa lập"',
      dongS1.includes('4–5 tuổi') && dongS1.includes(BLOCK2) && /Chưa lập/.test(dongS1), dongS1);
    check('cuối thẻ có nút gửi duyệt cả nhóm', await page.locator('#kb-blk-gui-nhom').count() === 1);
    await soiMan('#kb-blk', 'lịch và danh sách bé');

    // Phản hồi 09/12 mục 6: sửa ngày bắt đầu / kết thúc của từng block.
    {
      const BLOCK3_NGAN = tenBlock(3, cong(D0, 98), cong(D0, 132));
      const BLOCK4_SAU_TET = tenBlock(4, cong(D0, 147), cong(D0, 195));
      const BLOCK5_NOI = tenBlock(5, cong(D0, 196), cong(D0, 244));
      const dongNgay = (so) => page.locator(`#kb-blk-sua-ngay .kb-blk-ngay-dong[data-so="${so}"]`);
      const datNgay = async (so, lop, gt) => {
        await dongNgay(so).locator(lop).fill(gt);
        await dongNgay(so).locator(lop).dispatchEvent('change');
        await page.waitForTimeout(150);
      };
      await page.click('#kb-blk-dat-lich');
      await page.waitForSelector('#kb-blk-sua-ngay', { timeout: 5000 });
      check('hộp sửa lịch có mục "Sửa ngày bắt đầu, ngày kết thúc từng block", gập sẵn khi chưa block nào sửa',
        /Sửa ngày bắt đầu, ngày kết thúc từng block/.test(await chuCua('#kb-blk-sua-ngay > summary'))
          && !(await page.locator('#kb-blk-sua-ngay').evaluate(el => el.open)));
      await page.click('#kb-blk-sua-ngay > summary');
      check('mỗi block một hàng hai ô ngày, Block 1 bắt đầu theo ô ngày phía trên (khoá)',
        await page.locator('#kb-blk-sua-ngay .kb-blk-ngay-dong').count() === 6 && await dongNgay(1).locator('.kb-blk-tu').isDisabled()
          && await dongNgay(2).locator('.kb-blk-tu').inputValue() === cong(D0, 49));
      await datNgay(3, '.kb-blk-den', cong(D0, 132));
      await datNgay(4, '.kb-blk-tu', cong(D0, 147));
      await datNgay(4, '.kb-blk-den', cong(D0, 195));
      const xem6 = await chuCua('#kb-blk-xem-truoc');
      check(`xem trước: "${BLOCK3_NGAN} · ngày riêng", "${BLOCK4_SAU_TET} · ngày riêng", Block 5 nối liền "${BLOCK5_NOI}"`,
        xem6.includes(`${BLOCK3_NGAN} · ngày riêng`) && xem6.includes(`${BLOCK4_SAU_TET} · ngày riêng`) && xem6.includes(BLOCK5_NOI)
          && !xem6.includes(`${BLOCK5_NOI} · ngày riêng`), xem6);
      await page.click('#kb-blk-luu-lich');
      await page.waitForTimeout(1200);
      const lich6 = await chuCua('#kb-blk-lich');
      const l6 = (await req('GET', '/api/kehoachbe/block/lich?classId=c1', { cookie: NN })).data || {};
      check('lưu → thẻ lịch ghi "Block 3, Block 4 đã sửa ngày riêng" và khoảng ngày mới; máy chủ giữ đúng hai block',
        lich6.includes('Block 3, Block 4 đã sửa ngày riêng') && lich6.includes(BLOCK3_NGAN) && lich6.includes(BLOCK4_SAU_TET)
          && lich6.includes(BLOCK5_NOI) && (l6.ngayRieng || []).map(x => x.soBlock).join() === '3,4', [lich6, l6.ngayRieng]);
      await page.click('#kb-blk-dat-lich');
      await page.waitForSelector('#kb-blk-sua-ngay', { timeout: 5000 });
      check('mở lại hộp: mục sửa ngày mở sẵn vì đã có block sửa ngày', await page.locator('#kb-blk-sua-ngay').evaluate(el => el.open));
      await datNgay(4, '.kb-blk-tu', cong(D0, 120));
      await page.click('#kb-blk-luu-lich');
      await page.waitForTimeout(800);
      check('Block 4 chồng lên Block 3 → báo "Block 4 phải bắt đầu sau ngày kết thúc của Block 3 (…)", hộp vẫn mở',
        (await toastCuoi()).includes(`Block 4 phải bắt đầu sau ngày kết thúc của Block 3 (${duNgay(cong(D0, 132))})`)
          && await page.locator('#kb-blk-luu-lich').count() === 1, await toastCuoi());
      await soiMan('#modal-overlay', 'hộp sửa ngày từng block');
      await page.click('#kb-blk-sua-ngay .kb-blk-mac-dinh');
      await page.waitForTimeout(150);
      check('"Về ngày mặc định": xem trước về các block liền nhau', (await chuCua('#kb-blk-xem-truoc')).includes(BLOCK2)
        && !(await chuCua('#kb-blk-xem-truoc')).includes('ngày riêng'));
      await page.click('#kb-blk-luu-lich');
      await page.waitForTimeout(1200);
      const l6b = (await req('GET', '/api/kehoachbe/block/lich?classId=c1', { cookie: NN })).data || {};
      check('lưu → hết ngày riêng, thẻ lịch không còn dòng "đã sửa ngày riêng"',
        (l6b.ngayRieng || []).length === 0 && !/đã sửa ngày riêng/.test(await chuCua('#kb-blk-lich')) && (await chuCua('#kb-blk-lich')).includes(BLOCK2),
        l6b.ngayRieng);
    }

    // =======================================================================
    console.log('\n[3] Kế hoạch block của bé: chọn block, mục tiêu theo môn → tuần, lưu, gửi, rút lại');
    await page.click('[data-blk-mo="s1"]');
    await page.waitForSelector('#kb-blk-chon', { timeout: 10000 });
    check('ô "Bé" phía trên chuyển sang bé s1', await page.inputValue('#kb-be') === 's1');
    const opt = (await page.locator('#kb-blk-chon option').allTextContents()).map(x => x.trim());
    check('ô chọn block có 6 block, mỗi block kèm khoảng ngày', opt.length === 6 && opt.every((x, i) => x.startsWith(`Block ${i + 1} · `)), opt);
    check(`mặc định chọn block đang học: "${BLOCK2} · đang học"`, (await page.locator('#kb-blk-chon option:checked').innerText()).trim() === `${BLOCK2} · đang học`,
      await page.locator('#kb-blk-chon option:checked').innerText());
    const mon = (await page.locator('details.kb-blk-mon > summary').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('ba môn theo thứ tự lộ trình, Maths "10 mục tiêu", ESL "5 mục tiêu", Let\'s Explore 4–5 "chưa có lộ trình"',
      mon.length === 3 && mon.includes('Maths · 10 mục tiêu') && mon.some(x => / · 5 mục tiêu$/.test(x))
        && mon.some(x => /^Let's Explore · chưa có lộ trình$/.test(x)), mon);
    const maths = page.locator('details.kb-blk-mon[data-con="cam-toan"]');
    if (!(await maths.evaluate(el => el.open))) await maths.locator(':scope > summary').click();
    await page.waitForTimeout(250);
    const tuanMaths = (await maths.locator('.kb-blk-tuan > div:first-child').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('Maths Block 2: 7 tuần "Block 2 · Tuần 1" … "Tuần 5", "Củng cố 1", "Củng cố 2"',
      tuanMaths.length === 7 && tuanMaths[0] === 'Block 2 · Tuần 1' && /^Củng cố 1 · tuần củng cố$/.test(tuanMaths[5]) && /^Củng cố 2/.test(tuanMaths[6]), tuanMaths);
    check('tuần củng cố trống: "Tuần củng cố — cô ôn lại, giúp các bạn hoàn thiện kỹ năng của block"',
      /Tuần củng cố — cô ôn lại, giúp các bạn hoàn thiện kỹ năng của block/.test(await maths.locator('.kb-blk-tuan').nth(5).innerText()));
    const ma = await maths.locator('.kb-blk-ma').allInnerTexts();
    check('mã mục tiêu hiện cho cô, đúng các tuần 6–10 (2Mn.6a … 2Mn.10b)',
      ma.length === 10 && ma[0] === '2Mn.6a' && ma[9] === '2Mn.10b', ma);
    const loai = [...new Set(await maths.locator('.kb-blk-loai').allInnerTexts())].sort();
    check('nhãn loại chỉ là Focus / Ongoing / Partial', loai.join('|') === 'Focus|Ongoing|Partial', loai);
    const dong1 = (await maths.locator('.kb-blk-dong').first().innerText()).replace(/\s+/g, ' ').trim();
    check('dòng mục tiêu: "2Mn.6a · Count shells in tray 6 (made up) · <loại>"', /^2Mn\.6a · Count shells in tray 6 \(made up\) · (Focus|Ongoing|Partial)$/.test(dong1), dong1);
    const nutBo = await page.locator('#kb-blk button').evaluateAll(els => els.map(e => e.textContent.trim()).filter(t => /bỏ/i.test(t)));
    check('không có nút bỏ mục tiêu nào (đủ mọi mục tiêu của block)', nutBo.length === 0, nutBo);
    check('dòng "đủ mọi mục tiêu của block; muốn đổi, văn phòng sửa lộ trình"',
      /đủ mọi mục tiêu của block; muốn đổi, văn phòng sửa lộ trình ở Kho bài học/.test(await chuCua('#kb-blk-ke')));
    await soiMan('#kb-blk', 'kế hoạch block của bé');

    const LOI_NHAN = 'Block này các con làm quen hình khối và hát bài chào (thử)';
    await page.fill('#kb-blk-ghi-chu', LOI_NHAN);
    await page.click('#kb-blk-luu');
    await page.waitForTimeout(1200);
    let k = (await blockApi('s1')).ke || {};
    check('Lưu nháp → máy chủ có kế hoạch Block 2 "nhap" với đúng lời nhắn', k.trangThai === 'nhap' && k.ghiChu === LOI_NHAN, k);
    check('sau khi lưu, màn đọc lại đúng lời nhắn', await page.inputValue('#kb-blk-ghi-chu') === LOI_NHAN);
    await page.click('#kb-blk-gui');
    await page.waitForTimeout(1200);
    k = (await blockApi('s1')).ke || {};
    check('Gửi quản lý duyệt → "cho-duyet"', k.trangThai === 'cho-duyet', k.trangThai);
    check('màn ghi "Chờ quản lý duyệt", lời nhắn khoá, có nút Rút lại',
      /Chờ quản lý duyệt/.test(await chuCua('#kb-blk-ke')) && await page.locator('#kb-blk-ghi-chu').count() === 0
        && await page.locator('[data-blk-rut]').count() === 1 && (await chuCua('#kb-blk-ke')).includes(LOI_NHAN));
    await page.click('[data-blk-rut]');
    await page.waitForTimeout(1200);
    check('Rút lại → "nhap", ô lời nhắn mở lại', ((await blockApi('s1')).ke || {}).trangThai === 'nhap' && await page.locator('#kb-blk-ghi-chu').count() === 1);
    await page.click('#kb-blk-gui');
    await page.waitForTimeout(1200);
    check('gửi lại → "cho-duyet"', ((await blockApi('s1')).ke || {}).trangThai === 'cho-duyet');
    await soiMan('#kb-blk', 'kế hoạch đang chờ duyệt');

    // Bản do chính quản lý gửi: quản lý đó không có nút duyệt.
    const tuGui = await req('POST', '/api/kehoachbe/block/gui-duyet', { cookie: QL, body: { studentId: 's5' } });
    check('(dựng cảnh) quản lý tự gửi kế hoạch block của bé s5 → 200', tuGui.status === 200 && tuGui.data.daGui === 1, tuGui.data);

    // =======================================================================
    console.log('\n[4] Quản lý: số trên tab, khối "#kb-dy-block", gửi lại phải có lý do, duyệt');
    await dangNhap('hieutruong', 'quantri2026');
    await moKeHoach();
    const nhanTab = (await page.locator('#kb-tabs [data-tab="duyet"]').innerText()).trim();
    check('tab ghi "Duyệt (2)" — hai kế hoạch block đang chờ, chưa có kế hoạch tháng nào', nhanTab === 'Duyệt (2)', nhanTab);
    await page.click('#kb-tabs [data-tab="duyet"]');
    await page.waitForSelector('#kb-dy-block .kb-blk-dong-duyet', { timeout: 10000 });
    const soMuc = ((await blockApi('s1')).block || {}).soMucTieu;
    const dongS1d = await chuCua('.kb-blk-dong-duyet:has-text("Nguyễn Bảo An")');
    check(`khối block: bé s1 "${BLOCK2} · ${soMuc} mục tiêu" kèm lời nhắn của cô`,
      dongS1d.includes(`${BLOCK2} · ${soMuc} mục tiêu`) && dongS1d.includes(LOI_NHAN), dongS1d);
    check('khối block dùng hàng riêng, không lẫn vào danh sách tháng (.kb-dong-duyet)', await page.locator('.kb-dong-duyet').count() === 0);
    const dongS5 = page.locator('.kb-blk-dong-duyet:has-text("Đỗ Khánh Vy")');
    check('bản quản lý tự gửi: ghi "nhờ một quản lý khác duyệt", không có nút Duyệt',
      /nhờ một quản lý khác duyệt giúp/.test(await dongS5.innerText()) && await dongS5.locator('[data-blk-duyet]').count() === 0);
    check('chỉ một bản duyệt được → không có nút "Duyệt cả nhóm"', await page.locator('[data-blk-duyet-nhom]').count() === 0);
    await soiMan('#kb-dy-block', 'khối duyệt kế hoạch block');
    const dS1 = page.locator('.kb-blk-dong-duyet:has-text("Nguyễn Bảo An")');
    await dS1.locator('[data-blk-xem]').click();
    await page.waitForSelector('#modal-overlay .kb-blk-xem', { timeout: 5000 });
    check('"Xem mục tiêu": hộp liệt kê mục tiêu theo môn, có mã', await page.locator('#modal-overlay .kb-blk-ma').count() === soMuc);
    await page.evaluate(() => UI.closeModal());
    await dS1.locator('[data-blk-tra-lai]').click();
    await page.waitForSelector('#kb-blk-tra-luu', { timeout: 5000 });
    await page.click('#kb-blk-tra-luu');
    await page.waitForTimeout(500);
    check('gửi lại bỏ trống lý do → không gửi (hộp vẫn mở), máy chủ vẫn "cho-duyet"',
      await page.locator('#kb-blk-tra-luu').count() === 1 && ((await blockApi('s1')).ke || {}).trangThai === 'cho-duyet');
    await page.evaluate(() => UI.closeModal());
    await dS1.locator('[data-blk-duyet]').click();
    await page.waitForTimeout(1500);
    check('Duyệt → máy chủ "da-duyet"', ((await blockApi('s1')).ke || {}).trangThai === 'da-duyet');
    check('màn duyệt: bé s1 rời khối, tab về "Duyệt (1)"',
      await page.locator('.kb-blk-dong-duyet:has-text("Nguyễn Bảo An")').count() === 0
        && (await page.locator('#kb-tabs [data-tab="duyet"]').innerText()).trim() === 'Duyệt (1)');

    // =======================================================================
    console.log('\n[5] Cô thấy "Đã duyệt"; nhìn lại cuối block toàn màn hình');
    await dangNhap('giaovien.nn', '123456');
    await moKeHoach();
    await page.waitForSelector('.kb-blk-be[data-be="s1"]', { timeout: 10000 });
    check('danh sách bé: s1 "Đã duyệt"', /Đã duyệt/.test(await chuCua('.kb-blk-be[data-be="s1"]')));
    // Phản hồi 09/12 mục 7: dòng đếm dưới ô "Bé" ở tab Cambridge đếm kế hoạch
    // BLOCK (s1 đã duyệt, s5 chờ duyệt), không đếm kế hoạch tháng (chưa có bản nào).
    {
      const dsBe = ((await req('GET', '/api/kehoachbe/block/lich?classId=c1', { cookie: NN })).data || {}).be || [];
      const hoc = dsBe.filter(b => !b.khongHoc && !b.chuaRoLua);
      const dem = (tt) => hoc.filter(b => b.ke && b.ke.trangThai === tt).length;
      const muon = `${dsBe.length} bé · chưa lập ${hoc.filter(b => !b.ke).length} · chờ duyệt ${dem('cho-duyet')} · đã duyệt ${dem('da-duyet')}`;
      await page.waitForTimeout(300);
      const dongDem = await chuCua('.card:has(#kb-be) .muted.small');
      check(`tab Cambridge: dòng đếm theo kế hoạch block "${muon}" (chờ duyệt 1, đã duyệt 1)`,
        dem('cho-duyet') === 1 && dem('da-duyet') === 1 && dongDem.trim() === muon, dongDem);
      await page.click('#kb-ct [data-ct="chu-nhiem"]');
      await page.waitForTimeout(500);
      const dongThang = await chuCua('.card:has(#kb-be) .muted.small');
      check('sang tab Montessori & KNS: dòng đếm về kế hoạch tháng (chưa bé nào có bản tháng)',
        dongThang.trim() === `${dsBe.length} bé · chưa lập ${dsBe.length} · chờ duyệt 0 · đã duyệt 0`, dongThang);
      await page.click('#kb-ct [data-ct="nuoc-ngoai"]');
      await page.waitForSelector('.kb-blk-be[data-be="s1"]', { timeout: 10000 });
      await page.waitForTimeout(300);
      check('về tab Cambridge: dòng đếm lại theo kế hoạch block', (await chuCua('.card:has(#kb-be) .muted.small')).trim() === muon);
    }
    await page.selectOption('#kb-be', 's1');
    await page.waitForSelector('#kb-blk-nhin-lai', { timeout: 10000 });
    const keDuyet = await chuCua('#kb-blk-ke');
    check('kế hoạch đã duyệt: badge "Đã duyệt", lời nhắn chỉ đọc, không còn Lưu / Gửi',
      /Đã duyệt/.test(keDuyet) && keDuyet.includes(LOI_NHAN) && await page.locator('#kb-blk-ghi-chu, #kb-blk-luu, #kb-blk-gui').count() === 0, keDuyet);
    await page.click('#kb-blk-nhin-lai');
    await page.waitForSelector('#modal-overlay .kb-bnl', { timeout: 5000 });
    const hop = page.locator('#modal-overlay');
    const kichThuoc = await hop.locator('.modal').evaluate(el => [el.getBoundingClientRect().width, window.innerWidth]);
    check('nhìn lại mở toàn màn hình', await page.locator('#modal-overlay.kb-toan-man').count() === 1 && Math.abs(kichThuoc[0] - kichThuoc[1]) <= 1, kichThuoc);
    const soMucNl = await hop.locator('.kb-bnl-muc').count();
    check(`mỗi mục tiêu khác nhau một lần (${soMuc} mục)`, soMucNl === soMuc, soMucNl);
    // Thang Cambridge (chủ dự án chốt 09/12): bốn mức của trường, không có nút
    // "Chưa quan sát thấy" (trước đây Đ271 đòi nút này ở mọi mục).
    const nutMd = (await hop.locator('.kb-bnl-muc').first().locator('.kb-bnl-md .kb-nl-nut').allInnerTexts()).map(x => x.trim());
    check('mỗi mục có đúng bốn mức của thang Cambridge', nutMd.join('|') === 'NA · Chưa dạy|W · Đang thực hành|S · Đạt yêu cầu|M · Thuần thục'
      && await hop.locator('.kb-bnl-md .kb-nl-nut').count() === soMucNl * 4, nutMd);
    check('không mục nào có nút "Chưa quan sát thấy"', await hop.locator('.kb-bnl-md [data-gt="chua-quan-sat-thay"]').count() === 0);
    check('có hai ô việc làm tiếp: ở lớp, ở nhà', await hop.locator('#kb-bnl-o-lop').count() === 1 && await hop.locator('#kb-bnl-o-nha').count() === 1);
    check('hàng "Ở block sau": Không / Củng cố ở block sau / Mở rộng ở block sau',
      (await hop.locator('.kb-bnl-tt').first().locator('.kb-nl-nut').allInnerTexts()).map(x => x.trim()).join('|') === 'Không|Củng cố ở block sau|Mở rộng ở block sau');
    check('ô ghi chú chưa vẽ sẵn — mở bằng nút', await hop.locator('textarea.kb-bnl-nx').count() === 0 && await hop.locator('.kb-bnl-mo-nx').count() === soMucNl);
    const muc1 = hop.locator('.kb-bnl-muc').nth(0);
    const muc2 = hop.locator('.kb-bnl-muc').nth(1);
    await muc2.locator('.kb-bnl-md [data-gt="chua-day"]').click();
    await muc2.locator('.kb-bnl-tt [data-gt="cung-co"]').click();
    await soiMan('#modal-overlay', 'màn nhìn lại cuối block');
    await muc1.locator('.kb-bnl-md [data-gt="da-vung"]').click();
    check('bấm "Đạt yêu cầu": nút sáng lên, hàng nhớ giá trị', (await muc1.locator('.kb-bnl-md').getAttribute('data-gt')) === 'da-vung'
      && (await muc1.locator('.kb-bnl-md [data-gt="da-vung"]').getAttribute('aria-pressed')) === 'true');
    await muc1.locator('.kb-bnl-mo-nx').click();
    await muc1.locator('textarea.kb-bnl-nx').fill('Con đếm vỏ sò rất chắc tay (thử)');
    await page.click('#kb-bnl-luu');
    await page.waitForTimeout(800);
    check('chọn "Đạt yêu cầu" mà chưa ghi việc làm tiếp → báo QUY TẮC 5, hộp vẫn mở',
      /Mỗi nhận định đi kèm một việc làm tiếp/.test(await toastCuoi()) && await page.locator('#modal-overlay .kb-bnl').count() === 1, await toastCuoi());
    check('máy chủ chưa ghi gì', Object.keys((await blockApi('s1')).nhinLai || {}).length === 0);
    await page.fill('#kb-bnl-o-nha', 'Cùng con đếm bát đũa khi dọn cơm (thử)');
    await page.click('#kb-bnl-luu');
    await page.waitForTimeout(1500);
    const sau = await blockApi('s1');
    const id1 = await muc1.getAttribute('data-bai').catch(() => null);
    const nl = sau.nhinLai || {};
    const daVung = Object.values(nl).filter(x => x.mucDo === 'da-vung');
    check('ghi "ở nhà" → lưu được: một mục "Đạt yêu cầu" kèm ghi chú, một mục "Chưa dạy" củng cố ở block sau',
      daVung.length === 1 && daVung[0].nhanXet === 'Con đếm vỏ sò rất chắc tay (thử)'
        && Object.values(nl).some(x => x.mucDo === 'chua-day' && x.tiepTuc === 'cung-co')
        && sau.ke.oNha === 'Cùng con đếm bát đũa khi dọn cơm (thử)', { nl, oNha: sau.ke && sau.ke.oNha, id1 });
    check('lưu xong hộp đóng, kế hoạch hiện mức đã nhìn lại cạnh mục tiêu',
      await page.locator('#modal-overlay .kb-bnl').count() === 0 && /S · Đạt yêu cầu/.test(await chuCua('#kb-blk-ke')));
    await soiMan('#kb-blk', 'kế hoạch sau khi nhìn lại');

    // =======================================================================
    console.log('\n[5b] Quản lý mở lại kế hoạch đã duyệt: phải có lý do, về "Cô đang soạn"; cô không có nút');
    check('cô Cambridge xem kế hoạch đã duyệt: không có nút "Mở lại"', await page.locator('#kb-blk-mo-lai').count() === 0
      && !/Mở lại/.test(await chuCua('#kb-blk-ke')));
    await dangNhap('hieutruong', 'quantri2026');
    await moKeHoach();
    if (await page.locator('#kb-nhom').count() && await page.inputValue('#kb-nhom') !== 'c1') {
      await page.selectOption('#kb-nhom', 'c1');
      await page.waitForTimeout(800);
    }
    await page.click('#kb-ct [data-ct="nuoc-ngoai"]');
    await page.waitForSelector('#kb-blk-lich', { timeout: 10000 });
    await page.selectOption('#kb-be', 's1');
    await page.waitForSelector('#kb-blk-chon', { timeout: 10000 });
    check('quản lý xem kế hoạch đã duyệt của s1: có nút "Mở lại"',
      await page.locator('#kb-blk-mo-lai').count() === 1 && /Mở lại/.test(await chuCua('#kb-blk-mo-lai')));
    await page.click('#kb-blk-mo-lai');
    await page.waitForSelector('#kb-blk-mo-lai-luu', { timeout: 5000 });
    const hopMo = await chuCua('#modal-overlay');
    check('hộp mở lại: ô "Lý do mở lại", câu "cô sửa được … phải được duyệt lại"',
      /Lý do mở lại/.test(hopMo) && /cô sửa được kế hoạch này, và kế hoạch phải được duyệt lại/.test(hopMo), hopMo);
    await soiMan('#modal-overlay', 'hộp mở lại kế hoạch');
    await page.click('#kb-blk-mo-lai-luu');
    await page.waitForTimeout(600);
    check('mở lại bỏ trống lý do → không mở (hộp vẫn mở, có lời nhắc), máy chủ vẫn "da-duyet"',
      await page.locator('#kb-blk-mo-lai-luu').count() === 1 && /vì sao mở lại/.test(await toastCuoi())
        && ((await blockApi('s1')).ke || {}).trangThai === 'da-duyet', await toastCuoi());
    const LY_DO_MO = 'Cô ghi thêm bài hát mới cho gia đình (thử)';
    await page.fill('#kb-blk-mo-lai-ly-do', LY_DO_MO);
    await page.click('#kb-blk-mo-lai-luu');
    await page.waitForTimeout(1500);
    const moRa = (await blockApi('s1')).ke || {};
    check('có lý do → máy chủ "nhap", lý do lưu đúng', moRa.trangThai === 'nhap' && moRa.yKienDuyet === LY_DO_MO, moRa);
    const keMo = await chuCua('#kb-blk-ke');
    check('màn vẽ lại: hộp đóng, badge "Cô đang soạn", dòng "Quản lý mở lại: …", hết nút "Mở lại"',
      await page.locator('#modal-overlay #kb-blk-mo-lai-luu').count() === 0 && /Cô đang soạn/.test(keMo)
        && keMo.includes(`Quản lý mở lại: ${LY_DO_MO}`) && await page.locator('#kb-blk-mo-lai').count() === 0, keMo);
    await soiMan('#kb-blk', 'kế hoạch vừa mở lại');
    await dangNhap('giaovien.nn', '123456');
    await moKeHoach();
    await page.waitForSelector('#kb-blk-lich', { timeout: 10000 });
    await page.selectOption('#kb-be', 's1');
    await page.waitForSelector('#kb-blk-chon', { timeout: 10000 });
    check('cô mở lại kế hoạch: sửa được lời nhắn, có Lưu nháp / Gửi, không có nút "Mở lại"',
      await page.locator('#kb-blk-ghi-chu').count() === 1 && await page.inputValue('#kb-blk-ghi-chu') === LOI_NHAN
        && await page.locator('#kb-blk-luu, #kb-blk-gui').count() === 2 && await page.locator('#kb-blk-mo-lai').count() === 0);

    // =======================================================================
    console.log('\n[5c] Lịch riêng của bé thiếu ngày sinh: ô ngày trống, chỉ chọn lứa → bé theo block của nhóm');
    { const c = new Database(path.join(DIR, 'school.db')); try { c.prepare("UPDATE students SET dob = '' WHERE id = 's6'").run(); } finally { c.close(); } }
    const blockNhom = ((await req('GET', '/api/kehoachbe/block/lich?classId=c1', { cookie: QL })).data?.cacBlock || []).find(c => c.hienTai)?.soBlock;
    const hangS6 = async () => ((await req('GET', '/api/kehoachbe/block/lich?classId=c1', { cookie: QL })).data?.be || []).find(b => b.studentId === 's6') || {};
    const moRiengS6 = async () => {
      await page.click('[data-blk-rieng="s6"]');
      await page.waitForSelector('#kb-blk-rieng-ngay', { timeout: 5000 });
    };
    await dangNhap('hieutruong', 'quantri2026');
    await moKeHoach();
    if (await page.locator('#kb-nhom').count() && await page.inputValue('#kb-nhom') !== 'c1') {
      await page.selectOption('#kb-nhom', 'c1');
      await page.waitForTimeout(800);
    }
    await page.click('#kb-ct [data-ct="nuoc-ngoai"]');
    await page.waitForSelector('[data-blk-rieng="s6"]', { timeout: 10000 });
    check('(dựng cảnh) bé s6 thiếu ngày sinh: hàng mời chọn lứa ở "Lịch riêng"', /Chưa rõ lứa Cambridge/.test(await chuCua('.kb-blk-be[data-be="s6"]')));
    await moRiengS6();
    check('hộp lịch riêng: ô ngày trống (không tự điền hôm nay), ô "Bé đang học" khoá khi chưa có ngày',
      await page.inputValue('#kb-blk-rieng-ngay') === '' && await page.locator('#kb-blk-rieng-block').isDisabled(), await page.inputValue('#kb-blk-rieng-ngay'));
    check('hộp lịch riêng nói rõ: để trống ngày thì bé theo block của nhóm', /Để trống ngày thì bé theo/.test(await chuCua('#modal-overlay')));
    await soiMan('#modal-overlay', 'hộp lịch riêng');
    await page.selectOption('#kb-blk-rieng-lua', '4-5');
    await page.click('#kb-blk-luu-rieng');
    await page.waitForTimeout(1200);
    const s6a = await blockApi('s6');
    check('chỉ chọn lứa 4–5 → lưu được: máy chủ ghi lứa 4–5, bé theo lịch nhóm, block đang học = block của nhóm',
      !!blockNhom && s6a.lua === '4-5' && s6a.lich?.nguon === 'nhom' && s6a.block?.soBlock === blockNhom
        && (await hangS6()).blockHienTai?.soBlock === blockNhom && await page.locator('#kb-blk-luu-rieng').count() === 0,
      [s6a.lua, s6a.lich, blockNhom, await toastCuoi()]);
    check(`hàng bé s6 vẽ lại: "4–5 tuổi", "${BLOCK2}"`,
      (await chuCua('.kb-blk-be[data-be="s6"]')).includes('4–5 tuổi') && (await chuCua('.kb-blk-be[data-be="s6"]')).includes(BLOCK2),
      await chuCua('.kb-blk-be[data-be="s6"]'));
    await moRiengS6();
    check('mở lại lịch riêng chỉ có lứa: ô ngày vẫn trống', await page.inputValue('#kb-blk-rieng-ngay') === '');
    const LY_DO_S6 = 'Chờ gia đình bổ sung giấy khai sinh (thử)';
    await page.fill('#kb-blk-rieng-ly-do', LY_DO_S6);
    await page.click('#kb-blk-luu-rieng');
    await page.waitForTimeout(1200);
    const h6 = await hangS6();
    check('chỉ đổi lý do → lưu được, bé vẫn theo block của nhóm',
      h6.rieng?.lyDo === LY_DO_S6 && h6.rieng?.lua === '4-5' && h6.blockHienTai?.soBlock === blockNhom, [h6, await toastCuoi()]);
    await moRiengS6();
    await page.fill('#kb-blk-rieng-ngay', HOM_NAY());
    await page.dispatchEvent('#kb-blk-rieng-ngay', 'input');
    check('gõ ngày vào → ô "Bé đang học" mở ra', !(await page.locator('#kb-blk-rieng-block').isDisabled()));
    // 09/12 mục 6: lịch riêng cũng sửa được ngày từng block, bắt đầu từ block bé đang học.
    await page.selectOption('#kb-blk-rieng-block', '2');
    await page.waitForTimeout(150);
    const dongRieng = await page.locator('#kb-blk-sua-ngay .kb-blk-ngay-dong').evaluateAll(els => els.map(e => e.dataset.so));
    check('lịch riêng có ngày: hiện mục sửa ngày từng block, từ Block 2 trở đi, Block 2 bắt đầu đúng ngày đã chọn',
      !(await page.locator('#kb-blk-sua-ngay').evaluate(el => el.hidden)) && dongRieng[0] === '2'
        && await page.locator('#kb-blk-sua-ngay .kb-blk-ngay-dong[data-so="2"] .kb-blk-tu').inputValue() === HOM_NAY(), dongRieng);
    await page.evaluate(() => UI.closeModal());

    // =======================================================================
    console.log('\n[6] Phụ huynh không mở được màn này, không thấy mã mục tiêu');
    const PH = (await login('phuhuynh', '123456')).cookie;
    const phApi = await req('GET', '/api/kehoachbe/block?studentId=s1', { cookie: PH });
    check('phụ huynh gọi /api/kehoachbe/block → 401/403', phApi.status === 401 || phApi.status === 403, phApi.status);
    await dangNhap('phuhuynh', '123456');
    await page.goto(`${sv.BASE}/#/kehoachbe`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const chuPh = await page.locator('#view').innerText();
    check('màn của phụ huynh không có kế hoạch block, không có mã "2Mn."',
      await page.locator('#kb-blk, .kb-blk-ma').count() === 0 && !/2Mn\./.test(chuPh), chuPh.slice(0, 200));

    // =======================================================================
    console.log('\n[7] Kế hoạch tháng Cambridge cũ: nút "#kb-cam-thang-cu" chỉ cho bé có bản đó');
    // Bản tháng lập TRƯỚC khi trường nạp lộ trình — ghi thẳng vào bảng như dữ
    // liệu cũ trên máy: từ Đ277 máy chủ không nhận mục Cambridge MỚI vào kế
    // hoạch tháng cho bé lứa đã nạp lộ trình (s5, 3–4 tuổi).
    const nhapThang = await req('PUT', '/api/kehoachbe', { cookie: NN, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      danhSach: [{ studentId: 's5', capNhatLucGoc: null, muc: [{ gocLinhVuc: 'cambridge', noiDung: 'Việc Cambridge mới (thử)' }], baiHoc: [] }] } });
    check('(dựng cảnh) app cũ thêm việc Cambridge tháng mới cho s5 → 400 (Đ277)', nhapThang.status === 400, nhapThang.data);
    {
      const c = new Database(path.join(DIR, 'school.db'));
      try {
        const luc = new Date().toISOString();
        c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, lapLuc, yKienDuyet, capNhatLuc)
                   VALUES ('khb_cu_s5', 's5', 'c1', ?, 'nhap', 't5', ?, '', ?)`).run(THANG, luc, luc);
        c.prepare(`INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung, capNhatLuc)
                   VALUES ('khm_cu_s5', 'khb_cu_s5', 'cambridge', 'Nghe và làm theo hai chỉ dẫn (thử)', ?)`).run(luc);
        // Một mục tiêu lộ trình đã tích từ trước (3–4 tuổi, Let's Explore): khối môn có
        // bài thì trước Đ277 còn hiện ô "Chọn nhanh cả tuần".
        const muc34 = c.prepare(`SELECT baiHocId FROM kehoachbe_lotrinh_muctieu
                                  WHERE lua = '3-4' AND linhVucCon = 'cam-kham-pha' ORDER BY rowid LIMIT 1`).get();
        if (muc34) {
          c.prepare(`INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan, capNhatLuc)
                     VALUES ('khmb_cu_s5', 'khb_cu_s5', ?, 'hoc-moi', ?)`).run(muc34.baiHocId, luc);
        }
      } finally { c.close(); }
    }
    await dangNhap('giaovien.nn', '123456');
    await moKeHoach();
    await page.waitForSelector('#kb-blk-lich', { timeout: 10000 });
    check('cả nhóm: có nút "Xem kế hoạch tháng Cambridge đã lập"', /Xem kế hoạch tháng Cambridge đã lập/.test(await chuCua('#kb-cam-thang-cu')));
    await page.selectOption('#kb-be', 's1');
    await page.waitForSelector('#kb-blk-chon', { timeout: 10000 });
    check('bé s1 (không có kế hoạch tháng Cambridge) → không có nút', await page.locator('#kb-cam-thang-cu').count() === 0);
    await page.selectOption('#kb-be', '');
    await page.waitForSelector('#kb-cam-thang-cu', { timeout: 10000 });
    await page.click('#kb-cam-thang-cu');
    await page.waitForTimeout(500);
    const vungThang = page.locator('.kb-vung[data-goc="cambridge"]');
    check('lối tháng cũ: chỉ thẻ của bé s5, thấy đúng bản đã lập', await vungThang.count() === 1
      && (await page.locator('.kb-o[data-be="s5"]').inputValue()) === 'Nghe và làm theo hai chỉ dẫn (thử)', await vungThang.count());
    check('lối tháng cũ: dải "Cambridge nay lập theo block", không có "Đường tắt cho cả nhóm"',
      /Cambridge nay lập theo block/.test(await chuCua('#kb-cam-thang-the')) && await page.locator('#kb-chep, #kb-ca-nhom').count() === 0);
    // Đ277: máy chủ không nhận mục Cambridge MỚI vào kế hoạch tháng của bé lứa
    // đã có lộ trình — màn cũng không mời tích bài mới (s5 chỉ có một bài đã tích).
    check('lối tháng cũ: chỉ một nút bài (bài đã tích), có lời "Mục tiêu Cambridge mới lập ở kế hoạch theo block" (Đ277)',
      await page.locator('.kb-vung[data-goc="cambridge"] .kb-bai').count() === 1
        && /Mục tiêu Cambridge mới lập ở kế hoạch theo block/.test(await chuCua('.kb-vung[data-goc="cambridge"]')),
      await page.locator('.kb-vung[data-goc="cambridge"] .kb-bai').count());
    check('lối tháng cũ: không có "Chọn nhanh cả tuần", ô "Việc khác" đã có chữ chỉ đọc (Đ277)',
      await page.locator('.kb-vung[data-goc="cambridge"] .kb-chon-tuan').count() === 0
        && await page.locator('.kb-o[data-be="s5"]').evaluate(el => el.readOnly),
      await page.locator('.kb-vung[data-goc="cambridge"] .kb-chon-tuan').count());
    await page.click('#kb-cam-block');
    await page.waitForSelector('#kb-blk-lich', { timeout: 10000 });
    check('"Về kế hoạch Cambridge theo block" → lại màn block', await page.locator('#kb-blk').count() === 1 && await page.locator('.kb-vung').count() === 0);

    // Thử thay trường K10: đang ở lối tháng cũ của một bé rồi đổi ô "Bé" sang
    // bé khác cũng có bản tháng → phải thấy đúng màn như chọn thẳng bé đó
    // (màn block + nút "Xem kế hoạch tháng Cambridge đã lập"), không kẹt ở lối tháng.
    {
      const c = new Database(path.join(DIR, 'school.db'));
      try {
        const luc = new Date().toISOString();
        c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, lapLuc, yKienDuyet, capNhatLuc)
                   VALUES ('khb_cu_s1', 's1', 'c1', ?, 'nhap', 't5', ?, '', ?)`).run(THANG, luc, luc);
        c.prepare(`INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung, capNhatLuc)
                   VALUES ('khm_cu_s1', 'khb_cu_s1', 'cambridge', 'Gọi tên ba màu (thử)', ?)`).run(luc);
      } finally { c.close(); }
    }
    await moKeHoach();
    await page.waitForSelector('#kb-blk-lich', { timeout: 10000 });
    await page.selectOption('#kb-be', 's1');
    await page.waitForSelector('#kb-blk-chon', { timeout: 10000 });
    check('(đối chứng) chọn thẳng bé s1 (có bản tháng) → có nút "Xem kế hoạch tháng Cambridge đã lập"',
      /Xem kế hoạch tháng Cambridge đã lập/.test(await chuCua('#kb-cam-thang-cu')));
    await page.selectOption('#kb-be', 's5');
    await page.waitForSelector('#kb-cam-thang-cu', { timeout: 10000 });
    await page.click('#kb-cam-thang-cu');
    await page.waitForSelector('.kb-o[data-be="s5"]', { timeout: 10000 });
    await page.selectOption('#kb-be', 's1');
    await page.waitForTimeout(800);
    check('đang ở lối tháng cũ của s5, đổi sang s1 → màn block của s1 có nút "Xem kế hoạch tháng Cambridge đã lập" (K10)',
      /Xem kế hoạch tháng Cambridge đã lập/.test(await chuCua('#kb-cam-thang-cu')) && await page.locator('#kb-blk').count() === 1
        && await page.locator('.kb-vung').count() === 0,
      [await chuCua('#kb-than')]);

    // Đ280: đang ở lối tháng cũ rồi đổi ô "Nhóm" (người xem nhiều nhóm) → về
    // màn block như mở mới, không kẹt ở lối tháng của nhóm trước.
    await dangNhap('hieutruong', 'quantri2026');
    await moKeHoach();
    if (await page.locator('#kb-nhom').count() && await page.inputValue('#kb-nhom') !== 'c1') {
      await page.selectOption('#kb-nhom', 'c1');
      await page.waitForTimeout(800);
    }
    if (await page.locator('#kb-ct [data-ct="nuoc-ngoai"]').count()) {
      await page.click('#kb-ct [data-ct="nuoc-ngoai"]');
      await page.waitForTimeout(800);
    }
    await page.waitForSelector('#kb-cam-thang-cu', { timeout: 10000 });
    await page.click('#kb-cam-thang-cu');
    await page.waitForSelector('.kb-vung[data-goc="cambridge"]', { timeout: 10000 });
    const nhomKhac = await page.locator('#kb-nhom option').evaluateAll(os => os.map(o => o.value).filter(v => v !== 'c1'));
    await page.selectOption('#kb-nhom', nhomKhac[0]);
    await page.waitForTimeout(800);
    await page.selectOption('#kb-nhom', 'c1');
    await page.waitForTimeout(800);
    if (await page.locator('#kb-ct [data-ct="nuoc-ngoai"]').count()
      && !(await page.locator('#kb-ct [data-ct="nuoc-ngoai"].active').count())) {
      await page.click('#kb-ct [data-ct="nuoc-ngoai"]');
      await page.waitForTimeout(800);
    }
    check('quản lý: đang ở lối tháng cũ của nhóm c1, đổi nhóm rồi về c1 → màn block, không kẹt lối tháng (Đ280)',
      await page.locator('#kb-blk').count() === 1 && await page.locator('.kb-vung').count() === 0
        && await page.locator('#kb-cam-block').count() === 0,
      [nhomKhac[0], await chuCua('#kb-than')]);

    // =======================================================================
    console.log('\n[8] Nhóm khai nhà trẻ không có tab Cambridge');
    const nt = await req('PUT', '/api/admin/classes/c4/lua-tuoi', { cookie: QL, body: { lua: 'nha-tre' } });
    check('(dựng cảnh) khai nhóm c4 là nhà trẻ → 200', nt.status === 200, nt.data);
    await dangNhap('giaovien4', '123456');
    await moKeHoach();
    check('cô nhóm nhà trẻ: không có tab Cambridge, không có màn block',
      await page.locator('#kb-ct [data-ct="nuoc-ngoai"]').count() === 0 && await page.locator('#kb-blk').count() === 0);

    check(`không có lỗi JavaScript ở khổ ${viewport.width}px`, loiJs.length === 0, loiJs);
  } finally {
    await ctx.close();
    await sv.dung();
    donThuMucTam(DIR);
  }
}

try {
  await chay('[Khổ máy tính]', { width: 1280, height: 900 }, false, CONG);
  await chay('[Khổ điện thoại]', { width: 390, height: 844 }, true, CONG + 1);
} finally {
  await browser.close();
}
tongKet();
