// Bài giao diện MÀN THỰC ĐƠN CỦA NGƯỜI SOẠN — BA THẺ (Đ264c, phản hồi trường
// 01/12, phiếu 3), trên máy tính 1280px VÀ điện thoại 390px.
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/thuc-don-ba-the-giao-dien.test.mjs
//
// Đi đúng đường văn phòng cơ sở sẽ đi:
//   2. Kho thực đơn mẫu: thêm mẫu, mở rộng ra lưới 5 ngày, gõ món, lưu; nạp tệp
//      Excel vào một mẫu, mẫu mở rộng ra với món của tệp, sửa một món, lưu; thu gọn.
//   3. Thực đơn dự kiến: chọn tháng, tự điền xoay vòng, chọn mẫu cho tuần sau,
//      xem trước, lưu; "Mở tuần" sang thẻ 1.
//   1. Thực đơn tuần: tuần sau đã theo đúng mẫu; sửa một ngày, "Lưu" → không có
//      tin nào cho gia đình; "Lưu và công bố ngay" (Đ268, thay "Lưu và gửi cho
//      phụ huynh") → mỗi nhà đúng một tin; sau đó chỉ còn nút gửi điều chỉnh.
//
// Máy chủ chạy ĐỒNG HỒ THỬ thứ Tư 09/12/2026 (trình duyệt cùng giờ): tuần sau
// chưa công bố chỉ khi chưa tới chiều thứ Sáu (Đ268).
// Đo bố cục: ở 1280px lưới tuần và lưới mẫu đủ 5 cột một hàng, các thẻ cao bằng
// nhau, không ô nào tràn; ở 390px không màn nào tràn ngang.
import { chromium } from 'playwright';
import path from 'path';
import { createRequire } from 'module';
import Database from 'better-sqlite3';
import {
  GOC, dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, datChucVu, khoaVaoCoSo, daDoiMatKhau,
  taoBoDem, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const lech = (s) => (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7;
const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
const GIO_THU = '2026-12-09T10:00';   // thứ Tư
process.env.CASA_GIO_THU = GIO_THU;
const T2 = congNgay(GIO_THU.slice(0, 10), -lech(GIO_THU.slice(0, 10)));
const TUAN_SAU = congNgay(T2, 7);

const DIR = thuMucTam('thuc-don-ba-the-giao-dien');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  // Tuần này / tuần sau không có thực đơn dùng chung: món chỉ đến từ mẫu.
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(T2);
  c.close();
}
const mkVp = taoQuanTri(DIR, 'Văn Phòng Cơ Sở 1', 'td3_vp');
datChucVu(DIR, 'td3_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'td3_vp', 'cs1');
daDoiMatKhau(DIR, 'td3_vp');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };
const soTinThucDon = () => doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;

const { BASE, dung } = await dungMayChu({ port: Number(process.env.TEST_PORT || 7846), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const { check, tongKet } = taoBoDem();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang(rong) {
  const ctx = await tatBannerMoiCai(await browser.newContext(rong === 390
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 900 } }));
  await ctx.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));   // 10:00 giờ Việt Nam
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept());
  return { ctx, page };
}
async function dangNhap(page, u, p) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 8000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 8000 });
}
const choToast = async (page, re) => {
  await page.waitForFunction((s) => [...document.querySelectorAll('.toast')].some(t => new RegExp(s).test(t.textContent || '')),
    re.source, { timeout: 10000 }).catch(() => {});
  return (await page.locator('.toast').allInnerTexts()).join(' | ');
};
const khongTranNgang = (page) => page.evaluate(() => {
  const w = window.innerWidth;
  const lo = [...document.querySelectorAll('#view *')].filter(e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.right > w + 1 && !e.closest('.seg');
  }).map(e => `${e.tagName}.${e.className}`).slice(0, 5);
  return { ok: document.documentElement.scrollWidth <= w + 1 && !lo.length, rong: document.documentElement.scrollWidth, lo };
});
// Đo một lưới: số thẻ, cùng một hàng, cao bằng nhau, không thẻ / ô / nhãn nào tràn.
const doLuoi = (page, sel) => page.evaluate((sel) => {
  const the = [...document.querySelectorAll(sel)];
  const r = the.map(c => c.getBoundingClientRect());
  const tran = (ds) => ds.filter(e => e.scrollWidth > e.clientWidth + 1).length;
  const tops = r.map(x => Math.round(x.top));
  const cao = r.map(x => Math.round(x.height));
  return {
    n: the.length, tops, cao, rong: r.map(x => Math.round(x.width)),
    motHang: tops.length > 0 && Math.max(...tops) - Math.min(...tops) <= 1,
    deuNhau: cao.length > 0 && Math.max(...cao) - Math.min(...cao) <= 2,
    theTran: tran(the),
    oTran: tran(the.flatMap(c => [...c.querySelectorAll('textarea, label, .o-xem-mon, .card-title')])),
    oCao: [...new Set(the.flatMap(c => [...c.querySelectorAll('textarea')].map(t => Math.round(t.getBoundingClientRect().height))))],
  };
}, sel);

