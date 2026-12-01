// Nút "Ghim lên đầu" / "Bỏ ghim" / "Thu hồi" hiện đúng người, trên điện thoại
// 390px (phản hồi trường 01/12, phiếu 2 — Đ264b).
//
// Chạy bằng:  node test/thong-bao-quyen-co-so-giao-dien.test.mjs
//
// Trước bản vá, hộp "Chi tiết thông báo" vẽ nút ghim cho MỌI quản trị. Văn
// phòng cơ sở mở một tin toàn trường (đúng bước B15 của hướng dẫn thử), bấm
// "Ghim lên đầu" và nhận câu từ chối — trường đọc thành "văn phòng không có
// quyền ghim". Nay nút chỉ hiện khi máy chủ sẽ nhận; tin toàn trường thì văn
// phòng đọc một câu nói rõ ai ghim.
//
//   [1] Văn phòng cơ sở: ghim, bỏ ghim, thu hồi tin nhóm do cô gửi.
//   [2] Văn phòng cơ sở mở tin toàn trường: không có nút ghim, có câu giải thích.
//   [3] Quản lý cơ sở: ghim được tin nhóm do cô gửi.
//   [4] Ban giám hiệu: có nút ghim trên tin toàn trường.
//   [5] Cô gửi tin, cô cùng nhóm, phụ huynh: đúng nút của mình, không hơn.
//
// Phần máy chủ ở test/thong-bao-quyen-co-so.test.mjs.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  datChucVu, khoaVaoCoSo, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('thong-bao-quyen-co-so-gd');
sinhDuLieu(DIR);
const mk = {
  g_ht: taoQuanTri(DIR, 'Hiệu Trưởng G', 'g_ht'),
  g_ql: taoQuanTri(DIR, 'Quản Lý G', 'g_ql'),
  g_vp: taoQuanTri(DIR, 'Văn Phòng G', 'g_vp'),
};
datChucVu(DIR, 'g_ht', 'hieu-truong');
datChucVu(DIR, 'g_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'g_ql', 'cs1');
datChucVu(DIR, 'g_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'g_vp', 'cs1');
daDoiMatKhau(DIR, 'g_ht', 'g_ql', 'g_vp');
const CSDL = path.join(DIR, 'school.db');
const doc = (sql, ...ts) => {
  const c = new Database(CSDL, { readonly: true });
  try { return c.prepare(sql).all(...ts); } finally { c.close(); }
};

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7821), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));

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
const nutHop = (chu) => page.locator('#modal-overlay button', { hasText: chu });
const dongTin = (chu) => page.locator('#view .list-row', { hasText: chu }).first();
const chuHop = async () => (await page.locator('#modal-overlay').innerText().catch(() => '')).replace(/\s+/g, ' ');
const moTin = async (chu) => {
  await moMan('#/notifications');
  await dongTin(chu).click();
  await page.waitForTimeout(800);
};
const dongHop = async () => {
  await page.evaluate(() => UI.closeModal());
  await page.waitForTimeout(300);
};
// Nút nằm trọn trong bề ngang 390px — bấm được trên điện thoại.
const vuaManHinh = async (loc) => {
  const k = await loc.boundingBox();
  return !!k && k.x >= 0 && k.x + k.width <= 390 && k.width > 40;
};

const TIN_CO = 'Nhóm Chồi 2 mang mũ đi dã ngoại Đ264b';
const TIN_CO_2 = 'Nhóm Chồi 2 mang áo mưa Đ264b';
const TIN_TT = 'Lịch nghỉ Tết toàn trường Đ264b';
const CAU_TT = 'Thông báo toàn trường do ban giám hiệu ghim';

