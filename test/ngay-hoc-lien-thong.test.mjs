// Bài canh NGÀY HỌC LIÊN THÔNG (Đ263d): ngày học bù và thứ Bảy theo từng bé
// chảy đúng sang đơn nghỉ, tiền ăn, báo ăn, xuất báo cáo, trang chủ, ngày công
// và thực đơn.
//
// Chạy bằng:  node test/ngay-hoc-lien-thong.test.mjs
//
// Luật chủ dự án chốt 30/11 (DESIGN-263-QUYET):
//   • Ngày học bù (cả trường / một cơ sở) là ngày học ĐẦY ĐỦ: có tiền ăn, báo
//     ăn, thực đơn, và là ngày công của cô, nhân viên cơ sở đó.
//   • Thứ Bảy học thêm theo từng bé ('thu-bay') KHÔNG phát sinh tiền ăn: không
//     vào bảng tiền ăn, không vào báo ăn, không hoàn tiền ăn, không thực đơn,
//     không phải ngày công của ai. Nhưng vẫn là ngày học của bé: đơn nghỉ được
//     ghi sổ, "chưa điểm danh" được đếm.
//
// Máy chủ chạy trên ĐỒNG HỒ THỬ (CASA_GIO_THU), mỗi giai đoạn một ngày:
//   A thứ Ba 01/12 — văn phòng khai lịch, gia đình gửi đơn, văn phòng soạn thực đơn
//   B thứ Bảy 05/12 — ngày học thêm của s1, s3, s5, s9 (đợt cơ sở 1)
//   C Chủ nhật 06/12 — học bù cơ sở 1
//   D thứ Hai 07/12 — đối chứng ngày thường; bảng tiền ăn, tệp xuất
//   E thứ Hai 14/12 — ngày công (học bù cơ sở 2 thứ Bảy 12/12, cả trường CN 13/12)
//   F thứ Bảy 05/12 khi TẮT phân hệ Ngày học — về đúng luật cũ
import path from 'node:path';
import { createRequire } from 'node:module';
import Database from 'better-sqlite3';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu, batPhanHe, tatPhanHe,
} from './_chung.mjs';

const xlsx = createRequire(import.meta.url)(path.join(GOC, 'lib', 'xlsx.js'));
const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 7680);
const DIR = thuMucTam('ngay-hoc-lien-thong');
// Dữ liệu mẫu dựng theo ĐỒNG HỒ CỐ ĐỊNH 25/11 (như ngay-hoc-diem-danh): lịch
// điểm danh mẫu là ~20 ngày thường gần "hôm nay", nên dựng theo giờ thật thì từ
// 01/12/2026 có thêm dòng điểm danh trong tháng 12 — đúng tháng bài này đếm
// tiền ăn — và bài đỏ theo lịch chứ không theo mã.
{
  const cu = process.env.CASA_GIO_THU;
  process.env.CASA_GIO_THU = '2026-11-25T09:00';
  try { sinhDuLieu(DIR); } finally {
    if (cu === undefined) delete process.env.CASA_GIO_THU; else process.env.CASA_GIO_THU = cu;
  }
}
batPhanHe(DIR, ['tienan', 'xuatbaocao', 'nhansu']);
const MK = {
  ht: taoQuanTri(DIR, 'Ban Giám Hiệu', 'bgh'),
  ql1: taoQuanTri(DIR, 'Quản Lý Một', 'qlcs1'),
  ql2: taoQuanTri(DIR, 'Quản Lý Hai', 'qlcs2'),
};
daDoiMatKhau(DIR, 'bgh', 'qlcs1', 'qlcs2');
datChucVu(DIR, 'qlcs1', 'quanly-coso'); khoaVaoCoSo(DIR, 'qlcs1', 'cs1');
datChucVu(DIR, 'qlcs2', 'quanly-coso'); khoaVaoCoSo(DIR, 'qlcs2', 'cs2');

const CSDL = path.join(DIR, 'school.db');
const csdl = (fn) => { const c = new Database(CSDL, { timeout: 10000 }); try { return fn(c); } finally { c.close(); } };
const mot = (sql, ...p) => csdl(c => c.prepare(sql).get(...p));
// Dữ liệu mẫu: s1, s3, s4, s5, s6 nhóm c1; s2, s7 nhóm c2; s9, s10, s11 nhóm c4
// (đều cơ sở 1). Chuyển s8 sang c3 để cơ sở 2 có một bé. Ngày nhận bé lùi về
// đầu năm và bỏ điểm danh mẫu của s5, s6: "chưa điểm danh" của tệp xuất không
// phụ thuộc hôm chạy bài.
csdl(c => {
  c.prepare("UPDATE students SET classId = 'c3' WHERE id = 's8'").run();
  c.prepare("UPDATE students SET createdAt = '2026-01-01T00:00:00.000Z'").run();
  // Tài khoản quản trị tạo bằng đồng hồ thật; ngày công (lib/ngay-cong.js) tính
  // từ ngày tạo tài khoản, nên lùi về đầu tháng 11 để mục [E] không phụ thuộc
  // hôm chạy bài (chạy sau 07/12 thì thứ Hai 07/12 rơi ra ngoài).
  c.prepare("UPDATE users SET createdAt = '2026-11-01T00:00:00.000Z' WHERE username IN ('bgh', 'qlcs1', 'qlcs2')").run();
  c.prepare("DELETE FROM attendance WHERE studentId IN ('s5', 's6')").run();
});
const ID_QL2 = mot("SELECT id FROM users WHERE username = 'qlcs2'").id;

