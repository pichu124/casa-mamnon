// Bài canh giao diện cho các lỗi phân hệ Học phí của đợt rà soát Đ289 (nhóm
// U08), chạy trên trình duyệt thật.
//
// Chạy bằng:  node test/hoc-phi-ra-soat-1712-giao-dien.test.mjs
//
// [1] vai-quan-ly-4 Biểu mẫu "Tạo khoản" và "Ghi sổ cho cả nhóm" có ô Loại
//                   khoản, và loại chọn trên màn là loại ghi xuống sổ.
// [2] an-hocphi-3   Sổ tiền có thẻ "Đã nghỉ học — còn khoản chưa nộp", và mở
//                   được sổ của bé ấy để xác nhận đã nhận tiền.
// [3] an-hocphi-2   Tài khoản khoá một cơ sở lưu tài khoản nhận tiền thì ghi
//                   vào dòng của cơ sở mình, không đụng dòng dùng chung.
// [4] an-hocphi-1   Văn phòng mở Học phí của bé có ưu đãi thì không thấy thẻ
//                   ưu đãi.
// [5] an-hocphi-2   Cơ sở 1 chưa có ảnh mã QR riêng, chỉ có ảnh dùng chung:
//                   màn nói rõ đó là ảnh chung và không mời bấm "Gỡ" (bấm là
//                   404). Tải ảnh riêng lên thì gỡ được, gỡ xong về ảnh chung.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, CHROMIUM, tatBannerMoiCai, datChucVu, khoaVaoCoSo,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('hoc-phi-ra-soat-1712-giao-dien');
sinhDuLieu(DIR, { phanHe: true });

const mk = {};
for (const [t, ho] of [
  ['gd_bgh', 'Hiệu trưởng'], ['gd_kt', 'Kế toán'], ['gd_vp1', 'Văn phòng CS1'], ['gd_ql1', 'Quản trị CS1'],
]) mk[t] = taoQuanTri(DIR, ho, t);
daDoiMatKhau(DIR, ...Object.keys(mk));
datChucVu(DIR, 'gd_bgh', 'hieu-truong');
datChucVu(DIR, 'gd_kt', 'ketoan');
datChucVu(DIR, 'gd_vp1', 'vanphong-coso');
khoaVaoCoSo(DIR, 'gd_vp1', 'cs1');
khoaVaoCoSo(DIR, 'gd_ql1', 'cs1');   // chưa khai chức vụ: đổi được tài khoản nhận tiền

const CSDL = path.join(DIR, 'school.db');
const PNG_1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const docDb = (sql, args = []) => {
  const conn = new Database(CSDL, { readonly: true });
  try { return conn.prepare(sql).all(...args); } finally { conn.close(); }
};

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8416), dir: DIR });
const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
}));
const page = await ctx.newPage();
let loi = [];
page.on('pageerror', e => loi.push(e.message));
page.on('dialog', d => d.accept());

async function dangNhap(u, p) {
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => { try { App.logout(); } catch (_) { /* chưa đăng nhập */ } });
  await page.goto(sv.BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#lg-user', { timeout: 10000 });
  await page.fill('#lg-user', u);
  await page.fill('#lg-pass', p);
  await page.click('button[type=submit]');
  await page.waitForSelector('.tile-grid', { timeout: 10000 });
}
async function moHocPhi() {
  loi = [];
  await page.goto(`${sv.BASE}/#/hocphi`, { waitUntil: 'networkidle' });
  // Hộp thoại của mục trước còn mở thì đóng, để mục sau không vấp phải nó.
  await page.evaluate(() => UI.closeModal());
  await page.waitForTimeout(900);
}
const goi = (method, duong, body) => page.evaluate(async ([m, d, b]) => {
  try { return { ok: true, data: await API[m](d, b) }; } catch (e) { return { ok: false, status: e.status, error: e.message }; }
}, [method, duong, body]);

