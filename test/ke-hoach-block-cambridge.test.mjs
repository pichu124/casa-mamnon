// Bài canh KẾ HOẠCH CAMBRIDGE THEO BLOCK (Đ276).
//
// Chạy bằng:  node test/ke-hoach-block-cambridge.test.mjs
//
// Chủ dự án (04/12): nhãn loại "Như tệp gốc" — Focus / Ongoing / Partial; "mỗi
// block có thêm 2 tuần để cô giúp các bạn hoàn thiện, củng cố kỹ năng"; trần
// 120 mục tiêu nay áp cho MỘT block. Tệp thật là chữ của Cambridge — KHÔNG nằm
// trong kho mã; bài này dựng tệp tổng hợp cùng bố cục bằng `xlsx.ghi`, câu
// tiếng Anh tự đặt.
//
//   [A] Lộ trình theo block:
//       - làn đã nạp kiểu Đ275 (chưa có tuần củng cố) → khởi động + GET
//         /lo-trinh thêm 2 tuần củng cố cuối mỗi block, đúng MỘT lần (dấu
//         `cam-cung-co-0412`); tuần chèn đời Đ275 (không có block) nhận block
//         của tuần đứng trước / sau, dòng cũ không bị sửa;
//       - nạp tệp 30 tuần → làn 42 tuần, "Block b · Tuần 5" liền sau là "Củng
//         cố 1", "Củng cố 2"; nạp lại không nhân đôi; tuần củng cố đã ẩn / đổi
//         tên không sống lại; nạp dần (3 tuần rồi 10 tuần) vẫn đúng chỗ;
//       - nhãn loại Focus / Ongoing / Partial; mục "Chưa xếp tuần" xếp vào tuần
//         củng cố thì rời "Chưa xếp tuần";
//       - tuần chèn thuộc block của tuần neo; đổi chỗ qua ranh block: tuần chèn
//         đổi block, tuần từ tệp giữ block;
//       - trần 120 mục tiêu khác nhau (cả ba môn) cho một block: thêm mục, hiện
//         lại tuần, đổi chỗ qua ranh, hiện lại mục tiêu → 400 tiếng Việt khi vượt.
//
//   [B] Lịch block: nhóm chưa đặt → `lich: null`; cô Montessori không đặt
//       được, cô Cambridge / quản lý đặt được; Block k = ngày đầu + (k−1)·49
//       ngày; ngày sai, 3 tuần, nhóm nhà trẻ → 400; quản lý cơ sở khác → 403;
//       lịch riêng "Block 4 từ ngày X"; lứa riêng chỉ quản lý chọn; bé nhà trẻ
//       `khongHoc`, bé thiếu ngày sinh `chuaRoLua`.
//   [C] Kế hoạch block của bé: tập mục tiêu ĐÚNG BẰNG liên kết đang dùng của
//       các tuần thuộc block trong ba làn của lứa (có mã, không có mục chưa xếp
//       tuần, môn cơ sở tắt thì vắng); lưu / gửi / khoá / rút / gửi lại / duyệt;
//       người gửi không tự duyệt; duyệt chụp bản; xếp thêm mục vào block chưa
//       qua thì vào bản đã duyệt, block đã qua thì không; bỏ mục khỏi lộ trình
//       thì bản đã duyệt vẫn giữ (nháp thì không); mở lại + duyệt lại tắt mục
//       đã bỏ chưa có nhìn lại.
//   [D] Nhìn lại cuối block: mức lạ → 400; "Chưa quan sát thấy" không cần việc
//       làm tiếp; nhận định mà không có việc làm tiếp → 400 (QUY TẮC 5); mục
//       ngoài kế hoạch → 400; bé dừng hồ sơ → 403; phụ huynh và cô nhóm khác
//       → 403.
//   [E] Không đường nào, không trường nào bỏ được mục tiêu; mã mới không ghi
//       vào bảng của kế hoạch tháng.
//   [F] Kế hoạch tháng phần Cambridge (app cũ): bản đã lập trước vẫn lưu / đọc /
//       gửi duyệt như trước; thêm mục Cambridge mới → 400 (Đ277).
//   [G] Huy hiệu quản lý / cô; tin gia đình đúng MỘT lần qua hai lần duyệt;
//       mọi thao tác có dòng nhật ký đúng mã.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC, khoaVaoCoSo, HOM_NAY,
} from './_chung.mjs';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const xlsx = require(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 47200);

// --------------------------------------------------------------- TỆP TỔNG HỢP
const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const LOAI = ['Focus', 'Ongoing', 'Partial'];
const TEN_MON = { Maths: 'Mathematics', ESL: 'ESL', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;

// `tuan`: [[tuanChung, [[mã, câu], …]], …]; `chua`: mục "Chưa có hoạt động".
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

// Maths EY2: 30 tuần, 6 mục tiêu xoay vòng, mỗi tuần hai mục.
const MATHS_45 = tep(2, 'Maths', tuanDen(30, w => [w % 6, (w + 1) % 6]
  .map(i => [`2Mn.0${i + 1}`, `Sort shapes into family ${i + 1} (made up)`])));
// Let's Explore EY1: mục tiêu theo tuần + hai mục "Chưa có hoạt động".
const KP_MUC = (w) => [[`1KX.${w}`, `Notice how plant ${w} changes (made up)`]];
const KP_CHUA = [['1KX.90', 'Wonder about rain clouds (made up)'], ['1KX.91', 'Wonder about shadows (made up)']];

function csdl(dir, viec) {
  const c = new Database(path.join(dir, 'school.db'));
  try { return viec(c); } finally { c.close(); }
}
async function vaoQuanTri(req, login, u, m) {
  const d = await login(u, m);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login(u, 'quantri2026')).cookie;
}

const DIR = thuMucTam('ke-hoach-block-cambridge');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'blk276_ht');
const dem = (sql, ...p) => csdl(DIR, c => c.prepare(sql).get(...p).n);

// Lần chạy đầu chỉ để máy chủ dựng bảng — không gọi đường nào của lộ trình.
let sv = await dungMayChu({ port: CONG, dir: DIR });
await sv.dungHan();

// Làn ESL 5–6 kiểu Đ275: 10 tuần từ tệp (Block 1–2), một tuần chèn đầu làn và
// một tuần chèn sau Block 1 · Tuần 5 — cả hai `soBlock` NULL, chưa có tuần
// củng cố, chưa có dấu chạy-một-lần.
const LUC_CU = '2026-11-20T08:00:00.000Z';
const LAN_CU = [
  { id: 'khlt_cu_kt', ten: 'Kiểm tra đầu năm', soBlock: null, soTuan: null, tuanChung: null },
  ...[1, 2, 3, 4, 5].map(t => ({ id: `khlt_cu_${t}`, ten: '', soBlock: 1, soTuan: t, tuanChung: t })),
  { id: 'khlt_cu_ot', ten: 'Ôn tập', soBlock: null, soTuan: null, tuanChung: null },
  ...[1, 2, 3, 4, 5].map(t => ({ id: `khlt_cu_${5 + t}`, ten: '', soBlock: 2, soTuan: t, tuanChung: 5 + t })),
];
csdl(DIR, c => {
  const them = c.prepare(`INSERT INTO kehoachbe_lotrinh_tuan (id, lua, linhVucCon, thuTu, ten, soBlock, soTuan, tuanChung, active, nguoiTao, taoLuc, capNhatLuc)
                          VALUES (?, '5-6', 'cam-giao-tiep', ?, ?, ?, ?, ?, 1, NULL, ?, ?)`);
  LAN_CU.forEach((t, i) => them.run(t.id, (i + 1) * 10, t.ten, t.soBlock, t.soTuan, t.tuanChung, LUC_CU, LUC_CU));
});
const soDau = () => dem("SELECT COUNT(*) AS n FROM kehoachbe_dot_nap WHERE dot = 'cam-cung-co-0412'");
check('chuẩn bị: làn kiểu Đ275 có 12 tuần, chưa có dòng khoá củng cố, chưa có dấu',
  dem("SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_tuan WHERE lua = '5-6'") === 12
    && dem('SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_cung_co') === 0 && soDau() === 0);

// Cho phần [B]–[G]: thêm một quản lý (duyệt bản quản lý kia gửi) và một quản lý
// khoá ở cơ sở 2; bật Hành trình (gia đình đọc kế hoạch ở đó — có Hành trình
// mới có tin báo); bé s6 thiếu ngày sinh.
const mk2 = taoQuanTri(DIR, 'Quản Lý Hai', 'blk276_ql2');
const mk3 = taoQuanTri(DIR, 'Quản Lý Cơ Sở Hai', 'blk276_cs2');
khoaVaoCoSo(DIR, 'blk276_cs2', 'cs2');
batPhanHe(DIR, ['hanhtrinh']);
csdl(DIR, c => c.prepare("UPDATE students SET dob = '' WHERE id = 's6'").run());

sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = await vaoQuanTri(req, login, 'blk276_ht', mk);
  const LT = '/api/kehoachbe/lo-trinh';
  const nap = (tep) => req('POST', `${LT}/nap-excel`, { cookie: QL, body: { tep, luu: true } });
  const loTrinh = async (q = '?tatCa=1') => (await req('GET', `${LT}${q}`, { cookie: QL })).data || {};
  const lanCua = async (lua, con, q) => ((await loTrinh(q)).lan || []).find(l => l.lua === lua && l.linhVucCon === con) || { tuan: [], chuaXep: [] };
  const nhan = (l) => l.tuan.map(t => t.nhan);
  const blk = (l) => l.tuan.map(t => t.soBlockHieuLuc);
  const themTuan = (body) => req('POST', `${LT}/tuan`, { cookie: QL, body });
  const suaTuan = (id, body) => req('PUT', `${LT}/tuan/${id}`, { cookie: QL, body });
  const doiCho = (id, huong) => req('POST', `${LT}/tuan/${id}/doi-cho`, { cookie: QL, body: { huong } });
  const themMuc = (id, body) => req('POST', `${LT}/tuan/${id}/muc`, { cookie: QL, body });
  const soKhoa = (lua, con) => dem('SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_cung_co WHERE lua = ? AND linhVucCon = ?', lua, con);
  const soBlockCot = (id) => csdl(DIR, c => c.prepare('SELECT soBlock FROM kehoachbe_lotrinh_tuan WHERE id = ?').get(id)?.soBlock);

  // =========================================================================
  console.log('\n[A1] Làn đã nạp kiểu Đ275 → tuần củng cố đúng một lần');
  const NHAN_CU = ['Kiểm tra đầu năm', 'Block 1 · Tuần 1', 'Block 1 · Tuần 2', 'Block 1 · Tuần 3', 'Block 1 · Tuần 4',
    'Block 1 · Tuần 5', 'Ôn tập', 'Củng cố 1', 'Củng cố 2', 'Block 2 · Tuần 1', 'Block 2 · Tuần 2', 'Block 2 · Tuần 3',
    'Block 2 · Tuần 4', 'Block 2 · Tuần 5', 'Củng cố 1', 'Củng cố 2'];
  let lanCu = await lanCua('5-6', 'cam-giao-tiep');
  check('GET /lo-trinh: làn cũ thêm "Củng cố 1", "Củng cố 2" cuối mỗi block (sau cả tuần "Ôn tập" của Block 1)',
    nhan(lanCu).join('|') === NHAN_CU.join('|'), nhan(lanCu));
  check('block hiệu lực: tuần chèn đầu làn → Block 1 (tuần sau), "Ôn tập" → Block 1 (tuần trước), củng cố đúng block',
    blk(lanCu).join(',') === '1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2', blk(lanCu));
  check('laCungCo chỉ đúng ở 4 tuần củng cố; tuần củng cố không có tuần chung, không phải tuần gốc',
    lanCu.tuan.filter(t => t.laCungCo).map(t => t.nhan).join('|') === 'Củng cố 1|Củng cố 2|Củng cố 1|Củng cố 2'
      && lanCu.tuan.filter(t => t.laCungCo).every(t => t.tuanChung === null && t.goc === false && t.soBlock === t.soBlockHieuLuc));
  check('dòng cũ không bị sửa: hai tuần chèn đời Đ275 vẫn soBlock NULL, capNhatLuc giữ nguyên',
    soBlockCot('khlt_cu_kt') === null && soBlockCot('khlt_cu_ot') === null
      && dem("SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_tuan WHERE id LIKE 'khlt_cu_%' AND capNhatLuc = ?", LUC_CU) === 12);
  check('bảng khoá có 4 dòng cho làn (2 block × 2), dấu "cam-cung-co-0412" ghi đúng một dòng',
    soKhoa('5-6', 'cam-giao-tiep') === 4 && soDau() === 1, [soKhoa('5-6', 'cam-giao-tiep'), soDau()]);
  await sv.khoiDongLai();
  lanCu = await lanCua('5-6', 'cam-giao-tiep');
  const ke0 = (await req('GET', '/api/kehoachbe?classId=c1', { cookie: QL })).data || {};
  check('khởi động lại + GET /lo-trinh và GET /api/kehoachbe: không thêm tuần, không thêm dấu',
    lanCu.tuan.length === 16 && soKhoa('5-6', 'cam-giao-tiep') === 4 && soDau() === 1
      && dem("SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_tuan WHERE lua = '5-6'") === 16, lanCu.tuan.length);
  const keCu = (ke0.loTrinh || []).find(l => l.lua === '5-6' && l.linhVucCon === 'cam-giao-tiep') || { tuan: [] };
  check('khoá loTrinh của màn lập kèm soBlockHieuLuc và laCungCo',
    keCu.tuan.length === 16 && keCu.tuan.map(t => t.soBlockHieuLuc).join(',') === blk(lanCu).join(',')
      && keCu.tuan.filter(t => t.laCungCo).length === 4, keCu.tuan.slice(5, 9));

  // =========================================================================
  console.log('\n[A2] Nạp tệp 30 tuần → 42 tuần; nạp lại không nhân đôi');
  const r1 = await nap([MATHS_45]);
  check('nạp Maths 4–5 (30 tuần) → 200, số tuần mới của tệp vẫn là 30', r1.status === 200 && r1.data.soTuanMoi === 30, r1.data);
  let lanM = await lanCua('4-5', 'cam-toan');
  check('làn Maths 4–5: 42 tuần', lanM.tuan.length === 42, lanM.tuan.length);
  const dungCho = [1, 2, 3, 4, 5, 6].every(b => {
    const i = lanM.tuan.findIndex(t => t.nhan === `Block ${b} · Tuần 5`);
    const [c1, c2] = [lanM.tuan[i + 1], lanM.tuan[i + 2]];
    return i >= 0 && c1 && c2 && c1.nhan === 'Củng cố 1' && c2.nhan === 'Củng cố 2'
      && c1.soBlockHieuLuc === b && c2.soBlockHieuLuc === b && c1.laCungCo && c2.laCungCo && (c1.muc || []).length === 0;
  });
  check('mỗi block: "Block b · Tuần 5" liền sau là "Củng cố 1", "Củng cố 2" (block b, laCungCo, chưa có mục)', dungCho, nhan(lanM).slice(0, 9));
  check('tuần từ tệp: soBlockHieuLuc = soBlock của tệp, laCungCo false',
    lanM.tuan.filter(t => t.goc).every(t => t.soBlockHieuLuc === t.soBlock && t.laCungCo === false));
  check('bảng khoá: 12 dòng cho làn Maths 4–5', soKhoa('4-5', 'cam-toan') === 12);
  const lt = await loTrinh('');
  check('GET /lo-trinh: nhãn loại Focus | Ongoing | Partial', (lt.loai || []).map(x => x.ten).join('|') === 'Focus|Ongoing|Partial', lt.loai);

  const cc1b1 = lanM.tuan[5];
  const cc2b2 = lanM.tuan[13];
  check('đối chứng: vị trí 6 là Củng cố 1 Block 1, vị trí 14 là Củng cố 2 Block 2',
    cc1b1.nhan === 'Củng cố 1' && cc1b1.soBlockHieuLuc === 1 && cc2b2.nhan === 'Củng cố 2' && cc2b2.soBlockHieuLuc === 2);
  const an = await suaTuan(cc1b1.id, { active: false });
  const doiTen = await suaTuan(cc2b2.id, { ten: 'Ôn luyện Block 2' });
  const tenRong = await suaTuan(cc2b2.id, { ten: '' });
  check('ẩn "Củng cố 1" Block 1, đổi tên "Củng cố 2" Block 2 → 200; tuần củng cố không để trống tên được (như tuần chèn)',
    an.status === 200 && doiTen.status === 200 && tenRong.status === 400 && /cần có tên/.test(tenRong.data?.error || ''), [an.data, doiTen.data, tenRong.data]);
  const r2 = await nap([MATHS_45]);
  lanM = await lanCua('4-5', 'cam-toan');
  check('nạp lại cùng tệp → 200, 0 tuần mới; làn vẫn 42 tuần, bảng khoá vẫn 12 dòng',
    r2.status === 200 && r2.data.soTuanMoi === 0 && lanM.tuan.length === 42 && soKhoa('4-5', 'cam-toan') === 12, [r2.data, lanM.tuan.length]);
  check('tuần củng cố đã ẩn vẫn ẩn, tên đã đổi vẫn giữ, không có tuần củng cố mới chen vào',
    lanM.tuan[5].id === cc1b1.id && lanM.tuan[5].active === false && lanM.tuan[13].id === cc2b2.id
      && lanM.tuan[13].nhan === 'Ôn luyện Block 2' && lanM.tuan.filter(t => t.laCungCo).length === 12, nhan(lanM).slice(4, 15));
  check('GET /lo-trinh (cô xem, không tatCa): tuần củng cố đang ẩn vắng → 41 tuần',
    (await lanCua('4-5', 'cam-toan', '')).tuan.length === 41);
  await suaTuan(cc1b1.id, { active: true });

  // Nạp dần: 3 tuần (Block 1) rồi 10 tuần (Block 1–2) — tuần mới của Block 1
  // đứng trước tuần củng cố của Block 1, tuần Block 2 đứng sau chúng.
  const r3 = await nap([tep(1, 'KP', tuanDen(3, KP_MUC), KP_CHUA)]);
  let lanK = await lanCua('3-4', 'cam-kham-pha');
  check('Let\'s Explore 3–4: tệp 3 tuần → 3 tuần + 2 tuần củng cố Block 1',
    r3.status === 200 && nhan(lanK).join('|') === 'Block 1 · Tuần 1|Block 1 · Tuần 2|Block 1 · Tuần 3|Củng cố 1|Củng cố 2', nhan(lanK));
  const r4 = await nap([tep(1, 'KP', tuanDen(10, KP_MUC), KP_CHUA)]);
  lanK = await lanCua('3-4', 'cam-kham-pha');
  check('nạp thêm tệp 10 tuần: Block 1 · Tuần 4–5 trước tuần củng cố của Block 1, Block 2 sau đó, củng cố Block 2 ở cuối',
    r4.status === 200 && r4.data.soTuanMoi === 7 && nhan(lanK).join('|') === ['Block 1 · Tuần 1', 'Block 1 · Tuần 2', 'Block 1 · Tuần 3',
      'Block 1 · Tuần 4', 'Block 1 · Tuần 5', 'Củng cố 1', 'Củng cố 2', 'Block 2 · Tuần 1', 'Block 2 · Tuần 2', 'Block 2 · Tuần 3',
      'Block 2 · Tuần 4', 'Block 2 · Tuần 5', 'Củng cố 1', 'Củng cố 2'].join('|') && blk(lanK).join(',') === '1,1,1,1,1,1,1,2,2,2,2,2,2,2',
    [r4.data, nhan(lanK)]);

  // =========================================================================
  console.log('\n[A3] Mục "Chưa xếp tuần" xếp vào tuần củng cố');
  const mtK = (await loTrinh()).mucTieu || {};
  const id90 = Object.keys(mtK).find(id => mtK[id].ma === '1KX.90');
  check('đối chứng: 1KX.90, 1KX.91 nằm ở "Chưa xếp tuần"', lanK.chuaXep.length === 2 && lanK.chuaXep.includes(id90), lanK.chuaXep);
  const xep = await themMuc(lanK.tuan[5].id, { baiHocId: id90 });
  lanK = await lanCua('3-4', 'cam-kham-pha');
  check('xếp 1KX.90 vào "Củng cố 1" Block 1 → 200, rời "Chưa xếp tuần", 1KX.91 vẫn còn',
    xep.status === 200 && (xep.data.tuan?.muc || []).some(m => m.baiHocId === id90) && xep.data.tuan.laCungCo === true
      && !lanK.chuaXep.includes(id90) && lanK.chuaXep.length === 1, [xep.data, lanK.chuaXep]);

  // =========================================================================
  console.log('\n[A4] Tuần chèn thuộc block của tuần neo; đổi chỗ qua ranh block');
  lanM = await lanCua('4-5', 'cam-toan');
  const b2t1 = lanM.tuan.find(t => t.nhan === 'Block 2 · Tuần 1');
  const cc2b1 = lanM.tuan[6];
  const truocB2 = await themTuan({ lua: '4-5', linhVucCon: 'cam-toan', ten: 'Ôn tập đầu Block 2', truoc: b2t1.id });
  const sauCc2 = await themTuan({ lua: '4-5', linhVucCon: 'cam-toan', ten: 'Ôn tập cuối Block 1', sau: cc2b1.id });
  const cuoiLan = await themTuan({ lua: '4-5', linhVucCon: 'cam-toan', ten: 'Kiểm tra cuối năm' });
  const idB2 = truocB2.data?.tuan?.id; const idB1 = sauCc2.data?.tuan?.id;
  check('chèn trước "Block 2 · Tuần 1" → Block 2 (cả cột soBlock lẫn soBlockHieuLuc)',
    truocB2.status === 200 && truocB2.data.tuan.soBlockHieuLuc === 2 && soBlockCot(idB2) === 2, truocB2.data);
  check('chèn sau "Củng cố 2" Block 1 → Block 1', sauCc2.status === 200 && sauCc2.data.tuan.soBlockHieuLuc === 1 && soBlockCot(idB1) === 1, sauCc2.data);
  check('chèn không neo (cuối làn) → Block 6', cuoiLan.status === 200 && cuoiLan.data.tuan.soBlockHieuLuc === 6, cuoiLan.data);
  lanM = await lanCua('4-5', 'cam-toan');
  check('đối chứng thứ tự: … Củng cố 2 · Ôn tập cuối Block 1 · Ôn tập đầu Block 2 · Block 2 · Tuần 1',
    nhan(lanM).slice(6, 10).join('|') === 'Củng cố 2|Ôn tập cuối Block 1|Ôn tập đầu Block 2|Block 2 · Tuần 1', nhan(lanM).slice(4, 11));
  const x1 = await doiCho(idB1, 1);
  check('↓ "Ôn tập cuối Block 1" qua tuần chèn của Block 2 → bước qua ranh, thành Block 2',
    x1.status === 200 && soBlockCot(idB1) === 2 && x1.data.lan.tuan.find(t => t.id === idB1)?.soBlockHieuLuc === 2, soBlockCot(idB1));
  const x2 = await doiCho(idB1, -1);
  check('↑ lại một bậc (kề tuần cùng Block 2) → vẫn Block 2', x2.status === 200 && soBlockCot(idB1) === 2);
  const x3 = await doiCho(idB1, -1);
  check('↑ thêm một bậc qua "Củng cố 2" Block 1 → về Block 1', x3.status === 200 && soBlockCot(idB1) === 1);
  const b3t1 = lanM.tuan.find(t => t.nhan === 'Block 3 · Tuần 1');
  const truocDoi = nhan(await lanCua('4-5', 'cam-toan')).join('|');
  const x4 = await doiCho(b3t1.id, -1);
  lanM = await lanCua('4-5', 'cam-toan');
  const t4 = lanM.tuan.find(t => t.id === b3t1.id);
  const ccTruoc = lanM.tuan[lanM.tuan.indexOf(t4) + 1];
  check('↑ "Block 3 · Tuần 1" qua tuần củng cố của Block 2 → tuần từ tệp giữ Block 3, tuần củng cố giữ Block 2',
    x4.status === 200 && t4.soBlock === 3 && t4.soBlockHieuLuc === 3 && ccTruoc.laCungCo && ccTruoc.soBlockHieuLuc === 2, [t4, ccTruoc]);
  await doiCho(b3t1.id, 1);
  check('↓ lại → thứ tự như trước', nhan(await lanCua('4-5', 'cam-toan')).join('|') === truocDoi);
  check('nhật ký đổi chỗ ghi block mới khi bước qua ranh',
    dem("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'kehoachbe-doi-cho-tuan' AND detail LIKE '%\"soBlock\":2%'") === 1);

  // =========================================================================
  console.log('\n[A5] Trần 120 mục tiêu khác nhau cho một block (cả ba môn của lứa)');
  // Maths 5–6: Block 1 có 5 tuần × 23 mục khác nhau = 115; Block 2 có 3 mục.
  // ESL 5–6 (làn kiểu Đ275 ở trên): Block 1 · Tuần 1 có 5 mục → Block 1 = 120.
  const mathsB1 = (w) => Array.from({ length: 23 }, (_, i) => [`3Mx.${w}.${i + 1}`, `Build tower ${w}-${i + 1} with blocks (made up)`]);
  const r5 = await nap([
    tep(3, 'Maths', [...[1, 2, 3, 4, 5].map(w => [w, mathsB1(w)]),
      [6, [1, 2, 3].map(i => [`3Mx.6.${i}`, `Pour water ${i} between cups (made up)`])]]),
    tep(3, 'ESL', [[1, [1, 2, 3, 4, 5].map(i => [`3EL.${i}`, `Sing greeting song ${i} (made up)`])]]),
  ]);
  check('chuẩn bị: nạp Maths 5–6 (118 mục) và ESL 5–6 (5 mục, vào tuần cũ của làn Đ275) → 200',
    r5.status === 200 && r5.data.soMucTieuMoi === 123, r5.data);
  let lan56 = await lanCua('5-6', 'cam-toan');
  const eslB1T1 = (await lanCua('5-6', 'cam-giao-tiep')).tuan.find(t => t.nhan === 'Block 1 · Tuần 1');
  const [cc1, cc2] = lan56.tuan.filter(t => t.laCungCo && t.soBlockHieuLuc === 1);
  const b2t1m = lan56.tuan.find(t => t.nhan === 'Block 2 · Tuần 1');
  const mt56 = (await loTrinh()).mucTieu || {};
  const idCua = (ma) => Object.keys(mt56).find(id => mt56[id].ma === ma);
  check('đối chứng: ESL Block 1 · Tuần 1 có 5 mục; Maths có 2 tuần củng cố Block 1',
    (eslB1T1?.muc || []).length === 5 && cc1 && cc2, eslB1T1);
  const LOI_TRAN = /^Block 1 của lứa 5–6 tuổi đã đủ 120 mục tiêu — bỏ bớt ở tuần khác trước$/;
  const soMucTuan = () => csdl(DIR, c => c.prepare('SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_tuan_muc WHERE tuanId = ?').get(cc1.id).n);
  const goVuot = await themMuc(cc1.id, { ten: 'Stack cups in a new way (made up)' });
  check('gõ mục mới vào "Củng cố 1" Block 1 (đã 120) → 400 tiếng Việt, không thêm dòng nào',
    goVuot.status === 400 && LOI_TRAN.test(goVuot.data?.error || '') && soMucTuan() === 0
      && dem("SELECT COUNT(*) AS n FROM kehoachbe_baihoc WHERE ten = 'Stack cups in a new way (made up)'") === 0, goVuot.data);
  const coSan = await themMuc(cc1.id, { baiHocId: idCua('3Mx.1.1') });
  check('xếp mục ĐÃ có trong Block 1 vào tuần củng cố → 200 (không thêm mục khác nhau)', coSan.status === 200, coSan.data);
  const khacBlock = await themMuc(b2t1m.id, { ten: 'Stack cups in a new way (made up)' });
  check('gõ mục mới vào Block 2 → 200 (trần tính riêng từng block)', khacBlock.status === 200, khacBlock.data);

  // Hiện lại tuần: ẩn ESL Block 1 · Tuần 1 (−5), thêm 5 mục mới vào Block 1 (=120), hiện lại → 125 → 400.
  check('ẩn ESL Block 1 · Tuần 1 → 200', (await suaTuan(eslB1T1.id, { active: false })).status === 200);
  let du5 = true;
  for (let i = 1; i <= 5; i++) {
    const r = await themMuc(cc2.id, { ten: `Roll ball ${i} down a ramp (made up)` });
    if (r.status !== 200) { du5 = false; check(`thêm mục ${i} vào Củng cố 2`, false, r.data); }
  }
  check('khi ESL tuần 1 đang ẩn: thêm được 5 mục mới vào "Củng cố 2" Block 1', du5);
  const hienLai = await suaTuan(eslB1T1.id, { active: true });
  check('hiện lại ESL Block 1 · Tuần 1 (làm Block 1 thành 125) → 400 tiếng Việt, tuần vẫn ẩn',
    hienLai.status === 400 && LOI_TRAN.test(hienLai.data?.error || '')
      && (await lanCua('5-6', 'cam-giao-tiep')).tuan.find(t => t.id === eslB1T1.id)?.active === false, hienLai.data);

  // Đổi chỗ qua ranh mang mục mới vào Block 1 đã đủ → 400, không đổi gì.
  lan56 = await lanCua('5-6', 'cam-toan');
  const chen = await themTuan({ lua: '5-6', linhVucCon: 'cam-toan', ten: 'Ôn tập Block 2', truoc: b2t1m.id });
  const idChen = chen.data?.tuan?.id;
  const themVaoChen = await themMuc(idChen, { ten: 'Balance blocks on a plank (made up)' });
  check('chuẩn bị: chèn tuần Block 2 trước "Block 2 · Tuần 1", thêm một mục mới → 200',
    chen.status === 200 && chen.data.tuan.soBlockHieuLuc === 2 && themVaoChen.status === 200, [chen.data, themVaoChen.data]);
  const thuTuTruoc = nhan(await lanCua('5-6', 'cam-toan')).join('|');
  const quaRanh = await doiCho(idChen, -1);
  check('↑ tuần đó qua "Củng cố 2" Block 1 (đã 120) → 400 tiếng Việt, thứ tự và block giữ nguyên',
    quaRanh.status === 400 && LOI_TRAN.test(quaRanh.data?.error || '') && soBlockCot(idChen) === 2
      && nhan(await lanCua('5-6', 'cam-toan')).join('|') === thuTuTruoc, quaRanh.data);
  // Hiện lại MỤC TIÊU (PUT /lo-trinh/muc-tieu) cũng mang nó về các tuần đang
  // dùng — Block 1 của lứa 5–6 đang đúng 120.
  const id12 = idCua('3Mx.1.2');
  const suaMucTieu = (id, body) => req('PUT', `${LT}/muc-tieu/${id}`, { cookie: QL, body });
  const an12 = await suaMucTieu(id12, { active: false });
  const lap120 = await themMuc(cc2.id, { ten: 'Fill a basket with cones (made up)' });
  check('chuẩn bị: ẩn 3Mx.1.2 (chỉ ở Block 1) → 119, gõ một mục mới vào "Củng cố 2" → lại 120',
    an12.status === 200 && lap120.status === 200, [an12.data, lap120.data]);
  const hien12 = await suaMucTieu(id12, { active: true });
  check('hiện lại mục tiêu 3Mx.1.2 (làm Block 1 thành 121) → 400 tiếng Việt, mục tiêu vẫn ẩn',
    hien12.status === 400 && LOI_TRAN.test(hien12.data?.error || '')
      && ((await loTrinh()).mucTieu || {})[id12]?.active === false, hien12.data);
  const idRo = Object.entries((await loTrinh()).mucTieu || {}).find(([, m]) => m.ten === 'Fill a basket with cones (made up)')?.[0];
  const anRo = await suaMucTieu(idRo, { active: false });
  const hien12b = await suaMucTieu(id12, { active: true });
  check('ẩn mục vừa gõ (Block 1 về 119) → hiện lại 3Mx.1.2 được (200)', anRo.status === 200 && hien12b.status === 200, hien12b.data);

  // =========================================================================
  // [B]–[G] KẾ HOẠCH CAMBRIDGE THEO BLOCK CỦA TỪNG BÉ
  // =========================================================================
  // Lộ trình lứa 4–5: Maths (đã nạp ở [A2]) + ESL + Let's Explore, mỗi tuần
  // một mục tiêu riêng; Let's Explore có một mục "Chưa có hoạt động".
  const r45 = await nap([
    tep(2, 'ESL', tuanDen(10, w => [[`2EL.${w}`, `Say hello in way ${w} (made up)`]])),
    tep(2, 'KP', tuanDen(10, w => [[`2KX.${w}`, `Watch seed ${w} sprout (made up)`]]), [['2KX.90', 'Wonder about wind (made up)']]),
  ]);
  check('chuẩn bị: nạp ESL và Let\'s Explore lứa 4–5 (10 tuần mỗi môn, 1 mục chưa xếp tuần) → 200',
    r45.status === 200 && r45.data.soMucTieuMoi === 21, r45.data);
  const mt45 = (await loTrinh()).mucTieu || {};
  const idMa = (ma) => Object.keys(mt45).find(id => mt45[id].ma === ma);
  const ID_90 = idMa('2KX.90');
  const GV = (await login('giaovien', '123456')).cookie;        // t1 — phần Montessori của c1
  const GVNN = (await login('giaovien.nn', '123456')).cookie;   // t5 — phần Cambridge của c1
  const GV2 = (await login('giaovien2', '123456')).cookie;      // t2 — nhóm c2
  const PH = (await login('phuhuynh', '123456')).cookie;        // mẹ s1
  const QL2 = await vaoQuanTri(req, login, 'blk276_ql2', mk2);
  const QLCS2 = await vaoQuanTri(req, login, 'blk276_cs2', mk3);

  const BL = '/api/kehoachbe/block';
  const homNay = HOM_NAY();
  const cong = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  // Block 1 đã qua (kết thúc 11 ngày trước), Block 2 đang học.
  const D0 = cong(homNay, -59);
  const xemBlock = (sid, cookie = GVNN, q = '') => req('GET', `${BL}?studentId=${sid}${q}`, { cookie });
  const luuBlock = (cookie, body) => req('PUT', BL, { cookie, body });
  const guiDuyet = (cookie, body) => req('POST', `${BL}/gui-duyet`, { cookie, body });
  const duyet = (cookie, ids, quyetDinh = 'da-duyet', yKienDuyet = '') => req('POST', `${BL}/duyet`, { cookie, body: { ids, quyetDinh, yKienDuyet } });
  const nhinLai = (cookie, body) => req('PUT', `${BL}/nhin-lai`, { cookie, body });
  const idsCua = (block) => new Set((block?.mon || []).flatMap(m => m.tuan.flatMap(t => t.muc.map(x => x.baiHocId))));
  const bang = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
  // Kỳ vọng tính độc lập từ GET /lo-trinh: liên kết đang dùng của tuần đang
  // dùng có block hiệu lực = b, ba làn của lứa.
  const kyVong = async (lua, soBlock, bo = []) => new Set(((await loTrinh('')).lan || [])
    .filter(l => l.lua === lua && !bo.includes(l.linhVucCon))
    .flatMap(l => l.tuan.filter(t => t.soBlockHieuLuc === soBlock).flatMap(t => t.muc.map(m => m.baiHocId))));
  const huyHieu = async (cookie) => ((await req('GET', '/api/dashboard/badges', { cookie })).data || {}).kehoachbe || 0;
  const tinGiaDinh = (sid) => dem("SELECT COUNT(*) AS n FROM thongbao_be WHERE studentId = ? AND loai = 'ke-hoach'", sid);
  const keDb = (id) => csdl(DIR, c => c.prepare('SELECT * FROM kehoachbe_block_kh WHERE id = ?').get(id));
  const banDb = (id, active = 1) => new Set(csdl(DIR, c => c.prepare(
    'SELECT DISTINCT baiHocId FROM kehoachbe_block_ban WHERE keBlockId = ? AND active = ?').all(id, active).map(r => r.baiHocId)));
  const G = {};   // số đo cho [G]

  // =========================================================================
  console.log('\n[B] Lịch block của nhóm và lịch riêng của bé');
  let lich = await req('GET', `${BL}/lich?classId=c1`, { cookie: GVNN });
  check('nhóm chưa đặt lịch → 200, lich null, chưa có khoảng ngày, cô Cambridge được đặt',
    lich.status === 200 && lich.data.lich === null && lich.data.cacBlock.length === 0 && lich.data.duocDat === true
      && lich.data.be.length === 5 && lich.data.be.every(b => b.blockHienTai === null), lich.data);
  const xemChuaLich = await xemBlock('s1');
  check('GET /block khi chưa có lịch → 200, lich null, vẫn thấy mục tiêu Block 1, chưa có kế hoạch',
    xemChuaLich.status === 200 && xemChuaLich.data.lich === null && xemChuaLich.data.block?.soBlock === 1
      && xemChuaLich.data.ke === null, xemChuaLich.data?.lich);
  const luuChuaLich = await luuBlock(GVNN, { studentId: 's1', soBlock: 1, ghiChu: 'x' });
  check('lưu kế hoạch block khi nhóm chưa có lịch → 400 mời đặt lịch',
    luuChuaLich.status === 400 && /chưa có lịch Cambridge theo block/.test(luuChuaLich.data?.error || ''), luuChuaLich.data);
  const datLich = (cookie, body) => req('PUT', `${BL}/lich`, { cookie, body: { classId: 'c1', ...body } });
  const gvDat = await datLich(GV, { ngayBatDau: D0 });
  check('cô Montessori (t1) đặt lịch → 403', gvDat.status === 403, gvDat.data);
  const cs2Dat = await datLich(QLCS2, { ngayBatDau: D0 });
  const cs2Xem = await req('GET', `${BL}/lich?classId=c1`, { cookie: QLCS2 });
  check('quản lý khoá ở cơ sở 2 đặt / xem lịch nhóm cơ sở 1 → 403', cs2Dat.status === 403 && cs2Xem.status === 403, [cs2Dat.status, cs2Xem.status]);
  const ngaySai = await datLich(QL, { ngayBatDau: '2026-13-01' });
  const baTuan = await datLich(QL, { ngayBatDau: D0, soTuanBlock: 3 });
  check('ngày sai → 400 "Ngày bắt đầu cần dạng ngày…"; 3 tuần → 400 "Mỗi block từ 4 đến 12 tuần"',
    ngaySai.status === 400 && /^Ngày bắt đầu cần dạng ngày/.test(ngaySai.data?.error || '')
      && baTuan.status === 400 && baTuan.data?.error === 'Mỗi block từ 4 đến 12 tuần', [ngaySai.data, baTuan.data]);
  const qlDat = await datLich(QL, { ngayBatDau: cong(D0, 7), soTuanBlock: 6 });
  check('quản lý đặt lịch (6 tuần) → 200', qlDat.status === 200 && qlDat.data.lich?.soTuanBlock === 6, qlDat.data?.lich);
  const nnDat = await datLich(GVNN, { ngayBatDau: D0, soTuanBlock: 7 });
  const dungKhoang = (nnDat.data?.cacBlock || []).every((b, i) => b.soBlock === i + 1
    && b.tuNgay === cong(D0, i * 49) && b.denNgay === cong(D0, i * 49 + 48));
  check('cô Cambridge (t5) đặt lại 7 tuần → 200; 6 block, Block k = ngày đầu + (k−1)·49 ngày, dài 49 ngày',
    nnDat.status === 200 && nnDat.data.cacBlock.length === 6 && dungKhoang && nnDat.data.lich.ngayBatDau === D0, nnDat.data?.cacBlock);
  check('block đang học hôm nay: Block 2 (Block 1 đã qua)',
    nnDat.data.cacBlock.filter(b => b.hienTai).map(b => b.soBlock).join() === '2'
      && nnDat.data.be.find(b => b.studentId === 's1')?.blockHienTai?.soBlock === 2, nnDat.data.be);
  check('lứa Cambridge theo tuổi ở ngày đầu Block 1: s1 → 4–5, s5 → 3–4',
    nnDat.data.be.find(b => b.studentId === 's1')?.lua === '4-5' && nnDat.data.be.find(b => b.studentId === 's5')?.lua === '3-4', nnDat.data.be);
  // s2 (nhóm Lá 1) hôm nay 62 tháng; Block 1 của nhóm bắt đầu 120 ngày trước,
  // lúc ấy bé chưa tròn 60 tháng → cả năm học theo làn 4–5, không nhảy sang
  // 5–6 giữa chừng như kế hoạch tháng (tính lại mỗi tháng).
  const datC2 = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c2', ngayBatDau: cong(homNay, -120) } });
  const s2 = (datC2.data?.be || []).find(b => b.studentId === 's2');
  check('lứa tính MỘT lần ở ngày đầu Block 1: bé đã qua 60 tháng giữa năm vẫn ở làn 4–5',
    datC2.status === 200 && s2?.lua === '4-5' && s2.blockHienTai?.soBlock === 3, s2);
  const nhaTre = await req('PUT', '/api/admin/classes/c4/lua-tuoi', { cookie: QL, body: { lua: 'nha-tre' } });
  const datNt = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c4', ngayBatDau: D0 } });
  const s11 = await xemBlock('s11', QL);
  check('nhóm khai nhà trẻ: đặt lịch → 400 "Nhóm nhà trẻ không học Cambridge"; bé 38 tháng của nhóm đó → khongHoc, không có block',
    nhaTre.status === 200 && datNt.status === 400 && datNt.data?.error === 'Nhóm nhà trẻ không học Cambridge'
      && s11.status === 200 && s11.data.khongHoc === true && s11.data.block === null && s11.data.lua === '', [datNt.data, s11.data?.khongHoc]);
  const s6 = await xemBlock('s6');
  check('bé thiếu ngày sinh → chuaRoLua, không có block, không lỗi',
    s6.status === 200 && s6.data.chuaRoLua === true && s6.data.block === null && s6.data.cacBlock.length === 0, s6.data?.chuaRoLua);
  const lichBe = (cookie, body) => req('PUT', `${BL}/lich-be`, { cookie, body });
  const rieng = await lichBe(GVNN, { studentId: 's3', blockBatDau: 4, ngayBatDau: homNay, lyDo: 'Bé vào giữa năm (thử)' });
  const s3r = await xemBlock('s3');
  check('lịch riêng "Block 4 từ hôm nay" → 200; khoảng ngày của bé bắt đầu ở Block 4, ngày đầu = hôm nay, nguồn "rieng"',
    rieng.status === 200 && rieng.data.be?.rieng?.blockBatDau === 4 && s3r.data.cacBlock[0]?.soBlock === 4
      && s3r.data.cacBlock[0]?.tuNgay === homNay && s3r.data.lich?.nguon === 'rieng' && s3r.data.block?.soBlock === 4, s3r.data?.cacBlock);
  const coLua = await lichBe(GVNN, { studentId: 's3', lua: '5-6' });
  // Lộ trình 5–6 trong bài này mới có Block 1–2 (nạp ở [A5]): số block của
  // bé theo lộ trình của lứa bé.
  const quaBlock = await lichBe(QL, { studentId: 's3', lua: '5-6' });
  const qlLua = await lichBe(QL, { studentId: 's3', lua: '5-6', blockBatDau: 2 });
  const s3l = await xemBlock('s3');
  check('cô gửi lứa riêng → 403; quản lý chọn lứa 5–6 mà giữ Block 4 (lộ trình 5–6 mới có 2 block) → 400',
    coLua.status === 403 && /văn phòng \/ quản lý chọn/.test(coLua.data?.error || '')
      && quaBlock.status === 400 && quaBlock.data?.error === 'Block chỉ từ 1 đến 2', [coLua.data, quaBlock.data]);
  check('quản lý chọn lứa 5–6, Block 2 từ hôm nay → 200; bé đọc theo làn 5–6, khoảng ngày bắt đầu ở Block 2',
    qlLua.status === 200 && s3l.data.lua === '5-6' && s3l.data.cacBlock.map(b => b.soBlock).join() === '2'
      && s3l.data.cacBlock[0].tuNgay === homNay, [qlLua.data, s3l.data?.lua, s3l.data?.cacBlock]);
  const boRieng = await lichBe(QL, { studentId: 's3', boRieng: true });
  const s3n = await xemBlock('s3');
  check('"Về lịch của nhóm" → 200; bé lại theo lịch nhóm (Block 1…6) và lứa theo tuổi',
    boRieng.status === 200 && boRieng.data.be.rieng === null && s3n.data.lich?.nguon === 'nhom'
      && s3n.data.cacBlock.length === 6 && s3n.data.lua === '4-5'
      && dem("SELECT COUNT(*) AS n FROM kehoachbe_block_lich_be WHERE studentId = 's3' AND active = 0") === 1, s3n.data?.lich);

  // =========================================================================
  console.log('\n[C] Kế hoạch block của bé: đủ mục tiêu, gửi, duyệt, chụp bản, chỉ-thêm');
  let k1 = await xemBlock('s1');
  const ky2 = await kyVong('4-5', 2);
  let ids1 = idsCua(k1.data.block);
  check('bé 4–5 mở mặc định block đang học (Block 2), khoảng ngày đúng lịch nhóm',
    k1.status === 200 && k1.data.block?.soBlock === 2 && k1.data.block.tuNgay === cong(D0, 49) && k1.data.block.denNgay === cong(D0, 97), k1.data?.block?.soBlock);
  check('tập mục tiêu ĐÚNG BẰNG liên kết đang dùng của các tuần Block 2 ở ba làn 4–5 (16 mục)',
    ky2.size === 16 && bang(ids1, ky2) && k1.data.block.soMucTieu === 16, [ids1.size, ky2.size]);
  check('ba môn, mỗi mục có mã (vai cô), loại là mã Focus/Ongoing/Partial; danh sách loại kèm chữ',
    k1.data.block.mon.map(m => m.linhVucCon).join() === 'cam-giao-tiep,cam-toan,cam-kham-pha'
      && k1.data.block.mon.every(m => m.tuan.every(t => t.muc.every(x => x.ma && ['focus', 'ongoing', 'partial'].includes(x.loai))))
      && k1.data.loai.map(l => l.ten).join('|') === 'Focus|Ongoing|Partial', k1.data.block.mon.map(m => m.soMucTieu));
  check('mục "Chưa xếp tuần" (2KX.90) không có trong kế hoạch; tuần củng cố của block có mặt (trống)',
    !ids1.has(ID_90) && k1.data.block.mon.find(m => m.linhVucCon === 'cam-kham-pha').tuan.filter(t => t.laCungCo).length === 2);
  const gvXem = await xemBlock('s1', GV);
  check('cô Montessori cùng nhóm xem được (200) nhưng không soạn được (duocSua false); cô Cambridge duocSua',
    gvXem.status === 200 && gvXem.data.duocSua === false && k1.data.duocSua === true && k1.data.duocDatLich === true, gvXem.data?.duocSua);
  const tatMon = (tat) => req('PUT', '/api/kehoachbe/mon-co-so', { cookie: QL, body: { campusId: 'cs1', linhVucCon: 'cam-toan', tat } });
  await tatMon(true);
  const kTat = await xemBlock('s1');
  const kyTat = await kyVong('4-5', 2, ['cam-toan']);
  check('cơ sở tắt Maths → môn Maths vắng, tập = hai môn còn lại', !kTat.data.block.mon.some(m => m.linhVucCon === 'cam-toan')
    && bang(idsCua(kTat.data.block), kyTat) && kyTat.size === 10, idsCua(kTat.data.block).size);
  await tatMon(false);

  G.ql2Truoc = await huyHieu(QL2);
  const gvLuu = await luuBlock(GV, { studentId: 's1', soBlock: 2, ghiChu: 'x' });
  check('cô Montessori lưu kế hoạch block → 403', gvLuu.status === 403, gvLuu.data);
  const luu1 = await luuBlock(GVNN, { studentId: 's1', soBlock: 2, ghiChu: 'Con thích hát bài chào (thử)', capNhatLucGoc: null });
  const KE1 = luu1.data?.ke?.id;
  check('cô Cambridge lưu lời nhắn → 200, kế hoạch nháp, chụp lứa 4–5 và khoảng ngày của Block 2',
    luu1.status === 200 && luu1.data.ke.trangThai === 'nhap' && keDb(KE1)?.lua === '4-5' && keDb(KE1)?.tuNgay === cong(D0, 49)
      && keDb(KE1)?.ghiChu === 'Con thích hát bài chào (thử)', luu1.data);
  const cu409 = await luuBlock(GVNN, { studentId: 's1', soBlock: 2, ghiChu: 'Bản cũ', capNhatLucGoc: null });
  check('lưu bằng mốc cũ (màn hình mở trước lần lưu kia) → 409, không ghi đè', cu409.status === 409 && keDb(KE1).ghiChu === 'Con thích hát bài chào (thử)', cu409.data);
  const gui1 = await guiDuyet(GVNN, { studentId: 's1' });
  check('gửi duyệt (block đang học) → 200, daGui 1, chờ duyệt', gui1.status === 200 && gui1.data.daGui === 1 && keDb(KE1).trangThai === 'cho-duyet', gui1.data);
  G.ql2SauGui = await huyHieu(QL2);
  const luuKhoa = await luuBlock(GVNN, { studentId: 's1', soBlock: 2, ghiChu: 'sửa' });
  check('lưu khi đang chờ duyệt → 400 "…bấm "Rút lại"…"', luuKhoa.status === 400 && /Rút lại/.test(luuKhoa.data?.error || ''), luuKhoa.data);
  const rut = await req('POST', `${BL}/rut-lai`, { cookie: GVNN, body: { id: KE1 } });
  const gui1b = await guiDuyet(GVNN, { studentId: 's1', soBlock: 2 });
  check('rút lại → nháp; gửi lại → chờ duyệt', rut.status === 200 && rut.data.ke.trangThai === 'nhap' && gui1b.data?.daGui === 1
    && keDb(KE1).trangThai === 'cho-duyet', [rut.data, gui1b.data]);
  const coDuyet = await duyet(GVNN, [KE1]);
  check('cô duyệt → 403', coDuyet.status === 403, coDuyet.data);
  const traKhong = await duyet(QL, [KE1], 'tra-lai', '');
  check('gửi lại không lý do → 400', traKhong.status === 400 && /vì sao/.test(traKhong.data?.error || ''), traKhong.data);
  const tra = await duyet(QL, [KE1], 'tra-lai', 'Cô thêm một dòng về bài hát (thử)');
  G.coSauTraLai = await huyHieu(GVNN);
  const luuTra = await luuBlock(GVNN, { studentId: 's1', soBlock: 2, ghiChu: 'Con thích hát bài chào, cô tập thêm (thử)', capNhatLucGoc: keDb(KE1).capNhatLuc });
  check('gửi lại kèm lý do → "tra-lai"; cô sửa được lời nhắn khi bị gửi lại (vẫn "tra-lai")',
    tra.status === 200 && luuTra.status === 200 && keDb(KE1).trangThai === 'tra-lai' && keDb(KE1).yKienDuyet === 'Cô thêm một dòng về bài hát (thử)', luuTra.data);
  await guiDuyet(GVNN, { studentId: 's1' });
  G.coSauGuiLai = await huyHieu(GVNN);

  const luuQ = await luuBlock(QL, { studentId: 's3', soBlock: 2, ghiChu: 'Quản lý lập giúp (thử)' });
  const guiQ = await guiDuyet(QL, { studentId: 's3' });
  const KE3 = luuQ.data?.ke?.id;
  const tuDuyet = await duyet(QL, [KE3]);
  check('quản lý tự lập + tự gửi rồi tự duyệt → 403 "nhờ một quản lý khác"',
    luuQ.status === 200 && guiQ.data?.daGui === 1 && tuDuyet.status === 403 && /quản lý khác/.test(tuDuyet.data?.error || ''), tuDuyet.data);
  const ql2Duyet = await duyet(QL2, [KE3]);
  check('quản lý khác duyệt → 200, đã duyệt', ql2Duyet.status === 200 && keDb(KE3).trangThai === 'da-duyet', ql2Duyet.data);

  const truocDuyet = idsCua((await xemBlock('s1')).data.block);
  const d1 = await duyet(QL, [KE1]);
  k1 = await xemBlock('s1');
  check('quản lý duyệt bản cô gửi → 200; bản chụp `_block_ban` = đúng tập sống lúc duyệt (16 mục)',
    d1.status === 200 && keDb(KE1).trangThai === 'da-duyet' && bang(banDb(KE1), truocDuyet) && truocDuyet.size === 16
      && k1.data.ke?.daChup === true && k1.data.ke.trangThai === 'da-duyet' && k1.data.ke.nguoiDuyetTen === 'Hiệu Trưởng', [banDb(KE1).size, k1.data.ke]);
  G.tinSauDuyet1 = tinGiaDinh('s1');

  // Block 1 (đã qua) của s1: lập, gửi, duyệt.
  const luuB1 = await luuBlock(GVNN, { studentId: 's1', soBlock: 1, ghiChu: 'Block 1 (thử)' });
  const KE1B1 = luuB1.data?.ke?.id;
  await guiDuyet(GVNN, { studentId: 's1', soBlock: 1 });
  const dB1 = await duyet(QL, [KE1B1]);
  check('chuẩn bị: kế hoạch Block 1 (đã qua) của s1 duyệt xong; khoảng ngày kết thúc trước hôm nay',
    dB1.status === 200 && keDb(KE1B1).trangThai === 'da-duyet' && keDb(KE1B1).denNgay < homNay, keDb(KE1B1));

  let lanKP = await lanCua('4-5', 'cam-kham-pha');
  const kpB2T1 = lanKP.tuan.find(t => t.nhan === 'Block 2 · Tuần 1');
  const kpB1T2 = lanKP.tuan.find(t => t.nhan === 'Block 1 · Tuần 2');
  const xep90 = await themMuc(kpB2T1.id, { baiHocId: ID_90 });
  k1 = await xemBlock('s1');
  check('văn phòng xếp mục "Chưa xếp tuần" vào tuần của Block 2 (chưa qua) → kế hoạch ĐÃ DUYỆT có mục đó, bản chụp có dòng',
    xep90.status === 200 && idsCua(k1.data.block).has(ID_90) && banDb(KE1).has(ID_90) && k1.data.ke.trangThai === 'da-duyet', idsCua(k1.data.block).size);
  const xep90b1 = await themMuc(kpB1T2.id, { baiHocId: ID_90 });
  const kB1 = await xemBlock('s1', GVNN, '&soBlock=1');
  check('xếp mục đó vào tuần của Block 1 (đã qua) → kế hoạch Block 1 đã duyệt KHÔNG thêm',
    xep90b1.status === 200 && kB1.data.block?.soBlock === 1 && !idsCua(kB1.data.block).has(ID_90) && !banDb(KE1B1).has(ID_90), idsCua(kB1.data.block).size);

  const luu4 = await luuBlock(GVNN, { studentId: 's4', soBlock: 2, ghiChu: 'Nháp của s4 (thử)' });
  const KE4 = luu4.data?.ke?.id;
  const ID_EL7 = idMa('2EL.7');
  const elB2T2 = (await lanCua('4-5', 'cam-giao-tiep')).tuan.find(t => t.nhan === 'Block 2 · Tuần 2');
  const boEl7 = await req('POST', `${LT}/tuan/${elB2T2.id}/bo-muc`, { cookie: QL, body: { baiHocId: ID_EL7 } });
  k1 = await xemBlock('s1');
  const k4 = await xemBlock('s4');
  check('văn phòng bỏ 2EL.7 khỏi tuần → kế hoạch đã duyệt VẪN có, kèm trong roiLoTrinh (có mã)',
    boEl7.status === 200 && idsCua(k1.data.block).has(ID_EL7)
      && k1.data.roiLoTrinh.length === 1 && k1.data.roiLoTrinh[0].baiHocId === ID_EL7 && k1.data.roiLoTrinh[0].ma === '2EL.7', k1.data.roiLoTrinh);
  check('kế hoạch NHÁP của bé khác (s4) theo lộ trình sống: không còn 2EL.7, không có roiLoTrinh',
    luu4.status === 200 && k4.data.ke?.trangThai === 'nhap' && !idsCua(k4.data.block).has(ID_EL7) && k4.data.roiLoTrinh.length === 0
      && idsCua(k4.data.block).has(ID_90), idsCua(k4.data.block).size);

  const moCo = await req('POST', `${BL}/mo-lai`, { cookie: GVNN, body: { id: KE1, lyDo: 'x' } });
  const moKhong = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE1, lyDo: '' } });
  const mo = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE1, lyDo: 'Lộ trình vừa đổi, duyệt lại (thử)' } });
  check('mở lại: cô → 403, không lý do → 400, quản lý có lý do → nháp',
    moCo.status === 403 && moKhong.status === 400 && mo.status === 200 && keDb(KE1).trangThai === 'nhap', [moCo.status, moKhong.status, mo.data]);
  k1 = await xemBlock('s1');
  check('kế hoạch mở lại đọc tập sống (không 2EL.7), bản chụp cũ còn nguyên', !idsCua(k1.data.block).has(ID_EL7)
    && k1.data.ke.daChup === true && banDb(KE1).has(ID_EL7));
  await guiDuyet(GVNN, { studentId: 's1' });
  const d2 = await duyet(QL2, [KE1]);
  k1 = await xemBlock('s1');
  check('duyệt lại → mục đã bỏ chưa có nhìn lại thành active 0; kế hoạch không còn 2EL.7, roiLoTrinh rỗng',
    d2.status === 200 && banDb(KE1, 0).has(ID_EL7) && !banDb(KE1).has(ID_EL7) && !idsCua(k1.data.block).has(ID_EL7)
      && k1.data.roiLoTrinh.length === 0 && bang(banDb(KE1), idsCua(k1.data.block)), [...banDb(KE1, 0)]);
  G.tinSauDuyet2 = tinGiaDinh('s1');

  // =========================================================================
  console.log('\n[D] Nhìn lại cuối block: bộ mức chung, QUY TẮC 5, quyền');
  const ID_EL6 = idMa('2EL.6');
  const ID_EL8 = idMa('2EL.8');
  const mucLa = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL6, mucDo: 'muc-la' }] });
  check('mức lạ → 400', mucLa.status === 400 && /Mức độ chưa hợp lệ/.test(mucLa.data?.error || ''), mucLa.data);
  // Thang Cambridge (chủ dự án chốt 09/12): bốn mức của trường, không có
  // "Chưa quan sát thấy" — mức "chưa" của thang là "Chưa dạy" (chua-day).
  const ngoaiThang = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL6, mucDo: 'chua-quan-sat-thay' }] });
  const moiMontessori = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL6, mucDo: 'da-gioi-thieu' }] });
  check('mức ngoài thang Cambridge ("Chưa quan sát thấy", "Đã giới thiệu" của Montessori) ghi mới → 400',
    ngoaiThang.status === 400 && moiMontessori.status === 400, [ngoaiThang.data, moiMontessori.data]);
  const chuaThay = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL6, mucDo: 'chua-day' }] });
  check('chỉ "Chưa dạy", chưa ghi việc làm tiếp → 200 (không kéo nghĩa vụ QUY TẮC 5)',
    chuaThay.status === 200 && chuaThay.data.nhinLai[ID_EL6]?.mucDo === 'chua-day', chuaThay.data);
  const vungKhong = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL8, mucDo: 'da-vung' }] });
  check('"Đã vững" mà ở lớp / ở nhà đều trống → 400 câu QUY TẮC 5, không ghi gì',
    vungKhong.status === 400 && /^Mỗi nhận định đi kèm một việc làm tiếp/.test(vungKhong.data?.error || '')
      && dem('SELECT COUNT(*) AS n FROM kehoachbe_block_nhin_lai WHERE keBlockId = ? AND baiHocId = ?', KE1, ID_EL8) === 0, vungKhong.data);
  const ttLa = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL8, tiepTuc: 'hoc-lai' }] });
  check('"ở block sau" lạ → 400', ttLa.status === 400, ttLa.data);
  const vungCo = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL8, mucDo: 'da-vung', tiepTuc: 'mo-rong' }], oNha: 'Cùng con hát bài chào buổi sáng (thử)' });
  check('"Đã vững" kèm "ở nhà" → 200', vungCo.status === 200 && vungCo.data.nhinLai[ID_EL8]?.mucDo === 'da-vung' && vungCo.data.oNha, vungCo.data);
  const giu = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: ID_EL6, nhanXet: 'Con hát to (thử)' }] });
  check('KHÔNG GỬI = KHÔNG ĐỤNG: chỉ gửi ghi chú → mức cũ và "ở nhà" giữ nguyên',
    giu.status === 200 && giu.data.nhinLai[ID_EL6]?.mucDo === 'chua-day' && giu.data.nhinLai[ID_EL6]?.nhanXet === 'Con hát to (thử)'
      && giu.data.oNha === 'Cùng con hát bài chào buổi sáng (thử)', giu.data);
  const xoaNha = await nhinLai(GVNN, { id: KE1, oNha: '' });
  check('xoá trắng "ở nhà" khi còn nhận định "Đã vững" → 400 (QUY TẮC 5 xét sau khi lưu)', xoaNha.status === 400, xoaNha.data);
  const ngoai = await nhinLai(GVNN, { id: KE1, muc: [{ baiHocId: idMa('2EL.1'), mucDo: 'chua-quan-sat-thay' }] });
  check('mục tiêu ngoài kế hoạch block (2EL.1 thuộc Block 1) → 400', ngoai.status === 400 && /không thuộc kế hoạch/.test(ngoai.data?.error || ''), ngoai.data);
  const kB3 = await xemBlock('s1', GVNN, '&soBlock=3');
  check('mở Block 3: dòng "Block 2 cô ghi" mang mục "Mở rộng ở block sau"',
    kB3.status === 200 && kB3.data.tuBlockTruoc.length === 1 && kB3.data.tuBlockTruoc[0].baiHocId === ID_EL8
      && kB3.data.tuBlockTruoc[0].tiepTuc === 'mo-rong', kB3.data.tuBlockTruoc);
  check('nhìn lại ghi được cả khi kế hoạch đã duyệt; GET đọc lại đúng', (await xemBlock('s1')).data.nhinLai[ID_EL8]?.mucDo === 'da-vung');
  const dung4 = await req('PUT', '/api/admin/students/s4/dong-y', { cookie: QL, body: { hoSoHocTap: false } });
  const nl4 = await nhinLai(GVNN, { id: KE4, muc: [{ baiHocId: ID_EL6, mucDo: 'chua-quan-sat-thay' }] });
  const luu4b = await luuBlock(GVNN, { studentId: 's4', soBlock: 2, ghiChu: 'x' });
  const k4b = await xemBlock('s4');
  check('bé dừng hồ sơ học tập: nhìn lại / lưu → 403, vẫn xem được (ngungHoSo, không soạn được)',
    dung4.status === 200 && nl4.status === 403 && luu4b.status === 403 && k4b.status === 200 && k4b.data.ngungHoSo === true
      && k4b.data.duocSua === false, [nl4.status, luu4b.status]);
  const moiDuong = [
    ['GET', `${BL}/lich?classId=c1`], ['PUT', `${BL}/lich`, { classId: 'c1', ngayBatDau: D0 }],
    ['PUT', `${BL}/lich-be`, { studentId: 's1', blockBatDau: 1 }], ['GET', `${BL}?studentId=s1`],
    ['PUT', BL, { studentId: 's1', soBlock: 2, ghiChu: 'x' }], ['POST', `${BL}/gui-duyet`, { studentId: 's1' }],
    ['POST', `${BL}/rut-lai`, { id: KE1 }], ['GET', `${BL}/cho-duyet`], ['POST', `${BL}/duyet`, { ids: [KE1], quyetDinh: 'da-duyet' }],
    ['POST', `${BL}/mo-lai`, { id: KE1, lyDo: 'x' }], ['PUT', `${BL}/nhin-lai`, { id: KE1, oLop: 'x' }],
  ];
  const phKq = [];
  for (const [m, u, body] of moiDuong) phKq.push((await req(m, u, { cookie: PH, body })).status);
  check('phụ huynh gọi mọi đường /block → 401/403', phKq.every(s => s === 401 || s === 403), phKq);
  const gv2 = [(await xemBlock('s1', GV2)).status, (await req('GET', `${BL}/lich?classId=c1`, { cookie: GV2 })).status,
    (await nhinLai(GV2, { id: KE1, oLop: 'x' })).status, (await datLich(GV2, { ngayBatDau: D0 })).status,
    (await luuBlock(GV2, { studentId: 's1', soBlock: 2, ghiChu: 'x' })).status];
  check('cô nhóm khác (t2, nhóm c2): xem / nhìn lại / đặt lịch / lưu cho bé c1 → 403', gv2.every(s => s === 403), gv2);
  check('kế hoạch đã duyệt không đổi sau các lượt bị chặn', keDb(KE1).trangThai === 'da-duyet');

  // =========================================================================
  console.log('\n[E] Không có đường / trường nào bỏ được mục tiêu');
  const ky3 = await kyVong('4-5', 3);
  const boThu = await luuBlock(GVNN, { studentId: 's1', soBlock: 3, ghiChu: 'Block 3 (thử)', bo: [...ky3].slice(0, 2),
    boMuc: [...ky3].slice(0, 2), muc: [], mucTieu: [] });
  const k3 = await xemBlock('s1', GVNN, '&soBlock=3');
  check('PUT /block kèm `bo` / `boMuc` / `muc` rỗng → 200, các trường đó bị bỏ qua, tập Block 3 vẫn đủ',
    boThu.status === 200 && ky3.size > 0 && bang(idsCua(k3.data.block), ky3), [idsCua(k3.data.block).size, ky3.size]);
  const ma = fs.readFileSync(path.join(GOC, 'modules', 'kehoachbe', 'routes.js'), 'utf8');
  const dau = ma.indexOf('KẾ HOẠCH CAMBRIDGE THEO BLOCK (Đ276)\n');
  const khoi = ma.slice(dau, ma.indexOf('// HUY HIỆU (Đ154)', dau));
  const duongBlock = [...khoi.matchAll(/app\.(get|post|put|delete|patch)\('(\/api\/kehoachbe\/block[^']*)'/g)].map(m => `${m[1]} ${m[2]}`);
  check('khối block có đủ 11 đường, không đường DELETE, không đường nào mang chữ "bo"',
    dau > 0 && duongBlock.length === 11 && !duongBlock.some(d => /^delete|\/bo/.test(d)), duongBlock);
  check('khối block không có DELETE / DROP / ALTER, không INSERT / UPDATE vào bảng của kế hoạch tháng',
    !/\b(DELETE|DROP|ALTER)\b/.test(khoi) && !/(INSERT|UPDATE)[^`'"]*kehoachbe_(ke|muc|muc_bai|ke_ct|bai_muc_do)\b/.test(khoi)
      && !/db\.(insert|update)\('kehoachbe_(ke|muc|muc_bai|ke_ct|bai_muc_do)'/.test(khoi));

  // =========================================================================
  // Từ Đ277 (chủ dự án 06/12, "3 chặn"): bé lứa đã nạp lộ trình không thêm
  // được mục Cambridge MỚI vào kế hoạch tháng; kế hoạch tháng đã lập trước vẫn
  // lưu và gửi duyệt được. Bài canh riêng: test/ke-hoach-thang-chan-cambridge.test.mjs.
  console.log('\n[F] Kế hoạch tháng phần Cambridge (app cũ): bản đã lập trước vẫn chạy, thêm mới bị chặn');
  const thang = homNay.slice(0, 7);
  const idMn = Object.keys(mt45).find(id => mt45[id].ma === '2Mn.01');
  const soBlockKe = dem('SELECT COUNT(*) AS n FROM kehoachbe_block_kh');
  const luuThangVoi = (nhan) => req('PUT', '/api/kehoachbe', { cookie: GVNN, body: { classId: 'c1', thang, chuongTrinh: 'nuoc-ngoai',
    danhSach: [{ studentId: 's1', baiHoc: [{ baiHocId: idMn, nhan }] }] } });
  const themMoi = await luuThangVoi('hoc-moi');
  check('PUT /api/kehoachbe thêm mục tiêu Cambridge MỚI cho bé lứa đã nạp lộ trình → 400 "lập theo block"; kế hoạch block không bị đụng',
    themMoi.status === 400 && /theo block/.test(themMoi.data?.error || '') && dem('SELECT COUNT(*) AS n FROM kehoachbe_block_kh') === soBlockKe,
    themMoi.data);
  // Kế hoạch tháng Cambridge lập TRƯỚC khi trường nạp lộ trình: ghi thẳng vào
  // bảng như dữ liệu cũ đang có trên máy.
  csdl(DIR, c => {
    const luc = new Date().toISOString();
    let ke = c.prepare('SELECT id FROM kehoachbe_ke WHERE studentId = ? AND thang = ?').get('s1', thang);
    if (!ke) {
      c.prepare(`INSERT INTO kehoachbe_ke (id, studentId, classId, thang, trangThai, coLap, lapLuc, yKienDuyet, capNhatLuc)
                 VALUES ('khb_cu_f', 's1', 'c1', ?, 'nhap', 't5', ?, '', ?)`).run(thang, luc, luc);
      ke = { id: 'khb_cu_f' };
    }
    c.prepare(`INSERT INTO kehoachbe_muc_bai (id, keId, baiHocId, nhan, capNhatLuc) VALUES ('khmb_cu_f', ?, ?, 'hoc-moi', ?)`)
      .run(ke.id, idMn, luc);
  });
  const luuThang = await luuThangVoi('on-tap');
  const docThang = (((await req('GET', `/api/kehoachbe?classId=c1&thang=${thang}`, { cookie: GVNN })).data || {}).danhSach || [])
    .find(b => b.studentId === 's1');
  check('PUT /api/kehoachbe phần Cambridge tháng giữ bài đã có (đổi nhãn) → 200, lưu 1 bé; GET đọc lại đúng bài, phần Cambridge nháp',
    luuThang.status === 200 && luuThang.data.daLuu === 1 && (docThang?.ke?.baiHoc || []).some(b => b.baiHocId === idMn && b.nhan === 'on-tap')
      && docThang.ke.chuongTrinh['nuoc-ngoai'].trangThai === 'nhap', [luuThang.data, docThang?.ke?.baiHoc]);
  const guiThang = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: GVNN, body: { classId: 'c1', thang, chuongTrinh: 'nuoc-ngoai', studentId: 's1' } });
  check('gửi duyệt tháng phần Cambridge vẫn chạy; kế hoạch block không bị đụng',
    guiThang.status === 200 && guiThang.data.daGui === 1 && dem('SELECT COUNT(*) AS n FROM kehoachbe_block_kh') === soBlockKe
      && keDb(KE1).trangThai === 'da-duyet', guiThang.data);

  // =========================================================================
  console.log('\n[G] Huy hiệu, tin gia đình, nhật ký thao tác');
  check('huy hiệu quản lý +1 khi có kế hoạch block chờ duyệt', G.ql2SauGui === G.ql2Truoc + 1, [G.ql2Truoc, G.ql2SauGui]);
  check('huy hiệu cô +1 khi bị gửi lại, về 0 khi đã gửi lại', G.coSauTraLai === 1 && G.coSauGuiLai === 0, [G.coSauTraLai, G.coSauGuiLai]);
  const choDuyet = await req('GET', `${BL}/cho-duyet`, { cookie: QL2 });
  const coChoDuyet = await req('GET', `${BL}/cho-duyet`, { cookie: GVNN });
  check('màn duyệt block: cô → 403; quản lý thấy phần Cambridge tháng chờ thì vẫn ở màn cũ, block chờ = 0',
    coChoDuyet.status === 403 && choDuyet.status === 200 && choDuyet.data.tong === 0, choDuyet.data);
  await guiDuyet(GVNN, { studentId: 's1', soBlock: 3 });
  const cd = await req('GET', `${BL}/cho-duyet`, { cookie: QL2 });
  const dong3 = cd.data?.nhom?.[0]?.ds?.[0] || {};
  check('màn duyệt block: kế hoạch Block 3 của s1 theo nhóm Chồi 2, kèm số mục tiêu và lời nhắn, không kèm mã',
    cd.data?.tong === 1 && cd.data.nhom[0].tenNhom === 'Chồi 2' && dong3.soBlock === 3 && dong3.soMucTieu === ky3.size
      && dong3.ghiChu === 'Block 3 (thử)' && dong3.tenLua === '4–5 tuổi' && !JSON.stringify(cd.data).includes('2EL.'), cd.data);
  const cdCs2 = await req('GET', `${BL}/cho-duyet`, { cookie: QLCS2 });
  check('quản lý cơ sở 2 không thấy kế hoạch chờ của cơ sở 1', cdCs2.status === 200 && cdCs2.data.tong === 0, cdCs2.data);
  check('tin gia đình loại "ke-hoach" cho s1: đúng MỘT lần sau lần duyệt đầu, không thêm khi duyệt lại / duyệt block đã qua',
    G.tinSauDuyet1 === 1 && G.tinSauDuyet2 === 1 && tinGiaDinh('s1') === 1, [G.tinSauDuyet1, G.tinSauDuyet2]);
  const tin = csdl(DIR, c => c.prepare("SELECT tieuDe, noiDung, hash FROM thongbao_be WHERE studentId = 's1' AND loai = 'ke-hoach'").get());
  check('tin gia đình trỏ Hành trình của đúng bé, chỉ kể sự kiện (không mã, không ý kiến duyệt)',
    tin?.hash === '#/hanhtrinh/s1' && /Block 2/.test(tin.tieuDe) && !/2EL\.|2Mn\.|bài hát/.test(`${tin.tieuDe} ${tin.noiDung}`), tin);
  const MA_NHAT_KY = ['kehoachbe-dat-lich-block', 'kehoachbe-lich-rieng-be', 'kehoachbe-luu-block', 'kehoachbe-gui-duyet-block',
    'kehoachbe-rut-lai-block', 'kehoachbe-duyet-block', 'kehoachbe-mo-lai-block', 'kehoachbe-nhin-lai-block'];
  const thieu = MA_NHAT_KY.filter(a => !dem('SELECT COUNT(*) AS n FROM audit_log WHERE action = ?', a));
  check('mọi thao tác có dòng nhật ký đúng mã (8 mã)', thieu.length === 0, thieu);
  const nhanNk = fs.readFileSync(path.join(GOC, 'public', 'js', 'views', 'admin-nhat-ky.js'), 'utf8');
  check('8 mã có nhãn tiếng Việt ở màn Nhật ký thao tác', MA_NHAT_KY.every(a => new RegExp(`'${a}': '[^']+'`).test(nhanNk)),
    MA_NHAT_KY.filter(a => !nhanNk.includes(`'${a}'`)));

  // =========================================================================
  console.log('\n[H] Nạp lại làn có tuần chèn đời Đ275; trần 120 khi nạp tệp và khi sửa ở kho chung');
  // Làn ESL 3–4 kiểu Đ275: Block 1 từ tệp + tuần "Ôn tập" chèn sau Block 1 ·
  // Tuần 5 (soBlock NULL). Nạp tệp 5 tuần → củng cố Block 1 đứng sau "Ôn tập".
  csdl(DIR, c => {
    const them = c.prepare(`INSERT INTO kehoachbe_lotrinh_tuan (id, lua, linhVucCon, thuTu, ten, soBlock, soTuan, tuanChung, active, nguoiTao, taoLuc, capNhatLuc)
                            VALUES (?, '3-4', 'cam-giao-tiep', ?, ?, ?, ?, ?, 1, NULL, ?, ?)`);
    [1, 2, 3, 4, 5].forEach(t => them.run(`khlt_h_${t}`, t * 10, '', 1, t, t, LUC_CU, LUC_CU));
    them.run('khlt_h_ot', 60, 'Ôn tập', null, null, null, LUC_CU, LUC_CU);
  });
  const ESL_34 = (n) => tep(1, 'ESL', tuanDen(n, w => [[`1EL.${w}`, `Wave hello in style ${w} (made up)`]]));
  const h1 = await nap([ESL_34(5)]);
  let lanH = await lanCua('3-4', 'cam-giao-tiep');
  check('chuẩn bị: làn ESL 3–4 có tuần "Ôn tập" đời Đ275 sau Block 1 · Tuần 5, rồi hai tuần củng cố Block 1',
    h1.status === 200 && nhan(lanH).slice(4).join('|') === 'Block 1 · Tuần 5|Ôn tập|Củng cố 1|Củng cố 2', [h1.data, nhan(lanH)]);
  const h2 = await nap([ESL_34(10)]);
  lanH = await lanCua('3-4', 'cam-giao-tiep');
  check('nạp lại tệp 10 tuần: Block 2 · Tuần 1 đứng SAU "Ôn tập" và hai tuần củng cố của Block 1',
    h2.status === 200 && nhan(lanH).slice(4, 9).join('|') === 'Block 1 · Tuần 5|Ôn tập|Củng cố 1|Củng cố 2|Block 2 · Tuần 1', nhan(lanH));
  check('tuần "Ôn tập" đời Đ275 vẫn thuộc Block 1 (không bị lặng lẽ đổi block), cột soBlock vẫn NULL',
    lanH.tuan.find(t => t.id === 'khlt_h_ot')?.soBlockHieuLuc === 1 && soBlockCot('khlt_h_ot') === null, lanH.tuan.find(t => t.id === 'khlt_h_ot'));

  // Block 1 của lứa 5–6 đang đúng 120 mục tiêu (từ [A5]).
  const ky56 = await kyVong('5-6', 1);
  check('chuẩn bị: Block 1 lứa 5–6 đang có 120 mục tiêu khác nhau', ky56.size === 120, ky56.size);
  const KP_56_B1 = tep(3, 'KP', [[1, [['3KX.1', 'Look closely at a snail shell (made up)']]]]);
  const xemTran = await req('POST', `${LT}/nap-excel`, { cookie: QL, body: { tep: [KP_56_B1] } });
  const canhTran = (xemTran.data?.tep?.[0]?.canhBao || []).find(c => c.chan && /Block 1 của lứa 5–6 tuổi/.test(c.loi || ''));
  check('xem trước tệp thêm 1 mục tiêu mới vào Block 1 lứa 5–6 (đã 120) → cảnh báo chặn ngay ở xem trước',
    xemTran.status === 200 && !!canhTran && /120/.test(canhTran.loi), xemTran.data?.tep?.[0]?.canhBao);
  const luuTran = await nap([KP_56_B1]);
  check('lưu tệp đó → 400, không có mục tiêu 3KX.1, Block 1 vẫn 120',
    luuTran.status === 400 && dem("SELECT COUNT(*) AS n FROM kehoachbe_lotrinh_muctieu WHERE ma = '3KX.1'") === 0
      && (await kyVong('5-6', 1)).size === 120, luuTran.data);
  const KP_56_B2 = tep(3, 'KP', [[6, [['3KX.6', 'Notice puddles drying in the sun (made up)']]]]);
  const xemB2 = await req('POST', `${LT}/nap-excel`, { cookie: QL, body: { tep: [KP_56_B2] } });
  const luuB2 = await nap([KP_56_B2]);
  check('đối chứng: tệp chỉ thêm vào Block 2 lứa 5–6 → xem trước không chặn, lưu 200',
    xemB2.status === 200 && !(xemB2.data?.tep?.[0]?.canhBao || []).some(c => c.chan) && luuB2.status === 200, [xemB2.data?.tep?.[0]?.canhBao, luuB2.data]);
  // Đường sửa bài của kho chung không hiện lại được mục tiêu lộ trình (đường
  // đó không biết block, không biết trần 120).
  await suaMucTieu(id12, { active: false });
  const lap120b = await themMuc(cc2.id, { ten: 'Line up shells by size (made up)' });
  const quaKho = await req('PUT', `/api/kehoachbe/bai-hoc/${id12}`, { cookie: QL, body: { active: true } });
  check('kho chung: hiện lại mục tiêu lộ trình 3Mx.1.2 khi Block 1 đã 120 → 400, mục tiêu vẫn ẩn, Block 1 vẫn 120',
    lap120b.status === 200 && quaKho.status === 400 && ((await loTrinh()).mucTieu || {})[id12]?.active === false
      && (await kyVong('5-6', 1)).size === 120, quaKho.data);

  // =========================================================================
  console.log('\n[I] Lịch riêng: chọn block mà chưa chọn ngày');
  const khongNgay = await lichBe(GVNN, { studentId: 's4', blockBatDau: 2 });
  check('lịch riêng chỉ có "Block 2", không có ngày bắt đầu → 400 "Chọn ngày bé bắt đầu block này", không ghi dòng nào',
    khongNgay.status === 400 && /^Chọn ngày bé bắt đầu block này/.test(khongNgay.data?.error || '')
      && dem("SELECT COUNT(*) AS n FROM kehoachbe_block_lich_be WHERE studentId = 's4'") === 0, khongNgay.data);
  const ngayRong = await lichBe(GVNN, { studentId: 's4', blockBatDau: 2, ngayBatDau: '' });
  check('ngày bắt đầu gửi rỗng → 400 cùng câu', ngayRong.status === 400 && /^Chọn ngày bé bắt đầu block này/.test(ngayRong.data?.error || ''), ngayRong.data);
  const boKhongCo = await lichBe(GVNN, { studentId: 's4', boRieng: true });
  check('"Về lịch của nhóm" khi chưa có lịch riêng → 200 (không đòi ngày)', boKhongCo.status === 200, boKhongCo.data);

  // =========================================================================
  console.log('\n[L] Lịch riêng chỉ chọn lứa (bé thiếu ngày sinh): để trống ngày thì bé theo lịch của nhóm');
  const blockNhomC1 = (await req('GET', `${BL}/lich?classId=c1`, { cookie: QL })).data?.cacBlock?.find(c => c.hienTai)?.soBlock;
  // Màn cũ trong điện thoại luôn gửi kèm ô "Bé đang học" dù ô ngày để trống.
  const chiLua = await lichBe(QL, { studentId: 's6', blockBatDau: 1, ngayBatDau: '', lua: '4-5', lyDo: '' });
  const s6l = await xemBlock('s6', QL);
  check('ngày trống, chọn lứa 4–5 (kèm "Block 1" của màn cũ) → 200; bé theo lịch nhóm, block đang học đúng block của nhóm',
    chiLua.status === 200 && chiLua.data.be?.lua === '4-5' && chiLua.data.be.rieng?.ngayBatDau === ''
      && s6l.data.lich?.nguon === 'nhom' && !!blockNhomC1 && s6l.data.block?.soBlock === blockNhomC1
      && chiLua.data.be.blockHienTai?.soBlock === blockNhomC1, [chiLua.data, s6l.data?.lich, blockNhomC1]);
  const LY_DO_S6 = 'Chờ gia đình bổ sung giấy khai sinh (thử)';
  const chiLyDo = await lichBe(QL, { studentId: 's6', blockBatDau: 1, ngayBatDau: '', lua: '4-5', lyDo: LY_DO_S6 });
  check('chỉ đổi lý do của lịch riêng chỉ có lứa → 200, lý do lưu, bé vẫn theo block của nhóm',
    chiLyDo.status === 200 && chiLyDo.data.be?.rieng?.lyDo === LY_DO_S6 && chiLyDo.data.be.blockHienTai?.soBlock === blockNhomC1, chiLyDo.data);
  const doiLuaS6 = await lichBe(QL, { studentId: 's6', blockBatDau: 1, ngayBatDau: '', lua: '3-4', lyDo: LY_DO_S6 });
  const s6l2 = await xemBlock('s6', QL);
  check('chỉ đổi lứa → 200, lứa 3–4, vẫn theo lịch nhóm',
    doiLuaS6.status === 200 && doiLuaS6.data.be?.lua === '3-4' && s6l2.data.lua === '3-4' && s6l2.data.lich?.nguon === 'nhom', [doiLuaS6.data, s6l2.data?.lich]);
  const khongGiMoi = await lichBe(QL, { studentId: 's6', blockBatDau: 3, ngayBatDau: '' });
  check('chỉ có "Block 3", ngày trống, không đổi gì khác → vẫn 400 "Chọn ngày bé bắt đầu block này", lịch riêng giữ nguyên',
    khongGiMoi.status === 400 && /^Chọn ngày bé bắt đầu block này/.test(khongGiMoi.data?.error || '')
      && csdl(DIR, c => c.prepare("SELECT lua FROM kehoachbe_block_lich_be WHERE studentId = 's6' AND active = 1").get())?.lua === '3-4', khongGiMoi.data);
  await lichBe(QL, { studentId: 's6', boRieng: true });

  // =========================================================================
  console.log('\n[J] Block đã qua: mở lại + duyệt lại không chụp lại, không đổi khoảng ngày');
  const banB1Truoc = banDb(KE1B1);
  const banB1TatTruoc = banDb(KE1B1, 0);
  const ngayB1Truoc = { tuNgay: keDb(KE1B1).tuNgay, denNgay: keDb(KE1B1).denNgay };
  const ID_M = idMa('2EL.2');
  const elLan = await lanCua('4-5', 'cam-giao-tiep');
  const elB1T2 = elLan.tuan.find(t => t.nhan === 'Block 1 · Tuần 2');
  const elB1T3 = elLan.tuan.find(t => t.nhan === 'Block 1 · Tuần 3');
  const boM = await req('POST', `${LT}/tuan/${elB1T2.id}/bo-muc`, { cookie: QL, body: { baiHocId: ID_M } });
  const themN = await themMuc(elB1T3.id, { ten: 'Clap a brand new rhythm (made up)' });
  const ID_N = themN.data?.tuan?.muc?.find(m => !banB1Truoc.has(m.baiHocId))?.baiHocId;
  // Lịch của s1 đổi (lịch riêng lùi 7 ngày) — Block 1 vẫn đã qua.
  const lui = await lichBe(GVNN, { studentId: 's1', blockBatDau: 1, ngayBatDau: cong(D0, -7), lyDo: 'Đổi lịch (thử)' });
  check('chuẩn bị: bản Block 1 có 2EL.2; văn phòng bỏ 2EL.2 khỏi tuần, thêm mục mới vào Block 1 · Tuần 3; lịch của bé lùi 7 ngày',
    banB1Truoc.has(ID_M) && boM.status === 200 && themN.status === 200 && !!ID_N && lui.status === 200, [boM.data, themN.data, lui.data]);
  const moB1 = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE1B1, lyDo: 'Sửa lời nhắn (thử)' } });
  const luuB1b = await luuBlock(GVNN, { studentId: 's1', soBlock: 1, ghiChu: 'Block 1, lời nhắn sửa lại (thử)' });
  const guiB1 = await guiDuyet(GVNN, { studentId: 's1', soBlock: 1 });
  check('lưu / gửi lại kế hoạch Block 1 đã qua → không đổi khoảng ngày',
    moB1.status === 200 && luuB1b.status === 200 && guiB1.status === 200
      && keDb(KE1B1).tuNgay === ngayB1Truoc.tuNgay && keDb(KE1B1).denNgay === ngayB1Truoc.denNgay, [keDb(KE1B1), ngayB1Truoc]);
  const dB1b = await duyet(QL, [KE1B1]);
  const kB1b = await xemBlock('s1', GVNN, '&soBlock=1');
  check('duyệt lại → đã duyệt, lời nhắn mới; bản chụp ĐỨNG YÊN (2EL.2 còn, mục mới không vào)',
    dB1b.status === 200 && keDb(KE1B1).trangThai === 'da-duyet' && keDb(KE1B1).ghiChu === 'Block 1, lời nhắn sửa lại (thử)'
      && bang(banDb(KE1B1), banB1Truoc) && bang(banDb(KE1B1, 0), banB1TatTruoc) && banDb(KE1B1).has(ID_M) && !banDb(KE1B1).has(ID_N),
    [[...banDb(KE1B1)].length, banB1Truoc.size, banDb(KE1B1).has(ID_N)]);
  check('khoảng ngày của kế hoạch Block 1 giữ nguyên; màn cô đọc bản chụp với khoảng ngày cũ',
    keDb(KE1B1).tuNgay === ngayB1Truoc.tuNgay && keDb(KE1B1).denNgay === ngayB1Truoc.denNgay
      && kB1b.data.block?.tuNgay === ngayB1Truoc.tuNgay && idsCua(kB1b.data.block).has(ID_M) && !idsCua(kB1b.data.block).has(ID_N),
    [keDb(KE1B1), kB1b.data.block?.tuNgay]);
  await lichBe(GVNN, { studentId: 's1', boRieng: true });

  // =========================================================================
  console.log('\n[N] Block đã qua mở lại, đang soạn: màn cô và tập nhìn lại đọc bản chụp, không đọc lộ trình hôm nay');
  const ID_X = idMa('2EL.3');
  const boX = await req('POST', `${LT}/tuan/${elB1T3.id}/bo-muc`, { cookie: QL, body: { baiHocId: ID_X } });
  // Bỏ thêm 2EL.4 để lộ trình hôm nay của Block 1 ít hơn bản chụp một mục.
  const elB1T4 = elLan.tuan.find(t => t.nhan === 'Block 1 · Tuần 4');
  const boY = await req('POST', `${LT}/tuan/${elB1T4.id}/bo-muc`, { cookie: QL, body: { baiHocId: idMa('2EL.4') } });
  const moN = await req('POST', `${BL}/mo-lai`, { cookie: QL, body: { id: KE1B1, lyDo: 'Sửa lời nhắn lần hai (thử)' } });
  const banN = banDb(KE1B1);
  check('chuẩn bị: kế hoạch Block 1 đã qua về nháp; bản chụp có 2EL.2, 2EL.3 (lộ trình đã bỏ cả hai, chưa có nhìn lại), không có mục mới',
    boX.status === 200 && boY.status === 200 && moN.status === 200 && keDb(KE1B1).trangThai === 'nhap' && banN.has(ID_M) && banN.has(ID_X) && !banN.has(ID_N)
      && dem('SELECT COUNT(*) AS n FROM kehoachbe_block_nhin_lai WHERE keBlockId = ? AND baiHocId IN (?, ?)', KE1B1, ID_M, ID_X) === 0,
    [boX.data, moN.data, keDb(KE1B1)?.trangThai]);
  const kN = await xemBlock('s1', GVNN, '&soBlock=1');
  check('màn cô (nháp sau mở lại): mục tiêu đúng bằng bản chụp — 2EL.2 còn, mục mới của lộ trình không lẫn vào',
    kN.status === 200 && kN.data.ke?.trangThai === 'nhap' && bang(idsCua(kN.data.block), banN), [idsCua(kN.data.block).size, banN.size]);
  const nlX = await nhinLai(GVNN, { id: KE1B1, muc: [{ baiHocId: ID_X, mucDo: 'chua-day' }] });
  const nlN = await nhinLai(GVNN, { id: KE1B1, muc: [{ baiHocId: ID_N, mucDo: 'chua-day' }] });
  check('nhìn lại khi đang nháp: mục của bản chụp ghi được (200); mục chỉ có trong lộ trình hôm nay → 400',
    nlX.status === 200 && nlN.status === 400, [nlX.data, nlN.data]);
  const guiN = await guiDuyet(GVNN, { studentId: 's1', soBlock: 1 });
  const cdN = ((await req('GET', `${BL}/cho-duyet`, { cookie: QL })).data?.nhom || []).flatMap(n => n.ds).find(d => d.id === KE1B1);
  check('gửi lại → màn duyệt đếm mục tiêu theo bản chụp (lộ trình hôm nay của Block 1 ít hơn một mục)',
    guiN.status === 200 && cdN?.soMucTieu === banN.size && (await kyVong('4-5', 1)).size !== banN.size, [cdN?.soMucTieu, banN.size]);
  const dN = await duyet(QL, [KE1B1]);
  check('duyệt lại → bản chụp đứng yên', dN.status === 200 && keDb(KE1B1).trangThai === 'da-duyet' && bang(banDb(KE1B1), banN), dN.data);

  // =========================================================================
  console.log('\n[K] Năm học: kế hoạch block năm trước không chặn năm nay');
  const namHocCua = (d) => { const y = Number(d.slice(0, 4)); return Number(d.slice(5, 7)) >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`; };
  const NAM_CU = cong(D0, -371);   // 53 tuần trước — chắc chắn năm học trước
  // Năm học là của NHÓM LỚP (cột `year`, đổi khi chuyển năm học): nhóm c3 đóng
  // vai nhóm của năm học trước.
  const NAM_NAY = csdl(DIR, c => c.prepare("SELECT year FROM classes WHERE id = 'c1'").get().year);
  const NAM_TRUOC = `${Number(NAM_NAY.slice(0, 4)) - 1}-${NAM_NAY.slice(0, 4)}`;
  const chuyenNhom = (sid, classId) => req('PUT', `/api/admin/students/${sid}`, { cookie: QL, body: { classId } });
  const namC3 = await req('PUT', '/api/admin/classes/c3', { cookie: QL, body: { year: NAM_TRUOC } });
  const khai3 = await req('PUT', '/api/admin/classes/c3/lua-tuoi', { cookie: QL, body: { lua: 'mau-giao' } });
  const sang3 = await chuyenNhom('s5', 'c3');
  const lich3 = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c3', ngayBatDau: NAM_CU } });
  const s5Cu = await xemBlock('s5', QL);
  check('chuẩn bị: s5 ở nhóm năm trước (năm học trước, khai mẫu giáo, Block 1 bắt đầu 53 tuần trước), lứa 3–4, năm học của nhóm đó',
    /^\d{4}-\d{4}$/.test(NAM_NAY) && namC3.status === 200 && khai3.status === 200 && sang3.status === 200 && lich3.status === 200
      && s5Cu.data.lua === '3-4' && s5Cu.data.namHoc === NAM_TRUOC, [s5Cu.data?.lua, s5Cu.data?.namHoc, NAM_NAY]);
  await luuBlock(QL2, { studentId: 's5', soBlock: 1, ghiChu: 'Năm trước (thử)' });
  await guiDuyet(QL2, { studentId: 's5', soBlock: 1 });
  const KE_CU = (await xemBlock('s5', QL, '&soBlock=1')).data?.ke?.id;
  const dCu = await duyet(QL, [KE_CU]);
  await luuBlock(QL2, { studentId: 's5', soBlock: 2, ghiChu: 'Năm trước B2 (thử)' });
  await guiDuyet(QL2, { studentId: 's5', soBlock: 2 });
  const KE_CU2 = (await xemBlock('s5', QL, '&soBlock=2')).data?.ke?.id;
  check('năm trước: Block 1 đã duyệt, Block 2 chờ duyệt; dòng mang năm học của lịch năm trước',
    dCu.status === 200 && keDb(KE_CU)?.trangThai === 'da-duyet' && keDb(KE_CU2)?.trangThai === 'cho-duyet'
      && keDb(KE_CU).namHoc === NAM_TRUOC && keDb(KE_CU2).namHoc === NAM_TRUOC, [keDb(KE_CU), keDb(KE_CU2)]);

  const ve1 = await chuyenNhom('s5', 'c1');
  const s5Moi = await xemBlock('s5', GVNN, '&soBlock=1');
  check('sang nhóm năm nay (cùng lứa 3–4): GET Block 1 → chưa có kế hoạch năm nay (không trả kế hoạch năm trước)',
    ve1.status === 200 && s5Moi.status === 200 && s5Moi.data.lua === '3-4' && s5Moi.data.namHoc === NAM_NAY
      && s5Moi.data.ke === null && !s5Moi.data.cacBlock.some(c => c.ke), [s5Moi.data?.ke, s5Moi.data?.namHoc]);
  check('kế hoạch năm trước vẫn trong danh sách đã lập (lịch sử), kèm năm học',
    s5Moi.data.cacKe.some(k => k.id === KE_CU && k.namHoc === NAM_TRUOC && k.trangThai === 'da-duyet'), s5Moi.data.cacKe);
  const luuMoi = await luuBlock(GVNN, { studentId: 's5', soBlock: 1, ghiChu: 'Năm nay (thử)' });
  const KE_MOI = luuMoi.data?.ke?.id;
  const guiMoi = await guiDuyet(GVNN, { studentId: 's5', soBlock: 1 });
  check('lưu / gửi duyệt Block 1 năm nay → 200, kế hoạch MỚI; kế hoạch năm trước không đổi',
    luuMoi.status === 200 && KE_MOI && KE_MOI !== KE_CU && guiMoi.status === 200 && guiMoi.data.daGui === 1
      && keDb(KE_MOI).namHoc === NAM_NAY && keDb(KE_CU).trangThai === 'da-duyet' && keDb(KE_CU).ghiChu === 'Năm trước (thử)',
    [luuMoi.data, guiMoi.data]);
  const the1 = await req('GET', `${BL}/lich?classId=c1`, { cookie: GVNN });
  const hangS5 = (the1.data?.be || []).find(b => b.studentId === 's5');
  check('thẻ nhóm: s5 đang Block 2 năm nay — không hiện kế hoạch Block 2 năm trước',
    hangS5?.blockHienTai?.soBlock === 2 && hangS5.ke === null, hangS5);
  const cdNam = await req('GET', `${BL}/cho-duyet`, { cookie: QL });
  const cdS5 = (cdNam.data?.nhom || []).flatMap(n => n.ds).filter(d => d.studentId === 's5');
  check('màn duyệt: chỉ kế hoạch năm nay của s5 (Block 1), kèm năm học; bản chờ của năm trước không lẫn vào',
    cdS5.length === 1 && cdS5[0].id === KE_MOI && cdS5[0].namHoc === NAM_NAY, cdS5);

  // Đổi nhóm giữa năm học (nhóm khác, cùng năm) → tìm lại đúng kế hoạch đang dở.
  await req('PUT', '/api/admin/classes/c3', { cookie: QL, body: { year: NAM_NAY } });
  await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c3', ngayBatDau: D0 } });
  await chuyenNhom('s5', 'c3');
  const giuaNam = await xemBlock('s5', QL, '&soBlock=1');
  check('đổi nhóm giữa năm (Block 1 cùng năm học) → vẫn đúng kế hoạch năm nay đang chờ duyệt',
    giuaNam.data?.ke?.id === KE_MOI && giuaNam.data.ke.trangThai === 'cho-duyet', giuaNam.data?.ke);
  const D0b = namHocCua(cong(D0, -7)) === namHocCua(D0) ? cong(D0, -7) : cong(D0, 7);
  await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c3', ngayBatDau: D0b } });
  const sauSua = await xemBlock('s5', QL, '&soBlock=1');
  check('sửa ngày bắt đầu Block 1 trong cùng năm học → vẫn đúng kế hoạch đó',
    sauSua.data?.ke?.id === KE_MOI && sauSua.data.namHoc === NAM_NAY, sauSua.data?.ke);
  check('chỉ mục duy nhất theo năm học; tên chỉ mục cũ không còn được tạo',
    dem("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'index' AND name = 'kehoachbe_block_kh_mot'") === 0
      && dem("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'index' AND name = 'kehoachbe_block_kh_nam' AND sql LIKE '%namHoc%'") === 1);
  await chuyenNhom('s5', 'c1');

  // =========================================================================
  console.log('\n[M] Năm học theo nhóm lớp: dời ngày Block 1 qua mốc 01/08 không làm mất kế hoạch');
  const namC2 = csdl(DIR, c => c.prepare("SELECT year FROM classes WHERE id = 'c2'").get().year);
  const Y = namC2.slice(0, 4);
  const beC2 = csdl(DIR, c => c.prepare("SELECT id FROM students WHERE classId = 'c2' AND active = 1 ORDER BY id").all().map(r => r.id));
  // Lứa giữ cố định (lịch riêng chỉ có lứa) — đổi ngày không làm bé đổi làn.
  for (const sid of beC2) await lichBe(QL, { studentId: sid, lua: '4-5', lyDo: 'Giữ lứa cho bài thử (thử)' });
  const datA = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c2', ngayBatDau: `${Y}-08-03` } });
  const guiA = await guiDuyet(QL2, { classId: 'c2' });
  const truocM = {};
  for (const sid of beC2) truocM[sid] = (await xemBlock(sid, QL)).data;
  const keM = (sid) => truocM[sid]?.ke?.id;
  const dM = await duyet(QL, [keM(beC2[0])]);
  const choC2 = async () => new Set(((await req('GET', `${BL}/cho-duyet`, { cookie: QL })).data?.nhom || [])
    .flatMap(n => n.ds).filter(d => beC2.includes(d.studentId)).map(d => d.id));
  const cho0 = await choC2();
  const huy0 = await huyHieu(QL);
  check(`chuẩn bị: nhóm c2 (năm học ${namC2}) Block 1 từ 03/08; ${beC2.length} bé gửi duyệt, một bản đã duyệt, còn lại chờ duyệt`,
    beC2.length >= 2 && datA.status === 200 && guiA.data?.daGui === beC2.length && dM.status === 200
      && beC2.every(sid => keM(sid) && truocM[sid].namHoc === namC2) && cho0.size === beC2.length - 1, [guiA.data, cho0.size]);
  const datB = await req('PUT', `${BL}/lich`, { cookie: QL, body: { classId: 'c2', ngayBatDau: `${Y}-07-27` } });
  const sauM = {};
  for (const sid of beC2) sauM[sid] = (await xemBlock(sid, QL, `&soBlock=${truocM[sid].block.soBlock}`)).data;
  check('dời Block 1 sang 27/07 (qua mốc 01/08) → mỗi bé vẫn đúng kế hoạch cũ, cùng năm học của nhóm',
    datB.status === 200 && beC2.every(sid => sauM[sid]?.ke?.id === keM(sid) && sauM[sid].namHoc === namC2),
    beC2.map(sid => [sauM[sid]?.ke?.id, keM(sid), sauM[sid]?.namHoc]));
  const cho1 = await choC2();
  check('bản chờ duyệt vẫn ở màn Duyệt, số trên huy hiệu không đổi',
    cho1.size === cho0.size && [...cho0].every(id => cho1.has(id)) && await huyHieu(QL) === huy0, [cho1.size, cho0.size, huy0]);
  const guiB = await guiDuyet(QL2, { classId: 'c2' });
  const trung = csdl(DIR, c => c.prepare(`SELECT COUNT(*) AS n FROM (SELECT studentId FROM kehoachbe_block_kh
      WHERE studentId IN (${beC2.map(() => '?').join(',')}) GROUP BY studentId, lua, soBlock HAVING COUNT(*) > 1)`).get(...beC2).n);
  const namKhac = csdl(DIR, c => c.prepare(`SELECT COUNT(*) AS n FROM kehoachbe_block_kh
      WHERE studentId IN (${beC2.map(() => '?').join(',')}) AND namHoc <> ?`).get(...beC2, namC2).n);
  check('gửi duyệt cả nhóm lần nữa → 200, không sinh bản thứ hai cho cùng block, mọi bản mang năm học của nhóm',
    guiB.status === 200 && trung === 0 && namKhac === 0, [guiB.data, trung, namKhac]);

  // =========================================================================
  // Phản hồi trường 09/12 mục 6: sửa được ngày bắt đầu VÀ ngày kết thúc của
  // từng block (nghỉ Tết làm một block chỉ còn 5 tuần học). 7 tuần vẫn là mặc
  // định; lịch không chỉnh block nào đọc y như cũ.
  console.log('\n[P] Ngày riêng từng block: lịch nhóm, lịch riêng, kiểm hợp lệ, kế hoạch theo ngày mới');
  {
    const duNgay = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
    const lichC1 = async () => (await req('GET', `${BL}/lich?classId=c1`, { cookie: GVNN })).data || {};
    const khoangDs = (ds) => (ds || []).map(b => `${b.soBlock}:${b.tuNgay}~${b.denNgay}`).join(' ');
    const macDinh = (b) => `${b}:${cong(D0, (b - 1) * 49)}~${cong(D0, (b - 1) * 49 + 48)}`;
    const l0 = await lichC1();
    check('chưa chỉnh block nào: ngayRieng rỗng, 6 block liền nhau mỗi block 49 ngày (y như cũ)',
      Array.isArray(l0.ngayRieng) && l0.ngayRieng.length === 0 && l0.lich?.ngayBatDau === D0
        && khoangDs(l0.cacBlock) === [1, 2, 3, 4, 5, 6].map(macDinh).join(' '), [l0.ngayRieng, l0.cacBlock]);
    // s1 có kế hoạch Block 4 (nháp) trước khi đổi ngày — ngày của nó phải theo.
    const luuB4 = await luuBlock(GVNN, { studentId: 's1', soBlock: 4, ghiChu: 'Block 4 (thử)' });
    const KE_B4 = luuB4.data?.ke?.id;
    check('chuẩn bị: kế hoạch Block 4 của s1 mang khoảng ngày mặc định',
      luuB4.status === 200 && keDb(KE_B4)?.tuNgay === cong(D0, 147) && keDb(KE_B4)?.denNgay === cong(D0, 195), luuB4.data);
    const datMoc = (cacBlock, them = {}) => datLich(GVNN, { ngayBatDau: D0, soTuanBlock: 7, cacBlock, ...them });
    const B3 = { soBlock: 3, tuNgay: cong(D0, 98), denNgay: cong(D0, 132) };     // 5 tuần
    const B4 = { soBlock: 4, tuNgay: cong(D0, 147), denNgay: cong(D0, 195) };    // sau 2 tuần nghỉ Tết
    const tet = await datMoc([B3, B4]);
    check('Block 3 còn 5 tuần, Block 4 bắt đầu sau 2 tuần nghỉ → 200; Block 5, 6 nối liền Block 4, đủ 7 tuần',
      tet.status === 200 && khoangDs(tet.data.cacBlock) === [macDinh(1), macDinh(2), `3:${cong(D0, 98)}~${cong(D0, 132)}`,
        `4:${cong(D0, 147)}~${cong(D0, 195)}`, `5:${cong(D0, 196)}~${cong(D0, 244)}`, `6:${cong(D0, 245)}~${cong(D0, 293)}`].join(' '),
      [tet.data?.error, tet.data?.cacBlock]);
    check('chỉ Block 3, Block 4 lưu thành ngày riêng (Block 5, 6 theo mặc định)',
      (tet.data.ngayRieng || []).map(x => x.soBlock).join() === '3,4', tet.data.ngayRieng);
    check('nhật ký "kehoachbe-dat-lich-block" ghi ngày riêng từng block',
      dem("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'kehoachbe-dat-lich-block' AND detail LIKE '%ngayRieng%' AND detail LIKE ?",
        `%${cong(D0, 132)}%`) === 1);
    const s1P = await xemBlock('s1', GVNN, '&soBlock=3');
    check('kế hoạch của bé (GET /block) đọc khoảng ngày mới: Block 3 kết thúc sau 5 tuần',
      s1P.data.block?.tuNgay === cong(D0, 98) && s1P.data.block?.denNgay === cong(D0, 132)
        && s1P.data.cacBlock.find(c => c.soBlock === 4)?.tuNgay === cong(D0, 147), s1P.data?.block);
    check('kế hoạch Block 4 đã lập của s1 theo ngày mới (hai cột ngày gia đình và báo cáo đọc)',
      keDb(KE_B4).tuNgay === cong(D0, 147) && keDb(KE_B4).denNgay === cong(D0, 195), keDb(KE_B4));

    const truocLoi = khoangDs((await lichC1()).cacBlock);
    const nguoc = await datMoc([{ soBlock: 3, tuNgay: cong(D0, 98), denNgay: cong(D0, 90) }]);
    const chong = await datMoc([B3, { soBlock: 4, tuNgay: cong(D0, 130), denNgay: cong(D0, 180) }]);
    const sai = await datMoc([{ soBlock: 3, tuNgay: '2027-02-30', denNgay: cong(D0, 132) }]);
    const ngoai = await datMoc([{ soBlock: 9, tuNgay: cong(D0, 400), denNgay: cong(D0, 420) }]);
    const dauLech = await datMoc([{ soBlock: 1, tuNgay: cong(D0, 3), denNgay: cong(D0, 48) }]);
    check('ngày kết thúc trước ngày bắt đầu → 400 "Block 3: ngày kết thúc phải từ ngày bắt đầu (…) trở đi"',
      nguoc.status === 400 && nguoc.data?.error === `Block 3: ngày kết thúc phải từ ngày bắt đầu (${duNgay(cong(D0, 98))}) trở đi`, nguoc.data);
    check('Block 4 chồng lên Block 3 → 400 "Block 4 phải bắt đầu sau ngày kết thúc của Block 3 (…)"',
      chong.status === 400 && chong.data?.error === `Block 4 phải bắt đầu sau ngày kết thúc của Block 3 (${duNgay(cong(D0, 132))})`, chong.data);
    check('ngày không có thật / block ngoài lộ trình / Block 1 lệch ngày bắt đầu → 400 tiếng Việt',
      sai.status === 400 && /cần dạng ngày/.test(sai.data?.error || '') && ngoai.status === 400 && ngoai.data?.error === 'Block chỉ từ 1 đến 6'
        && dauLech.status === 400 && /Block 1 bắt đầu đúng ngày bắt đầu đã chọn/.test(dauLech.data?.error || ''), [sai.data, ngoai.data, dauLech.data]);
    check('lần lưu lỗi không đổi gì', khoangDs((await lichC1()).cacBlock) === truocLoi);

    // App cũ (không gửi cacBlock): giữ ngày riêng; đổi ngày bắt đầu mà chồng lên block đã chỉnh → 400.
    const cuGiu = await datLich(GVNN, { ngayBatDau: D0, soTuanBlock: 7 });
    const cuChong = await datLich(GVNN, { ngayBatDau: cong(D0, 70), soTuanBlock: 7 });
    check('app cũ lưu lại lịch (không gửi ngày từng block) → ngày riêng giữ nguyên',
      cuGiu.status === 200 && khoangDs(cuGiu.data.cacBlock) === truocLoi, cuGiu.data?.cacBlock);
    check('app cũ dời ngày bắt đầu làm Block 2 chồng lên Block 3 đã chỉnh → 400, chỉ chỗ sửa',
      cuChong.status === 400 && /Block 3 phải bắt đầu sau ngày kết thúc của Block 2/.test(cuChong.data?.error || '')
        && /sửa ngày từng block ở "Sửa lịch"/.test(cuChong.data?.error || '') && (await lichC1()).lich?.ngayBatDau === D0, cuChong.data);

    // Block 2 (đang học, s1 có kế hoạch đã duyệt) kéo dài thêm một tuần.
    const dai = await datMoc([{ soBlock: 2, tuNgay: cong(D0, 49), denNgay: cong(D0, 104) }]);
    const ph = await req('GET', '/api/hanhtrinh?studentId=s1', { cookie: PH });
    const blkPh = [ph.data?.keHoachBlock, ...((ph.data?.keHoachBlock || {}).khac || [])].find(k => k && k.tenBlock === 'Block 2');
    check('Block 2 kéo dài 8 tuần → Block 3 nối liền sau; màn gia đình đọc kế hoạch Block 2 đã duyệt với ngày kết thúc mới',
      dai.status === 200 && dai.data.cacBlock.find(b => b.soBlock === 3)?.tuNgay === cong(D0, 105)
        && ph.status === 200 && blkPh?.tuNgay === cong(D0, 49) && blkPh?.denNgay === cong(D0, 104), [dai.data?.cacBlock, blkPh]);
    const veMacDinh = await datMoc([]);
    check('"Về mặc định" (cacBlock rỗng) → hết ngày riêng, lịch y như trước; dòng cũ giữ làm vết (active = 0)',
      veMacDinh.status === 200 && veMacDinh.data.ngayRieng.length === 0 && khoangDs(veMacDinh.data.cacBlock) === [1, 2, 3, 4, 5, 6].map(macDinh).join(' ')
        && dem("SELECT COUNT(*) AS n FROM kehoachbe_block_lich_moc WHERE classId = 'c1' AND studentId = '' AND active = 0") >= 2,
      veMacDinh.data?.cacBlock);
    check('kế hoạch Block 2 (đã duyệt, chưa qua) và Block 4 về lại ngày mặc định',
      keDb(KE1).denNgay === cong(D0, 97) && keDb(KE_B4).tuNgay === cong(D0, 147), [keDb(KE1), keDb(KE_B4)]);

    // Lịch riêng của bé: ngày từng block riêng của bé, không đụng lịch nhóm.
    // Hôm nay rơi vào kỳ nghỉ giữa Block 2 và Block 3 của bé → block đang học là Block 3 (sắp tới).
    const R0 = cong(homNay, -14);
    const rP = await lichBe(GVNN, { studentId: 's4', blockBatDau: 2, ngayBatDau: R0, lyDo: 'Bé vào giữa năm (thử)',
      cacBlock: [{ soBlock: 2, tuNgay: R0, denNgay: cong(R0, 10) }, { soBlock: 3, tuNgay: cong(R0, 21), denNgay: cong(R0, 69) }] });
    const s4P = await xemBlock('s4');
    check('lịch riêng: Block 2 của bé chưa tới 2 tuần, Block 3 sau kỳ nghỉ, Block 4 nối liền → 200; lịch nhóm không đổi',
      rP.status === 200 && khoangDs(s4P.data.cacBlock).startsWith(`2:${R0}~${cong(R0, 10)} 3:${cong(R0, 21)}~${cong(R0, 69)} 4:${cong(R0, 70)}~${cong(R0, 118)}`)
        && (rP.data.be?.rieng?.ngayRieng || []).map(x => x.soBlock).join() === '2,3'
        && (await lichC1()).ngayRieng.length === 0, [rP.data, s4P.data?.cacBlock]);
    check('hôm nay nằm giữa hai block (kỳ nghỉ) → block đang học là block sắp tới (Block 3)',
      s4P.data.cacBlock.filter(b => b.hienTai).map(b => b.soBlock).join() === '3' && s4P.data.block?.soBlock === 3
        && rP.data.be?.blockHienTai?.soBlock === 3, s4P.data?.cacBlock);
    const rChong = await lichBe(GVNN, { studentId: 's4', blockBatDau: 2, ngayBatDau: R0,
      cacBlock: [{ soBlock: 2, tuNgay: R0, denNgay: cong(R0, 40) }, { soBlock: 3, tuNgay: cong(R0, 35), denNgay: cong(R0, 83) }] });
    const rKhongNgay = await lichBe(QL, { studentId: 's6', lua: '4-5', ngayBatDau: '',
      cacBlock: [{ soBlock: 1, tuNgay: R0, denNgay: cong(R0, 20) }] });
    check('lịch riêng chồng block → 400; chưa chọn ngày bắt đầu mà gửi ngày từng block → 400',
      rChong.status === 400 && /Block 3 phải bắt đầu sau/.test(rChong.data?.error || '')
        && rKhongNgay.status === 400 && /Chọn ngày bé bắt đầu block trước/.test(rKhongNgay.data?.error || ''), [rChong.data, rKhongNgay.data]);
    check('nhật ký "kehoachbe-lich-rieng-be" ghi ngày riêng từng block',
      dem("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'kehoachbe-lich-rieng-be' AND detail LIKE '%ngayRieng%'") >= 1);
    const boP = await lichBe(GVNN, { studentId: 's4', boRieng: true });
    const s4N = await xemBlock('s4');
    check('"Về lịch của nhóm" → bé theo ngày của nhóm, ngày riêng từng block của bé thôi áp',
      boP.status === 200 && s4N.data.lich?.nguon === 'nhom' && khoangDs(s4N.data.cacBlock) === [1, 2, 3, 4, 5, 6].map(macDinh).join(' ')
        && dem("SELECT COUNT(*) AS n FROM kehoachbe_block_lich_moc WHERE studentId = 's4' AND active = 1") === 0, s4N.data?.cacBlock);
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
