// Bài canh GIAO DIỆN Đ270 — phiếu thử báo cáo học tập 02/12. Bấm trên trình
// duyệt thật.
//
// Chạy bằng:  node test/bao-cao-giao-dien-0212.test.mjs
//
//   [1] Trang chủ trên máy tính (ảnh 1): ô của gia đình đều nhau, số cột ổn
//       định, khối ô không giãn quá rộng; nhóm còn lại bắt đầu hàng mới. Trang
//       chủ cô / văn phòng 1280px cũng đều cột. 390px không cuộn ngang.
//   [2] Ô "Phần" trong trình soạn mẫu chiếm phần lớn dòng (ảnh 2).
//   [3] "Sổ của nhóm": chọn loại → mẫu → bé (ảnh 4). Mọi mẫu của loại đều chọn
//       được, kèm khoảng tuổi; mọi bé của nhóm hiện; soạn bằng mẫu thứ hai được;
//       bé ngoài tuổi của mẫu vẫn soạn được (ghi nhỏ, không phải lỗi).
//   [4] Màn soạn không còn khối "Cô kể thêm" (ảnh 3); ô "Trả lời ngắn" cùng
//       kiểu và rộng gần bằng thẻ (ảnh 6); gửi duyệt không bị chặn vì thiếu
//       việc ở lớp / ở nhà. Bản cũ có chữ ở các ô ấy vẫn hiện cho cô và gia đình.
//   [5] Bốn loại: "Báo cáo định kỳ" thay "Báo cáo 6 tháng", thêm "Báo cáo thể
//       chất (PE)"; soạn được bản thể chất.
//   [6] Bản viết theo một mẫu nhà trường đã tắt vẫn mở được từ Sổ của nhóm.
//   Mọi màn: không lỗi JavaScript.
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY, MAU, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bao-cao-gd-0212');
sinhDuLieu(DIR);
batPhanHe(DIR, ['baocaohoctap']);
const mkHt = taoQuanTri(DIR, 'Hiệu Trưởng', 'bc0212_ht');
daDoiMatKhau(DIR, 'bc0212_ht');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 9643), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];
const THANG = HOM_NAY().slice(0, 7);
const KY = { tu: `${THANG}-01`, den: HOM_NAY() };

