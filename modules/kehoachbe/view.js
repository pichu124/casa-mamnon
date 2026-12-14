// KẾ HOẠCH CỦA BÉ — màn hình.
//
// MÀN NÀY ĐƯỢC ĐO BẰNG SỐ LẦN GÕ, KHÔNG PHẢI BẰNG ĐỘ ĐẦY ĐỦ
//
// Một nhóm 20 bé nhân 5 góc lĩnh vực là 100 ô mỗi tháng. Nếu con đường mặc
// định của màn này là gõ 100 ô thì phân hệ bị bỏ xó sau tháng thứ hai, và cả
// phần "Class Progress" của nhà trường thành một mục chết. Nên ba nút tắt nằm
// NGAY TRÊN ĐẦU, trước cả danh sách bé:
//
//   Chép tháng trước · Đặt cả nhóm · Gửi duyệt cả nhóm
//
// QUY TẮC 2 Ở MÀN NÀY
//
// Phần cuối tháng gọi là "Nhìn lại", không phải "Đánh giá". Năm kết quả dùng
// đúng năm trạng thái của Hành trình học tập, không cái nào màu đỏ, và ô tích
// "Tiếp tục ở tháng sau" là một lựa chọn bình thường chứ không phải dấu hiệu
// một việc đã hỏng.
//
// ĐỢT 2 (phản hồi nhà trường 07/09)
//
//   • Mỗi góc có DANH MỤC BÀI HỌC để cô TÍCH thay vì gõ: bấm một bài là "Học
//     mới", bấm nữa là "Ôn tập", bấm nữa là bỏ tích ("Mở rộng" chỉ còn ở
//     Cambridge — phản hồi 09/12, mục 10). Ô chữ tự do vẫn còn đó cho việc
//     không có trong danh mục.
//   • Kế hoạch ĐÃ DUYỆT thì cô không sửa thẳng: nút "Đề xuất sửa" mở một hộp
//     bắt ghi lý do; quản lý duyệt thì kế hoạch mở lại cho cô sửa.
//   • Nhìn lại từng bài ở HAI mức: "Đã thấy con làm được" và "Tiếp tục cùng
//     con". Bài "tiếp tục" được tích sẵn (ôn tập) khi cô lập tháng sau.
//
// GÓP Ý 06/10 (mục 6)
//
//   • BA TAB THEO CHƯƠNG TRÌNH: Montessori & Kỹ năng sống / Cambridge / Thể
//     chất. Mỗi tab do một cô soạn, tự "Lưu nháp" và tự "Gửi quản lý duyệt" —
//     máy chủ giữ trạng thái riêng từng phần. Tab không phải của cô thì cô xem
//     được, không sửa được.
//   • Chọn BÉ và THÁNG; với Montessori chọn LĨNH VỰC trước rồi mới tới danh
//     sách bài, và bài lọc theo LỨA của bé (3–4, 4–5, 5–6) từ kho bài.
//   • Nhãn "Học mới" đổi thành "Dạy mới" (máy chủ gửi chữ xuống).
//   • Màn duyệt của quản lý xem theo NGÀY / THÁNG / NĂM gửi, gom theo nhóm,
//     duyệt từng bé hoặc cả nhóm; gửi lại bắt buộc ghi lý do và cô được báo.
App.views.kehoachbe = {
  _classId: null,
  _thang: null,
  _data: null,
  _tab: 'lap',
  _ct: null,          // chương trình (tab) đang mở
  _be: '',            // '' = cả nhóm; hoặc mã một bé
  _beVai: null,       // Đ287: mảng mã vài bé đã tích (null = không dùng)
  _goc: {},           // lĩnh vực đang chọn, theo chương trình
  _dy: { ky: 'thang', moc: '', trangThai: 'cho-duyet' },
  _nguoi: null,       // tài khoản mà mọi lựa chọn ở trên thuộc về
  _moNhom: new Map(), // khối bài cô đã tự mở / gập (khoá data-nho → true/false)
  _camThang: false,   // tab Cambridge đang xem kế hoạch THÁNG đã lập trước Đ276
  _blkSo: {},         // block cô đang chọn xem, theo từng bé
  _soBlockCho: 0,     // kế hoạch Cambridge theo block chờ duyệt (số trên tab Duyệt)

  TEN_CT: { 'chu-nhiem': 'Montessori & Kỹ năng sống', 'nuoc-ngoai': 'Cambridge', 'the-chat': 'Thể chất' },
  TEN_CO_CT: { 'chu-nhiem': 'cô phụ trách nhóm', 'nuoc-ngoai': 'cô nước ngoài', 'the-chat': 'cô thể chất' },

  // Vòng bấm của một chip bài học khi máy chủ chưa gửi `nhanMoiTheoCt` (máy
  // chủ đời cũ): bỏ tích → học mới → ôn tập → mở rộng → bỏ tích.
  VONG_NHAN: ['', 'hoc-moi', 'on-tap', 'mo-rong'],
  // Hai mức nhìn lại từng bài — không cái nào đỏ, không cái nào cam.
  MAU_KET_LUAN: { 'da-thay': 'green', 'tiep-tuc': 'blue' },

  // Không cái nào đỏ — cùng luật với phân hệ Hành trình học tập.
  MAU_KET_QUA: {
    'chua-day': 'gray',
    'chua-quan-sat-thay': 'gray',
    'dang-hinh-thanh': 'blue',
    'da-vung': 'green',
    'vuot-troi': 'green',
  },
  MAU_DUYET: {
    nhap: ['Cô đang soạn', 'gray'],
    'cho-duyet': ['Chờ quản lý duyệt', 'orange'],
    'da-duyet': ['Đã duyệt', 'green'],
    'tra-lai': ['Quản lý gửi lại', 'blue'],
  },
  // Kế hoạch Cambridge theo block (Đ276): cùng chữ, không có màu cam — màn
  // block được canh bằng máy là không phần tử nào mang chữ / nền đỏ-cam.
  MAU_DUYET_BLOCK: {
    nhap: ['Cô đang soạn', 'gray'],
    'cho-duyet': ['Chờ quản lý duyệt', 'blue'],
    'da-duyet': ['Đã duyệt', 'green'],
    'tra-lai': ['Quản lý gửi lại', 'purple'],
  },

  laQuanLy() { return App.state.user.role === 'admin'; },

  // "S · Đã vững" — chữ quy ước đọc kèm tên trạng thái (góp ý 06/10, mục 7).
  // Có `ct` thì tra thang của chương trình ấy trước (09/12, mục 9).
  chuMucDo(ma, ct, d = this._data) {
    const t = this.timMucCt(ct, ma, d);
    return t ? (t.chuCai ? `${t.chuCai} · ${t.ten}` : t.ten) : '';
  },

  // THANG THEO CHƯƠNG TRÌNH (09/12, mục 9). Máy chủ đời cũ chưa gửi
  // `mucDoTheoCt` thì dùng bộ mức chung `mucDo` như trước.
  thangCt(ct, d = this._data) {
    const x = d || {};
    return ((x.mucDoTheoCt || {})[ct]) || x.mucDo || [];
  },
  // Một mã ở thang của `ct`; mã ngoài thang (bản cũ) tra bộ chung để vẫn ra chữ.
  timMucCt(ct, ma, d = this._data) {
    if (!ma) return null;
    return this.thangCt(ct, d).find(x => x.ma === ma) || ((d || {}).mucDo || []).find(x => x.ma === ma) || null;
  },
  mauMuc(ma, ct, d = this._data) {
    const t = this.timMucCt(ct, ma, d);
    return (t && t.mau) || this.MAU_KET_QUA[ma] || 'gray';
  },
  // Nút chọn mức: mức đang dùng của thang, cộng mức ô đang mang sẵn dù đã ẩn
  // hay nằm ngoài thang — bỏ nó đi thì lưu lại là xoá mất lựa chọn cũ.
  nutMucCt(ct, dang, d = this._data) {
    const ds = this.chonDuoc(this.thangCt(ct, d), dang);
    const cu = dang && !ds.some(t => t.ma === dang) ? this.timMucCt(ct, dang, d) : null;
    return (cu ? ds.concat(cu) : ds).map(t => ({ ma: t.ma, chu: t.chuCai ? `${t.chuCai} · ${t.ten}` : t.ten }));
  },
  // Chọn mức thì "Tiếp tục ở tháng sau" tự chọn theo vai của mức; cô đổi được.
  TIEP_THEO_VAI: { 'day-moi': 'hoc-moi', 'on-tap': 'on-tap', 'hoan-thanh': '' },

  // Ô chọn mức (Đ271): mức đang dùng, cộng mức nhà trường đã ẩn nếu ô đang
  // mang sẵn đúng mức ấy — bỏ nó đi thì lưu lại là xoá mất lựa chọn cũ.
  chonDuoc(ds, dang) {
    return (ds || []).filter(t => !t.an || t.ma === dang);
  },

  // Diễn giải từng mức đang dùng, đọc ngay chỗ chọn (Đ271).
  bangDienGiai(ds) {
    const co = (ds || []).filter(t => !t.an && t.dienGiai);
    return co.length ? `<div class="small kb-dien-giai" style="line-height:1.6;margin-bottom:12px">${co.map(t =>
      `<div><b>${UI.esc(t.chuCai ? `${t.chuCai} · ${t.ten}` : t.ten)}</b> — ${UI.esc(t.dienGiai)}</div>`).join('')}</div>` : '';
  },

  ten(ds, ma) {
    const t = (ds || []).find(x => x.ma === ma);
    return t ? t.ten : '';
  },

  async render(root, params) {
    // LỰA CHỌN CỦA NGƯỜI TRƯỚC KHÔNG SANG NGƯỜI SAU (góp ý 20/10, N8). Đối
    // tượng này sống suốt phiên trang, mà đăng xuất không tải lại trang: cô A
    // chọn nhóm của mình, đăng xuất, cô B đăng nhập trên cùng máy là màn hỏi
    // nhóm của cô A và nhận "Không có quyền xem kế hoạch của nhóm này".
    const nguoi = App.state.user.id;
    if (this._nguoi !== nguoi) {
      this._nguoi = nguoi;
      this._classId = null;
      this._thang = null;
      this._tab = 'lap';
      this._ct = null;
      this._be = '';
      this._beVai = null;
      this._goc = {};
      this._dy = { ky: 'thang', moc: '', trangThai: 'cho-duyet' };
      this._moNhom = new Map();
      this._camThang = false;
      this._blkSo = {};
      this._soBlockCho = 0;
    }
    // `#/kehoachbe/duyet` mở thẳng màn duyệt (tin báo cho quản lý trỏ vào đây).
    if (params && params[0] === 'duyet' && this.laQuanLy()) this._tab = 'duyet';
    this._thang = this._thang || UI.todayStr().slice(0, 7);
    // Đứng ở tab Duyệt thì danh sách duyệt tự ghi số lên tab — khỏi hỏi hai lần.
    const demTab = this.laQuanLy() && this._tab !== 'duyet';
    const [d, soChoDuyet] = await Promise.all([
      this.napNhom(),
      demTab ? this.demChoDuyet() : null,
      demTab ? this.demBlockCho() : null,
    ]);
    this._data = d;
    this._classId = d.classId || this._classId;

    if (!d.classId) {
      root.innerHTML = UI.pageHeader('Kế hoạch của bé')
        + UI.emptyState('🧭', 'Cô chưa phụ trách nhóm nào nên chưa lập kế hoạch được.');
      return;
    }

    // Tab chương trình: giữ tab đang mở; lần đầu thì mở đúng tab của cô.
    const dsCt = (d.chuongTrinhTab || []).map(t => t.ma);
    if (!dsCt.includes(this._ct)) {
      this._ct = (d.ctCuaToi && dsCt.includes(d.ctCuaToi)) ? d.ctCuaToi
        : ((d.ctDuocSua || [])[0] || dsCt[0] || null);
    }
    if (this._be && !(d.danhSach || []).some(x => x.studentId === this._be)) this._be = '';
    // Vài bé đã chọn (Đ287): bé đã chuyển nhóm / thôi học thì bỏ khỏi danh sách.
    if (this._beVai) {
      this._beVai = this._beVai.filter(id => (d.danhSach || []).some(x => x.studentId === id));
      if (!this._beVai.length) this._beVai = null;
    }

    root.innerHTML = `
      ${UI.pageHeader('Kế hoạch của bé')}
      ${this.laQuanLy() ? `
        <div class="seg" id="kb-tabs">
          <button class="${this._tab === 'lap' ? 'active' : ''}" data-tab="lap">Lập kế hoạch</button>
          <button class="${this._tab === 'duyet' ? 'active' : ''}" data-tab="duyet">${UI.esc(this.nhanTabDuyet(soChoDuyet))}</button>
          <button class="${this._tab === 'baihoc' ? 'active' : ''}" data-tab="baihoc">Kho bài học</button>
        </div>` : ''}

      ${this._tab === 'lap' || !this.laQuanLy() ? `
      <div class="card">
        <div class="grid-2">
          <div class="field" style="margin:0">
            <label>Tháng</label>
            <input type="month" id="kb-thang" value="${UI.esc(this._thang)}">
          </div>
          ${(d.nhom || []).length > 1 ? `
            <div class="field" style="margin:0">
              <label>Nhóm</label>
              <select id="kb-nhom">
                ${(d.nhom || []).map(c => `<option value="${UI.esc(c.id)}" ${c.id === d.classId ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}
              </select>
            </div>` : ''}
        </div>
        <div class="field mt-8" style="margin-bottom:0">
          <label>Bé</label>
          <select id="kb-be">${this.htmlChonBe(d)}</select>
        </div>
        <div class="muted small mt-8" id="kb-tong" style="line-height:1.6">${this.htmlTong(d.tong)}</div>
        ${d.classId ? `<a class="btn outline block mt-8" id="kb-xuat-excel" href="#" download>📤 Xuất Excel để in</a>` : ''}
      </div>` : ''}

      <div id="kb-than"></div>`;

    const oThang = document.getElementById('kb-thang');
    if (oThang) oThang.onchange = (e) => { this._thang = e.target.value; App.route(); };
    const sel = document.getElementById('kb-nhom');
    // Đổi nhóm thì về màn block như mở mới (Đ280): lối tháng Cambridge cũ đang
    // mở là của nhóm trước.
    if (sel) sel.onchange = (e) => { this._classId = e.target.value; this._be = ''; this._beVai = null; this._camThang = false; App.route(); };
    const selBe = document.getElementById('kb-be');
    // Đổi bé vẽ lại từ bản đã lưu — hỏi như nút đổi tab, không thì mọi chip
    // cô vừa bấm mà chưa Lưu nháp mất im lặng (vòng rà Đ232).
    if (selBe) {
      selBe.onchange = (e) => {
        const chon = e.target.value;
        e.target.value = this.giaTriChonBe();
        if (chon === '__da-chon') return;
        // "Chọn vài bé…" (Đ287, phản hồi 14/12): mở danh sách tích bé; hỏi
        // "đang sửa dở" lúc bấm Xong, đóng danh sách thì không mất gì.
        if (chon === '__chon-vai') { this.moChonVaiBe(); return; }
        if (this.dangSuaDo() && !confirm('Cô đang sửa dở mà chưa bấm Lưu nháp.\n\nĐổi bé sẽ mất phần vừa sửa. Cô vẫn đổi chứ?')) return;
        // Lối kế hoạch tháng Cambridge cũ đang mở cho MỘT bé: đổi sang bé khác
        // thì về màn block như chọn thẳng bé đó (thử thay trường K10). Từ danh
        // sách cả nhóm của lối tháng chọn một bé thì vẫn ở lối tháng.
        if (this._be) this._camThang = false;
        this._be = chon;
        this._beVai = null;
        // Dựng lại danh sách: bỏ dòng "N bé đã chọn" cũ (vòng rà Đ287).
        e.target.innerHTML = this.htmlChonBe(this._data);
        e.target.value = this.giaTriChonBe();
        this.veLap(document.getElementById('kb-than'));
      };
    }
    // Xuất Excel (09/12, mục 11): cả nhóm, hoặc đúng bé đang chọn.
    const xuat = document.getElementById('kb-xuat-excel');
    if (xuat) {
      xuat.onclick = () => {
        xuat.href = `/api/kehoachbe/xuat-excel?classId=${encodeURIComponent(d.classId)}&thang=${encodeURIComponent(this._thang)}`
          + (this._be ? `&studentId=${encodeURIComponent(this._be)}` : '')
          + (this._beVai ? `&studentIds=${encodeURIComponent(this._beVai.join(','))}` : '');
      };
    }
    const tabs = document.getElementById('kb-tabs');
    // Tab Duyệt có địa chỉ riêng (#/kehoachbe/duyet) để tin báo mở thẳng vào
    // đó; hai tab kia về #/kehoachbe — không thì địa chỉ cũ kéo màn về tab Duyệt.
    if (tabs) for (const b of tabs.querySelectorAll('button')) {
      b.onclick = () => {
        this._tab = b.dataset.tab;
        const muon = this._tab === 'duyet' ? '#/kehoachbe/duyet' : '#/kehoachbe';
        if (location.hash !== muon) location.hash = muon; else App.route();
      };
    }

    const than = document.getElementById('kb-than');
    if (this.laQuanLy() && this._tab === 'duyet') return this.veDuyet(than);
    if (this.laQuanLy() && this._tab === 'baihoc') return this.veBaiHoc(than);
    return this.veLap(than);
  },

  // Nhóm đang nhớ mà máy chủ trả 403 — cô vừa bị gỡ khỏi nhóm đó trong lúc
  // app còn mở (N8) — thì bỏ nó và để máy chủ chọn nhóm đầu tiên cô được phân.
  async napNhom() {
    const qThang = `thang=${encodeURIComponent(this._thang)}`;
    if (this._classId) {
      try {
        return await API.get(`/api/kehoachbe?classId=${encodeURIComponent(this._classId)}&${qThang}`);
      } catch (err) {
        if (err.status !== 403) throw err;
        this._classId = null;
        this._be = '';
        this._beVai = null;
      }
    }
    return API.get(`/api/kehoachbe?${qThang}`);
  },

  // SỐ TRÊN TAB "DUYỆT" HỎI ĐÚNG CÂU CỦA DANH SÁCH DUYỆT (góp ý 20/10, N7).
  // Trước đây tab đếm một nhóm và một tháng kế hoạch đang chọn ở tab Lập kế
  // hoạch, còn danh sách gom mọi nhóm theo ngày gửi: tab "Duyệt (0)" mở ra
  // một bé đang chờ. Nay cả hai cùng gọi `urlDuyet`.
  urlDuyet(trangThai) {
    const dy = this._dy;
    const homNay = UI.todayStr();
    if (!dy.moc) dy.moc = dy.ky === 'ngay' ? homNay : dy.ky === 'thang' ? homNay.slice(0, 7) : homNay.slice(0, 4);
    return `/api/kehoachbe/cho-duyet?ky=${encodeURIComponent(dy.ky)}&moc=${encodeURIComponent(dy.moc)}&trangThai=${encodeURIComponent(trangThai)}`;
  },
  // Đếm hỏng thì tab chỉ thiếu con số — không kéo cả màn Lập kế hoạch đổ theo.
  async demChoDuyet() {
    try { return (await API.get(this.urlDuyet('cho-duyet'))).tong; } catch (_) { return null; }
  },
  // Kế hoạch Cambridge theo block chờ duyệt (Đ276). Hỏng thì coi như 0 — tab
  // chỉ thiếu phần đó.
  async demBlockCho() {
    try { this._soBlockCho = (await API.get('/api/kehoachbe/block/cho-duyet')).tong || 0; } catch (_) { this._soBlockCho = 0; }
  },
  // Cộng đề xuất sửa đang chờ và kế hoạch block đang chờ — đúng những thứ màn
  // duyệt hiện ra.
  nhanTabDuyet(soChoDuyet) {
    if (soChoDuyet == null) return 'Duyệt';
    return `Duyệt (${soChoDuyet + (((this._data || {}).tong || {}).deXuatCho || 0) + (this._soBlockCho || 0)})`;
  },
  // DÒNG ĐẾM DƯỚI Ô "BÉ" — đếm theo trạng thái duyệt của đúng loại kế hoạch
  // đang mở (phản hồi 09/12, mục 7): tab Cambridge theo block đếm kế hoạch
  // block của block đang học, các tab còn lại đếm kế hoạch tháng.
  htmlTong(t) {
    return `${UI.esc(String(t.soBe))} bé · chưa lập ${UI.esc(String(t.chuaLap))} ·
      chờ duyệt ${UI.esc(String(t.choDuyet))} · đã duyệt ${UI.esc(String(t.daDuyet))}
      ${t.traLai ? ` · quản lý gửi lại ${UI.esc(String(t.traLai))}` : ''}`;
  },
  datTong(t) {
    const o = document.getElementById('kb-tong');
    if (o && t) o.innerHTML = this.htmlTong(t);
  },
  // Bé không học Cambridge (nhà trẻ) hoặc chưa rõ lứa không có kế hoạch block
  // để lập — không tính vào "chưa lập".
  tongBlock(l) {
    const ds = l.be || [];
    const hoc = ds.filter(b => !b.khongHoc && !b.chuaRoLua);
    const dem = (tt) => hoc.filter(b => b.ke && b.ke.trangThai === tt).length;
    return { soBe: ds.length, chuaLap: hoc.filter(b => !b.ke).length, choDuyet: dem('cho-duyet'), daDuyet: dem('da-duyet'), traLai: dem('tra-lai') };
  },
  datSoTabDuyet(soChoDuyet) {
    const b = document.querySelector('#kb-tabs [data-tab="duyet"]');
    if (b) b.textContent = this.nhanTabDuyet(soChoDuyet);
  },

  // Bài học của một góc (danh mục đang bật).
  baiCuaGoc(ma) {
    return ((this._data || {}).baiHoc || []).filter(b => b.gocLinhVuc === ma);
  },

  // Góc của chương trình đang mở, đúng thứ tự máy chủ gửi.
  gocCuaCt(ct) {
    const t = ((this._data || {}).chuongTrinhTab || []).find(x => x.ma === ct);
    const ma = t ? (t.goc || []).map(g => g.ma) : [];
    return ((this._data || {}).gocLinhVuc || []).filter(g => ma.includes(g.ma));
  },

  duocSuaCt(ct) {
    return ((this._data || {}).ctDuocSua || []).includes(ct);
  },

  // Bé có phần chương trình này không (chủ dự án 03/12: nhà trẻ không học
  // Cambridge). Bản cũ còn nội dung ở phần đó thì vẫn hiện để đọc. Máy chủ đời
  // cũ chưa gửi `ctCuaBe` thì như trước — mọi phần.
  beCoCt(x, ct) {
    const p = x.ke && x.ke.chuongTrinh ? x.ke.chuongTrinh[ct] : null;
    return !x.ctCuaBe || x.ctCuaBe.includes(ct) || !!(p && p.coNoiDung);
  },
  // Cambridge lập theo BLOCK (Đ276) khi trường đã nạp lộ trình Cambridge theo
  // tuần. Chưa nạp thì kế hoạch block không có một mục tiêu nào, nên tab giữ
  // lối lập theo tháng từ kho bài như trước — cài bản mới không làm tab trống.
  coLoTrinhCam() {
    return ((this._data || {}).loTrinh || []).length > 0;
  },
  // Bé có kế hoạch tháng phần Cambridge đã lập (có nội dung, hoặc đã gửi).
  coCamThang(x) {
    const p = x.ke && x.ke.chuongTrinh ? x.ke.chuongTrinh['nuoc-ngoai'] : null;
    return !!p && (!!p.coNoiDung || p.trangThai !== 'nhap');
  },
  // ================= Chọn bé: cả nhóm · vài bé · một bé (Đ287) =================
  //
  // Phản hồi 14/12: "bổ sung thêm lựa chọn 2 hoặc nhiều bé cùng lúc. Hiện tại
  // đang chỉ có chọn cả lớp, hoặc 1 người". `_be` là một bé; `_beVai` là mảng
  // mã bé đã tích (null = không dùng). Hai thứ không cùng lúc có giá trị.
  beDuocChon(x) {
    if (this._be) return x.studentId === this._be;
    return !this._beVai || this._beVai.includes(x.studentId);
  },
  giaTriChonBe() {
    return this._be || (this._beVai ? '__da-chon' : '');
  },
  // Chữ cho nút và tiêu đề: "cả nhóm" hoặc "3 bé đã chọn".
  chuNhomChon() {
    return this._beVai ? `${this._beVai.length} bé đã chọn` : 'cả nhóm';
  },
  // Gửi kèm đường tắt / gửi duyệt khi đang chọn vài bé.
  thamSoBeVai() {
    return this._beVai ? { studentIds: this._beVai.slice() } : {};
  },
  htmlChonBe(d) {
    const ten = (this._beVai || []).map(id => ((d.danhSach || []).find(x => x.studentId === id) || {}).hoTen).filter(Boolean);
    return `
      <option value="" ${!this._be && !this._beVai ? 'selected' : ''}>Cả nhóm (${UI.esc(String(d.tong.soBe))} bé)</option>
      ${this._beVai ? `<option value="__da-chon" selected>${UI.esc(`${ten.length} bé đã chọn: ${ten.join(', ')}`)}</option>` : ''}
      ${(d.danhSach || []).length > 1 ? `<option value="__chon-vai">${this._beVai ? 'Chọn lại các bé…' : 'Chọn vài bé…'}</option>` : ''}
      ${(d.danhSach || []).map(x => `<option value="${UI.esc(x.studentId)}" ${x.studentId === this._be ? 'selected' : ''}>${UI.esc(x.hoTen)}</option>`).join('')}`;
  },
  moChonVaiBe() {
    const d = this._data || {};
    const dangChon = this._beVai || (this._be ? [this._be] : []);
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Tích các bé cô muốn lập kế hoạch cùng lúc. Đường tắt (chép tháng trước, đặt một kế hoạch chung),
        Lưu nháp và Gửi duyệt chỉ áp dụng cho các bé đã tích.
      </div>
      <div class="flex" style="gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <button type="button" class="btn sm outline" id="kb-vai-het">Tích cả nhóm</button>
        <button type="button" class="btn sm outline" id="kb-vai-bo">Bỏ tích hết</button>
      </div>
      <div id="kb-vai-ds">
        ${(d.danhSach || []).map(x => `
          <label class="list-row" style="gap:10px;cursor:pointer">
            <input type="checkbox" class="kb-vai-be" value="${UI.esc(x.studentId)}" ${dangChon.includes(x.studentId) ? 'checked' : ''}
              style="width:28px;height:28px;margin:0;flex:none">
            <span class="row-main" style="min-width:0">${UI.esc(x.hoTen)}</span>
          </label>`).join('')}
      </div>
      <button class="btn primary block mt-14" id="kb-vai-xong">${UI.icon('check', 18)} Xong</button>
    `, 'Chọn vài bé');
    const o = () => [...document.querySelectorAll('.kb-vai-be')];
    document.getElementById('kb-vai-het').onclick = () => o().forEach(c => { c.checked = true; });
    document.getElementById('kb-vai-bo').onclick = () => o().forEach(c => { c.checked = false; });
    document.getElementById('kb-vai-xong').onclick = () => {
      const ids = o().filter(c => c.checked).map(c => c.value);
      if (!ids.length) return UI.toast('Cô tích ít nhất một bé nhé', 'error');
      if (this.dangSuaDo() && !confirm('Cô đang sửa dở mà chưa bấm Lưu nháp.\n\nĐổi bé sẽ mất phần vừa sửa. Cô vẫn đổi chứ?')) return;
      UI.closeModal();
      // Một bé thì như chọn thẳng bé đó; tích đủ cả nhóm thì là "Cả nhóm".
      const soBe = (d.danhSach || []).length;
      this._camThang = false;
      if (ids.length === 1) { this._be = ids[0]; this._beVai = null; }
      else if (ids.length === soBe) { this._be = ''; this._beVai = null; }
      else { this._be = ''; this._beVai = ids; }
      const sel = document.getElementById('kb-be');
      if (sel) { sel.innerHTML = this.htmlChonBe(d); sel.value = this.giaTriChonBe(); }
      this.veLap(document.getElementById('kb-than'));
    };
  },

  // Tab của màn: máy chủ đã bỏ phần cả nhóm không học; đang xem một bé thì chỉ
  // phần bé đó có.
  tabHien() {
    const d = this._data || {};
    const x = this._be && (d.danhSach || []).find(y => y.studentId === this._be);
    // Đang chọn vài bé (Đ287): chỉ phần mà ít nhất một bé đã chọn có học —
    // mấy bé nhà trẻ thì không hiện tab Cambridge trống.
    const vai = !x && this._beVai ? (d.danhSach || []).filter(y => this.beDuocChon(y)) : null;
    return (d.chuongTrinhTab || []).filter(t => (x ? this.beCoCt(x, t.ma)
      : (!vai || !vai.length || vai.some(y => this.beCoCt(y, t.ma)))));
  },

  // Phần `ct` của bé chỉ đọc trên màn lập: bé không học phần này nữa (nhà trẻ
  // với Cambridge, 03/12), cô không soạn phần này, hoặc phần đã gửi / đã duyệt.
  khoaCt(x, ct) {
    const p = this.ttCt(x.ke, ct);
    return (!!x.ctCuaBe && !x.ctCuaBe.includes(ct)) || !this.duocSuaCt(ct)
      || (!!p && p.trangThai !== 'nhap' && p.trangThai !== 'tra-lai');
  },

  // Trạng thái MỘT phần của bản kế hoạch. Máy chủ đời cũ chưa gửi
  // `chuongTrinh` thì về trạng thái chung của cả bản.
  ttCt(k, ct) {
    if (!k) return null;
    return (k.chuongTrinh && k.chuongTrinh[ct]) || {
      trangThai: k.trangThai, guiLuc: k.guiLuc, nguoiDuyetTen: k.nguoiDuyetTen, duyetLuc: k.duyetLuc,
      yKienDuyet: k.yKienDuyet, capNhatLuc: k.capNhatLuc, coNoiDung: true,
    };
  },

  // ================= Màn lập kế hoạch =================
  veLap(than) {
    const d = this._data;
    const tabs = this.tabHien();
    if (tabs.length && !tabs.some(t => t.ma === this._ct)) {
      this._ct = (tabs.find(t => this.duocSuaCt(t.ma)) || tabs[0]).ma;
    }
    const ct = this._ct;
    const sua = this.duocSuaCt(ct);
    const goc = this.gocCuaCt(ct);
    if (!goc.some(g => g.ma === this._goc[ct])) this._goc[ct] = (goc[0] || {}).ma || '';
    const thanhTab = `
      <div class="seg" id="kb-ct" role="tablist" aria-label="Chương trình" style="overflow-x:auto">
        ${tabs.map(t => `
          <button class="${t.ma === ct ? 'active' : ''}" data-ct="${UI.esc(t.ma)}" role="tab"
            aria-selected="${t.ma === ct ? 'true' : 'false'}">${UI.esc(this.TEN_CT[t.ma] || t.chuongTrinh || t.ten)}</button>`).join('')}
      </div>`;
    const ganTab = () => {
      for (const b of than.querySelectorAll('#kb-ct [data-ct]')) {
        b.onclick = () => {
          if (b.dataset.ct === this._ct) return;
          if (this.dangSuaDo() && !confirm('Cô đang sửa dở mà chưa bấm Lưu nháp.\n\nSang tab khác sẽ mất phần vừa sửa. Cô vẫn sang chứ?')) return;
          this._ct = b.dataset.ct;
          this.veLap(than);
        };
      }
    };
    this.datTong(d.tong);
    if (ct === 'nuoc-ngoai' && !this._camThang && this.coLoTrinhCam()) {
      than.innerHTML = `${thanhTab}<div id="kb-blk"></div>`;
      ganTab();
      this._mocSua = this.anhChup();
      this.veCamBlock(document.getElementById('kb-blk'));
      return;
    }
    // Kế hoạch tháng Cambridge đã lập trước Đ276: chỉ những bé có bản đó.
    const thangCu = ct === 'nuoc-ngoai' && this._camThang && this.coLoTrinhCam();
    const ds = (d.danhSach || []).filter(x => this.beDuocChon(x) && this.beCoCt(x, ct)
      && (!thangCu || this.coCamThang(x)));
    const motBe = !!this._be;
    const nhomChon = this.chuNhomChon();
    // Mọi bé trên màn chỉ đọc (đã duyệt / chờ duyệt) thì Lưu nháp và Gửi duyệt
    // không có gì để làm — sửa bản đã duyệt đi qua nút "Đề xuất sửa" của thẻ bé.
    const coBeSua = ds.some(x => !this.khoaCt(x, ct));

    than.innerHTML = `
      ${thanhTab}

      ${thangCu ? `
        <div class="card" id="kb-cam-thang-the">
          <div class="muted small" style="line-height:1.6">
            Cambridge nay lập theo block. Đây là kế hoạch tháng ${UI.esc(this.thangSo(this._thang))} đã lập trước, giữ để đọc và hoàn tất.
          </div>
          <button class="btn outline block mt-8" id="kb-cam-block">Về kế hoạch Cambridge theo block</button>
        </div>
        ${ds.length ? '' : '<div class="card"><div class="muted small">Bé này chưa có kế hoạch tháng Cambridge trong tháng đang xem.</div></div>'}` : ''}

      ${sua ? '' : `
        <div class="card"><div class="muted small" style="line-height:1.6">
          Phần <b>${UI.esc(this.TEN_CT[ct] || '')}</b> do ${UI.esc(this.TEN_CO_CT[ct] || 'cô khác')} của nhóm soạn và gửi duyệt.
          Cô xem được để nắm bé đang học gì, không sửa ở đây.
        </div></div>`}

      ${goc.length > 1 ? `
        <div class="card">
          <div class="field" style="margin:0">
            <label>Lĩnh vực</label>
            <select id="kb-goc">
              ${goc.map(g => `<option value="${UI.esc(g.ma)}" ${g.ma === this._goc[ct] ? 'selected' : ''}>${UI.esc(g.ten)}</option>`).join('')}
            </select>
          </div>
          <div class="muted small mt-8" style="line-height:1.6">
            Chọn lĩnh vực trước, rồi bấm bài cho từng bé: bấm một lần là
            ${this.nhanMoi(ct).map(m => `<b>${UI.esc(this.tenNhan(m))}</b>`).join(', lần nữa là ')}, lần nữa là bỏ.
            Bài đã lọc theo lứa tuổi của bé.
          </div>
        </div>` : ''}

      ${sua && !motBe && !thangCu ? `
        <div class="card" id="kb-duong-tat">
          <div class="card-title">Đường tắt cho ${UI.esc(nhomChon)}</div>
          <button class="btn outline block" id="kb-chep">${UI.icon('plus', 16)} Chép phần này của tháng ${UI.esc(this.thangSo(d.thangTruoc))}</button>
          <button class="btn outline block mt-8" id="kb-ca-nhom">${UI.icon('edit', 16)} Đặt một kế hoạch cho ${UI.esc(nhomChon)}</button>
        </div>` : ''}

      ${ds.map(x => this.theBe(x)).join('')}

      ${coBeSua ? `
        <button class="btn primary block mt-14" id="kb-luu">${UI.icon('check', 18)} Lưu nháp${motBe ? '' : ` ${UI.esc(nhomChon)}`}</button>
        <button class="btn outline block mt-8" id="kb-gui">${UI.icon('send', 16)} Gửi quản lý duyệt${motBe ? '' : ` ${UI.esc(nhomChon)}`}</button>` : ''}`;

    ganTab();
    const veBlock = document.getElementById('kb-cam-block');
    if (veBlock) {
      veBlock.onclick = () => {
        if (this.dangSuaDo() && !confirm('Cô đang sửa dở mà chưa bấm Lưu nháp.\n\nVề kế hoạch theo block sẽ mất phần vừa sửa. Cô vẫn về chứ?')) return;
        this._camThang = false;
        this.veLap(than);
      };
    }
    const selGoc = document.getElementById('kb-goc');
    if (selGoc) selGoc.onchange = () => { this._goc[ct] = selGoc.value; this.hienGoc(than); };
    const chep = document.getElementById('kb-chep');
    if (chep) chep.onclick = () => this.chepThangTruoc();
    const caNhom = document.getElementById('kb-ca-nhom');
    if (caNhom) caNhom.onclick = () => this.moDatCaNhom();
    const gui = document.getElementById('kb-gui');
    if (gui) gui.onclick = () => this.guiDuyet();
    const luu = document.getElementById('kb-luu');
    if (luu) luu.onclick = () => this.luuCaNhom();
    for (const b of than.querySelectorAll('[data-nhin-lai]')) {
      b.onclick = () => this.moNhinLai(b.dataset.nhinLai);
    }
    for (const b of than.querySelectorAll('[data-rut-lai]')) {
      b.onclick = () => this.rutLai(b.dataset.rutLai);
    }
    for (const b of than.querySelectorAll('[data-de-xuat]')) {
      b.onclick = () => this.moDeXuat(b.dataset.deXuat);
    }
    this.gangChip(than);
    this.ganNho(than);
    this.hienGoc(than);
    this._mocSua = this.anhChup();
  },

  // Chỉ hiện vùng của lĩnh vực đang chọn. Vùng khác vẫn nằm trong trang (ẩn)
  // để lúc Lưu nháp gom đủ mọi bài của chương trình — không gửi thiếu là không
  // xoá nhầm bài cô đã tích ở lĩnh vực khác.
  hienGoc(vung) {
    const chon = this._goc[this._ct];
    for (const el of vung.querySelectorAll('.kb-vung')) {
      el.style.display = el.dataset.goc === chon || this.gocCuaCt(this._ct).length <= 1 ? '' : 'none';
    }
  },

  // Ảnh chụp mọi ô và chip đang có — để biết cô có sửa dở gì không.
  anhChup() {
    return [...document.querySelectorAll('.kb-o')].map(o => o.value).join('\u0001')
      + '\u0002' + [...document.querySelectorAll('.kb-bai')].map(c => c.dataset.nhan || '').join('\u0001')
      + '\u0002' + [...document.querySelectorAll('#kb-blk-ghi-chu')].map(o => o.value).join('');
  },
  dangSuaDo() {
    return this._mocSua !== undefined && this.anhChup() !== this._mocSua;
  },

  // CHIP BÀI HỌC — gắn sự kiện SAU khi vẽ, không nhét dữ liệu vào onclick.
  gangChip(vung) {
    for (const c of vung.querySelectorAll('.kb-bai')) {
      c.onclick = () => this.datChip(c, this.nhanSau(this._ct, c.dataset.nhan));
    }
    // CHỌN NHANH CẢ TUẦN của lộ trình Cambridge (Đ275): tích "Dạy mới" cho
    // mục tiêu của tuần đó trong khối — chip đã có nhãn thì giữ nguyên.
    for (const s of vung.querySelectorAll('select.kb-chon-tuan')) {
      s.onchange = () => {
        const lan = this.lanCuaKe(s.dataset.lua, s.dataset.con);
        const t = lan && lan.tuan.find(x => x.id === s.value);
        s.value = '';
        if (!t) return;
        let n = 0;
        for (const c of (s.closest('.kb-khoi') || vung).querySelectorAll('.kb-bai')) {
          if (!c.dataset.nhan && t.ids.includes(c.dataset.bai)) { this.datChip(c, 'hoc-moi'); n++; }
        }
        // Chọn liền nhiều tuần: thông báo mới thay thông báo trước, không
        // xếp thành cột dài (UI.toast là tệp dùng chung — không sửa ở đó).
        if (this._baoChonTuan) this._baoChonTuan.remove();
        UI.toast(n ? `Đã tích ${n} mục tiêu của ${t.nhan} — bấm Lưu nháp để giữ`
          : `Mục tiêu của ${t.nhan} đã được tích từ trước`, n ? 'success' : '');
        this._baoChonTuan = (document.getElementById('toast-zone') || {}).lastElementChild || null;
      };
    }
  },

  // Làn lộ trình (lứa, môn) của màn lập — khoá `loTrinh` máy chủ gửi kèm.
  lanCuaKe(lua, con) {
    return ((this._data || {}).loTrinh || []).find(l => l.lua === lua && l.linhVucCon === con) || null;
  },
  // Lứa để chọn nhanh theo tuần: lứa của bé; ở "Đặt cả nhóm" chỉ khi cả nhóm
  // cùng đúng một lứa mẫu giáo.
  luaLoTrinh(be) {
    const ds = (this._data || {}).danhSach || [];
    if (be !== '*') return (ds.find(x => x.studentId === be) || {}).lua || '';
    const lua = [...new Set(ds.filter(x => this.beDuocChon(x)).map(x => x.lua || ''))];
    return lua.length === 1 && lua[0] && lua[0] !== '0-3' ? lua[0] : '';
  },

  tenNhan(ma) { return this.ten((this._data || {}).nhanBai, ma); },

  // Nhãn chọn MỚI được ở chương trình `ct` (09/12, mục 10: Montessori & KNS
  // và Thể chất chỉ còn Dạy mới, Ôn tập). Vòng bấm = bỏ tích + các nhãn đó.
  // Chip đang mang nhãn đã bỏ ("Mở rộng" lưu từ trước) không có trong vòng,
  // nên bấm một lần là về bỏ tích — bấm tiếp là Dạy mới như mọi chip.
  nhanMoi(ct) {
    const theoCt = ((this._data || {}).nhanMoiTheoCt || {})[ct];
    return theoCt || this.VONG_NHAN.slice(1);
  },
  nhanSau(ct, dang) {
    const vong = ['', ...this.nhanMoi(ct)];
    return vong[(vong.indexOf(dang || '') + 1) % vong.length];
  },
  // "dạy mới, ôn tập hoặc mở rộng" — viết thường, theo đúng nhãn của `ct`.
  chuNhanMoi(ct) {
    const ten = this.nhanMoi(ct).map(m => this.tenNhan(m).toLowerCase());
    return ten.length > 1 ? `${ten.slice(0, -1).join(', ')} hoặc ${ten[ten.length - 1]}` : ten.join('');
  },

  datChip(c, nhan) {
    c.dataset.nhan = nhan;
    c.className = `btn sm kb-bai ${nhan ? 'primary' : 'outline'}`;
    c.textContent = nhan ? `${c.dataset.ten} · ${this.tenNhan(nhan)}` : c.dataset.ten;
  },

  // Chip rộng cả hàng, chữ dài thì xuống dòng (góp ý 20/10, N4) — kiểu đặt
  // trong `style` vì `datChip` ghi đè `className` mỗi lần bấm.
  chip(be, bai, nhan) {
    return `<button type="button" class="btn sm kb-bai ${nhan ? 'primary' : 'outline'}"
      style="flex:1;min-width:0;white-space:normal;justify-content:flex-start;text-align:left"
      data-be="${UI.esc(be)}" data-bai="${UI.esc(bai.id)}" data-ten="${UI.esc(bai.ten)}" data-nhan="${UI.esc(nhan || '')}"
      ${bai.moTa ? `title="${UI.esc(bai.moTa)}"` : ''}>${UI.esc(nhan ? `${bai.ten} · ${this.tenNhan(nhan)}` : bai.ten)}</button>`;
  },

  // Bài của một góc dành cho bé này: đúng lứa của bé theo `luaApDung` (máy chủ
  // giữ luật duy nhất cho bài chưa gắn lứa), cộng bài bé ĐÃ được tích dù khác
  // lứa — không giấu thứ đã lập.
  //
  // Bài đã tích mà văn phòng ẨN khỏi kho sau đó (kho trên màn chỉ có bài đang
  // dùng) vẫn phải có chip: không có chip thì lần Lưu nháp kế tiếp không gửi
  // bài ấy và máy chủ xoá nó khỏi kế hoạch — kèm cả phần nhìn lại (vòng rà
  // Đ232). Chip dựng từ chính dòng đã tích (tên, góc).
  baiChoBe(goc, x, daTich) {
    const kho = this.baiCuaGoc(goc);
    const ds = kho.filter(b => !x.lua || b.luaApDung.includes(x.lua)
      || daTich.some(t => t.baiHocId === b.id));
    // Bài cơ sở đã tắt môn (góp ý 18/11) cũng rơi vào đây: kho không còn, chip
    // vẫn có và vẫn nằm đúng mục con của nó.
    const daAn = daTich.filter(t => t.gocLinhVuc === goc && t.ten && !kho.some(b => b.id === t.baiHocId))
      .filter((t, i, a) => a.findIndex(y => y.baiHocId === t.baiHocId) === i)
      .map(t => ({ id: t.baiHocId, ten: t.ten, gocLinhVuc: goc, linhVucCon: t.linhVucCon || '', lua: [] }));
    return ds.concat(daAn);
  },

  // KHỐI BÀI THEO LĨNH VỰC CON (góp ý 20/10, N1). Góc có mục con (Cambridge,
  // Thể chất) chia theo đúng thứ tự máy chủ khai, bài chưa xếp mục dồn vào
  // khối cuối; góc Montessori là một khối. Bài mang mục con của góc khác coi
  // như chưa xếp — cùng luật với đường sắp xếp ở máy chủ.
  //
  // Đ275: ở Cambridge, mục tiêu lộ trình xếp theo thứ tự tuần (`thuTuLoTrinh`),
  // bài khác và mục chưa xếp tuần ở cuối, giữ thứ tự cũ. Kho bài gọi với
  // `theoLoTrinh: false` — ở đó thứ tự là thứ tự gửi cho /bai-hoc/sap-xep.
  khoiBai(goc, ds, lvc, { theoLoTrinh = true } = {}) {
    const con = (lvc || []).filter(c => c.gocLinhVuc === goc);
    const cua = b => (con.some(c => c.ma === b.linhVucCon) ? b.linhVucCon : '');
    const vi = b => (b.thuTuLoTrinh == null ? Infinity : b.thuTuLoTrinh);
    const xep = theoLoTrinh && goc === 'cambridge'
      ? ds.map((b, i) => [b, i]).sort((a, c) => (vi(a[0]) === vi(c[0]) ? a[1] - c[1] : vi(a[0]) - vi(c[0]))).map(x => x[0])
      : ds;
    return con.map(c => ({ ma: c.ma, ten: c.ten, ds: xep.filter(b => cua(b) === c.ma) }))
      .concat([{ ma: '', ten: con.length ? 'Chưa xếp mục' : '', ds: xep.filter(b => !cua(b)) }]);
  },
  coMucCon(goc, lvc) {
    return (lvc || []).some(c => c.gocLinhVuc === goc);
  },
  // Mở / gập theo lần cô bấm gần nhất; chưa bấm thì theo `moSan`.
  moKhoi(nho, moSan) {
    return this._moNhom.has(nho) ? this._moNhom.get(nho) : moSan;
  },
  ganNho(vung) {
    for (const el of vung.querySelectorAll('details[data-nho]')) {
      el.addEventListener('toggle', () => this._moNhom.set(el.dataset.nho, el.open));
    }
  },

  // Danh sách chip để tích, mỗi bài một hàng có số thứ tự (N4). Khối gập vẫn
  // vẽ ĐỦ chip vào trang: Lưu nháp gom mọi `.kb-bai`, thiếu chip nào là máy
  // chủ xoá bài đó khỏi kế hoạch. Khối có bài đã tích / đang gợi ý thì mở sẵn.
  //
  // Mục tiêu lộ trình Cambridge hiện mã trước câu ("2Mn.01 · …") — chỉ ở màn
  // của cô; gia đình chỉ đọc câu (chủ dự án 03/12). Khối có lộ trình thì thêm ô
  // "Chọn nhanh cả tuần…" (sự kiện gắn trong `gangChip`).
  //
  // Đ281 (phản hồi 09/12, mục 12–13), chỉ ở màn từng bé: bài mà lần nhìn lại
  // gần nhất ở mức hoàn thành và tháng này chưa tích thì vào khối "Bài đã hoàn
  // thành" gập sẵn — chỉ đọc, KHÔNG phải chip (không gửi khi Lưu, nên không xoá
  // gì), KHÔNG ghi số bài (QUY TẮC 4). Bài đã tích tháng này vẫn là chip. Bên
  // trái mỗi bài: các tháng đã dạy mới / ôn tập và mức gần nhất, chữ trung tính.
  veKhoiChon(nho, goc, ds0, be, nhanSan) {
    const lvc = (this._data || {}).linhVucCon;
    const ls = be === '*' ? {} : this.lichSuBaiCua(be);
    const daXong = ds0.filter(b => (ls[b.id] || {}).hoanThanh && !nhanSan(b.id));
    const ds = daXong.length ? ds0.filter(b => !daXong.includes(b)) : ds0;
    const khoi = this.khoiBai(goc, ds, lvc).filter(k => k.ds.length);
    const hang = k => k.ds.map((b, i) => {
      const chip = this.chip(be, b.maMucTieu ? { ...b, ten: `${b.maMucTieu} · ${b.ten}` } : b, nhanSan(b.id));
      const lsChu = this.chuLichSuBai(ls[b.id]);
      return `
      <div class="kb-dong-bai" style="display:flex;gap:8px;align-items:${lsChu ? 'flex-start' : 'center'};margin-bottom:6px">
        <span class="muted small kb-stt" style="flex:none;min-width:22px;text-align:right${lsChu ? ';padding-top:8px' : ''}">${i + 1}.</span>
        ${lsChu ? `<div style="flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:2px 10px;align-items:center">
          <div class="muted small kb-ls-bai" style="flex:1 1 180px;min-width:0;line-height:1.5;overflow-wrap:anywhere">${UI.esc(lsChu)}</div>
          <div style="flex:2 1 240px;min-width:0;display:flex">${chip}</div>
        </div>` : chip}
      </div>`;
    }).join('');
    const khoiXong = this.veBaiDaXong(nho, goc, daXong, ls);
    if (!this.coMucCon(goc, lvc)) return khoi.map(hang).join('') + khoiXong;
    const lua = goc === 'cambridge' ? this.luaLoTrinh(be) : '';
    // Lối kế hoạch tháng Cambridge cũ (Đ277) chỉ hoàn tất phần đã lập: không
    // có "Chọn nhanh cả tuần" — chọn tuần là thêm mục mới, máy chủ không nhận.
    const chiPhanCu = goc === 'cambridge' && this._ct === 'nuoc-ngoai' && this._camThang && this.coLoTrinhCam();
    const chonTuan = (k) => {
      if (chiPhanCu) return '';
      const lan = lua && k.ma ? this.lanCuaKe(lua, k.ma) : null;
      if (!lan || !lan.tuan.length) return '';
      return `
        <div class="field" style="margin:2px 0 8px">
          <select class="kb-chon-tuan" data-lua="${UI.esc(lua)}" data-con="${UI.esc(k.ma)}" aria-label="Chọn nhanh cả tuần của ${UI.esc(k.ten)}">
            <option value="">Chọn nhanh cả tuần…</option>
            ${lan.tuan.map((t, i) => `<option value="${UI.esc(t.id)}">${i + 1}. ${UI.esc(t.nhan)}</option>`).join('')}
          </select>
        </div>`;
    };
    return khoi.map((k) => {
      const khoa = `${nho}|${goc}|${k.ma}`;
      const mo = this.moKhoi(khoa, khoi.length === 1 || k.ds.some(b => nhanSan(b.id)));
      return `
        <details class="kb-khoi" data-nho="${UI.esc(khoa)}" ${mo ? 'open' : ''} style="margin-bottom:6px">
          <summary style="cursor:pointer;padding:8px 0;font-weight:600">${UI.esc(k.ten)} <span class="muted small" style="font-weight:400">· ${UI.esc(String(k.ds.length))} bài</span></summary>
          ${chonTuan(k)}
          ${hang(k)}
        </details>`;
    }).join('') + khoiXong;
  },

  lichSuBaiCua(be) {
    return (((this._data || {}).danhSach || []).find(x => x.studentId === be) || {}).lichSuBai || {};
  },

  // "T9, T10: ôn tập · T11: dạy mới · Gần nhất: M · Thành thạo" — tháng liền
  // nhau cùng nhãn gộp một cụm. Chưa có lịch sử thì chuỗi rỗng.
  chuLichSuBai(x) {
    if (!x || !(x.thang || []).length) return '';
    const cum = [];
    for (const t of x.thang) {
      const nhan = this.tenNhan(t.nhan).toLowerCase() || t.nhan;
      const cuoi = cum[cum.length - 1];
      const thg = `T${Number(String(t.thang).slice(5, 7))}`;
      if (cuoi && cuoi.nhan === nhan) cuoi.thang.push(thg);
      else cum.push({ nhan, thang: [thg] });
    }
    const phan = cum.map(c => `${c.thang.join(', ')}: ${c.nhan}`);
    const g = x.ganNhat;
    if (g && (g.chuCai || g.ten)) phan.push(`Gần nhất: ${[g.chuCai, g.ten].filter(Boolean).join(' · ')}`);
    return phan.join(' · ');
  },

  // Khối "Bài đã hoàn thành" của một góc — gập sẵn, chỉ đọc, không có số bài.
  veBaiDaXong(nho, goc, ds, ls) {
    if (!ds.length) return '';
    const khoa = `${nho}|${goc}|da-xong`;
    return `
      <details class="kb-da-xong" data-nho="${UI.esc(khoa)}" ${this.moKhoi(khoa, false) ? 'open' : ''}
        style="margin:4px 0 8px;border-top:1px dashed var(--line)">
        <summary style="cursor:pointer;padding:8px 0;font-weight:600">Bài đã hoàn thành</summary>
        <div class="muted small" style="line-height:1.5;margin-bottom:6px">Chỉ để xem lại. Muốn dạy lại bài nào, cô chọn
          "Ôn tập ở tháng sau" ở phần nhìn lại tháng trước.</div>
        ${ds.map(b => {
          const lsChu = this.chuLichSuBai(ls[b.id]);
          return `
          <div class="kb-bai-xong small" data-bai="${UI.esc(b.id)}" style="line-height:1.5;padding:4px 0;overflow-wrap:anywhere">
            <span style="font-weight:600">${UI.esc(b.maMucTieu ? `${b.maMucTieu} · ${b.ten}` : b.ten)}</span>${
              lsChu ? ` <span class="muted">— ${UI.esc(lsChu)}</span>` : ''}</div>`;
        }).join('')}
      </details>`;
  },

  // "Tháng 10/2026" từ "2026-10".
  tenThang(thang) {
    const [n, t] = String(thang || '').split('-');
    return t ? `Tháng ${Number(t)}/${n}` : String(thang || '');
  },
  // "10/2026" từ "2026-10" — đứng sau chữ "tháng" giữa câu (Đ261e: màn và tin
  // không còn in dạng máy "2026-10").
  thangSo(thang) {
    const [n, t] = String(thang || '').split('-');
    return t ? `${Number(t)}/${n}` : String(thang || '');
  },

  // VIỆC KHÁC CÁC THÁNG TRƯỚC (góp ý 20/10, N3) — chỉ phần của tab đang mở.
  // Đ281 (09/12, mục 13): lịch sử từng BÀI đã chuyển sang cột bên trái mỗi bài
  // (`chuLichSuBai`); ở đây chỉ còn các dòng "Việc khác" cô gõ tay.
  veLichSu(x, maGoc) {
    const ds = (x.lichSu || []).map(t => ({
      thang: t.thang,
      trangThai: t.trangThai,
      muc: (t.muc || []).filter(m => maGoc.includes(m.gocLinhVuc) && m.noiDung),
    })).filter(t => t.muc.length);
    if (!ds.length) return '';
    return `
      <details class="kb-lich-su" ${this._be ? 'open' : ''} style="margin-top:8px;border-top:1px solid var(--line);padding-top:4px">
        <summary style="cursor:pointer;padding:6px 0;font-weight:600" class="small">Việc khác các tháng trước</summary>
        ${ds.map(t => `
          <div class="small" style="line-height:1.6;margin-bottom:6px">
            <b>${UI.esc(this.tenThang(t.thang))}</b>${t.trangThai === 'da-duyet' ? '' : ' <span class="muted">· chưa duyệt</span>'}:
            ${t.muc.map(m => UI.esc(m.noiDung)).join('; ')}
          </div>`).join('')}
      </details>`;
  },

  theBe(x) {
    const d = this._data;
    const ct = this._ct;
    const k = x.ke;
    const p = this.ttCt(k, ct);
    const goc = this.gocCuaCt(ct);
    const maGoc = goc.map(g => g.ma);
    const tt = p && (p.coNoiDung || p.trangThai !== 'nhap')
      ? (this.MAU_DUYET[p.trangThai] || ['', 'gray']) : ['Chưa lập', 'gray'];
    const khongHoc = !!x.ctCuaBe && !x.ctCuaBe.includes(ct);
    const khoa = this.khoaCt(x, ct);
    const muc = k ? (k.muc || []).filter(m => maGoc.includes(m.gocLinhVuc)) : [];

    const baiDaTich = k ? (k.baiHoc || []).filter(b => maGoc.includes(b.gocLinhVuc)) : [];
    // Bé chưa có bản — hoặc PHẦN NÀY chưa ai soạn (vòng rà Đ232): bài "Tiếp
    // tục cùng con" của tháng gần nhất được TÍCH SẴN đúng nhãn cô chọn. Chỉ
    // tích trên màn — chưa ghi gì cho tới khi cô bấm Lưu.
    const goiY = !k ? (x.goiY || null)
      : (p && !p.coNoiDung && p.trangThai === 'nhap' ? (x.goiYPhanTrong || null) : null);
    const goiYCt = goiY ? (goiY.baiHoc || []).filter(b => maGoc.includes(b.gocLinhVuc)) : [];
    const nhanSan = (baiId) => {
      const t = baiDaTich.find(b => b.baiHocId === baiId);
      if (t) return t.nhan;
      const g = goiYCt.find(b => b.baiHocId === baiId);
      return g ? (g.nhan || 'on-tap') : '';
    };

    // Đ277: kế hoạch tháng Cambridge lập trước Đ276 (lối "Xem kế hoạch tháng
    // Cambridge đã lập") chỉ hoàn tất phần ĐÃ CÓ — máy chủ từ chối thêm mục
    // Cambridge mới cho bé thuộc lứa đã có lộ trình block. Màn không mời tích
    // bài mới, không tích sẵn gợi ý, không mở ô "Việc khác" còn trống; ô đã
    // có chữ chỉ đọc (máy chủ coi chữ đã sửa là mục mới — vòng rà Đ277).
    const chiPhanCu = ct === 'nuoc-ngoai' && this._camThang && this.coLoTrinhCam();
    const oGoc = (g) => {
      const m = muc.find(y => y.gocLinhVuc === g.ma);
      const gt = m ? m.noiDung : '';
      const ds = chiPhanCu
        ? this.baiChoBe(g.ma, x, baiDaTich).filter(b => baiDaTich.some(t => t.baiHocId === b.id))
        : this.baiChoBe(g.ma, x, baiDaTich.concat(goiYCt));
      if (khoa) {
        const bg = baiDaTich.filter(b => b.gocLinhVuc === g.ma);
        if (!gt && !bg.length) return `<div class="kb-vung" data-goc="${UI.esc(g.ma)}"></div>`;
        const dsBai = (ds) => `<div class="small" style="line-height:1.7">${ds.map((b, i) =>
          `${i + 1}. ${UI.esc(b.ten)} <span class="muted">· ${UI.esc(this.tenNhan(b.nhan))}</span>${
            b.mucDo ? ` ${UI.badge(this.chuMucDo(b.mucDo, ct), this.mauMuc(b.mucDo, ct))}`
              : (b.ketQua ? ` ${UI.badge(this.ten(d.ketLuanBai, b.ketQua), this.MAU_KET_LUAN[b.ketQua] || 'gray')}` : '')}${
            b.tiepTuc ? ` <span class="muted small">· ${UI.esc(this.ten(d.tiepTuc, b.tiepTuc).toLowerCase())}</span>` : ''}`).join('<br>')}</div>`;
        // Góp ý 18/11: phần Cambridge / Thể chất đã khoá cũng chia theo mục
        // con (Maths, Let's Explore…), đánh số riêng từng mục — như cô
        // Montessori chia theo lĩnh vực.
        const theoMuc = this.coMucCon(g.ma, d.linhVucCon)
          ? this.khoiBai(g.ma, bg, d.linhVucCon).filter(kh => kh.ds.length).map(kh => `
            <div class="small kb-muc-con" style="font-weight:600;margin-top:6px">${UI.esc(kh.ten)}</div>${dsBai(kh.ds)}`).join('')
          : (bg.length ? dsBai(bg) : '');
        return `
          <div class="list-row kb-vung" data-goc="${UI.esc(g.ma)}"><div class="row-main">
            <div class="row-sub">${UI.esc(g.ten)}</div>
            ${theoMuc}
            ${gt ? `<div class="row-title" style="font-weight:400">${UI.esc(gt)}</div>` : ''}
            ${m && m.ketQua ? `<div class="row-sub">${UI.esc(this.chuMucDo(m.ketQua, ct) || this.ten(d.ketQua, m.ketQua))}${m.tiepTucThangSau ? ' · tiếp tục ở tháng sau' : ''}</div>` : ''}
          </div></div>`;
      }
      return `
        <div class="field kb-vung" data-goc="${UI.esc(g.ma)}" style="margin-bottom:8px">
          <label>${UI.esc(g.ten)}${x.lua ? ` <span class="muted" style="font-weight:400">· ${
            x.lua === '0-3' ? 'bài cho nhóm nhà trẻ' : `bài cho lứa ${UI.esc(x.lua.replace('-', '–'))} tuổi`}</span>` : ''}</label>
          ${ds.length ? `<div style="margin-bottom:6px">${this.veKhoiChon(x.studentId, g.ma, ds, x.studentId, nhanSan)}</div>`
            : (chiPhanCu ? '' : '<div class="muted small" style="margin-bottom:6px">Kho chưa có bài cho lứa này — văn phòng thêm ở mục Kho bài học.</div>')}
          ${chiPhanCu && !gt ? '' : `<input class="kb-o" data-be="${UI.esc(x.studentId)}" data-goc="${UI.esc(g.ma)}"
            value="${UI.esc(gt)}" placeholder="Việc khác — gia đình sẽ đọc dòng này khi đã duyệt"${chiPhanCu ? ' readonly' : ''}>`}
          ${chiPhanCu ? '<div class="muted small">Chỉ hoàn tất phần đã lập. Mục tiêu Cambridge mới lập ở kế hoạch theo block.</div>' : ''}
        </div>`;
    };
    // Đề xuất của ĐÚNG phần này; máy chủ đời cũ chưa có khoá theo phần thì
    // dùng đề xuất của cả bản như trước.
    const dx = k && (k.deXuatTheoCt ? k.deXuatTheoCt[ct] : k.deXuat);
    const suaDuoc = this.duocSuaCt(ct);

    return `
      <div class="card">
        <div class="list-row" style="border-bottom:none;padding-top:0">
          ${UI.avatar(x.avatar, 40)}
          <div class="row-main">
            <div class="row-title">${UI.esc(x.hoTen)}</div>
            ${p && p.nguoiDuyetTen && p.duyetLuc ? `<div class="row-sub">${UI.esc(p.nguoiDuyetTen)} · ${UI.esc(UI.timeAgo(p.duyetLuc))}</div>` : ''}
          </div>
          ${UI.badge(tt[0], tt[1])}
        </div>

        ${khongHoc ? `
          <div class="small muted" style="line-height:1.6;margin-bottom:8px">
            Nhóm nhà trẻ nay không học phần ${UI.esc(this.TEN_CT[ct] || '')} — đây là bản đã lập từ trước, giữ lại để cô đọc.
          </div>` : ''}

        ${p && p.trangThai === 'tra-lai' && p.yKienDuyet ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px;margin-bottom:10px">
            Quản lý gửi lại: ${UI.esc(p.yKienDuyet)}
          </div>` : ''}

        ${goiYCt.length ? `
          <div class="small muted" style="line-height:1.6;margin-bottom:8px">
            ${UI.esc(this.tenThang(goiY.tuThang))} cô ghi <b>Tiếp tục ở tháng sau</b>: ${UI.esc(goiYCt.map(b => b.ten).join(', '))}
            — đã tích sẵn đúng lựa chọn của cô (${UI.esc(this.chuNhanMoi(ct))}), cô bỏ tích được.
          </div>` : ''}

        ${dx && dx.trangThai === 'cho-duyet' ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px;margin-bottom:10px">
            Đề xuất sửa đang chờ quản lý: ${UI.esc(dx.lyDo)}
          </div>` : ''}
        ${dx && dx.trangThai === 'tu-choi' && p && p.trangThai === 'da-duyet' ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px;margin-bottom:10px">
            Quản lý chưa đồng ý mở lại: ${UI.esc(dx.yKien || '')}
          </div>` : ''}

        ${goc.map(g => oGoc(g)).join('')}

        ${this.veLichSu(x, maGoc)}

        ${k && suaDuoc ? `
          <div class="grid-2 mt-8">
            <button class="btn outline" data-nhin-lai="${UI.esc(k.id)}">${UI.icon('star', 16)} Nhìn lại cuối tháng</button>
            ${p && p.trangThai === 'cho-duyet'
              ? `<button class="btn danger-soft" data-rut-lai="${UI.esc(k.id)}">Rút lại để sửa</button>`
              : (p && p.trangThai === 'da-duyet' && !(dx && dx.trangThai === 'cho-duyet')
                ? `<button class="btn outline" data-de-xuat="${UI.esc(k.id)}">${UI.icon('edit', 16)} Đề xuất sửa</button>`
                : '<span></span>')}
          </div>` : ''}
      </div>`;
  },

  // ĐỀ XUẤT SỬA KẾ HOẠCH ĐÃ DUYỆT — lý do là bắt buộc, đúng lời nhà trường.
  //
  // Góp ý 18/11: hộp hiện LẠI ĐỦ danh sách đã duyệt của phần này để cô sửa
  // ngay trên đó (Dạy mới → Ôn tập, bỏ bài), thêm bài từ kho, sửa "Việc khác".
  // Bản sửa đi kèm đề xuất; quản lý đồng ý thì bản đó thay bản đã duyệt.
  //
  // Mọi ô của hộp mang class `kb-dx-*` và chỉ tra TRONG HỘP — không dùng
  // `.kb-bai` / `.kb-o` của màn lập: `luuCaNhom` và `anhChup` gom hai class đó
  // trên cả trang, thêm chip vào hộp là làm lệch cả hai.
  moDeXuat(keId) {
    const d = this._data;
    const ct = this._ct;
    const x = (d.danhSach || []).find(y => y.ke && y.ke.id === keId);
    if (!x) return;
    const goc = this.gocCuaCt(ct);
    const maGoc = goc.map(g => g.ma);
    const lvc = d.linhVucCon;
    const daDuyet = (x.ke.baiHoc || []).filter(b => maGoc.includes(b.gocLinhVuc));
    const mucCu = (x.ke.muc || []).filter(m => maGoc.includes(m.gocLinhVuc));
    // Nhãn chọn được của phần này, cộng nhãn bài đang mang (đã lưu "Mở rộng"
    // từ trước thì vẫn thấy đúng và giữ được).
    const nhanBai = d.nhanBai || [];
    const moi = this.nhanMoi(ct);
    const chonNhan = (b) => `
      <div class="field" style="margin:0;flex:none;width:150px">
        <select class="kb-dx-nhan" data-bai="${UI.esc(b.baiHocId)}" aria-label="${UI.esc(b.ten)}">
          ${nhanBai.filter(n => moi.includes(n.ma) || n.ma === b.nhan).map(n => `<option value="${UI.esc(n.ma)}" ${n.ma === b.nhan ? 'selected' : ''}>${UI.esc(n.ten)}</option>`).join('')}
          <option value="">Bỏ bài này</option>
        </select>
      </div>`;
    const dongDaDuyet = (ds) => ds.map((b, i) => `
      <div class="kb-dx-dong" style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
        <span class="muted small" style="flex:none;min-width:22px;text-align:right">${i + 1}.</span>
        <span style="flex:1;min-width:0">${UI.esc(b.ten)}</span>
        ${chonNhan(b)}
      </div>`).join('');
    // Chia theo mục con như màn lập; góc Montessori là một khối mang tên góc.
    const theoKhoi = (g, ds, ve) => (this.coMucCon(g.ma, lvc)
      ? this.khoiBai(g.ma, ds, lvc).filter(k => k.ds.length)
        .map(k => `<div class="small" style="font-weight:600;margin:6px 0 4px">${UI.esc(k.ten)}</div>${ve(k.ds)}`).join('')
      : ve(ds));
    const chipThem = (ds) => ds.map(b => `
      <button type="button" class="btn sm outline kb-dx-them" data-bai="${UI.esc(b.id)}" data-ten="${UI.esc(b.ten)}" data-nhan=""
        style="width:100%;white-space:normal;justify-content:flex-start;text-align:left;margin-bottom:6px">${UI.esc(b.ten)}</button>`).join('');
    const khoiGoc = goc.map(g => {
      const cua = daDuyet.filter(b => b.gocLinhVuc === g.ma);
      const conLai = this.baiChoBe(g.ma, x, daDuyet).filter(b => !daDuyet.some(t => t.baiHocId === b.id));
      const mucGoc = mucCu.filter(m => m.gocLinhVuc === g.ma);
      return `
        <div class="kb-dx-goc" style="border-top:1px solid var(--line);padding-top:8px;margin-top:8px">
          <div class="small" style="font-weight:700">${UI.esc(g.ten)}</div>
          ${cua.length ? theoKhoi(g, cua, dongDaDuyet) : '<div class="muted small">Chưa có bài nào ở góc này.</div>'}
          ${conLai.length ? `
            <details class="kb-dx-kho" style="margin-top:4px">
              <summary style="cursor:pointer;padding:6px 0" class="small">Thêm bài ${UI.esc(g.ten)} <span class="muted">· ${UI.esc(String(conLai.length))} bài trong kho</span></summary>
              ${theoKhoi(g, conLai, chipThem)}
            </details>` : ''}
          ${(mucGoc.length ? mucGoc : [{ noiDung: '' }]).map(m => `
            <div class="field" style="margin:8px 0 0">
              <input class="kb-dx-muc" data-goc="${UI.esc(g.ma)}" value="${UI.esc(m.noiDung)}" aria-label="Việc khác · ${UI.esc(g.ten)}"
                placeholder="Việc khác — gia đình sẽ đọc dòng này khi đã duyệt">
            </div>`).join('')}
        </div>`;
    }).join('');
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:12px">
        Phần <b>${UI.esc(this.TEN_CT[ct] || '')}</b> của bé ${UI.esc(x.hoTen)} quản lý đã duyệt. Cô sửa ngay trên danh sách
        dưới đây (đổi nhãn, bỏ bài, thêm bài) và ghi <b>vì sao</b>. Quản lý đồng ý thì bản này thay bản đã duyệt;
        gia đình vẫn thấy bản cũ tới lúc đó.
      </div>
      <div class="field">
        <label>Lý do</label>
        <textarea id="kb-dx-lydo" rows="2" placeholder="Ví dụ: bé nghỉ ốm hai tuần, bài Gậy số chưa kịp bắt đầu"></textarea>
      </div>
      ${khoiGoc}
      <button class="btn primary block mt-14" id="kb-dx-gui">${UI.icon('send', 16)} Gửi đề xuất cho quản lý</button>
    `, 'Đề xuất sửa kế hoạch');
    const hop = document.getElementById('modal-overlay');
    if (!hop) return;
    // Bấm chip thêm: cùng vòng nhãn của phần này như màn lập.
    for (const c of hop.querySelectorAll('.kb-dx-them')) {
      c.onclick = () => {
        const nhan = this.nhanSau(ct, c.dataset.nhan);
        c.dataset.nhan = nhan;
        c.classList.toggle('primary', !!nhan);
        c.classList.toggle('outline', !nhan);
        c.textContent = nhan ? `${c.dataset.ten} · ${this.tenNhan(nhan)}` : c.dataset.ten;
      };
    }
    hop.querySelector('#kb-dx-gui').onclick = async () => {
      const lyDo = hop.querySelector('#kb-dx-lydo').value.trim();
      if (!lyDo) return UI.toast('Cô ghi rõ lý do nhé — quản lý đọc dòng này để quyết', 'error');
      const baiHoc = [
        ...[...hop.querySelectorAll('.kb-dx-nhan')].filter(o => o.value).map(o => ({ baiHocId: o.dataset.bai, nhan: o.value })),
        ...[...hop.querySelectorAll('.kb-dx-them')].filter(c => c.dataset.nhan).map(c => ({ baiHocId: c.dataset.bai, nhan: c.dataset.nhan })),
      ];
      const muc = [...hop.querySelectorAll('.kb-dx-muc')].map(o => ({ gocLinhVuc: o.dataset.goc, noiDung: o.value.trim() }))
        .filter(m => m.noiDung);
      if (!baiHoc.length && !muc.length) return UI.toast('Bản sửa cần còn ít nhất một bài hoặc một việc', 'error');
      try {
        await API.post(`/api/kehoachbe/${encodeURIComponent(keId)}/de-xuat`, { lyDo, chuongTrinh: ct, ban: { baiHoc, muc } });
        UI.toast('Đã gửi đề xuất. Quản lý đồng ý thì bản này thay bản đã duyệt; gia đình vẫn thấy bản cũ tới lúc đó', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // LƯU NHÁP phần của chương trình đang mở. `im` = gọi từ nút Gửi duyệt: không
  // báo "chưa sửa gì" và không vẽ lại màn — nút Gửi lo phần đó.
  async luuCaNhom({ im = false } = {}) {
    const ct = this._ct;
    const theoBe = new Map();
    const layBe = (be) => {
      if (!theoBe.has(be)) {
        // Gửi kèm dấu thời gian của bản đã NẠP VỀ (null khi bé chưa có bản
        // nào) — máy chủ so nó để ảnh chụp màn hình cũ của cô này không đè
        // lên phần cô kia vừa lưu.
        const x = ((this._data || {}).danhSach || []).find(y => y.studentId === be);
        const mucCu = (x && x.ke && x.ke.muc) || [];
        const baiCu = (x && x.ke && x.ke.baiHoc) || [];
        const p = x && x.ke ? this.ttCt(x.ke, ct) : null;
        theoBe.set(be, {
          studentId: be,
          // Mốc của ĐÚNG PHẦN chương trình này (máy chủ so theo phần).
          capNhatLucGoc: x && x.ke ? (p ? (p.capNhatLuc || null) : (x.ke.capNhatLuc || null)) : null,
          muc: [],
          baiHoc: [],
          mucCu,
          baiCu,
          coSua: false,
        });
      }
      return theoBe.get(be);
    };
    for (const o of document.querySelectorAll('.kb-o')) {
      const t = layBe(o.dataset.be);
      const cu = (t.mucCu.find(m => m.gocLinhVuc === o.dataset.goc) || {}).noiDung || '';
      if (o.value.trim() !== cu) t.coSua = true;
      t.muc.push({ gocLinhVuc: o.dataset.goc, noiDung: o.value.trim() });
    }
    // Chip bài học: so với bản đã nạp để biết cô có đổi gì không. Bé chưa có
    // bản mà có chip tích sẵn từ gợi ý thì đó là một thay đổi thật — lưu.
    for (const c of document.querySelectorAll('.kb-bai')) {
      const t = layBe(c.dataset.be);
      const nhan = c.dataset.nhan || '';
      const cu = (t.baiCu.find(b => b.baiHocId === c.dataset.bai) || {}).nhan || '';
      if (nhan !== cu) t.coSua = true;
      if (nhan) t.baiHoc.push({ baiHocId: c.dataset.bai, nhan });
    }
    // CHỈ GỬI BÉ CÔ CÓ SỬA. Gửi cả mấy bé cô không đụng tới là gửi ảnh chụp
    // màn hình của họ — mà ảnh đó có thể đã cũ: cô khác vừa lập kế hoạch cho
    // một bé đang hiện "Chưa lập" trên màn của cô này. Lần Lưu đầu máy chủ
    // chặn được nhờ mốc nền; nhưng sau lời báo đụng độ, lần Lưu thứ hai (mốc
    // đã nạp lại) sẽ ghi đè cả bé đó — cô không hề gõ, chỉ vì nó nằm trên
    // màn. Bé không sửa thì không gửi: không có gì để đè.
    const danhSach = [...theoBe.values()].filter(t => t.coSua)
      .map(({ mucCu: _c, baiCu: _b, coSua: _s, ...t }) => t);
    if (!theoBe.size) { if (!im) UI.toast('Không có bé nào đang mở để sửa', 'error'); return { khongDoi: true }; }
    if (!danhSach.length) { if (!im) UI.toast('Cô chưa sửa ô nào so với bản đang lưu', 'error'); return { khongDoi: true }; }
    try {
      const r = await API.put('/api/kehoachbe', {
        classId: this._classId, thang: this._thang, chuongTrinh: ct, danhSach,
      });

      // CÓ BÉ ĐỤNG ĐỘ: cô khác vừa lưu trong lúc màn này đang mở. KHÔNG vẽ
      // lại màn — vẽ lại là phần cô đang gõ cho mấy bé đó biến mất. Chỉ nạp
      // lại dấu thời gian nền, để nếu cô đọc lời báo xong vẫn bấm Lưu lần
      // nữa thì đó là một lần ghi đè CÓ CHỦ Ý, không phải một tai nạn.
      if (r.xungDot && r.xungDot.length) {
        UI.toast(r.nhac || `${r.xungDot.length} bé chưa lưu được vì cô khác vừa sửa — bấm Lưu lần nữa nếu cô muốn giữ bản đang gõ`, 'error');
        await this.napLaiMoc();
        return { loi: true };
      }
      // NHÁNH `daLuu = 0` TỪNG NÓI NGƯỢC HẲN VIỆC CÔ VỪA LÀM.
      //
      // Cô gõ nội dung cho đúng một bé, mà bé đó gia đình đã dừng hồ sơ học
      // tập: máy chủ bỏ qua, `daLuu` bằng 0, và màn hình báo "Chưa có bé nào
      // được gõ nội dung". Cô nhìn xuống thấy chữ mình vừa gõ còn nguyên trên
      // màn hình, kết luận app hỏng, rồi gõ lại lần nữa.
      const boQua = this.nhacBoQua(r);
      if (im) return { daLuu: r.daLuu };
      UI.toast(
        r.daLuu ? `Đã lưu nháp phần ${this.TEN_CT[ct] || ''} cho ${r.daLuu} bé${boQua}`
          : (boQua ? `Không lưu được bé nào${boQua}` : 'Chưa có bé nào được gõ nội dung'),
        r.daLuu ? 'success' : 'error');
      App.route();
      return { daLuu: r.daLuu };
    } catch (err) { UI.toast(err.message, 'error'); return { loi: true }; }
  },

  // Nạp lại RIÊNG dấu thời gian nền sau một lần đụng độ — không đụng tới ô
  // nào đang gõ trên màn. Không nạp lại thì lần Lưu sau vẫn đụng độ mãi với
  // chính lời báo cũ, không có đường ra.
  async napLaiMoc() {
    try {
      const d = await API.get(`/api/kehoachbe?classId=${encodeURIComponent(this._classId)}&thang=${encodeURIComponent(this._thang)}`);
      const moi = new Map((d.danhSach || []).map(x => [x.studentId, x.ke]));
      for (const x of ((this._data || {}).danhSach || [])) {
        if (moi.has(x.studentId)) x.ke = moi.get(x.studentId);
      }
    } catch (_) { /* mạng chập chờn thì thôi — lần Lưu sau sẽ báo lại */ }
  },

  // CÔ PHẢI ĐƯỢC BIẾT BÉ NÀO BỊ BỎ QUA.
  //
  // Máy chủ trả `boQuaNgungHoSo` — tên những bé mà gia đình đã dừng phần hồ sơ
  // học tập (Đ96) — nhưng màn hình chưa bao giờ đọc tới. Cô lưu kế hoạch cho cả
  // nhóm, đọc "Đã lưu kế hoạch cho 24 bé", và tưởng cả nhóm xong. Bé thứ 25 bị
  // loại lặng lẽ.
  //
  // Im lặng bỏ qua đúng là thứ chú thích ở máy chủ đã cấm: "Im lặng bỏ qua
  // cũng sai — cô sẽ tưởng đã lập kế hoạch cho cả nhóm."
  nhacBoQua(r) {
    const ds = (r && r.boQuaNgungHoSo) || [];
    if (!ds.length) return '';
    return ds.length === 1
      ? ` — riêng bé ${ds[0]} thì gia đình đã dừng phần hồ sơ học tập, cô nhé`
      : ` — riêng ${ds.length} bé (${ds.join(', ')}) thì gia đình đã dừng phần hồ sơ học tập`;
  },

  moDatCaNhom() {
    const d = this._data;
    // Chỉ bài thuộc lứa của các bé đang có trong nhóm (bé chưa rõ lứa thì mọi bài).
    const luaNhom = [...new Set((d.danhSach || []).filter(x => this.beDuocChon(x)).map(x => x.lua || ''))];
    const nhomChon = this.chuNhomChon();
    const baiNhom = ma => this.baiCuaGoc(ma).filter(b => luaNhom.some(l => !l || b.luaApDung.includes(l)));
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:12px">
        Gõ ở đây một lần, ${this._beVai ? `${UI.esc(nhomChon)} cùng` : 'cả nhóm'} có kế hoạch. Bé nào cô đã nhập riêng ở góc đó thì
        <b>giữ nguyên</b> — nút này không đè lên phần cô vừa gõ tay.
      </div>
      ${this.gocCuaCt(this._ct).map(g => `
        <div class="field">
          <label>${UI.esc(g.ten)}</label>
          ${baiNhom(g.ma).length ? `<div style="margin-bottom:6px">${this.veKhoiChon('*', g.ma, baiNhom(g.ma), '*', () => '')}</div>` : ''}
          <input id="kb-cn-${UI.esc(g.ma)}" placeholder="Việc khác — gia đình sẽ đọc dòng này khi đã duyệt">
        </div>`).join('')}
      <button class="btn primary block" id="kb-cn-luu">${UI.icon('check', 18)} Đặt cho ${UI.esc(nhomChon)}</button>
    `, `Đặt cho ${nhomChon} · ${this.TEN_CT[this._ct] || ''}`);
    const ov = document.getElementById('modal-overlay');
    if (ov) { this.gangChip(ov); this.ganNho(ov); }
    document.getElementById('kb-cn-luu').onclick = async () => {
      const muc = this.gocCuaCt(this._ct).map(g => ({
        gocLinhVuc: g.ma,
        noiDung: (document.getElementById(`kb-cn-${g.ma}`) || {}).value || '',
      })).filter(m => m.noiDung.trim());
      const baiHoc = [...(ov ? ov.querySelectorAll('.kb-bai') : [])]
        .filter(c => c.dataset.nhan).map(c => ({ baiHocId: c.dataset.bai, nhan: c.dataset.nhan }));
      if (!muc.length && !baiHoc.length) return UI.toast('Cô tích ít nhất một bài hoặc gõ một góc nhé', 'error');
      try {
        const r = await API.post('/api/kehoachbe/dat-ca-nhom', {
          classId: this._classId, thang: this._thang, chuongTrinh: this._ct, muc, baiHoc, ...this.thamSoBeVai(),
        });
        const nhaTre = (r.boQuaNhaTre || []).length;
        UI.toast(`Đã đặt cho ${r.daDat} bé${r.boQua ? `, bỏ qua ${r.boQua} bé đang khoá` : ''}`
          + `${nhaTre ? `, bỏ qua ${nhaTre} bé nhà trẻ (không học phần này)` : ''}`
          + this.nhacBoQua(r), 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  async chepThangTruoc() {
    try {
      const r = await API.post('/api/kehoachbe/chep-thang-truoc', {
        classId: this._classId, thang: this._thang, chuongTrinh: this._ct, ...this.thamSoBeVai(),
      });
      const boQuaChep = this.nhacBoQua(r);
      UI.toast(r.daChep
        ? `Đã chép cho ${r.daChep} bé — mục "tiếp tục ở tháng sau" xếp lên trước${boQuaChep}`
        : (boQuaChep
          ? `Không chép được bé nào${boQuaChep}`
          : 'Không có gì để chép (tháng trước trống, hoặc tháng này đã soạn rồi)'),
      r.daChep ? 'success' : 'error');
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async guiDuyet() {
    // Cô sửa xong bấm thẳng "Gửi" là chuyện thường — lưu phần đang sửa trước,
    // rồi mới gửi. Không vậy thì quản lý duyệt bản CŨ còn cô tưởng đã gửi bản mới.
    if (this.dangSuaDo()) {
      const l = await this.luuCaNhom({ im: true });
      if (l && l.loi) return;
    }
    try {
      const r = await API.post('/api/kehoachbe/gui-duyet', {
        classId: this._classId, thang: this._thang, chuongTrinh: this._ct,
        ...(this._be ? { studentId: this._be } : {}),
        ...this.thamSoBeVai(),
      });
      // Bé nhà trẻ còn phần Cambridge nháp cũ: không gửi, kể tên (03/12).
      const khongHoc = (r.boQuaKhongHoc || []).length
        ? `không gửi phần của ${r.boQuaKhongHoc.join(', ')} vì nhóm nhà trẻ không học phần này` : '';
      UI.toast(r.daGui
        ? `Đã gửi ${r.daGui} kế hoạch cho quản lý${r.trong ? `, bỏ qua ${r.trong} bé chưa có mục nào` : ''}${khongHoc ? `, ${khongHoc}` : ''}`
        : (khongHoc ? `Chưa gửi gì — ${khongHoc}` : 'Chưa có kế hoạch nào để gửi'), r.daGui ? 'success' : 'error');
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async rutLai(id) {
    try {
      await API.post('/api/kehoachbe/rut-lai', { id, chuongTrinh: this._ct });
      UI.toast('Đã rút lại — cô sửa tiếp rồi gửi lại nhé', 'success');
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  // ================= Nhìn lại cuối tháng =================
  //
  // PHIẾU THỬ 02/12: hộp cũ hẹp, mỗi bài hai ô sổ xuống — khó thao tác. Nay
  // mở TOÀN MÀN HÌNH, bài chia theo lĩnh vực / môn, mỗi nhóm thu gọn được; mức
  // độ và "Tiếp tục ở tháng sau" hiện HẾT thành nút để cô bấm thẳng, bấm lại
  // là bỏ chọn. Thanh Đóng / Lưu dính ở đáy. Dữ liệu gửi lên y như cũ.
  //
  // Nhóm mặc định MỞ HẾT: cô cuộn một mạch từ trên xuống, nhóm nào xong thì thu
  // gọn cho gọn mắt — mở từng nhóm một là thêm một lần bấm cho mỗi môn.
  //
  // Mọi nút cùng một kiểu, kể cả "Chưa quan sát thấy" — không nút nào đỏ, không
  // nút nào mang dáng một lỗi (QUY TẮC 2).
  moNhinLai(keId) {
    const d = this._data;
    const x = (d.danhSach || []).find(y => y.ke && y.ke.id === keId);
    if (!x) return;
    // Chỉ phần của chương trình đang mở — cô Cambridge nhìn lại bài Cambridge.
    const goc = this.gocCuaCt(this._ct);
    const maGoc = goc.map(g => g.ma);
    const k = { ...x.ke,
      baiHoc: (x.ke.baiHoc || []).filter(b => maGoc.includes(b.gocLinhVuc)),
      muc: (x.ke.muc || []).filter(m => maGoc.includes(m.gocLinhVuc)) };
    if (!k.baiHoc.length && !k.muc.length) return UI.toast('Phần này chưa có bài nào để nhìn lại', 'error');
    const coMucDo = (d.mucDo || []).length > 0;
    const lvc = d.linhVucCon;
    const nhieuGoc = goc.length > 1;

    const hangNut = (...a) => this.hangNut(...a);
    const ct = this._ct;
    const mucDoNut = (dang, bo) => (bo ? this.chonDuoc(bo, dang).map(t => ({ ma: t.ma, chu: t.chuCai ? `${t.chuCai} · ${t.ten}` : t.ten }))
      : this.nutMucCt(ct, dang));
    const nhanO = (chu) => `<div class="small muted" style="margin-top:10px">${chu}</div>`;
    // "Tiếp tục ở tháng sau" theo nhãn của phần đang mở (09/12, mục 10); lựa
    // chọn đã lưu từ trước thì vẫn hiện để không mất.
    const nhanCt = this.nhanMoi(this._ct);
    const tiepTucNut = (dang) => (d.tiepTuc || []).filter(t => nhanCt.includes(t.ma) || t.ma === dang)
      .map(t => ({ ma: t.ma, chu: t.ten }));

    const theBai = (b, i) => `
      <div class="kb-nl-bai" style="padding:12px 0;${i ? 'border-top:1px solid var(--line)' : ''}">
        <div style="font-weight:700;line-height:1.5">${i + 1}. ${UI.esc(b.ten)}
          <span class="muted" style="font-weight:400">· ${UI.esc(this.tenNhan(b.nhan))}</span></div>
        ${coMucDo ? `
          ${nhanO('Mức độ')}
          ${hangNut('kb-nl-md', `data-bai-id="${UI.esc(b.id)}"`, mucDoNut(b.mucDo), b.mucDo)}
          ${nhanO('Tiếp tục ở tháng sau')}
          ${hangNut('kb-nl-tt', `data-bai-id="${UI.esc(b.id)}"`, tiepTucNut(b.tiepTuc), b.tiepTuc, 'Không')}` : `
          <div class="seg mt-8" data-kl-cua="${UI.esc(b.id)}">
            ${(d.ketLuanBai || []).map(t => `<button type="button" class="${b.ketQua === t.ma ? 'active' : ''}" data-kl="${UI.esc(t.ma)}">${UI.esc(t.ten)}</button>`).join('')}
          </div>`}
        <textarea class="kb-bnx mt-8" data-bai-id="${UI.esc(b.id)}" rows="2" style="width:100%"
          placeholder="Ghi chú thêm (không bắt buộc)">${UI.esc(b.nhanXet || '')}</textarea>
      </div>`;
    const theMuc = (m, j) => `
      <div class="kb-nl-muc" style="padding:12px 0;${j ? 'border-top:1px solid var(--line)' : ''}">
        <div style="line-height:1.6">${UI.esc(m.noiDung)}</div>
        ${nhanO('Cuối tháng cô thấy bé đang ở đâu')}
        ${hangNut('kb-nl-kq', `data-i="${m.i}"`, coMucDo ? mucDoNut(m.ketQua) : mucDoNut(m.ketQua, d.ketQua), m.ketQua)}
        <textarea id="kb-nx-${m.i}" class="mt-8" rows="2" style="width:100%"
          placeholder="Ghi chú thêm (không bắt buộc)">${UI.esc(m.nhanXet || '')}</textarea>
        <label class="flex" style="gap:8px;cursor:pointer;margin-top:6px;min-height:40px;align-items:center">
          <input type="checkbox" id="kb-tt-${m.i}" ${m.tiepTucThangSau ? 'checked' : ''}>
          <span class="small">Tiếp tục ở tháng sau</span>
        </label>
      </div>`;

    // Nhóm theo góc + môn (lĩnh vực con), cùng luật chia khối của màn lập.
    const nhom = [];
    const mucCoSo = k.muc.map((m, i) => ({ ...m, i }));
    for (const g of goc) {
      const bai = k.baiHoc.filter(b => b.gocLinhVuc === g.ma);
      const khoi = this.coMucCon(g.ma, lvc) ? this.khoiBai(g.ma, bai, lvc).filter(kh => kh.ds.length)
        : (bai.length ? [{ ma: '', ten: '', ds: bai }] : []);
      for (const kh of khoi) {
        nhom.push({ khoa: `${g.ma}|${kh.ma}`, ten: [nhieuGoc || !kh.ten ? g.ten : '', kh.ten].filter(Boolean).join(' › '),
          dem: `${kh.ds.length} bài`, than: kh.ds.map(theBai).join('') });
      }
      const mucG = mucCoSo.filter(m => m.gocLinhVuc === g.ma);
      if (mucG.length) {
        nhom.push({ khoa: `${g.ma}|viec-khac`, ten: `${nhieuGoc ? `${g.ten} › ` : ''}Việc khác`,
          dem: `${mucG.length} việc`, than: mucG.map(theMuc).join('') });
      }
    }

    const ov = UI.modal(`
      <div class="kb-nl" style="max-width:980px;margin:0 auto">
        <div class="list-row" style="border-bottom:none;padding-top:0">
          ${UI.avatar(x.avatar, 40)}
          <div class="row-main"><div class="row-title">${UI.esc(x.hoTen)}</div>
            <div class="row-sub">${UI.esc(this.tenThang(k.thang))} · ${UI.esc(this.TEN_CT[this._ct] || '')}</div></div>
        </div>
        <div class="muted small" style="line-height:1.6;margin-bottom:12px">
          Đây là chỗ <b>nhìn lại</b>, không phải chỗ chấm điểm. Mức "chưa dạy / chưa giới thiệu" là
          việc của cô, <b>không phải bé không làm được</b> — chọn nó là bình thường.
          Bấm nút để chọn, bấm lại để bỏ chọn. Chọn mức thì "Tiếp tục ở tháng sau" tự chọn theo mức,
          cô đổi được; nút <i>Chép tháng trước</i> sẽ mang nó sang giúp cô.
        </div>
        ${this.bangDienGiai(coMucDo ? this.thangCt(ct) : d.ketQua)}
        ${nhom.length > 1 ? `
          <div class="flex" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <button type="button" class="btn sm outline" id="kb-nl-mo-het">Mở hết</button>
            <button type="button" class="btn sm outline" id="kb-nl-gon-het">Thu gọn hết</button>
          </div>` : ''}
        ${nhom.map(n => `
          <details class="kb-nl-nhom" data-nhom="${UI.esc(n.khoa)}" open
            style="border:1px solid var(--line);border-radius:12px;margin-bottom:12px;padding:0 14px">
            <summary style="cursor:pointer;padding:12px 0;min-height:44px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-weight:750">${UI.esc(n.ten)}</span>
              <span class="muted small">· ${UI.esc(n.dem)}</span>
              <span class="btn sm outline kb-nl-mo" style="margin-left:auto;pointer-events:none">Thu gọn</span>
            </summary>
            ${n.than}
          </details>`).join('')}
        <div class="kb-nl-thanh" style="position:sticky;bottom:0;z-index:2;display:flex;gap:8px;background:var(--surface);
          border-top:1px solid var(--line);margin-top:8px;padding:10px 0 calc(10px + env(safe-area-inset-bottom))">
          <button type="button" class="btn outline" id="kb-nl-dong">Đóng</button>
          <button type="button" class="btn primary" id="kb-nl-luu" style="flex:1">${UI.icon('check', 18)} Lưu phần nhìn lại</button>
        </div>
      </div>
    `, 'Nhìn lại cuối tháng');
    this.toanManHinh(ov);

    for (const hang of ov.querySelectorAll('.kb-nl-chon')) {
      for (const nut of hang.querySelectorAll('.kb-nl-nut')) {
        nut.onclick = () => {
          this.chonNut(hang, nut.dataset.gt);
          if (hang.classList.contains('kb-nl-md') && hang.dataset.gt) this.tiepTheoVai(ov, hang, ct);
        };
      }
    }
    for (const n of ov.querySelectorAll('.kb-nl-nhom')) {
      n.addEventListener('toggle', () => { n.querySelector('.kb-nl-mo').textContent = n.open ? 'Thu gọn' : 'Mở rộng'; });
    }
    const moHet = (mo) => { for (const n of ov.querySelectorAll('.kb-nl-nhom')) n.open = mo; };
    const nutMo = ov.querySelector('#kb-nl-mo-het');
    if (nutMo) nutMo.onclick = () => moHet(true);
    const nutGon = ov.querySelector('#kb-nl-gon-het');
    if (nutGon) nutGon.onclick = () => moHet(false);
    // Hai nút một hàng (màn đời cũ): bấm lại nút đang chọn là bỏ chọn — "chưa
    // kết luận" cũng là một trạng thái hợp lệ, không ép cô phải chọn.
    for (const seg of ov.querySelectorAll('[data-kl-cua]')) {
      for (const nut of seg.querySelectorAll('button')) {
        nut.onclick = () => {
          const dangChon = nut.classList.contains('active');
          for (const y of seg.querySelectorAll('button')) y.classList.remove('active');
          if (!dangChon) nut.classList.add('active');
        };
      }
    }

    const chup = () => [...ov.querySelectorAll('.kb-nl-chon')].map(h => h.dataset.gt)
      .concat([...ov.querySelectorAll('textarea')].map(o => o.value), [...ov.querySelectorAll('input[type=checkbox]')].map(o => o.checked),
        [...ov.querySelectorAll('[data-kl-cua] button.active')].map(b => b.dataset.kl)).join('\u0001');
    const banDau = chup();
    ov.querySelector('#kb-nl-dong').onclick = () => {
      if (chup() !== banDau && !confirm('Cô chưa lưu phần vừa chọn. Đóng mà không lưu?')) return;
      UI.closeModal();
    };
    ov.querySelector('#kb-nl-luu').onclick = async () => {
      const gt = (sel) => { const h = ov.querySelector(sel); return h ? h.dataset.gt : ''; };
      const muc = k.muc.map((m, i) => ({
        id: m.id,
        ketQua: gt(`.kb-nl-kq[data-i="${i}"]`),
        nhanXet: ov.querySelector(`#kb-nx-${i}`).value.trim(),
        tiepTucThangSau: ov.querySelector(`#kb-tt-${i}`).checked,
      }));
      const ghiChu = (id) => { const o = ov.querySelector(`.kb-bnx[data-bai-id="${id}"]`); return o ? o.value.trim() : ''; };
      // Màn đời mới: mức độ bằng chữ quy ước + "tiếp tục ở tháng sau" —
      // máy chủ tự suy ra kết luận hai mức cho các chỗ đang đọc nó.
      const baiHoc = coMucDo
        ? [...ov.querySelectorAll('.kb-nl-md')].map(h => ({
          id: h.dataset.baiId, mucDo: h.dataset.gt, tiepTuc: gt(`.kb-nl-tt[data-bai-id="${h.dataset.baiId}"]`), nhanXet: ghiChu(h.dataset.baiId),
        }))
        : [...ov.querySelectorAll('[data-kl-cua]')].map(seg => {
          const chon = seg.querySelector('button.active');
          return { id: seg.dataset.klCua, ketQua: chon ? chon.dataset.kl : '', nhanXet: ghiChu(seg.dataset.klCua) };
        });
      try {
        await API.put('/api/kehoachbe/nhin-lai', { id: keId, muc, baiHoc });
        UI.toast('Đã lưu phần nhìn lại', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // Cô vừa chọn mức cho một bài: hàng "Tiếp tục ở tháng sau" của bài ấy chọn
  // theo vai của mức (hoàn thành → Không, ôn tập → Ôn tập, dạy mới → Dạy mới).
  // Chỉ đặt khi hàng có đúng nút đó; cô bấm lại để đổi như mọi nút.
  tiepTheoVai(ov, hangMuc, ct) {
    const m = this.thangCt(ct).find(t => t.ma === hangMuc.dataset.gt);
    const gt = m ? this.TIEP_THEO_VAI[m.vaiTro] : undefined;
    const tt = ov.querySelector(`.kb-nl-tt[data-bai-id="${CSS.escape(hangMuc.dataset.baiId)}"]`);
    if (!tt || gt === undefined || tt.dataset.gt === gt) return;
    if (gt && !tt.querySelector(`.kb-nl-nut[data-gt="${gt}"]`)) return;
    this.chonNut(tt, gt);
  },

  // Một hàng nút chọn của màn nhìn lại: giá trị đang chọn nằm ở `data-gt` của
  // hàng; `khong` là nút "bỏ chọn" đứng đầu hàng.
  hangNut(lop, thuocTinh, ds, dang, khong) {
    return `
      <div class="kb-nl-chon ${lop}" ${thuocTinh} data-gt="${UI.esc(dang || '')}" role="group"
        style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
        ${(khong ? [{ ma: '', chu: khong }] : []).concat(ds).map(t => `
          <button type="button" class="btn sm ${t.ma === (dang || '') ? 'primary' : 'outline'} kb-nl-nut" data-gt="${UI.esc(t.ma)}"
            aria-pressed="${t.ma === (dang || '') ? 'true' : 'false'}"
            style="white-space:normal;text-align:left;min-height:40px">${UI.esc(t.chu)}</button>`).join('')}
      </div>`;
  },

  // Bấm một nút trong hàng: chọn nó, bấm lại nút đang chọn là bỏ chọn.
  chonNut(hang, gt) {
    const moi = hang.dataset.gt === gt ? '' : gt;
    hang.dataset.gt = moi;
    for (const nut of hang.querySelectorAll('.kb-nl-nut')) {
      const chon = nut.dataset.gt === moi;
      nut.classList.toggle('primary', chon);
      nut.classList.toggle('outline', !chon);
      nut.setAttribute('aria-pressed', chon ? 'true' : 'false');
    }
  },

  // Hộp thoại chung (UI.modal) căng TOÀN MÀN HÌNH, tiêu đề dính trên cùng.
  // Kiểu đặt thẳng trên phần tử — không đụng tệp kiểu dùng chung.
  toanManHinh(ov) {
    if (!ov) return;
    ov.classList.add('kb-toan-man');
    Object.assign(ov.style, { padding: '0', alignItems: 'stretch' });
    const hop = ov.querySelector('.modal');
    Object.assign(hop.style, { maxWidth: 'none', width: '100%', height: '100dvh', maxHeight: '100dvh', borderRadius: '0', paddingTop: '0', paddingBottom: '0' });
    const tieuDe = hop.querySelector('.modal-title');
    if (tieuDe) {
      Object.assign(tieuDe.style, { position: 'sticky', top: '0', zIndex: '3', background: 'var(--surface)',
        margin: '0 -20px 12px', padding: '10px 20px 6px' });
    }
  },

  // ================= Cambridge theo block (Đ276) =================
  //
  // Chủ dự án 04/12: "riêng phần Cambridge sẽ k xây dựng kế hoạch theo tháng
  // mà sẽ xây dựng theo block". Mục tiêu của một block là MỌI mục tiêu của các
  // tuần thuộc block trong lộ trình — cô không bỏ bớt được, nên màn này không
  // có nút bỏ nào. Cô ghi lời nhắn cho gia đình, gửi duyệt, cuối block nhìn lại
  // từng mục tiêu kèm việc làm tiếp ở lớp / ở nhà.
  //
  // Ô "Bé" phía trên dùng lại: cả nhóm = lịch block + danh sách bé; một bé =
  // kế hoạch block của bé. Class mới mang tiền tố `kb-blk-` / `kb-bnl-`, không
  // dùng `.kb-bai` / `.kb-o` (`anhChup` và `luuCaNhom` gom hai class đó trên cả
  // trang). Mã mục tiêu (2Mn.01…) chỉ hiện ở màn của cô và văn phòng.

  // "07/09" và "07/09/2026" từ "2026-09-07".
  ngayNgan(d) { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : ''; },
  ngayDu(d) { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''; },
  // "Block 2 · 26/10 – 13/12/2026" (năm ghi cả hai đầu khi block vắt qua năm).
  tenBlock(b) {
    if (!b.tuNgay) return `Block ${b.soBlock}`;
    const tu = b.tuNgay.slice(0, 4) === b.denNgay.slice(0, 4) ? this.ngayNgan(b.tuNgay) : this.ngayDu(b.tuNgay);
    return `Block ${b.soBlock} · ${tu} – ${this.ngayDu(b.denNgay)}`;
  },
  congNgay(d, n) {
    const x = new Date(`${d}T00:00:00Z`);
    x.setUTCDate(x.getUTCDate() + n);
    return x.toISOString().slice(0, 10);
  },
  // Một thao tác một lúc — bấm đúp không gửi hai lần.
  async blkGoi(viec) {
    if (this._blkDangGoi) return;
    this._blkDangGoi = true;
    try { await viec(); } finally { this._blkDangGoi = false; }
  },
  veLaiBlock() {
    const vung = document.getElementById('kb-blk');
    if (vung) this.veCamBlock(vung);
  },

  async veCamBlock(vung) {
    const d = this._data;
    const coThangCu = (d.danhSach || []).some(x => this.beDuocChon(x) && this.coCamThang(x));
    vung.innerHTML = `
      <div class="card">
        <div class="muted small" style="line-height:1.6">
          Cambridge lập theo <b>block</b> (mỗi block khoảng 7 tuần), không theo tháng — ô Tháng phía trên dùng cho hai phần còn lại.
          ${this.duocSuaCt('nuoc-ngoai') ? '' : 'Phần này do cô Cambridge của nhóm soạn và gửi duyệt; cô xem được để nắm bé đang học gì.'}
        </div>
        ${coThangCu ? `<button class="btn outline block mt-8" id="kb-cam-thang-cu">Xem kế hoạch tháng Cambridge đã lập (tháng ${UI.esc(this.thangSo(this._thang))})</button>` : ''}
      </div>
      <div id="kb-blk-than"><div class="card"><div class="muted small">Đang mở kế hoạch Cambridge…</div></div></div>`;
    const cu = vung.querySelector('#kb-cam-thang-cu');
    if (cu) cu.onclick = () => { this._camThang = true; this.veLap(document.getElementById('kb-than')); };
    const than = vung.querySelector('#kb-blk-than');
    let l;
    try {
      l = await API.get(`/api/kehoachbe/block/lich?classId=${encodeURIComponent(this._classId)}`);
    } catch (err) {
      if (than.isConnected) than.innerHTML = UI.emptyState('🧭', err.message);
      return;
    }
    if (!than.isConnected) return;
    if (l.laNhaTre) {
      than.innerHTML = '<div class="card"><div class="muted small">Nhóm nhà trẻ không học Cambridge.</div></div>';
      return;
    }
    this.datTong(this.tongBlock(l));
    if (this._be) return this.veBlockBe(than, l);
    return this.veBlockNhom(than, l);
  },

  // Thẻ lịch của nhóm. `gon`: chỉ vẽ khi nhóm chưa có lịch (màn một bé đã có
  // ô chọn block kèm ngày).
  theLichBlock(l, gon = false) {
    if (l.lich && gon) return '';
    if (!l.lich) {
      return `
        <div class="card" id="kb-blk-lich">
          <div class="card-title">Lịch Cambridge theo block</div>
          <div class="muted small" style="line-height:1.6">
            Nhóm chưa có lịch Cambridge theo block. Đặt ngày bắt đầu Block 1, mỗi block mặc định 7 tuần.
            ${l.duocDat ? '' : 'Văn phòng hoặc cô Cambridge của nhóm sẽ đặt lịch này.'}
          </div>
          ${l.duocDat ? `<button class="btn primary block mt-8" id="kb-blk-dat-lich">${UI.icon('plus', 16)} Đặt lịch Cambridge theo block</button>` : ''}
        </div>`;
    }
    return `
      <div class="card" id="kb-blk-lich">
        <div class="card-title">Lịch Cambridge theo block${l.tenNhom ? ` · nhóm ${UI.esc(l.tenNhom)}` : ''}</div>
        <div class="muted small" style="line-height:1.6;margin-bottom:6px">
          Block 1 bắt đầu ${UI.esc(this.ngayDu(l.lich.ngayBatDau))}, mỗi block ${UI.esc(String(l.lich.soTuanBlock))} tuần${
  (l.ngayRieng || []).length ? `; ${UI.esc(l.ngayRieng.map(x => `Block ${x.soBlock}`).join(', '))} đã sửa ngày riêng` : ''}.
        </div>
        ${(l.cacBlock || []).map(b => `
          <div class="kb-blk-dong-lich" style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)">
            <span>${UI.esc(this.tenBlock(b))}</span>${b.hienTai ? UI.badge('đang diễn ra', 'blue') : ''}
          </div>`).join('')}
        ${l.duocDat ? `<button class="btn outline block mt-8" id="kb-blk-dat-lich">${UI.icon('edit', 16)} Sửa lịch</button>` : ''}
      </div>`;
  },

  // CẢ NHÓM: lịch + mỗi bé một hàng (lứa, block đang học, trạng thái).
  veBlockNhom(than, l) {
    const sua = this.duocSuaCt('nuoc-ngoai');
    const dong = (b) => {
      const hoc = !b.khongHoc && !b.chuaRoLua;
      const tt = b.ke ? (this.MAU_DUYET_BLOCK[b.ke.trangThai] || ['', 'gray']) : ['Chưa lập', 'gray'];
      const phu = b.khongHoc ? 'Lứa nhà trẻ — chưa học Cambridge'
        : b.chuaRoLua ? 'Chưa rõ lứa Cambridge vì thiếu ngày sinh — văn phòng chọn lứa ở "Lịch riêng"'
          : [b.tenLua, b.blockHienTai ? this.tenBlock(b.blockHienTai) : '', b.rieng ? 'lịch riêng' : ''].filter(Boolean).join(' · ');
      const nutRieng = l.duocDat && (hoc || (b.chuaRoLua && l.duocDatLua));
      return `
        <div class="kb-blk-be" data-be="${UI.esc(b.studentId)}" style="border-top:1px solid var(--line);padding:10px 0">
          <div class="list-row" style="border-bottom:none;padding:0">
            ${UI.avatar(b.avatar, 36)}
            <div class="row-main" style="min-width:0">
              <div class="row-title">${UI.esc(b.hoTen)}</div>
              <div class="row-sub">${UI.esc(phu)}</div>
            </div>
            ${hoc ? UI.badge(tt[0], tt[1]) : ''}
          </div>
          ${hoc || nutRieng ? `
            <div class="flex mt-8" style="gap:8px;flex-wrap:wrap">
              ${hoc ? `<button type="button" class="btn sm outline" data-blk-mo="${UI.esc(b.studentId)}">Mở kế hoạch</button>` : ''}
              ${nutRieng ? `<button type="button" class="btn sm outline" data-blk-rieng="${UI.esc(b.studentId)}">Lịch riêng</button>` : ''}
            </div>` : ''}
        </div>`;
    };
    than.innerHTML = `
      ${this.theLichBlock(l)}
      <div class="card" id="kb-blk-nhom">
        <div class="card-title">Kế hoạch theo block của từng bé</div>
        <div class="muted small" style="line-height:1.6">
          Mỗi bé một kế hoạch cho block đang học. Bé vào giữa năm hoặc học theo nhịp riêng thì đặt "Lịch riêng" cho bé đó.
        </div>
        ${(l.be || []).filter(b => !this._beVai || this._beVai.includes(b.studentId)).map(dong).join('') || '<div class="muted small mt-8">Nhóm chưa có bé nào.</div>'}
        ${sua && l.lich && !this._beVai ? `<button class="btn outline block mt-14" id="kb-blk-gui-nhom">${UI.icon('send', 16)} Gửi quản lý duyệt cả nhóm (block đang học của từng bé)</button>` : ''}
      </div>`;
    const datLich = than.querySelector('#kb-blk-dat-lich');
    if (datLich) datLich.onclick = () => this.moDatLich(l);
    for (const b of than.querySelectorAll('[data-blk-mo]')) {
      b.onclick = () => {
        this._be = b.dataset.blkMo;
        this._beVai = null;
        const sel = document.getElementById('kb-be');
        if (sel) { sel.innerHTML = this.htmlChonBe(this._data); sel.value = this._be; }
        this.veLap(document.getElementById('kb-than'));
      };
    }
    for (const b of than.querySelectorAll('[data-blk-rieng]')) {
      b.onclick = () => this.moLichRieng((l.be || []).find(x => x.studentId === b.dataset.blkRieng), l);
    }
    const guiNhom = than.querySelector('#kb-blk-gui-nhom');
    if (guiNhom) guiNhom.onclick = () => this.blkGoi(() => this.guiBlockNhom(l));
  },

  // MỘT BÉ: chọn block, mục tiêu theo môn → tuần, lời nhắn, gửi duyệt, nhìn lại.
  async veBlockBe(than, l) {
    const sid = this._be;
    const so = this._blkSo[sid];
    let p;
    try {
      p = await API.get(`/api/kehoachbe/block?studentId=${encodeURIComponent(sid)}${so ? `&soBlock=${encodeURIComponent(so)}` : ''}`);
    } catch (err) {
      // Block đang nhớ không còn trong lịch mới (đổi lứa, đổi lịch): về block đang học.
      if (so && err.status === 400) { delete this._blkSo[sid]; return this.veBlockBe(than, l); }
      if (than.isConnected) than.innerHTML = UI.emptyState('🧭', err.message);
      return;
    }
    if (!than.isConnected || this._be !== sid) return;
    const beL = (l.be || []).find(b => b.studentId === sid) || {};
    if (p.khongHoc || p.chuaRoLua || !p.block) {
      than.innerHTML = `
        <div class="card" id="kb-blk-ke">
          <div class="list-row" style="border-bottom:none;padding-top:0">
            ${UI.avatar(beL.avatar, 40)}
            <div class="row-main"><div class="row-title">${UI.esc(p.hoTen)}</div></div>
          </div>
          <div class="muted small" style="line-height:1.6">${p.khongHoc ? 'Bé học lứa nhà trẻ nên chưa học Cambridge.'
            : 'Bé chưa có ngày sinh nên app chưa biết bé học lứa Cambridge nào. Văn phòng chọn lứa ở "Lịch riêng" của bé.'}</div>
          ${p.chuaRoLua && l.duocDat && l.duocDatLua ? `<button type="button" class="btn outline block mt-8" data-blk-rieng="${UI.esc(sid)}">Lịch riêng</button>` : ''}
        </div>`;
      const r = than.querySelector('[data-blk-rieng]');
      if (r) r.onclick = () => this.moLichRieng(beL, l);
      this._mocSua = this.anhChup();
      return;
    }
    const k = p.ke;
    const b = p.block;
    const tt = k ? (this.MAU_DUYET_BLOCK[k.trangThai] || ['', 'gray']) : ['Chưa lập', 'gray'];
    const moSua = p.duocSua && !!p.lich && (!k || k.trangThai === 'nhap' || k.trangThai === 'tra-lai');
    const tenTt = (c) => (c.ke ? (this.MAU_DUYET_BLOCK[c.ke.trangThai] || [''])[0].toLowerCase() : '');
    const moDau = b.mon.findIndex(m => m.soMucTieu > 0);
    const theoTiep = (ma) => (p.tuBlockTruoc || []).filter(x => x.tiepTuc === ma).map(x => x.ten);
    const cungCo = theoTiep('cung-co');
    const moRong = theoTiep('mo-rong');

    than.innerHTML = `
      ${this.theLichBlock(l, true)}
      <div class="card" id="kb-blk-ke">
        <div class="list-row" style="border-bottom:none;padding-top:0">
          ${UI.avatar(beL.avatar, 40)}
          <div class="row-main">
            <div class="row-title">${UI.esc(p.hoTen)}</div>
            <div class="row-sub">Cambridge · lứa ${UI.esc(p.tenLua)}</div>
          </div>
          ${UI.badge(tt[0], tt[1])}
        </div>
        ${p.lich ? `
          <div class="field" style="margin:0 0 6px">
            <label for="kb-blk-chon">Block</label>
            <select id="kb-blk-chon">
              ${(p.cacBlock || []).map(c => `<option value="${UI.esc(String(c.soBlock))}" ${c.soBlock === b.soBlock ? 'selected' : ''}>${
                UI.esc([this.tenBlock(c), c.hienTai ? 'đang học' : '', tenTt(c)].filter(Boolean).join(' · '))}</option>`).join('')}
            </select>
          </div>
          ${p.lich.nguon === 'rieng' ? `<div class="muted small">Bé theo lịch riêng: học Block ${UI.esc(String(p.lich.blockBatDau))} từ ${UI.esc(this.ngayDu(p.lich.ngayBatDau))}.</div>` : ''}`
    : `<div class="muted small" style="line-height:1.6">Nhóm chưa có lịch nên block chưa có khoảng ngày. Dưới đây là mục tiêu Block ${UI.esc(String(b.soBlock))} để cô xem trước — đặt lịch xong là lập được kế hoạch.</div>`}
        ${k && k.trangThai === 'da-duyet' && k.nguoiDuyetTen ? `<div class="muted small mt-8">${UI.esc(k.nguoiDuyetTen)} đã duyệt ${UI.esc(UI.timeAgo(k.duyetLuc))}</div>` : ''}
        ${k && (k.trangThai === 'tra-lai' || k.trangThai === 'nhap') && k.yKienDuyet ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px">
            Quản lý ${k.trangThai === 'tra-lai' ? 'gửi lại' : 'mở lại'}: ${UI.esc(k.yKienDuyet)}
          </div>` : ''}
        ${p.ngungHoSo ? '<div class="muted small mt-8" style="line-height:1.6">Gia đình bé đã dừng phần hồ sơ học tập — kế hoạch giữ nguyên để cô xem, chỉ ngưng ghi mới.</div>' : ''}
        <div class="muted small mt-8" style="line-height:1.6">
          Mục tiêu theo lộ trình Cambridge lứa ${UI.esc(p.tenLua)} — đủ mọi mục tiêu của block; muốn đổi, văn phòng sửa lộ trình ở Kho bài học.
        </div>
        ${cungCo.length ? `<div class="muted small mt-8" style="line-height:1.6">Block ${UI.esc(String(b.soBlock - 1))} cô ghi củng cố: ${UI.esc(cungCo.join(', '))}</div>` : ''}
        ${moRong.length ? `<div class="muted small mt-8" style="line-height:1.6">Block ${UI.esc(String(b.soBlock - 1))} cô ghi mở rộng: ${UI.esc(moRong.join(', '))}</div>` : ''}
        <div class="mt-8">
          ${b.mon.map((m, i) => {
            const khoa = `blk|${m.linhVucCon}`;
            const mo = this.moKhoi(khoa, i === moDau);
            return `
            <details class="kb-blk-mon" data-con="${UI.esc(m.linhVucCon)}" data-nho="${UI.esc(khoa)}" ${mo ? 'open' : ''}
              style="border-top:1px solid var(--line);padding:2px 0">
              <summary style="cursor:pointer;padding:10px 0;font-weight:650">${UI.esc(m.ten)}
                <span class="muted small" style="font-weight:400">· ${m.chuaNap ? 'chưa có lộ trình' : `${UI.esc(String(m.soMucTieu))} mục tiêu`}</span></summary>
              <div class="kb-blk-mon-than">${mo ? this.htmlMonBlock(m, p) : ''}</div>
            </details>`;
          }).join('')}
        </div>
        ${(p.roiLoTrinh || []).length ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px">
            <span class="muted">Văn phòng đã bỏ khỏi lộ trình chung — vẫn giữ trong kế hoạch đã duyệt:</span>
            ${p.roiLoTrinh.map(x => `<div>${x.ma ? `<b class="kb-blk-ma">${UI.esc(x.ma)}</b> · ` : ''}${UI.esc(x.ten)}</div>`).join('')}
          </div>` : ''}
        ${moSua ? `
          <div class="field mt-14" style="margin-bottom:0">
            <label for="kb-blk-ghi-chu">Lời nhắn của cô cho block này — gia đình đọc khi kế hoạch đã duyệt</label>
            <textarea id="kb-blk-ghi-chu" rows="3" maxlength="1000"
              placeholder="Ví dụ: Block này các con làm quen với hình khối và hát bài chào buổi sáng.">${UI.esc(k ? k.ghiChu : '')}</textarea>
          </div>
          <button class="btn primary block mt-14" id="kb-blk-luu">${UI.icon('check', 18)} Lưu nháp</button>
          <button class="btn outline block mt-8" id="kb-blk-gui">${UI.icon('send', 16)} Gửi quản lý duyệt</button>`
    : (k && k.ghiChu ? `<div class="small mt-14" style="line-height:1.6"><span class="muted">Lời nhắn của cô:</span> ${UI.esc(k.ghiChu)}</div>` : '')}
        ${p.duocSua && k && k.trangThai === 'cho-duyet' ? `<button class="btn outline block mt-8" data-blk-rut="${UI.esc(k.id)}">Rút lại để sửa</button>` : ''}
        ${p.laQuanLy && k && k.trangThai === 'da-duyet' ? `<button class="btn outline block mt-8" id="kb-blk-mo-lai">${UI.icon('edit', 16)} Mở lại</button>` : ''}
        ${p.duocSua && k ? `<button class="btn outline block mt-8" id="kb-blk-nhin-lai">${UI.icon('star', 16)} Nhìn lại cuối block</button>` : ''}
      </div>`;

    const datLich = than.querySelector('#kb-blk-dat-lich');
    if (datLich) datLich.onclick = () => this.moDatLich(l);
    const chon = than.querySelector('#kb-blk-chon');
    if (chon) {
      chon.onchange = () => {
        if (this.dangSuaDo() && !confirm('Cô đang sửa dở mà chưa bấm Lưu nháp.\n\nĐổi block sẽ mất phần vừa sửa. Cô vẫn đổi chứ?')) {
          chon.value = String(b.soBlock);
          return;
        }
        this._blkSo[sid] = Number(chon.value);
        this.veBlockBe(than, l);
      };
    }
    // Thân môn dựng khi mở lần đầu (≤ 75 mục × vài tuần).
    for (const el of than.querySelectorAll('details.kb-blk-mon')) {
      el.addEventListener('toggle', () => {
        const t = el.querySelector('.kb-blk-mon-than');
        if (!el.open || t.innerHTML) return;
        t.innerHTML = this.htmlMonBlock(b.mon.find(m => m.linhVucCon === el.dataset.con), p);
      });
    }
    this.ganNho(than);
    const luu = than.querySelector('#kb-blk-luu');
    if (luu) luu.onclick = () => this.blkGoi(() => this.luuBlock(p));
    const gui = than.querySelector('#kb-blk-gui');
    if (gui) gui.onclick = () => this.blkGoi(() => this.guiBlock(p));
    const rut = than.querySelector('[data-blk-rut]');
    if (rut) rut.onclick = () => this.blkGoi(() => this.rutBlock(rut.dataset.blkRut));
    const moLai = than.querySelector('#kb-blk-mo-lai');
    if (moLai) moLai.onclick = () => this.moMoLaiBlock(p);
    const nl = than.querySelector('#kb-blk-nhin-lai');
    if (nl) nl.onclick = () => this.moNhinLaiBlock(p, beL);
    this._mocSua = this.anhChup();
  },

  // Tuần → mục tiêu của một môn. Mục lặp nhiều tuần hiện ở mỗi tuần, như lộ
  // trình. Loại (Focus / Ongoing / Partial) là chữ nhẹ, không tô màu.
  htmlMonBlock(m, p) {
    if (!m) return '';
    if (m.chuaNap) return '<div class="muted small" style="padding:2px 0 10px">Môn này chưa có lộ trình — văn phòng nạp ở Kho bài học.</div>';
    if (!m.tuan.length) return '<div class="muted small" style="padding:2px 0 10px">Lộ trình của môn này chưa có tuần nào trong block.</div>';
    const nl = p.nhinLai || {};
    // Thang Cambridge (09/12, mục 9); mã ngoài thang tra bộ chung.
    const chuMuc = (ma) => this.chuMucDo(ma, 'nuoc-ngoai', p);
    return m.tuan.map(t => `
      <div class="kb-blk-tuan" data-tuan="${UI.esc(t.id)}" style="border-top:1px solid var(--line);padding:8px 0 6px 6px">
        <div style="font-weight:600">${UI.esc(t.nhan)}${t.laCungCo ? ' <span class="muted small" style="font-weight:400">· tuần củng cố</span>' : ''}</div>
        ${t.muc.map(x => {
          const md = (nl[x.baiHocId] || {}).mucDo;
          return `
          <div class="kb-blk-dong" data-bai="${UI.esc(x.baiHocId)}" style="line-height:1.5;padding:4px 0;overflow-wrap:anywhere">${
            x.ma ? `<b class="kb-blk-ma">${UI.esc(x.ma)}</b> · ` : ''}${UI.esc(x.ten)}${
            x.loai ? ` · <span class="muted small kb-blk-loai">${UI.esc(this.ten(p.loai, x.loai) || x.loai)}</span>` : ''}${
            md && chuMuc(md) ? ` ${UI.badge(chuMuc(md), this.mauMuc(md, 'nuoc-ngoai', p))}` : ''}</div>`;
        }).join('') || `<div class="muted small" style="padding:2px 0">${t.laCungCo
          ? 'Tuần củng cố — cô ôn lại, giúp các bạn hoàn thiện kỹ năng của block' : 'Tuần này chưa có mục tiêu.'}</div>`}
      </div>`).join('');
  },

  async luuBlock(p, { im = false } = {}) {
    const o = document.getElementById('kb-blk-ghi-chu');
    try {
      await API.put('/api/kehoachbe/block', {
        studentId: p.studentId, soBlock: p.block.soBlock, ghiChu: o ? o.value.trim() : '',
        capNhatLucGoc: p.ke ? p.ke.capNhatLuc : null,
      });
    } catch (err) { UI.toast(err.message, 'error'); return false; }
    if (!im) {
      UI.toast(`Đã lưu nháp kế hoạch Block ${p.block.soBlock} của bé ${p.hoTen}`, 'success');
      this.veLaiBlock();
    }
    return true;
  },
  // Lời nhắn đang sửa dở thì lưu trước rồi mới gửi — không thì quản lý duyệt
  // bản cũ còn cô tưởng đã gửi bản mới.
  async guiBlock(p) {
    if (this.dangSuaDo() && !(await this.luuBlock(p, { im: true }))) return;
    try {
      await API.post('/api/kehoachbe/block/gui-duyet', { studentId: p.studentId, soBlock: p.block.soBlock });
      UI.toast(`Đã gửi kế hoạch Block ${p.block.soBlock} của bé ${p.hoTen} cho quản lý duyệt`, 'success');
      this.veLaiBlock();
    } catch (err) { UI.toast(err.message, 'error'); }
  },
  async rutBlock(id) {
    try {
      await API.post('/api/kehoachbe/block/rut-lai', { id });
      UI.toast('Đã rút lại — cô sửa tiếp rồi gửi lại nhé', 'success');
      this.veLaiBlock();
    } catch (err) { UI.toast(err.message, 'error'); }
  },
  // Quản lý mở lại kế hoạch đã duyệt (về nháp) — bắt buộc có lý do, cô đọc
  // được dòng này ngay trên kế hoạch.
  moMoLaiBlock(p) {
    const ov = UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:10px">
        Mở lại thì cô sửa được kế hoạch này, và kế hoạch phải được duyệt lại thì gia đình mới đọc bản mới.
      </div>
      <div class="field">
        <label for="kb-blk-mo-lai-ly-do">Lý do mở lại</label>
        <textarea id="kb-blk-mo-lai-ly-do" rows="3" maxlength="500" placeholder="Ví dụ: cô ghi thêm lời nhắn cho gia đình về bài hát mới."></textarea>
        <div class="hint">Cô đọc dòng này để biết cần sửa gì — bỏ trống thì không mở lại được.</div>
      </div>
      <button class="btn primary block" id="kb-blk-mo-lai-luu">Mở lại cho cô sửa</button>
    `, `Mở lại kế hoạch Block ${p.block.soBlock} · ${p.hoTen}`);
    if (!ov) return;
    ov.querySelector('#kb-blk-mo-lai-luu').onclick = () => this.blkGoi(async () => {
      const lyDo = ov.querySelector('#kb-blk-mo-lai-ly-do').value.trim();
      if (!lyDo) { UI.toast('Anh/chị ghi giúp cô một dòng vì sao mở lại nhé', 'error'); return; }
      try { await API.post('/api/kehoachbe/block/mo-lai', { id: p.ke.id, lyDo }); } catch (err) { UI.toast(err.message, 'error'); return; }
      UI.closeModal();
      UI.toast(`Đã mở lại kế hoạch Block ${p.block.soBlock} của bé ${p.hoTen} — cô sửa xong gửi duyệt lại`, 'success');
      this.veLaiBlock();
    });
  },
  // Cả nhóm: block đang học của từng bé. Bé nào không gửi được thì kể tên.
  async guiBlockNhom(l) {
    let r;
    try { r = await API.post('/api/kehoachbe/block/gui-duyet', { classId: l.classId }); } catch (err) { UI.toast(err.message, 'error'); return; }
    const boQua = (r.boQua || []).map(x => `${x.hoTen} (${x.lyDo.charAt(0).toLowerCase()}${x.lyDo.slice(1)})`).join(', ');
    UI.toast(r.daGui ? `Đã gửi ${r.daGui} kế hoạch block cho quản lý${boQua ? ` — chưa gửi: ${boQua}` : ''}`
      : `Chưa gửi được kế hoạch nào${boQua ? ` — ${boQua}` : ' (các kế hoạch đã gửi hoặc đã duyệt)'}`, r.daGui ? 'success' : 'error');
    this.veLaiBlock();
  },

  // NGÀY TỪNG BLOCK (phản hồi 09/12, mục 6) — dùng chung cho lịch nhóm và
  // lịch riêng. Cùng công thức với máy chủ (`cacBlockCua`): block có ngày
  // riêng theo ngày đó; block khác bắt đầu ngay sau block trước, dài `soTuan`
  // tuần; block đầu luôn bắt đầu ở ô ngày phía trên.
  dayBlock(ngayBatDau, b0, soBlockToiDa, soTuan, moc) {
    const ra = [];
    let tu = ngayBatDau;
    for (let b = b0; b <= soBlockToiDa; b++) {
      const m = moc[b];
      if (m && b > b0) tu = m.tuNgay;
      const den = m ? m.denNgay : this.congNgay(tu, 7 * soTuan - 1);
      ra.push({ soBlock: b, tuNgay: tu, denNgay: den, rieng: !!m });
      tu = this.congNgay(den, 1);
    }
    return ra;
  },
  htmlSuaNgayBlock(coRieng) {
    return `
      <div id="kb-blk-xem-truoc" class="small" style="line-height:1.7"></div>
      <details id="kb-blk-sua-ngay" class="mt-8" ${coRieng ? 'open' : ''} hidden>
        <summary class="small" style="cursor:pointer;padding:6px 0;font-weight:600">Sửa ngày bắt đầu, ngày kết thúc từng block</summary>
        <div class="muted small" style="line-height:1.6">
          Nghỉ lễ, nghỉ Tết làm một block ngắn hơn thì sửa ngày của block đó; các block sau tự nối tiếp, mỗi block vẫn đủ số tuần ở trên.
        </div>
        <div class="kb-blk-ngay-ds"></div>
        <button type="button" class="btn sm outline mt-8 kb-blk-mac-dinh">Về ngày mặc định (các block liền nhau)</button>
      </details>`;
  },
  // Gắn phần xem trước + sửa ngày từng block vào hộp `ov`. `thamSo()` trả
  // { ngayBatDau, b0, soBlockToiDa, soTuan } hoặc null khi chưa đủ để tính.
  // `cacBlock()` đọc phần gửi máy chủ: chỉ block đã sửa ngày — máy chủ bỏ
  // block trùng ngày mặc định, block không gửi tự nối tiếp.
  ganNgayBlock(ov, thamSo, ngayRieng) {
    const moc = {};
    for (const x of ngayRieng || []) moc[x.soBlock] = { tuNgay: x.tuNgay, denNgay: x.denNgay };
    const xem = ov.querySelector('#kb-blk-xem-truoc');
    const sua = ov.querySelector('#kb-blk-sua-ngay');
    const ve = () => {
      const t = thamSo();
      if (!t) { xem.innerHTML = ''; sua.hidden = true; return; }
      const ds = this.dayBlock(t.ngayBatDau, t.b0, t.soBlockToiDa, t.soTuan, moc);
      xem.innerHTML = ds.map(b => `<div>${UI.esc(this.tenBlock(b))}${b.rieng ? ' <span class="muted">· ngày riêng</span>' : ''}</div>`).join('');
      sua.hidden = false;
      sua.querySelector('.kb-blk-ngay-ds').innerHTML = ds.map(b => `
        <div class="kb-blk-ngay-dong" data-so="${b.soBlock}" style="border-top:1px solid var(--line);padding:6px 0">
          <div class="small" style="font-weight:600">Block ${b.soBlock}</div>
          <div class="grid-2">
            <div class="field" style="margin:0"><label>Từ ngày</label>
              <input type="date" class="kb-blk-tu" value="${UI.esc(b.tuNgay)}" ${b.soBlock === t.b0 ? 'disabled' : ''}></div>
            <div class="field" style="margin:0"><label>Đến ngày</label>
              <input type="date" class="kb-blk-den" value="${UI.esc(b.denNgay)}"></div>
          </div>
        </div>`).join('');
      for (const dong of sua.querySelectorAll('.kb-blk-ngay-dong')) {
        const so = Number(dong.dataset.so);
        const oTu = dong.querySelector('.kb-blk-tu');
        const oDen = dong.querySelector('.kb-blk-den');
        oTu.onchange = oDen.onchange = () => {
          if (!oTu.value || !oDen.value) return;
          moc[so] = { tuNgay: oTu.value, denNgay: oDen.value };
          ve();
        };
      }
    };
    sua.querySelector('.kb-blk-mac-dinh').onclick = () => { for (const k of Object.keys(moc)) delete moc[k]; ve(); };
    ve();
    return {
      ve,
      cacBlock: () => {
        const t = thamSo();
        if (!t) return [];
        return Object.keys(moc).map(Number).filter(so => so >= t.b0 && so <= t.soBlockToiDa)
          .map(so => ({ soBlock: so, tuNgay: so === t.b0 ? t.ngayBatDau : moc[so].tuNgay, denNgay: moc[so].denNgay }));
      },
    };
  },

  // Đặt / sửa lịch của nhóm: ngày bắt đầu Block 1 + số tuần mỗi block, và
  // ngày riêng từng block. Xem trước khoảng ngày tính ngay trên máy, cùng
  // công thức với máy chủ.
  moDatLich(l) {
    const lich = l.lich || {};
    const ov = UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:10px">
        App tự chia các block liền nhau từ ngày bắt đầu Block 1, mỗi block bằng số tuần dưới đây (mặc định 7 tuần:
        5 tuần học và 2 tuần củng cố). Bé nào bắt đầu khác nhóm thì đặt "Lịch riêng" cho bé đó.
      </div>
      <div class="field"><label for="kb-blk-ngay">Ngày bắt đầu Block 1</label>
        <input type="date" id="kb-blk-ngay" value="${UI.esc(lich.ngayBatDau || '')}"></div>
      <div class="field"><label for="kb-blk-so-tuan">Số tuần mỗi block</label>
        <input type="number" id="kb-blk-so-tuan" min="4" max="12" step="1" inputmode="numeric" value="${UI.esc(String(lich.soTuanBlock || 7))}"></div>
      ${this.htmlSuaNgayBlock((l.ngayRieng || []).length > 0)}
      <button class="btn primary block mt-14" id="kb-blk-luu-lich">${UI.icon('check', 18)} Lưu lịch</button>
    `, `Lịch Cambridge theo block${l.tenNhom ? ` · ${l.tenNhom}` : ''}`);
    if (!ov) return;
    const oNgay = ov.querySelector('#kb-blk-ngay');
    const oTuan = ov.querySelector('#kb-blk-so-tuan');
    const ngayBlock = this.ganNgayBlock(ov, () => {
      const w = Number(oTuan.value);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(oNgay.value) || !(Number.isInteger(w) && w >= 4 && w <= 12)) return null;
      return { ngayBatDau: oNgay.value, b0: 1, soBlockToiDa: l.soBlockToiDa || 6, soTuan: w };
    }, l.ngayRieng);
    oNgay.oninput = ngayBlock.ve;
    oNgay.onchange = ngayBlock.ve;
    oTuan.oninput = ngayBlock.ve;
    ov.querySelector('#kb-blk-luu-lich').onclick = () => this.blkGoi(async () => {
      if (!oNgay.value) { UI.toast('Cô chọn ngày bắt đầu Block 1 nhé', 'error'); return; }
      try {
        await API.put('/api/kehoachbe/block/lich', { classId: l.classId, ngayBatDau: oNgay.value, soTuanBlock: Number(oTuan.value),
          cacBlock: ngayBlock.cacBlock() });
      } catch (err) { UI.toast(err.message, 'error'); return; }
      UI.closeModal();
      UI.toast('Đã lưu lịch Cambridge theo block của nhóm', 'success');
      this.veLaiBlock();
    });
  },

  // Lịch riêng của một bé: "đang học Block n từ ngày …"; lứa chỉ văn phòng /
  // quản lý chọn. "Về lịch của nhóm" bỏ lịch riêng (máy chủ giữ vết).
  // Ô ngày chỉ điền sẵn khi bé đã có lịch riêng có ngày — điền sẵn hôm nay là
  // một lần bấm Lưu đưa bé về "Block 1 từ hôm nay" trong khi nhóm đang ở block
  // khác. Ngày trống: ô block khoá, không gửi — bé theo block của nhóm.
  moLichRieng(be, l) {
    if (!be) return;
    const r = be.rieng || {};
    const ngayCu = r.ngayBatDau || '';
    const so = (ngayCu && r.blockBatDau) || (be.blockHienTai || {}).soBlock || 1;
    const tenLua = { '3-4': '3–4 tuổi', '4-5': '4–5 tuổi', '5-6': '5–6 tuổi' };
    const ov = UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:10px">
        Bé vào giữa năm hoặc học theo nhịp riêng: chọn block bé đang học và ngày bắt đầu block đó. Các block sau tự nối tiếp,
        mỗi block ${UI.esc(String((l.lich || {}).soTuanBlock || 7))} tuần như nhóm.
      </div>
      <div class="field"><label for="kb-blk-rieng-block">Bé đang học</label>
        <select id="kb-blk-rieng-block" ${ngayCu ? '' : 'disabled'}>
          ${Array.from({ length: l.soBlockToiDa || 6 }, (_, i) => `<option value="${i + 1}" ${i + 1 === so ? 'selected' : ''}>Block ${i + 1}</option>`).join('')}
        </select></div>
      <div class="field"><label for="kb-blk-rieng-ngay">Từ ngày</label>
        <input type="date" id="kb-blk-rieng-ngay" value="${UI.esc(ngayCu)}">
        <div class="hint">Để trống ngày thì bé theo khoảng ngày và block của nhóm${l.duocDatLua ? ' — dùng khi chỉ cần chọn lứa' : ''}. Chọn ngày rồi mới chọn được block.</div></div>
      ${this.htmlSuaNgayBlock((r.ngayRieng || []).length > 0)}
      ${l.duocDatLua ? `
        <div class="field"><label for="kb-blk-rieng-lua">Lứa Cambridge</label>
          <select id="kb-blk-rieng-lua">
            <option value="">Theo tuổi của bé${!r.lua && be.tenLua ? ` (${UI.esc(be.tenLua)})` : ''}</option>
            ${Object.entries(tenLua).map(([ma, ten]) => `<option value="${ma}" ${r.lua === ma ? 'selected' : ''}>${ten}</option>`).join('')}
          </select>
          <div class="hint">Bé học theo lộ trình của lứa này cả năm học.</div></div>` : ''}
      <div class="field"><label for="kb-blk-rieng-ly-do">Lý do (không bắt buộc)</label>
        <input id="kb-blk-rieng-ly-do" maxlength="300" value="${UI.esc(r.lyDo || '')}" placeholder="Ví dụ: bé vào trường tháng 11"></div>
      <button class="btn primary block mt-8" id="kb-blk-luu-rieng">${UI.icon('check', 18)} Lưu lịch riêng</button>
      ${be.rieng ? '<button class="btn outline block mt-8" id="kb-blk-bo-rieng">Về lịch của nhóm</button>' : ''}
    `, `Lịch riêng · ${be.hoTen}`);
    if (!ov) return;
    const oNgay = ov.querySelector('#kb-blk-rieng-ngay');
    const oBlock = ov.querySelector('#kb-blk-rieng-block');
    const ngayBlock = this.ganNgayBlock(ov, () => (/^\d{4}-\d{2}-\d{2}$/.test(oNgay.value)
      ? { ngayBatDau: oNgay.value, b0: Number(oBlock.value) || 1, soBlockToiDa: be.soBlockToiDa || l.soBlockToiDa || 6,
        soTuan: (l.lich || {}).soTuanBlock || 7 }
      : null), r.ngayRieng);
    oNgay.oninput = oNgay.onchange = () => { oBlock.disabled = !oNgay.value; ngayBlock.ve(); };
    oBlock.onchange = ngayBlock.ve;
    const gui = (than, bao) => this.blkGoi(async () => {
      try { await API.put('/api/kehoachbe/block/lich-be', than); } catch (err) { UI.toast(err.message, 'error'); return; }
      UI.closeModal();
      UI.toast(bao, 'success');
      this.veLaiBlock();
    });
    ov.querySelector('#kb-blk-luu-rieng').onclick = () => {
      const oLua = ov.querySelector('#kb-blk-rieng-lua');
      gui({
        studentId: be.studentId,
        ...(oNgay.value ? { blockBatDau: Number(oBlock.value), cacBlock: ngayBlock.cacBlock() } : {}),
        ngayBatDau: oNgay.value,
        lyDo: ov.querySelector('#kb-blk-rieng-ly-do').value.trim(),
        ...(oLua ? { lua: oLua.value } : {}),
      }, `Đã lưu lịch riêng của bé ${be.hoTen}`);
    };
    const bo = ov.querySelector('#kb-blk-bo-rieng');
    if (bo) bo.onclick = () => gui({ studentId: be.studentId, boRieng: true }, `Bé ${be.hoTen} đã về lịch của nhóm`);
  },

  // NHÌN LẠI CUỐI BLOCK — cùng khung với nhìn lại cuối tháng (toàn màn hình,
  // nút bấm thẳng, thanh Đóng / Lưu dính ở đáy). Mỗi mục tiêu một lần, dưới
  // tuần đầu tiên nó xuất hiện. "Chưa quan sát thấy" luôn có, cùng kiểu với
  // mọi nút khác (QUY TẮC 2). Đầu màn là hai ô việc làm tiếp (QUY TẮC 5).
  // Không đếm "đã nhìn lại bao nhiêu mục", không thanh, không màu theo mức.
  moNhinLaiBlock(p, beL = {}) {
    const k = p.ke;
    if (!k || !p.block) return;
    const nl = p.nhinLai || {};
    const daCo = new Set();
    const nhom = [];
    for (const m of p.block.mon) {
      const tuan = [];
      for (const t of m.tuan) {
        const moi = t.muc.filter(x => !daCo.has(x.baiHocId));
        for (const x of moi) daCo.add(x.baiHocId);
        if (moi.length) tuan.push({ t, moi });
      }
      if (tuan.length) nhom.push({ m, tuan, so: tuan.reduce((s, x) => s + x.moi.length, 0) });
    }
    if (!nhom.length) return UI.toast('Block này chưa có mục tiêu nào để nhìn lại', 'error');
    const nhanO = (chu) => `<div class="small muted" style="margin-top:10px">${chu}</div>`;
    const mucDoNut = (dang) => this.nutMucCt('nuoc-ngoai', dang, p);
    const tiepTuc = (p.tiepTuc || []).map(t => ({ ma: t.ma, chu: t.ten }));
    const theMuc = (x) => {
      const cu = nl[x.baiHocId] || {};
      return `
        <div class="kb-bnl-muc" data-bai="${UI.esc(x.baiHocId)}" style="padding:12px 0;border-top:1px solid var(--line)">
          <div style="font-weight:700;line-height:1.5;overflow-wrap:anywhere">${x.ma ? `${UI.esc(x.ma)} · ` : ''}${UI.esc(x.ten)}</div>
          ${nhanO('Mức độ')}
          ${this.hangNut('kb-bnl-md', '', mucDoNut(cu.mucDo), cu.mucDo)}
          ${nhanO('Ở block sau')}
          ${this.hangNut('kb-bnl-tt', '', tiepTuc, cu.tiepTuc, 'Không')}
          ${cu.nhanXet
    ? `<textarea class="kb-bnl-nx mt-8" rows="2" style="width:100%" placeholder="Ghi chú thêm (không bắt buộc)">${UI.esc(cu.nhanXet)}</textarea>`
    : '<button type="button" class="btn sm outline kb-bnl-mo-nx mt-8">Ghi chú</button>'}
        </div>`;
    };
    const ov = UI.modal(`
      <div class="kb-nl kb-bnl" style="max-width:980px;margin:0 auto">
        <div class="list-row" style="border-bottom:none;padding-top:0">
          ${UI.avatar(beL.avatar, 40)}
          <div class="row-main"><div class="row-title">${UI.esc(p.hoTen)}</div>
            <div class="row-sub">Cambridge · ${UI.esc(this.tenBlock(p.block))}</div></div>
        </div>
        <div class="muted small" style="line-height:1.6;margin-bottom:12px">
          Đây là chỗ <b>nhìn lại</b>, không phải chỗ chấm điểm. "Chưa dạy" là việc của cô,
          <b>không phải bé không làm được</b> — chọn nó là bình thường.
          Bấm nút để chọn, bấm lại để bỏ chọn. Mục nào cần làm tiếp thì chọn ở "Ở block sau".
        </div>
        ${this.bangDienGiai(this.thangCt('nuoc-ngoai', p))}
        <div style="border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:12px">
          <div class="field"><label for="kb-bnl-o-lop">Ở lớp, cô làm gì tiếp</label>
            <textarea id="kb-bnl-o-lop" rows="2" maxlength="1000" placeholder="Ví dụ: cô cho các con đếm đồ vật trong giờ chơi góc">${UI.esc(k.oLop || '')}</textarea></div>
          <div class="field" style="margin-bottom:6px"><label for="kb-bnl-o-nha">Ở nhà, gia đình chơi gì cùng con</label>
            <textarea id="kb-bnl-o-nha" rows="2" maxlength="1000" placeholder="Ví dụ: cùng con đếm bát đũa khi dọn cơm">${UI.esc(k.oNha || '')}</textarea></div>
          <div class="muted small" style="line-height:1.6">
            Mỗi nhận định đi kèm một việc làm tiếp: cô chọn mức cho mục tiêu nào thì ghi ít nhất một trong hai ô này.
            Mục còn ở mức "Chưa dạy" thì không cần ghi.
          </div>
        </div>
        ${nhom.length > 1 ? `
          <div class="flex" style="gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <button type="button" class="btn sm outline" id="kb-bnl-mo-het">Mở hết</button>
            <button type="button" class="btn sm outline" id="kb-bnl-gon-het">Thu gọn hết</button>
          </div>` : ''}
        ${nhom.map((n, i) => `
          <details class="kb-nl-nhom" data-nhom="${UI.esc(n.m.linhVucCon)}" ${i === 0 ? 'open' : ''}
            style="border:1px solid var(--line);border-radius:12px;margin-bottom:12px;padding:0 14px">
            <summary style="cursor:pointer;padding:12px 0;min-height:44px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-weight:750">${UI.esc(n.m.ten)}</span>
              <span class="muted small">· ${UI.esc(String(n.so))} mục tiêu</span>
              <span class="btn sm outline kb-nl-mo" style="margin-left:auto;pointer-events:none">${i === 0 ? 'Thu gọn' : 'Mở rộng'}</span>
            </summary>
            ${n.tuan.map(({ t, moi }) => `
              <div class="small muted kb-bnl-tuan" style="font-weight:600;margin-top:10px">${UI.esc(t.nhan)}${t.laCungCo ? ' · tuần củng cố' : ''}</div>
              ${moi.map(theMuc).join('')}`).join('')}
          </details>`).join('')}
        <div class="kb-nl-thanh" style="position:sticky;bottom:0;z-index:2;display:flex;gap:8px;background:var(--surface);
          border-top:1px solid var(--line);margin-top:8px;padding:10px 0 calc(10px + env(safe-area-inset-bottom))">
          <button type="button" class="btn outline" id="kb-bnl-dong">Đóng</button>
          <button type="button" class="btn primary" id="kb-bnl-luu" style="flex:1">${UI.icon('check', 18)} Lưu phần nhìn lại</button>
        </div>
      </div>
    `, 'Nhìn lại cuối block');
    if (!ov) return;
    this.toanManHinh(ov);

    for (const hang of ov.querySelectorAll('.kb-nl-chon')) {
      for (const nut of hang.querySelectorAll('.kb-nl-nut')) nut.onclick = () => this.chonNut(hang, nut.dataset.gt);
    }
    for (const n of ov.querySelectorAll('.kb-nl-nhom')) {
      n.addEventListener('toggle', () => { n.querySelector('.kb-nl-mo').textContent = n.open ? 'Thu gọn' : 'Mở rộng'; });
    }
    const moHet = (mo) => { for (const n of ov.querySelectorAll('.kb-nl-nhom')) n.open = mo; };
    const nutMo = ov.querySelector('#kb-bnl-mo-het');
    if (nutMo) nutMo.onclick = () => moHet(true);
    const nutGon = ov.querySelector('#kb-bnl-gon-het');
    if (nutGon) nutGon.onclick = () => moHet(false);
    // Ô ghi chú mở bằng nút — không vẽ sẵn vài chục ô chữ trên điện thoại.
    for (const b of ov.querySelectorAll('.kb-bnl-mo-nx')) {
      b.onclick = () => {
        const o = document.createElement('textarea');
        o.className = 'kb-bnl-nx mt-8';
        o.rows = 2;
        o.style.width = '100%';
        o.placeholder = 'Ghi chú thêm (không bắt buộc)';
        b.replaceWith(o);
        o.focus();
      };
    }

    const chup = () => [...ov.querySelectorAll('.kb-nl-chon')].map(h => h.dataset.gt)
      .concat([...ov.querySelectorAll('textarea')].map(o => o.value)).join('\u0001');
    const banDau = chup();
    ov.querySelector('#kb-bnl-dong').onclick = () => {
      if (chup() !== banDau && !confirm('Cô chưa lưu phần vừa chọn. Đóng mà không lưu?')) return;
      UI.closeModal();
    };
    // Chỉ gửi mục cô có đổi — mục không gửi thì máy chủ giữ nguyên.
    ov.querySelector('#kb-bnl-luu').onclick = () => this.blkGoi(async () => {
      const muc = [];
      for (const el of ov.querySelectorAll('.kb-bnl-muc')) {
        const cu = nl[el.dataset.bai] || {};
        const o = el.querySelector('.kb-bnl-nx');
        const moi = {
          baiHocId: el.dataset.bai,
          mucDo: el.querySelector('.kb-bnl-md').dataset.gt,
          tiepTuc: el.querySelector('.kb-bnl-tt').dataset.gt,
          nhanXet: o ? o.value.trim() : (cu.nhanXet || ''),
        };
        if (moi.mucDo !== (cu.mucDo || '') || moi.tiepTuc !== (cu.tiepTuc || '') || moi.nhanXet !== (cu.nhanXet || '')) muc.push(moi);
      }
      try {
        await API.put('/api/kehoachbe/block/nhin-lai', {
          id: k.id, muc,
          oLop: ov.querySelector('#kb-bnl-o-lop').value.trim(),
          oNha: ov.querySelector('#kb-bnl-o-nha').value.trim(),
        });
      } catch (err) { UI.toast(err.message, 'error'); return; }
      UI.toast('Đã lưu phần nhìn lại cuối block', 'success');
      UI.closeModal();
      this.veLaiBlock();
    });
  },

  // ================= Màn duyệt của quản lý =================
  //
  // Góp ý 06/10 (mục 6): "Quản lý có màn hình xem theo Ngày/Tháng/Năm để duyệt
  // kế hoạch (duyệt từng em hoặc duyệt hàng loạt theo nhóm). Nếu từ chối, bắt
  // buộc nhập lý do để hệ thống gửi thông báo trả về cho giáo viên."
  //
  // Mỗi dòng là MỘT PHẦN chương trình của một bé — Montessori, Cambridge và
  // Thể chất do ba cô khác nhau gửi, duyệt riêng từng phần.
  async veDuyet(than) {
    const d0 = this._data;
    const dy = this._dy;
    let d;
    let blk;
    try {
      // Kế hoạch Cambridge theo block (Đ276) không theo kỳ gửi: mọi bản đang
      // chờ. Hỏng thì màn duyệt tháng vẫn hiện, chỉ thiếu khối block.
      [d, blk] = await Promise.all([
        API.get(this.urlDuyet(dy.trangThai)),
        API.get('/api/kehoachbe/block/cho-duyet').catch(() => null),
      ]);
    } catch (err) { than.innerHTML = UI.emptyState('🧭', err.message); return; }
    this._duyet = d;
    this._soBlockCho = blk ? blk.tong || 0 : 0;
    this.datSoTabDuyet(d.trangThai === 'cho-duyet' ? d.tong : await this.demChoDuyet());
    const oMoc = dy.ky === 'ngay' ? `<input type="date" id="kb-dy-moc" value="${UI.esc(d.moc)}">`
      : dy.ky === 'thang' ? `<input type="month" id="kb-dy-moc" value="${UI.esc(d.moc)}">`
        : `<input type="number" id="kb-dy-moc" min="2020" max="2100" value="${UI.esc(d.moc)}">`;
    const dxCho = (d0.danhSach || []).filter(x => x.ke && x.ke.deXuat && x.ke.deXuat.trangThai === 'cho-duyet');
    const choDuyet = d.trangThai === 'cho-duyet';

    than.innerHTML = `
      <div id="kb-dy-block">${this.htmlDuyetBlock(blk)}</div>
      <div class="card">
        <div class="grid-2">
          <div class="field" style="margin:0">
            <label>Xem theo</label>
            <select id="kb-dy-ky">
              <option value="ngay" ${dy.ky === 'ngay' ? 'selected' : ''}>Ngày gửi</option>
              <option value="thang" ${dy.ky === 'thang' ? 'selected' : ''}>Tháng gửi</option>
              <option value="nam" ${dy.ky === 'nam' ? 'selected' : ''}>Năm gửi</option>
            </select>
          </div>
          <div class="field" style="margin:0"><label>${dy.ky === 'ngay' ? 'Ngày' : dy.ky === 'thang' ? 'Tháng' : 'Năm'}</label>${oMoc}</div>
        </div>
        <div class="field mt-8" style="margin-bottom:0">
          <label>Hiện</label>
          <select id="kb-dy-tt">
            <option value="cho-duyet" ${choDuyet ? 'selected' : ''}>Đang chờ duyệt</option>
            <option value="tat-ca" ${choDuyet ? '' : 'selected'}>Mọi phần đã gửi (cả đã duyệt, đã gửi lại)</option>
          </select>
        </div>
        <div class="muted small mt-8" style="line-height:1.6">
          ${UI.esc(String(d.tong))} phần kế hoạch. Duyệt từng bé hoặc cả nhóm một lần;
          <b>gửi lại thì phải ghi một dòng vì sao</b> — cô được báo ngay và đọc dòng đó để sửa.
        </div>
      </div>

      ${(d.nhom || []).map(n => this.theNhomDuyet(n, choDuyet)).join('')}
      ${!(d.nhom || []).length ? UI.emptyState('🧭', choDuyet ? 'Không có phần kế hoạch nào chờ duyệt trong khoảng này.' : 'Chưa có phần kế hoạch nào được gửi trong khoảng này.') : ''}

      ${dxCho.length ? `
        <div class="card">
          <div class="card-title">Đề xuất sửa kế hoạch đã duyệt · nhóm ${UI.esc(((d0.nhom || []).find(c => c.id === d0.classId) || {}).name || '')}, tháng ${UI.esc(this.thangSo(d0.thang))}</div>
          <div class="muted small" style="line-height:1.6">
            Đề xuất kèm <b>bản sửa</b>: đồng ý thì bản đó thay bản đã duyệt ngay, gia đình thấy bản mới.
            Đề xuất chỉ có lời: đồng ý thì phần đó <b>mở lại</b> cho cô sửa, sửa xong cô gửi duyệt lại.
            Từ chối thì ghi một dòng vì sao.
          </div>
        </div>
        ${dxCho.map(x => `
          <div class="card kb-dx-the">
            <div class="list-row" style="border-bottom:none;padding-top:0">
              ${UI.avatar(x.avatar, 40)}
              <div class="row-main">
                <div class="row-title">${UI.esc(x.hoTen)}</div>
                <div class="row-sub">${UI.esc(x.ke.deXuat.coDeXuatTen || '')} đề xuất ${UI.esc(UI.timeAgo(x.ke.deXuat.taoLuc))}</div>
              </div>
            </div>
            <div class="small" style="line-height:1.6"><b>Lý do:</b> ${UI.esc(x.ke.deXuat.lyDo)}</div>
            ${x.ke.deXuat.ban ? this.veBanDeXuat(x.ke, x.ke.deXuat.ban)
    : (x.ke.deXuat.noiDung ? `<div class="small mt-8" style="white-space:pre-wrap;line-height:1.6">${UI.esc(x.ke.deXuat.noiDung)}</div>` : '')}
            <div class="${x.ke.deXuat.ban ? 'flex' : 'grid-2'} mt-8" style="${x.ke.deXuat.ban ? 'flex-direction:column;gap:8px;align-items:stretch' : ''}">
              <button class="btn success-soft" data-dx-duyet="${UI.esc(x.ke.deXuat.id)}" data-dx-ban="${x.ke.deXuat.ban ? '1' : ''}">${UI.icon('check', 16)} ${x.ke.deXuat.ban ? 'Đồng ý, thay bản đã duyệt' : 'Đồng ý, mở lại'}</button>
              <button class="btn danger-soft" data-dx-tu-choi="${UI.esc(x.ke.deXuat.id)}">Từ chối</button>
            </div>
          </div>`).join('')}` : ''}`;

    document.getElementById('kb-dy-ky').onchange = (e) => { dy.ky = e.target.value; dy.moc = ''; this.veDuyet(than); };
    document.getElementById('kb-dy-moc').onchange = (e) => { dy.moc = String(e.target.value || ''); this.veDuyet(than); };
    document.getElementById('kb-dy-tt').onchange = (e) => { dy.trangThai = e.target.value; this.veDuyet(than); };
    for (const b of than.querySelectorAll('[data-dx-duyet]')) {
      b.onclick = () => this.duyetDeXuat(b.dataset.dxDuyet, 'da-duyet', '', !!b.dataset.dxBan);
    }
    for (const b of than.querySelectorAll('[data-dx-tu-choi]')) {
      b.onclick = () => this.moTuChoiDeXuat(b.dataset.dxTuChoi);
    }
    const phanCua = (nut) => {
      const [keId, chuongTrinh] = String(nut).split('|');
      return { keId, chuongTrinh };
    };
    const phanNhom = (classId) => {
      const n = (d.nhom || []).find(x => x.classId === classId);
      return n ? n.ds.filter(x => x.trangThai === 'cho-duyet' && !x.laCuaToi).map(x => ({ keId: x.keId, chuongTrinh: x.chuongTrinh })) : [];
    };
    for (const b of than.querySelectorAll('[data-duyet-phan]')) b.onclick = () => this.duyet([phanCua(b.dataset.duyetPhan)], 'da-duyet');
    for (const b of than.querySelectorAll('[data-tra-phan]')) b.onclick = () => this.moTraLai([phanCua(b.dataset.traPhan)]);
    for (const b of than.querySelectorAll('[data-duyet-nhom]')) b.onclick = () => this.duyet(phanNhom(b.dataset.duyetNhom), 'da-duyet');
    for (const b of than.querySelectorAll('[data-tra-nhom]')) b.onclick = () => this.moTraLai(phanNhom(b.dataset.traNhom));
    for (const b of than.querySelectorAll('[data-blk-duyet]')) b.onclick = () => this.duyetBlock([b.dataset.blkDuyet], 'da-duyet');
    for (const b of than.querySelectorAll('[data-blk-tra-lai]')) b.onclick = () => this.moTraLaiBlock([b.dataset.blkTraLai]);
    for (const b of than.querySelectorAll('[data-blk-duyet-nhom]')) {
      const n = ((blk || {}).nhom || []).find(x => x.classId === b.dataset.blkDuyetNhom);
      b.onclick = () => this.duyetBlock(n ? n.ds.filter(x => !x.laCuaToi).map(x => x.id) : [], 'da-duyet');
    }
    for (const b of than.querySelectorAll('[data-blk-xem]')) b.onclick = () => this.xemMucTieuBlock(b.dataset.blkXem, b.dataset.so);
  },

  // KẾ HOẠCH CAMBRIDGE THEO BLOCK CHỜ DUYỆT (Đ276): theo nhóm; mỗi bé một block.
  // Người gửi không tự duyệt bản của mình; gửi lại bắt buộc lý do.
  htmlDuyetBlock(blk) {
    if (!blk || !blk.tong) return '';
    return `
      <div class="card">
        <div class="card-title">Kế hoạch Cambridge theo block chờ duyệt</div>
        <div class="muted small" style="line-height:1.6">
          Mỗi kế hoạch có đủ mọi mục tiêu của block theo lộ trình Cambridge. Quản lý đọc lời nhắn của cô cho gia đình
          rồi duyệt; <b>gửi lại thì ghi một dòng vì sao</b>.
        </div>
      </div>
      ${blk.nhom.map((n) => {
        const duoc = n.ds.filter(x => !x.laCuaToi).length;
        return `
        <div class="card kb-blk-nhom-duyet" data-nhom="${UI.esc(n.classId)}">
          <div class="card-title">Nhóm ${UI.esc(n.tenNhom)} <span class="muted small" style="font-weight:400">· ${UI.esc(String(n.ds.length))} kế hoạch</span></div>
          ${duoc > 1 ? `<button class="btn success-soft block" style="margin-bottom:10px" data-blk-duyet-nhom="${UI.esc(n.classId)}">${UI.icon('check', 16)} Duyệt cả nhóm (${UI.esc(String(duoc))})</button>` : ''}
          ${n.ds.map(x => `
            <div class="kb-blk-dong-duyet" data-ke="${UI.esc(x.id)}" style="border-top:1px solid var(--line);padding:10px 0">
              <div class="row-title">${UI.esc(x.hoTen)} <span class="muted small" style="font-weight:400">· ${UI.esc(x.tenLua)}</span></div>
              <div class="row-sub">${UI.esc(this.tenBlock(x))} · ${UI.esc(String(x.soMucTieu))} mục tiêu</div>
              <div class="row-sub">${UI.esc(x.coLapTen || 'Cô')} gửi ${UI.esc(UI.timeAgo(x.guiLuc))}</div>
              ${x.ghiChu ? `<div class="small mt-8" style="line-height:1.6"><span class="muted">Lời nhắn của cô:</span> ${UI.esc(x.ghiChu)}</div>` : ''}
              <button type="button" class="btn sm outline mt-8" data-blk-xem="${UI.esc(x.studentId)}" data-so="${UI.esc(String(x.soBlock))}">Xem mục tiêu</button>
              ${x.laCuaToi ? '<div class="muted small mt-8">Kế hoạch này do chính anh/chị gửi duyệt — nhờ một quản lý khác duyệt giúp.</div>' : `
                <div class="grid-2 mt-8">
                  <button class="btn success-soft" data-blk-duyet="${UI.esc(x.id)}">${UI.icon('check', 16)} Duyệt</button>
                  <button class="btn outline" data-blk-tra-lai="${UI.esc(x.id)}">Gửi lại cho cô</button>
                </div>`}
            </div>`).join('')}
        </div>`;
      }).join('')}`;
  },

  async duyetBlock(ids, quyetDinh, yKienDuyet = '') {
    if (!ids.length) return UI.toast('Không có kế hoạch nào để duyệt', 'error');
    return this.blkGoi(async () => {
      let r;
      try { r = await API.post('/api/kehoachbe/block/duyet', { ids, quyetDinh, yKienDuyet }); } catch (err) { UI.toast(err.message, 'error'); return; }
      UI.toast(quyetDinh === 'da-duyet' ? `Đã duyệt ${r.so} kế hoạch Cambridge theo block`
        : `Đã gửi lại ${r.so} kế hoạch Cambridge theo block — cô đã được báo`, 'success');
      UI.closeModal();
      App.route();
    });
  },

  moTraLaiBlock(ids) {
    UI.modal(`
      <div class="field">
        <label for="kb-blk-ykien">Vì sao gửi lại</label>
        <textarea id="kb-blk-ykien" rows="3" placeholder="Ví dụ: cô ghi thêm cho gia đình biết block này các con học gì ở lớp."></textarea>
        <div class="hint">Cô được báo ngay và đọc dòng này để biết phải sửa gì — bỏ trống thì không gửi lại được.</div>
      </div>
      <button class="btn outline block" id="kb-blk-tra-luu">Gửi lại cho cô</button>
    `, 'Gửi lại kế hoạch Cambridge theo block');
    document.getElementById('kb-blk-tra-luu').onclick = () => {
      const y = document.getElementById('kb-blk-ykien').value.trim();
      if (!y) return UI.toast('Quản lý ghi giúp cô một dòng vì sao nhé', 'error');
      return this.duyetBlock(ids, 'tra-lai', y);
    };
  },

  // Quản lý xem đủ mục tiêu của một kế hoạch block trước khi duyệt.
  async xemMucTieuBlock(studentId, soBlock) {
    let p;
    try {
      p = await API.get(`/api/kehoachbe/block?studentId=${encodeURIComponent(studentId)}&soBlock=${encodeURIComponent(soBlock)}`);
    } catch (err) { UI.toast(err.message, 'error'); return; }
    if (!p.block) return UI.toast('Bé này chưa có mục tiêu Cambridge theo block', 'error');
    UI.modal(`
      <div class="kb-blk-xem">
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">${UI.esc(this.tenBlock(p.block))} · lứa ${UI.esc(p.tenLua)}</div>
        ${p.block.mon.map(m => `
          <details class="kb-blk-mon" data-con="${UI.esc(m.linhVucCon)}" open style="border-top:1px solid var(--line);padding:2px 0">
            <summary style="cursor:pointer;padding:10px 0;font-weight:650">${UI.esc(m.ten)}
              <span class="muted small" style="font-weight:400">· ${m.chuaNap ? 'chưa có lộ trình' : `${UI.esc(String(m.soMucTieu))} mục tiêu`}</span></summary>
            ${this.htmlMonBlock(m, p)}
          </details>`).join('')}
        ${p.ke && p.ke.ghiChu ? `<div class="small mt-8" style="line-height:1.6"><span class="muted">Lời nhắn của cô:</span> ${UI.esc(p.ke.ghiChu)}</div>` : ''}
      </div>
    `, `Kế hoạch Cambridge · ${p.hoTen}`);
  },

  theNhomDuyet(n, choDuyet) {
    const nhan = (ds) => (ds || []).map(b => `${UI.esc(b.ten)} <span class="muted">· ${UI.esc(this.ten((this._duyet || {}).nhanBai, b.nhan))}</span>`).join('<br>');
    const tenGoc = (ma) => this.ten((this._duyet || {}).gocLinhVuc, ma);
    // Góp ý 18/11: phần Cambridge / Thể chất chia theo mục con.
    const lvc = (this._duyet || {}).linhVucCon || (this._data || {}).linhVucCon;
    const coTheDuyet = n.ds.filter(x => x.trangThai === 'cho-duyet' && !x.laCuaToi).length;
    return `
      <div class="card">
        <div class="card-title">Nhóm ${UI.esc(n.tenNhom)} <span class="muted small" style="font-weight:400">· ${UI.esc(String(n.ds.length))} phần</span></div>
        ${choDuyet && coTheDuyet > 1 ? `
          <div class="grid-2" style="margin-bottom:10px">
            <button class="btn success-soft" data-duyet-nhom="${UI.esc(n.classId)}">${UI.icon('check', 16)} Duyệt cả nhóm (${UI.esc(String(coTheDuyet))})</button>
            <button class="btn danger-soft" data-tra-nhom="${UI.esc(n.classId)}">Gửi lại cả nhóm</button>
          </div>` : ''}
        ${n.ds.map(x => {
          const tt = this.MAU_DUYET[x.trangThai] || ['', 'gray'];
          const theoGoc = {};
          for (const b of x.baiHoc) (theoGoc[b.gocLinhVuc] = theoGoc[b.gocLinhVuc] || []).push(b);
          return `
          <div class="kb-dong-duyet" style="border-top:1px solid var(--line);padding:10px 0">
            <div class="list-row" style="border-bottom:none;padding:0 0 6px">
              <div class="row-main">
                <div class="row-title">${UI.esc(x.hoTen)} <span class="muted small" style="font-weight:400">· ${UI.esc(this.TEN_CT[x.chuongTrinh] || x.tenChuongTrinh)} · tháng ${UI.esc(this.thangSo(x.thang))}</span></div>
                <div class="row-sub">${UI.esc(x.coLapTen || 'Cô')} gửi ${UI.esc(UI.timeAgo(x.guiLuc))}</div>
              </div>
              ${UI.badge(tt[0], tt[1])}
            </div>
            ${Object.entries(theoGoc).map(([g, ds]) => (this.coMucCon(g, lvc)
    ? this.khoiBai(g, ds, lvc).filter(k => k.ds.length).map(k => `
              <div class="small kb-muc-con" style="line-height:1.7"><span class="muted">${UI.esc(tenGoc(g))} · ${UI.esc(k.ten)}:</span><br>${nhan(k.ds)}</div>`).join('')
    : `
              <div class="small" style="line-height:1.7"><span class="muted">${UI.esc(tenGoc(g))}:</span><br>${nhan(ds)}</div>`)).join('')}
            ${x.muc.map(m => `<div class="small" style="line-height:1.6"><span class="muted">${UI.esc(tenGoc(m.gocLinhVuc))}:</span> ${UI.esc(m.noiDung)}</div>`).join('')}
            ${x.trangThai === 'tra-lai' && x.yKienDuyet ? `<div class="small muted mt-8">Đã gửi lại: ${UI.esc(x.yKienDuyet)}</div>` : ''}
            ${x.trangThai === 'cho-duyet' ? (x.laCuaToi
              ? '<div class="muted small mt-8">Phần này do chính anh/chị gửi duyệt — nhờ một quản lý khác duyệt giúp.</div>'
              : `<div class="grid-2 mt-8">
                  <button class="btn success-soft" data-duyet-phan="${UI.esc(`${x.keId}|${x.chuongTrinh}`)}">${UI.icon('check', 16)} Duyệt</button>
                  <button class="btn danger-soft" data-tra-phan="${UI.esc(`${x.keId}|${x.chuongTrinh}`)}">Gửi lại cho cô</button>
                </div>`) : ''}
          </div>`;
        }).join('')}
      </div>`;
  },

  async duyet(phan, quyetDinh, yKienDuyet = '') {
    if (!phan.length) return UI.toast('Không có phần nào để duyệt', 'error');
    try {
      const r = await API.post('/api/kehoachbe/duyet', { phan, quyetDinh, yKienDuyet });
      UI.toast(quyetDinh === 'da-duyet' ? `Đã duyệt ${r.so} phần kế hoạch` : `Đã gửi lại ${r.so} phần kế hoạch — cô đã được báo`, 'success');
      UI.closeModal();
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  moTraLai(phan) {
    if (!phan.length) return UI.toast('Không có phần nào để gửi lại', 'error');
    UI.modal(`
      <div class="field">
        <label>Vì sao gửi lại</label>
        <textarea id="kb-ykien" rows="3" placeholder="Ví dụ: phần Toán ghi chung quá, cô ghi rõ bé đang làm bộ nào giúp mình."></textarea>
        <div class="hint">Cô được báo ngay và đọc dòng này để biết phải sửa gì — bỏ trống thì không gửi lại được.</div>
      </div>
      <button class="btn danger-soft block" id="kb-tra-luu">Gửi lại cho cô</button>
    `, `Gửi lại ${phan.length} phần kế hoạch`);
    document.getElementById('kb-tra-luu').onclick = () => {
      const y = document.getElementById('kb-ykien').value.trim();
      if (!y) return UI.toast('Quản lý ghi giúp cô một dòng vì sao nhé', 'error');
      this.duyet(phan, 'tra-lai', y);
    };
  },

  // Bản sửa của một đề xuất, cho quản lý đọc trước khi đồng ý: thêm / bỏ / đổi
  // nhãn so với bản đã duyệt, rồi đủ danh sách mới và "Việc khác".
  veBanDeXuat(ke, ban) {
    const td = ban.thayDoi || { them: [], bo: [], doiNhan: [] };
    // Bài sắp bỏ mà cô đã nhìn lại cuối tháng: phần nhìn lại nằm lại trong vết
    // của đề xuất, quản lý nên biết trước khi đồng ý.
    const boCoNhinLai = (ke.baiHoc || []).filter(b => td.bo.includes(b.ten) && (b.mucDo || b.ketQua));
    const tenGoc = (ma) => this.ten((this._data || {}).gocLinhVuc, ma) || ma;
    const dong = (nhan, ds) => (ds.length ? `<div class="small" style="line-height:1.6"><b>${UI.esc(nhan)}:</b> ${ds.map(t => UI.esc(t)).join(', ')}</div>` : '');
    return `
      <div class="kb-dx-ban mt-8" style="border-left:3px solid var(--line);padding-left:10px">
        ${dong('Thêm', td.them)}
        ${dong('Bỏ', td.bo)}
        ${dong('Đổi nhãn', td.doiNhan.map(x => `${x.ten} (${this.tenNhan(x.tu)} → ${this.tenNhan(x.sang)})`))}
        ${!td.them.length && !td.bo.length && !td.doiNhan.length ? '<div class="small muted">Danh sách bài giữ nguyên.</div>' : ''}
        ${boCoNhinLai.length ? `<div class="small muted" style="line-height:1.6">Bài bỏ đã có phần nhìn lại cuối tháng (${UI.esc(boCoNhinLai.map(b => b.ten).join(', '))}) — phần đó vẫn lưu trong vết của đề xuất.</div>` : ''}
        <details style="margin-top:4px">
          <summary class="small" style="cursor:pointer;padding:4px 0">Cả bản sửa (${UI.esc(String(ban.baiHoc.length))} bài)</summary>
          <div class="small" style="line-height:1.7">${ban.baiHoc.map((b, i) => `${i + 1}. ${UI.esc(b.ten)} <span class="muted">· ${UI.esc(this.tenNhan(b.nhan))}</span>`).join('<br>')}</div>
        </details>
        ${(ban.muc || []).map(m => `<div class="small" style="line-height:1.6"><b>Việc khác</b> <span class="muted">(${UI.esc(tenGoc(m.gocLinhVuc))})</span>: ${UI.esc(m.noiDung)}</div>`).join('')}
      </div>`;
  },

  async duyetDeXuat(id, quyetDinh, yKien = '', thayBan = false) {
    try {
      await API.post(`/api/kehoachbe/de-xuat/${encodeURIComponent(id)}/duyet`, { quyetDinh, yKien });
      UI.toast(quyetDinh !== 'da-duyet' ? 'Đã từ chối đề xuất'
        : (thayBan ? 'Đã thay bản đã duyệt bằng bản cô đề xuất — gia đình thấy bản mới' : 'Đã mở lại kế hoạch cho cô sửa'), 'success');
      UI.closeModal();
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  moTuChoiDeXuat(id) {
    UI.modal(`
      <div class="field">
        <label>Vì sao từ chối</label>
        <textarea id="kb-dx-ykien" rows="3" placeholder="Ví dụ: giữ lộ trình tới hết tháng rồi tính, tháng sau đổi."></textarea>
        <div class="hint">Cô đọc dòng này — bỏ trống thì không từ chối được.</div>
      </div>
      <button class="btn danger-soft block" id="kb-dx-tc">Từ chối đề xuất</button>
    `, 'Từ chối đề xuất sửa');
    document.getElementById('kb-dx-tc').onclick = () => {
      const y = document.getElementById('kb-dx-ykien').value.trim();
      if (!y) return UI.toast('Quản lý ghi giúp cô một dòng vì sao nhé', 'error');
      this.duyetDeXuat(id, 'tu-choi', y);
    };
  },

  // ================= Danh mục bài học (văn phòng / quản lý) =================
  //
  // Góp ý 20/10: mỗi khối (góc Montessori, từng mục con của Cambridge / Thể
  // chất, hoặc "Chưa xếp mục") là một khối gập, khối đầu mở sẵn (N1). Mỗi hàng
  // có số thứ tự và nút ↑ ↓ để đổi thứ tự trong khối (N4, N5).
  async veBaiHoc(than) {
    let d;
    try { d = await API.get('/api/kehoachbe/bai-hoc?tatCa=1'); }
    catch (err) { than.innerHTML = UI.emptyState('🧭', err.message); return; }
    // Môn Cambridge theo cơ sở (góp ý 18/11) — chỉ ban giám hiệu nhận được;
    // người khác (403) hoặc máy chủ đời cũ thì không vẽ thẻ này. Lộ trình
    // Cambridge theo tuần (Đ275) hỏng thì kho vẫn vẽ như cũ, chỉ thiếu phần đó.
    const [monCs, lt] = await Promise.all([
      API.get('/api/kehoachbe/mon-co-so').catch(() => null),
      API.get('/api/kehoachbe/lo-trinh?tatCa=1').catch(() => null),
    ]);
    this._lt = lt;
    const goc = d.gocLinhVuc || [];
    const lvc = d.linhVucCon || [];
    this._luaKho = d.luaKho || [];
    // Kho đã có mục tiêu lộ trình Cambridge (Đ275) chưa.
    const coLoTrinh = (d.baiHoc || []).some(b => b.laMucTieu);
    this._khoCoLoTrinh = coLoTrinh;
    const loc = this._locLua || '';
    const tenLua = (ma) => (this._luaKho.find(x => x.ma === ma) || {}).ten || ma;
    const macDinh = this._luaKho.filter(x => x.macDinh).map(x => x.ma);
    // Bài chưa gắn lứa: ghi lứa theo mặc định của mục, không liệt kê từng lứa.
    const chuLua = (b) => {
      if ((b.lua || []).length) return b.lua.map(tenLua).join(', ');
      const ap = b.luaApDung || [];
      if (ap.length && ap.every(m => macDinh.includes(m))) return 'Mẫu giáo (mặc định)';
      if (ap.length === 1 && ap[0] === '0-3') return 'Nhà trẻ (mặc định)';
      return `${ap.map(tenLua).join(', ')} (mặc định)`;
    };
    // Kho chia theo CHƯƠNG TRÌNH rồi tới từng khối, lọc được theo lứa — đúng
    // cách nhà trường mô tả kho bài chuẩn (góp ý 06/10, mục 6).
    // Đang xem lứa nhà trẻ thì không có phần Cambridge (chủ dự án 03/12).
    const theoCt = (d.chuongTrinhTab || []).filter(t => loc !== '0-3' || !(d.ctChiMauGiao || []).includes(t.ma))
      .map(t => ({ ...t, goc: goc.filter(g => (t.goc || []).some(x => x.ma === g.ma)) }));
    // Danh sách ĐỦ của từng khối (kể cả bài đang ẩn và bài bị bộ lọc giấu) —
    // máy chủ chỉ nhận thứ tự mới khi đúng trọn bộ bài của khối.
    const khoiDu = new Map();
    let dau = true;
    // Mục tiêu lộ trình (Đ275) có phần riêng ở trên: khối cũ không liệt kê
    // chúng, nhưng `ids` vẫn ĐỦ để /bai-hoc/sap-xep nhận thứ tự mới.
    const veKhoi = (g, k) => {
      const khoa = `bh|${g.ma}|${k.ma}`;
      khoiDu.set(khoa, { gocLinhVuc: g.ma, linhVucCon: k.ma, ids: k.ds.map(b => b.id),
        hien: k.ds.filter(b => !b.laMucTieu && (!loc || (b.luaApDung || []).includes(loc))).map(b => b.id) });
      const hien = khoiDu.get(khoa).hien;
      const mo = this.moKhoi(khoa, dau);
      dau = false;
      // Khối môn của Ngôn ngữ (Tiếng Việt / Tiếng Anh, 14/12) có tệp mẫu và nút
      // nạp riêng: hàng để trống cột Môn vào đúng môn đó.
      // Khối Cambridge (máy chưa có lộ trình) nạp theo cả góc như trước.
      const conNap = k.ma && g.ma !== 'cambridge' ? k.ma : '';
      const tenNap = conNap ? k.ten : g.ten;
      const chiLua = ((lvc.find(c => c.ma === k.ma) || {}).chiLua || []);
      return `
        <details class="card kb-khoi" data-nho="${UI.esc(khoa)}" data-con="${UI.esc(k.ma)}" ${mo ? 'open' : ''}>
          <summary style="cursor:pointer;font-size:.98rem;font-weight:750">${UI.esc(k.ten || g.ten)}
            <span class="muted small" style="font-weight:400">· ${UI.esc(String(k.ds.filter(b => !b.laMucTieu).length))} bài${
  chiLua.length ? ` · chỉ ${UI.esc(chiLua.join() === '0-3' ? 'nhà trẻ' : chiLua.map(tenLua).join(', '))}` : ''}</span></summary>
          ${hien.length ? hien.map((id, i) => {
            const b = k.ds.find(x => x.id === id);
            return `
            <div class="list-row" style="gap:6px">
              <span class="muted small kb-stt" style="flex:none;min-width:22px;text-align:right">${i + 1}.</span>
              <div class="row-main">
                <div class="row-title" style="font-weight:${b.active ? 600 : 400}">${UI.esc(b.ten)}${b.active ? '' : ' <span class="muted">· đang ẩn</span>'}</div>
                <div class="row-sub">${UI.esc(chuLua(b))}${b.moTa ? ` · ${UI.esc(b.moTa)}` : ''}</div>
              </div>
              <button class="btn sm outline" data-len="${UI.esc(b.id)}" data-khoi="${UI.esc(khoa)}" aria-label="Đưa bài lên"
                style="min-height:36px;padding:6px 10px" ${i === 0 ? 'disabled' : ''}>↑</button>
              <button class="btn sm outline" data-xuong="${UI.esc(b.id)}" data-khoi="${UI.esc(khoa)}" aria-label="Đưa bài xuống"
                style="min-height:36px;padding:6px 10px" ${i === hien.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="btn sm outline" data-sua-bai="${UI.esc(b.id)}" style="min-height:36px;padding:6px 10px">Sửa</button>
            </div>`;
          }).join('') : '<div class="muted small" style="padding-top:8px">Chưa có bài nào ở khối này cho lứa đang xem.</div>'}
          ${g.ma === 'cambridge' && !d.duocNapCambridge ? '<div class="muted small mt-8">Bài Cambridge do hiệu trưởng nạp.</div>' : `<div class="grid-2 mt-8 kb-khoi-excel">
            <a class="btn sm outline" data-mau-goc="${UI.esc(g.ma)}" href="/api/kehoachbe/bai-hoc/mau-excel?goc=${encodeURIComponent(g.ma)}${conNap ? `&con=${encodeURIComponent(conNap)}` : ''}">📥 Tải tệp mẫu ${UI.esc(tenNap)}</a>
            <button class="btn sm outline" data-nap-goc="${UI.esc(g.ma)}" data-nap-con="${UI.esc(conNap)}" data-ten-goc="${UI.esc(tenNap)}">📤 Nạp Excel vào ${UI.esc(tenNap)}</button>
          </div>`}
        </details>`;
    };
    than.innerHTML = `
      <div class="card">
        <div class="muted small" style="line-height:1.7">
          Đây là kho bài cô nhìn thấy khi tích bài cho từng bé. Mỗi bài gắn lứa tuổi
          (nhà trẻ, 3–4, 4–5, 5–6) — cô chỉ thấy bài đúng lứa của bé. Bài không tích
          lứa nào dùng cho mẫu giáo 3–6 tuổi; bé nhà trẻ chỉ thấy bài có tích ô nhà trẻ,
          và nhà trẻ không học Cambridge. Thêm, sửa, đổi thứ tự bằng nút ↑ ↓, hoặc
          <b>ẩn</b> bài không dùng nữa — không xoá, vì kế hoạch tháng cũ vẫn phải hiện đúng tên bài.
        </div>
        <div class="field mt-8" style="margin-bottom:0">
          <label>Xem bài của lứa</label>
          <select id="kb-bh-loc">
            <option value="">Mọi lứa</option>
            ${this._luaKho.map(l => `<option value="${UI.esc(l.ma)}" ${loc === l.ma ? 'selected' : ''}>${UI.esc(l.ten)}</option>`).join('')}
          </select>
        </div>
        <button class="btn primary block mt-8" id="kb-bh-them">${UI.icon('plus', 16)} Thêm bài học</button>
        <div class="grid-2 mt-8">
          <a class="btn outline" id="kb-bh-tai-mau" href="/api/kehoachbe/bai-hoc/mau-excel">📥 Tải tệp mẫu</a>
          <button class="btn outline" id="kb-bh-nap">📤 Tải danh sách bài lên</button>
        </div>
        <input type="file" id="kb-bh-tep" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">
      </div>
      ${monCs && (monCs.coSo || []).length ? this.theMonCoSo(monCs) : ''}
      ${theoCt.map(t => `
        <div class="section-label">${UI.esc(this.TEN_CT[t.ma] || t.chuongTrinh)}</div>
        ${t.ma === 'nuoc-ngoai' && lt ? `<div id="kb-lt">${this.htmlLoTrinh(lt)}</div>` : ''}
        ${t.ma === 'nuoc-ngoai' && coLoTrinh ? '' : t.goc.map(g => {
          // Đã có lộ trình tuần thì Cambridge chỉ còn lộ trình (chủ dự án
          // 14/12: bỏ phần "Bài Cambridge ngoài lộ trình tuần"). Bài cũ vẫn
          // nằm nguyên trong CSDL và vẫn hiện đúng tên trong kế hoạch đã lập —
          // chỉ thôi liệt kê ở kho. Máy CHƯA nạp lộ trình nào thì bài Cambridge
          // thường là cách duy nhất để có Cambridge: giữ khối như trước.
          //
          // Góc chia môn (Ngôn ngữ › Tiếng Việt / Tiếng Anh) LUÔN có đủ khối
          // từng môn, kể cả khi chưa có bài — không thì kho trống trông như
          // không có môn đó để nạp. Môn chỉ cho một lứa (Tiếng Anh: nhà trẻ)
          // ẩn khi đang lọc lứa khác. "Chưa xếp mục" chỉ hiện khi có bài.
          const khoi = this.khoiBai(g.ma, (d.baiHoc || []).filter(b => b.gocLinhVuc === g.ma), lvc, { theoLoTrinh: false })
            .filter((k) => {
              if (g.ma === 'cambridge') return k.ds.some(b => !b.laMucTieu);
              if (!this.coMucCon(g.ma, lvc)) return true;
              if (!k.ma) return k.ds.some(b => !b.laMucTieu);
              const chi = (lvc.find(c => c.ma === k.ma) || {}).chiLua;
              return !loc || !chi || chi.includes(loc);
            });
          return khoi.map(k => veKhoi(g, k)).join('');
        }).join('')}`).join('')}`;
    document.getElementById('kb-bh-loc').onchange = (e) => { this._locLua = e.target.value; this.veBaiHoc(than); };
    for (const o of than.querySelectorAll('.kb-mon-cs')) {
      o.onchange = async () => {
        try {
          await API.put('/api/kehoachbe/mon-co-so', { campusId: o.dataset.coSo, linhVucCon: o.dataset.mon, tat: !o.checked });
          UI.toast(o.checked ? `Đã bật lại ${o.dataset.tenMon} ở ${o.dataset.tenCoSo}`
            : `Đã tắt ${o.dataset.tenMon} ở ${o.dataset.tenCoSo} — kho bài của cơ sở này không còn môn đó`, 'success');
        } catch (err) { o.checked = !o.checked; UI.toast(err.message, 'error'); }
      };
    }
    document.getElementById('kb-bh-them').onclick = () => this.moSuaBai(null, goc, d.baiHoc || [], lvc);
    const oTep = document.getElementById('kb-bh-tep');
    // Nạp cả kho (nút chung) hoặc vào đúng một khối lĩnh vực (09/12, mục 5).
    let gocNap = null;
    document.getElementById('kb-bh-nap').onclick = () => { gocNap = null; oTep.click(); };
    for (const b of than.querySelectorAll('[data-nap-goc]')) {
      b.onclick = () => { gocNap = { ma: b.dataset.napGoc, con: b.dataset.napCon || '', ten: b.dataset.tenGoc }; oTep.click(); };
    }
    oTep.onchange = () => this.napTepBai(oTep, gocNap);
    for (const b of than.querySelectorAll('[data-sua-bai]')) {
      b.onclick = () => this.moSuaBai(b.dataset.suaBai, goc, d.baiHoc || [], lvc);
    }
    for (const b of than.querySelectorAll('[data-len], [data-xuong]')) {
      b.onclick = () => this.doiThuTu(than, khoiDu.get(b.dataset.khoi), b.dataset.len || b.dataset.xuong, b.dataset.len ? -1 : 1);
    }
    this.ganNho(than);
    const vungLt = document.getElementById('kb-lt');
    if (vungLt) this.ganLoTrinh(vungLt, than);
  },

  // Thẻ "Môn Cambridge theo cơ sở": mỗi cơ sở hai công tắc, có tích = cơ sở đó
  // đang dạy môn ấy. Tắt chỉ bỏ môn khỏi kho khi lập mới — bài đã tích trong
  // kế hoạch của bé vẫn giữ nguyên.
  theMonCoSo(m) {
    return `
      <div class="card" id="kb-mon-co-so">
        <div class="card-title">Môn Cambridge theo cơ sở</div>
        <div class="muted small" style="line-height:1.6;margin-bottom:6px">
          Cơ sở chỉ dạy tiếng Anh thì bỏ tích môn không dạy: cô của cơ sở đó không thấy môn ấy trong kho bài
          khi lập kế hoạch. Bài đã có trong kế hoạch của bé vẫn giữ nguyên.
        </div>
        ${(m.coSo || []).map(c => `
          <div class="kb-mon-cs-dong" data-co-so="${UI.esc(c.id)}" style="border-top:1px solid var(--line);padding:8px 0">
            <div style="font-weight:600">${UI.esc(c.name || c.id)}</div>
            ${(m.monTatDuoc || []).map(mon => `
              <label style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 0;cursor:pointer">
                <span>Dạy ${UI.esc(mon.ten)}</span>
                <input type="checkbox" class="kb-mon-cs" data-co-so="${UI.esc(c.id)}" data-mon="${UI.esc(mon.ma)}"
                  data-ten-mon="${UI.esc(mon.ten)}" data-ten-co-so="${UI.esc(c.name || c.id)}"
                  ${(c.tat || []).includes(mon.ma) ? '' : 'checked'} style="width:32px;height:32px;margin:0">
              </label>`).join('')}
          </div>`).join('')}
      </div>`;
  },

  // Đưa một bài lên / xuống MỘT hàng trong danh sách đang hiện. Đang lọc lứa
  // thì bài nhảy qua những bài bộ lọc giấu đi, còn thứ tự của chúng giữ nguyên.
  async doiThuTu(than, khoi, id, huong) {
    const ke = khoi.hien[khoi.hien.indexOf(id) + huong];
    if (!ke) return;
    const ids = khoi.ids.filter(x => x !== id);
    ids.splice(ids.indexOf(ke) + (huong > 0 ? 1 : 0), 0, id);
    try {
      await API.post('/api/kehoachbe/bai-hoc/sap-xep', { gocLinhVuc: khoi.gocLinhVuc, linhVucCon: khoi.linhVucCon, ids });
    } catch (err) { UI.toast(err.message, 'error'); }
    this.veBaiHoc(than);
  },

  moSuaBai(id, goc0, ds, lvc) {
    // Đã có lộ trình tuần thì không thêm bài Cambridge ở đây nữa (14/12): bài
    // thêm tay sẽ không hiện ở kho. Sửa bài cũ vẫn mở được.
    const goc = id || !this._khoCoLoTrinh ? goc0 : goc0.filter(g => g.ma !== 'cambridge');
    const b = id ? (ds.find(x => x.id === id) || {}) : { gocLinhVuc: (goc[0] || {}).ma, ten: '', moTa: '', active: true };
    UI.modal(`
      <div class="field"><label>Góc lĩnh vực</label>
        <select id="kb-bh-goc">${goc.map(g => `<option value="${UI.esc(g.ma)}" ${g.ma === b.gocLinhVuc ? 'selected' : ''}>${UI.esc(g.ten)}</option>`).join('')}</select></div>
      <div class="field" id="kb-bh-con-o"><label>Mục</label>
        <select id="kb-bh-con"></select></div>
      <div class="field"><label>Tên bài</label>
        <input id="kb-bh-ten" value="${UI.esc(b.ten || '')}" placeholder="Ví dụ: Rót nước"></div>
      <div class="field"><label>Mô tả ngắn (không bắt buộc)</label>
        <input id="kb-bh-mota" value="${UI.esc(b.moTa || '')}" placeholder="Giáo cụ, gợi ý cách mời bé"></div>
      <div class="field"><label>Dùng cho lứa</label>
        <div class="flex" style="gap:14px;flex-wrap:wrap">
          ${(this._luaKho || []).map(l => `
            <label class="flex" style="gap:6px;align-items:center;cursor:pointer">
              <input type="checkbox" class="kb-bh-lua" value="${UI.esc(l.ma)}" ${(b.lua || []).includes(l.ma) ? 'checked' : ''}
                style="width:32px;height:32px;margin:0">
              <span>${UI.esc(l.ten)}</span>
            </label>`).join('')}
        </div>
        <div class="hint" id="kb-bh-lua-goi-y">Không tích lứa nào: bài dùng cho mẫu giáo 3–6 tuổi. Bài cho bé nhà trẻ thì tích ô nhà trẻ — Cambridge chỉ dành cho lứa 3–6.</div></div>
      ${id ? `<label class="row-between" style="padding:8px 0">
        <span>Đang dùng (bỏ tích để ẩn)</span>
        <input type="checkbox" id="kb-bh-active" ${b.active ? 'checked' : ''}></label>` : ''}
      <button class="btn primary block mt-8" id="kb-bh-luu">${UI.icon('check', 18)} Lưu</button>
    `, id ? 'Sửa bài học' : 'Thêm bài học');
    // Ô mục đổi theo góc đang chọn; góc không chia mục (Montessori) thì ẩn.
    const selGoc = document.getElementById('kb-bh-goc');
    const selCon = document.getElementById('kb-bh-con');
    const veCon = (chon) => {
      const con = (lvc || []).filter(c => c.gocLinhVuc === selGoc.value);
      selCon.innerHTML = `<option value="">Chưa xếp mục</option>${con.map(c =>
        `<option value="${UI.esc(c.ma)}" ${c.ma === chon ? 'selected' : ''}>${UI.esc(c.ten)}</option>`).join('')}`;
      document.getElementById('kb-bh-con-o').style.display = con.length ? '' : 'none';
    };
    // Môn chỉ cho một lứa (Tiếng Anh: nhà trẻ, 14/12): khoá ô lứa theo môn.
    const goiYLua = document.getElementById('kb-bh-lua-goi-y');
    const chuGoiY = goiYLua.textContent;
    const veLua = () => {
      const chi = ((lvc || []).find(c => c.ma === selCon.value) || {}).chiLua;
      for (const o of document.querySelectorAll('.kb-bh-lua')) {
        o.disabled = !!chi && !chi.includes(o.value);
        if (o.disabled) o.checked = false;
      }
      goiYLua.textContent = chi ? 'Môn Tiếng Anh chỉ dành cho nhóm nhà trẻ — bé mẫu giáo học tiếng Anh ở phần Cambridge.' : chuGoiY;
    };
    veCon(b.linhVucCon || '');
    veLua();
    selGoc.onchange = () => { veCon(selCon.value); veLua(); };
    selCon.onchange = veLua;
    document.getElementById('kb-bh-luu').onclick = async () => {
      const goi = {
        gocLinhVuc: selGoc.value,
        linhVucCon: selCon.value,
        ten: document.getElementById('kb-bh-ten').value.trim(),
        moTa: document.getElementById('kb-bh-mota').value.trim(),
        lua: [...document.querySelectorAll('.kb-bh-lua:checked')].map(o => o.value),
      };
      const ac = document.getElementById('kb-bh-active');
      if (ac) goi.active = ac.checked;
      if (!goi.ten) return UI.toast('Bài học cần có tên', 'error');
      try {
        if (id) await API.put(`/api/kehoachbe/bai-hoc/${encodeURIComponent(id)}`, goi);
        else await API.post('/api/kehoachbe/bai-hoc', goi);
        UI.closeModal();
        UI.toast('Đã lưu danh mục', 'success');
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // TẢI DANH SÁCH BÀI LÊN (phiếu thử 02/12) — xem trước rồi mới lưu, cùng nếp
  // nạp Excel của thực đơn và mẫu báo cáo. Bài trùng tên với bài đang có thì
  // giữ bài đang có; "ẩn bài cũ" kể tên từng bài sẽ ẩn trước khi cô bấm Lưu.
  async napTepBai(oTep, gocNap = null) {
    const f = oTep.files && oTep.files[0];
    oTep.value = '';
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) return UI.toast('Cần tệp Excel dạng .xlsx — tải tệp mẫu của app về rồi điền vào đó nhé', 'error');
    if (f.size > 2 * 1024 * 1024) return UI.toast('Tệp quá lớn — danh sách bài học chỉ vài chục KB', 'error');
    let tep;
    try {
      tep = await new Promise((ok, that) => {
        const r = new FileReader();
        r.onload = () => ok(r.result); r.onerror = () => that(new Error('Không đọc được tệp'));
        r.readAsDataURL(f);
      });
    } catch (err) { return UI.toast(err.message, 'error'); }
    let xem;
    const goc = gocNap ? { goc: gocNap.ma, ...(gocNap.con ? { con: gocNap.con } : {}) } : {};
    try { xem = await API.post('/api/kehoachbe/bai-hoc/nap-excel', { tep, ...goc }); } catch (err) {
      return UI.modal(`
        <div id="kb-nap-loi" class="card" style="line-height:1.6">${UI.esc(err.message)}</div>
        <div class="muted small mt-8">Chưa lưu gì vào kho bài.</div>
        <button class="btn outline block mt-14" onclick="UI.closeModal()">Đã hiểu</button>
      `, 'Chưa nạp được tệp Excel');
    }
    const dong = xem.dong || [];
    const cb = xem.canhBao || [];
    const seAn = xem.seAn || [];
    const nhanViec = { them: ['Thêm mới', 'green'], trung: ['Đã có — giữ bài đang có', 'gray'] };
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Tệp <b>${UI.esc(f.name)}</b>: <b>${UI.esc(String(xem.soThem || 0))}</b> bài thêm mới,
        ${UI.esc(String(xem.soTrung || 0))} bài đã có trong kho (giữ bài đang có, không thêm lần nữa). Xem lại rồi bấm Lưu.
      </div>
      ${cb.length ? `<div class="card" id="kb-nap-canh-bao" style="background:var(--bg-2);margin-bottom:10px">
        ${cb.map(c => `<div class="small" style="line-height:1.6">• ${c.chan ? '<b>Cần sửa:</b> ' : ''}${UI.esc(c.loi)}</div>`).join('')}</div>` : ''}
      <div id="kb-nap-xem" style="max-height:40vh;overflow:auto">
        ${dong.map(x => `
          <div class="list-row kb-nap-dong" data-viec="${UI.esc(x.viec)}" style="align-items:flex-start">
            <div class="row-main" style="min-width:0">
              <div class="row-title">${UI.esc(x.ten)}</div>
              <div class="row-sub">${UI.esc([x.tenGoc, x.tenCon].filter(Boolean).join(' › '))} · ${UI.esc(x.tenLua)}${x.moTa ? ` · ${UI.esc(x.moTa)}` : ''}</div>
            </div>
            ${UI.badge(...(nhanViec[x.viec] || ['', 'gray']))}
          </div>`).join('') || '<div class="muted small">Tệp chưa có bài nào đọc được.</div>'}
      </div>
      ${seAn.length ? `
        <label class="flex mt-14" style="gap:8px;align-items:flex-start;cursor:pointer">
          <input type="checkbox" id="kb-nap-an-cu" style="width:28px;height:28px;margin:0;flex:none">
          <span class="small" style="line-height:1.6">Ẩn các bài cũ của những môn có trong tệp (${UI.esc(String(seAn.length))} bài) —
            ẩn chứ không xoá, kế hoạch đã lập vẫn hiện đúng tên bài.</span>
        </label>
        <details class="mt-8" id="kb-nap-se-an">
          <summary class="small" style="cursor:pointer">Xem ${UI.esc(String(seAn.length))} bài sẽ ẩn</summary>
          <div class="small" style="line-height:1.7">${seAn.map(b => UI.esc([b.tenGoc, b.tenCon, b.ten].filter(Boolean).join(' › '))).join('<br>')}</div>
        </details>` : ''}
      ${xem.soLoi ? `<div class="small mt-14" id="kb-nap-con-loi" style="line-height:1.6">Tệp còn ${UI.esc(String(xem.soLoi))} hàng cần sửa. Sửa trong tệp rồi nạp lại nhé.</div>`
        : (xem.soThem || seAn.length ? `<button class="btn primary block mt-14" id="kb-nap-luu">${UI.icon('check', 18)} Lưu vào kho bài</button>` : '')}
    `, gocNap ? `Xem trước bài cho khối ${gocNap.ten}` : 'Xem trước danh sách bài');
    const nut = document.getElementById('kb-nap-luu');
    if (!nut) return;
    nut.onclick = async () => {
      const oAn = document.getElementById('kb-nap-an-cu');
      nut.disabled = true;
      try {
        const r = await API.post('/api/kehoachbe/bai-hoc/nap-excel', { tep, ...goc, luu: true, anCu: !!(oAn && oAn.checked) });
        UI.closeModal();
        UI.toast(`Đã thêm ${r.soThem} bài vào kho${r.soAn ? `, ẩn ${r.soAn} bài cũ` : ''}`, 'success');
        App.route();
      } catch (err) { nut.disabled = false; UI.toast(err.message, 'error'); }
    };
  },

  // ================= Lộ trình Cambridge theo tuần (Đ275) =================
  //
  // Chủ dự án 03/12: tệp Cambridge là "kế hoạch học tập theo từng tuần từng
  // block để upload lên"; Cambridge học 9 tháng còn trường học 12 tháng, nên
  // nạp xong vẫn phải chèn thêm tuần ôn tập, kiểm tra và sửa mục tiêu từng tuần.
  //
  // Lứa → Môn → Tuần, mỗi tầng một khối gập. Thân của một môn chỉ dựng khi mở
  // (9 làn × 30 tuần × vài mục là vài nghìn hàng). Nhãn loại (Focus…) là
  // chữ nhẹ, không tô màu; không phần trăm, không chấm điểm.
  //
  // Mọi nút gắn bằng MỘT sự kiện trên `#kb-lt` (thân môn dựng lười, thêm sau).
  htmlLoTrinh(lt) {
    const loc = this._locLua || '';
    // Mục tiêu "Chưa xếp tuần" chưa vào kế hoạch của bé nào (chủ dự án 04/12) —
    // văn phòng cần thấy còn bao nhiêu mục như thế, ở từng môn.
    const chuaXep = (lt.lan || []).map(lan => ({
      lan, n: (lan.chuaXep || []).filter(id => (lt.mucTieu || {})[id] && lt.mucTieu[id].active !== false).length,
    })).filter(x => x.n);
    const soChuaXep = chuaXep.reduce((s, x) => s + x.n, 0);
    return `
      <div class="card">
        <div class="card-title">Lộ trình Cambridge theo tuần</div>
        <div class="muted small" style="line-height:1.6">
          Mỗi lứa, mỗi môn là một lộ trình theo Block / Tuần nạp từ tệp Excel của Cambridge; cuối mỗi block có thêm
          2 tuần củng cố. Nạp xong vẫn chèn thêm được tuần ôn tập, kiểm tra, đổi tên, đổi thứ tự, ẩn tuần, thêm hoặc bỏ
          mục tiêu của từng tuần. Kế hoạch Cambridge của từng bé lấy đủ mục tiêu của các tuần thuộc block.
        </div>
        ${lt.duocNap ? `<button class="btn outline block mt-8" id="kb-lt-nap">📤 Nạp lộ trình Cambridge (chọn được nhiều tệp)</button>
        <input type="file" id="kb-lt-tep" multiple accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>`
    : '<div class="muted small mt-8" id="kb-lt-chi-ht">Lộ trình Cambridge do hiệu trưởng nạp.</div>'}
      </div>
      ${soChuaXep ? `
        <div class="card" id="kb-lt-chua-xep">
          <div class="small" style="line-height:1.6">
            <b>Còn ${UI.esc(String(soChuaXep))} mục tiêu chưa xếp tuần</b>
            (${chuaXep.map(x => UI.esc(`${this.tenMonLt(lt, x.lan.linhVucCon)} ${this.tenLuaLt(lt, x.lan.lua)}: ${x.n}`)).join(', ')})
            — các mục này chưa vào kế hoạch của bé cho tới khi được xếp vào một tuần, kể cả tuần củng cố.
          </div>
        </div>` : ''}
      ${(lt.lua || []).filter(l => !loc || l.ma === loc).map((l) => {
        const khoa = `lt|${l.ma}`;
        return `
        <details class="card kb-lt-lua" data-nho="${UI.esc(khoa)}" ${this.moKhoi(khoa, false) ? 'open' : ''}>
          <summary style="cursor:pointer;font-size:.98rem;font-weight:750">${UI.esc(l.ten)}</summary>
          ${(lt.lan || []).filter(x => x.lua === l.ma).map(lan => this.htmlLanVo(lt, lan)).join('')}
        </details>`;
      }).join('')}`;
  },

  tenMonLt(lt, con) { return this.ten((lt || {}).mon, con) || con; },
  tenLuaLt(lt, lua) { return this.ten((lt || {}).lua, lua) || lua; },
  // Mọi mục tiêu của một làn: có trong một tuần (kể cả liên kết đã bỏ, tuần
  // đã ẩn) hoặc nằm ở "Chưa xếp tuần".
  mucCuaLan(lan) {
    const ids = [];
    for (const t of lan.tuan || []) for (const m of t.muc || []) if (!ids.includes(m.baiHocId)) ids.push(m.baiHocId);
    for (const id of lan.chuaXep || []) if (!ids.includes(id)) ids.push(id);
    return ids;
  },
  chuMucTieu(mt) {
    return `${mt.ma ? `<b class="kb-lt-ma">${UI.esc(mt.ma)}</b> · ` : ''}${UI.esc(mt.ten || '')}${
      mt.active === false ? ' <span class="muted small">· mục tiêu đang ẩn</span>' : ''}`;
  },

  htmlLanVo(lt, lan) {
    const khoa = `lt|${lan.lua}|${lan.linhVucCon}`;
    const mo = this.moKhoi(khoa, false);
    const soTuan = lan.tuan.filter(t => t.active).length;
    const soMuc = this.mucCuaLan(lan).filter(id => ((lt.mucTieu || {})[id] || {}).active !== false).length;
    return `
      <details class="kb-lt-mon" data-nho="${UI.esc(khoa)}" data-lua="${UI.esc(lan.lua)}" data-con="${UI.esc(lan.linhVucCon)}"
        ${mo ? 'open' : ''} style="border-top:1px solid var(--line);padding:2px 0">
        <summary style="cursor:pointer;padding:10px 0;font-weight:650">${UI.esc(this.tenMonLt(lt, lan.linhVucCon))}
          <span class="muted small" style="font-weight:400">· ${lan.tuan.length
            ? `${UI.esc(String(soTuan))} tuần · ${UI.esc(String(soMuc))} mục tiêu` : 'chưa nạp'}</span></summary>
        <div class="kb-lt-mon-than" ${mo ? 'data-da-ve="1"' : ''}>${mo ? this.htmlLan(lt, lan) : ''}</div>
      </details>`;
  },

  htmlLan(lt, lan) {
    const nut = (viec, chu, thuocTinh = '', tat = false) => `<button type="button" class="btn sm outline" data-lt="${viec}" ${thuocTinh}
      style="min-height:36px;padding:6px 10px" ${tat ? 'disabled' : ''}>${chu}</button>`;
    const cuoi = nut('chen-cuoi', '＋ Thêm tuần ở cuối lộ trình', `data-lua="${UI.esc(lan.lua)}" data-con="${UI.esc(lan.linhVucCon)}"`);
    if (!lan.tuan.length && !(lan.chuaXep || []).length) {
      return `<div class="muted small" style="line-height:1.6;padding-bottom:8px">Chưa nạp lộ trình cho môn này.</div>
        <div style="padding-bottom:8px">${cuoi}</div>`;
    }
    let stt = 0;
    let blockTruoc = null;
    const tuanDung = lan.tuan.filter(t => t.active);
    const tuan = lan.tuan.map((t, i) => {
      if (t.active) stt++;
      const khoa = `lt|tuan|${t.id}`;
      const muc = (t.muc || []).filter(m => m.active !== false);
      const id = `data-tuan="${UI.esc(t.id)}"`;
      // Dòng ngăn "Block n" mỗi khi sang block khác (Đ276).
      const b = t.soBlockHieuLuc;
      const ngan = b && b !== blockTruoc
        ? `<div class="kb-lt-block small" style="font-weight:700;padding:10px 0 2px;border-top:1px solid var(--line)">Block ${UI.esc(String(b))}</div>` : '';
      if (b) blockTruoc = b;
      return `${ngan}
        <details class="kb-lt-tuan" data-tuan="${UI.esc(t.id)}" data-nho="${UI.esc(khoa)}" ${this.moKhoi(khoa, false) ? 'open' : ''}
          style="border-top:1px solid var(--line);padding-left:6px">
          <summary style="cursor:pointer;padding:8px 0;font-weight:${t.active ? 600 : 400}" class="${t.active ? '' : 'muted'}">${
            t.active ? `<span class="kb-lt-stt">${UI.esc(String(stt))}.</span> ` : ''}${UI.esc(t.nhan)}${
            t.laCungCo ? '<span class="muted small" style="font-weight:400"> · tuần củng cố</span>' : ''}
            <span class="muted small" style="font-weight:400">· ${t.active ? `${UI.esc(String(muc.length))} mục tiêu` : 'đang ẩn'}</span></summary>
          ${muc.map(m => `
            <div class="kb-lt-dong" data-bai="${UI.esc(m.baiHocId)}" style="display:flex;gap:8px;align-items:flex-start;padding:6px 0">
              <div style="flex:1;min-width:0;line-height:1.5;overflow-wrap:anywhere">${this.chuMucTieu((lt.mucTieu || {})[m.baiHocId] || {})}${
                m.loai ? ` <span class="muted small kb-lt-loai">· ${UI.esc(this.ten(lt.loai, m.loai) || m.loai)}</span>` : ''}</div>
              ${nut('bo-muc', 'Bỏ khỏi tuần', `${id} data-bai="${UI.esc(m.baiHocId)}"`)}
            </div>`).join('') || '<div class="muted small" style="padding:4px 0">Tuần này chưa có mục tiêu nào.</div>'}
          <div class="kb-lt-nut" style="display:flex;flex-wrap:wrap;gap:6px;padding:6px 0 10px">
            ${nut('them-muc', '＋ Thêm mục tiêu', id)}
            ${nut('chen', 'Chèn tuần trước', `${id} data-vi="truoc"`)}
            ${nut('chen', 'Chèn tuần sau', `${id} data-vi="sau"`)}
            ${nut('len', '↑', `${id} aria-label="Đưa tuần lên"`, i === 0)}
            ${nut('xuong', '↓', `${id} aria-label="Đưa tuần xuống"`, i === lan.tuan.length - 1)}
            ${nut('doi-ten', 'Đổi tên', id)}
            ${t.active ? nut('an', 'Ẩn tuần', id) : nut('hien', 'Hiện lại', id)}
          </div>
        </details>`;
    }).join('');
    const chua = (lan.chuaXep || []).filter(bid => (lt.mucTieu || {})[bid]);
    const khoaChua = `lt|chua|${lan.lua}|${lan.linhVucCon}`;
    return `${tuan}
      ${chua.length ? `
        <details class="kb-lt-chua" data-nho="${UI.esc(khoaChua)}" ${this.moKhoi(khoaChua, false) ? 'open' : ''}
          style="border-top:1px solid var(--line);padding-left:6px">
          <summary style="cursor:pointer;padding:8px 0;font-weight:600">Chưa xếp tuần
            <span class="muted small" style="font-weight:400">· ${UI.esc(String(chua.length))} mục tiêu</span></summary>
          ${chua.map(bid => `
            <div class="kb-lt-dong" data-bai="${UI.esc(bid)}" style="padding:6px 0">
              <div style="line-height:1.5;overflow-wrap:anywhere">${this.chuMucTieu(lt.mucTieu[bid])}</div>
              ${tuanDung.length ? `
                <div class="field" style="margin:4px 0 0">
                  <select class="kb-lt-vao-tuan" data-bai="${UI.esc(bid)}" aria-label="Thêm vào tuần">
                    <option value="">Thêm vào tuần…</option>
                    ${tuanDung.map((t, j) => `<option value="${UI.esc(t.id)}">${UI.esc(String(j + 1))}. ${UI.esc(t.nhan)}</option>`).join('')}
                  </select>
                </div>` : ''}
            </div>`).join('')}
        </details>` : ''}
      <div style="border-top:1px solid var(--line);padding:8px 0">${cuoi}</div>`;
  },

  // Gắn sự kiện cho `#kb-lt`. `than` = thân màn kho — nạp tệp xong vẽ lại cả
  // kho (bài Cambridge cũ có thể vừa được ẩn).
  ganLoTrinh(vung, than) {
    const dung = (mon) => {
      const t = mon.querySelector('.kb-lt-mon-than');
      if (!mon.open || t.dataset.daVe) return;
      const lan = ((this._lt || {}).lan || []).find(l => l.lua === mon.dataset.lua && l.linhVucCon === mon.dataset.con);
      if (!lan) return;
      t.innerHTML = this.htmlLan(this._lt, lan);
      t.dataset.daVe = '1';
      this.ganNho(t);
    };
    for (const mon of vung.querySelectorAll('details.kb-lt-mon')) mon.addEventListener('toggle', () => dung(mon));
    // Nút nạp chỉ có ở máy của hiệu trưởng (Đ288).
    const oTep = vung.querySelector('#kb-lt-tep');
    const nutNap = vung.querySelector('#kb-lt-nap');
    if (nutNap && oTep) {
      nutNap.onclick = () => oTep.click();
      oTep.onchange = () => this.napTepLoTrinh(oTep, than);
    }
    vung.onclick = (e) => {
      const nut = e.target.closest('[data-lt]');
      if (nut && vung.contains(nut) && !nut.disabled) this.thaoTacLoTrinh(nut);
    };
    vung.onchange = (e) => {
      const s = e.target.closest('select.kb-lt-vao-tuan');
      if (!s || !s.value) return;
      this.goiLoTrinh('POST', `/tuan/${encodeURIComponent(s.value)}/muc`, { baiHocId: s.dataset.bai }, 'Đã thêm mục tiêu vào tuần');
    };
  },

  // Vẽ lại riêng phần lộ trình từ máy chủ; khối nào đang mở vẫn mở.
  async veLaiLoTrinh() {
    const vung = document.getElementById('kb-lt');
    if (!vung) return;
    try { this._lt = await API.get('/api/kehoachbe/lo-trinh?tatCa=1'); } catch (err) { UI.toast(err.message, 'error'); return; }
    vung.innerHTML = this.htmlLoTrinh(this._lt);
    this.ganNho(vung);
    this.ganLoTrinh(vung, document.getElementById('kb-than'));
  },

  // Một thao tác một lúc, tới khi vẽ lại xong: bấm đúp "Lưu tuần mới" hay ↑
  // không được gửi hai lần (hai tuần "Ôn tập", dời hai bậc).
  async goiLoTrinh(cach, duong, goi, bao) {
    if (this._ltDangGoi) return;
    this._ltDangGoi = true;
    try {
      try {
        await (cach === 'PUT' ? API.put : API.post)(`/api/kehoachbe/lo-trinh${duong}`, goi);
        UI.closeModal();
        if (bao) UI.toast(bao, 'success');
      } catch (err) { UI.toast(err.message, 'error'); return; }
      await this.veLaiLoTrinh();
    } finally { this._ltDangGoi = false; }
  },

  timTuanLt(id) {
    for (const lan of (this._lt || {}).lan || []) {
      const tuan = lan.tuan.find(t => t.id === id);
      if (tuan) return { lan, tuan };
    }
    return {};
  },

  thaoTacLoTrinh(nut) {
    const viec = nut.dataset.lt;
    if (viec === 'chen-cuoi') {
      const l = ((this._lt || {}).lan || []).find(x => x.lua === nut.dataset.lua && x.linhVucCon === nut.dataset.con);
      if (l) this.moChenTuan(l, null, 'sau');
      return;
    }
    const { lan, tuan } = this.timTuanLt(nut.dataset.tuan);
    if (!tuan) return;
    const duong = `/tuan/${encodeURIComponent(tuan.id)}`;
    if (viec === 'them-muc') this.moThemMuc(tuan, lan);
    else if (viec === 'chen') this.moChenTuan(lan, tuan, nut.dataset.vi);
    else if (viec === 'doi-ten') this.moDoiTenTuan(tuan);
    else if (viec === 'bo-muc') this.goiLoTrinh('POST', `${duong}/bo-muc`, { baiHocId: nut.dataset.bai }, 'Đã bỏ mục tiêu khỏi tuần này');
    else if (viec === 'len' || viec === 'xuong') this.goiLoTrinh('POST', `${duong}/doi-cho`, { huong: viec === 'len' ? -1 : 1 });
    else if (viec === 'an' || viec === 'hien') {
      this.goiLoTrinh('PUT', duong, { active: viec === 'hien' },
        viec === 'an' ? `Đã ẩn ${tuan.nhan} — bấm "Hiện lại" để dùng lại` : `Đã hiện lại ${tuan.nhan}`);
    }
  },

  // Chèn tuần (ôn tập, kiểm tra…) trước / sau một tuần, hoặc ở cuối làn.
  moChenTuan(lan, neo, viTri) {
    const lt = this._lt;
    const soBlock = neo && (neo.soBlockHieuLuc || neo.soBlock);
    const goiY = ['Ôn tập', 'Kiểm tra'].concat(soBlock ? [`Ôn tập Block ${soBlock}`] : []);
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:10px">
        ${UI.esc(this.tenMonLt(lt, lan.linhVucCon))} · ${UI.esc(this.tenLuaLt(lt, lan.lua))}: tuần mới nằm
        ${neo ? `${viTri === 'truoc' ? 'ngay trước' : 'ngay sau'} <b>${UI.esc(neo.nhan)}</b>` : 'ở cuối lộ trình'}.
        Nhãn Block / Tuần của các tuần Cambridge giữ nguyên.
      </div>
      <div class="field"><label>Tên tuần</label>
        <input id="kb-lt-ten-tuan" maxlength="80" placeholder="Ví dụ: Ôn tập, Kiểm tra"></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${goiY.map(g => `<button type="button" class="btn sm outline kb-lt-goi-y" data-ten="${UI.esc(g)}">${UI.esc(g)}</button>`).join('')}
      </div>
      <button class="btn primary block mt-14" id="kb-lt-luu-tuan">${UI.icon('check', 18)} Lưu tuần mới</button>
    `, 'Chèn tuần vào lộ trình');
    const o = document.getElementById('kb-lt-ten-tuan');
    for (const b of document.querySelectorAll('#modal-overlay .kb-lt-goi-y')) b.onclick = () => { o.value = b.dataset.ten; o.focus(); };
    document.getElementById('kb-lt-luu-tuan').onclick = () => {
      const ten = o.value.trim();
      if (!ten) return UI.toast('Tuần chèn thêm cần có tên (ví dụ: Ôn tập, Kiểm tra)', 'error');
      return this.goiLoTrinh('POST', '/tuan', {
        lua: lan.lua, linhVucCon: lan.linhVucCon, ten, ...(neo ? { [viTri === 'truoc' ? 'truoc' : 'sau']: neo.id } : {}),
      }, `Đã chèn tuần "${ten}"`);
    };
  },

  moDoiTenTuan(tuan) {
    UI.modal(`
      <div class="field"><label>Tên tuần</label>
        <input id="kb-lt-ten-moi" maxlength="80" value="${UI.esc(tuan.ten || '')}" placeholder="${UI.esc(tuan.goc ? tuan.nhan : 'Ví dụ: Ôn tập')}">
        <div class="hint">${tuan.goc && tuan.soBlock
    ? `Để trống thì tuần về nhãn gốc "Block ${UI.esc(String(tuan.soBlock))} · Tuần ${UI.esc(String(tuan.soTuan))}".`
    : 'Tuần chèn thêm cần có tên.'}</div></div>
      <button class="btn primary block" id="kb-lt-luu-ten">${UI.icon('check', 18)} Lưu tên</button>
    `, 'Đổi tên tuần');
    document.getElementById('kb-lt-luu-ten').onclick = () => {
      const ten = document.getElementById('kb-lt-ten-moi').value.trim();
      if (!ten && !tuan.goc) return UI.toast('Tuần chèn thêm cần có tên (ví dụ: Ôn tập, Kiểm tra)', 'error');
      return this.goiLoTrinh('PUT', `/tuan/${encodeURIComponent(tuan.id)}`, { ten }, 'Đã đổi tên tuần');
    };
  },

  // Thêm mục tiêu vào một tuần: chọn lại mục đã có của ĐÚNG làn (lứa, môn),
  // hoặc gõ mục mới.
  moThemMuc(tuan, lan) {
    const lt = this._lt;
    const daCo = new Set((tuan.muc || []).filter(m => m.active !== false).map(m => m.baiHocId));
    const ds = this.mucCuaLan(lan).filter(id => !daCo.has(id) && lt.mucTieu[id] && lt.mucTieu[id].active !== false);
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:10px">
        Thêm vào <b>${UI.esc(tuan.nhan)}</b> — ${UI.esc(this.tenMonLt(lt, lan.linhVucCon))} · ${UI.esc(this.tenLuaLt(lt, lan.lua))}.
      </div>
      <div class="field"><label>Loại</label>
        <select id="kb-lt-loai">
          <option value="">Không ghi</option>
          ${(lt.loai || []).map(l => `<option value="${UI.esc(l.ma)}">${UI.esc(l.ten)}</option>`).join('')}
        </select></div>
      ${ds.length ? `
        <div class="field" style="margin-bottom:6px"><label>Chọn mục tiêu đã có của môn này</label>
          <input id="kb-lt-loc" placeholder="Gõ mã hoặc vài chữ để lọc"></div>
        <div id="kb-lt-ds-muc" style="max-height:40vh;overflow:auto">
          ${ds.map(id => `
            <button type="button" class="btn sm outline kb-lt-chon-muc" data-bai="${UI.esc(id)}"
              data-tim="${UI.esc(`${lt.mucTieu[id].ma} ${lt.mucTieu[id].ten}`.toLowerCase())}"
              style="width:100%;white-space:normal;justify-content:flex-start;text-align:left;margin-bottom:6px">${
                UI.esc([lt.mucTieu[id].ma, lt.mucTieu[id].ten].filter(Boolean).join(' · '))}</button>`).join('')}
        </div>` : ''}
      <details id="kb-lt-moi" class="mt-8" ${ds.length ? '' : 'open'}>
        <summary class="small" style="cursor:pointer;padding:6px 0;font-weight:600">Gõ mục tiêu mới</summary>
        <div class="field"><label>Câu mục tiêu</label>
          <textarea id="kb-lt-cau-moi" rows="3" maxlength="600" placeholder="Ví dụ: Count up to 10 objects"></textarea></div>
        <div class="field"><label>Mã (không bắt buộc)</label>
          <input id="kb-lt-ma-moi" maxlength="40" placeholder="Ví dụ: 2Mn.01"></div>
        <button class="btn primary block" id="kb-lt-luu-moi">${UI.icon('check', 18)} Thêm mục tiêu mới</button>
      </details>
    `, 'Thêm mục tiêu vào tuần');
    const hop = document.getElementById('modal-overlay');
    const loai = () => { const v = hop.querySelector('#kb-lt-loai').value; return v ? { loai: v } : {}; };
    const duong = `/tuan/${encodeURIComponent(tuan.id)}/muc`;
    const oLoc = hop.querySelector('#kb-lt-loc');
    if (oLoc) {
      oLoc.oninput = () => {
        const q = oLoc.value.trim().toLowerCase();
        for (const b of hop.querySelectorAll('.kb-lt-chon-muc')) b.style.display = !q || b.dataset.tim.includes(q) ? '' : 'none';
      };
    }
    for (const b of hop.querySelectorAll('.kb-lt-chon-muc')) {
      b.onclick = () => this.goiLoTrinh('POST', duong, { baiHocId: b.dataset.bai, ...loai() }, 'Đã thêm mục tiêu vào tuần');
    }
    hop.querySelector('#kb-lt-luu-moi').onclick = () => {
      const ten = hop.querySelector('#kb-lt-cau-moi').value.trim();
      const ma = hop.querySelector('#kb-lt-ma-moi').value.trim();
      if (!ten) return UI.toast('Mục tiêu mới cần có câu mô tả', 'error');
      return this.goiLoTrinh('POST', duong, { ten, ...(ma ? { ma } : {}), ...loai() }, 'Đã thêm mục tiêu mới vào tuần');
    };
  },

  // NẠP LỘ TRÌNH: chọn một hay nhiều tệp .xlsx → xem trước từng tệp → Lưu.
  // Cùng nếp `napTepBai`; tệp nào lỗi thì cả lô không lưu (máy chủ chặn).
  async napTepLoTrinh(oTep, than) {
    const ds = [...(oTep.files || [])];
    oTep.value = '';
    if (!ds.length) return;
    const sai = ds.find(f => !/\.xlsx$/i.test(f.name));
    if (sai) return UI.toast(`Tệp "${sai.name}" không phải Excel dạng .xlsx`, 'error');
    if (ds.length > 12) return UI.toast('Một lần nạp tối đa 12 tệp — chia ra nạp làm nhiều lần nhé', 'error');
    const lon = ds.find(f => f.size > 2 * 1024 * 1024);
    if (lon) return UI.toast(`Tệp "${lon.name}" quá lớn — tệp lộ trình một môn chỉ vài chục KB`, 'error');
    if (ds.reduce((s, f) => s + f.size, 0) > 8 * 1024 * 1024) return UI.toast('Các tệp cộng lại quá lớn — chia ra nạp làm nhiều lần nhé', 'error');
    let tep;
    try {
      tep = await Promise.all(ds.map(f => new Promise((ok, that) => {
        const r = new FileReader();
        r.onload = () => ok({ ten: f.name, du: r.result });
        r.onerror = () => that(new Error(`Không đọc được tệp "${f.name}"`));
        r.readAsDataURL(f);
      })));
    } catch (err) { return UI.toast(err.message, 'error'); }
    let xem;
    try { xem = await API.post('/api/kehoachbe/lo-trinh/nap-excel', { tep }); } catch (err) {
      return UI.modal(`
        <div id="kb-lt-loi" class="card" style="line-height:1.6">${UI.esc(err.message)}</div>
        <button class="btn outline block mt-14" onclick="UI.closeModal()">Đã hiểu</button>
      `, 'Chưa nạp được lộ trình');
    }
    const dsTep = xem.tep || [];
    const seAn = xem.seAn || [];
    const conLoi = dsTep.some(t => t.loi || (t.canhBao || []).some(c => c.chan));
    const n = (x) => UI.esc(String(x || 0));
    const docDuoc = dsTep.filter(t => !t.loi);
    const cong = (k) => docDuoc.reduce((s, t) => s + (t[k] || 0), 0);
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Xem lại từng tệp rồi bấm Lưu. Mục tiêu và tuần đã có trong kho thì giữ nguyên, không thêm lần nữa.
      </div>
      ${docDuoc.length > 1 ? `<div class="small" id="kb-lt-tong" style="line-height:1.6;margin-bottom:8px"><b>Tổng:</b>
        ${n(docDuoc.length)} tệp · ${n(cong('soTuan'))} tuần · ${n(cong('soMucTieu'))} mục tiêu (${n(cong('soChuaXep'))} chưa xếp tuần)
        · mới: ${n(cong('soTuanMoi'))} tuần, ${n(cong('soMucTieuMoi'))} mục tiêu</div>` : ''}
      <div id="kb-lt-xem">
        ${dsTep.map(t => `
          <div class="list-row kb-lt-xem-tep" style="align-items:flex-start">
            <div class="row-main" style="min-width:0">
              <div class="row-title" style="overflow-wrap:anywhere">${UI.esc(t.ten)}</div>
              ${t.loi ? `<div class="row-sub" style="line-height:1.6"><b>Chưa nạp được:</b> ${UI.esc(t.loi)}</div>` : `
                <div class="row-sub" style="line-height:1.6">${UI.esc(t.tenLua)} · ${UI.esc(t.tenMon)} · ${n(t.soTuan)} tuần · ${n(t.soMucTieu)} mục tiêu
                  (${n(t.soChuaXep)} chưa xếp tuần) · mới: ${n(t.soTuanMoi)} tuần, ${n(t.soMucTieuMoi)} mục tiêu</div>
                ${(t.canhBao || []).map(c => `<div class="small" style="line-height:1.6">• ${c.chan ? '<b>Cần sửa:</b> ' : ''}${UI.esc(c.loi)}</div>`).join('')}`}
            </div>
          </div>`).join('')}
      </div>
      ${seAn.length ? `
        <label class="flex mt-14" style="gap:8px;align-items:flex-start;cursor:pointer">
          <input type="checkbox" id="kb-lt-an-cu" checked style="width:28px;height:28px;margin:0;flex:none">
          <span class="small" style="line-height:1.6">Ẩn ${n(seAn.length)} bài Cambridge cũ — ẩn chứ không xoá, kế hoạch đã lập vẫn hiện đúng tên bài.</span>
        </label>
        <details class="mt-8" id="kb-lt-se-an">
          <summary class="small" style="cursor:pointer">Xem ${n(seAn.length)} bài sẽ ẩn</summary>
          <div class="small" style="line-height:1.7">${seAn.map(b => UI.esc([b.tenCon, b.ten].filter(Boolean).join(' › '))).join('<br>')}</div>
        </details>` : ''}
      ${conLoi ? '<div class="small mt-14" id="kb-lt-con-loi" style="line-height:1.6">Còn tệp chưa nạp được hoặc cần sửa — bỏ tệp đó ra hoặc sửa rồi chọn lại. Chưa lưu gì vào kho bài.</div>'
        : `<button class="btn primary block mt-14" id="kb-lt-luu">${UI.icon('check', 18)} Lưu lộ trình vào kho bài</button>`}
    `, 'Xem trước lộ trình Cambridge');
    const nut = document.getElementById('kb-lt-luu');
    if (!nut) return;
    nut.onclick = async () => {
      const oAn = document.getElementById('kb-lt-an-cu');
      nut.disabled = true;
      try {
        const r = await API.post('/api/kehoachbe/lo-trinh/nap-excel', { tep, luu: true, anCu: !!(oAn && oAn.checked) });
        UI.closeModal();
        UI.toast(`Đã nạp lộ trình: ${r.soTuanMoi} tuần, ${r.soMucTieuMoi} mục tiêu mới${r.soAn ? `, ẩn ${r.soAn} bài Cambridge cũ` : ''}`, 'success');
        if (than) this.veBaiHoc(than); else App.route();
      } catch (err) { nut.disabled = false; UI.toast(err.message, 'error'); }
    };
  },
};
