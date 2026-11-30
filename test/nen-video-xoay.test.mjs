// Bài canh CHIỀU VIDEO khi máy chủ nén (Đ262a, phiếu thử 27/11 T5 + A19).
//
// Chạy bằng:  node test/nen-video-xoay.test.mjs
//
// Trường thử trên máy thật: cô quay video DỌC bằng iPhone, đăng album, gia
// đình mở ra thấy video NẰM NGANG. Ô xem trước trong form của cô thì trống.
//
// Bài cũ (`nen-video-may-chu`) chỉ đo KÍCH THƯỚC đầu ra (720x1280). Kích thước
// đúng mà hình quay ngược 180° hay lật gương vẫn qua. Bài này đo ĐIỂM ẢNH: dựng
// một khung dọc có ô đỏ ở góc TRÊN-TRÁI, giấu nó vào tệp "kiểu iPhone" (điểm
// ảnh ghi ngang + cờ xoay), rồi đòi tệp ra và ảnh bìa có ô đỏ đúng góc ấy.
//
//   [1] Các kiểu cờ xoay thật hay gặp: iPhone cầm dọc (xoay 90° theo chiều
//       kim đồng hồ), cầm dọc ngược (270°), lộn ngược (180°); HEVC 10-bit
//       .mov có hai luồng tiếng và một luồng dữ liệu; video ngang không cờ.
//       Đầu ra đúng chiều, KHÔNG còn cờ xoay; ảnh bìa đúng chiều.
//   [2] ffmpeg mà tự-xoay không áp (giả bằng một lớp bọc thêm `-noautorotate`):
//       máy chủ vẫn xoay đúng bằng bộ lọc tường minh, đầu ra không còn cờ.
//   [3] ffmpeg đời cũ chưa có `-display_rotation` (lớp bọc từ chối tham số đó):
//       máy chủ lùi về đường tự-xoay của ffmpeg, video vẫn ra đúng chiều.
//   [4] Ảnh bìa của lượt CHƯA đăng (ô xem trước trong form): chỉ đúng người
//       gửi lấy được; cô khác 404, gia đình 403, lượt chưa xong 404.
//
// Máy không có ffmpeg thì bỏ qua (báo rõ). CASA_BAT_BUOC_FFMPEG=1 để đỏ.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 7500);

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
function probe(tep) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', tep], { encoding: 'utf8' });
  return r.status === 0 ? JSON.parse(r.stdout) : null;
}
const coXoay = s => (s && s.side_data_list || []).some(d => d && d.rotation !== undefined && Number(d.rotation) !== 0);

// Khung đầu của tệp (video hay ảnh) → điểm ảnh RGB. ffmpeg giải mã, nên ảnh
// đọc ra ĐÚNG như trình phát vẽ sau khi áp cờ xoay (nếu tệp còn cờ).
function khungDau(tep) {
  const p = probe(tep);
  const v = p && p.streams.find(s => s.codec_type === 'video');
  if (!v) return null;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', tep, '-frames:v', '1',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) return null;
  // Kích thước sau khi áp cờ xoay: xoay 90° / 270° thì rộng và cao đổi chỗ.
  const xoay = ((v.side_data_list || []).find(d => d && d.rotation !== undefined) || {}).rotation || 0;
  let w = v.width; let h = v.height;
  if (Math.abs(Number(xoay)) % 180 === 90) [w, h] = [h, w];
  if (w * h * 3 !== r.stdout.length) return null;
  const mau = (fx, fy) => {
    const x = Math.floor(w * fx); const y = Math.floor(h * fy);
    const i = (y * w + x) * 3;
    return [r.stdout[i], r.stdout[i + 1], r.stdout[i + 2]];
  };
  return { w, h, mau };
}
// Khung đầu KHÔNG áp cờ xoay — đúng thứ trình phát bỏ qua cờ sẽ vẽ ra.
function khungThoCua(tep) {
  const p = probe(tep);
  const v = p && p.streams.find(s => s.codec_type === 'video');
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-noautorotate', '-i', tep, '-frames:v', '1',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 });
  if (!v || r.status !== 0 || v.width * v.height * 3 !== r.stdout.length) return null;
  const mau = (fx, fy) => {
    const i = (Math.floor(v.height * fy) * v.width + Math.floor(v.width * fx)) * 3;
    return [r.stdout[i], r.stdout[i + 1], r.stdout[i + 2]];
  };
  return { w: v.width, h: v.height, mau };
}
const laDo = ([r, g, b]) => r > 170 && g < 90 && b < 90;
const laXanh = ([r, g, b]) => b > 170 && r < 90 && g < 90;
// Ô đỏ ở góc trên-trái, phần còn lại xanh lam: chỉ MỘT trong tám cách xoay /
// lật cho ra đúng hình này.
const dungChieu = k => !!k && k.h > k.w && laDo(k.mau(0.2, 0.2)) && laXanh(k.mau(0.8, 0.2))
  && laXanh(k.mau(0.2, 0.8)) && laXanh(k.mau(0.8, 0.8));
