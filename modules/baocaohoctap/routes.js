// BÁO CÁO HỌC TẬP — các loại báo cáo của trường CASA, dựng theo bảy tệp mẫu
// nhà trường gửi ngày 30/08.
//
// BỐN LOẠI (phiếu thử 02/12 thêm loại thứ tư)
//   • 'thang'     — Báo cáo tháng
//   • 'hocky'     — Báo cáo định kỳ (trước 02/12 gọi "Báo cáo 6 tháng"; mã giữ
//                   nguyên để mẫu và bản báo cáo đã có không phải đổi gì)
//   • 'cambridge' — Báo cáo theo chương trình Cambridge riêng
//   • 'thechat'   — Báo cáo thể chất (PE). Mẫu đang có KHÔNG tự chuyển sang
//                   loại này: người soạn đổi loại trong trình soạn nếu muốn.
//
// ĐIỀU PHẢI NÊU RA TRƯỚC KHI VIẾT DÒNG ĐẦU TIÊN
//
// Bảy tệp mẫu dùng một thang năm bậc, và hai bậc trên cùng của thang ấy là
// hai lời khen so trẻ trên dưới nhau. QUY TẮC 4 của kho mã này cấm đúng điều
// đó, và bộ canh `test:quy-tac-4` là nhóm bài bất khả xâm phạm — chép nguyên
// thang ấy vào đây là phải nới bộ canh ra, tức đổi luật cho mã chạy qua.
//
// May là không cần chọn giữa hai đằng. Năm bậc của nhà trường khớp gần như
// một đối một với năm trạng thái phân hệ Hành trình học tập đã dùng từ GĐ2-A,
// theo đúng thứ tự từ dưới lên:
//
//     NA → Chưa dạy
//     N  → Chưa quan sát thấy
//     W  → Đang hình thành
//     S  → Đã vững
//     M  → Vượt trội
//
// Nên ở đây dùng NĂM TRẠNG THÁI ĐÃ CÓ, và hiện kèm chữ cái M/S/W/N/NA mà cô
// vẫn quen tay. Cả cô lẫn gia đình đều thấy đúng một thứ như nhau: chữ mang
// nghĩa, chữ cái giữ nếp cũ. Thứ duy nhất bị bỏ là mấy từ khen chê ở hai bậc
// trên — và bỏ chúng thì báo cáo vẫn nói đủ điều nó cần nói về đứa trẻ.
//
// CHÚ THÍCH NÀY CỐ Ý KHÔNG CHÉP LẠI NGUYÊN VĂN MẤY TỪ ẤY, và cũng tránh luôn
// mấy chữ mà hai bộ canh QUY TẮC 2 và QUY TẮC 4 cấm. Cả hai bộ đều quét chú
// thích, và một bộ canh có ngoại lệ "trong chú thích thì không tính" là một
// bộ canh có lỗ — đúng bài học đã ghi ở phân hệ Kế hoạch của bé. Bản đầu của
// tệp này in nguyên bảng đối chiếu ra đây, và cả hai bộ đều báo đỏ.
//
// KHÔNG ĐÁNH SỐ. Danh sách có thứ tự để hiện ra màn hình, nhưng vị trí trong
// mảng KHÔNG BAO GIỜ được dùng như một con số — y hệt lời dặn ở Hành trình.
//
// ĐỢT 2 — PHẢN HỒI NHÀ TRƯỜNG 07/09, ba việc thêm vào tệp này (hai bảng phụ
// mới trong schema.sql, bảng cũ không đổi cột):
//
//   • ĐIỀN SẴN TỪ KẾ HOẠCH CỦA BÉ khi mở báo cáo THÁNG: bài đã tích theo lĩnh
//     vực và phần nhìn lại chảy vào đúng ô của mẫu — chỉ ô CÒN TRỐNG, chỉ vào
//     BẢN NHÁP, và cô sửa được. Chữ ấy chưa tới gia đình: còn cô đọc lại, còn
//     quản lý duyệt. Đường "mời chữ" cũ vẫn giữ cho phần tổng hợp.
//   • QUY TRÌNH DUYỆT: cô gửi → quản lý cơ sở duyệt và chọn NGÀY CÔNG BỐ →
//     gia đình chỉ thấy khi tới ngày ấy, và được báo đúng một lần.
//   • KHOÁ Ô THEO CÔ: nhiều cô một nhóm, ô cô A ghi lần đầu thì cô B không
//     sửa hay xoá được; quản lý cơ sở mở khoá.
const { requireRole } = require('../../lib/auth');
const ngay = require('../../lib/ngay');
const st = require('../../lib/sua-thu-hoi');
const tbb = require('../../lib/thong-bao-be');
const henGio = require('../../lib/hen-gio');
const huyHieu = require('../../lib/huy-hieu');
const baoNT = require('../../lib/bao-nha-truong');
const tbnv = require('../../lib/thong-bao-nv');
const xlsx = require('../../lib/xlsx');
// Bộ mức đánh giá — nguồn chung của mọi phân hệ (Đ271).
const ndg = require('../../lib/nhan-danh-gia');
const nhomCo = require('../../lib/nhom-co');

const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const THANG_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const LOAI = [
  ['thang', 'Báo cáo tháng'],
  ['hocky', 'Báo cáo định kỳ'],
  ['cambridge', 'Báo cáo Cambridge'],
  ['thechat', 'Báo cáo thể chất (PE)'],
];
const MA_LOAI = LOAI.map(x => x[0]);

// ===========================================================================
// BÁO CÁO 6 THÁNG CHIA BA NHÓM CHƯƠNG TRÌNH (Đ195, việc 19)
// ===========================================================================
//
// Nhà trường (Câu 11): ba nhóm cô — chủ nhiệm (Montessori), nước ngoài
// (Cambridge), thể chất — và cả ba "sẽ giúp lên kế hoạch và đánh giá -> báo
// cáo học tập cho từng trẻ". Nên bản 6 tháng phải nói rõ phần nào của ai.
//
// KHÔNG THÊM CỘT NÀO VÀO MẪU. Mỗi dòng của mẫu đã có sẵn `gocLinhVuc` — sợi
// dây nối sang Kế hoạch của bé. Chương trình suy ra TỪ góc ấy, nên mẫu trường
// đã soạn và bản báo cáo đã lưu không phải sửa một dòng nào.
//
// CHÉP LẠI BẢN ĐỒ, KHÔNG GỌI SANG PHÂN HỆ KIA — cùng lý do đã ghi ở đầu tệp
// cho năm trạng thái: hai phân hệ cắm thêm không được phụ thuộc nhau, tắt
// Kế hoạch của bé thì Báo cáo phải chạy y nguyên. Đổi lại, `test:bao-cao-hoc-tap`
// đối chiếu hai bản với nhau và báo đỏ nếu chúng trôi khỏi nhau.
const NHOM_CHUONG_TRINH = [
  ['chu-nhiem', 'Cô phụ trách nhóm', 'Montessori'],
  ['nuoc-ngoai', 'Cô nước ngoài', 'Cambridge'],
  ['the-chat', 'Cô thể chất', 'Thể chất chuyên sâu'],
];
// Tên góc để hiện cho cô và gia đình — mã góc ("giac-quan") không bao giờ
// được lên màn hình hay vào chữ gửi gia đình; mã lạ thì để trống, không lộ mã.
// Tên góc và bản đồ góc → chương trình đọc từ `lib/goc-linh-vuc.js` — MỘT bảng
// chung với Kế hoạch của bé, Hành trình và Xuất báo cáo (09/12; trước đó là bản
// chép riêng). Dòng KHÔNG khai góc (mẫu cũ, hay dòng chữ tự do của báo cáo
// tháng) thì về chương trình của cô phụ trách nhóm — đứng ở đâu đó còn hơn biến
// mất khỏi mọi tab. Đây cũng là lý do màn hình không được ẩn dòng theo tab một
// cách cứng nhắc: mất một dòng của báo cáo là mất một điều cô đã viết về đứa trẻ.
const { TEN_GOC, chuongTrinhCuaGoc } = require('../../lib/goc-linh-vuc');

// MÔN CỦA GÓC NGÔN NGỮ (Đ281, mục 8): báo cáo tháng lứa 0–3 có hai dòng Tiếng
// Việt / Tiếng Anh, lứa 3–6 chỉ Tiếng Việt. Cùng mã với `LINH_VUC_CON` của Kế
// hoạch của bé (chép, không gọi sang — cùng lý do bản đồ góc ở trên). Môn đầu
// tiên của góc nhận cả bài chưa xếp môn: bài cũ của góc là bài tiếng Việt.
const MON_CUA_GOC = {
  'tieng-viet': [['ngon-ngu-viet', 'Tiếng Việt'], ['ngon-ngu-anh', 'Tiếng Anh']],
};
const GOC_CUA_MON = Object.fromEntries(Object.entries(MON_CUA_GOC)
  .flatMap(([goc, ds]) => ds.map(([ma]) => [ma, goc])));
// Bài mang môn `con` có vào dòng gắn môn `mon` không.
function baiHopMon(con, mon) {
  if (con === mon) return true;
  const ds = MON_CUA_GOC[GOC_CUA_MON[mon]] || [];
  return !ds.some(([ma]) => ma === con) && ds.length > 0 && ds[0][0] === mon;
}

// MỖI LOẠI BÁO CÁO LÀ PHẦN CỦA MỘT CHƯƠNG TRÌNH (Đ281, mục 8): báo cáo tháng
// của cô phụ trách nhóm, Cambridge của cô nước ngoài, thể chất của cô thể
// chất. Báo cáo định kỳ chia tab theo dòng nên ai cũng soạn được như cũ.
const CT_CUA_LOAI = { thang: 'chu-nhiem', cambridge: 'nuoc-ngoai', thechat: 'the-chat', hocky: null };

// Điền sẵn từ kế hoạch chỉ vào dòng của đúng chương trình: báo cáo tháng
// KHÔNG lấy Cambridge (chủ dự án 09/12, đảo phần Đ277); báo cáo thể chất chỉ
// lấy bài góc Thể chất. Loại không có ở đây thì không điền sẵn.
const GOC_DIEN_CUA_LOAI = {
  thang: (goc) => goc !== 'cambridge',
  thechat: (goc) => goc === 'the-chat',
};

// BỘ MỨC (Đ271) — không còn bản chép riêng: danh sách mức, chữ, ký tự quy
// ước (M/S/W/N/NA…) và diễn giải đọc từ `lib/nhan-danh-gia.js`, nơi nhà trường
// thêm / ẩn mức. Ký tự chỉ là NHÃN hiển thị, không nơi nào so sánh hay sắp
// xếp theo nó.

// Ba nhãn cô tích cho một bài ở Kế hoạch của bé (`kehoachbe_muc_bai.nhan`).
const NHAN = { 'hoc-moi': 'học mới', 'on-tap': 'ôn tập', 'mo-rong': 'mở rộng' };

const KIEU_DONG = ['chu', 'muc', 'ngan', 'chon'];

// BỐN LOẠI CÂU HỎI NHƯ GOOGLE FORM (Đ266) — thứ tự hiện trên màn soạn mẫu và
// chữ trong cột "Loại câu hỏi" của tệp Excel. Ô chữ nhiều dòng gọi là "Trả lời
// dài" (đôi với "Trả lời ngắn"): tên kiểu Google Form là chữ của bậc tiểu học
// mà `test:goi-ten` canh; tệp Excel ghi tên ấy vẫn được nhận (KIEU_THEO_CHU).
const KIEU_CAU = [
  ['ngan', 'Trả lời ngắn'],
  ['chu', 'Trả lời dài'],
  ['chon', 'Lựa chọn'],
  ['muc', 'Thang mức độ'],
];
const TEN_KIEU = Object.fromEntries(KIEU_CAU);
const LUA_CHON_GOI_Y = ['Đã làm được', 'Đang tập', 'Cần thực hành thêm'];
const TOI_DA_NGAN = 200;
const TOI_DA_LUA_CHON = 10;
const DAI_NHAT_LUA_CHON = 60;

