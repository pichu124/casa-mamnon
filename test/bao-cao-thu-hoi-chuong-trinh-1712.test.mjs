// Bài canh THU HỒI BÁO CÁO HỌC TẬP THEO CHƯƠNG TRÌNH (Đ289, lỗi baocao-xuat-4).
//
// Chạy bằng:  node test/bao-cao-thu-hoi-chuong-trinh-1712.test.mjs
//
// Lỗi: cô nước ngoài cùng nhóm thu hồi được báo cáo THÁNG mà cô phụ trách đã
// gửi và gia đình đã đọc. Bản biến khỏi phía gia đình, cô nước ngoài không gửi
// lại được (403), và không ai được báo.
//
// Chủ dự án chốt 17/12:
//   [1] Cô chỉ thu hồi được loại báo cáo cô soạn được. Màn soạn biết trước
//       (`thuHoiDuoc`) để ẩn nút.
//   [2] Ngoại lệ giữ Đ281: nhóm CHƯA khai cô nào giữ chương trình của loại ấy
//       thì cô trong nhóm vẫn thu hồi được như cũ.
//   [3] Quản trị thu hồi được mọi bản.
//   [4] Bản ĐÃ CÔNG BỐ bị thu hồi thì báo chuông cô soạn bản và người duyệt,
//       trừ chính người thu hồi. Bản chưa tới gia đình thì không báo ai.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const CONG = Number(process.env.TEST_PORT || 8435);

const DIR = thuMucTam('bao-cao-thu-hoi-1712');
sinhDuLieu(DIR, { phanHe: true });
batPhanHe(DIR, ['baocaohoctap']);
const mk = taoQuanTri(DIR, 'Hiệu Trưởng', 'th1712_ht');
daDoiMatKhau(DIR, 'th1712_ht');

