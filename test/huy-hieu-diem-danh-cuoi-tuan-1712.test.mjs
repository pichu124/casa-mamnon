// Bài canh Đ289 (quantri-4, phần huy hiệu của cô).
//
// Chạy bằng:  node test/huy-hieu-diem-danh-cuoi-tuan-1712.test.mjs
//
// Lỗi: số "chưa điểm danh" trên ô Điểm danh của cô (GET /api/dashboard/badges,
// badges.diemdanh) đếm cả bé không có học hôm đó — thứ Bảy, Chủ nhật thường —
// trong khi Trang chủ, màn Một ngày và sổ điểm danh đều theo lịch ngày học
// (Đ263). Ngày thứ Bảy học bù thì vẫn phải đếm.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, batPhanHe, khaiHocBu, dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 8437);

// Một tuần không có dữ liệu mẫu nào: thứ Sáu, thứ Bảy thường, thứ Bảy tuần
// sau học bù cả trường.
const THU_SAU = '2027-03-12';
const THU_BAY = '2027-03-13';
const THU_BAY_HOC_BU = '2027-03-20';

const DIR = thuMucTam('huy-hieu-diem-danh-cuoi-tuan-1712');
sinhDuLieu(DIR, { phanHe: true });
batPhanHe(DIR, ['diemdanh', 'ngayhoc']);
khaiHocBu(DIR, THU_BAY_HOC_BU);

async function soChuaDiemDanh(ngay) {
  const sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: `${ngay}T09:00` } });
  try {
    const req = taoReq(sv.BASE);
    const login = taoLogin(req);
    const { cookie } = await login('giaovien', '123456');
    const r = await req('GET', '/api/dashboard/badges', { cookie });
    return { status: r.status, so: r.data?.diemdanh };
  } finally {
    await sv.dungHan();
  }
}

try {
  console.log('\n[1] Thứ Sáu (ngày học thường): đếm đủ bé chưa điểm danh');
  const sau = await soChuaDiemDanh(THU_SAU);
  check('badges trả 200', sau.status === 200, sau);
  check('thứ Sáu: còn bé chưa điểm danh (> 0)', sau.so > 0, sau);

  console.log('\n[2] Thứ Bảy thường: không bé nào có học, không ai phải chấm');
  const bay = await soChuaDiemDanh(THU_BAY);
  check('badges trả 200', bay.status === 200, bay);
  check('thứ Bảy thường: số chưa điểm danh = 0', !bay.so, bay);

  console.log('\n[3] Thứ Bảy học bù cả trường: vẫn phải chấm như ngày thường');
  const hocBu = await soChuaDiemDanh(THU_BAY_HOC_BU);
  check('thứ Bảy học bù: số chưa điểm danh bằng thứ Sáu', hocBu.so === sau.so, { hocBu, sau });
} finally {
  donThuMucTam(DIR);
}
tongKet();
