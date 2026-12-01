// Bài canh VIDEO "QUAY TRỰC TIẾP" BỊ MỜ (Đ264d, phản hồi trường 01/12).
//
// Chạy bằng:  node test/nen-video-nguon-nho.test.mjs
//
// Trường báo: chọn video có sẵn trong thư viện ảnh thì rõ, còn bấm nút chọn
// tệp rồi QUAY NGAY trong app thì mờ. Nguyên nhân gốc nằm ở iPhone: khi trang
// web mở máy ảnh qua ô chọn tệp, Safari dùng UIImagePickerController mà không
// đặt `videoQuality`, nên máy ảnh quay ở mức mặc định "Medium" (khoảng 480x360,
// ~1 Mb/s) — thư viện ảnh thì đưa nguyên bản 1080p/4K. Máy chủ không thêm được
// chi tiết mà máy ảnh không ghi. Nhưng trước Đ264d máy chủ còn NÉN LẠI tệp vốn
// đã nhỏ ấy ở CRF 23 — bitrate rơi còn một nửa, hình mờ thêm một nấc.
//
//   [1] Video nhỏ kiểu iPhone quay trực tiếp (480x270 H.264 ~1 Mb/s, cờ xoay):
//       ra đúng 270x480 (không phóng to, không còn cờ xoay), và KHÔNG mờ thêm:
//       SSIM giữa tệp ra và tệp gốc ≥ 0,96 (CRF 23 cũ ra ~0,93).
//   [2] Video lớn kiểu thư viện ảnh (1080p, HEVC nếu máy có libx265): vẫn thu
//       về 720x1280, bitrate hình trung bình vẫn trong trần cũ (2,2 Mb/s cộng
//       một bộ đệm 4,4 Mbit chia cho độ dài) — giới hạn dung lượng giữ nguyên.
//
// Máy không có ffmpeg thì bỏ qua (báo rõ). CASA_BAT_BUOC_FFMPEG=1 để đỏ.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 7880);

const coFf = (() => {
  try {
    return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0
      && spawnSync('ffprobe', ['-version'], { stdio: 'ignore' }).status === 0;
  } catch (_) { return false; }
})();
const coX265 = coFf && /libx265/.test(spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || '');

function ff(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg dựng mẫu lỗi: ${r.stderr}`);
}
function hinhCua(tep) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', tep], { encoding: 'utf8' });
  return r.status === 0 ? (JSON.parse(r.stdout).streams || []).find(s => s.codec_type === 'video') : null;
}
const coXoay = s => (s && s.side_data_list || []).some(d => d && d.rotation !== undefined && Number(d.rotation) !== 0);
// SSIM toàn khung giữa hai tệp (ffmpeg tự áp cờ xoay của tệp gốc khi giải mã).
function ssim(a, b) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', a, '-i', b,
    '-filter_complex', '[0:v][1:v]ssim', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = /All:([0-9.]+)/.exec(r.stderr || '');
  return m ? Number(m[1]) : null;
}
const cho = ms => new Promise(r => setTimeout(r, ms));

async function nen(BASE, cookie, tep) {
  const req = taoReq(BASE);
  const buf = fs.readFileSync(tep);
  const bd = await req('POST', '/api/albums/video/bat-dau',
    { cookie, body: { ten: 'IMG_0001.MOV', kichThuoc: buf.length, loai: 'video/quicktime' } });
  if (bd.status !== 201) return { loi: bd };
  const { id, kichMoiPhan } = bd.data;
  for (let so = 0; so * kichMoiPhan < buf.length; so += 1) {
    const res = await fetch(`${BASE}/api/albums/video/${id}/phan/${so}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', Cookie: cookie },
      body: buf.subarray(so * kichMoiPhan, (so + 1) * kichMoiPhan),
    });
    if (res.status !== 200) return { loi: res.status };
  }
  await req('POST', `/api/albums/video/${id}/xong`, { cookie });
  let tt = null;
  for (let i = 0; i < 480; i += 1) {
    tt = await req('GET', `/api/albums/video/${id}`, { cookie });
    if (tt.status !== 200 || ['xong', 'loi'].includes(tt.data.trangThai)) break;
    await cho(250);
  }
  return { id, tt: tt && tt.data };
}

const DIR = thuMucTam('nen-video-nguon-nho');
const MAU = path.join(DIR, '..', 'nen-video-nguon-nho-mau');
fs.rmSync(MAU, { recursive: true, force: true });
fs.mkdirSync(MAU, { recursive: true });

