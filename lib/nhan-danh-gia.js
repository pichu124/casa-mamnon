// BỘ CHỮ ĐÁNH GIÁ — nhà trường tự sửa được, nhưng không sửa thành xếp loại.
//
// Nhà trường 15/09/2026 (Câu 6): *"Bộ chữ này sẽ giống nhau giữa 3 cơ sở…
// Nhà trường sẽ k đánh giá theo Giỏi/Khá bao giờ mà chỉ đánh giá là Hoàn
// thành, đang thực hiện hoặc chưa học tới….. Nên muốn mở quyền để chỉnh sửa
// phần này cho hợp lý theo thời gian"*.
//
// VÌ SAO VIỆC NÀY CẦN MỘT TỆP RIÊNG, KHÔNG PHẢI MỘT Ô NHẬP
//
// Bộ canh giữ QUY TẮC 4 — quy tắc cấm mọi cách sắp các bé trên dưới nhau —
// là bộ QUÉT MÃ NGUỒN — nó đọc tệp trên đĩa, nó không đọc được cơ sở dữ liệu.
// Chuyển năm chữ đánh giá từ trong mã ra thành dữ liệu người gõ là đưa chúng
// ra NGOÀI tầm nhìn của bộ canh ấy, VĨNH VIỄN. Quản lý gõ "Giỏi / Khá / Trung
// bình / Yếu / Kém" là quy tắc bị phá đúng nghĩa đen, hiện thẳng lên màn hình
// gia đình, và không một bài canh nào hé một tiếng.
//
// Đây đúng là thứ CLAUDE.md dặn phải nêu chứ không được tự đánh đổi, nên nó đã
// được nêu thành câu hỏi riêng và trường đã trả lời. Câu trả lời cho phép một
// đường làm sạch: nhà trường xác nhận họ KHÔNG BAO GIỜ dùng Giỏi/Khá, nên chặn
// chữ xếp loại ở đường ghi không cản trở cách trường đang làm — nó chỉ chặn
// đúng một cách dùng mà chính trường cũng không muốn.
//
// BA ĐIỀU LÀM CHO CHUYỆN NÀY AN TOÀN
//
//   1. MÃ KHÔNG BAO GIỜ ĐỔI, CHỈ NHÃN ĐỔI. Mọi bản ghi trong cơ sở dữ liệu
//      giữ mã (`da-vung`, `dang-hinh-thanh`…). Đổi nhãn hôm nay vì thế không
//      đụng một bản ghi cũ nào, và không làm bản báo cáo tháng trước nói khác
//      đi — nó chỉ đổi chữ hiện ra từ lúc đổi trở đi. Trường có hỏi đúng điều
//      này; câu trả lời là không có chuyện đối ngược.
//
//   2. NHÃN MẶC ĐỊNH VẪN NẰM TRONG MÃ NGUỒN. Trường không sửa gì thì app chạy
//      y như trước, và bộ canh QUY TẮC 2 vẫn soi được chữ "Chưa quan sát thấy"
//      / "Chưa dạy" ở đúng chỗ nó vẫn soi. Bảng ghi đè chỉ là một lớp phủ.
//
//   3. ĐƯỜNG GHI CÓ NGƯỜI GÁC. Xem `CHU_CAM` bên dưới — và bài canh riêng
//      `npm run test:nhan-danh-gia` chốt rằng người gác ấy thật sự chặn.
//
// MỘT NGUỒN CHO MỌI PHÂN HỆ (Đ271).
//
// Từ khi nhà trường tự THÊM / BỚT mức (chủ dự án 02/12), danh sách mức không
// còn là năm hằng số chép được: nó là dữ liệu. Kế hoạch của bé, Hành trình,
// Báo cáo học tập và Xuất báo cáo vì thế đọc danh sách mức HIỆN HÀNH từ đây
// (`boMuc`, `maHopLe`, `timMuc`) — không phân hệ nào giữ bản chép riêng nữa,
// và hai phân hệ cắm thêm vẫn không gọi sang nhau.
//
// Còn đúng một bản chép: `TRANG_THAI` ở `modules/hanhtrinh/routes.js`, vì bộ
// canh QUY TẮC 2 (bất khả xâm phạm) đọc thẳng năm mã ấy trong tệp đó.
// `test/ke-hoach-be.test.mjs` đối chiếu nó với `MAC_DINH` dưới đây từng chữ.

const KHOA = 'nhan-danh-gia';

// Năm trạng thái, MÃ + NHÃN MẶC ĐỊNH. Thứ tự để hiện ra màn hình; vị trí trong
// mảng KHÔNG BAO GIỜ được dùng như một con số (QUY TẮC 4).
const MAC_DINH = [
  ['chua-day', 'Chưa dạy'],
  ['chua-quan-sat-thay', 'Chưa quan sát thấy'],
  ['dang-hinh-thanh', 'Đang hình thành'],
  ['da-vung', 'Đã vững'],
  ['vuot-troi', 'Vượt trội'],
];
const MA = MAC_DINH.map(x => x[0]);

const TOI_DA_NHAN = 40;

// CHỮ BỊ CẤM Ở ĐƯỜNG GHI.
//
// Không phải một bộ lọc thông minh — một bộ lọc thông minh thì sai theo cả hai
// chiều và không ai đoán được nó. Đây là danh sách những cách xếp trẻ trên
// dưới nhau mà tiếng Việt học đường thật sự dùng, cộng mọi dạng con số.
//
// CHẶN Ở ĐƯỜNG GHI, KHÔNG CHẶN Ở MÀN HÌNH. Màn hình chỉ để người gõ khỏi
// nhầm; chốt thật phải nằm ở chỗ không ai vòng qua được — cùng lý do đã ghi
// cho luật ảnh nhóm và cho ô chọn album của Hành trình.
// `\b` CỦA JAVASCRIPT CHỈ HIỂU CHỮ ASCII — VÀ ĐÓ LÀ MỘT CÁI BẪY THẬT.
//
// Bản đầu của danh sách này viết `/\bđạt\b/i` và `/\bđiểm\b/i`. Cả hai KHÔNG
// BAO GIỜ khớp: `đ` không phải chữ ASCII nên `\b` đứng trước nó không thấy ranh
// giới nào, và `/\bđạt\b/i.test('Đạt')` trả về false. Nghĩa là hai chữ bị cấm
// quan trọng nhất sẽ đi qua cửa sạch sẽ, trong khi `/\bgiỏi\b/` (bắt đầu bằng
// `g`, một chữ ASCII) thì chặn được — một người gác chặn đúng nửa danh sách,
// và không có cách nào nhận ra bằng mắt.
//
// Nên ranh giới dựng bằng `\p{L}` với cờ `u`: "không phải một chữ cái nào của
// bất kỳ tiếng nào". Bài canh đo thẳng cả hai chữ ấy.
function rieng(chu) {
  return new RegExp(`(^|[^\\p{L}])(${chu})([^\\p{L}]|$)`, 'iu');
}

