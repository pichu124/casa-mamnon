// CAMBRIDGE & KẾT NỐI Ở NHÀ — màn hình.
//
// Gia đình chỉ ĐỌC, nên màn của họ là một trang tin đơn giản: lọc theo hai
// loại, mỗi bài một thẻ, ảnh to. Văn phòng thì có thêm nút soạn, và một dải
// nhắc phạm vi ngay trên hộp thoại soạn — gửi nhầm nhóm là lỗi không rút lại
// được khỏi điện thoại đã đọc.
App.views.cambridge = {
  // KHÔNG CÒN TAB "TẤT CẢ" (góp ý 06/10, mục 5), mở sẵn ở Letter for Parent.
  // Dải tab đi theo khoá `tab` của máy chủ (Đ281): gia đình và cô thấy Letter
  // for Parent, Cambridge Weekly Plan; người quản lý mẫu thêm Kho mẫu, Lịch dự
  // kiến. Home Connection thôi có tab, bài cũ vẫn mở ở #/cambridge/ket-noi.
  _loai: 'thu-phu-huynh',
  _tab: null,
  _tabCua: null,
  _data: null,
  _anhMoi: null,

  laVanPhong() { return App.state.user.role === 'admin'; },

  // Danh sách tải theo từng trang. Máy chủ cắt cửa sổ SAU khi lọc quyền, nên
  // số bài nhận về đúng bằng số bài người này xem được: nhận đủ một trang
  // nghĩa là còn, nhận thiếu nghĩa là hết. Không cần thêm ô đếm nào trong câu
  // trả lời, và hình dạng câu trả lời không đổi.
  MOI_TRANG: 60,
  _daTai: [],
  _conNua: false,
  _loaiDaTai: null,

  async taiThem() {
    const q = [];
    if (this._loai) q.push(`loai=${encodeURIComponent(this._loai)}`);
    q.push(`bo=${this._daTai.length}`, `soLuong=${this.MOI_TRANG}`);
    const d = await API.get(`/api/cambridge?${q.join('&')}`);
    this._data = d;
    this._tab = d.tab || null;
    this._tabCua = App.state.user.id;
    this._daTai = this._daTai.concat(d.bai || []);
    this._conNua = (d.bai || []).length >= this.MOI_TRANG;
  },

  // Tab đi theo ĐƯỜNG DẪN (`#/cambridge/<loại>`): tin báo bài Weekly Plan mở
  // thẳng đúng tab đó, và nút Quay lại của điện thoại đi đúng tab trước.
  LOAI_HOP_LE: ['thu-phu-huynh', 'cambridge', 'ket-noi'],
  // Weekly Plan có 2 hoặc 3 hoạt động (góp ý 16/10, mục 8) — cùng trần với máy chủ.
  TOI_DA_HOAT_DONG: 3,

  // Dải tab chung của bốn màn. Kho mẫu và Lịch dự kiến không tải danh sách
  // bài, nên mở thẳng hai màn ấy thì hỏi máy chủ dải tab bằng một trang một bài.
  async layTab() {
    if (!this._tab || this._tabCua !== App.state.user.id) {
      const d = await API.get('/api/cambridge?loai=thu-phu-huynh&soLuong=1');
      this._tab = d.tab || [];
      this._tabCua = App.state.user.id;
    }
    return this._tab;
  },
  daiTab(tab, dangMo) {
    return `
      <div class="seg seg-tab" id="cam-loc">
        ${(tab || []).map(t => `<button class="${dangMo === t.ma ? 'active' : ''}" data-tab="${UI.esc(t.ma)}">${UI.esc(t.ten)}</button>`).join('')}
      </div>`;
  },
  ganTab(root) {
    for (const b of root.querySelectorAll('#cam-loc button')) {
      b.onclick = () => { location.hash = `#/cambridge/${b.dataset.tab}`; };
    }
  },

  async render(root, params) {
    const tuDuongDan = params && params[0];
    if (tuDuongDan === 'kho-mau') return this.veKhoMau(root);
    if (tuDuongDan === 'lich-du-kien') return this.veLichDuKien(root);
    this._loai =this.LOAI_HOP_LE.includes(tuDuongDan) ? tuDuongDan : 'thu-phu-huynh';
    // Đổi bộ lọc, hoặc vào lại màn này, thì tải lại từ trang một. Chỉ nút "xem
    // tờ cũ hơn" mới giữ phần đã tải.
    if (this._loai !== this._loaiDaTai || !this._giuTrang) {
      this._daTai = []; this._conNua = false; this._loaiDaTai = this._loai;
    }
    this._giuTrang = false;
    if (!this._daTai.length) await this.taiThem();
    const d = { ...this._data, bai: this._daTai };

    root.innerHTML = `
      ${UI.pageHeader('Cambridge & Kết nối ở nhà')}
      ${this.daiTab(d.tab || d.loai, this._loai)}
      ${this._loai === 'ket-noi' ? `<div class="muted small mb-8" style="line-height:1.6">Home Connection — các bài đã đăng trước đây. Mục này không còn đăng bài mới.</div>` : ''}

      ${d.duocDang ? `<button class="btn primary block mb-8" id="cam-them">${UI.icon('plus', 18)} Soạn bài mới</button>` : ''}
      ${this.laVanPhong() ? `<button class="btn outline block mb-8" id="cam-xem-lua">${UI.icon('report', 16)} Xem theo từng lứa</button>` : ''}
      ${this._loai === 'thu-phu-huynh' ? this.khoiBlock(d) : this.dongLuaCuaCon(d)}

      ${(d.bai || []).length
        ? (d.bai || []).map(b => this.theBai(b, d)).join('')
        : UI.emptyState('🎓', this.laVanPhong()
          ? 'Chưa có bài nào. Bấm "Soạn bài mới" để bắt đầu.'
          : 'Hiện chưa có nội dung nào đang áp dụng cho nhóm của con. Nhà trường đăng bài cho thời gian này thì gia đình sẽ thấy ở đây.')}
      ${this._conNua && App.state.user.role !== 'parent' ? `
        <button class="btn outline block mt-14" id="cam-cu-hon">
          ${UI.icon('plus', 16)} Xem tờ cũ hơn
        </button>` : ''}`;

    this.ganTab(root);
    // Mã nút là `cam-xem-lua`, KHÔNG phải `cam-lua`. Đ206 đặt trùng mã với ô
    // chọn "Lứa tuổi" trong mẫu soạn — `luu()` hỏi getElementById('cam-lua')
    // thì nhận về CÁI NÚT (đứng trước hộp thoại trong trang), giá trị rỗng, và
    // mọi bài văn phòng lưu từ màn hình đều thành "mọi lứa" dù đã chọn 3–4.
    // Lộ ra 06/10 khi bài canh trình duyệt hỏi ô Lứa tuổi có hiện không.
    const oLua = document.getElementById('cam-xem-lua');
    if (oLua) oLua.onclick = () => this.moTheoLua();
    const them = document.getElementById('cam-them');
    if (them) them.onclick = () => this.moSoan(null);
    const nutBlock = document.getElementById('cam-block-quan-ly');
    if (nutBlock) nutBlock.onclick = () => this.moBlock(null);
    for (const b of root.querySelectorAll('[data-sua-block]')) b.onclick = () => this.moBlock(b.dataset.suaBlock);
    const cuHon = document.getElementById('cam-cu-hon');
    if (cuHon) {
      cuHon.onclick = async () => {
        cuHon.disabled = true;
        cuHon.textContent = 'Đang tải…';
        try { await this.taiThem(); this._giuTrang = true; App.route(); }
        catch (err) { cuHon.disabled = false; UI.toast(err.message, 'error'); }
      };
    }
    for (const b of root.querySelectorAll('[data-sua]')) b.onclick = () => this.moSoan(b.dataset.sua);
    for (const b of root.querySelectorAll('[data-cong-bo]')) b.onclick = () => this.congBo(b.dataset.congBo);
    for (const b of root.querySelectorAll('[data-thu-hoi]')) b.onclick = () => this.thuHoi(b.dataset.thuHoi);
    this.ganKeHoachTuMau(root);
  },

  // ---- Block của chương trình (Đ143) ----
  //
  // Gia đình chỉ nhận block đúng lứa của con (máy chủ đã lọc); cô và văn phòng
  // nhận đủ. Mục tiêu của block là thứ trường muốn gia đình đọc TRƯỚC khi đọc
  // từng tuần, nên nó đứng trên danh sách bài.
  // MÀN "XEM THEO TỪNG LỨA" CHO VĂN PHÒNG (Đ206, việc 13).
  //
  // Câu văn phòng cần trả lời: *"lứa 5–6 năm nay có mấy bé, và đã có bài nào
  // cho lứa ấy chưa"*. Trước đợt này phải mở từng bài ra đếm bằng mắt.
  //
  // MÀN NÀY LÀ BẢN KIỂM KÊ CHƯƠNG TRÌNH, KHÔNG PHẢI BẢN ĐÁNH GIÁ TRẺ — và đây
  // là chỗ dễ trượt nhất, vì màn đã có sẵn cả danh sách bé lẫn số bài: ghép
  // hai thứ lại thành "bé này học được mấy bài" là ra đúng cái bảng QUY TẮC 4
  // cấm. Nên tuyệt đối không có ô nào đặt một bé cạnh một con số của riêng bé
  // ấy; con số duy nhất cạnh tên bé là… không có con số nào.
  async moTheoLua() {
    let d = null;
    try { d = await API.get('/api/cambridge/theo-lua'); }
    catch (err) { UI.toast(err.message, 'error'); return; }

    UI.modal(`
      ${(d.lua || []).map(l => `
        <div class="card">
          <div class="row" style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <div class="card-title">${UI.esc(l.ten)}</div>
            <div class="muted small">${UI.esc(String(l.soBe))} bé</div>
          </div>
          <div class="row-sub">${l.soBai
            ? `${UI.esc(String(l.soBai))} bài đã đăng riêng cho lứa này`
            : 'Chưa có bài nào đăng riêng cho lứa này'}</div>
          ${l.danhSachBe.length ? `
            <div class="muted small mt-8" style="line-height:1.7">
              ${l.danhSachBe.map(b => UI.esc(`${b.hoTen} · ${b.tenNhom}`)).join(' — ')}
            </div>` : '<div class="muted small mt-8">Chưa có bé nào ở lứa này.</div>'}
        </div>`).join('')}

      ${d.baiMoiLua ? `
        <div class="card">
          <div class="row-title">${UI.esc(String(d.baiMoiLua))} bài đăng cho MỌI lứa</div>
          <div class="row-sub">Bài loại này hiện với cả ba lứa, nên không cộng vào con số của lứa nào.</div>
        </div>` : ''}

      ${(d.ngoaiChuongTrinh || []).length ? `
        <div class="card">
          <div class="card-title">Bé ngoài chương trình Cambridge</div>
          <div class="muted small" style="line-height:1.7">
            ${d.ngoaiChuongTrinh.map(b => UI.esc(`${b.hoTen} · ${b.tenNhom} (${b.viSao})`)).join(' — ')}
          </div>
          <div class="muted small mt-8">
            Đây là <b>trạng thái đúng</b> của các bé ấy: lứa tuổi của các con nằm ngoài chương trình,
            hoặc nhóm đã khai là nhà trẻ. Mục Cambridge cũng không hiện trên app của gia đình các bé này.
          </div>
        </div>` : ''}

      <div class="muted small" style="line-height:1.7">
        Bảng này kiểm kê <b>tài liệu của trường</b> theo lứa, để văn phòng biết lứa nào còn mỏng.
        Nó <b>không</b> nói bé nào học tới đâu.
      </div>
    `, 'Cambridge theo từng lứa');
  },

  //
  // CHỈ Ở TAB LETTER FOR PARENT, VÀ GIA ĐÌNH CHỈ THẤY BLOCK ĐANG HỌC (góp ý
  // 06/10, mục 5): *"có 6 block học trong 1 năm học, tuy nhiên sẽ chỉ hiện lên
  // Block hiện mà con đang học để PH thấy rõ mục tiêu của block đó thôi. Show
  // hết 6 block quá nhiều, PH kéo mỏi tay mới xuống xem được Letter for
  // Parent"*. Máy chủ vẫn trả đủ block (văn phòng cần để quản lý, và ô chọn
  // block trong mẫu soạn cần đủ) — việc chọn block đang học làm ở đây.
  // Văn phòng thấy block đang học ở trên, các block còn lại gập trong một
  // dòng "Mọi block", kèm nút sửa.
  dongLuaCuaCon(d) {
    const con = d.luaTuoiCuaCon || [];
    return con.length ? `
      <div class="muted small mb-8" style="line-height:1.6">
        ${con.map(c => `${UI.esc(c.ten)}: <b>${UI.esc(c.tenLuaTuoi || '')}</b>`).join(' · ')}
      </div>` : '';
  },

  // Block đang học hôm nay — MỖI LỨA MỘT BLOCK. Ô ngày bỏ trống coi như không
  // giới hạn phía ấy. Nhiều block cùng lứa cùng phủ hôm nay (văn phòng quên
  // ghi ngày kết thúc block cũ) thì lấy block BẮT ĐẦU MUỘN NHẤT — block mới
  // thay block cũ, không hiện cả hai. Không block nào phủ hôm nay (giữa hai
  // block, nghỉ hè) thì không hiện gì: hiện block đã qua hay block chưa tới
  // đều là nói sai "con đang học gì".
  blockDangHoc(blocks, homNay) {
    const theoLua = new Map();
    for (const b of blocks || []) {
      if (b.tuNgay && b.tuNgay > homNay) continue;
      if (b.denNgay && b.denNgay < homNay) continue;
      const lua = b.luaTuoi || '';
      const cu = theoLua.get(lua);
      if (!cu || String(b.tuNgay || '') > String(cu.tuNgay || '')) theoLua.set(lua, b);
    }
    return [...theoLua.values()];
  },

  dongBlock(b, d) {
    return `
          <div class="list-row" style="align-items:flex-start">
            <div class="row-main">
              <div class="row-title">${UI.esc(b.ten)}
                ${b.luaTuoi ? UI.badge(this.tenLua(d, b.luaTuoi), 'blue') : ''}
              </div>
              <div class="row-sub">${b.tuNgay || b.denNgay
                ? `Áp dụng ${b.tuNgay ? `từ ${UI.esc(UI.fmtDate(b.tuNgay, { weekday: false }))}` : ''}${b.denNgay ? ` đến ${UI.esc(UI.fmtDate(b.denNgay, { weekday: false }))}` : ''}`
                : 'Chưa ghi thời gian áp dụng'}</div>
              ${b.mucTieu ? `<div class="small mt-8" style="line-height:1.6;white-space:pre-wrap">${UI.esc(b.mucTieu)}</div>` : ''}
            </div>
            ${d.duocDang ? `<button class="btn outline sm" data-sua-block="${UI.esc(b.id)}">${UI.icon('edit', 14)}</button>` : ''}
          </div>`;
  },

  khoiBlock(d) {
    const tatCa = d.blocks || [];
    const blocks = this.blockDangHoc(tatCa, UI.ngayVN());
    const con = d.luaTuoiCuaCon || [];
    const dongCon = this.dongLuaCuaCon(d);
    // NÓI RA KHI LỨA CỦA CON CHƯA CÓ BÀI, THAY VÌ ĐỂ MỘT KHOẢNG TRẮNG (Đ187).
    //
    // Từ hôm trường xác nhận Cambridge có tài liệu riêng cho 5–6 tuổi, bé từ
    // 60 tháng trở lên không còn nhận bài lứa 4–5 nữa. Không mất dữ liệu gì,
    // nhưng cho tới lúc trường soạn xong bộ 5–6 thì màn hình những nhà ấy
    // trống trơn — và một màn hình trống không nói được nó trống VÌ SAO.
    //
    // Chỉ hiện cho gia đình có con ĐÃ vào chương trình. Nhà có bé dưới 36
    // tháng thì lứa là rỗng, câu này không đúng với họ.
    // Đếm theo BÀI của lứa con (d.bai), không theo block: trường có bài mà
    // chưa khai block thì câu này nói ngược với chính bài hiện ngay bên dưới.
    const conDaVao = con.filter(c => c.luaTuoi);
    const chuaCoBai = !d.duocDang && conDaVao.length && !(d.bai || []).length;
    const loiNhan = chuaCoBai ? `
      <div class="muted small mb-8" style="line-height:1.6">
        Trường chưa đăng bài Cambridge nào cho lứa
        ${conDaVao.map(c => UI.esc(c.tenLuaTuoi || '')).filter((v, i, a) => a.indexOf(v) === i).join(' và ')}.
        Khi cô đăng, bài sẽ hiện ngay ở đây.
      </div>` : '';
    if (!blocks.length && !d.duocDang) return dongCon + loiNhan;
    const conLai = tatCa.filter(b => !blocks.includes(b));
    return `
      ${dongCon}
      <div class="card">
        <div class="card-title">${blocks.length ? 'Block con đang học' : 'Block của chương trình'}
          <span class="spacer"></span>
          ${d.duocDang ? `<button class="btn outline sm" id="cam-block-quan-ly">${UI.icon('plus', 14)} Thêm block</button>` : ''}
        </div>
        ${blocks.length ? blocks.map(b => this.dongBlock(b, d)).join('')
          : (tatCa.length
            ? '<div class="muted small">Hôm nay không nằm trong block nào. Ghi ngày "Áp dụng từ / đến" cho block để gia đình thấy đúng block con đang học.</div>'
            : '<div class="muted small">Chưa có block nào. Bấm "Thêm block" để ghi mục tiêu và thời gian áp dụng.</div>')}
        ${d.duocDang && conLai.length ? `
          <details class="mt-8" id="cam-block-khac">
            <summary class="small" style="cursor:pointer">Mọi block khác (${conLai.length}) — chỉ văn phòng thấy</summary>
            ${conLai.map(b => this.dongBlock(b, d)).join('')}
          </details>` : ''}
      </div>`;
  },

  tenLua(d, ma) {
    return ((d.luaTuoi || []).find(l => l.ma === ma) || {}).ten || ma;
  },

  // Phần nội dung theo mẫu trường gửi. Ô trống thì không vẽ — bài cũ chưa có
  // khung nhìn y như trước.
  //
  // WEEKLY PLAN (góp ý 16/10, mục 8): lần lượt từng hoạt động — "Hoạt động 1 —
  // Communication and Language", rồi Chủ đề / Từ vựng / Mục tiêu — sau đó mới
  // tới mục chung Song / Chant, Story. Bài cũ chỉ có khung thì máy chủ đã suy
  // sẵn một hoạt động, nên thẻ cũ và mới cùng một kiểu.
  // LETTER, HOME CONNECTION: vẽ các ô khung như trước — mẫu soạn đã bỏ các ô
  // ấy (mục 9), nên chỉ bài cũ còn chữ mới có gì để vẽ.
  theKhung(b) {
    const k = b.khung || {};
    const hd = b.hoatDong || [];
    const dong = (o) => o.filter(x => x[1]).map(([ten, gt]) => `
          <div class="small" style="line-height:1.6;margin-bottom:6px">
            <b>${UI.esc(ten)}:</b> <span style="white-space:pre-wrap">${UI.esc(gt)}</span>
          </div>`).join('');
    const html = (b.loai === 'cambridge' || hd.length)
      ? hd.map((h, i) => `
          <div class="cam-the-hd" style="margin-bottom:8px">
            <div class="small" style="font-weight:600;margin-bottom:4px">${UI.esc(`Hoạt động ${i + 1}${h.hoatDong ? ` — ${h.hoatDong}` : ''}`)}</div>
            ${dong([['Chủ đề', h.chuDe], ['Từ vựng', h.tuVung], ['Mục tiêu', h.mucTieu]])}
          </div>`).join('')
        + dong([['Song / Chant', k.songChant], ['Story', b.story], ['Kết nối ở nhà', k.ketNoiONha]])
      : dong([
        ['Hoạt động', k.monHoc], ['Chủ đề', k.chuDe], ['Từ vựng', k.tuVung],
        ['Song / Chant', k.songChant], ['Story', b.story], ['Kết nối ở nhà', k.ketNoiONha],
      ]);
    if (!html) return '';
    return `
      <div class="mt-8" style="border-left:3px solid var(--primary);padding-left:10px">${html}
      </div>`;
  },

  nhanKhung(b, d) {
    const k = b.khung;
    if (!k) return '';
    const phan = [];
    if (k.blockTen) phan.push(k.blockTen);
    if (k.tuanSo) phan.push(`Tuần ${k.tuanSo}`);
    if (k.luaTuoi) phan.push(this.tenLua(d, k.luaTuoi));
    return phan.length ? ` · ${UI.esc(phan.join(' · '))}` : '';
  },

  theTep(b) {
    const tep = b.tep || [];
    if (!tep.length) return '';
    return `
      <div class="mt-8">
        ${tep.map(t => `
          <a class="list-row" href="/api/cambridge/tep/${UI.esc(t.id)}" target="_blank" rel="noopener"
             style="text-decoration:none;color:inherit">
            <div class="row-icon" style="background:#eef2ff;font-size:18px">${t.loai === 'pdf' ? '📄' : '📝'}</div>
            <div class="row-main">
              <div class="row-title">${UI.esc(t.tenGoc)}</div>
              <div class="row-sub">${t.loai === 'pdf' ? 'PDF' : 'Word'} · ${this.kichCo(t.bytes)}</div>
            </div>
            <span class="muted">${UI.icon('chevron', 18)}</span>
          </a>`).join('')}
      </div>`;
  },

  kichCo(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  },

  moBlock(id) {
    const d = this._data || {};
    const b = id ? (d.blocks || []).find(x => x.id === id) : null;
    if (id && !b) return UI.toast('Chưa mở được block này — thử tải lại màn nhé', 'error');
    UI.modal(`
      <div class="field">
        <label>Tên block</label>
        <input id="cbl-ten" value="${UI.esc(b ? b.ten : '')}" placeholder="Ví dụ: Block 1">
      </div>
      <div class="field">
        <label>Lứa tuổi</label>
        <select id="cbl-lua">
          ${(d.luaTuoi || []).map(l => `<option value="${UI.esc(l.ma)}" ${b && b.luaTuoi === l.ma ? 'selected' : ''}>${UI.esc(l.ten)}</option>`).join('')}
        </select>
        <div class="hint">Lớp Montessori trộn nhiều tuổi, nhưng Cambridge chia lứa 3–4, 4–5, 5–6. Chọn đúng lứa thì
          gia đình chỉ nhận đúng phần của con mình.</div>
      </div>
      <div class="grid-2">
        <div class="field"><label>Áp dụng từ</label><input type="date" id="cbl-tu" value="${UI.esc(b ? b.tuNgay : '')}"></div>
        <div class="field"><label>Đến</label><input type="date" id="cbl-den" value="${UI.esc(b ? b.denNgay : '')}"></div>
      </div>
      <div class="hint" style="margin:-4px 0 10px">Gia đình chỉ thấy block có hôm nay nằm trong khoảng này — ghi đủ
        hai ngày để block hiện đúng lúc con đang học, và tự ẩn khi sang block sau.</div>
      <div class="field">
        <label>Mục tiêu của block</label>
        <textarea id="cbl-muc-tieu" rows="5" placeholder="Gia đình đọc phần này trước khi đọc từng tuần.">${UI.esc(b ? b.mucTieu : '')}</textarea>
      </div>
      <div class="field">
        <label>Thứ tự hiển thị</label>
        <input type="number" id="cbl-thu-tu" min="0" max="99" value="${UI.esc(String(b ? b.thuTu : (d.blocks || []).length + 1))}">
      </div>
      <button class="btn primary block" id="cbl-luu">${UI.icon('check', 18)} Lưu block</button>
    `, id ? 'Sửa block' : 'Thêm block');
    document.getElementById('cbl-luu').onclick = () => this.luuBlock(id);
  },

  async luuBlock(id) {
    const body = {
      ten: document.getElementById('cbl-ten').value.trim(),
      luaTuoi: document.getElementById('cbl-lua').value,
      tuNgay: document.getElementById('cbl-tu').value || '',
      denNgay: document.getElementById('cbl-den').value || '',
      mucTieu: document.getElementById('cbl-muc-tieu').value.trim(),
      thuTu: Number(document.getElementById('cbl-thu-tu').value) || 0,
    };
    if (!body.ten) return UI.toast('Cần tên block, ví dụ: Block 1', 'error');
    try {
      if (id) await API.put(`/api/cambridge/block/${encodeURIComponent(id)}`, body);
      else await API.post('/api/cambridge/block', body);
      UI.toast('Đã lưu block', 'success');
      UI.closeModal();
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  nhanPhamVi(b) {
    if (b.phamVi === 'nhom') return `Nhóm ${b.tenNhom || ''}`.trim();
    if (b.phamVi === 'coso') return `Cơ sở ${b.tenCoSo || ''}`.trim();
    return 'Cả trường';
  },

  // THỜI GIAN ÁP DỤNG (góp ý 18/11 — Đ260m). Gia đình chỉ nhận bài đang áp
  // dụng (máy chủ đã lọc), nên với họ dòng này chỉ nói "từ … đến …". Cô và
  // văn phòng thấy thêm nhãn trạng thái, để biết bài nào gia đình không còn
  // thấy. Không màu đỏ: một bài đã qua là chuyện bình thường của chương trình.
  // Nháp chưa ghi khoảng thì chưa có tuần gửi — nói đúng như thế, đừng lấy
  // tuần soạn ra làm thời gian áp dụng.
  chuaCoKhoang(b) {
    return !b.daCongBo && (!b.apDung || b.apDung.nguon === 'cong-bo');
  },
  nhanApDung(b) {
    const a = b.apDung;
    if (!a) return '';
    if (this.chuaCoKhoang(b)) return ' · Áp dụng trong tuần gửi tới gia đình';
    return ` · Áp dụng ${UI.esc(UI.fmtDateShort(a.tuNgay))} – ${UI.esc(UI.fmtDate(a.denNgay, { weekday: false }))}`;
  },
  nhanTrangThaiApDung(b) {
    const a = b.apDung;
    if (!a || App.state.user.role === 'parent' || this.chuaCoKhoang(b)) return '';
    if (b.dangApDung) return ` · ${UI.badge('Đang áp dụng', 'blue')}`;
    if (a.tuNgay > UI.ngayVN()) return ` · ${UI.badge('Sắp tới — gia đình chưa thấy', 'purple')}`;
    return ` · ${UI.badge('Đã qua — gia đình không còn thấy', 'gray')}`;
  },

  // Bài chép từ Kho mẫu (Đ281) vẽ theo từng môn. `noiDung` của bài ấy chỉ là
  // bản chữ trơn cho app cũ còn trong điện thoại, màn mới không vẽ nó.
  //
  // Phản hồi 10/12: nội dung Cambridge hiện ĐÚNG NHƯ MẪU CỦA TRƯỜNG, nhãn tiếng
  // Anh theo mẫu (chủ dự án chốt "Tiếng Anh theo mẫu"); phần khung của app
  // (nút, ngày, phạm vi) vẫn tiếng Việt.
  //   • Letter for Parent → một lá thư: Dear parents and carers, / Block n,
  //     Week m / đoạn mở đầu / từng môn: "This week…" + "You can support your
  //     child's learning by:" + gạch đầu dòng / Coming up! / Many thanks!
  //   • Weekly Plan → "Block n: chủ đề · Week m", thẻ môn ESL · Maths ·
  //     Explore, rồi Topic / What we are learning (Read more) / Key vocabulary
  //     / Home Links & Family Activities.
  theTuMau(b) {
    return b.loai === 'thu-phu-huynh' ? this.theThuTuMau(b.tuMau) : this.theKeHoachTuMau(b);
  },
  // Chữ nhiều dòng: các dòng "• …" liền nhau thành danh sách gạch đầu dòng,
  // dòng khác thành đoạn văn; dòng khớp `dam` in đậm.
  khoiChuMau(chu, dam = null) {
    const ra = [];
    let ds = [];
    const dongDs = () => {
      if (ds.length) ra.push(`<ul class="cam-mau-ds" style="margin:2px 0 8px;padding-left:22px;line-height:1.6">${ds.map(x => `<li>${UI.esc(x)}</li>`).join('')}</ul>`);
      ds = [];
    };
    for (const dong of String(chu || '').split('\n')) {
      const t = dong.trim();
      if (!t) continue;
      const g = t.match(/^[•●◦▪]\s*(.*)$/);
      if (g) { ds.push(g[1]); continue; }
      dongDs();
      ra.push(`<p style="line-height:1.6;margin:0 0 8px${dam && dam.test(t) ? ';font-weight:700' : ''}">${UI.esc(t)}</p>`);
    }
    dongDs();
    return ra.join('');
  },
  tenTuanMau(t, kieuThu) {
    const onTap = t.laOnTap ? (kieuThu ? ' – Review week' : ' · Review week') : '';
    return kieuThu
      ? `Block ${t.soBlock}, Week ${t.soTuan}${onTap}`
      : `Block ${t.soBlock}${t.chuDeBlock ? `: ${t.chuDeBlock}` : ''} · Week ${t.soTuan}${onTap}`;
  },
  theThuTuMau(t) {
    const tieuDe = (chu) => `<div class="cam-thu-dau" style="font-family:var(--phong-tieu-de);font-weight:700;font-size:1.08rem;color:var(--tieu-de);margin:4px 0 8px">${UI.esc(chu)}</div>`;
    const mon = (t.mon || []).map(m => `
        <div class="cam-thu-mon" style="margin-bottom:6px">
          <div style="font-weight:700;margin:10px 0 4px">${UI.esc(m.ten || '')}</div>
          ${this.khoiChuMau(m.hocGi)}
          ${m.oNha ? `<p style="line-height:1.6;margin:0 0 4px">You can support your child’s learning by:</p>${this.khoiChuMau(m.oNha)}` : ''}
        </div>`).join('');
    // "Coming up!": dòng đầu là "Block n, Week m" thì đứng chung với tiêu đề,
    // như trong thư giấy; "A special request…" in đậm.
    let sapToi = '';
    if (t.sapToi) {
      const dong = String(t.sapToi).split('\n');
      const dau = /^Block\s+\d/i.test(dong[0] || '') ? dong.shift() : '';
      sapToi = `${tieuDe(`Coming up!${dau ? ` ${dau}` : ''}`)}${this.khoiChuMau(dong.join('\n'), /^A\s+special\s+request\b/i)}`;
    }
    return `
      <div class="cam-thu" style="line-height:1.6">
        <p style="margin:0 0 6px">Dear parents and carers,</p>
        ${tieuDe(this.tenTuanMau(t, true))}
        ${this.khoiChuMau(t.loiMo)}
        ${mon}
        ${sapToi}
        <p style="margin:8px 0 0">Many thanks!</p>
      </div>`;
  },
  // Tên ngắn trên thẻ môn của Weekly Plan, theo mẫu trường: ESL · Maths · Explore.
  tenTheMon(ten) {
    const t = String(ten || '');
    if (/ESL|Communication/i.test(t)) return 'ESL';
    if (/^Math/i.test(t)) return 'Maths';
    if (/Explore/i.test(t)) return 'Explore';
    return t;
  },
  theKeHoachTuMau(b) {
    const t = b.tuMau;
    const ds = t.mon || [];
    const nhan = (chu) => `<div class="muted small" style="font-weight:600;margin:10px 0 2px">${UI.esc(chu)}</div>`;
    const DAI = 160;
    const panel = (m, i) => `
        <div class="cam-kt-mon" data-kt-mon="${i}" style="border-left:3px solid var(--primary);padding-left:12px;${i ? 'display:none' : ''}">
          ${ds.length > 1 ? '' : `<div style="font-weight:700;margin-bottom:2px">${UI.esc(m.ten || '')}</div>`}
          ${m.chuDe ? `${nhan('Topic')}<div style="font-family:var(--phong-tieu-de);font-weight:700;font-size:1.05rem;color:var(--tieu-de)">${UI.esc(m.chuDe)}</div>` : ''}
          ${m.hocGi ? `${nhan('What we are learning')}
            <div class="cam-kt-hoc" style="line-height:1.6;white-space:pre-wrap;${String(m.hocGi).length > DAI ? 'display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden' : ''}">${UI.esc(m.hocGi)}</div>
            ${String(m.hocGi).length > DAI ? '<button type="button" data-kt-them style="font:inherit;background:none;border:0;padding:4px 0;color:var(--primary);font-weight:600;cursor:pointer">Read more</button>' : ''}` : ''}
          ${m.tuVung ? `${nhan('Key vocabulary')}<div style="line-height:1.6;font-weight:600;white-space:pre-wrap">${UI.esc(m.tuVung)}</div>` : ''}
          ${m.oNha ? `${nhan('Home Links & Family Activities')}${this.khoiChuMau(m.oNha)}` : ''}
        </div>`;
    return `
      <div class="cam-ke-tuan" data-ke-tuan="${UI.esc(b.id)}">
        <div class="cam-kt-dau" style="font-family:var(--phong-tieu-de);font-weight:700;font-size:1.12rem;color:var(--tieu-de);margin-bottom:8px">${UI.esc(this.tenTuanMau(t, false))}</div>
        ${ds.length > 1 ? `
          <div class="seg seg-tab cam-kt-the mb-8" role="tablist">
            ${ds.map((m, i) => `<button type="button" class="${i ? '' : 'active'}" data-kt-the="${i}" title="${UI.esc(m.ten || '')}">${UI.esc(this.tenTheMon(m.ten))}</button>`).join('')}
          </div>` : ''}
        ${ds.map(panel).join('')}
      </div>`;
  },
  // Thẻ môn và "Read more" của Weekly Plan — gắn sau mỗi lần vẽ danh sách.
  ganKeHoachTuMau(root) {
    // "Read more" chỉ hiện khi chữ BỊ CẮT THẬT (màn rộng thì 160 ký tự có khi
    // chỉ 2 dòng). Môn đang ẩn chưa đo được — đo lại khi bấm sang thẻ ấy.
    const doCat = (khung) => {
      for (const nut of khung.querySelectorAll('[data-kt-them]')) {
        const chu = nut.previousElementSibling;
        if (!chu || !chu.offsetParent || nut.textContent !== 'Read more') continue;
        nut.style.display = chu.scrollHeight > chu.clientHeight + 1 ? '' : 'none';
      }
    };
    for (const khung of root.querySelectorAll('[data-ke-tuan]')) {
      for (const nut of khung.querySelectorAll('[data-kt-the]')) {
        nut.onclick = () => {
          for (const n of khung.querySelectorAll('[data-kt-the]')) n.classList.toggle('active', n === nut);
          for (const p of khung.querySelectorAll('[data-kt-mon]')) p.style.display = p.dataset.ktMon === nut.dataset.ktThe ? '' : 'none';
          doCat(khung);
        };
      }
      doCat(khung);
      for (const nut of khung.querySelectorAll('[data-kt-them]')) {
        nut.onclick = () => {
          const chu = nut.previousElementSibling;
          const mo = nut.textContent === 'Read more';
          if (mo) { chu.style.display = 'block'; chu.style.webkitLineClamp = 'unset'; chu.style.overflow = 'visible'; }
          else { chu.style.display = '-webkit-box'; chu.style.webkitLineClamp = '3'; chu.style.overflow = 'hidden'; }
          nut.textContent = mo ? 'Show less' : 'Read more';
        };
      }
    }
  },

  theBai(b, d) {
    const tenLoai = ((d.loai || []).find(l => l.ma === b.loai) || {}).ten || '';
    return `
      <div class="card">
        <div class="card-title">${UI.esc(b.tieuDe)}
          <span class="spacer"></span>
          ${UI.badge(tenLoai, { 'ket-noi': 'green', 'thu-phu-huynh': 'purple' }[b.loai] || 'blue')}
        </div>
        <div class="muted small" style="line-height:1.6;margin-bottom:8px">
          ${UI.esc(this.nhanPhamVi(b))}
          ${this.nhanApDung(b)}${this.nhanKhung(b, d)}
          ${b.nguoiDangTen ? ` · ${UI.esc(b.nguoiDangTen)}` : ''}
          ${this.laVanPhong() ? (b.daCongBo ? ` · ${UI.badge('Đã gửi gia đình', 'green')}` : ` · ${UI.badge('Nháp — gia đình chưa đọc được', 'orange')}`) : ''}
          ${this.nhanTrangThaiApDung(b)}
        </div>

        ${b.tuMau ? this.theTuMau(b) : (b.noiDung ? `<div style="line-height:1.7;white-space:pre-wrap">${UI.esc(b.noiDung)}</div>` : '')}
        ${this.theKhung(b)}
        ${this.theTep(b)}

        ${b.nhacAnhTamAn ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--warning);padding-left:10px">
            ${UI.esc(b.nhacAnhTamAn)}
          </div>` : ''}

        ${(b.anh || []).length ? `
          <div class="grid-2 mt-8">
            ${(b.anh || []).map(f => `
              <img src="/api/cambridge/anh/${UI.esc(f)}" alt=""
                style="width:100%;border-radius:12px;object-fit:cover;background:var(--line)">`).join('')}
          </div>` : ''}

        ${d.duocDang ? `
          <div class="grid-2 mt-14">
            <button class="btn outline" data-sua="${UI.esc(b.id)}">${UI.icon('edit', 16)} Sửa</button>
            ${b.daCongBo
              ? `<button class="btn danger-soft" data-thu-hoi="${UI.esc(b.id)}">Thu hồi</button>`
              : `<button class="btn success-soft" data-cong-bo="${UI.esc(b.id)}">${UI.icon('send', 16)} Gửi tới gia đình</button>`}
          </div>` : ''}
      </div>`;
  },

  moSoan(id) {
    const d = this._data;
    const b = id ? (d.bai || []).find(x => x.id === id) : null;
    const k = (b && b.khung) || {};
    // Bấm "Sửa" mà không tìm lại được bài (danh sách vừa vẽ lại, dữ liệu chưa
    // về kịp) thì trước đây hộp thoại mở ra TRẮNG TRƠN như soạn mới — cô gõ
    // đè rồi bấm Lưu là tạo một bài mới thay vì sửa bài cũ. Dừng và nói rõ.
    if (id && !b) {
      UI.toast('Chưa mở được bài này để sửa — cô thử tải lại danh sách nhé', 'error');
      return;
    }
    this._anhMoi = null;
    this._tepMoi = [];
    // Hoạt động của Weekly Plan (Đ239f). Máy chủ đã suy sẵn một hoạt động từ
    // khung cho Weekly Plan cũ; bài loại khác chỉ có hoạt động khi đã lưu thật.
    // `coHdCu` = bài đang có hoạt động: khi ấy các khối hoạt động hiện ở mọi
    // loại bài (chữ đã viết không được nằm khuất) và ô khung lẻ thì thôi hiện
    // (khung chỉ còn là bản chép của hoạt động thứ nhất).
    const hdCu = (b && b.hoatDong) || [];
    const coHdCu = hdCu.length > 0;
    this._coHdCu = coHdCu;
    // Bài Letter / Home Connection cũ có chữ ở khung mà đổi sang Weekly Plan
    // ngay trong hộp này: khối 1 mang sẵn chữ ấy, để lưu không xoá trắng khung.
    const hdForm = coHdCu ? hdCu
      : ((k.monHoc || k.chuDe || k.tuVung) ? [{ hoatDong: k.monHoc, chuDe: k.chuDe, tuVung: k.tuVung, mucTieu: '' }] : []);
    const soKhoi = Math.min(this.TOI_DA_HOAT_DONG, Math.max(2, hdForm.length));
    const oKhungLe = (gt) => (gt && !coHdCu ? 'thu-phu-huynh ket-noi' : '');
    const story = (b && b.story) || '';
    // Bài chỉ đang theo tuần gửi thì để trống hai ô: điền sẵn là ghim bài vào
    // tuần soạn, mà nháp gửi tuần sau sẽ ẩn ngay khi vừa gửi.
    const ap = (b && b.apDung && b.apDung.nguon !== 'cong-bo') ? b.apDung : null;
    const apTu = ap ? ap.tuNgay : '';
    const apDen = ap ? ap.denNgay : '';
    // Home Connection thôi nhận bài mới (Đ281); sửa một bài Home Connection cũ
    // thì vẫn giữ đúng loại của nó.
    const loaiChon = b ? b.loai : (this._loai === 'ket-noi' ? 'thu-phu-huynh' : this._loai);
    const dsLoai = (d.loai || []).filter(l => l.ma !== 'ket-noi' || (b && b.loai === 'ket-noi'));
    UI.modal(`
      <div class="field">
        <label>Loại bài</label>
        <select id="cam-loai">
          ${dsLoai.map(l => `<option value="${UI.esc(l.ma)}" ${loaiChon === l.ma ? 'selected' : ''}>${UI.esc(l.ten)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Tiêu đề</label>
        <input id="cam-tieude" value="${UI.esc(b ? b.tieuDe : '')}" placeholder="Ví dụ: Tuần này nhóm mình tìm hiểu chủ điểm Animals">
      </div>
      ${b && b.tuMau ? `<div class="muted small mb-8" id="cam-tu-mau-nhac" style="line-height:1.6">Bài này chép từ Kho mẫu: nội dung từng môn giữ như lúc gửi.
        Muốn đổi chữ cho những tuần sau, cô sửa mẫu trong tab Kho mẫu.</div>` : ''}
      <div class="field" data-cho="${b && b.tuMau ? '' : `thu-phu-huynh ket-noi${b && b.noiDung ? ' cambridge' : ''}`}">
        <label>Nội dung</label>
        <textarea id="cam-noidung" rows="6" placeholder="Viết cho gia đình đọc trên điện thoại buổi tối.">${UI.esc(b ? b.noiDung : '')}</textarea>
      </div>
      <div class="field">
        <label>Gửi cho ai</label>
        <select id="cam-phamvi">
          <option value="truong" ${b && b.phamVi === 'truong' ? 'selected' : ''}>Cả trường</option>
          <option value="coso" ${b && b.phamVi === 'coso' ? 'selected' : ''}>Một cơ sở</option>
          <option value="nhom" ${b && b.phamVi === 'nhom' ? 'selected' : ''}>Một nhóm</option>
        </select>
        <div class="hint">Gửi nhầm nhóm là thư rác với những gia đình còn lại, mà thư rác thì
          làm gia đình ngừng đọc cả những thông báo quan trọng. Chọn kỹ giúp trường nhé.</div>
      </div>
      <div class="field" id="cam-o-coso" style="display:none">
        <label>Cơ sở</label>
        <select id="cam-coso">
          ${(d.coSo || []).map(c => `<option value="${UI.esc(c.id)}" ${b && b.campusId === c.id ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field" id="cam-o-nhom" style="display:none">
        <label>Nhóm</label>
        <select id="cam-nhom">
          ${(d.nhom || []).map(c => `<option value="${UI.esc(c.id)}" ${b && b.classId === c.id ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="grid-2">
        <div class="field"><label>Áp dụng từ</label><input type="date" id="cam-tu" value="${UI.esc(apTu)}"></div>
        <div class="field"><label>Đến</label><input type="date" id="cam-den" value="${UI.esc(apDen)}"></div>
      </div>
      <button type="button" class="btn outline sm mb-8" id="cam-lay-block">${UI.icon('calendar', 14)} Lấy theo thời gian của block</button>
      <div class="hint" style="margin:-4px 0 10px">Gia đình chỉ thấy bài trong khoảng này — qua ngày kết thúc
        thì bài tự ẩn với gia đình, cô và văn phòng vẫn thấy. Để trống cả hai ô: bài áp dụng trong tuần
        được gửi tới gia đình (thứ Hai – Chủ nhật).</div>

      <div class="card-title mt-14">Khung Cambridge <span class="muted small" style="font-weight:400">(theo mẫu của trường)</span></div>
      <div class="grid-2">
        <div class="field">
          <label>Block</label>
          <select id="cam-block">
            <option value="">— Không gắn block —</option>
            ${(d.blocks || []).map(bl => `<option value="${UI.esc(bl.id)}" ${k.blockId === bl.id ? 'selected' : ''}>${UI.esc(bl.ten)}${bl.luaTuoi ? ` (${UI.esc(this.tenLua(d, bl.luaTuoi))})` : ''}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Tuần trong block</label>
          <input type="number" id="cam-tuan-so" min="0" max="52" value="${UI.esc(String(k.tuanSo || ''))}" placeholder="Ví dụ: 1">
        </div>
      </div>
      <div class="field">
        <label>Lứa tuổi</label>
        <select id="cam-lua">
          ${(d.luaTuoi || []).map(l => `<option value="${UI.esc(l.ma)}" ${k.luaTuoi === l.ma ? 'selected' : ''}>${UI.esc(l.ten)}</option>`).join('')}
        </select>
        <div class="hint">Bài cho lứa 3–4 chỉ tới gia đình bé 3–4; bài cho mọi lứa tới mọi nhà trong phạm vi (trừ nhóm nhà trẻ).</div>
      </div>
      <!-- Ô của bài cũ CÒN CHỮ thì hiện ở mọi loại bài (vòng rà Đ232): gia
           đình vẫn đọc chữ ấy, nên người sửa phải thấy và sửa được nó.
           Ba ô khung lẻ dưới đây KHÔNG còn mời điền ở loại nào (Weekly Plan
           dùng các khối hoạt động, Home Connection bỏ hẳn — góp ý 16/10). -->
      <div class="field" data-cho="${oKhungLe(k.monHoc)}"><label>Hoạt động (Cambridge)</label>
        <input id="cam-mon" value="${UI.esc(k.monHoc || '')}" placeholder="Ví dụ: Communication and Language / Mathematics / Let's Explore"></div>
      <div class="field" data-cho="${oKhungLe(k.chuDe)}"><label>Chủ đề</label>
        <input id="cam-chu-de" value="${UI.esc(k.chuDe || '')}" placeholder="Ví dụ: My school"></div>
      <div class="field" data-cho="${oKhungLe(k.tuVung)}"><label>Từ vựng</label>
        <textarea id="cam-tu-vung" rows="2" placeholder="Ví dụ: classroom, teacher, friend, book">${UI.esc(k.tuVung || '')}</textarea></div>

      <div id="cam-hd-khoi" data-cho="cambridge${coHdCu ? ' thu-phu-huynh ket-noi' : ''}">
        ${[1, 2, 3].map(i => {
          const h = hdForm[i - 1] || {};
          return `
          <div class="cam-hd" data-hd="${i}" style="${i > soKhoi ? 'display:none;' : ''}border-left:3px solid var(--primary);padding-left:10px;margin-bottom:12px">
            <div class="card-title">Hoạt động ${i}</div>
            <div class="field"><label>Hoạt động (Cambridge) <span class="muted small" style="font-weight:400">— không bắt buộc</span></label>
              <input id="cam-hd-${i}-ten" value="${UI.esc(h.hoatDong || '')}" placeholder="Ví dụ: Communication and Language"></div>
            <div class="field"><label>Tên chủ đề</label>
              <input id="cam-hd-${i}-chu-de" value="${UI.esc(h.chuDe || '')}" placeholder="Ví dụ: Color"></div>
            <div class="field"><label>Từ vựng</label>
              <textarea id="cam-hd-${i}-tu-vung" rows="2" placeholder="Ví dụ: Red, Green, Yellow">${UI.esc(h.tuVung || '')}</textarea></div>
            <div class="field"><label>Mục tiêu</label>
              <textarea id="cam-hd-${i}-muc-tieu" rows="2" placeholder="Ví dụ: Con gọi được tên ba màu bằng tiếng Anh">${UI.esc(h.mucTieu || '')}</textarea></div>
          </div>`;
        }).join('')}
        <button type="button" class="btn outline sm mb-8" id="cam-hd-them" style="${soKhoi >= this.TOI_DA_HOAT_DONG ? 'display:none' : ''}">${UI.icon('plus', 14)} Thêm hoạt động</button>
      </div>
      <div class="card-title mt-8" data-cho="cambridge">Mục chung của tuần</div>
      <div class="field" data-cho="cambridge${k.songChant ? ' thu-phu-huynh ket-noi' : ''}"><label>Song / Chant</label>
        <textarea id="cam-song" rows="2" placeholder="Ví dụ: If You're Happy and You Know It — kèm đường dẫn nếu có">${UI.esc(k.songChant || '')}</textarea></div>
      <div class="field" data-cho="cambridge${story ? ' thu-phu-huynh ket-noi' : ''}"><label>Story</label>
        <textarea id="cam-story" rows="2" placeholder="Ví dụ: Brown Bear, Brown Bear, What Do You See?">${UI.esc(story)}</textarea></div>
      <div class="field" data-cho="${k.ketNoiONha ? 'thu-phu-huynh cambridge ket-noi' : ''}"><label>Kết nối ở nhà</label>
        <textarea id="cam-ket-noi" rows="3" placeholder="Video, worksheet, việc gia đình làm cùng con tuần này">${UI.esc(k.ketNoiONha || '')}</textarea></div>

      <div class="field">
        <label>Tệp kèm bài (PDF, Word — tối đa 4)</label>
        ${(b && (b.tep || []).length) ? `
          <div id="cam-tep-da-co">
            ${(b.tep || []).map(t => `
              <div class="list-row">
                <div class="row-main"><div class="row-title">${UI.esc(t.tenGoc)}</div>
                  <div class="row-sub">${t.loai === 'pdf' ? 'PDF' : 'Word'} · ${this.kichCo(t.bytes)}</div></div>
                <button type="button" class="btn outline sm" data-xoa-tep="${UI.esc(t.id)}">${UI.icon('x', 14)}</button>
              </div>`).join('')}
          </div>` : ''}
        <input type="file" id="cam-tep" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple>
        <div class="hint" id="cam-tep-nhac">Worksheet, thư gửi gia đình, lời bài hát… Mỗi tệp tối đa 8 MB.</div>
      </div>
      <div class="field">
        <label>Ảnh (không bắt buộc, tối đa 6)</label>
        <input type="file" id="cam-anh" accept="image/*" multiple>
        <div class="hint" id="cam-anh-nhac">${b && (b.anh || []).length
          ? `Bài đang có ${b.anh.length} ảnh. Chọn ảnh mới sẽ THAY toàn bộ số ảnh cũ.`
          : 'Chọn nhiều ảnh một lần cũng được.'}</div>
      </div>
      <div class="field">
        <label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">
          <input type="checkbox" id="cam-khong-co-be" style="margin-top:3px" ${b && b.anhCoMatBe === false ? 'checked' : ''}>
          <span class="small">Ảnh <b>không có mặt bé nào</b> — chỉ giáo cụ, sách, tranh chủ điểm</span>
        </label>
        <div class="hint">Mặc định app coi như ảnh <b>có</b> mặt bé, và giữ ảnh lại với gia đình
          khi trong phạm vi bài có nhà chưa đồng ý cho ảnh của con hiện với các nhà khác.
          Tích ô này khi chắc chắn trong hình không có bé nào thì ảnh hiện với mọi gia đình.
          Không chắc thì đừng tích — ảnh có mặt bé nên đưa vào <b>Album ảnh</b>, nơi cô đánh dấu
          được bé nào có trong từng tấm.</div>
      </div>
      <button class="btn primary block" id="cam-luu">${UI.icon('check', 18)} Lưu nháp</button>
      <div class="muted small center mt-8">Lưu xong bài vẫn là nháp — gia đình chỉ đọc được sau khi bấm "Gửi tới gia đình".</div>
    `, id ? 'Sửa bài đăng' : 'Soạn bài mới');

    // MỖI LOẠI BÀI MỘT MẪU SOẠN (góp ý 06/10, mục 5; góp ý 16/10, mục 8 + 9).
    //   Letter for Parent: một ô chữ — không cần ô hoạt động Cambridge.
    //   Cambridge Weekly Plan: 2–3 khối hoạt động (tên hoạt động, chủ đề, từ
    //     vựng, mục tiêu), rồi mục chung Song / Chant, Story — không có ô Nội dung.
    //   Home Connection: ô Nội dung + Block / Tuần trong block / Lứa tuổi.
    // Ô "Kết nối ở nhà" trùng với chính loại Home Connection nên thôi mời
    // điền. ẨN CHỨ KHÔNG BỎ khỏi mẫu: `luu()` đọc mọi ô và máy chủ ghi đè cả
    // khung — bỏ ô là sửa một bài cũ thì chữ đã viết ở ô ấy bị xoá trắng. Ô nào
    // của bài cũ CÒN CHỮ thì vẫn hiện (data-cho đã tính ở trên), để không có
    // chữ nào nằm khuất mà cô không thấy.
    const nutThemHd = document.getElementById('cam-hd-them');
    nutThemHd.onclick = () => {
      const an = [...document.querySelectorAll('#modal-overlay .cam-hd')].filter(x => x.style.display === 'none');
      if (an[0]) an[0].style.display = '';
      if (an.length <= 1) nutThemHd.style.display = 'none';
    };
    const oLoai = document.getElementById('cam-loai');
    const theoLoai = () => {
      for (const o of document.querySelectorAll('#modal-overlay [data-cho]')) {
        o.style.display = (o.dataset.cho || '').split(' ').includes(oLoai.value) ? '' : 'none';
      }
    };
    oLoai.onchange = theoLoai;
    theoLoai();
    const oPham = document.getElementById('cam-phamvi');
    const hien = () => {
      document.getElementById('cam-o-coso').style.display = oPham.value === 'coso' ? '' : 'none';
      document.getElementById('cam-o-nhom').style.display = oPham.value === 'nhom' ? '' : 'none';
    };
    oPham.onchange = hien;
    hien();
    this.ganChonAnh();
    this.ganChonTep();
    for (const x of document.querySelectorAll('[data-xoa-tep]')) {
      x.onclick = () => this.xoaTep(id, x.dataset.xoaTep, x);
    }
    document.getElementById('cam-lay-block').onclick = () => {
      const bl = (d.blocks || []).find(x => x.id === document.getElementById('cam-block').value);
      if (!bl) return UI.toast('Chọn block ở phần "Khung Cambridge" bên dưới trước nhé', 'error');
      if (!bl.tuNgay || !bl.denNgay) return UI.toast('Block này chưa ghi đủ ngày bắt đầu và kết thúc', 'error');
      document.getElementById('cam-tu').value = bl.tuNgay;
      document.getElementById('cam-den').value = bl.denNgay;
    };
    document.getElementById('cam-luu').onclick = () => this.luu(id);
  },

  // Đọc tệp PDF / Word thành data URL — không nén (đây không phải ảnh), chỉ
  // chặn sớm tệp quá nặng để cô khỏi chờ tải lên rồi mới bị từ chối.
  TRAN_TEP: 8 * 1024 * 1024,
  ganChonTep() {
    const o = document.getElementById('cam-tep');
    if (!o) return;
    o.onchange = async () => {
      const fs = [...(o.files || [])].slice(0, 4);
      this._tepMoi = [];
      for (const f of fs) {
        if (f.size > this.TRAN_TEP) {
          UI.toast(`"${f.name}" nặng quá — tối đa 8 MB mỗi tệp`, 'error');
          continue;
        }
        if (!/\.(pdf|docx)$/i.test(f.name)) {
          UI.toast(`Bỏ qua "${f.name}" — chỉ nhận PDF hoặc Word (.docx)`, 'error');
          continue;
        }
        try {
          const dataUrl = await new Promise((ok, that) => {
            const r = new FileReader();
            r.onload = () => ok(r.result);
            r.onerror = () => that(new Error('Không đọc được tệp'));
            r.readAsDataURL(f);
          });
          this._tepMoi.push({ ten: f.name, dataUrl });
        } catch (_) { UI.toast(`Không đọc được "${f.name}"`, 'error'); }
      }
      const nhac = document.getElementById('cam-tep-nhac');
      if (nhac) nhac.textContent = this._tepMoi.length
        ? `Đã chọn ${this._tepMoi.length} tệp: ${this._tepMoi.map(t => t.ten).join(', ')}. Lưu bài là tệp được gửi kèm.`
        : 'Worksheet, thư gửi gia đình, lời bài hát… Mỗi tệp tối đa 8 MB.';
    };
  },

  async xoaTep(baiId, tepId, nut) {
    if (!baiId) return;
    if (!confirm('Gỡ tệp này khỏi bài?')) return;
    try {
      await API.del(`/api/cambridge/${encodeURIComponent(baiId)}/tep/${encodeURIComponent(tepId)}`);
      const dong = nut.closest('.list-row');
      if (dong) dong.remove();
      UI.toast('Đã gỡ tệp', 'success');
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async luu(id) {
    const phamVi = document.getElementById('cam-phamvi').value;
    const loai = document.getElementById('cam-loai').value;
    const o = (ma) => (document.getElementById(ma) || {}).value || '';
    const body = {
      loai,
      tieuDe: document.getElementById('cam-tieude').value.trim(),
      noiDung: document.getElementById('cam-noidung').value.trim(),
      phamVi,
      apDung: (o('cam-tu') || o('cam-den')) ? { tuNgay: o('cam-tu'), denNgay: o('cam-den') } : null,
      anhCoMatBe: !document.getElementById('cam-khong-co-be').checked,
      khung: {
        blockId: (document.getElementById('cam-block') || {}).value || '',
        tuanSo: Number((document.getElementById('cam-tuan-so') || {}).value) || 0,
        luaTuoi: (document.getElementById('cam-lua') || {}).value || '',
        monHoc: (document.getElementById('cam-mon') || {}).value || '',
        chuDe: (document.getElementById('cam-chu-de') || {}).value || '',
        tuVung: (document.getElementById('cam-tu-vung') || {}).value || '',
        songChant: (document.getElementById('cam-song') || {}).value || '',
        ketNoiONha: (document.getElementById('cam-ket-noi') || {}).value || '',
      },
      story: o('cam-story'),
    };
    // Gửi đủ ba khối, máy chủ bỏ khối trống. Loại khác Weekly Plan mà bài
    // chưa từng có hoạt động thì KHÔNG gửi — các khối khi ấy đang ẩn, và gửi
    // chúng là biến chữ khung cũ thành hoạt động.
    if (loai === 'cambridge' || this._coHdCu) {
      body.hoatDong = [1, 2, 3].map(i => ({
        hoatDong: o(`cam-hd-${i}-ten`),
        chuDe: o(`cam-hd-${i}-chu-de`),
        tuVung: o(`cam-hd-${i}-tu-vung`),
        mucTieu: o(`cam-hd-${i}-muc-tieu`),
      }));
    }
    if (phamVi === 'coso') body.campusId = (document.getElementById('cam-coso') || {}).value || '';
    if (phamVi === 'nhom') body.classId = (document.getElementById('cam-nhom') || {}).value || '';
    if (this._anhMoi) body.anh = this._anhMoi;
    if (!body.tieuDe) return UI.toast('Cần một tiêu đề cho bài đăng', 'error');
    if (body.apDung && (!body.apDung.tuNgay || !body.apDung.denNgay)) {
      return UI.toast('Cần cả ngày "Áp dụng từ" và ngày "Đến" — hoặc để trống cả hai ô', 'error');
    }
    try {
      let baiId = id;
      if (id) await API.put(`/api/cambridge/${encodeURIComponent(id)}`, body);
      else baiId = (await API.post('/api/cambridge', body)).id;
      // Tệp gửi RIÊNG sau khi bài đã có mã, từng tệp một — thân yêu cầu của máy
      // chủ là 12 MB, hai tệp 8 MB cùng lượt là vỡ.
      for (const t of (this._tepMoi || [])) {
        try {
          await API.post(`/api/cambridge/${encodeURIComponent(baiId)}/tep`, { tep: [t] });
        } catch (err) { UI.toast(`Tệp "${t.ten}": ${err.message}`, 'error'); }
      }
      this._tepMoi = [];
      UI.toast('Đã lưu nháp — gia đình chưa đọc được', 'success');
      UI.closeModal();
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async congBo(id) {
    const b = (this._data.bai || []).find(x => x.id === id);
    if (b && !confirm(`Gửi bài "${b.tieuDe}" tới ${this.nhanPhamVi(b)}?`)) return;
    try {
      await API.post(`/api/cambridge/${encodeURIComponent(id)}/cong-bo`, {});
      UI.toast('Đã gửi tới gia đình', 'success');
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async thuHoi(id) {
    try {
      await API.post(`/api/cambridge/${encodeURIComponent(id)}/thu-hoi`, {});
      UI.toast('Đã thu hồi — chữ đã viết vẫn còn nguyên', 'success');
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  ganChonAnh() {
    const o = document.getElementById('cam-anh');
    if (!o) return;
    o.onchange = async () => {
      const fs = [...(o.files || [])].slice(0, 6);
      if (!fs.length) return;
      try {
        this._anhMoi = [];
        for (const f of fs) this._anhMoi.push(await UI.nenAnh(f, { canhToiDa: 1400 }));
        document.getElementById('cam-anh-nhac').textContent =
          `Đã chọn ${this._anhMoi.length} ảnh. Lưu xong sẽ thay toàn bộ ảnh cũ của bài.`;
      } catch (err) {
        this._anhMoi = null;
        UI.toast(err.message || 'Không đọc được ảnh', 'error');
      }
    };
  },

  // =========================================================================
  // KHO MẪU (góp ý 09/12, mục 14 — Đ281)
  // =========================================================================
  //
  // Letter for Parent và Weekly Plan soạn sẵn theo từng tuần, nạp từ tệp Word
  // của trường. Đến giờ gửi, app chép mẫu đúng Block · Tuần của nhóm tới gia
  // đình — văn phòng chỉ cần giữ kho cho đủ và đúng.
  _locMau: { loai: 'thu-phu-huynh', lua: '', soBlock: '', an: false },
  TEN_TRANG_THAI_NAP: {
    moi: ['Mới', 'green'],
    'cap-nhat': ['Cập nhật theo tệp', 'blue'],
    'giu-sua-tay': ['Giữ bản đã sửa tay', 'purple'],
    giong: ['Không đổi', 'gray'],
    trung: ['Trùng trong lượt nạp — bỏ qua', 'gray'],
    loi: ['Không đọc được', 'orange'],
  },

  async veKhoMau(root) {
    const loc = this._locMau;
    const q = [`loai=${encodeURIComponent(loc.loai)}`];
    if (loc.lua) q.push(`lua=${encodeURIComponent(loc.lua)}`);
    if (loc.soBlock) q.push(`soBlock=${encodeURIComponent(loc.soBlock)}`);
    if (loc.an) q.push('an=1');
    let d = null;
    let tab = this._tab || [];
    try { tab = await this.layTab(); d = await API.get(`/api/cambridge/kho-mau?${q.join('&')}`); }
    catch (err) {
      root.innerHTML = `${UI.pageHeader('Cambridge & Kết nối ở nhà')}${this.daiTab(tab, 'kho-mau')}${UI.emptyState('🎓', err.message)}`;
      this.ganTab(root);
      return;
    }
    this._khoMau = d;
    const tenEy = (m) => `${m.ey} (${m.tenLua})`;
    root.innerHTML = `
      ${UI.pageHeader('Cambridge & Kết nối ở nhà')}
      ${this.daiTab(tab, 'kho-mau')}
      <div class="card">
        <div class="card-title">Kho mẫu</div>
        <div class="muted small" style="line-height:1.6">Letter for Parent và Weekly Plan soạn sẵn theo từng tuần.
          Đến giờ gửi, app chép mẫu đúng Block · Tuần của từng nhóm và gửi tới gia đình đúng lứa của con.
          Sửa mẫu không làm đổi những bài đã gửi tới gia đình.</div>
        <div class="grid-2 mt-8">
          <button class="btn primary" id="km-nap">${UI.icon('plus', 16)} Nạp tệp Word</button>
          <button class="btn outline" id="km-them">${UI.icon('edit', 16)} Thêm mẫu</button>
        </div>
      </div>
      <div class="seg" id="km-loai">
        ${(d.loai || []).map(l => `<button class="${loc.loai === l.ma ? 'active' : ''}" data-loai="${UI.esc(l.ma)}">${UI.esc(l.ten)}</button>`).join('')}
      </div>
      <div class="grid-2">
        <div class="field"><label>Lứa</label>
          <select id="km-lua"><option value="">Mọi lứa</option>
            ${(d.lua || []).map(l => `<option value="${UI.esc(l.ma)}" ${loc.lua === l.ma ? 'selected' : ''}>${UI.esc(`${l.ey} · ${l.ten}`)}</option>`).join('')}
          </select></div>
        <div class="field"><label>Block</label>
          <select id="km-block"><option value="">Mọi block</option>
            ${(d.blocks || []).map(n => `<option value="${UI.esc(String(n))}" ${String(loc.soBlock) === String(n) ? 'selected' : ''}>Block ${UI.esc(String(n))}</option>`).join('')}
          </select></div>
      </div>
      ${d.soAn || loc.an ? `
        <label class="small mb-8" style="display:flex;gap:8px;align-items:center;cursor:pointer">
          <input type="checkbox" id="km-an" ${loc.an ? 'checked' : ''}> Hiện cả mẫu đã ẩn (${UI.esc(String(d.soAn))})
        </label>` : ''}
      ${(d.mau || []).length ? `<div class="card">${(d.mau || []).map(m => `
        <div class="list-row" data-mau="${UI.esc(m.id)}" style="align-items:flex-start">
          <div class="row-main">
            <div class="row-title">${UI.esc(`${tenEy(m)} · Block ${m.soBlock} · Tuần ${m.soTuan}`)}
              ${m.laOnTap ? UI.badge('Tuần ôn tập', 'blue') : ''}
              ${m.daSuaTay ? UI.badge('Đã sửa tay', 'purple') : ''}
              ${m.active ? '' : UI.badge('Đang ẩn', 'gray')}
            </div>
            <div class="row-sub">${UI.esc([m.chuDeBlock, (m.monTen || []).join(', ')].filter(Boolean).join(' · '))}</div>
          </div>
          <button class="btn outline sm" data-sua-mau="${UI.esc(m.id)}">${UI.icon('edit', 14)}</button>
          <button class="btn outline sm" data-an-mau="${UI.esc(m.id)}" data-an="${m.active ? '1' : '0'}">${m.active ? 'Ẩn' : 'Hiện lại'}</button>
        </div>`).join('')}</div>`
        : UI.emptyState('🗂️', 'Chưa có mẫu nào ở mục này. Bấm “Nạp tệp Word” để nạp tệp của trường, hoặc “Thêm mẫu” để tự soạn một tuần.')}`;

    this.ganTab(root);
    for (const b of root.querySelectorAll('#km-loai button')) {
      b.onclick = () => { loc.loai = b.dataset.loai; this.veKhoMau(root); };
    }
    document.getElementById('km-lua').onchange = (e) => { loc.lua = e.target.value; this.veKhoMau(root); };
    document.getElementById('km-block').onchange = (e) => { loc.soBlock = e.target.value; this.veKhoMau(root); };
    const oAn = document.getElementById('km-an');
    if (oAn) oAn.onchange = () => { loc.an = oAn.checked; this.veKhoMau(root); };
    document.getElementById('km-nap').onclick = () => this.moNapWord(root);
    document.getElementById('km-them').onclick = () => this.moSuaMau(root, null);
    for (const b of root.querySelectorAll('[data-sua-mau]')) b.onclick = () => this.moSuaMau(root, b.dataset.suaMau);
    for (const b of root.querySelectorAll('[data-an-mau]')) {
      b.onclick = async () => {
        try {
          await API.post(`/api/cambridge/kho-mau/${encodeURIComponent(b.dataset.anMau)}/an`, { an: b.dataset.an === '1' });
          UI.toast(b.dataset.an === '1' ? 'Đã ẩn mẫu — bấm “Hiện cả mẫu đã ẩn” để mở lại' : 'Đã hiện lại mẫu', 'success');
          this.veKhoMau(root);
        } catch (err) { UI.toast(err.message, 'error'); }
      };
    }
  },

  // Sửa một mẫu (hoặc thêm mẫu mới khi `id` rỗng). Loại / lứa / block / tuần là
  // khoá của mẫu nên chỉ chọn lúc thêm.
  async moSuaMau(root, id) {
    const d = this._khoMau || {};
    let m = null;
    if (id) {
      try { m = await API.get(`/api/cambridge/kho-mau/${encodeURIComponent(id)}`); }
      catch (err) { UI.toast(err.message, 'error'); return; }
    }
    const loai = m ? m.loai : this._locMau.loai;
    const mon = (m && m.mon && m.mon.length) ? m.mon : [{}];
    const khoiMon = (x, i) => `
      <div class="km-mon" style="border-left:3px solid var(--primary);padding-left:10px;margin-bottom:12px">
        <div class="card-title">Môn ${i + 1} <span class="spacer"></span>
          <button type="button" class="btn outline sm" data-bo-mon>${UI.icon('x', 14)}</button></div>
        <div class="field"><label>Tên môn</label><input data-o="ten" value="${UI.esc(x.ten || '')}" placeholder="Ví dụ: Mathematics"></div>
        <div class="field" data-cho-mau="cambridge"><label>Topic</label><input data-o="chuDe" value="${UI.esc(x.chuDe || '')}"></div>
        <div class="field"><label><span data-cho-mau="cambridge">What we are learning</span><span data-cho-mau="thu-phu-huynh">This week… (đoạn kể tuần này)</span></label>
          <textarea data-o="hocGi" rows="3">${UI.esc(x.hocGi || '')}</textarea></div>
        <div class="field" data-cho-mau="cambridge"><label>Key vocabulary</label><textarea data-o="tuVung" rows="2">${UI.esc(x.tuVung || '')}</textarea></div>
        <div class="field"><label><span data-cho-mau="cambridge">Home Links &amp; Family Activities</span><span data-cho-mau="thu-phu-huynh">You can support your child’s learning by:</span></label>
          <textarea data-o="oNha" rows="3" placeholder="Mỗi dòng một ý; dòng bắt đầu bằng • thành gạch đầu dòng">${UI.esc(x.oNha || '')}</textarea></div>
      </div>`;
    UI.modal(`
      ${m ? `<div class="muted small mb-8">${UI.esc(`${m.tenLoai} · ${m.ey} (${m.tenLua}) · Block ${m.soBlock} · Tuần ${m.soTuan}`)}</div>` : `
        <div class="field"><label>Loại</label>
          <select id="km-s-loai">${(d.loai || []).map(l => `<option value="${UI.esc(l.ma)}" ${loai === l.ma ? 'selected' : ''}>${UI.esc(l.ten)}</option>`).join('')}</select></div>
        <div class="field"><label>Lứa</label>
          <select id="km-s-lua">${(d.lua || []).map(l => `<option value="${UI.esc(l.ma)}" ${this._locMau.lua === l.ma ? 'selected' : ''}>${UI.esc(`${l.ey} · ${l.ten}`)}</option>`).join('')}</select></div>
        <div class="grid-2">
          <div class="field"><label>Block</label><input type="number" id="km-s-block" min="1" max="12" value="${UI.esc(String(this._locMau.soBlock || 1))}"></div>
          <div class="field"><label>Tuần trong block</label><input type="number" id="km-s-tuan" min="1" max="12" value="1"></div>
        </div>`}
      <div class="field"><label>Chủ đề của block</label><input id="km-s-chu-de" value="${UI.esc(m ? m.chuDeBlock : '')}"></div>
      <label class="small mb-8" style="display:flex;gap:8px;align-items:center;cursor:pointer">
        <input type="checkbox" id="km-s-on-tap" ${m && m.laOnTap ? 'checked' : ''}> Tuần ôn tập
      </label>
      <div class="field" data-cho-mau="thu-phu-huynh"><label>Đoạn mở đầu thư (sau “Block, Week”, trước môn đầu tiên — có thể để trống)</label>
        <textarea id="km-s-loi-mo" rows="3">${UI.esc(m ? (m.loiMo || '') : '')}</textarea></div>
      <div id="km-s-mon">${mon.map(khoiMon).join('')}</div>
      <button type="button" class="btn outline sm mb-8" id="km-s-them-mon">${UI.icon('plus', 14)} Thêm môn</button>
      <div class="field" data-cho-mau="thu-phu-huynh"><label>Coming up! (dòng đầu: Block, Week của tuần sau; rồi lời nhờ gia đình)</label>
        <textarea id="km-s-sap-toi" rows="3">${UI.esc(m ? m.sapToi : '')}</textarea></div>
      <button class="btn primary block" id="km-s-luu">${UI.icon('check', 18)} Lưu mẫu</button>
      <div class="muted small center mt-8">Mẫu đã sửa tay được giữ nguyên khi nạp lại tệp Word, trừ khi chọn “ghi đè”.</div>
    `, id ? 'Sửa mẫu' : 'Thêm mẫu');

    const oLoai = document.getElementById('km-s-loai');
    const loaiHien = () => (oLoai ? oLoai.value : loai);
    const theoLoai = () => {
      for (const o of document.querySelectorAll('#modal-overlay [data-cho-mau]')) {
        o.style.display = o.dataset.choMau === loaiHien() ? '' : 'none';
      }
    };
    const ganBo = () => {
      for (const b of document.querySelectorAll('#modal-overlay [data-bo-mon]')) {
        b.onclick = () => {
          if (document.querySelectorAll('#modal-overlay .km-mon').length <= 1) return UI.toast('Mẫu cần ít nhất một môn', 'error');
          b.closest('.km-mon').remove();
        };
      }
    };
    if (oLoai) oLoai.onchange = theoLoai;
    document.getElementById('km-s-them-mon').onclick = () => {
      const khung = document.getElementById('km-s-mon');
      if (khung.querySelectorAll('.km-mon').length >= 8) return UI.toast('Mỗi mẫu tối đa 8 môn', 'error');
      khung.insertAdjacentHTML('beforeend', khoiMon({}, khung.querySelectorAll('.km-mon').length));
      ganBo();
      theoLoai();
    };
    ganBo();
    theoLoai();
    document.getElementById('km-s-luu').onclick = async () => {
      const laTuan = loaiHien() === 'cambridge';
      const body = {
        chuDeBlock: document.getElementById('km-s-chu-de').value,
        laOnTap: document.getElementById('km-s-on-tap').checked,
        sapToi: laTuan ? '' : document.getElementById('km-s-sap-toi').value,
        loiMo: laTuan ? '' : document.getElementById('km-s-loi-mo').value,
        mon: [...document.querySelectorAll('#modal-overlay .km-mon')].map((k) => {
          const o = (ten) => (k.querySelector(`[data-o="${ten}"]`) || {}).value || '';
          return { ten: o('ten'), chuDe: laTuan ? o('chuDe') : '', hocGi: o('hocGi'), tuVung: laTuan ? o('tuVung') : '', oNha: o('oNha') };
        }),
      };
      try {
        if (id) await API.put(`/api/cambridge/kho-mau/${encodeURIComponent(id)}`, body);
        else {
          await API.post('/api/cambridge/kho-mau', {
            ...body, loai: oLoai.value, lua: document.getElementById('km-s-lua').value,
            soBlock: Number(document.getElementById('km-s-block').value), soTuan: Number(document.getElementById('km-s-tuan').value),
          });
        }
        UI.toast('Đã lưu mẫu', 'success');
        UI.closeModal();
        this.veKhoMau(root);
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // Nạp nhiều tệp Word một lượt: chọn tệp → app đọc và cho XEM TRƯỚC từng tuần
  // sẽ thành mẫu mới, cập nhật hay giữ nguyên → bấm "Lưu cả lô".
  TRAN_NAP: 9 * 1024 * 1024,
  moNapWord(root) {
    this._tepNap = [];
    UI.modal(`
      <div class="field">
        <label>Tệp Word của trường (.docx — chọn được nhiều tệp)</label>
        <input type="file" id="km-tep" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple>
        <div class="hint">Tên tệp nên có EY1, EY2 hoặc EY3 (EY1 là 3–4 tuổi, EY2 là 4–5 tuổi, EY3 là 5–6 tuổi).
          Nạp lại cùng tệp không làm nhân đôi mẫu.</div>
      </div>
      <label class="small mb-8" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">
        <input type="checkbox" id="km-ghi-de" style="margin-top:3px">
        <span>Ghi đè cả những tuần văn phòng đã sửa tay trên app</span>
      </label>
      <div id="km-xem-truoc" class="muted small">Chọn tệp để xem trước.</div>
      <button class="btn primary block mt-8" id="km-luu-lo" disabled>${UI.icon('check', 18)} Lưu cả lô</button>
    `, 'Nạp tệp Word vào Kho mẫu');
    const xemTruoc = async (luu) => {
      const o = document.getElementById('km-xem-truoc');
      const nut = document.getElementById('km-luu-lo');
      if (!this._tepNap.length) { o.textContent = 'Chọn tệp để xem trước.'; nut.disabled = true; return; }
      o.textContent = luu ? 'Đang lưu…' : 'Đang đọc tệp…';
      nut.disabled = true;
      try {
        const r = await API.post('/api/cambridge/kho-mau/nap-word', {
          tep: this._tepNap, luu, ghiDe: document.getElementById('km-ghi-de').checked,
        });
        if (luu) {
          UI.toast(`Đã lưu: ${r.tong.moi} mẫu mới, ${r.tong.capNhat} mẫu cập nhật`, 'success');
          // Mở đúng loại vừa nạp, kẻo nạp Weekly Plan xong lại nhìn vào danh sách Letter trống.
          const dau = (r.tep || []).find(f => !f.loi);
          if (dau) Object.assign(this._locMau, { loai: dau.loai, lua: '', soBlock: '' });
          UI.closeModal();
          this.veKhoMau(root);
          return;
        }
        o.innerHTML = this.veXemTruocNap(r);
        nut.disabled = !(r.tong.moi + r.tong.capNhat);
      } catch (err) { o.textContent = err.message; }
    };
    document.getElementById('km-tep').onchange = async (e) => {
      const fs = [...(e.target.files || [])];
      const tong = fs.reduce((s, f) => s + f.size, 0);
      if (tong > this.TRAN_NAP) {
        UI.toast('Các tệp nặng quá cho một lượt nạp — chia thành vài lượt nhé', 'error');
        this._tepNap = [];
        return xemTruoc(false);
      }
      this._tepNap = [];
      for (const f of fs) {
        try {
          const dataUrl = await new Promise((ok, that) => {
            const r = new FileReader();
            r.onload = () => ok(r.result);
            r.onerror = () => that(new Error('Không đọc được tệp'));
            r.readAsDataURL(f);
          });
          this._tepNap.push({ ten: f.name, dataUrl });
        } catch (_) { UI.toast(`Không đọc được "${f.name}"`, 'error'); }
      }
      xemTruoc(false);
    };
    document.getElementById('km-ghi-de').onchange = () => xemTruoc(false);
    document.getElementById('km-luu-lo').onclick = () => xemTruoc(true);
  },

  veXemTruocNap(r) {
    const t = r.tong || {};
    const tom = [
      t.moi ? `${t.moi} mẫu mới` : '', t.capNhat ? `${t.capNhat} mẫu cập nhật` : '',
      t.giuSuaTay ? `${t.giuSuaTay} mẫu đã sửa tay được giữ nguyên` : '', t.giong ? `${t.giong} mẫu không đổi` : '',
    ].filter(Boolean).join(' · ') || 'Không có tuần nào để lưu';
    return `
      <div class="small mb-8"><b>${UI.esc(tom)}</b></div>
      ${(r.tep || []).map(f => `
        <div class="card">
          <div class="row-title">${UI.esc(f.ten)}</div>
          ${f.loi ? `<div class="small mt-8" style="border-left:3px solid var(--warning);padding-left:10px">${UI.esc(f.loi)}</div>` : `
            <div class="row-sub">${UI.esc(`${f.tenLoai} · ${f.ey} (${f.tenLua}) · ${f.muc.length} tuần`)}</div>
            ${(f.canhBao || []).map(c => `<div class="muted small">${UI.esc(c)}</div>`).join('')}
            <details class="mt-8"><summary class="small" style="cursor:pointer">Xem từng tuần</summary>
              ${f.muc.map(x => {
                const [nhan, mau] = this.TEN_TRANG_THAI_NAP[x.trangThai] || [x.trangThai, 'gray'];
                return `<div class="small" style="line-height:1.8">${UI.esc(`Block ${x.soBlock} · Tuần ${x.soTuan}${x.chuDeBlock ? ` — ${x.chuDeBlock}` : ''} · ${x.soMon} môn`)} ${UI.badge(nhan, mau)}</div>`;
              }).join('')}
            </details>`}
        </div>`).join('')}`;
  },

  // =========================================================================
  // LỊCH DỰ KIẾN (góp ý 09/12, mục 14 — Đ281)
  // =========================================================================
  //
  // Block · Tuần của từng nhóm theo lịch block ở "Kế hoạch của bé", và giờ app
  // sẽ gửi Letter / Weekly Plan của tuần ấy. Chọn tuần ở trên, mỗi nhóm một
  // thẻ. Mẫu còn thiếu ghi chữ xám — việc của kho, không phải lỗi của ai.
  _ldk: { tuan: '', campusId: '' },
  // ISO → "YYYY-MM-DDTHH:MM" giờ Việt Nam (UTC+7, không có giờ mùa hè).
  gioVN(iso) { return iso ? new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 16) : ''; },
  nhanGio(iso) {
    const s = this.gioVN(iso);
    return s ? `${s.slice(11, 16)} ${UI.fmtDate(s.slice(0, 10), { weekday: true })}` : '';
  },
  nhanTuan(w) {
    const cn = new Date(Date.parse(`${w}T00:00:00Z`) + 6 * 86400000).toISOString().slice(0, 10);
    return `${w.slice(8, 10)}/${w.slice(5, 7)} – ${cn.slice(8, 10)}/${cn.slice(5, 7)}`;
  },

  async veLichDuKien(root) {
    const st = this._ldk;
    const q = st.campusId ? `?campusId=${encodeURIComponent(st.campusId)}` : '';
    let d = null;
    let tab = this._tab || [];
    try { tab = await this.layTab(); d = await API.get(`/api/cambridge/lich-du-kien${q}`); }
    catch (err) {
      root.innerHTML = `${UI.pageHeader('Cambridge & Kết nối ở nhà')}${this.daiTab(tab, 'lich-du-kien')}${UI.emptyState('🎓', err.message)}`;
      this.ganTab(root);
      return;
    }
    this._lich = d;
    if (!(d.tuan || []).includes(st.tuan)) st.tuan = (d.tuan || [])[1] || (d.tuan || [])[0] || '';
    const w = st.tuan;
    const TT = {
      'da-gui': (o) => UI.badge(`Đã gửi ${this.nhanGio(o.guiLuc)}`, 'green'),
      'bo-qua': () => UI.badge('Bỏ qua tuần này', 'gray'),
      hen: (o) => UI.badge(`Hẹn gửi ${this.nhanGio(o.guiLuc)}`, 'blue'),
      'mac-dinh': (o) => UI.badge(`Tự gửi ${this.nhanGio(o.guiLuc)}`, 'purple'),
      tat: () => UI.badge('Chưa đặt giờ — tự gửi đang tắt', 'gray'),
    };
    const theNhom = (n) => {
      const goc = `<div class="row-title">${UI.esc(n.tenNhom)}${n.tenCoSo ? ` <span class="muted small">· ${UI.esc(n.tenCoSo)}</span>` : ''}</div>`;
      if (n.nhaTre) return `<div class="card">${goc}<div class="muted small">Nhóm nhà trẻ — không nhận Cambridge.</div></div>`;
      if (!n.coLich) return `<div class="card">${goc}<div class="muted small">Chưa có lịch block của nhóm này.</div></div>`;
      const o = (n.tuan || []).find(x => x.thuHai === w);
      if (!o) return '';
      const lua = (n.lua || []).map(l => `${l.ey} (${l.ten})`).join(', ');
      return `
        <div class="card" data-ldk-nhom="${UI.esc(n.classId)}">
          ${goc}
          <div class="small mt-8">${o.block ? UI.esc(`Block ${o.block.soBlock} · Tuần ${o.block.soTuan}`) : '<span class="muted">Tuần này không nằm trong block nào</span>'}
            · ${(TT[o.trangThai] || TT['mac-dinh'])(o)}</div>
          <div class="muted small mt-8">${lua ? `Lứa trong nhóm: ${UI.esc(lua)}` : 'Nhóm chưa có bé nào trong chương trình Cambridge'}</div>
          ${(o.bai || []).length ? `<div class="small mt-8" style="line-height:1.7">${o.bai.map(b => UI.esc(`${b.tenLoai} · ${b.ey}${b.daThuHoi ? ' (đã thu hồi)' : ''}`)).join('<br>')}</div>` : ''}
          ${(o.thieu || []).map(t => `<div class="muted small mt-8">${UI.esc(t)}</div>`).join('')}
          ${(o.chuaGui || []).length ? `<div class="small mt-8">Còn phần chưa gửi gia đình: ${UI.esc(o.chuaGui.join(', '))} — bấm “Gửi ngay” để gửi nốt.</div>` : ''}
          ${o.block ? `<div class="grid-2 mt-8">
            <button class="btn outline sm" data-ldk-hen="${UI.esc(n.classId)}" ${o.trangThai === 'da-gui' ? 'disabled' : ''}>${UI.icon('clock', 14)} Đặt giờ</button>
            <button class="btn success-soft sm" data-ldk-gui="${UI.esc(n.classId)}">${UI.icon('send', 14)} Gửi ngay</button>
          </div>` : ''}
        </div>`;
    };
    root.innerHTML = `
      ${UI.pageHeader('Cambridge & Kết nối ở nhà')}
      ${this.daiTab(tab, 'lich-du-kien')}
      <div class="card">
        <div class="card-title">Lịch dự kiến</div>
        <div class="muted small" style="line-height:1.6">Block · Tuần của từng nhóm lấy theo lịch block ở “Kế hoạch của bé”.
          Đến giờ gửi, app chép mẫu đúng tuần từ Kho mẫu và gửi tới gia đình đúng lứa của con — mỗi bé một tin.</div>
        <div class="small mt-8">Giờ tự gửi: <b>${UI.esc(d.caiDat ? d.caiDat.nhan : '')}</b>
          ${d.suaCaiDat ? `<button class="btn outline sm" id="ldk-cai-dat" style="margin-left:6px">${UI.icon('edit', 14)} Đổi</button>` : ''}</div>
      </div>
      ${d.lich === null ? `<div class="card"><div class="muted small" style="line-height:1.6">${UI.esc(d.nhac || '')}</div></div>` : ''}
      <div class="grid-2">
        <div class="field"><label>Tuần</label>
          <select id="ldk-tuan">${(d.tuan || []).map(x => `<option value="${UI.esc(x)}" ${x === w ? 'selected' : ''}>${UI.esc(this.nhanTuan(x))}</option>`).join('')}</select></div>
        ${(d.coSo || []).length > 1 ? `<div class="field"><label>Cơ sở</label>
          <select id="ldk-co-so"><option value="">Mọi cơ sở</option>
            ${d.coSo.map(c => `<option value="${UI.esc(c.id)}" ${st.campusId === c.id ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}</select></div>` : ''}
      </div>
      ${d.lich !== null && (d.nhom || []).some(n => n.coLich) ? `<button class="btn outline block mb-8" id="ldk-hen-ca">${UI.icon('clock', 16)} Đặt giờ cho mọi nhóm trong tuần này</button>` : ''}
      ${(d.nhom || []).length ? d.nhom.map(theNhom).join('') : UI.emptyState('🗓️', 'Chưa có nhóm nào trong phạm vi của mình.')}`;

    this.ganTab(root);
    document.getElementById('ldk-tuan').onchange = (e) => { st.tuan = e.target.value; this.veLichDuKien(root); };
    const oCoSo = document.getElementById('ldk-co-so');
    if (oCoSo) oCoSo.onchange = () => { st.campusId = oCoSo.value; this.veLichDuKien(root); };
    const nutCaiDat = document.getElementById('ldk-cai-dat');
    if (nutCaiDat) nutCaiDat.onclick = () => this.moCaiDatLich(root);
    const henCa = document.getElementById('ldk-hen-ca');
    if (henCa) henCa.onclick = () => this.moHenGio(root, (d.nhom || []).filter(n => n.coLich).map(n => n.classId));
    for (const b of root.querySelectorAll('[data-ldk-hen]')) b.onclick = () => this.moHenGio(root, [b.dataset.ldkHen]);
    for (const b of root.querySelectorAll('[data-ldk-gui]')) {
      b.onclick = async () => {
        const n = (d.nhom || []).find(x => x.classId === b.dataset.ldkGui);
        if (!confirm(`Gửi ngay Letter / Weekly Plan tuần ${this.nhanTuan(w)} cho gia đình nhóm ${n ? n.tenNhom : ''}?`)) return;
        try {
          const r = await API.post('/api/cambridge/lich-du-kien/gui-ngay', { classIds: [b.dataset.ldkGui], thuHai: w });
          const x = (r.nhom || [])[0] || {};
          // Bài đã thu hồi được chép lại từ mẫu hiện tại và gửi lại (đường sửa lỗi chính tả).
          const so = (x.taoMoi || 0) + (x.lamLai || 0);
          UI.toast(so ? `Đã gửi ${so} bài${x.lamLai ? ` (${x.lamLai} bài gửi lại theo mẫu đã sửa)` : ''}, báo ${x.soBeDuocBao} bé`
            : (x.thieu || []).length ? 'Chưa có mẫu nào để gửi thêm — xem dòng "Thiếu mẫu"' : 'Tuần này đã gửi đủ từ trước',
          so ? 'success' : '');
          this.veLichDuKien(root);
        } catch (err) { UI.toast(err.message, 'error'); }
      };
    }
  },

  moHenGio(root, classIds) {
    const d = this._lich || {};
    const w = this._ldk.tuan;
    const nhom = (d.nhom || []).filter(n => classIds.includes(n.classId));
    const o = nhom.length === 1 ? (nhom[0].tuan || []).find(x => x.thuHai === w) : null;
    const macDinh = o && o.guiLuc ? this.gioVN(o.guiLuc) : '';
    UI.modal(`
      <div class="muted small mb-8">${UI.esc(`Tuần ${this.nhanTuan(w)} · ${nhom.map(n => n.tenNhom).join(', ')}`)}</div>
      <div class="field"><label>Gửi lúc</label><input type="datetime-local" id="ldk-gio" value="${UI.esc(o && o.trangThai === 'hen' ? macDinh : '')}">
        <div class="hint">Để trống thì gửi theo giờ tự gửi chung (${UI.esc(d.caiDat ? d.caiDat.nhan : '')}).</div></div>
      <label class="small mb-8" style="display:flex;gap:8px;align-items:center;cursor:pointer">
        <input type="checkbox" id="ldk-bo-qua" ${o && o.trangThai === 'bo-qua' ? 'checked' : ''}> Không gửi tuần này
      </label>
      <button class="btn primary block" id="ldk-luu-hen">${UI.icon('check', 18)} Lưu</button>
    `, 'Đặt giờ gửi');
    document.getElementById('ldk-luu-hen').onclick = async () => {
      try {
        const r = await API.put('/api/cambridge/lich-du-kien/hen', {
          classIds, thuHai: w,
          henLuc: document.getElementById('ldk-gio').value || null,
          boQua: document.getElementById('ldk-bo-qua').checked,
        });
        UI.toast((r.daGuiTruoc || []).length
          ? `Đã lưu. ${r.daGuiTruoc.join(', ')} đã gửi tuần này nên giữ nguyên.` : 'Đã lưu giờ gửi', 'success');
        UI.closeModal();
        this.veLichDuKien(root);
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  async moCaiDatLich(root) {
    let cd = null;
    try { cd = await API.get('/api/cambridge/lich-du-kien/cai-dat'); }
    catch (err) { UI.toast(err.message, 'error'); return; }
    UI.modal(`
      <label class="small mb-8" style="display:flex;gap:8px;align-items:center;cursor:pointer">
        <input type="checkbox" id="ldk-tu-dong" ${cd.tuDong ? 'checked' : ''}> Tự gửi tuần sau cho mọi nhóm chưa đặt giờ riêng
      </label>
      <div class="grid-2">
        <div class="field"><label>Ngày</label>
          <select id="ldk-thu">${(cd.cacThu || []).map(t => `<option value="${t.ma}" ${t.ma === cd.thu ? 'selected' : ''}>${UI.esc(t.ten)}</option>`).join('')}</select></div>
        <div class="field"><label>Giờ</label><input type="time" id="ldk-gio-chung" value="${UI.esc(cd.gio)}"></div>
      </div>
      <div class="hint mb-8">Ngày ở đây là ngày của tuần TRƯỚC tuần được gửi — mặc định 17:30 thứ Sáu.</div>
      <button class="btn primary block" id="ldk-luu-cai-dat">${UI.icon('check', 18)} Lưu</button>
    `, 'Giờ tự gửi Letter / Weekly Plan');
    document.getElementById('ldk-luu-cai-dat').onclick = async () => {
      try {
        await API.put('/api/cambridge/lich-du-kien/cai-dat', {
          tuDong: document.getElementById('ldk-tu-dong').checked,
          thu: Number(document.getElementById('ldk-thu').value),
          gio: document.getElementById('ldk-gio-chung').value,
        });
        UI.toast('Đã lưu giờ tự gửi', 'success');
        UI.closeModal();
        this.veLichDuKien(root);
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },
};