try {
  if (!coFf) {
    if (process.env.CASA_BAT_BUOC_FFMPEG === '1') {
      check('máy chạy bài có ffmpeg và ffprobe (CASA_BAT_BUOC_FFMPEG=1)', false);
    } else {
      console.log('\n⚠  MÁY NÀY KHÔNG CÓ ffmpeg — BỎ QUA bài video quay trực tiếp.');
    }
  } else {
    // Cảnh có chi tiết và chuyển động (hạt mịn trôi chậm, như máy quay lia),
    // để bộ nén phải thật sự tiêu bit — màu phẳng thì CRF nào cũng như nhau.
    const canh = (kich, giay) => `testsrc2=size=${kich}:rate=30:duration=${giay},`
      + 'noise=alls=40:allf=u,scroll=h=0.002:v=0.001,gblur=sigma=0.6';

    // Kiểu iPhone quay trực tiếp: 480x270 H.264 ~1 Mb/s, cờ xoay 90° theo chiều kim.
    const thoNho = path.join(MAU, 'nho-tho.mp4');
    ff(['-f', 'lavfi', '-i', `${canh('960x540', 8)},scale=480:270`, '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8',
      '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'medium', '-b:v', '1000k', '-maxrate', '1200k', '-bufsize', '2000k',
      '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '64k', '-shortest', thoNho]);
    const NHO = path.join(MAU, 'quay-truc-tiep.mov');
    ff(['-display_rotation', '-90', '-i', thoNho, '-c', 'copy', NHO]);
    const vNho = hinhCua(NHO);
    check('đối chứng — mẫu quay trực tiếp: 480x270, có cờ xoay, ~1 Mb/s',
      vNho && vNho.width === 480 && vNho.height === 270 && coXoay(vNho)
        && Number(vNho.bit_rate) > 700000 && Number(vNho.bit_rate) < 1400000,
      vNho && [vNho.width, vNho.height, vNho.bit_rate]);

    // Kiểu thư viện ảnh: 1080p, HEVC (máy có libx265) hay H.264, ~9 Mb/s, cờ xoay.
    const thoLon = path.join(MAU, 'lon-tho.mp4');
    ff(['-f', 'lavfi', '-i', canh('1920x1080', 20), '-f', 'lavfi', '-i', 'sine=frequency=440:duration=20',
      ...(coX265
        ? ['-c:v', 'libx265', '-x265-params', 'log-level=error', '-tag:v', 'hvc1']
        : ['-c:v', 'libx264']),
      '-preset', 'ultrafast', '-b:v', '9000k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', thoLon]);
    const LON = path.join(MAU, 'thu-vien.mov');
    ff(['-display_rotation', '-90', '-i', thoLon, '-c', 'copy', LON]);

    sinhDuLieu(DIR);
    const sv = await dungMayChu({ port: CONG, dir: DIR, env: { HEN_GIO_PHUT: '0' } });
    const co = (await taoLogin(taoReq(sv.BASE))('giaovien', '123456')).cookie;
    check('đối chứng — cô đăng nhập được', !!co);
    const ra = id => path.join(DIR, 'video-tam', `${id}.mp4`);

    // =====================================================================
    console.log('\n[1] Video nhỏ kiểu iPhone quay trực tiếp: không phóng to, không mờ thêm');
    {
      const k = await nen(sv.BASE, co, NHO);
      check('nén xong', k.tt && k.tt.trangThai === 'xong', k);
      const v = k.id && hinhCua(ra(k.id));
      check('ra đúng 270x480 (đứng dọc, không phóng to)', v && v.width === 270 && v.height === 480, v && [v.width, v.height]);
      check('tệp ra không còn cờ xoay', !!v && !coXoay(v), v && v.side_data_list);
      const s = v ? ssim(ra(k.id), NHO) : null;
      check(`không mờ thêm so với tệp gốc: SSIM ≥ 0,96 (đo được ${s})`, s !== null && s >= 0.96, s);
      check(`bitrate hình không rơi còn một nửa tệp gốc (vào ${vNho.bit_rate}, ra ${v && v.bit_rate})`,
        !!v && Number(v.bit_rate) >= 0.7 * Number(vNho.bit_rate), v && v.bit_rate);
    }

    // =====================================================================
    console.log(`\n[2] Video lớn kiểu thư viện ảnh (${coX265 ? 'HEVC' : 'H.264'} 1080p): vẫn 720p, vẫn dưới trần bitrate`);
    {
      const k = await nen(sv.BASE, co, LON);
      check('nén xong', k.tt && k.tt.trangThai === 'xong', k);
      const v = k.id && hinhCua(ra(k.id));
      check('thu về 720x1280', v && v.width === 720 && v.height === 1280, v && [v.width, v.height]);
      check(`bitrate hình trong trần 2,2 Mb/s + 4,4 Mbit / 20 giây: ${v && v.bit_rate}`,
        !!v && Number(v.bit_rate) <= 2200000 + 4400000 / 20, v && v.bit_rate);
    }
    sv.dung();
  }
} catch (err) {
  check(`bài chạy không lỗi: ${err.message}`, false);
} finally {
  donThuMucTam(DIR);
  fs.rmSync(MAU, { recursive: true, force: true });
}
tongKet();
