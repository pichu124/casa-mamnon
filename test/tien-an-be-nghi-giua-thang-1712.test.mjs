// Đ289 (an-hocphi-4): bé nghỉ giữa tháng vẫn phải có dòng trong bảng đối chiếu
// tiền ăn của chính tháng ấy.
//
// Chạy bằng:  node test/tien-an-be-nghi-giua-thang-1712.test.mjs
//
// Bảng đối chiếu tháng là sổ tiền: kế toán chốt tiền ăn và hoàn tiền theo nó.
// Bản trước chỉ lấy bé ĐANG HỌC trong nhóm ĐANG MỞ, nên bé vừa ăn 12 ngày rồi
// được "Cho nghỉ" ngày 17 biến khỏi bảng, khỏi tệp CSV, khỏi tệp Excel của
// đúng tháng bé đã ăn — và số liệu tháng cũ đổi theo trạng thái hôm nay. Lứa
// ra trường (nhóm đã đóng sau chuyển năm học) mất theo đúng cách đó.
//
// Bài này canh:
//   [1] bé được Cho nghỉ giữa tháng vẫn còn nguyên dòng, cùng con số ngày ăn,
//       ngày vắng, ngày hoàn đơn — ở màn, CSV và Excel;
//   [2] bé ra trường thuộc nhóm đã đóng vẫn có dòng ở tháng bé còn đi học;
//   [3] bé đã nghỉ TRƯỚC tháng thì không có dòng (không thành dòng rác);
//   [4] phạm vi cơ sở giữ nguyên: quản lý cơ sở 1 không thấy bé đã nghỉ của
//       cơ sở 2;
//   [5] ngày trường nghỉ SAU ngày bé rời trường không thành ngày hoàn tiền ăn
//       của bé ấy;
//   [6] báo ăn hằng ngày giữ nguyên: bé đã nghỉ không có suất.
import path from 'path';
import { createRequire } from 'module';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, khoaVaoCoSo,
  batPhanHe, dungMayChu, taoBoDem, taoReq, taoLogin, GOC,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('tien-an-be-nghi-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['tienan']);
const mkBgh = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
const mkQl1 = taoQuanTri(DIR, 'Quản lý CS1', 'quanlycs1');
khoaVaoCoSo(DIR, 'quanlycs1', 'cs1');
daDoiMatKhau(DIR, 'hieutruong', 'quanlycs1');

// Đồng hồ máy chủ đứng ở thứ Năm 17/12/2026: "Cho nghỉ" ghi leftAt = hôm đó.
const THANG = '2026-12';
const NGAY_AN_S3 = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07',
  '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16'];

