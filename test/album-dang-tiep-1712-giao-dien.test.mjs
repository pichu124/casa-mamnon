// Bài canh trên trình duyệt thật — ĐĂNG ALBUM NHIỀU LÔ BỊ LỖI GIỮA CHỪNG
// (Đ289 lien-lac-4).
//
// Chạy bằng:  node test/album-dang-tiep-1712-giao-dien.test.mjs
//
// Màn hình gửi ảnh theo từng lô: lô đầu tạo album (POST /api/albums), các lô
// sau thêm vào album đó. Trước bản vá, lô giữa chừng hỏng (rớt 4G, quá 60 ảnh)
// thì nút trở về "Đăng album" mà màn hình quên album vừa tạo: bấm lại là
// sinh album thứ hai cùng tên, mọi gia đình trong nhóm thấy hai album trùng và
// nhận thông báo hai lần. Đường "Thêm ảnh" thì gửi lại cả lô đã lên, ảnh trùng.
//
// Bài này đi đúng như cô:
//   [1] chọn 7 ảnh (3 lô), lô thứ hai rớt mạng, bấm lại → vẫn MỘT album, đủ 7 ảnh;
//   [2] chọn 61 ảnh → báo ngay quá 60, không gửi lô nào, không có album nào;
//   [3] thêm 7 ảnh vào album có sẵn, lô thứ hai rớt mạng, bấm lại → không trùng ảnh;
//   [4] album đã có 58 ảnh, thêm 3 → báo ngay, không gửi gì.
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('album-dang-tiep-1712-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['album']);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8421), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

// Ảnh JPEG thật 2x2 pixel, ghi ra nhiều tệp để chọn qua ô chọn tệp như cô.
const JPEG_B64 = '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APn+iiiv/9k=';
const tepAnh = (n) => Array.from({ length: n }, (_, i) => {
  const p = path.join(DIR, `anh-${n}-${i + 1}.jpg`);
  fs.writeFileSync(p, Buffer.from(JPEG_B64, 'base64'));
  return p;
});
const anhApi = (n) => Array.from({ length: n }, () => ({ dataUrl: `data:image/jpeg;base64,${JPEG_B64}` }));

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));
page.on('dialog', d => d.accept());

// Đếm mọi lượt gửi ảnh, và làm rớt mạng đúng một lượt khi được bảo.
let luotTao = 0;
let luotThem = 0;
let rotLuotThemThu = 0;   // 0 = không làm rớt
await page.route('**/api/albums**', async (route) => {
  const r = route.request();
  if (r.method() === 'POST' && /\/api\/albums$/.test(new URL(r.url()).pathname)) luotTao++;
  if (r.method() === 'POST' && /\/api\/albums\/[^/]+\/photos$/.test(new URL(r.url()).pathname)) {
    luotThem++;
    if (rotLuotThemThu && luotThem === rotLuotThemThu) { rotLuotThemThu = 0; return route.abort('internetdisconnected'); }
  }
  return route.continue();
});
const datLaiDem = () => { luotTao = 0; luotThem = 0; };

async function dangNhap(u, p) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { App.logout(); } catch (_) {} });
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForTimeout(1200);
}
const moMan = async (hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
};
const loiBao = () => page.locator('#toast-zone').innerText().catch(() => '');
const xoaLoiBao = () => page.evaluate(() => { const z = document.getElementById('toast-zone'); if (z) z.innerHTML = ''; });
const chuNut = () => page.locator('#al-submit').innerText().catch(() => '');
const choXongChon = async (n) => {
  await page.waitForFunction((n) => App.views.albums._pending.length === n, n, { timeout: 20000 });
  await page.waitForTimeout(300);
};

