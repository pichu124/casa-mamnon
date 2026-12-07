// Bài canh BÁO CÁO THÁNG: Ô CAMBRIDGE ĐIỀN SẴN TỪ KẾ HOẠCH BLOCK ĐÃ DUYỆT (Đ277, U4).
//
// Chạy bằng:  node test/bao-cao-cambridge-block.test.mjs
//
// Chủ dự án 04/12: Cambridge lập theo block, không theo tháng — nên ô Cambridge
// của báo cáo tháng (điền sẵn theo `gocLinhVuc` từ kế hoạch THÁNG) bỏ trống.
// Nay: kế hoạch tháng không có mục Cambridge nào thì ô ấy nhận mục tiêu của
// những tuần rơi vào tháng của bản báo cáo, đọc từ BẢN CHỤP của kế hoạch block
// đã duyệt — câu tiếng Anh theo môn, không mã, không mức độ / nhìn lại.
//
//   [1] Kế hoạch block mới chờ duyệt → không điền; ô cô đã gõ giữ nguyên khi
//       duyệt xong mở lại; ô còn trống nhận đúng mục của các tuần trong tháng
//       (cả tuần củng cố có mục), gom theo môn, dòng đầu "Block N · dd/mm–dd/mm".
//   [2] Tháng nằm vắt hai block đã duyệt → hai đoạn, block trước đứng trước.
//   [3] Kế hoạch tháng còn mục Cambridge cũ → như cũ, không chen bản block.
//   [4] Màn "Mời chữ" (goi-y) có thêm gợi ý Cambridge từ block; bé có mục
//       Cambridge theo tháng thì vẫn chỉ gợi ý theo tháng.
//   [4b] Tuần trống chèn giữa block (kể cả tuần soBlock trống đời Đ275):
//       thứ tự tuần đếm theo làn sống, tuần sau nó vẫn rơi đúng tháng; bảng lộ
//       trình vắng thì đếm trên bản chụp.
//   [4d] Văn phòng ẩn một tuần sau khi duyệt → cả môn đếm theo bản chụp.
//   [4c] Kế hoạch đang "Mở lại" (nháp / chờ duyệt) còn bản chụp → vẫn điền từ
//       bản chụp, không lấy chữ nháp.
//   [5] Bảng bản chụp thiếu, phân hệ Kế hoạch tắt → mở báo cáo vẫn 201, không
//       điền, không lỗi (Nguyên tắc số 1).
//   [6] Tháng nhiều mục (dài hơn 2.000 ký tự) vẫn đủ mọi môn — lỗi K9 07/12;
//       quá sức chứa của ô (12.000 ký tự) mới cắt ở ranh giới dòng, dòng cuối
//       "…", không cắt giữa câu. Cô gõ quá trần thì báo lỗi, không cắt lặng lẽ.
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
  console.log('\n[1] Bé s3, tháng 11: chưa duyệt → trống; duyệt → ô trống nhận mục tiêu của các tuần trong tháng');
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
  // Nhìn lại cuối block (lớp 2) có chữ: không được chảy sang báo cáo.
  const b2 = (await req('GET', `${BL}?studentId=s3&soBlock=2`, { cookie: GVNN })).data?.block;
  const muc2 = b2?.mon?.[0]?.tuan?.find(t => t.muc.length)?.muc?.[0];
  const nl = await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: l2.data?.ke?.id,
    muc: [{ baiHocId: muc2?.baiHocId, mucDo: 'da-vung', tiepTuc: 'mo-rong', nhanXet: 'NHAN-XET-BLOCK (thử)' }],
    oLop: 'O-LOP-BLOCK (thử)', oNha: 'O-NHA-BLOCK (thử)' } });
  check('chuẩn bị: cô nhìn lại một mục của Block 2', nl.status === 200, nl.data);

  const sau = await moBan('s3', '2026-11-01', '2026-11-30');
  const oMt = oCua(sau.data.ban, 'Cambridge — mục tiêu');
  const KY_VONG = [
    'Mục tiêu Cambridge trong tháng của con (Block 2 · 26/10–13/12):',
    'Communication and Language:',
    ...[7, 8, 9, 10].map(w => `• ${ESL(w)}`),
    'Maths:',
    ...[7, 8, 9, 10].map(w => `• ${TOAN(w)}`),
    "Let's Explore:",
    ...[7, 8, 9, 10].map(w => `• ${KP(w)}`),
    `• ${CAU_CUNG_CO}`,
  ].join('\n');
  check('mở lại sau khi duyệt: đúng một ô điền sẵn (ô Cambridge còn trống)',
    sau.status === 200 && sau.data.daCoSan === true && (sau.data.daDienSan || []).length === 1
      && sau.data.daDienSan[0] === oMt.id, sau.data.daDienSan);
  check('ô Cambridge nhận mục tiêu tuần 2–5 của Block 2 (02/11–23/11) và tuần củng cố 30/11 có mục, gom theo môn',
    oMt.chu === KY_VONG, `\n--- có:\n${oMt.chu}\n--- cần:\n${KY_VONG}`);
  check('tuần 1 Block 2 (26/10) và Củng cố 2 (07/12) không rơi vào tháng 11',
    !String(oMt.chu).includes(TOAN(6)) && !String(oMt.chu).includes(TOAN(11)));
  check('ô cô đã gõ giữ nguyên từng chữ', oCua(sau.data.ban, 'Cambridge — cô viết').chu === CO_GO, oCua(sau.data.ban, 'Cambridge — cô viết').chu);
  check('ô mức độ Cambridge không bị điền (không mức, không điểm)', !oCua(sau.data.ban, 'Cambridge — mức').muc && !oCua(sau.data.ban, 'Cambridge — mức').chu);
  check('ô Giác quan không có kế hoạch tháng → vẫn trống', !oCua(sau.data.ban, 'Giác quan').chu);
  const chu3 = JSON.stringify(sau.data.ban);
  check('không mã mục tiêu, không nhãn Focus / Ongoing / Partial, không %', !MA_MAU.test(chu3)
    && !/\b(Focus|Ongoing|Partial)\b/.test(String(oMt.chu)) && !String(oMt.chu).includes('%'), (chu3.match(MA_MAU) || [])[0]);
  check('không chữ nhìn lại / lời nhắn nội bộ của kế hoạch block',
    !/NHAN-XET-BLOCK|O-LOP-BLOCK|O-NHA-BLOCK|da-vung|mo-rong/.test(chu3));
  const lan3 = await moBan('s3', '2026-11-01', '2026-11-30');
  check('mở lần nữa: không điền thêm, chữ ô Cambridge không đổi',
    (lan3.data.daDienSan || []).length === 0 && oCua(lan3.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG);

  // =========================================================================
  console.log('\n[2] Tháng 10 vắt Block 1 và Block 2 → hai đoạn');
  const d1 = await lapDuyet('s3', 1);
  check('chuẩn bị: Block 1 của s3 đã duyệt', d1.status === 200, d1.data);
  const t10 = await moBan('s3', '2026-10-01', '2026-10-31');
  const KY_VONG_10 = [
    'Mục tiêu Cambridge trong tháng của con (Block 1 · 07/09–25/10):',
    'Communication and Language:', `• ${ESL(5)}`, 'Maths:', `• ${TOAN(5)}`, "Let's Explore:", `• ${KP(5)}`,
    'Mục tiêu Cambridge trong tháng của con (Block 2 · 26/10–13/12):',
    'Communication and Language:', `• ${ESL(6)}`, 'Maths:', `• ${TOAN(6)}`, "Let's Explore:", `• ${KP(6)}`,
  ].join('\n');
  check('tháng 10: tuần 5 Block 1 (05/10) rồi tuần 1 Block 2 (26/10); tuần củng cố trống không thêm gì',
    t10.status === 201 && oCua(t10.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG_10,
    `\n--- có:\n${oCua(t10.data.ban, 'Cambridge — mục tiêu').chu}\n--- cần:\n${KY_VONG_10}`);
  check('cả hai ô Cambridge còn trống đều nhận cùng chữ', oCua(t10.data.ban, 'Cambridge — cô viết').chu === KY_VONG_10);

  // =========================================================================
  console.log('\n[3] Kế hoạch tháng còn mục Cambridge cũ → như cũ');
  const d1s1 = await lapDuyet('s1', 2);
  check('chuẩn bị: s1 cũng có Block 2 đã duyệt', d1s1.status === 200, d1s1.data);
  const s1 = await moBan('s1', '2026-11-01', '2026-11-30');
  const oS1 = oCua(s1.data.ban, 'Cambridge — mục tiêu').chu || '';
  check('ô Cambridge của s1 điền từ kế hoạch tháng như trước', s1.status === 201 && oS1 === 'CAM-THANG-CU: hát bài Hello (thử)', oS1);
  check('không chen mục tiêu block vào', !/made up|Mục tiêu Cambridge/.test(JSON.stringify(s1.data.ban)));

  // Bé không có kế hoạch block đã duyệt (s4, chỉ nháp) → không điền.
  const n4 = await luu('s4', 2, 'NHAP-S4 (thử)');
  const s4 = await moBan('s4', '2026-11-01', '2026-11-30');
  check('bé chỉ có kế hoạch block NHÁP → báo cáo 201, không điền ô nào',
    n4.status === 200 && s4.status === 201 && (s4.data.daDienSan || []).length === 0
      && !/made up|NHAP-S4/.test(JSON.stringify(s4.data.ban)), s4.data.daDienSan);

  // =========================================================================
  console.log('\n[4] Mời chữ (goi-y)');
  const gy3 = await req('GET', `/api/baocaohoctap/goi-y/${BAN3}`, { cookie: GV });
  const camGy = (gy3.data?.goiY || []).filter(g => g.gocLinhVuc === 'cambridge');
  check('s3 (không có kế hoạch tháng): một gợi ý Cambridge, đúng chữ mục tiêu tháng 11',
    gy3.status === 200 && camGy.length === 1 && camGy[0].tenGoc === 'Cambridge'
      && [camGy[0].noiDung, camGy[0].nhanXet].includes(KY_VONG), gy3.data);
  check('gợi ý không mang mã mục tiêu', !MA_MAU.test(JSON.stringify(gy3.data)));
  const gy1 = await req('GET', `/api/baocaohoctap/goi-y/${s1.data?.ban?.id}`, { cookie: GV });
  const camGy1 = (gy1.data?.goiY || []).filter(g => g.gocLinhVuc === 'cambridge');
  check('s1 (có mục Cambridge theo tháng): chỉ gợi ý theo tháng như cũ',
    camGy1.length === 1 && camGy1[0].noiDung === 'CAM-THANG-CU: hát bài Hello (thử)' && !/made up/.test(JSON.stringify(gy1.data)), gy1.data);

  // =========================================================================
  console.log('\n[4b] Tuần trống chèn giữa block: các tuần sau nó vẫn rơi đúng tháng (đếm theo làn sống)');
  // Văn phòng chèn "Kiểm tra giữa block" (không mục tiêu) trước Block 2 · Tuần 3
  // của làn Let's Explore, TRƯỚC khi s4 được duyệt — bản chụp của s4 không có
  // dòng nào của tuần trống ấy. Làn KP Block 2 thành: T1 26/10, T2 02/11,
  // Kiểm tra 09/11, T3 16/11, T4 23/11, T5 30/11, Củng cố 1 07/12 (có mục).
  const b2t3 = lanKP.tuan.find(t => t.nhan === 'Block 2 · Tuần 3') || {};
  const chen = await req('POST', `${LT}/tuan`, { cookie: QL, body: { lua: '4-5', linhVucCon: 'cam-kham-pha', ten: 'Kiểm tra giữa block', truoc: b2t3.id } });
  const KT = chen.data?.tuan?.id;
  // Như tuần chèn đời Đ275 (cột soBlock trống): thuộc block của tuần đứng trước.
  csdl(c => c.prepare('UPDATE kehoachbe_lotrinh_tuan SET soBlock = NULL WHERE id = ?').run(KT));
  check('chuẩn bị: chèn một tuần trống (soBlock trống) trước Block 2 · Tuần 3 làn Let\'s Explore → 200',
    chen.status === 200 && !!KT, chen.data);
  const d4 = await lapDuyet('s4', 2);
  check('chuẩn bị: Block 2 của s4 được duyệt sau khi chèn', d4.status === 200, d4.data);
  const KY_VONG_S4_11 = [
    'Mục tiêu Cambridge trong tháng của con (Block 2 · 26/10–13/12):',
    'Communication and Language:', ...[7, 8, 9, 10].map(w => `• ${ESL(w)}`),
    'Maths:', ...[7, 8, 9, 10].map(w => `• ${TOAN(w)}`),
    "Let's Explore:", ...[7, 8, 9, 10].map(w => `• ${KP(w)}`),
  ].join('\n');
  const s4t11 = await moBan('s4', '2026-11-01', '2026-11-30');
  check('s4 tháng 11: Let\'s Explore T2–T5 vẫn trong tháng 11, Củng cố 1 bị đẩy sang 07/12 nên vắng',
    oCua(s4t11.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG_S4_11,
    `\n--- có:\n${oCua(s4t11.data.ban, 'Cambridge — mục tiêu').chu}\n--- cần:\n${KY_VONG_S4_11}`);
  const s4t12 = await moBan('s4', '2026-12-01', '2026-12-31');
  const KY_VONG_S4_12 = ['Mục tiêu Cambridge trong tháng của con (Block 2 · 26/10–13/12):', "Let's Explore:", `• ${CAU_CUNG_CO}`].join('\n');
  check('s4 tháng 12: mục của Củng cố 1 (07/12) rơi vào tháng 12',
    s4t12.status === 201 && oCua(s4t12.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG_S4_12,
    `\n--- có:\n${oCua(s4t12.data.ban, 'Cambridge — mục tiêu').chu}\n--- cần:\n${KY_VONG_S4_12}`);
  // Bảng lộ trình vắng (máy cũ) → rơi về đếm trên bản chụp: Củng cố 1 là tuần
  // có mục thứ sáu → 30/11, về tháng 11.
  const mau3 = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'thang', ten: 'Báo cáo tháng (U4, dự phòng)', tuThang: 0, denThang: 72,
    dong: [{ nhom: 'III. TIẾNG ANH', tieuDe: 'Cambridge — mục tiêu', kieu: 'chu', gocLinhVuc: 'cambridge' }] } });
  csdl(c => c.prepare('ALTER TABLE kehoachbe_lotrinh_tuan RENAME TO kehoachbe_lotrinh_tuan_tam').run());
  const duPhong = await moBan('s4', '2026-11-01', '2026-11-30', mau3.data?.mau?.id);
  csdl(c => c.prepare('ALTER TABLE kehoachbe_lotrinh_tuan_tam RENAME TO kehoachbe_lotrinh_tuan').run());
  check('bảng lộ trình vắng → vẫn điền, đếm trên bản chụp (Củng cố 1 về 30/11)',
    duPhong.status === 201 && oCua(duPhong.data.ban, 'Cambridge — mục tiêu').chu === `${KY_VONG_S4_11}\n• ${CAU_CUNG_CO}`,
    oCua(duPhong.data.ban, 'Cambridge — mục tiêu').chu);

  // =========================================================================
  console.log('\n[4d] Văn phòng ẩn một tuần sau khi duyệt: cả môn đếm theo bản chụp, không trộn hai cách đếm');
  // Ẩn Block 2 · Tuần 1 làn Maths SAU khi s4 đã duyệt. Trộn hai cách đếm (tuần
  // ẩn theo bản chụp, tuần còn lại theo làn sống) thì Tuần 2 tụt về 26/10 —
  // cùng ngày với Tuần 1 — và lọt vào báo cáo tháng 10. Đếm cả môn theo bản
  // chụp thì tháng 10 chỉ có Tuần 1 như lúc duyệt.
  const lanToan = (((await req('GET', LT, { cookie: QL })).data || {}).lan || [])
    .find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan') || { tuan: [] };
  const b2t1Toan = lanToan.tuan.find(t => t.nhan === 'Block 2 · Tuần 1') || {};
  check('chuẩn bị: tìm thấy Block 2 · Tuần 1 làn Maths', !!b2t1Toan.id, lanToan.tuan.map(t => t.nhan).slice(0, 8));
  const mau4 = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'thang', ten: 'Báo cáo tháng (U4, tuần ẩn)', tuThang: 0, denThang: 72,
    dong: [{ nhom: 'III. TIẾNG ANH', tieuDe: 'Cambridge — mục tiêu', kieu: 'chu', gocLinhVuc: 'cambridge' }] } });
  csdl(c => c.prepare('UPDATE kehoachbe_lotrinh_tuan SET active = 0 WHERE id = ?').run(b2t1Toan.id));
  const anT10 = await moBan('s4', '2026-10-01', '2026-10-31', mau4.data?.mau?.id);
  csdl(c => c.prepare('UPDATE kehoachbe_lotrinh_tuan SET active = 1 WHERE id = ?').run(b2t1Toan.id));
  const KY_VONG_AN_10 = ['Mục tiêu Cambridge trong tháng của con (Block 2 · 26/10–13/12):',
    'Communication and Language:', `• ${ESL(6)}`, 'Maths:', `• ${TOAN(6)}`, "Let's Explore:", `• ${KP(6)}`].join('\n');
  check('tuần Maths bị ẩn sau duyệt: tháng 10 chỉ Tuần 1 (Tuần 2 không tụt về 26/10)',
    anT10.status === 201 && oCua(anT10.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG_AN_10,
    `\n--- có:\n${oCua(anT10.data.ban, 'Cambridge — mục tiêu').chu}\n--- cần:\n${KY_VONG_AN_10}`);

  // =========================================================================
  console.log('\n[4c] Kế hoạch đang "Mở lại": báo cáo vẫn điền từ bản chụp lần duyệt trước');
  const KE4 = (await req('GET', `${BL}?studentId=s4&soBlock=2`, { cookie: GVNN })).data?.ke?.id;
  const mo = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE4, lyDo: 'Xếp nhầm một mục (thử)' } });
  const sua = await luu('s4', 2, 'CHU-NHAP-SAU-MO-LAI (thử)');
  check('chuẩn bị: mở lại Block 2 của s4, cô sửa lời nhắn (về nháp)',
    mo.status === 200 && sua.status === 200 && sua.data?.ke?.trangThai === 'nhap', [mo.data, sua.data?.ke?.trangThai]);
  const s4t10 = await moBan('s4', '2026-10-01', '2026-10-31');
  const KY_VONG_S4_10 = ['Mục tiêu Cambridge trong tháng của con (Block 2 · 26/10–13/12):',
    'Communication and Language:', `• ${ESL(6)}`, 'Maths:', `• ${TOAN(6)}`, "Let's Explore:", `• ${KP(6)}`].join('\n');
  check('s4 tháng 10 (kế hoạch đang nháp sau mở lại): điền đúng tuần 1 Block 2 từ bản chụp, không chữ nháp',
    s4t10.status === 201 && oCua(s4t10.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG_S4_10
      && !JSON.stringify(s4t10.data.ban).includes('CHU-NHAP-SAU-MO-LAI'),
    `\n--- có:\n${oCua(s4t10.data.ban, 'Cambridge — mục tiêu').chu}\n--- cần:\n${KY_VONG_S4_10}`);
  const gui4 = await gui('s4', 2);
  const s4t10b = await moBan('s4', '2026-10-01', '2026-10-31', mau3.data?.mau?.id);
  check('đang chờ duyệt lại: vẫn điền từ bản chụp',
    gui4.data?.daGui === 1 && oCua(s4t10b.data.ban, 'Cambridge — mục tiêu').chu === KY_VONG_S4_10, [gui4.data, oCua(s4t10b.data.ban, 'Cambridge — mục tiêu').chu]);

  // =========================================================================
  console.log('\n[5] Bảng thiếu / phân hệ Kế hoạch tắt');
  csdl(c => c.prepare('ALTER TABLE kehoachbe_block_ban RENAME TO kehoachbe_block_ban_tam').run());
  const thieu = await moBan('s3', '2026-09-01', '2026-09-30');
  const gyThieu = await req('GET', `/api/baocaohoctap/goi-y/${BAN3}`, { cookie: GV });
  csdl(c => c.prepare('ALTER TABLE kehoachbe_block_ban_tam RENAME TO kehoachbe_block_ban').run());
  check('bảng bản chụp vắng → mở báo cáo 201, không điền, không lỗi; mời chữ 200',
    thieu.status === 201 && (thieu.data.daDienSan || []).length === 0 && gyThieu.status === 200, [thieu.status, thieu.data, gyThieu.status]);
  const tat = await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: false } });
  const sauTat = await moBan('s3', '2026-09-01', '2026-09-30');
  const gyTat = await req('GET', `/api/baocaohoctap/goi-y/${BAN3}`, { cookie: GV });
  check('tắt Kế hoạch của bé → mở lại bản tháng 9 vẫn 200, không điền ô nào',
    tat.status === 200 && sauTat.status === 200 && (sauTat.data.daDienSan || []).length === 0
      && !/made up/.test(JSON.stringify(sauTat.data.ban)), [tat.data, sauTat.status, sauTat.data?.daDienSan]);
  check('tắt Kế hoạch của bé → mời chữ trả bat=false, không gợi ý', gyTat.status === 200 && gyTat.data.bat === false
    && (gyTat.data.goiY || []).length === 0, gyTat.data);
  await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: true } });
  const t9 = await moBan('s3', '2026-09-01', '2026-09-30');
  check('đối chứng: bảng đủ, phân hệ bật lại → mở lại bản tháng 9 điền tuần 1–4 Block 1 (đúng là bảng thiếu / công tắc làm nó vắng)',
    (t9.data.daDienSan || []).length === 2 && oCua(t9.data.ban, 'Cambridge — mục tiêu').chu === [
      'Mục tiêu Cambridge trong tháng của con (Block 1 · 07/09–25/10):',
      'Communication and Language:', ...[1, 2, 3, 4].map(w => `• ${ESL(w)}`),
      'Maths:', ...[1, 2, 3, 4].map(w => `• ${TOAN(w)}`),
      "Let's Explore:", ...[1, 2, 3, 4].map(w => `• ${KP(w)}`),
    ].join('\n'), [t9.data.daDienSan, oCua(t9.data.ban, 'Cambridge — mục tiêu').chu]);

  // =========================================================================
  console.log('\n[6] Tháng nhiều mục: đủ mọi môn; quá sức chứa của ô (12.000 ký tự) mới cắt ở ranh giới dòng');
  // Phiếu thử K9 ngày 07/12 với 9 tệp Cambridge thật: một tháng ~60 mục,
  // mỗi câu ~130 ký tự. Trần cũ 2.000 ký tự cắt mất cả Maths và Let's Explore
  // ngay sau môn đầu. Câu dài dưới đây đẩy tháng 11 vượt 2.000 nhưng còn xa
  // trần mới — ô phải giữ ĐỦ ba môn, không có dòng "…".
  const DUOI = ' — and then talks about it with a friend at the table, using a whole sentence, draws it in the class book, and tells the family about it at pick-up time with the new words from this week (made up, long).';
  csdl(c => c.prepare("UPDATE kehoachbe_baihoc SET ten = ten || ? WHERE ten LIKE '%(made up)'").run(DUOI));
  const mau2 = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'thang', ten: 'Báo cáo tháng (U4, ô dài)', tuThang: 0, denThang: 72,
    dong: [{ nhom: 'III. TIẾNG ANH', tieuDe: 'Cambridge — mục tiêu', kieu: 'chu', gocLinhVuc: 'cambridge' }] } });
  const vua = await moBan('s3', '2026-11-01', '2026-11-30', mau2.data?.mau?.id);
  const chuVua = oCua(vua.data.ban, 'Cambridge — mục tiêu').chu || '';
  const dongVua = chuVua.split('\n');
  check('tháng dài hơn 2.000 ký tự vẫn điền ĐỦ ba môn, không cắt, không "…" (lỗi K9 07/12)',
    vua.status === 201 && chuVua.length > 2000 && dongVua[0].startsWith('Mục tiêu Cambridge trong tháng của con (Block 2')
      && ['Communication and Language:', 'Maths:', "Let's Explore:"].every(m => dongVua.includes(m))
      && !dongVua.includes('…'), [chuVua.length, dongVua.filter(d => /:$/.test(d)), dongVua.slice(-2)]);

  // Câu dài gấp nhiều lần → vượt trần mới: cắt ở ranh giới dòng như cũ.
  const DUOI2 = ` ${'and keeps going with more made-up words for the long test '.repeat(20)}(made up, very long).`;
  csdl(c => c.prepare("UPDATE kehoachbe_baihoc SET ten = ten || ? WHERE ten LIKE '%(made up, long).'").run(DUOI2));
  csdl(c => c.prepare("DELETE FROM baocaohoctap_o WHERE banId = ?").run(vua.data.ban.id));
  csdl(c => c.prepare("DELETE FROM baocaohoctap_ban WHERE id = ?").run(vua.data.ban.id));
  const dai = await moBan('s3', '2026-11-01', '2026-11-30', mau2.data?.mau?.id);
  const chuDai = oCua(dai.data.ban, 'Cambridge — mục tiêu').chu || '';
  const dongDai = chuDai.split('\n');
  check('quá 12.000 ký tự → ô vẫn điền, không quá 12.000, dòng cuối là "…"',
    dai.status === 201 && chuDai.length > 2000 && chuDai.length <= 12000
      && dongDai[0].startsWith('Mục tiêu Cambridge trong tháng của con (Block 2')
      && dongDai[dongDai.length - 1] === '…', [dai.status, chuDai.length, dongDai.slice(-2)]);
  check('mọi dòng trước "…" còn nguyên câu (không cắt giữa câu)',
    dongDai.slice(1, -1).every(d => /:$/.test(d) || d.endsWith(DUOI2)) && dongDai.length > 3, dongDai.slice(-3));

  // Cô gõ quá trần: KHÔNG cắt lặng lẽ (lỗi K9 thứ hai, 07/12) — báo lỗi rõ,
  // chữ đã lưu giữ nguyên. Gõ vừa trần thì lưu nguyên vẹn.
  const banDai = dai.data.ban;
  const oDai = oCua(banDai, 'Cambridge — mục tiêu');
  const vuaTran = `A${'Cô kể một dòng thật dài về con. '.repeat(400)}`.slice(0, 11999) + 'Z';  // đúng 12.000, không khoảng trắng hai đầu
  const luuVua = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { o: [{ dongId: oDai.id, chu: vuaTran }] } });
  const doc1 = await req('GET', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV });
  check('gõ đúng 12.000 ký tự → lưu được, mở lại còn nguyên',
    luuVua.status === 200 && vuaTran.length === 12000 && (oCua(doc1.data.ban, 'Cambridge — mục tiêu').chu || '') === vuaTran,
    [luuVua.status, luuVua.data, (oCua(doc1.data?.ban, 'Cambridge — mục tiêu').chu || '').length]);
  const luuQua = await req('PUT', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV, body: { o: [{ dongId: oDai.id, chu: `${vuaTran}thêm` }] } });
  const doc2 = await req('GET', `/api/baocaohoctap/ban/${banDai.id}`, { cookie: GV });
  check('gõ quá 12.000 ký tự → 400 nêu tên ô, tiếng Việt; chữ đã lưu không đổi (không cắt lặng lẽ)',
    luuQua.status === 400 && /Cambridge — mục tiêu/.test(luuQua.data?.error || '') && /12\.000/.test(luuQua.data?.error || '')
      && (oCua(doc2.data.ban, 'Cambridge — mục tiêu').chu || '') === vuaTran,
    [luuQua.status, luuQua.data, (oCua(doc2.data?.ban, 'Cambridge — mục tiêu').chu || '').length]);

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
