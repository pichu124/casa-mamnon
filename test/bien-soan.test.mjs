// Kiểm thử đường GHI của các phân hệ nội dung: Lịch sinh hoạt, Thực đơn,
// Kế hoạch giáo dục, Báo cáo học tập — giáo viên/quản trị soạn, phụ huynh chỉ xem.
//
// Ra đời sau khi phát hiện 4 phân hệ này chỉ có đường đọc (dữ liệu vào bằng seed),
// tức là giáo viên không có cách nào cập nhật nội dung cho phụ huynh. Bộ này canh
// để chuyện "màn hình đẹp nhưng không nhập được" không tái diễn.
//
// Chạy bằng:  npm run test:bien-soan
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import { GOC, dungMayChu, thuMucTam, sinhDuLieu, taoQuanTri, batPhanHe, taoBoDem, taoReq, taoLogin, HOM_NAY } from './_chung.mjs';

const DIR = thuMucTam('bien-soan');
sinhDuLieu(DIR);
// Bộ này canh đường GHI của phân hệ Báo cáo — phân hệ nay tắt sẵn (N3). Bật
// tường minh: lỗ hổng bên trong không biến mất chỉ vì phân hệ đang tắt.
batPhanHe(DIR, ['baocao']);
const mkTam = taoQuanTri(DIR, 'Hiệu Trưởng', 'hieutruong');
const { BASE } = await dungMayChu({ port: Number(process.env.TEST_PORT || 3150), dir: DIR });

const { check, tongKet } = taoBoDem();
const req = taoReq(BASE);
const login = taoLogin(req);

// ---- Đăng nhập 4 vai: GVCN lớp 3A, GVCN lớp 5B, phụ huynh, quản trị ----
const T1 = (await login('giaovien', '123456')).cookie;   // t1 — chủ nhiệm c1 (3A)
const T2 = (await login('giaovien2', '123456')).cookie;  // t2 — chủ nhiệm c2 (5B)
const PH = (await login('phuhuynh', '123456')).cookie;   // p1 — con s1 (3A), s2 (5B)
let A = await login('hieutruong', mkTam);
await req('POST', '/api/auth/set-new-password', { cookie: A.cookie, body: { newPassword: 'quantri2026' } });
A = (await login('hieutruong', 'quantri2026')).cookie;

const bang = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Máy chủ chuẩn hóa số tiết `p` thành chuỗi khi làm sạch — quy về cùng dạng để so.
const chuanKhungGio = (pts) => pts.map((pt, i) => ({ p: String(pt.p ?? i + 1), time: String(pt.time || '') }));

// ============================================================
// 1. THỜI KHÓA BIỂU
// ============================================================
console.log('\n[1] TKB — phân quyền đường ghi');
{
  const goc = (await req('GET', '/api/timetable?classId=c1', { cookie: T1 })).data;
  const body = { periodTimes: goc.periodTimes, days: goc.days };
  let r = await req('PUT', '/api/timetable/c1', { cookie: PH, body });
  check('phụ huynh KHÔNG sửa được TKB → 403', r.status === 403, r);
  r = await req('PUT', '/api/timetable/c2', { cookie: T1, body });
  check('GVCN KHÔNG sửa được TKB lớp khác → 403', r.status === 403, r);
  // Đ133: nhà trường khoá lịch sinh hoạt với cô — văn phòng soạn, cô xem.
  r = await req('PUT', '/api/timetable/c1', { cookie: T1, body });
  check('cô phụ trách cũng KHÔNG sửa được lịch nhóm mình → 403 (Đ133)', r.status === 403, r);
  check('và câu từ chối nói rõ ai soạn, nhắn ai', /văn phòng/i.test(r.data?.error || ''), r.data);
  r = await req('PUT', '/api/timetable/c999', { cookie: A, body });
  check('lớp không tồn tại → 404', r.status === 404, r);
}

console.log('\n[2] TKB — văn phòng sửa lớp, cô và phụ huynh thấy ngay');
{
  const goc = (await req('GET', '/api/timetable?classId=c1', { cookie: T1 })).data;
  check('GVCN đọc được TKB lớp mình', Array.isArray(goc.periodTimes) && goc.days && goc.days['1'], goc);

  const days = JSON.parse(JSON.stringify(goc.days));
  const periodTimes = JSON.parse(JSON.stringify(goc.periodTimes));
  days['1'][1] = 'Toán nâng cao (kiểm thử)';
  days['3'][0] = 'Tiếng Việt (kiểm thử)';
  periodTimes[0].time = '07:15 – 07:50';

  const r = await req('PUT', '/api/timetable/c1', { cookie: A, body: { periodTimes, days } });
  check('văn phòng lưu được TKB của nhóm → 200', r.status === 200, r);
  check('phản hồi trả lại đúng nội dung vừa lưu',
    bang(r.data.days, days) && bang(chuanKhungGio(r.data.periodTimes), chuanKhungGio(periodTimes)), r.data);

  const doc = (await req('GET', '/api/timetable?classId=c1', { cookie: T1 })).data;
  check('đọc lại đúng từng tiết, từng khung giờ',
    bang(doc.days, days) && bang(chuanKhungGio(doc.periodTimes), chuanKhungGio(periodTimes)), doc);

  const ph = (await req('GET', '/api/timetable?classId=c1', { cookie: PH })).data;
  check('phụ huynh thấy ngay môn vừa đổi', ph.days['1'][1] === 'Toán nâng cao (kiểm thử)', ph.days['1']);
}

