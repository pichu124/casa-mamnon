// Bài canh: BÉ ĐANG BẢO LƯU QUA LƯỢT CHUYỂN NĂM HỌC (Đ289 — quantri-3).
//
// Chạy bằng:  TEST_PORT=8425 node test/bao-luu-chuyen-nam-1712.test.mjs
//
// Chuyển năm chỉ đưa bé ĐANG HỌC lên nhóm mới rồi đóng nhóm cũ. Bé bảo lưu
// (active = 0, còn dòng `hoc_sinh_bao_luu`) ở lại nhóm đã đóng — cố ý, chuyển
// năm không tự dời bé đang nghỉ. Hai chỗ hỏng trước bản vá:
//
//   [1] Danh sách "Bé đã ra trường" lẫn cả bé bảo lưu, không gì phân biệt.
//   [2] "Nhận lại" (PUT {active:true}) trả 200 mà bé vẫn nằm trong nhóm đã
//       đóng: không cô nào thấy, văn phòng không thấy, không vào sổ điểm danh.
//       Nay máy chủ trả 400 và đòi chọn một nhóm đang mở.
//   [3] Chọn nhóm đang mở thì nhận lại được, bé về đúng nhóm ấy.
//   [4] Đối chứng: nhận lại bé có nhóm cũ còn mở vẫn một chạm như trước.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, khoaVaoCoSo,
  dungMayChu, taoBoDem, taoReq, taoLogin, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bao-luu-chuyen-nam-1712');
sinhDuLieu(DIR);
const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng BL', 'bl_qt');
const mkQL = taoQuanTri(DIR, 'Quản Lý BL', 'bl_ql');
daDoiMatKhau(DIR, 'bl_qt', 'bl_ql');
datChucVu(DIR, 'bl_ql', 'quanly-coso');
khoaVaoCoSo(DIR, 'bl_ql', 'cs1');
const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8425), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);

