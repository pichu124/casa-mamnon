// Bài canh LỘ TRÌNH CAMBRIDGE THEO TUẦN trong kho bài của Kế hoạch của bé (Đ275).
//
// Chạy bằng:  node test/ke-hoach-lo-trinh-cambridge.test.mjs
//
// Chủ dự án (03/12): các tệp Cambridge là "kế hoạch học tập phần cambridge
// theo từng tuần từng block để upload lên", và "bỏ hết cái hiện tại đi".
// Tệp thật là chữ của Cambridge — KHÔNG nằm trong kho mã; bài này dựng tệp
// tổng hợp cùng bố cục bằng `xlsx.ghi`.
//
//   [R] Bộ đọc tệp thuần `docTepLoTrinh`: lứa, môn, tuần, loại, "Chưa có hoạt động".
//   [A] Xem trước: đúng lứa / môn / số tuần / số mục tiêu / chưa xếp; không ghi gì.
//   [B] Lưu: GET /lo-trinh đúng thứ tự, nhãn "Block 1 · Tuần 1", loại; kế hoạch
//       tháng thấy mục tiêu đúng lứa; nạp lại cùng tệp không nhân đôi.
//   [C] "Bỏ hết cái hiện tại": bài Cambridge cũ bị ẨN đúng một lần, kế hoạch cũ
//       vẫn ra tên cũ; nạp tệp kho bài kiểu Đ273 + ẩn cũ không đụng mục tiêu;
//       sửa mục tiêu bằng đường sửa bài thường → 400.
//   [D] Tệp sai → 400 tiếng Việt, không ghi gì; phân quyền.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY, GOC,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { docTepLoTrinh } = require(path.join(GOC, 'modules', 'kehoachbe', 'routes.js'));
const { check, tongKet } = taoBoDem();
const THANG = HOM_NAY().slice(0, 7);
const CONG = Number(process.env.TEST_PORT || 47100);

// --------------------------------------------------------------- TỆP TỔNG HỢP
const COT_NHOM = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const COT_LINH_VUC = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Lĩnh vực', 'Môn / Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];