console.log('\n[3] TKB — máy chủ tự làm sạch dữ liệu nhập tay');
{
  const goc = (await req('GET', '/api/timetable?classId=c1', { cookie: T1 })).data;
  const soTiet = goc.periodTimes.length;
  const days = JSON.parse(JSON.stringify(goc.days));
  days['2'] = ['Toán'];                    // thiếu tiết → phải tự bù "—"
  days['4'] = ['x'.repeat(200), '', 'Vẽ']; // tên quá dài phải cắt, để trống thành "—"
  delete days['5'];                        // thiếu cả ngày → cả ngày nghỉ

  const r = await req('PUT', '/api/timetable/c1', { cookie: A, body: { periodTimes: goc.periodTimes, days } });
  check('dữ liệu lệch chuẩn vẫn lưu được → 200', r.status === 200, r);
  const d = r.data.days;
  check('ngày thiếu tiết được bù "—" đủ số tiết', d['2'].length === soTiet && d['2'][0] === 'Toán' && d['2'][1] === '—', d['2']);
  check('tên môn quá dài bị cắt còn 60 ký tự', d['4'][0].length === 60, d['4'][0].length);
  check('ô để trống thành "—"', d['4'][1] === '—', d['4']);
  check('ngày bỏ trống thành cả ngày nghỉ', d['5'].every(m => m === '—'), d['5']);
}

console.log('\n[4] TKB — thân yêu cầu sai bị chặn 400');
{
  const goc = (await req('GET', '/api/timetable?classId=c1', { cookie: T1 })).data;
  let r = await req('PUT', '/api/timetable/c1', { cookie: A, body: { periodTimes: goc.periodTimes, days: 'hong' } });
  check('days không phải object → 400', r.status === 400, r);
  r = await req('PUT', '/api/timetable/c1', { cookie: A, body: { periodTimes: [], days: goc.days } });
  check('periodTimes rỗng → 400', r.status === 400, r);
  // Trần 20 dòng (Đ133): lớp Paris cần 13, nên 13 phải LỌT và 21 mới bị chặn.
  r = await req('PUT', '/api/timetable/c1', { cookie: A, body: { periodTimes: Array(21).fill({ p: 1, time: 'x' }), days: goc.days } });
  check('quá 20 dòng/ngày → 400', r.status === 400, r);
  r = await req('PUT', '/api/timetable/c1', { cookie: A, body: {} });
  check('thân rỗng → 400', r.status === 400, r);
  const doc = (await req('GET', '/api/timetable?classId=c1', { cookie: T1 })).data;
  check('bị chặn thì dữ liệu cũ còn nguyên', doc.days['1'][1] === 'Toán nâng cao (kiểm thử)', doc.days['1']);
}

console.log('\n[5] TKB — quản trị sửa lớp bất kỳ, lập mới cho lớp chưa có');
{
  const goc = (await req('GET', '/api/timetable?classId=c2', { cookie: A })).data;
  const days = JSON.parse(JSON.stringify(goc.days));
  days['1'][0] = 'Chào cờ toàn trường (kiểm thử)';
  let r = await req('PUT', '/api/timetable/c2', { cookie: A, body: { periodTimes: goc.periodTimes, days } });
  check('quản trị sửa được lớp bất kỳ → 200', r.status === 200, r);

  // Lớp mới tinh chưa có TKB: đọc → 404 báo "chưa có", lập mới → đọc được ngay.
  const lop = await req('POST', '/api/admin/classes', { cookie: A, body: { name: 'Lớp 1A', room: 'P101', grade: 1 } });
  check('tạo được lớp mới để thử', lop.status === 201 && lop.data.id, lop);
  const lopId = lop.data.id;
  r = await req('GET', `/api/timetable?classId=${lopId}`, { cookie: A });
  check('nhóm mới chưa có lịch sinh hoạt → 404 báo rõ',
    r.status === 404 && /chưa có lịch sinh hoạt/i.test(r.data?.error || ''), r);
  r = await req('PUT', `/api/timetable/${lopId}`, {
    cookie: A,
    body: { periodTimes: [{ p: 1, time: '07:30 – 08:05' }, { p: 2, time: '08:10 – 08:45' }], days: { 1: ['Toán', 'Tiếng Việt'] } },
  });
  check('lập TKB lần đầu cho lớp mới → 200', r.status === 200, r);
  r = await req('GET', `/api/timetable?classId=${lopId}`, { cookie: A });
  check('đọc lại được TKB vừa lập', r.status === 200 && r.data.days['1'][0] === 'Toán' && r.data.days['2'][0] === '—', r.data);

  // Đ133: lớp Paris cần 13 dòng — 13 dòng phải lưu được.
  const muoiBa = Array.from({ length: 13 }, (_, i) => ({ p: i + 1, time: `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}` }));
  r = await req('PUT', `/api/timetable/${lopId}`, { cookie: A, body: { periodTimes: muoiBa, days: { 1: muoiBa.map((_, i) => `Mốc ${i + 1}`) } } });
  check('13 dòng một ngày lưu được (Đ133)', r.status === 200 && r.data.periodTimes.length === 13, r.data?.error || r.data?.periodTimes?.length);

  // Đ133: áp dụng lịch của một nhóm cho nhóm khác.
  r = await req('POST', `/api/timetable/${lopId}/chep`, { cookie: A, body: { denNhom: ['c2'] } });
  check('văn phòng áp được lịch nhóm này cho nhóm khác', r.status === 200 && r.data.daChep.length === 1, r.data);
  const c2 = (await req('GET', '/api/timetable?classId=c2', { cookie: A })).data;
  check('nhóm đích nhận đúng 13 dòng vừa chép', c2.periodTimes.length === 13 && c2.days['1'][0] === 'Mốc 1', c2.periodTimes?.length);
  r = await req('POST', `/api/timetable/${lopId}/chep`, { cookie: T1, body: { denNhom: ['c1'] } });
  check('cô KHÔNG áp được lịch sang nhóm khác', r.status === 403, r.status);
  r = await req('POST', `/api/timetable/${lopId}/chep`, { cookie: A, body: { denNhom: [] } });
  check('không chọn nhóm nào → 400', r.status === 400, r.status);
  r = await req('POST', `/api/timetable/${lopId}/chep`, { cookie: A, body: { denNhom: ['c999'] } });
  check('nhóm đích không tồn tại → 404, không ghi nhóm nào', r.status === 404, r.status);
}

