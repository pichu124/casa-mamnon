// Phân hệ Album ảnh: giáo viên đăng album cho lớp, phụ huynh xem album lớp của con.
//
// Ảnh có hai dạng cùng tồn tại:
//   - Ảnh thật do giáo viên tải lên  → { id, file, caption }
//   - Ảnh minh họa bằng emoji (dữ liệu cũ) → { id, emoji, g: [màu1, màu2], caption }
const fs = require('fs');
const db = require('../lib/db');
const ngay = require('../lib/ngay');
const uploads = require('../lib/uploads');
const { requireRole } = require('../lib/auth');
const lsl = require('../lib/lich-su-lop');
const nl = require('../lib/nhom-lop');
const tb = require('../lib/thong-bao');
const tbb = require('../lib/thong-bao-be');
const modules = require('../lib/modules');
const nenVideo = require('../lib/nen-video');

// BỐN CHẾ ĐỘ ALBUM — xem chú thích bảng `album_che_do` trong lib/schema.sql.
//
//   'ca-truong'  — MỌI gia đình trong trường thấy (Đ197, việc 29).
//   'cong-khai'  — mọi gia đình trong NHÓM thấy.
//   'theo-the'   — gia đình chỉ thấy tấm có con mình được gắn thẻ.
//   'chon-nha'   — chỉ những nhà cô chọn đích danh (Đ197, việc 29).
//
// Không có dòng = 'cong-khai' = đúng cách mọi album đang có đang hiện, nên
// ngày hai chế độ mới ra đời không một album nào đổi tầm nhìn.
//
// XẾP TỪ RỘNG TỚI HẸP, VÀ THỨ TỰ ẤY CÓ NGHĨA: `doiGi` ở đường đổi chế độ so
// hai vị trí trong mảng này để biết cô đang MỞ RỘNG hay THU HẸP, rồi nói ra
// cho màn hình hỏi lại một câu. Đảo thứ tự là đảo luôn câu hỏi ấy.
const CHE_DO = ['ca-truong', 'cong-khai', 'theo-the', 'chon-nha'];
const TEN_CHE_DO = {
  'ca-truong': 'Cả trường xem được',
  'cong-khai': 'Cả nhóm lớp xem được',
  'theo-the': 'Chỉ nhà có con trong ảnh',
  'chon-nha': 'Chỉ những nhà cô chọn',
};

// MỞ RỘNG TẦM NHÌN KHÔNG BAO GIỜ ĐƯỢC NỚI LUẬT ẢNH NHÓM.
//
// Đây là câu quan trọng nhất của cả việc 29, nên nó nằm ngay đầu tệp chứ
// không nằm lẫn trong một hàm.
//
// `album_che_do` trả lời "ai MỞ ĐƯỢC album này". `db.locAnhChoNguoiXem` trả
// lời "trong album ấy, nhà này thấy được TẤM NÀO". Hai câu hỏi XẾP CHỒNG,
// không thay nhau: một nhà mở được album 'ca-truong' vẫn chỉ thấy những tấm
// mà MỌI bé trong ảnh đều có đồng ý chia sẻ.
//
// Nếu ai đó sau này thấy 'ca-truong' rồi nghĩ "cả trường xem được thì khỏi
// lọc nữa cho nhanh" — đó chính là lúc quy định ở CLAUDE.md bị vi phạm, và
// nó vi phạm trên ẢNH KHUÔN MẶT TRẺ DƯỚI 6 TUỔI. Bài canh đo đúng chuyện này.


// Bảng cặp màu gradient pastel cho ảnh minh họa bằng emoji.
const GRADIENTS = [
  ['#ff9a9e', '#fad0c4'],
  ['#a18cd1', '#fbc2eb'],
  ['#84fab0', '#8fd3f4'],
  ['#ffecd2', '#fcb69f'],
  ['#89f7fe', '#66a6ff'],
  ['#d4fc79', '#96e6a1'],
  ['#a1c4fd', '#c2e9fb'],
  ['#fccb90', '#d57eeb'],
];

const MAX_PHOTOS_PER_ALBUM = 60;

function todayStr() {
  return ngay.homNay();
}

// Dựng bản ghi ảnh từ dữ liệu trình duyệt gửi lên.
// Ưu tiên ảnh thật; không có ảnh thì quay về emoji minh họa như trước.
function buildPhoto(input, index, user) {
  const p = input || {};
  const caption = String(p.caption || '').trim().slice(0, 200);
  // VIDEO LƯU THÀNH MỘT DÒNG Y NHƯ ẢNH — và đó là cả thiết kế.
  //
  // Một đoạn video quay cả nhóm còn lộ nhiều hơn một tấm ảnh: có mặt, có
  // giọng, có tên các bé gọi nhau. Nên nó KHÔNG được có một đường đi riêng.
  //
  // Cùng bảng `album_photos`, cùng cột `file`, cùng bảng gắn thẻ bé
  // `photo_students` → nó đi qua đúng `locAnhChoNguoiXem` mà ảnh đang đi qua.
  // Không phải "cũng có kiểm tra tương tự": là CÙNG MỘT ĐƯỜNG, nên không có
  // chỗ nào để hai đường trôi khỏi nhau.
  //
  // Màn hình phân biệt ảnh với video bằng phần mở rộng của tên tệp
  // (`uploads.laVideo`), không cần thêm cột nào.
  //
  // `videoDaNen` (Đ260f): mã của video máy chủ đã nén (lib/nen-video.js) —
  // chỉ nhận mã của CHÍNH người đăng, gửi ở Album, chưa dùng, chưa quá 24 giờ.
  if (p.videoDaNen) {
    const { file } = nenVideo.dungVideo(user, p.videoDaNen, 'album'); // ném lỗi nếu mã không dùng được
    return { id: db.nextId('ph'), file, caption };
  }
  if (p.video) {
    const { file } = uploads.saveVideoDataUrl(p.video); // ném lỗi nếu không phải video
    return { id: db.nextId('ph'), file, caption };
  }
  if (p.dataUrl) {
    const { file } = uploads.saveDataUrl(p.dataUrl); // ném lỗi nếu ảnh không hợp lệ
    return { id: db.nextId('ph'), file, caption };
  }
  return {
    id: db.nextId('ph'),
    emoji: String(p.emoji || '').trim() || '📷',
    g: GRADIENTS[index % GRADIENTS.length],
    caption,
  };
}

// TẤM ẢNH ĐANG CẤT VÌ CÂU CHUYỆN ĐÃ THU HỒI (L37). Thu hồi câu chuyện thì
// Hành trình đánh dấu tấm chép về album (`hanhtrinh_album_cat`), không xoá dòng
// hay tệp; mọi đường đọc ảnh ở đây bỏ tấm ấy như thể nó không có trong album.
// Hỏi bất kể công tắc Hành trình, cùng lý do với `soAnhCauChuyen`: tắt phân hệ
// không được làm câu chuyện cô đã rút về hiện lại. Bảng chưa từng được dựng =
// không tấm nào đang cất.
//
// Trả về một vế SQL nối thêm vào câu đọc `album_photos`; `bang` là tên hoặc bí
// danh của `album_photos` trong câu ấy.
function boAnhDangCat(bang) {
  if (!db.count("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'hanhtrinh_album_cat'")) return '';
  return ` AND NOT EXISTS (SELECT 1 FROM hanhtrinh_album_cat c WHERE c.photoId = ${bang}.id)`;
}

// Ảnh của một album, theo đúng thứ tự hiển thị.
function photosOf(albumId) {
  return db.all('album_photos',
    `SELECT * FROM album_photos WHERE albumId = ?${boAnhDangCat('album_photos')} ORDER BY position, rowid`, [albumId]);
}

// Ảnh của NHIỀU album một lượt — một câu thay vì một câu mỗi album.
//
// GIỮ NGUYÊN `position, rowid`. Ảnh bìa của mỗi album chính là phần tử [0] sau
// khi lọc, nên xếp thiếu tiêu chí phụ là bìa của mọi album đổi tấm — không bài
// canh nào bắt được, nhưng cô mở ra là thấy ngay.
function photosOfNhieu(albumIds) {
  const ra = new Map();
  const sach = [...new Set((albumIds || []).filter(Boolean))];
  for (const id of sach) ra.set(id, []);
  if (!sach.length) return ra;
  const marks = sach.map(() => '?').join(',');
  for (const p of db.all('album_photos',
    `SELECT * FROM album_photos WHERE albumId IN (${marks})${boAnhDangCat('album_photos')}
      ORDER BY albumId, position, rowid`,
    sach)) {
    ra.get(p.albumId).push(p);
  }
  return ra;
}

// Xóa tệp ảnh khỏi đĩa (ảnh emoji thì không có tệp nào để xóa).
function removeFiles(photos) {
  for (const p of photos || []) {
    if (p && p.file) uploads.remove(p.file);
  }
}

// ---------------------------------------------------------------------------
// Album của lớp ĐÃ ĐÓNG
//
// Quyền xem album đi qua danh sách lớp ĐANG MỞ, nên ngay khi bấm "Chuyển năm
// học" toàn bộ album của năm cũ rơi khỏi tầm với của MỌI vai — kể cả quản trị.
// Ảnh vẫn nằm nguyên trong cơ sở dữ liệu và trên ổ đĩa, chỉ là không ai xem
// được, và cũng không ai xóa được nên ổ đĩa cứ đầy dần.
//
// Mở lại cho ba vai, và chỉ với lớp đã đóng:
//   • quản trị — để nhà trường lấy lại được ảnh cũ và dọn được ổ đĩa;
//   • cô TỪNG phụ trách nhóm đó. Lúc chuyển năm, dòng trong `class_teachers`
//     được giữ nguyên (nhóm chỉ bị đánh dấu đã đóng), nên vẫn nhận ra được là ai
//     — và nhận ra được CẢ 2–3 cô của nhóm, không riêng cô phụ trách chính;
//   • phụ huynh — nhưng CHỈ phần ảnh chụp trong đúng khoảng con còn học lớp đó.
//
// Vế cuối là điều kiện bắt buộc, không phải chi tiết làm cho đẹp: album chứa mặt
// nhiều trẻ khác. Mở cả lớp cũ thì một em chuyển đi tháng 10 vẫn xem được ảnh
// chụp tháng 12, tức gia đình đó xem được ảnh các bạn sau khi con mình đã rời
// lớp. `lib/lich-su-lop.js` giữ đúng khoảng đó.
//
// CỐ Ý KHÔNG nới `db.classIdsOf`. Hàm đó đang được 8 chỗ dùng — điểm danh, huy
// hiệu trang chủ, thông báo, khảo sát, kế hoạch, thời khóa biểu, album. Nới nó
// ra là đổi hành vi cả 8 chỗ trong một lần đẩy.
// ---------------------------------------------------------------------------
function lopDaDong(classId) {
  const lop = classId ? db.findClass(classId) : null;
  return lop && !lop.active ? lop : null;
}
// Ai còn "giữ" một nhóm ĐÃ ĐÓNG: cô từng phụ trách nhóm đó, và quản trị.
//
// QUẢN TRỊ CẤP 3 CHỈ GIỮ NHÓM CŨ CỦA CƠ SỞ MÌNH (N15).
//
// Chỗ này từng là lỗ rò nặng nhất còn sót lại sau khi vá routes/admin.js, và
// nó nặng vì ba lẽ cộng lại:
//
//   • Nội dung là ẢNH KHUÔN MẶT TRẺ — nhóm dữ liệu nhạy cảm nhất của app.
//   • Hàm này cũng quyết định quyền XOÁ (xoaDuocAlbum bên dưới), nên không chỉ
//     là đọc trộm mà là XOÁ MẤT dữ liệu của cơ sở khác.
//   • Nó chỉ mở ra với nhóm ĐÃ ĐÓNG, mà sau mỗi lần chuyển năm học thì mọi
//     nhóm của năm cũ, ở CẢ BA CƠ SỞ, đều đã đóng. Tức là hết năm đầu tiên là
//     gần như toàn bộ album của trường rơi vào diện này — lỗ rò lớn dần theo
//     thời gian, đúng kiểu không ai để ý.
//
// Đã dựng lại được trước khi vá: quản lý cơ sở 1 liệt kê, mở (4 ảnh) và XOÁ
// được album của nhóm đã đóng thuộc cơ sở 2.
function laNguoiGiuLopCu(user, lop) {
  if (!lop) return false;
  if (user.role === 'admin') {
    const pham = db.phamViCoSo(user);
    return pham === null || db.campusOfClass(lop.id) === pham;
  }
  return user.role === 'teacher' && db.isTeacherOfClass(user.id, lop.id);
}
function xemDuocAlbum(user, classId, ngayAlbum, albumId) {
  // HAI CHẾ ĐỘ CỦA GIA ĐÌNH HỎI TRƯỚC MỌI CHỐT NHÓM (Đ197 việc 29; Đ261c).
  //
  // 'chon-nha' là chế độ HẸP NHẤT: đúng những nhà cô đã chọn, không ai khác —
  // kể cả nhà có con đang học chính nhóm đó. Bản trước hỏi `canAccessClass`
  // trước, nên mọi nhà trong nhóm vẫn mở được album "Chỉ những nhà cô chọn"
  // (kiểm thử R4-B1). 'ca-truong' đứng chung chỗ cho gọn: hỏi trước hay sau
  // `canAccessClass` thì câu trả lời của nó vẫn là có.
  if (albumId && user && user.role === 'parent') {
    const cd = cheDoCua(albumId);
    // 'ca-truong': mọi gia đình trong trường. Vẫn phải qua `locAnhChoNguoiXem`
    // từng tấm ở dưới — mở album không phải mở ảnh.
    if (cd === 'ca-truong') return true;
    if (cd === 'chon-nha') {
      try {
        return !!db.first('album_nha',
          'SELECT parentId FROM album_nha WHERE albumId = ? AND parentId = ?',
          [albumId, user.id]);
      } catch (_) { return false; }
    }
  }
  if (db.canAccessClass(user, classId)) return true;
  if (laNguoiGiuLopCu(user, lopDaDong(classId))) return true;
  // Phụ huynh: chỉ ảnh chụp trong ĐÚNG khoảng con còn học lớp đó.
  //
  // Mở cả lớp cũ thì một em chuyển đi tháng 10 vẫn xem được ảnh chụp tháng 12,
  // trong khi album có mặt nhiều trẻ khác. Ngày của album là mốc so sánh.
  return lsl.xemDuocNoiDungLopCu(user, classId, ngayAlbum);
}