async function phien(gio) {
  const sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: gio } });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const c = {};
  c.ht = (await login('bgh', MK.ht)).cookie;
  c.ql1 = (await login('qlcs1', MK.ql1)).cookie;
  c.ql2 = (await login('qlcs2', MK.ql2)).cookie;
  c.co = (await login('giaovien', '123456')).cookie;       // t1, nhóm c1
  c.ph = (await login('phuhuynh', '123456')).cookie;       // p1: s1 (c1), s2 (c2)
  c.ph7 = (await login('ph.trang', '123456')).cookie;      // p7: s9 (c4)
  return { sv, req, c };
}

// Đồng hồ định giờ chạy việc "tự ghi sổ theo đơn nghỉ" ngay khi máy chủ lên;
// chờ cho tới khi dòng theo ngày được xét.
async function choXet(leaveId, ngay) {
  for (let i = 0; i < 40; i++) {
    const r = mot('SELECT diemDanh FROM leave_ngay WHERE leaveId = ? AND ngay = ?', leaveId, ngay);
    if (r && r.diemDanh) return r.diemDanh;
    await new Promise(x => setTimeout(x, 150));
  }
  return '';
}
const dongDiemDanh = (sid, ngay) => mot('SELECT status, markedBy FROM attendance WHERE studentId = ? AND date = ?', sid, ngay);
const nhomBaoAn = (data, classId) => (data?.nhom || []).find(n => n.classId === classId) || {};
const bua = (mon) => [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [`Sáng ${mon}`] },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [`Trưa ${mon}`] },
];

const DON = {};

