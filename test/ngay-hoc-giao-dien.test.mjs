// Bài canh giao diện ĐƠN VỊ 4 của Đ263: màn Ngày học & thứ Bảy, màn Điểm danh
// và trang chủ theo NGÀY HỌC CỦA TỪNG BÉ. Trình duyệt thật, khổ điện thoại 390px.
//
// Chạy bằng:  node test/ngay-hoc-giao-dien.test.mjs
//
// Đồng hồ máy chủ (CASA_GIO_THU) và đồng hồ trình duyệt (`context.clock`) đặt
// KHỚP NHAU ở mỗi giai đoạn: màn Điểm danh hỏi "hôm nay" theo điện thoại (nút
// chấm chỉ có cho hôm nay), còn sổ hỏi theo máy chủ. Lệch hai đồng hồ là bài
// đo một màn "ngày đã khoá" thay vì màn thật.
//
//   A. thứ Bảy 05/12/2026 10h30 — văn phòng cơ sở 1 khai học bù, tạo đợt, tích
//      bé; Điểm danh chỉ hiện bé đăng ký, bé khác trong mục gập vẫn chấm được;
//      chốt sổ chỉ ghi bé có học; gia đình bé đăng ký thấy "Cô chưa điểm danh
//      hôm nay", gia đình bé không đăng ký thì không; lưới bé của cô.
//   B. thứ Hai 07/12 — đối chứng: màn y như trước.
//   C. thứ Bảy 12/12, phân hệ TẮT — màn y như trước Đ263.
//   D. Chủ nhật 13/12 — ngày học bù cơ sở 1 vừa khai ở A.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem,
  khoaVaoCoSo, datChucVu, batPhanHe, tatPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 7720);
const DIR = thuMucTam('ngay-hoc-giao-dien');

// Dữ liệu mẫu dựng theo đồng hồ 25/11 (như ngay-hoc-diem-danh): lịch điểm danh
// mẫu không chạm vào ngày nào bài này thử.
{
  const cu = process.env.CASA_GIO_THU;
  process.env.CASA_GIO_THU = '2026-11-25T09:00';
  try { sinhDuLieu(DIR); } finally {
    if (cu === undefined) delete process.env.CASA_GIO_THU; else process.env.CASA_GIO_THU = cu;
  }
}
batPhanHe(DIR, ['xinphep', 'diemdanh', 'ngayhoc']);
const MK = { bgh: taoQuanTri(DIR, 'Ban Giám Hiệu', 'bgh'), vp1: taoQuanTri(DIR, 'Văn Phòng Một', 'vpcs1') };
daDoiMatKhau(DIR, 'bgh', 'vpcs1');
datChucVu(DIR, 'vpcs1', 'vanphong-coso');
khoaVaoCoSo(DIR, 'vpcs1', 'cs1');

function dongCuaNgay(ngay) {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true });
  const ds = c.prepare('SELECT studentId, status FROM attendance WHERE date = ?').all(ngay);
  c.close();
  return new Map(ds.map(r => [r.studentId, r.status]));
}

const browser = await chromium.launch({ executablePath: CHROMIUM });
const DT = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const loiJs = [];
let sv = null;
let gioThu = '';

async function giaiDoan(gio) {
  if (sv) sv.dung();
  await new Promise(r => setTimeout(r, 300));
  gioThu = gio;
  sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: gio } });
}

async function moTrang() {
  const ctx = await tatBannerMoiCai(await browser.newContext(DT));
  await ctx.clock.setSystemTime(new Date(`${gioThu}:00+07:00`));
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => { d.accept().catch(() => {}); });
  return { ctx, page };
}
async function dangNhap(page, u, p = '123456') {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid, #ph-hom-nay, .ph-than', { timeout: 10000 });
}
const moMan = async (page, hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
};
// Chữ của một phần tử, kể cả khi nó nằm trong mục đang gập (innerText của
// phần bị gập là rỗng).
const chu = (page, sel = '#view') => page.evaluate(
  s => ((document.querySelector(s) || {}).textContent || '').replace(/\s+/g, ' ').trim(), sel);
const dem = (page, sel) => page.locator(sel).count();
async function khongTran(page, ten) {
  const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(`${ten}: không tràn ngang ở khổ 390px`, tran <= 1, `tràn ${tran}px`);
}
const loiNoi = async (page) => (await page.locator('#toast-zone .toast').allInnerTexts()).join(' | ');
// Bé nằm trong mục gập "Bé khác của nhóm" hay trong danh sách chính.
const trongMucGap = (page, id) => page.evaluate(i => !!document.querySelector(`[data-be-khac] #att-dong-${i}`), id);
const coDong = (page, id) => page.evaluate(i => !!document.getElementById(`att-dong-${i}`), id);