// Gợi ý cùng con ở nhà của một album (Đ197, việc 32). Rỗng = album cũ, ghi
// trước khi luật này ra đời — màn hình bỏ qua vế đó, không hiện ô trống.
function cungConCuaAlbum(albumId) {
  try {
    const r = db.first('album_cung_con',
      'SELECT cungConONha FROM album_cung_con WHERE albumId = ?', [albumId]);
    return r ? String(r.cungConONha || '') : '';
  } catch (_) {
    return '';
  }
}

// Những nhà đã được chọn cho một album (mã tài khoản phụ huynh).
function nhaCuaAlbum(albumId) {
  try {
    return db.all('album_nha',
      'SELECT parentId FROM album_nha WHERE albumId = ?', [albumId]).map(r => r.parentId);
  } catch (_) {
    return [];
  }
}
function xoaDuocAlbum(user, classId) {
  // Cô của nhóm đang mở — giữ nguyên đường cũ, chỉ đổi cách hỏi "có phải cô của
  // nhóm này không" từ một cột sang bảng nhiều cô.
  if (user.role === 'teacher' && db.isTeacherOfClass(user.id, classId)) return true;
  return laNguoiGiuLopCu(user, lopDaDong(classId));
}

// ---------------------------------------------------------------------------
// AI LÀM ĐƯỢC GÌ VỚI MỘT ALBUM (M1) — MA TRẬN QUYỀN NẰM Ở ĐÂY, VÀ CHỈ Ở ĐÂY.
//
// Chủ dự án chốt: góp ảnh vào album của một nhóm chỉ có cô của nhóm đó, quản
// lý cơ sở và văn phòng cơ sở của cơ sở có nhóm đó, và cấp 1 (ban giám hiệu,
// quản trị không chức vụ). Cô nhóm khác KHÔNG góp ảnh, kể cả cùng cơ sở. Phụ
// huynh không bao giờ; Marketing chỉ xem; gắn thẻ vẫn là việc của cô trong
// nhóm; quản trị không xoá hộ ảnh của người khác.
//
// Mỗi đường ghi bên dưới hỏi hàm này thay vì tự viết lại điều kiện — bốn
// đường mỗi đường một bản là bốn bản trôi khỏi nhau ở lần sửa thứ hai.
// ---------------------------------------------------------------------------

// Quản trị nào được đăng ảnh. Marketing chỉ xem; kế toán, nhân sự, bảo vệ
// không vào được vùng /api/albums (danh sách đường của chức vụ).
const CHUC_VU_DANG_ANH = [null, 'hieu-truong', 'quanly-coso', 'vanphong-coso'];
function laQuanTriDangAnh(user) {
  return !!user && user.role === 'admin' && CHUC_VU_DANG_ANH.includes(db.chucVu(user));
}
// Quản trị đăng ảnh được, và nhóm nằm trong phạm vi cơ sở của họ — nhóm đang
// mở qua `canAccessClass`, nhóm đã đóng qua đúng luật người giữ nhóm cũ.
function laQuanTriTrongPhamVi(user, classId) {
  if (!laQuanTriDangAnh(user)) return false;
  return db.canAccessClass(user, classId) || laNguoiGiuLopCu(user, lopDaDong(classId));
}

function quyenAlbum(user, album) {
  const lop = db.findClass(album.classId);
  const dangMo = !!(lop && lop.active);
  const chiXem = db.chucVu(user) === 'marketing';
  const coNhom = user.role === 'teacher' && db.isTeacherOfClass(user.id, album.classId);
  const quanTri = laQuanTriTrongPhamVi(user, album.classId);
  // Thêm ảnh nếu nhóm còn mở. Tách riêng để đường thêm ảnh trả 400 "nhóm đã
  // đóng" cho người có quyền, và 403 cho người không có quyền gì.
  const themAnhNeuMo = !chiXem && (coNhom || quanTri);
  return {
    xem: xemDuocAlbum(user, album.classId, album.date, album.id),
    themAnh: dangMo && themAnhNeuMo,
    themAnhNeuMo,
    ganThe: coNhom,
    datCheDo: !chiXem && (coNhom || (laQuanTriDangAnh(user) && db.canAccessClass(user, album.classId))),
    // Quản trị xoá album MÌNH TẠO chỉ khi trong đó toàn ảnh của chính mình:
    // xoá album là xoá luôn ảnh cô đã đăng vào, mà quản trị không xoá hộ ảnh
    // của người khác (đúng luật xoá từng tấm ở `quyenXoaAnh`).
    xoaAlbum: !chiXem && (xoaDuocAlbum(user, album.classId)
      || (quanTri && album.createdBy === user.id && chiCoAnhCuaMinh(album.id, user.id))),
  };
}

// Xoá một tấm: cô của nhóm xoá mọi tấm; quản trị trong phạm vi xoá tấm chính
// mình đăng. Ảnh cũ không có dòng người đăng thì chỉ cô của nhóm — đúng như
// trước.
function quyenXoaAnh(user, album) {
  if (db.chucVu(user) === 'marketing') return { tatCa: false, cuaMinh: false };
  if (user.role === 'teacher' && db.isTeacherOfClass(user.id, album.classId)) {
    return { tatCa: true, cuaMinh: true };
  }
  return {
    tatCa: false,
    cuaMinh: laQuanTriTrongPhamVi(user, album.classId),
  };
}
function xoaAnhDuoc(user, album, photoId) {
  const q = quyenXoaAnh(user, album);
  if (q.tatCa || !q.cuaMinh) return q.tatCa;
  const nd = db.first('album_anh_nguoi_dang',
    'SELECT userId FROM album_anh_nguoi_dang WHERE photoId = ?', [photoId]);
  return !!nd && nd.userId === user.id;
}
// Mọi tấm trong album đều do chính người này đăng (album rỗng cũng tính là
// đúng). Tấm không có dòng người đăng — ảnh cũ, ảnh lưu từ câu chuyện — không
// tính là của ai cả, nên chặn.
function chiCoAnhCuaMinh(albumId, userId) {
  return db.count(
    `SELECT COUNT(*) FROM album_photos p
      WHERE p.albumId = ?
        AND NOT EXISTS (SELECT 1 FROM album_anh_nguoi_dang n WHERE n.photoId = p.id AND n.userId = ?)`,
    [albumId, userId]) === 0;
}
// { photoId → userId } của một album, một lượt.
function nguoiDangCuaAlbum(albumId) {
  return new Map(db.all('album_anh_nguoi_dang',
    `SELECT n.photoId, n.userId FROM album_anh_nguoi_dang n
       JOIN album_photos p ON p.id = n.photoId WHERE p.albumId = ?`, [albumId])
    .map(r => [r.photoId, r.userId]));
}

// Những nhóm người này tạo được album: cô — nhóm mình; quản trị đăng ảnh —
// các nhóm đang mở trong phạm vi cơ sở. Marketing và phụ huynh: không nhóm nào.
function nhomTaoDuoc(user) {
  if (!user || db.chucVu(user) === 'marketing') return [];
  if (user.role === 'teacher') return db.classIdsOfTeacher(user.id);
  if (laQuanTriDangAnh(user)) return db.classIdsOf(user);
  return [];
}

// Tin báo gia đình gọi người đăng thế nào: quản trị đăng thì là "Nhà trường".
function nguoiDangGoi(user) {
  return user && user.role === 'admin' ? 'Nhà trường' : 'Cô';
}

function ghiNguoiDang(photoIds, userId) {
  const luc = new Date().toISOString();
  for (const id of photoIds) {
    db.insert('album_anh_nguoi_dang', { photoId: id, userId, dangLuc: luc });
  }
}

// Ghép danh sách bé được gắn thẻ vào một tấm ảnh.
//
// Chỉ cô và quản trị nhận được danh sách này. Với phụ huynh, "trong ảnh còn có
// bé nào" không phải việc của họ — biết tên và mã của con nhà khác trong một
// tấm ảnh là chính thứ mà đồng ý chia sẻ đang bảo vệ.
//
// Tên bé và việc gia đình bé có đồng ý chia sẻ ảnh hay không chỉ trả cho người
// GẮN THẺ được (`dayDu`). Văn phòng, ban giám hiệu hay Marketing mở album ra
// không được biết nhà nào đã từ chối — họ chỉ cần biết tấm ảnh đã có bé được
// gắn hay chưa.
//
// `tra` là bảng tra dựng MỘT LƯỢT cho cả album (Đ261f): { the: photoId → [bé],
// be: id → { id, name }, dongY: id → đồng ý }. Bản cũ hỏi ba câu cho mỗi tấm
// và mỗi bé: một album 30 tấm của cô tốn 320 câu.
function ganThemDanhSachBe(anh, user, dayDu, tra) {
  if (!user || user.role === 'parent') return anh;
  const ids = tra.the.get(anh.id) || [];
  return {
    ...anh,
    beTrongAnh: ids.map(id => {
      if (!dayDu) return { id };
      const b = tra.be.get(id);
      return b ? { id: b.id, name: b.name, dongYChiaSe: tra.dongY.get(b.id).chiaSeGiaDinh } : null;
    }).filter(Boolean),
  };
}
function traBeTrongAlbum(the) {
  const ids = [...new Set([...the.values()].flat())];
  const be = new Map();
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400);
    for (const b of db.all('students',
      `SELECT id, name FROM students WHERE id IN (${lo.map(() => '?').join(',')})`, lo)) be.set(b.id, b);
  }
  return { the, be, dongY: db.dongYCuaCacBe(ids) };
}

// Lời nhắc cho PHỤ HUYNH khi có ảnh đang chờ cô gắn thẻ.
//
// Không có dòng này thì phụ huynh mở album ra thấy trống trơn và kết luận app
// hỏng — hoặc tệ hơn, kết luận cô không chụp ảnh con mình. Nói thật lý do vừa
// đúng, vừa giữ được lòng tin, vừa là cách phụ huynh nhắc cô nhanh nhất.
//
// KHÔNG nói nhà nào từ chối. Đó là chuyện riêng của gia đình đó.
//
// "Nhắn cô" CHỈ cho ảnh CHƯA gắn thẻ (Đ289): ảnh đã gắn thẻ mà vẫn ẩn là vì có
// bé khác trong ảnh chưa được đồng ý — cô gắn lại cũng không làm nó hiện, và
// xui gia đình hỏi cô là bắt cô giải thích chuyện riêng của một nhà khác.
function nhacChoPhuHuynh(tatCaAnh, anhXemDuoc, classId, the) {
  const thay = new Set((anhXemDuoc || []).map(a => a.id));
  const an = (tatCaAnh || []).filter(a => !thay.has(a.id));
  // Phải hỏi bản TỪNG HỌC — cùng bản mà bộ lọc ảnh đang dùng. Hỏi bản chỉ nhìn
  // hiện tại thì sau chuyển năm học, ảnh của album năm cũ vẫn bị ẩn (bộ lọc
  // nhớ lời từ chối của bé đã rời nhóm) nhưng lời giải thích thì im bặt —
  // phụ huynh thấy album vơi đi mà không một dòng nói vì sao.
  if (!an.length || !db.coBeTuChoiChiaSeTungHoc(classId)) return {};
  const chuaGan = an.filter(a => !(the.get(a.id) || []).length).length;
  const daGan = an.length - chuaGan;
  const loi = [];
  if (chuaGan) {
    loi.push(`Album này còn ${chuaGan} ảnh chưa hiện với gia đình. `
      + 'Trong nhóm có bé mà gia đình chưa đồng ý chia sẻ ảnh, nên cô cần đánh dấu '
      + 'bé nào có trong từng tấm trước khi ảnh hiện ra. Gia đình nhắn cô một câu là được ạ.');
  }
  if (daGan) {
    loi.push(`${chuaGan ? 'Ngoài ra còn' : 'Album này còn'} ${daGan} ảnh có bé khác trong ảnh, `
      + 'nên nhà trường chưa chia sẻ được với gia đình.');
  }
  return { nhacChoPhuHuynh: loi.join(' ') };
}

// Số ảnh của album là bản chép câu chuyện Hành trình — chú thích là câu chuyện
// cô kể riêng cho nhà MỘT bé (lớp 3). Hỏi bất kể công tắc Hành trình: tắt phân
// hệ không làm những tấm ấy rời album. Bảng chưa từng được dựng = chưa có tấm nào.
function soAnhCauChuyen(albumId) {
  if (!db.count("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'hanhtrinh_album'")) return 0;
  return db.count(`SELECT COUNT(*) FROM hanhtrinh_album h
                     JOIN album_photos p ON p.id = h.photoId
                    WHERE p.albumId = ?`, [albumId]);
}

