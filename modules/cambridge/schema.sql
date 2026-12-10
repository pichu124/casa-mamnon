-- CAMBRIDGE & KẾT NỐI Ở NHÀ — văn phòng đăng, gia đình đọc.
--
-- NHÀ TRƯỜNG CHƯA CHỐT NỘI DUNG, NÊN CẤU TRÚC PHẢI RỘNG
--
-- Yêu cầu chỉ có một dòng: "văn phòng đăng lên, phụ huynh đọc; chưa rõ nội
-- dung gồm những gì". Đoán trước rồi khoá cứng thành các ô riêng (tuần mấy,
-- chủ điểm gì, từ vựng nào) là cầm chắc phải sửa lược đồ khi trường gửi mẫu
-- thật — mà sửa lược đồ của bảng đã có dữ liệu là việc CLAUDE.md cấm.
--
-- Nên ở đây chỉ có tiêu đề, một khối chữ, vài tấm ảnh, và một cái nhãn loại.
-- Trường gửi mẫu rồi thì thêm ô là chuyện của một bảng phụ, không phải của
-- một câu ALTER.
--
-- HAI LOẠI, VÌ CHÚNG NÓI VỚI HAI NGƯỜI KHÁC NHAU
--
--   'cambridge' — tuần này lớp học gì trong chương trình Cambridge.
--   'ket-noi'   — gợi ý gia đình làm cùng con ở nhà.
--
-- PHẠM VI: cả trường · một cơ sở · một nhóm.
--
-- Ba mức, vì một tờ Home Connection của nhóm Lá 1 gửi cho gia đình nhóm nhà
-- trẻ là thư rác — mà thư rác thì làm gia đình ngừng đọc mọi thứ khác.
--
-- CÔNG BỐ LÀ MỘT BƯỚC RIÊNG (`congBoLuc` rỗng = còn là nháp của văn phòng).
-- Soạn dở trong giờ làm việc rồi để đó là chuyện thường; gia đình không được
-- đọc bản dở.
CREATE TABLE IF NOT EXISTS cambridge_bai (
  id         TEXT PRIMARY KEY,
  loai       TEXT NOT NULL DEFAULT 'cambridge',
  tieuDe     TEXT NOT NULL,
  noiDung    TEXT NOT NULL DEFAULT '',
  tuan       TEXT NOT NULL DEFAULT '',   -- ngày thứ Hai của tuần, rỗng = không gắn tuần
  phamVi     TEXT NOT NULL DEFAULT 'truong',
  campusId   TEXT NOT NULL DEFAULT '',
  classId    TEXT NOT NULL DEFAULT '',
  -- Danh sách tên tệp ảnh, mỗi dòng một tên. Cột phẳng chứ không nhét JSON:
  -- bảng của phân hệ không đi qua JSON_COLS của lib/db.js nên JSON ở đây sẽ về
  -- tay người đọc dưới dạng chuỗi thô.
  anh        TEXT NOT NULL DEFAULT '',
  congBoLuc  TEXT,
  nguoiDang  TEXT,
  taoLuc     TEXT,
  capNhatLuc TEXT
);
CREATE INDEX IF NOT EXISTS cambridge_bai_theo_tuan ON cambridge_bai(tuan DESC);
CREATE INDEX IF NOT EXISTS cambridge_bai_theo_pham_vi ON cambridge_bai(phamVi, campusId, classId);

-- ẢNH CỦA BÀI CÓ MẶT BÉ HAY KHÔNG — bảng riêng, vì cột thì không thêm được.
--
-- Luật ảnh nhóm cần biết trong ảnh có trẻ hay không. Album trả lời bằng cách
-- cho cô GẮN THẺ từng bé; ở đây thì không có cơ chế đó, và thêm nó vào là một
-- hạng mục riêng.
--
-- Nên chỉ hỏi đúng một câu, cho cả bài: ảnh này CÓ MẶT BÉ không.
--
-- KHÔNG CÓ DÒNG NÀO = COI NHƯ CÓ MẶT BÉ. Đây là chỗ quan trọng nhất của bảng
-- này. Mặc định phải là phía AN TOÀN, vì người quên tích ô thì quên theo hướng
-- đóng lại chứ không phải mở ra — cùng một luật với danh sách cho phép của
-- tầng chức vụ. Văn phòng phải chủ động nói "ảnh này không có bé nào" thì ảnh
-- mới đi rộng ra được.
--
-- Bảng riêng chứ không phải cột mới trong `cambridge_bai`: lược đồ của phân hệ
-- chỉ được CREATE ... IF NOT EXISTS, nên thêm cột vào một bảng đã tồn tại thì
-- câu lệnh im lặng không chạy — đúng loại lỗi không ai phát hiện.
CREATE TABLE IF NOT EXISTS cambridge_anh_be (
  baiId    TEXT PRIMARY KEY,
  coMatBe  INTEGER NOT NULL DEFAULT 1,
  ghiLuc   TEXT
);

