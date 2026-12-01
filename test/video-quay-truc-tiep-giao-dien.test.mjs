// Bài canh trên trình duyệt thật (390px) — VIDEO "QUAY TRỰC TIẾP" BỊ MỜ
// (Đ264d, phản hồi trường 01/12).
//
// Chạy bằng:  node test/video-quay-truc-tiep-giao-dien.test.mjs
//
// Trường báo: chọn video có sẵn trong thư viện ảnh thì rõ, bấm nút chọn tệp
// rồi quay ngay trong app thì mờ. Gốc ở iPhone: Safari mở máy ảnh cho ô chọn
// tệp ở mức "Medium" (~480x360) — trang web không đổi được mức đó. Nên màn
// hình phải (a) thôi mời cô "quay trực tiếp", chỉ cách quay rõ nét; và (b) khi
// một đoạn phim chất lượng thấp đã lọt vào thì nói ngay tại chỗ, kèm cách làm
// lần sau — thay vì để cô thấy video mờ sau khi đăng mà không biết vì sao.
//
//   [1] Form Tạo album: lời gợi ý dưới nút chọn không mời "quay trực tiếp",
//       chỉ cách quay bằng ứng dụng Camera rồi chọn từ thư viện ảnh.
//   [2] Chọn video nhỏ (480x270, kiểu iPhone quay trực tiếp): xong thì ngay
//       dưới ô xem trước có lời nhắc "chất lượng thấp … ứng dụng Camera".
//   [3] Chọn video 1280x720 trở lên: KHÔNG có lời nhắc.
//   [4] Hình ảnh ghi nhanh: video nhỏ thì có lời nhắc cạnh "Máy chủ đã xử lý
//       xong"; video lớn thì không.
//
// Máy không có ffmpeg thì bỏ qua (báo rõ). CASA_BAT_BUOC_FFMPEG=1 để đỏ.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { chromium } from 'playwright';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, CHROMIUM, tatBannerMoiCai,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();

const coFf = (() => {
  try {
    return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0
      && spawnSync('ffprobe', ['-version'], { stdio: 'ignore' }).status === 0;
  } catch (_) { return false; }
})();
if (!coFf) {
  if (process.env.CASA_BAT_BUOC_FFMPEG === '1') check('máy chạy bài có ffmpeg và ffprobe (CASA_BAT_BUOC_FFMPEG=1)', false);
  else console.log('\n⚠  MÁY NÀY KHÔNG CÓ ffmpeg — BỎ QUA bài video quay trực tiếp.\n');
  tongKet();
  process.exit(0);
}

const DIR = thuMucTam('video-quay-truc-tiep-gd');
sinhDuLieu(DIR);
batPhanHe(DIR, ['album', 'hanhtrinh']);
fs.mkdirSync(DIR, { recursive: true });

// Hai video dọc kiểu iPhone (điểm ảnh ghi ngang + cờ xoay), 2 giây, có tiếng:
// NHO như máy ảnh quay qua ô chọn tệp, LON như video chọn từ thư viện ảnh.
const NHO = path.join(DIR, 'IMG_0501.mov');
const LON = path.join(DIR, 'IMG_0502.mov');
{
  const ff = (args) => {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr);
  };
  for (const [tep, kich] of [[NHO, '480x270'], [LON, '1280x720']]) {
    const tho = `${tep}.mp4`;
    ff(['-f', 'lavfi', '-i', `testsrc=size=${kich}:rate=30`, '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000',
      '-t', '2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', tho]);
    ff(['-display_rotation', '-90', '-i', tho, '-c', 'copy', tep]);
  }
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7881), dir: DIR, env: { HEN_GIO_PHUT: '0' } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const browser = await chromium.launch({ executablePath: CHROMIUM });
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
const choChu = (sel, re, ms = 30000) => page.waitForFunction(
  ([s, src]) => new RegExp(src).test((document.querySelector(s) || {}).innerText || ''), [sel, re.source], { timeout: ms },
).then(() => true).catch(() => false);
const tranNgang = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const NHAC = /chất lượng thấp[\s\S]*ứng dụng Camera/;

