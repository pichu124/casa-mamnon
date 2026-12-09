// Bài canh BÁO CÁO THÁNG CỦA CÔ VIỆT NAM (Đ281, mục 8a — phản hồi trường 09/12).
//
// Chạy bằng:  node test/bao-cao-thang-ba-loai.test.mjs
//
// Báo cáo tách ba loại. Báo cáo THÁNG là của cô phụ trách nhóm (Montessori & Kỹ
// năng sống) và KHÔNG lấy Cambridge — đảo phần điền sẵn Cambridge của Đ277.
//
//   [1] Mẫu dữ liệu mẫu: 0–3 có hai dòng ngôn ngữ Tiếng Việt / Tiếng Anh gắn môn;
//       3–6 chỉ Tiếng Việt; danh sách môn của góc Ngôn ngữ đi kèm GET /mau.
//   [2] Mẫu 3–6 cũ còn dòng Cambridge: khởi động là có BẢN MỚI (mẫu có báo cáo
//       dùng) hoặc sửa tại chỗ (mẫu chưa ai dùng); bản báo cáo cũ giữ nguyên
//       từng chữ; chạy đúng một lần — mẫu trường sửa sau đó không bị đổi lại.
//   [3] Điền sẵn: dòng Cambridge không nhận gì (kể cả mục Cambridge cũ của kế
//       hoạch tháng); dòng Tiếng Anh chỉ nhận bài tiếng Anh; dòng Tiếng Việt
//       nhận bài tiếng Việt; dòng không gắn môn nhận cả góc như trước.
//   [4] Ký tự mức theo thang chương trình: Montessori NA/P/W/M; bản cũ mang mức
//       ngoài thang ghi nguyên chữ, không vào chú giải.
//   [5] Mời chữ (goi-y) của báo cáo tháng không có Cambridge.
//   [6] Mỗi loại báo cáo của một chương trình: cô nước ngoài mở / sửa bản tháng
//       → 403 khi nhóm đã khai vai; cô phụ trách mở bản Cambridge → 403; nhóm
//       chưa khai vai thì cô phụ trách soạn được hết như cũ.
//   [7] Trình soạn mẫu: môn lạ → 400; môn không thuộc góc → bỏ; nạp Excel
//       không mang môn thì giữ môn cũ.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, goCoNuocNgoaiMau, HOM_NAY, GOC, nhinLaiKemBanCu,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 8271);

const DIR = thuMucTam('bao-cao-thang-ba-loai');
sinhDuLieu(DIR, { phanHe: true });
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap']);
// Nhóm Nhà trẻ 1 (c4) CHƯA khai vai cô nào — ca "như cũ".
goCoNuocNgoaiMau(DIR, ['c4']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'bct281_ht');
daDoiMatKhau(DIR, 'bct281_ht');
const csdl = (viec) => {
  const c = new Database(path.join(DIR, 'school.db'));
  try { return viec(c); } finally { c.close(); }
};