const tomTat = k => k && { w: k.w, h: k.h, tt: k.mau(0.2, 0.2), tp: k.mau(0.8, 0.2), dt: k.mau(0.2, 0.8), dp: k.mau(0.8, 0.8) };

const cho = ms => new Promise(r => setTimeout(r, ms));
async function guiTungPhan(BASE, cookie, tienTo, buf, ten = 'IMG_0001.MOV') {
  const req = taoReq(BASE);
  const bd = await req('POST', `${tienTo}/bat-dau`, { cookie, body: { ten, kichThuoc: buf.length, loai: 'video/quicktime' } });
  if (bd.status !== 201) return { bd };
  const { id, kichMoiPhan } = bd.data;
  for (let so = 0; so * kichMoiPhan < buf.length; so += 1) {
    const res = await fetch(`${BASE}${tienTo}/${id}/phan/${so}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', Cookie: cookie },
      body: buf.subarray(so * kichMoiPhan, (so + 1) * kichMoiPhan),
    });
    if (res.status !== 200) return { bd, loiPhan: res.status };
  }
  const xong = await req('POST', `${tienTo}/${id}/xong`, { cookie });
  return { bd, id, xong };
}
async function choXong(BASE, cookie, tienTo, id, giay = 90) {
  const req = taoReq(BASE);
  let r = null;
  for (let i = 0; i < giay * 4; i += 1) {
    r = await req('GET', `${tienTo}/${id}`, { cookie });
    if (r.status !== 200 || ['xong', 'loi'].includes(r.data.trangThai)) return r;
    await cho(250);
  }
  return r;
}

const DIR = thuMucTam('nen-video-xoay');
const MAU = path.join(DIR, '..', 'nen-video-xoay-mau');
fs.rmSync(MAU, { recursive: true, force: true });
fs.mkdirSync(MAU, { recursive: true });

try {
  if (!coFf) {
    if (process.env.CASA_BAT_BUOC_FFMPEG === '1') {
      check('máy chạy bài có ffmpeg và ffprobe (CASA_BAT_BUOC_FFMPEG=1)', false);
    } else {
      console.log('\n⚠  MÁY NÀY KHÔNG CÓ ffmpeg — BỎ QUA bài chiều video.');
    }
  } else {
    // KHUNG ĐÚNG CHIỀU mà cô nhìn thấy trên màn hình iPhone lúc quay: dọc
    // 540x960, ô đỏ góc trên-trái. Nhỏ hơn 720 để máy chủ không đổi cỡ — chỉ
    // đo chiều.
    const DUNG = path.join(MAU, 'dung.mp4');
    ff(['-f', 'lavfi', '-i', 'color=c=blue:s=540x960:r=30', '-f', 'lavfi', '-i', 'color=c=red:s=270x480:r=30',
      '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000',
      '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[v]', '-map', '[v]', '-map', '2:a',
      '-t', '2', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', DUNG]);
    check('đối chứng — khung mẫu đúng chiều có ô đỏ trên-trái', dungChieu(khungDau(DUNG)), tomTat(khungDau(DUNG)));

    // Giấu khung đúng chiều vào tệp "kiểu iPhone": điểm ảnh ghi theo cảm biến
    // (xoay ngược lại), cờ xoay báo trình phát xoay về. `-display_rotation`
    // nhận độ NGƯỢC chiều kim đồng hồ — đúng số ffprobe in ra ở `rotation`.
    const MAU_XOAY = [
      { ten: 'iPhone cầm dọc (cờ xoay 90° theo chiều kim, ffprobe rotation=-90)', loc: 'transpose=cclock', r: '-90' },
      { ten: 'cầm dọc ngược (270°, rotation=90)', loc: 'transpose=clock', r: '90' },
      { ten: 'lộn ngược (180°)', loc: 'hflip,vflip', r: '180' },
    ];
    const tepMau = {};
    for (const [i, m] of MAU_XOAY.entries()) {
      const tho = path.join(MAU, `tho${i}.mp4`);
      ff(['-i', DUNG, '-vf', m.loc, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'copy', tho]);
      const mov = path.join(MAU, `xoay${i}.mov`);
      ff(['-display_rotation', m.r, '-i', tho, '-c', 'copy', mov]);
      tepMau[m.ten] = mov;
    }
    // HEVC 10-bit kiểu iPhone đời mới: .mov, thẻ hvc1, HAI luồng tiếng và một
    // luồng dữ liệu (timecode), cờ xoay 90° theo chiều kim.
    if (coX265) {
      const tho = path.join(MAU, 'hevc-tho.mov');
      ff(['-i', DUNG, '-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000', '-map', '0:v', '-map', '0:a', '-map', '1:a',
        '-vf', 'transpose=cclock', '-t', '2', '-c:v', 'libx265', '-x265-params', 'log-level=error', '-tag:v', 'hvc1',
        '-pix_fmt', 'yuv420p10le', '-c:a', 'aac', '-timecode', '00:00:00:00', tho]);
      const mov = path.join(MAU, 'hevc.mov');
      ff(['-display_rotation', '-90', '-i', tho, '-map', '0', '-c', 'copy', '-timecode', '00:00:00:00', mov]);
      const p = probe(mov);
      check('đối chứng — mẫu HEVC có hvc1, 2 luồng tiếng, luồng dữ liệu, cờ xoay',
        p && p.streams.some(s => s.codec_name === 'hevc' && coXoay(s))
          && p.streams.filter(s => s.codec_type === 'audio').length === 2
          && p.streams.some(s => s.codec_type === 'data'), p && p.streams.map(s => [s.codec_type, s.codec_name]));
      tepMau['HEVC 10-bit .mov, hai luồng tiếng, luồng dữ liệu (cờ 90° theo chiều kim)'] = mov;
    } else {
      console.log('  ⚠ ffmpeg của máy này không có libx265 — bỏ mẫu HEVC');
    }
    for (const [ten, tep] of Object.entries(tepMau)) {
      const p = probe(tep);
      const v = p.streams.find(s => s.codec_type === 'video');
      // Lộn ngược 180° thì điểm ảnh vẫn dọc; hai kiểu kia ghi ngang.
      check(`đối chứng — ${ten}: điểm ảnh ghi ${v.width}x${v.height}, có cờ xoay, chưa áp cờ thì sai chiều`,
        coXoay(v) && !dungChieu(khungThoCua(tep)), v && [v.width, v.height, v.side_data_list]);
    }

    // Lớp bọc ffmpeg để giả hai kiểu máy chủ khác: tự-xoay không áp, và ffmpeg
    // đời cũ chưa có `-display_rotation`. Chế độ đọc từ tệp, đổi giữa bài.
    const CHE_DO = path.join(MAU, 'che-do');
    fs.writeFileSync(CHE_DO, 'that');
    const BOC = path.join(MAU, 'ffmpeg-boc.sh');
    fs.writeFileSync(BOC, `#!/bin/sh
mode=$(cat "${CHE_DO}" 2>/dev/null)
case "$mode" in
  khong-tu-xoay) exec ffmpeg -noautorotate "$@" ;;
  cu)
    for a in "$@"; do
      if [ "$a" = "-display_rotation" ]; then echo "Unrecognized option 'display_rotation'." >&2; exit 8; fi
    done
    exec ffmpeg "$@" ;;
  *) exec ffmpeg "$@" ;;
