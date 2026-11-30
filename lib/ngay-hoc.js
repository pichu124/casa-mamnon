// HÔM NAY CÓ PHẢI NGÀY HỌC CỦA BÉ NÀY KHÔNG — một câu hỏi, một chỗ trả lời (Đ263).
//
// Mặc định ngày học là thứ Hai – thứ Sáu. Phân hệ `ngayhoc` phủ thêm hai lớp:
//
//   • NGÀY HỌC BÙ (bảng `ngayhoc_bu`) — một thứ Bảy hoặc Chủ nhật cả trường,
//     hay một cơ sở, đi học như ngày thường. `vi: 'hoc-bu'`. Đây là ngày học
//     ĐẦY ĐỦ: có tiền ăn, có thực đơn, là ngày công của cô và nhân viên cơ sở
//     đó (chủ dự án chốt 30/11).
//   • ĐỢT HỌC THỨ BẢY theo từng bé (`ngayhoc_dot`, `ngayhoc_dot_be`) — học
//     thêm, ngoại khoá. `vi: 'thu-bay'`. KHÔNG phát sinh tiền ăn, không báo ăn,
//     không thực đơn, không phải ngày công của ai. Chỉ áp cho thứ Bảy.
//
// Thứ Hai – thứ Sáu là `vi: 'thuong'`. Không phải ngày học thì `vi: null`.
// Một ngày vừa là học bù vừa nằm trong đợt thứ Bảy thì là 'hoc-bu' (ngày học
// đầy đủ thắng).
//
// LỊCH NGHỈ CỦA TRƯỜNG KHÔNG XÉT Ở ĐÂY. Ngày lễ rơi vào thứ Hai vẫn là "ngày
// học" theo nghĩa của tệp này; chỗ gọi tự hỏi `lib/nghi-hoc.js` như trước, và
// chốt sổ vẫn ghi "Trường nghỉ" cho bé có ngày học trùng đợt nghỉ (Đ147). Khai
// học bù trùng một đợt nghỉ bị từ chối ngay ở đường API.
//
// CÔNG TẮC. Phân hệ tắt, hoặc nạp lỗi, hoặc đọc bảng lỗi, thì MỌI hàm ở đây
// trả về đúng thứ Hai – thứ Sáu — app về y hành vi trước Đ263. Dữ liệu giữ
// nguyên, bật lại là dùng tiếp.
//
// CƠ SỞ CỦA BÉ TÍNH THEO TỪNG NGÀY (chủ dự án 30/11): cơ sở của nhóm bé học
// VÀO CHÍNH NGÀY ĐÓ, đọc từ lịch sử nhóm `student_class_periods` (Đ261c); bé
// không có khoảng nào thì lấy nhóm hiện tại. Nhờ vậy bé chuyển cơ sở vẫn giữ
// những thứ Bảy / ngày học bù đã học ở cơ sở cũ, và từ ngày chuyển thì đợt của
// cơ sở cũ thôi áp.
const db = require('./db');
const modules = require('./modules');

const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MOT_NGAY = 86400000;
const CO_LO = 400;

// Đọc bảng của phân hệ. Lỗi (bảng thiếu vì phân hệ nạp hỏng) thì kêu lên một
// lần và coi như không có dòng nào — tức là về thứ Hai – thứ Sáu.
let daBaoLoi = false;
function docBang(bang, sql, thamSo) {
  try { return db.all(bang, sql, thamSo); } catch (err) {
    if (!daBaoLoi) console.error(`[ngayhoc] không đọc được ${bang}, dùng lịch thứ Hai – thứ Sáu: ${err.message}`);
    daBaoLoi = true;
    return [];
  }
}

function mocCua(ngay) {
  if (!NGAY_RE.test(String(ngay || ''))) return NaN;
  return Date.parse(`${ngay}T00:00:00Z`);
}

// 0 = Chủ nhật … 6 = thứ Bảy; -1 nếu ngày không hợp lệ.
function thuCua(ngay) {
  const t = mocCua(ngay);
  return Number.isNaN(t) ? -1 : new Date(t).getUTCDay();
}

function cacNgay(tu, den) {
  const a = mocCua(tu);
  const b = mocCua(den);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return [];
  const ra = [];
  for (let t = a; t <= b; t += MOT_NGAY) ra.push(new Date(t).toISOString().slice(0, 10));
  return ra;
}

// Thứ Hai – thứ Sáu. Hàm thuần, không hỏi công tắc.
function laNgayHocMacDinh(ngay) {
  const thu = thuCua(ngay);
  return thu >= 1 && thu <= 5;
}

