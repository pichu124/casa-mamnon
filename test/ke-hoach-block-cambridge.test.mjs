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
//         lại tuần, đổi chỗ qua ranh → 400 tiếng Việt khi vượt.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC,
} from './_chung.mjs';
import Database from 'better-sqlite3';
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
} finally {
  sv.dung();
  donThuMucTam(DIR);
}

tongKet();
