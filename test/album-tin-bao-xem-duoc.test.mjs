// Bài canh TIN BÁO ALBUM CHỈ TỚI NHÀ XEM ĐƯỢC (Đ262a, phiếu thử 27/11 T5).
//
// Chạy bằng:  node test/album-tin-bao-xem-duoc.test.mjs
//
// Trường thử: nhóm có một gia đình đã xin rút đồng ý chia sẻ ảnh, cô đăng một
// video (chưa gắn tên bé) vào album "Cả nhóm". Luật ảnh nhóm ẩn đúng video ấy
// với mọi nhà — nhưng cả nhóm vẫn nhận tin "Album mới", mở ra không thấy gì.
// App tự nói sai với gia đình.
//
//   [1] Nhóm CÓ bé đã rút đồng ý, album "Cả nhóm", ảnh/video chưa gắn tên:
//       không nhà nào nhận "Album mới" hay "có thêm ảnh" (lời báo chỉ đi khi
//       nhà ấy xem được ít nhất một tấm). Cô được nói rõ ngay lúc đăng: bao
//       nhiêu ảnh/video chưa gắn tên, gắn tên thì gia đình xem được — không lộ
//       nhà nào đã rút. Gắn tên bé → nhà bé ấy nhận tin và xem được.
//   [2] Văn phòng rút đồng ý của một bé ở nhóm khác giữa chừng: album đăng
//       SAU lúc đó cũng không báo ai.
//   [3] Nhóm KHÔNG ai rút: cả nhóm vẫn nhận tin như cũ, một tin mỗi ngày.
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';
import { batChoRutChiaSeAnh } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('album-tin-bao-xem-duoc');
sinhDuLieu(DIR);
batChoRutChiaSeAnh(DIR); // Đ264e: bài canh luật rút đồng ý ② — bật công tắc cấp trường
const mkQt = taoQuanTri(DIR, 'Hiệu Trưởng', 'atb_qt');
daDoiMatKhau(DIR, 'atb_qt');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7505), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
// Một đoạn MP4 thật rất ngắn (máy có ffmpeg); không có thì đăng ảnh thay.
const VIDEO = (() => {
  try {
    const tep = path.join(DIR, 'mau.mp4');
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=blue:s=64x112:r=10',
      '-t', '1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', tep]);
    return r.status === 0 ? `data:video/mp4;base64,${fs.readFileSync(tep).toString('base64')}` : null;
  } catch (_) { return null; }
})();
if (!VIDEO) console.log('  ⚠ máy này không có ffmpeg — đăng ảnh thay cho video');

const tinNhom = async cookie => ((await req('GET', '/api/notifications', { cookie })).data || []);
const tinRieng = async cookie => ((await req('GET', '/api/notifications/rieng-be', { cookie })).data || []);
const soTin = async (cookie, re) => (await tinNhom(cookie)).filter(n => re.test(n.title || '')).length;
const soAnhXem = async (cookie, id) => {
  const r = await req('GET', `/api/albums/${id}`, { cookie });
  return r.status === 200 ? (r.data.photos || []).length : -1;
};

