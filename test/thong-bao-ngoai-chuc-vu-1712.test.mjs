// Ô Thông báo không được hiện với chức vụ không đọc được thông báo (Đ289, lỗi
// vai-quan-ly-1).
//
// Nhân sự, Marketing, Kế toán và Bảo vệ cổng có đường `/api/push/...` (bật
// thông báo trên máy của chính mình) nhưng KHÔNG có `/api/notifications`. Bản
// cũ của `trongPhanViec` (lib/modules.js) khớp tiền tố theo cả hai chiều trên
// MỌI đường của phân hệ, nên một đường con của `/api/push` — đường PHỤ của
// phân hệ Thông báo — kéo cả phân hệ vào phần việc của họ: thanh dưới có ô
// Thông báo kèm số đỏ, bấm vào là "Có lỗi xảy ra", và số không bao giờ hết.
//
//   [1] Bốn chức vụ ấy: /api/modules không có Thông báo, chuông đếm 0, và
//       /api/notifications vẫn đóng như trước.
//   [2] Đối chứng: Ban giám hiệu, quản lý cơ sở, văn phòng cơ sở vẫn có ô
//       Thông báo với số chưa đọc thật (bài không rỗng: có tin để đếm).
//   [3] Chiều khớp ngược ở đường CHÍNH vẫn giữ: chức vụ chỉ có
//       `/api/nhansu/ho-so/toi` vẫn thấy phân hệ Nhân sự (hồ sơ của mình), văn
//       phòng cơ sở chỉ có `/api/hanhtrinh/chu-de` vẫn thấy Hành trình.
//   [4] Kế toán vẫn bật được thông báo đẩy trên máy mình (Đ257 không đổi).
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('thong-bao-ngoai-chuc-vu-1712');
sinhDuLieu(DIR, { phanHe: true });

const mk = {};
const TK = [
  ['tb_ht', 'Hiệu Trưởng T', 'hieu-truong', null],
  ['tb_ql', 'Quản Lý T', 'quanly-coso', 'cs1'],
  ['tb_vp', 'Văn Phòng T', 'vanphong-coso', 'cs1'],
  ['tb_ns', 'Nhân Sự T', 'nhansu', null],
  ['tb_mk', 'Marketing T', 'marketing', null],
  ['tb_kt', 'Kế Toán T', 'ketoan', 'cs1'],
  ['tb_bv', 'Bảo Vệ T', 'baove', 'cs1'],
];
for (const [ten, hoTen, chucVu, coSo] of TK) {
  mk[ten] = taoQuanTri(DIR, hoTen, ten);
  datChucVu(DIR, ten, chucVu);
  if (coSo) khoaVaoCoSo(DIR, ten, coSo);
}
daDoiMatKhau(DIR, ...TK.map(t => t[0]));

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8429), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

try {
  const ck = {};
  for (const [ten] of TK) ck[ten] = (await login(ten, mk[ten])).cookie;
  const khoa = async (ten) => ((await req('GET', '/api/modules', { cookie: ck[ten] })).data || []).map(m => m.key);
  const chuong = async (ten) => ((await req('GET', '/api/dashboard/badges', { cookie: ck[ten] })).data || {}).thongbao;

  console.log('\n[1] Chức vụ không đọc được thông báo: không có ô, không có số');
  for (const ten of ['tb_ns', 'tb_mk', 'tb_kt', 'tb_bv']) {
    const k = await khoa(ten);
    check(`${ten}: /api/modules không có Thông báo`, !k.includes('thongbao'), k);
    const so = await chuong(ten);
    check(`${ten}: chuông Thông báo đếm 0`, so === 0, so);
    const r = await req('GET', '/api/notifications', { cookie: ck[ten] });
    check(`${ten}: /api/notifications vẫn đóng (đối chứng)`, r.status === 403, r.status);
  }

  console.log('\n[2] Đối chứng: người đọc được thông báo vẫn có ô và số thật');
  for (const ten of ['tb_ht', 'tb_ql', 'tb_vp']) {
    const k = await khoa(ten);
    check(`${ten}: vẫn có ô Thông báo`, k.includes('thongbao'), k);
    const so = await chuong(ten);
    check(`${ten}: chuông vẫn đếm tin chưa đọc`, so > 0, so);
    const r = await req('GET', '/api/notifications', { cookie: ck[ten] });
    check(`${ten}: mở được /api/notifications`, r.status === 200, r.status);
  }

  console.log('\n[3] Khớp ngược trên đường CHÍNH của phân hệ vẫn giữ');
  for (const ten of ['tb_ns', 'tb_mk', 'tb_kt']) {
    const k = await khoa(ten);
    check(`${ten}: vẫn thấy phân hệ Nhân sự (hồ sơ của mình)`, k.includes('nhansu'), k);
  }
  check('tb_kt: vẫn thấy Học phí, Tiền ăn', (await khoa('tb_kt')).includes('hocphi') && (await khoa('tb_kt')).includes('tienan'));
  check('tb_vp: vẫn thấy Hành trình', (await khoa('tb_vp')).includes('hanhtrinh'), await khoa('tb_vp'));
  check('tb_bv: vẫn thấy Điểm danh', (await khoa('tb_bv')).includes('diemdanh'), await khoa('tb_bv'));

  console.log('\n[4] Kế toán vẫn bật được thông báo đẩy trên máy mình');
  const tt = await req('GET', '/api/push/trang-thai', { cookie: ck.tb_kt });
  check('tb_kt: /api/push/trang-thai mở', tt.status === 200, tt.status);
  const dk = await req('POST', '/api/push/dang-ky', {
    cookie: ck.tb_kt,
    body: { subscription: { endpoint: 'https://day-gia.example.test/may/kt', keys: { p256dh: 'khoa-thu', auth: 'khoa-thu' } } },
  });
  check('tb_kt: /api/push/dang-ky không bị chặn theo chức vụ', dk.status !== 403, dk.status);
} finally {
  sv.dung();
  await new Promise(r => setTimeout(r, 300));
  donThuMucTam(DIR);
  tongKet();
}
