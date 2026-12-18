// Kiểm thử giao diện: bật/tắt tính năng trong trang quản trị có ăn ngay ra màn hình chính không.
//
// Cần trình duyệt Playwright. Chạy bằng:  npm run test:giao-dien
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { dungMayChu, thuMucTam, sinhDuLieu, taoQuanTri, CHROMIUM, tatBannerMoiCai } from './_chung.mjs';

const DIR = thuMucTam('tinh-nang-giao-dien');
sinhDuLieu(DIR);
const mkTam = taoQuanTri(DIR, 'Hieu Truong', 'htruong');
// Tài khoản quản trị THỨ HAI, để thử màn gán chức vụ: không ai tự đổi chức vụ
// của chính mình được, nên một tài khoản thì không có gì để bấm.
taoQuanTri(DIR, 'Chi Ke Toan', 'ketoan2');
const { BASE } = await dungMayChu({ port: Number(process.env.TEST_PORT || 3900), dir: DIR });

let pass = 0, fail = 0; const failures = [];
const check = (n, c, x) => {
  if (c) { pass++; console.log('  ✓ ' + n); }
  else { fail++; failures.push(`${n} ${x !== undefined ? JSON.stringify(x).slice(0, 250) : ''}`); console.log('  ✗ ' + n, x ?? ''); }
};

const dnApi = async (u, p) => {
  const r = await fetch(BASE + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p }) });
  return r.headers.get('set-cookie')?.split(';')[0];
};
const ck = await dnApi('htruong', mkTam);
await fetch(BASE + '/api/auth/set-new-password', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify({ newPassword: 'quantri2026' }) });
const SHOT = path.join(thuMucTam('tinh-nang-anh-chup'), '/');
fs.mkdirSync(SHOT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }));
const page = await ctx.newPage();
const loi = [];
page.on('pageerror', e => loi.push(e.message));
// Đ289 (vai-quan-ly-5): tắt một phân hệ nay hỏi lại trước. Bài này đi luồng
// "đã quyết tắt" nên đồng ý; luồng bấm Hủy nằm ở
// tinh-nang-hoi-truoc-khi-tat-1712-giao-dien.test.mjs.
page.on('dialog', d => d.accept().catch(() => {}));