// ===========================================================================
console.log('\n[A] thứ Ba 01/12/2026 — khai lịch, gửi đơn, soạn thực đơn');
{
  const { sv, req, c } = await phien('2026-12-01T09:00');

  const dot = await req('POST', '/api/ngayhoc/dot', {
    cookie: c.ht, body: { ten: 'Ngoại khoá thứ Bảy', campusId: 'cs1', tuNgay: '2026-12-01', denNgay: '2027-01-16' },
  });
  check('dựng đợt thứ Bảy cơ sở 1', dot.status === 201, dot);
  const them = await req('PUT', `/api/ngayhoc/dot/${dot.data?.dot?.id}/be`, { cookie: c.ht, body: { them: ['s1', 's3', 's5', 's9'] } });
  check('đăng ký s1, s3, s5, s9 học thứ Bảy', them.status === 200, them);
  for (const [ngay, campusId, ten] of [['2026-12-06', 'cs1', 'Học bù cơ sở 1'], ['2026-12-12', 'cs2', 'Học bù cơ sở 2'],
    ['2026-12-13', '', 'Học bù cả trường']]) {
    const r = await req('POST', '/api/ngayhoc/hoc-bu', { cookie: c.ht, body: { ngay, campusId, ten } });
    check(`khai ${ten} ${ngay}`, r.status === 201, r);
  }

  // --- (a) Đơn nghỉ: gợi ý từng ngày và số ngày hoàn tiền ăn -----------------
  const gui = async (ck, studentId, fromDate, toDate) => (await req('POST', '/api/leave', {
    cookie: ck, body: { studentId, fromDate, toDate, reason: 'Về quê' } })).data?.id;
  DON.s1 = await gui(c.ph, 's1', '2026-12-04', '2026-12-06');
  DON.s2 = await gui(c.ph, 's2', '2026-12-04', '2026-12-06');
  DON.s9 = await gui(c.ph7, 's9', '2026-12-05', '2026-12-06');
  check('gia đình gửi được ba đơn', DON.s1 && DON.s2 && DON.s9, DON);
  // Đơn lạc xa (gửi trước ba tháng) nằm cùng danh sách: lịch được hỏi theo
  // từng cụm ngày, nên con số của cả hai cụm vẫn phải đúng.
  DON.xa = await gui(c.ph, 's1', '2027-03-05', '2027-03-08');
  // Giờ gửi đơn (`createdAt`) máy chủ ghi theo đồng hồ THẬT, không theo
  // CASA_GIO_THU. Khi ngày chạy bài đã qua 04/12/2026 thì đơn "gửi" hôm nay bị
  // coi là gửi muộn ("Gửi đơn sau 7 giờ sáng") và bài đỏ theo lịch. Đặt giờ gửi
  // về đúng mốc của phiên này (thứ Ba 01/12 09:00 giờ Việt Nam).
  csdl(cc => cc.prepare('UPDATE leave_requests SET createdAt = ? WHERE id IN (?, ?, ?, ?)')
    .run('2026-12-01T02:00:00.000Z', DON.s1, DON.s2, DON.s9, DON.xa));

  const ds = (await req('GET', '/api/leave', { cookie: c.ht })).data || [];
  const don = (id) => ds.find(l => l.id === id) || {};
  const goi = (id, ngay) => (don(id).goiYTheoNgay || []).find(g => g.ngay === ngay) || {};
  check('s1 thứ Sáu 04/12 (ngày thường): có phép, hoàn tiền ăn',
    goi(DON.s1, '2026-12-04').coPhep === 'co' && goi(DON.s1, '2026-12-04').duocHoan === 'co', goi(DON.s1, '2026-12-04'));
  check('s1 thứ Bảy 05/12 (bé học thêm): có phép, KHÔNG hoàn — lý do nói học thứ Bảy không có bữa ăn',
    goi(DON.s1, '2026-12-05').coPhep === 'co' && goi(DON.s1, '2026-12-05').duocHoan === 'khong'
      && /Học thứ Bảy/.test(goi(DON.s1, '2026-12-05').lyDo) && /tiền ăn/.test(goi(DON.s1, '2026-12-05').lyDo),
    goi(DON.s1, '2026-12-05'));
  check('s1 Chủ nhật 06/12 (học bù cơ sở 1): như ngày thường — có phép, hoàn tiền ăn',
    goi(DON.s1, '2026-12-06').coPhep === 'co' && goi(DON.s1, '2026-12-06').duocHoan === 'co'
      && goi(DON.s1, '2026-12-06').lyDo === '', goi(DON.s1, '2026-12-06'));
  check('s1: số ngày hoàn tiền ăn gợi ý = 2 (thứ Sáu + Chủ nhật học bù, không tính thứ Bảy học thêm)',
    don(DON.s1).soNgayHocDeXuat === 2, don(DON.s1).soNgayHocDeXuat);
  check('đơn lạc xa 05–08/03/2027 của s1 (thứ Sáu – thứ Hai, cuối tuần không có gì): gợi ý 2 ngày',
    don(DON.xa).soNgayHocDeXuat === 2, don(DON.xa).soNgayHocDeXuat);
  check('s2: số ngày hoàn gợi ý = 2 (thứ Sáu + Chủ nhật học bù cơ sở)', don(DON.s2).soNgayHocDeXuat === 2,
    don(DON.s2).soNgayHocDeXuat);
  check('s2 (không đăng ký) thứ Bảy 05/12: luật cuối tuần như cũ',
    goi(DON.s2, '2026-12-05').lyDo === 'Thứ Bảy/Chủ Nhật không tính tiền ăn' && goi(DON.s2, '2026-12-05').duocHoan === 'khong',
    goi(DON.s2, '2026-12-05'));
  check('s2 Chủ nhật 06/12: học bù của cơ sở bé — hoàn như ngày thường',
    goi(DON.s2, '2026-12-06').duocHoan === 'co', goi(DON.s2, '2026-12-06'));

  for (const id of [DON.s1, DON.s2]) {
    const r = await req('POST', `/api/leave/${id}/review`, {
      cookie: c.ht, body: { status: 'approved', theoNgay: don(id).goiYTheoNgay } });
    check(`duyệt đơn ${id} theo gợi ý từng ngày`, r.status === 200, r);
  }
  const cu = await req('POST', `/api/leave/${DON.s9}/review`, { cookie: c.ht, body: { status: 'approved', hoanTienAn: 'co' } });
  check('duyệt kiểu cũ (một con số, bỏ trống số ngày) đơn thứ Bảy học thêm + Chủ nhật học bù: hoàn 1 ngày',
    cu.status === 200 && cu.data?.hoanTien?.soNgay === 1, cu.data?.hoanTien || cu);

  // --- (f) Thực đơn ngày học bù -------------------------------------------
  const xem = async (ck, q) => (await req('GET', `/api/menu?${q}`, { cookie: ck })).data || {};
  const ngayBu = (d) => (d.ngayHocBu || []).map(h => h.ngay).join(',');
  const t0q1 = await xem(c.ql1, 'week=0');
  check('quản lý cơ sở 1, tuần này: có Chủ nhật 06/12 học bù, `to` vẫn là thứ Sáu',
    ngayBu(t0q1) === '2026-12-06' && t0q1.to === '2026-12-04' && t0q1.ngayHocBu[0].ten === 'Học bù cơ sở 1', t0q1);
  const t1q1 = await xem(c.ql1, 'week=1');
  check('quản lý cơ sở 1, tuần sau: chỉ Chủ nhật 13/12 (học bù cả trường), không có thứ Bảy 12/12 của cơ sở 2',
    ngayBu(t1q1) === '2026-12-13', t1q1.ngayHocBu);
  check('quản lý cơ sở 2, tuần này: không có ngày học bù', ngayBu(await xem(c.ql2, 'week=0')) === '');
  check('quản lý cơ sở 2, tuần sau: thứ Bảy 12/12 và Chủ nhật 13/12', ngayBu(await xem(c.ql2, 'week=1')) === '2026-12-12,2026-12-13');
  check('bản dùng chung (ban giám hiệu): ngày học bù của mọi cơ sở', ngayBu(await xem(c.ht, 'week=1')) === '2026-12-12,2026-12-13');

  const tuanNay = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  // Tuần này đã công bố cho gia đình (Đ268, chuyển đổi lúc cập nhật): sửa món
  // của ngày gia đình xem được — thứ Hai – thứ Sáu, Chủ nhật học bù — phải kèm lý do.
  const luu = await req('PUT', '/api/menu/tuan', { cookie: c.ql1, body: {
    ngay: [...tuanNay, '2026-12-06'].map(date => ({ date, meals: bua(date) })), lyDo: 'Bài thử: bếp soạn tuần' } });
  check('quản lý cơ sở 1 "Lưu cả tuần" có Chủ nhật học bù: lưu đủ 6 ngày', luu.status === 200 && luu.data.daLuu === 6, luu.data);
  // Đường lưu không chặn ngày cuối tuần (hành vi cũ, nhiều bài cũ ghi thực đơn
  // "hôm nay" vào cả thứ Bảy); thứ Bảy chỉ có đợt học thêm thì KHÔNG HIỆN ra.
  const thuBay = await req('PUT', '/api/menu/2026-12-05', { cookie: c.ql1, body: { meals: bua('t7') } });
  check('đường lưu một ngày giữ hành vi cũ với thứ Bảy 05/12', thuBay.status === 200, thuBay);
  const tuanT7 = await req('PUT', '/api/menu/tuan', { cookie: c.ql1, body: { ngay: [{ date: '2026-12-05', meals: bua('t7 lần hai') }] } });
  // Không tin nào nhắc thứ Bảy 05/12 — kể cả tin điều chỉnh sau công bố (Đ268).
  const tinT7 = mot("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Thực đơn%05/12%'").n;
  check('"Lưu cả tuần" thứ Bảy học thêm: lưu như cũ nhưng KHÔNG báo gia đình một ngày họ không xem được',
    tuanT7.status === 200 && tuanT7.data.daLuu === 1 && tinT7 === 0, [tuanT7.data, tinT7]);
  const cs2 = await req('PUT', '/api/menu/2026-12-12', { cookie: c.ql2, body: { meals: bua('cs2 t7') } });
  check('cơ sở 2 soạn được thực đơn thứ Bảy học bù 12/12', cs2.status === 200, cs2);
  const thu2 = await req('PUT', '/api/menu/2026-12-07', { cookie: c.ql1, body: { meals: bua('t2') } });
  check('đối chứng: thứ Hai 07/12 soạn như cũ', thu2.status === 200, thu2);

  const phXem = await xem(c.ph, 'week=0');
  const cn = (phXem.menus || []).find(m => m.date === '2026-12-06');
  check('gia đình cơ sở 1 xem được thực đơn Chủ nhật học bù', cn && cn.meals[0].items[0] === 'Sáng 2026-12-06' && ngayBu(phXem) === '2026-12-06', phXem);
  check('… nhưng KHÔNG thấy thứ Bảy 05/12 (chỉ có đợt học thêm), dù bếp có dòng ngày đó',
    !(phXem.menus || []).some(m => m.date === '2026-12-05'), (phXem.menus || []).map(m => m.date));
  check('văn phòng cơ sở 1 cũng không thấy thẻ thứ Bảy 05/12', !((await xem(c.ql1, 'week=0')).menus || []).some(m => m.date === '2026-12-05'));
  const cs2Tuan = await xem(c.ql2, 'week=1');
  check('cơ sở 2 thấy thực đơn thứ Bảy học bù 12/12 của mình', (cs2Tuan.menus || []).some(m => m.date === '2026-12-12'), cs2Tuan.menus);
  const tuanSau1 = await xem(c.ql1, 'week=1');
  check('tuần chưa soạn ngày học bù: không tự sinh thực đơn cho ngày ấy',
    !(tuanSau1.menus || []).some(m => m.date === '2026-12-13'), tuanSau1.menus);

  // Tin báo gia đình (Đ261e): ngày học bù Chủ nhật của TUẦN SAU cũng được báo, mỗi nhà một tin.
  // Đ268 (chủ dự án đổi 02/12): báo lúc CÔNG BỐ tuần — ở đây quản lý cơ sở 1
  // "công bố ngay" tuần 07/12 (thay nút "Lưu và gửi cho phụ huynh" của Đ264c),
  // tin mang ngày Thứ Hai của tuần.
  const bao = await req('PUT', '/api/menu/tuan', { cookie: c.ht, body: { ngay: [{ date: '2026-12-13', meals: bua('cn13') }] } });
  check('bản dùng chung soạn Chủ nhật 13/12 (học bù cả trường)', bao.status === 200 && bao.data.daLuu === 1, bao.data);
  const congBo = await req('POST', '/api/menu/cong-bo', { cookie: c.ql1, body: { tuan: '2026-12-07' } });
  check('quản lý cơ sở 1 công bố ngay tuần 07/12 (có Chủ nhật 13/12 học bù)', congBo.status === 200 && congBo.data.ngay === true, congBo.data);
  const dsTin = (await req('GET', '/api/notifications', { cookie: c.ph })).data;
  const tin = (Array.isArray(dsTin) ? dsTin : (dsTin?.list || dsTin?.thongBao || []))
    .filter(n => n.title === 'Thực đơn tuần từ 07/12 đã có');
  check('gia đình (hai bé, hai nhóm) nhận đúng một tin, bấm vào mở tuần 07/12',
    tin.length === 1 && tin[0].lienKet === '#/menu/tuan/2026-12-07', tin);

  // Tệp Excel: mẫu tháng / tuần có hàng, cột ngày học bù; nạp lên đọc được ngày ấy.
  const tai = async (q) => xlsx.doc(Buffer.from(await (await fetch(`${sv.BASE}/api/menu/mau-excel?${q}`,
    { headers: { Cookie: c.ql1 } })).arrayBuffer()));
  const thang = (await tai('thang=2026-12'))[0].hang.map(h => String((h || [])[0] ?? ''));
  check('mẫu tháng cơ sở 1: có hàng 06/12 và 13/12 (học bù), không có 05/12 và 12/12',
    thang.includes('06/12/2026') && thang.includes('13/12/2026') && !thang.includes('05/12/2026') && !thang.includes('12/12/2026'), thang);
  const tuanTep = (await tai('tuan=2026-11-30'))[0];
  check('mẫu tuần 30/11 cơ sở 1: thêm cột Chủ nhật 06/12, điền sẵn món', tuanTep.hang[1].length === 7
    && tuanTep.hang[1][6] === 'Chủ nhật\n06/12' && tuanTep.hang.some(h => h && h[6] === 'Sáng 2026-12-06'), tuanTep.hang[1]);
  check('mẫu tuần 30/11: tiêu đề tệp kéo tới Chủ nhật học bù (THỰC ĐƠN TUẦN 30/11 – 06/12/2026)',
    String(tuanTep.hang[0][0]).startsWith('THỰC ĐƠN TUẦN 30/11 – 06/12/2026'), tuanTep.hang[0]);
  // Đ280: nạp tệp tuần 30/11 khi màn đang chọn tuần 07/12 → lời báo ghi cả hai
  // tuần tới ngày học bù (06/12 cơ sở 1, 13/12 cả trường), không cụt ở thứ Sáu.
  const napNham = await req('POST', '/api/menu/nap-excel', { cookie: c.ql1, body: {
    tuan: '2026-12-07', tep: `data:x;base64,${xlsx.ghi([{ ten: 'Thực đơn', hang: tuanTep.hang }]).toString('base64')}` } });
  check('nạp nhầm tuần: lời báo "tuần 30/11 – 06/12/2026 … tuần 07/12 – 13/12/2026" (Đ280)', napNham.status === 400
    && /tuần 30\/11 – 06\/12\/2026, nhưng trên màn hình đang chọn tuần 07\/12 – 13\/12\/2026/.test(napNham.data?.error || ''), napNham.data);
  // Đ280: ô chọn tuần của thẻ Excel cần ngày học bù của cả ba tuần, không chỉ tuần đang xem.
  const xemTuan = await req('GET', '/api/menu?week=0', { cookie: c.ql1 });
  check('GET /api/menu (quản lý cơ sở 1): hocBuBaTuan có 06/12 và 13/12, không có 12/12 của cơ sở 2 (Đ280)', xemTuan.status === 200
    && ['2026-12-06', '2026-12-13'].every(d => (xemTuan.data.hocBuBaTuan || []).some(h => h.ngay === d))
    && !(xemTuan.data.hocBuBaTuan || []).some(h => h.ngay === '2026-12-12'), xemTuan.data.hocBuBaTuan);
  const xemPh = await req('GET', '/api/menu', { cookie: c.ph });
  check('GET /api/menu (gia đình): không có hocBuBaTuan', xemPh.status === 200 && xemPh.data.hocBuBaTuan === undefined, xemPh.data.hocBuBaTuan);
  const oCN = tuanTep.hang.find(h => h && h[6] === 'Sáng 2026-12-06');
  if (oCN) oCN[6] = 'Cháo gà';
  const napTuan = await req('POST', '/api/menu/nap-excel', { cookie: c.ql1, body: {
    tuan: '2026-11-30', tep: `data:x;base64,${xlsx.ghi([{ ten: 'Thực đơn', hang: tuanTep.hang }]).toString('base64')}` } });
  check('nạp tệp tuần: đọc được cột Chủ nhật học bù', napTuan.status === 200
    && (napTuan.data.ngay || []).some(n => n.date === '2026-12-06' && n.bua.some(b => b.items.includes('Cháo gà'))), napTuan.data);
  const tepThang = xlsx.ghi([{ ten: 'Thực đơn', hang: [['Ngày', 'Thứ', 'Bữa sáng'],
    ['05/12/2026', 'Thứ Bảy', 'Phở'], ['06/12/2026', 'Chủ nhật', 'Cháo']] }]);
  const napThang = await req('POST', '/api/menu/nap-excel', { cookie: c.ql1, body: { tep: `data:x;base64,${tepThang.toString('base64')}` } });
  check('nạp tệp tháng: Chủ nhật học bù đọc được, thứ Bảy học thêm bỏ qua kèm lời nhắc', napThang.status === 200
    && (napThang.data.ngay || []).map(n => n.date).join() === '2026-12-06'
    && (napThang.data.canhBao || []).some(x => /Thứ Bảy 05\/12/.test(x)), napThang.data);
  await sv.dungHan();
}

