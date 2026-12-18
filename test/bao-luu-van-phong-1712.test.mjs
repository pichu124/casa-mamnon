// Bài canh: VĂN PHÒNG CƠ SỞ THẤY BÉ BẢO LƯU CỦA CƠ SỞ MÌNH, KỂ CẢ SAU CHUYỂN
// NĂM HỌC (Đ289 — quantri-3, phần văn phòng).
//
// Chạy bằng:  TEST_PORT=8427 node test/bao-luu-van-phong-1712.test.mjs
//
// Chuyển năm đóng nhóm cũ mà không dời bé bảo lưu. Văn phòng — người làm việc
// bảo lưu hằng ngày — không vào được /api/schoolyear/alumni (403) và ô chọn
// nhóm của họ chỉ có nhóm đang mở, nên không còn đường nào tới bé.
//
//   [1] GET /api/admin/be-bao-luu: bé bảo lưu của cơ sở mình, kể cả ở nhóm đã
//       đóng, nói rõ nhóm đã đóng, KHÔNG trả lý do bảo lưu.
//   [2] Phân quyền: bé bảo lưu của cơ sở khác không lọt sang; phụ huynh và cô
//       không gọi được đường này.
//   [3] Văn phòng cho bé đi học lại vào nhóm đang mở, bé rời danh sách.
//   [4] Danh sách tra cứu ở tab Năm học (alumni) không làm rơi bé bảo lưu khi
//       trường đã có hơn 500 bé rời trường mới hơn.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu, khoaVaoCoSo,
  dungMayChu, taoBoDem, taoReq, taoLogin, taoBeRaTruong,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('bao-luu-van-phong-1712');
sinhDuLieu(DIR);
const mkQT = taoQuanTri(DIR, 'Hiệu Trưởng VP', 'vp_qt');
const mkVP = taoQuanTri(DIR, 'Văn Phòng CS1', 'vp_cs1');
daDoiMatKhau(DIR, 'vp_qt', 'vp_cs1');
datChucVu(DIR, 'vp_cs1', 'vanphong-coso');
khoaVaoCoSo(DIR, 'vp_cs1', 'cs1');
const mang = (r) => (Array.isArray(r.data) ? r.data : []);
const PORT = Number(process.env.TEST_PORT || 8427);

// Lượt đầu chạy với đồng hồ lùi 20 ngày: bé bảo lưu từ ngày ấy, rồi trường
// mới có thêm hàng trăm bé rời trường "hôm nay".
const luiNgay = (n) => {
  const d = new Date(Date.now() + 7 * 3600000 - n * 86400000);
  return d.toISOString().slice(0, 10);
};
const NGAY_BL = luiNgay(20);
let sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: `${NGAY_BL}T09:00` } });
let req = taoReq(sv.BASE);
let login = taoLogin(req);

