// Bài canh MÁY CHỦ cho công tắc "cho gia đình xin rút chia sẻ ảnh" (Đ264e).
//
// Chạy bằng:  node test/rut-chia-se-anh-cong-tac.test.mjs
//
// Chủ dự án 01/12 (đã được nhắc rủi ro pháp lý): "Bỏ hẳn tuỳ chọn rút đồng ý —
// mọi ảnh chung luôn hiện cho mọi gia đình có bé được gắn tên, văn phòng không
// tắt được cho nhà nào nữa." Làm bằng một công tắc cấp trường, MẶC ĐỊNH TẮT:
//
//   [1] TẮT (mặc định): bé s3 vẫn lưu chiaSeGiaDinh = 0 trong bảng, nhưng ảnh
//       chung của bé với bé khác hiện cho mọi nhà có bé được gắn tên; ảnh chưa
//       gắn tên hiện cho cả nhóm, cả nhóm nhận tin "Album mới"; Hành trình
//       không hỏi "Trong ảnh có bé khác không?"; máy chủ từ chối ghi ② = 0 ở
//       cả đường văn phòng lẫn đường gia đình; ① ③ vẫn ghi như cũ.
//   [2] Chỉ ban giám hiệu cấp 1 đổi được công tắc — văn phòng, quản lý cơ sở,
//       ban giám hiệu bị khoá vào một cơ sở, cô, gia đình đều 403.
//   [3] BẬT: luật cũ trở lại với ĐÚNG dữ liệu cũ (không ai ghi lại gì cho s3).
//   [4] TẮT lại: ảnh hiện trở lại; dữ liệu s3 vẫn y nguyên; nhật ký đủ.
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, khoaVaoCoSo, batPhanHe,
  dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('rut-chia-se-anh-cong-tac');
sinhDuLieu(DIR);
batPhanHe(DIR, ['hanhtrinh']);
const MK = {
  bgh: taoQuanTri(DIR, 'Ban Giám Hiệu', 'cs_bgh'),
  vp: taoQuanTri(DIR, 'Văn Phòng', 'cs_vp'),
  ql: taoQuanTri(DIR, 'Quản Lý', 'cs_ql'),
  ht1: taoQuanTri(DIR, 'Hiệu Trưởng Cơ Sở', 'cs_ht1'),
};
datChucVu(DIR, 'cs_vp', 'vanphong-coso');
khoaVaoCoSo(DIR, 'cs_vp', 'cs1');
datChucVu(DIR, 'cs_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'cs_ql', 'cs1');
datChucVu(DIR, 'cs_ht1', 'hieu-truong');
khoaVaoCoSo(DIR, 'cs_ht1', 'cs1');
daDoiMatKhau(DIR, 'cs_bgh', 'cs_vp', 'cs_ql', 'cs_ht1');

const CSDL = path.join(DIR, 'school.db');
const doc = (sql, ...thamSo) => {
  const c = new Database(CSDL, { readonly: true, fileMustExist: true });
  try { return c.prepare(sql).all(...thamSo); } finally { c.close(); }
};
const dongS3 = () => JSON.stringify(doc("SELECT * FROM student_consent WHERE studentId = 's3'")[0] || null);
const S3_GOC = dongS3();

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7900), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const ANH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const tinNhom = async cookie => ((await req('GET', '/api/notifications', { cookie })).data || []);
const maAnhThay = async (cookie, id) => {
  const r = await req('GET', `/api/albums/${id}`, { cookie });
  return r.status === 200 ? (r.data.photos || []).map(p => p.id) : null;
};
const canHoi = async (cookie, studentId) =>
  (await req('GET', `/api/hanhtrinh?studentId=${studentId}`, { cookie })).data?.canHoiBeTrongAnh;