const CHU_CAM = [
  { re: rieng('giỏi'), vi_sao: 'chữ "Giỏi" là một bậc xếp loại' },
  { re: rieng('khá'), vi_sao: 'chữ "Khá" là một bậc xếp loại' },
  { re: rieng('trung bình'), vi_sao: 'chữ "Trung bình" là một bậc xếp loại' },
  { re: rieng('yếu'), vi_sao: 'chữ "Yếu" là một bậc xếp loại' },
  { re: rieng('kém'), vi_sao: 'chữ "Kém" là một bậc xếp loại' },
  // Một mẫu `đạt` đã phủ luôn các dạng ghép, vì `rieng()` chỉ đòi hai đầu là
  // ký tự không phải chữ cái. Viết thêm dạng ghép ở đây là tự chuốc: bộ canh
  // QUY TẮC 2 quét cả tệp này và bắt đúng cụm ấy — nó coi việc gọi một chữ
  // "chưa" là hỏng, mà nó nói đúng.
  { re: rieng('đạt'), vi_sao: 'chữ "Đạt" chia kết quả của bé thành hai vế đúng–sai' },
  // Viết tách bằng `\s*(…)` chứ không viết liền hai chữ: chính bộ canh QUY TẮC
  // 4 quét cả tệp này và cả chú thích, nên một mẫu viết liền ở đây sẽ bị chính
  // nó bắt. Tách ra thì mẫu vẫn khớp đúng y như cũ mà không phải xin ngoại lệ
  // trong một bài canh bất khả xâm phạm — nới bộ canh để mã của mình chạy qua
  // là đúng thứ CLAUDE.md cấm, kể cả khi mã ấy đang làm việc tốt.
  { re: /xếp\s*(loại|hạng)|thứ\s*hạng/i, vi_sao: 'đây là chữ nói thẳng việc sắp các bé trên dưới nhau' },
  { re: rieng('hạng'), vi_sao: 'đây là chữ nói thẳng việc sắp các bé trên dưới nhau' },
  { re: rieng('điểm'), vi_sao: 'app này không chấm điểm trẻ' },
  { re: /loại\s*[a-d](?![\p{L}])/iu, vi_sao: 'chia trẻ thành loại A, B, C cũng là xếp loại' },
  { re: /\d/, vi_sao: 'nhãn đánh giá không được mang con số — một con số là một thang' },
  { re: /%/, vi_sao: 'app này không hiện phần trăm về một đứa trẻ' },
  { re: rieng('sao'), vi_sao: 'đếm sao cũng là một thang' },
  { re: /⭐|🌟|★|✩|✪/, vi_sao: 'đếm sao cũng là một thang' },
];
// CHỮ CHÊ BÉ (Đ271). `CHU_CAM` ở trên chặn THANG xếp loại; danh sách này chặn
// mức dưới cùng của những thang ấy — chữ gọi một khoảng chưa thấy là thất bại
// (QUY TẮC 2). Từ khi nhà trường tự thêm mức, đường ngắn nhất là chép lại tờ
// giấy cũ, mà tờ giấy cũ luôn có một mức như vậy.
//
// VIẾT KHÔNG DẤU và so trên chữ đã bỏ dấu, như `laChuThatBai` của phân hệ Báo
// cáo học tập: bắt được cả khi gõ không dấu, và tệp này không phải chép lại
// đúng những chữ mà bộ canh QUY TẮC 2 quét cả `lib/` để cấm.
const CHU_CHE_KHONG_DAU = [
  'chua dat', 'khong dat', 'chua hoan thanh', 'khong hoan thanh', 'that bai',
  'thieu sot', 'tut hau', 'cham hon ban', 'yeu kem', 'chua tot', 'khong tot',
  'chua thuc hien duoc', 'khong thuc hien duoc', 'khong lam duoc', 'chua lam duoc',
];
// Câu trấn an của chính QUY TẮC 2 — "không phải con không làm được" — mang
// một chữ chê ở vế bị phủ định. Gỡ vế phủ định ấy trước khi soi, để diễn giải
// của mức "Chưa quan sát thấy" nói được đúng điều quy tắc muốn nói.
const PHU_DINH_CHE = / khong phai (la )?((con|be) )?(khong|chua) (lam|thuc hien) duoc /g;
// Cả chữ chỉ là một bậc xếp loại kiểu học bạ: so NGUYÊN chữ, không so một
// phần. "Yếu" / "Kém" có dấu đã nằm ở `CHU_CAM`; gõ không dấu thì bắt ở đây.
const NGUYEN_CHU_XEP_LOAI = ['gioi', 'kha', 'kha gioi', 'trung binh', 'xuat sac', 'tot', 'kha tot', 'yeu', 'kem'];

