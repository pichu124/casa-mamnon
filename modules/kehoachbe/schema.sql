-- KẾ HOẠCH CỦA BÉ — kế hoạch tháng cho TỪNG BÉ, có phê duyệt.
--
-- KHÁC VỚI PHÂN HỆ "KẾ HOẠCH GIÁO DỤC" ĐANG CÓ
--
-- App đã có phân hệ lõi `kehoach` (/api/plans): kế hoạch tháng của CẢ NHÓM —
-- chủ đề, mục tiêu chung, việc từng tuần. Phân hệ này là chuyện khác: kế hoạch
-- của TỪNG BÉ, chia theo góc lĩnh vực, và có một người duyệt.
--
-- Hai cái đứng cạnh nhau được vì chúng trả lời hai câu khác nhau: "tháng này
-- lớp làm gì" và "tháng này cô định làm gì cùng bé này". Đường dẫn, mã phân
-- hệ và tên hiển thị đều tách hẳn để không ai nhầm hai ô trên màn hình.
--
-- HAI BẢNG, VÌ MỘT BÉ MỘT THÁNG CÓ NHIỀU MỤC
--
--   kehoachbe_ke  — một bé, một tháng, một bản. Giữ trạng thái duyệt.
--   kehoachbe_muc — từng mục theo góc lĩnh vực, và kết quả nhìn lại cuối tháng.
--
-- BA GIÁ TRỊ CỦA VIỆC DUYỆT, KHÔNG PHẢI HAI
--
-- 'nhap' (cô còn đang soạn) · 'cho-duyet' (đã gửi, quản lý chưa xem) ·
-- 'da-duyet' · 'tra-lai' (quản lý đã xem và gửi lại kèm ý kiến). Gộp "chưa ai
-- xem" với "đã xem và không đồng ý" vào một giá trị là cô không biết mình đang
-- chờ hay đang phải sửa.
CREATE TABLE IF NOT EXISTS kehoachbe_ke (
  id         TEXT PRIMARY KEY,
  studentId  TEXT NOT NULL,
  classId    TEXT NOT NULL,           -- chụp lại lúc lập, không suy ra lúc đọc
  thang      TEXT NOT NULL,           -- YYYY-MM
  trangThai  TEXT NOT NULL DEFAULT 'nhap',
  coLap      TEXT,
  lapLuc     TEXT,
  guiLuc     TEXT,
  nguoiDuyet TEXT,
  duyetLuc   TEXT,
  yKienDuyet TEXT NOT NULL DEFAULT '',
  capNhatLuc TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_mot_be_mot_thang ON kehoachbe_ke(studentId, thang);
CREATE INDEX IF NOT EXISTS kehoachbe_ke_theo_nhom ON kehoachbe_ke(classId, thang);

-- CUỐI THÁNG NHÌN LẠI, KHÔNG PHẢI CUỐI THÁNG CHẤM ĐIỂM.
--
-- Nhà trường mô tả bước cuối tháng bằng một cặp từ đúng/sai rồi ôn tiếp. Vế
-- "ôn tiếp" giữ nguyên tinh thần, vế đúng/sai thì không: `ketQua` dùng ĐÚNG
-- NĂM TRẠNG THÁI của phân hệ Hành trình học tập (chua-day · chua-quan-sat-thay
-- · dang-hinh-thanh · da-vung · vuot-troi), và không có giá trị nào là một
-- trong cặp từ kia.
--
-- "Ôn tiếp" thành cột `tiepTucThangSau` — một ô tích trung tính, và cũng chính
-- là việc-làm-tiếp mà QUY TẮC 5 đòi hỏi: nhìn lại xong thì có một hành động cụ
-- thể cho tháng sau, chứ không dừng ở một lời nhận xét.
CREATE TABLE IF NOT EXISTS kehoachbe_muc (
  id              TEXT PRIMARY KEY,
  keId            TEXT NOT NULL,
  gocLinhVuc      TEXT NOT NULL,
  noiDung         TEXT NOT NULL,
  ketQua          TEXT NOT NULL DEFAULT '',
  nhanXet         TEXT NOT NULL DEFAULT '',
  tiepTucThangSau INTEGER NOT NULL DEFAULT 0,
  capNhatLuc      TEXT
);
CREATE INDEX IF NOT EXISTS kehoachbe_muc_theo_ke ON kehoachbe_muc(keId);

-- ĐỢT 2 (phản hồi nhà trường 07/09): "Từ những tên bài học có sẵn GV sẽ tích
-- chọn trong tháng đó HS sẽ được học những bài nào, cần ôn tập thêm hay mở
-- rộng thêm."
--
-- Ba bảng mới, KHÔNG đổi cột bảng cũ (`kehoachbe_ke`, `kehoachbe_muc` giữ
-- nguyên — ô chữ tự do vẫn là một cách lập kế hoạch hợp lệ, chỉ không còn là
-- cách duy nhất).
--
-- DANH MỤC BÀI HỌC theo góc lĩnh vực. Văn phòng / quản lý soạn; cô chỉ đọc và
-- tích. Bộ mặc định theo tinh thần Montessori được nạp LƯỜI ở routes.js khi
-- bảng còn trống — không INSERT trong tệp này, vì tệp này chạy mỗi lần khởi
-- động và bộ kiểm tra lược đồ chỉ nhận CREATE.
--
-- `active = 0` là ẨN, không xoá: bài đã tích trong kế hoạch tháng cũ vẫn phải
-- hiện đúng tên.
CREATE TABLE IF NOT EXISTS kehoachbe_baihoc (
  id         TEXT PRIMARY KEY,
  gocLinhVuc TEXT NOT NULL,
  ten        TEXT NOT NULL,
  moTa       TEXT NOT NULL DEFAULT '',
  thuTu      INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1,
  nguoiTao   TEXT,
  taoLuc     TEXT
);
CREATE INDEX IF NOT EXISTS kehoachbe_baihoc_theo_goc ON kehoachbe_baihoc(gocLinhVuc, active, thuTu);

-- BÀI ĐÃ TÍCH cho một kế hoạch. `nhan` là một trong ba chữ của nhà trường:
-- 'hoc-moi' · 'on-tap' · 'mo-rong'.
--
-- NHÌN LẠI CUỐI THÁNG CHO TỪNG BÀI: HAI MỨC, CHỮ TRUNG TÍNH.
-- `ketQua` chỉ nhận 'da-thay' ("Đã thấy con làm được") hoặc 'tiep-tuc'
-- ("Tiếp tục cùng con"). Không có giá trị nào là một trong cặp từ đúng/sai —
-- cùng lý do đã ghi ở bảng `kehoachbe_muc` phía trên (QUY TẮC 2). Bài
-- 'tiep-tuc' tự được gợi ý khi lập kế hoạch tháng sau — đó là việc-làm-tiếp
-- của QUY TẮC 5, không phải một dấu trừ.
CREATE TABLE IF NOT EXISTS kehoachbe_muc_bai (
  id              TEXT PRIMARY KEY,
  keId            TEXT NOT NULL,
  baiHocId        TEXT NOT NULL,
  nhan            TEXT NOT NULL DEFAULT 'hoc-moi',
  ketQua          TEXT NOT NULL DEFAULT '',
  nhanXet         TEXT NOT NULL DEFAULT '',
  tiepTucThangSau INTEGER NOT NULL DEFAULT 0,
  capNhatLuc      TEXT
);
CREATE INDEX IF NOT EXISTS kehoachbe_muc_bai_theo_ke ON kehoachbe_muc_bai(keId);

-- ĐỀ XUẤT SỬA KẾ HOẠCH ĐÃ DUYỆT. Nhà trường: "Khi có điều chỉnh khác lộ trình
-- ban đầu thì có quyền đề xuất sửa, ghi rõ lý do rồi quản lý mới phê duyệt."
--
-- Kế hoạch đã duyệt thì cô không sửa thẳng. Cô gửi một đề xuất (bắt buộc có
-- `lyDo`), quản lý duyệt hoặc từ chối. Duyệt thì kế hoạch MỞ LẠI cho cô sửa
-- (về 'nhap'), và dòng đề xuất này chính là vết ghi vì sao nó được mở lại.
CREATE TABLE IF NOT EXISTS kehoachbe_de_xuat (
  id         TEXT PRIMARY KEY,
  keId       TEXT NOT NULL,
  coDeXuat   TEXT NOT NULL,
  lyDo       TEXT NOT NULL,
  noiDung    TEXT NOT NULL DEFAULT '',   -- mỗi dòng một ý muốn đổi
  trangThai  TEXT NOT NULL DEFAULT 'cho-duyet',  -- cho-duyet | da-duyet | tu-choi
  nguoiDuyet TEXT,
  duyetLuc   TEXT,
  yKien      TEXT NOT NULL DEFAULT '',
  taoLuc     TEXT
);
CREATE INDEX IF NOT EXISTS kehoachbe_de_xuat_theo_ke ON kehoachbe_de_xuat(keId, taoLuc DESC);

-- GÓP Ý 06/10 (mục 6): MỖI CHƯƠNG TRÌNH TỰ LƯU NHÁP VÀ TỰ GỬI DUYỆT.
--
-- Nhà trường: ba tab Montessori & Kỹ năng sống / Cambridge / Thể chất, mỗi tab
-- do một cô khác soạn, và tab nào cũng có "Lưu nháp" và "Gửi quản lý duyệt".
-- Bảng `kehoachbe_ke` chỉ có MỘT trạng thái cho cả bé cả tháng: cô Montessori
-- gửi duyệt là phần Cambridge của cô nước ngoài khoá theo, và ngược lại.
--
-- Bảng phụ này giữ trạng thái RIÊNG từng chương trình (mã của lib/nhom-co.js).
-- Không đổi cột bảng cũ. Kế hoạch chưa có dòng nào ở đây thì đọc như cũ: phần
-- nào có nội dung mang trạng thái của cả bản. `kehoachbe_ke.trangThai` vẫn
-- được giữ đồng bộ (gộp từ ba phần) cho mọi chỗ đang đọc nó.
CREATE TABLE IF NOT EXISTS kehoachbe_ke_ct (
  keId        TEXT NOT NULL,
  chuongTrinh TEXT NOT NULL,          -- chu-nhiem | nuoc-ngoai | the-chat
  trangThai   TEXT NOT NULL DEFAULT 'nhap',
  coLap       TEXT,
  guiLuc      TEXT,
  nguoiDuyet  TEXT,
  duyetLuc    TEXT,
  yKienDuyet  TEXT NOT NULL DEFAULT '',
  capNhatLuc  TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_ke_ct_mot ON kehoachbe_ke_ct(keId, chuongTrinh);
CREATE INDEX IF NOT EXISTS kehoachbe_ke_ct_trang_thai ON kehoachbe_ke_ct(trangThai, guiLuc);

-- KHO BÀI THEO LỨA TUỔI (góp ý 06/10, mục 6): "Được quản lý tách biệt theo độ
-- tuổi (Lứa 3-4 tuổi, Lứa 4-5 tuổi, Lứa 5-6 tuổi)". Một bài dùng được cho nhiều
-- lứa nên là bảng phụ, không phải một cột. Bài KHÔNG có dòng nào ở đây = dùng
-- theo lứa mặc định của lĩnh vực con, không có thì cho mọi lứa mẫu giáo (3–6
-- tuổi) — xem `luaApDung` ở routes.js.
CREATE TABLE IF NOT EXISTS kehoachbe_baihoc_lua (
  baiHocId TEXT NOT NULL,
  lua      TEXT NOT NULL              -- 0-3 | 3-4 | 4-5 | 5-6
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_baihoc_lua_mot ON kehoachbe_baihoc_lua(baiHocId, lua);

-- ĐỀ XUẤT SỬA MỘT CHƯƠNG TRÌNH. Đề xuất cũ (không có dòng ở đây) mở lại cả bản
-- như trước; đề xuất mới chỉ mở lại đúng phần chương trình cô xin sửa.
CREATE TABLE IF NOT EXISTS kehoachbe_de_xuat_ct (
  deXuatId    TEXT NOT NULL,
  chuongTrinh TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_de_xuat_ct_mot ON kehoachbe_de_xuat_ct(deXuatId);

-- NHÌN LẠI CUỐI THÁNG TỪNG BÀI BẰNG KÝ TỰ QUY ƯỚC (góp ý 06/10, mục 7 — chủ dự
-- án chốt 06/10: giữ NĂM trạng thái trung tính, hiện kèm chữ M/S/W/N/NA).
--
-- `mucDo` là một trong năm mã của Hành trình học tập (chua-day ·
-- chua-quan-sat-thay · dang-hinh-thanh · da-vung · vuot-troi). `tiepTuc` là
-- lựa chọn "Tiếp tục ở tháng sau" của nhà trường: 'hoc-moi' (tháng này bé nghỉ,
-- chưa học — tháng sau DẠY MỚI), 'on-tap' (tháng sau ÔN TẬP) hoặc 'mo-rong'
-- (tháng sau MỞ RỘNG — góp ý 20/10, N6); rỗng là không mang sang. Bảng phụ,
-- khoá theo dòng bài của kế hoạch — không đổi cột `kehoachbe_muc_bai`; cột `ketQua` hai mức cũ vẫn được giữ đồng bộ cho mọi chỗ
-- đang đọc nó (gợi ý tháng sau, báo cáo học tập).
CREATE TABLE IF NOT EXISTS kehoachbe_bai_muc_do (
  mucBaiId   TEXT PRIMARY KEY,
  mucDo      TEXT NOT NULL DEFAULT '',
  tiepTuc    TEXT NOT NULL DEFAULT '',
  nguoiGhi   TEXT,
  capNhatLuc TEXT
);

-- LĨNH VỰC CON CỦA KHO BÀI (góp ý 20/10): một tầng xếp mục NẰM TRÊN góc, không
-- thay góc. Cambridge chia "Communication and Language" / "Maths" / "Let's
-- Explore" (và "Tiếng Anh" cho nhà trẻ), Thể chất chia vận động thô / tinh.
-- Danh sách mã ở `LINH_VUC_CON` trong routes.js. Bài KHÔNG có dòng ở đây là
-- "chưa xếp mục" — đúng như mọi bài đang có hôm nay.
CREATE TABLE IF NOT EXISTS kehoachbe_baihoc_con (
  baiHocId   TEXT PRIMARY KEY,
  linhVucCon TEXT NOT NULL,
  capNhatLuc TEXT
);

-- DẤU ĐÃ NẠP của từng đợt bài mẫu (vd kho nhà trẻ). Có dòng = đợt ấy đã nạp
-- một lần, không bao giờ nạp lại — bài văn phòng đã ẩn thì không sống lại khi
-- khởi động lại.
CREATE TABLE IF NOT EXISTS kehoachbe_dot_nap (
  dot TEXT PRIMARY KEY,
  luc TEXT
);

-- BẢN MỚI ĐI KÈM ĐỀ XUẤT SỬA (góp ý 18/11). Cô sửa thẳng trên danh sách đã duyệt
-- (đổi nhãn, bỏ bài, thêm bài, sửa "Việc khác") rồi gửi; bản đó nằm ở đây cho
-- tới khi quản lý đồng ý — gia đình đọc `kehoachbe_muc_bai` / `kehoachbe_muc`,
-- nên trong lúc chờ gia đình vẫn thấy bản cũ. Đề xuất KHÔNG có dòng ở đây là
-- đề xuất đời cũ: đồng ý thì mở lại phần đó về nháp như trước.
--   banJSON   = {baiHoc:[{baiHocId,nhan}], muc:[{gocLinhVuc,noiDung}]}
--   banCuJSON = ảnh chụp bản đã duyệt bị thay, ghi lúc đồng ý (kèm mức độ đã
--               nhìn lại) — bài bị bỏ không mất dấu phần nhìn lại.
CREATE TABLE IF NOT EXISTS kehoachbe_de_xuat_ban (
  deXuatId    TEXT PRIMARY KEY,
  chuongTrinh TEXT NOT NULL,
  banJSON     TEXT NOT NULL,
  banCuJSON   TEXT NOT NULL DEFAULT '',
  taoLuc      TEXT
);

-- MÔN CAMBRIDGE CƠ SỞ KHÔNG DẠY (góp ý 18/11): một cơ sở chỉ dạy tiếng Anh thì
-- hiệu trưởng tắt Maths / Let's Explore trong kho bài của cơ sở đó. Có dòng =
-- môn đang tắt; bật lại = bỏ dòng cấu hình này. Không đụng tới bài nào trong kho
-- và không đụng tới kế hoạch nào đã lập — bài đã tích từ trước vẫn hiện.
CREATE TABLE IF NOT EXISTS kehoachbe_tat_mon_coso (
  campusId   TEXT NOT NULL,
  linhVucCon TEXT NOT NULL,
  nguoiTat   TEXT,
  tatLuc     TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_tat_mon_coso_mot ON kehoachbe_tat_mon_coso(campusId, linhVucCon);

-- ĐÃ BÁO GIA ĐÌNH (Đ264a): phần kế hoạch nào đã có tin "đã được duyệt" gửi
-- gia đình. Có dòng = đã báo, không báo lại khi phần ấy được mở lại theo đề
-- xuất sửa rồi duyệt lần nữa. Chỉ là dấu, không chứa nội dung kế hoạch.
CREATE TABLE IF NOT EXISTS kehoachbe_bao_gia_dinh (
  keId        TEXT NOT NULL,
  chuongTrinh TEXT NOT NULL,
  baoLuc      TEXT,
  PRIMARY KEY (keId, chuongTrinh)
);

-- LỘ TRÌNH CAMBRIDGE THEO TUẦN (Đ275): mỗi learning statement là MỘT dòng
-- `kehoachbe_baihoc` thường (góc cambridge, đúng một lứa, đúng một môn) — nhờ
-- vậy kế hoạch tháng, duyệt, nhìn lại, báo cáo dùng lại nguyên vẹn. Ba bảng
-- dưới đây chỉ mang phần "lộ trình". Bỏ = cột `active = 0`, không xoá dòng.
--
-- TUẦN: một làn = (lua, linhVucCon). Tuần từ tệp có `tuanChung` (khoá nạp
-- lại); tuần trường chèn thêm (ôn tập, kiểm tra) có `tuanChung` NULL.
-- `ten` rỗng = nhãn "Block b · Tuần t".
CREATE TABLE IF NOT EXISTS kehoachbe_lotrinh_tuan (
  id         TEXT PRIMARY KEY,
  lua        TEXT NOT NULL,
  linhVucCon TEXT NOT NULL,
  thuTu      INTEGER NOT NULL DEFAULT 0,
  ten        TEXT NOT NULL DEFAULT '',
  soBlock    INTEGER,
  soTuan     INTEGER,
  tuanChung  INTEGER,
  active     INTEGER NOT NULL DEFAULT 1,
  nguoiTao   TEXT,
  taoLuc     TEXT,
  capNhatLuc TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_lotrinh_tuan_goc ON kehoachbe_lotrinh_tuan(lua, linhVucCon, tuanChung);
CREATE INDEX IF NOT EXISTS kehoachbe_lotrinh_tuan_lan ON kehoachbe_lotrinh_tuan(lua, linhVucCon, thuTu);

-- MỤC TIÊU: phần Cambridge của một dòng `kehoachbe_baihoc`. Mã / nhóm / mảng /
-- lứa / môn chụp lúc tạo và không đổi (sửa bài thường từ chối dòng này).
-- `ma` rỗng = mục trường tự gõ thêm.
CREATE TABLE IF NOT EXISTS kehoachbe_lotrinh_muctieu (
  baiHocId   TEXT PRIMARY KEY,
  lua        TEXT NOT NULL,
  linhVucCon TEXT NOT NULL,
  ma         TEXT NOT NULL DEFAULT '',
  nhom       TEXT NOT NULL DEFAULT '',
  mang       TEXT NOT NULL DEFAULT '',
  nguon      TEXT NOT NULL DEFAULT 'tep',
  taoLuc     TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_lotrinh_muctieu_ma ON kehoachbe_lotrinh_muctieu(lua, ma) WHERE ma <> '';
CREATE INDEX IF NOT EXISTS kehoachbe_lotrinh_muctieu_lan ON kehoachbe_lotrinh_muctieu(lua, linhVucCon);

-- MỤC TIÊU TRONG TUẦN. `loai`: focus | ongoing | partial | '' — thuộc tính của
-- CẶP (tuần, mục tiêu). `active = 0` = đã bỏ khỏi tuần: nạp lại cùng tệp KHÔNG
-- bật lại. "Chưa xếp tuần" không lưu — suy ra từ bảng này.
CREATE TABLE IF NOT EXISTS kehoachbe_lotrinh_tuan_muc (
  tuanId     TEXT NOT NULL,
  baiHocId   TEXT NOT NULL,
  loai       TEXT NOT NULL DEFAULT '',
  thuTu      INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1,
  nguon      TEXT NOT NULL DEFAULT 'tep',
  capNhatLuc TEXT,
  PRIMARY KEY (tuanId, baiHocId)
);
CREATE INDEX IF NOT EXISTS kehoachbe_lotrinh_tuan_muc_bai ON kehoachbe_lotrinh_tuan_muc(baiHocId);

-- TUẦN CỦNG CỐ (Đ276): chủ dự án 04/12 — "mỗi block có thêm 2 tuần để cô giúp
-- các bạn hoàn thiện, củng cố kỹ năng". Mỗi block của mỗi làn có hai tuần
-- "Củng cố 1", "Củng cố 2" ở cuối block (dòng thường của
-- `kehoachbe_lotrinh_tuan`, `tuanChung` NULL, `soBlock` = block). Bảng này là
-- KHOÁ chạy-một-lần: đã có dòng thì không chèn lại, nên tuần củng cố đã ẩn /
-- đổi tên / dời chỗ không sống lại và nạp lại không nhân đôi.
CREATE TABLE IF NOT EXISTS kehoachbe_lotrinh_cung_co (
  lua        TEXT NOT NULL,
  linhVucCon TEXT NOT NULL,
  soBlock    INTEGER NOT NULL,
  thu        INTEGER NOT NULL,
  tuanId     TEXT NOT NULL,
  taoLuc     TEXT,
  PRIMARY KEY (lua, linhVucCon, soBlock, thu)
);

-- KẾ HOẠCH CAMBRIDGE THEO BLOCK (Đ276): chủ dự án 04/12 — "riêng phần
-- Cambridge sẽ k xây dựng kế hoạch theo tháng mà sẽ xây dựng theo block, vì
-- mục tiêu yêu cầu đầu ra sẽ được thể hiện sau mỗi block". Bảng RIÊNG, không
-- nhét vào `kehoachbe_ke`: mọi chỗ đang đọc cột `thang` (YYYY-MM) của kế hoạch
-- tháng giữ nguyên. Bỏ = `active = 0`, không xoá dòng.
--
-- LỊCH CỦA NHÓM. Nhóm năm học mới là một dòng `classes` mới, nên khoá classId
-- = lịch của đúng năm học đó.
CREATE TABLE IF NOT EXISTS kehoachbe_block_lich (
  classId     TEXT PRIMARY KEY,
  ngayBatDau  TEXT NOT NULL,              -- YYYY-MM-DD, ngày đầu Block 1
  soTuanBlock INTEGER NOT NULL DEFAULT 7, -- 4..12
  nguoiDat    TEXT,
  datLuc      TEXT,
  capNhatLuc  TEXT
);

-- LỊCH RIÊNG CỦA MỘT BÉ trong MỘT nhóm: "bé đang học Block n từ ngày …" và/hoặc
-- lứa Cambridge văn phòng chọn. Đổi nhóm thì dòng cũ thôi áp (khoá có classId).
CREATE TABLE IF NOT EXISTS kehoachbe_block_lich_be (
  studentId   TEXT NOT NULL,
  classId     TEXT NOT NULL,
  blockBatDau INTEGER NOT NULL DEFAULT 1,
  ngayBatDau  TEXT NOT NULL DEFAULT '',   -- '' = theo lịch nhóm
  lua         TEXT NOT NULL DEFAULT '',   -- '' = theo tuổi
  lyDo        TEXT NOT NULL DEFAULT '',
  active      INTEGER NOT NULL DEFAULT 1,
  nguoiDat    TEXT,
  datLuc      TEXT,
  capNhatLuc  TEXT,
  PRIMARY KEY (studentId, classId)
);

-- NGÀY RIÊNG TỪNG BLOCK (phản hồi trường 09/12, mục 6): nghỉ lễ / Tết làm một
-- block không đủ 7 tuần, nên văn phòng sửa được ngày bắt đầu và ngày kết thúc
-- của TỪNG block. Chỉ block đã chỉnh mới có dòng; block không có dòng nối liền
-- block trước, dài `soTuanBlock` tuần như cũ — lịch không có dòng nào đọc y như
-- trước 09/12. `studentId` '' = lịch của nhóm; mã bé = lịch riêng của bé đó
-- (chỉ áp khi bé đang có lịch riêng có ngày). Bỏ = `active = 0`, không xoá dòng.
CREATE TABLE IF NOT EXISTS kehoachbe_block_lich_moc (
  classId    TEXT NOT NULL,
  studentId  TEXT NOT NULL DEFAULT '',
  soBlock    INTEGER NOT NULL,
  tuNgay     TEXT NOT NULL,              -- YYYY-MM-DD
  denNgay    TEXT NOT NULL,              -- YYYY-MM-DD, không trước tuNgay
  active     INTEGER NOT NULL DEFAULT 1,
  nguoiDat   TEXT,
  capNhatLuc TEXT,
  PRIMARY KEY (classId, studentId, soBlock)
);

-- KẾ HOẠCH BLOCK CỦA MỘT BÉ: một bé, một năm học, một làn lộ trình (lứa chụp
-- lúc tạo), một block. `namHoc` ('2026-2027') suy từ ngày bắt đầu Block 1 của
-- lịch, mốc 01/08 như cả app: năm sau bé cùng lứa (nhóm khai mẫu giáo) mở
-- Block 1 là kế hoạch MỚI, kế hoạch năm trước đứng yên làm lịch sử. Mục tiêu
-- KHÔNG lưu ở đây — trước khi duyệt là TẤT CẢ mục tiêu đang dùng của các tuần
-- thuộc block (cô không bỏ được); lúc duyệt chụp vào
-- `kehoachbe_block_ban`. `ghiChu` gia đình đọc khi đã duyệt; `oLop` / `oNha`
-- là việc làm tiếp của phần nhìn lại cuối block (QUY TẮC 5).
-- Tên `_kh` (không phải `_ke`): bản thử 04/12 từng tạo `kehoachbe_block_ke` thiếu
-- cột namHoc trên máy chạy nhánh; dùng tên mới để máy đó không vấp chỉ mục mới
-- (không được ALTER/DROP). Bảng cũ nếu có thì để yên, không ai đọc.
CREATE TABLE IF NOT EXISTS kehoachbe_block_kh (
  id            TEXT PRIMARY KEY,
  studentId     TEXT NOT NULL,
  classId       TEXT NOT NULL,
  namHoc        TEXT NOT NULL DEFAULT '',
  lua           TEXT NOT NULL,
  soBlock       INTEGER NOT NULL,
  tuNgay        TEXT NOT NULL DEFAULT '',
  denNgay       TEXT NOT NULL DEFAULT '',
  trangThai     TEXT NOT NULL DEFAULT 'nhap',
  ghiChu        TEXT NOT NULL DEFAULT '',
  oLop          TEXT NOT NULL DEFAULT '',
  oNha          TEXT NOT NULL DEFAULT '',
  coLap         TEXT,
  lapLuc        TEXT,
  guiLuc        TEXT,
  nguoiDuyet    TEXT,
  duyetLuc      TEXT,
  yKienDuyet    TEXT NOT NULL DEFAULT '',
  nhinLaiLuc    TEXT,
  baoGiaDinhLuc TEXT,
  capNhatLuc    TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS kehoachbe_block_kh_nam ON kehoachbe_block_kh(studentId, namHoc, lua, soBlock);
CREATE INDEX IF NOT EXISTS kehoachbe_block_kh_nhom ON kehoachbe_block_kh(classId, soBlock);
CREATE INDEX IF NOT EXISTS kehoachbe_block_kh_trang_thai ON kehoachbe_block_kh(trangThai, guiLuc);

-- BẢN ĐÃ DUYỆT: liên kết tuần – mục tiêu của block chụp lúc duyệt. Sau khi
-- duyệt chỉ THÊM (văn phòng xếp thêm mục vào tuần của block chưa qua); lộ trình
-- bỏ một mục thì bản đã duyệt vẫn giữ. Gia đình và lịch sử đọc bảng này.
CREATE TABLE IF NOT EXISTS kehoachbe_block_ban (
  keBlockId  TEXT NOT NULL,
  tuanId     TEXT NOT NULL,
  baiHocId   TEXT NOT NULL,
  linhVucCon TEXT NOT NULL,
  tenMon     TEXT NOT NULL DEFAULT '',
  nhanTuan   TEXT NOT NULL DEFAULT '',
  thuTuTuan  INTEGER NOT NULL DEFAULT 0,
  loai       TEXT NOT NULL DEFAULT '',
  thuTu      INTEGER NOT NULL DEFAULT 0,
  active     INTEGER NOT NULL DEFAULT 1,
  capNhatLuc TEXT,
  PRIMARY KEY (keBlockId, tuanId, baiHocId)
);
CREATE INDEX IF NOT EXISTS kehoachbe_block_ban_mot ON kehoachbe_block_ban(keBlockId, active);

-- LỜI NHẮN CỦA BẢN ĐÃ DUYỆT (Đ277): chép lúc "Mở lại", khi `ghiChu` còn đúng
-- là chữ đã duyệt (đã duyệt thì lời nhắn khoá). Trong lúc kế hoạch về nháp /
-- chờ duyệt / trả lại, gia đình đọc dòng này cùng `kehoachbe_block_ban` — không
-- đọc chữ cô đang sửa. Duyệt lại thì gia đình đọc lại `kehoachbe_block_kh`;
-- lần mở lại sau ghi đè dòng này.
CREATE TABLE IF NOT EXISTS kehoachbe_block_ban_ghi_chu (
  keBlockId TEXT PRIMARY KEY,
  ghiChu    TEXT NOT NULL DEFAULT '',
  chepLuc   TEXT
);

-- NHÌN LẠI CUỐI BLOCK TỪNG MỤC TIÊU — nhận định của cô (lớp 2: cô + quản lý),
-- KHÔNG đi ra gia đình. `mucDo` là mã của bộ mức chung (lib/nhan-danh-gia.js).
CREATE TABLE IF NOT EXISTS kehoachbe_block_nhin_lai (
  keBlockId  TEXT NOT NULL,
  baiHocId   TEXT NOT NULL,
  mucDo      TEXT NOT NULL DEFAULT '',
  tiepTuc    TEXT NOT NULL DEFAULT '',   -- '' | cung-co | mo-rong (ở block sau)
  nhanXet    TEXT NOT NULL DEFAULT '',
  nguoiGhi   TEXT,
  capNhatLuc TEXT,
  PRIMARY KEY (keBlockId, baiHocId)
);