-- =============================================================================
-- TRƯỜNG ĐÃ GỬI MẪU (07/09/2026) — THÊM BẢNG PHỤ, ĐÚNG NHƯ ĐÃ HỨA Ở ĐẦU TỆP
-- =============================================================================
--
-- Chương trình Cambridge của trường đi theo BLOCK (mỗi block vài tuần, có mục
-- tiêu và thời gian áp dụng từ … đến …) và WEEK. Lớp Montessori trộn 3–5 tuổi,
-- nhưng Cambridge chỉ có hai lứa 3–4 và 4–5, nên mỗi block / mỗi bài có thể
-- dành riêng cho một lứa. Mỗi bài tuần ghi: Hoạt động (Cambridge gọi là môn), Chủ đề, Từ vựng,
-- Song/Chant, Kết nối ở nhà — và kèm tệp PDF / Word chứ không chỉ ảnh.
--
-- `cambridge_bai` GIỮ NGUYÊN: tiêu đề, khối chữ (thư gửi gia đình), ảnh, phạm
-- vi. Phần khung đi vào bảng phụ khoá theo bài; bài không có dòng khung thì
-- màn hình vẽ y như trước. Không một câu ALTER nào.

-- Một BLOCK của chương trình: "Block 1 · 3–4 tuổi · 08/09 → 17/10 · mục tiêu…".
-- Chương trình là của cả trường nên không gắn cơ sở hay nhóm.
CREATE TABLE IF NOT EXISTS cambridge_block (
  id         TEXT PRIMARY KEY,
  ten        TEXT NOT NULL,
  luaTuoi    TEXT NOT NULL DEFAULT '',   -- '' = cả hai lứa · '3-4' · '4-5'
  tuNgay     TEXT NOT NULL DEFAULT '',
  denNgay    TEXT NOT NULL DEFAULT '',
  mucTieu    TEXT NOT NULL DEFAULT '',
  thuTu      INTEGER NOT NULL DEFAULT 0,
  nguoiTao   TEXT,
  taoLuc     TEXT,
  capNhatLuc TEXT
);
CREATE INDEX IF NOT EXISTS cambridge_block_theo_thu_tu ON cambridge_block(thuTu, tuNgay);

-- KHUNG của một bài: bài thuộc block nào, tuần mấy, cho lứa nào, và năm ô nội
-- dung theo đúng mẫu trường gửi. Một bài tối đa một dòng.
CREATE TABLE IF NOT EXISTS cambridge_bai_khung (
  baiId      TEXT PRIMARY KEY,
  blockId    TEXT NOT NULL DEFAULT '',
  tuanSo     INTEGER NOT NULL DEFAULT 0,  -- 0 = không gắn tuần trong block
  luaTuoi    TEXT NOT NULL DEFAULT '',    -- '' = cả hai lứa · '3-4' · '4-5'
  monHoc     TEXT NOT NULL DEFAULT '',    -- hoạt động: Communication and Language / Mathematics / Let's Explore…
  chuDe      TEXT NOT NULL DEFAULT '',
  tuVung     TEXT NOT NULL DEFAULT '',
  songChant  TEXT NOT NULL DEFAULT '',
  ketNoiONha TEXT NOT NULL DEFAULT '',    -- video, worksheet, việc làm cùng con
  ghiLuc     TEXT
);
CREATE INDEX IF NOT EXISTS cambridge_bai_khung_theo_block ON cambridge_bai_khung(blockId, tuanSo);