try {
  const qt = (await login('atb_qt', mkQt)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;    // cô nhóm Chồi 2 (c1)
  const GV4 = (await login('giaovien4', '123456')).cookie;  // cô nhóm Nhà trẻ 1 (c4)
  const PH1 = (await login('phuhuynh', '123456')).cookie;   // mẹ bé s1 (c1, đồng ý)
  const PH2 = (await login('phuhuynh2', '123456')).cookie;  // bố bé s3 (c1, ĐÃ RÚT)
  const PH9 = (await login('ph.trang', '123456')).cookie;   // mẹ bé s9 (c4)
  check('đối chứng — đăng nhập được quản trị, hai cô, ba gia đình', !!qt && !!GV && !!GV4 && !!PH1 && !!PH2 && !!PH9);

  // =========================================================================
  console.log('\n[1] Nhóm có bé đã rút đồng ý: không báo nhà nào khi chưa ai xem được');
  {
    const tieuDe = 'Bé chơi với nước';
    const tao = await req('POST', '/api/albums', { cookie: GV, body: {
      classId: 'c1', title: tieuDe, description: 'Cả nhóm chơi với nước ở sân sau',
      photos: [VIDEO ? { video: VIDEO, caption: 'Té nước' } : { dataUrl: ANH }] } });
    check('đăng album "Cả nhóm" → 201', tao.status === 201, tao.status);
    const id = tao.data.id;
    check('đối chứng — gia đình bé đồng ý KHÔNG xem được tấm chưa gắn tên', await soAnhXem(PH1, id) === 0);
    check('KHÔNG nhà nào nhận "Album mới" (mẹ bé s1)', await soTin(PH1, /^Album mới: Bé chơi với nước/) === 0,
      (await tinNhom(PH1)).map(n => n.title));
    check('KHÔNG nhà nào nhận "Album mới" (bố bé s3)', await soTin(PH2, /^Album mới: Bé chơi với nước/) === 0);
    const nhac = tao.data.nhacGanThe || {};
    check('lúc đăng, cô được báo số tấm chưa gắn tên', nhac.soAnhTamAn === 1, nhac);
    check(`lời báo gọi đúng loại tệp ("1 ${VIDEO ? 'video' : 'ảnh'}") và nói cách làm hiện ra (gắn tên bé)`,
      new RegExp(`1 ${VIDEO ? 'video' : 'ảnh'} chưa gắn tên bé`).test(nhac.loiNhac || '')
        && /gắn tên bé/.test(nhac.loiNhac || '') && /gia đình/.test(nhac.loiNhac || ''), nhac.loiNhac);
    check('lời báo KHÔNG nêu tên bé hay nhà nào đã rút', !/Hân|s3|Phạm/.test(nhac.loiNhac || ''), nhac.loiNhac);

    const them = await req('POST', `/api/albums/${id}/photos`, { cookie: GV, body: { photos: [{ dataUrl: ANH }, { dataUrl: ANH }] } });
    check('thêm ảnh → 201, kèm lời nhắc đếm đúng 2 ảnh', them.status === 201 && (them.data.nhacGanThe || {}).soAnhTamAn === 2
      && /2 ảnh chưa gắn tên bé/.test((them.data.nhacGanThe || {}).loiNhac || ''), them.data && them.data.nhacGanThe);
    check('KHÔNG nhà nào nhận "có thêm ảnh"', await soTin(PH1, /Bé chơi với nước" có thêm ảnh/) === 0
      && await soTin(PH2, /Bé chơi với nước" có thêm ảnh/) === 0);

    // Cô gắn tên bé s1 vào tấm đầu → nhà bé s1 nhận tin riêng và xem được.
    const ct = await req('GET', `/api/albums/${id}`, { cookie: GV });
    const tam0 = ct.data.photos[0].id;
    const gan = await req('PUT', `/api/albums/${id}/photos/${tam0}/be`, { cookie: GV, body: { studentIds: ['s1'] } });
    check('gắn tên bé s1 → 200', gan.status === 200, gan);
    check('nhà bé s1 nhận tin "Có ảnh mới của …"', (await tinRieng(PH1)).some(n => /Có ảnh mới của .* trong album "Bé chơi với nước"/.test(n.tieuDe || n.title || '')),
      (await tinRieng(PH1)).map(n => n.tieuDe || n.title));
    check('và xem được đúng tấm đã gắn tên', await soAnhXem(PH1, id) === 1);
  }

  // =========================================================================
  console.log('\n[2] Văn phòng rút đồng ý của một bé nhóm Nhà trẻ 1 → album đăng sau không báo ai');
  {
    const rut = await req('PUT', '/api/admin/students/s10/dong-y', { cookie: qt, body: { chiaSeGiaDinh: false } });
    check('đối chứng — rút đồng ý của bé s10 → 200', rut.status === 200, rut);
    const tao = await req('POST', '/api/albums', { cookie: GV4, body: {
      classId: 'c4', title: 'Giờ ăn trưa', description: 'Các bé tự xúc ăn', photos: [{ dataUrl: ANH }] } });
    check('đăng album → 201', tao.status === 201, tao.status);
    check('ph.trang KHÔNG nhận "Album mới: Giờ ăn trưa"', await soTin(PH9, /^Album mới: Giờ ăn trưa/) === 0,
      (await tinNhom(PH9)).map(n => n.title));
    const lai = await req('PUT', '/api/admin/students/s10/dong-y', { cookie: qt, body: { chiaSeGiaDinh: true } });
    check('đối chứng — đồng ý lại → 200', lai.status === 200, lai);
  }

  // =========================================================================
  console.log('\n[3] Nhóm không ai rút: cả nhóm nhận tin như cũ');
  {
    const tao = await req('POST', '/api/albums', { cookie: GV4, body: {
      classId: 'c4', title: 'Dạo vườn rau', description: 'Các bé ngắm rau cải', photos: [{ dataUrl: ANH }] } });
    check('đăng album → 201, không kèm lời nhắc gắn tên', tao.status === 201 && !tao.data.nhacGanThe, tao.data && tao.data.nhacGanThe);
    check('ph.trang nhận đúng 1 tin "Album mới: Dạo vườn rau"', await soTin(PH9, /^Album mới: Dạo vườn rau/) === 1);
    await req('POST', `/api/albums/${tao.data.id}/photos`, { cookie: GV4, body: { photos: [{ dataUrl: ANH }] } });
    await req('POST', `/api/albums/${tao.data.id}/photos`, { cookie: GV4, body: { photos: [{ dataUrl: ANH }] } });
    check('thêm ảnh hai lượt → đúng 1 tin "có thêm ảnh" (chống lặp như cũ)',
      await soTin(PH9, /"Dạo vườn rau" có thêm ảnh/) === 1);
  }
} catch (err) {
  check(`bài chạy không lỗi: ${err.message}`, false);
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
