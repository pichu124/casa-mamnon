// QUẢN LÝ CƠ SỞ VÀ VĂN PHÒNG CƠ SỞ THU HỒI, GHIM, BỎ GHIM THÔNG BÁO CỦA CƠ
// SỞ MÌNH (phản hồi trường 01/12, phiếu 2 — Đ264b).
//
// Chạy bằng:  node test/thong-bao-quyen-co-so.test.mjs
//
// Trường viết: "Thu hồi hoặc ghim thông báo lên đầu. Cần mở thêm phân quyền
// này cho cả quản lý cơ sở và admin văn phòng." Máy chủ đã cho hai chức vụ ấy
// thu hồi và ghim tin NHÓM trong cơ sở mình; chỗ hỏng là màn hình vẽ nút "Ghim
// lên đầu" cho MỌI quản trị, kể cả trên tin TOÀN TRƯỜNG — bấm vào thì nhận câu
// từ chối. Văn phòng thử đúng bước B15 ("mở một thông báo cũ của trường") là
// gặp ngay. Danh sách nay nói rõ từng dòng ai ghim được (`ghimDuoc`).
//
//   [1] Quản lý cơ sở, văn phòng cơ sở: ghim, bỏ ghim, thu hồi tin nhóm do cô
//       gửi trong cơ sở mình; thu hồi giữ dữ liệu; nhật ký ghi đủ ba mã.
//   [2] Cờ `ghimDuoc` trên danh sách khớp đúng điều máy chủ cho phép.
//   [3] Tin của cơ sở khác: 403, câu tiếng Việt.
//   [4] Tin toàn trường: chỉ ban giám hiệu ghim (giữ luật Đ260b).
//   [5] Không mở quyền sửa chữ tin cô gửi (giữ R4-B3).
//   [6] Kế toán, nhân sự, marketing, bảo vệ không có quyền này.
import path from 'node:path';
import Database from 'better-sqlite3';
import {
  thuMucTam, donThuMucTam, sinhDuLieu, taoQuanTri, daDoiMatKhau, dungMayChu,
  taoBoDem, taoReq, taoLogin, datChucVu, khoaVaoCoSo,
} from './_chung.mjs';

const { check, tongKet } = taoBoDem();
const DIR = thuMucTam('thong-bao-quyen-co-so');
sinhDuLieu(DIR);

const TAI_KHOAN = [
  // [tên đăng nhập, họ tên, chức vụ, cơ sở]
  ['q_ht', 'Hiệu Trưởng Q', 'hieu-truong', null],
  ['q_ql', 'Quản Lý Q', 'quanly-coso', 'cs1'],
  ['q_vp', 'Văn Phòng Q', 'vanphong-coso', 'cs1'],
  ['q_kt', 'Kế Toán Q', 'ketoan', null],
  ['q_ns', 'Nhân Sự Q', 'nhansu', null],
  ['q_mk', 'Marketing Q', 'marketing', null],
  ['q_bv', 'Bảo Vệ Q', 'baove', 'cs1'],
];
const mk = {};
for (const [ten, hoTen, chucVu, coSo] of TAI_KHOAN) {
  mk[ten] = taoQuanTri(DIR, hoTen, ten);
  datChucVu(DIR, ten, chucVu);
  if (coSo) khoaVaoCoSo(DIR, ten, coSo);
}
daDoiMatKhau(DIR, ...TAI_KHOAN.map(t => t[0]));

const sv = await dungMayChu({ port: Number(process.env.TEST_PORT || 7820), dir: DIR });
const req = taoReq(sv.BASE);
const login = taoLogin(req);
const doc = (cau, ...tham) => {
  const c = new Database(path.join(DIR, 'school.db'), { readonly: true });
  try { return c.prepare(cau).all(...tham); } finally { c.close(); }
};
const tiengViet = (s) => typeof s === 'string' && /[ạảãàáâầấậẩẫăằắặẳẵêềếệểễôồốộổỗơờớợởỡưừứựửữđ]/i.test(s);

