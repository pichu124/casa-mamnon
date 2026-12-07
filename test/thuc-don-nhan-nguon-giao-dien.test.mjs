// Bài giao diện NHÃN NGUỒN Ở TUẦN ĐÃ CÔNG BỐ (phiếu thử thay trường 07/12), máy tính 1280px.
//
// Cần trình duyệt Playwright. Chạy bằng:  node test/thuc-don-nhan-nguon-giao-dien.test.mjs
//
// Trường báo: xếp "[TEST] Mẫu tuần A" vào tháng 12 ở thẻ Thực đơn dự kiến, công
// bố một tuần, mở thẻ Thực đơn tuần ấy thì MỌI ngày mang nhãn "Đã chỉnh riêng
// tuần này" và dòng nguồn ghi "Tuần này chưa xếp thực đơn mẫu" — dù món đúng y
// mẫu. Công bố chốt món mẫu thành dòng thật (Đ268); dòng ấy vẫn là món của mẫu.
//
//   1. Văn phòng cơ sở 1, tuần sau chưa công bố: mọi ngày "Theo [TEST] Mẫu tuần A".
//   2. Bấm "Lưu và công bố ngay": nhãn và dòng nguồn giữ nguyên như trước khi công bố.
//   3. Sửa món thứ Tư (có lý do): CHỈ thứ Tư "Đã chỉnh riêng tuần này" + "Khác
//      thực đơn mẫu (…)" + "Lấy lại theo mẫu"; dòng nguồn "4 ngày; 1 ngày đã có bản riêng".
//   4. Bản dùng chung (Ban Giám Hiệu): công bố tuần đang theo mẫu dùng chung —
//      nhãn vẫn "Theo <mẫu>", không "Đã chỉnh riêng".
//
// Máy chủ chạy ĐỒNG HỒ THỬ thứ Tư 09/12/2026 10:00; trình duyệt cùng giờ.
import { chromium } from 'playwright';
import path from 'path';
import Database from 'better-sqlite3';
import {
  dungMayChu, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, datChucVu, khoaVaoCoSo, daDoiMatKhau,
  taoBoDem, taoReq, taoLogin, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const GIO_THU = '2026-12-09T10:00';
const B = '2026-12-14';   // tuần sau, cơ sở 1 (chưa công bố)
const C = '2026-12-28';   // tuần của bản dùng chung
const T4B = '2026-12-16';
const TEN = '[TEST] Mẫu tuần A';
const TEN_CHUNG = '[TEST] Mẫu dùng chung';
process.env.CASA_GIO_THU = GIO_THU;

const bua5 = (nhan, i) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${nhan} T${i + 2}`] },
  { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30', items: [`Phụ sáng ${nhan} T${i + 2}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${nhan} T${i + 2}`, 'Canh rau'] },
  { type: 'snack', label: 'Bữa phụ chiều', time: '14:00', items: [`Phụ chiều ${nhan} T${i + 2}`] },
  { type: 'milk', label: 'Bữa sữa chiều', time: '15:30', items: ['Sữa tươi'] },
];
const ngayMau = (nhan) => Object.fromEntries([0, 1, 2, 3, 4].map(i => [String(i), bua5(nhan, i)]));
const congNgay = (s, n) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const NGAY_B = [0, 1, 2, 3, 4].map(i => congNgay(B, i));

const DIR = thuMucTam('thuc-don-nhan-nguon-giao-dien');
sinhDuLieu(DIR);
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  c.prepare('DELETE FROM menus WHERE date >= ?').run(B);
  c.prepare('DELETE FROM menu_campus WHERE date >= ?').run(B);
  c.close();
}
const mkVp = taoQuanTri(DIR, 'Văn Phòng Cơ Sở 1', 'tdnn_vp');
datChucVu(DIR, 'tdnn_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'tdnn_vp', 'cs1');
const mkQt = taoQuanTri(DIR, 'Ban Giám Hiệu', 'tdnn_qt');
daDoiMatKhau(DIR, 'tdnn_vp', 'tdnn_qt');
const doc = (sql, ...p) => { const c = new Database(CSDL, { readonly: true }); try { return c.prepare(sql).all(...p); } finally { c.close(); } };

const { BASE, dung } = await dungMayChu({ port: Number(process.env.TEST_PORT || 9790), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const { check, tongKet } = taoBoDem();
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moTrang() {
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 1280, height: 900 } }));
  await ctx.clock.setFixedTime(new Date('2026-12-09T03:00:00Z'));   // 10:00 giờ Việt Nam
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  page.on('dialog', d => d.accept());
  return { ctx, page };
}
async function dangNhap(page, u, p) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 8000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 8000 });
}
const choToast = async (page, re) => {
  await page.waitForFunction((s) => [...document.querySelectorAll('.toast')].some(t => new RegExp(s).test(t.textContent || '')),
    re.source, { timeout: 10000 }).catch(() => {});
  return (await page.locator('.toast').allInnerTexts()).join(' | ');
};
// Mở thẻ Thực đơn tuần của tuần bắt đầu bằng `thuHai` (qua "Mở tuần" bằng liên kết ?tuan=).
async function moTuan(page, thuHai) {
  await page.goto(BASE + `/#/menu/tuan/${thuHai}`, { waitUntil: 'networkidle' });
  await page.waitForFunction((d) => document.querySelector(`.o-ngay[data-ngay="${d}"] .o-ngay-nhan`)
    && document.querySelector('#mn-nguon .mn-nguon'), thuHai, { timeout: 8000 });
}
const nhanCacNgay = (page, ds) => Promise.all(ds.map(d => page.locator(`.o-ngay[data-ngay="${d}"] .o-ngay-nhan`).innerText()));
const dongNguon = (page) => page.locator('#mn-nguon').innerText();