// ---- Dữ liệu cũ trước khởi động: mẫu 3–6 đời trước còn dòng Cambridge.
//  • MAU36 (mẫu dữ liệu mẫu) thêm lại dòng Cambridge và có MỘT bản báo cáo đã
//    gửi gia đình với chữ ở ô Cambridge → phải thành bản mới, bản cũ nguyên.
//  • MAU36B (chưa ai dùng) → sửa tại chỗ.
const CHU_CAM_CU = 'Con hát bài Hello rất to (chữ cũ, thử).';
const cu = csdl(c => {
  const m = c.prepare("SELECT id FROM baocaohoctap_mau WHERE ten = 'Báo cáo tháng (3–6)'").get();
  c.prepare(`INSERT INTO baocaohoctap_dong (id, mauId, nhom, tieuDe, kieu, gocLinhVuc, thuTu)
             VALUES ('bcd_cam_cu', ?, 'II. NHẬN THỨC', 'Lĩnh vực ngôn ngữ: Tiếng Anh', 'chu', 'cambridge', 50)`).run(m.id);
  c.prepare("DELETE FROM baocaohoctap_dong_con WHERE dongId IN (SELECT id FROM baocaohoctap_dong WHERE mauId = ?)").run(m.id);
  c.prepare(`INSERT INTO baocaohoctap_ban (id, mauId, studentId, classId, campusId, tuNgay, denNgay, trangThai, guiLuc, capNhatLuc)
             VALUES ('bc_cu', ?, 's1', 'c1', 'cs1', '2026-10-01', '2026-10-31', 'da-gui', '2026-11-01', '2026-11-01')`).run(m.id);
  c.prepare(`INSERT INTO baocaohoctap_o (id, banId, dongId, chu, muc) VALUES ('bco_cu', 'bc_cu', 'bcd_cam_cu', ?, '')`).run(CHU_CAM_CU);
  c.prepare(`INSERT INTO baocaohoctap_mau (id, loai, ten, tuThang, denThang, active) VALUES ('bcm_b', 'thang', 'Tháng 3–6 (B)', 36, 72, 1)`).run();
  c.prepare(`INSERT INTO baocaohoctap_dong (id, mauId, nhom, tieuDe, kieu, gocLinhVuc, thuTu) VALUES
             ('bcd_b1', 'bcm_b', '', 'Ngôn ngữ', 'chu', 'tieng-viet', 0),
             ('bcd_b2', 'bcm_b', '', 'Tiếng Anh', 'chu', 'cambridge', 1),
             ('bcd_b3', 'bcm_b', '', 'Giác quan', 'chu', 'giac-quan', 2)`).run();
  return { MAU36: m.id };
});

