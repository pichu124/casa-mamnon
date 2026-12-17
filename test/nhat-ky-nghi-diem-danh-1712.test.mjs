// Nhật ký ngày phải biết BÉ CÔ ĐÃ CHẤM NGHỈ ở sổ điểm danh, không chỉ bé có đơn.
//
// Chạy bằng:  node test/nhat-ky-nghi-diem-danh-1712.test.mjs
//
// VÌ SAO CÓ BÀI NÀY (Đ289, vai-co-giao-1)
//
// Gia đình gọi điện xin cho bé ở nhà nên không có đơn trong app. Cô chấm "Nghỉ
// CP" ở màn Điểm danh, rồi sang Nhật ký ngày bấm "Áp cho cả nhóm" → Lưu → Gửi.
// Nhật ký chỉ hỏi bảng ĐƠN NGHỈ ĐÃ DUYỆT, nên không nhận ra bé đang nghỉ: thẻ
// không có nhãn, lưu không nhắc gì, và tối hôm đó mẹ đọc "con ăn hết" về đúng
// ngày con nằm nhà — trong khi lịch điểm danh của chính gia đình ghi Nghỉ CP.
//
// Bài này canh cả hai chiều: bé đã chấm nghỉ (có phép lẫn không phép) phải
// được nói ra; bé cô sửa lại thành có mặt thì thôi nói; tắt phân hệ Điểm danh
// thì thôi đọc sổ đó; và bé có đơn vẫn được nói như cũ, kèm lý do gia đình ghi.
import path from 'path';
import { createRequire } from 'module';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, batPhanHe, daDoiMatKhau, taoQuanTri, dungMayChu,
  taoBoDem, taoReq, taoLogin, GOC,
} from './_chung.mjs';

const require2 = createRequire(import.meta.url);
const Database = require2(path.join(GOC, 'node_modules', 'better-sqlite3'));

const { check, tongKet } = taoBoDem();
// Thứ Sáu — ngày học bình thường, chạy vào ngày nào cũng cùng một đường.
const GIO_THU = '2026-12-18T09:00';
const NGAY = GIO_THU.slice(0, 10);
process.env.CASA_GIO_THU = GIO_THU;
const DIR = thuMucTam('nhat-ky-nghi-diem-danh-1712');
sinhDuLieu(DIR);
batPhanHe(DIR, ['xinphep', 'diemdanh', 'nhatky']);
daDoiMatKhau(DIR, 'giaovien4', 'ph.duy');
const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
// Không dòng điểm danh nào của nhóm Nhà trẻ 1 hôm đó: bài tự chấm.
{
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare("DELETE FROM attendance WHERE date = ? AND studentId IN ('s9','s10','s11')").run(NGAY);
  c.close();
}

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8427), dir: DIR, env: { CASA_GIO_THU: GIO_THU } });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const GV = (await login('giaovien4', '123456')).cookie;   // cô nhóm Nhà trẻ 1 (c4: s9, s10, s11)
const QT = await (async () => {
  const d = await login('hieutruong', mkQT);
  await req('POST', '/api/auth/set-new-password', { cookie: d.cookie, body: { newPassword: 'quantri2026' } });
  return (await login('hieutruong', 'quantri2026')).cookie;
})();

const HUY = 's9';     // gia đình gọi điện, cô chấm Nghỉ CP
const KHOI = 's11';   // không ai báo, cô chấm Nghỉ KP
const NGOC = 's10';   // đi học bình thường

const cham = (studentId, status) => req('POST', '/api/attendance/mark', {
  cookie: GV, body: { studentId, date: NGAY, status } });
const nhatKy = async () => {
  const r = await req('GET', `/api/nhatky?classId=c4&ngay=${NGAY}`, { cookie: GV });
  return { r, be: (id) => (r.data?.danhSach || []).find(x => x.studentId === id) };
};

// ===========================================================================
console.log('\n[1] Cô chấm Nghỉ CP và Nghỉ KP ở Điểm danh → Nhật ký ngày biết bé đang nghỉ');
{
  const a = await cham(HUY, 'absent_excused');
  const b = await cham(KHOI, 'absent_unexcused');
  check('đối chứng — cô chấm được hai dòng nghỉ', a.status === 200 && b.status === 200, [a.data, b.data]);

  const { r, be } = await nhatKy();
  check('màn Nhật ký mở được', r.status === 200, r.status);
  check('bé chấm Nghỉ CP được đánh dấu đang nghỉ', !!be(HUY)?.nghiPhep, be(HUY)?.nghiPhep);
  check('và nói rõ nguồn là sổ điểm danh (không bịa ra một lá đơn)',
    be(HUY)?.nghiPhep?.nguon === 'diem-danh', be(HUY)?.nghiPhep);
  check('bé chấm Nghỉ KP cũng được đánh dấu đang nghỉ', be(KHOI)?.nghiPhep?.nguon === 'diem-danh', be(KHOI)?.nghiPhep);
  check('bé đi học bình thường thì KHÔNG có dấu nghỉ', be(NGOC) && be(NGOC).nghiPhep === null, be(NGOC)?.nghiPhep);
}

