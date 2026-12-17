// Bài canh giao diện: thẻ "Thông báo trên điện thoại" ở Quản trị của QUẢN LÝ
// MỘT CƠ SỞ chỉ kể máy của người cơ sở mình và KHÔNG có nút "Đổi khoá thông
// báo" (L27, chủ dự án quyết 17/12, sửa ở Đ289). Hiệu trưởng giữ nguyên.
//
// Chạy bằng:  TEST_PORT=8434 node test/day-quan-tri-co-so-1712-giao-dien.test.mjs
//
// Máy chủ đã từ chối quản lý cơ sở đổi khoá (403); để nút ấy trên màn hình là
// mời họ bấm vào một lời từ chối.
import path from 'node:path';
import Database from 'better-sqlite3';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('day-quan-tri-co-so-1712-gd');
sinhDuLieu(DIR);
const mkHT = taoQuanTri(DIR, 'Hiệu Trưởng Đ', 'ht_1712');
const mkQL2 = taoQuanTri(DIR, 'Quản Lý Hai', 'ql2_1712');
daDoiMatKhau(DIR, 'ht_1712', 'ql2_1712');
datChucVu(DIR, 'ht_1712', 'hieu-truong');
datChucVu(DIR, 'ql2_1712', 'quanly-coso');
khoaVaoCoSo(DIR, 'ql2_1712', 'cs2');

// Bé s11 (con p9) học Mầm 1 — nhóm của cơ sở 2. p1 vẫn ở cơ sở 1.
const CSDL = path.join(DIR, 'school.db');
{
  const c = new Database(CSDL);
  try {
    c.prepare("UPDATE students SET classId = 'c3' WHERE id = 's11'").run();
    const them = c.prepare(`INSERT INTO push_dang_ky (endpoint, userId, p256dh, auth, taoLuc, loiCuoi)
                            VALUES (?, ?, 'k', 'k', ?, '')`);
    for (const u of ['p1', 'p9']) them.run(`https://fcm.googleapis.com/fcm/send/${u}`, u, new Date().toISOString());
  } finally { c.close(); }
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8434), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const loiJs = [];

async function moThe(cookie) {
  const ctx = await tatBannerMoiCai(await browser.newContext({ viewport: { width: 1200, height: 900 } }));
  await ctx.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=').slice(1).join('='), url: sv.BASE }]);
  const page = await ctx.newPage();
  page.on('pageerror', e => loiJs.push(e.message));
  await page.goto(`${sv.BASE}/#/admin`, { waitUntil: 'networkidle' });
  await page.locator('#ad-day .card-title').waitFor({ timeout: 8000 });
  const the = page.locator('#ad-day');
  const kq = {
    chu: (await the.innerText()).replace(/\s+/g, ' '),
    nutDoiKhoa: await page.locator('#ad-day-doi-khoa').count(),
    ten: await the.locator('.row-title').allTextContents(),
  };
  await ctx.close();
  return kq;
}

try {
  const QL2 = (await login('ql2_1712', mkQL2)).cookie;
  const HT = (await login('ht_1712', mkHT)).cookie;

  console.log('\n[1] Quản lý cơ sở 2');
  {
    const k = await moThe(QL2);
    check('thẻ "Thông báo trên điện thoại" vẫn hiện', /Thông báo trên điện thoại/.test(k.chu), k.chu.slice(0, 120));
    check('KHÔNG có nút "Đổi khoá thông báo"', k.nutDoiKhoa === 0 && !/Đổi khoá thông báo/.test(k.chu), k);
    check('chỉ kể máy của gia đình cơ sở mình (Trịnh Hồng Nga), không kể phụ huynh cơ sở 1',
      k.ten.join('|') === 'Trịnh Hồng Nga' && !/Lê Thị Thu Hà/.test(k.chu), k.ten);
  }

  console.log('\n[2] Hiệu trưởng — giữ nguyên');
  {
    const k = await moThe(HT);
    check('VẪN có nút "Đổi khoá thông báo"', k.nutDoiKhoa === 1, k);
    check('thấy máy của cả trường', k.ten.length === 2 && k.ten.includes('Lê Thị Thu Hà'), k.ten);
  }

  check('không lỗi JS nào', loiJs.length === 0, loiJs);
} finally {
  await browser.close();
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
}

tongKet('Thẻ thông báo đẩy của quản lý cơ sở (L27, Đ289)');
