// Bài canh màn NHÌN LẠI CUỐI THÁNG toàn màn hình và nút "Tải danh sách bài
// lên" của kho bài, trên trình duyệt thật — phiếu thử của trường 02/12, chủ
// dự án chốt 03/12 (Đ273).
//
// Chạy bằng:  node test/nhin-lai-toan-man-giao-dien.test.mjs
//
//   [1] Khổ 1280px và [2] khổ 390px, mỗi khổ một bé:
//       - hộp nhìn lại căng kín màn hình; Đóng và Lưu luôn trong tầm nhìn
//         dù cuộn tới đâu;
//       - bài gom theo góc › môn, tiêu đề có số bài; mở / thu gọn được;
//       - mức độ, "tiếp tục ở tháng sau" và "bé đang ở đâu" là nút bấm, không
//         còn ô chọn; bấm lại nút đang chọn là bỏ chọn;
//       - bấm chọn rồi Lưu → API đọc lại đúng mức độ, tiếp tục, ghi chú;
//       - mở lại thấy nút đã chọn; không tràn ngang; không đỏ, không phần trăm.
//   [3] Kho bài (văn phòng, 390px): tải tệp Excel lên → xem trước → Lưu →
//       bài mới có trong kho; tệp hỏng báo lỗi bằng lời, không lưu gì.
//   Cuối cùng: không lỗi JavaScript.
//
// Phần máy chủ có `test/ke-hoach-kho-lua-0312.test.mjs`.
import { chromium } from 'playwright';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, batPhanHe, HOM_NAY, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('nhin-lai-toan-man-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 3893), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const THANG = HOM_NAY().slice(0, 7);

{
  const d = await login('hieutruong', mkQT);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
}
const QL = (await login('hieutruong', 'quantri2026')).cookie;
const GV = (await login('giaovien', '123456')).cookie;
const keApi = async () => (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie: GV })).data || {};
const beApi = async sid => ((await keApi()).danhSach || []).find(x => x.studentId === sid) || {};

