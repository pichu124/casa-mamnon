// NGÀY HỌC & THỨ BẢY (Đ263) — đường API cho văn phòng khai lịch, và cho gia
// đình / cô hỏi "hôm nay bé có học không".
//
// Câu trả lời "ngày học của bé X" chỉ có MỘT nguồn: lib/ngay-hoc.js. Tệp này
// chỉ ghi dữ liệu vào ba bảng của phân hệ và đọc lại qua đúng nguồn đó.
//
// AI GHI ĐƯỢC. Chỉ tài khoản quản trị có quyền đặt nếp làm việc của trường
// (`db.datNepDuoc`: chưa khai chức vụ, ban giám hiệu, quản lý cơ sở, văn phòng
// cơ sở), và chỉ trong cơ sở của mình (`db.phamViCoSo`). Học bù cho CẢ TRƯỜNG
// chỉ tài khoản không khoá cơ sở đặt được — cùng luật với lịch nghỉ.
//
// GIỮ VẾT. Ngày học bù đã qua (hoặc hôm nay) không xoá, không dời được. Gỡ một
// bé đã qua ít nhất một thứ Bảy trong đợt thì chỉ đặt ngày kết thúc là hôm
// qua. Ngày đã qua vẫn là ngày học khi xem lại hay xuất báo cáo.
const { requireRole } = require('../../lib/auth');
const ngay = require('../../lib/ngay');
const ngayHoc = require('../../lib/ngay-hoc');
const nghiHoc = require('../../lib/nghi-hoc');

const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TOI_DA_TEN = 120;
const TOI_DA_GHI_CHU = 500;
const TOI_DA_NGAY_DOT = 400;
const TOI_DA_NGAY_XEM = 62;
const TOI_DA_BE_MOT_LAN = 500;