// Một tệp kiểu "EYn_Maths": 6 Block × 5 tuần, `soMuc` statement, mỗi tuần hai
// statement (statement lặp ở nhiều tuần, đủ ba loại). Kèm các trang rác mà bộ
// đọc phải bỏ qua — trong đó "Bảng gốc" cũng có cột Mã + Learning statement.
function tepMaths({ ey = 2, tieuDe = null, soMuc = 6, cauDai = false } = {}) {
  const ma = (i) => `${ey}Mn.0${i + 1}`;
  const cau = (i) => `Count objects in group ${i + 1} (synthetic ${ey})`;
  const hang = [COT_NHOM];
  for (let w = 1; w <= 30; w++) {
    const b = Math.ceil(w / 5); const t = ((w - 1) % 5) + 1;
    for (const i of [w % soMuc, (w + 1) % soMuc]) {
      hang.push([`Block ${b}`, `Tuần ${t}`, String(w), 'Number', 'Counting', ma(i),
        cauDai && w === 3 ? 'x'.repeat(601) : cau(i), LOAI[(w + i) % 3]]);
    }
  }
  return xlsx.ghi([
    { ten: 'Đọc trước', hang: [[tieuDe || `CAMBRIDGE EARLY YEARS ${ey} – Mathematics: Kế hoạch học theo tuần`], ['Nguồn: tổng hợp cho bài test']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
    { ten: 'Ma trận tuần x mảng', hang: [['Mỗi ô: mã'], ['Block', 'Tuần', 'Tuần chung', 'Number'], ['Block 1', 'Tuần 1', '1', `${ma(1)} [F]`]] },
    { ten: 'Bảng gốc 6x30', hang: [['✓'], ['Mã', 'Nhóm chính', 'Mảng', 'Learning statement', 'Block 1'], ['9Zz.99', 'Rác', 'Rác', 'Không được đọc', '✓']] },
    { ten: 'Thống kê', hang: [['Thống kê'], ['Block', 'Tuần', 'Focus'], ['Block 1', 'Tuần 1', '7']] },
  ]);
}
// Một tệp kiểu "EY1_Lets_Explore": cột "Lĩnh vực | Môn / Mảng", 3 tuần, và
// trang "Chưa có hoạt động" (hàng 1 giải thích, hàng 2 tiêu đề).
function tepKhamPha() {
  return xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 1 – Let’s Explore: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang: [COT_LINH_VUC,
      ['Block 1', 'Tuần 1', '1', 'Creative Expression', 'Art and design', '1CEa.07', 'Talk about their own art (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 1', '1', 'Understanding the World', 'People', '1UWp.07', 'Talk about family (synthetic)', 'Ongoing'],
      ['Block 1', 'Tuần 2', '2', 'Creative Expression', 'Art and design', '1CEa.07', 'Talk about their own art (synthetic)', 'Partial'],
      ['Block 1', 'Tuần 2', '2', 'Creative Expression', 'Music', '1CEm.08', 'Join in with chants (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 3', '3', 'Creative Expression', 'Music', '1CEm.08', 'Join in with chants (synthetic)', 'Focus'],
    ] },
    { ten: 'Chưa có hoạt động', hang: [
      ['Learning statement không có tick nào'],
      ['Mã', 'Lĩnh vực', 'Môn / Mảng', 'Learning statement'],
      ['1CEa.03', 'Creative Expression', 'Art and design', 'Respond to art (synthetic)'],
      ['1UWp.20', 'Understanding the World', 'Places', 'Explore places (synthetic)'],
      ['1CEa.07', 'Creative Expression', 'Art and design', 'Talk about their own art (synthetic)'],
    ] },
  ]);
}
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
const TEN_MATHS = 'b33e5e1b-EY2_Maths_Ke_hoach_theo_tuan.xlsx';
const TEN_KP = 'EY1_Lets_Explore_Ke_hoach_theo_tuan.xlsx';

