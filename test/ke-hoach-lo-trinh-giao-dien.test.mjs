// Bài canh LỘ TRÌNH CAMBRIDGE THEO TUẦN trên trình duyệt thật (Đ275, đơn vị 3).
//
// Chạy bằng:  node test/ke-hoach-lo-trinh-giao-dien.test.mjs
//
// Chủ dự án (03/12): tệp Cambridge là "kế hoạch học tập phần cambridge theo
// từng tuần từng block để upload lên", nạp xong "vẫn cho bổ sung thêm được"
// (chèn tuần ôn tập, kiểm tra). Tệp thật là chữ của Cambridge — không nằm
// trong kho mã; bài này dựng tệp tổng hợp cùng bố cục bằng `xlsx.ghi`.
//
// Chạy trọn kịch bản ở khổ 1280px rồi khổ 390px, mỗi khổ một máy chủ mới:
//   [1] Kho bài (quản trị): chọn 2 tệp một lần → hộp xem trước ghi
//       "4–5 tuổi · Maths · 30 tuần", ô "Ẩn N bài Cambridge cũ" tích sẵn →
//       Lưu. Khối Cambridge cũ giữ tiêu đề, không liệt kê mục tiêu, ↑ vẫn xếp
//       được (máy chủ nhận đủ danh sách).
//   [2] 4–5 tuổi › Maths (thân môn chỉ dựng khi mở): "1. Block 1 · Tuần 1",
//       mã, câu, nhãn loại "Focus" (Đ276: như tệp gốc); 3–4 tuổi › Let's Explore có
//       "Chưa xếp tuần". Không chữ / nền đỏ-cam, không "%", không tràn ngang.
//   [3] Kế hoạch tháng của bé 4–5 tuổi (Đ276: lối tháng cũ cho bản đã lập,
//       mở bằng nút "Xem kế hoạch tháng Cambridge đã lập"): chip Maths theo thứ tự tuần, có mã.
//       Đ277: máy chủ không nhận mục Cambridge mới vào kế hoạch tháng của lứa đã
//       có lộ trình → lối này chỉ hoàn tất phần đã lập: chỉ chip đã tích, không
//       "Chọn nhanh cả tuần…", ô "Việc khác" đã có chữ chỉ đọc; Lưu nháp giữ đủ
//       mục cũ (bỏ phần thử "Chọn nhanh cả tuần" của Đ275 — lối đó không còn).
//   Đ276: mỗi block có thêm 2 tuần củng cố ở cuối → làn 30 tuần tệp thành 42
//       tuần, "Block 2 · Tuần 1" là tuần số 8.
//   [4] Sửa sau khi nạp (các đường /lo-trinh/tuan… của đơn vị 2): chèn tuần
//       "Ôn tập" sau tuần 5 → tải lại thấy "6. Ôn tập"; thêm một mục vào tuần
//       đó, bỏ một mục khỏi tuần 1 → tải lại vẫn đúng.
//   [5] Sửa sau Đ275: bấm đúp "Lưu tuần mới" / ↓ chỉ gửi một lần (ở [4] và
//       [5]); tên tuần 80 ký tự không làm ô "Thêm vào tuần…" tràn khổ 390px;
//       xem trước nhiều tệp có dòng "Tổng:" (ở [1]). (Phép "chọn nhanh nhiều
//       tuần liền chỉ còn một thông báo" ở [3] bỏ từ Đ277 — ô chọn tuần không còn.)
//   Cuối mỗi khổ: không lỗi JavaScript.
//
// Phần máy chủ có `test/ke-hoach-lo-trinh-cambridge.test.mjs`.
import { chromium } from 'playwright';
import Database from 'better-sqlite3';
import { createRequire } from 'module';
import path from 'path';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, batPhanHe, goCoNuocNgoaiMau, HOM_NAY, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 47500);
const THANG = HOM_NAY().slice(0, 7);