// ============================================================
// 2. THỰC ĐƠN
// ============================================================

// Tính ngày giống hệt máy chủ (cùng máy, cùng múi giờ khi chạy kiểm thử).
// Đọc bằng getter UTC, không phải getter giờ máy.
//
// Mọi `Date` trong tệp này đều dựng từ `HOM_NAY()` — một ngày theo giờ Việt
// Nam — qua chuỗi `...T00:00:00Z`. Đọc lại bằng `getDate()` là đọc theo múi
// giờ của MÁY CHẠY TEST: trên một máy ở phía tây UTC, `2026-08-31T00:00:00Z`
// đọc ra ngày 30. Bộ canh `test:mot-hom-nay` bắt đúng chỗ này.
const fmtNgay = d => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
// "HÔM NAY" CỦA BÀI TEST PHẢI GIỐNG "HÔM NAY" CỦA MÁY CHỦ.
//
// Bản cũ tính thứ Hai bằng `new Date()` — tức GIỜ MÁY CHẠY TEST. Máy chủ thì
// hỏi `lib/ngay.js`, tức giờ Việt Nam. Hai bên lệch nhau suốt từ 17 giờ UTC
// tới nửa đêm UTC, và trong khoảng đó bài này tính ra tuần TRƯỚC tuần mà máy
// chủ đang trả về, nên 4 phép kiểm về thực đơn đỏ.
//
// Đỏ vào buổi tối, xanh vào buổi sáng — đúng kiểu đỏ ngẫu nhiên mà Đ2 dọn đi,
// và cũng đúng kiểu tệ nhất: người ta chạy lại cho tới khi xanh rồi đi tiếp.
// `test/_chung.mjs` đã xuất sẵn `HOM_NAY()` chính vì việc này; bài này chỉ
// quên dùng.
//
// Bắt được khi làm phần thực đơn theo cơ sở, lúc 17h26 UTC. Đã đối chiếu bằng
// cách cất hết thay đổi của đợt ấy đi rồi chạy lại: vẫn đỏ đúng 4 bài.
const ngayTuan = (week, i) => {
  const t = Date.parse(`${HOM_NAY()}T00:00:00Z`);
  const thu = (new Date(t).getUTCDay() + 6) % 7;          // thứ Hai = 0
  return new Date(t + (week * 7 - thu + i) * 86400000).toISOString().slice(0, 10);
};

console.log('\n[6] Thực đơn — phân quyền và thân yêu cầu sai');
{
  // Thứ trong tuần cũng phải suy từ HOM_NAY(), không từ giờ máy chạy test —
  // cùng lý do đã ghi ở đầu mục này, và đúng bài học Đ92.
  const thuHomNay = (new Date(`${HOM_NAY()}T00:00:00Z`).getUTCDay() + 6) % 7;
  const homNay = ngayTuan(0, thuHomNay > 4 ? 0 : thuHomNay);
  const buaHopLe = [{ type: 'lunch', label: 'Bữa trưa', time: '10:45', items: ['Cơm trắng'] }];
  let r = await req('PUT', `/api/menu/${homNay}`, { cookie: PH, body: { meals: buaHopLe } });
  check('phụ huynh KHÔNG soạn được thực đơn → 403', r.status === 403, r);
  r = await req('PUT', `/api/menu/${homNay}`, { cookie: T1, body: { meals: buaHopLe } });
  check('giáo viên KHÔNG soạn được thực đơn → 403', r.status === 403, r);
  r = await req('PUT', '/api/menu/07-09-2026', { cookie: A, body: { meals: buaHopLe } });
  check('ngày sai dạng → 400', r.status === 400, r);
  r = await req('PUT', `/api/menu/${homNay}`, { cookie: A, body: { meals: 'hong' } });
  check('meals không phải mảng → 400', r.status === 400, r);
  r = await req('PUT', `/api/menu/${homNay}`, { cookie: A, body: { meals: [] } });
  check('meals rỗng → 400', r.status === 400, r);
  r = await req('PUT', `/api/menu/${homNay}`, { cookie: A, body: { meals: [{ time: '10:45', items: [] }] } });
  check('bữa thiếu tên → 400', r.status === 400, r);
}

