// Bài canh trên trình duyệt thật — HÀNG ĐỢI GHI NHANH TRÊN MÁY DÙNG CHUNG
// (Đ289, lỗi baocao-xuat-1 + nen-chung-1).
//
// Chạy bằng:  node test/ghi-nhanh-may-dung-chung-1712-giao-dien.test.mjs
//
// Ghi nhanh lưu bài vào máy TRƯỚC (IndexedDB `casa-thuchup`), gửi lên sau.
// Bản cũ không ghi ai đã ghi bài, nên trên một máy tính bảng dùng chung ở lớp:
// cô Mai Anh ghi lúc sóng yếu, bài kẹt lại, cô đăng xuất; cô khác đăng nhập
// thì ĐỌC ĐƯỢC NGUYÊN ghi chú thô (lớp 1 — "chỉ cô đã ghi"), có nút Sửa chữ,
// và hàng đợi tự gửi bài lên DƯỚI TÊN CÔ SAU — cô Mai Anh mất luôn bài mình.
//
//   [1] Cô Mai Anh lưu một bài qua đúng hộp Ghi nhanh, lượt gửi bị đứt.
//   [2] Cô cùng nhóm (giaovien3) đăng nhập trên cùng trang: không thấy chữ,
//       không gửi hộ, bài vẫn nằm nguyên trong máy.
//   [3] Cô nhóm khác (giaovien2): cũng vậy.
//   [4] Cô Mai Anh đăng nhập lại: bài tự gửi lên ĐÚNG TÊN cô.
//   [5] Lớp chặn thứ hai ở máy chủ: gửi kèm `nguoiGhi` khác người đang đăng
//       nhập thì 409, không ghi gì. Không kèm (app đời cũ) thì như trước.
//   [6] Bài đời cũ trong máy chưa có người ghi: không hiện chữ, không tự gửi,
//       không bị xoá.
import fs from 'node:fs';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai, GOC,
} from './_chung.mjs';
import { createRequire } from 'node:module';
import path from 'node:path';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ghi-nhanh-may-dung-chung-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['thuchup']);
fs.mkdirSync(DIR, { recursive: true });

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8407), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const Database = createRequire(path.join(GOC, 'package.json'))('better-sqlite3');
const banGhiMayChu = () => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true });
  try { return c.prepare('SELECT id, studentId, note, byTeacherId FROM thuchup_ghinhanh').all(); }
  finally { c.close(); }
};

const CHU_RIENG = 'RIENG-CUA-CO-MAI-ANH: bé khóc nhiều lúc đón';
const CHU_CU = 'BAI-DOI-CU-CHUA-RO-NGUOI-GHI';

const br = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
await tatBannerMoiCai(ctx);
const page = await ctx.newPage();
page.on('dialog', d => d.accept());
const ngu = ms => new Promise(r => setTimeout(r, ms));

