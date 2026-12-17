// THÔNG BÁO ĐẨY — đăng ký máy, khoá công khai, gửi thử (Đ137).
//
// Việc gửi thật nằm ở lib/day.js và được gọi từ lib/thong-bao-be.js mỗi khi
// có thông báo riêng cho một bé. Ở đây chỉ là phần trình duyệt nói chuyện với
// máy chủ: "đây là địa chỉ đẩy của máy tôi", "xoá địa chỉ này đi", "gửi thử
// một cái xem máy có nhận không".
const day = require('../lib/day');
const db = require('../lib/db');
const baoNT = require('../lib/bao-nha-truong');
const tbnv = require('../lib/thong-bao-nv');
const modules = require('../lib/modules');
const { requireRole } = require('../lib/auth');

// LOẠI TIN ĐẨY MÀ TÀI KHOẢN NÀY THẬT SỰ SẼ NHẬN (Đ157).
//
// MỘT CHỖ QUYẾT, MÀN HÌNH NGHE THEO.
//
// Trước đợt này màn Cài đặt tự kể tên chức vụ ra ở phía trình duyệt để quyết
// ẩn hay hiện thẻ "Thông báo trên điện thoại" — tức là hai chỗ cùng nói một
// chuyện, và hai chỗ thì sẽ trôi khỏi nhau. Đ145 đã phải gỡ một lời hứa suông
// sinh ra đúng theo kiểu ấy: thẻ mời cô bật, mà không đường nào gửi tin cho cô.
//
// Nay chỉ máy chủ trả lời, và nó trả lời bằng cách LIỆT KÊ những gì sẽ tới —
// danh sách rỗng thì thẻ biến mất. Thêm một loại tin cho ai đó mà quên sửa
// đây thì thẻ vẫn im, chứ không hứa nhầm; quên theo hướng đóng lại.
function loaiTinCua(user) {
  if (!user) return [];
  if (user.role === 'parent') {
    return [
      'ảnh con tới lớp',
      'nhật ký ngày của con',
      'cân đo, sức khoẻ',
      'album mới có ảnh con',
      'tin nhắn từ cô và văn phòng',
      'báo cáo học tập của con',
    ];
  }
  // CÔ (Đ260c): chuông riêng của cô (lib/thong-bao-nv.js) đẩy về máy cô mọi
  // loại tin trong `tbnv.LOAI` — và danh sách ở đây đọc đúng bảng ấy, nên
  // thêm một loại tin là thẻ tự kể thêm, không phải nhớ sửa hai chỗ.
  //
  // Quản trị thì KHÔNG đổi: các loại tin mới chỉ vào chuông trong app của văn
  // phòng và quản lý, không đẩy về máy (văn phòng chưa có đường đẩy ở
  // lib/db.js); loại tin quản lý vẫn được đẩy là đúng các dòng bên dưới.
  if (user.role === 'teacher') return tbnv.nhanDayCuaCo();
  if (user.role !== 'admin') return [];
  const cv = db.chucVu(user);
  const ds = [];
  if (cv === null || baoNT.CHUC_VU_NHAN.includes(cv)) {
    ds.push('báo cáo học tập cô gửi chờ duyệt', 'đề xuất sửa kế hoạch cô gửi chờ duyệt');
    // Bộ quét ưu đãi của Học phí gửi "Có ưu đãi học phí sắp hết hạn" tới đúng
    // nhóm này (`baoNT.guiChoQuanLyCuaBe`) từ lâu mà danh sách chưa nói (Đ257E).
    if (modules.dangBat('hocphi')) ds.push('ưu đãi học phí sắp hết hạn');
  }
  // NGƯỜI LO TIỀN (Đ257): bộ quét hạn nộp của phân hệ Học phí gửi "Có khoản
  // thu sắp tới hạn" qua `baoNT.guiChoNguoiLoTienCuaBe` — tới kế toán, và tới
  // cả ban giám hiệu lẫn quản lý cơ sở. Với kế toán đây là dòng DUY NHẤT.
  // Học phí tắt thì bộ quét không gửi gì, nên cũng không hứa.
  if ((cv === null || baoNT.CHUC_VU_LO_TIEN.includes(cv)) && modules.dangBat('hocphi')) {
    ds.push('khoản thu sắp tới hạn nộp');
  }
  return ds;
}

