// Bài canh GIAO DIỆN (390px) cho công tắc "cho gia đình xin rút chia sẻ ảnh" (Đ264e).
//
// Chạy bằng:  node test/rut-chia-se-anh-cong-tac-giao-dien.test.mjs
//
// Chủ dự án 01/12: bỏ hẳn tuỳ chọn rút ② — công tắc cấp trường, mặc định TẮT.
//
//   [1] Cô nhóm Chồi 2 (có bé s3 đang lưu "đã rút"): hộp kể kèm ảnh KHÔNG hỏi
//       "Trong ảnh có bé khác không?".
//   [2] Văn phòng cơ sở mở Sửa hồ sơ bé s3: mục ② không có ô chọn, không có
//       "Gia đình xin rút", chỉ một dòng "trường đang để mọi gia đình đồng ý chia
//       sẻ ảnh theo giấy nhập học"; ① ③ vẫn có lựa chọn rút. Lưu hồ sơ → không
//       lỗi, dòng đồng ý cũ của s3 giữ nguyên. Văn phòng không thấy thẻ công tắc.
//   [3] Ban giám hiệu cấp 1: Quản trị → Tính năng có thẻ công tắc kèm lưu ý
//       pháp lý, đang tắt; bấm → bật, nhật ký ghi bằng tiếng Việt.
//   [4] Bật rồi: hồ sơ s3 có lại ô chọn ②, đang chọn đúng "Gia đình xin rút".
import { chromium } from 'playwright';
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, khoaVaoCoSo, dungMayChu,
  taoBoDem, taoReq, taoLogin, batPhanHe, CHROMIUM, tatBannerMoiCai, goCoNuocNgoaiMau,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('rut-chia-se-anh-cong-tac-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh', 'thuchup']);
goCoNuocNgoaiMau(DIR);
const mkBGH = taoQuanTri(DIR, 'Ban Giám Hiệu', 'csg_bgh');
const mkVP = taoQuanTri(DIR, 'Văn Phòng', 'csg_vp');
datChucVu(DIR, 'csg_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'csg_vp', 'cs1');
daDoiMatKhau(DIR, 'csg_bgh', 'csg_vp');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7901), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const doc = (sql, ...thamSo) => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true, fileMustExist: true });
  try { return c.prepare(sql).all(...thamSo); } finally { c.close(); }
};
const dongS3 = () => doc("SELECT * FROM student_consent WHERE studentId = 's3'")[0] || null;
const S3_GOC = JSON.stringify(dongS3());

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
const loiJs = [];
page.on('pageerror', e => loiJs.push(e.message));
page.on('dialog', d => d.accept());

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
const moMan = async (hash, cho = 1300) => {
  if (await page.evaluate(() => location.hash) === hash) await page.evaluate(() => App.route());
  else await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(cho);
};
const chuCua = async (sel) => (await page.locator(sel).count() ? page.locator(sel).innerText() : '');
const tranNgang = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
const moHoSo = async (id) => {
  await moMan('#/admin');
  await page.evaluate(i => App.views.admin.suaHocSinh(i), id);
  await page.waitForTimeout(1300);
};