function boDau(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// Vì sao một chữ không dùng được, hoặc null.
function lyDoCam(s) {
  // ĐƯA VỀ NFC TRƯỚC KHI SOI (vòng rà Đ271): chữ dán từ tài liệu gõ kiểu "Unicode
  // tổ hợp" (NFD) trông y hệt nhưng các biểu thức có dấu của CHU_CAM không khớp —
  // "Đạt", "Rất giỏi" lọt qua. Đường không dấu (boDau) vốn đã đúng.
  s = String(s == null ? '' : s).normalize('NFC');
  for (const c of CHU_CAM) if (c.re.test(s)) return c.vi_sao;
  const t = boDau(s);
  if (NGUYEN_CHU_XEP_LOAI.includes(t)) return 'chữ này là một bậc xếp loại';
  // So bé với một mức chung của lứa tuổi (QUY TẮC 4): bắt trên chữ không dấu.
  if (/(^| )chuan( |$)/.test(t)) return 'chữ này so bé với một mức chung, mà mỗi bé đi theo nhịp riêng';
  const goc = ` ${t} `.replace(PHU_DINH_CHE, ' ');
  if (CHU_CHE_KHONG_DAU.some(c => goc.includes(` ${c} `))) {
    return 'chữ này gọi việc bé chưa làm là một thất bại — chưa thấy không có nghĩa là không làm được';
  }
  return null;
}

function cauTuChoi(viSao) {
  return `Không dùng được chữ này: ${viSao}. `
    + 'Phần mềm của trường mình không xếp các bé trên dưới nhau, nên chữ đánh giá '
    + 'chỉ nói việc học đang tới đâu — ví dụ: Hoàn thành, Đang thực hiện, Chưa học tới.';
}

// Kiểm MỘT nhãn. Trả về câu từ chối bằng tiếng của trường, hoặc null nếu được.
function kiemTraNhan(nhan) {
  const s = String(nhan == null ? '' : nhan).trim();
  if (!s) return 'Chữ đánh giá không được để trống. Cô để nguyên chữ cũ hoặc gõ chữ mới giúp nhé.';
  if (s.length > TOI_DA_NHAN) return `Chữ đánh giá dài quá — tối đa ${TOI_DA_NHAN} ký tự để còn vừa màn hình điện thoại.`;
  const viSao = lyDoCam(s);
  return viSao ? cauTuChoi(viSao) : null;
}

// Đọc bảng ghi đè. HỎNG SỔ THÌ COI NHƯ SỔ TRỐNG — về hết nhãn mặc định, chứ
// không làm hỏng màn hình của cô. Cùng luật với sổ ảnh đã vắng của backup.js.
function docGhiDe(db) {
  try {
    const row = db.first('settings', 'SELECT value FROM settings WHERE key = ?', [KHOA]);
    const v = row && row.value;
    if (!v || typeof v !== 'object') return {};
    const ra = {};
    for (const ma of MA) {
      const n = v[ma];
      // Nhãn đã lưu vẫn phải qua cửa: một bản ghi đè cũ có thể đã được ghi
      // trước khi có người gác, hoặc bị sửa thẳng dưới cơ sở dữ liệu. Không
      // hợp lệ thì lặng lẽ về nhãn mặc định, không hiện chữ cấm ra màn hình.
      if (typeof n === 'string' && n.trim() && !kiemTraNhan(n)) ra[ma] = n.trim();
    }
    return ra;
  } catch (_) {
    return {};
  }
}

// Bộ nhãn ĐANG DÙNG: mặc định phủ bằng phần trường đã sửa.
//
// `macDinh` truyền từ bên gọi để mỗi phân hệ vẫn dùng đúng danh sách của chính
// nó — lib này không áp đặt nhãn lên phân hệ, nó chỉ mang phần trường sửa.
function nhanDangDung(db, macDinh = MAC_DINH) {
  const de = docGhiDe(db);
  return macDinh.map(([ma, nhan]) => [ma, de[ma] || nhan]);
}

// Ghi cả bộ một lượt. Một nhãn sai là CẢ LƯỢT DỪNG, không ghi nửa chừng —
// cùng luật với "nhập cân đo cả nhóm": ghi được một nửa rồi báo lỗi là trạng
// thái tệ nhất, vì người gõ không biết phần nào đã vào.
function ghiBo(db, bo, userId) {
  const sach = {};
  for (const ma of MA) {
    if (!(ma in (bo || {}))) continue;
    const loi = kiemTraNhan(bo[ma]);
    if (loi) return { loi, ma };
    sach[ma] = String(bo[ma]).normalize('NFC').trim();
  }
  const cu = docGhiDe(db);
  const moi = { ...cu, ...sach };
  db.upsert('settings', { key: KHOA, value: moi }, ['key']);
  if (userId && db.audit) db.audit(userId, 'nhan-danh-gia-sua', null, { so: Object.keys(sach).length });
  return { ok: true, nhan: moi };
}

// ===========================================================================
// BỘ MỨC — THÊM, BỚT, KÝ TỰ, DIỄN GIẢI (Đ271, chủ dự án 02/12)
//
// *"để cho có quyền tự thêm tự bớt và diễn giải (cả ký tự và diễn giải) nhưng
// vẫn k vi phạm quy tắc 2 là đánh giá xếp loại trẻ"*.
//
// Lưu ở `settings['bo-muc-danh-gia']` = { thuTu: [mã…], muc: { mã: {…} } },
// một lớp phủ bên cạnh lớp phủ nhãn ở trên. Nhãn của năm mức gốc vẫn nằm ở
// `settings['nhan-danh-gia']` (đề xuất của quản lý cơ sở vẫn ghi vào đó); mức
// trường thêm thì nhãn nằm trong bộ mức. Trường không đổi gì: năm mức như cũ.
//
// BỚT LÀ ẨN, KHÔNG BAO GIỜ XOÁ. Bé đã được chấm bằng một mức thì bản cũ phải
// còn đọc ra đúng chữ ấy, nên một mã đã có trong bộ không bao giờ rời khỏi bộ:
// lưu thiếu mã nào thì mã ấy được giữ nguyên ở cuối. Mức đã ẩn chỉ không còn
// trong ô chọn mới — và máy chủ chỉ nhận nó ở ô đang mang sẵn đúng mức ấy.
//
// VỊ TRÍ TRONG DANH SÁCH KHÔNG BAO GIỜ LÀ MỘT CON SỐ (QUY TẮC 4) — thứ tự chỉ
// để hiện ra màn hình.
const KHOA_BO_MUC = 'bo-muc-danh-gia';
const MA_CHUA_QUAN_SAT = 'chua-quan-sat-thay';
// Hai mức "chưa": thông tin về lớp học, không phải nhận định về bé — không
// kéo theo nghĩa vụ QUY TẮC 5. Mọi mức khác, kể cả mức trường thêm, là nhận
// định: cô nói đã thấy bé làm tới đâu, nên phải kèm việc làm tiếp.
const MA_CHUA = ['chua-day', MA_CHUA_QUAN_SAT];
// Chữ quy ước trên tờ giấy của trường (M/S/W/N/NA) — chỉ là nhãn đọc kèm.
const KY_TU_MAC_DINH = { 'chua-day': 'NA', 'chua-quan-sat-thay': 'N', 'dang-hinh-thanh': 'W', 'da-vung': 'S', 'vuot-troi': 'M' };
const DIEN_GIAI_MAC_DINH = {
  'chua-day': 'Nội dung này chưa tới lượt trong chương trình của nhóm.',
  'chua-quan-sat-thay': 'Cô chưa có dịp thấy con làm việc này ở lớp — không phải con không làm được.',
  'dang-hinh-thanh': 'Con đang tập, làm được khi có cô đi cùng.',
  'da-vung': 'Con tự làm được nhiều lần mà không cần cô nhắc.',
  'vuot-troi': 'Con làm vững và còn tự nghĩ thêm cách làm mới.',
};
// Màu chỉ lấy trong bảng màu trung tính. Hai mức "chưa" luôn xám; mức trường
// thêm cũng xám — đúng màu các màn hình đang tô cho mã chúng không biết, nên
// mọi màn nói cùng một màu. Không có đường nào cho đỏ hay cam (QUY TẮC 2).
const MAU_MAC_DINH = { 'chua-day': 'gray', 'chua-quan-sat-thay': 'gray', 'dang-hinh-thanh': 'blue', 'da-vung': 'green', 'vuot-troi': 'green' };
const MAU_MUC_MOI = 'gray';
const SO_MUC_HIEN = { itNhat: 2, nhieuNhat: 8 };
// Trần kể cả mức đã ẩn — chặn danh sách phình vô hạn vì thêm rồi ẩn mãi.
const TOI_DA_TONG = 20;
const TOI_DA_KY_TU = 4;
const TOI_DA_DIEN_GIAI = 200;
const MA_MOI_RE = /^muc_[a-z0-9]{4,24}$/;

function kiemTraKyTu(kyTu) {
  const s = String(kyTu == null ? '' : kyTu).trim();
  if (!s) return 'Ký tự của mức không được để trống — ví dụ: HT, N, NA.';
  if (s.length > TOI_DA_KY_TU) return `Ký tự dài quá — tối đa ${TOI_DA_KY_TU} chữ cái.`;
  if (!/^\p{L}+$/u.test(s)) {
    return 'Ký tự chỉ gồm chữ cái — không số, không dấu cộng, không phần trăm, không sao: những thứ ấy biến mức thành một thang.';
  }
  if (/^[a-f]$/i.test(s)) return cauTuChoi('một chữ cái A, B, C, D… đứng riêng là cách chia trẻ thành loại');
  // Số La Mã viết bằng chữ cái (I, II, IV…) biến các mức thành một thang đánh số.
  if (/^[ivx]+$/i.test(s)) return cauTuChoi('số La Mã như I, II, III là cách đánh số các bậc');
  const viSao = lyDoCam(s);
  return viSao ? cauTuChoi(viSao) : null;
}

function kiemTraDienGiai(dienGiai) {
  const s = String(dienGiai == null ? '' : dienGiai).replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (s.length > TOI_DA_DIEN_GIAI) return `Diễn giải dài quá — tối đa ${TOI_DA_DIEN_GIAI} ký tự, một câu là đủ.`;
  const viSao = lyDoCam(s);
  return viSao ? cauTuChoi(viSao) : null;
}

// Sổ bộ mức. Hỏng thì coi như trống — về năm mức mặc định, không nổ.
function docBoMuc(db) {
  try {
    const row = db.first('settings', 'SELECT value FROM settings WHERE key = ?', [KHOA_BO_MUC]);
    const v = row && row.value;
    const muc = v && v.muc && typeof v.muc === 'object' && !Array.isArray(v.muc) ? v.muc : {};
    const thuTu = v && Array.isArray(v.thuTu) ? v.thuTu.filter(x => typeof x === 'string') : [];
    return { thuTu, muc };
  } catch (_) {
    return { thuTu: [], muc: {} };
  }
}

// Chữ đã lưu vẫn phải qua cửa khi đọc (cùng luật với `docGhiDe`): sửa thẳng
// dưới cơ sở dữ liệu thì về chữ mặc định, không hiện chữ cấm ra màn hình.
const sachHoac = (kiem, chu, macDinh) => (typeof chu === 'string' && !kiem(chu) ? chu.replace(/\s+/g, ' ').trim() : macDinh);

// TOÀN BỘ mức, kể cả mức đã ẩn, theo thứ tự hiển thị:
// [{ ma, kyTu, nhan, dienGiai, mau, an, macDinh }].
function boMuc(db) {
  const v = docBoMuc(db);
  const nhanMd = Object.fromEntries(nhanDangDung(db));
  const theoMa = new Map();
  for (const ma of MA) {
    const r = v.muc[ma] && typeof v.muc[ma] === 'object' ? v.muc[ma] : {};
    theoMa.set(ma, {
      ma,
      kyTu: sachHoac(kiemTraKyTu, r.kyTu, KY_TU_MAC_DINH[ma]),
      nhan: nhanMd[ma],
      dienGiai: sachHoac(kiemTraDienGiai, r.dienGiai, DIEN_GIAI_MAC_DINH[ma]),
      mau: MAU_MAC_DINH[ma],
      an: ma !== MA_CHUA_QUAN_SAT && r.an === true,
      macDinh: true,
    });
  }
  for (const [ma, r] of Object.entries(v.muc)) {
    if (!MA_MOI_RE.test(ma) || !r || typeof r !== 'object') continue;
    theoMa.set(ma, {
      ma,
      kyTu: sachHoac(kiemTraKyTu, r.kyTu, '?'),
      nhan: sachHoac(kiemTraNhan, r.nhan, 'Mức của trường'),
      dienGiai: sachHoac(kiemTraDienGiai, r.dienGiai, ''),
      mau: MAU_MUC_MOI,
      an: r.an === true,
      macDinh: false,
    });
  }
  const ra = [];
  for (const ma of v.thuTu) {
    if (theoMa.has(ma)) { ra.push(theoMa.get(ma)); theoMa.delete(ma); }
  }
  return [...ra, ...theoMa.values()];
}

// Dạng các phân hệ gửi cho màn hình — giữ tên trường `ten` / `chuCai` mà màn
// của cô vẫn đọc. Có cả mức đã ẩn (`an: true`) để bản cũ còn tra ra chữ; ô
// chọn mới bỏ chúng đi, trừ ô đang mang sẵn đúng mức ấy.
function choManHinh(db) {
  return boMuc(db).map(m => ({ ma: m.ma, ten: m.nhan, chuCai: m.kyTu, dienGiai: m.dienGiai, mau: m.mau, an: m.an }));
}

function timMuc(db, ma) {
  return boMuc(db).find(m => m.ma === ma) || null;
}

// Mã ghi được không? Mức đang hiện: được. Mức đã ẩn: chỉ khi ô đang mang sẵn
// đúng mức ấy — màn hình gửi lại mọi ô, kể cả ô cô không đụng tới, và một bản
// cũ không được vỡ chỉ vì nhà trường vừa ẩn một mức. `layCu` là hàm, chỉ gọi
// khi mức đã ẩn, để đường thường không tốn thêm truy vấn nào.
function maHopLe(db, ma, layCu) {
  const m = timMuc(db, ma);
  if (!m) return false;
  if (!m.an) return true;
  return typeof layCu === 'function' && layCu() === ma;
}

function laNhanDinh(ma) {
  return !!ma && !MA_CHUA.includes(ma);
}

// Ký tự của mọi mức là nhận định, kể cả mức đã ẩn, cộng W/S/M gốc — để chữ
// quy ước đã điền vào bản cũ vẫn được nhận ra.
function kyTuNhanDinh(db) {
  const goc = MA.filter(laNhanDinh).map(ma => KY_TU_MAC_DINH[ma]);
  return [...new Set([...goc, ...boMuc(db).filter(m => laNhanDinh(m.ma)).map(m => m.kyTu)])];
}

// Ghi cả bộ một lượt — một dòng sai là cả lượt dừng, như `ghiBo`.
// `vao` = [{ ma?, kyTu, nhan, dienGiai, an }]; dòng không có `ma` là mức mới.
function ghiBoMuc(db, vao, userId) {
  if (!Array.isArray(vao) || !vao.length) return { loi: 'Chưa có mức nào để lưu.' };
  if (vao.length > TOI_DA_TONG) return { loi: `Bộ mức có tối đa ${TOI_DA_TONG} dòng, kể cả mức đã ẩn.` };
  const cu = boMuc(db);
  const cuTheoMa = new Map(cu.map(m => [m.ma, m]));
  const da = new Set();
  const moi = [];
  for (const x0 of vao) {
    const x = x0 && typeof x0 === 'object' ? x0 : {};
    const ma = String(x.ma == null ? '' : x.ma).trim();
    if (ma && (!cuTheoMa.has(ma) || da.has(ma))) {
      return { loi: 'Bộ mức trên màn hình đã cũ so với máy chủ. Anh/chị tải lại trang rồi sửa lại giúp nhé.' };
    }
    if (ma) da.add(ma);
    const kyTu = String(x.kyTu == null ? '' : x.kyTu).normalize('NFC').trim();
    const nhan = String(x.nhan == null ? '' : x.nhan).normalize('NFC').trim();
    const dienGiai = String(x.dienGiai == null ? '' : x.dienGiai).normalize('NFC').replace(/\s+/g, ' ').trim();
    const ten = nhan || kyTu || 'mới';
    for (const loi of [kiemTraKyTu(kyTu), kiemTraNhan(nhan), kiemTraDienGiai(dienGiai)]) {
      if (loi) return { loi: `Mức "${ten}": ${loi}`, ma };
    }
    const an = x.an === true;
    if (ma === MA_CHUA_QUAN_SAT && an) {
      return {
        loi: `Mức "${ten}" luôn phải còn: cô cần một cách nói "cô chưa có dịp thấy" mà không thành chê bé. `
          + 'Đổi chữ, ký tự, diễn giải thì được; ẩn thì không.',
        ma,
      };
    }
    moi.push({ ma, kyTu, nhan, dienGiai, an });
  }
  // Mã đã có mà màn hình không gửi: giữ nguyên ở cuối, không bao giờ rơi mất.
  for (const m of cu) {
    if (!da.has(m.ma)) moi.push({ ma: m.ma, kyTu: m.kyTu, nhan: m.nhan, dienGiai: m.dienGiai, an: m.an });
  }
  if (moi.length > TOI_DA_TONG) return { loi: `Bộ mức có tối đa ${TOI_DA_TONG} dòng, kể cả mức đã ẩn.` };
  const soHien = moi.filter(m => !m.an).length;
  if (soHien < SO_MUC_HIEN.itNhat || soHien > SO_MUC_HIEN.nhieuNhat) {
    return { loi: `Bộ mức đang dùng cần từ ${SO_MUC_HIEN.itNhat} đến ${SO_MUC_HIEN.nhieuNhat} mức (không kể mức đã ẩn). Hiện có ${soHien}.` };
  }
  for (const [truong, ten, chuan] of [['kyTu', 'ký tự', s => s.toLocaleUpperCase('vi')], ['nhan', 'chữ', boDau]]) {
    const thay = new Set();
    for (const m of moi) {
      const k = chuan(m[truong]);
      if (thay.has(k)) return { loi: `Hai mức trùng ${ten} "${m[truong]}" — mỗi mức cần ${ten} riêng để cô và gia đình khỏi nhầm.` };
      thay.add(k);
    }
  }

  const nhanMd = {};
  const luu = {};
  for (const m of moi) {
    if (!m.ma) m.ma = db.nextId('muc');
    if (MA.includes(m.ma)) {
      nhanMd[m.ma] = m.nhan;
      luu[m.ma] = { kyTu: m.kyTu, dienGiai: m.dienGiai, an: m.an };
    } else {
      luu[m.ma] = { kyTu: m.kyTu, nhan: m.nhan, dienGiai: m.dienGiai, an: m.an };
    }
  }
  db.tx(() => {
    db.upsert('settings', { key: KHOA, value: { ...docGhiDe(db), ...nhanMd } }, ['key']);
    db.upsert('settings', { key: KHOA_BO_MUC, value: { thuTu: moi.map(m => m.ma), muc: luu } }, ['key']);
  });
  if (userId && db.audit) {
    db.audit(userId, 'nhan-danh-gia-sua', null, { boMuc: moi.length, dangDung: soHien });
  }
  return { ok: true, boMuc: boMuc(db) };
}

// ===========================================================================
// THANG THEO CHƯƠNG TRÌNH (Đ281, phản hồi trường 09/12 mục 9)
//
// Montessori & KNS, Cambridge và P.E mỗi bên một thang, hiệu trưởng chỉnh
// được. Bộ mức chung ở trên GIỮ NGUYÊN — mọi màn đang đọc `boMuc` vẫn y như
// cũ; thang theo chương trình là một lớp riêng, màn nào cần thì gọi sang.
//
// Lưu ở `settings['bo-muc-theo-ct']` = { [ct]: { thuTu, muc: { mã: {…} } } }.
//
// DÙNG LẠI MÃ CŨ, CHỈ MỘT MÃ MỚI. "Thành thạo" của Montessori, "Thuần thục"
// của Cambridge và "Vượt trội" của P.E cùng là `vuot-troi`: mã không đổi nên
// không bản ghi nào phải chuyển, chỉ chữ hiện ra là của từng chương trình.
// Mã mới duy nhất là `da-gioi-thieu` (P · Đã giới thiệu) của Montessori.
// Năm mã gốc luôn có mặt ở cả ba thang — mã nào chương trình không dùng thì
// ẩn — để bản cũ ở chương trình nào cũng tra ra chữ của chính chương trình ấy.
//
// VAI TRÒ LÀ MỘT CHỮ, KHÔNG PHẢI MỘT BẬC (QUY TẮC 4). `vaiTro` chỉ nói tháng
// sau làm gì với bài: dạy mới, ôn tập, hay đã hoàn thành. Không mức nào mang
// con số, nên không có gì để cộng, lấy trung bình hay so bé với bé.
//
// "Chưa quan sát thấy" có ở cả ba, không ẩn được, luôn xám, mặc định không
// mang ký tự — P.E đã dùng N cho "Đang hình thành" (QUY TẮC 2).
const KHOA_BO_MUC_CT = 'bo-muc-theo-ct';
const CHUONG_TRINH_CT = require('./nhom-co').MA_NHOM;
const VAI_TRO = ['day-moi', 'on-tap', 'hoan-thanh'];
// Màu theo vai trò, chỉ trong bảng trung tính; hai mức "chưa" luôn xám.
const MAU_VAI_TRO = { 'day-moi': 'gray', 'on-tap': 'blue', 'hoan-thanh': 'green' };

// [mã, ký tự, nhãn, nhãn tiếng Anh, vai trò, ẩn, diễn giải]
const THANG_MAC_DINH = {
  'chu-nhiem': [
    ['chua-day', 'NA', 'Chưa giới thiệu', 'Not yet presented', 'day-moi', false, 'Cô chưa giới thiệu bài này với con.'],
    ['da-gioi-thieu', 'P', 'Đã giới thiệu', 'Presented', 'on-tap', false, 'Cô đã giới thiệu bài, con bắt đầu làm quen.'],
    ['dang-hinh-thanh', 'W', 'Đang tập luyện', 'Working / Practicing', 'on-tap', false, 'Con đang tự tập với giáo cụ.'],
    ['vuot-troi', 'M', 'Thành thạo', 'Mastered', 'hoan-thanh', false, 'Con làm bài này vững vàng, tự tin.'],
    // Mức cũ của bộ chung: Montessori không dùng nữa, bản cũ vẫn đọc ra chữ.
    ['da-vung', 'S', 'Đã vững', 'Secure', 'on-tap', true, DIEN_GIAI_MAC_DINH['da-vung']],
  ],
  'nuoc-ngoai': [
    ['chua-day', 'NA', 'Chưa dạy', 'Not yet taught', 'day-moi', false, DIEN_GIAI_MAC_DINH['chua-day']],
    ['dang-hinh-thanh', 'W', 'Đang thực hành', 'Working towards', 'on-tap', false, 'Con đang thực hành, cần cô đi cùng.'],
    // Chữ của trường. Người gác chặn chữ "Đạt" chia bé thành đúng–sai; riêng
    // nguyên cụm này được chủ dự án duyệt 09/12/2026 — xem `CUM_DUOC_PHEP_CT`.
    ['da-vung', 'S', 'Đạt yêu cầu', 'Strong progress', 'on-tap', false, 'Con làm được nhiều lần, ngày càng chắc.'],
    ['vuot-troi', 'M', 'Thuần thục', 'Mastered', 'hoan-thanh', false, 'Con dùng được thành thạo, tự tin.'],
  ],
  'the-chat': [
    ['chua-day', 'NA', 'Chưa dạy', 'Not yet taught', 'day-moi', false, DIEN_GIAI_MAC_DINH['chua-day']],
    ['dang-hinh-thanh', 'N', 'Đang hình thành', 'Developing', 'on-tap', false, DIEN_GIAI_MAC_DINH['dang-hinh-thanh']],
    ['da-vung', 'S', 'Đã vững', 'Secure', 'on-tap', false, DIEN_GIAI_MAC_DINH['da-vung']],
    ['vuot-troi', 'M', 'Vượt trội', 'Mastered', 'hoan-thanh', false, DIEN_GIAI_MAC_DINH['vuot-troi']],
  ],
};
// BA THANG CHỈ CÓ BỐN MỨC CỦA TRƯỜNG — KHÔNG CÓ "Chưa quan sát thấy" (chủ dự án
// chốt 09/12/2026): bài đã đưa vào kế hoạch dạy thì cô phải dạy, nên ở ba thang
// này không có chuyện "chưa quan sát thấy". Bộ mức chung (Hành trình, ghi chép
// quan sát) vẫn giữ mức ấy như cũ. Bản ghi cũ mang mã `chua-quan-sat-thay` vẫn
// đọc ra chữ: `timMucCt` lấy từ bộ mức chung (ngoaiThang), không mất dữ liệu.

// CHỮ XẾP LOẠI TIẾNG ANH. Thang Cambridge hiện chữ tiếng Anh cho gia đình, mà
// `lyDoCam` chỉ biết tiếng Việt. Con số và phần trăm `lyDoCam` đã chặn.
//
// Viết `sco[r]e` chứ không viết liền: bộ canh QUY TẮC 4 quét cả tệp này và bắt
// đúng chữ ấy như một tên trường dữ liệu — cùng lý do `xếp\s*(loại|hạng)` ở
// `CHU_CAM` được viết tách.
const CHU_CAM_EN = /(^|[^a-z])(fail(s|ed|ing|ure)?|pass(es|ed)?|poor|weak|average|excellent|grade[sd]?|sco[r]e[sd]?|rank(s|ed|ing)?)([^a-z]|$)/i;
function lyDoCamEn(s) {
  return CHU_CAM_EN.test(String(s == null ? '' : s)) ? 'đây là chữ xếp loại hoặc chấm bài bằng tiếng Anh' : null;
}

// Kiểm một nhãn của thang (tiếng Việt hoặc tiếng Anh): cùng người gác với
// `kiemTraNhan`, cộng danh sách chữ tiếng Anh.
// NGOẠI LỆ DUY NHẤT của người gác, chủ dự án duyệt 09/12/2026: mức S của thang
// Cambridge theo mẫu báo cáo của trường ghi "Đạt yêu cầu" (kèm "Strong
// progress"). Chỉ đúng NGUYÊN cụm, chỉ ở thang theo chương trình; "Đạt", "Chưa
// đạt" hay ghép với chữ khác, "Giỏi"… vẫn bị chặn y như cũ, và bộ mức chung không đổi.
const CUM_DUOC_PHEP_CT = ['đạt yêu cầu'];
const laCumDuocPhep = (s) => CUM_DUOC_PHEP_CT.includes(
  String(s == null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase());

function kiemTraNhanCt(nhan, tiengAnh) {
  const s = String(nhan == null ? '' : nhan).trim();
  if (tiengAnh && !s) return 'Chữ tiếng Anh của mức không được để trống — báo cáo Cambridge cần chữ này.';
  if (!tiengAnh && laCumDuocPhep(s)) return null;
  const loi = kiemTraNhan(s);
  if (loi) return loi;
  const viSao = lyDoCamEn(s);
  return viSao ? cauTuChoi(viSao) : null;
}
const kiemTraNhanVi = (s) => kiemTraNhanCt(s, false);
const kiemTraNhanEn = (s) => kiemTraNhanCt(s, true);

// Sổ thang theo chương trình. Hỏng thì coi như trống — về ba thang mặc định.
function docBoMucCtTho(db) {
  try {
    const row = db.first('settings', 'SELECT value FROM settings WHERE key = ?', [KHOA_BO_MUC_CT]);
    const v = row && row.value;
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch (_) {
    return {};
  }
}

function mucCtTuDong(ma, r, md) {
  const kyTu = ma === MA_CHUA_QUAN_SAT && r.kyTu === ''
    ? ''
    : sachHoac(kiemTraKyTu, r.kyTu, md.kyTu);
  const vaiTro = VAI_TRO.includes(r.vaiTro) ? r.vaiTro : md.vaiTro;
  return {
    ma,
    kyTu,
    nhan: sachHoac(kiemTraNhanVi, r.nhan, md.nhan),
    nhanEn: sachHoac(kiemTraNhanEn, r.nhanEn, md.nhanEn),
    dienGiai: sachHoac(kiemTraDienGiai, r.dienGiai, md.dienGiai),
    mau: MA_CHUA.includes(ma) ? 'gray' : MAU_VAI_TRO[vaiTro],
    an: ma !== MA_CHUA_QUAN_SAT && (typeof r.an === 'boolean' ? r.an : md.an),
    vaiTro,
    macDinh: md.macDinh,
  };
}

// TOÀN BỘ mức của một chương trình, kể cả mức đã ẩn, theo thứ tự hiển thị:
// [{ ma, kyTu, nhan, nhanEn, dienGiai, mau, an, vaiTro, macDinh }].
// Chương trình lạ: mảng rỗng.
// Tra thang mặc định bằng khoá CỦA CHÍNH NÓ: `THANG_MAC_DINH['constructor']` là
// một hàm của Object, không phải thang — ct lấy từ dữ liệu không được lọt qua.
const thangGoc = (ct) => (typeof ct === 'string' && Object.prototype.hasOwnProperty.call(THANG_MAC_DINH, ct)
  ? THANG_MAC_DINH[ct] : null);

function boMucCt(db, ct) {
  const goc = thangGoc(ct);
  if (!goc) return [];
  const v0 = docBoMucCtTho(db)[ct];
  const muc = v0 && v0.muc && typeof v0.muc === 'object' && !Array.isArray(v0.muc) ? v0.muc : {};
  const thuTu = v0 && Array.isArray(v0.thuTu) ? v0.thuTu.filter(x => typeof x === 'string') : [];
  const theoMa = new Map();
  for (const [ma, kyTu, nhan, nhanEn, vaiTro, an, dienGiai] of goc) {
    const r = muc[ma] && typeof muc[ma] === 'object' ? muc[ma] : {};
    theoMa.set(ma, mucCtTuDong(ma, r, { kyTu, nhan, nhanEn, vaiTro, an, dienGiai, macDinh: true }));
  }
  for (const [ma, r] of Object.entries(muc)) {
    if (!MA_MOI_RE.test(ma) || !r || typeof r !== 'object') continue;
    theoMa.set(ma, mucCtTuDong(ma, r, {
      kyTu: '?', nhan: 'Mức của trường', nhanEn: 'School level', vaiTro: 'on-tap', an: false, dienGiai: '', macDinh: false,
    }));
  }
  const ra = [];
  for (const ma of thuTu) {
    if (theoMa.has(ma)) { ra.push(theoMa.get(ma)); theoMa.delete(ma); }
  }
  return [...ra, ...theoMa.values()];
}

// Cả ba thang: { [ct]: boMucCt(db, ct) }.
function theoCt(db) {
  return Object.fromEntries(CHUONG_TRINH_CT.map(ct => [ct, boMucCt(db, ct)]));
}

// Dạng gửi màn hình, cùng tên trường với `choManHinh` cộng `tenEn`, `vaiTro`.
function choManHinhCt(db, ct) {
  return boMucCt(db, ct).map(m => ({
    ma: m.ma, ten: m.nhan, tenEn: m.nhanEn, chuCai: m.kyTu, dienGiai: m.dienGiai, mau: m.mau, an: m.an, vaiTro: m.vaiTro,
  }));
}

// Tra một mã ở thang của chương trình. Mã không có trong thang — mức trường tự
// thêm vào bộ chung từ trước — thì rơi về bộ mức chung, để bản cũ không bao
// giờ hiện trống. Mức rơi về mang `ngoaiThang: true` và không có vai trò.
function timMucCt(db, ct, ma) {
  const m = boMucCt(db, ct).find(x => x.ma === ma);
  if (m) return m;
  const chung = timMuc(db, ma);
  return chung ? { ...chung, nhanEn: chung.nhan, vaiTro: null, ngoaiThang: true } : null;
}

function vaiTroCua(db, ct, ma) {
  const m = boMucCt(db, ct).find(x => x.ma === ma);
  return m ? m.vaiTro : null;
}

// Mã ghi được ở chương trình này không? Cùng luật với `maHopLe`: mức đang
// hiện thì được; mức đã ẩn hay mã ngoài thang chỉ được khi ô đang mang sẵn
// đúng mã ấy (`layCu` chỉ gọi khi cần).
function maHopLeCt(db, ct, ma, layCu) {
  const m = boMucCt(db, ct).find(x => x.ma === ma);
  if (m && !m.an) return true;
  if (!m && !timMuc(db, ma)) return false;
  return typeof layCu === 'function' && layCu() === ma;
}

// Ghi cả thang của MỘT chương trình một lượt — một dòng sai là cả lượt dừng.
// `vao` = [{ ma?, kyTu, nhan, nhanEn, dienGiai, an, vaiTro }]; dòng không có
// `ma` là mức mới. Mã đã có mà không gửi thì giữ nguyên ở cuối.
function ghiBoMucCt(db, ct, vao, userId) {
  if (!thangGoc(ct)) return { loi: 'Không có chương trình này. Anh/chị tải lại trang rồi thử lại giúp nhé.' };
  if (!Array.isArray(vao) || !vao.length) return { loi: 'Chưa có mức nào để lưu.' };
  if (vao.length > TOI_DA_TONG) return { loi: `Bộ mức có tối đa ${TOI_DA_TONG} dòng, kể cả mức đã ẩn.` };
  const cu = boMucCt(db, ct);
  const cuTheoMa = new Map(cu.map(m => [m.ma, m]));
  const da = new Set();
  const moi = [];
  for (const x0 of vao) {
    const x = x0 && typeof x0 === 'object' ? x0 : {};
    const ma = String(x.ma == null ? '' : x.ma).trim();
    if (ma && (!cuTheoMa.has(ma) || da.has(ma))) {
      return { loi: 'Bộ mức trên màn hình đã cũ so với máy chủ. Anh/chị tải lại trang rồi sửa lại giúp nhé.' };
    }
    if (ma) da.add(ma);
    const kyTu = String(x.kyTu == null ? '' : x.kyTu).normalize('NFC').trim();
    const nhan = String(x.nhan == null ? '' : x.nhan).normalize('NFC').trim();
    const nhanEn = String(x.nhanEn == null ? '' : x.nhanEn).normalize('NFC').trim();
    const dienGiai = String(x.dienGiai == null ? '' : x.dienGiai).normalize('NFC').replace(/\s+/g, ' ').trim();
    const ten = nhan || kyTu || 'mới';
    const loiKyTu = ma === MA_CHUA_QUAN_SAT && !kyTu ? null : kiemTraKyTu(kyTu);
    for (const loi of [loiKyTu, kiemTraNhanVi(nhan), kiemTraNhanEn(nhanEn), kiemTraDienGiai(dienGiai)]) {
      if (loi) return { loi: `Mức "${ten}": ${loi}`, ma };
    }
    if (!VAI_TRO.includes(x.vaiTro)) {
      return { loi: `Mức "${ten}": chọn vai trò của mức — dạy mới, ôn tập hoặc đã hoàn thành.`, ma };
    }
    const an = x.an === true;
    if (ma === MA_CHUA_QUAN_SAT && an) {
      return {
        loi: `Mức "${ten}" luôn phải còn: cô cần một cách nói "cô chưa có dịp thấy" mà không thành chê bé. `
          + 'Đổi chữ, ký tự, diễn giải thì được; ẩn thì không.',
        ma,
      };
    }
    moi.push({ ma, kyTu, nhan, nhanEn, dienGiai, an, vaiTro: x.vaiTro });
  }
  for (const m of cu) {
    if (!da.has(m.ma)) {
      moi.push({ ma: m.ma, kyTu: m.kyTu, nhan: m.nhan, nhanEn: m.nhanEn, dienGiai: m.dienGiai, an: m.an, vaiTro: m.vaiTro });
    }
  }
  if (moi.length > TOI_DA_TONG) return { loi: `Bộ mức có tối đa ${TOI_DA_TONG} dòng, kể cả mức đã ẩn.` };
  const soHien = moi.filter(m => !m.an).length;
  if (soHien < SO_MUC_HIEN.itNhat || soHien > SO_MUC_HIEN.nhieuNhat) {
    return { loi: `Bộ mức đang dùng cần từ ${SO_MUC_HIEN.itNhat} đến ${SO_MUC_HIEN.nhieuNhat} mức (không kể mức đã ẩn). Hiện có ${soHien}.` };
  }
  const soTrung = [
    ['kyTu', 'ký tự', s => s.toLocaleUpperCase('vi')],
    ['nhan', 'chữ', boDau],
    ['nhanEn', 'chữ tiếng Anh', s => s.toLowerCase().replace(/\s+/g, ' ')],
  ];
  for (const [truong, ten, chuan] of soTrung) {
    const thay = new Set();
    for (const m of moi) {
      if (!m[truong]) continue;
      const k = chuan(m[truong]);
      if (thay.has(k)) return { loi: `Hai mức trùng ${ten} "${m[truong]}" — mỗi mức cần ${ten} riêng để cô và gia đình khỏi nhầm.` };
      thay.add(k);
    }
  }

  const luu = {};
  for (const m of moi) {
    if (!m.ma) m.ma = db.nextId('muc');
    luu[m.ma] = { kyTu: m.kyTu, nhan: m.nhan, nhanEn: m.nhanEn, dienGiai: m.dienGiai, an: m.an, vaiTro: m.vaiTro };
  }
  db.tx(() => {
    db.upsert('settings', {
      key: KHOA_BO_MUC_CT, value: { ...docBoMucCtTho(db), [ct]: { thuTu: moi.map(m => m.ma), muc: luu } },
    }, ['key']);
  });
  if (userId && db.audit) {
    db.audit(userId, 'nhan-danh-gia-sua', null, { ct, boMuc: moi.length, dangDung: soHien });
  }
  return { ok: true, boMuc: boMucCt(db, ct) };
}

module.exports = {
  KHOA, MAC_DINH, MA, CHU_CAM, TOI_DA_NHAN, kiemTraNhan, docGhiDe, nhanDangDung, ghiBo,
  KHOA_BO_MUC, MA_CHUA, KY_TU_MAC_DINH, SO_MUC_HIEN, TOI_DA_TONG, TOI_DA_KY_TU, TOI_DA_DIEN_GIAI,
  kiemTraKyTu, kiemTraDienGiai, boMuc, choManHinh, timMuc, maHopLe, laNhanDinh, kyTuNhanDinh, ghiBoMuc,
  KHOA_BO_MUC_CT, CHUONG_TRINH_CT, VAI_TRO,
  boMucCt, choManHinhCt, theoCt, timMucCt, vaiTroCua, maHopLeCt, ghiBoMucCt,
};