// AI ĐƯỢC XEM VÀ DỌN ĐƯỜNG ĐẨY CỦA CẢ TRƯỜNG.
//
// HẸP HƠN "đặt nếp làm việc" của Đ156, và cố ý: mốc giờ rà soát là việc hằng
// ngày của văn phòng, còn khoá VAPID là một BÍ MẬT CHUNG của cả trường — đổi
// nó là bắt mấy trăm gia đình bật lại thông báo. Chú thích chức vụ Văn phòng
// cơ sở ở `lib/db.js` nói thẳng "KHÔNG đụng tài khoản"; khoá đẩy nằm cùng
// nhóm ấy, không nằm cùng nhóm với sổ điểm danh.
//
// Ba nhóm đi qua được — quản trị chưa khai chức vụ, ban giám hiệu, quản lý cơ
// sở — và cả ba đều có `api: null`, nên tầng chức vụ không chặn họ ở đường
// `/api/push/...`. Danh sách này TRÙNG với `baoNT.CHUC_VU_NHAN`. Kế toán bật
// được thông báo trên máy mình để nhận tin nhắc hạn nộp (Đ257), nhưng KHÔNG
// thuộc nhóm giữ khoá.
function chiNguoiGiuKhoa(req, res) {
  const cv = db.chucVu(req.user);
  if (req.user.role !== 'admin' || (cv !== null && !baoNT.CHUC_VU_NHAN.includes(cv))) {
    res.status(403).json({
      error: 'Phần thông báo đẩy của cả trường do ban giám hiệu hoặc quản lý cơ sở giữ.',
    });
    return true;
  }
  return false;
}

// QUẢN LÝ MỘT CƠ SỞ CHỈ THẤY VÀ GỠ MÁY CỦA NGƯỜI THUỘC CƠ SỞ MÌNH (L27, Đ289 —
// chủ dự án quyết 17/12). Trước đó đường quản trị đẩy chỉ hỏi chức vụ: quản lý
// cơ sở 2 đọc được tên đăng nhập phụ huynh cơ sở 1 và tắt được máy của họ.
//
// Phụ huynh thuộc cơ sở có ÍT NHẤT MỘT con đang học ở đó — hỏi đúng luật quyền
// của bé (`canAccessStudent`). Cô thuộc cơ sở của nhóm cô đang phụ trách. Nhân
// viên quản trị thuộc cơ sở được gán; quản trị toàn trường không thuộc cơ sở
// nào nên chỉ người toàn trường thấy.
function thuocCoSoCua(nguoiXem, coSo, u) {
  if (!u) return false;
  if (u.role === 'parent') return db.studentsOf(u).some(be => db.canAccessStudent(nguoiXem, be.id));
  if (u.role === 'teacher') return db.classIdsOfTeacher(u.id).some(c => db.campusOfClass(c) === coSo);
  return u.role === 'admin' && db.campusOfUser(u.id) === coSo;
}

// Mốc tạo của phiên đang gọi (`sessions.createdAt`) — thứ nối một đăng ký đẩy
// với phiên đăng nhập của máy đó (Đ255, xem `guiChoNguoi` ở lib/day.js).
// `attachUser` đã đọc sẵn dòng phiên (Đ261b): bảng chỉ lưu mã băm của token,
// nên tra lại bằng token thô ở đây sẽ không thấy gì.
function mocPhien(req) {
  return Number.isFinite(req.sessionCreatedAt) ? req.sessionCreatedAt : null;
}