// Các ngày học bù trong [tu, den]. Ba nghĩa của `campusId`, giống
// `truongNghiTrongKhoang` (lib/nghi-hoc.js):
//   null/undefined → mọi dòng, không xét cơ sở (màn văn phòng)
//   ''             → chỉ học bù cả trường
//   'cs2'          → học bù cả trường + học bù riêng cơ sở đó
function hocBuTrongKhoang(tu, den, campusId) {
  if (!NGAY_RE.test(String(tu || '')) || !NGAY_RE.test(String(den || ''))) return [];
  if (!modules.dangBat('ngayhoc')) return [];
  const moiCoSo = campusId === null || campusId === undefined;
  const dk = moiCoSo ? '' : (campusId ? "AND (campusId = '' OR campusId = ?)" : "AND campusId = ''");
  const thamSo = moiCoSo || !campusId ? [tu, den] : [tu, den, campusId];
  return docBang('ngayhoc_bu',
    `SELECT * FROM ngayhoc_bu WHERE ngay >= ? AND ngay <= ? ${dk} ORDER BY ngay, campusId`, thamSo);
}

// Dòng học bù áp cho đúng ngày đó (cùng ba nghĩa của `campusId`), hoặc null.
function hocBuCua(ngay, campusId) {
  return hocBuTrongKhoang(ngay, ngay, campusId)[0] || null;
}

// Cơ sở có đi học ngày đó không: thứ Hai – thứ Sáu, hoặc có học bù. Dùng cho
// ngày công của cô và nhân viên — đợt thứ Bảy theo từng bé KHÔNG tính ở đây.
// `campusId` rỗng / null = nhóm chưa gắn cơ sở: chỉ học bù cả trường áp vào.
function laNgayHocCuaCoSo(campusId, ngay) {
  if (laNgayHocMacDinh(ngay)) return true;
  if (!modules.dangBat('ngayhoc')) return false;
  return !!hocBuCua(ngay, campusId || '');
}

// LỊCH ĐẦY ĐỦ CỦA MỘT LÔ BÉ TRONG [tu, den].
//
// Trả về Map<studentId, Map<ngay, {vi, ten}>>, chỉ chứa NGÀY HỌC. Cả lô tốn
// hai câu truy vấn (học bù trong khoảng; đăng ký thứ Bảy của lô bé), cộng một
// câu tra cơ sở cho mỗi nhóm khác nhau.
function lichNgayHoc(students, tu, den) {
  const ds = (students || []).filter(s => s && s.id);
  const ngays = cacNgay(tu, den);
  const ra = new Map(ds.map(s => [s.id, new Map()]));
  if (!ngays.length) return ra;

  const bat = modules.dangBat('ngayhoc');
  const coThuBay = bat && ngays.some(n => thuCua(n) === 6);
  const coCuoiTuan = bat && ngays.some(n => !laNgayHocMacDinh(n));

  // Học bù theo ngày: Map<ngay, [{campusId, ten}]>.
  const hocBu = new Map();
  if (coCuoiTuan) {
    for (const r of hocBuTrongKhoang(tu, den, null)) {
      if (!hocBu.has(r.ngay)) hocBu.set(r.ngay, []);
      hocBu.get(r.ngay).push(r);
    }
  }

  // Đăng ký thứ Bảy: Map<studentId, [{campusId, tu, den, ten}]> — khoảng hiệu
  // lực đã cắt theo cả đợt lẫn dòng của bé.
  const dangKy = new Map();
  if (coThuBay) {
    const ids = ds.map(s => s.id);
    for (let i = 0; i < ids.length; i += CO_LO) {
      const lo = ids.slice(i, i + CO_LO);
      for (const r of docBang('ngayhoc_dot_be',
        `SELECT b.studentId, b.tuNgay AS beTu, b.denNgay AS beDen,
                d.ten, d.campusId, d.tuNgay, d.denNgay
           FROM ngayhoc_dot_be b JOIN ngayhoc_dot d ON d.id = b.dotId
          WHERE b.studentId IN (${lo.map(() => '?').join(',')})
            AND d.tuNgay <= ? AND d.denNgay >= ?`, [...lo, den, tu])) {
        const a = r.beTu && r.beTu > r.tuNgay ? r.beTu : r.tuNgay;
        const b = r.beDen && r.beDen < r.denNgay ? r.beDen : r.denNgay;
        if (a > b) continue;
        if (!dangKy.has(r.studentId)) dangKy.set(r.studentId, []);
        dangKy.get(r.studentId).push({ campusId: r.campusId || '', tu: a, den: b, ten: r.ten });
      }
    }
  }

  const coSoNhom = new Map();
  const coSoCua = (classId) => {
    if (!coSoNhom.has(classId)) coSoNhom.set(classId, (classId && db.campusOfClass(classId)) || '');
    return coSoNhom.get(classId);
  };

  // Lịch sử nhóm trong khoảng: Map<studentId, [{classId, tu, den}]>, mới trước.
  const khoang = new Map();
  if (coCuoiTuan || coThuBay) {
    const ids = ds.map(s => s.id);
    for (let i = 0; i < ids.length; i += CO_LO) {
      const lo = ids.slice(i, i + CO_LO);
      for (const r of docBang('student_class_periods',
        `SELECT studentId, classId, tu, den FROM student_class_periods
          WHERE studentId IN (${lo.map(() => '?').join(',')})
            AND den IS NOT NULL AND tu <= ? AND den > ?
          ORDER BY tu DESC, rowid DESC`, [...lo, den, tu])) {
        if (!khoang.has(r.studentId)) khoang.set(r.studentId, []);
        khoang.get(r.studentId).push(r);
      }
    }
  }
  // Nhóm của bé vào ngày n. CHỈ khoảng ĐÃ ĐÓNG là lịch sử: ngày n nằm trong
  // một khoảng đã đóng (tu <= n < den — ngày chuyển nhóm khoảng cũ đóng và
  // khoảng mới mở cùng ngày, nên chính ngày đó thuộc nhóm mới) thì lấy nhóm của
  // khoảng ấy; còn lại (khoảng đang mở, hay không có khoảng nào) luôn lấy NHÓM
  // HIỆN TẠI của bé. Không tin khoảng đang mở: nhóm của bé có thể đổi bằng
  // đường không ghi lịch sử (nhập tệp đời cũ, sửa tay), và khi đó nhóm hiện tại
  // mới là sự thật.
  const nhomVaoNgay = (s, n) => {
    const k = (khoang.get(s.id) || []).find(r => r.den && r.tu <= n && n < r.den);
    return k ? k.classId : s.classId;
  };

  for (const s of ds) {
    const lich = ra.get(s.id);
    for (const n of ngays) {
      if (laNgayHocMacDinh(n)) { lich.set(n, { vi: 'thuong', ten: '' }); continue; }
      const coSo = coSoCua(nhomVaoNgay(s, n));
      const bu = (hocBu.get(n) || []).find(r => r.campusId === '' || r.campusId === coSo);
      if (bu) { lich.set(n, { vi: 'hoc-bu', ten: bu.ten }); continue; }
      if (thuCua(n) !== 6) continue;
      const dot = (dangKy.get(s.id) || []).find(d => d.campusId === coSo && d.tu <= n && n <= d.den);
      if (dot) lich.set(n, { vi: 'thu-bay', ten: dot.ten });
    }
  }
  return ra;
}

