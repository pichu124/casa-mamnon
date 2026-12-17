// Sổ đăng ký phân hệ.
//
// Mỗi phân hệ của ứng dụng được khai báo ở đây kèm đường dẫn API của nó. Nhà
// trường bật/tắt từng phân hệ trong trang quản trị: tắt là ẩn khỏi màn hình
// chính, chặn luôn đường dẫn giao diện VÀ chặn cả API — nếu chỉ giấu giao diện
// thì người biết đường vẫn gọi thẳng API lấy được dữ liệu.
//
// Muốn thêm phân hệ hoàn toàn mới mà không đụng vào mã của các phân hệ đang
// chạy: tạo một thư mục trong `modules/`, xem hướng dẫn ở `modules/README.md`.
//
// ---------------------------------------------------------------------------
// VÌ SAO BA PHÂN HỆ NÀY TẮT SẴN — VÀ PHÂN HỆ THỨ TƯ ĐÃ ĐI ĐÂU
// ---------------------------------------------------------------------------
//
// Ba phân hệ, hai lý do khác nhau, cùng một cách xử lý.
//
//   "Nề nếp" và "Báo cáo" — kế thừa nguyên vẹn từ app 1 (trường tiểu học) và
//   cả hai đi ngược QUY TẮC 4 của `CLAUDE.md` theo đúng cái cách mà quy tắc đó
//   cấm. Chi tiết từng màn hình và từng con số ghi ở `docs/TIEN-DO.md` phần N3
//   — cố ý KHÔNG chép lại vào đây, vì để mô tả cho đủ thì phải trích nguyên mấy
//   cụm từ mà chính `test/quy-tac-4.test.mjs` đang canh.
//
//   "Xe buýt" — nhà trường không dùng: trường không có tuyến đưa đón.
//
// Nhà trường quyết tắt cả ba.
//
// TẮT, KHÔNG XÓA — và đó là một khác biệt có chủ ý:
//
//   • Màn hình biến mất, đường dẫn giao diện bị chặn, API trả 404.
//   • DỮ LIỆU GIỮ NGUYÊN. Bảng của chúng không bị đụng tới một dòng nào.
//   • Nhà trường bật lại được bất cứ lúc nào ở Quản trị → Tính năng.
//
// Đây là bước 1 trong ba bước "bỏ một tính năng" của `CLAUDE.md`, và cả ba VẪN
// ĐỨNG Ở BƯỚC 1: "Nề nếp" và "Báo cáo" chờ hỏi lại nhà trường, "Xe buýt" chủ dự
// án giữ. Bước 2 (xóa hẳn mã, vẫn giữ bảng dữ liệu) chưa làm với cái nào trong
// ba. Món nợ mà `test/quy-tac-4.test.mjs` đang đếm KHÔNG đổi vì tắt — bài canh
// đó soi MÃ NGUỒN, không soi trạng thái bật/tắt. Nó chỉ về 0 ở bước 2.
//
// "NHẬN XÉT" ĐÃ QUA BƯỚC 2 (Đ252, chủ dự án duyệt 12/11)
//
//   Khối này từng nói về BỐN phân hệ. Cái thứ tư là "Nhận xét": cô viết một
//   đoạn ĐÁNH GIÁ bé mỗi ngày — di sản của app tiểu học. Chỗ của nó ở app 2 do
//   "Ghi nhanh" thay, mà Ghi nhanh làm việc khác hẳn: cô mô tả điều ĐÃ THẤY,
//   không phán xét (QUY TẮC 1). Nhà trường bảo bỏ (docs/PHAN-HOI-TRUONG-0709.md
//   mục BO-01); nó tắt sẵn từ 27/08.
//
//   ĐÃ GỠ: mục `nhanxet` trong bảng CORE bên dưới, `routes/remarks.js`,
//   `public/js/views/remarks.js`.
//   GIỮ NGUYÊN: bảng `remarks` trong `lib/schema.sql` cùng từng dòng nhà trường
//   đã có, và dòng cài đặt cũ của `nhanxet` trong `module_settings`.
//
//   Gỡ HẲN mục khỏi CORE chứ không dựa vào `kiemTraThieuCaiDat` ("thiếu tệp thì
//   tạm ẩn"): để mục lại thì Quản trị → Tính năng mang mãi một dòng báo "chưa
//   cài đặt" mà không nút nào chữa được. `test/da-go-nhan-xet.test.mjs` canh cả
//   hai vế — mã hết thật, dữ liệu còn nguyên.
//
// GĐ 2 sẽ thay chỗ của "Nề nếp" và "Báo cáo" bằng hành trình học tập theo
// triết lý CASA: cô kể lại điều đã quan sát được ở bé.
const fs = require('fs');
const path = require('path');
const db = require('./db');

const MODULES_DIR = path.join(__dirname, '..', 'modules');