console.log('\n[7] Thực đơn — quản trị soạn, phụ huynh thấy ngay');
{
  // Đ268 (chủ dự án 02/12): gia đình chỉ xem MỘT tuần đã công bố — tuần này,
  // hay tuần sau từ chiều thứ Sáu. Soạn vào Thứ Tư của đúng tuần ấy; tuần đã
  // công bố thì sửa món phải kèm lý do điều chỉnh.
  const tuanPH = (await req('GET', '/api/menu', { cookie: PH })).data.from;
  const thuTu = new Date(Date.parse(`${tuanPH}T00:00:00Z`) + 2 * 86400000).toISOString().slice(0, 10);
  const r = await req('PUT', `/api/menu/${thuTu}`, {
    cookie: A,
    body: { meals: [
      { type: 'lunch', label: 'Bữa trưa', time: '10:45', items: ['Cơm gà kiểm thử', '   ', 'Canh chua'] },
      { type: 'snack', label: 'Bữa xế', time: '14:30', items: ['x'.repeat(150)] },
    ], lyDo: 'Bài thử: đổi món' },
  });
  check('quản trị soạn được một ngày → 200', r.status === 200, r);
  check('món để trống bị loại, món thật giữ nguyên',
    bang(r.data.meals[0].items, ['Cơm gà kiểm thử', 'Canh chua']), r.data.meals[0]);
  check('tên món quá dài bị cắt còn 100 ký tự', r.data.meals[1].items[0].length === 100, r.data.meals[1]);

  const ph = await req('GET', '/api/menu', { cookie: PH });
  const ngay = (ph.data.menus || []).find(m => m.date === thuTu);
  check('phụ huynh thấy ngay thực đơn vừa soạn', !!ngay && ngay.meals[0].items[0] === 'Cơm gà kiểm thử', ngay?.meals?.[0]);
}

console.log('\n[8] Thực đơn — xem tuần trước và chép tuần');
{
  // Tuần trước seed không tạo — soạn mới một ngày rồi đọc lại bằng ?week=-1.
  const thuHaiTruoc = ngayTuan(-1, 0);
  let r = await req('PUT', `/api/menu/${thuHaiTruoc}`, {
    cookie: A, body: { meals: [{ type: 'lunch', label: 'Bữa trưa', time: '10:45', items: ['Món tuần trước'] }] },
  });
  check('soạn được ngày chưa từng có thực đơn → 200', r.status === 200, r);
  // Đ268: gia đình chỉ xem một tuần — `?week=-1` bị bỏ qua; cô vẫn xem lại được.
  r = await req('GET', '/api/menu?week=-1', { cookie: PH });
  check('phụ huynh KHÔNG xem tuần trước (?week=-1 bị bỏ qua)',
    r.status === 200 && r.data.from > thuHaiTruoc && !(r.data.menus || []).some(m => m.date === thuHaiTruoc), r.data?.from);
  r = await req('GET', '/api/menu?week=-1', { cookie: T1 });
  check('cô xem lại được tuần trước (?week=-1)',
    r.status === 200 && (r.data.menus || []).some(m => m.date === thuHaiTruoc), r.data?.menus?.length);

  // Đánh dấu Thứ Tư tuần này, xóa Thứ Tư tuần sau (thao tác thẳng vào CSDL tạm
  // vì app cố ý không có API xóa), rồi chép: chỉ ngày trống được đổ vào.
  const thuTuSau = ngayTuan(1, 2);
  // Món Thứ Tư tuần này — nguồn của lượt chép. Đọc lại chứ không lấy từ [7]:
  // từ chiều thứ Sáu [7] soạn vào tuần sau, tuần gia đình đang xem (Đ268).
  const nguonThuTu = (await req('GET', '/api/menu?week=0', { cookie: A })).data.menus.find(m => m.date === ngayTuan(0, 2));
  const truocKhiChep = (await req('GET', '/api/menu?week=1', { cookie: A })).data.menus.find(m => m.date === ngayTuan(1, 0));
  const require2 = createRequire(import.meta.url);
  const Database = require2('better-sqlite3');
  const dbTruc = new Database(path.join(DIR, 'school.db'));
  dbTruc.prepare('DELETE FROM menus WHERE date = ?').run(thuTuSau);
  dbTruc.close();

  r = await req('POST', '/api/menu/copy-week', { cookie: PH, body: { week: 1 } });
  check('phụ huynh KHÔNG chép được tuần → 403', r.status === 403, r);
  r = await req('POST', '/api/menu/copy-week', { cookie: A, body: { week: 5 } });
  check('tuần đích lạ → 400', r.status === 400, r);
  // Đ268: từ chiều thứ Sáu tuần sau có thể đã tự công bố — chép vào tuần đã công
  // bố bị chặn (phải sửa từng ngày ở thẻ Thực đơn tuần, kèm lý do).
  const tuanSauDaCongBo = (await req('GET', '/api/menu?week=1', { cookie: A })).data.congBo.daCongBo;
  r = await req('POST', '/api/menu/copy-week', { cookie: A, body: { week: 1 } });
  if (tuanSauDaCongBo) {
    check('tuần sau đã công bố: chép tuần bị chặn 400, chỉ sang thẻ Thực đơn tuần',
      r.status === 400 && /thẻ Thực đơn tuần/.test(r.data?.error || ''), r.data);
  } else {
    check('chép tuần: chỉ 1 ngày trống được chép', r.status === 200 && r.data.daChep === 1, r.data);
    const sau = (await req('GET', '/api/menu?week=1', { cookie: A })).data.menus;
    const tuSau = sau.find(m => m.date === thuTuSau);
    check('ngày trống nhận đúng nội dung của tuần trước nó',
      !!tuSau && !!nguonThuTu && tuSau.meals[0].items[0] === nguonThuTu.meals[0].items[0], tuSau?.meals?.[0]);
    check('ngày đã soạn sẵn không bị ghi đè',
      bang(sau.find(m => m.date === ngayTuan(1, 0)), truocKhiChep), sau.find(m => m.date === ngayTuan(1, 0)));
  }
}

