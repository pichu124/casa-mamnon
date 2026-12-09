// Bài giao diện CÔNG BỐ THỰC ĐƠN THEO LỊCH (Đ268, chủ dự án duyệt 02/12), trên
// máy tính 1280px VÀ điện thoại 390px.
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/thuc-don-cong-bo-giao-dien.test.mjs
//
//   • Văn phòng cơ sở 1, tuần sau chưa công bố: dòng trạng thái "app sẽ tự công
//     bố lúc 17:30 thứ Sáu", ba nút Lưu / Lưu và hẹn công bố… / Lưu và công bố
//     ngay — không còn "Lưu và gửi cho phụ huynh". Hẹn giờ, rồi công bố ngay.
//   • Tuần đã công bố: chỉ một nút "Lưu và gửi điều chỉnh cho phụ huynh" + ô lý do
//     bắt buộc; lưu xong hiện "Lịch sử điều chỉnh". Đường nạp Excel của máy chủ
//     cũng hỏi lý do (thẻ Excel theo tuần đã bỏ khỏi màn — Đ281).
//   • Gia đình: không nút chuyển tuần, thấy dòng "Đã điều chỉnh: …, vì …".
//   • Cô: vẫn chuyển tuần được, cũng thấy dòng điều chỉnh.
//   • Không lỗi JS, không cuộn ngang ở 390px.
//
// Máy chủ chạy ĐỒNG HỒ THỬ thứ Tư 09/12/2026 10:00; trình duyệt cùng giờ
// (đồng hồ giả của Playwright).
import { chromium } from 'playwright';
import path from 'path';
import { createRequire } from 'module';
import Database from 'better-sqlite3';
import {
  GOC, dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, datChucVu, khoaVaoCoSo, daDoiMatKhau,
  taoBoDem, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const GIO_THU = '2026-12-09T10:00';
const A = '2026-12-07';   // tuần này (đã công bố — chuyển đổi lúc cập nhật)
const B = '2026-12-14';   // tuần sau (chưa công bố)
process.env.CASA_GIO_THU = GIO_THU;

const DIR = thuMucTam('thuc-don-cong-bo-giao-dien');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(B);
  c.close();
}
const mkVp = taoQuanTri(DIR, 'Văn Phòng Cơ Sở 1', 'tdcbg_vp');
datChucVu(DIR, 'tdcbg_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'tdcbg_vp', 'cs1');
daDoiMatKhau(DIR, 'tdcbg_vp');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };
const soTinThucDon = () => doc("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%'")[0].n;

