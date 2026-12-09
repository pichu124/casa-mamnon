// Bài canh GIAO DIỆN báo cáo Cambridge theo block (Đ281, mục 8b). Bấm trên
// trình duyệt thật.
//
// Chạy bằng:  node test/bao-cao-cambridge-block-giao-dien.test.mjs
//
//   1. Cô nước ngoài chọn loại Cambridge: sổ hiện ô chọn Block, bé có kế hoạch
//      đã duyệt có nút "Soạn báo cáo Block 2", bé chưa có kế hoạch thì một dòng
//      nhắc trung tính. "Theo kỳ ngày" vẫn mở được sổ cũ.
//   2. Màn soạn có thẻ "Mục tiêu Cambridge": câu mục tiêu theo môn, ký tự mức,
//      chú giải; đổi mức ở Nhìn lại rồi bấm "Lấy lại mức" thì ký tự đổi.
//   3. Gia đình đọc bản đã công bố: thấy câu mục tiêu, ký tự, chú giải; không
//      mã mục tiêu, không Focus / Ongoing / Partial.
//
// Câu tiếng Anh trong bài là câu tự đặt — chữ thật của Cambridge có bản quyền.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const GIO_THU = '2026-11-04T10:00';

const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
function tep(mon, ma, cau) {
  const hang = [COT];
  for (let w = 1; w <= 15; w++) {
    hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w), `Group ${mon}`, 'Strand', `${ma}.${w}`, cau(w), LOAI[w % 3]]);
  }
  return { ten: `EY2_${mon}_Ke_hoach_theo_tuan.xlsx`, du: du(xlsx.ghi([
    { ten: 'Đọc trước', hang: [[`CAMBRIDGE EARLY YEARS 2 – ${TEN_MON[mon]}: Kế hoạch học theo tuần`]] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ])) };
}
const ESL = (w) => `Wave hello to a new friend, try ${w} (made up)`;
const TOAN = (w) => `Line up shells by size, set ${w} (made up)`;
const KP = (w) => `Look at leaves after rain, day ${w} (made up)`;
const MA_MAU = /\b2(Mn|EL|KX)\.\d/;

const DIR = thuMucTam('bao-cao-cambridge-block-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'bccbgd281_ht');
daDoiMatKhau(DIR, 'bccbgd281_ht');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8287), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang() {
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 420, height: 900 } }));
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
  await page.waitForTimeout(1200);
}
const chuTrang = (page) => page.evaluate(() => document.getElementById('app')?.innerText || document.body.innerText);

