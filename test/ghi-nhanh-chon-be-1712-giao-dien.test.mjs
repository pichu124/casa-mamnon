// Bài canh trên trình duyệt thật — HỘP GHI NHANH KHÔNG CHỌN SẴN BÉ NÀO
// (Đ289, lỗi vai-co-giao-3).
//
// Chạy bằng:  node test/ghi-nhanh-chon-be-1712-giao-dien.test.mjs
//
// Ô chọn bé của Ghi nhanh là ô chọn NHIỀU bé (Đ144: bấm thêm là chọn thêm).
// Bản cũ lại chọn sẵn bé đầu danh sách, nên cô chụp bé An, bấm "Nguyễn Bảo
// An" như mọi ô chọn bé khác rồi Lưu — ra HAI bản ghi: một cho An, một cho
// Hoàng Gia Bảo (bé đầu danh sách), cùng ảnh mặt An và cùng câu về An. Đúng
// cái bẫy mà Đ15 đã gỡ ở Hành trình ("ô chọn bé thôi chọn sẵn bé đầu danh
// sách").
//
//   [1] Mở hộp lần đầu: không bé nào được chọn sẵn.
//   [2] Bấm một bé rồi Lưu: đúng MỘT bản ghi, đúng bé đó.
//   [3] Mở lại lần nữa: vẫn không chọn sẵn (kể cả bé vừa ghi). Chưa chọn bé
//       mà bấm Lưu thì nhắc, hộp còn nguyên chữ đã gõ, không ghi gì.
//   [4] Chọn nhiều bé vẫn được (Đ144): hai bé là hai bản ghi.
import fs from 'node:fs';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem,
  batPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ghi-nhanh-chon-be-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['thuchup']);
fs.mkdirSync(DIR, { recursive: true });

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8408), dir: DIR });

const br = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
await tatBannerMoiCai(ctx);
const page = await ctx.newPage();
const ngu = ms => new Promise(r => setTimeout(r, ms));

const nutDaChon = () => page.$$eval('#tc-be button.primary', ns => ns.map(n => n.dataset.id));
const dem = () => page.innerText('#tc-be-dem');
const moHop = async () => {
  await page.evaluate(() => App.views.thuchup.moForm(null));
  await page.waitForSelector('#tc-be button[data-id="s1"]', { timeout: 10000 });
};
const banGhi = () => page.evaluate(async () => (await API.get('/api/thuchup')).ghiNhan
  .map(g => ({ studentId: g.studentId, note: g.note })));

try {
  await page.goto(`${sv.BASE}/`, { waitUntil: 'networkidle' });
  await page.fill('#lg-user', 'giaovien');
  await page.fill('#lg-pass', '123456');
  await page.press('#lg-pass', 'Enter');
  await page.waitForFunction(() => window.App && App.state && App.state.user, null, { timeout: 15000 });
  await ngu(800);
  await page.evaluate(() => { location.hash = '#/thuchup'; });
  await page.waitForSelector('#tc-ghi', { timeout: 10000 });
  await ngu(1200);

  console.log('\n[1] Mở hộp Ghi nhanh lần đầu');
  await moHop();
  const dau = await page.$$eval('#tc-be button', ns => ns.map(n => n.dataset.id));
  check('đối chứng — bé đầu danh sách là Hoàng Gia Bảo (s6), có cả Nguyễn Bảo An (s1)',
    dau[0] === 's6' && dau.includes('s1'), dau);
  check('KHÔNG bé nào được chọn sẵn', (await nutDaChon()).length === 0, await nutDaChon());
  check('dòng nhắc nói chưa chọn bé', /Chưa chọn bé nào/.test(await dem()), await dem());

  console.log('\n[2] Cô bấm "Nguyễn Bảo An" rồi Lưu');
  await page.click('#tc-be button[data-id="s1"]');
  check('chỉ đúng bé An được chọn', JSON.stringify(await nutDaChon()) === '["s1"]', await nutDaChon());
  check('dòng nhắc: đang chọn 1 bé', /Đang chọn 1 bé/.test(await dem()), await dem());
  await page.fill('#tc-note', 'An tự rót nước không làm đổ');
  await page.click('#tc-luu');
  await ngu(2500);
  const sau2 = await banGhi();
  check('ĐÚNG MỘT bản ghi, của bé An', sau2.length === 1 && sau2[0].studentId === 's1', sau2);
  check('bé Hoàng Gia Bảo không nhận bản ghi về bé An', !sau2.some(g => g.studentId === 's6'), sau2);

  console.log('\n[3] Mở lại lần nữa — vẫn không chọn sẵn; chưa chọn bé thì không lưu');
  await moHop();
  check('lần mở sau cũng không chọn sẵn bé nào (kể cả bé vừa ghi)',
    (await nutDaChon()).length === 0, await nutDaChon());
  await page.fill('#tc-note', 'Câu này chưa gắn bé');
  await page.click('#tc-luu');
  await ngu(800);
  const loiNhac = await page.locator('.toast').allInnerTexts().catch(() => []);
  check('nhắc cô chọn bé', loiNhac.some(t => /chọn bé/i.test(t)), loiNhac);
  check('hộp vẫn mở, chữ đã gõ còn nguyên',
    await page.locator('#tc-note').count() === 1
      && await page.inputValue('#tc-note') === 'Câu này chưa gắn bé');
  check('không ghi thêm bản nào', (await banGhi()).length === 1, await banGhi());

  console.log('\n[4] Chọn nhiều bé vẫn được (Đ144)');
  await page.click('#tc-be button[data-id="s1"]');
  await page.click('#tc-be button[data-id="s6"]');
  check('đang chọn 2 bé', /Đang chọn 2 bé/.test(await dem()), await dem());
  await page.click('#tc-luu');
  await ngu(2500);
  const sau4 = (await banGhi()).filter(g => g.note === 'Câu này chưa gắn bé').map(g => g.studentId).sort();
  check('hai bé là hai bản ghi', JSON.stringify(sau4) === '["s1","s6"]', sau4);
} finally {
  await br.close();
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