esac
`);
    fs.chmodSync(BOC, 0o755);

    sinhDuLieu(DIR);
    const sv = await dungMayChu({ port: CONG, dir: DIR, env: { HEN_GIO_PHUT: '0', CASA_FFMPEG: BOC } });
    const req = taoReq(sv.BASE);
    const login = taoLogin(req);
    const co = (await login('giaovien', '123456')).cookie;
    const co2 = (await login('giaovien2', '123456')).cookie;
    const ph = (await login('phuhuynh', '123456')).cookie;
    check('đối chứng — đăng nhập được hai cô và một gia đình', !!co && !!co2 && !!ph);
    const TT = '/api/albums/video';
    const tam = (id, duoi) => path.join(DIR, 'video-tam', `${id}.${duoi}`);

    // Nén một mẫu, trả { id, ra, bia } — tệp ra và ảnh bìa còn nằm ở thư mục
    // tạm vì chưa đăng.
    const nen = async (tep) => {
      const g = await guiTungPhan(sv.BASE, co, TT, fs.readFileSync(tep));
      const tt = g.id ? await choXong(sv.BASE, co, TT, g.id) : null;
      return { id: g.id, tt: tt && tt.data, ra: g.id && tam(g.id, 'mp4'), bia: g.id && tam(g.id, 'jpg') };
    };
    const kiemDau = (nhan, k) => {
      const p = probe(k.ra);
      const v = p && p.streams.find(s => s.codec_type === 'video');
      check(`${nhan}: nén xong`, k.tt && k.tt.trangThai === 'xong', k.tt);
      check(`${nhan}: tệp ra KHÔNG còn cờ xoay`, !!v && !coXoay(v), v && v.side_data_list);
      check(`${nhan}: tệp ra đứng đúng chiều (dọc, ô đỏ trên-trái)`, dungChieu(khungDau(k.ra)), tomTat(khungDau(k.ra)));
      check(`${nhan}: ảnh bìa đúng chiều (dọc, ô đỏ trên-trái)`, fs.existsSync(k.bia) && dungChieu(khungDau(k.bia)),
        fs.existsSync(k.bia) && tomTat(khungDau(k.bia)));
    };

    // =====================================================================
    console.log('\n[1] Các kiểu cờ xoay hay gặp → đầu ra và ảnh bìa đúng chiều');
    for (const [ten, tep] of Object.entries(tepMau)) kiemDau(ten, await nen(tep));
    {
      const k = await nen(DUNG);
      kiemDau('video dọc không cờ xoay (đối chứng)', k);
    }

    // =====================================================================
    console.log('\n[2] ffmpeg mà tự-xoay không áp → máy chủ tự xoay tường minh');
    fs.writeFileSync(CHE_DO, 'khong-tu-xoay');
    kiemDau('tự-xoay không áp, iPhone cầm dọc', await nen(Object.values(tepMau)[0]));
    kiemDau('tự-xoay không áp, lộn ngược', await nen(Object.values(tepMau)[2]));

    // =====================================================================
    console.log('\n[3] ffmpeg đời cũ chưa có -display_rotation → lùi về tự-xoay, vẫn đúng chiều');
    fs.writeFileSync(CHE_DO, 'cu');
    kiemDau('ffmpeg đời cũ, iPhone cầm dọc', await nen(Object.values(tepMau)[0]));
    fs.writeFileSync(CHE_DO, 'that');

    // =====================================================================
    console.log('\n[4] Ảnh bìa của lượt chưa đăng — chỉ người gửi lấy được');
    {
      const k = await nen(Object.values(tepMau)[0]);
      const duong = `${sv.BASE}${TT}/${k.id}/bia`;
      const lay = cookie => fetch(duong, { headers: cookie ? { Cookie: cookie } : {} });
      const r = await lay(co);
      const buf = Buffer.from(await r.arrayBuffer());
      check('người gửi: 200, image/jpeg, không cho lưu đệm dùng chung',
        r.status === 200 && /image\/jpeg/.test(r.headers.get('content-type') || '')
          && buf[0] === 0xff && buf[1] === 0xd8 && /private|no-store/.test(r.headers.get('cache-control') || ''),
        [r.status, r.headers.get('content-type'), r.headers.get('cache-control')]);
      const tepBia = path.join(MAU, 'bia-tai.jpg');
      fs.writeFileSync(tepBia, buf);
      check('ảnh bìa tải về đứng đúng chiều', dungChieu(khungDau(tepBia)), tomTat(khungDau(tepBia)));
      check('cô khác → 404 (không xác nhận lượt tồn tại)', (await lay(co2)).status === 404);
      check('gia đình → 403', (await lay(ph)).status === 403);
      check('chưa đăng nhập → 401', (await lay(null)).status === 401);
      const bd = await req('POST', `${TT}/bat-dau`, { cookie: co, body: { ten: 'x.mov', kichThuoc: 1000, loai: 'video/quicktime' } });
      const chua = await fetch(`${sv.BASE}${TT}/${bd.data.id}/bia`, { headers: { Cookie: co } });
      check('lượt đang gửi dở → 404', chua.status === 404, chua.status);
      await req('DELETE', `${TT}/${bd.data.id}`, { cookie: co });
      const al = await req('POST', '/api/albums', { cookie: co, body: {
        classId: 'c1', title: 'Bé chơi cát', description: 'Cả nhóm ra sân', photos: [{ videoDaNen: k.id }] } });
      check('đăng album bằng lượt ấy → 201', al.status === 201, al.status);
      check('đăng rồi thì đường ảnh bìa của lượt thôi trả (ảnh đã sang album)', (await lay(co)).status === 404);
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
