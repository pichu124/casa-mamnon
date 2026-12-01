// Bài canh trên trình duyệt thật (390px) — VIDEO QUAY DỌC (Đ262a, phiếu thử
// 27/11 T5 + A19).
//
// Chạy bằng:  node test/video-doc-giao-dien.test.mjs
//
// Trường thử bằng iPhone: chọn video quay dọc → ô xem trước trong form TRỐNG
// (Safari không vẽ khung đầu với preload="metadata"); đăng xong gia đình thấy
// ô xem trước nằm NGANG. Bài này đo đúng thứ người nhìn thấy:
//
//   [1] Form Tạo album, máy chủ nén: ô xem trước là ẢNH BÌA máy chủ dựng (tải
//       được, không phụ thuộc trình duyệt có tự vẽ khung đầu không), và ô
//       đứng DỌC theo video dọc — không ép vuông.
//   [2] Máy chủ không nén (đi đường cũ): ô xem trước là khung đầu của tệp
//       trong máy, trình duyệt tải hẳn (preload="auto"), ô cũng đứng dọc.
//   [3] Gia đình mở album: ô lưới hiện TRỌN video dọc (hai bên là nền đen,
//       không cắt thành ô vuông).
//   [4] Hộp xem lớn: khung video đứng dọc NGAY khi mới có ảnh bìa — kể cả khi
//       trình duyệt chưa tải chút nào của đoạn phim (iPhone không tải trước);
//       tải xong thì videoWidth < videoHeight và khung vẫn dọc.
//   [5] Nhóm có gia đình đã rút đồng ý: đăng xong cô được báo video chưa gắn
//       tên bé thì chưa hiện với gia đình, cách làm hiện ra.
//   [6] Hình ảnh ghi nhanh (Hành trình): ô video rộng hết khung, cao 240px
//       hiện trọn video dọc, không cắt thành dải ngang.
//
// Chỉ có Chromium (Playwright của máy này không có WebKit) — phần riêng của
// iPhone giả bằng cách CHẶN tải đoạn phim ở [4], đúng như Safari không tải
// trước. Máy không có ffmpeg thì bỏ qua (báo rõ).
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';
import { batChoRutChiaSeAnh } from './_chung.mjs';

const { check, tongKet } = taoBoDem();

const coFf = (() => {
  try {
    return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0
      && spawnSync('ffprobe', ['-version'], { stdio: 'ignore' }).status === 0;
  } catch (_) { return false; }
})();
if (!coFf) {
  if (process.env.CASA_BAT_BUOC_FFMPEG === '1') check('máy chạy bài có ffmpeg và ffprobe (CASA_BAT_BUOC_FFMPEG=1)', false);
  else console.log('\n⚠  MÁY NÀY KHÔNG CÓ ffmpeg — BỎ QUA bài video dọc.\n');
  tongKet();
  process.exit(0);
}

const DIR = thuMucTam('video-doc-gd');
sinhDuLieu(DIR);
batChoRutChiaSeAnh(DIR); // Đ264e: bài canh luật rút đồng ý ② — bật công tắc cấp trường
batPhanHe(DIR, ['album', 'hanhtrinh']);
fs.mkdirSync(DIR, { recursive: true });