async function moTrang(user, pass, rong) {
  const ctx = await tatBannerMoiCai(await browser.newContext(rong === 390
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: rong, height: 900 } }));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(`${user}@${rong}: ${e.message}`));
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', user);
  await page.fill('#lg-pass', pass);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
  return { ctx, page };
}
const khongCuonNgang = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
// Bề rộng một phần tử so với phần trong của thẻ chứa nó.
const soVoiThe = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const the = el.closest('.card');
  const cs = getComputedStyle(the);
  const trong = the.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const st = getComputedStyle(el);
  return { w: Math.round(el.getBoundingClientRect().width), the: Math.round(trong),
    vien: parseFloat(st.borderTopWidth), dem: parseFloat(st.paddingLeft) };
}, sel);
// Các ô trên lưới trang chủ đang hiện: bề rộng và toạ độ.
const oLuoi = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} .tile`)]
  .filter(t => t.offsetParent)
  .map(t => { const r = t.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), phu: t.classList.contains('tile-phu') }; }), sel);
async function moSo(page) {
  await page.evaluate(() => { location.hash = '#/baocaohoctap'; });
  await page.waitForSelector('#bc-loai', { timeout: 10000 });
  await page.waitForTimeout(400);
}
async function chonVaCho(page, sel, gt) {
  await page.selectOption(sel, gt);
  await page.waitForTimeout(800);
}

try {
  const HT = (await login('bc0212_ht', mkHt)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const taoMau = async (loai, ten, tuThang, denThang, dong) => (await req('POST', '/api/baocaohoctap/mau', {
    cookie: HT, body: { loai, ten, tuThang, denThang, dong } })).data?.mau?.id;
  const CAU = [
    { nhom: 'I. TỰ PHỤC VỤ', tieuDe: 'Tự cất giày dép', kieu: 'chon', luaChon: ['Đã làm được', 'Đang tập', 'Cần thực hành thêm'] },
    { nhom: 'I. TỰ PHỤC VỤ', tieuDe: 'Điều cô thấy hôm nay', kieu: 'ngan' },
    { nhom: 'II. NHẬN THỨC', tieuDe: 'Phân loại màu sắc', kieu: 'muc' },
  ];
  const A = await taoMau('thang', '[TEST] Tháng A', 0, 72, CAU);
  const B = await taoMau('thang', '[TEST] Tháng B', 0, 72, [{ nhom: 'I', tieuDe: 'Con kể về trò chơi yêu thích', kieu: 'chu' }]);
  const NHO = await taoMau('thang', '[TEST] Tháng nhà trẻ', 12, 36, [{ nhom: 'I', tieuDe: 'Lưu ý', kieu: 'chu' }]);
  const PE = await taoMau('thechat', '[TEST] Thể chất', 0, 72, [{ nhom: 'VẬN ĐỘNG', tieuDe: 'Bật xa', kieu: 'muc' }]);
  check('đối chứng — tạo được bốn mẫu thử', [A, B, NHO, PE].every(Boolean), [A, B, NHO, PE]);

  // =========================================================================
  console.log('\n[1] Trang chủ trên máy tính đều cột; điện thoại không cuộn ngang');
  {
    const { ctx, page } = await moTrang('phuhuynh', '123456', 1280);
    await page.waitForSelector('.ph-o .tile-grid', { timeout: 8000 });
    await page.waitForTimeout(1200);
    const o = await oLuoi(page, '.ph-o .tile-grid');
    const rong = [...new Set(o.map(x => x.w))];
    const cot = [...new Set(o.map(x => x.x))].sort((a, b) => a - b);
    check('đối chứng — trang chủ gia đình có cả ô "Hằng ngày" lẫn ô khác', o.some(x => x.phu) && o.some(x => !x.phu), o.length);
    check('1280px: mọi ô cùng một bề rộng', Math.max(...rong) - Math.min(...rong) <= 1, rong);
    check('1280px: số cột ổn định — mọi ô rơi đúng vào ≤ 6 cột chung', cot.length <= 6, cot);
    const dau = o.find(x => x.phu);
    check('nhóm ô còn lại bắt đầu ở cột đầu, hàng mới dưới "Hằng ngày"',
      dau.x === cot[0] && dau.y > Math.max(...o.filter(x => !x.phu).map(x => x.y)), { dau, cot });
    const khoi = await page.evaluate(() => Math.round(document.querySelector('.ph-o .tile-grid').getBoundingClientRect().width));
    check('khối ô không giãn quá rộng (≤ 760px) và đứng giữa trang', khoi <= 760
      && await page.evaluate(() => { const r = document.querySelector('.ph-o').getBoundingClientRect(); return Math.abs(r.left - (innerWidth - r.right)) <= 20; }), khoi);
    await ctx.close();

    for (const [u, p] of [['giaovien', '123456'], ['bc0212_ht', mkHt]]) {
      const t = await moTrang(u, p, 1280);
      await t.page.waitForTimeout(1200);
      const ot = await oLuoi(t.page, '.tile-sheet .tile-grid');
      const rt = [...new Set(ot.map(x => x.w))];
      check(`${u} 1280px: ô đều nhau, ≤ 8 cột`, ot.length > 0 && Math.max(...rt) - Math.min(...rt) <= 1
        && new Set(ot.map(x => x.x)).size <= 8, { rt, cot: [...new Set(ot.map(x => x.x))] });
      await t.ctx.close();
    }

    const dt = await moTrang('phuhuynh', '123456', 390);
    await dt.page.waitForTimeout(1200);
    const od = await oLuoi(dt.page, '.ph-o .tile-grid');
    check('390px: không cuộn ngang', await khongCuonNgang(dt.page));
    check('390px giữ như cũ: ô khác bốn ô một hàng', new Set(od.filter(x => x.phu).map(x => x.x)).size === 4, od.filter(x => x.phu));
    await dt.ctx.close();
  }

  // =========================================================================
  console.log('\n[2] Ô "Phần" trong trình soạn mẫu rộng ra');
  for (const rong of [1280, 390]) {
    const { ctx, page } = await moTrang('bc0212_ht', mkHt, rong);
    await page.evaluate(() => { location.hash = '#/baocaohoctap'; });
    await page.waitForSelector('#bc-tabs', { timeout: 10000 });
    await page.click('#bc-tabs button[data-tab="mau"]');
    await page.waitForSelector('#bc-them-mau', { timeout: 8000 });
    await page.click('#bc-them-mau');
    await page.waitForSelector('.bm-nhom', { timeout: 8000 });
    const phan = await soVoiThe(page, '.bm-nhom');
    const cau = await soVoiThe(page, '.bm-tieu-de');
    check(`${rong}px: ô "Phần" chiếm phần lớn dòng (≥ 60% thẻ)`, phan.w >= 0.6 * phan.the, { phan, cau });
    const loai = await page.locator('#bm-loai option').allInnerTexts();
    check(`${rong}px: ô Loại của mẫu có đủ bốn loại`,
      loai.join('|') === 'Báo cáo tháng|Báo cáo định kỳ|Báo cáo Cambridge|Báo cáo thể chất (PE)', loai);
    check(`${rong}px: không cuộn ngang`, await khongCuonNgang(page));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[3] Sổ của nhóm: chọn loại → mẫu → bé');
  let banA = null;
  {
    const { ctx, page } = await moTrang('giaovien', '123456', 1280);
    await moSo(page);
    const loai = await page.locator('#bc-loai option').allInnerTexts();
    check('ô Loại báo cáo có Tháng / Định kỳ / Cambridge / Thể chất, không còn "6 tháng"',
      loai.join('|') === 'Báo cáo tháng|Báo cáo định kỳ|Báo cáo Cambridge|Báo cáo thể chất (PE)', loai);
    const mau = await page.locator('#bc-mau option').allInnerTexts();
    check('ô Mẫu báo cáo liệt kê MỌI mẫu tháng đang dùng, kèm khoảng tuổi',
      mau.length === 3 && mau.some(t => t.includes('[TEST] Tháng A (0–72 tháng)')) && mau.some(t => t.includes('[TEST] Tháng B'))
      && mau.some(t => t.includes('[TEST] Tháng nhà trẻ (12–36 tháng)')), mau);
    check('mẫu hợp tuổi các bé của nhóm đứng trước (mẫu nhà trẻ đứng cuối)', /nhà trẻ/.test(mau[2] || ''), mau);
    const the = page.locator('#bc-than .card[data-be]');
    check(`mọi bé của nhóm đều hiện (${MAU.soBeNhomChoi2} bé)`, await the.count() === MAU.soBeNhomChoi2, await the.count());

    await chonVaCho(page, '#bc-mau', B);
    await page.click('[data-tao="s1"]');
    await page.waitForSelector('#bc-luu', { timeout: 8000 });
    check('soạn bằng mẫu thứ hai (B) cho bé Bảo An', /\[TEST\] Tháng B/.test(await page.locator('#bc-than').innerText()));
    await page.click('#bc-quay');
    await page.waitForSelector('#bc-mau', { timeout: 8000 });
    check('quay lại vẫn đúng mẫu B, bé Bảo An "Cô đang soạn"',
      await page.inputValue('#bc-mau') === B && /Cô đang soạn/.test(await page.locator('[data-be="s1"]').innerText()));

    await chonVaCho(page, '#bc-mau', A);
    const s1 = await page.locator('[data-be="s1"]').innerText();
    check('đổi sang mẫu A: bé Bảo An "Chưa soạn" theo mẫu A, có nút Soạn', /Chưa soạn/.test(s1) && await page.locator('[data-tao="s1"]').count() === 1, s1);
    await page.click('[data-tao="s1"]');
    await page.waitForSelector('#bc-luu', { timeout: 8000 });
    check('soạn bằng mẫu A cho cùng bé, cùng kỳ', /\[TEST\] Tháng A/.test(await page.locator('#bc-than').innerText()));
    const cua = (await req('GET', `/api/baocaohoctap/cua-be?studentId=s1`, { cookie: GV })).data.ban || [];
    check('máy chủ: bé Bảo An có hai bản cùng kỳ, hai mẫu khác nhau', cua.length === 2 && new Set(cua.map(x => x.mauTen)).size === 2, cua);
    banA = await page.evaluate(() => App.views.baocaohoctap._banId);
    await page.click('#bc-quay');
    await page.waitForSelector('#bc-mau', { timeout: 8000 });

    await chonVaCho(page, '#bc-mau', NHO);
    const ngoai = await page.locator('[data-be="s1"]').innerText();
    check('mẫu nhà trẻ: bé 54 tháng ghi nhỏ "ngoài độ tuổi của mẫu" mà vẫn có nút Soạn',
      /ngoài độ tuổi của mẫu/.test(ngoai) && await page.locator('[data-tao="s1"]').count() === 1, ngoai);
    const mauChu = await page.locator('[data-be="s1"] .muted').evaluate(el => getComputedStyle(el).color);
    check('dòng "ngoài độ tuổi" màu trung tính (chữ phụ), không đỏ / cam', !/rgb\(2[0-5]\d, [0-9]{1,2}, /.test(mauChu), mauChu);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[4] Màn soạn: không còn "Cô kể thêm"; ô trả lời ngắn rộng; gửi duyệt không bị chặn');
  {
    // 390px trước: lượt 1280px gửi duyệt, bản khoá lại.
    for (const rong of [390, 1280]) {
      const { ctx, page } = await moTrang('giaovien', '123456', rong);
      await moSo(page);
      await page.evaluate((id) => { App.views.baocaohoctap._banId = id; App.route(); }, banA);
      await page.waitForSelector('#bc-luu', { timeout: 8000 });
      const man = await page.locator('#bc-than').innerText();
      check(`${rong}px: không còn khối "Cô kể thêm" và ba ô của nó`,
        !/Cô kể thêm|Báo cáo tổng hợp|Ở lớp cô sẽ làm tiếp|Ở nhà gia đình chơi cùng con/.test(man)
        && await page.locator('#bc-tong, #bc-lop, #bc-nha').count() === 0, man.slice(-300));
      const ngan = await soVoiThe(page, 'input[data-chu]');
      check(`${rong}px: ô "Trả lời ngắn" rộng gần bằng thẻ (≥ 90%), có viền và đệm như ô khác`,
        ngan && ngan.w >= 0.9 * ngan.the && ngan.vien >= 1 && ngan.dem >= 8, ngan);
      check(`${rong}px: không cuộn ngang`, await khongCuonNgang(page));
      if (rong === 1280) {
        await page.click('[data-chon-cua] button[data-chon="Đang tập"]');
        await page.fill('input[data-chu]', 'Con tự cất giày lên kệ.');
        await page.click('[data-muc-cua] button[data-muc="da-vung"]');
        await page.click('#bc-gui');
        await page.waitForTimeout(1200);
        const b = (await req('GET', `/api/baocaohoctap/ban/${banA}`, { cookie: GV })).data.ban;
        check('có mức "Đã vững" + lựa chọn, không có việc ở lớp / ở nhà → gửi quản lý duyệt được',
          b.buoc === 'cho-duyet' && (b.dong || []).some(x => x.chu === 'Con tự cất giày lên kệ.'), b.buoc);
      }
      await ctx.close();
    }

    // Bản cũ (soạn trước 02/12) có chữ ở hai trong ba ô: chỉ hai ô ấy hiện.
    const cu = (await req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
      studentId: 's1', mauId: B, tuNgay: KY.tu, denNgay: KY.den } })).data.ban;
    await req('PUT', `/api/baocaohoctap/ban/${cu.id}`, { cookie: GV, body: {
      tongHop: 'Tháng này con vui vẻ.', oNhaChoiGi: 'Cùng con xếp giày ở nhà.' } });
    const { ctx, page } = await moTrang('giaovien', '123456', 1280);
    await moSo(page);
    await page.evaluate((id) => { App.views.baocaohoctap._banId = id; App.route(); }, cu.id);
    await page.waitForSelector('#bc-luu', { timeout: 8000 });
    check('bản cũ: cô vẫn thấy chữ cũ ở ô tổng hợp và ô ở nhà',
      await page.inputValue('#bc-tong') === 'Tháng này con vui vẻ.' && await page.inputValue('#bc-nha') === 'Cùng con xếp giày ở nhà.');
    check('bản cũ: ô trống ("Ở lớp cô sẽ làm tiếp") không hiện', await page.locator('#bc-lop').count() === 0);
    await page.fill('#bc-tong', 'Tháng này con vui vẻ và hợp tác.');
    await page.click('#bc-luu');
    await page.waitForTimeout(800);
    const sau = (await req('GET', `/api/baocaohoctap/ban/${cu.id}`, { cookie: GV })).data.ban;
    check('bản cũ: sửa chữ cũ rồi lưu được, ô không hiện thì giữ nguyên',
      sau.tongHop === 'Tháng này con vui vẻ và hợp tác.' && sau.oNhaChoiGi === 'Cùng con xếp giày ở nhà.' && sau.oLopLamGi === '', sau);
    await ctx.close();
    await req('POST', `/api/baocaohoctap/ban/${cu.id}/gui`, { cookie: HT, body: {} });

    const ph = await moTrang('phuhuynh', '123456', 390);
    await ph.page.evaluate(() => { location.hash = '#/baocaohoctap'; });
    await ph.page.waitForSelector('[data-mo]', { timeout: 8000 });
    await ph.page.locator('[data-mo]', { hasText: '[TEST] Tháng B' }).first().click();
    await ph.page.waitForTimeout(1000);
    const doc = await ph.page.locator('#view').innerText();
    check('gia đình đọc bản cũ: vẫn thấy chữ cũ', /Tháng này con vui vẻ và hợp tác\./.test(doc) && /Cùng con xếp giày ở nhà\./.test(doc), doc.slice(0, 400));
    await ph.ctx.close();
  }

  // =========================================================================
  console.log('\n[5] Loại thể chất: chọn loại → mẫu → soạn');
  {
    const { ctx, page } = await moTrang('giaovien', '123456', 390);
    await moSo(page);
    await chonVaCho(page, '#bc-loai', 'thechat');
    const mau = await page.locator('#bc-mau option').allInnerTexts();
    // Đ281: trường chưa có mẫu thể chất thì máy tạo sẵn "Báo cáo thể chất
    // tháng" lúc khởi động — ô mẫu nay có cả mẫu ấy; bài chọn đúng mẫu [TEST].
    check('loại thể chất: ô mẫu chỉ có mẫu thể chất, có mẫu [TEST]',
      mau.some(t => /\[TEST\] Thể chất/.test(t)) && mau.every(t => /thể chất/i.test(t)), mau);
    const giaTriPe = await page.locator('#bc-mau option', { hasText: '[TEST] Thể chất' }).first().getAttribute('value');
    await page.selectOption('#bc-mau', giaTriPe);
    await page.click('[data-tao="s3"]');
    await page.waitForSelector('#bc-luu', { timeout: 8000 });
    check('soạn bản thể chất cho bé Gia Hân', /\[TEST\] Thể chất/.test(await page.locator('#bc-than').innerText()));
    await page.click('#bc-quay');
    await page.waitForSelector('#bc-loai', { timeout: 8000 });
    check('quay lại vẫn ở loại thể chất', await page.inputValue('#bc-loai') === 'thechat');
    check('390px: không cuộn ngang', await khongCuonNgang(page));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[6] Bản của mẫu đã tắt vẫn mở được từ Sổ của nhóm');
  {
    const TAT = await taoMau('thang', '[TEST] Mẫu sẽ tắt', 0, 72, [{ nhom: 'I', tieuDe: 'Lưu ý', kieu: 'chu' }]);
    const ban = (await req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
      studentId: 's4', mauId: TAT, tuNgay: KY.tu, denNgay: KY.den } })).data?.ban;
    const tat = await req('PUT', `/api/baocaohoctap/mau/${TAT}`, { cookie: HT, body: { active: false } });
    check('đối chứng — bé Đức Anh có bản theo mẫu, rồi nhà trường tắt mẫu ấy', !!ban?.id && tat.data?.mau?.active === false, tat.data?.mau);
    const { ctx, page } = await moTrang('giaovien', '123456', 390);
    await moSo(page);
    const mau = await page.locator('#bc-mau option').allInnerTexts();
    check('mẫu đã tắt không có trong ô chọn mẫu để soạn', !mau.some(t => /Mẫu sẽ tắt/.test(t)), mau);
    const nut = page.locator('[data-be="s4"] [data-mo]', { hasText: 'mẫu đã tắt' });
    check('thẻ bé Đức Anh có nút mở bản của mẫu đã tắt, kèm tên mẫu',
      await nut.count() === 1 && /\[TEST\] Mẫu sẽ tắt/.test(await nut.innerText()), await page.locator('[data-be="s4"]').innerText());
    await nut.click();
    await page.waitForSelector('#bc-luu', { timeout: 8000 });
    check('bấm vào mở đúng bản ấy', await page.evaluate(() => App.views.baocaohoctap._banId) === ban.id);
    await ctx.close();
  }

  check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
} catch (err) {
  check(`bài chạy hết không lỗi: ${err.message}`, false, err.stack);
} finally {
  await browser.close();
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
}
tongKet();