try {
  const vao = async (ten) => (await login(ten, mk[ten])).cookie;
  const HT = await vao('q_ht');
  const QL = await vao('q_ql');
  const VP = await vao('q_vp');
  const GV = (await login('giaovien', '123456')).cookie;   // t1 — Chồi 2 (c1, cs1)
  const PH = (await login('phuhuynh', '123456')).cookie;   // p1 — bé s1 ở c1
  const idCua = (ten) => doc('SELECT id FROM users WHERE username = ?', ten)[0].id;

  const coGui = async (title) => {
    const r = await req('POST', '/api/notifications', {
      cookie: GV, body: { title, body: 'Cô nhắn cả nhóm.', category: 'Nhóm lớp', audience: 'class' },
    });
    if (r.status !== 201) throw new Error(`cô không gửi được tin "${title}": ${r.status}`);
    return r.data.id;
  };
  const dongCua = async (cookie, id) =>
    ((await req('GET', '/api/notifications', { cookie })).data || []).find(n => n.id === id);

  // =========================================================================
  for (const [vai, COOKIE, ten] of [['QUẢN LÝ CƠ SỞ', QL, 'q_ql'], ['VĂN PHÒNG CƠ SỞ', VP, 'q_vp']]) {
    console.log(`\n[1] ${vai} — ghim, bỏ ghim, thu hồi tin nhóm do cô gửi trong cơ sở mình`);
    const id = await coGui(`Tin cô gửi để ${ten} ghim và thu hồi`);

    const dong = await dongCua(COOKIE, id);
    check(`${vai}: danh sách báo ghim được (ghimDuoc = true)`, dong && dong.ghimDuoc === true, dong && dong.ghimDuoc);
    check(`${vai}: danh sách báo thu hồi được (coTheSua = true)`, dong && dong.coTheSua === true, dong && dong.coTheSua);
    check(`${vai}: nhưng không có nút sửa chữ (suaNoiDungDuoc = false)`, dong && dong.suaNoiDungDuoc === false, dong && dong.suaNoiDungDuoc);

    const ghim = await req('PUT', `/api/notifications/${id}`, { cookie: COOKIE, body: { pinned: true } });
    check(`${vai}: ghim → 200, đã ghim`, ghim.status === 200 && ghim.data?.pinned === true, ghim);
    const phThay = await dongCua(PH, id);
    check(`${vai}: gia đình trong nhóm thấy tin đã ghim, không có dấu "đã chỉnh sửa"`,
      phThay && phThay.pinned === true && !phThay.daSua, phThay);
    const boGhim = await req('PUT', `/api/notifications/${id}`, { cookie: COOKIE, body: { pinned: false } });
    check(`${vai}: bỏ ghim → 200, hết ghim`, boGhim.status === 200 && boGhim.data?.pinned === false, boGhim);

    const th = await req('DELETE', `/api/notifications/${id}`, { cookie: COOKIE });
    check(`${vai}: thu hồi → 200`, th.status === 200, th);
    check(`${vai}: gia đình không còn thấy tin`, !(await dongCua(PH, id)));
    check(`${vai}: cô gửi tin cũng không còn thấy trong danh sách`, !(await dongCua(GV, id)));
    check(`${vai}: dữ liệu giữ nguyên trong bảng (thu hồi không xoá)`,
      doc('SELECT COUNT(*) AS n FROM notifications WHERE id = ?', id)[0].n === 1);
    const vet = doc("SELECT thuHoi, thuHoiBoi FROM record_edits WHERE bang = 'notifications' AND recordId = ?", id)[0];
    check(`${vai}: còn vết ai thu hồi`, vet && vet.thuHoi === 1 && vet.thuHoiBoi === idCua(ten), vet);
    const nk = doc('SELECT action FROM audit_log WHERE userId = ? AND target = ? ORDER BY id', idCua(ten), id).map(r => r.action);
    check(`${vai}: nhật ký ghi đủ ghim, bỏ ghim, thu hồi`,
      JSON.stringify(nk) === JSON.stringify(['notification-pin', 'notification-unpin', 'notification-withdraw']), nk);
  }

  // =========================================================================
  console.log('\n[2] Cờ ghimDuoc của người không ghim được');
  {
    const id = await coGui('Tin cô gửi để soát cờ ghim');
    const cuaCo = await dongCua(GV, id);
    check('cô gửi tin: ghimDuoc = false (ghim là việc nhà trường)', cuaCo && cuaCo.ghimDuoc === false, cuaCo && cuaCo.ghimDuoc);
    check('…cô vẫn thu hồi được tin của mình', cuaCo && cuaCo.coTheSua === true, cuaCo && cuaCo.coTheSua);
    const cuaPh = await dongCua(PH, id);
    check('phụ huynh: không ghim được, không thu hồi được', cuaPh && !cuaPh.ghimDuoc && !cuaPh.coTheSua, cuaPh);
    const cuaHt = await dongCua(HT, id);
    check('ban giám hiệu: ghimDuoc = true', cuaHt && cuaHt.ghimDuoc === true, cuaHt && cuaHt.ghimDuoc);
  }

  // =========================================================================
  console.log('\n[3] Tin của cơ sở khác: 403, câu tiếng Việt');
  {
    const r = await req('POST', '/api/notifications', {
      cookie: HT, body: { title: 'Tin nhóm Mầm 1 (cơ sở 2)', body: 'x', category: 'Nhóm lớp', audience: 'class', classId: 'c3' },
    });
    check('dựng được tin nhóm c3 (cs2)', r.status === 201, r.status);
    for (const [vai, COOKIE] of [['quản lý cs1', QL], ['văn phòng cs1', VP]]) {
      const ghim = await req('PUT', `/api/notifications/${r.data.id}`, { cookie: COOKIE, body: { pinned: true } });
      check(`${vai} ghim tin cơ sở 2 → 403, câu tiếng Việt`, ghim.status === 403 && tiengViet(ghim.data?.error), ghim);
      const th = await req('DELETE', `/api/notifications/${r.data.id}`, { cookie: COOKIE });
      check(`${vai} thu hồi tin cơ sở 2 → 403, câu tiếng Việt`, th.status === 403 && tiengViet(th.data?.error), th);
      check(`${vai} không thấy tin cơ sở 2 trong danh sách`, !(await dongCua(COOKIE, r.data.id)));
    }
    check('tin cơ sở 2 vẫn còn, chưa ghim',
      doc('SELECT pinned FROM notifications WHERE id = ?', r.data.id)[0].pinned === 0
      && !doc("SELECT 1 FROM record_edits WHERE bang = 'notifications' AND recordId = ? AND thuHoi = 1", r.data.id).length);
  }

  // =========================================================================
  console.log('\n[4] Tin toàn trường: chỉ ban giám hiệu ghim');
  {
    const tt = await req('POST', '/api/notifications', {
      cookie: HT, body: { title: 'Lịch nghỉ Tết toàn trường Đ264b', body: 'x', category: 'Nhà trường', audience: 'all' },
    });
    check('ban giám hiệu gửi tin toàn trường', tt.status === 201, tt.status);
    for (const [vai, COOKIE] of [['quản lý cs1', QL], ['văn phòng cs1', VP]]) {
      const dong = await dongCua(COOKIE, tt.data.id);
      check(`${vai}: danh sách báo KHÔNG ghim được tin toàn trường`, dong && dong.ghimDuoc === false, dong && dong.ghimDuoc);
      const ghim = await req('PUT', `/api/notifications/${tt.data.id}`, { cookie: COOKIE, body: { pinned: true } });
      check(`${vai}: ghim tin toàn trường → 403, câu nói rõ ai ghim`,
        ghim.status === 403 && /ban giám hiệu/.test(ghim.data?.error || ''), ghim);
    }
    const dongHt = await dongCua(HT, tt.data.id);
    check('ban giám hiệu: ghimDuoc = true trên tin toàn trường', dongHt && dongHt.ghimDuoc === true, dongHt && dongHt.ghimDuoc);
    const ghimHt = await req('PUT', `/api/notifications/${tt.data.id}`, { cookie: HT, body: { pinned: true } });
    check('ban giám hiệu ghim tin toàn trường → 200', ghimHt.status === 200 && ghimHt.data?.pinned === true, ghimHt);
    const boHt = await req('PUT', `/api/notifications/${tt.data.id}`, { cookie: HT, body: { pinned: false } });
    check('…và bỏ ghim được', boHt.status === 200 && boHt.data?.pinned === false, boHt);
  }

  // =========================================================================
  console.log('\n[5] Không mở quyền sửa chữ tin cô gửi (R4-B3)');
  {
    const id = await coGui('Tin cô gửi, văn phòng không sửa chữ');
    for (const [vai, COOKIE] of [['quản lý cs1', QL], ['văn phòng cs1', VP]]) {
      const r = await req('PUT', `/api/notifications/${id}`, { cookie: COOKIE, body: { body: 'Viết đè lời cô.' } });
      check(`${vai} sửa chữ tin cô gửi → 403`, r.status === 403, r.status);
    }
    check('lời cô giữ nguyên', doc('SELECT body FROM notifications WHERE id = ?', id)[0].body === 'Cô nhắn cả nhóm.');
  }

  // =========================================================================
  console.log('\n[6] Kế toán, nhân sự, marketing, bảo vệ không có quyền này');
  {
    const id = await coGui('Tin cô gửi, chức vụ khác thử ghim');
    for (const [ten, vai] of [['q_kt', 'kế toán'], ['q_ns', 'nhân sự'], ['q_mk', 'marketing'], ['q_bv', 'bảo vệ']]) {
      const C = await vao(ten);
      const ghim = await req('PUT', `/api/notifications/${id}`, { cookie: C, body: { pinned: true } });
      check(`${vai} ghim → 403, câu tiếng Việt`, ghim.status === 403 && tiengViet(ghim.data?.error), ghim);
      const th = await req('DELETE', `/api/notifications/${id}`, { cookie: C });
      check(`${vai} thu hồi → 403, câu tiếng Việt`, th.status === 403 && tiengViet(th.data?.error), th);
    }
    check('tin vẫn còn, chưa ghim, chưa thu hồi',
      doc('SELECT pinned FROM notifications WHERE id = ?', id)[0].pinned === 0
      && !doc("SELECT 1 FROM record_edits WHERE bang = 'notifications' AND recordId = ? AND thuHoi = 1", id).length);
  }
} finally {
  sv.dung();
  donThuMucTam(DIR);
}
tongKet();