// ============================================================
// 3. KẾ HOẠCH GIÁO DỤC
// ============================================================
const namNay = Number(HOM_NAY().slice(0, 4));
const thangNay = Number(HOM_NAY().slice(5, 7));
// Dựng bằng `Date.UTC` chứ không phải `new Date(nam, thang, 1)`: dựng theo giờ
// máy rồi đọc lại bằng getter UTC là lệch đúng một tháng trên máy ở phía đông
// UTC. Dựng UTC, đọc UTC — một hệ quy chiếu từ đầu đến cuối.
const thangToi = new Date(Date.UTC(namNay, thangNay, 1)); // ngày 1 của tháng kế tiếp
const namSau = thangToi.getUTCFullYear(), thangSau = thangToi.getUTCMonth() + 1;

console.log('\n[9] Kế hoạch — phân quyền và dữ liệu sai');
{
  const hopLe = { theme: 'Chủ đề kiểm thử', goals: ['Mục tiêu 1'], weeks: [{ week: 1, focus: 'x', activities: 'y' }] };
  let r = await req('PUT', `/api/plans/c1/${namNay}/${thangNay}`, { cookie: PH, body: hopLe });
  check('phụ huynh KHÔNG soạn được kế hoạch → 403', r.status === 403, r);

  // Đ198 (việc 42): kế hoạch của CẢ NHÓM nay do VĂN PHÒNG soạn.
  //
  // Nhà trường (A24): *"Cái này do VĂN PHÒNG làm cho bớt việc của cô"*. Phép
  // kiểm cũ ở đây là "cô soạn được cho lớp MÌNH nhưng không soạn được cho lớp
  // khác" — nay cô không soạn cho lớp nào nữa, nên câu hỏi đổi.
  //
  // KHÔNG PHẢI LÀ NỚI BÀI CANH: chiều CẤM vẫn đo đủ, và còn chặt hơn (cô thôi
  // soạn được cả lớp của chính mình). Thêm vế QUAN TRỌNG NHẤT: câu từ chối
  // phải NÓI RA chỗ cô vẫn làm được, nếu không cô nghĩ app hỏng rồi quay về
  // sổ giấy.
  r = await req('PUT', `/api/plans/c1/${namNay}/${thangNay}`, { cookie: T1, body: hopLe });
  check('CÔ THÔI SOẠN ĐƯỢC KẾ HOẠCH CẢ NHÓM, kể cả nhóm của chính cô → 403',
    r.status === 403, r.status);
  check('và câu từ chối NÓI RA chỗ cô vẫn làm được — kế hoạch của từng bé',
    /từng bé/.test(r.data?.error || ''), r.data?.error);
  r = await req('PUT', `/api/plans/c2/${namNay}/${thangNay}`, { cookie: T1, body: hopLe });
  check('cô soạn cho nhóm khác thì cũng vậy → 403', r.status === 403, r.status);

  // Các phép kiểm dữ liệu sai đi bằng tài khoản VĂN PHÒNG — người nay thật sự
  // soạn kế hoạch. Đi bằng tài khoản cô thì mọi câu đều dừng ở chốt phân quyền
  // và không câu nào còn đo được điều nó định đo.
  r = await req('PUT', `/api/plans/c999/${namNay}/${thangNay}`, { cookie: A, body: hopLe });
  check('lớp không tồn tại → 404', r.status === 404, r);
  r = await req('PUT', `/api/plans/c1/${namNay}/13`, { cookie: A, body: hopLe });
  check('tháng 13 → 400', r.status === 400, r);
  r = await req('PUT', `/api/plans/c1/1999/5`, { cookie: A, body: hopLe });
  check('năm 1999 → 400', r.status === 400, r);
  r = await req('PUT', `/api/plans/c1/${namNay}/${thangNay}`, { cookie: A, body: { ...hopLe, theme: '   ' } });
  check('thiếu chủ đề → 400', r.status === 400, r);
  r = await req('PUT', `/api/plans/c1/${namNay}/${thangNay}`, { cookie: A, body: { ...hopLe, goals: 'hong' } });
  check('goals không phải mảng → 400', r.status === 400, r);
  r = await req('PUT', `/api/plans/c1/${namNay}/${thangNay}`, { cookie: A, body: { ...hopLe, weeks: 'hong' } });
  check('weeks không phải mảng → 400', r.status === 400, r);
}

