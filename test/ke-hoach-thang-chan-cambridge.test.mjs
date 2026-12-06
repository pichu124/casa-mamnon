// Bài canh MÁY CHỦ CHẶN PHẦN CAMBRIDGE MỚI CỦA KẾ HOẠCH THÁNG (Đ277, U3).
//
// Chạy bằng:  node test/ke-hoach-thang-chan-cambridge.test.mjs
//
// Chủ dự án (06/12, "3 chặn"): Cambridge nay lập theo block. Bản mới đã ẩn lối
// lập theo tháng, nhưng app cũ còn trong điện thoại vẫn gửi được bài / việc
// Cambridge vào kế hoạch tháng. Bé thuộc lứa đã nạp lộ trình thì máy chủ từ
// chối THÊM MỚI; mục đã có giữ nguyên.
//
//   [1] App cũ thêm bài / việc Cambridge mới cho bé lứa đã nạp → 400 tiếng
//       Việt, không ghi gì; tích mục tiêu lộ trình qua tab Cambridge → 400.
//   [2] Lưu lại kế hoạch kèm mục Cambridge CŨ (sửa phần Montessori) → 200, mục
//       cũ còn; lưu theo tab Montessori → 200.
//   [3] Bé lứa CHƯA nạp lộ trình → thêm Cambridge mới vẫn 200.
//   [4] "Chép tháng trước": bỏ phần Cambridge của bé lứa đã nạp, phần khác vẫn
//       chép, kể tên; bé lứa chưa nạp chép đủ.
//   [5] "Đặt cả nhóm": cùng luật; cả lượt chỉ có Cambridge mà không bé nào
//       nhận được → 400, không ghi dòng nào.
//   [6] Đề xuất sửa: bản sửa thêm Cambridge mới → 400; giữ bài cũ → 201; đề
//       xuất gửi từ trước khi nạp mà thêm Cambridge mới → quản lý duyệt 400.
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
const CONG = Number(process.env.TEST_PORT || 47377);

// Tháng xa trong tương lai: không đụng kế hoạch mẫu của tháng này. Lứa của bé
// tính theo hôm nay (không có lịch block), ngày sinh mẫu cũng tính lùi từ hôm
// nay — nên kết quả không phụ thuộc thứ trong tuần.
const T_GOC = '2030-01';     // nguồn của "Chép tháng trước"
const T_CHEP = '2030-02';    // đích chép (tháng gần nhất trước đó = T_GOC)
const T_LUU = '2030-04';     // lưu kế hoạch
const T_NHOM = '2030-06';    // đặt cả nhóm

const COT = ['Block', 'Tuần', 'Tuần chung (1–30)', 'Nhóm chính', 'Mảng', 'Mã', 'Learning statement', 'Loại'];
const TEN_MON = { Maths: 'Mathematics', KP: 'Let’s Explore' };
const du = (buf) => `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${buf.toString('base64')}`;
function tep(ey, mon, soTuan, ma) {
  const hang = [COT];
  for (let w = 1; w <= soTuan; w++) {
    hang.push([`Block ${Math.ceil(w / 5)}`, `Tuần ${((w - 1) % 5) + 1}`, String(w), 'Group', 'Strand',
      `${ma}.${w}`, `Made-up statement ${mon} ${ey}.${w}`, 'Focus']);
  }
  return { ten: `EY${ey}_${mon}_Ke_hoach_theo_tuan.xlsx`, du: du(xlsx.ghi([
    { ten: 'Đọc trước', hang: [[`CAMBRIDGE EARLY YEARS ${ey} – ${TEN_MON[mon]}: Kế hoạch học theo tuần`]] },
    { ten: 'Kế hoạch theo tuần', dongTieuDe: true, hang },
  ])) };
}

const DIR = thuMucTam('ke-hoach-thang-chan-cambridge');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'khc277_ht');
daDoiMatKhau(DIR, 'khc277_ht');
const csdl = (viec) => {
  const c = new Database(path.join(DIR, 'school.db'));
  try { return viec(c); } finally { c.close(); }
};
const demDong = () => csdl(c => ['kehoachbe_ke', 'kehoachbe_muc', 'kehoachbe_muc_bai']
  .map(b => c.prepare(`SELECT COUNT(*) AS n FROM ${b}`).get().n).join(','));

const sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const QL = (await login('khc277_ht', mk)).cookie;
  const NN = (await login('giaovien.nn', '123456')).cookie;   // cô Cambridge của nhóm c1
  const LUA45 = 's3';   // 4–5 tuổi
  const LUA34 = 's5';   // 3–4 tuổi
  const nhom = async (thang) => (await req('GET', `/api/kehoachbe?classId=c1&thang=${thang}`, { cookie: QL })).data || {};
  const keCua = async (thang, sid) => ((await nhom(thang)).danhSach || []).find(x => x.studentId === sid)?.ke || null;
  const luu = (thang, danhSach, { cookie = QL, chuongTrinh } = {}) => req('PUT', '/api/kehoachbe', {
    cookie, body: { classId: 'c1', thang, danhSach, ...(chuongTrinh ? { chuongTrinh } : {}) } });
  const bai = (id, nhan = 'hoc-moi') => ({ baiHocId: id, nhan });

  const kho = ((await req('GET', '/api/kehoachbe/bai-hoc?tatCa=1', { cookie: QL })).data || {}).baiHoc || [];
  const camCu = kho.filter(b => b.gocLinhVuc === 'cambridge' && b.active && !b.laMucTieu);
  const mon = kho.filter(b => b.gocLinhVuc === 'toan' && b.active);
  check('chuẩn bị: kho có ít nhất 3 bài Cambridge và 2 bài Toán', camCu.length >= 3 && mon.length >= 2,
    [camCu.length, mon.length]);
  const [CAM_A, CAM_B, CAM_C] = camCu.map(b => b.id);
  const [MON_A, MON_B] = mon.map(b => b.id);
  const VIEC_CAM = { gocLinhVuc: 'cambridge', noiDung: 'Hát bài chào buổi sáng bằng tiếng Anh (thử)' };
  const VIEC_MON = { gocLinhVuc: 'toan', noiDung: 'Đếm hạt đến 5 (thử)' };

  // ------------------------------------------------- TRƯỚC KHI NẠP LỘ TRÌNH
  // Kế hoạch tháng cũ của hai bé — kiểu app cũ (lưu cả bản, không chuongTrinh).
  for (const thang of [T_GOC, T_LUU]) {
    const r = await luu(thang, [
      { studentId: LUA45, muc: [VIEC_CAM, VIEC_MON], baiHoc: [bai(CAM_A), bai(MON_A)] },
      { studentId: LUA34, muc: [VIEC_CAM, VIEC_MON], baiHoc: [bai(CAM_A), bai(MON_A)] },
    ]);
    check(`chuẩn bị: kế hoạch tháng ${thang} có Cambridge + Toán cho hai bé → 200`, r.status === 200 && r.data.daLuu === 2, r.data);
  }
  // Phần Cambridge tháng T_GOC của bé 4–5: cô Cambridge gửi, quản lý duyệt,
  // rồi gửi một đề xuất sửa thêm bài mới — đề xuất còn chờ khi trường nạp lộ trình.
  const keGoc = await keCua(T_GOC, LUA45);
  await luu(T_GOC, [{ studentId: LUA45, muc: [VIEC_CAM], baiHoc: [bai(CAM_A)] }], { cookie: NN, chuongTrinh: 'nuoc-ngoai' });
  const gui = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: NN,
    body: { classId: 'c1', thang: T_GOC, chuongTrinh: 'nuoc-ngoai', studentId: LUA45 } });
  const duyet = await req('POST', '/api/kehoachbe/duyet', { cookie: QL,
    body: { quyetDinh: 'da-duyet', phan: [{ keId: keGoc?.id, chuongTrinh: 'nuoc-ngoai' }] } });
  check('chuẩn bị: phần Cambridge tháng gốc của bé 4–5 đã duyệt', gui.status === 200 && duyet.status === 200, [gui.data, duyet.data]);
  const dx = (ban, lyDo = 'Bé thích bài này (thử)') => req('POST', `/api/kehoachbe/${keGoc.id}/de-xuat`, { cookie: NN,
    body: { lyDo, chuongTrinh: 'nuoc-ngoai', ban } });
  const dxTruoc = await dx({ baiHoc: [bai(CAM_A), bai(CAM_B)], muc: [VIEC_CAM] });
  check('chuẩn bị: đề xuất sửa thêm bài Cambridge mới, gửi TRƯỚC khi nạp lộ trình → 201', dxTruoc.status === 201, dxTruoc.data);
  const dxTruocId = dxTruoc.data?.deXuat?.id;

  // ------------------------------------------------------- NẠP LỘ TRÌNH 4–5
  const nap = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL,
    body: { luu: true, tep: [tep(2, 'Maths', 5, '2Mn')] } });
  check('chuẩn bị: nạp lộ trình Maths lứa 4–5 (không ẩn bài cũ) → 200', nap.status === 200, nap.data);
  const dNap = await nhom(T_LUU);
  check('chuẩn bị: khoá loTrinh của màn lập chỉ có làn lứa 4–5',
    (dNap.loTrinh || []).length > 0 && dNap.loTrinh.every(l => l.lua === '4-5'), (dNap.loTrinh || []).map(l => l.lua));
  const mucTieu = (dNap.baiHoc || []).filter(b => b.laMucTieu).map(b => b.id);
  // Lứa Cambridge của từng bé (theo hôm nay — nhóm chưa có lịch block), đọc
  // từ chính màn kế hoạch block. Khoá `lua` của kế hoạch tháng tính theo tháng
  // đang xem (2030) nên không dùng được ở đây.
  const luaCam = {};
  for (const x of dNap.danhSach) {
    luaCam[x.studentId] = (await req('GET', `/api/kehoachbe/block?studentId=${x.studentId}`, { cookie: QL })).data?.lua;
  }
  check('chuẩn bị: lứa Cambridge s3 là 4–5, s5 là 3–4', luaCam[LUA45] === '4-5' && luaCam[LUA34] === '3-4', luaCam);

  // =========================================================================
  console.log('\n[1] App cũ thêm Cambridge mới cho bé lứa đã nạp → 400');
  let truoc = demDong();
  let r = await luu(T_LUU, [{ studentId: LUA45, muc: [VIEC_CAM, VIEC_MON], baiHoc: [bai(CAM_A), bai(CAM_B), bai(MON_A)] }]);
  check('thêm bài Cambridge cũ-trong-kho mới (lưu cả bản) → 400, lời báo tiếng Việt nói "block" và "mở lại app"',
    r.status === 400 && /theo block/.test(r.data?.error) && /mở lại app/.test(r.data?.error), r);
  check('… không ghi dòng nào', demDong() === truoc, [truoc, demDong()]);
  r = await luu(T_LUU, [{ studentId: LUA45, muc: [VIEC_CAM, VIEC_MON, { gocLinhVuc: 'cambridge', noiDung: 'Việc Cambridge mới (thử)' }],
    baiHoc: [bai(CAM_A), bai(MON_A)] }]);
  check('thêm việc chữ Cambridge mới → 400', r.status === 400 && /theo block/.test(r.data?.error), r);
  r = await luu(T_LUU, [{ studentId: LUA45, muc: [VIEC_CAM], baiHoc: [bai(CAM_A), bai(mucTieu[0])] }], { cookie: NN, chuongTrinh: 'nuoc-ngoai' });
  check('tab Cambridge tích mục tiêu lộ trình cho bé 4–5 → 400', r.status === 400 && /theo block/.test(r.data?.error), r);
  check('… vẫn không ghi dòng nào', demDong() === truoc, [truoc, demDong()]);

  // =========================================================================
  console.log('\n[2] Giữ mục Cambridge cũ khi lưu lại → 200');
  const VIEC_MON_MOI = { gocLinhVuc: 'toan', noiDung: 'Đếm hạt đến 10 (thử)' };
  r = await luu(T_LUU, [{ studentId: LUA45, muc: [VIEC_CAM, VIEC_MON_MOI], baiHoc: [bai(CAM_A, 'on-tap'), bai(MON_A), bai(MON_B)] }]);
  let ke = await keCua(T_LUU, LUA45);
  check('app cũ lưu lại cả bản kèm bài + việc Cambridge cũ, sửa phần Toán → 200', r.status === 200 && r.data.daLuu === 1, r.data);
  check('… bài Cambridge cũ còn (đổi nhãn được), việc Cambridge cũ còn, phần Toán đã sửa',
    ke && ke.baiHoc.some(b => b.baiHocId === CAM_A && b.nhan === 'on-tap') && ke.baiHoc.some(b => b.baiHocId === MON_B)
      && ke.muc.some(m => m.gocLinhVuc === 'cambridge' && m.noiDung === VIEC_CAM.noiDung)
      && ke.muc.some(m => m.noiDung === VIEC_MON_MOI.noiDung) && !ke.muc.some(m => m.noiDung === VIEC_MON.noiDung), ke);
  r = await luu(T_LUU, [{ studentId: LUA45, muc: [VIEC_MON], baiHoc: [bai(MON_A)] }], { chuongTrinh: 'chu-nhiem' });
  ke = await keCua(T_LUU, LUA45);
  check('tab Montessori lưu phần của mình → 200, phần Cambridge cũ không đụng',
    r.status === 200 && ke.baiHoc.some(b => b.baiHocId === CAM_A) && !ke.baiHoc.some(b => b.baiHocId === MON_B)
      && ke.muc.some(m => m.noiDung === VIEC_CAM.noiDung), [r.data, ke?.baiHoc]);
  r = await luu(T_LUU, [{ studentId: LUA45, muc: [VIEC_CAM], baiHoc: [bai(CAM_A)] }], { cookie: NN, chuongTrinh: 'nuoc-ngoai' });
  check('tab Cambridge lưu lại đúng phần cũ (kế hoạch tháng đã lập trước, giữ để hoàn tất) → 200', r.status === 200, r.data);

  // =========================================================================
  console.log('\n[3] Bé lứa chưa nạp lộ trình → như cũ');
  r = await luu(T_LUU, [{ studentId: LUA34, muc: [VIEC_CAM, VIEC_MON, { gocLinhVuc: 'cambridge', noiDung: 'Việc Cambridge mới của bé 3–4 (thử)' }],
    baiHoc: [bai(CAM_A), bai(CAM_B), bai(MON_A)] }]);
  ke = await keCua(T_LUU, LUA34);
  check('bé 3–4 thêm bài + việc Cambridge mới → 200, đọc lại có', r.status === 200
    && ke.baiHoc.some(b => b.baiHocId === CAM_B) && ke.muc.some(m => /bé 3–4/.test(m.noiDung)), [r.data, ke?.baiHoc]);
  r = await luu(T_LUU, [{ studentId: LUA34, muc: [], baiHoc: [bai(CAM_A), bai(CAM_B), bai(CAM_C)] }], { cookie: NN, chuongTrinh: 'nuoc-ngoai' });
  check('bé 3–4 qua tab Cambridge thêm bài mới → 200', r.status === 200, r.data);

  // =========================================================================
  console.log('\n[4] Chép tháng trước: bỏ phần Cambridge của bé lứa đã nạp');
  r = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: QL, body: { classId: 'c1', thang: T_CHEP } });
  const chep45 = await keCua(T_CHEP, LUA45);
  const chep34 = await keCua(T_CHEP, LUA34);
  check('chép cả bản → 200, từ tháng gốc, kể tên bé bị bỏ phần Cambridge',
    r.status === 200 && r.data.tuThang === T_GOC && r.data.daChep === 2
      && (r.data.boQuaCamBlock || []).length === 1, r.data);
  check('bé 4–5: chỉ phần Toán sang, không một bài / việc Cambridge nào',
    chep45 && chep45.baiHoc.some(b => b.baiHocId === MON_A) && chep45.muc.some(m => m.gocLinhVuc === 'toan')
      && !chep45.baiHoc.some(b => b.gocLinhVuc === 'cambridge') && !chep45.muc.some(m => m.gocLinhVuc === 'cambridge'), chep45);
  check('bé 3–4: chép đủ cả Cambridge lẫn Toán',
    chep34 && chep34.baiHoc.some(b => b.baiHocId === CAM_A) && chep34.muc.some(m => m.gocLinhVuc === 'cambridge'), chep34);
  check('kế hoạch tháng gốc của bé 4–5 vẫn nguyên phần Cambridge',
    (await keCua(T_GOC, LUA45)).baiHoc.some(b => b.baiHocId === CAM_A));

  // =========================================================================
  console.log('\n[5] Đặt cả nhóm: cùng luật');
  r = await req('POST', '/api/kehoachbe/dat-ca-nhom', { cookie: QL, body: { classId: 'c1', thang: T_NHOM,
    muc: [{ gocLinhVuc: 'cambridge', noiDung: 'Cả nhóm hát chào (thử)' }, { gocLinhVuc: 'giac-quan', noiDung: 'Cả nhóm sờ vải (thử)' }],
    baiHoc: [bai(CAM_C)] } });
  const nhomSau = await nhom(T_NHOM);
  const nhom45 = nhomSau.danhSach.filter(x => luaCam[x.studentId] === '4-5');
  const nhom34 = nhomSau.danhSach.filter(x => luaCam[x.studentId] === '3-4');
  check('đặt cả nhóm (Cambridge + Giác quan, app cũ) → 200, kể tên mọi bé 4–5 bị bỏ phần Cambridge',
    r.status === 200 && (r.data.boQuaCamBlock || []).length === nhom45.length && nhom45.length >= 2, r.data);
  check('bé 4–5: có việc Giác quan, không có gì Cambridge',
    nhom45.every(x => x.ke && x.ke.muc.some(m => m.gocLinhVuc === 'giac-quan')
      && !x.ke.muc.some(m => m.gocLinhVuc === 'cambridge') && !x.ke.baiHoc.some(b => b.gocLinhVuc === 'cambridge')),
    nhom45.map(x => x.ke));
  check('bé 3–4: có cả Cambridge lẫn Giác quan',
    nhom34.length >= 1 && nhom34.every(x => x.ke && x.ke.muc.some(m => m.gocLinhVuc === 'cambridge')
      && x.ke.baiHoc.some(b => b.baiHocId === CAM_C)), nhom34.map(x => x.ke));

  // =========================================================================
  console.log('\n[6] Đề xuất sửa');
  r = await req('POST', `/api/kehoachbe/de-xuat/${dxTruocId}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', yKien: '' } });
  check('đề xuất gửi trước khi nạp, thêm bài Cambridge mới → quản lý duyệt 400, lời báo nói "block"',
    r.status === 400 && /theo block/.test(r.data?.error), r);
  check('… kế hoạch không có bài mới', !(await keCua(T_GOC, LUA45)).baiHoc.some(b => b.baiHocId === CAM_B));
  r = await req('POST', `/api/kehoachbe/de-xuat/${dxTruocId}/duyet`, { cookie: QL, body: { quyetDinh: 'tu-choi', yKien: 'Nay lập theo block (thử)' } });
  check('quản lý từ chối đề xuất đó → 200', r.status === 200, r.data);
  r = await dx({ baiHoc: [bai(CAM_A), bai(CAM_C)], muc: [VIEC_CAM] });
  check('đề xuất mới thêm bài Cambridge → 400', r.status === 400 && /theo block/.test(r.data?.error), r);
  r = await dx({ baiHoc: [bai(CAM_A)], muc: [VIEC_CAM, { gocLinhVuc: 'cambridge', noiDung: 'Việc mới qua đề xuất (thử)' }] });
  check('đề xuất mới thêm việc Cambridge → 400', r.status === 400 && /theo block/.test(r.data?.error), r);
  r = await dx({ baiHoc: [bai(CAM_A, 'mo-rong')], muc: [] }, 'Bé đã quen bài, chuyển sang mở rộng (thử)');
  check('đề xuất chỉ đổi nhãn bài Cambridge cũ, bỏ việc cũ → 201', r.status === 201, r.data);
  const dxGiuId = r.data?.deXuat?.id;
  r = await req('POST', `/api/kehoachbe/de-xuat/${dxGiuId}/duyet`, { cookie: QL, body: { quyetDinh: 'da-duyet', yKien: '' } });
  ke = await keCua(T_GOC, LUA45);
  check('quản lý duyệt đề xuất giữ bài cũ → 200, bài cũ mang nhãn mới',
    r.status === 200 && ke.baiHoc.some(b => b.baiHocId === CAM_A && b.nhan === 'mo-rong'), [r.data, ke?.baiHoc]);

  // =========================================================================
  console.log('\n[7] Cả lượt chỉ có Cambridge mà không bé nào nhận được → 400');
  const nap34 = await req('POST', '/api/kehoachbe/lo-trinh/nap-excel', { cookie: QL,
    body: { luu: true, tep: [tep(1, 'KP', 5, '1KX')] } });
  check('nạp thêm lộ trình lứa 3–4 → 200', nap34.status === 200, nap34.data);
  truoc = demDong();
  r = await req('POST', '/api/kehoachbe/dat-ca-nhom', { cookie: NN, body: { classId: 'c1', thang: '2030-08', chuongTrinh: 'nuoc-ngoai',
    muc: [{ gocLinhVuc: 'cambridge', noiDung: 'Cả nhóm hát chào (thử)' }], baiHoc: [bai(CAM_C)] } });
  check('tab Cambridge của app cũ "Đặt cả nhóm" → 400 lời báo "block", không ghi dòng nào',
    r.status === 400 && /theo block/.test(r.data?.error) && demDong() === truoc, [r, truoc, demDong()]);
  r = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: NN, body: { classId: 'c1', thang: '2030-03', chuongTrinh: 'nuoc-ngoai' } });
  check('tab Cambridge của app cũ "Chép tháng trước" → 400 lời báo "block", không ghi dòng nào',
    r.status === 400 && /theo block/.test(r.data?.error) && demDong() === truoc, [r, truoc, demDong()]);
  r = await req('POST', '/api/kehoachbe/chep-thang-truoc', { cookie: QL, body: { classId: 'c1', thang: '2030-03', chuongTrinh: 'chu-nhiem' } });
  check('đối chứng: tab Montessori chép tháng trước → 200, chép được', r.status === 200 && r.data.daChep >= 1, r.data);
} finally {
  await sv.dungHan();
  donThuMucTam(DIR);
}
tongKet();
