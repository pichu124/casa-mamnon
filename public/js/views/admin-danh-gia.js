// Quản trị — tab Cài đặt đánh giá: bộ chữ đánh giá và đề xuất đổi chữ.
//
// Gắn thêm vào App.views.admin; lõi (dải tab, render, hàm dùng chung) ở
// admin.js và phải tải trước tệp này. Tệp này không tải được thì chỉ phần
// này báo "chưa tải được", các tab khác vẫn chạy.
Object.assign(App.views.admin, {
  // ---- BỘ CHỮ ĐÁNH GIÁ (Đ185, Câu 6) — tab Cài đặt đánh giá (L4) ----
  //
  // Nhà trường xin quyền tự sửa năm chữ này "cho hợp lý theo thời gian". Màn
  // này chỉ để cô khỏi gõ nhầm — chốt thật nằm ở máy chủ, vì màn hình thì ai
  // cũng vòng qua được.
  //
  // NÓI RÕ HAI ĐIỀU NGAY TRÊN MÀN, vì cả hai đều là câu người sửa sẽ hỏi:
  // đổi chữ KHÔNG làm đổi ngược bản báo cáo đã gửi gia đình tháng trước (mọi
  // bản ghi giữ MÃ, không giữ chữ), và bộ chữ dùng chung cho cả ba cơ sở.
  async tabDanhGia(body) {
    body.innerHTML = '<div id="ad-nhan-danh-gia"><div class="loading">Đang tải</div></div><div id="ad-thang-ct"></div>';
    await Promise.all([
      this.theNhanDanhGia(document.getElementById('ad-nhan-danh-gia')),
      this.theThangCt(document.getElementById('ad-thang-ct')),
    ]);
  },

  // THẺ TỰ CHỨA: vẽ vào phần tử `o` được truyền vào, mọi id có tiền tố
  // `ad-ndg-`, gắn sự kiện qua `o.querySelector`. Hai GET chạy song song và
  // hỏng độc lập: đọc đề xuất lỗi hay bị từ chối (văn phòng) thì thẻ bộ chữ
  // vẫn vẽ y như cũ.
  //
  // ĐỀ XUẤT (chủ dự án 02/11): quản lý cơ sở gửi, ban giám hiệu đồng ý (áp
  // vào bộ chữ) hoặc chưa đồng ý. Sửa thẳng ở thẻ bộ chữ KHÔNG khép đề xuất.
  async theNhanDanhGia(o) {
    if (!o) return;
    const [d, dx] = await Promise.all([
      API.get('/api/admin/nhan-danh-gia').catch(() => null),
      API.get('/api/admin/nhan-danh-gia/de-xuat').catch(() => null),
    ]);
    if (!d) {
      o.innerHTML = UI.emptyState('🗂️', 'Chưa mở được bộ chữ đánh giá. Xin thử lại sau ít phút.');
      return;
    }
    const ds = d.nhan || [];
    const toiDa = UI.esc(String(d.toiDa || 40));
    const cho = dx && dx.choDuyet;
    const luc = (iso) => (iso ? `${UI.fmtTime(iso)} ngày ${UI.fmtDate(iso, { weekday: false })}` : '');
    const nguoiGui = (x) => `${UI.esc(x.coDeXuatTen || 'Một quản lý')}${x.coSoTen ? ` (${UI.esc(x.coSoTen)})` : ''}`;
    const dongDoi = (x) => `<div class="small mt-8">${UI.esc(x.dangDung)} → <b>${UI.esc(x.deXuat)}</b>${
      x.daDoiTuLucGui ? ' <span class="muted">(đã đổi từ lúc gửi)</span>' : ''}</div>`;
    const ketQua = (x) => (x.trangThai === 'da-duyet' ? `Đã đồng ý ngày ${UI.esc(UI.fmtDate(x.xemLuc, { weekday: false }))}`
      : x.trangThai === 'tu-choi' ? `Chưa đồng ý: ${UI.esc(x.yKien)}` : 'Đã rút');

    const theCho = dx && dx.duyetDuoc && cho ? `
      <div class="card" id="ad-ndg-cho" style="border-left:4px solid var(--warning)">
        <div class="card-title">Đề xuất đang chờ ban giám hiệu xem</div>
        <div class="small">${nguoiGui(cho)} · gửi lúc ${UI.esc(luc(cho.taoLuc))}</div>
        <div class="small mt-8"><b>Vì sao muốn đổi:</b> ${UI.esc(cho.lyDo)}</div>
        ${(cho.thayDoi || []).map(dongDoi).join('') || '<div class="muted small mt-8">Đề xuất này không còn chữ nào để áp.</div>'}
        <div class="field mt-8"><label>Ý kiến của ban giám hiệu</label>
          <textarea id="ad-ndg-dx-ykien" rows="2" maxlength="300" placeholder="Cần ghi khi chưa đồng ý"></textarea></div>
        <div class="flex" style="gap:8px;flex-wrap:wrap">
          <button class="btn sm primary" id="ad-ndg-dx-dongy">Đồng ý và áp dụng</button>
          <button class="btn sm outline" id="ad-ndg-dx-tuchoi">Chưa đồng ý</button>
        </div>
        <div class="muted small mt-8">Sửa trực tiếp bên dưới không khép đề xuất này.</div>
      </div>` : '';

    // BỘ MỨC (Đ271, chủ dự án 02/12): ban giám hiệu thêm / ẩn mức, sửa ký tự,
    // chữ, diễn giải, đổi thứ tự. Màn nhắc trước những lỗi dễ thấy; người gác
    // chữ cấm và "luôn còn Chưa quan sát thấy" đứng ở máy chủ.
    this._boMuc = (d.boMuc || []).map(m => ({ ...m }));
    const theBoChu = `
      <div class="card" id="ad-ndg-bo-muc">
        <div class="card-title">🗂️ Bộ mức đánh giá — Kế hoạch của bé, Hành trình, Báo cáo học tập</div>
        <div class="muted small" style="line-height:1.7">
          Mỗi mức có <b>ký tự</b> ngắn (ví dụ HT), <b>chữ</b> (ví dụ Hoàn thành) và một câu
          <b>diễn giải</b> — cô đọc khi chọn, gia đình đọc trong báo cáo.
          <div class="mt-8">
            Bộ mức <b>dùng chung cho cả ba cơ sở</b>. Mức đã có bé được chấm <b>không bị xoá</b>:
            bấm Ẩn thì mức chỉ không còn trong ô chọn mới, bản báo cáo cũ vẫn giữ đúng chữ.
            Đổi chữ ở đây không làm đổi bản đã gửi gia đình: máy lưu lựa chọn của cô, không lưu chữ.
          </div>
          <div class="mt-8">
            Phần mềm của trường mình không xếp các bé trên dưới nhau: chữ mang nghĩa phân bậc,
            chê bé, con số hay phần trăm sẽ không lưu được. Mức "Chưa quan sát thấy" luôn phải còn.
          </div>
        </div>
        <div id="ad-ndg-ds"></div>
        ${d.suaDuoc ? `
          <div class="flex mt-8" style="gap:8px;flex-wrap:wrap">
            <button class="btn sm outline" id="ad-ndg-them">+ Thêm mức</button>
            <button class="btn sm primary" id="ad-ndg-luu">Lưu bộ mức</button>
          </div>`
    : '<div class="muted small mt-8">Sửa mục này cần tài khoản quản trị toàn hệ thống, vì bộ mức dùng chung cả ba cơ sở.</div>'}
      </div>`;

    let theDeXuat = '';
    if (dx && dx.deXuatDuoc && !cho) {
      theDeXuat = `
        <div class="card" id="ad-ndg-dx">
          <div class="card-title">Đề xuất đổi bộ chữ</div>
          <div class="muted small" style="line-height:1.6">
            Sửa những chữ muốn đổi rồi ghi vì sao. Ban giám hiệu xem và quyết; mỗi lúc
            cả trường chỉ có một đề xuất đang chờ.
          </div>
          ${ds.map(n => `
            <div class="field mt-8"><label>${UI.esc(n.macDinh)}</label>
              <input id="ad-ndg-dx-${UI.esc(n.ma)}" value="${UI.esc(n.nhan)}" maxlength="${toiDa}"></div>`).join('')}
          <div class="field"><label>Vì sao muốn đổi</label>
            <textarea id="ad-ndg-dx-lydo" rows="2" maxlength="300"></textarea></div>
          <button class="btn sm primary" id="ad-ndg-dx-gui">Gửi đề xuất cho ban giám hiệu</button>
        </div>`;
    } else if (dx && dx.deXuatDuoc && cho.cuaToi) {
      theDeXuat = `
        <div class="card" id="ad-ndg-dx">
          <div class="card-title">Đề xuất của bạn đang chờ ban giám hiệu xem</div>
          <div class="small">Gửi lúc ${UI.esc(luc(cho.taoLuc))}</div>
          ${(cho.thayDoi || []).map(dongDoi).join('')}
          <div class="small mt-8"><b>Vì sao muốn đổi:</b> ${UI.esc(cho.lyDo)}</div>
          <button class="btn sm outline mt-8" id="ad-ndg-dx-rut">Rút đề xuất</button>
        </div>`;
    } else if (dx && dx.deXuatDuoc) {
      theDeXuat = `
        <div class="card" id="ad-ndg-dx">
          <div class="muted small" style="line-height:1.6">
            ${nguoiGui(cho)} đã gửi một đề xuất đang chờ ban giám hiệu xem. Xem xong đề xuất ấy
            thì cơ sở mình gửi được đề xuất mới.
          </div>
        </div>`;
    }

    const ganDay = (dx && dx.ganDay) || [];
    const theGanDay = ganDay.length ? `
      <div class="card">
        <div class="card-title">Đề xuất gần đây</div>
        ${ganDay.map(x => `
          <div class="list-row">
            <div class="row-main">
              <div class="row-title">${ketQua(x)}</div>
              <div class="row-sub">${dx.duyetDuoc ? `${nguoiGui(x)} · ` : ''}gửi lúc ${UI.esc(luc(x.taoLuc))}</div>
              ${(x.thayDoi || []).map(t => `<div class="row-sub">${UI.esc(t.nen || t.macDinh)} → ${UI.esc(t.deXuat)}</div>`).join('')}
            </div>
          </div>`).join('')}
      </div>` : '';

    o.innerHTML = theCho + theBoChu + theDeXuat + theGanDay;

    const q = (s) => o.querySelector(s);
    const lam = async (viec, loiBao) => {
      try {
        await viec();
        UI.toast(loiBao, 'success');
        await this.theNhanDanhGia(o);
      } catch (e) {
        UI.toast(e.message || 'Chưa làm được', 'error');
      }
    };
    const gh = d.gioiHan || {};
    this.veBoMuc(q('#ad-ndg-ds'), d.suaDuoc, gh);
    if (q('#ad-ndg-them')) {
      q('#ad-ndg-them').onclick = () => {
        this.docBoMuc(q('#ad-ndg-ds'));
        this._boMuc.push({ ma: '', kyTu: '', nhan: '', dienGiai: '', an: false });
        this.veBoMuc(q('#ad-ndg-ds'), true, gh);
        const moi = o.querySelectorAll('.ad-ndg-kytu');
        if (moi.length) moi[moi.length - 1].focus();
      };
    }
    if (q('#ad-ndg-luu')) {
      q('#ad-ndg-luu').onclick = () => {
        this.docBoMuc(q('#ad-ndg-ds'));
        const loi = this.loiBoMuc(this._boMuc, gh.soMucHien || { itNhat: 2, nhieuNhat: 8 });
        if (loi) return UI.toast(loi, 'error');
        return lam(() => API.put('/api/admin/nhan-danh-gia/bo-muc', {
          boMuc: this._boMuc.map(m => ({ ma: m.ma || '', kyTu: m.kyTu, nhan: m.nhan, dienGiai: m.dienGiai, an: !!m.an })),
        }), 'Đã lưu bộ mức đánh giá');
      };
    }
    if (q('#ad-ndg-dx-gui')) {
      q('#ad-ndg-dx-gui').onclick = () => lam(() => {
        const nhan = {};
        for (const n of ds) { const i = q(`#ad-ndg-dx-${n.ma}`); if (i) nhan[n.ma] = i.value.trim(); }
        return API.post('/api/admin/nhan-danh-gia/de-xuat', { nhan, lyDo: q('#ad-ndg-dx-lydo').value.trim() });
      }, 'Đã gửi đề xuất cho ban giám hiệu');
    }
    if (q('#ad-ndg-dx-rut')) {
      q('#ad-ndg-dx-rut').onclick = () => lam(
        () => API.post(`/api/admin/nhan-danh-gia/de-xuat/${encodeURIComponent(cho.id)}/rut`, {}), 'Đã rút đề xuất');
    }
    const duyet = (quyetDinh, loiBao) => lam(() => API.post(
      `/api/admin/nhan-danh-gia/de-xuat/${encodeURIComponent(cho.id)}/duyet`,
      { quyetDinh, yKien: q('#ad-ndg-dx-ykien').value.trim() }), loiBao);
    if (q('#ad-ndg-dx-dongy')) q('#ad-ndg-dx-dongy').onclick = () => duyet('da-duyet', 'Đã áp dụng đề xuất vào bộ chữ');
    if (q('#ad-ndg-dx-tuchoi')) q('#ad-ndg-dx-tuchoi').onclick = () => duyet('tu-choi', 'Đã báo quản lý cơ sở: chưa đồng ý');
  },

  // Danh sách mức của thẻ bộ mức (Đ271). `sua` = ban giám hiệu (ô nhập, nút
  // ↑ ↓ Ẩn); không thì chỉ đọc. Ô chữ giữ id `ad-ndg-<mã>` như thẻ bộ chữ cũ.
  veBoMuc(vung, sua, gh) {
    if (!vung) return;
    const ds = this._boMuc || [];
    if (!sua) {
      vung.innerHTML = ds.map(m => `
        <div class="list-row"><div class="row-main">
          <div class="row-title">${UI.esc(m.kyTu)} · ${UI.esc(m.nhan)}${m.an ? ' <span class="muted">(đã ẩn)</span>' : ''}</div>
          ${m.dienGiai ? `<div class="row-sub">${UI.esc(m.dienGiai)}</div>` : ''}
        </div></div>`).join('');
      return;
    }
    vung.innerHTML = ds.map((m, i) => `
      <div class="ad-ndg-muc" data-i="${i}" style="border-top:1px solid var(--line);padding:10px 0;margin-top:8px">
        <div class="field" style="margin:0;display:flex;gap:8px">
          <input class="ad-ndg-kytu" value="${UI.esc(m.kyTu)}" maxlength="${UI.esc(String(gh.kyTu || 4))}"
            aria-label="Ký tự" placeholder="Ký tự" style="width:76px;flex:none">
          <input class="ad-ndg-nhan" ${m.ma ? `id="ad-ndg-${UI.esc(m.ma)}"` : ''} value="${UI.esc(m.nhan)}"
            maxlength="${UI.esc(String(gh.nhan || 40))}" aria-label="Chữ" placeholder="Chữ, ví dụ Hoàn thành"
            style="flex:1;min-width:0;width:auto">
        </div>
        <div class="field" style="margin:8px 0 0">
          <textarea class="ad-ndg-dg" rows="2" maxlength="${UI.esc(String(gh.dienGiai || 200))}" style="min-height:56px"
            aria-label="Diễn giải" placeholder="Diễn giải — một câu cô và gia đình đọc">${UI.esc(m.dienGiai)}</textarea>
        </div>
        <div class="flex mt-8" style="gap:6px;flex-wrap:wrap;align-items:center">
          <button class="btn sm outline" data-len="${i}" aria-label="Đưa lên" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="btn sm outline" data-xuong="${i}" aria-label="Đưa xuống" ${i === ds.length - 1 ? 'disabled' : ''}>↓</button>
          ${m.ma === 'chua-quan-sat-thay'
    ? '<span class="muted small">Luôn giữ — không ẩn được</span>'
    : `<button class="btn sm outline" data-an="${i}">${m.an ? 'Hiện lại' : 'Ẩn'}</button>`}
          ${m.an ? UI.badge('Đã ẩn', 'gray') : ''}${m.ma ? '' : UI.badge('Mức mới', 'blue')}
        </div>
      </div>`).join('');
    const ve = () => this.veBoMuc(vung, true, gh);
    const doiCho = (i, j) => {
      this.docBoMuc(vung);
      const a = this._boMuc;
      if (j < 0 || j >= a.length) return;
      [a[i], a[j]] = [a[j], a[i]];
      ve();
    };
    for (const b of vung.querySelectorAll('[data-len]')) b.onclick = () => doiCho(Number(b.dataset.len), Number(b.dataset.len) - 1);
    for (const b of vung.querySelectorAll('[data-xuong]')) b.onclick = () => doiCho(Number(b.dataset.xuong), Number(b.dataset.xuong) + 1);
    for (const b of vung.querySelectorAll('[data-an]')) {
      b.onclick = () => {
        this.docBoMuc(vung);
        const m = this._boMuc[Number(b.dataset.an)];
        if (m) m.an = !m.an;
        ve();
      };
    }
  },

  // Đọc ô nhập trên màn vào `_boMuc` trước khi vẽ lại hoặc lưu.
  docBoMuc(vung) {
    if (!vung) return;
    for (const dong of vung.querySelectorAll('.ad-ndg-muc')) {
      const m = (this._boMuc || [])[Number(dong.dataset.i)];
      if (!m) continue;
      m.kyTu = dong.querySelector('.ad-ndg-kytu').value.trim();
      m.nhan = dong.querySelector('.ad-ndg-nhan').value.trim();
      m.dienGiai = dong.querySelector('.ad-ndg-dg').value.trim();
    }
  },

  // Nhắc trước những lỗi màn hình tự thấy được. Chữ xếp loại / chê bé thì máy
  // chủ chặn và trả câu giải thích — một danh sách thứ hai ở đây sẽ trôi.
  loiBoMuc(ds, sh) {
    const hien = ds.filter(m => !m.an).length;
    if (hien < sh.itNhat || hien > sh.nhieuNhat) {
      return `Bộ mức đang dùng cần từ ${sh.itNhat} đến ${sh.nhieuNhat} mức (không kể mức đã ẩn). Hiện có ${hien}.`;
    }
    for (const m of ds) {
      if (!m.kyTu || !m.nhan) return 'Mỗi mức cần đủ ký tự và chữ.';
      if (!/^\p{L}+$/u.test(m.kyTu)) return `Ký tự "${m.kyTu}" chỉ gồm chữ cái — không số, không dấu cộng, không phần trăm.`;
      if (/\d|%/.test(`${m.nhan} ${m.dienGiai}`)) return `Mức "${m.nhan}": chữ và diễn giải không mang con số hay phần trăm.`;
    }
    const trung = (khoa) => {
      const da = new Set();
      return ds.some(m => { const k = khoa(m); if (da.has(k)) return true; da.add(k); return false; });
    };
    if (trung(m => m.kyTu.toUpperCase())) return 'Hai mức trùng ký tự — mỗi mức cần ký tự riêng.';
    if (trung(m => m.nhan.toLowerCase())) return 'Hai mức trùng chữ — mỗi mức cần chữ riêng.';
    return null;
  },

  // ---- THANG ĐÁNH GIÁ THEO CHƯƠNG TRÌNH (Đ281, phản hồi 09/12 mục 9) ----
  //
  // Montessori & KNS, Cambridge và Thể chất mỗi bên một thang. Thẻ tự chứa
  // như thẻ bộ mức ở trên, id tiền tố `ad-tct-`, tự gọi GET riêng: thẻ này
  // hỏng thì thẻ bộ mức vẫn vẽ. Chốt thật (chữ cấm cả tiếng Anh, "Chưa quan
  // sát thấy" không ẩn được, số mức, trùng chữ) nằm ở `ghiBoMucCt` máy chủ.
  //
  // "Tháng sau" là VAI của mức — dạy mới, ôn tập, hay vào Bài đã hoàn thành —
  // không phải một bậc để cộng hay so (QUY TẮC 4).
  CT_THANG: [
    ['chu-nhiem', 'Cô phụ trách – Montessori & KNS'],
    ['nuoc-ngoai', 'Cô nước ngoài – Cambridge'],
    ['the-chat', 'Thể chất'],
  ],
  VAI_TRO_THANG: [
    ['day-moi', 'Dạy mới'],
    ['on-tap', 'Ôn tập'],
    ['hoan-thanh', 'Vào Bài đã hoàn thành'],
  ],

  async theThangCt(o) {
    if (!o) return;
    const d = await API.get('/api/admin/nhan-danh-gia').catch(() => null);
    if (!d || !d.boMucCt) {
      o.innerHTML = UI.emptyState('🗂️', 'Chưa mở được thang đánh giá theo chương trình. Xin thử lại sau ít phút.');
      return;
    }
    const ct = this.CT_THANG.some(([k]) => k === this._ctThang) ? this._ctThang : this.CT_THANG[0][0];
    this._ctThang = ct;
    this._thangCt = Object.fromEntries(this.CT_THANG.map(([k]) => [k, (d.boMucCt[k] || []).map(m => ({ ...m }))]));
    const gh = d.gioiHan || {};
    o.innerHTML = `
      <div class="card" id="ad-tct">
        <div class="card-title">🗂️ Thang đánh giá theo chương trình</div>
        <div class="muted small" style="line-height:1.7">
          Mỗi chương trình một thang: <b>ký tự</b>, chữ <b>tiếng Việt</b>, chữ <b>English</b> (báo cáo
          Cambridge dùng), câu <b>diễn giải</b>, và <b>tháng sau</b> làm gì với bài ở mức ấy.
          <div class="mt-8">
            Thang <b>dùng chung cho cả ba cơ sở</b>. Mức đã dùng không bị xoá: bấm Ẩn thì mức chỉ
            không còn trong ô chọn mới. Mức "Chưa quan sát thấy" luôn phải còn: cô chưa có dịp thấy,
            không phải con không làm được.
          </div>
        </div>
        <div class="seg seg-tab mt-8" id="ad-tct-tabs">
          ${this.CT_THANG.map(([k, t]) => `<button data-ct="${UI.esc(k)}" class="${k === ct ? 'active' : ''}">${UI.esc(t)}</button>`).join('')}
        </div>
        <div id="ad-tct-ds"></div>
        ${d.suaDuoc ? `
          <div class="flex mt-8" style="gap:8px;flex-wrap:wrap">
            <button class="btn sm outline" id="ad-tct-them">+ Thêm mức</button>
            <button class="btn sm primary" id="ad-tct-luu">Lưu thang này</button>
          </div>`
    : '<div class="muted small mt-8">Sửa mục này cần tài khoản quản trị toàn hệ thống, vì thang dùng chung cả ba cơ sở.</div>'}
      </div>`;
    const q = (s) => o.querySelector(s);
    const vung = q('#ad-tct-ds');
    this.veThangCt(vung, d.suaDuoc, gh);
    for (const b of o.querySelectorAll('#ad-tct-tabs [data-ct]')) {
      b.onclick = () => {
        this.docThangCt(vung);
        this._ctThang = b.dataset.ct;
        for (const x of o.querySelectorAll('#ad-tct-tabs [data-ct]')) x.classList.toggle('active', x === b);
        this.veThangCt(vung, d.suaDuoc, gh);
      };
    }
    if (q('#ad-tct-them')) {
      q('#ad-tct-them').onclick = () => {
        this.docThangCt(vung);
        this._thangCt[this._ctThang].push({ ma: '', kyTu: '', nhan: '', nhanEn: '', dienGiai: '', an: false, vaiTro: 'on-tap' });
        this.veThangCt(vung, true, gh);
        const moi = vung.querySelectorAll('.ad-tct-kytu');
        if (moi.length) moi[moi.length - 1].focus();
      };
    }
    if (q('#ad-tct-luu')) {
      q('#ad-tct-luu').onclick = async () => {
        this.docThangCt(vung);
        const dang = this._ctThang;
        const ds = this._thangCt[dang];
        const loi = this.loiThangCt(ds, gh.soMucHien || { itNhat: 2, nhieuNhat: 8 });
        if (loi) return UI.toast(loi, 'error');
        try {
          await API.put('/api/admin/nhan-danh-gia/bo-muc-ct', {
            ct: dang,
            boMuc: ds.map(m => ({
              ma: m.ma || '', kyTu: m.kyTu, nhan: m.nhan, nhanEn: m.nhanEn, dienGiai: m.dienGiai, an: !!m.an, vaiTro: m.vaiTro,
            })),
          });
          UI.toast('Đã lưu thang đánh giá', 'success');
          await this.theThangCt(o);
        } catch (e) {
          UI.toast(e.message || 'Chưa lưu được', 'error');
        }
      };
    }
  },

  // Các dòng mức của chương trình đang chọn. `sua` = ban giám hiệu.
  veThangCt(vung, sua, gh) {
    if (!vung) return;
    const ds = this._thangCt[this._ctThang] || [];
    const tenVai = (v) => (this.VAI_TRO_THANG.find(([k]) => k === v) || ['', ''])[1];
    const CQS = 'chua-quan-sat-thay';
    if (!sua) {
      vung.innerHTML = ds.map(m => `
        <div class="list-row ad-tct-muc" data-ma="${UI.esc(m.ma)}"><div class="row-main">
          <div class="row-title">${m.kyTu ? `${UI.esc(m.kyTu)} · ` : ''}${UI.esc(m.nhan)}
            <span class="muted">/ ${UI.esc(m.nhanEn)}</span>${m.an ? ' <span class="muted">(đã ẩn)</span>' : ''}</div>
          ${m.dienGiai ? `<div class="row-sub">${UI.esc(m.dienGiai)}</div>` : ''}
          <div class="row-sub">Tháng sau: ${UI.esc(tenVai(m.vaiTro))}</div>
        </div></div>`).join('');
      return;
    }
    vung.innerHTML = ds.map((m, i) => {
      const laCqs = m.ma === CQS;
      return `
      <div class="ad-tct-muc" data-i="${i}" data-ma="${UI.esc(m.ma)}"
        style="border-top:1px solid var(--line);padding:10px 0;margin-top:8px${laCqs ? ';background:var(--bg-2);padding-left:8px;padding-right:8px;border-radius:var(--r-xs)' : ''}">
        <div class="field" style="margin:0;display:flex;gap:8px">
          <input class="ad-tct-kytu" value="${UI.esc(m.kyTu)}" maxlength="${UI.esc(String(gh.kyTu || 4))}"
            aria-label="Ký tự" placeholder="${laCqs ? 'Không' : 'Ký tự'}" style="width:76px;flex:none">
          <input class="ad-tct-nhan" value="${UI.esc(m.nhan)}" maxlength="${UI.esc(String(gh.nhan || 40))}"
            aria-label="Tiếng Việt" placeholder="Tiếng Việt" style="flex:1;min-width:0;width:auto">
        </div>
        <div class="field" style="margin:8px 0 0">
          <input class="ad-tct-en" value="${UI.esc(m.nhanEn)}" maxlength="${UI.esc(String(gh.nhan || 40))}"
            aria-label="English" placeholder="English" lang="en">
        </div>
        <div class="field" style="margin:8px 0 0">
          <textarea class="ad-tct-dg" rows="2" maxlength="${UI.esc(String(gh.dienGiai || 200))}" style="min-height:56px"
            aria-label="Diễn giải" placeholder="Diễn giải — một câu cô và gia đình đọc">${UI.esc(m.dienGiai)}</textarea>
        </div>
        <div class="field" style="margin:8px 0 0">
          <label>Tháng sau</label>
          <select class="ad-tct-vt" aria-label="Tháng sau">
            ${this.VAI_TRO_THANG.map(([k, t]) => `<option value="${UI.esc(k)}" ${m.vaiTro === k ? 'selected' : ''}>${UI.esc(t)}</option>`).join('')}
          </select>
        </div>
        <div class="flex mt-8" style="gap:6px;flex-wrap:wrap;align-items:center">
          ${laCqs
    ? '<span class="muted small">Luôn giữ — không ẩn được</span>'
    : `<button class="btn sm outline" data-an="${i}">${m.an ? 'Hiện lại' : 'Ẩn'}</button>`}
          ${m.an ? UI.badge('Đã ẩn', 'gray') : ''}${m.ma ? '' : UI.badge('Mức mới', 'blue')}
        </div>
      </div>`;
    }).join('');
    for (const b of vung.querySelectorAll('[data-an]')) {
      b.onclick = () => {
        this.docThangCt(vung);
        const m = ds[Number(b.dataset.an)];
        if (m) m.an = !m.an;
        this.veThangCt(vung, true, gh);
      };
    }
  },

  // Đọc ô nhập của chương trình đang chọn vào `_thangCt`.
  docThangCt(vung) {
    if (!vung) return;
    const ds = (this._thangCt || {})[this._ctThang] || [];
    for (const dong of vung.querySelectorAll('.ad-tct-muc[data-i]')) {
      const m = ds[Number(dong.dataset.i)];
      if (!m) continue;
      m.kyTu = dong.querySelector('.ad-tct-kytu').value.trim();
      m.nhan = dong.querySelector('.ad-tct-nhan').value.trim();
      m.nhanEn = dong.querySelector('.ad-tct-en').value.trim();
      m.dienGiai = dong.querySelector('.ad-tct-dg').value.trim();
      m.vaiTro = dong.querySelector('.ad-tct-vt').value;
    }
  },

  // Nhắc trước lỗi màn tự thấy được; chữ xếp loại để máy chủ trả câu giải thích.
  loiThangCt(ds, sh) {
    const hien = ds.filter(m => !m.an).length;
    if (hien < sh.itNhat || hien > sh.nhieuNhat) {
      return `Thang đang dùng cần từ ${sh.itNhat} đến ${sh.nhieuNhat} mức (không kể mức đã ẩn). Hiện có ${hien}.`;
    }
    for (const m of ds) {
      if (!m.nhan || !m.nhanEn) return 'Mỗi mức cần đủ chữ tiếng Việt và chữ English.';
      if (!m.kyTu && m.ma !== 'chua-quan-sat-thay') return `Mức "${m.nhan}" cần một ký tự.`;
      if (m.kyTu && !/^\p{L}+$/u.test(m.kyTu)) return `Ký tự "${m.kyTu}" chỉ gồm chữ cái — không số, không dấu cộng, không phần trăm.`;
      if (/\d|%/.test(`${m.nhan} ${m.nhanEn} ${m.dienGiai}`)) return `Mức "${m.nhan}": chữ và diễn giải không mang con số hay phần trăm.`;
    }
    return null;
  },
});