-- TỆP KÈM BÀI (PDF / Word). Tên tệp trên đĩa do `lib/uploads.js` sinh; `tenGoc`
-- là tên cô đặt, để gia đình tải về thấy "Worksheet-tuan-2.pdf" chứ không phải
-- một chuỗi hex. Tệp đi qua canh quyền như ảnh, không phục vụ tĩnh.
CREATE TABLE IF NOT EXISTS cambridge_tep (
  id      TEXT PRIMARY KEY,
  baiId   TEXT NOT NULL,
  file    TEXT NOT NULL,
  tenGoc  TEXT NOT NULL DEFAULT '',
  bytes   INTEGER NOT NULL DEFAULT 0,
  taoLuc  TEXT
);
CREATE INDEX IF NOT EXISTS cambridge_tep_theo_bai ON cambridge_tep(baiId);

-- ===== CHỈ MỤC ẢNH THEO TÊN TỆP (Đ158, món 2 của Đ120) =====
--
-- Đường `GET /api/cambridge/anh/:file` trước đợt này tìm chủ của một tấm ảnh
-- bằng `SELECT * FROM cambridge_bai WHERE anh LIKE '%<tên tệp>%'` rồi lọc lại
-- trong JavaScript. Ba chỗ hỏng cùng lúc:
--
--   • `LIKE '%…'` mở đầu bằng ký tự đại diện nên KHÔNG dùng được chỉ mục nào —
--     mỗi lần một tấm ảnh hiện lên màn hình là một lượt quét cả bảng bài.
--   • `SELECT *` kéo theo cả cột `anh` (danh sách tên tệp) của MỌI bài.
--   • Một trang Home Connection có tới 10 ảnh, và màn hình gia đình tải cả
--     trang cùng lúc — nghĩa là 10 lượt quét bảng cho một lần mở màn.
--
-- Bảng phụ này là "tên tệp → bài nào". Nó KHÔNG phải nguồn sự thật: cột
-- `cambridge_bai.anh` vẫn là nơi giữ danh sách ảnh của một bài, y như cũ. Đây
-- chỉ là chỉ mục, dựng lại được bất cứ lúc nào từ cột ấy — và máy chủ tự dựng
-- lại lúc khởi động cho những bài chưa có dòng.
--
-- Lược đồ của phân hệ chỉ được `CREATE ... IF NOT EXISTS`, không được ALTER,
-- nên đây là bảng riêng chứ không phải cột thêm vào `cambridge_bai`.
CREATE TABLE IF NOT EXISTS cambridge_anh (
  file   TEXT PRIMARY KEY,
  baiId  TEXT NOT NULL,
  ghiLuc TEXT
);
CREATE INDEX IF NOT EXISTS cambridge_anh_theo_bai ON cambridge_anh(baiId);

-- ===== WEEKLY PLAN 2–3 HOẠT ĐỘNG + STORY (góp ý 16/10, mục 8 — Đ239f) =====
--
-- Trường: *"hiện luôn 3 hoặc 2 hoạt động do mình điền trong đó mỗi 1 hoạt
-- động thể hiện đủ các nội dung: Tên chủ đề, Từ vựng, Mục tiêu. Sau đó sẽ là
-- những mục chung như Song/ Chant/ Story"*.
--
-- `cambridge_bai_khung` chỉ chứa MỘT bộ Hoạt động / Chủ đề / Từ vựng, và
-- không ALTER được. Nên mỗi hoạt động là một dòng ở bảng phụ, khoá theo bài và
-- thứ tự. Hoạt động thứ nhất vẫn được chép vào khung cũ (`monHoc`, `chuDe`,
-- `tuVung`) để màn hình đời cũ còn trong bộ nhớ đệm điện thoại đọc được.
-- Bài chưa có dòng nào thì máy chủ suy một hoạt động từ khung — bài cũ hiện
-- như cũ, không phải chép dữ liệu.
CREATE TABLE IF NOT EXISTS cambridge_bai_hoat_dong (
  baiId     TEXT NOT NULL,
  thuTu     INTEGER NOT NULL,             -- 1, 2, 3 — đúng thứ tự văn phòng điền
  hoatDong  TEXT NOT NULL DEFAULT '',     -- Communication and Language / Mathematics… (không bắt buộc)
  chuDe     TEXT NOT NULL DEFAULT '',
  tuVung    TEXT NOT NULL DEFAULT '',
  mucTieu   TEXT NOT NULL DEFAULT '',
  ghiLuc    TEXT,
  PRIMARY KEY (baiId, thuTu)
);