// ===========================================================================
console.log('\n[B] thứ Bảy 05/12/2026 — ngày học thêm theo đợt');
{
  const { sv, req, c } = await phien('2026-12-05T10:30');
  check('(a) tự ghi sổ theo đơn: thứ Bảy học thêm của s1 được ghi', await choXet(DON.s1, '2026-12-05') === 'tu-ghi'
    && dongDiemDanh('s1', '2026-12-05')?.status === 'absent_excused', dongDiemDanh('s1', '2026-12-05'));
  check('(a) s2 không đăng ký: thứ Bảy không sinh dòng nào', await choXet(DON.s2, '2026-12-05') === 'khong-ghi'
    && !dongDiemDanh('s2', '2026-12-05'), dongDiemDanh('s2', '2026-12-05'));
  check('(a) ngày học bù Chủ nhật chưa tới thì chưa xét', !mot("SELECT diemDanh FROM leave_ngay WHERE leaveId = ? AND ngay = '2026-12-06'", DON.s1).diemDanh);

  const s3 = await req('POST', '/api/attendance/mark', { cookie: c.ht, body: { studentId: 's3', date: '2026-12-05', status: 'present' } });
  check('văn phòng chấm s3 có mặt thứ Bảy', s3.status === 200, s3);

  const ba = (await req('GET', '/api/tienan/bao-an?ngay=2026-12-05', { cookie: c.ht })).data;
  check('(b) báo ăn thứ Bảy chỉ có đợt học thêm: nhóm c1 không có suất nào',
    nhomBaoAn(ba, 'c1').siSo === 0 && nhomBaoAn(ba, 'c1').suatDuKien === 0, nhomBaoAn(ba, 'c1'));
  check('(b) … cả trường 0 suất', ba?.tong?.siSo === 0 && ba?.tong?.suatDuKien === 0, ba?.tong);

  const hn = (await req('GET', '/api/dashboard/hom-nay?classId=c1', { cookie: c.co })).data;
  check('(d) trang chủ cô: "chưa điểm danh" chỉ đếm bé có học hôm nay (s5)', hn?.dem?.chuaDiemDanh === 1, hn?.dem);
  const be = (id) => (hn?.be || []).find(b => b.id === id) || {};
  check('(d) mỗi bé kèm ngày học hôm nay: s5 học thêm, s6 không học',
    be('s5').ngayHoc?.vi === 'thu-bay' && be('s5').ngayHoc?.laNgayHoc === true && be('s6').ngayHoc?.laNgayHoc === false,
    [be('s5').ngayHoc, be('s6').ngayHoc]);
  const tq = (await req('GET', '/api/dashboard/tong-quan', { cookie: c.ht })).data;
  const nhom = (id) => [...(tq?.coSo || []).flatMap(x => x.nhom), ...(tq?.khongCoSo || [])].find(n => n.id === id) || {};
  check('(d) tổng quan: c1 = 1 (s5), c4 = 1 (s9), c2 = 0, c3 = 0',
    nhom('c1').chuaDiemDanh === 1 && nhom('c4').chuaDiemDanh === 1 && nhom('c2').chuaDiemDanh === 0
      && nhom('c3').chuaDiemDanh === 0, [nhom('c1').chuaDiemDanh, nhom('c4').chuaDiemDanh, nhom('c2').chuaDiemDanh, nhom('c3').chuaDiemDanh]);

  // Bé KHÔNG đăng ký vẫn tới (quyết định 1 — sổ ghi đúng sự thật), và "Cả nhóm
  // có mặt" ở nhóm không bé nào đăng ký: dòng có thật, nhưng hôm nay bếp
  // không nấu — mục [D] đòi chúng không thành ngày ăn ở trường.
  const s10 = await req('POST', '/api/attendance/mark', { cookie: c.ht, body: { studentId: 's10', date: '2026-12-05', status: 'present' } });
  check('văn phòng chấm s10 (nhóm c4, không đăng ký) có mặt thứ Bảy', s10.status === 200, s10);
  const caNhom = await req('POST', '/api/attendance/mark-all', { cookie: c.ht, body: { classId: 'c2', date: '2026-12-05', status: 'present' } });
  check('"Cả nhóm có mặt" nhóm c2 (không bé nào đăng ký): ghi cả s2 lẫn s7',
    caNhom.status === 200 && caNhom.data?.soDaGhi === 2, caNhom.data || caNhom);
  await sv.dungHan();
}

