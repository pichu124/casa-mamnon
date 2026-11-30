// CHẠM MỘT LẦN LÀ MỞ ĐÚNG MÀN (Đ262b) — kiểm thử thay trường 27/11, Android,
// app đã cài vào màn hình chính. Nguyên văn:
//
//   T9 (tin "Ra về"): "khi vào thông báo, ấn lần đầu k ra thông tin gì, ấn
//       lần 2 thì mới vào phần điểm danh được. Mong muốn click vào ra ảnh của
//       con cô checkin luôn".
//   A9 (tin "Cô vừa ghi cân đo của …"): "click lần 1 chưa ra, click lần 2 mới
//       hiện ra kết quả cân đo của con".
//
// Chạy trên trình duyệt thật, khổ điện thoại 390px, vai gia đình `phuhuynh`
// (hai con: s1 nhóm Chồi 2, s2 nhóm Lá 1). Mọi tin trong bài là của s2 — bé
// THỨ HAI — để "đúng bé" là một phép kiểm thật, không trùng may với bé mặc định.
//
//   1. Mở app MỚI TINH (nạp lại cả trang, như service worker `openWindow()`)
//      ở đúng địa chỉ máy chủ gửi kèm từng tin → hiện ngay đúng màn của đúng
//      bé: tin tới lớp / ra về mở thẳng hộp ngày ấy có ảnh cô chụp; tin cân đo
//      mở Sức khoẻ của bé ấy với số vừa ghi.
//   2. Chạm MỘT lần vào dòng tin trong màn "Thông báo" → vào đúng màn và ĐỨNG
//      Ở ĐÓ (màn Thông báo không vẽ đè lên sau khi mạng trả lời chậm).
//   3. Bấm tin đẩy khi app ĐANG MỞ ở màn khác: gọi đúng hàm xử lý
//      `notificationclick` của service worker đang chạy trong trình duyệt →
//      trang đổi màn ngay, KHÔNG nạp lại trang.
//   4. Cùng hàm ấy, chạy với `clients` giả: không có cửa sổ nào (app đã đóng)
//      thì mở cửa sổ mới đúng địa chỉ; trang đời cũ không trả lời thì lùi về
//      `navigate()`; cửa sổ được đưa lên TRƯỚC khi đổi màn.
//   5. Các màn khác của gia đình cũng đọc theo "bé đang chọn": Xin phép (tin
//      duyệt / không duyệt đơn), Lịch sinh hoạt (tin lịch nhóm vừa cập nhật —
//      hai con ở hai nhóm), Nhật ký ngày, Báo cáo học tập, Hồ sơ của bé (tin
//      liên hệ khẩn cấp). Mở mới tinh ở địa chỉ của tin và chạm một lần trong
//      màn Thông báo → màn của bé s2; sau đó bấm sang bé kia vẫn đổi được.
//
// Chạy bằng:  node test/phan-hoi-2711-cham-thong-bao-giao-dien.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  CHROMIUM, tatBannerMoiCai, HOM_NAY, taoQuanTri,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('2711-cham-thong-bao-gd');
sinhDuLieu(DIR);
const HOM = HOM_NAY();
const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

// Hôm nay s2 chưa có dòng điểm danh, chưa có ảnh; tháng này chưa có cân đo —
// để mỗi lời gọi bên dưới sinh đúng một tin mới cho gia đình.
{
  const c = new Database(path.join(DIR, 'school.db'));
  for (const bang of ['attendance', 'attendance_photo', 'attendance_anh_ve']) {
    c.prepare(`DELETE FROM ${bang} WHERE studentId = 's2' AND date = ?`).run(HOM);
  }
  c.prepare("DELETE FROM health WHERE studentId = 's2' AND substr(date, 1, 7) = ?").run(HOM.slice(0, 7));
  c.close();
}

const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7550), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
let QT;
{
  const d = await login('hieutruong', mkQT);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  QT = (await login('hieutruong', 'quantri2026')).cookie;
}
const co2 = (await login('giaovien2', '123456')).cookie;
const ph = (await login('phuhuynh', '123456')).cookie;

const vao = await req('POST', '/api/attendance/anh', { cookie: co2, body: { studentId: 's2', date: HOM, anh: ANH } });
check('dựng cảnh — cô chụp ảnh s2 tới lớp', vao.status === 201, vao.status);
const ve = await req('POST', '/api/attendance/ra-ve', { cookie: co2, body: { studentId: 's2', date: HOM, anh: ANH } });
check('dựng cảnh — cô ghi s2 ra về kèm ảnh', ve.status === 200 && !!(ve.data && ve.data.anh), ve.status);
const canDo = await req('POST', '/api/health/can-do-nhom', {
  cookie: co2, body: { classId: 'c2', date: HOM, danhSach: [{ studentId: 's2', height: 111.5, weight: 19.2 }] },
});
check('dựng cảnh — cô ghi cân đo cho s2', canDo.status === 200, canDo.data);