try {
  const GV = (await login('giaovien', '123456')).cookie;   // t1 — Chồi 2 (c1, cs1)
  const HT = (await login('g_ht', mk.g_ht)).cookie;
  const gui = async (cookie, body) => {
    const r = await req('POST', '/api/notifications', { cookie, body });
    if (r.status !== 201) throw new Error(`không dựng được tin "${body.title}": ${r.status}`);
    return r.data.id;
  };
  const idCo = await gui(GV, { title: TIN_CO, body: 'Gia đình cho bé mang mũ nhé.', category: 'Nhóm lớp', audience: 'class' });
  const idCo2 = await gui(GV, { title: TIN_CO_2, body: 'Gia đình cho bé mang áo mưa nhé.', category: 'Nhóm lớp', audience: 'class' });
  const idTt = await gui(HT, { title: TIN_TT, body: 'Trường nghỉ từ 25/01.', category: 'Nhà trường', audience: 'all' });

  // =========================================================================
  console.log('\n[1] Văn phòng cơ sở: ghim, bỏ ghim, thu hồi tin nhóm do cô gửi');
  await dangNhap('g_vp', mk.g_vp);
  await moTin(TIN_CO);
  check('hộp chi tiết có nút "Ghim lên đầu"', await nutHop('Ghim lên đầu').count() === 1, await chuHop());
  check('…và nút "Thu hồi"', await nutHop('Thu hồi').count() === 1, await chuHop());
  check('…không có "Sửa lại" (chữ tin cô gửi chỉ cô sửa — R4-B3)', await nutHop('Sửa lại').count() === 0);
  check('…hai nút nằm trọn trong màn 390px',
    await vuaManHinh(nutHop('Ghim lên đầu')) && await vuaManHinh(nutHop('Thu hồi')));
  await nutHop('Ghim lên đầu').click();
  await page.waitForTimeout(1200);
  check('bấm "Ghim lên đầu": máy chủ ghi đã ghim', doc('SELECT pinned FROM notifications WHERE id = ?', idCo)[0].pinned === 1);
  check('…dòng tin có nhãn 📌', (await dongTin(TIN_CO).innerText()).includes('📌'));
  await dongTin(TIN_CO).click();
  await page.waitForTimeout(800);
  check('mở lại: có nút "Bỏ ghim"', await nutHop('Bỏ ghim').count() === 1, await chuHop());
  await nutHop('Bỏ ghim').click();
  await page.waitForTimeout(1200);
  check('bấm "Bỏ ghim": máy chủ ghi hết ghim', doc('SELECT pinned FROM notifications WHERE id = ?', idCo)[0].pinned === 0);

  await moTin(TIN_CO_2);
  await nutHop('Thu hồi').click();
  await page.waitForTimeout(600);
  await nutHop('Xác nhận thu hồi').click();
  await page.waitForTimeout(1200);
  check('thu hồi xong: tin biến khỏi danh sách của văn phòng', await dongTin(TIN_CO_2).count() === 0);
  check('…máy chủ đánh dấu thu hồi, dữ liệu vẫn còn',
    doc("SELECT thuHoi FROM record_edits WHERE bang = 'notifications' AND recordId = ?", idCo2)[0]?.thuHoi === 1
    && doc('SELECT COUNT(*) AS n FROM notifications WHERE id = ?', idCo2)[0].n === 1);

  // =========================================================================
  console.log('\n[2] Văn phòng cơ sở mở tin toàn trường');
  await moTin(TIN_TT);
  check('KHÔNG có nút "Ghim lên đầu" trên tin toàn trường', await nutHop('Ghim lên đầu').count() === 0, await chuHop());
  check('…có câu nói rõ ai ghim tin toàn trường', (await chuHop()).includes(CAU_TT), await chuHop());
  await dongHop();
  await moTin('Thông báo nghỉ Lễ Quốc khánh 2/9');   // tin toàn trường đã ghim sẵn trong dữ liệu mẫu
  check('tin toàn trường đã ghim: KHÔNG có nút "Bỏ ghim"', await nutHop('Bỏ ghim').count() === 0, await chuHop());
  await dongHop();

  // =========================================================================
  console.log('\n[3] Quản lý cơ sở: ghim được tin nhóm do cô gửi');
  await dangNhap('g_ql', mk.g_ql);
  await moTin(TIN_CO);
  check('có nút "Ghim lên đầu" và "Thu hồi"',
    await nutHop('Ghim lên đầu').count() === 1 && await nutHop('Thu hồi').count() === 1, await chuHop());
  await nutHop('Ghim lên đầu').click();
  await page.waitForTimeout(1200);
  check('bấm "Ghim lên đầu": máy chủ ghi đã ghim', doc('SELECT pinned FROM notifications WHERE id = ?', idCo)[0].pinned === 1);
  await moTin(TIN_TT);
  check('tin toàn trường: không có nút ghim', await nutHop('Ghim lên đầu').count() === 0, await chuHop());
  await dongHop();

  // =========================================================================
  console.log('\n[4] Ban giám hiệu: ghim được tin toàn trường');
  await dangNhap('g_ht', mk.g_ht);
  await moTin(TIN_TT);
  check('có nút "Ghim lên đầu" trên tin toàn trường', await nutHop('Ghim lên đầu').count() === 1, await chuHop());
  check('…không có câu "do ban giám hiệu ghim"', !(await chuHop()).includes(CAU_TT));
  await dongHop();

  // =========================================================================
  console.log('\n[5] Cô và phụ huynh');
  await dangNhap('giaovien', '123456');
  await moTin(TIN_CO);
  check('cô gửi tin: có "Thu hồi", không có nút ghim',
    await nutHop('Thu hồi').count() === 1 && await nutHop('Bỏ ghim').count() === 0 && await nutHop('Ghim lên đầu').count() === 0,
    await chuHop());
  check('…và không có câu về ghim tin toàn trường', !(await chuHop()).includes(CAU_TT));
  await dongHop();
  await moTin(TIN_TT);
  check('cô mở tin toàn trường: không có câu về ghim', !(await chuHop()).includes(CAU_TT), await chuHop());
  await dongHop();

  await dangNhap('giaovien3', '123456');   // t3 — cũng ở Chồi 2, không phải người gửi
  await moTin(TIN_CO);
  check('cô cùng nhóm (không phải người gửi): không "Thu hồi", không ghim',
    await nutHop('Thu hồi').count() === 0 && await nutHop('Bỏ ghim').count() === 0 && await nutHop('Ghim lên đầu').count() === 0,
    await chuHop());
  await dongHop();

  await dangNhap('phuhuynh', '123456');    // p1 — bé s1 ở Chồi 2
  await moTin(TIN_CO);
  check('phụ huynh: hộp chi tiết mở, có nội dung tin', (await chuHop()).includes('Gia đình cho bé mang mũ nhé.'), await chuHop());
  check('…không có "Thu hồi", không có nút ghim',
    await nutHop('Thu hồi').count() === 0 && await nutHop('Bỏ ghim').count() === 0 && await nutHop('Ghim lên đầu').count() === 0);
  await dongHop();

  check('không có lỗi JavaScript', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