// Tấm nào của album là bản chép câu chuyện Hành trình (U22) — cùng sổ, cùng
// luật như `soAnhCauChuyen`. Thẻ bé của tấm ấy quyết định nhà nào đọc được câu
// chuyện, nên Album không gắn lại thẻ cho nó: đổi bé là việc của "Ghi nhầm bé"
// ở Hành trình, nơi tấm ảnh và câu chuyện đi theo nhau.
function anhCauChuyenCuaAlbum(albumId) {
  if (!db.count("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'hanhtrinh_album'")) return new Set();
  return new Set(db.all('hanhtrinh_album', `SELECT h.photoId FROM hanhtrinh_album h
                                              JOIN album_photos p ON p.id = h.photoId
                                             WHERE p.albumId = ?`, [albumId]).map(r => r.photoId));
}
const LOI_GAN_LAI_ANH_CAU_CHUYEN = 'Ảnh này đi kèm câu chuyện của một bé. '
  + "Muốn đổi bé, cô dùng 'Ghi nhầm bé' ở Hành trình nhé.";

// "2 ảnh, 1 video" — lời nhắc không gọi video là ảnh (Đ262a).
function demLoai(photos) {
  const video = (photos || []).filter(p => p && p.file && uploads.laVideo(p.file)).length;
  const anh = (photos || []).length - video;
  return [anh || !video ? `${anh} ảnh` : '', video ? `${video} video` : ''].filter(Boolean).join(', ');
}

// Lời nhắc NGAY LÚC ĐĂNG (tạo album và thêm ảnh), ở nhóm có gia đình đã rút
// đồng ý chia sẻ ảnh. Tấm vừa đăng chưa gắn tên bé nào nên chưa hiện với nhà
// nào, và cũng không nhà nào được báo (`baoNhomAlbum`) — cô phải biết điều đó
// ngay, không phải đợi gia đình hỏi "sao báo có video mà mở ra không thấy"
// (phiếu thử 27/11, T5). KHÔNG nói nhà nào rút.
function nhacVuaDang(built, classId, ganTheDuoc) {
  if (!built.length || !db.coBeTuChoiChiaSe(classId)) return {};
  const dau = `Nhóm này có gia đình chưa đồng ý chia sẻ ảnh của con với các nhà khác, nên ${demLoai(built)} `
    + 'chưa gắn tên bé sẽ chỉ hiện với gia đình của bé được gắn tên';
  return {
    nhacGanThe: {
      soAnhTamAn: built.length,
      loiNhac: ganTheDuoc
        ? `${dau}. Cô bấm "Gắn thẻ" trên từng tấm để gắn tên bé là gia đình xem được ngay — làm bây giờ là `
          + 'nhanh nhất, vì cô còn nhớ trong ảnh là bé nào.'
        : `${dau}, sau khi cô phụ trách nhóm gắn thẻ tên bé vào từng tấm.`,
    },
  };
}

// Lời nhắc cho cô: nhóm này có gia đình nói không, và còn bao nhiêu ảnh chưa
// gắn thẻ đang tạm ẩn với các gia đình khác.
//
// Trả về object rỗng khi không có gì phải nhắc, để màn hình cũ không đổi một
// chữ nào ở trường hợp thường gặp nhất.
// `the`: photoId → [bé], đã tra một lượt cho cả album.
function nhacGanThe(tatCaAnh, classId, the) {
  if (!db.coBeTuChoiChiaSe(classId)) return {};
  const chuaGan = (tatCaAnh || []).filter(a => !(the.get(a.id) || []).length);
  if (!chuaGan.length) return {};
  return {
    nhacGanThe: {
      soAnhTamAn: chuaGan.length,
      loiNhac: `Nhóm này có gia đình chưa đồng ý cho ảnh của con hiện với các nhà khác. `
        + `${demLoai(chuaGan)} chưa gắn thẻ bé nên đang tạm ẩn với gia đình khác. `
        + `Cô gắn thẻ bé vào ảnh là ảnh hiện lại ngay với những nhà được phép xem.`,
    },
  };
}

// ---------------------------------------------------------------------------
// Chế độ album và bộ lọc THEO THẺ (Đ144)
// ---------------------------------------------------------------------------
function cheDoCua(albumId) {
  const r = db.first('album_che_do', 'SELECT cheDo FROM album_che_do WHERE albumId = ?', [albumId]);
  return r && CHE_DO.includes(r.cheDo) ? r.cheDo : 'cong-khai';
}
function cheDoCuaNhieu(albumIds) {
  const ra = new Map();
  const sach = [...new Set((albumIds || []).filter(Boolean))];
  for (const id of sach) ra.set(id, 'cong-khai');
  if (!sach.length) return ra;
  const marks = sach.map(() => '?').join(',');
  for (const r of db.all('album_che_do', `SELECT albumId, cheDo FROM album_che_do WHERE albumId IN (${marks})`, sach)) {
    if (CHE_DO.includes(r.cheDo)) ra.set(r.albumId, r.cheDo);
  }
  return ra;
}
function ghiCheDo(albumId, cheDo) {
  db.run(`INSERT INTO album_che_do (albumId, cheDo, ghiLuc) VALUES (?, ?, ?)
          ON CONFLICT(albumId) DO UPDATE SET cheDo = excluded.cheDo, ghiLuc = excluded.ghiLuc`,
  [albumId, cheDo, new Date().toISOString()]);
}

// Album THEO THẺ với gia đình: giữ lại đúng những tấm có con mình được gắn.
// Chạy SAU luật đồng ý chia sẻ, không thay nó — một tấm có con mình và một bé
// khác chưa đồng ý thì vẫn ẩn như trước. Cô và văn phòng thấy hết.
//
// `beTrongAnh` được truyền vào (đã tra theo lô) để đường liệt kê không tra một
// câu cho mỗi tấm ảnh — đúng bài học của Đ98.
function locTheoThe(photos, user, cheDo, beTrongAnh) {
  if (!user || user.role !== 'parent' || cheDo !== 'theo-the') return photos || [];
  const conMinh = new Set(db.studentIdsCuaPhuHuynh(user.id));
  return (photos || []).filter(p => (beTrongAnh.get(p.id) || []).some(id => conMinh.has(id)));
}

// Báo gia đình từng bé vừa được gắn thẻ — MỘT tin mỗi bé mỗi album mỗi ngày,
// không phải một tin cho mỗi tấm ảnh cô gắn (gắn 30 tấm là 30 lần rung máy).
//
// CHỈ BÁO KHI NHÀ ẤY THẤY ĐƯỢC ÍT NHẤT MỘT TRONG CÁC TẤM VỪA GẮN (Đ261c, R4-B4).
// Tấm có bé khác chưa đồng ý chia sẻ thì ẩn với nhà này; báo "Có ảnh mới của
// con" rồi mở album ra không thấy tấm nào là app tự nói sai. Hỏi ĐÚNG ba chốt
// của đường xem: mở được album, luật ảnh nhóm, và chế độ theo thẻ.
function nhaThayAnh(album, be, photoIds) {
  const anh = db.all('album_photos',
    `SELECT * FROM album_photos WHERE albumId = ? AND id IN (${photoIds.map(() => '?').join(',')})${boAnhDangCat('album_photos')}`,
    [album.id, ...photoIds]);
  if (!anh.length) return false;
  const cheDo = cheDoCua(album.id);
  return (be.parentIds || []).map(id => db.findUser(id)).some((u) => {
    if (!u || u.role !== 'parent' || !xemDuocAlbum(u, album.classId, album.date, album.id)) return false;
    const thay = locAnhChoNguoiXem(anh, u, album.classId);
    return locTheoThe(thay, u, cheDo, db.beTrongCacAnh(thay.map(x => x.id))).length > 0;
  });
}
function baoBeDuocGanThe(album, studentIds, nguoiTao, photoIds) {
  try {
    const hash = `#/albums/${album.id}`;
    const [tuUtc, denUtc] = ngay.khoangUtcCuaNgay(ngay.homNay());
    for (const id of studentIds || []) {
      const be = db.findStudent(id);
      if (!be) continue;
      if (!nhaThayAnh(album, be, photoIds || [])) continue;
      const daBao = db.first('thongbao_be',
        'SELECT id FROM thongbao_be WHERE studentId = ? AND hash = ? AND taoLuc >= ? AND taoLuc < ?',
        [be.id, hash, tuUtc, denUtc]);
      if (daBao) continue;
      tbb.gui({
        studentId: be.id, loai: 'album',
        tieuDe: `Có ảnh mới của ${be.name} trong album "${album.title}"`,
        noiDung: 'Cô vừa gắn thẻ con vào ảnh. Mở Album ảnh để xem.',
        hash, nguoiTao,
      });
    }
  } catch (_) { /* việc phụ */ }
}

// Album CÔNG KHAI: báo cả nhóm khi có album mới hay có thêm ảnh. `guiChoNhom`
// tự chống lặp cùng tiêu đề trong ngày, nên cô tải ba lô ảnh cũng chỉ một tin.
//
// CHỈ BÁO KHI CÓ NHÀ XEM ĐƯỢC ÍT NHẤT MỘT TẤM VỪA ĐĂNG (Đ262a, phiếu thử 27/11
// T5) — cùng luật với tin gắn thẻ (`nhaThayAnh`, Đ261c). Nhóm có bé đã rút
// đồng ý thì tấm chưa gắn tên ẩn với mọi nhà; báo "Album mới" rồi mở ra không
// thấy gì là app tự nói sai. Nhà nào được gắn tên sau đó thì `baoBeDuocGanThe`
// báo riêng nhà ấy.
function baoNhomAlbum(album, tieuDe, noiDung, nguoiTao, photoIds) {
  try {
    if (!coNhaXemDuoc(album, photoIds)) return;
    // Mở thẳng ĐÚNG ALBUM ấy, không phải danh sách album (Đ194) — gia đình
    // nhận tin "có ảnh mới" mà phải tự dò lại trong danh sách thì tiếng chuông
    // ấy chỉ làm phiền.
    tb.guiChoNhom([album.classId], {
      title: tieuDe, body: noiDung, category: 'Nhóm lớp', createdBy: nguoiTao,
      hash: `#/albums/${album.id}`,
    });
  } catch (_) { /* việc phụ */ }
}

// Có nhà nào trong nhóm xem được ít nhất một tấm trong `photoIds` không.
//
// Tấm vừa tải lên (tạo album, thêm ảnh) chưa gắn tên bé nào, nên câu trả lời
// là TẤT CẢ hoặc KHÔNG AI: nhóm không ai rút đồng ý thì mọi nhà xem được (trả
// lời ngay, không tra từng nhà — trường hợp thường gặp nhất), nhóm có bé đã rút
// thì không nhà nào. Ngày nào tấm được gắn tên ngay lúc tải lên thì "một phần
// số nhà" mới xảy ra — khi đó phải gửi riêng đúng các nhà ấy (`nguoiNhan`),
// không gửi cả nhóm.
function coNhaXemDuoc(album, photoIds) {
  const ids = (photoIds || []).filter(Boolean);
  if (!ids.length) return false;
  const the = db.beTrongCacAnh(ids);
  if (!ids.some(id => (the.get(id) || []).length) && !db.coBeTuChoiChiaSeTungHoc(album.classId)) return true;
  return db.all('students', 'SELECT id FROM students WHERE classId = ? AND active = 1', [album.classId])
    .some((r) => {
      const be = db.findStudent(r.id);
      return !!be && nhaThayAnh(album, be, ids);
    });
}

// LỌC ẢNH — THÊM MỘT NẤC CHO CHỨC VỤ MARKETING.
//
// Luật ảnh nhóm (`db.locAnhChoNguoiXem`) trả lời câu hỏi "gia đình này có được
// nhìn tấm ảnh này không". Marketing hỏi một câu khác hẳn: "tấm ảnh này có được
// mang ra ngoài trường không". Giấy đồng ý của trường tách riêng hai ô, và ô
// truyền thông MẶC ĐỊNH KHÔNG TÍCH — nên câu trả lời cũng phải khác.
//
// Ba đường đọc ảnh ở dưới đều gọi hàm này thay vì gọi thẳng `db.locAnhChoNguoiXem`,
// kể cả đường trả về đúng các byte của tấm ảnh. Lọc thiếu ở đường đó thì hai
// đường kia chỉ là giấu biểu tượng đi.
function locAnhChoNguoiXem(photos, user, classId) {
  const thay = db.locAnhChoNguoiXem(photos, user, classId);
  if (db.chucVu(user) !== 'marketing') return thay;
  return db.locAnhChoTruyenThong(thay);
}

// BẢN LÔ CỦA CHÍNH HÀM TRÊN — dùng cho ĐƯỜNG LIỆT KÊ, nơi có nhiều album một
// lượt. Vẫn phải áp `locAnhChoTruyenThong` cho chức vụ Marketing: quên vế đó là
// mở lại đúng cái lỗ mà lớp bọc này sinh ra để bịt.
//
// `nhom` là { classId → [ảnh] }, trả về cùng hình dạng.
function locAnhChoNguoiXemNhieuNhom(nhom, user) {
  const thay = db.locAnhChoNguoiXemNhieuNhom(nhom, user);
  if (db.chucVu(user) !== 'marketing') return thay;
  const ra = {};
  // Bản LÔ, không phải bản từng dòng: Marketing thấy album TOÀN TRƯỜNG, mà
  // `locAnhChoTruyenThong` hỏi hai câu cho mỗi ảnh + một câu cho mỗi bé —
  // đúng cái N+1 mà Đ98 vừa dọn ở tầng dưới, tái sinh ngay tầng trên.
  for (const k of Object.keys(thay)) ra[k] = db.locAnhChoTruyenThongNhieuAnh(thay[k]);
  return ra;
}

