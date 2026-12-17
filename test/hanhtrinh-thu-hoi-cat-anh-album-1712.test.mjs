// Bài canh THU HỒI CÂU CHUYỆN THÌ CẤT ẢNH KHỎI ALBUM (L37, chủ dự án duyệt 17/12).
//
// Chạy bằng:  node test/hanhtrinh-thu-hoi-cat-anh-album-1712.test.mjs
//
// Cô kể câu chuyện và lưu ảnh về album theo thẻ — hoặc văn phòng "thêm từ câu
// chuyện" — thì tấm ảnh chép sang album lấy câu chuyện làm chú thích. Trước bản
// vá, thu hồi câu chuyện chỉ gỡ ảnh gửi kèm ở màn Hành trình: tấm ở album vẫn
// nằm đó, gia đình vẫn đọc nguyên văn câu chuyện cô vừa rút lại.
//
// Chủ dự án chốt: thu hồi thì CẤT tấm ảnh khỏi album — không ai thấy, không
// tải được byte — nhưng KHÔNG xoá dòng dữ liệu hay tệp ảnh; kể lại thì đúng tấm
// ấy hiện lại, không sinh bản thứ hai. Câu chuyện không bị thu hồi thì không đổi.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, dungMayChu, taoBoDem, taoReq, taoLogin, batPhanHe,
  taoQuanTri, khoaVaoCoSo, datChucVu,
} from './_chung.mjs';

const Database = createRequire(import.meta.url)('better-sqlite3');

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('hanhtrinh-thu-hoi-cat-anh-album-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh', 'album']);
const mkHT = taoQuanTri(DIR, 'Hiệu Trưởng', 'tc_ht');
datChucVu(DIR, 'tc_ht', 'hieu-truong');
const mkVP1 = taoQuanTri(DIR, 'Văn Phòng Cơ Sở 1', 'tc_vp1');
khoaVaoCoSo(DIR, 'tc_vp1', 'cs1');
datChucVu(DIR, 'tc_vp1', 'vanphong-coso');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8443), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const docCsdl = (sql, ...thamSo) => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true, fileMustExist: true });
  try { return c.prepare(sql).all(...thamSo); } finally { c.close(); }
};
const dongAnh = (photoId) => docCsdl('SELECT id, file, caption FROM album_photos WHERE id = ?', photoId)[0] || null;
const tepConTrenDia = (file) => !!file && fs.existsSync(path.join(DIR, 'uploads', file));
const tepKeCua = (qsId) => docCsdl('SELECT id FROM hanhtrinh_ke_tep WHERE quanSatId = ?', qsId)[0] || null;

