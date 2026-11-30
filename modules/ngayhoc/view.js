// NGÀY HỌC & THỨ BẢY (Đ263) — màn của văn phòng.
//
// Hai thẻ, hai việc khác nhau:
//   • NGÀY HỌC BÙ: một thứ Bảy hay Chủ nhật cả trường (hoặc một cơ sở) đi học
//     như ngày thường. Khuôn y như "Lịch nghỉ của trường" (views/leave.js), vì
//     văn phòng khai hai thứ này cạnh nhau và nên thấy chúng giống nhau.
//   • HỌC THỨ BẢY: một đợt (thường là một học kỳ của một cơ sở), rồi tích từng
//     bé có đi học thứ Bảy. Văn phòng làm việc theo đợt, không theo từng dòng.
//
// Màn này KHÔNG tự tính ngày học của bé nào. Mọi con số (số bé, số thứ Bảy) và
// mọi luật (ngày đã qua không dời, đợt đã kết thúc không thêm bé) do máy chủ
// quyết; màn hình chỉ không mời bấm thứ chắc chắn bị từ chối, và khi bị từ
// chối thì đọc nguyên câu tiếng Việt của máy chủ ra.
App.views.ngayhoc = {
  _the: 'hoc-bu',
  _hocBu: null,
  _dot: null,
  _hienBuCu: false,
  _dotBe: null,      // { dot, duocSua, nhom } của đợt đang mở
  _goc: null,        // Set mã bé đã chọn lúc mở đợt
  _chon: null,       // Set mã bé đang chọn trên màn
  _tim: '',

  async render(root, params = []) {
    if (App.state.user.role !== 'admin') {
      root.innerHTML = UI.pageHeader('Ngày học & thứ Bảy')
        + UI.emptyState('📅', 'Lịch học bù và học thứ Bảy do văn phòng nhà trường khai.');
      return;
    }
    if (params[0] === 'dot' && params[1]) return this.renderDot(root, params[1]);
    if (params[0] === 'thu-bay' || params[0] === 'hoc-bu') this._the = params[0];
    root.innerHTML = `${UI.pageHeader('Ngày học & thứ Bảy')}
      <div class="seg" role="tablist" aria-label="Loại lịch học" id="ngh-the">
        <button class="${this._the === 'hoc-bu' ? 'active' : ''}" data-the="hoc-bu">Ngày học bù</button>
        <button class="${this._the === 'thu-bay' ? 'active' : ''}" data-the="thu-bay">Học thứ Bảy</button>
      </div>
      <div id="ngh-than"><div class="loading">Đang tải</div></div>`;
    for (const b of root.querySelectorAll('#ngh-the [data-the]')) {
      b.onclick = () => { this._the = b.dataset.the; App.route(); };
    }
    const than = document.getElementById('ngh-than');
    try {
      if (this._the === 'thu-bay') {
        this._dot = await API.get('/api/ngayhoc/dot');
        than.innerHTML = this.theThuBay();
      } else {
        this._hocBu = await API.get('/api/ngayhoc/hoc-bu');
        than.innerHTML = this.theHocBu();
      }
    } catch (err) {
      than.innerHTML = UI.emptyState('📅', err.message || 'Chưa mở được lịch học lúc này');
    }
  },

  tenCoSo(d, campusId) {
    if (!campusId) return 'Cả trường';
    return ((d.danhSachCoSo || []).find(c => c.id === campusId) || {}).name || 'Một cơ sở';
  },

  // Ô chọn cơ sở dùng chung cho hai hộp. Tài khoản khoá vào một cơ sở thì
  // KHÔNG mời chọn cơ sở khác — mời rồi từ chối là để người ta gõ xong mới
  // biết mình không được phép (cùng lý do với lịch nghỉ).
  oCoSo(d, campusId, { caTruong, khoa = false, ghiChuKhoa }) {
    const ds = d.danhSachCoSo || [];
    if (d.coSoCuaToi || khoa) {
      return `<input value="${UI.esc(this.tenCoSo(d, d.coSoCuaToi || campusId))}" disabled>
        ${ghiChuKhoa ? `<div class="hint">${UI.esc(ghiChuKhoa)}</div>` : ''}`;
    }
    return `<select id="ngh-coso">
      ${caTruong ? `<option value="" ${!campusId ? 'selected' : ''}>Cả trường</option>` : ''}
      ${ds.map(c => `<option value="${UI.esc(c.id)}" ${c.id === campusId ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}
    </select>`;
  },

  // =========================================================================
  // NGÀY HỌC BÙ
  // =========================================================================
  theHocBu() {
    const d = this._hocBu || {};
    const homNay = UI.todayStr();
    const ds = d.hocBu || [];
    const sapToi = ds.filter(x => x.ngay >= homNay).sort((a, b) => a.ngay.localeCompare(b.ngay));
    const daQua = ds.filter(x => x.ngay < homNay);
    const hien = this._hienBuCu ? [...sapToi, ...daQua] : sapToi;
    return `
      <div class="card"><div class="muted small" style="line-height:1.7">
        Thứ Hai – thứ Sáu là ngày học. <b>Ngày học bù</b> là một thứ Bảy hoặc Chủ nhật
        cả trường (hoặc một cơ sở) đi học như ngày thường: các cô điểm danh, bếp nấu
        ăn và tính tiền ăn, văn phòng soạn thực đơn cho ngày đó.
      </div></div>
      ${d.duocSua ? `<button class="btn outline block mb-8" id="ngh-them-bu" onclick="App.views.ngayhoc.moHocBu('')">
        ${UI.icon('plus', 16)} Thêm ngày học bù
      </button>` : ''}
      ${hien.length ? `<div class="card" id="ngh-ds-bu">
        ${hien.map(x => `
          <div class="list-row${d.duocSua ? ' clickable' : ''}" data-hoc-bu="${UI.esc(x.id)}"
               ${d.duocSua ? `onclick="App.views.ngayhoc.moHocBu('${UI.esc(x.id)}')"` : ''}>
            <div class="row-main">
              <div class="row-title">${UI.esc(x.ten)}</div>
              <div class="row-sub">${UI.esc(UI.fmtDate(x.ngay))} · ${UI.esc(this.tenCoSo(d, x.campusId))}</div>
              ${x.ghiChu ? `<div class="row-sub">${UI.esc(x.ghiChu)}</div>` : ''}
            </div>
            ${x.ngay < homNay ? `<div class="row-end">${UI.badge('Đã qua', 'gray')}</div>` : ''}
          </div>`).join('')}
      </div>` : UI.emptyState('📅', d.duocSua
        ? 'Chưa có ngày học bù nào sắp tới. Trường cho học bù một thứ Bảy hay Chủ nhật thì thêm ở đây.'
        : 'Chưa có ngày học bù nào sắp tới.')}
      ${daQua.length && !this._hienBuCu ? `
        <button class="btn outline block mt-8" onclick="App.views.ngayhoc.moBuCu()">
          ${UI.icon('calendar', 16)} Xem ${UI.esc(String(daQua.length))} ngày học bù đã qua
        </button>` : ''}`;
  },

  moBuCu() { this._hienBuCu = true; App.route(); },

  moHocBu(id) {
    const d = this._hocBu || {};
    const homNay = UI.todayStr();
    const x = (d.hocBu || []).find(k => k.id === id) || {
      id: '', ten: '', ngay: '', campusId: d.coSoCuaToi || '', ghiChu: '',
    };
    const moi = !x.id;
    // Ngày học bù đã qua hay là hôm nay thì máy chủ giữ làm vết: không dời,
    // không xoá. Khoá luôn hai ô ấy thay vì để văn phòng sửa rồi bị từ chối.
    const giuVet = !moi && x.ngay <= homNay;
    UI.modal(`
      <div class="field">
        <label for="ngh-ten">Tên ngày học bù</label>
        <input id="ngh-ten" value="${UI.esc(x.ten)}" placeholder="Ví dụ: Học bù ngày 2/9">
      </div>
      <div class="field">
        <label for="ngh-ngay">Ngày học (thứ Bảy hoặc Chủ nhật)</label>
        <input type="date" id="ngh-ngay" value="${UI.esc(x.ngay)}" ${giuVet ? 'disabled' : ''}>
      </div>
      <div class="field">
        <label>Áp cho cơ sở</label>
        ${this.oCoSo(d, x.campusId, {
    caTruong: true,
    khoa: giuVet,
    ghiChuKhoa: d.coSoCuaToi ? 'Tài khoản này quản lý một cơ sở. Ngày học bù cho cả trường do ban giám hiệu đặt.' : '',
  })}
      </div>
      <div class="field">
        <label for="ngh-ghichu">Ghi chú (không bắt buộc)</label>
        <input id="ngh-ghichu" value="${UI.esc(x.ghiChu)}" placeholder="Ví dụ: bù cho ngày nghỉ lễ">
      </div>
      <div class="hint mb-8">${giuVet
    ? 'Ngày này đã qua hoặc là hôm nay nên trường giữ làm vết: chỉ sửa được tên và ghi chú.'
    : 'Ngày học bù là ngày học đầy đủ: bé chưa có dòng điểm danh sau giờ rà soát sẽ vào danh sách cần gọi xác nhận, như mọi ngày thường.'}</div>
      <button class="btn primary block" id="ngh-luu-bu">
        ${UI.icon('check', 18)} ${moi ? 'Thêm ngày học bù' : 'Lưu thay đổi'}
      </button>
      ${!moi && !giuVet ? `<button class="btn danger-soft block mt-8" id="ngh-xoa-bu">
        ${UI.icon('x', 18)} Xoá ngày học bù này
      </button>` : ''}
    `, moi ? 'Thêm ngày học bù' : 'Sửa ngày học bù');
    document.getElementById('ngh-luu-bu').onclick = () => this.luuHocBu(x.id, giuVet);
    const xoa = document.getElementById('ngh-xoa-bu');
    if (xoa) xoa.onclick = () => this.xoaHocBu(x.id);
  },

  async luuHocBu(id, giuVet) {
    const than = {
      ten: document.getElementById('ngh-ten').value.trim(),
      ghiChu: document.getElementById('ngh-ghichu').value.trim(),
    };
    if (!giuVet) {
      than.ngay = document.getElementById('ngh-ngay').value;
      // Ô cơ sở bị khoá thì gửi đúng cơ sở máy chủ đã nói là của tài khoản:
      // với học bù, để trống nghĩa là "cả trường", và máy chủ từ chối.
      const oCoSo = document.getElementById('ngh-coso');
      const d = this._hocBu || {};
      if (oCoSo) than.campusId = oCoSo.value;
      else if (d.coSoCuaToi) than.campusId = d.coSoCuaToi;
      if (!than.ngay) return UI.toast('Nhà trường chọn giúp ngày học bù nhé', 'error');
    }
    if (!than.ten) return UI.toast('Nhà trường đặt giúp tên cho ngày học bù nhé', 'error');
    try {
      if (id) await API.put(`/api/ngayhoc/hoc-bu/${encodeURIComponent(id)}`, than);
      else await API.post('/api/ngayhoc/hoc-bu', than);
      UI.toast(id ? 'Đã lưu ngày học bù' : 'Đã thêm ngày học bù', 'success');
      UI.closeModal();
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  xoaHocBu(id) {
    const x = ((this._hocBu || {}).hocBu || []).find(k => k.id === id);
    UI.modal(`
      <div class="center">
        <h3 class="mt-8">Xoá ngày học bù này?</h3>
        <div class="muted small mt-8" style="line-height:1.7">
          ${UI.esc(x ? x.ten : 'Ngày học bù')} — ${UI.esc(x ? UI.fmtDate(x.ngay) : '')}.<br>
          Ngày ấy sẽ lại là ngày nghỉ cuối tuần như thường lệ.
        </div>
      </div>
      <button class="btn danger-soft block mt-14" id="ngh-xoa-ok">${UI.icon('x', 18)} Xoá ngày học bù</button>
      <button class="btn outline block mt-8" onclick="UI.closeModal()">Quay lại</button>
    `, 'Xoá ngày học bù');
    document.getElementById('ngh-xoa-ok').onclick = async () => {
      try {
        await API.del(`/api/ngayhoc/hoc-bu/${encodeURIComponent(id)}`);
        UI.toast('Đã xoá ngày học bù', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // =========================================================================
  // HỌC THỨ BẢY — danh sách đợt
  // =========================================================================
  fmtKhoang(tu, den) {
    return `${UI.fmtDate(tu, { weekday: false })} – ${UI.fmtDate(den, { weekday: false })}`;
  },

  theThuBay() {
    const d = this._dot || {};
    const homNay = UI.todayStr();
    const ds = d.dot || [];
    return `
      <div class="card"><div class="muted small" style="line-height:1.7">
        Thứ Bảy chỉ những bé được tích trong một <b>đợt học thứ Bảy</b> mới có ngày học:
        điểm danh, rà soát và chốt sổ vắng chỉ tính các bé ấy. Bé khác vẫn chấm được nếu
        tới trường. Học thứ Bảy theo đợt không tính tiền ăn và không có thực đơn.
      </div></div>
      ${d.duocSua ? `<button class="btn outline block mb-8" id="ngh-them-dot" onclick="App.views.ngayhoc.moDot('')">
        ${UI.icon('plus', 16)} Tạo đợt học thứ Bảy
      </button>` : ''}
      ${ds.length ? `<div class="card" id="ngh-ds-dot">
        ${ds.map(x => `
          <div class="list-row clickable" data-dot="${UI.esc(x.id)}"
               onclick="location.hash='#/ngayhoc/dot/${UI.maAnToan(x.id)}'">
            <div class="row-main">
              <div class="row-title">${UI.esc(x.ten)}</div>
              <div class="row-sub">${UI.esc(this.fmtKhoang(x.tuNgay, x.denNgay))} · ${UI.esc(this.tenCoSo(d, x.campusId))}</div>
              <div class="row-sub">${UI.esc(String(x.soBe))} bé · ${UI.esc(String(x.soThuBay))} thứ Bảy</div>
            </div>
            <div class="row-end">${x.denNgay < homNay ? UI.badge('Đã kết thúc', 'gray') : ''}
              <span class="muted">${UI.icon('chevron', 18)}</span></div>
          </div>`).join('')}
      </div>` : UI.emptyState('📅', d.duocSua
        ? 'Chưa có đợt học thứ Bảy nào. Tạo một đợt cho mỗi học kỳ và cơ sở, rồi tích các bé đi học thứ Bảy.'
        : 'Chưa có đợt học thứ Bảy nào.')}`;
  },

  // Hộp tạo / sửa đợt. `d` là khung danh sách (duocSua, coSoCuaToi,
  // danhSachCoSo) — lấy từ danh sách đợt hoặc từ màn một đợt.
  moDot(id, d = this._dot || {}, dot = null) {
    const x = dot || (d.dot || []).find(k => k.id === id) || {
      id: '', ten: '', tuNgay: '', denNgay: '', campusId: d.coSoCuaToi || '', ghiChu: '',
    };
    const moi = !x.id;
    const homNay = UI.todayStr();
    const daBatDau = !moi && x.tuNgay < homNay;
    UI.modal(`
      <div class="field">
        <label for="ngh-dot-ten">Tên đợt</label>
        <input id="ngh-dot-ten" value="${UI.esc(x.ten)}" placeholder="Ví dụ: Ngoại khoá thứ Bảy học kỳ 1">
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="ngh-dot-tu">Từ ngày</label>
          <input type="date" id="ngh-dot-tu" value="${UI.esc(x.tuNgay)}" ${daBatDau ? 'disabled' : ''}>
        </div>
        <div class="field">
          <label for="ngh-dot-den">Đến hết ngày</label>
          <input type="date" id="ngh-dot-den" value="${UI.esc(x.denNgay)}">
        </div>
      </div>
      <div class="field">
        <label>Cơ sở</label>
        ${this.oCoSo(d, x.campusId, {
    caTruong: false,
    khoa: !moi,
    ghiChuKhoa: moi ? '' : 'Mỗi đợt thuộc một cơ sở. Cơ sở khác thì tạo đợt mới.',
  })}
      </div>
      <div class="field">
        <label for="ngh-dot-ghichu">Ghi chú (không bắt buộc)</label>
        <input id="ngh-dot-ghichu" value="${UI.esc(x.ghiChu)}" placeholder="Ví dụ: vẽ, múa, bơi">
      </div>
      ${daBatDau ? `<div class="hint mb-8">Đợt đã bắt đầu nên không đổi được ngày bắt đầu — các thứ Bảy
        đã qua trường giữ làm vết.</div>` : ''}
      <button class="btn primary block" id="ngh-luu-dot">
        ${UI.icon('check', 18)} ${moi ? 'Tạo đợt' : 'Lưu thay đổi'}
      </button>
    `, moi ? 'Tạo đợt học thứ Bảy' : 'Sửa đợt học thứ Bảy');
    document.getElementById('ngh-luu-dot').onclick = () => this.luuDot(x.id, daBatDau);
  },

  async luuDot(id, daBatDau) {
    const than = {
      ten: document.getElementById('ngh-dot-ten').value.trim(),
      denNgay: document.getElementById('ngh-dot-den').value,
      ghiChu: document.getElementById('ngh-dot-ghichu').value.trim(),
    };
    if (!daBatDau) than.tuNgay = document.getElementById('ngh-dot-tu').value;
    const oCoSo = document.getElementById('ngh-coso');
    if (!id && oCoSo) than.campusId = oCoSo.value;
    if (!than.ten) return UI.toast('Nhà trường đặt giúp tên cho đợt nhé', 'error');
    if ((!daBatDau && !than.tuNgay) || !than.denNgay) return UI.toast('Nhà trường chọn giúp hai ô ngày nhé', 'error');
    try {
      let kq;
      if (id) kq = await API.put(`/api/ngayhoc/dot/${encodeURIComponent(id)}`, than);
      else kq = await API.post('/api/ngayhoc/dot', than);
      UI.closeModal();
      if (id) {
        UI.toast('Đã lưu đợt', 'success');
        App.route();
      } else {
        // Tạo xong là việc tiếp theo chắc chắn là tích bé — mở thẳng đợt ấy.
        UI.toast('Đã tạo đợt — tích các bé đi học thứ Bảy nhé', 'success');
        location.hash = `#/ngayhoc/dot/${encodeURIComponent(kq.dot.id)}`;
      }
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  // =========================================================================
  // MỘT ĐỢT — tích bé theo nhóm lớp
  // =========================================================================
  async renderDot(root, id) {
    let d;
    try {
      d = await API.get(`/api/ngayhoc/dot/${encodeURIComponent(id)}/be`);
    } catch (err) {
      root.innerHTML = UI.pageHeader('Đợt học thứ Bảy') + UI.emptyState('📅', err.message || 'Chưa mở được đợt này');
      return;
    }
    // Khung cơ sở cho hộp sửa đợt: danh sách đợt đã nạp thì dùng lại.
    if (!this._dot) {
      try { this._dot = await API.get('/api/ngayhoc/dot'); } catch (_) { this._dot = {}; }
    }
    this._dotBe = d;
    const tatCa = d.nhom.flatMap(n => n.be);
    this._goc = new Set(tatCa.filter(b => b.daChon).map(b => b.id));
    this._chon = new Set(this._goc);
    this._tim = '';
    const homNay = UI.todayStr();
    const daXong = d.dot.denNgay < homNay;
    const sua = d.duocSua && !daXong;
    root.innerHTML = `
      ${UI.pageHeader(d.dot.ten)}
      <div class="card" id="ngh-dot-tom-tat">
        <div class="row-sub">${UI.esc(this.fmtKhoang(d.dot.tuNgay, d.dot.denNgay))} · ${UI.esc(this.tenCoSo(this._dot, d.dot.campusId))}</div>
        <div class="row-sub">${UI.esc(String(d.dot.soThuBay))} thứ Bảy trong đợt${d.dot.ghiChu ? ` · ${UI.esc(d.dot.ghiChu)}` : ''}</div>
        ${daXong ? '<div class="hint mt-8">Đợt này đã kết thúc — chỉ mở ra xem lại.</div>' : ''}
        ${d.duocSua ? `<button class="btn sm outline mt-8" id="ngh-sua-dot">${UI.icon('edit', 14)} Sửa đợt</button>` : ''}
      </div>
      <div class="card" style="position:sticky;top:0;z-index:2">
        <div class="flex" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b id="ngh-so-chon">${this.chuSoChon()}</b>
          ${sua ? `<button class="btn primary sm" id="ngh-luu-be" disabled>Lưu</button>` : ''}
        </div>
        <input id="ngh-tim" class="mt-8" type="search" placeholder="Tìm tên bé" aria-label="Tìm tên bé"
               style="width:100%;box-sizing:border-box">
      </div>
      ${d.nhom.length ? d.nhom.map(n => this.theNhom(n, sua)).join('')
    : UI.emptyState('🎒', 'Cơ sở của đợt này chưa có nhóm lớp nào.')}`;

    const nutSua = document.getElementById('ngh-sua-dot');
    if (nutSua) nutSua.onclick = () => this.moDot(d.dot.id, this._dot, d.dot);
    document.getElementById('ngh-tim').oninput = (e) => { this._tim = e.target.value; this.locTen(root); };
    for (const o of root.querySelectorAll('input[data-be]')) {
      o.onchange = () => {
        if (o.checked) this._chon.add(o.dataset.be); else this._chon.delete(o.dataset.be);
        this.veLaiSo(root);
      };
    }
    for (const b of root.querySelectorAll('[data-chon-nhom]')) {
      b.onclick = () => this.chonCaNhom(root, b.dataset.chonNhom);
    }
    const luu = document.getElementById('ngh-luu-be');
    if (luu) luu.onclick = () => this.luuBe(d.dot.id);
  },

  theNhom(n, sua) {
    return `
      <div class="card" data-nhom="${UI.esc(n.classId)}">
        <div class="flex" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="card-title" style="margin:0">${UI.esc(n.ten)}</div>
          ${sua && n.be.length ? `<button class="btn sm outline" data-chon-nhom="${UI.esc(n.classId)}">Chọn cả nhóm</button>` : ''}
        </div>
        <div class="muted small mt-8" data-so-nhom="${UI.esc(n.classId)}">${this.chuSoNhom(n)}</div>
        ${n.be.length ? n.be.map(b => `
          <label class="list-row" data-dong-be="${UI.esc(b.id)}" data-ten="${UI.esc(this.boDau(b.name))}"
                 style="gap:12px;cursor:${sua ? 'pointer' : 'default'}">
            <input type="checkbox" data-be="${UI.esc(b.id)}" ${this._chon.has(b.id) ? 'checked' : ''} ${sua ? '' : 'disabled'}
                   style="width:24px;height:24px;flex:none">
            <span class="row-main">
              <span class="row-title">${UI.esc(b.name)}</span>
              ${!b.daChon && b.denNgay ? `<span class="row-sub">Đã học tới ${UI.esc(UI.fmtDate(b.denNgay, { weekday: false }))}</span>` : ''}
            </span>
          </label>`).join('') : '<div class="muted small mt-8">Nhóm chưa có bé nào.</div>'}
      </div>`;
  },

  chuSoChon() {
    const n = this._chon ? this._chon.size : 0;
    return n ? `Đã chọn ${n} bé học thứ Bảy` : 'Chưa chọn bé nào';
  },

  chuSoNhom(n) {
    const chon = n.be.filter(b => this._chon.has(b.id)).length;
    return `${chon}/${n.be.length} bé đi học thứ Bảy`;
  },

  thayDoi() {
    const them = [...this._chon].filter(id => !this._goc.has(id));
    const bot = [...this._goc].filter(id => !this._chon.has(id));
    return { them, bot };
  },

  veLaiSo(root) {
    document.getElementById('ngh-so-chon').textContent = this.chuSoChon();
    for (const n of this._dotBe.nhom) {
      const o = root.querySelector(`[data-so-nhom="${CSS.escape(n.classId)}"]`);
      if (o) o.textContent = this.chuSoNhom(n);
      const nut = root.querySelector(`[data-chon-nhom="${CSS.escape(n.classId)}"]`);
      if (nut) nut.textContent = n.be.every(b => this._chon.has(b.id)) ? 'Bỏ chọn cả nhóm' : 'Chọn cả nhóm';
    }
    const luu = document.getElementById('ngh-luu-be');
    if (luu) {
      const { them, bot } = this.thayDoi();
      const so = them.length + bot.length;
      luu.disabled = !so;
      luu.textContent = so ? `Lưu (${so} thay đổi)` : 'Lưu';
    }
  },

  // "Chọn cả nhóm" chỉ áp cho bé đang hiện (sau khi lọc theo ô tìm) — văn
  // phòng gõ tên rồi bấm thì đúng nhóm bé vừa thấy được tích, không hơn.
  chonCaNhom(root, classId) {
    const n = this._dotBe.nhom.find(x => x.classId === classId);
    if (!n) return;
    const dangHien = n.be.filter((b) => {
      const dong = root.querySelector(`[data-dong-be="${CSS.escape(b.id)}"]`);
      return dong && dong.style.display !== 'none';
    });
    const boChon = dangHien.length && dangHien.every(b => this._chon.has(b.id));
    for (const b of dangHien) {
      if (boChon) this._chon.delete(b.id); else this._chon.add(b.id);
      const o = root.querySelector(`input[data-be="${CSS.escape(b.id)}"]`);
      if (o) o.checked = !boChon;
    }
    this.veLaiSo(root);
  },

  boDau(chu) {
    return String(chu || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  },

  locTen(root) {
    const tim = this.boDau(this._tim).trim();
    for (const dong of root.querySelectorAll('[data-dong-be]')) {
      dong.style.display = !tim || dong.dataset.ten.includes(tim) ? '' : 'none';
    }
  },

  async luuBe(dotId) {
    const { them, bot } = this.thayDoi();
    if (!them.length && !bot.length) return;
    const luu = document.getElementById('ngh-luu-be');
    if (luu) luu.disabled = true;
    try {
      await API.put(`/api/ngayhoc/dot/${encodeURIComponent(dotId)}/be`, { them, bot });
      UI.toast(`Đã lưu: ${this._chon.size} bé học thứ Bảy trong đợt này`, 'success');
      App.route();
    } catch (err) {
      UI.toast(err.message, 'error');
      if (luu) luu.disabled = false;
    }
  },
};
