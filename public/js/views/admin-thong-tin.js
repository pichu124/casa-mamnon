// Quản trị — tab Thông tin bé & nhân sự: dải mục con, mục Nhóm lớp & bé (danh
// sách nhóm, thêm/sửa nhóm, xem/nhận/sửa bé, nghỉ và bảo lưu, xuất danh sách,
// thông báo đẩy) và mục Nhập danh sách bé. Mục Nhân sự ở admin-nhan-su.js.
//
// Gắn thêm vào App.views.admin; lõi (dải tab, render, hàm dùng chung) ở
// admin.js và phải tải trước tệp này. Tệp này không tải được thì chỉ phần
// này báo "chưa tải được", các tab khác vẫn chạy.
Object.assign(App.views.admin, {
  // ---------- Thông tin bé & nhân sự (L2) ----------
  //
  // Gộp ba tab cũ — Tổng quan, Nhập danh sách, Giáo viên — thành ba mục con;
  // địa chỉ #/admin/thongtin/<mục>. Nội dung từng mục giữ nguyên như tab cũ.
  // Mục con của "Thông tin bé & nhân sự" mà tài khoản này mở được. Nhân sự chỉ
  // có mục Nhân sự — không bao giờ thấy danh sách nhóm, bé hay gia đình.
  mucThongTinDuoc() {
    const cv = (App.state.user || {}).chucVu;
    return cv === 'nhansu' ? this.MUC_THONG_TIN.filter(([k]) => k === 'nhansu') : this.MUC_THONG_TIN;
  },

  async tabThongTin(body) {
    const muc = this.mucThongTinDuoc();
    if (!muc.some(([k]) => k === this._muc)) this._muc = muc[0][0];
    body.innerHTML = `
      <div class="seg" id="ad-tt-muc">
        ${muc.map(([k, t]) => `<button class="${this._muc === k ? 'active' : ''}" onclick="App.views.admin.goMuc('${k}')">${UI.esc(t)}</button>`).join('')}
      </div>
      <div id="ad-tt-than"><div class="loading">Đang tải</div></div>`;
    const than = document.getElementById('ad-tt-than');
    if (this._muc === 'nhansu') {
      if (this.coHam('mucNhanSu', than)) await this.mucNhanSu(than);
      return;
    }
    if (this._muc === 'nhapbe') return await this.tabNhapLieu(than);
    than.innerHTML = '<div id="ad-tt-nhom"></div><div id="ad-tt-vp"></div>';
    await this.tabTongQuan(document.getElementById('ad-tt-nhom'));
    // Thẻ Phụ huynh & bé của văn phòng (Đ239d2) đứng DƯỚI danh sách nhóm: dòng
    // nhóm đầu tiên trên màn vẫn là dòng có nút Sửa nhóm như tab Tổng quan cũ.
    const vp = document.getElementById('ad-tt-vp');
    if (vp && (this._quyenTk || {}).nhanBe && this.coHam('theVanPhong', vp)) {
      this._tk = { ...(this._tk || {}), q: this._quyenTk };
      vp.innerHTML = this.theVanPhong();
    }
  },

  goMuc(muc) {
    this._tab = 'thongtin';
    this._muc = muc;
    const [ten, tab] = location.hash.replace(/^#\/?/, '').split('/');
    if (ten === 'admin' && tab) {
      location.hash = `#/admin/thongtin/${muc}`;
      return;
    }
    App.route();
  },

  // ---------- Tổng quan ----------
  async tabTongQuan(body) {
    const d = await API.get('/api/admin/overview');
    this._lop = d.classes;
    this._quyenTk = d.quyenTaiKhoan || {};
    const chuaCoGv = d.classes.filter(c => !c.teacherId).length;
    body.innerHTML = `
      <div class="stat-row">
        <div class="stat-box"><div class="stat-num">${d.counts.students}</div><div class="stat-label">Bé</div></div>
        <div class="stat-box"><div class="stat-num">${d.counts.classes}</div><div class="stat-label">Nhóm</div></div>
        <div class="stat-box"><div class="stat-num">${d.counts.teachers}</div><div class="stat-label">Cô</div></div>
        <div class="stat-box"><div class="stat-num">${d.counts.parents}</div><div class="stat-label">Phụ huynh</div></div>
      </div>
      ${d.counts.mustChange ? `
        <div class="card" style="border-left:4px solid var(--warning)">
          <b>${d.counts.mustChange} tài khoản</b> đang dùng mật khẩu tạm và chưa đổi.
          <div class="muted small mt-8">Nhắc họ đăng nhập và đặt mật khẩu riêng để bảo vệ thông tin của bé.</div>
        </div>` : ''}

      ${chuaCoGv ? `
        <div class="card" style="border-left:4px solid var(--danger)">
          <b>${chuaCoGv} nhóm lớp chưa có cô phụ trách.</b>
          <div class="muted small mt-8">
            Cô chưa được phân công sẽ đăng nhập vào và thấy "Nhóm chưa có bé nào" —
            không điểm danh, không nhận xét, không nhắn tin với phụ huynh được.
            Bấm <b>Sửa</b> ở dòng nhóm được tô đỏ bên dưới để phân công.
          </div>
        </div>` : ''}

      <div class="card">
        <div class="card-title">Danh sách bé<span class="spacer"></span>
          <button class="btn sm outline" onclick="App.views.admin.xuatDanhSachBe()">⬇ Xuất ra Excel</button>
        </div>
        <div class="muted small">Tải về một tệp mở thẳng được bằng Excel, để văn phòng làm báo cáo và đối chiếu sĩ số cuối tháng.</div>
        <label class="mt-8" style="display:flex;gap:8px;align-items:center;cursor:pointer">
          <input type="checkbox" id="ad-xuat-nghi">
          <span class="small">Xuất kèm cả bé đã nghỉ học</span>
        </label>
        <div class="muted small mt-8" style="border-left:3px solid var(--warning);padding-left:10px">
          Tệp này có <b>số định danh cá nhân</b> và <b>tiền sử bệnh</b> của từng bé.
          Đây là dữ liệu cá nhân của trẻ dưới 6 tuổi — tải xong xin giữ trong máy của trường,
          đừng gửi qua Zalo hay email cá nhân. Mỗi lần xuất đều được ghi lại trong <b>Nhật ký</b>.
        </div>
      </div>

      <div class="card">
        <div class="card-title">Danh sách nhóm lớp<span class="spacer"></span>
          <button class="btn sm primary" onclick="App.views.admin.themLop()">+ Thêm nhóm</button>
        </div>
        ${d.classes.length
    ? this.nhomTheoCoSo(d).map(cs => `
          ${cs.tieuDe ? `<div class="row-title mt-8" style="color:var(--muted)">${UI.esc(cs.ten)}</div>` : ''}
          ${cs.nhom.map(c => `
            <div class="list-row"${c.teacherId ? '' : ' style="background:var(--danger-tint)"'}>
              <div class="row-main">
                <div class="row-title">${UI.esc(c.name)}${c.teacherId ? '' : ` ${UI.badge('Chưa có cô phụ trách', 'red')}`}</div>
                <div class="row-sub">${UI.esc(c.teacherNames || 'chưa phân công cô')} · ${c.studentCount} bé${
    c.room ? ' · ' + UI.esc(c.room) : ''}</div>
              </div>
              <div class="row-end" style="display:flex;gap:8px">
                <button class="btn sm outline" onclick="App.views.admin.suaLop('${UI.esc(c.id)}')">Sửa</button>
                <button class="btn sm outline" onclick="App.views.admin.xemLop('${UI.esc(c.id)}')">Xem</button>
              </div>
            </div>`).join('')}`).join('')
    : '<div class="muted small">Chưa có nhóm nào. Bấm "Thêm nhóm" hoặc nhập danh sách để tạo tự động.</div>'}
      </div>

      <div id="ad-lhkc-cho"></div>
      <div id="ad-ho-so"></div>
      <div id="ad-day"></div>`;

    this.veLienHeCho();
    this.veHoSoChuaDu();
    this.veThongBaoDay();
  },

  // GOM DANH SÁCH NHÓM LỚP THEO CƠ SỞ (Đ167 — ý (4) mảng Hồ sơ bé).
  //
  // Nhà trường xin bố cục duyệt theo Cơ sở → Lớp → Bé. Đo lại thì CÂY ẤY ĐÃ CÓ
  // từ Đ124, ở trang chủ của văn phòng, đi tới tận hồ sơ từng bé; màn Hồ sơ bé
  // cũng đã có ô chọn gom theo "Cơ sở › Nhóm". Thứ còn phẳng chỉ là thẻ này:
  // tên cơ sở đứng lẫn trong dòng phụ, cùng hàng với tên cô và số phòng, nên
  // hiệu trưởng trường ba cơ sở phải đọc từng dòng mới biết nhóm nào ở đâu.
  //
  // Nên đây là GOM TIÊU ĐỀ, không dựng cây thứ hai. Dựng cây thứ hai là hai
  // chỗ cùng làm một việc, và chúng sẽ trôi khỏi nhau ở lần sửa thứ hai.
  //
  // MỘT CƠ SỞ THÌ KHÔNG HIỆN TIÊU ĐỀ NÀO. Trường chưa khai cơ sở, hoặc quản lý
  // Cấp 3 chỉ nhìn được cơ sở mình, thì một dòng tiêu đề lặp lại trên mỗi nhóm
  // là chữ thừa. Cũng vì vậy màn này KHÔNG lộ thêm quy mô cơ sở khác: nó chỉ
  // xếp lại đúng những nhóm máy chủ đã gửi, không hỏi thêm gì.
  //
  // Xếp theo TÊN cơ sở rồi tên nhóm — không xếp theo sĩ số, cùng luật QUY TẮC 4
  // mà Đ162 đã chốt cho bảng chia theo cơ sở.
  nhomTheoCoSo(d) {
    const ten = new Map((d.campuses || []).map(c => [c.id, c.name]));
    const gom = new Map();
    for (const c of d.classes) {
      const k = c.campusId || '';
      if (!gom.has(k)) gom.set(k, { id: k, ten: ten.get(k) || 'Chưa xếp cơ sở', nhom: [] });
      gom.get(k).nhom.push(c);
    }
    const ds = [...gom.values()].sort((a, b) => String(a.ten).localeCompare(String(b.ten), 'vi'));
    for (const cs of ds) cs.nhom.sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
    const nhieuCoSo = ds.length > 1;
    return ds.map(cs => ({ ...cs, tieuDe: nhieuCoSo }));
  },

  // ---- Liên hệ khẩn cấp gia đình đề xuất, chờ nhà trường xác nhận (Đ260j) ----
  //
  // Không có đề xuất nào thì không hiện thẻ. Ai không có quyền thêm (văn
  // phòng cơ sở — Đ168) vẫn thấy danh sách để nhắc người phụ trách.
  async veLienHeCho() {
    const o = document.getElementById('ad-lhkc-cho');
    if (!o) return;
    let d = null;
    try { d = await API.get('/api/students/lien-he-de-xuat/cho'); } catch (_) { o.innerHTML = ''; return; }
    const ds = d.danhSach || [];
    if (!ds.length) { o.innerHTML = ''; return; }
    o.innerHTML = `
      <div class="card">
        <div class="card-title">📇 Liên hệ khẩn cấp chờ xác nhận (${UI.esc(String(ds.length))})</div>
        <div class="muted small mb-8" style="line-height:1.6">Gia đình đề xuất thêm người liên hệ khẩn cấp cho bé.
          ${d.duocXet ? 'Bấm "Thêm vào hồ sơ" là người này được nối vào danh sách đang có — không ai bị xoá.'
    : 'Quản lý cơ sở hoặc ban giám hiệu xác nhận các đề xuất này.'}</div>
        ${ds.map(x => this.dongDeXuatQT(x, d.duocXet, true)).join('')}
      </div>`;
    this.ganNutDeXuat(o, () => this.veLienHeCho());
  },

  dongDeXuatQT(x, duocXet, kemBe) {
    return `
      <div class="list-row" data-de-xuat="${UI.esc(x.id)}" style="flex-wrap:wrap">
        <div class="row-main">
          ${kemBe ? `<div class="row-sub">Bé ${UI.esc(x.tenBe)}${x.tenNhom ? ` · ${UI.esc(x.tenNhom)}` : ''}</div>` : ''}
          <div class="row-title">${UI.esc(x.ten)}${x.quanHe ? ` · ${UI.esc(x.quanHe)}` : ''}</div>
          <div class="row-sub">${UI.esc(x.sdt)}${x.ghiChu ? ` · ${UI.esc(x.ghiChu)}` : ''}</div>
          ${x.nguoiDeXuat ? `<div class="row-sub">Gia đình đề xuất: ${UI.esc(x.nguoiDeXuat)}</div>` : ''}
          ${duocXet ? `<input class="dx-ly-do mt-8" maxlength="300" placeholder="Lý do nếu không thêm (không bắt buộc, gia đình đọc được)">
          <div class="mt-8" style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm primary" data-dx-them="${UI.esc(x.id)}">Thêm vào hồ sơ</button>
            <button class="btn sm outline" data-dx-khong="${UI.esc(x.id)}">Không thêm</button>
          </div>` : `<div class="mt-8">${UI.badge('Chờ nhà trường xác nhận', 'gray')}</div>`}
        </div>
      </div>`;
  },

  // `sauKhiXet(them, kq)` chạy sau khi máy chủ đã ghi xong (kq: câu trả lời của máy chủ).
  ganNutDeXuat(khung, sauKhiXet) {
    const xet = async (nut, them) => {
      const dong = nut.closest('[data-de-xuat]');
      const id = dong.dataset.deXuat;
      nut.disabled = true;
      try {
        const kq = them
          ? await API.post(`/api/students/lien-he-de-xuat/${encodeURIComponent(id)}/them`, {})
          : await API.post(`/api/students/lien-he-de-xuat/${encodeURIComponent(id)}/khong-them`, {
            lyDo: (dong.querySelector('.dx-ly-do') || {}).value || '',
          });
        UI.toast(them ? 'Đã thêm vào liên hệ khẩn cấp của bé' : 'Đã báo gia đình là chưa thêm', 'success');
        sauKhiXet(them, kq);
      } catch (err) {
        nut.disabled = false;
        UI.toast(err.message, 'error');
      }
    };
    for (const b of khung.querySelectorAll('[data-dx-them]')) b.onclick = () => xet(b, true);
    for (const b of khung.querySelectorAll('[data-dx-khong]')) b.onclick = () => xet(b, false);
  },

  // Đề xuất của một bé trong phiếu Sửa hồ sơ. Thêm xong thì người ấy cũng
  // được NỐI vào các dòng đang mở trong phiếu: không vậy thì bấm "Lưu thay
  // đổi" ngay sau đó gửi lên danh sách cũ và xoá mất người vừa thêm.
  async veDeXuatTrongPhieu(studentId) {
    const o = document.getElementById('ad-hs-lhdx');
    if (!o) return;
    let d = null;
    try { d = await API.get(`/api/students/${encodeURIComponent(studentId)}/lien-he-de-xuat`); } catch (_) { return; }
    const ds = d.danhSach || [];
    if (!ds.length) { o.innerHTML = ''; return; }
    o.innerHTML = `
      <div class="small mt-8" style="font-weight:650">Gia đình đề xuất thêm (${UI.esc(String(ds.length))})</div>
      ${ds.map(x => this.dongDeXuatQT(x, d.duocXet, false)).join('')}`;
    this.ganNutDeXuat(o, (them, kq) => {
      if (them) this.noiDongLienHe(kq.deXuat);
      this.veDeXuatTrongPhieu(studentId);
    });
  },

  noiDongLienHe(x) {
    const hop = document.getElementById('ad-hs-lhkc');
    if (!hop || !x) return;
    const dong = [...hop.querySelectorAll('.lhkc-dong')];
    let d = dong.length === 1 && ![...dong[0].querySelectorAll('input')].some(i => i.value.trim()) ? dong[0] : null;
    if (!d) { this.themDongLienHe(); d = hop.lastElementChild; }
    d.querySelector('.lhkc-ten').value = x.ten || '';
    d.querySelector('.lhkc-qh').value = x.quanHe || '';
    d.querySelector('.lhkc-dt').value = x.sdt || '';
    d.dataset.ghiChu = x.ghiChu || '';
  },

  // ---- Hồ sơ bé còn thiếu giấy tờ người lớn (Đ161) ----
  //
  // Nhà trường nói **bắt buộc** mỗi bé có đủ bố, mẹ và một người liên hệ khẩn
  // cấp ngoài bố mẹ. Máy KHÔNG chặn đường ghi nào — chặn ở đường nhập danh
  // sách đầu năm là cả lượt nhập trượt, chặn ở đường sửa là văn phòng thôi sửa
  // hồ sơ. Cái trường cần là **biết hồ sơ nào còn thiếu gì để đi đòi cho đủ**,
  // và đó là thứ thẻ này làm.
  //
  // CHỮ Ở ĐÂY NÓI VỀ GIẤY TỜ NGƯỜI LỚN CHƯA NỘP, KHÔNG NÓI VỀ ĐỨA TRẺ. Tên bé
  // xuất hiện để văn phòng biết gọi nhà nào, chứ không phải để chấm một dòng
  // đỏ lên đứa trẻ ấy (QUY TẮC 2).
  async veHoSoChuaDu() {
    const o = document.getElementById('ad-ho-so');
    if (!o) return;
    let d = null;
    try { d = await API.get('/api/admin/ho-so-chua-du'); } catch (_) { return; }
    if (!d.soChuaDu) {
      o.innerHTML = `
        <div class="card" style="border-left:4px solid var(--success)">
          <div class="card-title" style="color:var(--success)">
            ${UI.icon('check', 16)} Hồ sơ liên hệ đã đủ cả trường
          </div>
          <div class="muted small" style="line-height:1.7">
            ${UI.esc(String(d.soBe))} bé đang học, hồ sơ nào cũng có đủ hai phụ huynh
            và một người liên hệ khẩn cấp ngoài bố mẹ.
          </div>
        </div>`;
      return;
    }
    o.innerHTML = `
      <div class="card" style="border-left:4px solid var(--warning)">
        <div class="card-title">📋 Hồ sơ liên hệ còn thiếu: ${UI.esc(String(d.soChuaDu))} bé</div>
        <div class="muted small" style="line-height:1.7">
          Nhà trường cần mỗi bé có đủ <b>hai phụ huynh</b> và <b>một người liên hệ khẩn
          cấp ngoài bố mẹ</b> — có lúc gọi bố không được, gọi mẹ cũng không được.
          Danh sách dưới đây là chỗ còn phải đi đòi giấy; app không chặn việc gì cả.
        </div>
        <details class="mt-8"><summary class="small">Xem danh sách</summary>
          ${d.danhSach.slice(0, 100).map(x => `
            <div class="list-row">
              <div class="row-main">
                <div class="row-title">${UI.esc(x.hoTen)}</div>
                <div class="row-sub">${UI.esc(x.tenNhom || 'chưa xếp nhóm')}${
    x.maBe ? ` · ${UI.esc(x.maBe)}` : ''} — còn thiếu ${UI.esc(x.thieuChu.join(' và '))}</div>
              </div>
            </div>`).join('')}
          ${d.danhSach.length > 100 ? `<div class="muted small mt-8">…và ${
  UI.esc(String(d.danhSach.length - 100))} bé nữa.</div>` : ''}
        </details>
      </div>`;
  },

  // ---------- Thông báo đẩy của cả trường (Đ157) ----------
  //
  // VÌ SAO THẺ NÀY NẰM Ở ĐÂY
  //
  // Bảng `push_dang_ky` trước đợt này không có màn nào để xem hay dọn: nó chỉ
  // tự xoá khi dịch vụ đẩy của Google/Apple trả về 404/410. Nghĩa là nhà
  // trường không có cách nào biết ai đang bật thông báo, hay gỡ máy của một
  // người vừa nghỉ việc. Và khoá VAPID thì sinh một lần rồi nằm mãi — lộ ra
  // ngoài cũng không đổi được.
  //
  // VẼ RIÊNG SAU KHI TAB ĐÃ HIỆN, KHÔNG CHỜ. Tài khoản chức vụ Cấp 2 gọi
  // đường này sẽ nhận 403; chờ nó thì cả tab Tổng quan chậm theo, mà thứ ở
  // đây là phần phụ. Hỏng thì thẻ không hiện, phần còn lại y nguyên.
  async veThongBaoDay() {
    const o = document.getElementById('ad-day');
    if (!o) return;
    let d = null;
    try { d = await API.get('/api/push/quan-tri'); } catch (_) { return; }
    const ds = (d && d.danhSach) || [];
    const theoVai = (v) => ds.filter(x => x.vai === v).length;
    o.innerHTML = `
      <div class="card">
        <div class="card-title">🔔 Thông báo trên điện thoại</div>
        ${d.coGoiDay ? '' : `<div class="muted small" style="border-left:3px solid var(--warning);padding-left:10px">
          Máy chủ của trường <b>chưa cài phần gửi thông báo đẩy</b>. Chuông trong app vẫn
          hoạt động bình thường; chỉ là điện thoại không tự kêu khi app đang đóng.
        </div>`}
        <div class="muted small mt-8" style="line-height:1.7">
          Đang có <b>${UI.esc(String(ds.length))} máy</b> bật thông báo:
          ${UI.esc(String(theoVai('parent')))} máy của gia đình,
          ${UI.esc(String(theoVai('teacher')))} của cô,
          ${UI.esc(String(theoVai('admin')))} của nhà trường.
        </div>
        ${ds.length ? `<details class="mt-8"><summary class="small">Xem từng máy</summary>
          ${ds.slice(0, 100).map(x => `
            <div class="list-row">
              <div class="row-main">
                <div class="row-title">${UI.esc(x.hoTen)}</div>
                <div class="row-sub">${UI.esc(x.dichVu || 'không rõ dịch vụ')}${
    x.taoLuc ? ` · bật từ ${UI.esc(String(x.taoLuc).slice(0, 10))}` : ''}${
    x.loiCuoi ? ` · lần gửi cuối lỗi: ${UI.esc(x.loiCuoi)}` : ''}</div>
              </div>
              <button class="btn sm outline" data-go-may="${UI.esc(x.userId)}">Gỡ</button>
            </div>`).join('')}
          ${ds.length > 100 ? `<div class="muted small mt-8">…và ${UI.esc(String(ds.length - 100))} máy nữa.</div>` : ''}
        </details>` : ''}
        ${d.doiKhoaDuoc ? `<div class="muted small mt-8" style="border-left:3px solid var(--warning);padding-left:10px;line-height:1.7">
          <b>Đổi khoá thông báo</b> chỉ làm khi khoá bị lộ — ví dụ bản sao lưu bị chép ra ngoài.
          Đổi xong thì <b>mọi máy đang bật đều phải bật lại từ đầu</b>, kể cả điện thoại của
          gia đình, và không có cách nào báo cho họ biết ngoài việc nhắn tay.
          <div class="mt-8">
            <button class="btn sm outline" id="ad-day-doi-khoa">Đổi khoá thông báo</button>
          </div>
        </div>` : ''}
      </div>`;

    // TÊN NGƯỜI KHÔNG BAO GIỜ ĐI VÀO THAM SỐ CHUỖI CỦA `onclick`.
    //
    // `UI.esc` che được dấu ngoặc nhọn của HTML, nhưng KHÔNG che dấu nháy đơn
    // — một cái tên có dấu nháy là thoát ra khỏi chuỗi JavaScript và chạy được
    // mã trong đó. Bài canh `lo-hong-da-va` bắt đúng chỗ này, và nó bắt được
    // ngay lần đầu tôi viết thẻ này. Nên: mã tài khoản đi qua `data-`, tên thì
    // tra lại từ danh sách vừa vẽ.
    const nho = new Map(ds.map(x => [x.userId, x.hoTen]));
    for (const nut of o.querySelectorAll('[data-go-may]')) {
      nut.onclick = () => this.goMayDay(nut.dataset.goMay, nho.get(nut.dataset.goMay) || '');
    }
    const nutKhoa = document.getElementById('ad-day-doi-khoa');
    if (nutKhoa) nutKhoa.onclick = () => this.doiKhoaDay();
  },

  async goMayDay(userId, hoTen) {
    if (!confirm(`Gỡ mọi máy đang bật thông báo của ${hoTen}?\n\nHọ vẫn dùng app bình thường, chỉ là điện thoại thôi tự kêu.`)) return;
    try {
      const r = await API.post('/api/push/quan-tri/go', { userId });
      UI.toast(`Đã gỡ ${r.daXoa} máy`, 'success');
      this.veThongBaoDay();
    } catch (e) { UI.toast(e.message || 'Chưa gỡ được', 'error'); }
  },

  async doiKhoaDay() {
    const g = prompt('Đổi khoá là MỌI máy đang bật thông báo phải bật lại từ đầu, '
      + 'kể cả điện thoại của gia đình.\n\nGõ đúng chữ  DOI KHOA  để xác nhận:');
    if (g === null) return;
    try {
      const r = await API.post('/api/push/doi-khoa', { xacNhan: String(g).trim() });
      UI.toast(`Đã đổi khoá. ${r.soMayPhaiDangKyLai} máy cần bật lại thông báo.`, 'success');
      this.veThongBaoDay();
    } catch (e) { UI.toast(e.message || 'Chưa đổi được khoá', 'error'); }
  },

  // Tải danh sách bé về máy dưới dạng tệp Excel mở được.
  //
  // Không dùng API.get: hàm đó luôn cố đọc JSON, mà đây là tệp. Cũng không đổi
  // thẳng window.location — trang này là ứng dụng một trang, điều hướng cả trang
  // sang một đường dẫn tệp là cách nhanh nhất để mất chỗ cô đang đứng nếu trình
  // duyệt không nhận ra đó là tệp tải về.
  async xuatDanhSachBe() {
    const keCaNghi = document.getElementById('ad-xuat-nghi');
    const duong = `/api/admin/students/xuat.csv${keCaNghi && keCaNghi.checked ? '?keCaNghi=1' : ''}`;
    try {
      const res = await fetch(duong, { credentials: 'same-origin' });
      if (!res.ok) throw new Error(res.status === 403 ? 'Chỉ tài khoản quản trị mới xuất được danh sách' : `Lỗi ${res.status}`);
      const blob = await res.blob();
      const ten = (res.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = ten ? ten[1] : 'danh-sach-be.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      UI.toast('Đã tải danh sách bé về máy', 'success');
    } catch (err) {
      UI.toast(err.message || 'Không tải được danh sách. Vui lòng thử lại.', 'error');
    }
  },

  async themLop() {
    const [teachers, coSo] = await Promise.all([
      API.get('/api/admin/teachers'),
      // Quản lý cơ sở không chọn cơ sở — nhóm mới tự vào cơ sở của họ. Nuốt lỗi
      // để hộp thoại vẫn mở được nếu đường này bị chặn.
      API.get('/api/admin/campuses').catch(() => []),
    ]);
    const chonCoSo = (coSo || []).length > 1;
    UI.modal(`
      <div class="field"><label>Tên nhóm</label><input id="ad-lop-ten" placeholder="Ví dụ: Chồi 2"></div>
      ${chonCoSo ? `
        <div class="field">
          <label>Cơ sở</label>
          <select id="ad-lop-coso">
            <option value="">— Chưa gắn cơ sở —</option>
            ${coSo.map(c => `<option value="${UI.esc(c.id)}">${UI.esc(c.name)}</option>`).join('')}
          </select>
          <div class="hint">Nhóm chưa gắn cơ sở thì <b>quản lý cơ sở không nhìn thấy</b>, và
            sau lần chuyển năm học tiếp theo thì nhóm kế tiếp của nó cũng vậy.
            Trường nhiều cơ sở hay đặt trùng tên nhóm, nên chọn ngay ở đây là chắc nhất.</div>
        </div>` : ''}
      <div class="field"><label>Phòng học</label><input id="ad-lop-phong" placeholder="Ví dụ: Phòng 203"></div>
      ${this.oChonBac('ad-lop-khoi', '')}
      <div class="field"><label>Cô phụ trách</label>
        <select id="ad-lop-gv"><option value="">— Chưa phân công —</option>
          ${teachers.map(t => `<option value="${UI.esc(t.id)}">${UI.esc(t.title)} ${UI.esc(t.name)}</option>`).join('')}
        </select>
      </div>
      <button class="btn primary block" id="ad-lop-luu">Tạo nhóm</button>
    `, 'Thêm nhóm mới');
    document.getElementById('ad-lop-luu').onclick = async () => {
      const name = document.getElementById('ad-lop-ten').value.trim();
      if (!name) return UI.toast('Vui lòng nhập tên nhóm', 'error');
      try {
        await API.post('/api/admin/classes', {
          name,
          room: document.getElementById('ad-lop-phong').value.trim(),
          grade: document.getElementById('ad-lop-khoi').value,
          teacherId: document.getElementById('ad-lop-gv').value || null,
          campusId: (document.getElementById('ad-lop-coso') || {}).value || '',
        });
        UI.toast('Đã tạo nhóm', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // Sửa thông tin nhóm và phân công cô phụ trách.
  //
  // Đây là màn hình mà nút "Đi phân công cô phụ trách" sau khi chuyển năm
  // học vẫn luôn chỉ tới — trước đây nó dẫn về một danh sách chỉ để đọc, nên cả
  // trường không có cách nào phân công lại cô phụ trách ngoài việc sửa tay dữ liệu.
  //
  // CỐ Ý KHÔNG cho sửa năm học: routes/schoolyear.js dùng cặp (tên nhóm, năm học)
  // để nhận ra nhóm của năm mới đã tồn tại chưa. Sửa tay năm học ở đây sẽ làm lần
  // chuyển năm sau tạo nhóm trùng tên.
  async suaLop(classId) {
    const [d, teachers] = await Promise.all([
      API.get('/api/admin/overview'),
      API.get('/api/admin/teachers'),
    ]);
    const c = (d.classes || []).find(x => x.id === classId);
    if (!c) return UI.toast('Không tìm thấy nhóm này', 'error');

    // Giữ cô phụ trách hiện tại trong danh sách kể cả khi cô đã ngừng hoạt động,
    // nếu không bấm Lưu sẽ vô tình gỡ mất cô phụ trách mà không ai chủ ý.
    const ds = (!c.teacherId || teachers.some(t => t.id === c.teacherId))
      ? teachers
      : [{ id: c.teacherId, title: '', name: c.teacherName || '(giáo viên đã ngừng hoạt động)' }, ...teachers];
    // Các cô đang phụ trách nhóm này, để tích sẵn ô của họ.
    const dangPhuTrach = new Set((c.teachers || []).map(t => t.id));
    // Vai của từng cô ở CHÍNH nhóm này (Đ188, Câu 11). Cô chưa khai thì là chủ
    // nhiệm — đúng cách máy chủ hiểu khi không có dòng nào.
    const vaiHienCo = Object.fromEntries((c.teachers || []).map(t => [t.id, t.nhomCo || 'chu-nhiem']));
    const VAI = this.VAI_CO;

    UI.modal(`
      <div class="field"><label>Tên nhóm</label><input id="ad-sl-ten" value="${UI.esc(c.name)}"></div>
      <div class="field"><label>Phòng học</label><input id="ad-sl-phong" value="${UI.esc(c.room || '')}" placeholder="Ví dụ: Phòng 203"></div>
      <div class="field"><label>Lứa tuổi của nhóm</label>
        <select id="ad-sl-lua">
          <option value="" ${!c.luaTuoi ? 'selected' : ''}>— Chưa khai (tính theo ngày sinh từng bé) —</option>
          <option value="nha-tre" ${c.luaTuoi === 'nha-tre' ? 'selected' : ''}>Nhà trẻ (12–36 tháng)</option>
          <option value="mau-giao" ${c.luaTuoi === 'mau-giao' ? 'selected' : ''}>Mẫu giáo (3–6 tuổi)</option>
        </select>
        <div class="muted small mt-8" style="line-height:1.6">
          <div>
            Khai <b>Mẫu giáo</b> thì mục <b>Nhật ký của bé</b> không hiện ở màn gia đình nữa.
            Dữ liệu đã ghi <b>vẫn còn nguyên</b> — khai lại là hiện lại.
          </div>
          <div class="mt-8">
            Để <b>Chưa khai</b> thì app chạy y như trước: tính theo ngày sinh của từng bé.
          </div>
        </div>
      </div>
      ${this.oChonBac('ad-sl-khoi', this.bacCuaNhom(c.name, c.grade))}
      <div class="field"><label>Cô phụ trách</label>
        <select id="ad-sl-gv">
          <option value="">— Chưa phân công —</option>
          ${ds.map(t => `<option value="${UI.esc(t.id)}" ${t.id === c.teacherId ? 'selected' : ''}>${UI.esc(`${t.title} ${t.name}`.trim())}</option>`).join('')}
        </select>
        <div class="muted small mt-8">Đổi cô phụ trách sẽ thu quyền xem hồ sơ nhóm này của cô cũ ngay lập tức.</div>
      </div>
      <div class="field"><label>Các cô cùng phụ trách nhóm này</label>
        <div id="ad-sl-cac-co" class="card" style="max-height:220px;overflow:auto;padding:8px">
          ${ds.map(t => `
            <div class="list-row" style="padding:6px 4px;align-items:center;gap:8px">
              <label style="cursor:pointer;display:flex;align-items:center;gap:8px;flex:1;min-width:0">
                <input type="checkbox" class="ad-sl-co" value="${UI.esc(t.id)}" ${dangPhuTrach.has(t.id) ? 'checked' : ''}>
                <span class="row-title" style="overflow:hidden;text-overflow:ellipsis">${UI.esc(`${t.title} ${t.name}`.trim())}</span>
              </label>
              <select class="ad-sl-vai" data-co="${UI.esc(t.id)}" style="max-width:190px">
                ${VAI.map(([ma, ten]) => `<option value="${UI.esc(ma)}" ${(vaiHienCo[t.id] || 'chu-nhiem') === ma ? 'selected' : ''}>${UI.esc(ten)}</option>`).join('')}
              </select>
            </div>`).join('')}
        </div>
        <div class="muted small mt-8">
          Nhóm mầm non thường có 2–3 cô cùng phụ trách. Cô được tích ở đây sẽ xem
          được hồ sơ các bé của nhóm; cô chọn ở ô trên là cô phụ trách chính.
          Một cô có thể phụ trách nhiều nhóm — tích thêm ở nhóm khác KHÔNG gỡ cô
          khỏi nhóm này, và chọn cô làm cô phụ trách ở đây KHÔNG đổi vai của cô ở
          nhóm khác.
          <div class="mt-8">
            Ô bên phải là <b>chương trình cô phụ trách ở nhóm này</b>, khác với
            cô phụ trách chính ở ô trên. Gia đình nhắn tin được với
            <b>cô phụ trách nhóm</b> và <b>cô nước ngoài</b>; cô thể chất vẫn lên kế
            hoạch và đánh giá nhưng <b>không nhận tin nhắn của gia đình</b>.
            Một cô có thể phụ trách nhóm này và dạy tiếng Anh ở nhóm khác.
          </div>
        </div>
      </div>
      <button class="btn primary block" id="ad-sl-luu">${UI.icon('check', 18)} Lưu thay đổi</button>
    `, `Sửa ${c.name}`);

    // Ô "Cô phụ trách" và danh sách cô phải nói cùng một chuyện, nếu
    // không quản trị gỡ cô phụ trách mà nhóm vẫn còn cô, rồi không hiểu vì sao thẻ
    // nhắc việc không tắt. Chọn "— Chưa phân công —" nghĩa là nhóm này chưa có
    // ai phụ trách; chọn một cô thì tích sẵn ô của cô ấy.
    const oChinh = document.getElementById('ad-sl-gv');
    oChinh.onchange = () => {
      const cac = [...document.querySelectorAll('.ad-sl-co')];
      if (!oChinh.value) { cac.forEach(o => { o.checked = false; }); return; }
      const o = cac.find(x => x.value === oChinh.value);
      if (o) o.checked = true;
    };

    document.getElementById('ad-sl-luu').onclick = async () => {
      const name = document.getElementById('ad-sl-ten').value.trim();
      if (!name) return UI.toast('Vui lòng nhập tên nhóm', 'error');
      const chinhId = document.getElementById('ad-sl-gv').value || null;
      const teacherIds = [...document.querySelectorAll('.ad-sl-co:checked')].map(o => o.value);
      // Cô phụ trách chính luôn nằm trong danh sách cô của nhóm, kể cả khi quản
      // trị quên tích ô của cô ấy.
      if (chinhId && !teacherIds.includes(chinhId)) teacherIds.unshift(chinhId);
      try {
        await API.put(`/api/admin/classes/${encodeURIComponent(classId)}`, {
          name,
          room: document.getElementById('ad-sl-phong').value.trim(),
          grade: document.getElementById('ad-sl-khoi').value,
        });
        // Ghi danh sách cô ở bước riêng: đường trên là đường CŨ "một cô một lớp",
        // gửi `teacherId` qua đó sẽ gỡ cô khỏi các nhóm khác của cô.
        // Chỉ gửi vai của những cô ĐANG được tích: gửi cả cô không tích thì
        // máy chủ từ chối cả lượt, vì vai chỉ khai được cho cô có trong nhóm.
        const nhom = {};
        for (const o of document.querySelectorAll('.ad-sl-vai')) {
          const id = o.getAttribute('data-co');
          if (teacherIds.includes(id)) nhom[id] = o.value;
        }
        await API.put(`/api/admin/classes/${encodeURIComponent(classId)}/teachers`, {
          teacherIds, chinhId, nhom,
        });
        // Lứa tuổi đi bằng đường RIÊNG, không ghép vào đường trên: đường trên
        // là đường phân công cô, và trộn hai việc vào một lượt ghi là hỏng một
        // việc thì hỏng cả hai.
        //
        // CHỈ GỌI KHI NGƯỜI DÙNG THẬT SỰ ĐỔI Ô ẤY. Mỗi lượt gọi là một dòng
        // trong Nhật ký hoạt động, và cửa sổ này còn dùng để sửa tên nhóm hay
        // đổi phòng học — gọi mỗi lần lưu là sổ đầy dòng "Gỡ lời khai lứa
        // tuổi" của những lần không ai đụng tới lứa tuổi, tức sổ mất tác dụng
        // đúng lúc cần tra.
        const oLua = document.getElementById('ad-sl-lua');
        if (oLua && oLua.value !== (c.luaTuoi || '')) {
          await API.put(`/api/admin/classes/${encodeURIComponent(classId)}/lua-tuoi`, { lua: oLua.value });
        }
        UI.toast('Đã lưu thay đổi', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // Tên nhóm KHÔNG được truyền qua thuộc tính onclick nữa mà tra lại từ đây —
  // cùng lý do như App.views.accounts.reset: trình duyệt giải mã thực thể HTML
  // trước khi JS phân tích, nên dấu nháy trong tên nhóm thoát ra khỏi chuỗi và
  // chạy được mã. Giữ chữ ký hai tham số để bản giao diện cũ trong bộ nhớ đệm
  // của điện thoại đã cài app vẫn gọi được.
  async xemLop(classId, tenLop) {
    if (!tenLop) {
      const c = (this._lop || []).find(x => x.id === classId);
      tenLop = c ? c.name : 'Nhóm';
    }
    // Nhớ lại để các nút bên trong modal mở lại đúng nhóm này sau khi lưu.
    this._lopDangXem = { classId, tenLop };
    // Lấy cả em đã nghỉ: quản trị bấm nhầm "Cho nghỉ học" thì phải thấy em ở đâu
    // mà nhận lại, chứ không phải mở cơ sở dữ liệu ra sửa tay.
    const students = await API.get(`/api/admin/students?classId=${encodeURIComponent(classId)}&keCaNghi=1`);
    // Giữ lại để nút trên từng dòng chỉ cần truyền MÃ bé qua onclick (bài A7 ở
    // lo-hong-da-va cấm đưa dữ liệu khác vào tham số chuỗi của onclick).
    this._beCuaLop = students;
    const dangHoc = students.filter(s => s.active !== false && s.active !== 0);
    const daNghi = students.filter(s => !(s.active !== false && s.active !== 0));

    // Chỉ mã của bé (do hệ thống sinh) mới được đặt vào tham số của onclick.
    // Họ tên do người nhập gõ nên không bao giờ đi qua đường này — xem ghi chú ở
    // App.views.accounts.reset.
    // Bé bảo lưu (Đ239d2) nằm cùng mục đã nghỉ — máy đối xử y như nhau — nhưng
    // mang nhãn riêng, nút "Đi học lại" và "Thôi bảo lưu, nghỉ hẳn", để văn phòng
    // không nhầm với bé nghỉ hẳn.
    const dong = (s, daNghiHoc) => `
      <div class="list-row"${daNghiHoc ? ' style="opacity:.65"' : ''}>
        <div class="row-main">
          <div class="row-title">${UI.esc(s.name)}${daNghiHoc
    ? ` ${s.baoLuu ? UI.badge('Bảo lưu', 'blue') : UI.badge('Đã nghỉ', 'gray')}` : ''}</div>
          <div class="row-sub">${UI.esc(s.code || 'chưa có mã')} · Phụ huynh: ${UI.esc(s.parents.map(p => p.name).join(', ') || 'chưa có')}</div>
          ${daNghiHoc && s.baoLuu ? `<div class="row-sub">${UI.esc(this.chuBaoLuu(s.baoLuu))}</div>` : ''}
        </div>
        <div class="row-end" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
          ${daNghiHoc
            ? (s.baoLuu
              ? `<button class="btn sm outline" onclick="App.views.admin.diHocLai('${UI.esc(s.id)}')">Đi học lại</button>
                 <button class="btn sm outline" onclick="App.views.admin.thoiBaoLuu('${UI.esc(s.id)}')">Thôi bảo lưu, nghỉ hẳn</button>`
              : `<button class="btn sm outline" onclick="App.views.admin.nhanLaiHocSinh('${UI.esc(s.id)}')">Nhận lại</button>`)
            : `<button class="btn sm outline" onclick="App.views.admin.suaHocSinh('${UI.esc(s.id)}')">Sửa</button>
               <button class="btn sm outline" onclick="App.views.admin.choBaoLuu('${UI.esc(s.id)}')">Bảo lưu</button>
               <button class="btn sm outline" onclick="App.views.admin.choNghiHoc('${UI.esc(s.id)}')">Cho nghỉ</button>`}
        </div>
      </div>`;

    const phanDaNghi = daNghi.length ? `
      <div class="muted small mt-14 mb-8">${daNghi.length} bé đã nghỉ học hoặc đang bảo lưu — dữ liệu vẫn giữ nguyên, tra cứu được</div>
      ${daNghi.map(s => dong(s, true)).join('')}` : '';

    UI.modal(
      `${dangHoc.length || daNghi.length
        ? `<div class="muted small mb-8">${dangHoc.length} bé đang học</div>
           ${dangHoc.map(s => dong(s, false)).join('')}${phanDaNghi}`
        : UI.emptyState('🎒', 'Nhóm chưa có bé nào')}
       <button class="btn primary block mt-8" id="ad-them-be">+ Nhận một bé vào nhóm này</button>`,
      tenLop);

    const nut = document.getElementById('ad-them-be');
    if (nut) nut.onclick = () => this.moNhanBe(classId, tenLop);
  },

  // ---------- Nhận MỘT bé nhập học giữa năm (Đ170) ----------
  //
  // Trước đợt này cách duy nhất để tạo hồ sơ một bé là nhập tệp CSV — mở Excel,
  // gõ đúng tên cột, lưu đúng bảng mã, tải lên, để tạo đúng một dòng. Bé nhập
  // học giữa tháng 10 thì văn phòng sẽ nhờ người khác hoặc để đó, và bé đi học
  // mấy hôm rồi mới có trong app.
  //
  // Máy chủ dùng lại NGUYÊN bộ soát và nguyên thân nhận bé của đường nhập tệp,
  // nên mọi câu báo lỗi ở đây là đúng câu văn phòng đã quen đọc.
  // NHẬP ĐỦ THÔNG TIN NGAY LÚC NHẬN (Đ239d2 — góp ý 16/10, mục 5): các ô của
  // màn Sửa hồ sơ, cộng phụ huynh thứ hai. Văn phòng NHẬP được hết các ô này;
  // SỬA phần nhân thân sau đó vẫn là việc của quản lý cơ sở / ban giám hiệu.
  moNhanBe(classId, tenLop) {
    UI.modal(`
      <div class="muted small mb-8">Nhận vào nhóm <b>${UI.esc(tenLop)}</b></div>
      <div class="field"><label>Họ và tên của bé</label><input id="nb-ten" placeholder="Nguyễn Văn An"></div>
      <div class="field"><label>Ngày sinh</label><input id="nb-ns" type="date"></div>
      <div class="field"><label>Ngày nhập học</label><input id="nb-nhap-hoc" type="date" value="${UI.esc(UI.todayStr())}">
        <div class="hint">Gia đình chỉ thấy thông báo và khảo sát của trường từ ngày này (khảo sát còn hạn vẫn thấy).</div></div>
      <div class="field"><label>Giới tính</label>
        <select id="nb-gt"><option value="">—</option><option value="Nam">Nam</option><option value="Nữ">Nữ</option></select></div>
      <div class="field"><label>Mã của bé</label>
        <input id="nb-ma" placeholder="Để trống nếu trường không dùng mã"></div>
      <div class="field"><label>Địa chỉ</label><input id="nb-dc"></div>
      <div class="field"><label>Dân tộc</label><input id="nb-dt" placeholder="Ví dụ: Kinh"></div>
      <div class="field"><label>Số định danh cá nhân</label>
        <input id="nb-ddcn" placeholder="12 chữ số trên giấy khai sinh / CCCD của bé"></div>
      <div class="field"><label>Tiền sử bệnh / dị ứng / lưu ý đặc biệt</label>
        <textarea id="nb-tsb" rows="2" placeholder="Ví dụ: dị ứng tôm cua; hen nhẹ khi trở trời"></textarea></div>
      <div class="field"><label>Liên hệ khẩn cấp (ngoài bố mẹ)</label>
        <div id="nb-lhkc">
          <div class="lhkc-dong" style="display:flex;gap:6px;margin-bottom:6px">
            <input class="lhkc-ten" placeholder="Họ tên" style="flex:2">
            <input class="lhkc-qh" placeholder="Quan hệ" style="flex:1">
            <input class="lhkc-dt" placeholder="Điện thoại" style="flex:1.4">
          </div>
        </div>
        <button class="btn sm outline" onclick="App.views.admin.themDongLienHe('nb-lhkc')">+ Thêm người</button></div>
      <div class="card-title mt-14">Phụ huynh thứ nhất</div>
      <div class="field"><label>Họ tên phụ huynh</label><input id="nb-ph" placeholder="Nguyễn Thị Bình"></div>
      <div class="field"><label>Điện thoại phụ huynh</label><input id="nb-sdt" placeholder="09xxxxxxxx">
        <div class="muted small mt-8">Nhà đã có con học ở trường thì dùng lại đúng số này —
          máy nối bé mới vào đúng tài khoản cũ, gia đình không phải nhớ hai mật khẩu.</div></div>
      <div class="grid-2">
        <div class="field"><label>Quan hệ với bé</label><input id="nb-qh" list="nb-qh-goi" placeholder="Mẹ"></div>
        <div class="field"><label>Email</label><input id="nb-email" type="email" placeholder="Không bắt buộc"></div>
      </div>
      <datalist id="nb-qh-goi">${this.QUAN_HE_GOI.map(x => `<option value="${UI.esc(x)}"></option>`).join('')}</datalist>
      <div class="card-title mt-14">Phụ huynh thứ hai <span class="muted small">(không bắt buộc)</span></div>
      <div class="field"><label>Họ tên</label><input id="nb-ph2" placeholder="Trần Văn Cường"></div>
      <div class="grid-2">
        <div class="field"><label>Điện thoại</label><input id="nb-sdt2" placeholder="09xxxxxxxx"></div>
        <div class="field"><label>Quan hệ với bé</label><input id="nb-qh2" list="nb-qh-goi" placeholder="Bố"></div>
      </div>
      <div class="muted small mb-8">Phụ huynh thứ hai luôn nhận một tài khoản mới, riêng của người đó.</div>
      <button class="btn primary block" id="nb-luu">Nhận bé vào nhóm</button>
    `, 'Nhận một bé vào trường');

    // CHỤP BIỂU MẪU MỘT LẦN, LÚC BẤM — ĐỪNG ĐỌC LẠI Ô NHẬP Ở LƯỢT GỬI THỨ HAI.
    //
    // Lượt gửi lại sau khi cô bấm "Vẫn nhận bé này?" chạy trên một màn hình có
    // thể đã đổi: `UI.modal()` gọi `closeModal()` ở dòng đầu, nên chỉ cần một
    // lượt mở phiếu chen vào là các ô `nb-*` đã rời khỏi trang. Đọc một ô không
    // còn nữa thì `.value` nổ, và màn hình của văn phòng hiện nguyên một câu
    // tiếng Anh của máy — thứ CLAUDE.md cấm để lọt ra màn hình.
    let banChup = null;
    const chupBieuMau = () => ({
      hoTen: document.getElementById('nb-ten').value,
      // GỬI MÃ NHÓM, không chỉ gửi tên. Ba cơ sở đặt trùng tên nhóm là chuyện
      // thường ("Chồi 2" ở cả ba cơ sở), và khi ấy máy chủ tra theo tên sẽ
      // không đoán được — nó từ chối, đúng như thiết kế của đường nhập tệp.
      // Nhưng ở đây màn hình ĐANG ĐỨNG TRONG nhóm ấy và biết chắc mã của nó,
      // nên vứt mã đi rồi bắt máy chủ đoán lại là tự gây ra một lượt từ chối.
      classId,
      tenLop,
      ngaySinh: document.getElementById('nb-ns').value,
      ngayNhapHoc: document.getElementById('nb-nhap-hoc').value,
      gioiTinh: document.getElementById('nb-gt').value,
      ma: document.getElementById('nb-ma').value,
      phHoTen: document.getElementById('nb-ph').value,
      phSdt: document.getElementById('nb-sdt').value,
      phQuanHe: document.getElementById('nb-qh').value,
      phEmail: document.getElementById('nb-email').value,
      diaChi: document.getElementById('nb-dc').value,
      danToc: document.getElementById('nb-dt').value,
      soDinhDanh: document.getElementById('nb-ddcn').value,
      tienSuBenh: document.getElementById('nb-tsb').value,
      lienHeKhanCap: [...document.querySelectorAll('#nb-lhkc .lhkc-dong')].map(d => ({
        hoTen: d.querySelector('.lhkc-ten').value.trim(),
        quanHe: d.querySelector('.lhkc-qh').value.trim(),
        dienThoai: d.querySelector('.lhkc-dt').value.trim(),
      })),
      phuHuynh2: {
        name: document.getElementById('nb-ph2').value,
        phone: document.getElementById('nb-sdt2').value,
        quanHe: document.getElementById('nb-qh2').value,
      },
    });

    const gui = async (xacNhanTrung) => {
      const than = { ...banChup, xacNhanTrung };
      const d = await API.post('/api/admin/students', than);
      UI.closeModal();
      // PHIẾU TÀI KHOẢN HIỆN MỘT LẦN, y như đường nhập tệp. Tạo hồ sơ bé mà gia
      // đình không vào được app thì mới xong một nửa việc — và mật khẩu này
      // không xem lại được, nên phải nói rõ điều đó ngay trên phiếu.
      // TÊN VÀ SỐ CỦA NHÀ ĐƯỢC NỐI VÀO PHẢI HIỆN RA TRÊN PHIẾU.
      //
      // Máy gộp phụ huynh theo số điện thoại, nên gõ nhầm một chữ số là nối bé
      // vào tài khoản của nhà NGƯỜI KHÁC — nhà ấy mở app lên là thấy ảnh, ghi
      // chép hằng ngày và hồ sơ sức khoẻ của một đứa trẻ không phải con mình.
      // Phiếu bản đầu chỉ in tên đăng nhập và mật khẩu, tức giấu đi đúng thứ
      // duy nhất lộ ra sự nhầm ấy ngay tại bàn tiếp đón.
      const tk = d.taiKhoan;
      const tk2 = d.taiKhoanPhuHuynh2;
      UI.modal(`
        <div class="card"><div class="card-title">Đã nhận ${UI.esc(d.name)} vào nhóm ${UI.esc(tenLop)}</div>
          ${(d.canhBao || []).map(c => `<div class="small mt-8" data-canh-bao style="color:var(--warning)">⚠ ${UI.esc(c)}</div>`).join('')}</div>
        ${tk ? `
          <div class="card">
            <div class="card-title">Tài khoản của gia đình</div>
            ${this.dongSoNgay('Phụ huynh', tk.phuHuynh || '—')}
            ${tk.phuHuynhSdt ? this.dongSoNgay('Điện thoại', tk.phuHuynhSdt) : ''}
            ${this.dongSoNgay('Tên đăng nhập', tk.username)}
            ${tk.daCoTaiKhoan
    ? `<div class="muted small mt-8">Nhà này <b>đã có tài khoản</b> ở trường từ trước, nên
                 không có mật khẩu mới. Bé vừa nhận được nối thẳng vào tài khoản đó —
                 xin đối chiếu tên và số điện thoại ở trên với gia đình trước khi rời bàn.</div>`
    : `${this.dongSoNgay('Mật khẩu', tk.matKhau)}
               <div class="muted small mt-8">Mật khẩu chỉ hiện đúng lần này. Xin chép ra giấy
                 đưa gia đình; lần đăng nhập đầu app sẽ bắt đổi mật khẩu.</div>`}
          </div>` : ''}
        ${tk2 ? `
          <div class="card" id="nb-tk2">
            <div class="card-title">Tài khoản của phụ huynh thứ hai</div>
            ${this.dongSoNgay('Phụ huynh', `${tk2.phuHuynh}${tk2.quanHe ? ` (${tk2.quanHe})` : ''}`)}
            ${this.dongSoNgay('Điện thoại', tk2.phuHuynhSdt)}
            ${this.dongSoNgay('Tên đăng nhập', tk2.username)}
            ${this.dongSoNgay('Mật khẩu', tk2.matKhau)}
            <div class="muted small mt-8">Mật khẩu chỉ hiện đúng lần này; lần đăng nhập đầu app sẽ bắt đổi.</div>
          </div>` : ''}
        <button class="btn primary block mt-8" id="nb-xong">Xong</button>
      `, 'Đã nhận bé', { giuKhiBamNen: true });
      // KHÔNG vẽ lại danh sách nhóm khi phiếu đang mở. `UI.modal()` gọi
      // `closeModal()` ngay dòng đầu, nên một lượt vẽ lại là ĐÓNG MẤT phiếu —
      // và mật khẩu ấy không xem lại được, tức gia đình không đăng nhập được
      // nữa. Chờ cô bấm Xong rồi mới làm mới.
      const xong = document.getElementById('nb-xong');
      if (xong) xong.onclick = async () => { UI.closeModal(); await this.lamMoiLop(); };
    };

    const nutNhan = document.getElementById('nb-luu');
    const chuNhan = nutNhan.textContent;
    nutNhan.onclick = async () => {
      // KHOÁ NGAY TỪ CÚ BẤM ĐẦU.
      //
      // 4G ở phòng tiếp đón chậm; nút không nhúc nhích thì bấm lần hai là phản
      // xạ bình thường. Và lượt thứ hai chắc chắn gặp 409 do chính bé vừa tạo
      // ở lượt một, tức dẫn thẳng vào câu hỏi lại trên một biểu mẫu có thể đã
      // đóng. Khoá nút bịt cả hai chuyện đó bằng một dòng.
      if (nutNhan.disabled) return;
      nutNhan.disabled = true;
      nutNhan.textContent = 'Đang nhận…';
      const moLaiNut = () => { nutNhan.disabled = false; nutNhan.textContent = chuNhan; };
      banChup = chupBieuMau();
      try {
        await gui(false);
      } catch (err) {
        // 409 = "có vẻ bé này đã có" — cảnh báo, không phải lỗi. Hỏi lại một câu
        // rồi cho nhận, y như đường nhập tệp cho phép "nhập cả dòng trùng".
        //
        // BẮT THEO MÃ LỖI, KHÔNG BẮT THEO CHỮ. Bản đầu dò chuỗi "đã có", mà câu
        // 400 của mã bé trùng — *mã của bé "A1" đã có trong hệ thống* — cũng
        // mang đúng chữ ấy. Người dùng bấm Đồng ý, máy gửi lại y nguyên, máy chủ
        // từ chối y nguyên: một cái vòng không có lối ra, và câu hỏi thì gợi ý
        // rằng bấm Đồng ý sẽ xong việc. `err.status` do `API` gắn thêm; câu chữ
        // giữ lại làm lưới đỡ cho máy còn giữ bản `api.js` đời cũ trong bộ nhớ.
        const hoiLaiDuoc = err.status === 409 || /^Có vẻ bé này/.test(err.message || '');
        if (hoiLaiDuoc && confirm(`${err.message}

Vẫn nhận bé này?`)) {
          try {
            await gui(true);
          } catch (e2) { UI.toast(e2.message, 'error'); moLaiNut(); }
        } else {
          UI.toast(err.message, 'error');
          // MỞ LẠI NÚT KHI KHÔNG NHẬN ĐƯỢC — gõ thiếu một ô rồi điền nốt thì
          // phải bấm được lần nữa. Khoá vĩnh viễn là bắt cô đóng hộp thoại và
          // gõ lại từ đầu, tức biến một lỗi nhỏ thành mất trắng phần đã gõ.
          moLaiNut();
        }
      }
    };
  },

  // Thêm một dòng liên hệ khẩn cấp vào hộp thoại đang mở — phiếu Sửa hồ sơ
  // hoặc (truyền mã khung) phiếu Nhận bé.
  themDongLienHe(maKhung = 'ad-hs-lhkc') {
    const hop = document.getElementById(maKhung);
    if (!hop) return;
    const d = document.createElement('div');
    d.className = 'lhkc-dong';
    d.style.cssText = 'display:flex;gap:6px;margin-bottom:6px';
    d.innerHTML = '<input class="lhkc-ten" placeholder="Họ tên" style="flex:2">'
      + '<input class="lhkc-qh" placeholder="Quan hệ" style="flex:1">'
      + '<input class="lhkc-dt" placeholder="Điện thoại" style="flex:1.4">';
    hop.appendChild(d);
  },

  async suaHocSinh(studentId) {
    const l = this._lopDangXem || {};
    const [students, d, cdAnh] = await Promise.all([
      API.get(`/api/admin/students?classId=${encodeURIComponent(l.classId || '')}&keCaNghi=1`),
      API.get('/api/admin/overview'),
      // Đ264e: trường có cho gia đình xin rút chia sẻ ảnh không. Đọc hỏng thì
      // coi như KHÔNG — mục ② chỉ hiện chữ, không gửi đi, phần còn lại vẫn lưu.
      API.get('/api/admin/chia-se-anh').catch(() => null),
    ]);
    const choRutAnh = !!(cdAnh && cdAnh.choRutChiaSeAnh);
    const s = students.find(x => x.id === studentId);
    if (!s) return UI.toast('Không tìm thấy bé này', 'error');
    const lop = d.classes || [];

    UI.modal(`
      <div class="field"><label>Họ và tên</label><input id="ad-hs-ten" value="${UI.esc(s.name)}"></div>
      <div class="field"><label>Mã của bé</label><input id="ad-hs-ma" value="${UI.esc(s.code || '')}" placeholder="Để trống nếu trường không dùng mã">
        <div class="hint">Mỗi bé một mã riêng. Trùng mã sẽ báo lỗi khi lưu.</div>
      </div>
      <div class="field"><label>Ngày sinh</label><input id="ad-hs-ns" type="date" value="${UI.esc(s.dob || '')}"></div>
      <div class="field"><label>Ngày nhập học</label><input id="ad-hs-nhap-hoc" type="date" value="${UI.esc(s.ngayNhapHoc || '')}">
        <div class="hint">Gia đình chỉ thấy thông báo và khảo sát của trường từ ngày này (khảo sát còn hạn vẫn thấy).
        Để trống: tính từ ngày tạo tài khoản phụ huynh.</div></div>
      <div class="field"><label>Giới tính</label>
        <select id="ad-hs-gt">
          <option value="">— Chưa ghi —</option>
          <option value="Nam" ${s.gender === 'Nam' ? 'selected' : ''}>Nam</option>
          <option value="Nữ" ${s.gender === 'Nữ' ? 'selected' : ''}>Nữ</option>
          ${s.gender && !['Nam', 'Nữ'].includes(s.gender)
    ? `<option value="${UI.esc(s.gender)}" selected>${UI.esc(s.gender)} (như đã lưu)</option>` : ''}
        </select>
      </div>
      <div class="field"><label>Địa chỉ</label><input id="ad-hs-dc" value="${UI.esc(s.address || '')}"></div>
      <div class="field"><label>Dân tộc</label>
        <input id="ad-hs-dt" value="${UI.esc(s.ethnicity || '')}" placeholder="Ví dụ: Kinh">
        <div class="hint">Mẫu sổ của Phòng có cột này. Gia đình chưa khai thì cứ để trống,
        không cần điền cho đủ ô.</div>
      </div>
      <div class="field"><label>Số định danh cá nhân</label>
        <input id="ad-hs-ddcn" value="${UI.esc(s.soDinhDanh || '')}" placeholder="12 chữ số trên giấy khai sinh / CCCD của bé">
        <div class="hint">Chỉ nhà trường thấy ô này. Cô không cần số định danh để làm việc nên màn hình của cô không hiện.</div>
      </div>
      <div class="field"><label>Tiền sử bệnh / lưu ý đặc biệt</label>
        <textarea id="ad-hs-tsb" rows="2" placeholder="Ví dụ: dị ứng tôm cua; hen nhẹ khi trở trời; đang uống thuốc theo toa tới 30/9">${UI.esc(s.tienSuBenh || '')}</textarea>
        <div class="hint">Cô đọc ô này trước khi nhận bé mỗi sáng. Ghi cả thứ không phải dị ứng: hen, co giật do sốt, thuốc đang dùng.</div>
      </div>
      <div class="field"><label>Liên hệ khẩn cấp (ngoài bố mẹ)</label>
        <div id="ad-hs-lhkc">
          ${(s.lienHeKhanCap && s.lienHeKhanCap.length ? s.lienHeKhanCap : [{}]).map((x, i) => `
            <div class="lhkc-dong" data-ghi-chu="${UI.esc(x.ghiChu || '')}" style="display:flex;gap:6px;margin-bottom:6px">
              <input class="lhkc-ten" value="${UI.esc(x.hoTen || '')}" placeholder="Họ tên" style="flex:2">
              <input class="lhkc-qh" value="${UI.esc(x.quanHe || '')}" placeholder="Quan hệ" style="flex:1">
              <input class="lhkc-dt" value="${UI.esc(x.dienThoai || '')}" placeholder="Điện thoại" style="flex:1.4">
            </div>`).join('')}
        </div>
        <button class="btn sm outline" onclick="App.views.admin.themDongLienHe()">+ Thêm người</button>
        <div class="hint">Nhà trường gọi những số này khi không liên lạc được với bố mẹ. Bỏ trống họ tên là dòng đó không được lưu.</div>
        <div id="ad-hs-lhdx"></div>
      </div>
      <div class="field"><label>Phụ huynh của bé</label>
        <div id="ad-hs-ph">${(s.parents || []).map(p => `
          <div class="small" style="margin-bottom:4px">${UI.esc(p.name)}${p.quanHe ? ` · ${UI.esc(p.quanHe)}` : ''}${
    p.phone ? ` · ${UI.esc(p.phone)}` : ''} · tên đăng nhập <b>${UI.esc(p.username)}</b></div>`).join('')
    || '<div class="muted small">Bé này chưa gắn tài khoản phụ huynh nào.</div>'}</div>
        <button class="btn sm outline" id="ad-hs-them-ph">+ Thêm phụ huynh</button>
        <div class="hint">Thêm phụ huynh mở một phiếu riêng — lưu thay đổi ở phiếu này trước nếu có.</div>
      </div>
      <div class="field"><label>Số CCCD của bố / mẹ</label>
        ${(s.parents || []).length ? `<div id="ad-hs-cccd">
          ${(s.parents || []).map(p => `
            <div class="cccd-dong" style="display:flex;gap:6px;align-items:center;margin-bottom:6px"
                 data-uid="${UI.esc(p.id)}">
              <span class="small" style="flex:1;min-width:0">${UI.esc(p.name)}</span>
              <input class="cccd-so" value="${UI.esc(p.soCccd || '')}" placeholder="12 chữ số" style="flex:1.2">
            </div>`).join('')}
        </div>` : '<div class="muted small">Bé này chưa gắn tài khoản phụ huynh nào.</div>'}
        <div class="hint">Văn phòng dùng để đối chiếu khi ký hợp đồng và khi giao bé cho người tới đón.
        Số này là <b>của một người</b>, không phải của một bé: nhà có hai con thì sửa ở đâu cũng ra cùng một chỗ.
        Cô không thấy ô này, và bố cũng không thấy số của mẹ.</div>
      </div>
      <div class="field"><label>Đồng ý của gia đình (theo giấy nhập học)</label>
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">
          Giấy nhập học đã gồm ba mục này, nên mọi bé mặc định <b>Đồng ý</b>. Gia đình xin rút mục
          nào thì chọn "Gia đình xin rút" ở mục đó. ${choRutAnh
    ? `Mục <b>chia sẻ ảnh</b> quyết định ảnh của bé
          có hiện với các gia đình khác trong nhóm hay không — <b>lọc thật ở máy chủ</b>,
          không phải chỉ ẩn trên màn hình.`
    : 'Riêng mục <b>chia sẻ ảnh</b>: trường đang để mọi gia đình đồng ý chia sẻ ảnh theo giấy nhập học.'}
        </div>
        ${[['dy-hoso', 'hoSoHocTap', '① Trường giữ hồ sơ học tập của con',
          'Gia đình xin rút: dừng hồ sơ học tập của con'],
           ['dy-chiase', 'chiaSeGiaDinh', '② Chia sẻ ảnh và câu chuyện cho gia đình khác trong nhóm',
             'Gia đình xin rút: không chia sẻ ảnh có mặt con cho gia đình khác'],
           ['dy-tt', 'truyenThong', '③ Dùng ảnh cho truyền thông / tuyển sinh',
             'Gia đình xin rút: không dùng ảnh của con cho truyền thông']]
          .map(([id, khoa, nhan, rut]) => {
            // Đ264e: công tắc tắt thì mục ② không có ô chọn — và vì không có
            // ô `.ad-dongy` nên lúc lưu không gửi mục này đi, giá trị đang lưu
            // (kể cả lời rút cũ) giữ nguyên cho ngày trường bật lại.
            if (khoa === 'chiaSeGiaDinh' && !choRutAnh) {
              return `<div style="margin-bottom:8px" id="ad-${UI.esc(id)}-chu">
                <div class="small" style="margin-bottom:4px">${UI.esc(nhan)}</div>
                <div class="small"><b>Đồng ý theo giấy nhập học</b> — trường đang để mọi gia đình đồng ý chia sẻ ảnh theo giấy nhập học.</div>
              </div>`;
            }
            const v = (s.dongY || {})[khoa];
            return `<div style="margin-bottom:8px">
              <div class="small" style="margin-bottom:4px">${UI.esc(nhan)}</div>
              <select id="ad-${UI.esc(id)}" data-khoa="${UI.esc(khoa)}" class="ad-dongy">
                <option value="1" ${v === true ? 'selected' : ''}>Đồng ý (theo giấy nhập học)</option>
                <option value="0" ${v === false ? 'selected' : ''}>${UI.esc(rut)}</option>
                <option value="" ${v === null || v === undefined ? 'selected' : ''}>Chưa trả lời</option>
              </select>
            </div>`;
          }).join('')}
        <div class="grid-2">
          <input id="ad-dy-nguoiky" value="${UI.esc((s.dongY || {}).nguoiKy || '')}" placeholder="Người ký giấy">
          <input id="ad-dy-ngayky" type="date" value="${UI.esc((s.dongY || {}).ngayKy || '')}">
        </div>
        <div class="hint">Gia đình rút lại lúc nào cũng được, và có hiệu lực ngay${choRutAnh
    ? `: chọn "Gia đình xin rút"
        ở mục chia sẻ ảnh là ảnh có mặt bé thôi hiện với nhà khác, và cô của nhóm sẽ được hỏi
        "Trong ảnh có bé khác không?" mỗi lần kể kèm ảnh` : ''}. Riêng mục <b>hồ sơ học tập</b>: gia đình
        xin rút thì trường ngưng ghi quan sát, kế hoạch và báo cáo mới cho bé — phần đã ghi vẫn giữ
        nguyên, và nhật ký ngày vẫn chạy như thường.</div>
      </div>
      <div class="field"><label>Nhóm</label>
        <select id="ad-hs-lop">
          <option value="">— Chưa xếp nhóm —</option>
          ${lop.map(c => `<option value="${UI.esc(c.id)}" ${c.id === s.classId ? 'selected' : ''}>${UI.esc(this.tenNhomKemCoSo(c))}</option>`).join('')}
        </select>
        <div class="hint">Chuyển nhóm sẽ đổi luôn cô phụ trách được xem hồ sơ của bé.</div>
      </div>
      <button class="btn primary block" id="ad-hs-luu">${UI.icon('check', 18)} Lưu thay đổi</button>
    `, `Sửa hồ sơ ${s.name}`);

    const nutThemPh = document.getElementById('ad-hs-them-ph');
    if (nutThemPh) nutThemPh.onclick = () => this.moThemPhuHuynh(s);
    this.veDeXuatTrongPhieu(studentId);

    document.getElementById('ad-hs-luu').onclick = async () => {
      const name = document.getElementById('ad-hs-ten').value.trim();
      if (!name) return UI.toast('Vui lòng nhập họ tên của bé', 'error');
      try {
        await API.put(`/api/admin/students/${encodeURIComponent(studentId)}`, {
          name,
          code: document.getElementById('ad-hs-ma').value.trim(),
          dob: document.getElementById('ad-hs-ns').value,
          gender: document.getElementById('ad-hs-gt').value,
          address: document.getElementById('ad-hs-dc').value.trim(),
          ethnicity: document.getElementById('ad-hs-dt').value.trim(),
          // Không gửi nhóm máu (góp ý 20/10, C1): ô đã bỏ khỏi màn, máy chủ
          // giữ nguyên giá trị đã có khi gói không mang trường này.
          soDinhDanh: document.getElementById('ad-hs-ddcn').value.trim(),
          tienSuBenh: document.getElementById('ad-hs-tsb').value.trim(),
          // Ghi chú của từng người (vd "chỉ đón khi bố mẹ báo trước") không có
          // ô sửa trên phiếu nhưng phải đi theo dòng: datLienHeKhanCap ghi đè cả
          // danh sách, gửi thiếu là xoá trắng ghi chú mỗi lần lưu phiếu.
          lienHeKhanCap: [...document.querySelectorAll('#ad-hs-lhkc .lhkc-dong')].map(d => ({
            hoTen: d.querySelector('.lhkc-ten').value.trim(),
            quanHe: d.querySelector('.lhkc-qh').value.trim(),
            dienThoai: d.querySelector('.lhkc-dt').value.trim(),
            ghiChu: d.dataset.ghiChu || '',
          })),
          classId: document.getElementById('ad-hs-lop').value || null,
        });

        // Giấy đồng ý đi đường riêng: nó là căn cứ pháp lý, có nhật ký riêng,
        // và ba mục của nó có BA giá trị chứ không phải bật/tắt.
        const dy = {};
        for (const o of document.querySelectorAll('.ad-dongy')) {
          dy[o.dataset.khoa] = o.value === '' ? null : o.value === '1';
        }
        dy.nguoiKy = document.getElementById('ad-dy-nguoiky').value.trim();
        dy.ngayKy = document.getElementById('ad-dy-ngayky').value;
        await API.put(`/api/admin/students/${encodeURIComponent(studentId)}/dong-y`, dy);

        // Ngày nhập học đi đường riêng (văn phòng cơ sở ghi được); chỉ gửi khi đổi.
        const nhapHoc = document.getElementById('ad-hs-nhap-hoc').value;
        if (nhapHoc !== (s.ngayNhapHoc || '')) {
          await API.put(`/api/admin/students/${encodeURIComponent(studentId)}/nhap-hoc`, { ngayNhapHoc: nhapHoc });
        }

        // Số CCCD đi đường RIÊNG vì nó thuộc về người lớn, không thuộc về bé.
        // Chỉ gửi những ô người dùng thật sự sửa: gửi hết là mỗi lần lưu hồ sơ
        // bé lại ghi đè lên bản ghi của một người có thể đang được sửa ở màn
        // hình khác, cho bé thứ hai của cùng nhà.
        for (const d of document.querySelectorAll('#ad-hs-cccd .cccd-dong')) {
          const uid = d.dataset.uid;
          const moi = d.querySelector('.cccd-so').value.trim();
          const cu = ((s.parents || []).find(p => p.id === uid) || {}).soCccd || '';
          if (moi === cu) continue;
          await API.put(`/api/admin/parents/${encodeURIComponent(uid)}/cccd`, { soCccd: moi });
        }

        UI.toast('Đã lưu hồ sơ của bé', 'success');
        App.route();
        await this.lamMoiLop();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // "Cho nghỉ học" chỉ đánh dấu ngừng theo học. Không xóa gì cả: điểm danh, nhật
  // ký ngày, album, hành trình học tập và hồ sơ sức khoẻ của bé vẫn còn để tra
  // cứu và bàn giao.
  //
  // KHÔNG hứa giữ "học bạ": mầm non không có học bạ, và app 2 đã tắt phân hệ Báo
  // cáo — tức là app đang hứa giữ một thứ nó không còn tạo ra.
  choNghiHoc(studentId) {
    UI.modal(`
      <p style="line-height:1.6">Đánh dấu bé này <b>đã nghỉ học</b>?</p>
      <p class="muted small" style="line-height:1.6">
        Bé sẽ không còn trong danh sách điểm danh và phụ huynh không nhận thông báo
        của nhóm nữa. <b>Toàn bộ dữ liệu cũ vẫn được giữ nguyên</b> — điểm danh,
        nhật ký ngày, album, hành trình học tập, hồ sơ sức khoẻ đều tra cứu được.
        Nhận lại bất cứ lúc nào bằng nút "Nhận lại" ngay dưới danh sách nhóm.
      </p>
      <button class="btn primary block mt-14" id="ad-nghi-ok">Xác nhận cho nghỉ học</button>
      <button class="btn outline block mt-8" onclick="App.views.admin.lamMoiLop()">Quay lại</button>
    `, 'Xác nhận');

    document.getElementById('ad-nghi-ok').onclick = async () => {
      try {
        await API.del(`/api/admin/students/${encodeURIComponent(studentId)}`);
        UI.toast('Đã đánh dấu nghỉ học', 'success');
        App.route();
        await this.lamMoiLop();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  async nhanLaiHocSinh(studentId, loiBao = 'Đã nhận lại bé') {
    try {
      await API.put(`/api/admin/students/${encodeURIComponent(studentId)}`, { active: true });
      UI.toast(loiBao, 'success');
      App.route();
      await this.lamMoiLop();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  // ---------- Nghỉ học bảo lưu (Đ239d2 — góp ý 16/10, mục 5) ----------
  //
  // Máy chủ cho bé nghỉ y như "Cho nghỉ"; chỉ ghi thêm là nghỉ TẠM. Đi học lại
  // là đúng đường "Nhận lại" — một chạm.
  diHocLai(studentId) {
    return this.nhanLaiHocSinh(studentId, 'Bé đã đi học lại');
  },

  // Gia đình báo bé không quay lại: bỏ nhãn bảo lưu, bé vẫn nghỉ, tính là nghỉ
  // từ ngày bắt đầu bảo lưu (máy chủ lùi ngày nghỉ khi bảo lưu ghi lùi ngày).
  // Ngày bắt đầu bảo lưu tra từ danh sách nhóm vừa vẽ (`_beCuaLop`), không đi
  // qua onclick — chỉ MÃ bé được phép nằm trong tham số onclick (bài A7).
  thoiBaoLuu(studentId) {
    const be = (this._beCuaLop || []).find(x => x.id === studentId);
    const tuNgay = (be && be.baoLuu && be.baoLuu.tuNgay) || '';
    UI.modal(`
      <p style="line-height:1.6">Bé sẽ không quay lại? Bé chuyển từ <b>bảo lưu</b> sang <b>đã nghỉ học</b>.</p>
      <p class="muted small" style="line-height:1.6">
        Bé tính là nghỉ từ ngày bắt đầu bảo lưu${tuNgay ? ` <b>${UI.esc(UI.fmtDate(tuNgay, { weekday: false }))}</b>` : ''}.
        <b>Toàn bộ dữ liệu cũ vẫn được giữ nguyên</b>.
        Sau này bé quay lại thì vẫn bấm "Nhận lại" ở danh sách nhóm.
      </p>
      <button class="btn primary block mt-14" id="ad-thoi-bl-ok">Xác nhận nghỉ hẳn</button>
      <button class="btn outline block mt-8" onclick="App.views.admin.lamMoiLop()">Quay lại</button>
    `, 'Thôi bảo lưu');

    const nut = document.getElementById('ad-thoi-bl-ok');
    nut.onclick = async () => {
      if (nut.disabled) return;
      nut.disabled = true;
      try {
        await API.post(`/api/admin/students/${encodeURIComponent(studentId)}/thoi-bao-luu`, {});
        UI.toast('Bé đã chuyển sang nghỉ học', 'success');
        App.route();
        await this.lamMoiLop();
      } catch (err) {
        UI.toast(err.message, 'error');
        nut.disabled = false;
      }
    };
  },

  chuBaoLuu(bl) {
    const thang = /^(\d{4})-(\d{2})$/.exec(bl.duKienQuayLai || '');
    return `Bảo lưu · từ ${UI.fmtDate(bl.tuNgay, { weekday: false })}`
      + (thang ? ` · dự kiến quay lại ${thang[2]}/${thang[1]}` : '');
  },

  choBaoLuu(studentId) {
    const homNay = UI.todayStr();
    UI.modal(`
      <p class="muted small" style="line-height:1.6">
        Bé tạm nghỉ rồi sẽ quay lại. Từ lúc lưu, bé <b>không còn trong danh sách điểm danh</b>
        và phụ huynh không nhận thông báo của nhóm — y như "Cho nghỉ". <b>Toàn bộ dữ liệu cũ
        vẫn được giữ nguyên.</b> Bé quay lại thì bấm <b>Đi học lại</b> ở danh sách nhóm.
      </p>
      <div class="field"><label>Nghỉ từ ngày</label>
        <input id="ad-bl-tu" type="date" value="${UI.esc(homNay)}" max="${UI.esc(homNay)}"></div>
      <div class="field"><label>Dự kiến quay lại (tháng)</label>
        <input id="ad-bl-den" type="month" min="${UI.esc(homNay.slice(0, 7))}">
        <div class="hint">Không bắt buộc. Gia đình chưa hẹn thì để trống.</div></div>
      <div class="field"><label>Lý do</label>
        <textarea id="ad-bl-ly-do" rows="2" placeholder="Không bắt buộc. Ví dụ: gia đình về quê ba tháng"></textarea>
        <div class="hint">Chỉ nhà trường thấy ô này.</div></div>
      <button class="btn primary block mt-14" id="ad-bl-ok">Xác nhận bảo lưu</button>
      <button class="btn outline block mt-8" onclick="App.views.admin.lamMoiLop()">Quay lại</button>
    `, 'Nghỉ học bảo lưu');

    const nut = document.getElementById('ad-bl-ok');
    nut.onclick = async () => {
      if (nut.disabled) return;
      nut.disabled = true;
      try {
        await API.post(`/api/admin/students/${encodeURIComponent(studentId)}/bao-luu`, {
          tuNgay: document.getElementById('ad-bl-tu').value,
          duKienQuayLai: document.getElementById('ad-bl-den').value,
          lyDo: document.getElementById('ad-bl-ly-do').value,
        });
        UI.toast('Đã ghi bé nghỉ học bảo lưu', 'success');
        App.route();
        await this.lamMoiLop();
      } catch (err) {
        UI.toast(err.message, 'error');
        nut.disabled = false;
      }
    };
  },

  // ---------- Nhập danh sách ----------
  async tabNhapLieu(body) {
    body.innerHTML = `
      <div class="card">
        <div class="card-title">📋 Nhập danh sách bé từ Excel</div>
        <p class="muted small" style="line-height:1.6">
          Xuất danh sách của trường ra tệp CSV rồi tải lên đây. Hệ thống tự tạo nhóm,
          bé và tài khoản phụ huynh. Phụ huynh có nhiều con dùng chung một tài
          khoản nếu trùng số điện thoại.
        </p>
        <a class="btn outline block mt-14" href="/api/admin/import/template" download>⬇ Tải tệp mẫu CSV</a>
      </div>

      <div class="card">
        <div class="field">
          <label>Chọn tệp CSV</label>
          <input type="file" id="ad-file" accept=".csv,text/csv" style="display:none">
          <button class="btn outline block" id="ad-pick">📄 Chọn tệp từ máy</button>
          <div class="hint">Cột cần có: Họ tên, Nhóm, Họ tên phụ huynh. Các cột khác không bắt buộc.</div>
        </div>
        <div id="ad-preview"></div>
      </div>`;

    const input = document.getElementById('ad-file');
    document.getElementById('ad-pick').onclick = () => input.click();
    input.onchange = () => {
      const f = input.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result);
        // Chặn ngay tại chỗ để văn thư biết mà sửa tệp, khỏi phải chờ gửi lên
        // máy chủ. Máy chủ vẫn chặn lần nữa — đây chỉ là báo sớm cho tiện.
        if (this._hongBangMa.test(text)) { this._csv = null; this.baoLoiPhongChu(f.name, text); return; }
        this._csv = text;
        this.xemTruoc();
      };
      reader.readAsText(f, 'utf-8');
      input.value = '';   // để chọn lại đúng tệp đó sau khi sửa vẫn kích hoạt onchange
    };
  },

  // Tệp lưu sai bảng mã: nói rõ hỏng ở đâu và chỉ từng bước cách sửa trong Excel.
  // Cố ý KHÔNG cho nhập tiếp: nhập vào thì tên bé và tên phụ huynh sai
  // hàng loạt, mà app chưa có màn hình nào sửa lại được hàng loạt.
  baoLoiPhongChu(tenTep, text) {
    const dong = String(text).split(/\r?\n/);
    const i = dong.findIndex(d => this._hongBangMa.test(d));
    const viDu = (dong[i] || '').replace(/\u0000/g, '').slice(0, 60);
    document.getElementById('ad-preview').innerHTML = `
      <div class="card mt-14" style="border-left:4px solid var(--danger)">
        <div class="card-title">Tệp bị lỗi phông chữ tiếng Việt</div>
        <p class="small">Tệp <b>${UI.esc(tenTep)}</b> đang lưu theo kiểu chữ cũ nên tên có dấu
        đã biến thành ký tự lạ. Ở dòng ${i + 1} hệ thống đọc được:</p>
        <p class="small"><code>${UI.esc(viDu)}</code></p>
        <p class="small">Nhập tệp này vào thì tên bé và tên phụ huynh sẽ sai, và không
        sửa lại hàng loạt được. Xin sửa tệp trước, chỉ mất khoảng một phút:</p>
        <ol class="small" style="line-height:1.7;padding-left:18px">
          <li>Mở tệp bằng Excel.</li>
          <li>Chọn <b>Tệp</b> (File) → <b>Lưu dưới dạng</b> (Save As).</li>
          <li>Ở ô chọn kiểu tệp, chọn dòng <b>CSV UTF-8 (Comma delimited) (*.csv)</b> —
              nhớ chọn đúng dòng <b>có chữ UTF-8</b>.</li>
          <li>Lưu lại, rồi bấm <b>Chọn tệp từ máy</b> và tải lên lần nữa.</li>
        </ol>
        <p class="small muted">Nếu máy không có dòng "CSV UTF-8", bấm <b>Tải tệp mẫu CSV</b>
        ở trên, chép danh sách vào tệp mẫu đó rồi lưu lại.</p>
      </div>`;
  },

  async xemTruoc() {
    const zone = document.getElementById('ad-preview');
    zone.innerHTML = '<div class="loading">Đang kiểm tra</div>';
    try {
      const r = await API.post('/api/admin/import/preview', { csv: this._csv });
      const loi = r.rows.filter(x => x.loi.length);
      // Máy chủ cũ chưa có trường `canhBao` trên từng dòng — coi như không có.
      const canhBao = r.rows.filter(x => !x.loi.length && (x.canhBao || []).length);
      // Máy chủ cũ chưa có trường `trung` — mặc định 0 để bản giao diện mới vẫn
      // chạy đúng nếu người dùng mở app trước khi máy chủ kịp cập nhật.
      const soTrung = r.trung || 0;
      const dsTrung = r.rows.filter(x => x.trung);
      const soNhap = r.total - r.loi - soTrung;
      this._nhapCaTrung = false;
      zone.innerHTML = `
        <div class="stat-row mt-14">
          <div class="stat-box"><div class="stat-num">${r.total}</div><div class="stat-label">Dòng đọc được</div></div>
          <div class="stat-box"><div class="stat-num" style="color:var(--success)">${soNhap}</div><div class="stat-label">Sẽ nhập</div></div>
          <div class="stat-box"><div class="stat-num" style="color:${r.loi ? 'var(--danger)' : 'var(--muted)'}">${r.loi}</div><div class="stat-label">Có lỗi</div></div>
          <div class="stat-box"><div class="stat-num" style="color:${soTrung ? 'var(--warning)' : 'var(--muted)'}">${soTrung}</div><div class="stat-label">Đã có</div></div>
        </div>
        ${(r.viDu || []).length ? `<div class="card" data-vi-du style="border-left:4px solid var(--info)">
          Đã bỏ qua dòng ví dụ của tệp mẫu (dòng ${UI.esc(r.viDu.join(', '))}) — dòng đó không bao giờ được nhập.</div>` : ''}
        ${(r.lopGanGiong || []).length ? `<div class="card" data-lop-gan-giong style="border-left:4px solid var(--danger)">
          <div class="card-title">Xem lại tên nhóm trước khi nhập</div>
          ${r.lopGanGiong.map(x => `<div class="small mt-8">Sẽ tạo nhóm MỚI <b>'${UI.esc(x.moi)}'</b>
            (giống <b>'${UI.esc(x.giong)}'</b>${x.daCo ? ' đã có' : ' cũng trong tệp này'}?)</div>`).join('')}
          <div class="muted small mt-8" style="line-height:1.6">Nếu là gõ thiếu dấu, xin sửa tên nhóm trong tệp
            cho đúng từng chữ rồi tải lên lại — không thì các bé ấy vào một nhóm riêng.</div></div>` : ''}
        ${r.lopMoi.length ? `<div class="card" style="border-left:4px solid var(--info)">
          Sẽ tạo mới ${r.lopMoi.length} nhóm: <b>${UI.esc(r.lopMoi.join(', '))}</b></div>` : ''}
        ${soTrung ? `
          <div class="card" style="border-left:4px solid var(--warning)">
            <div class="card-title">${soTrung} bé đã có trong hệ thống — sẽ được bỏ qua</div>
            <div class="muted small" style="line-height:1.6">
              Nhận ra theo họ tên, ngày sinh và nhóm. Nhập lại sẽ tạo ra hai hồ sơ
              cho cùng một bé, kèm hai tài khoản phụ huynh khác nhau.
            </div>
            ${dsTrung.slice(0, 15).map(x => `<div class="small mt-8">
              <b>Dòng ${x.line}</b> ${UI.esc(x.hoTen)} — ${UI.esc(x.trung)}</div>`).join('')}
            ${dsTrung.length > 15 ? `<div class="muted small mt-8">…và ${dsTrung.length - 15} bé khác</div>` : ''}
            <label class="mt-14" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">
              <input type="checkbox" id="ad-trung-ok" style="margin-top:3px">
              <span class="small">Trường tôi có những bé trùng cả họ tên, ngày sinh lẫn nhóm —
                cứ nhập cả ${soTrung} bé này.</span>
            </label>
          </div>` : ''}
        ${canhBao.length ? `
          <div class="card" data-canh-bao style="border-left:4px solid var(--warning)">
            <div class="card-title">${canhBao.length} dòng cần xem lại — vẫn sẽ được nhập</div>
            ${canhBao.slice(0, 15).map(x => `<div class="small" style="margin-bottom:6px">
              <b>Dòng ${x.line}</b> ${UI.esc(x.hoTen)} — ${UI.esc(x.canhBao.join('; '))}</div>`).join('')}
            ${canhBao.length > 15 ? `<div class="muted small">…và ${canhBao.length - 15} dòng khác</div>` : ''}
          </div>` : ''}
        ${loi.length ? `
          <div class="card" style="border-left:4px solid var(--danger)">
            <div class="card-title">Các dòng sẽ bị bỏ qua</div>
            ${loi.slice(0, 15).map(x => `<div class="small" style="margin-bottom:6px">
              <b>Dòng ${x.line}</b> ${UI.esc(x.hoTen || '(chưa có tên)')} — ${UI.esc(x.loi.join('; '))}</div>`).join('')}
            ${loi.length > 15 ? `<div class="muted small">…và ${loi.length - 15} dòng khác</div>` : ''}
          </div>` : ''}
        <div class="table-wrap mt-14">
          <table class="simple">
            <thead><tr><th>Bé</th><th>Nhóm</th><th>Phụ huynh</th><th>Tên đăng nhập</th></tr></thead>
            <tbody>${r.rows.filter(x => !x.loi.length && !x.trung).slice(0, 20).map(x => `
              <tr><td>${UI.esc(x.hoTen)}</td><td>${UI.esc(x.tenLop)}</td>
                  <td>${UI.esc(x.phHoTen)}</td><td>${UI.esc(x.username)}</td></tr>`).join('')}</tbody>
          </table>
        </div>
        ${soNhap > 20 ? `<div class="muted small center mt-8">Hiển thị 20 dòng đầu trong ${soNhap} dòng sẽ nhập</div>` : ''}
        <button class="btn primary block mt-14" id="ad-commit" ${soNhap ? '' : 'disabled'}>
          Nhập ${soNhap} bé vào hệ thống
        </button>`;

      const btn = document.getElementById('ad-commit');
      const oTrung = document.getElementById('ad-trung-ok');
      const veLaiNut = () => {
        this._nhapCaTrung = !!(oTrung && oTrung.checked);
        const n = this._nhapCaTrung ? soNhap + soTrung : soNhap;
        btn.disabled = !n;
        btn.textContent = `Nhập ${n} bé vào hệ thống`;
      };
      if (oTrung) oTrung.onchange = veLaiNut;
      if (btn) btn.onclick = () => this.nhapThat(this._nhapCaTrung ? soNhap + soTrung : soNhap);
    } catch (err) {
      zone.innerHTML = `<div class="card" style="border-left:4px solid var(--danger)">${UI.esc(err.message)}</div>`;
    }
  },

  async nhapThat(soLuong) {
    if (!confirm(`Nhập ${soLuong} bé vào hệ thống?\n\nHệ thống sẽ tạo tài khoản phụ huynh kèm mật khẩu ban đầu.`)) return;
    const btn = document.getElementById('ad-commit');
    btn.disabled = true;
    btn.textContent = 'Đang nhập…';
    try {
      const r = await API.post('/api/admin/import/commit', {
        csv: this._csv,
        nhapCaTrung: this._nhapCaTrung === true,
      });
      this.hienPhieu(r);
    } catch (err) {
      UI.toast(err.message, 'error');
      btn.disabled = false;
    }
  },

  // Danh sách tài khoản vừa tạo — nhà trường in ra phát cho phụ huynh.
  //
  // Ô MẬT KHẨU CHỈ ĐƯỢC CHỨA MẬT KHẨU. Đ173 đã vá điều này ở phiếu MỘT bé,
  // nhưng phiếu của đường nhập tệp — đường dùng nhiều hơn hẳn, mấy trăm nhà
  // mỗi đầu năm — vẫn in chuỗi "(đã có tài khoản từ trước)" vào đúng cột Mật
  // khẩu, ngay dưới dòng bảo chép ra giấy phát cho phụ huynh, và chép nguyên
  // chuỗi ấy vào tệp CSV đem đi in. Gia đình gõ nó làm mật khẩu, sai liên tục,
  // và `routes/auth.js` bắt đầu trả lời chậm dần tới 8 giây — văn phòng tin là
  // đã cấp xong tài khoản, gia đình tin là app hỏng.
  //
  // Mọi nhà có con lớn đang học đều rơi vào nhánh gộp này, nên đây không phải
  // trường hợp hiếm mà là trường hợp thường.
  //
  // Kèm luôn cột ĐIỆN THOẠI, cùng lý do đã ghi ở phiếu một bé: máy gộp phụ
  // huynh theo số điện thoại, nên một số gõ nhầm trong tệp CSV nối bé vào tài
  // khoản nhà người khác — và phiếu là chỗ duy nhất chuyện đó lộ ra kịp.
  hienPhieu(r) {
    const rows = r.taiKhoan;
    const daCo = rows.filter(t => t.daCoTaiKhoan);
    UI.modal(`
      <p>Đã nhập <b>${r.imported}</b> bé${r.boQua ? `, bỏ qua ${r.boQua} dòng` : ''}${r.boQuaTrung ? ` (trong đó ${r.boQuaTrung} bé đã có sẵn trong hệ thống)` : ''}${r.boQuaViDu ? `. Dòng ví dụ của tệp mẫu không được nhập` : ''}.</p>
      <p class="muted small">Danh sách tài khoản dưới đây <b>chỉ hiện một lần</b>. Hãy tải về và in
      phát cho phụ huynh. Mật khẩu sẽ được yêu cầu đổi khi đăng nhập lần đầu.</p>
      ${daCo.length ? `<p class="muted small"><b>${daCo.length} nhà</b> trong danh sách
      <b>đã có tài khoản</b> ở trường từ trước (nhà có con lớn đang học) — bé vừa nhập được nối
      thẳng vào tài khoản đó, nên những dòng ấy <b>không có mật khẩu mới</b>. Xin đối chiếu tên
      và số điện thoại trước khi phát phiếu.</p>` : ''}
      <button class="btn primary block mt-14" id="ad-tai">⬇ Tải danh sách tài khoản (CSV)</button>
      <div class="table-wrap mt-14" style="max-height:40vh;overflow-y:auto">
        <table class="simple">
          <thead><tr><th>Bé</th><th>Phụ huynh</th><th>Điện thoại</th><th>Tên đăng nhập</th><th>Mật khẩu</th></tr></thead>
          <tbody>${rows.map(t => `<tr>
            <td>${UI.esc(t.hocSinh)}</td><td>${UI.esc(t.phuHuynh)}</td>
            <td>${UI.esc(t.phuHuynhSdt || '—')}</td>
            <td><code>${UI.esc(t.username)}</code></td>
            <td>${t.daCoTaiKhoan
    ? '<span class="muted small">Nhà đã có tài khoản</span>'
    : `<code>${UI.esc(t.matKhau)}</code>`}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    `, 'Tài khoản đã tạo', { giuKhiBamNen: true });

    document.getElementById('ad-tai').onclick = () => {
      const head = ['Bé', 'Nhóm', 'Phụ huynh', 'Điện thoại', 'Tên đăng nhập', 'Mật khẩu'];
      const esc = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
      const noiDung = '﻿' + [head.join(',')]
        .concat(rows.map(t => [
          t.hocSinh, t.lop, t.phuHuynh, t.phuHuynhSdt || '',
          t.username,
          // Ô MẬT KHẨU CỦA TỆP ĐEM ĐI IN PHẢI TRỐNG KHI KHÔNG CÓ MẬT KHẨU NÀO.
          t.daCoTaiKhoan ? '' : t.matKhau,
        ].map(esc).join(',')))
        .join('\r\n');
      const blob = new Blob([noiDung], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'tai-khoan-phu-huynh.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  },
});
