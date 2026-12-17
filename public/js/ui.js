// Tiện ích giao diện dùng chung cho mọi view.
window.UI = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Bộ icon SVG nét mảnh (kiểu feather), dùng: UI.icon('bus', 26)
  const P = (d) => `<path d="${d}"/>`;
  const ICON_PATHS = {
    student: '<path d="M22 9L12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M22 9v5"/>',
    attendance: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/><path d="M8.5 15l2.5 2.5L16 13"/>',
    leave: '<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5z"/><path d="M14 2v5h5"/><path d="M9 14l2 2 4-4.5"/>',
    menu: '<path d="M5 2v8M8 2v8M6.5 10v12"/><path d="M14 2v20"/><path d="M14 2c3 0 5 2.5 5 6s-2 5-5 5"/>',
    timetable: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18M9 9v12M15 9v12M3 15h18"/>',
    remark: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/><path d="M8.5 10h7M8.5 13.5h4.5"/>',
    report: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 15l3.2-3.8 2.6 2.3L17 9.5"/>',
    bus: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 9h16M8 3v6M16 3v6"/><circle cx="8" cy="19.5" r="1.6"/><circle cx="16" cy="19.5" r="1.6"/><path d="M4 13h.01M20 13h.01"/>',
    conduct: '<path d="M4 5h2M4 12h2M4 19h2"/><path d="M10 5h10M10 12h10M10 19h10"/><circle cx="5" cy="5" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="5" cy="19" r="1.4"/>',
    survey: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    health: '<path d="M12 20s-7-4.3-9.3-8.5C.8 8 2.7 4.5 6.2 4.5c2.2 0 3.8 1.2 4.8 3 1-1.8 2.6-3 4.8-3 3.5 0 5.4 3.5 3.5 7-2.3 4.2-9.3 8.5-9.3 8.5z"/><path d="M7 12h3l1.5-2.8 2 5 1.5-2.2h3"/>',
    medicine: '<rect x="2.5" y="8.5" width="13" height="7" rx="3.5" transform="rotate(-45 9 12)"/><path d="M8.2 7.8l5 5"/><circle cx="17" cy="17" r="4.5"/><path d="M15 17h4M17 15v4"/>',
    album: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15.5l-4.5-4.5L7 21"/>',
    plan: '<path d="M12 6c-1.5-1.8-4-2.5-9-2.5v14c5 0 7.5.7 9 2.5 1.5-1.8 4-2.5 9-2.5v-14c-5 0-7.5.7-9 2.5v14"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9z"/><path d="M10.2 20a2 2 0 0 0 3.6 0"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/>',
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9v11h13V9"/><path d="M10 20v-6h4v6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19 12a7 7 0 0 0-.15-1.44l2.1-1.62-2-3.46-2.46 1a7 7 0 0 0-2.49-1.44L13.5 2h-3l-.5 2.6a7 7 0 0 0-2.49 1.44l-2.46-1-2 3.46 2.1 1.62A7 7 0 0 0 5 12c0 .49.05.97.15 1.44l-2.1 1.62 2 3.46 2.46-1a7 7 0 0 0 2.49 1.44l.5 2.6h3l.5-2.6a7 7 0 0 0 2.49-1.44l2.46 1 2-3.46-2.1-1.62c.1-.47.15-.95.15-1.44z"/>',
    send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M4 12.5l5 5L20 7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.25a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 9h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9 2.9-6z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    camera: '<path d="M4 7.5h3.2l1.6-2.5h6.4l1.6 2.5H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.6"/>',
  };
  function icon(name, size = 24, stroke = 2) {
    const p = ICON_PATHS[name] || ICON_PATHS.info;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  }

  // ---- Định dạng ngày giờ tiếng Việt ----
  //
  // GIỜ VIỆT NAM, KHÔNG PHẢI GIỜ CỦA MÁY (Đ127).
  //
  // Máy chủ có một định nghĩa duy nhất cho chữ "hôm nay": UTC+7, đóng cứng
  // trong `lib/ngay.js`, có bộ canh riêng. Trình duyệt trước đây hỏi giờ MÁY —
  // và điều đó chỉ đúng khi máy của cô đang đặt múi giờ Việt Nam.
  //
  // Nó không đúng thường xuyên hơn ta tưởng: điện thoại mua xách tay còn để
  // múi giờ nước ngoài, máy tính của văn phòng cài lại hệ điều hành xong quên
  // đổi, máy tính bảng dùng chung ở lớp đặt sai từ đầu. Khi đó màn hình nói
  // một ngày, máy chủ ghi một ngày khác — và từ Đ127 thì cô còn bị máy chủ từ
  // chối vì "ngày này đã khoá", trong khi trên màn hình rõ ràng là hôm nay.
  //
  // ĐỒNG HỒ TUYỆT ĐỐI CỦA MÁY VẪN DÙNG ĐƯỢC. `Date.now()` là số mili giây kể
  // từ mốc UTC, không phụ thuộc múi giờ máy đang đặt; chỉ cách ĐỌC ra ngày giờ
  // mới phụ thuộc. Nên cộng đúng 7 tiếng rồi đọc theo UTC là ra giờ Việt Nam,
  // dù máy đang đặt múi giờ nào.
  const LECH_PHUT_VN = 7 * 60;   // Việt Nam: UTC+7, không có giờ mùa hè
  function mocVN(moc) {
    const t = moc === undefined ? Date.now()
      : (moc instanceof Date ? moc.getTime() : (typeof moc === 'number' ? moc : Date.parse(moc)));
    return Number.isFinite(t) ? new Date(t + LECH_PHUT_VN * 60000) : null;
  }
  // Ngày (YYYY-MM-DD) theo giờ Việt Nam của một mốc bất kỳ; không truyền thì là bây giờ.
  function ngayVN(moc) {
    const d = mocVN(moc);
    return d ? d.toISOString().slice(0, 10) : '';
  }
  // Tháng (YYYY-MM) theo giờ Việt Nam.
  function thangVN(moc) {
    const d = mocVN(moc);
    return d ? d.toISOString().slice(0, 7) : '';
  }
  // Giờ phút (HH:MM) theo giờ Việt Nam.
  function gioVN(moc) {
    const d = mocVN(moc);
    return d ? d.toISOString().slice(11, 16) : '';
  }
  // Giờ trong ngày (0–23) theo giờ Việt Nam — cho câu chào và các mốc trong ngày.
  function soGioVN(moc) {
    const d = mocVN(moc);
    return d ? d.getUTCHours() : 0;
  }
  // Thứ trong tuần (0 = Chủ nhật) theo giờ Việt Nam.
  function thuVN(moc) {
    const d = mocVN(moc);
    return d ? d.getUTCDay() : 0;
  }

  const DOW = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function parseDate(s) {
    if (s instanceof Date) return s;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
    return new Date(s);
  }
  // Ngày để HIỆN của một giá trị. Mốc giờ tuyệt đối (số mili giây, chuỗi ISO
  // có phần giờ kèm múi `Z` / `+07:00`) đọc ngày theo giờ Việt Nam, cùng cách
  // `fmtTime` đọc giờ — không thì "Thứ Tư, 16/12 lúc 06:30" trên máy đặt múi
  // giờ nước ngoài cho tin gửi 06:30 sáng 17/12 (Đ289, lỗi nen-chung-4). Ngày
  // thuần YYYY-MM-DD, đối tượng Date và chuỗi khác đi đường cũ của parseDate.
  function ngayDeHien(s) {
    const laMoc = typeof s === 'number'
      || (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(s));
    const ngay = laMoc ? ngayVN(s) : '';
    return parseDate(ngay || s);
  }
  function fmtDate(s, opts = {}) {
    const d = ngayDeHien(s);
    const dd = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    return opts.weekday === false ? dd : `${DOW[d.getDay()]}, ${dd}`;
  }
  function fmtDateShort(s) {
    const d = ngayDeHien(s);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  // Mốc thời gian đầy đủ (ISO) → giờ phút. Theo GIỜ VIỆT NAM, xem khối đầu mục.
  function fmtTime(s) {
    return gioVN(s);
  }
  function timeAgo(s) {
    const diff = Date.now() - new Date(s).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'Vừa xong';
    if (m < 60) return `${m} phút trước`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} giờ trước`;
    const dd = Math.floor(h / 24);
    if (dd < 7) return `${dd} ngày trước`;
    return fmtDate(s, { weekday: false });
  }
  // "Hôm nay" của TRƯỜNG, theo giờ Việt Nam — cùng một định nghĩa với
  // `lib/ngay.homNay()` của máy chủ. Giữ nguyên tên và cách gọi để mọi màn
  // đang dùng không phải sửa; chỉ ruột đổi.
  function todayStr() {
    return ngayVN();
  }

  // Ngày hôm nay viết bằng tiếng Việt, để đặt cạnh ô chọn ngày.
  //
  // Ô `<input type="date">` là ô của HỆ ĐIỀU HÀNH: nó hiện theo ngôn ngữ máy,
  // nên máy để tiếng Anh thì mùng 4 tháng 9 hiện ra "09/04/2026" và cô đọc
  // thành mùng 9 tháng 4. App không đổi được cách ô đó hiện, nhưng viết được
  // một dòng bên cạnh bằng tiếng của trường.
  function dongNgayViet(ngayStr, opts = {}) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ngayStr || ''))) return '';
    const homNay = todayStr();
    const phu = ngayStr === homNay ? ' · hôm nay'
      : (opts.moc && ngayStr === opts.moc ? ` · ${opts.tenMoc || ''}` : '');
    return `<div class="muted small" style="margin-top:6px">${esc(fmtDate(ngayStr))}${esc(phu)}</div>`;
  }

  // ---- Thành phần dựng sẵn ----
  function pageHeader(title, opts = {}) {
    return `
      <div class="page-head">
        <button class="back-btn" onclick="history.back()" aria-label="Quay lại">${icon('back', 20)}</button>
        <h1>${esc(title)}</h1>
        ${opts.action ? `<button class="head-action" id="${esc(opts.action.id)}">${opts.action.icon ? icon(opts.action.icon, 17) : ''}${esc(opts.action.label)}</button>` : ''}
      </div>`;
  }

  function avatar(av, size = 42) {
    // `bg` và `emoji` là dữ liệu trong hồ sơ người dùng, đi thẳng vào HTML.
    // esc() chặn được ngoặc, nhưng một chuỗi style vẫn bịa thêm được thuộc
    // tính khác ngay trong dấu nháy — nên bg chỉ nhận ĐÚNG DẠNG MÀU (#hex hoặc
    // tên màu), sai dạng thì về màu mặc định. Emoji thì bọc esc như mọi chữ.
    const bgTho = av && av.bg ? String(av.bg) : '';
    const bg = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{1,25})$/.test(bgTho) ? bgTho : '#8899aa';
    const emoji = av && av.emoji ? av.emoji : '👤';
    return `<span class="avatar" style="width:${size}px;height:${size}px;background:${bg};font-size:${Math.round(size * 0.55)}px">${esc(emoji)}</span>`;
  }

  function emptyState(emoji, text) {
    return `<div class="empty-state"><div class="es-icon">${emoji}</div><p>${esc(text)}</p></div>`;
  }

  // Mã (id) nhét vào CHUỖI JS bên trong thuộc tính onclick. esc() lo cho HTML
  // chứ không lo cho chuỗi JS: &#39; qua trình phân tích thuộc tính lại thành
  // dấu nháy thật và thoát được ra ngoài chuỗi. Mã trong app này chỉ gồm chữ,
  // số và _ . - nên lọc trắng là đủ, không cần thoát.
  const maAnToan = (v) => String(v ?? '').replace(/[^A-Za-z0-9_.-]/g, '');

  // Chip chọn con (phụ huynh nhiều con). Tự render lại view hiện tại khi đổi.
  function studentBar() {
    const students = App.state.students || [];
    if (App.state.user.role !== 'parent' || students.length < 2) return '';
    return `<div class="student-bar">${students.map(s => `
      <button class="student-chip ${s.id === App.state.currentStudentId ? 'active' : ''}" onclick="App.setStudent('${maAnToan(s.id)}')">
        ${avatar(s.avatar, 30)}<span>${esc(s.name)}</span>
      </button>`).join('')}</div>`;
  }

  // Nối tên nhiều nhóm lớp thành một cụm ĐỌC ĐƯỢC.
  //
  // Bốn màn hình đang nối bằng `join(', ')`, nên cô phụ trách hai nhóm thấy
  // "Các bé nhóm Chồi 2, Lá 1" — đọc lướt thành TÊN MỘT NHÓM, vì "Chồi 2, Lá 1"
  // trông y như một cái tên dài. Với hai nhóm thì tiếng Việt nối bằng "và".
  //
  // Để ở đây thay vì chép vào bốn màn: một quy tắc chép bốn lần là một quy tắc
  // sẽ trôi khỏi nhau ở lần sửa thứ hai.
  // Dòng "nhãn – giá trị" trong hộp thoại chi tiết. BỐN màn từng tự chép đúng
  // một chuỗi HTML này (Hồ sơ, Xin nghỉ, Sức khỏe, Điểm danh) — bản chép thứ
  // năm là lúc chúng bắt đầu trôi lệch nhau, nên gom về một chỗ.
  function dongThongTin(label, value) {
    return `<div class="list-row"><div class="row-main"><div class="row-sub">${esc(label)}</div><div class="row-title">${esc(value ?? '—')}</div></div></div>`;
  }

  function noiTenNhom(ds) {
    const ten = (ds || []).map(n => (typeof n === 'string' ? n : n && n.name)).filter(Boolean);
    if (!ten.length) return '';
    if (ten.length === 1) return ten[0];
    return `${ten.slice(0, -1).join(', ')} và ${ten[ten.length - 1]}`;
  }

  // Ô chọn bé dành cho vai QUẢN TRỊ, THEO CẤP: Cơ sở › Nhóm › Bé (Đ124).
  //
  // VÌ SAO LÀ HÀM RIÊNG, KHÔNG NỚI `studentBar`
  //
  // `studentBar` là dải chip ngang, làm cho phụ huynh có hai ba con. Quản trị
  // một trường ba cơ sở nhìn thấy hàng trăm bé — dải chip đó thành băng cuộn
  // dài vô tận. Và `studentBar` đang được 10 màn hình gọi: nới điều kiện của nó
  // là đổi hành vi cả 10 chỗ cùng một lúc, đúng thứ Nguyên tắc số 1 cấm làm với
  // tệp dùng chung.
  //
  // VÌ SAO CẦN
  //
  // Các màn một-bé (Hồ sơ, Nhận xét, Nề nếp, Báo cáo, Sức khỏe…) rẽ nhánh theo
  // `role === 'teacher'`, nên vai quản trị rơi vào nhánh PHỤ HUYNH và hiện dữ
  // liệu của bé đầu bảng chữ cái — không ô chọn, và có màn không ghi tên bé nào
  // trên đó cả. Quản trị đang đọc nhận xét của một đứa trẻ mà không biết là đứa
  // nào. Lúc phụ huynh gọi điện khiếu nại thì đó là chỗ nhầm rất đắt.
  //
  // VÌ SAO THEO CẤP
  //
  // Một danh sách phẳng cả trường thì 11 bé mẫu còn nhìn được, 300 bé của ba
  // cơ sở thì không, và hiệu trưởng thì theo dõi theo cấp chứ không theo từng
  // bé. Hàm này gom bé theo nhóm, và gom nhóm theo cơ sở khi trường có từ hai
  // cơ sở; vẫn là MỘT ô <select> với <optgroup>, nên bộ chọn có sẵn của điện
  // thoại và bàn phím vẫn dùng được y như cũ.
  //
  // Tên cơ sở lấy từ `App.state.school.coSo` (máy chủ trả từ Đ124); máy chủ đời
  // cũ không trả thì gom theo nhóm thôi — không bao giờ trắng.
  function thanhChonBeTheoCap() {
    const u = App.state.user || {};
    const students = App.state.students || [];
    if (u.role !== 'admin' || !students.length) return '';
    const dang = students.find(s => s.id === App.state.currentStudentId) || students[0];
    const coSo = new Map((((App.state.school || {}).coSo) || []).map(c => [c.id, c.name]));
    const nhom = new Map((App.state.classes || []).map(c => [c.id, c]));
    const nhieuCoSo = coSo.size > 1;
    const theoNhom = new Map();
    for (const s of students) {
      const k = s.classId || '';
      if (!theoNhom.has(k)) theoNhom.set(k, []);
      theoNhom.get(k).push(s);
    }
    const nhan = (k) => {
      if (!k) return 'Chưa xếp nhóm';
      const c = nhom.get(k);
      const ten = c ? c.name : ((theoNhom.get(k)[0] || {}).className || k);
      const cs = c && c.campusId ? coSo.get(c.campusId) : '';
      return nhieuCoSo && cs ? `${cs} › ${ten}` : ten;
    };
    const khoa = [...theoNhom.keys()].sort((a, b) => nhan(a).localeCompare(nhan(b), 'vi'));
    return `
      <div class="card">
        <div class="field" style="margin-bottom:0">
          <label>Đang xem hồ sơ của bé</label>
          <select onchange="App.setStudent(this.value)" aria-label="Chọn bé theo cơ sở và nhóm">
            ${khoa.map(k => `<optgroup label="${esc(nhan(k))}">${theoNhom.get(k).map(s => `<option value="${esc(s.id)}" ${
              s.id === dang.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}
          </select>
        </div>
      </div>`;
  }

  function toast(msg, type = '') {
    let zone = document.getElementById('toast-zone');
    if (!zone) { zone = document.createElement('div'); zone.id = 'toast-zone'; document.body.appendChild(zone); }
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    zone.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2600);
  }

  // Mở modal dạng bottom-sheet. Trả về phần tử overlay; đóng bằng UI.closeModal().
  //
  // `tuyChon.giuKhiBamNen` (thêm 11/2026): bấm ra vùng tối bên ngoài KHÔNG đóng
  // hộp — dùng cho phiếu mật khẩu tạm, thứ chỉ hiện một lần: lỡ chạm ra ngoài
  // trên điện thoại là mất cả loạt mật khẩu. Không truyền thì y như cũ.
  function modal(innerHtml, title = '', tuyChon = {}) {
    closeModal();
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.id = 'modal-overlay';
    ov.innerHTML = `<div class="modal">
      ${title ? `<div class="modal-title">${esc(title)}<button class="close-x" onclick="UI.closeModal()">${icon('x', 20)}</button></div>` : ''}
      <div class="modal-body">${innerHtml}</div>
    </div>`;
    if (!(tuyChon && tuyChon.giuKhiBamNen)) {
      ov.addEventListener('click', (e) => { if (e.target === ov) closeModal(); });
    } else {
      // Đánh dấu để dongHopKhiDoiMan() bên dưới cũng không tự đóng hộp này.
      ov.dataset.giuKhiDoiMan = '1';
    }
    document.body.appendChild(ov);
    return ov;
  }
  function closeModal() {
    const ov = document.getElementById('modal-overlay');
    if (ov) ov.remove();
  }

  // ĐỔI MÀN THÌ ĐÓNG HỘP ĐANG MỞ (thêm 11/2026, R2-L2 / R1-B12). Bấm nút quay
  // lại của điện thoại hay đổi địa chỉ thì màn bên dưới đã đổi mà hộp cũ vẫn
  // phủ lên. app.js gọi hàm này mỗi lần địa chỉ đổi.
  //
  // TRỪ hộp mở bằng `giuKhiBamNen` (phiếu mật khẩu tạm, chỉ hiện một lần):
  // lỡ chạm nút quay lại là mất cả loạt mật khẩu, nên hộp ấy chỉ đóng khi
  // người dùng tự bấm đóng. Trả về true khi đã đóng một hộp.
  function dongHopKhiDoiMan() {
    const ov = document.getElementById('modal-overlay');
    if (!ov || ov.dataset.giuKhiDoiMan === '1') return false;
    ov.remove();
    return true;
  }

  // ===========================================================================
  // NÉN ẢNH TRƯỚC KHI GỬI — MỘT BẢN DUY NHẤT CHO CẢ APP
  // ===========================================================================
  //
  // Trước đợt này hàm nén ảnh có NĂM bản gần giống nhau (albums, Ghi nhanh,
  // Hành trình, Cambridge, Đón trả), mỗi bản một bộ tham số. Ba trong năm bản
  // không xoay ảnh theo chiều máy ảnh đã chụp, nên ảnh dọc chụp bằng điện thoại
  // lên tới màn hình gia đình thì nằm ngang.
  //
  // Gom về một chỗ vì những việc sắp phải làm đều phải làm ĐỦ NĂM CHỖ nếu để
  // nguyên: nhận ảnh HEIC của iPhone, hạ trần dung lượng khi đo được số thật ở
  // nhóm thí điểm, và quan trọng nhất là XOÁ TOẠ ĐỘ GPS trong ảnh.
  //
  // Về GPS: vẽ lại ảnh qua canvas rồi `toDataURL` là ĐÃ bỏ toàn bộ phần thông
  // tin đi kèm của tệp gốc — ngày giờ, kiểu máy, và toạ độ nơi chụp. Ảnh trẻ
  // chụp trong lớp mà còn kèm toạ độ trường là thứ không được để lọt ra ngoài.
  // Đây là lý do MỌI ảnh phải đi qua hàm này, kể cả khi tệp đã đủ nhỏ.
  //
  //   UI.nenAnh(file)                          → tối đa 1280px, chất lượng 0.82
  //   UI.nenAnh(file, { canhToiDa: 640 })      → ảnh nhận mặt người đón
  //   UI.nenAnh(file, { chatLuong: 0.75 })     → ảnh phải nằm chờ trong máy
  //
  // Trả về một Promise cho chuỗi data URL JPEG. Ném lỗi bằng tiếng Việt để chỗ
  // gọi hiện thẳng ra được cho cô.
  function nenAnh(file, tuyChon = {}) {
    const canhToiDa = Number(tuyChon.canhToiDa) > 0 ? Number(tuyChon.canhToiDa) : 1280;
    const chatLuong = Number(tuyChon.chatLuong) > 0 ? Number(tuyChon.chatLuong) : 0.82;

    const veLai = (nguon, rong, cao) => {
      const ti = Math.min(1, canhToiDa / Math.max(rong, cao));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(rong * ti));
      canvas.height = Math.max(1, Math.round(cao * ti));
      canvas.getContext('2d').drawImage(nguon, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', chatLuong);
    };

    // Cách dự phòng cho trình duyệt cũ không có createImageBitmap.
    const quaTheImg = () => new Promise((resolve, reject) => {
      const doc = new FileReader();
      doc.onerror = () => reject(new Error('Không đọc được tệp ảnh'));
      doc.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Tệp này không phải ảnh, hoặc ảnh bị hỏng'));
        img.onload = () => {
          try { resolve(veLai(img, img.width, img.height)); } catch (e) { reject(e); }
        };
        img.src = doc.result;
      };
      doc.readAsDataURL(file);
    });

    return new Promise((resolve, reject) => {
      // createImageBitmap xoay ảnh theo đúng chiều máy ảnh đã chụp.
      if (window.createImageBitmap) {
        createImageBitmap(file, { imageOrientation: 'from-image' })
          .then(bm => resolve(veLai(bm, bm.width, bm.height)))
          .catch(() => quaTheImg().then(resolve, reject));
        return;
      }
      quaTheImg().then(resolve, reject);
    });
  }

  // NÉN VIDEO NGAY TRÊN MÁY CỦA CÔ (Đ150).
  //
  // Nhà trường 10/09: *"ok chấp nhận giảm chất lượng video để có thể upload
  // video 3-5 phút"*. Ở đợt trước tôi đã nói rõ cái giá phải trả, và nhà trường
  // chọn trả cái giá đó — nên hàm này làm đúng điều ấy, không làm khác đi.
  //
  // VÌ SAO NÉN CHỨ KHÔNG NỚI TRẦN TỆP
  //
  // Một video điện thoại 3 phút nặng 150–400 MB. Nới trần để nhận nguyên bản
  // kéo theo ba thứ cùng lúc, và cả ba đều không lùi lại được: thân yêu cầu
  // JSON phải to gấp mấy chục lần (base64 còn phình thêm một phần ba), kho ảnh
  // của trường đầy nhanh gấp mười, và cô ở cổng trường phải tải 300 MB qua 4G.
  // Nén xuống rồi mới gửi thì cả ba biến mất, đổi lại là hình mờ hơn hẳn —
  // đúng thứ nhà trường đã đồng ý đánh đổi.
  //
  // BA ĐIỀU PHẢI NÓI THẲNG, VÌ CHÚNG KHÔNG SỬA ĐƯỢC BẰNG MÃ
  //
  //   1. NÉN LÂU ĐÚNG BẰNG ĐỘ DÀI VIDEO. Trình duyệt không có đường nén nhanh
  //      hơn thời gian thật: nó phải PHÁT lại đoạn phim rồi thu từng khung
  //      hình. Video 4 phút thì cô chờ khoảng 4 phút. Chỗ gọi BẮT BUỘC phải
  //      báo trước con số đó và hiện đồng hồ chạy, nếu không cô sẽ tưởng app
  //      treo và tắt đi giữa chừng.
  //   2. TẮT MÀN HÌNH LÀ HỎNG. Máy khoá màn hay cô chuyển sang app khác thì
  //      trình duyệt ngưng cấp khung hình và bản nén dở dang. Hàm này xin giữ
  //      màn hình sáng (`wakeLock`) khi máy có, nhưng đó là XIN, không phải ép.
  //   3. KHÔNG PHẢI MÁY NÀO CŨNG LÀM ĐƯỢC. Máy cũ thiếu `MediaRecorder` hoặc
  //      `captureStream` thì hàm ném lỗi `KHONG_NEN_DUOC` — chỗ gọi bắt lỗi đó
  //      rồi nói với cô bằng tiếng của trường, đừng để lọt ra một chữ tiếng Anh.
  //
  // Trả về Promise cho một chuỗi data URL `video/webm`.
  //
  //   UI.nenVideo(file, { tranByte, tien })
  //     tranByte  trần dung lượng đích, mặc định 8 MB (khớp MAX_VIDEO_BYTES)
  //     tien      hàm gọi lại mỗi giây: tien({ giay, tongGiay })
  //     huy       hàm trả về true để dừng giữa chừng
  //     bitToiDa  trần bitrate hình (bit/giây), mặc định 900000 — chỗ gọi cần
  //               hình nét hơn (album 720p) truyền số lớn hơn; bỏ trống giữ y cũ
  function nenVideo(file, tuyChon = {}) {
    const tranByte = Number(tuyChon.tranByte) > 0 ? Number(tuyChon.tranByte) : 8 * 1024 * 1024;
    const canhToiDa = Number(tuyChon.canhToiDa) > 0 ? Number(tuyChon.canhToiDa) : 480;
    const toiDaGiay = Number(tuyChon.toiDaGiay) > 0 ? Number(tuyChon.toiDaGiay) : 390;
    const khung = Number(tuyChon.khung) > 0 ? Number(tuyChon.khung) : 15;
    const bitToiDa = Number(tuyChon.bitToiDa) > 0 ? Number(tuyChon.bitToiDa) : 900000;
    const tien = typeof tuyChon.tien === 'function' ? tuyChon.tien : () => {};
    const huy = typeof tuyChon.huy === 'function' ? tuyChon.huy : () => false;

    return new Promise((xong, hong) => {
      const coCanvasStream = typeof HTMLCanvasElement !== 'undefined'
        && typeof HTMLCanvasElement.prototype.captureStream === 'function';
      if (typeof MediaRecorder === 'undefined' || !coCanvasStream) {
        hong(new Error('KHONG_NEN_DUOC')); return;
      }

      const url = URL.createObjectURL(file);
      const v = document.createElement('video');
      v.preload = 'auto';
      v.playsInline = true;
      v.src = url;

      let dungTimer = null;
      let khoaMan = null;
      let daXong = false;
      const don = () => {
        if (dungTimer) { clearInterval(dungTimer); dungTimer = null; }
        try { if (khoaMan) khoaMan.release(); } catch (_) { /* máy không giữ được thì thôi */ }
        try { URL.revokeObjectURL(url); } catch (_) { /* đã thu rồi */ }
      };
      const thua = (e) => { if (daXong) return; daXong = true; don(); hong(e); };

      v.onerror = () => thua(new Error('Không đọc được video này'));

      // ĐO ĐỘ DÀI THẬT, KỂ CẢ KHI TỆP KHÔNG KHAI.
      //
      // Nhiều tệp webm — trong đó có tệp do chính trình duyệt thu ra — không
      // ghi độ dài vào phần đầu tệp, và `duration` trả về Infinity cho tới khi
      // có ai tua tới cuối. Bỏ qua chuyện này thì mọi tệp loại đó bị từ chối
      // bằng câu "Không đo được độ dài video này", trong khi tệp hoàn toàn tốt.
      //
      // Cách chữa chuẩn: tua tới một mốc rất xa, trình duyệt buộc phải đọc hết
      // rồi khai ra độ dài thật, xong tua về đầu.
      const doDoDai = () => new Promise((ok2) => {
        if (Number.isFinite(v.duration) && v.duration > 0) { ok2(v.duration); return; }
        const xong2 = () => {
          v.removeEventListener('durationchange', xong2);
          v.currentTime = 0;
          ok2(v.duration);
        };
        v.addEventListener('durationchange', xong2);
        try { v.currentTime = 1e6; } catch (_) { xong2(); }
      });

      v.onloadedmetadata = async () => {
        const tongGiay = Number(await doDoDai());
        if (!Number.isFinite(tongGiay) || tongGiay <= 0) {
          thua(new Error('Không đo được độ dài video này')); return;
        }
        if (tongGiay > toiDaGiay) {
          thua(new Error(`Video dài ${Math.round(tongGiay / 60)} phút — `
            + `mỗi đoạn xin gửi tối đa ${Math.round(toiDaGiay / 60)} phút giúp trường nhé`));
          return;
        }

        const rongGoc = v.videoWidth || 640;
        const caoGoc = v.videoHeight || 480;
        const ti = Math.min(1, canhToiDa / Math.max(rongGoc, caoGoc));
        const canvas = document.createElement('canvas');
        // Số chẵn: bộ mã hoá video nào cũng thích chiều chia hết cho 2.
        canvas.width = Math.max(2, Math.round((rongGoc * ti) / 2) * 2);
        canvas.height = Math.max(2, Math.round((caoGoc * ti) / 2) * 2);
        const ctx = canvas.getContext('2d');

        // CHIA NGÂN SÁCH BIT THEO ĐỘ DÀI THẬT, không lấy một con số cứng.
        //
        // Nhân 0.8 chứ không 1.0: bộ mã hoá bám bitrate rất lỏng, và vượt trần
        // ở phút thứ tư nghĩa là cô chờ xong bốn phút rồi mới nhận câu từ chối.
        // Thà mờ hơn một chút mà chắc chắn gửi được.
        const bitTieng = 24000;
        const bitHinh = Math.max(120000, Math.min(bitToiDa,
          Math.floor((tranByte * 8 * 0.8) / tongGiay) - bitTieng));

        // Tiếng của bé là nửa giá trị của một đoạn phim ở trường mầm non, nên
        // cố giữ. Đi qua WebAudio và CỐ Ý không nối vào loa: nén bốn phút mà
        // máy phát tiếng oang oang trong phòng ngủ trưa là hỏng việc của cô.
        let tiengStream = null;
        let ac = null;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            ac = new AC();
            const nguon = ac.createMediaElementSource(v);
            const dich = ac.createMediaStreamDestination();
            nguon.connect(dich);
            tiengStream = dich.stream;
          }
        } catch (_) { tiengStream = null; }

        const dongHinh = canvas.captureStream(khung);
        const dong = new MediaStream([
          ...dongHinh.getVideoTracks(),
          ...(tiengStream ? tiengStream.getAudioTracks() : []),
        ]);

        const kieu = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']
          .find(k => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(k));
        let may;
        try {
          may = new MediaRecorder(dong, {
            mimeType: kieu || undefined,
            videoBitsPerSecond: bitHinh,
            audioBitsPerSecond: bitTieng,
          });
        } catch (_) { thua(new Error('KHONG_NEN_DUOC')); return; }

        const manh = [];
        may.ondataavailable = (e) => { if (e.data && e.data.size) manh.push(e.data); };
        may.onerror = () => thua(new Error('Máy dừng giữa chừng khi đang nén video'));
        may.onstop = () => {
          if (daXong) return;
          const blob = new Blob(manh, { type: 'video/webm' });
          if (!blob.size) { thua(new Error('Bản nén rỗng — máy này chưa nén được video')); return; }
          if (blob.size > tranByte) {
            thua(new Error(`Nén xong vẫn còn ${Math.round(blob.size / 1048576)} MB — `
              + 'cô quay đoạn ngắn hơn giúp trường nhé'));
            return;
          }
          const doc = new FileReader();
          doc.onerror = () => thua(new Error('Không đọc được bản nén'));
          doc.onload = () => { daXong = true; don(); xong(doc.result); };
          doc.readAsDataURL(blob);
        };

        const dungHan = () => { try { may.stop(); } catch (_) { /* đã dừng */ } };
        v.onended = dungHan;

        const bat = () => {
          try { may.start(1000); } catch (_) { thua(new Error('KHONG_NEN_DUOC')); return; }
          const batDau = performance.now();
          const veKhung = () => {
            if (daXong || may.state === 'inactive') return;
            try { ctx.drawImage(v, 0, 0, canvas.width, canvas.height); } catch (_) { /* khung lỗi thì bỏ */ }
            requestAnimationFrame(veKhung);
          };
          requestAnimationFrame(veKhung);

          dungTimer = setInterval(() => {
            if (daXong) return;
            if (huy()) { dungHan(); thua(new Error('Đã dừng nén video')); return; }
            tien({ giay: Math.min(tongGiay, v.currentTime), tongGiay });
            // CHỐT AN TOÀN: máy khoá màn hay cô chuyển app thì khung hình ngưng
            // tới và `onended` không bao giờ chạy — không có chốt này thì đồng
            // hồ quay mãi và cô ngồi chờ một việc đã chết.
            if (performance.now() - batDau > (tongGiay * 1000 * 2) + 30000) {
              dungHan();
              thua(new Error('Nén video lâu bất thường — có thể máy đã khoá màn hình giữa chừng. '
                + 'Cô thử lại và giữ màn hình sáng giúp nhé.'));
            }
          }, 1000);

          if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
          v.play().catch(() => thua(new Error('Máy không cho phát lại video để nén')));
        };

        // Xin giữ màn hình sáng — XIN, không ép. Máy không cho thì vẫn nén.
        if (navigator.wakeLock && navigator.wakeLock.request) {
          navigator.wakeLock.request('screen').then((k) => { khoaMan = k; }).catch(() => {}).then(bat, bat);
        } else bat();
      };
    });
  }

  // GỬI VIDEO GỐC ĐỂ MÁY CHỦ NÉN (Đ260f) — HÀM MỚI, `nenVideo` GIỮ NGUYÊN.
  //
  // Bản nén trên iPhone rất mờ (Safari bỏ qua bitrate), nên khi máy chủ có
  // ffmpeg thì điện thoại gửi NGUYÊN tệp gốc, từng phần một (không base64,
  // không đọc cả tệp vào bộ nhớ), rồi hỏi máy chủ mỗi 2 giây cho tới khi nén
  // xong. Album và Hình ảnh ghi nhanh cùng gọi hàm này; mỗi màn tự vẽ tiến độ.
  //
  //   UI.guiVideoMayChu(file, { tienTo, tien, dangNen, huy })
  //     tienTo   '/api/albums/video' hoặc '/api/hanhtrinh/video'
  //     tien     gọi sau mỗi phần đã gửi: tien({ daGui, tong }) (byte)
  //     dangNen  gọi khi máy chủ đang nén: dangNen({ tienDo }) (0–1)
  //     huy      hàm trả true để dừng (cô bấm Dừng lại, hay đóng form)
  //
  // Trả về { coNen: false } khi máy chủ không nén được (chỗ gọi đi đường cũ),
  // hoặc { coNen: true, maTep } để gửi kèm lúc đăng. Dừng giữa chừng thì ném
  // lỗi có cờ `daHuy`; mọi lỗi khác mang câu tiếng Việt. Lượt dở luôn được bỏ
  // trên máy chủ (DELETE) trước khi ném, để không giữ chỗ của cô.
  async function guiVideoMayChu(file, tuyChon = {}) {
    const tienTo = String(tuyChon.tienTo || '');
    const tien = typeof tuyChon.tien === 'function' ? tuyChon.tien : () => {};
    const dangNen = typeof tuyChon.dangNen === 'function' ? tuyChon.dangNen : () => {};
    const huy = typeof tuyChon.huy === 'function' ? tuyChon.huy : () => false;
    const nghi = ms => new Promise(r => setTimeout(r, ms));
    const loiHuy = () => { const e = new Error('Đã dừng gửi video'); e.daHuy = true; return e; };

    const bd = await API.post(`${tienTo}/bat-dau`, { ten: file.name || '', kichThuoc: file.size, loai: file.type || '' });
    if (!bd || !bd.coNen) return { coNen: false };
    const duong = `${tienTo}/${encodeURIComponent(bd.id)}`;
    const k = Number(bd.kichMoiPhan) > 0 ? Number(bd.kichMoiPhan) : 4 * 1024 * 1024;
    try {
      const soPhan = Math.max(1, Math.ceil(file.size / k));
      for (let so = 0; so < soPhan; so += 1) {
        // Mạng chập chờn: thử lại đúng phần đó, chờ lâu dần (1, 2, 3, 4 giây).
        for (let lan = 0; ; lan += 1) {
          if (huy()) throw loiHuy();
          let res = null;
          try {
            res = await fetch(`${duong}/phan/${so}`, {
              method: 'PUT', credentials: 'same-origin',
              headers: { 'Content-Type': 'application/octet-stream' },
              body: file.slice(so * k, Math.min(file.size, (so + 1) * k)),
            });
          } catch (_) { res = null; }
          if (res && res.ok) break;
          if (res && res.status === 401) { App.onUnauthorized(); throw new Error('Phiên đăng nhập đã hết hạn'); }
          // Máy chủ trả lời rõ là sai (lượt đã đóng, sai thứ tự…): thử lại vô ích.
          if (res && res.status >= 400 && res.status < 500) {
            let data = null;
            try { data = await res.json(); } catch (_) { /* không phải JSON */ }
            throw new Error((data && data.error) || 'Chưa gửi được video — cô thử lại giúp nhé');
          }
          if (lan >= 4) throw new Error('Mạng chập chờn nên chưa gửi được video — cô kiểm tra sóng rồi thử lại nhé');
          await nghi(1000 * (lan + 1));
        }
        tien({ daGui: Math.min(file.size, (so + 1) * k), tong: file.size });
      }
      if (huy()) throw loiHuy();
      await API.post(`${duong}/xong`, {});
      dangNen({ tienDo: 0 });
      let matLienLac = 0;
      for (;;) {
        await nghi(2000);
        if (huy()) throw loiHuy();
        let tt = null;
        try {
          tt = await API.get(duong);
          matLienLac = 0;
        } catch (err) {
          if (!API.laMatMang(err) && !(err.status >= 500)) throw err;
          matLienLac += 1;
          if (matLienLac >= 15) throw new Error('Mất liên lạc với máy chủ khi đang xử lý video — cô thử gửi lại giúp nhé');
          continue;
        }
        if (tt.trangThai === 'xong') return { coNen: true, maTep: tt.maTep };
        if (tt.trangThai === 'loi') throw new Error(tt.loi || 'Chưa xử lý được video này — cô gửi lại giúp nhé');
        dangNen({ tienDo: Number(tt.tienDo) || 0 });
      }
    } catch (err) {
      API.del(duong).catch(() => {});
      throw err;
    }
  }

  const ATT_STATUS = {
    present: { label: 'Có mặt', cls: 'green', color: '#27ae60' },
    late: { label: 'Đến muộn', cls: 'orange', color: '#f2994a' },
    absent_excused: { label: 'Nghỉ có phép', cls: 'blue', color: '#2f80ed' },
    absent_unexcused: { label: 'Nghỉ không phép', cls: 'red', color: '#e74c3c' },
  };
  function badge(label, cls) { return `<span class="badge ${cls}">${esc(label)}</span>`; }

  return {
    esc, icon, fmtDate, fmtDateShort, fmtTime, timeAgo, todayStr, parseDate,
    ngayVN, thangVN, gioVN, soGioVN, thuVN, dongNgayViet,
    pageHeader, avatar, emptyState, studentBar, thanhChonBeTheoCap, noiTenNhom, toast, modal, closeModal,
    dongHopKhiDoiMan,
    badge, ATT_STATUS, DOW,
    nenAnh, nenVideo, guiVideoMayChu,
    maAnToan, dongThongTin,
  };
})();