let sv = await dungMayChu({ port: CONG, dir: DIR });
let req = taoReq(sv.BASE);
let login = taoLogin(req);
try {
  const QL = (await login('bct281_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;       // cô phụ trách nhóm c1
  const GVNN = (await login('giaovien.nn', '123456')).cookie;  // cô nước ngoài đã khai ở c1
  const GV4 = (await login('giaovien4', '123456')).cookie;     // cô nhóm Nhà trẻ 1 (c4, chưa khai vai)
  const THANG = HOM_NAY().slice(0, 7);
  const KY = { tuNgay: `${THANG}-01`, denNgay: HOM_NAY() };

  // =========================================================================
  console.log('\n[1] Mẫu dữ liệu mẫu: 0–3 hai dòng ngôn ngữ gắn môn; 3–6 chỉ Tiếng Việt');
  const ds = await req('GET', '/api/baocaohoctap/mau?tatCa=1', { cookie: QL });
  check('GET /mau trả danh sách môn của góc Ngôn ngữ (Tiếng Việt, Tiếng Anh)',
    JSON.stringify((ds.data.mon || []).map(x => [x.ma, x.ten, x.goc]))
      === JSON.stringify([['ngon-ngu-viet', 'Tiếng Việt', 'tieng-viet'], ['ngon-ngu-anh', 'Tiếng Anh', 'tieng-viet']]), ds.data.mon);
  const m03 = (ds.data.mau || []).find(m => m.ten === 'Báo cáo tháng (0–3)');
  const d03 = (await req('GET', `/api/baocaohoctap/mau/${m03.id}`, { cookie: QL })).data.dong || [];
  const nn03 = d03.filter(d => d.gocLinhVuc === 'tieng-viet').map(d => [d.tieuDe, d.linhVucCon]);
  check('mẫu 0–3: hai dòng góc Ngôn ngữ — Tiếng Việt (ngon-ngu-viet), Tiếng Anh (ngon-ngu-anh)',
    JSON.stringify(nn03) === JSON.stringify([['Lĩnh vực ngôn ngữ: Tiếng Việt', 'ngon-ngu-viet'], ['Lĩnh vực ngôn ngữ: Tiếng Anh', 'ngon-ngu-anh']]), nn03);
  check('mẫu 0–3: không dòng nào gắn góc Cambridge', !d03.some(d => d.gocLinhVuc === 'cambridge'));

  // =========================================================================
  console.log('\n[2] Mẫu 3–6 cũ còn dòng Cambridge → bản mới / sửa tại chỗ, một lần');
  const cu36 = (await req('GET', `/api/baocaohoctap/mau/${cu.MAU36}`, { cookie: QL })).data;
  const moiId = cu36.mau?.thayBang;
  check('mẫu 3–6 có báo cáo dùng: tắt, có bản mới thay', cu36.mau && !cu36.mau.active && !!moiId, cu36.mau);
  check('bản cũ của mẫu giữ nguyên dòng Cambridge (cho báo cáo đã viết)',
    (cu36.dong || []).some(d => d.id === 'bcd_cam_cu' && d.gocLinhVuc === 'cambridge'));
  const moi36 = (await req('GET', `/api/baocaohoctap/mau/${moiId}`, { cookie: QL })).data;
  check('bản mới: đang dùng, cùng tên và lứa 36–72 tháng',
    moi36.mau?.active && moi36.mau.ten === 'Báo cáo tháng (3–6)' && moi36.mau.tuThang === 36 && moi36.mau.denThang === 72, moi36.mau);
  check('bản mới: không còn dòng Cambridge; dòng Tiếng Việt gắn môn ngon-ngu-viet',
    !(moi36.dong || []).some(d => d.gocLinhVuc === 'cambridge')
      && (moi36.dong || []).filter(d => d.gocLinhVuc === 'tieng-viet').every(d => d.linhVucCon === 'ngon-ngu-viet')
      && (moi36.dong || []).some(d => d.gocLinhVuc === 'tieng-viet'), (moi36.dong || []).map(d => [d.tieuDe, d.gocLinhVuc, d.linhVucCon]));
  check('bản mới giữ đủ các dòng còn lại theo đúng thứ tự',
    JSON.stringify((moi36.dong || []).map(d => d.tieuDe))
      === JSON.stringify((cu36.dong || []).filter(d => d.gocLinhVuc !== 'cambridge').map(d => d.tieuDe)));
  const banCu = await req('GET', '/api/baocaohoctap/ban/bc_cu', { cookie: QL });
  check('bản báo cáo cũ đọc lại: ô Cambridge còn nguyên từng chữ',
    banCu.status === 200 && (banCu.data.ban.dong || []).find(d => d.id === 'bcd_cam_cu')?.chu === CHU_CAM_CU, banCu.data);
  const b = (await req('GET', '/api/baocaohoctap/mau/bcm_b', { cookie: QL })).data;
  check('mẫu 3–6 chưa ai dùng: sửa tại chỗ (cùng mã, vẫn đang dùng), bỏ dòng Cambridge, giữ mã dòng còn lại',
    b.mau?.active && !b.mau.thayBang
      && JSON.stringify((b.dong || []).map(d => [d.id, d.linhVucCon])) === JSON.stringify([['bcd_b1', 'ngon-ngu-viet'], ['bcd_b3', '']]), b.dong);
  const soDot = csdl(c => c.prepare("SELECT COUNT(*) AS n FROM baocaohoctap_dot_nap WHERE dot = 'd281-mau-thang-3-6-bo-cambridge'").get().n);
  check('dấu "đã chạy" của mẫu 3–6 ghi đúng một dòng', soDot === 1, soDot);

  // Trường tự thêm lại một dòng Cambridge vào bản mới, khởi động lại → không đổi.
  const sua = await req('PUT', `/api/baocaohoctap/mau/${moiId}`, { cookie: QL, body: {
    dong: [...moi36.dong, { nhom: 'II', tieuDe: 'Cambridge (trường tự thêm)', kieu: 'chu', gocLinhVuc: 'cambridge' }] } });
  check('chuẩn bị: trường tự thêm một dòng Cambridge vào bản mới', sua.status === 200, sua.data);
  await sv.dung();
  sv = await dungMayChu({ port: CONG, dir: DIR });
  req = taoReq(sv.BASE);
  login = taoLogin(req);
  const QL2 = (await login('bct281_ht', mk)).cookie;
  const sau = (await req('GET', `/api/baocaohoctap/mau/${sua.data.mau.id}`, { cookie: QL2 })).data;
  check('khởi động lại: mẫu trường đã sửa giữ nguyên dòng Cambridge, không thêm bản mới nào',
    sau.mau?.active && !sau.mau.thayBang && (sau.dong || []).some(d => d.tieuDe === 'Cambridge (trường tự thêm)'), sau.mau);
  const GVb = (await login('giaovien', '123456')).cookie;
  const GVNNb = (await login('giaovien.nn', '123456')).cookie;
  const GV4b = (await login('giaovien4', '123456')).cookie;
  void GV; void GVNN; void GV4;

  // =========================================================================
  console.log('\n[3] Điền sẵn báo cáo tháng: không Cambridge, dòng gắn môn chỉ nhận bài của môn ấy');
  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV4b })).data.baiHoc || [];
  const bai = (ten) => dm.find(x => x.ten === ten);
  const [dongDao, hello, thapHong] = [bai('Đồng dao'), bai('Hello song'), bai('Tháp hồng')];
  check('chuẩn bị: kho có bài Tiếng Việt, Tiếng Anh (nhà trẻ) và Giác quan', !!(dongDao && hello && thapHong));
  const lap = await req('PUT', '/api/kehoachbe', { cookie: GV4b, body: { classId: 'c4', thang: THANG, danhSach: [{
    studentId: 's10', capNhatLucGoc: null,
    baiHoc: [{ baiHocId: dongDao.id, nhan: 'hoc-moi' }, { baiHocId: hello.id, nhan: 'hoc-moi' }, { baiHocId: thapHong.id, nhan: 'on-tap' }],
  }] } });
  check('chuẩn bị: kế hoạch tháng của s10 (nhóm Nhà trẻ 1) có ba bài', lap.status === 200, lap.data);
  const ke = ((await req('GET', `/api/kehoachbe?classId=c4&thang=${THANG}`, { cookie: GV4b })).data.danhSach || [])
    .find(x => x.studentId === 's10')?.ke || { baiHoc: [] };
  const dongBai = (id) => (ke.baiHoc.find(x => x.baiHocId === id) || {}).id;
  // Đ281 U11: "Chưa quan sát thấy" không còn chọn MỚI được (ba thang không có
  // mức này) — dựng như bản cũ đã lưu từ trước; hai bài kia đi PUT /nhin-lai.
  const nl = await nhinLaiKemBanCu(req, GV4b, DIR, ke.id, [
    { id: dongBai(dongDao.id), mucDo: 'vuot-troi', tiepTuc: '' },
    { id: dongBai(hello.id), mucDo: 'dang-hinh-thanh', tiepTuc: 'on-tap' },
    { id: dongBai(thapHong.id), mucDo: 'chua-quan-sat-thay', tiepTuc: '' },
  ]);
  check('chuẩn bị: cô nhìn lại ba bài', nl.status === 200, nl.data);

  const mau = await req('POST', '/api/baocaohoctap/mau', { cookie: QL2, body: {
    loai: 'thang', ten: 'Tháng (U8)', tuThang: 0, denThang: 72, dong: [
      { nhom: 'NN', tieuDe: 'Tiếng Việt', kieu: 'chu', gocLinhVuc: 'tieng-viet', linhVucCon: 'ngon-ngu-viet' },
      { nhom: 'NN', tieuDe: 'Tiếng Anh', kieu: 'chu', gocLinhVuc: 'tieng-viet', linhVucCon: 'ngon-ngu-anh' },
      { nhom: 'NN', tieuDe: 'Ngôn ngữ (chung)', kieu: 'chu', gocLinhVuc: 'tieng-viet' },
      { nhom: 'NN', tieuDe: 'Cambridge', kieu: 'chu', gocLinhVuc: 'cambridge' },
      { nhom: 'NT', tieuDe: 'Giác quan', kieu: 'chu', gocLinhVuc: 'giac-quan' },
    ] } });
  check('chuẩn bị: mẫu tháng có dòng Tiếng Việt, Tiếng Anh, Ngôn ngữ chung, Cambridge, Giác quan', mau.status === 200, mau.data);
  const MAU = mau.data.mau.id;
  const o = (ban, t) => ((ban || {}).dong || []).find(d => d.tieuDe === t)?.chu || '';
  const t10 = await req('POST', '/api/baocaohoctap/ban', { cookie: GV4b, body: { studentId: 's10', mauId: MAU, ...KY } });
  check('cô nhóm Nhà trẻ 1 mở bản tháng của s10 → 201', t10.status === 201, t10.data);
  const tv = o(t10.data.ban, 'Tiếng Việt');
  const ta = o(t10.data.ban, 'Tiếng Anh');
  const chung = o(t10.data.ban, 'Ngôn ngữ (chung)');
  check('dòng Tiếng Việt: chỉ bài tiếng Việt',
    tv.startsWith('Bài học trong tháng của con:\n• Đồng dao (học mới · M)') && !tv.includes('Hello song'), tv);
  check('dòng Tiếng Anh: chỉ bài tiếng Anh (điền sẵn từ kế hoạch)',
    ta.startsWith('Bài học trong tháng của con:\n• Hello song (học mới · W)') && !ta.includes('Đồng dao'), ta);
  check('dòng không gắn môn: cả góc như trước', chung.includes('Đồng dao') && chung.includes('Hello song'), chung);

  // [4] ký tự theo thang Montessori
  console.log('\n[4] Ký tự mức theo thang chương trình');
  check('chú giải dòng Tiếng Việt theo thang Montessori: "M = thành thạo"', /^Chữ quy ước: M = thành thạo\.$/m.test(tv), tv);
  check('chú giải dòng Tiếng Anh: "W = đang tập luyện"', /^Chữ quy ước: W = đang tập luyện\.$/m.test(ta), ta);
  const gq = o(t10.data.ban, 'Giác quan');
  check('bản cũ mang mức ngoài thang ("chưa quan sát thấy"): ghi nguyên chữ, không ký tự, không chú giải',
    gq.includes('• Tháp hồng (ôn tập · chưa quan sát thấy)') && !/Chữ quy ước/.test(gq) && !/\bN\b/.test(gq), gq);
  // Mức P "Đã giới thiệu" — mã mới của thang Montessori (ghi thẳng: màn nhìn lại
  // nhận mã này ở đơn vị khác).
  csdl(c => c.prepare('UPDATE kehoachbe_bai_muc_do SET mucDo = ? WHERE mucBaiId = ?').run('da-gioi-thieu', dongBai(thapHong.id)));
  const mauP = await req('POST', '/api/baocaohoctap/mau', { cookie: QL2, body: {
    loai: 'thang', ten: 'Tháng (U8, P)', tuThang: 0, denThang: 72, dong: [{ tieuDe: 'Giác quan', kieu: 'chu', gocLinhVuc: 'giac-quan' }] } });
  const tP = await req('POST', '/api/baocaohoctap/ban', { cookie: GV4b, body: { studentId: 's10', mauId: mauP.data.mau.id, ...KY } });
  const gqP = o(tP.data.ban, 'Giác quan');
  check('mức "Đã giới thiệu" ra ký tự P và chú giải "P = đã giới thiệu"',
    gqP.includes('• Tháp hồng (ôn tập · P)') && /^Chữ quy ước: P = đã giới thiệu\.$/m.test(gqP), gqP);
  check('không phần trăm, không điểm số (QUY TẮC 4)', !/%|điểm/i.test(tv + ta + chung + gq + gqP));

  // ---- Cambridge không vào báo cáo tháng: s1 (nhóm c1) có mục Cambridge cũ ở kế hoạch tháng.
  const thangCu = await req('PUT', '/api/kehoachbe', { cookie: GVNNb, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: 's1', capNhatLucGoc: null, muc: [{ gocLinhVuc: 'cambridge', noiDung: 'CAM-THANG-CU: hát bài Hello (thử)' }] }] } });
  if (thangCu.status !== 200) {
    // Kế hoạch tháng nay chặn mục Cambridge mới: dựng dữ liệu cũ thẳng trong bảng.
    csdl(c => {
      c.prepare(`INSERT OR IGNORE INTO kehoachbe_ke (id, studentId, thang, classId) VALUES ('khk_cu', 's1', ?, 'c1')`).run(THANG);
      const k = c.prepare('SELECT id FROM kehoachbe_ke WHERE studentId = ? AND thang = ?').get('s1', THANG);
      c.prepare(`INSERT INTO kehoachbe_muc (id, keId, gocLinhVuc, noiDung) VALUES ('km_cu', ?, 'cambridge', 'CAM-THANG-CU: hát bài Hello (thử)')`).run(k.id);
    });
  }
  const s1 = await req('POST', '/api/baocaohoctap/ban', { cookie: GVb, body: { studentId: 's1', mauId: MAU, ...KY } });
  check('báo cáo tháng của s1: dòng Cambridge KHÔNG điền (kể cả mục Cambridge cũ của kế hoạch tháng)',
    s1.status === 201 && !o(s1.data.ban, 'Cambridge') && !JSON.stringify(s1.data.ban).includes('CAM-THANG-CU'), s1.data);

  // =========================================================================
  console.log('\n[5] Mời chữ của báo cáo tháng không có Cambridge');
  const gy = await req('GET', `/api/baocaohoctap/goi-y/${s1.data.ban.id}`, { cookie: GVb });
  check('goi-y 200, không gợi ý góc Cambridge, không chữ Cambridge cũ',
    gy.status === 200 && !(gy.data.goiY || []).some(g => g.gocLinhVuc === 'cambridge') && !JSON.stringify(gy.data).includes('CAM-THANG-CU'), gy.data);

  // =========================================================================
  console.log('\n[6] Mỗi loại báo cáo của một chương trình');
  const nn = await req('POST', '/api/baocaohoctap/ban', { cookie: GVNNb, body: { studentId: 's3', mauId: MAU, ...KY } });
  check('cô nước ngoài mở bản tháng ở nhóm đã khai vai → 403, lời tiếng Việt nói rõ của ai',
    nn.status === 403 && /Báo cáo tháng do cô phụ trách nhóm soạn/.test(nn.data?.error || ''), nn.data);
  const nnSua = await req('PUT', `/api/baocaohoctap/ban/${s1.data.ban.id}`, { cookie: GVNNb, body: { tongHop: 'thử' } });
  const nnGui = await req('POST', `/api/baocaohoctap/ban/${s1.data.ban.id}/gui`, { cookie: GVNNb, body: {} });
  check('cô nước ngoài sửa / gửi bản tháng đã có → 403', nnSua.status === 403 && nnGui.status === 403, [nnSua.data, nnGui.data]);
  const nnDoc = await req('GET', `/api/baocaohoctap/ban/${s1.data.ban.id}`, { cookie: GVNNb });
  check('cô nước ngoài vẫn ĐỌC được bản của bé trong nhóm', nnDoc.status === 200);
  const soNN = await req('GET', `/api/baocaohoctap/nhom?classId=c1&tuNgay=${KY.tuNgay}&denNgay=${KY.denNgay}&loai=thang`, { cookie: GVNNb });
  const soGV = await req('GET', `/api/baocaohoctap/nhom?classId=c1&tuNgay=${KY.tuNgay}&denNgay=${KY.denNgay}&loai=thang`, { cookie: GVb });
  check('sổ của nhóm báo soanDuoc: cô nước ngoài false, cô phụ trách true',
    soNN.data.soanDuoc === false && soGV.data.soanDuoc === true, [soNN.data.soanDuoc, soGV.data.soanDuoc]);
  const mauCam = await req('POST', '/api/baocaohoctap/mau', { cookie: QL2, body: {
    loai: 'cambridge', ten: 'Cambridge (U8)', tuThang: 0, denThang: 72, dong: [{ tieuDe: 'Nhận xét chung', kieu: 'chu' }] } });
  const gvCam = await req('POST', '/api/baocaohoctap/ban', { cookie: GVb, body: { studentId: 's3', mauId: mauCam.data.mau.id, ...KY } });
  const nnCam = await req('POST', '/api/baocaohoctap/ban', { cookie: GVNNb, body: { studentId: 's3', mauId: mauCam.data.mau.id, ...KY } });
  check('nhóm c1 đã khai cô nước ngoài: cô phụ trách mở bản Cambridge → 403, cô nước ngoài → 201',
    gvCam.status === 403 && nnCam.status === 201, [gvCam.data, nnCam.status]);
  const gv4Cam = await req('POST', '/api/baocaohoctap/ban', { cookie: GV4b, body: { studentId: 's10', mauId: mauCam.data.mau.id, ...KY } });
  check('nhóm chưa khai vai (c4): cô phụ trách soạn được bản Cambridge như cũ', gv4Cam.status === 201, gv4Cam.data);
  const qlTh = await req('POST', '/api/baocaohoctap/ban', { cookie: QL2, body: { studentId: 's3', mauId: MAU, ...KY } });
  check('quản lý vẫn soạn được mọi loại', qlTh.status === 201, qlTh.data);

  // =========================================================================
  console.log('\n[7] Trình soạn mẫu: ô Môn');
  const la = await req('PUT', `/api/baocaohoctap/mau/${MAU}`, { cookie: QL2, body: { dong: [
    { tieuDe: 'Tiếng Việt', kieu: 'chu', gocLinhVuc: 'tieng-viet', linhVucCon: 'mon-la' }] } });
  check('môn lạ → 400 tiếng Việt', la.status === 400 && /Môn của câu "Tiếng Việt" chưa hợp lệ/.test(la.data?.error || ''), la.data);
  const mauM = await req('POST', '/api/baocaohoctap/mau', { cookie: QL2, body: {
    loai: 'thang', ten: 'Tháng (U8, môn)', tuThang: 0, denThang: 36, dong: [
      { tieuDe: 'Tiếng Anh', kieu: 'chu', gocLinhVuc: 'tieng-viet', linhVucCon: 'ngon-ngu-anh' },
      { tieuDe: 'Giác quan', kieu: 'chu', gocLinhVuc: 'giac-quan', linhVucCon: 'ngon-ngu-viet' }] } });
  check('môn không thuộc góc của dòng thì bỏ; môn đúng góc giữ',
    mauM.status === 200 && JSON.stringify(mauM.data.dong.map(d => d.linhVucCon)) === JSON.stringify(['ngon-ngu-anh', '']), mauM.data);
  const tep = xlsx.ghi([{ ten: 'Mẫu báo cáo', dongTieuDe: true, hang: [
    ['Phần', 'Câu hỏi', 'Loại câu hỏi', 'Các lựa chọn (cách nhau bằng dấu ;)', 'Góc kế hoạch (để trống được)'],
    ['', 'Tiếng Anh', 'Trả lời dài', '', 'Ngôn ngữ'],
    ['', 'Giác quan', 'Trả lời dài', '', 'Giác quan'],
    ['', 'Câu mới', 'Trả lời ngắn', '', ''],
  ] }]);
  const nap = await req('POST', '/api/baocaohoctap/mau/nap-excel', { cookie: QL2, body: {
    mauId: mauM.data.mau.id, luu: true, tep: `data:application/octet-stream;base64,${tep.toString('base64')}` } });
  check('nạp Excel (tệp không có cột môn) giữ môn của dòng cùng tên',
    nap.status === 200 && nap.data.dong.find(d => d.tieuDe === 'Tiếng Anh')?.linhVucCon === 'ngon-ngu-anh', nap.data);
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
