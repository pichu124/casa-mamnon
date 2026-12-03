// Bài giao diện PHIẾU THỬ THỰC ĐƠN 02/12 (Đ272), trên điện thoại 390px và máy tính 1280px.
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/thuc-don-0212-giao-dien.test.mjs
//
//   • Văn phòng: ngày sắp tới đang khác thực đơn mẫu ghi nhỏ "Khác thực đơn mẫu"
//     (màu trung tính) với nút "Lấy lại theo mẫu", và một nút cho cả tuần. Tuần
//     chưa công bố: lấy lại im lặng. Tuần đã công bố: cần lý do, phụ huynh nhận
//     tin. Ngày đã qua không có nút. 390px không cuộn ngang (mục 1).
//   • Gia đình đang xem thứ Ba, chạm tin điều chỉnh thứ Sáu → mở thực đơn thứ
//     Sáu (mục 2); dòng "Đã điều chỉnh" chỉ nêu món đổi (mục 3). Tin cũ (liên
//     kết tuần) vẫn mở được.
//   • Bản dùng chung chưa công bố mà cơ sở 2 đã công bố đang ăn theo nó: màn
//     soạn bản dùng chung có ô lý do (máy chủ bắt lý do khi sửa ngày ấy).
//
// Máy chủ chạy ĐỒNG HỒ THỬ thứ Tư 09/12/2026 10:00; trình duyệt cùng giờ.
// Tuần này (07/12) đã công bố (chuyển đổi lúc cập nhật), tuần sau (14/12) chưa.
import { chromium } from 'playwright';
import path from 'path';
import Database from 'better-sqlite3';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, datChucVu, khoaVaoCoSo, daDoiMatKhau,
  taoBoDem, taoReq, taoLogin, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const GIO_THU = '2026-12-09T10:00';
const A = '2026-12-07';
const B = '2026-12-14';
const T6 = '2026-12-11';
const T3B = '2026-12-15';
process.env.CASA_GIO_THU = GIO_THU;

const bua5 = (nhan, i) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${nhan} T${i + 2}`] },
  { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30', items: [`Phụ sáng ${nhan} T${i + 2}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${nhan} T${i + 2}`, 'Canh rau'] },
  { type: 'snack', label: 'Bữa phụ chiều', time: '14:00', items: [`Phụ chiều ${nhan} T${i + 2}`] },
  { type: 'milk', label: 'Bữa sữa chiều', time: '15:30', items: ['Sữa tươi'] },
];

const DIR = thuMucTam('thuc-don-0212-giao-dien');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(B);
  c.close();
}
const mkVp = taoQuanTri(DIR, 'Văn Phòng Cơ Sở 1', 'td0212g_vp');
datChucVu(DIR, 'td0212g_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'td0212g_vp', 'cs1');
daDoiMatKhau(DIR, 'td0212g_vp');
const mkQt = taoQuanTri(DIR, 'Ban Giám Hiệu', 'td0212g_qt');
daDoiMatKhau(DIR, 'td0212g_qt');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };

const { BASE, dung } = await dungMayChu({ port: Number(process.env.TEST_PORT || 9770), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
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
async function moTuan(page, tuanSau) {
  await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
  await page.waitForSelector('#menu-seg', { timeout: 8000 });
  await page.click(`#menu-seg button:nth-child(${tuanSau ? 2 : 1})`);
  await page.waitForFunction((t2) => (document.getElementById('mn-ten-tuan') || {}).textContent
    && document.querySelector('#mn-trang-thai-cong-bo') && document.getElementById('mn-ten-tuan').textContent.includes(t2), tuanSau ? '14/12' : '07/12', { timeout: 8000 });
}
const ngayKhac = (page) => page.locator('.mn-khac-mau [data-lay-lai]').evaluateAll(ds => ds.map(d => d.dataset.layLai));

