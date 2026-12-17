// Bài canh trên trình duyệt thật — BÀI CŨ TRONG MÁY SAU KHI NHÀ TRƯỜNG LÀM LẠI
// DỮ LIỆU (Đ289 U19).
//
// Chạy bằng:  node test/bo-du-lieu-lam-lai-giao-dien.test.mjs
//
// Mã tài khoản và mã bé đánh tuần tự (t1, s6…). Làm lại dữ liệu thì mã đánh
// lại từ đầu: `t1` là một người khác, `s6` là một bé khác. Điện thoại còn bài
// Ghi nhanh chưa gửi (IndexedDB `casa-thuchup`) hay nháp Nhật ký (localStorage)
// từ bộ dữ liệu cũ thì không được hiện ra, không được gửi lên dưới tên người
// mới, gắn vào bé mới — và bài Ghi nhanh cũng không được xoá.
//
//   [1] Bài mang `nguoiGhi` đúng tài khoản nhưng mã bộ dữ liệu khác (hoặc
//       thiếu): không hiện chữ, có dòng nhắc, có sóng cũng không gửi, vẫn còn
//       nguyên trong máy.
//   [2] Bài ghi mới trên bộ dữ liệu này: mang mã hiện tại, gửi lên như cũ.
//   [3] Máy chủ trả 409 vì mã khác (app mở từ trước khi làm lại): giữ bài,
//       thôi gửi lại bài đó.
//   [4] Nháp Nhật ký của bộ dữ liệu khác (hay chưa có mã): không nhắc, không
//       điền lại; nháp đúng mã thì vẫn nhắc như cũ.
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem,
  batPhanHe, CHROMIUM, tatBannerMoiCai, GOC,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bo-du-lieu-lam-lai-giao-dien');
sinhDuLieu(DIR);
batPhanHe(DIR, ['thuchup', 'nhatky']);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8442), dir: DIR });
const Database = createRequire(path.join(GOC, 'package.json'))('better-sqlite3');
const banGhiMayChu = () => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true });
  try { return c.prepare('SELECT id, studentId, note, byTeacherId FROM thuchup_ghinhanh').all(); }
  finally { c.close(); }
};

const MA_KHAC = 'abcdefabcdefabcdefabcdef';
const CHU_LECH = 'BAI-BO-DU-LIEU-CU: bé khóc lúc đón';
const CHU_THIEU = 'BAI-CHUA-CO-MA-BO-DU-LIEU';
const CHU_MOI = 'BAI-MOI-DUNG-BO-DU-LIEU';
const CHU_409 = 'BAI-MAY-CHU-TU-CHOI-409';

const br = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
await tatBannerMoiCai(ctx);
const page = await ctx.newPage();
page.on('dialog', d => d.accept());
const ngu = ms => new Promise(r => setTimeout(r, ms));
const postGhiNhanh = [];
page.on('request', (r) => {
  if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/thuchup') {
    try { postGhiNhanh.push(JSON.parse(r.postData() || '{}').id); } catch (_) { postGhiNhanh.push('?'); }
  }
});

async function moGhiNhanh() {
  await page.evaluate(() => { location.hash = '#/'; });
  await ngu(300);
  await page.evaluate(() => { location.hash = '#/thuchup'; });
  await page.waitForSelector('#tc-ghi', { timeout: 10000 });
  await ngu(2000);
}
const chuTrenMan = async () => (await page.innerText('#view')).replace(/\s+/g, ' ');
const khoTho = () => page.evaluate(() => new Promise((ok, hong) => {
  const yc = indexedDB.open('casa-thuchup', 1);
  yc.onupgradeneeded = () => yc.result.createObjectStore('hangdoi', { keyPath: 'id' });
  yc.onsuccess = () => {
    const g = yc.result.transaction('hangdoi', 'readonly').objectStore('hangdoi').getAll();
    g.onsuccess = () => ok(g.result.map(r => ({
      id: r.id, note: r.note, nguoiGhi: r.nguoiGhi, boDuLieu: r.boDuLieu,
    })));
    g.onerror = () => hong(g.error);
  };
  yc.onerror = () => hong(yc.error);
}));
const nhetVaoKho = recs => page.evaluate(ds => new Promise((ok, hong) => {
  const yc = indexedDB.open('casa-thuchup', 1);
  yc.onupgradeneeded = () => yc.result.createObjectStore('hangdoi', { keyPath: 'id' });
  yc.onsuccess = () => {
    const gd = yc.result.transaction('hangdoi', 'readwrite');
    for (const r of ds) gd.objectStore('hangdoi').put(r);
    gd.oncomplete = () => ok();
    gd.onerror = () => hong(gd.error);
  };
}), recs);
const baiMau = (id, note, them) => ({
  id, studentId: 's6', dataUrl: null, note, giay: 6, ngoaiTuyen: true,
  taoLuc: new Date().toISOString(), luuLuc: Date.now(), nguoiGhi: 't1', ...them,
});