-- Ô chung thêm của một bài. Song / Chant đã có ở khung; Story thì chưa, và
-- khung không thêm cột được.
CREATE TABLE IF NOT EXISTS cambridge_bai_them (
  baiId   TEXT PRIMARY KEY,
  story   TEXT NOT NULL DEFAULT '',
  ghiLuc  TEXT
);

-- ===== KHOẢNG NGÀY ÁP DỤNG CỦA MỘT BÀI (góp ý 18/11 — Đ260m) =====
--
-- Trường: *"chương trình này dạy từ thời gian này tới thời gian này, chứ không
-- phải theo từng tuần … phụ huynh không xem lại bài học tuần trước, tháng
-- trước"*. Gia đình chỉ nhận bài có khoảng chứa hôm nay.
--
-- Bài KHÔNG có dòng ở đây vẫn có khoảng, suy ra lúc đọc (không ghi gì):
-- gắn tuần (`cambridge_bai.tuan`) thì là tuần ấy, không thì là tuần gửi tới
-- gia đình. Bảng riêng vì `cambridge_bai` không thêm cột được.
CREATE TABLE IF NOT EXISTS cambridge_bai_khoang (
  baiId    TEXT PRIMARY KEY,
  tuNgay   TEXT NOT NULL,   -- YYYY-MM-DD, tính cả ngày này
  denNgay  TEXT NOT NULL,   -- YYYY-MM-DD, tính cả ngày này
  ghiLuc   TEXT
);

-- =============================================================================
-- KHO MẪU VÀ LỊCH GỬI THEO TUẦN (góp ý 09/12, mục 14 — Đ281)
-- =============================================================================
--
-- Trường soạn sẵn Letter for Parent và Weekly Plan cho cả năm, mỗi lứa một tệp
-- Word (EY1 → 3–4, EY2 → 4–5, EY3 → 5–6), mỗi tệp nhiều Block × Week. Văn phòng
-- nạp tệp vào KHO MẪU, sửa lại được từng tuần. Tới giờ hẹn (mặc định 17:30 thứ
-- Sáu cho tuần sau) app CHÉP mẫu của đúng Block · Tuần của nhóm thành một bài
-- `cambridge_bai` bình thường — nên luật xem được, thu hồi, báo gia đình theo
-- lứa và bài cũ đều giữ nguyên. Sửa mẫu sau khi gửi không đổi thứ gia đình đã
-- đọc: bài đã gửi giữ BẢN CHỤP của mẫu (`cambridge_bai_tu_mau.banJSON`).

-- Một mẫu = một tuần của một lứa của một loại. Không có câu xoá: văn phòng ẩn
-- mẫu (`active = 0`), dữ liệu còn nguyên, hiện lại được.
--   nguon    'word' (nạp từ tệp) | 'tay' (văn phòng tự gõ)
--   daSuaTay 1 = văn phòng đã sửa trên app — nạp lại tệp không đè lên nếu
--            không chọn "ghi đè"
--   sapToi   "Coming up!" của Letter — của cả thư, không của môn nào
CREATE TABLE IF NOT EXISTS cambridge_mau (
  id          TEXT PRIMARY KEY,
  loai        TEXT NOT NULL,
  lua         TEXT NOT NULL,
  soBlock     INTEGER NOT NULL,
  soTuan      INTEGER NOT NULL,
  chuDeBlock  TEXT NOT NULL DEFAULT '',
  laOnTap     INTEGER NOT NULL DEFAULT 0,
  sapToi      TEXT NOT NULL DEFAULT '',
  nguon       TEXT NOT NULL DEFAULT 'tay',
  tenTep      TEXT NOT NULL DEFAULT '',
  daSuaTay    INTEGER NOT NULL DEFAULT 0,
  active      INTEGER NOT NULL DEFAULT 1,
  nguoiSua    TEXT,
  taoLuc      TEXT,
  capNhatLuc  TEXT,
  UNIQUE (loai, lua, soBlock, soTuan)
);