// Bản một ngày cho một lô bé: Map<studentId, {laNgayHoc, vi, ten}>.
// `students` là [{id, classId}].
function ngayHocCuaCacBe(students, ngay) {
  const lich = lichNgayHoc(students, ngay, ngay);
  const ra = new Map();
  for (const s of (students || []).filter(x => x && x.id)) {
    const o = (lich.get(s.id) || new Map()).get(ngay);
    ra.set(s.id, o ? { laNgayHoc: true, vi: o.vi, ten: o.ten } : { laNgayHoc: false, vi: null, ten: '' });
  }
  return ra;
}

// Một bé: true / false. Bé không có trong sổ thì theo lịch mặc định.
function laNgayHocCuaBe(studentId, ngay) {
  const s = studentId ? db.findStudent(studentId) : null;
  if (!s) return laNgayHocMacDinh(ngay);
  return ngayHocCuaCacBe([{ id: s.id, classId: s.classId }], ngay).get(s.id).laNgayHoc;
}

// Tập NGÀY HỌC của từng bé trong [tu, den]: Map<studentId, Set<ngay>>.
//
// `tuyChon.vi` lọc theo loại ngày, ví dụ `{ vi: ['thuong', 'hoc-bu'] }` cho
// tiền ăn và hoàn tiền ăn — đợt thứ Bảy theo từng bé không có bữa ăn.
function ngayHocTrongKhoang(students, tu, den, tuyChon) {
  const chiVi = tuyChon && Array.isArray(tuyChon.vi) ? tuyChon.vi : null;
  const ra = new Map();
  for (const [id, lich] of lichNgayHoc(students, tu, den)) {
    const tap = new Set();
    for (const [n, o] of lich) if (!chiVi || chiVi.includes(o.vi)) tap.add(n);
    ra.set(id, tap);
  }
  return ra;
}

module.exports = {
  laNgayHocMacDinh,
  hocBuTrongKhoang,
  hocBuCua,
  laNgayHocCuaCoSo,
  lichNgayHoc,
  ngayHocCuaCacBe,
  laNgayHocCuaBe,
  ngayHocTrongKhoang,
  // Dùng chung với modules/ngayhoc/routes.js, để hai bên không tự tính thứ.
  thuCua,
  cacNgay,
};
