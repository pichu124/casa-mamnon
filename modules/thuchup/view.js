// Màn hình phép thử GĐ 0 — "ghi lại một khoảnh khắc của bé trong dưới 20 giây".
//
// Ba điều màn này phải chứng minh được, và đều đo bằng máy chứ không hỏi cảm
// tính của cô:
//   1. NHANH — bấm giờ từ lúc cô chạm nút tới lúc lưu xong, hiện số giây lên.
//   2. KHÔNG MẤT — lưu vào máy trước, gửi lên sau. Mất mạng vẫn lưu được.
//   3. KHÔNG NHÂN ĐÔI — mỗi lần ghi mang một mã riêng do máy của cô sinh; gửi
//      lại bao nhiêu lần máy chủ cũng chỉ nhận một bản.
//
// Điều 2 và 3 quan trọng nhất với iPhone: khi app đóng, iOS KHÔNG cho gửi ngầm.
// Nên hàng đợi được đẩy đi vào lần cô mở app kế tiếp, và phải chịu được cảnh
// cùng một bản ghi gửi đi vài lần.
App.views.thuchup = {
  _KHO: 'casa-thuchup',

  // PHÉP THỬ GĐ 0 CHỈ HIỆN KHI ĐƯỢC GỌI (Đ261e, R3-6 / R1-B7). Thẻ "Đây là phép
  // thử…" và bảng bấm giờ là dụng cụ đo của đợt thử, không phải phần của bản
  // dùng thật: mở app bằng địa chỉ có `?thu=1` (vd `/?thu=1#/thuchup`) mới hiện.
  // Việc bấm giờ vẫn ghi như cũ — chỉ là không bày ra trước mặt cô.
  phepThu() {
    try { return new URLSearchParams(location.search).get('thu') === '1'; } catch (_) { return false; }
  },
  _BANG: 'hangdoi',
  _dangGui: false,

  // ---- Hàng đợi trong máy (IndexedDB) ----------------------------------
  // Dùng IndexedDB chứ không dùng localStorage: một tấm ảnh đã nén vẫn vài trăm
  // KB, localStorage chỉ khoảng 5MB cho cả app và khi đầy thì ném lỗi giữa chừng
  // — đúng lúc cô đang vội thì mất bài ghi.
  _moKho() {
    return new Promise((resolve, reject) => {
      const yc = indexedDB.open(this._KHO, 1);
      yc.onupgradeneeded = () => {
        const db = yc.result;
        if (!db.objectStoreNames.contains(this._BANG)) {
          db.createObjectStore(this._BANG, { keyPath: 'id' });
        }
      };
      yc.onsuccess = () => resolve(yc.result);
      yc.onerror = () => reject(yc.error || new Error('Không mở được kho trong máy'));
    });
  },

  _viec(che, fn) {
    return this._moKho().then(db => new Promise((resolve, reject) => {
      const gd = db.transaction(this._BANG, che);
      const kq = fn(gd.objectStore(this._BANG));
      gd.oncomplete = () => resolve(kq && kq.result !== undefined ? kq.result : kq);
      gd.onerror = () => reject(gd.error || new Error('Lỗi kho trong máy'));
    }));
  },

  // Ô sửa lời ghi chú (Đ166, HT-03).
  //
  // `trongMay = true` nghĩa là bài vẫn nằm trong hàng đợi của máy: sửa thẳng
  // vào kho trong máy, không gọi mạng. `false` là bài đã lên máy chủ.
  async moSuaChu(id, trongMay) {
    let cu = '';
    if (trongMay) {
      const ds = await this.dangCho();
      cu = (ds.find(r => r.id === id) || {}).note || '';
    } else {
      cu = (((this._ds || {}).ghiNhan) || []).find(g => g.id === id)?.note || '';
    }
    // TRẦN CỦA Ô GÕ PHẢI BẰNG `MAX_NOTE` Ở routes.js (500).
    //
    // Bản đầu cho gõ 2000 trong khi cả hai đường máy chủ cắt ở 500: cô gõ 900
    // chữ, bài nằm trong máy giữ đủ 900 nên đọc lại vẫn thấy đủ, rồi lúc có
    // sóng máy chủ cắt mất 400 chữ — không một lời báo. Đó là quan sát của cô
    // về một khoảnh khắc không dựng lại được.
    //
    // Chú thích ở routes.js tự viết "hai trần khác nhau cho cùng một ô là một
    // cái bẫy", mà ô nhập thì vẫn đang mời gõ 2000. `test:ghi-nhanh-sua` nay
    // đối chiếu hai con số ấy.
    UI.modal(`
      <div class="field"><label>Lời ghi chú</label>
        <textarea id="tc-sua-o" rows="4" maxlength="500">${UI.esc(cu)}</textarea></div>
      <div class="muted small" style="line-height:1.6">
        Đây là ghi chép riêng của cô. Nếu cô đã kể lại chuyện này cho gia đình ở
        mục Hành trình thì bản kể bên ấy <b>không đổi theo</b> — hai chỗ là hai
        bản ghi riêng, sửa bên nào chỉ đổi bên đó.
      </div>
      <button class="btn primary block mt-8" id="tc-sua-luu">Lưu lời ghi chú</button>
    `, 'Sửa lời ghi chú');

    document.getElementById('tc-sua-luu').onclick = async () => {
      const note = document.getElementById('tc-sua-o').value;
      try {
        if (trongMay) {
          const ds = await this.dangCho();
          const rec = ds.find(r => r.id === id);
          if (!rec) throw new Error('Bài ghi này không còn trong máy');
          // Trường ảnh của bản ghi trong máy tên là `dataUrl` (xem `guiHangDoi`
          // và chỗ lưu ở dưới). Bản đầu hỏi `rec.anh` — một trường không bao
          // giờ tồn tại — nên `!rec.anh` LUÔN đúng, và một bài CHỈ CÓ ẢNH thì
          // không xoá sạch chữ được dù đáng lẽ phải được.
          if (!String(note).trim() && !rec.dataUrl) {
            throw new Error('Bài này không có ảnh, nên phải còn lại vài chữ.');
          }
          await this.luuVaoMay({ ...rec, note });
        } else {
          await API.put(`/api/thuchup/${encodeURIComponent(id)}`, { note });
        }
        UI.closeModal();
        UI.toast('Đã sửa lời ghi chú', 'success');
        App.route();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // MỖI BÀI TRONG MÁY MANG TÊN NGƯỜI ĐÃ GHI (Đ289).
  //
  // Máy tính bảng ở lớp là máy dùng chung, và đăng xuất không tải lại trang.
  // Bản cũ không ghi ai đã ghi bài: cô sau đăng nhập là đọc được nguyên ghi
  // chú thô của cô trước (lớp 1 — "chỉ cô đã ghi"), có cả nút Sửa chữ, và
  // hàng đợi tự gửi bài lên DƯỚI TÊN CÔ SAU — người ghi thật mất luôn bài mình.
  //
  // Nên mọi thứ vào kho trong máy đều mang `nguoiGhi`, và `dangCho()` — chỗ
  // duy nhất màn hình, ô sửa chữ và hàng đợi đọc ra — chỉ trả bài của người
  // đang đăng nhập. Bài của người khác nằm yên chờ chính người ấy; bài đời cũ
  // chưa có `nguoiGhi` thì không rõ của ai nên không hiện, không gửi, KHÔNG xoá.
  // Máy chủ chặn thêm một lớp: `nguoiGhi` khác người đang đăng nhập là 409.
  //
  // MỖI BÀI CŨNG MANG MÃ BỘ DỮ LIỆU (Đ289 U19, lib/bo-du-lieu.js).
  //
  // `nguoiGhi` chỉ đúng chừng nào mã tài khoản còn là của người ấy. Nhà trường
  // làm lại dữ liệu thì mã đánh lại từ đầu: `t1` là một người khác, `s6` là
  // một bé khác. Máy còn bài chưa gửi lúc đó thì người được cấp lại mã `t1`
  // đăng nhập là bài tự lên dưới tên người ấy, gắn vào bé mới cùng mã.
  //
  // Nên bài chỉ là "của tôi" khi đúng người VÀ đúng bộ dữ liệu đang chạy. Bài
  // có người ghi mà thiếu mã hay khác mã thì cũng như bài chưa rõ người ghi:
  // không hiện, không gửi, KHÔNG xoá — màn hình chỉ nói con số. `khacBoDuLieu`
  // là dấu máy chủ đã từ chối vì khác mã (app mở từ trước lúc làm lại).
  _nguoi() { return (App.state && App.state.user && App.state.user.id) || null; },
  _boDuLieu() { return (App.state && App.state.user && App.state.user.boDuLieu) || null; },
  _cungBoDuLieu(r) {
    const ma = this._boDuLieu();
    return !!ma && r.boDuLieu === ma && !r.khacBoDuLieu;
  },
  _cuaToi(r) { const toi = this._nguoi(); return !!toi && r.nguoiGhi === toi && this._cungBoDuLieu(r); },
  // Bài mới thì đóng dấu người đang đăng nhập và bộ dữ liệu đang chạy. Bài đã
  // có dấu (sửa chữ, bỏ ảnh hỏng, đánh dấu bị từ chối) thì giữ nguyên dấu cũ —
  // không bao giờ đóng dấu hiện tại lên bài của người khác hay bộ dữ liệu khác.
  luuVaoMay(rec) {
    if (rec.nguoiGhi) return this._viec('readwrite', kho => kho.put({ ...rec }));
    const nguoiGhi = this._nguoi();
    const boDuLieu = this._boDuLieu();
    if (!nguoiGhi || !boDuLieu) return Promise.reject(new Error('Chưa đăng nhập'));
    return this._viec('readwrite', kho => kho.put({ ...rec, nguoiGhi, boDuLieu }));
  },
  xoaKhoiMay(id) { return this._viec('readwrite', kho => kho.delete(id)); },
  _caMay() { return this._viec('readonly', kho => kho.getAll()); },
  dangCho() { return this._caMay().then(ds => ds.filter(r => this._cuaToi(r))); },

  // Mã bộ dữ liệu máy chủ đang chạy, hỏi lại NGAY LÚC ẤY — chỉ khi một bài bị
  // 409. 409 có hai nghĩa (khác người ghi, khác bộ dữ liệu) và `API` không
  // trả câu chữ kèm mã lỗi; đoán qua câu chữ là cách đã hỏng một lần ở khối
  // bắt lỗi dưới. Hỏi không được (mất mạng, hết phiên) thì `null`: coi như lỗi
  // tạm thời, giữ bài như cũ.
  async _boDuLieuMayChu() {
    try {
      const me = await API.getNen('/api/auth/me');
      return (me && me.user && me.user.boDuLieu) || null;
    } catch (_) { return null; }
  },

  // ---- Gửi lên máy chủ --------------------------------------------------
  // Chỉ xoá khỏi máy SAU KHI máy chủ xác nhận. Gửi được nhưng mất sóng trước khi
  // nhận trả lời thì bản ghi còn nguyên trong máy và sẽ gửi lại — máy chủ nhận
  // ra mã trùng nên không tạo bản thứ hai.
  async guiHangDoi() {
    if (this._dangGui) return { gui: 0, con: 0 };
    this._dangGui = true;
    let gui = 0;
    let maMayChu;
    try {
      const ds = await this.dangCho();
      for (const rec of ds) {
        try {
          await API.post('/api/thuchup', {
            id: rec.id,
            studentId: rec.studentId,
            nguoiGhi: rec.nguoiGhi,
            boDuLieu: rec.boDuLieu,
            dataUrl: rec.dataUrl || null,
            note: rec.note || '',
            giay: rec.giay,
            ngoaiTuyen: rec.ngoaiTuyen ? 1 : 0,
            choBaoLau: (Date.now() - rec.luuLuc) / 1000,
            taoLuc: rec.taoLuc,
          });
          await this.xoaKhoiMay(rec.id);
          gui++;
        } catch (err) {
          const loi = (err && err.message) || '';

          // KHÔNG BAO GIỜ XOÁ BÀI GHI CỦA CÔ VÌ MỘT LỖI QUYỀN.
          //
          // Mẫu chữ cũ có `không thuộc` và `quyền`, tức mọi câu từ chối 403 của
          // máy chủ đều làm bài ghi BIẾN MẤT HẲN khỏi máy cô, không một chữ báo.
          // Mà lỗi quyền ở đây gần như luôn là chuyện TẠM THỜI và sửa được:
          // văn phòng vừa đổi phân công nhóm, nhóm vừa được đóng lại, nhà
          // trường vừa tắt phân hệ, hay cô bấm nhầm sang bé nhóm khác.
          //
          // Bài ghi là thứ cô gõ giữa lớp, về một khoảnh khắc đã qua. Xoá nó đi
          // là mất vĩnh viễn — đúng thứ điều 2 ở đầu tệp này hứa là KHÔNG MẤT.
          // Kẹt trong hàng đợi thì còn cứu được; xoá rồi thì không.
          //
          // Chỉ còn đúng một loại lỗi được phép bỏ: ẢNH HỎNG. Và ngay cả ở đó
          // cũng GIỮ LẠI DÒNG CHỮ, chỉ bỏ tấm ảnh rồi gửi lại — chữ cô viết
          // đáng giá hơn tấm ảnh không đọc được.
          if (/ảnh không hợp lệ|ảnh quá lớn|ảnh hỏng/i.test(loi)) {
            if (rec.dataUrl && (rec.note || '').trim()) {
              await this.luuVaoMay({ ...rec, dataUrl: null, anhBiBo: true });
            } else {
              await this.xoaKhoiMay(rec.id);
            }
            continue;
          }

          // BÀI CỦA BỘ DỮ LIỆU ĐÃ BỊ LÀM LẠI: GIỮ, THÔI GỬI, KHÔNG DỪNG CẢ HÀNG.
          //
          // Trang mở từ trước lúc nhà trường làm lại (hay khôi phục bản sao
          // lưu) vẫn cầm mã cũ, nên lọc ở `dangCho()` chưa chặn được. Máy chủ
          // trả 409 và mã của nó khác mã của bài thì bài này không bao giờ gửi
          // được nữa: đánh dấu để từ nay nó nằm yên cùng các bài cũ khác.
          if (err && err.status === 409) {
            if (maMayChu === undefined) maMayChu = await this._boDuLieuMayChu();
            if (maMayChu && maMayChu !== rec.boDuLieu) {
              await this.luuVaoMay({ ...rec, khacBoDuLieu: true });
              continue;
            }
          }

          // BÀI VÔ VỌNG THÌ BỎ QUA, KHÔNG DỪNG CẢ HÀNG.
          //
          // Hàng đợi này dừng ở bản ghi lỗi đầu tiên — đúng cho lỗi TẠM THỜI
          // (mất sóng, hết phiên, máy chủ bận): gửi tiếp cũng hỏng, và giữ
          // nguyên thứ tự thì lần sau gửi lại từ đầu là xong.
          //
          // Nhưng lời từ chối vì gia đình đã dừng hồ sơ học tập (Đ96) thì VĨNH
          // VIỄN. Bài ấy không bao giờ gửi được, mà nó lại CHẶN mọi bài xếp
          // sau nó trong cùng hàng đợi — nghĩa là một bé đã rút đồng ý làm kẹt
          // luôn bài ghi của những bé khác. Con số "đang chờ gửi" cứ tăng, và
          // không có nút nào để gỡ.
          //
          // Nhận ra bằng DANH SÁCH MÃ BÉ máy chủ gửi kèm, KHÔNG phải bằng cách
          // dò câu chữ của lời từ chối — cách ấy đã hỏng một lần rồi, đúng như
          // khối chú thích ngay bên trên kể lại.
          if (this._ngungHoSo && this._ngungHoSo.has(rec.studentId)) {
            await this.luuVaoMay({ ...rec, viNgungHoSo: true });
            continue;
          }

          // Mọi lỗi khác — mạng, quyền, máy chủ bận — thì GIỮ. Nhớ lại câu từ
          // chối để màn hình nói được cho cô biết vì sao bài còn nằm chờ —
          // kèm tên người ghi, để cô sau trên cùng máy không đọc lời ấy.
          this._loiHangDoi = { nguoiGhi: rec.nguoiGhi, loi };
          break;
        }
      }
    } finally {
      this._dangGui = false;
    }
    const con = (await this.dangCho()).length;
    return { gui, con };
  },

  // ---- Màn hình ---------------------------------------------------------
  // Tên bé để nói với cô, không phải mã. `App.state.students` là danh sách bé
  // của chính cô, đã có sẵn từ lúc đăng nhập.
  tenBe(id) {
    const s = (App.state.students || []).find(x => x.id === id);
    return s ? s.name : 'bé này';
  },

  async render(root) {
    const caMay = await this._caMay().catch(() => []);
    const con = caMay.filter(r => this._cuaToi(r));
    // Bài của người khác trên máy dùng chung: chỉ nói CON SỐ, không nói chữ.
    // Bài của bộ dữ liệu cũ (Đ289 U19) đếm riêng: mã người ghi của nó không
    // còn nói được là ai, nên không gộp vào "tài khoản khác".
    const truocLamLai = caMay.filter(r => r.nguoiGhi && !this._cungBoDuLieu(r)).length;
    const cuaNguoiKhac = caMay.filter(r => r.nguoiGhi && this._cungBoDuLieu(r) && !this._cuaToi(r)).length;
    const chuaRo = caMay.filter(r => !r.nguoiGhi).length;
    const loiCuaToi = this._loiHangDoi && this._loiHangDoi.nguoiGhi === this._nguoi()
      ? this._loiHangDoi.loi : '';
    // Tách hai loại: bài còn hy vọng gửi được, và bài vô vọng vì gia đình đã
    // dừng hồ sơ học tập. Gộp chung thì con số "đang chờ" cứ tăng mãi và cô
    // không có cách nào biết bài nào cần mình xử lý.
    const keta = con.filter(r => r.viNgungHoSo);
    // BÀI ĐANG CHỜ CŨNG PHẢI LIỆT KÊ RA, ĐỪNG CHỈ ĐẾM.
    //
    // Chú thích của Đ166 ở cuối tệp này hứa thẳng rằng đường sửa chữ sinh ra
    // cho "bài kẹt vì MẤT MẠNG hoặc vì gia đình đã dừng hồ sơ". Vế thứ hai
    // được nối dây (thẻ `keta` có nút Sửa chữ); vế thứ nhất thì không — thẻ
    // dưới chỉ in MỘT CON SỐ. Nên đúng cảnh cô cần sửa nhất — ngoài sân, không
    // sóng, đọc lại thấy gõ nhầm tên bé trong câu — lại là cảnh không có nút
    // nào; mà lúc ấy `ds.ghiNhan` rỗng nên cũng chẳng có bản máy chủ nào để
    // sửa thay. Đúng hạng `test:khong-hua-suong`: chú thích hứa, mã không làm.
    //
    // Chỉ có "Sửa chữ", KHÔNG có "Bỏ bài này": bài này sắp tự gửi được, bày
    // nút xoá cạnh nó là mời bấm nhầm mất trắng cả ảnh lẫn phần đã gõ.
    const cho = con.filter(r => !r.viNgungHoSo);
    let kq = { soLan: 0 };
    let ds = { ghiNhan: [], soBe: 0 };
    let mang = true;
    try {
      [kq, ds] = await Promise.all([
        API.get('/api/thuchup/ket-qua'),
        API.get('/api/thuchup'),
      ]);
      // Nhớ lại để hàng đợi và ô chọn bé cùng dùng. Giữ bản cũ khi mất mạng:
      // thà dùng danh sách hôm qua còn hơn coi như không bé nào đã dừng.
      if (Array.isArray(ds.beNgungHoSo)) this._ngungHoSo = new Set(ds.beNgungHoSo);
      // Giữ lại danh sách để ô sửa lời ghi chú (Đ166) đọc được lời đang có mà
      // không phải hỏi máy chủ thêm một lượt.
      this._ds = ds;
    } catch (err) { mang = false; }

    const thu = this.phepThu();
    root.innerHTML = `
      ${UI.pageHeader('Ghi nhanh')}

      ${thu ? `<div class="card" id="tc-phep-thu" style="border-left:4px solid #5fb36a">
        <div class="row-title">Đây là phép thử, chưa phải bản dùng thật</div>
        <div class="row-sub" style="margin-top:6px">
          Cô thử ghi lại vài khoảnh khắc như lúc đứng lớp. Máy tự bấm giờ.
          <b>Hãy thử cả lúc tắt mạng</b> — ghi xong, đóng app, mở lại để xem
          bài ghi có tự gửi lên không.
        </div>
      </div>` : ''}

      <button class="btn primary block" id="tc-ghi"
        style="font-size:1.15rem;padding:18px">📸 Ghi nhanh một khoảnh khắc</button>

      ${keta.length ? `
        <div class="card" style="border-left:4px solid var(--warning)">
          <div class="row-title">${keta.length} bài ghi KHÔNG gửi lên được</div>
          <div class="row-sub" style="margin-top:4px;line-height:1.6">
            Gia đình những bé này đã dừng phần hồ sơ học tập, nên bài ghi sẽ không
            bao giờ gửi lên được. App <b>không tự xoá</b> phần cô đã gõ — cô đọc lại
            rồi tự quyết định.
          </div>
          ${keta.map(r => `
            <div class="list-row">
              <div class="row-main">
                <div class="row-title">${UI.esc(this.tenBe(r.studentId))}</div>
                <div class="row-sub">${UI.esc((r.note || '(chỉ có ảnh)').slice(0, 90))}</div>
              </div>
              <button class="btn sm outline" data-sua-may="${UI.esc(r.id)}">Sửa chữ</button>
              <button class="btn sm outline" data-bo="${UI.esc(r.id)}">Bỏ bài này</button>
            </div>`).join('')}
        </div>` : ''}

      ${cho.length ? `
        <div class="card" style="border-left:4px solid var(--warning)">
          <div class="row-title">${cho.length} bài ghi đang chờ gửi lên</div>
          <div class="row-sub" style="margin-top:4px">
            Đã lưu an toàn trong máy. ${mang
              ? 'Đang gửi…'
              : 'Sẽ tự gửi khi có mạng trở lại.'}
          </div>
          ${cho.slice(0, 20).map(r => `
            <div class="list-row">
              <div class="row-main">
                <div class="row-title">${UI.esc(this.tenBe(r.studentId))}</div>
                <div class="row-sub">${UI.esc((r.note || '(chỉ có ảnh)').slice(0, 90))}</div>
              </div>
              <button class="btn sm outline" data-sua-may="${UI.esc(r.id)}">Sửa chữ</button>
            </div>`).join('')}
          ${cho.length > 20 ? `<div class="muted small mt-8">Đang hiện 20 bài đầu trong ${cho.length} bài.</div>` : ''}
          ${loiCuaToi ? `
          <!-- NÓI RA VÌ SAO BÀI CÒN NẰM CHỜ.
               Trước đây máy chủ từ chối là bài BIẾN MẤT không một chữ. Nay bài
               được giữ lại — nhưng giữ mà không nói thì cô lại tưởng app hỏng. -->
          <div class="row-sub" style="margin-top:6px;color:var(--warning)">
            Lần gửi gần nhất chưa được: ${UI.esc(loiCuaToi)}
            <br>Bài ghi vẫn còn nguyên trong máy, không mất đi đâu cả.
          </div>` : ''}
          <button class="btn sm outline mt-8" id="tc-gui">Thử gửi ngay</button>
        </div>` : ''}

      ${cuaNguoiKhac || chuaRo || truocLamLai ? `
        <div class="card"><div class="row-sub" style="line-height:1.6">
          ${cuaNguoiKhac ? `Máy này còn ${cuaNguoiKhac} bài ghi của tài khoản khác. Bài chỉ gửi
            lên khi chính người đã ghi đăng nhập lại trên máy này.` : ''}
          ${chuaRo ? `Máy này còn ${chuaRo} bài ghi cũ chưa rõ của cô nào. App giữ nguyên,
            không tự gửi lên và không tự xoá.` : ''}
          ${truocLamLai ? `Máy này còn ${truocLamLai} bài ghi từ trước khi nhà trường làm lại
            dữ liệu. App giữ nguyên, không gửi lên.` : ''}
        </div></div>` : ''}

      ${thu && kq.soLan ? `
        <div class="stat-row">
          <div class="stat-box">
            <div class="stat-num" style="color:${kq.trungVi < 20 ? 'var(--success)' : 'var(--danger)'}">
              ${kq.trungVi}s</div>
            <div class="stat-label">Thường mất</div>
          </div>
          <div class="stat-box"><div class="stat-num">${kq.nhanhNhat}s</div><div class="stat-label">Nhanh nhất</div></div>
          <div class="stat-box"><div class="stat-num">${kq.chamNhat}s</div><div class="stat-label">Chậm nhất</div></div>
        </div>
        <div class="card">
          <div class="row-sub">
            ${kq.duoi20Giay}/${kq.soLan} lần ghi xong dưới 20 giây${
              kq.soLanNgoaiTuyen ? ` · ${kq.soLanNgoaiTuyen} lần ghi lúc mất mạng` : ''}.
          </div>
        </div>` : ''}

      ${ds.ghiNhan.length ? `
        <div class="card">
          ${ds.ghiNhan.map(g => `
            <div class="list-row">
              ${g.file
                ? `<img src="/api/thuchup/anh/${encodeURIComponent(g.id)}" alt=""
                     style="width:52px;height:52px;flex:none;border-radius:10px;object-fit:cover">`
                : '<span class="row-icon">📝</span>'}
              <div class="row-main">
                <div class="row-title">${UI.esc(g.tenBe)}</div>
                <div class="row-sub">${UI.esc(g.note || '')}${
    g.suaLuc ? ` · <span class="muted">đã sửa ${UI.esc(UI.fmtDateShort(g.suaLuc))}</span>` : ''}</div>
              </div>
              <div class="row-end">
                ${thu && g.giay != null ? UI.badge(g.giay + 's', g.giay < 20 ? 'green' : 'orange') : ''}
                ${g.ngoaiTuyen ? UI.badge('ngoại tuyến', 'gray') : ''}
                ${g.suaDuoc ? `<button class="btn sm outline" data-sua-gn="${UI.esc(g.id)}"
                  title="Sửa lại lời ghi chú">${UI.icon('edit', 14)}</button>` : ''}
                <button class="btn sm outline" data-xoa-gn="${UI.esc(g.id)}"
                  title="Ghi nhầm bé — xoá bản này">${UI.icon('x', 14)}</button>
              </div>
            </div>`).join('')}
        </div>`
        : (mang ? UI.emptyState('📸', 'Chưa có bài ghi nào — bấm nút trên để thử') : '')}

      ${!mang ? `<div class="card"><div class="row-sub">
        Đang mất mạng nên chưa xem được danh sách trên máy chủ. Vẫn ghi được bình thường.
      </div></div>` : ''}`;

    document.getElementById('tc-ghi').onclick = () => this.batDau();

    // GHI NHẦM BÉ — đường lùi cho một cú bấm nhầm.
    //
    // Ghi nhanh là ghi chép thô của cô, và cô ghi nhanh nghĩa là ghi vội. Không
    // có đường xoá thì một bản ghi sai bé nằm lại trong danh sách của đứa trẻ
    // khác, kèm ảnh của đứa trẻ khác.
    for (const el of root.querySelectorAll('[data-xoa-gn]')) {
      el.onclick = async (e) => {
        e.stopPropagation();
        if (!confirm('Xoá bản ghi này? Ảnh kèm theo cũng được dọn, và không lấy lại được.')) return;
        try {
          await API.del(`/api/thuchup/${encodeURIComponent(el.dataset.xoaGn)}`);
          UI.toast('Đã xoá bản ghi', 'success');
          App.route();
        } catch (err) { UI.toast(err.message, 'error'); }
      };
    }
    // SỬA LỜI GHI CHÚ (Đ166, HT-03) — hai chỗ, hai đường đi khác hẳn nhau.
    //
    // Bản ĐÃ LÊN MÁY CHỦ đi qua `PATCH /api/thuchup/:id`. Bản CÒN TRONG MÁY thì
    // sửa thẳng vào hàng đợi, không gọi mạng: đó đúng là lúc cô cần sửa nhất —
    // bài kẹt vì mất mạng hoặc vì gia đình đã dừng hồ sơ, cô đọc lại thấy sai
    // chữ, mà trước đợt này đường duy nhất là "Bỏ bài này", tức mất trắng cả
    // ảnh lẫn phần đã gõ.
    for (const nut of root.querySelectorAll('button[data-sua-gn]')) {
      nut.onclick = () => this.moSuaChu(nut.dataset.suaGn, false);
    }
    for (const nut of root.querySelectorAll('button[data-sua-may]')) {
      nut.onclick = () => this.moSuaChu(nut.dataset.suaMay, true);
    }

    // Nút "Bỏ bài này" — chỉ cô bấm, app không bao giờ tự xoá phần cô đã gõ.
    for (const nut of root.querySelectorAll('button[data-bo]')) {
      nut.onclick = async () => {
        if (!confirm('Bỏ hẳn bài ghi này khỏi máy? Không lấy lại được.')) return;
        await this.xoaKhoiMay(nut.dataset.bo);
        UI.toast('Đã bỏ bài ghi khỏi máy', 'success');
        App.route();
      };
    }

    const btnGui = document.getElementById('tc-gui');
    if (btnGui) btnGui.onclick = async () => {
      const { gui, con: conLai } = await this.guiHangDoi();
      UI.toast(gui ? `Đã gửi ${gui} bài ghi` : `Chưa gửi được, còn ${conLai} bài chờ`,
        gui ? 'success' : 'error');
      App.route();
    };

    if (cho.length && mang) {
      this.guiHangDoi().then(({ gui }) => { if (gui) App.route(); });
    }
  },

  // Bấm giờ bắt đầu từ ĐÂY — lúc cô chạm nút, không phải lúc màn hình hiện ra.
  // Đo từ lúc mở màn hình sẽ ra con số đẹp giả tạo nếu cô để máy nằm đó một lúc.
  batDau() {
    this._moLuc = Date.now();
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/jpeg,image/png,image/webp';
    inp.capture = 'environment';
    inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      let dataUrl = null;
      if (f) {
        try { dataUrl = await UI.nenAnh(f, { chatLuong: 0.75 }); }
        catch (err) { UI.toast('Không đọc được ảnh, cô ghi chữ cũng được', 'error'); }
      }
      this.moForm(dataUrl);
    };
    // Cô có thể bỏ qua ảnh: nếu đóng máy ảnh mà không chụp thì vẫn mở ô ghi chữ.
    inp.oncancel = () => { inp.remove(); this.moForm(null); };
    inp.click();
  },

  moForm(dataUrl) {
    const ds = App.state.students || [];
    if (!ds.length) return UI.toast('Chưa có bé nào trong nhóm cô phụ trách', 'error');
    const moDuoc = ds.filter(s => !(this._ngungHoSo && this._ngungHoSo.has(s.id)));
    if (!moDuoc.length) {
      return UI.toast('Cả nhóm đều đã dừng phần hồ sơ học tập — cô ghi ở Nhật ký ngày nhé', 'error');
    }
    // NHIỀU BÉ MỘT LƯỢT (Đ144, nhà trường 07/09: "ghi nhanh có thể tag tên
    // nhiều trẻ cùng lúc"). `_beChon` là tập các bé đang chọn.
    //
    // KHÔNG CHỌN SẴN BÉ NÀO (Đ289). Ô này bấm là CHỌN THÊM, nên chọn sẵn một bé
    // (bé đầu danh sách, hay bé lần trước) thì cô chụp bé An, bấm "An" rồi Lưu
    // là ra hai bản ghi — ảnh mặt An nằm cả trong hồ sơ của bé kia. Cùng cái
    // bẫy Đ15 đã gỡ ở Hành trình. Chưa chọn bé thì `luu` nhắc, không lưu.
    this._beChon = new Set();

    UI.modal(`
      ${dataUrl ? `<img src="${dataUrl}" alt=""
        style="width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin-bottom:12px">` : ''}
      <div class="field"><label>Bé nào? <span class="muted small" style="font-weight:400">— bấm thêm để chọn nhiều bé</span></label>
        <div id="tc-be" style="display:flex;flex-wrap:wrap;gap:8px">
          ${ds.map(s => {
            const ngung = this._ngungHoSo && this._ngungHoSo.has(s.id);
            return `<button type="button" class="btn sm ${this._beChon.has(s.id) ? 'primary' : 'outline'}"
              data-id="${UI.esc(s.id)}"${ngung ? ' disabled style="opacity:.45"' : ''}
              >${UI.esc(s.name)}${ngung ? ' 🔒' : ''}</button>`;
          }).join('')}
        </div>
        <div class="hint" id="tc-be-dem">Chưa chọn bé nào — cô bấm tên bé.</div>
        ${ds.some(s => this._ngungHoSo && this._ngungHoSo.has(s.id)) ? `
          <div class="hint">Bé có dấu 🔒 là gia đình đã dừng phần hồ sơ học tập.
          Cô vẫn ghi nhật ký ngày và vẫn nhắn tin với gia đình như thường.</div>` : ''}
      </div>
      <div class="field"><label>Cô thấy gì?</label>
        <textarea id="tc-note" rows="2" maxlength="500"
          placeholder="Ví dụ: An tự xúc hết bát cơm, không cần cô nhắc"></textarea></div>
      <button class="btn primary block" id="tc-luu">Lưu</button>
    `, 'Ghi nhanh');

    const hop = document.getElementById('tc-be');
    hop.onclick = (e) => {
      const b = e.target.closest('button[data-id]');
      if (!b) return;
      const id = b.dataset.id;
      // Bấm lại bé đang chọn là bỏ chọn — nhưng không bao giờ về rỗng.
      if (this._beChon.has(id) && this._beChon.size > 1) this._beChon.delete(id);
      else this._beChon.add(id);
      [...hop.querySelectorAll('button')].forEach(x => {
        x.className = 'btn sm ' + (this._beChon.has(x.dataset.id) ? 'primary' : 'outline');
      });
      const dem = document.getElementById('tc-be-dem');
      if (dem) dem.textContent = this._beChon.size === 1
        ? 'Đang chọn 1 bé.'
        : `Đang chọn ${this._beChon.size} bé — mỗi bé một bản ghi riêng, cùng ảnh và cùng ghi chú.`;
    };
    setTimeout(() => document.getElementById('tc-note').focus(), 50);
    document.getElementById('tc-luu').onclick = () => this.luu(dataUrl);
  },

  async luu(dataUrl) {
    if (!this._beChon || !this._beChon.size) {
      return UI.toast('Cô chọn bé trước rồi bấm Lưu nhé', 'error');
    }
    const note = (document.getElementById('tc-note').value || '').trim();
    if (!dataUrl && !note) {
      return UI.toast('Cần một tấm ảnh hoặc một dòng ghi chú', 'error');
    }
    const giay = (Date.now() - this._moLuc) / 1000;

    // MỖI BÉ MỘT BẢN GHI, MỖI BẢN GHI MỘT MÃ. Máy chủ giữ nguyên hình dạng "một
    // bản ghi = một bé" (lớp 1 của hồ sơ học tập là của TỪNG bé — xoá, kéo sang
    // Hành trình, hay gia đình rút đồng ý đều theo từng bé). Chọn ba bé là ba
    // lượt gửi, cùng ảnh, cùng ghi chú, cùng số giây đo được.
    const cacBe = [...this._beChon];
    const recs = cacBe.map(studentId => ({
      id: this.maMoi(),
      studentId,
      dataUrl,
      note,
      giay: Math.round(giay * 10) / 10,
      ngoaiTuyen: !navigator.onLine,
      taoLuc: new Date().toISOString(),
      luuLuc: Date.now(),
    }));
    const rec = recs[0];

    // Lưu vào máy TRƯỚC. Từ giây này bài ghi của cô không mất nữa, dù mạng thế
    // nào. Việc gửi lên máy chủ là chuyện xảy ra sau và có thể thất bại.
    try {
      for (const r of recs) await this.luuVaoMay(r);
    } catch (err) {
      return UI.toast('Máy không lưu được, cô thử lại giúp', 'error');
    }

    UI.closeModal();
    UI.toast(recs.length > 1
      ? `Đã lưu cho ${recs.length} bé trong ${rec.giay} giây`
      : `Đã lưu trong ${rec.giay} giây`, 'success');
    App.route();
    this.guiHangDoi().then(({ gui }) => { if (gui) App.route(); });
  },

  // Mã do máy của cô sinh, dùng làm khoá chống nhân đôi ở máy chủ.
  maMoi() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const r = () => Math.floor(Math.random() * 1e9).toString(36);
    return `tc-${Date.now().toString(36)}-${r()}-${r()}`;
  },
};

// ===========================================================================
// ĐẨY HÀNG ĐỢI NGAY KHI APP MỞ — KHÔNG CHỜ CÔ MỞ ĐÚNG MÀN NÀY
// ===========================================================================
//
// Bản đầu gắn máy nghe sự kiện `online` bên trong `render()`. Nghĩa là hàng đợi
// chỉ được đẩy đi khi cô MỞ ĐÚNG màn Ghi nhanh. Cô chụp lúc mất sóng ở sân
// trường, rồi cả ngày không mở lại đúng màn đó — bài ghi nằm im trong máy, và
// màn hình không nói gì cả.
//
// Đó là hỏng đúng thứ phép thử quyết định của GĐ 0 đang đo: "tắt mạng, đóng
// app, mở lại → tự gửi lên, không mất".
//
// Chỗ đúng để gắn là NGAY KHI TỆP NÀY ĐƯỢC NẠP. `App.loadModules()` tải view.js
// của MỌI phân hệ đang bật ngay sau khi đăng nhập (public/js/app.js), nên đoạn
// dưới chạy mỗi lần cô mở app — dù cô đang định vào màn nào.
//
// Cố ý KHÔNG đụng `public/js/app.js`: đó là tệp dùng chung, sửa nó phải là một
// commit riêng và một phân hệ cắm thêm thì không được quyền bắt cả app biết về
// mình. Đặt ở đây thì phân hệ tự lo phần của nó, gỡ phân hệ đi là mất luôn.
(() => {
  const V = App.views.thuchup;
  if (V._daGanDay) return;
  V._daGanDay = true;

  const day = () => V.guiHangDoi()
    // Chỉ vẽ lại khi cô ĐANG đứng ở màn này. Gọi App.route() lúc cô đang ở màn
    // khác là màn của cô tự nhiên nhấp nháy vì một việc chạy ngầm.
    .then(({ gui }) => { if (gui && String(location.hash || '').startsWith('#/thuchup')) App.route(); })
    .catch(() => { /* mất mạng hoặc chưa mở được kho — lần sau đẩy tiếp */ });

  window.addEventListener('online', day);

  // Và đẩy luôn một lần lúc mở app: iOS KHÔNG cho gửi ngầm khi app đóng, nên
  // sự kiện `online` có thể đã xảy ra từ lúc app còn đang tắt và không ai nghe.
  if (navigator.onLine) day();
})();