// Kế hoạch Montessori dựng sẵn qua API: hai bài Toán, một bài Giác quan, một
// bài Ngôn ngữ › Tiếng Việt và một việc tự do ở góc Toán.
const kho = ((await req('GET', '/api/kehoachbe/bai-hoc', { cookie: QL })).data || {}).baiHoc || [];
const d0 = await keApi();
const MUC = (d0.mucDo || []).find(m => m.ma === 'da-vung') || {};
check('đối chứng — bộ mức độ có "S · Đã vững"', MUC.chuCai === 'S' && MUC.ten === 'Đã vững', d0.mucDo);
async function lapKeHoach(sid) {
  const lua = (await beApi(sid)).lua;
  const hop = b => (b.luaApDung || []).includes(lua);
  const toan = kho.filter(b => b.gocLinhVuc === 'toan' && hop(b)).slice(0, 2);
  const gq = kho.filter(b => b.gocLinhVuc === 'giac-quan' && hop(b)).slice(0, 1);
  const nn = kho.filter(b => b.gocLinhVuc === 'tieng-viet' && b.linhVucCon === 'ngon-ngu-viet' && hop(b)).slice(0, 1);
  const r = await req('PUT', '/api/kehoachbe', { cookie: GV, body: {
    classId: 'c1', thang: THANG, chuongTrinh: 'chu-nhiem',
    danhSach: [{ studentId: sid, capNhatLucGoc: null,
      baiHoc: [...toan, ...gq, ...nn].map(b => ({ baiHocId: b.id, nhan: 'hoc-moi' })),
      muc: [{ gocLinhVuc: 'toan', noiDung: 'Đếm hạt cùng cô' }] }] } });
  check(`đối chứng — lập được kế hoạch cho ${sid} (2 Toán, 1 Giác quan, 1 Tiếng Việt, 1 việc)`,
    r.status === 200 && toan.length === 2 && gq.length === 1 && nn.length === 1, { status: r.status, lua, toan: toan.length, gq: gq.length, nn: nn.length });
}
await lapKeHoach('s1');
await lapKeHoach('s3');

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang(viewport, mobile) {
  const ctx = await tatBannerMoiCai(await browser.newContext(mobile
    ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  return { ctx, page };
}
async function dangNhap(page, u, p) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForFunction((ten) => window.App && App.state.user && App.state.user.username === ten, u, { timeout: 10000 });
  await page.waitForTimeout(600);
}
async function moNhinLai(page, sid) {
  await page.evaluate(() => { location.hash = '#/kehoachbe'; });
  await page.waitForTimeout(1200);
  await page.selectOption('#kb-be', sid);
  await page.waitForTimeout(500);
  await page.locator('[data-nhin-lai]').first().click();
  await page.waitForSelector('#modal-overlay .kb-nl', { timeout: 5000 });
  await page.waitForTimeout(400);
}
// Thanh Đóng / Lưu nằm trọn trong khung nhìn.
const thanhTrongTam = page => page.evaluate(() => {
  const r = document.querySelector('#modal-overlay .kb-nl-thanh').getBoundingClientRect();
  return r.top >= 0 && r.bottom <= window.innerHeight + 1 && r.height > 0;
});
const tranNgang = page => page.evaluate(() => {
  const m = document.querySelector('#modal-overlay .modal');
  const doc = document.documentElement;
  return Math.max(m ? m.scrollWidth - m.clientWidth : 0, doc.scrollWidth - doc.clientWidth);
});

async function kiemTraKho(nhan, viewport, mobile, sid) {
  console.log(`\n${nhan} Nhìn lại cuối tháng — khổ ${viewport.width}px, bé ${sid}`);
  const { ctx, page } = await moTrang(viewport, mobile);
  try {
    await dangNhap(page, 'giaovien', '123456');
    await moNhinLai(page, sid);
    const ov = page.locator('#modal-overlay');

    const hop = await ov.locator('.modal').boundingBox();
    check('hộp nhìn lại căng kín chiều ngang và chiều dọc màn hình',
      hop && hop.x <= 1 && hop.width >= viewport.width - 1 && hop.height >= viewport.height - 2, hop);
    check('không còn ô chọn (select) nào trong hộp', await ov.locator('select').count() === 0);
    check('nút Đóng và nút Lưu hiện ngay khi mở', await ov.locator('#kb-nl-dong').isVisible() && await ov.locator('#kb-nl-luu').isVisible());
    check('thanh Đóng / Lưu nằm trong tầm nhìn khi đang ở đầu', await thanhTrongTam(page));
    await ov.locator('.modal').evaluate(el => { el.scrollTop = el.scrollHeight / 2; });
    await page.waitForTimeout(200);
    check('cuộn tới giữa: thanh Đóng / Lưu vẫn trong tầm nhìn', await thanhTrongTam(page));
    const tieuDe = await ov.locator('.modal-title').boundingBox();
    check('cuộn tới giữa: tiêu đề hộp dính ở mép trên', tieuDe && tieuDe.y <= 2, tieuDe);
    await ov.locator('.modal').evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.waitForTimeout(200);
    check('cuộn tới cuối: thanh Đóng / Lưu vẫn trong tầm nhìn', await thanhTrongTam(page));
    await ov.locator('.modal').evaluate(el => { el.scrollTop = 0; });
    await page.waitForTimeout(200);

    // Nhóm theo góc › môn, tiêu đề có số bài.
    const nhom = ov.locator('details.kb-nl-nhom');
    const tenNhom = (await nhom.locator('summary').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
    check('bài gom thành 4 nhóm: Toán, việc khác của Toán, Giác quan, Ngôn ngữ › Tiếng Việt', tenNhom.length === 4, tenNhom);
    check('nhóm Toán ghi "2 bài"', tenNhom.some(t => /2 bài/.test(t) && !/›/.test(t)), tenNhom);
    check('nhóm Ngôn ngữ ghi "Ngôn ngữ › Tiếng Việt · 1 bài"', tenNhom.some(t => /^Ngôn ngữ › Tiếng Việt · 1 bài/.test(t)), tenNhom);
    check('việc tự do có nhóm riêng "… › Việc khác · 1 việc"', tenNhom.some(t => /› Việc khác · 1 việc/.test(t)), tenNhom);
    check('mọi nhóm mở sẵn', (await nhom.evaluateAll(els => els.map(e => e.open))).every(Boolean));
    await ov.locator('#kb-nl-gon-het').click();
    await page.waitForTimeout(200);
    check('"Thu gọn hết": mọi nhóm gập, nút mức độ không còn hiện',
      (await nhom.evaluateAll(els => els.map(e => e.open))).every(x => !x) && !(await ov.locator('.kb-nl-md').first().isVisible()));
    check('nhóm gập ghi "Mở rộng"', /Mở rộng/.test(await nhom.first().locator('.kb-nl-mo').innerText()));
    await nhom.first().locator('summary').click();
    await page.waitForTimeout(200);
    check('bấm tiêu đề nhóm đầu: chỉ nhóm đó mở ra',
      (await nhom.evaluateAll(els => els.map(e => e.open))).join() === [true, false, false, false].join());
    check('nhóm mở ghi "Thu gọn"', /Thu gọn/.test(await nhom.first().locator('.kb-nl-mo').innerText()));
    await ov.locator('#kb-nl-mo-het').click();
    await page.waitForTimeout(200);
    check('"Mở hết": mọi nhóm mở lại', (await nhom.evaluateAll(els => els.map(e => e.open))).every(Boolean));

    // Mức độ là nút bấm theo THANG MONTESSORI (09/12, mục 9: NA / P / W / M,
    // không có "Chưa quan sát thấy"); bấm lại để bỏ chọn.
    const md = ov.locator('.kb-nl-md').first();
    const chuMd = (await md.locator('.kb-nl-nut').allInnerTexts()).map(x => x.trim());
    check('mức độ là hàng nút ghi chữ quy ước của thang Montessori ("W · Đang tập luyện")',
      chuMd.join('|') === 'NA · Chưa giới thiệu|P · Đã giới thiệu|W · Đang tập luyện|M · Thành thạo', chuMd);
    const tt = ov.locator('.kb-nl-tt').first();
    const chuTt = (await tt.locator('.kb-nl-nut').allInnerTexts()).map(x => x.trim());
    // Phản hồi 09/12 mục 10: phần Montessori không còn "Mở rộng".
    check('"Tiếp tục ở tháng sau" là hàng nút, có "Không" (Montessori: không còn "Mở rộng")',
      chuTt.join('|') === 'Không|Dạy mới ở tháng sau|Ôn tập ở tháng sau', chuTt);
    check('chưa chọn gì thì "Không" đang được chọn', (await tt.locator('.kb-nl-nut[data-gt=""]').getAttribute('aria-pressed')) === 'true');
    const nutW = md.locator('.kb-nl-nut[data-gt="dang-hinh-thanh"]');
    await nutW.click();
    check('bấm "W · Đang tập luyện": nút được chọn', (await nutW.getAttribute('aria-pressed')) === 'true' && (await md.getAttribute('data-gt')) === 'dang-hinh-thanh');
    // Chọn mức thì "Tháng sau" tự chọn theo vai của mức (09/12, mục 9).
    check('… và "Tiếp tục ở tháng sau" tự chọn Ôn tập (W là mức ôn tập)', (await tt.getAttribute('data-gt')) === 'on-tap');
    await md.locator('.kb-nl-nut[data-gt="vuot-troi"]').click();
    check('đổi sang "M · Thành thạo": tháng sau tự về "Không" (bài vào "Bài đã hoàn thành")', (await tt.getAttribute('data-gt')) === '');
    await md.locator('.kb-nl-nut[data-gt="chua-day"]').click();
    check('"NA · Chưa giới thiệu": tháng sau tự chọn Dạy mới', (await tt.getAttribute('data-gt')) === 'hoc-moi');
    await nutW.click();
    await tt.locator('.kb-nl-nut[data-gt="hoc-moi"]').click();
    check('cô tự đổi "Tháng sau" được sau khi chọn mức', (await tt.getAttribute('data-gt')) === 'hoc-moi'
      && (await md.getAttribute('data-gt')) === 'dang-hinh-thanh');
    await nutW.click();
    check('bấm lại: bỏ chọn', (await nutW.getAttribute('aria-pressed')) === 'false' && (await md.getAttribute('data-gt')) === '');
    await nutW.click();
    check('chọn lại W: tháng sau về Ôn tập', (await tt.getAttribute('data-gt')) === 'on-tap');
    const kq = ov.locator('.kb-nl-kq').first();
    check('việc tự do: "bé đang ở đâu" là hàng nút', await kq.locator('.kb-nl-nut').count() >= 4);
    await kq.locator('.kb-nl-nut[data-gt="dang-hinh-thanh"]').click();
    const ghiChu = ov.locator('textarea.kb-bnx').first();
    await ghiChu.fill('Bé tự xếp lại khay');
    const oGhi = await ghiChu.boundingBox();
    const oBai = await ov.locator('.kb-nl-bai').first().boundingBox();
    check('ô ghi chú rộng bằng cả hàng bài', oGhi && oBai && oGhi.width >= oBai.width - 2, { oGhi, oBai });

    const chu = await ov.innerText();
    // Lời dẫn có câu "không phải chỗ chấm điểm" — chỉ bắt con số đi với % / điểm.
    check('không có phần trăm hay điểm số', !/%|\d\s*điểm/.test(chu));
    check('không có nút hay nhãn màu đỏ', await ov.locator('.danger, .btn-danger, .red, .badge.red').count() === 0);
    check('khổ này không tràn ngang', await tranNgang(page) <= 1, `tràn ${await tranNgang(page)}px`);

    // Đóng khi chưa lưu: hỏi lại; không đồng ý thì hộp vẫn mở.
    page.once('dialog', d => d.dismiss().catch(() => {}));
    await ov.locator('#kb-nl-dong').click();
    await page.waitForTimeout(300);
    check('bấm Đóng khi chưa lưu, chọn "không": hộp vẫn mở, giữ phần đã chọn',
      await ov.locator('.kb-nl').count() === 1 && (await md.getAttribute('data-gt')) === 'dang-hinh-thanh');

    await ov.locator('#kb-nl-luu').click();
    await page.waitForTimeout(1500);
    check('Lưu xong hộp đóng lại', await page.locator('#modal-overlay .kb-nl').count() === 0);
    const ke = (await beApi(sid)).ke || {};
    const dau = (ke.baiHoc || []).find(b => b.mucDo) || {};
    check('API đọc lại: bài đầu "Đang tập luyện", tiếp tục "Ôn tập", có ghi chú',
      dau.mucDo === 'dang-hinh-thanh' && dau.tiepTuc === 'on-tap' && dau.nhanXet === 'Bé tự xếp lại khay', ke.baiHoc);
    check('chỉ đúng một bài có mức độ (các bài khác chưa chọn vẫn trống)', (ke.baiHoc || []).filter(b => b.mucDo).length === 1);
    check('API đọc lại: việc tự do "Đang hình thành"', ((ke.muc || [])[0] || {}).ketQua === 'dang-hinh-thanh', ke.muc);

    await moNhinLai(page, sid);
    const md2 = page.locator('#modal-overlay .kb-nl-md').first();
    check('mở lại: nút "W · Đang tập luyện" đang được chọn',
      (await md2.locator('.kb-nl-nut[data-gt="dang-hinh-thanh"]').getAttribute('aria-pressed')) === 'true');
    check('mở lại: nút "Ôn tập ở tháng sau" đang được chọn',
      (await page.locator('#modal-overlay .kb-nl-tt').first().locator('.kb-nl-nut[data-gt="on-tap"]').getAttribute('aria-pressed')) === 'true');
    await page.locator('#modal-overlay #kb-nl-dong').click();
    await page.waitForTimeout(300);
    check('chưa đổi gì thì Đóng đóng ngay, không hỏi', await page.locator('#modal-overlay .kb-nl').count() === 0);
  } finally {
    await ctx.close();
  }
}

try {
  await kiemTraKho('[1]', { width: 1280, height: 800 }, false, 's1');
  await kiemTraKho('[2]', { width: 390, height: 844 }, true, 's3');

  // =========================================================================
  console.log('\n[3] Kho bài: tải danh sách bài lên từ tệp Excel (390px)');
  {
    const { ctx, page } = await moTrang({ width: 390, height: 844 }, true);
    try {
      await dangNhap(page, 'hieutruong', 'quantri2026');
      await page.evaluate(() => { location.hash = '#/kehoachbe'; });
      await page.waitForTimeout(1200);
      await page.click('#kb-tabs [data-tab="baihoc"]');
      await page.waitForTimeout(1000);
      check('kho bài có nút "Tải tệp mẫu" và "Tải danh sách bài lên"',
        await page.locator('#kb-bh-tai-mau').isVisible() && await page.locator('#kb-bh-nap').isVisible());

      const thu = path.join(DIR, 'nap-thu');
      fs.mkdirSync(thu, { recursive: true });
      const tep = path.join(thu, 'bai-hoc.xlsx');
      fs.writeFileSync(tep, xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true, hang: [
        ['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'],
        ['Ngôn ngữ', 'Tiếng Việt', '4–5 tuổi', 'Ghép tranh bốn mảnh rồi kể', 'Bé kể lại ba bức tranh'],
        ['Toán', '', '5–6 tuổi', 'Đo bàn bằng gang tay', ''],
      ] }]));
      await page.setInputFiles('#kb-bh-tep', tep);
      await page.waitForSelector('#kb-nap-xem', { timeout: 5000 });
      const dong = page.locator('.kb-nap-dong');
      check('xem trước liệt kê hai bài, cả hai "Thêm mới"', await dong.count() === 2
        && (await dong.evaluateAll(els => els.map(e => e.dataset.viec))).every(v => v === 'them'));
      check('xem trước chưa lưu gì vào kho',
        !(((await req('GET', '/api/kehoachbe/bai-hoc', { cookie: QL })).data || {}).baiHoc || []).some(b => b.ten === 'Ghép tranh bốn mảnh rồi kể'));
      check('khổ 390px: hộp xem trước không tràn ngang', await tranNgang(page) <= 1, `tràn ${await tranNgang(page)}px`);
      await page.click('#kb-nap-luu');
      await page.waitForTimeout(1500);
      const sau = ((await req('GET', '/api/kehoachbe/bai-hoc', { cookie: QL })).data || {}).baiHoc || [];
      const moi = sau.find(b => b.ten === 'Ghép tranh bốn mảnh rồi kể') || {};
      check('Lưu xong: bài mới có trong kho, đúng góc Ngôn ngữ › Tiếng Việt',
        moi.gocLinhVuc === 'tieng-viet' && moi.linhVucCon === 'ngon-ngu-viet', moi);
      check('kho bài vẽ lại có bài vừa nạp', /Ghép tranh bốn mảnh rồi kể/.test(await page.locator('#view').textContent()));

      // Tệp không phải Excel thật: báo lỗi bằng lời, không lưu.
      const hong = path.join(thu, 'hong.xlsx');
      fs.writeFileSync(hong, 'không phải excel');
      await page.setInputFiles('#kb-bh-tep', hong);
      await page.waitForSelector('#kb-nap-loi', { timeout: 5000 });
      const loi = await page.locator('#kb-nap-loi').innerText();
      check('tệp hỏng: báo lỗi tiếng Việt, không lộ chữ kỹ thuật', loi.length > 10 && !/Error|undefined|stack|zip/i.test(loi), loi);
    } finally {
      await ctx.close();
    }
  }

  check('không có lỗi JavaScript trong suốt quá trình', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