try {
  const QT = (await login('bl_qt', mkQT)).cookie;
  const QL = (await login('bl_ql', mkQL)).cookie;

  const bl = await req('POST', '/api/admin/students/s4/bao-luu', { cookie: QT, body: { duKienQuayLai: '2027-09' } });
  check('đối chứng — ghi bảo lưu bé s4 (nhóm Chồi 2) được', bl.status === 200, bl);
  const pv = await req('GET', '/api/schoolyear/preview', { cookie: QT });
  const pr = await req('POST', '/api/schoolyear/promote', { cookie: QT, body: { namMoi: pv.data?.namMoi } });
  check('đối chứng — chuyển năm học được', pr.status === 200, pr);
  const truoc = (await req('GET', '/api/admin/students?keCaNghi=1', { cookie: QT })).data.find(s => s.id === 's4');
  check('CHUYỂN NĂM KHÔNG TỰ DỜI BÉ BẢO LƯU: vẫn ở nhóm cũ c1, vẫn nghỉ, vẫn nhãn bảo lưu',
    truoc?.classId === 'c1' && truoc.active === false && !!truoc.baoLuu, truoc);
  const moTruoc = (await req('GET', '/api/admin/overview', { cookie: QT })).data.classes.map(c => c.id);
  check('đối chứng — nhóm c1 đã đóng', !moTruoc.includes('c1'), moTruoc);

  // =========================================================================
  console.log('\n[1] Bé bảo lưu không bị tính là ra trường');
  {
    const ds = (await req('GET', '/api/schoolyear/alumni', { cookie: QT })).data || [];
    const s4 = ds.find(s => s.id === 's4');
    check('danh sách tra cứu vẫn có bé s4 (không có chỗ nào khác tìm ra bé)', !!s4, ds.map(s => s.id));
    check('BÉ S4 MANG NHÃN BẢO LƯU, kèm ngày bắt đầu và tháng hẹn quay lại',
      s4?.baoLuu?.tuNgay === HOM_NAY() && s4?.baoLuu?.duKienQuayLai === '2027-09', s4?.baoLuu);
    check('và nói rõ nhóm cũ của bé đã đóng', s4?.nhomDaDong === true, s4);
    const raTruong = ds.filter(s => s.id !== 's4');
    check('đối chứng — bé Lá 1 ra trường thật thì không mang nhãn bảo lưu',
      raTruong.length > 0 && raTruong.every(s => s.baoLuu === null), raTruong.map(s => [s.id, s.baoLuu]));
    const dsQL = (await req('GET', '/api/schoolyear/alumni', { cookie: QL })).data || [];
    check('quản lý cơ sở 1 cũng thấy bé s4 kèm nhãn bảo lưu',
      !!dsQL.find(s => s.id === 's4')?.baoLuu, dsQL.map(s => s.id));
  }

  // =========================================================================
  console.log('\n[2] Nhận lại mà nhóm cũ đã đóng: phải chọn nhóm đang mở');
  {
    const r = await req('PUT', '/api/admin/students/s4', { cookie: QT, body: { active: true } });
    check('NHẬN LẠI KHÔNG CHỌN NHÓM → 400', r.status === 400, r);
    check('lời báo bảo chọn nhóm đang mở', /chọn.*nhóm.*đang mở/i.test(r.data?.error || ''), r.data);
    const r2 = await req('PUT', '/api/admin/students/s4', { cookie: QT, body: { active: true, classId: 'c2' } });
    check('chọn một nhóm cũng đã đóng (Lá 1) → 400', r2.status === 400, r2);
    const sau = (await req('GET', '/api/admin/students?keCaNghi=1', { cookie: QT })).data.find(s => s.id === 's4');
    check('bị từ chối thì KHÔNG ĐỔI GÌ: bé vẫn nghỉ, vẫn nhóm c1, vẫn nhãn bảo lưu',
      sau?.active === false && sau.classId === 'c1' && !!sau.baoLuu, sau);
  }

  // =========================================================================
  console.log('\n[3] Chọn nhóm đang mở thì nhận lại được');
  {
    const lop = (await req('GET', '/api/admin/overview', { cookie: QL })).data.classes;
    const la2 = lop.find(c => c.name === 'Lá 2');
    check('đối chứng — cơ sở 1 có nhóm Lá 2 của năm mới', !!la2, lop.map(c => c.name));
    const r = await req('PUT', '/api/admin/students/s4', { cookie: QL, body: { active: true, classId: la2?.id } });
    check('quản lý cơ sở nhận lại bé vào Lá 2 → 200', r.status === 200, r);
    check('bé đang học, ở đúng nhóm Lá 2', r.data?.active === true && r.data?.classId === la2?.id, r.data);
    const dsQL = (await req('GET', '/api/admin/students', { cookie: QL })).data || [];
    check('BÉ CÓ TRONG DANH SÁCH BÉ ĐANG HỌC CỦA CƠ SỞ 1', dsQL.some(s => s.id === 's4'), dsQL.length);
    const ls = (await req('GET', '/api/schoolyear/lich-su-lop?studentId=s4', { cookie: QT })).data || [];
    check('lịch sử nhóm: Lá 2 mở từ hôm nay',
      ls.some(k => k.classId === la2?.id && k.tu === HOM_NAY() && k.hienTai), ls);
    check('lịch sử nhóm vẫn giữ giai đoạn Chồi 2', ls.some(k => k.classId === 'c1' && !k.hienTai), ls);
    const al = (await req('GET', '/api/schoolyear/alumni', { cookie: QT })).data || [];
    check('bé không còn trong danh sách tra cứu bé đã rời', !al.some(s => s.id === 's4'), al.map(s => s.id));
  }

  // =========================================================================
  console.log('\n[4] Đối chứng: nhóm cũ còn mở thì nhận lại một chạm như trước');
  {
    const be = (await req('GET', '/api/admin/students', { cookie: QT })).data.find(s => s.id !== 's4');
    const g = await req('POST', `/api/admin/students/${be.id}/bao-luu`, { cookie: QT, body: {} });
    check('ghi bảo lưu một bé ở nhóm đang mở', g.status === 200, g);
    const r = await req('PUT', `/api/admin/students/${be.id}`, { cookie: QT, body: { active: true } });
    check('nhận lại không chọn nhóm → 200, về đúng nhóm cũ',
      r.status === 200 && r.data?.active === true && r.data?.classId === be.classId, r);
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
