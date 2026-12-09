// Bài canh BÁO CÁO THÁNG KHÔNG LẤY CAMBRIDGE (Đ281 — đảo phần Đ277 U4).
//
// Chạy bằng:  node test/bao-cao-cambridge-block.test.mjs
//
// VIẾT LẠI THEO LUẬT MỚI (chủ dự án 09/12, phản hồi trường mục 8). Đ277 điền ô
// Cambridge của báo cáo THÁNG bằng mục tiêu của kế hoạch block đã duyệt. Nay báo
// cáo tách ba loại: báo cáo tháng là của cô Việt Nam (Montessori & Kỹ năng sống)
// và KHÔNG lấy Cambridge; Cambridge có báo cáo riêng theo block của cô nước
// ngoài. Bài cũ đòi đúng điều đã bị đảo nên đổi chiều phép kiểm; các ca dựng dữ
// liệu (block chờ duyệt / đã duyệt kèm nhìn lại, tháng vắt hai block, mục
// Cambridge cũ của kế hoạch tháng) giữ để chứng minh không ca nào còn đưa
// Cambridge vào báo cáo tháng.
//
//   [1] Kế hoạch block chờ duyệt rồi đã duyệt (kèm nhìn lại): ô Cambridge của
//       báo cáo tháng không được điền; ô cô đã gõ giữ nguyên.
//   [2] Tháng vắt Block 1 và Block 2 đã duyệt → vẫn không điền.
//   [3] Kế hoạch tháng còn mục Cambridge cũ → không điền nữa (trước Đ281 có).
//   [4] Mời chữ (goi-y) không còn gợi ý Cambridge (cả block lẫn tháng).
//   [5] Phân hệ Kế hoạch tắt → mở báo cáo vẫn được, không lỗi (Nguyên tắc số 1).
//   [6] Ô điền sẵn dài quá sức chứa (12.000 ký tự) cắt ở ranh giới dòng, dòng
//       cuối "…"; cô gõ quá trần thì báo lỗi, không cắt lặng lẽ (lỗi K9 07/12).
//
// ĐỒNG HỒ CỐ ĐỊNH thứ Tư 04/11/2026: tuần nào rơi vào tháng nào phụ thuộc ngày
// bắt đầu Block 1, nên mọi ngày trong bài viết cứng.
//
// Câu tiếng Anh trong bài là câu tự đặt — chữ thật của Cambridge có bản quyền.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 4966);
const GIO_THU = '2026-11-04T10:00';
process.env.CASA_GIO_THU = GIO_THU;

// Cùng bố cục tệp kế hoạch theo tuần với test/hanh-trinh-block-cambridge.test.mjs.
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
function tep(ey, mon, tuan, chua = []) {
  const hang = [COT];
  for (const [w, ds] of tuan) {
    ds.forEach(([ma, cau], i) => hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w),
      'Group', 'Strand', ma, cau, LOAI[(w + i) % 3]]));
  }
  const trang = [
    { ten: 'Đọc trước', hang: [[`CAMBRIDGE EARLY YEARS ${ey} – ${TEN_MON[mon]}: Kế hoạch học theo tuần`]] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ];
  if (chua.length) {
    trang.push({ ten: 'Chưa có hoạt động', hang: [['Learning statement không có tick nào'],
      ['Mã', 'Nhóm chính', 'Mảng', 'Learning statement'], ...chua.map(([ma, cau]) => [ma, 'Group', 'Strand', cau])] });
  }
  return { ten: `EY${ey}_${mon}_Ke_hoach_theo_tuan.xlsx`, du: du(xlsx.ghi(trang)) };
}
const tuanDen = (n, muc) => Array.from({ length: n }, (_, i) => [i + 1, muc(i + 1)]);
const ESL = (w) => `Greet a friend in a new way, round ${w} (made up)`;
const TOAN = (w) => `Count pebbles in a row, set ${w} (made up)`;
const KP = (w) => `Watch how bean ${w} grows (made up)`;
const CAU_CUNG_CO = 'Retell the bean story with a friend (made up)';
const MA_MAU = /\b2(Mn|EL|KX)\.\d/;

const DIR = thuMucTam('bao-cao-cambridge-block');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'bccb277_ht');
daDoiMatKhau(DIR, 'bccb277_ht');
const csdl = (viec) => {
  const c = new Database(path.join(DIR, 'school.db'));
  try { return viec(c); } finally { c.close(); }
};