// Marketing CHỈ ĐỌC ảnh. Đăng ảnh vào album của một nhóm là việc của nhà
// trường — người biết hôm đó có bé nào vắng, bé nào gia đình vừa rút đồng ý.
// Xoá thì càng không: ảnh xoá rồi không lấy lại được, mà đây là kỷ niệm của
// gia đình.
//
// GẮN Ở MỌI ĐƯỜNG GHI. Trước M1, thêm ảnh và xoá một tấm chỉ dành cho cô của
// nhóm nên chốt này chỉ cần ở hai đường. Nay văn phòng, ban giám hiệu, quản lý
// cơ sở cũng đăng và xoá ảnh của mình, nên một tài khoản quản trị đi tới được
// mọi đường ghi — và Marketing cũng là tài khoản quản trị. `quyenAlbum` đã loại
// Marketing; chốt này đứng trước để câu trả lời nói đúng lý do.
function chanNeuChiXemAnh(req, res) {
  if (db.chucVu(req.user) !== 'marketing') return false;
  res.status(403).json({
    error: 'Tài khoản Marketing chỉ xem ảnh, không đăng và không xoá ảnh của nhóm. '
      + 'Xin nhờ cô phụ trách nhóm hoặc văn phòng.',
  });
  return true;
}

// Mỗi lượt trả về bao nhiêu album, và trần cho lượt hỏi tự đặt số.
const MOI_TRANG = 60;
const TRANG_TOI_DA = 200;

