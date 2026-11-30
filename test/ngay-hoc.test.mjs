// Bài canh phân hệ NGÀY HỌC & THỨ BẢY (Đ263) và nguồn sự thật lib/ngay-hoc.js.
//
// Chạy bằng:  node test/ngay-hoc.test.mjs
//
// Ba phần:
//   1. Đường API /api/ngayhoc/* — khai học bù, đợt thứ Bảy, chọn bé — và
//      PHÂN QUYỀN: cơ sở khác, cô, gia đình, bảo vệ cổng.
//   2. Bảng chân trị của lib/ngay-hoc.js: thứ Hai; thứ Bảy có / không đăng ký;
//      học bù cả trường; học bù cơ sở 2 với bé cơ sở 1; bé gỡ khỏi đợt (thứ Bảy
//      trước và sau ngày gỡ); bé đổi cơ sở; tắt phân hệ → chỉ thứ Hai – thứ Sáu.
//   3. Tắt rồi bật lại phân hệ: API bị chặn, dữ liệu còn nguyên.
//
// Máy chủ chạy trên ĐỒNG HỒ THỬ (CASA_GIO_THU) để "hôm nay" cố định, không
// phụ thuộc ngày chạy bài: giai đoạn 1 là thứ Ba 01/12/2026, giai đoạn 2 là
// thứ Tư 09/12/2026 — sau thứ Bảy 05/12, để thử được luật giữ vết.
import path from 'path';
import { spawnSync } from 'child_process';
import {
  GOC, thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, khoaVaoCoSo, datChucVu, batPhanHe, tatPhanHe,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const PORT = Number(process.env.TEST_PORT || 7621);
const DIR = thuMucTam('ngay-hoc');
sinhDuLieu(DIR);
const MK = {
  ht: taoQuanTri(DIR, 'Ban Giám Hiệu', 'bgh'),
  ql1: taoQuanTri(DIR, 'Quản Lý Một', 'qlcs1'),
  ql2: taoQuanTri(DIR, 'Quản Lý Hai', 'qlcs2'),
  bv: taoQuanTri(DIR, 'Bảo Vệ Một', 'baove1'),
};
daDoiMatKhau(DIR, 'bgh', 'qlcs1', 'qlcs2', 'baove1');
datChucVu(DIR, 'qlcs1', 'quanly-coso'); khoaVaoCoSo(DIR, 'qlcs1', 'cs1');
datChucVu(DIR, 'qlcs2', 'quanly-coso'); khoaVaoCoSo(DIR, 'qlcs2', 'cs2');
datChucVu(DIR, 'baove1', 'baove'); khoaVaoCoSo(DIR, 'baove1', 'cs1');

// Bé của dữ liệu mẫu: s1, s3, s4 nhóm c1 (cơ sở 1); s9 nhóm c4 (cơ sở 1);
// nhóm c3 thuộc cơ sở 2. Gia đình `phuhuynh` (p1) là nhà của s1 và s2.
async function phien(gio) {
  const sv = await dungMayChu({ port: PORT, dir: DIR, env: { CASA_GIO_THU: gio } });
  const req = taoReq(sv.BASE);
  const login = taoLogin(req);
  const c = {};
  c.ht = (await login('bgh', MK.ht)).cookie;
  c.ql1 = (await login('qlcs1', MK.ql1)).cookie;
  c.ql2 = (await login('qlcs2', MK.ql2)).cookie;
  c.bv = (await login('baove1', MK.bv)).cookie;
  c.co = (await login('giaovien', '123456')).cookie;
  c.ph = (await login('phuhuynh', '123456')).cookie;
  return { sv, req, c };
}

// Gọi thẳng lib/ngay-hoc.js trong một tiến trình riêng, trên đúng cơ sở dữ
// liệu của bài (máy chủ đã tắt, nên không có hai người cùng ghi).
function hoiLib(cauHoi) {
  const r = spawnSync('node', ['-e', `
    const modules = require('./lib/modules');
    modules.napMoRong();
    const nh = require('./lib/ngay-hoc');
    const db = require('./lib/db');
    const be = db.all('students', 'SELECT id, classId FROM students WHERE active = 1');
    const doi = (v) => v instanceof Map ? Object.fromEntries([...v].map(([k, x]) => [k, doi(x)]))
      : v instanceof Set ? [...v].sort() : v;
    const ra = {};
    for (const [ten, fn, ...args] of JSON.parse(process.argv[1])) {
      const thamSo = args.map(a => a === '@be' ? be : a);
      ra[ten] = doi(nh[fn](...thamSo));
    }
    process.stdout.write('@@' + JSON.stringify(ra));
  `, JSON.stringify(cauHoi)], { cwd: GOC, env: { ...process.env, DATA_DIR: DIR }, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`hoiLib lỗi: ${r.stderr}`);
  return JSON.parse(r.stdout.split('@@').pop());
}

let dotId = '';
let dotCs2 = '';
let buQua = '';

// ===========================================================================
console.log('\n[1] Giai đoạn 1 — thứ Ba 01/12/2026: văn phòng khai lịch');
{
  const { sv, req, c } = await phien('2026-12-01T09:00');

  // Đối chứng đồng hồ thử: máy chủ thật sự đang ở 01/12.
  const lichNghi = await req('POST', '/api/leave/lich-nghi', {
    cookie: c.ht,
    body: { ten: 'Nghỉ cơ sở 1 cuối tháng', tuNgay: '2026-12-26', denNgay: '2026-12-27', campusId: 'cs1' },
  });
  check('dựng được đợt nghỉ riêng cơ sở 1 (26–27/12)', lichNghi.status === 201, lichNghi);

  // --- Ngày học bù -------------------------------------------------------
  const thu2 = await req('POST', '/api/ngayhoc/hoc-bu', { cookie: c.ht, body: { ngay: '2026-12-07', ten: 'Thử' } });
  check('thứ Hai → 400 "đã là ngày học"', thu2.status === 400 && /đã là ngày học/.test(thu2.data?.error), thu2);

  const caTruong = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ht, body: { ngay: '2026-12-13', campusId: '', ten: 'Học bù cả trường' } });
  check('Chủ nhật 13/12 học bù cả trường → 201', caTruong.status === 201 && caTruong.data.hocBu.campusId === '', caTruong);

  const cs2 = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ql2, body: { ngay: '2026-12-19', campusId: 'cs2', ten: 'Học bù cơ sở 2' } });
  check('quản lý cơ sở 2 khai học bù cho cơ sở mình (thứ Bảy 19/12) → 201', cs2.status === 201, cs2);

  const qua = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ql1, body: { ngay: '2026-12-06', campusId: 'cs1', ten: 'Học bù cơ sở 1' } });
  check('quản lý cơ sở 1 khai học bù Chủ nhật 06/12 → 201', qua.status === 201, qua);
  buQua = qua.data?.hocBu?.id;

  // Không khai vào QUÁ KHỨ: một Chủ nhật đã qua thành ngày học là thành ngày
  // "chưa điểm danh" của bé và "chưa có công" của cô, sau khi mọi chuyện đã xong.
  const buQuaKhu = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ht, body: { ngay: '2026-11-29', campusId: '', ten: 'Khai lùi' } });
  check('học bù Chủ nhật 29/11 (đã qua) → 400 "ngày đã qua"',
    buQuaKhu.status === 400 && /Không khai ngày học bù cho ngày đã qua/.test(buQuaKhu.data?.error), buQuaKhu);
  // 31/04 không có thật; Date.parse đọc thành thứ Bảy 01/05/2027.
  const buKhongCo = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ht, body: { ngay: '2027-04-31', campusId: '', ten: 'Ngày không có' } });
  check('học bù ngày không có thật (31/04/2027) → 400', buKhongCo.status === 400, buKhongCo);

  const trung = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ht, body: { ngay: '2026-12-13', campusId: '', ten: 'Lần hai' } });
  check('trùng ngày, trùng phạm vi → 409', trung.status === 409, trung);

  const nghiCaTruong = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ht, body: { ngay: '2026-12-27', campusId: '', ten: 'Đụng ngày nghỉ' } });
  check('học bù cả trường trùng ngày cơ sở 1 nghỉ → 400 (trường nghỉ thắng)',
    nghiCaTruong.status === 400 && /trường đang nghỉ/.test(nghiCaTruong.data?.error), nghiCaTruong);
  const nghiCs1 = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ql1, body: { ngay: '2026-12-27', campusId: 'cs1', ten: 'Đụng ngày nghỉ' } });
  check('học bù cơ sở 1 trùng ngày cơ sở 1 nghỉ → 400', nghiCs1.status === 400, nghiCs1);
  const khongNghi = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ql2, body: { ngay: '2026-12-27', campusId: 'cs2', ten: 'Cơ sở 2 không nghỉ' } });
  check('cùng ngày đó, cơ sở 2 không nghỉ thì khai được → 201', khongNghi.status === 201, khongNghi);
  const xoaTuongLai = await req('DELETE', `/api/ngayhoc/hoc-bu/${khongNghi.data?.hocBu?.id}`, { cookie: c.ql2 });
  check('ngày học bù chưa tới thì xoá được', xoaTuongLai.status === 200, xoaTuongLai);

  // Phạm vi cơ sở khi GHI học bù.
  const ql2CaTruong = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ql2, body: { ngay: '2026-12-20', campusId: '', ten: 'Cả trường' } });
  check('quản lý cơ sở 2 không khai được học bù cả trường', ql2CaTruong.status === 400, ql2CaTruong);
  const ql2Cs1 = await req('POST', '/api/ngayhoc/hoc-bu',
    { cookie: c.ql2, body: { ngay: '2026-12-20', campusId: 'cs1', ten: 'Cơ sở 1' } });
  check('quản lý cơ sở 2 khai học bù cho cơ sở 1 → 403', ql2Cs1.status === 403, ql2Cs1);
  const ql2Sua = await req('PUT', `/api/ngayhoc/hoc-bu/${buQua}`, { cookie: c.ql2, body: { ten: 'Sửa trộm' } });
  check('quản lý cơ sở 2 sửa học bù của cơ sở 1 → 403', ql2Sua.status === 403, ql2Sua);
  const ql2Xem = await req('GET', '/api/ngayhoc/hoc-bu', { cookie: c.ql2 });
  check('quản lý cơ sở 2 chỉ thấy học bù cả trường và cơ sở 2',
    ql2Xem.status === 200 && ql2Xem.data.hocBu.every(h => h.campusId === '' || h.campusId === 'cs2')
      && ql2Xem.data.hocBu.length === 2, ql2Xem.data);

  // --- Đợt học thứ Bảy ----------------------------------------------------
  const khongThuBay = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ht, body: { ten: 'Không thứ Bảy', campusId: 'cs1', tuNgay: '2026-12-07', denNgay: '2026-12-11' } });
  check('đợt không chứa thứ Bảy nào → 400', khongThuBay.status === 400, khongThuBay);
  const quaDai = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ht, body: { ten: 'Quá dài', campusId: 'cs1', tuNgay: '2026-12-01', denNgay: '2028-02-01' } });
  check('đợt dài quá 400 ngày → 400', quaDai.status === 400, quaDai);
  const dotQuaKhu = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ht, body: { ten: 'Khai lùi', campusId: 'cs1', tuNgay: '2026-11-28', denNgay: '2026-12-31' } });
  check('đợt bắt đầu từ ngày đã qua (28/11) → 400', dotQuaKhu.status === 400, dotQuaKhu);
  const dotKhongCo = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ht, body: { ten: 'Ngày không có', campusId: 'cs1', tuNgay: '2026-12-01', denNgay: '2027-02-30' } });
  check('đợt có ngày không có thật (30/02/2027) → 400', dotKhongCo.status === 400, dotKhongCo);
  const thieuCoSo = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ht, body: { ten: 'Thiếu cơ sở', tuNgay: '2026-12-01', denNgay: '2027-01-16' } });
  check('đợt không chọn cơ sở → 400', thieuCoSo.status === 400, thieuCoSo);

  const dot = await req('POST', '/api/ngayhoc/dot', {
    cookie: c.ht,
    body: { ten: 'Ngoại khoá thứ Bảy HK1', campusId: 'cs1', tuNgay: '2026-12-01', denNgay: '2027-01-16' },
  });
  check('tạo đợt cơ sở 1 → 201, có 7 thứ Bảy', dot.status === 201 && dot.data.dot.soThuBay === 7, dot);
  dotId = dot.data?.dot?.id;

  const ql2Dot = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ql2, body: { ten: 'Đợt cơ sở 2', tuNgay: '2026-12-01', denNgay: '2027-01-16' } });
  check('quản lý cơ sở 2 tạo đợt, cơ sở tự là cơ sở 2', ql2Dot.status === 201 && ql2Dot.data.dot.campusId === 'cs2', ql2Dot);
  dotCs2 = ql2Dot.data?.dot?.id;
  const doiLui = await req('PUT', `/api/ngayhoc/dot/${dotCs2}`, { cookie: c.ql2, body: { tuNgay: '2026-11-28' } });
  check('đợt chưa bắt đầu: dời ngày bắt đầu về trước hôm nay → 400', doiLui.status === 400, doiLui);
  const ql2DotCs1 = await req('POST', '/api/ngayhoc/dot',
    { cookie: c.ql2, body: { ten: 'Đợt cơ sở 1', campusId: 'cs1', tuNgay: '2026-12-01', denNgay: '2027-01-16' } });
  check('quản lý cơ sở 2 tạo đợt cho cơ sở 1 → 403', ql2DotCs1.status === 403, ql2DotCs1);

  const them = await req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql1, body: { them: ['s1', 's3', 's9'] } });
  check('quản lý cơ sở 1 tích s1, s3, s9 → 200', them.status === 200 && them.data.dot.soBe === 3, them);

  const ds = await req('GET', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql1 });
  const be = (ds.data?.nhom || []).flatMap(n => n.be);
  check('danh sách bé của đợt xếp theo nhóm của cơ sở 1',
    ds.status === 200 && ds.data.nhom.length === 3 && be.length === 11, ds.data?.nhom?.map(n => n.ten));
  check('ô đã tích đúng ba bé', be.filter(b => b.daChon).map(b => b.id).sort().join() === 's1,s3,s9',
    be.filter(b => b.daChon));

  // Phân quyền trên đợt và trên bé.
  const ql2XemDot = await req('GET', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql2 });
  check('quản lý cơ sở 2 mở bé của đợt cơ sở 1 → 403', ql2XemDot.status === 403, ql2XemDot);
  const ql2ThemDot = await req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql2, body: { them: ['s4'] } });
  check('quản lý cơ sở 2 tích bé vào đợt cơ sở 1 → 403', ql2ThemDot.status === 403, ql2ThemDot);
  const ql2SuaDot = await req('PUT', `/api/ngayhoc/dot/${dotId}`, { cookie: c.ql2, body: { ten: 'Đổi tên' } });
  check('quản lý cơ sở 2 sửa đợt cơ sở 1 → 403', ql2SuaDot.status === 403, ql2SuaDot);
  const ql2BeCs1 = await req('PUT', `/api/ngayhoc/dot/${dotCs2}/be`, { cookie: c.ql2, body: { them: ['s4'] } });
  check('quản lý cơ sở 2 tích bé cơ sở 1 vào đợt của mình → 403', ql2BeCs1.status === 403, ql2BeCs1);
  const ql2DsDot = await req('GET', '/api/ngayhoc/dot', { cookie: c.ql2 });
  check('quản lý cơ sở 2 chỉ thấy đợt của cơ sở 2',
    ql2DsDot.status === 200 && ql2DsDot.data.dot.length === 1 && ql2DsDot.data.dot[0].id === dotCs2, ql2DsDot.data);
  const htKhacCoSo = await req('PUT', `/api/ngayhoc/dot/${dotCs2}/be`, { cookie: c.ht, body: { them: ['s4'] } });
  check('bé cơ sở 1 không vào được đợt cơ sở 2 (kể cả ban giám hiệu) → 400', htKhacCoSo.status === 400, htKhacCoSo);

  // Cô, gia đình, bảo vệ: không ghi được gì.
  for (const [ai, ck] of [['cô', c.co], ['gia đình', c.ph], ['bảo vệ cổng', c.bv]]) {
    const a = await req('POST', '/api/ngayhoc/hoc-bu', { cookie: ck, body: { ngay: '2026-12-20', ten: 'x' } });
    const b = await req('POST', '/api/ngayhoc/dot',
      { cookie: ck, body: { ten: 'x', campusId: 'cs1', tuNgay: '2026-12-01', denNgay: '2026-12-31' } });
    const d = await req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: ck, body: { bot: ['s1'] } });
    check(`${ai}: khai học bù, tạo đợt, chọn bé đều 403`,
      a.status === 403 && b.status === 403 && d.status === 403, [a.status, b.status, d.status]);
  }
  const bvXem = await req('GET', `/api/ngayhoc/cua-be?studentId=s1`, { cookie: c.bv });
  check('bảo vệ cổng không xem được lịch học của bé → 403', bvXem.status === 403, bvXem.status);

  // Ngày học của MỘT bé — cho gia đình và cô.
  const phS1 = await req('GET', '/api/ngayhoc/cua-be?studentId=s1&tu=2026-12-05&den=2026-12-07', { cookie: c.ph });
  check('gia đình xem lịch của con mình → 200, thứ Bảy 05/12 là "thu-bay"',
    phS1.status === 200 && phS1.data.ngay[0].vi === 'thu-bay' && phS1.data.ngay[0].ten === 'Ngoại khoá thứ Bảy HK1',
    phS1.data);
  check('… Chủ nhật 06/12 là học bù cơ sở 1, thứ Hai 07/12 là ngày thường',
    phS1.data?.ngay?.[1]?.vi === 'hoc-bu' && phS1.data?.ngay?.[2]?.vi === 'thuong', phS1.data);
  const phS3 = await req('GET', '/api/ngayhoc/cua-be?studentId=s3', { cookie: c.ph });
  check('gia đình xem lịch của bé nhà khác → 403', phS3.status === 403, phS3.status);
  const coS1 = await req('GET', '/api/ngayhoc/cua-be?studentId=s1', { cookie: c.co });
  check('cô xem lịch của bé nhóm mình → 200, mặc định là hôm nay (thứ Ba 01/12)',
    coS1.status === 200 && coS1.data.ngay.length === 1 && coS1.data.ngay[0].ngay === '2026-12-01'
      && coS1.data.ngay[0].vi === 'thuong', coS1.data);
  const coS9 = await req('GET', '/api/ngayhoc/cua-be?studentId=s9', { cookie: c.co });
  check('cô xem lịch của bé nhóm khác → 403', coS9.status === 403, coS9.status);
  const khongCoBe = await req('GET', '/api/ngayhoc/cua-be?studentId=khong-co-be-nay', { cookie: c.ht });
  check('quản trị hỏi lịch của mã bé không có → 404 (không phải lỗi máy chủ)', khongCoBe.status === 404, khongCoBe);
  const quaRong = await req('GET', '/api/ngayhoc/cua-be?studentId=s1&tu=2026-12-01&den=2027-03-01', { cookie: c.ph });
  check('xem quá 62 ngày một lần → 400', quaRong.status === 400, quaRong.status);

  // Ô trên trang chủ: chỉ quản trị, và gộp vào màn Điểm danh.
  const mPh = await req('GET', '/api/modules', { cookie: c.ph });
  const mHt = await req('GET', '/api/modules', { cookie: c.ht });
  check('gia đình không có ô Ngày học trên trang chủ',
    Array.isArray(mPh.data) && !mPh.data.some(m => m.key === 'ngayhoc'), (mPh.data || []).map(m => m.key));
  const oHt = (mHt.data || []).find(m => m.key === 'ngayhoc');
  check('quản trị có phân hệ, gộp vào màn Điểm danh', oHt && oHt.gopVao && oHt.gopVao.view === 'attendance', oHt);

  sv.dung();
}