// ĐƯỜNG DẪN TỆP GIAO DIỆN CỦA PHÂN HỆ, KÈM DẤU PHIÊN BẢN.
//
// VÌ SAO PHẢI CÓ DẤU PHIÊN BẢN
//
// `public/sw.js` phục vụ tài nguyên tĩnh theo lối "trả bản đã lưu NGAY, cập
// nhật ngầm cho lần sau". Với tệp trong `public/` thì không sao: quy định của
// CLAUDE.md bắt tăng số `VERSION` mỗi lần sửa `public/`, mà đổi VERSION là đổi
// tên kho đệm, tức là dọn sạch bản cũ.
//
// Nhưng `modules/<mã>/view.js` KHÔNG nằm trong `public/`. Tám lần sửa màn hình
// phân hệ vừa qua không chạm một tệp `public/` nào, nên VERSION không đổi, nên
// điện thoại đã cài app giữ bản cũ — và giữ MÃI, vì "cập nhật ngầm cho lần sau"
// chỉ có tác dụng ở lần mở app sau, mà lần nào cũng lại trả bản cũ trước.
//
// Cô sẽ báo "sửa rồi mà máy em vẫn thế", và không ai đoán ra vì sao.
//
// Dùng thời điểm sửa tệp làm dấu: sửa tệp là đổi đường dẫn, đổi đường dẫn là
// kho đệm không có bản nào khớp nên buộc phải tải mới. Không cần ai nhớ tăng
// số gì cả — đó là điểm mạnh so với việc thêm một quy định nữa cho người.
function duongDanView(thuMuc, ten) {
  const tep = path.join(thuMuc, 'view.js');
  if (!fs.existsSync(tep)) return null;
  let dau = '';
  try { dau = String(Math.floor(fs.statSync(tep).mtimeMs)); } catch (_) { /* không đọc được thì thôi */ }
  return `/modules/${ten}/view.js${dau ? `?v=${dau}` : ''}`;
}

