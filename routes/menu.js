// Phân hệ Thực đơn bán trú: xem thực đơn tuần trước / tuần này / tuần sau
// (cả phụ huynh và giáo viên); quản trị (văn phòng, nhà bếp) soạn và sửa.
const db = require('../lib/db');
const ngay = require('../lib/ngay');
const { requireRole } = require('../lib/auth');
const tb = require('../lib/thong-bao');
const uploads = require('../lib/uploads');
const xlsx = require('../lib/xlsx');
// Kho thực đơn mẫu và lịch xoay vòng (Đ260d). Luật gộp bốn lớp nằm ở đó.
const mau = require('../lib/thuc-don-mau');
const henGio = require('../lib/hen-gio');
const ngayHoc = require('../lib/ngay-hoc');
const modules = require('../lib/modules');
const st = require('../lib/sua-thu-hoi');

// Giới hạn để dữ liệu lưu xuống luôn hiển thị lại được trên điện thoại.
const TOI_DA_BUA = 5;        // số bữa mỗi ngày
const TOI_DA_MON_BUA = 20;   // số món mỗi bữa
const TOI_DA_TEN_MON = 100;  // độ dài tên món
const TOI_DA_NGAY_MOT_LAN = 7;  // số ngày gửi lên trong một lần soạn cả tuần

// TỆP THỰC ĐƠN CẢ TUẦN (Đ160 — TD-04).
//
// Ba tệp mỗi tuần mỗi cơ sở là rộng rãi: bếp thường gửi đúng một tệp. Trần có
// mặt để một lần bấm nhầm liên tục không lấp đầy đĩa của trường.
const TOI_DA_TEP_TUAN = 3;
const TOI_DA_TEN_TEP = 120;
// Ba loại, và cố ý không nhiều hơn:
//   pdf/docx — thứ bếp gửi qua Zalo cho văn phòng
//   anh      — ảnh chụp tờ thực đơn dán ở bếp, thứ nhanh nhất với điện thoại
// Excel thì đã có đường riêng và tốt hơn hẳn: tệp Excel mẫu (Đ226) và ô "dán bảng" của Đ132 đưa thẳng
// nội dung vào bảng thực đơn, tức là gia đình đọc được theo từng ngày, phân hệ
// Tiền ăn đối chiếu được. Nhận một tệp .xlsx rồi treo nguyên lên thì app không
// đọc được một chữ nào trong đó.
const LOAI_TEP = ['pdf', 'docx', 'anh'];

// Thứ Hai của tuần cách tuần hiện tại `week` tuần (âm = quá khứ), trả về
// YYYY-MM-DD theo GIỜ VIỆT NAM.
//
// Bản cũ tính bằng giờ máy chủ (`new Date()` rồi getFullYear/getMonth/getDate).
// Sáng sớm ở Việt Nam mà máy chủ đứng ở UTC thì "tuần này" của thực đơn lệch
// một ngày so với "hôm nay" của sổ điểm danh — hai màn cô mở cạnh nhau mỗi
// sáng. Nay cả app chỉ có một định nghĩa, ở lib/ngay.js.
function thuHaiCuaTuan(week) {
  return congNgay(ngay.homNay(), -lechThuHai(ngay.homNay()) + week * 7);
}

// Cộng n ngày vào một chuỗi YYYY-MM-DD. Neo vào T00:00:00Z rồi cộng theo mili
// giây: phép này không đi qua múi giờ nào cả nên không bao giờ lệch một ngày.
function congNgay(ngayStr, n) {
  const t = Date.parse(`${ngayStr}T00:00:00Z`);
  if (Number.isNaN(t)) return '';
  return new Date(t + n * 86400000).toISOString().slice(0, 10);
}

// Hôm đó cách thứ Hai của tuần mấy ngày (thứ Hai = 0, Chủ nhật = 6).
function lechThuHai(ngayStr) {
  const t = Date.parse(`${ngayStr}T00:00:00Z`);
  return (new Date(t).getUTCDay() + 6) % 7;
}

// Chuẩn hóa danh sách bữa ăn của một ngày. Trả về null nếu không hợp lệ.
function lamSachBuaAn(meals) {
  if (!Array.isArray(meals) || !meals.length || meals.length > TOI_DA_BUA) return null;
  const out = [];
  for (const m of meals) {
    const o = m && typeof m === 'object' ? m : {};
    const label = String(o.label || '').trim().slice(0, 40);
    if (!label) return null; // mỗi bữa phải có tên
    if (o.items !== undefined && !Array.isArray(o.items)) return null;
    out.push({
      type: String(o.type || 'other').trim().slice(0, 20) || 'other',
      label,
      time: String(o.time || '').trim().slice(0, 20),
      items: (o.items || [])
        .map(it => String(it ?? '').trim().slice(0, TOI_DA_TEN_MON))
        .filter(Boolean)
        .slice(0, TOI_DA_MON_BUA),
    });
  }
  return out;
}

// BA CƠ SỞ NẤU RIÊNG BẾP — nhà trường chốt ngày 30/08.
//
// Trước đợt này thực đơn là của CẢ TRƯỜNG: một bản ghi mỗi ngày trong `menus`,
// và quản lý cơ sở bị chặn không cho sửa, vì hai người sửa thì người sau âm
// thầm ghi đè người trước.
//
// Nay mỗi cơ sở có bảng riêng `menu_campus`. Luật đọc và ghi gói gọn trong ba
// hàm dưới đây, để không chỗ nào trong tệp này phải tự đoán lại.

// Cơ sở mà một người ĐANG XEM thực đơn của.
//
// • Gia đình  → cơ sở của nhóm con đang học.
// • Cô        → cơ sở của nhóm cô phụ trách.
// • Quản trị Cấp 3 → cơ sở mình bị khoá vào.
// • Quản trị Cấp 1 → không cố định; lấy theo `?campusId=` nếu có, không thì
//                    xem bản dùng chung.
//
// Trả về null nghĩa là "không gắn với cơ sở nào" — khi đó đọc bản dùng chung,
// đúng như app vẫn chạy từ trước tới nay.
function coSoDangXem(user, campusIdMuon) {
  if (!user) return null;
  if (user.role === 'admin') {
    // `phamViCoSo` trả về MỘT MÃ cơ sở (chuỗi) hoặc null, không phải mảng.
    //
    // Bản đầu của hàm này viết `khoa.length === 1` như thể nó là mảng. Chuỗi
    // 'cs2' cũng có `.length`, bằng 3, nên điều kiện không bao giờ đúng và mọi
    // quản lý cơ sở rơi xuống nhánh Cấp 1 — tức ghi thẳng vào bảng dùng chung.
    // Phép thử tay bắt được ngay: món của cơ sở 2 hiện lên màn hình gia đình
    // cơ sở 1. Đúng cái hỏng mà chú thích cũ ở đường PUT đã cảnh báo.
    const khoa = db.phamViCoSo(user);
    if (khoa) return khoa;
    return campusIdMuon && db.canAccessCampus(user, campusIdMuon) ? campusIdMuon : null;
  }
  // Gia đình có con học ở HAI cơ sở (cô dạy hai cơ sở cũng vậy): không được
  // chết cứng ở cơ sở "đầu danh sách". Tôn trọng `?campusId=` khi nó nằm trong
  // các cơ sở CỦA CHÍNH HỌ — để màn hình đổi theo bé đang chọn — còn không
  // gửi gì thì lấy cơ sở đầu tiên, đúng hành vi cũ.
  const nhom = db.classIdsOf(user);
  const cuaMinh = [];
  for (const c of (nhom || [])) {
    const cs = db.campusOfClass(c);
    if (cs && !cuaMinh.includes(cs)) cuaMinh.push(cs);
  }
  if (campusIdMuon && cuaMinh.includes(campusIdMuon)) return campusIdMuon;
  return cuaMinh[0] || null;
}

// Cơ sở mà một người quản trị ĐƯỢC GHI vào.
//
// Cấp 3 chỉ ghi được cơ sở mình. Cấp 1 ghi được bất cứ cơ sở nào nếu nói rõ
// `campusId`, và ghi vào bản DÙNG CHUNG nếu không nói gì — giữ nguyên đường cũ
// cho trường một bếp.
//
// Trả về { ok: false, loi } nếu không được phép.
function coSoDuocGhi(user, campusIdMuon) {
  const khoa = db.phamViCoSo(user);
  if (khoa) {
    if (campusIdMuon && campusIdMuon !== khoa) {
      return { ok: false, loi: 'Tài khoản này chỉ soạn được thực đơn của cơ sở mình phụ trách' };
    }
    return { ok: true, campusId: khoa };
  }
  if (campusIdMuon && !db.findCampus(campusIdMuon)) {
    return { ok: false, loi: 'Không tìm thấy cơ sở này' };
  }
  return { ok: true, campusId: campusIdMuon || null };
}

// QUYỀN ĐỌC MỘT TỆP THỰC ĐƠN — hỏi thẳng bằng hai hàm gốc, không mượn
// `coSoDangXem` (Đ160).
//
// `coSoDangXem` trả lời câu "màn hình này nên MỞ SẴN cơ sở nào" — nó có nhánh
// "không gửi gì thì lấy cơ sở đầu tiên của mình", đúng cho việc chọn mặc định
// và sai cho việc canh quyền: một câu hỏi về CHÍNH tệp này thì không được có
// đường lùi nào cả.
//
// Tệp của cả trường (campusId rỗng) thì ai đọc được thực đơn đều đọc được —
// đó là thực đơn của trường, không phải dữ liệu của một đứa trẻ nào.
function xemDuocTepCoSo(user, campusId) {
  if (!user) return false;
  if (!campusId) return true;
  if (user.role === 'admin') return db.canAccessCampus(user, campusId);
  // Cô và gia đình: có nhóm nào CỦA MÌNH thuộc cơ sở ấy không.
  return db.classIdsOfCampus(campusId).some(cid => db.canAccessClass(user, cid));
}

// Tệp thực đơn của một tuần (Đ160). Tệp riêng của cơ sở đứng trước tệp dùng
// chung cả trường — cùng thứ tự ưu tiên với chính bảng thực đơn.
//
// KHÔNG TRẢ VỀ TÊN TỆP TRONG KHO. Màn hình chỉ cần mã dòng để dựng đường
// `/api/menu/tep/<id>`; tên tệp thật là thứ chỉ máy chủ cần biết, và in ra là
// mời người ta thử đoán tên tệp khác trong cùng kho.
function tepCuaTuan(thuHai, campusId) {
  const dk = campusId ? "(campusId = '' OR campusId = ?)" : "campusId = ''";
  const thamSo = campusId ? [thuHai, campusId] : [thuHai];
  return db.all('menu_tep',
    `SELECT id, tuNgay, campusId, tenGoc, bytes, loai, taoLuc FROM menu_tep
      WHERE tuNgay = ? AND ${dk} ORDER BY campusId DESC, taoLuc`, thamSo)
    .map(t => ({
      id: t.id,
      tenGoc: t.tenGoc,
      bytes: Number(t.bytes) || 0,
      loai: t.loai,
      rieng: !!t.campusId,
      taoLuc: t.taoLuc,
    }));
}

// Thực đơn của một khoảng ngày cho một cơ sở, ĐÃ GỘP với bản dùng chung.
//
// Dòng riêng của cơ sở thắng; ngày nào cơ sở chưa soạn riêng thì lấy bản dùng
// chung. Nhờ vậy trường có thể chỉ soạn riêng đúng những ngày bếp nấu khác.
// Từ Đ260d mỗi phạm vi có thêm lớp thực đơn mẫu theo lịch — luật gộp đầy đủ ở
// `lib/thuc-don-mau.js`, mỗi ngày kèm `tuMau` (mẫu nào, hoặc null).
function thucDonCua(campusId, from, to) {
  return [...mau.giaiKhoang(campusId, from, to).values()];
}

// THỰC ĐƠN NGÀY HỌC BÙ (Đ263). Ngày học bù là ngày học đầy đủ, bếp nấu như
// ngày thường, nên văn phòng soạn được và gia đình xem được thực đơn hôm ấy
// (chủ dự án chốt 30/11). Thứ Bảy bé học thêm theo đợt thì không có thực đơn.
// Mẫu xoay vòng không tự sinh cho ngày học bù: để trống tới khi văn phòng soạn.
//
// `phamVi` theo ba nghĩa của `lib/ngay-hoc.js`: mã cơ sở → học bù cả trường và
// của cơ sở đó; '' → chỉ học bù cả trường; null (bản dùng chung, văn phòng
// Cấp 1) → học bù của mọi cơ sở, vì cơ sở chưa soạn riêng thì ăn bản dùng chung.
// Trả về [{ngay, ten}] theo ngày, mỗi ngày một dòng.
function hocBuCuaBep(phamVi, tu, den) {
  const theoNgay = new Map();
  for (const r of ngayHoc.hocBuTrongKhoang(tu, den, phamVi)) {
    if (!ngayHoc.laNgayHocMacDinh(r.ngay) && !theoNgay.has(r.ngay)) theoNgay.set(r.ngay, { ngay: r.ngay, ten: r.ten });
  }
  return [...theoNgay.values()];
}

// Bếp này có nấu ngày đó không: thứ Hai – thứ Sáu, hoặc ngày học bù. Dùng ở
// đường nạp tệp Excel và tin báo gia đình. Đường lưu từng ngày / cả tuần KHÔNG
// chặn ngày cuối tuần (giữ đúng hành vi cũ); màn xem chỉ đưa ra thứ Hai – thứ
// Sáu và ngày học bù.
function laNgayCoThucDon(campusId, date) {
  return ngayHoc.laNgayHocMacDinh(date) || hocBuCuaBep(campusId || null, date, date).length > 0;
}