// Địa chỉ của tin là thứ máy chủ gửi kèm tin đẩy (`lib/day.js` nhận đúng
// `hash` này từ `lib/thong-bao-be.js`) và là thứ dòng tin trong app mở ra.
const rieng = (await req('GET', '/api/notifications/rieng-be', { cookie: ph })).data || [];
const tin = {
  toiLop: rieng.find(n => n.loai === 'toi-lop' && n.studentId === 's2'),
  raVe: rieng.find(n => n.loai === 'diemdanh' && n.studentId === 's2'),
  canDo: rieng.find(n => n.loai === 'suc-khoe' && n.studentId === 's2'),
};
check('gia đình có đủ ba tin về s2', tin.toiLop && tin.raVe && tin.canDo, rieng.map(n => [n.loai, n.studentId, n.hash]));

// [5] Tin của các màn khác. Hai tin đi đường gửi thật của máy chủ: văn phòng
// không duyệt đơn xin nghỉ của s2, văn phòng lưu lịch sinh hoạt nhóm c2 (nhóm
// của s2). Ba tin còn lại — nhật ký, báo cáo học tập, liên hệ khẩn cấp — cần
// cả một chuỗi soạn / duyệt mới sinh ra, nên ghi thẳng dòng tin với ĐÚNG địa
// chỉ máy chủ gửi; địa chỉ ấy canh ở bài máy chủ của từng phần
// (nhat-ky-gui, nhat-ky-bua, bao-cao-duyet).
const LY_DO = 'Đ262b — đơn thử của bé thứ hai';
const don = await req('POST', '/api/leave', { cookie: ph, body: { studentId: 's2', fromDate: HOM, toDate: HOM, reason: LY_DO } });
check('dựng cảnh — gia đình gửi đơn xin nghỉ cho s2', don.status === 201 || don.status === 200, don.data);
const xet = await req('POST', `/api/leave/${don.data && don.data.id}/review`, { cookie: QT, body: { status: 'rejected', reviewNote: 'Đ262b thử' } });
check('dựng cảnh — văn phòng xét đơn của s2', xet.status === 200, xet.data);
const tt = await req('GET', '/api/timetable?classId=c2', { cookie: QT });
const luuTt = await req('PUT', '/api/timetable/c2', { cookie: QT, body: { periodTimes: tt.data.periodTimes, days: tt.data.days } });
check('dựng cảnh — văn phòng lưu lịch sinh hoạt nhóm c2', luuTt.status === 200, luuTt.data);
{
  const c = new Database(path.join(DIR, 'school.db'));
  const ghi = c.prepare(`INSERT INTO thongbao_be (id, studentId, loai, tieuDe, noiDung, hash, nguoiTao, taoLuc)
                         VALUES (?, 's2', ?, ?, '', ?, 't2', ?)`);
  ghi.run('tbb_d262b_nk', 'nhatky', 'Đ262b nhật ký của bé thứ hai', '#/nhatky/be/s2', new Date().toISOString());
  ghi.run('tbb_d262b_bc', 'bao-cao', 'Đ262b báo cáo của bé thứ hai', '#/baocaohoctap/be/s2', new Date().toISOString());
  ghi.run('tbb_d262b_lh', 'lien-he-khan', 'Đ262b liên hệ khẩn của bé thứ hai', '#/student/be/s2', new Date().toISOString());
  c.close();
}
const rieng2 = (await req('GET', '/api/notifications/rieng-be', { cookie: ph })).data || [];
const truong2 = (await req('GET', '/api/notifications?bo=0&soLuong=100', { cookie: ph })).data || [];
const tinLich = truong2.find(n => /^Lịch sinh hoạt nhóm .+ vừa được cập nhật$/.test(n.title));
const tin5 = {
  xinNghi: rieng2.find(n => n.loai === 'xin-nghi' && n.studentId === 's2'),
  lich: tinLich && { title: tinLich.title, hash: tinLich.lienKet },
  nhatKy: rieng2.find(n => n.id === 'tbb_d262b_nk'),
  baoCao: rieng2.find(n => n.id === 'tbb_d262b_bc'),
  lienHe: rieng2.find(n => n.id === 'tbb_d262b_lh'),
};
check('gia đình có đủ năm tin của [5]', Object.values(tin5).every(t => t && t.hash), Object.fromEntries(Object.entries(tin5).map(([k, t]) => [k, t && t.hash])));