// ---------------------------------------------------------------------------
// Các phân hệ lõi, đi kèm sẵn với ứng dụng
// ---------------------------------------------------------------------------
const CORE = [
  {
    key: 'hocsinh', name: 'Hồ sơ của bé', desc: 'Hồ sơ của bé và danh sách bé theo nhóm',
    hash: '#/student', view: 'student', icon: 'student',
    bg: 'linear-gradient(135deg,#5b6ceb,#3f4fd8)',
    // '/api/students' PHẢI ĐỨNG ĐẦU: `tepRoute()` suy tên tệp route ra từ
    // api[0] ('/api/students' → 'students.js'). Đảo thứ tự là phân hệ Hồ sơ bé
    // bị đánh dấu "thiếu tệp routes/dong-y.js" rồi tự ẩn khỏi ứng dụng.
    //
    // '/api/dong-y' viết trong routes/students.js nhưng trước nay KHÔNG thuộc
    // vùng api của phân hệ nào. Hai chốt chặn cùng mù với nó: `chanApiDaTat`
    // duyệt vùng api rồi mới `next()`, nên đường vô chủ rơi thẳng qua — tắt
    // phân hệ Hồ sơ bé cũng không tắt được nó; và `kiemTraDuongDan` chỉ từ chối
    // phân hệ cắm thêm khi đường của nó ĐỤNG một vùng đã khai, nên đường không
    // ai khai thì một phân hệ mới chiếm được, và giấy đồng ý của gia đình đổi
    // chủ mà không ai báo.
    api: ['/api/students', '/api/dong-y'], roles: ['parent', 'teacher', 'admin'],
    required: true,   // là xương sống của ứng dụng, không cho tắt
  },
  {
    key: 'diemdanh', name: 'Điểm danh', desc: 'Điểm danh hằng ngày và lịch đi học của bé',
    hash: '#/attendance', view: 'attendance', icon: 'attendance',
    bg: 'linear-gradient(135deg,#38a1f7,#1f7ae0)',
    api: ['/api/attendance'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'xinphep', name: 'Xin phép', desc: 'Gia đình gửi đơn xin nghỉ, văn phòng duyệt',
    hash: '#/leave', view: 'leave', icon: 'leave',
    bg: 'linear-gradient(135deg,#f36f95,#e0476f)',
    api: ['/api/leave'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'thucdon', name: 'Thực đơn', desc: 'Thực đơn bữa ăn ở trường theo tuần',
    hash: '#/menu', view: 'menu', icon: 'menu',
    bg: 'linear-gradient(135deg,#f7a145,#ef7d1a)',
    api: ['/api/menu'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'tkb', name: 'Lịch sinh hoạt', desc: 'Một ngày ở nhóm: đón bé, ăn, ngủ trưa, chơi, trả bé',
    hash: '#/timetable', view: 'timetable', icon: 'timetable',
    bg: 'linear-gradient(135deg,#a86ef5,#8a46e8)',
    api: ['/api/timetable'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'baocao', name: 'Báo cáo', desc: 'Kết quả học tập theo học kỳ',
    hash: '#/reports', view: 'reports', icon: 'report',
    bg: 'linear-gradient(135deg,#f0b429,#dd9505)',
    api: ['/api/reports'], roles: ['parent', 'teacher', 'admin'],
    // TẮT SẴN — xem khối "VÌ SAO BA PHÂN HỆ NÀY TẮT SẴN" ở đầu tệp.
    defaultEnabled: false,
  },
  {
    key: 'xebuyt', name: 'Xe buýt', desc: 'Tuyến xe đưa đón và hành trình',
    hash: '#/bus', view: 'bus', icon: 'bus',
    bg: 'linear-gradient(135deg,#3f8ef7,#2b6cd9)',
    api: ['/api/bus'], roles: ['parent', 'teacher', 'admin'],
    // TẮT SẴN — xem khối "VÌ SAO BA PHÂN HỆ NÀY TẮT SẴN" ở đầu tệp.
    defaultEnabled: false,
  },
  {
    key: 'nenep', name: 'Nề nếp', desc: 'Ghi nhận nề nếp hằng ngày',
    hash: '#/conduct', view: 'conduct', icon: 'conduct',
    bg: 'linear-gradient(135deg,#f2635c,#dd3f38)',
    api: ['/api/conduct'], roles: ['parent', 'teacher', 'admin'],
    // TẮT SẴN — xem khối "VÌ SAO BA PHÂN HỆ NÀY TẮT SẴN" ở đầu tệp.
    defaultEnabled: false,
  },
  {
    key: 'khaosat', name: 'Khảo sát', desc: 'Lấy ý kiến phụ huynh',
    hash: '#/surveys', view: 'surveys', icon: 'survey',
    bg: 'linear-gradient(135deg,#f7c948,#eda810)',
    api: ['/api/surveys'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'yte', name: 'Sức khỏe', desc: 'Hồ sơ sức khỏe, cân đo định kỳ, sự cố y tế',
    hash: '#/health', view: 'health', icon: 'health',
    bg: 'linear-gradient(135deg,#3ecf6e,#22aa4e)',
    api: ['/api/health'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'danthuoc', name: 'Dặn thuốc', desc: 'Gia đình dặn thuốc, cô xác nhận',
    hash: '#/medicine', view: 'medicine', icon: 'medicine',
    bg: 'linear-gradient(135deg,#ec5f8c,#d63868)',
    api: ['/api/medicine'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'album', name: 'Album ảnh', desc: 'Ảnh hoạt động của nhóm',
    hash: '#/albums', view: 'albums', icon: 'album',
    bg: 'linear-gradient(135deg,#b06ef0,#9146d8)',
    api: ['/api/albums'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'kehoach', name: 'Kế hoạch giáo dục', desc: 'Chủ đề và kế hoạch từng tháng',
    hash: '#/plans', view: 'plans', icon: 'plan',
    bg: 'linear-gradient(135deg,#2fbfae,#0f9d8d)',
    api: ['/api/plans'], roles: ['parent', 'teacher', 'admin'],
    // GẤP VÀO MÀN LỊCH SINH HOẠT VỚI MỌI VAI (Đ148).
    //
    // Nhà trường 10/09: "bỏ newsletter: gộp phần kế hoạch giáo dục và lịch sinh
    // hoạt vào 1 tab tên là Lịch sinh hoạt, trong đó có đủ 2 nội dung là Kế
    // hoạch giáo dục và Lịch sinh hoạt".
    //
    // Ô vuông trên trang chủ biến đi; nội dung thì không đi đâu cả — nó nằm ở
    // phần thứ hai của màn Lịch sinh hoạt. `#/plans` vẫn mở được, `/api/plans`
    // không đổi một chữ, và bảng `edu_plans` giữ nguyên. Nhà trường tắt Lịch
    // sinh hoạt thì ô này hiện lại ngay: trang chủ chỉ gấp khi màn đích ĐANG
    // mở được với người này (xem `gopVaoManKhac` ở views/dashboard.js).
    gopVao: { view: 'timetable', vai: ['parent', 'teacher', 'admin'] },
  },
  {
    key: 'hocsinhcu', name: 'Hồ sơ con đã ra trường',
    desc: 'Hồ sơ của con đã rời trường, tra cứu trong 12 tháng',
    hash: '#/hocsinh-cu', view: 'hocsinhcu', icon: 'student',
    bg: 'linear-gradient(135deg,#8a94a6,#5d6779)',
    api: ['/api/hocsinh-cu'], roles: ['parent'],
    // TẮT SẴN — phân hệ này là của app 1 và nội dung nó bày ra là của tiểu học.
    //
    // Nó nằm trong danh sách lõi, vai `parent`, và KHÔNG có dòng này, tức là nó
    // BẬT SẴN cho mọi gia đình. Màn của nó dựng mục "Học bạ", "Học kỳ", và in
    // điểm từng môn — đúng thứ QUY TẮC 4 cấm, ngay trên màn hình phụ huynh.
    //
    // Cùng cách xử lý với Xe buýt (A2): tắt sẵn, DỮ LIỆU
    // GIỮ NGUYÊN, bật lại được bất cứ lúc nào. Màn hình cũng đã gỡ phần điểm,
    // nên trường có bật lên thì cũng không còn con số nào về một đứa trẻ.
    defaultEnabled: false,
  },
  {
    key: 'namhoccu', name: 'Năm học trước',
    desc: 'Thông báo, kế hoạch, khảo sát, lịch sinh hoạt của nhóm con từng học',
    hash: '#/namhoccu', view: 'namhoccu', icon: 'plan',
    bg: 'linear-gradient(135deg,#7e8aa0,#4f5a6e)',
    api: ['/api/namhoccu'], roles: ['parent'],
    // Góp ý của trường 18/11: gia đình ít khi mở, ô này chỉ làm dài trang chủ.
    // Phân hệ vẫn bật, dữ liệu và API giữ nguyên; lối vào ở Cài đặt (ô chọn
    // năm học và thẻ "Phần việc khác").
    anKhoiTrangChu: true,
  },
  // Hai phân hệ dưới nằm ở thanh điều hướng chứ không ở lưới biểu tượng.
  {
    key: 'thongbao', name: 'Thông báo', desc: 'Thông báo của trường và của nhóm',
    hash: '#/notifications', view: 'notifications', icon: 'bell', nav: true,
    bg: 'linear-gradient(135deg,#4f7ef7,#3558d4)',
    // '/api/push' (Đ137): đăng ký nhận thông báo đẩy — đi cùng phân hệ Thông
    // báo, tắt Thông báo là tắt luôn đường đẩy.
    api: ['/api/notifications', '/api/push'], roles: ['parent', 'teacher', 'admin'],
  },
  {
    key: 'nhantin', name: 'Nhắn tin', desc: 'Trao đổi riêng giữa cô và gia đình',
    hash: '#/messages', view: 'messages', icon: 'chat', nav: true,
    bg: 'linear-gradient(135deg,#2ec9a5,#14a984)',
    api: ['/api/messages'], roles: ['parent', 'teacher', 'admin'],
  },
];

// Những đường dẫn thuộc về hệ thống, không bao giờ bị chặn bởi việc tắt phân hệ.
const HE_THONG = ['/api/auth/', '/api/dashboard/', '/api/admin/', '/api/accounts/',
  '/api/schoolyear/', '/api/modules'];

// ---------------------------------------------------------------------------
// Cô lập lỗi
//
// Một phân hệ hỏng — dù là phân hệ lõi hay phân hệ mới cắm thêm — chỉ được phép
// làm chính nó ngưng hoạt động. Đánh dấu lỗi ở đây sẽ khiến phân hệ đó biến khỏi
// màn hình người dùng, API của nó trả 503, còn trang quản trị nêu rõ lý do.
// ---------------------------------------------------------------------------

// Tệp route tương ứng của một phân hệ lõi, suy ra từ đường dẫn API đầu tiên:
// '/api/attendance' → 'attendance.js'
function tepRoute(m) {
  const p = (m.api || [])[0] || '';
  const ten = p.replace(/^\/api\//, '').split('/')[0];
  return ten ? `${ten}.js` : null;
}

// Phân hệ lõi nào bị gỡ mất tệp xử lý thì đánh dấu luôn là chưa cài đặt, để nó
// không hiện ra một biểu tượng bấm vào chẳng có gì.
function kiemTraThieuCaiDat(routesDir) {
  for (const m of CORE) {
    const tep = tepRoute(m);
    if (tep && !fs.existsSync(path.join(routesDir, tep))) {
      m.loi = `chưa cài đặt (thiếu tệp routes/${tep})`;
      console.warn(`Phân hệ "${m.key}" thiếu tệp routes/${tep} — tạm ẩn khỏi ứng dụng.`);
    }
  }
}

// Đánh dấu lỗi cho phân hệ lõi dùng tệp route này. Dùng khi tệp đó nạp không được.
function danhDauLoiTheoTep(tenTep, thongDiep) {
  const trung = CORE.filter(m => tepRoute(m) === tenTep);
  trung.forEach(m => { m.loi = thongDiep; });
  return trung.map(m => m.key);
}

// ---------------------------------------------------------------------------
// Phân hệ mở rộng: mỗi thư mục con trong modules/ là một phân hệ cắm thêm
// ---------------------------------------------------------------------------
let MO_RONG = [];

function napMoRong() {
  MO_RONG = [];
  if (!fs.existsSync(MODULES_DIR)) return MO_RONG;

  for (const ten of fs.readdirSync(MODULES_DIR).sort()) {
    const thuMuc = path.join(MODULES_DIR, ten);
    if (!fs.statSync(thuMuc).isDirectory()) continue;
    const metaFile = path.join(thuMuc, 'module.json');
    if (!fs.existsSync(metaFile)) continue;

    try {
      const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
      if (!meta.key || !meta.name) {
        console.warn(`Bỏ qua phân hệ "${ten}": module.json thiếu key hoặc name`);
        continue;
      }
      if (CORE.some(m => m.key === meta.key) || MO_RONG.some(m => m.key === meta.key)) {
        console.warn(`Bỏ qua phân hệ "${ten}": mã "${meta.key}" đã được dùng`);
        continue;
      }
      const api = meta.api || [`/api/${meta.key}`];
      const dungCho = kiemTraDuongDan(api);
      if (dungCho) {
        console.warn(`Bỏ qua phân hệ "${ten}": ${dungCho}`);
        continue;
      }
      MO_RONG.push({
        ...meta,
        thuMuc,
        moRong: true,
        api,
        roles: meta.roles || ['parent', 'teacher', 'admin'],
        view: meta.view || meta.key,
        viewUrl: duongDanView(thuMuc, ten),
        defaultEnabled: meta.defaultEnabled !== false,
      });
    } catch (err) {
      console.warn(`Bỏ qua phân hệ "${ten}": ${err.message}`);
    }
  }
  return MO_RONG;
}

// Đường dẫn API của phân hệ mới phải nằm gọn trong vùng riêng của nó, không được
// chồng lên vùng của phân hệ đang chạy. Trả về chuỗi lý do nếu không hợp lệ.
function kiemTraDuongDan(api) {
  if (!Array.isArray(api) || !api.length) return 'thiếu khai báo "api"';
  for (const p of api) {
    if (typeof p !== 'string' || !/^\/api\/[a-z0-9-]+$/i.test(p)) {
      return `đường dẫn "${p}" không hợp lệ, phải có dạng /api/<mã>`;
    }
    if (HE_THONG.some(x => p === x || p.startsWith(x) || x.startsWith(p + '/'))) {
      return `đường dẫn "${p}" thuộc về hệ thống`;
    }
    const dungCua = [...CORE, ...MO_RONG].find(m =>
      (m.api || []).some(q => q === p || p.startsWith(q + '/') || q.startsWith(p + '/')));
    if (dungCua) return `đường dẫn "${p}" đã thuộc về phân hệ "${dungCua.name}"`;
  }
  return null;
}

// Phân hệ mới chỉ được tạo bảng của riêng nó. Một câu lệnh DROP hay ALTER lọt vào
// đây là đủ để xóa sổ dữ liệu của phần đang chạy, nên chặn ngay từ đầu thay vì
// tin rằng người viết phân hệ luôn cẩn thận.
function kiemTraSchema(sql, key) {
  const ma = key.toLowerCase();
  const cuaMinh = (ten) => ten === ma || ten.startsWith(ma + '_');
  const sach = sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

  for (const cau of sach.split(';').map(s => s.trim()).filter(Boolean)) {
    const m = cau.match(/^CREATE\s+(?:UNIQUE\s+)?(TABLE|INDEX|VIEW|TRIGGER)\s+IF\s+NOT\s+EXISTS\s+["'`]?([a-z0-9_]+)["'`]?/i);
    if (!m) {
      throw new Error(
        'schema.sql chỉ được dùng CREATE TABLE/INDEX/VIEW/TRIGGER IF NOT EXISTS. ' +
        `Câu lệnh bị từ chối: "${cau.split('\n')[0].slice(0, 60)}…"`);
    }
    const loai = m[1].toUpperCase();
    const ten = m[2].toLowerCase();

    if (loai === 'TABLE' || loai === 'VIEW') {
      if (!cuaMinh(ten)) {
        throw new Error(
          `bảng "${ten}" phải đặt tên bắt đầu bằng "${key}_" để không đụng dữ liệu của phân hệ khác`);
      }
      continue;
    }

    // Chỉ mục và trigger: điều quan trọng là nó gắn vào bảng NÀO. Gắn vào bảng
    // của phân hệ khác là đường để phá dữ liệu đang chạy.
    const bang = (cau.match(/\bON\s+["'`]?([a-z0-9_]+)["'`]?/i) || [])[1];
    if (!bang || !cuaMinh(bang.toLowerCase())) {
      throw new Error(
        `${loai === 'INDEX' ? 'chỉ mục' : 'trigger'} "${ten}" gắn vào bảng "${bang || '?'}" ` +
        `không thuộc phân hệ này — chỉ được gắn vào bảng bắt đầu bằng "${key}_"`);
    }
    if (!ten.includes(ma)) {
      throw new Error(
        `${loai === 'INDEX' ? 'chỉ mục' : 'trigger'} "${ten}" phải có "${key}" trong tên ` +
        'để không trùng tên với phân hệ khác');
    }
  }
}

// Bọc `app` lại trước khi giao cho phân hệ mới: nó chỉ đăng ký được đường dẫn
// trong vùng đã khai báo. Nhờ vậy một phân hệ viết sai không thể vô tình chiếm
// mất đường dẫn của phân hệ đang chạy.
function appHanChe(app, m) {
  const vung = m.api || [];
  const trongVung = (p) => typeof p === 'string' &&
    vung.some(x => p === x || p.startsWith(x + '/'));
  const boc = {};
  for (const cach of ['get', 'post', 'put', 'patch', 'delete', 'all', 'use']) {
    boc[cach] = (duongDan, ...rest) => {
      if (!trongVung(duongDan)) {
        throw new Error(
          `chỉ được đăng ký đường dẫn bắt đầu bằng ${vung.join(' hoặc ')}, ` +
          `nhưng phân hệ này đăng ký "${duongDan}"`);
      }
      return app[cach](duongDan, ...rest);
    };
  }
  return boc;
}

// Tạo bảng riêng của phân hệ mở rộng (nếu có) rồi nạp các đường dẫn API của nó.
// Lỗi ở một phân hệ mở rộng không được làm sập cả ứng dụng — đây chính là điều
// bảo đảm "thêm cái mới không ảnh hưởng cái đang chạy".
function napApiMoRong(app) {
  const ketQua = [];
  for (const m of MO_RONG) {
    try {
      const schemaFile = path.join(m.thuMuc, 'schema.sql');
      if (fs.existsSync(schemaFile)) {
        const sql = fs.readFileSync(schemaFile, 'utf8');
        kiemTraSchema(sql, m.key);   // chặn trước khi chạy, không sửa sai sau khi đã mất dữ liệu
        db.sqlite.exec(sql);
      }
      const routesFile = path.join(m.thuMuc, 'routes.js');
      if (fs.existsSync(routesFile)) {
        const fn = require(routesFile);
        if (typeof fn === 'function') fn(appHanChe(app, m), { db, modules: module.exports });
      }
      ketQua.push({ key: m.key, ok: true });
    } catch (err) {
      m.loi = err.message;
      console.error(`Phân hệ "${m.key}" không nạp được: ${err.message}`);
      console.error('  Các phân hệ khác vẫn chạy bình thường.');
      ketQua.push({ key: m.key, ok: false, error: err.message });
    }
  }
  return ketQua;
}

// ---------------------------------------------------------------------------
// Trạng thái bật/tắt
// ---------------------------------------------------------------------------

function tatCa() {
  return [...CORE, ...MO_RONG];
}

function timTheoKey(key) {
  return tatCa().find(m => m.key === key);
}

// Đọc trạng thái đã lưu; phân hệ chưa có bản ghi thì lấy mặc định.
function trangThai() {
  const rows = db.all('module_settings', 'SELECT * FROM module_settings');
  const luu = new Map(rows.map(r => [r.moduleKey, !!r.enabled]));
  const out = {};
  for (const m of tatCa()) {
    out[m.key] = m.required ? true
      : (luu.has(m.key) ? luu.get(m.key) : m.defaultEnabled !== false);
  }
  return out;
}

function dangBat(key) {
  const m = timTheoKey(key);
  if (!m) return false;
  if (m.required) return true;
  if (m.loi) return false;           // phân hệ lỗi thì coi như tắt
  return trangThai()[key] === true;
}

function datTrangThai(key, bat) {
  const m = timTheoKey(key);
  if (!m) throw new Error('Không tìm thấy phân hệ');
  if (m.required && !bat) throw new Error(`Phân hệ "${m.name}" là phần lõi, không thể tắt`);
  db.upsert('module_settings', {
    moduleKey: key,
    enabled: bat ? 1 : 0,
    updatedAt: new Date().toISOString(),
  }, ['moduleKey']);
  return true;
}

// Danh sách phân hệ mà một người dùng nhìn thấy, đã lọc theo vai trò và trạng thái.
// Phân hệ có nằm trong phần việc của chức vụ này không.
//
// Tách ra khỏi `choNguoiDung` để `viSaoKhongThay` bên dưới hỏi ĐÚNG câu hỏi
// đó, không phải một bản chép gần giống. Hai bản chép rồi sẽ trôi khỏi nhau,
// và lúc đó màn hình sẽ nói một lý do khác với lý do thật.
//
// Chức vụ chỉ mở một ĐƯỜNG CON (`/api/nhansu/ho-so/toi`) vẫn được tính là có
// phân hệ khi đường con ấy nằm dưới đường CHÍNH của phân hệ (`api[0]`, chỗ màn
// hình của nó gọi tới). Đường con dưới đường PHỤ thì không: kế toán có
// `/api/push/dang-ky` để bật thông báo trên máy mình, nhưng không đọc được
// `/api/notifications` — tính cả đường phụ là vẽ ô Thông báo mà bấm vào chỉ
// ra màn lỗi (Đ289, vai-quan-ly-1).
function trongPhanViec(cho, m) {
  if (!cho) return true;
  return (m.api || []).some((a, i) => cho.some(x => a === x || a.startsWith(`${x}/`)
    || (i === 0 && x.startsWith(`${a}/`))));
}

function choNguoiDung(user) {
  const tt = trangThai();
  // Ô vuông của phân hệ nằm ngoài phần việc của chức vụ thì ẨN LUÔN. Chốt chặn
  // thật vẫn là `chanApiNgoaiChucVu` ở tầng API — chỗ này chỉ để người dùng
  // không bấm vào một ô rồi nhận câu từ chối.
  const cho = db.apiChoPhep(user);
  return tatCa()
    .filter(m => tt[m.key] && !m.loi && (!m.roles || m.roles.includes(user.role)) && trongPhanViec(cho, m))
    .map(m => ({
      key: m.key, name: m.name, hash: m.hash, view: m.view,
      icon: m.icon, emoji: m.emoji, bg: m.bg,
      nav: !!m.nav, moRong: !!m.moRong, viewUrl: m.viewUrl || null,
      // Ô của phân hệ này GẤP VÀO màn của phân hệ khác với một vài vai (Đ126):
      // `{ view: 'attendance', vai: ['teacher'] }` = "với cô, ô Đón trả bé ẩn
      // khỏi trang chủ khi màn Điểm danh đang bật — phần Trả bé nằm trong đó".
      // Máy chủ chỉ TRUYỀN QUA; quyết định ẩn hay không là của trang chủ, vì
      // chỉ trình duyệt mới biết màn đích có thật sự mở được với người này.
      // Phân hệ không khai thì `null`, và mọi thứ y như trước.
      gopVao: m.gopVao || null,
      // Đường API mà trang chủ HỎI trước khi vẽ ô (Đ141): trả { hien: false }
      // thì ô không vẽ với người này. Máy chủ chỉ TRUYỀN QUA như `gopVao`;
      // phân hệ không khai thì `null`, và mọi thứ y như trước.
      dieuKienHien: m.dieuKienHien || null,
      // Phân hệ vẫn bật nhưng KHÔNG vẽ ô trên lưới trang chủ (Đ241f, góp ý
      // 20/10 A1): lối vào nằm ở Cài đặt. Chỉ đúng `true` mới ẩn; phân hệ
      // không khai thì `false`, và mọi thứ y như trước.
      anKhoiTrangChu: m.anKhoiTrangChu === true,
    }));
}

// VÌ SAO MỘT MÀN HÌNH KHÔNG MỞ ĐƯỢC CHO NGƯỜI NÀY.
//
// `choNguoiDung` lọc bằng BỐN điều kiện khác hẳn nhau rồi trả về đúng một danh
// sách. Trình duyệt chỉ thấy "không có trong danh sách", nên màn hình báo lỗi
// đành đoán một lý do — và nó đoán "nhà trường tắt phân hệ này".
//
// Câu đó SAI đúng vào trường hợp hay gặp nhất: gia đình mở một địa chỉ chỉ
// dành cho trường. Nhà trường không tắt gì cả. Một phụ huynh đọc câu đó rồi
// gọi lên văn phòng hỏi vì sao trường tắt mất phần của mình là chuyện sẽ xảy
// ra, và văn phòng sẽ không hiểu họ đang nói về cái gì.
//
// Hàm này trả về lý do THẬT. Không có gì bí mật lọt ra: người hỏi chỉ biết
// được phần mình vốn đã không mở, còn tên phân hệ thì ai đăng nhập cũng thấy
// trong trang chủ của vai mình.
function viSaoKhongThay(user, view) {
  const m = tatCa().find(x => x.view && x.view === view);
  if (!m) return { ly: 'khong-co', ten: '' };
  if (!trangThai()[m.key]) return { ly: 'tat', ten: m.name };
  if (m.loi) return { ly: 'su-co', ten: m.name };
  if (m.roles && !m.roles.includes(user.role)) {
    // Nói cho đúng CHIỀU. "Chỉ dành cho cô và văn phòng" mà đem nói với cô khi
    // cô mở một phần chỉ dành cho gia đình thì lại sai lần nữa.
    const chiGiaDinh = m.roles.includes('parent')
      && !m.roles.includes('teacher') && !m.roles.includes('admin');
    // Chiều thứ ba (Đ140): phần dành cho GIA ĐÌNH VÀ VĂN PHÒNG, cô không có
    // (Học phí). Nói "chỉ dành cho cô và văn phòng" với chính cô là sai lần
    // nữa. Giá trị mới thêm bên cạnh hai giá trị cũ; màn hình đời cũ không
    // biết giá trị này thì rơi về câu trung tính, không nói sai.
    const giaDinhVaVanPhong = m.roles.includes('parent')
      && m.roles.includes('admin') && !m.roles.includes('teacher');
    return {
      ly: 'ngoai-vai', ten: m.name,
      danhCho: chiGiaDinh ? 'gia-dinh' : (giaDinhVaVanPhong ? 'gia-dinh-va-van-phong' : 'truong'),
    };
  }
  if (!trongPhanViec(db.apiChoPhep(user), m)) return { ly: 'ngoai-chuc-vu', ten: m.name };
  return { ly: 'dung-duoc', ten: m.name };
}

// Danh sách đầy đủ kèm trạng thái, dành cho trang quản trị.
function choQuanTri() {
  const tt = trangThai();
  return tatCa().map(m => ({
    key: m.key, name: m.name, desc: m.desc || '',
    icon: m.icon, emoji: m.emoji, bg: m.bg,
    enabled: tt[m.key], required: !!m.required,
    moRong: !!m.moRong, nav: !!m.nav,
    loi: m.loi || null,
    api: m.api,
  }));
}

// Middleware: chặn đường dẫn API của phân hệ đang tắt.
// Đây là chốt chặn thật sự — giấu biểu tượng ngoài giao diện là chưa đủ.
function chanApiDaTat(req, res, next) {
  // SO SÁNH BẰNG CHỮ THƯỜNG, VÌ EXPRESS KHỚP ROUTE KHÔNG PHÂN BIỆT HOA/THƯỜNG.
  //
  // Gõ `/API/nhatky` thì route `/api/nhatky/...` VẪN CHẠY (Express mặc định
  // `caseSensitive: false`), nhưng phép so `startsWith('/api/...')` dưới đây
  // thì trượt — tức là đổi một chữ hoa trong địa chỉ là đi vòng qua chốt chặn
  // này trong khi dữ liệu vẫn được trả về. Hạ về chữ thường TRƯỚC khi so để
  // chốt chặn nhìn thấy đúng cái route mà Express sắp khớp.
  const p = req.path.toLowerCase();
  if (HE_THONG.some(x => p.startsWith(x))) return next();

  for (const m of tatCa()) {
    if (!(m.api || []).some(prefix => p === prefix || p.startsWith(prefix + '/'))) continue;
    if (m.required) return next();
    if (m.loi) {
      return res.status(503).json({ error: `Phân hệ "${m.name}" đang gặp sự cố, tạm thời không dùng được` });
    }
    if (!dangBat(m.key)) {
      return res.status(404).json({ error: `Phân hệ "${m.name}" đang được nhà trường tắt` });
    }
    return next();
  }
  next();
}

// Middleware: chặn đường dẫn API nằm ngoài phần việc của một CHỨC VỤ.
//
// CHỐT CHẶN DUY NHẤT, ĐẶT ĐÚNG CHỖ MỌI LỜI GỌI ĐI QUA
//
// Tầng chức vụ (Cấp 2, và Cấp 3 tách đôi) có thể cài bằng cách rải điều kiện
// vào từng đường dẫn — và đó là cách sẽ hỏng. Kho mã này có hơn ba mươi đường
// API, thêm đường mới gần như mỗi tuần, và một điều kiện quên ở một đường là
// một lỗ mở lặng lẽ.
//
// Nên nó nằm ở đây: một middleware duy nhất, đặt ngay cạnh `chanApiDaTat` và
// TRƯỚC khi mọi route được nạp, nên không đường nào đi vòng qua được. Đường
// dẫn thêm sau này mặc định BỊ TỪ CHỐI với chức vụ có danh sách cho phép —
// quên thì quên theo hướng đóng lại, không phải mở ra.
//
// Không khai chức vụ thì `db.apiChoPhep` trả `null` và middleware này chỉ là
// một lần `next()` — trường đang chạy không đổi một chút nào.
// KHUNG XƯƠNG CỦA APP — LUÔN MỞ, VỚI MỌI CHỨC VỤ.
//
// Ba đường này là thứ app gọi TRƯỚC KHI biết người dùng làm việc gì:
// `/api/auth/me` để biết mình là ai, `/api/modules` để vẽ lưới ô vuông,
// `/api/dashboard/badges` để chấm số trên các ô. Chặn một trong ba là app trắng
// màn hình ngay sau khi đăng nhập — tức là vi phạm Nguyên tắc số 1 bằng đúng
// cái tầng sinh ra để siết quyền.
//
// Ba đường này cũng không mang dữ liệu của trẻ: hai đường đầu nói về chính
// người đang đăng nhập, đường thứ ba đếm trên phần việc mà họ vốn đã mở được.
const KHUNG_APP = ['/api/auth', '/api/modules', '/api/dashboard'];

function chanApiNgoaiChucVu(req, res, next) {
  // Chữ thường trước khi so — cùng lý do với `chanApiDaTat` ở trên: Express
  // khớp route không phân biệt hoa/thường, nên `/API/students` vẫn chạy route
  // `/api/students` trong khi mọi phép so tiền tố ở đây đều trượt. Không hạ
  // về chữ thường thì một tài khoản Kế toán chỉ cần viết hoa một chữ trong
  // địa chỉ là mở được hồ sơ bé — đúng thứ danh sách cho phép sinh ra để chặn.
  if (!req.path.toLowerCase().startsWith('/api/')) return next();
  const cho = db.apiChoPhep(req.user);
  if (!cho) return next();

  const p = req.path.toLowerCase();
  const trong = (ds) => ds.some(x => p === x || p.startsWith(`${x}/`));
  if (trong(KHUNG_APP) || trong(cho)) return next();

  const mo = db.moTaChucVu(db.chucVu(req.user)) || {};
  return res.status(403).json({
    error: `Tài khoản "${mo.ten || 'chức vụ này'}" không mở được phần này. `
      + `${mo.moTa || ''} Cần thêm quyền thì nhờ ban giám hiệu đổi chức vụ giúp.`,
  });
}

module.exports = {
  CORE, MODULES_DIR,
  napMoRong, napApiMoRong, tatCa, timTheoKey,
  trangThai, dangBat, datTrangThai, chanApiNgoaiChucVu,
  choNguoiDung, choQuanTri, chanApiDaTat, viSaoKhongThay,
  danhDauLoiTheoTep, kiemTraThieuCaiDat, tepRoute,
  kiemTraDuongDan, kiemTraSchema,
  moRong: () => MO_RONG,
};