// --------------------------------------------------------------- TỆP TỔNG HỢP
const LOAI = ['Focus', 'Ongoing', 'Partial'];
// "EY2_Maths": 6 Block × 5 tuần, 6 statement, mỗi tuần hai statement.
// Tuần w có mã 2Mn.0(w%6+1) và 2Mn.0((w+1)%6+1) → tuần 1: 2Mn.02, 2Mn.03.
function tepMaths() {
  const hang = [['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại']];
  for (let w = 1; w <= 30; w++) {
    for (const i of [w % 6, (w + 1) % 6]) {
      hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w), 'Number', 'Counting',
        `2Mn.0${i + 1}`, `Count objects in group ${i + 1} (synthetic)`, LOAI[(w + i) % 3]]);
    }
  }
  return xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 2 – Mathematics: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
    { ten: 'Thống kê', hang: [['Thống kê'], ['Block', 'Tuần', 'Focus'], ['Block 1', 'Tuần 1', '7']] },
  ]);
}
// "EY1_Lets_Explore": cột "Lĩnh vực | Môn / Mảng", 3 tuần, 2 mục "Chưa có hoạt động".
function tepKhamPha() {
  return xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 1 – Let’s Explore: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang: [
      ['Block', 'Tuần', 'Tuần chung (1–30)', 'Lĩnh vực', 'Môn / Mảng', 'Mã', 'Learning statement', 'Loại'],
      ['Block 1', 'Tuần 1', '1', 'Creative Expression', 'Art and design', '1CEa.07', 'Talk about their own art (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 2', '2', 'Creative Expression', 'Music', '1CEm.08', 'Join in with chants (synthetic)', 'Ongoing'],
      ['Block 1', 'Tuần 3', '3', 'Understanding the World', 'People', '1UWp.07', 'Talk about family (synthetic)', 'Partial'],
    ] },
    { ten: 'Chưa có hoạt động', hang: [
      ['Learning statement không có tick nào'],
      ['Mã', 'Lĩnh vực', 'Môn / Mảng', 'Learning statement'],
      ['1CEa.03', 'Creative Expression', 'Art and design', 'Respond to art (synthetic)'],
      ['1UWp.20', 'Understanding the World', 'Places', 'Explore places (synthetic)'],
    ] },
  ]);
}
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const HAI_TEP = () => [
  { name: 'EY2_Maths_Ke_hoach_theo_tuan.xlsx', mimeType: MIME, buffer: tepMaths() },
  { name: 'EY1_Lets_Explore_Ke_hoach_theo_tuan.xlsx', mimeType: MIME, buffer: tepKhamPha() },
];

const browser = await chromium.launch({ executablePath: CHROMIUM });

