// Bài canh U22 — ẢNH CÂU CHUYỆN TRONG ALBUM KHÔNG GẮN LẠI SANG BÉ KHÁC ĐƯỢC.
//
// Chạy bằng:  node test/album-anh-cau-chuyen-gan-lai-be-1712.test.mjs
//
// Câu chuyện cô kể cho gia đình là LỚP 3 — chỉ phụ huynh của chính bé đó đọc
// (CLAUDE.md, nhà trường chốt A15). Ảnh câu chuyện về album theo thẻ (đường kể
// của cô ở Hành trình, hoặc "Thêm từ câu chuyện đã kể" ở Album) mang câu
// chuyện làm chú thích và gắn thẻ bé chính. Trước bản vá, cô vào Album gắn lại
// thẻ tấm ấy sang bé khác (một tấm hay nhiều tấm một lượt) là gia đình bé mới
// đọc nguyên văn câu chuyện riêng và tải được ảnh của bé chính.
//
//   [1] Gắn lại MỘT tấm ảnh câu chuyện (đường kể của cô) → bị chặn, lời tiếng Việt.
//   [2] Gắn thẻ NHIỀU tấm một lượt có lẫn ảnh câu chuyện → bị chặn cả lượt.
//   [3] Ảnh câu chuyện thêm qua "Thêm từ câu chuyện đã kể" cũng bị chặn.
//   [4] Ảnh thường vẫn gắn lại được như cũ (một tấm và nhiều tấm).
//   [5] Màn của cô biết tấm nào là ảnh câu chuyện; gia đình không nhận cờ ấy.
import { thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin, batPhanHe } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('album-anh-cau-chuyen-gan-lai-be-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh', 'album']);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8447), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const GV = (await login('giaovien', '123456')).cookie;     // cô nhóm Chồi 2 (c1)
const PH1 = (await login('phuhuynh', '123456')).cookie;    // nhà bé An (s1)
const PH5 = (await login('ph.minh', '123456')).cookie;     // nhà bé Gia Bảo (s6), cùng nhóm

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const chiTiet = async (cookie, id) => (await req('GET', `/api/albums/${id}`, { cookie })).data || {};
const theCua = async (albumId, photoId) =>
  ((await chiTiet(GV, albumId)).photos || []).find(p => p.id === photoId)?.beTrongAnh?.map(b => b.id).sort().join() ?? null;
const ganMot = (albumId, photoId, studentIds) =>
  req('PUT', `/api/albums/${albumId}/photos/${photoId}/be`, { cookie: GV, body: { studentIds } });
const ganNhieu = (albumId, photoIds, studentIds) =>
  req('PUT', `/api/albums/${albumId}/gan-the-nhieu-anh`, { cookie: GV, body: { photoIds, studentIds } });
const byteCua = async (albumId, photoId, cookie) =>
  (await fetch(`${sv.BASE}/api/albums/${albumId}/photo/${photoId}`, { headers: { cookie } })).status;
const loiChan = r => r.status === 409
  && /câu chuyện của một bé/.test(r.data?.error || '') && /Ghi nhầm bé/.test(r.data?.error || '');

// Gia đình bé Gia Bảo không được thấy câu chuyện riêng, không tải được ảnh.
async function nhaKhacKhongThay(albumId, photoId, dau, nhan) {
  const xem = await chiTiet(PH5, albumId);
  check(`${nhan}: nhà bé Gia Bảo KHÔNG đọc được câu chuyện riêng của bé An`,
    !JSON.stringify(xem).includes(dau), xem.photos);
  check(`${nhan}: nhà bé Gia Bảo KHÔNG thấy tấm ảnh đó`,
    !(xem.photos || []).some(p => p.id === photoId), xem.photos);
  const st = await byteCua(albumId, photoId, PH5);
  check(`${nhan}: nhà bé Gia Bảo KHÔNG tải được ảnh của bé An`, st !== 200, st);
}

