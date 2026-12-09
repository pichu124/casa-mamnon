// Bài canh BÁO CÁO CAMBRIDGE THEO BLOCK (Đ281, mục 8b — phản hồi trường 09/12).
//
// Chạy bằng:  node test/bao-cao-cambridge-theo-block.test.mjs
//
// "Báo cáo Cambridge — cô nước ngoài, theo block, mức lấy từ Nhìn lại cuối
// block, một ô nhận xét chung." Mức Cambridge tới gia đình qua báo cáo đã duyệt.
//
//   [1] Dữ liệu mẫu có mẫu "Báo cáo Cambridge theo block" (một ô nhận xét chung).
//   [2] Sổ theo block của nhóm: quyền đọc theo nhóm, ai soạn được.
//   [3] Mở bản theo kế hoạch block: chỉ khi kế hoạch đã duyệt; kỳ lấy theo kế
//       hoạch; có ĐỦ mọi mục tiêu của bản chụp, gom môn → nhóm → mảng.
//   [4] Đổi mức ở Nhìn lại: bản nháp chỉ đổi khi cô bấm "làm mới"; hai ô việc
//       làm tiếp điền từ kế hoạch block khi còn trống (QUY TẮC 5).
//   [5] Gửi: đồng bộ lần cuối rồi chụp — bản đã gửi không đổi theo kế hoạch.
//   [6] Gia đình chỉ thấy sau ngày công bố; bản của gia đình không mã mục tiêu,
//       không Focus/Ongoing/Partial, không mã bài, không con số đếm, không %.
//   [7] Tắt Kế hoạch của bé: không mở được bản block mới (lời dễ hiểu), bản cũ
//       vẫn đọc được (Nguyên tắc số 1).
//
// ĐỒNG HỒ CỐ ĐỊNH thứ Tư 04/11/2026 (Block 2 của nhóm c1 = 26/10–13/12).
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
const CONG = Number(process.env.TEST_PORT || 8285);
const GIO_THU = '2026-11-04T10:00';
const HOM_NAY = '2026-11-04';
process.env.CASA_GIO_THU = GIO_THU;

// Cùng bố cục tệp kế hoạch theo tuần với test/bao-cao-cambridge-block.test.mjs,
// thêm nhóm chính / mảng khác nhau để thấy cách gom.
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
function tep(ey, mon, tuan) {
  const hang = [COT];
  for (const [w, ma, cau] of tuan) {
    hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w),
      `Group ${mon} ${w % 2 ? 'A' : 'B'}`, `Strand ${w % 3}`, ma, cau, LOAI[w % 3]]);
  }
  const trang = [
    { ten: 'Đọc trước', hang: [[`CAMBRIDGE EARLY YEARS ${ey} – ${TEN_MON[mon]}: Kế hoạch học theo tuần`]] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ];
  return { ten: `EY${ey}_${mon}_Ke_hoach_theo_tuan.xlsx`, du: du(xlsx.ghi(trang)) };
}
const tuanDen = (n, ma, cau) => Array.from({ length: n }, (_, i) => [i + 1, `${ma}.${i + 1}`, cau(i + 1)]);
const ESL = (w) => `Greet a friend in a new way, round ${w} (made up)`;
const TOAN = (w) => `Count pebbles in a row, set ${w} (made up)`;
const KP = (w) => `Watch how bean ${w} grows (made up)`;
const MA_MAU = /\b2(Mn|EL|KX)\.\d/;

// [1] đọc thẳng dữ liệu mẫu đầy đủ (bài chính dựng trên nền không có mẫu).
const DIR_MAU = thuMucTam('bao-cao-cambridge-theo-block-mau');
sinhDuLieu(DIR_MAU, { phanHe: true });
const mauSeed = (() => {
  const c = new Database(path.join(DIR_MAU, 'school.db'));
  try {
    const m = c.prepare("SELECT * FROM baocaohoctap_mau WHERE loai = 'cambridge' AND ten = 'Báo cáo Cambridge theo block'").get();
    return m ? { ...m, dong: c.prepare('SELECT * FROM baocaohoctap_dong WHERE mauId = ? ORDER BY thuTu').all(m.id) } : null;
  } finally { c.close(); }
})();
donThuMucTam(DIR_MAU);