// Bỏ dấu, chữ thường, chỉ giữ chữ và số — để so khớp chữ người dùng gõ.
function boDau(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// LỰA CHỌN KHÔNG ĐƯỢC LÀ MỘT LỜI CHÊ BÉ (QUY TẮC 2, chủ dự án 01/12).
//
// Người soạn đặt lựa chọn tự do, và đường ngắn nhất luôn là chép lại thang của
// tờ giấy cũ — mức dưới cùng của nó là một chữ thất bại. Máy chủ chặn, màn
// soạn nhắc trước.
//
// VIẾT KHÔNG DẤU, so trên chữ đã bỏ dấu: bắt được cả khi người soạn gõ không
// dấu, và mã nguồn không phải chép lại đúng những chữ mà `test:quy-tac-2` cấm.
const CHU_CHE_KHONG_DAU = [
  'chua dat', 'khong dat', 'chua hoan thanh', 'khong hoan thanh', 'that bai',
  'thieu sot', 'tut hau', 'cham hon ban', 'khong lam duoc', 'chua lam duoc', 'yeu kem',
  // Vòng rà Đ266: thang giấy hay gặp ở mầm non.
  'chua thuc hien duoc', 'khong thuc hien duoc', 'chua tot', 'khong tot',
];
// Cả lựa chọn chỉ là một bậc xếp loại kiểu học bạ (QUY TẮC 4 — không xếp loại
// bé): so NGUYÊN NHÃN, không so một phần ("Khá tự tin" vẫn qua).
const NHAN_XEP_LOAI_KHONG_DAU = ['gioi', 'kha', 'kha gioi', 'trung binh', 'xuat sac', 'tot', 'kha tot'];
// Hai chữ đơn trùng mặt chữ với chữ thường ngày khi bỏ dấu ("yêu thích",
// "kem"). Chữ chê mang DẤU SẮC (U+0301 sau khi tách dấu); gõ không dấu thì
// không phân biệt được nên chặn luôn.
const CHU_CHE_DAU_SAC = ['yeu', 'kem'];
function laChuThatBai(s) {
  if (NHAN_XEP_LOAI_KHONG_DAU.includes(boDau(s))) return true;
  const t = ` ${boDau(s)} `;
  if (CHU_CHE_KHONG_DAU.some(c => t.includes(` ${c} `))) return true;
  return String(s == null ? '' : s).normalize('NFD').toLowerCase().split(/[^a-z\u0300-\u036f]+/)
    .some(w => {
      const goc = w.replace(/[\u0300-\u036f]/g, '');
      return CHU_CHE_DAU_SAC.includes(goc) && (w === goc || w.includes('\u0301'));
    });
}

// Danh sách lựa chọn của một câu "Lựa chọn": bỏ ô trống, rồi kiểm số lượng,
// độ dài, trùng nhau và chữ chê. Trả { luaChon } hoặc { loi }.
function lamSachLuaChon(vao, tieuDe) {
  const ds = (Array.isArray(vao) ? vao : [])
    .map(x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (ds.length < 2) return { loi: `Câu "${tieuDe}" là câu Lựa chọn — cần ít nhất 2 lựa chọn` };
  if (ds.length > TOI_DA_LUA_CHON) return { loi: `Câu "${tieuDe}" có quá ${TOI_DA_LUA_CHON} lựa chọn` };
  const dai = ds.find(x => x.length > DAI_NHAT_LUA_CHON);
  if (dai) return { loi: `Lựa chọn "${dai.slice(0, 30)}…" dài quá ${DAI_NHAT_LUA_CHON} ký tự — viết gọn lại giúp nhé` };
  const da = new Set();
  for (const x of ds) {
    if (da.has(boDau(x))) return { loi: `Câu "${tieuDe}" có hai lựa chọn trùng nhau: "${x}"` };
    da.add(boDau(x));
  }
  const che = ds.find(laChuThatBai);
  if (che) {
    return { loi: `Lựa chọn "${che}" ở câu "${tieuDe}" nghe như lời chê hay xếp loại bé — mỗi bé đi theo nhịp riêng. `
      + 'Thử chữ tả việc bé làm, ví dụ "Đã làm được", "Đang tập" hoặc "Cần thực hành thêm".' };
  }
  return { luaChon: ds };
}

function docLuaChon(s) {
  try {
    const v = JSON.parse(String(s || '[]'));
    return Array.isArray(v) ? v.map(String) : [];
  } catch (_) { return []; }
}

// Ai soạn mẫu (Đ266): ban giám hiệu và quản lý cơ sở. Mẫu là của CẢ TRƯỜNG —
// quản lý cơ sở sửa thì ba cơ sở cùng đổi. Quản trị chưa đặt chức vụ giữ như
// hôm nay (cùng nếp `duyetBaoCaoDuoc`). Văn phòng cơ sở không vào phân hệ này
// (tầng chức vụ chặn từ cửa API); chốt ở đây chặn nốt mọi chức vụ khác.
const CHUC_VU_SOAN_MAU = ['hieu-truong', 'quanly-coso'];

const TOI_DA_TEP_EXCEL = 3 * 1024 * 1024;

// Ô chữ của một bản báo cáo. 2.000 ký tự cũ không chứa nổi mục tiêu Cambridge
// một tháng điền sẵn từ kế hoạch block (dữ liệu thật ~60 câu × ~130 ký tự —
// phiếu thử K9 ngày 07/12 mất cả Maths và Let's Explore). Ô nhập ở màn soạn
// CỐ Ý không đặt maxlength: trình duyệt cắt lặng lẽ phần dán vào, còn máy
// chủ trả lỗi rõ ràng và chữ vẫn nằm nguyên trong ô cho cô rút gọn.
const TOI_DA_O = 12000;
const TOI_DA_TONG_HOP = 4000;
const TOI_DA_VIEC = 1000;
const TOI_DA_TEN = 200;
const TOI_DA_DONG_MOI_MAU = 300;
const GIOI_HAN_DANH_SACH = 200;

// Tuổi của bé tính bằng THÁNG tại một mốc ngày.
//
// Mốc là NGÀY CUỐI KỲ BÁO CÁO, không phải hôm nay: một bản báo cáo học kỳ
// soạn muộn hai tháng vẫn phải dùng mẫu đúng với lứa tuổi của bé trong kỳ ấy.
function thangTuoi(dob, moc) {
  if (!NGAY_RE.test(String(dob || '')) || !NGAY_RE.test(String(moc || ''))) return null;
  const sinh = new Date(`${dob}T00:00:00Z`);
  const den = new Date(`${moc}T00:00:00Z`);
  if (Number.isNaN(sinh.getTime()) || Number.isNaN(den.getTime()) || sinh > den) return null;
  let t = (den.getUTCFullYear() - sinh.getUTCFullYear()) * 12
    + (den.getUTCMonth() - sinh.getUTCMonth());
  if (den.getUTCDate() < sinh.getUTCDate()) t -= 1;
  return t;
}

// Chữ điền sẵn dài quá trần ô: cắt ở ranh giới dòng, dòng cuối "…" — không
// cắt giữa một câu gửi gia đình.
function catODong(chu) {
  return chu.length <= TOI_DA_O ? chu : `${chu.slice(0, TOI_DA_O - 1).replace(/\n[^\n]*$/, '')}\n…`;
}

function chuoi(v, toiDa) {
  return String(v == null ? '' : v).trim().slice(0, toiDa);
}

module.exports = (app, { db, modules }) => {
  // ---------------------------------------------------------------- tiện ích

  function layMau(id) {
    return db.first('baocaohoctap_mau', 'SELECT * FROM baocaohoctap_mau WHERE id = ?', [id]);
  }

  // Mỗi dòng kèm `luaChon` (Đ266): danh sách lựa chọn của dòng "Lựa chọn",
  // mảng rỗng với mọi loại khác.
  function dongCuaMau(mauId) {
    const ds = db.all('baocaohoctap_dong',
      'SELECT * FROM baocaohoctap_dong WHERE mauId = ? ORDER BY thuTu, rowid', [mauId]);
    const lc = new Map(db.all('baocaohoctap_dong_chon',
      `SELECT c.dongId, c.luaChon FROM baocaohoctap_dong_chon c
         JOIN baocaohoctap_dong d ON d.id = c.dongId WHERE d.mauId = ?`, [mauId]).map(r => [r.dongId, r.luaChon]));
    // Môn con của dòng (Đ281): '' = nhận mọi bài của góc như trước.
    const con = new Map(db.all('baocaohoctap_dong_con',
      `SELECT c.dongId, c.linhVucCon FROM baocaohoctap_dong_con c
         JOIN baocaohoctap_dong d ON d.id = c.dongId WHERE d.mauId = ?`, [mauId]).map(r => [r.dongId, r.linhVucCon]));
    return ds.map(d => ({
      ...d, luaChon: d.kieu === 'chon' ? docLuaChon(lc.get(d.id)) : [], linhVucCon: con.get(d.id) || '',
    }));
  }

  // Mẫu đã bị thay bằng bản mới thì kèm `thayBang` (mã bản mới).
  function thayBangCua(mauId) {
    const r = db.first('baocaohoctap_mau_thay', 'SELECT mauMoi FROM baocaohoctap_mau_thay WHERE mauCu = ?', [mauId]);
    return r ? r.mauMoi : null;
  }

  // Bản mới nhất của một mẫu: đi theo chuỗi "lưu thành bản mới" tới cuối.
  // Bản báo cáo viết theo bản cũ vẫn là bản "của mẫu này" khi cô chọn bản mới
  // ở Sổ của nhóm. Trần 50 bước để dữ liệu hỏng (vòng lặp) không treo máy chủ.
  function mauMoiNhat(mauId) {
    let id = mauId;
    for (let i = 0; i < 50; i++) {
      const moi = thayBangCua(id);
      if (!moi || moi === mauId) break;
      id = moi;
    }
    return id;
  }

  function goiMau(m, thayBang) {
    return m && {
      ...m, active: !!m.active, loaiTen: (LOAI.find(l => l[0] === m.loai) || [])[1] || m.loai,
      thayBang: thayBang === undefined ? thayBangCua(m.id) : thayBang,
    };
  }

  function soanMauDuoc(user) {
    if (!user || user.role !== 'admin') return false;
    const cv = db.chucVu(user);
    return cv === null || CHUC_VU_SOAN_MAU.includes(cv);
  }
  function chiNguoiSoanMau(req, res, next) {
    if (soanMauDuoc(req.user)) return next();
    return res.status(403).json({ error: 'Soạn mẫu báo cáo là việc của ban giám hiệu hoặc quản lý cơ sở' });
  }

  // Bảng chiều cao / cân nặng, lấy từ phân hệ Sức khoẻ.
  //
  // Mẫu của nhà trường in bảng này ở trang Hồ sơ. Nó KHÔNG được lưu lại trong
  // bảng của phân hệ báo cáo: sổ sức khoẻ là nơi duy nhất giữ số đo, chép sang
  // đây là tạo ra một bản thứ hai để rồi hai bản nói khác nhau.
  //
  // Không tính BMI. Mẫu giấy có cột đó, nhưng BMI của trẻ dưới 6 tuổi chỉ đọc
  // được khi đặt cạnh biểu đồ tăng trưởng theo tuổi và giới; in trơ một con số
  // ra màn hình gia đình là mời người đọc tự so con mình với một cái chuẩn
  // tưởng tượng. Số đo thật thì giữ nguyên, đủ để y tế trường theo dõi.
  function soDo(studentId, tuNgay, denNgay) {
    // BƯỚC HAY QUÊN NHẤT — và tôi vừa quên nó lần thứ tư.
    //
    // `health` là bảng của phân hệ Sức khoẻ. Trường tắt phân hệ đó mà đây vẫn
    // đọc bảng của nó là một đường vòng qua chốt chặn: tắt một phân hệ phải
    // chặn được cả dữ liệu, không chỉ giấu biểu tượng. Bộ canh
    // `test:phan-he-doc-cheo` bắt được ngay ở lần chạy đầu.
    //
    // Tắt thì trả về mảng RỖNG chứ không báo lỗi: thiếu bảng số đo không làm
    // hỏng bản báo cáo, phần còn lại vẫn đọc được bình thường.
    if (!modules.dangBat('yte')) return [];

    // SỐ ĐO ĐÃ THU HỒI THÌ KHÔNG ĐƯỢC IN VÀO BẢN GỬI GIA ĐÌNH.
    //
    // Hộp thoại thu hồi ở màn Sức khoẻ tự nêu tên đúng tình huống này: "Dùng
    // khi ghi nhầm sang bé khác". Y tế gõ nhầm số của bé khác, phát hiện, thu
    // hồi — hồ sơ sức khoẻ sạch, nhưng bản báo cáo tháng gửi gia đình vẫn in
    // con số sai cạnh tên con họ, ở đúng thứ gia đình đọc kỹ nhất và giữ lại.
    //
    // Đây là chỗ thứ hai cùng hình dạng trong một đợt soát (chỗ kia là màn
    // "Năm học trước"): một bảng thu hồi được, đọc từ NGOÀI tệp route gốc của
    // nó, và quên mất điều kiện lọc.
    return db.all('health',
      `SELECT date, height, weight FROM health
        WHERE studentId = ? AND (height IS NOT NULL OR weight IS NOT NULL)
          AND date <= ? AND ${st.dieuKienConHien('health', 'id')}
        ORDER BY date DESC LIMIT 24`,
      [studentId, denNgay])
      .reverse()
      .map(h => ({ ngay: h.date, chieuCao: h.height, canNang: h.weight }));
  }

  function tenNguoi(userId) {
    const u = userId ? db.findUser(userId) : null;
    return u ? `${u.title} ${u.name}` : '';
  }

  // ------------------------------------------------------------ DUYỆT

  function duyetCua(banId) {
    return db.first('baocaohoctap_duyet', 'SELECT * FROM baocaohoctap_duyet WHERE banId = ?', [banId]) || null;
  }

  // GIA ĐÌNH THẤY KHI NÀO — một chỗ quyết, mọi đường đọc hỏi chỗ này.
  //
  // Bản 'da-gui' + đã duyệt + tới ngày công bố. Bản 'da-gui' mà KHÔNG có dòng
  // duyệt là bản gửi trước khi có quy trình duyệt — gia đình đã đọc rồi, giữ
  // nguyên (Nguyên tắc số 1: dữ liệu cũ không đổi nghĩa).
  function giaDinhThay(ban, duyet = duyetCua(ban.id)) {
    if (ban.trangThai !== 'da-gui') return false;
    if (!duyet) return true;
    return duyet.trangThai === 'da-duyet' && !!duyet.ngayCongBo && duyet.ngayCongBo <= ngay.homNay();
  }

  // Một chữ cho màn hình, thay vì bắt màn hình tự ghép hai bảng.
  //   nhap · tra-lai · cho-duyet · cho-ngay (đã duyệt, chưa tới ngày) · da-cong-bo
  function buocCua(ban, duyet = duyetCua(ban.id)) {
    if (ban.trangThai !== 'da-gui') return duyet && duyet.trangThai === 'tu-choi' ? 'tra-lai' : 'nhap';
    if (!duyet) return 'da-cong-bo';
    if (duyet.trangThai !== 'da-duyet') return 'cho-duyet';
    return giaDinhThay(ban, duyet) ? 'da-cong-bo' : 'cho-ngay';
  }

  // BÁO CÁO THÁNG LÀ BÁO CÁO CỦA MỘT THÁNG (lỗi baocao-xuat-2, review 17/12).
  //
  // Kỳ mặc định ở sổ nhóm là "ngày 1 tới hôm nay", nên mỗi ngày cô mở sổ là
  // một kỳ khác. Tra bản tháng theo đúng (từ ngày, đến ngày) thì ngày 20/12 sổ
  // không thấy bản cô soạn ngày 17/12, và bấm Soạn là đẻ bản thứ hai trống trơn.
  // Nên bản tháng thuộc kỳ khi THÁNG của ngày cuối kỳ trùng nhau — cùng cách
  // `dienSanTuKeHoach` chọn kế hoạch tháng. Loại khác vẫn tra đúng kỳ.
  function cungKy(loai, tuNgay, denNgay) {
    if (loai === 'thang') return { sql: 'substr(b.denNgay, 1, 7) = ?', thamSo: [denNgay.slice(0, 7)] };
    return { sql: 'b.tuNgay = ? AND b.denNgay = ?', thamSo: [tuNgay, denNgay] };
  }

  // Trạng thái một bản cho các sổ của cô (sổ theo kỳ, sổ Cambridge theo block).
  function trangThaiBan(x) {
    if (x) baoNeuToiNgay(x);   // tới ngày công bố thì báo gia đình (lười)
    const d = x ? duyetCua(x.id) : null;
    return {
      banId: x ? x.id : null,
      trangThai: x ? x.trangThai : null,
      daGui: !!x && x.trangThai === 'da-gui',
      buoc: x ? buocCua(x, d) : null,
      ngayCongBo: d ? d.ngayCongBo : '',
      yKien: d && d.trangThai === 'tu-choi' ? d.yKien : '',
    };
  }

  function goiDuyet(duyet) {
    if (!duyet) return null;
    return {
      ...duyet,
      nguoiGuiTen: tenNguoi(duyet.nguoiGui),
      nguoiDuyetTen: tenNguoi(duyet.nguoiDuyet),
    };
  }

  // BÁO GIA ĐÌNH ĐÚNG MỘT LẦN, KHI TỚI NGÀY CÔNG BỐ.
  //
  // Từ Đ154 chỗ phát hiện "tới ngày" CHÍNH là đồng hồ định giờ ở cuối tệp
  // này: cứ 15 phút quét một lượt, không cần ai mở màn nào. Trước đó việc báo
  // là LƯỜI — tin chỉ đi khi có người tình cờ mở một trong bốn màn có gọi hàm
  // này, nên không ai mở thì gia đình không bao giờ được báo, mà chính gia
  // đình mở thì tin đẩy tới đúng lúc họ đang nhìn vào bản báo cáo.
  //
  // Bốn lời gọi lười cũ GIỮ NGUYÊN, có chủ ý: chúng là lưới hứng cho lúc đồng
  // hồ bị tắt (`HEN_GIO_PHUT=0`) hay máy chủ vừa khởi động lại giữa chừng.
  // `daBaoLuc` chặn gửi lặp nên gọi bao nhiêu lần cũng chỉ gửi một tin;
  // `tbb.gui` không bao giờ ném lỗi.
  function baoNeuToiNgay(ban) {
    const d = duyetCua(ban.id);
    if (!d || d.daBaoLuc || !giaDinhThay(ban, d)) return false;
    const be = db.findStudent(ban.studentId);
    const mau = layMau(ban.mauId);
    const dm = (s) => `${String(s).slice(8, 10)}/${String(s).slice(5, 7)}`;
    db.update('baocaohoctap_duyet', ban.id, { daBaoLuc: new Date().toISOString() }, 'banId');
    tbb.gui({
      studentId: ban.studentId, loai: 'bao-cao', nguoiTao: d.nguoiDuyet || d.nguoiGui || null,
      tieuDe: `Báo cáo học tập của ${be ? be.name : 'con'} đã có`,
      noiDung: `${mau ? mau.ten : 'Báo cáo'} kỳ ${dm(ban.tuNgay)} – ${dm(ban.denNgay)}. Bấm để đọc.`,
      // Mã bé trong địa chỉ (Đ262b): nhà hai con mở đúng báo cáo của bé ấy.
      hash: `#/baocaohoctap/be/${ban.studentId}`,
    });
    return true;
  }

  // Báo người của nhà trường, không phải gia đình. Bọc lại đúng một chỗ để
  // hai điều luôn đúng: phân hệ đang TẮT thì không gửi gì, và một lỗi ở đường
  // đẩy không bao giờ làm hỏng lượt gửi báo cáo của cô.
  //
  // Từ Đ260c đi qua chuông của quản lý (lib/thong-bao-nv.js): vẫn đúng những
  // người `baoNT.quanLyCuaBe` chọn, vẫn đẩy về điện thoại như trước.
  function baoNhaTruong(studentId, goi) {
    try {
      if (!modules.dangBat('baocaohoctap')) return 0;
      return tbnv.gui({ ...goi, toi: { quanLyCuaBe: studentId }, studentId });
    } catch (_) { return 0; }
  }

  // Báo cô đã gửi bản: được duyệt, hay được gửi lại kèm ý kiến (Đ260c). Người
  // duyệt cũng là người gửi (quản lý tự viết) thì không tự báo mình.
  function baoCo(d, ban, nguoiDuyet, quyet, yKien) {
    try {
      if (!d || !d.nguoiGui || d.nguoiGui === nguoiDuyet.id || !modules.dangBat('baocaohoctap')) return;
      const be = db.findStudent(ban.studentId);
      const ten = be ? be.name : 'bé';
      tbnv.gui(quyet === 'tu-choi'
        ? { toi: { userIds: [d.nguoiGui] }, studentId: ban.studentId, loai: 'bao-cao-tra-lai', nguoiTao: nguoiDuyet.id,
          tieuDe: `Báo cáo học tập của bé ${ten} được gửi lại để sửa`, noiDung: yKien, hash: '#/baocaohoctap' }
        : { toi: { userIds: [d.nguoiGui] }, studentId: ban.studentId, loai: 'bao-cao-duyet', nguoiTao: nguoiDuyet.id,
          tieuDe: `Báo cáo học tập của bé ${ten} đã được duyệt`, hash: '#/baocaohoctap' });
    } catch (_) { /* chuông là việc phụ */ }
  }

  // Bản gia đình đang đọc vừa bị thu về nháp: báo cô soạn bản và người đã
  // duyệt, để bản không nằm im ở nháp mà không ai hay. Không tự báo mình.
  function baoThuHoi(ban, d, nguoiThu) {
    try {
      if (!modules.dangBat('baocaohoctap')) return;
      const be = db.findStudent(ban.studentId);
      const mau = layMau(ban.mauId);
      tbnv.gui({
        toi: { userIds: [ban.soanBoi, d && d.nguoiGui, d && d.nguoiDuyet] },
        tru: nguoiThu.id, studentId: ban.studentId, loai: 'bao-cao-tra-lai', nguoiTao: nguoiThu.id,
        tieuDe: `Báo cáo học tập của ${be ? `bé ${be.name}` : 'một bé'} đã được thu về nháp`,
        noiDung: `${tenNguoi(nguoiThu.id) || 'Nhà trường'} vừa thu ${mau ? mau.ten : 'báo cáo'} về nháp. `
          + 'Gia đình tạm không thấy bản này cho tới khi bản được gửi và duyệt lại.',
        hash: '#/baocaohoctap',
      });
    } catch (_) { /* chuông là việc phụ */ }
  }

  // ------------------------------------------------------------ KHOÁ Ô

  function khoaCua(oId) {
    return db.first('baocaohoctap_o_khoa', 'SELECT * FROM baocaohoctap_o_khoa WHERE oId = ?', [oId]) || null;
  }
  function dangKhoa(khoa) { return !!khoa && !khoa.moKhoaLuc; }

  function banDayDu(ban, { choGiaDinh = false } = {}) {
    if (!ban) return null;
    const mau = layMau(ban.mauId);
    const dong = mau ? dongCuaMau(mau.id) : [];
    const o = new Map();
    for (const x of db.all('baocaohoctap_o', 'SELECT * FROM baocaohoctap_o WHERE banId = ?', [ban.id])) {
      o.set(x.dongId, x);
    }
    const be = db.findStudent(ban.studentId);
    const lop = db.findClass(ban.classId);
    const coSo = ban.campusId ? db.findCampus(ban.campusId) : null;
    const duyet = duyetCua(ban.id);
    const bb = banBlockCua(ban.id);
    return {
      buoc: buocCua(ban, duyet),
      giaDinhThay: giaDinhThay(ban, duyet),
      // Gia đình không cần biết ai gửi ai duyệt lúc nào; chỉ cần biết ngày.
      duyet: choGiaDinh ? (duyet ? { ngayCongBo: duyet.ngayCongBo } : null) : goiDuyet(duyet),
      id: ban.id,
      mauId: ban.mauId,
      mau: goiMau(mau),
      studentId: ban.studentId,
      hoTen: be ? be.name : '',
      maBe: be ? be.code : '',
      avatar: be ? be.avatar : '',
      nhomLop: lop ? lop.name : '',
      coSo: coSo ? coSo.name : '',
      tuNgay: ban.tuNgay,
      denNgay: ban.denNgay,
      trangThai: ban.trangThai,
      daGui: ban.trangThai === 'da-gui',
      tongHop: ban.tongHop,
      oLopLamGi: ban.oLopLamGi,
      oNhaChoiGi: ban.oNhaChoiGi,
      coKy: ban.coKy,
      guiLuc: ban.guiLuc,
      capNhatLuc: ban.capNhatLuc,
      soDo: soDo(ban.studentId, ban.tuNgay, ban.denNgay),
      // Báo cáo Cambridge theo block (Đ281): block nào và mục tiêu kèm mức. Bản
      // theo kỳ ngày thì cả hai là null.
      block: bb ? { soBlock: bb.soBlock, ...(choGiaDinh ? {} : { chupLuc: bb.chupLuc }) } : null,
      camMuc: bb ? camMucCua(ban.id) : null,
      // Dòng nào chưa điền thì `chu` rỗng và `muc` rỗng — màn hình đọc chỗ đó
      // là "chưa có gì", không phải "thiếu".
      dong: dong.map(d => {
        const x = o.get(d.id);
        // Khoá ô chỉ là chuyện giữa các cô — gia đình không thấy ai ghi ô nào.
        const khoa = x && !choGiaDinh ? khoaCua(x.id) : null;
        return {
          id: d.id, nhom: d.nhom, nhomEn: d.nhomEn,
          tieuDe: d.tieuDe, tieuDeEn: d.tieuDeEn,
          kieu: d.kieu, gocLinhVuc: d.gocLinhVuc, luaChon: d.luaChon,
          // Dòng này thuộc chương trình nào (Đ195, việc 19) — thêm một khoá
          // bên cạnh, `gocLinhVuc` giữ nguyên nên bản app cũ không đổi gì.
          chuongTrinh: chuongTrinhCuaGoc(d.gocLinhVuc),
          chu: x ? x.chu : '', muc: x ? x.muc : '',
          ...(choGiaDinh ? {} : {
            oId: x ? x.id : null,
            khoa: khoa ? { coGhi: khoa.coGhi, coGhiTen: tenNguoi(khoa.coGhi), dangKhoa: dangKhoa(khoa) } : null,
          }),
        };
      }),
      // BA TAB CHƯƠNG TRÌNH (Đ195, việc 19) — kèm số dòng của từng tab, để màn
      // hình không phải tự kể tên ba nhóm ra lần nữa.
      //
      // Khai cho MỌI loại báo cáo, không riêng bản 6 tháng: báo cáo tháng cũng
      // có dòng khai góc, và một danh sách tab chỉ xuất hiện ở một loại là thứ
      // người sau sẽ đọc nhầm thành "loại kia không có chương trình".
      chuongTrinhTab: NHOM_CHUONG_TRINH.map(([ma, ten, ct]) => ({
        ma, ten, chuongTrinh: ct,
        soDong: dong.filter(d => chuongTrinhCuaGoc(d.gocLinhVuc) === ma).length,
      })),
      // Gia đình không cần biết bản này do ai soạn dở lúc nào; cô thì cần.
      soanBoi: choGiaDinh ? undefined : ban.soanBoi,
    };
  }

  // Cô có được đụng vào bản này không.
  //
  // Đi qua `canAccessStudent` chứ không tự so `classId`: bé chuyển nhóm giữa
  // năm thì `ban.classId` là nhóm CŨ, và cô nhóm cũ không còn quyền gì với bé.
  function coQuyenSoan(user, ban) {
    return !!ban && db.canAccessStudent(user, ban.studentId);
  }

  // ĐÚNG LOẠI BÁO CÁO CỦA CHƯƠNG TRÌNH MÌNH (Đ281, mục 8). Vai cô tính ở nhóm
  // HIỆN TẠI của bé — cùng nhóm mà `canAccessStudent` cho cô vào.
  function soanDuocLoai(user, classId, loai) {
    const ct = CT_CUA_LOAI[loai] || null;
    return !ct || nhomCo.ctSoanDuoc(db, user, classId).includes(ct);
  }
  // Trả true (và đã trả lời 403) khi bị chặn.
  function chanNeuSaiChuongTrinh(res, user, studentId, mau) {
    const be = db.findStudent(studentId);
    if (!mau || soanDuocLoai(user, be ? be.classId : null, mau.loai)) return false;
    const ct = CT_CUA_LOAI[mau.loai];
    const tenLoai = (LOAI.find(l => l[0] === mau.loai) || [])[1] || 'Báo cáo này';
    res.status(403).json({
      error: `${tenLoai} do ${(nhomCo.TEN_NHOM[ct] || 'cô phụ trách nhóm').toLowerCase()} soạn. `
        + 'Cô chọn đúng loại báo cáo của chương trình mình giúp nhé.',
    });
    return true;
  }

  // AI THU HỒI ĐƯỢC MỘT BẢN (chủ dự án 17/12). Thu hồi kéo bản đã công bố khỏi
  // tay gia đình, nên cô chỉ thu hồi loại mình soạn được — trước đây cô nước
  // ngoài kéo được báo cáo tháng về nháp rồi không gửi lại được (403), bản kẹt.
  // Quản trị thu hồi mọi bản. Hai ngoại lệ giữ Đ281: nhóm CHƯA có cô nào giữ
  // chương trình của loại ấy thì cô trong nhóm thu hồi như cũ; cô đã soạn hay
  // đã gửi chính bản này vẫn thu về được dù sau đó nhóm mới khai cô của chương
  // trình ấy.
  function thuHoiDuoc(user, ban) {
    if (!coQuyenSoan(user, ban)) return false;
    if (user.role === 'admin') return true;
    const mau = layMau(ban.mauId);
    const ct = mau ? CT_CUA_LOAI[mau.loai] || null : null;
    if (!ct) return true;
    const be = db.findStudent(ban.studentId);
    const classId = be ? be.classId : null;
    if (soanDuocLoai(user, classId, mau.loai)) return true;
    const d = duyetCua(ban.id);
    if (ban.soanBoi === user.id || (d && d.nguoiGui === user.id)) return true;
    return !db.teachersOfClass(classId).some(t => nhomCo.nhomCua(db, classId, t.id) === ct);
  }

  // ------------------------------------------------------------------- MẪU

  // Danh sách mẫu. Cô cần đọc để soạn, nên không giới hạn ở vai quản trị.
  //
  // Kèm bốn loại câu hỏi, lựa chọn gợi ý và tên các góc kế hoạch (Đ266) để
  // màn soạn mẫu không phải tự kể lại lần nữa.
  app.get('/api/baocaohoctap/mau', (req, res) => {
    const loai = String(req.query.loai || '');
    const dk = [];
    const th = [];
    if (loai) {
      if (!MA_LOAI.includes(loai)) return res.status(400).json({ error: 'Loại báo cáo không hợp lệ' });
      dk.push('loai = ?'); th.push(loai);
    }
    if (String(req.query.tatCa || '') !== '1') dk.push('active = 1');
    const where = dk.length ? `WHERE ${dk.join(' AND ')}` : '';
    const ds = db.all('baocaohoctap_mau',
      `SELECT * FROM baocaohoctap_mau ${where} ORDER BY loai, tuThang, ten LIMIT ${GIOI_HAN_DANH_SACH}`, th);
    const thay = new Map(db.all('baocaohoctap_mau_thay', 'SELECT mauCu, mauMoi FROM baocaohoctap_mau_thay')
      .map(r => [r.mauCu, r.mauMoi]));
    res.json({
      loai: LOAI.map(([ma, ten]) => ({ ma, ten })),
      muc: ndg.choManHinh(db),
      mau: ds.map(m => goiMau(m, thay.get(m.id) || null)),
      kieuCau: KIEU_CAU.map(([ma, ten]) => ({ ma, ten })),
      luaChonGoiY: LUA_CHON_GOI_Y,
      goc: Object.entries(TEN_GOC).map(([ma, ten]) => ({ ma, ten })),
      mon: Object.entries(MON_CUA_GOC).flatMap(([goc, ds]) => ds.map(([ma, ten]) => ({ ma, ten, goc }))),
    });
  });

  app.get('/api/baocaohoctap/mau/:id', (req, res) => {
    const m = layMau(req.params.id);
    if (!m) return res.status(404).json({ error: 'Không tìm thấy mẫu báo cáo này' });
    res.json({ mau: { ...goiMau(m), soBan: soBanDung(m.id) }, dong: dongCuaMau(m.id) });
  });

  function soBanDung(mauId) {
    return db.count('SELECT COUNT(*) AS n FROM baocaohoctap_ban WHERE mauId = ?', [mauId]);
  }

  // "Danh sách câu hỏi" của một mẫu, để biết lượt sửa có đổi câu hỏi không.
  // Góc kế hoạch và chữ tiếng Anh KHÔNG tính: chúng không đổi điều cô đã trả
  // lời, nên sửa tại chỗ như trước.
  const chuKyCauHoi = (ds) => JSON.stringify(ds.map(d => [
    String(d.nhom || ''), d.tieuDe, d.kieu, d.kieu === 'chon' ? (d.luaChon || []) : [],
  ]));

  // Ghi danh sách dòng của một mẫu.
  //
  // `giuMa`: GIỮ NGUYÊN `id` CỦA DÒNG CÒN NHẬN RA ĐƯỢC. Mọi Ô đã điền của mọi
  // bản báo cáo — kể cả bản ĐÃ GỬI GIA ĐÌNH — trỏ vào dòng mẫu theo `dongId`
  // (bảng baocaohoctap_o). Bản cũ xoá-tạo lại TOÀN BỘ dòng với id mới, nên chỉ
  // cần văn phòng sửa một chữ trong mẫu là mọi bản đã soạn hiện ra trắng trơn:
  // ô vẫn nằm trong bảng nhưng trỏ vào những id không còn tồn tại. Nhận lại
  // dòng cũ theo TIÊU ĐỀ (mỗi dòng cũ chỉ được nhận một lần); dòng đổi hẳn tiêu
  // đề là một tiêu chí khác — nhận id mới.
  //
  // Ô TIẾNG ANH (nhomEn, tieuDeEn) chỉ bị thay khi lượt gửi CÓ mang giá trị:
  // hộp thoại sửa mẫu không chở hai cột này, nên "không gửi" nghĩa là "không
  // đụng tới" — cùng luật với luuHoSoBe. Trước bản vá, mỗi lần bấm Lưu mẫu là
  // hai cột tiếng Anh của MỌI dòng bị xoá trắng vĩnh viễn. Bản mới (Đ266) cũng
  // mang theo chữ tiếng Anh của dòng cũ cùng tên.
  function ghiDong(mauId, sach, cuDong, giuMa) {
    const daNhan = new Set();
    const timDongCu = (d) => {
      // So CẢ NHÓM lẫn tiêu đề: hai mẫu sẵn có đều mang hai dòng cùng tên
      // "Lưu ý" ở hai nhóm khác nhau. Chỉ so tiêu đề thì xoá / kéo một nhóm
      // là dòng "Lưu ý" của nhóm kia nhận nhầm id — mọi ô đã điền của bản
      // báo cáo đã gửi chạy sang tiêu chí khác, lặng lẽ.
      const i = cuDong.findIndex((o, k) => !daNhan.has(k)
        && o.tieuDe === d.tieuDe && String(o.nhom || '') === String(d.nhom || ''));
      if (i === -1) return null;
      daNhan.add(i);
      return cuDong[i];
    };
    if (giuMa) {
      db.run(`DELETE FROM baocaohoctap_dong_chon
               WHERE dongId IN (SELECT id FROM baocaohoctap_dong WHERE mauId = ?)`, [mauId]);
      db.run(`DELETE FROM baocaohoctap_dong_con
               WHERE dongId IN (SELECT id FROM baocaohoctap_dong WHERE mauId = ?)`, [mauId]);
      db.run('DELETE FROM baocaohoctap_dong WHERE mauId = ?', [mauId]);
    }
    sach.forEach((d, i) => {
      const dongCu = timDongCu(d);
      const { luaChon, linhVucCon, ...cot } = d;
      // Môn con: lượt gửi không mang (tệp Excel) thì giữ của dòng cũ cùng tên —
      // cùng luật hai ô tiếng Anh. Góc đổi thì môn cũ không còn hợp, bỏ đi.
      const mon = linhVucCon !== undefined ? linhVucCon : (dongCu ? dongCu.linhVucCon || '' : '');
      const id = giuMa && dongCu ? dongCu.id : db.nextId('bcd');
      db.insert('baocaohoctap_dong', {
        id, mauId, ...cot,
        nhomEn: cot.nhomEn || (dongCu ? dongCu.nhomEn : ''),
        tieuDeEn: cot.tieuDeEn || (dongCu ? dongCu.tieuDeEn : ''),
        thuTu: i,
      });
      if (cot.kieu === 'chon') db.insert('baocaohoctap_dong_chon', { dongId: id, luaChon: JSON.stringify(luaChon) });
      if (mon && GOC_CUA_MON[mon] === cot.gocLinhVuc) db.insert('baocaohoctap_dong_con', { dongId: id, linhVucCon: mon });
    });
  }

  // Tạo hoặc sửa mẫu — việc của nhà trường, không phải của cô đứng lớp.
  //
  // Gửi cả mẫu lẫn danh sách dòng trong MỘT lượt: sửa mẫu là việc ngồi soạn
  // một lượt cho xong, không phải thêm từng dòng một qua từng lượt bấm.
  //
  // Trả { status, body } để hai đường (soạn trên màn hình, nạp Excel) dùng chung.
  function ghiMau(user, b, cu) {
    const loi = (error) => ({ status: 400, body: { error } });
    const loai = String(b.loai || (cu && cu.loai) || '');
    if (!MA_LOAI.includes(loai)) return loi('Loại báo cáo không hợp lệ');
    const ten = b.ten === undefined && cu ? cu.ten : chuoi(b.ten, TOI_DA_TEN);
    if (!ten) return loi('Mẫu báo cáo cần có tên');
    // SỬA MỘT Ô THÌ CHỈ ĐỔI Ô ẤY.
    //
    // Bản đầu bắt mọi lượt PUT phải gửi lại đủ lứa tuổi, nên sửa mỗi tên mẫu
    // là bị từ chối — và bài canh [1] bắt được ngay. Thiếu ô nào thì giữ ô cũ.
    const tuThang = b.tuThang === undefined && cu ? cu.tuThang : Number(b.tuThang);
    const denThang = b.denThang === undefined && cu ? cu.denThang : Number(b.denThang);
    if (!Number.isInteger(tuThang) || !Number.isInteger(denThang)
      || tuThang < 0 || denThang > 240 || tuThang >= denThang) {
      return loi('Lứa tuổi của mẫu chưa hợp lệ (tính bằng tháng, từ nhỏ tới lớn)');
    }

    const dongVao = Array.isArray(b.dong) ? b.dong : null;
    if (dongVao && dongVao.length > TOI_DA_DONG_MOI_MAU) return loi(`Một mẫu tối đa ${TOI_DA_DONG_MOI_MAU} dòng`);
    const sach = [];
    for (const d of (dongVao || [])) {
      const tieuDe = chuoi(d && d.tieuDe, TOI_DA_TEN);
      if (!tieuDe) continue;
      const kieu = KIEU_DONG.includes(String(d.kieu || '')) ? String(d.kieu) : 'chu';
      let luaChon = [];
      if (kieu === 'chon') {
        const lc = lamSachLuaChon(d.luaChon, tieuDe);
        if (lc.loi) return loi(lc.loi);
        luaChon = lc.luaChon;
      }
      const gocLinhVuc = chuoi(d.gocLinhVuc, 60);
      let linhVucCon;
      if (d.linhVucCon !== undefined && d.linhVucCon !== null) {
        linhVucCon = chuoi(d.linhVucCon, 40);
        if (linhVucCon && !GOC_CUA_MON[linhVucCon]) return loi(`Môn của câu "${tieuDe}" chưa hợp lệ`);
        if (GOC_CUA_MON[linhVucCon] !== gocLinhVuc) linhVucCon = '';
      }
      sach.push({
        nhom: chuoi(d.nhom, TOI_DA_TEN), nhomEn: chuoi(d.nhomEn, TOI_DA_TEN),
        tieuDe, tieuDeEn: chuoi(d.tieuDeEn, TOI_DA_TEN),
        kieu, gocLinhVuc, luaChon, linhVucCon,
      });
    }

    // SỬA MẪU ĐÃ CÓ BÁO CÁO DÙNG → LƯU THÀNH BẢN MỚI (Đ266, chủ dự án 01/12).
    //
    // Báo cáo chỉ nhớ `mauId`. Đổi câu hỏi tại chỗ thì mọi bản đã viết, kể cả
    // bản gia đình đang giữ, hiện theo câu hỏi mới. Chỉ khi DANH SÁCH CÂU HỎI
    // đổi; đổi tên, tuổi, bật-tắt thì vẫn sửa tại chỗ. Mẫu chưa ai dùng thì
    // sửa thẳng như trước.
    const cuDong = cu ? dongCuaMau(cu.id) : [];
    const banMoi = !!cu && !!dongVao && chuKyCauHoi(cuDong) !== chuKyCauHoi(sach) && soBanDung(cu.id) > 0;
    if (banMoi && thayBangCua(cu.id)) {
      return loi('Mẫu này đã có bản mới. Sửa câu hỏi ở bản mới giúp nhé — bản này giữ nguyên cho các báo cáo đã viết.');
    }

    const luc = ngay.bayGio();
    const id = cu && !banMoi ? cu.id : db.nextId('bcm');
    db.tx(() => {
      if (cu && !banMoi) {
        db.update('baocaohoctap_mau', id, {
          loai, ten, tuThang, denThang,
          active: b.active === undefined ? cu.active : (b.active ? 1 : 0),
          capNhatLuc: luc,
        });
      } else {
        db.insert('baocaohoctap_mau', {
          id, loai, ten, tuThang, denThang,
          active: b.active === false ? 0 : 1, taoLuc: luc, capNhatLuc: luc,
        });
      }
      if (banMoi) {
        db.update('baocaohoctap_mau', cu.id, { active: 0, capNhatLuc: luc });
        db.upsert('baocaohoctap_mau_thay', { mauCu: cu.id, mauMoi: id, luc }, ['mauCu']);
      }
      // Chỉ thay danh sách dòng khi lượt gửi CÓ mang danh sách lên. Sửa mỗi
      // tên mẫu mà cũng xoá sạch dòng thì một lần bấm nhầm là mất cả mẫu.
      if (dongVao) ghiDong(id, sach, cuDong, !banMoi);
    });
    // Việc chạy một lần lúc khởi động (user.id null) không ghi nhật ký thao
    // tác: nhật ký phải biết ai làm (bài co-so-quan-tri [8]); dấu vết của các
    // việc ấy nằm ở `baocaohoctap_dot_nap` (mã đợt + giờ chạy).
    if (user.id == null) { /* việc của hệ thống */ }
    else if (banMoi) db.audit(user.id, 'baocaohoctap-mau-ban-moi', id, { mauCu: cu.id, ten, soDong: sach.length });
    else db.audit(user.id, cu ? 'baocaohoctap-sua-mau' : 'baocaohoctap-tao-mau', id, { loai, ten, soDong: dongVao ? sach.length : undefined });
    const m = layMau(id);
    return { status: 200, body: { ok: true, mau: goiMau(m), dong: dongCuaMau(id), ...(banMoi ? { banMoi: true, mauCu: cu.id } : {}) } };
  }

  const traVe = (res, kq) => res.status(kq.status).json(kq.body);

  // MẪU BÁO CÁO THÁNG 3–6 BỎ DÒNG CAMBRIDGE (Đ281, chủ dự án chốt 09/12) — chạy
  // MỘT lần lúc khởi động. Báo cáo tháng lứa 3–6 chỉ còn Tiếng Việt ở lĩnh vực
  // ngôn ngữ; Cambridge có báo cáo riêng theo block. Đi qua đúng `ghiMau`: mẫu
  // đã có báo cáo dùng thì thành BẢN MỚI, bản cũ giữ nguyên cho các báo cáo đã
  // viết (kể cả bản gia đình đang đọc); mẫu chưa ai dùng thì sửa tại chỗ.
  const DOT_MAU_36 = 'd281-mau-thang-3-6-bo-cambridge';
  function boCambridgeKhoiMauThang36() {
    const da = db.first('baocaohoctap_dot_nap', 'SELECT dot FROM baocaohoctap_dot_nap WHERE dot = ?', [DOT_MAU_36]);
    if (da) return;
    db.tx(() => {
      const ds = db.all('baocaohoctap_mau',
        `SELECT * FROM baocaohoctap_mau WHERE loai = 'thang' AND active = 1 AND tuThang >= 36
            AND id NOT IN (SELECT mauCu FROM baocaohoctap_mau_thay) ORDER BY rowid`);
      for (const m of ds) {
        const dong = dongCuaMau(m.id);
        if (!dong.some(d => d.gocLinhVuc === 'cambridge')) continue;
        const moi = dong.filter(d => d.gocLinhVuc !== 'cambridge').map(d => ({
          ...d,
          linhVucCon: d.linhVucCon || (d.gocLinhVuc === 'tieng-viet' ? 'ngon-ngu-viet' : ''),
        }));
        const kq = ghiMau({ id: null }, { dong: moi }, m);
        if (kq.status !== 200) throw new Error(kq.body.error);
      }
      db.insert('baocaohoctap_dot_nap', { dot: DOT_MAU_36, luc: ngay.bayGio() });
    });
  }
  try {
    boCambridgeKhoiMauThang36();
  } catch (err) {
    // Không làm hỏng việc nạp phân hệ: mẫu cũ còn nguyên, lần khởi động sau thử lại.
    console.error('[baocaohoctap] chưa tạo được bản mới của mẫu báo cáo tháng 3–6:', err && err.message);
  }

  // MẪU CỦA HAI LOẠI BÁO CÁO MỚI (Đ281, phản hồi 09/12 mục 8) — chạy MỘT lần lúc
  // khởi động: trường chưa có mẫu "thể chất" hay "Cambridge" nào thì tạo một mẫu
  // khởi đầu, để cô thể chất / cô nước ngoài mở báo cáo được ngay mà văn phòng
  // không phải tự dựng. Đã có mẫu loại ấy (kể cả mẫu tắt) thì không đụng tới.
  const DOT_MAU_LOAI_MOI = 'd281-mau-the-chat-va-cambridge-block';
  const IV_TC = ['IV. GIÁO DỤC THỂ CHẤT', 'PHYSICAL EDUCATION'];
  const MAU_LOAI_MOI = [
    { loai: 'thechat', ten: 'Báo cáo thể chất tháng', tuThang: 0, denThang: 72, dong: [
      { nhom: IV_TC[0], nhomEn: IV_TC[1], tieuDe: 'Bài học thể chất trong tháng', tieuDeEn: 'P.E lessons this month', kieu: 'chu', gocLinhVuc: 'the-chat' },
      { nhom: IV_TC[0], nhomEn: IV_TC[1], tieuDe: 'Nhận xét chung', tieuDeEn: 'General comment', kieu: 'chu' },
    ] },
    { loai: 'cambridge', ten: 'Báo cáo Cambridge theo block', tuThang: 36, denThang: 72, dong: [
      { nhom: 'CAMBRIDGE', nhomEn: 'CAMBRIDGE', tieuDe: 'Nhận xét chung', tieuDeEn: 'General comment', kieu: 'chu' },
    ] },
  ];
  function taoMauLoaiMoi() {
    const da = db.first('baocaohoctap_dot_nap', 'SELECT dot FROM baocaohoctap_dot_nap WHERE dot = ?', [DOT_MAU_LOAI_MOI]);
    if (da) return;
    db.tx(() => {
      for (const m of MAU_LOAI_MOI) {
        const co = db.first('baocaohoctap_mau', 'SELECT id FROM baocaohoctap_mau WHERE loai = ? LIMIT 1', [m.loai]);
        if (co) continue;
        const kq = ghiMau({ id: null }, m, null);
        if (kq.status !== 200) throw new Error(kq.body.error);
      }
      db.insert('baocaohoctap_dot_nap', { dot: DOT_MAU_LOAI_MOI, luc: ngay.bayGio() });
    });
  }
  try {
    taoMauLoaiMoi();
  } catch (err) {
    console.error('[baocaohoctap] chưa tạo được mẫu báo cáo thể chất / Cambridge theo block:', err && err.message);
  }

  app.post('/api/baocaohoctap/mau', requireRole('admin'), chiNguoiSoanMau,
    (req, res) => traVe(res, ghiMau(req.user, req.body || {}, null)));

  app.put('/api/baocaohoctap/mau/:id', requireRole('admin'), chiNguoiSoanMau, (req, res) => {
    const cu = layMau(req.params.id);
    if (!cu) return res.status(404).json({ error: 'Không tìm thấy mẫu báo cáo này' });
    return traVe(res, ghiMau(req.user, req.body || {}, cu));
  });

  // ------------------------------------------------- MẪU QUA TỆP EXCEL (Đ266)
  //
  // Cùng nếp với thực đơn: tải tệp mẫu (trống có ví dụ, hoặc của một mẫu đang
  // có), điền, nạp lên — máy chủ cho XEM TRƯỚC rồi mới lưu (`luu: true`). Lưu
  // đi qua đúng `ghiMau`, nên luật lựa chọn và luật "lưu thành bản mới" là một.
  const COT_EXCEL = ['Phần', 'Câu hỏi', 'Loại câu hỏi', 'Các lựa chọn (cách nhau bằng dấu ;)', 'Góc kế hoạch (để trống được)'];
  const VI_DU_EXCEL = [
    ['I. TỰ PHỤC VỤ', 'Một điều con thích nhất ở lớp', 'Trả lời ngắn', '', ''],
    ['I. TỰ PHỤC VỤ', 'Cô kể về bữa ăn của con', 'Trả lời dài', '', ''],
    ['II. VẬN ĐỘNG', 'Tự xúc cơm', 'Lựa chọn', LUA_CHON_GOI_Y.join('; '), ''],
    ['III. NHẬN THỨC', 'Giác quan', 'Thang mức độ', '', TEN_GOC['giac-quan']],
  ];
  const KIEU_THEO_CHU = {
    'tra loi ngan': 'ngan', ngan: 'ngan',
    // Tên cũ trong quyết định 01/12 và tên Google Form vẫn nhận khi nạp tệp.
    'tra loi dai': 'chu', 'doan van': 'chu', doan: 'chu', 'doan ke': 'chu', chu: 'chu',
    'lua chon': 'chon', chon: 'chon',
    'thang muc do': 'muc', 'muc do': 'muc', thang: 'muc', muc: 'muc',
  };

  app.get('/api/baocaohoctap/mau-excel', requireRole('admin'), chiNguoiSoanMau, (req, res) => {
    const maMau = String(req.query.id || '');
    const m = maMau ? layMau(maMau) : null;
    if (maMau && !m) return res.status(404).json({ error: 'Không tìm thấy mẫu báo cáo này' });
    const hang = [COT_EXCEL, ...(m
      ? dongCuaMau(m.id).map(d => [d.nhom, d.tieuDe, TEN_KIEU[d.kieu] || TEN_KIEU.chu, d.luaChon.join('; '), TEN_GOC[d.gocLinhVuc] || ''])
      : VI_DU_EXCEL)];
    const huongDan = [
      [m ? `MẪU BÁO CÁO "${m.ten}" — dùng chung cả trường` : 'TỆP MẪU BÁO CÁO HỌC TẬP — dùng chung cả trường'],
      ['1. Mỗi hàng ở trang "Mẫu báo cáo" là một câu hỏi. Hàng nào để trống thì app bỏ qua.'],
      ['2. Cột "Phần": tên phần lớn, ví dụ "I. TỰ PHỤC VỤ". Các câu cùng phần đứng liền nhau.'],
      ['3. Cột "Loại câu hỏi" ghi đúng một trong bốn loại: Trả lời ngắn (một dòng), Trả lời dài (cô kể lại điều đã thấy), '
        + 'Lựa chọn (cô chọn một trong các lựa chọn), Thang mức độ (NA · N · W · S · M).'],
      [`4. Câu "Lựa chọn": ghi các lựa chọn cách nhau bằng dấu chấm phẩy, ít nhất 2, nhiều nhất ${TOI_DA_LUA_CHON}, `
        + `mỗi lựa chọn không quá ${DAI_NHAT_LUA_CHON} ký tự. Gợi ý: ${LUA_CHON_GOI_Y.join('; ')}.`],
      ['5. Lựa chọn nói về việc bé đang làm, không dùng chữ chê bé — app không nhận những chữ ấy và sẽ chỉ ra hàng cần sửa.'],
      [`6. Cột "Góc kế hoạch" để trống được. Nếu ghi, dùng một trong: ${Object.values(TEN_GOC).join(', ')}.`],
      ['7. Điền xong: lưu tệp (giữ dạng .xlsx), vào app → Báo cáo học tập → Mẫu báo cáo → "Nạp từ Excel". App cho xem trước rồi mới lưu.'],
      ['8. Mẫu đã có báo cáo dùng mà đổi câu hỏi thì app lưu thành bản mới; báo cáo đã viết giữ nguyên.'],
    ];
    const buf = xlsx.ghi([
      { ten: 'Mẫu báo cáo', dongTieuDe: true, cot: [26, 44, 16, 44, 26], hang },
      { ten: 'Hướng dẫn', cot: [110], hang: huongDan },
    ]);
    db.audit(req.user.id, 'baocaohoctap-mau-excel', m ? m.id : null, {});
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Mau-bao-cao${m ? `-${m.id}` : ''}.xlsx"`);
    res.send(buf);
  });

  // Đọc tệp đã điền → { cauHoi, canhBao } hoặc { loi }. KHÔNG ghi gì.
  // `canhBao[].chan`: hàng lỗi phải sửa trước khi lưu (loại lạ, lựa chọn sai);
  // còn lại chỉ là lời nhắc (hàng thiếu câu hỏi, góc lạ).
  function docMauExcel(buf) {
    const bang = xlsx.doc(buf);
    const thuTu = [...bang.filter(b => b.ten === 'Mẫu báo cáo'), ...bang.filter(b => b.ten !== 'Mẫu báo cáo')];
    let trang = null; let dau = -1;
    for (const b of thuTu) {
      for (let r = 0; r < Math.min(6, b.hang.length) && !trang; r++) {
        if ((b.hang[r] || []).some(x => boDau(x).startsWith('cau hoi'))) { trang = b; dau = r; }
      }
      if (trang) break;
    }
    if (!trang) return { loi: 'Tệp không có cột "Câu hỏi". Tải tệp mẫu của app về rồi điền vào đó nhé.' };
    const cot = {};
    (trang.hang[dau] || []).forEach((x, i) => {
      const t = boDau(x);
      if (t.startsWith('cau hoi') && cot.cau === undefined) cot.cau = i;
      else if (t.startsWith('phan') && cot.phan === undefined) cot.phan = i;
      else if (t.startsWith('loai') && cot.loai === undefined) cot.loai = i;
      else if (t.includes('lua chon') && cot.luaChon === undefined) cot.luaChon = i;
      else if (t.startsWith('goc') && cot.goc === undefined) cot.goc = i;
    });
    const o = (h, k) => (cot[k] === undefined ? '' : String(h[cot[k]] == null ? '' : h[cot[k]]).trim());
    const gocTheoChu = new Map();
    for (const [ma, ten] of Object.entries(TEN_GOC)) { gocTheoChu.set(boDau(ma), ma); gocTheoChu.set(boDau(ten), ma); }
    const cauHoi = []; const canhBao = [];
    for (let r = dau + 1; r < trang.hang.length; r++) {
      const h = trang.hang[r] || [];
      const hangSo = r + 1;
      if (!h.some(x => String(x == null ? '' : x).trim())) continue;
      const tieuDe = chuoi(o(h, 'cau'), TOI_DA_TEN);
      if (!tieuDe) { canhBao.push({ hang: hangSo, chan: false, loi: `Hàng ${hangSo} có chữ nhưng chưa có câu hỏi — app bỏ qua hàng này.` }); continue; }
      const chuLoai = o(h, 'loai');
      const kieu = chuLoai ? KIEU_THEO_CHU[boDau(chuLoai)] : 'chu';
      if (!kieu) {
        canhBao.push({ hang: hangSo, chan: true,
          loi: `Hàng ${hangSo}: loại câu hỏi "${chuLoai}" app chưa hiểu — ghi một trong bốn loại: ${KIEU_CAU.map(k => k[1]).join(', ')}.` });
        continue;
      }
      let luaChon = [];
      if (kieu === 'chon') {
        const lc = lamSachLuaChon(o(h, 'luaChon').split(/[;\n]/), tieuDe);
        if (lc.loi) { canhBao.push({ hang: hangSo, chan: true, loi: `Hàng ${hangSo}: ${lc.loi}` }); continue; }
        luaChon = lc.luaChon;
      }
      let gocLinhVuc = '';
      const chuGoc = o(h, 'goc');
      if (chuGoc) {
        gocLinhVuc = gocTheoChu.get(boDau(chuGoc)) || '';
        if (!gocLinhVuc) canhBao.push({ hang: hangSo, chan: false, loi: `Hàng ${hangSo}: góc kế hoạch "${chuGoc}" app chưa biết — để trống.` });
      }
      if (cauHoi.length >= TOI_DA_DONG_MOI_MAU) return { loi: `Một mẫu tối đa ${TOI_DA_DONG_MOI_MAU} câu hỏi` };
      cauHoi.push({
        hang: hangSo, nhom: chuoi(o(h, 'phan'), TOI_DA_TEN), tieuDe, kieu, kieuTen: TEN_KIEU[kieu],
        luaChon, gocLinhVuc, tenGoc: TEN_GOC[gocLinhVuc] || '',
      });
    }
    return { cauHoi, canhBao };
  }

  app.post('/api/baocaohoctap/mau/nap-excel', requireRole('admin'), chiNguoiSoanMau, (req, res) => {
    const b = req.body || {};
    const cu = b.mauId ? layMau(String(b.mauId)) : null;
    if (b.mauId && !cu) return res.status(404).json({ error: 'Không tìm thấy mẫu báo cáo này' });
    const k = /^data:[^;,]*;base64,(.+)$/s.exec(String(b.tep || ''));
    if (!k) return res.status(400).json({ error: 'Chưa nhận được tệp Excel' });
    const buf = Buffer.from(k[1], 'base64');
    if (buf.length > TOI_DA_TEP_EXCEL) return res.status(400).json({ error: 'Tệp quá lớn — tệp mẫu báo cáo chỉ vài chục KB' });
    let kq;
    try { kq = docMauExcel(buf); } catch (err) {
      return res.status(400).json({ error: `Không đọc được tệp: ${err.message}. Mở bằng Excel rồi lưu lại dạng .xlsx thử nhé.` });
    }
    if (kq.loi) return res.status(400).json({ error: kq.loi });
    const hangLoi = kq.canhBao.filter(c => c.chan).map(c => c.hang);
    if (!b.luu) return res.json({ cauHoi: kq.cauHoi, canhBao: kq.canhBao, soLoi: hangLoi.length, mauId: cu ? cu.id : null });
    if (hangLoi.length) {
      return res.status(400).json({ error: `Tệp còn ${hangLoi.length} hàng cần sửa (hàng ${hangLoi.join(', ')}) — sửa trong tệp rồi nạp lại nhé.` });
    }
    if (!kq.cauHoi.length) return res.status(400).json({ error: 'Tệp chưa có câu hỏi nào để lưu' });
    const goi = { dong: kq.cauHoi };
    for (const t of ['ten', 'loai', 'tuThang', 'denThang']) {
      if (b[t] !== undefined && b[t] !== '' && b[t] !== null) goi[t] = b[t];
    }
    const ra = ghiMau(req.user, goi, cu);
    if (ra.status === 200) {
      db.audit(req.user.id, 'baocaohoctap-nap-excel-mau', ra.body.mau.id, { soCau: kq.cauHoi.length, banMoi: ra.body.banMoi || undefined });
    }
    return traVe(res, ra);
  });

  // -------------------------------------------------------- SỔ CỦA MỘT NHÓM

  // Danh sách bé của một nhóm kèm tình trạng báo cáo trong kỳ.
  //
  // Trả về CẢ bé chưa có bản nào, và không kèm dấu hiệu nào quy chuyện đó về
  // phía đứa trẻ: bản chưa soạn là việc của người lớn, và màn hình nói đúng
  // như vậy.
  //
  // Chú thích này CỐ Ý tránh mấy chữ mà `test:quy-tac-2` cấm. Bản đầu của nó
  // dùng đúng một trong số đó để giải thích rằng KHÔNG được dùng — và bộ canh
  // báo đỏ, hoàn toàn đúng: một bộ canh có ngoại lệ "trong chú thích thì không
  // tính" là một bộ canh có lỗ.
  app.get('/api/baocaohoctap/nhom', requireRole('teacher', 'admin'), (req, res) => {
    const classId = String(req.query.classId || '');
    const tuNgay = String(req.query.tuNgay || '');
    const denNgay = String(req.query.denNgay || '');
    const loai = String(req.query.loai || '');
    if (!classId) return res.status(400).json({ error: 'Chưa chọn nhóm lớp' });
    if (!NGAY_RE.test(tuNgay) || !NGAY_RE.test(denNgay) || tuNgay > denNgay) {
      return res.status(400).json({ error: 'Kỳ báo cáo chưa hợp lệ' });
    }
    // LOẠI BÁO CÁO LÀ MỘT PHẦN CỦA CÂU HỎI, KHÔNG PHẢI TRANG TRÍ TRÊN MÀN HÌNH.
    //
    // Một bé trong cùng một kỳ có thể có bản THÁNG, bản 6 THÁNG và bản
    // CAMBRIDGE — ba việc khác nhau của cô. Bản đầu của đường dẫn này chỉ tra
    // theo (bé, từ ngày, đến ngày) và bỏ mất loại, nên bé mới chỉ có bản THÁNG
    // vẫn bị trả về là "đã có bản" cho cả loại 6 THÁNG: màn hình hiện nút
    // *Mở báo cáo*, và bấm vào thì mở đúng bản tháng ấy ra dưới tiêu đề 6 tháng.
    //
    // Đo thẳng trên bàn thử, nhóm Chồi 2 kỳ tháng 8: câu cũ trả về HAI bé cho
    // MỌI loại (một bé có bản tháng, một bé có bản 6 tháng), câu mới trả đúng
    // một bé cho mỗi loại. Vì vậy loại là tham số BẮT BUỘC — để trống rồi ngầm
    // hiểu là "tháng" chính là cách lỗi này quay lại.
    if (!MA_LOAI.includes(loai)) return res.status(400).json({ error: 'Chưa chọn loại báo cáo' });
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Nhóm lớp này không thuộc phạm vi của tài khoản' });
    }
    // `db.studentsOf` nhận NGƯỜI DÙNG, không nhận mã nhóm — truyền nhầm mã
    // nhóm vào đó thì nó rơi xuống nhánh quản trị và trả về TOÀN BỘ trẻ của
    // trường. Bài canh [2] giữ chỗ này: sổ của một nhóm phải đúng bằng số bé
    // của nhóm ấy, không phải số bé của cả trường.
    const dsBe = db.all('students',
      'SELECT * FROM students WHERE classId = ? AND active = 1 ORDER BY name', [classId]);
    const ban = new Map();
    const cacBan = new Map();
    if (dsBe.length) {
      const marks = dsBe.map(() => '?').join(',');
      const moiNhat = new Map();
      const tenMau = new Map();
      // Báo cáo tháng gắn với THÁNG (`cungKy`), không với từng ngày của kỳ.
      const ky = cungKy(loai, tuNgay, denNgay);
      for (const x of db.all('baocaohoctap_ban',
        `SELECT b.* FROM baocaohoctap_ban b
           JOIN baocaohoctap_mau m ON m.id = b.mauId
          WHERE b.studentId IN (${marks}) AND ${ky.sql} AND m.loai = ?
          ORDER BY b.denNgay, b.rowid`,
        [...dsBe.map(b => b.id), ...ky.thamSo, loai])) {
        if (!moiNhat.has(x.mauId)) {
          moiNhat.set(x.mauId, mauMoiNhat(x.mauId));
          tenMau.set(x.mauId, (layMau(x.mauId) || {}).ten || '');
        }
        ban.set(x.studentId, x);
        if (!cacBan.has(x.studentId)) cacBan.set(x.studentId, []);
        cacBan.get(x.studentId).push({ ...x, mauMoiNhat: moiNhat.get(x.mauId), mauTen: tenMau.get(x.mauId) });
      }
    }
    res.json({
      classId, tuNgay, denNgay, loai,
      // Người đang xem soạn được loại này ở nhóm này không (Đ281) — màn hình
      // ẩn nút Soạn thay vì để cô bấm rồi mới gặp lời từ chối.
      soanDuoc: soanDuocLoai(req.user, classId, loai),
      danhSach: dsBe.map(b => ({
        studentId: b.id, hoTen: b.name, avatar: b.avatar,
        thangTuoi: thangTuoi(b.dob, denNgay),
        ...trangThaiBan(ban.get(b.id)),
        // CHỌN LOẠI → MẪU → BÉ (phiếu thử 02/12). Một lứa tuổi có thể có nhiều
        // mẫu cùng loại, và một bé có thể có nhiều bản cùng kỳ nếu khác mẫu: các
        // ô ở trên chỉ nói về MỘT bản. `cacBan` là mọi bản cùng loại trong kỳ,
        // kèm `mauMoiNhat` để bản viết theo bản cũ của mẫu (Đ266) vẫn khớp với
        // mẫu cô đang chọn, và `mauTen` để bản của mẫu đã tắt vẫn mở được.
        cacBan: (cacBan.get(b.id) || []).map(x => ({
          mauId: x.mauId, mauMoiNhat: x.mauMoiNhat, mauTen: x.mauTen, ...trangThaiBan(x),
        })),
      })),
    });
  });

  // BẢN ĐANG CHỜ DUYỆT — màn của quản lý cơ sở / hiệu trưởng.
  //
  // Lọc bằng `canAccessStudent` từng bản: quản lý cơ sở 1 không thấy bản của
  // cơ sở 2, dù đường này không hỏi theo nhóm.
  app.get('/api/baocaohoctap/cho-duyet', requireRole('admin'), (req, res) => {
    const ds = db.all('baocaohoctap_ban',
      `SELECT b.* FROM baocaohoctap_ban b
         JOIN baocaohoctap_duyet d ON d.banId = b.id
        WHERE b.trangThai = 'da-gui' AND d.trangThai = 'cho-duyet'
        ORDER BY d.guiLuc DESC LIMIT ${GIOI_HAN_DANH_SACH}`)
      .filter(b => db.canAccessStudent(req.user, b.studentId));
    res.json({
      danhSach: ds.map(x => {
        const be = db.findStudent(x.studentId);
        const lop = db.findClass(x.classId);
        const m = layMau(x.mauId);
        const d = duyetCua(x.id);
        return {
          banId: x.id, studentId: x.studentId, hoTen: be ? be.name : '', avatar: be ? be.avatar : '',
          nhomLop: lop ? lop.name : '', mauTen: m ? m.ten : '', loai: m ? m.loai : '',
          tuNgay: x.tuNgay, denNgay: x.denNgay,
          nguoiGuiTen: d ? tenNguoi(d.nguoiGui) : '', guiLuc: d ? d.guiLuc : null,
        };
      }),
    });
  });

  // ------------------------------------------------------- MỘT BẢN BÁO CÁO

  app.get('/api/baocaohoctap/ban/:id', (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    if (!db.canAccessStudent(req.user, ban.studentId)) {
      return res.status(403).json({ error: 'Không có quyền xem báo cáo của bé này' });
    }
    // GIA ĐÌNH CHỈ ĐỌC ĐƯỢC BẢN CÔ ĐÃ CÔNG BỐ.
    //
    // Nháp dở dang được phép tồn tại, nhưng không bao giờ lộ sang phụ huynh —
    // đúng ranh giới lớp 1 mà CLAUDE.md gọi là chỗ dễ mất lòng tin của cô
    // giáo nhanh nhất. `canAccessStudent` cho phụ huynh đi qua được, nên chốt
    // chặn phải nằm ngay đây.
    //
    // ĐỢT 2: "công bố" = đã qua quản lý duyệt VÀ tới ngày công bố. Bản cô đã
    // gửi mà quản lý chưa duyệt, hay đã duyệt nhưng chưa tới ngày, với gia
    // đình vẫn là "chưa gửi" — cùng một câu, không lộ ra là đang ở bước nào.
    const laGiaDinh = req.user.role === 'parent';
    baoNeuToiNgay(ban);
    if (laGiaDinh && !giaDinhThay(ban)) {
      return res.status(404).json({ error: 'Báo cáo này cô chưa gửi' });
    }
    const goi = banDayDu(ban, { choGiaDinh: laGiaDinh });
    // Màn soạn ẩn nút "Thu về nháp" khi người đang mở không thu hồi được.
    if (!laGiaDinh) goi.thuHoiDuoc = thuHoiDuoc(req.user, ban);
    res.json({ ban: goi });
  });

  // Các bản đã gửi của một bé — màn hình của gia đình.
  app.get('/api/baocaohoctap/cua-be', (req, res) => {
    const studentId = String(req.query.studentId || '');
    if (!studentId) return res.status(400).json({ error: 'Thiếu mã của bé' });
    if (!db.canAccessStudent(req.user, studentId)) {
      return res.status(403).json({ error: 'Không có quyền xem báo cáo của bé này' });
    }
    const laGiaDinh = req.user.role === 'parent';
    const ds = db.all('baocaohoctap_ban',
      `SELECT * FROM baocaohoctap_ban WHERE studentId = ? ${laGiaDinh ? "AND trangThai = 'da-gui'" : ''}
        ORDER BY denNgay DESC LIMIT ${GIOI_HAN_DANH_SACH}`, [studentId])
      // Lọc ở TẦNG DỮ LIỆU: bản đã duyệt mà chưa tới ngày thì với gia đình là
      // chưa có, không phải "có nhưng mờ đi".
      .filter(x => !laGiaDinh || giaDinhThay(x));
    for (const x of ds) baoNeuToiNgay(x);
    res.json({
      studentId,
      ban: ds.map(x => {
        const m = layMau(x.mauId);
        const d = duyetCua(x.id);
        return {
          id: x.id, loai: m ? m.loai : '', mauTen: m ? m.ten : '',
          tuNgay: x.tuNgay, denNgay: x.denNgay,
          trangThai: x.trangThai, daGui: x.trangThai === 'da-gui', guiLuc: x.guiLuc,
          ...(laGiaDinh ? { ngayCongBo: d ? d.ngayCongBo : '' } : { buoc: buocCua(x, d), ngayCongBo: d ? d.ngayCongBo : '' }),
        };
      }),
    });
  });

  // Mở một bản mới cho một bé.
  // GIA ĐÌNH ĐÃ DỪNG PHẦN HỒ SƠ HỌC TẬP THÌ NGƯNG GHI MỚI (Đ96, ô đồng ý ①).
  //
  // Chặn ba đường: MỞ bản mới, SỬA, và GỬI cho gia đình. Gửi cũng là một hành
  // vi mới — nó biến một bản nháp thành thứ gia đình cầm trong tay — nên nếu
  // gia đình đã nói dừng thì đừng đẩy thêm sang nữa.
  //
  // KHÔNG chặn: hai đường đọc (`cua-be`, `ban/:id`) để bản đã có vẫn xem lại
  // được, và `thu-hoi` phải LUÔN chạy — chặn nó là để một bản đã công bố kẹt
  // lại vĩnh viễn ở phía gia đình.
  function chanNeuNgungHoSo(res, studentId) {
    if (!db.beNgungHoSoHocTap(studentId)) return false;
    res.status(403).json({
      error: 'Gia đình bé này đã dừng phần hồ sơ học tập. '
        + 'Cô vẫn ghi nhật ký ngày và vẫn nhắn tin với gia đình như thường.',
    });
    return true;
  }

  app.post('/api/baocaohoctap/ban', requireRole('teacher', 'admin'), (req, res) => {
    const b = req.body || {};
    // Báo cáo Cambridge theo block (Đ281): kỳ lấy theo kế hoạch block.
    if (b.keBlockId !== undefined && b.keBlockId !== null && b.keBlockId !== '') return taoBanBlock(req, res, b);
    const studentId = String(b.studentId || '');
    const tuNgay = String(b.tuNgay || '');
    const denNgay = String(b.denNgay || '');
    if (!studentId) return res.status(400).json({ error: 'Thiếu mã của bé' });
    if (!NGAY_RE.test(tuNgay) || !NGAY_RE.test(denNgay) || tuNgay > denNgay) {
      return res.status(400).json({ error: 'Kỳ báo cáo chưa hợp lệ' });
    }
    if (!db.canAccessStudent(req.user, studentId)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    const mau = layMau(String(b.mauId || ''));
    if (!mau || !mau.active) return res.status(400).json({ error: 'Chưa chọn mẫu báo cáo' });

    const be = db.findStudent(studentId);
    if (!be) return res.status(404).json({ error: 'Không tìm thấy bé này' });
    if (chanNeuNgungHoSo(res, studentId)) return;
    if (chanNeuSaiChuongTrinh(res, req.user, studentId, mau)) return;

    // Kiểm trùng theo (bé, mẫu, kỳ) — khác mẫu thì là bản khác, kể cả cùng loại.
    // Bản tháng: kỳ là THÁNG (`cungKy`); bản trùng đúng kỳ được ưu tiên.
    // "Cùng mẫu" gồm cả bản viết theo bản cũ của mẫu (Đ266 lưu thành bản mới):
    // mở lại bản ấy, không đẻ bản thứ hai.
    const goc = mauMoiNhat(mau.id);
    const ky = cungKy(mau.loai, tuNgay, denNgay);
    const trongKy = db.all('baocaohoctap_ban',
      `SELECT b.* FROM baocaohoctap_ban b WHERE b.studentId = ? AND ${ky.sql}
        ORDER BY (b.tuNgay = ? AND b.denNgay = ?) DESC, b.denNgay, b.rowid`,
      [studentId, ...ky.thamSo, tuNgay, denNgay]);
    const daCo = trongKy.find(x => x.mauId === mau.id) || trongKy.find(x => mauMoiNhat(x.mauId) === goc);
    if (daCo) {
      // MỞ LẠI cũng điền sẵn: kế hoạch có thể vừa được nhìn lại sau khi bản
      // này mở lần đầu. Vẫn chỉ ô còn trống, vẫn chỉ bản nháp.
      const daDienSan = dienSanTuKeHoach(daCo, layMau(daCo.mauId));
      return res.json({ ok: true, daCoSan: true, daDienSan, ban: banDayDu(daCo) });
    }

    const luc = ngay.bayGio();
    const id = db.nextId('bc');
    // `campusOfClass` trả về MÃ cơ sở, không phải bản ghi cơ sở.
    const campusId = db.campusOfClass(be.classId) || '';
    db.insert('baocaohoctap_ban', {
      id, mauId: mau.id, studentId, classId: be.classId,
      campusId,
      tuNgay, denNgay, trangThai: 'nhap',
      tongHop: '', oLopLamGi: '', oNhaChoiGi: '', coKy: '',
      soanBoi: req.user.id, capNhatLuc: luc,
    });
    db.audit(req.user.id, 'baocaohoctap-mo-ban', studentId, { id, mauId: mau.id, tuNgay, denNgay });
    const banMoi = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [id]);
    const daDienSan = dienSanTuKeHoach(banMoi, mau);
    res.status(201).json({ ok: true, daDienSan, ban: banDayDu(banMoi) });
  });

  // MỤC TIÊU CAMBRIDGE THEO BLOCK TRONG THÁNG (Đ277) — chủ dự án 04/12:
  // Cambridge lập theo block (~7 tuần), không theo tháng, nên kế hoạch tháng
  // không còn mục Cambridge để điền ô Cambridge của báo cáo tháng.
  //
  // Đọc BẢN CHỤP lúc duyệt (`kehoachbe_block_ban`) của kế hoạch block ĐÃ DUYỆT
  // — cùng luật màn gia đình đọc (`dongBlockCambridge`, modules/hanhtrinh):
  // câu tiếng Anh theo môn, KHÔNG mã, KHÔNG loại, KHÔNG nhìn lại (mức độ, nhận
  // xét, việc làm tiếp là lớp 2 — QUY TẮC 4: không điểm, không mức ở đây).
  //
  // "MỞ LẠI" (Đ277, cùng luật Hành trình): kế hoạch về nháp / chờ duyệt / trả
  // lại mà còn bản chụp của lần duyệt trước thì vẫn đọc bản chụp ấy. Chưa
  // từng duyệt thì không có bản chụp nên không điền.
  //
  // TUẦN NÀO RƠI VÀO THÁNG NÀO: tuần thứ i (đếm từ 1) của một môn trong block
  // bắt đầu ngày `tuNgay` của kế hoạch + (i − 1) × 7; tuần thuộc tháng chứa
  // ngày bắt đầu ấy. `tuNgay` là ngày bắt đầu block theo lịch của bé (lịch
  // riêng thắng lịch nhóm), Kế hoạch của bé ghi sẵn vào kế hoạch. Thứ tự i
  // đếm trên LÀN SỐNG (`tuanCuaBlock`) — kể cả tuần không mục tiêu văn phòng
  // chèn giữa block ("Kiểm tra", "Ôn tập"). Tuần của bản chụp không còn trong
  // làn (đã ẩn / xoá) hoặc máy chưa có bảng lộ trình thì đếm trên các tuần có
  // mục của bản chụp (theo `thuTuTuan`). Tuần củng cố được tính như mọi tuần.
  //
  // Trả chữ để điền ('' nếu không có gì). Tắt Kế hoạch của bé hay máy cũ chưa
  // có bảng block → '', không lỗi.
  const GOC_CAMBRIDGE = 'cambridge';
  const THU_TU_MON_CAMBRIDGE = ['cam-giao-tiep', 'cam-toan', 'cam-kham-pha'];
  const ngayNgan = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
  function congNgay(d, n) {
    const x = new Date(`${d}T00:00:00Z`);
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
  }
  // Các tuần ĐANG DÙNG của một làn lộ trình, theo block: Map soBlock → [tuanId]
  // theo thứ tự. Block của tuần chép đúng luật `blockHieuLuc`
  // (modules/kehoachbe/routes.js), tính trên CẢ làn kể cả tuần ẩn như
  // `boLoTrinh` bên đó: tuần có cột `soBlock` theo cột ấy; tuần chèn đời Đ275
  // (cột trống) theo tuần đứng trước gần nhất có block, đứng đầu làn thì theo
  // tuần đứng sau gần nhất, làn không tuần nào có block thì Block 1. Chép,
  // không gọi sang — cùng lý do đầu tệp; sửa luật bên kia thì sửa cả ở đây.
  function tuanCuaBlock(lua, linhVucCon) {
    const lan = db.all('kehoachbe_lotrinh_tuan',
      'SELECT id, soBlock, active FROM kehoachbe_lotrinh_tuan WHERE lua = ? AND linhVucCon = ? ORDER BY thuTu, rowid',
      [lua, linhVucCon]);
    const block = new Map();
    let truoc = null;
    const cho = [];
    for (const t of lan) {
      if (t.soBlock != null) {
        for (const id of cho) block.set(id, truoc != null ? truoc : t.soBlock);
        cho.length = 0;
        truoc = t.soBlock;
        block.set(t.id, t.soBlock);
      } else if (truoc != null) {
        block.set(t.id, truoc);
      } else {
        cho.push(t.id);
      }
    }
    for (const id of cho) block.set(id, 1);
    const ra = new Map();
    for (const t of lan) {
      if (!t.active) continue;
      const b = block.get(t.id);
      if (!ra.has(b)) ra.set(b, []);
      ra.get(b).push(t.id);
    }
    return ra;
  }
  // ---------------------------------------------- CAMBRIDGE THEO BLOCK
  //
  // BÁO CÁO CAMBRIDGE THEO BLOCK (Đ281, mục 8b — phản hồi trường 09/12): cô
  // nước ngoài báo cáo theo block, mức lấy từ Nhìn lại cuối block. Đọc bảng
  // của Kế hoạch của bé bằng SQL sau khi hỏi công tắc, không gọi sang phân hệ
  // ấy. Mục tiêu lấy từ BẢN CHỤP lúc duyệt (`kehoachbe_block_ban`), mức chỉ từ
  // `kehoachbe_block_nhin_lai`. Chép vào `baocaohoctap_cam_muc` lúc mở bản,
  // lúc cô bấm "làm mới" và lần cuối lúc gửi; bản đã gửi không đổi theo kế
  // hoạch nữa.
  const LOI_KE_TAT = 'Phần Kế hoạch của bé đang tắt nên chưa mở được báo cáo Cambridge theo block mới. '
    + 'Báo cáo đã có vẫn đọc được bình thường.';
  // Tên môn khi bản chụp thiếu — cùng `LINH_VUC_CON` của Kế hoạch của bé.
  const TEN_MON_CAMBRIDGE = { 'cam-giao-tiep': 'Communication and Language', 'cam-toan': 'Maths', 'cam-kham-pha': "Let's Explore" };
  function banBlockCua(banId) {
    return db.first('baocaohoctap_ban_block', 'SELECT * FROM baocaohoctap_ban_block WHERE banId = ?', [banId]) || null;
  }
  function keBlockCua(id) {
    return db.first('kehoachbe_block_kh', 'SELECT * FROM kehoachbe_block_kh WHERE id = ?', [id]) || null;
  }
  // Kế hoạch đã duyệt, hoặc đang mở lại mà còn bản chụp của lần duyệt trước.
  function keBlockMoDuoc(k) {
    return !!k && (k.trangThai === 'da-duyet' || !!db.first('kehoachbe_block_ban',
      'SELECT 1 AS co FROM kehoachbe_block_ban WHERE keBlockId = ? AND active = 1 LIMIT 1', [k.id]));
  }
  // Gọi khi Kế hoạch của bé đang bật và bản còn nháp.
  function dongBoCam(ban, keBlockId) {
    const hang = db.all('kehoachbe_block_ban',
      `SELECT bn.baiHocId AS baiHocId, bn.linhVucCon AS mon, bn.tenMon AS tenMon, b.ten AS cau,
              mt.nhom AS nhom, mt.mang AS mang, nl.mucDo AS mucDo
         FROM kehoachbe_block_ban bn
         JOIN kehoachbe_baihoc b ON b.id = bn.baiHocId
         LEFT JOIN kehoachbe_lotrinh_muctieu mt ON mt.baiHocId = bn.baiHocId
         LEFT JOIN kehoachbe_block_nhin_lai nl ON nl.keBlockId = bn.keBlockId AND nl.baiHocId = bn.baiHocId
        WHERE bn.keBlockId = ? AND bn.active = 1
        ORDER BY bn.thuTuTuan, bn.thuTu, bn.rowid`, [keBlockId]);
    // Một mục tiêu có thể nằm ở hai tuần: báo cáo nêu một lần. Môn theo thứ tự
    // cố định, trong môn giữ thứ tự tuần.
    const viTri = (ma) => (THU_TU_MON_CAMBRIDGE.includes(ma) ? THU_TU_MON_CAMBRIDGE.indexOf(ma) : THU_TU_MON_CAMBRIDGE.length);
    const theoBai = new Map();
    for (const r of hang) if (!theoBai.has(r.baiHocId)) theoBai.set(r.baiHocId, r);
    const ds = [...theoBai.values()].map((r, i) => ({ r, i }))
      .sort((a, b) => viTri(a.r.mon) - viTri(b.r.mon) || a.i - b.i).map(x => x.r);
    const k = keBlockCua(keBlockId);
    db.tx(() => {
      db.run('DELETE FROM baocaohoctap_cam_muc WHERE banId = ?', [ban.id]);
      ds.forEach((r, thuTu) => db.insert('baocaohoctap_cam_muc', {
        banId: ban.id, baiHocId: r.baiHocId, mon: r.mon || '', tenMon: r.tenMon || '',
        nhom: r.nhom || '', mang: r.mang || '', cau: r.cau || '', mucDo: r.mucDo || '', thuTu,
      }));
      // QUY TẮC 5: việc làm tiếp cô đã ghi ở Nhìn lại cuối block — chỉ vào ô
      // còn trống, không đè chữ cô đã sửa ở báo cáo.
      const sua = {};
      if (k && k.oLop && !String(ban.oLopLamGi || '').trim()) sua.oLopLamGi = k.oLop;
      if (k && k.oNha && !String(ban.oNhaChoiGi || '').trim()) sua.oNhaChoiGi = k.oNha;
      if (Object.keys(sua).length) db.update('baocaohoctap_ban', ban.id, sua);
      db.update('baocaohoctap_ban_block', ban.id, { chupLuc: ngay.bayGio() }, 'banId');
    });
  }
  // Dạng màn hình — cô và gia đình đọc cùng một thứ: môn → nhóm → mảng →
  // [{ cau, chuCai, ten }]. Không mã mục tiêu, không loại tuần, không mã bài,
  // không con số đếm. Ký tự theo thang Cambridge; mã ngoài thang (vd "Chưa
  // quan sát thấy" của bản cũ) ghi nguyên chữ, không ký tự — không phải một
  // mức của thang. Chú giải là bốn mức đang dùng của thang.
  function camMucCua(banId) {
    const thang = ndg.boMucCt(db, 'nuoc-ngoai');
    const mon = [];
    const lay = (ds, ten, con) => {
      let x = ds.find(y => y.ten === ten);
      if (!x) ds.push(x = { ten, [con]: [] });
      return x;
    };
    for (const r of db.all('baocaohoctap_cam_muc',
      'SELECT * FROM baocaohoctap_cam_muc WHERE banId = ? ORDER BY thuTu', [banId])) {
      const t = r.mucDo ? ndg.timMucCt(db, 'nuoc-ngoai', r.mucDo) : null;
      const m = lay(mon, r.tenMon || TEN_MON_CAMBRIDGE[r.mon] || 'Cambridge', 'nhom');
      const g = lay(lay(m.nhom, r.nhom, 'mang').mang, r.mang, 'muc');
      g.muc.push({ cau: r.cau, chuCai: t && !t.ngoaiThang ? t.kyTu : '', ten: t ? t.nhan : '' });
    }
    return {
      mon,
      chuGiai: thang.filter(x => !x.an).map(x => ({ chuCai: x.kyTu, ten: x.nhan, tenEn: x.nhanEn, dienGiai: x.dienGiai })),
    };
  }

  function taoBanBlock(req, res, b) {
    const studentId = String(b.studentId || '');
    if (!studentId) return res.status(400).json({ error: 'Thiếu mã của bé' });
    if (!db.canAccessStudent(req.user, studentId)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    const mau = layMau(String(b.mauId || ''));
    if (!mau || !mau.active) return res.status(400).json({ error: 'Chưa chọn mẫu báo cáo' });
    if (mau.loai !== 'cambridge') return res.status(400).json({ error: 'Báo cáo theo block chỉ dùng mẫu loại Cambridge' });
    const be = db.findStudent(studentId);
    if (!be) return res.status(404).json({ error: 'Không tìm thấy bé này' });
    if (chanNeuNgungHoSo(res, studentId)) return;
    if (chanNeuSaiChuongTrinh(res, req.user, studentId, mau)) return;
    if (!modules.dangBat('kehoachbe')) return res.status(400).json({ error: LOI_KE_TAT });
    const k = keBlockCua(String(b.keBlockId));
    if (!k || k.studentId !== studentId) return res.status(400).json({ error: 'Không tìm thấy kế hoạch block này của bé' });
    if (!keBlockMoDuoc(k)) {
      return res.status(400).json({
        error: `Kế hoạch Block ${k.soBlock} của bé chưa được duyệt nên chưa có mục tiêu để báo cáo. `
          + 'Cô gửi kế hoạch block cho quản lý duyệt trước nhé.',
      });
    }
    if (!NGAY_RE.test(k.tuNgay) || !NGAY_RE.test(k.denNgay)) {
      return res.status(400).json({ error: 'Kế hoạch block này chưa có ngày bắt đầu và kết thúc — nhờ văn phòng đặt lịch block giúp nhé.' });
    }
    // Một kế hoạch block, một bản (tính cả bản viết theo bản cũ của mẫu).
    const goc = mauMoiNhat(mau.id);
    const daCo = db.all('baocaohoctap_ban',
      `SELECT b.* FROM baocaohoctap_ban b JOIN baocaohoctap_ban_block bb ON bb.banId = b.id
        WHERE bb.keBlockId = ? ORDER BY b.rowid`, [k.id])
      .find(x => x.mauId === mau.id || mauMoiNhat(x.mauId) === goc);
    if (daCo) return res.json({ ok: true, daCoSan: true, daDienSan: [], ban: banDayDu(daCo) });

    const luc = ngay.bayGio();
    const id = db.nextId('bc');
    db.tx(() => {
      db.insert('baocaohoctap_ban', {
        id, mauId: mau.id, studentId, classId: be.classId,
        campusId: db.campusOfClass(be.classId) || '',
        tuNgay: k.tuNgay, denNgay: k.denNgay, trangThai: 'nhap',
        tongHop: '', oLopLamGi: '', oNhaChoiGi: '', coKy: '',
        soanBoi: req.user.id, capNhatLuc: luc,
      });
      db.insert('baocaohoctap_ban_block', { banId: id, keBlockId: k.id, soBlock: k.soBlock, chupLuc: null });
      dongBoCam(db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [id]), k.id);
    });
    db.audit(req.user.id, 'baocaohoctap-mo-ban', studentId, { id, mauId: mau.id, keBlockId: k.id, soBlock: k.soBlock });
    const banMoi = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [id]);
    res.status(201).json({ ok: true, daDienSan: [], ban: banDayDu(banMoi) });
  }

  // Lấy lại mục tiêu và mức từ Kế hoạch của bé — chỉ bản còn nháp.
  app.post('/api/baocaohoctap/ban/:id/lam-moi-cam', requireRole('teacher', 'admin'), (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    if (!coQuyenSoan(req.user, ban)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    if (chanNeuSaiChuongTrinh(res, req.user, ban.studentId, layMau(ban.mauId))) return;
    if (chanNeuNgungHoSo(res, ban.studentId)) return;
    const bb = banBlockCua(ban.id);
    if (!bb) return res.status(400).json({ error: 'Báo cáo này không theo block nên không có mức để làm mới' });
    if (ban.trangThai !== 'nhap') {
      return res.status(400).json({ error: 'Bản đã gửi giữ nguyên mức lúc gửi. Cô thu về nháp trước rồi làm mới nhé.' });
    }
    if (!modules.dangBat('kehoachbe')) {
      return res.status(400).json({ error: 'Phần Kế hoạch của bé đang tắt nên chưa làm mới được. Bản này giữ mức đã lấy trước đó.' });
    }
    dongBoCam(ban, bb.keBlockId);
    res.json({ ok: true, ban: banDayDu(db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [ban.id])) });
  });

  // SỔ CAMBRIDGE THEO BLOCK CỦA MỘT NHÓM: mỗi bé một dòng — kế hoạch block của
  // block đang chọn (mở báo cáo được chưa) và các bản đã có. `soBlock` trống
  // thì lấy block chứa hôm nay, không có thì block cuối. Kế hoạch của bé tắt
  // thì `bat = false`: vẫn liệt kê bản đã có theo số block lưu bên này.
  app.get('/api/baocaohoctap/cambridge/nhom', requireRole('teacher', 'admin'), (req, res) => {
    const classId = String(req.query.classId || '');
    if (!classId) return res.status(400).json({ error: 'Chưa chọn nhóm lớp' });
    if (!db.canAccessClass(req.user, classId)) {
      return res.status(403).json({ error: 'Nhóm lớp này không thuộc phạm vi của tài khoản' });
    }
    const bat = modules.dangBat('kehoachbe');
    const dsBe = db.all('students', 'SELECT * FROM students WHERE classId = ? AND active = 1 ORDER BY name', [classId]);
    const keCuaNhom = bat ? db.all('kehoachbe_block_kh',
      'SELECT * FROM kehoachbe_block_kh WHERE classId = ? ORDER BY namHoc, rowid', [classId]) : [];
    const banCuaNhom = db.all('baocaohoctap_ban',
      `SELECT b.*, bb.soBlock AS soBlock FROM baocaohoctap_ban b
         JOIN baocaohoctap_ban_block bb ON bb.banId = b.id
        WHERE b.classId = ? ORDER BY b.rowid`, [classId]);
    const theoBlock = new Map();
    for (const x of [...keCuaNhom, ...banCuaNhom]) {
      const t = theoBlock.get(x.soBlock) || { soBlock: x.soBlock, tuNgay: x.tuNgay, denNgay: x.denNgay };
      if (x.tuNgay && (!t.tuNgay || x.tuNgay < t.tuNgay)) t.tuNgay = x.tuNgay;
      if (x.denNgay && (!t.denNgay || x.denNgay > t.denNgay)) t.denNgay = x.denNgay;
      theoBlock.set(x.soBlock, t);
    }
    const cacBlock = [...theoBlock.values()].sort((a, b) => a.soBlock - b.soBlock);
    const homNay = ngay.homNay();
    const hoi = Number(req.query.soBlock);
    const soBlock = Number.isInteger(hoi) && hoi > 0 ? hoi
      : ((cacBlock.find(x => x.tuNgay <= homNay && homNay <= x.denNgay) || cacBlock[cacBlock.length - 1] || {}).soBlock || null);
    const keCuaBe = new Map(keCuaNhom.filter(k => k.soBlock === soBlock).map(k => [k.studentId, k]));
    const moiNhat = new Map();
    const tenMau = new Map();
    res.json({
      classId, bat, soBlock, cacBlock,
      soanDuoc: soanDuocLoai(req.user, classId, 'cambridge'),
      danhSach: dsBe.map(be => {
        const k = keCuaBe.get(be.id) || null;
        return {
          studentId: be.id, hoTen: be.name, avatar: be.avatar,
          thangTuoi: thangTuoi(be.dob, (k && k.denNgay) || homNay),
          keBlock: k ? { id: k.id, trangThai: k.trangThai, tuNgay: k.tuNgay, denNgay: k.denNgay, moDuoc: keBlockMoDuoc(k) } : null,
          cacBan: banCuaNhom.filter(x => x.studentId === be.id && x.soBlock === soBlock).map(x => {
            if (!moiNhat.has(x.mauId)) {
              moiNhat.set(x.mauId, mauMoiNhat(x.mauId));
              tenMau.set(x.mauId, (layMau(x.mauId) || {}).ten || '');
            }
            return { mauId: x.mauId, mauMoiNhat: moiNhat.get(x.mauId), mauTen: tenMau.get(x.mauId), ...trangThaiBan(x) };
          }),
        };
      }),
    });
  });

  // Từ Đ281 báo cáo tháng không còn gọi hai hàm dưới (bỏ điền Cambridge). Giữ
  // lại chờ chủ dự án quyết xoá (câu hỏi 6 của thiết kế Đ281).
  function coCambridgeTheoThang(bai, muc) {
    return bai.some(m => m.gocLinhVuc === GOC_CAMBRIDGE) || muc.some(m => m.gocLinhVuc === GOC_CAMBRIDGE);
  }
  function mucTieuBlockTrongThang(studentId, thang) {
    if (!modules.dangBat('kehoachbe')) return '';
    try {
      const ds = db.all('kehoachbe_block_kh',
        `SELECT k.id AS id, k.lua AS lua, k.soBlock AS soBlock, k.tuNgay AS tuNgay, k.denNgay AS denNgay
           FROM kehoachbe_block_kh k
          WHERE k.studentId = ? AND k.tuNgay <> '' AND (k.trangThai = 'da-duyet'
             OR EXISTS (SELECT 1 FROM kehoachbe_block_ban bn WHERE bn.keBlockId = k.id AND bn.active = 1))
          ORDER BY k.tuNgay, k.soBlock`, [studentId]);
      const lanSong = new Map();
      const tuanSong = (lua, con, soBlock) => {
        const khoa = `${lua}|${con}`;
        if (!lanSong.has(khoa)) {
          try {
            lanSong.set(khoa, tuanCuaBlock(lua, con));
          } catch (err) {
            if (!/no such table/i.test(String(err && err.message))) throw err;
            lanSong.set(khoa, new Map());
          }
        }
        return lanSong.get(khoa).get(soBlock) || [];
      };
      const viTriMon = ma => (THU_TU_MON_CAMBRIDGE.includes(ma) ? THU_TU_MON_CAMBRIDGE.indexOf(ma) : THU_TU_MON_CAMBRIDGE.length);
      const doan = [];
      for (const k of ds) {
        const hang = db.all('kehoachbe_block_ban',
          `SELECT bn.tuanId AS tuanId, bn.baiHocId AS baiHocId, bn.linhVucCon AS linhVucCon,
                  bn.tenMon AS tenMon, b.ten AS ten
             FROM kehoachbe_block_ban bn
             JOIN kehoachbe_baihoc b ON b.id = bn.baiHocId
            WHERE bn.keBlockId = ? AND bn.active = 1
            ORDER BY bn.thuTuTuan, bn.thuTu, bn.rowid`, [k.id]);
        // Thứ tự tuần của từng môn trong bản chụp. Môn nào CÒN ĐỦ mọi tuần đã
        // chụp trong làn sống thì đếm theo làn sống (tính cả tuần trống chèn
        // giữa block); thiếu dù một tuần (văn phòng ẩn / xoá / dời sau khi
        // duyệt) thì đếm CẢ MÔN theo bản chụp — trộn hai cách đếm làm hai tuần
        // trùng ngày và tuần sau bị kéo sớm (vòng rà Đ277).
        const tuanCuaMon = new Map();
        for (const r of hang) {
          if (!tuanCuaMon.has(r.linhVucCon)) tuanCuaMon.set(r.linhVucCon, []);
          const tuan = tuanCuaMon.get(r.linhVucCon);
          if (!tuan.includes(r.tuanId)) tuan.push(r.tuanId);
        }
        const thuTuMon = new Map();
        for (const [lvc, tuan] of tuanCuaMon) {
          const song = tuanSong(k.lua, lvc, k.soBlock);
          thuTuMon.set(lvc, tuan.every(id => song.includes(id)) ? song : tuan);
        }
        const mon = [];
        for (const r of hang) {
          const i = thuTuMon.get(r.linhVucCon).indexOf(r.tuanId);
          if (!r.ten || congNgay(k.tuNgay, i * 7).slice(0, 7) !== thang) continue;
          let m = mon.find(x => x.linhVucCon === r.linhVucCon);
          if (!m) mon.push(m = { linhVucCon: r.linhVucCon, ten: r.tenMon || 'Cambridge', da: new Set(), muc: [] });
          if (m.da.has(r.baiHocId)) continue;
          m.da.add(r.baiHocId);
          m.muc.push(r.ten);
        }
        if (!mon.length) continue;
        mon.sort((a, b) => viTriMon(a.linhVucCon) - viTriMon(b.linhVucCon));
        const khoang = [ngayNgan(k.tuNgay), ngayNgan(k.denNgay)].filter(Boolean).join('–');
        doan.push(`Mục tiêu Cambridge trong tháng của con (Block ${k.soBlock} · ${khoang}):`);
        for (const m of mon) {
          doan.push(`${m.ten}:`);
          for (const c of m.muc) doan.push(`• ${c}`);
        }
      }
      return catODong(doan.join('\n'));
    } catch (err) {
      // Máy cũ chưa có bảng block thì im lặng; lỗi khác ghi nhật ký máy chủ —
      // ô để trống còn hơn làm hỏng lượt mở báo cáo của cô.
      if (!/no such table/i.test(String(err && err.message))) {
        console.error('[baocaohoctap] chưa đọc được kế hoạch Cambridge theo block:', err && err.message);
      }
      return '';
    }
  }

  // ĐIỀN SẴN BÁO CÁO THÁNG TỪ KẾ HOẠCH CỦA BÉ — vế "tự link" nhà trường nhắc
  // lại lần thứ hai ở phản hồi 07/09.
  //
  // Ranh giới để việc này không thành đường rò rỉ lớp 1 → lớp 3:
  //   • chỉ báo cáo loại THÁNG, chỉ bản NHÁP, chỉ ô CHỮ có khai `gocLinhVuc`,
  //     và chỉ ô CÒN TRỐNG — không bao giờ đè lên chữ cô đã gõ;
  //   • ô máy điền KHÔNG có dòng khoá (xem baocaohoctap_o_khoa): chưa cô nào
  //     ghi cả, cô nào cũng sửa được;
  //   • phần tổng hợp / hai ô việc-làm-tiếp KHÔNG điền — đó là chữ cô nói với
  //     gia đình, phải do cô viết;
  //   • chữ điền vào vẫn phải qua cô đọc lại và quản lý duyệt mới tới gia đình.
  //
  // Đọc bảng của phân hệ khác thì hỏi công tắc trước — bước hay quên nhất
  // (modules/README.md). Tắt Kế hoạch của bé thì trả về mảng rỗng, không lỗi.
  //
  // Báo cáo tháng KHÔNG lấy Cambridge (Đ281, đảo phần Đ277): dòng góc
  // Cambridge không được điền — Cambridge có báo cáo riêng theo block. Dòng gắn
  // môn con (Tiếng Việt / Tiếng Anh) chỉ nhận bài của môn ấy.
  function dienSanTuKeHoach(ban, mau) {
    const gocDien = mau && GOC_DIEN_CUA_LOAI[mau.loai];
    if (!ban || !gocDien || ban.trangThai !== 'nhap') return [];
    if (!modules.dangBat('kehoachbe')) return [];
    const thang = String(ban.denNgay || '').slice(0, 7);
    if (!THANG_RE.test(thang)) return [];
    const ke = db.first('kehoachbe_ke',
      'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [ban.studentId, thang]);

    const bai = ke ? db.all('kehoachbe_muc_bai',
      `SELECT mb.*, b.ten AS ten, b.gocLinhVuc AS gocLinhVuc
         FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
        WHERE mb.keId = ? ORDER BY mb.rowid`, [ke.id]).filter(m => m.ten) : [];
    // CHỮ QUY ƯỚC CỦA TỪNG BÀI (chủ dự án chốt 07/10: dùng cả trong Báo cáo
    // tháng). Cô nhìn lại từng bài ở Kế hoạch của bé (Đ230); đọc bảng phụ ấy,
    // không có thì như cũ. Ký tự và chữ tra theo THANG CỦA CHƯƠNG TRÌNH góc
    // ấy (Đ281, mục 9): Montessori NA/P/W/M, thể chất NA/N/S/M. Bản cũ mang mức
    // không thuộc thang (vd "Chưa quan sát thấy") thì ghi nguyên chữ, không ký
    // tự, không vào chú giải — nó không phải một mức của thang.
    const mucDoBai = new Map();
    const tiepTucBai = new Map();
    const conCuaBai = new Map();
    if (bai.length) {
      try {
        for (const r of db.all('kehoachbe_bai_muc_do',
          `SELECT d.mucBaiId, d.mucDo, d.tiepTuc FROM kehoachbe_bai_muc_do d
             JOIN kehoachbe_muc_bai mb ON mb.id = d.mucBaiId WHERE mb.keId = ?`, [ke.id])) {
          if (r.mucDo) mucDoBai.set(r.mucBaiId, r.mucDo);
          if (r.tiepTuc) tiepTucBai.set(r.mucBaiId, r.tiepTuc);
        }
      } catch (_) { /* phân hệ Kế hoạch đời cũ chưa có bảng mức độ */ }
      try {
        for (const r of db.all('kehoachbe_baihoc_con',
          `SELECT c.baiHocId, c.linhVucCon FROM kehoachbe_baihoc_con c
             JOIN kehoachbe_muc_bai mb ON mb.baiHocId = c.baiHocId WHERE mb.keId = ?`, [ke.id])) {
          conCuaBai.set(r.baiHocId, r.linhVucCon);
        }
      } catch (_) { /* phân hệ Kế hoạch đời cũ chưa có môn con */ }
    }
    const thangCt = new Map();
    const thangCua = (ct) => {
      if (!thangCt.has(ct)) thangCt.set(ct, ndg.boMucCt(db, ct));
      return thangCt.get(ct);
    };
    const mucCuaBai = (m) => {
      const ma = mucDoBai.get(m.id);
      if (!ma) return null;
      const ct = chuongTrinhCuaGoc(m.gocLinhVuc);
      const thang = thangCua(ct);
      const t = thang.find(x => x.ma === ma) || ndg.timMucCt(db, ct, ma);
      if (!t) return null;
      const trung = t.ngoaiThang && thang.some(x => String(x.kyTu).toUpperCase() === String(t.kyTu).toUpperCase());
      return { ...t, kyTuHien: !t.kyTu || ma === 'chua-quan-sat-thay' || trung ? '' : t.kyTu };
    };
    const chuCuaBai = (m) => {
      const t = mucCuaBai(m);
      return t ? (t.kyTuHien || String(t.nhan || '').toLowerCase()) : '';
    };
    const TIEP = { 'hoc-moi': 'tháng sau dạy mới', 'on-tap': 'tháng sau ôn tập', 'mo-rong': 'tháng sau mở rộng' };
    const muc = ke ? db.all('kehoachbe_muc', 'SELECT * FROM kehoachbe_muc WHERE keId = ? ORDER BY rowid', [ke.id]) : [];
    if (!bai.length && !muc.length) return [];

    const daCo = new Set(db.all('baocaohoctap_o',
      'SELECT dongId FROM baocaohoctap_o WHERE banId = ?', [ban.id]).map(x => x.dongId));
    const luc = ngay.bayGio();
    const daDien = [];
    db.tx(() => {
      for (const d of dongCuaMau(mau.id)) {
        if (d.kieu !== 'chu' || !d.gocLinhVuc || daCo.has(d.id) || !gocDien(d.gocLinhVuc)) continue;
        let bg = bai.filter(m => m.gocLinhVuc === d.gocLinhVuc);
        let mg = muc.filter(m => m.gocLinhVuc === d.gocLinhVuc);
        if (d.linhVucCon) {
          bg = bg.filter(m => baiHopMon(conCuaBai.get(m.baiHocId) || '', d.linhVucCon));
          // Ô gõ tay của kế hoạch không mang môn: chỉ vào dòng môn đầu của góc.
          if (!baiHopMon('', d.linhVucCon)) mg = [];
        }
        const dong = [];
        // BỐ CỤC GIA ĐÌNH ĐỌC (góp ý 20/10, O2): "Bài học trong tháng của con:"
        // rồi mỗi bài một dòng, rồi "Nhận xét của cô:" — thay cho một dòng nối
        // dài. Chỉ chữ điền sẵn MỚI; ô đã có chữ không bao giờ bị viết lại.
        //
        // Chữ quy ước đứng ở danh sách bài — chỗ DUY NHẤT có đủ mọi bài. Bài
        // mức W/N/NA không rơi vào "Đã thấy" hay "Tiếp tục", để chữ ở hai dòng
        // ấy thì chính những bài cần nói rõ nhất lại mất chữ.
        if (bg.length) {
          dong.push('Bài học trong tháng của con:');
          for (const m of bg) dong.push(`• ${m.ten} (${[NHAN[m.nhan] || m.nhan, chuCuaBai(m)].filter(Boolean).join(' · ')})`);
        }
        // Có chữ quy ước thì kèm MỘT dòng chú giải các ký tự đã dùng ở ô này,
        // xếp từ cao xuống — gia đình không phải đoán "P" là gì.
        const thang = thangCua(chuongTrinhCuaGoc(d.gocLinhVuc));
        const viTri = (x) => thang.findIndex(t => t.ma === x.ma);
        const daDung = new Map();
        for (const m of bg) {
          const t = mucCuaBai(m);
          if (t && t.kyTuHien && !daDung.has(t.ma)) daDung.set(t.ma, t);
        }
        if (daDung.size) {
          const ds = [...daDung.values()].sort((a, b) => viTri(b) - viTri(a));
          dong.push(`Chữ quy ước: ${ds.map(x => `${x.kyTuHien} = ${String(x.nhan).toLowerCase()}`).join(', ')}.`);
        }
        const coNhanXet = bg.filter(m => String(m.nhanXet || '').trim());
        if (coNhanXet.length) {
          dong.push('Nhận xét của cô:');
          for (const m of coNhanXet) dong.push(`• ${m.ten}: ${m.nhanXet.trim()}`);
        }
        const daThay = bg.filter(m => m.ketQua === 'da-thay');
        const tiepTuc = bg.filter(m => m.ketQua === 'tiep-tuc');
        if (daThay.length) dong.push(`Đã thấy con làm được: ${daThay.map(m => m.ten).join(', ')}`);
        if (tiepTuc.length) {
          dong.push(`Tiếp tục cùng con: ${tiepTuc.map(m => (TIEP[tiepTucBai.get(m.id)] ? `${m.ten} (${TIEP[tiepTucBai.get(m.id)]})` : m.ten)).join(', ')}`);
        }
        for (const m of mg) {
          const nd = String(m.noiDung || '').trim();
          const nx = String(m.nhanXet || '').trim();
          if (nd || nx) dong.push([nd, nx].filter(Boolean).join(' — '));
        }
        if (!dong.length) continue;
        db.insert('baocaohoctap_o', {
          id: db.nextId('bco'), banId: ban.id, dongId: d.id,
          chu: catODong(dong.join('\n')), muc: '', capNhatLuc: luc,
        });
        daDien.push(d.id);
      }
      if (daDien.length) db.update('baocaohoctap_ban', ban.id, { capNhatLuc: luc });
    });
    return daDien;
  }

  // Lưu nháp.
  app.put('/api/baocaohoctap/ban/:id', requireRole('teacher', 'admin'), (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    if (!coQuyenSoan(req.user, ban)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    if (chanNeuSaiChuongTrinh(res, req.user, ban.studentId, layMau(ban.mauId))) return;
    if (chanNeuNgungHoSo(res, ban.studentId)) return;
    // BẢN ĐÃ GỬI GIA ĐÌNH THÌ KHÔNG SỬA THẲNG ĐƯỢC — thu hồi trước đã.
    //
    // Đường /gui đứng sau đủ thứ kiểm tra và ghi audit; để đường lưu-nháp này
    // sửa được bản 'da-gui' là mọi kiểm tra đó thành vô nghĩa: nội dung gia
    // đình đang đọc đổi âm thầm, không vết, không ai hay. Đường /thu-hoi ngay
    // dưới có sẵn cho đúng việc này.
    if (ban.trangThai === 'da-gui') {
      return res.status(400).json({
        error: 'Bản này đã gửi cho gia đình. Cô bấm "Thu về nháp để sửa" trước — sửa xong gửi lại là gia đình thấy bản mới.',
      });
    }
    const b = req.body || {};
    const dong = new Map(dongCuaMau(ban.mauId).map(d => [d.id, d]));
    const vao = Array.isArray(b.o) ? b.o : [];
    const sach = [];
    for (const x of vao) {
      const d = dong.get(String(x && x.dongId || ''));
      if (!d) continue;                        // dòng lạ: bỏ qua, không báo lỗi cả lượt
      let chu = '';
      if (d.kieu === 'chu') {
        // Quá trần thì báo, KHÔNG cắt lặng lẽ: cô bấm lưu thấy "đã lưu" mà mở
        // lại mất đoạn cuối là mất chữ không ai hay (phiếu thử K9, 07/12).
        chu = String(x.chu == null ? '' : x.chu).trim();
        if (chu.length > TOI_DA_O) {
          return res.status(400).json({
            error: `Ô "${d.tieuDe || 'ghi chép'}" dài quá ${TOI_DA_O.toLocaleString('vi-VN')} ký tự. Cô rút gọn giúp rồi lưu lại nhé — chữ đã lưu trước đó vẫn còn nguyên.`,
          });
        }
      }
      // Trả lời ngắn: MỘT dòng — xuống dòng thành dấu cách.
      if (d.kieu === 'ngan') chu = String(x.chu == null ? '' : x.chu).replace(/\s+/g, ' ').trim().slice(0, TOI_DA_NGAN);
      // Lựa chọn: đúng một chữ trong danh sách của dòng, hoặc để trống.
      if (d.kieu === 'chon') {
        chu = String(x.chu == null ? '' : x.chu).trim();
        if (chu && !d.luaChon.includes(chu)) {
          return res.status(400).json({ error: `Câu "${d.tieuDe}": chữ đã chọn không có trong các lựa chọn của mẫu` });
        }
      }
      let muc = '';
      if (d.kieu === 'muc') {
        muc = String(x.muc || '');
        const mucCu = () => (db.first('baocaohoctap_o',
          'SELECT muc FROM baocaohoctap_o WHERE banId = ? AND dongId = ?', [ban.id, d.id]) || {}).muc;
        if (muc && !ndg.maHopLe(db, muc, mucCu)) {
          return res.status(400).json({ error: 'Có ô chọn mức chưa hợp lệ' });
        }
      }
      sach.push({ dongId: d.id, chu, muc });
    }

    // Ô "kể thêm" của bản cũ (tổng hợp / ở lớp làm gì / ở nhà chơi gì): quá
    // trần thì báo, không cắt lặng lẽ — cùng nếp ô chữ (phiếu thử K9, 07/12).
    // Kiểm trước khi ghi để không rơi vào cảnh nửa bản lưu, nửa bản không.
    for (const [k, toiDa, ten] of [
      ['tongHop', TOI_DA_TONG_HOP, 'Báo cáo tổng hợp'],
      ['oLopLamGi', TOI_DA_VIEC, 'Ở lớp cô sẽ làm tiếp'],
      ['oNhaChoiGi', TOI_DA_VIEC, 'Ở nhà gia đình chơi cùng con'],
    ]) {
      if (b[k] !== undefined && String(b[k] == null ? '' : b[k]).trim().length > toiDa) {
        return res.status(400).json({
          error: `Ô "${ten}" dài quá ${toiDa.toLocaleString('vi-VN')} ký tự. Cô rút gọn giúp rồi lưu lại nhé — chữ đã lưu trước đó vẫn còn nguyên.`,
        });
      }
    }

    // KHOÁ Ô THEO CÔ — kiểm HẾT trước khi ghi dòng nào.
    //
    // Nhiều cô một nhóm (thay đổi nền lớn nhất của app 2), và một bản báo cáo
    // là chỗ hai cô cùng mở. Luật: ô do cô A ghi LẦN ĐẦU thì cô B không sửa,
    // không xoá; quản lý cơ sở mở khoá. Màn hình gửi lên MỌI ô của bản, nên
    // chỉ ô có nội dung KHÁC bản đang lưu mới bị hỏi — ô cô B không đụng tới
    // thì đi qua. Một ô bị chặn là chặn cả lượt (400/403 trước khi ghi), để cô
    // không rơi vào cảnh nửa bản lưu, nửa bản không.
    for (const s of sach) {
      const cu = db.first('baocaohoctap_o', 'SELECT * FROM baocaohoctap_o WHERE banId = ? AND dongId = ?', [ban.id, s.dongId]);
      if (!cu) continue;
      if (cu.chu === s.chu && cu.muc === s.muc) continue;
      const khoa = khoaCua(cu.id);
      if (dangKhoa(khoa) && khoa.coGhi !== req.user.id) {
        return res.status(403).json({
          error: `Phần này do ${tenNguoi(khoa.coGhi) || 'cô khác'} ghi và đã khoá — nhờ quản lý cơ sở mở`,
          oId: cu.id, dongId: s.dongId,
        });
      }
    }

    const luc = ngay.bayGio();
    const mocKhoa = new Date().toISOString();
    db.tx(() => {
      for (const s of sach) {
        const cu = db.first('baocaohoctap_o', 'SELECT * FROM baocaohoctap_o WHERE banId = ? AND dongId = ?', [ban.id, s.dongId]);
        // Ô bị xoá trắng thì XOÁ hẳn bản ghi, không để lại một dòng rỗng. Một
        // ô rỗng nằm trong bảng sẽ khiến mọi phép đếm "đã điền mấy dòng" sau
        // này đếm sai theo hướng lạc quan. Khoá đi theo ô: ô mất thì khoá mất.
        if (!s.chu && !s.muc) {
          if (cu) { db.remove('baocaohoctap_o', cu.id); db.remove('baocaohoctap_o_khoa', cu.id, 'oId'); }
          continue;
        }
        let oId = cu ? cu.id : null;
        if (cu) {
          if (cu.chu === s.chu && cu.muc === s.muc) continue;   // không đổi thì không đụng, không nhận khoá
          db.update('baocaohoctap_o', cu.id, { chu: s.chu, muc: s.muc, capNhatLuc: luc });
        } else {
          oId = db.nextId('bco');
          db.insert('baocaohoctap_o', { id: oId, banId: ban.id, dongId: s.dongId, chu: s.chu, muc: s.muc, capNhatLuc: luc });
        }
        // NGƯỜI GHI (hoặc ghi lại sau khi mở khoá) NHẬN KHOÁ. Ô máy điền sẵn
        // chưa có khoá — cô đầu tiên sửa nó là người nhận. Chính chủ sửa lại
        // ô của mình thì khoá giữ nguyên.
        const khoa = khoaCua(oId);
        if (!khoa) {
          db.insert('baocaohoctap_o_khoa', { oId, coGhi: req.user.id, khoaLuc: mocKhoa, moKhoaBoi: null, moKhoaLuc: null });
        } else if (!dangKhoa(khoa)) {
          db.update('baocaohoctap_o_khoa', oId, { coGhi: req.user.id, khoaLuc: mocKhoa, moKhoaBoi: null, moKhoaLuc: null }, 'oId');
        }
      }
      const sua = { capNhatLuc: luc };
      if (b.tongHop !== undefined) sua.tongHop = chuoi(b.tongHop, TOI_DA_TONG_HOP);
      if (b.oLopLamGi !== undefined) sua.oLopLamGi = chuoi(b.oLopLamGi, TOI_DA_VIEC);
      if (b.oNhaChoiGi !== undefined) sua.oNhaChoiGi = chuoi(b.oNhaChoiGi, TOI_DA_VIEC);
      if (b.coKy !== undefined) sua.coKy = chuoi(b.coKy, TOI_DA_TEN);
      db.update('baocaohoctap_ban', ban.id, sua);
    });
    res.json({ ok: true, ban: banDayDu(db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [ban.id])) });
  });

  // CÔ CHỦ ĐỘNG GỬI CHO GIA ĐÌNH — QUY TẮC 3 và ranh giới ba lớp dữ liệu.
  //
  // Không có đường nào khác để một bản chuyển sang 'da-gui'. Không hẹn giờ,
  // không tự gửi khi đủ ô, không gửi cả nhóm một nút. Cô đọc lại từng bản rồi
  // mới bấm, vì bản đó mang tên con của một gia đình cụ thể.
  app.post('/api/baocaohoctap/ban/:id/gui', requireRole('teacher', 'admin'), (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    if (!coQuyenSoan(req.user, ban)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    if (chanNeuSaiChuongTrinh(res, req.user, ban.studentId, layMau(ban.mauId))) return;
    if (chanNeuNgungHoSo(res, ban.studentId)) return;
    if (ban.trangThai === 'da-gui') return res.json({ ok: true, daGuiTruocDo: true, ban: banDayDu(ban) });

    // Một bản trắng trơn gửi đi thì gia đình mở ra thấy một tờ giấy trắng
    // mang tên con mình. Đòi ít nhất một ô có chữ hoặc phần tổng hợp có chữ.
    const soO = db.count('SELECT COUNT(*) AS n FROM baocaohoctap_o WHERE banId = ?', [ban.id]);
    if (!soO && !String(ban.tongHop || '').trim()) {
      return res.status(400).json({ error: 'Báo cáo chưa có nội dung nào, cô ghi thêm rồi gửi nhé' });
    }

    // KHÔNG CÒN CHẶN GỬI VÌ THIẾU "Ở LỚP CÔ LÀM GÌ TIẾP / Ở NHÀ…" (chủ dự án
    // bỏ 02/12, phiếu thử báo cáo học tập). Lý do nguyên văn: "bỏ hẳn ở báo
    // cáo, cô cần thì sẽ tự cho thêm vào xong. lý giải vì hành động đó đã được
    // cô ghi rõ ở trong ảnh hay nhận xét trong hành trình của bé rồi." Cô cần
    // thì người soạn mẫu thêm một câu Trả lời dài vào mẫu. QUY TẮC 5 vẫn chốt ở
    // Hành trình học tập và Kế hoạch của bé. Hai cột cũ giữ nguyên: bản đã có
    // chữ ở đó vẫn hiện cho gia đình và vẫn ra tệp xuất.

    // ĐỢT 2 — "GỬI" LÀ GỬI QUẢN LÝ DUYỆT, KHÔNG PHẢI GỬI THẲNG GIA ĐÌNH.
    //
    // Bản vẫn sang 'da-gui' (khoá tay cô, như cũ), nhưng gia đình chỉ thấy
    // khi quản lý duyệt và tới ngày công bố — xem `giaDinhThay`. Quản lý
    // (admin) tự bấm gửi thì coi như duyệt luôn: một người, một tài khoản,
    // không bắt họ đi vòng sang thẻ Chờ duyệt để duyệt chính mình.
    //
    // "Quản lý" ở đây là người ĐƯỢC DUYỆT (`db.duyetBaoCaoDuoc`, góp ý 20/10
    // O4), không phải mọi tài khoản quản trị: duyệt-luôn-khi-gửi là một đường
    // duyệt, phải đứng sau cùng chốt chức vụ với đường /duyet.
    const luc = ngay.bayGio();
    const moc = new Date().toISOString();
    const laQuanLy = db.duyetBaoCaoDuoc(req.user);
    const ngayCongBo = laQuanLy ? docNgayCongBo((req.body || {}).ngayCongBo) : '';
    if (laQuanLy && ngayCongBo === null) {
      return res.status(400).json({ error: 'Ngày công bố chưa đúng dạng, ví dụ đúng: 2026-09-15' });
    }
    // Cambridge theo block (Đ281): lấy mục tiêu và mức lần cuối rồi chụp lại —
    // từ đây bản không đổi theo kế hoạch nữa. Kế hoạch của bé tắt thì giữ
    // mức đã lấy trước đó.
    const bb = banBlockCua(ban.id);
    db.tx(() => {
      if (bb && modules.dangBat('kehoachbe')) dongBoCam(ban, bb.keBlockId);
      db.update('baocaohoctap_ban', ban.id, { trangThai: 'da-gui', guiLuc: luc, capNhatLuc: luc });
      db.upsert('baocaohoctap_duyet', {
        banId: ban.id,
        trangThai: laQuanLy ? 'da-duyet' : 'cho-duyet',
        nguoiGui: req.user.id, guiLuc: moc,
        nguoiDuyet: laQuanLy ? req.user.id : null,
        duyetLuc: laQuanLy ? moc : null,
        yKien: '', ngayCongBo,
        // Gửi lại sau khi thu về là một BẢN MỚI với gia đình — báo lại một lần.
        daBaoLuc: null,
      }, ['banId']);
    });
    db.audit(req.user.id, 'baocaohoctap-gui', ban.studentId, {
      id: ban.id, tuNgay: ban.tuNgay, denNgay: ban.denNgay, duyetLuon: laQuanLy || undefined, ngayCongBo: ngayCongBo || undefined,
    });
    const sau = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [ban.id]);
    if (laQuanLy) baoNeuToiNgay(sau);
    // BÁO QUẢN LÝ CÓ BẢN CHỜ DUYỆT (Đ154). Trước đợt này cô gửi xong là im
    // lặng: quản lý chỉ biết khi tự mở đúng màn Báo cáo học tập ra. Huy hiệu
    // trên màn hình chính là dấu vết bền, tin đẩy này là dấu hiệu ngay.
    if (!laQuanLy) {
      const be = db.findStudent(ban.studentId);
      const m = layMau(ban.mauId);
      baoNhaTruong(ban.studentId, {
        loai: 'bao-cao-gui', nguoiTao: req.user.id,
        tieuDe: 'Có báo cáo học tập chờ duyệt',
        noiDung: `${tenNguoi(req.user.id) || 'Cô'} vừa gửi ${m ? m.ten : 'báo cáo'} của ${be ? be.name : 'một bé'}.`,
        hash: '#/baocaohoctap',
        tru: req.user.id,
      });
    }
    res.json({ ok: true, choDuyet: !laQuanLy, ban: banDayDu(sau) });
  });

  // Ngày công bố: để trống = hôm nay (giờ Việt Nam). Sai dạng thì trả null
  // để đường gọi báo lỗi, không lặng lẽ đổi thành hôm nay.
  function docNgayCongBo(v) {
    const s = String(v == null ? '' : v).trim();
    if (!s) return ngay.homNay();
    return NGAY_RE.test(s) ? s : null;
  }

  // QUẢN LÝ CƠ SỞ / HIỆU TRƯỞNG DUYỆT, VÀ CHỌN NGÀY CÔNG BỐ.
  //
  // Duyệt: bản giữ 'da-gui', dòng duyệt sang 'da-duyet' kèm `ngayCongBo`;
  // tới ngày (có thể là hôm nay) thì `baoNeuToiNgay` báo gia đình. Trả lại:
  // dòng duyệt 'tu-choi' kèm ý kiến, bản về 'nhap' cho cô sửa rồi gửi lại.
  app.post('/api/baocaohoctap/ban/:id/duyet', requireRole('admin'), (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    // DUYỆT BÁO CÁO LÀ PHÁN XÉT CHUYÊN MÔN, KHÔNG PHẢI BƯỚC HÀNH CHÍNH
    // (Đ198, việc 40). Lý do đầy đủ ở `db.duyetBaoCaoDuoc` trong lib/db.js.
    //
    // Câu từ chối nói rõ VIỆC NÀY CỦA AI, không chỉ nói "không được": văn
    // phòng đọc xong còn biết chuyển cho ai, thay vì đi hỏi vòng quanh.
    if (!db.duyetBaoCaoDuoc(req.user)) {
      return res.status(403).json({
        error: 'Duyệt báo cáo học tập là việc của quản lý cơ sở hoặc ban giám hiệu — '
          + 'người đọc được nhận định của cô về bé. Văn phòng vẫn xem được bản này bình thường.',
      });
    }
    if (!db.canAccessStudent(req.user, ban.studentId)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    const d = duyetCua(ban.id);
    if (ban.trangThai !== 'da-gui' || !d) {
      return res.status(400).json({ error: 'Bản này cô chưa gửi duyệt' });
    }
    const b = req.body || {};
    const quyet = String(b.quyetDinh || 'da-duyet');
    if (quyet !== 'da-duyet' && quyet !== 'tu-choi') {
      return res.status(400).json({ error: 'Quyết định phải là duyệt hoặc trả lại' });
    }
    const yKien = chuoi(b.yKien, TOI_DA_VIEC);
    const moc = new Date().toISOString();

    if (quyet === 'tu-choi') {
      if (!yKien) return res.status(400).json({ error: 'Trả lại thì ghi giúp cô một dòng vì sao nhé' });
      if (d.daBaoLuc) {
        return res.status(400).json({ error: 'Bản này gia đình đã nhận rồi. Cần sửa thì nhờ cô "Thu về nháp" trước.' });
      }
      db.tx(() => {
        db.update('baocaohoctap_duyet', ban.id, { trangThai: 'tu-choi', nguoiDuyet: req.user.id, duyetLuc: moc, yKien, ngayCongBo: '' }, 'banId');
        db.update('baocaohoctap_ban', ban.id, { trangThai: 'nhap', guiLuc: null, capNhatLuc: ngay.bayGio() });
      });
      db.audit(req.user.id, 'baocaohoctap-tra-lai', ban.studentId, { id: ban.id });
      baoCo(d, ban, req.user, quyet, yKien);
      return res.json({ ok: true, quyetDinh: quyet, ban: banDayDu(db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [ban.id])) });
    }

    // Đã báo gia đình rồi thì ngày công bố không đổi được nữa — đổi là làm
    // lời báo đã gửi thành nói dối.
    if (d.daBaoLuc) return res.status(400).json({ error: 'Bản này gia đình đã nhận rồi' });
    const ngayCongBo = docNgayCongBo(b.ngayCongBo);
    if (ngayCongBo === null) {
      return res.status(400).json({ error: 'Ngày công bố chưa đúng dạng, ví dụ đúng: 2026-09-15' });
    }
    db.update('baocaohoctap_duyet', ban.id, {
      trangThai: 'da-duyet', nguoiDuyet: req.user.id, duyetLuc: moc, yKien, ngayCongBo,
    }, 'banId');
    db.audit(req.user.id, 'baocaohoctap-duyet', ban.studentId, { id: ban.id, ngayCongBo });
    baoCo(d, ban, req.user, quyet, yKien);
    const daBao = baoNeuToiNgay(ban);
    res.json({ ok: true, quyetDinh: quyet, ngayCongBo, daBao, ban: banDayDu(ban) });
  });

  // MỞ KHOÁ MỘT Ô — việc của quản lý cơ sở.
  //
  // Sau khi mở, ô thuộc về mọi người cho tới khi có cô ghi tiếp — cô ấy nhận
  // khoá mới. Ghi lại ai mở, lúc nào.
  app.post('/api/baocaohoctap/o/:id/mo-khoa', requireRole('admin'), (req, res) => {
    const o = db.first('baocaohoctap_o', 'SELECT * FROM baocaohoctap_o WHERE id = ?', [req.params.id]);
    if (!o) return res.status(404).json({ error: 'Không tìm thấy ô này' });
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [o.banId]);
    if (!ban || !db.canAccessStudent(req.user, ban.studentId)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    const khoa = khoaCua(o.id);
    if (!dangKhoa(khoa)) return res.json({ ok: true, daMoTruocDo: true });
    db.update('baocaohoctap_o_khoa', o.id, { moKhoaBoi: req.user.id, moKhoaLuc: new Date().toISOString() }, 'oId');
    db.audit(req.user.id, 'baocaohoctap-mo-khoa-o', ban.studentId, { banId: ban.id, oId: o.id, coGhi: khoa.coGhi });
    res.json({ ok: true, ban: banDayDu(ban) });
  });

  // Thu về nháp. Gõ nhầm tên bé thì phải sửa được — Đ15 đã học bài này rồi.
  app.post('/api/baocaohoctap/ban/:id/thu-hoi', requireRole('teacher', 'admin'), (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    if (!coQuyenSoan(req.user, ban)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    if (!thuHoiDuoc(req.user, ban)) {
      const mau = layMau(ban.mauId);
      const ct = CT_CUA_LOAI[mau.loai];
      const tenLoai = (LOAI.find(l => l[0] === mau.loai) || [])[1] || 'Báo cáo này';
      return res.status(403).json({
        error: `${tenLoai} do ${(nhomCo.TEN_NHOM[ct] || 'cô phụ trách nhóm').toLowerCase()} soạn, `
          + 'nên cô ấy hoặc quản lý mới thu về nháp được. Bản cần sửa thì cô nhắn cô ấy giúp nhé.',
      });
    }
    const d = duyetCua(ban.id);
    const daCongBo = giaDinhThay(ban, d);
    const luc = ngay.bayGio();
    db.update('baocaohoctap_ban', ban.id, { trangThai: 'nhap', guiLuc: null, capNhatLuc: luc });
    db.audit(req.user.id, 'baocaohoctap-thu-hoi', ban.studentId, { id: ban.id });
    if (daCongBo) baoThuHoi(ban, d, req.user);
    res.json({ ok: true, ban: banDayDu(db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [ban.id])) });
  });

  // ------------------------------------- NỐI SANG KẾ HOẠCH CỦA BÉ (gợi ý)

  // Nhận xét cuối tháng cô đã ghi ở phân hệ Kế hoạch của bé, mang sang đây
  // dưới dạng GỢI Ý.
  //
  // ĐÂY LÀ VẾ "TỰ LINK QUA BÁO CÁO THÁNG" MÀ NHÀ TRƯỜNG YÊU CẦU, và nó cố ý
  // dừng lại ở chỗ mời chứ không tự điền. Cô ghi nhận xét trong Kế hoạch là
  // ghi cho mình và cho quản lý đọc — lớp 1 và lớp 2 của ba lớp dữ liệu. Báo
  // cáo gửi gia đình là lớp 3. Đổ thẳng chữ của lớp 1 sang lớp 3 là đúng thứ
  // CLAUDE.md gọi là chỗ dễ rò rỉ nhất, chỉ khác là rò rỉ qua một đường dẫn
  // do chính mình mở.
  //
  // Nên: máy chủ trả về chữ, màn hình hiện nút "Dùng câu này", cô bấm thì mới
  // vào ô, và cô sửa lại trước khi gửi. Cùng một hình dáng với luật AI gợi ý ≠
  // cô quyết định (QUY TẮC 3), dù chỗ này không có AI nào.
  app.get('/api/baocaohoctap/goi-y/:id', requireRole('teacher', 'admin'), (req, res) => {
    const ban = db.first('baocaohoctap_ban', 'SELECT * FROM baocaohoctap_ban WHERE id = ?', [req.params.id]);
    if (!ban) return res.status(404).json({ error: 'Không tìm thấy báo cáo này' });
    if (!coQuyenSoan(req.user, ban)) {
      return res.status(403).json({ error: 'Bé này không thuộc phạm vi của tài khoản' });
    }
    if (chanNeuSaiChuongTrinh(res, req.user, ban.studentId, layMau(ban.mauId))) return;

    // BƯỚC HAY QUÊN NHẤT, ĐÃ BỊ QUÊN BA LẦN (xem modules/README.md).
    //
    // Đọc bảng của phân hệ khác thì phải hỏi phân hệ đó có đang bật không.
    // Trường tắt Kế hoạch của bé mà đây vẫn đọc bảng của nó là một đường vòng
    // qua chốt chặn: tắt một phân hệ phải chặn được cả dữ liệu, không chỉ
    // giấu biểu tượng.
    if (!modules.dangBat('kehoachbe')) {
      return res.json({ bat: false, thang: '', goiY: [] });
    }

    // Kỳ báo cáo tháng nằm gọn trong một tháng thì lấy đúng tháng ấy. Kỳ dài
    // hơn (báo cáo 6 tháng) thì lấy tháng cuối kỳ — đó là lần nhìn lại gần
    // nhất, và cũng là lần cô còn nhớ rõ nhất.
    const thang = String(ban.denNgay || '').slice(0, 7);
    if (!THANG_RE.test(thang)) return res.json({ bat: true, thang: '', goiY: [] });

    const ke = db.first('kehoachbe_ke',
      'SELECT * FROM kehoachbe_ke WHERE studentId = ? AND thang = ?', [ban.studentId, thang]);

    // BÀI ĐÃ TÍCH LÀ CÁCH CÔ LẬP KẾ HOẠCH HẰNG THÁNG (góp ý 20/10, O3).
    //
    // Bản trước chỉ đọc ô gõ tay `kehoachbe_muc`, nên kế hoạch lập bằng cách
    // tích bài — cách trường đang dùng — luôn ra "chưa có nhận xét nào". Gộp
    // bài theo góc: một gợi ý mỗi góc, mang tên bài kèm nhãn cô đã tích, và
    // nhận xét cuối tháng của từng bài nếu cô đã ghi.
    // Chỉ góc của đúng chương trình: báo cáo tháng không mời chữ Cambridge
    // (Đ281). Loại không khai bộ lọc thì mời mọi góc như trước.
    const mauBan = layMau(ban.mauId);
    const gocMoi = (mauBan && GOC_DIEN_CUA_LOAI[mauBan.loai]) || (() => true);
    const bai = ke ? db.all('kehoachbe_muc_bai',
      `SELECT mb.*, b.ten AS ten, b.gocLinhVuc AS gocLinhVuc
         FROM kehoachbe_muc_bai mb LEFT JOIN kehoachbe_baihoc b ON b.id = mb.baiHocId
        WHERE mb.keId = ? ORDER BY mb.rowid`, [ke.id]).filter(m => m.ten && gocMoi(m.gocLinhVuc)) : [];
    const theoGoc = new Map();
    for (const m of bai) {
      if (!theoGoc.has(m.gocLinhVuc)) theoGoc.set(m.gocLinhVuc, []);
      theoGoc.get(m.gocLinhVuc).push(m);
    }
    const goiYBai = [...theoGoc].map(([goc, ds]) => ({
      loai: 'bai',
      gocLinhVuc: goc,
      tenGoc: TEN_GOC[goc] || '',
      noiDung: ds.map(m => (NHAN[m.nhan] ? `${m.ten} (${NHAN[m.nhan]})` : m.ten)).join(', '),
      nhanXet: ds.filter(m => String(m.nhanXet || '').trim())
        .map(m => `${m.ten}: ${m.nhanXet.trim()}`).join('\n'),
      ketQua: '',
      tiepTucThangSau: ds.some(m => !!m.tiepTucThangSau),
    }));

    const muc = ke ? db.all('kehoachbe_muc',
      'SELECT * FROM kehoachbe_muc WHERE keId = ? ORDER BY rowid', [ke.id]).filter(m => gocMoi(m.gocLinhVuc)) : [];
    res.json({
      bat: true,
      thang,
      goiY: goiYBai.concat(muc
        .filter(m => String(m.nhanXet || '').trim() || String(m.noiDung || '').trim())
        .map(m => ({
          gocLinhVuc: m.gocLinhVuc,
          tenGoc: TEN_GOC[m.gocLinhVuc] || '',
          noiDung: m.noiDung,
          nhanXet: m.nhanXet,
          ketQua: m.ketQua,
          tiepTucThangSau: !!m.tiepTucThangSau,
        }))),
    });
  });
  // =========================================================================
  // ĐỒNG HỒ ĐỊNH GIỜ VÀ HUY HIỆU (Đ154)
  // =========================================================================

  // TỚI NGÀY CÔNG BỐ THÌ BÁO GIA ĐÌNH — không chờ ai mở màn nào.
  //
  // Chạy lại được nhiều lần: `baoNeuToiNgay` tự chặn bằng cột `daBaoLuc`, nên
  // máy chủ khởi động lại năm lần trong một buổi cũng chỉ gửi đúng một tin.
  // Trần 500 bản một lượt: một trường mầm non ba cơ sở không bao giờ chạm tới,
  // còn nếu chạm thì lượt sau 15 phút nữa quét tiếp — thà chậm hơn là một câu
  // truy vấn không có trần.
  henGio.dangKy('baocaohoctap:toi-ngay-cong-bo', () => {
    if (!modules.dangBat('baocaohoctap')) return;
    const ds = db.all('baocaohoctap_ban',
      `SELECT b.* FROM baocaohoctap_ban b
         JOIN baocaohoctap_duyet d ON d.banId = b.id
        WHERE b.trangThai = 'da-gui' AND d.trangThai = 'da-duyet'
          AND (d.daBaoLuc IS NULL OR d.daBaoLuc = '')
          AND d.ngayCongBo <> '' AND d.ngayCongBo <= ?
        ORDER BY d.ngayCongBo LIMIT 500`, [ngay.homNay()]);
    for (const ban of ds) baoNeuToiNgay(ban);
  });

  // HUY HIỆU: số bản đang chờ CHÍNH NGƯỜI NÀY duyệt.
  //
  // Chỉ quản trị mới duyệt được nên chỉ quản trị mới có con số. Lọc từng bản
  // bằng `canAccessStudent` — cùng một luật với màn Chờ duyệt, để con số trên
  // ô và số dòng trong màn không bao giờ nói khác nhau.
  huyHieu.dangKy('baocaohoctap', (user) => {
    if (!user || user.role !== 'admin') return 0;
    const cv = db.chucVu(user);
    if (cv !== null && !baoNT.CHUC_VU_NHAN.includes(cv)) return 0;
    return db.all('baocaohoctap_ban',
      `SELECT b.studentId FROM baocaohoctap_ban b
         JOIN baocaohoctap_duyet d ON d.banId = b.id
        WHERE b.trangThai = 'da-gui' AND d.trangThai = 'cho-duyet'
        ORDER BY d.guiLuc DESC LIMIT ${GIOI_HAN_DANH_SACH}`)
      .filter(b => db.canAccessStudent(user, b.studentId)).length;
  });
};