const browser = await chromium.launch({ executablePath: CHROMIUM });
const DT = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const loiJs = [];

async function moTrang(opts = {}) {
  const ctx = await tatBannerMoiCai(await browser.newContext({ ...DT, ...opts }));
  await ctx.addCookies([{ name: ph.split('=')[0], value: ph.split('=').slice(1).join('='), url: sv.BASE }]);
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  return { ctx, page };
}

// Màn đang hiện: tiêu đề trang, bé đang chọn, hộp đang mở và ảnh trong hộp.
const manDangHien = (page) => page.evaluate(() => {
  const hop = document.getElementById('modal-overlay');
  const view = document.getElementById('view');
  return {
    hash: location.hash,
    tieuDe: ((view && view.querySelector('h1, h2, .page-title')) || {}).textContent || '',
    chuMan: view ? view.innerText : '',
    be: App.state.currentStudentId,
    hop: hop ? ((hop.querySelector('.modal-title') || {}).textContent || '').trim() : '',
    anh: hop ? [...hop.querySelectorAll('img')].map(i => i.alt) : [],
  };
});

// Chờ tới khi màn đạt điều kiện, rồi chờ thêm một nhịp để chắc nó ĐỨNG ở đó
// (lỗi T9/A9 là màn đúng hiện lên rồi bị vẽ đè).
async function choMan(page, dat, ms = 6000) {
  const het = Date.now() + ms;
  let m = await manDangHien(page);
  while (!dat(m) && Date.now() < het) {
    await page.waitForTimeout(150);
    m = await manDangHien(page);
  }
  await page.waitForTimeout(1500);
  return manDangHien(page);
}

const laHopDiemDanh = (anh) => (m) => /Điểm danh/.test(m.tieuDe) && m.be === 's2'
  && /Chi tiết điểm danh/.test(m.hop) && m.anh.includes(anh);
const laCanDoCuaS2 = (m) => /Sức khỏe/.test(m.tieuDe) && m.be === 's2' && !m.hop
  && /111[.,]5/.test(m.chuMan) && /19[.,]2/.test(m.chuMan);