// ===========================================================================
// TỆP EXCEL MẪU: TẢI VỀ → ĐIỀN → NẠP LÊN, APP TỰ ĐIỀN TỪNG NGÀY (góp ý 06/10, mục 3)
// ===========================================================================
//
// Trường: *"phần dán thực đơn từ bảng Excel/Word chưa đúng ý định. Hãy tạo 1
// form mẫu bằng Excel theo đúng cấu trúc bạn cần, sau đó mình sẽ up lên và bạn
// sẽ tự điền vào từng ngày"*. Cùng khuôn với tệp cân đo của Đ205 (tải mẫu đã
// điền sẵn tên → điền → nạp lại), nhưng là .xlsx thật — bếp làm việc trên
// Excel, không trên CSV.
//
// MẪU THEO THÁNG: mỗi hàng một ngày học (thứ Hai – thứ Sáu), mỗi cột một bữa;
// ô nhiều món thì xuống dòng (Alt+Enter) hoặc cách nhau bằng dấu chấm phẩy —
// đúng luật tách món của ô "Dán bảng" cũ (Đ132, đã gỡ ở Đ231) — món đã soạn theo
// luật ấy đọc lại vẫn y nguyên.
// Ngày đã có thực đơn thì mẫu điền sẵn món, sửa trên đó là xong.
//
// NẠP LÊN LÀ HAI BƯỚC: xem trước (không ghi gì) rồi mới lưu. Ngày có món trong
// tệp thì THAY cả ngày; ngày để trống trong tệp thì KHÔNG đụng tới — nạp một
// tệp thiếu vài ngày không được xoá thực đơn đang có của những ngày ấy.
//
// MẪU THEO TUẦN (góp ý 16/10, mục 1): *"Để upload theo tuần k cần để theo
// tháng"*, *"Bữa sáng để luôn 3 dòng riêng biệt"*. Đúng khuôn bảng của trường:
// cột A là bữa kèm giờ (ô gộp dọc), cột B → F là Thứ Hai → Thứ Sáu, MỖI Ô MỘT
// MÓN. Đây là mẫu màn hình phát ra; mẫu tháng vẫn tải được bằng `?thang=` và
// tệp tháng trường đã điền vẫn nạp được.
//
// Năm bữa PHẢI KHỚP `BUA_MAC_DINH` ở public/js/views/menu.js — Nhật ký ngày
// đọc thực đơn theo đúng mã `type` ấy. `test:thuc-don-excel` canh hai bản.
// Tên và giờ theo ảnh mẫu 16/10; thực đơn đã lưu giữ nguyên tên, giờ của nó.
const BUA_MAU = [
  { type: 'breakfast', label: 'Bữa sáng', time: '08:00' },
  { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30' },
  { type: 'lunch', label: 'Bữa trưa', time: '11:20' },
  { type: 'snack', label: 'Bữa phụ chiều', time: '14:00' },
  { type: 'milk', label: 'Bữa sữa chiều', time: '15:30' },
];
// Số dòng mỗi bữa trong mẫu tuần, theo ảnh của trường. Bữa nào tuần đó nhiều
// món hơn thì mẫu thêm dòng — không cắt món. Bữa trưa ghi giờ của hai lứa.
const KHUON_TUAN = {
  breakfast: { dong: 3 },
  snack_sang: { dong: 1 },
  lunch: { dong: 6, gio: '0–3 tuổi: 11h20\n3–6 tuổi: 11h40' },
  snack: { dong: 2 },
  milk: { dong: 1 },
};
const TEN_THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const TOI_DA_HANG_EXCEL = 70;          // hơn hai tháng ngày học
const TOI_DA_TEP_EXCEL = 3 * 1024 * 1024;

// Tiêu đề cột → bữa. Khớp đúng tên trong mẫu trước, rồi mới tới các cách gọi
// khác (cùng bộ với `nhanBua` của màn soạn).
function buaTheoTieuDe(ten) {
  const t = String(ten || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const dung = BUA_MAU.find(b => b.label.toLowerCase() === t);
  if (dung) return dung;
  const bang = [
    ['breakfast', /^(bữa )?sáng$|breakfast|bua sang/],
    ['snack_sang', /phụ sáng|phu sang|snack.*(am|sáng|morning)|^snacks? ?1$|^(bữa )?phụ 1$/],
    ['lunch', /trưa|lunch|bua trua/],
    ['snack', /phụ chiều|phu chieu|xế|xe$|snack|^(bữa )?phụ 2$/],
    ['milk', /sữa|sua|milk/],
  ];
  for (const [type, re] of bang) if (re.test(t)) return BUA_MAU.find(b => b.type === type);
  return buaPhuTheoGio(t);
}

// "Bữa phụ 9h30", "Bữa phụ 15h": bếp trường gọi bữa phụ theo GIỜ chứ không theo
// sáng/chiều (Đ261e). Trước 12 giờ là bữa phụ sáng, từ 12 giờ là bữa phụ
// chiều. Không ghi giờ thì không đoán.
function buaPhuTheoGio(o) {
  if (!/\bphu\b/.test(boDau(o))) return null;
  const gio = gioTrongO(o);
  if (!gio) return null;
  return BUA_MAU.find(b => b.type === (gio < '12:00' ? 'snack_sang' : 'snack'));
}

// Ô ngày → "YYYY-MM-DD". Nhận số sê-ri của Excel, "05/10/2026", "5/10/2026",
// "05-10-2026", "2026-10-05". Ngày không có thật (30/02) → null.
function ngayTuO(gt) {
  if (typeof gt === 'number') return xlsx.ngayTuSoExcel(gt);
  const s = String(gt || '').trim();
  let y, m, d;
  let k = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (k) { y = +k[1]; m = +k[2]; d = +k[3]; } else {
    k = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s);
    if (!k) return null;
    d = +k[1]; m = +k[2]; y = +k[3];
  }
  const t = Date.UTC(y, m - 1, d);
  const ra = new Date(t).toISOString().slice(0, 10);
  return new Date(t).getUTCDate() === d && new Date(t).getUTCMonth() === m - 1 ? ra : null;
}
const tachMon = (o) => String(o ?? '').split(/[;\n•]/).map(x => x.trim()).filter(Boolean);
const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
// Thứ Hai → "19/10 – 23/10/2026" (qua năm thì ghi năm ở cả hai đầu). Tuần có
// ngày học bù thứ Bảy / Chủ nhật thì truyền ngày cuối để tiêu đề kéo tới đó.
const tenTuan = (thuHai, ngayCuoi) => {
  const thuSau = ngayCuoi && ngayCuoi > congNgay(thuHai, 4) && ngayCuoi <= congNgay(thuHai, 6) ? ngayCuoi : congNgay(thuHai, 4);
  return `${ddmm(thuHai)}${thuHai.slice(0, 4) === thuSau.slice(0, 4) ? '' : `/${thuHai.slice(0, 4)}`} – ${ddmm(thuSau)}/${thuSau.slice(0, 4)}`;
};

// ---- Đọc khuôn TUẦN ----
const boDau = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u0111\u0110]/g, 'd').toLowerCase();
const chuMotDong = (o) => String(o ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
const THU_CHU = { hai: 0, ba: 1, tu: 2, nam: 3, sau: 4, bay: 5 };

// Ô tiêu đề cột ngày: "Thứ Hai", "Thứ 2", "T2"… "Chủ nhật", kèm ngày phía sau
// nếu có ("Thứ Hai\n19/10"). Trả về { lech: 0 = Thứ Hai … 6 = Chủ nhật, d, m, y }.
function thuCuaO(gt) {
  if (typeof gt !== 'string') return null;
  const s = boDau(gt).trim();
  const k = /^(?:thu\s*(hai|ba|tu|nam|sau|bay|[2-7])|t\s*([2-7])|(chu\s*nhat|cn))(?![a-z0-9])/.exec(s);
  if (!k) return null;
  const lech = k[3] ? 6 : (k[2] ? Number(k[2]) - 2 : (THU_CHU[k[1]] ?? Number(k[1]) - 2));
  const n = /(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{4}|\d{2}))?/.exec(s.slice(k[0].length));
  if (!n) return { lech };
  return { lech, d: Number(n[1]), m: Number(n[2]), y: n[3] ? Number(n[3].length === 2 ? `20${n[3]}` : n[3]) : null };
}

// "dd/mm" không ghi năm → năm làm ngày đó gần `moc` nhất (tuần soạn quanh Tết Dương lịch).
function ngayGanMoc(d, m, moc) {
  const y0 = Number(moc.slice(0, 4));
  let tot = null;
  for (const y of [y0 - 1, y0, y0 + 1]) {
    const s = ngayTuO(`${y}-${m}-${d}`);
    if (s && (!tot || Math.abs(Date.parse(s) - Date.parse(moc)) < Math.abs(Date.parse(tot) - Date.parse(moc)))) tot = s;
  }
  return tot;
}

// Tên bữa ở cột A → bữa của mẫu. Tên đúng như mẫu trước, rồi mới tới cách gọi
// khác. "Sữa" xét TRƯỚC "chiều": "Bữa sữa chiều" là bữa sữa, không phải bữa phụ.
// Chỉ đọc dòng đầu của ô — các dòng sau là giờ ăn.
function buaTheoTenBua(o) {
  const ten = boDau(String(o ?? '').trim().split('\n')[0]).replace(/\s+/g, ' ').trim();
  if (!ten) return null;
  const dung = BUA_MAU.find(b => boDau(b.label) === ten);
  if (dung) return dung;
  const bang = [
    ['snack_sang', /phu sang/],
    ['milk', /\bsua\b|milk/],
    ['breakfast', /\bsang\b|breakfast/],
    ['lunch', /\btrua\b|lunch/],
    ['snack', /\bchieu\b|\bxe\b|snack/],
  ];
  for (const [type, re] of bang) if (re.test(ten)) return BUA_MAU.find(b => b.type === type);
  // Giờ có thể nằm ở dòng dưới của ô ("Bữa phụ\n9h30") — xét cả ô.
  return buaPhuTheoGio(String(o ?? ''));
}

// Giờ đầu tiên ghi trong ô tên bữa: "8h" → 08:00, "9h30", "11:20". "0-3: 11h20"
// ra 11:20 — số chỉ lứa tuổi đứng trước dấu hai chấm không phải giờ.
function gioTrongO(o) {
  const re = /(?<!\d)(\d{1,2})\s?h(\d{2})?(?!\d)|(?<!\d)(\d{1,2}):(\d{2})(?!\d)/gi;
  for (const k of String(o ?? '').matchAll(re)) {
    const h = Number(k[1] ?? k[3]); const p = Number(k[2] ?? k[4] ?? 0);
    if (h <= 23 && p <= 59) return `${String(h).padStart(2, '0')}:${String(p).padStart(2, '0')}`;
  }
  return '';
}

// Bảng tuần: hàng `hangTieuDe` có các ô Thứ, cột bên trái chúng là tên bữa. Ô
// tên bữa trống thì mang tên bữa của dòng trên xuống — đọc được cả bảng gộp ô
// lẫn bảng chỉ ghi tên ở dòng đầu. Ngày = Thứ Hai của tuần đã chọn + lệch.
// `boQuaNgay` (thực đơn mẫu, Đ260d): mẫu không thuộc tuần nào, nên ngày ghi
// dưới chữ Thứ — tệp trường đang dùng có ghi — không được từ chối hay nhắc lệch.
// `laNgayHocBu(date)` (Đ263): cột thứ Bảy, Chủ nhật được đọc khi ngày ấy là ngày
// học bù của bếp; không truyền (thực đơn mẫu) thì bỏ qua như trước.
function docKhuonTuan(trang, hangTieuDe, cacO, tuanChon, { boQuaNgay = false, laNgayHocBu = null } = {}) {
  const canhBao = [];
  const moc = tuanChon || ngay.homNay();
  for (const c of cacO) if (c.d) c.ngay = c.y ? ngayTuO(`${c.y}-${c.m}-${c.d}`) : ngayGanMoc(c.d, c.m, moc);
  const coNgay = cacO.find(c => c.ngay);
  const thuHai = tuanChon ? congNgay(tuanChon, -lechThuHai(tuanChon))
    : (coNgay ? congNgay(coNgay.ngay, -lechThuHai(coNgay.ngay)) : null);
  if (!thuHai) {
    return { loi: 'Chưa biết tệp này là thực đơn của tuần nào. Chọn tuần trên màn hình rồi nạp lại, '
      + 'hoặc ghi ngày dưới chữ Thứ ở hàng tiêu đề (ví dụ: Thứ Hai 19/10).' };
  }
  // MỌI ngày ghi dưới chữ Thứ cùng một tuần KHÁC tuần đã chọn → từ chối, không
  // lưu gì. Mẫu của app luôn ghi ngày, còn ô chọn tuần mỗi lần mở lại app quay về
  // "tuần sau": tải mẫu hôm trước, hôm sau nạp mà quên chọn lại tuần là đè thực
  // đơn của một tuần khác. Ngày lộn xộn (nhiều tuần) thì không biết tệp của tuần
  // nào — theo tuần đã chọn, kèm lời nhắc ở dưới.
  if (tuanChon && !boQuaNgay) {
    const tuanTep = new Set(cacO.filter(c => c.d).map(c => (c.ngay ? congNgay(c.ngay, -lechThuHai(c.ngay)) : '')));
    const tuan = tuanTep.size === 1 ? [...tuanTep][0] : '';
    if (tuan && tuan !== thuHai) {
      // Tuần có ngày học bù thì tên tuần kéo tới ngày ấy, như tiêu đề tệp (Đ280).
      const cuoi = (t) => (laNgayHocBu ? [6, 5].map(n => congNgay(t, n)).find(d => laNgayHocBu(d)) : '') || '';
      return { loi: `Tệp này là thực đơn tuần ${tenTuan(tuan, cuoi(tuan))}, nhưng trên màn hình đang chọn tuần ${tenTuan(thuHai, cuoi(thuHai))}. `
        + 'Chọn đúng tuần rồi nạp lại nhé.' };
    }
  }
  const cotTen = Math.min(...cacO.map(c => c.i)) - 1;
  if (cotTen < 0) return { loi: 'Cần một cột tên bữa (Bữa sáng, Bữa trưa…) ở bên trái cột Thứ Hai. Dùng đúng tệp mẫu của app nhé.' };

  const cotNgay = [];
  const lech = [];
  for (const c of cacO) {
    if (c.lech > 4 && !(laNgayHocBu && laNgayHocBu(congNgay(thuHai, c.lech)))) {
      canhBao.push(`Cột "${chuMotDong(c.chu)}" không phải ngày học — bỏ qua.`);
      continue;
    }
    if (cotNgay.some(x => x.lech === c.lech)) { canhBao.push(`Có hai cột ${TEN_THU[c.lech + 1]} — lấy cột đầu, bỏ cột sau.`); continue; }
    const date = congNgay(thuHai, c.lech);
    if (!boQuaNgay && c.ngay !== undefined && c.ngay !== date) lech.push(`"${chuMotDong(c.chu)}"`);
    cotNgay.push({ i: c.i, lech: c.lech, date });
  }
  const thuSau = congNgay(thuHai, 4);
  if (lech.length) {
    canhBao.push(`Hàng tiêu đề ghi ngày khác tuần đã chọn (${lech.join(', ')}). App đặt món theo tuần đã chọn: `
      + `Thứ Hai ${ddmm(thuHai)} – Thứ Sáu ${ddmm(thuSau)}/${thuSau.slice(0, 4)}. Nhầm tuần thì đóng lại, chọn đúng tuần rồi nạp lại nhé.`);
  }

  const hang = trang.hang.slice(hangTieuDe + 1, hangTieuDe + 1 + TOI_DA_HANG_EXCEL).map(h => (h ? [...h] : h));
  if (trang.hang.length - hangTieuDe - 1 > TOI_DA_HANG_EXCEL) {
    canhBao.push(`Bảng có hơn ${TOI_DA_HANG_EXCEL} hàng — chỉ đọc ${TOI_DA_HANG_EXCEL} hàng đầu.`);
  }
  // Ô GỘP NGANG QUA CÁC CỘT NGÀY (Đ272, phiếu thử 02/12 mục 1): bảng của bếp hay
  // gộp một ô "Sữa tươi" cho cả tuần. Excel chỉ lưu chữ ở ô đầu — đọc như cũ là
  // chỉ thứ Hai có sữa chiều. Chép xuống mọi cột ngày của vùng gộp.
  const laCotNgay = new Set(cotNgay.map(c => c.i));
  for (const g of trang.gopNgang || []) {
    const h = hang[g.hang - hangTieuDe - 1];
    if (!h || !laCotNgay.has(g.tuCot) || h[g.tuCot] === undefined) continue;
    for (let c = g.tuCot + 1; c <= g.denCot; c++) if (laCotNgay.has(c) && h[c] === undefined) h[c] = h[g.tuCot];
  }
  const nhom = new Map();   // type → { bua, ten, mon: [món của từng cột ngày] }
  const khongNhan = [];
  let tenTren = '';
  let boQua = false;        // nhóm hàng đang đọc là bữa trùng loại — bỏ cả nhóm
  hang.forEach((h, j) => {
    h = h || [];
    const o = String(h[cotTen] ?? '').trim();
    const coMon = cotNgay.some(c => tachMon(h[c.i]).length);
    if (o && o !== tenTren) {
      tenTren = o;
      const bua = buaTheoTenBua(o);
      const truoc = bua && nhom.get(bua.type);
      boQua = !!truoc;
      if (truoc) {
        canhBao.push(`Bữa "${chuMotDong(o)}" trùng bữa với "${chuMotDong(truoc.ten)}" ở trên — bỏ qua. `
          + `Gộp món vào các dòng của "${chuMotDong(truoc.ten)}" nhé.`);
      } else if (bua) nhom.set(bua.type, { bua: { ...bua, time: gioTrongO(o) || bua.time }, ten: o, mon: cotNgay.map(() => []) });
    }
    if (!coMon || boQua) return;
    if (!tenTren) { canhBao.push(`Hàng ${hangTieuDe + j + 2} có món nhưng chưa có tên bữa ở cột bên trái — bỏ qua.`); return; }
    const bua = buaTheoTenBua(tenTren);
    if (!bua) { if (!khongNhan.includes(tenTren)) khongNhan.push(tenTren); return; }
    cotNgay.forEach((c, k) => nhom.get(bua.type).mon[k].push(...tachMon(h[c.i])));
  });
  for (const t of khongNhan) {
    canhBao.push(`Dòng "${chuMotDong(t)}" không phải tên bữa nào — bỏ qua. Tên bữa của app: ${BUA_MAU.map(b => b.label).join(', ')}.`);
  }
  if (!nhom.size) return { loi: 'Cột tên bữa không có bữa nào app nhận ra (Bữa sáng, Bữa trưa…). Dùng đúng tệp mẫu của app nhé.' };
  const loai = [...nhom.values()];
  const ngayRa = cotNgay.map((c, k) => ({
    date: c.date, thu: TEN_THU[c.lech + 1],
    bua: loai.map(g => ({ ...g.bua, items: g.mon[k].map(x => x.slice(0, TOI_DA_TEN_MON)).slice(0, TOI_DA_MON_BUA) }))
      .filter(b => b.items.length),
  })).filter(n => n.bua.length).sort((a, b) => a.date.localeCompare(b.date));
  return { ngay: ngayRa, canhBao, loaiCot: loai.map(g => g.bua.type), tuan: thuHai };
}

