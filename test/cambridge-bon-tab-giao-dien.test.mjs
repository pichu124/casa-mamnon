// Bài canh GIAO DIỆN — Cambridge bốn tab (Đ281, góp ý của trường mục 14).
//
// Chạy bằng:  node test/cambridge-bon-tab-giao-dien.test.mjs   (cần Playwright; TEST_PORT tuỳ chọn)
//
// Đi như người thật, trên trình duyệt:
//   - gia đình, cô, Marketing thấy đúng hai tab Letter for Parent, Cambridge
//     Weekly Plan; văn phòng cơ sở thấy thêm Kho mẫu, Lịch dự kiến;
//   - văn phòng nạp tệp Word vào Kho mẫu, sửa một tuần, rồi "Gửi ngay" ở Lịch
//     dự kiến; gia đình đọc bài chép từ mẫu, vẽ theo từng môn;
//   - Home Connection thôi có tab và thôi nhận bài mới, nhưng bài cũ vẫn mở
//     được ở #/cambridge/ket-noi và qua `?loai=ket-noi`.
//
// Lịch block do phân hệ "Kế hoạch của bé" cung cấp; bài này nạp trước một
// nguồn lịch giả vào máy chủ (NODE_OPTIONS --require), không đụng phân hệ ấy.
// Chữ trong tệp Word là chữ tự viết cho bài test.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, datChucVu, khoaVaoCoSo, HOM_NAY, CHROMIUM, tatBannerMoiCai, GOC,
} from './_chung.mjs';

const require = createRequire(import.meta.url);
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell } = require('docx');
const { check, tongKet } = taoBoDem();

const p = (text, opt = {}) => new Paragraph({ ...opt, children: [new TextRun(text)] });
const o = (dong) => new TableCell({ children: (Array.isArray(dong) ? dong : [dong]).map(t => p(t)) });
const hang = (cacO) => new TableRow({ children: cacO.map(o) });
const dongGoi = async (children) => Packer.toBuffer(new Document({ sections: [{ children }] }));

const cong = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const HOM = HOM_NAY();
const T0 = cong(HOM, -((new Date(`${HOM}T00:00:00Z`).getUTCDay() + 6) % 7));
// Block 3 bắt đầu thứ Hai tuần trước: tuần này là Tuần 2, tuần sau là Tuần 3.
const TU_BLOCK = cong(T0, -7);

const weeklyPlan = () => dongGoi([
  p('Cambridge Early Years 2 – Weekly Plan for Families', { heading: HeadingLevel.TITLE }),
  p('Block 3: Rainy days – Week 3', { heading: HeadingLevel.HEADING_1 }),
  new Table({ rows: [
    hang(['', 'Talk Time', 'Number Fun']),
    hang(['Topic', 'Puddles', 'Raindrops']),
    hang(['What We Are Learning', 'We jump over puddles.', `We count raindrops on the window. ${'We count again and again with friends. '.repeat(8)}The end of raindrops.`]),
    hang(['Key Vocabulary', 'puddle, splash', 'one, two, three']),
    hang(['Home Links & Family Activities', ['• Find a puddle on the way home.'], ['• Count cups at dinner.']]),
  ] }),
]);
const letter = () => dongGoi([
  p('Dear parents and carers,'),
  p('Block 3, Week 3'),
  p('Invented welcome paragraph for the test.'),
  p('Mathematics'),
  p('This week we sorted shells by size.'),
  p("You can support your child's learning by:"),
  p('• sorting spoons together.'),
  p('Coming up! Block 3, Week 4'),
  p('Many thanks!'),
]);

