// Bài canh ẢNH CÂU CHUYỆN ĐÃ LƯU VỀ ALBUM khi cô sửa một quan sát ghi nhầm bé
// (Đ289, lỗi cambridge-hanhtrinh-1).
//
// Chạy bằng:  node test/hanhtrinh-anh-album-ghi-nham-1712.test.mjs
//
// Khi cô kể câu chuyện và chọn "Lưu ảnh về album", ảnh quan sát được CHÉP sang
// một album theo thẻ, gắn thẻ bé, lấy câu chuyện làm chú thích. Trước bản vá:
//
//   - "Ghi nhầm bé" → chuyển sang bé khác: tấm ảnh vẫn gắn thẻ bé CŨ, chú thích
//     vẫn là câu chuyện, nên gia đình bé cũ vẫn mở được ảnh của bé khác kèm
//     chuyện riêng — đúng điều hộp thoại hứa "app sẽ thu lại".
//   - Kể lại cho bé đúng: sổ chống chép đôi còn dòng cũ nên không chép gì,
//     màn hình vẫn báo "đã lưu về album", gia đình bé đúng thấy 0 ảnh.
//   - "Xoá hẳn quan sát này" ("Ảnh kèm theo cũng được dọn"): ảnh vẫn ở album.
//   - Cô xoá tấm ảnh trong Album rồi kể lại: không chép lại được nữa.
//
// Thu hồi câu chuyện (không đổi bé) thì CẤT ảnh khỏi album, không gỡ hẳn (L37):
// canh ở test/hanhtrinh-thu-hoi-cat-anh-album-1712.test.mjs, bài này không canh.
import { thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin, batPhanHe } from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('hanhtrinh-anh-album-ghi-nham-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh']);

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8403), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const GV = (await login('giaovien', '123456')).cookie;   // cô nhóm Chồi 2 (c1)
const PH1 = (await login('phuhuynh', '123456')).cookie;  // nhà bé An (s1)
const PH4 = (await login('ph.lan', '123456')).cookie;    // nhà bé Khánh Vy (s5)

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const anhCua = async (cookie, albumId) => ((await req('GET', `/api/albums/${albumId}`, { cookie })).data?.photos || []);
const byteAnh = async (cookie, albumId, photoId) =>
  (await fetch(`${sv.BASE}/api/albums/${albumId}/photo/${photoId}`, { headers: { cookie } })).status;
const ghiQuanSat = async (studentId) => {
  const r = await req('POST', '/api/hanhtrinh', { cookie: GV, body: { studentId, moTa: 'Bé xếp tháp năm tầng', anh: ANH } });
  return r.data?.id;
};
const keVaLuuAlbum = (id, cauChuyen, albumId) =>
  req('POST', `/api/hanhtrinh/${id}/cong-bo`, { cookie: GV, body: { cauChuyen, albumId, beTrongAnh: [] } });

