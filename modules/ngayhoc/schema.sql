-- NGÀY HỌC & THỨ BẢY — hai lớp phủ lên lịch mặc định thứ Hai – thứ Sáu.
--
-- Không có dòng nào ở đây (hoặc phân hệ tắt) thì mọi chỗ hỏi lib/ngay-hoc.js
-- nhận đúng thứ Hai – thứ Sáu, y như trước khi có phân hệ này.
--
-- KHÔNG CÓ CỘT SỐ NÀO, cố ý: mọi giá trị là chữ, '' nghĩa là "không đặt".

-- NGÀY HỌC BÙ cho cả trường hoặc một cơ sở. Chỉ thứ Bảy hoặc Chủ nhật.
-- campusId = '' là cả trường, cùng quy ước với lich_nghi_truong.
CREATE TABLE IF NOT EXISTS ngayhoc_bu (
  id          TEXT PRIMARY KEY,
  ngay        TEXT NOT NULL,                 -- YYYY-MM-DD
  campusId    TEXT NOT NULL DEFAULT '',
  ten         TEXT NOT NULL,
  ghiChu      TEXT NOT NULL DEFAULT '',
  nguoiTao    TEXT,
  taoLuc      TEXT,
  capNhatLuc  TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ngayhoc_bu_ngay ON ngayhoc_bu(ngay, campusId);

-- ĐỢT HỌC THỨ BẢY của một cơ sở, ví dụ "Ngoại khoá thứ Bảy HK1". Văn phòng
-- tạo một đợt cho mỗi học kỳ rồi tích chọn bé, không nhập từng dòng cho từng bé.
CREATE TABLE IF NOT EXISTS ngayhoc_dot (
  id          TEXT PRIMARY KEY,
  ten         TEXT NOT NULL,
  campusId    TEXT NOT NULL,
  tuNgay      TEXT NOT NULL,
  denNgay     TEXT NOT NULL,
  ghiChu      TEXT NOT NULL DEFAULT '',
  nguoiTao    TEXT,
  taoLuc      TEXT,
  capNhatLuc  TEXT
);
CREATE INDEX IF NOT EXISTS idx_ngayhoc_dot_khoang ON ngayhoc_dot(tuNgay, denNgay);

-- BÉ TRONG ĐỢT. tuNgay / denNgay = '' là theo đợt. Gỡ một bé đã qua ít nhất
-- một thứ Bảy thì đặt denNgay = hôm qua chứ không xoá dòng, để các thứ Bảy đã
-- qua vẫn là ngày học khi xem lại hay xuất báo cáo.
CREATE TABLE IF NOT EXISTS ngayhoc_dot_be (
  dotId       TEXT NOT NULL,
  studentId   TEXT NOT NULL,
  tuNgay      TEXT NOT NULL DEFAULT '',
  denNgay     TEXT NOT NULL DEFAULT '',
  nguoiThem   TEXT,
  themLuc     TEXT,
  PRIMARY KEY (dotId, studentId)
);
CREATE INDEX IF NOT EXISTS idx_ngayhoc_dot_be_be ON ngayhoc_dot_be(studentId);