const DIR = thuMucTam('cambridge-bon-tab-giao-dien');
sinhDuLieu(DIR);
batPhanHe(DIR, ['cambridge', 'kehoachbe']);
const NGUON_LICH = path.join(DIR, 'nguon-lich.cjs');
// Đăng ký SAU khi máy chủ nạp xong phân hệ (setImmediate chạy khi server.js đã
// chạy hết phần đồng bộ): từ U15 "Kế hoạch của bé" tự đăng ký nguồn thật lúc
// nạp, và nguồn đăng ký sau thắng — nguồn giả phải đến sau mới còn hiệu lực.
fs.writeFileSync(NGUON_LICH, `setImmediate(() => require(${JSON.stringify(path.join(GOC, 'lib', 'lich-block.js'))}).dangKy('kehoachbe', {
  lichNhom: () => [{ soBlock: 3, tuNgay: ${JSON.stringify(TU_BLOCK)}, denNgay: ${JSON.stringify(cong(T0, 40))} }],
  luaCuaBe: () => undefined,
}));\n`);
const mk = {
  qt: taoQuanTri(DIR, 'Hiệu Trưởng BT', 'bt_qt'),
  vp: taoQuanTri(DIR, 'Văn phòng BT', 'bt_vp'),
  mkt: taoQuanTri(DIR, 'Marketing BT', 'bt_mkt'),
};
daDoiMatKhau(DIR, 'bt_qt', 'bt_vp', 'bt_mkt');
datChucVu(DIR, 'bt_qt', 'hieu-truong');
datChucVu(DIR, 'bt_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'bt_vp', 'cs1');
datChucVu(DIR, 'bt_mkt', 'marketing');

const sv = await dungMayChu({
  port: Number(process.env.TEST_PORT || 8363), dir: DIR,
  env: { HEN_GIO_PHUT: '0', NODE_OPTIONS: `--require ${NGUON_LICH}` },
});
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const QT = (await login('bt_qt', mk.qt)).cookie;

// Hai bài dựng sẵn qua API: một Home Connection cũ, một Letter viết tay.
const hc = await req('POST', '/api/cambridge', { cookie: QT, body: {
  loai: 'ket-noi', phamVi: 'truong', tieuDe: 'Home Connection cũ — gấp thuyền giấy', noiDung: 'Cả nhà cùng gấp một chiếc thuyền.' } });
await req('POST', `/api/cambridge/${hc.data?.id}/cong-bo`, { cookie: QT, body: {} });
const tay = await req('POST', '/api/cambridge', { cookie: QT, body: {
  loai: 'thu-phu-huynh', phamVi: 'truong', tieuDe: 'Thư viết tay của văn phòng', noiDung: 'Tuần này các bé tập rửa tay.' } });
await req('POST', `/api/cambridge/${tay.data?.id}/cong-bo`, { cookie: QT, body: {} });
check('đối chứng — dựng được bài Home Connection cũ và một Letter viết tay',
  hc.status === 201 && tay.status === 201, { hc: hc.status, tay: tay.status });

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));
page.on('dialog', (d) => { d.accept().catch(() => {}); });

async function dangNhap(u, pw) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { App.logout(); } catch (_) {} });
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', pw);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
}
const moMan = async (hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
};
const cacTab = async () => (await page.locator('#cam-loc button').allInnerTexts()).map(t => t.trim()).join(' | ');
const tabDangMo = async () => (await page.locator('#cam-loc button.active').innerText().catch(() => '')).trim();
const HAI_TAB = 'Letter for Parent | Cambridge Weekly Plan';
const BON_TAB = `${HAI_TAB} | Kho mẫu | Lịch dự kiến`;