// ===========================================================================
console.log('\n[2] Lưu cho cả nhóm → máy chủ NÓI RA, cả ba đường ghi');
{
  const { r } = await nhatKy();
  const bua = (r.data?.buaAn || [])[0]?.bua;
  check('đối chứng — ngày đó có bữa trong thực đơn', !!bua, r.data?.buaAn);
  const ca = [HUY, NGOC, KHOI];

  const b = await req('PUT', '/api/nhatky/bua', { cookie: GV, body: {
    ngay: NGAY, classId: 'c4', bua, danhSach: ca.map(studentId => ({ studentId, muc: 'het' })) } });
  check('PUT /api/nhatky/bua vẫn ghi được (nói ra, không chặn)', b.status === 200 && b.data?.daGhi === 3, b.data);
  check('và nhắc đúng hai bé đã chấm nghỉ',
    (b.data?.nhacNghi || []).map(x => x.studentId).sort().join(',') === [HUY, KHOI].sort().join(','), b.data?.nhacNghi);
  check('câu nhắc nói bé đã được chấm nghỉ ở Điểm danh, không nói "có đơn"',
    /chấm nghỉ ở Điểm danh/.test(b.data?.nhacNghiChu || '') && !/đơn nghỉ/.test(b.data?.nhacNghiChu || ''),
    b.data?.nhacNghiChu);

  const p = await req('PUT', '/api/nhatky', { cookie: GV, body: {
    ngay: NGAY, danhSach: [{ studentId: HUY, nguTuLuc: '11:30', nguDenLuc: '14:00' }] } });
  check('PUT /api/nhatky (đường cũ) cũng nhắc bé đã chấm nghỉ',
    p.status === 200 && (p.data?.nhacNghi || []).some(x => x.studentId === HUY), p.data);

  const v = await req('POST', '/api/nhatky/ve-sinh', { cookie: GV, body: {
    ngay: NGAY, loai: 'di-ve-sinh', luc: '10:00', studentIds: [HUY, NGOC] } });
  check('POST /api/nhatky/ve-sinh cũng nhắc, và chỉ nhắc bé đang nghỉ',
    v.status === 200 && (v.data?.nhacNghi || []).map(x => x.studentId).join(',') === HUY, v.data);
}

// ===========================================================================
console.log('\n[3] Bé có ĐƠN đã duyệt vẫn được nói như cũ, kèm lý do gia đình ghi');
{
  const PH = (await login('ph.duy', '123456')).cookie;
  const don = await req('POST', '/api/leave', { cookie: PH, body: {
    studentId: NGOC, fromDate: NGAY, toDate: NGAY, reason: 'Con đi khám răng' } });
  const duyet = await req('POST', `/api/leave/${don.data?.id}/review`, { cookie: QT, body: {
    status: 'approved', hoanTienAn: 'khong' } });
  check('đối chứng — gia đình gửi đơn, văn phòng duyệt', duyet.status === 200, [don.data, duyet.data]);

  const { be } = await nhatKy();
  check('bé có đơn: nguồn là đơn, giữ lý do gia đình ghi',
    be(NGOC)?.nghiPhep?.nguon === 'don' && be(NGOC)?.nghiPhep?.reason === 'Con đi khám răng', be(NGOC)?.nghiPhep);

  const p = await req('PUT', '/api/nhatky', { cookie: GV, body: {
    ngay: NGAY, danhSach: [{ studentId: NGOC, anTrua: 'het' }] } });
  check('ghi cho bé có đơn: câu nhắc vẫn nói "đơn nghỉ được duyệt"',
    /đơn nghỉ được duyệt/.test(p.data?.nhacNghiChu || '') && /gia đình sẽ đọc/.test(p.data?.nhacNghiChu || ''),
    p.data?.nhacNghiChu);
}

// ===========================================================================
console.log('\n[4] Bé tới lớp muộn, cô sửa lại thành có mặt → thôi nói bé nghỉ');
{
  const s = await cham(HUY, 'present');
  check('đối chứng — cô sửa được dòng điểm danh', s.status === 200, s.data);
  const { be } = await nhatKy();
  check('bé đã có mặt thì KHÔNG còn dấu nghỉ', be(HUY) && be(HUY).nghiPhep === null, be(HUY)?.nghiPhep);
  check('bé vẫn chấm Nghỉ KP thì vẫn còn dấu', be(KHOI)?.nghiPhep?.nguon === 'diem-danh', be(KHOI)?.nghiPhep);
}

// ===========================================================================
console.log('\n[5] Tắt phân hệ Điểm danh → thôi đọc sổ điểm danh, màn vẫn mở');
{
  const c = new Database(path.join(DIR, 'school.db'));
  c.prepare(`INSERT OR REPLACE INTO module_settings (moduleKey, enabled, updatedAt)
             VALUES ('diemdanh', 0, ?)`).run(new Date().toISOString());
  c.close();
  const { r, be } = await nhatKy();
  check('màn Nhật ký vẫn mở được khi Điểm danh đã tắt', r.status === 200, r.status);
  check('và thôi nói bé nghỉ theo sổ không còn ai cập nhật', be(KHOI) && be(KHOI).nghiPhep === null, be(KHOI)?.nghiPhep);
  check('bé có đơn vẫn được nói (Xin phép còn bật)', be(NGOC)?.nghiPhep?.nguon === 'don', be(NGOC)?.nghiPhep);
}

sv.dung();
donThuMucTam(DIR);
tongKet();