// ===========================================================================
console.log('\n[C] Chủ nhật 06/12/2026 — học bù cơ sở 1');
{
  const { sv, req, c } = await phien('2026-12-06T10:30');
  check('(a) tự ghi sổ ngày học bù cho s1', await choXet(DON.s1, '2026-12-06') === 'tu-ghi'
    && dongDiemDanh('s1', '2026-12-06')?.status === 'absent_excused', dongDiemDanh('s1', '2026-12-06'));
  check('(a) … và cho s2 (học bù là của cả cơ sở, không cần đăng ký)', await choXet(DON.s2, '2026-12-06') === 'tu-ghi',
    dongDiemDanh('s2', '2026-12-06'));
  const s3 = await req('POST', '/api/attendance/mark', { cookie: c.ht, body: { studentId: 's3', date: '2026-12-06', status: 'present' } });
  check('văn phòng chấm s3 có mặt ngày học bù', s3.status === 200, s3);

  const ba = (await req('GET', '/api/tienan/bao-an?ngay=2026-12-06', { cookie: c.ht })).data;
  check('(b) báo ăn ngày học bù cơ sở 1: cả nhóm c1 như ngày thường, s1 vắng',
    nhomBaoAn(ba, 'c1').siSo === 5 && nhomBaoAn(ba, 'c1').suatDuKien === 4
      && nhomBaoAn(ba, 'c1').khongAn.some(k => k.studentId === 's1'), nhomBaoAn(ba, 'c1'));
  check('(b) nhóm c3 (cơ sở 2, không học bù hôm nay): không có suất', nhomBaoAn(ba, 'c3').siSo === 0, nhomBaoAn(ba, 'c3'));

  const tq = (await req('GET', '/api/dashboard/tong-quan', { cookie: c.ht })).data;
  const nhom = (id) => [...(tq?.coSo || []).flatMap(x => x.nhom), ...(tq?.khongCoSo || [])].find(n => n.id === id) || {};
  check('(d) tổng quan ngày học bù: c1 đếm cả nhóm (s4, s5, s6 chưa có dòng), c3 không đếm s8',
    nhom('c1').chuaDiemDanh === 3 && nhom('c3').chuaDiemDanh === 0, [nhom('c1').chuaDiemDanh, nhom('c3').chuaDiemDanh]);
  await sv.dungHan();
}