// Mở form Tạo album mới, chọn một video, chờ tới khi nó vào danh sách.
async function chonOAlbum(tep) {
  await moMan('#/albums');
  await page.click('#btn-new-album');
  await page.waitForSelector('#al-title');
  await choChu('#al-pick-goi-y', /nguyên bản lên máy chủ/, 5000);
  await page.setInputFiles('#al-file', [tep]);
  const vao = await choChu('#al-preview', /Đã chọn 1 video/, 60000);
  await page.waitForFunction(() => !document.getElementById('al-nen-dung'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  return vao;
}

try {
  await dangNhap('giaovien', '123456');

  // =========================================================================
  console.log('\n[1] Lời gợi ý dưới nút chọn: chỉ cách quay rõ nét, không mời quay trực tiếp');
  {
    await chonOAlbum(LON);
    const goiY = await chu('#al-pick-goi-y');
    check('không còn câu "có thể chụp hoặc quay trực tiếp"', !/quay trực tiếp/.test(goiY), goiY);
    check('chỉ cách: quay bằng ứng dụng Camera rồi chọn từ thư viện ảnh',
      /ứng dụng Camera/.test(goiY) && /thư viện ảnh/.test(goiY), goiY);
    check('vẫn nói video gửi nguyên bản để máy chủ xử lý', /nguyên bản lên máy chủ để máy chủ xử lý lại/.test(goiY), goiY);

    // =======================================================================
    console.log('\n[3] Video 1280x720: không có lời nhắc chất lượng thấp');
    check('video lớn vào danh sách', /Đã chọn 1 video/.test(await chu('#al-preview')), await chu('#al-preview'));
    check('không có lời nhắc chất lượng thấp', !NHAC.test(await chu('#al-preview')), await chu('#al-preview'));
    await page.evaluate(() => UI.closeModal());
  }

  // =========================================================================
  console.log('\n[2] Video nhỏ kiểu quay trực tiếp: lời nhắc ngay dưới ô xem trước');
  {
    const vao = await chonOAlbum(NHO);
    check('video nhỏ vào danh sách', vao, await chu('#al-preview'));
    const nhac = await choChu('#al-preview', NHAC, 5000);
    check('có lời nhắc "chất lượng thấp … ứng dụng Camera"', nhac, await chu('#al-preview'));
    check('form gọn trong 390px', await tranNgang());
    // Lời nhắc đi theo đúng video: bỏ video thì lời nhắc đi theo.
    await page.click('#al-preview button[title="Bỏ video này"]');
    await page.waitForTimeout(300);
    check('bỏ video thì lời nhắc biến mất', !NHAC.test(await chu('#al-preview')), await chu('#al-preview'));
    await page.evaluate(() => UI.closeModal());
  }

  // =========================================================================
  console.log('\n[4] Hình ảnh ghi nhanh: video nhỏ có lời nhắc, video lớn không');
  for (const [ten, tep, mongDoi] of [['video nhỏ', NHO, true], ['video lớn', LON, false]]) {
    await moMan('#/hanhtrinh/the-chat');
    await page.click('#ht-ghi-nhanh');
    await page.waitForSelector('#ht-anh', { state: 'attached' });
    await page.setInputFiles('#ht-anh', [tep]);
    const xong = await choChu('#ht-nen', /Máy chủ đã xử lý xong/, 60000);
    check(`Ghi nhanh, ${ten}: máy chủ xử lý xong`, xong, await chu('#ht-nen'));
    check(`Ghi nhanh, ${ten}: ${mongDoi ? 'CÓ' : 'KHÔNG có'} lời nhắc chất lượng thấp`,
      NHAC.test(await chu('#ht-nen')) === mongDoi, await chu('#ht-nen'));
    check(`Ghi nhanh, ${ten}: hộp gọn trong 390px`, await tranNgang());
    await page.evaluate(() => UI.closeModal());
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