// Đọc tệp đã điền → danh sách ngày có món + lời nhắc. KHÔNG ghi gì.
// Khuôn TUẦN nhận ra trước: trong tám hàng đầu có hàng chứa từ hai ô "Thứ Hai…
// Thứ Sáu" trở lên. Không thì đọc khuôn THÁNG cũ (cột "Ngày") như trước.
function docThucDonExcel(buf, tuanChon, tuyChon = {}) {
  const bang = xlsx.doc(buf);
  for (const b of bang) {
    for (let r = 0; r < Math.min(8, b.hang.length); r++) {
      const cacO = [];
      (b.hang[r] || []).forEach((gt, i) => { const t = thuCuaO(gt); if (t) cacO.push({ ...t, i, chu: gt }); });
      if (cacO.length >= 2) return docKhuonTuan(b, r, cacO, tuanChon, tuyChon);
    }
  }
  const canhBao = [];
  // Trang có hàng tiêu đề chứa "Ngày" trong năm hàng đầu.
  let trang = null; let hangTieuDe = -1; let cotNgay = -1;
  for (const b of bang) {
    for (let r = 0; r < Math.min(5, b.hang.length) && !trang; r++) {
      const i = (b.hang[r] || []).findIndex(x => /^ngày$/i.test(String(x ?? '').trim()));
      if (i >= 0) { trang = b; hangTieuDe = r; cotNgay = i; }
    }
    if (trang) break;
  }
  if (!trang) {
    return { loi: 'Không tìm thấy hàng tiêu đề Thứ Hai… Thứ Sáu (hay cột "Ngày" của mẫu tháng). Tải tệp mẫu của app về, điền vào đó rồi nạp lại nhé.' };
  }
  const tieuDe = trang.hang[hangTieuDe] || [];
  const cotBua = [];
  tieuDe.forEach((ten, i) => {
    if (i === cotNgay || /^thứ$/i.test(String(ten ?? '').trim()) || ten === undefined || ten === null || ten === '') return;
    const b = buaTheoTieuDe(ten);
    const trung = b && cotBua.find(x => x.bua.type === b.type);
    if (b && !trung) cotBua.push({ i, bua: b, ten: String(ten).trim() });
    // Cột thêm vào mà trùng loại bữa với một cột đã có ("Sữa chua" cạnh "Sữa
    // Vinamilk") cũng phải được NÓI RA — trước đây bị bỏ không một lời (vòng rà Đ232).
    else if (trung) {
      canhBao.push(`Cột "${String(ten).slice(0, 40)}" trùng bữa với cột "${trung.ten.slice(0, 40)}" — bỏ qua. `
        + `Gộp món vào cột "${trung.ten.slice(0, 40)}" (xuống dòng trong ô) nhé.`);
    } else canhBao.push(`Cột "${String(ten).slice(0, 40)}" không phải tên bữa nào — bỏ qua.`);
  });
  if (!cotBua.length) return { loi: 'Hàng tiêu đề không có cột bữa nào (Bữa sáng, Bữa trưa…). Dùng đúng tệp mẫu của app nhé.' };

  const daThay = new Set();
  const ngay = [];
  const hang = trang.hang.slice(hangTieuDe + 1, hangTieuDe + 1 + TOI_DA_HANG_EXCEL);
  if (trang.hang.length - hangTieuDe - 1 > TOI_DA_HANG_EXCEL) {
    canhBao.push(`Tệp có hơn ${TOI_DA_HANG_EXCEL} hàng — chỉ đọc ${TOI_DA_HANG_EXCEL} hàng đầu. Nạp từng tháng một nhé.`);
  }
  hang.forEach((h, j) => {
    if (!h) return;
    const soHang = hangTieuDe + j + 2;   // số hàng như Excel hiện
    const coMon = cotBua.some(c => tachMon(h[c.i]).length);
    const o = h[cotNgay];
    if (o === undefined || o === null || o === '') {
      if (coMon) canhBao.push(`Hàng ${soHang} có món nhưng thiếu ngày — bỏ qua.`);
      return;
    }
    const date = ngayTuO(o);
    if (!date) { canhBao.push(`Hàng ${soHang}: "${String(o).slice(0, 20)}" không phải ngày — gõ dạng 05/10/2026.`); return; }
    if (!coMon) return;   // ngày để trống: không đụng tới thực đơn đang có
    const thu = new Date(`${date}T00:00:00Z`).getUTCDay();
    if ((thu === 0 || thu === 6) && !(tuyChon.laNgayHocBu && tuyChon.laNgayHocBu(date))) {
      canhBao.push(`${TEN_THU[thu]} ${ddmm(date)} không phải ngày học — bỏ qua.`);
      return;
    }
    if (daThay.has(date)) { canhBao.push(`Ngày ${ddmm(date)} có hai hàng — lấy hàng đầu, bỏ hàng ${soHang}.`); return; }
    daThay.add(date);
    ngay.push({
      date, thu: TEN_THU[thu],
      bua: cotBua.map(c => ({ ...c.bua, items: tachMon(h[c.i]).map(x => x.slice(0, TOI_DA_TEN_MON)).slice(0, TOI_DA_MON_BUA) }))
        .filter(b => b.items.length),
    });
  });
  ngay.sort((a, b) => a.date.localeCompare(b.date));
  return { ngay, canhBao, loaiCot: cotBua.map(c => c.bua.type) };
}

// Một ngày đang có, nhìn qua đúng các cột của tệp: mỗi loại bữa lấy BỮA ĐẦU
// của loại ấy — y như tệp mẫu điền sẵn. Dùng để nhận ra ngày người dùng không
// sửa gì (vòng rà Đ232).
function buaNhuMau(meals, loaiCot) {
  const ra = {};
  for (const t of loaiCot) {
    const m = (meals || []).find(x => x.type === t);
    ra[t] = tachMon(((m && m.items) || []).join('\n')).map(x => x.slice(0, TOI_DA_TEN_MON)).slice(0, TOI_DA_MON_BUA).join('\n');
  }
  return ra;
}

// "YYYY-MM-DD" có thật, năm 2020–2100 → chính nó; còn lại null.
function ngayISO(s) {
  const t = String(s || '');
  const nam = Number(t.slice(0, 4));
  return /^\d{4}-\d{2}-\d{2}$/.test(t) && nam >= 2020 && nam <= 2100 ? ngayTuO(t) : null;
}

// Tệp mẫu của MỘT TUẦN: hàng 1 tiêu đề, hàng 2 "Thứ Hai\n19/10"…, rồi năm nhóm
// hàng bữa, ô tên bữa gộp dọc. Món đang có điền sẵn, mỗi ô một món — tách đúng
// như `buaNhuMau`, nên nạp lại tệp không sửa gì thì ngày ấy là "không đổi".
//
// `cot`: năm cột ngày {tieuDe, meals}; `ghiChu`: dòng cuối trang Hướng dẫn.
// Dùng chung cho tuần thật và cho thực đơn mẫu (Đ260d — hàng Thứ không ghi ngày).
function mauExcelTuanTu(tieuDe, cot, ghiChu, { buocNap } = {}) {
  const hang = [[tieuDe], ['', ...cot.map(c => c.tieuDe)]];
  const gop = [`A1:${String.fromCharCode(65 + cot.length)}1`];
  for (const b of BUA_MAU) {
    const mon = cot.map(c => {
      const s = buaNhuMau(Array.isArray(c.meals) ? c.meals : [], [b.type])[b.type];
      return s ? s.split('\n') : [];
    });
    const soDong = Math.max(KHUON_TUAN[b.type].dong, ...mon.map(x => x.length));
    const gio = KHUON_TUAN[b.type].gio || b.time.replace(/^0?(\d+):(\d+)$/, '$1h$2');
    for (let r = 0; r < soDong; r++) hang.push([r ? '' : `${b.label}\n${gio}`, ...mon.map(x => x[r] || '')]);
    if (soDong > 1) gop.push(`A${hang.length - soDong + 1}:A${hang.length}`);
  }
  const huongDan = [
    ['CÁCH ĐIỀN TỆP THỰC ĐƠN TUẦN'],
    ['1. Mỗi cột là một ngày (Thứ Hai → Thứ Sáu), mỗi nhóm hàng là một bữa. Đừng sửa cột A (tên bữa) và hàng Thứ.'],
    ['2. Mỗi ô ghi MỘT món. Bữa nào nhiều món hơn số dòng có sẵn thì chèn thêm dòng ngay trong nhóm hàng của bữa đó.'],
    ['3. Ngày nào để trống cả cột thì app KHÔNG đụng tới thực đơn đang có của ngày đó.'],
    ['4. Ngày nào có món thì app THAY các bữa của ngày đó bằng các món trong tệp.'],
    ['5. Dán bảng thực đơn của trường vào cũng được: cột tên bữa (Bữa sáng, Bữa phụ sáng, Bữa trưa, Bữa chiều, Bữa sữa chiều) '
      + 'ở bên trái, rồi các cột Thứ Hai → Thứ Sáu. Ô tên bữa gộp hay không gộp đều được.'],
    [buocNap || '6. Điền xong: lưu tệp (giữ dạng .xlsx), vào app → Thực đơn → chọn đúng tuần → "Nạp tệp Excel đã điền". App cho xem trước rồi mới lưu.'],
    [ghiChu],
  ];
  return xlsx.ghi([
    { ten: 'Thực đơn', dongTieuDe: true, cot: [24, ...cot.map(() => 28)], hang, gop },
    { ten: 'Hướng dẫn', cot: [110], hang: huongDan },
  ]);
}

// Tuần có ngày học bù (Đ263) thì thêm cột cho đúng ngày ấy, sau cột Thứ Sáu.
function mauExcelTuan(campusId, thuHai) {
  const hocBu = hocBuCuaBep(campusId || null, congNgay(thuHai, 5), congNgay(thuHai, 6));
  const cacNgay = [...[0, 1, 2, 3, 4].map(i => congNgay(thuHai, i)), ...hocBu.map(h => h.ngay)];
  const coSan = new Map(thucDonCua(campusId, thuHai, cacNgay[cacNgay.length - 1])
    .map(m => [m.date, Array.isArray(m.meals) ? m.meals : []]));
  const cs = campusId ? db.findCampus(campusId) : null;
  const ten = tenTuan(thuHai, hocBu.length ? cacNgay[cacNgay.length - 1] : '');
  const thu = (d) => TEN_THU[new Date(`${d}T00:00:00Z`).getUTCDay()];
  return mauExcelTuanTu(
    `THỰC ĐƠN TUẦN ${ten}${cs ? ` — Bếp ${cs.name}` : ''}`,
    cacNgay.map(d => ({ tieuDe: `${thu(d)}\n${ddmm(d)}`, meals: coSan.get(d) })),
    `Tệp này của tuần ${ten}${cs ? ` — bếp ${cs.name}` : ' — dùng chung mọi cơ sở'}.`
      + (hocBu.length ? ` Tuần này có ngày học bù: ${hocBu.map(h => `${thu(h.ngay)} ${ddmm(h.ngay)}`).join(', ')} — cột cuối.` : ''));
}

// Năm ngày của một thực đơn mẫu, làm sạch từng ngày. Ngày không có món nào thì
// lưu mảng rỗng (mẫu chưa soạn ngày đó). Trả { loi } hoặc { ngay }.
function lamSachNgayMau(vao) {
  const ra = {};
  const nguon = vao && typeof vao === 'object' ? vao : {};
  for (let i = 0; i < 5; i++) {
    const meals = nguon[String(i)];
    if (meals === undefined || meals === null) { ra[String(i)] = []; continue; }
    if (!Array.isArray(meals)) return { loi: `Thực đơn ${TEN_THU[i + 1]} chưa hợp lệ` };
    if (!meals.some(m => ((m && m.items) || []).some(x => String(x ?? '').trim()))) { ra[String(i)] = []; continue; }
    const sach = lamSachBuaAn(meals);
    if (!sach) return { loi: `Thực đơn ${TEN_THU[i + 1]} chưa hợp lệ. Mỗi bữa cần có tên bữa.` };
    ra[String(i)] = sach;
  }
  return { ngay: ra };
}

// Quyền với một bản ghi mẫu/lịch: đúng quyền ghi của PUT /tuan (mọi quản trị
// trong phạm vi cơ sở), cộng phép so phạm vi như đường xoá tệp — quản lý cơ sở
// không sửa được bản của cả trường.
function quyenBanGhi(user, campusId) {
  const quyen = coSoDuocGhi(user, campusId || '');
  if (!quyen.ok) return quyen;
  if ((quyen.campusId || '') !== (campusId || '')) return { ok: false, loi: 'Thực đơn này thuộc phạm vi khác' };
  return quyen;
}

// Bấm vào tin điều chỉnh là mở đúng NGÀY được điều chỉnh (Đ272, trước đó: tuần
// của ngày ấy — Đ261e), không phải ngày đang xem dở. Dạng đường dẫn chứ không
// dạng `?ngay=`: bộ định tuyến tách theo dấu "/". Tin công bố tuần vẫn mở
// `#/menu/tuan/<Thứ Hai>` (lib/thuc-don-mau.js).
const lienKetNgay = (date) => `#/menu/ngay/${date}`;

// GỬI LẠI TRONG CÙNG NGÀY (chủ dự án 01/12, sau Đ264). `guiMoiNhaMotTin` chặn
// tin cùng tiêu đề, cùng nhóm, trong cùng ngày — đúng để chống bấm hai lần,
// nhưng văn phòng điều chỉnh món buổi sáng rồi buổi chiều điều chỉnh tiếp thì
// tin sau bị nuốt. Hôm nay đã có tin cùng tiêu đề cho một trong các nhóm thì
// tin mới ghi thêm giờ gửi, gia đình phân biệt được bản nào mới. Bấm hai lần
// trong cùng một phút vẫn bị chặn như cũ.
function tieuDeGuiLai(classIds, tieuDe) {
  const ds = [...new Set((classIds || []).filter(Boolean))];
  // Bảng `notifications` thuộc phân hệ Thông báo: hỏi công tắc trước khi đọc.
  if (!ds.length || !modules.dangBat('thongbao')) return tieuDe;
  const [tu, den] = ngay.khoangUtcCuaNgay(ngay.homNay());
  const daCo = new Set(db.all('notifications',
    `SELECT DISTINCT title FROM notifications WHERE (title = ? OR title LIKE ?) AND createdAt >= ? AND createdAt < ?
       AND audience IN (${ds.map(() => '?').join(',')}) AND ${st.dieuKienConHien('notifications', 'id')}`,
    [tieuDe, `${tieuDe} (lúc %`, tu, den, ...ds]).map(r => r.title));
  if (!daCo.has(tieuDe)) return tieuDe;
  const coGio = `${tieuDe} (lúc ${ngay.bayGio()})`;
  if (!daCo.has(coGio)) return coGio;
  // Món đổi hai lần trong cùng một phút (không phải bấm trùng).
  return `${tieuDe} (lúc ${ngay.bayGio()}, lần ${daCo.size + 1})`;
}

