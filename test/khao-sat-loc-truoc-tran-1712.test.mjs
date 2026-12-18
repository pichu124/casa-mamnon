// Bài canh DANH SÁCH KHẢO SÁT LỌC THEO NGƯỜI XEM TRƯỚC KHI CẮT TRẦN (Đ289, lien-lac-3).
//
// Chạy bằng:  node test/khao-sat-loc-truoc-tran-1712.test.mjs
//
// `GET /api/surveys` có trần 100 dòng để màn gia đình không phải tải cả lịch
// sử khảo sát của trường. Lỗi cũ: câu truy vấn cắt 100 dòng TRÊN TOÀN TRƯỜNG
// rồi mới lọc theo người xem. Khảo sát không tự đóng, nên khi ba cơ sở có hơn
// 100 khảo sát đang mở mới hơn khảo sát của nhóm Chồi 2, gia đình nhóm Chồi 2
// mở mục Khảo sát thấy trống — trong khi huy hiệu trang chủ vẫn báo có khảo
// sát chưa trả lời — và cô không thấy khảo sát chính mình đã gửi.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, datChucVu,
  dungMayChu, taoBoDem, taoReq, taoLogin,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('khao-sat-loc-truoc-tran-1712');
sinhDuLieu(DIR);
const mkBgh = taoQuanTri(DIR, 'Hiệu Trưởng K', 'k_bgh');
daDoiMatKhau(DIR, 'k_bgh');
datChucVu(DIR, 'k_bgh', 'hieu-truong');

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 8419), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const HAN = '2099-12-31';

try {
  const BGH = (await login('k_bgh', mkBgh)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;   // t1, nhóm c1
  const PH = (await login('ph.minh', '123456')).cookie;    // p5, con s6 học c1
  check('đối chứng — đăng nhập đủ ba vai', [BGH, GV, PH].every(Boolean));

  // =========================================================================
  console.log('\n[1] Khảo sát của nhóm Chồi 2 bị 100 khảo sát mới hơn của nhóm khác đè lên');
  const tao = await req('POST', '/api/surveys', { cookie: GV, body: {
    title: 'Giờ đón nhóm Chồi 2', audience: 'class', deadline: HAN,
    questions: [{ text: 'Giờ đón có hợp với nhà mình không?', type: 'choice', options: ['Có', 'Không'] }],
  } });
  check('cô gửi được khảo sát cho nhóm mình', tao.status === 201 && tao.data?.id, tao);
  const maCuaCo = tao.data.id;

  let taoDu = 0;
  for (let i = 0; i < 105; i++) {
    const r = await req('POST', '/api/surveys', { cookie: BGH, body: {
      title: `Khảo sát nhóm khác số ${i}`, audience: 'class', classId: 'c2', deadline: HAN,
      questions: [{ text: 'Ý kiến của nhà mình?', type: 'text' }],
    } });
    if (r.status === 201) taoDu++;
  }
  check('đối chứng — ban giám hiệu tạo đủ 105 khảo sát đang mở cho nhóm c2', taoDu === 105, taoDu);

  const huyHieu = await req('GET', '/api/dashboard/badges', { cookie: PH });
  check('đối chứng — huy hiệu của gia đình báo có khảo sát chưa trả lời',
    huyHieu.status === 200 && huyHieu.data.khaosat >= 1, huyHieu.data);

  const dsPH = await req('GET', '/api/surveys', { cookie: PH });
  check('gia đình nhóm Chồi 2 thấy khảo sát của nhóm con mình trong danh sách',
    dsPH.status === 200 && dsPH.data.some(s => s.id === maCuaCo), dsPH.data.map?.(s => s.title));
  check('danh sách của gia đình khớp số huy hiệu báo chưa trả lời',
    dsPH.data.filter(s => s.status === 'open' && !s.answered).length === huyHieu.data.khaosat,
    { danhSach: dsPH.data.filter(s => s.status === 'open' && !s.answered).length, huyHieu: huyHieu.data.khaosat });
  check('gia đình không thấy khảo sát của nhóm c2', dsPH.data.every(s => s.audience !== 'c2'));

  const dsGV = await req('GET', '/api/surveys', { cookie: GV });
  check('cô thấy khảo sát chính mình đã gửi', dsGV.data.some(s => s.id === maCuaCo), dsGV.data.length);
  check('cô không thấy khảo sát của nhóm c2 cô không dạy', dsGV.data.every(s => s.audience !== 'c2'));

  // =========================================================================
  console.log('\n[2] Trần 100 dòng và thứ tự vẫn giữ nguyên');
  const dsBGH = await req('GET', '/api/surveys', { cookie: BGH });
  check('ban giám hiệu vẫn chỉ nhận tối đa 100 khảo sát', dsBGH.data.length === 100, dsBGH.data.length);
  check('các dòng không trùng nhau', new Set(dsBGH.data.map(s => s.id)).size === dsBGH.data.length);
  check('khảo sát mới nhất đứng đầu', dsBGH.data[0]?.title === 'Khảo sát nhóm khác số 104', dsBGH.data[0]?.title);

  const dong = await req('POST', `/api/surveys/${dsBGH.data[0].id}/close`, { cookie: BGH });
  check('đối chứng — đóng được một khảo sát', dong.status === 200, dong);
  const sauDong = await req('GET', '/api/surveys', { cookie: BGH });
  const viTriDong = sauDong.data.findIndex(s => s.status === 'closed');
  check('khảo sát đang mở vẫn đứng trước khảo sát đã đóng',
    viTriDong === -1 || sauDong.data.slice(viTriDong).every(s => s.status === 'closed'), viTriDong);
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