const sv = await dungMayChu({ port: CONG, dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = (await login('bccb277_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;       // cô phụ trách nhóm c1
  const GVNN = (await login('giaovien.nn', '123456')).cookie;  // cô Cambridge của nhóm c1
  const BL = '/api/kehoachbe/block';
  const LT = '/api/kehoachbe/lo-trinh';
  const luu = (sid, soBlock, ghiChu = '') => req('PUT', BL, { cookie: GVNN, body: { studentId: sid, soBlock, ghiChu } });
  const gui = (sid, soBlock) => req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: sid, soBlock } });
  const duyet = (id) => req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [id], quyetDinh: 'da-duyet', yKienDuyet: '' } });
  const lapDuyet = async (sid, soBlock) => {
    const l = await luu(sid, soBlock, `LOI-NHAN-BLOCK-${soBlock} (thử)`);
    await gui(sid, soBlock);
    return duyet(l.data?.ke?.id);
  };
  const moBan = (sid, tu, den, mauId = MAU) => req('POST', '/api/baocaohoctap/ban', { cookie: GV, body: {
    studentId: sid, mauId, tuNgay: tu, denNgay: den } });
  const oCua = (ban, tieuDe) => ((ban || {}).dong || []).find(d => d.tieuDe === tieuDe) || {};

  // ------------------------------------------------------------- CHUẨN BỊ
  // Kế hoạch THÁNG có mục Cambridge cũ của s1 lập TRƯỚC khi nạp lộ trình block
  // — đúng cảnh dữ liệu cũ trên máy trường.
  const thangCu = await req('PUT', '/api/kehoachbe', { cookie: GVNN, body: { classId: 'c1', thang: '2026-11', chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: 's1', capNhatLucGoc: null, muc: [{ gocLinhVuc: 'cambridge', noiDung: 'CAM-THANG-CU: hát bài Hello (thử)' }] }] } });
  check('chuẩn bị: kế hoạch tháng 11 của s1 có mục Cambridge cũ → 200', thangCu.status === 200, thangCu.data);

  const mau = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'thang', ten: 'Báo cáo tháng (U4)', tuThang: 0, denThang: 72,
    dong: [
      { nhom: 'III. TIẾNG ANH', tieuDe: 'Cambridge — cô viết', kieu: 'chu', gocLinhVuc: 'cambridge' },
      { nhom: 'III. TIẾNG ANH', tieuDe: 'Cambridge — mục tiêu', kieu: 'chu', gocLinhVuc: 'cambridge' },
      { nhom: 'III. TIẾNG ANH', tieuDe: 'Cambridge — mức', kieu: 'muc', gocLinhVuc: 'cambridge' },
      { nhom: 'II. NHẬN THỨC', tieuDe: 'Giác quan', kieu: 'chu', gocLinhVuc: 'giac-quan' },
    ] } });
  check('chuẩn bị: mẫu báo cáo tháng có hai ô chữ Cambridge, một ô mức Cambridge, một ô Giác quan', mau.status === 200, mau.data);
  const MAU = mau.data?.mau?.id;

  const nap = await req('POST', `${LT}/nap-excel`, { cookie: QL, body: { luu: true, tep: [
    tep(2, 'Maths', tuanDen(15, w => [[`2Mn.${w}`, TOAN(w)]])),
    tep(2, 'ESL', tuanDen(15, w => [[`2EL.${w}`, ESL(w)]])),
    tep(2, 'KP', tuanDen(15, w => [[`2KX.${w}`, KP(w)]]), [['2KX.90', CAU_CUNG_CO]]),
  ] } });
  check('chuẩn bị: nạp lộ trình lứa 4–5 (ba môn, 15 tuần) → 200', nap.status === 200, nap.data);
  // Xếp 2KX.90 vào "Củng cố 1" của Block 2 làn Let's Explore (vị trí 13 của làn:
  // B1 tuần 1–5, Củng cố 1–2, B2 tuần 1–5, Củng cố 1…).
  const lt = (await req('GET', `${LT}?tatCa=1`, { cookie: QL })).data || {};
  const lanKP = (lt.lan || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-kham-pha') || { tuan: [] };
  const cc1b2 = lanKP.tuan[12] || {};
  const id90 = Object.keys(lt.mucTieu || {}).find(id => lt.mucTieu[id].ma === '2KX.90');
  const xep = await req('POST', `${LT}/tuan/${cc1b2.id}/muc`, { cookie: QL, body: { baiHocId: id90 } });
  check('chuẩn bị: xếp một mục vào "Củng cố 1" Block 2 (làn Let\'s Explore) → 200',
    cc1b2.nhan === 'Củng cố 1' && cc1b2.soBlockHieuLuc === 2 && xep.status === 200, [cc1b2.nhan, xep.data]);
  // Block 1 bắt đầu thứ Hai 07/09, 7 tuần một block: Block 2 = 26/10–13/12.
  const lich = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07', soTuanBlock: 7 } });
  check('chuẩn bị: lịch nhóm c1 — Block 2 đang học (26/10–13/12)',
    lich.status === 200 && lich.data.cacBlock.find(b => b.hienTai)?.tuNgay === '2026-10-26', lich.data?.cacBlock);


  // =========================================================================
  console.log('\n[1] Bé s3, tháng 11: block chờ duyệt rồi đã duyệt — ô Cambridge của báo cáo tháng vẫn trống');
  const l2 = await luu('s3', 2, 'LOI-NHAN-BLOCK-2 (thử)');
  const g2 = await gui('s3', 2);
  check('chuẩn bị: Block 2 của s3 chờ duyệt', l2.status === 200 && g2.data?.daGui === 1, [l2.data, g2.data]);
  const truoc = await moBan('s3', '2026-11-01', '2026-11-30');
  check('mở báo cáo tháng 11 khi kế hoạch block CHỜ DUYỆT → 201, không ô nào điền sẵn',
    truoc.status === 201 && (truoc.data.daDienSan || []).length === 0
      && !oCua(truoc.data.ban, 'Cambridge — mục tiêu').chu && !oCua(truoc.data.ban, 'Cambridge — cô viết').chu, truoc.data);
  const BAN3 = truoc.data?.ban?.id;
  const CO_GO = 'Con hát bài chào bằng tiếng Anh rất to (cô gõ).';
  const go = await req('PUT', `/api/baocaohoctap/ban/${BAN3}`, { cookie: GV, body: {
    o: [{ dongId: oCua(truoc.data.ban, 'Cambridge — cô viết').id, chu: CO_GO }] } });
  check('chuẩn bị: cô gõ chữ vào một ô Cambridge', go.status === 200, go.data);

  const d2 = await duyet(l2.data?.ke?.id);
  check('chuẩn bị: quản lý duyệt Block 2', d2.status === 200, d2.data);
  const b2 = (await req('GET', `${BL}?studentId=s3&soBlock=2`, { cookie: GVNN })).data?.block;
  const muc2 = b2?.mon?.[0]?.tuan?.find(t => t.muc.length)?.muc?.[0];
  const nl = await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: l2.data?.ke?.id,
    muc: [{ baiHocId: muc2?.baiHocId, mucDo: 'da-vung', tiepTuc: 'mo-rong', nhanXet: 'NHAN-XET-BLOCK (thử)' }],
    oLop: 'O-LOP-BLOCK (thử)', oNha: 'O-NHA-BLOCK (thử)' } });
  check('chuẩn bị: cô nhìn lại một mục của Block 2', nl.status === 200, nl.data);

  const sau = await moBan('s3', '2026-11-01', '2026-11-30');
  check('mở lại sau khi duyệt: không ô nào điền sẵn (báo cáo tháng không lấy Cambridge)',
    sau.status === 200 && sau.data.daCoSan === true && (sau.data.daDienSan || []).length === 0, sau.data.daDienSan);
  check('ô Cambridge còn trống — không mục tiêu block nào',
    !oCua(sau.data.ban, 'Cambridge — mục tiêu').chu, oCua(sau.data.ban, 'Cambridge — mục tiêu').chu);
  check('ô cô đã gõ giữ nguyên từng chữ', oCua(sau.data.ban, 'Cambridge — cô viết').chu === CO_GO, oCua(sau.data.ban, 'Cambridge — cô viết').chu);
  check('ô mức Cambridge không bị điền', !oCua(sau.data.ban, 'Cambridge — mức').muc && !oCua(sau.data.ban, 'Cambridge — mức').chu);
  const chu3 = JSON.stringify(sau.data.ban);
  check('cả bản không có câu mục tiêu, mã mục tiêu, chữ nhìn lại của kế hoạch block',
    !/made up|Mục tiêu Cambridge/.test(chu3) && !MA_MAU.test(chu3) && !/NHAN-XET-BLOCK|O-LOP-BLOCK|O-NHA-BLOCK/.test(chu3),
    (chu3.match(/made up[^"]*/) || [])[0]);

  // =========================================================================
  console.log('\n[2] Tháng 10 vắt Block 1 và Block 2 đã duyệt → vẫn không điền');
  const d1 = await lapDuyet('s3', 1);
  check('chuẩn bị: Block 1 của s3 đã duyệt', d1.status === 200, d1.data);
  const t10 = await moBan('s3', '2026-10-01', '2026-10-31');
  check('tháng 10: 201, hai ô Cambridge trống, không câu mục tiêu nào',
    t10.status === 201 && !oCua(t10.data.ban, 'Cambridge — mục tiêu').chu && !oCua(t10.data.ban, 'Cambridge — cô viết').chu
      && !/made up/.test(JSON.stringify(t10.data.ban)), t10.data.daDienSan);

  // =========================================================================
  console.log('\n[3] Kế hoạch tháng còn mục Cambridge cũ → không điền nữa');
  const d1s1 = await lapDuyet('s1', 2);
  check('chuẩn bị: s1 cũng có Block 2 đã duyệt', d1s1.status === 200, d1s1.data);
  const s1 = await moBan('s1', '2026-11-01', '2026-11-30');
  check('ô Cambridge của s1 trống, không chữ của kế hoạch tháng lẫn block',
    s1.status === 201 && !oCua(s1.data.ban, 'Cambridge — mục tiêu').chu
      && !/CAM-THANG-CU|made up|Mục tiêu Cambridge/.test(JSON.stringify(s1.data.ban)), oCua(s1.data.ban, 'Cambridge — mục tiêu').chu);

  // =========================================================================
  console.log('\n[4] Mời chữ (goi-y) không còn Cambridge');
  const gy3 = await req('GET', `/api/baocaohoctap/goi-y/${BAN3}`, { cookie: GV });
  const gy1 = await req('GET', `/api/baocaohoctap/goi-y/${s1.data?.ban?.id}`, { cookie: GV });
  check('s3 (chỉ có block): 200, không gợi ý Cambridge',
    gy3.status === 200 && !(gy3.data.goiY || []).some(g => g.gocLinhVuc === 'cambridge') && !/made up/.test(JSON.stringify(gy3.data)), gy3.data);
  check('s1 (có mục Cambridge theo tháng): 200, không gợi ý Cambridge',
    gy1.status === 200 && !(gy1.data.goiY || []).some(g => g.gocLinhVuc === 'cambridge') && !/CAM-THANG-CU/.test(JSON.stringify(gy1.data)), gy1.data);

  // =========================================================================
  console.log('\n[5] Phân hệ Kế hoạch tắt');
  const tat = await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: false } });
  const sauTat = await moBan('s3', '2026-09-01', '2026-09-30');
  const gyTat = await req('GET', `/api/baocaohoctap/goi-y/${BAN3}`, { cookie: GV });
  check('tắt Kế hoạch của bé → mở báo cáo 201, không điền; mời chữ trả bat=false',
    tat.status === 200 && sauTat.status === 201 && (sauTat.data.daDienSan || []).length === 0
      && gyTat.status === 200 && gyTat.data.bat === false, [tat.data, sauTat.status, gyTat.data]);
  await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: true } });

  // =========================================================================
  console.log('\n[6] Ô điền sẵn dài quá sức chứa (12.000 ký tự) cắt ở ranh giới dòng');
  // Mười bài Giác quan tên rất dài: danh sách bài của ô vượt trần ô → cắt ở
  // ranh giới dòng, dòng cuối "…", không cắt giữa câu.
  const TEN_GQ = ['Tháp hồng', 'Cầu thang nâu', 'Gậy đỏ', 'Trụ có núm', 'Hộp màu 1', 'Hộp màu 2', 'Hộp màu 3',
    'Túi bí mật', 'Hộp âm thanh', 'Bảng nhám'];
  const dmGq = ((await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV })).data.baiHoc || [])
    .filter(x => x.gocLinhVuc === 'giac-quan' && TEN_GQ.includes(x.ten));
  const keGq = await req('PUT', '/api/kehoachbe', { cookie: GV, body: { classId: 'c1', thang: '2026-11', danhSach: [{
    studentId: 's5', capNhatLucGoc: null, baiHoc: dmGq.map(x => ({ baiHocId: x.id, nhan: 'hoc-moi' })) }] } });
  check('chuẩn bị: kế hoạch tháng 11 của s5 có 10 bài Giác quan', keGq.status === 200 && dmGq.length === 10, [keGq.data, dmGq.length]);
  const DUOI2 = ` ${'and keeps going with more made-up words for the long test '.repeat(25)}(made up, very long).`;
  csdl(c => { for (const x of dmGq) c.prepare('UPDATE kehoachbe_baihoc SET ten = ten || ? WHERE id = ?').run(DUOI2, x.id); });
  const mau2 = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'thang', ten: 'Báo cáo tháng (ô dài)', tuThang: 0, denThang: 72,
    dong: [{ nhom: 'II. NHẬN THỨC', tieuDe: 'Giác quan dài', kieu: 'chu', gocLinhVuc: 'giac-quan' }] } });
  const dai = await moBan('s5', '2026-11-01', '2026-11-30', mau2.data?.mau?.id);
  const chuDai = oCua(dai.data.ban, 'Giác quan dài').chu || '';
  const dongDai = chuDai.split('\n');
  check('quá 12.000 ký tự → ô vẫn điền, không quá 12.000, dòng cuối là "…"',
    dai.status === 201 && chuDai.length > 2000 && chuDai.length <= 12000
      && dongDai[0] === 'Bài học trong tháng của con:' && dongDai[dongDai.length - 1] === '…', [dai.status, chuDai.length, dongDai.slice(-2)]);
  check('mọi dòng trước "…" còn nguyên câu (không cắt giữa câu)',
    dongDai.slice(1, -1).every(d => d.endsWith('(made up, very long). (học mới)')) && dongDai.length > 3,
    dongDai.slice(-3).map(d => d.slice(-40)));

  // Cô gõ quá trần: KHÔNG cắt lặng lẽ (lỗi K9 thứ hai, 07/12) — báo lỗi rõ,
  // chữ đã lưu giữ nguyên. Gõ vừa trần thì lưu nguyên vẹn.
  const banDai = dai.data.ban;
  const oDai = oCua(banDai, 'Giác quan dài');
  const vuaTran = `A${'Cô kể một dòng thật dài về con. '.repeat(400)}`.slice(0, 11999) + 'Z';  // đúng 12.000, không khoảng trắng hai đầu
  const luuVua = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { o: [{ dongId: oDai.id, chu: vuaTran }] } });
  const doc1 = await req('GET', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV });
  check('gõ đúng 12.000 ký tự → lưu được, mở lại còn nguyên',
    luuVua.status === 200 && vuaTran.length === 12000 && (oCua(doc1.data.ban, 'Giác quan dài').chu || '') === vuaTran,
    [luuVua.status, luuVua.data, (oCua(doc1.data?.ban, 'Giác quan dài').chu || '').length]);
  const luuQua = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { o: [{ dongId: oDai.id, chu: `${vuaTran}thêm` }] } });
  const doc2 = await req('GET', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV });
  check('gõ quá 12.000 ký tự → 400 nêu tên ô, tiếng Việt; chữ đã lưu không đổi (không cắt lặng lẽ)',
    luuQua.status === 400 && /Giác quan dài/.test(luuQua.data?.error || '') && /12\.000/.test(luuQua.data?.error || '')
      && (oCua(doc2.data.ban, 'Giác quan dài').chu || '') === vuaTran,
    [luuQua.status, luuQua.data, (oCua(doc2.data?.ban, 'Giác quan dài').chu || '').length]);

  // Ô "kể thêm" của bản cũ: cùng nếp — quá trần báo lỗi, không cắt lặng lẽ.
  const tongVua = `B${'Tháng này con vui vẻ. '.repeat(200)}`.slice(0, 3999) + 'Y';  // đúng 4.000
  const luuTong = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { tongHop: tongVua } });
  const doc3 = await req('GET', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV });
  check('ô tổng hợp đúng 4.000 ký tự → lưu nguyên vẹn',
    luuTong.status === 200 && tongVua.length === 4000 && doc3.data?.ban?.tongHop === tongVua, [luuTong.status, (doc3.data?.ban?.tongHop || '').length]);
  const quaTong = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { tongHop: `${tongVua}x` } });
  const quaLop = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { oLopLamGi: 'y'.repeat(1001) } });
  const doc4 = await req('GET', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV });
  check('ô tổng hợp / ở lớp quá trần → 400 nêu tên ô và trần, chữ đã lưu không đổi',
    quaTong.status === 400 && /Báo cáo tổng hợp/.test(quaTong.data?.error || '') && /4\.000/.test(quaTong.data?.error || '')
      && quaLop.status === 400 && /Ở lớp cô sẽ làm tiếp/.test(quaLop.data?.error || '') && /1\.000/.test(quaLop.data?.error || '')
      && doc4.data?.ban?.tongHop === tongVua && !doc4.data?.ban?.oLopLamGi,
    [quaTong.status, quaTong.data, quaLop.status, quaLop.data]);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