async function vao(u, mk) {
  const d = await login(u, mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}

const anhCua = async (cookie, albumId) => ((await req('GET', `/api/albums/${albumId}`, { cookie })).data?.photos || []);
const theAlbum = async (cookie, albumId) => ((await req('GET', '/api/albums', { cookie })).data || []).find(a => a.id === albumId);
const byteAnh = async (cookie, albumId, photoId) =>
  (await fetch(`${sv.BASE}/api/albums/${albumId}/photo/${photoId}`, { headers: { cookie } })).status;
const ghiQuanSat = async (cookie, moTa) => {
  const r = await req('POST', '/api/hanhtrinh', { cookie, body: { studentId: 's1', moTa, anh: ANH } });
  if (r.status !== 201) throw new Error(`Không ghi được quan sát: ${JSON.stringify(r.data)}`);
  return r.data.id;
};

try {
  const HT = await vao('tc_ht', mkHT);
  const VP1 = await vao('tc_vp1', mkVP1);
  const GV = (await login('giaovien', '123456')).cookie;   // cô nhóm Chồi 2 (c1)
  const PH1 = (await login('phuhuynh', '123456')).cookie;  // nhà bé An (s1)

  const al = await req('POST', '/api/albums', {
    cookie: GV, body: { title: 'Góc từng bé', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh mở đầu' }] },
  });
  check('cô tạo album theo thẻ', al.status === 201 && al.data?.cheDo === 'theo-the', al.data);
  const ALB = al.data.id;
  const moDau = (await anhCua(GV, ALB)).find(p => p.caption === 'Ảnh mở đầu');
  const gan = await req('PUT', `/api/albums/${ALB}/photos/${moDau?.id}/be`, { cookie: GV, body: { studentIds: ['s1'] } });
  check('cô gắn thẻ bé An vào ảnh mở đầu', gan.status === 200, gan.data);

  const ke = (id, cauChuyen, them = {}) =>
    req('POST', `/api/hanhtrinh/${id}/cong-bo`, { cookie: GV, body: { cauChuyen, beTrongAnh: [], ...them } });
  const thuHoi = id => req('POST', `/api/hanhtrinh/${id}/thu-hoi`, { cookie: GV, body: {} });

  // =========================================================================
  console.log('\n[1] Cô kể và lưu ảnh về album, rồi thu hồi → tấm ảnh được cất khỏi album');
  const CHUYEN_1 = 'CHUYEN-THU-HOI: hôm nay con khóc khi chia tay mẹ';
  const CHUYEN_GIU = 'CHUYEN-GIU: con tự rót nước';
  const Q1 = await ghiQuanSat(GV, 'Bé ngồi góc lớp');
  const QG = await ghiQuanSat(GV, 'Bé rót nước');
  const k1 = await ke(Q1, CHUYEN_1, { albumId: ALB });
  const kg = await ke(QG, CHUYEN_GIU, { albumId: ALB });
  check('kể hai câu chuyện, cả hai lưu ảnh về album',
    k1.status === 200 && k1.data?.daVeAlbum?.id === ALB && kg.status === 200 && kg.data?.daVeAlbum?.id === ALB, [k1.data, kg.data]);
  const truoc = await anhCua(PH1, ALB);
  const P1 = truoc.find(p => p.caption === CHUYEN_1)?.id;
  const PG = truoc.find(p => p.caption === CHUYEN_GIU)?.id;
  check('đối chứng — nhà bé An thấy cả ba tấm', truoc.length === 3 && !!P1 && !!PG, truoc.map(p => p.caption));
  check('đối chứng — nhà bé An tải được byte tấm sắp thu hồi', await byteAnh(PH1, ALB, P1) === 200);
  const soTruoc = (await theAlbum(PH1, ALB))?.photoCount;
  check('đối chứng — danh sách album của nhà bé An đếm 3 tấm', soTruoc === 3, soTruoc);
  const dongTruoc = dongAnh(P1);

  const th = await thuHoi(Q1);
  check('cô thu hồi câu chuyện', th.status === 200 && th.data?.daCongBo === false, th.data);
  const sau = await anhCua(PH1, ALB);
  check('nhà bé An KHÔNG còn thấy tấm ảnh đó', !sau.some(p => p.id === P1), sau.map(p => p.id));
  check('nhà bé An KHÔNG còn đọc được chữ câu chuyện trong album', !JSON.stringify(sau).includes('CHUYEN-THU-HOI'));
  const byteSau = await byteAnh(PH1, ALB, P1);
  check('nhà bé An KHÔNG tải được byte tấm đó (403/404)', byteSau === 403 || byteSau === 404, byteSau);
  check('ảnh bìa video (?bia=1) cũng không mở được',
    (await fetch(`${sv.BASE}/api/albums/${ALB}/photo/${P1}?bia=1`, { headers: { cookie: PH1 } })).status !== 200);
  const the = await theAlbum(PH1, ALB);
  check('danh sách album đếm còn 2 tấm, bìa không phải tấm đã cất',
    the?.photoCount === 2 && the?.cover?.id !== P1 && !JSON.stringify(the).includes('CHUYEN-THU-HOI'), the);
  check('các ảnh khác của album còn nguyên với nhà bé An',
    sau.some(p => p.id === moDau.id) && sau.some(p => p.id === PG && p.caption === CHUYEN_GIU), sau.map(p => p.caption));
  check('câu chuyện không thu hồi vẫn tải được byte', await byteAnh(PH1, ALB, PG) === 200);
  const coThay = await anhCua(GV, ALB);
  check('trong album của cô cũng không còn tấm đã cất', !coThay.some(p => p.id === P1), coThay.map(p => p.caption));
  check('văn phòng cũng không thấy tấm đã cất', !(await anhCua(VP1, ALB)).some(p => p.id === P1));

  const dongSau = dongAnh(P1);
  check('dữ liệu GIỮ NGUYÊN: dòng ảnh vẫn còn, cùng tệp, cùng chú thích',
    !!dongSau && dongSau.file === dongTruoc?.file && dongSau.caption === CHUYEN_1, dongSau);
  check('dữ liệu GIỮ NGUYÊN: tệp ảnh vẫn còn trên đĩa', tepConTrenDia(dongSau?.file), dongSau?.file);

  const xoa = await req('DELETE', `/api/albums/${ALB}/photos/${P1}`, { cookie: GV });
  check('tấm đã cất không xoá được qua Album (dữ liệu được giữ)', xoa.status === 404, xoa);
  check('tệp ảnh vẫn còn sau lượt xoá bị từ chối', tepConTrenDia(dongSau?.file));
  const gan1 = await req('PUT', `/api/albums/${ALB}/photos/${P1}/be`, { cookie: GV, body: { studentIds: ['s1', 's5'] } });
  check('tấm đã cất không gắn thẻ lại được', gan1.status === 404, gan1);
  const ganN = await req('PUT', `/api/albums/${ALB}/gan-the-nhieu-anh`, { cookie: GV, body: { photoIds: [P1], studentIds: ['s5'] } });
  check('tấm đã cất không gắn thẻ hàng loạt được', ganN.status === 400, ganN);
  const mo = await req('PUT', `/api/albums/${ALB}/che-do`, { cookie: GV, body: { cheDo: 'cong-khai' } });
  check('album còn giữ tấm đã cất thì vẫn không mở cho cả nhóm (kể lại là ảnh hiện lại)',
    mo.status === 400 && /câu chuyện/.test(mo.data?.error || ''), mo);
  check('lời báo tách tấm đang cất (kể lại / xoá ghi chép) khỏi tấm còn hiện (gỡ ở album) (U23)',
    /kể lại/.test(mo.data?.error || '') && /gỡ các ảnh còn lại khỏi album/.test(mo.data?.error || ''), mo.data);

  // =========================================================================
  console.log('\n[2] Kể lại → đúng tấm ấy hiện lại, một bản duy nhất');
  const soDongTruoc = docCsdl('SELECT COUNT(*) n FROM album_photos WHERE albumId = ?', ALB)[0].n;
  const k2 = await ke(Q1, CHUYEN_1, { albumId: ALB });
  check('cô kể lại, chọn album', k2.status === 200 && k2.data?.daVeAlbum?.id === ALB, k2.data);
  const lai = await anhCua(PH1, ALB);
  check('nhà bé An thấy lại đúng tấm cũ', lai.filter(p => p.caption === CHUYEN_1).map(p => p.id).join() === P1, lai.map(p => [p.id, p.caption]));
  check('không sinh bản trùng trong album',
    docCsdl('SELECT COUNT(*) n FROM album_photos WHERE albumId = ?', ALB)[0].n === soDongTruoc);
  check('nhà bé An tải lại được byte', await byteAnh(PH1, ALB, P1) === 200);
  check('danh sách album đếm lại 3 tấm', (await theAlbum(PH1, ALB))?.photoCount === 3);

  const th2 = await thuHoi(Q1);
  check('thu hồi lần nữa', th2.status === 200, th2.data);
  check('tấm ảnh lại được cất', !(await anhCua(PH1, ALB)).some(p => p.id === P1));
  const k3 = await ke(Q1, CHUYEN_1);
  check('kể lại mà KHÔNG chọn album', k3.status === 200, k3.data);
  check('tấm ảnh vẫn hiện lại đúng một bản (album gắn với câu chuyện từ trước)',
    (await anhCua(PH1, ALB)).filter(p => p.caption === CHUYEN_1).map(p => p.id).join() === P1);

  // =========================================================================
  console.log('\n[3] Văn phòng "thêm từ câu chuyện", rồi cô thu hồi → tấm ảnh cũng được cất');
  const CHUYEN_VP = 'CHUYEN-VAN-PHONG: con gấp khăn';
  const QV = await ghiQuanSat(GV, 'Bé gấp khăn');
  const kv = await ke(QV, CHUYEN_VP, { kemTep: true });
  check('cô kể, gửi kèm ảnh, không chọn album', kv.status === 200, kv.data);
  const tv = tepKeCua(QV);
  const themVP = await req('POST', `/api/albums/${ALB}/tu-cau-chuyen`, { cookie: VP1, body: { tepId: tv?.id } });
  check('văn phòng thêm ảnh câu chuyện vào album', themVP.status === 201, themVP.data);
  const PV = themVP.data?.photoId;
  check('nhà bé An thấy tấm văn phòng vừa thêm', (await anhCua(PH1, ALB)).some(p => p.id === PV && p.caption === CHUYEN_VP));
  const fileVP = dongAnh(PV)?.file;
  const thv = await thuHoi(QV);
  check('cô thu hồi câu chuyện', thv.status === 200, thv.data);
  const sauVP = await anhCua(PH1, ALB);
  check('nhà bé An KHÔNG còn thấy tấm đó, không còn chữ câu chuyện',
    !sauVP.some(p => p.id === PV) && !JSON.stringify(sauVP).includes('CHUYEN-VAN-PHONG'), sauVP.map(p => p.caption));
  const bvp = await byteAnh(PH1, ALB, PV);
  check('nhà bé An KHÔNG tải được byte tấm đó', bvp === 403 || bvp === 404, bvp);
  check('dòng ảnh và tệp ảnh vẫn giữ', !!dongAnh(PV) && tepConTrenDia(fileVP));
  const kv2 = await ke(QV, CHUYEN_VP, { kemTep: true });
  check('cô kể lại kèm ảnh', kv2.status === 200, kv2.data);
  check('tấm của văn phòng hiện lại đúng một bản',
    (await anhCua(PH1, ALB)).filter(p => p.caption === CHUYEN_VP).map(p => p.id).join() === PV);
  const lai2 = await req('POST', `/api/albums/${ALB}/tu-cau-chuyen`, { cookie: VP1, body: { tepId: tepKeCua(QV)?.id } });
  check('văn phòng thêm lần nữa → 409, không chép đôi', lai2.status === 409, lai2);

  // =========================================================================
  console.log('\n[4] Tắt Hành trình không làm tấm đã cất hiện lại');
  const th4 = await thuHoi(Q1);
  check('thu hồi lại câu chuyện đầu', th4.status === 200, th4.data);
  const tat = await req('PUT', '/api/admin/modules/hanhtrinh', { cookie: HT, body: { enabled: false } });
  check('đối chứng — hiệu trưởng tắt Hành trình', tat.status === 200, tat);
  check('tấm đã cất vẫn không hiện với nhà bé An', !(await anhCua(PH1, ALB)).some(p => p.id === P1));
  const b4 = await byteAnh(PH1, ALB, P1);
  check('byte vẫn không tải được', b4 === 403 || b4 === 404, b4);
  check('câu chuyện không thu hồi vẫn nguyên', (await anhCua(PH1, ALB)).some(p => p.id === PG && p.caption === CHUYEN_GIU));

  // =========================================================================
  console.log('\n[5] Cô xoá cả album → tấm đang cất đi theo, không để tệp mồ côi');
  const fileCat = dongAnh(P1)?.file;
  check('đối chứng — tấm đang cất còn tệp trên đĩa', tepConTrenDia(fileCat), fileCat);
  const xoaAl = await req('DELETE', `/api/albums/${ALB}`, { cookie: GV });
  check('cô xoá album', xoaAl.status === 200, xoaAl);
  check('dòng và tệp của tấm đang cất cũng được dọn', !dongAnh(P1) && !tepConTrenDia(fileCat));
  check('dấu "đang cất" đi theo tấm ảnh', !docCsdl('SELECT 1 FROM hanhtrinh_album_cat WHERE photoId = ?', P1).length);

  // =========================================================================
  console.log('\n[6] Cô sửa chữ rồi kể lại → tấm ảnh hiện lại với chữ MỚI, không với chữ đã rút (U23)');
  const bat = await req('PUT', '/api/admin/modules/hanhtrinh', { cookie: HT, body: { enabled: true } });
  check('đối chứng — hiệu trưởng bật lại Hành trình', bat.status === 200, bat);
  const al6 = await req('POST', '/api/albums', { cookie: GV, body: { title: 'Kể lại', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh chung' }] } });
  check('cô tạo album theo thẻ mới', al6.status === 201, al6.data);
  const A6 = al6.data?.id;
  const chuThich = async (cookie, photoId) => (await anhCua(cookie, A6)).find(p => p.id === photoId)?.caption;

  const CHU_CU = 'CHU-CU: con khóc cả buổi sáng';
  const CHU_MOI = 'CHU-MOI: con chào mẹ rồi vào chơi xếp khối';
  const QS6 = await ghiQuanSat(GV, 'Bé chia tay mẹ');
  const k6 = await ke(QS6, CHU_CU, { albumId: A6 });
  check('cô kể và lưu ảnh về album', k6.status === 200 && k6.data?.daVeAlbum?.id === A6, k6.data);
  const P6 = (await anhCua(PH1, A6)).find(p => p.caption === CHU_CU)?.id;
  check('đối chứng — nhà bé An đọc chữ câu chuyện dưới ảnh', !!P6);
  check('cô thu hồi vì viết sai', (await thuHoi(QS6)).status === 200);
  const k6b = await ke(QS6, CHU_MOI, { albumId: A6 });
  check('cô sửa chữ, kể lại và chọn lại album', k6b.status === 200, k6b.data);
  check('nhà bé An thấy lại đúng tấm cũ với chữ MỚI', await chuThich(PH1, P6) === CHU_MOI, await anhCua(PH1, A6));
  check('nhà bé An KHÔNG còn đọc được chữ đã rút', !JSON.stringify(await anhCua(PH1, A6)).includes('CHU-CU'));

  const CHU_MOI_2 = 'CHU-MOI-2: con tự cất giày lên kệ';
  check('thu hồi lần nữa', (await thuHoi(QS6)).status === 200);
  const k6c = await ke(QS6, CHU_MOI_2);
  check('kể lại với chữ khác, KHÔNG chọn album', k6c.status === 200, k6c.data);
  check('tấm ảnh hiện lại với chữ vừa kể', await chuThich(PH1, P6) === CHU_MOI_2, await anhCua(PH1, A6));
  check('không còn chữ của các lần trước', !/CHU-CU|CHU-MOI:/.test(JSON.stringify(await anhCua(PH1, A6))));

  const VP_CU = 'VP-CU: con xếp hình sai màu';
  const VP_MOI = 'VP-MOI: con xếp tháp năm tầng';
  const QV6 = await ghiQuanSat(GV, 'Bé xếp tháp');
  check('cô kể kèm ảnh, không chọn album', (await ke(QV6, VP_CU, { kemTep: true })).status === 200);
  const vp6 = await req('POST', `/api/albums/${A6}/tu-cau-chuyen`, { cookie: VP1, body: { tepId: tepKeCua(QV6)?.id } });
  check('văn phòng thêm ảnh câu chuyện vào album', vp6.status === 201, vp6.data);
  const PV6 = vp6.data?.photoId;
  check('đối chứng — chú thích là chữ câu chuyện', await chuThich(PH1, PV6) === VP_CU);
  check('cô thu hồi', (await thuHoi(QV6)).status === 200);
  check('cô sửa chữ và kể lại kèm ảnh', (await ke(QV6, VP_MOI, { kemTep: true })).status === 200);
  check('tấm văn phòng thêm hiện lại với chữ MỚI', await chuThich(PH1, PV6) === VP_MOI, await anhCua(PH1, A6));
  check('không còn chữ văn phòng đã chép lúc trước', !JSON.stringify(await anhCua(PH1, A6)).includes('VP-CU'));

  const CHUNG_CU = 'CHUNG-CU: con và bạn cùng tưới cây';
  const CHUNG_MOI = 'CHUNG-MOI: con rủ bạn tưới cây';
  const QC6 = await ghiQuanSat(GV, 'Bé tưới cây cùng bạn');
  const kc = await ke(QC6, CHUNG_CU, { albumId: A6, beTrongAnh: ['s5'] });
  check('cô kể ảnh có bé khác cùng nhóm, lưu về album', kc.status === 200 && kc.data?.daVeAlbum?.id === A6, kc.data);
  const PC6 = docCsdl('SELECT photoId FROM hanhtrinh_album WHERE quanSatId = ?', QC6)[0]?.photoId;
  check('đối chứng — ảnh có bé khác thì chú thích để trống', !!PC6 && dongAnh(PC6)?.caption === '', dongAnh(PC6));
  check('cô thu hồi', (await thuHoi(QC6)).status === 200);
  check('cô kể lại với chữ mới', (await ke(QC6, CHUNG_MOI, { albumId: A6 })).status === 200);
  check('ảnh có bé khác vẫn để trống chú thích sau khi kể lại', dongAnh(PC6)?.caption === '', dongAnh(PC6));

  // =========================================================================
  console.log('\n[7] Album chỉ còn ảnh câu chuyện đang cất: lời báo chỉ đúng đường thoát, và đường ấy đi được (U23)');
  const moCheDo = (id) => req('PUT', `/api/albums/${id}/che-do`, { cookie: GV, body: { cheDo: 'cong-khai' } });
  const al7 = await req('POST', '/api/albums', { cookie: GV, body: { title: 'Chỉ ảnh cất', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh chung' }] } });
  const A7 = al7.data?.id;
  const Q7 = await ghiQuanSat(GV, 'Bé tô màu');
  check('cô kể và lưu ảnh về album mới', (await ke(Q7, 'CHUYEN-7: con tô màu', { albumId: A7 })).status === 200);
  const P7 = docCsdl('SELECT photoId FROM hanhtrinh_album WHERE quanSatId = ?', Q7)[0]?.photoId;
  check('cô thu hồi', (await thuHoi(Q7)).status === 200);
  const m7 = await moCheDo(A7);
  const loi7 = m7.data?.error || '';
  check('vẫn không mở cho cả nhóm', m7.status === 400 && /câu chuyện riêng/.test(loi7), m7);
  check('lời báo KHÔNG bảo cô gỡ ảnh khỏi album (tấm đang cất không gỡ được ở đó)',
    !/gỡ các ảnh đó khỏi album trước/.test(loi7), loi7);
  check('lời báo chỉ đường thoát thật: kể lại, hoặc xoá ghi chép ở Hành trình',
    /kể lại/.test(loi7) && /xoá/.test(loi7) && /Hành trình/.test(loi7), loi7);
  check('đối chứng — gỡ trực tiếp tấm đang cất bị từ chối',
    (await req('DELETE', `/api/albums/${A7}/photos/${P7}`, { cookie: GV })).status === 404);
  check('đường thoát 1: kể lại', (await ke(Q7, 'CHUYEN-7: con tô màu')).status === 200);
  check('... rồi gỡ ảnh khỏi album', (await req('DELETE', `/api/albums/${A7}/photos/${P7}`, { cookie: GV })).status === 200);
  const m7b = await moCheDo(A7);
  check('... thì album mở cho cả nhóm được', m7b.status === 200 && m7b.data?.doiGi === 'mo-rong', m7b);

  const al8 = await req('POST', '/api/albums', { cookie: GV, body: { title: 'Chỉ ảnh cất 2', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh chung' }] } });
  const A8 = al8.data?.id;
  const Q8 = await ghiQuanSat(GV, 'Bé nặn đất');
  check('cô kể và lưu ảnh về album khác', (await ke(Q8, 'CHUYEN-8: con nặn đất', { albumId: A8 })).status === 200);
  check('cô thu hồi', (await thuHoi(Q8)).status === 200);
  check('đối chứng — album vẫn khoá', (await moCheDo(A8)).status === 400);
  check('đường thoát 2: xoá ghi chép ở Hành trình', (await req('DELETE', `/api/hanhtrinh/${Q8}`, { cookie: GV })).status === 200);
  const m8 = await moCheDo(A8);
  check('... thì album mở cho cả nhóm được', m8.status === 200 && m8.data?.doiGi === 'mo-rong', m8);

  // =========================================================================
  console.log('\n[8] Cô sửa chữ ngay trên câu chuyện ĐANG công bố (không thu hồi) → chú thích ảnh ở album theo chữ mới');
  const al9 = await req('POST', '/api/albums', { cookie: GV, body: { title: 'Sửa tại chỗ', cheDo: 'theo-the', photos: [{ dataUrl: ANH, caption: 'Ảnh chung' }] } });
  const A9 = al9.data?.id;
  const Q9 = await ghiQuanSat(GV, 'Bé rót nước');
  check('cô kể và lưu ảnh về album', (await ke(Q9, 'SUA-CU: con rot nuoc', { albumId: A9 })).status === 200);
  const P9 = docCsdl('SELECT photoId FROM hanhtrinh_album WHERE quanSatId = ?', Q9)[0]?.photoId;
  const s9 = await req('PUT', `/api/hanhtrinh/${Q9}`, { cookie: GV, body: { cauChuyen: 'SUA-MOI: con tự rót nước' } });
  check('cô sửa lỗi chính tả trên câu chuyện đang hiện', s9.status === 200, s9.data);
  const anh9 = await anhCua(PH1, A9);
  check('nhà bé An đọc chú thích theo chữ mới', anh9.find(p => p.id === P9)?.caption === 'SUA-MOI: con tự rót nước', anh9);
  check('chữ cũ không còn dưới ảnh', !JSON.stringify(anh9).includes('SUA-CU'));
  const s9b = await req('PUT', `/api/hanhtrinh/${Q9}`, { cookie: GV, body: { moTa: 'Bé rót nước (ghi thêm)' } });
  check('đối chứng — sửa phần khác không đụng chú thích', s9b.status === 200
    && dongAnh(P9)?.caption === 'SUA-MOI: con tự rót nước', dongAnh(P9));
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
