// Bài canh MÀN DUYỆT KẾ HOẠCH KHÔNG GIẤU PHẦN GỬI TỪ KỲ TRƯỚC — Đ289, lỗi kehoachbe-1.
//
// Chạy bằng:  node test/ke-hoach-cho-duyet-ky-truoc-1712.test.mjs   (TEST_PORT đổi được cổng)
//
// Cuối tháng cô soạn kế hoạch tháng sau rồi bấm "Gửi quản lý duyệt" — cách làm
// bình thường. Sang ngày 01 tháng sau, ô Kế hoạch trên trang chủ của người duyệt
// báo 1 việc chờ, nhưng màn Duyệt (mặc định "Tháng gửi = tháng này", "Đang chờ
// duyệt") hiện "Duyệt (0)" và "Không có phần kế hoạch nào chờ duyệt". Phần ấy
// treo ở "chờ duyệt": cô không sửa được, gia đình không thấy kế hoạch.
//
// Gốc: GET /api/kehoachbe/cho-duyet lọc cả phần ĐANG CHỜ theo ngày gửi nằm TRONG
// kỳ đang xem. Nay ở chế độ "Đang chờ duyệt" kỳ chỉ chặn trên (gửi tới hết kỳ
// đó); bộ lọc trong kỳ vẫn giữ nguyên cho "Mọi phần đã gửi".
//
// Ngày gửi ghi bằng đồng hồ thật, nên bài gửi ở ngày thật rồi dựng lại máy chủ
// với đồng hồ giả (CASA_GIO_THU) ngày 02 của tháng sau.
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu, taoBoDem, taoReq, taoLogin,
  batPhanHe, HOM_NAY,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('ke-hoach-cho-duyet-ky-truoc');
sinhDuLieu(DIR);
batPhanHe(DIR, ['kehoachbe', 'hanhtrinh']);
const mkHT = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
daDoiMatKhau(DIR, 'hieutruong');
const PORT = Number(process.env.TEST_PORT || 8401);