const sv = await dungMayChu({ port: CONG, dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
try {
  const HT = (await login('th1712_ht', mk)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;       // cô phụ trách nhóm c1 (t1)
  const GV3 = (await login('giaovien3', '123456')).cookie;     // cô phụ trách thứ hai của c1 (t3)
  const GVNN = (await login('giaovien.nn', '123456')).cookie;  // cô nước ngoài của c1 (t5)
  const PH = (await login('phuhuynh', '123456')).cookie;       // mẹ bé s1
  const THANG = HOM_NAY().slice(0, 7);
  const KY = { tuNgay: `${THANG}-01`, denNgay: HOM_NAY() };

  const mau = (await req('GET', '/api/baocaohoctap/mau', { cookie: HT })).data.mau || [];
  const mauThang = mau.find(m => m.loai === 'thang' && m.active);
  const mauTC = mau.find(m => m.loai === 'thechat' && m.active);
  check('chuẩn bị: có mẫu báo cáo tháng và mẫu thể chất', !!mauThang && !!mauTC, mau.map(m => m.loai));

  // Soạn một ô chữ, gửi, quản lý duyệt với ngày công bố hôm nay.
  async function congBo(cookie, studentId, mauId) {
    const mo = await req('POST', '/api/baocaohoctap/ban', { cookie, body: { studentId, mauId, ...KY } });
    const id = mo.data.ban?.id;
    const o = (mo.data.ban?.dong || []).find(d => d.kieu === 'chu');
    await req('PUT', `/api/baocaohoctap/ban/${id}`, { cookie, body: { o: [{ dongId: o?.id, chu: 'Con tự rót nước.' }] } });
    const g = await req('POST', `/api/baocaohoctap/ban/${id}/gui`, { cookie, body: {} });
    const d = await req('POST', `/api/baocaohoctap/ban/${id}/duyet`, { cookie: HT, body: { quyetDinh: 'da-duyet', ngayCongBo: '' } });
    check(`chuẩn bị: bản ${id} đã gửi và đã công bố`, g.status === 200 && d.status === 200 && d.data.daBao === true, [g.data, d.data]);
    return id;
  }
  const chuongThuHoi = async (cookie) => ((await req('GET', '/api/notifications/rieng-nv', { cookie })).data || [])
    .filter(n => n.loai === 'bao-cao-tra-lai' && /thu về nháp/.test(n.title));

  // =========================================================================
  console.log('\n[1] Cô nước ngoài KHÔNG thu hồi được báo cáo tháng của cô phụ trách');
  const B1 = await congBo(GV, 's1', mauThang.id);
  check('đối chứng: gia đình bé s1 đang đọc bản', (await req('GET', `/api/baocaohoctap/ban/${B1}`, { cookie: PH })).status === 200);
  const nn = await req('POST', `/api/baocaohoctap/ban/${B1}/thu-hoi`, { cookie: GVNN, body: {} });
  check('cô nước ngoài gọi thu-hoi bản tháng → 403, câu tiếng Việt nói rõ việc của ai',
    nn.status === 403 && /cô phụ trách nhóm/.test(nn.data?.error || ''), [nn.status, nn.data]);
  check('…gia đình vẫn đọc được bản', (await req('GET', `/api/baocaohoctap/ban/${B1}`, { cookie: PH })).status === 200);
  const xemNN = await req('GET', `/api/baocaohoctap/ban/${B1}`, { cookie: GVNN });
  check('màn soạn của cô nước ngoài: thuHoiDuoc = false (ẩn nút)', xemNN.status === 200 && xemNN.data.ban?.thuHoiDuoc === false, xemNN.data.ban?.thuHoiDuoc);
  const xemGV = await req('GET', `/api/baocaohoctap/ban/${B1}`, { cookie: GV3 });
  check('màn soạn của cô phụ trách: thuHoiDuoc = true', xemGV.data.ban?.thuHoiDuoc === true, xemGV.data.ban?.thuHoiDuoc);
  const xemHT = await req('GET', `/api/baocaohoctap/ban/${B1}`, { cookie: HT });
  check('màn của quản trị: thuHoiDuoc = true', xemHT.data.ban?.thuHoiDuoc === true, xemHT.data.ban?.thuHoiDuoc);
  const xemPH = await req('GET', `/api/baocaohoctap/ban/${B1}`, { cookie: PH });
  check('gia đình không nhận cờ thuHoiDuoc', xemPH.status === 200 && !('thuHoiDuoc' in (xemPH.data.ban || {})), xemPH.data.ban);

  // =========================================================================
  console.log('\n[4] Bản đã công bố bị thu hồi: báo cô soạn và người duyệt, trừ người thu hồi');
  const truocGV = (await chuongThuHoi(GV)).length;
  const truocHT = (await chuongThuHoi(HT)).length;
  const th3 = await req('POST', `/api/baocaohoctap/ban/${B1}/thu-hoi`, { cookie: GV3, body: {} });
  check('cô phụ trách thứ hai thu hồi bản tháng → 200, về nháp', th3.status === 200 && th3.data.ban?.trangThai === 'nhap', th3.data);
  const cGV = await chuongThuHoi(GV);
  const cHT = await chuongThuHoi(HT);
  check('cô đã soạn bản (giaovien) nhận đúng một chuông thu hồi, có tên bé',
    cGV.length === truocGV + 1 && /Báo cáo học tập của bé .+ đã được thu về nháp/.test(cGV[0]?.title || '')
      && cGV[0]?.studentId === 's1', cGV);
  check('người đã duyệt (hiệu trưởng) nhận đúng một chuông thu hồi', cHT.length === truocHT + 1, cHT);
  check('người thu hồi không tự báo mình', (await chuongThuHoi(GV3)).length === 0);
  check('cô nước ngoài (không soạn, không duyệt) không nhận', (await chuongThuHoi(GVNN)).length === 0);

  console.log('\n    Bản CHƯA tới gia đình bị rút lại thì không báo ai');
  const g2 = await req('POST', `/api/baocaohoctap/ban/${B1}/gui`, { cookie: GV, body: {} });
  check('chuẩn bị: cô gửi lại, đang chờ duyệt', g2.status === 200 && g2.data.choDuyet === true, g2.data);
  const rut = await req('POST', `/api/baocaohoctap/ban/${B1}/thu-hoi`, { cookie: GV, body: {} });
  check('cô rút lại bản chờ duyệt → 200', rut.status === 200, rut.data);
  check('…hiệu trưởng không nhận thêm chuông thu hồi nào', (await chuongThuHoi(HT)).length === truocHT + 1);

  // =========================================================================
  console.log('\n[3] Quản trị thu hồi được mọi bản');
  const g3 = await req('POST', `/api/baocaohoctap/ban/${B1}/gui`, { cookie: GV, body: {} });
  const d3 = await req('POST', `/api/baocaohoctap/ban/${B1}/duyet`, { cookie: HT, body: { quyetDinh: 'da-duyet', ngayCongBo: '' } });
  check('chuẩn bị: công bố lại', g3.status === 200 && d3.status === 200, [g3.data, d3.data]);
  const truocGV2 = (await chuongThuHoi(GV)).length;
  const thHT = await req('POST', `/api/baocaohoctap/ban/${B1}/thu-hoi`, { cookie: HT, body: {} });
  check('hiệu trưởng thu hồi bản tháng → 200', thHT.status === 200 && thHT.data.ban?.trangThai === 'nhap', thHT.data);
  check('…cô đã soạn được báo, hiệu trưởng (vừa duyệt vừa thu hồi) không tự báo mình',
    (await chuongThuHoi(GV)).length === truocGV2 + 1 && (await chuongThuHoi(HT)).length === truocHT + 1);

  // =========================================================================
  console.log('\n[2] Nhóm CHƯA khai cô thể chất: cô trong nhóm vẫn thu hồi bản thể chất như cũ');
  const B2 = await congBo(GV, 's1', mauTC.id);
  const xemNN2 = await req('GET', `/api/baocaohoctap/ban/${B2}`, { cookie: GVNN });
  check('màn soạn của cô nước ngoài: thuHoiDuoc = true cho bản thể chất', xemNN2.data.ban?.thuHoiDuoc === true, xemNN2.data.ban?.thuHoiDuoc);
  const nn2 = await req('POST', `/api/baocaohoctap/ban/${B2}/thu-hoi`, { cookie: GVNN, body: {} });
  check('cô nước ngoài thu hồi bản thể chất → 200, về nháp', nn2.status === 200 && nn2.data.ban?.trangThai === 'nhap', nn2.data);
} finally {
  await sv.dung();
  donThuMucTam(DIR);
}
tongKet();
