// Bài canh "KẾ HOẠCH CỦA BÉ" ĐĂNG KÝ SỔ LỊCH BLOCK (Đ281, góp ý 09/12 mục 14
// — U15).
//
// Chạy bằng:  node test/ke-hoach-lich-block-dang-ky.test.mjs
//
// Phân hệ Cambridge hỏi lịch block của nhóm qua `lib/lich-block.js`; nguồn là
// `kehoachbe`. Bài canh nguồn ấy trả ĐÚNG khoảng ngày mà thẻ "Lịch block"
// (GET /api/kehoachbe/block/lich) đang cho cô thấy — kể cả block đã đặt ngày
// riêng (mục 6) — chứ không tự tính một dãy khác:
//
//   [1] Dựng lịch qua máy chủ thật: nhóm c1 Block 1 từ 07/09/2026, Block 2 kéo
//       dài thêm một tuần (mốc riêng). Đọc GET /block/lich và lứa Cambridge
//       của s1 (GET /block).
//   [2] Nạp phân hệ ngay trong tiến trình bài test trên cùng CSDL (đường nạp
//       thật `napApiMoRong`): lichBlock.lichNhom('c1') trùng từng block, từng
//       ngày; nhóm chưa đặt lịch → null (chưa biết tuần block — phân hệ
//       Cambridge hiện lời nhắc đặt lịch); luaCuaBe('s1') trùng lứa màn hình.
//   [3] Tắt `kehoachbe` (công tắc thật) → lichNhom / luaCuaBe / tuanCua null;
//       bật lại → chạy lại.
import path from 'path';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, GOC,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-lich-block-dang-ky');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'lbd_ht');
const cong = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

let lichManHinh = null;
let luaManHinh = null;
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8341), dir: DIR });
try {
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const d0 = await login('lbd_ht', mk);
  await req('POST', '/api/auth/set-new-password', { cookie: d0.cookie, body: { newPassword: 'quantri2026' } });
  const QL = (await login('lbd_ht', 'quantri2026')).cookie;

  console.log('\n[1] Dựng lịch qua máy chủ thật');
  const dat = await req('PUT', '/api/kehoachbe/block/lich', { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07' } });
  const macDinh = dat.data?.cacBlock || [];
  const b1 = macDinh.find(b => b.soBlock === 1);
  const b2 = macDinh.find(b => b.soBlock === 2);
  const moc = await req('PUT', '/api/kehoachbe/block/lich', { cookie: QL, body: { classId: 'c1', ngayBatDau: '2026-09-07',
    cacBlock: [{ soBlock: 1, tuNgay: b1?.tuNgay, denNgay: b1?.denNgay }, { soBlock: 2, tuNgay: b2?.tuNgay, denNgay: cong(b2?.denNgay || '2026-01-01', 7) }] } });
  check('đối chứng — đặt lịch c1 và kéo dài Block 2 thêm một tuần', dat.status === 200 && moc.status === 200 && !!b2, [dat.data, moc.data]);
  const xem = await req('GET', '/api/kehoachbe/block/lich?classId=c1', { cookie: QL });
  lichManHinh = (xem.data?.cacBlock || []).map(({ soBlock, tuNgay, denNgay }) => ({ soBlock, tuNgay, denNgay }));
  check('đối chứng — màn hình thấy Block 2 kết thúc muộn hơn một tuần, Block 3 bắt đầu ngay sau',
    lichManHinh.length >= 3 && lichManHinh[1].denNgay === cong(b2.denNgay, 7) && lichManHinh[2].tuNgay === cong(b2.denNgay, 8), lichManHinh.slice(0, 3));
  luaManHinh = (await req('GET', '/api/kehoachbe/block?studentId=s1', { cookie: QL })).data?.lua;
  check('đối chứng — s1 có lứa Cambridge trên màn hình', ['3-4', '4-5', '5-6'].includes(luaManHinh), luaManHinh);
} finally {
  await sv.dungHan();
}

try {
  console.log('\n[2] Sổ lịch block đọc đúng hàm của màn hình');
  process.env.DATA_DIR = DIR;   // nạp lib/modules.js là mở CSDL — trỏ ra thư mục tạm TRƯỚC
  const require = createRequire(import.meta.url);
  const modules = require(path.join(GOC, 'lib', 'modules.js'));
  const lichBlock = require(path.join(GOC, 'lib', 'lich-block.js'));
  check('trước khi nạp phân hệ: chưa ai đăng ký → null', lichBlock.lichNhom('c1') === null);
  modules.napMoRong();
  const khongLam = () => {};
  const app = { get: khongLam, post: khongLam, put: khongLam, delete: khongLam, patch: khongLam, use: khongLam, all: khongLam };
  const kq = modules.napApiMoRong(app);
  check('nạp kehoachbe bằng đường nạp thật không lỗi', kq.some(x => x.key === 'kehoachbe' && x.ok), kq.filter(x => !x.ok));
  check('kehoachbe đang bật', modules.dangBat('kehoachbe'));
  const ds = lichBlock.lichNhom('c1');
  check('lichNhom(c1) trùng từng block, từng ngày với GET /block/lich',
    JSON.stringify(ds) === JSON.stringify(lichManHinh), { so: ds, man: lichManHinh });
  check('kể cả mốc riêng: Block 2 kết thúc muộn một tuần', ds && ds[1] && ds[1].denNgay === lichManHinh[1].denNgay);
  check('nhóm chưa đặt lịch → null (chưa biết tuần block)', lichBlock.lichNhom('c3') === null, lichBlock.lichNhom('c3'));
  check('nhóm chưa đặt lịch: tuanCua null', lichBlock.tuanCua('c3', '2026-09-07') === null);
  check('tuanCua: ngày bắt đầu Block 1 → Block 1 · Tuần 1',
    JSON.stringify(lichBlock.tuanCua('c1', '2026-09-07')) === '{"soBlock":1,"soTuan":1}', lichBlock.tuanCua('c1', '2026-09-07'));
  check('luaCuaBe(s1) trùng lứa trên màn hình', lichBlock.luaCuaBe('s1') === luaManHinh, lichBlock.luaCuaBe('s1'));
  check('bé không có → chuỗi rỗng', lichBlock.luaCuaBe('khong-co') === '');

  console.log('\n[3] Tắt phân hệ → null; bật lại → chạy lại');
  modules.datTrangThai('kehoachbe', false);
  check('tắt → lichNhom null', lichBlock.lichNhom('c1') === null);
  check('tắt → luaCuaBe null', lichBlock.luaCuaBe('s1') === null);
  check('tắt → tuanCua null', lichBlock.tuanCua('c1', '2026-09-07') === null);
  modules.datTrangThai('kehoachbe', true);
  check('bật lại → lichNhom trùng màn hình', JSON.stringify(lichBlock.lichNhom('c1')) === JSON.stringify(lichManHinh));
} finally {
  donThuMucTam(DIR);
}
tongKet();