// ===========================================================================
// CÔNG BỐ VÀ ĐIỀU CHỈNH SAU CÔNG BỐ (Đ268, chủ dự án 02/12)
// ===========================================================================
//
// Luật công bố (ai xem tuần nào, tự công bố 17:30 thứ Sáu, chốt món) ở
// lib/thuc-don-mau.js. Ở đây là phần của đường ghi: sửa món một ngày thuộc tuần
// ĐÃ công bố mà món thật sự đổi thì bắt buộc lý do, ghi lịch sử và báo gia đình.
const TOI_DA_LY_DO = 300;
const LOI_THIEU_LY_DO = 'Thực đơn tuần này đã công bố cho phụ huynh — ghi lý do điều chỉnh giúp nhé';
const LOI_THIEU_LY_DO_CO_SO = 'Có cơ sở đã công bố tuần này cho phụ huynh — ghi lý do điều chỉnh giúp nhé';

// Gia đình nào đang xem món ngày `date` của bếp `campusId` ở dạng đã công bố.
// null = chưa ai (tuần chưa công bố); mảng (có thể rỗng) = tuần đã công bố.
// Bản dùng chung: nhóm chưa gắn cơ sở (khi bản chung đã công bố) và cơ sở đã
// công bố mà ngày ấy không có món riêng — sửa bản chung là họ thấy đổi. Ngày cơ
// sở đã chốt món mẫu dùng chung lúc công bố ('chot-chung') thì không tính ở
// đây: món họ đang xem có thể khác bản chung (mẫu đã sửa sau khi họ công bố),
// nên đường ghi báo họ riêng với đúng món họ đã thấy — `chotChungSeDoi`.
// Thứ Bảy, Chủ nhật không phải ngày học bù thì gia đình không thấy ngày ấy:
// sửa không cần lý do, không báo ai (giữ luật Đ263).
function giaDinhDangXem(campusId, date) {
  const thuHai = mau.thuHaiCua(date);
  if (!laNgayCoThucDon(campusId, date)) return null;
  if (campusId) return mau.daCongBo(campusId, thuHai) ? mau.nhomCuaPhamVi(campusId) : null;
  let co = false;
  const nhom = [];
  if (mau.daCongBo('', thuHai)) { co = true; nhom.push(...mau.nhomCuaPhamVi('')); }
  for (const c of db.campuses()) {
    if (!mau.daCongBo(c.id, thuHai)) continue;
    const nguon = mau.nguonNgay(c.id, date);
    if (nguon === 'coso' || nguon === 'mau-coso' || nguon === 'chot-chung') continue;
    co = true;
    nhom.push(...mau.nhomCuaPhamVi(c.id));
  }
  return co ? [...new Set(nhom)] : null;
}

// Lý do điều chỉnh: lỗi (chuỗi) hoặc null khi hợp lệ / không cần.
function loiLyDo(lyDo, canLyDo, loiThieu = LOI_THIEU_LY_DO) {
  if (!canLyDo) return null;
  if (!lyDo) return loiThieu;
  if (lyDo.length > TOI_DA_LY_DO) return `Lý do điều chỉnh dài tối đa ${TOI_DA_LY_DO} ký tự — viết gọn lại giúp nhé`;
  return null;
}
const docLyDo = (body) => String(((body || {}).lyDo) ?? '').trim();

// Lời nhắc thiếu lý do cho đúng hoàn cảnh: bản dùng chung chưa công bố mà vẫn
// cần lý do (có cơ sở đã công bố đang ăn theo nó) thì không nói "tuần này đã công bố".
function loiThieuLyDo(campusId, dates) {
  return !campusId && dates.length && dates.every(d => !mau.daCongBo('', mau.thuHaiCua(d)))
    ? LOI_THIEU_LY_DO_CO_SO : LOI_THIEU_LY_DO;
}

// CƠ SỞ ĐANG GIỮ MÓN CHỐT TỪ MẪU DÙNG CHUNG (Đ272, review vòng 2). Cơ sở công
// bố tuần lúc ngày ấy đang ăn theo mẫu dùng chung thì món được chốt cho riêng
// cơ sở (`menu_chot_chung`) — sửa MẪU về sau không đổi món gia đình đã thấy.
// Còn văn phòng CỐ Ý sửa bản dùng chung một ngày từ hôm nay thì cơ sở ấy nhận
// đúng món mới như mọi cơ sở ăn theo bản chung: bắt lý do, ghi lịch sử của cơ
// sở, báo gia đình cơ sở với món TRƯỚC là món họ đã thấy.
// `ds`: [{ date, meals }] những ngày bản chung thật sự đổi. → [{ campusId, date, truoc, sau, nhom }].
function chotChungSeDoi(campusId, ds) {
  if (campusId) return [];
  const ra = [];
  for (const { date, meals } of ds) {
    if (!meals) continue;
    const sau = lamSachBuaAn(meals);
    for (const x of mau.coSoChotChung(date)) {
      if (!laNgayCoThucDon(x.campusId, date)) continue;
      if (JSON.stringify(lamSachBuaAn(x.meals) || null) === JSON.stringify(sau || null)) continue;
      ra.push({ campusId: x.campusId, date, truoc: x.meals, sau: meals, nhom: mau.nhomCuaPhamVi(x.campusId) });
    }
  }
  return ra;
}
function theoCoSo(ds) {
  const ra = new Map();
  for (const x of ds) ra.set(x.campusId, [...(ra.get(x.campusId) || []), x]);
  return ra;
}
// Gọi TRONG giao dịch của đường ghi bản chung.
function ghiChotChungDaSua(ds, lyDo, nguoiSua) {
  for (const x of ds) mau.ghiChotChung(x.campusId, x.date, x.sau);
  for (const [cs, ngayDoi] of theoCoSo(ds)) ghiLichSuDieuChinh(cs, ngayDoi, lyDo, nguoiSua);
}
// Báo gia đình cho một lượt lưu: bản chung (`doi`) và cơ sở giữ món chốt
// (`chot`). MỖI NHÀ CỦA MỘT CƠ SỞ MỘT TIN (review vòng 3): cơ sở có trong `chot`
// được tách nhóm khỏi các ngày `doi` (ngày ấy cơ sở ăn theo dòng bản chung, món
// trước đúng là món họ đã thấy) và nhận một tin gồm cả hai loại ngày.
function baoDieuChinhCaChot(campusId, doi, chot, lyDo, nguoiSua) {
  let conLai = doi;
  let n = 0;
  for (const [cs, ngayChot] of theoCoSo(chot)) {
    const nhomCs = new Set(mau.nhomCuaPhamVi(cs));
    const cua = [];
    conLai = conLai.map(x => {
      const tach = (x.nhom || []).filter(id => nhomCs.has(id));
      if (!tach.length) return x;
      cua.push({ ...x, nhom: tach });
      return { ...x, nhom: x.nhom.filter(id => !nhomCs.has(id)) };
    });
    n += baoDieuChinh(cs, [...cua, ...ngayChot], lyDo, nguoiSua);
  }
  // Ngày mà mọi nhóm đang xem đã được tách sang tin của cơ sở thì không còn ai
  // khác xem — không liệt kê nó trong tin gửi phần còn lại.
  conLai = conLai.filter(x => (x.nhom || []).length);
  if (conLai.length) n += baoDieuChinh(campusId, conLai, lyDo, nguoiSua);
  return n;
}
// Kết quả "dieuChinh" của một lượt lưu: bản chung (`doi`) và cơ sở giữ món chốt (`chot`).
function ketQuaDieuChinh(campusId, doi, chot, lyDo, nguoiSua, them = {}) {
  if (!doi.length && !chot.length) return undefined;
  db.audit(nguoiSua, 'menu-dieu-chinh', campusId || null, {
    campusId: campusId || null, ngay: [...new Set([...doi, ...chot].map(x => x.date))].sort(), lyDo,
    ...(chot.length ? { coSoChotChung: [...new Set(chot.map(x => x.campusId))] } : {}), ...them,
  });
  return {
    soNgay: new Set([...doi, ...chot].map(x => x.date)).size,
    daGui: baoDieuChinhCaChot(campusId, doi, chot, lyDo, nguoiSua),
  };
}

// "Bữa trưa: Cá kho, Canh chua → Gà kho, Canh chua" cho từng bữa đổi món —
// cả bữa, cho LỊCH SỬ ĐIỀU CHỈNH của văn phòng (đối chiếu đủ món trước / sau).
function tomTatDoi(truoc, sau) {
  const khoa = (m) => (m && m.type && m.type !== 'other' ? `t:${m.type}` : `l:${(m && m.label) || ''}`);
  const cu = new Map((Array.isArray(truoc) ? truoc : []).map(m => [khoa(m), m]));
  const daXet = new Set();
  const ra = [];
  for (const m of (Array.isArray(sau) ? sau : [])) {
    const k = khoa(m);
    daXet.add(k);
    const x = cu.get(k);
    const monCu = ((x && x.items) || []).join(', ');
    const monMoi = (m.items || []).join(', ');
    if (monCu !== monMoi) ra.push(`${m.label}: ${monCu || 'chưa có món'} → ${monMoi || 'bỏ món'}`);
    else if (x && (x.time || '') !== (m.time || '')) ra.push(`${m.label}: giờ ăn ${x.time || '—'} → ${m.time || '—'}`);
    else if (x && x.label !== m.label) ra.push(`Tên bữa: ${x.label} → ${m.label}`);
  }
  for (const [k, x] of cu) if (!daXet.has(k) && (x.items || []).length) ra.push(`${x.label}: ${x.items.join(', ')} → bỏ bữa`);
  return ra;
}

// Món của `a` không ghép được với món nào của `b`, tính cả số lần: ['Sữa', 'Sữa']
// trừ ['Sữa'] còn ['Sữa'] — bỏ một món ghi trùng là "bỏ", không phải "đổi thứ tự".
function conLaiSauKhiTru(a, b) {
  const dem = new Map();
  for (const t of b) dem.set(t, (dem.get(t) || 0) + 1);
  return a.filter(t => {
    const n = dem.get(t) || 0;
    if (n) dem.set(t, n - 1);
    return !n;
  });
}

// CHỈ MÓN ĐỔI, cho gia đình (tin điều chỉnh, dòng "Đã điều chỉnh" dưới ngày) —
// phiếu thử 02/12 mục 3: *"thực đơn đổi của món nào chỉ hiện với phụ huynh món
// đó"*. "Bữa trưa: Cá kho → Gà kho", "Bữa sữa chiều: thêm Sữa tươi", "Bữa phụ
// chiều: bỏ Chuối"; món giữ nguyên không nhắc.
function tomTatDoiNgan(truoc, sau) {
  const khoa = (m) => (m && m.type && m.type !== 'other' ? `t:${m.type}` : `l:${(m && m.label) || ''}`);
  const cu = new Map((Array.isArray(truoc) ? truoc : []).map(m => [khoa(m), m]));
  const daXet = new Set();
  const ra = [];
  for (const m of (Array.isArray(sau) ? sau : [])) {
    const k = khoa(m);
    daXet.add(k);
    const x = cu.get(k);
    const monCu = (x && x.items) || [];
    const monMoi = m.items || [];
    const bo = conLaiSauKhiTru(monCu, monMoi);
    const them = conLaiSauKhiTru(monMoi, monCu);
    if (bo.length && them.length) ra.push(`${m.label}: ${bo.join(', ')} → ${them.join(', ')}`);
    else if (them.length) ra.push(`${m.label}: thêm ${them.join(', ')}`);
    else if (bo.length) ra.push(`${m.label}: bỏ ${bo.join(', ')}`);
    else if (monCu.join('\n') !== monMoi.join('\n')) ra.push(`${m.label}: đổi thứ tự món`);
    else if (x && (x.time || '') !== (m.time || '')) ra.push(`${m.label}: giờ ăn ${x.time || '—'} → ${m.time || '—'}`);
    else if (x && x.label !== m.label) ra.push(`Tên bữa: ${x.label} → ${m.label}`);
  }
  for (const [k, x] of cu) if (!daXet.has(k) && (x.items || []).length) ra.push(`${x.label}: bỏ cả bữa`);
  return ra;
}

const thuNho = (d) => TEN_THU[new Date(`${d}T00:00:00Z`).getUTCDay()].replace(/^Thứ/, 'thứ');
const ngayNoi = (d) => `${thuNho(d)} ${ddmm(d)}`;

// Ghi lịch sử điều chỉnh — gọi TRONG giao dịch của đường ghi.
// `doi`: [{ date, truoc, sau, nhom }].
function ghiLichSuDieuChinh(campusId, doi, lyDo, nguoiSua) {
  const luc = new Date().toISOString();
  for (const x of doi) {
    db.insert('menu_dieu_chinh', {
      id: db.nextId('mdc'), campusId: campusId || '', date: x.date,
      truoc: x.truoc ? JSON.stringify(x.truoc) : null, sau: JSON.stringify(x.sau || []),
      lyDo, nguoiSua, luc,
    });
  }
}

// Báo gia đình MỘT tin cho cả lượt lưu, liệt kê từng ngày CHỈ MÓN ĐỔI và lý
// do. Tuần đã qua thì chỉ ghi lịch sử: gia đình không mở được tuần ấy nữa.
// Bấm vào tin mở ĐÚNG NGÀY điều chỉnh đầu tiên (phiếu thử 02/12 mục 2).
function baoDieuChinh(campusId, doi, lyDo, nguoiSua) {
  const bao = doi.filter(x => mau.thuHaiCua(x.date) >= thuHaiCuaTuan(0)).sort((a, b) => a.date.localeCompare(b.date));
  const nhom = [...new Set(bao.flatMap(x => x.nhom || []))];
  if (!bao.length || !nhom.length) return 0;
  const motTuan = new Set(bao.map(x => mau.thuHaiCua(x.date))).size === 1;
  const tieuDe = bao.length <= 3
    ? `Thực đơn ${bao.map(x => ngayNoi(x.date)).join(', ')} được điều chỉnh`
    : `Thực đơn ${bao.length} ngày${motTuan ? ` tuần từ ${ddmm(mau.thuHaiCua(bao[0].date))}` : ''} được điều chỉnh`;
  const vi = `Vì lý do: ${lyDo}`;
  let dong = bao.map(x => {
    const doiMon = tomTatDoiNgan(x.truoc, x.sau);
    return `${ngayNoi(x.date).replace(/^thứ/, 'Thứ')}: ${doiMon.length ? doiMon.join('; ') : 'sửa tên bữa, giờ ăn'}.`;
  }).join('\n');
  const conCho = 990 - vi.length;
  if (dong.length > conCho) dong = `${dong.slice(0, Math.max(0, conCho - 1))}…`;
  return tb.guiMoiNhaMotTin(nhom, {
    title: tieuDeGuiLai(nhom, tieuDe), body: `${dong}\n${vi}`,
    category: 'Khác', createdBy: nguoiSua, hash: lienKetNgay(bao[0].date),
  }).length;
}