// Đ198 (việc 42): mục này đổi vai từ CÔ sang VĂN PHÒNG. Điều nó đo — làm sạch
// mục tiêu, loại tuần trống, cắt chữ quá dài, không nhân bản khi soạn lại —
// KHÔNG đổi một ly; chỉ người bấm là khác, vì trường chuyển việc này cho văn
// phòng để cô bớt giấy tờ.
console.log('\n[10] Kế hoạch — VĂN PHÒNG soạn tháng tới, sửa lại không nhân bản');
{
  const truoc = (await req('GET', '/api/plans?classId=c1', { cookie: A })).data;
  const chuDeThangNay = truoc.plan ? truoc.plan.theme : null;

  let r = await req('PUT', `/api/plans/c1/${namSau}/${thangSau}`, {
    cookie: A,
    body: {
      theme: 'Em yêu khoa học',
      goals: ['Mục tiêu 1', '   ', '  Mục tiêu 2  '],
      weeks: [
        { week: 1, focus: 'Trọng tâm 1', activities: 'Hoạt động 1' },
        { focus: '', activities: '' },                    // tuần bỏ trống → phải bị loại
        { week: 3, focus: 'x'.repeat(300), activities: 'Hoạt động 3' },
      ],
      note: 'Nhờ ba mẹ cùng ôn bài với con',
    },
  });
  check('VĂN PHÒNG soạn được kế hoạch tháng tới → 200', r.status === 200, r);
  check('mục tiêu trống bị loại, còn lại được cắt gọn', bang(r.data.goals, ['Mục tiêu 1', 'Mục tiêu 2']), r.data.goals);
  check('tuần bỏ trống hẳn bị loại', r.data.weeks.length === 2, r.data.weeks);
  check('trọng tâm quá dài bị cắt còn 120 ký tự', r.data.weeks[1].focus.length === 120, r.data.weeks[1].focus.length);
  check('ghi nhận người soạn và tên nhóm', !!r.data.createdBy && r.data.className === 'Chồi 2', r.data);

  r = await req('PUT', `/api/plans/c1/${namSau}/${thangSau}`, {
    cookie: A, body: { theme: 'Đổi chủ đề tháng tới', goals: [], weeks: [{ week: 1, focus: 'Mới', activities: '' }] },
  });
  check('soạn lại cùng tháng → 200', r.status === 200, r);
  const sau = (await req('GET', '/api/plans?classId=c1', { cookie: A })).data;
  const cungThang = sau.plans.filter(p => p.year === namSau && p.month === thangSau);
  check('cùng tháng chỉ có MỘT bản, không nhân bản', cungThang.length === 1 && cungThang[0].theme === 'Đổi chủ đề tháng tới', cungThang);
  check('kế hoạch tháng hiện tại không bị đụng tới',
    (sau.plan ? sau.plan.theme : null) === chuDeThangNay, sau.plan?.theme);

  // KẾ HOẠCH VỪA SOẠN CHO THÁNG SAU PHẢI CÓ ĐƯỜNG RA MÀN HÌNH
  //
  // Cô soạn kế hoạch tháng sau vào cuối tháng này — đó là cách duy nhất soạn
  // kịp. Trước đợt này câu trả lời chỉ có `plan` của ĐÚNG tháng hiện tại, nên
  // bản vừa lưu xong không hiện ở đâu cả và màn hình ghi "Chưa có kế hoạch
  // giáo dục cho tháng này". Cô không phân biệt được "app chưa lưu" với "app
  // lưu rồi nhưng chưa tới lúc hiện" nên soạn lại lần nữa.
  check('KẾ HOẠCH THÁNG SAU CÓ ĐƯỜNG RA MÀN HÌNH',
    !!sau.planSapToi, sau.planSapToi);
  check('và đúng là tháng gần nhất còn ở phía trước',
    sau.planSapToi && sau.planSapToi.year === namSau && sau.planSapToi.month === thangSau,
    sau.planSapToi && { year: sau.planSapToi.year, month: sau.planSapToi.month });
  check('`plan` giữ nguyên nghĩa cũ — vẫn là tháng ĐANG chạy, không bị thay bằng tháng sau',
    (sau.plan ? sau.plan.theme : null) === chuDeThangNay, sau.plan?.theme);

  const manHinh = fs.readFileSync(`${GOC}/public/js/views/plans.js`, 'utf8');
  check('màn Kế hoạch có dựng phần "kế hoạch tháng sau"',
    manHinh.includes('planSapToi'),
    'Không thấy chuỗi "planSapToi" trong public/js/views/plans.js');
}

console.log('\n[11] Kế hoạch — quản trị soạn lớp bất kỳ, phụ huynh thấy ngay');
{
  const r = await req('PUT', `/api/plans/c2/${namNay}/${thangNay}`, {
    cookie: A, body: { theme: 'Quản trị cập nhật', goals: ['Mục tiêu mới'], weeks: [] },
  });
  check('quản trị soạn được lớp bất kỳ → 200', r.status === 200, r);
  const ph = (await req('GET', '/api/plans?classId=c2', { cookie: PH })).data;
  check('phụ huynh thấy ngay kế hoạch tháng này vừa cập nhật',
    !!ph.plan && ph.plan.theme === 'Quản trị cập nhật', ph.plan?.theme);
}