try {
  // =========================================================================
  console.log('\n[1] Cô và Marketing: hai tab; soạn bài mới không còn Home Connection');
  await dangNhap('giaovien', '123456');
  await moMan('#/cambridge');
  check('cô thấy đúng hai tab', await cacTab() === HAI_TAB, await cacTab());

  await dangNhap('bt_mkt', mk.mkt);
  await moMan('#/cambridge');
  check('Marketing thấy đúng hai tab (đăng bài được, không soạn mẫu)', await cacTab() === HAI_TAB, await cacTab());
  await page.click('#cam-them');
  await page.waitForTimeout(600);
  const loaiSoan = await page.locator('#cam-loai option').evaluateAll(x => x.map(e => e.value));
  check('soạn bài mới: Loại bài chỉ có Letter for Parent, Cambridge Weekly Plan', loaiSoan.join('|') === 'thu-phu-huynh|cambridge', loaiSoan);
  await page.keyboard.press('Escape').catch(() => {});
  await moMan('#/cambridge/kho-mau');
  const chuMkt = await page.locator('#view').innerText();
  check('Marketing gõ thẳng #/cambridge/kho-mau: màn báo không có quyền, dải tab vẫn hai tab',
    /dành cho văn phòng/.test(chuMkt) && await cacTab() === HAI_TAB, chuMkt.slice(0, 200));

  // =========================================================================
  console.log('\n[2] Home Connection cũ: không có tab, vẫn mở được, sửa vẫn giữ loại');
  await dangNhap('bt_qt', mk.qt);
  await moMan('#/cambridge');
  check('ban giám hiệu thấy bốn tab, mở sẵn ở Letter for Parent',
    await cacTab() === BON_TAB && await tabDangMo() === 'Letter for Parent', await cacTab());
  const theTay = await page.locator('#view .card', { hasText: 'Thư viết tay của văn phòng' }).first().innerText().catch(() => '');
  check('bài viết tay vẫn vẽ ô Nội dung như cũ', /Tuần này các bé tập rửa tay\./.test(theTay), theTay);
  await moMan('#/cambridge/ket-noi');
  const chuHc = await page.locator('#view').innerText();
  check('#/cambridge/ket-noi vẫn mở danh sách Home Connection cũ, kèm lời nói mục này không nhận bài mới',
    /gấp thuyền giấy/.test(chuHc) && /không còn đăng bài mới/.test(chuHc), chuHc.slice(0, 300));
  check('ở đó không tab nào sáng (Home Connection không còn là tab)', await tabDangMo() === '');
  await page.locator(`[data-sua="${hc.data?.id}"]`).click();
  await page.waitForTimeout(600);
  check('mở Sửa bài Home Connection cũ: loại bài vẫn là Home Connection', await page.inputValue('#cam-loai') === 'ket-noi');
  await page.keyboard.press('Escape').catch(() => {});

  // =========================================================================
  console.log('\n[3] Văn phòng cơ sở: Kho mẫu — nạp tệp Word, sửa một tuần');
  await dangNhap('bt_vp', mk.vp);
  await moMan('#/cambridge');
  check('văn phòng cơ sở thấy bốn tab', await cacTab() === BON_TAB, await cacTab());
  await page.locator('#cam-loc button', { hasText: 'Kho mẫu' }).click();
  await page.waitForTimeout(1200);
  check('bấm tab Kho mẫu: đường dẫn #/cambridge/kho-mau, tab Kho mẫu sáng',
    await page.evaluate(() => location.hash) === '#/cambridge/kho-mau' && await tabDangMo() === 'Kho mẫu');
  await page.click('#km-nap');
  await page.waitForTimeout(500);
  const docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  await page.setInputFiles('#km-tep', [
    { name: 'EY2_Weekly_Plan.docx', mimeType: docx, buffer: await weeklyPlan() },
    { name: 'EY2_Letter.docx', mimeType: docx, buffer: await letter() },
  ]);
  await page.waitForTimeout(2000);
  const xemTruoc = await page.locator('#km-xem-truoc').innerText();
  check('xem trước liệt kê đủ hai tệp', /EY2_Weekly_Plan\.docx/.test(xemTruoc) && /EY2_Letter\.docx/.test(xemTruoc), xemTruoc);
  await page.click('#km-luu-lo');
  await page.waitForTimeout(1500);
  const dsMau = await page.locator('#view').innerText();
  check('lưu cả lô: danh sách có Block 3 · Tuần 3', /Block 3/.test(dsMau) && /Tuần 3/.test(dsMau), dsMau.slice(0, 400));

  // Sửa mẫu Weekly Plan: đổi chữ "Con học gì" của môn đầu.
  await page.locator('#km-loai button', { hasText: 'Weekly Plan' }).click();
  await page.waitForTimeout(1000);
  await page.locator('[data-sua-mau]').first().click();
  await page.waitForTimeout(800);
  await page.locator('.km-mon').first().locator('[data-o="hocGi"]').fill('We jump over big puddles in boots.');
  await page.click('#km-s-luu');
  await page.waitForTimeout(1200);
  const mau = await page.evaluate(async () => {
    const d = await (await fetch('/api/cambridge/kho-mau?loai=cambridge')).json();
    const m = (d.mau || [])[0];
    return m ? (await fetch(`/api/cambridge/kho-mau/${m.id}`)).json() : null;
  });
  check('sửa từ màn hình: chữ mới được ghi vào mẫu',
    mau && mau.mon && mau.mon[0].hocGi === 'We jump over big puddles in boots.', mau && mau.mon);

  // =========================================================================
  console.log('\n[4] Lịch dự kiến — Gửi ngay tuần sau cho nhóm Chồi 2');
  await page.locator('#cam-loc button', { hasText: 'Lịch dự kiến' }).click();
  await page.waitForTimeout(1500);
  check('bấm tab Lịch dự kiến: đường dẫn đổi, tab sáng',
    await page.evaluate(() => location.hash) === '#/cambridge/lich-du-kien' && await tabDangMo() === 'Lịch dự kiến');
  const truoc = await page.locator('[data-ldk-nhom="c1"]').innerText().catch(() => '');
  check('thẻ nhóm Chồi 2 ghi Block 3 · Tuần 3 và mẫu còn thiếu của EY1', /Block 3/.test(truoc) && /Thiếu mẫu EY1 Block 3 Tuần 3/.test(truoc), truoc);
  check('văn phòng cơ sở 1 không thấy nhóm của cơ sở 2', await page.locator('[data-ldk-nhom="c3"]').count() === 0);
  await page.locator('[data-ldk-gui="c1"]').click();
  await page.waitForTimeout(2000);
  const sau = await page.locator('[data-ldk-nhom="c1"]').innerText().catch(() => '');
  check('sau Gửi ngay: thẻ nhóm báo đã gửi', /Đã gửi/i.test(sau), sau);

  // =========================================================================
  console.log('\n[5] Gia đình: hai tab, bài từ mẫu vẽ theo từng môn');
  await dangNhap('phuhuynh', '123456');
  await moMan('#/cambridge');
  check('gia đình thấy đúng hai tab, mở sẵn ở Letter for Parent',
    await cacTab() === HAI_TAB && await tabDangMo() === 'Letter for Parent', await cacTab());
  const theThu = await page.locator('#view .card', { hasText: 'Block 3' }).first().innerText().catch(() => '');
  // Phản hồi 10/12: Letter hiện như một lá thư, đúng thứ tự của mẫu trường.
  const thuTu = ['Dear parents and carers,', 'Block 3, Week 3', 'Invented welcome paragraph for the test.', 'Mathematics',
    'This week we sorted shells by size.', 'You can support your child’s learning by:', 'sorting spoons together.',
    'Coming up! Block 3, Week 4', 'Many thanks!'];
  const viTri = thuTu.map(x => theThu.indexOf(x));
  check('Letter từ mẫu hiện như lá thư: Dear… / Block, Week / đoạn mở đầu / môn / This week / You can support… / Coming up! / Many thanks!',
    viTri.every((v, i) => v >= 0 && (i === 0 || v > viTri[i - 1])), { viTri, theThu });
  check('Letter không còn nhãn tiếng Việt "Cùng con ở nhà" / "Sắp tới:"', !/Cùng con ở nhà|Sắp tới:/.test(theThu), theThu);
  const gach = await page.locator('#view .card', { hasText: 'Block 3' }).first().locator('ul.cam-mau-ds li').allInnerTexts();
  check('gạch đầu dòng là danh sách thật (không còn ký tự "• " trong chữ)', gach.join('|') === 'sorting spoons together.', gach);
  const phong = await page.evaluate(() => {
    const el = document.querySelector('#view .cam-thu-dau');
    return { ff: el ? getComputedStyle(el).fontFamily : '', nap: document.fonts.check('700 16px "Baloo 2"', 'Block ạ') };
  });
  check('tiêu đề thư dùng phông tiêu đề Baloo 2, và phông đã nạp được (có tiếng Việt)', /Baloo 2/.test(phong.ff) && phong.nap, phong);
  check('bài viết tay của văn phòng vẫn hiện như cũ',
    /Tuần này các bé tập rửa tay\./.test(await page.locator('#view').innerText()));
  await page.locator('#cam-loc button', { hasText: 'Cambridge Weekly Plan' }).click();
  await page.waitForTimeout(1200);
  const theWpLoc = page.locator('#view .card', { hasText: 'Block 3' }).first();
  const theWp = await theWpLoc.innerText().catch(() => '');
  // Phản hồi 10/12: theo mẫu Weekly Plan của trường — tiêu đề "Block n: chủ đề
  // · Week m", thẻ môn, rồi Topic / What we are learning / Key vocabulary /
  // Home Links & Family Activities (không còn "Ideas to try at home").
  check('Weekly Plan: tiêu đề "Block 3: Rainy days · Week 3", hai thẻ môn, thẻ đầu đang mở',
    /Block 3: Rainy days · Week 3/.test(theWp)
      && (await theWpLoc.locator('[data-kt-the]').allInnerTexts()).join('|') === 'Talk Time|Number Fun'
      && /active/.test(await theWpLoc.locator('[data-kt-the="0"]').getAttribute('class') || ''), theWp);
  check('Weekly Plan môn đầu: Topic / What we are learning / Key vocabulary / Home Links & Family Activities — mang chữ văn phòng vừa sửa',
    /Topic\s*Puddles/.test(theWp) && /What we are learning\s*We jump over big puddles in boots\./.test(theWp)
      && /Key vocabulary\s*puddle, splash/.test(theWp) && /Home Links & Family Activities\s*Find a puddle on the way home\./.test(theWp)
      && !/Ideas to try at home|Cùng con ở nhà|Con học gì/.test(theWp), theWp);
  check('môn thứ hai chưa hiện khi chưa bấm thẻ', !/Raindrops/.test(theWp), theWp);
  await theWpLoc.locator('[data-kt-the="1"]').click();
  const theWp2 = await theWpLoc.innerText();
  check('bấm thẻ "Number Fun": hiện môn hai, ẩn môn một',
    /Topic\s*Raindrops/.test(theWp2) && /Count cups at dinner\./.test(theWp2) && !/Puddles/.test(theWp2), theWp2);
  const hoc = theWpLoc.locator('[data-kt-mon="1"] .cam-kt-hoc');
  const cao = async () => hoc.evaluate(el => ({ cao: el.clientHeight, du: el.scrollHeight }));
  const truocMo = await cao();
  check('"What we are learning" dài: thu gọn (chữ bị cắt) và có nút Read more',
    truocMo.du > truocMo.cao + 10 && await theWpLoc.locator('[data-kt-mon="1"] [data-kt-them]').innerText() === 'Read more', truocMo);
  await theWpLoc.locator('[data-kt-mon="1"] [data-kt-them]').click();
  const sauMo = await cao();
  check('bấm Read more: hiện đủ chữ, nút đổi thành Show less',
    sauMo.du <= sauMo.cao + 2 && sauMo.cao > truocMo.cao && await theWpLoc.locator('[data-kt-mon="1"] [data-kt-them]').innerText() === 'Show less', sauMo);
  check('môn đầu chữ ngắn: không có nút Read more', await theWpLoc.locator('[data-kt-mon="0"] [data-kt-them]').count() === 0);
  const cacThe = await page.locator('#view .card', { hasText: 'Block 3' }).count();
  check('gia đình chỉ thấy một Weekly Plan từ mẫu (lứa 4–5 của bé nhóm Chồi 2)', cacThe === 1, cacThe);
  const hcApi = await page.evaluate(async () => (await (await fetch('/api/cambridge?loai=ket-noi')).json()).bai.map(b => b.tieuDe));
  check('GET ?loai=ket-noi vẫn trả bài Home Connection cũ cho gia đình', hcApi.some(t => /gấp thuyền giấy/.test(t)), hcApi);

  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet('Cambridge bốn tab — giao diện');