const { BASE, dung } = await dungMayChu({ port: Number(process.env.TEST_PORT || 9540), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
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
const nutLuu = (page) => page.locator('.mn-nut-luu button').allInnerTexts().then(ds => ds.map(x => x.trim()));
const trangThai = (page) => page.locator('#mn-trang-thai-cong-bo').innerText();
async function moTuan(page, tuanSau) {
  await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
  await page.waitForSelector('#menu-seg', { timeout: 8000 });
  await page.click(`#menu-seg button:nth-child(${tuanSau ? 2 : 1})`);
  await page.waitForFunction((t2) => (document.getElementById('mn-ten-tuan') || {}).textContent
    && document.querySelector('#mn-trang-thai-cong-bo') && document.getElementById('mn-ten-tuan').textContent.includes(t2), tuanSau ? '14/12' : '07/12', { timeout: 8000 });
}

try {
  // =========================================================================
  console.log('\n[1] Văn phòng, tuần sau chưa công bố (1280px)');
  const { ctx, page } = await moTrang(1280);
  await dangNhap(page, 'tdcbg_vp', mkVp);
  await moTuan(page, true);
  check('trạng thái: chưa công bố, app sẽ tự công bố lúc 17:30 thứ Sáu 11/12',
    /Chưa công bố — app sẽ tự công bố lúc 17:30 thứ Sáu 11\/12/.test(await trangThai(page)), await trangThai(page));
  check('ba nút: Lưu | Lưu và hẹn công bố… | Lưu và công bố ngay',
    (await nutLuu(page)).join('|') === 'Lưu|Lưu và hẹn công bố…|Lưu và công bố ngay', await nutLuu(page));
  check('không còn "Lưu và gửi cho phụ huynh"', !/Lưu và gửi cho phụ huynh/.test(await page.locator('#view').innerText()));

  await page.fill('#tt-mon-0-2', 'Cơm trắng\nGà kho gừng');
  await page.click('#td-luu-hen');
  await page.waitForSelector('#td-hen-ngay', { timeout: 5000 });
  check('hẹn giờ: mặc định 17:30 thứ Sáu trước tuần đó',
    await page.inputValue('#td-hen-ngay') === '2026-12-11' && await page.inputValue('#td-hen-gio') === '17:30',
    [await page.inputValue('#td-hen-ngay'), await page.inputValue('#td-hen-gio')]);
  await page.fill('#td-hen-gio', '16:00');
  const truocHen = soTinThucDon();
  await page.click('#td-hen-luu');
  const tHen = await choToast(page, /Đã hẹn công bố/);
  check('lưu và hẹn: báo "Đã hẹn công bố lúc 16:00 …"', /Đã hẹn công bố lúc 16:00 thứ Sáu 11\/12/.test(tHen), tHen);
  await page.waitForFunction(() => /Đã hẹn công bố lúc/.test((document.getElementById('mn-trang-thai-cong-bo') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  check('trạng thái: đã hẹn công bố lúc 16:00 thứ Sáu 11/12', /đã hẹn công bố lúc 16:00 thứ Sáu 11\/12/.test(await trangThai(page)), await trangThai(page));
  check('…chưa gửi tin nào cho gia đình', soTinThucDon() === truocHen, [truocHen, soTinThucDon()]);

  await page.click('#td-luu-cong-bo');
  const tCb = await choToast(page, /Đã công bố cho phụ huynh/);
  check('"Lưu và công bố ngay": báo đã công bố', /Đã công bố cho phụ huynh/.test(tCb), tCb);
  await page.waitForSelector('#td-luu-dieu-chinh', { timeout: 8000 });
  check('trạng thái: đã công bố cho phụ huynh lúc 10:00', /Đã công bố cho phụ huynh lúc 10:00 thứ Tư 09\/12/.test(await trangThai(page)), await trangThai(page));
  check('…gia đình đã được báo', soTinThucDon() > truocHen);

  // =========================================================================
  console.log('\n[2] Tuần đã công bố: một nút, lý do bắt buộc, lịch sử điều chỉnh');
  await moTuan(page, false);
  check('tuần này (đã công bố): chỉ "Lưu và gửi điều chỉnh cho phụ huynh", không còn "Lưu" im lặng',
    (await nutLuu(page)).join('|') === 'Lưu và gửi điều chỉnh cho phụ huynh', await nutLuu(page));
  check('có ô "Lý do điều chỉnh"', await page.locator('#td-ly-do').count() === 1);
  // Thứ Tư (hôm nay) là ô thứ ba của lưới; bữa trưa là bữa thứ ba.
  await page.fill('#tt-mon-2-2', 'Bún gà Hà Nội\nCanh rau');
  const truocDc = soTinThucDon();
  await page.click('#td-luu-dieu-chinh');
  const tThieu = await choToast(page, /ghi lý do/);
  check('bấm khi chưa ghi lý do: nhắc ghi lý do, không gửi', /ghi lý do điều chỉnh/.test(tThieu) && soTinThucDon() === truocDc, tThieu);
  await page.fill('#td-ly-do', 'Nhà cung cấp hết cá');
  await page.click('#td-luu-dieu-chinh');
  const tDc = await choToast(page, /Đã gửi điều chỉnh/);
  check('có lý do: lưu và gửi điều chỉnh cho phụ huynh', /Đã gửi điều chỉnh cho phụ huynh/.test(tDc), tDc);
  await page.waitForSelector('#mn-lich-su-the', { timeout: 8000 });
  const ls = await page.locator('#mn-lich-su-the').innerText();
  check('"Lịch sử điều chỉnh": ngày, người sửa, bữa cũ → mới, lý do',
    /Lịch sử điều chỉnh/.test(ls) && /09\/12/.test(ls) && /Văn Phòng Cơ Sở 1/.test(ls) && /Bữa trưa: .+ → Bún gà Hà Nội, Canh rau/.test(ls)
    && /Lý do: Nhà cung cấp hết cá/.test(ls), ls);
  check('…gia đình nhận tin điều chỉnh', soTinThucDon() > truocDc);

  // Thẻ Excel theo tuần đã bỏ khỏi màn (phản hồi 09/12, Đ281); đường nạp Excel
  // của máy chủ vẫn giữ nguyên và vẫn hỏi lý do cho tuần đã công bố.
  check('thẻ tuần không còn thẻ "Thực đơn bằng tệp Excel" (Đ281)',
    await page.locator('#mn-xl-file, #mn-xl-tai').count() === 0 && !/Thực đơn bằng tệp Excel/.test(await page.locator('#view').innerText()));
  const cookie = (await ctx.cookies()).map(c => `${c.name}=${c.value}`).join('; ');
  const tai = await fetch(`${BASE}/api/menu/mau-excel?tuan=${A}&campusId=cs1`, { headers: { Cookie: cookie } });
  const bang = xlsx.doc(Buffer.from(await tai.arrayBuffer()));
  const trang = bang.find(b => b.ten === 'Thực đơn');
  const iTrua = trang.hang.findIndex(h => /^Bữa trưa/.test(String((h || [])[0] || '')));
  trang.hang[iTrua][5] = 'Phở bò Excel';
  const tep = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${
    Buffer.from(xlsx.ghi([{ ten: 'Thực đơn', dongTieuDe: true, hang: trang.hang }])).toString('base64')}`;
  const napXl = (than) => fetch(`${BASE}/api/menu/nap-excel`, {
    method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ tep, campusId: 'cs1', tuan: A, ...than }) }).then(async r => ({ status: r.status, data: await r.json() }));
  const xemXl = await napXl({});
  check('nạp Excel tuần đã công bố (đường máy chủ): xem trước báo cần lý do', xemXl.status === 200 && xemXl.data.canLyDo === true, xemXl.data);
  const thieuXl = await napXl({ luu: true });
  check('…lưu không lý do bị từ chối', thieuXl.status === 400 && /lý do/.test(thieuXl.data.error || ''), thieuXl.data);
  const coXl = await napXl({ luu: true, lyDo: 'Bếp gửi bảng mới' });
  check('…có lý do: lưu được, đã gửi điều chỉnh', coXl.status === 200 && !!coXl.data.dieuChinh, coXl.data);
  await ctx.close();

  // =========================================================================
  console.log('\n[3] Văn phòng ở 390px: thẻ tuần không cuộn ngang');
  {
    const { ctx: c2, page: p2 } = await moTrang(390);
    await dangNhap(p2, 'tdcbg_vp', mkVp);
    await moTuan(p2, true);
    const t = await khongTranNgang(p2);
    check('tuần đã công bố (390px): không cuộn ngang', t.ok, t);
    await moTuan(p2, false);
    const t2 = await khongTranNgang(p2);
    check('tuần có lịch sử điều chỉnh (390px): không cuộn ngang', t2.ok && await p2.locator('#mn-lich-su-the').count() === 1, t2);
    await c2.close();
  }

  // =========================================================================
  console.log('\n[4] Gia đình (390px và 1280px): một tuần, không nút chuyển tuần, thấy dòng điều chỉnh');
  for (const rong of [390, 1280]) {
    const { ctx: c3, page: p3 } = await moTrang(rong);
    await dangNhap(p3, 'phuhuynh', '123456');
    await p3.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await p3.waitForSelector('#menu-days .card, #menu-days .empty-state', { timeout: 8000 });
    check(`${rong}px: không có nút "Tuần này / Tuần sau"`, await p3.locator('#menu-seg').count() === 0);
    check(`${rong}px: ghi rõ tuần đang xem (tuần này)`, /07\/12/.test(await p3.locator('#mn-ten-tuan').innerText()));
    const the = await p3.locator('#menu-days').innerText();
    check(`${rong}px: hôm nay có dòng "Đã điều chỉnh: Bữa trưa: … → Bún gà Hà Nội, Canh rau, vì Nhà cung cấp hết cá"`,
      /Đã điều chỉnh: Bữa trưa: .+ → Bún gà Hà Nội, Canh rau, vì Nhà cung cấp hết cá/.test(the), the);
    const mau = await p3.locator('.mn-dieu-chinh').first().evaluate(e => getComputedStyle(e).color);
    check(`${rong}px: dòng điều chỉnh màu trung tính (không đỏ)`, !/rgb\((2[0-9]{2}), ([0-9]{1,2}), ([0-9]{1,2})\)/.test(mau), mau);
    const t = await khongTranNgang(p3);
    check(`${rong}px: không cuộn ngang`, t.ok, t);
    await c3.close();
  }

  // =========================================================================
  console.log('\n[5] Cô: vẫn chuyển tuần, cũng thấy dòng điều chỉnh');
  {
    const { ctx: c4, page: p4 } = await moTrang(390);
    await dangNhap(p4, 'giaovien', '123456');
    await p4.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
    await p4.waitForSelector('#menu-days .card', { timeout: 8000 });
    check('cô có nút "Tuần này / Tuần sau"', await p4.locator('#menu-seg button').count() === 2);
    check('cô thấy dòng điều chỉnh', /Đã điều chỉnh: .*vì Nhà cung cấp hết cá/.test(await p4.locator('#menu-days').innerText()));
    await c4.close();
  }

  check('không có lỗi JavaScript nào', loiJs.length === 0, loiJs);
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  await browser.close();
  dung();
  donThuMucTam(DIR);
}
tongKet();