// ============================================================
// 4. BÁO CÁO HỌC TẬP
// ============================================================

// Năm học hiện tại, tính giống seed: năm học bắt đầu từ tháng 8.
const namHoc = (() => {
  const d = new Date(`${HOM_NAY()}T00:00:00Z`);
  const y = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return `${y}-${y + 1}`;
})();

console.log('\n[12] Báo cáo — phân quyền và dữ liệu sai');
{
  const hopLe = {
    term: 1, year: namHoc,
    subjects: [{ name: 'Toán', score: 8, level: 'Hoàn thành tốt' }],
    conduct: 'Tốt', overall: 'Hoàn thành tốt nhiệm vụ học tập',
  };
  let r = await req('PUT', '/api/reports/s1', { cookie: PH, body: hopLe });
  check('phụ huynh KHÔNG soạn được báo cáo → 403', r.status === 403, r);
  r = await req('PUT', '/api/reports/s2', { cookie: T1, body: hopLe });
  check('GVCN KHÔNG soạn được cho học sinh lớp khác → 403', r.status === 403, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, term: 3 } });
  check('học kỳ 3 → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, year: '2026-2028' } });
  check('năm học lệch → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, subjects: [] } });
  check('bảng điểm rỗng → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, subjects: [{ score: 8 }] } });
  check('môn thiếu tên → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, subjects: [{ name: 'Toán', score: 11 }] } });
  check('điểm vượt thang 10 → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, subjects: [{ name: 'Toán', score: 'tám' }] } });
  check('điểm không phải số → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, conduct: '' } });
  check('thiếu hạnh kiểm → 400', r.status === 400, r);
  r = await req('PUT', '/api/reports/s1', { cookie: T1, body: { ...hopLe, overall: '' } });
  check('thiếu đánh giá chung → 400', r.status === 400, r);
}

console.log('\n[13] Báo cáo — GVCN soạn, chuyên cần tự tính từ sổ điểm danh');
{
  // Chuyên cần kỳ vọng: đếm thẳng trong CSDL tạm, đúng khoảng HK1 (01/08–31/12).
  const require3 = createRequire(import.meta.url);
  const Database3 = require3('better-sqlite3');
  const db3 = new Database3(path.join(DIR, 'school.db'));
  const namDau = Number(namHoc.split('-')[0]);
  const dem = db3.prepare(
    'SELECT status, COUNT(*) n FROM attendance WHERE studentId = ? AND date BETWEEN ? AND ? GROUP BY status')
    .all('s1', `${namDau}-08-01`, `${namDau}-12-31`);
  db3.close();
  const kyVong = { present: 0, late: 0, absent: 0 };
  for (const d of dem) {
    if (d.status === 'present') kyVong.present = d.n;
    else if (d.status === 'late') kyVong.late = d.n;
    else kyVong.absent += d.n;
  }

  const truoc = (await req('GET', '/api/reports?studentId=s1', { cookie: T1 })).data;
  const seedCu = JSON.stringify(truoc[0]);

  let r = await req('PUT', '/api/reports/s1', {
    cookie: T1,
    body: {
      term: 1, year: namHoc,
      subjects: [
        { name: 'Toán', score: 8.55, level: 'Hoàn thành tốt' },
        { name: 'Tiếng Việt', score: '7.5', level: 'Hoàn thành xuất sắc' },
        { name: 'Thể dục', score: '', level: 'Hoàn thành' },
      ],
      conduct: 'Tốt', overall: 'Hoàn thành xuất sắc nhiệm vụ học tập',
      teacherComment: 'Nhận xét kiểm thử học kỳ mới',
    },
  });
  check('GVCN soạn được báo cáo học kỳ mới → 200', r.status === 200, r);
  check('tên học kỳ ghép đúng chuẩn', r.data.term === `Học kỳ 1 (${namHoc})`, r.data.term);
  check('chuyên cần đúng với sổ điểm danh, không nhập tay', bang(r.data.attendanceSummary, kyVong),
    { traVe: r.data.attendanceSummary, kyVong });
  check('điểm làm tròn 1 chữ số thập phân (8.55 → 8.6)', r.data.subjects[0].score === 8.6, r.data.subjects[0]);
  check('điểm gửi dạng chuỗi vẫn nhận (7.5)', r.data.subjects[1].score === 7.5, r.data.subjects[1]);
  check('môn không chấm điểm để trống thành null', r.data.subjects[2].score === null, r.data.subjects[2]);

  r = await req('PUT', '/api/reports/s1', {
    cookie: T1,
    body: {
      term: 1, year: namHoc,
      subjects: [{ name: 'Toán', score: 9, level: 'Hoàn thành xuất sắc' }],
      conduct: 'Tốt', overall: 'Đánh giá đã sửa lại',
    },
  });
  check('soạn lại cùng học kỳ → 200', r.status === 200, r);

  const sau = (await req('GET', '/api/reports?studentId=s1', { cookie: T1 })).data;
  const kyMoi = sau.filter(x => x.term === `Học kỳ 1 (${namHoc})`);
  check('cùng học kỳ chỉ có MỘT bản, không nhân bản',
    kyMoi.length === 1 && kyMoi[0].overall === 'Đánh giá đã sửa lại', kyMoi.map(x => x.overall));
  check('tổng số báo cáo = 2 kỳ cũ + 1 kỳ mới', sau.length === truoc.length + 1, sau.length);
  check('báo cáo cũ trong seed không bị đụng tới', JSON.stringify(sau[0]) === seedCu);
}

console.log('\n[14] Báo cáo — phụ huynh thấy ngay, quản trị soạn học sinh bất kỳ');
{
  const ph = (await req('GET', '/api/reports?studentId=s1', { cookie: PH })).data;
  const moi = ph.find(x => x.term === `Học kỳ 1 (${namHoc})`);
  check('phụ huynh thấy ngay báo cáo kỳ mới', !!moi && moi.subjects[0].score === 9, moi?.subjects);

  const r = await req('PUT', '/api/reports/s2', {
    cookie: A,
    body: {
      term: 1, year: namHoc,
      subjects: [{ name: 'Toán', score: 8, level: 'Hoàn thành tốt' }],
      conduct: 'Tốt', overall: 'Hoàn thành tốt nhiệm vụ học tập',
    },
  });
  check('quản trị soạn được cho học sinh lớp bất kỳ → 200', r.status === 200, r);
}

// ============================================================
console.log('\n[15] Lịch sinh hoạt — KHUNG GIỜ MẶC ĐỊNH phải là một ngày ở nhà trẻ');
{
  // VÌ SAO ĐO CÁI NÀY
  //
  // Khung mặc định là thứ cô nhìn thấy khi nhóm LẬP LỊCH LẦN ĐẦU — tức là ấn
  // tượng đầu tiên của cô về màn này. Bản kế thừa từ app 1 là bảy mốc 35 phút
  // với một khoảng trống từ 10:15 tới 14:00 mà không mốc nào nói tới: ở tiểu
  // học đó là lúc học sinh về nhà, ở nhà trẻ đó là BỮA TRƯA VÀ GIẤC NGỦ TRƯA.
  //
  // Cô lập lịch bằng khung đó phải xoá sạch rồi gõ lại — cái mặc định đang làm
  // cô mất công hơn là không có gì.
  //
  // Đo bằng SỐ PHÚT, không bằng chữ. Một bài canh đi tìm chữ "ngủ trưa" trong
  // mã nguồn sẽ xanh ngay cả khi cô đặt tên mốc đó mà khung giờ vẫn hở.
  const nguon = fs.readFileSync(path.join(GOC, 'public/js/views/timetable.js'), 'utf8');
  const khoi = nguon.slice(nguon.indexOf('KHUNG_GIO_MAC_DINH'));
  const moc = [...khoi.slice(0, khoi.indexOf('],')).matchAll(/(\d{2}):(\d{2})\s*[–-]\s*(\d{2}):(\d{2})/g)]
    .map(m => [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]]);
  check('đọc được khung giờ mặc định từ màn Lịch sinh hoạt', moc.length >= 5, moc.length);

  const phu = (phut) => moc.some(([a, b]) => phut >= a && phut < b);
  check('khung mặc định có mốc phủ giờ ĂN TRƯA (11:00)', phu(11 * 60), moc);
  check('khung mặc định có mốc phủ giờ NGỦ TRƯA (12:30)', phu(12 * 60 + 30), moc);
  check('và phủ luôn 13:30 — giấc trưa dài, không phải một mốc 35 phút',
    phu(13 * 60 + 30), moc);
  check('khung mặc định có mốc phủ giờ ĂN XẾ (14:30)', phu(14 * 60 + 30), moc);

  // Hai đầu ngày: trường nhận bé từ sáng sớm và trả bé lúc chiều muộn. Khung
  // bắt đầu lúc 07:30 và kết thúc 16:00 bỏ rơi đúng hai mốc mà gia đình quan
  // tâm nhất — giờ đón và giờ trả.
  const dau = Math.min(...moc.map(([a]) => a));
  const cuoi = Math.max(...moc.map(([, b]) => b));
  check('mở màn từ 07:30 trở về trước — có mốc ĐÓN BÉ', dau <= 7 * 60 + 30, dau);
  check('kéo tới 17:00 trở đi — có mốc TRẢ BÉ', cuoi >= 17 * 60, cuoi);

  // Không mốc nào chồng lên mốc nào, và không có khe hở giữa hai mốc liền nhau:
  // một ngày ở nhóm là liên tục, bé không biến mất 45 phút giữa hai dòng.
  const lienTuc = moc.every((m, i) => i === 0 || m[0] === moc[i - 1][1]);
  check('các mốc nối liền nhau, không chồng và không hở', lienTuc, moc);

  // Máy chủ phải nhận được đúng khung đó — mặc định dài hơn trần thì cô lập
  // lịch lần đầu bấm Lưu là gặp lỗi 400, và không có đường nào đi tiếp.
  const r = await req('PUT', '/api/timetable/c1', {
    cookie: A,
    body: {
      periodTimes: moc.map(([a, b], i) => ({
        p: i + 1,
        time: `${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`
          + ` – ${String(Math.floor(b / 60)).padStart(2, '0')}:${String(b % 60).padStart(2, '0')}`,
      })),
      days: { 1: moc.map(() => '—') },
    },
  });
  check('MÁY CHỦ NHẬN ĐƯỢC ĐÚNG KHUNG MẶC ĐỊNH — không vượt trần số mốc',
    r.status === 200, `${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
}

tongKet();
process.exit(0);