try {
  const req = taoReq(BASE);
  const vp = (await taoLogin(req)('tdnn_vp', mkVp)).cookie;
  const tao = await req('POST', '/api/menu/mau', { cookie: vp, body: { ten: TEN, ngay: ngayMau('A') } });
  const mauA = tao.data.mau;
  const thang = (await req('GET', '/api/menu/du-kien-thang?thang=2026-12', { cookie: vp })).data;
  const xep = await req('PUT', '/api/menu/du-kien-thang', { cookie: vp, body: { thang: '2026-12',
    tuan: thang.tuan.map(t => ({ thuHai: t.thuHai, mauId: t.thuHai >= B ? mauA.id : null })) } });
  check('bối cảnh: văn phòng cơ sở 1 tạo mẫu, xếp vào tháng 12 từ tuần 14/12', tao.status === 201 && xep.status === 200, [tao.data, xep.data]);

  console.log('\n[1] Tuần sau chưa công bố: mọi ngày theo mẫu');
  const { ctx, page } = await moTrang();
  await dangNhap(page, 'tdnn_vp', mkVp);
  await moTuan(page, B);
  const truoc = await nhanCacNgay(page, NGAY_B);
  check(`chưa công bố: 5 ngày ghi "Theo ${TEN}"`, truoc.every(t => t.includes(`Theo ${TEN}`)), truoc);
  check('…dòng nguồn nêu tên mẫu', (await dongNguon(page)).includes(`${TEN} (5 ngày)`), await dongNguon(page));

  console.log('\n[2] Bấm "Lưu và công bố ngay": nhãn giữ nguyên như trước khi công bố');
  await page.click('#td-luu-cong-bo');
  const tCb = await choToast(page, /công bố/i);
  await page.waitForFunction(() => /Đã công bố/.test(document.getElementById('mn-trang-thai-cong-bo')?.textContent || '')
    && document.getElementById('td-luu-dieu-chinh'), null, { timeout: 8000 }).catch(() => {});
  check('công bố được tuần 14/12', doc("SELECT COUNT(*) AS n FROM menu_cong_bo WHERE campusId = 'cs1' AND thuHai = ?", B)[0].n === 1, tCb);
  check('…công bố chốt món mẫu thành dòng thật của cơ sở 1 (Đ268, không đổi)',
    doc("SELECT COUNT(*) AS n FROM menu_campus WHERE campusId = 'cs1' AND date BETWEEN ? AND ?", B, congNgay(B, 4))[0].n === 5);
  const sau = await nhanCacNgay(page, NGAY_B);
  check(`đã công bố: 5 ngày vẫn ghi "Theo ${TEN}", không "Đã chỉnh riêng"`,
    sau.every(t => t.includes(`Theo ${TEN}`) && !t.includes('Đã chỉnh riêng')), sau);
  const nguonSau = await dongNguon(page);
  check('…dòng nguồn nêu tên mẫu đang xếp, không "chưa xếp thực đơn mẫu"',
    nguonSau.includes(`${TEN} (5 ngày)`) && !/chưa xếp thực đơn mẫu/.test(nguonSau), nguonSau);
  check('…không ngày nào "Khác thực đơn mẫu"', await page.locator('.mn-khac-mau').count() === 0);

  console.log('\n[3] Sửa món thứ Tư sau công bố: chỉ thứ Tư "Đã chỉnh riêng"');
  await page.fill('#tt-mon-2-2', 'Cá hồi sốt cam\nCanh rau');
  await page.fill('#td-ly-do', 'Nhà cung cấp hết thịt');
  await page.click('#td-luu-dieu-chinh');
  const tSua = await choToast(page, /Đã lưu thực đơn/);
  await page.waitForFunction((d) => /Đã chỉnh riêng/.test(document.querySelector(`.o-ngay[data-ngay="${d}"] .o-ngay-nhan`)?.textContent || ''),
    T4B, { timeout: 8000 }).catch(() => {});
  check('lưu điều chỉnh được', /Đã lưu thực đơn cho 1 ngày/.test(tSua), tSua);
  const nhanSua = await nhanCacNgay(page, NGAY_B);
  check('thứ Tư "Đã chỉnh riêng tuần này"; bốn ngày còn lại "Theo mẫu"',
    nhanSua[2].includes('Đã chỉnh riêng tuần này')
    && [0, 1, 3, 4].every(i => nhanSua[i].includes(`Theo ${TEN}`) && !nhanSua[i].includes('Đã chỉnh riêng')), nhanSua);
  const khac = await page.locator('.mn-khac-mau').allInnerTexts();
  check('…chỉ thứ Tư có dòng "Khác thực đơn mẫu (…)" + nút "Lấy lại theo mẫu"', khac.length === 1
    && khac[0].includes(`Khác thực đơn mẫu (${TEN})`) && khac[0].includes('Lấy lại theo mẫu')
    && await page.locator(`.o-ngay[data-ngay="${T4B}"] .mn-khac-mau`).count() === 1, khac);
  const nguonSua = await dongNguon(page);
  check('…dòng nguồn: 4 ngày theo mẫu, 1 ngày đã có bản riêng', nguonSua.includes(`${TEN} (4 ngày)`) && nguonSua.includes('1 ngày đã có bản riêng'), nguonSua);
  await ctx.close();

  console.log('\n[4] Bản dùng chung đã công bố: ngày đúng mẫu dùng chung vẫn "Theo <mẫu>"');
  {
    const qt = (await taoLogin(req)('tdnn_qt', mkQt)).cookie;
    const mc = await req('POST', '/api/menu/mau', { cookie: qt, body: { ten: TEN_CHUNG, ngay: ngayMau('chung') } });
    const lich = await req('POST', '/api/menu/lich-xoay', { cookie: qt, body: { tuNgay: C, denNgay: congNgay(C, 6), thuTu: [mc.data.mau.id] } });
    const cb = await req('POST', '/api/menu/cong-bo', { cookie: qt, body: { tuan: C } });
    check('bối cảnh: mẫu dùng chung xếp tuần 28/12, công bố bản dùng chung tuần ấy',
      mc.status === 201 && lich.status === 201 && cb.status === 200, [mc.data, lich.data, cb.data]);
    check('…công bố chốt món mẫu thành dòng thật của bản dùng chung (Đ268, không đổi)',
      doc('SELECT COUNT(*) AS n FROM menus WHERE date BETWEEN ? AND ?', C, congNgay(C, 4))[0].n === 5);
    const { ctx: ctx2, page: p2 } = await moTrang();
    await dangNhap(p2, 'tdnn_qt', mkQt);
    await moTuan(p2, C);
    const nhan = await nhanCacNgay(p2, [0, 1, 2, 3, 4].map(i => congNgay(C, i)));
    check(`bản dùng chung: 5 ngày ghi "Theo ${TEN_CHUNG}", không "Đã chỉnh riêng"`,
      nhan.every(t => t.includes(`Theo ${TEN_CHUNG}`) && !t.includes('Đã chỉnh riêng')), nhan);
    check('…dòng nguồn nêu tên mẫu', (await dongNguon(p2)).includes(`${TEN_CHUNG} (5 ngày)`), await dongNguon(p2));
    await ctx2.close();
  }

  check('không có lỗi JavaScript nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  dung();
  donThuMucTam(DIR);
}
tongKet();