module.exports = (app) => {
  app.get('/api/push/trang-thai', (req, res) => {
    const loaiTin = loaiTinCua(req.user);
    res.json({
      coGoiDay: day.coGoiDay(),
      soMay: day.soMayCua(req.user.id),
      // `batDuoc` là câu trả lời DUY NHẤT mà màn Cài đặt cần: có loại tin nào
      // thật sự sẽ tới máy này không. Rỗng thì thẻ không hiện.
      batDuoc: loaiTin.length > 0,
      loaiTin,
    });
  });

  app.get('/api/push/khoa-cong-khai', (req, res) => {
    const khoa = day.khoaCongKhai();
    if (!khoa) {
      return res.status(503).json({ error: 'Máy chủ chưa có phần gửi thông báo đẩy — nhờ nhà trường kiểm tra cài đặt.' });
    }
    res.json({ khoa });
  });

  app.post('/api/push/dang-ky', (req, res) => {
    const r = day.dangKy(req.user.id, (req.body || {}).subscription, mocPhien(req));
    if (!r.ok) return res.status(400).json({ error: r.loi });
    res.json({ ok: true, soMay: day.soMayCua(req.user.id) });
  });

  // NỐI ĐĂNG KÝ ĐẨY CỦA MÁY NÀY VỚI PHIÊN VỪA ĐĂNG NHẬP (Đ255).
  //
  // App tự gọi mỗi lần mở và sau mỗi lần đăng nhập, khi trình duyệt còn giữ
  // đăng ký đẩy. Không tạo đăng ký mới: `conDangKy: false` nghĩa là máy chủ
  // không có dòng nào của ĐÚNG người này cho địa chỉ ấy, và muốn nhận tin thì
  // phải tự bấm "Bật trên máy này". Thiếu hay sai địa chỉ cũng trả lời như
  // vậy — đây là lời gọi nền, không có ai đứng đọc câu báo lỗi.
  app.post('/api/push/dong-bo', (req, res) => {
    const r = day.noiLaiPhien(req.user.id, (req.body || {}).endpoint, mocPhien(req));
    res.json({ ok: true, conDangKy: r.conDangKy });
  });

  app.delete('/api/push/dang-ky', (req, res) => {
    const r = day.huyDangKy(req.user.id, (req.body || {}).endpoint || req.query.endpoint);
    if (!r.ok) return res.status(400).json({ error: r.loi });
    res.json({ ok: true, soMay: day.soMayCua(req.user.id) });
  });

  // ------------------------------------------------------------------------
  // QUẢN TRỊ ĐƯỜNG ĐẨY (Đ157)
  // ------------------------------------------------------------------------

  // Các máy đã đăng ký — ai bật, từ bao giờ, dịch vụ nào, lần gửi cuối có lỗi
  // gì. Trước đợt này bảng `push_dang_ky` không có màn nào để xem hay dọn; nó
  // chỉ tự xoá khi dịch vụ đẩy trả 404/410.
  app.get('/api/push/quan-tri', requireRole('admin'), (req, res) => {
    if (chiNguoiGiuKhoa(req, res)) return;
    const coSo = db.phamViCoSo(req.user);
    // Lọc SAU khi lấy cả trường, nên lấy rộng hơn rồi mới cắt 200: lấy 200 máy
    // mới nhất của cả trường rồi lọc là quản lý cơ sở thiếu máy của mình.
    let danhSach = day.danhSachDangKy({ soLuong: coSo === null ? 200 : 5000 });
    if (coSo !== null) {
      const nguoi = new Map();
      const thuoc = (uid) => {
        if (!nguoi.has(uid)) nguoi.set(uid, thuocCoSoCua(req.user, coSo, db.findUser(uid)));
        return nguoi.get(uid);
      };
      danhSach = danhSach.filter(x => thuoc(x.userId)).slice(0, 200);
    }
    res.json({ coGoiDay: day.coGoiDay(), danhSach, doiKhoaDuoc: coSo === null });
  });

  // ĐỔI KHOÁ VAPID — việc hiếm, và tốn.
  //
  // Bắt gõ lại đúng chữ "DOI KHOA" chứ không chỉ một nút bấm: đổi khoá là MỌI
  // máy đang bật thông báo phải tự bật lại, kể cả điện thoại của mấy trăm gia
  // đình. Một cú bấm nhầm ở đây thì cả trường im lặng cho tới khi từng nhà mở
  // Cài đặt ra bật lại — mà chẳng ai báo cho họ biết là phải làm thế.
  app.post('/api/push/doi-khoa', requireRole('admin'), (req, res) => {
    if (chiNguoiGiuKhoa(req, res)) return;
    if (db.phamViCoSo(req.user) !== null) {
      return res.status(403).json({
        error: 'Đổi khoá thông báo ảnh hưởng tới mọi cơ sở, nên chỉ hiệu trưởng hoặc '
          + 'quản trị toàn trường làm được. Xin liên hệ ban giám hiệu.',
      });
    }
    if (String((req.body || {}).xacNhan || '').trim() !== 'DOI KHOA') {
      return res.status(400).json({
        error: 'Đổi khoá là mọi máy đang bật thông báo phải bật lại từ đầu, kể cả '
          + 'điện thoại của gia đình. Gõ đúng chữ DOI KHOA để xác nhận.',
      });
    }
    const r = day.doiKhoa();
    if (!r.ok) return res.status(503).json({ error: r.loi });
    db.audit(req.user.id, 'push-doi-khoa', null, { soMayPhaiDangKyLai: r.soMayPhaiDangKyLai });
    res.json({ ok: true, soMayPhaiDangKyLai: r.soMayPhaiDangKyLai });
  });

  // Gỡ mọi máy của một người — nghỉ việc, hoặc mất điện thoại.
  app.post('/api/push/quan-tri/go', requireRole('admin'), (req, res) => {
    if (chiNguoiGiuKhoa(req, res)) return;
    const userId = String((req.body || {}).userId || '').trim();
    if (!userId) return res.status(400).json({ error: 'Thiếu mã tài khoản' });
    const u = db.findUser(userId);
    if (!u) return res.status(404).json({ error: 'Không tìm thấy tài khoản này' });
    const coSo = db.phamViCoSo(req.user);
    if (coSo !== null && !thuocCoSoCua(req.user, coSo, u)) {
      return res.status(403).json({
        error: 'Người này không thuộc cơ sở của tài khoản đang dùng, nên không gỡ máy của họ '
          + 'được. Xin nhờ ban giám hiệu làm giúp.',
      });
    }
    const r = day.xoaDangKyCua(userId);
    if (!r.ok) return res.status(400).json({ error: r.loi });
    db.audit(req.user.id, 'push-go-may', userId, { daXoa: r.daXoa });
    res.json({ ok: true, daXoa: r.daXoa });
  });

  // Gửi thử tới chính máy của người bấm — để biết đường đẩy có thông không.
  app.post('/api/push/thu', async (req, res) => {
    if (!day.coGoiDay()) {
      return res.status(503).json({ error: 'Máy chủ chưa có phần gửi thông báo đẩy' });
    }
    const r = await day.guiChoNguoi(req.user.id, {
      tieuDe: 'CASA Mầm non',
      // "Tin về con" chỉ đúng với gia đình; kế toán, ban giám hiệu, quản lý
      // cơ sở cũng bấm Gửi thử được (Đ257) và họ nhận tin của nhà trường.
      noiDung: req.user.role === 'parent'
        ? 'Thông báo thử — máy này đã nhận được. Từ giờ có tin về con là máy sẽ báo.'
        : 'Thông báo thử — máy này đã nhận được. Từ giờ có tin của nhà trường là máy sẽ báo.',
      hash: '#/settings',
    });
    res.json({ ok: true, ...r });
  });
};