// ===========================================================================
console.log('\n[2] Giai đoạn 2 — thứ Tư 09/12/2026: giữ vết, gỡ bé, đổi cơ sở, tắt / bật');
let soHocBu = 0;
{
  const { sv, req, c } = await phien('2026-12-09T10:00');

  const xoaQua = await req('DELETE', `/api/ngayhoc/hoc-bu/${buQua}`, { cookie: c.ql1 });
  check('ngày học bù đã qua (06/12) không xoá được → 400', xoaQua.status === 400, xoaQua);
  const doiQua = await req('PUT', `/api/ngayhoc/hoc-bu/${buQua}`, { cookie: c.ql1, body: { ngay: '2026-12-20' } });
  check('… cũng không dời được → 400', doiQua.status === 400, doiQua);
  const tenQua = await req('PUT', `/api/ngayhoc/hoc-bu/${buQua}`, { cookie: c.ql1, body: { ten: 'Học bù 06/12 (đã học)' } });
  check('… nhưng sửa tên được → 200', tenQua.status === 200 && tenQua.data.hocBu.daQua === true, tenQua);

  const rutDot = await req('PUT', `/api/ngayhoc/dot/${dotId}`, { cookie: c.ht, body: { tuNgay: '2026-12-08' } });
  check('đợt đã bắt đầu thì không dời ngày bắt đầu → 400', rutDot.status === 400, rutDot);
  const keoDai = await req('PUT', `/api/ngayhoc/dot/${dotId}`, { cookie: c.ht, body: { denNgay: '2027-01-23' } });
  check('… nhưng kéo dài ngày kết thúc được → 200', keoDai.status === 200 && keoDai.data.dot.denNgay === '2027-01-23', keoDai);

  // s3 đã qua thứ Bảy 05/12 → gỡ là đặt ngày kết thúc = hôm qua.
  // s4 tích hôm nay (đợt đã bắt đầu → tính từ hôm nay) rồi gỡ ngay → xoá dòng.
  const themS4 = await req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql1, body: { them: ['s4'] } });
  check('tích s4 giữa đợt → 200', themS4.status === 200, themS4);
  const go = await req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql1, body: { bot: ['s3', 's4'] } });
  check('gỡ s3, s4 → 200', go.status === 200, go);
  const ds = await req('GET', `/api/ngayhoc/dot/${dotId}/be`, { cookie: c.ql1 });
  const be = Object.fromEntries((ds.data?.nhom || []).flatMap(n => n.be).map(b => [b.id, b]));
  check('s3 không còn tích, nhưng dòng còn, kết thúc 08/12',
    be.s3 && !be.s3.daChon && be.s3.denNgay === '2026-12-08', be.s3);
  check('s4 chưa qua thứ Bảy nào trong đợt → dòng bị xoá hẳn',
    be.s4 && !be.s4.daChon && be.s4.tuNgay === '' && be.s4.denNgay === '', be.s4);

  // Bé đổi cơ sở: s9 chuyển sang nhóm c3 (cơ sở 2).
  const doi = await req('PUT', '/api/admin/students/s9', { cookie: c.ht, body: { classId: 'c3' } });
  check('chuyển s9 sang nhóm c3 (cơ sở 2)', doi.status === 200, doi);

  // Tắt phân hệ: API bị chặn, phần khác vẫn chạy.
  const hbTruoc = await req('GET', '/api/ngayhoc/hoc-bu', { cookie: c.ht });
  soHocBu = hbTruoc.data?.hocBu?.length || 0;
  const tat = await req('PUT', '/api/admin/modules/ngayhoc', { cookie: c.ht, body: { enabled: false } });
  check('tắt phân hệ → 200', tat.status === 200, tat);
  const sauTat = await req('GET', '/api/ngayhoc/hoc-bu', { cookie: c.ht });
  const sauTatBe = await req('GET', '/api/ngayhoc/cua-be?studentId=s1', { cookie: c.ph });
  check('tắt rồi: /api/ngayhoc/* trả 404', sauTat.status === 404 && sauTatBe.status === 404, [sauTat.status, sauTatBe.status]);
  const diemDanh = await req('GET', '/api/attendance/class?classId=c1', { cookie: c.co });
  check('tắt rồi: màn điểm danh của cô vẫn mở', diemDanh.status === 200, diemDanh.status);

  const bat = await req('PUT', '/api/admin/modules/ngayhoc', { cookie: c.ht, body: { enabled: true } });
  const hbSau = await req('GET', '/api/ngayhoc/hoc-bu', { cookie: c.ht });
  const dotSau = await req('GET', '/api/ngayhoc/dot', { cookie: c.ht });
  check('bật lại: ngày học bù còn nguyên', bat.status === 200 && hbSau.status === 200
    && hbSau.data.hocBu.length === soHocBu && soHocBu === 3, { soHocBu, sau: hbSau.data?.hocBu?.length });
  const dotA = (dotSau.data?.dot || []).find(d => d.id === dotId);
  check('bật lại: đợt và bé đã chọn còn nguyên', dotA && dotA.soBe === 2, dotA);
  const sauBat = await req('GET', '/api/ngayhoc/cua-be?studentId=s1&tu=2026-12-12&den=2026-12-12', { cookie: c.ph });
  check('bật lại: thứ Bảy 12/12 của s1 lại là "thu-bay"', sauBat.data?.ngay?.[0]?.vi === 'thu-bay', sauBat.data);

  sv.dung();
}