try {
  const { ctx, page } = await moTrang(1280);
  await dangNhap(page, 'td3_vp', mkVp);
  await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
  await page.waitForSelector('#menu-tab-seg', { timeout: 8000 });
  const tab = await page.locator('#menu-tab-seg button').allInnerTexts();
  check('đúng ba thẻ: Thực đơn tuần | Kho thực đơn mẫu | Thực đơn dự kiến', tab.join('|') === 'Thực đơn tuần|Kho thực đơn mẫu|Thực đơn dự kiến', tab);

  // =========================================================================
  console.log('\n[2] Kho thực đơn mẫu (1280px): thêm mẫu → mở rộng 5 ngày → gõ → lưu');
  await page.click('#menu-tab-seg [data-tab="kho"]');
  await page.waitForSelector('#mn-mau-them', { timeout: 8000 });
  await page.click('#mn-mau-them');
  await page.waitForSelector('#mn-mau-soan #tt-mon-4-2', { timeout: 8000 });
  const tieuDe = await page.locator('#mn-mau-soan .luoi-5 > .card .card-title').allInnerTexts();
  check('mẫu mới mở rộng ngay: 5 ngày Thứ Hai → Thứ Sáu, không ghi ngày tháng',
    tieuDe.length === 5 && /^Thứ Hai/.test(tieuDe[0]) && /^Thứ Sáu/.test(tieuDe[4]) && !/\d{2}\/\d{2}/.test(tieuDe.join(' ')), tieuDe);
  // Ô thứ ba (bữa trưa) mỗi ngày: một ngày nhiều món, một ngày một món — thẻ vẫn cao bằng nhau.
  for (let i = 0; i < 5; i++) {
    await page.fill(`#tt-mon-${i}-2`, i === 1
      ? 'Cơm trắng\nCá basa sốt cà chua kiểu Nhật dành cho bé từ ba tuổi trở lên\nCanh bí đỏ nấu tôm\nRau muống luộc\nChuối tiêu'
      : `Cơm mẫu một T${i + 2}`);
  }
  let l = await doLuoi(page, '#mn-mau-soan .luoi-5 > .card');
  check('1280px: lưới mẫu đủ 5 cột MỘT hàng', l.n === 5 && l.motHang, l);
  check('1280px: năm thẻ cao bằng nhau', l.deuNhau, l.cao);
  check('1280px: ô món cao cố định (mọi ô một chiều cao)', l.oCao.length === 1, l.oCao);
  check('1280px: không thẻ, ô, nhãn bữa nào tràn ngang', l.theTran === 0 && l.oTran === 0, l);
  await page.click('#td-luu-tuan');
  check('lưu mẫu báo đã lưu', /Đã lưu Thực đơn 1/.test(await choToast(page, /Đã lưu Thực đơn 1/)));
  await page.waitForSelector('[data-the-mau]', { timeout: 8000 });

  console.log('\n[2b] Nạp tệp Excel vào mẫu thứ hai, mở rộng, sửa một món, lưu, thu gọn');
  await page.click('#mn-mau-them');
  await page.waitForSelector('#mn-mau-soan', { timeout: 8000 });
  const ma2 = await page.locator('[data-the-mau]').nth(1).getAttribute('data-the-mau');
  await page.click(`[data-mo-mau="${ma2}"]`);   // thu gọn mẫu mới để nạp từ tệp
  await page.waitForFunction(() => !document.getElementById('mn-mau-soan'), null, { timeout: 5000 });
  check('bấm lại tên mẫu: thu gọn', await page.locator('#mn-mau-soan').count() === 0);
  const tai = await page.request.get(`${BASE}/api/menu/mau/${encodeURIComponent(ma2)}/excel`);
  const trang = xlsx.doc(Buffer.from(await tai.body())).find(b => b.ten === 'Thực đơn');
  // Điền đủ năm bữa như bếp điền thật (dòng đầu của mỗi nhóm bữa); bữa trưa mang món dễ nhận.
  // Ô tên bữa gộp dọc: bộ đọc trả cùng tên cho mọi dòng của nhóm — chỉ điền dòng đầu.
  let tenTruoc = '';
  trang.hang.forEach((h) => {
    const ten = String(h[0] || '');
    if (!/^Bữa/.test(ten) || ten === tenTruoc) return;
    tenTruoc = ten;
    for (let c = 1; c <= 5; c++) h[c] = /^Bữa trưa/.test(ten) ? `Bún Excel T${c + 1}` : `${ten.split('\n')[0]} T${c + 1}`;
  });
  const tep = xlsx.ghi([{ ten: 'Thực đơn', dongTieuDe: true, hang: trang.hang }]);
  const [chonTep] = await Promise.all([page.waitForEvent('filechooser'), page.click(`[data-nap-mau="${ma2}"]`)]);
  await chonTep.setFiles({ name: 'thuc-don-mau-2.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: tep });
  await page.waitForSelector('#mn-mau-xem', { timeout: 8000 });
  check('xem trước tệp: 5 ngày có món', (await page.locator('#mn-mau-xem .list-row').count()) === 5);
  await page.click('#mn-mau-luu-xl');
  await page.waitForSelector(`[data-the-mau="${ma2}"] #mn-mau-soan #tt-mon-0-2`, { timeout: 8000 });
  check('lưu tệp xong: mẫu vừa nạp tự mở rộng, ô bữa trưa có món của tệp',
    (await page.inputValue('#tt-mon-0-2')) === 'Bún Excel T2' && (await page.inputValue('#tt-mon-4-2')) === 'Bún Excel T6',
    await page.inputValue('#tt-mon-0-2'));
  await page.fill('#tt-mon-2-2', 'Bún Excel T4\nĐậu phụ sốt cà');
  await page.click('#td-luu-tuan');
  check('sửa món ở kho rồi lưu', /Đã lưu Thực đơn 2/.test(await choToast(page, /Đã lưu Thực đơn 2/)));
  await page.waitForSelector('#mn-mau-soan #tt-mon-2-2', { timeout: 8000 });
  check('lưu xong món đã sửa còn nguyên', (await page.inputValue('#tt-mon-2-2')) === 'Bún Excel T4\nĐậu phụ sốt cà');
  await page.click('#td-huy');
  await page.waitForFunction(() => !document.getElementById('mn-mau-soan'), null, { timeout: 5000 });
  check('nút "Thu gọn" gấp lưới lại', await page.locator('#mn-mau-soan').count() === 0);

  // =========================================================================
  console.log('\n[3] Thực đơn dự kiến (1280px): chọn tháng, tự điền xoay vòng, tuần sau dùng Thực đơn 2, lưu');
  await page.click('#menu-tab-seg [data-tab="dukien"]');
  await page.waitForSelector('#mn-thang', { timeout: 8000 });
  const thang = TUAN_SAU.slice(0, 7);
  if ((await page.inputValue('#mn-thang')) !== thang) {
    await page.fill('#mn-thang', thang);
    await page.waitForSelector(`[data-tuan-mau="${TUAN_SAU}"]`, { timeout: 8000 });
  }
  const soTuan = await page.locator('[data-tuan-mau]').count();
  check('tháng có 4–6 tuần, mỗi tuần một ô chọn mẫu', soTuan >= 4 && soTuan <= 6, soTuan);
  await page.click('#mn-thang-xoay');
  const daChon = await page.$$eval('[data-tuan-mau]:not([disabled])', ds => ds.map(s => s.selectedOptions[0].textContent.trim()));
  check('tự điền xoay vòng: các tuần chưa qua lần lượt Thực đơn 1 → 2 → 1…',
    daChon.length > 0 && daChon.every((t, i) => t === daChon[0] || t !== daChon[i - 1]) && daChon.every(t => /^Thực đơn [12]$/.test(t)), daChon);
  await page.selectOption(`[data-tuan-mau="${TUAN_SAU}"]`, ma2);
  const xem = page.locator(`[data-xem-tuan="${TUAN_SAU}"]`);
  check('xem trước tuần sau: Thực đơn 2, 5 ngày, món của tệp đã sửa',
    /Thực đơn 2/.test(await xem.innerText()) && await xem.locator('.o-xem').count() === 5 && /Đậu phụ sốt cà/.test(await xem.innerText()),
    await xem.innerText());
  l = await doLuoi(page, `[data-xem-tuan="${TUAN_SAU}"] .o-xem`);
  check('1280px: xem trước một tuần đủ 5 cột một hàng, ô bằng nhau, không tràn', l.n === 5 && l.motHang && l.deuNhau && l.oTran === 0, l);
  await page.click('#mn-thang-luu');
  check('lưu tháng báo đã lưu', /Đã lưu thực đơn dự kiến/.test(await choToast(page, /Đã lưu thực đơn dự kiến/)));
  await page.waitForSelector(`[data-tuan-mau="${TUAN_SAU}"]`, { timeout: 8000 });
  check('tải lại: tuần sau vẫn chọn Thực đơn 2', (await page.inputValue(`[data-tuan-mau="${TUAN_SAU}"]`)) === ma2);

  // =========================================================================
  console.log('\n[1] Thực đơn tuần (1280px): tuần sau lấy đúng mẫu; "Lưu" không báo; "Lưu và công bố ngay" mỗi nhà một tin');
  await page.click(`[data-mo-tuan="${TUAN_SAU}"]`);
  await page.waitForSelector('#menu-days #tt-mon-0-2', { timeout: 8000 });
  check('"Mở tuần" sang thẻ Thực đơn tuần, nút "Tuần sau" đang bật',
    (await page.locator('#menu-tab-seg button.active').innerText()) === 'Thực đơn tuần'
    && (await page.locator('#menu-seg button.active').innerText()) === 'Tuần sau');
  check('ghi rõ tuần đang xem', (await page.locator('#mn-ten-tuan').innerText()).includes(ddmm(TUAN_SAU)));
  check('năm ngày ghi "Theo Thực đơn 2"', await page.locator('#menu-days .badge', { hasText: 'Theo Thực đơn 2' }).count() === 5);
  check('ô gõ đã điền sẵn món của mẫu', (await page.inputValue('#tt-mon-0-2')) === 'Bún Excel T2'
    && (await page.inputValue('#tt-mon-2-2')) === 'Bún Excel T4\nĐậu phụ sốt cà');
  check('dòng tóm tắt nói tuần lấy món từ thực đơn dự kiến', /Thực đơn 2/.test(await page.locator('#mn-nguon').innerText()));
  l = await doLuoi(page, '#menu-days .luoi-5 > .card');
  check('1280px: lưới tuần đủ 5 cột MỘT hàng', l.n === 5 && l.motHang, l);
  check('1280px: năm thẻ ngày cao bằng nhau, không ô nào tràn', l.deuNhau && l.theTran === 0 && l.oTran === 0, l);
  check('tuần chưa công bố có BA nút: "Lưu", "Lưu và hẹn công bố…", "Lưu và công bố ngay" (Đ268)',
    /^Lưu$/.test((await page.locator('#td-luu-tuan').innerText()).trim())
    && /Lưu và hẹn công bố…/.test(await page.locator('#td-luu-hen').innerText())
    && /Lưu và công bố ngay/.test(await page.locator('#td-luu-cong-bo').innerText()));
  check('chưa công bố: màn nói rõ app sẽ tự công bố lúc 17:30 thứ Sáu',
    /Chưa công bố — app sẽ tự công bố lúc 17:30/.test(await page.locator('#mn-trang-thai-cong-bo').innerText()));

  await page.fill('#tt-mon-0-2', 'Hết bún — đổi sang phở gà');
  await page.click('#td-luu-tuan');
  let t = await choToast(page, /Đã lưu thực đơn cho/);
  check('"Lưu": 1 ngày sửa, 4 ngày giống mẫu', /Đã lưu thực đơn cho 1 ngày/.test(t) && /4 ngày giống bản đang có/.test(t), t);
  check('"Lưu": KHÔNG có tin nào cho gia đình', soTinThucDon() === 0, soTinThucDon());
  await page.waitForSelector('#menu-days #tt-mon-0-2', { timeout: 8000 });
  check('ngày sửa thành "Đã chỉnh riêng tuần này", bốn ngày vẫn theo mẫu',
    await page.locator('#menu-days .luoi-5 > .card').nth(0).locator('.badge', { hasText: 'Đã chỉnh riêng tuần này' }).count() === 1
    && await page.locator('#menu-days .badge', { hasText: 'Theo Thực đơn 2' }).count() === 4);

  await page.click('#td-luu-cong-bo');
  t = await choToast(page, /Đã công bố/);
  check('"Lưu và công bố ngay": báo đã công bố cho phụ huynh', /Đã công bố cho phụ huynh/.test(t), t);
  const tieuDeTin = `Thực đơn tuần từ ${ddmm(TUAN_SAU)} đã có`;
  const nhan = doc('SELECT audience FROM notifications WHERE title = ? ORDER BY audience', tieuDeTin).map(r => r.audience);
  check('mỗi nhóm cơ sở 1 một tin, cơ sở 2 không có', ['c1', 'c2', 'c4'].every(c => nhan.filter(x => x === c).length === 1) && !nhan.includes('c3'), nhan);
  const ph = await browser.newContext();
  const dn = await ph.request.post(`${BASE}/api/auth/login`, { data: { username: 'phuhuynh', password: '123456' } });
  const dsTin = await (await ph.request.get(`${BASE}/api/notifications`)).json();
  const tinPh = (Array.isArray(dsTin) ? dsTin : (dsTin.list || dsTin.thongBao || [])).filter(n => n.title === tieuDeTin);
  check('nhà hai con (Chồi 2 + Lá 1) đúng MỘT tin', dn.ok() && tinPh.length === 1, tinPh.length);
  await ph.close();
  await page.waitForSelector('#td-luu-dieu-chinh', { timeout: 8000 });
  check('màn ghi "Đã công bố cho phụ huynh lúc …"', /Đã công bố cho phụ huynh lúc/.test(await page.locator('#mn-trang-thai-cong-bo').innerText()));
  const truoc = soTinThucDon();
  check('đã công bố: chỉ còn "Lưu và gửi điều chỉnh cho phụ huynh" — không còn nút công bố để bấm trùng',
    await page.locator('#td-luu-cong-bo, #td-luu-tuan').count() === 0 && soTinThucDon() === truoc);
  await ctx.close();

  // =========================================================================
  console.log('\n[4] Điện thoại 390px: không màn nào tràn ngang; gia đình chỉ xem');
  {
    const { ctx: c2, page: p2 } = await moTrang(390);
    await dangNhap(p2, 'td3_vp', mkVp);
    await p2.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await p2.waitForSelector('#menu-days #tt-mon-0-2', { timeout: 8000 });
    let tn = await khongTranNgang(p2);
    check('390px: thẻ Thực đơn tuần không tràn ngang', tn.ok, tn);
    l = await doLuoi(p2, '#menu-days .luoi-5 > .card');
    check('390px: một cột (mỗi ngày một hàng)', l.n >= 5 && new Set(l.tops).size === l.n, l.tops);
    await p2.click('#menu-tab-seg [data-tab="kho"]');
    await p2.waitForSelector('[data-mo-mau]', { timeout: 8000 });
    await p2.locator('[data-mo-mau]').first().click();
    await p2.waitForSelector('#mn-mau-soan #tt-mon-0-2', { timeout: 8000 });
    tn = await khongTranNgang(p2);
    check('390px: kho với mẫu mở rộng không tràn ngang', tn.ok, tn);
    await p2.click('#menu-tab-seg [data-tab="dukien"]');
    await p2.waitForSelector('#mn-thang-xem', { timeout: 8000 });
    await p2.click('#mn-lich-the summary');
    tn = await khongTranNgang(p2);
    check('390px: thực đơn dự kiến (cả lịch xoay dài hạn) không tràn ngang', tn.ok, tn);
    await c2.close();

    const { ctx: c3, page: p3 } = await moTrang(390);
    await dangNhap(p3, 'phuhuynh', '123456');
    await p3.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await p3.waitForSelector('#menu-ngay-seg', { timeout: 8000 });
    await p3.click('#menu-ngay-seg [data-ngay="tuan"]');
    await p3.waitForSelector('#menu-days .empty-state, #menu-days .card', { timeout: 8000 });
    const man = await p3.locator('#view').innerText();
    // Đ268: gia đình chỉ xem MỘT tuần — thứ Tư thì là tuần này, dù tuần sau đã công bố.
    check('gia đình: không nút "Tuần này / Tuần sau", chưa thấy món tuần sau (thứ Tư)',
      await p3.locator('#menu-seg').count() === 0 && !/phở gà/.test(man), man.slice(0, 300));
    check('gia đình: không thẻ nào, không ô nhập, không nút sửa',
      await p3.locator('#menu-tab-seg').count() === 0 && await p3.locator('#view input, #view textarea, #view select').count() === 0
      && await p3.locator('#view .head-action, .mn-nut-luu').count() === 0);
    tn = await khongTranNgang(p3);
    check('390px: màn gia đình không tràn ngang', tn.ok, tn);
    await c3.close();
  }
  check('không có lỗi JavaScript nào trên trang', loiJs.length === 0, loiJs);
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  await browser.close();
  dung();
  donThuMucTam(DIR);
}
tongKet();