// ===========================================================================
console.log('\n[D] thứ Hai 07/12/2026 — đối chứng ngày thường; bảng tiền ăn, tệp xuất');
{
  const { sv, req, c } = await phien('2026-12-07T10:30');
  const ba = (await req('GET', '/api/tienan/bao-an?ngay=2026-12-07', { cookie: c.ht })).data;
  check('đối chứng thứ Hai: báo ăn c1 = 5, c3 = 1 như trước', nhomBaoAn(ba, 'c1').siSo === 5 && nhomBaoAn(ba, 'c3').siSo === 1,
    [nhomBaoAn(ba, 'c1').siSo, nhomBaoAn(ba, 'c3').siSo]);
  const tq = (await req('GET', '/api/dashboard/tong-quan', { cookie: c.ht })).data;
  const nhom = (id) => [...(tq?.coSo || []).flatMap(x => x.nhom), ...(tq?.khongCoSo || [])].find(n => n.id === id) || {};
  check('đối chứng thứ Hai: tổng quan đếm mọi bé chưa có dòng (c1 = 5, c3 = 1)',
    nhom('c1').chuaDiemDanh === 5 && nhom('c3').chuaDiemDanh === 1, [nhom('c1').chuaDiemDanh, nhom('c3').chuaDiemDanh]);

  const thang = (await req('GET', '/api/tienan/thang?thang=2026-12', { cookie: c.ht })).data;
  const dong = (id) => (thang?.danhSach || []).find(x => x.studentId === id) || {};
  check('(b) bảng tiền ăn: s3 có mặt thứ Bảy học thêm + Chủ nhật học bù → chỉ 1 ngày ăn ở trường',
    dong('s3').soNgayAnOTruong === 1, dong('s3'));
  check('(b) s1: vắng có phép thứ Sáu + Chủ nhật học bù = 2 (dòng thứ Bảy học thêm không vào sổ tiền), hoàn 2 ngày',
    dong('s1').soNgayVangCoPhep === 2 && dong('s1').soNgayHoanTienAn === 2, dong('s1'));
  check('(b) s9: hoàn 1 ngày (Chủ nhật học bù)', dong('s9').soNgayHoanTienAn === 1, dong('s9'));
  check('(b) s10 không đăng ký mà vẫn tới thứ Bảy 05/12: KHÔNG thành ngày ăn ở trường',
    dong('s10').soNgayAnOTruong === 0, dong('s10'));
  check('(b) s7 được "Cả nhóm có mặt" thứ Bảy ở nhóm không ai đăng ký: KHÔNG thành ngày ăn ở trường',
    dong('s7').soNgayAnOTruong === 0, dong('s7'));
  check('(b) s2 có mặt thứ Bảy (không học) giữa đơn hoàn: không đánh dấu "có mặt trong đơn hoàn"',
    dong('s2').soNgayAnOTruong === 0 && dong('s2').soNgayCoMatTrongDonHoan === 0, dong('s2'));

  const r = await fetch(`${sv.BASE}/api/xuatbaocao/diemdanh-be?pham=nhom&classId=c1&tu=2026-11-30&den=2026-12-07&kieu=trangthai`,
    { headers: { Cookie: c.ht } });
  const bang = r.status === 200 ? xlsx.doc(Buffer.from(await r.arrayBuffer())) : [];
  const tong = (bang[0]?.hang || []);
  const cot = (tong[0] || []).indexOf('Chưa điểm danh');
  const hang = (ten) => tong.find(h => h && String(h[1]).includes(ten)) || [];
  check('(c) tệp xuất: s5 (học thêm thứ Bảy) chưa điểm danh 8 ngày — T2–T6, thứ Bảy, Chủ nhật học bù, thứ Hai',
    hang('Đỗ Khánh Vy')[cot] === '8', hang('Đỗ Khánh Vy'));
  check('(c) s6 (không đăng ký) chưa điểm danh 7 ngày — không tính thứ Bảy', hang('Hoàng Gia Bảo')[cot] === '7', hang('Hoàng Gia Bảo'));
  const luoi = bang[1]?.hang || [];
  const iT7 = (luoi[0] || []).findIndex(o => String(o).startsWith('05/12'));
  const o = (ten) => (luoi.find(h => h && String(h[1]).includes(ten)) || [])[iT7];
  check('(c) lưới ngày có cột thứ Bảy 05/12: s5 ô trống (chưa điểm danh), s6 "–" (không phải ngày học)',
    iT7 > 0 && (o('Đỗ Khánh Vy') ?? '') === '' && o('Hoàng Gia Bảo') === '–', [iT7, o('Đỗ Khánh Vy'), o('Hoàng Gia Bảo')]);
  await sv.dungHan();
}

