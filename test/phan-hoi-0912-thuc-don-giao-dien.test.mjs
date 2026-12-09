// Bài giao diện PHẢN HỒI CỦA TRƯỜNG 09/12/2026 (Đ281) — Thực đơn, mục 1, 2, 3
// của docs/PHAN-HOI-TRUONG-0912.md.
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/phan-hoi-0912-thuc-don-giao-dien.test.mjs
//
//   1. (K1, lỗi) Văn phòng cơ sở 1 mở "Thực đơn tuần" của tuần đang chạy: tuần
//      lấy món từ thực đơn dự kiến, chưa công bố — dải trên ghi "Chưa công bố —
//      có món là app tự công bố cho phụ huynh", không có ô lý do. Trong lúc màn
//      đang mở, tuần ấy được công bố (việc hẹn giờ công bố bù tuần đang chạy chạy
//      mỗi phút — ở đây gọi đường công bố để khỏi chờ đồng hồ). Sửa một món, bấm
//      "Lưu": máy chủ đòi lý do. Trước đây màn chỉ hiện lời nhắc, không có ô lý do
//      để ghi và dải trên vẫn "Chưa công bố". Nay màn hỏi lại trạng thái: hiện ô
//      lý do, dải "Đã công bố…", nút "Lưu và gửi điều chỉnh…", phần đã gõ còn nguyên.
//   2. Thẻ "Thực đơn tuần" không còn hai thẻ "Thực đơn bằng tệp Excel" và "Tệp
//      thực đơn tuần này". Nạp Excel vẫn ở "Kho thực đơn mẫu". Tệp đã treo của
//      tuần vẫn nằm nguyên — gia đình vẫn mở được.
//   3. Gia đình xem "Cả tuần" trên máy tính: T2–T6 (cộng ngày học bù) cùng một
//      hàng; điện thoại 390px không cuộn ngang.
//
// Máy chủ chạy ĐỒNG HỒ THỬ thứ Tư 09/12/2026 10:00 (trình duyệt cùng giờ), đồng
// hồ định giờ tắt (HEN_GIO_PHUT=0) để bài tự quyết lúc nào tuần được công bố.
import { chromium } from 'playwright';
import path from 'path';
import Database from 'better-sqlite3';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, datChucVu, khoaVaoCoSo, daDoiMatKhau,
  taoBoDem, taoReq, taoLogin, khaiHocBu, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const GIO_THU = '2026-12-09T10:00';
const A = '2026-12-07';   // tuần đang chạy
const T7 = '2026-12-12';  // thứ Bảy học bù của cơ sở 1
const TEN = '[TEST] Thực đơn 1';
process.env.CASA_GIO_THU = GIO_THU;

const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const bua5 = (i) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Cháo T${i + 2}`] },
  { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30', items: ['Chuối'] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Cơm trưa T${i + 2}`, 'Canh bí đỏ nấu tôm'] },
  { type: 'snack', label: 'Bữa phụ chiều', time: '14:00', items: ['Bánh flan'] },
  { type: 'milk', label: 'Bữa sữa chiều', time: '15:30', items: ['Sữa tươi'] },
];
const ngayMau = Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), bua5(i)]));

const DIR = thuMucTam('phan-hoi-0912-thuc-don-giao-dien');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  // Tuần đang chạy chưa có món, chưa công bố: bỏ thực đơn mẫu của dữ liệu mẫu,
  // và đánh dấu đã chuyển đổi (Đ268) để lần khởi động không coi tuần này là đã công bố.
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(A);
  c.prepare('DELETE FROM menu_campus WHERE date >= ?').run(A);
  c.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
    .run('thucdon_cong_bo_chuyen_doi', JSON.stringify({ luc: '2026-11-30T01:00:00.000Z', thuHai: '2026-11-30' }));
  c.close();
}
khaiHocBu(DIR, T7, 'cs1');
const mkVp = taoQuanTri(DIR, 'Văn Phòng Cơ Sở 1', 'ph0912_vp');
datChucVu(DIR, 'ph0912_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'ph0912_vp', 'cs1');
daDoiMatKhau(DIR, 'ph0912_vp');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };

const { BASE, dung } = await dungMayChu({
  port: Number(process.env.TEST_PORT || 8120), dir: DIR, env: { CASA_GIO_THU: GIO_THU, HEN_GIO_PHUT: '0' },
});
const { check, tongKet } = taoBoDem();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang(rong) {
  const ctx = await tatBannerMoiCai(await browser.newContext(rong === 390
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: rong, height: 900 } }));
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
const trangThai = (page) => page.locator('#mn-trang-thai-cong-bo').innerText();
const nutLuu = (page) => page.locator('.mn-nut-luu button').allInnerTexts().then(ds => ds.map(x => x.trim()));
// Đỉnh (top) của từng thẻ ngày trong lưới xem của gia đình.
const dinhThe = (page) => page.$$eval('#menu-days .luoi-tuan > .card', ds => ds.map(d => Math.round(d.getBoundingClientRect().top)));

try {
  const req = taoReq(BASE);
  const vp = (await taoLogin(req)('ph0912_vp', mkVp)).cookie;
  const tao = await req('POST', '/api/menu/mau', { cookie: vp, body: { ten: TEN, ngay: ngayMau } });
  const thang = (await req('GET', '/api/menu/du-kien-thang?thang=2026-12', { cookie: vp })).data;
  const xep = await req('PUT', '/api/menu/du-kien-thang', { cookie: vp, body: { thang: '2026-12',
    tuan: thang.tuan.map(t => ({ thuHai: t.thuHai, mauId: t.thuHai >= A ? tao.data.mau.id : null })) } });
  const tep = await req('POST', '/api/menu/tep', { cookie: vp, body: {
    tuNgay: A, campusId: 'cs1', ten: 'bang-thuc-don.pdf',
    dataUrl: `data:application/pdf;base64,${Buffer.from('%PDF-1.4\n% thu\n%%EOF\n').toString('base64')}`,
  } });
  check('bối cảnh: văn phòng cơ sở 1 xếp mẫu vào tuần đang chạy, đã treo một tệp PDF cho tuần',
    tao.status === 201 && xep.status === 200 && tep.status === 201, [tao.data, xep.data, tep.data]);
  check('…tuần đang chạy chưa công bố', doc("SELECT COUNT(*) AS n FROM menu_cong_bo WHERE campusId = 'cs1' AND thuHai = ?", A)[0].n === 0);

  // =========================================================================
  console.log('\n[1] K1: tuần được công bố trong lúc màn đang mở — bấm Lưu thì hiện ô lý do');
  const { ctx, page } = await moTrang(1280);
  await dangNhap(page, 'ph0912_vp', mkVp);
  await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('#mn-trang-thai-cong-bo') && document.querySelector('.o-ngay'), null, { timeout: 8000 });
  check('lúc mở: dải ghi "Chưa công bố — có món là app tự công bố cho phụ huynh"',
    /Chưa công bố — có món là app tự công bố cho phụ huynh/.test(await trangThai(page)), await trangThai(page));
  check('…tuần lấy món từ thực đơn dự kiến', (await page.locator('#mn-nguon').innerText()).includes(`${TEN} (5 ngày)`),
    await page.locator('#mn-nguon').innerText());
  check('…chưa có ô lý do, nút đầu là "Lưu"', await page.locator('#td-ly-do').count() === 0 && (await nutLuu(page))[0] === 'Lưu', await nutLuu(page));

  // Việc hẹn giờ công bố bù tuần đang chạy (Đ268) chạy trong lúc văn phòng đang gõ.
  const cb = await req('POST', '/api/menu/cong-bo', { cookie: vp, body: { tuan: A } });
  check('tuần được công bố sau khi màn đã mở', cb.status === 200
    && doc("SELECT COUNT(*) AS n FROM menu_cong_bo WHERE campusId = 'cs1' AND thuHai = ? AND congBoLuc IS NOT NULL", A)[0].n === 1, cb.data);

  // Thứ Năm (ô thứ tư), bữa trưa (bữa thứ ba).
  await page.fill('#tt-mon-3-2', 'Cơm trắng\nGà kho gừng');
  await page.click('#td-luu-tuan');
  const tLuu = await choToast(page, /lý do/);
  check('bấm "Lưu": nhắc ghi lý do', /lý do/.test(tLuu), tLuu);
  await page.waitForSelector('#td-ly-do', { timeout: 5000 }).catch(() => {});
  check('…ô "Lý do điều chỉnh" hiện ra trên màn', await page.locator('#td-ly-do').count() === 1);
  check('…dải trên đổi sang "Đã công bố cho phụ huynh"', /Đã công bố cho phụ huynh/.test(await trangThai(page)), await trangThai(page));
  check('…nút đổi thành "Lưu và gửi điều chỉnh cho phụ huynh"',
    (await nutLuu(page)).join('|') === 'Lưu và gửi điều chỉnh cho phụ huynh', await nutLuu(page));
  check('…món vừa gõ còn nguyên', await page.inputValue('#tt-mon-3-2').catch(() => '') === 'Cơm trắng\nGà kho gừng',
    await page.inputValue('#tt-mon-3-2').catch(() => ''));
  check('…chưa ghi gì vào thực đơn', !JSON.stringify(doc("SELECT meals FROM menu_campus WHERE campusId = 'cs1' AND date = ?", congNgay(A, 3))).includes('Gà kho gừng'));

  if (await page.locator('#td-ly-do').count()) {
    await page.fill('#td-ly-do', 'Nhà cung cấp hết tôm');
    await page.click('#td-luu-dieu-chinh');
    const tDc = await choToast(page, /Đã lưu thực đơn/);
    check('ghi lý do rồi lưu: đã lưu và gửi điều chỉnh', /Đã lưu thực đơn cho 1 ngày/.test(tDc) && /Đã gửi điều chỉnh/.test(tDc), tDc);
    check('…máy chủ ghi đúng món mới', JSON.stringify(doc("SELECT meals FROM menu_campus WHERE campusId = 'cs1' AND date = ?", congNgay(A, 3))).includes('Gà kho gừng'));
  } else check('ghi lý do rồi lưu được', false, 'không có ô lý do để ghi');

  // =========================================================================
  console.log('\n[2] Thẻ "Thực đơn tuần" không còn thẻ Excel và thẻ tệp; Excel còn ở Kho thực đơn mẫu');
  const chu = await page.locator('#view').innerText();
  check('không còn thẻ "Thực đơn bằng tệp Excel"', !/Thực đơn bằng tệp Excel/.test(chu));
  check('không còn thẻ "Tệp thực đơn tuần này"', !/Tệp thực đơn tuần này/.test(chu));
  check('…không còn nút tải mẫu / nạp tệp / tải tệp lên nào ở thẻ tuần',
    await page.locator('#mn-xl-tai, #mn-xl-nap, #mn-xl-file, #mn-tep-them, #mn-tep-file, [data-xoa-tep], #menu-excel, #menu-tep').count() === 0);
  await page.click('#menu-tab-seg [data-tab="kho"]');
  await page.waitForSelector('[data-nap-mau]', { timeout: 8000 });
  check('Kho thực đơn mẫu vẫn có "Tải Excel" và "Nạp Excel"',
    await page.locator('[data-tai-mau]').count() >= 1 && await page.locator('[data-nap-mau]').count() >= 1);
  {
    const ma = tao.data.mau.id;
    const r = await fetch(`${BASE}/api/menu/mau/${encodeURIComponent(ma)}/excel`, { headers: { Cookie: vp } });
    const buf = Buffer.from(await r.arrayBuffer());
    const [chonTep] = await Promise.all([page.waitForEvent('filechooser'), page.click(`[data-nap-mau="${ma}"]`)]);
    await chonTep.setFiles({ name: 'mau.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: buf });
    await page.waitForSelector('#mn-mau-xem', { timeout: 8000 }).catch(() => {});
    check('…nạp tệp Excel của mẫu: hiện hộp xem trước 5 ngày', r.status === 200
      && await page.locator('#mn-mau-xem .list-row').count() === 5, r.status);
    await page.click('#mn-mau-luu-xl').catch(() => {});
    const tXl = await choToast(page, /thực đơn mẫu|không đổi gì/);
    check('…lưu từ tệp chạy như cũ', /không đổi gì|Đã cập nhật/.test(tXl), tXl);
  }
  await ctx.close();

  // =========================================================================
  console.log('\n[3] Gia đình: cả tuần một hàng trên máy tính, không cuộn ngang trên điện thoại');
  const xemCaTuan = async (rong) => {
    const m = await moTrang(rong);
    await dangNhap(m.page, 'phuhuynh', '123456');
    await m.page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await m.page.waitForSelector('#menu-ngay-seg [data-ngay="tuan"]', { timeout: 8000 });
    await m.page.click('#menu-ngay-seg [data-ngay="tuan"]');
    await m.page.waitForFunction(() => document.querySelectorAll('#menu-days .luoi-tuan > .card').length >= 5, null, { timeout: 8000 }).catch(() => {});
    return m;
  };
  {
    const { ctx: c1, page: p1 } = await xemCaTuan(1280);
    const dinh = await dinhThe(p1);
    check('máy tính 1280px: 5 thẻ T2–T6 cùng một hàng', dinh.length === 5 && new Set(dinh).size === 1, dinh);
    const tepGd = await p1.locator('#menu-tep').innerText();
    check('…gia đình vẫn thấy tệp đã treo của tuần', /bang-thuc-don\.pdf/.test(tepGd), tepGd);
    const moTep = await p1.evaluate(async (id) => (await fetch(`/api/menu/tep/${id}`)).status, ((tep.data.tep || [])[0] || {}).id);
    check('…và mở được tệp ấy', moTep === 200, moTep);
    await c1.close();
  }
  {
    // Thêm món cho thứ Bảy học bù (tuần đã công bố — kèm lý do).
    const t7 = await req('PUT', `/api/menu/${T7}`, { cookie: vp, body: { campusId: 'cs1', meals: bua5(5), lyDo: 'Thêm thực đơn ngày học bù' } });
    check('bối cảnh: thứ Bảy học bù có món', t7.status === 200, t7.data);
    for (const rong of [1280, 1024]) {
      const { ctx: c2, page: p2 } = await xemCaTuan(rong);
      await p2.waitForFunction(() => document.querySelectorAll('#menu-days .luoi-tuan > .card').length === 6, null, { timeout: 8000 }).catch(() => {});
      const dinh = await dinhThe(p2);
      check(`máy tính ${rong}px: T2–T6 và thứ Bảy học bù cùng một hàng`, dinh.length === 6 && new Set(dinh).size === 1, dinh);
      const tn = await khongTranNgang(p2);
      check(`…không tràn ngang ở ${rong}px`, tn.ok, tn);
      const tranThe = await p2.$$eval('#menu-days .luoi-tuan > .card', ds => ds
        .filter(d => d.scrollWidth > d.clientWidth + 1 || [...d.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > d.getBoundingClientRect().right + 1))
        .map(d => d.querySelector('.card-title')?.textContent.trim()));
      check(`…không chữ nào tràn khỏi thẻ ngày ở ${rong}px`, !tranThe.length, tranThe);
      await c2.close();
    }
    const { ctx: c3, page: p3 } = await xemCaTuan(390);
    const dinh = await dinhThe(p3);
    check('điện thoại 390px: các thẻ xếp dọc (mỗi hàng một thẻ)', dinh.length === 6 && new Set(dinh).size === 6, dinh);
    const tn = await khongTranNgang(p3);
    check('…không cuộn ngang ở 390px', tn.ok, tn);
    await c3.close();
  }

  check('không có lỗi JavaScript nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  dung();
  donThuMucTam(DIR);
}
tongKet();
