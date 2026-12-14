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
//   [D] Tệp sai → 400 tiếng Việt, không ghi gì; hai tệp khác môn chung một mã
//       → xem trước chặn, lưu 400 cả lô; phân quyền.
//   [E] Bổ sung sau khi nạp: chèn tuần ở mọi vị trí, sửa tên, đổi chỗ, ẩn tuần;
//       thêm mục đã có / gõ mục mới, bỏ mục (nạp lại không bật lại); sửa / ẩn
//       mục tiêu; nhật ký đúng mã; cô và phụ huynh bị chặn.
//   [F] Kế hoạch tháng: phần Cambridge tối đa 120 mục một bé một tháng (chủ dự
//       án 03/12), phần khác vẫn 40; bé nhà trẻ không có Cambridge; môn cơ sở
//       tắt thì làn đó vắng.
//
// Từ Đ277 (chủ dự án 06/12, "3 chặn") bé thuộc lứa đã nạp lộ trình lập
// Cambridge theo block — kế hoạch tháng không nhận mục tiêu Cambridge MỚI cho
// bé đó (bài canh riêng: test/ke-hoach-thang-chan-cambridge.test.mjs). Nên ở
// [B] tích mục tiêu cho bé 4–5 nay phải 400, và trần 120 ở [F] thử trên bé
// 5–6 tuổi — lứa chưa nạp lộ trình, vẫn lập Cambridge theo tháng như cũ.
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
  check('nhãn loại như tệp gốc (Focus / Ongoing / Partial — Đ276), lứa và môn của lộ trình',
    (lt.loai || []).map(x => x.ten).join('|') === 'Focus|Ongoing|Partial'
      && (lt.lua || []).map(x => x.ma).join(',') === '3-4,4-5,5-6' && (lt.mon || []).length === 3 && lt.daAnCu === true, lt.loai);
  // Đ276: mỗi block thêm 2 tuần củng cố ở cuối → 30 + 12 = 42 tuần.
  check('Maths 4–5: 42 tuần (30 tuần tệp theo đúng thứ tự tuần chung + 2 tuần củng cố cuối mỗi block), tuần đầu "Block 1 · Tuần 1", tuần 8 "Block 2 · Tuần 1"',
    (lanM.tuan || []).length === 42 && lanM.tuan.map(t => t.tuanChung).join(',')
      === Array.from({ length: 6 }, (_, b) => [1, 2, 3, 4, 5].map(t => b * 5 + t).concat(['', ''])).flat().join(',')
      && lanM.tuan[0].nhan === 'Block 1 · Tuần 1' && lanM.tuan[7].nhan === 'Block 2 · Tuần 1'
      && lanM.tuan.every(t => (t.goc ? t.ten === '' && !t.laCungCo : t.laCungCo && /^Củng cố [12]$/.test(t.ten)) && t.active),
    (lanM.tuan || []).slice(0, 8).map(t => t.nhan));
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
  check('khoá loTrinh của màn lập: làn Maths 4–5 có 42 tuần, mỗi tuần nhãn + mã bài',
    (ltKe.tuan || []).length === 42 && ltKe.tuan[0].nhan === 'Block 1 · Tuần 1' && ltKe.tuan[0].ids.length === 2
      && ltKe.tuan[0].ids.every(id => mtM.some(b => b.id === id)), ltKe);
  const camMoi = mtM.slice(0, 2).map(b => ({ baiHocId: b.id, nhan: 'hoc-moi' }));
  const ke45 = await req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: be45.studentId, muc: [], baiHoc: camMoi }] } });
  const doc45 = ((await nhom()).danhSach || []).find(x => x.studentId === be45.studentId)?.ke?.baiHoc || [];
  check('kế hoạch THÁNG tích 2 mục tiêu cho bé 4–5 (lứa đã nạp lộ trình) → 400 "lập theo block", không ghi (Đ277)',
    ke45.status === 400 && /theo block/.test(ke45.data?.error || '') && !camMoi.some(c => doc45.some(b => b.baiHocId === c.baiHocId)), [ke45.data, doc45]);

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
  // Nút nạp chung không nhận hàng Cambridge (Đ288): bài Cambridge nạp ở khối
  // Cambridge (`goc: 'cambridge'`), do hiệu trưởng — QL ở đây là ban giám hiệu.
  const napKho = (body) => req('POST', '/api/kehoachbe/bai-hoc/nap-excel', { cookie: QL, body: { goc: 'cambridge', ...body } });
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
  // Hai tệp KHÁC môn nhưng chung một mã của cùng lứa: mỗi tệp xem riêng đều
  // "mới", còn khi lưu thì tệp sau đụng mã tệp trước vừa ghi — trước đây lưu
  // trả 200 và lặng lẽ bỏ mục của tệp sau.
  const tepEslTrungMa = xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 3 – ESL: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang: [COT_NHOM,
      ['Block 1', 'Tuần 1', '1', 'Listening', 'Sounds', '3CL.ESLc.01', 'Listen to sounds (synthetic)', 'Focus'],
      ['Block 1', 'Tuần 2', '2', 'Listening', 'Sounds', '3Mn.01', 'Count objects in group 1 (synthetic 3)', 'Focus']] },
  ]);
  const khacMon = [{ ten: 'EY3_Maths_Ke_hoach.xlsx', du: du(tepMaths({ ey: 3 })) }, { ten: 'EY3_ESL_Ke_hoach.xlsx', du: du(tepEslTrungMa) }];
  const xemKhacMon = await nap({ tep: khacMon });
  const chanKhacMon = (xemKhacMon.data?.tep?.[1]?.canhBao || []).filter(c => c.chan);
  check('hai tệp khác môn chung mã 3Mn.01 — xem trước: tệp đầu lành, tệp sau bị chặn, lời báo nêu mã và cả hai tệp',
    xemKhacMon.status === 200 && !(xemKhacMon.data.tep[0].canhBao || []).some(c => c.chan) && chanKhacMon.length === 1
      && /3Mn\.01/.test(chanKhacMon[0].loi) && chanKhacMon[0].loi.includes('"EY3_Maths_Ke_hoach.xlsx"')
      && chanKhacMon[0].loi.includes('"EY3_ESL_Ke_hoach.xlsx"'), xemKhacMon.data?.tep);
  const luuKhacMon = await nap({ tep: khacMon, luu: true });
  check('hai tệp khác môn chung mã — lưu → 400 tiếng Việt, cả lô không lưu',
    luuKhacMon.status === 400 && /Chưa lưu gì/.test(luuKhacMon.data.error || ''), luuKhacMon);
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

  // =========================================================================
  // [E] BỔ SUNG SAU KHI NẠP — chèn / sửa / đổi chỗ / ẩn tuần, thêm / bỏ mục
  // =========================================================================
  console.log('\n[E] Bổ sung sau khi nạp: tuần ôn tập, kiểm tra, thêm / bỏ mục tiêu');
  const LT = '/api/kehoachbe/lo-trinh';
  const themTuan = (body, cookie = QL) => req('POST', `${LT}/tuan`, { cookie, body });
  const suaTuan = (id, body, cookie = QL) => req('PUT', `${LT}/tuan/${id}`, { cookie, body });
  const doiCho = (id, huong, cookie = QL) => req('POST', `${LT}/tuan/${id}/doi-cho`, { cookie, body: { huong } });
  const themMuc = (id, body, cookie = QL) => req('POST', `${LT}/tuan/${id}/muc`, { cookie, body });
  const boMuc = (id, baiHocId, cookie = QL) => req('POST', `${LT}/tuan/${id}/bo-muc`, { cookie, body: { baiHocId } });
  const suaMucTieu = (id, body, cookie = QL) => req('PUT', `${LT}/muc-tieu/${id}`, { cookie, body });
  const lanCua = async (lua, con, q = '') => ((await loTrinh(QL, q)).lan || []).find(l => l.lua === lua && l.linhVucCon === con) || { tuan: [], chuaXep: [] };
  const lanToan = () => lanCua('4-5', 'cam-toan');
  const nhanLan = (l) => (l.tuan || []).map(t => t.nhan);
  const MATH = { lua: '4-5', linhVucCon: 'cam-toan' };
  const soNk = (ma) => dem(`SELECT COUNT(*) AS n FROM audit_log WHERE action = '${ma}'`);

  let lanE = await lanToan();
  const tuanGoc = lanE.tuan.slice();
  const onTap = await themTuan({ ...MATH, ten: 'Ôn tập', sau: tuanGoc[4].id });
  check('chèn "Ôn tập" sau Block 1 · Tuần 5 → 200, tuần chèn không có tuần chung',
    onTap.status === 200 && onTap.data.ok && onTap.data.tuan?.nhan === 'Ôn tập' && onTap.data.tuan.goc === false
      && onTap.data.tuan.tuanChung === null && onTap.data.tuan.active === true && (onTap.data.tuan.muc || []).length === 0, onTap.data);
  const idOnTap = onTap.data?.tuan?.id;
  check('trả kèm cả làn: 43 tuần, "Ôn tập" ở vị trí 6',
    onTap.data?.lan?.lua === '4-5' && onTap.data.lan.linhVucCon === 'cam-toan' && onTap.data.lan.tuan.length === 43
      && onTap.data.lan.tuan[5].id === idOnTap && Array.isArray(onTap.data.lan.chuaXep), nhanLan(onTap.data?.lan || {}).slice(0, 8));
  lanE = await lanToan();
  check('GET /lo-trinh: vị trí 6 là "Ôn tập", Block 2 · Tuần 1 dời xuống vị trí 9 (sau 2 tuần củng cố), Block 1 · Tuần 5 giữ vị trí 5',
    lanE.tuan.length === 43 && lanE.tuan[5].id === idOnTap && lanE.tuan[4].nhan === 'Block 1 · Tuần 5'
      && lanE.tuan[8].nhan === 'Block 2 · Tuần 1', nhanLan(lanE).slice(0, 10));
  check('thứ tự trong bảng đánh lại 10, 20, 30… cả làn',
    csdl(DIR, c => c.prepare("SELECT thuTu FROM kehoachbe_lotrinh_tuan WHERE lua = '4-5' AND linhVucCon = 'cam-toan' ORDER BY thuTu").all())
      .map(r => r.thuTu).join(',') === Array.from({ length: 43 }, (_, i) => (i + 1) * 10).join(','));
  const kiemTra = await themTuan({ ...MATH, ten: 'Kiểm tra đầu năm', truoc: tuanGoc[0].id });
  const idKiemTra = kiemTra.data?.tuan?.id;
  lanE = await lanToan();
  check('chèn "Kiểm tra đầu năm" trước tuần đầu → vị trí 1, Block 1 · Tuần 1 thành vị trí 2',
    kiemTra.status === 200 && lanE.tuan[0].id === idKiemTra && lanE.tuan[1].nhan === 'Block 1 · Tuần 1' && lanE.tuan[6].id === idOnTap,
    nhanLan(lanE).slice(0, 8));
  const cuoi = await themTuan({ ...MATH, ten: 'Kiểm tra cuối năm' });
  lanE = await lanToan();
  check('không neo → cuối làn', cuoi.status === 200 && lanE.tuan.length === 45 && lanE.tuan[44].id === cuoi.data?.tuan?.id, nhanLan(lanE).slice(-3));
  const lanKham = await lanCua('3-4', 'cam-kham-pha');
  const loiTuan = [
    ['tên rỗng', await themTuan({ ...MATH, ten: '  ' }), /cần có tên/],
    ['tên quá 80 ký tự', await themTuan({ ...MATH, ten: 'x'.repeat(81) }), /80/],
    ['lứa nhà trẻ', await themTuan({ lua: '0-3', linhVucCon: 'cam-toan', ten: 'Ôn tập' }), /3–4, 4–5 hoặc 5–6/],
    ['môn không phải Cambridge', await themTuan({ lua: '4-5', linhVucCon: 'toan', ten: 'Ôn tập' }), /môn/i],
    ['neo là tuần của làn khác', await themTuan({ ...MATH, ten: 'Ôn tập', sau: lanKham.tuan[0].id }), /không thuộc lộ trình Maths 4–5 tuổi/],
    ['neo không có', await themTuan({ ...MATH, ten: 'Ôn tập', truoc: 'khong-co' }), /không thuộc lộ trình/],
    ['vừa trước vừa sau', await themTuan({ ...MATH, ten: 'Ôn tập', truoc: tuanGoc[0].id, sau: tuanGoc[1].id }), /trước hoặc sau/],
  ];
  for (const [ten, r, chu] of loiTuan) check(`chèn tuần: ${ten} → 400 tiếng Việt`, r.status === 400 && chu.test(r.data?.error || ''), r.data);
  check('sau các lần chèn lỗi: làn vẫn 45 tuần', (await lanToan()).tuan.length === 45);

  const doiTen = await suaTuan(tuanGoc[0].id, { ten: 'Tuần làm quen' });
  check('đổi tên tuần gốc → nhãn theo tên mới', doiTen.status === 200 && doiTen.data.tuan?.nhan === 'Tuần làm quen' && doiTen.data.tuan.goc === true, doiTen.data);
  const veGoc = await suaTuan(tuanGoc[0].id, { ten: '' });
  check('tên tuần gốc về rỗng → nhãn về "Block 1 · Tuần 1"', veGoc.status === 200 && veGoc.data.tuan?.nhan === 'Block 1 · Tuần 1' && veGoc.data.tuan.ten === '', veGoc.data);
  const tenChen = await suaTuan(idOnTap, { ten: 'Ôn tập Block 1' });
  check('đổi tên tuần chèn → 200', tenChen.status === 200 && tenChen.data.tuan?.nhan === 'Ôn tập Block 1', tenChen.data);
  const loiSua = [
    ['tuần chèn đặt tên rỗng', await suaTuan(idOnTap, { ten: '' }), 400, /cần có tên/],
    ['tên quá 80 ký tự', await suaTuan(idOnTap, { ten: 'y'.repeat(81) }), 400, /80/],
    ['không gửi gì để sửa', await suaTuan(idOnTap, {}), 400, /./],
    ['active không phải đúng / sai', await suaTuan(idOnTap, { active: 'khong' }), 400, /./],
    ['tuần không có', await suaTuan('khong-co', { ten: 'A' }), 404, /Không tìm thấy tuần/],
  ];
  for (const [ten, r, ma, chu] of loiSua) check(`sửa tuần: ${ten} → ${ma}`, r.status === ma && chu.test(r.data?.error || ''), r.data);
  check('tuần chèn vẫn giữ tên cũ sau lần sửa lỗi', (await lanToan()).tuan[6].nhan === 'Ôn tập Block 1');

  const truocDoi = nhanLan(await lanToan()).join('|');
  const len0 = await doiCho(idKiemTra, -1);
  const xuongCuoi = await doiCho(cuoi.data?.tuan?.id, 1);
  check('↑ ở tuần đầu / ↓ ở tuần cuối → 200, làn giữ nguyên',
    len0.status === 200 && xuongCuoi.status === 200 && nhanLan(await lanToan()).join('|') === truocDoi
      && nhanLan(len0.data.lan).join('|') === truocDoi, [len0.data, xuongCuoi.status]);
  const len = await doiCho(idOnTap, -1);
  lanE = await lanToan();
  check('↑ "Ôn tập Block 1" → đổi chỗ với Block 1 · Tuần 5 (vị trí 6 ↔ 7)',
    len.status === 200 && lanE.tuan[5].id === idOnTap && lanE.tuan[6].nhan === 'Block 1 · Tuần 5'
      && nhanLan(len.data.lan).join('|') === nhanLan(lanE).join('|'), nhanLan(lanE).slice(0, 8));
  const xuong = await doiCho(idOnTap, 1);
  lanE = await lanToan();
  check('↓ lại → về vị trí 7', xuong.status === 200 && lanE.tuan[6].id === idOnTap && nhanLan(lanE).join('|') === truocDoi, nhanLan(lanE).slice(0, 8));
  const huongSai = await doiCho(idOnTap, 2);
  check('hướng đổi chỗ khác ±1 → 400', huongSai.status === 400 && huongSai.data?.error, huongSai.data);
  check('đổi chỗ tuần không có → 404', (await doiCho('khong-co', 1)).status === 404);

  // Thêm mục: chọn mục tiêu đã có (cùng làn) hoặc gõ mục mới.
  const lt2 = await loTrinh();
  const idMa = (m) => Object.keys(lt2.mucTieu || {}).find(id => lt2.mucTieu[id].ma === m);
  const m01 = idMa('2Mn.01'); const m02 = idMa('2Mn.02');
  const muc1 = await themMuc(idKiemTra, { baiHocId: m01, loai: 'focus' });
  check('thêm mục tiêu đã có của cùng làn vào tuần "Kiểm tra đầu năm" → 200, loại focus, nguồn "them"',
    muc1.status === 200 && muc1.data.tuan?.id === idKiemTra
      && (muc1.data.tuan.muc || []).map(m => `${m.baiHocId}:${m.loai}:${m.nguon}`).join(',') === `${m01}:focus:them`, muc1.data);
  const muc1b = await themMuc(idKiemTra, { baiHocId: m01, loai: 'ongoing' });
  check('thêm lại mục đã có trong tuần → chỉ đổi loại, không nhân đôi',
    muc1b.status === 200 && muc1b.data.tuan.muc.length === 1 && muc1b.data.tuan.muc[0].loai === 'ongoing', muc1b.data);
  const soMucTieuTruoc = dem('SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_muctieu');
  const CAU_MOI = 'Count back from five while tidying up (school review)';
  const go = await themMuc(idOnTap, { ten: `  ${CAU_MOI}  ` });
  const idGo = (go.data?.tuan?.muc || [])[0]?.baiHocId;
  check('gõ mục tiêu mới vào tuần "Ôn tập" → 200, loại trống, nguồn "them"',
    go.status === 200 && go.data.tuan.muc.length === 1 && go.data.tuan.muc[0].loai === '' && go.data.tuan.muc[0].nguon === 'them', go.data);
  const baiGo = (await kho()).find(b => b.id === idGo) || {};
  check('mục gõ mới thành bài kho: góc Cambridge, môn Maths, chỉ lứa 4–5, là mục tiêu không mã',
    baiGo.gocLinhVuc === 'cambridge' && baiGo.linhVucCon === 'cam-toan' && baiGo.lua.join(',') === '4-5' && baiGo.ten === CAU_MOI
      && baiGo.laMucTieu === true && baiGo.maMucTieu === '' && baiGo.active === true, baiGo);
  check('GET /lo-trinh: mục gõ mới nguồn "tu-go"', (await loTrinh()).mucTieu?.[idGo]?.nguon === 'tu-go');
  const goLai = await themMuc(idKiemTra, { ten: CAU_MOI.toUpperCase() });
  check('gõ lại đúng câu đó ở tuần khác → dùng lại mục tiêu, không thêm dòng',
    goLai.status === 200 && goLai.data.tuan.muc.some(m => m.baiHocId === idGo)
      && dem('SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_muctieu') === soMucTieuTruoc + 1, goLai.data);
  const coMa = await themMuc(idOnTap, { ten: 'Compare lengths with hands (school review)', ma: '2Mm.99', loai: 'partial' });
  const idCoMa = (coMa.data?.tuan?.muc || []).find(m => m.baiHocId !== idGo)?.baiHocId;
  check('gõ mục mới có mã → mã lưu theo, loại partial',
    coMa.status === 200 && (await loTrinh()).mucTieu?.[idCoMa]?.ma === '2Mm.99'
      && coMa.data.tuan.muc.find(m => m.baiHocId === idCoMa)?.loai === 'partial', coMa.data);
  const thuong = (await kho()).find(b => b.gocLinhVuc === 'toan' && b.active);
  const loiMuc = [
    ['mục tiêu của làn khác (Let\'s Explore 3–4)', await themMuc(idKiemTra, { baiHocId: lanKham.tuan[0].muc[0].baiHocId }), 400, /môn \/ lứa khác/],
    ['bài thường của kho (không phải mục tiêu)', await themMuc(idKiemTra, { baiHocId: thuong.id }), 400, /./],
    ['loại lạ', await themMuc(idKiemTra, { baiHocId: m01, loai: 'bonus' }), 400, /Focus, Ongoing, Partial/],
    ['không chọn, không gõ', await themMuc(idKiemTra, {}), 400, /./],
    ['câu quá 600 ký tự', await themMuc(idKiemTra, { ten: 'z'.repeat(601) }), 400, /600/],
    ['mã quá 40 ký tự', await themMuc(idKiemTra, { ten: 'Câu hợp lệ', ma: 'm'.repeat(41) }), 400, /40/],
    ['tuần không có', await themMuc('khong-co', { baiHocId: m01 }), 404, /Không tìm thấy tuần/],
  ];
  for (const [ten, r, ma, chu] of loiMuc) check(`thêm mục: ${ten} → ${ma}`, r.status === ma && chu.test(r.data?.error || ''), r.data);

  // Ẩn tuần: biến khỏi kế hoạch tháng; mục chỉ có ở tuần đó rơi vào "Chưa xếp tuần".
  const an = await suaTuan(idOnTap, { active: false });
  check('ẩn tuần "Ôn tập Block 1" → 200, active false', an.status === 200 && an.data.tuan?.active === false, an.data);
  const ltAn = await lanToan();
  check('GET /lo-trinh: tuần ẩn vắng; 2Mm.99 (chỉ ở tuần đó) vào "Chưa xếp tuần", mục gõ mới (còn ở tuần "Kiểm tra") thì không',
    !ltAn.tuan.some(t => t.id === idOnTap) && ltAn.chuaXep.includes(idCoMa) && !ltAn.chuaXep.includes(idGo), ltAn.chuaXep);
  const ltAnTatCa = await lanCua('4-5', 'cam-toan', '?tatCa=1');
  check('GET ?tatCa=1 (quản trị): tuần ẩn vẫn có, active false, giữ chỗ',
    ltAnTatCa.tuan[6]?.id === idOnTap && ltAnTatCa.tuan[6].active === false, nhanLan(ltAnTatCa).slice(0, 8));
  const keAn = await nhom();
  const ltKeAn = (keAn.loTrinh || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan') || { tuan: [] };
  check('GET /api/kehoachbe: tuần ẩn vắng khỏi loTrinh, mục chỉ ở tuần đó không có vị trí lộ trình',
    !ltKeAn.tuan.some(t => t.id === idOnTap) && ltKeAn.tuan.length === 44 && ltKeAn.tuan[0].nhan === 'Kiểm tra đầu năm'
      && (keAn.baiHoc || []).find(b => b.id === idCoMa)?.thuTuLoTrinh === null, ltKeAn.tuan.map(t => t.nhan).slice(0, 8));
  const hien = await suaTuan(idOnTap, { active: true });
  check('hiện lại tuần → về đúng chỗ cũ', hien.status === 200 && (await lanToan()).tuan[6]?.id === idOnTap);

  // Bỏ mục khỏi tuần: chỉ đánh dấu, nạp lại cùng tệp KHÔNG bật lại.
  const tuan1Id = tuanGoc[0].id;
  const bo = await boMuc(tuan1Id, m02);
  check('bỏ 2Mn.02 khỏi Block 1 · Tuần 1 → 200, tuần chỉ còn 2Mn.03',
    bo.status === 200 && bo.data.tuan?.muc.filter(m => m.active !== false).map(m => m.baiHocId).join(',') === idMa('2Mn.03'), bo.data);
  check('liên kết bị bỏ vẫn nằm trong bảng (active = 0), không xoá',
    csdl(DIR, c => c.prepare('SELECT active FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ? AND baiHocId = ?').get(tuan1Id, m02))?.active === 0);
  const napSauBo = await nap({ tep: haiTep, luu: true });
  const t1Sau = (await lanToan()).tuan.find(t => t.id === tuan1Id) || {};
  check('nạp lại cùng tệp sau khi bỏ mục → 0 liên kết mới, 2Mn.02 vẫn không về Block 1 · Tuần 1',
    napSauBo.status === 200 && napSauBo.data.soLienKetMoi === 0 && !(t1Sau.muc || []).some(m => m.baiHocId === m02), [napSauBo.data, t1Sau.muc]);
  check('nạp lại: tuần chèn, tên đã đổi và thứ tự giữ nguyên', nhanLan(await lanToan()).join('|') === truocDoi);
  check('bỏ mục không có trong tuần → 400', (await boMuc(tuan1Id, idGo)).status === 400);
  check('bỏ mục ở tuần không có → 404', (await boMuc('khong-co', m02)).status === 404);
  const batLai = await themMuc(tuan1Id, { baiHocId: m02 });
  check('thêm lại mục đã bỏ → bật lại liên kết cũ, giữ loại của tệp (partial)',
    batLai.status === 200 && batLai.data.tuan.muc.find(m => m.baiHocId === m02)?.loai === 'partial'
      && batLai.data.tuan.muc.find(m => m.baiHocId === m02)?.active !== false, batLai.data);

  // Sửa câu / ẩn một mục tiêu (câu dài hơn trần 120 của bài thường vẫn được).
  const CAU_DAI = 'Count objects reliably up to ten, touching each one once, in play and in daily routines such as setting the table, tidying up toys and lining up for outdoor time with friends (edited).';
  const suaCau = await suaMucTieu(m01, { ten: CAU_DAI });
  check('sửa câu mục tiêu (dài hơn 120 ký tự) → 200, mã giữ nguyên',
    suaCau.status === 200 && suaCau.data.mucTieu?.ten === CAU_DAI && suaCau.data.mucTieu.ma === '2Mn.01' && suaCau.data.mucTieu.active === true
      && (await kho()).find(b => b.id === m01)?.ten === CAU_DAI, suaCau.data);
  const napSauSua = await nap({ tep: haiTep, luu: true });
  check('nạp lại cùng tệp: câu đã sửa được giữ', napSauSua.status === 200 && (await kho()).find(b => b.id === m01)?.ten === CAU_DAI);
  const anMuc = await suaMucTieu(idGo, { active: false });
  const ltAnMuc = await loTrinh();
  const keAnMuc = await nhom();
  check('ẩn mục tiêu → biến khỏi lộ trình và khỏi loTrinh của màn lập, bài kho active = 0',
    anMuc.status === 200 && anMuc.data.mucTieu?.active === false && !ltAnMuc.mucTieu?.[idGo]
      && !((ltAnMuc.lan || []).find(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan')?.tuan || []).some(t => t.muc.some(m => m.baiHocId === idGo))
      && !(keAnMuc.loTrinh || []).some(l => l.tuan.some(t => t.ids.includes(idGo)))
      && (await kho()).find(b => b.id === idGo)?.active === false, anMuc.data);
  const themAn = await themMuc(idKiemTra, { baiHocId: idGo });
  check('thêm mục tiêu đang ẩn vào tuần → 400', themAn.status === 400 && themAn.data?.error, themAn.data);
  check('hiện lại mục tiêu → 200', (await suaMucTieu(idGo, { active: true })).status === 200 && !!(await loTrinh()).mucTieu?.[idGo]);
  const loiMt = [
    ['câu rỗng', await suaMucTieu(m01, { ten: '  ' }), 400],
    ['câu quá 600 ký tự', await suaMucTieu(m01, { ten: 'q'.repeat(601) }), 400],
    ['không gửi gì', await suaMucTieu(m01, {}), 400],
    ['bài thường của kho', await suaMucTieu(thuong.id, { ten: 'Đổi lén' }), 404],
    ['không có', await suaMucTieu('khong-co', { ten: 'A' }), 404],
  ];
  for (const [ten, r, ma] of loiMt) check(`sửa mục tiêu: ${ten} → ${ma}`, r.status === ma && r.data?.error, r.data);
  check('bài thường vẫn giữ tên sau lần sửa lỗi', (await kho()).find(b => b.id === thuong.id)?.ten === thuong.ten);

  // Phân quyền: cô đọc được lộ trình, KHÔNG sửa được; phụ huynh bị chặn.
  const soDongTruoc = demBon();
  const quyen = [
    ['chèn tuần', (c) => themTuan({ ...MATH, ten: 'Lén' }, c)],
    ['sửa tuần', (c) => suaTuan(idOnTap, { ten: 'Lén' }, c)],
    ['đổi chỗ', (c) => doiCho(idOnTap, -1, c)],
    ['thêm mục', (c) => themMuc(idOnTap, { ten: 'Lén' }, c)],
    ['bỏ mục', (c) => boMuc(tuan1Id, m02, c)],
    ['sửa mục tiêu', (c) => suaMucTieu(m01, { ten: 'Lén' }, c)],
  ];
  for (const [ten, goi] of quyen) {
    check(`cô ${ten} → 403`, (await goi(GV)).status === 403);
    check(`phụ huynh ${ten} → 403`, (await goi(PH)).status === 403);
  }
  check('sau các lần bị chặn: không đổi dòng nào, tên tuần giữ nguyên',
    demBon() === soDongTruoc && (await lanToan()).tuan[6]?.nhan === 'Ôn tập Block 1', [soDongTruoc, demBon()]);

  // Nhật ký: mỗi thao tác thành công đúng một dòng, mã đúng; lần lỗi / bị chặn không ghi.
  const nkE = {
    'kehoachbe-them-tuan': 3,
    'kehoachbe-sua-tuan': 5,       // tên gốc, tên gốc về rỗng, tên tuần chèn, ẩn, hiện
    'kehoachbe-doi-cho-tuan': 2,   // ↑ và ↓ thật; ↑ đầu / ↓ cuối không đổi gì
    'kehoachbe-them-muc-tuan': 6,
    'kehoachbe-bo-muc-tuan': 1,
    'kehoachbe-sua-muc-tieu': 3,
  };
  for (const [maNk, n] of Object.entries(nkE)) check(`nhật ký "${maNk}": ${n} dòng`, soNk(maNk) === n, soNk(maNk));

  // =========================================================================
  // [F] KẾ HOẠCH THÁNG — trần bài theo phần chương trình, nhà trẻ, môn tắt
  // =========================================================================
  console.log('\n[F] Kế hoạch tháng: Cambridge tối đa 120 mục, phần khác vẫn 40');
  // Một làn ESL 4–5 có 130 mục tiêu (mỗi tuần ≤ 5) — đủ cho phép thử trần 120.
  const hangEsl = [COT_NHOM];
  for (let i = 0; i < 130; i++) {
    const w = (i % 30) + 1;
    hangEsl.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w), 'Listening', 'Sounds',
      `2CL.ESLx.${i + 1}`, `Listen to sound ${i + 1} (synthetic)`, LOAI[i % 3]]);
  }
  const tepEsl = xlsx.ghi([
    { ten: 'Đọc trước', hang: [['CAMBRIDGE EARLY YEARS 2 – ESL: Kế hoạch học theo tuần']] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang: hangEsl },
  ]);
  const napEsl = await nap({ tep: [{ ten: 'EY2_ESL_Ke_hoach_theo_tuan.xlsx', du: du(tepEsl) }], luu: true });
  check('chuẩn bị: nạp ESL 4–5 có 130 mục tiêu → 200', napEsl.status === 200 && napEsl.data.soMucTieuMoi === 130, napEsl.data);
  const dF = await nhom();
  const esl = (dF.baiHoc || []).filter(b => b.laMucTieu && b.linhVucCon === 'cam-giao-tiep' && b.luaApDung.join(',') === '4-5')
    .sort((a, b) => a.thuTuLoTrinh - b.thuTuLoTrinh);
  check('màn lập thấy 130 mục tiêu ESL của lứa 4–5', esl.length === 130, esl.length);
  const NN = (await login('giaovien.nn', '123456')).cookie;   // cô Cambridge của c1 và c2
  // Bé 5–6 tuổi (s2, nhóm c2): lứa chưa nạp lộ trình nên vẫn lập Cambridge
  // theo tháng (Đ277) — trần 120 thử trên bé này.
  const BE56 = 's2';
  const nhomC2 = async (thang = THANG) => (await req('GET', `/api/kehoachbe?classId=c2&thang=${thang}`, { cookie: NN })).data || {};
  const luaBe56 = (await req('GET', `/api/kehoachbe/block?studentId=${BE56}`, { cookie: QL })).data?.lua;
  check('chuẩn bị: bé s2 học Cambridge lứa 5–6 — lứa chưa nạp lộ trình', luaBe56 === '5-6'
    && !((await nhomC2()).loTrinh || []).some(l => l.lua === '5-6'), luaBe56);
  const luuCam = (soBai, cookie = NN) => req('PUT', '/api/kehoachbe', { cookie, body: { classId: 'c2', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: BE56, muc: [], baiHoc: esl.slice(0, soBai).map(b => ({ baiHocId: b.id, nhan: 'hoc-moi' })) }] } });
  const docCam = async () => (((await nhomC2()).danhSach || []).find(x => x.studentId === BE56)?.ke?.baiHoc || [])
    .filter(b => b.gocLinhVuc === 'cambridge');
  const c60 = await luuCam(60);
  const sau60 = await docCam();
  check('cô Cambridge lưu 60 mục tiêu (hơn 40) cho bé 5–6 → 200, đọc lại đủ 60 câu đúng',
    c60.status === 200 && sau60.length === 60 && esl.slice(0, 60).every(b => sau60.some(x => x.baiHocId === b.id && x.ten === b.ten)), [c60.data, sau60.length]);
  const c120 = await luuCam(120);
  check('đúng 120 mục tiêu → 200', c120.status === 200 && (await docCam()).length === 120, c120.data);
  const c121 = await luuCam(121);
  check('121 mục tiêu → 400 "tối đa 120 bài Cambridge", kế hoạch giữ 120',
    c121.status === 400 && /tối đa 120 bài Cambridge/.test(c121.data?.error || '') && (await docCam()).length === 120, c121.data);
  const caNhom121 = await req('POST', '/api/kehoachbe/dat-ca-nhom', { cookie: NN, body: { classId: 'c2', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    muc: [], baiHoc: esl.slice(0, 121).map(b => ({ baiHocId: b.id, nhan: 'hoc-moi' })) } });
  check('đặt cả nhóm 121 mục tiêu Cambridge → 400 cùng trần 120', caNhom121.status === 400 && /120/.test(caNhom121.data?.error || ''), caNhom121.data);
  const [nam, thg] = THANG.split('-').map(Number);
  const THANG_SAU = thg === 12 ? `${nam + 1}-01` : `${nam}-${String(thg + 1).padStart(2, '0')}`;
  const chep = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: NN, body: { classId: 'c2', thang: THANG_SAU, chuongTrinh: 'nuoc-ngoai' } });
  const sauChep = (((await nhomC2(THANG_SAU)).danhSach || [])
    .find(x => x.studentId === BE56)?.ke?.baiHoc || []).filter(b => b.gocLinhVuc === 'cambridge');
  check('chép tháng trước sang tháng sau: đủ 120 mục tiêu Cambridge (không bị cắt còn 40)',
    chep.status === 200 && sauChep.length === 120, [chep.data, sauChep.length]);

  // Phần khác giữ trần 40.
  const gocCN = new Set((((await req('GET', '/api/kehoachbe/bai-hoc', { cookie: QL })).data || {}).gocLinhVuc || [])
    .filter(g => g.chuongTrinh === 'chu-nhiem').map(g => g.ma));
  let baiCN = (await kho()).filter(b => gocCN.has(b.gocLinhVuc) && b.active);
  for (let i = baiCN.length; i < 41; i++) {
    const r = await req('POST', '/api/kehoachbe/bai-hoc', { cookie: QL, body: { gocLinhVuc: 'toan', ten: `Bài Toán thêm cho phép thử trần ${i + 1}` } });
    if (r.status !== 200) { check('chuẩn bị: thêm bài Toán', false, r.data); break; }
  }
  baiCN = (await kho()).filter(b => gocCN.has(b.gocLinhVuc) && b.active);
  const luuCN = (soBai) => req('PUT', '/api/kehoachbe', { cookie: QL, body: { classId: 'c1', thang: THANG, chuongTrinh: 'chu-nhiem',
    danhSach: [{ studentId: be45.studentId, muc: [], baiHoc: baiCN.slice(0, soBai).map(b => ({ baiHocId: b.id, nhan: 'hoc-moi' })) }] } });
  check('chuẩn bị: kho có ít nhất 41 bài của phần cô phụ trách', baiCN.length >= 41, baiCN.length);
  const cn40 = await luuCN(40);
  check('phần cô phụ trách: 40 bài → 200', cn40.status === 200, cn40.data);
  const cn41 = await luuCN(41);
  check('phần cô phụ trách: 41 bài → 400 "Mỗi bé tối đa 40 bài một tháng" (trần cũ giữ nguyên)',
    cn41.status === 400 && cn41.data?.error === 'Mỗi bé tối đa 40 bài một tháng', cn41.data);

  // Bé nhà trẻ không có Cambridge — mục tiêu lộ trình cũng vậy.
  const nhaTre = await req('PUT', '/api/kehoachbe', { cookie: NN, body: { classId: 'c4', thang: THANG, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: 's10', muc: [], baiHoc: [{ baiHocId: esl[0].id, nhan: 'hoc-moi' }] }] } });
  check('cô Cambridge tích mục tiêu cho bé nhà trẻ (34 tháng) → 400 "Nhóm nhà trẻ không học phần Cambridge"',
    nhaTre.status === 400 && /Nhóm nhà trẻ không học phần Cambridge/.test(nhaTre.data?.error || ''), nhaTre.data);

  // Môn cơ sở đang tắt: làn đó vắng khỏi loTrinh của màn lập.
  const tatToan = await req('PUT', '/api/kehoachbe/mon-co-so', { cookie: QL, body: { campusId: 'cs1', linhVucCon: 'cam-toan', tat: true } });
  const keTat = await nhom(NN);
  check('cơ sở 1 tắt Maths → loTrinh của nhóm c1 không còn làn Maths, ESL vẫn còn',
    tatToan.status === 200 && !(keTat.loTrinh || []).some(l => l.linhVucCon === 'cam-toan')
      && (keTat.loTrinh || []).some(l => l.lua === '4-5' && l.linhVucCon === 'cam-giao-tiep'), (keTat.loTrinh || []).map(l => `${l.lua}|${l.linhVucCon}`));
  await req('PUT', '/api/kehoachbe/mon-co-so', { cookie: QL, body: { campusId: 'cs1', linhVucCon: 'cam-toan', tat: false } });
  check('bật lại Maths → làn Maths về', ((await nhom(NN)).loTrinh || []).some(l => l.lua === '4-5' && l.linhVucCon === 'cam-toan'));
} finally {
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
