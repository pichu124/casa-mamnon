// Phân hệ Album ảnh.
// Danh sách album (#/albums) và trang chi tiết (#/albums/<id>).
// Ai tạo album, thêm, xoá ảnh, gắn thẻ là do máy chủ quyết (M1): màn hình chỉ
// dựng nút theo các cờ `tao-duoc`, `themAnhDuoc`, `ganTheDuoc`, `doiCheDoDuoc`
// và `xoaDuoc` của từng tấm.
App.views.albums = {
  _detail: null,
  _pending: [],   // ảnh đang chờ tải lên: [{ dataUrl, caption, name }]
  _nhomTao: [],   // nhóm người này tạo được album: [{ id, name }]
  // Lượt đăng hỏng giữa chừng của hộp soạn đang mở: { albumId, daLen, tamAn }.
  // Xem `submitCreate`.
  _dangDo: null,

  // Danh sách album tải theo từng trang. Máy chủ cắt ở 60 album một lượt để
  // điện thoại không phải kéo cả lịch sử ảnh của trường về chỉ để xem mấy
  // album trên cùng.
  MOI_TRANG: 60,
  _daTai: [],     // album đã tải về, cộng dồn qua các lượt "xem cũ hơn"
  _conNua: false,
  // CHỦ CỦA PHẦN ĐÃ TẢI. Xem chú thích ở `renderList`.
  _cuaAi: null,

  async render(root, params) {
    const albumId = params && params[0];
    if (albumId) return this.renderDetail(root, albumId);
    return this.renderList(root);
  },

  // ================= Danh sách album =================
  async renderList(root) {
    const isTeacher = App.state.user.role === 'teacher';
    // Hỏi kèm album của nhóm đã đóng cho mọi vai. Máy chủ tự quyết ai được thấy
    // gì: quản trị và cô cũ thấy cả nhóm; phụ huynh chỉ thấy ảnh chụp trong đúng
    // khoảng con còn học nhóm đó.
    // Lượt đầu luôn tải lại từ trang một: vào lại màn này là muốn thấy album
    // mới nhất, không phải thấy lại đúng chỗ đã cuộn tới lần trước.
    //
    // ĐỔI NGƯỜI ĐĂNG NHẬP THÌ DỌN SẠCH, KHÔNG CHỜ `_giuTrang`.
    //
    // `App.views.albums` là một đối tượng sống suốt vòng đời trang, và
    // `App.logout()` cố ý KHÔNG tải lại trang (xem chú thích ở public/js/app.js).
    // Nên nếu ai đó đăng xuất rồi người khác đăng nhập trên cùng máy — máy tính
    // dùng chung ở phòng hành chính là chuyện thường — thì `_daTai` vẫn còn
    // nguyên album của người trước.
    //
    // Nó KHÔNG lộ ra ngay: `_giuTrang` là false ở lượt vào đầu tiên nên phần cũ
    // bị dọn. Chỗ vỡ nằm ở đường "Xem album cũ hơn": nút ấy đặt `_giuTrang =
    // true` rồi mới `App.route()`, và nếu phiên bị đổi ĐÚNG giữa hai bước đó
    // thì phần cũ được giữ lại và trộn vào danh sách của người mới. Ảnh khuôn
    // mặt trẻ thì không có "xác suất thấp" nào là chấp nhận được.
    //
    // Gắn phần đã tải với MÃ NGƯỜI DÙNG là bịt cả họ tình huống ấy, và không
    // phải chạm `public/js/app.js` — tệp dùng chung, phải commit riêng.
    const ai = (App.state.user || {}).id || null;
    if (this._cuaAi !== ai) { this._daTai = []; this._conNua = false; this._giuTrang = false; }
    this._cuaAi = ai;

    if (!this._giuTrang) { this._daTai = []; this._conNua = false; }
    this._giuTrang = false;
    const [quyenTao] = await Promise.all([
      this.layQuyenTao(),
      this._daTai.length ? null : this.taiThem(),
    ]);
    this._nhomTao = quyenTao.nhom || [];
    const taoDuoc = !!quyenTao.taoDuoc;
    const albums = this._daTai;
    // Tách theo "con/nhóm mình còn ở đó hay không", chứ không theo "nhóm đã đóng":
    // bé chuyển nhóm giữa năm thì nhóm cũ vẫn đang mở nhưng con đã rời rồi.
    const laCu = a => a.lopCuCuaCon || a.lopDaDong;
    const namNay = albums.filter(a => !laCu(a));
    const namCu = albums.filter(laCu);

    root.innerHTML = `
      ${UI.pageHeader('Album ảnh', taoDuoc ? { action: { id: 'btn-new-album', label: 'Tạo album', icon: 'plus' } } : {})}
      ${namNay.length
        ? `<div class="grid-2">${namNay.map(a => this.albumCard(a)).join('')}</div>`
        : UI.emptyState('📷', taoDuoc
          ? 'Chưa có album nào. Bấm "Tạo album" để đăng ảnh hoạt động của nhóm.'
          : 'Chưa có album ảnh nào của nhóm')}
      ${namCu.length ? `
        <div class="card mt-14" style="border-left:4px solid var(--info)">
          <div class="card-title">Album của các năm học trước</div>
          <div class="muted small" style="line-height:1.6">
            ${namCu.length} album thuộc nhóm đã đóng sau khi chuyển năm học.
            ${isTeacher || App.state.user.role === 'admin'
              ? 'Ảnh vẫn còn nguyên — tải về giữ lại hoặc xóa cho nhẹ máy chủ.'
              : 'Đây là ảnh của nhóm con từng học. Gia đình nên tải về giữ lại.'}
          </div>
        </div>
        <div class="grid-2">${namCu.map(a => this.albumCard(a)).join('')}</div>` : ''}
      ${this._conNua ? `
        <button class="btn outline block mt-14" id="btn-album-cu-hon">
          ${UI.icon('plus', 16)} Xem album cũ hơn
        </button>` : ''}`;
    if (taoDuoc) document.getElementById('btn-new-album').onclick = () => this.openCreate();
    const themNua = document.getElementById('btn-album-cu-hon');
    if (themNua) {
      themNua.onclick = async () => {
        themNua.disabled = true;
        themNua.textContent = 'Đang tải…';
        try {
          await this.taiThem();
          this._giuTrang = true;   // đừng xoá phần vừa tải khi vẽ lại
          App.route();
        } catch (err) {
          themNua.disabled = false;
          UI.toast(err.message, 'error');
        }
      };
    }
  },

  // Người này tạo được album cho những nhóm nào. Gia đình không bao giờ tạo
  // album, nên không hỏi máy chủ. Hỏi lỗi thì giữ đúng hành vi cũ — cô có nút,
  // quản trị không — để màn danh sách vẫn mở được.
  async layQuyenTao() {
    const vai = (App.state.user || {}).role;
    if (vai !== 'teacher' && vai !== 'admin') return { taoDuoc: false, nhom: [] };
    try {
      return await API.get('/api/albums/tao-duoc');
    } catch (_) {
      return { taoDuoc: vai === 'teacher', nhom: [] };
    }
  },

  // Tải thêm một trang album, nối vào phần đã có.
  //
  // "Còn nữa hay hết" suy ra bằng cách ĐẾM: máy chủ cắt cửa sổ SAU khi lọc
  // quyền, nên nhận đủ một trang nghĩa là còn, nhận thiếu nghĩa là hết. Không
  // cần thêm ô đếm nào trong câu trả lời, và câu trả lời vẫn là một mảng như cũ.
  async taiThem() {
    const bo = this._daTai.length;
    const them = await API.get(`/api/albums?keCaLopCu=1&bo=${bo}&soLuong=${this.MOI_TRANG}`);
    this._daTai = this._daTai.concat(them);
    this._conNua = them.length >= this.MOI_TRANG;
  },

  albumCard(a) {
    return `
      <div class="card clickable" style="margin-bottom:0${a.lopDaDong || a.lopCuCuaCon ? ';opacity:.8' : ''}" onclick="App.navigate('#/albums/${UI.esc(a.id)}')">
        ${this.thumb(a.cover, a.id, 'aspect-ratio:4/3;border-radius:12px')}
        <div style="font-weight:700;margin-top:9px">${UI.esc(a.title)}</div>
        <div class="muted small" style="margin-top:3px">${UI.esc(this.demTrongThe(a))} · ${UI.esc(UI.fmtDateShort(a.date))}</div>
        <div class="mt-8">${UI.badge(a.className, 'gray')}${a.cheDo === 'theo-the' ? ` ${UI.badge('Theo thẻ', 'blue')}` : ''}${a.lopDaDong || a.lopCuCuaCon ? ` ${UI.badge(a.namHoc || 'nhóm cũ', 'orange')}` : ''}</div>
      </div>`;
  },

  // "2 ảnh, 1 video" trên thẻ album (R4-B6). Máy chủ cũ chưa gửi `videoCount`
  // thì đếm như trước.
  demTrongThe(a) {
    const video = Math.max(0, Number(a.videoCount) || 0);
    const anh = Math.max(0, (Number(a.photoCount) || 0) - video);
    const phan = [];
    if (anh || !video) phan.push(`${anh} ảnh`);
    if (video) phan.push(`${video} video`);
    return phan.join(', ');
  },

  // Tệp này là video hay ảnh — nhận theo phần mở rộng, không cần cột mới.
  laVideo(p) { return /\.(mp4|webm)$/i.test((p && p.file) || ''); },

  // Khung ảnh dùng chung: ảnh thật thì hiện ảnh, ảnh cũ thì hiện emoji trên nền màu.
  thumb(photo, albumId, extraStyle = '') {
    // Ô video trong lưới KHÔNG tự phát, chỉ tải phần đầu để có ảnh bìa.
    //
    // Trước Đ260f là `preload="none"` để đỡ tốn 4G, nhưng ô nào cũng thành một
    // ô đen — cô đăng xong tưởng video không lên (góp ý 18/11). `metadata` chỉ
    // kéo phần đầu tệp (máy chủ trả theo từng đoạn), không kéo cả đoạn phim;
    // `#t=0.1` để Safari trên iPhone vẽ khung hình đầu làm ảnh bìa.
    // Không để `controls` trong lưới: chạm vào ô là mở màn xem lớn, có dấu ▶.
    //
    // Video máy chủ nén (Đ260f) có ảnh bìa riêng (`coBia`): ô lưới dùng nó làm
    // poster và không tải gì của đoạn phim cho tới khi gia đình bấm xem.
    //
    // `contain`, không `cover` (Đ262a): video quay dọc cắt thành ô vuông thì
    // trông như một đoạn quay ngang — trường báo "video nằm ngang". Hiện trọn
    // khung, hai bên là nền đen, ai nhìn cũng biết đây là video dọc.
    if (photo && photo.file && this.laVideo(photo)) {
      const src = `/api/albums/${UI.esc(albumId)}/photo/${UI.esc(photo.id)}`;
      return `<div style="${extraStyle};position:relative;width:100%;height:100%;overflow:hidden;background:#000">
        <video src="${src}${photo.coBia ? '' : '#t=0.1'}"${photo.coBia ? ` poster="${src}?bia=1"` : ''}
          preload="${photo.coBia ? 'none' : 'metadata'}" playsinline
          style="display:block;width:100%;height:100%;object-fit:contain"></video>
        <div aria-hidden="true" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none">
          <span style="width:44px;height:44px;border-radius:50%;background:rgba(15,23,42,.6);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;padding-left:3px">▶</span>
        </div>
      </div>`;
    }
    if (photo && photo.file) {
      return `<img src="/api/albums/${UI.esc(albumId)}/photo/${UI.esc(photo.id)}" alt="${UI.esc(photo.caption || 'Ảnh của nhóm')}"
        loading="lazy" style="${extraStyle};width:100%;height:100%;object-fit:cover;background:var(--bg-2)">`;
    }
    const g = (photo && photo.g) || ['#e6eaf0', '#f2f4f8'];
    const emoji = (photo && photo.emoji) || '📷';
    return `<div style="${extraStyle};width:100%;background:linear-gradient(135deg, ${UI.esc(g[0])}, ${UI.esc(g[1])});display:flex;align-items:center;justify-content:center;font-size:44px">${UI.esc(emoji)}</div>`;
  },

  // ================= Chi tiết một album =================
  async renderDetail(root, id) {
    const a = await API.get(`/api/albums/${id}`);
    this._detail = a;
    root.innerHTML = `
      ${UI.pageHeader(a.title, a.themAnhDuoc ? { action: { id: 'btn-add-photo', label: 'Thêm ảnh', icon: 'plus' } } : {})}
      <div class="card">
        <div class="muted small">${UI.esc(a.className)} · ${UI.esc(UI.fmtDate(a.date, { weekday: false }))}${a.authorName ? ` · Đăng bởi ${UI.esc(a.authorName)}` : ''}${a.cheDo === 'theo-the' ? ` · ${UI.badge('Theo thẻ từng bé', 'blue')}` : ''}</div>
        ${a.description ? `<p class="mt-8" style="font-size:.93rem;line-height:1.55">${UI.esc(a.description)}</p>` : ''}
        ${a.lopDaDong ? `<div class="muted small mt-8" style="line-height:1.6">
          Nhóm này đã đóng sau khi chuyển sang năm học mới${a.namHoc ? ` (năm ${UI.esc(a.namHoc)})` : ''},
          nên không đăng thêm ảnh được nữa. Gia đình nên tải về phần muốn giữ lại.
        </div>` : ''}
        ${a.nhacGanThe ? `<div class="small mt-8" style="line-height:1.6;border-left:3px solid var(--warning);padding-left:10px">
          ${UI.esc(a.nhacGanThe.loiNhac)}
        </div>` : ''}
        ${a.nhacChoPhuHuynh ? `<div class="muted small mt-8" style="line-height:1.6;border-left:3px solid var(--line);padding-left:10px">
          ${UI.esc(a.nhacChoPhuHuynh)}
        </div>` : ''}
      </div>
      ${a.photos.length ? `
        <div class="photo-grid">
          ${a.photos.map((p, i) => `
            <div class="photo" style="${p.file ? '' : `background:linear-gradient(135deg, ${UI.esc(p.g[0])}, ${UI.esc(p.g[1])})`}">
              <div style="position:absolute;inset:0" onclick="App.views.albums.showPhoto(${i})">
                ${this.thumb(p, a.id)}
              </div>
              ${p.caption ? `<div class="photo-cap" style="pointer-events:none">${UI.esc(p.caption)}</div>` : ''}
              ${p.xoaDuoc ? `
                <button title="Xóa ảnh" onclick="event.stopPropagation();App.views.albums.deletePhoto('${UI.esc(p.id)}')"
                  style="position:absolute;top:6px;right:6px;width:30px;height:30px;border-radius:50%;background:rgba(15,23,42,.62);color:#fff;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)">
                  ${UI.icon('x', 15)}
                </button>` : ''}
              ${a.ganTheDuoc ? `
                <button title="${p.laAnhCauChuyen ? 'Ảnh đi kèm câu chuyện của một bé' : 'Gắn thẻ bé có trong ảnh'}" onclick="event.stopPropagation();App.views.albums.moGanThe('${UI.esc(p.id)}')"
                  style="position:absolute;top:6px;left:6px;height:30px;padding:0 10px;border-radius:15px;background:rgba(15,23,42,.62);color:#fff;display:flex;align-items:center;gap:5px;font-size:.78rem;backdrop-filter:blur(6px)">
                  ${p.laAnhCauChuyen ? '📖 câu chuyện' : (p.beTrongAnh || []).length ? `👧 ${(p.beTrongAnh || []).length}` : '＋ gắn bé'}
                </button>` : ''}
            </div>`).join('')}
        </div>` : UI.emptyState('📷', a.themAnhDuoc ? 'Album chưa có ảnh nào. Bấm "Thêm ảnh" để đăng.' : 'Album chưa có ảnh')}
      ${a.ganTheDuoc && a.photos.filter(p => !p.laAnhCauChuyen).length > 1 ? `
        <button class="btn outline block mt-14" id="btn-gan-nhieu">
          ${UI.icon('check', 16)} Gắn thẻ nhiều ảnh một lượt
        </button>` : ''}
      ${a.doiCheDoDuoc ? `
        <button class="btn outline block mt-8" id="btn-doi-che-do">
          ${UI.icon('settings', 16)} Đổi ai xem được album này
        </button>` : ''}
      ${a.themTuCauChuyen ? `
        <button class="btn outline block mt-8" id="btn-tu-cau-chuyen">
          ${UI.icon('plus', 16)} Thêm từ câu chuyện đã kể
        </button>` : ''}
      ${a.canXoa ? `
        <button class="btn danger-soft block mt-14" onclick="App.views.albums.deleteAlbum()">Xóa album này</button>` : ''}`;

    if (a.themAnhDuoc) document.getElementById('btn-add-photo').onclick = () => this.openAddPhotos();
    const nutNhieu = document.getElementById('btn-gan-nhieu');
    if (nutNhieu) nutNhieu.onclick = () => this.moGanNhieuAnh();
    const nutCheDo = document.getElementById('btn-doi-che-do');
    if (nutCheDo) nutCheDo.onclick = () => this.moDoiCheDo();
    const nutCauChuyen = document.getElementById('btn-tu-cau-chuyen');
    if (nutCauChuyen) nutCauChuyen.onclick = () => this.moTuCauChuyen();
  },

  // THÊM TỪ CÂU CHUYỆN ĐÃ KỂ (góp ý B6, 26/10).
  //
  // Văn phòng gom ảnh cô đã gửi kèm câu chuyện cho gia đình vào album theo
  // thẻ. Máy chủ chỉ đưa ra phần gia đình vốn đọc được — ảnh gửi kèm, tên bé,
  // câu chuyện — không có ghi chép của cô.
  async moTuCauChuyen() {
    const a = this._detail;
    if (!a) return;
    let muc = [];
    try {
      muc = (await API.get(`/api/albums/${encodeURIComponent(a.id)}/tu-cau-chuyen`)).muc || [];
    } catch (err) { return UI.toast(err.message, 'error'); }
    const tep = (m) => (m.loai === 'video'
      ? `<video src="${UI.esc(m.tepUrl)}" preload="none" playsinline controls
           style="width:84px;height:84px;object-fit:cover;border-radius:10px;background:#000;flex:none"></video>`
      : `<img src="${UI.esc(m.tepUrl)}" alt="" loading="lazy"
           style="width:84px;height:84px;object-fit:cover;border-radius:10px;background:var(--bg-2);flex:none">`);
    const nut = (m) => {
      if (m.daCo) return '<div class="muted small mt-8">Đã có trong album</div>';
      if (m.lyDo) return `<div class="muted small mt-8" style="line-height:1.5">${UI.esc(m.lyDo)}</div>`;
      return `<button class="btn primary sm mt-8 tcc-them" data-id="${UI.esc(m.id)}">${UI.icon('plus', 14)} Thêm vào album</button>`;
    };
    UI.modal(`
      <div class="muted small" style="line-height:1.6">
        Ảnh và video cô đã gửi kèm câu chuyện cho gia đình. Ảnh thêm vào được gắn thẻ
        các bé có trong ảnh, nên mỗi nhà vẫn chỉ thấy ảnh có con mình.
      </div>
      <div class="mt-14" id="tcc-ds" style="max-height:56vh;overflow-y:auto">
        ${muc.length ? muc.map(m => `
          <div class="list-row" style="align-items:flex-start;gap:12px">
            ${tep(m)}
            <div class="row-main">
              <div class="row-title">${UI.esc(m.hoTen)}</div>
              <div class="small" style="line-height:1.5">${UI.esc(m.cauChuyen)}</div>
              ${nut(m)}
            </div>
          </div>`).join('') : '<div class="muted small">Nhóm này chưa có câu chuyện nào được kể kèm ảnh hay video.</div>'}
      </div>
    `, 'Thêm từ câu chuyện đã kể');

    document.querySelectorAll('#tcc-ds .tcc-them').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        try {
          await API.post(`/api/albums/${encodeURIComponent(a.id)}/tu-cau-chuyen`, { tepId: b.dataset.id });
          UI.toast('Đã thêm ảnh vào album', 'success');
          UI.closeModal();
          App.route();
        } catch (err) {
          b.disabled = false;
          UI.toast(err.message, 'error');
        }
      };
    });
  },

  // GẮN THẺ NHIỀU ẢNH MỘT LƯỢT (Đ153 / AL-01).
  //
  // Đây là thứ đã hứa với nhà trường khi từ chối nhận diện khuôn mặt. Cô chụp
  // hai chục tấm trong một buổi, trong đó mười tấm cùng một nhóm bốn bé chơi
  // với nhau: gắn từng tấm là bốn chục lần bấm, gắn một lượt là bốn.
  //
  // CỘNG THÊM, KHÔNG GHI ĐÈ — xem chú thích đường API. Câu chữ trên màn phải
  // nói đúng điều đó, nếu không cô tưởng mình vừa đặt lại thẻ cho cả mấy tấm.
  async moGanNhieuAnh() {
    const a = this._detail;
    if (!a) return;
    let dsBe = [];
    try {
      dsBe = await API.get(`/api/students?classId=${encodeURIComponent(a.classId || '')}`);
    } catch (_) { dsBe = []; }
    const trongNhom = dsBe.filter(b => !a.classId || b.classId === a.classId);
    // Ảnh câu chuyện không gắn thẻ ở Album được (U22) — không đưa vào ô chọn.
    const ganDuoc = (a.photos || []).filter(p => !p.laAnhCauChuyen);

    UI.modal(`
      <div class="muted small" style="line-height:1.6">
        Chọn <b>những tấm</b> có cùng các bé, rồi chọn <b>các bé</b> ấy. Thẻ được
        <b>cộng thêm</b> vào từng tấm — thẻ cô đã gắn trước đó vẫn giữ nguyên.
      </div>
      ${ganDuoc.length < (a.photos || []).length ? `
        <div class="muted small mt-8" style="line-height:1.6">
          Ảnh đi kèm câu chuyện của một bé không có ở đây: muốn đổi bé, cô dùng "Ghi nhầm bé" ở Hành trình.
        </div>` : ''}
      <div class="section-label">Chọn ảnh</div>
      <div class="photo-grid" id="gn-anh">
        ${ganDuoc.map((p, i) => `
          <label class="photo" style="cursor:pointer">
            <div style="position:absolute;inset:0">${this.thumb(p, a.id)}</div>
            <input type="checkbox" class="gn-anh-o" value="${UI.esc(p.id)}"
              style="position:absolute;top:6px;left:6px;width:22px;height:22px;z-index:2">
            ${(p.beTrongAnh || []).length ? `<div class="photo-cap" style="pointer-events:none">👧 ${UI.esc(String((p.beTrongAnh || []).length))}</div>` : ''}
            <span hidden>${UI.esc(String(i))}</span>
          </label>`).join('')}
      </div>
      <div class="section-label">Chọn bé có trong những tấm đó</div>
      <div id="gn-be" style="max-height:32vh;overflow-y:auto">
        ${trongNhom.length ? trongNhom.map(b => `
          <label class="list-row" style="cursor:pointer">
            <input type="checkbox" class="gn-be-o" value="${UI.esc(b.id)}"
              style="width:20px;height:20px;flex:none;margin-right:10px">
            <div class="row-main"><div class="row-title">${UI.esc(b.name)}</div></div>
          </label>`).join('') : '<div class="muted small">Nhóm chưa có bé nào.</div>'}
      </div>
      <button class="btn primary block mt-14" id="gn-luu">${UI.icon('check', 18)} Gắn thẻ</button>
    `, 'Gắn thẻ nhiều ảnh');

    document.getElementById('gn-luu').onclick = async () => {
      const anh = [...document.querySelectorAll('#gn-anh .gn-anh-o:checked')].map(x => x.value);
      const be = [...document.querySelectorAll('#gn-be .gn-be-o:checked')].map(x => x.value);
      if (!anh.length) return UI.toast('Cô chọn ít nhất một ảnh nhé', 'error');
      if (!be.length) return UI.toast('Cô chọn ít nhất một bé nhé', 'error');
      try {
        const r = await API.put(`/api/albums/${encodeURIComponent(a.id)}/gan-the-nhieu-anh`,
          { photoIds: anh, studentIds: be });
        UI.toast(`Đã gắn ${r.soBe} bé vào ${r.soAnh} ảnh`, 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // ĐỔI AI XEM ĐƯỢC ALBUM (Đ153).
  //
  // Một chiều hẹp lại, một chiều mở rộng — và chiều mở rộng phải hỏi lại cô một
  // câu, vì nó làm hai chục gia đình bỗng thấy những tấm trước đó chỉ vài nhà
  // thấy. Xem chú thích đường API.
  moDoiCheDo() {
    const a = this._detail;
    if (!a) return;
    const dangLa = a.cheDo === 'theo-the' ? 'theo-the' : 'cong-khai';
    UI.modal(`
      <div class="field">
        <label>Ai xem được album này</label>
        <select id="dc-che-do">
          <option value="cong-khai" ${dangLa === 'cong-khai' ? 'selected' : ''}>Cả nhóm — mọi gia đình trong nhóm đều xem được</option>
          <option value="theo-the" ${dangLa === 'theo-the' ? 'selected' : ''}>Theo thẻ — gia đình chỉ thấy tấm có con mình được gắn thẻ</option>
        </select>
      </div>
      <div class="muted small" style="line-height:1.6">
        Luật đồng ý chia sẻ <b>không đổi</b>: một tấm có bé mà gia đình chưa đồng ý chia sẻ
        thì vẫn không hiện với nhà khác, dù album ở chế độ nào.
      </div>
      <div class="small mt-8" id="dc-canh" style="line-height:1.6;display:none;border-left:3px solid var(--warning);padding-left:10px"></div>
      <button class="btn primary block mt-14" id="dc-luu">${UI.icon('check', 18)} Lưu</button>
    `, 'Ai xem được album này');

    const o = document.getElementById('dc-che-do');
    const canh = document.getElementById('dc-canh');
    const veCanh = () => {
      const moRong = dangLa === 'theo-the' && o.value === 'cong-khai';
      canh.style.display = moRong ? '' : 'none';
      if (moRong) {
        canh.innerHTML = 'Đổi sang <b>Cả nhóm</b> thì mọi gia đình trong nhóm sẽ thấy '
          + 'những tấm trước đây chỉ vài nhà thấy. Cô xem lại giúp là đúng ý nhé.';
      }
    };
    o.onchange = veCanh;
    veCanh();

    document.getElementById('dc-luu').onclick = async () => {
      try {
        await API.put(`/api/albums/${encodeURIComponent(a.id)}/che-do`, { cheDo: o.value });
        UI.toast('Đã đổi chế độ album', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // Gắn thẻ bé có mặt trong một tấm ảnh.
  //
  // Đây là thứ quyết định ảnh hiện với nhà nào, nên nó phải nằm ngay trên tấm
  // ảnh, một lượt bấm là xong — cô đứng lớp không mở màn hình thứ ba để làm
  // việc này. Máy KHÔNG đoán thay bằng nhận diện khuôn mặt: chạy nhận diện
  // trên ảnh trẻ dưới 6 tuổi là tạo ra dữ liệu sinh trắc học của trẻ.
  async moGanThe(photoId) {
    const a = this._detail;
    if (!a) return;
    const anh = (a.photos || []).find(x => x.id === photoId);
    if (!anh) return;
    // Thẻ của ảnh câu chuyện quyết định nhà nào đọc được câu chuyện riêng (U22).
    if (anh.laAnhCauChuyen) {
      return UI.modal(`
        <div style="line-height:1.6">
          Ảnh này đi kèm câu chuyện cô kể riêng cho gia đình một bé, nên không đổi bé ở Album được.
        </div>
        <div class="muted small mt-8" style="line-height:1.6">
          Muốn đổi bé, cô dùng "Ghi nhầm bé" ở Hành trình nhé — tấm ảnh này được gỡ khỏi album cùng lúc,
          rồi cô kể lại cho đúng gia đình.
        </div>
      `, 'Ảnh của câu chuyện');
    }
    let dsBe = [];
    try {
      dsBe = await API.get(`/api/students?classId=${encodeURIComponent(a.classId || '')}`);
    } catch (_) { dsBe = []; }
    const trongNhom = dsBe.filter(b => !a.classId || b.classId === a.classId);
    const daGan = new Set((anh.beTrongAnh || []).map(b => b.id));

    UI.modal(`
      <div class="muted small" style="line-height:1.6">
        Chọn những bé <b>có mặt trong ảnh này</b>. Ảnh chỉ hiện với gia đình khác
        khi mọi bé trong ảnh đều có đồng ý chia sẻ — gia đình của chính bé thì
        luôn xem được ảnh của con mình.
      </div>
      <div class="mt-14" id="gt-ds" style="max-height:46vh;overflow-y:auto">
        ${trongNhom.length ? trongNhom.map(b => `
          <label class="list-row" style="cursor:pointer">
            <input type="checkbox" class="gt-be" value="${UI.esc(b.id)}" ${daGan.has(b.id) ? 'checked' : ''}
              style="width:20px;height:20px;flex:none;margin-right:10px">
            <div class="row-main"><div class="row-title">${UI.esc(b.name)}</div></div>
          </label>`).join('') : '<div class="muted small">Nhóm chưa có bé nào.</div>'}
      </div>
      <button class="btn primary block mt-14" id="gt-luu">${UI.icon('check', 18)} Lưu</button>
      <div class="hint mt-8">Bỏ chọn hết là gỡ thẻ khỏi ảnh.</div>
    `, 'Bé có trong ảnh');

    document.getElementById('gt-luu').onclick = async () => {
      const chon = [...document.querySelectorAll('#gt-ds .gt-be:checked')].map(x => x.value);
      try {
        await API.put(`/api/albums/${encodeURIComponent(a.id)}/photos/${encodeURIComponent(photoId)}/be`,
          { studentIds: chon });
        UI.toast(chon.length ? `Đã gắn ${chon.length} bé vào ảnh` : 'Đã gỡ thẻ khỏi ảnh', 'success');
        UI.closeModal();
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // Xem một ảnh phóng to.
  showPhoto(index) {
    const a = this._detail;
    if (!a || !a.photos[index]) return;
    const p = a.photos[index];
    UI.modal(`
      ${p.file
        // Video phóng to phải là <video>: nhét vào <img> là gia đình bấm vào
        // đoạn quay của con chỉ thấy một ô ảnh vỡ. Lưới bên ngoài đã phân
        // biệt đúng (this.laVideo) — màn phóng to dùng cùng một phép thử.
        ? (this.laVideo(p)
          ? `<video src="/api/albums/${UI.esc(a.id)}/photo/${UI.esc(p.id)}" controls playsinline${
            p.coBia ? ` poster="/api/albums/${UI.esc(a.id)}/photo/${UI.esc(p.id)}?bia=1"` : ''}
               style="width:100%;max-height:66vh;border-radius:14px;background:#000"></video>`
          : `<img src="/api/albums/${UI.esc(a.id)}/photo/${UI.esc(p.id)}" alt="${UI.esc(p.caption || '')}"
             style="width:100%;max-height:66vh;object-fit:contain;border-radius:14px;background:var(--bg-2)">`)
        : `<div style="height:260px;border-radius:14px;background:linear-gradient(135deg, ${UI.esc(p.g[0])}, ${UI.esc(p.g[1])});display:flex;align-items:center;justify-content:center;font-size:90px">${UI.esc(p.emoji)}</div>`}
      ${p.caption ? `<div class="center mt-14" style="font-weight:700">${UI.esc(p.caption)}</div>` : ''}
      <div class="muted small center mt-8">${UI.esc(a.title)} · ${UI.esc(UI.fmtDate(a.date, { weekday: false }))}</div>
      <div class="muted small center mt-8">${this.laVideo(p) ? 'Video' : 'Ảnh'} ${index + 1} / ${a.photos.length}</div>
    `, this.laVideo(p) ? 'Xem video' : 'Xem ảnh');
  },

  // ================= Tạo album =================
  openCreate() {
    this._pending = [];
    this._dangDo = null;
    this._phien = {};   // lượt mở form này — xem `handleFiles`
    const nhom = this._nhomTao || [];
    UI.modal(`
      ${nhom.length > 1 ? `
      <div class="field">
        <label for="al-nhom">Nhóm lớp</label>
        <select id="al-nhom">
          <option value="">— Chọn nhóm lớp —</option>
          ${nhom.map(n => `<option value="${UI.esc(n.id)}">${UI.esc(n.name)}</option>`).join('')}
        </select>
      </div>` : ''}
      <div class="field">
        <label>Tên album</label>
        <input id="al-title" placeholder="Ví dụ: Hoạt động trải nghiệm tháng này">
      </div>
      <div class="field">
        <label>Mô tả</label>
        <textarea id="al-desc" placeholder="Đôi dòng giới thiệu về album gửi tới phụ huynh..."></textarea>
      </div>
      <div class="field">
        <label>Ai xem được</label>
        <select id="al-che-do">
          <option value="cong-khai">Cả nhóm — mọi gia đình trong nhóm đều xem được</option>
          <option value="theo-the">Theo thẻ — gia đình chỉ thấy tấm có con mình được gắn thẻ</option>
        </select>
        <div class="hint">Ảnh chung (sự kiện, dã ngoại) thì chọn <b>Cả nhóm</b>: gia đình nhận thông báo ngay,
          cô không phải gắn thẻ từng tấm. Ảnh riêng từng bé thì chọn <b>Theo thẻ</b>: cô gắn thẻ bé
          nào, nhà bé đó được báo và chỉ thấy tấm của con mình.</div>
      </div>
      ${this.pickerMarkup()}
      <button class="btn primary block mt-14" id="al-submit">${UI.icon('plus', 18)} Đăng album</button>
    `, 'Tạo album mới');
    this.bindPicker();
    document.getElementById('al-submit').onclick = () => this.submitCreate();
  },

  // ================= Thêm ảnh vào album có sẵn =================
  openAddPhotos() {
    this._pending = [];
    this._dangDo = null;
    this._phien = {};
    UI.modal(`
      ${this.pickerMarkup()}
      <button class="btn primary block mt-14" id="al-submit">${UI.icon('plus', 18)} Tải ảnh lên</button>
    `, 'Thêm ảnh vào album');
    this.bindPicker();
    document.getElementById('al-submit').onclick = () => this.submitAddPhotos();
  },

  // Khối chọn ảnh dùng chung cho cả hai màn hình trên.
  pickerMarkup() {
    return `
      <div class="field">
        <label>Ảnh và video</label>
        <input type="file" id="al-file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" multiple style="display:none">
        <button class="btn outline block" id="al-pick">📷 Chọn ảnh hoặc video từ máy</button>
        <div class="hint" id="al-pick-goi-y">
          Chọn được nhiều tệp cùng lúc. ${this.LOI_QUAY_RO}
          Ảnh tự thu nhỏ trước khi gửi. <b>Video lớn phải nén trên máy của cô</b>, mất
          khoảng bằng độ dài video — cô quay khoảng 10–20 giây, hoặc cắt ngắn trên điện
          thoại trước khi chọn, thì gửi nhanh nhất.
        </div>
        <div id="al-nen" class="mt-14"></div>
        <div id="al-preview" class="mt-14"></div>
      </div>`;
  },

  // Trần số ảnh và video của một album, PHẢI khớp `MAX_PHOTOS_PER_ALBUM` của
  // máy chủ. Đếm trước khi gửi lô nào: để máy chủ chặn ở lô giữa chừng thì
  // album đã tạo dở rồi.
  TOI_DA_ANH: 60,

  loiQuaTran(soChon, conCho) {
    if (soChon <= conCho) return '';
    if (conCho <= 0) return `Album đã đủ ${this.TOI_DA_ANH} ảnh — cô tạo album mới cho phần này nhé`;
    return `Mỗi album tối đa ${this.TOI_DA_ANH} ảnh và video, album này còn chỗ cho ${conCho} — cô bỏ bớt ${soChon - conCho} rồi gửi nhé`;
  },

  // Trần dung lượng video, PHẢI khớp với `MAX_VIDEO_BYTES` của máy chủ.
  // Bài canh đối chiếu hai con số này với nhau.
  TRAN_VIDEO: 25 * 1024 * 1024,

  // Chất lượng bản nén (Đ260f, chủ dự án 25/11: mặc định 480px, 15 khung/giây
  // của `UI.nenVideo` "chất lượng rất kém"). 720px, 24 khung/giây vẫn vừa trần
  // 25 MB cho đoạn 3–5 phút vì ngân sách bit chia theo độ dài thật.
  CANH_VIDEO: 720,
  KHUNG_VIDEO: 24,
  // Trần bitrate hình: mặc định 900 kbps của UI.nenVideo làm đoạn ~1 phút ở
  // 720p vẫn vỡ khối. 2,5 Mbps cho hình rõ; đoạn dài hơn thì ngân sách theo
  // độ dài tự hạ xuống cho vừa trần 25 MB.
  BIT_VIDEO: 2500000,

  // VIDEO QUAY NGAY TRONG APP BỊ MỜ (Đ264d, phản hồi trường 01/12). Bấm chọn
  // tệp rồi "Quay video" thì iPhone mở máy ảnh ở mức "Medium" (~480x360):
  // Safari không đặt chất lượng cho máy ảnh của ô chọn tệp, trang web không
  // đổi được. Video chọn từ thư viện ảnh thì là bản gốc 1080p/4K. Nên lời gợi
  // ý chỉ cách quay rõ nét thay vì mời quay trực tiếp, và video nào có cạnh
  // ngắn dưới `CANH_RO` điểm ảnh thì nhắc ngay dưới ô xem trước.
  LOI_QUAY_RO: 'Video rõ nét nhất khi cô quay bằng <b>ứng dụng Camera</b> của điện thoại trước, '
    + 'rồi bấm nút này chọn từ <b>thư viện ảnh</b> — quay ngay trong app thì điện thoại tự hạ chất lượng.',
  LOI_NGUON_THAP: 'Đoạn phim này điện thoại quay ở chất lượng thấp nên xem sẽ hơi mờ. Lần sau cô quay bằng '
    + 'ứng dụng Camera trước rồi chọn video từ thư viện ảnh — hình sẽ rõ nét.',
  CANH_RO: 720,

  // Trần ĐỘ DÀI video. Nhà trường xin 3–5 phút; 6 phút rưỡi là chừa dư cho
  // đoạn quay lố mấy giây, mà vẫn chặn được đoạn nửa tiếng quay quên tắt.
  TOI_DA_GIAY_VIDEO: 390,

  // Đọc tệp thành data URL, KHÔNG nén. Chỉ dùng cho video đã đủ nhỏ.
  docTep(f) {
    return new Promise((ok, that) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = () => that(new Error('Không đọc được tệp'));
      r.readAsDataURL(f);
    });
  },

  // VIDEO 3–5 PHÚT: NÉN TRÊN MÁY CỦA CÔ RỒI MỚI GỬI (Đ150).
  //
  // Nhà trường 10/09: *"ok chấp nhận giảm chất lượng video để có thể upload
  // video 3-5 phút"*.
  //
  // Việc nén mất đúng bằng độ dài đoạn phim — trình duyệt không có đường nào
  // nhanh hơn thời gian thật (xem chú thích `UI.nenVideo`). Nên trước khi bắt
  // đầu, HỎI CÔ MỘT CÂU kèm con số phút phải chờ, thay vì lẳng lặng chiếm máy
  // của cô bốn phút rồi để cô đoán xem app có treo không.
  //
  // HỎI VÀ HIỆN TIẾN ĐỘ NGAY TRONG FORM, KHÔNG MỞ HỘP MỚI (Đ260f, góp ý 18/11:
  // *"up xong thì không thấy đâu cả"*). Bản trước mở hai hộp bằng `UI.modal`,
  // mà `UI.modal` luôn đóng hộp đang mở — tức là chính form "Tạo album" / "Thêm
  // ảnh" với tên, mô tả và ô xem trước. Nén xong, video rơi vào danh sách chờ
  // của một form không còn nữa. Nay mọi thứ nằm trong khối #al-nen của form.
  //
  // `conMo()` trả lời "form của lượt chọn tệp này còn mở không". Cô đóng form
  // giữa chừng thì việc nén dừng (qua `huy`) và kết quả bị bỏ, không đổ vào
  // form mở sau. Nhiều video lớn thì hỏi một lần, nén lần lượt từng video.
  async nenLanLuot(ds, conMo) {
    const khoi = document.getElementById('al-nen');
    if (!khoi) return;
    // Form đã khoá từ đầu lượt chọn tệp (`handleFiles`), mở lại khi lượt xong.
    let dung = false;
    try {
      khoi.innerHTML = '<div class="muted small">Đang đọc độ dài video…</div>';
      const doDai = await Promise.all(ds.map(f => this.doDoDaiVideo(f)));
      if (!conMo()) return;
      if (!await this.hoiTruocKhiNen(khoi, ds, doDai)) return;
      for (let i = 0; i < ds.length && !dung; i += 1) {
        const f = ds[i];
        khoi.innerHTML = `
          <div style="border-left:4px solid var(--info);padding:10px 12px;border-radius:10px;background:var(--bg-2)">
            <div style="font-weight:700">⏳ Đang nén video</div>
            <div class="muted small" style="word-break:break-all">${ds.length > 1 ? `Video ${i + 1}/${ds.length} · ` : ''}${UI.esc(f.name)}</div>
            <progress id="al-nen-thanh" value="0" max="1" style="width:100%;margin-top:10px"></progress>
            <div class="small" id="al-nen-dongho">Đang chuẩn bị…</div>
            <div class="muted small mt-8" style="line-height:1.6">
              Xin cô để nguyên màn hình này tới khi xong — video sẽ hiện ngay bên dưới.
            </div>
            <button class="btn outline block mt-8" id="al-nen-dung">Dừng lại</button>
          </div>`;
        const nutDung = document.getElementById('al-nen-dung');
        if (nutDung) {
          nutDung.onclick = () => {
            dung = true;
            nutDung.disabled = true;
            nutDung.textContent = 'Đang dừng…';
          };
        }
        try {
          const video = await UI.nenVideo(f, {
            tranByte: this.TRAN_VIDEO,
            canhToiDa: this.CANH_VIDEO,
            khung: this.KHUNG_VIDEO,
            bitToiDa: this.BIT_VIDEO,
            toiDaGiay: this.TOI_DA_GIAY_VIDEO,
            huy: () => dung || !conMo(),
            tien: ({ giay, tongGiay }) => {
              const dongHo = document.getElementById('al-nen-dongho');
              if (dongHo) dongHo.textContent = `${this.phutGiay(giay)} / ${this.phutGiay(tongGiay)}`;
              const thanh = document.getElementById('al-nen-thanh');
              if (thanh && tongGiay > 0) { thanh.max = tongGiay; thanh.value = giay; }
            },
          });
          if (!conMo()) return;
          this._pending.push({ video, caption: '', name: f.name, laVideo: true, xemTruoc: this.xemTruocTep(f) });
          this.renderPreview();
        } catch (err) {
          if (!conMo()) return;   // cô đã đóng form: không báo gì thêm
          if (dung) {
            UI.toast('Đã dừng nén video. Ảnh và video đã xong vẫn còn trong danh sách.');
            break;
          }
          UI.toast(this.loiNen(err, f), 'error');
        }
      }
    } finally {
      if (conMo()) khoi.innerHTML = '';
    }
  },

  // Hỏi cô trước khi nén, ngay trong form. Trả về true nếu cô đồng ý nén.
  hoiTruocKhiNen(khoi, ds, doDai) {
    const tong = doDai.every(g => g > 0) ? doDai.reduce((a, g) => a + g, 0) : null;
    const soMB = Math.max(1, Math.round(ds.reduce((a, f) => a + f.size, 0) / 1048576));
    const uoc = this.uocLuongNen(tong);
    const dau = ds.length === 1
      ? `${tong ? `Video dài ${this.phutGiay(tong)}` : `Video nặng ${soMB} MB`} — nén mất ${uoc}, cô giữ màn hình mở nhé`
      : `${ds.length} video${tong ? ` dài tổng cộng ${this.phutGiay(tong)}` : ''} — máy nén lần lượt từng video, `
        + `mất ${uoc}, cô giữ màn hình mở nhé`;
    khoi.innerHTML = `
      <div style="border-left:4px solid var(--info);padding:10px 12px;border-radius:10px;background:var(--bg-2)">
        <div style="font-weight:700">🎬 ${UI.esc(dau)}</div>
        <div class="muted small mt-8" style="line-height:1.7">
          Video nặng ${UI.esc(String(soMB))} MB nên máy sẽ <b>nén nhỏ lại</b> ngay trên máy của cô rồi
          mới gửi. Đổi lại <b>hình sẽ mờ hơn</b> bản gốc; bản gốc trong máy cô <b>không bị đụng tới</b>.
          Nén mất <b>khoảng đúng bằng độ dài đoạn phim</b>. Trong lúc đó xin cô
          <b>để nguyên màn hình này</b>, đừng khoá máy hay chuyển sang app khác.
          ${!tong || tong > 60 ? `<br>Video dài thì cô <b>cắt bớt ngay trên điện thoại</b> (mở video trong
          thư viện ảnh, bấm <b>Sửa</b>) rồi chọn lại — nén và gửi sẽ nhanh hơn nhiều.` : ''}
        </div>
        <button class="btn primary block mt-14" id="al-nen-ok">Nén và gửi</button>
        <button class="btn outline block mt-8" id="al-nen-thoi">${ds.length > 1 ? 'Bỏ qua các video này' : 'Bỏ qua video này'}</button>
      </div>`;
    return new Promise((xong) => {
      const ok = document.getElementById('al-nen-ok');
      const thoi = document.getElementById('al-nen-thoi');
      if (!ok || !thoi) { xong(false); return; }
      ok.onclick = () => xong(true);
      thoi.onclick = () => xong(false);
    });
  },

  // Khoá nút đăng và nút chọn tệp trong lúc đọc tệp, hỏi và nén: đăng lúc này là đăng
  // thiếu video, chọn thêm lúc này là hai lượt nén giành nhau một khối #al-nen.
  khoaForm(khoa) {
    for (const id of ['al-submit', 'al-pick']) {
      const nut = document.getElementById(id);
      if (nut) nut.disabled = khoa;
    }
  },

  // Đọc độ dài video trước khi nén, để nói trước với cô phải chờ bao lâu.
  // Không đọc được thì trả null — câu dặn chuyển sang lời chung.
  //
  // Tệp webm (kể cả tệp trình duyệt thu ra) thường không khai độ dài: tua tới
  // một mốc rất xa thì trình duyệt buộc phải đo — cùng cách `UI.nenVideo` làm.
  doDoDaiVideo(f) {
    return new Promise((ok) => {
      let url;
      try { url = URL.createObjectURL(f); } catch (_) { ok(null); return; }
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      let hen = null;
      const tra = (g) => {
        if (!url) return;
        clearTimeout(hen);
        URL.revokeObjectURL(url);
        url = null;
        ok(Number.isFinite(g) && g > 0 ? g : null);
      };
      hen = setTimeout(() => tra(null), 5000);
      v.onerror = () => tra(null);
      v.ondurationchange = () => { if (Number.isFinite(v.duration) && v.duration > 0) tra(v.duration); };
      v.onloadedmetadata = () => {
        if (Number.isFinite(v.duration) && v.duration > 0) { tra(v.duration); return; }
        try { v.currentTime = 1e6; } catch (_) { tra(null); }
      };
      v.src = url;
    });
  },

  // Cạnh ngắn (điểm ảnh, đã xoay) của video trong máy; không đọc được thì null.
  doCanhNgan(f) {
    return new Promise((ok) => {
      let url;
      try { url = URL.createObjectURL(f); } catch (_) { ok(null); return; }
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      const tra = (n) => {
        if (!url) return;
        clearTimeout(hen);
        URL.revokeObjectURL(url);
        url = null;
        ok(n > 0 ? n : null);
      };
      const hen = setTimeout(() => tra(null), 5000);
      v.onerror = () => tra(null);
      v.onloadedmetadata = () => tra(Math.min(v.videoWidth, v.videoHeight));
      v.src = url;
    });
  },

  phutGiay(g) {
    const s = Math.max(0, Math.floor(Number(g) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  },

  // "nén mất …": nén chạy theo thời gian thật, cộng chút thời gian đọc tệp.
  uocLuongNen(giay) {
    if (!giay) return 'khoảng đúng bằng độ dài video';
    if (giay < 50) return 'chưa tới 1 phút';
    const lo = Math.max(1, Math.floor(giay / 60));
    return `khoảng ${lo}–${lo + 1} phút`;
  },

  // Máy không nén được thì nói bằng tiếng của trường. UI.nenVideo ném mã
  // KHONG_NEN_DUOC — không để lọt một chữ tiếng Anh nào ra màn hình của cô.
  loiNen(err, f) {
    if (err && err.message === 'KHONG_NEN_DUOC') {
      return 'Máy này chưa nén được video. Cô quay đoạn ngắn hơn '
        + `(dưới ${Math.round(this.TRAN_VIDEO / 1048576)} MB) giúp trường nhé.`;
    }
    return err && err.message ? err.message : `Không nén được video "${f.name}"`;
  },

  // "2 ảnh, 1 video" — lời báo và dòng đếm không gọi video là ảnh.
  demLoai(ds) {
    const video = (ds || []).filter(p => p && p.laVideo).length;
    const anh = (ds || []).length - video;
    const phan = [];
    if (anh || !video) phan.push(`${anh} ảnh`);
    if (video) phan.push(`${video} video`);
    return phan.join(', ');
  },

  bindPicker() {
    const input = document.getElementById('al-file');
    const nut = document.getElementById('al-pick');
    if (!input || !nut) return;
    nut.onclick = () => input.click();
    input.onchange = () => this.handleFiles(input.files);
    const phien = this._phien;
    this.coNenMayChu().then((co) => {
      const goiY = document.getElementById('al-pick-goi-y');
      if (!co || !goiY || this._phien !== phien) return;
      goiY.innerHTML = `Chọn được nhiều tệp cùng lúc. ${this.LOI_QUAY_RO} `
        + 'Ảnh tự thu nhỏ trước khi gửi. <b>Video gửi nguyên bản lên máy chủ</b> để máy chủ xử lý lại '
        + '(720p) — video dài thì gửi lâu hơn, cô giữ màn hình mở tới khi xong.';
    });
  },

  // MÁY CHỦ CÓ NÉN VIDEO ĐƯỢC KHÔNG (Đ260f) — hỏi một lần cho mỗi lượt mở form.
  // Máy chủ chưa cài ffmpeg, hay hỏi không được, thì đi đúng đường cũ: nén
  // trên máy của cô (`nenLanLuot`) như trước giờ.
  coNenMayChu() {
    const phien = this._phien || (this._phien = {});
    if (!phien.coNen) {
      phien.coNen = API.get('/api/albums/video/co-nen').then(r => !!(r && r.coNen)).catch(() => false);
    }
    return phien.coNen;
  },

  // "12 / 48 MB" — tệp nhỏ thì một số lẻ, để thanh chữ không đứng ở "0 / 0".
  soMB(b, tong) {
    const mb = x => (tong < 10 * 1048576 ? (x / 1048576).toFixed(1).replace('.', ',') : String(Math.round(x / 1048576)));
    return `${mb(b)} / ${mb(tong)} MB`;
  },

  // GỬI VIDEO GỐC LÊN MÁY CHỦ NÉN (Đ260f, chủ dự án 25/11). Mọi video, kể cả
  // video nhỏ: bản nén trên iPhone rất mờ. Tiến độ nằm NGAY TRONG form, như
  // `nenLanLuot` (Đ260f, góp ý 18/11) — không mở hộp mới, không mất chữ đã gõ.
  // Đóng form giữa chừng thì `huy` trả true: lượt bị bỏ trên máy chủ, kết quả
  // không đổ vào form mở sau.
  async guiLenMayChu(ds, conMo) {
    const khoi = document.getElementById('al-nen');
    if (!khoi) return;
    let dung = false;
    try {
      for (let i = 0; i < ds.length && !dung; i += 1) {
        const f = ds[i];
        khoi.innerHTML = `
          <div style="border-left:4px solid var(--info);padding:10px 12px;border-radius:10px;background:var(--bg-2)">
            <div style="font-weight:700" id="al-nen-tieu-de">⏳ Đang gửi video lên máy chủ</div>
            <div class="muted small" style="word-break:break-all">${ds.length > 1 ? `Video ${i + 1}/${ds.length} · ` : ''}${UI.esc(f.name)}</div>
            <progress id="al-nen-thanh" value="0" max="1" style="width:100%;margin-top:10px"></progress>
            <div class="small" id="al-nen-dongho">Đang gửi ${UI.esc(this.soMB(0, f.size))}</div>
            <div class="muted small mt-8" style="line-height:1.6" id="al-nen-loi-dan">
              Xin cô để nguyên màn hình này tới khi xong — video sẽ hiện ngay bên dưới.
            </div>
            <button class="btn outline block mt-8" id="al-nen-dung">Dừng lại</button>
          </div>`;
        const nutDung = document.getElementById('al-nen-dung');
        if (nutDung) {
          nutDung.onclick = () => {
            dung = true;
            nutDung.disabled = true;
            nutDung.textContent = 'Đang dừng…';
          };
        }
        const ve = (id, chu) => { const o = document.getElementById(id); if (o) o.textContent = chu; };
        const thanh = (gt, td) => { const o = document.getElementById('al-nen-thanh'); if (o) { o.max = td; o.value = gt; } };
        const canhNgan = this.doCanhNgan(f);
        try {
          const kq = await UI.guiVideoMayChu(f, {
            tienTo: '/api/albums/video',
            huy: () => dung || !conMo(),
            tien: ({ daGui, tong }) => {
              ve('al-nen-dongho', `Đang gửi ${this.soMB(daGui, tong)}`);
              thanh(daGui, tong || 1);
            },
            dangNen: ({ tienDo }) => {
              ve('al-nen-tieu-de', '✨ Máy chủ đang xử lý video…');
              ve('al-nen-dongho', '(thường bằng độ dài đoạn phim hoặc nhanh hơn)');
              ve('al-nen-loi-dan', 'Đã gửi xong. Xin cô để nguyên màn hình này — video sẽ hiện ngay bên dưới.');
              thanh(tienDo, 1);
            },
          });
          if (!conMo()) return;
          if (!kq.coNen) {
            // Máy chủ vừa thôi nén được (hiếm): đi đường cũ cho video này.
            if (f.size <= this.TRAN_VIDEO) this._pending.push({ video: await this.docTep(f), caption: '', name: f.name, laVideo: true, xemTruoc: this.xemTruocTep(f) });
            else await this.nenLanLuot([f], conMo);
          } else {
            const canh = await canhNgan;
            this._pending.push({
              videoDaNen: kq.maTep, caption: '', name: f.name, laVideo: true, xemTruoc: this.xemTruocTep(f),
              nguonThap: !!canh && canh < this.CANH_RO,
            });
          }
          this.renderPreview();
        } catch (err) {
          if (!conMo()) return;   // cô đã đóng form: không báo gì thêm
          if (dung) {
            UI.toast('Đã dừng gửi video. Ảnh và video đã xong vẫn còn trong danh sách.');
            break;
          }
          UI.toast(err && err.message ? err.message : `Chưa gửi được video "${f.name}"`, 'error');
        }
      }
    } finally {
      if (conMo()) khoi.innerHTML = '';
    }
  },

  // Đọc ảnh người dùng chọn, thu nhỏ rồi đưa vào danh sách chờ.
  //
  // Ảnh và video nhỏ vào danh sách ngay; video lớn phải nén thì để sau cùng,
  // nén lần lượt, mỗi video xong là hiện ngay ở ô xem trước.
  async handleFiles(fileList) {
    const files = [...(fileList || [])];
    const input = document.getElementById('al-file');
    if (input) input.value = ''; // cho phép chọn lại đúng tệp đó
    if (!files.length) return;

    const phien = this._phien;
    const conMo = () => this._phien === phien && !!document.getElementById('al-preview');
    const khoi = document.getElementById('al-nen');
    // Khoá nút chọn tệp và nút đăng ngay từ đầu tới khi xong cả lượt (kể cả
    // lúc hỏi nén): chọn thêm lúc đang đọc ảnh là lượt sau vẽ đè khối #al-nen
    // của lượt trước, câu hỏi nén biến mất và form khoá mãi.
    this.khoaForm(true);
    try {
      if (khoi) khoi.innerHTML = '<div class="muted small">Đang xử lý ảnh…</div>';

      const canNen = [];
      const guiMayChu = [];
      for (const f of files) {
        // VIDEO: KHÔNG NÉN ĐƯỢC, NÊN CHẶN NGAY Ở ĐÂY.
        //
        // Máy chủ cũng chặn, nhưng chặn ở đây thì cô biết ngay lúc chọn tệp —
        // thay vì đứng chờ tải lên 25 MB qua 4G rồi mới nhận câu từ chối.
        // iPhone quay ra .mov (video/quicktime): cùng họ hộp `ftyp` với MP4, máy
        // chủ nhận và lưu thành .mp4 — chặn nó ở đây là chặn gần hết máy iPhone.
        if (/^video\/(mp4|webm|quicktime)$/.test(f.type)) {
          // Máy chủ nén được (Đ260f): mọi video gửi nguyên bản, sau ảnh.
          if (await this.coNenMayChu()) { guiMayChu.push(f); continue; }
          if (!conMo()) return;
          if (f.size > this.TRAN_VIDEO) { canNen.push(f); continue; }
          try {
            const video = await this.docTep(f);
            if (!conMo()) return;
            this._pending.push({ video, caption: '', name: f.name, laVideo: true, xemTruoc: this.xemTruocTep(f) });
          } catch (err) {
            UI.toast(err && err.message ? err.message : `Không đọc được video "${f.name}"`, 'error');
          }
          continue;
        }
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) {
          UI.toast(`Bỏ qua "${f.name}" — chỉ nhận ảnh JPG, PNG, WebP và video MP4, WebM`, 'error');
          continue;
        }
        try {
          const dataUrl = await UI.nenAnh(f, { canhToiDa: 1600 });
          if (!conMo()) return;
          this._pending.push({ dataUrl, caption: '', name: f.name });
        } catch (_) {
          UI.toast(`Không đọc được ảnh "${f.name}"`, 'error');
        }
      }

      if (!conMo()) return;
      if (khoi) khoi.innerHTML = '';
      this.renderPreview();
      if (canNen.length) await this.nenLanLuot(canNen, conMo);
      if (guiMayChu.length) await this.guiLenMayChu(guiMayChu, conMo);
    } finally {
      if (conMo()) this.khoaForm(false);
    }
  },



  // Địa chỉ `blob:` của tệp video trong máy, chỉ để vẽ khung đầu ở ô xem
  // trước. Không gửi lên máy chủ (máy chủ chỉ đọc `video` / `videoDaNen`).
  xemTruocTep(f) {
    try { return URL.createObjectURL(f); } catch (_) { return ''; }
  },

  renderPreview() {
    const zone = document.getElementById('al-preview');
    if (!zone) return;
    if (!this._pending.length) {
      zone.innerHTML = '<div class="muted small">Chưa chọn ảnh nào.</div>';
      return;
    }
    zone.innerHTML = this._pending.map((p, i) => `
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px">
        ${p.laVideo
          // Khung đầu của chính đoạn phim cô vừa chọn (R4-B6), đọc từ tệp trong
          // máy (`blob:` — CSP cho phép ở media-src, `data:` thì không). Không
          // có tệp thì giữ ô đen như trước.
          ? this.oXemTruocVideo(p, i)
          : `<img src="${p.dataUrl}" alt="" style="width:56px;height:56px;flex:none;border-radius:10px;object-fit:cover">`}
        <input class="al-cap" data-i="${i}" value="${UI.esc(p.caption)}" placeholder="${p.laVideo ? 'Chú thích video' : 'Chú thích ảnh'} (không bắt buộc)">
        <button class="btn outline sm" style="flex:none;padding:9px 11px" title="${p.laVideo ? 'Bỏ video này' : 'Bỏ ảnh này'}"
          onclick="App.views.albums.removePending(${i})">${UI.icon('x', 16)}</button>
      </div>${p.nguonThap ? `<div class="hint al-nguon-thap" style="margin:-4px 0 10px">${UI.esc(this.LOI_NGUON_THAP)}</div>` : ''}`).join('') +
      `<div class="muted small">Đã chọn ${UI.esc(this.demLoai(this._pending))}.</div>`;

    // Ghi nhớ chú thích ngay khi gõ để không mất khi danh sách vẽ lại.
    zone.querySelectorAll('.al-cap').forEach(inp => {
      inp.oninput = () => { this._pending[Number(inp.dataset.i)].caption = inp.value; };
    });
    zone.querySelectorAll('.al-o-xem').forEach(o => this.ganOXemTruoc(o, this._pending[Number(o.dataset.i)]));
  },

  // Ô XEM TRƯỚC CỦA MỘT VIDEO TRONG FORM (Đ262a, phiếu thử 27/11 A19).
  //
  // iPhone không vẽ khung đầu của `<video preload="metadata">` — ô trống, cô
  // tưởng video chưa lên. Video máy chủ đã nén thì có sẵn ẢNH BÌA máy chủ dựng
  // (đúng chiều, không phụ thuộc trình duyệt): dùng nó. Không có (đường cũ,
  // hay ảnh bìa hỏng) thì quay về khung đầu của tệp trong máy, nhưng bảo trình
  // duyệt tải hẳn (`auto`) và tua tới 0,1 giây sau khi đọc xong kích thước.
  // Ô đứng theo đúng tỉ lệ của video — video dọc là ô dọc, không ép vuông.
  oXemTruocVideo(p, i) {
    const bia = p.videoDaNen && !p.biaHong ? `/api/albums/video/${encodeURIComponent(p.videoDaNen)}/bia` : '';
    const coTiLe = p.tiLe ? `height:auto;aspect-ratio:${p.tiLe};max-height:100px` : 'height:56px';
    const ben = bia
      ? `<img class="al-xem-truoc-bia" src="${UI.esc(bia)}" alt="" style="width:100%;height:100%;object-fit:contain">`
      : p.xemTruoc
        ? `<video class="al-xem-truoc" src="${UI.esc(p.xemTruoc)}#t=0.1" muted playsinline preload="auto" style="width:100%;height:100%;object-fit:contain"></video>`
        : '🎬';
    return `<div class="al-o-xem" data-i="${i}" style="width:56px;${coTiLe};flex:none;border-radius:10px;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;overflow:hidden;position:relative">${
      ben}${bia || p.xemTruoc ? '<span aria-hidden="true" style="position:absolute;font-size:16px">▶</span>' : ''}</div>`;
  },

  ganOXemTruoc(o, p) {
    if (!o || !p) return;
    const datTiLe = (w, h) => {
      if (!w || !h) return;
      p.tiLe = `${w} / ${h}`;
      o.style.height = 'auto';
      o.style.aspectRatio = p.tiLe;
      o.style.maxHeight = '100px';
    };
    const im = o.querySelector('img');
    if (im) {
      const xong = () => datTiLe(im.naturalWidth, im.naturalHeight);
      if (im.complete && im.naturalWidth) xong(); else im.onload = xong;
      im.onerror = () => { p.biaHong = true; this.renderPreview(); };
    }
    const v = o.querySelector('video');
    if (v) {
      v.addEventListener('loadedmetadata', () => {
        datTiLe(v.videoWidth, v.videoHeight);
        try { if (v.currentTime < 0.05) v.currentTime = Math.min(0.1, (v.duration || 1) / 2); } catch (_) { /* tua không được thì để khung đầu */ }
      }, { once: true });
    }
  },

  removePending(i) {
    const [bo] = this._pending.splice(i, 1);
    if (bo && bo.xemTruoc) { try { URL.revokeObjectURL(bo.xemTruoc); } catch (_) { /* đã thu */ } }
    this.renderPreview();
  },

  // Gửi ảnh theo từng nhóm nhỏ để không vượt giới hạn dung lượng mỗi lần gửi.
  // GOM LÔ: ba ảnh một lượt, NHƯNG VIDEO THÌ MỘT MÌNH MỘT LƯỢT.
  //
  // Thân yêu cầu của máy chủ là 12 MB, riêng đường tải video 40 MB. Ba tấm ảnh
  // đã nén thì thừa sức lọt; hai video 25 MB thì base64 lên hơn 66 MB và bị
  // Express từ chối bằng một lỗi trơ trước khi tới mã của ta.
  //
  // Bản đầu để nguyên `BATCH = 3` cho cả hai loại. Bắt được khi đọc lại
  // `server.js` trước lúc commit, chứ không phải khi cô đứng ở sân trường.
  chiaLo(photos) {
    const lo = [];
    let hienTai = [];
    for (const p of photos) {
      if (p && p.laVideo) {
        if (hienTai.length) { lo.push(hienTai); hienTai = []; }
        lo.push([p]);
        continue;
      }
      hienTai.push(p);
      if (hienTai.length === 3) { lo.push(hienTai); hienTai = []; }
    }
    if (hienTai.length) lo.push(hienTai);
    return lo;
  },

  async uploadInBatches(photos, sendBatch, onProgress) {
    let sent = 0;
    for (const batch of this.chiaLo(photos)) {
      await sendBatch(batch);
      sent += batch.length;
      if (onProgress) onProgress(sent, photos.length);
    }
    return sent;
  },

  setSubmitting(text) {
    const btn = document.getElementById('al-submit');
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = text;
  },

  // LÔ HỎNG GIỮA CHỪNG (Đ289 lien-lac-4). Lô đầu đã tạo album trên máy chủ,
  // nên lần bấm lại KHÔNG được gọi tạo album nữa: nhớ album đó trong
  // `_dangDo`, bỏ khỏi hộp soạn những tấm đã lên, và gửi tiếp phần còn lại.
  // Quên đi là mọi gia đình trong nhóm thấy hai album trùng tên, nhận báo hai
  // lần; video máy chủ đã nén thì gửi lại bị từ chối là "đã đăng rồi".
  async submitCreate() {
    const title = document.getElementById('al-title').value.trim();
    const description = document.getElementById('al-desc').value.trim();
    if (!title) return UI.toast('Cô nhập tên album giúp nhé', 'error');
    if (!this._pending.length) return UI.toast('Cô chọn ít nhất 1 ảnh nhé', 'error');
    // Có ô chọn nhóm thì phải chọn: đoán thay là đăng ảnh của trẻ vào nhầm nhóm.
    const oNhom = document.getElementById('al-nhom');
    const classId = oNhom ? oNhom.value : '';
    if (oNhom && !classId) return UI.toast('Vui lòng chọn nhóm lớp cho album này', 'error');
    const daCo = this._dangDo ? this._dangDo.daLen.length : 0;
    const quaTran = this.loiQuaTran(this._pending.length, this.TOI_DA_ANH - daCo);
    if (quaTran) return UI.toast(quaTran, 'error');

    const photos = this._pending.slice();
    const tong = daCo + photos.length;
    try {
      this.setSubmitting('Đang tải ảnh lên…');
      let rest = photos;
      if (!this._dangDo) {
        // Tạo album với nhóm đầu, phần còn lại gửi bổ sung sau.
        // Nhóm đầu lấy theo đúng luật chia lô ở trên — nếu không thì lượt tạo
        // album có thể ôm ba video cùng lúc và vỡ thân yêu cầu.
        const first = this.chiaLo(photos)[0] || [];
        const cheDo = (document.getElementById('al-che-do') || {}).value || 'cong-khai';
        const album = await API.post('/api/albums', { title, description, cheDo, photos: first, ...(classId ? { classId } : {}) });
        // Nhóm có gia đình đã rút đồng ý (Đ262a): tấm chưa gắn tên bé chưa hiện
        // với gia đình nào, và cũng không nhà nào được báo — nói ngay cho cô.
        this._dangDo = { albumId: album.id, daLen: first.slice(), tamAn: album.nhacGanThe ? first.slice() : [] };
        rest = photos.slice(first.length);
      }
      const d = this._dangDo;

      if (rest.length) {
        await this.uploadInBatches(
          rest,
          async (batch) => {
            const r = await API.post(`/api/albums/${d.albumId}/photos`, { photos: batch });
            d.daLen.push(...batch);
            if (r && r.nhacGanThe) d.tamAn.push(...batch);
            return r;
          },
          () => this.setSubmitting(`Đang tải ảnh lên… ${d.daLen.length}/${tong}`),
        );
      }

      UI.toast(`Đã đăng album với ${this.demLoai(d.daLen)}${d.tamAn.length
        ? `. ${this.demLoai(d.tamAn)} chưa gắn tên bé nên gia đình chưa xem được — cô gắn thẻ trong album nhé` : ''}`, 'success');
      UI.closeModal();
      this._pending = [];
      this._dangDo = null;
      App.navigate(`#/albums/${d.albumId}`);
      App.refreshBadges();
    } catch (err) {
      const d = this._dangDo;
      const btn = document.getElementById('al-submit');
      if (!d) {
        UI.toast(err.message, 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'Đăng album'; }
        return;
      }
      this.boDaLen(d);
      // Tên, mô tả, nhóm, ai xem được đã chốt cùng album: khoá lại để cô không
      // tưởng sửa ở đây là sửa được album.
      ['al-title', 'al-desc', 'al-nhom', 'al-che-do'].forEach(id => {
        const o = document.getElementById(id);
        if (o) o.disabled = true;
      });
      UI.toast(`${err.message} — Album đã tạo với ${this.demLoai(d.daLen)}, cô bấm "Đăng tiếp" để gửi phần còn lại.`, 'error');
      if (btn) { btn.disabled = false; btn.textContent = 'Đăng tiếp'; }
    }
  },

  // Bỏ khỏi hộp soạn những tấm đã lên máy chủ — so theo chính đối tượng, không
  // theo vị trí, vì cô có thể bấm bỏ một tấm trong lúc đang gửi.
  boDaLen(d) {
    const daLen = new Set(d.daLen);
    this._pending = this._pending.filter(p => !daLen.has(p));
    this.renderPreview();
  },

  async submitAddPhotos() {
    const a = this._detail;
    if (!a) return;
    if (!this._pending.length) return UI.toast('Cô chọn ít nhất 1 ảnh nhé', 'error');
    if (!this._dangDo) this._dangDo = { albumId: a.id, daLen: [], tamAn: [], loiNhac: '' };
    const d = this._dangDo;
    const quaTran = this.loiQuaTran(this._pending.length, this.TOI_DA_ANH - (a.photos || []).length - d.daLen.length);
    if (quaTran) return UI.toast(quaTran, 'error');

    const photos = this._pending.slice();
    const tong = d.daLen.length + photos.length;
    try {
      this.setSubmitting('Đang tải ảnh lên…');
      await this.uploadInBatches(
        photos,
        async (batch) => {
          const r = await API.post(`/api/albums/${d.albumId}/photos`, { photos: batch });
          d.daLen.push(...batch);
          if (r && r.nhacGanThe) {
            d.tamAn.push(...batch);
            d.loiNhac = r.nhacGanThe.loiNhac || d.loiNhac;
          }
          return r;
        },
        () => this.setSubmitting(`Đang tải ảnh lên… ${d.daLen.length}/${tong}`),
      );
      // Nhóm có gia đình từ chối thì nhắc gắn thẻ NGAY, không đợi cô mở lại
      // album: lúc vừa đăng là lúc duy nhất cô còn nhớ chắc trong ảnh là bé nào.
      // Người đăng không gắn thẻ được (văn phòng, quản lý cơ sở, ban giám hiệu)
      // thì nói đúng lời máy chủ: ảnh chờ cô phụ trách nhóm gắn thẻ.
      const soTep = this.demLoai(d.daLen);
      let bao = `Đã thêm ${soTep} vào album`;
      if (d.tamAn.length) {
        bao = a.ganTheDuoc
          ? `Đã thêm ${soTep}. Cô bấm vào từng ảnh để gắn thẻ bé nhé.`
          : `Đã thêm ${soTep}. ${d.loiNhac}`;
      }
      UI.toast(bao, 'success');
      UI.closeModal();
      this._pending = [];
      this._dangDo = null;
      App.route();
    } catch (err) {
      const btn = document.getElementById('al-submit');
      if (!d.daLen.length) {
        UI.toast(err.message, 'error');
        if (btn) { btn.disabled = false; btn.textContent = 'Tải ảnh lên'; }
        return;
      }
      this.boDaLen(d);
      UI.toast(`${err.message} — Đã thêm ${this.demLoai(d.daLen)} vào album, cô bấm "Tải tiếp" để gửi phần còn lại.`, 'error');
      if (btn) { btn.disabled = false; btn.textContent = 'Tải tiếp'; }
    }
  },

  async deletePhoto(photoId) {
    const a = this._detail;
    if (!a) return;
    if (!confirm('Xóa ảnh này khỏi album?')) return;
    try {
      await API.del(`/api/albums/${a.id}/photos/${photoId}`);
      UI.toast('Đã xóa ảnh', 'success');
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },

  async deleteAlbum() {
    const a = this._detail;
    if (!a) return;
    if (!confirm(`Xóa album "${a.title}" cùng toàn bộ ảnh bên trong?`)) return;
    try {
      await API.del(`/api/albums/${a.id}`);
      UI.toast('Đã xóa album', 'success');
      App.navigate('#/albums');
    } catch (err) { UI.toast(err.message, 'error'); }
  },
};