try {
  // =========================================================================
  console.log('\n[1] Mở app mới tinh ở đúng địa chỉ của tin (như service worker openWindow)');
  for (const [ten, t, dat] of [
    ['tin "đã tới lớp"', tin.toiLop, laHopDiemDanh('Ảnh con tới lớp')],
    ['tin "đã được đón về"', tin.raVe, laHopDiemDanh('Ảnh con lúc ra về')],
    ['tin cân đo', tin.canDo, laCanDoCuaS2],
  ]) {
    const { ctx, page } = await moTrang();
    await page.goto(`${sv.BASE}/${t.hash}`);
    const m = await choMan(page, dat);
    check(`${ten}: lần nạp đầu đã ra đúng màn của bé s2`, dat(m), { hashTin: t.hash, ...m, chuMan: m.chuMan.slice(0, 160) });
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Chạm MỘT lần vào dòng tin trong màn "Thông báo"');
  {
    // Mạng điện thoại: danh sách thông báo trả lời chậm hơn màn đích.
    const { ctx, page } = await moTrang({ serviceWorkers: 'block' });
    await page.route(/\/api\/notifications(\/rieng-be)?(\?|$)/, async (route) => {
      if (route.request().method() === 'GET') await new Promise(r => setTimeout(r, 700));
      await route.continue();
    });
    for (const [ten, t, dat] of [
      ['tin "đã tới lớp"', tin.toiLop, laHopDiemDanh('Ảnh con tới lớp')],
      ['tin "đã được đón về"', tin.raVe, laHopDiemDanh('Ảnh con lúc ra về')],
      ['tin cân đo', tin.canDo, laCanDoCuaS2],
    ]) {
      // Bắt đầu như gia đình: đang ở màn của bé kia, bấm chuông Thông báo.
      await page.goto(`${sv.BASE}/#/`);
      await page.waitForSelector('.tile-grid', { timeout: 10000 });
      await page.evaluate(() => { App.state.currentStudentId = 's1'; });
      await page.click('#bottom-nav button:has-text("Thông báo")');
      const dong = page.locator('#view .list-row', { hasText: t.title }).first();
      await dong.waitFor({ timeout: 10000 });
      await page.waitForTimeout(300);
      await dong.click();
      const m = await choMan(page, dat);
      check(`${ten}: chạm một lần là vào đúng màn và đứng ở đó`, dat(m), { ...m, chuMan: m.chuMan.slice(0, 160) });
    }
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Bấm tin đẩy khi app ĐANG MỞ ở màn khác — service worker thật trong trình duyệt');
  {
    const { ctx, page } = await moTrang();
    await page.goto(`${sv.BASE}/#/messages`);
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 });
    const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
    const coHam = await sw.evaluate(() => typeof moManCuaTin === 'function');
    check('service worker có hàm xử lý bấm tin đẩy', coHam);
    // Dấu trên trang: còn nguyên sau khi đổi màn nghĩa là trang KHÔNG nạp lại.
    await page.evaluate(() => { window.__chuaNapLai = 1; });
    for (const [ten, t, dat] of coHam ? [
      ['tin "đã được đón về"', tin.raVe, laHopDiemDanh('Ảnh con lúc ra về')],
      ['tin cân đo', tin.canDo, laCanDoCuaS2],
      ['tin "đã tới lớp"', tin.toiLop, laHopDiemDanh('Ảnh con tới lớp')],
    ] : []) {
      await sw.evaluate((h) => moManCuaTin(h).then(() => true), t.hash);
      const m = await choMan(page, dat);
      check(`${ten}: app đang mở → đúng màn của bé s2 ngay lần đầu`, dat(m), { hashTin: t.hash, ...m, chuMan: m.chuMan.slice(0, 160) });
      check(`${ten}: trang không nạp lại`, await page.evaluate(() => window.__chuaNapLai === 1));
    }
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] Bộ nghe notificationclick của sw.js với `clients` giả');
  {
    const MA_SW = fs.readFileSync(path.join(GOC, 'public', 'sw.js'), 'utf8');
    // Chạy sw.js trong một khung riêng; `self.clients` là cửa sổ giả do bài dựng.
    const chaySw = (cuaSo) => {
      const nghe = {};
      const nhatKy = [];
      const self = {
        location: { origin: 'https://truong.example' },
        addEventListener: (ten, fn) => { nghe[ten] = fn; },
        clients: {
          matchAll: async () => cuaSo(nhatKy),
          openWindow: async (u) => { nhatKy.push(`openWindow ${u}`); return {}; },
        },
      };
      vm.runInNewContext(MA_SW, { self, URL, MessageChannel, setTimeout, clearTimeout });
      const bam = async (hash) => {
        let cho = null;
        nghe.notificationclick({
          notification: { data: { hash }, close: () => nhatKy.push('close') },
          waitUntil: (p) => { cho = p; },
        });
        await cho;
        return nhatKy;
      };
      return bam;
    };
    // Cửa sổ giả: `traLoi` — trang mới (nhận lời nhờ) hay trang đời cũ (im lặng).
    const cuaSoGia = (nhatKy, ten, { traLoi = true, focused = false, focusHong = false } = {}) => ({
      focused,
      visibilityState: focused ? 'visible' : 'hidden',
      focus: async () => { nhatKy.push(`focus ${ten}`); if (focusHong) throw new Error('Not allowed to focus a window'); },
      navigate: async (u) => { nhatKy.push(`navigate ${ten} ${u}`); return {}; },
      postMessage: (tinNhan, cong) => {
        nhatKy.push(`postMessage ${ten} ${tinNhan.type} ${tinNhan.hash}`);
        if (traLoi) cong[0].postMessage({ ok: true });
        else setTimeout(() => cong[0].close(), 2000);
      },
    });
    const H = tin.raVe.hash;
    const DICH = `https://truong.example/${H}`;

    const dong = await chaySw(() => [])(H);
    check('app đã đóng (không có cửa sổ) → mở cửa sổ mới ở đúng địa chỉ của tin',
      dong.includes(`openWindow ${DICH}`) && !dong.some(x => x.startsWith('navigate')), dong);

    const mo = await chaySw((nk) => [cuaSoGia(nk, 'A', { focused: true })])(H);
    check('app đang mở → đưa cửa sổ lên TRƯỚC, rồi nhờ trang tự đổi màn',
      mo.indexOf('focus A') >= 0 && mo.indexOf('focus A') < mo.indexOf(`postMessage A mo-man ${H}`), mo);
    check('trang nhận lời nhờ → không navigate (không nạp lại), không mở thêm cửa sổ',
      !mo.some(x => x.startsWith('navigate') || x.startsWith('openWindow')), mo);

    const cu = await chaySw((nk) => [cuaSoGia(nk, 'A', { traLoi: false, focused: true })])(H);
    check('trang đời cũ không trả lời → lùi về navigate() đúng địa chỉ như trước',
      cu.includes(`navigate A ${DICH}`) && cu.indexOf('focus A') < cu.indexOf(`navigate A ${DICH}`), cu);

    const hai = await chaySw((nk) => [cuaSoGia(nk, 'nen'), cuaSoGia(nk, 'dangXem', { focused: true })])(H);
    check('nhiều cửa sổ → chọn cửa sổ đang được xem',
      hai.includes(`postMessage dangXem mo-man ${H}`) && !hai.some(x => / nen /.test(`${x} `)), hai);

    const khongLen = await chaySw((nk) => [cuaSoGia(nk, 'A', { focusHong: true })])(H);
    check('không đưa cửa sổ lên được → vẫn đổi màn', khongLen.includes(`postMessage A mo-man ${H}`), khongLen);
  }

  // =========================================================================
  const laMan = (tieuDe, kem = () => true) => (m) => tieuDe.test(m.tieuDe) && m.be === 's2' && !/\/be\/|\/c2$/.test(m.hash) && kem(m);
  const MAN5 = [
    ['tin xét đơn xin nghỉ', tin5.xinNghi, laMan(/Xin phép/, m => m.chuMan.includes(LY_DO))],
    ['tin lịch sinh hoạt nhóm của bé thứ hai', tin5.lich, laMan(/Lịch sinh hoạt/)],
    ['tin nhật ký', tin5.nhatKy, laMan(/Nhật ký/)],
    ['tin báo cáo học tập', tin5.baoCao, laMan(/Báo cáo học tập/)],
    ['tin liên hệ khẩn cấp', tin5.lienHe, laMan(/.*/, m => m.chuMan.includes('Nguyễn Bảo Nam'))],
  ];
  console.log('\n[5a] Các màn khác — mở app mới tinh ở địa chỉ của tin');
  for (const [ten, t, dat] of MAN5) {
    if (!t) continue;
    const { ctx, page } = await moTrang();
    await page.goto(`${sv.BASE}/${t.hash}`);
    const m = await choMan(page, dat);
    check(`${ten}: lần nạp đầu đã ra màn của bé s2`, dat(m), { hashTin: t.hash, ...m, chuMan: m.chuMan.slice(0, 200) });
    await ctx.close();
  }

  console.log('\n[5b] Các màn khác — chạm MỘT lần vào dòng tin trong màn "Thông báo"');
  {
    const { ctx, page } = await moTrang({ serviceWorkers: 'block' });
    for (const [ten, t, dat] of MAN5) {
      if (!t) continue;
      await page.goto(`${sv.BASE}/#/`);
      await page.waitForSelector('.tile-grid', { timeout: 10000 });
      await page.evaluate(() => { App.state.currentStudentId = 's1'; });
      await page.click('#bottom-nav button:has-text("Thông báo")');
      const dong = page.locator('#view .list-row', { hasText: t.title }).first();
      await dong.waitFor({ timeout: 10000 });
      await page.waitForTimeout(300);
      await dong.click();
      const m = await choMan(page, dat);
      check(`${ten}: chạm một lần là vào màn của bé s2`, dat(m), { ...m, chuMan: m.chuMan.slice(0, 200) });
    }
    await ctx.close();
  }

  console.log('\n[5c] Vào từ tin rồi vẫn bấm sang bé kia được (địa chỉ không giữ mã bé)');
  for (const [ten, t] of [['Xin phép', tin5.xinNghi], ['Sức khoẻ', tin.canDo], ['Nhật ký', tin5.nhatKy]]) {
    if (!t) continue;
    const { ctx, page } = await moTrang();
    await page.goto(`${sv.BASE}/${t.hash}`);
    await choMan(page, m => m.be === 's2' && /\S/.test(m.tieuDe));
    const chip = page.locator('#view .student-chip', { hasText: 'Nguyễn Bảo An' }).first();
    const coChip = await chip.count() > 0;
    if (coChip) await chip.click();
    const m = await choMan(page, x => x.be === 's1');
    check(`${ten}: bấm chọn bé kia thì màn đổi sang bé ấy`, coChip && m.be === 's1', { coChip, ...m, chuMan: m.chuMan.slice(0, 120) });
    await ctx.close();
  }
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}

check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
tongKet();