async function chayKho(nhan, viewport, mobile, cong) {
  console.log(`\n================ ${nhan} — khổ ${viewport.width}px ================`);
  const DIR = thuMucTam(`ke-hoach-lo-trinh-gd-${viewport.width}`);
  sinhDuLieu(DIR);
  // Cô phụ trách soạn cả ba phần (trường chưa khai cô nước ngoài) — để cô c1
  // tự tích mục tiêu Cambridge trên màn của mình.
  goCoNuocNgoaiMau(DIR);
  batPhanHe(DIR, ['kehoachbe']);
  const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
  const sv = await dungMayChu({ port: cong, dir: DIR });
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
  // Tải lại cả trang: khối nào đang mở cũng quên, màn chỉ đọc được những gì
  // máy chủ đã lưu.
  const moKho = async () => {
    await page.goto(`${sv.BASE}/#/kehoachbe`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await page.click('#kb-tabs [data-tab="baihoc"]');
    await page.waitForSelector('#kb-lt', { timeout: 10000 });
    await page.waitForTimeout(500);
  };
  const mo = async (sel) => {
    const el = page.locator(sel).first();
    if (!(await el.evaluate(x => x.open))) await el.locator(':scope > summary').click();
    await page.waitForTimeout(250);
    return el;
  };
  const moMaths = async () => { await mo('details.kb-lt-lua[data-nho="lt|4-5"]'); return mo('details.kb-lt-mon[data-nho="lt|4-5|cam-toan"]'); };
  const tuanTheoTen = (mon, re) => mon.locator('details.kb-lt-tuan', { has: page.locator(':scope > summary', { hasText: re }) }).first();
  const tran = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const lt = async (cookie) => (await req('GET', '/api/kehoachbe/lo-trinh?tatCa=1', { cookie })).data || {};
  const lanMaths = (d) => (d.lan || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan') || { tuan: [] };
  const maCua = (d, id) => ((d.mucTieu || {})[id] || {}).ma;

  try {
    {
      const d = await login('hieutruong', mkQT);
      await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
    }
    const QL = (await login('hieutruong', 'quantri2026')).cookie;
    const GV = (await login('giaovien', '123456')).cookie;
    const khoApi = async () => ((await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data || {}).baiHoc || [];
    const nhomApi = async () => (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data || {};
    const mathsCu = (await khoApi()).filter(b => b.gocLinhVuc === 'cambridge' && b.linhVucCon === 'cam-toan');
    check('đối chứng — kho mẫu có ít nhất 2 bài Cambridge Maths cũ', mathsCu.length >= 2, mathsCu.length);

    // =======================================================================
    console.log('\n[1] Nạp 2 tệp một lần: xem trước, ẩn bài cũ, Lưu');
    await dangNhap('hieutruong', 'quantri2026');
    await moKho();
    check('kho có thẻ "Lộ trình Cambridge theo tuần" và nút nạp', await page.locator('#kb-lt-nap').isVisible()
      && /Lộ trình Cambridge theo tuần/.test(await page.locator('#kb-lt').innerText()));
    check('ô chọn tệp nhận nhiều tệp .xlsx', await page.locator('#kb-lt-tep').evaluate(o => o.multiple && /\.xlsx/.test(o.accept)));
    await page.setInputFiles('#kb-lt-tep', HAI_TEP());
    await page.waitForSelector('#kb-lt-xem', { timeout: 10000 });
    const xem = (await page.locator('#kb-lt-xem').innerText()).replace(/\s+/g, ' ');
    check('xem trước ghi "4–5 tuổi · Maths · 30 tuần · 6 mục tiêu"', xem.includes('4–5 tuổi · Maths · 30 tuần · 6 mục tiêu'), xem);
    check('xem trước ghi "3–4 tuổi · Let\'s Explore · 3 tuần · 5 mục tiêu (2 chưa xếp tuần)"',
      xem.includes("3–4 tuổi · Let's Explore · 3 tuần · 5 mục tiêu (2 chưa xếp tuần)"), xem);
    check('xem trước ghi phần mới: 30 tuần, 6 mục tiêu', xem.includes('mới: 30 tuần, 6 mục tiêu'), xem);
    const tong = (await page.locator('#kb-lt-tong').count())
      ? (await page.locator('#kb-lt-tong').innerText()).replace(/\s+/g, ' ').trim() : '';
    check('xem trước có dòng tổng cộng từ số của từng tệp',
      tong === 'Tổng: 2 tệp · 33 tuần · 11 mục tiêu (2 chưa xếp tuần) · mới: 33 tuần, 11 mục tiêu', tong);
    const oAn = page.locator('#kb-lt-an-cu');
    const chuAn = (await oAn.locator('xpath=..').innerText()).replace(/\s+/g, ' ');
    check('ô "Ẩn N bài Cambridge cũ" có và tích sẵn', await oAn.isChecked() && /Ẩn \d+ bài Cambridge cũ/.test(chuAn), chuAn);
    check('trước khi Lưu: máy chủ chưa có tuần nào', lanMaths(await lt(QL)).tuan.length === 0);
    await page.click('#kb-lt-luu');
    await page.waitForTimeout(1500);
    const d1 = await lt(QL);
    check('Lưu xong: máy chủ có lộ trình Maths 4–5 tuổi 42 tuần (kể cả tuần củng cố)', lanMaths(d1).tuan.length === 42, lanMaths(d1).tuan.length);
    const khoSau = await khoApi();
    check('bài Cambridge cũ bị ẩn, không xoá', mathsCu.every(b => khoSau.some(x => x.id === b.id && x.active === false)));

    const khoiCu = page.locator('details.kb-khoi', { has: page.locator('summary', { hasText: /^Maths/ }) });
    check('khối Cambridge cũ "Maths" vẫn giữ tiêu đề', await khoiCu.count() === 1);
    check('có dòng "Bài Cambridge ngoài lộ trình tuần"', await page.locator('.kb-lt-ngoai').count() === 1);
    const tdCu = (await khoiCu.locator('summary').innerText()).replace(/\s+/g, ' ');
    check(`khối cũ đếm đúng ${mathsCu.length} bài cũ, không đếm mục tiêu`, tdCu.includes(`· ${mathsCu.length} bài`), tdCu);
    if (!(await khoiCu.evaluate(x => x.open))) await khoiCu.locator(':scope > summary').click();
    await page.waitForTimeout(250);
    const chuCu = await khoiCu.innerText();
    check('khối cũ không liệt kê mục tiêu lộ trình', !/2Mn\.0/.test(chuCu) && await khoiCu.locator('[data-sua-bai]').count() === mathsCu.length, chuCu.slice(0, 300));
    const id2 = await khoiCu.locator('[data-sua-bai]').nth(1).getAttribute('data-sua-bai');
    await khoiCu.locator(`[data-len="${id2}"]`).click();
    await page.waitForTimeout(1200);
    const thuTuCu = (await khoApi()).filter(b => b.gocLinhVuc === 'cambridge' && b.linhVucCon === 'cam-toan' && !b.laMucTieu).map(b => b.id);
    check('↑ ở khối cũ vẫn xếp được (gửi đủ danh sách kể cả mục tiêu, không 409)', thuTuCu[0] === id2, { thuTuCu, id2 });

    // =======================================================================
    console.log('\n[2] Lứa › Môn › Tuần: nhãn, mã, loại; không đỏ-cam, không %, không tràn');
    await moKho();
    check('ba lứa 3–4, 4–5, 5–6 tuổi', (await page.locator('details.kb-lt-lua > summary').allInnerTexts()).map(x => x.trim()).join('|')
      === '3–4 tuổi|4–5 tuổi|5–6 tuổi');
    await mo('details.kb-lt-lua[data-nho="lt|4-5"]');
    const monMaths = page.locator('details.kb-lt-mon[data-nho="lt|4-5|cam-toan"]');
    check('môn Maths ghi "Maths · 42 tuần · 6 mục tiêu"',
      (await monMaths.locator(':scope > summary').innerText()).replace(/\s+/g, ' ').trim() === 'Maths · 42 tuần · 6 mục tiêu',
      await monMaths.locator(':scope > summary').innerText());
    check('môn chưa mở thì chưa dựng tuần nào (vẽ lười)', await monMaths.locator('details.kb-lt-tuan').count() === 0);
    check('môn chưa nạp ghi "chưa nạp"',
      /chưa nạp/.test(await page.locator('details.kb-lt-mon[data-nho="lt|4-5|cam-giao-tiep"] > summary').innerText()));
    await moMaths();
    check('mở môn: dựng đủ 42 tuần', await monMaths.locator('details.kb-lt-tuan').count() === 42);
    const td = (await monMaths.locator('details.kb-lt-tuan > summary').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('tuần đầu "1. Block 1 · Tuần 1", tuần 8 "8. Block 2 · Tuần 1"',
      td[0].startsWith('1. Block 1 · Tuần 1') && td[7].startsWith('8. Block 2 · Tuần 1'), td.slice(0, 8));
    const tuan1 = monMaths.locator('details.kb-lt-tuan').first();
    await tuan1.locator(':scope > summary').click();
    await page.waitForTimeout(250);
    const dong = (await tuan1.locator('.kb-lt-dong').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('tuần 1: "2Mn.02 · Count objects in group 2 (synthetic) · Partial"',
      dong[0] && dong[0].startsWith('2Mn.02 · Count objects in group 2 (synthetic) · Partial'), dong);
    check('tuần 1: "2Mn.03 · … · Focus"', dong[1] && /^2Mn\.03 · .* · Focus/.test(dong[1]), dong);
    check('mã in đậm riêng', (await tuan1.locator('b.kb-lt-ma').allInnerTexts()).join(',') === '2Mn.02,2Mn.03');
    check('mỗi mục có nút "Bỏ khỏi tuần"; tuần có đủ nút sửa',
      await tuan1.locator('[data-lt="bo-muc"]').count() === 2
      && (await tuan1.locator('.kb-lt-nut').innerText()).replace(/\s+/g, ' ').includes('＋ Thêm mục tiêu Chèn tuần trước Chèn tuần sau ↑ ↓ Đổi tên Ẩn tuần'),
      await tuan1.locator('.kb-lt-nut').innerText());
    check('tuần đầu: nút ↑ bị khoá', await tuan1.locator('[data-lt="len"]').isDisabled());

    await mo('details.kb-lt-lua[data-nho="lt|3-4"]');
    await mo('details.kb-lt-mon[data-nho="lt|3-4|cam-kham-pha"]');
    const chua = page.locator('details.kb-lt-mon[data-nho="lt|3-4|cam-kham-pha"] details.kb-lt-chua');
    check('Let\'s Explore 3–4: khối "Chưa xếp tuần · 2 mục tiêu"',
      (await chua.locator(':scope > summary').innerText()).replace(/\s+/g, ' ').trim() === 'Chưa xếp tuần · 2 mục tiêu');
    await chua.locator(':scope > summary').click();
    await page.waitForTimeout(250);
    const chuChua = await chua.innerText();
    check('khối "Chưa xếp tuần" liệt kê mã + câu, có ô "Thêm vào tuần…"',
      /1CEa\.03 · Respond to art/.test(chuChua) && /1UWp\.20 · Explore places/.test(chuChua)
      && await chua.locator('select.kb-lt-vao-tuan').count() === 2, chuChua);

    const doCam = await page.evaluate(() => {
      const la = (s) => {
        const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s);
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
      return [...document.querySelectorAll('#kb-lt, #kb-lt *')].filter((el) => {
        const cs = getComputedStyle(el);
        return la(cs.color) || la(cs.backgroundColor);
      }).map(el => `${el.tagName}.${el.className}: ${getComputedStyle(el).color} / ${getComputedStyle(el).backgroundColor}`);
    });
    check('không phần tử nào trong #kb-lt có chữ hay nền đỏ / cam', doCam.length === 0, doCam.slice(0, 5));
    check('không có ký tự "%" trong phần lộ trình', !(await page.locator('#kb-lt').innerText()).includes('%'));
    check(`kho bài có lộ trình mở khổ ${viewport.width}px không tràn ngang`, await tran() <= 1, `tràn ${await tran()}px`);

    // =======================================================================
    console.log('\n[3] Kế hoạch tháng: chip theo tuần, có mã; "Chọn nhanh cả tuần…"; Lưu nháp');
    const d0 = await nhomApi();
    const be = (d0.danhSach || []).find(x => x.lua === '4-5');
    check('đối chứng — nhóm c1 có bé 4–5 tuổi', !!be, (d0.danhSach || []).map(x => x.lua));
    const lanKe = (d0.loTrinh || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan') || { tuan: [] };
    const mt = (d0.baiHoc || []).filter(b => b.laMucTieu && b.linhVucCon === 'cam-toan')
      .sort((a, b) => a.thuTuLoTrinh - b.thuTuLoTrinh);
    const [t1, t2] = lanKe.tuan;
    check('đối chứng — khoá loTrinh: tuần 1 có 2 mục, tuần 2 chung 1 mục với tuần 1',
      t1 && t2 && t1.ids.length === 2 && t2.ids.filter(x => t1.ids.includes(x)).length === 1, lanKe.tuan.slice(0, 2));
    // Đ276: có lộ trình thì tab Cambridge lập theo block; lối tháng cũ còn cho
    // bản đang dở. Đ277: máy chủ không nhận mục Cambridge MỚI vào kế hoạch
    // tháng của bé lứa đã có lộ trình (app cũ gọi thử → 400), nên bản tháng cũ
    // được ghi thẳng vào bảng như dữ liệu đã lập trước: dòng "Việc khác" và hai
    // mục tiêu của Block 1 · Tuần 1 đã tích "Dạy mới".
    const nhapThang = await req('PUT', '/api/kehoachbe', { cookie: GV, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
      danhSach: [{ studentId: be.studentId, capNhatLucGoc: null, muc: [{ gocLinhVuc: 'cambridge', noiDung: 'Hát bài chào buổi sáng (thử)' }], baiHoc: [] }] } });
    check('(dựng cảnh) app cũ thêm việc Cambridge tháng mới cho bé 4–5 → 400 (Đ277)', nhapThang.status === 400, nhapThang.data);
    {
      const c = new Database(path.join(DIR, 'school.db'));
      try {
        const luc = new Date().toISOString();
        const daCo = c.prepare('SELECT id FROM kehoachbe_ke WHERE studentId = ? AND thang = ?').get(be.studentId, THANG);
        check('(dựng cảnh) bé chưa có kế hoạch tháng này', !daCo, daCo);
        c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, lapLuc, yKienDuyet, capNhatLuc)
                   VALUES ('khb_lt_cu', ?, 'c1', ?, 'nhap', ?, '', ?)`).run(be.studentId, THANG, luc, luc);
        c.prepare(`INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung, capNhatLuc)
                   VALUES ('khm_lt_cu', 'khb_lt_cu', 'cambridge', 'Hát bài chào buổi sáng (thử)', ?)`).run(luc);
        t1.ids.forEach((id, i) => c.prepare(`INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan, capNhatLuc)
                   VALUES (?, 'khb_lt_cu', ?, 'hoc-moi', ?)`).run(`khmb_lt_cu_${i}`, id, luc));
      } finally { c.close(); }
    }
    await dangNhap('giaovien', '123456');
    await page.goto(`${sv.BASE}/#/kehoachbe`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await page.click('#kb-ct [data-ct="nuoc-ngoai"]');
    await page.waitForTimeout(400);
    await page.click('#kb-cam-thang-cu');
    await page.waitForTimeout(400);
    await page.selectOption('#kb-be', be.studentId);
    await page.waitForTimeout(600);
    const khoi = page.locator('.kb-vung[data-goc="cambridge"] details.kb-khoi', { has: page.locator('summary', { hasText: /^Maths/ }) });
    // Đ277: lối tháng cũ chỉ hoàn tất phần đã lập — chỉ chip của mục đã tích,
    // không bày 6 mục tiêu để tích thêm, không "Chọn nhanh cả tuần".
    check('khối Maths của bé chỉ có chip của 2 mục đã tích (Đ277)', await khoi.locator('.kb-bai').count() === t1.ids.length, await khoi.locator('.kb-bai').count());
    const thuTuChip = await khoi.locator('.kb-bai').evaluateAll(els => els.map(e => e.dataset.bai));
    const mtDaTich = mt.filter(b => t1.ids.includes(b.id));
    check('chip xếp theo thứ tự lộ trình tuần', thuTuChip.join() === mtDaTich.map(b => b.id).join(), { thuTuChip, mt: mtDaTich.map(b => b.maMucTieu) });
    const chuChip = await khoi.locator('.kb-bai').allInnerTexts();
    check('chip của cô hiện "mã · câu · nhãn", bắt đầu bằng 2Mn.02', /^2Mn\.02 · Count objects in group 2 \(synthetic\) · Dạy mới$/.test(chuChip[0].trim())
      && chuChip.every(x => /^2Mn\.0\d · Count objects/.test(x.trim())), chuChip);
    if (!(await khoi.evaluate(x => x.open))) await khoi.locator(':scope > summary').click();
    await page.waitForTimeout(250);
    check('lối tháng cũ: không có ô "Chọn nhanh cả tuần…" (Đ277)', await page.locator('.kb-vung[data-goc="cambridge"] select.kb-chon-tuan').count() === 0);
    check('lối tháng cũ: ô "Việc khác" đã có chữ chỉ đọc, giữ chữ cũ (Đ277)',
      await page.locator(`.kb-o[data-be="${be.studentId}"][data-goc="cambridge"]`).evaluate(el => el.readOnly && el.value === 'Hát bài chào buổi sáng (thử)'));
    // Bấm một chip đã tích → "Ôn tập"; Lưu nháp giữ đủ hai mục cũ với nhãn mới.
    const [dau, sau] = t1.ids;
    await khoi.locator(`.kb-bai[data-bai="${dau}"]`).click();
    await page.waitForTimeout(200);
    await page.click('#kb-luu');
    await page.waitForTimeout(1500);
    const ke = (((await nhomApi()).danhSach || []).find(x => x.studentId === be.studentId) || {}).ke || {};
    const camLuu = (ke.baiHoc || []).filter(b => b.gocLinhVuc === 'cambridge');
    const mong = { [dau]: 'on-tap', [sau]: 'hoc-moi' };
    check('Lưu nháp → máy chủ giữ đúng 2 mục Cambridge cũ, nhãn đã đổi',
      camLuu.length === 2 && camLuu.every(b => mong[b.baiHocId] === b.nhan), camLuu);
    check('Lưu nháp → dòng "Việc khác" cũ còn nguyên',
      (ke.muc || []).some(m => m.gocLinhVuc === 'cambridge' && m.noiDung === 'Hát bài chào buổi sáng (thử)'), ke.muc);
    check('tên lưu là câu tiếng Anh, không kèm mã (gia đình không thấy mã)',
      camLuu.every(b => !/^2Mn/.test(b.ten) && /^Count objects in group \d \(synthetic\)$/.test(b.ten)), camLuu.map(b => b.ten));
    check(`màn lập khổ ${viewport.width}px không tràn ngang`, await tran() <= 1, `tràn ${await tran()}px`);

    // =======================================================================
    console.log('\n[4] Sửa sau khi nạp — chèn tuần "Ôn tập", thêm / bỏ mục, tải lại vẫn đúng');
    await dangNhap('hieutruong', 'quantri2026');
    await moKho();
    let mon = await moMaths();
    let tuan5 = tuanTheoTen(mon, /^5\. Block 1 · Tuần 5/);
    await tuan5.locator(':scope > summary').click();
    await tuan5.locator('[data-lt="chen"][data-vi="sau"]').click();
    await page.waitForSelector('#kb-lt-ten-tuan', { timeout: 5000 });
    const goiY = await page.locator('#modal-overlay .kb-lt-goi-y').allInnerTexts();
    check('[4] hộp chèn tuần gợi ý "Ôn tập", "Kiểm tra", "Ôn tập Block 1"', goiY.join('|') === 'Ôn tập|Kiểm tra|Ôn tập Block 1', goiY);
    await page.locator('#modal-overlay .kb-lt-goi-y', { hasText: /^Ôn tập$/ }).click();
    // Bấm đúp "Lưu tuần mới": chỉ được gửi một lần.
    await page.dblclick('#kb-lt-luu-tuan');
    await page.waitForTimeout(1200);
    await moKho();
    mon = await moMaths();
    const td2 = (await mon.locator('details.kb-lt-tuan > summary').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('[4] bấm đúp "Lưu tuần mới" chỉ chèn MỘT tuần "Ôn tập"',
      td2.filter(x => /^\d+\. Ôn tập/.test(x)).length === 1 && td2.length === 43, td2.filter(x => /Ôn tập/.test(x)));
    check('[4] tải lại: "6. Ôn tập" ngay sau tuần 5, Block 2 · Tuần 1 thành số 9',
      (td2[5] || '').startsWith('6. Ôn tập') && (td2[8] || '').startsWith('9. Block 2 · Tuần 1') && td2.length === 43, td2.slice(3, 10));

    const onTap = tuanTheoTen(mon, /^6\. Ôn tập/);
    await onTap.locator(':scope > summary').click();
    await onTap.locator('[data-lt="them-muc"]').click();
    await page.waitForSelector('#modal-overlay .kb-lt-chon-muc', { timeout: 5000 });
    check('[4] hộp thêm mục liệt kê 6 mục tiêu Maths 4–5 tuổi', await page.locator('#modal-overlay .kb-lt-chon-muc').count() === 6);
    await page.fill('#kb-lt-loc', '2mn.01');
    check('[4] ô lọc còn đúng một mục', await page.locator('#modal-overlay .kb-lt-chon-muc:visible').count() === 1);
    await page.selectOption('#kb-lt-loai', 'ongoing');
    await page.locator('#modal-overlay .kb-lt-chon-muc:visible').click();
    await page.waitForTimeout(1200);

    const tBo = tuanTheoTen(mon, /^1\. Block 1 · Tuần 1/);
    if (!(await tBo.evaluate(x => x.open))) await tBo.locator(':scope > summary').click();
    await tBo.locator('.kb-lt-dong', { hasText: '2Mn.02' }).locator('[data-lt="bo-muc"]').click();
    await page.waitForTimeout(1200);
    await moKho();
    mon = await moMaths();
    const onTap2 = tuanTheoTen(mon, /^6\. Ôn tập/);
    await onTap2.locator(':scope > summary').click();
    const chuOnTap = (await onTap2.innerText()).replace(/\s+/g, ' ');
    check('[4] tải lại: tuần "Ôn tập" có 2Mn.01 với nhãn "Ongoing"',
      /2Mn\.01 · Count objects in group 1 \(synthetic\) · Ongoing/.test(chuOnTap), chuOnTap);
    const t1Sau = tuanTheoTen(mon, /^1\. Block 1 · Tuần 1/);
    await t1Sau.locator(':scope > summary').click();
    const maT1 = await t1Sau.locator('b.kb-lt-ma').allInnerTexts();
    check('[4] tải lại: tuần 1 không còn 2Mn.02, còn 2Mn.03', maT1.join(',') === '2Mn.03', maT1);
    const d4 = await lt(QL);
    const ttOnTap = lanMaths(d4).tuan[5] || {};
    check('[4] máy chủ: tuần 6 là "Ôn tập" chèn thêm, có 2Mn.01',
      ttOnTap.nhan === 'Ôn tập' && ttOnTap.goc === false
      && (ttOnTap.muc || []).some(m => m.active !== false && maCua(d4, m.baiHocId) === '2Mn.01'), ttOnTap);
    check(`[4] khổ ${viewport.width}px không tràn ngang sau khi sửa`, await tran() <= 1, `tràn ${await tran()}px`);

    // =======================================================================
    console.log('\n[5] Bấm đúp ↓ chỉ dời một bậc; tên tuần 80 ký tự không làm tràn ô "Thêm vào tuần…"');
    const onTap3 = tuanTheoTen(mon, /^6\. Ôn tập/);
    if (!(await onTap3.evaluate(x => x.open))) await onTap3.locator(':scope > summary').click();
    await onTap3.locator('[data-lt="xuong"]').dblclick();
    await page.waitForTimeout(1500);
    const tuanSauXuong = lanMaths(await lt(QL)).tuan.map(t => t.nhan);
    check('[5] bấm đúp ↓ ở "6. Ôn tập" → đúng vị trí 7, không nhảy hai bậc',
      tuanSauXuong.indexOf('Ôn tập') === 6, tuanSauXuong.slice(4, 9));
    const TEN_DAI = 'Ôn tập tổng hợp cuối Block một và kiểm tra lại toàn bộ mục tiêu đã học trong tháng'.slice(0, 80);
    const lanKp = ((await lt(QL)).lan || []).find(l => l.lua === '3-4' && l.linhVucCon === 'cam-kham-pha') || { tuan: [] };
    const doiDai = await req('PUT', `/api/kehoachbe/lo-trinh/tuan/${lanKp.tuan[0].id}`, { cookie: QL, body: { ten: TEN_DAI } });
    check('[5] đổi tên tuần 1 Let\'s Explore 3–4 tuổi thành tên 80 ký tự → 200', TEN_DAI.length === 80 && doiDai.status === 200, doiDai.data);
    await moKho();
    await mo('details.kb-lt-lua[data-nho="lt|3-4"]');
    await mo('details.kb-lt-mon[data-nho="lt|3-4|cam-kham-pha"]');
    await mo('details.kb-lt-mon[data-nho="lt|3-4|cam-kham-pha"] details.kb-lt-chua');
    const oVao = page.locator('details.kb-lt-mon[data-nho="lt|3-4|cam-kham-pha"] select.kb-lt-vao-tuan').first();
    check('[5] ô "Thêm vào tuần…" có tuần mang tên 80 ký tự',
      (await oVao.locator('option').allTextContents()).includes(`1. ${TEN_DAI}`), await oVao.locator('option').allTextContents());
    check(`[5] khổ ${viewport.width}px: tên tuần dài không làm tràn ngang`, await tran() <= 1, `tràn ${await tran()}px`);

    check(`không có lỗi JavaScript ở khổ ${viewport.width}px`, loiJs.length === 0, loiJs);
  } finally {
    await ctx.close();
    await sv.dung();
    donThuMucTam(DIR);
  }
}

try {
  await chayKho('[Khổ máy tính]', { width: 1280, height: 900 }, false, CONG);
  await chayKho('[Khổ điện thoại]', { width: 390, height: 844 }, true, CONG + 1);
} finally {
  await browser.close();
}
tongKet();