try {
  const al = await req('POST', '/api/albums', {
    cookie: GV, body: { title: 'Góc từng bé', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh mở đầu' }] },
  });
  check('cô tạo album theo thẻ', al.status === 201 && al.data?.cheDo === 'theo-the', al.data);
  const ALB = al.data.id;

  // =========================================================================
  console.log('\n[1] Ghi nhầm bé → chuyển sang bé đúng: ảnh rời album của nhà bé cũ');
  const CHUYEN_S1 = 'CHUYEN_RIENG_S1: hôm nay con xếp được tháp năm tầng';
  const ID = await ghiQuanSat('s1');
  check('cô ghi quan sát có ảnh cho bé An', !!ID);
  const cb = await keVaLuuAlbum(ID, CHUYEN_S1, ALB);
  check('kể cho gia đình và lưu ảnh về album', cb.status === 200 && cb.data?.daVeAlbum?.id === ALB, cb.data);
  const truoc = (await anhCua(PH1, ALB)).filter(p => p.caption === CHUYEN_S1);
  check('nhà bé An thấy tấm ảnh kèm câu chuyện (đúng như cô vừa làm)', truoc.length === 1, truoc);
  const PHOTO_CU = truoc[0]?.id;

  const mv = await req('PUT', `/api/hanhtrinh/${ID}`, { cookie: GV, body: { studentId: 's5' } });
  check('cô chuyển quan sát sang bé Khánh Vy', mv.status === 200 && mv.data?.studentId === 's5', mv.data);
  check('quan sát không còn báo "đã lưu về album"', mv.status === 200 && !mv.data?.daVeAlbum, mv.data?.daVeAlbum);
  const sauChuyen = await anhCua(PH1, ALB);
  check('nhà bé An KHÔNG còn thấy tấm ảnh hay câu chuyện', !sauChuyen.some(p => p.id === PHOTO_CU || /CHUYEN_RIENG_S1/.test(p.caption || '')), sauChuyen);
  check('nhà bé An KHÔNG tải được byte tấm ảnh đó', PHOTO_CU && await byteAnh(PH1, ALB, PHOTO_CU) !== 200);
  const coXem = await anhCua(GV, ALB);
  check('trong album không còn tấm chép của quan sát ghi nhầm', !coXem.some(p => p.id === PHOTO_CU), coXem.map(p => p.id));
  check('ảnh khác của album còn nguyên', coXem.some(p => p.caption === 'Ảnh mở đầu'), coXem.map(p => p.caption));

  // =========================================================================
  console.log('\n[2] Kể lại cho bé đúng → ảnh về album, gắn thẻ bé đúng');
  const CHUYEN_S5 = 'CHUYEN_RIENG_S5: con tự xếp tháp';
  const cb2 = await keVaLuuAlbum(ID, CHUYEN_S5, ALB);
  check('kể lại cho bé Khánh Vy có chọn album', cb2.status === 200 && cb2.data?.daVeAlbum?.id === ALB, cb2.data);
  const s5Thay = (await anhCua(PH4, ALB)).filter(p => p.caption === CHUYEN_S5);
  check('nhà bé Khánh Vy THẤY tấm ảnh kèm câu chuyện của con', s5Thay.length === 1, await anhCua(PH4, ALB));
  const PHOTO_S5 = s5Thay[0]?.id;
  check('nhà bé An không thấy tấm của bé Khánh Vy', !(await anhCua(PH1, ALB)).some(p => p.id === PHOTO_S5 || /CHUYEN_RIENG/.test(p.caption || '')));

  // =========================================================================
  console.log('\n[3] Xoá hẳn quan sát → ảnh đã lưu về album cũng được dọn');
  const del = await req('DELETE', `/api/hanhtrinh/${ID}`, { cookie: GV });
  check('cô xoá quan sát', del.status === 200, del.data);
  const sauXoa = await anhCua(GV, ALB);
  check('album không còn tấm của quan sát đã xoá', !!PHOTO_S5 && !sauXoa.some(p => p.id === PHOTO_S5), sauXoa.map(p => p.id));
  check('album chỉ còn đúng ảnh mở đầu, không sót tấm chép nào', sauXoa.length === 1, sauXoa.map(p => p.caption));
  check('nhà bé Khánh Vy không còn thấy tấm đó', !!PHOTO_S5 && !(await anhCua(PH4, ALB)).some(p => p.id === PHOTO_S5));
  check('ảnh khác của album còn nguyên', sauXoa.some(p => p.caption === 'Ảnh mở đầu'), sauXoa.map(p => p.caption));

  // =========================================================================
  console.log('\n[4] Cô xoá tấm ảnh trong Album rồi kể lại → ảnh được chép lại');
  const ID2 = await ghiQuanSat('s1');
  const cb3 = await keVaLuuAlbum(ID2, 'Chuyện lần một', ALB);
  check('kể và lưu về album', cb3.status === 200 && cb3.data?.daVeAlbum?.id === ALB, cb3.data);
  const tam = (await anhCua(GV, ALB)).find(p => p.caption === 'Chuyện lần một');
  const xoaAnh = await req('DELETE', `/api/albums/${ALB}/photos/${tam?.id}`, { cookie: GV });
  check('cô xoá tấm đó trong Album', xoaAnh.status === 200, xoaAnh.data);
  const htCo = (await req('GET', '/api/hanhtrinh?studentId=s1', { cookie: GV })).data?.quanSat || [];
  const q2 = htCo.find(q => q.id === ID2);
  check('màn của cô thôi báo "đã lưu về album" (ô chọn album hiện lại để lưu lại)', !!q2 && !q2.daVeAlbum, q2?.daVeAlbum);
  const th = await req('POST', `/api/hanhtrinh/${ID2}/thu-hoi`, { cookie: GV });
  check('cô thu hồi câu chuyện', th.status === 200, th.data);
  const cb4 = await keVaLuuAlbum(ID2, 'Chuyện lần hai', ALB);
  check('kể lại, chọn album', cb4.status === 200, cb4.data);
  const lai = (await anhCua(PH1, ALB)).filter(p => p.caption === 'Chuyện lần hai');
  check('nhà bé An thấy tấm ảnh mới trong album (không bị bỏ qua lặng lẽ)', lai.length === 1, await anhCua(PH1, ALB));
  check('và màn hình báo đúng "đã lưu về album"', cb4.data?.daVeAlbum?.id === ALB, cb4.data?.daVeAlbum);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
