// Bài canh "BÀI ĐÃ HOÀN THÀNH" và CỘT LỊCH SỬ TỪNG BÀI của màn lập kế hoạch,
// trên trình duyệt thật (Đ281, phản hồi trường 09/12 mục 12–13 — U12).
//
// Chạy bằng:  node test/ke-hoach-bai-da-xong-giao-dien.test.mjs
//
// Đồng hồ giả: 09/12/2026 (máy chủ CASA_GIO_THU, trình duyệt clock) — lịch sử
// tính từ đầu năm học (08/2026) nên cần tháng 10, 11 nằm trong cùng năm học.
//
//   [1] Khổ 1280px, bé s1, tab Montessori:
//       - bài lần nhìn lại gần nhất "M · Thành thạo", tháng này chưa tích →
//         khối <details> "Bài đã hoàn thành" gập sẵn, chỉ đọc: không phải chip
//         (.kb-bai), không có số bài;
//       - bài Thành thạo mà tháng này ĐÃ tích vẫn là chip;
//       - bài Thành thạo mà cô chọn "Ôn tập ở tháng sau" vẫn là chip;
//       - cột bên trái mỗi bài: "T10: dạy mới · T11: ôn tập · Gần nhất: M ·
//         Thành thạo", nằm bên trái chip (màn rộng);
//       - "Đã học các tháng trước" chỉ còn Việc khác;
//       - Lưu nháp không xoá bài nào của kế hoạch.
//       - nút "Xuất Excel để in" tải tệp của đúng bé đang chọn (U13).
//   [2] Khổ 390px: cột lịch sử xếp chồng trên chip, không tràn ngang.
//   [3] Gia đình: đường của gia đình không có lichSuBai.
//   Cuối cùng: không lỗi JavaScript.
import { chromium } from 'playwright';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, batPhanHe, GOC,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const GIO_THU = '2026-12-09T09:00';
const THANG = '2026-12';
const DIR = thuMucTam('ke-hoach-bai-da-xong-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'hanhtrinh']);
taoQuanTri(DIR, 'Hiệu Trưởng', 'bdx_ht');

const SCHEMA = fs.readFileSync(path.join(GOC, 'modules', 'kehoachbe', 'schema.sql'), 'utf8');
const LUC = '2026-11-28T00:00:00.000Z';
const csdl = (fn) => { const c = new Database(path.join(DIR, 'school.db')); c.pragma('busy_timeout = 5000'); try { return fn(c); } finally { c.close(); } };

// Bài riêng của bài này, lứa để trống (mọi lứa) — không phụ thuộc kho mẫu.
const BAI = [
  ['bdx_thap', 'giac-quan', 'Tháp hồng (thử)'],
  ['bdx_hop', 'giac-quan', 'Hộp màu (thử)'],
  ['bdx_rot', 'giac-quan', 'Rót nước (thử)'],
  ['bdx_cau', 'giac-quan', 'Cầu thang nâu (thử)'],
];
csdl(c => {
  c.exec(SCHEMA);
  const bai = c.prepare(`INSERT INTO kehoachbe_baihoc (id, gocLinhVuc, ten, moTa, thuTu, active, nguoiTao, taoLuc)
                         VALUES (?, ?, ?, '', ?, 1, NULL, ?)`);
  BAI.forEach(([id, goc, ten], i) => bai.run(id, goc, ten, 900 + i, LUC));
  const ke = (id, thang, trangThai, ds, muc = []) => {
    c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, lapLuc, yKienDuyet, capNhatLuc)
               VALUES (?, 's1', 'c1', ?, ?, 't1', ?, '', ?)`).run(id, thang, trangThai, LUC, LUC);
    ds.forEach(([baiHocId, nhan, mucDo, tiepTuc], i) => {
      c.prepare(`INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan, ketQua, nhanXet, tiepTucThangSau, capNhatLuc)
                 VALUES (?, ?, ?, ?, '', '', ?, ?)`).run(`${id}_b${i}`, id, baiHocId, nhan, tiepTuc ? 1 : 0, LUC);
      if (mucDo) {
        c.prepare(`INSERT INTO kehoachbe_bai_muc_do (mucBaiId, mucDo, tiepTuc, nguoiGhi, capNhatLuc)
                   VALUES (?, ?, ?, 't1', ?)`).run(`${id}_b${i}`, mucDo, tiepTuc || '', LUC);
      }
    });
    muc.forEach(([goc, noiDung], i) => c.prepare(`INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung, ketQua, nhanXet, tiepTucThangSau, capNhatLuc)
               VALUES (?, ?, ?, ?, '', '', 0, ?)`).run(`${id}_m${i}`, id, goc, noiDung, LUC));
  };
  // Tháng 10: dạy mới Tháp hồng. Tháng 11: ôn tập, nhìn lại "M · Thành thạo".
  ke('bdx_t10', '2026-10', 'da-duyet', [['bdx_thap', 'hoc-moi', 'dang-hinh-thanh', '']], [['giac-quan', 'Xếp khối theo màu (thử)']]);
  ke('bdx_t11', '2026-11', 'da-duyet', [
    ['bdx_thap', 'on-tap', 'vuot-troi', ''],          // Thành thạo, không tiếp tục → đã hoàn thành
    ['bdx_hop', 'hoc-moi', 'vuot-troi', 'on-tap'],    // Thành thạo nhưng cô chọn ôn tập → vẫn chip
    ['bdx_rot', 'hoc-moi', 'vuot-troi', ''],          // Thành thạo, nhưng tháng 12 đã tích → vẫn chip
  ]);
  // Tháng 12 (đang xem): đã tích Rót nước và Cầu thang nâu.
  ke('bdx_t12', THANG, 'nhap', [['bdx_rot', 'on-tap', '', ''], ['bdx_cau', 'hoc-moi', '', '']]);
});

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8333), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const GV = (await login('giaovien', '123456')).cookie;
const PH = (await login('phuhuynh', '123456')).cookie;
const keApi = async () => ((((await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data || {}).danhSach || [])
  .find(x => x.studentId === 's1') || {});

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
async function moTrang(viewport, mobile) {
  const ctx = await tatBannerMoiCai(await browser.newContext(mobile
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport }));
  await ctx.clock.setFixedTime(new Date('2026-12-09T02:00:00Z'));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'giaovien');
  await page.fill('#lg-pass', '123456');
  await page.click('button[type=submit]');
  await page.waitForFunction(() => window.App && App.state.user && App.state.user.username === 'giaovien', null, { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = '#/kehoachbe'; });
  await page.waitForTimeout(1200);
  await page.selectOption('#kb-be', 's1');
  await page.waitForTimeout(500);
  if (await page.locator('#kb-goc').count()) {
    await page.selectOption('#kb-goc', 'giac-quan');
    await page.waitForTimeout(300);
  }
  return { ctx, page };
}
const vung = (page) => page.locator('.kb-vung[data-goc="giac-quan"]');
const dongCua = (page, id) => vung(page).locator('.kb-dong-bai', { has: page.locator(`.kb-bai[data-bai="${id}"]`) });

try {
  // =========================================================================
  console.log('\n[0] Máy chủ: lichSuBai từ đầu năm học');
  {
    const x = await keApi();
    const ls = x.lichSuBai || {};
    check('Tháp hồng: T10 dạy mới, T11 ôn tập; gần nhất M · Thành thạo; hoàn thành',
      JSON.stringify(ls.bdx_thap?.thang) === JSON.stringify([{ thang: '2026-10', nhan: 'hoc-moi' }, { thang: '2026-11', nhan: 'on-tap' }])
        && ls.bdx_thap?.ganNhat?.chuCai === 'M' && ls.bdx_thap?.ganNhat?.ten === 'Thành thạo' && ls.bdx_thap?.hoanThanh === true, ls.bdx_thap);
    check('Hộp màu: Thành thạo nhưng cô chọn ôn tập ở tháng sau → không hoàn thành', ls.bdx_hop && ls.bdx_hop.hoanThanh === false, ls.bdx_hop);
    check('không đếm gì: không có khoá số bài / phần trăm', !/"so|%|tiLe|phanTram/.test(JSON.stringify(ls)));
  }

  // =========================================================================
  console.log('\n[1] Khổ 1280px — khối "Bài đã hoàn thành", cột lịch sử, Lưu nháp');
  {
    const { ctx, page } = await moTrang({ width: 1280, height: 900 }, false);
    const v = vung(page);
    const xong = v.locator('details.kb-da-xong');
    check('có khối "Bài đã hoàn thành"', await xong.count() === 1);
    check('khối gập sẵn', await xong.evaluate(el => !el.open));
    const tieuDe = (await xong.locator('summary').innerText()).trim();
    check('tiêu đề đúng chữ, không ghi số bài (QUY TẮC 4)', tieuDe === 'Bài đã hoàn thành' && !/\d/.test(tieuDe), tieuDe);
    check('Tháp hồng nằm trong khối, chỉ đọc (không phải chip .kb-bai)',
      await xong.locator('.kb-bai-xong[data-bai="bdx_thap"]').count() === 1 && await xong.locator('.kb-bai').count() === 0
        && await v.locator('.kb-bai[data-bai="bdx_thap"]').count() === 0);
    check('Rót nước (Thành thạo nhưng tháng này đã tích) vẫn là chip đã chọn',
      await v.locator('.kb-bai[data-bai="bdx_rot"]').count() === 1 && (await v.locator('.kb-bai[data-bai="bdx_rot"]').getAttribute('data-nhan')) === 'on-tap');
    check('Hộp màu (cô chọn ôn tập ở tháng sau) vẫn là chip', await v.locator('.kb-bai[data-bai="bdx_hop"]').count() === 1);
    await xong.locator('summary').click();
    await page.waitForTimeout(200);
    const chuXong = await xong.innerText();
    check('mở ra xem được: tên bài và lịch sử', /Tháp hồng \(thử\)/.test(chuXong) && /T10: dạy mới · T11: ôn tập · Gần nhất: M · Thành thạo/.test(chuXong), chuXong);

    const lsRot = (await dongCua(page, 'bdx_rot').locator('.kb-ls-bai').innerText()).trim();
    check('cột lịch sử của Rót nước: "T11: dạy mới · Gần nhất: M · Thành thạo"', lsRot === 'T11: dạy mới · Gần nhất: M · Thành thạo', lsRot);
    check('bài chưa học tháng nào (Cầu thang nâu) không có cột lịch sử', await dongCua(page, 'bdx_cau').locator('.kb-ls-bai').count() === 0);
    const oLs = await dongCua(page, 'bdx_rot').locator('.kb-ls-bai').boundingBox();
    const oChip = await v.locator('.kb-bai[data-bai="bdx_rot"]').boundingBox();
    check('màn rộng: cột lịch sử nằm BÊN TRÁI chip, cùng hàng', oLs && oChip && oLs.x + oLs.width <= oChip.x + 1 && Math.abs(oLs.y - oChip.y) < oChip.height, { oLs, oChip });
    const mauLs = await dongCua(page, 'bdx_rot').locator('.kb-ls-bai').evaluate(el => getComputedStyle(el).color);
    check('cột lịch sử chữ trung tính (không đỏ, không cam)', !/rgb\((2[0-5]\d), ([0-9]{1,2}|1[0-4]\d), /.test(mauLs), mauLs);
    const khoiLs = page.locator('.kb-lich-su');
    if (await khoiLs.count()) await khoiLs.evaluate(el => { el.open = true; });
    const lsViec = await khoiLs.count() ? await khoiLs.innerText() : '';
    check('"Việc khác các tháng trước" chỉ còn việc gõ tay, không liệt kê bài',
      /Việc khác các tháng trước/.test(lsViec) && /Xếp khối theo màu/.test(lsViec) && !/Tháp hồng|Rót nước/.test(lsViec), lsViec);
    const chu = await page.locator('#view').innerText();
    check('màn không có phần trăm', !/%/.test(chu));

    // Nút "Xuất Excel" (U13, mục 11): đang chọn s1 thì tải tệp của đúng bé đó.
    const nutXuat = page.locator('#kb-xuat-excel');
    check('có nút "Xuất Excel để in"', await nutXuat.count() === 1 && /Xuất Excel/.test(await nutXuat.innerText()));
    const [tai] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), nutXuat.click()]);
    const tep = fs.readFileSync(await tai.path());
    const xlsx = (await import('module')).createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
    const bang = xlsx.doc(tep);
    const beTrongTep = [...new Set(bang[0].hang.slice(1).map(h => h[0]))];
    check('tải về tệp Excel đúng tháng, chỉ bé s1',
      /xuat-excel\?classId=c1&thang=2026-12&studentId=s1$/.test(tai.url()) && bang[0].ten === 'Kế hoạch tháng' && beTrongTep.length === 1,
      { url: tai.url(), beTrongTep });

    // Lưu nháp: kế hoạch tháng 12 giữ nguyên hai bài, không thêm Tháp hồng.
    await page.locator('#kb-luu').click();
    await page.waitForTimeout(1500);
    const sau = ((await keApi()).ke || {}).baiHoc || [];
    check('Lưu nháp không xoá bài nào, không thêm bài đã hoàn thành',
      sau.map(b => `${b.baiHocId}:${b.nhan}`).sort().join(',') === 'bdx_cau:hoc-moi,bdx_rot:on-tap', sau.map(b => b.baiHocId));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Khổ 390px — xếp chồng, không tràn');
  {
    const { ctx, page } = await moTrang({ width: 390, height: 844 }, true);
    const oLs = await dongCua(page, 'bdx_rot').locator('.kb-ls-bai').boundingBox();
    const oChip = await vung(page).locator('.kb-bai[data-bai="bdx_rot"]').boundingBox();
    check('điện thoại: cột lịch sử nằm TRÊN chip (xếp chồng)', oLs && oChip && oLs.y + oLs.height <= oChip.y + 1, { oLs, oChip });
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check('không tràn ngang', tran <= 1, `tràn ${tran}px`);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Gia đình không nhận lichSuBai');
  {
    const ht = await req('GET', '/api/hanhtrinh?studentId=s1', { cookie: PH });
    const kb = await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: PH });
    check('đường Hành trình của gia đình không mang lichSuBai / mức gần nhất',
      ht.status === 200 && !/lichSuBai|ganNhat|hoanThanh/.test(JSON.stringify(ht.data)), ht.status);
    check('gia đình gọi đường kế hoạch của cô → 403', kb.status === 403, kb.status);
  }

  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