try {
  const GV = (await login('giaovien', '123456')).cookie;
  check('đối chứng — đăng nhập được cô nhóm c1', !!GV);
  const albumTheoTen = async (ten) => {
    const ds = await req('GET', '/api/albums', { cookie: GV });
    return (ds.data || []).filter(a => a.title === ten);
  };

  await dangNhap('giaovien', '123456');

  // =========================================================================
  console.log('\n[1] Tạo album 7 ảnh, lô thứ hai rớt mạng, cô bấm lại');
  const TEN1 = 'Buổi dã ngoại Thảo Cầm Viên';
  await moMan('#/albums');
  await page.click('#btn-new-album');
  await page.waitForSelector('#al-title');
  await page.fill('#al-title', TEN1);
  await page.setInputFiles('#al-file', tepAnh(7));
  await choXongChon(7);
  datLaiDem();
  rotLuotThemThu = 1;   // lượt /photos đầu tiên = lô thứ hai của album
  await xoaLoiBao();
  await page.click('#al-submit');
  await page.waitForTimeout(2500);
  const bao1 = await loiBao();
  check('lỗi giữa chừng: lời báo nói album đã tạo với 3 ảnh và chỉ cách đăng tiếp',
    bao1.includes('Album đã tạo với 3 ảnh') && bao1.includes('Đăng tiếp'), bao1);
  check('nút đổi thành "Đăng tiếp"', (await chuNut()).includes('Đăng tiếp'), await chuNut());
  check('tên album đã chốt cùng album nên khoá lại, không cho sửa tưởng là sửa được',
    await page.locator('#al-title').isDisabled());
  check('hộp soạn chỉ còn 4 ảnh chưa lên',
    await page.evaluate(() => App.views.albums._pending.length) === 4);
  check('sau lần bấm đầu có đúng một album trên máy chủ, 3 ảnh',
    (await albumTheoTen(TEN1)).map(a => a.photoCount).join() === '3', await albumTheoTen(TEN1));

  datLaiDem();
  await xoaLoiBao();
  await page.click('#al-submit');
  await page.waitForTimeout(2500);
  check('bấm lại KHÔNG gọi tạo album lần nữa', luotTao === 0, luotTao);
  check('bấm lại chỉ gửi 2 lô còn thiếu (3 + 1 ảnh)', luotThem === 2, luotThem);
  const ds1 = await albumTheoTen(TEN1);
  check('vẫn chỉ MỘT album cùng tên, đủ 7 ảnh', ds1.length === 1 && ds1[0].photoCount === 7, ds1);
  check('đăng tiếp xong thì chuyển sang album đó',
    ds1.length === 1 && page.url().endsWith(`#/albums/${ds1[0].id}`), page.url());
  check('lời báo cuối nói đủ 7 ảnh', (await loiBao()).includes('7 ảnh'), await loiBao());

  // =========================================================================
  console.log('\n[2] Chọn 61 ảnh: báo ngay, không gửi lô nào');
  const TEN2 = 'Tiệc sinh nhật tháng Mười Hai';
  await moMan('#/albums');
  await page.click('#btn-new-album');
  await page.waitForSelector('#al-title');
  await page.fill('#al-title', TEN2);
  await page.setInputFiles('#al-file', tepAnh(61));
  await choXongChon(61);
  datLaiDem();
  await xoaLoiBao();
  await page.click('#al-submit');
  await page.waitForTimeout(1500);
  const bao2 = await loiBao();
  check('báo ngay quá 60 ảnh, nói rõ cần bỏ bớt 1', bao2.includes('60') && bao2.includes('bỏ bớt 1'), bao2);
  check('không gửi lượt nào lên máy chủ', luotTao === 0 && luotThem === 0, { luotTao, luotThem });
  check('không có album nào được tạo', (await albumTheoTen(TEN2)).length === 0);
  check('hộp soạn còn nguyên 61 ảnh để cô bỏ bớt',
    await page.evaluate(() => App.views.albums._pending.length) === 61);

  // =========================================================================
  console.log('\n[3] Thêm 7 ảnh vào album có sẵn, lô thứ hai rớt mạng, cô bấm lại');
  const TEN3 = 'Bé tập thể dục buổi sáng';
  const al3 = await req('POST', '/api/albums', { cookie: GV, body: { title: TEN3, classId: 'c1', photos: anhApi(1) } });
  check('đối chứng — tạo album có sẵn 1 ảnh', al3.status === 201, al3.data);
  await moMan(`#/albums/${al3.data.id}`);
  await page.click('#btn-add-photo');
  await page.waitForSelector('#al-file', { state: 'attached' });
  await page.setInputFiles('#al-file', tepAnh(7));
  await choXongChon(7);
  datLaiDem();
  rotLuotThemThu = 2;
  await xoaLoiBao();
  await page.click('#al-submit');
  await page.waitForTimeout(2500);
  const bao3 = await loiBao();
  check('lỗi giữa chừng: lời báo nói đã thêm 3 ảnh và chỉ cách tải tiếp',
    bao3.includes('Đã thêm 3 ảnh') && bao3.includes('Tải tiếp'), bao3);
  check('nút đổi thành "Tải tiếp"', (await chuNut()).includes('Tải tiếp'), await chuNut());
  datLaiDem();
  await page.click('#al-submit');
  await page.waitForTimeout(2500);
  check('bấm lại chỉ gửi 2 lô còn thiếu', luotThem === 2, luotThem);
  const ds3 = await albumTheoTen(TEN3);
  check('album có đúng 1 + 7 = 8 ảnh, không trùng', ds3.length === 1 && ds3[0].photoCount === 8, ds3);

  // =========================================================================
  console.log('\n[4] Album đã có 58 ảnh, cô thêm 3: báo ngay, không gửi gì');
  const TEN4 = 'Ngày hội trăng rằm';
  const al4 = await req('POST', '/api/albums', { cookie: GV, body: { title: TEN4, classId: 'c1', photos: anhApi(58) } });
  check('đối chứng — tạo album có sẵn 58 ảnh', al4.status === 201, al4.data);
  await moMan(`#/albums/${al4.data.id}`);
  await page.click('#btn-add-photo');
  await page.waitForSelector('#al-file', { state: 'attached' });
  await page.setInputFiles('#al-file', tepAnh(3));
  await choXongChon(3);
  datLaiDem();
  await xoaLoiBao();
  await page.click('#al-submit');
  await page.waitForTimeout(1500);
  const bao4 = await loiBao();
  check('báo ngay album chỉ còn chỗ cho 2 ảnh', bao4.includes('60') && bao4.includes('2'), bao4);
  check('không gửi lượt nào lên máy chủ', luotThem === 0, luotThem);
  check('album vẫn 58 ảnh', (await albumTheoTen(TEN4))[0]?.photoCount === 58);

  const man = fs.readFileSync(path.join(GOC, 'public/js/views/albums.js'), 'utf8');
  const mayChu = fs.readFileSync(path.join(GOC, 'routes/albums.js'), 'utf8');
  const tranMan = (man.match(/TOI_DA_ANH:\s*(\d+)/) || [])[1];
  const tranMayChu = (mayChu.match(/MAX_PHOTOS_PER_ALBUM\s*=\s*(\d+)/) || [])[1];
  check('trần số ảnh của màn hình khớp trần của máy chủ', tranMan && tranMan === tranMayChu, { tranMan, tranMayChu });
  check('không có lỗi JS trên trang', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