// ===========================================================================
// [R] BỘ ĐỌC TỆP THUẦN
// ===========================================================================
console.log('\n[R] docTepLoTrinh trên tệp tổng hợp');
{
  const m = docTepLoTrinh(tepMaths(), TEN_MATHS);
  check('Maths EY2: lứa 4–5, môn cam-toan, 30 tuần, 6 mục tiêu, 60 liên kết, không cảnh báo',
    m.lua === '4-5' && m.linhVucCon === 'cam-toan' && m.tuan.length === 30 && m.mucTieu.length === 6
      && m.tuan.reduce((s, t) => s + t.muc.length, 0) === 60 && m.canhBao.length === 0,
    { loi: m.loi, lua: m.lua, con: m.linhVucCon, tuan: m.tuan && m.tuan.length, canhBao: m.canhBao });
  check('tuần đầu: tuần chung 1, Block 1, Tuần 1; tuần 6 là Block 2 Tuần 1 (tuần chung ghi dạng chữ vẫn đọc)',
    m.tuan[0].tuanChung === 1 && m.tuan[0].soBlock === 1 && m.tuan[0].soTuan === 1
      && m.tuan[5].tuanChung === 6 && m.tuan[5].soBlock === 2 && m.tuan[5].soTuan === 1, m.tuan.slice(0, 6));
  check('Loại đọc thành focus / ongoing / partial; nhóm và mảng lấy đúng cột',
    m.tuan.flatMap(t => t.muc.map(x => x.loai)).every(l => ['focus', 'ongoing', 'partial'].includes(l))
      && new Set(m.tuan.flatMap(t => t.muc.map(x => x.loai))).size === 3
      && m.mucTieu.every(x => x.nhom === 'Number' && x.mang === 'Counting' && x.coTuan), m.mucTieu[0]);
  check('trang "Bảng gốc" (cũng có cột Mã) bị bỏ qua', !m.mucTieu.some(x => x.ma === '9Zz.99'));

  const k = docTepLoTrinh(tepKhamPha(), TEN_KP);
  check('Let\'s Explore EY1 (cột Lĩnh vực | Môn / Mảng): lứa 3–4, cam-kham-pha, 3 tuần',
    k.lua === '3-4' && k.linhVucCon === 'cam-kham-pha' && k.tuan.length === 3, { loi: k.loi, lua: k.lua, con: k.linhVucCon });
  check('mục tiêu = 3 có tuần + 2 "Chưa có hoạt động"; mục đã có tuần không nhân đôi',
    k.mucTieu.length === 5 && k.mucTieu.filter(x => !x.coTuan).map(x => x.ma).join(',') === '1CEa.03,1UWp.20', k.mucTieu);
  check('nhóm / mảng từ "Lĩnh vực" / "Môn / Mảng"',
    k.mucTieu.find(x => x.ma === '1CEm.08')?.nhom === 'Creative Expression' && k.mucTieu.find(x => x.ma === '1CEm.08')?.mang === 'Music');

  const khongTuanChung = xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 3 – ESL: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', hang: [['Block', 'Tuần', 'Mã', 'Learning statement', 'Loại'],
      ['Block 1', 'Tuần 1', '3CL.ESLc.01', 'Listen (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 2', '3CL.ESLc.02', 'Speak (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 2', '3CL.ESLc.02', 'Speak (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 3', '3CL.ESLc.01', 'Listen again (synthetic)', 'Bonus']] },
  ]);
  const e = docTepLoTrinh(khongTuanChung, 'tep.xlsx');
  check('thiếu cột Tuần chung: đánh theo thứ tự (Block, Tuần); ESL EY3 → 5–6, cam-giao-tiep',
    e.lua === '5-6' && e.linhVucCon === 'cam-giao-tiep' && e.tuan.map(t => t.tuanChung).join(',') === '1,2,3', e);
  const nhac = (e.canhBao || []).map(c => c.loi).join(' | ');
  check('trùng (tuần, mã) / cùng mã khác câu / loại lạ: chỉ nhắc, không chặn',
    e.canhBao.length === 3 && e.canhBao.every(c => !c.chan) && /lặp lại/.test(nhac) && /giữ câu gặp đầu tiên/.test(nhac) && /Bonus/.test(nhac), e.canhBao);
}

function csdl(dir, viec) {
  const c = new Database(path.join(dir, 'school.db'));
  try { return viec(c); } finally { c.close(); }
}
async function vaoQuanTri(req, login, u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}

const DIR = thuMucTam('ke-hoach-lo-trinh-cambridge');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'lt275_ht');
const sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const dem = (sql) => csdl(DIR, c => c.prepare(sql).get().n);
const demBon = () => ['kehoachbe_baihoc', 'kehoachbe_lotrinh_tuan', 'kehoachbe_lotrinh_muctieu', 'kehoachbe_lotrinh_tuan_muc']
  .map(b => dem(`SELECT COUNT(*) AS n FROM ${b}`)).join(',');