try {
  const al = await req('POST', '/api/albums', {
    cookie: GV,
    body: { title: 'Hành trình riêng từng bé', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'ANH-THUONG' }] },
  });
  check('đối chứng — cô tạo album theo thẻ có một ảnh thường', al.status === 201 && al.data?.cheDo === 'theo-the', al.data);
  const ALB = al.data.id;
  const THUONG = al.data.photos[0].id;

  // =========================================================================
  console.log('\n[1] Gắn lại một tấm ảnh câu chuyện (đường kể của cô) bị chặn');
  const CHUYEN = 'CHUYEN-RIENG-MOT: tuần này con hay khóc khi chia tay mẹ';
  const qs = await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé ngồi góc lớp', anh: ANH } });
  const cb = await req('POST', `/api/hanhtrinh/${qs.data?.id}/cong-bo`, {
    cookie: GV, body: { cauChuyen: CHUYEN, albumId: ALB, beTrongAnh: [] },
  });
  check('đối chứng — cô kể chuyện cho nhà bé An, ảnh về album theo thẻ', cb.status === 200 && cb.data?.daVeAlbum?.id === ALB, cb.data);
  const CC = ((await chiTiet(GV, ALB)).photos || []).find(p => p.caption === CHUYEN)?.id;
  check('đối chứng — ảnh câu chuyện ở trong album, gắn thẻ bé An', !!CC && await theCua(ALB, CC) === 's1');

  for (const [ds, nhan] of [[['s6'], 'đổi hẳn sang bé Gia Bảo'], [['s1', 's6'], 'thêm bé Gia Bảo'], [[], 'gỡ hết thẻ']]) {
    const r = await ganMot(ALB, CC, ds);
    check(`${nhan}: máy chủ chặn (409), chỉ cô sang "Ghi nhầm bé" ở Hành trình`, loiChan(r), r);
  }
  check('thẻ của ảnh câu chuyện vẫn là bé An', await theCua(ALB, CC) === 's1', await theCua(ALB, CC));
  await nhaKhacKhongThay(ALB, CC, 'CHUYEN-RIENG-MOT', 'sau khi bị chặn');
  check('nhà bé An vẫn thấy ảnh câu chuyện của con', (await chiTiet(PH1, ALB)).photos?.some(p => p.id === CC));

  // =========================================================================
  console.log('\n[2] Gắn thẻ nhiều tấm một lượt có lẫn ảnh câu chuyện bị chặn cả lượt');
  const n = await ganNhieu(ALB, [THUONG, CC], ['s6']);
  check('máy chủ chặn (409) với cùng lời giải thích', loiChan(n), n);
  check('ảnh câu chuyện không thêm thẻ nào', await theCua(ALB, CC) === 's1', await theCua(ALB, CC));
  check('ảnh thường trong cùng lượt cũng không bị gắn nửa chừng', await theCua(ALB, THUONG) === '', await theCua(ALB, THUONG));
  await nhaKhacKhongThay(ALB, CC, 'CHUYEN-RIENG-MOT', 'sau lượt nhiều ảnh');

  // =========================================================================
  console.log('\n[3] Ảnh câu chuyện thêm qua "Thêm từ câu chuyện đã kể" cũng bị chặn');
  const CHUYEN2 = 'CHUYEN-RIENG-HAI: con tự rót nước lần đầu';
  const qs2 = await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId: 's1', moTa: 'Bé rót nước', anh: ANH } });
  const cb2 = await req('POST', `/api/hanhtrinh/${qs2.data?.id}/cong-bo`, {
    cookie: GV, body: { cauChuyen: CHUYEN2, kemTep: true, beTrongAnh: [] },
  });
  check('đối chứng — cô kể chuyện thứ hai, gửi kèm ảnh, chưa lưu album', cb2.status === 200, cb2.data);
  const muc = ((await req('GET', `/api/albums/${ALB}/tu-cau-chuyen`, { cookie: GV })).data?.muc || [])
    .find(m => m.cauChuyen === CHUYEN2);
  const them = await req('POST', `/api/albums/${ALB}/tu-cau-chuyen`, { cookie: GV, body: { tepId: muc?.id } });
  check('đối chứng — cô thêm ảnh câu chuyện thứ hai vào album', them.status === 201, them.data);
  const CC2 = them.data?.photoId;
  check('gắn lại sang bé Gia Bảo bị chặn', loiChan(await ganMot(ALB, CC2, ['s6'])));
  check('gắn nhiều tấm có tấm này bị chặn', loiChan(await ganNhieu(ALB, [CC2], ['s6'])));
  check('thẻ vẫn là bé An', await theCua(ALB, CC2) === 's1', await theCua(ALB, CC2));
  await nhaKhacKhongThay(ALB, CC2, 'CHUYEN-RIENG-HAI', 'ảnh thêm từ câu chuyện');

  // =========================================================================
  console.log('\n[4] Ảnh thường vẫn gắn lại được như cũ');
  const n2 = await ganNhieu(ALB, [THUONG], ['s1']);
  check('gắn nhiều tấm chỉ gồm ảnh thường: được', n2.status === 200 && n2.data?.soAnh === 1, n2.data);
  const m2 = await ganMot(ALB, THUONG, ['s6']);
  check('gắn lại một ảnh thường sang bé Gia Bảo: được', m2.status === 200 && m2.data?.studentIds?.join() === 's6', m2.data);
  check('nhà bé Gia Bảo thấy ảnh thường vừa gắn con mình',
    (await chiTiet(PH5, ALB)).photos?.some(p => p.id === THUONG));
  check('nhà bé Gia Bảo tải được ảnh thường đó', await byteCua(ALB, THUONG, PH5) === 200);

  // =========================================================================
  console.log('\n[5] Màn của cô biết tấm nào là ảnh câu chuyện');
  const cua = await chiTiet(GV, ALB);
  const co = id => (cua.photos || []).find(p => p.id === id)?.laAnhCauChuyen === true;
  check('hai tấm câu chuyện được đánh dấu cho cô', co(CC) && co(CC2), cua.photos);
  check('ảnh thường không bị đánh dấu', !co(THUONG));
  const nha = await chiTiet(PH1, ALB);
  check('gia đình không nhận cờ ảnh câu chuyện', !JSON.stringify(nha.photos || []).includes('laAnhCauChuyen'), nha.photos);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