// Dòng "Đã điều chỉnh" gia đình và cô thấy dưới mỗi ngày: lần gần nhất của
// ngày đó. Ngày cơ sở ăn theo bản dùng chung thì lấy điều chỉnh của bản chung,
// hay của chính cơ sở khi nó đang giữ món chốt từ mẫu dùng chung (`chotChungSeDoi`).
function dieuChinhCuaNgay(campusId, menus) {
  const ra = {};
  if (!menus.length) return ra;
  const ds = menus.map(m => m.date);
  const hang = db.all('menu_dieu_chinh',
    `SELECT * FROM menu_dieu_chinh WHERE campusId IN (?, '') AND date IN (${ds.map(() => '?').join(',')}) ORDER BY luc DESC`,
    [campusId || '', ...ds]);
  for (const m of menus) {
    const pv = campusId && m.rieng ? campusId : '';
    // Ngày ăn theo bản chung mà cơ sở có lịch sử của chính mình (món chốt): lịch
    // sử của cơ sở trước — không dựa vào thứ tự `luc` khi hai dòng trùng giờ.
    const r = (campusId && !m.rieng && hang.find(x => x.date === m.date && x.campusId === campusId))
      || hang.find(x => x.date === m.date && (x.campusId || '') === pv);
    if (!r) continue;
    let truoc = null; let sau = null;
    try { truoc = JSON.parse(r.truoc || 'null'); sau = JSON.parse(r.sau || 'null'); } catch (_) { /* dòng hỏng: bỏ qua */ }
    ra[m.date] = { tomTat: tomTatDoiNgan(truoc, sau), lyDo: r.lyDo, luc: r.luc };
  }
  return ra;
}

// Lịch sử điều chỉnh của một tuần, cho văn phòng / quản lý (ai, lúc nào, bữa,
// trước → sau, lý do).
function lichSuDieuChinh(campusId, thuHai) {
  return db.all('menu_dieu_chinh',
    'SELECT * FROM menu_dieu_chinh WHERE campusId = ? AND date BETWEEN ? AND ? ORDER BY luc DESC, date',
    [campusId || '', thuHai, congNgay(thuHai, 6)]).map(r => {
    let truoc = null; let sau = null;
    try { truoc = JSON.parse(r.truoc || 'null'); sau = JSON.parse(r.sau || 'null'); } catch (_) { /* dòng hỏng: bỏ qua */ }
    const u = r.nguoiSua ? db.findUser(r.nguoiSua) : null;
    return {
      date: r.date, luc: r.luc, lyDo: r.lyDo, tomTat: tomTatDoi(truoc, sau),
      nguoiSuaTen: u ? `${u.title || ''} ${u.name || ''}`.trim() : '',
    };
  });
}

// Yêu cầu công bố gửi kèm đường lưu hoặc đường công bố: { ngay: true } hoặc
// { henLuc: 'YYYY-MM-DDTHH:MM' } (giờ Việt Nam). Trả null | { loi } | { henLuc }.
function docYeuCauCongBo(v) {
  if (!v || typeof v !== 'object') return null;
  if (v.ngay === true) return { henLuc: null };
  const k = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(String(v.henLuc || ''));
  if (!k || !ngayISO(k[1]) || Number(k[2]) > 23 || Number(k[3]) > 59) {
    return { loi: 'Giờ hẹn công bố chưa hợp lệ — chọn ngày và giờ, ví dụ 17:30 thứ Sáu' };
  }
  return { henLuc: mau.mocVN(k[1], `${k[2]}:${k[3]}`) };
}

// Công bố ngay, hay hẹn giờ (giờ đã qua = công bố ngay). Trả { loi } hoặc kết quả.
function thucHienCongBo(campusId, thuHai, yc, user) {
  const pv = campusId || '';
  if (congNgay(thuHai, 6) < ngay.homNay()) return { loi: 'Tuần này đã qua — không cần công bố nữa' };
  if (mau.daCongBo(pv, thuHai)) return { daCongBoTruoc: true };
  if (!yc.henLuc || yc.henLuc <= mau.bayGioISO()) {
    if (!mau.coMonTuan(pv, thuHai)) return { loi: 'Tuần này chưa có món nào — soạn thực đơn trước rồi công bố nhé' };
    const kq = mau.congBoTuan(pv, thuHai, { nguoi: user.id, cach: 'ngay' });
    db.audit(user.id, 'menu-cong-bo', campusId || null, { thuHai, campusId: campusId || null, phamVi: kq.phamVi, daGui: kq.daGui });
    return { ngay: true, daGui: kq.daGui };
  }
  mau.henCongBo(pv, thuHai, yc.henLuc, user.id);
  db.audit(user.id, 'menu-hen-cong-bo', campusId || null, { thuHai, campusId: campusId || null, henLuc: yc.henLuc });
  return { ngay: false, henLuc: yc.henLuc };
}