// ===========================================================================
console.log('\n[3] Bảng chân trị của lib/ngay-hoc.js');
const DAU = [
  ['t2', 'ngayHocCuaCacBe', '@be', '2026-12-07'],
  ['t7', 'ngayHocCuaCacBe', '@be', '2026-12-05'],
  ['t7sau', 'ngayHocCuaCacBe', '@be', '2026-12-12'],
  ['cn', 'ngayHocCuaCacBe', '@be', '2026-12-20'],
  ['cn06', 'ngayHocCuaCacBe', '@be', '2026-12-06'],
  ['cn13', 'ngayHocCuaCacBe', '@be', '2026-12-13'],
  ['t7_19', 'ngayHocCuaCacBe', '@be', '2026-12-19'],
  ['moS1t7', 'laNgayHocCuaBe', 's1', '2026-12-05'],
  ['moS4t7', 'laNgayHocCuaBe', 's4', '2026-12-05'],
  ['moS1t2', 'laNgayHocCuaBe', 's1', '2026-12-07'],
  ['cs1_13', 'laNgayHocCuaCoSo', 'cs1', '2026-12-13'],
  ['cs1_19', 'laNgayHocCuaCoSo', 'cs1', '2026-12-19'],
  ['cs2_19', 'laNgayHocCuaCoSo', 'cs2', '2026-12-19'],
  ['cs1_05', 'laNgayHocCuaCoSo', 'cs1', '2026-12-05'],
  ['khong_13', 'laNgayHocCuaCoSo', '', '2026-12-13'],
  ['bu19', 'hocBuCua', '2026-12-19', 'cs1'],
  ['bu19moi', 'hocBuCua', '2026-12-19', null],
  ['khoang', 'ngayHocTrongKhoang', '@be', '2026-12-04', '2026-12-13'],
  ['khoangAn', 'ngayHocTrongKhoang', '@be', '2026-12-04', '2026-12-13', { vi: ['thuong', 'hoc-bu'] }],
];
{
  const r = hoiLib(DAU);
  check('thứ Hai 07/12: mọi bé là "thuong"',
    Object.values(r.t2).length >= 11 && Object.values(r.t2).every(o => o.laNgayHoc && o.vi === 'thuong'), r.t2);
  check('thứ Bảy 05/12: s1, s3 (đã đăng ký) có học, vi "thu-bay", kèm tên đợt',
    ['s1', 's3'].every(id => r.t7[id].laNgayHoc && r.t7[id].vi === 'thu-bay'
      && r.t7[id].ten === 'Ngoại khoá thứ Bảy HK1'), r.t7);
  check('thứ Bảy 05/12: s4 (không đăng ký) không học, vi null',
    r.t7.s4.laNgayHoc === false && r.t7.s4.vi === null, r.t7.s4);
  check('bé gỡ khỏi đợt: s3 vẫn học thứ Bảy TRƯỚC ngày gỡ (05/12), không học thứ Bảy SAU (12/12)',
    r.t7.s3.laNgayHoc && r.t7sau.s3.laNgayHoc === false, [r.t7.s3, r.t7sau.s3]);
  check('s4 tích rồi gỡ trong ngày: không thứ Bảy nào là ngày học', !r.t7.s4.laNgayHoc && !r.t7sau.s4.laNgayHoc);
  check('s1 vẫn học thứ Bảy 12/12', r.t7sau.s1.vi === 'thu-bay', r.t7sau.s1);
  // Chủ dự án 30/11: GIỮ LỊCH SỬ khi bé chuyển cơ sở — cơ sở tính theo nhóm bé
  // học VÀO CHÍNH NGÀY ĐÓ. s9 chuyển sang cơ sở 2 ngày 09/12: thứ Bảy 05/12 (còn
  // ở cơ sở 1) vẫn là ngày học của đợt cơ sở 1; thứ Bảy 12/12 (đã ở cơ sở 2) thì
  // đợt cơ sở 1 thôi áp.
  check('bé đổi cơ sở: s9 GIỮ thứ Bảy 05/12 đã học ở cơ sở 1, thôi đợt cơ sở 1 từ 12/12',
    r.t7.s9.laNgayHoc === true && r.t7.s9.vi === 'thu-bay' && r.t7sau.s9.laNgayHoc === false,
    [r.t7.s9, r.t7sau.s9]);
  check('Chủ nhật 20/12 không có gì: không bé nào học',
    Object.values(r.cn).every(o => !o.laNgayHoc && o.vi === null), r.cn);
  check('Chủ nhật 06/12 học bù cơ sở 1: bé cơ sở 1 "hoc-bu", kể cả s9 (06/12 còn ở cơ sở 1, chuyển sang cơ sở 2 ngày 09/12)',
    r.cn06.s1.vi === 'hoc-bu' && r.cn06.s4.vi === 'hoc-bu' && r.cn06.s9.vi === 'hoc-bu', r.cn06);
  check('Chủ nhật 13/12 học bù cả trường: mọi bé "hoc-bu", tên ngày học bù',
    Object.values(r.cn13).every(o => o.vi === 'hoc-bu' && o.ten === 'Học bù cả trường'), r.cn13);
  check('thứ Bảy 19/12 học bù cơ sở 2: s9 (cơ sở 2) "hoc-bu"; s4 (cơ sở 1) không học',
    r.t7_19.s9.vi === 'hoc-bu' && r.t7_19.s4.laNgayHoc === false, [r.t7_19.s9, r.t7_19.s4]);
  check('… và s1 (cơ sở 1, có đăng ký) vẫn là "thu-bay" — học bù cơ sở 2 không áp cho cơ sở 1',
    r.t7_19.s1.vi === 'thu-bay', r.t7_19.s1);
  check('laNgayHocCuaBe bọc đúng một bé', r.moS1t7 === true && r.moS4t7 === false && r.moS1t2 === true,
    [r.moS1t7, r.moS4t7, r.moS1t2]);
  check('laNgayHocCuaCoSo: học bù cả trường áp cho cơ sở 1 và nhóm chưa gắn cơ sở',
    r.cs1_13 === true && r.khong_13 === true, [r.cs1_13, r.khong_13]);
  check('laNgayHocCuaCoSo: học bù cơ sở 2 chỉ áp cho cơ sở 2', r.cs1_19 === false && r.cs2_19 === true);
  check('laNgayHocCuaCoSo: đợt thứ Bảy theo từng bé KHÔNG làm thành ngày học của cơ sở', r.cs1_05 === false);
  check('hocBuCua: ba nghĩa của campusId', r.bu19 === null && r.bu19moi && r.bu19moi.campusId === 'cs2',
    [r.bu19, r.bu19moi]);
  check('ngayHocTrongKhoang 04–13/12 của s1: thứ Sáu, thứ Bảy đợt, học bù 06 và 13, thứ Hai – thứ Sáu',
    r.khoang.s1.join() === '2026-12-04,2026-12-05,2026-12-06,2026-12-07,2026-12-08,2026-12-09,2026-12-10,2026-12-11,2026-12-12,2026-12-13',
    r.khoang.s1);
  check('ngayHocTrongKhoang lọc {vi:[thuong, hoc-bu]} (tiền ăn): bỏ hai thứ Bảy của đợt',
    !r.khoangAn.s1.includes('2026-12-05') && !r.khoangAn.s1.includes('2026-12-12')
      && r.khoangAn.s1.includes('2026-12-06') && r.khoangAn.s1.length === 8, r.khoangAn.s1);
}