const lechThang = (thang, n) => {
  const [y, m] = thang.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
const THANG_GUI = HOM_NAY().slice(0, 7);          // tháng cô bấm gửi (ngày thật)
const THANG_KE = lechThang(THANG_GUI, 1);         // kế hoạch cho tháng sau
const NGAY_XEM = `${THANG_KE}-02`;                // người duyệt mở màn hình ngày 02 tháng sau
const SID = 's1';

let keId = null;
let sv = await dungMayChu({ port: PORT, dir: DIR });
try {
  const req = taoReq(sv.BASE);
  const GV = (await taoLogin(req)('giaovien', '123456')).cookie;
  console.log(`\n[1] Ngày thật (tháng ${THANG_GUI}): cô soạn và gửi kế hoạch tháng ${THANG_KE} cho bé`);
  const dm = (await req('GET', '/api/kehoachbe/bai-hoc', { cookie: GV })).data || {};
  const bai = (dm.baiHoc || []).find(b => b.gocLinhVuc === 'giac-quan');
  const luu = await req('PUT', '/api/kehoachbe', { cookie: GV, body: { classId: 'c1', thang: THANG_KE, chuongTrinh: 'chu-nhiem',
    danhSach: [{ studentId: SID, capNhatLucGoc: null, baiHoc: [{ baiHocId: bai.id, nhan: 'hoc-moi' }], muc: [{ gocLinhVuc: 'toan', noiDung: 'Đếm hạt tới 10' }] }] } });
  check('cô lưu kế hoạch tháng sau', luu.status === 200 && luu.data.daLuu === 1, luu.data);
  const gui = await req('POST', '/api/kehoachbe/gui-duyet', { cookie: GV, body: { classId: 'c1', thang: THANG_KE, studentId: SID, chuongTrinh: 'chu-nhiem' } });
  check('cô gửi quản lý duyệt', gui.status === 200 && gui.data.daGui === 1, gui.data);
  const ds = ((await req('GET', `/api/kehoachbe?classId=c1&thang=${THANG_KE}`, { cookie: GV })).data || {}).danhSach || [];
  const ke = (ds.find(x => x.studentId === SID) || {}).ke;
  keId = ke && ke.id;
  check('phần Montessori của bé đang chờ duyệt', ke && ke.chuongTrinh['chu-nhiem'].trangThai === 'cho-duyet', ke && ke.chuongTrinh);
} finally { await sv.dungHan(); }

sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: `${NGAY_XEM}T09:00` } });
try {
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const HT = (await login('hieutruong', mkHT)).cookie;
  const GV = (await login('giaovien', '123456')).cookie;
  const phanCua = (d) => (d.nhom || []).flatMap(n => n.ds).filter(x => x.keId === keId && x.chuongTrinh === 'chu-nhiem');
  const xem = async (q) => (await req('GET', `/api/kehoachbe/cho-duyet?${q}`, { cookie: HT })).data || {};

  console.log(`\n[2] Ngày ${NGAY_XEM} (giả): người duyệt mở màn Duyệt mặc định`);
  const hh = ((await req('GET', '/api/dashboard/badges', { cookie: HT })).data || {}).kehoachbe;
  check('đối chứng — huy hiệu trang chủ báo 1 kế hoạch chờ duyệt', hh === 1, hh);
  // Đúng câu màn hình hỏi (view.js urlDuyet): ky=thang, moc = tháng này, đang chờ duyệt.
  const macDinh = await xem(`ky=thang&moc=${THANG_KE}&trangThai=cho-duyet`);
  check('kỳ mặc định là tháng đang xem', macDinh.moc === THANG_KE, macDinh.moc);
  check('phần gửi từ tháng trước VẪN hiện trong "Đang chờ duyệt" tháng này', phanCua(macDinh).length === 1, macDinh.nhom);
  check('số trên tab (tong) không còn là 0', macDinh.tong === 1, macDinh.tong);
  const soKe = new Set((macDinh.nhom || []).flatMap(n => n.ds.map(x => x.keId))).size;
  check('số kế hoạch trên màn duyệt khớp huy hiệu trang chủ', soKe === hh, { soKe, hh });
  const khongMoc = await xem('trangThai=cho-duyet');
  check('không truyền kỳ (máy chủ tự lấy tháng này) cũng thấy', phanCua(khongMoc).length === 1, khongMoc.tong);
  check('xem theo NGÀY hôm nay cũng thấy', phanCua(await xem(`ky=ngay&moc=${NGAY_XEM}`)).length === 1);
  check('xem theo NĂM nay cũng thấy', phanCua(await xem(`ky=nam&moc=${THANG_KE.slice(0, 4)}`)).length === 1);

  console.log('\n[3] Những chỗ phải giữ nguyên');
  const truoc = await xem(`ky=thang&moc=${lechThang(THANG_GUI, -1)}&trangThai=cho-duyet`);
  check('kỳ KẾT THÚC TRƯỚC ngày gửi thì không có (kỳ vẫn chặn trên)', phanCua(truoc).length === 0, truoc.tong);
  const namCu = await xem(`ky=nam&moc=${Number(THANG_GUI.slice(0, 4)) - 3}`);
  check('năm cũ không có', phanCua(namCu).length === 0, namCu.tong);
  const tatCaNay = await xem(`ky=thang&moc=${THANG_KE}&trangThai=tat-ca`);
  check('"Mọi phần đã gửi" vẫn lọc đúng tháng gửi: tháng này không có', phanCua(tatCaNay).length === 0, tatCaNay.tong);
  const tatCaGui = await xem(`ky=thang&moc=${THANG_GUI}&trangThai=tat-ca`);
  check('"Mọi phần đã gửi" tháng cô bấm gửi thì có', phanCua(tatCaGui).length === 1, tatCaGui.tong);
  const coXem = await req('GET', `/api/kehoachbe/cho-duyet?ky=thang&moc=${THANG_KE}`, { cookie: GV });
  check('cô vẫn không mở được màn duyệt', coXem.status === 403, coXem.status);

  console.log('\n[4] Duyệt được ngay từ màn mặc định — kế hoạch không còn treo');
  const d = await req('POST', '/api/kehoachbe/duyet', { cookie: HT, body: { quyetDinh: 'da-duyet', phan: [{ keId, chuongTrinh: 'chu-nhiem' }] } });
  check('người duyệt duyệt phần ấy', d.status === 200 && d.data.so === 1, d.data);
  const sau = await xem(`ky=thang&moc=${THANG_KE}&trangThai=cho-duyet`);
  check('màn duyệt hết việc chờ', sau.tong === 0, sau.tong);
  // Huy hiệu bằng 0 thì máy chủ bỏ hẳn khoá (lib/huy-hieu.js).
  const hhSau = await req('GET', '/api/dashboard/badges', { cookie: HT });
  check('huy hiệu trang chủ hết số', hhSau.status === 200 && !('kehoachbe' in (hhSau.data || {})), hhSau.data);
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