async function dangNhap(u, p) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 8000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 8000 });
}
const moTabTinhNang = async () => {
  await page.goto(BASE + '/#/admin', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.locator('.admin-tabs button, .tabs button, button', { hasText: 'Tính năng' }).first().click();
  await page.waitForTimeout(900);
};
const nutCua = (ten) => page.locator('.list-row', { hasText: ten }).first().locator('button');

console.log('\n[1] Quản trị: tab Tính năng');
await dangNhap('htruong', 'quantri2026');
await moTabTinhNang();
const soHang = await page.locator('.list-row').count();
check('liệt kê đủ các phân hệ', soHang >= 15, soHang);
const tieuDe = (await page.locator('.card-title').allTextContents()).join(' | ');
check('chia nhóm rõ ràng cho người không rành máy tính', /màn hình chính/i.test(tieuDe) && /cắm thêm/i.test(tieuDe), tieuDe);
check('phân hệ lõi hiện "Luôn bật", không có nút tắt',
  await page.locator('.list-row', { hasText: 'Hồ sơ của bé' }).first().locator('text=Luôn bật').count() > 0);
await page.screenshot({ path: SHOT + '01-tab-tinhnang.png', fullPage: true });

console.log('\n[2] Tắt một tính năng → biến mất khỏi màn hình chính');
const truoc = await page.evaluate(() => App.state.modules.length);
check('nút của Thực đơn đang ở trạng thái bật', (await nutCua('Thực đơn').innerText()).includes('Đang bật'));
await nutCua('Thực đơn').click();
await page.waitForTimeout(1500);
const sau = await page.evaluate(() => App.state.modules.length);
check('danh sách phân hệ giảm đi 1 ngay lập tức', sau === truoc - 1, `${truoc} → ${sau}`);
await moTabTinhNang();
check('nút đổi sang "Đang tắt"', (await nutCua('Thực đơn').innerText()).includes('Đang tắt'));
await page.screenshot({ path: SHOT + '02-da-tat.png', fullPage: true });

await page.goto(BASE + '/#/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const nhan = await page.locator('.tile-label').allTextContents();
check('biểu tượng Thực đơn biến khỏi màn hình chính', !nhan.includes('Thực đơn'), nhan);
// Dùng Sức khỏe thay Nhận xét: Nhận xét nay tắt sẵn (A2) nên biểu tượng của nó
// vốn đã không có trên màn hình chính — hỏi nó ở đây là hỏi nhầm.
check('các biểu tượng khác vẫn còn nguyên', nhan.includes('Điểm danh') && nhan.includes('Sức khỏe'), nhan);
await page.screenshot({ path: SHOT + '03-trangchu-thieu-thucdon.png', fullPage: true });

console.log('\n[3] Vào thẳng đường dẫn đã tắt');
await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const noiDung = await page.locator('#view').innerText();
check('báo rõ nhà trường đã tắt thay vì màn hình trắng', /tắt/i.test(noiDung), noiDung.slice(0, 150));
await page.screenshot({ path: SHOT + '04-vao-thang-duong-dan-tat.png', fullPage: true });

console.log('\n[4] Phụ huynh cũng không thấy');
await page.evaluate(() => App.logout());
await page.waitForTimeout(600);
await dangNhap('phuhuynh', '123456');
await page.waitForTimeout(700);
const nhanPH = await page.locator('.tile-label').allTextContents();
check('phụ huynh không thấy Thực đơn', !nhanPH.includes('Thực đơn'), nhanPH);
check('phụ huynh vẫn dùng được các phần khác', nhanPH.length >= 10, nhanPH.length);
check('phụ huynh không có mục Quản trị', !nhanPH.includes('Quản trị'), nhanPH);

console.log('\n[5] Bật thêm tính năng chưa từng có (Học phí) → hiện ngay');
await page.evaluate(() => App.logout());
await page.waitForTimeout(600);
await dangNhap('htruong', 'quantri2026');
await moTabTinhNang();
check('phân hệ cắm thêm xuất hiện trong danh sách', await page.locator('.list-row', { hasText: 'Học phí' }).count() > 0);
check('được đánh dấu là "Cắm thêm"',
  await page.locator('.list-row', { hasText: 'Học phí' }).first().locator('text=Cắm thêm').count() > 0);
// ĐI ĐỦ HAI CHIỀU: TẮT rồi BẬT LẠI.
//
// Từ Đ146 chín phân hệ cắm thêm bật sẵn, nên bấm một cái là TẮT chứ không phải
// bật. Bản cũ bấm đúng một lần rồi mong thấy biểu tượng hiện ra — hỏng ngay khi
// mặc định đổi, dù cơ chế không sai gì. Nay bấm hai lần và canh cả hai chiều:
// tắt thì biểu tượng biến mất, bật lại thì hiện lên. Mạnh hơn bản cũ, vì bản cũ
// chưa bao giờ canh vế biến mất của một phân hệ cắm thêm.
await nutCua('Học phí').click();
await page.waitForTimeout(1800);
await page.goto(BASE + '/#/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
const nhanTat = await page.locator('.tile-label').allTextContents();
check('TẮT thì biểu tượng Học phí biến khỏi màn hình chính',
  !nhanTat.includes('Học phí'), nhanTat);

await moTabTinhNang();
await nutCua('Học phí').click();
await page.waitForTimeout(1800);
await page.goto(BASE + '/#/', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
const nhan2 = await page.locator('.tile-label').allTextContents();
check('BẬT LẠI thì biểu tượng Học phí hiện trên màn hình chính', nhan2.includes('Học phí'), nhan2);
await page.screenshot({ path: SHOT + '05-them-hocphi.png', fullPage: true });

await page.locator('.tile', { hasText: 'Học phí' }).first().click();
await page.waitForTimeout(1500);
const manHp = await page.locator('#view').innerText();
check('mở được màn hình của phân hệ mới', /học phí/i.test(manHp), manHp.slice(0, 150));
check('không phải màn hình lỗi', !/có lỗi xảy ra/i.test(manHp), manHp.slice(0, 150));
await page.screenshot({ path: SHOT + '06-man-hinh-hocphi.png', fullPage: true });

console.log('\n[6] Bật lại Thực đơn — dữ liệu cũ còn nguyên');
await moTabTinhNang();
await nutCua('Thực đơn').click();
await page.waitForTimeout(1500);
await page.goto(BASE + '/#/menu', { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
const manTd = await page.locator('#view').innerText();
check('Thực đơn mở lại được ngay', !/tắt|có lỗi xảy ra/i.test(manTd), manTd.slice(0, 150));
check('thực đơn vẫn có nội dung cũ', manTd.length > 60, manTd.length);
await page.screenshot({ path: SHOT + '07-bat-lai-thucdon.png', fullPage: true });

console.log('\n[7] Quản trị: gán chức vụ cho một tài khoản quản trị khác');
// L1/L2: tab Tài khoản dựng lại theo Cơ sở → nhóm lớp; thẻ "Chức vụ của tài
// khoản quản trị" ở tab Cơ sở dời thành ô chọn ngay trên dòng ở thẻ #tk-quan-tri
// của tab Tài khoản. Dòng giờ có thêm ô chọn cơ sở, nên chỉ rõ ô chức vụ
// (`select.tk-chon-cv`). Các khẳng định giữ nguyên.
{
  await page.goto(BASE + '/#/admin/taikhoan', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const the = page.locator('#tk-quan-tri').first();
  check('thẻ Chức vụ hiện ra ngay cả khi trường chưa khai cơ sở nào',
    await the.count() > 0, await page.locator('#view').innerText().then(t => t.slice(0, 200)));
  check('thẻ nói rõ để trống nghĩa là gì',
    /ban giám hiệu/i.test(await the.innerText()), (await the.innerText()).slice(0, 200));

  const dong = the.locator('.list-row', { hasText: 'Chi Ke Toan' }).first();
  check('có dòng của tài khoản quản trị thứ hai', await dong.count() > 0);
  // Đọc `.row-sub`, KHÔNG đọc cả dòng: dòng có ô chọn chức vụ nên chữ của mọi
  // lựa chọn ("Ban giám hiệu", "Kế toán"…) đều nằm trong innerText của nó —
  // đọc cả dòng thì ba phép kiểm dưới luôn đúng, không canh gì cả.
  const phu = async (d) => d.locator('.row-sub').first().innerText();
  check('người chưa khai thì hiện "Ban giám hiệu", không phải một ô trống',
    /Ban giám hiệu/.test(await phu(dong)), await phu(dong));

  await dong.locator('select.tk-chon-cv').selectOption('ketoan');
  await page.waitForTimeout(1500);
  const dong2 = page.locator('#tk-quan-tri .list-row', { hasText: 'Chi Ke Toan' }).first();
  check('gán xong thì dòng đó đổi sang "Kế toán"',
    /Kế toán/.test(await phu(dong2)) && await dong2.locator('select.tk-chon-cv').inputValue() === 'ketoan',
    await phu(dong2));
  check('và nói luôn chức vụ đó mở được những gì',
    /học phí/i.test(await dong2.innerText()), await dong2.innerText());
  await page.screenshot({ path: SHOT + '08-chuc-vu.png', fullPage: true });

  // Gỡ ra là quay về đúng như trước — không có đường một chiều.
  await dong2.locator('select.tk-chon-cv').selectOption('');
  await page.waitForTimeout(1500);
  const dong3 = page.locator('#tk-quan-tri .list-row', { hasText: 'Chi Ke Toan' }).first();
  check('gỡ chức vụ thì quay lại "Ban giám hiệu"',
    /Ban giám hiệu/.test(await phu(dong3)) && !/Kế toán/.test(await phu(dong3)), await phu(dong3));
}

// ===========================================================================
console.log('\n[7] Màn Cài đặt: thẻ thông báo đẩy chỉ mời đúng người (Đ145)');
{
  // Đường đẩy chỉ gửi tin THẬT cho gia đình: `lib/day.js` có đúng một hàm gửi
  // (`guiChoGiaDinhCuaBe`) và nó đọc bảng `student_parents`. Cô bật xong chỉ
  // nhận được đúng cái "Gửi thử" rồi thôi — mà thẻ lại viết "báo khi có tin về
  // con", tức hứa một thứ tài khoản của cô không hề có. Đúng kiểu hứa suông mà
  // bài học Đ14 sinh ra để chặn.
  //
  // Phép kiểm này phải ở trình duyệt: dò mã nguồn chỉ thấy được một dòng `if`,
  // không thấy được cô có nhìn ra cái thẻ hay không.
  await page.evaluate(() => App.logout());
  await page.waitForTimeout(600);
  await dangNhap('giaovien', '123456');
  await page.goto(BASE + '/#/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  // Đ260b/Đ260c (chủ dự án duyệt 25/11): cô có chuông riêng và tin đẩy thật
  // (việc gia đình gửi tới cô, việc văn phòng / quản lý trả về), nên thẻ trở
  // lại màn Cài đặt của cô — vẫn không hứa "tin về con" (phép kiểm bên dưới).
  check('CÔ THẤY thẻ thông báo đẩy', await page.locator('#st-push-card').count() === 1);
  const manCo = await page.locator('#view').innerText();
  check('và màn Cài đặt của cô vẫn dùng được như thường',
    /Cài đặt/.test(manCo) && /Tài khoản/.test(manCo), manCo.slice(0, 160));
  check('không còn câu hứa "tin về con" nào trên màn của cô',
    !/tin về con/.test(manCo), manCo.slice(0, 160));

  await page.evaluate(() => App.logout());
  await page.waitForTimeout(600);
  await dangNhap('phuhuynh', '123456');
  await page.goto(BASE + '/#/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  check('GIA ĐÌNH VẪN THẤY thẻ — người duy nhất nhận được tin thật',
    await page.locator('#st-push-card').count() === 1);
  const manPh = await page.locator('#st-push-card').innerText();
  check('và vẫn được hứa đúng thứ mình sẽ nhận', /tin về con/.test(manPh), manPh.slice(0, 160));
  check('vẫn nói rõ iPhone cần thêm vào màn hình chính', /màn hình chính/.test(manPh), manPh.slice(0, 160));

  await page.evaluate(() => App.logout());
  await page.waitForTimeout(600);
  await dangNhap('htruong', 'quantri2026');
  await page.goto(BASE + '/#/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  check('NHÀ TRƯỜNG vẫn giữ thẻ — "Gửi thử" là cách duy nhất kiểm đường đẩy',
    await page.locator('#st-push-card').count() === 1);
  const manQt = await page.locator('#st-push-card').innerText();
  check('nhưng KHÔNG hứa tin về con với tài khoản nhà trường',
    !/tin về con/.test(manQt), manQt.slice(0, 200));
  // TỪ Đ154 THẺ NÀY HỨA MỘT THỨ CÓ THẬT.
  //
  // Bản Đ145 chỉ giữ thẻ để bấm "Gửi thử" và nói thẳng ra là tài khoản nhà
  // trường không nhận tin tự động — đúng với lúc đó. Nay `lib/bao-nha-truong.js`
  // đẩy tin cho hiệu trưởng và quản lý cơ sở khi cô gửi bản chờ duyệt, nên câu
  // ấy đã sai và phải đổi. Phép kiểm đổi theo, nhưng vẫn canh đúng một điều:
  // thẻ nói ĐÚNG thứ tài khoản này sẽ nhận, không hơn một chữ.
  check('mà hứa đúng thứ tài khoản nhà trường sẽ nhận: việc chờ mình duyệt',
    /chờ mình duyệt/.test(manQt) && /báo cáo học tập/.test(manQt), manQt.slice(0, 200));
  check('và vẫn nói nút "Gửi thử" dùng để kiểm đường thông báo của trường',
    /Gửi thử/.test(manQt) && /đường thông báo/.test(manQt), manQt.slice(0, 200));
  check('KHÔNG còn câu "tài khoản nhà trường thì không" của bản trước',
    !/tài khoản nhà trường thì không/.test(manQt), manQt.slice(0, 200));
}

check('không có lỗi JavaScript trong suốt quá trình', loi.length === 0, loi);

console.log(`\n===== PASS: ${pass}  FAIL: ${fail} =====`);
if (failures.length) console.log(failures.join('\n'));
await browser.close();
process.exit(fail ? 1 : 0);