{
  const conn = new Database(path.join(DIR, 'school.db'));
  // Sổ điểm danh mẫu chạy theo ngày thật, nên dọn tháng 11–12 của các bé bài
  // này dựng rồi ghi lại đúng những ngày cần — con số không đổi theo hôm chạy.
  conn.prepare(`DELETE FROM attendance WHERE date BETWEEN '2026-11-01' AND '2026-12-31'
    AND studentId IN ('s3','sx1','sx2','sx3')`).run();
  const cham = conn.prepare(`INSERT INTO attendance (id, studentId, date, status, checkIn, checkOut, note, markedBy)
    VALUES (?, ?, ?, ?, NULL, NULL, '', 'u_gv1')`);
  const ghi = (be, ngay, tt) => cham.run(`att_1712_${be}_${ngay}`, be, ngay, tt);
  for (const n of NGAY_AN_S3) ghi('s3', n, 'present');
  ghi('s3', '2026-12-17', 'absent_excused');

  // Nhóm của năm học trước, đã đóng sau chuyển năm học; bé ra trường giữ
  // classId của nhóm ấy (routes/schoolyear.js).
  conn.prepare(`INSERT INTO classes (id, name, year, grade, active) VALUES ('c9', 'Lá cũ', '2025-2026', 5, 0)`).run();
  conn.prepare(`INSERT INTO class_campus (classId, campusId, ganLuc) VALUES ('c9', 'cs1', '2025-09-01')`).run();
  const be = conn.prepare(`INSERT INTO students (id, name, classId, active, leftAt, createdAt)
    VALUES (?, ?, ?, 0, ?, '2025-09-01')`);
  be.run('sx1', 'Lê Ra Trường', 'c9', '2026-12-10');
  for (const n of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07']) ghi('sx1', n, 'present');
  // Bé cơ sở 2 nghỉ giữa tháng — chỉ ban giám hiệu thấy.
  be.run('sx2', 'Trần Cơ Sở Hai', 'c3', '2026-12-15');
  for (const n of ['2026-12-01', '2026-12-02', '2026-12-03']) ghi('sx2', n, 'present');
  // Bé đã nghỉ từ tháng 11, không còn ngày nào ở tháng 12.
  be.run('sx3', 'Đặng Nghỉ Sớm', 'c1', '2026-11-20');
  ghi('sx3', '2026-11-19', 'present');

  // Đợt trường nghỉ có hoàn tiền ăn, SAU ngày s3 rời trường: 21–23/12.
  const luc = new Date().toISOString();
  conn.prepare(`INSERT INTO lich_nghi_truong (id, ten, tuNgay, denNgay, loai, campusId, hoanTienAn, ghiChu, nguoiTao, taoLuc, capNhatLuc)
    VALUES ('ln_1712', 'Nghỉ bảo trì bếp', '2026-12-21', '2026-12-23', 'khac', '', 'co', '', NULL, ?, ?)`).run(luc, luc);
  conn.close();
}

const sv = await dungMayChu({
  port: Number(process.env.TEST_PORT || 8417),
  dir: DIR,
  env: { CASA_GIO_THU: '2026-12-17T09:00' },
});
const req = taoReq(sv.BASE);
const login = taoLogin(req);

async function bang(cookie, thang = THANG) {
  const r = await req('GET', `/api/tienan/thang?thang=${thang}`, { cookie });
  return { status: r.status, data: r.data, dong: id => (r.data.danhSach || []).find(x => x.studentId === id) };
}
async function csv(cookie) {
  return (await fetch(`${sv.BASE}/api/tienan/thang.csv?thang=${THANG}`, { headers: { cookie } })).text();
}
async function excel(cookie, classId = '') {
  const r = await fetch(`${sv.BASE}/api/tienan/thang.xlsx?thang=${THANG}${classId ? `&classId=${classId}` : ''}`,
    { headers: { cookie } });
  return xlsx.doc(Buffer.from(await r.arrayBuffer()))[0].hang.slice(1);
}

try {
  const BGH = (await login('hieutruong', mkBgh)).cookie;
  const QL1 = (await login('quanlycs1', mkQl1)).cookie;

  console.log('\n[1] Bé được Cho nghỉ ngày 17 vẫn có dòng của tháng 12');
  const truoc = await bang(BGH);
  const s3Truoc = truoc.dong('s3');
  check('trước khi nghỉ: s3 có 12 ngày ăn, 1 ngày vắng có phép',
    s3Truoc && s3Truoc.soNgayAnOTruong === 12 && s3Truoc.soNgayVangCoPhep === 1, s3Truoc);
  check('trước khi nghỉ: s3 được hoàn 3 ngày trường nghỉ 21–23/12',
    s3Truoc && s3Truoc.soNgayTruongNghiHoan === 3, s3Truoc && s3Truoc.soNgayTruongNghiHoan);

  const nghi = await req('DELETE', '/api/admin/students/s3', { cookie: BGH });
  check('ban giám hiệu Cho nghỉ s3', nghi.status === 200, nghi.data);

  const sau = await bang(BGH);
  const s3 = sau.dong('s3');
  check('sau khi nghỉ: s3 vẫn có dòng trong bảng tháng 12', !!s3, sau.data.tong);
  check('dòng của s3 giữ đúng 12 ngày ăn, 1 ngày vắng có phép, tên nhóm Chồi 2',
    s3 && s3.soNgayAnOTruong === 12 && s3.soNgayVangCoPhep === 1 && s3.tenNhom === 'Chồi 2', s3);
  check('tổng ngày ăn của bảng không hụt đi',
    sau.data.tong.soNgayAnOTruong === truoc.data.tong.soNgayAnOTruong,
    [truoc.data.tong.soNgayAnOTruong, sau.data.tong.soNgayAnOTruong]);
  const thuTu = sau.data.danhSach.map(x => x.hoTen);
  check('bảng vẫn xếp theo tên',
    thuTu.join('|') === [...thuTu].sort((a, b) => a.localeCompare(b, 'vi')).join('|'), thuTu);

  check('tệp CSV tháng 12 còn dòng Phạm Gia Hân', (await csv(BGH)).includes('Phạm Gia Hân'));
  const hangExcel = await excel(BGH);
  const dongExcel = hangExcel.find(h => h[1] === 'Phạm Gia Hân');
  check('tệp Excel tháng 12 còn dòng Phạm Gia Hân với 12 ngày ăn',
    dongExcel && String(dongExcel[3]) === '12', dongExcel);
  const hangC1 = await excel(BGH, 'c1');
  check('tệp Excel riêng nhóm Chồi 2 cũng còn Phạm Gia Hân',
    hangC1.some(h => h[1] === 'Phạm Gia Hân'), hangC1.map(h => h[1]));

  console.log('\n[2] Bé ra trường thuộc nhóm đã đóng');
  const sx1 = sau.dong('sx1');
  check('bé ra trường 10/12 có dòng với 5 ngày ăn, tên nhóm Lá cũ',
    sx1 && sx1.soNgayAnOTruong === 5 && sx1.tenNhom === 'Lá cũ', sx1);
  const ql1 = await bang(QL1);
  check('quản lý cơ sở 1 cũng thấy bé ra trường của nhóm đã đóng ở cơ sở mình',
    !!ql1.dong('sx1') && !!ql1.dong('s3'), ql1.data.danhSach && ql1.data.danhSach.map(x => x.studentId));

  console.log('\n[3] Bé đã nghỉ trước tháng thì không có dòng');
  check('bé nghỉ từ 20/11 không có dòng ở tháng 12', !sau.dong('sx3'));
  const thang11 = await bang(BGH, '2026-11');
  const sx3 = thang11.dong('sx3');
  check('nhưng vẫn có dòng ở tháng 11, tháng bé còn đi học', sx3 && sx3.soNgayAnOTruong === 1, sx3);

  console.log('\n[4] Phạm vi cơ sở giữ nguyên');
  check('ban giám hiệu thấy bé đã nghỉ của cơ sở 2', !!sau.dong('sx2'));
  check('quản lý cơ sở 1 không thấy bé đã nghỉ của cơ sở 2', !ql1.dong('sx2'));
  const csvQl1 = await csv(QL1);
  check('tệp CSV của quản lý cơ sở 1 không có tên bé cơ sở 2', !csvQl1.includes('Trần Cơ Sở Hai'));

  console.log('\n[5] Ngày trường nghỉ sau ngày bé rời trường không thành ngày hoàn');
  check('s3 nghỉ từ 17/12: không được hoàn ba ngày trường nghỉ 21–23/12',
    s3 && s3.soNgayTruongNghiHoan === 0 && s3.soNgayHoanTienAn === 0, s3);
  check('cột "Số ngày trường nghỉ" vẫn là lịch của trường: 3', s3 && s3.soNgayTruongNghi === 3, s3);
  const s1 = sau.dong('s1');
  check('bé đang học vẫn được hoàn 3 ngày trường nghỉ', s1 && s1.soNgayTruongNghiHoan === 3, s1);

  console.log('\n[6] Báo ăn hằng ngày giữ nguyên');
  const baoAn = await req('GET', '/api/tienan/bao-an?ngay=2026-12-18', { cookie: BGH });
  const c1 = (baoAn.data.nhom || []).find(n => n.classId === 'c1');
  check('báo ăn 18/12 nhóm Chồi 2 không còn tính suất cho s3 (sĩ số 4)', c1 && c1.siSo === 4, c1);
  check('báo ăn không có nhóm đã đóng', !(baoAn.data.nhom || []).some(n => n.classId === 'c9'));
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
