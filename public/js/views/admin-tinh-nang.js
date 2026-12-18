// Quản trị — tab Tính năng: bật/tắt phân hệ.
//
// Gắn thêm vào App.views.admin; lõi (dải tab, render, hàm dùng chung) ở
// admin.js và phải tải trước tệp này. Tệp này không tải được thì chỉ phần
// này báo "chưa tải được", các tab khác vẫn chạy.
Object.assign(App.views.admin, {
  // ---------- Bật/tắt tính năng ----------
  async tabTinhNang(body) {
    const list = await API.get('/api/admin/modules');
    this._dsTinhNang = list;
    const loi = list.filter(m => m.loi);
    const khoi = (title, items) => items.length ? `
      <div class="card">
        <div class="card-title">${title}</div>
        ${items.map(m => `
          <div class="list-row">
            <span class="row-icon" style="background:${UI.esc(m.bg || 'var(--bg-2)')};font-size:19px">
              ${m.emoji ? UI.esc(m.emoji) : UI.icon(m.icon || 'info', 20)}
            </span>
            <div class="row-main">
              <div class="row-title">${UI.esc(m.name)}
                ${m.moRong ? UI.badge('Cắm thêm', 'purple') : ''}
                ${m.required ? UI.badge('Phần lõi', 'gray') : ''}</div>
              <div class="row-sub">${UI.esc(m.desc || '')}</div>
              ${m.loi ? `<div class="row-sub" style="color:var(--danger)">Lỗi: ${UI.esc(m.loi)}</div>` : ''}
            </div>
            ${m.required
              ? '<span class="muted small">Luôn bật</span>'
              : `<button class="btn sm ${m.enabled ? 'success-soft' : 'outline'}"
                   onclick="App.views.admin.doiTinhNang('${UI.esc(m.key)}', ${!m.enabled})">
                   ${m.enabled ? 'Đang bật' : 'Đang tắt'}
                 </button>`}
          </div>`).join('')}
      </div>` : '';

    body.innerHTML = `
      <div class="card">
        <p class="muted small" style="line-height:1.6">
          Tắt một tính năng là ẩn nó khỏi màn hình chính của <b>mọi người dùng</b> và
          chặn luôn đường vào dữ liệu của tính năng đó. Dữ liệu đã có vẫn được giữ
          nguyên, bật lại là dùng tiếp bình thường.
        </p>
      </div>
      ${loi.length ? `<div class="card" style="border-left:4px solid var(--danger)">
        <b>${loi.length} tính năng cắm thêm đang lỗi</b> và bị tạm ngưng.
        Các tính năng còn lại vẫn chạy bình thường.</div>` : ''}
      ${khoi('Trên màn hình chính', list.filter(m => !m.nav && !m.moRong))}
      ${khoi('Trên thanh điều hướng', list.filter(m => m.nav && !m.moRong))}
      ${khoi('Tính năng cắm thêm', list.filter(m => m.moRong))}
      <div id="tn-nhan-tin-nn"></div>
      <div id="tn-rut-chia-se-anh"></div>`;
    this.veCongTacCoNuocNgoai();
    this.veCongTacRutChiaSeAnh();
  },

  // CÔNG TẮC "CHO GIA ĐÌNH XIN RÚT CHIA SẺ ẢNH" (Đ264e — chủ dự án quyết 01/12).
  // Chỉ ban giám hiệu toàn trường thấy thẻ này. Tải riêng và nuốt lỗi, cùng lý
  // do với công tắc nhắn tin ở dưới.
  async veCongTacRutChiaSeAnh() {
    const o = document.getElementById('tn-rut-chia-se-anh');
    if (!o) return;
    let cd;
    try { cd = await API.get('/api/admin/chia-se-anh'); } catch (_) { return; }
    if (!cd || !cd.suaDuoc) return;
    o.innerHTML = `
      <div class="card">
        <div class="card-title">Ảnh chung của nhóm</div>
        <div class="list-row">
          <div class="row-main">
            <div class="row-title">Cho gia đình xin rút chia sẻ ảnh</div>
            <div class="row-sub">${cd.choRutChiaSeAnh
    ? 'Đang bật: văn phòng ghi được "Gia đình xin rút" ở mục chia sẻ ảnh, ảnh có bé đã rút không hiện với nhà khác.'
    : 'Đang tắt: trường đang để mọi gia đình đồng ý chia sẻ ảnh theo giấy nhập học — ảnh chung hiện cho mọi nhà có bé được gắn tên.'}
              Lời rút đã ghi trước đây vẫn được giữ, bật lại là có hiệu lực lại.</div>
            <div class="row-sub" style="color:var(--warning)">Lưu ý pháp lý: ảnh khuôn mặt trẻ là dữ liệu nhạy cảm.
              Luật cho gia đình quyền rút đồng ý bất cứ lúc nào — khi tắt, nhà trường tự chịu trách nhiệm nếu
              có gia đình yêu cầu không chia sẻ ảnh của con.</div>
          </div>
          <button class="btn sm ${cd.choRutChiaSeAnh ? 'success-soft' : 'outline'}" id="tn-rut-anh-doi">
            ${cd.choRutChiaSeAnh ? 'Đang bật' : 'Đang tắt'}
          </button>
        </div>
      </div>`;
    document.getElementById('tn-rut-anh-doi').onclick = async () => {
      try {
        await API.put('/api/admin/chia-se-anh', { choRutChiaSeAnh: !cd.choRutChiaSeAnh });
        UI.toast(cd.choRutChiaSeAnh ? 'Đã tắt việc cho gia đình xin rút chia sẻ ảnh'
          : 'Đã bật việc cho gia đình xin rút chia sẻ ảnh', 'success');
        this.veCongTacRutChiaSeAnh();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  // CÔNG TẮC "PHỤ HUYNH NHẮN TIN CÔ NƯỚC NGOÀI" (Đ242F — F6b). Tải riêng và nuốt
  // lỗi: phân hệ Nhắn tin tắt hay hỏng thì thẻ này không hiện, còn các tính
  // năng khác trên màn vẫn đổi được như thường.
  async veCongTacCoNuocNgoai() {
    const o = document.getElementById('tn-nhan-tin-nn');
    if (!o) return;
    let cd;
    try { cd = await API.get('/api/messages/cai-dat'); } catch (_) { return; }
    if (!cd || !cd.suaDuoc) return;
    o.innerHTML = `
      <div class="card">
        <div class="card-title">Nhắn tin</div>
        <div class="list-row">
          <div class="row-main">
            <div class="row-title">Gia đình nhắn tin với cô nước ngoài</div>
            <div class="row-sub">Tắt thì gia đình không mở được cuộc mới và cả hai bên không gửi thêm tin
              với cô nước ngoài. Tin cũ vẫn đọc được. Bật lại là dùng tiếp như cũ.</div>
          </div>
          <button class="btn sm ${cd.coNuocNgoai ? 'success-soft' : 'outline'}" id="tn-nn-doi">
            ${cd.coNuocNgoai ? 'Đang bật' : 'Đang tắt'}
          </button>
        </div>
      </div>`;
    document.getElementById('tn-nn-doi').onclick = async () => {
      try {
        await API.put('/api/messages/cai-dat', { coNuocNgoai: !cd.coNuocNgoai });
        UI.toast(cd.coNuocNgoai ? 'Đã tắt nhắn tin với cô nước ngoài' : 'Đã bật nhắn tin với cô nước ngoài', 'success');
        this.veCongTacCoNuocNgoai();
      } catch (err) { UI.toast(err.message, 'error'); }
    };
  },

  async doiTinhNang(key, bat) {
    // Tắt là tắt cho cả trường ngay lập tức, nên hỏi lại một câu: nút ghi
    // trạng thái ("Đang bật") nên rất dễ bị chạm nhầm như một nhãn. Bật lại
    // thì không hỏi — không ai mất gì.
    if (!bat) {
      const m = (this._dsTinhNang || []).find(x => x.key === key);
      const ten = m ? m.name : 'tính năng này';
      if (!confirm(`Tắt "${ten}" cho toàn trường?\n\nMọi người dùng của trường sẽ không thấy phần này nữa. `
        + 'Dữ liệu đã có vẫn được giữ nguyên, bật lại là dùng tiếp.')) return;
    }
    try {
      const r = await API.put(`/api/admin/modules/${key}`, { enabled: bat });
      UI.toast(r.message, 'success');
      await App.loadModules();      // cập nhật ngay cho chính người quản trị
      App.route();
    } catch (err) { UI.toast(err.message, 'error'); }
  },
});