module.exports = (app) => {
  // CÔNG BỐ THEO LỊCH (Đ268): mỗi phút công bố các tuần tới giờ hẹn, và từ 17:30
  // thứ Sáu tự công bố tuần sau. Thay việc báo tuần sau lúc 8 giờ sáng thứ Sáu
  // (giữ tên việc cũ: đăng ký lại cùng tên là thay, không chạy song song hai
  // việc báo). Nó tự hỏi Thực đơn còn bật không.
  henGio.dangKy('thucdon:bao-tuan-sau', () => mau.congBoTheoLich(), { moiPhut: 1 });
  // Chuyển đổi một lần khi cập nhật: tuần đang chạy coi là đã công bố. Hỏng thì
  // chỉ ghi nhật ký máy — các đường khác của thực đơn vẫn chạy (Nguyên tắc số 1).
  try { mau.chuyenDoiCongBo(); } catch (err) {
    console.error(`[thucdon] chưa chuyển đổi được dấu công bố thực đơn: ${err.message}`);
  }

  // Thực đơn theo tuần: ?week=0 (tuần này, mặc định) | 1 (tuần sau) | -1 (tuần trước).
  //
  // GIA ĐÌNH CHỈ XEM MỘT TUẦN (Đ268): "tuần gia đình xem" (lib/thuc-don-mau.js,
  // `tuanGiaDinhXem`), bỏ qua `week` / `tuan`. Tuần ấy chưa công bố thì không
  // trả món, không trả tệp — chỉ `chuaCongBo`. Cô và quản trị xem mọi tuần.
  app.get('/api/menu', (req, res) => {
    const laGiaDinh = !!(req.user && req.user.role === 'parent');
    const laQuanTri = !!(req.user && req.user.role === 'admin');
    const campusId = coSoDangXem(req.user, String(req.query.campusId || ''));
    let week = req.query.week === '1' ? 1 : (req.query.week === '-1' ? -1 : 0);
    let from = thuHaiCuaTuan(week);
    // `?tuan=` (Đ260d, chỉ quản trị): mở một tuần bất kỳ để sửa riêng tuần đã
    // lấy từ mẫu, xa hơn "Tuần sau". `week` khi đó là số tuần cách tuần này.
    const tuanChon = laQuanTri && req.query.tuan ? ngayISO(req.query.tuan) : null;
    if (tuanChon) from = congNgay(tuanChon, -lechThuHai(tuanChon));
    if (laGiaDinh) from = mau.tuanGiaDinhXem(campusId || '');
    if (tuanChon || laGiaDinh) week = Math.round((Date.parse(from) - Date.parse(thuHaiCuaTuan(0))) / (7 * 86400000));
    const to = congNgay(from, 4);
    const cs = campusId ? db.findCampus(campusId) : null;
    const anMon = laGiaDinh && !mau.giaDinhXemDuoc(campusId || '', from);
    // Thứ Bảy, Chủ nhật của tuần là ngày học bù của bếp đang xem (Đ263). Gia
    // đình, cô ở nhóm chưa gắn cơ sở thì chỉ học bù cả trường áp vào.
    const hocBu = hocBuCuaBep(campusId || (laQuanTri ? null : ''), congNgay(from, 5), congNgay(from, 6));
    const ngayBu = new Set(hocBu.map(h => h.ngay));
    const menus = anMon ? [] : thucDonCua(campusId, from, hocBu.length ? congNgay(from, 6) : to)
      .filter(m => m.date <= to || ngayBu.has(m.date));
    const ra = {
      week, from, to,
      campusId: campusId || null,
      tenCoSo: cs ? cs.name : '',
      // Danh sách cơ sở CHỈ cho người soạn được nhiều cơ sở (Cấp 1), để màn
      // hình dựng ô chọn. Gia đình và cô không cần — và cũng không nên thấy
      // tên các cơ sở khác trong một màn thực đơn.
      cacCoSo: laQuanTri && db.phamViCoSo(req.user) === null
        ? db.campuses().map(c => ({ id: c.id, name: c.name }))
        : [],
      menus,
      // Ngày học bù trong tuần (Đ263): màn hình thêm thẻ cho đúng những ngày này.
      ngayHocBu: hocBu,
      // Ngày học bù của tuần này, tuần sau, tuần sau nữa (Đ280) — ô chọn tuần
      // của thẻ Excel ghi tên tuần kéo tới ngày ấy. Chỉ người soạn cần.
      ...(laQuanTri ? { hocBuBaTuan: hocBuCuaBep(campusId || null, congNgay(thuHaiCuaTuan(0), 5), congNgay(thuHaiCuaTuan(0), 20)) } : {}),
      // TỆP CỦA TUẦN ĐANG XEM (Đ160). Ai đọc được thực đơn thì đọc được tệp
      // của nó — không có luật riêng, vì đây là thực đơn của cả trường chứ
      // không phải dữ liệu của một đứa trẻ nào. Tuần chưa công bố thì gia đình
      // chưa đọc được gì của tuần ấy, kể cả tệp.
      tep: anMon ? [] : tepCuaTuan(from, campusId),
      taiTepDuoc: laQuanTri,
      // Lần điều chỉnh gần nhất của từng ngày (Đ268): "Đã điều chỉnh: …, vì …".
      dieuChinh: dieuChinhCuaNgay(campusId, menus),
    };
    if (laGiaDinh) {
      ra.chuaCongBo = anMon;
      // Thẻ "Hôm nay con ăn gì" ở trang chủ: món của HÔM NAY khi tuần chứa hôm
      // nay đã công bố — kể cả lúc tuần gia đình xem đã sang tuần sau.
      const homNay = ngay.homNay();
      ra.homNay = mau.giaDinhXemDuoc(campusId || '', mau.thuHaiCua(homNay))
        ? (mau.giaiKhoang(campusId, homNay, homNay).get(homNay) || null) : null;
    }
    if (laQuanTri) {
      // Trạng thái công bố của tuần cho bếp đang soạn, và lịch sử điều chỉnh.
      ra.congBo = mau.trangThaiCongBo(campusId || '', from);
      ra.lichSuDieuChinh = lichSuDieuChinh(campusId, from);
      // Ngày từ hôm nay đang có món khác thực đơn mẫu của tuần (Đ272): màn tuần
      // ghi "Khác thực đơn mẫu" và cho "Lấy lại theo mẫu". Chỉ tên mẫu, không món.
      ra.khacMau = Object.fromEntries(Object.entries(mau.khacMau(campusId, from, to))
        .map(([d, x]) => [d, { mau: x.mau }]));
      // Có gia đình nào đang xem một ngày của tuần ở dạng đã công bố không — kể
      // cả bản dùng chung CHƯA công bố mà một cơ sở đã công bố đang ăn theo nó
      // (sửa ngày ấy máy chủ bắt lý do): màn soạn hiện ô lý do.
      ra.canLyDo = [0, 1, 2, 3, 4, 5, 6].some(i => !!giaDinhDangXem(campusId, congNgay(from, i))
        || (!campusId && mau.coSoChotChung(congNgay(from, i)).length > 0));
    }
    res.json(ra);
  });

  // CÔNG BỐ NGAY / HẸN GIỜ CÔNG BỐ một tuần (Đ268), không cần sửa món nào.
  // Cùng quyền với đường soạn tuần: quản trị trong phạm vi bếp mình.
  app.post('/api/menu/cong-bo', requireRole('admin'), (req, res) => {
    const b = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(b.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const tuan = ngayISO(b.tuan);
    if (!tuan) return res.status(400).json({ error: 'Tuần chưa hợp lệ, ví dụ đúng: 2026-12-07' });
    const thuHai = mau.thuHaiCua(tuan);
    const yc = docYeuCauCongBo(b.congBo || { ngay: true });
    if (yc.loi) return res.status(400).json({ error: yc.loi });
    const kq = thucHienCongBo(quyen.campusId, thuHai, yc, req.user);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    res.json({ ...kq, campusId: quyen.campusId || null, thuHai, congBo: mau.trangThaiCongBo(quyen.campusId || '', thuHai) });
  });

  // LẤY LẠI THEO MẪU (Đ272, phiếu thử 02/12 mục 1): những ngày từ hôm nay đang
  // khác thực đơn mẫu của tuần (`mau.khacMau`) về lại đúng món mẫu. Không xoá gì.
  //   • Tuần chưa công bố: im lặng — dòng của bếp ghi = món mẫu và đánh dấu "theo
  //     mẫu", ngày ấy đi theo mẫu như chưa từng sửa (sửa mẫu về sau vẫn tới).
  //   • Tuần đã công bố: đúng đường sửa sau công bố — bắt buộc lý do, lịch sử
  //     điều chỉnh, một tin cho mỗi nhà.
  // Món cũ của từng ngày ghi vào nhật ký quản trị.
  app.post('/api/menu/lay-lai-mau', requireRole('admin'), (req, res) => {
    const b = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(b.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const campusId = quyen.campusId;
    const ds = Array.isArray(b.ngay) ? [...new Set(b.ngay.map(x => ngayISO(x)))] : [];
    if (!ds.length || ds.length > TOI_DA_NGAY_MOT_LAN || ds.some(d => !d)) {
      return res.status(400).json({ error: 'Chọn ngày cần lấy lại theo mẫu (tối đa một tuần một lần)' });
    }
    const viec = [];
    for (const d of ds.sort()) {
      const x = mau.khacMau(campusId, d, d)[d];
      if (!x) continue;
      const truoc = (mau.giaiKhoang(campusId, d, d).get(d) || {}).meals || null;
      viec.push({ date: d, meals: x.meals, truoc, nhom: giaDinhDangXem(campusId, d) });
    }
    if (!viec.length) {
      return res.status(400).json({ error: 'Những ngày này đã đúng thực đơn mẫu (hoặc đã qua) — không cần lấy lại nữa' });
    }
    const lyDo = docLyDo(b);
    const doi = viec.filter(x => x.nhom);
    const chot = chotChungSeDoi(campusId, viec);
    const loi = loiLyDo(lyDo, doi.length > 0 || chot.length > 0, loiThieuLyDo(campusId, [...doi, ...chot].map(x => x.date)));
    if (loi) return res.status(400).json({ error: loi });
    db.tx(() => {
      for (const x of viec) mau.layLaiTheoMau(campusId, x.date, x.meals, req.user.id, !x.nhom);
      if (doi.length) ghiLichSuDieuChinh(campusId, doi.map(x => ({ ...x, sau: x.meals })), lyDo, req.user.id);
      ghiChotChungDaSua(chot, lyDo, req.user.id);
    });
    db.audit(req.user.id, 'menu-lay-lai-mau', campusId || null, {
      campusId: campusId || null, ngay: viec.map(x => x.date), truoc: Object.fromEntries(viec.map(x => [x.date, x.truoc])),
    });
    const dieuChinh = ketQuaDieuChinh(campusId, doi.map(x => ({ ...x, sau: x.meals })), chot, lyDo, req.user.id, { layLaiMau: true });
    res.json({ daLay: viec.length, ngay: viec.map(x => x.date), campusId: campusId || null, ...(dieuChinh ? { dieuChinh } : {}) });
  });

  // =========================================================================
  // KHO THỰC ĐƠN MẪU VÀ THỰC ĐƠN DỰ KIẾN (Đ260d)
  // =========================================================================
  //
  // Thay nút "Chép tuần trước": bốn mẫu lặp lại, văn phòng đặt lịch xoay vòng
  // một lần, tuần nào cần đổi món thì sửa riêng tuần ấy như cũ. Luật gộp và
  // phần chốt quá khứ ở `lib/thuc-don-mau.js`. Lưu mẫu hay lịch KHÔNG báo gia
  // đình — tin "thực đơn tuần sau đã có" do việc hẹn giờ thứ Sáu gửi.
  //
  // ĐẶT TRƯỚC `/api/menu/:date`, cùng lý do với `/api/menu/tuan`.
  const ganMa = (m) => ({ id: m.id, so: m.so, ten: m.ten, campusId: m.campusId || null, ngay: m.ngay, capNhatLuc: m.capNhatLuc });

  app.get('/api/menu/mau', requireRole('admin'), (req, res) => {
    const quyen = coSoDuocGhi(req.user, String(req.query.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    res.json({ campusId: quyen.campusId || null, toiDa: mau.TOI_DA_MAU, mau: mau.dsMau(quyen.campusId).map(ganMa) });
  });

  app.post('/api/menu/mau', requireRole('admin'), (req, res) => {
    const b = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(b.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const sach = lamSachNgayMau(b.ngay);
    if (sach.loi) return res.status(400).json({ error: sach.loi });
    const kq = mau.themMau(quyen.campusId, { ten: b.ten, ngay: sach.ngay }, req.user.id);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    db.audit(req.user.id, 'menu-mau-them', kq.mau.id, { campusId: quyen.campusId || null, so: kq.mau.so });
    res.status(201).json({ mau: ganMa(kq.mau) });
  });

  app.put('/api/menu/mau/:id', requireRole('admin'), (req, res) => {
    const m = mau.layMau(req.params.id);
    if (!m) return res.status(404).json({ error: 'Không tìm thấy thực đơn mẫu này' });
    const quyen = quyenBanGhi(req.user, m.campusId);
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const b = req.body || {};
    let ngayMau;
    if (b.ngay !== undefined) {
      const sach = lamSachNgayMau(b.ngay);
      if (sach.loi) return res.status(400).json({ error: sach.loi });
      ngayMau = sach.ngay;
    }
    const kq = mau.suaMau(m.id, { ten: b.ten, ngay: ngayMau }, req.user.id);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    db.audit(req.user.id, 'menu-mau-sua', m.id, { campusId: m.campusId || null });
    res.json({ mau: ganMa(kq.mau) });
  });

  app.get('/api/menu/mau/:id/excel', requireRole('admin'), (req, res) => {
    const m = mau.layMau(req.params.id);
    if (!m) return res.status(404).json({ error: 'Không tìm thấy thực đơn mẫu này' });
    const quyen = quyenBanGhi(req.user, m.campusId);
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const cs = m.campusId ? db.findCampus(m.campusId) : null;
    const ten = m.ten || `Thực đơn ${m.so}`;
    const buf = mauExcelTuanTu(
      `THỰC ĐƠN MẪU ${m.so} — ${ten}${cs ? ` — Bếp ${cs.name}` : ''}`,
      [0, 1, 2, 3, 4].map(i => ({ tieuDe: TEN_THU[i + 1], meals: m.ngay[String(i)] })),
      `Tệp này là thực đơn mẫu "${ten}"${cs ? ` — bếp ${cs.name}` : ' — dùng chung mọi cơ sở'}.`,
      { buocNap: '6. Điền xong: lưu tệp (giữ dạng .xlsx), vào app → Thực đơn → Kho thực đơn mẫu → "Nạp Excel" ở đúng mẫu này. App cho xem trước rồi mới lưu.' });
    db.audit(req.user.id, 'menu-mau-excel', m.id, { mau: m.id });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Thuc-don-mau-${m.so}.xlsx"`);
    res.send(buf);
  });

  // Nạp tệp vào MỘT mẫu. Cùng hai bước và cùng luật "ngày trống không đụng,
  // ngày có món thì thay các bữa có cột trong tệp" với nạp tệp của một tuần.
  app.post('/api/menu/mau/:id/nap-excel', requireRole('admin'), (req, res) => {
    const m = mau.layMau(req.params.id);
    if (!m) return res.status(404).json({ error: 'Không tìm thấy thực đơn mẫu này' });
    const quyen = quyenBanGhi(req.user, m.campusId);
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const body = req.body || {};
    const k = /^data:[^;,]*;base64,(.+)$/s.exec(String(body.tep || ''));
    if (!k) return res.status(400).json({ error: 'Chưa nhận được tệp Excel' });
    const buf = Buffer.from(k[1], 'base64');
    if (buf.length > TOI_DA_TEP_EXCEL) return res.status(400).json({ error: 'Tệp quá lớn — tệp thực đơn chỉ vài chục KB' });
    // Một Thứ Hai bất kỳ làm mốc: mẫu không thuộc tuần nào, chỉ cần biết cột nào là thứ mấy.
    const MOC = '2024-01-01';
    let kq;
    try { kq = docThucDonExcel(buf, MOC, { boQuaNgay: true }); } catch (err) {
      return res.status(400).json({ error: `Không đọc được tệp: ${err.message}. Mở bằng Excel rồi lưu lại dạng .xlsx thử nhé.` });
    }
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    if (!kq.tuan) {
      return res.status(400).json({ error: 'Thực đơn mẫu dùng khuôn tuần (cột Thứ Hai → Thứ Sáu). '
        + 'Tải tệp mẫu của đúng thực đơn này về rồi điền vào đó nhé.' });
    }
    const loaiCot = kq.loaiCot || [];
    const tinh = (n) => {
      const lech = lechThuHai(n.date);
      const buaCu = Array.isArray(m.ngay[String(lech)]) ? m.ngay[String(lech)] : [];
      const moi = Object.fromEntries(loaiCot.map(t => [t, ((n.bua.find(b => b.type === t) || {}).items || []).join('\n')]));
      const khongDoi = buaCu.length > 0 && JSON.stringify(buaNhuMau(buaCu, loaiCot)) === JSON.stringify(moi);
      const daGap = new Set();
      const giu = buaCu.filter(x => {
        if (!loaiCot.includes(x.type) || daGap.has(x.type)) return true;
        daGap.add(x.type);
        return false;
      });
      return { lech, buaCu, khongDoi, giu };
    };
    const xemTruoc = kq.ngay.map(n => {
      const t = tinh(n);
      return { thu: n.thu, lech: t.lech, bua: n.bua, daCo: t.buaCu.length > 0, khongDoi: t.khongDoi,
        giuBua: t.khongDoi ? [] : t.giu.map(x => x.label) };
    });
    if (!body.luu) return res.json({ ngay: xemTruoc, canhBao: kq.canhBao, mauId: m.id });
    if (!kq.ngay.length) return res.status(400).json({ error: 'Tệp không có ngày nào có món để lưu' });
    const ngayMoi = { ...m.ngay };
    let daGhi = 0;
    for (const n of kq.ngay) {
      const { lech, buaCu, khongDoi, giu } = tinh(n);
      if (khongDoi) continue;
      const meals = lamSachBuaAn([...n.bua.map(b => {
        const g = buaCu.find(x => x.type === b.type) || {};
        return { type: b.type, label: g.label || b.label, time: g.time || b.time, items: b.items };
      }), ...giu]);
      if (!meals) continue;
      ngayMoi[String(lech)] = meals;
      daGhi++;
    }
    if (daGhi) mau.suaMau(m.id, { ngay: ngayMoi }, req.user.id);
    db.audit(req.user.id, 'menu-mau-nap-excel', m.id, { soNgay: kq.ngay.length, daGhi });
    res.json({
      daLuu: kq.ngay.length, daGhi, khongDoi: kq.ngay.length - daGhi, canhBao: kq.canhBao,
      mau: ganMa(mau.layMau(m.id)),
    });
  });

  // ---- Thực đơn dự kiến: các đoạn lịch xoay vòng ----
  const ganLich = (l) => ({
    id: l.id, campusId: l.campusId || null, tuNgay: l.tuNgay, denNgay: l.denNgay, thuTu: l.thuTu, capNhatLuc: l.capNhatLuc,
  });

  app.get('/api/menu/lich-xoay', requireRole('admin'), (req, res) => {
    const quyen = coSoDuocGhi(req.user, String(req.query.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    res.json({
      campusId: quyen.campusId || null,
      doan: mau.dsLich(quyen.campusId).map(ganLich),
      mau: mau.dsMau(quyen.campusId).map(x => ({ id: x.id, so: x.so, ten: x.ten })),
      duKien: mau.duKien(quyen.campusId),
    });
  });

  app.post('/api/menu/lich-xoay', requireRole('admin'), (req, res) => {
    const b = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(b.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const kq = mau.themLich(quyen.campusId, { tuNgay: b.tuNgay, denNgay: b.denNgay, thuTu: b.thuTu }, req.user.id);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    db.audit(req.user.id, 'menu-lich-them', kq.lich.id, { campusId: quyen.campusId || null, tuNgay: kq.lich.tuNgay, denNgay: kq.lich.denNgay });
    res.status(201).json({ lich: ganLich(kq.lich) });
  });

  app.put('/api/menu/lich-xoay/:id', requireRole('admin'), (req, res) => {
    const l = mau.layLich(req.params.id);
    if (!l || l.huy) return res.status(404).json({ error: 'Không tìm thấy đoạn lịch này' });
    const quyen = quyenBanGhi(req.user, l.campusId);
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const b = req.body || {};
    const kq = mau.suaLich(l.id, { tuNgay: b.tuNgay, denNgay: b.denNgay, thuTu: b.thuTu }, req.user.id);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    db.audit(req.user.id, 'menu-lich-sua', l.id, { campusId: l.campusId || null, tuNgay: kq.lich.tuNgay, denNgay: kq.lich.denNgay });
    res.json({ lich: ganLich(kq.lich) });
  });

  app.post('/api/menu/lich-xoay/:id/huy', requireRole('admin'), (req, res) => {
    const l = mau.layLich(req.params.id);
    if (!l || l.huy) return res.status(404).json({ error: 'Không tìm thấy đoạn lịch này' });
    const quyen = quyenBanGhi(req.user, l.campusId);
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const kq = mau.huyLich(l.id, req.user.id);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    db.audit(req.user.id, 'menu-lich-huy', l.id, { campusId: l.campusId || null });
    res.json({ ok: true });
  });

  // ---- Thực đơn dự kiến theo THÁNG (Đ264c): mỗi tuần của tháng một mẫu ----
  // Cùng quyền với lịch xoay: quản trị trong phạm vi bếp mình.
  app.get('/api/menu/du-kien-thang', requireRole('admin'), (req, res) => {
    const quyen = coSoDuocGhi(req.user, String(req.query.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const thang = req.query.thang ? mau.thangHopLe(req.query.thang) : ngay.homNay().slice(0, 7);
    if (!thang) return res.status(400).json({ error: 'Tháng chưa hợp lệ, ví dụ đúng: 2026-12' });
    res.json({
      campusId: quyen.campusId || null, thang,
      tuan: mau.duKienThang(quyen.campusId, thang),
      mau: mau.dsMau(quyen.campusId).map(ganMa),
    });
  });

  app.put('/api/menu/du-kien-thang', requireRole('admin'), (req, res) => {
    const b = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(b.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const thang = mau.thangHopLe(b.thang);
    if (!thang) return res.status(400).json({ error: 'Tháng chưa hợp lệ, ví dụ đúng: 2026-12' });
    const kq = mau.datThang(quyen.campusId, thang, b.tuan, req.user.id);
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    db.audit(req.user.id, 'menu-du-kien-thang', quyen.campusId || null, { thang, campusId: quyen.campusId || null });
    res.json({ campusId: quyen.campusId || null, thang, tuan: kq.tuan });
  });

  // SOẠN CẢ TUẦN TRONG MỘT LẦN LƯU.
  //
  // Nhà trường nói thẳng: "giao diện máy tính hơi khó nhìn", và muốn nhập liệu
  // nhanh nhất có thể. Soạn một tuần bằng đường cũ là mở 5 hộp thoại và bấm
  // Lưu 5 lần — mỗi tuần một lần, mỗi năm gần 40 lần.
  //
  // ĐẶT TRƯỚC `/api/menu/:date`. Express khớp đường dẫn theo thứ tự đăng ký,
  // nên để sau thì "tuan" rơi vào chỗ :date và người soạn nhận được câu
  // "Ngày chưa đúng dạng" khó hiểu.
  //
  // MỘT GIAO DỊCH, KHÔNG PHẢI 5 LỜI GỌI. Gọi 5 lần thì lỗi ở ngày thứ ba để
  // lại một tuần soạn dở — hai ngày đã lưu, ba ngày chưa — mà màn hình vừa
  // báo lỗi nên người soạn không biết mình đang đứng ở đâu.
  // Tệp mẫu của MỘT TUẦN (`?tuan=` một ngày bất kỳ trong tuần; không gửi gì thì
  // tuần sau — tuần cần soạn), hoặc của MỘT THÁNG theo khuôn cũ (`?thang=`).
  app.get('/api/menu/mau-excel', requireRole('admin'), (req, res) => {
    const quyen = coSoDuocGhi(req.user, String(req.query.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    if (req.query.tuan !== undefined || req.query.thang === undefined) {
      const chon = req.query.tuan ? ngayISO(req.query.tuan) : thuHaiCuaTuan(1);
      if (!chon) return res.status(400).json({ error: 'Tuần chưa hợp lệ, ví dụ đúng: 2026-10-19' });
      const thuHai = congNgay(chon, -lechThuHai(chon));
      const buf = mauExcelTuan(quyen.campusId, thuHai);
      db.audit(req.user.id, 'menu-mau-excel', quyen.campusId || null, { tuan: thuHai });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="Thuc-don-tuan-${thuHai}.xlsx"`);
      return res.send(buf);
    }
    const thang = /^\d{4}-\d{2}$/.test(String(req.query.thang || '')) ? String(req.query.thang) : ngay.homNay().slice(0, 7);
    const [y, m] = thang.split('-').map(Number);
    if (m < 1 || m > 12 || y < 2020 || y > 2100) return res.status(400).json({ error: 'Tháng chưa hợp lệ, ví dụ đúng: 2026-10' });
    const campusId = quyen.campusId;
    const hang = [['Ngày', 'Thứ', ...BUA_MAU.map(b => b.label)]];
    const daGiai = mau.giaiKhoang(campusId, `${thang}-01`, congNgay(`${thang}-01`, 30));
    const ngayBu = new Set(hocBuCuaBep(campusId || null, `${thang}-01`, congNgay(`${thang}-01`, 30)).map(h => h.ngay));
    for (let d = 1; d <= 31; d++) {
      const t = Date.UTC(y, m - 1, d);
      if (new Date(t).getUTCMonth() !== m - 1) break;
      const thu = new Date(t).getUTCDay();
      const date = new Date(t).toISOString().slice(0, 10);
      if ((thu === 0 || thu === 6) && !ngayBu.has(date)) continue;
      const ban = daGiai.get(date);
      const meals = (ban && Array.isArray(ban.meals)) ? ban.meals : [];
      hang.push([`${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`, TEN_THU[thu],
        ...BUA_MAU.map(b => ((meals.find(x => x.type === b.type) || {}).items || []).join('\n'))]);
    }
    const huongDan = [
      ['CÁCH ĐIỀN TỆP THỰC ĐƠN'],
      ['1. Mỗi hàng là một ngày học (thứ Hai – thứ Sáu, và ngày học bù nếu có). Đừng sửa cột Ngày và cột Thứ.'],
      ['2. Mỗi cột là một bữa. Ô có nhiều món thì xuống dòng trong ô (Alt + Enter) hoặc cách nhau bằng dấu chấm phẩy ( ; ).'],
      ['3. Ngày nào để trống cả hàng thì app KHÔNG đụng tới thực đơn đang có của ngày đó.'],
      ['4. Ngày nào có món thì app THAY cả ngày đó bằng các món trong tệp.'],
      ['5. Điền xong: lưu tệp (giữ dạng .xlsx), vào app → Thực đơn → "Nạp tệp Excel đã điền". App cho xem trước rồi mới lưu.'],
      [`Tệp này của tháng ${m}/${y}${campusId ? ` — bếp ${(db.findCampus(campusId) || {}).name || ''}` : ' — dùng chung mọi cơ sở'}.`],
    ];
    const buf = xlsx.ghi([
      { ten: 'Thực đơn', dongTieuDe: true, cot: [12, 10, 26, 26, 30, 26, 22], hang },
      { ten: 'Hướng dẫn', cot: [110], hang: huongDan },
    ]);
    db.audit(req.user.id, 'menu-mau-excel', campusId || null, { thang });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Thuc-don-mau-${thang}.xlsx"`);
    res.send(buf);
  });

  // Nạp tệp đã điền. `luu: false` (mặc định) chỉ đọc và trả bản xem trước;
  // `luu: true` mới ghi — cùng bảng, cùng luật cơ sở với "Lưu cả tuần".
  // `tuan` (một ngày trong tuần đã chọn trên màn hình) đặt các cột Thứ của tệp
  // khuôn tuần vào đúng ngày; tệp khuôn tháng có cột Ngày riêng nên không cần.
  app.post('/api/menu/nap-excel', requireRole('admin'), (req, res) => {
    const body = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(body.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const campusId = quyen.campusId;
    const tuan = body.tuan ? ngayISO(body.tuan) : null;
    if (body.tuan && !tuan) return res.status(400).json({ error: 'Tuần chưa hợp lệ — chọn lại tuần trên màn hình rồi nạp lại nhé' });
    const m = /^data:[^;,]*;base64,(.+)$/s.exec(String(body.tep || ''));
    if (!m) return res.status(400).json({ error: 'Chưa nhận được tệp Excel' });
    const buf = Buffer.from(m[1], 'base64');
    if (buf.length > TOI_DA_TEP_EXCEL) return res.status(400).json({ error: 'Tệp quá lớn — tệp thực đơn chỉ vài chục KB' });
    let kq;
    try { kq = docThucDonExcel(buf, tuan, { laNgayHocBu: (d) => laNgayCoThucDon(campusId, d) }); } catch (err) {
      return res.status(400).json({ error: `Không đọc được tệp: ${err.message}. Mở bằng Excel rồi lưu lại dạng .xlsx thử nhé.` });
    }
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    const cu = (date) => (campusId
      ? db.first('menu_campus', 'SELECT * FROM menu_campus WHERE campusId = ? AND date = ?', [campusId, date])
      : db.first('menus', 'SELECT * FROM menus WHERE date = ?', [date]));
    // MẪU CHỈ CÓ NĂM CỘT, MỘT BỮA MỖI LOẠI (vòng rà Đ232). Ngày đang có bữa
    // "Tráng miệng", hay hai bữa cùng loại sữa (ô dán Đ132 sinh ra những bữa
    // ấy) thì tệp không chứa được chúng. Hai luật:
    //  • ngày giống hệt bản mẫu đã điền sẵn = người dùng KHÔNG sửa → không đụng;
    //  • ngày có sửa thì THAY các bữa có cột trong tệp, còn những bữa tệp không
    //    chứa được thì GIỮ NGUYÊN — và màn xem trước nói ra là giữ bữa nào.
    const loaiCot = kq.loaiCot || [];
    const tinhNgay = (n) => {
      // Dòng đã "Lấy lại theo mẫu" (Đ272) không tính là dòng đang có: so với món mẫu.
      const dong = cu(n.date);
      const truoc = dong && mau.nguonNgay(campusId, n.date) === (campusId ? 'coso' : 'chung') ? dong : null;
      // Ngày chưa có dòng thật mà đang lấy từ thực đơn mẫu (Đ260d) hay — với một
      // cơ sở — từ bản dùng chung (Đ261e): so với món đang kế thừa, để nạp lại
      // đúng tệp vừa tải không biến cả tuần thành "sửa riêng".
      const nen = truoc ? null : mau.nenKeThua(campusId, n.date);
      const goc = truoc ? truoc.meals : nen;
      const buaCu = Array.isArray(goc) ? goc : [];
      const moi = Object.fromEntries(loaiCot.map(t => [t, ((n.bua.find(b => b.type === t) || {}).items || []).join('\n')]));
      const khongDoi = !!goc && JSON.stringify(buaNhuMau(buaCu, loaiCot)) === JSON.stringify(moi);
      const daGap = new Set();
      const giu = buaCu.filter(x => {
        if (!loaiCot.includes(x.type)) return true;
        if (daGap.has(x.type)) return true;   // bữa thứ hai cùng loại — mẫu không có chỗ cho nó
        daGap.add(x.type);
        return false;
      });
      return { dong, truoc, buaCu, khongDoi, giu };
    };
    // Ngày nào sẽ thật sự ghi, món mới ra sao, và gia đình nào đang xem ngày ấy
    // ở dạng đã công bố (Đ268) — tính một lần cho cả xem trước lẫn lưu.
    const keHoach = kq.ngay.map(n => {
      const t = tinhNgay(n);
      // Giữ tên bữa và giờ ăn bếp đã đặt riêng cho ngày ấy, nếu có.
      const meals = t.khongDoi ? null : lamSachBuaAn([...n.bua.map(b => {
        const g = t.buaCu.find(x => x.type === b.type) || {};
        return { type: b.type, label: g.label || b.label, time: g.time || b.time, items: b.items };
      }), ...t.giu]);
      return { n, t, meals, nhom: meals ? giaDinhDangXem(campusId, n.date) : null };
    });
    const chot = chotChungSeDoi(campusId, keHoach.map(k => ({ date: k.n.date, meals: k.meals })));
    const ngayChot = new Set(chot.map(x => x.date));
    const canLyDo = keHoach.some(k => k.meals && k.nhom) || chot.length > 0;
    const xemTruoc = keHoach.map(({ n, t, meals, nhom }) => ({
      ...n, daCo: !!t.truoc || t.buaCu.length > 0, khongDoi: t.khongDoi, giuBua: t.khongDoi ? [] : t.giu.map(x => x.label),
      daCongBo: !!(meals && (nhom || ngayChot.has(n.date))),
    }));
    if (!body.luu) {
      return res.json({ ngay: xemTruoc, canhBao: kq.canhBao, campusId: campusId || null, tuan: kq.tuan || null, canLyDo });
    }
    if (!kq.ngay.length) return res.status(400).json({ error: 'Tệp không có ngày nào có món để lưu' });
    const lyDo = docLyDo(body);
    const loi = loiLyDo(lyDo, canLyDo,
      loiThieuLyDo(campusId, [...keHoach.filter(k => k.meals && k.nhom).map(k => k.n.date), ...ngayChot]));
    if (loi) return res.status(400).json({ error: loi });
    // "Lưu và công bố ngay" (Đ268); bản app cũ gửi `guiPhuHuynh` cho cùng ý.
    const yc = docYeuCauCongBo(body.congBo || (body.guiPhuHuynh === true ? { ngay: true } : null));
    if (yc && yc.loi) return res.status(400).json({ error: yc.loi });
    const luc = new Date().toISOString();
    const daGhi = [];
    const doi = [];
    db.tx(() => {
      for (const { n, t, meals, nhom } of keHoach) {
        if (!meals) continue;
        daGhi.push(n.date);
        if (nhom) doi.push({ date: n.date, truoc: t.buaCu.length ? t.buaCu : null, sau: meals, nhom });
        if (campusId) {
          db.upsert('menu_campus', { campusId, date: n.date, meals, nguoiDang: req.user.id, capNhatLuc: luc }, ['campusId', 'date']);
        } else if (t.dong) db.update('menus', t.dong.id, { meals });
        else db.insert('menus', { id: db.nextId('menu'), date: n.date, meals });
        mau.boTheoMau(campusId, n.date);
      }
      if (doi.length) ghiLichSuDieuChinh(campusId, doi, lyDo, req.user.id);
      ghiChotChungDaSua(chot, lyDo, req.user.id);
    });
    db.audit(req.user.id, 'menu-nap-excel', campusId || null, { soNgay: kq.ngay.length, daGhi: daGhi.length, campusId });
    const dieuChinh = ketQuaDieuChinh(campusId, doi, chot, lyDo, req.user.id, { tuExcel: true });
    // Công bố các tuần trong tệp chưa công bố (tuần đã qua thì thôi).
    let congBo;
    if (yc) {
      const tuanTep = [...new Set((daGhi.length ? daGhi : kq.ngay.map(n => n.date)).map(mau.thuHaiCua))].sort();
      const kqTuan = tuanTep.filter(t => congNgay(t, 6) >= ngay.homNay()).map(t => thucHienCongBo(campusId, t, yc, req.user));
      congBo = {
        soTuan: kqTuan.filter(k => k.ngay === true || k.henLuc).length,
        daGui: kqTuan.reduce((tong, k) => tong + (k.daGui || 0), 0),
        loi: (kqTuan.find(k => k.loi) || {}).loi || null,
      };
    }
    res.json({
      daLuu: kq.ngay.length, ngay: kq.ngay.map(n => n.date), canhBao: kq.canhBao, campusId: campusId || null,
      // Thêm khoá, không đổi khoá cũ: số ngày thật sự ghi, và số ngày giống hệt bản đang có.
      daGhi: daGhi.length, khongDoi: kq.ngay.length - daGhi.length,
      ...(dieuChinh ? { dieuChinh } : {}),
      ...(congBo ? { congBo } : {}),
    });
  });

  app.put('/api/menu/tuan', requireRole('admin'), (req, res) => {
    const quyen = coSoDuocGhi(req.user, String((req.body || {}).campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const campusId = quyen.campusId;
    const ds = (req.body || {}).ngay;
    if (!Array.isArray(ds) || !ds.length || ds.length > TOI_DA_NGAY_MOT_LAN) {
      return res.status(400).json({
        error: `Danh sách ngày chưa hợp lệ (gửi từ 1 đến ${TOI_DA_NGAY_MOT_LAN} ngày một lần)`,
      });
    }

    // Kiểm TOÀN BỘ trước khi ghi dòng nào.
    const sach = [];
    const daThay = new Set();
    let giongMau = 0;
    let khongDoi = 0;
    for (const x of ds) {
      const date = String((x || {}).date || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ error: `Ngày "${date}" chưa đúng dạng, ví dụ đúng: 2026-09-07` });
      }
      if (daThay.has(date)) {
        return res.status(400).json({ error: `Ngày ${date} bị gửi lên hai lần trong cùng một lần lưu` });
      }
      daThay.add(date);

      const cu = campusId
        ? db.first('menu_campus', 'SELECT * FROM menu_campus WHERE campusId = ? AND date = ?', [campusId, date])
        : db.first('menus', 'SELECT * FROM menus WHERE date = ?', [date]);
      // Dòng văn phòng đã "Lấy lại theo mẫu" (Đ272) đứng ngoài: ngày ấy đang theo
      // mẫu, so với món mẫu chứ không so với dòng — lưu nguyên tuần không khoá nó lại.
      const cuHL = cu && mau.nguonNgay(campusId, date) === (campusId ? 'coso' : 'chung') ? cu : null;
      // Ngày người soạn để trống hẳn mà trước đó cũng chưa có gì: BỎ QUA. Tạo
      // một bản ghi rỗng là màn hình của gia đình hiện ra một ngày trắng trông
      // như bếp quên soạn.
      const trongHan = Array.isArray((x || {}).meals)
        && (x.meals || []).every(m => !((m && m.items) || []).length);
      // Ngày đang lấy từ thực đơn mẫu (Đ260d): để trống thì GHI dòng rỗng — đó là
      // văn phòng bỏ ngày ấy khỏi mẫu; còn lưu y hệt mẫu thì không cần dòng riêng.
      const nen = cuHL ? null : mau.nenMau(campusId, date);
      if (!cuHL && trongHan && !nen) continue;

      const meals = lamSachBuaAn((x || {}).meals)
        || (trongHan && nen ? lamSachBuaAn(nen.map(m => ({ ...m, items: [] }))) : null);
      if (!meals) {
        return res.status(400).json({ error: `Thực đơn ngày ${date} chưa hợp lệ. Mỗi bữa cần có tên bữa.` });
      }
      // LƯU Y NGUYÊN BẢN ĐANG CÓ THÌ KHÔNG GHI (Đ261e): so với dòng của chính bếp
      // này, hay — ngày chưa có dòng — với món đang kế thừa (mẫu, bản dùng chung).
      // Ghi dòng riêng y hệt bản dùng chung là sau này sửa bản chung thì cơ sở
      // không thấy; ghi lại y hệt dòng đang có là báo gia đình một tin vô cớ.
      const dangCo = cuHL ? cuHL.meals : mau.nenKeThua(campusId, date);
      if (dangCo && JSON.stringify(meals) === JSON.stringify(lamSachBuaAn(dangCo))) {
        khongDoi++;
        if (!cuHL) giongMau++;
        continue;
      }
      sach.push({ date, meals, cu, truoc: dangCo || null, nhom: giaDinhDangXem(campusId, date) });
    }

    // SỬA SAU KHI ĐÃ CÔNG BỐ (Đ268): ngày thuộc tuần gia đình đang xem mà món
    // thật sự đổi thì phải có lý do — kiểm trước khi ghi dòng nào.
    const lyDo = docLyDo(req.body);
    const doi = sach.filter(x => x.nhom);
    const chot = chotChungSeDoi(campusId, sach);
    const loi = loiLyDo(lyDo, doi.length > 0 || chot.length > 0, loiThieuLyDo(campusId, [...doi, ...chot].map(x => x.date)));
    if (loi) return res.status(400).json({ error: loi });
    const yc = docYeuCauCongBo((req.body || {}).congBo || ((req.body || {}).guiPhuHuynh === true ? { ngay: true } : null));
    if (yc && yc.loi) return res.status(400).json({ error: yc.loi });

    // Mốc ĐẦY ĐỦ (ISO), không phải giờ-phút trong ngày: `ngay.bayGio()` chỉ trả
    // "HH:MM", lưu vào capNhatLuc là vĩnh viễn không tra được thực đơn cơ sở
    // này được sửa HÔM NÀO — đúng lúc cần đối chiếu "bếp đổi món khi nào" thì
    // sổ chỉ còn giờ mà không còn ngày.
    const luc = new Date().toISOString();
    db.tx(() => {
      for (const { date, meals, cu } of sach) {
        if (campusId) {
          db.upsert('menu_campus',
            { campusId, date, meals, nguoiDang: req.user.id, capNhatLuc: luc },
            ['campusId', 'date']);
        } else if (cu) db.update('menus', cu.id, { meals });
        else db.insert('menus', { id: db.nextId('menu'), date, meals });
        mau.boTheoMau(campusId, date);
      }
      if (doi.length) ghiLichSuDieuChinh(campusId, doi.map(x => ({ ...x, sau: x.meals })), lyDo, req.user.id);
      ghiChotChungDaSua(chot, lyDo, req.user.id);
    });
    db.audit(req.user.id, 'menu-update-tuan', campusId || null, { soNgay: sach.length, campusId });
    // LƯU KHÔNG TỰ BÁO GIA ĐÌNH (Đ264c). Tuần chưa công bố: lưu im lặng, gia đình
    // chưa thấy. Tuần đã công bố: một tin điều chỉnh có món cũ → mới và lý do.
    const dieuChinh = ketQuaDieuChinh(campusId, doi.map(x => ({ ...x, sau: x.meals })), chot, lyDo, req.user.id);
    // "Lưu và hẹn công bố…" / "Lưu và công bố ngay" (Đ268) cho tuần đang soạn.
    let congBo;
    if (yc) {
      const thuHai = mau.thuHaiCua(ds.map(x => String((x || {}).date || '')).sort()[0]);
      congBo = { ...thucHienCongBo(campusId, thuHai, yc, req.user), trangThai: mau.trangThaiCongBo(campusId || '', thuHai) };
    }
    // `giongMau`: ngày giống món đang kế thừa (mẫu, bản dùng chung); `khongDoi`
    // (Đ261e, khoá thêm): mọi ngày giống hệt bản đang có, không ghi;
    // `dieuChinh` / `congBo` (Đ268): khi có điều chỉnh sau công bố / xin công bố.
    res.json({
      daLuu: sach.length, ngay: sach.map(x => x.date), campusId: campusId || null, giongMau, khongDoi,
      ...(dieuChinh ? { dieuChinh } : {}), ...(congBo ? { congBo } : {}),
    });
  });

  // Quản trị soạn/sửa thực đơn một ngày. Mỗi ngày một bản ghi, ghi đè cả ngày.
  app.put('/api/menu/:date', requireRole('admin'), (req, res) => {
    // ĐƯỜNG NÀY TRƯỚC ĐÂY CHẶN CẤP 3, và chú thích cũ dặn "muốn mở thì thêm
    // cột cơ sở vào `menus`". Không đi đường đó được: `menus.date` là UNIQUE,
    // đổi khoá phải dựng lại bảng, mà lược đồ lõi cấm ALTER TABLE — và dựng
    // lại một bảng đang có dữ liệu thật là đúng thứ Nguyên tắc số 1 cấm.
    //
    // Đường đã đi: bảng phụ `menu_campus`. Quản lý cơ sở ghi vào cơ sở mình,
    // Cấp 1 ghi vào cơ sở nào cũng được hoặc vào bản dùng chung. Không ai ghi
    // đè ai nữa, vì hai người ở hai cơ sở ghi vào hai dòng khác nhau.
    const quyen = coSoDuocGhi(req.user, String((req.body || {}).campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const campusId = quyen.campusId;

    const date = String(req.params.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Ngày chưa đúng dạng, ví dụ đúng: 2026-09-07' });
    }
    const meals = lamSachBuaAn((req.body || {}).meals);
    if (!meals) {
      return res.status(400).json({ error: 'Danh sách bữa ăn chưa hợp lệ. Mỗi bữa cần có tên bữa.' });
    }
    // Sửa sau khi đã công bố (Đ268): món thật sự đổi thì bắt buộc lý do.
    const dangCo = (mau.giaiKhoang(campusId, date, date).get(date) || {}).meals || null;
    const daDoi = JSON.stringify(lamSachBuaAn(dangCo) || null) !== JSON.stringify(meals);
    const nhom = daDoi ? giaDinhDangXem(campusId, date) : null;
    const doi = nhom ? [{ date, truoc: dangCo, sau: meals, nhom }] : [];
    const chot = daDoi ? chotChungSeDoi(campusId, [{ date, meals }]) : [];
    const lyDo = docLyDo(req.body);
    const loi = loiLyDo(lyDo, doi.length > 0 || chot.length > 0, loiThieuLyDo(campusId, [date]));
    if (loi) return res.status(400).json({ error: loi });
    const baoNeuCo = () => {
      const dieuChinh = ketQuaDieuChinh(campusId, doi, chot, lyDo, req.user.id);
      return dieuChinh ? { dieuChinh } : {};
    };

    if (campusId) {
      db.tx(() => {
        db.upsert('menu_campus',
          // ISO đủ ngày giờ, cùng đường /api/menu/tuan (Đ118f): 'HH:MM' thì
          // không bao giờ tra được thực đơn cơ sở sửa hôm nào.
          { campusId, date, meals, nguoiDang: req.user.id, capNhatLuc: new Date().toISOString() },
          ['campusId', 'date']);
        mau.boTheoMau(campusId, date);
        if (doi.length) ghiLichSuDieuChinh(campusId, doi, lyDo, req.user.id);
      });
      db.audit(req.user.id, 'menu-update', date, { soBua: meals.length, campusId });
      return res.json({ date, meals, campusId, rieng: true, ...baoNeuCo() });
    }

    const cu = db.first('menus', 'SELECT * FROM menus WHERE date = ?', [date]);
    let rec;
    db.tx(() => {
      if (cu) {
        rec = { ...cu, meals };
        db.update('menus', cu.id, { meals });
      } else {
        rec = { id: db.nextId('menu'), date, meals };
        db.insert('menus', rec);
      }
      mau.boTheoMau('', date);
      if (doi.length) ghiLichSuDieuChinh('', doi, lyDo, req.user.id);
      ghiChotChungDaSua(chot, lyDo, req.user.id);
    });
    db.audit(req.user.id, 'menu-update', date, { soBua: meals.length });
    res.json({ ...rec, campusId: null, rieng: false, ...baoNeuCo() });
  });

  // Chép thực đơn của tuần liền trước sang tuần đích (0 = tuần này, 1 = tuần sau).
  // Chỉ chép vào những ngày tuần đích còn trống — không ghi đè thứ đã soạn.
  app.post('/api/menu/copy-week', requireRole('admin'), (req, res) => {
    const quyen = coSoDuocGhi(req.user, String((req.body || {}).campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const campusId = quyen.campusId;

    const week = Number((req.body || {}).week);
    if (week !== 0 && week !== 1) {
      return res.status(400).json({ error: 'Tuần đích chưa hợp lệ (0 = tuần này, 1 = tuần sau)' });
    }
    const nguon = thuHaiCuaTuan(week - 1);
    const dich = thuHaiCuaTuan(week);
    const luc = ngay.bayGio();

    // CHÉP TRONG PHẠM VI CỦA CHÍNH CƠ SỞ ẤY.
    //
    // Nguồn lấy qua `thucDonCua` nên nếu tuần trước cơ sở chưa soạn riêng, nó
    // chép bản dùng chung sang — đúng ý "tuần này giống tuần trước". Đích thì
    // chỉ nhìn dòng RIÊNG: một ngày mới có bản dùng chung mà cơ sở chưa soạn
    // riêng vẫn là "còn trống" với cơ sở đó.
    const dsNguon = new Map(thucDonCua(campusId, nguon, congNgay(nguon, 4)).map(m => [m.date, m]));
    const chep = [];
    for (let d = 0; d < 5; d++) {
      const ngayDich = congNgay(dich, d);
      const mNguon = dsNguon.get(congNgay(nguon, d));
      if (!mNguon) continue;
      const co = campusId
        ? db.first('menu_campus', 'SELECT * FROM menu_campus WHERE campusId = ? AND date = ?', [campusId, ngayDich])
        : db.first('menus', 'SELECT * FROM menus WHERE date = ?', [ngayDich]);
      if (!co) chep.push({ ngayDich, meals: mNguon.meals });   // ngày đã soạn thì giữ nguyên
    }
    // Đường cũ, không còn nút (Đ268): ghi vào ngày gia đình đang xem của tuần đã
    // công bố thì phải qua thẻ Thực đơn tuần, có lý do và tin báo — không chép.
    if (chep.some(x => giaDinhDangXem(campusId, x.ngayDich) || chotChungSeDoi(campusId, [{ date: x.ngayDich, meals: x.meals }]).length)) {
      const coSo = !campusId && !mau.daCongBo('', dich);
      return res.status(400).json({ error: `${coSo ? 'Có cơ sở đã công bố tuần này cho phụ huynh' : 'Tuần này đã công bố cho phụ huynh'} — chép tuần không dùng được nữa. `
        + 'Sửa từng ngày ở thẻ Thực đơn tuần, kèm lý do điều chỉnh nhé.' });
    }
    db.tx(() => {
      for (const { ngayDich, meals } of chep) {
        if (campusId) db.insert('menu_campus', { campusId, date: ngayDich, meals, nguoiDang: req.user.id, capNhatLuc: luc });
        else db.insert('menus', { id: db.nextId('menu'), date: ngayDich, meals });
      }
    });
    const daChep = chep.length;
    db.audit(req.user.id, 'menu-copy-week', String(week), { daChep, campusId });
    res.json({ daChep, campusId: campusId || null });
  });
  // =========================================================================
  // TỆP THỰC ĐƠN CẢ TUẦN (Đ160 — TD-04)
  // =========================================================================
  //
  // KÈM THÊM, KHÔNG THAY THẾ bảng thực đơn đã gõ. Xem chú thích dài ở
  // `lib/schema.sql` chỗ khai bảng `menu_tep`.

  app.post('/api/menu/tep', requireRole('admin'), (req, res) => {
    const b = req.body || {};
    const quyen = coSoDuocGhi(req.user, String(b.campusId || ''));
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    const campusId = quyen.campusId || '';

    const tuNgay = String(b.tuNgay || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tuNgay)) {
      return res.status(400).json({ error: 'Tuần chưa đúng dạng, ví dụ đúng: 2026-09-07' });
    }
    // ĐƯA VỀ ĐÚNG THỨ HAI. Màn hình gửi mốc đầu tuần, nhưng một bản giao diện
    // cũ (hoặc một lời gọi tay) có thể gửi giữa tuần — và khi ấy tệp sẽ nằm ở
    // một "tuần" không màn nào hỏi tới, tức là tải lên xong rồi biến mất.
    const thuHai = congNgay(tuNgay, -lechThuHai(tuNgay));

    const dangCo = db.count(
      'SELECT COUNT(*) FROM menu_tep WHERE tuNgay = ? AND campusId = ?', [thuHai, campusId]);
    if (dangCo >= TOI_DA_TEP_TUAN) {
      return res.status(400).json({
        error: `Mỗi tuần treo tối đa ${TOI_DA_TEP_TUAN} tệp. Xoá bớt tệp cũ rồi tải lại nhé.`,
      });
    }

    const dataUrl = String(b.dataUrl || '');
    if (!dataUrl.startsWith('data:')) return res.status(400).json({ error: 'Chưa chọn tệp nào' });

    // HAI KHO KHÁC NHAU, CHỌN THEO BYTE ĐẦU TỆP chứ không theo lời khai của
    // trình duyệt: ảnh đi kho ảnh (`saveDataUrl`), PDF/Word đi kho tài liệu
    // (`saveTaiLieuDataUrl`). Thử kho tài liệu trước vì nó kén hơn.
    let luu = null;
    let loai = '';
    try {
      const r = uploads.saveTaiLieuDataUrl(dataUrl);
      luu = r;
      loai = r.ext;
    } catch (_) {
      try {
        const r = uploads.saveDataUrl(dataUrl);
        luu = r;
        loai = 'anh';
      } catch (err) {
        return res.status(400).json({
          // Từ Đ226 (góp ý 06/10, mục 3) Excel có đường riêng: tải tệp mẫu rồi
          // nạp lại. Ô dán bảng đã gỡ ở Đ231 (chủ dự án chốt 07/10).
          error: 'Tệp này app chưa nhận được. Nhận ảnh chụp, PDF hoặc Word; '
            + 'còn tệp Excel thì dùng nút "Nạp tệp Excel đã điền" (tải tệp mẫu ở cùng chỗ) — '
            + 'app đọc từng món để gia đình xem thực đơn theo từng ngày.',
        });
      }
    }
    if (!LOAI_TEP.includes(loai)) {
      try { if (loai === 'anh') uploads.remove(luu.file); else uploads.removeTaiLieu(luu.file); } catch (_) { /* dọn là việc phụ */ }
      return res.status(400).json({ error: 'Loại tệp này app chưa nhận được' });
    }

    const rec = {
      id: db.nextId('mtep'),
      tuNgay: thuHai,
      campusId,
      file: luu.file,
      tenGoc: String(b.ten || '').trim().slice(0, TOI_DA_TEN_TEP) || `Thực đơn tuần ${thuHai}`,
      bytes: Number(luu.bytes) || 0,
      loai,
      nguoiTai: req.user.id,
      taoLuc: new Date().toISOString(),
    };
    db.insert('menu_tep', rec);
    db.audit(req.user.id, 'menu-tep-them', rec.id, { tuNgay: thuHai, campusId, loai });
    res.status(201).json({ ok: true, tep: tepCuaTuan(thuHai, campusId) });
  });

  app.delete('/api/menu/tep/:id', requireRole('admin'), (req, res) => {
    const t = db.first('menu_tep', 'SELECT * FROM menu_tep WHERE id = ?', [String(req.params.id || '')]);
    if (!t) return res.status(404).json({ error: 'Không tìm thấy tệp này' });
    const quyen = coSoDuocGhi(req.user, t.campusId || '');
    if (!quyen.ok) return res.status(403).json({ error: quyen.loi });
    // Cấp 3 khoá vào cơ sở thì `coSoDuocGhi` trả đúng cơ sở ấy; tệp của cả
    // trường (campusId rỗng) KHÔNG phải của họ, và họ cũng không treo được.
    if ((quyen.campusId || '') !== (t.campusId || '')) {
      return res.status(403).json({ error: 'Tệp này thuộc phạm vi khác' });
    }
    db.remove('menu_tep', t.id);
    try {
      if (t.loai === 'anh') uploads.remove(t.file);
      else uploads.removeTaiLieu(t.file);
    } catch (_) { /* tệp đã mất thì thôi */ }
    db.audit(req.user.id, 'menu-tep-xoa', t.id, { tuNgay: t.tuNgay, campusId: t.campusId });
    res.json({ ok: true, tep: tepCuaTuan(t.tuNgay, t.campusId || '') });
  });

  // Tải một tệp. ĐI QUA CANH QUYỀN, không phục vụ tĩnh.
  app.get('/api/menu/tep/:id', (req, res) => {
    const t = db.first('menu_tep', 'SELECT * FROM menu_tep WHERE id = ?', [String(req.params.id || '')]);
    if (!t) return res.status(404).json({ error: 'Không tìm thấy tệp này' });
    if (!xemDuocTepCoSo(req.user, t.campusId || '')) {
      return res.status(403).json({ error: 'Thực đơn này thuộc cơ sở khác' });
    }
    // Gia đình chỉ mở được tệp của tuần đã công bố (Đ268): tệp riêng theo bếp của
    // tệp; tệp dùng chung khi bếp của một bé nhà mình đã công bố tuần ấy.
    if (req.user && req.user.role === 'parent') {
      const bep = t.campusId ? [t.campusId]
        : [...new Set((db.classIdsOf(req.user) || []).map(c => db.campusOfClass(c) || ''))];
      if (!bep.some(cs => mau.giaDinhXemDuoc(cs, t.tuNgay))) {
        return res.status(403).json({ error: 'Nhà trường chưa đăng thực đơn tuần này.' });
      }
    }
    const duong = t.loai === 'anh' ? uploads.pathOf(t.file) : uploads.pathOfTaiLieu(t.file);
    const con = t.loai === 'anh' ? uploads.exists(t.file) : uploads.existsTaiLieu(t.file);
    if (!duong || !con) return res.status(404).json({ error: 'Tệp không còn trên máy chủ' });
    res.setHeader('Content-Type', t.loai === 'anh' ? uploads.mimeOf(t.file) : uploads.mimeOfTaiLieu(t.file));
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(t.tenGoc)}`);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.sendFile(duong);
  });
};
