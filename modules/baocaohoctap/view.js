// BÁO CÁO HỌC TẬP — màn hình.
//
// BA NGƯỜI NHÌN MÀN NÀY VÀ HỌ CẦN BA THỨ KHÁC NHAU
//
//   • Gia đình mở ra để ĐỌC về con. Không có ô nhập nào, không có chữ "nháp",
//     không thấy bản cô đang soạn dở.
//   • Cô mở ra để SOẠN. Đo bằng số lần gõ: một nhóm 20 bé nhân vài chục dòng
//     tiêu chí là con số làm người ta bỏ cuộc, nên có nút mời sẵn chữ từ Kế
//     hoạch của bé, và mỗi mức chỉ một lần chạm.
//   • Nhà trường mở ra để SỬA MẪU, mỗi năm học một lần.
//
// QUY TẮC 2 Ở MÀN NÀY
//
// Không ô nào màu đỏ. "Chưa quan sát thấy" và "Chưa dạy" là hai lựa chọn xám
// bình thường nằm cùng hàng với ba lựa chọn kia, không phải một khoảng trống
// nhấp nháy chờ lấp. Dòng chưa điền thì để trắng và không đếm ra thành một
// con số thiếu hụt nào.
//
// ĐỢT 2 (phản hồi nhà trường 07/09)
//
//   • Mở báo cáo THÁNG là máy điền sẵn ô còn trống từ Kế hoạch của bé — cô
//     đọc lại, sửa, rồi mới gửi. Máy chủ làm việc điền; màn này chỉ báo cho
//     cô biết ô nào vừa được điền.
//   • Nút gửi của cô nay là "Gửi quản lý duyệt". Quản lý cơ sở duyệt và chọn
//     ngày công bố; gia đình chỉ thấy khi tới ngày ấy.
//   • Ô cô A đã ghi thì cô B thấy khoá; quản lý cơ sở có nút mở khoá.
App.views.baocaohoctap = {
  _tab: 'so',
  _classId: null,
  _tuNgay: null,
  _denNgay: null,
  _loai: 'thang',
  _loaiList: [],
  _mauId: '',         // mẫu đang chọn ở Sổ của nhóm (Đ270)
  _banId: null,
  _ban: null,
  _mau: [],
  _mucList: [],
  _goiY: null,
  _bm: null,          // mẫu đang soạn ở thẻ Mẫu báo cáo (Đ266)
  _kieuCau: [],
  _luaChonGoiY: [],
  _goc: [],
  _mon: [],           // môn con của góc Ngôn ngữ (Đ281): [{ ma, ten, goc }]
  _camKieu: 'block',  // sổ Cambridge (Đ281): 'block' | 'ky' (bản theo kỳ ngày trước đây)
  _soBlock: null,
  _oVietCuoi: null,   // ô viết cô bấm vào gần nhất ở màn soạn — nơi nhận chữ mời

  // Không cái nào đỏ — cùng luật với Hành trình học tập và Kế hoạch của bé.
  MAU_MUC: {
    'chua-day': 'gray',
    'chua-quan-sat-thay': 'gray',
    'dang-hinh-thanh': 'blue',
    'da-vung': 'green',
    'vuot-troi': 'green',
  },

  laGiaDinh() { return (App.state.user || {}).role === 'parent'; },
  laQuanTri() { return (App.state.user || {}).role === 'admin'; },
  toiLa() { return (App.state.user || {}).id; },

  // Một bản đang ở bước nào — nhãn và màu. Không cái nào đỏ, không cái nào
  // cam: đây là trạng thái giấy tờ của người lớn, không phải về đứa trẻ.
  nhanBuoc(buoc, ngayCongBo) {
    switch (buoc) {
      case 'cho-duyet': return ['Chờ quản lý duyệt', 'blue'];
      case 'cho-ngay': return [`Đã duyệt · gửi gia đình ${ngayCongBo ? UI.fmtDateShort(ngayCongBo) : ''}`.trim(), 'green'];
      case 'da-cong-bo': return ['Gia đình đã nhận', 'green'];
      case 'tra-lai': return ['Quản lý trả lại', 'blue'];
      default: return ['Cô đang soạn', 'gray'];
    }
  },

  // Kỳ mặc định: tháng đang chạy, từ ngày 1 tới hôm nay.
  kyMacDinh() {
    const t = UI.todayStr();
    return { tu: `${t.slice(0, 7)}-01`, den: t };
  },

  // "11/2026" từ "2026-11" (Đ261e: không in tháng dạng máy).
  thangSo(thang) {
    const [n, t] = String(thang || '').split('-');
    return t ? `${Number(t)}/${n}` : String(thang || '');
  },

  // Ô chọn loại báo cáo — danh sách loại do máy chủ trả (Đ270: tháng, định kỳ,
  // Cambridge, thể chất), không kể lại ở đây.
  oLoai(chon) {
    return this._loaiList.map(l => `<option value="${UI.esc(l.ma)}" ${l.ma === chon ? 'selected' : ''}>${UI.esc(l.ten)}</option>`).join('');
  },

  tenMuc(ma) {
    const m = (this._mucList || []).find(x => x.ma === ma);
    return m ? m.ten : '';
  },
  chuCai(ma) {
    const m = (this._mucList || []).find(x => x.ma === ma);
    return m ? m.chuCai : '';
  },
  // "Chữ — diễn giải" của một mức, hiện cho cô ngay dưới hàng nút (Đ271).
  moTaMuc(ma) {
    const m = (this._mucList || []).find(x => x.ma === ma);
    return m ? [m.ten, m.dienGiai].filter(Boolean).join(' — ') : '';
  },
  // Mức đang dùng (Đ271): mức nhà trường đã ẩn chỉ còn ở ô đang mang sẵn nó.
  mucDangDung() {
    return (this._mucList || []).filter(m => !m.an);
  },

  async render(root, params = []) {
    // '#/baocaohoctap/be/<mã bé>' (Đ262b) là địa chỉ của tin "báo cáo học tập
    // của … đã có": màn của gia đình đọc theo bé đang chọn, nên nhà hai con
    // phải được đưa tới báo cáo của đúng bé ấy (và về danh sách, không giữ
    // bản đang mở của bé kia). Mã không phải con của tài khoản thì bỏ qua.
    if (this.laGiaDinh() && params[0] === 'be') {
      if ((App.state.students || []).some(s => s.id === params[1])) {
        App.state.currentStudentId = params[1];
        this._banId = null;
      }
      history.replaceState(null, '', '#/baocaohoctap');
    }
    const ky = this.kyMacDinh();
    this._tuNgay = this._tuNgay || ky.tu;
    this._denNgay = this._denNgay || ky.den;

    // Gia đình cũng cần bảng năm mức: thiếu nó thì ô mức của báo cáo định kỳ
    // chỉ còn màu, không còn chữ (lỗi R3-1, đợt 26/11).
    if (this.laGiaDinh()) {
      const m = await API.get('/api/baocaohoctap/mau');
      this._mucList = m.muc || [];
      return this.veGiaDinh(root);
    }

    // TẮT MỘT MẪU KHÔNG ĐƯỢC LÀ CỬA MỘT CHIỀU.
    //
    // Màn "Mẫu báo cáo" có sẵn nút tắt và có sẵn nhãn "Đang tắt" — nhưng danh
    // sách lại lấy từ đường mặc định, mà đường ấy chỉ trả mẫu `active = 1`.
    // Nên vừa bấm tắt xong là mẫu biến mất khỏi màn hình, không còn chỗ nào
    // bấm để bật lại: nhà trường phải gõ tay vào cơ sở dữ liệu, hoặc tạo mẫu
    // mới rồi soạn lại từ đầu.
    //
    // Quản trị xin CẢ mẫu đang tắt (`tatCa=1`) để còn bật lại được. Cô thì
    // không — chỗ cô chọn mẫu lọc lại `m.active` ở dưới, để mẫu nhà trường đã
    // ngưng dùng không quay về danh sách soạn.
    const d = await API.get(`/api/baocaohoctap/mau${this.laQuanTri() ? '?tatCa=1' : ''}`);
    this._mau = d.mau || [];
    this._loaiList = d.loai || [];
    this._mucList = d.muc || [];
    this._kieuCau = d.kieuCau || [];
    this._luaChonGoiY = d.luaChonGoiY || [];
    this._goc = d.goc || [];
    this._mon = d.mon || [];

    root.innerHTML = `
      ${UI.pageHeader('Báo cáo học tập')}
      <div class="seg" id="bc-tabs">
        <button class="${this._tab === 'so' ? 'active' : ''}" data-tab="so">Sổ của nhóm</button>
        ${this.laQuanTri() ? `<button class="${this._tab === 'duyet' ? 'active' : ''}" data-tab="duyet">Chờ duyệt</button>` : ''}
        ${this.laQuanTri() ? `<button class="${this._tab === 'mau' ? 'active' : ''}" data-tab="mau">Mẫu báo cáo</button>` : ''}
      </div>
      <div id="bc-than"></div>`;

    for (const b of document.getElementById('bc-tabs').querySelectorAll('button')) {
      b.onclick = () => { this._tab = b.dataset.tab; this._banId = null; this._bm = null; App.route(); };
    }
    const than = document.getElementById('bc-than');
    if (this._tab === 'mau') return this._bm ? this.veSuaMau(than) : this.veMau(than);
    if (this._banId) return this.veSoan(than);
    if (this._tab === 'duyet' && this.laQuanTri()) return this.veChoDuyet(than);
    return this.veSo(than);
  },

  // ==================== Chờ duyệt (quản lý cơ sở) ====================
  async veChoDuyet(than) {
    const d = await API.get('/api/baocaohoctap/cho-duyet');
    const ds = d.danhSach || [];
    than.innerHTML = `
      <div class="card">
        <div class="muted small" style="line-height:1.7">
          Bản cô đã gửi, chờ quản lý đọc. Mở từng bản để đọc rồi <b>Duyệt</b> (chọn ngày gia đình
          nhận được) hoặc <b>Trả lại</b> kèm một dòng vì sao.
        </div>
      </div>
      ${ds.length ? ds.map(x => `
        <div class="card tap" data-mo="${UI.esc(x.banId)}">
          <div class="row-between">
            <div>
              <div style="font-weight:600">${UI.esc(x.hoTen)}</div>
              <div class="muted small">${UI.esc(x.mauTen)} · ${x.nhomLop ? `Nhóm ${UI.esc(x.nhomLop)} · ` : ''}${UI.esc(UI.fmtDateShort(x.tuNgay))} – ${UI.esc(UI.fmtDateShort(x.denNgay))}</div>
              <div class="muted small">${UI.esc(x.nguoiGuiTen || 'Cô')} gửi ${UI.esc(UI.timeAgo(x.guiLuc))}</div>
            </div>
            ${UI.icon('chevron', 18)}
          </div>
        </div>`).join('')
      : UI.emptyState('📘', 'Không có bản nào đang chờ duyệt.')}`;
    for (const c of than.querySelectorAll('[data-mo]')) {
      c.onclick = () => { this._banId = c.dataset.mo; App.route(); };
    }
  },

  // ==================== Màn của gia đình ====================
  async veGiaDinh(root) {
    const sid = App.state.currentStudentId || ((App.state.students || [])[0] || {}).id;
    if (!sid) {
      root.innerHTML = UI.pageHeader('Báo cáo học tập')
        + UI.emptyState('📘', 'Chưa có bé nào trong tài khoản này.');
      return;
    }
    if (this._banId) return this.veDoc(root);

    const d = await API.get(`/api/baocaohoctap/cua-be?studentId=${encodeURIComponent(sid)}`);
    root.innerHTML = `
      ${UI.pageHeader('Báo cáo học tập')}
      ${UI.thanhChonBeTheoCap()}
      ${(d.ban || []).length ? (d.ban || []).map(b => `
        <div class="card tap" data-mo="${UI.esc(b.id)}">
          <div class="card-title">${UI.esc(b.mauTen || 'Báo cáo')}</div>
          <div class="muted small">${UI.esc(UI.fmtDate(b.tuNgay))} – ${UI.esc(UI.fmtDate(b.denNgay))}</div>
        </div>`).join('')
      : UI.emptyState('📘', 'Cô chưa gửi báo cáo nào. Khi có, báo cáo sẽ hiện ở đây.')}`;

    for (const c of root.querySelectorAll('[data-mo]')) {
      c.onclick = () => { this._banId = c.dataset.mo; App.route(); };
    }
  },

  // ==================== Đọc một bản ====================
  async veDoc(root) {
    const d = await API.get(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}`);
    const b = d.ban;
    root.innerHTML = `
      ${UI.pageHeader(b.mau ? b.mau.ten : 'Báo cáo học tập')}
      ${this.theHoSo(b)}
      ${this.theCamMuc(b)}
      ${this.theNoiDung(b)}
      ${this.theTongHop(b)}
      <button class="btn outline block mt-14" id="bc-ve-ds">Xem báo cáo khác</button>`;
    document.getElementById('bc-ve-ds').onclick = () => { this._banId = null; App.route(); };
  },

  theHoSo(b) {
    return `
      <div class="card">
        <div class="card-title">${UI.esc(b.hoTen)}</div>
        <div class="muted small" style="line-height:1.7">
          ${b.nhomLop ? `Nhóm ${UI.esc(b.nhomLop)}` : ''}${b.coSo ? ` · ${UI.esc(b.coSo)}` : ''}<br>
          Kỳ báo cáo: ${UI.esc(UI.fmtDate(b.tuNgay))} – ${UI.esc(UI.fmtDate(b.denNgay))}
        </div>
        ${(b.soDo || []).length ? `
          <div class="mt-12">
            <div class="small" style="font-weight:600;margin-bottom:6px">Chiều cao, cân nặng</div>
            ${(b.soDo || []).map(s => `
              <div class="row-between small" style="padding:4px 0">
                <span class="muted">${UI.esc(UI.fmtDateShort(s.ngay))}</span>
                <span>${s.chieuCao != null ? `${UI.esc(String(s.chieuCao))} cm` : '—'} · ${
                  s.canNang != null ? `${UI.esc(String(s.canNang))} kg` : '—'}</span>
              </div>`).join('')}
          </div>` : ''}
      </div>`;
  },

  theNoiDung(b) {
    const nhom = [];
    for (const d of (b.dong || [])) {
      const ten = d.nhom || '';
      if (!nhom.length || nhom[nhom.length - 1].ten !== ten) nhom.push({ ten, tenEn: d.nhomEn, dong: [] });
      nhom[nhom.length - 1].dong.push(d);
    }
    // QUY TẮC 2 — "CHƯA QUAN SÁT THẤY" KHÔNG PHẢI MỘT THẤT BẠI.
    //
    // Đây là màn hình DUY NHẤT gia đình đọc được các mức đánh giá. Hai phân hệ
    // kia đã có câu trấn an đi kèm bảng mức, riêng chỗ chữ tới tay gia đình
    // thì chưa — mà đúng chỗ ấy mới là nơi hiểu nhầm gây đau nhất: bố mẹ đọc
    // "Chưa quan sát thấy" cạnh tên con mình, không có gì giải thích, sẽ hiểu
    // thành "con làm không được".
    const coMucChua = (b.dong || []).some(d => d.muc === 'chua-quan-sat-thay' || d.muc === 'chua-day');
    const chuGiai = coMucChua ? `
      <div class="card" style="border-left:4px solid var(--info)">
        <div class="small" style="line-height:1.7">
          <b>${UI.esc(this.tenMuc('chua-quan-sat-thay'))}</b> nghĩa là trong khoảng thời gian này cô chưa có dịp
          nhìn thấy con làm điều đó ở lớp — không phải con làm không được. Mỗi bé đi
          theo nhịp riêng, và có những việc bé chỉ làm ở nhà.
          <b>${UI.esc(this.tenMuc('chua-day'))}</b> nghĩa là nội dung đó chưa tới lượt trong chương trình.
        </div>
      </div>` : '';

    // THANG MỨC ĐỘ CỦA BẢN NÀY (Đ271): ký tự, chữ và diễn giải của những mức
    // cô đã chọn — gia đình không phải đoán "HT" hay "S" nghĩa là gì.
    const daDung = [...new Set((b.dong || []).filter(d => d.kieu === 'muc' && d.muc).map(d => d.muc))];
    const thang = (this._mucList || []).filter(m => daDung.includes(m.ma) && m.dienGiai);
    const chuThang = thang.length ? `
      <div class="card bc-thang-muc">
        <div class="small" style="font-weight:600;margin-bottom:6px">Thang mức độ</div>
        ${thang.map(m => `<div class="small" style="line-height:1.7"><b>${UI.esc(m.chuCai ? `${m.chuCai} · ${m.ten}` : m.ten)}</b> — ${UI.esc(m.dienGiai)}</div>`).join('')}
      </div>` : '';

    return chuGiai + chuThang + nhom.map(g => {
      // Bỏ hẳn nhóm nào cô chưa ghi gì. Hiện một mục lớn rỗng ra trước mắt
      // gia đình là biến chỗ chưa tới lượt thành một khoảng trống cần lấp.
      const co = g.dong.filter(d => d.chu || d.muc);
      if (!co.length) return '';
      return `
        <div class="card">
          ${g.ten ? `<div class="card-title">${UI.esc(g.ten)}</div>` : ''}
          ${g.tenEn ? `<div class="muted small" style="margin-top:-4px;margin-bottom:8px">${UI.esc(g.tenEn)}</div>` : ''}
          ${co.map(d => `
            <div style="padding:8px 0;border-top:1px solid var(--line)">
              <div class="small" style="font-weight:600">${UI.esc(d.tieuDe)}</div>
              ${d.tieuDeEn ? `<div class="muted small">${UI.esc(d.tieuDeEn)}</div>` : ''}
              ${d.kieu === 'muc'
                ? `<div class="mt-8">${UI.badge(`${this.tenMuc(d.muc)}${this.chuCai(d.muc) ? ` (${this.chuCai(d.muc)})` : ''}`, this.MAU_MUC[d.muc] || 'gray')}</div>`
                // Ô "Lựa chọn": nhãn TRUNG TÍNH, cùng một màu cho mọi lựa chọn.
                : (d.kieu === 'chon'
                  ? `<div class="mt-8 bc-da-chon">${UI.badge(d.chu, 'gray')}</div>`
                  : `<div class="mt-8" style="white-space:pre-wrap;line-height:1.7">${UI.esc(d.chu)}</div>`)}
            </div>`).join('')}
        </div>`;
    }).join('');
  },

  // MỤC TIÊU CAMBRIDGE CỦA BLOCK (Đ281): câu mục tiêu theo môn → nhóm → mảng,
  // ký tự mức cô ghi ở Nhìn lại cuối block, và chú giải bốn mức. Nhãn mức một
  // màu trung tính; mục chưa có mức thì để trống, không gì hiện như thiếu.
  theCamMuc(b, soan = false) {
    const cm = b.camMuc;
    if (!cm) return '';
    return `
      <div class="card bc-cam-muc">
        <div class="card-title">Mục tiêu Cambridge${b.block ? ` · Block ${UI.esc(String(b.block.soBlock))}` : ''}</div>
        ${soan ? `<div class="muted small" style="line-height:1.6">
            Mức lấy từ Nhìn lại cuối block ở Kế hoạch của bé. Cô đổi mức ở đó rồi bấm "Lấy lại mức"; lúc gửi, bản tự lấy mức mới nhất một lần cuối.
          </div>
          ${b.daGui ? '' : `<button class="btn sm outline mt-8" id="bc-lam-moi-cam">Lấy lại mức từ Kế hoạch của bé</button>`}` : ''}
        ${(cm.mon || []).map(m => `
          <div class="mt-12">
            <div style="font-weight:600">${UI.esc(m.ten)}</div>
            ${m.nhom.map(n => `
              ${n.ten ? `<div class="small mt-8" style="font-weight:600">${UI.esc(n.ten)}</div>` : ''}
              ${n.mang.map(g => `
                ${g.ten ? `<div class="muted small mt-8">${UI.esc(g.ten)}</div>` : ''}
                ${g.muc.map(x => `
                  <div class="row-between small" style="padding:4px 0;gap:10px;align-items:flex-start">
                    <span style="line-height:1.6">${UI.esc(x.cau)}</span>
                    ${x.chuCai ? UI.badge(x.chuCai, 'gray') : (x.ten ? `<span class="muted small">${UI.esc(x.ten)}</span>` : '')}
                  </div>`).join('')}`).join('')}`).join('')}
          </div>`).join('')}
        ${(cm.chuGiai || []).length ? `
          <div class="mt-12 small" style="line-height:1.7">
            <div style="font-weight:600">Chữ quy ước</div>
            ${cm.chuGiai.map(x => `<div><b>${UI.esc(x.chuCai)}</b> · ${UI.esc(x.ten)}${x.dienGiai ? ` — ${UI.esc(x.dienGiai)}` : ''}</div>`).join('')}
          </div>` : ''}
      </div>`;
  },

  theTongHop(b) {
    if (!b.tongHop && !b.oLopLamGi && !b.oNhaChoiGi) return '';
    return `
      <div class="card">
        <div class="card-title">Cô kể thêm</div>
        ${b.tongHop ? `<div style="white-space:pre-wrap;line-height:1.7">${UI.esc(b.tongHop)}</div>` : ''}
        ${b.oLopLamGi ? `<div class="mt-12"><div class="small" style="font-weight:600">Ở lớp cô sẽ làm tiếp</div>
          <div class="small" style="white-space:pre-wrap;line-height:1.7">${UI.esc(b.oLopLamGi)}</div></div>` : ''}
        ${b.oNhaChoiGi ? `<div class="mt-12"><div class="small" style="font-weight:600">Ở nhà gia đình chơi cùng con</div>
          <div class="small" style="white-space:pre-wrap;line-height:1.7">${UI.esc(b.oNhaChoiGi)}</div></div>` : ''}
      </div>`;
  },

  // ==================== Sổ của nhóm ====================
  async veSo(than) {
    // NHÓM CỦA CHÍNH CÔ, KHÔNG PHẢI NHÓM ĐẦU DANH SÁCH CỦA CẢ TRƯỜNG.
    //
    // `App.state.classes` là danh sách nhóm của CẢ TRƯỜNG — nó có ở đây để
    // dựng ô chọn cho văn phòng. Lấy `classes[0]` làm nhóm mặc định thì cô nào
    // không phụ trách nhóm đứng đầu danh sách sẽ mở màn này ra là gặp thẳng
    // màn "Có lỗi xảy ra" (máy chủ trả 403, hoàn toàn đúng).
    //
    // Trên bàn thử: cô nhóm Nhà trẻ 1 bấm vào Báo cáo học tập là hỏng ngay,
    // trong khi cô nhóm Chồi 2 thì không — vì Chồi 2 tình cờ đứng đầu danh
    // sách. Đây là kiểu lỗi chỉ lộ ra khi thử bằng tài khoản THỨ HAI.
    //
    // `App.nhomCuaCo()` trả về nhóm cô đang phụ trách; văn phòng nhận đủ
    // danh sách như trước.
    //
    // QUẢN LÝ CƠ SỞ CHỈ THẤY NHÓM CƠ SỞ MÌNH, VÀ NHÓM ĐÃ NHỚ PHẢI CÒN THUỘC TÀI
    // KHOẢN ĐANG ĐĂNG NHẬP (video trường 02/12). `App.nhomCuaCo()` của quản trị là
    // cả trường, nên quản lý cơ sở 1 thấy Mầm 1 (cơ sở 2), bấm vào là 403. Và
    // `_classId` sống qua lần đăng xuất / đăng nhập trên cùng trang: nhóm của
    // tài khoản trước còn nằm đó, mở màn là kẹt "Có lỗi xảy ra" mãi.
    const u = App.state.user || {};
    const cls = (u.role === 'admin' && u.coSo)
      ? App.nhomCuaCo().filter(c => c.campusId === u.coSo)
      : App.nhomCuaCo();
    if (this._classId && !cls.some(c => c.id === this._classId)) this._classId = '';
    this._classId = this._classId || (cls[0] || {}).id || '';
    if (!this._classId) {
      than.innerHTML = UI.emptyState('📘', 'Cô chưa phụ trách nhóm nào nên chưa soạn báo cáo được.');
      return;
    }
    // Gửi kèm LOẠI báo cáo đang xem: máy chủ tra "bé này đã có bản CHƯA" theo
    // đúng loại ấy, chứ không phải theo bất kỳ bản nào trong kỳ.
    const q = `?classId=${encodeURIComponent(this._classId)}&tuNgay=${encodeURIComponent(this._tuNgay)}`
      + `&denNgay=${encodeURIComponent(this._denNgay)}&loai=${encodeURIComponent(this._loai)}`;
    const d = await API.get(`/api/baocaohoctap/nhom${q}`);
    const ds = d.danhSach || [];

    // CHỌN LOẠI → MẪU → BÉ (phiếu thử 02/12). Bản trước tự chọn MỘT mẫu theo
    // tuổi từng bé, nên một lứa tuổi có nhiều mẫu thì chỉ mẫu đầu hiện ra.
    // Nay cô chọn mẫu; mọi bé của nhóm hiện với trạng thái theo đúng mẫu ấy.
    //
    // `m.active !== false`: quản trị xin cả mẫu đang tắt để bật lại được, nên
    // chỗ CHỌN MẪU ĐỂ SOẠN phải tự lọc ra. Với cô thì danh sách vốn đã chỉ có
    // mẫu đang bật — so sánh này không đổi gì.
    const mauHop = this._mau.filter(m => m.loai === this._loai && m.active !== false);
    this.sapMau(mauHop, ds);
    if (!mauHop.some(m => m.id === this._mauId)) this._mauId = (mauHop[0] || {}).id || '';
    const mau = mauHop.find(m => m.id === this._mauId);
    // CAMBRIDGE THEO BLOCK (Đ281): cô nước ngoài chọn block thay cho kỳ ngày.
    // Bản Cambridge soạn theo kỳ ngày trước đây vẫn mở được ở "Theo kỳ ngày".
    const camB = this._loai === 'cambridge' ? await this.taiSoBlock() : null;
    const theoBlock = !!camB && this._camKieu !== 'ky';
    than.innerHTML = `
      <div class="card">
        <div class="field"><label>Loại báo cáo</label>
          <select id="bc-loai">${this.oLoai(this._loai)}</select>
        </div>
        ${mauHop.length ? `<div class="field"><label>Mẫu báo cáo</label>
          <select id="bc-mau">${mauHop.map(m => `<option value="${UI.esc(m.id)}" ${m.id === this._mauId ? 'selected' : ''}>${
            UI.esc(m.ten)} (${UI.esc(String(m.tuThang))}–${UI.esc(String(m.denThang))} tháng)</option>`).join('')}</select>
        </div>` : ''}
        ${cls.length > 1 ? `<div class="field"><label>Nhóm</label>
          <select id="bc-nhom">${cls.map(c => `<option value="${UI.esc(c.id)}" ${c.id === this._classId ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}</select>
        </div>` : ''}
        ${camB ? `<div class="field"><label>Cách xem</label>
          <select id="bc-cam-kieu">
            <option value="block" ${theoBlock ? 'selected' : ''}>Theo block</option>
            <option value="ky" ${theoBlock ? '' : 'selected'}>Theo kỳ ngày (bản soạn trước đây)</option>
          </select>
        </div>` : ''}
        ${theoBlock ? (camB.cacBlock.length ? `<div class="field" style="margin:0"><label>Block</label>
          <select id="bc-block">${camB.cacBlock.map(x => `<option value="${UI.esc(String(x.soBlock))}" ${x.soBlock === camB.soBlock ? 'selected' : ''}>Block ${
            UI.esc(String(x.soBlock))}${x.tuNgay && x.denNgay ? ` (${UI.esc(UI.fmtDateShort(x.tuNgay))} – ${UI.esc(UI.fmtDateShort(x.denNgay))})` : ''}</option>`).join('')}</select>
        </div>` : '') : `<div class="grid-2">
          <div class="field" style="margin:0"><label>Từ ngày</label><input type="date" id="bc-tu" value="${UI.esc(this._tuNgay)}"></div>
          <div class="field" style="margin:0"><label>Đến ngày</label><input type="date" id="bc-den" value="${UI.esc(this._denNgay)}"></div>
        </div>`}
      </div>

      ${!mau ? `<div class="card"><div class="muted small" style="line-height:1.7">
        Chưa có mẫu nào cho loại báo cáo này. ${this.laQuanTri()
          ? 'Sang thẻ <b>Mẫu báo cáo</b> để tạo mẫu.'
          : 'Nhờ nhà trường tạo mẫu ở phần Quản trị giúp cô nhé.'}
      </div></div>` : ''}
      ${mau && d.soanDuoc === false ? `<div class="card"><div class="muted small" style="line-height:1.7">
        Loại báo cáo này do cô của chương trình khác trong nhóm soạn. Cô vẫn mở đọc được bản đã có.
      </div></div>` : ''}
      ${theoBlock ? this.veDsBlock(camB, mau) : ds.map(x => this.theBe(x, mau, mauHop, d.soanDuoc !== false)).join('')}`;

    document.getElementById('bc-loai').onchange = (e) => { this._loai = e.target.value; this._mauId = ''; App.route(); };
    const oMau = document.getElementById('bc-mau');
    if (oMau) oMau.onchange = (e) => { this._mauId = e.target.value; App.route(); };
    const sel = document.getElementById('bc-nhom');
    if (sel) sel.onchange = (e) => { this._classId = e.target.value; App.route(); };
    const oTu = document.getElementById('bc-tu');
    if (oTu) oTu.onchange = (e) => { this._tuNgay = e.target.value; App.route(); };
    const oDen = document.getElementById('bc-den');
    if (oDen) oDen.onchange = (e) => { this._denNgay = e.target.value; App.route(); };
    const oKieu = document.getElementById('bc-cam-kieu');
    if (oKieu) oKieu.onchange = (e) => { this._camKieu = e.target.value; App.route(); };
    const oBlock = document.getElementById('bc-block');
    if (oBlock) oBlock.onchange = (e) => { this._soBlock = Number(e.target.value); App.route(); };
    for (const b of than.querySelectorAll('[data-tao-block]')) {
      b.onclick = () => this.moBanBlock(b.dataset.be, b.dataset.mau, b.dataset.taoBlock);
    }

    for (const b of than.querySelectorAll('[data-mo]')) {
      b.onclick = () => { this._banId = b.dataset.mo; App.route(); };
    }
    for (const b of than.querySelectorAll('[data-tao]')) {
      b.onclick = () => this.moBan(b.dataset.tao, b.dataset.mau);
    }
  },

  async taiSoBlock() {
    const q = `?classId=${encodeURIComponent(this._classId)}${this._soBlock ? `&soBlock=${encodeURIComponent(this._soBlock)}` : ''}`;
    try { return await API.get(`/api/baocaohoctap/cambridge/nhom${q}`); } catch (_) { return null; }
  },

  // Danh sách bé của sổ Cambridge theo block. Bản soạn theo kỳ ngày không hiện
  // ở đây — chúng ở "Theo kỳ ngày".
  veDsBlock(c, mau) {
    const loi = !c.bat
      ? 'Phần Kế hoạch của bé đang tắt nên chưa soạn được báo cáo theo block mới. Bản đã có vẫn mở được.'
      : (!c.cacBlock.length ? 'Nhóm chưa có kế hoạch Cambridge theo block nào. Cô lập kế hoạch block ở Kế hoạch của bé trước nhé.' : '');
    const the = (chu) => `<div class="card"><div class="muted small" style="line-height:1.7">${UI.esc(chu)}</div></div>`;
    return `
      ${loi ? the(loi) : ''}
      ${c.soBlock ? c.danhSach.map(x => this.theBeBlock(x, mau, c.bat && c.soanDuoc !== false, c.soBlock)).join('') : ''}`;
  },

  theBeBlock(x, mau, soanDuoc, soBlock) {
    const b = mau ? (x.cacBan || []).find(c => c.mauId === mau.id || c.mauMoiNhat === mau.id) || null : null;
    const khac = (x.cacBan || []).filter(c => c !== b);
    const k = x.keBlock;
    const ghiChu = b ? '' : (!k ? `Chưa có kế hoạch Block ${soBlock}.` : (k.moDuoc ? '' : `Kế hoạch Block ${soBlock} chưa được duyệt.`));
    return `
      <div class="card" data-be="${UI.esc(x.studentId)}">
        <div class="row-between">
          <div>
            <div style="font-weight:600">${UI.esc(x.hoTen)}</div>
            ${x.thangTuoi != null ? `<div class="muted small">${UI.esc(`${x.thangTuoi} tháng`)}</div>` : ''}
          </div>
          ${b ? UI.badge(...this.nhanBuoc(b.buoc, b.ngayCongBo)) : ''}
        </div>
        ${b && b.buoc === 'tra-lai' && b.yKien ? `<div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px">Quản lý trả lại: ${UI.esc(b.yKien)}</div>` : ''}
        ${ghiChu ? `<div class="muted small mt-8">${UI.esc(ghiChu)}</div>` : ''}
        ${b
          ? `<button class="btn outline block mt-8" data-mo="${UI.esc(b.banId)}">${UI.icon('edit', 16)} Mở báo cáo</button>`
          : (mau && soanDuoc && k && k.moDuoc ? `<button class="btn outline block mt-8" data-tao-block="${UI.esc(k.id)}" data-be="${UI.esc(x.studentId)}" data-mau="${UI.esc(mau.id)}">
               ${UI.icon('plus', 16)} Soạn báo cáo Block ${UI.esc(String(soBlock))}
             </button>` : '')}
        ${khac.map(c => `<button class="btn sm outline block mt-8" data-mo="${UI.esc(c.banId)}">Mở ${UI.esc(c.mauTen || 'báo cáo')}</button>`).join('')}
      </div>`;
  },

  trongTuoi(x, m) { return x.thangTuoi != null && x.thangTuoi >= m.tuThang && x.thangTuoi < m.denThang; },

  // Mẫu hợp tuổi nhiều bé của nhóm nhất đứng trước; còn lại giữ thứ tự máy chủ
  // trả (loại, tuổi, tên). Không ẩn mẫu nào. Sắp tại chỗ.
  sapMau(mau, ds) {
    const so = new Map(mau.map(m => [m.id, ds.filter(x => this.trongTuoi(x, m)).length]));
    return mau.sort((a, b) => so.get(b.id) - so.get(a.id));
  },

  // Một bé theo mẫu đang chọn. Bản viết theo bản cũ của mẫu (Đ266 lưu thành
  // bản mới) vẫn là bản của mẫu này — máy chủ kèm `mauMoiNhat`.
  //
  // Bản của một mẫu nhà trường ĐÃ TẮT không thuộc mẫu nào trong ô chọn — vẫn
  // phải mở được (trước 02/12 sổ tra theo loại nên luôn thấy), nên hiện thêm
  // một nút mở kèm tên mẫu. Loại chưa có mẫu nào đang dùng (`mau` rỗng): chỉ
  // tên bé và các nút mở ấy, không nút Soạn.
  theBe(x, mau, mauHop, soanDuoc = true) {
    const cua = (c, m) => c.mauId === m.id || c.mauMoiNhat === m.id;
    const b = mau ? (x.cacBan || []).find(c => cua(c, mau)) || null : null;
    const lac = (x.cacBan || []).filter(c => !mauHop.some(m => cua(c, m)));
    const tuoi = x.thangTuoi == null ? '' : `${x.thangTuoi} tháng`;
    // Bé ngoài khoảng tuổi của mẫu vẫn soạn được: một dòng nhỏ, màu trung tính.
    const ngoaiTuoi = !!mau && x.thangTuoi != null && !this.trongTuoi(x, mau);
    return `
      <div class="card" data-be="${UI.esc(x.studentId)}">
        <div class="row-between">
          <div>
            <div style="font-weight:600">${UI.esc(x.hoTen)}</div>
            ${tuoi ? `<div class="muted small">${UI.esc(tuoi)}${ngoaiTuoi ? ' · ngoài độ tuổi của mẫu' : ''}</div>` : ''}
          </div>
          ${b ? UI.badge(...this.nhanBuoc(b.buoc, b.ngayCongBo)) : (mau && soanDuoc ? UI.badge('Chưa soạn', 'gray') : '')}
        </div>
        ${b && b.buoc === 'tra-lai' && b.yKien ? `<div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px">Quản lý trả lại: ${UI.esc(b.yKien)}</div>` : ''}
        ${b
          ? `<button class="btn outline block mt-8" data-mo="${UI.esc(b.banId)}">${UI.icon('edit', 16)} Mở báo cáo</button>`
          : (mau && soanDuoc ? `<button class="btn outline block mt-8" data-tao="${UI.esc(x.studentId)}" data-mau="${UI.esc(mau.id)}">
               ${UI.icon('plus', 16)} Soạn
             </button>` : '')}
        ${lac.map(c => `<button class="btn sm outline block mt-8" data-mo="${UI.esc(c.banId)}">Mở ${UI.esc(c.mauTen || 'báo cáo')} (mẫu đã tắt)</button>`).join('')}
      </div>`;
  },

  async moBan(studentId, mauId) {
    try {
      const r = await API.post('/api/baocaohoctap/ban', {
        studentId, mauId, tuNgay: this._tuNgay, denNgay: this._denNgay,
      });
      this._banId = r.ban.id;
      if ((r.daDienSan || []).length) {
        UI.toast(`Đã điền sẵn ${r.daDienSan.length} ô từ Kế hoạch của bé — cô đọc lại và sửa nhé`, 'success');
      }
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa mở được báo cáo', 'error'); }
  },

  async moBanBlock(studentId, mauId, keBlockId) {
    try {
      const r = await API.post('/api/baocaohoctap/ban', { studentId, mauId, keBlockId });
      this._banId = r.ban.id;
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa mở được báo cáo', 'error'); }
  },

  // ==================== Màn soạn của cô ====================
  async veSoan(than) {
    const d = await API.get(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}`);
    const b = d.ban;
    this._ban = b;

    const nhom = [];
    for (const x of (b.dong || [])) {
      const ten = x.nhom || '';
      if (!nhom.length || nhom[nhom.length - 1].ten !== ten) nhom.push({ ten, tenEn: x.nhomEn, dong: [] });
      nhom[nhom.length - 1].dong.push(x);
    }

    than.innerHTML = `
      <div class="card">
        <div class="row-between">
          <div>
            <div style="font-weight:600">${UI.esc(b.hoTen)}</div>
            <div class="muted small">${UI.esc(b.mau ? b.mau.ten : '')} · ${UI.esc(UI.fmtDate(b.tuNgay))} – ${UI.esc(UI.fmtDate(b.denNgay))}</div>
          </div>
          ${UI.badge(...this.nhanBuoc(b.buoc, b.duyet && b.duyet.ngayCongBo))}
        </div>
        ${b.buoc === 'tra-lai' && b.duyet && b.duyet.yKien ? `
          <div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px">
            ${UI.esc(b.duyet.nguoiDuyetTen || 'Quản lý')} trả lại: ${UI.esc(b.duyet.yKien)}
          </div>` : ''}
        <button class="btn outline block mt-8" id="bc-quay">Quay lại</button>
        ${b.daGui || b.block ? '' : `<button class="btn outline block mt-8" id="bc-moi">${UI.icon('plan', 16)} Mời chữ từ Kế hoạch của bé</button>`}
        <div class="muted small mt-8" style="line-height:1.6">
          ${b.giaDinhThay
            ? 'Gia đình đang đọc bản này. Cần sửa thì thu về nháp trước.'
            : (b.daGui
              ? 'Bản đã gửi, đang khoá. Gia đình chỉ nhận khi quản lý duyệt và tới ngày công bố.'
              : 'Nháp này gia đình chưa nhìn thấy. Ô có sẵn chữ từ Kế hoạch của bé thì cô đọc lại và sửa; xong bấm gửi quản lý duyệt ở cuối trang.')}
        </div>
      </div>

      <div id="bc-goi-y"></div>

      ${this.theCamMuc(b, true)}

      ${nhom.map(g => `
        <div class="card">
          ${g.ten ? `<div class="card-title">${UI.esc(g.ten)}</div>` : ''}
          ${g.tenEn ? `<div class="muted small" style="margin-top:-4px;margin-bottom:8px">${UI.esc(g.tenEn)}</div>` : ''}
          ${g.dong.map(x => {
            // KHOÁ Ô THEO CÔ: ô cô khác đã ghi thì chỉ đọc; quản lý có nút mở.
            const khoa = x.khoa && x.khoa.dangKhoa ? x.khoa : null;
            const cuaNguoiKhac = !!khoa && khoa.coGhi !== this.toiLa();
            const chiDoc = b.daGui || cuaNguoiKhac;
            return `
            <div style="padding:10px 0;border-top:1px solid var(--line)">
              <div class="small" style="font-weight:600">${UI.esc(x.tieuDe)}</div>
              ${x.tieuDeEn ? `<div class="muted small">${UI.esc(x.tieuDeEn)}</div>` : ''}
              ${x.kieu === 'muc' ? `
                <div class="seg mt-8" data-muc-cua="${UI.esc(x.id)}" ${chiDoc ? 'data-chi-doc="1"' : ''}>
                  ${this._mucList.filter(m => !m.an || x.muc === m.ma).map(m => `
                    <button class="${x.muc === m.ma ? 'active' : ''}" data-muc="${UI.esc(m.ma)}" ${chiDoc ? 'disabled' : ''}
                      title="${UI.esc(m.ten)}">${UI.esc(m.chuCai)}</button>`).join('')}
                </div>
                <div class="muted small mt-8" data-ten-muc="${UI.esc(x.id)}">${UI.esc(this.moTaMuc(x.muc))}</div>`
              : this.oNhapChu(x, chiDoc)}
              ${khoa ? `
                <div class="row-between mt-8">
                  <span class="muted small">${cuaNguoiKhac
                    ? `${UI.esc(khoa.coGhiTen || 'Cô khác')} đã ghi phần này — đang khoá`
                    : 'Cô đã ghi phần này'}</span>
                  ${cuaNguoiKhac && this.laQuanTri() && x.oId
                    ? `<button class="btn sm outline" data-mo-khoa="${UI.esc(x.oId)}">Mở khoá</button>` : ''}
                </div>` : ''}
            </div>`;
          }).join('')}
        </div>`).join('')}

      ${this.theKeThemCu(b)}

      ${b.daGui ? '' : `<button class="btn block mt-14" id="bc-luu">${UI.icon('check', 18)} Lưu nháp</button>`}
      ${this.nutCuoiTrang(b)}`;

    document.getElementById('bc-quay').onclick = () => { this._banId = null; this._goiY = null; App.route(); };
    const moi = document.getElementById('bc-moi');
    if (moi) moi.onclick = () => this.moiChu();
    const lamMoi = document.getElementById('bc-lam-moi-cam');
    if (lamMoi) lamMoi.onclick = () => this.lamMoiCam();
    const luu = document.getElementById('bc-luu');
    if (luu) luu.onclick = () => this.luu();
    const gui = document.getElementById('bc-gui');
    if (gui) gui.onclick = () => this.gui();
    const thu = document.getElementById('bc-thu');
    if (thu) thu.onclick = () => this.thuHoi();
    const duyet = document.getElementById('bc-duyet');
    if (duyet) duyet.onclick = () => this.duyet('da-duyet');
    const tra = document.getElementById('bc-tra');
    if (tra) tra.onclick = () => this.moTraLai();
    for (const nut of than.querySelectorAll('[data-mo-khoa]')) {
      nut.onclick = () => this.moKhoa(nut.dataset.moKhoa);
    }
    this._oVietCuoi = null;
    for (const t of than.querySelectorAll('textarea')) t.addEventListener('focus', () => { this._oVietCuoi = t; });

    for (const seg of than.querySelectorAll('[data-muc-cua]')) {
      if (seg.dataset.chiDoc) continue;
      for (const nut of seg.querySelectorAll('button')) {
        nut.onclick = () => {
          for (const k of seg.querySelectorAll('button')) k.classList.remove('active');
          nut.classList.add('active');
          const nhan = than.querySelector(`[data-ten-muc="${seg.dataset.mucCua}"]`);
          if (nhan) nhan.textContent = this.moTaMuc(nut.dataset.muc);
        };
      }
    }
    for (const seg of than.querySelectorAll('[data-chon-cua]')) {
      if (seg.dataset.chiDoc) continue;
      for (const nut of seg.querySelectorAll('button')) {
        nut.onclick = () => {
          const dangChon = nut.classList.contains('active');
          for (const k of seg.querySelectorAll('button')) k.classList.remove('active');
          if (!dangChon) nut.classList.add('active');
        };
      }
    }
  },

  // KHỐI "CÔ KỂ THÊM" ĐÃ BỎ khỏi màn soạn (chủ dự án 02/12: cô cần thì người
  // soạn mẫu thêm một câu Trả lời dài vào mẫu). Bản soạn trước đó có chữ ở ô
  // nào thì ô ấy còn hiện để cô đọc và sửa; ô trống không hiện. Cô xoá hết chữ
  // một ô rồi lưu thì lần sau ô ấy không hiện nữa.
  O_KE_THEM_CU: [
    ['tongHop', 'bc-tong', 'Báo cáo tổng hợp', 5],
    ['oLopLamGi', 'bc-lop', 'Ở lớp cô sẽ làm tiếp', 2],
    ['oNhaChoiGi', 'bc-nha', 'Ở nhà gia đình chơi cùng con', 2],
  ],
  theKeThemCu(b) {
    const co = this.O_KE_THEM_CU.filter(([k]) => b[k]);
    if (!co.length) return '';
    return `
      <div class="card">
        <div class="card-title">Cô kể thêm</div>
        ${co.map(([k, id, nhan, dong]) => `<div class="field"><label>${UI.esc(nhan)}</label>
          <textarea id="${id}" class="bc-o-viet" rows="${dong}" ${b.daGui ? 'disabled' : ''}>${UI.esc(b[k])}</textarea></div>`).join('')}
        <div class="hint">Phần này chỉ còn ở báo cáo soạn trước đây. Xoá hết chữ ở ô nào rồi lưu thì ô ấy ẩn đi.</div>
      </div>`;
  },

  // Ô chữ của màn soạn theo loại câu hỏi (Đ266): Trả lời ngắn là một dòng;
  // Lựa chọn là hàng nút như ô mức, cùng một màu cho mọi lựa chọn, bấm lại
  // nút đang chọn thì bỏ chọn; Trả lời dài là ô chữ như cũ.
  oNhapChu(x, chiDoc) {
    if (x.kieu === 'ngan') {
      return `<input class="mt-8 bc-o-viet" data-chu="${UI.esc(x.id)}" maxlength="200" ${chiDoc ? 'disabled' : ''}
        placeholder="Một dòng ngắn" value="${UI.esc(x.chu)}">`;
    }
    if (x.kieu === 'chon') {
      return `
        <div class="seg mt-8" data-chon-cua="${UI.esc(x.id)}" ${chiDoc ? 'data-chi-doc="1"' : ''} style="flex-wrap:wrap">
          ${(x.luaChon || []).map(l => `
            <button type="button" class="${x.chu === l ? 'active' : ''}" data-chon="${UI.esc(l)}" ${chiDoc ? 'disabled' : ''}
              style="white-space:normal;min-width:0">${UI.esc(l)}</button>`).join('')}
        </div>`;
    }
    return `<textarea class="mt-8 bc-o-viet" rows="3" data-chu="${UI.esc(x.id)}" data-goc="${UI.esc(x.gocLinhVuc || '')}" ${chiDoc ? 'disabled' : ''}
                    placeholder="Cô kể lại điều đã thấy">${UI.esc(x.chu)}</textarea>`;
  },

  // Ô đang khoá bởi cô khác thì KHÔNG gửi lên: máy chủ giữ nguyên ô không
  // được gửi, còn gửi lên y nguyên cũng đi qua — nhưng không gửi là chắc hơn.
  thuThapO(than) {
    const o = [];
    for (const t of than.querySelectorAll('[data-chu]')) {
      if (t.disabled) continue;
      o.push({ dongId: t.dataset.chu, chu: t.value });
    }
    for (const seg of than.querySelectorAll('[data-muc-cua]')) {
      if (seg.dataset.chiDoc) continue;
      const chon = seg.querySelector('button.active');
      o.push({ dongId: seg.dataset.mucCua, muc: chon ? chon.dataset.muc : '' });
    }
    for (const seg of than.querySelectorAll('[data-chon-cua]')) {
      if (seg.dataset.chiDoc) continue;
      const chon = seg.querySelector('button.active');
      o.push({ dongId: seg.dataset.chonCua, chu: chon ? chon.dataset.chon : '' });
    }
    return o;
  },

  // Nút cuối trang tuỳ theo bước và theo người đang mở.
  nutCuoiTrang(b) {
    if (b.buoc === 'cho-duyet' && this.laQuanTri()) {
      return `
        <div class="card mt-8">
          <div class="field"><label>Ngày gia đình nhận được</label>
            <input type="date" id="bc-ngay-cong-bo" value="${UI.esc(UI.todayStr())}">
            <div class="hint">Để hôm nay thì gia đình nhận ngay khi duyệt. Chọn ngày sau thì tới ngày đó app mới báo.</div>
          </div>
          <div class="grid-2">
            <button class="btn success-soft" id="bc-duyet">${UI.icon('check', 16)} Duyệt và gửi gia đình</button>
            <button class="btn danger-soft" id="bc-tra">Trả lại cho cô</button>
          </div>
        </div>`;
    }
    if (b.daGui) {
      if (!b.thuHoiDuoc) return '';
      return `<button class="btn outline block mt-8" id="bc-thu">${b.buoc === 'cho-duyet' ? 'Rút lại để sửa' : 'Thu về nháp để sửa'}</button>`;
    }
    if (this.laQuanTri()) {
      return `
        <div class="card mt-8">
          <div class="field"><label>Ngày gia đình nhận được</label>
            <input type="date" id="bc-ngay-cong-bo" value="${UI.esc(UI.todayStr())}"></div>
          <button class="btn primary block" id="bc-gui">${UI.icon('send', 18)} Duyệt và gửi gia đình</button>
        </div>`;
    }
    return `<button class="btn primary block mt-8" id="bc-gui">${UI.icon('send', 18)} Gửi quản lý duyệt</button>`;
  },

  async duyet(quyetDinh, yKien = '') {
    const o = document.getElementById('bc-ngay-cong-bo');
    try {
      const r = await API.post(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}/duyet`, {
        quyetDinh, yKien, ngayCongBo: o ? o.value : '',
      });
      UI.toast(quyetDinh === 'da-duyet'
        ? (r.daBao ? 'Đã duyệt — gia đình đã được báo' : `Đã duyệt — gia đình nhận ngày ${UI.fmtDateShort(r.ngayCongBo)}`)
        : 'Đã trả lại cho cô', 'success');
      UI.closeModal();
      this._banId = null;
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa duyệt được', 'error'); }
  },

  moTraLai() {
    UI.modal(`
      <div class="field">
        <label>Vì sao trả lại</label>
        <textarea id="bc-ykien" rows="3" placeholder="Ví dụ: phần Thực hành cuộc sống còn chung chung, cô kể một việc cụ thể con đã làm."></textarea>
        <div class="hint">Cô đọc dòng này để biết phải sửa gì — bỏ trống thì không trả lại được.</div>
      </div>
      <button class="btn danger-soft block" id="bc-tra-luu">Trả lại cho cô</button>
    `, 'Trả lại báo cáo');
    document.getElementById('bc-tra-luu').onclick = () => {
      const y = document.getElementById('bc-ykien').value.trim();
      if (!y) return UI.toast('Quản lý ghi giúp cô một dòng vì sao nhé', 'error');
      this.duyet('tu-choi', y);
    };
  },

  async moKhoa(oId) {
    try {
      await API.post(`/api/baocaohoctap/o/${encodeURIComponent(oId)}/mo-khoa`, {});
      UI.toast('Đã mở khoá — cô nào ghi tiếp sẽ giữ phần này', 'success');
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa mở được', 'error'); }
  },

  async luu(im) {
    const than = document.getElementById('bc-than');
    try {
      const goi = { o: this.thuThapO(than) };
      // Chỉ gửi ô "kể thêm" còn hiện; ô không hiện thì máy chủ giữ nguyên.
      for (const [k, id] of this.O_KE_THEM_CU) {
        const o = document.getElementById(id);
        if (o) goi[k] = o.value;
      }
      await API.put(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}`, goi);
      if (!im) { UI.toast('Đã lưu nháp', 'success'); App.route(); }
      return true;
    } catch (e) { UI.toast(e.message || 'Chưa lưu được', 'error'); return false; }
  },

  // Lưu trước rồi mới gửi: cô vừa gõ xong mà bấm thẳng nút gửi thì phần vừa
  // gõ chưa kịp lên máy chủ, và gia đình nhận một bản thiếu đúng đoạn cuối.
  async gui() {
    if (!await this.luu(true)) return;
    const o = document.getElementById('bc-ngay-cong-bo');
    try {
      const r = await API.post(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}/gui`,
        o ? { ngayCongBo: o.value } : {});
      UI.toast(r.choDuyet ? 'Đã gửi quản lý duyệt' : 'Đã duyệt và gửi gia đình', 'success');
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa gửi được', 'error'); }
  },

  // Lưu phần cô đang gõ trước, rồi lấy lại mục tiêu và mức từ Kế hoạch của bé.
  async lamMoiCam() {
    if (!await this.luu(true)) return;
    try {
      await API.post(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}/lam-moi-cam`, {});
      UI.toast('Đã lấy lại mức từ Nhìn lại cuối block', 'success');
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa lấy lại được mức', 'error'); }
  },

  async thuHoi() {
    try {
      await API.post(`/api/baocaohoctap/ban/${encodeURIComponent(this._banId)}/thu-hoi`, {});
      UI.toast('Đã thu về nháp', 'success');
      App.route();
    } catch (e) { UI.toast(e.message || 'Chưa thu về được', 'error'); }
  },

  // MỜI CHỮ, KHÔNG TỰ ĐIỀN.
  //
  // Nhận xét cuối tháng cô ghi ở Kế hoạch của bé là chữ cô viết cho mình đọc.
  // Nó đi sang báo cáo gia đình khi và chỉ khi cô đọc lại rồi bấm chọn.
  async moiChu() {
    let d;
    try { d = await API.get(`/api/baocaohoctap/goi-y/${encodeURIComponent(this._banId)}`); }
    catch (e) { return UI.toast(e.message || 'Chưa lấy được', 'error'); }

    if (!d.bat) {
      return UI.toast('Nhà trường chưa bật phần Kế hoạch của bé', 'error');
    }
    if (!(d.goiY || []).length) {
      return UI.toast(`Kế hoạch của bé tháng ${this.thangSo(d.thang)} chưa có bài hay ghi chép nào để mời sang`, 'error');
    }

    UI.modal(`
      <div class="muted small" style="line-height:1.7;margin-bottom:10px">
        Đây là chữ cô đã ghi ở <b>Kế hoạch của bé</b> tháng ${UI.esc(this.thangSo(d.thang))}.
        Bấm <b>Chép</b> để đưa vào ô viết của báo cáo rồi sửa lại cho gia đình đọc.
      </div>
      ${(d.goiY || []).map((g, i) => `
        <div class="card" style="margin-bottom:8px">
          ${g.tenGoc ? `<div class="small" style="font-weight:600">${UI.esc(g.tenGoc)}</div>` : ''}
          ${g.noiDung ? `<div class="muted small mt-8">${g.loai === 'bai' ? 'Bài đã tích' : 'Kế hoạch'}: ${UI.esc(g.noiDung)}</div>` : ''}
          ${g.nhanXet ? `<div class="small mt-8" style="white-space:pre-wrap">${UI.esc(g.nhanXet)}</div>` : ''}
          <button class="btn outline block mt-8" data-chep="${i}">Chép câu này</button>
        </div>`).join('')}`, 'Mời chữ từ Kế hoạch của bé');

    const ov = document.getElementById('modal-overlay');
    for (const b of ov.querySelectorAll('[data-chep]')) {
      b.onclick = () => {
        const g = d.goiY[Number(b.dataset.chep)];
        const o = this.oNhanChuMoi(g.gocLinhVuc);
        if (!o) return UI.toast('Mẫu này chưa có câu Trả lời dài để chép vào — nhờ người soạn mẫu thêm một câu', 'error');
        // Bài đã tích: chép cả tên bài lẫn nhận xét — nhận xét "Tháp hồng: …"
        // đứng một mình thì mất các bài cô chưa kịp ghi gì.
        const chu = g.loai === 'bai' ? [g.noiDung, g.nhanXet].filter(Boolean).join('\n') : (g.nhanXet || g.noiDung);
        const them = [g.tenGoc, chu].filter(Boolean).join(': ');
        o.value = (o.value ? `${o.value}\n` : '') + them;
        UI.closeModal();
        UI.toast('Đã chép vào ô viết, cô sửa lại rồi lưu nhé', 'success');
      };
    }
  },

  // Ô nhận chữ mời (khối "Cô kể thêm" đã bỏ 02/12): ô Trả lời dài cùng góc kế
  // hoạch, rồi ô cô vừa bấm vào, rồi ô tổng hợp của bản cũ, rồi ô Trả lời dài
  // đầu tiên. Ô đang khoá (cô khác ghi, hay bản đã gửi) thì bỏ qua.
  oNhanChuMoi(goc) {
    const than = document.getElementById('bc-than');
    const mo = [...than.querySelectorAll('textarea[data-chu], textarea#bc-tong')].filter(t => !t.disabled);
    return (goc && mo.find(t => t.dataset.goc === goc))
      || (mo.includes(this._oVietCuoi) ? this._oVietCuoi : null)
      || mo.find(t => t.id === 'bc-tong')
      || mo.find(t => t.dataset.chu)
      || null;
  },

  // ==================== Mẫu báo cáo (quản trị) ====================
  //
  // SOẠN NHƯ GOOGLE FORM (Đ266, chủ dự án 01/12). Mỗi câu hỏi một thẻ: chữ câu
  // hỏi, loại câu hỏi, phần; câu "Lựa chọn" có danh sách ô gõ từng lựa chọn.
  // Thay cho ô gõ "Mục lớn | Tiêu đề | chu" cũ — thứ chỉ người viết mã đọc nổi.
  //
  // Mẫu là của CẢ TRƯỜNG: quản lý cơ sở sửa thì ba cơ sở cùng đổi, nên màn
  // soạn nói thẳng điều đó.

  // Cùng danh sách KHÔNG DẤU với máy chủ (`laChuThatBai` trong routes.js) —
  // màn này chỉ nhắc trước cho đỡ mất công, máy chủ mới là chốt chặn.
  CHU_CHE_KHONG_DAU: ['chua dat', 'khong dat', 'chua hoan thanh', 'khong hoan thanh', 'that bai',
    'thieu sot', 'tut hau', 'cham hon ban', 'khong lam duoc', 'chua lam duoc', 'yeu kem',
    'chua thuc hien duoc', 'khong thuc hien duoc', 'chua tot', 'khong tot'],
  CHU_CHE_DAU_SAC: ['yeu', 'kem'],
  NHAN_XEP_LOAI_KHONG_DAU: ['gioi', 'kha', 'kha gioi', 'trung binh', 'xuat sac', 'tot', 'kha tot'],

  boDau(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  },
  laChuThatBai(s) {
    if (this.NHAN_XEP_LOAI_KHONG_DAU.includes(this.boDau(s))) return true;
    const t = ` ${this.boDau(s)} `;
    if (this.CHU_CHE_KHONG_DAU.some(c => t.includes(` ${c} `))) return true;
    return String(s == null ? '' : s).normalize('NFD').toLowerCase().split(/[^a-z\u0300-\u036f]+/)
      .some(w => {
        const goc = w.replace(/[\u0300-\u036f]/g, '');
        return this.CHU_CHE_DAU_SAC.includes(goc) && (w === goc || w.includes('\u0301'));
      });
  },
  loiNhacLuaChon(x) {
    return `Lựa chọn "${x}" nghe như lời chê hay xếp loại bé — mỗi bé đi theo nhịp riêng. Thử chữ tả việc bé làm, ví dụ "Đã làm được", "Đang tập" hoặc "Cần thực hành thêm".`;
  },

  async veMau(than) {
    const hienTai = this._mau.filter(m => !m.thayBang);
    const banCu = this._mau.filter(m => m.thayBang);
    const theMau = (m) => `
      <div class="card tap" data-sua="${UI.esc(m.id)}">
        <div class="row-between">
          <div style="min-width:0">
            <div style="font-weight:600">${UI.esc(m.ten)}</div>
            <div class="muted small">${UI.esc(m.loaiTen)} · ${UI.esc(String(m.tuThang))}–${UI.esc(String(m.denThang))} tháng</div>
          </div>
          ${m.thayBang ? UI.badge('Đã có bản mới', 'gray') : (m.active ? '' : UI.badge('Đang tắt', 'gray'))}
        </div>
      </div>`;
    than.innerHTML = `
      <div class="card">
        <div class="muted small" style="line-height:1.7">
          Mẫu là danh sách câu hỏi nhà trường muốn cô trả lời. Mỗi câu chọn một loại:
          <b>Trả lời ngắn</b>, <b>Trả lời dài</b> (cô kể lại điều đã thấy), <b>Lựa chọn</b>
          (nhà trường tự đặt các lựa chọn) hoặc <b>Thang mức độ</b>
          (${UI.esc(this.mucDangDung().map(m => m.chuCai).join(' · '))}).
        </div>
        <div class="muted small mt-8">Mẫu dùng chung cả trường: sửa ở đây là ba cơ sở cùng đổi.</div>
        <button class="btn primary block mt-8" id="bc-them-mau">${UI.icon('plus', 16)} Tạo mẫu mới</button>
        <div class="grid-2 mt-8">
          <a class="btn outline" id="bm-tai-excel" href="/api/baocaohoctap/mau-excel">📥 Tải mẫu Excel</a>
          <button class="btn outline" id="bm-nap-excel">📤 Nạp từ Excel</button>
        </div>
        <input type="file" id="bm-xl-file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">
      </div>
      ${hienTai.length ? hienTai.map(theMau).join('')
        : UI.emptyState('📘', 'Chưa có mẫu nào. Tạo mẫu đầu tiên để cô bắt đầu soạn báo cáo.')}
      ${banCu.length ? `
        <details class="card" id="bm-ban-cu">
          <summary class="small" style="font-weight:600;cursor:pointer">Bản cũ (${banCu.length}) — giữ cho các báo cáo đã viết</summary>
          <div class="mt-8">${banCu.map(theMau).join('')}</div>
        </details>` : ''}`;

    document.getElementById('bc-them-mau').onclick = () => this.moSuaMau(null);
    for (const c of than.querySelectorAll('[data-sua]')) {
      c.onclick = () => this.moSuaMau(c.dataset.sua);
    }
    const oFile = document.getElementById('bm-xl-file');
    document.getElementById('bm-nap-excel').onclick = () => oFile.click();
    oFile.onchange = () => this.napExcel(oFile, null);
  },

  async moSuaMau(id) {
    let mau = { loai: 'thang', ten: '', tuThang: 0, denThang: 36, active: 1, soBan: 0, thayBang: null };
    let dong = [{ nhom: '', tieuDe: '', kieu: 'chu', luaChon: [], gocLinhVuc: '', linhVucCon: '' }];
    if (id) {
      try {
        const d = await API.get(`/api/baocaohoctap/mau/${encodeURIComponent(id)}`);
        mau = d.mau; dong = d.dong || [];
      } catch (e) { return UI.toast(e.message || 'Chưa mở được mẫu', 'error'); }
    }
    this._bm = {
      id, mau,
      cau: dong.map(d => ({
        nhom: d.nhom || '', tieuDe: d.tieuDe || '', kieu: d.kieu || 'chu',
        luaChon: [...(d.luaChon || [])], gocLinhVuc: d.gocLinhVuc || '', linhVucCon: d.linhVucCon || '',
      })),
    };
    App.route();
  },

  // Đọc các ô đang gõ vào `_bm` trước mỗi lần vẽ lại, để thêm / xoá / đổi chỗ
  // một câu không làm mất chữ vừa gõ ở câu khác.
  docBm(than) {
    const bm = this._bm;
    const v = (sel) => { const o = than.querySelector(sel); return o ? o.value : undefined; };
    if (v('#bm-ten') !== undefined) bm.mau.ten = v('#bm-ten');
    if (v('#bm-loai') !== undefined) bm.mau.loai = v('#bm-loai');
    if (v('#bm-tu') !== undefined) bm.mau.tuThang = v('#bm-tu');
    if (v('#bm-den') !== undefined) bm.mau.denThang = v('#bm-den');
    const ac = than.querySelector('#bm-active');
    if (ac) bm.mau.active = ac.checked;
    for (const the of than.querySelectorAll('.bm-the')) {
      const c = bm.cau[Number(the.dataset.i)];
      if (!c) continue;
      c.tieuDe = the.querySelector('.bm-tieu-de').value;
      c.nhom = the.querySelector('.bm-nhom').value;
      c.kieu = the.querySelector('.bm-kieu').value;
      c.gocLinhVuc = the.querySelector('.bm-goc').value;
      const mon = the.querySelector('.bm-mon');
      c.linhVucCon = mon && (this._mon.find(x => x.ma === mon.value) || {}).goc === c.gocLinhVuc ? mon.value : '';
      const lc = the.querySelectorAll('.bm-lc');
      if (lc.length) c.luaChon = [...lc].map(o => o.value);
    }
  },

  theCau(c, i, tong) {
    const goiY = {
      ngan: 'Cô trả lời một dòng ngắn.',
      chu: 'Cô kể lại điều đã thấy, viết được nhiều dòng.',
      muc: `Cô chọn một trong các mức ${this.mucDangDung().map(m => m.chuCai).join(' · ')}.`,
    };
    return `
      <div class="card bm-the" data-i="${i}">
        <div class="field"><label>Câu hỏi</label>
          <input class="bm-tieu-de" maxlength="200" value="${UI.esc(c.tieuDe)}" placeholder="Ví dụ: Tự xúc cơm"></div>
        <div style="display:flex;flex-wrap:wrap;gap:13px">
          <div class="field" style="margin:0;min-width:0;flex:1 1 180px"><label>Loại câu hỏi</label>
            <select class="bm-kieu">${this._kieuCau.map(k => `<option value="${UI.esc(k.ma)}" ${c.kieu === k.ma ? 'selected' : ''}>${UI.esc(k.ten)}</option>`).join('')}</select></div>
          <div class="field" style="margin:0;min-width:0;flex:3 1 240px"><label>Phần</label>
            <input class="bm-nhom" list="bm-ds-phan" maxlength="200" value="${UI.esc(c.nhom)}" placeholder="I. TỰ PHỤC VỤ"></div>
        </div>
        ${c.kieu === 'chon' ? `
          <div class="field mt-8" style="margin-bottom:0"><label>Các lựa chọn</label>
            ${c.luaChon.map((x, j) => `
              <div style="display:flex;gap:6px;margin-bottom:6px">
                <input class="bm-lc" data-j="${j}" maxlength="60" value="${UI.esc(x)}" placeholder="Lựa chọn" style="flex:1;min-width:0">
                <button type="button" class="btn sm outline" data-xoa-lc="${j}" aria-label="Xoá lựa chọn này">✕</button>
              </div>`).join('')}
            <button type="button" class="btn sm outline" data-them-lc="1">${UI.icon('plus', 14)} Thêm lựa chọn</button>
            <div class="hint bm-nhac" style="display:none;border-left:3px solid var(--info);padding-left:8px;line-height:1.6"></div>
          </div>`
        : `<div class="hint mt-8">${UI.esc(goiY[c.kieu] || goiY.chu)}</div>`}
        <details class="mt-8" ${c.gocLinhVuc ? 'open' : ''}>
          <summary class="small" style="cursor:pointer">Tuỳ chọn thêm</summary>
          <div class="field mt-8" style="margin-bottom:0"><label>Góc kế hoạch</label>
            <select class="bm-goc"><option value="">Không gắn góc nào</option>${(this._goc || []).map(g =>
              `<option value="${UI.esc(g.ma)}" ${c.gocLinhVuc === g.ma ? 'selected' : ''}>${UI.esc(g.ten)}</option>`).join('')}</select>
            <div class="hint">Gắn góc thì báo cáo tháng điền sẵn được chữ từ Kế hoạch của bé.</div></div>
          ${this._mon.some(x => x.goc === c.gocLinhVuc) ? `
            <div class="field mt-8" style="margin-bottom:0"><label>Môn</label>
              <select class="bm-mon"><option value="">Mọi môn của góc</option>${this._mon.filter(x => x.goc === c.gocLinhVuc).map(x =>
                `<option value="${UI.esc(x.ma)}" ${c.linhVucCon === x.ma ? 'selected' : ''}>${UI.esc(x.ten)}</option>`).join('')}</select>
              <div class="hint">Chọn môn thì câu này chỉ nhận bài của môn ấy, ví dụ chỉ bài Tiếng Anh.</div></div>` : ''}
        </details>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
          <button type="button" class="btn sm outline" data-len="${i}" ${i === 0 ? 'disabled' : ''}>↑ Lên</button>
          <button type="button" class="btn sm outline" data-xuong="${i}" ${i === tong - 1 ? 'disabled' : ''}>↓ Xuống</button>
          <button type="button" class="btn sm outline" data-nhan-ban="${i}">Nhân bản</button>
          <button type="button" class="btn sm outline" data-xoa-cau="${i}">Xoá</button>
        </div>
      </div>`;
  },

  veSuaMau(than) {
    const bm = this._bm;
    const m = bm.mau;
    const phan = [...new Set(bm.cau.map(c => c.nhom.trim()).filter(Boolean))];
    let truoc = null;
    const cacThe = bm.cau.map((c, i) => {
      const ten = c.nhom.trim();
      const tieuDePhan = i === 0 || ten !== truoc
        ? `<div class="small bm-phan" style="font-weight:700;margin:14px 2px 6px">${ten ? UI.esc(ten) : 'Câu hỏi chưa xếp vào phần nào'}</div>` : '';
      truoc = ten;
      return tieuDePhan + this.theCau(c, i, bm.cau.length);
    }).join('');
    than.innerHTML = `
      <div class="card">
        <div class="row-between">
          <div class="card-title" style="margin:0">${bm.id ? 'Sửa mẫu báo cáo' : 'Tạo mẫu báo cáo'}</div>
          <button class="btn sm outline" id="bm-quay">Quay lại</button>
        </div>
        <div class="muted small mt-8" id="bm-chung">Mẫu dùng chung cả trường: sửa ở đây là ba cơ sở cùng đổi.</div>
        ${m.thayBang ? '<div class="muted small mt-8" style="line-height:1.6">Mẫu này đã có bản mới. Câu hỏi của bản này giữ nguyên cho các báo cáo đã viết.</div>'
          : (m.soBan ? `<div class="muted small mt-8" style="line-height:1.6">Đã có ${UI.esc(String(m.soBan))} báo cáo dùng mẫu này. Đổi câu hỏi thì app lưu thành bản mới; báo cáo đã viết giữ nguyên.</div>` : '')}
        <div class="field mt-8"><label>Tên mẫu</label>
          <input id="bm-ten" value="${UI.esc(m.ten)}" placeholder="Báo cáo tháng 0–3"></div>
        <div class="field"><label>Loại</label>
          <select id="bm-loai">${this.oLoai(m.loai)}</select></div>
        <div class="grid-2">
          <div class="field" style="margin:0;min-width:0"><label>Từ (tháng tuổi)</label>
            <input type="number" id="bm-tu" min="0" max="240" value="${UI.esc(String(m.tuThang))}"></div>
          <div class="field" style="margin:0;min-width:0"><label>Đến (tháng tuổi)</label>
            <input type="number" id="bm-den" min="1" max="240" value="${UI.esc(String(m.denThang))}"></div>
        </div>
        ${bm.id ? `<label class="row-between" style="padding:8px 0">
          <span>Mẫu đang dùng</span>
          <input type="checkbox" id="bm-active" ${m.active ? 'checked' : ''}></label>
          <div class="grid-2 mt-8">
            <a class="btn outline" id="bm-tai-excel-mau" href="/api/baocaohoctap/mau-excel?id=${encodeURIComponent(bm.id)}">📥 Tải Excel</a>
            <button class="btn outline" id="bm-nap-excel-mau">📤 Nạp Excel</button>
          </div>
          <input type="file" id="bm-xl-file-mau" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">` : ''}
      </div>
      <div id="bm-cau">${cacThe}</div>
      <datalist id="bm-ds-phan">${phan.map(p => `<option value="${UI.esc(p)}"></option>`).join('')}</datalist>
      <button class="btn outline block mt-8" id="bm-them-cau">${UI.icon('plus', 16)} Thêm câu hỏi</button>
      <button class="btn primary block mt-14" id="bm-luu">${UI.icon('check', 18)} Lưu mẫu</button>`;

    const veLai = (doi) => { this.docBm(than); doi(); this.veSuaMau(than); };
    document.getElementById('bm-quay').onclick = () => { this._bm = null; App.route(); };
    document.getElementById('bm-them-cau').onclick = () => veLai(() => {
      const cuoi = bm.cau[bm.cau.length - 1];
      bm.cau.push({ nhom: cuoi ? cuoi.nhom : '', tieuDe: '', kieu: 'chu', luaChon: [], gocLinhVuc: '', linhVucCon: '' });
    });
    const oFile = document.getElementById('bm-xl-file-mau');
    if (oFile) {
      document.getElementById('bm-nap-excel-mau').onclick = () => oFile.click();
      oFile.onchange = () => this.napExcel(oFile, bm.id);
    }
    for (const the of than.querySelectorAll('.bm-the')) {
      const i = Number(the.dataset.i);
      const c = bm.cau[i];
      // Đổi góc thì vẽ lại để hiện / ẩn ô Môn của góc ấy.
      the.querySelector('.bm-goc').onchange = () => veLai(() => {});
      the.querySelector('.bm-kieu').onchange = (e) => veLai(() => {
        // Đổi sang "Lựa chọn" mà chưa có lựa chọn nào thì điền sẵn ba gợi ý.
        if (e.target.value === 'chon' && !c.luaChon.some(x => String(x).trim())) {
          c.luaChon = [...this._luaChonGoiY];
        }
      });
      const nhac = the.querySelector('.bm-nhac');
      const xetNhac = () => {
        if (!nhac) return;
        const che = [...the.querySelectorAll('.bm-lc')].map(o => o.value).find(x => this.laChuThatBai(x));
        nhac.style.display = che ? '' : 'none';
        nhac.textContent = che ? this.loiNhacLuaChon(che) : '';
      };
      for (const o of the.querySelectorAll('.bm-lc')) o.oninput = xetNhac;
      xetNhac();
      const nut = (sel, fn) => { const b = the.querySelector(sel); if (b) b.onclick = () => veLai(fn); };
      nut('[data-them-lc]', () => { c.luaChon.push(''); });
      for (const b of the.querySelectorAll('[data-xoa-lc]')) {
        b.onclick = () => veLai(() => { c.luaChon.splice(Number(b.dataset.xoaLc), 1); });
      }
      nut('[data-len]', () => { bm.cau.splice(i - 1, 0, bm.cau.splice(i, 1)[0]); });
      nut('[data-xuong]', () => { bm.cau.splice(i + 1, 0, bm.cau.splice(i, 1)[0]); });
      nut('[data-nhan-ban]', () => { bm.cau.splice(i + 1, 0, { ...bm.cau[i], luaChon: [...bm.cau[i].luaChon] }); });
      nut('[data-xoa-cau]', () => { bm.cau.splice(i, 1); });
    }
    document.getElementById('bm-luu').onclick = () => this.luuMau(than);
  },

  async luuMau(than) {
    this.docBm(than);
    const bm = this._bm;
    const dong = bm.cau.filter(c => c.tieuDe.trim()).map(c => ({
      nhom: c.nhom.trim(), tieuDe: c.tieuDe.trim(), kieu: c.kieu, gocLinhVuc: c.gocLinhVuc, linhVucCon: c.linhVucCon || '',
      ...(c.kieu === 'chon' ? { luaChon: c.luaChon.map(x => String(x).trim()).filter(Boolean) } : {}),
    }));
    const che = dong.flatMap(d => d.luaChon || []).find(x => this.laChuThatBai(x));
    if (che) return UI.toast(this.loiNhacLuaChon(che), 'error');
    const thieu = dong.find(d => d.kieu === 'chon' && d.luaChon.length < 2);
    if (thieu) return UI.toast(`Câu "${thieu.tieuDe}" là câu Lựa chọn — cần ít nhất 2 lựa chọn`, 'error');
    const goi = {
      ten: bm.mau.ten, loai: bm.mau.loai,
      tuThang: Number(bm.mau.tuThang), denThang: Number(bm.mau.denThang), dong,
    };
    if (bm.id) goi.active = !!bm.mau.active;
    try {
      const r = bm.id
        ? await API.put(`/api/baocaohoctap/mau/${encodeURIComponent(bm.id)}`, goi)
        : await API.post('/api/baocaohoctap/mau', goi);
      this.baoDaLuuMau(r);
    } catch (e) { UI.toast(e.message || 'Chưa lưu được', 'error'); }
  },

  baoDaLuuMau(r, chu = 'Đã lưu mẫu') {
    UI.toast(r && r.banMoi
      ? 'Mẫu đã có báo cáo dùng nên app lưu thành bản mới; báo cáo đã viết giữ nguyên'
      : chu, 'success');
    this._bm = null;
    App.route();
  },

  // NẠP TỪ EXCEL — xem trước rồi mới lưu, cùng nếp với thực đơn. `mauId` có
  // thì câu hỏi trong tệp thay cho câu hỏi của mẫu ấy (máy chủ tự lưu thành
  // bản mới nếu mẫu đã có báo cáo dùng).
  async napExcel(oFile, mauId) {
    const f = oFile.files && oFile.files[0];
    oFile.value = '';
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) return UI.toast('Cần tệp Excel dạng .xlsx — tải mẫu Excel của app về rồi điền vào đó nhé', 'error');
    if (f.size > 3 * 1024 * 1024) return UI.toast('Tệp quá lớn — tệp mẫu báo cáo chỉ vài chục KB', 'error');
    let tep;
    try {
      tep = await new Promise((ok, that) => {
        const r = new FileReader();
        r.onload = () => ok(r.result); r.onerror = () => that(new Error('Không đọc được tệp'));
        r.readAsDataURL(f);
      });
    } catch (err) { return UI.toast(err.message, 'error'); }
    let xem;
    try { xem = await API.post('/api/baocaohoctap/mau/nap-excel', { tep, mauId: mauId || undefined }); } catch (err) {
      return UI.modal(`
        <div id="bm-xl-loi" class="card" style="line-height:1.6">${UI.esc(err.message)}</div>
        <div class="muted small mt-8">Chưa lưu gì vào mẫu báo cáo.</div>
        <button class="btn outline block mt-14" onclick="UI.closeModal()">Đã hiểu</button>
      `, 'Chưa nạp được tệp Excel');
    }
    const cau = xem.cauHoi || [];
    const cb = xem.canhBao || [];
    const mauDangSua = mauId ? this._mau.find(m => m.id === mauId) : null;
    UI.modal(`
      <div class="muted small" style="line-height:1.6;margin-bottom:8px">
        Tệp <b>${UI.esc(f.name)}</b> có <b>${cau.length}</b> câu hỏi đọc được.
        ${mauId ? `Câu hỏi trong tệp sẽ thay cho câu hỏi của mẫu <b>${UI.esc(mauDangSua ? mauDangSua.ten : '')}</b>.` : ''}
        Xem lại rồi bấm Lưu.
      </div>
      ${cb.length ? `<div class="card" id="bm-xl-canh-bao" style="background:var(--bg-2);margin-bottom:10px">
        ${cb.map(c => `<div class="small" style="line-height:1.6">• ${c.chan ? '<b>Cần sửa:</b> ' : ''}${UI.esc(c.loi)}</div>`).join('')}</div>` : ''}
      <div id="bm-xl-xem" style="max-height:40vh;overflow:auto">
        ${cau.map(c => `
          <div class="list-row" style="align-items:flex-start">
            <div class="row-main" style="min-width:0">
              <div class="row-title">${UI.esc(c.tieuDe)}</div>
              <div class="row-sub">${c.nhom ? `${UI.esc(c.nhom)} · ` : ''}${UI.esc(c.kieuTen)}${c.tenGoc ? ` · Góc ${UI.esc(c.tenGoc)}` : ''}</div>
              ${(c.luaChon || []).length ? `<div class="row-sub">Lựa chọn: ${UI.esc(c.luaChon.join(' · '))}</div>` : ''}
            </div>
          </div>`).join('') || '<div class="muted small">Tệp chưa có câu hỏi nào.</div>'}
      </div>
      ${mauId ? '' : `
        <div class="field mt-14"><label>Tên mẫu</label><input id="bm-xl-ten" placeholder="Báo cáo tháng 3–6"></div>
        <div class="field"><label>Loại</label>
          <select id="bm-xl-loai">${this.oLoai('thang')}</select></div>
        <div class="grid-2">
          <div class="field" style="margin:0;min-width:0"><label>Từ (tháng tuổi)</label><input type="number" id="bm-xl-tu" min="0" max="240" value="0"></div>
          <div class="field" style="margin:0;min-width:0"><label>Đến (tháng tuổi)</label><input type="number" id="bm-xl-den" min="1" max="240" value="72"></div>
        </div>`}
      <div class="muted small mt-8">Mẫu dùng chung cả trường: lưu ở đây là ba cơ sở cùng đổi.</div>
      ${xem.soLoi ? `<div class="small mt-14" id="bm-xl-con-loi" style="line-height:1.6">Tệp còn ${UI.esc(String(xem.soLoi))} hàng cần sửa. Sửa trong tệp rồi nạp lại nhé.</div>`
        : (cau.length ? `<button class="btn primary block mt-14" id="bm-xl-luu">${UI.icon('check', 18)} Lưu mẫu</button>` : '')}
    `, 'Xem trước mẫu từ tệp Excel');
    const nut = document.getElementById('bm-xl-luu');
    if (!nut) return;
    nut.onclick = async () => {
      const goi = { tep, luu: true };
      if (mauId) goi.mauId = mauId;
      else {
        goi.ten = document.getElementById('bm-xl-ten').value;
        goi.loai = document.getElementById('bm-xl-loai').value;
        goi.tuThang = Number(document.getElementById('bm-xl-tu').value);
        goi.denThang = Number(document.getElementById('bm-xl-den').value);
      }
      nut.disabled = true;
      try {
        const r = await API.post('/api/baocaohoctap/mau/nap-excel', goi);
        UI.closeModal();
        this.baoDaLuuMau(r, 'Đã lưu mẫu từ tệp Excel');
      } catch (e) { nut.disabled = false; UI.toast(e.message || 'Chưa lưu được', 'error'); }
    };
  },
};