// ===========================================================================
console.log('\n[E] thứ Hai 14/12/2026 — ngày công của cô và nhân viên');
{
  csdl(c => c.prepare(`INSERT INTO nhansu_quy_tac_cong (id, apDungTu, tatTu, phutDuCong, ca1Tu, ca1Den, ca2Tu, ca2Den, phutDuDi, nguoiBat, batLuc)
    VALUES ('qt-lien-thong', '2026-11-23', NULL, 480, '07:00', '14:00', '12:00', '18:00', 0, NULL, '2026-11-22T00:00:00.000Z')`).run());
  const { sv, req, c } = await phien('2026-12-14T10:30');
  const r = await req('GET', '/api/nhansu/cham-cong?thang=2026-12', { cookie: c.ht });
  const nguoi = (id) => (r.data?.danhSach || []).find(x => x.userId === id) || {};
  const tt = (id, ngay) => ((nguoi(id).ngay || []).find(x => x.ngay === ngay) || {}).trangThai || '';
  check('(e) cô t1 (cơ sở 1): Chủ nhật 06/12 học bù cơ sở 1 → "chưa có công"', tt('t1', '2026-12-06') === 'chua-co-cong', nguoi('t1').ngay);
  check('(e) cô t1: thứ Bảy 05/12 (đợt học thêm) KHÔNG phải ngày công', tt('t1', '2026-12-05') === '');
  check('(e) cô t1: thứ Bảy 12/12 (học bù cơ sở 2) không phải ngày công của cơ sở 1', tt('t1', '2026-12-12') === '');
  check('(e) cô t1: Chủ nhật 13/12 (học bù cả trường) là ngày công', tt('t1', '2026-12-13') === 'chua-co-cong');
  check('(e) quản lý cơ sở 2: 12/12 và 13/12 là ngày công, 06/12 thì không',
    tt(ID_QL2, '2026-12-12') === 'chua-co-cong' && tt(ID_QL2, '2026-12-13') === 'chua-co-cong' && tt(ID_QL2, '2026-12-06') === '',
    nguoi(ID_QL2).ngay);
  check('(e) đối chứng: thứ Hai 07/12 là ngày công của cả hai', tt('t1', '2026-12-07') === 'chua-co-cong'
    && tt(ID_QL2, '2026-12-07') === 'chua-co-cong');
  await sv.dungHan();
}

