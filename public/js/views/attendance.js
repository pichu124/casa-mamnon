// Phân hệ Điểm danh.
// Phụ huynh: lịch điểm danh theo tháng của con. Giáo viên: điểm danh cả nhóm theo ngày.
//
// MỘT NGÀY, MỘT DÒNG VÀO/RA (Đ210): sáng cô chấm trạng thái và chụp một tấm
// "con đã tới lớp"; chiều cô bấm "Ghi con đã về", kèm ảnh nếu có chụp. Cả hai
// nửa nằm trên cùng một dòng bé ở màn của cô, và trong cùng một hộp chi tiết
// ngày ở màn của gia đình.
App.views.attendance = {
  month: null,   // phụ huynh: tháng đang xem 'YYYY-MM'
  date: null,    // giáo viên: ngày đang điểm danh 'YYYY-MM-DD'
  nhomId: null,  // cô: nhóm đang điểm danh, chỉ dùng khi cô phụ trách nhiều nhóm
  _byDate: {},   // phụ huynh: bản ghi theo ngày của tháng đang xem
  _roster: [],   // giáo viên: [{ student, record }] của ngày đang chọn

  STATUS_KEYS: ['present', 'late', 'absent_excused', 'absent_unexcused'],
  SHORT: { present: 'Có mặt', late: 'Muộn', absent_excused: 'Nghỉ CP', absent_unexcused: 'Nghỉ KP' },

  async render(root, params = []) {
    // MỘT MÀN, MỘT DÒNG VÀO/RA (Đ210, việc 1 + 3).
    //
    // Trước đợt này màn của cô có hai tab: '#/attendance' (Đón bé) và
    // '#/attendance/tra' (Trả bé). Nhà trường xin gộp về một dòng. Đường dẫn
    // cũ GIỮ NGUYÊN và lặng lẽ về màn gộp — điện thoại đã cài app còn giữ
    // đường dẫn ấy trong lịch sử, và một liên kết chết là cô bấm vào thấy
    // trang trắng.
    if (App.state.user.role === 'teacher') return this.renderTeacher(root);
    // VĂN PHÒNG CÓ MÀN RIÊNG, KHÔNG DÙNG LẠI MÀN CỦA CÔ VÀ KHÔNG RƠI VÀO MÀN
    // CỦA GIA ĐÌNH.
    //
    // Trước Đ97 ở đây chỉ có hai dòng, nên quản trị rơi xuống `renderParent` và
    // thấy lịch điểm danh tháng của MỘT BÉ BẤT KỲ — bé đứng đầu danh sách, vì
    // `App.state.students` của quản trị là toàn bộ bé trong phạm vi.
    //
    // Và cũng KHÔNG dùng lại `renderTeacher`: `routes/auth.js` chỉ gán
    // `nhomCuaCo` cho vai `teacher`, nên quản trị vào đó sẽ mở sổ điểm danh
    // với `nhomId` rỗng — tức chấm điểm danh cho cả trường một lượt. Việc của
    // văn phòng ở đây là RÀ SOÁT, không phải chấm thay cô.
    if (App.state.user.role === 'admin') return this.renderVanPhong(root);
    return this.renderParent(root, params);
  },

  // ---- Văn phòng: bảng rà soát sau 9 giờ, cả phạm vi mình quản ----
  //
  // Nhà trường yêu cầu ở điểm 4 (30/08): *"báo đỏ để admin kiểm tra lại sơ sót
  // hay con nghỉ để liên lạc với PH xác nhận"*. Người phải nhấc máy gọi là văn
  // phòng — cô chính là người "chưa kịp chấm", nên báo cho cô là báo cho đúng
  // người không cần được báo.
  //
  // Máy chủ đã trả sẵn theo phạm vi khi KHÔNG kèm `classId`: Cấp 1 nhận cả
  // trường, Cấp 3 chỉ nhận cơ sở mình. Nên màn này CỐ Ý không có ô chọn nhóm —
  // dựng ô chọn từ `App.state.classes` là mời quản lý cơ sở bấm sang nhóm cơ
  // sở khác rồi nhận 403, đúng lỗi đã vá ở Đ94.
  async renderVanPhong(root) {
    if (!this.date) this.date = UI.todayStr();
    let r;
    try {
      r = await API.get(`/api/attendance/ra-soat?date=${encodeURIComponent(this.date)}`);
    } catch (e) {
      root.innerHTML = UI.pageHeader('Điểm danh')
        + UI.emptyState('🗓️', e.message || 'Chưa mở được bảng rà soát');
      return;
    }
    const ds = r.danhSach || [];
    const tenNhom = (classId) => {
      const c = (App.state.classes || []).find(x => x.id === classId);
      return c ? c.name : '';
    };

    // SỔ ĐIỂM DANH CỦA CẢ PHẠM VI (Đ131). Nhà trường: "điểm danh thường do bảo
    // vệ chụp ở cổng, sau 8h30 admin điểm danh chứ không phải giáo viên — nên
    // admin, quản lý cơ sở được quyền check-in các lớp tại cơ sở". KHÔNG kèm
    // mã nhóm: máy chủ tự cắt theo phạm vi của tài khoản, đúng như bảng rà soát.
    let so = { students: [] };
    try {
      so = await API.get(`/api/attendance/class?date=${encodeURIComponent(this.date)}`);
    } catch (e) { so = { students: [], loi: e.message }; }
    this._roster = so.students || [];
    this._raSoat = r;
    this._ngayHocBu = so.ngayHocBu || null;
    const soBe = this._roster.length;
    const soNhom = new Set(this._roster.map(x => x.student.classId).filter(Boolean)).size;

    root.innerHTML = `
      ${this.theDauDiemDanh({
        tieuDe: 'Điểm danh',
        phu: [soNhom && `${soNhom} nhóm lớp`, soBe && `${soBe} bé`].filter(Boolean).join(' · '),
      })}
      <div class="card">
        <div class="muted small" style="line-height:1.6">
          ${r.datNepDuoc === false
    // Bảo vệ cổng không có nút chốt sổ (R2-C3): đừng kể việc họ không làm được.
    ? 'Tài khoản này xem và chấm được cả phạm vi mình phụ trách: chụp ảnh con tới lớp ở cổng.'
    : 'Văn phòng xem và chấm được cả phạm vi mình phụ trách: chụp ảnh con tới lớp ở cổng, và chốt sổ vắng sau giờ rà soát.'}
        </div>
        ${App.moduleEnabled('leave') ? `<div class="small mt-8">
          <a href="#/leave/lich-nghi" id="att-lich-nghi">${UI.icon('calendar', 14)} Lịch nghỉ của trường</a>
        </div>` : ''}
        ${App.moduleEnabled('ngayhoc') ? `<div class="small mt-8">
          <a href="#/ngayhoc" id="att-ngay-hoc">${UI.icon('calendar', 14)} Ngày học bù &amp; học thứ Bảy</a>
        </div>` : ''}
        ${this.theMocRaSoat(r)}
      </div>
      ${this.theNgayHoc()}
      ${this.theKetQuaChot()}
      ${this.theRaSoatVanPhong(r, ds, tenNhom)}
      ${this.theNgayDaKhoa()}
      <div id="att-nv-o"></div>
      ${this.theDiemDanhCoSo(so)}
      ${this.theBaoCao()}`;
    this.ganNutGoi(root);
    this.taiNhanVien();
  },

  // LỐI VÀO BÁO CÁO NGAY TẠI MÀN ĐIỂM DANH (góp ý 16/10, mục 2 + 3): *"lồng
  // ghép vào trong mục điểm danh và xuất báo cáo điểm danh luôn"*. Màn này chỉ
  // chỉ đường; tệp Excel và bảng đối chiếu do hai phân hệ ấy dựng. Phân hệ nào
  // tắt hay ngoài phần việc của tài khoản thì lối đó không vẽ — không lối nào
  // thì không có thẻ.
  theBaoCao() {
    const loi = [
      App.moduleEnabled('xuatbaocao') && ['#/xuatbaocao', 'Xuất báo cáo điểm danh (Excel)'],
      App.moduleEnabled('tienan') && ['#/tienan', 'Đối chiếu tiền ăn tháng'],
    ].filter(Boolean);
    if (!loi.length) return '';
    return `<div class="card" id="att-bao-cao">
      <div class="card-title">${UI.icon('report', 19)} Báo cáo</div>
      ${loi.map(([hash, chu]) => `
        <button class="btn outline block mt-8" onclick="location.hash='${hash}'">${UI.icon('chevron', 16)} ${chu}</button>`).join('')}
    </div>`;
  },

  // =========================================================================
  // GỌI XÁC NHẬN MỘT CHẠM (góp ý 06/10, mục 2 phần 1)
  // =========================================================================
  //
  // *"Khi hiện danh sách cần gọi xác nhận → khi click vào bé đó có thể ấn và
  // call trực tiếp với phụ huynh"*. Số điện thoại KHÔNG đi theo bảng rà soát:
  // bảng ấy mở cả cho tài khoản bảo vệ ở cổng (Đ156 — "KHÔNG mở được hồ sơ
  // bé"). Bấm Gọi thì hỏi đường hồ sơ bé, đường ấy đã chặn bảo vệ — nên ai
  // được thấy số thì thấy, bảo vệ nhận một câu nhờ văn phòng gọi.
  ganNutGoi(root) {
    for (const b of root.querySelectorAll('[data-goi-be]')) b.onclick = () => this.moGoi(b.dataset.goiBe);
  },

  async moGoi(studentId) {
    let s;
    try {
      s = await API.get(`/api/students/${encodeURIComponent(studentId)}`);
    } catch (_) {
      UI.modal(`<div class="muted" style="line-height:1.7">
        Tài khoản này không xem được số điện thoại của gia đình. Nhờ văn phòng cơ sở gọi xác nhận giúp nhé.
      </div><button class="btn outline block mt-14" onclick="UI.closeModal()">Đóng</button>`, 'Gọi xác nhận');
      return;
    }
    const dong = (nhan, so) => {
      const sach = String(so || '').replace(/\s/g, '');
      return `<div class="list-row">
        <div class="row-main"><div class="row-sub">${UI.esc(nhan)}</div><div class="row-title">${UI.esc(so || '—')}</div></div>
        ${sach ? `<a class="btn sm primary" href="tel:${UI.esc(sach)}">📞 Gọi</a>` : ''}
      </div>`;
    };
    const ph = (s.parents || []).map(p => dong(`${p.title || ''} ${p.name || ''}`.trim(), p.phone));
    const kc = (s.lienHeKhanCap || []).map(x => dong(`Khẩn cấp: ${x.hoTen}${x.quanHe ? ` (${x.quanHe})` : ''}`, x.dienThoai));
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:6px">${UI.esc(s.name)} · ${UI.esc(s.className || '')}</div>
      ${ph.join('') + kc.join('') || '<div class="muted small">Hồ sơ chưa có số điện thoại nào — nhờ văn phòng bổ sung.</div>'}
      <button class="btn outline block mt-14" onclick="UI.closeModal()">Đóng</button>`, 'Gọi xác nhận');
  },

  // =========================================================================
  // GIÁO VIÊN & NHÂN VIÊN — CHẤM CÔNG BẰNG ẢNH (góp ý 06/10, mục 2 phần 2)
  // =========================================================================
  //
  // Đứng ĐẦU danh sách nhóm, gập sẵn như mọi nhóm. Bấm một người → chụp ảnh:
  // lần đầu là giờ vào, lần hai là giờ ra. Người chụp chỉ thấy tên và giờ —
  // ảnh khuôn mặt người lớn chỉ Nhân sự / Ban giám hiệu mở được.
  // Tài khoản không chấm công (máy chủ trả 403) thì khối này không vẽ gì.
  async taiNhanVien() {
    const o = document.getElementById('att-nv-o');
    if (!o) return;
    let d;
    try { d = await API.get(`/api/attendance/nhan-vien?date=${encodeURIComponent(this.date)}`); } catch (_) { o.innerHTML = ''; return; }
    const ds = d.danhSach || [];
    if (!ds.length) { o.innerHTML = ''; return; }
    const daVao = ds.filter(x => x.gioVao).length;
    const moSan = this._nvMo ? ' open' : '';
    o.innerHTML = `<details class="card" id="att-nv" style="padding:0"${moSan}>
      <summary style="cursor:pointer;padding:12px 14px;font-weight:700;display:flex;gap:8px;align-items:center">
        <span>👩‍🏫 Giáo viên &amp; nhân viên</span>
        <span class="muted small" style="font-weight:500">${daVao}/${ds.length} đã chụp ảnh vào</span>
      </summary>
      <div style="padding:0 14px 8px">${ds.map(x => this.dongNhanVien(x, d.homNay)).join('')}</div>
    </details>`;
    const the = document.getElementById('att-nv');
    the.ontoggle = () => { this._nvMo = the.open; };
    for (const b of o.querySelectorAll('[data-chup-nv]')) b.onclick = () => this.chupNhanVien(b.dataset.chupNv);
    for (const b of o.querySelectorAll('[data-go-nv]')) b.onclick = () => this.goNhanVien(b.dataset.goNv);
  },

  dongNhanVien(x, homNay) {
    const gio = [x.gioVao ? `Vào ${x.gioVao}` : '', x.gioRa ? `Ra ${x.gioRa}` : ''].filter(Boolean).join(' · ');
    const nut = !homNay ? ''
      : (!x.gioVao
        ? `<button class="btn sm primary" data-chup-nv="${UI.esc(x.userId)}">📸 Chụp ảnh vào</button>`
        : (!x.gioRa
          ? `<button class="btn sm success-soft" data-chup-nv="${UI.esc(x.userId)}">📸 Chụp ảnh ra</button>`
          : '<span class="small" style="color:var(--success)">Đã đủ vào và ra</span>'))
        + (x.gioVao ? ` <button class="btn sm outline" data-go-nv="${UI.esc(x.userId)}">Gỡ lần chụp cuối</button>` : '');
    return `<div class="list-row" style="align-items:flex-start" id="att-nv-${UI.esc(x.userId)}">
      <span ${homNay && !x.gioRa ? `data-chup-nv="${UI.esc(x.userId)}" style="cursor:pointer"` : ''}>${UI.avatar(x.avatar, 40)}</span>
      <div class="row-main">
        <div class="row-title">${UI.esc(`${x.title ? `${x.title} ` : ''}${x.hoTen}`)} <span class="muted small">· ${UI.esc(x.vai)}</span></div>
        <div class="row-sub">${gio ? UI.esc(gio) : '<span class="muted">Chưa chụp ảnh vào</span>'}</div>
        <div class="flex" style="flex-wrap:wrap;gap:6px;margin-top:6px">${nut}</div>
      </div>
    </div>`;
  },

  chupNhanVien(userId) {
    const o = document.createElement('input');
    o.type = 'file';
    o.accept = 'image/*';
    o.capture = 'environment';
    o.onchange = async () => {
      const f = o.files && o.files[0];
      if (!f) return;
      try {
        const anh = await UI.nenAnh(f, { canhToiDa: 900, chatLuong: 0.72 });
        const kq = await API.post('/api/attendance/nhan-vien/anh', { userId, anh });
        UI.toast(kq.phan === 'ra' ? `Đã ghi giờ ra ${kq.gioRa}` : `Đã ghi giờ vào ${kq.gioVao}`, 'success');
        this._nvMo = true;
        this.taiNhanVien();
      } catch (e) { UI.toast(e.message || 'Chưa gửi được ảnh', 'error'); }
    };
    o.click();
  },

  async goNhanVien(userId) {
    if (!confirm('Gỡ lần chụp gần nhất của người này hôm nay?')) return;
    try {
      await API.post('/api/attendance/nhan-vien/go', { userId });
      UI.toast('Đã gỡ', 'success');
      this._nvMo = true;
      this.taiNhanVien();
    } catch (e) { UI.toast(e.message || 'Chưa gỡ được', 'error'); }
  },

  // Sổ điểm danh của cả cơ sở, xếp theo nhóm — mỗi nhóm một khối gập được.
  //
  // Không có ô chọn nhóm (xem chú thích renderVanPhong): danh sách đã do máy
  // chủ cắt theo phạm vi, và một cơ sở 100 bé gập theo nhóm thì cuộn tới nhóm
  // nào bấm nhóm đó, không cần chọn trước. Dòng bé dùng CHUNG với màn của cô
  // (`rosterRow`) để hai vai chấm cùng một cách, sửa một chỗ là đủ.
  theDiemDanhCoSo(so) {
    const ds = (so && so.students) || [];
    if (so && so.loi) return `<div class="card muted small">${UI.esc(so.loi)}</div>`;
    if (!ds.length) return '';
    const theoNhom = new Map();
    for (const r of ds) {
      const k = r.student.classId || '';
      if (!theoNhom.has(k)) theoNhom.set(k, { ten: r.student.className || 'Chưa xếp nhóm', ds: [] });
      theoNhom.get(k).ds.push(r);
    }
    // GẬP SẴN (góp ý 06/10, mục 2): *"hiện hết tên học sinh thế kéo tìm rất là
    // mệt. Đầu tiên sẽ hiện: Giáo viên, Lớp 1, Lớp 2… click vào sẽ hiện ra toàn
    // bộ danh sách"*. Trước đây ba nhóm trở xuống thì mở sẵn hết. Chỉ còn mở
    // sẵn khi phạm vi có đúng một nhóm — gập một nhóm duy nhất là bắt bấm thừa.
    const moSan = theoNhom.size <= 1;
    const tach = this.ngayTach();
    return [...theoNhom.values()]
      .sort((a, b) => a.ten.localeCompare(b.ten, 'vi'))
      .map(n => {
        const { coHoc, khongHoc } = this.chiaNgayHoc(n.ds, tach);
        const daCham = coHoc.filter(r => r.record).length;
        return `<details class="card" style="padding:0"${moSan ? ' open' : ''}>
          <summary style="cursor:pointer;padding:12px 14px;font-weight:700;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <span>${UI.esc(n.ten)}</span>
            <span class="muted small" style="font-weight:500">${coHoc.length
    ? `${daCham}/${coHoc.length} đã điểm danh` : 'Hôm nay không bé nào học'}</span>
          </summary>
          <div style="padding:0 14px 8px">${coHoc.map(r => this.rosterRow(r)).join('')}${this.theBeKhongHoc(khongHoc)}</div>
        </details>`;
      }).join('');
  },

  // BA TRẠNG THÁI, KHÔNG PHẢI HAI.
  //
  // Máy chủ ép `soCanRaSoat: 0` và `danhSach: []` khi chưa qua giờ rà soát, nên
  // "7 giờ 30 sáng, chưa tới giờ" và "đã qua 9 giờ, mọi bé đều xong" trông y
  // hệt nhau nếu chỉ nhìn độ dài mảng. Nói gộp hai cái đó là nói dối văn phòng
  // đúng lúc họ cần tin nhất.
  //
  // Và màn rỗng KHÔNG phải một ô trống chờ lấp: "không bé nào cần gọi" là việc
  // của người lớn đã xong, là tin tốt. QUY TẮC 2 cấm trình bày "chưa" như một
  // thất bại — ở đây còn không có chữ "chưa" nào của một đứa trẻ cả.
  // ĐỔI MỐC GIỜ RÀ SOÁT NGAY TẠI CHỖ NÓ CÓ NGHĨA (Đ155, DD-07).
  //
  // Đặt ở màn Điểm danh chứ không giấu trong Quản trị: người thấy bảng rà soát
  // kêu sai giờ chính là người muốn đổi nó, và bắt họ đi tìm một tab khác là
  // cách chắc chắn để không ai đổi bao giờ. Cô đọc được mốc, chỉ quản trị mới
  // đổi — máy chủ đã chốt vai, chỗ này chỉ giấu nút cho đỡ mời gọi.
  theMocRaSoat(r) {
    const u = App.state.user || {};
    const chu = this.chuGioRaSoat(r);
    if (u.role !== 'admin' || r.datNepDuoc === false) {
      return `<div class="muted small mt-8">Bảng rà soát của trường chốt lúc ${UI.esc(chu)}.</div>`;
    }
    return `
      <div class="flex mt-8" style="gap:8px;align-items:center;flex-wrap:wrap">
        <span class="muted small">Bảng rà soát chốt lúc</span>
        <input type="time" id="dd-moc-ra-soat" value="${UI.esc(String(r.gioRaSoat || '09:00'))}"
               style="max-width:130px">
        <button class="btn sm outline" onclick="App.views.attendance.luuMocRaSoat()">Lưu mốc giờ</button>
      </div>
      <div class="muted small mt-8" style="line-height:1.6">
        Trước mốc này bảng rà soát im lặng, vì các cô vẫn đang đón bé. Trường
        điểm danh từ mấy giờ thì đặt đúng giờ đó.
      </div>`;
  },

  async luuMocRaSoat() {
    const o = document.getElementById('dd-moc-ra-soat');
    if (!o) return;
    try {
      const kq = await API.put('/api/attendance/cai-dat', { gioRaSoat: o.value });
      UI.toast(`Đã đặt mốc rà soát lúc ${kq.gioRaSoatChu}`);
      this.render(document.getElementById('view'), []);
    } catch (e) {
      UI.toast(e.message || 'Chưa lưu được mốc giờ', 'error');
    }
  },

  // MỐC GIỜ RÀ SOÁT NÓI BẰNG TIẾNG CỦA TRƯỜNG (Đ155).
  //
  // Máy chủ trả `gioRaSoat` dạng "HH:MM" và `gioRaSoatChu` dạng "8h30" — dùng
  // chữ, vì "chốt lúc 08:30 giờ" không phải câu tiếng Việt. Vẫn có đường lùi
  // cho điện thoại còn giữ bản giao diện cũ trong bộ nhớ đệm: nếu máy chủ chưa
  // gửi `gioRaSoatChu` thì tự dựng lấy từ "HH:MM", và nếu nhận được một con số
  // (bản trước Đ155 trả về số 9) thì vẫn đọc xuôi thành "9h".
  chuGioRaSoat(r) {
    if (r && r.gioRaSoatChu) return String(r.gioRaSoatChu);
    const g = String((r && r.gioRaSoat) != null ? r.gioRaSoat : '');
    const m = g.match(/^(\d{1,2}):(\d{2})$/);
    if (m) return m[2] === '00' ? `${Number(m[1])}h` : `${Number(m[1])}h${m[2]}`;
    return g ? `${g}h` : '9h';
  },

  theRaSoatVanPhong(r, ds, tenNhom) {
    // Ngày không học (Đ261i): máy chủ đã trả danh sách rỗng, và "Cả trường đã
    // xong — mọi bé đều đã có dòng điểm danh" là câu sai vào thứ Bảy.
    if (r.ngayKhongHoc && !ds.length) {
      return `<div class="card" id="att-ngay-khong-hoc">
        <div class="card-title">${r.ngayKhongHoc === 'cuoi-tuan'
    ? 'Thứ Bảy, Chủ nhật không cần rà soát' : 'Trường nghỉ, không cần rà soát'}</div>
        <div class="muted small" style="line-height:1.7">
          Ngày này không phải ngày học nên văn phòng không cần gọi cuộc nào.
          Bé nào vẫn tới trường thì vẫn chấm như mọi ngày.
        </div>
      </div>`;
    }
    if (!r.quaGio) {
      return `<div class="card">
        <div class="card-title">Sáng nay còn đang điểm danh</div>
        <div class="muted small" style="line-height:1.7">
          Bảng rà soát chốt lúc ${UI.esc(this.chuGioRaSoat(r))}. Trước giờ đó các cô
          vẫn đang đón bé và chấm sổ, nên bảng này chỉ có nghĩa sau giờ đó.
          Quay lại sau ${UI.esc(this.chuGioRaSoat(r))} nhé.
        </div>
      </div>`;
    }
    if (!ds.length) {
      return `<div class="card" style="border-left:4px solid var(--success)">
        <div class="card-title" style="color:var(--success)">
          ${UI.icon('check', 16)} Cả trường đã xong
        </div>
        <div class="muted small" style="line-height:1.7">
          Đã qua ${UI.esc(this.chuGioRaSoat(r))} và mọi bé đều đã có dòng điểm danh,
          hoặc đã có đơn nghỉ được duyệt. Văn phòng không cần gọi cuộc nào.
        </div>
        ${r.soDaCoDonNghi ? `<div class="muted small mt-8">
          ${UI.esc(String(r.soDaCoDonNghi))} bé đang nghỉ có đơn đã duyệt.
        </div>` : ''}
        ${r.soTruongNghi ? `<div class="muted small mt-8">
          ${UI.esc(String(r.soTruongNghi))} bé nghỉ theo lịch nghỉ của trường — không cần điểm danh.
        </div>` : ''}
        ${this.dongKhongPhaiNgayHoc(r, '')}
      </div>`;
    }
    // GẬP SẴN (góp ý 20/10, D1): danh sách dài đẩy cả sổ điểm danh xuống
    // dưới. Tiêu đề vẫn nói đủ số bé cần gọi; bấm mới mở danh sách.
    return `
      <div class="card" style="border-left:4px solid var(--danger)">
        <details id="att-can-goi">
        <summary class="card-title" style="color:var(--danger)">
          ${UI.icon('bell', 16)} Cần gọi xác nhận: ${UI.esc(String(ds.length))} bé
        </summary>
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">
          Đã qua ${UI.esc(this.chuGioRaSoat(r))} mà những bé dưới đây chưa có dòng
          điểm danh nào, và cũng chưa có đơn nghỉ được duyệt. Có thể cô chưa kịp chấm,
          cũng có thể gia đình quên báo — gọi một cuộc cho chắc.
        </div>
        ${ds.map(x => `
          <div class="list-row">
            ${UI.avatar(x.avatar, 34)}
            <div class="row-main">
              <div class="row-title">${UI.esc(x.hoTen)}</div>
              ${tenNhom(x.classId) ? `<div class="row-sub">${UI.esc(tenNhom(x.classId))}</div>` : ''}
            </div>
            <button class="btn sm outline" data-goi-be="${UI.esc(x.studentId)}">📞 Gọi</button>
          </div>`).join('')}
        ${r.soDaCoDonNghi ? `<div class="muted small mt-8">
          ${UI.esc(String(r.soDaCoDonNghi))} bé khác đang nghỉ có đơn đã duyệt — không cần gọi.
        </div>` : ''}
        ${r.soTruongNghi ? `<div class="muted small mt-8">
          ${UI.esc(String(r.soTruongNghi))} bé khác nghỉ theo lịch nghỉ của trường — không cần gọi.
        </div>` : ''}
        ${this.dongKhongPhaiNgayHoc(r, 'khác ')}
        ${this.nutChotVang(ds.length)}
        </details>
      </div>`;
  },

  // Bé không có ngày học hôm đó (Đ263): thứ Bảy không đăng ký học, cuối tuần
  // cơ sở không học bù. Máy chủ đã bỏ các bé ấy khỏi danh sách; dòng này chỉ
  // nói vì sao danh sách ngắn hơn số bé trên màn — chữ xám, không phải lời nào
  // về bé (QUY TẮC 2).
  dongKhongPhaiNgayHoc(r, khac) {
    if (!r || !r.soKhongPhaiNgayHoc) return '';
    return `<div class="muted small mt-8" id="att-khong-phai-ngay-hoc">
      ${UI.esc(String(r.soKhongPhaiNgayHoc))} bé ${khac}hôm nay không học — không cần gọi, sổ không ghi gì cho các bé ấy.
    </div>`;
  },

  // Nút chốt sổ vắng — chỉ cho HÔM NAY, và nằm cuối bảng rà soát: gọi xác nhận
  // xong mới chốt, không phải bấm trước rồi gọi sau.
  nutChotVang(soBe) {
    if (this.ngayDaKhoa() || !soBe) return '';
    // Máy chủ đã chặn (Đ156); chỗ này chỉ để không mời bấm một nút sẽ bị từ
    // chối. Chưa có trường thì coi như được, để bản giao diện cũ trong bộ nhớ
    // đệm của điện thoại vẫn hiện nút y như trước.
    if (this._raSoat && this._raSoat.datNepDuoc === false) return '';
    return `
      <div class="muted small mt-8" style="line-height:1.6">
        Gọi xác nhận xong mà bé không tới thì chốt sổ một lượt: ${UI.esc(String(soBe))} bé
        chưa có dòng điểm danh sẽ được ghi <b>Nghỉ không phép</b>; bé có đơn nghỉ được duyệt
        thì ghi <b>Nghỉ có phép</b>. Bé tới muộn mà được chụp ảnh sau đó vẫn đổi lại thành có mặt.
      </div>
      <button class="btn outline block mt-8" id="att-chot-vang" onclick="App.views.attendance.chotVang()">
        ${UI.icon('check', 16)} Chốt sổ vắng cho ${UI.esc(String(soBe))} bé
      </button>`;
  },

  chotVang() {
    const r = this._raSoat || {};
    const n = (r.danhSach || []).length;
    UI.modal(`
      <p style="line-height:1.6">Ghi <b>Nghỉ không phép</b> cho <b>${UI.esc(String(n))} bé</b> chưa có dòng
        điểm danh và chưa có đơn nghỉ được duyệt?</p>
      <p class="muted small" style="line-height:1.6">
        Bé có đơn nghỉ được duyệt sẽ được ghi <b>Nghỉ có phép</b>. Bé đã có dòng điểm danh giữ nguyên.
        Chốt xong mà bé tới lớp và được chụp ảnh thì dòng đó đổi lại thành có mặt.
      </p>
      ${r.soKhongPhaiNgayHoc ? `<p class="muted small" style="line-height:1.6">
        ${UI.esc(String(r.soKhongPhaiNgayHoc))} bé hôm nay không học — sổ không ghi gì cho các bé ấy.
      </p>` : ''}
      <button class="btn primary block mt-14" id="att-chot-dong-y">Chốt sổ vắng</button>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, 'Chốt sổ vắng');
    document.getElementById('att-chot-dong-y').onclick = async () => {
      try {
        const kq = await API.post('/api/attendance/chot-vang',
          { date: this.date, classId: this.nhomId || undefined });
        UI.closeModal();
        UI.toast(`Đã ghi ${kq.soNghiKhongPhep} bé nghỉ không phép và ${kq.soNghiCoPhep} bé nghỉ có phép`, 'success');
        // Lời giải thích của máy chủ (trường nghỉ, ngày không học) dài hơn
        // một thông báo nổi kịp đọc — giữ lại thành thẻ trên màn vừa vẽ lại.
        this._ketQuaChot = kq.lyDo ? { date: kq.date, lyDo: kq.lyDo } : null;
        App.route();
        App.refreshBadges();
      } catch (e) { UI.toast(e.message || 'Chưa chốt được sổ', 'error'); }
    };
  },

  // ---- Phụ huynh: lịch tháng của con ----
  async renderParent(root, params = []) {
    // '#/attendance/<ngày>/<mã bé>' (Đ239-vá4): tin đẩy chỉ mở địa chỉ, không
    // chọn bé như màn Thông báo — nhà hai con chạm tin của bé này mà màn đang
    // để bé kia thì địa chỉ phải tự chọn đúng bé. Mã không phải con của tài
    // khoản thì bỏ qua, màn mở như địa chỉ không có mã.
    const maBe = params[1] || '';
    if (maBe && (App.state.students || []).some(s => s.id === maBe)) App.state.currentStudentId = maBe;
    const current = App.currentStudent();
    if (!current) {
      root.innerHTML = UI.pageHeader('Điểm danh') + UI.emptyState('🎒', 'Chưa có bé nào liên kết với tài khoản này');
      return;
    }
    // '#/attendance/<ngày>' là địa chỉ thông báo "Con đã được đón về" trỏ tới:
    // mở đúng tháng ấy rồi mở hộp của ngày ấy, để chạm thông báo là thấy ảnh.
    const moNgay = /^\d{4}-\d{2}-\d{2}$/.test(params[0] || '') ? params[0] : '';
    if (moNgay) this.month = moNgay.slice(0, 7);
    if (!this.month) this.month = UI.todayStr().slice(0, 7);
    // Ảnh của tháng hỏi song song với sổ điểm danh. Hỏng đường ảnh thì màn
    // điểm danh vẫn phải dựng bình thường — ảnh là phần thêm, không phải phần
    // chính.
    const [records, kho] = await Promise.all([
      API.get(`/api/attendance?studentId=${encodeURIComponent(current.id)}&month=${this.month}`),
      API.get(`/api/attendance/anh?studentId=${encodeURIComponent(current.id)}&month=${this.month}`)
        .catch(() => ({ anh: [] })),
    ]);
    this._byDate = {};
    records.forEach(r => { this._byDate[r.date] = r; });
    this._anhTheoNgay = {};
    (kho.anh || []).forEach(a => { this._anhTheoNgay[a.date] = a; });
    // Ảnh lúc ra về: khoá riêng `anhVe`.
    this._anhVeTheoNgay = {};
    (kho.anhVe || []).forEach(a => { this._anhVeTheoNgay[a.date] = a; });
    // Ghi chú lúc ra về (Đ242D); ghi chú lúc vào lớp là `note` của dòng.
    this._ghiChuVeTheoNgay = {};
    (kho.ghiChuVe || []).forEach(x => { this._ghiChuVeTheoNgay[x.date] = x.ghiChu; });

    const [y, m] = this.month.split('-').map(Number);
    const counts = { present: 0, late: 0, absent_excused: 0, absent_unexcused: 0 };
    records.forEach(r => { if (counts[r.status] !== undefined) counts[r.status] += 1; });
    const recent = records.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);

    root.innerHTML = `
      ${UI.pageHeader('Điểm danh')}
      ${UI.studentBar()}${UI.thanhChonBeTheoCap()}
      <div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px">
        <button class="btn outline sm" onclick="App.views.attendance.changeMonth(-1)" aria-label="Tháng trước">‹</button>
        <b>Tháng ${m}/${y}</b>
        <button class="btn outline sm" onclick="App.views.attendance.changeMonth(1)" aria-label="Tháng sau">›</button>
      </div>
      <div class="stat-row">
        ${this.STATUS_KEYS.filter(k => k !== 'late' || counts.late > 0).map(k => `
          <div class="stat-box">
            <div class="stat-num" style="color:${this.trangThai(k).color}">${counts[k]}</div>
            <div class="stat-label">${UI.esc(this.SHORT[k])}</div>
          </div>`).join('')}
      </div>
      <div class="muted small" style="text-align:center;margin:-6px 0 12px;line-height:1.6">
        Số ngày con ăn ở trường tháng này (để đối chiếu tiền ăn): <b>${counts.present + counts.late}</b>
      </div>
      <div class="card">
        <div class="card-title">${UI.icon('calendar', 19)} Lịch điểm danh của con</div>
        ${this.calendarHtml(y, m)}
        <div class="flex mt-14" style="flex-wrap:wrap;gap:10px;justify-content:center">
          ${this.STATUS_KEYS.map(k => `
            <span class="small muted flex" style="gap:5px">
              <span style="width:8px;height:8px;border-radius:50%;background:${this.trangThai(k).color};display:inline-block"></span>${UI.esc(this.trangThai(k).label)}
            </span>`).join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-title">${UI.icon('clock', 19)} Bản ghi gần nhất</div>
        ${recent.length
          ? recent.map(r => this.recordRow(r)).join('')
          : UI.emptyState('🗓️', 'Tháng này chưa có dữ liệu điểm danh của con')}
      </div>`;
    if (moNgay) {
      // Đổi tháng hay chọn bé khác là vẽ lại theo địa chỉ đang mở — bỏ phần
      // ngày khỏi địa chỉ để hộp không tự bật lên lần nữa.
      history.replaceState(null, '', '#/attendance');
      this.showDay(moNgay);
    }
  },

  // MÀU CỦA MỘT TRẠNG THÁI TRÊN MÀN NÀY. "Nghỉ không phép" là CAM — chỗ duy
  // nhất có màu cảnh báo, như màn cô đang chấm và như hướng dẫn (R2-L6). Bảng
  // dùng chung UI.ATT_STATUS tô đỏ, và ui.js thì không được đổi thứ đang có,
  // nên màn gia đình và dòng ngày đã khoá lấy màu qua đây.
  trangThai(k) {
    const st = UI.ATT_STATUS[k];
    if (k === 'absent_unexcused' && st) return { ...st, cls: 'dd-cam', color: '#c2410c' };
    return st;
  },

  // Lưới lịch tháng: hàng đầu T2..CN, ô ngoài tháng làm mờ (dim).
  calendarHtml(y, m) {
    const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7; // số ô đệm trước ngày 1 (tuần bắt đầu T2)
    const daysInMonth = new Date(y, m, 0).getDate();
    const prevDays = new Date(y, m - 1, 0).getDate();
    const total = Math.ceil((lead + daysInMonth) / 7) * 7;
    const today = UI.todayStr();
    let cells = '';
    for (let i = 0; i < total; i++) {
      const dayNum = i - lead + 1;
      if (dayNum < 1 || dayNum > daysInMonth) {
        cells += `<div class="cal-cell dim">${dayNum < 1 ? prevDays + dayNum : dayNum - daysInMonth}</div>`;
        continue;
      }
      const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const rec = this._byDate[dateStr];
      const st = rec ? this.trangThai(rec.status) : null;
      const moDuoc = !!rec;
      cells += `
        <div class="cal-cell ${moDuoc ? 'clickable' : ''}"
          ${moDuoc ? `onclick="App.views.attendance.showDay('${dateStr}')"` : ''}
          ${dateStr === today ? 'style="outline:2px solid var(--primary)"' : ''}>
          ${dayNum}
          <span class="dots"><span class="dot" style="background:${st ? st.color : 'transparent'}"></span></span>
        </div>`;
    }
    return `<div class="att-cal">
      ${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => `<div class="cal-head">${d}</div>`).join('')}
      ${cells}
    </div>`;
  },

  // MỘT NGÀY TRONG DANH SÁCH THÁNG CỦA GIA ĐÌNH (Đ131, theo ảnh mẫu của
  // trường): ảnh thu nhỏ lúc vào lớp ngay trên dòng, "Vào lớp HH:MM · Ra về
  // HH:MM" — không phải bấm từng ngày mới thấy mặt con. `loading="lazy"`: một
  // tháng là hơn hai chục ảnh, chỉ tải khi cuộn tới.
  recordRow(r) {
    const st = this.trangThai(r.status) || UI.ATT_STATUS.present;
    const times = [r.checkIn ? `Vào lớp ${r.checkIn}` : null, r.checkOut ? `Ra về ${r.checkOut}` : null].filter(Boolean).join(' · ');
    const ghiVe = (this._ghiChuVeTheoNgay || {})[r.date] || '';
    const a = (this._anhTheoNgay || {})[r.date];
    const ve = (this._anhVeTheoNgay || {})[r.date];
    // Ảnh lúc ra về (góp ý 16/10, PH2) đứng ngay sau ảnh lúc tới lớp.
    const anhNho = [a && a.file && [a.file, 'Ảnh con tới lớp'], ve && [ve.file, 'Ảnh con lúc ra về']].filter(Boolean);
    return `
      <div class="list-row clickable" onclick="App.views.attendance.showDay('${UI.esc(r.date)}')">
        ${anhNho.length
          ? `<span style="display:flex;gap:4px;flex:none">${anhNho.map(([file, chu]) => `
              <img src="/api/attendance/anh/${UI.esc(file)}" alt="${chu}" loading="lazy"
               style="width:42px;height:42px;flex:none;border-radius:10px;object-fit:cover;border:2px solid ${st.color}">`).join('')}</span>`
          : `<span style="width:10px;height:10px;border-radius:50%;background:${st.color};flex:none"></span>`}
        <div class="row-main">
          <div class="row-title">${UI.esc(UI.fmtDate(r.date))}</div>
          <div class="row-sub">${UI.esc(times || 'Không ghi nhận giờ vào/ra')}${r.note ? ` · ${UI.esc(r.note)}` : ''}${ghiVe ? ` · Lúc về: ${UI.esc(ghiVe)}` : ''}</div>
        </div>
        <span class="row-end">${UI.badge(st.label, st.cls)}</span>
      </div>`;
  },

  // MỘT NGÀY CỦA CON: trạng thái, ảnh tới lớp và ảnh ra về, giờ vào và giờ ra.
  showDay(dateStr) {
    const r = this._byDate[dateStr];
    if (!r) return;
    const st = this.trangThai(r.status) || UI.ATT_STATUS.present;
    UI.modal(`
      <div class="center">
        <div class="muted small">${UI.esc(UI.fmtDate(dateStr))}</div>
        <div class="mt-8">${UI.badge(st.label, st.cls)}</div>
      </div>
      ${this.anhCuaNgay(dateStr)}
      <div class="mt-14">
        ${this.detailRow('Giờ đến lớp', r.checkIn || '—')}
        ${this.detailRow('Giờ ra về', r.checkOut || '—')}
        ${this.detailRow('Ghi chú của cô', r.note || 'Không có ghi chú')}
        ${(this._ghiChuVeTheoNgay || {})[dateStr]
          ? this.detailRow('Ghi chú lúc ra về', this._ghiChuVeTheoNgay[dateStr]) : ''}
      </div>`, 'Chi tiết điểm danh');
  },

  // Ảnh của một ngày, nếu cô có chụp.
  //
  // Ngày không có ảnh thì KHÔNG hiện gì cả — không khung xám, không chữ "chưa
  // có ảnh". Cô chụp được hôm nào hay hôm ấy; biến ngày không có ảnh thành một
  // ô trống chờ lấp là đặt lên vai cô một nghĩa vụ mỗi ngày mà không ai hứa.
  //
  // Có ảnh lúc ra về (góp ý 16/10, PH2) thì hai tấm đứng cạnh nhau, mỗi tấm
  // một chú thích.
  anhCuaNgay(date) {
    const a = (this._anhTheoNgay || {})[date];
    const ve = (this._anhVeTheoNgay || {})[date];
    if (!a && !ve) return '';
    // Ghi chú cô gõ ở màn "Xem lại" (Đ242D) đứng ngay dưới tấm ảnh của lượt ấy.
    const ghiVao = ((this._byDate || {})[date] || {}).note || '';
    const ghiRa = (this._ghiChuVeTheoNgay || {})[date] || '';
    const ghi = (chu) => (chu
      ? `<div class="small mt-8" style="line-height:1.5;text-align:left;white-space:pre-wrap">📝 ${UI.esc(chu)}</div>` : '');
    // GIỜ TỚI LỚP ĐANG GHI LÀ GIỜ CÔ SỬA TAY (Đ255) thì không hiện giờ chụp
    // của ảnh TỚI LỚP: cô chụp bù 17:00 rồi sửa giờ thành 07:45 là gia đình
    // đọc hai giờ khác nhau cho cùng một buổi sáng. Ảnh ra về không đụng.
    const anGioChup = !!(a && a.gioVaoDaSua);
    if (!ve) {
      return `
      <div class="mt-14 center att-anh-ngay">
        <img src="/api/attendance/anh/${UI.esc(a.file)}" alt="Ảnh con tới lớp"
          style="max-width:100%;border-radius:12px">
        ${anGioChup ? '' : `<div class="muted small mt-8">Cô chụp lúc ${UI.esc(a.taoLuc || '')}</div>`}
        ${ghi(ghiVao)}
      </div>`;
    }
    const tam = (x, chu, ghiChu, hienGioChup = true) => `
        <div class="att-anh-ngay" style="flex:1;min-width:0">
          <img src="/api/attendance/anh/${UI.esc(x.file)}" alt="${chu}" style="max-width:100%;border-radius:12px">
          <div class="muted small mt-8">${chu}${hienGioChup && x.taoLuc ? ` · cô chụp lúc ${UI.esc(x.taoLuc)}` : ''}</div>
          ${ghi(ghiChu)}
        </div>`;
    return `
      <div class="mt-14 center" style="display:flex;gap:10px;align-items:flex-start">
        ${a ? tam(a, 'Ảnh con tới lớp', ghiVao, !anGioChup) : ''}${tam(ve, 'Ảnh con lúc ra về', ghiRa)}
      </div>`;
  },

  // Bản dùng chung nằm ở UI.dongThongTin; giữ tên cũ để chỗ gọi khỏi đổi.
  // Khác biệt duy nhất: giá trị trống nay hiện "—" thay vì một ô trắng.
  detailRow(label, value) {
    return UI.dongThongTin(label, value);
  },

  changeMonth(delta) {
    const [y, m] = this.month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    this.month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    App.route();
  },

  // ---- Cô: điểm danh nhóm theo ngày ----
  //
  // Cô mầm non có thể phụ trách 2–3 nhóm. Dồn trẻ của mấy nhóm vào một danh sách
  // là cô điểm danh nhầm nhóm mà không hay biết, nên khi cô có nhiều hơn một
  // nhóm thì màn hình bắt chọn nhóm trước. Cô một nhóm không thấy ô chọn này và
  // số thao tác không đổi một chút nào.
  async renderTeacher(root) {
    if (!this.date) this.date = UI.todayStr();
    const dsNhom = (App.state.user.nhomCuaCo || []);
    if (dsNhom.length > 1 && !dsNhom.some(n => n.id === this.nhomId)) {
      this.nhomId = dsNhom[0].id;
    }
    if (dsNhom.length <= 1) this.nhomId = null;
    const q = `date=${this.date}` + (this.nhomId ? `&classId=${encodeURIComponent(this.nhomId)}` : '');
    const [data, raSoat] = await Promise.all([
      API.get(`/api/attendance/class?${q}`),
      API.get(`/api/attendance/ra-soat?${q}`).catch(() => ({ quaGio: false, danhSach: [] })),
    ]);
    this._roster = data.students;
    this._raSoat = raSoat;
    this._truongNghi = data.truongNghi || null;
    this._ngayHocBu = data.ngayHocBu || null;
    const { coHoc, khongHoc } = this.chiaNgayHoc(this._roster, this.ngayTach());
    const tenNhom = this.nhomId
      ? (dsNhom.find(n => n.id === this.nhomId) || {}).name || ''
      : UI.noiTenNhom(dsNhom);
    const total = this._roster.length;
    // Thẻ từng bé chỉ dựng cho ngày đang chấm được; ngày đã khoá và nhóm chưa
    // có bé vẫn nằm trong một thẻ chung như trước.
    const theRieng = total && !this.ngayDaKhoa();
    // Ngày có bé không học (Đ263) thì không mời "Cả nhóm có mặt": đường ấy ghi
    // cho MỌI bé của nhóm, kể cả bé không ai chờ tới — cô chấm từng bé. Ngày
    // cả nhóm không học (Đ289) cũng vậy: không bé nào để mà "cả nhóm có mặt".
    const caNhomKhongHoc = !!total && this._roster.every(r => this.khongHoc(r));

    root.innerHTML = `
      ${this.theDauDiemDanh({
        tieuDe: 'Điểm danh',
        phu: [tenNhom && (/^nhóm\s/i.test(tenNhom) ? tenNhom : `Nhóm ${tenNhom}`), `${total} bé`].filter(Boolean).join(' · '),
        chonNhom: dsNhom.length > 1 ? `
          <label class="dd-chon-nhom">
            <span>Nhóm lớp</span>
            <select onchange="App.views.attendance.setNhom(this.value)">
              ${dsNhom.map(n => `<option value="${UI.esc(n.id)}" ${n.id === this.nhomId ? 'selected' : ''}>${UI.esc(n.name)}</option>`).join('')}
            </select>
          </label>` : '',
        coOSo: true,
      })}
      ${this.theOSo()}
      ${this.theTruongNghi()}
      ${this.theNgayHoc()}
      ${caNhomKhongHoc ? this.theKhongPhaiNgayHoc() : ''}
      ${this.theNgayDaKhoa()}
      ${this.theKetQuaChot()}
      ${this.theRaSoat()}
      <div class="${theRieng ? 'dd-ds' : 'card'}">
        ${total
          ? coHoc.map(r => this.rosterRow(r)).join('') + this.theBeKhongHoc(khongHoc)
          : UI.emptyState('🎒', 'Nhóm chưa có bé nào')}
      </div>
      ${theRieng && !khongHoc.length && !caNhomKhongHoc ? `
      <div class="muted small" style="line-height:1.6;margin:0 2px 8px">
        Hôm nào không chụp ảnh được (máy hỏng, mất mạng ở cổng) thì ghi tay một lượt:
      </div>
      <button class="btn block dd-ca-nhom" onclick="App.views.attendance.markAll()">${UI.icon('check', 18)} Cả nhóm có mặt (không kèm ảnh)</button>` : ''}`;
    this.ganNutGoi(root);
  },

  // PHẦN ĐẦU MÀN ĐIỂM DANH THEO NGÀY (Đ258-T), dùng chung cho cô và văn phòng.
  //
  // Dựng ngay ở đây chứ không qua `UI.pageHeader`: hai nút ngày nằm trong phần
  // đầu, mà `ui.js` là tệp cả ứng dụng dựa vào. `coOSo` báo ngay dưới là hàng ô
  // đếm, để phần đầu chừa chỗ cho hàng ấy gối lên.
  theDauDiemDanh({ tieuDe, phu, chonNhom = '', coOSo = false }) {
    return `
      <div class="dd-dau${coOSo ? ' dd-dau-co-o' : ''}">
        <div class="dd-dau-tren">
          <button type="button" class="back-btn" onclick="history.back()" aria-label="Quay lại">${UI.icon('back', 20)}</button>
          <div>
            <h1>${UI.esc(tieuDe)}</h1>
            ${phu ? `<div class="dd-dau-phu">${UI.esc(phu)}</div>` : ''}
          </div>
        </div>
        ${chonNhom}
        ${this.theChonNgay()}
      </div>`;
  },

  // HAI NÚT NGÀY (Đ258-T): "Hôm nay" là việc của mọi buổi sáng, xem lại ngày
  // khác là việc hiếm. Ô ngày của hệ điều hành vẫn là ô DUY NHẤT trên màn, phủ
  // trong suốt lên nút "Ngày khác" để một chạm là mở lịch. Luật khoá ngày không
  // đổi (`ngayDaKhoa`), và dòng ngày tiếng Việt vẫn đứng ngay dưới — lý do có
  // dòng ấy ghi ở `UI.dongNgayViet`.
  theChonNgay() {
    const homNay = UI.todayStr();
    const dangHomNay = this.date === homNay;
    return `
        <div class="dd-ngay">
          <button type="button" id="att-hom-nay" class="dd-ngay-nut${dangHomNay ? ' dd-dang-chon' : ''}"
            aria-pressed="${dangHomNay}" onclick="App.views.attendance.setDate(UI.todayStr())">
            Hôm nay · ${UI.esc(UI.DOW[UI.thuVN()])} ${UI.esc(UI.fmtDateShort(homNay))}
          </button>
          <label id="att-ngay-khac" class="dd-ngay-nut${dangHomNay ? '' : ' dd-dang-chon'}">
            ${UI.icon('calendar', 18)}
            <span>${dangHomNay ? 'Ngày khác' : UI.esc(UI.fmtDate(this.date, { weekday: false }))}</span>
            <input type="date" value="${UI.esc(this.date)}" max="${UI.esc(homNay)}" aria-label="Chọn ngày khác"
                   onchange="App.views.attendance.setDate(this.value)">
          </label>
        </div>
        ${UI.dongNgayViet(this.date)}`;
  },

  // Ô ĐẾM (Đ258-T): Đã tới lớp · Nghỉ có phép · Chưa điểm danh; ô "Nghỉ không
  // phép" chỉ có khi sổ ghi bé nào như vậy. Bốn ô cộng lại bằng số bé của nhóm.
  //
  // "Chưa điểm danh" là việc người lớn chưa làm, không phải một lời nào về bé:
  // ô ấy màu xám, còn bao nhiêu bé cũng không đổi sang màu báo động (QUY TẮC 2).
  theOSo() {
    const dem = (dung) => this._roster.filter(dung).length;
    const cua = (...cacTrangThai) => (x) => !!x.record && cacTrangThai.includes(x.record.status);
    // Bé không học hôm nay mà chưa có dòng thì không phải "chưa điểm danh" —
    // không ai chờ bé ấy tới (Đ263). Kể cả ngày CẢ NHÓM không học (Đ289):
    // danh sách không tách, nhưng ô đếm vẫn không đếm bé nào như thế.
    const o = [
      ['att-so-toi', 'dd-la', dem(cua('present', 'late')), 'Đã tới lớp'],
      ['att-so-phep', 'dd-duong', dem(cua('absent_excused')), 'Nghỉ có phép'],
      ['att-so-chua', 'dd-xam', dem(x => !x.record && !this.khongHoc(x)), 'Chưa điểm danh'],
      ['att-so-kp', 'dd-cam', dem(cua('absent_unexcused')), 'Nghỉ không phép'],
    ].filter(([id, , n]) => id !== 'att-so-kp' || n > 0);
    return `<div class="dd-o-so${o.length > 3 ? ' dd-o-so-4' : ''}" id="att-o-so">${o.map(([id, mau, n, chu]) => `
        <div class="dd-o ${mau}"><b id="${id}">${n}</b><span>${chu}</span></div>`).join('')}
      </div>`;
  },

  // NGÀY KHÁC HÔM NAY THÌ CHỈ XEM LẠI (Đ127).
  //
  // Nhà trường chốt: điểm danh ngày nào chỉ ghi và sửa trong ngày đó. Máy chủ
  // là chỗ giữ luật (`routes/attendance.js`); màn hình chỉ cần đừng mời cô bấm
  // vào thứ chắc chắn bị từ chối, và nói rõ vì sao.
  //
  // CÂU CHỮ Ở ĐÂY NÓI VỀ CUỐN SỔ, KHÔNG NÓI GÌ VỀ ĐỨA TRẺ.
  ngayDaKhoa() {
    return this.date !== UI.todayStr();
  },

  // HÔM NAY TRƯỜNG NGHỈ (Đ147) — nói TRƯỚC khi cô chấm, không phải sau.
  //
  // Cô mở sổ ra thấy hai chục ô trống thì phản xạ là chấm cho xong. Dải này
  // đứng trên đầu danh sách để cô biết hôm nay không ai đến.
  //
  // KHÔNG MỜI BẤM "CHỐT SỔ VẮNG" NỮA (L38, 27/10): từ Đ242E bảng rà soát bỏ
  // qua bé của nhóm đang nghỉ, nên cả cơ sở nghỉ thì nút ấy không có. Ngày
  // trường nghỉ không còn tính là "chưa điểm danh" ở đâu cả — thẻ chỉ cần nói
  // không phải chấm, và bé nào vẫn tới thì ghi như thường.
  theTruongNghi() {
    const n = this._truongNghi;
    if (!n) return '';
    return `<div class="card" style="border-left:4px solid var(--primary)">
      <div class="card-title">${UI.icon('calendar', 16)} Hôm nay trường nghỉ — ${UI.esc(n.ten)}</div>
      <div class="muted small" style="line-height:1.7">
        ${UI.esc(App.views.leave && App.views.leave.fmtKhoang
          ? App.views.leave.fmtKhoang(n.tuNgay, n.denNgay)
          : `${n.tuNgay} – ${n.denNgay}`)}.
        Gia đình không phải xin phép cho những ngày này, và cô không cần điểm danh.
        Bé nào vẫn tới lớp thì cô ghi như mọi ngày.
      </div>
    </div>`;
  },

  // NGÀY HỌC CỦA TỪNG BÉ (Đ263) — máy chủ nói, màn hình nghe theo.
  //
  // Trước đây màn này tự suy "thứ Bảy, Chủ nhật là ngày nghỉ" từ đồng hồ của
  // điện thoại. Nay có ngày học bù và bé đăng ký học thứ Bảy, nên câu hỏi "hôm
  // nay bé có học không" chỉ máy chủ trả lời được (`student.ngayHoc` của
  // /api/attendance/class). Máy chủ đời cũ không gửi trường này thì coi như bé
  // có học — đúng hành vi cũ.
  khongHoc(r) {
    return !!(r && r.ngayHoc && r.ngayHoc.laNgayHoc === false);
  },

  // Ngày "tách đôi": có bé học, có bé không. Chỉ ngày ấy mới gom bé không học
  // vào mục gập. Không bé nào học (cuối tuần thường, phân hệ tắt) hay mọi bé
  // đều học (thứ Hai – thứ Sáu) thì danh sách y như trước.
  ngayTach() {
    const ds = this._roster || [];
    return ds.some(r => this.khongHoc(r)) && ds.some(r => !this.khongHoc(r));
  },

  chiaNgayHoc(ds, tach) {
    if (!tach) return { coHoc: ds, khongHoc: [] };
    return { coHoc: ds.filter(r => !this.khongHoc(r)), khongHoc: ds.filter(r => this.khongHoc(r)) };
  },

  // BÉ KHÁC CỦA NHÓM — gập sẵn, vẫn chấm được (chủ dự án chốt 30/11): bé không
  // đăng ký mà vẫn tới thì sổ phải ghi đúng sự thật. Chữ trung tính, không
  // màu cảnh báo: "không học hôm nay" không phải lời nào về bé (QUY TẮC 2).
  theBeKhongHoc(ds) {
    if (!ds || !ds.length) return '';
    const daCham = ds.filter(r => r.record).length;
    return `<details class="dd-be-khac" data-be-khac style="margin:8px 0">
      <summary style="cursor:pointer;padding:10px 4px;font-weight:600;color:var(--text-2)">
        Bé khác của nhóm — hôm nay không học (${UI.esc(String(ds.length))} bé${daCham ? `, ${UI.esc(String(daCham))} đã chấm` : ''})
      </summary>
      <div class="muted small" style="line-height:1.6;margin:0 2px 8px">
        Các bé này không có ngày học hôm nay nên không ai chờ bé tới. Bé nào vẫn tới trường thì chấm như thường.
      </div>
      ${ds.map(r => this.rosterRow(r)).join('')}
    </details>`;
  },

  // THẺ NGÀY HỌC KHÁC THƯỜNG (Đ263): ngày học bù của trường / cơ sở, và thứ
  // Bảy có bé đăng ký học thêm. Nói TRƯỚC khi chấm, như thẻ trường nghỉ.
  theNgayHoc() {
    const laHomNay = this.date === UI.todayStr();
    const ra = [];
    if (this._ngayHocBu) {
      ra.push(`<div class="card" id="att-hoc-bu" style="border-left:4px solid var(--primary)">
        <div class="card-title">${UI.icon('calendar', 16)} ${laHomNay ? 'Hôm nay' : 'Ngày này'} học bù: ${UI.esc(this._ngayHocBu.ten)}</div>
        <div class="muted small" style="line-height:1.7">
          Đây là ngày học như ngày thường: điểm danh, rà soát và chốt sổ vắng như mọi ngày.
        </div>
      </div>`);
    }
    const dot = [...new Set((this._roster || [])
      .filter(r => r.ngayHoc && r.ngayHoc.laNgayHoc && r.ngayHoc.vi === 'thu-bay')
      .map(r => r.ngayHoc.ten).filter(Boolean))];
    if (dot.length) {
      const soHoc = (this._roster || []).filter(r => !this.khongHoc(r)).length;
      ra.push(`<div class="card" id="att-thu-bay" style="border-left:4px solid var(--primary)">
        <div class="card-title">${UI.icon('calendar', 16)} Thứ Bảy — học thêm: ${UI.esc(dot.join(', '))}</div>
        <div class="muted small" style="line-height:1.7">
          ${UI.esc(String(soHoc))} bé có ngày học ${laHomNay ? 'hôm nay' : 'ngày này'}. Bé khác của nhóm nằm trong
          mục gập cuối danh sách — tới trường thì vẫn chấm được.
        </div>
      </div>`);
    }
    return ra.join('');
  },

  // NGÀY CẢ NHÓM KHÔNG HỌC (Đ289): thứ Bảy, Chủ nhật thường. Trang chủ đã nói
  // từng bé "Không học hôm nay"; màn này phải nói cùng một điều, trước danh
  // sách. Thẻ xám, không màu cảnh báo (QUY TẮC 2). Trường nghỉ đã có thẻ riêng.
  theKhongPhaiNgayHoc() {
    if (this._truongNghi) return '';
    const laHomNay = this.date === UI.todayStr();
    return `<div class="card" id="att-khong-phai-ngay-hoc" style="border-left:4px solid var(--line-strong)">
      <div class="card-title">${UI.icon('calendar', 16)} ${laHomNay ? 'Hôm nay' : 'Ngày này'} không phải ngày học của nhóm</div>
      <div class="muted small" style="line-height:1.7">
        Không bé nào có ngày học ${laHomNay ? 'hôm nay' : 'ngày này'}, nên cô không cần điểm danh.
        Bé nào vẫn tới trường thì cô chấm như mọi ngày.
      </div>
    </div>`;
  },

  // Kết quả lượt chốt sổ vừa bấm, kèm nguyên lời giải thích của máy chủ.
  theKetQuaChot() {
    const k = this._ketQuaChot;
    if (!k || k.date !== this.date) return '';
    return `<div class="card" id="att-ket-qua-chot" style="border-left:4px solid var(--line-strong)">
      <div class="card-title">${UI.icon('check', 16)} Đã chốt sổ vắng</div>
      <div class="muted small" style="line-height:1.7">${UI.esc(k.lyDo)}</div>
    </div>`;
  },

  theNgayDaKhoa() {
    if (!this.ngayDaKhoa()) return '';
    const mai = this.date > UI.todayStr();
    return `<div class="card" style="border-left:4px solid var(--line-strong)">
      <div class="card-title">${UI.icon('clock', 16)} ${mai ? 'Ngày này chưa tới' : 'Ngày này đã khoá'}</div>
      <div class="muted small" style="line-height:1.7">
        Sổ điểm danh chỉ ghi và sửa được trong chính ngày hôm đó, nên ${mai
          ? 'ngày chưa tới thì chưa chấm được.'
          : 'ngày đã qua chỉ mở ra xem lại. Cô xem lại thoải mái — chỉ không sửa được nữa.'}
      </div>
      <button class="btn outline block mt-8" onclick="App.views.attendance.setDate(UI.todayStr())">
        ${UI.icon('calendar', 16)} Về ngày hôm nay
      </button>
    </div>`;
  },

  // BẢNG RÀ SOÁT SAU 9 GIỜ — nhà trường yêu cầu ở điểm 4 (30/08).
  //
  // CHỮ Ở ĐÂY NÓI VỀ VIỆC CỦA NGƯỜI LỚN, KHÔNG NÓI GÌ VỀ ĐỨA TRẺ. "Chưa điểm
  // danh" là cô chưa kịp chấm hoặc gia đình chưa kịp báo — không phải một lời
  // nào về bé. QUY TẮC 2 cấm biến chữ "chưa" của một đứa trẻ thành thất bại;
  // chỗ này không phải chữ "chưa" của đứa trẻ, và câu chữ phải giữ đúng vậy.
  //
  // Chưa tới giờ rà soát thì KHÔNG hiện gì cả. Hiện từ 7h30 là kêu suốt tiếng
  // rưỡi đầu giờ, và người ta tắt nó đi trước khi nó kịp có ích một lần.
  //
  // GẬP SẴN (Đ258-T), như bản của văn phòng từ góp ý 20/10: mở hẳn thì danh
  // sách đẩy cả sổ điểm danh xuống dưới. Dòng tóm tắt vẫn nói đủ số bé và mốc
  // giờ; bấm mới mở đúng nội dung cũ.
  //
  // NGÀY ĐÃ KHOÁ VÀ NGÀY KHÔNG HỌC THÌ KHÔNG HIỆN (R2-L7). Xem lại Chủ nhật
  // tuần trước mà còn "4 bé chưa có điểm danh · Cần văn phòng gọi xác nhận" là
  // mời gọi cho một buổi sáng đã qua, mà sổ ngày ấy cũng không sửa được nữa.
  theRaSoat() {
    const r = this._raSoat || {};
    if (!r.quaGio || !(r.danhSach || []).length) return '';
    if (this.ngayDaKhoa() || this._truongNghi || r.ngayKhongHoc) return '';
    return `
      <details class="dd-can-goi" id="att-co-can-goi">
        <summary>
          <span class="dd-can-goi-hinh" aria-hidden="true">${UI.icon('phone', 18)}</span>
          <span class="dd-can-goi-chu">
            <b>${UI.esc(String(r.danhSach.length))} bé chưa có điểm danh sau ${UI.esc(this.chuGioRaSoat(r))}</b>
            <span>Cần văn phòng gọi xác nhận</span>
          </span>
          <span class="dd-can-goi-mui" aria-hidden="true">${UI.icon('chevron', 18)}</span>
        </summary>
        <div class="dd-can-goi-than">
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">
          Đã qua ${UI.esc(this.chuGioRaSoat(r))} mà ${UI.esc(String(r.danhSach.length))} bé
          chưa có dòng điểm danh nào, và cũng chưa có đơn nghỉ được duyệt.
          Có thể cô chưa kịp chấm, cũng có thể gia đình quên báo — gọi một cuộc cho chắc.
        </div>
        ${r.danhSach.map(x => `
          <div class="list-row">
            ${UI.avatar(x.avatar, 34)}
            <div class="row-main"><div class="row-title">${UI.esc(x.hoTen)}</div></div>
            <button class="btn sm outline" data-goi-be="${UI.esc(x.studentId)}">📞 Gọi</button>
          </div>`).join('')}
        ${r.soDaCoDonNghi ? `<div class="muted small mt-8">
          ${UI.esc(String(r.soDaCoDonNghi))} bé khác đang nghỉ có đơn đã duyệt — không cần gọi.
        </div>` : ''}
        ${this.nutChotVang(r.danhSach.length)}
        </div>
      </details>`;
  },

  // Cô chụp một khung hình "con đã tới lớp" để gửi gia đình.
  //
  // TỪ Đ131 ẢNH LÀ ĐIỂM DANH: máy chủ ghi "có mặt" ngay khi nhận ảnh và trả
  // dòng điểm danh về. Vẽ lại đúng dòng đó tại chỗ, không vẽ lại cả trang —
  // cùng lý do với `mark()`: nhóm 30 bé mà mỗi tấm ảnh ném cô về đầu danh sách
  // là 30 lần cuộn.
  // GHI CON ĐÃ VỀ (Đ210, việc 1 + 2).
  //
  // Một chạm mở hộp, trong hộp có hai lối: ghi giờ trần, hoặc chụp một khung
  // hình lúc trao bé. Ảnh là TUỲ CHỌN chứ không bắt buộc — 16h30 ở cổng có
  // hôm máy hỏng, có hôm mất mạng, và bắt chụp mới ghi được giờ là đúng lúc
  // ấy cô không ghi được gì cả.
  moRaVe(studentId) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    if (!dong) return;
    // GIỜ VIỆT NAM, KHÔNG PHẢI GIỜ MÁY. UI.gioVN() là cùng một định nghĩa với
    // lib/ngay của máy chủ — lấy giờ máy ở đây thì 16h30 chiều ghi thành một
    // con số khác hẳn trên máy đặt sai múi giờ, đúng loại lỗi test:mot-hom-nay
    // sinh ra để canh.
    //
    // (Chú thích để NGOÀI chuỗi mẫu: một dấu huyền trong chuỗi mẫu là kết thúc
    // chuỗi ngay tại đó. Bản đầu của khối này viết chú thích vào trong và hỏng
    // cú pháp cả tệp.)
    UI.modal(`
      <div class="muted small" style="line-height:1.7;margin-bottom:10px">
        Ghi giờ con ra về. Chụp một khung hình lúc trao bé thì gia đình nhận được ngay —
        không chụp cũng ghi được giờ.
      </div>
      <div class="field">
        <label>Giờ ra về</label>
        <input id="att-rv-gio" type="time" value="${UI.esc(UI.gioVN())}">
      </div>
      <button class="btn primary block" id="att-rv-anh">${UI.icon('album', 16)} Chụp ảnh rồi ghi</button>
      <button class="btn outline block mt-8" id="att-rv-khong">Chỉ ghi giờ, không chụp</button>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, `Con đã về — ${dong.student.name}`);

    const gioGo = () => {
      const v = String((document.getElementById('att-rv-gio') || {}).value || '').trim();
      return /^\d{2}:\d{2}$/.test(v) ? v : undefined;
    };
    document.getElementById('att-rv-khong').onclick = async () => {
      // Đọc ô giờ TRƯỚC khi đóng hộp (Đ254). Bản cũ đóng hộp rồi mới đọc: ô đã
      // biến mất, giờ cô gõ bị bỏ, máy chủ lặng lẽ ghi "bây giờ" thay vào.
      //
      // Và chỉ đóng hộp khi đã ghi được (R2-L10), như hộp sửa giờ tới lớp: giờ
      // về sớm hơn giờ vào thì câu báo hiện ra lúc cô còn thấy ô giờ để sửa,
      // không phải mở lại "⋯" từ đầu.
      const gio = gioGo();
      const nut = document.getElementById('att-rv-khong');
      if (nut) nut.disabled = true;
      if (await this.ghiRaVe(studentId, { gio })) UI.closeModal();
      else if (nut) nut.disabled = false;
    };
    document.getElementById('att-rv-anh').onclick = () => {
      const gio = gioGo();
      const o = document.createElement('input');
      o.type = 'file';
      o.accept = 'image/*';
      o.capture = 'environment';
      o.onchange = async () => {
        const f = o.files && o.files[0];
        if (!f) return;
        try {
          const anh = await UI.nenAnh(f, { canhToiDa: 900, chatLuong: 0.72 });
          if (await this.ghiRaVe(studentId, { gio, anh })) UI.closeModal();
        } catch (e) { UI.toast(e.message || 'Chưa gửi được ảnh', 'error'); }
      };
      o.click();
    };
  },

  // SỬA GIỜ CON TỚI LỚP (Đ254). Giờ vào do máy chủ tự đóng lúc cô chấm; cô
  // chấm bù muộn thì giờ ấy không phải lúc con tới, và giờ về thật của con
  // (sớm hơn giờ chấm) bị từ chối. Hộp này là chỗ sửa lại cho đúng.
  moGioVao(studentId) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    if (!dong || !dong.record) return;
    // Sổ nhập từ tệp có thể mang "9:30": viết lại đủ hai chữ số, nếu không ô
    // giờ sẽ rơi về "bây giờ" và cô bấm Lưu là ghi nhầm giờ hiện tại.
    const m = /^(\d{1,2}):(\d{2})/.exec(String(dong.record.checkIn || ''));
    const dangGhi = m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
    UI.modal(`
      <div class="muted small" style="line-height:1.7;margin-bottom:10px">
        Giờ tới lớp là lúc cô chấm “Có mặt” hoặc chụp ảnh con tới lớp. Cô chấm bù muộn thì
        sửa lại ở đây cho đúng lúc con tới. Gia đình thấy giờ này trong Điểm danh của con.
      </div>
      <div class="field">
        <label for="att-gv-gio">Giờ con tới lớp</label>
        <input id="att-gv-gio" type="time" value="${UI.esc(/^\d{2}:\d{2}$/.test(dangGhi) ? dangGhi : UI.gioVN())}">
      </div>
      <button class="btn primary block" id="att-gv-luu">Lưu giờ tới lớp</button>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, `Giờ tới lớp — ${dong.student.name}`);
    document.getElementById('att-gv-luu').onclick = async () => {
      const gio = String((document.getElementById('att-gv-gio') || {}).value || '').trim().slice(0, 5);
      if (!/^\d{2}:\d{2}$/.test(gio)) return UI.toast('Cô chọn giờ và phút con tới lớp nhé', 'error');
      const nut = document.getElementById('att-gv-luu');
      if (nut) nut.disabled = true;
      if (await this.suaGioVao(studentId, gio)) UI.closeModal();
      else if (nut) nut.disabled = false;
    };
  },

  // Trả về true khi đã lưu được — hộp chỉ đóng khi đó, để câu báo lỗi của máy
  // chủ hiện ra lúc cô còn nhìn thấy ô giờ mình vừa gõ.
  async suaGioVao(studentId, gio) {
    const ngayLucBam = this.date;
    try {
      const kq = await API.post('/api/attendance/gio-vao', { studentId, date: ngayLucBam, gio });
      UI.toast(`Đã ghi giờ tới lớp ${gio}`, 'success');
      const dong = ngayLucBam === this.date
        ? (this._roster || []).find(x => x.student.id === studentId) : null;
      if (dong && kq && kq.record) {
        dong.record = kq.record;
        this.veLaiDong(studentId);
      } else {
        App.route();
      }
      return true;
    } catch (e) {
      UI.toast(e.message || 'Chưa lưu được giờ tới lớp', 'error');
      return false;
    }
  },

  // Trả về true khi đã ghi được — màn "Xem lại" chỉ đóng khi đó.
  async ghiRaVe(studentId, { gio, anh, ghiChu } = {}) {
    const ngayLucBam = this.date;
    try {
      const than = { studentId, date: ngayLucBam, gio, anh };
      if (typeof ghiChu === 'string') than.ghiChu = ghiChu;
      const kq = await API.post('/api/attendance/ra-ve', than);
      UI.toast(anh ? 'Đã ghi con về và gửi ảnh cho gia đình' : 'Đã ghi giờ con về', 'success');
      const dong = ngayLucBam === this.date
        ? (this._roster || []).find(x => x.student.id === studentId) : null;
      if (dong && kq && kq.record) {
        dong.record = kq.record;
        if (kq.anh) dong.anhVeNha = { file: kq.anh.file, taoLuc: kq.gio };
        if (typeof kq.ghiChuVe === 'string') dong.ghiChuVe = kq.ghiChuVe;
        this.veLaiDong(studentId);
      } else {
        App.route();
      }
      return true;
    } catch (e) {
      UI.toast(e.message || 'Chưa ghi được', 'error');
      return false;
    }
  },

  async goRaVe(studentId) {
    const ngayLucBam = this.date;
    try {
      await API.post('/api/attendance/ra-ve/go', { studentId, date: ngayLucBam });
      UI.toast('Đã gỡ giờ ra về', 'success');
      const dong = ngayLucBam === this.date
        ? (this._roster || []).find(x => x.student.id === studentId) : null;
      if (dong) {
        if (dong.record) dong.record.checkOut = null;
        dong.anhVeNha = null;
        dong.ghiChuVe = '';
        this.veLaiDong(studentId);
      } else {
        App.route();
      }
    } catch (e) { UI.toast(e.message || 'Chưa gỡ được', 'error'); }
  },

  // BẤM VÀO ẢNH / TÊN LÀ CHỤP (góp ý 06/10, mục 2): *"khi điểm danh ai sẽ click
  // vào sau đó sẽ chụp để checkin … chụp lần 2 sẽ tự động được ghi nhận là ra
  // về"*. Chưa có mặt → ảnh tới lớp; đã có mặt mà chưa về → ảnh ra về (giờ là
  // lúc chụp); đã về rồi → không làm gì, tránh một chạm nhầm đè giờ đã ghi.
  // "Ghi con đã về" (ghi giờ không ảnh) vẫn còn trong nút ⋯ cho hôm máy ảnh hỏng.
  //
  // "LẦN 1 / LẦN 2" ĐẾM THEO ẢNH, KHÔNG THEO TRẠNG THÁI (vòng rà Đ232). Bé
  // được ghi có mặt KHÔNG kèm ảnh ("Cả nhóm có mặt", Sửa → Muộn) thì lần chạm
  // đầu tiên chưa phải "lần 2": tự đoán "ra về" là báo gia đình "con đã được
  // đón về" lúc 8 giờ sáng. Cảnh ấy thì HỎI cô đây là ảnh nào.
  chamNhanh(studentId) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    const rec = dong && dong.record;
    const coMat = !!rec && (rec.status === 'present' || rec.status === 'late');
    const coAnhToi = !!(dong && dong.anhDenLop && dong.anhDenLop.file);
    if (coMat && rec.checkOut) return UI.toast('Bé đã được ghi ra về hôm nay. Bấm nhầm thì mở nút ⋯ để gỡ giờ ra.', '');
    if (!coMat) return this.chonAnh(studentId);
    if (coAnhToi) return this.chupRaVe(studentId);
    UI.modal(`
      <p class="muted small" style="line-height:1.6;margin-top:0">
        Bé đã được ghi có mặt nhưng chưa có ảnh tới lớp. Cô chụp ảnh nào?
      </p>
      <button class="btn primary block" id="att-cn-toi">${UI.icon('album', 16)} Ảnh con tới lớp</button>
      <button class="btn outline block mt-8" id="att-cn-ve">📸 Ảnh ra về (ghi giờ về)</button>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, dong && dong.student ? dong.student.name : 'Chụp ảnh');
    document.getElementById('att-cn-toi').onclick = () => { UI.closeModal(); this.chonAnh(studentId); };
    document.getElementById('att-cn-ve').onclick = () => { UI.closeModal(); this.chupRaVe(studentId); };
  },

  // CHỤP XONG CHƯA GỬI — MÀN "XEM LẠI" (Đ242D, góp ý D3).
  //
  // Trường: chụp xong là gửi ngay nên dễ bấm nhầm bé. Nay chụp xong mở màn xem
  // lại; chỉ bấm "Vào lớp" / "Ra về" mới ghi và báo gia đình. Huỷ, bấm ra
  // ngoài hay bấm dấu X thì không có gì được ghi.
  chupRaVe(studentId) {
    this.moMayAnh(anh => this.xemLai(studentId, 'ra', anh));
  },

  chonAnh(studentId) {
    this.moMayAnh(anh => this.xemLai(studentId, 'vao', anh));
  },

  moMayAnh(xong) {
    const o = document.createElement('input');
    o.type = 'file';
    o.accept = 'image/*';
    o.capture = 'environment';
    o.onchange = async () => {
      const f = o.files && o.files[0];
      if (!f) return;
      try {
        xong(await UI.nenAnh(f, { canhToiDa: 900, chatLuong: 0.72 }));
      } catch (e) { UI.toast(e.message || 'Chưa đọc được ảnh', 'error'); }
    };
    o.click();
  },

  // Ảnh "hồ sơ" để đối chiếu mặt bé: lúc ra về là ảnh tới lớp sáng nay (nếu
  // có), còn lại là ảnh đại diện trong hồ sơ.
  xemLai(studentId, phan, anh) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    if (!dong) return;
    const s = dong.student;
    const vao = phan === 'vao';
    const anhSang = !vao && dong.anhDenLop && dong.anhDenLop.file;
    const ghiChuCu = vao ? ((dong.record && dong.record.note) || '') : (dong.ghiChuVe || '');
    const tenNhom = s.className
      || ((App.state.user.nhomCuaCo || []).find(n => n.id === s.classId) || {}).name || '';
    UI.modal(`
      <div id="att-xl">
        <div class="att-xl-hoso flex" style="gap:12px;align-items:center;border-radius:12px;padding:8px 10px;
                                             background:${vao ? '#e9f3ff' : '#fff3e6'}">
          ${anhSang
            ? `<img src="/api/attendance/anh/${UI.esc(anhSang)}" alt="Ảnh ${UI.esc(s.name)} tới lớp sáng nay"
                 style="width:48px;height:48px;flex:none;border-radius:10px;object-fit:cover">`
            : UI.avatar(s.avatar, 48)}
          <div style="min-width:0;line-height:1.45">
            <div style="font-weight:700">${vao ? '☀️ Ghi bé VÀO LỚP' : '🌇 Ghi bé RA VỀ'} lúc ${UI.esc(UI.gioVN())}</div>
            <div class="small">${UI.esc(s.name)}${tenNhom ? ` · ${UI.esc(tenNhom)}` : ''}</div>
            ${anhSang ? '<div class="muted small">Ảnh nhỏ: lúc tới lớp sáng nay</div>' : ''}
          </div>
        </div>
        <img id="att-xl-anh" src="${UI.esc(anh)}" alt="Ảnh vừa chụp"
          style="display:block;width:100%;max-height:34vh;object-fit:contain;border-radius:12px;margin-top:10px;background:#f2f2f0">
        <div class="field mt-8" style="margin-bottom:0">
          <label for="att-xl-ghichu">Ghi chú</label>
          <textarea id="att-xl-ghichu" rows="2" maxlength="1000"
            placeholder="${vao ? 'Ví dụ: con hơi ho, gia đình có gửi thuốc' : 'Ví dụ: bà ngoại đón, chiều nay con ăn ngon'}">${UI.esc(ghiChuCu)}</textarea>
          <div class="muted small" style="margin-top:4px">Gia đình đọc được ghi chú này.</div>
        </div>
        <div class="flex mt-14" style="gap:10px">
          <button class="btn outline" id="att-xl-huy" style="flex:1">Huỷ</button>
          <button class="btn primary" id="att-xl-ok" style="flex:2">${vao ? 'Vào lớp' : 'Ra về'}</button>
        </div>
      </div>`, `${vao ? 'Vào lớp' : 'Ra về'} — ${s.name}`);

    document.getElementById('att-xl-huy').onclick = () => {
      UI.closeModal();
      UI.toast('Đã huỷ — chưa ghi gì', '');
    };
    const nut = document.getElementById('att-xl-ok');
    nut.onclick = async () => {
      const go = String((document.getElementById('att-xl-ghichu') || {}).value || '').trim();
      // Không gõ gì và trước đó cũng không có gì thì không gửi trường ghi chú.
      const ghiChu = go || ghiChuCu ? go : undefined;
      nut.disabled = true;
      const xong = vao
        ? await this.guiVaoLop(studentId, anh, ghiChu)
        : await this.ghiRaVe(studentId, { gio: UI.gioVN(), anh, ghiChu });
      if (xong) UI.closeModal(); else nut.disabled = false;
    };
  },

  async guiVaoLop(studentId, anh, ghiChu) {
    const ngayLucBam = this.date;
    let kq;
    try {
      // `yDinh`: máy chủ không âm thầm thay ảnh sáng khi màn này đã cũ.
      kq = await API.post('/api/attendance/anh', { studentId, date: ngayLucBam, anh, yDinh: 'toi-lop', ghiChu });
    } catch (e) {
      if (e.status !== 409) {
        UI.toast(e.message || 'Chưa gửi được ảnh', 'error');
        return false;
      }
      // Máy khác đã chụp ảnh tới lớp cho bé — màn này mở từ sáng nên chưa
      // thấy. Tấm vừa chụp gần như chắc là ảnh RA VỀ: hỏi, không tự đoán.
      UI.closeModal();
      if (confirm(`${e.message}\n\nGhi tấm ảnh vừa chụp là ảnh RA VỀ lúc ${UI.gioVN()}?`)) {
        await this.ghiRaVe(studentId, { gio: UI.gioVN(), anh, ghiChu });
      }
      App.route();
      return true;
    }
    UI.toast('Đã ghi vào lớp và gửi ảnh cho gia đình', 'success');
    const dong = ngayLucBam === this.date
      ? (this._roster || []).find(x => x.student.id === studentId) : null;
    if (dong && kq && kq.record) {
      dong.record = kq.record;
      dong.anhDenLop = { file: kq.file, taoLuc: kq.record.checkIn || '' };
      this.veLaiDong(studentId);
      this.veLaiSoDem();
      App.refreshBadges();
    } else {
      App.route();
    }
    return true;
  },

  // GỠ ẢNH TỚI LỚP (Đ289). Ảnh là điểm danh (Đ131): chụp nhầm bé là bé ấy
  // được ghi có mặt. Nên bé đang có mặt mà chưa về thì hỏi cô bé có thực sự
  // tới lớp không — không đoán thay cô: gỡ một tấm mờ để chụp lại thì bé vẫn
  // ở lớp. Bé đã về rồi thì gỡ ngay như trước.
  async goAnh(studentId, boCoMat) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    const rec = dong && dong.record;
    if (boCoMat === undefined && rec && (rec.status === 'present' || rec.status === 'late') && !rec.checkOut) {
      this.hoiGoAnh(dong);
      return;
    }
    try {
      const kq = await API.del(`/api/attendance/anh?studentId=${encodeURIComponent(studentId)}`
        + `&date=${encodeURIComponent(this.date)}${boCoMat ? '&boCoMat=1' : ''}`);
      UI.toast(kq && kq.boCoMat ? 'Đã gỡ ảnh và bỏ ghi có mặt' : 'Đã gỡ ảnh', 'success');
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa gỡ được ảnh', 'error'); }
  },

  hoiGoAnh({ student: s, record: rec }) {
    UI.modal(`
      <p style="line-height:1.6;margin-top:0">
        Sổ đang ghi ${UI.esc(s.name)} có mặt${rec.checkIn ? ` từ ${UI.esc(rec.checkIn)}` : ''}.
        Hôm nay bé có thực sự tới lớp không?
      </p>
      <button class="btn outline block mt-8" id="att-go-anh-giu">Bé có ở lớp — chỉ gỡ ảnh</button>
      <button class="btn outline block mt-8" id="att-go-anh-bo">Bé chưa tới lớp — gỡ ảnh và bỏ ghi có mặt</button>
      <div class="muted small mt-8" style="line-height:1.6">
        Tin “đã tới lớp” kèm ảnh cũng rút khỏi thông báo của gia đình. Bỏ ghi có mặt thì bé về
        “chưa điểm danh” như lúc sáng.
      </div>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, `Gỡ ảnh tới lớp — ${s.name}`);
    document.getElementById('att-go-anh-giu').onclick = () => { UI.closeModal(); this.goAnh(s.id, false); };
    document.getElementById('att-go-anh-bo').onclick = () => { UI.closeModal(); this.goAnh(s.id, true); };
  },

  // DÒNG MỘT BÉ TRONG NGÀY (Đ131): ẢNH LÀ ĐIỂM DANH.
  //
  // Nhà trường 07/09: "Đã chụp ảnh đến lớp thì auto là có mặt. Muốn bỏ phần
  // tích chọn có mặt, muộn, nghỉ phép, nghỉ không phép". Nên dòng này chỉ còn
  // MỘT nút chính — chụp ảnh — và một nút "Sửa" nhỏ cho lúc không chụp được
  // (máy hỏng, mạng cổng rớt) hay cần sửa lại một dòng đã ghi. Bốn nút tích
  // cũ vẫn tồn tại, nhưng nằm trong hộp Sửa chứ không phơi trên từng dòng.
  //
  // Bé chưa có dòng nào thì chữ XÁM "Chưa có ảnh đến lớp" — đó là việc của
  // người lớn chưa làm, không phải một lời nào về bé (QUY TẮC 2). Chữ, màu và
  // viền của từng trạng thái nằm trong bảng `TRANG_THAI_DONG`.
  //
  // BẤM TÊN (Đ242D, góp ý D3): trường kêu mỗi dòng 5–6 nút dễ bấm nhầm. Nay cả
  // ảnh + tên là MỘT nút — lần 1 vào lớp, lần 2 ra về, lần nào cũng qua màn
  // "Xem lại" — và mọi việc khác của dòng gom vào một nút "⋯" ở cuối.
  //
  // VÌ SAO "⋯" MÀ KHÔNG PHẢI GIỮ LÂU: giữ lâu không ai nhìn thấy để biết mà
  // dùng, và trên điện thoại nó đụng với cuộn danh sách / chọn chữ — đang cuộn
  // tìm bé mà ngón tay dừng lâu một chút là bật menu. Nút "⋯" thấy được, nằm
  // tách khỏi tên, và mọi việc trong đó đều cần thêm một chạm nữa.
  rosterRow({ student: s, record, donNghiDaDuyet, anhDenLop, luuY, anhVeNha, ghiChuVe }) {
    if (this.ngayDaKhoa()) return this.dongChiXem({ student: s, record, anhDenLop, luuY, anhVeNha, ghiChuVe });
    const coMat = !!record && (record.status === 'present' || record.status === 'late');
    // MỘT DÒNG VÀO/RA (Đ210, việc 1). Trước đợt này `checkOut` chưa có đường
    // nào ghi vào nên vế "Ra về" luôn rỗng — nay nó có thật.
    const times = record
      ? [record.checkIn ? `Vào lớp ${record.checkIn}` : null, record.checkOut ? `Ra về ${record.checkOut}` : null].filter(Boolean).join(' · ')
      : '';
    const coAnh = !!(anhDenLop && anhDenLop.file);
    const goiY = !coMat ? 'Bấm tên để vào lớp' : (record.checkOut ? '' : 'Bấm tên để ra về');
    const tt = this.trangThaiDong(record, donNghiDaDuyet);
    return `
      <div class="list-row dd-the" id="att-dong-${UI.esc(s.id)}">
        <button type="button" class="att-ten" onclick="App.views.attendance.chamNhanh('${UI.esc(s.id)}')">
        <span class="dd-anh ${tt.vien}${coAnh ? ' dd-anh-vuong' : ''}" title="Bấm để chụp ảnh">${coAnh
          ? `<img src="/api/attendance/anh/${UI.esc(anhDenLop.file)}" alt="Ảnh ${UI.esc(s.name)} tới lớp">`
          : UI.avatar(s.avatar, 42)}</span>
        <div class="row-title">${UI.esc(s.name)}</div>
        ${tt.vaoLop
          ? `<span class="dd-vao-lop">${UI.icon('album', 14)} Vào lớp</span>`
          : `<span class="dd-nhan ${tt.lop}">${tt.hinh ? UI.icon(tt.hinh, 14) : ''}${tt.chu}</span>`}
        <div class="dd-duoi">
          <div class="row-sub">${UI.esc(s.code)}${times ? ` · ${UI.esc(times)}` : ''}${record && record.note ? ` · ${UI.esc(record.note)}` : ''}</div>
          ${donNghiDaDuyet ? `
            <div class="small mt-8" style="color:var(--info)">
              ${UI.icon('check', 14)} Có đơn nghỉ đã duyệt${donNghiDaDuyet.fromDate !== donNghiDaDuyet.toDate
                ? ` (${UI.esc(UI.fmtDateShort(donNghiDaDuyet.fromDate))} – ${UI.esc(UI.fmtDateShort(donNghiDaDuyet.toDate))})`
                : ''}${donNghiDaDuyet.reason ? ` · ${UI.esc(donNghiDaDuyet.reason.slice(0, 60))}` : ''}
            </div>` : ''}
          <div class="dd-ghi">
            ${tt.vaoLop ? `<span class="${tt.lop}">${tt.chu}</span>` : ''}
            ${coMat && coAnh ? `
                <!-- "ĐÃ GỬI", KHÔNG PHẢI "ĐÃ THẤY".
                     App không có đường nào biết gia đình đã mở ảnh ra xem —
                     không ghi lượt xem ở đâu cả. Cô nhìn dòng cũ rồi kết luận
                     mẹ bé đã biết con tới lớp an toàn nên không nhắn thêm;
                     ngày có chuyện thật (bé tới muộn, gia đình đang lo) thì
                     đúng dòng chữ ấy là lý do cô không gọi điện.
                     Muốn nói "đã thấy" thật thì phải ghi lượt xem ở
                     GET /api/attendance/anh/:file trước — việc riêng. -->
                <span style="color:var(--success)">Đã gửi cho gia đình</span>`
              : ''}
            ${goiY ? `<span>${goiY}</span>` : ''}
          </div>
          ${this.oAnhVe(anhVeNha, record, ghiChuVe)}
          ${this.oLuuY(luuY)}
        </div>
        </button>
        <button type="button" class="dd-viec-khac" data-viec-khac="${UI.esc(s.id)}"
          aria-label="Việc khác của bé: ghi tay có mặt hoặc nghỉ, lưu ý, gọi gia đình, gỡ ảnh"
          onclick="App.views.attendance.suaDiemDanh('${UI.esc(s.id)}')">⋯</button>
      </div>`;
  },

  // KHỐI "CON ĐÃ VỀ" trên dòng bé (Đ210, việc 1 + 2).
  oAnhVe(anhVeNha, record, ghiChuVe = '') {
    const gio = record && record.checkOut;
    if (!gio && !(anhVeNha && anhVeNha.file)) return '';
    return `
      <div class="flex mt-8" style="gap:8px;align-items:center">
        ${anhVeNha && anhVeNha.file
          ? `<img src="/api/attendance/anh/${UI.esc(anhVeNha.file)}" alt="Ảnh lúc trả bé"
               style="width:42px;height:42px;flex:none;border-radius:10px;object-fit:cover">`
          : ''}
        <span class="small" style="color:var(--success)">
          ${gio ? `🌇 Đã về lúc ${UI.esc(gio)}` : '🌇 Đã có ảnh lúc về'}
        </span>
        ${ghiChuVe ? `<span class="small muted">· ${UI.esc(ghiChuVe)}</span>` : ''}
      </div>`;
  },

  // Ô LƯU Ý NỘI BỘ (Đ207, việc 4) — dựng dùng chung cho dòng đang mở và dòng
  // ngày đã khoá.
  //
  // NHÃN PHẢI NÓI THẲNG "GIA ĐÌNH KHÔNG ĐỌC Ô NÀY". Ngay bên trên đã có một ô
  // ghi chú mang nhãn "gia đình đọc được"; hai ô chữ trông giống hệt nhau trên
  // một màn hình mà một ô gia đình đọc được, một ô không, thì nhãn là thứ DUY
  // NHẤT phân biệt — và gõ nhầm ô ở đây là kể chuyện nhà người ta cho người
  // ngoài nghe. Nên mỗi lần ô hiện ra là một lần nói lại.
  oLuuY(luuY) {
    if (!luuY || !luuY.luuY) return '';
    return `
      <div class="mt-8" style="background:var(--bg-soft,#f6f6f4);border-left:3px solid var(--warning,#d9822b);
                               border-radius:8px;padding:8px 10px">
        <div class="small" style="color:var(--warning,#d9822b);font-weight:600">
          🔒 Lưu ý nội bộ — gia đình KHÔNG đọc ô này
        </div>
        <div class="small" style="white-space:pre-wrap;line-height:1.5;margin-top:3px">${UI.esc(luuY.luuY)}</div>
        ${luuY.nguoiGhi ? `<div class="small muted" style="margin-top:3px">${UI.esc(luuY.nguoiGhi)} ghi</div>` : ''}
      </div>`;
  },

  // Hộp soạn ô lưu ý. Ghi được cả ngày đã khoá — sổ điểm danh khoá vì nó là
  // chứng từ, ô này là chỗ ghi thứ biết được sau (xem chú thích máy chủ).
  moLuuY(studentId) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    if (!dong) return;
    const cu = (dong.luuY && dong.luuY.luuY) || '';
    UI.modal(`
      <div class="small" style="background:#fff6e9;border-left:3px solid var(--warning,#d9822b);
                                border-radius:8px;padding:9px 11px;line-height:1.6">
        <b>Ô này chỉ nhà trường đọc.</b> Gia đình không nhìn thấy gì ở đây —
        không trong lịch điểm danh của con, không trong thông báo, không trong báo cáo.
        Câu muốn gửi tới gia đình thì gõ ở ô <b>Ghi chú</b> lúc bấm tên bé (vào lớp, ra về)
        hoặc trong nút ⋯ của dòng.
      </div>
      <div class="field mt-14">
        <label>Lưu ý nội bộ về ngày ${UI.esc(UI.fmtDateShort(this.date))}</label>
        <textarea id="att-luuy" rows="4"
          placeholder="Ví dụ: mẹ bé gọi báo chiều nay ông đón muộn khoảng 30 phút">${UI.esc(cu)}</textarea>
      </div>
      <button class="btn primary block" id="att-luuy-luu">Lưu</button>
      ${cu ? '<button class="btn outline block mt-8" id="att-luuy-go">Gỡ lưu ý này</button>' : ''}
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, `Lưu ý nội bộ — ${dong.student.name}`);

    const gui = async (noiDung) => {
      try {
        const kq = await API.put('/api/attendance/luu-y',
          { studentId, ngay: this.date, luuY: noiDung });
        dong.luuY = kq.luuY || null;
        UI.closeModal();
        UI.toast(noiDung ? 'Đã lưu — gia đình không nhìn thấy ô này' : 'Đã gỡ lưu ý', 'success');
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
    document.getElementById('att-luuy-luu').onclick = () =>
      gui(String((document.getElementById('att-luuy') || {}).value || '').trim());
    const nutGo = document.getElementById('att-luuy-go');
    if (nutGo) nutGo.onclick = () => gui('');
  },

  // TRẠNG THÁI CỦA MỘT DÒNG BÉ — MỘT BẢNG (Đ258-T): chữ của nhãn, lớp màu của
  // nhãn, kiểu viền quanh ảnh. Nhãn viết đủ chữ; chữ tắt của `SHORT` chỉ còn
  // trong hộp "⋯".
  //
  // Bé chưa có dòng nào (`chua`) không mang nhãn màu: chỗ của nhãn là nút "Vào
  // lớp", còn trạng thái là một dòng chữ xám với viền đứt nét xám — việc của
  // người lớn chưa làm, không phải một lời nào về bé (QUY TẮC 2). Chưa có dòng
  // mà đã có đơn nghỉ được duyệt (`don`) thì báo trước bằng nhãn viền đứt nét;
  // lúc chốt sổ nó thành dòng "Nghỉ có phép" thật.
  TRANG_THAI_DONG: {
    chua: { chu: 'Chưa có ảnh đến lớp', lop: 'dd-chua', vien: 'dd-vien-chua', vaoLop: true },
    don: { chu: 'Nghỉ có phép theo đơn', lop: 'dd-duong dd-du-kien', vien: 'dd-vien-chua' },
    present: { chu: 'Có mặt', lop: 'dd-la', vien: 'dd-vien-la', hinh: 'check' },
    late: { chu: 'Đến muộn', lop: 'dd-vang', vien: 'dd-vien-la' },
    daVe: { chu: 'Đã về', lop: 'dd-xam', vien: 'dd-vien-xam', hinh: 'home' },
    absent_excused: { chu: 'Nghỉ có phép', lop: 'dd-duong', vien: 'dd-vien-duong' },
    absent_unexcused: { chu: 'Nghỉ không phép', lop: 'dd-cam', vien: 'dd-vien-cam' },
  },

  trangThaiDong(record, donNghiDaDuyet) {
    const khoa = !record ? (donNghiDaDuyet ? 'don' : 'chua')
      : (record.status === 'present' && record.checkOut ? 'daVe' : record.status);
    return this.TRANG_THAI_DONG[khoa] || this.TRANG_THAI_DONG.present;
  },

  // Hộp "⋯" của dòng: ba trạng thái + ghi chú, cho lúc không chụp được ảnh
  // hoặc cần sửa lại. "Đến muộn" không còn là lựa chọn — nhà trường bỏ
  // (07/09); dòng cũ đã ghi "muộn" vẫn đọc được, chỉ không ghi thêm.
  //
  // Từ Đ242D hộp này cũng là chỗ của MỌI việc khác từng phơi trên dòng (ghi về
  // không ảnh, gỡ ảnh, gỡ giờ ra, lưu ý nội bộ) cộng thêm gọi gia đình. Việc
  // nào chưa áp dụng cho bé thì không hiện — không mời gỡ thứ chưa có.
  suaDiemDanh(studentId) {
    const dong = (this._roster || []).find(x => x.student.id === studentId);
    if (!dong) return;
    const rec = dong.record;
    const coMat = !!rec && (rec.status === 'present' || rec.status === 'late');
    const lua = [['present', 'success-soft'], ['absent_excused', 'outline'], ['absent_unexcused', 'outline']];
    const viec = [
      coMat && !rec.checkOut && ['ve', '🌇 Ghi con đã về (không chụp ảnh)', () => this.moRaVe(studentId)],
      coMat && ['gio-vao', rec.checkIn ? '🕗 Sửa giờ tới lớp' : '🕗 Ghi giờ tới lớp', () => this.moGioVao(studentId)],
      dong.anhDenLop && dong.anhDenLop.file
        && ['go-anh', 'Gỡ ảnh tới lớp', () => { UI.closeModal(); this.goAnh(studentId); }],
      rec && rec.checkOut && ['go-ra', 'Gỡ giờ ra về', () => { UI.closeModal(); this.goRaVe(studentId); }],
      ['luu-y', dong.luuY && dong.luuY.luuY ? '🔒 Sửa lưu ý nội bộ' : '🔒 Lưu ý nội bộ', () => this.moLuuY(studentId)],
      ['goi', '📞 Gọi gia đình', () => this.moGoi(studentId)],
    ].filter(Boolean);
    UI.modal(`
      <p class="muted small" style="line-height:1.6;margin-top:0">
        Thường ngày chỉ cần bấm tên bé: lần đầu là vào lớp, lần sau là ra về. Phần dưới đây
        để ghi tay khi không chụp được ảnh, sửa lại dòng đã ghi, và các việc khác của bé.
      </p>
      <div class="field">
        <label>Ghi chú (gia đình đọc được)</label>
        <input id="att-sua-ghichu" value="${UI.esc((rec && rec.note) || '')}" placeholder="Ví dụ: bà đưa tới lúc 9 giờ">
      </div>
      ${lua.map(([k, cls]) => `
        <button class="btn ${cls} block mt-8" id="att-sua-${k}"
          ${rec && rec.status === k ? 'style="outline:2px solid var(--primary)"' : ''}>
          ${UI.esc(this.SHORT[k])} — ${UI.esc(UI.ATT_STATUS[k].label)}${rec && rec.status === k ? ' · đang ghi' : ''}
        </button>`).join('')}
      <div class="small mt-14" style="font-weight:700">Việc khác</div>
      ${viec.map(([k, chu]) => `<button class="btn outline block mt-8" id="att-vk-${k}">${UI.esc(chu)}</button>`).join('')}
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, `Việc khác — ${dong.student.name}`);
    for (const [k] of lua) {
      document.getElementById(`att-sua-${k}`).onclick = () => {
        const note = (document.getElementById('att-sua-ghichu') || {}).value;
        UI.closeModal();
        this.mark(studentId, k, typeof note === 'string' ? note.trim() : undefined);
      };
    }
    for (const [k, , lam] of viec) document.getElementById(`att-vk-${k}`).onclick = lam;
  },

  // Dòng bé của một ngày đã khoá: đúng những gì đã ghi, không nút nào.
  //
  // "Cô chưa chấm" là việc của người lớn hôm đó, chữ xám — KHÔNG phải một lời
  // nào về đứa trẻ, và không phải một ô trống chờ lấp (QUY TẮC 2).
  dongChiXem({ student: s, record, anhDenLop, luuY, ghiChuVe }) {
    const st = record ? (this.trangThai(record.status) || null) : null;
    const times = record
      ? [record.checkIn ? `Vào ${record.checkIn}` : null, record.checkOut ? `Ra ${record.checkOut}` : null].filter(Boolean).join(' · ')
      : '';
    return `
      <div class="list-row" id="att-dong-${UI.esc(s.id)}">
        ${anhDenLop && anhDenLop.file
          ? `<img src="/api/attendance/anh/${UI.esc(anhDenLop.file)}" alt="Ảnh ${UI.esc(s.name)} tới lớp"
               style="width:42px;height:42px;flex:none;border-radius:10px;object-fit:cover">`
          : UI.avatar(s.avatar, 42)}
        <div class="row-main">
          <div class="row-title">${UI.esc(s.name)}</div>
          <div class="row-sub">${UI.esc(times || (record ? '' : 'Hôm đó cô chưa chấm điểm danh'))}${
            record && record.note ? ` · ${UI.esc(record.note)}` : ''}${
            ghiChuVe ? ` · Lúc về: ${UI.esc(ghiChuVe)}` : ''}</div>
          ${this.oLuuY(luuY)}
          <div class="mt-8">
            <button class="btn sm outline" onclick="App.views.attendance.moLuuY('${UI.esc(s.id)}')">
              ${luuY && luuY.luuY ? '🔒 Sửa lưu ý' : '🔒 Lưu ý'}
            </button>
          </div>
        </div>
        ${st ? UI.badge(st.label, st.cls) : ''}
      </div>`;
  },

  setDate(value) {
    if (!value) return;
    this.date = value;
    App.route();
  },

  setNhom(value) {
    if (!value) return;
    this.nhomId = value;
    App.route();
  },

  // CỐ Ý không gọi App.route() sau mỗi lần chạm.
  //
  // App.route() vẽ lại cả trang rồi cuộn về đầu. Nhóm 30 bé thì cô chạm bé thứ 25
  // xong bị ném về đầu danh sách, phải cuộn lại từ đầu cho từng em — điểm danh
  // một nhóm thành 30 lần cuộn. Chỉ vẽ lại đúng dòng vừa đổi và hàng ô đếm.
  async mark(studentId, status, note) {
    // Chấm "Nghỉ không phép" đúng vào ngày em đã có đơn được duyệt gần như luôn
    // là nhầm — và phụ huynh sẽ thấy "Nghỉ không phép" cho con mình dù cô đã duyệt đơn.
    // Hỏi lại chứ không chặn: quyền quyết định vẫn là của cô.
    const co = this._roster.find(x => x.student.id === studentId);
    if (status === 'absent_unexcused' && co && co.donNghiDaDuyet) {
      return this.hoiLaiNghiKhongPhep(studentId, co, note);
    }
    return this.ghiDiemDanh(studentId, status, note);
  },

  hoiLaiNghiKhongPhep(studentId, dong, note) {
    const d = dong.donNghiDaDuyet;
    UI.modal(`
      <p style="line-height:1.6">
        <b>${UI.esc(dong.student.name)}</b> đã có <b>đơn xin nghỉ được duyệt</b> cho ngày này${d.reason ? `:` : '.'}
      </p>
      ${d.reason ? `<p class="muted small" style="line-height:1.6">"${UI.esc(d.reason.slice(0, 200))}"</p>` : ''}
      <p class="muted small" style="line-height:1.6">
        Chấm <b>Nghỉ không phép</b> thì phụ huynh sẽ thấy chữ cam "Nghỉ không phép" cho con mình
        dù cô đã duyệt đơn. Cô có chắc không?
      </p>
      <button class="btn primary block mt-14" id="att-dung-cp">Ghi "Nghỉ có phép" (đúng với đơn)</button>
      <button class="btn outline block mt-8" id="att-van-kp">Vẫn ghi "Nghỉ không phép"</button>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, 'Bé này đã có đơn nghỉ');

    document.getElementById('att-dung-cp').onclick = () => {
      UI.closeModal();
      this.ghiDiemDanh(studentId, 'absent_excused', note);
    };
    document.getElementById('att-van-kp').onclick = () => {
      UI.closeModal();
      this.ghiDiemDanh(studentId, 'absent_unexcused', note);
    };
  },

  async ghiDiemDanh(studentId, status, note) {
    const ngayLucBam = this.date;
    try {
      const than = { studentId, date: ngayLucBam, status };
      if (typeof note === 'string') than.note = note;
      const rec = await API.post('/api/attendance/mark', than);
      // Cô có thể đã đổi ngày trong lúc chờ mạng — lúc đó danh sách trên màn hình
      // là của ngày khác, ghi vào sẽ hiện sai.
      if (this.date !== ngayLucBam) return;
      const dong = this._roster.find(x => x.student.id === studentId);
      if (dong) dong.record = rec;
      this.veLaiDong(studentId);
      this.veLaiSoDem();
      UI.toast('Đã lưu điểm danh', 'success');
      App.refreshBadges();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  veLaiDong(studentId) {
    const dong = this._roster.find(x => x.student.id === studentId);
    const el = document.getElementById(`att-dong-${studentId}`);
    if (!dong || !el) return;   // trang đã vẽ lại vì lý do khác — bỏ qua, không nổ
    el.outerHTML = this.rosterRow(dong);
  },

  // Vẽ lại cả hàng ô đếm: ô "Nghỉ không phép" có lúc hiện, có lúc không. Màn
  // của văn phòng không có hàng này nên không làm gì.
  veLaiSoDem() {
    const o = document.getElementById('att-o-so');
    if (o) o.outerHTML = this.theOSo();
    this.veLaiCanGoi();
  },

  // Khối "cần gọi" của cô dựng từ danh sách máy chủ trả lúc mở màn. Cô vừa
  // chấm xong một bé mà dòng tóm tắt vẫn đếm bé ấy thì nó cãi nhau với ô
  // "Chưa điểm danh" ngay bên trên. Bé nào đã có dòng thì rời danh sách tại
  // chỗ; khối đang mở thì vẫn mở. Hết bé thì khối tự biến mất. Màn của văn
  // phòng không có khối này nên hàm không làm gì ở đó.
  veLaiCanGoi() {
    const khoi = document.getElementById('att-co-can-goi');
    const r = this._raSoat;
    if (!khoi || !r || !Array.isArray(r.danhSach)) return;
    const daCo = new Set((this._roster || []).filter(x => x.record).map(x => x.student.id));
    const con = r.danhSach.filter(x => !daCo.has(x.studentId));
    if (con.length === r.danhSach.length) return;
    r.danhSach = con;
    const dangMo = khoi.open;
    khoi.outerHTML = this.theRaSoat();
    const moi = document.getElementById('att-co-can-goi');
    if (moi) { moi.open = dangMo; this.ganNutGoi(moi); }
  },

  // Hỏi lại trước khi ghi hàng loạt. Trước đây một lần chạm nhầm ghi đè toàn bộ
  // những em cô vừa đánh dấu nghỉ, mà app không có đường hoàn tác.
  markAll() {
    const tong = this._roster.length;
    if (!tong) return;
    const chua = this._roster.filter(r => !r.record).length;
    const daCo = tong - chua;

    UI.modal(`
      ${chua
        ? `<p style="line-height:1.6">Đánh dấu <b>${chua} bé chưa điểm danh</b> là có mặt?</p>`
        : `<p style="line-height:1.6">Cả nhóm đã điểm danh xong rồi — không còn bé nào chưa đánh dấu.</p>`}
      ${daCo
        ? `<p class="muted small" style="line-height:1.6">${daCo} bé cô đã đánh dấu sẽ <b>giữ nguyên</b>,
           kể cả bé nghỉ có phép hay nghỉ không phép.</p>`
        : ''}
      ${chua ? `<button class="btn primary block mt-14" id="att-tat-ca">Đánh dấu ${chua} bé còn lại có mặt</button>` : ''}
      ${daCo ? `<button class="btn outline block mt-8" id="att-ghi-de">
                  Ghi đè cả nhóm thành có mặt
                  <span class="muted small">(${daCo} bé đã đánh dấu sẽ bị thay)</span>
                </button>` : ''}
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, 'Cả nhóm có mặt');

    const chay = async (ghiDe) => {
      try {
        const r = await API.post('/api/attendance/mark-all',
          { date: this.date, status: 'present', ghiDe, classId: this.nhomId || undefined });
        UI.closeModal();
        UI.toast(r.soGiuNguyen
          ? `Đã đánh dấu ${r.soDaGhi} bé có mặt, giữ nguyên ${r.soGiuNguyen} bé`
          : `Đã đánh dấu ${r.soDaGhi} bé có mặt`, 'success');
        App.route();
        App.refreshBadges();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
    const nut = document.getElementById('att-tat-ca');
    if (nut) nut.onclick = () => chay(false);
    const nutGhiDe = document.getElementById('att-ghi-de');
    if (nutGhiDe) nutGhiDe.onclick = () => chay(true);
  },
};