async function theHomNayGiaDinh(page) {
  await page.waitForFunction(() => !document.querySelector('#ph-hom-nay .ph-dang-nap'), null, { timeout: 10000 });
  return page.evaluate(() => (document.querySelector('#ph-hom-nay') || {}).innerText || '');
}

try {
  // =========================================================================
  console.log('\n[A] Thứ Bảy 05/12/2026, 10h30');
  await giaiDoan('2026-12-05T10:30');
  let dotId = '';
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'vpcs1', MK.vp1);
    check('đồng hồ trình duyệt khớp máy chủ: hôm nay 2026-12-05',
      await page.evaluate(() => UI.todayStr()) === '2026-12-05', await page.evaluate(() => UI.todayStr()));
    check('trang chủ văn phòng: ô Ngày học gộp vào màn Điểm danh (không có ô riêng)',
      await dem(page, '[data-tile-key="ngayhoc"]') === 0);

    // ---- Lối vào ----
    await moMan(page, '#/leave/lich-nghi');
    check('lịch nghỉ của trường có lối vào Ngày học bù & học thứ Bảy', await dem(page, '#ln-ngay-hoc') === 1);
    await moMan(page, '#/attendance');
    check('đầu màn Điểm danh của văn phòng có lối vào Ngày học', await dem(page, '#att-ngay-hoc') === 1);
    await page.click('#att-ngay-hoc');
    await page.waitForSelector('#ngh-the', { timeout: 8000 });
    check('bấm lối vào mở #/ngayhoc', page.url().endsWith('#/ngayhoc'), page.url());

    // ---- Ngày học bù ----
    await page.click('#ngh-them-bu');
    await page.fill('#ngh-ten', 'Học bù thử ngày thường');
    await page.fill('#ngh-ngay', '2026-12-08');
    await page.click('#ngh-luu-bu');
    await page.waitForTimeout(500);
    check('khai học bù vào thứ Ba: nguyên câu tiếng Việt của máy chủ',
      /thứ Hai – thứ Sáu, đã là ngày học/.test(await loiNoi(page)), await loiNoi(page));
    check('…và hộp vẫn mở để sửa', await dem(page, '#ngh-ten') === 1);
    await page.fill('#ngh-ngay', '2026-11-29');
    await page.click('#ngh-luu-bu');
    await page.waitForTimeout(500);
    check('khai học bù vào Chủ nhật đã qua: nguyên câu tiếng Việt của máy chủ',
      /Không khai ngày học bù cho ngày đã qua/.test(await loiNoi(page)), await loiNoi(page));
    await page.fill('#ngh-ten', 'Học bù Giỗ Tổ');
    await page.fill('#ngh-ngay', '2026-12-13');
    await page.fill('#ngh-ghichu', 'Bù cho ngày nghỉ lễ');
    check('văn phòng cơ sở: ô cơ sở bị khoá, không có chọn "Cả trường"', await dem(page, '#ngh-coso') === 0);
    await page.click('#ngh-luu-bu');
    await page.waitForSelector('[data-hoc-bu]', { timeout: 8000 });
    let ds = await chu(page, '#ngh-ds-bu');
    check('danh sách có ngày học bù vừa thêm, đúng thứ và cơ sở',
      /Học bù Giỗ Tổ/.test(ds) && /Chủ nhật, 13\/12\/2026/.test(ds) && /Cơ sở 1/.test(ds), ds);
    await khongTran(page, 'thẻ Ngày học bù');

    await page.click('[data-hoc-bu]');
    await page.fill('#ngh-ten', 'Học bù Giỗ Tổ (sáng)');
    await page.click('#ngh-luu-bu');
    await page.waitForTimeout(800);
    ds = await chu(page, '#ngh-ds-bu');
    check('sửa tên ngày học bù', /Học bù Giỗ Tổ \(sáng\)/.test(ds), ds);

    await page.click('#ngh-them-bu');
    await page.fill('#ngh-ten', 'Học bù sẽ xoá');
    await page.fill('#ngh-ngay', '2026-12-20');
    await page.click('#ngh-luu-bu');
    await page.waitForTimeout(800);
    check('thêm ngày học bù thứ hai', await dem(page, '[data-hoc-bu]') === 2);
    await page.locator('[data-hoc-bu]', { hasText: 'Học bù sẽ xoá' }).click();
    await page.click('#ngh-xoa-bu');
    await page.click('#ngh-xoa-ok');
    await page.waitForTimeout(800);
    ds = await chu(page, '#ngh-ds-bu');
    check('xoá ngày học bù chưa tới', !/Học bù sẽ xoá/.test(ds) && /Giỗ Tổ/.test(ds), ds);

    // ---- Đợt học thứ Bảy ----
    await page.click('#ngh-the [data-the="thu-bay"]');
    await page.waitForSelector('#ngh-them-dot', { timeout: 8000 });
    await page.click('#ngh-them-dot');
    await page.fill('#ngh-dot-ten', 'Ngoại khoá thứ Bảy HK1');
    await page.fill('#ngh-dot-tu', '2026-11-28');
    await page.fill('#ngh-dot-den', '2027-01-16');
    await page.click('#ngh-luu-dot');
    await page.waitForTimeout(500);
    check('tạo đợt bắt đầu từ ngày đã qua: nguyên câu tiếng Việt của máy chủ, hộp vẫn mở',
      /không bắt đầu được từ một ngày đã qua/.test(await loiNoi(page)) && await dem(page, '#ngh-dot-tu') === 1,
      await loiNoi(page));
    await page.fill('#ngh-dot-tu', '2026-12-05');
    await page.click('#ngh-luu-dot');
    await page.waitForSelector('#ngh-so-chon', { timeout: 8000 });
    dotId = decodeURIComponent(page.url().split('#/ngayhoc/dot/')[1] || '');
    check('tạo đợt xong mở thẳng màn tích bé', !!dotId, page.url());
    check('màn đợt: chưa chọn bé nào', /Chưa chọn bé nào/.test(await chu(page, '#ngh-so-chon')));
    check('màn đợt nói rõ số thứ Bảy', /7 thứ Bảy trong đợt/.test(await chu(page, '#ngh-dot-tom-tat')),
      await chu(page, '#ngh-dot-tom-tat'));
    const nhom = await page.locator('[data-nhom]').evaluateAll(ns => ns.map(n => n.dataset.nhom).sort().join(','));
    check('bé xếp theo nhóm lớp của cơ sở 1', nhom === 'c1,c2,c4', nhom);
    check('nút Lưu khoá khi chưa đổi gì', await page.locator('#ngh-luu-be').isDisabled());

    await page.fill('#ngh-tim', 'gia han');
    await page.waitForTimeout(200);
    const hien = await page.locator('[data-dong-be]').evaluateAll(ds2 => ds2.filter(d => d.style.display !== 'none').map(d => d.dataset.dongBe));
    check('ô tìm tên (không dấu) chỉ còn bé Phạm Gia Hân', hien.join(',') === 's3', hien);
    await page.check('input[data-be="s3"]');
    await page.fill('#ngh-tim', '');
    await page.waitForTimeout(200);
    await page.check('input[data-be="s6"]');
    check('hiện rõ số bé đã chọn', /Đã chọn 2 bé/.test(await chu(page, '#ngh-so-chon')), await chu(page, '#ngh-so-chon'));
    check('số bé đã chọn của nhóm Chồi 2', /2\/5 bé/.test(await chu(page, '[data-so-nhom="c1"]')));
    await page.click('[data-chon-nhom="c4"]');
    check('"Chọn cả nhóm" Nhà trẻ 1 tích đủ 3 bé', /Đã chọn 5 bé/.test(await chu(page, '#ngh-so-chon')),
      await chu(page, '#ngh-so-chon'));
    check('…nút đổi thành "Bỏ chọn cả nhóm"', /Bỏ chọn cả nhóm/.test(await chu(page, '[data-chon-nhom="c4"]')));
    await page.click('[data-chon-nhom="c4"]');
    check('bấm lần nữa bỏ chọn cả nhóm', /Đã chọn 2 bé/.test(await chu(page, '#ngh-so-chon')));
    check('nút Lưu nói số thay đổi', /Lưu \(2 thay đổi\)/.test(await chu(page, '#ngh-luu-be')), await chu(page, '#ngh-luu-be'));
    await khongTran(page, 'màn tích bé của đợt');
    const guiDi = page.waitForRequest(r => r.method() === 'PUT' && r.url().includes(`/api/ngayhoc/dot/`) && r.url().endsWith('/be'));
    await page.click('#ngh-luu-be');
    const than = JSON.parse((await guiDi).postData() || '{}');
    check('nút Lưu gửi them/bot', (than.them || []).sort().join(',') === 's3,s6' && (than.bot || []).length === 0, than);
    await page.waitForTimeout(900);
    check('mở lại: s3 và s6 đã tích',
      await page.isChecked('input[data-be="s3"]') && await page.isChecked('input[data-be="s6"]')
      && !(await page.isChecked('input[data-be="s1"]')));
    const api = await page.evaluate(id => API.get(`/api/ngayhoc/dot/${encodeURIComponent(id)}/be`), dotId);
    const daChon = api.nhom.flatMap(n => n.be).filter(b => b.daChon).map(b => b.id).sort().join(',');
    check('máy chủ ghi đúng hai bé', daChon === 's3,s6', daChon);

    await moMan(page, '#/ngayhoc/thu-bay');
    const dong = await chu(page, '#ngh-ds-dot');
    check('danh sách đợt: tên, khoảng ngày, số bé, số thứ Bảy',
      /Ngoại khoá thứ Bảy HK1/.test(dong) && /05\/12\/2026 – 16\/01\/2027/.test(dong) && /2 bé · 7 thứ Bảy/.test(dong), dong);
    await khongTran(page, 'thẻ Học thứ Bảy');

    // ---- Điểm danh thứ Bảy của văn phòng ----
    await moMan(page, '#/attendance');
    check('thẻ "Thứ Bảy — học thêm: <tên đợt>"',
      /Thứ Bảy — học thêm: Ngoại khoá thứ Bảy HK1/.test(await chu(page, '#att-thu-bay')), await chu(page, '#att-thu-bay'));
    check('không có thẻ học bù hôm nay', await dem(page, '#att-hoc-bu') === 0);
    check('bảng rà soát: cần gọi đúng 2 bé đăng ký', /Cần gọi xác nhận: 2 bé/.test(await chu(page)), await chu(page));
    check('dòng xám: 9 bé khác hôm nay không học',
      /9 bé khác hôm nay không học/.test(await chu(page, '#att-khong-phai-ngay-hoc')), await chu(page, '#att-khong-phai-ngay-hoc'));
    check('s3, s6 ở danh sách chính', await coDong(page, 's3') && !(await trongMucGap(page, 's3'))
      && await coDong(page, 's6') && !(await trongMucGap(page, 's6')));
    check('s1, s4, s5 trong mục gập "Bé khác của nhóm"',
      await trongMucGap(page, 's1') && await trongMucGap(page, 's4') && await trongMucGap(page, 's5'));
    const tomTatGap = await chu(page, 'details.card:has(#att-dong-s3) [data-be-khac] > summary');
    check('mục gập ghi "Bé khác của nhóm — hôm nay không học (3 bé)"',
      /Bé khác của nhóm — hôm nay không học \(3 bé\)/.test(tomTatGap), tomTatGap);
    check('nhóm Lá 1 không bé nào học hôm nay',
      /Hôm nay không bé nào học/.test(await chu(page, 'details.card:has(#att-dong-s2) > summary')));
    await page.locator('details.card:has(#att-dong-s3) > summary').click();
    await page.locator('details.card:has(#att-dong-s3) [data-be-khac] > summary').click();
    await page.click('[data-viec-khac="s4"]');
    await page.click('#att-sua-present');
    await page.waitForTimeout(800);
    check('bé không đăng ký (s4) vẫn chấm được có mặt', dongCuaNgay('2026-12-05').get('s4') === 'present',
      [...dongCuaNgay('2026-12-05')]);
    await khongTran(page, 'Điểm danh thứ Bảy của văn phòng');
    await ctx.close();
  }

  // ---- Gia đình, trước khi chốt sổ ----
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'phuhuynh2');
    const the = await theHomNayGiaDinh(page);
    check('gia đình bé đăng ký (s3): "Cô chưa điểm danh hôm nay"', /Cô chưa điểm danh hôm nay/.test(the), the);
    await ctx.close();
  }
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'ph.lan');
    const the = await theHomNayGiaDinh(page);
    check('gia đình bé không đăng ký (s5): không có dòng "Cô chưa điểm danh"', !/Cô chưa điểm danh/.test(the), the);
    await ctx.close();
  }

  // ---- Cô nhóm Chồi 2 ----
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'giaovien');
    await page.waitForSelector('.be-chip', { timeout: 10000 });
    const s1 = page.locator('.be-chip[onclick*="moBe(\'s1\')"]');
    const s3 = page.locator('.be-chip[onclick*="moBe(\'s3\')"]');
    check('lưới bé của cô: bé không học ghi "Không học hôm nay"',
      /Không học hôm nay/.test(await s1.innerText()) && /Không học hôm nay/.test(await s1.getAttribute('title')),
      await s1.getAttribute('title'));
    // Ngày học của từng bé ở lưới này đến từ /api/dashboard/hom-nay (`be[].ngayHoc`).
    const mau = await page.evaluate(() => {
      const o = document.querySelector('.be-chip[onclick*="moBe(\'s1\')"] .be-chip-khong-hoc');
      return o ? getComputedStyle(o).color : '(không có chữ)';
    });
    const mauMuted = await page.evaluate(() => {
      const o = document.createElement('span'); o.style.color = 'var(--muted)'; document.body.appendChild(o);
      const c = getComputedStyle(o).color; o.remove(); return c;
    });
    check('…chữ màu trung tính (màu chữ phụ, không màu cảnh báo)', mau === mauMuted, { mau, mauMuted });
    check('bé đăng ký (s3) không mang chữ ấy', !/Không học hôm nay/.test(await s3.getAttribute('title')),
      await s3.getAttribute('title'));
    check('bé đã chấm (s4) không mang chữ ấy',
      await page.locator('.be-chip[onclick*="moBe(\'s4\')"] .be-chip-khong-hoc').count() === 0);

    await moMan(page, '#/attendance');
    check('màn Điểm danh của cô: s3, s6 ở danh sách chính, s1 và s5 trong mục gập',
      !(await trongMucGap(page, 's3')) && !(await trongMucGap(page, 's6'))
      && await trongMucGap(page, 's1') && await trongMucGap(page, 's5'));
    check('màn của cô cũng có thẻ học thứ Bảy', await dem(page, '#att-thu-bay') === 1);
    check('ô "Chưa điểm danh" chỉ đếm bé có học (2)', (await chu(page, '#att-so-chua')) === '2', await chu(page, '#att-so-chua'));
    check('không mời "Cả nhóm có mặt" khi có bé không học', await dem(page, '.dd-ca-nhom') === 0);
    check('khối cần gọi của cô: 2 bé', /2 bé chưa có điểm danh/.test(await chu(page, '#att-co-can-goi')),
      await chu(page, '#att-co-can-goi'));
    await khongTran(page, 'Điểm danh thứ Bảy của cô');
    await ctx.close();
  }

  // ---- Văn phòng chốt sổ vắng ----
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'vpcs1', MK.vp1);
    await moMan(page, '#/attendance');
    await page.click('#att-can-goi > summary');
    check('nút chốt sổ nói đúng số bé có học', /Chốt sổ vắng cho 2 bé/.test(await chu(page, '#att-chot-vang')),
      await chu(page, '#att-chot-vang'));
    await page.click('#att-chot-vang');
    // 9 bé không học, trừ s4 đã được chấm có mặt ở trên.
    check('hộp chốt sổ nói rõ bé không học (chưa có dòng) không bị ghi',
      /8 bé hôm nay không học — sổ không ghi gì/.test(await chu(page, '#modal-overlay')), await chu(page, '#modal-overlay'));
    await page.click('#att-chot-dong-y');
    await page.waitForSelector('#att-ket-qua-chot', { timeout: 8000 });
    check('màn báo lại lời của máy chủ (thứ Bảy — chỉ bé đăng ký được ghi)',
      /Hôm nay thứ Bảy — chỉ bé đăng ký học thứ Bảy/.test(await chu(page, '#att-ket-qua-chot')), await chu(page, '#att-ket-qua-chot'));
    const so = dongCuaNgay('2026-12-05');
    check('chốt sổ chỉ ghi bé có học: s3, s6 nghỉ không phép',
      so.get('s3') === 'absent_unexcused' && so.get('s6') === 'absent_unexcused', [...so]);
    check('…s4 giữ có mặt, bé không học không có dòng', so.get('s4') === 'present' && so.size === 3, [...so]);
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[B] Thứ Hai 07/12 — đối chứng');
  await giaiDoan('2026-12-07T10:30');
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'vpcs1', MK.vp1);
    await moMan(page, '#/attendance');
    check('không thẻ học bù, không thẻ thứ Bảy, không mục gập',
      await dem(page, '#att-hoc-bu') === 0 && await dem(page, '#att-thu-bay') === 0 && await dem(page, '[data-be-khac]') === 0);
    check('rà soát: cần gọi cả 11 bé cơ sở 1 như luật cũ', /Cần gọi xác nhận: 11 bé/.test(await chu(page)), await chu(page));
    check('không có dòng "không học"', await dem(page, '#att-khong-phai-ngay-hoc') === 0);
    await ctx.close();
  }
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'ph.lan');
    check('gia đình s5: "Cô chưa điểm danh hôm nay" như mọi ngày thường',
      /Cô chưa điểm danh hôm nay/.test(await theHomNayGiaDinh(page)));
    await ctx.close();
  }
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'giaovien');
    await page.waitForSelector('.be-chip', { timeout: 10000 });
    check('lưới bé của cô: không bé nào "Không học hôm nay"', await dem(page, '.be-chip-khong-hoc') === 0);
    await moMan(page, '#/attendance');
    check('màn của cô còn nút "Cả nhóm có mặt"', await dem(page, '.dd-ca-nhom') === 1);
    check('ô "Chưa điểm danh" đếm cả 5 bé', (await chu(page, '#att-so-chua')) === '5', await chu(page, '#att-so-chua'));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[C] Thứ Bảy 12/12 — phân hệ Ngày học TẮT');
  sv.dung();
  tatPhanHe(DIR, ['ngayhoc']);
  await giaiDoan('2026-12-12T10:30');
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'vpcs1', MK.vp1);
    await moMan(page, '#/attendance');
    check('không lối vào Ngày học', await dem(page, '#att-ngay-hoc') === 0);
    check('không thẻ thứ Bảy, không mục gập', await dem(page, '#att-thu-bay') === 0 && await dem(page, '[data-be-khac]') === 0);
    check('thẻ "Thứ Bảy, Chủ nhật không cần rà soát" như trước',
      /Thứ Bảy, Chủ nhật không cần rà soát/.test(await chu(page, '#att-ngay-khong-hoc')));
    check('mọi bé của Chồi 2 trong danh sách nhóm như trước',
      /0\/5 đã điểm danh/.test(await chu(page, 'details.card:has(#att-dong-s3) > summary')));
    await moMan(page, '#/leave/lich-nghi');
    check('lịch nghỉ: không lối vào Ngày học', await dem(page, '#ln-ngay-hoc') === 0);
    await moMan(page, '#/ngayhoc');
    check('mở thẳng #/ngayhoc: không có màn khai', await dem(page, '#ngh-the') === 0);
    await ctx.close();
  }
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'phuhuynh2');
    check('gia đình s3 (có đăng ký): phân hệ tắt thì về luật cũ, không "Cô chưa điểm danh"',
      !/Cô chưa điểm danh/.test(await theHomNayGiaDinh(page)));
    await ctx.close();
  }

  // =========================================================================
  console.log('\n[D] Chủ nhật 13/12 — ngày học bù cơ sở 1');
  sv.dung();
  batPhanHe(DIR, ['ngayhoc']);
  await giaiDoan('2026-12-13T10:30');
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'vpcs1', MK.vp1);
    await moMan(page, '#/attendance');
    check('thẻ "Hôm nay học bù: <tên>"',
      /Hôm nay học bù: Học bù Giỗ Tổ \(sáng\)/.test(await chu(page, '#att-hoc-bu')), await chu(page, '#att-hoc-bu'));
    check('ngày học bù: mọi bé cơ sở 1 ở danh sách chính, không mục gập', await dem(page, '[data-be-khac]') === 0);
    check('rà soát: cần gọi cả 11 bé', /Cần gọi xác nhận: 11 bé/.test(await chu(page)), await chu(page));
    await khongTran(page, 'Điểm danh ngày học bù');
    await ctx.close();
  }
  {
    const { ctx, page } = await moTrang();
    await dangNhap(page, 'ph.lan');
    check('gia đình s5 ngày học bù: "Cô chưa điểm danh hôm nay"',
      /Cô chưa điểm danh hôm nay/.test(await theHomNayGiaDinh(page)));
    await ctx.close();
  }

  check('không có lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
} catch (e) {
  check(`bài chạy hết không vấp (${e.message.split('\n')[0]})`, false, e.stack);
} finally {
  await browser.close();
  if (sv) sv.dung();
  donThuMucTam(DIR);
}
tongKet();