// ===========================================================================
console.log('\n[F] thứ Bảy 05/12/2026, TẮT phân hệ Ngày học — về đúng luật thứ Hai – thứ Sáu');
{
  tatPhanHe(DIR, ['ngayhoc']);
  const { sv, req, c } = await phien('2026-12-05T10:30');
  const ba = (await req('GET', '/api/tienan/bao-an?ngay=2026-12-05', { cookie: c.ht })).data;
  check('báo ăn thứ Bảy: sĩ số cả nhóm như trước Đ263', nhomBaoAn(ba, 'c1').siSo === 5, nhomBaoAn(ba, 'c1'));
  const hn = (await req('GET', '/api/dashboard/hom-nay?classId=c1', { cookie: c.co })).data;
  check('trang chủ cô: đếm mọi bé chưa có dòng (s4, s5, s6), không kèm ngày học',
    hn?.dem?.chuaDiemDanh === 3 && (hn?.be || []).every(b => b.ngayHoc === null), hn?.dem);
  const m = (await req('GET', '/api/menu?week=0', { cookie: c.ql1 })).data;
  check('thực đơn: không còn ngày học bù', (m?.ngayHocBu || []).length === 0 && !(m?.menus || []).some(x => x.date === '2026-12-06'), m?.ngayHocBu);
  check('thực đơn: dữ liệu ngày học bù còn nguyên, bật lại là hiện',
    mot("SELECT COUNT(*) AS n FROM menu_campus WHERE campusId = 'cs1' AND date = '2026-12-06'").n === 1);
  const thang = (await req('GET', '/api/tienan/thang?thang=2026-12', { cookie: c.ht })).data;
  const dong = (id) => (thang?.danhSach || []).find(x => x.studentId === id) || {};
  check('bảng tiền ăn: dòng có mặt thứ Bảy được tính như trước Đ263 (s10, s7 mỗi bé 1 ngày)',
    dong('s10').soNgayAnOTruong === 1 && dong('s7').soNgayAnOTruong === 1, [dong('s10'), dong('s7')]);
  await sv.dungHan();
}

donThuMucTam(DIR);
tongKet();