module.exports = (app) => {
  // Gửi video gốc từng phần để máy chủ nén (Đ260f). Nằm trong vùng
  // '/api/albums' nên tắt Album là các đường này bị chặn theo. Marketing chỉ
  // xem ảnh, nên cũng không gửi video lên được.
  nenVideo.ganDuong(app, '/api/albums/video', { vung: 'album', chan: chanNeuChiXemAnh });

  // Danh sách album các lớp liên quan, mới nhất trước (không kèm toàn bộ ảnh).
  app.get('/api/albums', (req, res) => {
    const classIds = db.classIdsOf(req.user);

    // Lớp đã đóng chỉ hiện khi được HỎI, để danh sách mặc định không đổi một chữ
    // nào so với trước: phụ huynh và giáo viên đang dạy vẫn thấy đúng những gì
    // họ vẫn thấy.
    const keCaLopCu = String(req.query.keCaLopCu || '') === '1';
    const lopCu = keCaLopCu
      ? db.all('classes', 'SELECT * FROM classes WHERE active = 0')
        .filter(c => laNguoiGiuLopCu(req.user, c))
        .map(c => c.id)
      : [];

    // Khoảng con từng học ở các lớp đã đóng — chỉ dùng cho phụ huynh.
    const khoangCu = keCaLopCu ? lsl.lopCuCuaPhuHuynh(req.user) : [];

    // ALBUM MỞ RA NGOÀI NHÓM (Đ197, việc 29).
    //
    // Câu truy vấn dưới lấy theo NHÓM của người này. Album 'ca-truong' hay
    // 'chon-nha' của một nhóm khác thì không lọt vào đó, nên phải gom mã của
    // chúng riêng rồi nối vào — nếu không thì đổi chế độ xong mà gia đình vẫn
    // không thấy gì, và không có gì trên màn hình nói vì sao.
    //
    // CHỈ HỎI VỚI GIA ĐÌNH. Cô và văn phòng đã đi qua `classIdsOf`/`phamViCoSo`
    // và không cần nhánh này; hỏi cho họ nữa là hai lượt truy vấn vô ích mỗi
    // lần mở màn Album.
    //
    // Hai bảng này đều nhỏ và có chỉ mục (`album_che_do` khoá chính theo
    // album, `album_nha` có chỉ mục theo nhà), nên đây là hai lượt đọc rẻ, cố
    // định — không phải một lượt cho mỗi album.
    //
    // 'chon-nha' còn là chế độ THU HẸP: nhà trong nhóm mà cô không chọn thì
    // album ấy không được lọt vào danh sách qua đường nhóm (R4-B1), nên gom
    // luôn mã mọi album 'chon-nha' — bảng nhỏ, một lượt đọc.
    let caTruong = [];
    let nhaChon = [];
    let chonNha = [];
    if (req.user.role === 'parent') {
      try {
        caTruong = db.all('album_che_do',
          "SELECT albumId FROM album_che_do WHERE cheDo = 'ca-truong'").map(r => r.albumId);
        nhaChon = db.all('album_nha',
          'SELECT albumId FROM album_nha WHERE parentId = ?', [req.user.id]).map(r => r.albumId);
        chonNha = db.all('album_che_do',
          "SELECT albumId FROM album_che_do WHERE cheDo = 'chon-nha'").map(r => r.albumId);
      } catch (_) { caTruong = []; nhaChon = []; chonNha = []; }
    }
    const moThem = new Set([...caTruong, ...nhaChon].filter(Boolean));
    const nhaChonSet = new Set(nhaChon);
    const chonNhaSet = new Set(chonNha);

    const tatCa = [...new Set([...classIds, ...lopCu, ...khoangCu.map(k => k.classId)])];
    if (!tatCa.length && !moThem.size) return res.json([]);
    const marks = tatCa.map(() => '?').join(',');

    // CÙNG LUẬT VỚI `xemDuocAlbum`, NHƯNG TÍNH SẴN MỘT LẦN CHO CẢ DANH SÁCH.
    //
    // `xemDuocAlbum` hỏi `canAccessClass` — mà hàm đó chạy `classIdsOf` MỖI
    // LẦN gọi — cho TỪNG album, TRƯỚC khi cắt trang. Toàn bộ album của vài năm
    // học nhân với một lượt truy vấn quyền mỗi dòng là đúng hình dạng N+1 mà
    // Đ98 vừa dọn ở tầng ảnh. Ba nguồn quyền dưới đây đã nằm sẵn trong tay
    // (classIds, lopCu, khoangCu) — chỉ việc tra tập, không hỏi lại ai.
    const nhomDangMo = new Set(classIds);
    const lopCuSet = new Set(lopCu);
    const khoangTheoLop = new Map();
    for (const k of khoangCu) {
      if (!khoangTheoLop.has(k.classId)) khoangTheoLop.set(k.classId, []);
      khoangTheoLop.get(k.classId).push(k);
    }
    // 'chon-nha' với gia đình: CHỈ danh sách nhà được chọn, như `xemDuocAlbum`.
    const xemNhanh = (a) => {
      if (chonNhaSet.has(a.id)) return nhaChonSet.has(a.id);
      return moThem.has(a.id) || nhomDangMo.has(a.classId) || lopCuSet.has(a.classId)
        || (khoangTheoLop.get(a.classId) || [])
          .some(k => !a.date || (String(a.date) >= k.tu && String(a.date) <= k.den));
    };

    const markMo = [...moThem].map(() => '?').join(',');
    const daLocTheoKhoang = db.all('albums',
      `SELECT * FROM albums WHERE ${tatCa.length ? `classId IN (${marks})` : '0'}
         ${moThem.size ? `OR id IN (${markMo})` : ''}
       ORDER BY date DESC, rowid DESC`, [...tatCa, ...moThem])
      // Lọc lại lần nữa theo khoảng: câu truy vấn trên lấy theo LỚP, còn phụ
      // huynh chỉ được xem phần ảnh chụp trong đúng khoảng con còn ở lớp đó.
      .filter(xemNhanh);

    // CẮT CỬA SỔ TRƯỚC KHI ĐỘNG TỚI ẢNH.
    //
    // Câu trên là MỘT câu, chạy trên bảng `albums` — bảng nhỏ, có chỉ mục, và
    // một năm học của cả trường cũng chỉ vài trăm dòng. Phần đắt nằm ở dưới:
    // mỗi album kéo theo ảnh của nó, mỗi ảnh kéo theo thẻ bé, mỗi bé kéo theo
    // giấy đồng ý. Đ98 gom ba tầng ấy lại thành tra theo lô, nhưng khối lượng
    // vẫn lớn dần theo số năm nhà trường dùng app, và không có gì chặn.
    //
    // Nên cắt ở ĐÂY — sau khi lọc quyền, trước khi hỏi ảnh. Cắt sau khi lọc
    // thì số dòng trả về là số dòng người này THẬT SỰ xem được, nên màn hình
    // suy ra "còn nữa hay hết" chỉ bằng cách đếm: nhận đủ `soLuong` thì còn,
    // nhận ít hơn thì hết. Cắt trước khi lọc là con số ấy nói dối.
    //
    // Câu trả lời vẫn là một MẢNG như cũ, không đổi hình dạng: điện thoại đang
    // giữ bản app cũ trong bộ nhớ đệm vẫn chạy y như trước, chỉ là danh sách
    // dừng ở trang đầu.
    const bo = Math.max(0, Math.floor(Number(req.query.bo) || 0));
    const soLuong = Math.min(TRANG_TOI_DA,
      Math.max(1, Math.floor(Number(req.query.soLuong) || MOI_TRANG)));
    const albums = daLocTheoKhoang.slice(bo, bo + soLuong);

    // MỘT LƯỢT TRA CHO CẢ DANH SÁCH, thay vì một lượt cho mỗi album rồi một
    // lượt cho mỗi tấm ảnh rồi một lượt cho mỗi bé được gắn thẻ. Đo trên dữ
    // liệu quy mô một năm học, đường này từng tốn 8.218 câu truy vấn.
    const anhTheoAlbum = photosOfNhieu(albums.map(a => a.id));
    const theoNhom = {};
    for (const a of albums) {
      (theoNhom[a.classId] = theoNhom[a.classId] || []).push(...(anhTheoAlbum.get(a.id) || []));
    }
    const daLoc = locAnhChoNguoiXemNhieuNhom(theoNhom, req.user);
    const xemDuocTheoAlbum = new Map();
    for (const c of Object.keys(daLoc)) {
      const cho = new Set((daLoc[c] || []).map(x => x.id));
      for (const a of albums) {
        if (a.classId !== c) continue;
        xemDuocTheoAlbum.set(a.id, (anhTheoAlbum.get(a.id) || []).filter(x => cho.has(x.id)));
      }
    }
    // Album THEO THẺ (Đ144): gia đình chỉ giữ tấm có con mình. Tra thẻ một
    // lượt cho cả trang, không tra từng tấm.
    const cheDoTheoAlbum = cheDoCuaNhieu(albums.map(a => a.id));
    if (req.user.role === 'parent' && [...cheDoTheoAlbum.values()].some(x => x === 'theo-the')) {
      const idsTheoThe = albums.filter(a => cheDoTheoAlbum.get(a.id) === 'theo-the')
        .flatMap(a => (xemDuocTheoAlbum.get(a.id) || []).map(x => x.id));
      const theBe = db.beTrongCacAnh(idsTheoThe);
      for (const a of albums) {
        if (cheDoTheoAlbum.get(a.id) !== 'theo-the') continue;
        xemDuocTheoAlbum.set(a.id, locTheoThe(xemDuocTheoAlbum.get(a.id) || [], req.user, 'theo-the', theBe));
      }
    }

    // Một lượt tra lớp cho mỗi NHÓM khác nhau, không phải mỗi album.
    const lopTheoId = new Map();
    for (const a of albums) {
      if (!lopTheoId.has(a.classId)) lopTheoId.set(a.classId, db.findClass(a.classId));
    }
    const list = albums.map(a => {
      const cls = lopTheoId.get(a.classId);
      return {
        ...a,
        className: cls ? cls.name : '',
        // Để giao diện tách được "album năm nay" và "album các năm trước".
        //
        // Hai cờ khác nhau: `lopDaDong` là LỚP đã đóng (sau khi chuyển năm),
        // còn `lopCuCuaCon` là con đã RỜI lớp đó — kể cả khi lớp vẫn đang mở,
        // ví dụ em chuyển lớp giữa năm. Với phụ huynh thì cờ thứ hai mới đúng
        // là thứ cần tách ra.
        lopDaDong: !!(cls && !cls.active),
        // Cùng câu hỏi `canAccessClass` nhưng tra tập đã tính sẵn ở trên.
        lopCuCuaCon: !nhomDangMo.has(a.classId),
        namHoc: cls ? cls.year || '' : '',
        cheDo: cheDoTheoAlbum.get(a.id) || 'cong-khai',
        // Ảnh bìa cũng là một tấm ảnh, nên cũng phải qua lọc — nếu không thì
        // ảnh bị ẩn bên trong vẫn hiện ngay ngoài danh sách, to bằng nửa màn
        // hình. Và số đếm phải là số ảnh NGƯỜI NÀY xem được, không phải tổng.
        ...(() => {
          const xemDuoc = xemDuocTheoAlbum.get(a.id) || [];
          const cover = xemDuoc[0] || null;
          return {
            photoCount: xemDuoc.length,
            // Trong số ấy bao nhiêu là video — thẻ album ghi "2 ảnh, 1 video"
            // thay vì gọi video là ảnh (R4-B6).
            videoCount: xemDuoc.filter(x => uploads.laVideo(x.file)).length,
            cover: cover && uploads.biaCua(cover.file) ? { ...cover, coBia: true } : cover,
          };
        })(),
      };
    });
    // Album theo thẻ mà nhà này chưa có tấm nào thì KHÔNG hiện trong danh sách
    // của gia đình: đó là album của nhà khác. Cô và văn phòng vẫn thấy đủ.
    res.json(req.user.role === 'parent'
      ? list.filter(a => a.cheDo !== 'theo-the' || a.photoCount > 0)
      : list);
  });

  // Người này tạo được album cho những nhóm nào — màn hình dựng nút "Tạo album"
  // và ô chọn nhóm từ đây. Đăng ký TRƯỚC `/api/albums/:id`, nếu không thì
  // "tao-duoc" bị hiểu là mã một album.
  app.get('/api/albums/tao-duoc', (req, res) => {
    const nhom = nhomTaoDuoc(req.user)
      .map(id => db.findClass(id))
      .filter(Boolean)
      .map(c => ({ id: c.id, name: c.name }));
    res.json({ taoDuoc: nhom.length > 0, nhom });
  });

  // Chi tiết đầy đủ một album.
  app.get('/api/albums/:id', (req, res) => {
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    const quyen = quyenAlbum(req.user, album);
    if (!quyen.xem) {
      return res.status(403).json({ error: 'Không có quyền xem album này' });
    }
    // LỌC Ở TẦNG DỮ LIỆU. Phụ huynh chỉ nhận về những ảnh mình được xem —
    // không phải nhận hết rồi giao diện che bớt.
    const tatCaAnh = photosOf(album.id);
    const cheDo = cheDoCua(album.id);
    // Thẻ bé của cả album tra MỘT LƯỢT, và luật đồng ý chạy bản lô (Đ261f).
    // Bản từng tấm hỏi một câu cho mỗi ảnh và một câu cho mỗi bé được gắn.
    const the = db.beTrongCacAnh(tatCaAnh.map(x => x.id));
    const quaDongY = locAnhChoNguoiXemNhieuNhom({ [album.classId]: tatCaAnh }, req.user)[album.classId] || [];
    // Tấm nào người này xoá được — màn hình chỉ vẽ nút xoá trên đúng những tấm ấy.
    const qx = quyenXoaAnh(req.user, album);
    const nguoiDang = !qx.tatCa && qx.cuaMinh ? nguoiDangCuaAlbum(album.id) : new Map();
    const tra = req.user.role === 'parent' ? null : traBeTrongAlbum(the);
    // Người gắn thẻ cần biết tấm nào là ảnh câu chuyện để màn không mời đổi bé (U22).
    const cauChuyen = quyen.ganThe ? anhCauChuyenCuaAlbum(album.id) : new Set();
    album.photos = locTheoThe(quaDongY, req.user, cheDo, the)
      .map(a => ({
        ...ganThemDanhSachBe(a, req.user, !!quyen.ganThe, tra),
        ...(cauChuyen.has(a.id) ? { laAnhCauChuyen: true } : {}),
        xoaDuoc: qx.tatCa || (qx.cuaMinh && nguoiDang.get(a.id) === req.user.id),
        // Video máy chủ nén có ảnh bìa (Đ260f): ô lưới dùng làm poster.
        ...(uploads.biaCua(a.file) ? { coBia: true } : {}),
      }));
    album.cheDo = cheDo;
    album.tenCheDo = TEN_CHE_DO[cheDo] || '';
    // Gợi ý cùng con ở nhà (Đ197, việc 32) — rỗng với album cũ, màn hình bỏ
    // qua chứ không vẽ một ô trống.
    album.cungConONha = cungConCuaAlbum(album.id);
    const cls = db.findClass(album.classId);
    const author = album.createdBy ? db.findUser(album.createdBy) : null;
    res.json({
      ...album,
      className: cls ? cls.name : '',
      namHoc: cls ? cls.year || '' : '',
      lopDaDong: !!(cls && !cls.active),
      authorName: author ? `${author.title} ${author.name}` : '',
      // canEdit = thêm/xóa ảnh, chỉ cô đang dạy lớp đó. Giữ nguyên nghĩa cũ:
      // lớp đã đóng thì không đăng thêm ảnh nữa.
      canEdit: req.user.role === 'teacher' && db.isTeacherOfClass(req.user.id, album.classId),
      canXoa: quyen.xoaAlbum,
      // Từng quyền tách riêng (M1) — `canEdit` giữ nguyên nghĩa cũ ở trên.
      themAnhDuoc: quyen.themAnh,
      ganTheDuoc: quyen.ganThe,
      doiCheDoDuoc: quyen.datCheDo,
      themTuCauChuyen: modules.dangBat('hanhtrinh') && !chanThemTuCauChuyen(req.user, album),
      // Cô cần biết ảnh nào đang tạm ẩn với gia đình khác và VÌ SAO. Ẩn mà
      // không giải thích là chỗ cô mất lòng tin vào app nhanh nhất.
      ...(req.user.role === 'parent'
        ? (cheDo === 'theo-the'
          ? { nhacChoPhuHuynh: 'Album này cô gắn thẻ từng bé: gia đình chỉ thấy những tấm có con mình. Ảnh cô chưa gắn thẻ thì chưa hiện với nhà nào.' }
          : nhacChoPhuHuynh(tatCaAnh, album.photos, album.classId, the))
        : nhacGanThe(tatCaAnh, album.classId, the)),
    });
  });

  // Trả về tệp ảnh. Đi qua đây thay vì để lộ thư mục ảnh ra ngoài, để mỗi lượt
  // xem đều được kiểm tra người dùng có thuộc lớp của album hay không.
  app.get('/api/albums/:id/photo/:photoId', (req, res) => {
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    if (!xemDuocAlbum(req.user, album.classId, album.date, album.id)) {
      return res.status(403).json({ error: 'Không có quyền xem ảnh này' });
    }
    const photo = db.first('album_photos',
      `SELECT * FROM album_photos WHERE id = ? AND albumId = ?${boAnhDangCat('album_photos')}`, [req.params.photoId, album.id]);
    if (!photo) return res.status(404).json({ error: 'Không tìm thấy ảnh' });

    // ĐÂY MỚI LÀ CHỐT CHẶN THẬT SỰ CỦA LUẬT ẢNH NHÓM.
    //
    // Đường này trả về đúng các byte của tấm ảnh. Lọc ở hai đường trên chỉ làm
    // ảnh không hiện trong danh sách; ai biết mã ảnh vẫn tải được thẳng qua
    // đây. Mã ảnh thì không bí mật — nó nằm trong gói JSON của album mà chính
    // phụ huynh đó nhận được ở lần xem trước, trước khi gia đình kia rút đồng ý.
    // Kiểm đồng ý TRƯỚC khi kiểm tệp có tồn tại: hỏi hai câu theo thứ tự ngược
    // lại thì câu trả lời "không tìm thấy ảnh" vô tình xác nhận rằng người hỏi
    // đáng lẽ được xem, chỉ là tệp đã mất.
    if (!locAnhChoNguoiXem([photo], req.user, album.classId).length) {
      return res.status(403).json({ error: 'Ảnh này có bé mà gia đình chưa đồng ý chia sẻ' });
    }
    // Album theo thẻ: chốt ở đường trả byte, cùng lý do với luật đồng ý.
    if (!locTheoThe([photo], req.user, cheDoCua(album.id), db.beTrongCacAnh([photo.id])).length) {
      return res.status(403).json({ error: 'Ảnh này chưa gắn thẻ con mình' });
    }
    if (!photo.file) return res.status(404).json({ error: 'Không tìm thấy ảnh' });

    // `?bia=1`: ảnh bìa của video máy chủ đã nén (Đ260f). Đi qua ĐÚNG các chốt
    // ở trên — ảnh bìa là một khung hình của chính đoạn phim, lộ y như nó.
    if (String(req.query.bia || '') === '1') {
      const bia = uploads.biaCua(photo.file);
      if (!bia) return res.status(404).json({ error: 'Video này không có ảnh bìa' });
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.setHeader('Content-Type', uploads.mimeOf(bia));
      return res.sendFile(uploads.pathOf(bia));
    }

    const filePath = uploads.pathOf(photo.file);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Tệp ảnh không còn trên máy chủ' });
    }

    // Ảnh không bao giờ đổi nội dung nên cho trình duyệt giữ lại lâu; đặt private
    // để proxy dùng chung không lưu ảnh của lớp.
    res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    res.setHeader('Content-Type', uploads.mimeOf(photo.file));
    res.sendFile(filePath);
  });

  // Tạo album mới: cô cho nhóm mình; văn phòng, ban giám hiệu, quản lý cơ sở
  // cho nhóm đang mở trong phạm vi cơ sở (M1). Ai được là do `nhomTaoDuoc`.
  app.post('/api/albums', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuChiXemAnh(req, res)) return;
    const { title, description, photos } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập tên album' });
    }

    // LỜI KỂ VÀ GỢI Ý CÙNG CON Ở NHÀ (Đ197, việc 32).
    //
    // Nhà trường: *"ảnh đăng phải có lời chú thích rõ ràng, kèm gợi ý gia đình
    // làm thêm ở nhà"*. Vế thứ hai chính là QUY TẮC 5 — mỗi nhận định đi kèm
    // một việc làm được ở nhà.
    //
    // KHÔNG CHẶN CỨNG Ở ĐÂY, VÀ ĐÓ LÀ MỘT QUYẾT ĐỊNH CÓ CÂN NHẮC.
    //
    // Bản đầu của đợt này trả 400 khi thiếu hai ô ấy. Sai hai đường:
    //
    //   1. Đó là ĐỔI HÀNH VI của một đường đang chạy — cô hôm nay đăng album
    //      chỉ với cái tên, mai nhận câu từ chối. Nguyên tắc số 1 cấm đúng
    //      điều đó, và bản tồn đọng cũng đã dặn *"cần một đường thoát hợp lý
    //      thay vì chặn cứng"*.
    //   2. Chặn ở lúc cô đang vội thì cô gõ "abc" cho xong. Một ô bắt buộc mà
    //      người ta gõ cho xong thì tệ hơn không có ô nào: nó biến một lời kể
    //      thành một thủ tục.
    //
    // NÊN CHẶN Ở CHỖ THẬT SỰ ĐÁNG CHẶN — xem `PUT /che-do`: album thiếu lời kể
    // thì KHÔNG mở rộng ra ngoài nhóm được. Cô vội thì cứ đăng, ảnh nằm trong
    // nhóm của cô; muốn cả trường xem thì viết một câu. Đó là đường thoát, và
    // nó vẫn giữ được điều trường xin: không có ảnh nào đi ra ngoài mà không
    // có lời kể đi kèm.
    const loiKe = String(description || '').trim();
    const cungCon = String((req.body || {}).cungConONha || '').trim().slice(0, 500);
    if (!Array.isArray(photos) || photos.length < 1) {
      return res.status(400).json({ error: 'Album cần có ít nhất 1 ảnh' });
    }
    if (photos.length > MAX_PHOTOS_PER_ALBUM) {
      return res.status(400).json({ error: `Mỗi album tối đa ${MAX_PHOTOS_PER_ALBUM} ảnh` });
    }
    // Cô phụ trách nhiều nhóm phải nói rõ album thuộc nhóm nào. Cô một nhóm
    // thì không phải chọn gì — đúng số thao tác như trước.
    let nhomAlbum = '';
    if (req.user.role === 'teacher') {
      nhomAlbum = nl.nhomDangThaoTac(req.user, (req.body || {}).classId);
      if (!nhomAlbum) {
        return res.status(400).json({
          error: nl.nhomCuaCo(req.user.id).length > 1
            ? 'Cô đang phụ trách nhiều nhóm — vui lòng chọn nhóm cho album này'
            : 'Tài khoản chưa gắn với nhóm lớp nào',
        });
      }
    } else {
      // Văn phòng, ban giám hiệu, quản lý cơ sở (M1): nhóm đang mở trong phạm
      // vi cơ sở. Phạm vi có nhiều nhóm thì phải chọn — đoán thay là đăng ảnh
      // của trẻ vào nhầm nhóm, tức là nhầm gia đình.
      const duoc = nhomTaoDuoc(req.user);
      const chon = String((req.body || {}).classId || '');
      if (chon && !duoc.includes(chon)) {
        if (laQuanTriTrongPhamVi(req.user, chon)) {
          return res.status(400).json({ error: 'Nhóm đã đóng sau chuyển năm học — không tạo album mới cho nhóm này' });
        }
        return res.status(403).json({ error: 'Nhóm lớp này không thuộc phạm vi của tài khoản' });
      }
      nhomAlbum = chon || (duoc.length === 1 ? duoc[0] : '');
      if (!nhomAlbum) {
        return res.status(400).json({
          error: duoc.length
            ? 'Vui lòng chọn nhóm lớp cho album này'
            : 'Phạm vi của tài khoản chưa có nhóm lớp nào đang mở',
        });
      }
    }

    // Gom từng ảnh đã LƯU XUỐNG ĐĨA vào một danh sách, để thất bại giữa chừng
    // — ảnh thứ 5 không hợp lệ, hay giao dịch ghi lỗi — còn biết đường dọn.
    // Bản cũ trả 400 rồi thôi: các tệp của ảnh 1–4 nằm lại vĩnh viễn trong
    // uploads/, không dòng nào trong cơ sở dữ liệu trỏ tới, không ai dọn.
    // Chế độ album (Đ144). Không gửi = công khai, như mọi album trước đây.
    const cheDoXin = String((req.body || {}).cheDo || 'cong-khai');
    if (!CHE_DO.includes(cheDoXin)) {
      return res.status(400).json({ error: 'Chế độ album chỉ có "công khai cả nhóm" hoặc "theo thẻ từng bé"' });
    }
    const built = [];
    const rec = {
      id: db.nextId('al'),
      classId: nhomAlbum,
      title: String(title).trim(),
      date: todayStr(),
      description: loiKe,
      createdBy: req.user.id,
    };
    try {
      photos.forEach((p, i) => built.push(buildPhoto(p, i, req.user)));
      db.tx(() => {
        db.insert('albums', rec);
        built.forEach((p, i) => db.insert('album_photos', { ...p, albumId: rec.id, position: i }));
        ghiNguoiDang(built.map(p => p.id), req.user.id);
        if (cheDoXin !== 'cong-khai') ghiCheDo(rec.id, cheDoXin);
        if (cungCon) {
          db.insert('album_cung_con',
            { albumId: rec.id, cungConONha: cungCon, ghiLuc: new Date().toISOString() });
        }
      });
    } catch (err) {
      removeFiles(built);
      return res.status(400).json({ error: err.message });
    }
    // Công khai thì báo cả nhóm ngay. Theo thẻ thì báo từng nhà khi cô gắn thẻ.
    if (cheDoXin === 'cong-khai') {
      baoNhomAlbum(rec, `Album mới: ${rec.title}`,
        `${nguoiDangGoi(req.user)} vừa đăng ${built.length} ảnh của nhóm. Mở Album ảnh để xem.`, req.user.id,
        built.map(p => p.id));
    }
    res.status(201).json({
      ...rec, cheDo: cheDoXin, photos: built,
      ...nhacVuaDang(built, rec.classId, quyenAlbum(req.user, rec).ganThe),
    });
  });

  // Thêm ảnh vào album đã có.
  app.post('/api/albums/:id/photos', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuChiXemAnh(req, res)) return;
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    const quyen = quyenAlbum(req.user, album);
    if (!quyen.themAnhNeuMo) {
      return res.status(403).json({
        error: 'Chỉ cô phụ trách nhóm hoặc văn phòng của cơ sở đó mới thêm được ảnh',
      });
    }
    // NHÓM ĐÃ ĐÓNG THÌ ALBUM CHỈ ĐỂ XEM LẠI, KHÔNG ĐĂNG THÊM.
    //
    // `isTeacherOfClass` cố ý giữ cả dòng của nhóm đã đóng (để cô còn mở album
    // năm cũ), nên một mình nó không nói được "nhóm còn hoạt động không".
    // Chính màn chi tiết đã hứa điều này trong cờ `canEdit` ("lớp đã đóng thì
    // không đăng thêm ảnh nữa") — đây là chốt giữ lời hứa đó ở tầng API.
    if (!quyen.themAnh) {
      return res.status(400).json({ error: 'Nhóm đã đóng sau chuyển năm học — album năm cũ chỉ để xem lại, không đăng thêm ảnh' });
    }
    const { photos } = req.body || {};
    if (!Array.isArray(photos) || !photos.length) {
      return res.status(400).json({ error: 'Chưa chọn ảnh hay video nào' });
    }
    const dangCo = db.count('SELECT COUNT(*) FROM album_photos WHERE albumId = ?', [album.id]);
    if (dangCo + photos.length > MAX_PHOTOS_PER_ALBUM) {
      return res.status(400).json({ error: `Mỗi album tối đa ${MAX_PHOTOS_PER_ALBUM} ảnh` });
    }

    // Cùng lối dọn dở dang với đường tạo album ở trên: tệp đã ghi xuống đĩa
    // mà không vào được cơ sở dữ liệu thì phải gỡ đi, không để mồ côi.
    const built = [];
    try {
      photos.forEach((p, i) => built.push(buildPhoto(p, dangCo + i, req.user)));
      db.tx(() => {
        built.forEach((p, i) => db.insert('album_photos', { ...p, albumId: album.id, position: dangCo + i }));
        ghiNguoiDang(built.map(p => p.id), req.user.id);
      });
    } catch (err) {
      removeFiles(built);
      return res.status(400).json({ error: err.message });
    }
    if (cheDoCua(album.id) === 'cong-khai') {
      baoNhomAlbum(album, `Album "${album.title}" có thêm ảnh`,
        `${nguoiDangGoi(req.user)} vừa đăng thêm ảnh của nhóm. Mở Album ảnh để xem.`, req.user.id,
        built.map(p => p.id));
    }
    // Nhắc NGAY LÚC ĐĂNG, không đợi cô mở lại album.
    //
    // Lúc vừa chụp xong là lúc duy nhất cô còn nhớ chắc trong ảnh là bé nào.
    // Để tới hôm sau mới nhắc thì cô phải ngồi đoán lại 30 tấm, và đoán sai
    // thì chính cơ chế bảo vệ này thành ra sai chỗ.
    // NHẮC, KHÔNG CHẶN (Đ197, việc 32). Album cũ thiếu lời kể vẫn thêm ảnh
    // được — chặn ở đây là lấy đi một thứ đang chạy, đúng điều Nguyên tắc số 1
    // cấm. Chỉ đường TẠO MỚI mới bắt buộc.
    const thieu = [];
    if (!String(album.description || '').trim()) thieu.push('lời kể về buổi này');
    if (!cungConCuaAlbum(album.id)) thieu.push('gợi ý cùng con ở nhà');

    res.status(201).json({
      added: built.length,
      photos: built,
      ...(thieu.length ? {
        nhacLoiKe: `Album này chưa có ${thieu.join(' và ')}. `
          + 'Gia đình đọc lời kể của cô trước khi nhìn ảnh — cô bổ sung giúp khi rảnh nhé.',
      } : {}),
      ...nhacVuaDang(built, album.classId, quyen.ganThe),
    });
  });

  // ---------------------------------------------------------------------------
  // THÊM TỪ CÂU CHUYỆN ĐÃ KỂ (góp ý 20/10, B6 — chủ dự án chọn phương án a 26/10)
  //
  // Văn phòng cơ sở gom ảnh câu chuyện cô đã kể cho gia đình vào album, mà vẫn
  // KHÔNG đọc được ghi chép của cô: cả vùng /api/hanhtrinh vẫn đóng với họ
  // (danh sách đường của chức vụ). Ba đường dưới chỉ chạm BẢN CHÉP LỚP 3
  // (`hanhtrinh_ke_tep`) — tệp cô chủ động gửi kèm lúc kể — cùng tên bé và câu
  // chuyện, là thứ gia đình vốn đã đọc. Mô tả, ảnh gốc, nháp, nhận định không
  // có trong câu SELECT nào ở đây, nên không thể lọt ra gói trả về.
  //
  // Hành trình là phân hệ KHÁC: tắt nó là chặn cả dữ liệu, không chỉ giấu nút
  // (modules/README.md). Bảng bản chép mới có từ Đ242B, nên trường cài bản cũ
  // hơn chưa có bảng — coi như chưa có câu chuyện nào, không báo lỗi.
  // ---------------------------------------------------------------------------

  // Người này có thêm được ảnh câu chuyện vào album này không. Trả [mã, lời]
  // khi không, `null` khi được.
  function chanThemTuCauChuyen(user, album) {
    if (db.chucVu(user) === 'marketing') {
      return [403, 'Tài khoản Marketing chỉ xem ảnh, không đăng ảnh của nhóm.'];
    }
    // Cô: đúng nhóm mình phụ trách. Quản trị: nhóm trong phạm vi —
    // `canAccessClass` đã siết theo cơ sở. Cùng luật lưu ảnh câu chuyện về
    // album ở modules/hanhtrinh/routes.js.
    if (!quyenAlbum(user, album).datCheDo) {
      return [403, 'Chỉ cô phụ trách nhóm hoặc văn phòng của cơ sở đó mới thêm được ảnh vào album này'];
    }
    const lop = db.findClass(album.classId);
    if (!lop || !lop.active) {
      return [400, 'Nhóm đã đóng sau chuyển năm học — album năm cũ chỉ để xem lại, không đăng thêm ảnh'];
    }
    // Câu chuyện là của MỘT bé (lớp 3: phụ huynh của chính bé đó). Album cả
    // nhóm hay cả trường đọc được thì không nhận — cùng chốt với đường kể.
    if (cheDoCua(album.id) !== 'theo-the') {
      return [400, 'Ảnh câu chuyện của một bé chỉ thêm được vào album "Chỉ nhà có con trong ảnh" — '
        + 'ở đó mỗi nhà chỉ thấy ảnh có thẻ con mình.'];
    }
    return null;
  }

  // Bản chép của câu chuyện ĐÃ CÔNG BỐ, của bé ĐANG HỌC nhóm này. `tepId` thì
  // chỉ lấy đúng một bản. Có cả `file` để chép và gửi tệp — KHÔNG đưa ra JSON.
  function banChepCuaNhom(classId, tepId) {
    if (!modules.dangBat('hanhtrinh')) return [];
    try {
      return db.all('hanhtrinh_ke_tep',
        `SELECT t.id, t.file, t.loai, t.daXacNhanBe, t.quanSatId,
                q.studentId, q.cauChuyen, q.congBoLuc, s.name AS hoTen
           FROM hanhtrinh_ke_tep t
           JOIN hanhtrinh_quansat q ON q.id = t.quanSatId
           JOIN students s ON s.id = q.studentId
          WHERE s.classId = ? AND s.active = 1 AND q.congBoLuc IS NOT NULL
            ${tepId ? 'AND t.id = ?' : ''}
          ORDER BY q.congBoLuc DESC LIMIT 200`, tepId ? [classId, tepId] : [classId]);
    } catch (_) {
      return [];
    }
  }

  // Bé trong ảnh mà cô đã khai lúc kể (luôn gồm bé chính).
  function beCuaBanChep(tepId) {
    try {
      return db.all('hanhtrinh_ke_tep_be',
        'SELECT studentId FROM hanhtrinh_ke_tep_be WHERE tepId = ?', [tepId]).map(r => r.studentId);
    } catch (_) {
      return [];
    }
  }

  // { quanSatId → { albumId, title } } — câu chuyện nào đã có ảnh trong album
  // nào. `hanhtrinh_album` là sổ chống chép đôi mà đường kể của cô cũng dùng;
  // dòng trỏ tới tấm ảnh đã bị xoá khỏi album thì không tính.
  function daVeAlbum(qsIds) {
    const ra = new Map();
    if (!qsIds.length || !modules.dangBat('hanhtrinh')) return ra;
    try {
      for (const r of db.all('hanhtrinh_album',
        `SELECT h.quanSatId, h.albumId, a.title FROM hanhtrinh_album h
           JOIN album_photos p ON p.id = h.photoId
           JOIN albums a ON a.id = h.albumId
          WHERE h.quanSatId IN (${qsIds.map(() => '?').join(',')})`, qsIds)) {
        ra.set(r.quanSatId, { albumId: r.albumId, title: r.title });
      }
    } catch (_) { /* bảng chưa có = chưa về album nào */ }
    return ra;
  }

  // Vì sao bản chép này CHƯA thêm được vào album này ('' = được).
  function lyDoChuaThem(t, album, daCo, tuChoi) {
    if (daCo && daCo.albumId !== album.id) {
      return `Ảnh của câu chuyện này đã ở album "${daCo.title}".`;
    }
    // Cô chưa cho biết trong ảnh có những bé nào, mà nhóm có nhà từ chối chia
    // sẻ: gắn thẻ một mình bé chính là để ảnh hiện với nhà bé ấy dù có thể còn
    // gương mặt bé kia — chính chỗ Hành trình đang ẩn ảnh này đi.
    if (!t.daXacNhanBe && tuChoi) {
      return 'Cô chưa cho biết trong ảnh có những bé nào, mà nhóm có gia đình chưa đồng ý chia sẻ ảnh. '
        + 'Nhờ cô kể lại và chọn các bé trong ảnh trước.';
    }
    return '';
  }

  function tepUrlCua(album, t) {
    return `/api/albums/${encodeURIComponent(album.id)}/tu-cau-chuyen/${encodeURIComponent(t.id)}/tep`;
  }

  function moAlbumChoTuCauChuyen(req, res) {
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) { res.status(404).json({ error: 'Không tìm thấy album' }); return null; }
    const chan = chanThemTuCauChuyen(req.user, album);
    if (chan) { res.status(chan[0]).json({ error: chan[1] }); return null; }
    return album;
  }

  app.get('/api/albums/:id/tu-cau-chuyen', requireRole('teacher', 'admin'), (req, res) => {
    const album = moAlbumChoTuCauChuyen(req, res);
    if (!album) return;
    const tatCa = banChepCuaNhom(album.classId);
    // Gia đình đã dừng hồ sơ học tập thì câu chuyện của bé không đi tiếp đâu nữa.
    const ngung = db.dsBeNgungHoSoHocTap(tatCa.map(t => t.studentId));
    const ds = tatCa.filter(t => !ngung.has(t.studentId));
    const veAlbum = daVeAlbum(ds.map(t => t.quanSatId));
    const tuChoi = ds.some(t => !t.daXacNhanBe) && db.coBeTuChoiChiaSeTungHoc(album.classId);
    res.json({
      muc: ds.map((t) => {
        const daCo = veAlbum.get(t.quanSatId);
        return {
          id: t.id, loai: t.loai, studentId: t.studentId, hoTen: t.hoTen,
          cauChuyen: t.cauChuyen, keLuc: t.congBoLuc, tepUrl: tepUrlCua(album, t),
          daCo: !!(daCo && daCo.albumId === album.id),
          lyDo: lyDoChuaThem(t, album, daCo, tuChoi),
        };
      }),
    });
  });

  app.get('/api/albums/:id/tu-cau-chuyen/:tepId/tep', requireRole('teacher', 'admin'), (req, res) => {
    const album = moAlbumChoTuCauChuyen(req, res);
    if (!album) return;
    const t = banChepCuaNhom(album.classId, String(req.params.tepId || '').slice(0, 60))[0];
    if (!t || db.beNgungHoSoHocTap(t.studentId)) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
    const duong = uploads.pathOf(t.file);
    if (!duong || !uploads.exists(t.file)) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
    res.setHeader('Content-Type', uploads.mimeOf(t.file));
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(duong);
  });

  app.post('/api/albums/:id/tu-cau-chuyen', requireRole('teacher', 'admin'), (req, res) => {
    const album = moAlbumChoTuCauChuyen(req, res);
    if (!album) return;
    if (!modules.dangBat('hanhtrinh')) {
      return res.status(400).json({ error: 'Phân hệ Hành trình học tập đang tắt, nên chưa thêm được ảnh câu chuyện.' });
    }
    const t = banChepCuaNhom(album.classId, String((req.body || {}).tepId || '').slice(0, 60))[0];
    if (!t) return res.status(404).json({ error: 'Không tìm thấy câu chuyện này trong nhóm của album' });
    if (db.beNgungHoSoHocTap(t.studentId)) {
      return res.status(403).json({ error: 'Gia đình bé này đã dừng phần hồ sơ học tập.' });
    }
    const daCo = daVeAlbum([t.quanSatId]).get(t.quanSatId);
    if (daCo && daCo.albumId === album.id) {
      return res.status(409).json({ error: 'Ảnh của câu chuyện này đã có trong album rồi.' });
    }
    const lyDo = lyDoChuaThem(t, album, daCo,
      !t.daXacNhanBe && db.coBeTuChoiChiaSeTungHoc(album.classId));
    if (lyDo) return res.status(daCo ? 409 : 400).json({ error: lyDo });
    const dangCo = db.count('SELECT COUNT(*) FROM album_photos WHERE albumId = ?', [album.id]);
    if (dangCo + 1 > MAX_PHOTOS_PER_ALBUM) {
      return res.status(400).json({ error: `Mỗi album tối đa ${MAX_PHOTOS_PER_ALBUM} ảnh` });
    }

    // CHÉP RA TỆP RIÊNG CỦA ALBUM, qua đúng phép kiểm định dạng và dung lượng
    // của kho ảnh. Xoá ảnh khỏi album không được động tới bản chép của Hành
    // trình (gia đình còn xem ở đó). Thu hồi câu chuyện thì Hành trình cất tấm
    // này khỏi album (`boAnhDangCat`), kể lại thì nó hiện lại.
    let file = '';
    try {
      const duong = uploads.pathOf(t.file);
      if (duong && uploads.exists(t.file) && uploads.laVideo(t.file)) {
        // Chép thẳng tệp: video máy chủ nén (Đ260f) có thể nặng hơn trần 25 MB
        // của đường base64.
        file = uploads.chepVideo(t.file).file;
      } else if (duong && uploads.exists(t.file)) {
        const dataUrl = `data:${uploads.mimeOf(t.file)};base64,${fs.readFileSync(duong).toString('base64')}`;
        file = uploads.saveDataUrl(dataUrl).file;
      }
    } catch (_) { file = ''; }
    if (!file) return res.status(400).json({ error: 'Chưa chép được ảnh của câu chuyện — thử lại giúp nhé' });

    // Gắn thẻ bé chính và MỌI bé cô đã khai có mặt: luật đồng ý ảnh nhóm của
    // album (`locAnhChoNguoiXem`) chỉ chặn được bé mà nó biết là có trong ảnh.
    const be = [...new Set([t.studentId, ...beCuaBanChep(t.id)])];
    const photo = {
      id: db.nextId('ph'), albumId: album.id, file,
      // Câu chuyện là lớp 3 của riêng bé chính: ảnh có bé khác thì gia đình bé
      // ấy cũng thấy tấm ảnh, nên chú thích để trống (cùng luật luuAnhVeAlbum).
      caption: be.length > 1 ? '' : String(t.cauChuyen || '').trim().slice(0, 200), position: dangCo,
    };
    try {
      db.tx(() => {
        db.insert('album_photos', photo);
        ghiNguoiDang([photo.id], req.user.id);
        db.datBeTrongAnh(photo.id, be);
        db.upsert('hanhtrinh_album',
          { quanSatId: t.quanSatId, albumId: album.id, photoId: photo.id, ghiLuc: new Date().toISOString() },
          ['quanSatId']);
      });
    } catch (err) {
      uploads.remove(file);
      throw err;
    }
    db.audit(req.user.id, 'album-tu-cau-chuyen', t.studentId, { albumId: album.id, photoId: photo.id });
    res.status(201).json({ added: 1, photoId: photo.id, soBe: be.length });
  });

  // Cô gắn thẻ bé vào một tấm ảnh — đặt TOÀN BỘ danh sách một lượt.
  //
  // Gắn thẻ là thứ quyết định ảnh hiện với nhà nào, nên nó là quyền của CÔ ĐANG
  // DẠY nhóm đó, giống hệt quyền thêm ảnh. Quản trị không gắn thay: quản trị
  // không ở trong lớp và không biết trong ảnh là bé nào.
  //
  // Chỉ nhận bé ĐANG HỌC nhóm của album. Gắn một bé nhóm khác vào ảnh là vừa
  // sai sự thật, vừa mở đường cho ảnh hiện sang gia đình của nhóm đó.
  app.put('/api/albums/:id/photos/:photoId/be', requireRole('teacher'), (req, res) => {
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    if (!db.isTeacherOfClass(req.user.id, album.classId)) {
      return res.status(403).json({ error: 'Chỉ cô phụ trách nhóm mới gắn thẻ được' });
    }
    const photo = db.first('album_photos',
      `SELECT * FROM album_photos WHERE id = ? AND albumId = ?${boAnhDangCat('album_photos')}`, [req.params.photoId, album.id]);
    if (!photo) return res.status(404).json({ error: 'Không tìm thấy ảnh' });
    // Ảnh câu chuyện (U22): gắn sang bé khác là nhà bé ấy đọc câu chuyện riêng.
    if (anhCauChuyenCuaAlbum(album.id).has(photo.id)) {
      return res.status(409).json({ error: LOI_GAN_LAI_ANH_CAU_CHUYEN });
    }

    const xin = (req.body || {}).studentIds;
    if (!Array.isArray(xin)) return res.status(400).json({ error: 'Thiếu danh sách bé' });

    // Bé ĐANG học nhóm, CỘNG bé TỪNG học nhóm (sổ student_class_periods).
    //
    // Chỉ nhận bé đang học thì nhóm ĐÃ ĐÓNG có danh sách rỗng — mọi bé của nó
    // đã sang nhóm mới hoặc ra trường — tức là ảnh chưa gắn thẻ của album năm
    // cũ bị ẩn VĨNH VIỄN với gia đình (khi trong nhóm có người từ chối) mà
    // không còn đường nào gắn thẻ cho nó hiện lại. Bé từng học là đúng những
    // gương mặt có thể có trong ảnh của album đó, nên nhận cả họ; bé chưa bao
    // giờ thuộc nhóm thì vẫn bị từ chối như cũ.
    const trongNhom = new Set(db.all('students',
      'SELECT id FROM students WHERE classId = ? AND active = 1', [album.classId]).map(b => b.id));
    for (const r of db.all('student_class_periods',
      'SELECT DISTINCT studentId FROM student_class_periods WHERE classId = ?', [album.classId])) {
      trongNhom.add(r.studentId);
    }
    const lac = xin.filter(id => !trongNhom.has(id));
    if (lac.length) {
      return res.status(400).json({ error: 'Danh sách có bé không thuộc nhóm của album này' });
    }

    const truoc = new Set(db.beTrongAnh(photo.id));
    const daGan = db.datBeTrongAnh(photo.id, xin);
    db.audit(req.user.id, 'photo-tag', photo.id, { albumId: album.id, soBe: daGan.length });
    // Báo gia đình bé VỪA được gắn (không báo lại bé đã có thẻ từ trước).
    baoBeDuocGanThe(album, daGan.filter(id => !truoc.has(id)), req.user.id, [photo.id]);
    res.json({ photoId: photo.id, studentIds: daGan });
  });

  // ĐỔI CHẾ ĐỘ ALBUM SAU KHI ĐÃ TẠO (Đ153).
  //
  // Trước đợt này chế độ chỉ ghi được đúng một lần lúc lập album, và không có
  // đường nào đổi lại. Cô chọn nhầm "Cả nhóm" cho một album đáng lẽ theo thẻ
  // thì chỉ còn cách XOÁ CẢ ALBUM rồi đăng lại — tức là mất hết ảnh, mất hết
  // thẻ đã gắn, và gia đình nhận lại một loạt tin báo cho ảnh cũ.
  //
  // MỘT CHIỀU AN TOÀN, MỘT CHIỀU PHẢI NÓI TRƯỚC:
  //
  //   công khai → theo thẻ  = HẸP LẠI. Ảnh đang hiện với cả nhóm nay chỉ còn
  //       hiện với nhà có con được gắn thẻ. Không ai thấy thêm thứ gì.
  //   theo thẻ → công khai  = MỞ RỘNG. Mọi gia đình trong nhóm bỗng thấy những
  //       tấm trước đó chỉ vài nhà thấy. Vẫn qua luật đồng ý chia sẻ như cũ,
  //       nhưng đây là một quyết định thật, nên câu trả lời nói rõ điều đó ra
  //       để màn hình hỏi lại cô một câu trước khi đổi.
  //
  // KHÔNG báo lại gia đình khi đổi chiều mở rộng: tin báo của album đi theo
  // việc CÓ ẢNH MỚI và việc GẮN THẺ, và bắn thêm một loạt tin cho ảnh cũ chỉ
  // vì cô sửa một ô chọn là làm phiền hai chục nhà vì một thao tác sửa lỗi.
  // AI ĐỔI ĐƯỢC CHẾ ĐỘ (Đ197, việc 31).
  //
  // Nhà trường: *"ai cũng đăng và phân quyền album được, trừ phụ huynh"*. Bản
  // trước chỉ cho vai CÔ, nên văn phòng đăng được ảnh mà không đặt được phạm
  // vi cho chính album mình vừa đăng — một nửa việc.
  //
  // `requireRole('teacher', 'admin')` mở thêm cho quản trị, và `quyenAlbum(…)
  // .datCheDo` giữ đúng phạm vi của từng người: quản trị đúng cơ sở của nhóm
  // ấy (`canAccessClass` đã siết theo cơ sở), Marketing thì không. GIA ĐÌNH
  // THÌ KHÔNG, và đó là vế "trừ phụ huynh" của chính câu trường nói.
  app.put('/api/albums/:id/che-do', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuChiXemAnh(req, res)) return;
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    if (!quyenAlbum(req.user, album).datCheDo) {
      return res.status(403).json({
        error: 'Chỉ cô phụ trách nhóm hoặc văn phòng của cơ sở đó mới đặt được phạm vi album',
      });
    }
    const moi2 = String((req.body || {}).cheDo || '');
    if (!CHE_DO.includes(moi2)) {
      return res.status(400).json({
        error: `Phạm vi album chỉ có: ${CHE_DO.map(x => TEN_CHE_DO[x]).join(' · ')}`,
      });
    }
    const cu = cheDoCua(album.id);
    if (cu === moi2) return res.json({ cheDo: cu, doiGi: 'khong-doi' });

    // ẢNH CÂU CHUYỆN RIÊNG KHÔNG ĐI THEO ALBUM RA NGOÀI (Đ289).
    //
    // `chanThemTuCauChuyen` và đường kể của cô chỉ chặn lúc THÊM. Đổi album theo
    // thẻ đang có ảnh câu chuyện sang phạm vi khác là mọi nhà mở được album đọc
    // nguyên văn câu chuyện cô kể riêng cho nhà một bé (nhà trường chốt A15:
    // album Hành trình chỉ chia sẻ cho phụ huynh của bé ấy). "Chỉ những nhà cô
    // chọn" cũng chặn: nhà được chọn chưa chắc là nhà của bé.
    if (cu === 'theo-the') {
      const soAnh = soAnhCauChuyen(album.id);
      if (soAnh) {
        // Tấm đang cất (L37) vẫn tính: kể lại là nó hiện lại ở chính album này.
        const soHien = db.count(`SELECT COUNT(*) FROM hanhtrinh_album h
          JOIN album_photos p ON p.id = h.photoId WHERE p.albumId = ?${boAnhDangCat('p')}`, [album.id]);
        const soCat = soAnh - soHien;
        // Tấm đang cất không gỡ được ở Album (404) — chỉ đường thoát thật (U23).
        return res.status(400).json({
          error: `Album này đang có ${soAnh} ảnh câu chuyện riêng cô kể cho gia đình một bé, `
            + 'nên chưa mở cho nhà khác xem được. '
            + (soCat ? `Trong đó có ${soCat} ảnh của câu chuyện cô đã thu hồi, đang được cất đi nên không gỡ ở album được: `
              + 'muốn gỡ, cô vào Hành trình học tập kể lại câu chuyện rồi gỡ ảnh ở album, hoặc xoá hẳn ghi chép ấy. ' : '')
            + (soHien ? `Cô gỡ ${soCat ? 'các ảnh còn lại' : 'các ảnh đó'} khỏi album trước, hoặc đăng` : 'Hoặc cô đăng')
            + ' ảnh chung vào một album mới để cả nhóm cùng xem.',
        });
      }
    }

    // MỞ RỘNG RA NGOÀI NHÓM THÌ PHẢI CÓ LỜI KỂ (Đ197, việc 32).
    //
    // Đây là chỗ điều trường xin thật sự có nghĩa. Một tấm ảnh nằm trong nhóm
    // của cô thì gia đình đã biết hôm nay lớp làm gì; một tấm ảnh đi ra cả
    // trường mà không có lời nào đi kèm thì nhà khác nhìn vào không hiểu đang
    // xem gì, và đó đúng là thứ trường muốn tránh.
    //
    // Chặn ở ĐÂY chứ không chặn lúc đăng: lúc đăng cô đang vội, lúc này cô
    // đang chủ động quyết định cho ai xem — hai thời điểm khác hẳn nhau.
    if (moi2 === 'ca-truong') {
      const thieu = [];
      if (String(album.description || '').trim().length < 10) thieu.push('lời kể về buổi này');
      if (cungConCuaAlbum(album.id).length < 10) thieu.push('gợi ý cùng con ở nhà');
      if (thieu.length) {
        return res.status(400).json({
          error: `Album chưa có ${thieu.join(' và ')}. `
            + 'Cả trường xem được thì cần vài chữ của cô đi kèm — nhà khác nhìn ảnh '
            + 'mà không có lời nào thì không hiểu đang xem gì.',
        });
      }
    }

    // CHỌN TỪNG NHÀ MÀ CHƯA CHỌN NHÀ NÀO LÀ ẨN CẢ ALBUM, im lặng.
    //
    // Cô bấm "Chỉ những nhà cô chọn" rồi đóng màn lại là không một gia đình
    // nào còn thấy album — mà trên màn của cô thì nó vẫn nằm đó, đầy ảnh. Nên
    // nhận danh sách nhà NGAY trong lượt đổi, và từ chối nếu rỗng.
    const nha = [...new Set((Array.isArray((req.body || {}).nha) ? req.body.nha : []).map(String))]
      .filter(Boolean);
    if (moi2 === 'chon-nha') {
      // Chỉ chọn được nhà NẰM TRONG TẦM VỚI. Không có chốt này thì cô gõ được
      // mã của bất kỳ tài khoản nào vào và mở album của nhóm mình cho họ.
      const ngoai = nha.filter((id) => {
        const u = db.findUser(id);
        if (!u || !u.active || u.role !== 'parent') return true;
        return !db.all('student_parents',
          `SELECT sp.studentId AS id FROM student_parents sp
             JOIN students s ON s.id = sp.studentId
            WHERE sp.parentId = ? AND s.active = 1`, [u.id])
          .some(r => db.canAccessStudent(req.user, r.id));
      });
      if (ngoai.length) {
        return res.status(403).json({
          error: 'Có gia đình không thuộc phạm vi của tài khoản, nên không chọn được.',
        });
      }
      if (!nha.length) {
        return res.status(400).json({
          error: 'Cô chọn giúp ít nhất một gia đình nhé — chọn xong mới lưu được phạm vi này.',
        });
      }
    }

    db.tx(() => {
      ghiCheDo(album.id, moi2);
      // Dọn danh sách nhà khi RỜI khỏi chế độ ấy: để lại thì lần sau cô bấm
      // vào "Chỉ những nhà cô chọn" là một danh sách cũ sống lại mà không ai
      // bấm gì — đúng loại lỗi không dựng lại được để báo.
      db.run('DELETE FROM album_nha WHERE albumId = ?', [album.id]);
      if (moi2 === 'chon-nha') {
        const luc = new Date().toISOString();
        for (const id of nha) {
          db.insert('album_nha', { albumId: album.id, parentId: id, ghiLuc: luc });
        }
      }
    });
    db.audit(req.user.id, 'album-doi-che-do', album.id,
      { tu: cu, sang: moi2, soNha: moi2 === 'chon-nha' ? nha.length : 0 });

    // RỘNG HƠN hay HẸP LẠI — so bằng VỊ TRÍ trong `CHE_DO`, không viết tay
    // từng cặp. Bản trước so `=== 'cong-khai'`, đúng khi chỉ có hai chế độ và
    // sai ngay khi có bốn: đổi từ 'theo-the' sang 'ca-truong' là mở rộng, mà
    // câu ấy trả về "hẹp lại".
    const viTri = (x) => CHE_DO.indexOf(x);
    res.json({
      cheDo: moi2,
      tenCheDo: TEN_CHE_DO[moi2],
      soNha: moi2 === 'chon-nha' ? nha.length : 0,
      doiGi: viTri(moi2) < viTri(cu) ? 'mo-rong' : 'hep-lai',
    });
  });

  // Nhà nào đang được chọn cho album này — màn hình cần để tích sẵn ô.
  app.get('/api/albums/:id/nha', requireRole('teacher', 'admin'), (req, res) => {
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    // Cùng quyền với đặt phạm vi — Marketing không đọc danh sách nhà được chọn.
    if (!quyenAlbum(req.user, album).datCheDo) {
      return res.status(403).json({ error: 'Album này không thuộc phạm vi của tài khoản' });
    }
    if (!db.canAccessClass(req.user, album.classId)) {
      return res.status(403).json({ error: 'Album này không thuộc phạm vi của tài khoản' });
    }
    res.json({ cheDo: cheDoCua(album.id), nha: nhaCuaAlbum(album.id) });
  });

  // GẮN THẺ NHIỀU ẢNH MỘT LƯỢT (Đ153 / AL-01).
  //
  // Đây là THỨ TÔI ĐÃ HỨA VỚI NHÀ TRƯỜNG khi từ chối nhận diện khuôn mặt.
  // Trường xin app tự nhận mặt bé trong ảnh; tôi từ chối vì đó là dữ liệu sinh
  // trắc của trẻ dưới 6 tuổi (N18, CLAUDE.md, Nghị định 13/2023), và đề nghị
  // thay bằng "gắn thẻ nhanh nhiều bé một lúc". Trường đồng ý — *"ok k hỗ trợ
  // được thôi"*. Một lời hứa đổi lấy một lời từ chối thì phải được làm cho
  // xong, nếu không thì lời từ chối kia thành ra chỉ là lời từ chối.
  //
  // VÌ SAO CÔ CẦN NÓ: cô chụp hai chục tấm trong một buổi hoạt động, và trong
  // đó có mười tấm cùng một nhóm bốn bé chơi với nhau. Gắn từng ảnh một là bốn
  // chục lần bấm cho mười tấm; gắn một lượt là bốn lần.
  //
  // CỘNG THÊM, KHÔNG GHI ĐÈ. Đường gắn một ảnh (`PUT .../be`) đặt LẠI trọn danh
  // sách — đúng cho màn sửa thẻ của một tấm. Ở đây thì ngược: cô đang quét qua
  // nhiều ảnh và nói "trong mấy tấm này có bé A và bé B", chứ không nói "mấy
  // tấm này CHỈ có A và B". Ghi đè ở đây là xoá mất thẻ cô đã gắn trước đó cho
  // từng tấm, mà không có gì báo.
  app.put('/api/albums/:id/gan-the-nhieu-anh', requireRole('teacher'), (req, res) => {
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    if (!db.isTeacherOfClass(req.user.id, album.classId)) {
      return res.status(403).json({ error: 'Chỉ cô phụ trách nhóm mới gắn thẻ được' });
    }
    const than = req.body || {};
    const anhXin = Array.isArray(than.photoIds) ? than.photoIds : null;
    const beXin = Array.isArray(than.studentIds) ? than.studentIds : null;
    if (!anhXin || !beXin) {
      return res.status(400).json({ error: 'Thiếu danh sách ảnh hoặc danh sách bé' });
    }
    if (!anhXin.length) return res.status(400).json({ error: 'Cô chọn ít nhất một ảnh nhé' });
    if (!beXin.length) return res.status(400).json({ error: 'Cô chọn ít nhất một bé nhé' });
    // Trần một lượt: một album của trường mầm non hiếm khi quá con số này, và
    // không có trần thì một lời gọi ghi được hàng nghìn dòng trong một giao dịch.
    if (anhXin.length > 200) {
      return res.status(400).json({ error: 'Mỗi lượt gắn tối đa 200 ảnh — cô chia làm hai lượt giúp nhé' });
    }

    // Cùng luật với đường gắn một ảnh: bé ĐANG học nhóm, cộng bé TỪNG học nhóm.
    const trongNhom = new Set(db.all('students',
      'SELECT id FROM students WHERE classId = ? AND active = 1', [album.classId]).map(b => b.id));
    for (const r of db.all('student_class_periods',
      'SELECT DISTINCT studentId FROM student_class_periods WHERE classId = ?', [album.classId])) {
      trongNhom.add(r.studentId);
    }
    if (beXin.some(id => !trongNhom.has(id))) {
      return res.status(400).json({ error: 'Danh sách có bé không thuộc nhóm của album này' });
    }

    const marks = anhXin.map(() => '?').join(',');
    const anh = db.all('album_photos',
      `SELECT id FROM album_photos WHERE albumId = ? AND id IN (${marks})${boAnhDangCat('album_photos')}`, [album.id, ...anhXin]);
    if (anh.length !== anhXin.length) {
      return res.status(400).json({ error: 'Có ảnh không thuộc album này' });
    }
    // Cùng chốt với đường gắn một ảnh (U22). Chặn cả lượt, không gắn nửa chừng.
    const cauChuyen = anhCauChuyenCuaAlbum(album.id);
    if (anh.some(a => cauChuyen.has(a.id))) {
      return res.status(409).json({
        error: 'Trong những tấm cô chọn có ảnh đi kèm câu chuyện của một bé, nên chưa gắn thẻ được. '
          + "Cô bỏ chọn tấm đó nhé — muốn đổi bé, cô dùng 'Ghi nhầm bé' ở Hành trình.",
      });
    }

    // Bé nào VỪA được gắn thẻ lần đầu trong cả lượt — chỉ họ mới được báo. Gom
    // trước rồi báo MỘT lần cho mỗi bé: cô gắn bé An vào mười tấm thì gia đình
    // bé An nhận đúng một tin, không phải mười.
    const moi = new Set();
    db.tx(() => {
      for (const a of anh) {
        const truoc = new Set(db.beTrongAnh(a.id));
        const gop = [...new Set([...truoc, ...beXin])];
        db.datBeTrongAnh(a.id, gop);
        for (const id of beXin) if (!truoc.has(id)) moi.add(id);
      }
    });
    db.audit(req.user.id, 'photo-tag-nhieu', album.id, { soAnh: anh.length, soBe: beXin.length });
    baoBeDuocGanThe(album, [...moi], req.user.id, anh.map(a => a.id));
    res.json({ soAnh: anh.length, soBe: beXin.length, soBeMoiDuocBao: moi.size });
  });

  // Xóa một ảnh khỏi album.
  // Cô của nhóm xoá mọi tấm; người đăng xoá tấm của chính mình (M1). Quản trị
  // không xoá hộ ảnh người khác — ảnh xoá rồi không lấy lại được.
  app.delete('/api/albums/:id/photos/:photoId', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuChiXemAnh(req, res)) return;
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    if (!xoaAnhDuoc(req.user, album, req.params.photoId)) {
      return res.status(403).json({ error: 'Chỉ cô phụ trách nhóm hoặc người đã đăng ảnh này mới xóa được ảnh' });
    }
    const photo = db.first('album_photos',
      `SELECT * FROM album_photos WHERE id = ? AND albumId = ?${boAnhDangCat('album_photos')}`, [req.params.photoId, album.id]);
    if (!photo) return res.status(404).json({ error: 'Không tìm thấy ảnh' });

    db.remove('album_photos', photo.id);
    removeFiles([photo]);
    res.json({ ok: true, remaining: db.count(`SELECT COUNT(*) FROM album_photos WHERE albumId = ?${boAnhDangCat('album_photos')}`, [album.id]) });
  });

  // Xóa cả album kèm toàn bộ ảnh của nó.
  app.delete('/api/albums/:id', requireRole('teacher', 'admin'), (req, res) => {
    if (chanNeuChiXemAnh(req, res)) return;
    const album = db.first('albums', 'SELECT * FROM albums WHERE id = ?', [req.params.id]);
    if (!album) return res.status(404).json({ error: 'Không tìm thấy album' });
    if (!quyenAlbum(req.user, album).xoaAlbum) {
      return res.status(403).json({ error: 'Chỉ cô phụ trách nhóm, người tạo album hoặc quản trị mới xóa được album' });
    }
    // Đọc thẳng, KHÔNG qua `photosOf`: tấm đang cất (L37) cũng đi theo album,
    // bỏ sót là tệp ảnh mặt trẻ mồ côi trên đĩa.
    const photos = db.all('album_photos', 'SELECT * FROM album_photos WHERE albumId = ?', [album.id]);
    db.remove('albums', album.id);   // ảnh trong bảng con tự xóa theo ràng buộc khóa ngoại
    removeFiles(photos);
    db.audit(req.user.id, 'album-delete', album.id, { title: album.title });
    res.json({ ok: true });
  });
};