try {
  // Dựng sẵn bằng tài khoản hiệu trưởng toàn trường.
  await dangNhap('gd_bgh', mk.gd_bgh);
  const dung = [
    await goi('put', '/api/hocphi/tai-khoan', {
      campusId: '', maNganHang: '970436', soTaiKhoan: '0011001234567', chuTaiKhoan: 'TRUONG CASA', daDoiChieu: true,
    }),
    await goi('post', '/api/hocphi', { studentId: 's3', kyThu: 'Tháng 12/2026', noiDung: 'Học phí tháng 12', soTien: 9000000 }),
    await goi('del', '/api/admin/students/s3'),
    await goi('post', '/api/hocphi/uu-dai', { studentId: 's1', ten: 'MOC-UUDAI Miễn giảm hộ nghèo', kieu: 'phan-tram', giaTri: 50 }),
  ];
  check('đối chứng — dựng được dữ liệu (tài khoản chung, khoản của s3, cho s3 nghỉ, ưu đãi s1)',
    dung.every(r => r.ok), dung.filter(r => !r.ok));
  const tenS3 = docDb("SELECT name FROM students WHERE id = 's3'")[0].name;

  // =========================================================================
  console.log('\n[1] vai-quan-ly-4 — chọn được loại khoản trên màn');
  {
    await dangNhap('gd_kt', mk.gd_kt);
    await moHocPhi();
    await page.evaluate(() => { App.views.hocphi._sid = 's1'; App.route(); });
    await page.waitForTimeout(900);
    await page.click('#hp-them');
    const coO = await page.waitForSelector('#hp-loai', { timeout: 5000 }).then(() => true, () => false);
    check('biểu mẫu Tạo khoản có ô Loại khoản', coO);
    if (coO) {
      const chu = await page.$$eval('#hp-loai option', os => os.map(o => o.textContent.trim()));
      check('ô có đủ bốn loại, mặc định Học phí',
        ['Học phí', 'Tiền ăn', 'Xe đưa đón', 'Khoản khác'].every(x => chu.includes(x))
          && await page.$eval('#hp-loai', o => o.value) === 'hoc-phi', chu);
      await page.selectOption('#hp-loai', 'tien-an');
      await page.fill('#hp-nd', 'Tiền ăn tháng 12 GD');
      await page.fill('#hp-tien', '900.000');
      await page.click('#hp-luu');
      await page.waitForTimeout(1200);
    }
    const so = await goi('get', '/api/hocphi?studentId=s1');
    const k = (so.data?.khoan || []).find(x => x.noiDung === 'Tiền ăn tháng 12 GD');
    check('khoản vừa tạo mang loại Tiền ăn', k && k.loai === 'tien-an', k);

    await moHocPhi();
    await page.click('#hp-dot');
    const coO2 = await page.waitForSelector('#hpd-loai', { timeout: 5000 }).then(() => true, () => false);
    check('biểu mẫu Ghi sổ cho cả nhóm có ô Loại khoản', coO2);
    if (coO2) {
      await page.selectOption('#hpd-pham', 'nhom');
      await page.selectOption('#hpd-id', 'c2');
      await page.selectOption('#hpd-loai', 'xe-dua-don');
      await page.fill('#hpd-nd', 'Xe đưa đón tháng 12 GD');
      await page.fill('#hpd-tien', '600000');
      await page.click('#hpd-luu');
      await page.waitForTimeout(1200);
    }
    const beLa = docDb("SELECT id FROM students WHERE classId = 'c2' AND active = 1").map(x => x.id);
    const loaiLa = docDb(`SELECT l.loai FROM hocphi_khoan k LEFT JOIN hocphi_khoan_loai l ON l.khoanId = k.id
      WHERE k.noiDung = 'Xe đưa đón tháng 12 GD'`).map(x => x.loai);
    check('mọi khoản ghi cho cả nhóm mang loại Xe đưa đón',
      loaiLa.length === beLa.length && loaiLa.every(x => x === 'xe-dua-don'), { beLa, loaiLa });
    check('không lỗi JavaScript nào', loi.length === 0, loi);
  }

  // =========================================================================
  console.log('\n[2] an-hocphi-3 — sổ tiền còn bé đã nghỉ mà còn nợ, và mở được sổ của bé');
  {
    await moHocPhi();
    await page.click('#hp-bang');
    await page.waitForTimeout(1200);
    const chuBang = await page.$eval('.modal, #modal, body', el => el.innerText).catch(() => '');
    check('sổ tiền có thẻ "Đã nghỉ học — còn khoản chưa nộp"', /Đã nghỉ học — còn khoản chưa nộp/.test(chuBang));
    check('và có tên bé đã nghỉ', chuBang.includes(tenS3), tenS3);
    const nut = await page.$('button[data-hp-mo-so="s3"]');
    check('có nút Mở sổ của bé', !!nut);
    if (nut) {
      await nut.click();
      await page.waitForTimeout(1500);
      const chon = await page.$eval('#hp-hs', o => ({ v: o.value, t: o.options[o.selectedIndex].textContent.trim() })).catch(() => null);
      check('màn Học phí mở đúng sổ của bé đã nghỉ', chon && chon.v === 's3' && /đã nghỉ học/.test(chon.t), chon);
      const chu = await page.innerText('#app, main, body');
      const no = docDb(`SELECT SUM(soTien) t FROM hocphi_khoan WHERE studentId = 's3' AND daNop = 0
        AND id NOT IN (SELECT khoanId FROM hocphi_thuhoi)`)[0].t;
      const chuNo = `${Number(no).toLocaleString('vi-VN')} đ`;
      check('và hiện đúng món nợ của bé (gồm khoản 9.000.000 đ ghi trước khi nghỉ)',
        no >= 9000000 && chu.includes(chuNo), { chuNo, man: chu.slice(0, 300) });
      check('có nút Xác nhận để thu nốt', await page.$('button:has-text("Xác nhận")') !== null);
    }
    check('không lỗi JavaScript nào', loi.length === 0, loi);
  }

  // =========================================================================
  console.log('\n[3] an-hocphi-2 — tài khoản khoá cơ sở 1 lưu tài khoản của cơ sở mình');
  {
    await dangNhap('gd_ql1', mk.gd_ql1);
    await moHocPhi();
    await page.click('#hp-taikhoan');
    await page.waitForSelector('#hp-tk-luu', { timeout: 8000 });
    await page.fill('#hp-tk-ma', '970422');
    await page.fill('#hp-tk-stk', '5555666677');
    await page.fill('#hp-tk-chu', 'CASA CO SO 1');
    await page.check('#hp-tk-dc');
    await page.click('#hp-tk-luu');
    await page.waitForTimeout(1200);
    const dong = docDb('SELECT campusId, soTaiKhoan FROM hocphi_taikhoan ORDER BY campusId');
    check('tài khoản dùng chung cả trường KHÔNG bị đổi',
      dong.find(x => x.campusId === '')?.soTaiKhoan === '0011001234567', dong);
    check('tài khoản vừa lưu là của cơ sở 1',
      dong.find(x => x.campusId === 'cs1')?.soTaiKhoan === '5555666677', dong);
    check('không lỗi JavaScript nào', loi.length === 0, loi);
  }

  // =========================================================================
  console.log('\n[4] an-hocphi-1 — văn phòng không thấy thẻ ưu đãi của bé');
  {
    await dangNhap('gd_vp1', mk.gd_vp1);
    await moHocPhi();
    await page.evaluate(() => { App.views.hocphi._sid = 's1'; App.route(); });
    await page.waitForTimeout(1200);
    const chon = await page.$eval('#hp-hs', o => o.value).catch(() => null);
    check('đối chứng — văn phòng đang xem sổ của bé s1', chon === 's1', chon);
    const chu = await page.innerText('body');
    check('không có thẻ "Ưu đãi nhà trường dành cho con"', !/Ưu đãi nhà trường dành cho con/.test(chu));
    check('không có tên ưu đãi trên màn', !chu.includes('MOC-UUDAI'));
    check('không lỗi JavaScript nào', loi.length === 0, loi);
  }

  // =========================================================================
  console.log('\n[5] an-hocphi-2 — cơ sở chưa có ảnh QR riêng thì không mời gỡ ảnh dùng chung');
  {
    await dangNhap('gd_bgh', mk.gd_bgh);
    const tai = await goi('post', '/api/hocphi/tai-khoan/qr-anh', {
      campusId: '', anh: `data:image/png;base64,${PNG_1x1}`, tenGoc: 'chung.png', daQuetThu: true,
    });
    check('đối chứng — hiệu trưởng tải được ảnh QR dùng chung', tai.ok, tai);

    await dangNhap('gd_ql1', mk.gd_ql1);
    await moHocPhi();
    await page.click('#hp-taikhoan');
    await page.waitForSelector('#hp-qr-hien', { timeout: 8000 });
    await page.waitForTimeout(500);
    const chuHien = () => page.$eval('#hp-qr-hien', el => el.innerText);
    const thayNutGo = () => page.isVisible('#hp-qr-go');
    check('màn nói đang dùng ảnh mã QR dùng chung cả trường', /dùng chung cả trường/.test(await chuHien()), await chuHien());
    check('không có nút "Gỡ ảnh mã QR" khi cơ sở chưa có ảnh riêng', !(await thayNutGo()));

    await page.setInputFiles('#hp-qr-tep', { name: 'cs1.png', mimeType: 'image/png', buffer: Buffer.from(PNG_1x1, 'base64') });
    await page.check('#hp-qr-xn');
    await page.click('#hp-qr-luu');
    await page.waitForTimeout(1500);
    check('đối chứng — ảnh riêng của cơ sở 1 đã vào sổ',
      docDb("SELECT campusId FROM hocphi_qr_anh WHERE campusId = 'cs1'").length === 1);
    check('có ảnh riêng thì có nút "Gỡ ảnh mã QR"', await thayNutGo());

    await page.click('#hp-qr-go');
    await page.waitForTimeout(1500);
    const toast = await page.$eval('#toast-zone', el => el.innerText).catch(() => '');
    check('gỡ được, không báo lỗi', /Đã gỡ ảnh mã QR/.test(toast) && !/Chưa có ảnh mã QR nào để gỡ/.test(toast), toast);
    check('ảnh dùng chung vẫn còn nguyên',
      docDb("SELECT campusId FROM hocphi_qr_anh WHERE campusId = ''").length === 1);
    check('gỡ xong màn quay về ảnh dùng chung, không còn nút gỡ',
      /dùng chung cả trường/.test(await chuHien()) && !(await thayNutGo()), await chuHien());
    check('không lỗi JavaScript nào', loi.length === 0, loi);
  }
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