console.log('\n[4] Tắt phân hệ → lib/ngay-hoc.js chỉ còn thứ Hai – thứ Sáu');
{
  tatPhanHe(DIR, ['ngayhoc']);
  const r = hoiLib(DAU);
  check('thứ Hai vẫn là ngày học', Object.values(r.t2).every(o => o.laNgayHoc && o.vi === 'thuong'));
  check('thứ Bảy có đăng ký: không ai học', Object.values(r.t7).every(o => !o.laNgayHoc), r.t7);
  check('Chủ nhật học bù cả trường: không ai học', Object.values(r.cn13).every(o => !o.laNgayHoc), r.cn13);
  check('laNgayHocCuaBe / laNgayHocCuaCoSo theo lịch mặc định',
    r.moS1t7 === false && r.moS1t2 === true && r.cs1_13 === false && r.cs2_19 === false);
  check('hocBuCua trả null', r.bu19moi === null, r.bu19moi);
  check('ngayHocTrongKhoang chỉ còn thứ Hai – thứ Sáu',
    r.khoang.s1.join() === '2026-12-04,2026-12-07,2026-12-08,2026-12-09,2026-12-10,2026-12-11', r.khoang.s1);
  batPhanHe(DIR, ['ngayhoc']);
  const lai = hoiLib([['t7', 'ngayHocCuaCacBe', '@be', '2026-12-05']]);
  check('bật lại: dữ liệu còn nguyên, thứ Bảy có đăng ký lại là ngày học', lai.t7.s1.vi === 'thu-bay', lai.t7.s1);
}