try {
  // Dựng bối cảnh qua API: mẫu của cơ sở 1 (thứ Sáu giống hệt thực đơn dùng chung
  // đang có, chỉ khác MỘT món trưa), lịch từ tuần này, văn phòng sửa riêng thứ Ba tuần sau.
  const req = taoReq(BASE);
  const vp = (await taoLogin(req)('td0212g_vp', mkVp)).cookie;
  const nay = (await req('GET', '/api/menu?week=0', { cookie: vp })).data;
  const t6Chung = JSON.parse(JSON.stringify((nay.menus || []).find(m => m.date === T6).meals));
  const truaT6 = t6Chung.find(b => b.type === 'lunch');
  const monBiThay = truaT6.items[1];
  truaT6.items[1] = 'Cá hồi sốt cam';
  const mauC = (await req('POST', '/api/menu/mau', { cookie: vp, body: { ten: 'Mẫu cơ sở 1',
    ngay: { 0: bua5('C', 0), 1: bua5('C', 1), 2: bua5('C', 2), 3: bua5('C', 3), 4: t6Chung } } })).data.mau;
  const lich = await req('POST', '/api/menu/lich-xoay', { cookie: vp, body: { tuNgay: A, denNgay: '2027-01-29', thuTu: [mauC.id] } });
  const sua = await req('PUT', '/api/menu/tuan', { cookie: vp, body: { ngay: [{ date: T3B, meals: bua5('văn phòng', 1) }] } });
  check('bối cảnh: mẫu cơ sở 1, lịch từ tuần này, thứ Ba tuần sau sửa riêng',
    !!mauC && lich.status === 201 && sua.status === 200 && sua.data.daLuu === 1, [lich.data, sua.data]);

  // =========================================================================
  console.log('\n[1] Văn phòng 390px: ghi chú "Khác thực đơn mẫu" không làm cuộn ngang');
  {
    const { ctx, page } = await moTrang(390);
    await dangNhap(page, 'td0212g_vp', mkVp);
    await moTuan(page, true);
    check('tuần sau: chỉ thứ Ba ghi "Khác thực đơn mẫu", kèm nút "Lấy lại theo mẫu"',
      JSON.stringify(await ngayKhac(page)) === JSON.stringify([T3B]), await ngayKhac(page));
    const ghi = await page.locator(`.o-ngay[data-ngay="${T3B}"] .mn-khac-mau`).innerText();
    check('…chữ dễ hiểu, nêu tên mẫu', /Khác thực đơn mẫu \(Mẫu cơ sở 1\)/.test(ghi) && /Lấy lại theo mẫu/.test(ghi), ghi);
    const mau = await page.locator('.mn-khac-mau span').first().evaluate(e => getComputedStyle(e).color);
    check('…màu trung tính (không đỏ)', !/rgb\((2[0-9]{2}), ([0-9]{1,2}), ([0-9]{1,2})\)/.test(mau), mau);
    check('có nút "Lấy lại theo mẫu cả tuần"', /Lấy lại theo mẫu cả tuần/.test(await page.locator('#td-lay-lai-tuan').innerText()));
    const t = await khongTranNgang(page);
    check('390px: không cuộn ngang', t.ok, t);
    await moTuan(page, false);
    const t2 = await khongTranNgang(page);
    check('390px, tuần này (ba ngày khác mẫu): không cuộn ngang', t2.ok, t2);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Văn phòng 1280px: lấy lại theo mẫu — tuần chưa công bố, rồi tuần đã công bố');
  {
    const { ctx, page } = await moTrang(1280);
    await dangNhap(page, 'td0212g_vp', mkVp);
    await moTuan(page, true);
    const soTin = doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;
    await page.click(`[data-lay-lai="${T3B}"]`);
    const t1 = await choToast(page, /Đã lấy lại theo thực đơn mẫu/);
    check('tuần chưa công bố: "Đã lấy lại theo thực đơn mẫu 1 ngày", không nhắc phụ huynh',
      /Đã lấy lại theo thực đơn mẫu 1 ngày/.test(t1) && !/phụ huynh/.test(t1), t1);
    await page.waitForFunction(() => !document.querySelector('.mn-khac-mau') && document.getElementById('tt-mon-1-2'), null, { timeout: 8000 }).catch(() => {});
    check('…thứ Ba về lại món mẫu, hết ghi chú', await page.inputValue('#tt-mon-1-2') === 'Trưa C T3\nCanh rau'
      && await page.locator('.mn-khac-mau').count() === 0, await page.inputValue('#tt-mon-1-2'));
    check('…nhãn ngày ghi "Theo Mẫu cơ sở 1"', /Theo Mẫu cơ sở 1/.test(await page.locator(`.o-ngay[data-ngay="${T3B}"] .o-ngay-nhan`).innerText()));
    check('…không gửi tin nào', doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n === soTin);

    await moTuan(page, false);
    const khac = await ngayKhac(page);
    check('tuần này (đã công bố): thứ Tư, thứ Năm, thứ Sáu khác mẫu; thứ Hai, thứ Ba đã qua không có nút',
      JSON.stringify(khac) === JSON.stringify(['2026-12-09', '2026-12-10', T6]), khac);
    await page.click(`[data-lay-lai="${T6}"]`);
    const tThieu = await choToast(page, /ghi lý do/);
    check('chưa ghi lý do: nhắc ghi lý do, chưa đổi gì', /ghi lý do điều chỉnh/.test(tThieu)
      && (await ngayKhac(page)).length === 3, tThieu);
    await page.fill('#td-ly-do', 'Về lại thực đơn mẫu');
    await page.click(`[data-lay-lai="${T6}"]`);
    const tOk = await choToast(page, /đã gửi điều chỉnh/);
    check('có lý do: lấy lại thứ Sáu, đã gửi điều chỉnh cho phụ huynh', /Đã lấy lại theo thực đơn mẫu 1 ngày — đã gửi điều chỉnh cho phụ huynh/.test(tOk), tOk);
    await page.waitForFunction(() => document.querySelectorAll('.mn-khac-mau [data-lay-lai]').length === 2, null, { timeout: 8000 }).catch(() => {});
    await page.fill('#td-ly-do', 'Về lại thực đơn mẫu');
    await page.click('#td-lay-lai-tuan');
    const tTuan = await choToast(page, /2 ngày/);
    check('nút cả tuần: lấy lại hai ngày còn lại', /Đã lấy lại theo thực đơn mẫu 2 ngày/.test(tTuan), tTuan);
    await page.waitForFunction(() => !document.querySelector('.mn-khac-mau') && !document.getElementById('td-lay-lai-tuan'), null, { timeout: 8000 }).catch(() => {});
    check('…hết ngày khác mẫu, hết nút cả tuần', await page.locator('.mn-khac-mau').count() === 0 && await page.locator('#td-lay-lai-tuan').count() === 0);
    await ctx.close();
  }

  const tinT6 = doc("SELECT body FROM notifications WHERE title = 'Thực đơn thứ Sáu 11/12 được điều chỉnh'")[0];
  check('tin thứ Sáu chỉ nêu món đổi (mục 3): "Bữa trưa: <món cũ> → Cá hồi sốt cam", không nhắc bữa giữ nguyên',
    tinT6 && tinT6.body.includes(`Bữa trưa: ${monBiThay} → Cá hồi sốt cam.`) && !/Bữa sáng|Bữa sữa chiều|Cơm trắng/.test(tinT6.body), tinT6);

  // =========================================================================
  console.log('\n[3] Gia đình 390px: đang xem thứ Ba, chạm tin điều chỉnh thứ Sáu → mở thứ Sáu');
  {
    const { ctx, page } = await moTrang(390);
    await dangNhap(page, 'phuhuynh', '123456');
    await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await page.waitForSelector('#menu-ngay-seg [data-ngay="2"]', { timeout: 8000 });
    await page.click('#menu-ngay-seg [data-ngay="2"]');
    await page.waitForFunction(() => /Thứ Ba/.test((document.querySelector('#menu-days .card-title') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
    check('đang xem thứ Ba', /Thứ Ba, 08\/12/.test(await page.locator('#menu-days .card-title').first().innerText()));
    await page.goto(BASE + '/#/notifications', { waitUntil: 'networkidle' });
    const dong = page.locator('.list-row', { hasText: 'Thực đơn thứ Sáu 11/12 được điều chỉnh' }).first();
    await dong.waitFor({ timeout: 8000 });
    await dong.click();
    await page.waitForFunction(() => location.hash === '#/menu'
      && /11\/12/.test((document.querySelector('#menu-days .card-title') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
    check('chạm tin → màn Thực đơn mở đúng thứ Sáu 11/12', /Thứ Sáu, 11\/12/.test(await page.locator('#menu-days .card-title').first().innerText()),
      await page.locator('#menu-days').innerText());
    check('…nút T6 đang chọn (ngày đang xem dở không thắng liên kết)',
      (await page.locator('#menu-ngay-seg button.active').innerText()).trim() === 'T6');
    const dc = await page.locator('.mn-dieu-chinh').innerText();
    check('…dòng "Đã điều chỉnh" chỉ nêu món đổi, kèm lý do',
      dc.includes(`Đã điều chỉnh: Bữa trưa: ${monBiThay} → Cá hồi sốt cam, vì Về lại thực đơn mẫu`) && !/Cơm trắng|Bữa sáng/.test(dc), dc);
    const t = await khongTranNgang(page);
    check('390px: không cuộn ngang', t.ok, t);
    await page.evaluate((h) => { location.hash = h; }, `#/menu/tuan/${A}`);
    await page.waitForFunction(() => location.hash === '#/menu' && document.querySelector('#menu-days .card'), null, { timeout: 8000 }).catch(() => {});
    check('tin cũ (liên kết tuần) vẫn mở được thực đơn tuần này', await page.locator('#menu-days .card').count() >= 1);
    await page.evaluate(() => { location.hash = '#/menu/ngay/2026-12-30'; });
    await page.waitForFunction(() => location.hash === '#/menu' && document.querySelector('#menu-days .card'), null, { timeout: 8000 }).catch(() => {});
    check('liên kết tới ngày ngoài tuần gia đình được xem: mở tuần đang xem, không lỗi',
      /07\/12/.test(await page.locator('#mn-ten-tuan').innerText()) && await page.locator('#menu-days .card').count() >= 1);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] Cô: liên kết tới một ngày tuần sau mở đúng tuần sau, đúng ngày');
  {
    const { ctx, page } = await moTrang(390);
    await dangNhap(page, 'giaovien', '123456');
    await page.goto(BASE + `/#/menu/ngay/${congNgay(B, 3)}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => /17\/12/.test((document.querySelector('#menu-days .card-title') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
    check('cô: mở thứ Năm 17/12 (tuần sau), nút "Tuần sau" đang chọn',
      /Thứ Năm, 17\/12/.test(await page.locator('#menu-days .card-title').first().innerText())
      && /Tuần sau/.test(await page.locator('#menu-seg button.active').innerText()), await page.locator('#menu-days').innerText());
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[5] Văn phòng trường 1280px: bản dùng chung chưa công bố, cơ sở 2 đã công bố đang ăn theo nó → có ô lý do');
  {
    const qt = (await taoLogin(req)('td0212g_qt', mkQt)).cookie;
    const dong = await req('PUT', '/api/menu/tuan', { cookie: qt, body: { ngay: [{ date: B, meals: bua5('chung', 0) }] } });
    const cb = await req('POST', '/api/menu/cong-bo', { cookie: qt, body: { campusId: 'cs2', tuan: B } });
    check('bối cảnh: bản dùng chung có dòng thứ Hai 14/12, cơ sở 2 công bố tuần ấy', dong.status === 200 && cb.status === 200, [dong.data, cb.data]);
    const { ctx, page } = await moTrang(1280);
    await dangNhap(page, 'td0212g_qt', mkQt);
    await moTuan(page, true);
    const nhan = await page.locator('label[for="td-ly-do"]').allInnerTexts();
    check('tuần sau của bản dùng chung: có ô lý do, nói rõ khi nào cần',
      nhan.length === 1 && /cơ sở đã công bố/.test(nhan[0]), nhan);
    check('…vẫn còn nút "Lưu" (bản dùng chung chưa công bố)', await page.locator('#td-luu-tuan').count() === 1);
    await ctx.close();
  }

  check('không có lỗi JavaScript nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  dung();
  donThuMucTam(DIR);
}
tongKet();

function congNgay(s, n) { return new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10); }
