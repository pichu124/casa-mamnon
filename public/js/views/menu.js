// Phân hệ Thực đơn của bé: xem thực đơn tuần này / tuần sau (T2–T6, cộng
// ngày học bù thứ Bảy / Chủ nhật văn phòng đã khai — Đ263).
//
// NHÀ TRƯỜNG NÓI GÌ VỀ MÀN NÀY
//
// "Giao diện máy tính hơi khó nhìn", và muốn "nhập liệu nhanh nhất có thể".
// Hai câu đó chỉ ra hai chỗ khác nhau:
//
//   • KHÓ NHÌN: 5 ngày xếp dọc thành một cột hẹp dài, phải cuộn mới so được
//     thứ Hai với thứ Sáu — mà so ngang chính là việc người soạn thực đơn làm
//     (tuần này đã có món cá hai lần chưa?). Nay trên màn rộng xếp NGANG,
//     trên điện thoại vẫn một cột như cũ.
//
//   • CHẬM KHI NHẬP: soạn một tuần là mở 5 hộp thoại, mỗi hộp 9 ô, bấm Lưu 5
//     lần. Nay 5 ngày nằm trên cùng một trang, gõ món ngay vào ô, lưu một lần
//     (Đ264c bỏ cả bước bấm "Soạn cả tuần"). Tên bữa và giờ ăn gần như không
//     bao giờ đổi nên GẤP LẠI, mở ra khi cần.
//
// NGƯỜI SOẠN (văn phòng / quản lý / ban giám hiệu) — ĐÚNG BA THẺ (Đ264c, góp ý
// 01/12, phiếu 3):
//   1. "Thực đơn tuần": tuần đang xem đã lấy sẵn món từ thực đơn dự kiến, mỗi
//      ngày ghi rõ đang theo mẫu nào; sửa món ngay trên lưới. Tuần chưa công bố:
//      "Lưu" (không báo ai), "Lưu và hẹn công bố…", "Lưu và công bố ngay". Tuần
//      đã công bố: chỉ "Lưu và gửi điều chỉnh cho phụ huynh", kèm lý do (Đ268).
//   2. "Kho thực đơn mẫu": bấm một mẫu là mở rộng ra lưới 5 ngày để cân đối món,
//      nạp mẫu bằng tệp Excel.
//   3. "Thực đơn dự kiến": chọn tháng, mỗi tuần một mẫu, xem trước cả tháng.
// Trên máy tính (≥ 1100px) lưới hiện đủ 5 ngày một hàng (`.luoi-5`).
// Màn của cô và gia đình chỉ xem. Gia đình chỉ xem MỘT tuần — tuần máy chủ chọn
// (đã công bố), không có nút chuyển tuần (Đ268). Ngày đã điều chỉnh sau công bố
// có một dòng nhỏ "Đã điều chỉnh: …, vì …".
App.views.menu = {
  week: 0, // 0 = tuần này, 1 = tuần sau
  MEAL_EMOJI: { breakfast: '🌅', snack_sang: '🍎', lunch: '🍚', snack: '🍰', milk: '🥛' },
  // Bộ khung khi soạn một ngày mới tinh — NĂM BỮA theo đúng cấu trúc nhà
  // trường chốt 07/09; tên và giờ theo ảnh mẫu 16/10: "Bữa sáng 8h / Bữa phụ
  // sáng 9h30 / Bữa trưa 11h20 / Bữa phụ chiều 14h / Bữa sữa chiều". Ba `type`
  // cũ (breakfast, lunch, snack) giữ nguyên tên vì
  // Nhật ký ngày đọc đúng ba mã đó để ghép "hôm nay con ăn gì" — bữa phụ
  // chiều vẫn là `snack`, nên ô "Bữa xế" của nhật ký vẫn nối đúng bữa.
  // Thực đơn đã soạn giữ nguyên tên và giờ của nó; khung năm bữa chỉ áp cho
  // ngày soạn mới.
  BUA_MAC_DINH: [
    { type: 'breakfast', label: 'Bữa sáng', time: '08:00', items: [] },
    { type: 'snack_sang', label: 'Bữa phụ sáng', time: '09:30', items: [] },
    { type: 'lunch', label: 'Bữa trưa', time: '11:20', items: [] },
    { type: 'snack', label: 'Bữa phụ chiều', time: '14:00', items: [] },
    { type: 'milk', label: 'Bữa sữa chiều', time: '15:30', items: [] },
  ],
  // Ngày đang xem: 1..5 = Thứ Hai..Thứ Sáu, 6 / 7 = Thứ Bảy / Chủ nhật học bù,
  // 'tuan' = cả tuần một lượt.
  // Gia đình và cô mở trên điện thoại: một ngày một màn, bấm T2/T3 như bên
  // Lịch sinh hoạt (nhà trường yêu cầu 07/09). Người soạn luôn thấy cả tuần.
  ngay: null,
  _tuan: null,     // các ngày đang soạn trên lưới (tuần, hay 5 ngày của một mẫu)
  // Người soạn: 'tuan' | 'kho' (kho thực đơn mẫu) | 'dukien' (thực đơn dự kiến theo tháng).
  tab: 'tuan',
  _tuanChon: null, // Thứ Hai của tuần mở từ "Thực đơn dự kiến" (xa hơn Tuần sau)
  _tuanGiaDinh: null, // tuần máy chủ cho gia đình xem lần tải trước
  // Ngày học bù của tuần đang xem, máy chủ trả trong `ngayHocBu` (Đ263): [{ngay, ten}].
  _hocBu: [],
  _hocBuXl: [], // ngày học bù của ba tuần trong ô chọn tuần thẻ Excel (Đ280)

  laQuanTri() { return App.state.user && App.state.user.role === 'admin'; },
  laGiaDinh() { return App.state.user && App.state.user.role === 'parent'; },

  // Cơ sở đang xem. Chỉ có nghĩa với quản trị Cấp 1 — người duy nhất chọn được
  // giữa nhiều cơ sở. Quản lý cơ sở và cô, gia đình đều bị máy chủ neo sẵn vào
  // đúng cơ sở của mình, nên ô chọn không hiện ra cho họ.
  _coSo: '',
  _tenCoSo: '',
  _cacCoSo: [],
  _dungChung: false,

  async render(root, params = []) {
    this._root = root;
    if (this.laQuanTri()) return this.renderQuanTri(root, params);
    this.tab = 'tuan'; this._tuanChon = null;
    if (this.ngay === null) {
      const dw = UI.thuVN();
      // Thứ Bảy / Chủ nhật mở thẳng ngày đó — tuần không học bù thì `load` lùi về Thứ Hai.
      this.ngay = dw === 0 ? 7 : dw;
    }
    if (params[0] === 'tuan') this.moTuTin(params[1]);
    if (params[0] === 'ngay') this.moTuTinNgay(params[1]);
    this._dangSoanTuan = false;
    // Gia đình: một tuần, máy chủ chọn — chỉ ghi tên tuần, không nút chuyển.
    root.innerHTML = `
      ${UI.pageHeader('Thực đơn của bé')}
      ${this.laGiaDinh() ? '<div class="mn-chon-tuan"><b id="mn-ten-tuan"></b></div>' : `<div class="seg" id="menu-seg">
        <button class="${this.week === 0 ? 'active' : ''}" onclick="App.views.menu.setWeek(0)">Tuần này</button>
        <button class="${this.week === 1 ? 'active' : ''}" onclick="App.views.menu.setWeek(1)">Tuần sau</button>
      </div>`}
      ${this.segNgay()}
      <div id="menu-coso"></div>
      <div id="menu-tep"></div>
      <div id="menu-days"></div>`;
    this.ganSegNgay(root);
    await this.load();
  },

  // Người soạn: ba thẻ, mỗi thẻ tự tải dữ liệu của mình (`taiLaiTab`).
  async renderQuanTri(root, params) {
    if (params[0] === 'tuan') this.moTuTin(params[1]);
    if (params[0] === 'ngay') this.moTuTinNgay(params[1]);
    this._dangSoanTuan = false;
    const chon = this._tuanChon;
    const theTuan = this.tab !== 'tuan' ? '' : `
      <div class="seg" id="menu-seg">
        <button class="${!chon && this.week === 0 ? 'active' : ''}" onclick="App.views.menu.setWeek(0)">Tuần này</button>
        <button class="${!chon && this.week === 1 ? 'active' : ''}" onclick="App.views.menu.setWeek(1)">Tuần sau</button>
      </div>
      <div class="mn-chon-tuan">
        <button type="button" class="btn sm outline" id="mn-tuan-lui" aria-label="Tuần trước">‹</button>
        <b id="mn-ten-tuan"></b>
        <button type="button" class="btn sm outline" id="mn-tuan-toi" aria-label="Tuần sau nữa">›</button>
      </div>
      <div id="menu-nhac"></div>
      <div id="mn-nguon"></div>
      <div id="mn-cong-bo"></div>
      <div id="menu-days"></div>
      <div id="mn-lich-su"></div>
      <div id="menu-excel"></div>
      <div id="menu-tep"></div>`;
    root.innerHTML = `${UI.pageHeader('Thực đơn của bé')}${this.segTab()}<div id="menu-coso"></div>
      <div id="menu-${this.tab}">${theTuan}</div>`;
    this.ganSegTab(root);
    this.veCoSo();
    if (this.tab === 'tuan') {
      document.getElementById('mn-tuan-lui').onclick = () => this._from && this.chonTuan(this.congNgay(this._from, -7));
      document.getElementById('mn-tuan-toi').onclick = () => this._from && this.chonTuan(this.congNgay(this._from, 7));
    }
    await this.taiLaiTab();
  },

  ganSegTab(root) {
    for (const b of root.querySelectorAll('#menu-tab-seg [data-tab]')) {
      b.onclick = () => this.doiTab(b.dataset.tab);
    }
  },

  // Đang soạn cả tuần mà chuyển tuần / chuyển bếp là màn hình vẽ lại — mất
  // sạch phần đã gõ, không hỏi một câu. Cờ này bật khi màn soạn dựng lên và
  // tắt khi màn xem quay lại; mọi đường rời màn soạn đi qua một câu hỏi.
  _dangSoanTuan: false,

  boSoanNeuDongY() {
    if (!this._dangSoanTuan) return true;
    const dongY = confirm('Đang soạn dở thực đơn cả tuần — rời đi là mất phần đã gõ chưa lưu.\n\nVẫn rời đi?');
    if (dongY) this._dangSoanTuan = false;
    return dongY;
  },

  async setWeek(w) {
    if (this.week === w && !this._tuanChon) return;
    if (!this.boSoanNeuDongY()) return;
    this.week = w;
    if (this._tuanChon) {
      this._tuanChon = null;
      return this.render(this._root);
    }
    const seg = document.getElementById('menu-seg');
    if (seg) Array.from(seg.children).forEach((btn, i) => btn.classList.toggle('active', i === w));
    await this.load();
  },

  // Dải chọn ngày: T2 … T6, ngày học bù (T7 / CN) nếu tuần có, và "Cả tuần".
  // Gắn sự kiện bằng `data-ngay` sau khi vẽ (xem `ganSegNgay`), không nhét giá
  // trị vào chuỗi onclick.
  segNgay() {
    const bu = this._hocBu.map(h => this.thuSo(h.ngay)).filter(t => t > 5).map(t => [t, t === 6 ? 'T7' : 'CN']);
    const o = [[1, 'T2'], [2, 'T3'], [3, 'T4'], [4, 'T5'], [5, 'T6'], ...bu, ['tuan', 'Cả tuần']];
    return `<div class="seg" id="menu-ngay-seg">
      ${o.map(([v, t]) => `<button type="button" data-ngay="${v}" class="${String(this.ngay) === String(v) ? 'active' : ''}">${t}</button>`).join('')}
    </div>`;
  },

  ganSegNgay(root) {
    for (const b of root.querySelectorAll('#menu-ngay-seg [data-ngay]')) {
      b.onclick = () => this.setNgay(b.dataset.ngay);
    }
  },

  async setNgay(v) {
    const moi = v === 'tuan' ? 'tuan' : Number(v);
    if (String(this.ngay) === String(moi)) return;
    if (!this.boSoanNeuDongY()) return;
    this.ngay = moi;
    const seg = document.getElementById('menu-ngay-seg');
    if (seg) Array.from(seg.children).forEach(btn => {
      btn.classList.toggle('active', String(btn.dataset.ngay) === String(moi));
    });
    await this.load();
  },

  // Thứ Hai = 1 … Chủ nhật = 7.
  thuSo(date) {
    const d = UI.parseDate(date);
    return d.getDay() === 0 ? 7 : d.getDay();
  },

  // Vẽ lại dải chọn ngày sau khi biết tuần có ngày học bù nào.
  veSegNgay() {
    const seg = document.getElementById('menu-ngay-seg');
    if (!seg) return;
    seg.outerHTML = this.segNgay();
    this.ganSegNgay(this._root || document);
  },

  // Những ngày của tuần cần vẽ: một ngày đang chọn, hoặc cả tuần. Ngày đang
  // chọn là T7 / CN mà tuần này không học bù thì lùi về Thứ Hai.
  ngayCanVe(from) {
    const ds = this.ngayTrongTuan(from);
    if (this.ngay === 'tuan') return ds;
    const chon = ds.find(d => this.thuSo(d) === Number(this.ngay));
    if (chon) return [chon];
    this.ngay = 1;
    return [ds[0]];
  },

  async load() {
    if (this.laQuanTri()) return this.taiTuan();
    const zone = document.getElementById('menu-days');
    if (!zone) return;
    this._dangSoanTuan = false;
    zone.innerHTML = '<div class="loading">Đang tải</div>';
    try {
      const data = await API.get(this.duongDanTuan());
      const menus = data.menus || [];
      const today = UI.todayStr();
      this._coSo = data.campusId || '';
      this._tenCoSo = data.tenCoSo || '';
      this._cacCoSo = data.cacCoSo || [];
      this._hocBu = data.ngayHocBu || [];
      this._dieuChinh = data.dieuChinh || {};
      this.veCoSo();
      this.veTep(data.tep || [], data.from, !!data.taiTepDuoc);
      const ten = document.getElementById('mn-ten-tuan');
      if (ten) ten.textContent = this.tenTuan(data.from, this._hocBu);
      // Thứ Sáu, cuối tuần máy chủ đã chuyển gia đình sang tuần sau: mở Thứ Hai.
      if (this.laGiaDinh()) {
        this.week = data.week;
        if (data.from !== this._tuanGiaDinh && data.from !== this.thuHaiNay()) this.ngay = 1;
        this._tuanGiaDinh = data.from;
      }
      // Mở từ tin điều chỉnh (Đ272): ngày của tin thắng ngày đang xem dở — nếu
      // ngày ấy thuộc tuần đang mở; không thì xem tuần ấy như thường.
      if (this._ngayTuTin) {
        const d = this._ngayTuTin;
        this._ngayTuTin = null;
        if (this.ngayTrongTuan(data.from).includes(d)) this.ngay = this.thuSo(d);
      }

      const coSan = new Map(menus.map(m => [m.date, m]));
      const cacNgay = this.ngayCanVe(data.from);
      this.veSegNgay();

      if (data.chuaCongBo) {
        zone.innerHTML = UI.emptyState('🍽️', 'Nhà trường chưa đăng thực đơn tuần này.');
        return;
      }
      const coMon = cacNgay.filter(date => coSan.get(date));
      if (!coMon.length) {
        zone.innerHTML = UI.emptyState('🍽️', this.ngay === 'tuan'
          ? (this.week === 0
            ? 'Nhà bếp chưa cập nhật thực đơn tuần này, phụ huynh quay lại sau nhé'
            : 'Nhà bếp chưa cập nhật thực đơn tuần sau, phụ huynh quay lại sau nhé')
          : 'Nhà bếp chưa cập nhật thực đơn ngày này — bấm "Cả tuần" để xem những ngày đã có');
        return;
      }
      zone.innerHTML = `<div class="luoi-tuan">${coMon.map(date => this.dayCard(coSan.get(date), date === today)).join('')}</div>`;
    } catch (err) {
      zone.innerHTML = UI.emptyState('😥', err.message || 'Không tải được thực đơn');
    }
  },

  // BA CƠ SỞ NẤU RIÊNG BẾP — nói rõ đây là bếp nào.
  //
  // Với gia đình và cô thì đây chỉ là một dòng chữ: họ không chọn được, và
  // cũng không nên thấy tên hai cơ sở kia trong màn thực đơn của con mình.
  // Với quản trị Cấp 1 thì là một ô chọn — họ soạn hộ được cả ba bếp.
  veCoSo() {
    const o = document.getElementById('menu-coso');
    if (!o) return;
    if (this._cacCoSo.length > 1) {
      o.innerHTML = `
        <div class="card">
          <div class="field" style="margin-bottom:0">
            <label>Bếp của cơ sở</label>
            <select id="menu-chon-coso">
              <option value="">Dùng chung cho mọi cơ sở</option>
              ${this._cacCoSo.map(c => `<option value="${UI.esc(c.id)}" ${c.id === this._coSo ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>`;
      document.getElementById('menu-chon-coso').onchange = (e) => {
        if (!this.boSoanNeuDongY()) { e.target.value = this._coSo; return; }
        this._coSo = e.target.value;
        this.taiLaiTab();
      };
      return;
    }
    o.innerHTML = this._tenCoSo
      ? `<div class="muted small" style="margin:-4px 0 10px">Bếp ${UI.esc(this._tenCoSo)}</div>`
      : '';
  },

  // NHẮC ĐĂNG THỰC ĐƠN TUẦN SAU VÀO THỨ SÁU.
  //
  // Nhà trường chốt nếp làm việc: "thực đơn này sẽ được admin cơ sở up lên vào
  // thứ 6 hàng tuần để thông báo thực đơn và kế hoạch học tập cho tuần tới".
  //
  // Đây là một LỜI NHẮC, không phải một chốt chặn. Chặn không cho làm việc
  // khác cho tới khi soạn xong là biến một nếp tốt thành một cái cửa khoá, và
  // thứ Sáu là hôm bận nhất của văn phòng. Nhắc thì người ta làm; chặn thì
  // người ta tìm đường vòng.
  // ---- Thực đơn bằng tệp Excel mẫu THEO TUẦN (góp ý 06/10 mục 3; 16/10 mục 1) ----
  //
  // 06/10: *"hãy tạo 1 form mẫu bằng Excel theo đúng cấu trúc bạn cần, sau đó
  // mình sẽ up lên và bạn sẽ tự điền vào từng ngày"*. 16/10: *"Để upload theo
  // tuần k cần để theo tháng"* — mẫu nay là MỘT TUẦN đúng khuôn bảng của trường
  // (cột là Thứ Hai → Thứ Sáu, hàng là món của từng bữa, mỗi ô một món). Chọn
  // tuần → tải mẫu (món đã có điền sẵn) → điền, hay dán bảng của trường → nạp
  // lên → xem trước từng ngày → Lưu. Ngày để trống trong tệp không bị đụng tới.
  // Tệp khuôn tháng đã điền trước đây vẫn nạp được (máy chủ tự nhận khuôn).
  // Ô "Dán bảng" của Đ132 đã gỡ ở Đ231 (chủ dự án chốt 07/10): tệp mẫu là
  // đường duy nhất để đổ thực đơn từ Excel.
  _tuanXl: '',   // Thứ Hai của tuần đang chọn ở thẻ Excel

  congNgay(iso, n) {
    const d = UI.parseDate(iso);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  // "Tuần 19/10 – 23/10/2026" (qua năm thì ghi năm ở cả hai đầu). `hocBu`:
  // ngày học bù [{ngay}] đã biết của tuần — có thứ Bảy / Chủ nhật thì tên tuần
  // kéo tới ngày học bù cuối ("Tuần 07/12 – 13/12/2026", phiếu thử 07/12).
  tenTuan(thuHai, hocBu = []) {
    const cuoiTuan = [this.congNgay(thuHai, 5), this.congNgay(thuHai, 6)];
    const bu = hocBu.map(h => h.ngay).filter(d => cuoiTuan.includes(d)).sort();
    const cuoi = bu.length ? bu[bu.length - 1] : this.congNgay(thuHai, 4);
    const nam = thuHai.slice(0, 4) === cuoi.slice(0, 4) ? '' : `/${thuHai.slice(0, 4)}`;
    return `Tuần ${UI.fmtDateShort(thuHai)}${nam} – ${UI.fmtDateShort(cuoi)}/${cuoi.slice(0, 4)}`;
  },

  veExcel(tuNgay, week = this.week) {
    const o = document.getElementById('menu-excel');
    if (!o) return;
    // `tuNgay` là Thứ Hai của tuần đang xem, do máy chủ tính theo giờ Việt Nam;
    // `week` là số tuần cách tuần này (máy chủ trả, kể cả khi mở bằng ?tuan=).
    const nay = this.congNgay(tuNgay, -7 * week);
    const cacTuan = [['tuần này', 0], ['tuần sau', 7], ['tuần sau nữa', 14]].map(([ten, n]) => ({ ten, t2: this.congNgay(nay, n) }));
    // Mặc định tuần sau — tuần văn phòng soạn vào thứ Sáu; vẽ lại thì giữ tuần đã chọn.
    if (!cacTuan.some(t => t.t2 === this._tuanXl)) this._tuanXl = cacTuan[1].t2;
    o.innerHTML = `
      <div class="card">
        <div class="card-title">📊 Thực đơn bằng tệp Excel</div>
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">
          Chọn tuần rồi tải tệp mẫu về: mỗi cột là một ngày từ Thứ Hai đến Thứ Sáu, mỗi ô một món
          (bữa sáng 3 dòng riêng). Điền món — hoặc dán bảng thực đơn của trường vào — rồi nạp lên,
          app tự đặt món vào đúng từng ngày của tuần đã chọn. Ngày để trống trong tệp thì giữ nguyên.
        </div>
        <div class="field" style="margin-bottom:8px">
          <label for="mn-xl-tuan">Thực đơn của tuần</label>
          <select id="mn-xl-tuan">
            ${cacTuan.map(t => `<option value="${UI.esc(t.t2)}" ${t.t2 === this._tuanXl ? 'selected' : ''}>${UI.esc(this.tenTuan(t.t2, [...this._hocBuXl, ...(t.t2 === tuNgay ? this._hocBu : [])]))} (${UI.esc(t.ten)})</option>`).join('')}
          </select>
        </div>
        <a class="btn outline block" id="mn-xl-tai" href="#">📥 Tải tệp mẫu</a>
        <button class="btn primary block mt-8" id="mn-xl-nap">📤 Nạp tệp Excel đã điền</button>
        <input type="file" id="mn-xl-file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">
      </div>`;
    const lienKet = () => `/api/menu/mau-excel?tuan=${encodeURIComponent(this._tuanXl)}`
      + (this._coSo ? `&campusId=${encodeURIComponent(this._coSo)}` : '');
    const tai = document.getElementById('mn-xl-tai');
    tai.href = lienKet();
    const chon = document.getElementById('mn-xl-tuan');
    chon.onchange = () => { this._tuanXl = chon.value; tai.href = lienKet(); };
    const oFile = document.getElementById('mn-xl-file');
    document.getElementById('mn-xl-nap').onclick = () => oFile.click();
    oFile.onchange = () => this.napExcel(oFile);
  },

  async napExcel(oFile) {
    const f = oFile.files && oFile.files[0];
    oFile.value = '';
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) return UI.toast('Cần tệp Excel dạng .xlsx — tải tệp mẫu của app về rồi điền vào đó nhé', 'error');
    if (f.size > 3 * 1024 * 1024) return UI.toast('Tệp quá lớn — tệp thực đơn chỉ vài chục KB', 'error');
    let tep;
    try {
      tep = await new Promise((ok, that) => {
        const r = new FileReader();
        r.onload = () => ok(r.result); r.onerror = () => that(new Error('Không đọc được tệp'));
        r.readAsDataURL(f);
      });
    } catch (err) { return UI.toast(err.message, 'error'); }
    // Gửi kèm tuần đã chọn: tệp khuôn tuần chỉ có Thứ Hai… Thứ Sáu, máy chủ đặt vào đúng ngày.
    const than = { tep, campusId: this._coSo || '', tuan: this._tuanXl };
    let xem;
    try { xem = await API.post('/api/menu/nap-excel', than); } catch (err) {
      // Hộp thoại, không phải thông báo thoáng qua: câu của máy chủ chỉ cách sửa
      // (chọn đúng tuần, dùng tệp mẫu…), cần đọc hết rồi mới làm theo được.
      return UI.modal(`
        <div id="mn-xl-loi" class="card" style="background:var(--danger-tint);line-height:1.6">${UI.esc(err.message)}</div>
        <div class="muted small mt-8">Chưa lưu gì vào thực đơn.</div>
        <button class="btn outline block mt-14" onclick="UI.closeModal()">Đã hiểu</button>
      `, 'Chưa nạp được tệp Excel');
    }
    const ds = xem.ngay || [];
    const soGhiDe = ds.filter(n => n.daCo && !n.khongDoi).length;
    // Ngày "giống bản đang có" không được ghi, nên không tính vào số ngày lưu.
    const soDoi = ds.filter(n => !n.khongDoi).length;
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Tệp <b>${UI.esc(f.name)}</b>${xem.tuan ? ` — thực đơn <b>${UI.esc(this.tenTuan(xem.tuan, ds.map(n => ({ ngay: n.date }))))}</b> —` : ''} có <b>${ds.length}</b> ngày có món${soGhiDe ? ` — trong đó <b>${soGhiDe}</b> ngày đang có
        thực đơn sẽ được THAY bằng món trong tệp` : ''}. Xem lại rồi bấm Lưu.
      </div>
      ${(xem.canhBao || []).length ? `<div class="card" style="background:#fff8e1;margin-bottom:10px">
        ${(xem.canhBao || []).map(c => `<div class="small" style="line-height:1.6">• ${UI.esc(c)}</div>`).join('')}</div>` : ''}
      <div id="mn-xl-xem" style="max-height:50vh;overflow:auto">
        ${ds.map(n => `
          <div class="list-row" style="align-items:flex-start">
            <div class="row-main">
              <div class="row-title">${UI.esc(n.thu)} ${UI.esc(UI.fmtDate(n.date, { weekday: false }))}${
  n.khongDoi ? ' · <span class="muted small">giống bản đang có, không đổi</span>'
    : (n.daCo ? ' · <span class="muted small">thay bản đang có</span>' : '')}</div>
              ${n.bua.map(b => `<div class="row-sub"><b>${UI.esc(b.label)}:</b> ${UI.esc(b.items.join(', '))}</div>`).join('')}
              ${(n.giuBua || []).length ? `<div class="row-sub muted">Giữ nguyên (trong tệp không có bữa này): ${UI.esc(n.giuBua.join(', '))}</div>` : ''}
            </div>
          </div>`).join('') || '<div class="muted small">Không có ngày nào có món trong tệp.</div>'}
      </div>
      ${soDoi && xem.canLyDo ? `<div class="field mt-14" style="margin-bottom:0">
          <label for="mn-xl-ly-do">Lý do điều chỉnh (bắt buộc — tuần này đã công bố cho phụ huynh)</label>
          <textarea id="mn-xl-ly-do" rows="2" maxlength="300" placeholder="VD: Bếp gửi bảng thực đơn mới"></textarea>
        </div>
        <button class="btn primary block mt-8" id="mn-xl-luu-dieu-chinh">${UI.icon('send', 18)} Lưu và gửi điều chỉnh cho phụ huynh</button>`
    : (soDoi ? `<button class="btn primary block mt-14" id="mn-xl-luu">${UI.icon('check', 18)} Lưu ${soDoi} ngày vào thực đơn</button>
      <button class="btn block mt-8" id="mn-xl-luu-cong-bo">${UI.icon('send', 18)} Lưu và công bố ngay</button>
      <div class="muted small mt-8">“Lưu” chưa báo gia đình. “Lưu và công bố ngay” đăng tuần này cho phụ huynh, mỗi nhà một tin.</div>`
      : (ds.length ? '<div class="muted small mt-14" id="mn-xl-khong-doi">Tệp giống hệt thực đơn đang có — không có ngày nào cần lưu.</div>' : ''))}
    `, 'Xem trước thực đơn từ tệp Excel');
    // Tuần chưa công bố: "Lưu" im lặng hay "Lưu và công bố ngay". Tuần đã công
    // bố: chỉ một nút, kèm lý do bắt buộc (Đ268) — như thẻ Thực đơn tuần.
    const nut = ['mn-xl-luu', 'mn-xl-luu-cong-bo', 'mn-xl-luu-dieu-chinh'].map(id => document.getElementById(id)).filter(Boolean);
    const luuTep = async (id) => {
      // Lưu từ tệp vẽ lại cả màn — đang soạn cả tuần dở thì hỏi trước, như mọi
      // đường rời màn soạn khác (vòng rà Đ232).
      if (!this.boSoanNeuDongY()) return;
      const oLyDo = document.getElementById('mn-xl-ly-do');
      const lyDo = oLyDo ? oLyDo.value.trim() : '';
      if (oLyDo && !lyDo) { oLyDo.focus(); return UI.toast('Thực đơn tuần này đã công bố cho phụ huynh — ghi lý do điều chỉnh giúp nhé', 'error'); }
      nut.forEach(b => { b.disabled = true; });
      try {
        const r = await API.post('/api/menu/nap-excel', {
          ...than, luu: true, ...(lyDo ? { lyDo } : {}), ...(id === 'mn-xl-luu-cong-bo' ? { congBo: { ngay: true } } : {}),
        });
        UI.closeModal();
        const luu = `Đã lưu thực đơn ${r.daGhi ?? r.daLuu} ngày`;
        let them = r.dieuChinh ? `Đã gửi điều chỉnh cho phụ huynh (${r.dieuChinh.soNgay} ngày)` : '';
        if (r.congBo) them = r.congBo.loi || (r.congBo.soTuan ? 'Đã công bố cho phụ huynh' : 'Tuần này đã công bố từ trước');
        UI.toast(them ? `${luu}. ${them}` : luu, r.congBo && r.congBo.loi ? 'error' : 'success');
        this.load();
      } catch (err) { nut.forEach(b => { b.disabled = false; }); UI.toast(err.message, 'error'); }
    };
    nut.forEach(b => { b.onclick = () => luuTep(b.id); });
  },

  // ---- Tệp thực đơn cả tuần (Đ160 — TD-04) ----
  //
  // Nhà trường xin "tải tệp lên" cho cả tuần. Đây là BẢN ĐÍNH KÈM, không thay
  // chỗ bảng thực đơn đã gõ: app không đọc được chữ trong một tệp PDF hay một
  // tấm ảnh, nên nếu để nó thay chỗ thì màn từng ngày của gia đình, phần Nhật
  // ký "hôm nay con ăn gì" và bảng đối chiếu Tiền ăn đều mất dữ liệu.
  //
  // Với gia đình mà tuần đó không có tệp nào thì KHÔNG vẽ gì cả — một ô trống
  // ghi "chưa có tệp" chỉ làm màn hình dài thêm và không nói được điều gì.
  _tep: [],
  veTep(ds, tuNgay, taiDuoc) {
    const o = document.getElementById('menu-tep');
    if (!o) return;
    this._tep = ds;
    this._tuanTep = tuNgay;
    if (!ds.length && !taiDuoc) { o.innerHTML = ''; return; }
    const bieuTuong = (loai) => (loai === 'anh' ? '🖼️' : (loai === 'pdf' ? '📕' : '📄'));
    const co = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
    o.innerHTML = `
      <div class="card">
        <div class="card-title">📎 Tệp thực đơn tuần này${taiDuoc ? `<span class="spacer"></span>
          <button class="btn sm outline" id="mn-tep-them">+ Tải tệp lên</button>` : ''}</div>
        ${ds.length ? ds.map(t => `
          <div class="list-row">
            <div class="row-main">
              <div class="row-title">${bieuTuong(t.loai)} ${UI.esc(t.tenGoc)}</div>
              <div class="row-sub">${UI.esc(co(t.bytes))}${t.rieng ? ' · riêng cơ sở này' : ' · cả trường'}</div>
            </div>
            <div class="row-end" style="display:flex;gap:8px">
              <a class="btn sm outline" href="/api/menu/tep/${UI.esc(t.id)}" target="_blank" rel="noopener">Mở</a>
              ${taiDuoc ? `<button class="btn sm outline" data-xoa-tep="${UI.esc(t.id)}">Xoá</button>` : ''}
            </div>
          </div>`).join('') : `<div class="muted small">
            Chưa treo tệp nào cho tuần này. Bếp gửi ảnh chụp bảng thực đơn hay tệp PDF thì
            tải thẳng lên đây cho gia đình mở.
          </div>`}
        ${taiDuoc ? `<div class="muted small mt-8" style="line-height:1.7">
          Tệp treo lên là để gia đình <b>mở ra xem</b>. Bảng thực đơn từng ngày ở dưới vẫn
          phải gõ (hoặc nạp tệp Excel mẫu ở trên) — app chỉ đọc được chữ trong bảng ấy, và đó là thứ
          màn hình của gia đình, Nhật ký ngày và bảng đối chiếu Tiền ăn đang dùng.
        </div>
        <input type="file" id="mn-tep-file" accept="image/*,application/pdf,.pdf,.docx" style="display:none">` : ''}
      </div>`;
    if (!taiDuoc) return;
    const nut = document.getElementById('mn-tep-them');
    const oFile = document.getElementById('mn-tep-file');
    if (nut && oFile) {
      nut.onclick = () => oFile.click();
      oFile.onchange = () => this.taiTepLen(oFile);
    }
    // Mã tệp đi qua `data-`, không qua tham số chuỗi của onclick: tên tệp là
    // chữ người dùng gõ, và một dấu nháy trong đó là thoát ra khỏi chuỗi JS.
    for (const b of o.querySelectorAll('[data-xoa-tep]')) {
      b.onclick = () => this.xoaTep(b.dataset.xoaTep);
    }
  },

  async taiTepLen(oFile) {
    const f = oFile && oFile.files && oFile.files[0];
    if (!f) return;
    oFile.value = '';
    try {
      const dataUrl = await new Promise((ok, hong) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result || ''));
        r.onerror = () => hong(new Error('Không đọc được tệp này'));
        r.readAsDataURL(f);
      });
      await API.post('/api/menu/tep', {
        tuNgay: this._tuanTep, campusId: this._coSo || '', ten: f.name, dataUrl,
      });
      UI.toast('Đã treo tệp thực đơn cho tuần này', 'success');
      await this.load();
    } catch (e) {
      UI.toast(e.message || 'Chưa tải được tệp', 'error');
    }
  },

  async xoaTep(id) {
    if (!confirm('Gỡ tệp này khỏi thực đơn tuần?')) return;
    try {
      await API.del(`/api/menu/tep/${encodeURIComponent(id)}`);
      UI.toast('Đã gỡ tệp', 'success');
      await this.load();
    } catch (e) {
      UI.toast(e.message || 'Chưa gỡ được tệp', 'error');
    }
  },

  veNhac(menus, from) {
    const o = document.getElementById('menu-nhac');
    if (!o) return;
    o.innerHTML = '';
    if (!this.laQuanTri() || this.week !== 1 || this._tuanChon) return;
    // Thứ Sáu = 5 theo giờ Việt Nam, lấy từ chính "hôm nay" của app.
    const t = UI.parseDate(UI.todayStr());
    if (!t || t.getDay() !== 5) return;
    const daSoan = (menus || []).filter(m => (m.meals || []).length && this.thuSo(m.date) <= 5).length;
    if (daSoan >= 5) return;
    o.innerHTML = `
      <div class="card" style="border-left:4px solid var(--warning)">
        <div class="small" style="line-height:1.7">
          Hôm nay thứ Sáu. Tuần sau còn <b>${UI.esc(String(5 - daSoan))} ngày</b> chưa có thực đơn —
          nhà trường hẹn đăng thực đơn tuần tới vào hôm nay để gia đình biết trước.
          <div class="mt-8">Nếp của trường gồm hai việc trong cùng một hôm: thực đơn ở màn này,
          và <b>chủ đề học tập tuần tới</b> do cô soạn ở màn Hành trình.</div>
        </div>
      </div>`;
  },

  // ĐƯỜNG DẪN HỎI THỰC ĐƠN MỘT TUẦN — MỘT CHỖ DUY NHẤT.
  //
  // Ba lượt gọi cùng hỏi một thứ: lượt xem, lượt "soạn cả tuần", lượt "sửa một
  // ngày". Trước đợt này chỉ lượt XEM gửi kèm mã cơ sở, hai lượt SOẠN thì
  // không — nên ban giám hiệu chọn "Bếp cơ sở 2", bấm Soạn, và ô nhập hiện lên
  // món của thực đơn DÙNG CHUNG chứ không phải món cơ sở 2 đã soạn. Bấm Lưu là
  // ghi đè thực đơn thật của cơ sở 2 bằng bản dùng chung, không báo gì.
  //
  // Chỗ này khó thấy vì màn XEM hiện đúng: người soạn không có lý do nào để
  // nghi ngờ. Và hậu quả không dừng ở thẩm mỹ — gia đình cơ sở 2 đọc sai món
  // con mình ăn, mà nhà có bé dị ứng thì đó là chuyện an toàn.
  //
  // Gom về một hàm để không còn chỗ nào chép thiếu lần nữa.
  // Đường dẫn của kho mẫu / lịch xoay cho ĐÚNG bếp đang chọn (Đ260d). Đi qua
  // một hàm như duongDanTuan, để không lượt hỏi nào quên mã cơ sở (thuc-don-co-so).
  duongDanCoSo(goc) {
    return goc + (this._coSo ? `${goc.includes('?') ? '&' : '?'}campusId=${encodeURIComponent(this._coSo)}` : '');
  },

  duongDanTuan() {
    return (this._tuanChon ? `/api/menu?tuan=${encodeURIComponent(this._tuanChon)}` : `/api/menu?week=${this.week}`)
      + (this._coSo ? `&campusId=${encodeURIComponent(this._coSo)}` : '');
  },

  // 5 ngày T2–T6 của tuần, tính từ ngày Thứ Hai mà máy chủ trả về, rồi tới
  // ngày học bù thứ Bảy / Chủ nhật của tuần ấy (nếu có).
  ngayTrongTuan(from) {
    const monday = UI.parseDate(from);
    const ds = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    const bu = new Set(this._hocBu.map(h => h.ngay));
    return ds.filter((d, i) => i < 5 || bu.has(d));
  },

  tieuDeNgay(date) {
    const d = UI.parseDate(date);
    return `${UI.DOW[d.getDay()]}, ${UI.fmtDateShort(date)}`;
  },

  // Nhãn "Học bù" trên thẻ ngày học bù, kèm tên văn phòng đặt cho ngày ấy.
  nhanHocBu(date) {
    const h = this._hocBu.find(x => x.ngay === date);
    return h ? UI.badge(h.ten ? `Học bù: ${h.ten}` : 'Học bù', 'green') : '';
  },

  // Thẻ một ngày: "Thứ X, dd/mm" + các bữa ăn. Hôm nay có viền primary + badge.
  dayCard(m, isToday) {
    return `
      <div class="card"${isToday ? ' style="border:1.5px solid var(--primary)"' : ''}>
        <div class="card-title">${UI.esc(this.tieuDeNgay(m.date))}
          ${isToday ? `${UI.badge('Hôm nay', 'blue')}` : ''}
          ${this.nhanHocBu(m.date)}
        </div>
        ${(m.meals || []).map((meal, i) => this.mealBlock(meal, i)).join('')}
        ${this.dongDieuChinh(m.date)}
      </div>`;
  },

  // "Đã điều chỉnh: Bữa trưa: A → B, vì …" — lần điều chỉnh gần nhất sau khi
  // công bố (Đ268). Màu trung tính: đây là tin, không phải cảnh báo.
  _dieuChinh: {},
  dongDieuChinh(date) {
    const d = (this._dieuChinh || {})[date];
    if (!d) return '';
    const doi = (d.tomTat || []).join('; ') || 'sửa tên bữa, giờ ăn';
    return `<div class="muted small mn-dieu-chinh" style="line-height:1.5;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);overflow-wrap:anywhere">
      Đã điều chỉnh: ${UI.esc(doi)}${d.lyDo ? `, vì ${UI.esc(d.lyDo)}` : ''}</div>`;
  },

  // Khối một bữa: emoji + tên bữa + giờ, bên dưới là danh sách món (mỗi món 1 dòng).
  mealBlock(meal, i) {
    const emoji = this.MEAL_EMOJI[meal.type] || '🍽️';
    return `
      <div style="padding:10px 0 4px${i ? ';border-top:1px solid var(--line)' : ''}">
        <div class="flex" style="margin-bottom:5px">
          <span style="font-size:19px">${emoji}</span>
          <span style="font-weight:700">${UI.esc(meal.label)}</span>
          ${UI.badge(meal.time, 'gray')}
        </div>
        <div style="padding-left:29px">
          ${(meal.items || []).map(it => `<div style="padding:2px 0;font-size:.9rem;color:#46536a">${UI.esc(it)}</div>`).join('')}
        </div>
      </div>`;
  },

  // ---- Người soạn: THẺ "THỰC ĐƠN TUẦN" — sửa ngay trên lưới (Đ264c) ----
  //
  // Góp ý 01/12: *"Thực đơn tuần: sẽ dựa vào thực đơn dự kiến set trước đó để
  // lấy qua, có quyền sửa đổi lại sau đó lưu lại. Bổ sung nút lưu và gửi cho
  // phụ huynh."* Máy chủ đã giải sẵn món của mẫu theo lịch cho ngày chưa có bản
  // riêng; màn này đổ thẳng vào ô gõ, không còn bước "Soạn cả tuần" riêng.
  // Ngày người soạn không sửa thì máy chủ nhận ra "giống bản đang có" và không
  // ghi, nên ngày ấy vẫn theo mẫu.
  _from: '', _week: 0, _congBo: null, _lichSu: [],

  async taiTuan() {
    const zone = document.getElementById('menu-days');
    if (!zone) return;
    this._dangSoanTuan = false;
    zone.innerHTML = '<div class="loading">Đang tải</div>';
    try {
      const data = await API.get(this.duongDanTuan());
      const menus = data.menus || [];
      this._coSo = data.campusId || '';
      this._tenCoSo = data.tenCoSo || '';
      this._cacCoSo = data.cacCoSo || [];
      this._hocBu = data.ngayHocBu || [];
      this._hocBuXl = data.hocBuBaTuan || [];
      this._from = data.from;
      this._week = data.week;
      this._congBo = data.congBo || null;
      this._lichSu = data.lichSuDieuChinh || [];
      this._khacMau = data.khacMau || {};
      this._canLyDo = !!data.canLyDo;
      this.veCoSo();
      const ten = document.getElementById('mn-ten-tuan');
      if (ten) ten.textContent = this.tenTuan(data.from, this._hocBu);
      this.veNhac(menus, data.from);
      this.veExcel(data.from, data.week);
      this.veTep(data.tep || [], data.from, !!data.taiTepDuoc);
      const coSan = new Map(menus.map(m => [m.date, m]));
      this._tuan = this.ngayTrongTuan(data.from).map(date => ({
        date,
        nguon: coSan.get(date) || null,
        meals: JSON.parse(JSON.stringify(coSan.get(date) ? coSan.get(date).meals : this.BUA_MAC_DINH)),
      }));
      this.veNguon();
      this.veSoanTuan(zone, { cheDo: 'tuan' });
      this.veLichSu();
      const tuTin = this._ngayTuTin && document.querySelector(`.o-ngay[data-ngay="${this._ngayTuTin}"]`);
      this._ngayTuTin = null;
      if (tuTin) tuTin.scrollIntoView({ block: 'start' });
    } catch (err) {
      zone.innerHTML = UI.emptyState('😥', err.message || 'Không tải được thực đơn');
    }
  },

  coMonBua(meals) { return (meals || []).some(b => (b.items || []).length); },

  // Mẫu của ngày: đang lấy từ mẫu (`tuMau`), hay dòng thật đúng y mẫu lịch đặt
  // cho ngày ấy (`trungMau` — vd món mẫu công bố đã chốt, Đ268).
  mauCuaNguon(m) { return m.tuMau || m.trungMau || null; },

  // Nhãn nguồn của một ngày: theo mẫu nào, theo bản dùng chung, hay đã chỉnh riêng.
  nhanNguon(ng) {
    const m = ng.nguon;
    if (!m || !this.coMonBua(m.meals)) return UI.badge('Chưa có món', 'gray');
    if (this.mauCuaNguon(m)) return UI.badge(`Theo ${this.mauCuaNguon(m).ten}`, 'purple');
    if (this._coSo && !m.rieng) return UI.badge('Theo bản dùng chung', 'gray');
    return UI.badge('Đã chỉnh riêng tuần này', 'blue');
  },

  // Một dòng nói tuần này lấy món từ đâu.
  veNguon() {
    const o = document.getElementById('mn-nguon');
    if (!o) return;
    const mau = new Map();
    let rieng = 0;
    for (const ng of this._tuan) {
      const m = ng.nguon;
      if (!m || !this.coMonBua(m.meals)) continue;
      const mm = this.mauCuaNguon(m);
      if (mm) mau.set(mm.ten, (mau.get(mm.ten) || 0) + 1);
      else rieng++;
    }
    const tenMau = [...mau].map(([t, n]) => `<b>${UI.esc(t)}</b> (${n} ngày)`).join(', ');
    o.innerHTML = `<div class="muted small mn-nguon">
      ${tenMau ? `Tuần này lấy món từ thực đơn dự kiến: ${tenMau}${rieng ? `; ${rieng} ngày đã có bản riêng` : ''}.`
    : 'Tuần này chưa xếp thực đơn mẫu — xếp ở thẻ <b>Thực đơn dự kiến</b>, hoặc gõ món ngay dưới đây.'}
      Ngày nào sửa ở đây thành bản riêng của tuần; ngày không sửa vẫn theo mẫu.
    </div>`;
  },

  // NGÀY TỚI ĐANG KHÁC THỰC ĐƠN MẪU (Đ272, phiếu thử 02/12 mục 1). Máy chủ chỉ
  // đưa ngày từ hôm nay (`khacMau`); ngày đã qua không có nút. Chữ nhỏ màu trung
  // tính: đây là thông tin cho văn phòng, không phải lỗi.
  _khacMau: {},
  ngayKhacMau() { return (this._tuan || []).map(ng => ng.date).filter(d => d && this._khacMau[d]); },

  dongKhacMauNgay(date) {
    const x = date && this._khacMau[date];
    if (!x) return '';
    return `<div class="muted small mn-khac-mau" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:2px 0 6px">
      <span>Khác thực đơn mẫu${x.mau && x.mau.ten ? ` (${UI.esc(x.mau.ten)})` : ''}</span>
      <button type="button" class="btn sm outline" data-lay-lai="${UI.esc(date)}">Lấy lại theo mẫu</button>
    </div>`;
  },

  dongKhacMauTuan() {
    const n = this.ngayKhacMau().length;
    if (!n) return '';
    return `<div class="muted small mn-khac-mau-tuan" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;line-height:1.5;margin-bottom:8px">
      <span>${n} ngày sắp tới đang khác thực đơn mẫu của tuần.</span>
      <button type="button" class="btn sm outline" id="td-lay-lai-tuan">Lấy lại theo mẫu cả tuần</button>
    </div>`;
  },

  // Tuần chưa công bố: lấy lại im lặng. Tuần đã công bố: cần lý do (ô dưới
  // lưới), phụ huynh nhận tin điều chỉnh — cùng luật với "Lưu và gửi điều chỉnh".
  async layLaiMau(dates) {
    if (!dates.length || !this.boSoanNeuDongY()) return;
    const daCongBo = this.daCongBo();
    const oLyDo = document.getElementById('td-ly-do');
    const lyDo = oLyDo ? oLyDo.value.trim() : '';
    if (daCongBo && !lyDo) {
      if (oLyDo) oLyDo.focus();
      return UI.toast('Thực đơn tuần này đã công bố cho phụ huynh — ghi lý do điều chỉnh ở ô dưới lưới rồi bấm lại nhé', 'error');
    }
    const ngayChu = dates.map(d => this.tieuDeNgay(d)).join(', ');
    let hoi = `Lấy lại theo thực đơn mẫu cho ${ngayChu}?\n\nMón đang có của ngày ấy được thay bằng món của thực đơn mẫu. Tuần này chưa công bố nên không báo ai.`;
    if (daCongBo) hoi = `Lấy lại theo thực đơn mẫu cho ${ngayChu}?\n\nPhụ huynh sẽ nhận tin điều chỉnh kèm lý do.`;
    else if (this.coTheCanLyDo()) hoi = `Lấy lại theo thực đơn mẫu cho ${ngayChu}?\n\nNgày nào cơ sở đã công bố đang ăn theo bản này thì phụ huynh cơ sở ấy nhận tin điều chỉnh kèm lý do.`;
    if (!confirm(hoi)) return;
    try {
      const kq = await API.post('/api/menu/lay-lai-mau', {
        campusId: this._coSo || '', ngay: dates, ...(lyDo ? { lyDo } : {}),
      });
      UI.toast(`Đã lấy lại theo thực đơn mẫu ${kq.daLay} ngày${kq.dieuChinh ? ' — đã gửi điều chỉnh cho phụ huynh' : ''}`, 'success');
      this._dangSoanTuan = false;
      await this.taiTuan();
    } catch (err) {
      if (err.status === 400 && await this.capNhatCongBo()) return UI.toast(this.loiVuaCongBo(err), 'error');
      UI.toast(err.message, 'error');
    }
  },

  // TUẦN VỪA ĐƯỢC CÔNG BỐ SAU LÚC MỞ MÀN (phiếu thử 09/12, K1). Trạng thái công
  // bố là ảnh chụp lúc tải; trong lúc văn phòng gõ, việc hẹn giờ có thể công bố
  // tuần (công bố bù tuần đang chạy có món, 17:30 thứ Sáu, giờ hẹn tới). Máy chủ
  // đòi lý do mà màn chưa có ô lý do, dải trên vẫn "Chưa công bố". Lưu bị từ
  // chối thì hỏi lại trạng thái; đổi thì vẽ lại lưới với đúng phần đã gõ
  // (`_tuan`), ô lý do và dải trạng thái mới. Trả true khi đã vẽ lại.
  async capNhatCongBo() {
    const from = this._from;
    let data;
    try { data = await API.get(this.duongDanTuan()); } catch (_) { return false; }
    if (data.from !== from || this.tab !== 'tuan' || this._cheDoSoan !== 'tuan') return false;
    const truoc = [this.daCongBo(), this.coTheCanLyDo()].join();
    this._congBo = data.congBo || null;
    this._canLyDo = !!data.canLyDo;
    this._lichSu = data.lichSuDieuChinh || [];
    if ([this.daCongBo(), this.coTheCanLyDo()].join() === truoc) return false;
    this.veSoanTuan(this._zoneSoan || document.getElementById('menu-days'), { cheDo: 'tuan' });
    this.veLichSu();
    const oLyDo = document.getElementById('td-ly-do');
    if (oLyDo) oLyDo.focus();
    return true;
  },

  loiVuaCongBo(err) {
    return this.daCongBo()
      ? 'Thực đơn tuần này vừa được công bố cho phụ huynh — phần đã gõ vẫn còn, ghi lý do điều chỉnh ở ô dưới lưới rồi bấm lưu lại nhé'
      : err.message;
  },

  // TRẠNG THÁI CÔNG BỐ của tuần đang soạn (Đ268) — để người soạn biết gia đình
  // đã thấy tuần này chưa, và sửa bây giờ thì có báo ai không.
  gioNgay(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const ngayVN = UI.ngayVN(d.getTime());
    return `${UI.gioVN(d.getTime())} ${UI.DOW[UI.parseDate(ngayVN).getDay()].replace(/^Thứ/, 'thứ')} ${UI.fmtDateShort(ngayVN)}`;
  },

  tuanDaQua() { return this.congNgay(this._from, 6) < UI.todayStr(); },
  daCongBo() { return !!(this._congBo && this._congBo.daCongBo); },
  // Sửa tuần này có thể cần lý do: tuần đã công bố, hay (bản dùng chung) một cơ
  // sở đã công bố đang ăn theo nó — máy chủ bắt lý do cho đúng ngày ấy.
  coTheCanLyDo() { return this.daCongBo() || !!this._canLyDo; },

  dongCongBo() {
    const c = this._congBo;
    if (!c) return '';
    if (c.daCongBo) {
      return `Đã công bố cho phụ huynh lúc ${this.gioNgay(c.congBoLuc)}${c.cach === 'tu-dong' ? ' (app tự công bố)' : ''}. `
        + 'Sửa món bây giờ là phụ huynh thấy ngay — cần ghi lý do điều chỉnh, app báo từng nhà món cũ → mới.';
    }
    if (this.tuanDaQua()) return 'Tuần đã qua — tuần này chưa công bố cho phụ huynh.';
    if (c.henLuc) return `Chưa công bố — đã hẹn công bố lúc ${this.gioNgay(c.henLuc)}. Sửa trước giờ đó không báo ai.`;
    if (new Date().toISOString() < c.tuDongLuc) {
      return `Chưa công bố — app sẽ tự công bố lúc ${this.gioNgay(c.tuDongLuc)}. Sửa trước giờ đó không báo ai, phụ huynh chưa thấy.`;
    }
    // Đã qua giờ tự công bố (cuối tuần trước, hay tuần đang chạy): việc hẹn giờ
    // công bố ngay khi tuần có món (Đ268).
    return 'Chưa công bố — có món là app tự công bố cho phụ huynh.';
  },

  // Lưới soạn: thực đơn tuần (`cheDo: 'tuan'`) hay một thực đơn mẫu (`'mau'`,
  // tiêu đề "Thứ Hai…" không ngày tháng). Mỗi ô một bữa, chiều cao cố định —
  // trên máy tính năm ngày nằm một hàng, các ô bằng nhau.
  //
  // Nút của thực đơn tuần theo trạng thái công bố (Đ268):
  //   • chưa công bố: "Lưu" (im lặng), "Lưu và hẹn công bố…", "Lưu và công bố ngay";
  //   • đã công bố: ô "Lý do điều chỉnh" bắt buộc + "Lưu và gửi điều chỉnh cho
  //     phụ huynh" — không còn "Lưu" im lặng, vì sửa là gia đình thấy ngay;
  //   • tuần đã qua, chưa công bố: chỉ "Lưu".
  veSoanTuan(zone, { cheDo = this._cheDoSoan } = {}) {
    this._cheDoSoan = cheDo;
    this._zoneSoan = zone;
    const mau = cheDo === 'mau';
    const daCongBo = !mau && this.daCongBo();
    const hen = !mau && !daCongBo && !this.tuanDaQua();
    const nut = mau
      ? `<button class="btn outline" id="td-huy">Thu gọn</button>
         <button class="btn primary" id="td-luu-tuan">${UI.icon('check', 18)} Lưu thực đơn mẫu</button>`
      : (daCongBo
        ? `<button class="btn primary" id="td-luu-dieu-chinh">${UI.icon('send', 18)} Lưu và gửi điều chỉnh cho phụ huynh</button>`
        : `<button class="btn outline" id="td-luu-tuan">${UI.icon('check', 18)} Lưu</button>
           ${hen ? `<button class="btn outline" id="td-luu-hen">${UI.icon('clock', 18)} Lưu và hẹn công bố…</button>
           <button class="btn primary" id="td-luu-cong-bo">${UI.icon('send', 18)} Lưu và công bố ngay</button>` : ''}`);
    zone.innerHTML = `
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Mỗi dòng là một món. Lưu là lưu hết, lỗi ở một ngày thì không ngày nào bị ghi dở.
        ${mau ? 'Các tuần sắp tới đang dùng mẫu này đổi theo; tuần đã công bố và tuần đã qua giữ nguyên.'
    : 'Ngày nào để trống thì bỏ qua, không tạo ra một ngày trắng trên màn hình của gia đình.'}
      </div>
      ${mau ? '' : this.dongKhacMauTuan()}
      <div class="luoi-tuan dang-soan luoi-5" style="--so-cot:${this._tuan.length}">
        ${this._tuan.map((ng, i) => this.theSoanNgay(ng, i, cheDo)).join('')}
      </div>
      ${!mau && this.coTheCanLyDo() ? `<div class="field mt-14" style="margin-bottom:0">
          <label for="td-ly-do">${daCongBo ? 'Lý do điều chỉnh (bắt buộc — gửi kèm cho phụ huynh)'
    : 'Lý do điều chỉnh (cần khi sửa ngày cơ sở đã công bố đang ăn theo bản này — gửi kèm cho phụ huynh cơ sở ấy)'}</label>
          <textarea id="td-ly-do" rows="2" maxlength="300" placeholder="VD: Nhà cung cấp hết cá, đổi sang thịt gà"></textarea>
        </div>` : ''}
      ${mau ? '' : '<div id="mn-hen" style="display:none"></div>'}
      <div class="mn-nut-luu mt-14">${nut}</div>`;
    // Trạng thái công bố đứng TRÊN lưới: người soạn đọc trước khi gõ.
    const oCongBo = document.getElementById('mn-cong-bo');
    if (oCongBo) {
      oCongBo.innerHTML = mau ? '' : `<div class="card" style="line-height:1.6;border-left:4px solid ${daCongBo ? 'var(--success)' : 'var(--line)'}">
        <div class="small" id="mn-trang-thai-cong-bo">${UI.esc(this.dongCongBo())}</div>
      </div>`;
    }
    const huy = document.getElementById('td-huy');
    if (huy) huy.onclick = () => { if (this.boSoanNeuDongY()) { this._mauMo = null; this.taiKho(); } };
    const gan = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
    gan('td-luu-tuan', () => (mau ? this.luuMau() : this.luuCaTuan()));
    gan('td-luu-cong-bo', () => this.luuCaTuan({ congBo: { ngay: true } }));
    gan('td-luu-hen', () => this.moHen());
    gan('td-luu-dieu-chinh', () => this.luuCaTuan({ dieuChinh: true }));
    for (const b of zone.querySelectorAll('[data-chep-tu]')) {
      b.onclick = () => this.chepNgayTruoc(Number(b.dataset.chepTu));
    }
    for (const b of zone.querySelectorAll('[data-lay-lai]')) b.onclick = () => this.layLaiMau([b.dataset.layLai]);
    gan('td-lay-lai-tuan', () => this.layLaiMau(this.ngayKhacMau()));
    // Gõ dở mà rời đi (đổi tuần, đổi thẻ, đổi bếp) là hỏi trước.
    zone.querySelector('.luoi-tuan').addEventListener('input', () => { this._dangSoanTuan = true; });
  },

  // "Lưu và hẹn công bố…": chọn ngày giờ, mặc định giờ đã hẹn hoặc 17:30 thứ Sáu
  // trước tuần đó. Giờ đã qua thì máy chủ công bố ngay.
  moHen() {
    const o = document.getElementById('mn-hen');
    if (!o) return;
    const goc = new Date((this._congBo && (this._congBo.henLuc || this._congBo.tuDongLuc)) || Date.now());
    o.style.display = '';
    o.innerHTML = `
      <div class="grid-2 mt-8">
        <div class="field" style="margin:0">
          <label for="td-hen-ngay">Ngày công bố</label>
          <input type="date" id="td-hen-ngay" value="${UI.esc(UI.ngayVN(goc.getTime()))}">
        </div>
        <div class="field" style="margin:0">
          <label for="td-hen-gio">Giờ</label>
          <input type="time" id="td-hen-gio" value="${UI.esc(UI.gioVN(goc.getTime()))}">
        </div>
      </div>
      <div class="grid-2 mt-8">
        <button class="btn outline" id="td-hen-huy">Thôi</button>
        <button class="btn primary" id="td-hen-luu">${UI.icon('check', 18)} Lưu và hẹn giờ này</button>
      </div>`;
    document.getElementById('td-hen-huy').onclick = () => { o.style.display = 'none'; o.innerHTML = ''; };
    document.getElementById('td-hen-luu').onclick = () => {
      const ngayHen = document.getElementById('td-hen-ngay').value;
      const gio = document.getElementById('td-hen-gio').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ngayHen) || !/^\d{2}:\d{2}$/.test(gio)) return UI.toast('Chọn ngày và giờ công bố nhé', 'error');
      this.luuCaTuan({ congBo: { henLuc: `${ngayHen}T${gio}` } });
    };
  },

  theSoanNgay(ng, i, cheDo) {
    const homNay = !!ng.date && ng.date === UI.todayStr();
    return `
      <div class="card o-ngay"${ng.date ? ` data-ngay="${UI.esc(ng.date)}"` : ''}${homNay ? ' style="border:1.5px solid var(--primary)"' : ''}>
        <div class="card-title o-ngay-dau">${UI.esc(ng.date ? this.tieuDeNgay(ng.date) : this.THU_MAU[ng.lech])}
          <span class="spacer"></span>
          ${i > 0 ? `<button class="head-action" data-chep-tu="${i}" title="Chép món của ngày liền trước">${UI.icon('plus', 15)}Giống hôm trước</button>` : ''}
        </div>
        ${cheDo === 'mau' ? '' : `<div class="o-ngay-nhan">${homNay ? UI.badge('Hôm nay', 'blue') : ''}${ng.date ? this.nhanHocBu(ng.date) : ''}${this.nhanNguon(ng)}</div>
          ${this.dongKhacMauNgay(ng.date)}`}
        ${ng.meals.map((bua, j) => `
          <div class="field o-bua">
            <label for="tt-mon-${i}-${j}" title="${UI.esc(bua.label || 'Bữa ăn')}">${UI.esc(this.MEAL_EMOJI[bua.type] || '🍽️')} ${UI.esc(bua.label || 'Bữa ăn')}</label>
            <textarea id="tt-mon-${i}-${j}" rows="4"
              placeholder="Mỗi dòng một món">${UI.esc((bua.items || []).join('\n'))}</textarea>
          </div>`).join('')}
        <details>
          <summary class="muted small" style="cursor:pointer;padding:4px 0">Sửa tên bữa và giờ ăn</summary>
          ${ng.meals.map((bua, j) => `
            <div class="grid-2" style="margin-top:8px">
              <div class="field" style="margin:0">
                <label>Tên bữa</label>
                <input id="tt-ten-${i}-${j}" value="${UI.esc(bua.label || '')}" placeholder="VD: Bữa trưa">
              </div>
              <div class="field" style="margin:0">
                <label>Giờ ăn</label>
                <input id="tt-gio-${i}-${j}" value="${UI.esc(bua.time || '')}" placeholder="VD: 10:45">
              </div>
            </div>`).join('')}
        </details>
      </div>`;
  },

  // Đọc những gì đang gõ trên màn về lại `_tuan`, để chuyển qua chuyển lại
  // không mất chữ.
  docManHinh() {
    this._tuan.forEach((ng, i) => {
      ng.meals.forEach((bua, j) => {
        const oTen = document.getElementById(`tt-ten-${i}-${j}`);
        const oGio = document.getElementById(`tt-gio-${i}-${j}`);
        const oMon = document.getElementById(`tt-mon-${i}-${j}`);
        if (oTen) bua.label = oTen.value.trim();
        if (oGio) bua.time = oGio.value.trim();
        if (oMon) bua.items = oMon.value.split('\n').map(x => x.trim()).filter(Boolean);
      });
    });
  },

  // Ô "DÁN TỪ BẢNG" (Đ132) ĐÃ GỠ — chủ dự án chốt 07/10: chỉ dùng tệp Excel mẫu
  // (`veExcel` / `/api/menu/nap-excel`, Đ226). Hai đường cùng làm một việc là
  // hai chỗ phải giữ cho hiểu bảng giống nhau; tệp mẫu thì máy chủ đọc và cho
  // xem trước từng ngày trước khi lưu, nên chắc hơn.

  // "Giống hôm trước" — thứ Ba giống thứ Hai là chuyện thường ở bếp trường, và
  // chép rồi sửa một hai món nhanh hơn gõ lại cả ngày.
  chepNgayTruoc(i) {
    this.docManHinh();
    if (i < 1) return;
    this._tuan[i].meals = JSON.parse(JSON.stringify(this._tuan[i - 1].meals));
    this.veSoanTuan(this._zoneSoan || document.getElementById('menu-days'));
    this._dangSoanTuan = true;
    const truoc = this._tuan[i - 1];
    UI.toast(`Đã chép thực đơn ${truoc.date ? this.tieuDeNgay(truoc.date) : this.THU_MAU[truoc.lech]} sang`, 'success');
  },

  // Lưu cả tuần. `congBo` (Đ268): { ngay: true } hay { henLuc } — lưu rồi công
  // bố / hẹn giờ. `dieuChinh`: tuần đã công bố, gửi kèm lý do (bắt buộc).
  async luuCaTuan({ congBo = null, dieuChinh = false } = {}) {
    this.docManHinh();
    const thieuTen = this._tuan.some(ng => ng.meals.some(b => !b.label));
    if (thieuTen) return UI.toast('Mỗi bữa cần có tên bữa — mở "Sửa tên bữa và giờ ăn" để điền nhé', 'error');
    const oLyDo = document.getElementById('td-ly-do');
    const lyDo = oLyDo ? oLyDo.value.trim() : '';
    if (dieuChinh && !lyDo) {
      if (oLyDo) oLyDo.focus();
      return UI.toast('Thực đơn tuần này đã công bố cho phụ huynh — ghi lý do điều chỉnh giúp nhé', 'error');
    }
    const nut = [...document.querySelectorAll('.mn-nut-luu button, #td-hen-luu')];
    nut.forEach(b => { b.disabled = true; });
    try {
      // GỬI KÈM MÃ CƠ SỞ ĐANG XEM. Thiếu nó thì Cấp 1 đang mở bếp cơ sở 2 mà
      // lưu lại rơi vào bản dùng chung — và cả ba cơ sở đổi theo, âm thầm.
      const kq = await API.put('/api/menu/tuan', {
        campusId: this._coSo || '',
        ngay: this._tuan.map(ng => ({ date: ng.date, meals: ng.meals })),
        ...(lyDo ? { lyDo } : {}),
        ...(congBo ? { congBo } : {}),
      });
      // Ngày lưu y hệt bản đang có (thực đơn mẫu, bản dùng chung, hay chính dòng
      // đang có) thì không ghi lại (Đ260d, Đ261e).
      const soGiong = kq.khongDoi ?? kq.giongMau;
      const giong = soGiong ? `${soGiong} ngày giống bản đang có, không đổi` : '';
      const luu = kq.daLuu
        ? `Đã lưu thực đơn cho ${kq.daLuu} ngày${giong ? ` — ${giong}` : ''}`
        : (giong ? `Không có gì đổi: ${giong}` : 'Chưa có ngày nào được gõ món, nên chưa lưu gì');
      let them = '';
      if (kq.dieuChinh) them = `Đã gửi điều chỉnh cho phụ huynh (${kq.dieuChinh.soNgay} ngày)`;
      const cb = kq.congBo;
      if (cb && cb.loi) them = cb.loi;
      else if (cb && cb.ngay === true) them = 'Đã công bố cho phụ huynh';
      else if (cb && cb.henLuc) them = `Đã hẹn công bố lúc ${this.gioNgay(cb.henLuc)}`;
      const ok = !(cb && cb.loi) && (kq.daLuu || giong || cb);
      UI.toast(them ? `${luu}. ${them}` : luu, ok ? 'success' : 'error');
      this._dangSoanTuan = false;
      await this.taiTuan();
    } catch (err) {
      nut.forEach(b => { b.disabled = false; });
      if (err.status === 400 && await this.capNhatCongBo()) return UI.toast(this.loiVuaCongBo(err), 'error');
      UI.toast(err.message, 'error');
    }
  },

  // LỊCH SỬ ĐIỀU CHỈNH của tuần (Đ268) — văn phòng / quản lý: ai, lúc nào, bữa,
  // trước → sau, lý do. Chưa điều chỉnh lần nào thì không vẽ gì.
  veLichSu() {
    const o = document.getElementById('mn-lich-su');
    if (!o) return;
    const ds = this._lichSu || [];
    if (!ds.length) { o.innerHTML = ''; return; }
    o.innerHTML = `
      <div class="card" id="mn-lich-su-the">
        <div class="card-title">Lịch sử điều chỉnh</div>
        ${ds.map(x => `
          <div class="list-row" style="align-items:flex-start">
            <div class="row-main" style="min-width:0">
              <div class="row-title">${UI.esc(this.tieuDeNgay(x.date))}</div>
              <div class="row-sub">${UI.esc(x.nguoiSuaTen || 'Văn phòng')} · ${UI.esc(this.gioNgay(x.luc))}</div>
              ${(x.tomTat || []).map(t => `<div class="row-sub" style="overflow-wrap:anywhere">${UI.esc(t)}</div>`).join('')}
              <div class="row-sub muted" style="overflow-wrap:anywhere">Lý do: ${UI.esc(x.lyDo)}</div>
            </div>
          </div>`).join('')}
      </div>`;
  },

  // Chuyển sang một tuần bất kỳ (nút ‹ ›, "Mở tuần" ở thẻ dự kiến, tin báo).
  // Tuần này / tuần sau thì bật đúng nút "Tuần này" / "Tuần sau".
  thuHaiNay() {
    const t = UI.todayStr();
    return this.congNgay(t, -((UI.parseDate(t).getDay() + 6) % 7));
  },

  async chonTuan(thuHai) {
    if (!this.boSoanNeuDongY()) return;
    const nay = this.thuHaiNay();
    if (thuHai === nay || thuHai === this.congNgay(nay, 7)) {
      this.week = thuHai === nay ? 0 : 1;
      this._tuanChon = null;
    } else this._tuanChon = thuHai;
    this.tab = 'tuan';
    await this.render(this._root);
  },

  // ===========================================================================
  // KHO THỰC ĐƠN MẪU VÀ THỰC ĐƠN DỰ KIẾN (Đ260d) — chỉ quản trị
  // ===========================================================================
  //
  // Góp ý 18/11: *"bỏ mục sao chép tuần, thay bằng tab kho thực đơn mẫu gồm 4
  // thực đơn… và tab thực đơn dự kiến: văn phòng setup từ thời gian này tới thời
  // gian này dùng thực đơn 1, sau đó tự động tới 2, 3, 4 rồi quay vòng về 1."*
  // Nút "Chép tuần trước" đã gỡ; "Giống hôm trước" trong cùng một tuần vẫn giữ.
  //
  // Mã mẫu và mã lịch đi qua `data-`, gắn sự kiện sau khi vẽ — không nhét giá
  // trị vào chuỗi onclick (tên mẫu là chữ văn phòng gõ).
  THU_MAU: ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu'],
  _dsMau: [],

  segTab() {
    const o = [['tuan', 'Thực đơn tuần'], ['kho', 'Kho thực đơn mẫu'], ['dukien', 'Thực đơn dự kiến']];
    return `<div class="seg seg-tab" id="menu-tab-seg">
      ${o.map(([v, t]) => `<button type="button" data-tab="${v}" class="${this.tab === v ? 'active' : ''}">${t}</button>`).join('')}
    </div>`;
  },

  async doiTab(v) {
    if (this.tab === v) return;
    if (!this.boSoanNeuDongY()) return;
    this.tab = v;
    if (v !== 'tuan') this._tuanChon = null;
    await this.render(this._root);
  },

  // Đổi bếp ở ô chọn cơ sở: tải lại đúng tab đang mở.
  taiLaiTab() {
    if (this.tab === 'kho') return this.taiKho();
    if (this.tab === 'dukien') return this.taiDuKien();
    return this.load();
  },

  ddmmyyyy(iso) { return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`; },
  tenMau(id) {
    const m = this._dsMau.find(x => x.id === id);
    return m ? (m.ten || `Thực đơn ${m.so}`) : 'Thực đơn đã gỡ';
  },

  // ---- Kho thực đơn mẫu (Đ264c) ----
  //
  // Góp ý 01/12: *"Kho thực đơn mẫu: lấy thực đơn bằng tệp excel. Có quyền sửa
  // lại món ăn ở kho này => ấn mở rộng khi click vào thực đơn 1, sẽ hiện ra thực
  // đơn 5 ngày để còn cân đối sửa."* Bấm tên mẫu là mở rộng ngay trong thẻ của
  // nó (một mẫu mở một lúc), bấm lại hay "Thu gọn" là gấp.
  _mauMo: null,   // mã mẫu đang mở rộng

  async taiKho() {
    const zone = document.getElementById('menu-kho');
    if (!zone) return;
    this._dangSoanTuan = false;
    zone.innerHTML = '<div class="loading">Đang tải</div>';
    try {
      const duong = this.duongDanCoSo('/api/menu/mau');
      const data = await API.get(duong);
      this._dsMau = data.mau || [];
      if (!this._dsMau.some(m => m.id === this._mauMo)) this._mauMo = null;
      this.veKho(zone, data.toiDa || 12);
    } catch (err) {
      zone.innerHTML = UI.emptyState('😥', err.message || 'Không tải được kho thực đơn mẫu');
    }
  },

  veKho(zone, toiDa = this._toiDaMau) {
    this._toiDaMau = toiDa;
    const ds = this._dsMau;
    const tomTat = (m) => {
      const coMon = this.THU_MAU.filter((_, i) => (m.ngay[String(i)] || []).some(b => (b.items || []).length));
      return coMon.length ? `Có món: ${coMon.join(', ')}` : 'Chưa soạn món nào';
    };
    zone.innerHTML = `
      <div class="card">
        <div class="muted small" style="line-height:1.6">
          Mỗi thực đơn mẫu là thực đơn của <b>một tuần</b>, Thứ Hai đến Thứ Sáu. Bấm vào một mẫu để mở
          rộng 5 ngày và cân đối món. Nạp tệp Excel vào mẫu bằng nút <b>Nạp Excel</b> (tải tệp của mẫu về để
          có đúng khuôn). Sửa mẫu thì các tuần <b>sắp tới</b> đang dùng mẫu đổi theo; tuần đã qua giữ nguyên.
        </div>
        ${ds.length < toiDa ? `<button class="btn primary block mt-8" id="mn-mau-them">${UI.icon('plus', 18)} Thêm thực đơn mẫu</button>` : ''}
      </div>
      ${ds.length ? ds.map(m => {
    const mo = m.id === this._mauMo;
    return `
        <div class="card" data-the-mau="${UI.esc(m.id)}">
          <button type="button" class="mn-mau-dau" data-mo-mau="${UI.esc(m.id)}" aria-expanded="${mo}">
            <span class="card-title" style="margin:0">${UI.esc(m.ten || `Thực đơn ${m.so}`)} ${UI.badge(`Mẫu ${m.so}`, 'purple')}</span>
            <span class="muted small">${mo ? 'Thu gọn ▲' : 'Mở rộng 5 ngày ▼'}</span>
          </button>
          <div class="muted small" style="margin:6px 0 8px">${UI.esc(tomTat(m))}</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button class="btn sm outline" data-doi-ten="${UI.esc(m.id)}">Đổi tên</button>
            <a class="btn sm outline" href="/api/menu/mau/${encodeURIComponent(m.id)}/excel" data-tai-mau="${UI.esc(m.id)}">📥 Tải Excel</a>
            <button class="btn sm outline" data-nap-mau="${UI.esc(m.id)}">📤 Nạp Excel</button>
          </div>
          ${mo ? '<div class="mt-14" id="mn-mau-soan"></div>' : ''}
        </div>`;
  }).join('') : UI.emptyState('📚', 'Kho chưa có thực đơn mẫu nào. Bấm "Thêm thực đơn mẫu" để soạn mẫu đầu tiên.')}
      <input type="file" id="mn-mau-file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">`;
    const them = document.getElementById('mn-mau-them');
    if (them) them.onclick = () => this.themMau();
    for (const b of zone.querySelectorAll('[data-mo-mau]')) b.onclick = () => this.moRongMau(b.dataset.moMau);
    for (const b of zone.querySelectorAll('[data-doi-ten]')) b.onclick = () => this.doiTenMau(b.dataset.doiTen);
    const oFile = document.getElementById('mn-mau-file');
    for (const b of zone.querySelectorAll('[data-nap-mau]')) {
      b.onclick = () => { this._mauNap = b.dataset.napMau; oFile.click(); };
    }
    oFile.onchange = () => this.napExcelMau(oFile);
    const soan = document.getElementById('mn-mau-soan');
    if (soan) this.veSoanMau(soan);
  },

  // Bấm tên mẫu: mở rộng (gấp mẫu đang mở nếu có), bấm lại là thu gọn.
  moRongMau(id) {
    if (!this.boSoanNeuDongY()) return;
    this._mauMo = this._mauMo === id ? null : id;
    this.veKho(document.getElementById('menu-kho'));
    const the = document.querySelector(`[data-the-mau="${CSS.escape(id)}"]`);
    if (the && this._mauMo) the.scrollIntoView({ block: 'start' });
  },

  // Lưới 5 ngày của mẫu đang mở — cùng lưới với thẻ "Thực đơn tuần".
  veSoanMau(zone) {
    const m = this._dsMau.find(x => x.id === this._mauMo);
    if (!m) return;
    this._mauDangSua = m;
    this._tuan = [0, 1, 2, 3, 4].map(i => {
      const co = m.ngay[String(i)] || [];
      return { date: null, lech: i, meals: JSON.parse(JSON.stringify(co.length ? co : this.BUA_MAC_DINH)) };
    });
    this.veSoanTuan(zone, { cheDo: 'mau' });
  },

  async themMau() {
    if (!this.boSoanNeuDongY()) return;
    try {
      const kq = await API.post('/api/menu/mau', { campusId: this._coSo || '' });
      UI.toast(`Đã thêm ${kq.mau.ten} — gõ món cho từng ngày rồi bấm Lưu`, 'success');
      this._mauMo = kq.mau.id;
      await this.taiKho();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  doiTenMau(id) {
    const m = this._dsMau.find(x => x.id === id);
    if (!m) return;
    UI.modal(`
      <div class="field">
        <label for="mn-mau-ten">Tên thực đơn mẫu</label>
        <input id="mn-mau-ten" maxlength="60" value="${UI.esc(m.ten || '')}" placeholder="VD: Thực đơn 1 — mùa đông">
      </div>
      <button class="btn primary block" id="mn-mau-luu-ten">${UI.icon('check', 18)} Lưu tên</button>`, 'Đổi tên thực đơn mẫu');
    document.getElementById('mn-mau-luu-ten').onclick = async () => {
      if (!this.boSoanNeuDongY()) return;
      try {
        await API.put(`/api/menu/mau/${encodeURIComponent(id)}`, { ten: document.getElementById('mn-mau-ten').value });
        UI.closeModal();
        UI.toast('Đã đổi tên', 'success');
        this.taiKho();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  async luuMau() {
    this.docManHinh();
    const m = this._mauDangSua;
    if (!m) return;
    if (this._tuan.some(ng => ng.meals.some(b => !b.label))) {
      return UI.toast('Mỗi bữa cần có tên bữa — mở "Sửa tên bữa và giờ ăn" để điền nhé', 'error');
    }
    try {
      await API.put(`/api/menu/mau/${encodeURIComponent(m.id)}`, {
        ngay: Object.fromEntries(this._tuan.map(ng => [String(ng.lech), ng.meals])),
      });
      this._dangSoanTuan = false;
      UI.toast(`Đã lưu ${m.ten || `Thực đơn ${m.so}`}`, 'success');
      await this.taiKho();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async napExcelMau(oFile) {
    const f = oFile.files && oFile.files[0];
    oFile.value = '';
    const id = this._mauNap;
    if (!f || !id) return;
    if (!/\.xlsx$/i.test(f.name)) return UI.toast('Cần tệp Excel dạng .xlsx — tải tệp của mẫu này về rồi điền vào đó nhé', 'error');
    if (f.size > 3 * 1024 * 1024) return UI.toast('Tệp quá lớn — tệp thực đơn chỉ vài chục KB', 'error');
    let tep;
    try {
      tep = await new Promise((ok, that) => {
        const r = new FileReader();
        r.onload = () => ok(r.result); r.onerror = () => that(new Error('Không đọc được tệp'));
        r.readAsDataURL(f);
      });
    } catch (err) { return UI.toast(err.message, 'error'); }
    const duong = `/api/menu/mau/${encodeURIComponent(id)}/nap-excel`;
    let xem;
    try { xem = await API.post(duong, { tep }); } catch (err) {
      return UI.modal(`
        <div id="mn-mau-loi" class="card" style="background:var(--danger-tint);line-height:1.6">${UI.esc(err.message)}</div>
        <div class="muted small mt-8">Chưa lưu gì vào thực đơn mẫu.</div>
        <button class="btn outline block mt-14" onclick="UI.closeModal()">Đã hiểu</button>`, 'Chưa nạp được tệp Excel');
    }
    const ds = xem.ngay || [];
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Tệp <b>${UI.esc(f.name)}</b> nạp vào <b>${UI.esc(this.tenMau(id))}</b>: <b>${ds.length}</b> ngày có món.
        Ngày để trống trong tệp giữ nguyên. Xem lại rồi bấm Lưu.
      </div>
      ${(xem.canhBao || []).length ? `<div class="card" style="background:#fff8e1;margin-bottom:10px">
        ${(xem.canhBao || []).map(c => `<div class="small" style="line-height:1.6">• ${UI.esc(c)}</div>`).join('')}</div>` : ''}
      <div id="mn-mau-xem" style="max-height:50vh;overflow:auto">
        ${ds.map(n => `
          <div class="list-row" style="align-items:flex-start">
            <div class="row-main">
              <div class="row-title">${UI.esc(n.thu)}${n.khongDoi ? ' · <span class="muted small">giống mẫu đang có, không đổi</span>' : ''}</div>
              ${n.bua.map(b => `<div class="row-sub"><b>${UI.esc(b.label)}:</b> ${UI.esc(b.items.join(', '))}</div>`).join('')}
            </div>
          </div>`).join('') || '<div class="muted small">Không có ngày nào có món trong tệp.</div>'}
      </div>
      ${ds.length ? `<button class="btn primary block mt-14" id="mn-mau-luu-xl">${UI.icon('check', 18)} Lưu vào thực đơn mẫu</button>` : ''}`,
    'Xem trước thực đơn mẫu từ tệp Excel');
    const luu = document.getElementById('mn-mau-luu-xl');
    if (luu) luu.onclick = async () => {
      luu.disabled = true;
      try {
        const r = await API.post(duong, { tep, luu: true });
        UI.closeModal();
        UI.toast(r.daGhi ? `Đã cập nhật ${r.daGhi} ngày của thực đơn mẫu` : 'Tệp giống hệt mẫu đang có — không đổi gì', 'success');
        // Mở rộng đúng mẫu vừa nạp để cân đối lại ngay.
        this._mauMo = id;
        this.taiKho();
      } catch (err) { luu.disabled = false; UI.toast(err.message, 'error'); }
    };
  },

  // ---- Thực đơn dự kiến THEO THÁNG (Đ264c) ----
  //
  // Góp ý 01/12: *"Thực đơn dự kiến: dựa vào kho thực đơn mẫu để setup thực đơn
  // cho cả tháng."* Chọn tháng → mỗi tuần một mẫu (sẵn theo lịch xoay đang có),
  // "Tự điền xoay vòng" điền tiếp 1 → 2 → 3 → 4 theo thứ tự kho, xem trước cả
  // tháng rồi lưu. Tuần đã qua không đổi được. Lịch xoay dài hạn (Đ260d) vẫn
  // còn, gấp lại ở cuối thẻ cho việc xếp nhiều tháng một lượt.
  _doanSua: null,   // đoạn lịch đang sửa (null = đang đặt đoạn mới)
  _thuTuSoan: [],
  _thang: '',       // 'YYYY-MM' đang xem
  _tuanThang: [],   // [{thuHai, mau, tuLichChung, soNgaySuaRieng, daQua}] từ máy chủ
  _chonThang: {},   // thuHai → mã mẫu đang chọn ('' = không dùng mẫu)
  _mauThang: [],    // mẫu đủ món, để xem trước

  async taiDuKien() {
    const zone = document.getElementById('menu-dukien');
    if (!zone) return;
    zone.innerHTML = '<div class="loading">Đang tải</div>';
    if (!this._thang) this._thang = UI.todayStr().slice(0, 7);
    try {
      const duongThang = this.duongDanCoSo(`/api/menu/du-kien-thang?thang=${encodeURIComponent(this._thang)}`);
      const duongLich = this.duongDanCoSo('/api/menu/lich-xoay');
      const [thang, lich] = await Promise.all([API.get(duongThang), API.get(duongLich)]);
      this._mauThang = thang.mau || [];
      this._tuanThang = thang.tuan || [];
      this._chonThang = Object.fromEntries(this._tuanThang.map(t => [t.thuHai, t.mau && !t.tuLichChung ? t.mau.id : '']));
      this._dsMau = lich.mau || [];
      this._doan = lich.doan || [];
      this._doanSua = null;
      this._thuTuSoan = this._dsMau.map(m => m.id);
      this.veDuKien(zone);
    } catch (err) {
      zone.innerHTML = UI.emptyState('😥', err.message || 'Không tải được thực đơn dự kiến');
    }
  },

  tenThang(t) { return `tháng ${Number(t.slice(5, 7))}/${t.slice(0, 4)}`; },
  congThang(t, n) {
    const d = new Date(Date.UTC(Number(t.slice(0, 4)), Number(t.slice(5, 7)) - 1 + n, 1));
    return d.toISOString().slice(0, 7);
  },

  veDuKien(zone) {
    if (!this._mauThang.length) {
      zone.innerHTML = UI.emptyState('📚', 'Kho chưa có thực đơn mẫu nào — thêm ở thẻ "Kho thực đơn mẫu" trước, rồi quay lại đây xếp tháng.');
      return;
    }
    const tenMau = (m) => m.ten || `Thực đơn ${m.so}`;
    zone.innerHTML = `
      <div class="card" id="mn-thang-the">
        <div class="card-title">🗓️ Thực đơn dự kiến ${UI.esc(this.tenThang(this._thang))}</div>
        <div class="muted small" style="line-height:1.6;margin-bottom:10px">
          Mỗi tuần chọn một thực đơn mẫu trong kho. Lưu xong, thẻ <b>Thực đơn tuần</b> tự lấy món theo mẫu
          của tuần đó; tuần nào cần đổi món thì sửa ngay ở thẻ ấy. Tuần đã qua giữ nguyên món đã ăn.
        </div>
        <div class="mn-chon-tuan">
          <button type="button" class="btn sm outline" id="mn-thang-lui" aria-label="Tháng trước">‹</button>
          <input type="month" id="mn-thang" value="${UI.esc(this._thang)}" aria-label="Chọn tháng">
          <button type="button" class="btn sm outline" id="mn-thang-toi" aria-label="Tháng sau">›</button>
        </div>
        <button type="button" class="btn sm outline mb-8" id="mn-thang-xoay">🔁 Tự điền xoay vòng theo thứ tự kho</button>
        <div id="mn-thang-ds">
          ${this._tuanThang.map(t => `
            <div class="field mn-thang-dong" style="margin:8px 0">
              <label for="mn-tm-${UI.esc(t.thuHai)}">${UI.esc(this.tenTuan(t.thuHai))}${t.daQua ? ' · đã qua' : ''}</label>
              <div style="display:flex;gap:8px;align-items:center">
                <select id="mn-tm-${UI.esc(t.thuHai)}" data-tuan-mau="${UI.esc(t.thuHai)}" style="flex:1;min-width:0" ${t.daQua ? 'disabled' : ''}>
                  <option value="">${t.tuLichChung && t.mau ? `Theo lịch dùng chung (${UI.esc(t.mau.ten)})` : 'Không dùng mẫu'}</option>
                  ${this._mauThang.map(m => `<option value="${UI.esc(m.id)}" ${this._chonThang[t.thuHai] === m.id ? 'selected' : ''}>${UI.esc(tenMau(m))}</option>`).join('')}
                </select>
                <button type="button" class="btn sm outline" data-mo-tuan="${UI.esc(t.thuHai)}">Mở tuần</button>
              </div>
              ${t.soNgaySuaRieng ? `<div class="hint">${UI.esc(String(t.soNgaySuaRieng))} ngày đã sửa riêng ở thẻ Thực đơn tuần — giữ món đã sửa.</div>` : ''}
            </div>`).join('')}
        </div>
        <button class="btn primary block mt-8" id="mn-thang-luu">${UI.icon('check', 18)} Lưu thực đơn dự kiến ${UI.esc(this.tenThang(this._thang))}</button>
      </div>
      <div class="card" id="mn-thang-xem"></div>
      <details class="card" id="mn-lich-the" ${this._lichMo ? 'open' : ''}>
        <summary style="cursor:pointer;font-weight:700">Lịch xoay vòng dài hạn (xếp nhiều tháng một lượt)</summary>
        <div id="mn-lich-xoay" class="mt-8"></div>
      </details>`;
    const doiThang = (t) => { if (t && /^\d{4}-\d{2}$/.test(t)) { this._thang = t; this.taiDuKien(); } };
    document.getElementById('mn-thang-lui').onclick = () => doiThang(this.congThang(this._thang, -1));
    document.getElementById('mn-thang-toi').onclick = () => doiThang(this.congThang(this._thang, 1));
    document.getElementById('mn-thang').onchange = (e) => doiThang(e.target.value);
    for (const s of zone.querySelectorAll('[data-tuan-mau]')) {
      s.onchange = () => { this._chonThang[s.dataset.tuanMau] = s.value; this.veXemThang(); };
    }
    document.getElementById('mn-thang-xoay').onclick = () => this.tuDienXoay(zone);
    document.getElementById('mn-thang-luu').onclick = () => this.luuThang();
    for (const b of zone.querySelectorAll('[data-mo-tuan]')) b.onclick = () => this.moTuan(b.dataset.moTuan);
    const lichThe = document.getElementById('mn-lich-the');
    lichThe.ontoggle = () => { this._lichMo = lichThe.open; };
    this.veXemThang();
    this.veLichXoay();
  },

  // Điền các tuần chưa qua lần lượt theo thứ tự kho, nối tiếp mẫu của tuần liền trước.
  tuDienXoay(zone) {
    const ds = this._mauThang;
    let k = -1;
    for (const t of this._tuanThang) {
      if (t.daQua) { const i = ds.findIndex(m => m.id === this._chonThang[t.thuHai]); if (i >= 0) k = i; continue; }
      if (k < 0) { const i = ds.findIndex(m => m.id === this._chonThang[t.thuHai]); k = i >= 0 ? i : 0; } else k = (k + 1) % ds.length;
      this._chonThang[t.thuHai] = ds[k].id;
    }
    for (const s of zone.querySelectorAll('[data-tuan-mau]')) s.value = this._chonThang[s.dataset.tuanMau] || '';
    this.veXemThang();
    UI.toast('Đã điền xoay vòng — xem trước bên dưới rồi bấm Lưu', 'success');
  },

  // Xem trước cả tháng: mỗi tuần một lưới 5 ngày, món của mẫu đang chọn.
  veXemThang() {
    const o = document.getElementById('mn-thang-xem');
    if (!o) return;
    const o1 = (meals) => (meals || []).filter(b => (b.items || []).length).map(b => `
      <div class="o-xem-bua"><span>${UI.esc(this.MEAL_EMOJI[b.type] || '🍽️')}</span><span class="o-xem-mon">${UI.esc(b.items.join(', '))}</span></div>`).join('')
      || '<div class="muted small">Chưa có món</div>';
    o.innerHTML = `<div class="card-title">Xem trước ${UI.esc(this.tenThang(this._thang))}</div>
      ${this._tuanThang.map(t => {
    const id = this._chonThang[t.thuHai];
    const m = this._mauThang.find(x => x.id === id);
    const chung = !id && t.tuLichChung && t.mau ? t.mau : null;
    return `
        <div class="mn-xem-tuan" data-xem-tuan="${UI.esc(t.thuHai)}">
          <div class="small" style="font-weight:700;margin:10px 0 6px">${UI.esc(this.tenTuan(t.thuHai))} —
            ${m ? UI.esc(m.ten || `Thực đơn ${m.so}`) : (chung ? `${UI.esc(chung.ten)} (lịch dùng chung)` : 'không dùng mẫu')}</div>
          ${m ? `<div class="luoi-tuan luoi-5 luoi-xem">
            ${this.THU_MAU.map((thu, i) => `<div class="o-xem"><div class="o-xem-thu">${thu}</div>${o1(m.ngay[String(i)])}</div>`).join('')}
          </div>` : ''}
        </div>`;
  }).join('')}`;
  },

  async luuThang() {
    const nut = document.getElementById('mn-thang-luu');
    if (nut) nut.disabled = true;
    try {
      await API.put('/api/menu/du-kien-thang', {
        campusId: this._coSo || '', thang: this._thang,
        tuan: this._tuanThang.map(t => ({ thuHai: t.thuHai, mauId: this._chonThang[t.thuHai] || null })),
      });
      UI.toast(`Đã lưu thực đơn dự kiến ${this.tenThang(this._thang)} — các tuần ở thẻ Thực đơn tuần tự lấy theo`, 'success');
      await this.taiDuKien();
    } catch (err) {
      if (nut) nut.disabled = false;
      UI.toast(err.message, 'error');
    }
  },

  // Lịch xoay vòng dài hạn (Đ260d), gấp trong thẻ dự kiến.
  veLichXoay() {
    const zone = document.getElementById('mn-lich-xoay');
    if (!zone) return;
    if (!this._dsMau.length) { zone.innerHTML = ''; return; }
    const sua = this._doanSua;
    const homNay = UI.todayStr();
    const thuTu = this._thuTuSoan.length ? this._thuTuSoan : [this._dsMau[0].id];
    zone.innerHTML = `
      <div id="mn-lich-form">
        <div class="small" style="font-weight:700;margin-bottom:6px">${sua ? '✏️ Sửa đoạn lịch' : 'Đặt lịch xoay vòng'}</div>
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">
          Từ tuần bắt đầu, mỗi tuần dùng một thực đơn theo thứ tự dưới đây; hết lượt thì quay lại thực đơn đầu.
          Ngày bắt đầu giữa tuần thì app tính từ Thứ Hai của tuần đó.
          Những ngày đã qua (tới hôm nay) giữ nguyên thực đơn đã đăng, thực đơn mẫu chỉ áp từ ngày mai.
        </div>
        <div class="grid-2">
          <div class="field" style="margin-bottom:8px"><label for="mn-lich-tu">Từ ngày</label>
            <input type="date" id="mn-lich-tu" value="${UI.esc(sua ? sua.tuNgay : homNay)}"></div>
          <div class="field" style="margin-bottom:8px"><label for="mn-lich-den">Đến ngày</label>
            <input type="date" id="mn-lich-den" value="${UI.esc(sua ? sua.denNgay : '')}"></div>
        </div>
        <label class="small" style="font-weight:700">Thứ tự dùng</label>
        <div id="mn-lich-thu-tu">
          ${thuTu.map((id, i) => `
            <div class="field" style="margin:6px 0;display:flex;gap:8px;align-items:center">
              <span class="small muted" style="min-width:52px">Tuần ${i + 1}</span>
              <select data-thu-tu="${i}" style="flex:1;min-width:0">
                ${this._dsMau.map(m => `<option value="${UI.esc(m.id)}" ${m.id === id ? 'selected' : ''}>${UI.esc(m.ten || `Thực đơn ${m.so}`)}</option>`).join('')}
              </select>
            </div>`).join('')}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px">
          <button class="btn sm outline" id="mn-lich-them-tuan">+ Thêm tuần</button>
          ${thuTu.length > 1 ? '<button class="btn sm outline" id="mn-lich-bot-tuan">− Bớt tuần</button>' : ''}
        </div>
        <div class="grid-2">
          ${sua ? '<button class="btn outline" id="mn-lich-bo-sua">Thôi sửa</button>' : '<span></span>'}
          <button class="btn primary" id="mn-lich-luu">${UI.icon('check', 18)} ${sua ? 'Lưu đoạn lịch' : 'Đặt lịch'}</button>
        </div>
      </div>
      ${this._doan.length ? `<div class="mt-14">
        <div class="small" style="font-weight:700">Các đoạn lịch đang dùng</div>
        ${this._doan.map(d => `
          <div class="list-row" style="align-items:flex-start;flex-wrap:wrap;gap:8px">
            <div class="row-main">
              <div class="row-title">${UI.esc(this.ddmmyyyy(d.tuNgay))} → ${UI.esc(this.ddmmyyyy(d.denNgay))}</div>
              <div class="row-sub">${d.thuTu.map(id => UI.esc(this.tenMau(id))).join(' → ')} → quay lại</div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="btn sm outline" data-sua-doan="${UI.esc(d.id)}">Sửa</button>
              <button class="btn sm outline" data-huy-doan="${UI.esc(d.id)}">Huỷ</button>
            </div>
          </div>`).join('')}
      </div>` : ''}`;
    const docThuTu = () => [...zone.querySelectorAll('[data-thu-tu]')].map(s => s.value);
    document.getElementById('mn-lich-them-tuan').onclick = () => {
      const ds = docThuTu();
      const tiep = this._dsMau[ds.length % this._dsMau.length];
      this._thuTuSoan = [...ds, tiep.id];
      this.giuForm();
    };
    const bot = document.getElementById('mn-lich-bot-tuan');
    if (bot) bot.onclick = () => { this._thuTuSoan = docThuTu().slice(0, -1); this.giuForm(); };
    const boSua = document.getElementById('mn-lich-bo-sua');
    if (boSua) boSua.onclick = () => { this._doanSua = null; this._thuTuSoan = this._dsMau.map(m => m.id); this.veLichXoay(); };
    document.getElementById('mn-lich-luu').onclick = () => this.luuLich(docThuTu());
    for (const b of zone.querySelectorAll('[data-sua-doan]')) {
      b.onclick = () => {
        this._doanSua = this._doan.find(d => d.id === b.dataset.suaDoan) || null;
        this._thuTuSoan = this._doanSua ? [...this._doanSua.thuTu] : [];
        this.veLichXoay();
        document.getElementById('mn-lich-form').scrollIntoView({ block: 'start' });
      };
    }
    for (const b of zone.querySelectorAll('[data-huy-doan]')) b.onclick = () => this.huyLich(b.dataset.huyDoan);
  },

  // Vẽ lại form mà không mất hai ô ngày đang gõ.
  giuForm() {
    const tu = document.getElementById('mn-lich-tu').value;
    const den = document.getElementById('mn-lich-den').value;
    this.veLichXoay();
    document.getElementById('mn-lich-tu').value = tu;
    document.getElementById('mn-lich-den').value = den;
  },

  async luuLich(thuTu) {
    const tuNgay = document.getElementById('mn-lich-tu').value;
    const denNgay = document.getElementById('mn-lich-den').value;
    if (!tuNgay || !denNgay) return UI.toast('Chọn ngày bắt đầu và ngày kết thúc nhé', 'error');
    try {
      // Máy chủ đưa ngày bắt đầu về Thứ Hai của tuần đó: nói ra cho văn phòng biết.
      const tuThuHai = (kq) => (kq && kq.lich && kq.lich.tuNgay && kq.lich.tuNgay !== tuNgay
        ? ` (tính từ Thứ Hai ${this.ddmmyyyy(kq.lich.tuNgay)})` : '');
      if (this._doanSua) {
        const kq = await API.put(`/api/menu/lich-xoay/${encodeURIComponent(this._doanSua.id)}`, { tuNgay, denNgay, thuTu });
        UI.toast(`Đã lưu đoạn lịch${tuThuHai(kq)}`, 'success');
      } else {
        const kq = await API.post('/api/menu/lich-xoay', { campusId: this._coSo || '', tuNgay, denNgay, thuTu });
        UI.toast(`Đã đặt lịch${tuThuHai(kq)} — các tuần trong đoạn tự lấy thực đơn theo thứ tự`, 'success');
      }
      await this.taiDuKien();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async huyLich(id) {
    if (!confirm('Huỷ đoạn lịch này? Tuần đã qua giữ nguyên món đã ăn; các tuần sắp tới thôi lấy từ thực đơn mẫu.')) return;
    try {
      await API.post(`/api/menu/lich-xoay/${encodeURIComponent(id)}/huy`, {});
      UI.toast('Đã huỷ đoạn lịch', 'success');
      await this.taiDuKien();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  // MỞ TỪ TIN BÁO "Thực đơn tuần từ … đã có" (Đ261e): #/menu/tuan/<ngày>. Tin
  // của tuần sau mà mở ra tuần này là gia đình phải tự đi tìm. Gia đình và cô
  // chỉ xem được tuần này và tuần sau — tuần khác thì về tuần này, như máy chủ
  // vẫn trả. Văn phòng mở được tuần bất kỳ (như từ "Thực đơn dự kiến"). Xong
  // thì trả địa chỉ về #/menu: vẽ lại màn (đổi bé…) không kéo về tuần của tin.
  moTuTin(ngay) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(ngay || ''))) {
      const d = UI.parseDate(ngay);
      const thuHai = this.congNgay(ngay, -((d.getDay() + 6) % 7));
      const nay = this.congNgay(UI.todayStr(), -((UI.parseDate(UI.todayStr()).getDay() + 6) % 7));
      const tuanSau = this.congNgay(nay, 7);
      if (this.laQuanTri()) this.tab = 'tuan';
      if (this.laGiaDinh()) {
        // Gia đình chỉ có một tuần — máy chủ chọn; tin mở tuần nào thì Thứ Hai tuần ấy.
        if (thuHai !== nay) this.ngay = 1;
      } else if (thuHai === nay || thuHai === tuanSau) {
        this.week = thuHai === nay ? 0 : 1;
        this._tuanChon = null;
        if (this.week === 1 && !this.laQuanTri()) this.ngay = 1;
      } else if (this.laQuanTri()) this._tuanChon = thuHai;
      else this.week = 0;
    }
    history.replaceState(null, '', '#/menu');
  },

  // MỞ TỪ TIN ĐIỀU CHỈNH (Đ272, phiếu thử 02/12 mục 2): #/menu/ngay/<ngày>. Mở
  // tuần như `moTuTin`, rồi chọn đúng ngày ấy khi tải xong (`load`; người soạn:
  // cuộn tới thẻ ngày) — kể cả lúc trước đó đang xem một ngày khác.
  moTuTinNgay(ngay) {
    this._ngayTuTin = /^\d{4}-\d{2}-\d{2}$/.test(String(ngay || '')) ? String(ngay) : null;
    this.moTuTin(ngay);
  },
  _ngayTuTin: null,

  // Mở thẻ tuần ở đúng một tuần (có thể xa hơn "Tuần sau") để sửa riêng.
  moTuan(thuHai) { return this.chonTuan(thuHai); },
};