// Video dọc kiểu iPhone: điểm ảnh ghi ngang 960x540 + cờ xoay 90° theo chiều
// kim; hình đúng chiều có ô đỏ ở góc trên-trái trên nền xanh lam.
const TEP = path.join(DIR, 'IMG_0427.mov');
const TEP_DUNG = path.join(DIR, 'dung.mp4');
{
  const ff = (args) => {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr);
  };
  const tho = path.join(DIR, 'tho.mp4');
  ff(['-f', 'lavfi', '-i', 'color=c=blue:s=540x960:r=30', '-f', 'lavfi', '-i', 'color=c=red:s=270x480:r=30',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000',
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1,transpose=cclock[v]', '-map', '[v]', '-map', '2:a',
    '-t', '2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', tho]);
  ff(['-display_rotation', '-90', '-i', tho, '-c', 'copy', TEP]);
  // Bản đã đứng đúng chiều, không cờ — như tệp máy chủ đã nén.
  ff(['-f', 'lavfi', '-i', 'color=c=blue:s=540x960:r=30', '-f', 'lavfi', '-i', 'color=c=red:s=270x480:r=30',
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[v]', '-map', '[v]',
    '-t', '1', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', TEP_DUNG]);
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7520), dir: DIR, env: { HEN_GIO_PHUT: '0' } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const browser = await chromium.launch({ executablePath: CHROMIUM });
// Chặn service worker: lời gọi đi qua nó thì `page.route` ở [2] và [4] không
// chặn được (Playwright chỉ thấy lời gọi của chính trang).
const ctx = await tatBannerMoiCai(await browser.newContext({
  viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block',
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
const moMan = async (hash) => {
  await page.goto(`${sv.BASE}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
};
const chu = sel => page.locator(sel).innerText().catch(() => '');
// Chụp một phần tử, đọc màu ở (fx, fy) — tỉ lệ theo rộng/cao của ảnh chụp.
async function anhCua(locator) {
  const anh = PNG.sync.read(await locator.screenshot());
  return (fx, fy) => {
    const i = (Math.floor(anh.height * fy) * anh.width + Math.floor(anh.width * fx)) * 4;
    return [anh.data[i], anh.data[i + 1], anh.data[i + 2]];
  };
}
const den = ([r, g, b]) => r < 40 && g < 40 && b < 40;
const hop = sel => page.locator(sel).first().boundingBox().catch(() => null);

// Chọn video ở form đang mở, chờ tới khi nó vào danh sách.
async function chonVideo() {
  await page.setInputFiles('#al-file', [TEP]);
  await page.waitForFunction(() => /Đã chọn 1 video/.test((document.getElementById('al-preview') || {}).innerText || '')
    && !document.getElementById('al-nen-dung'), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(800);
}

try {
  // =========================================================================
  console.log('\n[1] Form, máy chủ nén: ô xem trước là ảnh bìa, đứng dọc');
  let albumId = null;
  {
    await dangNhap('giaovien4', '123456');
    await moMan('#/albums');
    await page.click('#btn-new-album');
    await page.waitForSelector('#al-title');
    await page.fill('#al-title', 'Bé tưới cây');
    await page.fill('#al-desc', 'Các bé tưới cây ở vườn trường');
    await chonVideo();
    const bia = await page.evaluate(() => {
      const im = document.querySelector('#al-preview img.al-xem-truoc-bia');
      return im ? { src: im.getAttribute('src'), w: im.naturalWidth, h: im.naturalHeight, xong: im.complete } : null;
    });
    check('ô xem trước là ảnh bìa của lượt máy chủ vừa nén', !!bia && /^\/api\/albums\/video\/[a-f0-9]{32}\/bia$/.test(bia.src || ''), bia);
    check('ảnh bìa tải được và là ảnh DỌC (khung hình thật, không phải ô trống)', !!bia && bia.w > 0 && bia.h > bia.w, bia);
    const o = await hop('#al-preview .al-o-xem');
    check('ô xem trước đứng dọc theo video (cao > rộng × 1,5), không ép vuông', !!o && o.height > o.width * 1.5, o);
    await page.click('#al-submit');
    await page.waitForFunction(() => /#\/albums\/.+/.test(location.hash), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1200);
    albumId = (await page.evaluate(() => location.hash)).split('/')[2] || null;
    check('đăng xong mở album mới', !!albumId);
  }

  // =========================================================================
  console.log('\n[2] Máy chủ không nén (đường cũ): khung đầu của tệp trong máy, đứng dọc');
  {
    await page.route('**/api/albums/video/co-nen', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"coNen":false}' }));
    await moMan('#/albums');
    await page.click('#btn-new-album');
    await page.waitForSelector('#al-title');
    await chonVideo();
    const v = await page.evaluate(() => {
      const x = document.querySelector('#al-preview video.al-xem-truoc');
      return x ? { src: x.getAttribute('src'), preload: x.getAttribute('preload'), w: x.videoWidth, h: x.videoHeight, rs: x.readyState } : null;
    });
    check('ô xem trước là <video> từ tệp trong máy (blob:), tải hẳn (preload="auto")',
      !!v && /^blob:/.test(v.src || '') && v.preload === 'auto', v);
    await page.waitForFunction(() => {
      const x = document.querySelector('#al-preview video.al-xem-truoc');
      return x && x.readyState >= 2;
    }, null, { timeout: 8000 }).catch(() => {});
    const o = await hop('#al-preview .al-o-xem');
    check('trình duyệt có khung hình (readyState ≥ 2) và ô đứng dọc',
      !!o && o.height > o.width * 1.5 && await page.evaluate(() => (document.querySelector('#al-preview video.al-xem-truoc') || {}).readyState >= 2), o);
    await page.evaluate(() => UI.closeModal());
    await page.unroute('**/api/albums/video/co-nen');
  }

  // =========================================================================
  console.log('\n[3] Gia đình mở album: ô lưới hiện trọn video dọc');
  {
    await dangNhap('ph.trang', '123456');
    await moMan(`#/albums/${albumId}`);
    await page.waitForTimeout(1200);
    const diem = await anhCua(page.locator('.photo-grid .photo').first());
    const traiPhai = [diem(0.06, 0.5), diem(0.94, 0.5)];
    check('hai mép trái/phải của ô là nền đen — video dọc hiện trọn, không cắt vuông', traiPhai.every(den), traiPhai);
    const doTrenTrai = diem(0.36, 0.2);
    const xanhDuoi = diem(0.5, 0.85);
    check('hình trong ô đứng đúng chiều (ô đỏ ở góc trên-trái, xanh ở dưới)',
      doTrenTrai[0] > 150 && doTrenTrai[2] < 100 && xanhDuoi[2] > 150 && xanhDuoi[0] < 100, [doTrenTrai, xanhDuoi]);
  }

  // =========================================================================
  console.log('\n[4] Hộp xem lớn: khung dọc ngay từ ảnh bìa, kể cả khi chưa tải đoạn phim');
  {
    // Như iPhone: không tải trước chút nào của đoạn phim cho tới khi bấm phát.
    await page.route(/\/api\/albums\/[^/]+\/photo\/[^/?]+$/, r => r.abort('blockedbyclient'));
    await page.locator('.photo-grid .photo').first().click();
    await page.waitForSelector('#modal-overlay video', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const truoc = await hop('#modal-overlay video');
    check('chưa tải được gì của đoạn phim mà khung đã đứng dọc (theo ảnh bìa)', !!truoc && truoc.height > truoc.width, truoc);
    check('khung gọn trong 390px', !!truoc && truoc.x >= 0 && truoc.x + truoc.width <= 391, truoc);
    await page.evaluate(() => UI.closeModal());
    await page.unroute(/\/api\/albums\/[^/]+\/photo\/[^/?]+$/);
    await page.locator('.photo-grid .photo').first().click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#modal-overlay video');
      return v && v.readyState >= 1;
    }, null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);
    const sau = await page.evaluate(() => {
      const v = document.querySelector('#modal-overlay video');
      const r = v && v.getBoundingClientRect();
      return v ? { vw: v.videoWidth, vh: v.videoHeight, w: r.width, h: r.height } : null;
    });
    check('tải xong: video dọc (videoWidth < videoHeight) và khung vẫn đứng dọc',
      !!sau && sau.vw > 0 && sau.vw < sau.vh && sau.h > sau.w, sau);
    await page.evaluate(() => UI.closeModal());
  }

  // =========================================================================
  console.log('\n[5] Nhóm có gia đình đã rút đồng ý: cô được báo ngay khi đăng');
  {
    await dangNhap('giaovien', '123456');
    await moMan('#/albums');
    await page.click('#btn-new-album');
    await page.waitForSelector('#al-title');
    await page.fill('#al-title', 'Bé chơi cầu trượt');
    await page.fill('#al-desc', 'Cả nhóm chơi cầu trượt ở sân');
    await chonVideo();
    await page.click('#al-submit');
    await page.waitForFunction(() => /chưa gắn tên bé/.test((document.getElementById('toast-zone') || {}).innerText || ''),
      null, { timeout: 15000 }).catch(() => {});
    const bao = await chu('#toast-zone');
    check('lời báo sau khi đăng: "Đã đăng album với 1 video" và video chưa gắn tên bé thì gia đình chưa xem được',
      /Đã đăng album với 1 video/.test(bao) && /1 video chưa gắn tên bé/.test(bao) && /gia đình/.test(bao), bao);
    await page.waitForTimeout(1500);
    const banner = await chu('#view');
    check('trang album nói rõ có 1 video chưa gắn thẻ và cách làm hiện ra', /1 video chưa gắn thẻ bé/.test(banner), banner.slice(0, 600));
  }

  // =========================================================================
  console.log('\n[6] Hình ảnh ghi nhanh: ô video hiện trọn video dọc');
  {
    const co4 = (await login('giaovien4', '123456')).cookie;
    const n = await req('POST', '/api/hanhtrinh/nhap', { cookie: co4, body: {
      moTa: 'Bé tưới cây', video: `data:video/mp4;base64,${fs.readFileSync(TEP_DUNG).toString('base64')}` } });
    const id = n.data && n.data.nhap && n.data.nhap.id;
    check('đối chứng — lưu nháp có video → 201', n.status === 201 && !!id, n.status);
    await dangNhap('giaovien4', '123456');
    await moMan('#/hanhtrinh/ghinhanh');
    const v = page.locator(`#ht-gn-ds [data-muc="nhap:${id}"] video`);
    check('mục có ô video', await v.count() === 1);
    // Cô bấm phát: trình duyệt tải đoạn phim, khung lấy theo video.
    await v.evaluate(x => new Promise((ok) => {
      x.muted = true;
      x.onloadeddata = () => { x.pause(); ok(); };
      setTimeout(ok, 8000);
      x.play().catch(() => ok());
    }));
    await page.waitForTimeout(400);
    const hopV = await v.boundingBox();
    const diem = await anhCua(v);
    const mep = [diem(0.04, 0.4), diem(0.96, 0.4)];
    check('ô rộng hết khung (dạng ngang) nhưng hai mép là nền đen — video dọc hiện trọn, không bị cắt',
      !!hopV && hopV.width > hopV.height && mep.every(den), [hopV, mep]);
  }

  check('không có lỗi JavaScript nào trên trang', loiJs.length === 0, loiJs);
} catch (err) {
  console.error(err);
  check('bài chạy hết không ném lỗi', false, err.message);
} finally {
  await browser.close();
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