try {
  let QT = (await login('vp_qt', mkQT)).cookie;
  let VP = (await login('vp_cs1', mkVP)).cookie;

  // Bé s5 sang nhóm Mầm 1 (cơ sở 2) rồi bảo lưu: đối chứng phân quyền.
  const cn = await req('PUT', '/api/admin/students/s5', { cookie: QT, body: { classId: 'c3' } });
  check('đối chứng — chuyển bé s5 sang Mầm 1 (cơ sở 2)', cn.status === 200, cn);
  const b5 = await req('POST', '/api/admin/students/s5/bao-luu', { cookie: QT, body: { lyDo: 'Chuyện nhà s5' } });
  check('đối chứng — ghi bảo lưu bé s5 ở cơ sở 2', b5.status === 200, b5);

  const bl = await req('POST', '/api/admin/students/s4/bao-luu',
    { cookie: VP, body: { duKienQuayLai: '2027-09', lyDo: 'Ốm dài ngày, chuyện riêng' } });
  check('đối chứng — văn phòng cơ sở 1 ghi bảo lưu bé s4 (Chồi 2)', bl.status === 200, bl);
  const pv = await req('GET', '/api/schoolyear/preview', { cookie: QT });
  const pr = await req('POST', '/api/schoolyear/promote', { cookie: QT, body: { namMoi: pv.data?.namMoi } });
  check('đối chứng — chuyển năm học được', pr.status === 200, pr);
  const moVP = (await req('GET', '/api/admin/overview', { cookie: VP })).data?.classes || [];
  check('đối chứng — với văn phòng, nhóm c1 không còn mở',
    moVP.length > 0 && !moVP.some(c => c.id === 'c1'), moVP.map(c => c.name));
  const al = await req('GET', '/api/schoolyear/alumni', { cookie: VP });
  check('đối chứng — văn phòng không vào được tra cứu bé ra trường (403)', al.status === 403, al.status);

  // =========================================================================
  console.log('\n[1] Văn phòng thấy bé bảo lưu của cơ sở mình');
  {
    const r = await req('GET', '/api/admin/be-bao-luu', { cookie: VP });
    check('GET /api/admin/be-bao-luu → 200', r.status === 200, r);
    const ds = Array.isArray(r.data) ? r.data : [];
    const s4 = ds.find(s => s.id === 's4');
    check('CÓ BÉ S4 dù nhóm Chồi 2 đã đóng', !!s4, ds.map(s => s.id));
    check('nói nhóm cũ Chồi 2 và nhóm đã đóng',
      s4?.className === 'Chồi 2' && s4?.nhomDaDong === true && s4?.classId === 'c1', s4);
    check('kèm ngày bắt đầu và tháng hẹn quay lại',
      s4?.baoLuu?.tuNgay === NGAY_BL && s4?.baoLuu?.duKienQuayLai === '2027-09', s4?.baoLuu);
    check('KHÔNG TRẢ LÝ DO BẢO LƯU', !!s4 && !JSON.stringify(r.data).includes('Ốm dài ngày') && !('lyDo' in s4.baoLuu), s4);
    check('chỉ bé đang bảo lưu: không có bé đang học nào',
      ds.length > 0 && ds.every(s => s.baoLuu && s.active === false),
      ds.map(s => [s.id, s.active]));
  }

  // =========================================================================
  console.log('\n[2] Phân quyền');
  {
    const ds = mang(await req('GET', '/api/admin/be-bao-luu', { cookie: VP }));
    check('BÉ BẢO LƯU CỦA CƠ SỞ 2 KHÔNG LỌT SANG văn phòng cơ sở 1', !ds.some(s => s.id === 's5'), ds.map(s => s.id));
    const dsQT = mang(await req('GET', '/api/admin/be-bao-luu', { cookie: QT }));
    check('đối chứng — ban giám hiệu thấy cả hai bé s4, s5',
      dsQT.some(s => s.id === 's4') && dsQT.some(s => s.id === 's5'), dsQT.map(s => s.id));
    check('kể cả với ban giám hiệu cũng không trả lý do', !JSON.stringify(dsQT).includes('Chuyện nhà s5'));
    const ph = await login('phuhuynh', '123456');
    const rPh = await req('GET', '/api/admin/be-bao-luu', { cookie: ph.cookie });
    check('phụ huynh gọi → bị chặn', rPh.status === 403 || rPh.status === 401, rPh.status);
    const gv = await login('giaovien', '123456');
    const rGv = await req('GET', '/api/admin/be-bao-luu', { cookie: gv.cookie });
    check('cô gọi → bị chặn', rGv.status === 403 || rGv.status === 401, rGv.status);
  }

  // =========================================================================
  console.log('\n[3] Văn phòng cho bé đi học lại vào nhóm đang mở');
  {
    const la2 = moVP.find(c => c.name === 'Lá 2');
    check('đối chứng — cơ sở 1 có nhóm Lá 2 của năm mới', !!la2, moVP.map(c => c.name));
    const tuChoi = await req('PUT', '/api/admin/students/s4', { cookie: VP, body: { active: true } });
    check('không chọn nhóm → 400, lời báo trung tính "đã đóng", không đoán lý do',
      tuChoi.status === 400 && /Chồi 2 đã đóng/.test(tuChoi.data?.error || '')
        && !/chuyển năm/.test(tuChoi.data?.error || ''), tuChoi.data);
    const r = await req('PUT', '/api/admin/students/s4', { cookie: VP, body: { active: true, classId: la2?.id } });
    check('văn phòng nhận lại bé vào Lá 2 → 200', r.status === 200 && r.data?.classId === la2?.id, r);
    const ds = mang(await req('GET', '/api/admin/be-bao-luu', { cookie: VP }));
    check('bé rời danh sách bảo lưu', !ds.some(s => s.id === 's4'), ds.map(s => s.id));
    const dangHoc = mang(await req('GET', '/api/admin/students', { cookie: VP }));
    check('bé có trong danh sách bé đang học của văn phòng', dangHoc.some(s => s.id === 's4'), dangHoc.length);
  }

  // =========================================================================
  console.log('\n[4] Tra cứu ở tab Năm học không làm rơi bé bảo lưu sau mốc 500');
  {
    // Bảo lưu lại một bé của cơ sở 1 trong lượt đồng hồ lùi.
    const be = (await req('GET', '/api/admin/students', { cookie: QT })).data.find(s => s.id !== 's4');
    const g = await req('POST', `/api/admin/students/${be.id}/bao-luu`, { cookie: QT, body: {} });
    check('đối chứng — ghi bảo lưu một bé nữa', g.status === 200, g);
    sv.dung();
    // 600 bé rời trường MỚI HƠN ngày bé ấy bắt đầu bảo lưu.
    taoBeRaTruong(DIR, 'c2', 600, luiNgay(0), 'nhieu');
    sv = await dungMayChu({ port: PORT, dir: DIR });
    req = taoReq(sv.BASE);
    login = taoLogin(req);
    QT = (await login('vp_qt', mkQT)).cookie;
    VP = (await login('vp_cs1', mkVP)).cookie;
    const ds = mang(await req('GET', '/api/schoolyear/alumni', { cookie: QT }));
    check('đối chứng — danh sách bé ra trường bị cắt ở 500 bé gần nhất',
      ds.filter(s => !s.baoLuu).length === 500, ds.filter(s => !s.baoLuu).length);
    const x = ds.find(s => s.id === be.id);
    check('BÉ BẢO LƯU VẪN CÓ TRONG TRA CỨU, kèm nhãn', !!x?.baoLuu, ds.filter(s => s.baoLuu).map(s => s.id));
    check('không trùng dòng', ds.filter(s => s.id === be.id).length === 1);
    const vp = mang(await req('GET', '/api/admin/be-bao-luu', { cookie: VP }));
    check('văn phòng cũng thấy bé ấy', vp.some(s => s.id === be.id), vp.map(s => s.id));
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