try {
  await page.goto(`${sv.BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 15000 });
  await page.fill('#lg-user', 'giaovien');
  await page.fill('#lg-pass', '123456');
  await page.press('#lg-pass', 'Enter');
  await page.waitForFunction(() => window.App && App.state && App.state.user && App.state.user.id === 't1',
    null, { timeout: 15000 });
  await ngu(800);
  const MA = await page.evaluate(() => App.state.user.boDuLieu);
  check('giao diện có sẵn mã bộ dữ liệu sau khi đăng nhập', /^[0-9a-f]{24}$/.test(MA || ''), MA);

  console.log('\n[1] Bài của bộ dữ liệu cũ nằm trong máy, cùng mã tài khoản t1');
  await nhetVaoKho([
    baiMau('lech-khac', CHU_LECH, { boDuLieu: MA_KHAC }),
    baiMau('lech-thieu', CHU_THIEU),
  ]);
  await moGhiNhanh();
  let chu = await chuTrenMan();
  check('KHÔNG hiện chữ của bài mang mã bộ dữ liệu khác', !chu.includes(CHU_LECH), chu.slice(0, 500));
  check('KHÔNG hiện chữ của bài thiếu mã bộ dữ liệu', !chu.includes(CHU_THIEU), chu.slice(0, 500));
  check('có dòng nhắc: máy còn 2 bài ghi từ trước khi nhà trường làm lại dữ liệu',
    /còn 2 bài ghi từ trước khi nhà trường làm lại dữ liệu/.test(chu), chu.slice(0, 500));
  check('không có nút Sửa chữ cho hai bài ấy', await page.locator('[data-sua-may]').count() === 0);
  check('không có thẻ "đang chờ gửi lên" cho hai bài ấy', !/đang chờ gửi lên/.test(chu), chu.slice(0, 500));
  postGhiNhanh.length = 0;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await ngu(1500);
  check('có sóng lại cũng không gửi đi (không một lượt POST nào)', postGhiNhanh.length === 0, postGhiNhanh);
  check('máy chủ không nhận bài nào', banGhiMayChu().length === 0, banGhiMayChu());
  let kho = await khoTho();
  check('và KHÔNG xoá — cả hai bài vẫn nằm nguyên trong máy',
    kho.some(r => r.id === 'lech-khac' && r.note === CHU_LECH) && kho.some(r => r.id === 'lech-thieu'), kho);

  console.log('\n[2] Bài ghi mới trên bộ dữ liệu này: mang mã hiện tại, gửi như cũ');
  await page.route('**/api/thuchup', r => (r.request().method() === 'POST'
    ? r.abort('connectionreset') : r.continue()));
  await page.evaluate(() => App.views.thuchup.moForm(null));
  await page.waitForSelector('#tc-be button[data-id="s6"]', { timeout: 10000 });
  await page.click('#tc-be button[data-id="s6"]');
  await page.fill('#tc-note', CHU_MOI);
  await page.click('#tc-luu');
  await ngu(1500);
  kho = await khoTho();
  const moi = kho.find(r => r.note === CHU_MOI);
  check('bài mới trong máy mang người ghi t1 VÀ mã bộ dữ liệu hiện tại',
    !!moi && moi.nguoiGhi === 't1' && moi.boDuLieu === MA, moi);
  chu = await chuTrenMan();
  check('bài mới hiện trong thẻ đang chờ gửi', chu.includes(CHU_MOI), chu.slice(0, 500));
  await page.unroute('**/api/thuchup');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await ngu(2000);
  const mc = banGhiMayChu();
  check('có sóng lại thì bài mới lên máy chủ đúng tên cô t1',
    mc.length === 1 && mc[0].note === CHU_MOI && mc[0].byTeacherId === 't1', mc);
  kho = await khoTho();
  check('bài mới đã rời hàng đợi, hai bài cũ vẫn còn',
    !kho.some(r => r.note === CHU_MOI) && kho.filter(r => r.id.startsWith('lech-')).length === 2, kho);

  console.log('\n[3] Máy chủ trả 409 vì mã khác (app mở từ trước khi làm lại)');
  // Dựng cảnh: trang vẫn cầm mã của bộ dữ liệu cũ trong lúc máy chủ đã sang
  // bộ mới — bài vừa ghi mang mã cũ, đi tới máy chủ và bị từ chối.
  postGhiNhanh.length = 0;
  const kq3 = await page.evaluate(async ({ khac, chu409 }) => {
    const V = App.views.thuchup;
    const that = App.state.user.boDuLieu;
    App.state.user.boDuLieu = khac;
    try {
      await V.luuVaoMay({ id: 'gia-409-bdl', studentId: 's6', dataUrl: null, note: chu409,
        giay: 5, ngoaiTuyen: false, taoLuc: new Date().toISOString(), luuLuc: Date.now() });
      const lan1 = await V.guiHangDoi();
      const lan2 = await V.guiHangDoi();
      return { lan1, lan2 };
    } finally { App.state.user.boDuLieu = that; }
  }, { khac: 'cccccccccccccccccccccccc', chu409: CHU_409 });
  check('lượt gửi thứ nhất có đi tới máy chủ (đúng một lần)',
    postGhiNhanh.filter(x => x === 'gia-409-bdl').length === 1, postGhiNhanh);
  check('máy chủ không ghi bài ấy', !banGhiMayChu().some(r => r.note === CHU_409), banGhiMayChu());
  check('lượt gửi sau KHÔNG gửi lại bài ấy', kq3.lan2.gui === 0 && postGhiNhanh.length === 1, [kq3, postGhiNhanh]);
  kho = await khoTho();
  check('bài vẫn nằm nguyên trong máy', kho.some(r => r.id === 'gia-409-bdl' && r.note === CHU_409), kho);
  await moGhiNhanh();
  chu = await chuTrenMan();
  check('màn không hiện chữ bài ấy, dòng nhắc đếm thành 3 bài',
    !chu.includes(CHU_409) && /còn 3 bài ghi từ trước khi nhà trường làm lại dữ liệu/.test(chu), chu.slice(0, 500));

  console.log('\n[4] Nháp Nhật ký của bộ dữ liệu khác (cô nhóm nhà trẻ — Nhật ký ngày là của lứa ấy)');
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.waitForSelector('button:has-text("Đăng xuất")', { timeout: 10000 });
  await page.click('button:has-text("Đăng xuất")');
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', 'giaovien4');
  await page.fill('#lg-pass', '123456');
  await page.press('#lg-pass', 'Enter');
  await page.waitForFunction(() => window.App && App.state && App.state.user && App.state.user.id === 't4',
    null, { timeout: 15000 });
  check('cô nhóm nhà trẻ cũng nhận đúng mã bộ dữ liệu ấy',
    (await page.evaluate(() => App.state.user.boDuLieu)) === MA);
  const O = '.nk-o[data-truong="bua.lunch.ghiChu"]';
  async function moNhatKyBuaTrua() {
    await page.goto(`${sv.BASE}/#/nhatky`, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    const nut = page.locator('.seg [data-buoc="bua:lunch"]');
    if (await nut.count() && (await nut.getAttribute('class')) !== 'active') {
      await nut.click();
      await page.waitForTimeout(700);
    }
    await page.waitForSelector(O, { timeout: 10000 });
  }
  async function datNhap(boDuLieu, giaTri) {
    return page.evaluate(({ boDuLieu, giaTri, O }) => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('casa.nhatky-nhap')) localStorage.removeItem(k);
      const V = App.views.nhatky;
      const khoa = V.khoaNhap(V._classId, V._ngay);
      const o = document.querySelector(O);
      const k = `${o.dataset.be}|${o.dataset.truong}`;
      const nhap = { luc: Date.now(), o: { [k]: giaTri }, go: [k] };
      if (boDuLieu) nhap.boDuLieu = boDuLieu;
      localStorage.setItem(khoa, JSON.stringify(nhap));
      return khoa;
    }, { boDuLieu, giaTri, O });
  }
  const conKhoa = k => page.evaluate(x => localStorage.getItem(x) !== null, k);

  await moNhatKyBuaTrua();
  let khoa = await datNhap(MA_KHAC, 'NHAP-BO-DU-LIEU-CU');
  await moNhatKyBuaTrua();
  chu = await page.locator('body').innerText();
  check('nháp mang mã bộ dữ liệu khác: KHÔNG nhắc phần nhập dở', !/nhập dở chưa lưu/i.test(chu), chu.slice(0, 300));
  check('và không điền vào ô', (await page.locator(O).first().inputValue()) === '',
    await page.locator(O).first().inputValue());
  check('nháp ấy được dọn khỏi máy', !(await conKhoa(khoa)));

  khoa = await datNhap(null, 'NHAP-CHUA-CO-MA');
  await moNhatKyBuaTrua();
  chu = await page.locator('body').innerText();
  check('nháp chưa có mã bộ dữ liệu: cũng KHÔNG nhắc', !/nhập dở chưa lưu/i.test(chu), chu.slice(0, 300));

  khoa = await datNhap(MA, 'NHAP-DUNG-BO-DU-LIEU');
  await moNhatKyBuaTrua();
  chu = await page.locator('body').innerText();
  check('nháp đúng mã bộ dữ liệu: vẫn nhắc như cũ', /nhập dở chưa lưu/i.test(chu), chu.slice(0, 300));
  await page.click('#nk-nhap-dung');
  await page.waitForTimeout(400);
  check('bấm "Điền lại" thì đúng phần đã gõ quay về',
    (await page.locator(O).first().inputValue()) === 'NHAP-DUNG-BO-DU-LIEU');

  // Gõ tiếp vào ô: nháp ghi lại mang mã hiện tại.
  await page.locator(O).first().fill('GO-TIEP-SAU-KHI-DIEN-LAI');
  await page.waitForTimeout(900);
  const nhapMoi = await page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), khoa);
  check('nháp ghi lúc gõ mang mã bộ dữ liệu hiện tại', nhapMoi && nhapMoi.boDuLieu === MA, nhapMoi);
} finally {
  await br.close();
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