try {
  const BGH = (await login('cs_bgh', MK.bgh)).cookie;
  const VP = (await login('cs_vp', MK.vp)).cookie;
  const QL = (await login('cs_ql', MK.ql)).cookie;
  const HT1 = (await login('cs_ht1', MK.ht1)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;    // t1 — cô nhóm Chồi 2 (c1)
  const PH1 = (await login('phuhuynh', '123456')).cookie;   // p1 — mẹ bé s1 (c1)
  const PH2 = (await login('phuhuynh2', '123456')).cookie;  // p2 — bố bé s3 (c1, lưu ② = 0)
  const PH3 = (await login('ph.tuan', '123456')).cookie;    // p3 — bố bé s4 (c1)
  check('đối chứng — đăng nhập đủ bốn quản trị, cô, ba gia đình',
    [BGH, VP, QL, HT1, GV, PH1, PH2, PH3].every(Boolean));
  check('đối chứng — dữ liệu mẫu: s3 lưu chiaSeGiaDinh = 0',
    JSON.parse(S3_GOC || '{}').chiaSeGiaDinh === 0, S3_GOC);

  // =========================================================================
  console.log('\n[1] Công tắc TẮT (mặc định) — mọi bé coi như đồng ý chia sẻ ②');
  const cd = await req('GET', '/api/admin/chia-se-anh', { cookie: BGH });
  check('GET công tắc → 200, mặc định TẮT, ban giám hiệu sửa được',
    cd.status === 200 && cd.data?.choRutChiaSeAnh === false && cd.data?.suaDuoc === true, cd);

  const tao = await req('POST', '/api/albums', { cookie: GV, body: {
    classId: 'c1', title: 'Bé nặn đất sét', description: 'Cả nhóm nặn con vật',
    photos: [{ dataUrl: ANH, caption: 'An và Hân' }, { dataUrl: ANH, caption: 'Chưa gắn tên' }] } });
  check('cô đăng album hai ảnh → 201', tao.status === 201, tao.status);
  const albumId = tao.data?.id;
  check('lúc đăng KHÔNG kèm lời nhắc "nhóm có gia đình chưa đồng ý"', !tao.data?.nhacGanThe, tao.data?.nhacGanThe);
  const chiTiet = await req('GET', `/api/albums/${albumId}`, { cookie: GV });
  const [anhChung, anhChuaGan] = (chiTiet.data?.photos || []).map(p => p.id);
  const gan = await req('PUT', `/api/albums/${albumId}/photos/${anhChung}/be`, { cookie: GV, body: { studentIds: ['s1', 's3'] } });
  check('cô gắn tên bé s1 và s3 vào ảnh chung → 200', gan.status === 200, gan);

  {
    const p1 = await maAnhThay(PH1, albumId);
    const p2 = await maAnhThay(PH2, albumId);
    const p3 = await maAnhThay(PH3, albumId);
    check('nhà bé s1 thấy ảnh chung có bé s3 (s3 vẫn lưu 0)', (p1 || []).includes(anhChung), p1);
    check('nhà bé s3 thấy ảnh chung', (p2 || []).includes(anhChung), p2);
    check('nhà bé s4 (cùng nhóm, album "Cả nhóm") cũng thấy ảnh chung', (p3 || []).includes(anhChung), p3);
    check('ảnh chưa gắn tên hiện cho các nhà trong nhóm', (p1 || []).includes(anhChuaGan) && (p3 || []).includes(anhChuaGan), { p1, p3 });
    const tin = await tinNhom(PH3);
    check('cả nhóm nhận tin "Album mới" (nhà bé s4)', tin.some(n => /^Album mới: Bé nặn đất sét/.test(n.title || '')),
      tin.map(n => n.title));
    const dsAlbum = await req('GET', '/api/albums', { cookie: PH1 });
    const dong = (dsAlbum.data || []).find(a => a.id === albumId);
    check('đường liệt kê (bản lô) đếm đủ hai ảnh cho nhà bé s1', dong && Number(dong.photoCount) === 2, dong);
  }
  check('Hành trình KHÔNG hỏi "Trong ảnh có bé khác không?" ở nhóm có s3', await canHoi(GV, 's1') === false,
    await canHoi(GV, 's1'));

  {
    const rutVP = await req('PUT', '/api/admin/students/s1/dong-y', { cookie: BGH, body: { chiaSeGiaDinh: false } });
    check('văn phòng/ban giám hiệu ghi ② = 0 → 400, câu tiếng Việt nói rõ vì sao',
      rutVP.status === 400 && /chia sẻ ảnh/.test(rutVP.data?.error || '') && !/[a-z]+Error|undefined/.test(rutVP.data?.error || ''),
      rutVP);
    check('và không ghi gì: s1 vẫn ② = 1',
      doc("SELECT chiaSeGiaDinh FROM student_consent WHERE studentId = 's1'")[0]?.chiaSeGiaDinh === 1);
    const rutPH = await req('PUT', '/api/dong-y', { cookie: PH1, body: { studentId: 's1', chiaSeGiaDinh: false } });
    check('gia đình tự rút ② → 400', rutPH.status === 400 && /chia sẻ ảnh/.test(rutPH.data?.error || ''), rutPH);
    const tt = await req('PUT', '/api/admin/students/s5/dong-y', { cookie: VP, body: { truyenThong: true, hoSoHocTap: true } });
    check('① ③ vẫn ghi được như cũ (văn phòng cơ sở, bé s5) → 200',
      tt.status === 200 && tt.data?.dongY?.truyenThong === true, tt);
    const tt0 = await req('PUT', '/api/admin/students/s5/dong-y', { cookie: VP, body: { truyenThong: false } });
    check('③ "xin rút" vẫn ghi được → 200', tt0.status === 200 && tt0.data?.dongY?.truyenThong === false, tt0);
    const conLai = await req('PUT', '/api/admin/students/s4/dong-y', { cookie: VP, body: { chiaSeGiaDinh: true, nguoiKy: 'Vũ Đình Khoa' } });
    check('ghi ② = đồng ý vẫn được → 200', conLai.status === 200 && conLai.data?.dongY?.chiaSeGiaDinh === true, conLai);
    check('dòng đồng ý của s3 trong bảng KHÔNG đổi một chữ', dongS3() === S3_GOC, dongS3());
  }

  // =========================================================================
  console.log('\n[2] Chỉ ban giám hiệu cấp 1 đổi được công tắc');
  for (const [ten, cookie] of [['văn phòng cơ sở', VP], ['quản lý cơ sở', QL],
    ['ban giám hiệu khoá vào một cơ sở', HT1], ['cô', GV], ['gia đình', PH1]]) {
    const r = await req('PUT', '/api/admin/chia-se-anh', { cookie, body: { choRutChiaSeAnh: true } });
    check(`${ten} bật công tắc → 403`, r.status === 403, r.status);
  }
  {
    const r = await req('GET', '/api/admin/chia-se-anh', { cookie: VP });
    check('văn phòng cơ sở đọc được trạng thái (để màn hồ sơ bé vẽ đúng), suaDuoc = false',
      r.status === 200 && r.data?.choRutChiaSeAnh === false && r.data?.suaDuoc === false, r);
    const sai = await req('PUT', '/api/admin/chia-se-anh', { cookie: BGH, body: { choRutChiaSeAnh: 'có' } });
    check('giá trị không phải bật/tắt → 400', sai.status === 400, sai);
    check('vẫn TẮT sau các lượt bị từ chối',
      (await req('GET', '/api/admin/chia-se-anh', { cookie: BGH })).data?.choRutChiaSeAnh === false);
  }

  // =========================================================================
  console.log('\n[3] BẬT công tắc — luật cũ trở lại với đúng dữ liệu cũ');
  {
    const bat = await req('PUT', '/api/admin/chia-se-anh', { cookie: BGH, body: { choRutChiaSeAnh: true } });
    check('ban giám hiệu cấp 1 bật → 200', bat.status === 200 && bat.data?.choRutChiaSeAnh === true, bat);
    const p1 = await maAnhThay(PH1, albumId);
    const p2 = await maAnhThay(PH2, albumId);
    check('nhà bé s1 KHÔNG còn thấy ảnh chung có bé s3', !(p1 || []).includes(anhChung), p1);
    check('nhà bé s1 không thấy ảnh chưa gắn tên (nhóm có bé đã rút)', !(p1 || []).includes(anhChuaGan), p1);
    check('nhà bé s3 vẫn thấy ảnh chung (chỉ có con mình và bé đã đồng ý)', (p2 || []).includes(anhChung), p2);
    const dsAlbum = await req('GET', '/api/albums', { cookie: PH1 });
    const dong = (dsAlbum.data || []).find(a => a.id === albumId);
    check('đường liệt kê (bản lô) cũng theo luật cũ: nhà bé s1 đếm 0 ảnh', !dong || Number(dong.photoCount) === 0, dong);
    check('Hành trình hỏi lại "Trong ảnh có bé khác không?"', await canHoi(GV, 's1') === true);
    const tao2 = await req('POST', '/api/albums', { cookie: GV, body: {
      classId: 'c1', title: 'Bé tưới cây', description: 'Cả nhóm tưới cây', photos: [{ dataUrl: ANH }] } });
    check('đăng album lúc bật → kèm lời nhắc gắn tên như cũ', tao2.status === 201 && tao2.data?.nhacGanThe?.soAnhTamAn === 1,
      tao2.data?.nhacGanThe);
    const rut = await req('PUT', '/api/admin/students/s6/dong-y', { cookie: VP, body: { chiaSeGiaDinh: false } });
    check('văn phòng ghi "gia đình xin rút" ② lại được → 200', rut.status === 200 && rut.data?.dongY?.chiaSeGiaDinh === false, rut);
    check('dòng của s3 vẫn y nguyên', dongS3() === S3_GOC, dongS3());
  }

  // =========================================================================
  console.log('\n[4] TẮT lại — ảnh hiện trở lại, dữ liệu vẫn giữ, nhật ký đủ');
  {
    const tat = await req('PUT', '/api/admin/chia-se-anh', { cookie: BGH, body: { choRutChiaSeAnh: false } });
    check('tắt → 200', tat.status === 200 && tat.data?.choRutChiaSeAnh === false, tat);
    check('nhà bé s1 thấy lại ảnh chung', ((await maAnhThay(PH1, albumId)) || []).includes(anhChung));
    check('s6 vẫn lưu ② = 0 (tắt công tắc không xoá lời rút đã ghi)',
      doc("SELECT chiaSeGiaDinh FROM student_consent WHERE studentId = 's6'")[0]?.chiaSeGiaDinh === 0);
    check('dòng của s3 vẫn y nguyên', dongS3() === S3_GOC);
    const au = doc("SELECT detail FROM audit_log WHERE action = 'chia-se-anh-cong-tac' ORDER BY rowid");
    check('nhật ký thao tác: đúng hai dòng (bật, tắt), ghi trước/sau',
      au.length === 2 && JSON.parse(au[0].detail).sau === true && JSON.parse(au[1].detail).sau === false, au);
    check('máy chủ vẫn đăng nhập được sau mọi lượt đổi', !!(await login('giaovien', '123456')).cookie);
  }
} catch (e) {
  check('không ném lỗi', false, String(e && e.stack || e));
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