try {
  const QL = await vaoQuanTri(req, login, 'lt275_ht', mk);
  const GV = (await login('giaovien', '123456')).cookie;
  const PH = (await login('phuhuynh', '123456')).cookie;
  const nap = (body, cookie = QL) => req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie, body });
  const loTrinh = async (cookie = QL, q = '') => (await req('GET', `/api/kehoachbe/lo-trinh${q}`, { cookie })).data || {};
  const kho = async () => ((await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data || {}).baiHoc || [];
  const nhom = async (cookie = QL) => (await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG}`, { cookie })).data || {};
  const haiTep = [{ ten: TEN_MATHS, du: du(tepMaths()) }, { ten: TEN_KP, du: du(tepKhamPha()) }];

  // Kế hoạch tháng đã tích bài Cambridge cũ "Colours" — tên phải còn sau khi ẩn.
  const colours = (await kho()).find(b => b.gocLinhVuc === 'cambridge' && b.ten === 'Colours');
  const luuKe = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: 's3', muc: [], baiHoc: [{ baiHocId: colours.id, nhan: 'hoc-moi' }] }] } });
  check('chuẩn bị: kế hoạch tháng của bé có bài Cambridge cũ "Colours" → 200', luuKe.status === 200, luuKe.data);

  console.log('\n[A] Xem trước — không ghi gì');
  const truoc = demBon();
  check('trước khi nạp: ba bảng lộ trình trống', /,0,0,0$/.test(truoc), truoc);
  const xem = await nap({ tep: haiTep });
  const tM = (xem.data?.tep || [])[0] || {}; const tK = (xem.data?.tep || [])[1] || {};
  check('xem trước 2 tệp → 200', xem.status === 200, xem.data);
  check('Maths: 4–5 tuổi · Maths · 30 tuần · 6 mục tiêu · 0 chưa xếp · 60 liên kết, tất cả là mới',
    tM.lua === '4-5' && tM.tenLua === '4–5 tuổi' && tM.linhVucCon === 'cam-toan' && tM.tenMon === 'Maths'
      && tM.soTuan === 30 && tM.soMucTieu === 6 && tM.soChuaXep === 0 && tM.soLienKet === 60
      && tM.soTuanMoi === 30 && tM.soMucTieuMoi === 6 && tM.soLienKetMoi === 60 && tM.canhBao.length === 0, tM);
  check('Let\'s Explore: 3–4 tuổi · 3 tuần · 5 mục tiêu (2 chưa xếp tuần) · 5 liên kết',
    tK.lua === '3-4' && tK.tenMon === "Let's Explore" && tK.soTuan === 3 && tK.soMucTieu === 5 && tK.soChuaXep === 2
      && tK.soLienKet === 5 && tK.soMucTieuMoi === 5, tK);
  const seAn = (xem.data?.seAn || []).map(b => b.ten);
  check('đề xuất ẩn bài Cambridge cũ (có Colours), chưa từng ẩn',
    xem.data?.daAnCu === false && seAn.includes('Colours') && seAn.length >= 10
      && !(xem.data?.seAn || []).some(b => !b.id || b.tenCon === undefined), xem.data?.seAn);
  check('sau xem trước: số dòng kho bài và ba bảng lộ trình không đổi', demBon() === truoc, demBon());

  console.log('\n[B] Lưu — lộ trình theo tuần, kế hoạch tháng thấy mục tiêu');
  const luu = await nap({ tep: haiTep, luu: true, anCu: true });
  check('lưu cả lô → 200, mới 33 tuần, 11 mục tiêu, 65 liên kết, ẩn đúng số bài đã kể',
    luu.status === 200 && luu.data.soTuanMoi === 33 && luu.data.soMucTieuMoi === 11 && luu.data.soLienKetMoi === 65
      && luu.data.soAn === seAn.length, luu.data);
  const lt = await loTrinh();
  const lanM = (lt.lan || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan') || {};
  const lanK = (lt.lan || []).find(l => l.lua === '3-4' && l.linhVucCon === 'cam-kham-pha') || {};
  check('GET /lo-trinh: đủ 9 làn (3 lứa × 3 môn), làn chưa nạp có danh sách tuần rỗng',
    (lt.lan || []).length === 9 && (lt.lan || []).filter(l => l.tuan.length).length === 2, (lt.lan || []).map(l => `${l.lua}|${l.linhVucCon}:${l.tuan.length}`));
  check('nhãn loại tiếng Việt kèm chữ Anh, lứa và môn của lộ trình',
    (lt.loai || []).map(x => x.ten).join('|') === 'Trọng tâm (Focus)|Xuyên suốt (Ongoing)|Một phần (Partial)'
      && (lt.lua || []).map(x => x.ma).join(',') === '3-4,4-5,5-6' && (lt.mon || []).length === 3 && lt.daAnCu === true, lt.loai);
  check('Maths 4–5: 30 tuần theo đúng thứ tự tuần chung, tuần đầu "Block 1 · Tuần 1", tuần 6 "Block 2 · Tuần 1"',
    (lanM.tuan || []).length === 30 && lanM.tuan.map(t => t.tuanChung).join(',') === Array.from({ length: 30 }, (_, i) => i + 1).join(',')
      && lanM.tuan[0].nhan === 'Block 1 · Tuần 1' && lanM.tuan[5].nhan === 'Block 2 · Tuần 1'
      && lanM.tuan.every(t => t.goc && t.active && t.ten === ''), (lanM.tuan || []).slice(0, 6).map(t => t.nhan));
  const tuan1 = (lanM.tuan || [])[0] || {};
  const ma = (id) => (lt.mucTieu || {})[id]?.ma;
  check('tuần 1 có 2 mục tiêu đúng mã và loại của tệp (2Mn.02 partial, 2Mn.03 focus)',
    (tuan1.muc || []).map(m => `${ma(m.baiHocId)}:${m.loai}`).join(',') === '2Mn.02:partial,2Mn.03:focus', tuan1.muc);
  check('mục tiêu mang mã, câu, nhóm, mảng, nguồn "tep"',
    Object.values(lt.mucTieu || {}).find(m => m.ma === '2Mn.01')?.ten === 'Count objects in group 1 (synthetic 2)'
      && Object.values(lt.mucTieu || {}).every(m => m.nguon === 'tep' && m.active), lt.mucTieu);
  check('Let\'s Explore 3–4: "Chưa xếp tuần" là đúng 2 mục của trang "Chưa có hoạt động"',
    (lanK.chuaXep || []).map(ma).join(',') === '1CEa.03,1UWp.20' && (lanM.chuaXep || []).length === 0, lanK.chuaXep);

  const d = await nhom();
  const mtM = (d.baiHoc || []).filter(b => b.laMucTieu && b.linhVucCon === 'cam-toan');
  check('GET /api/kehoachbe: 6 mục tiêu Maths trong kho, lứa áp dụng chỉ 4–5, có mã và vị trí theo lộ trình',
    mtM.length === 6 && mtM.every(b => b.luaApDung.join(',') === '4-5' && b.gocLinhVuc === 'cambridge' && /^2Mn\.0\d$/.test(b.maMucTieu)
      && Number.isInteger(b.thuTuLoTrinh)), mtM);
  const vi = Object.fromEntries(mtM.map(b => [b.maMucTieu, b.thuTuLoTrinh]));
  check('vị trí lộ trình = lần xuất hiện đầu tiên theo tuần (2Mn.02 → 0, 2Mn.03 → 1, 2Mn.04 → 2)',
    vi['2Mn.02'] === 0 && vi['2Mn.03'] === 1 && vi['2Mn.04'] === 2, vi);
  const chuaXepBai = (d.baiHoc || []).find(b => b.maMucTieu === '1UWp.20');
  check('mục tiêu chưa xếp tuần: thuTuLoTrinh = null', chuaXepBai && chuaXepBai.thuTuLoTrinh === null, chuaXepBai);
  check('bài thường: laMucTieu false, maMucTieu rỗng, thuTuLoTrinh null',
    (d.baiHoc || []).filter(b => !b.laMucTieu).every(b => b.maMucTieu === '' && b.thuTuLoTrinh === null));
  const be45 = (d.danhSach || []).find(x => x.lua === '4-5');
  const be34 = (d.danhSach || []).find(x => x.lua === '3-4');
  check('bé 4–5 tuổi thấy mục tiêu EY2; bé 3–4 tuổi không',
    be45 && be34 && mtM.every(b => b.luaApDung.includes(be45.lua)) && mtM.every(b => !b.luaApDung.includes(be34.lua)),
    (d.danhSach || []).map(x => x.lua));
  const ltKe = (d.loTrinh || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan') || {};
  check('khoá loTrinh của màn lập: làn Maths 4–5 có 30 tuần, mỗi tuần nhãn + mã bài',
    (ltKe.tuan || []).length === 30 && ltKe.tuan[0].nhan === 'Block 1 · Tuần 1' && ltKe.tuan[0].ids.length === 2
      && ltKe.tuan[0].ids.every(id => mtM.some(b => b.id === id)), ltKe);
  const camMoi = mtM.slice(0, 2).map(b => ({ baiHocId: b.id, nhan: 'hoc-moi' }));
  const ke45 = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: be45.studentId, muc: [], baiHoc: camMoi }] } });
  const doc45 = ((await nhom()).danhSach || []).find(x => x.studentId === be45.studentId)?.ke?.baiHoc || [];
  check('tích 2 mục tiêu cho bé 4–5 → 200, đọc lại ra đúng câu mục tiêu',
    ke45.status === 200 && camMoi.every(c => doc45.some(b => b.baiHocId === c.baiHocId && b.ten === mtM.find(m => m.id === c.baiHocId).ten)), doc45);

  const truocLai = demBon();
  const xemLai = await nap({ tep: haiTep });
  check('nạp lại cùng tệp — xem trước: 0 tuần mới, 0 mục tiêu mới, 0 liên kết mới',
    xemLai.status === 200 && xemLai.data.tep.every(t => t.soTuanMoi === 0 && t.soMucTieuMoi === 0 && t.soLienKetMoi === 0), xemLai.data?.tep);
  const luuLai = await nap({ tep: haiTep, luu: true });
  check('nạp lại cùng tệp — lưu: 200, mọi số mới = 0',
    luuLai.status === 200 && luuLai.data.soTuanMoi === 0 && luuLai.data.soMucTieuMoi === 0 && luuLai.data.soLienKetMoi === 0, luuLai.data);
  check('đếm dòng kho bài và ba bảng lộ trình không đổi', demBon() === truocLai, [truocLai, demBon()]);

  console.log('\n[C] Bỏ hết cái hiện tại = ẩn, đúng một lần');
  const khoSau = await kho();
  check('"Colours" bị ẨN (active = 0), không xoá', khoSau.find(b => b.id === colours.id)?.active === false);
  check('mọi bài Cambridge không phải mục tiêu đều đã ẩn',
    khoSau.filter(b => b.gocLinhVuc === 'cambridge' && !b.laMucTieu).every(b => !b.active));
  const ke3 = ((await nhom()).danhSach || []).find(x => x.studentId === 's3')?.ke?.baiHoc || [];
  check('kế hoạch cũ vẫn ra đúng tên "Colours"', ke3.some(b => b.baiHocId === colours.id && b.ten === 'Colours'), ke3);
  check('dấu "cam-lo-trinh-an-cu" ghi đúng một dòng',
    dem("SELECT COUNT(*) AS n FROM kehoachbe_dot_nap WHERE dot = 'cam-lo-trinh-an-cu'") === 1);
  const themBai = await req('POST', '/api/kehoachbe/bai-hoc', { cookie: QL,
    body: { gocLinhVuc: 'cambridge', linhVucCon: 'cam-toan', ten: 'Bài văn phòng thêm sau Đ275', lua: ['4-5'] } });
  const xemSau = await nap({ tep: haiTep });
  check('lần nạp sau: không còn đề xuất ẩn (seAn rỗng, daAnCu)',
    xemSau.status === 200 && (xemSau.data.seAn || []).length === 0 && xemSau.data.daAnCu === true, xemSau.data);
  await nap({ tep: haiTep, luu: true, anCu: true });
  check('bài văn phòng thêm sau khi đã ẩn một lần: không bị lần nạp sau ẩn',
    (await kho()).find(b => b.id === themBai.data?.baiHoc?.id)?.active === true, themBai.data);

  const tepKho = (hang) => du(xlsx.ghi([{ ten: 'Bài học', dongTieuDe: true,
    hang: [['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu'], ...hang] }]));
  const napKho = (body) => req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: QL, body });
  const tepMathsKho = tepKho([['Cambridge', 'Maths', '4–5 tuổi', 'Counting Đ275', '']]);
  const xemKho = await napKho({ tep: tepMathsKho });
  const idMuc = new Set(mtM.map(b => b.id));
  check('nạp tệp kho bài Cambridge / Maths 4–5: danh sách sẽ ẩn KHÔNG có mục tiêu lộ trình',
    xemKho.status === 200 && !(xemKho.data.seAn || []).some(b => idMuc.has(b.id))
      && (xemKho.data.seAn || []).some(b => b.ten === 'Bài văn phòng thêm sau Đ275'), xemKho.data?.seAn);
  const luuKho = await napKho({ tep: tepMathsKho, luu: true, anCu: true });
  const khoKho = await kho();
  check('lưu kèm "ẩn bài cũ": mục tiêu Maths vẫn đang dùng, bài thường của môn bị ẩn',
    luuKho.status === 200 && mtM.every(m => khoKho.find(b => b.id === m.id)?.active === true)
      && khoKho.find(b => b.id === themBai.data?.baiHoc?.id)?.active === false, luuKho.data);
  const muc0 = mtM[0];
  const suaMuc = await req('PUT', `/api/kehoachbe/bai-hoc/${muc0.id}`, { cookie: QL, body: { ten: 'Đổi tên lén', lua: ['3-4'] } });
  const sauSua = (await kho()).find(b => b.id === muc0.id) || {};
  check('PUT /bai-hoc/:id với mục tiêu lộ trình → 400 tiếng Việt, tên và lứa giữ nguyên',
    suaMuc.status === 400 && /Lộ trình tuần/.test(suaMuc.data.error) && sauSua.ten === muc0.ten && sauSua.lua.join(',') === '4-5', suaMuc.data);
  const suaThuong = await req('PUT', `/api/kehoachbe/bai-hoc/${themBai.data?.baiHoc?.id}`, { cookie: QL, body: { ten: 'Bài văn phòng (sửa)' } });
  check('đối chứng: sửa bài thường vẫn 200', suaThuong.status === 200, suaThuong.data);
  const nhamNut = await napKho({ tep: du(tepMaths()) });
  check('tệp lộ trình đưa nhầm vào nút "Tải danh sách bài" → 400 chỉ đúng nút',
    nhamNut.status === 400 && /Nạp lộ trình Cambridge/.test(nhamNut.data.error), nhamNut.data);

  console.log('\n[D] Tệp sai → 400 tiếng Việt, không ghi gì; phân quyền');
  const truocLoi = demBon();
  const motTep = (ten, buf) => nap({ tep: [{ ten, du: du(buf) }], luu: true });
  const sai = [
    ['tệp mẫu kho bài', await motTep('Danh-sach-bai-hoc.xlsx', xlsx.ghi([{ ten: 'Bài học', hang: [['Lĩnh vực', 'Môn / lĩnh vực con', 'Lứa tuổi', 'Tên bài', 'Mô tả / mục tiêu']] }])),
      /không phải lộ trình Cambridge theo tuần/],
    ['thiếu cột Loại', await motTep('EY2_Maths.xlsx', xlsx.ghi([{ ten: 'Kế hoạch theo tuần', hang: [COT_NHOM.slice(0, 7), ['Block 1', 'Tuần 1', '1', 'N', 'C', '2Mn.01', 'x']] }])),
      /Loại/],
    ['EARLY YEARS 4', await motTep('Maths.xlsx', tepMaths({ ey: 4 })), /Early Years 4/],
    ['tiêu đề EY2, tên tệp EY3', await motTep('EY3_Maths_Ke_hoach.xlsx', tepMaths({ ey: 2 })), /EARLY YEARS 2 nhưng tên tệp là EY3/],
    ['không phải tệp Excel', await nap({ tep: [{ ten: 'anh.xlsx', du: `data:application/octet-stream;base64,${Buffer.from('không phải excel').toString('base64')}` }], luu: true }),
      /Không đọc được tệp "anh\.xlsx"/],
  ];
  for (const [ten, r, chu] of sai) {
    check(`${ten} → 400, lời báo tiếng Việt`, r.status === 400 && chu.test(r.data.error) && /Chưa lưu gì/.test(r.data.error), r.data);
  }
  const hai = [{ ten: 'EY3_Maths_a.xlsx', du: du(tepMaths({ ey: 3 })) }, { ten: 'EY3_Maths_b.xlsx', du: du(tepMaths({ ey: 3 })) }];
  const xemHai = await nap({ tep: hai });
  check('hai tệp cùng lứa, cùng môn — xem trước: tệp đầu lành, tệp sau báo trùng',
    xemHai.status === 200 && !xemHai.data.tep[0].loi && /mỗi môn của mỗi lứa chỉ chọn một tệp/.test(xemHai.data.tep[1].loi || ''), xemHai.data?.tep);
  const luuHai = await nap({ tep: hai, luu: true });
  check('hai tệp cùng làn — lưu → 400, cả lô không lưu', luuHai.status === 400 && /Chưa lưu gì/.test(luuHai.data.error), luuHai.data);
  const dai = await nap({ tep: [{ ten: 'EY3_Maths.xlsx', du: du(tepMaths({ ey: 3, cauDai: true })) }] });
  const chanDai = (dai.data?.tep?.[0]?.canhBao || []).filter(c => c.chan);
  check('learning statement quá 600 ký tự — xem trước chặn đúng hàng', dai.status === 200 && chanDai.length === 2 && /600/.test(chanDai[0].loi), dai.data?.tep);
  const luuDai = await nap({ tep: [{ ten: 'EY3_Maths.xlsx', du: du(tepMaths({ ey: 3, cauDai: true })) }], luu: true });
  check('tệp còn hàng bị chặn — lưu → 400', luuDai.status === 400 && /còn chỗ cần sửa/.test(luuDai.data.error), luuDai.data);
  const khongTep = await nap({ tep: 'abc' });
  check('thân không có danh sách tệp → 400', khongTep.status === 400 && /Chưa nhận được tệp/.test(khongTep.data.error), khongTep.data);
  const quaNhieu = await nap({ tep: Array.from({ length: 13 }, () => haiTep[0]) });
  check('quá 12 tệp một lần → 400', quaNhieu.status === 400 && /12 tệp/.test(quaNhieu.data.error), quaNhieu.data);
  check('sau mọi lần lỗi: kho bài và ba bảng lộ trình không đổi', demBon() === truocLoi, [truocLoi, demBon()]);

  const coNap = await nap({ tep: haiTep, luu: true }, GV);
  check('cô nạp lộ trình → 403', coNap.status === 403, coNap.status);
  const phNap = await nap({ tep: haiTep }, PH);
  check('phụ huynh nạp lộ trình → 403', phNap.status === 403, phNap.status);
  const coDoc = await req('GET', '/api/kehoachbe/lo-trinh', { cookie: GV });
  check('cô đọc lộ trình → 200 (để lập kế hoạch)', coDoc.status === 200 && (coDoc.data.lan || []).length === 9, coDoc.status);
  const phDoc = await req('GET', '/api/kehoachbe/lo-trinh', { cookie: PH });
  check('phụ huynh đọc lộ trình → 403', phDoc.status === 403, phDoc.status);
  const nk = csdl(DIR, c => c.prepare("SELECT detail FROM audit_log WHERE action = 'kehoachbe-nap-lo-trinh'").all());
  check('nhật ký thao tác: một dòng cho mỗi lần lưu thành công (3 lần)', nk.length === 3 && /"soMucTieuMoi":11/.test(nk[0].detail), nk);
} finally {
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