try {
  const GV = (await login('giaovien', '123456')).cookie;  // t1 — cô nhóm Chồi 2 (c1, có s3)

  // =========================================================================
  console.log('\n[1] Cô nhóm có bé s3: hộp kể KHÔNG hỏi "Trong ảnh có bé khác không?"');
  {
    await dangNhap('giaovien', '123456');
    const q = (await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Con rót nước', anh: ANH } })).data;
    await moMan('#/hanhtrinh/ghinhanh');
    const nut = page.locator(`#ht-gn-ds [data-muc="quansat:${q?.id}"] [data-hoan-thien]`);
    check('đối chứng — thẻ quan sát vừa ghi nằm ở Hình ảnh ghi nhanh', await nut.count() === 1, q);
    await nut.click();
    await page.waitForTimeout(1200);
    check('đối chứng — hộp kể có ô "Gửi kèm ảnh"', await page.locator('#ht-kem-tep').count() === 1);
    check('KHÔNG có câu hỏi "Trong ảnh có bé khác không?"',
      !/Trong ảnh có bé khác không/.test(await chuCua('#modal-overlay')) && await page.locator('#ht-chi-be').count() === 0,
      await chuCua('#modal-overlay'));
  }

  // =========================================================================
  console.log('\n[2] Văn phòng cơ sở: hồ sơ bé s3 không còn lựa chọn rút ở mục ②');
  {
    await dangNhap('csg_vp', mkVP);
    await moHoSo('s3');
    const phieu = await chuCua('#modal-overlay');
    check('đối chứng — đang ở phiếu Sửa hồ sơ của bé s3', /Sửa hồ sơ Phạm Gia Hân/.test(phieu), phieu.slice(0, 120));
    check('mục ② không có ô chọn', await page.locator('#ad-dy-chiase').count() === 0);
    check('không có chữ "không chia sẻ ảnh có mặt con" ở đâu trên phiếu',
      !/không chia sẻ ảnh có mặt con/.test(phieu), phieu);
    check('mục ② nói rõ: trường đang để mọi gia đình đồng ý chia sẻ ảnh theo giấy nhập học',
      /② Chia sẻ ảnh và câu chuyện cho gia đình khác trong nhóm/.test(await chuCua('#ad-dy-chiase-chu'))
      && /trường đang để mọi gia đình đồng ý chia sẻ ảnh theo giấy nhập học/.test(await chuCua('#ad-dy-chiase-chu')),
      await chuCua('#ad-dy-chiase-chu'));
    const o1 = await page.locator('#ad-dy-hoso option').allInnerTexts();
    const o3 = await page.locator('#ad-dy-tt option').allInnerTexts();
    check('① vẫn có "Gia đình xin rút"', o1.some(x => /^Gia đình xin rút/.test(x.trim())), o1);
    check('③ vẫn có "Gia đình xin rút"', o3.some(x => /^Gia đình xin rút/.test(x.trim())), o3);
    check('không tràn ngang ở 390px', !(await tranNgang()));
    await page.click('#ad-hs-luu');
    await page.waitForTimeout(1500);
    check('lưu phiếu không báo lỗi', await page.locator('.toast.error').count() === 0, await chuCua('.toast'));
    check('dòng đồng ý của s3 (② = 0) giữ nguyên, chỉ giờ cập nhật đổi',
      (() => { const a = JSON.parse(S3_GOC); const b = dongS3(); delete a.capNhatLuc; delete b.capNhatLuc; return JSON.stringify(a) === JSON.stringify(b); })(),
      dongS3());
    await moMan('#/admin/tinhnang');
    check('văn phòng cơ sở KHÔNG thấy thẻ công tắc', !/Cho gia đình xin rút chia sẻ ảnh/.test(await chuCua('#app')));
  }

  // =========================================================================
  console.log('\n[3] Ban giám hiệu cấp 1: thẻ công tắc ở Quản trị → Tính năng');
  {
    await dangNhap('csg_bgh', mkBGH);
    await moMan('#/admin/tinhnang', 1800);
    const the = await chuCua('#tn-rut-chia-se-anh');
    check('có thẻ "Cho gia đình xin rút chia sẻ ảnh"', /Cho gia đình xin rút chia sẻ ảnh/.test(the), the);
    check('kèm lưu ý pháp lý ngắn gọn', /Lưu ý pháp lý/.test(the) && /rút đồng ý/.test(the), the);
    check('đang tắt, nói rõ mọi gia đình đồng ý theo giấy nhập học',
      /Đang tắt/.test(the) && /mọi gia đình đồng ý chia sẻ ảnh theo giấy nhập học/.test(the), the);
    check('không tràn ngang ở 390px', !(await tranNgang()));
    await page.click('#tn-rut-anh-doi');
    await page.waitForTimeout(1500);
    check('bấm → nút đổi sang "Đang bật"', /Đang bật/.test(await chuCua('#tn-rut-anh-doi')), await chuCua('#tn-rut-anh-doi'));
    const cd = doc("SELECT value FROM settings WHERE key = 'chia-se-anh'")[0];
    check('máy chủ lưu công tắc BẬT', cd && JSON.parse(cd.value).choRutChiaSeAnh === true, cd);
    await moMan('#/admin/nhatky', 1800);
    check('nhật ký ghi bằng tiếng Việt', /Bật hoặc tắt việc cho gia đình xin rút chia sẻ ảnh/.test(await chuCua('#app')),
      (await chuCua('#app')).slice(0, 400));
  }

  // =========================================================================
  console.log('\n[4] Đã bật: hồ sơ s3 có lại ô chọn ②, đúng lời rút cũ');
  {
    await dangNhap('csg_vp', mkVP);
    await moHoSo('s3');
    check('mục ② có lại ô chọn', await page.locator('#ad-dy-chiase').count() === 1);
    check('đang chọn "Gia đình xin rút" (giá trị cũ còn nguyên)', await page.inputValue('#ad-dy-chiase') === '0',
      await page.locator('#ad-dy-chiase').count() ? await page.inputValue('#ad-dy-chiase') : null);
  }

  check('không lỗi JavaScript trên trang', loiJs.length === 0, loiJs);
} catch (e) {
  check('không ném lỗi', false, String(e && e.stack || e));
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