// Ngày có thật: dựng lại từ mốc giờ phải ra đúng chuỗi cũ. `Date.parse` một
// mình nhận cả "2027-04-31" (đọc thành 01/05) — một dòng lịch cho ngày không
// tồn tại.
function ngayHopLe(s) {
  if (!NGAY_RE.test(String(s || ''))) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

function lui(ngayStr, soNgay) {
  return new Date(Date.parse(`${ngayStr}T00:00:00Z`) - soNgay * 86400000).toISOString().slice(0, 10);
}

function chuNgayThang(ngayStr) {
  const [, m, d] = String(ngayStr).split('-');
  return `${d}/${m}`;
}

function coThuBayTrong(tu, den) {
  return ngayHoc.cacNgay(tu, den).some(n => ngayHoc.thuCua(n) === 6);
}

module.exports = (app, { db }) => {
  const homNay = () => ngay.homNay();

  // Quyền GHI. Trả về true khi đã trả lời từ chối.
  function chanGhi(req, res) {
    if (!db.datNepDuoc(req.user)) {
      res.status(403).json({
        error: 'Lịch học của trường do ban giám hiệu, quản lý cơ sở hoặc văn phòng cơ sở đặt.',
      });
      return true;
    }
    return false;
  }

  // Cơ sở người này được đặt cho. Chép khuôn `coSoDatDuoc` của routes/leave.js.
  // `choPhepCaTruong`: học bù có nghĩa "cả trường"; đợt thứ Bảy thì không.
  function coSoDatDuoc(user, xin, choPhepCaTruong) {
    const pham = db.phamViCoSo(user);
    const ma = String(xin || '').trim();
    if (pham === null) {
      if (ma && !db.findCampus(ma)) return { loi: 'Không có cơ sở này', ma: 400 };
      if (!ma && !choPhepCaTruong && db.coTangCoSo()) {
        return { loi: 'Nhà trường chọn giúp cơ sở cho đợt học thứ Bảy nhé', ma: 400 };
      }
      return { campusId: ma };
    }
    if (!ma) {
      if (!choPhepCaTruong) return { campusId: pham };
      return {
        loi: 'Tài khoản này quản lý một cơ sở, nên chỉ khai được ngày học bù cho cơ sở của mình. '
          + 'Ngày học bù cho cả trường do ban giám hiệu đặt.',
        ma: 400,
      };
    }
    if (ma !== pham) return { loi: 'Cơ sở này không thuộc phạm vi của tài khoản', ma: 403 };
    return { campusId: ma };
  }

  function ngoaiPhamVi(user, campusId) {
    const pham = db.phamViCoSo(user);
    return pham !== null && campusId !== pham;
  }

  function khungDanhSach(user) {
    return {
      duocSua: db.datNepDuoc(user),
      coSoCuaToi: db.phamViCoSo(user) || '',
      danhSachCoSo: db.campuses().map(c => ({ id: c.id, name: c.name })),
    };
  }

  // ---------------------------------------------------------------------------
  // NGÀY HỌC BÙ
  // ---------------------------------------------------------------------------
  const hinhDangHocBu = (r) => ({
    id: r.id, ngay: r.ngay, campusId: r.campusId || '', ten: r.ten, ghiChu: r.ghiChu || '',
    taoLuc: r.taoLuc || '', capNhatLuc: r.capNhatLuc || '',
    daQua: r.ngay <= homNay(),
  });

  // Kiểm một ngày học bù sắp ghi. Trả về { loi, ma } hoặc null.
  function loiHocBu(ngayBu, campusId, boQuaId) {
    if (!ngayHopLe(ngayBu)) return { loi: 'Nhà trường chọn giúp ngày học bù nhé', ma: 400 };
    // Khai lùi biến một ngày cuối tuần đã xong thành ngày "chưa điểm danh" của
    // bé và "chưa có công" của cô. Hôm nay thì vẫn được.
    if (ngayBu < homNay()) return { loi: 'Không khai ngày học bù cho ngày đã qua', ma: 400 };
    if (ngayHoc.laNgayHocMacDinh(ngayBu)) {
      return {
        loi: 'Ngày này là thứ Hai – thứ Sáu, đã là ngày học rồi. '
          + 'Ngày học bù chỉ khai cho thứ Bảy hoặc Chủ nhật.',
        ma: 400,
      };
    }
    // Trường nghỉ thắng: không khai học bù trùng một đợt nghỉ cùng phạm vi.
    // Học bù cả trường đụng mọi đợt nghỉ hôm đó; học bù một cơ sở đụng đợt
    // nghỉ cả trường và đợt riêng của cơ sở ấy.
    const nghi = nghiHoc.truongNghiTrongKhoang(ngayBu, ngayBu, campusId ? campusId : null)[0];
    if (nghi) {
      return {
        loi: `Ngày này trường đang nghỉ ("${nghi.ten}"). Sửa lịch nghỉ trước, hoặc chọn ngày khác cho buổi học bù.`,
        ma: 400,
      };
    }
    const trung = db.first('ngayhoc_bu',
      'SELECT id FROM ngayhoc_bu WHERE ngay = ? AND campusId = ? AND id != ?',
      [ngayBu, campusId, boQuaId || '']);
    if (trung) return { loi: 'Ngày này đã có ngày học bù cho cùng phạm vi', ma: 409 };
    return null;
  }

  app.get('/api/ngayhoc/hoc-bu', requireRole('admin'), (req, res) => {
    const { tu, den } = req.query;
    const dk = [];
    const thamSo = [];
    if (tu !== undefined) {
      if (!ngayHopLe(tu)) return res.status(400).json({ error: 'Ngày bắt đầu không hợp lệ' });
      dk.push('ngay >= ?'); thamSo.push(tu);
    }
    if (den !== undefined) {
      if (!ngayHopLe(den)) return res.status(400).json({ error: 'Ngày kết thúc không hợp lệ' });
      dk.push('ngay <= ?'); thamSo.push(den);
    }
    const pham = db.phamViCoSo(req.user);
    if (pham !== null) { dk.push("(campusId = '' OR campusId = ?)"); thamSo.push(pham); }
    const ds = db.all('ngayhoc_bu',
      `SELECT * FROM ngayhoc_bu ${dk.length ? `WHERE ${dk.join(' AND ')}` : ''} ORDER BY ngay DESC, campusId`,
      thamSo);
    res.json({ ...khungDanhSach(req.user), hocBu: ds.map(hinhDangHocBu) });
  });

  app.post('/api/ngayhoc/hoc-bu', requireRole('admin'), (req, res) => {
    if (chanGhi(req, res)) return;
    const { ngay: ngayBu, campusId, ten, ghiChu } = req.body || {};
    const tenGon = String(ten || '').trim();
    if (!tenGon) {
      return res.status(400).json({ error: 'Nhà trường đặt giúp tên cho ngày học bù nhé, ví dụ "Học bù ngày 2/9"' });
    }
    const cs = coSoDatDuoc(req.user, campusId, true);
    if (cs.loi) return res.status(cs.ma).json({ error: cs.loi });
    const loi = loiHocBu(String(ngayBu || ''), cs.campusId);
    if (loi) return res.status(loi.ma).json({ error: loi.loi });

    const luc = new Date().toISOString();
    const rec = {
      id: db.nextId('nhb'),
      ngay: String(ngayBu),
      campusId: cs.campusId,
      ten: tenGon.slice(0, TOI_DA_TEN),
      ghiChu: String(ghiChu || '').trim().slice(0, TOI_DA_GHI_CHU),
      nguoiTao: req.user.id,
      taoLuc: luc,
      capNhatLuc: luc,
    };
    db.insert('ngayhoc_bu', rec);
    db.audit(req.user.id, 'ngayhoc-bu-them', rec.id, { ngay: rec.ngay, campusId: rec.campusId, ten: rec.ten });
    res.status(201).json({ hocBu: hinhDangHocBu(rec) });
  });

  // Lấy một dòng học bù và kiểm phạm vi + quyền ghi. Trả về dòng hoặc null.
  function layHocBuDeGhi(req, res) {
    const cu = db.first('ngayhoc_bu', 'SELECT * FROM ngayhoc_bu WHERE id = ?', [req.params.id]);
    if (!cu) { res.status(404).json({ error: 'Không tìm thấy ngày học bù này' }); return null; }
    if (ngoaiPhamVi(req.user, cu.campusId)) {
      res.status(403).json({ error: 'Ngày học bù này không thuộc cơ sở của tài khoản' });
      return null;
    }
    if (chanGhi(req, res)) return null;
    return cu;
  }

  app.put('/api/ngayhoc/hoc-bu/:id', requireRole('admin'), (req, res) => {
    const cu = layHocBuDeGhi(req, res);
    if (!cu) return;
    const { ngay: ngayBu, campusId, ten, ghiChu } = req.body || {};
    const sua = {};
    if (ten !== undefined) {
      const tenGon = String(ten).trim();
      if (!tenGon) return res.status(400).json({ error: 'Tên ngày học bù không được để trống' });
      sua.ten = tenGon.slice(0, TOI_DA_TEN);
    }
    if (ghiChu !== undefined) sua.ghiChu = String(ghiChu).trim().slice(0, TOI_DA_GHI_CHU);

    const ngayMoi = ngayBu === undefined ? cu.ngay : String(ngayBu);
    let coSoMoi = cu.campusId;
    if (campusId !== undefined) {
      const cs = coSoDatDuoc(req.user, campusId, true);
      if (cs.loi) return res.status(cs.ma).json({ error: cs.loi });
      coSoMoi = cs.campusId;
    }
    if (ngayMoi !== cu.ngay || coSoMoi !== cu.campusId) {
      if (cu.ngay <= homNay()) {
        return res.status(400).json({
          error: 'Ngày học bù đã qua hoặc là hôm nay nên không dời được — trường giữ làm vết. '
            + 'Sửa tên hay ghi chú thì vẫn được.',
        });
      }
      const loi = loiHocBu(ngayMoi, coSoMoi, cu.id);
      if (loi) return res.status(loi.ma).json({ error: loi.loi });
      sua.ngay = ngayMoi;
      sua.campusId = coSoMoi;
    }
    sua.capNhatLuc = new Date().toISOString();
    db.update('ngayhoc_bu', cu.id, sua);
    db.audit(req.user.id, 'ngayhoc-bu-sua', cu.id, sua);
    res.json({ hocBu: hinhDangHocBu({ ...cu, ...sua }) });
  });

  app.delete('/api/ngayhoc/hoc-bu/:id', requireRole('admin'), (req, res) => {
    const cu = layHocBuDeGhi(req, res);
    if (!cu) return;
    if (cu.ngay <= homNay()) {
      return res.status(400).json({
        error: 'Ngày học bù đã qua hoặc là hôm nay nên không xoá được — trường giữ làm vết.',
      });
    }
    db.remove('ngayhoc_bu', cu.id);
    db.audit(req.user.id, 'ngayhoc-bu-xoa', cu.id, { ngay: cu.ngay, campusId: cu.campusId, ten: cu.ten });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // ĐỢT HỌC THỨ BẢY
  // ---------------------------------------------------------------------------
  function soBeDangHoc(dotId) {
    return db.count(
      `SELECT COUNT(*) FROM ngayhoc_dot_be WHERE dotId = ? AND (denNgay = '' OR denNgay >= ?)`,
      [dotId, homNay()]);
  }

  const hinhDangDot = (r) => ({
    id: r.id, ten: r.ten, campusId: r.campusId || '', tuNgay: r.tuNgay, denNgay: r.denNgay,
    ghiChu: r.ghiChu || '', soBe: soBeDangHoc(r.id),
    soThuBay: ngayHoc.cacNgay(r.tuNgay, r.denNgay).filter(n => ngayHoc.thuCua(n) === 6).length,
  });

  const LOI_DOT_QUA_KHU = 'Đợt học thứ Bảy không bắt đầu được từ một ngày đã qua. '
    + 'Nhà trường chọn ngày bắt đầu từ hôm nay trở đi nhé.';

  function loiKhoangDot(tu, den) {
    if (!ngayHopLe(tu) || !ngayHopLe(den)) {
      return 'Nhà trường chọn giúp ngày bắt đầu và ngày kết thúc của đợt nhé';
    }
    if (tu > den) return 'Ngày kết thúc phải sau hoặc trùng ngày bắt đầu';
    const so = ngayHoc.cacNgay(tu, den).length;
    if (so > TOI_DA_NGAY_DOT) {
      return `Đợt dài ${so} ngày — mỗi đợt tối đa ${TOI_DA_NGAY_DOT} ngày. Nhà trường kiểm lại năm ở hai ô ngày giúp nhé.`;
    }
    if (!coThuBayTrong(tu, den)) return 'Khoảng ngày này không có thứ Bảy nào';
    return null;
  }

  function layDot(req, res) {
    const dot = db.first('ngayhoc_dot', 'SELECT * FROM ngayhoc_dot WHERE id = ?', [req.params.id]);
    if (!dot) { res.status(404).json({ error: 'Không tìm thấy đợt học thứ Bảy này' }); return null; }
    if (ngoaiPhamVi(req.user, dot.campusId)) {
      res.status(403).json({ error: 'Đợt này không thuộc cơ sở của tài khoản' });
      return null;
    }
    return dot;
  }

  app.get('/api/ngayhoc/dot', requireRole('admin'), (req, res) => {
    const pham = db.phamViCoSo(req.user);
    const ds = pham === null
      ? db.all('ngayhoc_dot', 'SELECT * FROM ngayhoc_dot ORDER BY tuNgay DESC, ten')
      : db.all('ngayhoc_dot', 'SELECT * FROM ngayhoc_dot WHERE campusId = ? ORDER BY tuNgay DESC, ten', [pham]);
    res.json({ ...khungDanhSach(req.user), dot: ds.map(hinhDangDot) });
  });

  app.post('/api/ngayhoc/dot', requireRole('admin'), (req, res) => {
    if (chanGhi(req, res)) return;
    const { ten, campusId, tuNgay, denNgay, ghiChu } = req.body || {};
    const tenGon = String(ten || '').trim();
    if (!tenGon) {
      return res.status(400).json({ error: 'Nhà trường đặt giúp tên cho đợt nhé, ví dụ "Ngoại khoá thứ Bảy học kỳ 1"' });
    }
    const loi = loiKhoangDot(tuNgay, denNgay);
    if (loi) return res.status(400).json({ error: loi });
    if (tuNgay < homNay()) return res.status(400).json({ error: LOI_DOT_QUA_KHU });
    const cs = coSoDatDuoc(req.user, campusId, false);
    if (cs.loi) return res.status(cs.ma).json({ error: cs.loi });

    const luc = new Date().toISOString();
    const rec = {
      id: db.nextId('nhd'),
      ten: tenGon.slice(0, TOI_DA_TEN),
      campusId: cs.campusId,
      tuNgay: String(tuNgay),
      denNgay: String(denNgay),
      ghiChu: String(ghiChu || '').trim().slice(0, TOI_DA_GHI_CHU),
      nguoiTao: req.user.id,
      taoLuc: luc,
      capNhatLuc: luc,
    };
    db.insert('ngayhoc_dot', rec);
    db.audit(req.user.id, 'ngayhoc-dot-them', rec.id,
      { ten: rec.ten, campusId: rec.campusId, tuNgay: rec.tuNgay, denNgay: rec.denNgay });
    res.status(201).json({ dot: hinhDangDot(rec) });
  });

  app.put('/api/ngayhoc/dot/:id', requireRole('admin'), (req, res) => {
    const cu = layDot(req, res);
    if (!cu || chanGhi(req, res)) return;
    const { ten, campusId, tuNgay, denNgay, ghiChu } = req.body || {};
    if (campusId !== undefined && String(campusId) !== cu.campusId) {
      return res.status(400).json({
        error: 'Không đổi được cơ sở của một đợt. Nhà trường tạo đợt mới cho cơ sở kia nhé.',
      });
    }
    const sua = {};
    if (ten !== undefined) {
      const tenGon = String(ten).trim();
      if (!tenGon) return res.status(400).json({ error: 'Tên đợt không được để trống' });
      sua.ten = tenGon.slice(0, TOI_DA_TEN);
    }
    if (ghiChu !== undefined) sua.ghiChu = String(ghiChu).trim().slice(0, TOI_DA_GHI_CHU);
    if (tuNgay !== undefined || denNgay !== undefined) {
      const t = tuNgay === undefined ? cu.tuNgay : String(tuNgay);
      const d = denNgay === undefined ? cu.denNgay : String(denNgay);
      const loi = loiKhoangDot(t, d);
      if (loi) return res.status(400).json({ error: loi });
      // Phần đã qua của đợt giữ làm vết: không dời ngày bắt đầu của đợt đã bắt
      // đầu, không rút ngày kết thúc về trước hôm nay.
      const homQua = lui(homNay(), 1);
      if (cu.tuNgay <= homQua) {
        const giuDen = cu.denNgay < homQua ? cu.denNgay : homQua;
        if (t !== cu.tuNgay || d < giuDen) {
          return res.status(400).json({
            error: 'Đợt đã bắt đầu nên không đổi được ngày bắt đầu, và không rút ngày kết thúc '
              + 'về trước hôm nay — các thứ Bảy đã qua trường giữ làm vết.',
          });
        }
      } else if (t < homNay()) {
        return res.status(400).json({ error: LOI_DOT_QUA_KHU });
      }
      sua.tuNgay = t; sua.denNgay = d;
    }
    sua.capNhatLuc = new Date().toISOString();
    db.update('ngayhoc_dot', cu.id, sua);
    db.audit(req.user.id, 'ngayhoc-dot-sua', cu.id, sua);
    res.json({ dot: hinhDangDot({ ...cu, ...sua }) });
  });

  // Bé của cơ sở xếp theo nhóm, kèm ô đã tích hay chưa (tính theo hôm nay).
  app.get('/api/ngayhoc/dot/:id/be', requireRole('admin'), (req, res) => {
    const dot = layDot(req, res);
    if (!dot) return;
    const nhom = dot.campusId ? db.classIdsOfCampus(dot.campusId).map(id => db.findClass(id)).filter(Boolean)
      : db.classes();
    const ids = nhom.map(c => c.id);
    const be = ids.length
      ? db.all('students',
        `SELECT id, name, classId FROM students WHERE active = 1 AND classId IN (${ids.map(() => '?').join(',')})
          ORDER BY name`, ids)
      : [];
    const dong = new Map(db.all('ngayhoc_dot_be', 'SELECT * FROM ngayhoc_dot_be WHERE dotId = ?', [dot.id])
      .map(r => [r.studentId, r]));
    const hn = homNay();
    res.json({
      dot: hinhDangDot(dot),
      duocSua: db.datNepDuoc(req.user),
      nhom: nhom.map(c => ({
        classId: c.id,
        ten: c.name,
        be: be.filter(s => s.classId === c.id).map(s => {
          const r = dong.get(s.id);
          return {
            id: s.id, name: s.name,
            daChon: !!r && (r.denNgay === '' || r.denNgay >= hn),
            tuNgay: r ? r.tuNgay : '', denNgay: r ? r.denNgay : '',
          };
        }),
      })),
    });
  });

  app.put('/api/ngayhoc/dot/:id/be', requireRole('admin'), (req, res) => {
    const dot = layDot(req, res);
    if (!dot || chanGhi(req, res)) return;
    const body = req.body || {};
    const them = [...new Set((Array.isArray(body.them) ? body.them : []).map(String))];
    const bot = [...new Set((Array.isArray(body.bot) ? body.bot : []).map(String))];
    if (them.length > TOI_DA_BE_MOT_LAN || bot.length > TOI_DA_BE_MOT_LAN) {
      return res.status(400).json({ error: `Mỗi lần lưu tối đa ${TOI_DA_BE_MOT_LAN} bé` });
    }
    const hn = homNay();
    if (them.length && dot.denNgay < hn) {
      return res.status(400).json({ error: 'Đợt này đã kết thúc, không thêm bé được nữa' });
    }
    const khongXem = [...them, ...bot].filter(id => !db.canAccessStudent(req.user, id));
    if (khongXem.length) {
      return res.status(403).json({ error: 'Có bé không thuộc phạm vi của tài khoản', studentIds: khongXem });
    }
    const khacCoSo = them.filter((id) => {
      const s = db.findStudent(id);
      return !s || !s.active || (db.campusOfClass(s.classId) || '') !== dot.campusId;
    });
    if (khacCoSo.length) {
      return res.status(400).json({
        error: 'Có bé không học ở cơ sở của đợt này (hoặc đã nghỉ học)', studentIds: khacCoSo,
      });
    }

    const homQua = lui(hn, 1);
    // THÊM LẠI BÉ ĐÃ GỠ. Một dòng (đợt, bé) chỉ giữ được một khoảng, nên thêm
    // lại là xoá ngày kết thúc — mọi thứ Bảy nằm giữa lúc gỡ và hôm nay sẽ tự
    // thành ngày học của bé, tức sửa ngược sổ đã chốt. Khoảng trống có thứ Bảy
    // đã qua thì từ chối; không có thì thêm lại như cũ.
    for (const id of them) {
      const r = db.first('ngayhoc_dot_be',
        'SELECT * FROM ngayhoc_dot_be WHERE dotId = ? AND studentId = ?', [dot.id, id]);
      if (!r || r.denNgay === '' || r.denNgay >= hn) continue;
      const tuGo = lui(r.denNgay, -1);
      if (tuGo <= homQua && coThuBayTrong(tuGo, homQua)) {
        return res.status(400).json({
          error: `Bé ${db.findStudent(id).name} đã được gỡ khỏi đợt này từ ${chuNgayThang(tuGo)}; thêm lại sẽ tính cả `
            + 'các thứ Bảy đã qua từ hôm đó. Nhà trường tạo một đợt mới cho bé, bắt đầu từ hôm nay, nhé.',
          studentIds: [id],
        });
      }
    }
    const luc = new Date().toISOString();
    db.tx(() => {
      for (const id of them) {
        const r = db.first('ngayhoc_dot_be',
          'SELECT * FROM ngayhoc_dot_be WHERE dotId = ? AND studentId = ?', [dot.id, id]);
        if (!r) {
          // Đợt đã bắt đầu thì bé mới vào tính từ hôm nay — các thứ Bảy đã qua
          // không tự thành ngày học của bé.
          db.insert('ngayhoc_dot_be', {
            dotId: dot.id, studentId: id, tuNgay: dot.tuNgay < hn ? hn : '', denNgay: '',
            nguoiThem: req.user.id, themLuc: luc,
          });
        } else if (r.denNgay !== '' && r.denNgay < hn) {
          db.run("UPDATE ngayhoc_dot_be SET denNgay = '' WHERE dotId = ? AND studentId = ?", [dot.id, id]);
        }
      }
      for (const id of bot) {
        const r = db.first('ngayhoc_dot_be',
          'SELECT * FROM ngayhoc_dot_be WHERE dotId = ? AND studentId = ?', [dot.id, id]);
        if (!r) continue;
        const tu = r.tuNgay && r.tuNgay > dot.tuNgay ? r.tuNgay : dot.tuNgay;
        const denBe = r.denNgay && r.denNgay < dot.denNgay ? r.denNgay : dot.denNgay;
        const den = denBe < homQua ? denBe : homQua;
        if (tu <= den && coThuBayTrong(tu, den)) {
          if (r.denNgay === '' || r.denNgay > homQua) {
            db.run('UPDATE ngayhoc_dot_be SET denNgay = ? WHERE dotId = ? AND studentId = ?', [homQua, dot.id, id]);
          }
        } else {
          db.run('DELETE FROM ngayhoc_dot_be WHERE dotId = ? AND studentId = ?', [dot.id, id]);
        }
      }
    });
    db.audit(req.user.id, 'ngayhoc-dot-be', dot.id, { them, bot });
    res.json({ ok: true, dot: hinhDangDot(dot) });
  });

  // ---------------------------------------------------------------------------
  // NGÀY HỌC CỦA MỘT BÉ — cho gia đình, cô và văn phòng.
  // ---------------------------------------------------------------------------
  app.get('/api/ngayhoc/cua-be', (req, res) => {
    const studentId = String(req.query.studentId || '');
    if (!db.canAccessStudent(req.user, studentId)) {
      return res.status(403).json({ error: 'Không có quyền xem lịch học của bé này' });
    }
    const tu = req.query.tu === undefined ? homNay() : String(req.query.tu);
    const den = req.query.den === undefined ? tu : String(req.query.den);
    if (!ngayHopLe(tu) || !ngayHopLe(den) || tu > den) {
      return res.status(400).json({ error: 'Khoảng ngày không hợp lệ' });
    }
    const cacNgay = ngayHoc.cacNgay(tu, den);
    if (cacNgay.length > TOI_DA_NGAY_XEM) {
      return res.status(400).json({ error: `Mỗi lần xem tối đa ${TOI_DA_NGAY_XEM} ngày` });
    }
    const s = db.findStudent(studentId);
    if (!s) return res.status(404).json({ error: 'Không tìm thấy bé này' });
    const lich = ngayHoc.lichNgayHoc([{ id: s.id, classId: s.classId }], tu, den).get(s.id);
    res.json({
      studentId: s.id, tu, den,
      ngay: cacNgay.map((n) => {
        const o = lich.get(n);
        return o ? { ngay: n, laNgayHoc: true, vi: o.vi, ten: o.ten } : { ngay: n, laNgayHoc: false, vi: null, ten: '' };
      }),
    });
  });
};