console.log('\n[5] Thêm lại một bé đã gỡ khỏi đợt — không biến thứ Bảy đã qua thành ngày học');
{
  // s10 (nhóm c4, cơ sở 1) vào đợt từ 14/12, học thứ Bảy 19/12, bị gỡ 21/12.
  // Thêm lại lúc khoảng trống chưa có thứ Bảy nào thì được như cũ; khoảng
  // trống đã có thứ Bảy (26/12) thì từ chối — thêm lại là sửa ngược quá khứ.
  let p = await phien('2026-12-14T10:00');
  const vao = await p.req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: p.c.ql1, body: { them: ['s10'] } });
  check('14/12: tích s10 → 200', vao.status === 200, vao);
  p.sv.dung();

  p = await phien('2026-12-21T10:00');
  const go = await p.req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: p.c.ql1, body: { bot: ['s10'] } });
  check('21/12: gỡ s10 (đã học thứ Bảy 19/12) → 200', go.status === 200, go);
  p.sv.dung();

  p = await phien('2026-12-24T10:00');
  const lai = await p.req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: p.c.ql1, body: { them: ['s10'] } });
  check('24/12: khoảng trống 21–23/12 không có thứ Bảy → thêm lại được như cũ', lai.status === 200, lai);
  const goLai = await p.req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: p.c.ql1, body: { bot: ['s10'] } });
  check('24/12: gỡ lại s10 → 200', goLai.status === 200, goLai);
  p.sv.dung();

  p = await phien('2026-12-29T10:00');
  const tuChoi = await p.req('PUT', `/api/ngayhoc/dot/${dotId}/be`, { cookie: p.c.ql1, body: { them: ['s10'] } });
  check('29/12: khoảng trống có thứ Bảy 26/12 đã qua → 400, câu tiếng Việt nêu tên bé và ngày gỡ',
    tuChoi.status === 400 && /Lý Bảo Ngọc/.test(tuChoi.data?.error) && /24\/12/.test(tuChoi.data?.error)
      && /đợt mới/.test(tuChoi.data?.error), tuChoi);
  const ds = await p.req('GET', `/api/ngayhoc/dot/${dotId}/be`, { cookie: p.c.ql1 });
  const s10 = (ds.data?.nhom || []).flatMap(n => n.be).find(b => b.id === 's10') || {};
  check('… và dòng của s10 giữ nguyên: chưa tích, học tới 23/12', !s10.daChon && s10.denNgay === '2026-12-23', s10);
  const lich = await p.req('GET', '/api/ngayhoc/cua-be?studentId=s10&tu=2026-12-19&den=2026-12-26', { cookie: p.c.ht });
  check('… thứ Bảy 19/12 vẫn là ngày học của s10, thứ Bảy 26/12 thì không',
    lich.data?.ngay?.[0]?.vi === 'thu-bay' && lich.data?.ngay?.[7]?.laNgayHoc === false, lich.data);
  p.sv.dung();
}

donThuMucTam(DIR);
tongKet();