const DIR = thuMucTam('bao-cao-cambridge-theo-block');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'bccam281_ht');
daDoiMatKhau(DIR, 'bccam281_ht');
const csdl = (viec) => {
  const c = new Database(path.join(DIR, 'school.db'));
  try { return viec(c); } finally { c.close(); }
};

const sv = await dungMayChu({ port: CONG, dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = (await login('bccam281_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;       // cô phụ trách nhóm c1
  const GV2 = (await login('giaovien2', '123456')).cookie;     // cô phụ trách nhóm c2
  const GVNN = (await login('giaovien.nn', '123456')).cookie;  // cô nước ngoài của nhóm c1
  const PH = (await login('phuhuynh', '123456')).cookie;       // mẹ bé s1
  const BL = '/api/kehoachbe/block';
  const LT = '/api/kehoachbe/lo-trinh';
  const CAM = '/api/baocaohoctap/cambridge/nhom';

  // =========================================================================
  console.log('\n[1] Mẫu "Báo cáo Cambridge theo block" của dữ liệu mẫu');
  check('có mẫu loại Cambridge "Báo cáo Cambridge theo block", lứa 36–72 tháng, đang dùng',
    !!mauSeed && mauSeed.active === 1 && mauSeed.tuThang === 36 && mauSeed.denThang === 72, mauSeed);
  check('mẫu có đúng một ô "Nhận xét chung" (Trả lời dài, không gắn góc)',
    mauSeed?.dong?.length === 1 && mauSeed.dong[0].kieu === 'chu' && !mauSeed.dong[0].gocLinhVuc
      && /Nhận xét chung/.test(mauSeed.dong[0].tieuDe), mauSeed?.dong);

  // ------------------------------------------------------------- CHUẨN BỊ
  const mau = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'cambridge', ten: 'Cambridge theo block (thử)', tuThang: 36, denThang: 72,
    dong: [{ nhom: 'CAMBRIDGE', tieuDe: 'Nhận xét chung', tieuDeEn: 'General comment', kieu: 'chu' }] } });
  const MAU = mau.data?.mau?.id;
  const mauThang = await req('POST', '/api/baocaohoctap/mau', { cookie: QL, body: {
    loai: 'thang', ten: 'Tháng (thử)', tuThang: 0, denThang: 72, dong: [{ tieuDe: 'Giác quan', kieu: 'chu', gocLinhVuc: 'giac-quan' }] } });
  const nap = await req('POST', `${LT}/nap-excel`, { cookie: QL, body: { luu: true, tep: [
    tep(2, 'Maths', tuanDen(15, '2Mn', TOAN)),
    tep(2, 'ESL', tuanDen(15, '2EL', ESL)),
    tep(2, 'KP', tuanDen(15, '2KX', KP)),
  ] } });
  const lich = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07', soTuanBlock: 7 } });
  check('chuẩn bị: mẫu Cambridge, mẫu tháng, lộ trình lứa 4–5 (ba môn), lịch nhóm c1 (Block 2 = 26/10–13/12)',
    mau.status === 200 && mauThang.status === 200 && nap.status === 200
      && lich.data?.cacBlock?.find(b => b.soBlock === 2)?.tuNgay === '2026-10-26', [mau.data, nap.data, lich.data]);

  const luu = (sid, soBlock) => req('PUT', BL, { cookie: GVNN, body: { studentId: sid, soBlock, ghiChu: '' } });
  const l2 = await luu('s1', 2);
  const KE2 = l2.data?.ke?.id;
  const moBlock = (cookie, body) => req('POST', '/api/baocaohoctap/ban', { cookie, body: { studentId: 's1', mauId: MAU, ...body } });

  // =========================================================================
  console.log('\n[2] Sổ theo block của nhóm');
  const so0 = await req('GET', `${CAM}?classId=c1&soBlock=2`, { cookie: GVNN });
  const s1So0 = (so0.data.danhSach || []).find(x => x.studentId === 's1');
  check('cô nước ngoài xem sổ Block 2 của c1 → 200, soạn được, s1 có kế hoạch block (nháp), chưa có bản',
    so0.status === 200 && so0.data.soanDuoc === true && so0.data.bat === true
      && s1So0?.keBlock?.id === KE2 && s1So0.keBlock.trangThai === 'nhap' && s1So0.keBlock.moDuoc === false
      && (s1So0.cacBan || []).length === 0, so0.data);
  const soGv = await req('GET', `${CAM}?classId=c1&soBlock=2`, { cookie: GV });
  check('cô phụ trách nhóm (nhóm đã có cô nước ngoài) đọc được sổ, soanDuoc = false',
    soGv.status === 200 && soGv.data.soanDuoc === false, soGv.data.soanDuoc);
  const soLa = await req('GET', `${CAM}?classId=c1&soBlock=2`, { cookie: GV2 });
  const soPh = await req('GET', `${CAM}?classId=c1&soBlock=2`, { cookie: PH });
  check('cô nhóm khác → 403; gia đình → 403', soLa.status === 403 && soPh.status === 403, [soLa.status, soPh.status]);

  // =========================================================================
  console.log('\n[3] Mở bản theo kế hoạch block');
  const nhap = await moBlock(GVNN, { keBlockId: KE2 });
  check('kế hoạch block còn nháp (chưa duyệt, chưa có bản chụp) → 400 dễ hiểu',
    nhap.status === 400 && /chưa được duyệt/.test(nhap.data?.error || ''), nhap.data);
  await req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: 's1', soBlock: 2 } });
  const d2 = await req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [KE2], quyetDinh: 'da-duyet', yKienDuyet: '' } });
  check('chuẩn bị: quản lý duyệt Block 2 của s1', d2.status === 200, d2.data);

  const gvMo = await moBlock(GV, { keBlockId: KE2 });
  check('cô phụ trách nhóm mở bản Cambridge → 403', gvMo.status === 403, gvMo.data);
  const sai = await req('POST', '/api/baocaohoctap/ban', { cookie: GVNN, body: { studentId: 's3', mauId: MAU, keBlockId: KE2 } });
  check('kế hoạch block của bé khác → 400', sai.status === 400, sai.data);
  const saiMau = await moBlock(GVNN, { mauId: mauThang.data?.mau?.id, keBlockId: KE2 });
  check('mẫu không phải Cambridge kèm kế hoạch block → 400', saiMau.status === 400, saiMau.data);

  const tao = await moBlock(GVNN, { keBlockId: KE2, tuNgay: '2026-01-01', denNgay: '2026-01-31' });
  const BAN = tao.data?.ban?.id;
  check('cô nước ngoài mở bản Block 2 → 201; kỳ lấy theo kế hoạch block (26/10–13/12), không theo ô gửi lên',
    tao.status === 201 && tao.data.ban?.tuNgay === '2026-10-26' && tao.data.ban?.denNgay === '2026-12-13'
      && tao.data.ban?.block?.soBlock === 2, [tao.status, tao.data.ban?.tuNgay, tao.data.ban?.denNgay, tao.data.error]);
  const chup = csdl(c => c.prepare(`SELECT DISTINCT b.ten FROM kehoachbe_block_ban bn JOIN kehoachbe_baihoc b ON b.id = bn.baiHocId
                                      WHERE bn.keBlockId = ? AND bn.active = 1`).all(KE2).map(r => r.ten));
  const cm = tao.data.ban?.camMuc || {};
  const cauCua = (camMuc) => (camMuc?.mon || []).flatMap(m => m.nhom.flatMap(n => n.mang.flatMap(g => g.muc)));
  const cau0 = cauCua(cm);
  check('bản có ĐỦ mọi mục tiêu của bản chụp (100%, không thừa)',
    chup.length >= 15 && cau0.length === chup.length && chup.every(t => cau0.some(x => x.cau === t)), [chup.length, cau0.length]);
  check('gom môn → nhóm → mảng, môn theo thứ tự Communication and Language → Maths → Let\'s Explore',
    (cm.mon || []).map(m => m.ten).join(' | ') === "Communication and Language | Maths | Let's Explore"
      && cm.mon[0].nhom.some(n => n.ten === 'Group ESL A') && cm.mon[0].nhom[0].mang.every(g => /^Strand \d$/.test(g.ten)), cm.mon?.map(m => m.ten));
  check('chưa nhìn lại: không mục nào mang ký tự mức', cau0.every(x => !x.chuCai), cau0.slice(0, 2));
  check('chú giải đúng bốn mức của thang Cambridge, có "Đạt yêu cầu", không "Chưa quan sát thấy"',
    (cm.chuGiai || []).map(x => x.chuCai).sort().join(',') === 'M,NA,S,W'
      && cm.chuGiai.some(x => x.chuCai === 'S' && x.ten === 'Đạt yêu cầu') && !/Chưa quan sát thấy/.test(JSON.stringify(cm.chuGiai)), cm.chuGiai);
  const lai = await moBlock(GVNN, { keBlockId: KE2 });
  check('mở lại cùng kế hoạch block → mở bản đã có, không đẻ bản thứ hai',
    lai.status === 200 && lai.data.daCoSan === true && lai.data.ban?.id === BAN, lai.data);
  const so1 = await req('GET', `${CAM}?classId=c1&soBlock=2`, { cookie: GVNN });
  const s1So1 = (so1.data.danhSach || []).find(x => x.studentId === 's1');
  check('sổ theo block: s1 kế hoạch đã duyệt, mở được, có một bản đang nháp',
    s1So1?.keBlock?.trangThai === 'da-duyet' && s1So1.keBlock.moDuoc === true
      && s1So1.cacBan?.length === 1 && s1So1.cacBan[0].banId === BAN && s1So1.cacBan[0].buoc === 'nhap', s1So1);

  // =========================================================================
  console.log('\n[4] Đổi mức ở Nhìn lại cuối block → bản nháp đổi khi cô bấm "làm mới"');
  const kh = (await req('GET', `${BL}?studentId=s1&soBlock=2`, { cookie: GVNN })).data?.block;
  const mucKh = (kh?.mon || []).flatMap(m => (m.tuan || []).flatMap(t => t.muc || []));
  const timMuc = (cau) => mucKh.find(x => x.ten === cau || x.cau === cau || x.learningStatement === cau);
  const A = timMuc(ESL(6)); const B = timMuc(TOAN(7)); const C = timMuc(KP(8)); const D = timMuc(ESL(7));
  const nl = await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE2,
    muc: [{ baiHocId: A?.baiHocId, mucDo: 'da-vung' }, { baiHocId: B?.baiHocId, mucDo: 'vuot-troi' },
      { baiHocId: C?.baiHocId, mucDo: 'dang-hinh-thanh' }],
    oLop: 'O-LOP-BLOCK: cô chơi trò chào hỏi đầu giờ (thử)', oNha: 'O-NHA-BLOCK: đếm sỏi cùng con (thử)' } });
  check('chuẩn bị: cô nhìn lại ba mục tiêu (S, M, W) kèm việc làm tiếp', nl.status === 200 && A && B && C && D, nl.data);
  // Bản cũ mang mã ngoài thang ("chưa quan sát thấy" của bộ chung) — ghi thẳng.
  csdl(c => c.prepare(`INSERT OR REPLACE INTO kehoachbe_block_nhin_lai (keBlockId, baiHocId, mucDo, tiepTuc, nhanXet)
                       VALUES (?, ?, 'chua-quan-sat-thay', '', '')`).run(KE2, D?.baiHocId));
  const truocLM = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: GVNN });
  check('chưa bấm làm mới: bản nháp chưa đổi (không ký tự nào, hai ô việc làm tiếp trống)',
    cauCua(truocLM.data.ban?.camMuc).every(x => !x.chuCai) && !truocLM.data.ban?.oLopLamGi, cauCua(truocLM.data.ban?.camMuc).filter(x => x.chuCai));
  const lm = await req('POST', `/api/baocaohoctap/ban/${BAN}/lam-moi-cam`, { cookie: GVNN, body: {} });
  const cau1 = cauCua(lm.data.ban?.camMuc);
  const ky = (cau) => (cau1.find(x => x.cau === cau) || {});
  check('làm mới → 200; ký tự theo thang Cambridge: S, M, W',
    lm.status === 200 && ky(ESL(6)).chuCai === 'S' && ky(TOAN(7)).chuCai === 'M' && ky(KP(8)).chuCai === 'W', [lm.status, lm.data.error, ky(ESL(6))]);
  check('mức ngoài thang ("chưa quan sát thấy") ghi nguyên chữ, không ký tự',
    !ky(ESL(7)).chuCai && ky(ESL(7)).ten === 'Chưa quan sát thấy', ky(ESL(7)));
  check('mục chưa nhìn lại vẫn trống — không gì hiện như một thất bại (QUY TẮC 2)',
    !ky(ESL(9)).chuCai && !ky(ESL(9)).ten, ky(ESL(9)));
  check('hai ô việc làm tiếp điền từ kế hoạch block (QUY TẮC 5)',
    lm.data.ban?.oLopLamGi?.startsWith('O-LOP-BLOCK') && lm.data.ban?.oNhaChoiGi?.startsWith('O-NHA-BLOCK'), [lm.data.ban?.oLopLamGi, lm.data.ban?.oNhaChoiGi]);
  const COGO = 'O-LOP-CO-SUA: cô viết lại (thử)';
  const nx = (lm.data.ban?.dong || []).find(d => d.tieuDe === 'Nhận xét chung');
  const viet = await req('PUT', `/api/baocaohoctap/ban/${BAN}`, { cookie: GVNN, body: {
    oLopLamGi: COGO, o: [{ dongId: nx?.id, chu: 'Con mạnh dạn chào bạn bằng tiếng Anh (thử).' }] } });
  const lm2 = await req('POST', `/api/baocaohoctap/ban/${BAN}/lam-moi-cam`, { cookie: GVNN, body: {} });
  check('cô sửa ô việc làm tiếp rồi làm mới lần nữa → chữ của cô giữ nguyên',
    viet.status === 200 && lm2.status === 200 && lm2.data.ban?.oLopLamGi === COGO, [viet.data, lm2.data.ban?.oLopLamGi]);
  const gvLm = await req('POST', `/api/baocaohoctap/ban/${BAN}/lam-moi-cam`, { cookie: GV, body: {} });
  check('cô phụ trách nhóm làm mới bản Cambridge → 403', gvLm.status === 403, gvLm.data);

  // =========================================================================
  console.log('\n[5] Gửi: đồng bộ lần cuối rồi chụp');
  await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE2, muc: [{ baiHocId: A?.baiHocId, mucDo: 'vuot-troi' }] } });
  const gui = await req('POST', `/api/baocaohoctap/ban/${BAN}/gui`, { cookie: GVNN, body: {} });
  const kyGui = (cauCua(gui.data.ban?.camMuc).find(x => x.cau === ESL(6)) || {}).chuCai;
  check('đổi mức ngay trước khi gửi → bản gửi đi mang mức mới nhất (M)', gui.status === 200 && gui.data.choDuyet === true && kyGui === 'M', [gui.data.error, kyGui]);
  await req('PUT', `${BL}/nhin-lai`, { cookie: GVNN, body: { id: KE2, muc: [{ baiHocId: A?.baiHocId, mucDo: 'dang-hinh-thanh' }] } });
  const sauGui = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: GVNN });
  check('đổi mức sau khi gửi → bản đã gửi không đổi', (cauCua(sauGui.data.ban?.camMuc).find(x => x.cau === ESL(6)) || {}).chuCai === 'M');
  const lmGui = await req('POST', `/api/baocaohoctap/ban/${BAN}/lam-moi-cam`, { cookie: GVNN, body: {} });
  check('làm mới bản đã gửi → 400', lmGui.status === 400, lmGui.data);

  // =========================================================================
  console.log('\n[6] Gia đình chỉ thấy sau ngày công bố');
  const ph0 = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  check('chờ duyệt: gia đình chưa thấy', ph0.status === 404, ph0.status);
  const dTuongLai = await req('POST', `/api/baocaohoctap/ban/${BAN}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', ngayCongBo: '2026-11-20' } });
  const ph1 = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  const ds1 = await req('GET', '/api/baocaohoctap/cua-be?studentId=s1', { cookie: PH });
  check('duyệt, ngày công bố 20/11 (sau hôm nay): gia đình vẫn chưa thấy',
    dTuongLai.status === 200 && ph1.status === 404 && !(ds1.data.ban || []).some(x => x.id === BAN), [dTuongLai.data, ph1.status]);
  const dHomNay = await req('POST', `/api/baocaohoctap/ban/${BAN}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', ngayCongBo: HOM_NAY } });
  const ph2 = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  const chuPh = JSON.stringify(ph2.data);
  check('tới ngày công bố: gia đình đọc được câu mục tiêu, ký tự mức, chú giải, nhận xét chung',
    dHomNay.status === 200 && ph2.status === 200 && chuPh.includes(ESL(6)) && (ph2.data.ban?.camMuc?.chuGiai || []).length === 4
      && (cauCua(ph2.data.ban?.camMuc).find(x => x.cau === TOAN(7)) || {}).chuCai === 'M' && chuPh.includes('Con mạnh dạn chào bạn'), [ph2.status, ph2.data.error]);
  check('bản của gia đình: không mã mục tiêu', !MA_MAU.test(chuPh), (chuPh.match(MA_MAU) || [])[0]);
  check('bản của gia đình: không Focus / Ongoing / Partial', !/focus|ongoing|partial/i.test(chuPh), (chuPh.match(/focus|ongoing|partial/i) || [])[0]);
  check('bản của gia đình: không mã bài, không mã kế hoạch block', !/baiHocId|keBlockId|khbh_/.test(chuPh));
  const chuCam = JSON.stringify(ph2.data.ban?.camMuc || {});
  check('bản của gia đình: không phần trăm; phần mục tiêu không có con số nào (không đếm, không điểm)',
    !/%/.test(chuPh) && chuCam.length > 100 && !/":\d/.test(chuCam), (chuPh.match(/%/) || chuCam.match(/"\w+":\d+/) || [])[0]);

  // =========================================================================
  console.log('\n[7] Tắt Kế hoạch của bé');
  const l1 = await luu('s1', 1);
  await req('POST', `${BL}/gui-duyet`, { cookie: GVNN, body: { studentId: 's1', soBlock: 1 } });
  await req('POST', `${BL}/duyet`, { cookie: QL, body: { ids: [l1.data?.ke?.id], quyetDinh: 'da-duyet', yKienDuyet: '' } });
  const tat = await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: false } });
  const moTat = await moBlock(GVNN, { keBlockId: l1.data?.ke?.id });
  check('tắt Kế hoạch của bé → mở bản block mới trả 400 dễ hiểu',
    tat.status === 200 && moTat.status === 400 && /Kế hoạch của bé đang tắt/.test(moTat.data?.error || ''), [tat.data, moTat.data]);
  const phTat = await req('GET', `/api/baocaohoctap/ban/${BAN}`, { cookie: PH });
  check('bản đã công bố vẫn đọc được, mức vẫn nguyên',
    phTat.status === 200 && (cauCua(phTat.data.ban?.camMuc).find(x => x.cau === ESL(6)) || {}).chuCai === 'M', phTat.status);
  const soTat = await req('GET', `${CAM}?classId=c1&soBlock=2`, { cookie: GVNN });
  check('sổ theo block khi tắt: 200, bat = false, không lỗi', soTat.status === 200 && soTat.data.bat === false, soTat.data);
  await req('PUT', '/api/admin/modules/kehoachbe', { cookie: QL, body: { enabled: true } });
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