-- Từng môn của một mẫu, theo đúng thứ tự trong tệp.
-- Letter dùng hocGi / oNha. Weekly Plan dùng chuDe / hocGi / tuVung / oNha.
CREATE TABLE IF NOT EXISTS cambridge_mau_mon (
  mauId   TEXT NOT NULL,
  thuTu   INTEGER NOT NULL,
  ten     TEXT NOT NULL DEFAULT '',
  chuDe   TEXT NOT NULL DEFAULT '',
  hocGi   TEXT NOT NULL DEFAULT '',
  tuVung  TEXT NOT NULL DEFAULT '',
  oNha    TEXT NOT NULL DEFAULT '',
  sapToi  TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (mauId, thuTu)
);

-- Lịch gửi của một nhóm cho một tuần (thuHai = thứ Hai của tuần được gửi).
-- Không có dòng = gửi theo giờ mặc định (`cambridge_cai_dat`).
--   henLuc    giờ văn phòng hẹn riêng (ISO), rỗng = giờ mặc định
--   boQua     1 = tuần này không gửi cho nhóm này
--   congBoLuc DẤU ĐÃ GỬI — có rồi thì việc hẹn giờ không gửi lần hai
--   baoLuc    đã báo gia đình xong — rỗng mà đã gửi thì lượt sau báo bù
CREATE TABLE IF NOT EXISTS cambridge_lich_cong_bo (
  classId    TEXT NOT NULL,
  thuHai     TEXT NOT NULL,
  henLuc     TEXT,
  boQua      INTEGER NOT NULL DEFAULT 0,
  nguoiHen   TEXT,
  congBoLuc  TEXT,
  cach       TEXT,
  baoLuc     TEXT,
  ghiLuc     TEXT,
  PRIMARY KEY (classId, thuHai)
);

-- Bài nào được chép từ mẫu nào, cho nhóm nào, tuần nào. UNIQUE là chốt chống
-- gửi trùng: một nhóm · một tuần · một loại · một lứa chỉ có một bài.
CREATE TABLE IF NOT EXISTS cambridge_bai_tu_mau (
  baiId    TEXT PRIMARY KEY,
  mauId    TEXT NOT NULL,
  classId  TEXT NOT NULL,
  thuHai   TEXT NOT NULL,
  loai     TEXT NOT NULL,
  lua      TEXT NOT NULL,
  soBlock  INTEGER NOT NULL,
  soTuan   INTEGER NOT NULL,
  banJSON  TEXT NOT NULL DEFAULT '{}',
  taoLuc   TEXT,
  UNIQUE (classId, thuHai, loai, lua)
);
CREATE INDEX IF NOT EXISTS cambridge_bai_tu_mau_theo_tuan ON cambridge_bai_tu_mau(thuHai, classId);

-- Cài đặt chung của lịch gửi. Khoá 'lich' = {"tuDong":true,"thu":6,"gio":"17:30"}
-- (thu: 2 = thứ Hai … 7 = thứ Bảy, 8 = Chủ nhật — cách gọi của trường).
CREATE TABLE IF NOT EXISTS cambridge_cai_dat (
  khoa        TEXT PRIMARY KEY,
  giaTri      TEXT NOT NULL DEFAULT '',
  capNhatLuc  TEXT
);

-- ĐOẠN MỞ ĐẦU CỦA MỘT LETTER (phản hồi 10/12). Thư tuần đầu năm và thư tuần
-- ôn tập có một đoạn dẫn trước các môn ("Welcome to the school! …"); trường
-- muốn thư hiện đúng như lá thư nên phải giữ đoạn ấy. Bảng phụ khoá theo mẫu,
-- vì `cambridge_mau` đã có dữ liệu và lược đồ phân hệ không được ALTER. Mẫu
-- không có dòng nào = thư không có đoạn mở đầu.
CREATE TABLE IF NOT EXISTS cambridge_mau_loi_mo (
  mauId   TEXT PRIMARY KEY,
  loiMo   TEXT NOT NULL DEFAULT '',
  ghiLuc  TEXT
);