let co;
let me;
try {
  const QL = (await login('bccbgd281_ht', mk)).cookie;
  const GVNN = (await login('giaovien.nn', '123456')).cookie;
  const BL = '/api/kehoachbe/block';
  await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'cambridge', ten: 'Cambridge theo block (thử)', tuThang: 36, denThang: 72,
    dong: [{ nhom: 'CAMBRIDGE', tieuDe: 'Nhận xét chung', kieu: 'chu' }] } });
  const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL, body: { luu: true, tep: [
    tep('Maths', '2Mn', TOAN), tep('ESL', '2EL', ESL), tep('KP', '2KX', KP)] } });
  await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07', soTuanBlock: 7 } });
  const l2 = await req('PUT', BL, { cookie: GVNN, body: { studentId: 's1', soBlock: 2, ghiChu: '' } });
  const KE2 = l2.data?.ke?.id;
  await req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: 's1', soBlock: 2 } });
  const d2 = await req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [KE2], quyetDinh: 'da-duyet', yKienDuyet: '' } });
  const kh = (await req('GET', `${BL}?studentId=s1&soBlock=2`, { cookie: GVNN })).data?.block;
  const muc = (kh?.mon || []).flatMap(m => (m.tuan || []).flatMap(t => t.muc || []));
  const A = muc.find(x => x.ten === ESL(6));
  const B = muc.find(x => x.ten === TOAN(7));
  const nl = await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE2, muc: [{ baiHocId: A?.baiHocId, mucDo: 'da-vung' }],
    oLop: 'Cô chơi trò chào hỏi đầu giờ (thử)', oNha: 'Đếm vỏ sò cùng con (thử)' } });
  check('chuẩn bị: lộ trình, lịch, kế hoạch Block 2 của s1 đã duyệt, nhìn lại một mục',
    nap.status === 200 && d2.status === 200 && nl.status === 200 && A && B, [nap.data, d2.data, nl.data]);

  // =========================================================================
  console.log('\n[1] Sổ Cambridge theo block của cô nước ngoài');
  co = await moTrang();
  await dangNhap(co.page, 'giaovien.nn', '123456');
  await co.page.goto(`${sv.BASE}/#/baocaohoctap`, { waitUntil: 'networkidle' });
  await co.page.waitForSelector('#bc-loai', { timeout: 10000 });
  await co.page.selectOption('#bc-loai', 'cambridge');
  await co.page.waitForSelector('#bc-block', { timeout: 10000 });
  const oBlock = await co.page.$eval('#bc-block', el => el.options[el.selectedIndex].textContent);
  check('có ô chọn Block, đang chọn Block 2 (26/10 – 13/12), không có ô ngày', /^Block 2/.test(oBlock) && !(await co.page.$('#bc-tu')), oBlock);
  const theS1 = await co.page.$eval('[data-be="s1"]', el => el.innerText);
  const theS3 = await co.page.$eval('[data-be="s3"]', el => el.innerText);
  check('bé có kế hoạch đã duyệt: nút "Soạn báo cáo Block 2"', /Soạn báo cáo Block 2/.test(theS1), theS1);
  check('bé chưa có kế hoạch: dòng nhắc trung tính, không nút soạn', /Chưa có kế hoạch Block 2/.test(theS3) && !/Soạn/.test(theS3), theS3);
  await co.page.selectOption('#bc-cam-kieu', 'ky');
  await co.page.waitForSelector('#bc-tu', { timeout: 10000 });
  check('"Theo kỳ ngày" mở lại sổ cũ có ô Từ ngày / Đến ngày', !!(await co.page.$('#bc-den')) && !(await co.page.$('#bc-block')));
  await co.page.selectOption('#bc-cam-kieu', 'block');
  await co.page.waitForSelector('[data-tao-block]', { timeout: 10000 });

  // =========================================================================
  console.log('\n[2] Màn soạn: thẻ Mục tiêu Cambridge');
  await co.page.click('[data-be="s1"] [data-tao-block]');
  await co.page.waitForSelector('.bc-cam-muc', { timeout: 10000 });
  const the1 = await co.page.$eval('.bc-cam-muc', el => el.innerText);
  check('thẻ có tiêu đề Block 2, ba môn, câu mục tiêu, chú giải bốn mức',
    /Mục tiêu Cambridge · Block 2/.test(the1) && /Communication and Language/.test(the1) && /Maths/.test(the1)
      && the1.includes(ESL(6)) && the1.includes(KP(9)) && /Chữ quy ước/.test(the1) && /Thuần thục/.test(the1), the1.slice(0, 300));
  const dongCua = (page, cau) => page.evaluate((c) => {
    const d = [...document.querySelectorAll('.bc-cam-muc .row-between')].find(x => x.innerText.includes(c));
    return d ? d.innerText : '';
  }, cau);
  check('mục đã nhìn lại mang ký tự S; mục chưa nhìn lại không ký tự',
    /\bS$/.test((await dongCua(co.page, ESL(6))).trim()) && (await dongCua(co.page, TOAN(7))).trim() === TOAN(7),
    [await dongCua(co.page, ESL(6)), await dongCua(co.page, TOAN(7))]);
  check('không mã mục tiêu, không Focus / Ongoing / Partial trên màn soạn',
    !MA_MAU.test(the1) && !/Focus|Ongoing|Partial/.test(the1));
  const viec = await co.page.$eval('#bc-lop', el => el.value).catch(() => '');
  check('ô "Ở lớp cô sẽ làm tiếp" có sẵn việc làm tiếp của Nhìn lại cuối block', viec === 'Cô chơi trò chào hỏi đầu giờ (thử)', viec);

  await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE2, muc: [{ baiHocId: B?.baiHocId, mucDo: 'vuot-troi' }] } });
  await co.page.click('#bc-lam-moi-cam');
  await co.page.waitForFunction((c) => [...document.querySelectorAll('.bc-cam-muc .row-between')]
    .some(x => x.innerText.includes(c) && /\bM\s*$/.test(x.innerText)), TOAN(7), { timeout: 10000 }).catch(() => {});
  check('đổi mức ở Nhìn lại rồi bấm "Lấy lại mức" → mục ấy mang ký tự M', /\bM$/.test((await dongCua(co.page, TOAN(7))).trim()), await dongCua(co.page, TOAN(7)));
  // ANH_DIR=<thư mục> để lưu ảnh màn soạn làm bằng chứng (không bắt buộc).
  if (process.env.ANH_DIR) await co.page.screenshot({ path: path.join(process.env.ANH_DIR, 'cambridge-block-soan.png'), fullPage: true });

  // =========================================================================
  console.log('\n[3] Gia đình đọc bản đã công bố');
  const BAN = await co.page.evaluate(() => App.views.baocaohoctap._banId);
  const nx = await co.page.$('textarea[data-chu]');
  if (nx) await nx.fill('Con mạnh dạn chào bạn bằng tiếng Anh (thử).');
  await co.page.click('#bc-luu');
  await co.page.waitForTimeout(800);
  const gui = await req('POST', `/api/baocaohoctap/ban/${BAN}/gui`, { cookie: GVNN, body: {} });
  const duyet = await req('POST', `/api/baocaohoctap/ban/${BAN}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', ngayCongBo: '2026-11-04' } });
  check('chuẩn bị: gửi và duyệt, công bố hôm nay', gui.status === 200 && duyet.status === 200, [gui.data, duyet.data]);
  me = await moTrang();
  await dangNhap(me.page, 'phuhuynh', '123456');
  await me.page.goto(`${sv.BASE}/#/baocaohoctap`, { waitUntil: 'networkidle' });
  await me.page.waitForSelector(`[data-mo="${BAN}"]`, { timeout: 10000 });
  await me.page.click(`[data-mo="${BAN}"]`);
  await me.page.waitForSelector('.bc-cam-muc', { timeout: 10000 });
  const thePh = await me.page.$eval('.bc-cam-muc', el => el.innerText);
  const toanPh = await chuTrang(me.page);
  check('gia đình thấy câu mục tiêu, ký tự mức, chú giải và nhận xét chung',
    thePh.includes(ESL(6)) && /\bM$/.test((await dongCua(me.page, TOAN(7))).trim()) && /Chữ quy ước/.test(thePh)
      && toanPh.includes('Con mạnh dạn chào bạn'), thePh.slice(0, 300));
  check('gia đình không thấy mã mục tiêu, Focus / Ongoing / Partial, phần trăm',
    !MA_MAU.test(toanPh) && !/Focus|Ongoing|Partial/.test(toanPh) && !/%/.test(thePh));
  if (process.env.ANH_DIR) await me.page.screenshot({ path: path.join(process.env.ANH_DIR, 'cambridge-block-gia-dinh.png'), fullPage: true });
  check('không lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  if (co) await co.ctx.close();
  if (me) await me.ctx.close();
  await browser.close();
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