async function dangNhap(u) {
  await page.waitForSelector('#lg-user', { timeout: 15000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', '123456');
  await page.press('#lg-pass', 'Enter');
  await page.waitForFunction(t => window.App && App.state && App.state.user && App.state.user.username === t,
    u, { timeout: 15000 });
  await ngu(800);
}
async function dangXuat() {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForSelector('button:has-text("Đăng xuất")', { timeout: 10000 });
  await page.click('button:has-text("Đăng xuất")');
  await page.waitForSelector('#lg-user', { timeout: 10000 });
}
async function moGhiNhanh() {
  await page.evaluate(() => { location.hash = '#/'; });
  await ngu(300);
  await page.evaluate(() => { location.hash = '#/thuchup'; });
  await page.waitForSelector('#tc-ghi', { timeout: 10000 });
  await ngu(2500);
}
const chuTrenMan = async () => (await page.innerText('#view')).replace(/\s+/g, ' ');
// Đọc THÔ kho trong máy, không qua phân hệ — để biết bài còn đó hay đã mất.
const khoTho = () => page.evaluate(() => new Promise((ok, hong) => {
  const yc = indexedDB.open('casa-thuchup', 1);
  yc.onupgradeneeded = () => yc.result.createObjectStore('hangdoi', { keyPath: 'id' });
  yc.onsuccess = () => {
    const g = yc.result.transaction('hangdoi', 'readonly').objectStore('hangdoi').getAll();
    g.onsuccess = () => ok(g.result.map(r => ({ id: r.id, studentId: r.studentId, note: r.note, nguoiGhi: r.nguoiGhi })));
    g.onerror = () => hong(g.error);
  };
  yc.onerror = () => hong(yc.error);
}));

try {
  console.log('\n[1] Cô Mai Anh ghi nhanh lúc sóng yếu — lượt gửi bị đứt, bài nằm lại trong máy');
  await page.goto(`${sv.BASE}/`, { waitUntil: 'networkidle' });
  await dangNhap('giaovien');
  await moGhiNhanh();
  await page.route('**/api/thuchup', r => (r.request().method() === 'POST'
    ? r.abort('connectionreset') : r.continue()));
  await page.evaluate(() => App.views.thuchup.moForm(null));
  await page.waitForSelector('#tc-be button[data-id="s6"]', { timeout: 10000 });
  await page.click('#tc-be button[data-id="s6"]');
  await page.fill('#tc-note', CHU_RIENG);
  await page.click('#tc-luu');
  await ngu(2000);
  const sau1 = await khoTho();
  check('bài vừa lưu nằm trong máy (lượt gửi bị đứt)',
    sau1.length === 1 && sau1[0].note === CHU_RIENG && sau1[0].studentId === 's6', sau1);
  check('bài trong máy ghi rõ người ghi là cô Mai Anh (t1)', sau1[0]?.nguoiGhi === 't1', sau1);
  check('chưa có gì lên máy chủ', banGhiMayChu().length === 0, banGhiMayChu());
  await page.unroute('**/api/thuchup');
  await dangXuat();

  console.log('\n[2] Cô cùng nhóm (giaovien3) đăng nhập trên chính máy đó');
  await dangNhap('giaovien3');
  await moGhiNhanh();
  let chu = await chuTrenMan();
  check('KHÔNG thấy ghi chú thô của cô Mai Anh', !chu.includes(CHU_RIENG), chu.slice(0, 400));
  check('không có nút Sửa chữ cho bài của người khác',
    await page.locator('[data-sua-may]').count() === 0);
  check('màn nói máy còn bài của tài khoản khác (chỉ con số)', /1 bài ghi của tài khoản khác/.test(chu), chu.slice(0, 400));
  check('KHÔNG gửi hộ — máy chủ chưa có bản nào', banGhiMayChu().length === 0, banGhiMayChu());
  check('và cũng không xoá — bài vẫn nằm nguyên trong máy', (await khoTho()).some(r => r.note === CHU_RIENG));
  // Đẩy hàng đợi như lúc có sóng lại (sự kiện `online`) — vẫn không gửi hộ.
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await ngu(1500);
  check('có sóng lại cũng không gửi bài của người khác', banGhiMayChu().length === 0, banGhiMayChu());
  await dangXuat();

  console.log('\n[3] Cô nhóm khác (giaovien2) đăng nhập trên chính máy đó');
  await dangNhap('giaovien2');
  await moGhiNhanh();
  chu = await chuTrenMan();
  check('KHÔNG thấy ghi chú thô về bé nhóm khác', !chu.includes(CHU_RIENG), chu.slice(0, 400));
  check('không có dòng "Lần gửi gần nhất chưa được" của người khác', !/Lần gửi gần nhất/.test(chu), chu.slice(0, 400));
  check('không có nút Sửa chữ', await page.locator('[data-sua-may]').count() === 0);
  check('bài vẫn nằm nguyên trong máy', (await khoTho()).some(r => r.note === CHU_RIENG));
  await dangXuat();

  console.log('\n[4] Cô Mai Anh đăng nhập lại — bài tự gửi lên đúng tên cô');
  await dangNhap('giaovien');
  await moGhiNhanh();
  await ngu(1500);
  const may = banGhiMayChu();
  check('bài đã lên máy chủ, ĐÚNG TÊN cô Mai Anh (t1)',
    may.length === 1 && may[0].note === CHU_RIENG && may[0].byTeacherId === 't1', may);
  chu = await chuTrenMan();
  check('cô Mai Anh thấy lại bài của mình trên màn', chu.includes(CHU_RIENG), chu.slice(0, 400));
  check('hàng đợi trong máy đã trống', (await khoTho()).length === 0, await khoTho());

  console.log('\n[5] Máy chủ: bài mang người ghi khác người đang đăng nhập thì 409');
  const co3 = (await login('giaovien3', '123456')).cookie;
  const id5 = `dungchung-${Date.now()}`;
  const r5 = await req('POST', '/api/thuchup', { cookie: co3, body: {
    id: id5, studentId: 's6', note: 'bài của t1 gửi bằng phiên t3', nguoiGhi: 't1', giay: 5,
  } });
  check('409 khi nguoiGhi khác người đang đăng nhập', r5.status === 409, r5);
  check('lời từ chối bằng tiếng Việt, không lộ mã', /tài khoản khác/.test(r5.data?.error || '') && !/t1/.test(r5.data?.error || ''), r5.data);
  check('và không ghi gì vào máy chủ', !banGhiMayChu().some(r => r.id === id5), banGhiMayChu());
  const r5b = await req('POST', '/api/thuchup', { cookie: co3, body: {
    id: `${id5}-b`, studentId: 's6', note: 'bài của chính t3', nguoiGhi: 't3', giay: 5,
  } });
  check('nguoiGhi đúng người đang đăng nhập thì nhận', r5b.status === 200 && r5b.data?.byTeacherId === 't3', r5b);
  const r5c = await req('POST', '/api/thuchup', { cookie: co3, body: {
    id: `${id5}-c`, studentId: 's6', note: 'app đời cũ không gửi nguoiGhi', giay: 5,
  } });
  check('không gửi nguoiGhi (app đời cũ) thì như trước', r5c.status === 200 && r5c.data?.byTeacherId === 't3', r5c);

  console.log('\n[6] Bài đời cũ trong máy, chưa có người ghi');
  await page.evaluate(n => new Promise((ok, hong) => {
    const yc = indexedDB.open('casa-thuchup', 1);
    yc.onsuccess = () => {
      const gd = yc.result.transaction('hangdoi', 'readwrite');
      gd.objectStore('hangdoi').put({ id: `doi-cu-${Date.now()}`, studentId: 's6', dataUrl: null, note: n,
        giay: 7, ngoaiTuyen: true, taoLuc: new Date().toISOString(), luuLuc: Date.now() });
      gd.oncomplete = () => ok();
      gd.onerror = () => hong(gd.error);
    };
  }), CHU_CU);
  await moGhiNhanh();
  chu = await chuTrenMan();
  check('không hiện chữ của bài đời cũ', !chu.includes(CHU_CU), chu.slice(0, 400));
  check('màn nói có bài cũ chưa rõ người ghi (chỉ con số)', /1 bài ghi cũ chưa rõ của cô nào/.test(chu), chu.slice(0, 400));
  check('không tự gửi bài đời cũ', !banGhiMayChu().some(r => r.note === CHU_CU), banGhiMayChu());
  check('và không xoá nó', (await khoTho()).some(r => r.note === CHU_CU), await khoTho());
} finally {
  await br.close();
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
